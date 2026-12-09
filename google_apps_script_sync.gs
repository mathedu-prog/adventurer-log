/**
 * 冒險者學習紀錄所 V3.10 — Google Apps Script 雲端後端（逐筆儲存・增量同步・伺服端驗證）
 *
 * 部署：試算表 → 擴充功能 → Apps Script → 貼上本檔
 *       → 左側齒輪「專案設定」→ 最下方「指令碼屬性」→ 新增兩筆：SYNC_KEY（同步密鑰）、INIT_TEACHER_PIN（教師初始密碼）
 *         （設在屬性裡，以後換新版程式碼直接整份貼上即可，不必再改檔案；沒設定時才會用下方預設值）
 *       → 部署 → 新增部署作業 → 類型「網頁應用程式」→ 執行身分「我」、存取權「任何人」→ 複製 /exec 網址
 *
 * 設計重點
 *  1. 每一筆資料（交易、學生、任務…）各佔 _Store 分頁的一列，只傳送／下載有變動的列（rev 版本號）。
 *  2. 教師與學生都要先在伺服端驗證密碼，取得暫時憑證（6 小時）才能同步；密碼雜湊不再下發到學生裝置。
 *  3. 學生憑證只能：寫入自己的交易／紀錄／夥伴資料，且金額有上限、不得改班級與座號；
 *     只能下載自己班級的資料，且看不到他人的密碼。教師憑證才能寫入任務、班級、核定等全部資料。
 *  4. LockService 防止併發寫入；教師同步時定期展開人類可讀的 Transactions_Readable、Balances、AuditLogs 分頁。
 */
const SYNC_KEY_DEFAULT = 'change-me';   // 預設值；建議改在「專案設定 → 指令碼屬性」設 SYNC_KEY，並填入 App「雲端同步設定」
// 教師密碼沒有預設值：必須先在「指令碼屬性」設定 INIT_TEACHER_PIN，教師才登得進去（避免學生用預設密碼 1234 闖入）。之後在 App 內修改，會直接寫進雲端的 tpin 屬性。
const VER = '3.11.0';
const STORE = '_Store';                 // 逐筆儲存分頁：key | table | id | rev | json
const APPEND_ONLY = ['transactions', 'auditLogs', 'harvests', 'attempts', 'learnLogs', 'imports'];
const LWW_TABLES = ['classes', 'students', 'groups', 'tasks', 'inventory', 'shopItems', 'prizes', 'orders', 'customQuestions', 'monsterLog', 'bossRuns', 'bossHits', 'arenaMatches', 'arenaMoves', 'arenaKeys', 'scoreDrafts'];
const SINGLE = ['meta', 'qState'];
const ALL_T = APPEND_ONLY.concat(LWW_TABLES, SINGLE);
const TOKEN_TTL = 21600;                // 憑證有效秒數（快取服務上限 6 小時）
const PAGE = 2500;                      // 單次下載列數上限
const MAX_PUSH = 3000;                  // 單次上傳列數上限
const STUDENT_CAP = { QUIZ: 500, DAILY: 100, EVENT: 100, EXP: 800 };   // 學生單筆入帳上限（防止偽造金額）

function P_() { return PropertiesService.getScriptProperties(); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function sheet_(name) { const s = ss_(); return s.getSheetByName(name) || s.insertSheet(name); }
function err_(code, msg) { const e = new Error(msg); e.code = code; return e; }
function rev_() { return Number(P_().getProperty('rev') || 0); }
/* 與前端相同的簡易雜湊（教室層級防護；前端送來的是密碼雜湊，不傳明文） */
function hash_(s) { let h = 2166136261; s = 'adv35|' + s; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
function syncKey_() { return P_().getProperty('SYNC_KEY') || SYNC_KEY_DEFAULT; }
function tpin_() { const t = P_().getProperty('tpin'); if (t) return t; const i = P_().getProperty('INIT_TEACHER_PIN'); return i ? hash_(i) : ''; }
function copy_(o) { const c = {}; Object.keys(o).forEach(function (k) { c[k] = o[k]; }); return c; }

/* ---------- 一次性工具：試用結束後清空全部資料（只能在 Apps Script 編輯器手動執行，網頁呼叫不到）----------
 * 兩步驟防誤觸：先執行 armResetAllData（5 分鐘內有效），再執行 resetAllData。結果看「執行記錄」。
 * 會刪除：_Store、Transactions_Readable、Balances、AuditLogs 分頁，以及各班名冊索引（C:* 指令碼屬性）。
 * 會保留：SYNC_KEY、INIT_TEACHER_PIN、tpin（教師密碼）、rev。執行前請先複製一份試算表當備份。 */
function armResetAllData() { P_().setProperty('resetArmed', String(Date.now())); Logger.log('已武裝：5 分鐘內執行 resetAllData 才會真的清空。'); }
function resetAllData() {
  const t = Number(P_().getProperty('resetArmed') || 0);
  if (!t || Date.now() - t > 300000) { Logger.log('尚未武裝或已逾時：請先執行 armResetAllData，再在 5 分鐘內執行 resetAllData。什麼都沒有刪除。'); return; }
  P_().deleteProperty('resetArmed');
  ['_Store', 'Transactions_Readable', 'Balances', 'AuditLogs'].forEach(function (n) { const s = ss_().getSheetByName(n); if (s) { if (ss_().getSheets().length <= 1) ss_().insertSheet('資料'); ss_().deleteSheet(s); } });
  const all = P_().getProperties(); let n = 0;
  Object.keys(all).forEach(function (k) { if (k.indexOf('C:') === 0 || k === 'lastReadable') { P_().deleteProperty(k); n++; } });
  new Store_();   // 重新建立空的 _Store（含標題列）
  Logger.log('已清空：刪除分頁並清除 ' + n + ' 筆名冊索引。請接著到老師的裝置按「清除本機資料」，再重新建立班級與學生。');
}

/* ---------- 憑證與錯誤次數限制 ---------- */
function newToken_(ctx) { const t = Utilities.getUuid(); CacheService.getScriptCache().put('tok:' + t, JSON.stringify(ctx), TOKEN_TTL); return t; }
function auth_(token) { const s = token && CacheService.getScriptCache().get('tok:' + token); if (!s) throw err_('AUTH', '登入已過期，請重新登入'); return JSON.parse(s); }
function guard_(who) {   // 連續錯誤 8 次鎖 10 分鐘；6 小時內累計錯誤 24 次再鎖 6 小時，防止暴力猜密碼
  const c = CacheService.getScriptCache(), k = 'f:' + who, kk = 'ff:' + who, n = Number(c.get(k) || 0), nn = Number(c.get(kk) || 0);
  if (nn >= 24) throw err_('LOCKED', '今天嘗試次數過多，請稍後（約 6 小時）再試，或請老師協助');
  if (n >= 8) throw err_('LOCKED', '嘗試次數過多，請 10 分鐘後再試');
  return { fail: function () { c.put(k, String(n + 1), 600); c.put(kk, String(nn + 1), 21600); }, ok: function () { c.remove(k); c.remove(kk); } };
}

/* ---------- 入口 ---------- */
function doGet(e) { return handle_('GET', (e && e.parameter) || {}, null); }
function doPost(e) {
  let body = {}; try { body = JSON.parse((e.postData && e.postData.contents) || '{}'); } catch (x) { return out_({ ok: false, code: 'BAD', error: '資料格式錯誤' }); }
  return handle_('POST', (e && e.parameter) || {}, body);
}
function handle_(method, p, body) {
  try {
    const act = p.action || 'ping', given = String(p.key || ''), keyOk = given === syncKey_();
    if (given && !keyOk) return out_({ ok: false, code: 'KEY', error: '同步密鑰不正確' });   // 帶了錯的密鑰：一律拒絕（舊裝置設定錯誤）
    const needKey = function () { if (!keyOk) throw err_('KEY', '這個操作需要同步密鑰（請從老師的裝置設定）'); };
    if (act === 'ping') return out_({ ok: true, rev: rev_(), v: VER, now: Date.now() });
    if (act === 'roster') return out_(keyOk ? roster_(true) : { ok: true, classes: [], students: [] });   // 無密鑰（學生入口）：不提供名冊
    if (act === 'csv') { needKey(); return out_(csv_(p.url)); }
    if (act === 'tlogin') { needKey(); if (!tpin_()) throw err_('NOPIN', '教師密碼尚未設定：請到 Apps Script「專案設定 → 指令碼屬性」新增 INIT_TEACHER_PIN'); const g = guard_('teacher'); if (String(body.ph || '') !== tpin_()) { g.fail(); throw err_('PIN', '密碼不正確'); } g.ok(); return out_({ ok: true, token: newToken_({ role: 'teacher' }), weak: tpin_() === hash_('1234') }); }
    if (act === 'slogin') return out_(slogin_(body));
    const ctx = auth_(method === 'GET' ? p.token : body.token);
    if (ctx.role === 'teacher') needKey();   // 學生只憑登入憑證；教師仍須同步密鑰
    if (act === 'tpin') {   // 修改教師密碼：由雲端驗證舊密碼並直接寫入，成功才算數（不再靠資料同步夾帶）
      if (ctx.role !== 'teacher') throw err_('DENY', '只有教師可以修改密碼');
      const g = guard_('teacher'); if (String(body.old || '') !== tpin_()) { g.fail(); throw err_('PIN', '目前密碼不正確'); }
      const nw = String(body.nw || ''); if (!nw || nw === hash_('1234')) throw err_('BAD', '新密碼不可為空或使用 1234');
      P_().setProperty('tpin', nw); g.ok(); return out_({ ok: true });
    }
    if (act === 'pull') return out_(pull_(ctx, Number(p.since || 0)));
    if (act === 'push') {
      const lock = LockService.getScriptLock(); lock.waitLock(25000);
      try { return out_(push_(ctx, body)); } finally { try { lock.releaseLock(); } catch (x) { } }
    }
    if (act === 'rebuild') { if (ctx.role !== 'teacher') throw err_('DENY', '只有教師可以重建'); rebuildReadable_(); return out_({ ok: true }); }
    return out_({ ok: false, code: 'BAD', error: '未知動作' });
  } catch (err) { return out_({ ok: false, code: err.code || 'ERR', error: String(err.message || err) }); }
}
function csv_(u) {   // 代抓 Google 試算表 CSV（繞過瀏覽器 CORS）
  u = String(u || '');
  if (!/^https:\/\/docs\.google\.com\/spreadsheets\//.test(u)) throw err_('BAD', '只允許 Google 試算表網址');
  const r = UrlFetchApp.fetch(u, { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } });
  if (r.getResponseCode() !== 200) throw err_('BAD', '抓取失敗 HTTP ' + r.getResponseCode());
  return { ok: true, csv: r.getContentText() };
}

/* ---------- 班級／學生名冊（登入畫面用，只含座號與姓名，不含密碼） ---------- */
function loadMaps_() {
  const all = P_().getProperties(), m = { cls: {}, sid: {}, gid: {} };
  Object.keys(all).forEach(function (k) { if (k.indexOf('C:') === 0) m.cls[k.slice(2)] = JSON.parse(all[k]); });
  derive_(m); return m;
}
function derive_(m) {
  m.sid = {}; m.gid = {};
  Object.keys(m.cls).forEach(function (cid) {
    const c = m.cls[cid];
    Object.keys(c.st).forEach(function (s) { m.sid[s] = { cid: cid, seat: c.st[s][0], name: c.st[s][1], gid: c.st[s][2] || '' }; });
    Object.keys(c.g).forEach(function (g) { m.gid[g] = cid; });
  });
}
function roster_(full) {
  const m = loadMaps_(), classes = [], students = [];
  Object.keys(m.cls).forEach(function (cid) { const c = m.cls[cid]; if (c.del || !c.name) return; classes.push({ id: cid, name: c.name }); });
  Object.keys(m.sid).forEach(function (s) { const x = m.sid[s]; if (m.cls[x.cid] && !m.cls[x.cid].del) students.push({ id: s, classId: x.cid, seat: x.seat, name: full ? x.name : '' }); });
  return { ok: true, classes: classes, students: students };
}
/* 寫入 classes / students / groups 時同步更新名冊對照表 */
function noteRow_(m, dirty, t, o) {
  if (t === 'classes') { const c = m.cls[o.id] || (m.cls[o.id] = { name: '', st: {}, g: {} }); c.name = o.name || ''; c.del = !!(o.deleted || o.archived); dirty[o.id] = 1; }
  else if (t === 'students') {
    Object.keys(m.cls).forEach(function (cid) { if (m.cls[cid].st[o.id] && (o.deleted || cid !== o.classId)) { delete m.cls[cid].st[o.id]; dirty[cid] = 1; } });
    if (!o.deleted) { const c = m.cls[o.classId] || (m.cls[o.classId] = { name: '', st: {}, g: {} }); c.st[o.id] = [o.seat, o.name, o.groupId || '']; dirty[o.classId] = 1; }
  } else if (t === 'groups') {
    Object.keys(m.cls).forEach(function (cid) { if (m.cls[cid].g[o.id] && (o.deleted || cid !== o.classId)) { delete m.cls[cid].g[o.id]; dirty[cid] = 1; } });
    if (!o.deleted) { const c = m.cls[o.classId] || (m.cls[o.classId] = { name: '', st: {}, g: {} }); c.g[o.id] = 1; dirty[o.classId] = 1; }
  }
}
/* 名冊索引自我修復：登入時若索引找不到這位學生，就直接從 _Store 的 classes / students / groups 重建全部索引（每 2 分鐘最多一次） */
function rebuildRoster_() {
  const st = new Store_(); if (st.n < 1) return 0;
  const vals = st.sh.getRange(2, 2, st.n, 4).getValues(), maps = { cls: {}, sid: {}, gid: {} }, dirty = {}; let cnt = 0;
  ['classes', 'students', 'groups'].forEach(function (tb) {   // 先班級、再學生與小組（noteRow_ 會用到班級）
    for (let i = 0; i < vals.length; i++) {
      if (vals[i][0] !== tb || !vals[i][3]) continue;
      let o; try { o = JSON.parse(vals[i][3]); } catch (e) { continue; } if (!o || !o.id) continue;
      noteRow_(maps, dirty, tb, o); cnt++;
    }
  });
  Object.keys(dirty).forEach(function (cid) { P_().setProperty('C:' + cid, JSON.stringify(maps.cls[cid])); });
  return cnt;
}
function findSid_(cn, seat) {
  const m = loadMaps_(), norm = function (x) { return String(x || '').replace(/\s+/g, '').toLowerCase(); }; let sid = '';
  Object.keys(m.cls).forEach(function (cid) { const c = m.cls[cid]; if (!sid && !c.del && norm(c.name) === norm(cn)) Object.keys(c.st).forEach(function (s) { if (!sid && Number(c.st[s][0]) === seat) sid = s; }); });
  return sid;
}
function slogin_(body) {
  let sid = String(body.sid || ''), cn = String(body.cname || '');
  if (!sid && cn) {   // 以班級名稱＋座號登入：由伺服器比對，登入畫面不需要名冊（找不到與密碼錯誤回同樣訊息）
    const seat = parseInt(body.seat, 10) || 0, norm = function (x) { return String(x || '').replace(/\s+/g, '').toLowerCase(); };
    sid = findSid_(cn, seat);
    if (!sid) {   // 索引可能過期或缺漏 → 從資料表重建一次再找（2 分鐘內不重複重建，避免被亂猜拖慢）
      const cc = CacheService.getScriptCache();
      if (!cc.get('rr')) { cc.put('rr', '1', 120); try { rebuildRoster_(); } catch (er) { console.error(er); } sid = findSid_(cn, seat); }
    }
    if (!sid) { const g0 = guard_('x:' + norm(cn) + ':' + seat); g0.fail(); throw err_('PIN', '班級、座號或密碼不正確'); }
  }
  const g = guard_('s:' + sid);
  const st = new Store_(), row = st.index()['students|' + sid], o = row ? st.getJson(row) : null;
  if (!o || o.deleted || String(body.ph || '') !== (o.pin || hash_('0000'))) { g.fail(); throw err_('PIN', body.cname ? '班級、座號或密碼不正確' : '密碼不正確'); }
  g.ok(); return { ok: true, token: newToken_({ role: 'student', sid: sid }), classId: o.classId, sid: sid };
}

/* ---------- 逐筆儲存：_Store 分頁（key | table | id | rev | json） ---------- */
function Store_() {
  let sh = ss_().getSheetByName(STORE);
  if (!sh) { sh = ss_().insertSheet(STORE); sh.getRange(1, 1, 1, 5).setValues([['key', 'table', 'id', 'rev', 'json']]); sh.setFrozenRows(1); }
  this.sh = sh; this.n = Math.max(0, sh.getLastRow() - 1); this.idx = null;
}
Store_.prototype.index = function () {
  if (!this.idx) {
    const m = {};
    if (this.n > 0) { const ks = this.sh.getRange(2, 1, this.n, 1).getValues(); for (let i = 0; i < ks.length; i++) m[ks[i][0]] = i + 2; }
    this.idx = m;
  }
  return this.idx;
};
Store_.prototype.getJson = function (row) { const v = this.sh.getRange(row, 5).getValue(); return v ? JSON.parse(v) : null; };

/* ---------- 學生寫入規則：只准寫自己的資料，金額有上限 ---------- */
function studentRule_(ctx, maps, st, t, o, row) {
  const sid = ctx.sid, me = maps.sid[sid];
  const bad = function (why) { return { ok: false, why: why }; };
  if (!me) return bad('查無學生');
  switch (t) {
    case 'transactions': {
      const k = o.kind, a = String(o.acct || ''), ak = a.charAt(0), aid = a.slice(2), amt = Number(o.amt);
      if (!Number.isInteger(amt) || amt === 0) return bad('金額不合法');
      if (k === 'REVERSAL') {   // 只允許沖銷「自己帳戶、同額的支出」（例如購買失敗退款）
        const r = st.index()['transactions|' + o.reversalOf]; const ex = r ? st.getJson(r) : null;
        if (!ex || ex.kind !== 'SPEND' || ex.acct !== a || ex.amt !== -amt) return bad('沖銷對象不符');
        if (!((ak === 's' && aid === sid) || (ak === 'g' && aid === me.gid))) return bad('非本人帳戶');
        return { ok: true };
      }
      if (['QUIZ', 'DAILY', 'EVENT', 'SPEND', 'EXP'].indexOf(k) < 0) return bad('學生不可寫入此類交易');
      if (k === 'SPEND') { if (amt > 0) return bad('支出需為負數'); if (!((ak === 's' && aid === sid) || (ak === 'g' && aid === me.gid))) return bad('非本人帳戶'); return { ok: true }; }
      if (amt < 0 || amt > STUDENT_CAP[k]) return bad('金額超出上限');
      if (k === 'EXP' && String(o.refKey || '').indexOf('FB:') === 0) {   // 自由對戰：每人每日最多 3 場（交易 id 含場次，後端不允許重複 id）
        const m = /^FB_(.+)_(\d{4}-\d{2}-\d{2})_([123])$/.exec(String(o.id || ''));
        if (!m || m[1] !== sid || o.refKey !== 'FB:' + sid + ':' + m[2] + ':' + m[3]) return bad('對戰紀錄格式不符');
        const ms = 86400000, now = Date.now(), ok = [0, -1, 1].some(function (d) { return Utilities.formatDate(new Date(now + d * ms), 'Asia/Taipei', 'yyyy-MM-dd') === m[2]; });
        if (!ok) return bad('對戰日期不符');
        if (amt > 60) return bad('金額超出上限');
      }
      if (k === 'EXP' && String(o.refKey || '').indexOf('AR:') === 0) return bad('一對一對決的 EXP 只能由老師發放');
      if (k === 'EXP' && String(o.refKey || '').indexOf('BS:') === 0) {   // 全班打怪物獎勵：該場必須已結束、自己有戰績，金額不超過 40 + (勝利 20)
        const m = /^BS_(.+)_(.+)$/.exec(String(o.id || '')), rid = m && m[1];
        if (!m || m[2] !== sid || o.refKey !== 'BS:' + sid + ':' + rid) return bad('怪物戰紀錄格式不符');
        const rr = st.index()['bossRuns|' + rid], run = rr ? st.getJson(rr) : null, hr = st.index()['bossHits|BH_' + rid + '_' + sid], hit = hr ? st.getJson(hr) : null;
        if (!run || run.status !== 'ended' || run.classId !== me.cid) return bad('怪物戰尚未結束');
        if (!hit || !(hit.n > 0)) return bad('沒有參戰紀錄');
        if (amt > 40 + (run.win ? 20 : 0)) return bad('金額超出上限');
      }
      if (k === 'EXP') { if (ak !== 'x' || o.cur !== 'EXP' || !o.meta || o.meta.studentId !== sid) return bad('EXP 帳戶不符'); return { ok: true }; }
      if (ak !== 's' || aid !== sid) return bad('非本人帳戶');
      if (k === 'QUIZ' && o.cur !== 'GOLD') return bad('幣別不符');
      if (k === 'DAILY' && o.cur !== 'ORE') return bad('幣別不符');
      return { ok: true };
    }
    case 'arenaMoves': return duelRule_(ctx, maps, st, o, row, bad);   // 一對一（DUEL ARENA）：事件只增不改，由後端蓋章（伺服器時間、答對旗標、骰子）
    case 'bossHits': {   // 怪物戰戰績：只能寫自己的列、數字只增不減且合理
      if (o.studentId !== sid || o.classId !== me.cid || o.id !== 'BH_' + o.runId + '_' + sid) return bad('怪物戰戰績格式不符');
      const rr = st.index()['bossRuns|' + o.runId], run = rr ? st.getJson(rr) : null;
      if (!run || run.classId !== me.cid) return bad('查無這場戰鬥');
      if (run.status === 'ended' && Date.now() - Number(run.endedAt || 0) > 180000) return bad('戰鬥已結束');
      const n = Number(o.n), ok = Number(o.ok), dmg = Number(o.dmg), loss = Number(o.loss || 0), heal = Number(o.heal || 0);
      if (![n, ok, dmg, loss, heal].every(function (x) { return isFinite(x) && x >= 0; })) return bad('數字不合法');
      if (Number(o.aw || 0) > 500 || Number(o.as || 0) > 20000) return bad('離開紀錄不合理');
      if (n > 300 || ok > n || dmg > ok * 400 || loss > (n - ok) * 2 + 1 || heal > ok * 3 + 1) return bad('戰績超出合理範圍');
      if (o.q && typeof o.q === 'object' && Object.keys(o.q).length > 300) return bad('戰績過大');
      const ex = row ? st.getJson(row) : null;
      if (ex && (n < ex.n || dmg < ex.dmg || ok < ex.ok)) return bad('戰績不可減少');
      return { ok: true };
    }
    case 'scoreDrafts': {   // 小老師登記分數：只有本班小老師、只能寫自己的草稿；老師入帳後不可再改；金幣由老師審核才入帳
      const sr = st.index()['students|' + sid], me2 = sr ? st.getJson(sr) : null;
      if (!me2 || !me2.tutor || me2.out) return bad('只有小老師可以登記分數');
      if (o.classId !== me.cid || o.by !== sid || !/^SD_[A-Za-z0-9_\-]{3,60}$/.test(String(o.id || ''))) return bad('草稿格式不符');
      if (o.status !== 'pending') return bad('學生只能送出待審核的草稿');
      if (!String(o.exam || '').trim() || String(o.exam).length > 60) return bad('測驗名稱不合法');
      const ks = Object.keys(o.scores || {}); if (ks.length > 80) return bad('草稿過大');
      for (let i = 0; i < ks.length; i++) { const v = o.scores[ks[i]]; if ((maps.sid[ks[i]] || {}).cid !== me.cid) return bad('含有非本班學生'); if (v !== '' && !(isFinite(v) && Number(v) >= 0 && Number(v) <= 300)) return bad('分數不合法'); }
      const ex = row ? st.getJson(row) : null;
      if (ex && (ex.classId !== me.cid || ex.status === 'approved')) return bad('已入帳的草稿不能修改');
      return { ok: true };
    }
    case 'auditLogs': return { ok: true };
    case 'harvests': case 'learnLogs': case 'attempts': case 'orders': return o.studentId === sid ? { ok: true } : bad('非本人資料');
    case 'inventory': return ((o.ownerType === 's' && o.ownerId === sid) || (o.ownerType === 'g' && o.ownerId === me.gid)) ? { ok: true } : bad('非本人道具');
    case 'students': {
      if (o.id !== sid) return bad('只能修改自己的資料');
      const ex = row ? st.getJson(row) : null; if (!ex) return bad('查無學生');
      const keep = ['id', 'classId', 'groupId', 'seat', 'name', 'grade', 'deleted'], n = copy_(o);
      keep.forEach(function (f) { if (ex[f] === undefined) delete n[f]; else n[f] = ex[f]; });
      return { ok: true, obj: n };
    }
    case 'shopItems': case 'prizes': {   // 學生只能「減少庫存」
      const ex = row ? st.getJson(row) : null;
      if (!ex || ex.stock === null || ex.stock === undefined || typeof o.stock !== 'number' || o.stock >= ex.stock || o.stock < 0) return bad('只能扣減庫存');
      const n = copy_(ex); n.stock = o.stock; n._u = (ex._u || 0) + 1; return { ok: true, obj: n };
    }
    default: return bad('學生不可寫入');
  }
}
/* ---------- 下載範圍：學生只拿自己班級；看不到他人密碼 ---------- */
function ownerClass_(maps, t) {
  const a = String(t.acct || ''), k = a.charAt(0), id = a.slice(2);
  if (k === 's') return (maps.sid[id] || {}).cid; if (k === 'g') return maps.gid[id]; if (k === 'c') return id;
  if (k === 'x') return (maps.sid[(t.meta || {}).studentId] || {}).cid; return undefined;
}
function scopeOut_(ctx, maps, t, o, st) {
  if (ctx.role === 'teacher') { if (t === 'meta') { const m = copy_(o); m.teacherPin = tpin_(); return m; } return o; }
  const me = maps.sid[ctx.sid]; if (!me) return null; const cid = me.cid, gid = me.gid;
  switch (t) {
    case 'classes': return o.id === cid ? o : null;
    case 'students': { if (o.classId !== cid) return null; if (o.id === ctx.sid) return o; const c = copy_(o); delete c.pin; return c; }
    case 'groups': return o.classId === cid ? o : null;
    case 'scoreDrafts': return (o.classId === cid && o.by === ctx.sid) ? o : null;
    case 'bossRuns': case 'bossHits': return o.classId === cid ? o : null;
    case 'arenaMatches': return o.classId === cid ? o : null;
    case 'arenaMoves': return duelScope_(ctx, cid, o, st);
    case 'tasks': case 'shopItems': case 'prizes': case 'customQuestions': case 'qState': return o;
    case 'meta': { const m = copy_(o); delete m.teacherPin;
      ['leaves', 'progress', 'learn', 'battleMix', 'preview'].forEach(function (k) { if (m[k]) { const v = {}; if (m[k][cid] !== undefined) v[cid] = m[k][cid]; m[k] = v; } });   // 只下發本班的請假／單元／進度包
      return m; }
    case 'transactions': return ownerClass_(maps, o) === cid ? o : null;
    case 'inventory': return ((o.ownerType === 's' && o.ownerId === ctx.sid) || (o.ownerType === 'g' && o.ownerId === gid)) ? o : null;
    case 'orders': case 'learnLogs': case 'attempts': return o.studentId === ctx.sid ? o : null;
    default: return null;
  }
}


/* ---------- DUEL ARENA：事件列的驗證、蓋章、遮蔽與合併 ---------- */
const DUEL_QPR = 24, DUEL_START_MS = 2000, DUEL_GRACE_MS = 5000, DUEL_ANS_MS = 20000;
const DUEL_KEY_RE = /^(dice\.[0-3]|fd\.\d{1,2}|side|pick|[1-3]\.\d{1,2}\.(rd|fin|sp|sc|at))$/;
function rnd6_() { let h = parseInt(String(Utilities.getUuid()).replace(/[^0-9a-f]/gi, '').slice(0, 8), 16); if (!isFinite(h)) h = Math.floor(Math.random() * 4294967296); return (h % 6) + 1; }
function duelKeyQ_(mt, K) { const m = /^(\d)\.(\d+)/.exec(K); if (!m) return -1; return ((Number(m[1]) - 1) * (mt.qpr || DUEL_QPR) + Number(m[2])) % Math.max(1, (mt.qs || []).length); }
function duelPaused_(mt, from, to) { let s = 0; (mt.pauses || []).forEach(function (p) { s += Math.max(0, Math.min(p.b || to, to) - Math.max(p.a, from)); }); return s; }
/* 兩列合併：事件只增不改；.at 的已有前綴不變，只接受新增的嘗試 */
function duelMerge_(ex, o) {
  const out = copy_(o), exEv = (ex && ex.ev) || {}, ev = {}; Object.keys(exEv).forEach(function (k) { ev[k] = exEv[k]; });
  Object.keys(o.ev || {}).forEach(function (k) {
    const a = (o.ev || {})[k], b = ev[k];
    if (!b) ev[k] = a; else if (/\.at$/.test(k) && a && a.l && b.l && a.l.length > b.l.length) ev[k] = { l: b.l.concat(a.l.slice(b.l.length)) };
  });
  out.ev = ev; out._u = Math.max(Number(o._u || 0), Number((ex && ex._u) || 0) + 1); out.aw = Math.max(Number(o.aw || 0), Number((ex && ex.aw) || 0)); out.as = Math.max(Number(o.as || 0), Number((ex && ex.as) || 0)); delete out._rv; return out;
}
function duelRule_(ctx, maps, st, o, row, bad) {
  const sid = ctx.sid, me = maps.sid[sid], idx = st.index();
  if (!o || o.studentId !== sid || o.classId !== me.cid || o.id !== 'AM_' + o.matchId + '_' + sid) return bad('對決紀錄格式不符');
  const mr = idx['arenaMatches|' + o.matchId], mt = mr ? st.getJson(mr) : null;
  if (!mt || mt.classId !== me.cid || (mt.p1 !== sid && mt.p2 !== sid)) return bad('你不是這場對決的選手');
  if (mt.status !== 'live') return bad('對決已結束');
  const ex = row ? st.getJson(row) : null, exEv = (ex && ex.ev) || {}, ev = o.ev || {}, keys = Object.keys(ev);
  if (keys.length > 700) return bad('對決紀錄過大'); if (Number(o.aw || 0) > 500 || Number(o.as || 0) > 20000) return bad('離開紀錄不合理');
  const other = mt.p1 === sid ? mt.p2 : mt.p1, orow = idx['arenaMoves|AM_' + o.matchId + '_' + other], oth = orow ? st.getJson(orow) : null, oev = (oth && oth.ev) || {};
  const kr = idx['arenaKeys|AK_' + o.matchId], kd = kr ? st.getJson(kr) : null, now = Date.now(), out = {};
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i], v = ev[k] || {}; if (!DUEL_KEY_RE.test(k)) return bad('事件格式不合：' + k);
    const old = exEv[k], isAt = /\.at$/.test(k);
    if (old && !isAt) { out[k] = old; continue; }
    const K = k.replace(/\.(rd|fin|sp|sc|at)$/, '');
    if (isAt) {
      const l = (v.l || []), ol = old ? old.l : []; if (!Array.isArray(l) || l.length > 4 || l.length < ol.length) return bad('作答紀錄不合');
      const res = ol.slice();
      if (l.length > ol.length) {
        if (exEv[K + '.fin']) return bad('這題已鎖定，不能再作答');
        const rd1 = exEv[K + '.rd'], rd2 = oev[K + '.rd']; if (!rd1 || !rd1.sv || !rd2 || !rd2.sv) return bad('題目尚未開始');
        const t0 = Math.max(rd1.sv, rd2.sv) + DUEL_START_MS, qi = duelKeyQ_(mt, K), corr = kd && kd.c ? kd.c[qi] : -1;
        for (let j = ol.length; j < l.length; j++) {
          const a = Number(l[j].a), t = Number(l[j].t); if (!Number.isInteger(a) || a < 0 || a > 3 || res.some(function (x) { return x.a === a; })) return bad('選項不合');
          if (!isFinite(t) || t < 0) return bad('時間不合');
          const real = now - t0 - duelPaused_(mt, t0, now); if (real < -300) return bad('題目尚未開始');
          res.push({ a: a, t: Math.min(DUEL_ANS_MS + 1500, Math.max(Math.round(t), Math.round(real - DUEL_GRACE_MS), 0)), ok: a === corr ? 1 : 0, sv: now, lc: Number(l[j].lc) || 0 });
        }
      }
      out[k] = { l: res }; continue;
    }
    // 新事件：只留白名單欄位，蓋上伺服器時間
    const e = { sv: now, lc: Number(v.lc) || 0 };
    if (/^(dice|fd)\./.test(k)) {
      const n = Number(k.split('.')[1]);
      if (n > 0) { const pa = (exEv[k.split('.')[0] + '.' + (n - 1)] || ev[k.split('.')[0] + '.' + (n - 1)] || {}).v, pb = (oev[k.split('.')[0] + '.' + (n - 1)] || {}).v; if (!pa || !pb || pa !== pb) return bad('沒有同點，不能重擲'); }
      e.v = rnd6_();
    } else if (k === 'side') { if (v.s === 'auto') e.s = Math.random() < 0.5 ? 'L' : 'R'; else if (v.s === 'L' || v.s === 'R') e.s = v.s; else return bad('場地不合'); }
    else if (k === 'pick') { e.c = String(v.c || '').slice(0, 40); }
    else if (/\.sp$/.test(k)) { if (['n', 's', 'f'].indexOf(v.m) < 0) return bad('必殺選擇不合'); e.m = v.m; }
    else if (/\.sc$/.test(k)) { if (['P', 'G', 'W', 'M'].indexOf(v.z) < 0) return bad('判定不合'); e.z = v.z; e.e = Math.max(-1, Math.min(10000, Math.round(Number(v.e) || 0))); }
    else if (/\.fin$/.test(k)) { if (!exEv[K + '.rd'] && !ev[K + '.rd']) return bad('題目尚未開始'); }
    out[k] = e;
  }
  const n = copy_(o); n.ev = out; delete n._rv; return { ok: true, obj: duelMerge_(ex, n) };
}
/* 下載：對手的列依「你是否也完成同一階段」遮蔽；自己的列附上已完成題目的正解與詳解（_rv）*/
function duelScope_(ctx, cid, o, st) {
  if (o.classId !== cid) return null; const idx = st ? st.index() : {};
  const mr = idx['arenaMoves|AM_' + o.matchId + '_' + ctx.sid], mine = mr ? st.getJson(mr) : null, mev = (mine && mine.ev) || {}, c = copy_(o); c.ev = {};
  if (o.studentId === ctx.sid) {
    c.ev = o.ev || {}; const rv = {}, mm = idx['arenaMatches|' + o.matchId], mt = mm ? st.getJson(mm) : null, kr = idx['arenaKeys|AK_' + o.matchId], kd = kr ? st.getJson(kr) : null;
    if (mt && kd) Object.keys(c.ev).forEach(function (k) { if (/\.fin$/.test(k)) { const K = k.slice(0, -4), qi = duelKeyQ_(mt, K); if (qi >= 0) rv[K] = { c: kd.c[qi], x: kd.x[qi] || '' }; } });
    c._rv = rv; return c;
  }
  Object.keys(o.ev || {}).forEach(function (k) {
    const v = o.ev[k];
    if (k === 'pick' || /\.sc$/.test(k) || /^(dice|fd)\./.test(k)) { if (mev[k]) c.ev[k] = v; }
    else if (/\.at$/.test(k)) { const fin = mev[k.slice(0, -3) + '.fin']; c.ev[k] = { l: (v.l || []).map(function (x) { const y = { t: x.t, ok: x.ok, sv: x.sv }; if (fin) y.a = x.a; return y; }) }; }
    else c.ev[k] = v;
  });
  return c;
}

/* ---------- 上傳（只送有變動的列） ---------- */
function push_(ctx, body) {
  const rows = body.rows || {}, st = new Store_(), idx = st.index(), maps = loadMaps_(), R = rev_() + 1;
  const adds = [], upds = [], rej = [], dirty = {}, bumps = []; let acc = 0, total = 0;
  ALL_T.forEach(function (t) {
    const arr = rows[t]; if (!arr || !arr.length) return;
    const single = SINGLE.indexOf(t) >= 0, isApp = APPEND_ONLY.indexOf(t) >= 0;
    arr.forEach(function (o0) {
      if (!o0 || typeof o0 !== 'object' || ++total > MAX_PUSH) return;
      let o = o0; const id = single ? t : String(o.id || ''); if (!id) return;
      const key = t + '|' + id, row = idx[key];
      if (ctx.role === 'student') {
        const chk = studentRule_(ctx, maps, st, t, o, row);
        if (!chk.ok) { rej.push([t, id, chk.why]); return; }
        if (chk.obj) o = chk.obj;
      } else if (t === 'arenaMoves' && row) {
        o = duelMerge_(st.getJson(row), o);                  // 老師代送事件時也只增不改
      } else if (t === 'meta') {
        o = copy_(o); delete o.teacherPin;                 // 教師密碼雜湊不存進試算表資料列，也不再接受經由資料同步修改密碼（改用 tpin 動作）
      }
      if (row) {
        if (isApp) return;                                   // 流水帳不可修改
        const ex = row > st.n + 1 ? null : st.getJson(row);
        if (ex && (o._u || 0) <= (ex._u || 0)) return;        // 後寫者勝（以 _u 時間戳判斷）
        upds.push([row, R, JSON.stringify(o)]);
      } else { adds.push([key, t, id, R, JSON.stringify(o)]); idx[key] = st.n + 1 + adds.length; }
      if (t === 'arenaMoves' && ctx.role === 'student') bumps.push([String(o.matchId), ctx.sid]);
      noteRow_(maps, dirty, t, o); acc++;
    });
  });
  if (adds.length) {
    const need = st.n + 1 + adds.length;
    if (st.sh.getMaxRows() < need) st.sh.insertRowsAfter(st.sh.getMaxRows(), need - st.sh.getMaxRows() + 500);
    st.sh.getRange(st.n + 2, 1, adds.length, 5).setValues(adds);
  }
  upds.forEach(function (u) { st.sh.getRange(u[0], 4, 1, 2).setValues([[u[1], u[2]]]); });
  bumps.forEach(function (b) {   // 我作答後，對手的列內容（遮蔽後）會改變 → 把對手的列版號推進，讓對手下次同步拿得到
    const mr = idx['arenaMatches|' + b[0]], mt = mr ? st.getJson(mr) : null; if (!mt) return;
    const other = mt.p1 === b[1] ? mt.p2 : mt.p1, orow = idx['arenaMoves|AM_' + b[0] + '_' + other];
    if (orow) { st.sh.getRange(orow, 4, 1, 1).setValues([[R]]); }
  });
  if (acc) {
    P_().setProperty('rev', String(R));
    Object.keys(dirty).forEach(function (cid) { P_().setProperty('C:' + cid, JSON.stringify(maps.cls[cid])); });
    if (ctx.role === 'teacher' && Date.now() - Number(P_().getProperty('lastReadable') || 0) > 600000) { try { rebuildReadable_(); } catch (er) { console.error(er); } }
  }
  return { ok: true, now: Date.now(), rev: acc ? R : rev_(), accepted: acc, nrej: rej.length, rejected: rej.slice(0, 300) };
}

/* ---------- 下載（自 since 之後有變動的列，分頁） ---------- */
function pull_(ctx, since) {
  const R0 = rev_(); if (since > 0 && since >= R0) return { ok: true, now: Date.now(), rev: R0, unchanged: true };
  const st = new Store_(); if (st.n === 0) return { ok: true, rev: R0, rows: {}, n: 0 };
  const revs = st.sh.getRange(2, 4, st.n, 1).getValues(); let hit = [];
  for (let i = 0; i < revs.length; i++) { const rv = revs[i][0]; if (rv > since && rv <= R0) hit.push([rv, i + 2]); }
  hit.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
  let more = false, cut = R0;
  if (hit.length > PAGE) { cut = hit[PAGE - 1][0]; let k = PAGE; while (k < hit.length && hit[k][0] === cut) k++; more = k < hit.length; hit = hit.slice(0, k); }
  const maps = loadMaps_(), outRows = {}; let n = 0;
  let all = null; if (hit.length > 80) all = st.sh.getRange(2, 2, st.n, 4).getValues();
  hit.forEach(function (h) {
    const v = all ? all[h[1] - 2] : st.sh.getRange(h[1], 2, 1, 4).getValues()[0];
    const t = v[0]; if (!v[3]) return; const o = scopeOut_(ctx, maps, t, JSON.parse(v[3]), st); if (!o) return;
    (outRows[t] || (outRows[t] = [])).push(o); n++;
  });
  return { ok: true, now: Date.now(), rev: more ? cut : R0, more: more, rows: outRows, n: n };
}

/* ---------- 人類可讀分頁（教師同步時定期重建，也可從試算表選單手動執行） ---------- */
function onOpen() { try { SpreadsheetApp.getUi().createMenu('冒險者紀錄所').addItem('立即重建可讀帳本', 'rebuildNow').addToUi(); } catch (e) { } }
function rebuildNow() { rebuildReadable_(); }
function rebuildReadable_() {
  const st = new Store_(), db = { transactions: [], students: [], classes: [], groups: [], auditLogs: [] };
  if (st.n > 0) {
    const vals = st.sh.getRange(2, 2, st.n, 4).getValues();
    vals.forEach(function (v) { if (db[v[0]] && v[3]) db[v[0]].push(JSON.parse(v[3])); });
  }
  db.transactions.sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
  db.auditLogs.sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
  writeReadable_(db);
  P_().setProperty('lastReadable', String(Date.now()));
}
function writeReadable_(db) {
  const props = P_();
  const stu = {}; (db.students || []).forEach(function (s) { stu[s.id] = s; });
  const cls = {}; (db.classes || []).forEach(function (c) { cls[c.id] = c; });
  const grp = {}; (db.groups || []).forEach(function (g) { grp[g.id] = g; });
  const comp = {}; (db.students || []).forEach(function (s) { (s.companions || []).forEach(function (c) { comp[c.id] = s; }); });
  function who(s) { return s ? ((cls[s.classId] ? cls[s.classId].name : '') + ' ' + s.seat + '號 ' + s.name) : '（已移除）'; }
  function acct(a) {
    const k = a.charAt(0), id = a.slice(2);
    if (k === 's') return who(stu[id]);
    if (k === 'g') return '【小組公庫】' + (grp[id] ? grp[id].name : id);
    if (k === 'x') return who(comp[id]) + '（夥伴EXP）';
    return '班級系統帳';
  }
  const tx = db.transactions || [];
  if (String(tx.length) !== props.getProperty('txCount')) {
    const sh = sheet_('Transactions_Readable'); sh.clear();
    const head = ['時間', '帳戶', '類型', '項目', '礦石異動', '金幣異動', 'EXP異動', '礦石餘額', '金幣餘額', '備註', '操作者', '沖銷對象', '交易ID'];
    const run = {}, rows = tx.map(function (t) {
      const r = run[t.acct] || (run[t.acct] = { ORE: 0, GOLD: 0 }); if (t.cur !== 'EXP') r[t.cur] += t.amt;
      return [new Date(t.ts), acct(t.acct), t.kind, t.source, t.cur === 'ORE' ? t.amt : '', t.cur === 'GOLD' ? t.amt : '', t.cur === 'EXP' ? t.amt : '',
        t.cur === 'EXP' ? '' : r.ORE, t.cur === 'EXP' ? '' : r.GOLD, t.note || '', t.op || '', t.reversalOf || '', t.id];
    });
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#fde68a');
    if (rows.length) { sh.getRange(2, 1, rows.length, head.length).setValues(rows); sh.getRange(2, 1, rows.length, 1).setNumberFormat('yyyy/mm/dd hh:mm'); }
    sh.setFrozenRows(1); props.setProperty('txCount', String(tx.length));
  }
  const bal = {}; tx.forEach(function (t) { const k = t.acct; const r = bal[k] || (bal[k] = { ORE: 0, GOLD: 0, EXP: 0 }); r[t.cur] += t.amt; });
  const bs = sheet_('Balances'); bs.clear();
  const brow = [['班級', '座號', '姓名', '年級', '礦石', '金幣']];
  (db.students || []).filter(function (s) { return !s.deleted; }).sort(function (a, b) { return String(a.classId).localeCompare(b.classId) || a.seat - b.seat; }).forEach(function (s) {
    const r = bal['s:' + s.id] || { ORE: 0, GOLD: 0 }; brow.push([cls[s.classId] ? cls[s.classId].name : '', s.seat, s.name, s.grade, r.ORE, r.GOLD]);
  });
  (db.groups || []).forEach(function (g) { const r = bal['g:' + g.id] || { ORE: 0 }; brow.push(['【小組公庫】', '', g.name, '', r.ORE, 0]); });
  bs.getRange(1, 1, brow.length, 6).setValues(brow); bs.getRange(1, 1, 1, 6).setFontWeight('bold').setBackground('#bae6fd'); bs.setFrozenRows(1);
  const al = (db.auditLogs || []).slice(-1000), as = sheet_('AuditLogs'); as.clear();
  const arow = [['時間', '操作者', '動作', '內容', '參考']].concat(al.map(function (a) { return [new Date(a.ts), a.op, a.action, a.detail, a.ref || '']; }));
  as.getRange(1, 1, arow.length, 5).setValues(arow); as.getRange(1, 1, 1, 5).setFontWeight('bold').setBackground('#d9f99d'); as.setFrozenRows(1);
}

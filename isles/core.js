/* 數學島共用程式：進度儲存、每日任務、題目挑選、答題面板。需先載入 engine.js 與 bank.js */
(function () {
  const PRE = 'mathIsles';
  const S = {
    get(k, d) { try { const v = MS.getItem(PRE + '.' + k); return v ? JSON.parse(v) : (d === undefined ? {} : d); } catch (e) { return d === undefined ? {} : d; } },
    set(k, v) { try { MS.setItem(PRE + '.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  const pad = n => String(n).padStart(2, '0');
  const dstr = t => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const today = () => dstr(Date.now());
  const yest = () => dstr(Date.now() - 864e5);
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---- 島嶼設定：六座學期島＋會考塔島 ---- */
  const ISLES = [
    { k: 'A', tag: '7上', name: '整數分數島', topic: '整數運算、因數倍數、分數、指數、一元一次方程式', col: '#d9653b', glyph: '±', units: 12, ready: true, file: 'A.html' },
    { k: 'B', tag: '7下', name: '方程組統計島', topic: '二元一次聯立、坐標平面、比例、不等式、統計圖表、線對稱', col: '#2f8fb5', glyph: 'x,y', units: 11, ready: true, file: 'B.html' },
    { k: 'C', tag: '8上', name: '式與根號島', topic: '乘法公式、多項式、平方根、畢氏定理、因式分解、一元二次方程式', col: '#6a5acd', glyph: '√', units: 13, ready: true, file: 'C.html' },
    { k: 'D', tag: '8下', name: '數列幾何島', topic: '等差等比數列、一次函數、三角形全等、平行與四邊形', col: '#3e9b6c', glyph: '∠', units: 12, ready: true, file: 'D.html' },
    { k: 'E', tag: '9上', name: '相似圓島', topic: '連比、比例線段、相似形、圓的性質、推理證明、三角形的心', col: '#c0508a', glyph: '○', units: 8, ready: true, file: 'E.html' },
    { k: 'F', tag: '9下', name: '函數機率島', topic: '二次函數、統計數據分布、機率、柱體錐體與空間概念', col: '#c99a1e', glyph: 'f(x)', units: 7, ready: true, file: 'F.html' },
    { k: 'P', tag: '競', name: '競技島', topic: '北極星位置的競技島：擂台限時搶答自己挑戰，同班對戰與全班怪物戰一鍵前往冒險者競技場', col: '#b8892a', glyph: '★', units: 0, ready: true, file: 'P.html', special: true, arena: true },
    { k: 'T', tag: '考', name: '會考減C塔島', topic: '依 78 個會考考點無限出題，模擬會考計時作答、弱點診斷；加A 挑戰收錄第 16 題之後的進階題型', col: '#1f4b73', glyph: '∞', units: 0, ready: true, file: 'exam.html', special: true }
  ];
  const ISLE_BY = Object.fromEntries(ISLES.map(i => [i.k, i]));
  /* 寒假限定島（方塊玄龜島）：只在預告期／開放期才加進島嶼清單；日期與判斷在 evt.js、event.json */
  function eventIsle(ev) {
    if (!ev || (ev.phase !== 'tease' && ev.phase !== 'open') || ISLE_BY.G) return null;
    const t = { k: 'G', tag: '寒', name: '方塊玄龜島', topic: '寒假限定：冰封方塊王國的入口，由玄龜帶路，傳送到冒險者學習紀錄所的限定關卡', col: '#4aa3c8', glyph: '龜', units: 0, ready: true, file: 'G.html', special: true, event: true, phase: ev.phase, note: ev.openMD + ' 浮出海面', until: ev.lastMD };
    ISLES.push(t); ISLE_BY.G = t; return t;
  }
  /* 題庫單元 → 島 */
  function isleOfBank(q) {
    const u = q.unit, g = q.grade, sem = u[0] === '上' ? 'up' : u[0] === '下' ? 'down' : 'other';
    if (g === 7) return sem === 'down' ? 'B' : 'A';
    if (g === 8) return sem === 'down' ? 'D' : 'C';
    return sem === 'up' ? 'E' : 'F';
  }
  /* 減C考點 → 島（學習這個考點的學期） */
  const CON_ISLE = {};
  const assign = (k, s) => s.split(' ').forEach(c => CON_ISLE[c] = k);
  assign('A', 'INT_OPS ABS_NUM GCD LCM_GCD SQ_SMALLEST FRAC_ADD FRAC_MIX EXP_LAW POW_PROD SCI_NOTE SCI_MUL NEG_EXP LINEAR_EQ_1 LINEAR_EQ_2 FRAC_EQ POLY_ADD PERCENT');
  assign('B', 'SYS_EQ WORD_SYS COORD_PT QUADRANT RATIO GEAR_RATIO INEQ INEQ_NEG WORD_INEQ MEAN MEDIAN MEDIAN6 MODE FREQ_MEAN MEAN_ADD BAR_CHART SYM_SHAPE SYM_PROP SHIFT REFLECT');
  assign('C', 'EXPAND EXPAND_SQ POLY_DIV SQRT SQRT_ADD SQRT_SQ SQRT_DIST PYTH DIST FACTOR FACTOR_CROSS SQ_DIFF XY_SUM QUAD_SOL HISTOGRAM');
  assign('D', 'AP_SEQ AP_SUM ANGLE TRI_EXT POLY_ANGLE EXT_POLY PARALLEL SPEC_RIGHT MIDLINE AREA COORD_TRI');
  assign('E', 'SIMILAR SIM_LEN CIRCLE_ANG CHORD_DIST SECTOR CENTROID');
  assign('F', 'QUAD_VERTEX PROB PROB_TREE DICE_SUM BOX_DATA BOX_FIG NET_PYR NET_CONE NET_PRISM');

  /* ---- 姆姆與六區徽章 ---- */
  const MUMU = { meet: '你終於來了，我等你很久了。', good: '很好，這就是數學的感覺。', bad: '沒關係，算錯也是算，重新算一次就好。', win: '解開數學，就能打包世界。做得好。' };
  const ZONES = [
    { k: 'num', name: '數源荒原', sub: '數與量', col: '#c9822f', icon: '√', line: '所有數字，都是從這裡挖出來的。' },
    { k: 'alg', name: '演算工廠', sub: '代數', col: '#7a5fd0', icon: 'x', line: '在這裡，算式就是動力。' },
    { k: 'geo', name: '幾何王國', sub: '幾何', col: '#2f9a78', icon: '△', line: '用圖形，把世界拼回來。' },
    { k: 'fun', name: '函數之塔', sub: '函數與坐標', col: '#3a86c8', icon: 'f', line: '往上爬，看見變化的規律。' },
    { k: 'pro', name: '機率之海', sub: '機率與統計', col: '#2aa5b8', icon: '%', line: '運氣，也要算過才算。' },
    { k: 'log', name: '推理迷宮', sub: '邏輯與證明', col: '#8a4fa0', icon: '∴', line: '沒有蠻力，只有邏輯能出去。', pending: true }
  ];
  const ZONE_BY = Object.fromEntries(ZONES.map(z => [z.k, z]));
  const FUN_CON = 'QUADRANT COORD_PT SHIFT COORD_TRI QUAD_VERTEX'.split(' ');
  function zoneOfCon(con) {
    if (FUN_CON.includes(con)) return 'fun';
    const d = RC_GEN[con] && RC_GEN[con][0];
    return d === 'number' ? 'num' : d === 'algebra' ? 'alg' : d === 'stats' ? 'pro' : 'geo';
  }
  /* 題庫單元 → 領域（依年級與章節） */
  function zoneOfBank(q) {
    const u = q.unit, g = q.grade, m = /^(上|下)(\d)-(\d)/.exec(u), sem = m && m[1], c = m && +m[2], s = m && +m[3];
    if (!m) return /函數/.test(u) ? 'fun' : /三角函數/.test(u) ? 'geo' : 'num';
    if (g === 7) return sem === '上' ? (c <= 2 ? 'num' : 'alg') : ({ 1: 'alg', 2: 'fun', 3: 'num', 4: 'alg', 5: 'pro', 6: 'geo' }[c]);
    if (g === 8) return sem === '上' ? (c === 2 ? (s === 3 ? 'geo' : 'num') : c === 5 ? 'pro' : 'alg') : (c === 1 ? 'alg' : c === 2 ? 'fun' : 'geo');
    return sem === '上' ? (c === 3 && s === 1 ? 'log' : 'geo') : (c === 1 ? 'fun' : c === 2 ? 'pro' : 'geo');
  }
  const zoneCons = z => Object.keys(RC_GEN).filter(c => zoneOfCon(c) === z);
  const BADGE_NEED = 25, BADGE_ACC = 0.7;
  function zoneStats() {
    const idx = Object.fromEntries(BANK.map(q => [q.id, zoneOfBank(q)])), st = {};
    ZONES.forEach(z => st[z.k] = { score: 0, att: 0 });
    ISLES.forEach(i => { if (i.special) return; const a = (S.get('isle.' + i.k).answered) || {}; Object.keys(a).forEach(id => { const z = idx[id]; if (!z) return; st[z].att++; if (a[id]) st[z].score++; }); });
    const by = S.get('cap').byCon || {}; Object.keys(by).forEach(c => { if (!RC_GEN[c]) return; const z = zoneOfCon(c); st[z].score += by[c][0]; st[z].att += by[c][1]; });
    const list = ZONES.map(z => { const r = st[z.k], acc = r.att ? r.score / r.att : 0; return { ...z, score: r.score, att: r.att, acc, have: !z.pending && r.score >= BADGE_NEED && acc >= BADGE_ACC, total: BANK.filter(q => idx[q.id] === z.k).length }; });
    const need = list.filter(z => !z.pending), got = need.filter(z => z.have).length;
    return { list, got, need: need.length, open: got === need.length, cleared: !!S.get('temple').cleared };
  }

  /* ---- 每日任務 ---- */
  const subs = [];
  const fire = () => subs.forEach(f => { try { f(); } catch (e) {} });
  function dailyGet() {
    let d = S.get('daily');
    if (d.date !== today()) d = { date: today(), c: 0, lab: 0, npc: 0, streak: d.last === yest() || d.last === today() ? (d.streak || 0) : 0, last: d.last || '', best: d.best || 0 };
    return d;
  }
  function dailyAdd(f) {
    const d = dailyGet(); d[f] = (d[f] || 0) + 1;
    if (d.c >= 3 && d.lab >= 1 && d.npc >= 2 && d.last !== today()) { d.streak = (d.streak || 0) + 1; d.last = today(); d.best = Math.max(d.best || 0, d.streak); }
    S.set('daily', d); fire();
  }
  const dailyView = () => { const d = dailyGet(); return { streak: d.streak || 0, done: d.last === today(), tasks: [['答對 3 題會考題', d.c, 3], ['完成 1 個動手實驗', d.lab, 1], ['和 2 位島民聊天', d.npc, 2]] }; };


  /* ---- 成就牆：全由既有進度推算，不寫入新資料（連續天數的最佳紀錄除外） ---- */
  function achievements() {
    let stamps = 0, labs = 0, tower = 0, right = 0, full = 0, xm = 0, xmDone = 0;
    ISLES.forEach(t => { if (t.special) return; const p = isleProg(t.k), n = Object.keys(p.stamps).filter(x => p.stamps[x]).length; stamps += n; if (n >= t.units) full++; labs += p.labs || 0; tower += p.tower || 0; right += Object.keys(p.answered).filter(x => p.answered[x]).length; const x = xmasGet(t.k); xm += x.earned; if (x.cleared) xmDone++; });
    const cap = S.get('cap'), d = dailyGet(), z = zoneStats();
    right += cap.ok || 0;
    return [
      { k: 'stamp', name: '集章', icon: '章', col: '#d9653b', val: stamps, tiers: [1, 15, 40], titles: ['初次蓋章', '集章達人', '集章大師'], unit: '個單元章' },
      { k: 'isle', name: '登島', icon: '島', col: '#2f8fb5', val: full, tiers: [1, 3, 6], titles: ['島主', '三島巡禮', '環遊母島'], unit: '座島集滿章' },
      { k: 'right', name: '答題', icon: '✓', col: '#3e9b6c', val: right, tiers: [50, 300, 1000], titles: ['答對 50 題', '答對 300 題', '答對 1000 題'], unit: '題答對' },
      { k: 'lab', name: '小實驗', icon: '實', col: '#6a5acd', val: labs, tiers: [1, 10, 30], titles: ['實驗新手', '實驗熟手', '實驗達人'], unit: '個小實驗' },
      { k: 'streak', name: '連續', icon: '火', col: '#e0702a', val: Math.max(d.best || 0, d.streak || 0), tiers: [3, 7, 14], titles: ['連續 3 天', '連續 7 天', '連續 14 天'], unit: '天連續完成每日任務' },
      { k: 'zone', name: '徽章', icon: '徽', col: '#2aa5b8', val: z.got, tiers: [1, 3, z.need], titles: ['第一枚徽章', '三枚徽章', '集滿徽章'], unit: '枚領域徽章' },
      { k: 'tower', name: '會考塔', icon: '塔', col: '#1f4b73', val: tower + (z.cleared ? 1 : 0), tiers: [1, 8, 20], titles: ['登塔', '塔中常客', '塔頂挑戰者'], unit: '層（含神殿通關）' },
      { k: 'xmas', name: '聖誕樹', icon: '樹', col: '#2f9a58', val: xm, tiers: [5, 30, 90], titles: ['掛上第一批裝飾', '裝飾達人', '聖誕樹設計師'], unit: '件裝飾' },
      { k: 'xdone', name: '佈置完成', icon: '星', col: '#c99a1e', val: xmDone, tiers: [1, 3, 6], titles: ['完成一棵樹', '完成三棵樹', '六島點燈'], unit: '棵聖誕樹完成' }
    ];
  }

  /* ---- 作答紀錄 ---- */
  function isleProg(k) { const p = S.get('isle.' + k); p.answered = p.answered || {}; p.stamps = p.stamps || {}; p.tower = p.tower || 0; return p; }
  function saveIsle(k, p) { S.set('isle.' + k, p); fire(); }
  function capNote(con, ok) {
    const c = S.get('cap'); c.byCon = c.byCon || {}; const r = c.byCon[con] || [0, 0]; r[1]++; if (ok) r[0]++; c.byCon[con] = r;
    c.tot = (c.tot || 0) + 1; c.ok = (c.ok || 0) + (ok ? 1 : 0); S.set('cap', c);
  }
  const bankOf = k => (window.BANK || []).filter(q => isleOfBank(q) === k);
  /* 從單元題庫挑 n 題，優先挑還沒答對的 */
  function pickBank(unitKey, n, prog) {
    const pool = BANK.filter(q => q.unit === unitKey);
    const fresh = shuffle(pool.filter(q => !prog.answered[q.id])), done = shuffle(pool.filter(q => prog.answered[q.id]));
    return fresh.concat(done).slice(0, n).map(q => ({ ...q, src: 'bank' }));
  }
  /* 從考點清單產生 n 題新題（盡量涵蓋不同考點） */
  function freshSet(cons, n) {
    const out = [], seen = new Set(); let guard = 0;
    const order = shuffle(cons);
    while (out.length < n && guard++ < n * 40) {
      const con = order[out.length % order.length] || order[guard % order.length];
      const q = rcFreshQ(con); if (!q || seen.has(q.question)) continue;
      seen.add(q.question); out.push({ ...q, src: 'rc', unit: RC_NAME[con] || con, con });
    }
    return out;
  }
  const consOfLv = (isle, lvs) => Object.keys(RC_GEN).filter(c => CON_ISLE[c] === isle && lvs.includes(RC_GEN[c][1]));

  /* ---- 答題面板 ----
     o: {mount, items, title, need, mode:'learn'|'exam', seconds, onAnswer(item, ok), onDone(res), onExit, again} */
  const imgOk = u => typeof u === 'string' && /^(https:\/\/[^\s"'<>]+|data:image\/(png|jpeg|webp|gif|svg\+xml)[;,][^\s"'<>]+)$/.test(u);
  function runQuiz(o) {
    const el = o.mount, items = o.items, N = items.length, exam = o.mode === 'exam';
    let i = 0, okN = 0, sel = null, hint = false, left = o.seconds || 0, timer = null; const ans = new Array(N).fill(null);
    const fmt = s => Math.floor(s / 60) + ':' + pad(s % 60);
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    function draw() {
      const q = items[i], shown = !exam && sel !== null;
      const opts = q.options.map((t, k) => {
        let cls = 'qz-opt'; if (shown) { if (k === q.answerIndex) cls += ' right'; else if (k === sel) cls += ' wrong'; } else if (exam && k === ans[i]) cls += ' pick';
        return `<button class="${cls}" data-k="${k}" ${shown ? 'disabled' : ''}><span class="n">${'①②③④'[k]}</span><span>${mh(t)}</span></button>`;
      }).join('');
      let fb = '';
      if (shown) {
        const good = sel === q.answerIndex, mis = !good && q.mis && q.mis[sel] ? `<span class="mis">可能的想法：${mh(q.mis[sel])}</span>` : '';
        fb = `<div class="qz-fb ${good ? 'ok' : 'no'}"><div class="mm"><img src="mumu.webp" alt="" width="34" height="34"><b class="h">${good ? MUMU.good : MUMU.bad}${good ? '' : '　正確答案是 ' + '①②③④'[q.answerIndex]}</b></div>${mh(q.explanation || '')}${mis}</div>`;
      }
      const hintHtml = !exam && !shown && q.lifeline ? (hint ? `<div class="qz-hint">提示：${mh(q.lifeline)}</div>` : `<div><button class="btn alt" data-hint style="min-height:36px;padding:4px 12px;font-size:13px">看提示</button></div>`) : '';
      const img = imgOk(q.img) ? `<img class="qimg" alt="附圖" src="${q.img}">` : '';
      const last = i === N - 1;
      el.innerHTML = `<div class="qz"><div class="qz-top"><span class="t">${esc(o.title || '')}</span>${exam ? `<span class="mono" id="qzT">${fmt(left)}</span>` : ''}<span class="mono">${i + 1}/${N}</span></div>
        <div class="qz-bar"><i style="width:${(i + (shown ? 1 : 0)) / N * 100}%"></i></div>
        <div class="qz-q"><span class="qz-tag">${esc(q.unit || '')}</span>${mh(q.question)}${img}</div>${hintHtml}<div class="qz-opts">${opts}</div>${fb}
        <div class="qz-act"><button class="btn alt" data-exit>${exam ? '放棄' : '離開'}</button>
        ${exam ? `<span style="display:flex;gap:8px">${i > 0 ? '<button class="btn alt" data-prev>上一題</button>' : ''}<button class="btn" data-next>${last ? '交卷' : '下一題'}</button></span>` : (shown ? `<button class="btn" data-next>${last ? '看結果' : '下一題'}</button>` : '<span></span>')}</div></div>`;
      el.querySelectorAll('.qz-opt').forEach(b => b.onclick = () => pick(+b.dataset.k));
      const h = el.querySelector('[data-hint]'); if (h) h.onclick = () => { hint = true; draw(); };
      el.querySelector('[data-exit]').onclick = () => { stop(); o.onExit && o.onExit(); };
      const nx = el.querySelector('[data-next]'); if (nx) nx.onclick = next;
      const pv = el.querySelector('[data-prev]'); if (pv) pv.onclick = () => { i--; sel = null; hint = false; draw(); };
    }
    function pick(k) {
      const q = items[i];
      if (exam) { ans[i] = k; draw(); return; }
      if (sel !== null) return;
      sel = k; ans[i] = k; const good = k === q.answerIndex; if (good) okN++;
      o.onAnswer && o.onAnswer(q, good); draw();
    }
    function next() { if (i < N - 1) { i++; sel = null; hint = false; draw(); } else finish(); }
    function finish() {
      stop();
      if (exam) { okN = 0; items.forEach((q, k) => { const good = ans[k] === q.answerIndex; if (good) okN++; o.onAnswer && o.onAnswer(q, good); }); }
      const pass = o.need ? okN >= o.need : null;
      const rv = items.map((q, k) => ({ q, k, good: ans[k] === q.answerIndex })).filter(r => exam || !r.good);
      const rvHtml = rv.length ? `<div class="qz-rv">${rv.map(r => `<div class="${r.good ? 'ok' : 'no'}"><b>第 ${r.k + 1} 題</b>　${mh(r.q.question)}${imgOk(r.q.img) ? `<img class="qimg" alt="附圖" src="${r.q.img}">` : ''}<br>你的答案：${ans[r.k] === null ? '未作答' : mh(r.q.options[ans[r.k]])}　正確答案：${mh(r.q.options[r.q.answerIndex])}<br><span style="color:var(--ink2)">${mh(r.q.explanation || '')}</span></div>`).join('')}</div>` : '';
      el.innerHTML = `<div class="qz"><div class="qz-sum"><div class="qz-top"><span class="t">${esc(o.title || '')}</span></div>
        <div class="big mono">${okN}<span style="font-size:22px;color:var(--ink2)"> / ${N}</span></div>
        <div class="mm"><img src="mumu.webp" alt="" width="34" height="34"><span>${pass === null ? `答對率 ${Math.round(okN / N * 100)}%。` + (okN / N >= .7 ? MUMU.good : MUMU.bad) : pass ? (o.winLine || '通過了，這個單元可以蓋章。' + MUMU.good) : `需要答對 ${o.need} 題才能通過。` + MUMU.bad}</span></div>
        ${rvHtml}<div class="qz-act"><button class="btn alt" data-exit>${o.exitLabel || '回到島上'}</button>${o.again ? '<button class="btn hot" data-again>再來一回</button>' : ''}</div></div></div>`;
      el.querySelector('[data-exit]').onclick = () => o.onExit && o.onExit();
      const ag = el.querySelector('[data-again]'); if (ag) ag.onclick = () => o.again();
      o.onDone && o.onDone({ ok: okN, n: N, pass, ans });
    }
    if (exam && left) timer = setInterval(() => { left--; const t = el.querySelector('#qzT'); if (t) t.textContent = fmt(Math.max(0, left)); if (left <= 0) finish(); }, 1000);
    draw();
    return { stop };
  }


  /* ---- 聖誕樹：只在 12 月出現；答對題目得到裝飾道具 ---- */
  const xmasOn = () => { try { if (MS.getItem(PRE + '.xmas') === '1') return true; if (MS.getItem(PRE + '.xmas') === '0') return false; } catch (e) { } const d = new Date(); return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 10); };
  function xmasGet(k) { const d = S.get('xmas.' + k); d.inv = d.inv || { ball: 0, lamp: 0, gift: 0 }; d.placed = d.placed || []; d.earned = d.earned || 0; return d; }
  const xmasSave = (k, d) => { if (d.cleared && !d.clearedAt) d.clearedAt = Date.now(); S.set('xmas.' + k, d); fire(); };   // 佈置完成的時間（稱號前三名依此排序）
  const XM_NAME = { ball: '彩球', lamp: '小燈', gift: '禮物' };
  function xmasEarn(k) {
    if (!xmasOn()) return null;
    const day = S.get('xmasday'); const dd = day.date === today() ? day : { date: today(), n: 0 };
    if (dd.n >= 15) return null; dd.n++; S.set('xmasday', dd);
    const r = Math.random(), t = r < .7 ? 'ball' : r < .9 ? 'lamp' : 'gift', d = xmasGet(k); d.inv[t]++; d.earned++; xmasSave(k, d); return t;
  }
  function toast(txt) {
    const e = document.createElement('div'); e.textContent = txt; e.setAttribute('role', 'status');
    e.style.cssText = 'position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:#16283a;color:#fff;padding:8px 16px;border-radius:999px;font:700 14px sans-serif;z-index:3000;box-shadow:0 4px 16px rgba(0,0,0,.3);transition:opacity .4s';
    document.body.appendChild(e); setTimeout(() => { e.style.opacity = '0'; }, 1700); setTimeout(() => e.remove(), 2200);
  }

  /* ---- 存檔 ---- */
  const keys = () => { const o = []; try { const ks = MS.keyList(); for (let i = 0; i < ks.length; i++) { const k = ks[i]; if (k && k.indexOf(PRE + '.') === 0) o.push(k); } } catch (e) {} return o.sort(); };
  const snapshot = () => { const d = {}; keys().forEach(k => { try { d[k] = MS.getItem(k); } catch (e) {} }); return d; };

  /* ---- 與冒險者連動：回報作答（夥伴 EXP、錯題本）與進度摘要 ---- */
  function report(q, ok, first) {
    try {
      const b = window.MS && MS.bridge; if (!b) return;
      const r = b.answer(q, !!ok, first !== false);
      if (r && r.gain > 0) setTimeout(() => toast('夥伴 EXP +' + r.gain), 900);
      else if (r && r.noComp && ok) setTimeout(() => toast('孵化夥伴後，答對才會獲得 EXP'), 900);
    } catch (e) { console.error(e); }
  }
  function summary() {
    const i = {}; ISLES.forEach(t => { if (t.special) return; const p = isleProg(t.k); i[t.k] = [Object.keys(p.stamps).filter(x => p.stamps[x]).length, Object.keys(p.answered).filter(x => p.answered[x]).length, Object.keys(p.answered).length, p.tower || 0]; });
    const cap = S.get('cap'), x = ISLES.reduce((a, t) => { if (t.special) return a; const d = xmasGet(t.k); return [a[0] + d.earned, a[1] + (d.cleared ? 1 : 0)]; }, [0, 0]);
    return { i, cap: [cap.tot || 0, cap.ok || 0], xm: x, tp: !!S.get('temple').cleared, t: Date.now() };
  }

  /* ---- 姆姆的委託（任務本）：進度全部由現有紀錄算出，完成就點亮並解鎖一段故事；不發礦石金幣 ---- */
  const QDEF = [   // [島, 編號, 標題, 條件說明, 種類, 門檻, 姆姆的話]
    ['A', 1, '清點倉庫', '在整數分數島蓋 3 個單元章', 'stamps', 3, '三個章，倉庫的帳總算對上了。數字最怕亂，一個一個排好，就不會錯。'],
    ['A', 2, '分糖的人', '在整數分數島答對 15 題', 'right', 15, '分母相同才能直接加，這件事你記住了。繼續，別讓分數落單。'],
    ['A', 3, '爬上算術塔', '在整數分數島的會考塔爬到第 2 層', 'tower', 2, '往上爬的人，腳步比嘴巴誠實。兩層，算你過關。'],
    ['B', 1, '坐標尋寶', '在方程組統計島做 3 個小實驗', 'labs', 3, '點在哪裡，坐標就怎麼寫。寶藏沒有跑掉，是你終於找對方向了。'],
    ['B', 2, '兩條線的交會', '在方程組統計島蓋 3 個單元章', 'stamps', 3, '兩個條件，才能定出一個答案。你已經懂得同時照顧兩件事了。'],
    ['B', 3, '統計小報', '在方程組統計島答對 15 題', 'right', 15, '數字會說話，前提是排得整齊。你把它們排得很好。'],
    ['C', 1, '夾擠根號', '在式與根號島做 3 個小實驗', 'labs', 3, '根號不是怪物，只是還沒被夾在兩個整數中間。你把它夾住了。'],
    ['C', 2, '展開與合併', '在式與根號島蓋 3 個單元章', 'stamps', 3, '先展開，再整理。順序不能亂，你做到了。'],
    ['C', 3, '走上因式塔', '在式與根號島的會考塔爬到第 2 層', 'tower', 2, '拆開再拼回去，才是真的懂。第二層的風景，不錯吧。'],
    ['D', 1, '角的總和', '在數列幾何島做 3 個小實驗', 'labs', 3, '三角形的內角，怎麼量加起來都是一百八十度。這件事，你自己動手確認過了。'],
    ['D', 2, '全等的證據', '在數列幾何島蓋 3 個單元章', 'stamps', 3, '要說兩個圖形一樣，得拿出理由。你拿出來了。'],
    ['D', 3, '一步一步的規律', '在數列幾何島答對 15 題', 'right', 15, '數列只是在告訴你，下一步會長什麼樣子。你已經猜得很準。'],
    ['E', 1, '圓周角探測', '在相似圓島做 3 個小實驗', 'labs', 3, '同一段弧，看出去的角度不會變。你比我想的還有耐心。'],
    ['E', 2, '相似的比例', '在相似圓島蓋 3 個單元章', 'stamps', 3, '形狀一樣、大小不同，靠的就是比例。你抓到重點了。'],
    ['E', 3, '圓上的塔', '在相似圓島的會考塔爬到第 2 層', 'tower', 2, '推理要一句接一句，不能跳。你一層一層走上來，沒有跳。'],
    ['F', 1, '拋物線的頂點', '在函數機率島做 3 個小實驗', 'labs', 3, '最高、最低的那一點，藏在曲線的轉彎處。你找到了。'],
    ['F', 2, '機率之海', '在函數機率島蓋 3 個單元章', 'stamps', 3, '沒有人能保證下一次一定發生，但你已經算得出可能有多大。'],
    ['F', 3, '函數之塔', '在函數機率島答對 15 題', 'right', 15, '一個輸入，只會對到一個輸出。這句話，你現在說得出理由。'],
    ['*', 1, '第一枚徽章', '拿到 1 枚領域徽章', 'zones', 1, '第一枚徽章。收好，它代表你不是碰運氣。'],
    ['*', 2, '三枚徽章', '拿到 3 枚領域徽章', 'zones', 3, '一半了。再往前，神殿的門就看得見了。'],
    ['*', 3, '蓋章台的儀式', '在蓋章台蓋滿 6 個章', 'pad', 6, '章要親手蓋，才記得牢。這六個，算你的。']
  ];
  function questVals() {
    const v = { zones: zoneStats().got, pad: 0 }; ISLES.forEach(t => { if (t.special) return; const p = isleProg(t.k); v[t.k] = { stamps: Object.keys(p.stamps).filter(x => p.stamps[x]).length, right: Object.keys(p.answered).filter(x => p.answered[x]).length, labs: p.labs || 0, tower: p.tower || 0 }; const d = S.get('pad.' + t.k); v.pad += Object.keys(d.s || {}).length; });
    return v;
  }
  function quests() {
    const v = questVals(), st = S.get('quests'), dn = st.done || {}, rd = st.read || {};
    return QDEF.map(q => { const id = q[0] + q[1], val = q[0] === '*' ? v[q[4]] : (v[q[0]] ? v[q[0]][q[4]] : 0), done = !!dn[id] || val >= q[5];
      return { id, isle: q[0], title: q[2], need: q[3], kind: q[4], n: q[5], val: Math.min(val, q[5]), done, at: dn[id] || 0, read: !!rd[id], story: q[6] }; });
  }
  let qBusy = false;
  function questCheck() {   // 有新完成的就記錄；第一次啟用時一次補記，只提示一則
    if (qBusy || !window.BANK) return; qBusy = true;
    try { const st = S.get('quests'), first = !st.done; st.done = st.done || {}; const fresh = quests().filter(q => q.done && !st.done[q.id]);
      if (fresh.length) { fresh.forEach(q => { st.done[q.id] = Date.now(); }); S.set('quests', st); if (first || fresh.length > 1) toast('任務本有 ' + fresh.length + ' 則新故事'); else toast('任務完成：' + fresh[0].title + '（到首頁任務本看姆姆的話）'); }
      else if (first) { S.set('quests', st); } } catch (e) { }
    qBusy = false;
  }
  const questRead = id => { const st = S.get('quests'); st.read = st.read || {}; st.read[id] = 1; S.set('quests', st); };

  /* ---- 服裝：成就與任務解鎖，換在 3D 走進島的玩家角色上；不花礦石金幣 ---- */
  const ISCOL = { A: '#d9653b', B: '#2f8fb5', C: '#6a5acd', D: '#3e9b6c', E: '#c0508a', F: '#c99a1e' };
  const isleQuestsDone = k => quests().filter(q => q.isle === k).every(q => q.done);
  const COS = [
    { id: 'hat0', slot: 'hat', name: '學者圓帽', need: '', ok: () => true },
    { id: 'hat_none', slot: 'hat', name: '不戴帽子', need: '', ok: () => true },
    { id: 'hat_grad', slot: 'hat', name: '學士帽', need: '答對 50 題', ok: a => a.right >= 50 },
    { id: 'hat_wiz', slot: 'hat', name: '魔法尖帽', need: '做 10 個小實驗', ok: a => a.lab >= 10 },
    { id: 'hat_crown', slot: 'hat', name: '皇冠', need: '集滿全部領域徽章', ok: a => a.zoneAll },
    { id: 'hat_santa', slot: 'hat', name: '聖誕帽', need: '聖誕樹掛上 5 件裝飾', ok: a => a.xmas >= 5 },
    { id: 'cape0', slot: 'cape', name: '不披披風', need: '', ok: () => true },
    { id: 'cape_red', slot: 'cape', name: '紅披風', need: '蓋 1 個單元章', ok: a => a.stamp >= 1 },
    { id: 'cape_blue', slot: 'cape', name: '藍披風', need: '連續 3 天完成每日任務', ok: a => a.streak >= 3 },
    { id: 'cape_gold', slot: 'cape', name: '金披風', need: '集滿一座島的章', ok: a => a.isle >= 1 },
    { id: 'cape_star', slot: 'cape', name: '星空披風', need: '完成六座島的 18 則委託', ok: a => a.qIsles >= 6 },
    { id: 'sh_isle', slot: 'shirt', name: '島色上衣', need: '', ok: () => true },
    { id: 'sh_white', slot: 'shirt', name: '雪白上衣', need: '', ok: () => true }
  ].concat(['A', 'B', 'C', 'D', 'E', 'F'].map(k => ({ id: 'sh_' + k, slot: 'shirt', name: ISLE_BY[k].name + '色', need: '完成' + ISLE_BY[k].name + '的 3 則委託', ok: a => a.q[k] })));
  const CCOL = { hat_grad: '#1d2433', hat_wiz: '#5a3fa8', hat_crown: '#e8b04a', hat_santa: '#d92b2b', cape_red: '#c93030', cape_blue: '#2f6fb5', cape_gold: '#d9a82a', cape_star: '#2a2f7a', sh_white: '#f4f8fb' };
  function wearFacts() {
    const A = {}; achievements().forEach(a => { A[a.k] = a.val; }); const z = zoneStats(), qs = quests(), q = {}; ['A', 'B', 'C', 'D', 'E', 'F'].forEach(k => { q[k] = qs.filter(x => x.isle === k).every(x => x.done); });
    return { right: A.right || 0, lab: A.lab || 0, zoneAll: z.got >= z.need && z.need > 0, xmas: A.xmas || 0, stamp: A.stamp || 0, streak: A.streak || 0, isle: A.isle || 0, q, qIsles: Object.keys(q).filter(k => q[k]).length };
  }
  const costumes = () => { const a = wearFacts(); return COS.map(c => ({ id: c.id, slot: c.slot, name: c.name, need: c.need, have: !!c.ok(a), col: CCOL[c.id] || (c.id.indexOf('sh_') === 0 && ISCOL[c.id.slice(3)]) || null })); };
  const WDEF = { hat: 'hat0', cape: 'cape0', shirt: 'sh_isle' };
  function wearGet() { const w = S.get('wear'), cs = costumes(), r = {}; Object.keys(WDEF).forEach(s => { const c = cs.find(x => x.id === w[s] && x.slot === s && x.have); r[s] = c ? c.id : WDEF[s]; }); return r; }
  function wearSet(id) { const c = costumes().find(x => x.id === id); if (!c || !c.have) return false; const w = S.get('wear'); w[c.slot] = id; S.set('wear', w); fire(); return true; }
  function wearSpec(isleCol) { const w = wearGet(), g = id => costumes().find(x => x.id === id) || {}; return { hat: w.hat, cape: w.cape, capeCol: CCOL[w.cape] || null, hatCol: CCOL[w.hat] || '#ffffff', shirt: w.shirt === 'sh_isle' ? isleCol : (g(w.shirt).col || isleCol) }; }

  setTimeout(() => { questCheck(); subs.push(questCheck); }, 0);
  window.MI = { QDEF, quests, questRead, questCheck, costumes, wearGet, wearSet, wearSpec, eventIsle, achievements, report, summary, MUMU, ZONES, ZONE_BY, zoneOfCon, zoneOfBank, zoneCons, zoneStats, BADGE_NEED, BADGE_ACC, PRE, S, today, shuffle, ISLES, ISLE_BY, isleOfBank, CON_ISLE, dailyGet, dailyAdd, dailyView, isleProg, saveIsle, capNote, bankOf, pickBank, freshSet, consOfLv, runQuiz, xmasOn, xmasGet, xmasSave, xmasEarn, XM_NAME, toast, onChange: f => subs.push(f), fire, keys, snapshot, pad, dstr };
})();

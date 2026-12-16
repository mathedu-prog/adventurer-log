/* 儲存層：獨立開啟時用瀏覽器 localStorage；被冒險者內嵌時，學生的進度存進該學生的資料（隨雲端同步、換裝置不遺失） */
(function () {
  var DEV = /\.(season|sound|tod|view|lastIsle|lastBackup|sens|quality)$/;   // 這幾項是裝置偏好，永遠留在本機
  var ls = null; try { ls = window.localStorage; ls.length; } catch (e) { ls = null; }
  var br = null;
  try { if (window.parent && window.parent !== window && window.parent.ISL && window.parent.ISL.ready()) br = window.parent.ISL; } catch (e) { br = null; }
  var idx = null, rev = null;
  function maps() {
    if (idx || !window.BANK) return;
    idx = {}; rev = []; window.BANK.forEach(function (q, i) { idx[q.id] = i.toString(36); rev[i] = q.id; });
  }
  function enc(key, str) {   // 把 answered 整張表縮成「題庫索引」，節省雲端資料量
    if (!/^mathIsles\.isle\.[A-Z]$/.test(key)) return str;
    try {
      var o = JSON.parse(str); if (!o || !o.answered) return str; maps(); if (!idx) return str;
      var a = {}, r = {};
      Object.keys(o.answered).forEach(function (id) { var v = o.answered[id] ? 1 : 0; if (idx[id] !== undefined) a[idx[id]] = v; else r[id] = v; });
      o.ac = a; if (Object.keys(r).length) o.ar = r; delete o.answered; return JSON.stringify(o);
    } catch (e) { return str; }
  }
  function dec(key, str) {
    if (!str || !/^mathIsles\.isle\.[A-Z]$/.test(key)) return str;
    try {
      var o = JSON.parse(str); if (!o || !o.ac) return str; maps();
      var ans = {}; Object.keys(o.ac).forEach(function (k) { var id = rev && rev[parseInt(k, 36)]; if (id) ans[id] = !!o.ac[k]; });
      Object.keys(o.ar || {}).forEach(function (id) { ans[id] = !!o.ar[id]; });
      o.answered = ans; delete o.ac; delete o.ar; return JSON.stringify(o);
    } catch (e) { return str; }
  }
  var sumT = null;
  function sumSoon() { if (!br) return; clearTimeout(sumT); sumT = setTimeout(function () { try { if (window.MI && MI.summary) br.summary(MI.summary()); } catch (e) { } }, 1200); }
  var MS = {
    embedded: !!br, bridge: br,
    getItem: function (k) { if (br && !DEV.test(k)) { var v = br.kvGet(k); return v == null ? null : dec(k, v); } return ls ? ls.getItem(k) : null; },
    setItem: function (k, v) { if (br && !DEV.test(k)) { br.kvSet(k, enc(k, String(v))); if (/\.(isle\.|xmas\.)/.test(k)) sumSoon(); return; } if (ls) ls.setItem(k, v); },
    removeItem: function (k) { if (br && !DEV.test(k)) { br.kvDel(k); return; } if (ls) ls.removeItem(k); },
    keyList: function () { var o = []; if (br) { o = br.kvKeys(); } if (ls) { for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (k && (!br || DEV.test(k))) o.push(k); } } return o; },
    get length() { return this.keyList().length; },
    key: function (i) { return this.keyList()[i] || null; }
  };
  window.MS = MS;
  if (br) {   // 回報操作，避免冒險者的共用平板閒置登出計時誤判
    var last = 0, ping = function () { var t = Date.now(); if (t - last > 1000) { last = t; try { br.ping(); } catch (e) { } } };
    ['pointerdown', 'keydown', 'touchstart', 'wheel', 'pointermove'].forEach(function (ev) { addEventListener(ev, ping, { passive: true, capture: true }); });
    document.documentElement.classList.add('emb');
  }
})();

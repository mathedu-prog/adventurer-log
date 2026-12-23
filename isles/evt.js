/* 寒假限定活動（方塊玄龜島）的時間判斷。
 * 日期放在 event.json，不寫死在程式裡；以「回應標頭的 Date（伺服器時間）」為準，不信學生裝置時間。
 * 保守原則：讀不到 event.json、日期壞掉、離線、逾時，一律視為 hidden（島不顯示）。
 * 只有伺服器沒給 Date 標頭時才退回裝置時間（此時仍要落在日期區間內才顯示）。 */
(function () {
  var TZ = '+08:00', P = null;
  var ms = function (d) { return Date.parse(d + 'T00:00:00' + TZ); };
  var md = function (d) { var a = String(d).split('-'); return +a[1] + '/' + +a[2]; };
  function phaseOf(c, now) {
    var a = ms(c.teaseFrom), b = ms(c.openFrom), e = ms(c.endFrom);
    if (isNaN(a) || isNaN(b) || isNaN(e) || !(a <= b && b < e) || isNaN(now)) return 'hidden';
    return now < a ? 'hidden' : now < b ? 'tease' : now < e ? 'open' : 'hidden';
  }
  var BAD = { phase: 'hidden', cfg: null, now: NaN, src: 'none' };
  function build(cfg, now, src) {
    var ph = phaseOf(cfg, now);
    return { phase: ph, cfg: cfg, now: now, src: src, openMD: md(cfg.openFrom), lastMD: md(new Date(ms(cfg.endFrom) - 36e5).toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' })) };
  }
  function get(url) {
    return fetch(url, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      var h = r.headers.get('Date'), t = h ? Date.parse(h) : NaN;
      return r.json().then(function (cfg) { return isNaN(t) ? build(cfg, Date.now(), 'device') : build(cfg, t, 'server'); });
    });
  }
  function load() {
    if (P) return P;
    P = new Promise(function (res) {
      var done = false, fin = function (v) { if (!done) { done = true; res(v); } };
      setTimeout(function () { fin(BAD); }, 2500);
      get('event.json?_=' + Date.now()).catch(function () { return get('event.json'); }).then(fin, function () { fin(BAD); });
    });
    return P;
  }
  /* 傳送門：內嵌在冒險者（/isles/）→ 相對路徑回首頁、整頁跳轉、不提示登入；獨立版 → 完整網址、新分頁、提示登入 */
  function portal(ev) {
    var emb = location.pathname.indexOf('/isles/') >= 0;
    return emb ? { href: '../', target: '_top', note: '' }
      : { href: (ev && ev.cfg && ev.cfg.url) || 'https://mathedu-prog.github.io/adventurer-log/', target: '_blank', note: '會開啟冒險者學習紀錄所，第一次需要用班級＋座號登入' };
  }
  window.Evt = { load: load, phaseOf: phaseOf, portal: portal };
})();

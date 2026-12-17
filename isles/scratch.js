/* 手寫草稿區：答題時在平板上用手指或觸控筆算式。
   Scratch.init({ show: () => 現在是否有題目, key: () => 題目的識別字串（變了就自動清空） })
   筆跡只存在這個畫面的記憶體裡，不上傳、不儲存，換題或關掉頁面就消失。 */
(function () {
  if (window.Scratch) return;
  const CSS = `
.scr-fab{position:fixed;right:max(12px,env(safe-area-inset-right,0px));bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:900;min-height:48px;padding:0 16px;border:0;border-radius:999px;background:#16283a;color:#fff;font:700 15px system-ui,-apple-system,"Noto Sans TC","Microsoft JhengHei",sans-serif;box-shadow:0 3px 12px rgba(10,30,50,.4);cursor:pointer;touch-action:manipulation}
.scr-fab[hidden],.scr-pan[hidden]{display:none}
.scr-pan{position:fixed;z-index:950;background:#fffdf7;color:#1f2937;box-shadow:0 -4px 20px rgba(10,30,50,.35);display:flex;flex-direction:column;font:600 13px system-ui,-apple-system,"Noto Sans TC","Microsoft JhengHei",sans-serif}
.scr-pan.p{left:0;right:0;bottom:0;height:var(--scr-h,44vh);border-radius:16px 16px 0 0;padding-bottom:env(safe-area-inset-bottom,0px)}
.scr-pan.l{top:0;right:0;bottom:0;width:var(--scr-w,46vw);border-radius:16px 0 0 16px;padding-top:env(safe-area-inset-top,0px);padding-right:env(safe-area-inset-right,0px)}
.scr-bar{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:6px 8px;border-bottom:1px solid #e5dfcf;background:#f5efe0;border-radius:inherit}
.scr-bar button{min-width:40px;min-height:40px;padding:0 10px;border:0;border-radius:10px;background:#e8e0cb;color:#1f2937;font:inherit;cursor:pointer;touch-action:manipulation}
.scr-bar button.on{background:#16283a;color:#fff}
.scr-bar .sw{width:32px;height:32px;min-width:32px;min-height:32px;padding:0;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px #8a8576}
.scr-bar .sw.on{box-shadow:0 0 0 3px #e0861a;background-clip:padding-box}
.scr-bar label{display:flex;align-items:center;gap:4px;font-size:12px;color:#55503f}
.scr-bar .sp{flex:1}
.scr-bar input[type=checkbox]{width:20px;height:20px}
.scr-cv{flex:1;min-height:0;position:relative;background-color:#fffdf7;background-image:linear-gradient(#e6dfca 1px,transparent 1px),linear-gradient(90deg,#e6dfca 1px,transparent 1px);background-size:32px 32px}
.scr-cv canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:crosshair}
@media (prefers-reduced-motion:no-preference){.scr-fab{transition:transform .1s}.scr-fab:active{transform:scale(.95)}}`;
  const INK = [['#1f2937', '黑'], ['#c2261f', '紅'], ['#1d4ed8', '藍']];
  let opt = null, fab, pan, cv, ctx, strokes = [], cur = null, tool = 'pen', color = INK[0][1] && INK[0][0], size = 3, penOnly = false, lastKey = null, open = false, big = false;
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };

  function el(tag, props, kids) { const e = document.createElement(tag); Object.assign(e, props || {}); (kids || []).forEach(k => e.appendChild(k)); return e; }
  function layout() {
    const land = innerWidth > innerHeight * 1.15;
    pan.className = 'scr-pan ' + (land ? 'l' : 'p');
    pan.style.setProperty('--scr-h', (big ? 68 : 44) + 'vh'); pan.style.setProperty('--scr-w', (big ? 62 : 46) + 'vw');
    pad(); resize();
  }
  function pad() {   // 讓頁面可以捲動到面板上方，題目和選項不會被蓋住
    const b = document.body; if (!b) return;
    b.style.paddingBottom = ''; b.style.paddingRight = '';
    if (!open) return;
    const r = pan.getBoundingClientRect();
    if (pan.classList.contains('p')) b.style.paddingBottom = Math.ceil(r.height) + 'px'; else b.style.paddingRight = Math.ceil(r.width) + 'px';
  }
  function resize() {
    if (!cv) return;
    const r = cv.parentNode.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    if (!r.width || !r.height) return;
    cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    ctx.setTransform(d, 0, 0, d, 0, 0); redraw();
  }
  function drawStroke(s) {
    const p = s.p; if (!p.length) return;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = s.w;
    if (s.e) { ctx.globalCompositeOperation = 'destination-out'; ctx.strokeStyle = '#000'; } else ctx.strokeStyle = s.c;
    ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
    if (p.length === 1) ctx.lineTo(p[0][0] + .01, p[0][1]);
    for (let i = 1; i < p.length - 1; i++) { const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2; ctx.quadraticCurveTo(p[i][0], p[i][1], mx, my); }
    if (p.length > 1) ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
    ctx.stroke(); ctx.restore();
  }
  function redraw() { const r = cv.getBoundingClientRect(); ctx.clearRect(0, 0, r.width + 1, r.height + 1); strokes.forEach(drawStroke); }
  function pt(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function down(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (penOnly && e.pointerType === 'touch') return;
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { }
    cur = { id: e.pointerId, c: color, w: tool === 'eraser' ? 22 : size, e: tool === 'eraser', p: [pt(e)] }; strokes.push(cur); redraw();
  }
  function move(e) {
    if (!cur || e.pointerId !== cur.id) return; e.preventDefault();
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    (list.length ? list : [e]).forEach(x => cur.p.push(pt(x))); redraw();
  }
  function up(e) { if (cur && e.pointerId === cur.id) cur = null; }
  function setTool(t) { tool = t; sync(); }
  function sync() { if (!pan) return; pan.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === tool)); pan.querySelectorAll('.sw').forEach(b => b.classList.toggle('on', b.dataset.c === color && tool === 'pen')); pan.querySelector('[data-z]').classList.toggle('on', size > 3); }
  function clear() { strokes = []; cur = null; if (ctx) redraw(); }
  function setOpen(v) { open = v; pan.hidden = !v; fab.textContent = v ? '✏️ 收起' : '✏️ 草稿'; fab.setAttribute('aria-expanded', String(v)); if (v) layout(); else pad(); }

  function build() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    fab = el('button', { type: 'button', className: 'scr-fab', textContent: '✏️ 草稿', hidden: true }); fab.setAttribute('aria-label', '開啟手寫草稿區'); fab.onclick = () => setOpen(!open);
    const btn = (txt, attrs, fn) => { const b = el('button', { type: 'button', textContent: txt }); Object.keys(attrs || {}).forEach(k => b.setAttribute(k, attrs[k])); b.onclick = fn; return b; };
    const bar = el('div', { className: 'scr-bar' }, [
      btn('✏️ 筆', { 'data-t': 'pen', 'aria-label': '筆' }, () => setTool('pen')),
      btn('🧽 橡皮擦', { 'data-t': 'eraser', 'aria-label': '橡皮擦' }, () => setTool('eraser')),
      ...INK.map(([c, n]) => { const b = btn('', { 'data-c': c, 'aria-label': n + '色筆' }, () => { color = c; tool = 'pen'; sync(); }); b.className = 'sw'; b.style.background = c; return b; }),
      btn('粗', { 'data-z': '1', 'aria-label': '切換粗細' }, () => { size = size > 3 ? 3 : 6; sync(); }),
      btn('↶ 復原', { 'aria-label': '復原上一筆' }, () => { strokes.pop(); redraw(); }),
      btn('清除', { 'aria-label': '全部清除' }, clear),
      el('span', { className: 'sp' }),
      (() => { const cb = el('input', { type: 'checkbox', id: 'scrPen', checked: lsGet('scratch.penOnly') === '1' }); penOnly = cb.checked; cb.onchange = () => { penOnly = cb.checked; lsSet('scratch.penOnly', penOnly ? '1' : '0'); }; return el('label', {}, [cb, document.createTextNode('只用筆寫')]); })(),
      btn('⇕ 大小', { 'aria-label': '放大或縮小草稿區' }, () => { big = !big; layout(); }),
      btn('✕', { 'aria-label': '關閉草稿區' }, () => setOpen(false))]);
    cv = el('canvas'); ctx = cv.getContext('2d');
    ['pointerdown'].forEach(n => cv.addEventListener(n, down)); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('contextmenu', e => e.preventDefault());
    pan = el('div', { className: 'scr-pan p', hidden: true }, [bar, el('div', { className: 'scr-cv' }, [cv])]); pan.setAttribute('role', 'dialog'); pan.setAttribute('aria-label', '手寫草稿區');
    document.body.appendChild(fab); document.body.appendChild(pan); sync();
    addEventListener('resize', () => { if (open) layout(); }); addEventListener('orientationchange', () => setTimeout(() => open && layout(), 250));
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && /^(下一(題|步)|完成|再玩一次|再走一次|再找一輪|送出|下一個)/.test((b.textContent || '').trim())) setTimeout(clear, 0); }, true);
  }
  function tick() {
    let show = false, key = '';
    try { show = !!opt.show(); key = show ? String(opt.key() || '') : ''; } catch (e) { }
    if (fab) {
      fab.hidden = !show;
      if (!show && open) setOpen(false);
      if (show && lastKey !== null && key !== lastKey) clear();
      lastKey = show ? key : null;
    }
  }
  window.Scratch = {
    init(o) {
      if (opt) return; opt = o;
      const go = () => { build(); setInterval(tick, 400); tick(); };
      if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
    },
    clear
  };
})();

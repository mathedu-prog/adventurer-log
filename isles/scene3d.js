/* scene3d.js：母島 3D 場景（three.js r128）。提供 Scene3D.hub() 3D 海圖、Scene3D.island() 學期島與走進島。 */
(function () {
  'use strict';
  const T = window.THREE;
  if (!T) { window.Scene3D = { supported: () => false }; return; }
  let OKW = null;
  const supported = () => { if (OKW === null) { try { const c = document.createElement('canvas'); OKW = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { OKW = false; } } return OKW; };
  const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const PI = Math.PI;
  const mathHtml = s => (typeof window.mh === 'function' ? window.mh(s) : esc(s));

  /* ---------- 時段 ---------- */
  const TODS = {
    dawn: { haze: '#f0cdb8', water: '#6aa3b6', sun: '#ffc58f', si: .95, sp: [-30, 16, 20], hs: '#ffe4d2', hg: '#6b6f78', hi: .72, lamp: 0 },
    day: { haze: '#bfe3ee', water: '#4f9db8', sun: '#fff4d6', si: 1.05, sp: [22, 32, 14], hs: '#e6f4fa', hg: '#7a8a70', hi: .85, lamp: 0 },
    dusk: { haze: '#e8a98c', water: '#5a7fa0', sun: '#ff9f66', si: .9, sp: [28, 12, -18], hs: '#ecc7b4', hg: '#4a5368', hi: .66, lamp: 1 },
    night: { haze: '#2a4080', water: '#2f5588', sun: '#a9bcff', si: .9, sp: [-18, 26, 10], hs: '#9db0e6', hg: '#2f3a5c', hi: 1.15, lamp: 1 }
  };
  /* 月相與月亮位置：依真實日期與時間（新月基準 2000-01-06 18:14 UTC，朔望月 29.53 天；夜間 18:48 ~ 05:00 由東向西） */
  function moon() {
    const d = (Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5, ph = ((d / 29.530588) % 1 + 1) % 1, il = (1 - Math.cos(ph * 2 * PI)) / 2;
    const hh = new Date().getHours() + new Date().getMinutes() / 60, t = Math.min(1, Math.max(0, (hh >= 18.8 ? hh - 18.8 : hh + 5.2) / 10.2));
    return { ph, il, t };
  }
  function todKey() {
    let m = 'auto'; try { m = MS.getItem('mathIsles.tod') || 'auto'; } catch (e) { }
    if (m !== 'auto' && TODS[m]) return m;
    const h = new Date().getHours() + new Date().getMinutes() / 60;
    return h < 5 ? 'night' : h < 7.5 ? 'dawn' : h < 16.5 ? 'day' : h < 18.8 ? 'dusk' : 'night';
  }

  /* ---------- 幾何：把基本形狀合併成單一網格 ---------- */
  const GC = {};
  const geo = (k, f) => GC[k] || (GC[k] = f());
  const gBox = () => geo('b', () => { const g = new T.BoxGeometry(1, 1, 1); g.translate(0, .5, 0); return g; });
  const gCyl = (rt, rb, sg) => geo('c' + rt + '|' + rb + '|' + sg, () => { const g = new T.CylinderGeometry(rt, rb, 1, sg); g.translate(0, .5, 0); return g; });
  const gSph = () => geo('s', () => new T.IcosahedronGeometry(1, 1));
  const gGable = () => geo('g', () => {
    const A = [-.5, 0, .5], B = [.5, 0, .5], C = [0, 1, .5], D = [-.5, 0, -.5], E = [.5, 0, -.5], F = [0, 1, -.5];
    const tri = [A, B, C, E, D, F, D, A, C, D, C, F, B, E, F, B, F, C];
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(tri.flat(), 3)); return g;
  });
  const _m = new T.Matrix4(), _a = new T.Matrix4(), _b = new T.Matrix4(), _c = new T.Color();
  function mat(org, ry, p, sry, sc) {
    _m.makeTranslation(org[0], org[1], org[2]);
    _m.multiply(_a.makeRotationY(ry || 0));
    _m.multiply(_a.makeTranslation(p[0], p[1], p[2]));
    _m.multiply(_a.makeRotationY(sry || 0));
    _m.multiply(_b.makeScale(sc[0], sc[1], sc[2]));
    return _m;
  }
  function Buf(seed) { this.p = []; this.n = []; this.c = []; this.r = rng(seed || 7); }
  Buf.prototype.add = function (g0, m, color, jit) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    g.applyMatrix4(m); g.computeVertexNormals(); g.computeBoundingBox();
    const bb = g.boundingBox, y0 = bb.min.y, hh = (bb.max.y - y0) || 1;
    _c.set(color); if (jit) _c.offsetHSL(0, 0, jit);
    const P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i += 3) {
      this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(N[i], N[i + 1], N[i + 2]);
      const f = .8 + .2 * ((P[i + 1] - y0) / hh); this.c.push(_c.r * f, _c.g * f, _c.b * f);
    }
    g.dispose();
  };
  Buf.prototype.spec = function (s, org, ry) {
    const t = s[0], p = [s[1], s[2], s[3]]; let g, sc, c, sry = 0;
    if (t === 'b') { g = gBox(); sc = [s[4], s[5], s[6]]; c = s[7]; sry = s[8]; }
    else if (t === 'c') { g = gCyl(s[4], s[5], s[7]); sc = [1, s[6], 1]; c = s[8]; sry = s[9]; }
    else if (t === 'k') { g = gCyl(0, s[4], s[6]); sc = [1, s[5], 1]; c = s[7]; sry = s[8]; }
    else if (t === 's') { g = gSph(); sc = [s[4], s[4] * (s[6] || 1), s[4]]; c = s[5]; }
    else { g = gGable(); sc = [s[4], s[5], s[6]]; c = s[7]; sry = s[8]; }
    this.add(g, mat(org || [0, 0, 0], ry || 0, p, sry, sc), c, (this.r() - .5) * .05);
  };
  Buf.prototype.specs = function (L, org, ry) { L.forEach(s => this.spec(s, org, ry)); return this; };
  Buf.prototype.mesh = function (material) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return new T.Mesh(g, material);
  };
  const MAT = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .88, metalness: 0 });

  /* ---------- 造型庫 ---------- */
  const WALLS = ['#f3e7d0', '#efe0c4', '#f6efe0', '#e9dcc0', '#f1d9c2', '#e4e8d2'];
  const ROOFS = ['#d9653b', '#2f8fb5', '#6a5acd', '#3e9b6c', '#c0508a', '#c99a1e'];
  const GREENS = ['#5a9e4b', '#4f9a55', '#6aa84f', '#3f8a52'];
  const tree = (x, z, s, r, pink) => [
    ['c', x, 0, z, .11 * s, .16 * s, .8 * s, 5, '#8a5a3c'],
    ['k', x, .5 * s, z, .85 * s, 1.5 * s, 6, pink ? '#e8a2bd' : GREENS[Math.floor(r() * GREENS.length)], r() * 3],
    ['k', x, 1.15 * s, z, .6 * s, 1.2 * s, 6, pink ? '#f0b9cc' : GREENS[Math.floor(r() * GREENS.length)], r() * 3]
  ];
  const rock = (x, z, s) => [['s', x, .1 * s, z, .5 * s, '#9aa0a4', .6]];
  const houseSp = (wall, roof) => [['b', 0, 0, 0, 1.5, 1, 1.3, wall], ['g', 0, 1, 0, 1.75, .8, 1.5, roof], ['b', 0, 0, .66, .36, .62, .08, '#5b3b2a'], ['b', -.45, .45, .66, .26, .26, .06, '#6fa9c4'], ['b', .45, .45, .66, .26, .26, .06, '#6fa9c4']];
  function person(o) {
    return [
      ['b', -.16, 0, 0, .22, .6, .24, o.pants], ['b', .16, 0, 0, .22, .6, .24, o.pants],
      ['b', 0, .6, 0, .62, .62, .34, o.shirt], ['b', -.42, .64, 0, .17, .52, .2, o.shirt], ['b', .42, .64, 0, .17, .52, .2, o.shirt],
      ['s', 0, 1.5, 0, .33, o.skin], ['s', 0, 1.6, -.04, .35, o.hair, .62],
      ['b', -.11, 1.46, .3, .06, .08, .04, '#2b2b2b'], ['b', .11, 1.46, .3, .06, .08, .04, '#2b2b2b']
    ].concat(o.hat === 'cap' ? [['c', 0, 1.74, 0, .3, .34, .13, 8, o.hatc], ['b', 0, 1.76, .22, .4, .05, .28, o.hatc]] : o.hat === 'top' ? [['c', 0, 1.8, 0, .24, .24, .34, 8, o.hatc], ['c', 0, 1.78, 0, .4, .4, .05, 8, o.hatc]] : []);
  }
  const SKINS = ['#f2cba7', '#e8b88e', '#d49d74', '#b87d57'], HAIRS = ['#2b2420', '#4a3426', '#7a5a3a', '#cfcfcf', '#1c1c24'];
  function npcLook(name, col) {
    let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return { skin: SKINS[h % 4], hair: HAIRS[(h >> 3) % 5], shirt: col, pants: ['#445a78', '#5b4a3a', '#3d4f45'][(h >> 5) % 3], hat: ['cap', 'top', null][(h >> 7) % 3], hatc: ROOFS[(h >> 9) % 6] };
  }
  /* 單元建築：本地座標，底面中心為原點，正面朝 +z。回傳 {s:造型, top:最高點, r:佔地半徑} */
  function unitBuilding(style, h, wall, roof) {
    const door = z => ['b', 0, 0, z, .5, .85, .14, '#5b3b2a'], win = (x, y, z) => ['b', x, y, z, .3, .3, .08, '#6fa9c4'];
    if (style === 0) return { top: h + 1.2, r: 1.5, s: [['c', 0, 0, 0, .95, 1.1, h, 8, wall], ['k', 0, h, 0, 1.35, 1.2, 8, roof], door(1.02), win(-.5, h * .6, .88), win(.5, h * .6, .88)] };
    if (style === 1) return { top: h * .8 + 1.2, r: 1.5, s: [['c', 0, 0, 0, 1.2, 1.3, h * .8, 12, wall], ['s', 0, h * .8, 0, 1.25, roof, .75], door(1.24), win(-.62, h * .45, 1.12), win(.62, h * .45, 1.12), ['b', 0, h * .8 + .9, 0, .12, .7, .12, '#6b4a34']] };
    if (style === 2) return { top: h + 1.1, r: 1.7, s: [['b', 0, 0, 0, 2.4, h, 2, wall], ['g', 0, h, 0, 2.7, 1.1, 2.3, roof], door(1.02), win(-.75, h * .55, 1.02), win(.75, h * .55, 1.02)] };
    if (style === 3) return { top: h + 1, r: 1.7, s: [['c', -.95, 0, -.95, .12, .12, h, 6, '#c9b08a'], ['c', .95, 0, -.95, .12, .12, h, 6, '#c9b08a'], ['c', -.95, 0, .95, .12, .12, h, 6, '#c9b08a'], ['c', .95, 0, .95, .12, .12, h, 6, '#c9b08a'], ['b', 0, 0, 0, 1.6, .5, 1.1, wall], ['b', 0, h, 0, 2.5, .2, 2.5, roof], ['k', 0, h + .2, 0, 1.9, .9, 4, roof, PI / 4]] };
    return { top: h * .85 + 1.1, r: 1.6, s: [['b', 0, 0, 0, 2.2, h * .85, 1.8, wall], ['b', 0, h * .85 - .35, 1.05, 2.35, .14, .8, roof], ['g', 0, h * .85, 0, 2.5, 1, 2.1, roof], door(.92), win(-.7, h * .45, .92), win(.7, h * .45, .92)] };
  }
  function landmark(k, ready) {
    const S = [];
    if (k === 'A') {
      S.push(['b', -3, 0, .3, 6, .22, .7, '#d9b98a']);
      for (let i = 0; i < 7; i++) S.push(['b', -3 + i + .02, .22, .3, .1, i === 3 ? 1.1 : .5, .1, i === 3 ? '#d9653b' : '#8a5a3c']);
      S.push(['b', -.1, .22, .3, .24, .07, .06, '#ffffff'], ['s', 0, .5, -1.4, .55, '#e9dcc0']);
    } else if (k === 'B') {
      S.push(['b', -3, 0, 0, 6, .16, .5, '#d9b98a'], ['b', -.25, 0, -3, .5, .16, 6, '#d9b98a'], ['s', 1.6, .5, 1.6, .24, '#2f8fb5'], ['b', 1.55, 0, 1.55, .1, .5, .1, '#8a5a3c']);
      S.push(['c', -1.8, 0, -1.8, .5, .7, 2.2, 8, '#f3e7d0'], ['k', -1.8, 2.2, -1.8, .8, .8, 8, '#2f8fb5'], ['b', -1.8, 1.4, -1.3, 1.6, .12, .1, '#8a5a3c'], ['b', -1.8, 1.4, -1.3, .12, 1.6, .1, '#8a5a3c']);
    } else if (k === 'C') {
      S.push(['c', 0, 0, 0, .8, 1.3, 4.6, 8, '#f7f1e6'], ['c', 0, 1.1, 0, .98, 1.02, .55, 8, '#d9653b'], ['c', 0, 2.5, 0, .9, .95, .55, 8, '#d9653b'], ['c', 0, 4.6, 0, 1.15, 1.15, .22, 8, '#6a5acd'], ['b', -.5, 4.82, -.5, 1, .8, 1, '#ffe38a'], ['k', 0, 5.62, 0, 1.0, .9, 4, '#6a5acd', PI / 4]);
      S.push(['b', 1.8, 0, 1.2, 1.5, .8, 1.2, '#e9dcc0'], ['g', 1.8, .8, 1.2, 1.75, .7, 1.4, '#6a5acd']);
    } else if (k === 'D') {
      S.push(['k', 0, 0, 0, 2.7, 3.4, 4, '#b9a48a', PI / 4], ['k', 2.4, 0, 1.4, 1.2, 1.5, 4, '#9bb8a0', PI / 4], ['b', -.5, 0, 2.6, 1, .9, .12, '#3e9b6c']);
      S.push(['b', -2.8, 0, -1.6, .3, 1.4, .3, '#e9dcc0'], ['g', -2.8, 1.4, -1.6, .9, .55, .5, '#3e9b6c']);
    } else if (k === 'E') {
      S.push(['c', 0, 0, 0, 2.7, 2.8, .2, 24, '#efe0c4'], ['c', 0, .2, 0, 2.0, 2.0, .06, 24, '#c0508a']);
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; S.push(['c', Math.cos(a) * 2.3, .2, Math.sin(a) * 2.3, .14, .16, 1.5, 6, '#f3e7d0']); }
      S.push(['c', 0, .2, 0, .5, .6, 1.2, 10, '#f3e7d0'], ['s', 0, 1.7, 0, .55, '#c0508a']);
    } else if (k === 'F') {
      const c = ready ? '#c99a1e' : '#a8a28e';
      for (let i = -4; i <= 4; i++) { const x = i * .62, y = 2.8 - .15 * i * i; S.push(['b', x - .22, y, -.22, .44, .44, .44, c]); }
      S.push(['b', -3, 0, -1.4, .2, 3, .2, '#8a8f95'], ['b', -3, 3, -1.4, 3, .18, .2, '#8a8f95'], ['b', -.1, 1.9, -1.4, .08, 1.1, .08, '#6a6e72']);
    } else if (k === 'P') {
      S.push(['c', 0, 0, 0, 1.5, 1.8, .5, 8, '#8a8f95'], ['c', 0, .5, 0, .45, .6, 3.2, 8, '#e9dcc0'], ['c', 0, 3.7, 0, .9, .5, .25, 8, '#b8892a'], ['s', 0, 4.5, 0, .55, '#ffe38a'], ['b', -.1, 5.0, -.1, .2, .7, .2, '#ffe38a'], ['b', -.45, 4.4, -.1, .9, .2, .2, '#ffe38a']);
    } else {
      const cs = ['#2f4a5f', '#3f6078', '#527891', '#6a92ab', '#85acc2'];
      cs.forEach((c, i) => { const w = 3.2 - i * .5; S.push(['b', -w / 2, i * .95, -w / 2, w, .95, w, c]); });
      S.push(['k', 0, 4.75, 0, .6, 1.2, 4, '#d9a21e', PI / 4], ['s', 0, 6.1, 0, .22, '#ffe38a']);
    }
    return S;
  }
  const ISLE_TREE_N = { A: 7, B: 6, C: 6, D: 5, E: 8, F: 5, T: 4, P: 3 };

  /* ---------- 海面 ---------- */
  function makeSea(scene) {
    const g = new T.PlaneGeometry(300, 300, 64, 64); g.rotateX(-PI / 2);
    const P = g.attributes.position, base = P.array.slice();
    const m = new T.MeshStandardMaterial({ color: '#4f9db8', flatShading: true, roughness: .4, metalness: .05, transparent: true, opacity: .94 });
    const mesh = new T.Mesh(g, m); mesh.receiveShadow = true; scene.add(mesh);
    mesh.userData.tick = t => { const a = P.array; for (let i = 0; i < a.length; i += 3) { const x = base[i], z = base[i + 2]; a[i + 1] = Math.sin(x * .2 + t * .9) * .16 + Math.cos(z * .24 + t * .7) * .12; } P.needsUpdate = true; };
    return mesh;
  }

  /* ---------- 共用場景骨架 ---------- */
  const ACTIVE = new Set(); let raf = 0, lastT = 0;
  function loop(t) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(.05, (t - lastT) / 1000); lastT = t;
    ACTIVE.forEach(s => {
      if (s.el.isConnected && s.vis && !document.hidden) {
        let d2 = dt; if (s.quality === 0) { if (s._lt && t - s._lt < 30) return; d2 = s._lt ? Math.min(.05, (t - s._lt) / 1000) : dt; s._lt = t; }   // 省電：每秒約 30 張
        try { s.frame(d2, t / 1000); } catch (e) { console.error(e); }
      }
    });
  }
  function Base(o) {
    const me = this;
    this.o = o; this.full = false; this.vis = true; this.w = 300; this.h = 300; this.t = 0;
    const el = this.el = document.createElement('div');
    el.className = 's3 ' + (o.cls || ''); el.tabIndex = 0; el.setAttribute('role', 'application'); el.setAttribute('aria-label', o.aria || '3D 場景');
    el.innerHTML = '<canvas class="s3-cv"></canvas><div class="s3-lbs"></div><div class="s3-tb"></div><div class="s3-hint"></div><div class="s3-ui"></div>';
    this.cv = el.querySelector('.s3-cv'); this.lbs = el.querySelector('.s3-lbs'); this.tb = el.querySelector('.s3-tb'); this.hint = el.querySelector('.s3-hint'); this.ui = el.querySelector('.s3-ui');
    const lite = !!(window.Scene3D && window.Scene3D.lite);   // 第一次建立失敗時，改用省資源設定再試一次
    const R = this.renderer = new T.WebGLRenderer(lite ? { canvas: this.cv, antialias: false } : { canvas: this.cv, antialias: true, powerPreference: 'high-performance' });
    R.setPixelRatio(lite ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    if (o.shadows && !lite) { R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; }
    const sc = this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(o.fov || 38, 1, .5, 400);
    this.hemi = new T.HemisphereLight('#ffffff', '#778877', .8); sc.add(this.hemi);
    this.sun = new T.DirectionalLight('#ffffff', 1); sc.add(this.sun); sc.add(this.sun.target);
    if (o.shadows && !lite) { this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); const c = this.sun.shadow.camera; c.left = -24; c.right = 24; c.top = 24; c.bottom = -24; c.near = 1; c.far = 120; this.sun.shadow.bias = -.0008; }
    this.sea = makeSea(sc);
    this.rig = { th: o.th, ph: o.ph, d: o.d, tg: new T.Vector3(o.tg[0], o.tg[1], o.tg[2]), vth: 0, dMin: o.dMin, dMax: o.dMax, phMin: o.phMin, phMax: o.phMax, home: { th: o.th, ph: o.ph, d: o.d } };
    this.labels = []; this.pick = []; this.mode = 'orbit';
    this.tbtn = (txt, fn, cls) => { const b = document.createElement('button'); b.type = 'button'; b.className = 's3-b ' + (cls || ''); b.textContent = txt; b.addEventListener('click', e => { e.stopPropagation(); fn(); }); this.tb.appendChild(b); return b; };
    this.fullBtn = this.tbtn('全螢幕', () => this.setFull(!this.full));
    this.tbtn('歸位', () => this.home());
    this.tbtn('＋', () => this.zoom(.82), 's3-sq'); this.tbtn('－', () => this.zoom(1.22), 's3-sq');
    /* 操作 */
    const cv = this.cv, ptrs = new Map(); let down = null, pinch = 0;
    cv.addEventListener('pointerdown', e => {
      if (me.mode === 'walk') { me.walkDown(e); }
      try { cv.setPointerCapture(e.pointerId); } catch (x) { }
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 }; pinch = 0; el.focus({ preventScroll: true });
    });
    cv.addEventListener('pointermove', e => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (ptrs.size === 2) { const v = [...ptrs.values()], dd = Math.hypot(v[0].x - v[1].x, v[0].y - v[1].y); if (pinch && me.mode === 'orbit') me.zoom(pinch / dd); pinch = dd; if (down) down.moved = 99; return; }
      if (down) down.moved += Math.abs(dx) + Math.abs(dy);
      me.drag(dx, dy, e.pointerType, e);
    });
    const up = e => {
      if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); pinch = 0;
      if (me.mode === 'walk') me.walkUp(e);
      if (down && !ptrs.size && down.moved < 8 && performance.now() - down.t < 500 && e.type === 'pointerup') me.tap(e.clientX, e.clientY);
      if (!ptrs.size) down = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { if (me.full || e.ctrlKey || e.metaKey) { e.preventDefault(); me.zoom(e.deltaY > 0 ? 1.1 : .9); } }, { passive: false });
    el.addEventListener('keydown', e => {
      if (me.mode === 'walk') return;
      const k = e.key; if (k === 'ArrowLeft') me.rig.th -= .12; else if (k === 'ArrowRight') me.rig.th += .12; else if (k === 'ArrowUp') me.rig.ph = clamp(me.rig.ph - .08, me.rig.phMin, me.rig.phMax); else if (k === 'ArrowDown') me.rig.ph = clamp(me.rig.ph + .08, me.rig.phMin, me.rig.phMax); else if (k === '+' || k === '=') me.zoom(.85); else if (k === '-') me.zoom(1.18); else return; e.preventDefault();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && me.full && el.isConnected) me.exitFull(); });
    if (window.ResizeObserver) new ResizeObserver(() => this.resize()).observe(el);
    if (window.IntersectionObserver) new IntersectionObserver(es => { this.vis = es[0].isIntersecting; }, { threshold: 0 }).observe(el);
    let q0 = 2; try { const v = MS.getItem('mathIsles.quality'); q0 = v === '0' || v === '1' || v === '2' ? +v : (lite ? 0 : 2); } catch (e) { q0 = lite ? 0 : 2; }
    this.setQuality(q0);
    this.applyTod(); ACTIVE.add(this); if (!raf) raf = requestAnimationFrame(loop);
  }
  const BP = Base.prototype;
  /* 畫質三檔：0 省電（解析度 1 倍、沒有陰影、每秒約 30 張）、1 標準（解析度最高 1.5 倍、陰影 1024）、2 高畫質（解析度最高 2 倍、陰影 2048） */
  BP.setQuality = function (q) {
    q = q === 0 || q === 1 ? q : 2; const first = this.quality === undefined, R = this.renderer, dpr = window.devicePixelRatio || 1; this.quality = q; this._lt = 0;
    R.setPixelRatio(q === 0 ? 1 : q === 1 ? Math.min(dpr, 1.5) : Math.min(dpr, 2));
    if (this.o.shadows) {
      const on = q > 0, sz = q === 2 ? 2048 : 1024, sh = this.sun.shadow, was = R.shadowMap.enabled;
      R.shadowMap.enabled = on; R.shadowMap.type = T.PCFSoftShadowMap; this.sun.castShadow = on;
      if (sh.mapSize.x !== sz) { sh.mapSize.set(sz, sz); if (sh.map) { sh.map.dispose(); sh.map = null; } }
      if (was !== on && !first) this.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); });
    }
    if (!first) this.resize();
  };
  BP.applyTod = function () {
    let k = this.tod = this.skyNight ? 'night' : todKey(), P = TODS[k]; if (k === 'night') { const m = this.moonI = moon(); P = Object.assign({}, P, { si: .8 + .45 * m.il, sp: [(-1 + 2 * m.t) * 34, 9 + 26 * Math.sin(PI * m.t), 12] }); }
    if (this.skyNight) P = Object.assign({}, P, { haze: '#0F172A' });   // 亮色聖誕樹：自動換成深藍夜空，讓樹更突出
    this.scene.background = new T.Color(P.haze); this.scene.fog = new T.Fog(P.haze, 70, 170);
    this.sea.material.color.set(P.water); this.sea.material.emissive.set(P.water); this.sea.material.emissiveIntensity = .3;
    this.hemi.color.set(P.hs); this.hemi.groundColor.set(P.hg); this.hemi.intensity = P.hi;
    this.sun.color.set(P.sun); this.sun.intensity = P.si;
    this.sun.position.set(P.sp[0] + this.rig.tg.x, P.sp[1], P.sp[2] + this.rig.tg.z); this.sun.target.position.copy(this.rig.tg);
    this.el.dataset.tod = k; if (this.lampMat) this.lampMat.color.set(P.lamp ? '#ffd36b' : '#e8edf0');
    if (this.onTod) this.onTod(P);
  };
  BP.setHint = function (txt) { this.hint.textContent = txt; this.hint.classList.remove('off'); clearTimeout(this._ht); this._ht = setTimeout(() => this.hint.classList.add('off'), 6000); };
  BP.resize = function () {
    const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
    this.w = w; this.h = h; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    if (this.onResize) this.onResize();
  };
  BP.zoom = function (f) { this.rig.d = clamp(this.rig.d * f, this.rig.dMin, this.rig.dMax); };
  BP.home = function () { const r = this.rig; r.th = r.home.th; r.ph = r.home.ph; r.d = r.home.d; r.vth = 0; };
  BP.drag = function (dx, dy, type, e) {
    if (this.mode === 'walk') { this.walkLook(dx, dy, e); return; }
    const sn = (window.Scene3D && window.Scene3D.sens) || 1;   // 旋轉靈敏度（設定面板的滑桿）
    const r = this.rig; r.th -= dx * .008 * sn; r.vth = -dx * .008 * sn;
    if (this.full || type !== 'touch') r.ph = clamp(r.ph - dy * .006 * sn, r.phMin, r.phMax);
  };
  BP.setFull = function (v) {
    this.full = v; this.el.classList.toggle('full', v); document.documentElement.classList.toggle('s3-lock', v);
    this.fullBtn.textContent = v ? '收起' : '全螢幕';
    if (v) this.setHint(this.o.hintFull || '拖曳旋轉・雙指縮放・點建築看單元');
    requestAnimationFrame(() => this.resize()); this.resize();
  };
  BP.exitFull = function () { if (this.mode === 'walk') this.stopWalk(); this.setFull(false); };
  BP.tap = function (cx, cy) {
    const rc = this.cv.getBoundingClientRect(), ndc = new T.Vector2((cx - rc.left) / rc.width * 2 - 1, -((cy - rc.top) / rc.height) * 2 + 1);
    const rc2 = this._rc || (this._rc = new T.Raycaster()); rc2.setFromCamera(ndc, this.camera);
    const hit = rc2.intersectObjects(this.pick, false)[0];
    if (hit && this.onPick) this.onPick(hit.object.userData.id, hit.object);
  };
  BP.addLabel = function (id, html, cls, pos, handler) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 's3-lb ' + (cls || ''); b.innerHTML = html;
    b.addEventListener('click', e => { e.stopPropagation(); (handler || this.onPick || (() => { }))(id); });
    this.lbs.appendChild(b); const L = { id, el: b, pos, on: true }; this.labels.push(L); return L;
  };
  const _v = new T.Vector3();
  BP.placeLabels = function () {
    const w = this.w, h = this.h;
    this.labels.forEach(L => {
      if (!L.on) { L.el.style.display = 'none'; return; }
      _v.copy(L.pos); if (L.follow) L.follow(_v); _v.project(this.camera);
      if (_v.z > 1 || _v.z < -1) { L.el.style.display = 'none'; return; }
      const x = (_v.x * .5 + .5) * w, y = (-_v.y * .5 + .5) * h;
      L.el.style.display = ''; L.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-100%)'; L.el.style.zIndex = String(Math.round((1 - _v.z) * 1e4));
    });
  };
  BP.render = function (dt, t) {
    this.t = t;
    if (this.mode === 'orbit') {
      const r = this.rig; if (Math.abs(r.vth) > 1e-4) { r.th += r.vth; r.vth *= .9; }
      const sp = Math.sin(r.ph); this.camera.position.set(r.tg.x + r.d * sp * Math.sin(r.th), r.tg.y + r.d * Math.cos(r.ph), r.tg.z + r.d * sp * Math.cos(r.th)); this.camera.lookAt(r.tg);
    }
    if (!window.matchMedia || !matchMedia('(prefers-reduced-motion: reduce)').matches || !this._seaDone) { this.sea.userData.tick(t); this._seaDone = true; }
    this.renderer.render(this.scene, this.camera); this.placeLabels();
  };
  BP.detachDispose = function () { ACTIVE.delete(this); };

  /* =========================================================
     3D 海圖
     ========================================================= */
  function hub(opt) {
    const B = new Base({ cls: 's3-hub', aria: '科學之母島 3D 海圖', th: .3, ph: .86, d: 44, dMin: 20, dMax: 80, phMin: .5, phMax: 1.3, tg: [0, 0, 0], hintFull: '拖曳旋轉・雙指縮放・點島嶼查看' });
    const ISL = opt.isles, N = ISL.length, PER = 3, R = 4.4, HW = R * .866, DX = HW * 2 + 2.8, DZ = R * 1.5 + 2.6, r = rng(23);
    const pos = ISL.map((t, o) => { const row = Math.floor(o / PER), col = o % PER, cnt = Math.min(PER, N - row * PER), sh = (PER - cnt) * DX / 2; return [col * DX + (row % 2 ? DX / 2 : 0) + sh, row * DZ]; });
    let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9; pos.forEach(p => { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); minz = Math.min(minz, p[1]); maxz = Math.max(maxz, p[1]); });
    const cx = (minx + maxx) / 2, cz = (minz + maxz) / 2; pos.forEach(p => { p[0] -= cx; p[1] -= cz; });
    const spanX = maxx - minx + HW * 2 + 6, spanZ = maxz - minz + R * 2 + 6;
    B.onResize = function () { B.el.classList.toggle('narrow', B.w < 560); const vf = Math.tan(B.camera.fov * PI / 360), asp = B.w / B.h, d = Math.max(spanX / (2 * vf * asp), spanZ / (2 * vf) / Math.max(.6, Math.sin(B.rig.home.ph))) * 0.88 + 4; if (!B._fit || Math.abs(B.rig.d - B.rig.home.d) < .05) B.rig.d = d; B._fit = 1; B.rig.home.d = d; B.rig.dMin = d * .45; B.rig.dMax = d * 1.7; };
    const groups = [], lampB = new Buf(5);
    ISL.forEach((t, o) => {
      const g = new T.Group(); g.position.set(pos[o][0], 1, pos[o][1]); g.userData.ph = o * .9;
      const b = new Buf(31 + o * 7), col = new T.Color(t.col), side = '#8a7a68';
      const grass = new T.Color('#79b25f').lerp(col, .22).getStyle();
      b.spec(['c', 0, -1.6, 0, R * .97, R * 1.06, 1.6, 6, side], [0, 0, 0], 0);
      b.spec(['c', 0, -.35, 0, R * 1.03, R * 1.03, .12, 6, t.col], [0, 0, 0], 0);
      b.spec(['c', 0, -.3, 0, R * .98, R * .98, .3, 6, grass], [0, 0, 0], 0);
      const L = landmark(t.k, t.ready); b.specs(L, [0, 0, 0], 0);
      const taken = [[0, 0, 3.4]];
      let tn = ISLE_TREE_N[t.k] || 5, guard = 0;
      while (tn > 0 && guard++ < 80) { const a = r() * PI * 2, d = 2.6 + r() * 1.5, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x, z) > R * .82) continue; if (t.k !== 'T' && taken.some(q => Math.hypot(x - q[0], z - q[1]) < q[2] * (q[2] === 3.4 ? .66 : 1))) continue; taken.push([x, z, 1.2]); b.specs(tree(x, z, .7 + r() * .5, r, t.k === 'E'), [0, 0, 0], 0); tn--; }
      for (let i = 0; i < 2; i++) { const a = r() * PI * 2 + i * 3; b.specs(houseSp(WALLS[Math.floor(r() * 6)], t.col), [Math.cos(a) * 3.3 * (i ? 1 : -1) * .9, 0, Math.sin(a) * 3.3 * .9], -a + PI / 2); }
      for (let i = 0; i < 3; i++) { const a = r() * PI * 2; b.specs(rock(Math.cos(a) * 3.8, Math.sin(a) * 3.8, .6 + r() * .5), [0, 0, 0], 0); }
      const mesh = b.mesh(MAT); g.add(mesh);
      const lampPos = [[2.6, 1.1], [-2.7, -1.4], [.4, 3]];
      lampPos.forEach(p => { lampB.spec(['c', p[0], 0, p[1], .03, .04, .9, 5, '#555e66'], [pos[o][0], 1, pos[o][1]], 0); lampB.spec(['s', p[0], .98, p[1], .13, '#ffffff'], [pos[o][0], 1, pos[o][1]], 0); });
      const foam = new T.Mesh(new T.RingGeometry(R * 1.04, R * 1.26, 6, 1).rotateX(-PI / 2).rotateY(PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .4, depthWrite: false }));
      foam.position.y = -.9; g.add(foam); g.userData.foam = foam;
      const pk = new T.Mesh(new T.CylinderGeometry(R, R, 4, 6), new T.MeshBasicMaterial({ visible: false })); pk.position.y = 1; pk.userData.id = o; g.add(pk); B.pick.push(pk);
      B.scene.add(g); groups.push(g);
      const st = t.special ? '' : '<i class="s3-pr" style="--c:' + t.col + ';--p:' + Math.round((t.frac || 0) * 100) + '"><b>' + Math.round((t.frac || 0) * 100) + '</b></i>';
      const badge = !t.ready ? '<em class="bd">建置中</em>' : t.last ? '<em class="bd lst">上次在這裡</em>' : '';
      const lb = B.addLabel(o, '<span class="tg" style="color:' + t.col + '">' + esc(t.tag) + '</span><span class="nm">' + esc(t.name) + '</span>' + st + badge, (t.ready ? '' : 'off ') + (t.last ? 'lastl' : ''), new T.Vector3(pos[o][0], 1 + (t.k === 'C' ? 6.8 : t.k === 'T' ? 7.2 : 4.6), pos[o][1]));
    });
    const lm = B.lampMat = new T.MeshBasicMaterial({ color: '#e8edf0' }); B.scene.add(lampB.mesh(lm)); lm.vertexColors = false;
    B.applyTod();
    /* 小船沿外圈航行 */
    const boat = new T.Group(); { const b = new Buf(3); b.specs([['b', -.7, 0, -.3, 1.4, .35, .6, '#8a5a3c'], ['c', 0, .35, 0, .04, .04, 1.4, 5, '#6a4a34'], ['b', .05, .55, -.03, .7, .8, .05, '#fffaf0'], ['b', -.62, .55, -.03, .52, .62, .05, '#e0861a']]); boat.add(b.mesh(MAT)); B.scene.add(boat); }
    const orx = (maxx - minx) / 2 + HW + 4.5, orz = (maxz - minz) / 2 + R + 3.5;
    /* 雲 */
    const clouds = []; { const b = new Buf(9); for (let i = 0; i < 6; i++) { const c = new T.Group(), bb = new Buf(40 + i); bb.specs([['s', 0, 0, 0, 1.6, '#ffffff', .6], ['s', 1.4, -.1, .2, 1.2, '#ffffff', .6], ['s', -1.3, -.1, -.1, 1.1, '#ffffff', .6]]); const m = bb.mesh(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .8, fog: false })); c.add(m); c.position.set((i - 3) * 14 + r() * 6, 17 + r() * 4, -24 + r() * 40); c.userData.v = .3 + r() * .4; B.scene.add(c); clouds.push(c); } }
    B.onTod = P => { lm.color.set(P.lamp ? '#ffd36b' : '#e8edf0'); clouds.forEach(c => c.visible = P.lamp !== 1 || B.tod === 'dusk'); };
    B.onTod(TODS[B.tod]);
    B.onPick = id => { if (opt.onPick) opt.onPick(id); };
    B.frame = function (dt, t) {
      groups.forEach((g, i) => { g.position.y = 1 + Math.sin(t * .8 + g.userData.ph) * .08; g.userData.foam.material.opacity = .32 + Math.sin(t * 1.2 + g.userData.ph) * .1; });
      const a = t * .045; boat.position.set(Math.cos(a) * orx, .1 + Math.sin(t * 1.6) * .08, Math.sin(a) * orz); boat.rotation.y = -a - PI; boat.rotation.z = Math.sin(t * 1.3) * .05;
      clouds.forEach(c => { c.position.x += c.userData.v * dt; if (c.position.x > 60) c.position.x = -60; });
      B.render(dt, t);
    };
    B.mount = host => { host.appendChild(B.el); B.resize(); B.setHint('拖曳旋轉・點島嶼或標籤查看'); };
    B.refreshTod = () => B.applyTod();
    return B;
  }

  /* =========================================================
     學期島
     ========================================================= */
  function layout(cfg) {
    const U = cfg.units, nc = cfg.chapters.length, W = 360 / nc, d2r = PI / 180;
    const bounds = []; for (let i = 0; i <= nc; i++) bounds.push(i * W);
    const near = a => { let best = 0, bd = 1e9; for (let i = 0; i < nc; i++) { const dd = Math.abs(((bounds[i] - a + 540) % 360) - 180); if (dd < bd) { bd = dd; best = bounds[i]; } } return best; };
    const aT = near(270), aL = near(90);
    const out = { units: [], tower: { x: Math.cos(aT * d2r) * 5.8, z: Math.sin(aT * d2r) * 5.8, r: 1.9 }, lab: { x: Math.cos(aL * d2r) * 5.6, z: Math.sin(aL * d2r) * 5.6, r: 1.6 }, sectors: [] };
    for (let c = 0; c < nc; c++) {
      const idx = []; U.forEach((u, i) => { if (u.ch === c) idx.push(i); });
      const a0 = c * W, m = Math.min(16, W * .2), span = W - 2 * m, n = idx.length;
      out.sectors.push((a0 + W / 2) * d2r);
      idx.forEach((ui, k) => {
        const a = (a0 + m + (k + .5) * span / n) * d2r, rr = 9.2 + (k % 2) * 2.0 + (n > 4 ? 0 : 0);
        const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        out.units[ui] = { x, z, ry: Math.atan2(-x, -z), ch: c, k };
      });
    }
    return out;
  }
  function island(opt) {
    const cfg = opt.cfg, isleCol = opt.col, U = cfg.units, N = U.length, LAY = layout(cfg), r = rng(77);
    const B = new Base({ cls: 's3-isl', aria: cfg.name + ' 3D 島嶼', shadows: true, th: .55, ph: 1.0, d: 36, dMin: 12, dMax: 56, phMin: .4, phMax: 1.3, tg: [0, 0, 0], hintFull: '拖曳旋轉・雙指縮放・點建築看單元', fov: 40 });
    B.onResize = function () { const vf = Math.tan(B.camera.fov * PI / 360), asp = B.w / B.h, d = Math.max(34 / (2 * vf * asp), 34 / (2 * vf)) * .98 + 4; if (!B._fit || Math.abs(B.rig.d - B.rig.home.d) < .05) B.rig.d = d; B._fit = 1; B.rig.home.d = d; B.rig.dMax = d * 1.5; B.rig.dMin = Math.min(12, d * .5); };
    const RAD = 15.6, colliders = [{ x: 0, z: 0, r: 1.7 }, { x: LAY.tower.x, z: LAY.tower.z, r: LAY.tower.r }, { x: LAY.lab.x, z: LAY.lab.z, r: LAY.lab.r }];
    /* 地面 */
    const g = new Buf(5);
    g.spec(['c', 0, -2.4, 0, RAD + .6, RAD + 1.5, 2.1, 14, '#8a7a68']);
    g.spec(['c', 0, -.9, 0, RAD + 1.3, RAD + 1.6, .4, 14, '#e6d6a8']);
    g.spec(['c', 0, -.5, 0, RAD + .05, RAD + .25, .55, 14, '#7fb464']);
    g.spec(['c', 0, 0, 0, 3.7, 3.7, .1, 20, '#eadfc4']); g.spec(['c', 0, .1, 0, 3.2, 3.2, .04, 20, '#e3d4b2']);
    g.spec(['c', 0, .1, 0, 1.5, 1.7, .5, 12, '#c9d3d8']); g.spec(['c', 0, .55, 0, 1.0, 1.0, .12, 12, '#7ec3dc']); g.spec(['c', 0, .55, 0, .14, .14, 1.1, 6, '#c9d3d8']); g.spec(['s', 0, 1.7, 0, .26, '#8fd3ea']);
    LAY.sectors.forEach((a, i) => { const c1 = Math.cos(a), s1 = Math.sin(a); g.spec(['b', 0, .02, -.55, 5.4, .06, 1.1, '#e9dcc0'], [c1 * 5.6, 0, s1 * 5.6], -a + PI / 2 + PI / 2 * 0 - 0); });
    const gm = g.mesh(MAT); gm.receiveShadow = true; B.scene.add(gm);
    /* 建築 */
    const bB = new Buf(11), lampB = new Buf(13), flags = [], bIdx = [];
    const chCol = ci => ROOFS[(ci + (opt.roofShift || 0)) % ROOFS.length];
    U.forEach((u, i) => {
      const L = LAY.units[i]; if (!L) return;
      const h = 2.2 + ((i * 7) % 3) * .45, style = (L.ch + i) % 5, bd = unitBuilding(style, h, WALLS[(i * 5 + L.ch) % 6], chCol(L.ch));
      bB.specs(bd.s, [L.x, 0, L.z], L.ry);
      bB.spec(['c', 0, bd.top - .05, 0, .04, .04, 1.2, 5, '#6b4a34'], [L.x, 0, L.z], 0);
      colliders.push({ x: L.x, z: L.z, r: bd.r });
      const fm = new T.Mesh(new T.BoxGeometry(.7, .42, .05), new T.MeshStandardMaterial({ color: '#c9b8a0', roughness: .8 })); fm.position.set(L.x + .37, bd.top + 1.0, L.z); fm.castShadow = true; B.scene.add(fm); flags[i] = fm;
      const pk = new T.Mesh(new T.CylinderGeometry(bd.r + .2, bd.r + .2, bd.top + 1, 8), new T.MeshBasicMaterial({ visible: false })); pk.position.set(L.x, (bd.top + 1) / 2, L.z); pk.userData.id = i; B.pick.push(pk); B.scene.add(pk);
      L.top = bd.top; L.br = bd.r;
      const dx = Math.sin(L.ry), dz = Math.cos(L.ry);
      L.door = { x: L.x + dx * (bd.r + .9), z: L.z + dz * (bd.r + .9) };
      lampB.spec(['c', 0, 0, 0, .03, .04, 1, 5, '#555e66'], [L.door.x + dz * 1.3, 0, L.door.z - dx * 1.3], 0); lampB.spec(['s', 0, 1.08, 0, .15, '#ffffff'], [L.door.x + dz * 1.3, 0, L.door.z - dx * 1.3], 0);
    });
    /* 會考塔與實驗屋 */
    { const t = LAY.tower, nf = (cfg.floors || [1, 2, 3, 4, 5]).length, cs = ['#2f4a5f', '#3f6078', '#527891', '#6a92ab', '#85acc2'], ry = Math.atan2(-t.x, -t.z);
      for (let i = 0; i < nf; i++) { const w = 2.9 - i * .4; bB.spec(['b', -w / 2, i * .9, -w / 2, w, .9, w, cs[i % 5]], [t.x, 0, t.z], 0); }
      bB.spec(['k', 0, nf * .9, 0, .75, 1.1, 4, '#d9a21e', PI / 4], [t.x, 0, t.z], 0); bB.spec(['b', -.26, 0, 1.45, .52, .8, .12, '#5b3b2a'], [t.x, 0, t.z], 0); t.top = nf * .9 + 1.1; t.ry = ry;
      const l = LAY.lab, lry = Math.atan2(-l.x, -l.z);
      bB.specs([['c', 0, 0, 0, 1.3, 1.4, 1.3, 10, '#e9f0f2'], ['s', 0, 1.3, 0, 1.38, '#9fd3e4', .55], ['c', .7, 1.2, -.7, .17, .2, 1.1, 6, '#8a5a3c'], ['b', -.3, 0, 1.3, .6, .9, .12, '#5b3b2a']], [l.x, 0, l.z], lry); l.top = 2.4; l.ry = lry;
      [['tower', t], ['lab', l]].forEach(([id, p]) => { const pk = new T.Mesh(new T.CylinderGeometry(p.r + .2, p.r + .2, p.top + 1, 8), new T.MeshBasicMaterial({ visible: false })); pk.position.set(p.x, (p.top + 1) / 2, p.z); pk.userData.id = id; B.pick.push(pk); B.scene.add(pk); });
    }
    /* 樹、花、石 */
    const sB = new Buf(21); let tn = 0, guard = 0;
    while (tn < 46 && guard++ < 600) {
      const a = r() * PI * 2, d = 4.6 + Math.sqrt(r()) * (RAD - 5.6), x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (colliders.some(q => Math.hypot(x - q.x, z - q.z) < q.r + 1.5)) continue;
      if (LAY.units.some(u => u && Math.hypot(x - u.door.x, z - u.door.z) < 1.8)) continue;
      sB.specs(tree(x, z, .8 + r() * .6, r, opt.pink), [0, 0, 0], 0); colliders.push({ x, z, r: .45 }); tn++;
    }
    for (let i = 0; i < 26; i++) { const a = r() * PI * 2, d = 4 + r() * (RAD - 3), x = Math.cos(a) * d, z = Math.sin(a) * d; if (colliders.some(q => Math.hypot(x - q.x, z - q.z) < q.r + .5)) continue; sB.spec(['b', x, 0, z, .12, .16 + r() * .1, .12, ['#f6d94a', '#ee7f9c', '#ffffff', '#b19cf0'][i % 4]]); }
    for (let i = 0; i < 5; i++) { const a = r() * PI * 2, d = RAD - 1 - r() * 2; sB.specs(rock(Math.cos(a) * d, Math.sin(a) * d, .8 + r() * .8)); }
    const sm = sB.mesh(MAT); sm.castShadow = true; B.scene.add(sm);
    const bm = bB.mesh(MAT); bm.castShadow = true; bm.receiveShadow = true; B.scene.add(bm);
    const lm = B.lampMat = new T.MeshBasicMaterial({ color: '#e8edf0' }); B.scene.add(lampB.mesh(lm)); lm.vertexColors = false;
    const foam = new T.Mesh(new T.RingGeometry(RAD + 1.6, RAD + 2.6, 28, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .35, depthWrite: false })); foam.position.y = -.85; B.scene.add(foam);
    B.onTod = P => { lm.color.set(P.lamp ? '#ffd36b' : '#e8edf0'); };
    B.applyTod();
    /* NPC */
    const npcs = [];
    U.forEach((u, i) => {
      const L = LAY.units[i]; if (!L) return; const nb = new Buf(100 + i);
      nb.specs(person(npcLook(u.who[0], chCol(L.ch))), [0, 0, 0], 0);
      const m = nb.mesh(MAT); m.castShadow = true; const gr = new T.Group(); gr.add(m);
      const dx = Math.sin(L.ry), dz = Math.cos(L.ry), nx = L.door.x + dz * .9, nz = L.door.z - dx * .9;
      gr.position.set(nx, 0, nz); gr.rotation.y = L.ry; gr.scale.setScalar(1.15); gr.userData.base = L.ry; B.scene.add(gr);
      const pk = new T.Mesh(new T.CylinderGeometry(.8, .8, 2.2, 8), new T.MeshBasicMaterial({ visible: false })); pk.position.set(nx, 1.1, nz); pk.userData.id = 'npc' + i; B.pick.push(pk); B.scene.add(pk);
      npcs[i] = { g: gr, x: nx, z: nz, i, ph: i * 1.3 };
      colliders.push({ x: nx, z: nz, r: .5 });
    });
    /* 標籤 */
    const unitLb = [];
    U.forEach((u, i) => { const L = LAY.units[i]; if (!L) return; const lb = B.addLabel(i, '<b></b><span></span>', 'unit', new T.Vector3(L.x, L.top + 1.9, L.z), id => B.onPick(id)); unitLb[i] = lb; });
    const tLb = B.addLabel('tower', '<b>塔</b><span>會考塔</span>', 'unit sp', new T.Vector3(LAY.tower.x, LAY.tower.top + 1.2, LAY.tower.z), id => B.onPick(id));
    const lLb = B.addLabel('lab', '<b>驗</b><span>實驗屋</span>', 'unit sp', new T.Vector3(LAY.lab.x, 3.6, LAY.lab.z), id => B.onPick(id));
    const shortTitle = i => (opt.names && opt.names[i]) || U[i].k;
    /* 狀態更新 */
    B.update = function () {
      const st = opt.state(); B.st = st;
      U.forEach((u, i) => { const L = unitLb[i]; if (!L) return; const s = st.units[i] || {}; L.el.classList.toggle('done', !!s.done); L.el.querySelector('b').textContent = s.done ? '✓' : String(i + 1).padStart(2, '0'); L.el.querySelector('span').textContent = shortTitle(i); L.el.setAttribute('aria-label', (i + 1) + ' ' + shortTitle(i) + (s.done ? '，已蓋章' : '')); if (flags[i]) flags[i].material.color.set(s.done ? '#35b36b' : '#c9b8a0'); });
    };
    /* 單元面板與對話 */
    const ui = B.ui; ui.innerHTML = '<div class="s3-sheet" hidden></div><div class="s3-ctx" hidden></div><div class="s3-bubble" hidden></div><div class="s3-joy" hidden><i></i></div>';
    const sheet = ui.querySelector('.s3-sheet'), ctx = ui.querySelector('.s3-ctx'), bub = ui.querySelector('.s3-bubble'), joy = ui.querySelector('.s3-joy');
    let curSheet = null;
    const closeSheet = () => { sheet.hidden = true; curSheet = null; bub.hidden = true; };
    function openSheet(id) {
      curSheet = id; bub.hidden = true; sheet.hidden = false;
      if (id === 'tower') { const s = B.st.tower; sheet.innerHTML = '<div class="s3-sh-h"><b>會考塔</b><button type="button" class="x" aria-label="關閉">×</button></div><p>已爬 ' + s.cleared + '/' + s.total + ' 層。每層 5 題，答對 4 題往上爬。</p><div class="acts"><button class="btn hot" data-a="tower">去爬塔</button></div>'; }
      else if (id === 'lab') { sheet.innerHTML = '<div class="s3-sh-h"><b>' + esc(cfg.lab.name) + '</b><button type="button" class="x" aria-label="關閉">×</button></div><p>' + esc(cfg.lab.desc) + '</p><div class="acts"><button class="btn hot" data-a="lab">開始實驗</button></div>'; }
      else {
        const u = U[id], s = B.st.units[id] || {};
        sheet.innerHTML = '<div class="s3-sh-h"><b>' + String(id + 1).padStart(2, '0') + '　' + esc(shortTitle(id)) + '</b><button type="button" class="x" aria-label="關閉">×</button></div><p>' + esc(cfg.chapters[u.ch][0]) + '　例題答對 ' + (s.right || 0) + '/' + (s.total || 0) + (s.done ? '　已蓋章' : '') + '</p><div class="acts"><button class="btn" data-a="quiz">例題 5 題</button><button class="btn alt" data-a="practice" ' + (u.cons.length ? '' : 'disabled') + '>' + (u.cons.length ? '練習' : '練習建置中') + '</button><button class="btn alt" data-a="talk">和' + esc(u.who[0]) + '聊聊</button></div>';
      }
      sheet.querySelector('.x').onclick = closeSheet;
      sheet.querySelectorAll('[data-a]').forEach(b => b.onclick = () => act(id, b.dataset.a));
    }
    function act(id, a) {
      if (a === 'talk') { const t = opt.talk(id); showBubble(t.who, t.role, t.say); return; }
      if (B.full) B.exitFull(); closeSheet(); opt.onAction(id, a);
    }
    function showBubble(who, role, say) { bub.hidden = false; bub.innerHTML = '<div class="s3-bb-h"><b>' + esc(who) + '</b><span>' + esc(role) + '</span><button type="button" class="x" aria-label="關閉">×</button></div><div class="s3-bb-t">' + mathHtml(say) + '</div>'; bub.querySelector('.x').onclick = () => { bub.hidden = true; }; }
    B.onPick = id => {
      if (typeof id === 'string' && id.indexOf('npc') === 0) { const i = +id.slice(3); openSheet(i); const t = opt.talk(i); showBubble(t.who, t.role, t.say); return; }
      openSheet(id);
      if (typeof id === 'number' && !B.full && B.mode === 'orbit') { const L = LAY.units[id]; B.focus = { x: L.x * .5, z: L.z * .5 }; }
    };
    /* ---------- 走進島 ---------- */
    const player = new T.Group(), pl = { parts: {}, x: 0, z: 7.4, yaw: 0, ph: 0, moving: false, ry: PI };
    {
      const look = { skin: '#f2cba7', hair: '#2b2420', shirt: isleCol, pants: '#445a78', hat: 'cap', hatc: '#ffffff' };
      const body = new Buf(55); body.specs([['b', 0, .6, 0, .62, .62, .34, look.shirt], ['s', 0, 1.5, 0, .33, look.skin], ['s', 0, 1.6, -.04, .35, look.hair, .62], ['b', -.11, 1.46, .3, .06, .08, .04, '#2b2b2b'], ['b', .11, 1.46, .3, .06, .08, .04, '#2b2b2b'], ['c', 0, 1.74, 0, .3, .34, .13, 8, look.hatc], ['b', 0, 1.76, .22, .4, .05, .28, look.hatc]]);
      const bm = body.mesh(MAT); bm.castShadow = true; player.add(bm);
      const limb = (x, y, w, h, c) => { const pv = new T.Group(); pv.position.set(x, y, 0); const lb = new Buf(60 + x * 9); lb.spec(['b', 0, -h, 0, w, h, w + .04, c]); const m = lb.mesh(MAT); m.castShadow = true; pv.add(m); player.add(pv); return pv; };
      pl.parts.ll = limb(-.16, .6, .22, .6, look.pants); pl.parts.lr = limb(.16, .6, .22, .6, look.pants); pl.parts.al = limb(-.42, 1.22, .17, .55, look.shirt); pl.parts.ar = limb(.42, 1.22, .17, .55, look.shirt);
      player.scale.setScalar(1.15); player.visible = false; B.scene.add(player);
    }
    const keys = {}; const jv = { x: 0, y: 0, id: null };
    const kd = e => { if (B.mode !== 'walk') return; const k = e.key.toLowerCase(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { keys[k] = true; e.preventDefault(); } if (k === 'e' || k === 'enter') nearAct(); };
    document.addEventListener('keydown', kd); document.addEventListener('keyup', e => { delete keys[e.key.toLowerCase()]; });
    B.walkDown = e => { };
    B.walkUp = e => { };
    B.walkLook = (dx, dy) => { pl.yaw -= dx * .006; pl.pitch = clamp((pl.pitch || 0) + dy * .004, -.2, .5); };
    const joyKnob = joy.querySelector('i');
    joy.addEventListener('pointerdown', e => { jv.id = e.pointerId; joy.setPointerCapture(e.pointerId); jmove(e); e.stopPropagation(); });
    joy.addEventListener('pointermove', e => { if (e.pointerId === jv.id) jmove(e); });
    const jend = e => { if (e.pointerId === jv.id) { jv.id = null; jv.x = jv.y = 0; joyKnob.style.transform = ''; } };
    joy.addEventListener('pointerup', jend); joy.addEventListener('pointercancel', jend);
    function jmove(e) { const rc = joy.getBoundingClientRect(), cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2; let dx = e.clientX - cx, dy = e.clientY - cy; const m = rc.width * .36, l = Math.hypot(dx, dy); if (l > m) { dx *= m / l; dy *= m / l; } joyKnob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; jv.x = dx / m; jv.y = -dy / m; }
    let nearNpc = -1, nearUnit = -1;
    function nearAct() { if (nearNpc >= 0) { const t = opt.talk(nearNpc); showBubble(t.who, t.role, t.say); } else if (nearUnit >= 0) openSheet(nearUnit); }
    B.startWalk = function () {
      if (!B.full) B.setFull(true);
      B.mode = 'walk'; B.el.classList.add('walk'); player.visible = true; joy.hidden = false; closeSheet();
      pl.snap = true; pl.x = 0; pl.z = 8.6; pl.yaw = PI; pl.pitch = .1; pl.ry = PI; B.setHint('左下搖桿移動・拖曳畫面轉頭（電腦可用 WASD）');
      B.labels.forEach(L => { L.el.classList.add('far'); });
    };
    B.stopWalk = function () { B.mode = 'orbit'; B.el.classList.remove('walk'); player.visible = false; joy.hidden = true; ctx.hidden = true; bub.hidden = true; B.labels.forEach(L => L.el.classList.remove('far')); };
    const walkBtn = B.tbtn('走進島', () => { if (B.mode === 'walk') B.stopWalk(); else B.startWalk(); }, 's3-go'); B.walkBtn = walkBtn;
    const prevStop = B.stopWalk; B.stopWalk = function () { prevStop(); walkBtn.textContent = '走進島'; }; const prevStart = B.startWalk; B.startWalk = function () { prevStart(); walkBtn.textContent = '離開'; };
    function stepWalk(dt, t) {
      let mx = jv.x, my = jv.y;
      if (keys.a || keys.arrowleft) mx -= 1; if (keys.d || keys.arrowright) mx += 1; if (keys.w || keys.arrowup) my += 1; if (keys.s || keys.arrowdown) my -= 1;
      const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
      const fx = Math.sin(pl.yaw), fz = Math.cos(pl.yaw), rx = -Math.cos(pl.yaw), rz = Math.sin(pl.yaw);
      const vx = (fx * my + rx * mx) * 4.6 * dt, vz = (fz * my + rz * mx) * 4.6 * dt; pl.moving = Math.hypot(mx, my) > .08;
      if (pl.moving) {
        let nx = pl.x + vx, nz = pl.z + vz; const dd = Math.hypot(nx, nz); if (dd > RAD - .6) { nx *= (RAD - .6) / dd; nz *= (RAD - .6) / dd; }
        for (let k = 0; k < 2; k++) colliders.forEach(c => { const dx = nx - c.x, dz = nz - c.z, dist = Math.hypot(dx, dz), mn = c.r + .45; if (dist < mn && dist > 1e-4) { nx = c.x + dx / dist * mn; nz = c.z + dz / dist * mn; } });
        pl.x = nx; pl.z = nz; const tr = Math.atan2(vx, vz); let df = ((tr - pl.ry + PI * 3) % (PI * 2)) - PI; pl.ry += df * Math.min(1, dt * 12); pl.ph += dt * 9;
      } else pl.ph *= .9;
      const sw = Math.sin(pl.ph) * (pl.moving ? .8 : 0); pl.parts.ll.rotation.x = sw; pl.parts.lr.rotation.x = -sw; pl.parts.al.rotation.x = -sw * .8; pl.parts.ar.rotation.x = sw * .8;
      player.position.set(pl.x, Math.abs(Math.sin(pl.ph)) * (pl.moving ? .07 : 0), pl.z); player.rotation.y = pl.ry;
      const cd = 11, ch = 5 + (pl.pitch || 0) * 6, tx = pl.x - Math.sin(pl.yaw) * cd, tz = pl.z - Math.cos(pl.yaw) * cd;
      const cp = B.camera.position; if (pl.snap) { cp.set(tx, ch, tz); pl.snap = false; } cp.x += (tx - cp.x) * Math.min(1, dt * 6); cp.y += (ch - cp.y) * Math.min(1, dt * 6); cp.z += (tz - cp.z) * Math.min(1, dt * 6);
      B.camera.lookAt(pl.x, 1.2, pl.z);
      /* 附近 */
      let bn = -1, bd = 3.3, bu = -1, bud = 3.4;
      npcs.forEach(n => { if (!n) return; const d = Math.hypot(n.x - pl.x, n.z - pl.z); if (d < bd) { bd = d; bn = n.i; } });
      LAY.units.forEach((u, i) => { if (!u) return; const d = Math.hypot(u.x - pl.x, u.z - pl.z) - u.br; if (d < bud) { bud = d; bu = i; } });
      if (bn !== nearNpc || bu !== nearUnit) {
        nearNpc = bn; nearUnit = bu; let h = '';
        if (bn >= 0) h += '<button type="button" class="btn hot" data-c="npc">和<b>' + esc(U[bn].who[0]) + '</b>聊天</button>';
        if (bu >= 0) h += '<button type="button" class="btn alt" data-c="unit">' + String(bu + 1).padStart(2, '0') + ' ' + esc(shortTitle(bu)) + '</button>';
        ctx.innerHTML = h; ctx.hidden = !h; if (!h) bub.hidden = true;
        ctx.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { if (b.dataset.c === 'npc') { const t = opt.talk(bn); showBubble(t.who, t.role, t.say); } else openSheet(bu); });
      }
      B.labels.forEach((L, k) => { const U2 = L.id; let p = null; if (typeof U2 === 'number') p = LAY.units[U2]; else p = U2 === 'tower' ? LAY.tower : LAY.lab; L.on = !!p && Math.hypot(p.x - pl.x, p.z - pl.z) < 11; });
    }
    B.frame = function (dt, t) {
      npcs.forEach(n => { if (!n) return; n.g.position.y = Math.abs(Math.sin(t * 1.6 + n.ph)) * .05; if (B.mode === 'walk') { const d = Math.hypot(n.x - pl.x, n.z - pl.z); if (d < 6) { const want = Math.atan2(pl.x - n.x, pl.z - n.z); let df = ((want - n.g.rotation.y + PI * 3) % (PI * 2)) - PI; n.g.rotation.y += df * Math.min(1, dt * 5); } else { let df = ((n.g.userData.base - n.g.rotation.y + PI * 3) % (PI * 2)) - PI; n.g.rotation.y += df * Math.min(1, dt * 3); } } });
      foam.material.opacity = .3 + Math.sin(t * 1.1) * .08;
      if (B.mode === 'walk') stepWalk(dt, t); else if (B.focus) { const f = B.focus; B.rig.tg.x += (f.x - B.rig.tg.x) * .08; B.rig.tg.z += (f.z - B.rig.tg.z) * .08; B.focus = Math.hypot(f.x - B.rig.tg.x, f.z - B.rig.tg.z) > .05 ? f : null; }
      if (B.mode === 'orbit') { const showT = B.rig.d < 24; B.labels.forEach(L => { L.el.classList.toggle('compact', !showT); L.on = true; }); }
      B.render(dt, t);
    };
    const oHome = B.home; B.home = function () { oHome.call(B); B.rig.tg.set(0, 0, 0); B.focus = null; };
    B.mount = host => { host.appendChild(B.el); B.resize(); B.update(); B.setHint('拖曳旋轉・點建築看單元，或按「走進島」'); };
    B.dispose = () => { ACTIVE.delete(B); B.renderer.dispose(); };
    B.update();
    return B;
  }
  window.Scene3D = { supported, hub, island, hub0: hub, island0: island, todKey, _k: { Base, Buf, MAT, rng, esc, clamp, mathHtml, layout, TODS, ROOFS, WALLS } };
})();

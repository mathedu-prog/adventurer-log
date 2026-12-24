/* voxel.js：方塊（像素）風格的海圖與學期島。原創像素貼圖由程式即時繪製，不使用任何外部圖檔。 */
(function () {
  'use strict';
  const S3 = window.Scene3D, T = window.THREE;
  if (!S3 || !S3._k || !T) return;
  const { Base, Buf, MAT, rng, esc, clamp, mathHtml, TODS, ROOFS } = S3._k;
  try { const v = parseFloat(MS.getItem('mathIsles.sens')); if (v > 0) S3.sens = clamp(v, .4, 2.5); } catch (e) { }   // 旋轉靈敏度：裝置偏好
  const PI = Math.PI;

  /* ---------- 像素貼圖集 ---------- */
  const TS = 16, AC = 8, TILES = {};
  let tcount = 0, ATLAS = null, atlasCv = null, atlasCx = null;
  const hh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  const rgb = c => { c = c.replace('#', ''); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; };
  const sh = (c, f) => [Math.min(255, c[0] * f), Math.min(255, c[1] * f), Math.min(255, c[2] * f)];
  const NZ = (hex, a, s) => { const c = rgb(hex); return (x, y) => sh(c, 1 + (hh(x, y, s) - .5) * a); };
  function atlas() {
    if (ATLAS) return ATLAS;
    atlasCv = document.createElement('canvas'); atlasCv.width = atlasCv.height = TS * AC; atlasCx = atlasCv.getContext('2d');
    ATLAS = new T.CanvasTexture(atlasCv); ATLAS.magFilter = T.NearestFilter; ATLAS.minFilter = T.NearestFilter; ATLAS.generateMipmaps = false;
    return ATLAS;
  }
  function tile(name, fn) {
    if (TILES[name] !== undefined) return TILES[name];
    TILEFN[name] = fn; atlas(); const i = tcount++; TILES[name] = i; const ox = (i % AC) * TS, oy = Math.floor(i / AC) * TS, id = atlasCx.createImageData(TS, TS);
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const c = fn(x, y), o = (y * TS + x) * 4; id.data[o] = c[0]; id.data[o + 1] = c[1]; id.data[o + 2] = c[2]; id.data[o + 3] = c.length > 3 ? c[3] : 255; }
    atlasCx.putImageData(id, ox, oy); if (ATLAS) ATLAS.needsUpdate = true; return i;
  }
  const BL = [null], BID = {}, TILEFN = {};
  const tilePx = (n, x, y) => TILEFN[n](x, y);
  function def(n, t, s, b, o) { BID[n] = BL.length; BL.push(Object.assign({ n, t: TILES[t], s: TILES[s || t], b: TILES[b || s || t] }, o || {})); }
  let built = false;
  function build() {
    if (built) return; built = true;
    tile('dirt', NZ('#8b5a3a', .3, 1));
    tile('stone', (x, y) => sh(rgb('#8c8f93'), .88 + hh(x, y, 2) * .2 - (hh(x >> 1, y >> 1, 9) > .8 ? .1 : 0)));
    tile('grass_top', NZ('#5fa843', .32, 3));
    tile('grass_side', (x, y) => { const t = 3 + (hh(x, 0, 4) > .55 ? 1 : 0) + (hh(x, 1, 5) > .8 ? 1 : 0); return y < t ? NZ('#5fa843', .32, 3)(x, y) : NZ('#8b5a3a', .3, 1)(x, y); });
    tile('sand', NZ('#e3d3a0', .14, 6));
    tile('cobble', (x, y) => { const b = hh(x >> 2, y >> 2, 7), edge = (x % 4 === 0 || y % 4 === 0) ? .78 : 1; return sh(rgb('#8d8f91'), (.8 + b * .3) * edge); });
    tile('brick', (x, y) => { const row = y >> 2, off = (row % 2) * 4, m = (y % 4 === 3) || ((x + off) % 8 === 7); return m ? rgb('#b9b4a6') : sh(rgb('#9a8f86'), .9 + hh(x, y, 8) * .18); });
    tile('plaster', NZ('#efe3c6', .07, 10));
    tile('quartz', (x, y) => sh(rgb('#f1efe8'), (x === 0 || y === 0 ? .93 : 1) * (.97 + hh(x, y, 11) * .05)));
    tile('planks', (x, y) => { const row = y >> 2, off = (row % 2) * 5; let f = 1 + (hh(x, y, 12) - .5) * .12; if (y % 4 === 3) f *= .78; else if ((x + off) % 9 === 0) f *= .88; return sh(rgb('#b8894f'), f); });
    tile('log_side', (x, y) => { let f = 1 + (hh(x, y, 13) - .5) * .18; if (x % 4 === 0) f *= .82; return sh(rgb('#6b4f2e'), f); });
    tile('log_top', (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)), edge = d > 6.5; return edge ? sh(rgb('#6b4f2e'), .95) : sh(rgb('#b08a52'), (Math.floor(d) % 3 === 0 ? .85 : 1) + (hh(x, y, 14) - .5) * .08); });
    tile('leaves', (x, y) => { const h = hh(x, y, 15); return sh(rgb('#3f8f3a'), h > .7 ? .7 : h < .2 ? 1.25 : 1); });
    tile('leaves2', (x, y) => { const h = hh(x, y, 16); return sh(rgb('#e8a0bc'), h > .7 ? .82 : h < .2 ? 1.12 : 1); });
    tile('glass', (x, y) => (x === 0 || y === 0 || x === 15 || y === 15) ? [205, 234, 245, 255] : (x + y) % 7 === 0 ? [235, 248, 255, 190] : [143, 203, 230, 120]);
    tile('door_lo', (x, y) => { let f = 1 + (hh(x, y, 17) - .5) * .1; if (x === 0 || x === 15) f *= .8; if (y === 15) f *= .85; if (y > 2 && y < 13 && (x === 3 || x === 12)) f *= .85; if (x === 12 && y === 3) return [235, 210, 90]; return sh(rgb('#7a4d2a'), f); });
    tile('door_up', (x, y) => { let f = 1 + (hh(x, y, 18) - .5) * .1; if (x === 0 || x === 15 || y === 0) f *= .8; if (y > 2 && y < 9 && x > 2 && x < 13) return (x + y) % 5 === 0 ? [200, 225, 235, 200] : [143, 203, 230, 190]; return sh(rgb('#7a4d2a'), f); });
    tile('path', (x, y) => sh(rgb('#b99b62'), .88 + hh(x, y, 19) * .22 - (hh(x >> 1, y >> 1, 20) > .8 ? .1 : 0)));
    tile('lamp', (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return sh(rgb('#ffd45a'), 1.08 - d * .02 + (hh(x, y, 21) - .5) * .12); });
    tile('hay', (x, y) => sh(rgb('#d9b73c'), (y % 3 === 0 ? .85 : 1) + (hh(x, y, 22) - .5) * .12));
    tile('sandstone', (x, y) => sh(rgb('#d8c48a'), (y % 5 === 4 ? .86 : 1) + (hh(x, y, 23) - .5) * .08));
    tile('gold', (x, y) => sh(rgb('#f2c53d'), (x === 0 || y === 0 ? .86 : 1) * (.96 + hh(x, y, 24) * .1)));
    tile('iron', (x, y) => sh(rgb('#c4c7cb'), (x === 0 || y === 0 ? .88 : 1) * (.96 + hh(x, y, 25) * .08)));
    ROOFS.forEach((c, i) => {
      tile('roof' + i, (x, y) => { const row = y >> 2, off = (row % 2) * 4; let f = 1 + (hh(x, y, 30 + i) - .5) * .1; if (y % 4 === 3) f *= .72; else if ((x + off) % 8 === 0) f *= .86; return sh(rgb(c), f); });
      tile('wool' + i, NZ(c, .07, 40 + i));
    });
    tile('snow', (x, y) => { const h = hh(x, y, 70); return h > .93 ? [255, 255, 255] : sh(rgb('#eef4fb'), .94 + h * .08 + (hh(x >> 1, y >> 1, 71) > .75 ? -.04 : 0)); });
    tile('grass_snow_side', (x, y) => { const t = 5 + (hh(x, 0, 72) > .5 ? 1 : 0) + (hh(x, 1, 73) > .8 ? 1 : 0); return y < t ? tilePx('snow', x, y) : NZ('#8b5a3a', .3, 1)(x, y); });
    tile('woolw', NZ('#f4f4f2', .05, 50)); tile('woolk', NZ('#2d2f36', .1, 51));
    ['grass_top', 'grass_side', 'dirt', 'stone', 'sand', 'cobble', 'brick', 'plaster', 'quartz', 'planks'].forEach(n => def(n, n === 'grass_side' ? 'grass_top' : n, n === 'grass_top' ? 'grass_side' : n, n === 'grass_top' ? 'dirt' : n));
    BID.grass = BID.grass_top; delete BID.grass_top; delete BID.grass_side;
    def('log', 'log_top', 'log_side', 'log_top'); def('leaves', 'leaves'); def('leaves2', 'leaves2');
    def('glass', 'glass', 'glass', 'glass', { tr: 1 }); def('door_lo', 'door_lo'); def('door_up', 'door_up');
    def('path', 'path', 'path', 'dirt'); def('lamp', 'lamp', 'lamp', 'lamp', { emit: 1 }); def('hay', 'hay'); def('sandstone', 'sandstone'); def('gold', 'gold'); def('iron', 'iron');
    for (let i = 0; i < 6; i++) { def('roof' + i, 'roof' + i); def('wool' + i, 'wool' + i); }
    def('woolw', 'woolw'); def('woolk', 'woolk');
    BID.fence = BID.planks;
  }
  const woolOf = hex => { const n = 'wx' + hex; if (!BID[n]) { tile(n, NZ(hex, .07, 60 + tcount)); def(n, n); } return BID[n]; };

  /* ---------- 方格世界與網格合併 ---------- */
  function Grid() { this.m = new Map(); }
  Grid.prototype.k = (x, y, z) => (x + 256) | ((z + 256) << 9) | ((y + 64) << 18);
  Grid.prototype.set = function (x, y, z, id) { this.m.set(this.k(Math.floor(x), Math.floor(y), Math.floor(z)), id); };
  Grid.prototype.get = function (x, y, z) { return this.m.get(this.k(x, y, z)) || 0; };
  Grid.prototype.solid = function (x, y, z) { const id = this.get(x, y, z); return id && !BL[id].tr; };
  const FD = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
  const FV = [[[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]];
  const FS = [1, .58, .86, .72, .93, .78];
  /* 積雪：只改「畫出來的」方塊（碰撞、樹位置仍用原資料）；上方是空氣的方塊頂面換成雪 */
  const SNV = {};
  function snowCopy(G) {
    const C = new Grid(); build();
    const snowable = id => { const b = BL[id]; return b && !b.tr && !b.emit && !/^(door|wool[wk]$)/.test(b.n) && b.n !== 'quartz'; };
    G.m.forEach((id, k) => {
      let o = id;
      if (snowable(id)) {
        const x = (k & 511) - 256, z = ((k >> 9) & 511) - 256, y = (k >> 18) - 64, up = G.get(x, y + 1, z);
        if (!up && !(/^leaves/.test(BL[id].n) && hh(x, z, 77) > .82)) { o = SNV[id] || (SNV[id] = (() => { const b = Object.assign({}, BL[id], { n: BL[id].n + '_sn', t: TILES.snow }); if (BL[id].n === 'grass_top' || id === BID.grass) b.s = TILES.grass_snow_side; BL.push(b); return BL.length - 1; })()); }
      }
      C.m.set(k, o);
    });
    return C;
  }
  function meshOf(g, shadows) {
    const A = { p: [], u: [], c: [], i: [] }, Gl = { p: [], u: [], c: [], i: [] }, E = { p: [], u: [], c: [], i: [] };
    const W = TS * AC, e = .0004;
    g.m.forEach((id, k) => {
      const bl = BL[id], x = (k & 511) - 256, z = ((k >> 9) & 511) - 256, y = (k >> 18) - 64, out = bl.emit ? E : bl.tr ? Gl : A;
      for (let f = 0; f < 6; f++) {
        const d = FD[f], n = g.get(x + d[0], y + d[1], z + d[2]); if (n && !(BL[n].tr && n !== id)) continue;
        const ti = f === 0 ? bl.t : f === 1 ? bl.b : bl.s, ox = (ti % AC) * TS, oy = Math.floor(ti / AC) * TS;
        const u0 = (ox + e * W) / W, u1 = (ox + TS - e * W) / W, vT = 1 - (oy + e * W) / W, vB = 1 - (oy + TS - e * W) / W, base = out.p.length / 3, fs = FS[f];
        FV[f].forEach((v, q) => { out.p.push(x + v[0], y + v[1], z + v[2]); out.u.push(q === 0 || q === 3 ? u0 : u1, q < 2 ? vB : vT); out.c.push(fs, fs, fs); });
        out.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    });
    const grp = new T.Group(), mk = (o, mat, cast) => { if (!o.p.length) return; const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(o.u, 2)); geo.setAttribute('color', new T.Float32BufferAttribute(o.c, 3)); geo.setIndex(o.i.length > 65000 ? new T.Uint32BufferAttribute(o.i, 1) : new T.Uint16BufferAttribute(o.i, 1)); geo.computeVertexNormals(); geo.computeBoundingSphere(); const m = new T.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; grp.add(m); return m; };
    mk(A, new T.MeshLambertMaterial({ map: atlas(), vertexColors: true }), !!shadows);
    const gm = mk(Gl, new T.MeshLambertMaterial({ map: atlas(), vertexColors: true, transparent: true, depthWrite: false }), false); if (gm) gm.renderOrder = 2;
    mk(E, new T.MeshBasicMaterial({ map: atlas(), vertexColors: true }), false);
    return grp;
  }

  /* ---------- 結構與放置 ---------- */
  function St() { this.b = []; }
  St.prototype.s = function (x, y, z, n) { this.b.push([x, y, z, typeof n === 'number' ? n : BID[n]]); return this; };
  St.prototype.box = function (x0, y0, z0, x1, y1, z1, n, hollow) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { if (hollow && x > x0 && x < x1 && z > z0 && z < z1 && y > y0 && y < y1) continue; this.s(x, y, z, n); } return this; };
  St.prototype.ring = function (hw, hd, y, n) { for (let x = -hw; x <= hw; x++) for (let z = -hd; z <= hd; z++) if (Math.abs(x) === hw || Math.abs(z) === hd) this.s(x, y, z, n); return this; };
  function place(G, st, cx, cz, F) {
    const R = [F[1], -F[0]];
    st.b.forEach(q => { G.set(cx + q[0] * R[0] + q[2] * F[0], q[1], cz + q[0] * R[1] + q[2] * F[1], q[3]); });
  }
  const cardinal = (dx, dz) => Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz) || 1];
  const hasOcc = (occ, x, z, hw, hd) => { for (let i = -hw; i <= hw; i++) for (let j = -hd; j <= hd; j++) if (occ.has((x + i) + ',' + (z + j))) return true; return false; };
  const markOcc = (occ, x, z, hw, hd, m) => { for (let i = -hw - m; i <= hw + m; i++) for (let j = -hd - m; j <= hd + m; j++) occ.add((x + i) + ',' + (z + j)); };

  /* 建築 */
  function doorFront(s, z) { s.s(0, 0, z, 'door_lo'); s.s(0, 1, z, 'door_up'); }
  function cottage(h, wall, ri) {
    const s = new St(); for (let y = 0; y < h; y++) s.ring(2, 2, y, (y < h) ? wall : wall);
    for (let y = 0; y < h; y++) [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(c => s.s(c[0], y, c[1], 'log'));
    doorFront(s, 2); [[-1, 1, 2], [1, 1, 2], [2, 1, 0], [-2, 1, 0], [0, 1, -2]].forEach(w => s.s(w[0], w[1], w[2], 'glass'));
    for (let i = 0; i < 3; i++) s.box(-2 + i, h + i, -3, 2 - i, h + i, 3, 'roof' + ri);
    s.s(0, h + 3, 0, 'fence'); s.s(0, h + 4, 0, 'fence'); return { s, top: h + 3, pole: h + 5, hw: 3, hd: 3 };
  }
  function tower3(h, wall, ri) {
    const s = new St(); for (let y = 0; y < h + 2; y++) s.ring(1, 1, y, wall); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(c => { for (let y = 0; y < h + 2; y++) s.s(c[0], y, c[1], 'log'); });
    doorFront(s, 1); s.s(0, 3, 1, 'glass'); s.s(0, 3, -1, 'glass'); s.s(1, 3, 0, 'glass'); s.s(-1, 3, 0, 'glass');
    for (let i = 0; i < 3; i++) s.box(-2 + i, h + 2 + i, -2 + i, 2 - i, h + 2 + i, 2 - i, 'roof' + ri);
    s.s(0, h + 5, 0, 'fence'); s.s(0, h + 6, 0, 'fence'); return { s, top: h + 5, pole: h + 7, hw: 2, hd: 2 };
  }
  function dome(h, wall, ri) {
    const s = new St(); const ok = (x, z, r2) => x * x + z * z <= r2;
    for (let y = 0; y < 3; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (ok(x, z, 5.6) && !ok(x, z, 2.2)) s.s(x, y, z, wall);
    doorFront(s, 2); s.s(-2, 1, 0, 'glass'); s.s(2, 1, 0, 'glass'); s.s(0, 1, -2, 'glass');
    [[3, 5.6], [4, 2.8], [5, 1]].forEach(l => { for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (ok(x, z, l[1])) s.s(x, l[0], z, 'wool' + ri); });
    s.s(0, 6, 0, 'fence'); s.s(0, 7, 0, 'fence'); return { s, top: 6, pole: 8, hw: 3, hd: 3 };
  }
  function pavilion(h, wall, ri) {
    const s = new St(); [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(c => { for (let y = 0; y < h; y++) s.s(c[0], y, c[1], 'log'); });
    s.box(-3, h, -3, 3, h, 3, 'roof' + ri); s.box(-2, h + 1, -2, 2, h + 1, 2, 'roof' + ri); s.box(-1, h + 2, -1, 1, h + 2, 1, 'roof' + ri); s.s(0, h + 3, 0, 'roof' + ri);
    s.box(-1, 0, -1, 1, 0, -1, 'planks'); s.s(0, 0, 0, 'hay'); s.s(0, h + 4, 0, 'fence'); s.s(0, h + 5, 0, 'fence'); return { s, top: h + 4, pole: h + 6, hw: 3, hd: 3 };
  }
  function shop(h, wall, ri) {
    const s = new St(); for (let y = 0; y < h - 1; y++) s.ring(2, 2, y, wall);
    s.box(-2, h - 1, -2, 2, h - 1, 2, 'roof' + ri); s.ring(2, 2, h, 'roof' + ri);
    doorFront(s, 2); s.s(-1, 1, 2, 'glass'); s.s(1, 1, 2, 'glass'); s.s(2, 1, 0, 'glass'); s.s(-2, 1, 0, 'glass');
    for (let x = -2; x <= 2; x++) s.s(x, 2, 3, x % 2 ? 'woolw' : 'roof' + ri);
    s.s(0, h, 0, 'fence'); s.s(0, h + 1, 0, 'fence'); return { s, top: h + 1, pole: h + 3, hw: 3, hd: 3 };
  }
  function towerBig(nf, cols) {
    const s = new St(), hw = f => (f < 3 ? 2 : 1);
    for (let f = 0; f < nf; f++) {
      const w = hw(f); for (let y = f * 3; y < f * 3 + 3; y++) s.ring(w, w, y, y === f * 3 + 2 ? 'wool' + cols[f % cols.length] : 'brick');
      s.s(0, f * 3 + 1, w, 'glass'); s.s(0, f * 3 + 1, -w, 'glass'); s.s(w, f * 3 + 1, 0, 'glass'); s.s(-w, f * 3 + 1, 0, 'glass');
    }
    doorFront(s, 2); const top = nf * 3, w = hw(nf - 1);
    for (let i = 0; i <= w + 1; i++) s.box(-(w + 1 - i), top + i, -(w + 1 - i), w + 1 - i, top + i, w + 1 - i, 'gold');
    s.s(0, top + w + 2, 0, 'lamp'); return { s, top: top + w + 3, pole: top + w + 3, hw: 3, hd: 3 };
  }
  function labHut() {
    const s = new St(), ok = (x, z, r) => x * x + z * z <= r;
    for (let y = 0; y < 2; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (ok(x, z, 5.6) && !ok(x, z, 1.2)) s.s(x, y, z, 'quartz');
    doorFront(s, 2);
    [[2, 5.6], [3, 2.8], [4, 1]].forEach(l => { for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (ok(x, z, l[1])) s.s(x, l[0], z, 'glass'); });
    s.s(0, 0, 0, 'lamp'); s.s(1, 0, -1, 'iron'); s.s(1, 1, -1, 'iron'); return { s, top: 5, pole: 5, hw: 3, hd: 3 };
  }
  const STYLES = [tower3, dome, cottage, pavilion, shop];
  const WALLN = ['plaster', 'planks', 'brick', 'cobble', 'plaster', 'sand'];

  function tree(G, x, z, r, pink) {
    const th = 3 + (r() > .5 ? 1 : 0);
    for (let y = 0; y < th; y++) G.set(x, y, z, BID.log);
    const lv = pink ? BID.leaves2 : BID.leaves;
    for (let y = th - 1; y <= th; y++) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { if (Math.abs(i) === 2 && Math.abs(j) === 2) continue; if (i === 0 && j === 0 && y < th) continue; G.set(x + i, y, z + j, lv); }
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) G.set(x + i, th + 1, z + j, lv);
    G.set(x, th + 2, z, lv); G.set(x + 1, th + 2, z, lv); G.set(x - 1, th + 2, z, lv); G.set(x, th + 2, z + 1, lv); G.set(x, th + 2, z - 1, lv);
    return th + 3;
  }
  const inHex = (dx, dz, R) => Math.abs(dx) <= R * .866 + .01 && Math.abs(dz) + Math.abs(dx) / 1.732 <= R + .01;

  /* ---------- 水面、太陽、雲 ---------- */
  function waterTex() {
    const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'), id = g.createImageData(16, 16);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = hh(x, y, 77), o = (y * 16 + x) * 4, base = [52, 112, 214], f = .9 + v * .25 + (((x + y * 2) % 11 === 0) ? .12 : 0); id.data[o] = Math.min(255, base[0] * f); id.data[o + 1] = Math.min(255, base[1] * f); id.data[o + 2] = Math.min(255, base[2] * f); id.data[o + 3] = 255; }
    g.putImageData(id, 0, 0); const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(900, 900); return t;
  }

  /* =========================================================
     季節與天氣（參考自然科學島：晴、多雲、細雨、起霧、雷陣雨、強風、下雪）
     ========================================================= */
  const WXLIST = { spring: ['sunny', 'cloudy', 'drizzle', 'fog'], summer: ['sunny', 'cloudy', 'storm'], autumn: ['sunny', 'cloudy', 'wind'], winter: ['sunny', 'cloudy', 'drizzle', 'fog', 'snow'] };
  const WXW = { spring: [4, 3, 2, 1], summer: [4, 2, 3], autumn: [5, 2, 3], winter: [3, 3, 2, 2, 1] };
  const WXN = { sunny: '晴', cloudy: '多雲', drizzle: '細雨', fog: '起霧', storm: '雷陣雨', wind: '強風', snow: '下雪' };
  const SNAME = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };
  const WXV = { sunny: { h: 1, s: 1, c: '#bfe3ee', a: 0, f: [170, 460] }, cloudy: { h: .92, s: .7, c: '#a9b4bc', a: .45, f: [140, 420] }, drizzle: { h: .85, s: .5, c: '#8e9ba6', a: .6, f: [110, 340] }, fog: { h: .95, s: .5, c: '#d0d7db', a: .75, f: [70, 250] }, storm: { h: .62, s: .3, c: '#566170', a: .75, f: [100, 320] }, wind: { h: 1, s: .95, c: '#b8d6df', a: .1, f: [170, 460] }, snow: { h: .98, s: .6, c: '#dde3e8', a: .6, f: [100, 330] } };
  const WX = { ver: 0, pick: 'auto', season: '', weather: '' };
  try { WX.pick = MS.getItem('mathIsles.season') || 'auto'; } catch (e) { }
  const xmasWin = () => { try { const f = MS.getItem('mathIsles.xmas'); if (f === '0') return false; if (f === '1') return true; } catch (e) { } const d = new Date(), m = d.getMonth(), dd = d.getDate(); return (m === 11 && dd >= 19) || (m === 0 && dd <= 10); };   // 聖誕歌與大雪積雪期間 12/19–1/10
  if (xmasWin()) WXV.snow = { h: .96, s: .5, c: '#dfe6ee', a: .7, f: [70, 260] };
  const autoSeason = () => { const m = new Date().getMonth() + 1; return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter'; };
  const rollWx = () => { if (xmasWin() && WX.season === 'winter' && Math.random() < .8) return 'snow'; const L = WXLIST[WX.season], w = WXW[WX.season]; let n = Math.random() * w.reduce((a, b) => a + b), i = 0; while (i < w.length - 1 && n > w[i]) { n -= w[i]; i++; } return L[i]; };
  WX.season = WX.pick === 'auto' ? autoSeason() : WX.pick; WX.weather = rollWx();
  let _glow; const glowTexture = () => { if (_glow) return _glow; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,225,150,.6)'); g.addColorStop(1, 'rgba(255,200,110,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return _glow = new T.CanvasTexture(c); };
  let _dot; const dotTexture = () => { if (_dot) return _dot; const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 2, 16, 16, 15); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.6, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(16, 16, 15, 0, 7); x.fill(); return _dot = new T.CanvasTexture(c); };

  /* ---------- 船 ---------- */
  /* 探險帆船：原創設計。船身深木色、金色船緣，兩根桅杆掛奶白帆（帆面一條島色橫帶加金色徽記），船首海豚像，船尾小艙，甲板上三位小船員 */
  function makeBoat(hex) {
    const G = new Grid(), st = woolOf(hex), cap = woolOf('#2f8fb5'), red = woolOf('#d9653b'), grn = woolOf('#3e9b6c');
    const B = (x, y, z, id) => G.set(x, y, z, id);
    for (let x = -3; x <= 3; x++) for (let z = -1; z <= 1; z++) B(x, 0, z, BID.log);
    for (let x = -4; x <= 4; x++) for (let z = -2; z <= 2; z++) { if (Math.abs(x) === 4 && Math.abs(z) === 2) continue; B(x, 1, z, BID.planks); }
    B(5, 1, 0, BID.log);
    for (let x = -4; x <= 4; x++) for (const z of [-2, 2]) { if (Math.abs(x) === 4) continue; B(x, 2, z, BID.log); if (x % 2 === 0) B(x, 3, z, BID.gold); }
    B(4, 2, -1, BID.log); B(4, 2, 1, BID.log); B(-4, 2, -1, BID.log); B(-4, 2, 1, BID.log);
    for (let y = 2; y <= 10; y++) B(-1, y, 0, BID.fence);
    for (let y = 2; y <= 7; y++) B(2, y, 0, BID.fence);
    for (let y = 4; y <= 8; y++) for (let z = -2; z <= 2; z++) B(0, y, z, BID.woolw);
    for (let z = -2; z <= 2; z++) B(0, 6, z, st); B(0, 6, 0, BID.gold);
    for (let z = -2; z <= 2; z++) B(0, 9, z, BID.planks);
    for (let y = 3; y <= 6; y++) for (let z = -1; z <= 1; z++) B(3, y, z, BID.woolw);
    for (let z = -1; z <= 1; z++) B(3, 5, z, st); for (let z = -1; z <= 1; z++) B(3, 7, z, BID.planks);
    B(-2, 10, 0, st); B(-3, 10, 0, st); B(-4, 10, 0, st); B(-3, 11, 0, st); B(-1, 11, 0, BID.gold);
    for (let z = -1; z <= 1; z++) for (let y = 2; y <= 3; y++) { B(-3, y, z, BID.plaster); }
    B(-3, 3, 0, BID.glass); B(-3, 2, 0, BID.door_lo); for (let z = -1; z <= 1; z++) B(-3, 4, z, BID.roof0); B(-4, 4, 0, BID.roof0);
    B(5, 2, 0, BID.quartz); B(5, 3, 0, BID.quartz); B(6, 4, 0, BID.quartz); B(7, 4, 0, BID.quartz); B(6, 3, 0, BID.quartz); B(6, 5, 0, BID.stone);
    [[1, 1, cap], [-2, -1, red], [2, -1, grn]].forEach(([x, z, c]) => { B(x, 2, z, c); B(x, 3, z, BID.sand); });
    const g = new T.Group(), m = meshOf(G, true); m.position.set(-.5, -.5, -.5); g.add(m); g.scale.setScalar(.85); return g;
  }
  /* ---------- 聲音：程式合成的背景音樂與雨聲（不需要音檔） ---------- */
  const AU = { ctx: null, want: false, last: 0, w: 'sunny', step: 0, next: 0 };
  try { AU.want = MS.getItem('mathIsles.sound') === '1'; } catch (e) { }
  AU.init = function () {
    if (AU.ctx) { try { AU.ctx.resume(); } catch (e) { } return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const x = AU.ctx = new C(); AU.master = x.createGain(); AU.master.gain.value = .9; AU.master.connect(x.destination);
    AU.mg = x.createGain(); AU.mg.gain.value = 0; AU.mg.connect(AU.master);
    const len = x.sampleRate * 2, buf = x.createBuffer(1, len, x.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; AU.noise = buf;
    const src = x.createBufferSource(); src.buffer = buf; src.loop = true; const lp = x.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; const hp = x.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 400; AU.rg = x.createGain(); AU.rg.gain.value = 0; src.connect(lp); lp.connect(hp); hp.connect(AU.rg); AU.rg.connect(AU.master); src.start();
    AU.next = x.currentTime + .2; AU.timer = setInterval(AU.sched, 150);
  };
  /* 音樂：殘響 + 和弦鋪底 + 琶音 + 固定旋律（C–Am–F–G 循環），全部即時合成，不用音檔 */
  AU.rev = function () {
    if (AU.conv) return AU.conv; const x = AU.ctx, len = Math.floor(x.sampleRate * 2.4), b = x.createBuffer(2, len, x.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    const cv = x.createConvolver(); cv.buffer = b; const wet = x.createGain(); wet.gain.value = .55; cv.connect(wet); wet.connect(AU.mg); AU.conv = cv; return cv;
  };
  AU.note = function (f, t, dur, vol, type, o2) {
    const x = AU.ctx; o2 = o2 || {}; const o = x.createOscillator(), g = x.createGain(); o.type = type || 'triangle'; o.frequency.value = f; if (o2.det) o.detune.value = o2.det;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (o2.atk || .015)); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    let out = g; if (x.createStereoPanner) { const pn = x.createStereoPanner(); pn.pan.value = o2.pan || 0; g.connect(pn); out = pn; }
    o.connect(g); out.connect(AU.mg); if (o2.rev !== 0) { const sd = x.createGain(); sd.gain.value = o2.rev || .45; out.connect(sd); sd.connect(AU.rev()); }
    o.start(t); o.stop(t + dur + .05);
  };
  AU.pluck = function (f, t, vol, bright, pan) { AU.note(f, t, 1.3, vol, 'triangle', { atk: .006, pan }); AU.note(f * 2, t, .5, vol * (bright ? .5 : .25), 'sine', { atk: .004, pan, rev: .3 }); };
  AU.bell = function (f, t, vol, pan) { AU.note(f, t, 2.6, vol, 'sine', { atk: .004, pan }); AU.note(f * 2.76, t, 1.2, vol * .35, 'sine', { atk: .004, pan }); AU.note(f * 5.4, t, .5, vol * .12, 'sine', { atk: .004, pan }); };
  AU.CH = [[0, [0, 4, 7]], [-3, [0, 3, 7]], [-7, [0, 4, 7]], [-5, [0, 4, 7]]];
  AU.MEL = [
    [[16, null, 19, null, 21, 19, null, 16], [21, null, 19, null, 16, null, 12, null], [17, null, 21, null, 24, 21, null, 17], [26, null, 23, null, 19, null, null, null]],
    [[19, null, 16, null, 19, 21, null, 24], [24, null, 21, null, 19, null, 16, null], [21, null, 17, null, 21, 24, null, 26], [23, null, 26, null, 28, null, 26, null]],
    [[16, null, 16, 19, 21, null, 19, null], [19, null, 16, null, 12, 16, null, null], [17, null, 21, null, 17, null, 21, 24], [26, null, 23, 19, null, null, null, null]]
  ];
  /* 聖誕歌（12/19–1/10 自動播放）：只用公眾領域的旋律，程式合成，鈴鐺音色；[半音(相對 C4, null=休止), 長度(八分音符)] */
  AU.XS = [
    { n: 'Jingle Bells', bl: 8, ch: [0, 0, 0, 0, 5, 0, 7, 7, 0], m: [[[4, 2], [4, 2], [4, 4]], [[4, 2], [4, 2], [4, 4]], [[4, 2], [7, 2], [0, 3], [2, 1]], [[4, 8]], [[5, 2], [5, 2], [5, 3], [5, 1]], [[5, 2], [4, 2], [4, 2], [4, 1], [4, 1]], [[4, 2], [2, 2], [2, 2], [4, 2]], [[2, 4], [7, 4]], [[0, 8]]] },
    { n: 'We Wish You a Merry Christmas', bl: 6, ch: [0, 0, 5, 7, 0, 0, 5, 7, 0], m: [[[null, 4], [-5, 2]], [[0, 2], [0, 1], [2, 1], [0, 1], [-1, 1]], [[-3, 2], [-3, 2], [-3, 2]], [[2, 2], [2, 1], [4, 1], [2, 1], [0, 1]], [[-1, 2], [-5, 2], [-5, 2]], [[4, 2], [4, 1], [5, 1], [4, 1], [2, 1]], [[0, 2], [-3, 2], [-5, 1], [-5, 1]], [[-3, 2], [2, 2], [-1, 2]], [[0, 6]]] },
    { n: 'Deck the Halls', bl: 8, ch: [0, 0, 7, 0, 0, 0, 7, 0, 7, 0, 0, 7, 0, 0, 5, 0], m: [[[7,3],[5,1],[4,2],[2,2]],[[0,2],[2,2],[4,2],[0,2]],[[2,1],[4,1],[5,1],[2,1],[4,3],[2,1]],[[0,2],[-1,2],[0,4]],[[7,3],[5,1],[4,2],[2,2]],[[0,2],[2,2],[4,2],[0,2]],[[2,1],[4,1],[5,1],[2,1],[4,3],[2,1]],[[0,2],[-1,2],[0,4]],[[2,3],[4,1],[5,2],[2,2]],[[4,3],[5,1],[7,2],[2,2]],[[4,1],[5,1],[7,2],[9,1],[11,1],[12,2]],[[11,2],[9,2],[7,4]],[[7,3],[5,1],[4,2],[2,2]],[[0,2],[2,2],[4,2],[0,2]],[[9,1],[9,1],[9,1],[9,1],[7,3],[5,1]],[[4,2],[2,2],[0,4]]] },
    { n: 'Silent Night', bl: 6, ch: [0, 0, 0, 0, 7, 7, 0, 0, 5, 5, 0, 0, 5, 5, 0, 0, 7, 7, 0, 0, 0, 7, 0, 0], m: [[[7,3],[9,1],[7,2]],[[4,6]],[[7,3],[9,1],[7,2]],[[4,6]],[[14,4],[14,2]],[[11,6]],[[12,4],[12,2]],[[7,6]],[[9,4],[9,2]],[[12,3],[11,1],[9,2]],[[7,3],[9,1],[7,2]],[[4,6]],[[9,4],[9,2]],[[12,3],[11,1],[9,2]],[[7,3],[9,1],[7,2]],[[4,6]],[[14,4],[14,2]],[[17,3],[14,1],[11,2]],[[12,6]],[[16,6]],[[12,2],[7,2],[4,2]],[[7,3],[5,1],[2,2]],[[0,6]],[[0,6]]] },
    { n: 'Joy to the World', bl: 16, dt: .15, pk: 4, ch: [0, 0, 7, 0, 0, 0, 7, 5, 7, 0], m: [[[12,4],[11,3],[9,1],[7,6],[5,2]],[[4,4],[2,4],[0,6],[7,2]],[[9,6],[9,2],[11,6],[11,2]],[[12,6],[12,2],[12,2],[11,2],[9,2],[7,2]],[[7,3],[5,1],[4,2],[12,2],[12,2],[11,2],[9,2],[7,2]],[[7,3],[5,1],[4,2],[4,2],[4,2],[4,2],[4,2],[4,1],[5,1]],[[7,6],[5,1],[4,1],[2,2],[2,2],[2,2],[2,1],[4,1]],[[5,6],[4,1],[2,1],[0,2],[12,4],[9,2]],[[7,3],[5,1],[4,2],[5,2],[4,4],[2,4]],[[0,8]]] }
  ];
  /* 聖誕歌只播到 1/6（雪景與積雪仍到 1/10） */
  AU.xmasSeason = () => { try { const f = MS.getItem('mathIsles.xmas'); if (f === '0') return false; if (f === '1') return true; } catch (e) { } const d = new Date(), m = d.getMonth(), dd = d.getDate(); return (m === 11 && dd >= 19) || (m === 0 && dd <= 6); };
  AU.xmasOn = function () { let off = false; try { off = MS.getItem('mathIsles.xmasSong') === '0'; } catch (e) { } return !off && AU.xmasSeason(); };
  AU.xi = 0; AU.xst = 0;
  AU.xplay = function (t) {
    const S = AU.XS[AU.xi % AU.XS.length], hz = m => 261.63 * Math.pow(2, m / 12);
    if (!S.ev) { S.ev = {}; S.len = 0; S.m.forEach(bar => bar.forEach(n => { S.ev[S.len] = n; S.len += n[1]; })); }
    const st = AU.xst, bar = Math.floor(st / S.bl), pos = st % S.bl, root = S.ch[Math.min(bar, S.ch.length - 1)], ev = S.ev[st];
    if (pos === 0) { AU.note(hz(root - 24), t, .9, .13, 'sine', { atk: .02, rev: .1 }); [0, 4, 7].forEach((q, k) => AU.note(hz(root + q - 12), t, S.bl * (S.dt || .3), .03, 'sine', { atk: .25, pan: (k - 1) * .3 })); }
    else if (pos % (S.pk || 2) === 0) AU.pluck(hz(root + [0, 4, 7][(pos / (S.pk || 2)) % 3]), t, .04, true, (pos % 4 - 1) * .25);
    if (ev && ev[0] != null) { AU.bell(hz(ev[0] + 12), t, .13, .15); AU.note(hz(ev[0] + 12), t, Math.min(1.6, ev[1] * (S.dt || .3) + .5), .05, 'triangle', { atk: .01, pan: .15 }); }
    if (pos === 0 && (bar % 2 === 0)) { for (let k = 0; k < 3; k++) AU.note(5200 + k * 700, t + k * .05, .12, .012, 'sine', { atk: .002, rev: .2 }); }   // 雪橇鈴
    if (++AU.xst >= S.len) { AU.xst = 0; AU.xi = (AU.xi + 1) % AU.XS.length; }
    return S.dt || .3;
  };
  AU.sched = function () {
    const x = AU.ctx; if (!x) return; const alive = AU.want && performance.now() - AU.last < 3500 && !document.hidden;
    AU.mg.gain.setTargetAtTime(alive ? .85 : 0, x.currentTime, .4);
    AU.rg.gain.setTargetAtTime(alive ? ({ storm: .32, drizzle: .12, wind: .05 }[AU.w] || 0) : 0, x.currentTime, .8);
    if (!alive) { AU.next = Math.max(AU.next, x.currentTime + .1); return; }
    const BEAT = .46, hz = m => 261.63 * Math.pow(2, m / 12), winter = AU.season === 'winter', rainy = AU.w === 'drizzle' || AU.w === 'storm', ARP = [0, 1, 2, 3, 2, 1, 2, 1];
    const xm = AU.xmasOn();
    while (AU.next < x.currentTime + .5) {
      if (xm) { AU.next += AU.xplay(AU.next); continue; }
      const st = AU.step++, pos = st % 8, bar = Math.floor(st / 8), ch = AU.CH[bar % 4], root = ch[0], tones = ch[1], t = AU.next, ph = Math.floor(bar / 4);
      if (pos === 0) {
        tones.forEach((q, k) => { [-6, 6].forEach(dt => AU.note(hz(root + q - 12), t, BEAT * 8.2, .045, 'sine', { atk: 1.1, det: dt, pan: (k - 1) * .35 })); });
        AU.note(hz(root - 24), t, BEAT * 4, .16, 'sine', { atk: .02, rev: .1 }); AU.note(hz(root - 17), t + BEAT * 4, BEAT * 3.6, .1, 'sine', { atk: .02, rev: .1 });
      }
      const at = tones.concat(tones.map(q => q + 12)), ai = ARP[pos]; if (!(pos % 2) || !rainy) AU.pluck(hz(root + at[ai] + 12), t, .06, !winter, (pos % 4 - 1.5) * .25);
      const melOn = ph % 4 !== 3 && !(AU.w === 'storm'), m = AU.MEL[ph % 3][bar % 4][pos];
      if (melOn && m != null) { const f = hz(m + root * 0 + (rainy ? -12 : 0)); if (winter) AU.bell(f, t, .12, .2); else { AU.note(f, t, 1.4, .1, 'sine', { atk: .03, pan: .2 }); AU.note(f * 2, t, .6, .018, 'sine', { atk: .03, pan: .2, rev: .2 }); } }
      AU.next += BEAT;
    }
  };
  /* 腳步聲：依腳下材質合成（草地沙沙、泥土悶悶、沙地細沙、石頭喀喀、木頭叩叩、水面啪沙） */
  AU.FOOT = { snow: [2300, 'bandpass', .12, .13, 0], snow2: [4600, 'highpass', .06, .06, 0], grass: [1500, 'lowpass', .06, .10, 0], dirt: [650, 'lowpass', .08, .16, 95], sand: [3200, 'bandpass', .10, .08, 0], stone: [2600, 'highpass', .04, .13, 210], wood: [900, 'bandpass', .06, .13, 150], water: [1400, 'bandpass', .16, .11, 0] };
  AU.foot = function (kind, vol, dly) {
    const x = AU.ctx; if (!x || !AU.want || !AU.noise) return; const P = AU.FOOT[kind] || AU.FOOT.grass, t = x.currentTime + (dly || 0), v = vol || 1;
    if (kind === 'snow' && !dly) AU.foot('snow2', v, .045);   // 踩雪：咯吱兩粒
    const s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(); s.buffer = AU.noise; f.type = P[1]; f.frequency.value = P[0] * (.88 + Math.random() * .24); f.Q.value = P[1] === 'bandpass' ? 1.1 : .7;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(P[3] * v, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + P[2] + .05); s.connect(f); f.connect(g); g.connect(AU.master); s.start(t, Math.random() * 1.5); s.stop(t + P[2] + .12);
    if (P[4]) { const o = x.createOscillator(), og = x.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(P[4] * (.92 + Math.random() * .16), t); o.frequency.exponentialRampToValueAtTime(P[4] * .55, t + .08); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(.12 * v, t + .005); og.gain.exponentialRampToValueAtTime(.0008, t + .1); o.connect(og); og.connect(AU.master); o.start(t); o.stop(t + .12); }
  };
  AU.thunder = function (delay) {
    const x = AU.ctx; if (!x || !AU.want) return; const t = x.currentTime + delay, s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(); s.buffer = AU.noise; f.type = 'lowpass'; f.frequency.value = 160; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.7, t + .05); g.gain.exponentialRampToValueAtTime(.001, t + 2.4); s.connect(f); f.connect(g); g.connect(AU.master); s.start(t); s.stop(t + 2.6);
  };
  document.addEventListener('pointerdown', () => { if (AU.want) AU.init(); }, { passive: true });
  function attachWeather(B) {
    const tmp = new T.Color(), tmp2 = new T.Color(); let P0 = null, flash = 0, nextBolt = 3, lastT = 0, flKind = '';
    const prev = B.onTod;
    B.onTod = P => {
      if (prev) prev(P); P0 = P; const v = WXV[WX.weather], dark = B.tod === 'night' ? .5 : B.tod === 'dusk' ? .85 : 1;
      tmp.set(P.haze); tmp2.set(v.c).multiplyScalar(dark); tmp.lerp(tmp2, v.a); B.scene.background.copy(tmp); B.scene.fog.color.copy(tmp); B.scene.fog.near = v.f[0]; B.scene.fog.far = v.f[1];
      B.hemi.intensity = P.hi * v.h; B.sun.intensity = P.si * v.s; if (B.starsM) { B.starsM.material.opacity = B.tod === 'night' && (WX.weather === 'sunny' || WX.weather === 'wind' || WX.weather === 'cloudy') ? (WX.weather === 'cloudy' ? .5 : .95) : 0; B.starsM.visible = B.starsM.material.opacity > .01; }
      B._lamp = !!P.lamp; if (B.glows) B.glows.forEach(g => { g.material.opacity = P.lamp ? .85 : 0; g.visible = !!P.lamp; });
    };
    /* 星星 */
    { const N = 380, p = new Float32Array(N * 3), r = rng(91); for (let i = 0; i < N; i++) { const a = r() * PI * 2, b = r() * 1.2 + .15, R = 420; p[i * 3] = Math.cos(a) * Math.cos(b) * R; p[i * 3 + 1] = Math.sin(b) * R; p[i * 3 + 2] = Math.sin(a) * Math.cos(b) * R; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); B.starsM = new T.Points(g, new T.PointsMaterial({ color: '#fff6dc', size: 1.8, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false })); B.starsM.frustumCulled = false; B.scene.add(B.starsM); }
    /* 極光：夜裡北方天空的綠紫色光帶 */
    const AUR = new T.Group(), ribbons = []; { const W = 61, Hn = 9;
      for (let q = 0; q < 3; q++) { const geo = new T.PlaneGeometry(320, 70, W - 1, Hn - 1), col = new Float32Array(W * Hn * 3); geo.setAttribute('color', new T.BufferAttribute(col, 3));
        const m = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); m.frustumCulled = false; m.userData = { q, base: geo.attributes.position.array.slice() }; AUR.add(m); ribbons.push(m); }
      AUR.visible = false; B.scene.add(AUR); }
    let aurAmt = 0;
    function auroraTick(t, dt) {
      const want = B.tod === 'night' && (WX.weather === 'sunny' || WX.weather === 'cloudy' || WX.weather === 'wind' || WX.weather === 'snow') ? 1 : 0; aurAmt += (want - aurAmt) * Math.min(1, dt * .8); AUR.visible = aurAmt > .02; if (!AUR.visible) return;
      AUR.position.set(B.camera.position.x, 0, B.camera.position.z);
      ribbons.forEach(m => { const pa = m.geometry.attributes.position, b = m.userData.base, q = m.userData.q, cl = m.geometry.attributes.color.array, W = 61, Hn = 9;
        for (let j = 0; j < Hn; j++) for (let i = 0; i < W; i++) { const k = j * W + i, u = b[k * 3], v = (b[k * 3 + 1] + 35) / 70;
          pa.array[k * 3] = u; pa.array[k * 3 + 1] = 45 + q * 14 + v * 55 + Math.sin(u * .03 + t * .4 + q) * 6; pa.array[k * 3 + 2] = -250 - q * 40 + Math.sin(u * .02 + t * .3 + q * 2) * 30;
          const br = Math.max(0, 1 - Math.abs(v - .3) * 2.2) * (.55 + .45 * Math.sin(u * .045 + t * .7 + q * 1.7)) * aurAmt * .42; cl[k * 3] = (.15 + v * .55) * br; cl[k * 3 + 1] = (1 - v * .6) * br; cl[k * 3 + 2] = (.55 + v * .45) * br; }
        pa.needsUpdate = true; m.geometry.attributes.color.needsUpdate = true; });
    }
    /* 雨與飄落物 */
    const RN = 900, FN = xmasWin() ? 1500 : 650, rpos = new Float32Array(RN * 6), fpos = new Float32Array(FN * 3), fcol = new Float32Array(FN * 3), rs = [], fs = [], r2 = rng(33);
    for (let i = 0; i < RN; i++) rs.push({ u: r2(), v: r2(), w: r2(), s: .8 + r2() * .4 });
    for (let i = 0; i < FN; i++) fs.push({ u: r2(), v: r2(), w: r2(), s: .7 + r2() * .6, ph: r2() * 6 });
    const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(rpos, 3)); const rain = new T.LineSegments(rg, new T.LineBasicMaterial({ color: '#8fb4d6', transparent: true, opacity: .6, fog: false })); rain.frustumCulled = false; rain.visible = false; B.scene.add(rain);
    const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(fpos, 3)); fg.setAttribute('color', new T.BufferAttribute(fcol, 3)); const fmat = new T.PointsMaterial({ size: 1, map: dotTexture(), vertexColors: true, transparent: true, depthWrite: false, alphaTest: .05, fog: false }), fl = new T.Points(fg, fmat); fl.frustumCulled = false; fl.visible = false; B.scene.add(fl);
    const FC = { petal: ['#f6b6c9', '#fbd9df', '#ffffff'], leaf: ['#e0873b', '#d96a2a', '#e8b04a', '#b8742a'], snow: ['#ffffff', '#f0f4f8'] };
    function setKind(k) { if (k === flKind || !FC[k]) return; flKind = k; const cs = FC[k].map(h => new T.Color(h)); for (let i = 0; i < FN; i++) { const c = cs[i % cs.length]; fcol[i * 3] = c.r; fcol[i * 3 + 1] = c.g; fcol[i * 3 + 2] = c.b; } fg.attributes.color.needsUpdate = true; fmat.size = k === 'snow' ? 1.1 : .85; }
    const wind = () => WX.weather === 'wind' ? 2.6 : WX.weather === 'storm' ? 2 : 1;
    /* 介面 */
    const lab = () => SNAME[WX.season] + '・' + WXN[WX.weather];
    const btn = B.tbtn(lab(), () => { panel.hidden = !panel.hidden; if (!panel.hidden) { draw(); B.el.querySelectorAll('.s3-set').forEach(p => { p.hidden = true; }); } }, 's3-wxb s3-more');
    const panel = document.createElement('div'); panel.className = 's3-wx'; panel.hidden = true; B.el.appendChild(panel);
    panel.addEventListener('pointerdown', e => e.stopPropagation());
    function draw() {
      const as = autoSeason(); panel.innerHTML = '<div class="r"><b>季節</b>' + [['auto', '自動（' + SNAME[as] + '）']].concat(['spring', 'summer', 'autumn', 'winter'].map(k => [k, SNAME[k]])).map(([k, t]) => '<button type="button" data-s="' + k + '" class="' + (WX.pick === k ? 'on' : '') + '">' + t + '</button>').join('') + '</div><div class="r"><b>天氣</b>' + WXLIST[WX.season].map(k => '<button type="button" data-w="' + k + '" class="' + (WX.weather === k ? 'on' : '') + '">' + WXN[k] + '</button>').join('') + '<button type="button" data-w="roll">隨機</button></div>';
      panel.querySelectorAll('button').forEach(b => b.onclick = e => {
        e.stopPropagation();
        if (b.dataset.s) { WX.pick = b.dataset.s; try { MS.setItem('mathIsles.season', WX.pick); } catch (er) { } const ns = WX.pick === 'auto' ? autoSeason() : WX.pick; if (ns !== WX.season) { WX.season = ns; WX.weather = rollWx(); } }
        else { WX.weather = b.dataset.w === 'roll' ? rollWx() : b.dataset.w; if (WX.weather === 'storm') nextBolt = 1; }
        WX.ver++; sync(); draw();
      });
    }
    function sync() { B._wxv = WX.ver; btn.textContent = lab(); B.applyTod(); if (B.wxHooks) B.wxHooks.forEach(f => f(WX.weather)); }
    const sbtn = B.tbtn(AU.want ? '音效 開' : '音效 關', () => { AU.want = !AU.want; try { MS.setItem('mathIsles.sound', AU.want ? '1' : '0'); } catch (e) { } if (AU.want) AU.init(); document.querySelectorAll('.s3-sndb').forEach(b => { b.textContent = AU.want ? '音效 開' : '音效 關'; }); }, 's3-sndb s3-more');
    if (AU.xmasSeason()) { const xlab = () => AU.xmasOn() ? '聖誕歌 開' : '聖誕歌 關'; const xb = B.tbtn(xlab(), () => { try { if (AU.xmasOn()) MS.setItem('mathIsles.xmasSong', '0'); else MS.setItem('mathIsles.xmasSong', '1'); } catch (e) { } document.querySelectorAll('.s3-xsb').forEach(b => { b.textContent = xlab(); }); }, 's3-xsb s3-more'); }
    B._wxv = WX.ver;
    document.addEventListener('pointerdown', e => { if (!panel.hidden && !panel.contains(e.target) && e.target !== btn) panel.hidden = true; });
    /* 每影格 */
    B.wxTick = t => {
      const dt = Math.min(.1, Math.max(0, t - lastT)); lastT = t; if (B._wxv !== WX.ver) sync(); AU.last = performance.now(); AU.w = WX.weather; AU.season = WX.season; auroraTick(t, dt);
      const walk = B.mode === 'walk', W = walk ? 46 : clamp(B.rig.d * .9, 46, 160), Hh = W * .55, sc = W / 46, c = walk ? B.camera.position : B.rig.tg, w = WX.weather, wd = wind() * 2.2 * sc;
      B.starsM.position.copy(B.camera.position);
      const rn = w === 'storm' ? RN : w === 'drizzle' ? Math.round(RN * .45) : 0;
      rain.visible = rn > 0; if (rn) { const L = (w === 'storm' ? .9 : .6) * sc; for (let i = 0; i < rn; i++) { const q = rs[i]; q.v -= dt * q.s * 22 * sc / Hh; q.u += wd * dt / W; if (q.v < 0) { q.v += 1; q.u = r2(); q.w = r2(); } q.u -= Math.floor(q.u); const x = c.x + (q.u - .5) * W, y = q.v * Hh + (walk ? c.y - 6 : 0), z = c.z + (q.w - .5) * W; rpos.set([x, y, z, x - .03 * wd, y + L, z], i * 6); } rg.setDrawRange(0, rn * 2); rg.attributes.position.needsUpdate = true; }
      const kind = w === 'snow' ? 'snow' : (w === 'fog' || w === 'storm') ? '' : WX.season === 'spring' ? 'petal' : WX.season === 'autumn' ? 'leaf' : '';
      const fn = kind ? (kind === 'snow' ? FN : Math.round(FN * (w === 'wind' ? .7 : .3))) : 0;
      fl.visible = fn > 0; if (fn) { setKind(kind); const sp = kind === 'snow' ? 1.3 : 1.1; for (let i = 0; i < fn; i++) { const q = fs[i]; q.v -= dt * q.s * 2.6 * sp * sc / Hh; q.u += (Math.sin(t * 1.3 + q.ph) * .6 * sc + wd * .5) * dt / W; q.w += Math.cos(t * 1.1 + q.ph) * .4 * sc * dt / W; if (q.v < 0) { q.v += 1; q.u = r2(); q.w = r2(); } q.u -= Math.floor(q.u); q.w -= Math.floor(q.w); fpos[i * 3] = c.x + (q.u - .5) * W; fpos[i * 3 + 1] = q.v * Hh + (walk ? c.y - 6 : 0); fpos[i * 3 + 2] = c.z + (q.w - .5) * W; } fg.setDrawRange(0, fn); fg.attributes.position.needsUpdate = true; fmat.size = (kind === 'snow' ? 1.1 : .85) * sc; }
      if (w === 'storm' && P0) { nextBolt -= dt; if (nextBolt <= 0) { flash = 1; nextBolt = 5 + Math.random() * 8; AU.thunder(.5 + Math.random() * 2); } }
      if (flash > 0 || B._fl) { flash = Math.max(0, flash - dt * 3.5); const f = flash > .6 || (flash > .25 && flash < .4) ? flash : 0; if (P0) B.hemi.intensity = P0.hi * WXV[w].h + f * 1.3; B._fl = flash > 0; }
    };
    /* 夜裡路燈光暈 */
    B.addGlows = G => { const tex = glowTexture(); B.glows = []; G.m.forEach((id, k) => { if (id !== BID.lamp) return; const x = (k & 511) - 256, z = ((k >> 9) & 511) - 256, y = (k >> 18) - 64; if (y > 14) return; const m = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, fog: false }), s = new T.Sprite(m); s.position.set(x + .5, y + .5, z + .5); s.scale.set(3.2, 3.2, 1); s.visible = false; B.scene.add(s); B.glows.push(s); }); if (P0) B.onTod(P0); };
    B.applyTod();
  }
  function addWorld(B) {
    B.sea.visible = false; B.sea.userData.tick = () => { };
    const wt = waterTex(), wm = new T.MeshLambertMaterial({ map: wt, transparent: true, opacity: .86 });
    const water = new T.Mesh(new T.PlaneGeometry(900, 900).rotateX(-PI / 2), wm); water.position.y = -.12; B.scene.add(water); B.water = water;
    const sunM = new T.Mesh(new T.PlaneGeometry(26, 26), new T.MeshBasicMaterial({ color: '#fff7c2', fog: false })); B.scene.add(sunM);
    const tint = { dawn: '#d8e8f0', day: '#ffffff', dusk: '#e0c4c0', night: '#5a6a9a' }, sunC = { dawn: '#ffd9a0', day: '#fff7c2', dusk: '#ff9f66', night: '#e6ecff' };
    const moonTex = ph => {
      const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = 54, cx = 64, cy = 64, a = Math.cos(ph * 2 * PI), wax = ph < .5;
      g.fillStyle = '#3a4570'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
      g.fillStyle = '#f7f3d6'; g.beginPath(); g.arc(cx, cy, r, -PI / 2, PI / 2, !wax); g.ellipse(cx, cy, Math.abs(a) * r, r, 0, PI / 2, -PI / 2, wax ? a > 0 : a <= 0); g.fill();
      g.fillStyle = 'rgba(160,150,120,.35)'; [[-14, -10, 9], [10, 14, 7], [16, -16, 5]].forEach(q => { g.beginPath(); g.arc(cx + q[0], cy + q[1], q[2], 0, 7); g.fill(); });
      const t = new T.CanvasTexture(c); return t;
    };
    let moonKey = '', moonT = null;
    const prev = B.onTod;
    B.onTod = P => { if (prev) prev(P); const k = B.tod;
      if (k === 'night' && B.moonI) { const q = Math.round(B.moonI.ph * 60); if (moonKey !== 'm' + q) { moonKey = 'm' + q; if (moonT) moonT.dispose(); moonT = moonTex(B.moonI.ph); } sunM.material.map = moonT; sunM.material.transparent = true; sunM.material.color.set('#ffffff'); sunM.scale.setScalar(.8); sunM.material.needsUpdate = true; }
      else { sunM.material.map = null; sunM.material.transparent = false; sunM.scale.setScalar(1); sunM.material.needsUpdate = true; } B.scene.fog.near = 170; B.scene.fog.far = 460; if (B.camera.far < 800) { B.camera.far = 800; B.camera.updateProjectionMatrix(); } wm.color.set(tint[k]); if (k !== 'night') sunM.material.color.set(sunC[k]); B.lampMat && B.lampMat.color.set('#fff'); };
    B.worldTick = t => { wt.offset.x = (t * .02) % 1; wt.offset.y = (t * .013) % 1; const d = new T.Vector3(B.sun.position.x - B.rig.tg.x, B.sun.position.y, B.sun.position.z - B.rig.tg.z).normalize(); sunM.position.copy(B.camera.position).addScaledVector(d, 170); sunM.lookAt(B.camera.position); B.wxTick && B.wxTick(t); };
    attachWeather(B);
  }
  function cloudMesh(r) {
    const G = new Grid(); const n = 3 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) { const ox = Math.floor(r() * 6), oz = Math.floor(r() * 4), w = 3 + Math.floor(r() * 4), d = 2 + Math.floor(r() * 3); for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) G.set(ox + i, 0, oz + j, BID.woolw); }
    const m = meshOf(G, false); m.traverse(o => { if (o.material) { o.material.transparent = true; o.material.opacity = .85; o.castShadow = false; } }); return m;
  }
  const personSpecs = o => [
    ['b', -.2, 0, 0, .22, .7, .26, o.pants], ['b', .2, 0, 0, .22, .7, .26, o.pants],
    ['b', 0, .7, 0, .62, .7, .3, o.shirt], ['b', -.42, .72, 0, .2, .66, .24, o.shirt], ['b', .42, .72, 0, .2, .66, .24, o.shirt],
    ['b', 0, 1.4, 0, .5, .5, .5, o.skin], ['b', 0, 1.78, -.02, .54, .16, .54, o.hair], ['b', 0, 1.5, -.26, .54, .4, .06, o.hair],
    ['b', -.12, 1.56, .26, .1, .1, .04, '#2b2b2b'], ['b', .12, 1.56, .26, .1, .1, .04, '#2b2b2b']
  ].concat(o.hat ? [['b', 0, 1.92, 0, .6, .14, .6, o.hatc]] : []);
  const SK = ['#f2cba7', '#e8b88e', '#d49d74', '#b87d57'], HR = ['#2b2420', '#4a3426', '#7a5a3a', '#cfcfcf', '#1c1c24'];
  function look(name, col) { let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return { skin: SK[h % 4], hair: HR[(h >> 3) % 5], shirt: col, pants: ['#445a78', '#5b4a3a', '#3d4f45'][(h >> 5) % 3], hat: (h >> 7) % 3 === 0, hatc: ROOFS[(h >> 9) % 6] }; }

  function landmark(k, dim) {
    const S = new St(), gold = dim ? 'iron' : 'gold'; let res = [0, 0, 3, 3];
      if (k === 'A') {
        for (let x = -5; x <= 5; x++) { S.s(x, 0, 0, 'planks'); if (x % 2 === 0) { S.s(x, 1, 1, 'fence'); S.s(x, 1, -1, 'fence'); } }
        for (let y = 1; y <= 4; y++) S.s(0, y, 0, 'fence'); S.s(1, 4, 0, 'wool0'); S.s(2, 4, 0, 'wool0'); S.s(1, 3, 0, 'wool0');
        res = [0, 0, 5, 1];
      } else if (k === 'B') {
        for (let x = -5; x <= 5; x++) S.s(x, 0, 0, 'planks'); for (let z = -5; z <= 5; z++) S.s(0, 0, z, 'planks'); S.s(3, 1, 3, 'wool1'); S.s(3, 0, 3, 'fence');
        for (let y = 0; y < 7; y++) S.ring(1, 1, y, y < 6 ? 'plaster' : 'wool1'); for (let i = -3; i <= 3; i++) { S.s(i, 4, 2, 'fence'); S.s(0, 4 + i, 2, 'fence'); }
        S.s(0, 7, 0, 'roof1'); res = [0, 0, 5, 5];
      } else if (k === 'C') {
        for (let y = 0; y < 11; y++) { S.ring(1, 1, y, y % 4 === 3 ? 'wool0' : 'woolw'); }
        S.box(-1, 11, -1, 1, 11, 1, 'wool2'); S.box(-1, 12, -1, 1, 12, 1, 'glass', 1); S.s(0, 12, 0, 'lamp'); S.box(-1, 13, -1, 1, 13, 1, 'wool2'); S.s(0, 14, 0, 'wool2'); doorFront(S, 1); res = [0, 0, 2, 2];
      } else if (k === 'D') {
        for (let i = 0; i < 6; i++) S.box(-5 + i, i, -5 + i, 5 - i, i, 5 - i, 'sandstone'); S.s(0, 6, 0, gold); res = [0, 0, 5, 5];
      } else if (k === 'E') {
        for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (x * x + z * z <= 17) S.s(x, 0, z, 'quartz');
        for (let i = 0; i < 8; i++) { const an = i / 8 * PI * 2, px = Math.round(Math.cos(an) * 3.6), pz = Math.round(Math.sin(an) * 3.6); for (let y = 1; y <= 3; y++) S.s(px, y, pz, 'quartz'); S.s(px, 4, pz, 'wool4'); }
        S.box(-1, 1, -1, 1, 3, 1, 'wool4'); res = [0, 0, 4, 4];
      } else if (k === 'F') {
        for (let i = -4; i <= 4; i++) { const y = Math.round(6 - i * i * .36); S.s(i, y, 0, gold); S.s(i, y, 1, gold); }
        for (let y = 0; y <= 5; y++) { S.s(-6, y, -2, 'iron'); } for (let x = -6; x <= -1; x++) S.s(x, 6, -2, 'iron'); S.s(-1, 5, -2, 'iron'); S.s(-1, 4, -2, 'iron'); res = [0, -1, 6, 3];
      } else if (k === 'G') {   // 寒假限定島：冰門
        for (let y = 0; y <= 5; y++) { S.s(-2, y, 0, 'quartz'); S.s(2, y, 0, 'quartz'); }
        for (let x = -2; x <= 2; x++) S.s(x, 6, 0, x === 0 ? 'lamp' : 'quartz');
        S.box(-1, 0, 0, 1, 5, 0, 'glass', 1); res = [0, 0, 3, 3];
      } else {
        const tb = towerBig(5, [1, 2, 3, 4, 5]); tb.s.b.forEach(q => S.b.push(q)); res = [0, 0, 3, 3];
      }
    return { S, res };
  }

  /* =========================================================
     方塊海圖
     ========================================================= */
  function vhub(opt) {
    build();
    const B = new Base({ cls: 's3-hub', aria: '科學之母島 方塊海圖', th: 0, ph: .62, d: 60, dMin: 24, dMax: 110, phMin: .25, phMax: 1.3, tg: [0, 0, 0], hintFull: '拖曳旋轉・雙指縮放・點島嶼查看' });
    addWorld(B);
    const ISL = opt.isles, N = ISL.length, r = rng(23);
    /* 北斗七星：位置（格）、星等（越小越亮）、地標高度 */
    const STAR = { A: { n: '天樞', m: 1.79, p: [0, 0], top: 8 }, E: { n: '天璇', m: 2.37, p: [2, 20], top: 6 }, F: { n: '天璣', m: 2.44, p: [22, 24], top: 8 }, T: { n: '天權', m: 3.31, p: [21, 2], top: 24 }, C: { n: '玉衡', m: 1.77, p: [40, -6], top: 15 }, B: { n: '開陽', m: 2.04, p: [60, 4], top: 10 }, D: { n: '搖光', m: 1.86, p: [72, 22], top: 8 }, P: { n: '北極星', m: 1.98, p: [-4, -36], top: 10 }, G: { n: '', m: 2.8, p: [70, 46], top: 8 } };
    const FLY = { P: 10 };   // 競技島浮空高度（格）
    const stOf = (t, o) => STAR[t.k] || { n: '', m: 2.8, p: [o * 20, 0], top: 8 };
    const UNIT_N = t => t.special ? 4 : (t.units || 6), RAD_OF = t => 3.2 + UNIT_N(t) * .6;
    const pos = ISL.map((t, o) => stOf(t, o).p.map(v => Math.round(v * 1.18)));
    { const mx = Math.round(pos.reduce((q, p) => q + p[0], 0) / N), mz = Math.round(pos.reduce((q, p) => q + p[1], 0) / N); pos.forEach(p => { p[0] -= mx; p[1] -= mz; }); }
    const RS = ISL.map(RAD_OF), PTS = [];
    pos.forEach((p, i) => { for (let k = 0; k < 8; k++) { const an = k * PI / 4; PTS.push([p[0] + Math.cos(an) * (RS[i] + 1.5), (FLY[ISL[i].k] || 0), p[1] + Math.sin(an) * (RS[i] + 1.5)]); } const sI = stOf(ISL[i], i), br = Math.max(0, 3.4 - sI.m); PTS.push([p[0], sI.top + 6 + br * 6 + (FLY[ISL[i].k] || 0), p[1]]); });
    B.onResize = function () {
      B.el.classList.toggle('narrow', B.w < 560);
      const cam = B.camera, ph = B.rig.home.ph, sph = Math.sin(ph); cam.aspect = B.w / B.h; const vv = new T.Vector3();
      const fits = (th, d) => { cam.position.set(d * sph * Math.sin(th), d * Math.cos(ph), d * sph * Math.cos(th)); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true); cam.updateProjectionMatrix(); for (const q of PTS) { vv.set(q[0], q[1], q[2]).project(cam); if (Math.abs(vv.x) > .82 || Math.abs(vv.y) > .78) return false; } return true; };
      const need = th => { let lo = 20, hi = 600; for (let it = 0; it < 22; it++) { const m = (lo + hi) / 2; if (fits(th, m)) hi = m; else lo = m; } return hi; };
      let bt = 0, bs = 1e9; for (let k = -12; k <= 12; k++) { const th = k * PI / 24, sc = need(th) * (1 + .1 * Math.abs(th) / PI); if (sc < bs) { bs = sc; bt = th; } }
      const d = need(bt), same = Math.abs(B.rig.d - B.rig.home.d) < .05 && Math.abs(B.rig.th - B.rig.home.th) < .01;
      if (!B._fit || same) { B.rig.d = d; B.rig.th = bt; } B._fit = 1; B.rig.home.d = d; B.rig.home.th = bt; B.rig.dMin = d * .35; B.rig.dMax = d * 1.6;
    };
    const groups = [], stars = [];
    const glowTex = (() => { let tx; return () => { if (tx) return tx; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,245,200,.55)'); gr.addColorStop(1, 'rgba(255,245,200,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); tx = new T.CanvasTexture(c); return tx; }; })();
    const KI = { A: 0, B: 1, C: 2, D: 3, E: 4, F: 5 };
    ISL.forEach((t, o) => {
      const R = RS[o], SI = stOf(t, o), G = new Grid(), ci = KI[t.k], ring = ci === undefined ? woolOf(t.col) : BID['wool' + ci], RC = Math.ceil(R) + 1;
      if (t.event && t.phase === 'tease') {   // 預告期：海面波紋＋標籤，點進去只有玄龜一句話
        const g = new T.Group(); g.position.set(pos[o][0], .05, pos[o][1]); g.userData.ph = o * .9;
        const rings = [0, 1, 2].map(q => { const m = new T.Mesh(new T.RingGeometry(R * .42, R * .42 + .9, 48).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#eafaff', transparent: true, opacity: .6, depthWrite: false, side: T.DoubleSide })); g.add(m); return m; });
        g.userData.tick = tt => rings.forEach((m, q) => { const u = (tt * .28 + q / 3) % 1; m.scale.setScalar(.35 + u * 1.9); m.material.opacity = .95 * (1 - u); });
        const pk = new T.Mesh(new T.CylinderGeometry(R + 1, R + 1, 10, 6), new T.MeshBasicMaterial({ visible: false })); pk.position.y = 2; pk.userData.id = o; g.add(pk); B.pick.push(pk);
        B.scene.add(g); groups.push(g);
        B.addLabel(o, '<span class="tg" style="color:' + t.col + '">' + esc(t.tag) + '</span><span class="nm">' + esc(t.name) + '</span><em class="bd lst">' + esc(t.note) + '</em>', '', new T.Vector3(pos[o][0], 3, pos[o][1]));
        return;
      }
      for (let i = -RC; i <= RC; i++) for (let j = -RC; j <= RC; j++) {
        if (!inHex(i, j, R)) continue; const edge = !inHex(i, j, R - 1.3);
        G.set(i, -1, j, edge ? ring : BID.grass); G.set(i, -2, j, BID.dirt); G.set(i, -3, j, BID.dirt); G.set(i, -4, j, BID.stone);
      }
      if (t.k === 'P') for (let y = -5; y >= -13; y--) { const rr = R * (1 - (-y - 4) / 11); for (let i = -RC; i <= RC; i++) for (let j = -RC; j <= RC; j++) if (inHex(i, j, rr)) G.set(i, y, j, y < -9 ? BID.stone : BID.dirt); }   // 浮空島的倒金字塔底
      const occ = new Set(), S = new St(), k = t.k, dim = !t.ready;
      const LM = landmark(k, dim); S.b = LM.S.b; markOcc(occ, LM.res[0], LM.res[1], LM.res[2], LM.res[3], 1);
      place(G, S, 0, 0, [0, 1]);
      const tn = Math.round(({ A: 7, B: 6, C: 5, D: 4, E: 9, F: 5, T: 4 }[k] || 5) * Math.max(.8, R / 7.5)); let placed = 0, guard = 0;
      while (placed < tn && guard++ < 120) { const an = r() * PI * 2, d = 3 + r() * (R - 4), x = Math.round(Math.cos(an) * d), z = Math.round(Math.sin(an) * d); if (!inHex(x, z, R - 2) || hasOcc(occ, x, z, 2, 2)) continue; tree(G, x, z, r, k === 'E'); markOcc(occ, x, z, 2, 2, 0); placed++; }
      for (let q = 0; q < 2; q++) { let tries = 0, hx, hz; do { const an = r() * PI * 2, d = 3 + r() * (R - 5); hx = Math.round(Math.cos(an) * d); hz = Math.round(Math.sin(an) * d); } while ((!inHex(hx, hz, R - 3) || hasOcc(occ, hx, hz, 3, 3)) && tries++ < 30); if (tries < 30) { const c = cottage(3, ['plaster', 'planks'][q], ci === undefined ? 0 : ci); place(G, c.s, hx, hz, cardinal(-hx, -hz)); markOcc(occ, hx, hz, 3, 3, 0); } }
      const mesh = meshOf(t.k === 'G' || xmasWin() && MS.getItem('mathIsles.snowcover') !== '0' ? snowCopy(G) : G, false); const g = new T.Group(); g.add(mesh); g.position.set(pos[o][0], 0, pos[o][1]); g.userData.ph = o * .9;
      const pk = new T.Mesh(new T.CylinderGeometry(R + 1, R + 1, 10, 6), new T.MeshBasicMaterial({ visible: false })); pk.position.y = 2; pk.userData.id = o; g.add(pk); B.pick.push(pk);
      { const br = Math.max(0, 3.4 - SI.m), H = 3 + br * 6, cr = .8 + br * .4, col = t.ready ? '#fff3c0' : '#9aa6b2';
        const beam = new T.Mesh(new T.CylinderGeometry(.22 + br * .06, .5 + br * .12, H, 10, 1, true), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .3 + br * .08, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
        beam.position.y = SI.top + H / 2; g.add(beam);
        const cr3 = new T.Mesh(new T.OctahedronGeometry(cr, 0), new T.MeshBasicMaterial({ color: col, fog: false })); cr3.position.y = SI.top + H + cr * .8; cr3.userData.spin = 1; g.add(cr3); stars.push(cr3);
        const sprm = new T.SpriteMaterial({ map: glowTex(), color: col, transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false, fog: false }), spr = new T.Sprite(sprm); const sc = 5 + br * 5; spr.scale.set(sc, sc, 1); spr.position.copy(cr3.position); g.add(spr); }
      B.scene.add(g); groups.push(g);
      if (t.event) { const t0 = performance.now(); g.userData.tick = () => { const u = Math.min(1, (performance.now() - t0) / 3500); g.position.y -= (1 - u) * (1 - u) * 9; }; }   // 開放期：從海底浮出
      if (t.k === 'P') {   // 浮空：抬高、底下雲團、往下滴的光點、海面上的影子
        const fy = FLY.P; g.userData.by = fy; g.position.y = fy;
        for (let q = 0; q < 5; q++) { const c = cloudMesh(rng(900 + q * 7)); const an = q / 5 * PI * 2; c.position.set(Math.cos(an) * (R * .7) - 3, -8.5 - (q % 2) * 1.2, Math.sin(an) * (R * .7) - 2); c.scale.setScalar(1.1); g.add(c); }
        const sh = new T.Mesh(new T.CircleGeometry(R * .8, 24).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#0b2a45', transparent: true, opacity: .28, depthWrite: false })); sh.position.set(pos[o][0], .04, pos[o][1]); B.scene.add(sh);
        const drips = []; for (let q = 0; q < 14; q++) { const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: '#ffe9a8', transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false, fog: false })); sp.scale.set(1.1, 1.1, 1); sp.userData = { a: r() * PI * 2, d: r() * R * .55, ph: r() }; g.add(sp); drips.push(sp); }
        g.userData.tick = tt => { drips.forEach(sp => { const u = (tt * .22 + sp.userData.ph) % 1; sp.position.set(Math.cos(sp.userData.a) * sp.userData.d, -5 - u * (fy + 4), Math.sin(sp.userData.a) * sp.userData.d); sp.material.opacity = .85 * (1 - u); }); };
      }
      const st = t.special ? '' : '<i class="s3-pr" style="--c:' + t.col + ';--p:' + Math.round((t.frac || 0) * 100) + '"><b>' + Math.round((t.frac || 0) * 100) + '</b></i>';
      const badge = !t.ready ? '<em class="bd">建置中</em>' : t.last ? '<em class="bd lst">上次在這裡</em>' : '';
      B.addLabel(o, '<span class="tg" style="color:' + t.col + '">' + esc(t.tag) + '</span><span class="nm">' + esc(t.name) + '</span>' + (SI.n ? '<span class="sn">★' + SI.n + '</span>' : '') + st + badge, (t.ready ? '' : 'off ') + (t.last ? 'lastl' : ''), new T.Vector3(pos[o][0], ({ A: 3, B: 3, C: 3, D: 3, E: 3, F: 3, T: 6 }[k] || 3) + (FLY[k] || 0), pos[o][1]));
    });
    /* 船與雲 */
    const edges = [], boats = [];
    /* 星座航道：斗身成環、斗柄相連 */
    { const lm = new T.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: .8, fog: false }), geo = new T.BoxGeometry(.8, .35, .8), ord = ['P', 'A', 'E', 'F', 'T', 'A', 'T', 'C', 'B', 'D'], ix = k => ISL.findIndex(q => q.k === k);
      for (let q = 0; q + 1 < ord.length; q++) { const i = ix(ord[q]), j = ix(ord[q + 1]); if (i < 0 || j < 0) continue; const dx = pos[j][0] - pos[i][0], dz = pos[j][1] - pos[i][1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L; edges.push({ i, j, L, ux, uz }); for (let t = RS[i] + 1.5; t < L - RS[j] - 1; t += 2.6) { const m = new T.Mesh(geo, lm); m.position.set(pos[i][0] + ux * t, ISL[i].k === 'P' ? FLY.P * (1 - (t - RS[i]) / (L - RS[i] - RS[j])) * .9 : ISL[j].k === 'P' ? FLY.P * (t / L) * .9 : -.02, pos[i][1] + uz * t); B.scene.add(m); } } }
    edges.forEach((e, q) => { if (ISL[e.i].k === 'P' || ISL[e.j].k === 'P') return; const g = makeBoat(ISL[e.j].col); B.scene.add(g); boats.push({ g, e, off: q * 4.3 }); });
    const orx = pos.reduce((q, p, i) => Math.max(q, Math.abs(p[0]) + RS[i]), 0) * 1.3 + 6, orz = pos.reduce((q, p, i) => Math.max(q, Math.abs(p[1]) + RS[i]), 0) * 1.5 + 8;
    const clouds = []; for (let i = 0; i < 7; i++) { const c = cloudMesh(rng(500 + i * 13)); c.position.set((i - 3) * 22 + r() * 8, 26 + r() * 5, -40 + r() * 80); c.userData.v = .8 + r() * .8; B.scene.add(c); clouds.push(c); }
    B.onPick = id => { if (opt.onPick) opt.onPick(id); };
    B.frame = function (dt, t) {
      groups.forEach(g => { g.position.y = (g.userData.by || 0) + Math.sin(t * .8 + g.userData.ph) * (g.userData.by ? .4 : .07); if (g.userData.tick) g.userData.tick(t); }); stars.forEach(c => { c.rotation.y += dt * .9; });
      boats.forEach(b => { const e = b.e, P = 34, ph = ((t + b.off) % P) / P, tri = ph < .5 ? ph * 2 : 2 - ph * 2, sm = tri * tri * (3 - 2 * tri), a = RS[e.i] + 3.5, z1 = e.L - RS[e.j] - 3.5, d = a + (z1 - a) * sm, sg = ph < .5 ? 1 : -1; b.g.position.set(pos[e.i][0] + e.ux * d, -.05 + Math.sin(t * 1.6 + b.off) * .08, pos[e.i][1] + e.uz * d); b.g.rotation.y = Math.atan2(-e.uz * sg, e.ux * sg); b.g.rotation.z = Math.sin(t * 1.3 + b.off) * .04; });
      clouds.forEach(c => { c.position.x += c.userData.v * dt; if (c.position.x > 90) c.position.x = -90; });
      B.worldTick(t); B.render(dt, t);
    };
    B.mount = host => { host.appendChild(B.el); B.resize(); B.setHint('拖曳旋轉・點島嶼或標籤查看'); };
    B.refreshTod = () => B.applyTod();
    return B;
  }

  /* =========================================================
     方塊學期島
     ========================================================= */
  const ISLE_SCALE = { A: 1.2 };   // 島的半徑倍率（建築、樹大小不變，只拉開間距）
  function vlayout(cfg) {
    const SC = ISLE_SCALE[cfg.K] || 1;
    const U = cfg.units, nc = cfg.chapters.length, W = 360 / nc, d2r = PI / 180, out = { units: [], sectors: [] };
    const bnd = []; for (let i = 0; i < nc; i++) bnd.push(i * W);
    const near = a => { let best = bnd[0], bd = 1e9; bnd.forEach(b => { const dd = Math.abs(((b - a + 540) % 360) - 180); if (dd < bd) { bd = dd; best = b; } }); return best; };
    const aT = near(270), aL = near(90);
    out.tower = { x: Math.round(Math.cos(aT * d2r) * 7 * SC), z: Math.round(Math.sin(aT * d2r) * 7 * SC) }; out.lab = { x: Math.round(Math.cos(aL * d2r) * 7 * SC), z: Math.round(Math.sin(aL * d2r) * 7 * SC) };
    let gi = 0;
    for (let c = 0; c < nc; c++) {
      const idx = []; U.forEach((u, i) => { if (u.ch === c) idx.push(i); });
      const a0 = c * W, m = Math.min(9, W * .15), span = W - 2 * m, n = idx.length; out.sectors.push((a0 + W / 2) * d2r);
      idx.forEach((ui, k) => { const an = (a0 + m + (k + .5) * span / n) * d2r, rr = ((gi++ % 2) ? 16 : 11.5) * SC; out.units[ui] = { an, rr, ch: c }; });
    }
    return out;
  }

  /* ---------- 聖誕樹（每座島主題不同） ---------- */
  const XM = { T: { o: ['#e8b04a', '#3a7ad0', '#ffffff'], top: 'star' }, A: { o: ['#d9302c', '#e8b04a', '#ffffff'], top: 'star' }, B: { o: ['#5aa8e0', '#bfe3ff', '#ffffff'], top: 'snow', snow: 1 }, C: { o: ['#8a5ad0', '#d8d8e8', '#e8b04a'], top: 'gem' }, D: { o: ['#f0c93a', '#e8553a', '#ffffff'], top: 'star' }, E: { o: ['#ff7fa8', '#ffd0e0', '#ffffff'], top: 'heart' }, F: { o: ['#f2c14a', '#ffffff', '#3a86c8'], top: 'star' } };
  function xmasTree(G, x, z, K) {
    const th = XM[K] || XM.A, oc = th.o.map(woolOf), rad = [3, 3, 2, 2, 1, 1, 0];
    for (let y = 0; y < 2; y++) G.set(x, y, z, BID.log);
    const slots = [];
    rad.forEach((R, k) => { const y = 2 + k; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { const d2 = i * i + j * j; if (d2 > R * R + 1) continue; const edge = d2 > (R - 1) * (R - 1) + 1 || R === 0, h = hh(x + i * 7 + y, z + j * 5, 9); let id = BID.leaves; if (th.snow && edge && h > .55) id = BID.quartz; else if (edge && h < .3) id = oc[Math.floor(h * 10) % oc.length]; else if (edge && h > .9) id = BID.lamp; else if (edge && R >= 1 && y <= 7) slots.push([x + i, y, z + j]); G.set(x + i, y, z + j, id); } });
    const ty = 9;
    if (th.top === 'star') { G.set(x, ty, z, BID.lamp); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(p => G.set(x + p[0], ty, z + p[1], BID.gold)); G.set(x, ty + 1, z, BID.gold); }
    else if (th.top === 'snow') { G.set(x, ty, z, BID.lamp); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(p => G.set(x + p[0], ty, z + p[1], BID.quartz)); G.set(x, ty + 1, z, BID.quartz); }
    else if (th.top === 'gem') { G.set(x, ty, z, oc[0]); G.set(x, ty + 1, z, BID.lamp); [[1, 0], [-1, 0]].forEach(p => G.set(x + p[0], ty, z + p[1], oc[1])); }
    else { G.set(x, ty, z, oc[0]); G.set(x - 1, ty + 1, z, oc[0]); G.set(x + 1, ty + 1, z, oc[0]); G.set(x, ty + 1, z, BID.lamp); }
    [[3, 2], [-3, 3], [2, -3], [-3, -2]].forEach((p, q) => { G.set(x + p[0], 0, z + p[1], oc[q % 3]); G.set(x + p[0], 1, z + p[1], q % 2 ? BID.gold : oc[(q + 1) % 3]); });
    return slots;
  }
  /* 會走路的人（身體加四肢） */
  function makeWalker(o, seed) {
    const g = new T.Group(), parts = {}, body = new Buf(seed);
    body.specs([['b', 0, .7, 0, .62, .7, .3, o.shirt], ['b', 0, 1.4, 0, .5, .5, .5, o.skin], ['b', 0, 1.78, -.02, .54, .16, .54, o.hair], ['b', 0, 1.5, -.26, .54, .4, .06, o.hair], ['b', -.12, 1.56, .26, .1, .1, .04, '#2b2b2b'], ['b', .12, 1.56, .26, .1, .1, .04, '#2b2b2b']].concat(o.hat ? [['b', 0, 1.92, 0, .6, .14, .6, o.hatc]] : []));
    const bm = body.mesh(MAT); bm.castShadow = true; g.add(bm);
    const limb = (x, y, w, h, c) => { const pv = new T.Group(); pv.position.set(x, y, 0); const lb = new Buf(seed + 5 + x * 9); lb.spec(['b', 0, -h, 0, w, h, w + .04, c]); const m = lb.mesh(MAT); m.castShadow = true; pv.add(m); g.add(pv); return pv; };
    parts.ll = limb(-.2, .7, .22, .7, o.pants); parts.lr = limb(.2, .7, .22, .7, o.pants); parts.al = limb(-.42, 1.38, .2, .66, o.shirt); parts.ar = limb(.42, 1.38, .2, .66, o.shirt);
    return { g, parts };
  }
  function visland(opt) {
    build();
    const cfg = opt.cfg, U = U0(cfg), N = U.length, LAY = vlayout(cfg), r = rng(77), SC = ISLE_SCALE[cfg.K] || 1, RAD = Math.round(21 * SC), isleCol = opt.col;
    function U0(c) { return c.units; }
    const B = new Base({ cls: 's3-isl', aria: cfg.name + ' 方塊島嶼', shadows: true, th: .55, ph: 1.0, d: 56, dMin: 18, dMax: 90, phMin: .4, phMax: 1.3, tg: [0, 0, 0], hintFull: '拖曳旋轉・雙指縮放・點建築看單元', fov: 40 });
    addWorld(B);
    { const pT = B.onTod; B.onTod = P => { if (pT) pT(P); if (B.skyNight) { B.scene.background.set('#0F172A'); B.scene.fog.color.set('#0F172A'); } }; }   // 夜空模式：不管天氣，天空都是深藍 #0F172A
    B.onResize = function () { const vf = Math.tan(B.camera.fov * PI / 360), asp = B.w / B.h, d = Math.max(46 * SC / (2 * vf * asp), 46 * SC / (2 * vf)) * 1.22 + 4; if (!B._fit || Math.abs(B.rig.d - B.rig.home.d) < .05) B.rig.d = d; B._fit = 1; B.rig.home.d = d; B.rig.dMax = d * 1.5; B.rig.dMin = Math.min(16, d * .5); };
    B.sun.shadow.camera.left = -34 * SC; B.sun.shadow.camera.right = 34 * SC; B.sun.shadow.camera.top = 34 * SC; B.sun.shadow.camera.bottom = -34 * SC; B.sun.shadow.mapSize.set(2048, 2048); B.sun.shadow.camera.updateProjectionMatrix(); B.setQuality(B.quality);
    const snowCover = xmasWin() && MS.getItem('mathIsles.snowcover') !== '0';
    const G = new Grid(), Gt = new Grid(), occ = new Set();
    /* 地形 */
    for (let i = -RAD - 3; i <= RAD + 3; i++) for (let j = -RAD - 3; j <= RAD + 3; j++) {
      const d = Math.hypot(i, j), an = Math.atan2(j, i), dd = d + (hh(i, j, 5) - .5) * 1.2 + Math.sin(an * 5 + 1) * .9 + Math.sin(an * 3) * .7;
      if (dd < RAD - 3) { G.set(i, -1, j, BID.grass); G.set(i, -2, j, BID.dirt); G.set(i, -3, j, BID.dirt); G.set(i, -4, j, BID.stone); G.set(i, -5, j, BID.stone); }
      else if (dd < RAD - 1) { G.set(i, -1, j, BID.sand); G.set(i, -2, j, BID.sand); G.set(i, -3, j, BID.stone); G.set(i, -4, j, BID.stone); }
      else if (dd < RAD + 1.2) { G.set(i, -2, j, BID.sand); G.set(i, -3, j, BID.stone); }
    }
    /* 廣場與噴泉 */
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const d2 = i * i + j * j; if (d2 <= 17) { G.set(i, -1, j, d2 <= 12 ? BID.quartz : BID.path); markOcc(occ, i, j, 0, 0, 0); } }
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const d2 = i * i + j * j; if (d2 <= 8) { if (d2 >= 5) G.set(i, 0, j, BID.stone); else G.set(i, -1, j, BID.stone); } }
    const WID = (() => { const n = 'water'; if (!BID[n]) { tile('water_b', (x, y) => [52, 112, 214, 215]); def(n, 'water_b', 'water_b', 'water_b', { tr: 1 }); } return BID[n]; })();
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (i * i + j * j <= 2) G.set(i, -1, j, WID);
    for (let y = 0; y < 3; y++) G.set(0, y, 0, BID.quartz); G.set(0, 3, 0, BID.lamp);
    markOcc(occ, 0, 0, 4, 4, 0);
    /* 競技島：浮空島的倒金字塔底 */
    if (cfg.K === 'P') for (let y = -6; y >= -22; y--) { const rr = (RAD - 3) * Math.pow(1 - (-y - 5) / 18, .85); for (let i = -RAD; i <= RAD; i++) for (let j = -RAD; j <= RAD; j++) if (Math.hypot(i, j) < rr + (hh(i, j, 9) - .5) * 1.4) G.set(i, y, j, y < -12 ? BID.stone : BID.dirt); }
    /* 小徑 */
    LAY.sectors.forEach(an => { for (let t = 4; t < 14 * SC; t += .5) { const x = Math.round(Math.cos(an) * t), z = Math.round(Math.sin(an) * t); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (Math.abs(i) + Math.abs(j) <= 1 && G.get(x + i, -1, z + j) === BID.grass) G.set(x + i, -1, z + j, BID.path); } });
    /* 單元建築 */
    const tb = towerBig(Math.max(3, (cfg.floors || [1, 2, 3, 4, 5]).length), [0, 1, 2, 3, 4, 5]), lh = labHut();
    const tF = cardinal(-LAY.tower.x, -LAY.tower.z), lF = cardinal(-LAY.lab.x, -LAY.lab.z);
    place(G, tb.s, LAY.tower.x, LAY.tower.z, tF); markOcc(occ, LAY.tower.x, LAY.tower.z, 3, 3, 1); place(G, lh.s, LAY.lab.x, LAY.lab.z, lF); markOcc(occ, LAY.lab.x, LAY.lab.z, 3, 3, 1);
    /* 蓋章台：每座有單元的島一個，拿到的單元章在這裡親手蓋到護照上 */
    let STP = null;
    if (U.length && cfg.K !== 'P' && cfg.K !== 'T') {
      const stS = new St(); for (let i = -2; i <= 2; i++) stS.s(i, 1, 0, 'planks'); stS.s(-2, 0, 0, 'fence'); stS.s(2, 0, 0, 'fence'); stS.s(-1, 2, 0, 'wool0'); stS.s(0, 2, 0, 'quartz'); stS.s(1, 2, 0, 'fence'); stS.s(1, 3, 0, 'gold'); stS.s(-2, 2, 0, 'lamp');
      let best = null;
      for (let rr = Math.round(8.5 * SC); rr <= Math.round(11 * SC) && !best; rr++) for (let a = 0; a < 36 && !best; a++) { const an = a * PI / 18 + .2, x = Math.round(Math.cos(an) * rr), z = Math.round(Math.sin(an) * rr); if (G.get(x, -1, z) !== BID.grass || hasOcc(occ, x, z, 3, 3)) continue; if (LAY.sectors.some(sa => Math.cos(an - sa) > 0 && Math.abs(Math.sin(an - sa)) * rr < 3.2)) continue; best = [x, z]; }
      if (best) { place(G, stS, best[0], best[1], cardinal(-best[0], -best[1])); markOcc(occ, best[0], best[1], 3, 3, 1); STP = { x: best[0], z: best[1] }; }
    }
    const EN = opt.entry || {};
    const info = [], flagMeshes = [], bs = new St();
    const bPlace = (bd, x, z, F) => { place(G, bd.s, x, z, F); markOcc(occ, x, z, bd.hw, bd.hd, 1); };
    U.forEach((u, i) => {
      const L = LAY.units[i]; if (!L) return; let rr = L.rr, x, z, tries = 0;
      const h = 4 + ((i * 7) % 3), style = (L.ch + i) % 5, ri = (L.ch + (opt.roofShift || 0)) % 6, wall = WALLN[(i * 5 + L.ch) % 6];
      const bd = STYLES[style](h, wall, ri);
      do { x = Math.round(Math.cos(L.an) * rr); z = Math.round(Math.sin(L.an) * rr); rr += 1; tries++; } while (hasOcc(occ, x, z, bd.hw, bd.hd) && tries < 8);
      const F = cardinal(-x, -z), R2 = [F[1], -F[0]];
      bPlace(bd, x, z, F);
      info[i] = { x, z, F, R: R2, top: bd.top, hw: bd.hw, door: { x: x + F[0] * (bd.hd + 1), z: z + F[1] * (bd.hd + 1) } };
      /* 旗子 */
      const fm = new T.Mesh(new T.BoxGeometry(2, 1.1, .16), new T.MeshLambertMaterial({ color: '#c9b8a0' })); fm.position.set(x + .5 + 1.1, bd.pole + .6, z + .5); fm.castShadow = true; B.scene.add(fm); flagMeshes[i] = fm;
      /* 路燈 */
      const lx = info[i].door.x + R2[0] * 2.5, lz = info[i].door.z + R2[1] * 2.5; if (!occ.has(lx + ',' + lz) || true) { G.set(lx, 0, lz, BID.fence); G.set(lx, 1, lz, BID.fence); G.set(lx, 2, lz, BID.lamp); }
    });
    /* 主題地標 */
    if (cfg.K !== 'T') { const lm = landmark(cfg.K, false), hw = lm.res[2] + 1, hd = lm.res[3] + 1; let done = false;
      for (let rr = Math.round(15 * SC); rr >= Math.round(12 * SC) && !done; rr--) for (let a = 0; a < 36 && !done; a++) { const an = a * PI / 18 + .3, x = Math.round(Math.cos(an) * rr), z = Math.round(Math.sin(an) * rr); if (hasOcc(occ, x, z, hw, hd) || Math.hypot(x, z) + Math.max(hw, hd) > RAD - 4) continue; place(G, lm.S, x, z, cardinal(-x, -z)); markOcc(occ, x, z, hw, hd, 0); done = true; } }
    let xmasSlots = [];
    /* 海岸路燈與聖誕樹 */
    { const nL = Math.round(20 * SC); for (let q = 0; q < nL; q++) { const an = q / nL * PI * 2 + .17, rr = RAD - 6.4, x = Math.round(Math.cos(an) * rr), z = Math.round(Math.sin(an) * rr); if (G.get(x, -1, z) !== BID.grass || hasOcc(occ, x, z, 1, 1)) continue; G.set(x, 0, z, BID.fence); G.set(x, 1, z, BID.fence); G.set(x, 2, z, BID.lamp); markOcc(occ, x, z, 1, 1, 0); }
      let done = !opt.xmas; for (const gap of [3, 2, 1]) for (let rr = 5; rr <= Math.round(17 * SC) && !done; rr++) for (let a = 0; a < 72 && !done; a++) { const an = a * PI / 36 + .5, x = Math.round(Math.cos(an) * rr), z = Math.round(Math.sin(an) * rr); if (G.get(x, -1, z) !== BID.grass || hasOcc(occ, x, z, gap, gap)) continue; xmasSlots = xmasTree(Gt, x, z, cfg.K); markOcc(occ, x, z, 3, 3, 1); done = true; B.xmasAt = [x, z]; } }
    /* 樹與裝飾 */
    let tn = 0, guard = 0; const treeSpots = [];
    while (tn < Math.round(48 * SC) && guard++ < 1400) {
      const an = r() * PI * 2, d = 5 + Math.sqrt(r()) * (RAD - 8.5), x = Math.round(Math.cos(an) * d), z = Math.round(Math.sin(an) * d);
      if (G.get(x, -1, z) !== BID.grass || hasOcc(occ, x, z, 2, 2)) continue; tree(G, x, z, r, opt.pink); markOcc(occ, x, z, 1, 1, 0); treeSpots.push([x, z]); tn++;
    }
    for (let q = 0; q < Math.round(16 * SC); q++) { const an = r() * PI * 2, d = 5 + r() * (RAD - 8), x = Math.round(Math.cos(an) * d), z = Math.round(Math.sin(an) * d); if (G.get(x, -1, z) !== BID.grass || hasOcc(occ, x, z, 0, 0)) continue; G.set(x, 0, z, q % 3 ? BID.cobble : BID.hay); occ.add(x + ',' + z); }
    const world = meshOf(snowCover ? snowCopy(G) : G, true); B.scene.add(world); B.addGlows(G);
    let cloudSea = null;
    if (cfg.K === 'P') {   // 浮空島：海面換成雲海
      B.water.visible = false; cloudSea = new T.Group();
      const fl = new T.Mesh(new T.PlaneGeometry(900, 900).rotateX(-PI / 2), new T.MeshLambertMaterial({ color: '#dfe7f6', transparent: true, opacity: .96 })); fl.position.y = -25; cloudSea.add(fl);
      const rc = rng(4242); for (let q = 0; q < 34; q++) { const c = cloudMesh(rc), an = rc() * PI * 2, d = 26 + rc() * 70; c.position.set(Math.cos(an) * d, -24 + rc() * 5, Math.sin(an) * d); c.scale.setScalar(2.2 + rc() * 1.6); c.userData.v = .25 + rc() * .4; cloudSea.add(c); }
      B.scene.add(cloudSea); B.cloudSea = cloudSea; }
    /* 方塊聖誕樹獨立成一個網格，才能和擬真樹切換；碰撞仍用同一份方塊資料 */
    const wg = B.glows || [], tvp = new T.Group(); let tg = [];
    if (Gt.m.size) { B.addGlows(Gt); tg = B.glows || []; B.glows = wg.concat(tg); Gt.m.forEach((id, k) => G.m.set(k, id)); const tvi = meshOf(Gt, true); tvp.add(tvi); if (B.xmasAt) { tvp.position.set(B.xmasAt[0] + .5, 0, B.xmasAt[1] + .5); tvi.position.set(-B.xmasAt[0] - .5, 0, -B.xmasAt[1] - .5); } B.scene.add(tvp); }
    /* 單元建築的點選框與標籤 */
    const unitLb = [];
    U.forEach((u, i) => { const f = info[i]; if (!f) return; const pk = new T.Mesh(new T.BoxGeometry(f.hw * 2 + 1, f.top + 2, f.hw * 2 + 1), new T.MeshBasicMaterial({ visible: false })); pk.position.set(f.x + .5, (f.top + 2) / 2, f.z + .5); pk.userData.id = i; B.pick.push(pk); B.scene.add(pk); unitLb[i] = B.addLabel(i, '<b></b><span></span>', 'unit', new T.Vector3(f.x + .5, f.top + 3.6, f.z + .5), id => B.onPick(id)); });
    [['tower', LAY.tower, tb], ['lab', LAY.lab, lh]].forEach(([id, p, bd]) => { const pk = new T.Mesh(new T.BoxGeometry(7, bd.top + 2, 7), new T.MeshBasicMaterial({ visible: false })); pk.position.set(p.x + .5, (bd.top + 2) / 2, p.z + .5); pk.userData.id = id; B.pick.push(pk); B.scene.add(pk); B.addLabel(id, '<b>' + esc(EN[id] ? EN[id].tag : id === 'tower' ? '塔' : '驗') + '</b><span>' + esc(EN[id] ? EN[id].name : id === 'tower' ? '會考塔' : '實驗屋') + '</span>', 'unit sp', new T.Vector3(p.x + .5, bd.top + 3, p.z + .5), id2 => B.onPick(id2)); });
    if (STP) { const pk = new T.Mesh(new T.BoxGeometry(6, 5, 5), new T.MeshBasicMaterial({ visible: false })); pk.position.set(STP.x + .5, 2.5, STP.z + .5); pk.userData.id = 'stamp'; B.pick.push(pk); B.scene.add(pk); B.addLabel('stamp', '<b>章</b><span>蓋章台</span>', 'unit sp', new T.Vector3(STP.x + .5, 4.8, STP.z + .5), id2 => B.onPick(id2)); }
    const shortTitle = i => (opt.names && opt.names[i]) || U[i].k;
    /* NPC */
    const npcs = [];
    U.forEach((u, i) => {
      const f = info[i]; if (!f) return; const nb = new Buf(100 + i); nb.specs(personSpecs(look(u.who[0], ROOFS[(LAY.units[i].ch + (opt.roofShift || 0)) % 6])), [0, 0, 0], 0);
      const m = nb.mesh(MAT); m.castShadow = true; const gr = new T.Group(); gr.add(m);
      const nx = f.door.x + .5 + f.R[0] * 1.5 + f.F[0], nz = f.door.z + .5 + f.R[1] * 1.5 + f.F[1]; gr.position.set(nx, 0, nz); const ry = Math.atan2(-f.F[0], -f.F[1]); gr.rotation.y = ry; gr.userData.base = ry; B.scene.add(gr);
      const pk = new T.Mesh(new T.BoxGeometry(1.2, 2.2, 1.2), new T.MeshBasicMaterial({ visible: false })); pk.position.set(nx, 1.1, nz); pk.userData.id = 'npc' + i; B.pick.push(pk); B.scene.add(pk); npcs[i] = { g: gr, x: nx, z: nz, i, ph: i * 1.3 };
    });
    { const umb = npcs.map((n, i) => { if (!n) return null; const g = new T.Group(), st = new T.Mesh(new T.BoxGeometry(.06, 1, .06), new T.MeshLambertMaterial({ color: '#5a4a3a' })), tp = new T.Mesh(new T.BoxGeometry(1.5, .2, 1.5), new T.MeshLambertMaterial({ color: ['#d94a4a', '#3a7ad0', '#e8b04a', '#4aa86a'][i % 4] })); st.position.y = 2.5; tp.position.y = 3.05; g.add(st, tp); g.position.set(.3, 0, 0); g.visible = false; n.g.add(g); return g; });
      B.wxHooks = [w => { const rn = w === 'drizzle' || w === 'storm'; umb.forEach((u, i) => { if (u) u.visible = rn && (w === 'storm' || i % 5 < 3); }); }]; B.wxHooks[0](WX.weather); }
    /* 駛向鄰島的船 */
    const ib = makeBoat(isleCol); B.scene.add(ib); if (cfg.K === 'P') ib.visible = false; const iba = (Math.max(0, 'ABCDEF'.indexOf(cfg.K)) * 60 + 20) * PI / 180, ibx = Math.cos(iba), ibz = Math.sin(iba);
    function stepIB(t) { const P = 46, ph = (t % P) / P, tri = ph < .5 ? ph * 2 : 2 - ph * 2, sm = tri * tri * (3 - 2 * tri), d = RAD + 3 + sm * 48, sg = ph < .5 ? 1 : -1; ib.position.set(ibx * d, -.05 + Math.sin(t * 1.6) * .08, ibz * d); ib.rotation.y = Math.atan2(-ibz * sg, ibx * sg); ib.rotation.z = Math.sin(t * 1.3) * .04; }
    /* 走動的島民 */
    const wanderers = [];
    { const nm = ['小路', '阿旺', '佳佳', '老陳', '小米'], cl = ['#e8b04a', '#4aa86a', '#d9553a', '#5a8ad0', '#9a6ad0']; let tries = 0;
      while (wanderers.length < 5 && tries++ < 300) { const an = r() * PI * 2, d = 6 + r() * (RAD - 13), x = Math.floor(Math.cos(an) * d) + .5, z = Math.floor(Math.sin(an) * d) + .5; if (G.get(Math.floor(x), -1, Math.floor(z)) === 0 || G.solid(Math.floor(x), 0, Math.floor(z)) || G.solid(Math.floor(x), 1, Math.floor(z))) continue; if (G.get(Math.floor(x), -1, Math.floor(z)) === WID) continue;
        const lk = look(nm[wanderers.length], cl[wanderers.length]), w = makeWalker(lk, 300 + wanderers.length * 11); w.g.position.set(x, 0, z); B.scene.add(w.g); Object.assign(w, { x, z, y: 0, tx: x, tz: z, wait: r() * 2, ph: r() * 6, ry: r() * 6, v: 0 }); wanderers.push(w); } }
    const wOk = (w, nx, nz) => Math.hypot(nx, nz) < RAD - 5.5 && corners(nx, nz).every(c => Math.abs(topAt(c[0], c[1], 0)) < .01) && !npcs.some(n => n && Math.hypot(n.x - nx, n.z - nz) < 1) && !wanderers.some(o => o !== w && Math.hypot(o.x - nx, o.z - nz) < 1) && !(B.mode === 'walk' && Math.hypot(pl.x - nx, pl.z - nz) < 1.3);
    function stepWander(dt) {
      wanderers.forEach(w => {
        let moving = false;
        if (w.wait > 0) w.wait -= dt;
        else { const dx = w.tx - w.x, dz = w.tz - w.z, d = Math.hypot(dx, dz);
          if (d < .35) { w.wait = 1 + Math.random() * 3; const an = Math.random() * PI * 2, L = 4 + Math.random() * 6; w.tx = w.x + Math.cos(an) * L; w.tz = w.z + Math.sin(an) * L; }
          else { const vx = dx / d * 1.4 * dt, vz = dz / d * 1.4 * dt; if (wOk(w, w.x + vx, w.z + vz)) { w.x += vx; w.z += vz; moving = true; const df = ((Math.atan2(vx, vz) - w.ry + PI * 3) % (PI * 2)) - PI; w.ry += df * Math.min(1, dt * 10); } else { w.wait = .3 + Math.random(); const an = Math.random() * PI * 2; w.tx = w.x + Math.cos(an) * 5; w.tz = w.z + Math.sin(an) * 5; } } }
        w.ph += dt * (moving ? 8 : 0); const sw = moving ? Math.sin(w.ph) * .8 : 0, p = w.g.userData.parts || (w.g.userData.parts = w.parts); p.ll.rotation.x = sw; p.lr.rotation.x = -sw; p.al.rotation.x = -sw * .8; p.ar.rotation.x = sw * .8;
        w.g.position.set(w.x, 0, w.z); w.g.rotation.y = w.ry;
      });
    }
    /* 蓋章煙火 */
    const fws = [], fwq = []; let fwT = 0;
    B.fireworks = function (n) { for (let k = 0; k < n; k++) fwq.push(fwT + .15 + k * .55 + Math.random() * .3); };
    function launch() {
      const night = B.tod === 'night' || B.tod === 'dusk', cols = ['#ff5a5a', '#ffd24a', '#5ad0ff', '#7dff7a', '#ff8ad8', '#ffffff'], c = new T.Color(cols[Math.floor(Math.random() * cols.length)]), N = 80;
      const kk = Math.max(1, Math.min(2.2, B.rig.d / 45)), cx = (Math.random() - .5) * 22, cz = (Math.random() - .5) * 22, cy = (17 + Math.random() * 9) * (B.mode === 'walk' ? 1 : kk * .8), P = new Float32Array(N * 3), V = [];
      for (let i = 0; i < N; i++) { const a = Math.random() * PI * 2, b = Math.acos(2 * Math.random() - 1), sp = 5 + Math.random() * 3; V.push([Math.sin(b) * Math.cos(a) * sp, Math.cos(b) * sp, Math.sin(b) * Math.sin(a) * sp]); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3));
      const m = new T.PointsMaterial({ color: c, size: 1.5, map: dotTexture(), transparent: true, depthWrite: false, fog: false, blending: night ? T.AdditiveBlending : T.NormalBlending }), pts = new T.Points(g, m); pts.frustumCulled = false; B.scene.add(pts);
      fws.push({ pts, g, m, P, V, cx, cy, cz, age: -.7, rise: 1, kk: B.mode === 'walk' ? 1 : kk });
    }
    function stepFw(dt) {
      fwT += dt; while (fwq.length && fwq[0] <= fwT) { fwq.shift(); launch(); }
      for (let q = fws.length - 1; q >= 0; q--) { const f = fws[q]; f.age += dt;
        if (f.age < 0) { const k = (f.age + .7) / .7, y = f.cy * k; for (let i = 0; i < f.V.length; i++) { f.P[i * 3] = f.cx; f.P[i * 3 + 1] = y; f.P[i * 3 + 2] = f.cz; } f.m.opacity = 1; f.m.size = .7; }
        else { const t = f.age; if (t > 1.8) { B.scene.remove(f.pts); f.g.dispose(); f.m.dispose(); fws.splice(q, 1); continue; } f.m.size = 1.5 * f.kk; f.m.opacity = Math.max(0, 1 - t / 1.8); for (let i = 0; i < f.V.length; i++) { const v = f.V[i], d = Math.min(t, 1.8); f.P[i * 3] = f.cx + v[0] * d * .8 * f.kk; f.P[i * 3 + 1] = f.cy + v[1] * d * .8 * f.kk - 4.5 * d * d; f.P[i * 3 + 2] = f.cz + v[2] * d * .8 * f.kk; } }
        f.g.attributes.position.needsUpdate = true; }
    }
    B.tbtn('煙火', () => B.fireworks(5), 's3-more');
    B.update = function () {
      const st = opt.state(); B.st = st;
      { const nd = U.map((u, i) => !!(st.units[i] && st.units[i].done)); if (B._pd && nd.some((d, i) => d && !B._pd[i])) B.fireworks(6); B._pd = nd; }
      U.forEach((u, i) => { const L = unitLb[i]; if (!L) return; const s = st.units[i] || {}; L.el.classList.toggle('done', !!s.done); L.el.querySelector('b').textContent = s.done ? '✓' : String(i + 1).padStart(2, '0'); L.el.querySelector('span').textContent = shortTitle(i); L.el.setAttribute('aria-label', (i + 1) + ' ' + shortTitle(i) + (s.done ? '，已蓋章' : '')); if (flagMeshes[i]) flagMeshes[i].material.color.set(s.done ? '#35b36b' : '#c9b8a0'); });
    };
    /* 面板與對話 */
    const ui = B.ui; ui.innerHTML = '<div class="s3-sheet" hidden></div><div class="s3-ctx" hidden></div><div class="s3-bubble" hidden></div><div class="s3-joy" hidden><i></i></div><button type="button" class="s3-b s3-jump" hidden>跳</button><div class="s3-mapw" hidden><canvas class="s3-map" width="120" height="120" aria-label="小島地圖"></canvas><span class="s3-mapc">地圖</span></div>';
    const sheet = ui.querySelector('.s3-sheet'), ctx = ui.querySelector('.s3-ctx'), bub = ui.querySelector('.s3-bubble'), joy = ui.querySelector('.s3-joy'), jumpB = ui.querySelector('.s3-jump'), mapw = ui.querySelector('.s3-mapw'), mapc = ui.querySelector('.s3-map');
    /* 可互動物件的發亮外框：滑鼠移上去、打開面板、或走近時亮起 */
    const boxOf = id => {   // [中心x, 底y, 中心z, 寬, 高, 深]
      if (typeof id === 'number') { const f = info[id]; return f ? [f.x + .5, 0, f.z + .5, f.hw * 2 + 1, f.top + 2, f.hw * 2 + 1] : null; }
      if (id === 'tower') return [LAY.tower.x + .5, 0, LAY.tower.z + .5, 7, tb.top + 2, 7];
      if (id === 'lab') return [LAY.lab.x + .5, 0, LAY.lab.z + .5, 7, lh.top + 2, 7];
      if (id === 'stamp') return STP ? [STP.x + .5, 0, STP.z + .5, 6, 5, 5] : null;
      if (id === 'xmas') return B.xmasAt ? [B.xmasAt[0] + .5, 0, B.xmasAt[1] + .5, 7, 13, 7] : null;
      if (typeof id === 'string' && id.indexOf('npc') === 0) { const n = npcs[+id.slice(3)]; return n ? [n.x, 0, n.z, 1.2, 2.3, 1.2] : null; }
      return null;
    };
    const HLC = '#ffe27a', hlg = new T.Group(); hlg.visible = false; B.scene.add(hlg);
    const hlFill = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: HLC, transparent: true, opacity: .16, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
    const hlEdgeM = new T.MeshBasicMaterial({ color: HLC, transparent: true, opacity: .95, depthTest: false, fog: false }), hlEdges = [], hlDim = [1, 1, 1];
    for (let k = 0; k < 12; k++) { const m = new T.Mesh(new T.BoxGeometry(1, 1, 1), hlEdgeM); m.renderOrder = 50; hlg.add(m); hlEdges.push(m); }   // 12 條粗邊框（線條在 WebGL 只有 1px，太細）
    hlg.add(hlFill);
    function hlEdgeLayout(w, h, d, th) {
      let k = 0; [-1, 1].forEach(sy => [-1, 1].forEach(sz => { const m = hlEdges[k++]; m.scale.set(w + th, th, th); m.position.set(0, sy * h / 2, sz * d / 2); }));
      [-1, 1].forEach(sx => [-1, 1].forEach(sz => { const m = hlEdges[k++]; m.scale.set(th, h + th, th); m.position.set(sx * w / 2, 0, sz * d / 2); }));
      [-1, 1].forEach(sx => [-1, 1].forEach(sy => { const m = hlEdges[k++]; m.scale.set(th, th, d + th); m.position.set(sx * w / 2, sy * h / 2, 0); }));
    }
    let hlId = null, sheetId = null, photoOn = false;
    function hlSet(id) {
      if (id === hlId) return; const b = id == null ? null : boxOf(id);
      if (!b) { hlId = null; hlg.visible = false; return; }
      hlId = id; hlg.position.set(b[0], b[1] + b[4] / 2, b[2]); hlDim[0] = b[3] + .35; hlDim[1] = b[4] + .35; hlDim[2] = b[5] + .35; hlFill.scale.set(hlDim[0], hlDim[1], hlDim[2]);
    }
    const closeSheet = () => { sheet.hidden = true; bub.hidden = true; sheetId = null; if (B.mode !== 'walk') hlSet(null); };
    function openSheet(id) {
      sheetId = id; hlSet(id);
      if (id === 'xmas') return xmasSheet();
      if (id === 'stamp') return stampSheet();
      bub.hidden = true; sheet.hidden = false;
      if (EN[id]) { const e = EN[id]; sheet.innerHTML = '<div class="s3-sh-h"><b>' + esc(e.title) + '</b><button type="button" class="x" aria-label="關閉">×</button></div><p>' + esc(e.text) + '</p><div class="acts">' + e.btns.map((b, k) => '<button class="btn ' + (k ? 'alt' : 'hot') + '" data-a="' + b[0] + '">' + esc(b[1]) + '</button>').join('') + '</div>'; }
      else if (id === 'tower') { const s = B.st.tower; sheet.innerHTML = '<div class="s3-sh-h"><b>會考塔</b><button type="button" class="x" aria-label="關閉">×</button></div><p>已爬 ' + s.cleared + '/' + s.total + ' 層。每層 5 題，答對 4 題往上爬。</p><div class="acts"><button class="btn hot" data-a="tower">去爬塔</button></div>'; }
      else if (id === 'lab') { sheet.innerHTML = '<div class="s3-sh-h"><b>' + esc(cfg.lab.name) + '</b><button type="button" class="x" aria-label="關閉">×</button></div><p>' + esc(cfg.lab.desc) + '</p><div class="acts"><button class="btn hot" data-a="lab">開始實驗</button></div>'; }
      else { const u = U[id], s = B.st.units[id] || {}; sheet.innerHTML = '<div class="s3-sh-h"><b>' + String(id + 1).padStart(2, '0') + '　' + esc(shortTitle(id)) + '</b><button type="button" class="x" aria-label="關閉">×</button></div><p>' + esc(cfg.chapters[u.ch][0]) + '　例題答對 ' + (s.right || 0) + '/' + (s.total || 0) + (s.done ? '　已蓋章' : '') + '</p><div class="acts"><button class="btn" data-a="quiz">例題 5 題</button><button class="btn alt" data-a="practice" ' + (u.cons.length ? '' : 'disabled') + '>' + (u.cons.length ? '練習' : '練習建置中') + '</button><button class="btn alt" data-a="talk">和' + esc(u.who[0]) + '聊聊</button>' + ((window.UNIT_INFO && UNIT_INFO[cfg.K] && UNIT_INFO[cfg.K][u.k]) ? '<button class="btn alt" data-a="info">重點與迷思</button><button class="btn alt" data-a="ulab">小實驗</button>' : '') + '</div>'; }
      sheet.querySelector('.x').onclick = closeSheet; sheet.querySelectorAll('[data-a]').forEach(b => b.onclick = () => act(id, b.dataset.a));
    }
    /* 蓋章台：護照面板；單元章拿到後，要在這裡親手蓋（蓋章次數也算進任務本） */
    function stampSheet(fresh) {
      bub.hidden = true; sheet.hidden = false;
      const d = MI.S.get('pad.' + cfg.K); d.s = d.s || {};
      const done = U.map((u, i) => !!(B.st.units[i] && B.st.units[i].done)), pend = done.map((v, i) => v && !d.s[i] ? i : -1).filter(i => i >= 0), got = done.filter((v, i) => v && d.s[i]).length, tot = done.filter(Boolean).length;
      const circ = U.map((u, i) => '<i class="' + (done[i] ? (d.s[i] ? 's' : 'p') : '') + (fresh === i ? ' new' : '') + '" title="' + esc(shortTitle(i)) + '">' + (i + 1) + '</i>').join('');
      sheet.innerHTML = '<div class="s3-sh-h"><b>蓋章台</b><button type="button" class="x" aria-label="關閉">×</button></div><p>護照已蓋 ' + got + '/' + U.length + ' 個章。' + (pend.length ? '有 ' + pend.length + ' 個單元章等著你蓋。' : tot < U.length ? '完成單元例題（5 題過關）拿到章，回來這裡蓋。' : '護照蓋滿了。') + '</p><div class="stp">' + circ + '</div>' + (pend.length ? '<div class="acts"><button class="btn hot" data-s="1">蓋章（待蓋 ' + pend.length + ' 個）</button></div>' : '');
      sheet.querySelector('.x').onclick = closeSheet;
      const bt = sheet.querySelector('[data-s]'); if (bt) bt.onclick = () => { const i = pend[0]; d.s[i] = 1; MI.S.set('pad.' + cfg.K, d); try { const x = AU.ctx; if (x && AU.want) { const t = x.currentTime; AU.note(150, t, .18, .5, 'sine', { atk: .004, rev: 0 }); AU.note(92, t, .26, .45, 'sine', { atk: .004, rev: 0 }); } } catch (e) { } if (pend.length === 1) B.fireworks(3); MI.fire(); stampSheet(i); };
    }
    /* 聖誕樹佈置（12 月；答題得到裝飾，玩家自己掛） */
    const XS = opt.xmas, xg = new T.Group(), xTw = [], GIFT = []; B.scene.add(xg); let xTier = 0, xStar = null, xSpk = null, xBeam = null, xBc = null, GOALN = 30;
    if (XS && B.xmasAt) {
      const tx = B.xmasAt[0], tz = B.xmasAt[1];
      [[4, 1], [-4, -1], [1, -4], [-1, 4], [4, -3], [-4, 3], [3, 4], [-3, -4]].forEach(p => { const x = tx + p[0], z = tz + p[1]; if (G.get(x, -1, z) === BID.grass && !G.solid(x, 0, z)) GIFT.push([x, 0, z]); });
      GOALN = Math.max(3, Math.min(30, xmasSlots.length + GIFT.length));
      const pk = new T.Mesh(new T.BoxGeometry(7, 13, 7), new T.MeshBasicMaterial({ visible: false })); pk.position.set(tx + .5, 6, tz + .5); pk.userData.id = 'xmas'; B.pick.push(pk); B.scene.add(pk);
      B.addLabel('xmas', '<b>樹</b><span>聖誕樹</span>', 'unit sp', new T.Vector3(tx + .5, 12.5, tz + .5), id2 => B.onPick(id2));
    }

    /* 聖誕老公公（會考塔島） */
    if (opt.santa && XS) {
      const tx = B.xmasAt ? B.xmasAt[0] : 5, tz = B.xmasAt ? B.xmasAt[1] : 5, tl = Math.hypot(tx, tz) || 1, ux = -tx / tl, uz = -tz / tl; let sp = null;
      for (let rr = 4.5; rr <= 7 && !sp; rr += .5) for (let a = -6; a <= 6 && !sp; a++) { const an = Math.atan2(uz, ux) + a * .35, x = Math.floor(tx + Math.cos(an) * rr), z = Math.floor(tz + Math.sin(an) * rr); if (G.get(x, -1, z) !== BID.grass || G.solid(x, 0, z) || G.solid(x, 1, z) || hasOcc(occ, x, z, 1, 1) || GIFT.some(q => Math.hypot(q[0] - x, q[2] - z) < 1.6)) continue; sp = [x + .5, z + .5]; }
      if (sp) {
        const R = '#d92b2b', W = '#ffffff', lk = { skin: '#f2cba7', hair: W, shirt: R, pants: R, hat: false };
        const specs = personSpecs(lk).concat([['b', 0, 1.3, .2, .54, .26, .2, W], ['b', 0, 1.56, .27, .3, .06, .04, W], ['b', 0, .95, 0, .66, .1, .34, '#222222'], ['b', 0, .95, .17, .16, .1, .04, '#e8b04a'], ['b', 0, .66, 0, .66, .08, .34, W],
          ['b', 0, 1.88, 0, .64, .12, .64, W], ['b', 0, 2.0, -.02, .5, .2, .5, R], ['b', 0, 2.2, -.05, .34, .18, .34, R], ['b', 0, 2.38, -.1, .16, .16, .16, W], ['b', -.42, .66, 0, .22, .1, .26, W], ['b', .42, .66, 0, .22, .1, .26, W], ['b', 0, .5, -.34, .5, .6, .3, '#8a5a30'], ['b', 0, 1.0, -.34, .3, .14, .2, '#8a5a30']]);
        const nb = new Buf(900); nb.specs(specs, [0, 0, 0], 0); const m = nb.mesh(MAT); m.castShadow = true; const gr = new T.Group(); gr.add(m); gr.position.set(sp[0], 0, sp[1]); const ry = Math.atan2(ux, uz); gr.rotation.y = ry; gr.userData.base = ry; B.scene.add(gr);
        const pk = new T.Mesh(new T.BoxGeometry(1.4, 2.6, 1.4), new T.MeshBasicMaterial({ visible: false })); pk.position.set(sp[0], 1.3, sp[1]); pk.userData.id = 'npc900'; B.pick.push(pk); B.scene.add(pk); npcs[900] = { g: gr, x: sp[0], z: sp[1], i: 900, ph: 0 };
        B.addLabel('santa', '<b>公</b><span>' + esc(opt.santa.name) + '</span>', 'unit sp', new T.Vector3(sp[0], 3.7, sp[1]), () => B.onPick('npc900'));
      }
    }
    /* 擬真聖誕樹：佈置滿後解鎖，和方塊樹共用同一組掛點，可以互相切換 */
    const XR = new T.Group(); B.scene.add(XR); XR.visible = false; const xRL = []; let xRealBuilt = false, xAnim = null, xRStar = null;
    const liteQ = !!(window.Scene3D && Scene3D.lite), tierDef = [[1.8, 3.7, 3.3], [3.2, 3.15, 3.0], [4.6, 2.55, 2.8], [6.0, 1.95, 2.6], [7.3, 1.3, 2.5]];
    const rAt = y => { let r = 0; tierDef.forEach(([y0, R, h]) => { if (y >= y0 && y <= y0 + h) r = Math.max(r, R * (1 - (y - y0) / h)); }); return r; }, rY = y => 2.4 + (y - 2) * .95;
    const xIsReal = () => { if (!XS) return false; const d = XS.get(); return !!(d.cleared && d.style === 'real'); };
    /* 擬真聖誕樹的樹色（五種）；亮色樹（銀白、粉紅、金黃）自動換成深藍夜空 */
    const TCOL = {
      green: ['森林綠', ['#2c7a44', '#2f8449', '#348e4e', '#38985a', '#3ea35f'], '#3ea35f'],
      white: ['銀白', ['#f4f7fa', '#eaf0f5', '#e0e8ef', '#eaf0f5', '#f4f7fa'], '#eef3f7'],
      pink: ['粉紅', ['#f6bcd3', '#f2aac8', '#ee98bd', '#f2aac8', '#f6bcd3'], '#f2aac8'],
      blue: ['冰藍', ['#4a86d6', '#4079c8', '#376cb8', '#4079c8', '#4a86d6'], '#4079c8'],
      gold: ['金黃', ['#ecd062', '#e6c44e', '#dfb93f', '#e6c44e', '#ecd062'], '#e6c44e']
    }, TBRIGHT = { white: 1, pink: 1, gold: 1 }, xRT = [];
    function applyColor() { const d = XS ? XS.get() : null, k = d && TCOL[d.tcol] ? d.tcol : null; xRT.forEach((m, i) => m.material.color.set(k ? TCOL[k][1][i] : m.userData.def)); }
    function updateSky() { const d = XS ? XS.get() : null, want = cfg.K === 'P' || !!(d && xIsReal() && TBRIGHT[d.tcol] && d.night !== false); if (want !== !!B.skyNight) { B.skyNight = want; B.applyTod(); } }
    function xColor(k) {
      const d = XS.get(); if (!d.cleared) return '佈置滿 ' + GOALN + ' 件，解鎖擬真聖誕樹後才能換樹色。';
      const reset = d.tcol === k, chStyle = !xIsReal(); if (reset) delete d.tcol; else d.tcol = k; if (chStyle) d.style = 'real';
      XS.save(d); applyColor(); if (chStyle) { renderXmas(); applyStyle(true); } updateSky();
      return reset ? '樹色回到島嶼預設。' : '樹色換成「' + TCOL[k][0] + '」。' + (TBRIGHT[k] && d.night !== false ? '亮色樹搭配深藍夜空。' : '');
    }
    function xNight() { const d = XS.get(); if (!d.cleared) return ''; d.night = d.night === false ? true : false; XS.save(d); updateSky(); return d.night === false ? '夜空自動已關閉。' : '亮色樹會自動換成深藍夜空。'; }
    function xTreeHtml(d) {
      const on = !!d.cleared, cur = TCOL[d.tcol] ? d.tcol : '', bright = on && TBRIGHT[cur] && xIsReal();
      return '<div class="s3-tc"><span>樹色</span>' + Object.keys(TCOL).map(k => '<button type="button" class="sw' + (cur === k ? ' on' : '') + '" data-t="' + k + '" style="background:' + TCOL[k][2] + '" aria-label="' + TCOL[k][0] + '" title="' + TCOL[k][0] + '" ' + (on ? '' : 'disabled') + '></button>').join('') + (on ? '' : '<small>解鎖擬真樹後可換色</small>') + '</div>'
        + (bright ? '<div class="acts"><button type="button" class="btn alt" data-x="night">深藍夜空：' + (d.night === false ? '關' : '開') + '</button></div>' : '');
    }
    function buildReal() {
      if (xRealBuilt || !B.xmasAt) return; xRealBuilt = true; const th = XM[cfg.K] || XM.A, snow = !!th.snow, seg = liteQ ? 10 : 18; XR.position.set(B.xmasAt[0] + .5, 0, B.xmasAt[1] + .5);
      const trunk = new T.Mesh(new T.CylinderGeometry(.45, .6, 2.4, 10), new T.MeshLambertMaterial({ color: '#6b4a2b' })); trunk.position.y = 1.2; trunk.castShadow = true; XR.add(trunk);
      tierDef.forEach(([y0, R, h], i) => {
        const g = new T.ConeGeometry(R, h, seg, 1, false), pa = g.attributes.position;
        for (let v = 0; v < pa.count; v++) { const x = pa.getX(v), y = pa.getY(v), z = pa.getZ(v); if (y < -h / 2 + .01) { const a = Math.atan2(z, x); pa.setX(v, x * (1 + .06 * Math.sin(a * 6 + i))); pa.setZ(v, z * (1 + .06 * Math.sin(a * 6 + i))); pa.setY(v, y - .14 * (.5 + .5 * Math.sin(a * 6 + i))); } }
        g.computeVertexNormals();
        const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: snow ? ['#cfe6f3', '#bcd9ec', '#aacce4', '#bcd9ec', '#cfe6f3'][i] : ['#2c7a44', '#2f8449', '#348e4e', '#38985a', '#3ea35f'][i] })); m.position.y = y0 + h / 2; m.castShadow = true; XR.add(m); m.userData.def = m.material.color.getHex(); xRT.push(m);
        const cap = new T.Mesh(new T.ConeGeometry(R * .36 + .03, h * .36, seg), new T.MeshLambertMaterial({ color: '#f6fafc' })); cap.position.y = y0 + h * (1 - .18) + .02; XR.add(cap);
      });
      [0, 1].forEach(q => { const pts = []; for (let k = 0; k <= 80; k++) { const f = k / 80, y = 2.3 + f * 6.6, a = f * Math.PI * 2 * 4.2 + q * Math.PI, r = rAt(y) * 1.02 + .06; pts.push(new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)); } XR.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), liteQ ? 60 : 120, .07, 5, false), new T.MeshPhongMaterial({ color: q ? th.o[1] : '#f2c14e', shininess: 90, emissive: '#3a2a00' }))); });
      { const LC = [th.o[0], th.o[1], '#fff1a0', th.o[2], '#ffffff'], N = liteQ ? 22 : 36, tex = glowTexture(); for (let i = 0; i < N; i++) { const f = (i + .5) / N, y = 2.4 + f * 6.4, a = f * Math.PI * 2 * 5 + .6, r = rAt(y) * 1.03 + .16, col = LC[i % LC.length], lm = new T.Mesh(new T.SphereGeometry(.16, 8, 6), new T.MeshBasicMaterial({ color: col })); lm.position.set(Math.cos(a) * r, y, Math.sin(a) * r); XR.add(lm); const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, fog: false })); sp.scale.set(2, 2, 1); sp.position.copy(lm.position); sp.visible = false; XR.add(sp); xRL.push({ m: lm, s: sp, ph: i * 1.1 }); } }
      { const sh = new T.Shape(); for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? .45 : 1.0, x = Math.cos(a) * r, y = Math.sin(a) * r; if (k) sh.lineTo(x, y); else sh.moveTo(x, y); } sh.closePath(); const sg = new T.ExtrudeGeometry(sh, { depth: .35, bevelEnabled: false }); sg.translate(0, 0, -.175); xRStar = new T.Mesh(sg, new T.MeshPhongMaterial({ color: '#ffd45a', emissive: '#a87400', shininess: 100 })); xRStar.position.y = 10.5; XR.add(xRStar); }
      const rib = new T.MeshLambertMaterial({ color: '#f4f4f2' });
      [[3, 2], [-3, 3], [2, -3], [-3, -2]].forEach((p, q) => { const bm = new T.MeshLambertMaterial({ color: th.o[q % 3] }), a = new T.Mesh(new T.BoxGeometry(1, 1, 1), bm), b = new T.Mesh(new T.BoxGeometry(.7, .7, .7), new T.MeshLambertMaterial({ color: th.o[(q + 1) % 3] })), r1 = new T.Mesh(new T.BoxGeometry(1.04, 1.04, .2), rib), r2 = new T.Mesh(new T.BoxGeometry(.2, 1.04, 1.04), rib), r3 = new T.Mesh(new T.BoxGeometry(.74, .74, .16), rib);
        a.position.set(p[0], .5, p[1]); b.position.set(p[0], 1.35, p[1]); r1.position.copy(a.position); r2.position.copy(a.position); r3.position.copy(b.position); [a, b, r1, r2, r3].forEach(m => { m.castShadow = true; XR.add(m); }); });
    }
    function applyStyle(anim) {
      const real = xIsReal(); if (real) { buildReal(); applyColor(); } updateSky();
      xAnim = anim ? { t0: performance.now(), real } : null;
      if (anim) { XR.visible = true; tvp.visible = true; } else { XR.visible = real; tvp.visible = !real; XR.scale.setScalar(1); tvp.scale.setScalar(1); }
      B.glows = wg.concat(real ? [] : tg); tg.forEach(sp => { sp.visible = !real && !!B._lamp; sp.material.opacity = B._lamp ? .85 : 0; });
    }
    function renderXmas() {
      if (!XS || !B.xmasAt) return; while (xg.children.length) xg.remove(xg.children[0]); xTw.length = 0;
      const d = XS.get(), th = XM[cfg.K] || XM.A, tx = B.xmasAt[0], tz = B.xmasAt[1], cube = (w, h, mat, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, w), mat); m.position.set(x, y, z); m.castShadow = true; xg.add(m); return m; }, real = xIsReal();
      applyStyle(false); wishTags(d);
      d.placed.forEach((p, n) => {
        const si = p[0], type = p[1], col = th.o[p[2] % 3];
        if (type === 'gift') { const q = GIFT[si]; if (!q) return; cube(.9, .9, new T.MeshLambertMaterial({ color: col }), q[0] + .5, .45, q[2] + .5); cube(.94, .22, new T.MeshLambertMaterial({ color: '#ffffff' }), q[0] + .5, .5, q[2] + .5); return; }
        const q = xmasSlots[si]; if (!q) return; const dx = q[0] - tx, dz = q[2] - tz, l = Math.hypot(dx, dz) || 1;
        let x = q[0] + .5 + dx / l * .55, y = q[1] + .5, z = q[2] + .5 + dz / l * .55;
        if (real) { const a = Math.atan2(dz, dx), ry = rY(q[1]), r = rAt(ry) + .14; x = tx + .5 + Math.cos(a) * r; y = ry; z = tz + .5 + Math.sin(a) * r; }
        if (type === 'ball') { if (real) { const m = new T.Mesh(new T.SphereGeometry(.4, 14, 10), new T.MeshPhongMaterial({ color: col, shininess: 90, specular: '#ffffff' })); m.position.set(x, y, z); m.castShadow = true; xg.add(m); } else cube(.78, .78, new T.MeshLambertMaterial({ color: col }), x, y, z); }
        else { const m = real ? new T.Mesh(new T.SphereGeometry(.3, 10, 8), new T.MeshBasicMaterial({ color: '#fff1a0' })) : cube(.62, .62, new T.MeshBasicMaterial({ color: '#fff1a0' }), x, y, z), sp = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(), color: '#ffe9a0', transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, fog: false })); if (real) { m.position.set(x, y, z); xg.add(m); } sp.scale.set(2.6, 2.6, 1); sp.position.set(x, y, z); sp.visible = false; xg.add(sp); xTw.push({ m, s: sp, ph: n * 1.7 }); }
      });
      const n = d.placed.length, t1 = Math.round(GOALN / 3), t2 = Math.round(GOALN * 2 / 3); xTier = n >= GOALN ? 3 : n >= t2 ? 2 : n >= t1 ? 1 : 0; xStar = xSpk = xBeam = xBc = null;
      const topY = real ? 10.9 : 11.2, cx0 = tx + .5, cz0 = tz + .5;
      { const LC = [th.o[0], th.o[1], '#fff1a0', th.o[2], '#ffffff'], RR = [3, 3, 2, 2, 1, 1, 0]; if (!real) for (let i = 0; i < 18; i++) { const k = i % 7, a = i * 2.4, q = RR[k] + .75, lx = cx0 + Math.cos(a) * q, lz = cz0 + Math.sin(a) * q, ly = 2.6 + k; const lm = new T.Mesh(new T.BoxGeometry(.42, .42, .42), new T.MeshBasicMaterial({ color: LC[i % LC.length] })); lm.position.set(lx, ly, lz); xg.add(lm); const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(), color: LC[i % LC.length], transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, fog: false })); sp.scale.set(2.2, 2.2, 1); sp.position.set(lx, ly, lz); sp.visible = false; xg.add(sp); xTw.push({ m: lm, s: sp, ph: i * 1.3 }); }
        xBc = new T.Mesh(new T.CylinderGeometry(.28, .5, 30, 10, 1, true), new T.MeshBasicMaterial({ color: '#ffd966', transparent: true, opacity: .32, depthWrite: false, side: T.DoubleSide, fog: false })); xBc.position.set(cx0, topY + 15, cz0); xg.add(xBc); }
      if (xTier >= 0) { xStar = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(), color: '#ffe08a', transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .9, fog: false })); xStar.scale.set(4.5, 4.5, 1); xStar.position.set(cx0, topY, cz0); xg.add(xStar); }
      if (xTier >= 2) { const N = 70, pa = new Float32Array(N * 3), r3 = rng(5); for (let i = 0; i < N; i++) { const a = r3() * PI * 2, rr = 2 + r3() * 3.2; pa[i * 3] = Math.cos(a) * rr; pa[i * 3 + 1] = 1.5 + r3() * 9.5; pa[i * 3 + 2] = Math.sin(a) * rr; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pa, 3)); xSpk = new T.Points(g, new T.PointsMaterial({ color: th.o[1], size: .9, map: dotTexture(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); xSpk.position.set(cx0, 0, cz0); xSpk.frustumCulled = false; xg.add(xSpk); }
      if (xTier >= 3) { xBeam = new T.Mesh(new T.CylinderGeometry(.35, 1.1, 36, 12, 1, true), new T.MeshBasicMaterial({ color: '#fff0b0', transparent: true, opacity: .35, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); xBeam.position.set(cx0, topY + 18, cz0); xg.add(xBeam); }
    }
    /* 願望卡：只能從現成的句子挑（不能打字），最多 3 張；資料存在自己的聖誕樹資料裡，只有本人和老師看得到 */
    const WISH = [
      { n: '學習', l: [['w1', '我想把數學學得更好'], ['w2', '希望這次考試進步'], ['w3', '我想每天練一題'], ['w4', '我想少粗心一點'], ['w5', '我想看懂函數和圖形'], ['w12', '我想變得更有自信']] },
      { n: '班級', l: [['w6', '希望全班都進步'], ['w7', '希望大家都開心'], ['w8', '希望同學互相幫忙']] },
      { n: '祝福', l: [['w9', '希望大家平安健康'], ['w10', '希望寒假過得開心'], ['w11', '謝謝老師的教導']] }
    ], WISH_T = {}; WISH.forEach(g => g.l.forEach(q => { WISH_T[q[0]] = q[1]; })); let wishOpen = false;
    function xWish(code) {
      const d = XS.get(), W = (d.wishes || []).filter(id => WISH_T[id]);
      if (code === 'open') { wishOpen = true; return ''; } if (code === 'close') { wishOpen = false; return ''; }
      if (code.indexOf('del') === 0) { W.splice(+code.slice(3), 1); d.wishes = W; XS.save(d); renderXmas(); return '取下一張願望卡。'; }
      if (WISH_T[code] && W.length < 3 && !W.includes(code)) { W.push(code); d.wishes = W; XS.save(d); wishOpen = false; renderXmas(); return '願望卡掛上樹了：' + WISH_T[code]; }
      return '';
    }
    function xWishHtml(d) {
      const W = (d.wishes || []).filter(id => WISH_T[id]);
      let h = '<div class="s3-wh"><div class="h"><b>願望卡</b><span>' + W.length + ' / 3</span></div>' + (W.length ? '<div class="ws">' + W.map((id, i) => '<span class="wc">' + esc(WISH_T[id]) + '<button type="button" data-w="del' + i + '" aria-label="取下這張願望卡">×</button></span>').join('') + '</div>' : '<small>選一句話掛在樹上，只有你和老師看得到。</small>');
      if (wishOpen && W.length < 3) h += '<div class="wp">' + WISH.map(g => '<div class="g"><small>' + g.n + '</small>' + g.l.map(q => '<button type="button" class="btn alt" data-w="' + q[0] + '"' + (W.includes(q[0]) ? ' disabled' : '') + '>' + esc(q[1]) + '</button>').join('') + '</div>').join('') + '<button type="button" class="btn alt" data-w="close">不掛了</button></div>';
      else if (W.length < 3) h += '<div class="acts"><button type="button" class="btn alt" data-w="open">掛一張願望卡</button></div>';
      return h + '</div>';
    }
    function wishTags(d) {   // 樹上的小卡片（只有顏色，沒有字）
      const W = (d.wishes || []).filter(id => WISH_T[id]), cols = ['#ffd45a', '#ff9fb5', '#9fd8ff'];
      W.forEach((id, i) => { const y = 3.4 + i * 1.9, a = 1 + i * 2.2, r = rAt(y) + .3, g = new T.Group(), card = new T.Mesh(new T.BoxGeometry(.62, .84, .08), new T.MeshLambertMaterial({ color: cols[i % 3] })), rb = new T.Mesh(new T.BoxGeometry(.16, .16, .1), new T.MeshLambertMaterial({ color: '#d94a4a' }));
        rb.position.y = .5; g.add(card, rb); g.position.set(B.xmasAt[0] + .5 + Math.cos(a) * r, y, B.xmasAt[1] + .5 + Math.sin(a) * r); g.rotation.y = PI / 2 - a; xg.add(g); });
    }
    function stepXm(t) { if (xAnim) { const k = Math.min(1, (performance.now() - xAnim.t0) / 900), e = k * k * (3 - 2 * k), a = xAnim.real ? e : 1 - e; XR.scale.setScalar(Math.max(.001, a)); tvp.scale.setScalar(Math.max(.001, 1 - a)); if (k >= 1) { XR.visible = xAnim.real; tvp.visible = !xAnim.real; XR.scale.setScalar(1); tvp.scale.setScalar(1); xAnim = null; } } if (xRStar && XR.visible) xRStar.rotation.y = t * .8; if (xRL.length && XR.visible) { const nt2 = B.tod === 'night' || B.tod === 'dusk'; xRL.forEach(o => { o.m.scale.setScalar(1 + .16 * Math.sin(t * 3 + o.ph)); o.s.visible = nt2; o.s.material.opacity = .5 + .3 * Math.sin(t * 3 + o.ph); }); } if (xStar) { const k = 1 + .12 * Math.sin(t * 2.2); xStar.scale.set(4.5 * k, 4.5 * k, 1); } if (xSpk) { xSpk.rotation.y = t * .35; xSpk.position.y = Math.sin(t * .9) * .4; } if (xBeam) xBeam.material.opacity = .28 + .1 * Math.sin(t * 1.7); if (xBc) xBc.material.opacity = .26 + .12 * Math.sin(t * 2.1); if (!xTw.length) return; const nt = B.tod === 'night' || B.tod === 'dusk'; xTw.forEach(o => { o.m.scale.setScalar(1 + .14 * Math.sin(t * 3 + o.ph)); o.s.visible = nt; o.s.material.opacity = .5 + .3 * Math.sin(t * 3 + o.ph); }); }
    function xPut(type) {
      const d = XS.get(); if (!d.inv[type]) return '背包裡沒有這個裝飾。';
      const used = new Set(d.placed.filter(p => (p[1] === 'gift') === (type === 'gift')).map(p => p[0])), pool = (type === 'gift' ? GIFT : xmasSlots).map((_, i) => i).filter(i => !used.has(i));
      if (!pool.length) return type === 'gift' ? '樹下已經放滿禮物了。' : '樹上已經掛滿了。';
      d.inv[type]--; d.placed.push([pool[Math.floor(Math.random() * pool.length)], type, Math.floor(Math.random() * 3)]); XS.save(d); renderXmas();
      if (d.placed.length === GOALN) { d.cleared = true; d.style = 'real'; XS.save(d); B.fireworks(8); renderXmas(); applyStyle(true); const xr = xRank(); return '目標達成。聖誕樹佈置完成，變身成擬真聖誕樹，沖天光柱亮起。' + (xr && xr.rank >= 1 && xr.rank <= 3 ? '你是本班第 ' + xr.rank + ' 位完成，獲得稱號「' + xr.title + '」！' : '你獲得稱號「聖誕樹設計師」。') + '你可以隨時在這裡切換樹的樣式。'; }
      if (d.placed.length % 5 === 0) { B.fireworks(3); return '掛好了，已經佈置 ' + d.placed.length + ' 件，放煙火慶祝。'; } return '掛好了。';
    }
    function xStyle() { const d = XS.get(); if (!d.cleared) return '佈置滿 ' + GOALN + ' 件才能解鎖擬真聖誕樹。'; d.style = xIsReal() ? 'block' : 'real'; XS.save(d); renderXmas(); applyStyle(true); return d.style === 'real' ? '變成擬真聖誕樹。' : '變回方塊聖誕樹。'; }
    function xTake() { const d = XS.get(), p = d.placed.pop(); if (!p) return '樹上還沒有裝飾。'; d.inv[p[1]]++; XS.save(d); renderXmas(); return '取下一件，放回背包。'; }
    function xRank() { try { const b = window.MS && MS.bridge; return b && b.xmasRank ? b.xmasRank() : null; } catch (e) { return null; } }   // 內嵌在冒險者時才有本班排名；獨立開啟時沒有
    function xGoalHtml(d) {
      const xr = d.cleared ? xRank() : null, top = xr && xr.rank >= 1 && xr.rank <= 3, medal = top ? ['🥇', '🥈', '🥉'][xr.rank - 1] + ' ' : '';
      const n = d.placed.length, t1 = Math.round(GOALN / 3), t2 = Math.round(GOALN * 2 / 3), tr = (c, txt) => '<li class="' + (n >= c ? 'on' : '') + '">' + c + ' 件：' + txt + (n >= c ? '（已解鎖）' : '') + '</li>';
      return '<div class="s3-xg"><div class="h"><b>佈置目標</b><span>' + Math.min(n, GOALN) + ' / ' + GOALN + (d.cleared ? '　聖誕樹設計師' : '') + '</span></div>' + (top ? '<div class="s3-xt">' + medal + '本班第 ' + xr.rank + ' 位完成，稱號「' + esc(xr.title) + '」</div>' : '') + '<div class="s3-xp"><i style="width:' + Math.min(100, n / GOALN * 100).toFixed(0) + '%"></i></div><ul>' + tr(t1, '樹頂星光') + tr(t2, '星塵繞樹') + tr(GOALN, '沖天光柱與煙火') + '</ul></div>';
    }
    function xmasSheet(msg) {
      bub.hidden = true; sheet.hidden = false; const d = XS.get(), nm = XS.names || {};
      sheet.innerHTML = '<div class="s3-sh-h"><b>聖誕樹</b><button type="button" class="x" aria-label="關閉">×</button></div><p>背包：彩球 ' + d.inv.ball + '　小燈 ' + d.inv.lamp + '　禮物 ' + d.inv.gift + '　已佈置 ' + d.placed.length + ' 件<br>' + (msg ? '<b>' + esc(msg) + '</b>' : '答對數學題可以獲得新的裝飾，再回來掛上去。') + '</p>' + xGoalHtml(d) + '<div class="acts">' + [['ball', '掛彩球'], ['lamp', '掛小燈'], ['gift', '放禮物']].map(a => '<button type="button" class="btn" data-x="' + a[0] + '" ' + (d.inv[a[0]] ? '' : 'disabled') + '>' + a[1] + '</button>').join('') + '<button type="button" class="btn alt" data-x="take" ' + (d.placed.length ? '' : 'disabled') + '>取下一件</button></div><div class="acts"><button type="button" class="btn alt" data-x="style" ' + (d.cleared ? '' : 'disabled') + '>' + (d.cleared ? (xIsReal() ? '換成方塊樹' : '換成擬真樹') : '佈置滿 ' + GOALN + ' 件，解鎖擬真聖誕樹') + '</button></div>' + xTreeHtml(d) + xWishHtml(d);
      sheet.querySelector('.x').onclick = closeSheet; sheet.querySelectorAll('[data-x]').forEach(b => b.onclick = () => xmasSheet(b.dataset.x === 'take' ? xTake() : b.dataset.x === 'style' ? xStyle() : b.dataset.x === 'night' ? xNight() : xPut(b.dataset.x))); sheet.querySelectorAll('[data-t]').forEach(b => b.onclick = () => xmasSheet(xColor(b.dataset.t))); sheet.querySelectorAll('[data-w]').forEach(b => b.onclick = () => xmasSheet(xWish(b.dataset.w)));
    }
    renderXmas();
    function act(id, a) { if (a === 'talk') { const t = opt.talk(id); showBubble(t.who, t.role, t.say); return; } if (B.full) B.exitFull(); closeSheet(); opt.onAction(id, a); }
    function showBubble(who, role, say) { bub.hidden = false; bub.innerHTML = '<div class="s3-bb-h"><b>' + esc(who) + '</b><span>' + esc(role) + '</span><button type="button" class="x" aria-label="關閉">×</button></div><div class="s3-bb-t">' + mathHtml(say) + '</div>'; bub.querySelector('.x').onclick = () => { bub.hidden = true; }; }
    B.onPick = id => {
      if (typeof id === 'string' && id.indexOf('npc') === 0) { const i = +id.slice(3); if (i < 900) openSheet(i); else { sheet.hidden = true; } const t = opt.talk(i); showBubble(t.who, t.role, t.say); return; }
      openSheet(id); if (typeof id === 'number' && !B.full && B.mode === 'orbit') { const f = info[id]; B.focus = { x: f.x * .5, z: f.z * .5 }; }
    };
    /* 走進島 */
    const player = new T.Group(), pl = { parts: {}, x: 0, y: 0, z: 0, vy: 0, yaw: 0, ph: 0, moving: false, ry: 0, ground: true };
    player.visible = false; B.scene.add(player);
    /* 玩家角色：帽子、披風、上衣顏色依「衣櫥」（成就與任務解鎖）重建 */
    function mkPlayer() {
      const W = (window.MI && MI.wearSpec) ? MI.wearSpec(isleCol) : { hat: 'hat0', cape: 'cape0', hatCol: '#ffffff', capeCol: null, shirt: isleCol };
      while (player.children.length) { const c = player.children[0]; player.remove(c); if (c.geometry) c.geometry.dispose(); }
      const o = { skin: '#f2cba7', hair: '#2b2420', shirt: W.shirt, pants: '#445a78' }, gd = '#e8b04a';
      const hat = { hat0: [['b', 0, 1.92, 0, .6, .14, .6, '#ffffff']], hat_none: [],
        hat_grad: [['b', 0, 1.88, 0, .5, .1, .5, W.hatCol], ['b', 0, 1.97, 0, .86, .06, .86, W.hatCol], ['b', .36, 1.82, 0, .05, .22, .05, gd]],
        hat_wiz: [['b', 0, 1.9, 0, .74, .08, .74, W.hatCol], ['b', 0, 2.04, 0, .5, .2, .5, W.hatCol], ['b', 0, 2.22, 0, .34, .18, .34, W.hatCol], ['b', 0, 2.4, 0, .18, .18, .18, gd]],
        hat_crown: [['b', 0, 1.9, 0, .58, .12, .58, W.hatCol], ['b', -.2, 2.02, -.2, .1, .14, .1, W.hatCol], ['b', .2, 2.02, -.2, .1, .14, .1, W.hatCol], ['b', -.2, 2.02, .2, .1, .14, .1, W.hatCol], ['b', .2, 2.02, .2, .1, .14, .1, W.hatCol], ['b', 0, 1.92, .3, .1, .08, .04, '#d92b2b']],
        hat_santa: [['b', 0, 1.86, 0, .66, .1, .66, '#ffffff'], ['b', 0, 1.99, 0, .56, .16, .56, W.hatCol], ['b', 0, 2.14, -.05, .4, .14, .4, W.hatCol], ['b', 0, 2.2, -.2, .14, .14, .14, '#ffffff']] }[W.hat] || [];
      const cape = W.capeCol ? [['b', 0, .92, -.2, .62, .92, .06, W.capeCol], ['b', 0, 1.36, -.14, .66, .14, .14, W.capeCol]] : [];
      const body = new Buf(55); body.specs([['b', 0, .7, 0, .62, .7, .3, o.shirt], ['b', 0, 1.4, 0, .5, .5, .5, o.skin], ['b', 0, 1.78, -.02, .54, .16, .54, o.hair], ['b', 0, 1.5, -.26, .54, .4, .06, o.hair], ['b', -.12, 1.56, .26, .1, .1, .04, '#2b2b2b'], ['b', .12, 1.56, .26, .1, .1, .04, '#2b2b2b']].concat(hat, cape));
      const bm = body.mesh(MAT); bm.castShadow = true; player.add(bm);
      const limb = (x, y, w, h, c) => { const pv = new T.Group(); pv.position.set(x, y, 0); const lb = new Buf(60 + x * 9); lb.spec(['b', 0, -h, 0, w, h, w + .04, c]); const m = lb.mesh(MAT); m.castShadow = true; pv.add(m); player.add(pv); return pv; };
      pl.parts.ll = limb(-.2, .7, .22, .7, o.pants); pl.parts.lr = limb(.2, .7, .22, .7, o.pants); pl.parts.al = limb(-.42, 1.38, .2, .66, o.shirt); pl.parts.ar = limb(.42, 1.38, .2, .66, o.shirt);
    }
    mkPlayer(); B.refreshWear = mkPlayer;
    const keys = {}, jv = { x: 0, y: 0, id: null }; let jumpReq = 0, jHold = 0;   // jumpReq：0 沒有、1 小跳、2 中跳、3 大跳
    const JV = [7.6, 9.4, 11], JN = ['跳', '中跳', '大跳'], jStage = ms => ms < 180 ? 1 : ms < 420 ? 2 : 3;
    function jumpStart() { if (!jHold) jHold = performance.now(); }
    B._jumpMs = ms => { jHold = performance.now() - ms; jumpRelease(); };   // 測試用：假裝按住了多久
    function jumpRelease() { if (!jHold) return; jumpReq = jStage(performance.now() - jHold); jHold = 0; jumpB.style.setProperty('--p', 0); jumpB.dataset.s = ''; jumpB.textContent = '跳'; player.scale.y = 1; }
    document.addEventListener('keydown', e => { if (B.mode !== 'walk') return; const k = e.key.toLowerCase(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { keys[k] = true; e.preventDefault(); } if (k === ' ') { if (!e.repeat) jumpStart(); e.preventDefault(); } if (k === 'e' || k === 'enter') nearAct(); });
    document.addEventListener('keyup', e => { delete keys[e.key.toLowerCase()]; if (e.key === ' ') jumpRelease(); });
    jumpB.addEventListener('pointerdown', e => { try { jumpB.setPointerCapture(e.pointerId); } catch (x) { } jumpStart(); e.stopPropagation(); e.preventDefault(); }); jumpB.addEventListener('pointerup', e => { jumpRelease(); e.stopPropagation(); }); jumpB.addEventListener('pointercancel', () => jumpRelease());
    B.walkDown = () => { }; B.walkUp = () => { }; B.walkLook = (dx, dy) => { const sn = S3.sens || 1; pl.yaw -= dx * .006 * sn; pl.pitch = clamp((pl.pitch || 0) + dy * .004 * sn, -.2, .5); };
    const knob = joy.querySelector('i');
    joy.addEventListener('pointerdown', e => { jv.id = e.pointerId; joy.setPointerCapture(e.pointerId); jmove(e); e.stopPropagation(); });
    joy.addEventListener('pointermove', e => { if (e.pointerId === jv.id) jmove(e); });
    const jend = e => { if (e.pointerId === jv.id) { jv.id = null; jv.x = jv.y = 0; knob.style.transform = ''; } };
    joy.addEventListener('pointerup', jend); joy.addEventListener('pointercancel', jend);
    function jmove(e) { const rc = joy.getBoundingClientRect(), cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2; let dx = e.clientX - cx, dy = e.clientY - cy; const m = rc.width * .36, l = Math.hypot(dx, dy); if (l > m) { dx *= m / l; dy *= m / l; } knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; jv.x = dx / m; jv.y = -dy / m; }
    let nearNpc = -1, nearUnit = -1, nearTree = false, nearStamp = false;
    function nearAct() { if (nearNpc >= 0) { const t = opt.talk(nearNpc); showBubble(t.who, t.role, t.say); } else if (nearUnit >= 0) openSheet(nearUnit); }
    const STEP = .6, topAt = (x, z, yf) => { const ix = Math.floor(x), iz = Math.floor(z); for (let y = Math.floor(yf + STEP); y >= -6; y--) if (G.solid(ix, y, iz)) return y + 1; return -99; };
    const corners = (x, z) => [[x - .3, z - .3], [x + .3, z - .3], [x - .3, z + .3], [x + .3, z + .3]];
    function groundAt(x, z, yf) { let g = -99; corners(x, z).forEach(c => { g = Math.max(g, topAt(c[0], c[1], yf)); }); return g; }

    /* 步行小地圖：島的俯視圖（地圖上方＝你面對的方向），金色星星是聖誕樹 */
    const MAPR = Math.ceil(26 * SC), mOff = document.createElement('canvas'); mOff.width = mOff.height = MAPR * 2; let mBuilt = false, mT = 0, mMin = false;
    function mapBuild() {
      const c = mOff.getContext('2d'); c.clearRect(0, 0, MAPR * 2, MAPR * 2); const colOf = id => { const n = (BL[id] && BL[id].n) || ''; if (/^grass/.test(n)) return '#5fa843'; if (n === 'sand' || n === 'sandstone') return '#e3d3a0'; if (n === 'path') return '#b99b62'; if (/^(stone|cobble|iron)/.test(n)) return '#8c8f93'; if (/^leaves/.test(n)) return n === 'leaves2' ? '#e8a0bc' : '#3f8f3a'; if (/^roof|^wool/.test(n)) return '#c9645a'; if (/^log/.test(n)) return '#6b4f2e'; if (n === 'glass') return '#a9d6e8'; if (n === 'lamp' || n === 'gold') return '#f2c53d'; return '#cdbd9d'; };
      for (let x = -MAPR; x < MAPR; x++) for (let z = -MAPR; z < MAPR; z++) { let id = 0; for (let y = 22; y >= -3; y--) { const v = G.get(x, y, z); if (v) { id = v; break; } } if (!id) continue; c.fillStyle = colOf(id); c.fillRect(x + MAPR, z + MAPR, 1, 1); }
      mBuilt = true;
    }
    function mapDraw(force) {
      if (mapw.hidden || mMin) return; const now = performance.now(); if (!force && now - mT < 90) return; mT = now; if (!mBuilt) mapBuild();
      const c = mapc.getContext('2d'), W = mapc.width, S = 2.3, cx = W / 2, sy = Math.sin(pl.yaw), cy2 = Math.cos(pl.yaw);
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, W); c.save(); c.beginPath(); c.arc(cx, cx, cx - 1, 0, PI * 2); c.clip(); c.fillStyle = 'rgba(40,110,170,.85)'; c.fillRect(0, 0, W, W);
      c.setTransform(-cy2 * S, -sy * S, sy * S, -cy2 * S, cx, cx); c.translate(-pl.x, -pl.z); c.imageSmoothingEnabled = false; c.drawImage(mOff, -MAPR, -MAPR); c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(cx, cx - 7); c.lineTo(cx - 5, cx + 5); c.lineTo(cx + 5, cx + 5); c.closePath(); c.fill(); c.strokeStyle = '#16283a'; c.lineWidth = 1.5; c.stroke();
      if (XS && B.xmasAt) { const dx = B.xmasAt[0] + .5 - pl.x, dz = B.xmasAt[1] + .5 - pl.z; let px = -cy2 * dx + sy * dz, py = -sy * dx - cy2 * dz; const m = Math.hypot(px, py) * S, lim = cx - 9, k = m > lim ? lim / m : 1; px = cx + px * S * k; py = cx + py * S * k; c.fillStyle = '#ffd34d'; c.strokeStyle = '#7a4b00'; c.lineWidth = 1.5; c.font = '700 17px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('★', px, py); c.fillText('★', px, py); }
      c.restore(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cx, cx - 1, 0, PI * 2); c.stroke();
    }
    mapw.addEventListener('click', () => { mMin = !mMin; mapw.classList.toggle('min', mMin); if (!mMin) mapDraw(true); });
    B.startWalk = function () {
      if (!B.full) B.setFull(true); mkPlayer(); B.mode = 'walk'; B.el.classList.add('walk'); player.visible = true; joy.hidden = false; jumpB.hidden = false; closeSheet();
      let sx = 0.5, sz = 0.5; for (let a = 0; a < 12; a++) { const an = (LAY.sectors[0] || 0) + (a % 2 ? 1 : -1) * Math.floor((a + 1) / 2) * PI / 12, x = Math.cos(an) * 6.5, z = Math.sin(an) * 6.5; if (G.get(Math.floor(x), 0, Math.floor(z)) === 0 && G.get(Math.floor(x), 1, Math.floor(z)) === 0) { sx = Math.floor(x) + .5; sz = Math.floor(z) + .5; break; } }
      pl.x = sx; pl.z = sz; pl.y = Math.max(0, groundAt(sx, sz, 1)); pl.vy = 0; pl.pitch = .1; pl.yaw = Math.atan2(-sx, -sz);
      { const base0 = 13 * 1.75, hy0 = pl.y + 1.6, free = (x0, z0, yw) => { const dx0 = -Math.sin(yw), dz0 = -Math.cos(yw); for (let s2 = 1.5; s2 <= base0; s2 += .5) { const f = s2 / base0, yy = hy0 + (pl.y + 4 + 2.5 * 1.75 - hy0) * f, bx = Math.floor(x0 + dx0 * s2), by2 = Math.floor(yy), bz = Math.floor(z0 + dz0 * s2), bid = G.get(bx, by2, bz); if (G.solid(bx, by2, bz) && !(BL[bid] && /^leaves|^glass/.test(BL[bid].n))) return s2; } return base0; };
        let best = -1; const a0 = LAY.sectors[0] || 0;
        [5.6, 7, 8.5].forEach(rr => { for (let k = 0; k < 24; k++) { const an = a0 + k * PI / 12, x = Math.floor(Math.cos(an) * rr) + .5, z = Math.floor(Math.sin(an) * rr) + .5; if (G.get(Math.floor(x), 0, Math.floor(z)) !== 0 || G.get(Math.floor(x), 1, Math.floor(z)) !== 0 || G.get(Math.floor(x), 2, Math.floor(z)) !== 0 || groundAt(x, z, 1) < -.5) continue; for (let m = 0; m < 16; m++) { const yw = m * PI / 8, sc = free(x, z, yw) - Math.abs(rr - 6.5) * .3; if (sc > best) { best = sc; sx = x; sz = z; pl.yaw = yw; } } } });
        pl.x = sx; pl.z = sz; pl.y = Math.max(0, groundAt(sx, sz, 1)); } pl.zoom = 1.75; mapw.hidden = false; pl.ry = pl.yaw; pl.snap = true; B.setHint('左下搖桿移動・拖曳畫面轉頭・右下「跳」');
      B.labels.forEach(L => L.el.classList.add('far')); B.walkBtn.textContent = '離開';
      mapDraw(true);
    };
    B.stopWalk = function () { B.mode = 'orbit'; B.el.classList.remove('walk'); player.visible = false; joy.hidden = true; jumpB.hidden = true; mapw.hidden = true; ctx.hidden = true; bub.hidden = true; B.labels.forEach(L => L.el.classList.remove('far')); B.walkBtn.textContent = '走進島'; };
    B.walkBtn = B.tbtn('走進島', () => { if (B.mode === 'walk') B.stopWalk(); else B.startWalk(); }, 's3-go');
    function stepWalk(dt) {
      let mx = jv.x, my = jv.y; if (keys.a || keys.arrowleft) mx -= 1; if (keys.d || keys.arrowright) mx += 1; if (keys.w || keys.arrowup) my += 1; if (keys.s || keys.arrowdown) my -= 1;
      const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
      const fx = Math.sin(pl.yaw), fz = Math.cos(pl.yaw), rx = -Math.cos(pl.yaw), rz = Math.sin(pl.yaw);
      const vx = (fx * my + rx * mx) * 5 * dt, vz = (fz * my + rz * mx) * 5 * dt; pl.moving = Math.hypot(mx, my) > .08;
      if (pl.moving) {
        const tryMove = (nx, nz) => { if (Math.hypot(nx, nz) > RAD - 3.2) return false; return corners(nx, nz).every(c => topAt(c[0], c[1], pl.y) <= pl.y + STEP + .001) && !npcs.some(n => n && Math.hypot(n.x - nx, n.z - nz) < .75) && !wanderers.some(o => Math.hypot(o.x - nx, o.z - nz) < .8); };
        if (tryMove(pl.x + vx, pl.z + vz)) { pl.x += vx; pl.z += vz; } else if (tryMove(pl.x + vx, pl.z)) pl.x += vx; else if (tryMove(pl.x, pl.z + vz)) pl.z += vz;
        const tr = Math.atan2(vx, vz); const df = ((tr - pl.ry + PI * 3) % (PI * 2)) - PI; pl.ry += df * Math.min(1, dt * 12); pl.ph += dt * 9;
      } else pl.ph *= .9;
      const gh = groundAt(pl.x, pl.z, pl.y);
      if (jHold) { const ms = performance.now() - jHold, st = jStage(ms); jumpB.style.setProperty('--p', Math.min(1, ms / 420).toFixed(2)); jumpB.dataset.s = st; if (jumpB.textContent !== JN[st - 1]) jumpB.textContent = JN[st - 1]; player.scale.y = 1 - .1 * Math.min(1, ms / 420); }
      if (jumpReq && pl.ground) { pl.vy = JV[jumpReq - 1]; pl.ground = false; AU.foot('grass', .5 + .15 * jumpReq); } jumpReq = 0;
      const wasGround = pl.ground;
      pl.vy -= 26 * dt; pl.y += pl.vy * dt; if (pl.y <= gh && pl.vy <= 0) { pl.y = gh; pl.vy = 0; pl.ground = true; } else if (pl.y > gh + .02) pl.ground = false;
      if (pl.y < -6) { pl.y = 0; pl.vy = 0; }
      { const surf = () => { const ix = Math.floor(pl.x), iz = Math.floor(pl.z), iy = Math.floor(pl.y + .05) - 1; let id = G.get(ix, iy, iz) || G.get(ix, iy - 1, iz); const n = (id && BL[id] && BL[id].n) || ''; if (id === WID) return 'water'; if (/^sand/.test(n)) return 'sand'; if (/^(stone|cobble|brick|iron|gold|glass|roof|lamp)/.test(n)) return 'stone'; if (/^(log|door)/.test(n)) return 'wood'; if (n === 'path' || n === 'dirt') return 'dirt'; return 'grass'; };
      const surfS = () => { const k = surf(); if (!snowCover || k === 'water' || k === 'wood') return k; const ix = Math.floor(pl.x), iz = Math.floor(pl.z), iy = Math.floor(pl.y + .05); for (let y = iy + 1; y <= iy + 8; y++) if (G.solid(ix, y, iz)) return k; return 'snow'; };   // 戶外且有積雪 → 踩雪聲
        if (pl.ground && wasGround === false) AU.foot(surfS(), 1.1);   // 落地
        else if (pl.ground && pl.moving) { const sn = Math.floor(pl.ph / PI); if (sn !== pl.sn) { pl.sn = sn; AU.foot(surfS(), .8); } } }
      const sw = Math.sin(pl.ph) * (pl.moving ? .8 : 0); pl.parts.ll.rotation.x = sw; pl.parts.lr.rotation.x = -sw; pl.parts.al.rotation.x = -sw * .8; pl.parts.ar.rotation.x = sw * .8;
      player.position.set(pl.x, pl.y, pl.z); player.rotation.y = pl.ry;
      const zm = pl.zoom || 1.75, base = 13 * zm, ch0 = pl.y + 4 + 2.5 * zm + (pl.pitch || 0) * 6 * zm, hx = pl.x, hy = pl.y + 1.6, hz = pl.z, ddx = -Math.sin(pl.yaw), ddz = -Math.cos(pl.yaw);
      B._solid = (x, y, z) => { x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); const id = G.get(x, y, z); return G.solid(x, y, z) && !(BL[id] && /^leaves|^glass/.test(BL[id].n)); };   // 測試用（樹葉、玻璃不算擋）
      // 鏡頭防穿牆：從頭部往鏡頭位置取樣，被方塊擋住（樹葉、玻璃除外）就把鏡頭拉近並抬高，最近到 0.5 格
      const chAt = d => hy + (ch0 - hy) * Math.min(1, d / base) + 1.2 * (1 - Math.min(1, d / base));
      const clear = d => { const cx = hx + ddx * d, cy = chAt(d), cz = hz + ddz * d, n = Math.ceil(d / .35); for (let k = 1; k <= n; k++) { const f = k / n, x = Math.floor(hx + (cx - hx) * f), y = Math.floor(hy + (cy - hy) * f), z = Math.floor(hz + (cz - hz) * f), id = G.get(x, y, z); if (G.solid(x, y, z) && !(BL[id] && /^leaves|^glass/.test(BL[id].n))) return false; } return true; };
      let cd = base; while (cd > .5 && !clear(cd)) cd -= .4; cd = Math.max(.5, cd);
      const ch = chAt(cd), tx = pl.x + ddx * cd, tz = pl.z + ddz * cd, cp = B.camera.position, near = Math.hypot(cp.x - pl.x, cp.z - pl.z) > cd + .3, kk = Math.min(1, dt * (near ? 16 : 6));
      if (pl.snap) { cp.set(tx, ch, tz); pl.snap = false; } cp.x += (tx - cp.x) * kk; cp.y += (ch - cp.y) * kk; cp.z += (tz - cp.z) * kk; B.camera.lookAt(pl.x, pl.y + 1.3, pl.z); mapDraw();
      let bn = -1, bd = 3.6, bu = -1, bud = 5.2;
      npcs.forEach(n => { if (!n) return; const d = Math.hypot(n.x - pl.x, n.z - pl.z); if (d < bd) { bd = d; bn = n.i; } });
      info.forEach((f, i) => { if (!f) return; const d = Math.hypot(f.x + .5 - pl.x, f.z + .5 - pl.z) - f.hw; if (d < bud) { bud = d; bu = i; } });
      const nt = !!(XS && B.xmasAt && Math.hypot(B.xmasAt[0] + .5 - pl.x, B.xmasAt[1] + .5 - pl.z) < 6.5);
      const ns = !!(STP && Math.hypot(STP.x + .5 - pl.x, STP.z + .5 - pl.z) < 5.2);
      if (bn !== nearNpc || bu !== nearUnit || nt !== nearTree || ns !== nearStamp) {
        nearNpc = bn; nearUnit = bu; nearTree = nt; nearStamp = ns; let h = '';
        if (ns) h += '<button type="button" class="btn hot" data-c="stamp">蓋章台</button>';
        if (nt) h += '<button type="button" class="btn hot" data-c="tree">佈置聖誕樹</button>';
        if (bn >= 0) h += '<button type="button" class="btn hot" data-c="npc">和<b>' + esc(bn >= 900 ? opt.santa.name : U[bn].who[0]) + '</b>聊天</button>';
        if (bu >= 0) h += '<button type="button" class="btn alt" data-c="unit">' + String(bu + 1).padStart(2, '0') + ' ' + esc(shortTitle(bu)) + '</button>';
        ctx.innerHTML = h; ctx.hidden = !h; if (!h) bub.hidden = true;
        ctx.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { if (b.dataset.c === 'npc') { const t = opt.talk(bn); showBubble(t.who, t.role, t.say); } else if (b.dataset.c === 'tree') openSheet('xmas'); else if (b.dataset.c === 'stamp') openSheet('stamp'); else openSheet(bu); });
      }
      B.labels.forEach(L => { const id = L.id; let p = null; if (typeof id === 'number') p = info[id]; else if (id === 'santa') p = npcs[900] ? { x: npcs[900].x, z: npcs[900].z } : null; else if (id === 'xmas') p = B.xmasAt ? { x: B.xmasAt[0], z: B.xmasAt[1] } : null; else p = id === 'tower' ? LAY.tower : id === 'stamp' ? STP : LAY.lab; L.on = !!p && Math.hypot(p.x - pl.x, p.z - pl.z) < 13; });
    }
    /* ===== v3.72：滑鼠移上去的外框、方向箭頭、拍照模式、設定（旋轉靈敏度） ===== */
    {
      const cv = B.cv; let hvT = 0;
      cv.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse' || e.buttons || B.mode === 'walk' || sheetId != null || photoOn) return;
        const now = performance.now(); if (now - hvT < 60) return; hvT = now;
        const rc = cv.getBoundingClientRect(), ndc = new T.Vector2((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1), r2 = B._rc || (B._rc = new T.Raycaster()); r2.setFromCamera(ndc, B.camera);
        const hit = r2.intersectObjects(B.pick, false)[0]; hlSet(hit ? hit.object.userData.id : null); cv.style.cursor = hit ? 'pointer' : '';
      });
      cv.addEventListener('pointerleave', () => { if (sheetId == null && B.mode !== 'walk') { hlSet(null); cv.style.cursor = ''; } });
    }
    let hlMode = 'orbit';
    function hlFrame(t) {
      if (sheet.hidden) sheetId = null;
      if (B.mode !== hlMode) { hlMode = B.mode; if (B.mode !== 'walk' && sheetId == null) hlSet(null); }
      if (B.mode === 'walk') hlSet(sheetId != null ? sheetId : nearNpc >= 0 ? 'npc' + nearNpc : nearTree ? 'xmas' : nearUnit >= 0 ? nearUnit : null);
      else if (sheetId != null) hlSet(sheetId);
      hlg.visible = !photoOn && hlId != null;
      if (hlg.visible) { const k = .5 + .5 * Math.sin(t * 4.2), cd = B.camera.position.distanceTo(hlg.position), th = clamp(cd * .006, .1, .5); hlFill.material.opacity = .1 + .2 * k; hlEdgeM.opacity = .6 + .4 * k; hlEdgeLayout(hlDim[0], hlDim[1], hlDim[2], th); }
    }
    /* 方向箭頭：走進島時，指向「下一站」、聖誕樹、實驗屋、會考塔；點一下換目標 */
    const navB = document.createElement('button'); navB.type = 'button'; navB.className = 's3-nav'; navB.hidden = true; navB.title = '點一下換目標';
    navB.innerHTML = '<i class="ar" aria-hidden="true">▲</i><span class="tx"></span>'; ui.appendChild(navB);
    const navAr = navB.querySelector('.ar'), navTx = navB.querySelector('.tx'); let navI = 0, navLast = '';
    navB.addEventListener('pointerdown', e => e.stopPropagation()); navB.addEventListener('click', e => { e.stopPropagation(); navI++; navLast = ''; });
    function navTargets() {
      const o = [], nx = U.findIndex((u, i) => info[i] && !(B.st && B.st.units[i] && B.st.units[i].done));
      if (nx >= 0) o.push({ n: '下一站 ' + String(nx + 1).padStart(2, '0') + ' ' + shortTitle(nx), x: info[nx].x + .5, z: info[nx].z + .5, r: info[nx].hw + 1 });
      if (XS && B.xmasAt) o.push({ n: '聖誕樹', x: B.xmasAt[0] + .5, z: B.xmasAt[1] + .5, r: 4 });
      if (npcs[900]) o.push({ n: opt.santa.name, x: npcs[900].x, z: npcs[900].z, r: 1.5 });
      o.push({ n: EN.lab ? EN.lab.name : (cfg.lab && cfg.lab.name) || '實驗屋', x: LAY.lab.x + .5, z: LAY.lab.z + .5, r: 4 });
      o.push({ n: EN.tower ? EN.tower.name : '會考塔', x: LAY.tower.x + .5, z: LAY.tower.z + .5, r: 4 });
      return o;
    }
    function stepNav() {
      const on = B.mode === 'walk' && !photoOn && sheet.hidden && bub.hidden; if (navB.hidden === on) navB.hidden = !on; if (!on) return;
      const L = navTargets(); if (navI >= L.length) navI = 0; const tg = L[navI];
      const dx = tg.x - pl.x, dz = tg.z - pl.z, dist = Math.hypot(dx, dz), fx = Math.sin(pl.yaw), fz = Math.cos(pl.yaw), rx = -Math.cos(pl.yaw), rz = Math.sin(pl.yaw);
      const ang = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz) * 180 / PI, near = dist < tg.r + 2.5, txt = tg.n + '　' + (near ? '已到達' : Math.max(1, Math.round(dist - tg.r)) + ' 格');
      if (txt !== navLast) { navLast = txt; navTx.textContent = txt; navB.classList.toggle('near', near); }
      navAr.style.transform = 'rotate(' + ang.toFixed(0) + 'deg)';
    }
    /* 拍照模式：藏起介面，只留畫面與快門 */
    const phUi = document.createElement('div'); phUi.className = 's3-ph'; phUi.hidden = true; phUi.innerHTML = '<small>拖曳畫面調整角度</small><button type="button" class="s3-shut" aria-label="拍照"></button>';
    const phX = document.createElement('button'); phX.type = 'button'; phX.className = 's3-b s3-phx'; phX.textContent = '返回'; phX.hidden = true;
    const flash = document.createElement('div'); flash.className = 's3-fl'; const pv = document.createElement('div'); pv.className = 's3-pv'; pv.hidden = true;
    ui.appendChild(phUi); ui.appendChild(phX); ui.appendChild(flash); ui.appendChild(pv);
    [phUi, phX, pv].forEach(e => e.addEventListener('pointerdown', ev => ev.stopPropagation()));
    function photoMode(on) { photoOn = on; B.el.classList.toggle('photo', on); phUi.hidden = phX.hidden = !on; if (on) { closeSheet(); } }
    let pvUrl = '';
    function pvClose() { pv.hidden = true; pv.innerHTML = ''; if (pvUrl) { URL.revokeObjectURL(pvUrl); pvUrl = ''; } }
    async function savePhoto(blob, name) {
      try { const dl = window.claude && claude.use ? await claude.use('downloads') : null; if (dl) { await dl.save({ filename: name, data: blob }); return 'ok'; } } catch (e) { if (e && e.code === 'declined') return 'declined'; }
      try { const a = document.createElement('a'); a.href = pvUrl || URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); return 'ok'; } catch (e) { return 'fail'; }
    }
    function shoot() {
      B.renderer.render(B.scene, B.camera);
      const W = B.cv.width, H = B.cv.height, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(B.cv, 0, 0, W, H);
      const dn = new Date(), ds = dn.getFullYear() + '-' + String(dn.getMonth() + 1).padStart(2, '0') + '-' + String(dn.getDate()).padStart(2, '0'), fs = Math.max(13, Math.round(H * .026)), tx = '科學之母島・' + cfg.name + '　' + ds;
      g.font = '700 ' + fs + 'px sans-serif'; g.textAlign = 'right'; g.textBaseline = 'bottom'; g.lineJoin = 'round'; g.lineWidth = fs * .22; g.strokeStyle = 'rgba(10,30,50,.7)'; g.fillStyle = '#fff'; g.strokeText(tx, W - fs, H - fs * .8); g.fillText(tx, W - fs, H - fs * .8);
      flash.style.transition = 'none'; flash.style.opacity = '.85'; requestAnimationFrame(() => { flash.style.transition = 'opacity .4s'; flash.style.opacity = '0'; });
      c.toBlob(blob => {
        if (!blob) return; pvClose(); pvUrl = URL.createObjectURL(blob); const name = '科學之母島-' + cfg.name + '-' + ds.replace(/-/g, '') + '.png';
        pv.innerHTML = '<img alt="剛拍的照片" src="' + pvUrl + '"><div class="acts"><button type="button" class="btn hot" data-p="save">存到裝置</button><button type="button" class="btn alt" data-p="again">繼續拍</button></div><p class="m">存不了的話，長按照片也可以儲存。</p>'; pv.hidden = false;
        pv.querySelector('[data-p=again]').onclick = pvClose;
        pv.querySelector('[data-p=save]').onclick = async () => { const r = await savePhoto(blob, name); const m = pv.querySelector('.m'); if (m) m.textContent = r === 'ok' ? '已送出儲存。' : r === 'declined' ? '沒有儲存。' : '這台裝置存不了，請長按照片儲存。'; };
      }, 'image/png');
    }
    phUi.querySelector('.s3-shut').addEventListener('click', e => { e.stopPropagation(); shoot(); }); phX.addEventListener('click', e => { e.stopPropagation(); pvClose(); photoMode(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && photoOn && B.el.isConnected) { if (!pv.hidden) pvClose(); else photoMode(false); } });
    B.tbtn('拍照', () => photoMode(true), 's3-cam');
    /* 設定面板：旋轉靈敏度 */
    const setP = document.createElement('div'); setP.className = 's3-set'; setP.hidden = true;
    setP.innerHTML = '<div class="r"><b>旋轉靈敏度</b><input type="range" min="0.5" max="2" step="0.1" aria-label="旋轉靈敏度"><em class="v"></em></div><div class="r"><small>拖曳畫面轉頭的快慢。慢一點比較好控制，快一點轉得更快。</small></div><div class="r"><button type="button" data-rs>恢復預設</button></div><div class="r"><b>畫質</b><span class="qb"><button type="button" data-q="0">省電</button><button type="button" data-q="1">標準</button><button type="button" data-q="2">高畫質</button></span></div><div class="r"><small class="qn"></small></div>';
    B.el.appendChild(setP); setP.addEventListener('pointerdown', e => e.stopPropagation());
    const rg = setP.querySelector('input'), rv = setP.querySelector('.v');
    const setSens = (v, save) => { v = clamp(Math.round(v * 10) / 10, .5, 2); S3.sens = v; rg.value = v; rv.textContent = '×' + v.toFixed(1); if (save) { try { MS.setItem('mathIsles.sens', String(v)); } catch (e) { } } };
    setSens(S3.sens || 1, false); rg.addEventListener('input', () => setSens(parseFloat(rg.value), true)); setP.querySelector('[data-rs]').addEventListener('click', () => setSens(1, true));
    const QN = ['省電：畫面較小、沒有陰影、每秒約 30 張，平板比較不燙、不卡。', '標準：陰影開啟，解析度適中。', '高畫質：最清楚，適合效能好的裝置。'];
    function setQ(q, save) { B.setQuality(q); setP.querySelectorAll('[data-q]').forEach(b => b.classList.toggle('on', +b.dataset.q === q)); setP.querySelector('.qn').textContent = QN[q]; if (save) { try { MS.setItem('mathIsles.quality', String(q)); } catch (e) { } } }
    setP.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => setQ(+b.dataset.q, true))); setQ(B.quality, false);
    B.tbtn('設定', () => { setP.hidden = !setP.hidden; if (!setP.hidden) { setSens(S3.sens || 1, false); B.el.querySelectorAll('.s3-wx').forEach(p => { p.hidden = true; }); } }, 's3-setb');
    B.frame = function (dt, t) {
      stepWander(dt); stepFw(dt); stepIB(t); stepXm(t); if (cloudSea) cloudSea.children.forEach(c => { if (c.userData && c.userData.v) { c.position.x += c.userData.v * dt; if (c.position.x > 110) c.position.x = -110; } });
      npcs.forEach(n => { if (!n) return; n.g.position.y = 0; if (B.mode === 'walk') { const d = Math.hypot(n.x - pl.x, n.z - pl.z); const want = d < 7 ? Math.atan2(pl.x - n.x, pl.z - n.z) : n.g.userData.base; const df = ((want - n.g.rotation.y + PI * 3) % (PI * 2)) - PI; n.g.rotation.y += df * Math.min(1, dt * 5); } });
      if (B.mode === 'walk') stepWalk(dt); else if (B.focus) { const f = B.focus; B.rig.tg.x += (f.x - B.rig.tg.x) * .08; B.rig.tg.z += (f.z - B.rig.tg.z) * .08; B.focus = Math.hypot(f.x - B.rig.tg.x, f.z - B.rig.tg.z) > .05 ? f : null; }
      if (B.mode === 'orbit') { const showT = B.rig.d < 30; B.labels.forEach(L => { L.el.classList.toggle('compact', !showT); L.on = true; }); }
      hlFrame(t); stepNav(); B.worldTick(t); B.render(dt, t);
    };
    const oHome = B.home; B.home = function () { oHome.call(B); B.rig.tg.set(0, 0, 0); B.focus = null; pl.zoom = 1.75; };
    const oZoom = B.zoom; B.zoom = function (f) { if (B.mode === 'walk') pl.zoom = clamp((pl.zoom || 1.75) * f, .8, 3.2); else oZoom.call(B, f); };
    B.mount = host => { host.appendChild(B.el); B.resize(); B.update(); B.setHint('拖曳旋轉・點建築看單元，或按「走進島」'); };
    B.dispose = () => { B.renderer.dispose(); };
    B.el.__B = B; B.pl = pl; B.update();
    return B;
  }
  S3.AU = AU; S3.hub = vhub; S3.island = visland;
})();

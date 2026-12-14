/* 學期島共用頁面程式：讀取 window.ISLE_CFG 產生單元路標、會考塔與實驗台。需先載入 engine.js、bank.js、core.js */
(function () {
  const C = window.ISLE_CFG, K = C.K, isle = MI.ISLE_BY[K], $ = id => document.getElementById(id);
  const escH = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  document.documentElement.style.setProperty('--isle', isle.col);
  const U = C.units, CH = C.chapters, FLOORS = C.floors, FN = C.floorNames || ['入門', '基礎', '進階', '銜接', '挑戰'];
  const NU = U.length;
  let P = MI.isleProg(K); P.visited = true; MI.saveIsle(K, P);
  const unitBank = u => BANK.filter(q => q.unit === U[u].k);
  const unitRight = u => unitBank(u).filter(q => P.answered[q.id]).length;
  const stamps = () => Object.keys(P.stamps).filter(i => P.stamps[i]).length;
  const main = $('main');
  const short = k => k.replace(/^(上|下)\d-\d /, '').replace('素養情境：', '');

  function onAns(q, ok) {
    const firstOk = ok && (q.src === 'bank' ? !P.answered[q.id] : true);
    if (firstOk) { const t = MI.xmasEarn(K); if (t) MI.toast('獲得聖誕樹裝飾：' + MI.XM_NAME[t]); }
    if (q.src === 'bank') { if (ok) P.answered[q.id] = true; else if (!P.answered[q.id]) P.answered[q.id] = false; }
    else if (q.con) MI.capNote(q.con, ok);
    if (ok) MI.dailyAdd('c');
    MI.saveIsle(K, P);
    MI.report(q, ok, firstOk);
  }
  function home() {
    P = MI.isleProg(K);
    const total = MI.bankOf(K).length, right = Object.keys(P.answered).filter(i => P.answered[i]).length;
    $('tSt').textContent = stamps();
    let html = `<div class="hero" data-g="${escH(isle.glyph)}"><h1>${escH(isle.name)}</h1><p>${escH(C.intro)}</p><div class="row"><span class="chip">集章 <b>${stamps()}</b>/${NU}</span><span class="chip">例題答對 <b>${right}</b>/${total}</span><span class="chip">會考塔 <b>${P.tower}</b>/${FLOORS.length} 層</span></div></div>`;
    if (C.s3) html += `<section class="s3wrap"><h2>島嶼全景</h2><div id="s3host"></div></section>`;
    html += `<section class="blk"><h2>單元路標</h2>`;
    CH.forEach((c, ci) => {
      html += `<div class="chh"><h3>${escH(c[0])}</h3><span>${escH(c[1])}</span></div>`;
      U.forEach((u, i) => {
        if (u.ch !== ci) return; const nb = unitBank(i).length, done = !!P.stamps[i];
        html += `<div class="unit ${done ? 'done' : ''}" id="u${i}"><div class="uh"><div class="stamp">${done ? '章' : String(i + 1).padStart(2, '0')}</div><div style="min-width:0"><div class="nm">${escH(short(u.k))}</div><div class="sm">例題答對 ${unitRight(i)}/${nb}</div></div></div>
        <div class="ub"><button class="btn" data-q="${i}">例題 5 題</button><button class="btn alt" data-p="${i}" ${u.cons.length ? '' : 'disabled'}>${u.cons.length ? '練習' : '練習（題型建置中）'}</button><button class="btn alt" data-n="${i}">和${escH(u.who[0])}聊聊</button>${UI(i) ? `<button class="btn alt" data-i="${i}">重點與迷思</button><button class="btn alt" data-l="${i}">小實驗${(P.ul || {})[i] ? ' ✓' : ''}</button>` : ''}</div><div id="s${i}"></div></div>`;
      });
    });
    html += `</section><section class="blk"><h2>會考塔</h2><p class="lead" style="margin:0;color:var(--ink2);font-size:14px">每層 5 題，題目由減C引擎現場產生，答對 4 題就能往上爬。樓層越高，考點越難。</p><div class="tower">`;
    FLOORS.forEach((f, i) => {
      const n = i + 1, clear = P.tower >= n, lock = P.tower < n - 1;
      html += `<div class="fl ${clear ? 'clear' : ''} ${lock ? 'lock' : ''}"><div class="n">${n}F</div><div class="tx">${escH(FN[i] || '挑戰')}層<span>${f.includes(3) ? '含最難的考點' : f.includes(2) ? '含中等考點' : '基本觀念'}</span></div><button class="btn ${clear ? 'alt' : ''}" data-f="${i}" ${lock ? 'disabled' : ''}>${clear ? '再挑戰' : '挑戰'}</button></div>`;
    });
    html += `</div></section><section class="blk"><h2>動手實驗台</h2><div class="lab"><b>${escH(C.lab.name)}</b><div style="color:var(--ink2);font-size:14px">${escH(C.lab.desc)}</div><div><button class="btn hot" id="labGo">開始</button></div></div></section>`;
    main.innerHTML = html;
    main.querySelectorAll('[data-q]').forEach(b => b.onclick = () => unitQuiz(+b.dataset.q));
    main.querySelectorAll('[data-p]').forEach(b => b.onclick = () => unitPractice(+b.dataset.p));
    main.querySelectorAll('[data-n]').forEach(b => b.onclick = () => talk(+b.dataset.n));
    main.querySelectorAll('[data-i]').forEach(b => b.onclick = () => unitInfo(+b.dataset.i));
    main.querySelectorAll('[data-l]').forEach(b => b.onclick = () => unitLab(+b.dataset.l));
    main.querySelectorAll('[data-f]').forEach(b => b.onclick = () => tower(+b.dataset.f));
    $('labGo').onclick = () => { window.scrollTo(0, 0); LABS[C.lab.type](); };
    mount3d();
  }
  let S3 = null;
  function npcTalk(i) {
    const u = U[i]; P.npc = P.npc || {};
    if (P.npc[i] !== MI.today()) { P.npc[i] = MI.today(); MI.saveIsle(K, P); MI.dailyAdd('npc'); }
    return { who: u.who[0], role: u.who[1], say: u.say };
  }
  function s3fail(host, why) {
    host.innerHTML = `<div class="msg no" style="margin:6px 0;padding:10px">這台裝置目前無法顯示 3D 島景（${escH(why)}）。2D 的單元路標與答題都可以正常使用。<br><button class="btn alt" id="s3re" style="margin-top:8px">重新嘗試 3D</button></div>`;
    host.querySelector('#s3re').onclick = () => { host.innerHTML = ''; S3 = null; if (window.Scene3D) Scene3D.lite = false; mount3d(); };
  }
  function mount3d() {
    const host = $('s3host'); if (!host) return;
    if (!window.Scene3D || typeof Scene3D.island !== 'function') return s3fail(host, '3D 元件沒有載入，請確認網路後重新整理');
    if (!Scene3D.supported()) return s3fail(host, '瀏覽器沒有開啟 WebGL');
    if (!S3) {
      const mk = () => Scene3D.island({
        cfg: C, col: isle.col, pink: K === 'E', roofShift: 'ABCDEF'.indexOf(K), names: U.map(u => short(u.k)),
        state: () => ({ units: U.map((u, i) => ({ done: !!P.stamps[i], right: unitRight(i), total: unitBank(i).length })), tower: { cleared: P.tower, total: FLOORS.length } }),
        talk: npcTalk,
        xmas: MI.xmasOn() ? { get: () => MI.xmasGet(K), save: d => MI.xmasSave(K, d), names: MI.XM_NAME } : null,
        onAction: (id, a) => {
          window.scrollTo(0, 0);
          if (a === 'quiz') unitQuiz(id); else if (a === 'practice') unitPractice(id);
          else if (a === 'info') unitInfo(id); else if (a === 'ulab') unitLab(id); else if (a === 'tower') tower(Math.min(P.tower, FLOORS.length - 1)); else if (a === 'lab') LABS[C.lab.type]();
        }
      });
      let err = null;
      try { S3 = mk(); } catch (e) { console.error(e); err = e; Scene3D.lite = true; try { S3 = mk(); err = null; } catch (e2) { console.error(e2); err = e2; } }
      if (!S3) return s3fail(host, '建立 3D 時發生錯誤：' + ((err && err.message) || err));
    }
    S3.mount(host);
  }
  function talk(i) {
    const u = U[i], box = $('s' + i); P.npc = P.npc || {};
    if (P.npc[i] !== MI.today()) { P.npc[i] = MI.today(); MI.saveIsle(K, P); MI.dailyAdd('npc'); }
    box.innerHTML = `<div class="say"><div class="av">${escH(u.who[0][0])}</div><div><b>${escH(u.who[0])}（${escH(u.who[1])}）</b>${mh(u.say)}</div></div>`;
  }
  /* 單元重點與迷思、小實驗（資料在 unitinfo.js，實驗在 ulab.js） */
  const UI = i => (window.UNIT_INFO && UNIT_INFO[K] && UNIT_INFO[K][U[i].k]) || null;
  function unitInfo(i) {
    const d = UI(i), u = U[i]; if (!d) return home();
    const el = stage(); let judged = 0;
    el.innerHTML = `<div class="info"><div class="hero" style="padding:18px"><h1 style="font-size:24px">${escH(short(u.k))}</h1><p>重點與常見迷思</p></div>
      <div class="blk"><h3>重點整理</h3><ul>${d.pts.map(t => `<li>${mh(t)}</li>`).join('')}</ul></div>
      <div class="blk"><h3>常見迷思：這個說法對不對？</h3>${d.myth.map((m, k) => `<div class="myth" id="my${k}"><div>有人說：「${mh(m[0])}」</div><div class="tf"><button class="btn alt" data-k="${k}" data-v="1">是真的</button><button class="btn alt" data-k="${k}" data-v="0">不太對喔</button></div><div class="why" id="why${k}"></div></div>`).join('')}</div>
      <div class="qz-act"><button class="btn alt" id="inx">回到島上</button>${d.lab ? '<button class="btn hot" id="inl">去做小實驗</button>' : '<span></span>'}</div></div>`;
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
      const k = +b.dataset.k, m = d.myth[k], box = $('my' + k); if (box.dataset.done) return; box.dataset.done = 1;
      const good = (b.dataset.v === '1') === m[1]; judged++; box.classList.add(good ? 'ok' : 'no');
      box.querySelectorAll('button').forEach(x => x.disabled = true);
      $('why' + k).innerHTML = `<b>${good ? '判斷正確。' : '再想想。'}</b>這個說法${m[1] ? '是對的' : '不對'}。${mh(m[2])}`;
      P.info = P.info || {}; if (judged === d.myth.length && !P.info[i]) { P.info[i] = 1; MI.saveIsle(K, P); }
    });
    $('inx').onclick = home; const il = $('inl'); if (il) il.onclick = () => unitLab(i);
  }
  function unitLab(i) {
    const d = UI(i); if (!d || !d.lab || !window.ULAB || !ULAB.has(d.lab[0])) return home();
    const el = stage(), run = () => { window.scrollTo(0, 0); ULAB.run(d.lab[0], el, { exit: home, again: run, done: () => { P.ul = P.ul || {}; if (!P.ul[i]) { P.ul[i] = 1; MI.saveIsle(K, P); } MI.dailyAdd('lab'); } }); };
    run();
  }
  function stage() { window.scrollTo(0, 0); main.innerHTML = '<div id="stg"></div>'; return $('stg'); }
  function runStage(items, title, need, again, done) { MI.runQuiz({ mount: stage(), items, title, need, mode: 'learn', onAnswer: onAns, onDone: done, onExit: home, again }); }
  function unitQuiz(i) {
    const items = MI.pickBank(U[i].k, 5, P), need = Math.min(4, items.length);
    runStage(items, '例題：' + U[i].k, need, () => unitQuiz(i), res => { if (res.pass) { P.stamps[i] = 1; MI.saveIsle(K, P); } });
  }
  function unitPractice(i) { runStage(MI.freshSet(U[i].cons, 5), '練習：' + short(U[i].k), 0, () => unitPractice(i)); }
  function tower(f) {
    let cons = MI.consOfLv(K, FLOORS[f]); if (!cons.length) cons = Object.keys(RC_GEN).filter(c => MI.CON_ISLE[c] === K);
    runStage(MI.freshSet(cons, 5), '會考塔 ' + (f + 1) + 'F', 4, () => tower(f), res => { if (res.pass && P.tower < f + 1) { P.tower = f + 1; MI.saveIsle(K, P); } });
  }
  const labDone = () => { P.labs = (P.labs || 0) + 1; MI.saveIsle(K, P); MI.dailyAdd('lab'); };
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

  const LABS = {
    /* 數線散步 */
    numberline() {
      let s, mv;
      for (; ;) { s = rnd(-6, 6); mv = []; let p = s, ok = true; for (let k = 0; k < 3; k++) { let d = 0; while (!d) d = rnd(-8, 8); p += d; mv.push(d); if (Math.abs(p) > 10) ok = false; } if (ok && p !== s) break; }
      const end = s + mv.reduce((a, b) => a + b, 0); let step = 0, pos = s, answered = false;
      const near = new Set([end]); [end + 1, end - 1, s - mv.reduce((a, b) => a + b, 0), end + 2, end - 2, -end].forEach(v => { if (near.size < 4 && Math.abs(v) <= 12) near.add(v); });
      const ch = MI.shuffle([...near]);
      function draw() {
        let ticks = ''; for (let v = -12; v <= 12; v++) { const x = 30 + (v + 12) * 12.5; ticks += `<line x1="${x}" y1="50" x2="${x}" y2="${v % 5 === 0 ? 62 : 57}" stroke="currentColor" stroke-opacity=".5"/>${v % 2 === 0 ? `<text x="${x}" y="76" text-anchor="middle">${v}</text>` : ''}`; }
        const hx = 30 + (pos + 12) * 12.5, trail = [s]; let q = s; for (let k = 0; k < step; k++) { q += mv[k]; trail.push(q); }
        const tr = trail.map((v, k) => k ? `<path d="M${30 + (trail[k - 1] + 12) * 12.5} ${44 - k * 5} Q${(30 + (trail[k - 1] + 12) * 12.5 + 30 + (v + 12) * 12.5) / 2} ${28 - k * 5} ${30 + (v + 12) * 12.5} ${44 - k * 5}" fill="none" stroke="var(--isle)" stroke-width="2" stroke-dasharray="3 3"/>` : '').join('');
        return `<svg class="nl" viewBox="0 0 360 90" role="img" aria-label="數線"><line x1="24" y1="50" x2="336" y2="50" stroke="currentColor" stroke-width="2"/>${ticks}${tr}<circle cx="${hx}" cy="50" r="8" fill="var(--isle)"/><text x="${hx}" y="30" text-anchor="middle" style="fill:var(--isle);font-weight:700;font-size:13px">${pos}</text></svg>`;
      }
      function render(msg, cls) {
        const mvs = mv.map((d, k) => `<div class="mv ${k < step ? 'done' : k === step ? 'cur' : ''}">${d > 0 ? '+' : '−'}${Math.abs(d)}</div>`).join(''), asking = step >= mv.length;
        main.innerHTML = `<div class="lab"><b>數線散步</b><div>從 <b class="mono">${s}</b> 出發，依序走完三道指令。</div>${draw()}<div class="moves">${mvs}</div>
        ${asking ? `<div>你最後停在哪個數？</div><div class="choices">${ch.map(v => `<button class="btn alt" data-v="${v}" ${answered ? 'disabled' : ''}>${v}</button>`).join('')}</div>` : `<div><button class="btn hot" id="lgo">走下一步（${mv[step] > 0 ? '+' : '−'}${Math.abs(mv[step])}）</button></div>`}
        <div class="msg ${cls || ''}">${msg || ''}</div><div class="qz-act"><button class="btn alt" id="lexit">回到島上</button>${answered ? '<button class="btn" id="lagain">再走一次</button>' : '<span></span>'}</div></div>`;
        const g = $('lgo'); if (g) g.onclick = () => { pos += mv[step]; step++; render(''); };
        main.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const v = +b.dataset.v; if (v === end) { answered = true; labDone(); render(`答對了。${s} ${mv.map(d => d >= 0 ? '+ ' + d : '− ' + Math.abs(d)).join(' ')} = ${end}。`, 'ok'); } else render(`不是 ${v}。把三道指令依序加起來，再從 ${s} 出發看看。`, 'no'); });
        $('lexit').onclick = home; const la = $('lagain'); if (la) la.onclick = LABS.numberline;
      }
      render();
    },



    /* 圓周角探測：給圓心角，找同弧的圓周角 */
    circle() {
      let i = 0, msg = '', cls = '', fin = false, solved = false, cur;
      const gen = () => { const th = 20 * rnd(2, 8), x = th / 2, opts = new Set([x]); [th, x + 10, x - 10, 180 - x, x + 20].forEach(v => { if (opts.size < 4 && v > 0 && v < 180) opts.add(v); }); return { th, x, a0: rnd(0, 359), opts: MI.shuffle([...opts]) }; };
      cur = gen();
      function shape(t) {
        const cx = 180, cy = 88, r = 72, pt = d => [cx + r * Math.cos(d * Math.PI / 180), cy - r * Math.sin(d * Math.PI / 180)];
        const A = pt(t.a0), B = pt(t.a0 + t.th), P = pt(t.a0 + (360 + t.th) / 2), m = (t.a0 + t.th / 2) * Math.PI / 180, L = [cx + 26 * Math.cos(m), cy - 26 * Math.sin(m)];
        const pm = (t.a0 + (360 + t.th) / 2) * Math.PI / 180, Q = [P[0] - 24 * Math.cos(pm), P[1] + 24 * Math.sin(pm) + 4];
        return `<svg class="nl" viewBox="0 0 360 176" role="img" aria-label="圓與圓周角"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="2"/>
          <line x1="${cx}" y1="${cy}" x2="${A[0]}" y2="${A[1]}" stroke="var(--isle)" stroke-width="2.5"/><line x1="${cx}" y1="${cy}" x2="${B[0]}" y2="${B[1]}" stroke="var(--isle)" stroke-width="2.5"/>
          <line x1="${P[0]}" y1="${P[1]}" x2="${A[0]}" y2="${A[1]}" stroke="var(--accent)" stroke-width="2.5"/><line x1="${P[0]}" y1="${P[1]}" x2="${B[0]}" y2="${B[1]}" stroke="var(--accent)" stroke-width="2.5"/>
          <circle cx="${cx}" cy="${cy}" r="3.5" fill="currentColor"/><text x="${L[0]}" y="${L[1] + 4}" text-anchor="middle" style="fill:var(--isle);font-weight:700;font-size:13px">${t.th}°</text>
          <text x="${Q[0]}" y="${Q[1]}" text-anchor="middle" style="fill:${solved ? 'var(--ok)' : 'var(--accent)'};font-weight:700;font-size:14px">${solved ? t.x + '°' : '?'}</text></svg>`;
      }
      function render() {
        if (fin) { main.innerHTML = `<div class="lab"><b>圓周角探測</b><div>三題都答對了。同一段弧所對的圓周角，永遠是圓心角的一半。</div><div class="msg ok">${escH(msg)}</div><div class="qz-act"><button class="btn alt" id="lexit">回到島上</button><button class="btn" id="lagain">再來一輪</button></div></div>`; $('lexit').onclick = home; $('lagain').onclick = LABS.circle; return; }
        main.innerHTML = `<div class="lab"><b>圓周角探測　第 ${i + 1}/3 題</b><div>從圓心出發的兩條線，夾出的圓心角是 ${cur.th}°。從圓上一點出發的兩條橘線，夾出的圓周角是幾度？</div>${shape(cur)}
          <div class="choices">${cur.opts.map(o => `<button class="btn alt" data-o="${o}" ${solved ? 'disabled' : ''}>${o}°</button>`).join('')}</div>
          <div class="msg ${cls}">${escH(msg)}</div><div class="qz-act"><button class="btn alt" id="lexit">回到島上</button>${solved ? `<button class="btn" id="lnext">${i === 2 ? '完成' : '下一題'}</button>` : '<span></span>'}</div></div>`;
        main.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
          const o = +b.dataset.o;
          if (o === cur.x) { solved = true; cls = 'ok'; msg = `${cur.th} ÷ 2 = ${cur.x}，圓周角是同弧圓心角的一半。`; } else { cls = 'no'; msg = `不是 ${o}°。圓周角和同一段弧所對的圓心角有固定的關係，再想想。`; }
          render();
        });
        $('lexit').onclick = home; const nx = $('lnext'); if (nx) nx.onclick = () => { i++; if (i >= 3) { fin = true; msg = '三題都對了。'; labDone(); } else { cur = gen(); solved = false; msg = ''; cls = ''; } render(); };
      }
      render();
    },
    /* 拋物線頂點：看頂點式，找頂點 */
    parabola() {
      let i = 0, msg = '', cls = '', fin = false, solved = false, cur;
      const gen = () => { const a = [1, 2, -1, -2, 3][rnd(0, 4)], h = rnd(-4, 4), k = rnd(-5, 5), ans = h + ',' + k, opts = new Set([ans]); [[-h, k], [h, -k], [-h, -k], [k, h]].forEach(p => { if (opts.size < 4) opts.add(p[0] + ',' + p[1]); }); return { a, h, k, ans, opts: MI.shuffle([...opts]) }; };
      cur = gen();
      const fmt = o => { const [x, y] = o.split(','); return `(${x}, ${y})`; };
      const eq = t => { const hh = t.h === 0 ? 'x²' : `(x ${t.h > 0 ? '−' : '+'} ${Math.abs(t.h)})²`, aa = t.a === 1 ? '' : t.a === -1 ? '−' : t.a; const kk = t.k === 0 ? '' : ` ${t.k > 0 ? '+' : '−'} ${Math.abs(t.k)}`; return `y = ${aa}${hh}${kk}`; };
      function shape(t) {
        const W = 360, H = 170, ox = 180, oy = 100, u = 18; let d = '';
        for (let x = -9; x <= 9; x += .25) { const y = t.a * (x - t.h) * (x - t.h) + t.k; const px = ox + x * u, py = oy - y * u * .5; if (py < -20 || py > H + 20) { d += d.endsWith('M') ? '' : ''; continue; } d += (d ? 'L' : 'M') + px.toFixed(1) + ' ' + py.toFixed(1); }
        const vx = ox + t.h * u, vy = oy - t.k * u * .5;
        return `<svg class="nl" viewBox="0 0 ${W} ${H}" role="img" aria-label="拋物線"><line x1="10" y1="${oy}" x2="350" y2="${oy}" stroke="currentColor" stroke-opacity=".35"/><line x1="${ox}" y1="6" x2="${ox}" y2="${H - 6}" stroke="currentColor" stroke-opacity=".35"/><path d="${d}" fill="none" stroke="var(--isle)" stroke-width="2.5"/>${solved ? `<circle cx="${vx}" cy="${vy}" r="5" fill="var(--ok)"/>` : ''}</svg>`;
      }
      function render() {
        if (fin) { main.innerHTML = `<div class="lab"><b>拋物線頂點</b><div>三題都答對了。y = a(x − h)² + k 的頂點永遠是 (h, k)。</div><div class="msg ok">${escH(msg)}</div><div class="qz-act"><button class="btn alt" id="lexit">回到島上</button><button class="btn" id="lagain">再來一輪</button></div></div>`; $('lexit').onclick = home; $('lagain').onclick = LABS.parabola; return; }
        main.innerHTML = `<div class="lab"><b>拋物線頂點　第 ${i + 1}/3 題</b><div>拋物線 <b class="mono">${eq(cur)}</b> 的頂點是哪一點？</div>${shape(cur)}
          <div class="choices">${cur.opts.map(o => `<button class="btn alt" data-o="${o}" ${solved ? 'disabled' : ''}>${fmt(o)}</button>`).join('')}</div>
          <div class="msg ${cls}">${escH(msg)}</div><div class="qz-act"><button class="btn alt" id="lexit">回到島上</button>${solved ? `<button class="btn" id="lnext">${i === 2 ? '完成' : '下一題'}</button>` : '<span></span>'}</div></div>`;
        main.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
          const o = b.dataset.o;
          if (o === cur.ans) { solved = true; cls = 'ok'; msg = `${eq(cur)} 的頂點是 ${fmt(o)}。括號裡 x 減 h，所以橫坐標是 ${cur.h}，後面加 k，縱坐標是 ${cur.k}。`; } else { cls = 'no'; msg = `不是 ${fmt(o)}。注意括號裡是 x − h，h 的正負號和括號裡相反。`; }
          render();
        });
        $('lexit').onclick = home; const nx = $('lnext'); if (nx) nx.onclick = () => { i++; if (i >= 3) { fin = true; msg = '三題都對了。'; labDone(); } else { cur = gen(); solved = false; msg = ''; cls = ''; } render(); };
      }
      render();
    },
    /* 三角形內角和：看兩個角，找第三個角 */
    angle() {
      let i = 0, msg = '', cls = '', fin = false, solved = false, cur;
      function gen() {
        let a, b, c; do { a = rnd(30, 85); b = rnd(30, 85); c = 180 - a - b; } while (c < 25 || c > 100 || Math.abs(a - b) < 6);
        const opts = new Set([c]); [c + 10, c - 10, a + b, c + 5, c - 5].forEach(v => { if (opts.size < 4 && v > 0 && v < 180) opts.add(v); });
        return { a, b, c, opts: MI.shuffle([...opts]) };
      }
      cur = gen();
      function shape(t) {
        const rad = d => d * Math.PI / 180, L = 100, A = [0, 0], B = [L, 0], AC = L * Math.sin(rad(t.b)) / Math.sin(rad(t.a + t.b)), C = [AC * Math.cos(rad(t.a)), -AC * Math.sin(rad(t.a))];
        const xs = [A[0], B[0], C[0]], ys = [A[1], B[1], C[1]], x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const k = Math.min(300 / (x1 - x0), 130 / (y1 - y0)), ox = 30 + (300 - (x1 - x0) * k) / 2, oy = 20 + (130 - (y1 - y0) * k) / 2;
        const P = p => [ox + (p[0] - x0) * k, oy + (p[1] - y0) * k], pa = P(A), pb = P(B), pc = P(C), g = [(pa[0] + pb[0] + pc[0]) / 3, (pa[1] + pb[1] + pc[1]) / 3];
        const lab = (p, txt, col) => { const dx = g[0] - p[0], dy = g[1] - p[1], d = Math.hypot(dx, dy) || 1; return `<text x="${(p[0] + dx / d * 30).toFixed(1)}" y="${(p[1] + dy / d * 30 + 4).toFixed(1)}" text-anchor="middle" style="fill:${col};font-weight:700;font-size:14px">${txt}</text>`; };
        return `<svg class="nl" viewBox="0 0 360 170" role="img" aria-label="三角形"><polygon points="${pa} ${pb} ${pc}" fill="var(--isle)" fill-opacity=".14" stroke="var(--isle)" stroke-width="2.5" stroke-linejoin="round"/>${lab(pa, t.a + '°', 'currentColor')}${lab(pb, t.b + '°', 'currentColor')}${lab(pc, solved ? t.c + '°' : '?', solved ? 'var(--ok)' : 'var(--accent)')}</svg>`;
      }
      function render() {
        if (fin) { main.innerHTML = `<div class="lab"><b>三角形內角和</b><div>三個三角形都量完了，每一個的內角和都是 180°。</div><div class="msg ok">${escH(msg)}</div><div class="qz-act"><button class="btn alt" id="lexit">回到島上</button><button class="btn" id="lagain">再來一輪</button></div></div>`; $('lexit').onclick = home; $('lagain').onclick = LABS.angle; return; }
        main.innerHTML = `<div class="lab"><b>三角形內角和　第 ${i + 1}/3 個</b><div>兩個角已經知道了，第三個角是幾度？</div>${shape(cur)}
          <div class="choices">${cur.opts.map(o => `<button class="btn alt" data-o="${o}" ${solved ? 'disabled' : ''}>${o}°</button>`).join('')}</div>
          <div class="msg ${cls}">${escH(msg)}</div><div class="qz-act"><button class="btn alt" id="lexit">回到島上</button>${solved ? `<button class="btn" id="lnext">${i === 2 ? '完成' : '下一個'}</button>` : '<span></span>'}</div></div>`;
        main.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
          const o = +b.dataset.o;
          if (o === cur.c) { solved = true; cls = 'ok'; msg = `${cur.a} + ${cur.b} + ${cur.c} = 180，三個內角剛好是 180°。`; } else { cls = 'no'; msg = `不是 ${o}°。三個內角加起來要等於 180°，用 180 減去兩個已知的角。`; }
          render();
        });
        $('lexit').onclick = home; const nx = $('lnext'); if (nx) nx.onclick = () => { i++; if (i >= 3) { fin = true; msg = '三個三角形都對了。'; labDone(); } else { cur = gen(); solved = false; msg = ''; cls = ''; } render(); };
      }
      render();
    },
    /* 根號夾擠：先夾在兩個整數之間，再逼近到小數點後一位 */
    sqrt() {
      const pool = []; for (let n = 2; n <= 99; n++) { const r = Math.floor(Math.sqrt(n)); if (r * r !== n) pool.push(n); }
      const ns = MI.shuffle(pool).slice(0, 3); let i = 0, stage = 0, msg = '', cls = '', fin = false;
      function render() {
        if (fin) { main.innerHTML = `<div class="lab"><b>根號夾擠</b><div>三個數都估準了。</div><div class="msg ok">${escH(msg)}</div><div class="qz-act"><button class="btn alt" id="lexit">回到島上</button><button class="btn" id="lagain">再來一輪</button></div></div>`; $('lexit').onclick = home; $('lagain').onclick = LABS.sqrt; return; }
        const n = ns[i], v = Math.sqrt(n), a = Math.floor(v), r = Math.round(v * 10) / 10;
        let opts, label;
        if (stage === 0) { opts = [a - 1, a, a + 1, a + 2].filter(k => k >= 1); label = '√' + n + ' 介於哪兩個連續整數之間？'; }
        else { const set = new Set([r]); [r + .1, r - .1, r + .2, r - .2].forEach(x => { if (set.size < 4) set.add(Math.round(x * 10) / 10); }); opts = MI.shuffle([...set]); label = '√' + n + ' 約等於多少（四捨五入到小數點後一位）？'; }
        const W0 = 300, X = x => 30 + (x - a) * W0; let ticks = '';
        for (let t = 0; t <= 10; t++) ticks += `<line x1="${30 + t * 30}" y1="46" x2="${30 + t * 30}" y2="${t % 5 === 0 ? 60 : 54}" stroke="currentColor" stroke-opacity=".5"/>`;
        const dot = stage === 1 ? `<circle cx="${X(v)}" cy="50" r="6" fill="var(--isle)"/>` : '';
        main.innerHTML = `<div class="lab"><b>根號夾擠　第 ${i + 1}/3 個</b><div>${escH(label)}</div>
          ${stage === 0 ? '' : `<svg class="nl" viewBox="0 0 360 90" role="img" aria-label="${a} 到 ${a + 1} 的數線"><line x1="24" y1="50" x2="336" y2="50" stroke="currentColor" stroke-width="2"/>${ticks}<text x="30" y="78" text-anchor="middle">${a}</text><text x="330" y="78" text-anchor="middle">${a + 1}</text>${dot}</svg>`}
          <div class="choices">${opts.map(o => `<button class="btn alt" data-o="${o}">${stage === 0 ? o + ' 和 ' + (o + 1) : o.toFixed(1)}</button>`).join('')}</div>
          <div class="msg ${cls}">${escH(msg)}</div><div class="qz-act"><button class="btn alt" id="lexit">回到島上</button><span></span></div></div>`;
        main.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
          const o = +b.dataset.o;
          if (stage === 0) {
            if (o === a) { stage = 1; cls = 'ok'; msg = `對了，${a}² = ${a * a} < ${n} < ${(a + 1) * (a + 1)} = ${a + 1}²。再逼近一點。`; } else { cls = 'no'; msg = `不是。想想哪兩個整數的平方把 ${n} 夾在中間。`; }
          } else if (Math.abs(o - r) < 1e-9) {
            cls = 'ok'; msg = `√${n} ≈ ${r.toFixed(1)}，因為 ${r.toFixed(1)}² = ${(r * r).toFixed(2)}。`; i++; stage = 0; if (i >= 3) { fin = true; msg = '三個數都夾得很準。'; labDone(); }
          } else { cls = 'no'; msg = `不是 ${o.toFixed(1)}。把它平方，看會不會接近 ${n}。`; }
          render();
        });
        $('lexit').onclick = home;
      }
      render();
    },
    /* 坐標尋寶：在方格上點出三個寶藏的位置 */
    coord() {
      const R = 5, S = 28, O = 20, size = O * 2 + R * 2 * S;
      const targets = []; while (targets.length < 3) { const x = rnd(-R, R), y = rnd(-R, R); if ((x || y) && !targets.some(t => t[0] === x && t[1] === y)) targets.push([x, y]); }
      let k = 0, found = 0, msg = '', cls = '', fin = false; const marks = [];
      const quad = (x, y) => x === 0 || y === 0 ? '在坐標軸上' : x > 0 && y > 0 ? '在第一象限' : x < 0 && y > 0 ? '在第二象限' : x < 0 ? '在第三象限' : '在第四象限';
      function render() {
        let g = ''; for (let i = -R; i <= R; i++) { const p = O + (i + R) * S; g += `<line x1="${p}" y1="${O}" x2="${p}" y2="${size - O}" stroke="currentColor" stroke-opacity="${i === 0 ? .8 : .18}" stroke-width="${i === 0 ? 2 : 1}"/><line x1="${O}" y1="${p}" x2="${size - O}" y2="${p}" stroke="currentColor" stroke-opacity="${i === 0 ? .8 : .18}" stroke-width="${i === 0 ? 2 : 1}"/>`; if (i) g += `<text x="${p}" y="${O + R * S + 14}" text-anchor="middle">${i}</text><text x="${O + R * S - 6}" y="${size - p + 4}" text-anchor="end">${i}</text>`; }
        let hit = ''; for (let x = -R; x <= R; x++)for (let y = -R; y <= R; y++) hit += `<circle data-x="${x}" data-y="${y}" cx="${O + (x + R) * S}" cy="${O + (R - y) * S}" r="${S / 2 - 1}" fill="transparent" style="cursor:pointer"/>`;
        const mk = marks.map(m => `<circle cx="${O + (m[0] + R) * S}" cy="${O + (R - m[1]) * S}" r="7" fill="${m[2] ? 'var(--ok)' : 'var(--bad)'}"/>`).join('');
        main.innerHTML = `<div class="lab"><b>坐標尋寶</b>${fin ? `<div>三個寶藏都找到了。</div>` : `<div>第 ${k + 1} 個寶藏在 <b class="mono">(${targets[k][0]}, ${targets[k][1]})</b>，點一下方格上的位置。</div>`}
        <svg class="nl" viewBox="0 0 ${size} ${size}" role="img" aria-label="坐標平面" style="max-width:420px;margin:0 auto"><style>text{font-size:11px}</style>${g}${mk}${fin ? '' : hit}</svg>
        <div class="msg ${cls}">${msg}</div><div class="qz-act"><button class="btn alt" id="lexit">回到島上</button>${fin ? '<button class="btn" id="lagain">再找一輪</button>' : '<span></span>'}</div></div>`;
        main.querySelectorAll('[data-x]').forEach(c => c.onclick = () => {
          const x = +c.dataset.x, y = +c.dataset.y, t = targets[k];
          if (x === t[0] && y === t[1]) { marks.push([x, y, true]); k++; found++; cls = 'ok'; msg = `找到了。(${x}, ${y}) ${quad(x, y)}。`; if (found === 3) { fin = true; msg += ' 三個寶藏全部到手。'; labDone(); } render(); }
          else { cls = 'no'; msg = `你點的是 (${x}, ${y})。先看 x（左右），再看 y（上下），目標在 ${quad(t[0], t[1])}。`; render(); }
        });
        $('lexit').onclick = home; const la = $('lagain'); if (la) la.onclick = LABS.coord;
      }
      render();
    }
  };
  home();
})();

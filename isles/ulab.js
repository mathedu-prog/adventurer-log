/* 單元小實驗（七上先做 12 個）。ULAB.run(代號, 容器, 完成時呼叫, 離開時呼叫, 再玩一次時呼叫)
   每個實驗都是現場隨機出題，全部完成才算過關；答錯只會提示，不扣分。原創設計。 */
(function () {
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[rnd(0, a.length - 1)], shuf = a => MI.shuffle(a);
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a), lcm = (a, b) => a / gcd(a, b) * b;
  const sg = v => v < 0 ? '−' + (-v) : String(v), par = v => v < 0 ? '(−' + (-v) + ')' : String(v);
  const E = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fr = (n, d) => { const g = gcd(n, d); n /= g; d /= g; return d === 1 ? String(n) : n + '/' + d; };
  /* 四個不重複的選項，正解一定在裡面 */
  function opts(ans, wrongs) { const out = [String(ans)]; wrongs.forEach(w => { w = String(w); if (!out.includes(w)) out.push(w); }); return shuf(out.slice(0, 4)); }
  function pad4(ans, wrongs, near) { const w = wrongs.slice(); near.forEach(v => w.push(v)); return opts(ans, w); }

  let H, API;
  const frame = (title, body, msg, cls, extra) => { H.innerHTML = `<div class="lab ul"><b>${title}</b>${body}<div class="msg ${cls || ''}" role="status">${msg || ''}</div><div class="qz-act"><button class="btn alt" id="ulx">回到島上</button>${extra || '<span></span>'}</div></div>`; H.querySelector('#ulx').onclick = API.exit; };
  function finish(title, text) {
    API.done();
    H.innerHTML = `<div class="lab ul"><b>${title}</b><div class="msg ok">${text}</div><div class="qz-act"><button class="btn alt" id="ulx">回到島上</button><button class="btn" id="ula">再玩一次</button></div></div>`;
    H.querySelector('#ulx').onclick = API.exit; H.querySelector('#ula').onclick = API.again;
  }
  /* 通用的「看圖／題目，選擇題，分步驟」流程 */
  function steps(o) {
    let i = 0, j = 0, R = o.gen(0), msg = '', cls = '', solved = false, wrong = new Set();
    function draw() {
      const s = R.steps[j];
      const body = `<div class="ulv">${R.vis || ''}</div><div>${s.q}</div><div class="choices">${s.ch.map((c, k) => `<button class="btn alt ${wrong.has(k) ? 'bad' : ''} ${solved && c === s.ans ? 'good' : ''}" data-k="${k}" ${solved || wrong.has(k) ? 'disabled' : ''}>${c}</button>`).join('')}</div>`;
      const last = i === o.rounds - 1 && j === R.steps.length - 1;
      frame(`${o.title}　第 ${i + 1}/${o.rounds} 題`, body, msg, cls, solved ? `<button class="btn hot" id="ulnx">${last ? '完成' : '下一步'}</button>` : '<span></span>');
      H.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
        const c = s.ch[+b.dataset.k];
        if (c === s.ans) { solved = true; msg = s.ok; cls = 'ok'; } else { wrong.add(+b.dataset.k); msg = s.bad; cls = 'no'; }
        draw();
      });
      const nx = H.querySelector('#ulnx');
      if (nx) nx.onclick = () => { solved = false; wrong = new Set(); msg = ''; cls = ''; if (j < R.steps.length - 1) j++; else if (i < o.rounds - 1) { i++; j = 0; R = o.gen(i); } else return finish(o.title, o.end); draw(); };
    }
    draw();
  }
  const L = {};

  /* 1 絕對值探測 */
  L.absfind = () => {
    const ks = shuf([2, 3, 4, 5, 6, 7, 8]).slice(0, 3); let r = 0, got = new Set(), msg = '', cls = '';
    function draw() {
      const k = ks[r]; let t = '';
      for (let v = -10; v <= 10; v++) { const x = 24 + (v + 10) * 15.6, on = got.has(v); t += `<g data-v="${v}" style="cursor:pointer"><circle cx="${x}" cy="46" r="11" fill="${on ? 'var(--ok)' : 'var(--card2)'}" stroke="var(--line)"/><text x="${x}" y="50" text-anchor="middle" font-size="10" font-family="monospace" fill="${on ? '#fff' : 'currentColor'}">${v}</text></g>`; }
      const svg = `<svg class="nl" viewBox="0 0 350 90" role="img" aria-label="數線 −10 到 10"><line x1="14" y1="46" x2="336" y2="46" stroke="currentColor" stroke-opacity=".4"/><text x="${24 + 10 * 15.6}" y="22" text-anchor="middle" font-size="11" fill="var(--isle)">原點</text>${t}</svg>`;
      frame(`絕對值探測　第 ${r + 1}/3 題`, `<div>點出數線上，所有到原點的距離是 <b class="mono">${k}</b> 的點（有 2 個）。</div>${svg}`, msg, cls);
      H.querySelectorAll('[data-v]').forEach(g => g.onclick = () => {
        const v = +g.dataset.v;
        if (Math.abs(v) === k) { got.add(v); if (got.size === 2) { got = new Set(); msg = ''; if (++r >= 3) return finish('絕對值探測', `三題都找到了。到原點距離相同的兩個點，互為相反數，絕對值都是正的。`); msg = `找到了 ${-k} 和 ${k}，它們的絕對值都是 ${k}。`; cls = 'ok'; return draw(); } msg = `${v} 到原點的距離是 ${k}，還有另一個。`; cls = 'ok'; }
        else { msg = `${v} 到原點的距離是 ${Math.abs(v)}，不是 ${k}。`; cls = 'no'; }
        draw();
      });
    }
    draw();
  };

  /* 2 減號翻轉器 */
  L.subflip = () => steps({ title: '減號翻轉器', rounds: 3, end: '三題都完成了。減去一個數，等於加上它的相反數。', gen(i) {
    const a = rnd(-8, 9), b = rnd(1, 8), neg = i !== 1, bb = neg ? -b : b, ans = a - bb;
    const expr = `${sg(a)} − ${par(bb)}`, cor = `${sg(a)} + ${par(-bb)}`;
    const ch = shuf([cor, `${sg(a)} + ${par(bb)}`, `${sg(-a)} + ${par(-bb)}`, `${sg(-a)} + ${par(bb)}`].filter((v, k, ar) => ar.indexOf(v) === k)).slice(0, 4);
    if (!ch.includes(cor)) ch[0] = cor;
    const chs = shuf(ch);
    const res = pad4(ans, [-ans, a + bb, a + b + 1], [ans + 1, ans - 1, ans + 2]);
    return { vis: `<div class="big mono">${expr} = ?</div>`, steps: [
      { q: '第一步：哪一個算式和它相等？（減去一個數，等於加上它的相反數）', ch: chs, ans: cor, ok: `對，${expr} 就是 ${cor}。`, bad: '減號要換成加號，同時把後面的數換成它的相反數。' },
      { q: '第二步：算出結果。', ch: res, ans: String(ans), ok: `${cor} = ${ans}。`, bad: '在數線上算算看：加正數往右走，加負數往左走。' }] };
  } });

  /* 3 負號計數器 */
  L.negcount = () => steps({ title: '負號計數器', rounds: 3, end: '三題都完成了。連乘時，負號有偶數個結果為正，奇數個結果為負。', gen() {
    const n = rnd(4, 5), vals = []; let negs = 0, prod = 1;
    for (let k = 0; k < n; k++) { const m = rnd(1, 3), s = Math.random() < .5 ? -1 : 1; if (s < 0) negs++; vals.push(s * m); prod *= s * m; }
    if (negs === 0) { vals[0] = -vals[0]; negs = 1; prod = -prod; }
    const ex = vals.map(par).join(' × ');
    return { vis: `<div class="big mono" style="font-size:20px">${ex}</div>`, steps: [
      { q: '第一步：這個連乘式裡，有幾個負數？', ch: opts(negs, [negs + 1, Math.max(0, negs - 1), negs + 2]).sort(), ans: String(negs), ok: `有 ${negs} 個負數。`, bad: '再數一次括號裡有負號的數。' },
      { q: '第二步：結果是正還是負？', ch: ['正', '負'], ans: negs % 2 ? '負' : '正', ok: `${negs} 個負號，${negs % 2 ? '奇數個，結果為負' : '偶數個，結果為正'}。`, bad: '偶數個負號兩兩抵銷變正，奇數個會剩一個。' },
      { q: '第三步：算出結果。', ch: opts(prod, [-prod, prod + (prod > 0 ? 1 : -1), Math.abs(prod) + 2]), ans: String(prod), ok: `答案是 ${sg(prod)}。`, bad: '先決定正負，再把數字相乘。' }] };
  } });

  /* 4 小數點搬家 */
  L.sci = () => {
    const list = shuf([['93000000', 8], ['0.00045', 1], ['5200', 4], ['0.0000031', 1], ['720000', 6], ['0.0082', 1]]).slice(0, 3); let r = 0, p, D, p0, msg = '', cls = '';
    function init() { const [s, pi] = list[r]; D = s.replace('.', ''); p0 = pi; p = pi; }
    function draw() {
      const str = D.slice(0, p) + '<span class="dot">.</span>' + D.slice(p), a = parseFloat(D.slice(0, p) + '.' + D.slice(p)), n = p0 - p;
      frame(`小數點搬家　第 ${r + 1}/3 題`, `<div>移動小數點，讓前面的數 a 落在 1 到 10 之間（1 ≤ a &lt; 10）。</div><div class="big mono" style="font-size:26px;letter-spacing:.06em">${str}</div><div class="moves"><button class="btn alt" id="ulL">◀ 往左一位</button><button class="btn alt" id="ulR">往右一位 ▶</button></div><div class="mono" style="font-size:18px">= <b>${a}</b> × 10<sup>${sg(n)}</sup></div><div><button class="btn hot" id="ulOk">完成，這就是科學記號</button></div>`, msg, cls);
      H.querySelector('#ulL').onclick = () => { if (p > 0) p--; msg = ''; cls = ''; draw(); };
      H.querySelector('#ulR').onclick = () => { if (p < D.length) p++; msg = ''; cls = ''; draw(); };
      H.querySelector('#ulOk').onclick = () => { if (a >= 1 && a < 10) { if (++r >= 3) return finish('小數點搬家', '三題都完成了。小數點往左移 n 位，指數是 +n；往右移 n 位，指數是 −n。'); init(); msg = `對，${a} 在 1 到 10 之間，指數是 ${sg(n)}。`; cls = 'ok'; draw(); } else { msg = a >= 10 ? 'a 還太大了，小數點再往左移。' : 'a 太小了，小數點要往右移。'; cls = 'no'; draw(); } };
    }
    init(); draw();
  };

  /* 5 短除法拆拆樂 */
  L.shortdiv = () => {
    const ns = shuf([24, 36, 60, 72, 84, 90, 126, 150, 180]).slice(0, 2); let r = 0, cur, fs, msg = '', cls = '';
    function init() { cur = ns[r]; fs = []; }
    function draw() {
      const rows = []; let c = ns[r]; fs.forEach(p => { rows.push(`<div class="sd"><span>${p}</span><span class="sdv">${c}</span></div>`); c /= p; }); rows.push(`<div class="sd"><span></span><span class="sdv">${c}</span></div>`);
      const btns = [2, 3, 5, 7].map(p => `<button class="btn alt" data-p="${p}">${p}</button>`).join('');
      frame(`短除法拆拆樂　第 ${r + 1}/2 題`, `<div>把 <b class="mono">${ns[r]}</b> 拆成質數相乘。每一步選一個質數去除，直到商是 1。</div><div class="sdbox">${rows.join('')}</div><div class="choices">${btns}</div>`, msg, cls);
      H.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
        const p = +b.dataset.p;
        if (cur % p) { msg = `${cur} 不能被 ${p} 整除，換一個質數。`; cls = 'no'; return draw(); }
        fs.push(p); cur /= p; msg = ''; cls = '';
        if (cur === 1) {
          const g = {}; fs.forEach(x => g[x] = (g[x] || 0) + 1); const t = Object.keys(g).map(k => g[k] > 1 ? `${k}<sup>${g[k]}</sup>` : k).join(' × ');
          if (++r >= 2) return finish('短除法拆拆樂', `兩題都完成了。${ns[0]} 和 ${ns[1]} 都拆成質數的乘積了，最後一題是 ${ns[1]} = ${t}。`);
          init(); msg = `拆完了：${ns[r - 1]} = ${t}。`; cls = 'ok';
        }
        draw();
      });
    }
    init(); draw();
  };

  /* 6 倍數數線 */
  L.lcmstrip = () => {
    const prs = shuf([[4, 6], [6, 9], [8, 12], [6, 10], [4, 10], [3, 5]]).slice(0, 2); let r = 0, ph = 0, msg = '', cls = '', wrong = new Set();
    function draw() {
      const [a, b] = prs[r], l = lcm(a, b), g = gcd(a, b); let cells = '';
      for (let v = 1; v <= 60; v++) { const ma = v % a === 0, mb = v % b === 0, c = ma && mb ? 'both' : ma ? 'ma' : mb ? 'mb' : ''; cells += `<button class="cell ${c} ${ph > 0 && v === l ? 'hit' : ''}" data-n="${v}" ${ph > 0 ? 'disabled' : ''}>${v}</button>`; }
      const key = `<div class="mono" style="font-size:13px"><span class="cell ma" style="display:inline-block;padding:0 8px">${a} 的倍數</span> <span class="cell mb" style="display:inline-block;padding:0 8px">${b} 的倍數</span> <span class="cell both" style="display:inline-block;padding:0 8px">共同的倍數</span></div>`;
      let q, ch = '';
      if (ph === 0) q = `<div>點一下 <b class="mono">${a}</b> 和 <b class="mono">${b}</b> 的最小公倍數（第一個兩種顏色重疊的數）。</div>`;
      else { q = `<div>再來：${a} 和 ${b} 的最大公因數是多少？</div>`; const w = opts(g, [g * 2, a, b, 1, l]).slice(0, 4); if (!w.includes(String(g))) w[0] = String(g); ch = `<div class="choices">${shuf(w).map((c, k) => `<button class="btn alt ${wrong.has(c) ? 'bad' : ''}" data-g="${c}" ${wrong.has(c) ? 'disabled' : ''}>${c}</button>`).join('')}</div>`; }
      frame(`倍數數線　第 ${r + 1}/2 題`, `${q}${key}<div class="cells">${cells}</div>${ch}`, msg, cls);
      H.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { const v = +b.dataset.n; if (v === l) { ph = 1; msg = `對，${l} 是第一個重疊的數，也是 ${a} 和 ${b} 的最小公倍數。`; cls = 'ok'; } else { msg = v % a === 0 && v % b === 0 ? `${v} 是公倍數，但還有更小的。` : `${v} 不是 ${v % a ? a : b} 的倍數，再找找看。`; cls = 'no'; } draw(); });
      H.querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
        const v = b.dataset.g;
        if (+v === g) { ph = 0; wrong = new Set(); if (++r >= 2) return finish('倍數數線', `兩題都完成了。最大公因數 × 最小公倍數 = 兩數的乘積，例如 ${g} × ${l} = ${a} × ${b}。`); msg = `對，最大公因數是 ${g}。`; cls = 'ok'; } else { wrong.add(v); msg = `${v} 不是最大的，或不能同時整除 ${a} 和 ${b}。`; cls = 'no'; }
        draw();
      });
    }
    draw();
  };

  /* 7 分數條通分 */
  L.fracbar = () => steps({ title: '分數條通分', rounds: 3, end: '三題都完成了。分母不同的分數，要先通分成相同的分母，才能把分子相加。', gen(i) {
    const [da, db] = pick([[2, 3], [3, 4], [4, 6], [2, 5], [3, 6], [2, 4]]), na = rnd(1, da - 1), nb = rnd(1, db - 1), l = lcm(da, db), sa = na * l / da, sb = nb * l / db, tot = sa + sb;
    const bar = (n, d, y, col) => { let s = ''; for (let k = 0; k < d; k++) s += `<rect x="${20 + k * 300 / d}" y="${y}" width="${300 / d}" height="26" fill="${k < n ? col : 'var(--card2)'}" stroke="var(--line)"/>`; return s; };
    const vis = `<svg class="nl" viewBox="0 0 340 100" role="img" aria-label="兩個分數條">${bar(na, da, 6, 'var(--isle)')}${bar(nb, db, 54, '#e0a030')}<text x="170" y="48" text-anchor="middle" font-size="11" fill="currentColor">${na}/${da}</text><text x="170" y="96" text-anchor="middle" font-size="11" fill="currentColor">${nb}/${db}</text></svg><div class="big mono">${na}/${da} + ${nb}/${db} = ?</div>`;
    const dc = opts(l, [da * db === l ? da + db : da * db, da + db, Math.max(da, db) === l ? l + Math.min(da, db) : Math.max(da, db)]);
    const rs = opts(fr(tot, l), [fr(na + nb, da + db), fr(tot + 1, l), fr(Math.max(1, tot - 1), l), fr(sa * sb, l)]);
    return { vis, steps: [
      { q: '第一步：兩個分數條切的格子大小不同，通分時最小的共同分母是多少？', ch: dc, ans: String(l), ok: `${da} 和 ${db} 的最小公倍數是 ${l}，分母統一成 ${l}。`, bad: '共同分母要同時是兩個分母的倍數，越小越好算。' },
      { q: `第二步：${na}/${da} = ${sa}/${l}，${nb}/${db} = ${sb}/${l}。相加後（記得約分）是多少？`, ch: rs, ans: fr(tot, l), ok: `${sa}/${l} + ${sb}/${l} = ${tot}/${l} = ${fr(tot, l)}。`, bad: '分母相同時，只把分子相加，分母不變，最後再約分。' }] };
  } });

  /* 8 指數展開器 */
  L.explaw = () => steps({ title: '指數展開器', rounds: 3, end: '三題都完成了。指數律就是在數連乘的個數：相乘指數相加、相除指數相減、乘方指數相乘。', gen(i) {
    const a = pick([2, 3, 5]), op = ['mul', 'div', 'pow'][i];
    let m, n, q, vis, ans, why, wr;
    const ex = k => Array(k).fill(a).join('×');
    if (op === 'mul') { m = rnd(2, 4); n = rnd(2, 3); ans = m + n; q = `${a}<sup>${m}</sup> × ${a}<sup>${n}</sup> = ${a}<sup>?</sup>`; vis = `<div class="mono">(${ex(m)}) × (${ex(n)})</div>`; why = `一共有 ${m} + ${n} = ${ans} 個 ${a} 相乘。`; wr = [m * n, Math.abs(m - n), m + n + 1]; }
    else if (op === 'div') { m = rnd(4, 6); n = rnd(2, 3); ans = m - n; q = `${a}<sup>${m}</sup> ÷ ${a}<sup>${n}</sup> = ${a}<sup>?</sup>`; vis = `<div class="mono">(${ex(m)}) ÷ (${ex(n)})，上下各消掉 ${n} 個 ${a}</div>`; why = `${m} 個 ${a} 約掉 ${n} 個，剩 ${m} − ${n} = ${ans} 個。`; wr = [m + n, m * n, ans + 1]; }
    else { m = rnd(2, 3); n = rnd(2, 3); ans = m * n; q = `(${a}<sup>${m}</sup>)<sup>${n}</sup> = ${a}<sup>?</sup>`; vis = `<div class="mono">${Array(n).fill('(' + ex(m) + ')').join(' × ')}</div>`; why = `${n} 組、每組 ${m} 個 ${a}，一共 ${m} × ${n} = ${ans} 個。`; wr = [m + n, m ** n, ans + 1]; }
    return { vis: `<div class="big mono" style="font-size:20px">${q}</div>${vis}`, steps: [{ q: '問號裡的指數是多少？', ch: opts(ans, wr).sort((x, y) => x - y), ans: String(ans), ok: why, bad: '把式子展開成連乘，數一數有幾個' + a + '。' }] };
  } });

  /* 9 情境變算式 */
  L.express = () => steps({ title: '情境變算式', rounds: 3, end: '三題都完成了。把情境翻成算式，代入數字就能算出實際的值。', gen(i) {
    const T = [() => { const a = rnd(2, 5), b = rnd(3, 9), v = rnd(2, 8); return { s: `買 ${a} 個蘋果，每個 x 元，再買 1 個 ${b} 元的麵包，一共多少元？`, c: `${a}x + ${b}`, w: [`${a + b}x`, `${a}(x + ${b})`, `${a}x − ${b}`], v, f: x => a * x + b }; },
      () => { const b = rnd(2, 7), v = rnd(2, 8); return { s: `長方形的長是 x 公分、寬是 ${b} 公分，周長是多少公分？`, c: `2(x + ${b})`, w: [`2x + ${b}`, `x + ${b}`, `${b}x`], v, f: x => 2 * (x + b) }; },
      () => { const a = rnd(2, 5), b = rnd(1, 6), v = rnd(3, 9); return { s: `某數 x 的 ${a} 倍再少 ${b}，是多少？`, c: `${a}x − ${b}`, w: [`${a}(x − ${b})`, `x − ${a * b}`, `${b} − ${a}x`], v, f: x => a * x - b }; }];
    const t = T[i % 3](), val = t.f(t.v);
    return { vis: `<div class="mono" style="font-size:15px">${t.s}</div>`, steps: [
      { q: '第一步：哪一個算式是對的？', ch: shuf([t.c, ...t.w]), ans: t.c, ok: `對，${t.c}。`, bad: '一句一句翻：先看「幾倍」「再加」「再少」各對應哪個運算。' },
      { q: `第二步：如果 x = ${t.v}，這個算式的值是多少？`, ch: opts(val, [val + 1, val - 1, val + t.v]).sort((p, q) => p - q), ans: String(val), ok: `把 x = ${t.v} 代進去，${t.c} = ${val}。`, bad: '把 x 換成數字，先乘除、再加減。' }] };
  } });

  /* 10 天秤解方程式 */
  L.balance = () => {
    let r = 0, a, b, c, x0, moves, msg = '', cls = '';
    function init() { a = rnd(2, 5); x0 = rnd(2, 9); b = rnd(1, 9); c = a * x0 + b; moves = 0; }
    const eq = () => `${a === 1 ? '' : a}x${b ? ` + ${b}` : ''} = ${c}`;
    function draw() {
      const done = a === 1 && b === 0, tilt = 0;
      const svg = `<svg class="nl" viewBox="0 0 340 120" role="img" aria-label="天秤"><polygon points="170,100 150,114 190,114" fill="var(--line)"/><line x1="40" y1="50" x2="300" y2="50" stroke="currentColor" stroke-width="3"/><rect x="50" y="52" width="110" height="26" rx="6" fill="var(--isle)" fill-opacity=".25" stroke="var(--isle)"/><text x="105" y="70" text-anchor="middle" font-size="15" font-family="monospace" fill="currentColor">${a === 1 ? '' : a}x${b ? ' + ' + b : ''}</text><rect x="180" y="52" width="110" height="26" rx="6" fill="#e0a030" fill-opacity=".25" stroke="#e0a030"/><text x="235" y="70" text-anchor="middle" font-size="15" font-family="monospace" fill="currentColor">${c}</text></svg>`;
      const ops = done ? '' : `<div class="moves"><button class="btn alt" data-o="sub">兩邊 − ${b || '常數'}</button><button class="btn alt" data-o="add">兩邊 + ${b || '常數'}</button><button class="btn alt" data-o="div">兩邊 ÷ ${a}</button><button class="btn alt" data-o="mul">兩邊 × ${a}</button></div>`;
      frame(`天秤解方程式　第 ${r + 1}/2 題`, `<div>讓 x 單獨留在左邊。每一步，天秤兩邊都要做一樣的運算。</div>${svg}<div class="big mono">${eq()}</div>${ops}${done ? `<div><button class="btn hot" id="ulNx">${r === 1 ? '完成' : '下一題'}</button></div>` : '<div><button class="btn alt" id="ulRs">重來</button></div>'}`, msg, cls);
      H.querySelectorAll('[data-o]').forEach(bt => bt.onclick = () => {
        const o = bt.dataset.o; moves++; cls = 'no';
        if (o === 'sub') { if (!b) msg = '左邊已經沒有常數項了。'; else { c -= b; b = 0; msg = '兩邊都減掉常數項，左邊只剩 x 的項。'; cls = 'ok'; } }
        else if (o === 'add') { if (!b) msg = '左邊已經沒有常數項了。'; else { c += b; b *= 2; msg = '常數項變成兩倍，更複雜了。試試反方向的運算。'; } }
        else if (o === 'div') { if (b) msg = '左邊的常數項不能漏掉，要每一項都除，會出現小數。先把常數項移走。'; else { c /= a; a = 1; msg = '兩邊同除以 x 的係數，x 就單獨了。'; cls = 'ok'; } }
        else msg = '乘上去只會讓 x 的係數更大。要讓 x 單獨，應該用除的。';
        draw();
      });
      const rs = H.querySelector('#ulRs'); if (rs) rs.onclick = () => { init(); msg = ''; cls = ''; draw(); };
      const nx = H.querySelector('#ulNx'); if (nx) nx.onclick = () => { if (r === 1) return finish('天秤解方程式', `兩題都完成了。解方程式就是兩邊做相同的運算，把 x 留在一邊。最後別忘了代回去檢查。`); r++; init(); msg = `解出 x = ${c}。代回去檢查：左右兩邊相等。`; cls = 'ok'; draw(); };
    }
    init(); draw();
  };

  /* 11 應用題翻譯機 */
  L.wordeq = () => steps({ title: '應用題翻譯機', rounds: 3, end: '三題都完成了。列式後解出 x，別忘了回頭檢查合不合題意。', gen(i) {
    const T = [() => { const x = rnd(40, 90), a = rnd(2, 5), p = rnd(6, 15), r = x - a * p; return { s: `小明原有 x 元，買了 ${a} 枝筆，每枝 ${p} 元，還剩 ${r} 元。`, c: `x − ${a}×${p} = ${r}`, w: [`x + ${a}×${p} = ${r}`, `${a}x − ${p} = ${r}`, `x − ${a} = ${r}`], x }; },
      () => { const x = rnd(3, 12), a = rnd(2, 5), b = rnd(2, 9), T2 = a * x + b; return { s: `某數的 ${a} 倍加上 ${b}，等於 ${T2}。`, c: `${a}x + ${b} = ${T2}`, w: [`${a}(x + ${b}) = ${T2}`, `${a}x − ${b} = ${T2}`, `${a} + ${b}x = ${T2}`], x }; },
      () => { const x = rnd(4, 12), a = rnd(2, 4), d = (a - 1) * x; return { s: `哥哥的年齡是弟弟（x 歲）的 ${a} 倍，兩人相差 ${d} 歲。`, c: `${a}x − x = ${d}`, w: [`${a}x + x = ${d}`, `${a}x = ${d}`, `x − ${a} = ${d}`], x }; }];
    const t = T[i % 3]();
    return { vis: `<div class="mono" style="font-size:15px">${t.s}</div>`, steps: [
      { q: '第一步：哪一個方程式，把題目翻對了？', ch: shuf([t.c, ...t.w]), ans: t.c, ok: `對，${t.c}。`, bad: '一句一句對照題目：先看誰是 x，再找出「相等」的關係。' },
      { q: '第二步：解出 x。', ch: opts(t.x, [t.x + 1, t.x - 1, t.x + 2, t.x * 2]).sort((p, q) => p - q), ans: String(t.x), ok: `x = ${t.x}。代回題目檢查：符合條件，而且是合理的數字。`, bad: '用移項解方程式，兩邊做相同的運算。' }] };
  } });

  /* 12 折扣比一比 */
  L.deal = () => steps({ title: '折扣比一比', rounds: 3, end: '三題都完成了。「打 N 折」就是原價乘上 N/10，先算出價錢再比較最準。', gen() {
    const P = pick([400, 600, 800, 1000, 1200, 1500]); let z, cut, pa, pb;
    for (; ;) { z = pick([6, 7, 7.5, 8, 8.5, 9]); pa = Math.round(P * z / 10); cut = pick([50, 80, 100, 120, 150, 200, 250]); pb = P - cut; if (pa !== pb && cut < P * .5) break; }
    const cheap = pa < pb ? 'A' : 'B', diff = Math.abs(pa - pb);
    return { vis: `<div class="mono" style="font-size:15px">同一件商品，原價 ${P} 元。<br>A 店：打 ${z} 折　B 店：直接折 ${cut} 元</div>`, steps: [
      { q: '第一步：哪一家比較便宜？', ch: ['A 店', 'B 店', '一樣'], ans: cheap + ' 店', ok: `A 店要 ${P} × ${z / 10} = ${pa} 元，B 店要 ${P} − ${cut} = ${pb} 元。`, bad: '先分別算出兩家的價錢，再比較。打 N 折是乘上 N/10。' },
      { q: '第二步：便宜的那一家，比另一家少付多少元？', ch: opts(diff, [diff + 10, Math.abs(P - pa - cut), diff * 2, cut]).sort((p, q) => p - q), ans: String(diff), ok: `${Math.max(pa, pb)} − ${Math.min(pa, pb)} = ${diff} 元。`, bad: '用兩家的價錢相減，大的減小的。' }] };
  } });

  /* ===== 七下 B 島 ===== */
  const ns = s => +String(s).replace('−', '-');                 // 「−3」→ -3
  const nums = (ans, wrongs) => opts(sg(ans), wrongs.map(sg)).sort((p, q) => ns(p) - ns(q));
  const pt = (x, y) => `(${sg(x)}, ${sg(y)})`;
  const OP = { '>': '&gt;', '<': '&lt;', '≥': '≥', '≤': '≤' }, FLIP = { '>': '<', '<': '>', '≥': '≤', '≤': '≥' };
  const GX = x => 110 + 20 * x, GY = y => 110 - 20 * y;
  /* 坐標方格圖：pts [{x,y,l}]，lines [{a,b,c,col,dash}]（ax+by=c） */
  function grid(pts, lines) {
    let s = `<svg class="nl" viewBox="0 0 220 220" style="max-width:250px;margin:0 auto" role="img" aria-label="直角坐標平面，範圍 −5 到 5">`;
    for (let v = -5; v <= 5; v++) {
      const o = v ? .12 : .65;
      s += `<line x1="${GX(v)}" y1="10" x2="${GX(v)}" y2="210" stroke="currentColor" stroke-opacity="${o}"/><line x1="10" y1="${GY(v)}" x2="210" y2="${GY(v)}" stroke="currentColor" stroke-opacity="${o}"/>`;
      if (v) s += `<text x="${GX(v)}" y="${GY(0) + 10}" text-anchor="middle" style="font-size:8px">${sg(v)}</text><text x="${GX(0) - 3}" y="${GY(v) + 2.5}" text-anchor="end" style="font-size:8px">${sg(v)}</text>`;
    }
    s += `<text x="204" y="${GY(0) - 4}" style="font-size:10px">x</text><text x="${GX(0) + 4}" y="18" style="font-size:10px">y</text>`;
    (lines || []).forEach(L => {
      let x1, y1, x2, y2;
      if (L.b === 0) { x1 = x2 = L.c / L.a; y1 = -5.5; y2 = 5.5; } else { x1 = -5.5; x2 = 5.5; y1 = (L.c - L.a * x1) / L.b; y2 = (L.c - L.a * x2) / L.b; }
      s += `<line x1="${GX(x1)}" y1="${GY(y1)}" x2="${GX(x2)}" y2="${GY(y2)}" stroke="${L.col || 'var(--ok)'}" stroke-width="2" ${L.dash ? 'stroke-dasharray="5 3"' : ''}/>`;
    });
    (pts || []).forEach(p => { s += `<circle cx="${GX(p.x)}" cy="${GY(p.y)}" r="4.5" fill="var(--accent)"/>` + (p.l ? `<text x="${GX(p.x) + 6}" y="${GY(p.y) - 6}" style="font-size:12px;font-weight:700;fill:var(--accent)">${p.l}</text>` : ''); });
    return s + '</svg>';
  }

  /* 13 解的探險 */
  L.solpair = () => steps({ title: '解的探險', rounds: 3, end: '三題都完成了。二元一次方程式有無限多組解；x 每增加 1，y 就會跟著改變固定的量。', gen() {
    const a = rnd(2, 4), x0 = rnd(1, 4), y0 = rnd(1, 6), c = a * x0 + y0, eq = `${a}x + y = ${c}`;
    const ws = [[y0, x0], [x0 + 1, y0], [x0, y0 + 1], [x0 - 1, y0], [x0 + 2, y0 - 1]].filter(w => a * w[0] + w[1] !== c).map(w => pt(w[0], w[1]));
    const y1 = y0 - a;
    return { vis: `<div class="mono" style="font-size:16px">${eq}</div>`, steps: [
      { q: '第一步：哪一組 (x, y) 是這個方程式的解？（代進去，左右要相等）', ch: opts(pt(x0, y0), ws), ans: pt(x0, y0), ok: `${a} × ${x0} + ${y0} = ${c}，左右相等，所以 ${pt(x0, y0)} 是一組解。`, bad: '把 x、y 代進去算算看，左邊要等於右邊；順序是 (x, y)，不能交換。' },
      { q: `第二步：如果 x 變成 ${x0 + 1}（增加 1），要讓方程式成立，y 要變成多少？`, ch: nums(y1, [y0 + a, y0, y1 - 1, y0 - 1]), ans: sg(y1), ok: `${a} × ${x0 + 1} + y = ${c}，所以 y = ${sg(y1)}。x 每加 1，y 就少 ${a}；這樣的解可以一直找下去，有無限多組。`, bad: `代入 x = ${x0 + 1}：${a} × ${x0 + 1} + y = ${c}，再解出 y。` }] };
  } });

  /* 14 消去大挑戰 */
  L.elim = () => steps({ title: '消去大挑戰', rounds: 3, end: '三題都完成了。消去法的重點：先讓某個未知數的係數「相同或相反」，加減之後就只剩一元一次方程式。', gen(i) {
    const t = (i + rnd(0, 2)) % 3; let x0, y0, e1, e2, how, v1, val, v2, v2val, why;
    if (t === 0) { x0 = rnd(3, 7); y0 = rnd(1, x0 - 1); e1 = `x + y = ${x0 + y0}`; e2 = `x − y = ${x0 - y0}`; how = '兩式相加'; v1 = 'x'; val = x0; v2 = 'y'; v2val = y0; why = `y 的係數是 +1 和 −1（相反），相加後 y 消失：2x = ${2 * x0}，x = ${x0}。`; }
    else if (t === 1) { x0 = rnd(1, 6); y0 = rnd(1, 6); e1 = `2x + y = ${2 * x0 + y0}`; e2 = `x + y = ${x0 + y0}`; how = '兩式相減'; v1 = 'x'; val = x0; v2 = 'y'; v2val = y0; why = `y 的係數都是 +1（相同），相減後 y 消失：x = ${2 * x0 + y0} − ${x0 + y0} = ${x0}。`; }
    else { x0 = rnd(1, 6); y0 = rnd(1, 6); e1 = `x + 2y = ${x0 + 2 * y0}`; e2 = `x + y = ${x0 + y0}`; how = '兩式相減'; v1 = 'y'; val = y0; v2 = 'x'; v2val = x0; why = `x 的係數都是 +1（相同），相減後 x 消失：y = ${x0 + 2 * y0} − ${x0 + y0} = ${y0}。`; }
    const a2 = `${v1} = ${sg(val)}`;
    return { vis: `<div class="mono" style="font-size:16px">①　${e1}<br>②　${e2}</div>`, steps: [
      { q: '第一步：要消去一個未知數，最直接的做法是？', ch: ['兩式相加', '兩式相減', '先把 ① 乘 3，再相加'], ans: how, ok: why, bad: '先看哪個未知數的係數「相同」（用減）或「相反」（用加），把它消掉。' },
      { q: `第二步：消去後，先求出的是哪個未知數？它等於多少？`, ch: opts(a2, [`${v1 === 'x' ? 'y' : 'x'} = ${sg(val)}`, `${v1} = ${sg(val + 1)}`, `${v1} = ${sg(val - 1)}`]), ans: a2, ok: `${a2}。`, bad: '照第一步的做法，把兩式的左邊、右邊分別相加（相減），再解一元一次方程式。' },
      { q: `第三步：把 ${a2} 代回 ②，求出 ${v2}。`, ch: opts(`${v2} = ${sg(v2val)}`, [`${v2} = ${sg(v2val + 1)}`, `${v2} = ${sg(v2val - 1)}`, `${v2} = ${sg(val)}`]), ans: `${v2} = ${sg(v2val)}`, ok: `${v2} = ${sg(v2val)}。解是 (x, y) = ${pt(x0, y0)}，兩個式子都成立。`, bad: `把 ${a2} 代入 ②：${e2}，再解出 ${v2}。` }] };
  } });

  /* 15 列式小幫手 */
  L.wordsys = () => steps({ title: '列式小幫手', rounds: 3, end: '三題都完成了。先設未知數，找出兩個等量關係（數量一式、錢或腳數一式），再解聯立方程式。', gen(i) {
    const T = [0, 1, 2][i % 3], make = (a, b, H, Tt) => ({ c: `x + y = ${H}；${a}x + ${b}y = ${Tt}`, w: [`x + y = ${H}；${b}x + ${a}y = ${Tt}`, `x + y = ${Tt}；${a}x + ${b}y = ${H}`, `x + y = ${H}；${a}x − ${b}y = ${Tt}`] });
    let vis, q2, ans, ok, S;
    if (T === 0) { const x0 = rnd(3, 9), y0 = rnd(2, 8), H = x0 + y0, F = 2 * x0 + 4 * y0; S = make(2, 4, H, F); vis = `籠子裡有雞和兔，共 ${H} 隻，腳共 ${F} 隻。設雞 x 隻、兔 y 隻。`; q2 = '第二步：兔有幾隻？'; ans = y0; ok = `${y0} 隻兔。檢查：雞 ${x0} 隻，頭 ${H} 個，腳 ${2 * x0} + ${4 * y0} = ${F} 隻。`; }
    else if (T === 1) { const a = pick([100, 150, 200]), b = pick([50, 80]), x0 = rnd(2, 6), y0 = rnd(2, 6), H = x0 + y0, Tt = a * x0 + b * y0; S = make(a, b, H, Tt); vis = `大人票 ${a} 元、兒童票 ${b} 元。一團共 ${H} 人，共付 ${Tt} 元。設大人 x 人、兒童 y 人。`; q2 = '第二步：大人有幾人？'; ans = x0; ok = `大人 ${x0} 人。檢查：兒童 ${y0} 人，${a} × ${x0} + ${b} × ${y0} = ${Tt} 元。`; }
    else { const x0 = rnd(2, 7), y0 = rnd(1, 6), H = x0 + y0, Tt = 5 * x0 + 10 * y0; S = make(5, 10, H, Tt); vis = `存錢筒裡有 5 元和 10 元硬幣，共 ${H} 枚，總共 ${Tt} 元。設 5 元 x 枚、10 元 y 枚。`; q2 = '第二步：10 元硬幣有幾枚？'; ans = y0; ok = `10 元硬幣 ${y0} 枚。檢查：5 元 ${x0} 枚，${5 * x0} + ${10 * y0} = ${Tt} 元。`; }
    return { vis: `<div>${vis}</div>`, steps: [
      { q: '第一步：哪一組聯立方程式，符合題目？', ch: shuf([S.c, ...S.w]), ans: S.c, ok: `對，${S.c}。第一式是「數量」，第二式是「腳數／金額」。`, bad: '逐句對照：總數量放一式；每個單價（或腳數）乘上數量，加起來等於總和，放另一式。' },
      { q: q2, ch: nums(ans, [ans + 1, ans - 1, ans + 2, ans * 2]), ans: sg(ans), ok, bad: '解聯立方程式，可用加減消去法或代入消去法。' }] };
  } });

  /* 16 坐標偵察兵 */
  L.quad = () => steps({ title: '坐標偵察兵', rounds: 3, end: '三題都完成了。象限看正負號；對 x 軸對稱改 y 的正負，對 y 軸對稱改 x 的正負；坐標軸上的點不屬於任何象限。', gen(i) {
    let a, b; const onAxis = i === 2;
    if (onAxis) { const v = pick([-4, -3, -2, 2, 3, 4, 5]); if (rnd(0, 1)) { a = v; b = 0; } else { a = 0; b = v; } }
    else { do { a = rnd(-5, 5); b = rnd(-5, 5); } while (!a || !b); }
    const P = pt(a, b), s0 = { q: '第一步：點 P 的坐標是？（先讀橫的 x，再讀直的 y）', ch: opts(P, onAxis ? [pt(b, a), pt(-a, -b), pt(a + 1, b)] : [pt(b, a), pt(-a, b), pt(a, -b), pt(-a, -b)]), ans: P, ok: `P 的坐標是 ${P}。`, bad: '從原點先往左右數 x，再往上下數 y；順序是 (x, y)。' };
    if (onAxis) return { vis: grid([{ x: a, y: b, l: 'P' }]), steps: [s0,
      { q: '第二步：P 的位置是？', ch: ['在 x 軸上', '在 y 軸上', '在原點', '在第一象限'], ans: b === 0 ? '在 x 軸上' : '在 y 軸上', ok: `${b === 0 ? 'y 坐標是 0，所以在 x 軸上' : 'x 坐標是 0，所以在 y 軸上'}。坐標軸上的點不屬於任何象限。`, bad: 'x 坐標是 0 的點在 y 軸上；y 坐標是 0 的點在 x 軸上。' },
      { q: '第三步：P 到原點的距離是多少個單位？', ch: nums(Math.abs(a + b), [Math.abs(a + b) + 1, Math.abs(a + b) - 1, Math.abs(a + b) * 2]).filter(s => ns(s) > 0), ans: String(Math.abs(a + b)), ok: `在坐標軸上，距離就是不為 0 的那個坐標的絕對值：${Math.abs(a + b)}。`, bad: '在軸上沿著軸數幾格就是距離。' }] };
    const qd = a > 0 && b > 0 ? 1 : a < 0 && b > 0 ? 2 : a < 0 ? 3 : 4, axis = i === 0 ? 'x' : 'y', r = axis === 'x' ? pt(a, -b) : pt(-a, b);
    return { vis: grid([{ x: a, y: b, l: 'P' }]), steps: [s0,
      { q: '第二步：P 在第幾象限？', ch: ['第一象限', '第二象限', '第三象限', '第四象限'], ans: ['', '第一象限', '第二象限', '第三象限', '第四象限'][qd], ok: `x ${a > 0 ? '是正' : '是負'}、y ${b > 0 ? '是正' : '是負'}，在第${['', '一', '二', '三', '四'][qd]}象限。`, bad: '右上第一、左上第二、左下第三、右下第四；看 x、y 的正負號。' },
      { q: `第三步：P 對 ${axis} 軸的對稱點，坐標是？`, ch: opts(r, axis === 'x' ? [pt(-a, b), pt(-a, -b), pt(b, a), pt(a, b)] : [pt(a, -b), pt(-a, -b), pt(b, a), pt(a, b)]), ans: r, ok: axis === 'x' ? `對 x 軸對稱，x 不變、y 變號：${r}。` : `對 y 軸對稱，y 不變、x 變號：${r}。`, bad: axis === 'x' ? '對 x 軸對稱，是上下翻過去：哪個坐標會變號？' : '對 y 軸對稱，是左右翻過去：哪個坐標會變號？' }] };
  } });

  /* 17 圖形偵探 */
  L.linegraph = () => steps({ title: '圖形偵探', rounds: 3, end: '三題都完成了。直線上的點都是方程式的解；兩條直線的交點，同時滿足兩個方程式，就是聯立方程式的解。', gen(i) {
    if (i === 2) {
      const px = rnd(-3, 3), py = pick([-3, -2, -1, 1, 2, 3]), s = px + py, d = px - py, A = pt(px, py);
      return { vis: `<div class="mono">綠線：x + y = ${sg(s)}　橘線：x − y = ${sg(d)}</div>` + grid([], [{ a: 1, b: 1, c: s, col: 'var(--ok)' }, { a: 1, b: -1, c: d, col: '#e67e22' }]), steps: [
        { q: '第一步：兩條直線的交點，坐標是？', ch: opts(A, [pt(py, px), pt(-px, py), pt(px, -py), pt(px + 1, py)]), ans: A, ok: `交點是 ${A}。`, bad: '找兩條線交叉的那一格，再讀出 (x, y)。' },
        { q: '第二步：把交點的坐標代入 x + y，會得到多少？', ch: nums(s, [s + 1, s - 1, d, s + 2]), ans: sg(s), ok: `${sg(px)} + ${par(py)} = ${sg(s)}。交點同時在兩條線上，同時滿足兩個式子，所以它就是 x + y = ${sg(s)}、x − y = ${sg(d)} 的解。`, bad: '交點在綠線上，代入綠線的式子，左邊會等於右邊。' }] };
    }
    const t = pick([[1, 1], [1, -1], [2, 1], [1, 1]]), a = t[0], b = t[1]; let c, ps;
    for (; ;) { c = rnd(-3, 3); ps = []; for (let x = -5; x <= 5; x++) { const y = (c - a * x) / b; if (Number.isInteger(y) && y >= -5 && y <= 5) ps.push([x, y]); } if (ps.length >= 4) break; }
    const eq = `${a === 1 ? '' : a}x ${b > 0 ? '+' : '−'} y = ${sg(c)}`, on = (x, y) => a * x + b * y === c, p = pick(ps), cand = [[p[0] + 1, p[1]], [p[0], p[1] + 1], [p[1], p[0]], [-p[0], p[1]], [p[0], p[1] - 1]].filter(q => !on(q[0], q[1]) && Math.abs(q[0]) <= 5 && Math.abs(q[1]) <= 5);
    const v = c / b, A = pt(0, v);
    return { vis: `<div class="mono">直線：${eq}</div>` + grid([], [{ a, b, c }]), steps: [
      { q: '第一步：哪一個點，在這條直線上？（把坐標代進方程式檢查）', ch: opts(pt(p[0], p[1]), cand.map(q => pt(q[0], q[1]))), ans: pt(p[0], p[1]), ok: `${pt(p[0], p[1])} 代入 ${eq} 成立，它在直線上。`, bad: '直線上的點，坐標都會讓方程式成立；代進去算算看。' },
      { q: '第二步：這條直線和 y 軸相交的點，坐標是？（交在 y 軸上，x 一定是 0）', ch: opts(A, [pt(v, 0), pt(0, -v), pt(0, v + 1), pt(0, v - 1), pt(0, v + 2)]), ans: A, ok: `令 x = 0，得 y = ${sg(v)}，交點是 ${A}。`, bad: '在 y 軸上的點 x = 0；把 x = 0 代入方程式求 y。' }] };
  } });

  /* 18 比例解謎 */
  L.ratio = () => steps({ title: '比例解謎', rounds: 3, end: '三題都完成了。比例式 a : b = c : d，內項積 b × c 等於外項積 a × d，所以可以用乘法解出缺少的數。', gen() {
    const base = pick([[1, 2], [1, 3], [2, 3], [3, 4], [2, 5], [3, 5], [1, 4], [4, 5]]); let m1, m2; do { m1 = rnd(2, 6); m2 = rnd(2, 6); } while (m1 === m2);
    const v = [base[0] * m1, base[1] * m1, base[0] * m2, base[1] * m2], u = rnd(0, 3), val = v[u], t = v.map((n, k) => k === u ? 'x' : String(n));
    const [A, B, C, D] = t, ans = val, cor = `${B} × ${C} = ${A} × ${D}`;
    return { vis: `<div class="mono" style="font-size:17px">${A} : ${B} = ${C} : ${D}</div>`, steps: [
      { q: '第一步：依「內項積 = 外項積」，哪一個式子是對的？', ch: shuf([cor, `${A} × ${B} = ${C} × ${D}`, `${A} × ${C} = ${B} × ${D}`, `${A} + ${D} = ${B} + ${C}`]), ans: cor, ok: `內項是 ${B} 和 ${C}，外項是 ${A} 和 ${D}，所以 ${cor}。`, bad: 'a : b = c : d 的外項是 a、d（頭尾），內項是 b、c（中間兩個）。' },
      { q: '第二步：x 等於多少？', ch: nums(ans, [ans + 1, ans + 2, ans * 2, ans - 1].filter(w => w > 0)), ans: sg(ans), ok: `x = ${ans}。檢查：${v[0]} : ${v[1]} = ${v[2]} : ${v[3]}，兩個比的比值相同。`, bad: '把第一步的式子，用移項或除法解出 x。' }] };
  } });

  /* 19 正反比判斷 */
  L.prop = () => steps({ title: '正反比判斷', rounds: 3, end: '三題都完成了。正比是「商固定」（一個變 2 倍，另一個也變 2 倍）；反比是「積固定」（一個變 2 倍，另一個變 1/2）。', gen(i) {
    const inv = i === 1 || (i === 2 && rnd(0, 1));
    if (!inv) {
      const p = pick([12, 15, 20, 25, 30]), n1 = rnd(2, 5), n2 = rnd(6, 9), A = n2 * p;
      return { vis: `<div>買 ${n1} 本筆記本要 ${n1 * p} 元。（每本價錢相同）<br>買 ${n2} 本要多少元？</div>`, steps: [
        { q: '第一步：總價與本數的關係是？', ch: ['成正比', '成反比', '兩者都不是'], ans: '成正比', ok: '本數變 2 倍，總價也變 2 倍；總價 ÷ 本數 = 單價，是固定的。', bad: '想一想：買越多本，總價是變多還是變少？商（總價 ÷ 本數）是否固定？' },
        { q: '第二步：買 ' + n2 + ' 本要多少元？', ch: nums(A, [A + p, A - p, A * 2, n1 * p + n2 - n1]).filter(s => ns(s) > 0), ans: String(A), ok: `${n2} × ${p} = ${A} 元。`, bad: '先算單價，再乘上本數。' }] };
    }
    const [a, b, c, d] = pick([[6, 4, 8, 3], [4, 6, 3, 8], [3, 8, 6, 4], [12, 2, 8, 3], [9, 4, 6, 6], [5, 6, 10, 3]]);
    return { vis: `<div>${a} 個人合作，${b} 天可以完成一項工作。（每個人的工作速度相同）<br>如果改成 ${c} 個人，要幾天完成？</div>`, steps: [
      { q: '第一步：人數與所需天數的關係是？', ch: ['成正比', '成反比', '兩者都不是'], ans: '成反比', ok: '人數變 2 倍，天數變 1/2；人數 × 天數 = 工作總量，是固定的。', bad: '想一想：人越多，天數是變多還是變少？乘積（人數 × 天數）是否固定？' },
      { q: `第二步：${c} 個人要幾天完成？`, ch: opts(String(d), [fr(b * c, a), b + (c - a), b - (c - a), b * 2].filter(w => String(w) !== String(d) && (typeof w === 'string' || w > 0))), ans: String(d), ok: `人數 × 天數固定：${a} × ${b} = ${a * b}，${c} × ${d} = ${a * b}，所以 ${d} 天。`, bad: '反比的積固定：先算出 人數 × 天數 的總量，再除以新的人數。' }] };
  } });

  /* 20 數線畫圖大師 */
  L.ineqgraph = () => {
    const px = v => 15 + (v + 5) * 19, svgOf = (n, op) => {
      const closed = op === '≥' || op === '≤', right = op === '>' || op === '≥'; let s = `<svg viewBox="0 0 220 44" style="width:100%;max-width:230px" role="img" aria-label="數線圖">`;
      for (let v = -5; v <= 5; v++) s += `<line x1="${px(v)}" y1="22" x2="${px(v)}" y2="26" stroke="currentColor"/><text x="${px(v)}" y="39" text-anchor="middle" font-size="8" fill="currentColor">${sg(v)}</text>`;
      s += `<line x1="6" y1="24" x2="214" y2="24" stroke="currentColor" stroke-opacity=".55"/>`;
      const x1 = px(n), x2 = right ? 212 : 8;
      s += `<line x1="${x1}" y1="14" x2="${x2}" y2="14" stroke="var(--accent)" stroke-width="3"/><polygon points="${x2},14 ${x2 + (right ? -6 : 6)},10 ${x2 + (right ? -6 : 6)},18" fill="var(--accent)"/><line x1="${x1}" y1="14" x2="${x1}" y2="24" stroke="var(--accent)" stroke-dasharray="2 2"/><circle cx="${x1}" cy="14" r="4.5" fill="${closed ? 'var(--accent)' : 'var(--card)'}" stroke="var(--accent)" stroke-width="2"/>`;
      return s + '</svg>';
    };
    return steps({ title: '數線畫圖大師', rounds: 3, end: '三題都完成了。空心圈不含邊界（> 、＜），實心圈含邊界（≥ 、≤）；大於往右、小於往左。', gen(i) {
      const op = shuf(['>', '≥', '<', '≤'])[0], n = rnd(-3, 3), ops = ['>', '≥', '<', '≤'], ch = ops.map(o => svgOf(n, o)), ans = svgOf(n, op), right = op === '>' || op === '≥', strict = op === '>' || op === '<';
      let sol, wr; if (strict) { const k = rnd(1, 3); sol = right ? n + k : n - k; wr = right ? [n, n - 1, n - 2] : [n, n + 1, n + 2]; } else { sol = n; wr = right ? [n - 1, n - 2, n - 3] : [n + 1, n + 2, n + 3]; }
      return { vis: `<div class="mono" style="font-size:17px">x ${OP[op]} ${sg(n)}</div>`, steps: [
        { q: `第一步：哪一張數線圖，表示 x ${OP[op]} ${sg(n)}？`, ch: shuf(ch), ans, ok: `${strict ? '空心圈：' + sg(n) + ' 本身不是解' : '實心圈：' + sg(n) + ' 也是解'}，並且往${right ? '右（大於）' : '左（小於）'}畫。`, bad: '兩個重點：圈是空心還是實心（含不含邊界）？箭頭往哪一邊？' },
        { q: `第二步：下列哪一個數，是 x ${OP[op]} ${sg(n)} 的解？`, ch: nums(sol, wr), ans: sg(sol), ok: strict ? `${sg(sol)} ${OP[op]} ${sg(n)} 成立。注意：${sg(n)} 本身不符合，因為 ${sg(n)} 不${right ? '大於' : '小於'} ${sg(n)}。` : `${sg(sol)} ${OP[op]} ${sg(n)} 成立；有「等於」，所以邊界 ${sg(n)} 也是解。`, bad: '把每個數代進不等式，看看是否成立。' }] };
    } });
  };

  /* 21 不等號翻轉站 */
  L.negineq = () => steps({ title: '不等號翻轉站', rounds: 3, end: '三題都完成了。兩邊同乘或同除以正數，不等號不變；同乘或同除以負數，不等號要反向。', gen(i) {
    const neg = i !== 1, a = (neg ? -1 : 1) * pick([2, 3, 4]), t = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]), c = a * t, op = pick(['>', '<', '≥', '≤']), no = neg ? FLIP[op] : op, other = neg ? op : FLIP[op];
    return { vis: `<div class="mono" style="font-size:17px">${sg(a)}x ${OP[op]} ${sg(c)}</div>`, steps: [
      { q: `第一步：兩邊同除以 ${sg(a)}（${a < 0 ? '負數' : '正數'}），不等號要怎麼辦？`, ch: ['不等號方向不變', '不等號要反向'], ans: neg ? '不等號要反向' : '不等號方向不變', ok: neg ? '除以負數，不等號要反向。' : '除以正數，不等號方向不變。', bad: '看看除的數是正的還是負的：只有負數才會讓不等號翻轉。' },
      { q: '第二步：解是哪一個？', ch: opts(`x ${OP[no]} ${sg(t)}`, [`x ${OP[other]} ${sg(t)}`, `x ${OP[op]} ${sg(-t)}`, `x ${OP[FLIP[op]]} ${sg(-t)}`]), ans: `x ${OP[no]} ${sg(t)}`, ok: `${sg(c)} ÷ ${par(a)} = ${sg(t)}，所以 x ${OP[no]} ${sg(t)}。可以選一個數代回原式檢查。`, bad: `先看第一步的不等號，再算 ${sg(c)} ÷ ${par(a)}。` }] };
  } });

  /* 22 三數大調查 */
  L.stat = () => steps({ title: '三數大調查', rounds: 2, end: '兩題都完成了。眾數看次數最多；中位數要先排序再找中間；平均數是總和除以個數。', gen() {
    let arr, tries = 0; const mo = a => { const c = {}; a.forEach(v => c[v] = (c[v] || 0) + 1); const m = Math.max(...Object.values(c)); const ks = Object.keys(c).filter(k => c[k] === m); return m >= 2 && ks.length === 1 ? +ks[0] : null; };
    do { arr = Array.from({ length: 7 }, () => rnd(1, 9)); tries++; } while (tries < 3000 && (mo(arr) === null || arr.reduce((p, q) => p + q, 0) % 7));
    if (tries >= 3000) arr = [5, 1, 7, 5, 2, 9, 6];
    const pool = shuf([1, 2, 3, 4, 5, 6, 7, 8, 9]), so = arr.slice().sort((p, q) => p - q), mode = mo(arr), med = so[3], mean = arr.reduce((p, q) => p + q, 0) / 7;
    return { vis: `<div class="mono" style="font-size:17px">資料：${arr.join('、')}</div>`, steps: [
      { q: '第一步：眾數是多少？（出現最多次的數）', ch: nums(mode, [med, mean, ...so.filter(v => v !== mode), ...pool]), ans: sg(mode), ok: `${mode} 出現最多次，眾數是 ${mode}。`, bad: '數一數每個數出現幾次，次數最多的就是眾數。' },
      { q: '第二步：中位數是多少？（先由小到大排好）', ch: nums(med, [arr[3], mean, mode, so[2], so[4], ...pool].filter(v => v !== med)), ans: sg(med), ok: `排好：${so.join('、')}。7 個數，正中間是第 4 個，中位數是 ${med}。`, bad: '一定要先由小到大排好，再取正中間（第 4 個）。' },
      { q: '第三步：平均數是多少？', ch: nums(mean, [med, mode, mean + 1, mean - 1, ...pool].filter(v => v !== mean)), ans: sg(mean), ok: `總和 ${so.join(' + ')} = ${mean * 7}，÷ 7 = ${mean}。`, bad: '平均數 = 全部加起來 ÷ 個數（7 個）。' }] };
  } });

  /* 23 鏡子點點名 */
  L.sym = () => steps({ title: '鏡子點點名', rounds: 3, end: '三題都完成了。對稱點到對稱軸的距離相等，所以兩個對稱點的距離，是點到對稱軸距離的 2 倍。', gen(i) {
    let a, b, k = 0; const mode = ['x', 'y', 'k'][i];
    for (; ;) { a = rnd(-3, 3); b = rnd(-3, 3); k = rnd(1, 2); if (!a || !b) continue; if (mode === 'k' && (a === k || 2 * k - a > 5 || 2 * k - a < -5)) continue; break; }
    const r = mode === 'x' ? [a, -b] : mode === 'y' ? [-a, b] : [2 * k - a, b], axisName = mode === 'k' ? `直線 x = ${k}` : mode + ' 軸', R = pt(r[0], r[1]);
    const dist = mode === 'x' ? Math.abs(b) : mode === 'y' ? Math.abs(a) : Math.abs(a - k), len = 2 * dist;
    const wr = mode === 'x' ? [pt(-a, b), pt(-a, -b), pt(b, a), pt(a, b)] : mode === 'y' ? [pt(a, -b), pt(-a, -b), pt(b, a), pt(a, b)] : [pt(-a, b), pt(r[0] + 1, b), pt(r[0] - 1, b), pt(a, -b)];
    const lines = mode === 'k' ? [{ a: 1, b: 0, c: k, col: '#e67e22', dash: true }] : [];
    return { vis: `<div>P ${pt(a, b)}，對稱軸是${mode === 'k' ? '' : ' '}${axisName}。</div>` + grid([{ x: a, y: b, l: 'P' }], lines), steps: [
      { q: '第一步：P 對這條對稱軸的對稱點 P′，坐標是？', ch: opts(R, wr), ans: R, ok: mode === 'k' ? `P 到 x = ${k} 的距離是 ${dist}，P′ 在另一邊同樣遠的地方：x = ${r[0]}，y 不變。P′ ${R}。` : `P′ ${R}。`, bad: mode === 'x' ? '對 x 軸對稱是上下翻：哪個坐標變號？' : mode === 'y' ? '對 y 軸對稱是左右翻：哪個坐標變號？' : '先算 P 到直線 x = ' + k + ' 的距離，P′ 在另一邊同樣的距離。' },
      { q: '第二步：P 和 P′ 的距離 PP′ 是多少單位？', ch: nums(len, [dist, len + 1, len + 2, len - 1].filter(v => v > 0 && v !== len)), ans: sg(len), ok: `P 到對稱軸的距離是 ${dist}，所以 PP′ = 2 × ${dist} = ${len}。`, bad: '對稱點到對稱軸的距離相等，兩點的距離是它的 2 倍。' }] };
  } });

  window.ULAB = { has: k => !!L[k], run(k, host, api) { H = host; API = api; L[k](); } };
})();

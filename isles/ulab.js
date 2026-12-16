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

  /* ===== 八上 C 島：13 個單元小實驗 ===== */
  {
    const nz = (lo, hi) => { let v; do v = rnd(lo, hi); while (!v); return v; };
    const PS = co => { let s = ''; co.forEach(([c, v]) => { if (!c) return; const ab = Math.abs(c), t = (ab === 1 && v) ? v : ab + v; s += s ? (c < 0 ? ' − ' : ' + ') + t : (c < 0 ? '−' : '') + t; }); return s || '0'; };
    const bn = v => `x ${v < 0 ? '−' : '+'} ${Math.abs(v)}`;
    const rts = (a, b) => { const r = [a, b].sort((p, q) => p - q); return `x = ${sg(r[0])} 或 x = ${sg(r[1])}`; };
    const prs = (a, b) => { const r = [a, b].sort((p, q) => p - q); return `${sg(r[0])} 和 ${sg(r[1])}`; };
    const fct = (a, b) => { const r = [a, b].sort((p, q) => p - q); return `(${bn(r[0])})(${bn(r[1])})`; };

    L.sqexp = () => { const T = shuf(['sum', 'diff', 'mul']); return steps({ title: '乘法公式拆拆樂', rounds: 3, end: '三題都完成了。(a + b)² 和 (a − b)² 的中間都有 2ab；(a + b)(a − b) 中間兩項互相抵消，只剩 a² − b²。', gen(i) {
      const a = rnd(3, 7), ty = T[i], b = pick([10, 20, 30, 50, 100]), k = rnd(1, 3), a2 = a * a;
      let expr, ans, wr, q2, ans2, wr2, ok1;
      if (ty === 'sum') { expr = `(x + ${a})²`; ans = `x² + ${2 * a}x + ${a2}`; wr = [`x² + ${a2}`, `x² + ${a}x + ${a2}`, `x² + ${2 * a}x + ${2 * a}`]; const n = b + k, v = n * n; q2 = `第二步：用公式心算 ${n}²（想成 (${b} + ${k})²）`; ans2 = v; wr2 = [b * b + k * k, b * b + b * k, v + b, v - b]; ok1 = '(a + b)² = a² + 2ab + b²，中間那一項 2ab 不能漏。'; }
      else if (ty === 'diff') { expr = `(x − ${a})²`; ans = `x² − ${2 * a}x + ${a2}`; wr = [`x² − ${a2}`, `x² + ${2 * a}x + ${a2}`, `x² − ${2 * a}x − ${a2}`]; const n = b - k, v = n * n; q2 = `第二步：用公式心算 ${n}²（想成 (${b} − ${k})²）`; ans2 = v; wr2 = [b * b - k * k, b * b - b * k, v + b, v - b]; ok1 = '(a − b)² = a² − 2ab + b²，最後一項 b² 一定是正的。'; }
      else { expr = `(x + ${a})(x − ${a})`; ans = `x² − ${a2}`; wr = [`x² + ${a2}`, `x² − ${2 * a}x + ${a2}`, `x² + ${2 * a}x − ${a2}`]; const n1 = b + k, n2 = b - k, v = n1 * n2; q2 = `第二步：用公式心算 ${n1} × ${n2}（想成 (${b} + ${k})(${b} − ${k})）`; ans2 = v; wr2 = [b * b + k * k, b * b, v + b, v - k]; ok1 = '(a + b)(a − b) 中間的 ax 與 −ax 互相抵消，剩下 a² − b²。'; }
      return { vis: `<div class="mono" style="font-size:17px">${expr}</div>`, steps: [
        { q: `第一步：展開 ${expr}，結果是哪一個？`, ch: opts(ans, wr), ans, ok: ok1, bad: '想一想：兩個括號相乘，每一項都要乘到。中間項是什麼？' },
        { q: q2, ch: opts(String(ans2), wr2.map(String)), ans: String(ans2), ok: '用公式把難算的平方變成好算的整十、整百。', bad: '回頭看第一步的公式：中間項有沒有算進去？' }] };
    } }); };

    L.polyadd = () => steps({ title: '合併同類項', rounds: 3, end: '三題都完成了。減去括號時，括號裡每一項都要變號；合併時只動係數，x² 與 x 不是同類項，不能合在一起。', gen(i) {
      const co = () => [nz(-6, 6), nz(-6, 6), nz(-6, 6)], P1 = co(), P2 = co(), V = ['x²', 'x', ''], minus = i > 0, P = c => PS(c.map((v, k) => [v, V[k]]));
      const line = m => PS(P1.map((v, k) => [v, V[k]]).concat(P2.map((v, k) => [(minus ? (m[k] ? -1 : 1) : (m[k] ? -1 : 1)) * v, V[k]])));
      const res = m => PS(P1.map((v, k) => [v + (m[k] ? -1 : 1) * P2[k], V[k]]));
      const good = minus ? [1, 1, 1] : [0, 0, 0], masks = minus ? [[0, 0, 0], [1, 0, 0], [1, 1, 0]] : [[1, 1, 1], [1, 0, 0], [1, 1, 0]];
      const ans1 = line(good), ans2 = res(good);
      return { vis: `<div class="mono" style="font-size:16px">(${P(P1)}) ${minus ? '−' : '+'} (${P(P2)})</div>`, steps: [
        { q: '第一步：去掉括號後，哪一行正確？', ch: opts(ans1, masks.map(line)), ans: ans1, ok: minus ? '括號前是減號，括號裡每一項都要變號。' : '括號前是加號，括號裡每一項照抄。', bad: minus ? '括號前面是減號：括號裡的每一項，不是只有第一項，都要變號。' : '括號前面是加號，括號裡的符號不用改。' },
        { q: '第二步：合併同類項，化簡的結果是？', ch: opts(ans2, masks.map(res).concat([PS(P1.map((v, k) => [v + P2[k], V[k]]))])), ans: ans2, ok: '同類項只把係數相加減，字母與次方不變。', bad: '逐項檢查：x² 的係數、x 的係數、常數項，各自相加減。' }] };
    } });

    L.polymul = () => steps({ title: '分配律對對碰', rounds: 3, end: '三題都完成了。(x + a)(x + b) = x² + (a + b)x + ab：一次項係數是「和」，常數項是「積」。', gen(i) {
      let a, b, tries = 0; do { a = nz(-6, 6); b = nz(-6, 6); } while ((a === b || a + b === a * b || a + b === 0 || a === -b) && tries++ < 50);
      if (i < 2) { const mid = a + b, c = a * b;
        return { vis: `<div class="mono" style="font-size:17px">(${bn(a)})(${bn(b)})</div>`, steps: [
          { q: '第一步：展開後，x 的係數是多少？', ch: nums(mid, [a * b, a - b, b - a]), ans: sg(mid), ok: `x·${sg(b)} 與 ${sg(a)}·x 合併，係數是 ${sg(a)} + ${par(b)} = ${sg(mid)}。`, bad: 'x 項來自兩個地方：第一個括號的 x 乘第二個括號的常數，加上第一個括號的常數乘第二個括號的 x。' },
          { q: '第二步：常數項是多少？', ch: nums(c, [a + b, -c, a - b]), ans: sg(c), ok: `常數項是兩個常數相乘：${sg(a)} × ${par(b)} = ${sg(c)}。`, bad: '常數項只來自兩個括號裡的常數相乘。' },
          (() => { const ans = PS([[1, 'x²'], [mid, 'x'], [c, '']]); return { q: '第三步：整理成降冪排列，哪一個正確？', ch: opts(ans, [PS([[1, 'x²'], [c, 'x'], [mid, '']]), PS([[1, 'x²'], [c, '']]), PS([[1, 'x²'], [-mid, 'x'], [c, '']])]), ans, ok: '三項都對了，次方由高排到低。', bad: '把前兩步的 x 係數與常數項放回正確的位置。' }; })()] }; }
      const mid = 2 * b + a, c = a * b, ex = `(2x ${a < 0 ? '−' : '+'} ${Math.abs(a)})(${bn(b)})`;
      return { vis: `<div class="mono" style="font-size:17px">${ex}</div>`, steps: [
        { q: '第一步：展開後，x 的係數是多少？', ch: nums(mid, [a + b, 2 * a + b, 2 * (a + b)]), ans: sg(mid), ok: `2x·${sg(b)} 與 ${sg(a)}·x 合併：${sg(2 * b)} + ${par(a)} = ${sg(mid)}。`, bad: '注意第一個括號的 2x，乘到第二個括號的常數時要帶著 2。' },
        { q: '第二步：x² 的係數與常數項分別是？', ch: opts(`2 和 ${sg(c)}`, [`1 和 ${sg(c)}`, `2 和 ${sg(a + b)}`, `2 和 ${sg(-c)}`]), ans: `2 和 ${sg(c)}`, ok: `2x × x = 2x²；${sg(a)} × ${par(b)} = ${sg(c)}。`, bad: 'x² 項來自 2x × x；常數項來自兩個常數相乘。' },
        (() => { const ans = PS([[2, 'x²'], [mid, 'x'], [c, '']]); return { q: '第三步：整理後的結果是？', ch: opts(ans, [PS([[2, 'x²'], [a + b, 'x'], [c, '']]), PS([[2, 'x²'], [c, 'x'], [mid, '']]), PS([[1, 'x²'], [mid, 'x'], [c, '']])]), ans, ok: '完成。係數不是 1 的時候，要特別小心 x 項。', bad: '用前兩步的答案組合起來。' }; })()] };
    } });

    L.sqrtbox = () => steps({ title: '夾擠估值', rounds: 3, end: '三題都完成了。想估 √n，先找哪兩個相鄰整數的平方把 n 夾在中間，再看 n 離哪一個比較近。', gen(i) {
      let n, k; do { n = rnd(5, 99); k = Math.floor(Math.sqrt(n)); } while (k * k === n);
      const lo = k * k, hi = (k + 1) * (k + 1), near = (n - lo < hi - n) ? k : k + 1;
      return { vis: `<div class="mono" style="font-size:18px">√${n}</div>`, steps: [
        { q: `第一步：√${n} 在哪兩個相鄰整數之間？`, ch: opts(`${k} 和 ${k + 1}`, [`${k - 1} 和 ${k}`, `${k + 1} 和 ${k + 2}`, `${k - 2} 和 ${k - 1}`]), ans: `${k} 和 ${k + 1}`, ok: `${k}² = ${lo}，${k + 1}² = ${hi}，${n} 夾在中間，所以 √${n} 在 ${k} 和 ${k + 1} 之間。`, bad: '找兩個相鄰整數，它們的平方一個比 ' + n + ' 小、一個比 ' + n + ' 大。' },
        { q: `第二步：${n} 離 ${lo} 與 ${hi} 哪一個比較近？所以 √${n} 最接近哪個整數？`, ch: [String(k), String(k + 1), '一樣近'], ans: String(near), ok: `${n} − ${lo} = ${n - lo}，${hi} − ${n} = ${hi - n}，${near === k ? lo : hi} 比較近，所以 √${n} 最接近 ${near}。`, bad: '分別算 ' + n + ' 與兩個平方數的差，誰的差比較小就比較近。' }] };
    } });

    L.rootop = () => steps({ title: '根式變身站', rounds: 3, end: '三題都完成了。把根號裡的平方數提出來化成最簡，變成同類方根之後，才可以像同類項一樣加減。', gen(i) {
      const a = rnd(2, 6), b = pick([2, 3, 5, 6, 7]), N = a * a * b; let q; do q = nz(-5, 5); while (a + q === 0);
      const c = a + q, cs = x => x === 1 ? '' : String(x), ans1 = `${a}√${b}`, ans2 = `${cs(c)}√${b}`;
      return { vis: `<div class="mono" style="font-size:17px">√${N} ${q < 0 ? '−' : '+'} ${Math.abs(q) === 1 ? '' : Math.abs(q)}√${b}</div>`, steps: [
        { q: `第一步：先把 √${N} 化成最簡根式。`, ch: opts(ans1, [`${b}√${a}`, `${a * a}√${b}`, `${a}√${a * b}`]), ans: ans1, ok: `${N} = ${a * a} × ${b} = ${a}² × ${b}，所以 √${N} = ${a}√${b}。`, bad: '把 ' + N + ' 拆成「一個平方數」乘上「一個數」，平方數可以開出來。' },
        { q: '第二步：根號已經相同，把係數加減，答案是？', ch: opts(ans2, [`${Math.abs(q) * a}√${b}`, `${cs(c)}√${2 * b}`, `√${N + q * q * b}`, `${a + Math.abs(q)}√${b}`]), ans: ans2, ok: `${a}√${b} ${q < 0 ? '−' : '+'} ${Math.abs(q)}√${b} = ${ans2}。`, bad: '同類方根相加減：根號不動，只把前面的係數加減。' }] };
    } });

    L.pyth = () => { const TR = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25], [12, 16, 20], [20, 21, 29]], T = shuf(['hyp', 'leg', 'chk']);
      const svg = (a, b, c, ua, ub, uc) => { const s = Math.min(130 / a, 80 / b), w = a * s, h = b * s, x0 = 30, y0 = 100, t = (v, u) => u ? '?' : v;
        return `<svg viewBox="0 0 200 120" style="width:100%;max-width:230px" role="img" aria-label="直角三角形"><polygon points="${x0},${y0} ${x0 + w},${y0} ${x0},${y0 - h}" fill="var(--accent)" fill-opacity=".15" stroke="var(--accent)" stroke-width="2"/><polyline points="${x0},${y0 - 9} ${x0 + 9},${y0 - 9} ${x0 + 9},${y0}" fill="none" stroke="currentColor"/><text x="${x0 + w / 2}" y="${y0 + 14}" text-anchor="middle" font-size="11" fill="currentColor">${t(a, ua)}</text><text x="${x0 - 6}" y="${y0 - h / 2}" text-anchor="end" font-size="11" fill="currentColor">${t(b, ub)}</text><text x="${x0 + w / 2 + 6}" y="${y0 - h / 2 - 4}" font-size="11" fill="currentColor">${t(c, uc)}</text></svg>`; };
      return steps({ title: '直角三角形偵探', rounds: 3, end: '三題都完成了。兩股的平方和等於斜邊的平方；反過來，三邊長滿足這個關係，就是直角三角形。斜邊是最長的邊。', gen(i) {
        const t = pick(TR), [a, b, c] = t, ty = T[i];
        if (ty === 'hyp') return { vis: svg(a, b, c, 0, 0, 1), steps: [
          { q: '第一步：已知兩股，斜邊 c 要用哪一個式子求？', ch: opts(`${a}² + ${b}² = c²`, [`${a}² + c² = ${b}²`, `${a} + ${b} = c`, `${a}² − ${b}² = c²`]), ans: `${a}² + ${b}² = c²`, ok: '兩股的平方和等於斜邊的平方。', bad: '斜邊 c 是平方「和」的那一邊。' },
          { q: '第二步：斜邊 c 是多少？', ch: opts(String(c), [a + b, c + 1, c - 1].map(String)), ans: String(c), ok: `${a * a} + ${b * b} = ${c * c}，所以 c = ${c}。`, bad: `先算 ${a}² + ${b}²，再開平方根。` }] };
        if (ty === 'leg') return { vis: svg(a, b, c, 0, 1, 0), steps: [
          { q: '第一步：已知斜邊與一股，另一股 b 要用哪一個式子求？', ch: opts(`${a}² + b² = ${c}²`, [`${a}² + ${c}² = b²`, `${a} + b = ${c}`, `b² − ${a}² = ${c}²`]), ans: `${a}² + b² = ${c}²`, ok: '斜邊的平方放在等號另一邊，兩股的平方加起來等於它。', bad: '斜邊 ' + c + ' 是最長邊，它的平方是等號單獨的那一邊。' },
          { q: '第二步：另一股 b 是多少？', ch: opts(String(b), [c - a, b + 1, b - 1, c + a].map(String)), ans: String(b), ok: `b² = ${c * c} − ${a * a} = ${b * b}，所以 b = ${b}。`, bad: `b² = ${c}² − ${a}²，算出來再開平方根。` }] };
        const ok = Math.random() < .5, s3 = ok ? c : c + 1, L3 = `${a}、${b}、${s3}`;
        return { vis: `<div class="mono" style="font-size:17px">三邊長 ${L3}</div>`, steps: [
          { q: '第一步：要檢查它是不是直角三角形，該比較哪兩個數？', ch: opts(`${a}² + ${b}² 和 ${s3}²`, [`${a}² + ${s3}² 和 ${b}²`, `${b}² + ${s3}² 和 ${a}²`, `${a} + ${b} 和 ${s3}`]), ans: `${a}² + ${b}² 和 ${s3}²`, ok: '最長邊是斜邊，要拿「兩短邊的平方和」和「最長邊的平方」比較。', bad: '最長的邊才可能是斜邊。' },
          { q: `第二步：${a * a} + ${b * b} = ${a * a + b * b}，而 ${s3}² = ${s3 * s3}。結論是？`, ch: ['是直角三角形', '不是直角三角形'], ans: ok ? '是直角三角形' : '不是直角三角形', ok: ok ? '兩邊相等，滿足畢氏定理，所以是直角三角形。' : '兩邊不相等，所以不是直角三角形。', bad: '看兩個數字是不是剛好相等。' }] };
      } }); };

    L.factor1 = () => steps({ title: '提公因式訓練', rounds: 3, end: '三題都完成了。因式分解先看有沒有公因式；兩項都是平方數相減，就用平方差公式。', gen(i) {
      if (i < 2) { let g, p, q; do { g = rnd(2, 6); p = rnd(1, 5); q = rnd(1, 5); } while (gcd(p, q) !== 1 || (p === 1 && q === 1)); const ng = i === 1, qq = ng ? -q : q, s = ng ? '−' : '+', ps = p === 1 ? 'x' : p + 'x';
        const expr = PS([[g * p, 'x²'], [g * qq, 'x']]), ans1 = `${g}x`, ans2 = `${g}x(${ps} ${s} ${q})`;
        return { vis: `<div class="mono" style="font-size:17px">${expr}</div>`, steps: [
          { q: '第一步：兩項的最大公因式是什麼？', ch: opts(ans1, [`${g}`, 'x', `${g * p}x`, `${g}x²`]), ans: ans1, ok: `係數的最大公因數是 ${g}，字母 x 兩項都有，所以公因式是 ${g}x。`, bad: '係數和字母都要看：最大公因數乘上共同的字母。' },
          { q: '第二步：提出公因式後，結果是？', ch: opts(ans2, [`${g}(${p === 1 ? '' : p}x² ${s} ${q}x)`, `x(${g * p}x ${s} ${g * q})`, `${g}x(${g * p}x ${s} ${g * q})`]), ans: ans2, ok: '括號裡每一項都除以公因式，展開檢查可以還原。', bad: '提出公因式後，括號裡每一項都要除以它，而且要提乾淨。' }] }; }
      const a = rnd(2, 9), a2 = a * a;
      return { vis: `<div class="mono" style="font-size:17px">x² − ${a2}</div>`, steps: [
        { q: '第一步：這一題適合用哪一種方法？', ch: ['平方差公式 a² − b² = (a + b)(a − b)', '完全平方公式 (a + b)² = a² + 2ab + b²', '提公因式', '無法分解'], ans: '平方差公式 a² − b² = (a + b)(a − b)', ok: `x² 和 ${a2} 都是平方數（${a2} = ${a}²），中間是減號。`, bad: '兩個平方數相減，看起來像哪一個公式？' },
        { q: '第二步：因式分解的結果是？', ch: opts(`(x + ${a})(x − ${a})`, [`(x − ${a})²`, `(x + ${a})²`, `(x + ${a2})(x − 1)`]), ans: `(x + ${a})(x − ${a})`, ok: '平方差：一個括號用加、一個括號用減。', bad: '展開看看，中間項要互相抵消才對。' }] };
    } });

    L.cross = () => steps({ title: '十字交乘配對', rounds: 3, end: '三題都完成了。x² + (p + q)x + pq = (x + p)(x + q)：找兩個數「乘起來是常數項、加起來是一次項係數」。', gen(i) {
      let m, n; do { m = nz(-8, 8); n = nz(-8, 8); } while (m === n || m === -n);
      const S = m + n, Pd = m * n, expr = PS([[1, 'x²'], [S, 'x'], [Pd, '']]), fs = []; for (let d = 1; d <= Math.abs(Pd); d++) if (Pd % d === 0) { const e = Pd / d; if (d + e !== S && Pd > 0 || Pd < 0) { [[d, e], [-d, -e], [d, -e], [-d, e]].forEach(([u, v]) => { if (u * v === Pd && u + v !== S) fs.push([u, v]); }); } }
      const f2 = fs.length ? pick(fs) : [m + 1, n - 1], ans1 = prs(m, n), ans2 = fct(m, n);
      return { vis: `<div class="mono" style="font-size:17px">${expr}</div>`, steps: [
        { q: `第一步：哪兩個數，乘起來是 ${sg(Pd)}，加起來是 ${sg(S)}？`, ch: opts(ans1, [prs(-m, -n), prs(f2[0], f2[1]), prs(m + 1, n - 1)]), ans: ans1, ok: `${sg(m)} × ${par(n)} = ${sg(Pd)}，${sg(m)} + ${par(n)} = ${sg(S)}，兩個條件都符合。`, bad: '兩個條件要同時成立：乘積等於常數項，和等於一次項係數。' },
        { q: '第二步：因式分解的結果是？', ch: opts(ans2, [fct(-m, -n), fct(m, -n), fct(-m, n)]), ans: ans2, ok: '括號裡的數字，就是剛剛找到的兩個數。', bad: '括號裡 x 後面的符號，要跟找到的數同號。' }] };
    } });

    L.solvefac = () => steps({ title: '零乘積解題', rounds: 3, end: '三題都完成了。A × B = 0 時，A = 0 或 B = 0。遇到 x² = kx，不要兩邊同除以 x，否則會漏掉 x = 0 這個解。', gen(i) {
      if (i < 2) { let p, q; do { p = nz(-7, 7); q = nz(-7, 7); } while (p === q || p === -q); const eq = PS([[1, 'x²'], [-(p + q), 'x'], [p * q, '']]) + ' = 0', f = (a, b) => { const r = [a, b].sort((u, v) => u - v); return `(x ${r[0] < 0 ? '+' : '−'} ${Math.abs(r[0])})(x ${r[1] < 0 ? '+' : '−'} ${Math.abs(r[1])}) = 0`; };
        return { vis: `<div class="mono" style="font-size:17px">${eq}</div>`, steps: [
          { q: '第一步：左邊因式分解，結果是？', ch: opts(f(p, q), [f(-p, -q), f(p, -q), f(-p, q)]), ans: f(p, q), ok: '展開檢查：中間項與常數項都要對。', bad: '兩個括號裡的常數，相乘是常數項、相加是一次項係數。' },
          { q: '第二步：解是？', ch: opts(rts(p, q), [rts(-p, -q), rts(p, -q), rts(-p, q)]), ans: rts(p, q), ok: '每個括號等於 0，各解出一個 x。', bad: '(x − 3) = 0 時 x = 3：括號裡的符號和解的符號相反。' }] }; }
      const k = rnd(2, 9);
      return { vis: `<div class="mono" style="font-size:17px">x² = ${k}x</div>`, steps: [
        { q: '第一步：先移項成一邊為 0，再提公因式，結果是？', ch: opts(`x(x − ${k}) = 0`, [`x(x + ${k}) = 0`, `(x − ${k})² = 0`, `x − ${k} = 0`]), ans: `x(x − ${k}) = 0`, ok: `x² − ${k}x = 0，提出 x，得到 x(x − ${k}) = 0。`, bad: '先把 ' + k + 'x 移到左邊，兩項都有 x，可以提出來。' },
        { q: '第二步：解是？', ch: opts(`x = 0 或 x = ${k}`, [`x = ${k}`, `x = 0 或 x = −${k}`, `x = −${k}`]), ans: `x = 0 或 x = ${k}`, ok: 'x = 0 也是解。兩邊同除以 x 會把它漏掉，所以要用提公因式。', bad: '兩個因式，各自等於 0。' }] };
    } });

    L.quadf = () => steps({ title: '配方與公式解', rounds: 3, end: '三題都完成了。配方法：兩邊同加「一次項係數一半的平方」；公式解先算判別式 D = b² − 4ac。', gen(i) {
      if (i < 2) { const h = rnd(1, 5), r = rnd(1, 6), k = h * h - r * r, eq = PS([[1, 'x²'], [2 * h, 'x'], [k, '']]) + ' = 0', h2 = h * h;
        return { vis: `<div class="mono" style="font-size:17px">${eq}</div>`, steps: [
          { q: `第一步：移項成 x² + ${2 * h}x = ${sg(r * r - h2)} 後，兩邊要同時加上多少，左邊才會是完全平方式？`, ch: opts(String(h2), [h, 2 * h, 2 * h2].map(String)), ans: String(h2), ok: `一次項係數 ${2 * h} 的一半是 ${h}，平方是 ${h2}。`, bad: '看一次項的係數，取它的一半，再平方。' },
          { q: '第二步：配方後，等號兩邊變成？', ch: opts(`(x + ${h})² = ${r * r}`, [`(x − ${h})² = ${r * r}`, `(x + ${h})² = ${r * r - h2}`, `(x + ${2 * h})² = ${r * r}`]), ans: `(x + ${h})² = ${r * r}`, ok: `左邊是 (x + ${h})²，右邊 ${r * r - h2} + ${h2} = ${r * r}。`, bad: '左邊括號裡是「一半」，右邊要把兩邊加上的數也加進去。' },
          { q: '第三步：解是？', ch: opts(rts(-h + r, -h - r), [rts(h + r, h - r), rts(r, -r), rts(-h + r, h - r)]), ans: rts(-h + r, -h - r), ok: `x + ${h} = ±${r}，所以 x = −${h} ± ${r}。`, bad: '開平方要有正負兩個；最後別忘了把 ' + h + ' 移到右邊。' }] }; }
      let p, q; do { p = nz(-7, 7); q = nz(-7, 7); } while (p === q || p === -q);
      const b = -(p + q), c = p * q, D = b * b - 4 * c, eq = PS([[1, 'x²'], [b, 'x'], [c, '']]) + ' = 0';
      return { vis: `<div class="mono" style="font-size:17px">${eq}</div>`, steps: [
        { q: `第一步：判別式 D = b² − 4ac 等於多少？（a = 1，b = ${sg(b)}，c = ${sg(c)}）`, ch: opts(String(D), [b * b + 4 * c, b * b - 2 * c, 4 * c - b * b, D + 4].map(String)), ans: String(D), ok: `D = (${sg(b)})² − 4 × 1 × (${sg(c)}) = ${D}。`, bad: 'b 要先平方；4ac 中的 c 如果是負的，減掉負數會變加。' },
        { q: `第二步：D = ${D} 是 ${Math.round(Math.sqrt(D))} 的平方，解是？`, ch: opts(rts(p, q), [rts(-p, -q), rts(p, -q), rts(-p, q)]), ans: rts(p, q), ok: `x = (${sg(-b)} ± ${Math.round(Math.sqrt(D))}) 除以 2。`, bad: '公式中的 −b 要看 b 的正負：b 是負的，−b 就是正的。' }] };
    } });

    L.quadapp = () => steps({ title: '面積方程式', rounds: 3, end: '三題都完成了。解二次方程式常有兩個答案，但長度不能是負的，要記得回到題目檢查，把不合理的捨去。', gen(i) {
      const d = i === 1 ? 1 : rnd(2, 6), w = i === 1 ? rnd(4, 12) : rnd(3, 9), A = w * (w + d), unit = i === 1 ? '' : ' 公尺', story = i === 1 ? `兩個連續正整數的乘積是 ${A}，求較小的那個數。` : `長方形花圃的長比寬多 ${d} 公尺，面積是 ${A} 平方公尺，求花圃的寬。`, X = i === 1 ? '設較小的數為 x' : '設寬為 x 公尺';
      const e1 = d === 1 ? 'x(x + 1)' : `x(x + ${d})`;
      return { vis: `<div>${story}</div>`, steps: [
        { q: `第一步：${X}，列出方程式。`, ch: opts(`${e1} = ${A}`, [`x + (x + ${d}) = ${A}`, `x(x − ${d}) = ${A}`, `2x + ${d} = ${A}`]), ans: `${e1} = ${A}`, ok: i === 1 ? '較大的數是 x + 1，乘積是 x(x + 1)。' : '長是 x + ' + d + '，面積 = 長 × 寬。', bad: '面積是長乘以寬，不是相加。' },
        { q: `第二步：解方程式 x² + ${d}x − ${A} = 0，得到？`, ch: opts(`x = ${w} 或 x = ${-(w + d)}`, [`x = ${-w} 或 x = ${w + d}`, `x = ${w} 或 x = ${w + d}`, `x = ${w + d} 或 x = ${-(w + d)}`]), ans: `x = ${w} 或 x = ${-(w + d)}`, ok: `因式分解：(x − ${w})(x + ${w + d}) = 0。`, bad: '找兩個數，乘積是 −' + A + '，和是 ' + d + '。' },
        { q: '第三步：回到題目檢查，答案是？', ch: opts(`${w}${unit}`, [`${-(w + d)}${unit}`, `${w + d}${unit}`, `${A}${unit}`]), ans: `${w}${unit}`, ok: `${-(w + d)} 是負數，不能當長度（或正整數），捨去；答案是 ${w}。`, bad: '長度或正整數不會是負的，兩個解只有一個合理。' }] };
    } });

    L.histo = () => steps({ title: '累積次數表', rounds: 3, end: '三題都完成了。相對次數 = 次數 ÷ 總次數；累積次數是「這一組和前面所有組」加起來；最後一組的累積相對次數一定是 100%。', gen(i) {
      const T = pick([20, 25, 50]), f = [1, 1, 1, 1, 1]; for (let r = T - 5; r > 0; r--) f[rnd(0, 4)]++;
      const s0 = pick([40, 50, 60]), lab = j => `${s0 + 10 * j}～${s0 + 10 * j + 10}`, pc = v => v / T * 100;
      const tb = `<table style="border-collapse:collapse;margin:auto;font-size:13px"><tr>${['分數', ...f.map((_, j) => lab(j)), '合計'].map(x => `<th style="padding:3px 7px;border:1px solid currentColor">${x}</th>`).join('')}</tr><tr>${['人數', ...f, T].map(x => `<td style="padding:3px 7px;border:1px solid currentColor;text-align:center">${x}</td>`).join('')}</tr></table>`;
      const j = rnd(0, 4), k = rnd(1, 3), cum = f.slice(0, k + 1).reduce((a, b) => a + b, 0), r = pc(f[j]);
      return { vis: tb, steps: [
        { q: `第一步：${lab(j)} 這一組的相對次數是多少？`, ch: opts(`${r}%`, [`${f[j]}%`, `${100 - r}%`, `${r * 2}%`]), ans: `${r}%`, ok: `${f[j]} ÷ ${T} = ${r}%。`, bad: '相對次數 = 這一組的人數 ÷ 總人數。' },
        { q: `第二步：到 ${lab(k)} 這一組為止，累積次數是多少？`, ch: opts(String(cum), [f[k], T - cum, cum + f[k + 1]].map(String)), ans: String(cum), ok: `前 ${k + 1} 組加起來：${f.slice(0, k + 1).join(' + ')} = ${cum}。`, bad: '累積是「這一組和它前面所有組」的次數加起來。' },
        { q: '第三步：同一組的累積相對次數是多少？', ch: opts(`${pc(cum)}%`, [`${cum}%`, `${pc(f[k])}%`, `${100 - pc(cum)}%`]), ans: `${pc(cum)}%`, ok: `${cum} ÷ ${T} = ${pc(cum)}%。`, bad: '累積相對次數 = 累積次數 ÷ 總人數。' }] };
    } });

    L.lifemath = () => { const T = shuf(['ladder', 'sale', 'screen']); return steps({ title: '生活數學任務', rounds: 3, end: '三題都完成了。生活問題先判斷：有沒有直角三角形？有沒有折扣與折價券要排順序？最後記得檢查答案合不合理。', gen(i) {
      const ty = T[i];
      if (ty === 'ladder') { const [a, b, c] = pick([[12, 5, 13], [8, 6, 10], [24, 10, 26], [4, 3, 5]]);
        return { vis: `<div>梯子長 ${c} 公尺，斜靠在牆上，梯腳離牆 ${b} 公尺，梯子頂端離地面幾公尺？</div>`, steps: [
          { q: '第一步：梯子、牆、地面形成直角三角形，頂端高度的式子是？', ch: opts(`√(${c}² − ${b}²)`, [`√(${c}² + ${b}²)`, `${c} − ${b}`, `${c} + ${b}`]), ans: `√(${c}² − ${b}²)`, ok: '梯子是斜邊，所以要用斜邊的平方減去另一股的平方。', bad: '梯子是最長的邊（斜邊），要求的是其中一股。' },
          { q: '第二步：高度是幾公尺？', ch: opts(String(a), [c - b, a + 1, a - 1, c + b].map(String)), ans: String(a), ok: `${c * c} − ${b * b} = ${a * a}，開根號是 ${a}。`, bad: '先算平方差，再開平方根。' }] }; }
      if (ty === 'sale') { const P = pick([600, 800, 1000, 1200, 1500, 2000]), d = pick([7, 8, 9]), X = pick([50, 100, 150, 200]), v = P * d / 10 - X;
        return { vis: `<div>外套原價 ${P} 元，先打 ${d} 折，再使用 ${X} 元折價券，最後要付多少元？</div>`, steps: [
          { q: '第一步：算式是？', ch: opts(`${P} × 0.${d} − ${X}`, [`${P} × 0.${d} + ${X}`, `(${P} − ${X}) × 0.${d}`, `${P} × 0.${10 - d} − ${X}`]), ans: `${P} × 0.${d} − ${X}`, ok: `打 ${d} 折是原價的 ${d * 10}%，也就是乘以 0.${d}，然後再扣掉折價券。`, bad: '「打 ' + d + ' 折」是變成原價的 ' + d + ' 成，順序是先打折，再扣券。' },
          { q: '第二步：要付多少元？', ch: opts(String(v), [(P - X) * d / 10, P * (10 - d) / 10 - X, P * d / 10 + X].map(String)), ans: String(v), ok: `${P * d / 10} − ${X} = ${v} 元。`, bad: '照第一步的算式，先乘再減。' }] }; }
      const [w, h, dg] = pick([[24, 7, 25], [16, 12, 20], [12, 5, 13], [15, 8, 17], [9, 12, 15]]);
      return { vis: `<div>螢幕的寬是 ${w} 吋、高是 ${h} 吋，對角線長幾吋？</div>`, steps: [
        { q: '第一步：對角線是長方形裡的哪個邊？式子是？', ch: opts(`√(${w}² + ${h}²)`, [`${w} + ${h}`, `√(${w}² − ${h}²)`, `${w} × ${h}`]), ans: `√(${w}² + ${h}²)`, ok: '對角線把長方形切成直角三角形，對角線是斜邊。', bad: '對角線連接長方形的兩個對角，是直角三角形的斜邊。' },
        { q: '第二步：對角線是幾吋？', ch: opts(String(dg), [w + h, dg + 1, dg - 1, w * h].map(String)), ans: String(dg), ok: `${w * w} + ${h * h} = ${dg * dg}，開根號是 ${dg}。`, bad: '先算兩個平方的和，再開平方根。' }] };
    } }); };
  }

  /* ===== 八下 D 島：12 個單元小實驗 ===== */
  {
    const nz = (lo, hi) => { let v; do v = rnd(lo, hi); while (!v); return v; };
    const seq = (a, d, n) => Array.from({ length: n }, (_, k) => a + k * d).map(sg).join('、');
    const nm = v => opts(sg(v), []);

    L.apseq = () => steps({ title: '找公差', rounds: 3, end: '三題都完成了。等差數列相鄰兩項的差固定，第 n 項 = 首項 + (n − 1) × 公差。', gen(i) {
      const a = rnd(-5, 10), d = nz(-6, 6), n = rnd(8, 15), an = a + (n - 1) * d;
      return { vis: `<div class="mono" style="font-size:17px">${seq(a, d, 4)}、…</div>`, steps: [
        { q: '第一步：公差是多少？', ch: opts(sg(d), [sg(-d), sg(a), sg(d + 1)]), ans: sg(d), ok: `後一項減前一項：${sg(a + d)} − ${par(a)} = ${sg(d)}。`, bad: '用「後面一項減前面一項」，順序不要反。' },
        { q: `第二步：第 ${n} 項是多少？`, ch: opts(sg(an), [sg(a + n * d), sg(a + (n - 2) * d), sg(a * d * n), sg(an + d)]), ans: sg(an), ok: `第 ${n} 項 = ${sg(a)} + (${n} − 1) × ${par(d)} = ${sg(an)}。`, bad: '從第 1 項走到第 ' + n + ' 項，只加了 ' + (n - 1) + ' 次公差，不是 ' + n + ' 次。' }] };
    } });

    L.apsum = () => steps({ title: '高斯加法', rounds: 3, end: '三題都完成了。等差級數的和 = (首項 + 末項) × 項數 ÷ 2：頭尾配對，每一對的和都一樣。', gen(i) {
      const a = rnd(-4, 9), d = nz(-4, 6), n = pick([6, 8, 10, 12]), an = a + (n - 1) * d, S = n * (a + an) / 2;
      return { vis: `<div class="mono" style="font-size:16px">${seq(a, d, 4)}、…（共 ${n} 項）</div><div>求這 ${n} 項的總和。</div>`, steps: [
        { q: `第一步：末項（第 ${n} 項）是多少？`, ch: opts(sg(an), [sg(a + n * d), sg(a + (n - 2) * d), sg(an + d)]), ans: sg(an), ok: `${sg(a)} + ${n - 1} × ${par(d)} = ${sg(an)}。`, bad: '末項 = 首項 + (項數 − 1) × 公差。' },
        { q: '第二步：總和是多少？', ch: opts(sg(S), [sg(n * (a + an)), sg((a + an) / 2 * (n - 1)), sg(S + n), sg(S - n), sg(S + 2)]), ans: sg(S), ok: `(${sg(a)} + ${par(an)}) × ${n} ÷ 2 = ${sg(S)}。`, bad: '首項加末項，乘以項數，最後別忘了除以 2。' }] };
    } });

    L.gpseq = () => steps({ title: '找公比', rounds: 3, end: '三題都完成了。等比數列相鄰兩項的「比」固定，第 n 項 = 首項 × 公比的 (n − 1) 次方；公比是負的，正負會輪流出現。', gen(i) {
      const a = pick([1, 2, 3]), r = pick([2, 3, -2, -3]), n = 5, an = a * Math.pow(r, n - 1);
      return { vis: `<div class="mono" style="font-size:17px">${[0, 1, 2, 3].map(k => sg(a * Math.pow(r, k))).join('、')}、…</div>`, steps: [
        { q: '第一步：公比是多少？', ch: opts(sg(r), [sg(-r), sg(a * r - a), sg(r + 1)]), ans: sg(r), ok: `後一項除以前一項：${sg(a * r)} ÷ ${par(a)} = ${sg(r)}。`, bad: '等比數列要看「相除」，不是相減。' },
        { q: `第二步：第 ${n} 項是多少？`, ch: opts(sg(an), [sg(a * r * (n - 1)), sg(a * Math.pow(r, n)), sg(a + (n - 1) * r), sg(-an)]), ans: sg(an), ok: `${sg(a)} × ${par(r)}^${n - 1} = ${sg(an)}。`, bad: '連乘 ' + (n - 1) + ' 次公比；公比是負的時候，要注意正負號。' }] };
    } });

    L.linfn = () => steps({ title: '函數圖形', rounds: 3, end: '三題都完成了。y = ax + b：a 是斜率（x 增加 1，y 增加 a），b 是圖形與 y 軸相交的位置；向上平移 k 個單位，b 就加 k。', gen(i) {
      const m = nz(-4, 4), b = nz(-6, 6), x0 = rnd(-3, 4), t = rnd(1, 5), eq = `y = ${PSf(m, b)}`;
      function PSf(m, b) { return `${m === 1 ? '' : m === -1 ? '−' : sg(m)}x ${b < 0 ? '−' : '+'} ${Math.abs(b)}`; }
      const y0 = m * x0 + b;
      return { vis: `<div class="mono" style="font-size:17px">${eq}</div>`, steps: [
        { q: '第一步：斜率與 y 截距分別是？', ch: opts(`斜率 ${sg(m)}，y 截距 ${sg(b)}`, [`斜率 ${sg(b)}，y 截距 ${sg(m)}`, `斜率 ${sg(-m)}，y 截距 ${sg(b)}`, `斜率 ${sg(m)}，y 截距 ${sg(-b)}`]), ans: `斜率 ${sg(m)}，y 截距 ${sg(b)}`, ok: 'x 前面的係數是斜率；單獨的常數項是 y 截距。', bad: 'x 前面的數是斜率，後面單獨的數是 y 截距。' },
        { q: `第二步：當 x = ${sg(x0)} 時，y 是多少？`, ch: opts(sg(y0), [sg(m + x0 + b), sg(m * x0 - b), sg(m * (x0 + b)), sg(-y0)]), ans: sg(y0), ok: `${sg(m)} × ${par(x0)} + ${par(b)} = ${sg(y0)}。`, bad: '把 x 代進去：先乘斜率，再加 y 截距。' },
        { q: `第三步：把這條直線向上平移 ${t} 個單位，新的方程式是？`, ch: opts(`y = ${PSf(m, b + t)}`, [`y = ${PSf(m, b - t)}`, `y = ${PSf(m + t, b)}`, `y = ${PSf(m, b * t)}`]), ans: `y = ${PSf(m, b + t)}`, ok: `向上平移，每個點的 y 都加 ${t}，所以截距變成 ${sg(b)} + ${t} = ${sg(b + t)}。`, bad: '向上平移：y 變大，只有截距會改變，斜率不變。' }] };
    } });

    L.angsum = () => steps({ title: '多邊形角度', rounds: 3, end: '三題都完成了。n 邊形內角和 = (n − 2) × 180°；任何多邊形的外角和都是 360°；每個內角與相鄰的外角相加是 180°。', gen(i) {
      const n = pick([5, 6, 8, 9, 10, 12]), S = (n - 2) * 180, ex = 360 / n, inn = 180 - ex, nameN = { 5: '五', 6: '六', 8: '八', 9: '九', 10: '十', 12: '十二' }[n];
      return { vis: `<div>正${nameN}邊形</div>`, steps: [
        { q: '第一步：內角和是多少度？', ch: opts(`${S}°`, [`${n * 180}°`, `${(n - 1) * 180}°`, `${(n - 3) * 180}°`]), ans: `${S}°`, ok: `從一個頂點畫對角線，分成 ${n - 2} 個三角形，${n - 2} × 180° = ${S}°。`, bad: 'n 邊形可以分成 (n − 2) 個三角形。' },
        { q: '第二步：每一個外角是多少度？', ch: opts(`${ex}°`, [`${180 / n}°`, `${S / n}°`, `${360 - ex}°`]), ans: `${ex}°`, ok: `外角和 360°，正多邊形每個外角都相等：360° ÷ ${n} = ${ex}°。`, bad: '外角和固定是 360°，平分給 ' + n + ' 個外角。' },
        { q: '第三步：每一個內角是多少度？', ch: opts(`${inn}°`, [`${ex}°`, `${S / 2 / n}°`, `${inn + 10}°`]), ans: `${inn}°`, ok: `180° − ${ex}° = ${inn}°，也等於 ${S}° ÷ ${n}。`, bad: '內角 + 外角 = 180°。' }] };
    } });

    L.ruler = () => { const T = shuf(['mid', 'bis', 'perp']); return steps({ title: '尺規作圖步驟', rounds: 3, end: '三題都完成了。尺規作圖只用沒有刻度的直尺和圓規：圓規用來畫弧、截取相同長度，直尺只用來連線。', gen(i) {
      const t = T[i];
      if (t === 'mid') { const L2 = pick([6, 8, 10, 12, 14]);
        return { vis: `<div>作線段 AB 的中垂線（AB = ${L2}）。</div>`, steps: [
          { q: '第一步：分別以 A、B 為圓心，用同樣的半徑畫弧。半徑要怎麼選，兩條弧才會相交？', ch: opts(`大於 ${L2 / 2}`, [`小於 ${L2 / 2}`, `剛好 ${L2 / 2}`, '半徑多大都可以，不需要管']).map(s => s), ans: `大於 ${L2 / 2}`, ok: `半徑要大於 AB 的一半（${L2 / 2}），兩弧才會相交在兩個點。`, bad: '兩個圓要「重疊」才會交到，半徑要比 AB 的一半還大。' },
          { q: '第二步：接著要怎麼做？', ch: ['連接兩弧的兩個交點', '連接 A 與 B 的中點與 A', '把 AB 量出一半，用直尺畫垂線', '連接兩個圓心 A、B'], ans: '連接兩弧的兩個交點', ok: '這條直線通過 AB 的中點，而且垂直 AB。', bad: '尺規作圖不能用刻度量長度。要找兩個到 A、B 距離都相等的點。' }] }; }
      if (t === 'bis') { const th = pick([40, 50, 60, 70, 80, 90, 100, 120]);
        return { vis: `<div>作 ∠AOB 的角平分線（∠AOB = ${th}°）。</div>`, steps: [
          { q: '第一步：先以哪一點為圓心畫弧？', ch: ['以頂點 O 為圓心，畫弧交兩邊於 P、Q', '以 A 為圓心畫弧', '以 B 為圓心畫弧', '以 O 為圓心，量 ' + th / 2 + '° 畫線'], ans: '以頂點 O 為圓心，畫弧交兩邊於 P、Q', ok: '這樣 OP = OQ，P、Q 是到頂點距離相等的兩點。', bad: '先在角的兩邊上，找兩個離頂點一樣遠的點。' },
          { q: `第二步：作完之後，角平分線把 ∠AOB 分成兩個角，每個角是幾度？`, ch: opts(`${th / 2}°`, [`${th}°`, `${th / 3}°`, `${th * 2}°`]), ans: `${th / 2}°`, ok: `${th}° ÷ 2 = ${th / 2}°。`, bad: '平分，就是分成兩個一樣大的角。' }] }; }
      return { vis: '<div>過直線 L 外一點 P，作 L 的垂線。</div>', steps: [
        { q: '第一步：先以 P 為圓心，畫一段弧，這段弧要？', ch: ['交直線 L 於兩點 M、N', '剛好與 L 只碰到一點', '不碰到 L', '通過 L 上任意指定的點'], ans: '交直線 L 於兩點 M、N', ok: 'PM = PN，所以 P 在 MN 的中垂線上。', bad: '要在 L 上找兩個離 P 一樣遠的點。' },
        { q: '第二步：接著以 M、N 為圓心，用同樣的半徑畫弧，兩弧相交於 Q。最後怎麼做？', ch: ['連接 P、Q，PQ 就垂直 L', '連接 M、Q', '連接 N、Q', '連接 M、N'], ans: '連接 P、Q，PQ 就垂直 L', ok: 'P 與 Q 都在 MN 的中垂線上，所以直線 PQ 就是 MN 的中垂線，垂直於 L。', bad: 'P 和 Q 都是到 M、N 等距離的點。' }] };
    } }); };

    L.congr = () => { const FACT = { SSS: 'AB = DE、BC = EF、CA = FD', SAS: 'AB = DE、∠B = ∠E、BC = EF', ASA: '∠B = ∠E、BC = EF、∠C = ∠F', AAS: '∠A = ∠D、∠B = ∠E、BC = EF', RHS: '∠B = ∠E = 90°、AC = DF、AB = DE', SSA: 'AB = DE、BC = EF、∠A = ∠D', AAA: '∠A = ∠D、∠B = ∠E、∠C = ∠F' };
      const LB = { SSS: 'SSS 全等', SAS: 'SAS 全等', ASA: 'ASA 全等', AAS: 'AAS 全等', RHS: 'RHS 全等', NO: '不能判定全等' }, WHY = { SSS: '三組對應邊都相等。', SAS: '兩組對應邊相等，而且它們的夾角相等。', ASA: '兩組對應角相等，而且它們的夾邊相等。', AAS: '兩組對應角相等，再加上其中一角的對邊相等。', RHS: '直角三角形中，斜邊和一股對應相等。', NO: '這個條件不能保證形狀大小都一樣：SSA（不是夾角）與 AAA 都不能判定全等。' };
      const T = shuf(['SSS', 'SAS', 'ASA', 'AAS', 'RHS', 'SSA', 'AAA']);
      return steps({ title: '全等判斷', rounds: 3, end: '三題都完成了。全等判定：SSS、SAS、ASA、AAS、RHS；SSA（不是夾角）與 AAA 不能判定。', gen(i) {
        const t = T[i], key = (t === 'SSA' || t === 'AAA') ? 'NO' : t, all = ['SSS', 'SAS', 'ASA', 'AAS', 'RHS', 'NO'], wr = shuf(all.filter(k => k !== key)).slice(0, 3).map(k => LB[k]);
        const st = [{ q: '第一步：這組條件可以用哪一種方式判斷？', ch: opts(LB[key], wr), ans: LB[key], ok: WHY[key], bad: '看清楚相等的是邊還是角，還有這幾個相等的部分排在哪裡。' }];
        if (key !== 'NO') st.push({ q: '第二步：因為全等，△ABC 的 AC 邊，對應到 △DEF 的哪一邊？', ch: ['DF', 'DE', 'EF', 'AB'], ans: 'DF', ok: 'A 對 D、B 對 E、C 對 F，所以 AC 對應 DF。', bad: '看頂點的對應：A↔D，B↔E，C↔F。' });
        return { vis: `<div>△ABC 與 △DEF 中，已知：</div><div class="mono">${FACT[t]}</div>`, steps: st };
      } }); };

    L.congapp = () => steps({ title: '全等推理', rounds: 3, end: '三題都完成了。△ABC ≌ △DEF 的寫法，頂點是照對應順序寫的：A 對 D、B 對 E、C 對 F，對應邊與對應角都相等。', gen(i) {
      const a = rnd(5, 12), b = rnd(5, 12), A = pick([40, 50, 55, 65, 70]), B = pick([30, 45, 60, 75]), C = 180 - A - B;
      if (i < 2) return { vis: `<div>△ABC ≌ △DEF，AB = ${a}，BC = ${b}，∠A = ${A}°，∠B = ${B}°。</div>`, steps: [
        { q: '第一步：DE 的長度是多少？', ch: opts(String(a), [b, a + b, a - 1].map(String)), ans: String(a), ok: 'A 對 D、B 對 E，所以 AB 對應 DE，DE = AB。', bad: '找出 D、E 分別對應哪兩個頂點。' },
        { q: '第二步：∠F 是多少度？', ch: opts(`${C}°`, [`${A}°`, `${B}°`, `${180 - A}°`]), ans: `${C}°`, ok: `∠F = ∠C = 180° − ${A}° − ${B}° = ${C}°。`, bad: '∠F 對應 ∠C，要先用內角和 180° 算 ∠C。' }] };
      return { vis: '<div>四邊形 ABCD 中，AB = CB，AD = CD，連接對角線 BD。</div>', steps: [
        { q: '第一步：△ABD 與 △CBD 中，哪一條邊是兩個三角形共用的？', ch: ['BD', 'AB', 'AD', 'AC'], ans: 'BD', ok: 'BD 同時是兩個三角形的邊，BD = BD。', bad: '兩個三角形都有的那條線段。' },
        { q: '第二步：這兩個三角形全等的原因與推得的結論是？', ch: ['SSS 全等，所以 ∠A = ∠C', 'SAS 全等，所以 AB = AD', 'AAA 全等，所以 AB = CD', 'RHS 全等，所以 ∠A = 90°'], ans: 'SSS 全等，所以 ∠A = ∠C', ok: 'AB = CB、AD = CD、BD = BD，三邊對應相等，所以全等；對應角 ∠A 與 ∠C 相等。', bad: '三組邊都相等，用哪個判定？全等後，∠A 對應哪個角？' }] };
    } });

    L.triside = () => { const T = shuf(['can', 'range', 'big']); return steps({ title: '三角形三邊關係', rounds: 3, end: '三題都完成了。三角形任意兩邊的和大於第三邊；大角對大邊，最長邊對最大角。', gen(i) {
      const t = T[i];
      if (t === 'can') { const x = rnd(2, 6), y = rnd(3, 8), ok = Math.random() < .5, z = ok ? rnd(Math.abs(x - y) + 1, x + y - 1) : x + y + rnd(0, 3);
        return { vis: `<div>三邊長：${x}、${y}、${z}</div>`, steps: [
          { q: '第一步：要檢查哪個條件？', ch: ['任意兩邊的和，都要大於第三邊', '三邊的和要大於 180', '最長邊要等於另兩邊的和', '三邊要一樣長'], ans: '任意兩邊的和，都要大於第三邊', ok: '最簡單的檢查：兩短邊的和，要大於最長邊。', bad: '想想看，兩條短邊加起來太短，會不會接不起來。' },
          { q: '第二步：這三條邊可以組成三角形嗎？', ch: ['可以', '不可以'], ans: ok ? '可以' : '不可以', ok: ok ? '兩短邊的和比最長邊大，可以。' : '兩短邊的和沒有比最長邊大，接不起來。', bad: '把兩條短邊加起來，跟最長邊比比看。' }] }; }
      if (t === 'range') { const x = rnd(3, 6), y = rnd(7, 11), lo = y - x, hi = x + y;
        return { vis: `<div>三角形兩邊長是 ${x} 和 ${y}。</div>`, steps: [
          { q: '第一步：第三邊 c 的範圍是？', ch: opts(`${lo} ＜ c ＜ ${hi}`, [`${y} ＜ c ＜ ${hi}`, `${x} ＜ c ＜ ${y}`, `0 ＜ c ＜ ${hi}`]), ans: `${lo} ＜ c ＜ ${hi}`, ok: `兩邊的差 ${y} − ${x} = ${lo} 小於第三邊，兩邊的和 ${x} + ${y} = ${hi} 大於第三邊。`, bad: '第三邊要大於兩邊的差、小於兩邊的和。' },
          { q: '第二步：下面哪一個數可以當第三邊？', ch: opts(String(lo + 1), [lo, hi, hi + 1].map(String)), ans: String(lo + 1), ok: `${lo + 1} 剛好在 ${lo} 與 ${hi} 之間。`, bad: '不能等於範圍的兩端，要在中間。' }] }; }
      const A = pick([40, 50, 60]), B = pick([70, 80]), C = 180 - A - B, big = [['BC', A], ['CA', B], ['AB', C]].sort((p, q) => q[1] - p[1])[0][0];
      return { vis: `<div>△ABC 中，∠A = ${A}°，∠B = ${B}°，∠C = ${C}°。</div>`, steps: [
        { q: '第一步：哪一個角最大？', ch: ['∠A', '∠B', '∠C'], ans: ['∠A', '∠B', '∠C'][[A, B, C].indexOf(Math.max(A, B, C))], ok: '比較三個角的大小。', bad: '三個角的度數比一比。' },
        { q: '第二步：哪一條邊最長？', ch: ['BC', 'CA', 'AB'], ans: big, ok: '最大角所對的邊最長：∠A 對 BC，∠B 對 CA，∠C 對 AB。', bad: '大角對大邊：邊 BC 在 A 的對面，CA 在 B 的對面，AB 在 C 的對面。' }] };
    } }); };

    L.parallel = () => { const T = shuf(['cor', 'alt', 'ssi']), svg = ty => {
      const U = [80, 40], Lw = [120, 100], off = { TR: [14, -6], BR: [14, 14], TL: [-14, -6], BL: [-14, 14] }, P = ty === 'cor' ? [[U, 'TR'], [Lw, 'TR']] : ty === 'alt' ? [[U, 'BR'], [Lw, 'TL']] : [[U, 'BR'], [Lw, 'TR']];
      let s = `<svg viewBox="0 0 200 140" style="width:100%;max-width:240px" role="img" aria-label="兩平行線被截線所截"><line x1="15" y1="40" x2="185" y2="40" stroke="currentColor" stroke-width="2"/><line x1="15" y1="100" x2="185" y2="100" stroke="currentColor" stroke-width="2"/><line x1="60" y1="10" x2="140" y2="130" stroke="var(--accent)" stroke-width="2"/><text x="188" y="36" font-size="10" fill="currentColor">L1</text><text x="188" y="96" font-size="10" fill="currentColor">L2</text>`;
      P.forEach(([p, q], k) => { s += `<circle cx="${p[0] + off[q][0]}" cy="${p[1] + off[q][1] - 3}" r="8" fill="var(--accent)" fill-opacity=".25"/><text x="${p[0] + off[q][0]}" y="${p[1] + off[q][1]}" text-anchor="middle" font-size="10" fill="currentColor">${k + 1}</text>`; });
      return s + '</svg>'; };
      return steps({ title: '平行線角度', rounds: 3, end: '三題都完成了。兩直線平行時：同位角相等、內錯角相等、同側內角互補（和為 180°）。', gen(i) {
        const ty = T[i], nm = { cor: '同位角', alt: '內錯角', ssi: '同側內角' }[ty], eq = ty !== 'ssi', acute = ty === 'alt' || ty === 'ssi', th = acute ? pick([50, 55, 60, 65]) : pick([115, 120, 125, 130]), v = eq ? th : 180 - th;
        return { vis: svg(ty) + `<div>L1 ∥ L2，∠1 = ${th}°。</div>`, steps: [
          { q: '第一步：圖中的 ∠1 與 ∠2 是哪一種角？', ch: opts(nm, ['同位角', '內錯角', '同側內角', '對頂角'].filter(x => x !== nm)), ans: nm, ok: ty === 'cor' ? '兩個角都在截線的同一側，也都在各自直線的同一個位置。' : ty === 'alt' ? '兩個角在兩條平行線之間，而且在截線的兩側。' : '兩個角都在兩條平行線之間，而且在截線的同一側。', bad: '看兩個角是在平行線之間還是外面，以及是在截線的同側還是兩側。' },
          { q: `第二步：因為是${nm}，∠2 是多少度？`, ch: opts(`${v}°`, [`${th}°`, `${180 - th}°`, `${90 - th > 0 ? 90 - th : th - 90}°`, `${th + 10}°`]), ans: `${v}°`, ok: eq ? `${nm}相等，∠2 = ${th}°。` : `同側內角互補，∠2 = 180° − ${th}° = ${180 - th}°。`, bad: eq ? '同位角、內錯角在平行線之間都是相等的。' : '同側內角不是相等，而是加起來等於 180°。' }] };
      } }); };

    L.pgram = () => { const T = shuf(['side', 'diag', 'mid']); return steps({ title: '平行四邊形性質', rounds: 3, end: '三題都完成了。平行四邊形：對邊相等、對角相等、鄰角互補、對角線互相平分；三角形兩邊中點的連線，平行第三邊，長度是第三邊的一半。', gen(i) {
      const t = T[i];
      if (t === 'side') { const a = rnd(4, 12), b = rnd(4, 12), th = pick([50, 60, 70, 110, 120]);
        return { vis: `<div>平行四邊形 ABCD，AB = ${a}，BC = ${b}，∠A = ${th}°。</div>`, steps: [
          { q: '第一步：CD 的長度是多少？', ch: opts(String(a), [b, a + b, 2 * a].map(String)), ans: String(a), ok: '平行四邊形的對邊相等：CD = AB。', bad: 'CD 是 AB 的對邊。' },
          { q: '第二步：∠B 是多少度？', ch: opts(`${180 - th}°`, [`${th}°`, `${360 - th}°`, `${90}°`]), ans: `${180 - th}°`, ok: '相鄰的兩個角互補：∠A + ∠B = 180°。', bad: '∠A 與 ∠B 是鄰角，不是對角。' }] }; }
      if (t === 'diag') { const p = pick([8, 14, 16, 18, 20]), q = pick([4, 6, 10, 12]);
        return { vis: `<div>平行四邊形 ABCD 的對角線 AC 與 BD 交於 O，AC = ${p}，BD = ${q}。</div>`, steps: [
          { q: '第一步：AO 是多少？', ch: opts(String(p / 2), [p, q / 2, p - q].map(String)), ans: String(p / 2), ok: '對角線互相平分，O 是 AC 的中點。', bad: '對角線交點把每一條對角線平分成兩段。' },
          { q: '第二步：OB 是多少？', ch: opts(String(q / 2), [q, p / 2, q - p].map(String).filter(x => +x > 0)), ans: String(q / 2), ok: 'O 也是 BD 的中點，OB = BD 的一半。', bad: 'OB 是 BD 的一半。' }] }; }
      const k = pick([5, 6, 7, 8, 9]), BC = 2 * k;
      return { vis: `<div>△ABC 中，D、E 分別是 AB、AC 的中點，BC = ${BC}。</div>`, steps: [
        { q: '第一步：DE 與 BC 的關係是？', ch: ['DE ∥ BC，DE = BC 的一半', 'DE ∥ BC，DE = BC', 'DE ⊥ BC，DE = BC 的一半', 'DE 與 BC 沒有關係'], ans: 'DE ∥ BC，DE = BC 的一半', ok: '這是三角形的中點連線定理。', bad: '兩邊中點的連線，會平行第三邊，而且比較短。' },
        { q: '第二步：DE 是多少？', ch: opts(String(k), [BC, BC + k, k + 1].map(String)), ans: String(k), ok: `${BC} ÷ 2 = ${k}。`, bad: 'DE 是 BC 的一半。' }] };
    } }); };

    L.special = () => { const NAMES = ['矩形', '菱形', '正方形', '梯形', '箏形'], T = shuf(['矩形', '菱形', '梯形']);
      return steps({ title: '四邊形分類', rounds: 3, end: '三題都完成了。矩形：四個直角；菱形：四邊等長；正方形兩者兼具；梯形：一組對邊平行。菱形與箏形的面積 = 對角線乘積的一半；梯形面積 = (上底 + 下底) × 高 ÷ 2。', gen(i) {
        const t = T[i];
        if (t === '矩形') { const a = rnd(4, 12), b = rnd(3, 9);
          return { vis: `<div>四邊形 ABCD 的四個角都是直角，AB = ${a}，BC = ${b}，但 AB 不等於 BC。</div>`, steps: [
            { q: '第一步：它最特別的名字是？', ch: opts('矩形', shuf(NAMES.filter(x => x !== '矩形')).slice(0, 3)), ans: '矩形', ok: '四個角都是直角的四邊形是矩形；鄰邊不相等，所以不是正方形。', bad: '四個直角，邊長不一定相等。' },
            { q: '第二步：面積是多少？', ch: opts(String(a * b), [a + b, 2 * (a + b), a * b / 2].map(String)), ans: String(a * b), ok: `長 × 寬 = ${a} × ${b} = ${a * b}。`, bad: '矩形面積 = 長 × 寬。' }] }; }
        if (t === '菱形') { const p = pick([6, 8, 10, 12, 14]), q = pick([4, 6, 8, 10]);
          return { vis: `<div>四邊形 ABCD 四邊都等長，對角線 AC = ${p}，BD = ${q}，而且 AC 與 BD 不相等。</div>`, steps: [
            { q: '第一步：它是哪一種四邊形？', ch: opts('菱形', shuf(NAMES.filter(x => x !== '菱形')).slice(0, 3)), ans: '菱形', ok: '四邊等長是菱形；對角線不相等，所以不是正方形。', bad: '四邊等長的四邊形，有哪些？對角線不相等，可以排除哪一種？' },
            { q: '第二步：面積是多少？', ch: opts(String(p * q / 2), [p * q, p + q, p * q / 4].map(String)), ans: String(p * q / 2), ok: `對角線乘積的一半：${p} × ${q} ÷ 2 = ${p * q / 2}。`, bad: '菱形面積 = 兩條對角線的乘積 ÷ 2。' }] }; }
        const a = rnd(3, 8), b = rnd(a + 2, 12), h = pick([4, 6, 8]), area = (a + b) * h / 2;
        return { vis: `<div>四邊形 ABCD 只有一組對邊平行：上底 ${a}，下底 ${b}，高 ${h}。</div>`, steps: [
          { q: '第一步：它是哪一種四邊形？', ch: opts('梯形', shuf(NAMES.filter(x => x !== '梯形')).slice(0, 3)), ans: '梯形', ok: '只有一組對邊平行的四邊形是梯形。', bad: '兩組對邊都平行的，是平行四邊形（或它的特例）。' },
          { q: '第二步：面積是多少？', ch: opts(String(area), [(a + b) * h, a * b * h / 2, (a + b) / 2 + h].map(String)), ans: String(area), ok: `(${a} + ${b}) × ${h} ÷ 2 = ${area}。`, bad: '梯形面積 = (上底 + 下底) × 高 ÷ 2。' }] };
      } }); };
  }

  /* ===== 九上 E 島：8 個單元小實驗 ===== */
  {
    const opts4 = (ans, wr) => {   // 選項不足 4 個時，用答案的鄰近數字補滿（只補錯的，答案一定在裡面）
      const out = [String(ans)]; wr.forEach(w => { w = String(w); if (!out.includes(w)) out.push(w); });
      const m = out[0].match(/^(\D*?)(−?\d+)(.*)$/);
      if (out.length < 4 && m) { const n0 = parseInt(m[2].replace('−', '-'), 10); for (const d of [1, -1, 2, -2, 3, 4, 5, 10]) { const c = m[1] + sg(n0 + d) + m[3]; if (!out.includes(c)) out.push(c); if (out.length >= 4) break; } }
      return shuf(out.slice(0, 4));
    };
    const rt = (...v) => v.join(' : ');
    const cop = (a, b) => gcd(a, b) === 1;
    const eqr = (x, y) => x[0] * y[1] === x[1] * y[0] && x[0] * y[2] === x[2] * y[0];

    L.ratio3 = () => steps({ title: '連比合併', rounds: 3, end: '三題都完成了。兩個比有共同的項，但份數不同時，先取最小公倍數把它統一，再接成連比。', gen() {
      let p, q, r, s;
      do { p = rnd(1, 7); q = rnd(2, 7); r = rnd(2, 7); s = rnd(1, 7); } while (!cop(p, q) || !cop(r, s) || q === r || p === q || r === s);
      const Lc = lcm(q, r), a = p * Lc / q, c = s * Lc / r, g = gcd(gcd(a, Lc), c), A = a / g, B = Lc / g, C = c / g, ans = [A, B, C];
      const wr = [[p, q, s], [p, q + r, s], [a, Lc, s], [p, Lc, c], [p * r, q * s, q * r]].filter(w => !eqr(w, ans)).map(w => rt(...w));
      const S = A + B + C, u = rnd(2, 6) * 10, T = S * u;
      return { vis: `<div class="mono" style="font-size:16px">甲 : 乙 = ${p} : ${q}　乙 : 丙 = ${r} : ${s}</div>`, steps: [
        { q: `第一步：乙在兩個比裡分別是 ${q} 份和 ${r} 份，要統一成幾份？（取最小公倍數）`, ch: opts4(Lc, [q * r, q + r, Lc * 2, Lc + q, Math.max(q, r)]), ans: String(Lc), ok: `${q} 和 ${r} 的最小公倍數是 ${Lc}。`, bad: `要找 ${q} 和 ${r} 都能整除的最小數。` },
        { q: '第二步：甲 : 乙 : 丙 是多少？（化成最簡整數比）', ch: opts4(rt(...ans), wr), ans: rt(...ans), ok: `甲 : 乙 = ${p * Lc / q} : ${Lc}，乙 : 丙 = ${Lc} : ${c}，接起來是 ${rt(a, Lc, c)}${g > 1 ? '，化簡得 ' + rt(...ans) : ''}。`, bad: '先把乙都變成相同的份數，再把甲、丙放在兩邊。' },
        { q: `第三步：三人依這個比分 ${T} 元，乙分到多少元？`, ch: opts4(String(B * u), [A * u, C * u, T / 3, B * u + u, (S - B) * u]), ans: String(B * u), ok: `總份數 ${S}，每份 ${u} 元，乙 ${B} 份：${B} × ${u} = ${B * u}。`, bad: '先算總共有幾份，再算每一份多少元。' }] };
    } });

    L.propseg = () => steps({ title: '比例線段計算', rounds: 3, end: '三題都完成了。DE ∥ BC 時，AD : DB = AE : EC，也有 AD : AB = AE : AC = DE : BC；要比的是「對應」的線段。', gen() {
      const a = rnd(2, 6), b = rnd(2, 8), u = rnd(2, 4), t = a / (a + b);
      const A = [100, 12], B = [22, 112], C = [178, 112], D = [A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])], Ee = [A[0] + t * (C[0] - A[0]), A[1] + t * (C[1] - A[1])];
      const svg = `<svg viewBox="0 0 200 130" style="width:100%;max-width:230px" role="img" aria-label="△ABC，DE 平行 BC"><polygon points="${A} ${B} ${C}" fill="none" stroke="currentColor" stroke-width="2"/><line x1="${D[0]}" y1="${D[1]}" x2="${Ee[0]}" y2="${Ee[1]}" stroke="var(--accent)" stroke-width="2.5"/><g font-size="11" fill="currentColor"><text x="96" y="9">A</text><text x="8" y="122">B</text><text x="182" y="122">C</text><text x="${D[0] - 14}" y="${D[1] + 4}">D</text><text x="${Ee[0] + 6}" y="${Ee[1] + 4}">E</text></g></svg>`;
      return { vis: svg + `<div>DE ∥ BC，AD = ${a}，DB = ${b}。</div>`, steps: [
        { q: '第一步：哪一個比例式是對的？', ch: opts4('AD : DB = AE : EC', ['AD : DB = AE : AC', 'AD : DB = EC : AE', 'AD : AB = DE : AE']), ans: 'AD : DB = AE : EC', ok: '平行線把兩邊截成成比例的線段：上段比下段相等。', bad: '「上段比下段」要對「上段比下段」；AD 的對應是 AE，DB 的對應是 EC。' },
        { q: `第二步：AE = ${a * u}，則 EC 是多少？`, ch: opts4(String(b * u), [b, a * u, (a + b) * u, b * u + a]), ans: String(b * u), ok: `${a} : ${b} = ${a * u} : EC，所以 EC = ${b} × ${u} = ${b * u}。`, bad: `AD : DB = AE : EC，AE 是 AD 的 ${u} 倍，EC 也是 DB 的 ${u} 倍。` },
        { q: `第三步：BC = ${(a + b) * u}，則 DE 是多少？`, ch: opts4(String(a * u), [b * u, (a + b) * u, a, a * u + b]), ans: String(a * u), ok: `DE : BC = AD : AB = ${a} : ${a + b}，DE = ${(a + b) * u} × ${a}/${a + b} = ${a * u}。`, bad: `DE : BC = AD : AB，AB 是全長 ${a} + ${b} = ${a + b}。` }] };
    } });

    L.simtri = () => steps({ title: '相似三角形', rounds: 3, end: '三題都完成了。相似比是 m : n，對應邊的比就是 m : n，面積比是 m² : n²。', gen() {
      const [m, n] = pick([[1, 2], [2, 3], [3, 4], [2, 5], [1, 3], [3, 5]]), s = pick([1, 2, 3]), u = rnd(2, 5), w = pick([2, 3, 5]);
      return { vis: `<div>△ABC ∼ △DEF，AB = ${m * s}，DE = ${n * s}。</div>`, steps: [
        { q: '第一步：相似比 AB : DE（化成最簡整數比）是？', ch: opts4(rt(m, n), [rt(n, m), rt(m * m, n * n), rt(m, m + n), rt(m + 1, n)]), ans: rt(m, n), ok: s > 1 ? `${m * s} : ${n * s} 同除以 ${s}，得 ${m} : ${n}。` : `AB : DE = ${m} : ${n}。`, bad: 'AB 在前、DE 在後，再把兩個數的公因數約掉。' },
        { q: `第二步：BC = ${m * u}，則對應邊 EF 是多少？`, ch: opts4(String(n * u), [m * u, m * u + n - m, n * u + m, n * u - 1]), ans: String(n * u), ok: `BC : EF = ${m} : ${n}，EF = ${m * u} × ${n}/${m} = ${n * u}。`, bad: `對應邊的比都是 ${m} : ${n}，EF 是 BC 的 ${n}/${m} 倍。` },
        { q: `第三步：△ABC 的面積是 ${m * m * w}，則 △DEF 的面積是多少？`, ch: opts4(String(n * n * w), [n * w, n * n * w + w, m * n * w, n * n * w - w]), ans: String(n * n * w), ok: `面積比 = ${m * m} : ${n * n}，所以 △DEF = ${m * m * w} × ${n * n}/${m * m} = ${n * n * w}。`, bad: '面積比是相似比的平方，不是相似比本身。' }] };
    } });

    L.shadow = () => { const T = shuf(['tree', 'scale', 'area']); return steps({ title: '測量與比例尺', rounds: 3, end: '三題都完成了。影長要在同一時間量，物高 : 影長才會固定；比例尺 1 : n 時，長度乘 n，面積乘 n²。', gen(i) {
      const t = T[i];
      if (t === 'tree') { const [h, s] = pick([[2, 1], [3, 2], [4, 3], [3, 1], [5, 2]]), u = pick([4, 5, 6, 8]), S = s * u;
        return { vis: `<div>同一時間，竿高 ${h} m，竿影長 ${s} m；旁邊的樹，影長 ${S} m。</div>`, steps: [
          { q: '第一步：哪一個比例式正確？', ch: opts4('竿高 : 竿影 = 樹高 : 樹影', ['竿高 : 竿影 = 樹影 : 樹高', '竿高 : 樹影 = 竿影 : 樹高', '竿高 + 竿影 = 樹高 + 樹影']), ans: '竿高 : 竿影 = 樹高 : 樹影', ok: '太陽光角度相同，兩個直角三角形相似，高 : 影 的比一樣。', bad: '高對高、影對影，而且是「高 : 影」的比相等。' },
          { q: '第二步：樹高是多少？', ch: opts4(`${h * u} m`, [`${h + S - s} m`, `${S * s} m`, `${h * S} m`, `${S - s} m`]), ans: `${h * u} m`, ok: `${h} : ${s} = 樹高 : ${S}，樹高 = ${h} × ${S} ÷ ${s} = ${h * u} m。`, bad: `影長變成 ${u} 倍，樹高也是竿高的 ${u} 倍，不是用加的。` }] }; }
      if (t === 'scale') { const n = pick([200, 500, 1000, 2000]), d = rnd(2, 6);
        return { vis: `<div>地圖比例尺 1 : ${n}，圖上兩地相距 ${d} cm。</div>`, steps: [
          { q: '第一步：圖上 1 cm 代表實際多少 cm？', ch: opts4(`${n} cm`, [`${n / 10} cm`, `${n * 10} cm`, '1 cm', `${n + 1} cm`]), ans: `${n} cm`, ok: '比例尺 1 : n，圖上 1 單位代表實際 n 單位。', bad: '比例尺 1 : n 的後面那個數就是倍數。' },
          { q: '第二步：兩地實際相距多少 m？（1 m = 100 cm）', ch: opts4(`${d * n / 100} m`, [`${d * n} m`, `${d * n / 10} m`, `${d * n / 1000} m`, `${d + n / 100} m`]), ans: `${d * n / 100} m`, ok: `${d} × ${n} = ${d * n} cm = ${d * n / 100} m。`, bad: '先乘比例尺得到 cm，再換成 m（除以 100）。' }] }; }
      const A = rnd(2, 9);
      return { vis: `<div>地圖比例尺 1 : 100，圖上一塊地的面積是 ${A} cm²。</div>`, steps: [
        { q: '第一步：圖上面積 : 實際面積 是多少？', ch: opts4('1 : 10000', ['1 : 100', '1 : 200', '100 : 1']), ans: '1 : 10000', ok: '長度比 1 : 100，面積比是平方：1² : 100² = 1 : 10000。', bad: '面積比是長度比的平方。' },
        { q: '第二步：實際面積是多少 m²？（1 m² = 10000 cm²）', ch: opts4(`${A} m²`, [`${A * 100} m²`, `${A * 10} m²`, `${A * 10000} m²`, `${A / 100} m²`]), ans: `${A} m²`, ok: `${A} × 10000 = ${A * 10000} cm² = ${A} m²。`, bad: '實際是 cm² 的 10000 倍，再除以 10000 換成 m²。' }] };
    } }); };

    L.chorddist = () => { const TR = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17]], T = shuf(['chord', 'dist', 'tan']); return steps({ title: '弦、弦心距與切線', rounds: 3, end: '三題都完成了。圓心到弦的垂線會平分弦，半徑、弦的一半、弦心距構成直角三角形；切線垂直於過切點的半徑。', gen(i) {
      const t = T[i], [x, y, r] = pick(TR), [a, d] = Math.random() < .5 ? [x, y] : [y, x];
      if (t === 'chord') return { vis: `<div>圓 O 的半徑是 ${r}，弦 AB = ${2 * a}，OM ⊥ AB 於 M。</div>`, steps: [
        { q: '第一步：M 點有什麼特別？', ch: opts4('M 是 AB 的中點', ['M 是 AB 的三等分點', 'OM 等於半徑', 'M 在圓外']), ans: 'M 是 AB 的中點', ok: '圓心到弦的垂線會平分這條弦。', bad: '圓心到弦的垂線，有一個很重要的性質。' },
        { q: '第二步：AM 是多少？', ch: opts4(String(a), [2 * a, r, a + 1, a - 1]), ans: String(a), ok: `AM = ${2 * a} ÷ 2 = ${a}。`, bad: 'AM 是弦的一半。' },
        { q: '第三步：弦心距 OM 是多少？（OA = 半徑）', ch: opts4(String(d), [r - a, r, a, r + a]), ans: String(d), ok: `直角三角形 OAM：OM² = ${r}² − ${a}² = ${d * d}，OM = ${d}。`, bad: '用畢氏定理：OM² + AM² = OA²。' }] };
      if (t === 'dist') return { vis: `<div>圓 O 的半徑是 ${r}，圓心到弦 AB 的距離 OM = ${d}。</div>`, steps: [
        { q: '第一步：直角三角形 OAM 的斜邊是哪一條？', ch: opts4('OA（半徑）', ['OM', 'AM', 'AB']), ans: 'OA（半徑）', ok: '直角在 M，斜邊是直角對面的 OA。', bad: '斜邊是直角對面最長的那一邊。' },
        { q: '第二步：AM 是多少？', ch: opts4(String(a), [r - d, r + d, d, a + 1]), ans: String(a), ok: `AM² = ${r}² − ${d}² = ${a * a}，AM = ${a}。`, bad: '用畢氏定理：AM² = OA² − OM²。' },
        { q: '第三步：弦 AB 的長度是多少？', ch: opts4(String(2 * a), [a, r + d, 2 * r, 2 * a + 2]), ans: String(2 * a), ok: `M 是 AB 的中點，AB = 2 × ${a} = ${2 * a}。`, bad: 'AM 只是弦的一半。' }] };
      return { vis: `<div>圓 O 的半徑是 ${x}，P 在圓外，PA 切圓於 A，OP = ${r}。</div>`, steps: [
        { q: '第一步：∠OAP 是多少度？', ch: opts4('90°', ['60°', '45°', '180°']), ans: '90°', ok: '切線垂直於過切點的半徑。', bad: '切線和半徑之間有特別的角度。' },
        { q: '第二步：切線段 PA 是多少？', ch: opts4(String(y), [r - x, r + x, x, y + 1]), ans: String(y), ok: `PA² = OP² − OA² = ${r * r} − ${x * x} = ${y * y}，PA = ${y}。`, bad: '直角三角形 OAP 的斜邊是 OP。' },
        { q: `第三步：OP 與圓交於 B，PB 是多少？`, ch: opts4(String(r - x), [x, r, y, r - x + 1]), ans: String(r - x), ok: `OB 是半徑 ${x}，PB = OP − OB = ${r} − ${x} = ${r - x}。`, bad: 'O、B、P 在同一直線上，OB 是半徑。' }] };
    } }); };

    L.arcang = () => { const T = shuf(['central', 'same', 'diam']); return steps({ title: '圓周角探測', rounds: 3, end: '三題都完成了。圓周角是同弧圓心角的一半，同弧所對的圓周角都相等；半圓所對的圓周角是 90°。', gen(i) {
      const t = T[i];
      if (t === 'central') { const th = pick([60, 80, 100, 120, 140, 160]);
        return { vis: `<div>圓 O 上，∠AOB = ${th}°，C 是圓上優弧 AB 上的一點。</div>`, steps: [
          { q: '第一步：劣弧 AB 的度數是多少？', ch: opts4(`${th}°`, [`${th / 2}°`, `${2 * th}°`, `${360 - th}°`]), ans: `${th}°`, ok: '圓心角的度數等於它所對的弧的度數。', bad: '圓心角和弧的度數一樣。' },
          { q: '第二步：圓周角 ∠ACB 是多少？', ch: opts4(`${th / 2}°`, [`${th}°`, `${2 * th}°`, `${180 - th / 2}°`]), ans: `${th / 2}°`, ok: `圓周角是同弧圓心角的一半：${th}° ÷ 2 = ${th / 2}°。`, bad: '圓周角和圓心角，誰大誰小？' }] }; }
      if (t === 'same') { const x = pick([25, 30, 35, 40, 45]);
        return { vis: `<div>A、B、C、D 都在圓 O 上，C、D 在弦 AB 的同一側，∠ACB = ${x}°。</div>`, steps: [
          { q: '第一步：∠ADB 是多少度？', ch: opts4(`${x}°`, [`${2 * x}°`, `${90 - x}°`, `${180 - x}°`]), ans: `${x}°`, ok: '同一段弧 AB 所對的圓周角相等。', bad: '∠ACB 和 ∠ADB 看的是同一段弧。' },
          { q: '第二步：圓心角 ∠AOB 是多少度？', ch: opts4(`${2 * x}°`, [`${x}°`, `${180 - x}°`, `${3 * x}°`]), ans: `${2 * x}°`, ok: `圓心角是圓周角的 2 倍：${x}° × 2 = ${2 * x}°。`, bad: '圓心角是圓周角的 2 倍。' }] }; }
      const x = pick([25, 30, 35, 40, 55, 60]);
      return { vis: `<div>AB 是圓 O 的直徑，C 在圓上，∠CAB = ${x}°。</div>`, steps: [
        { q: '第一步：∠ACB 是多少度？', ch: opts4('90°', ['180°', '60°', '45°']), ans: '90°', ok: '直徑 AB 所對的是半圓，半圓所對的圓周角是 90°。', bad: 'AB 是直徑，∠ACB 所對的弧是半圓。' },
        { q: '第二步：∠CBA 是多少度？', ch: opts4(`${90 - x}°`, [`${x}°`, `${180 - x}°`, `${90 + x}°`]), ans: `${90 - x}°`, ok: `△ABC 內角和 180°：180° − 90° − ${x}° = ${90 - x}°。`, bad: '三角形內角和是 180°，已經有 90° 和 ' + x + '° 了。' }] };
    } }); };

    L.proofstep = () => { const R = { given: '已知', common: '公用邊（同一條線段）', vert: '對頂角相等', alt: '平行線的內錯角相等', sum: '三角形內角和是 180°', corr: '全等三角形的對應角相等', ext: '外角等於兩個不相鄰內角的和' }, T = shuf(['isos', 'cross', 'sum']), why = k => opts4(R[k], Object.keys(R).filter(x => x !== k).map(x => R[x]));
      return steps({ title: '證明的根據', rounds: 3, end: '三題都完成了。證明的每一步都要寫出根據：已知、公用邊、對頂角、平行線性質、全等判定，這些都是證明的材料。', gen(i) {
        const t = T[i];
        if (t === 'isos') return { vis: '<div>已知：AB = AC，D 是 BC 的中點。求證：∠B = ∠C。<br>證明 △ABD 與 △ACD 全等。</div>', steps: [
          { q: '第一步：BD = CD 的根據是？', ch: why('given'), ans: R.given, ok: 'D 是中點是題目給的條件。', bad: '這個條件是題目直接說的。' },
          { q: '第二步：AD = AD 的根據是？', ch: why('common'), ans: R.common, ok: 'AD 是兩個三角形共用的邊。', bad: '兩個三角形都用到 AD 這一條線段。' },
          { q: '第三步：AB = AC、BD = CD、AD = AD，所以兩個三角形全等的判定方法是？', ch: opts4('SSS', ['SAS', 'ASA', 'AAS']), ans: 'SSS', ok: '三組對應邊都相等，是 SSS。', bad: '三組都是邊，沒有用到角。' },
          { q: '第四步：由全等得到 ∠B = ∠C，根據是？', ch: why('corr'), ans: R.corr, ok: '全等三角形的對應角相等。', bad: '△ABD ≅ △ACD，∠B 和 ∠C 是對應角。' }] };
        if (t === 'cross') return { vis: '<div>已知：AB ∥ CD，AC 與 BD 交於 O，OA = OC。求證：△OAB ≅ △OCD。</div>', steps: [
          { q: '第一步：∠AOB = ∠COD 的根據是？', ch: why('vert'), ans: R.vert, ok: 'AC 與 BD 相交，∠AOB 與 ∠COD 是對頂角。', bad: '兩條直線相交，相對的兩個角叫什麼？' },
          { q: '第二步：∠OAB = ∠OCD 的根據是？', ch: why('alt'), ans: R.alt, ok: 'AB ∥ CD，AC 是截線，∠OAB 與 ∠OCD 是內錯角。', bad: '題目給了兩條平行線，AC 是截線。' },
          { q: '第三步：已知 OA = OC，加上兩個角相等（角在 OA 的兩端），全等的判定方法是？', ch: opts4('ASA', ['SAS', 'SSS', 'RHS']), ans: 'ASA', ok: '兩角和它們的夾邊對應相等，是 ASA。', bad: '一組邊和這條邊兩端的兩個角。' }] };
        const a = pick([40, 50, 55, 60, 65]), b = pick([30, 45, 50, 70]), c = 180 - a - b;
        return { vis: `<div>△ABC 中，∠A = ${a}°，∠B = ${b}°。延長 BC 到 D。</div>`, steps: [
          { q: '第一步：求 ∠C 的根據是？', ch: why('sum'), ans: R.sum, ok: '三個內角的和是 180°。', bad: '已知兩個角，要求第三個角。' },
          { q: '第二步：∠C 是多少度？', ch: opts4(`${c}°`, [`${a + b}°`, `${180 - a}°`, `${90 - a}°`]), ans: `${c}°`, ok: `180° − ${a}° − ${b}° = ${c}°。`, bad: '用 180° 減去已知的兩個角。' },
          { q: '第三步：外角 ∠ACD 是多少度？', ch: opts4(`${a + b}°`, [`${c}°`, `${180 + c}°`, `${180 - a}°`]), ans: `${a + b}°`, ok: `外角 = 不相鄰兩內角的和：${a}° + ${b}° = ${a + b}°。（也可以 180° − ${c}°）`, bad: '外角和相鄰的內角 ∠C 合起來是 180°。' }] };
      } }); };

    L.tricenter = () => { const T = shuf(['cent', 'circ', 'incen']), ASK = ['三條中線', '三條高', '三邊的垂直平分線', '三個內角的平分線']; return steps({ title: '三角形的心', rounds: 3, end: '三題都完成了。重心（中線）到頂點的距離是到對邊中點的 2 倍；外心（垂直平分線）是外接圓圓心；內心（角平分線）是內切圓圓心。', gen(i) {
      const t = T[i];
      if (t === 'cent') { const k = rnd(2, 6);
        return { vis: `<div>△ABC 的中線 AM = ${3 * k}，G 是重心。</div>`, steps: [
          { q: '第一步：重心是哪三條線的交點？', ch: opts4('三條中線', ASK.filter(x => x !== '三條中線')), ans: '三條中線', ok: '重心是三條中線的交點。', bad: '中線是頂點連到對邊中點的線。' },
          { q: '第二步：AG 是多少？', ch: opts4(String(2 * k), [k, 3 * k, 2 * k + 1, 4 * k]), ans: String(2 * k), ok: `AG : GM = 2 : 1，AG = ${3 * k} × 2/3 = ${2 * k}。`, bad: '重心把中線分成 2 : 1，靠近頂點的那段比較長。' },
          { q: '第三步：GM 是多少？', ch: opts4(String(k), [2 * k, 3 * k, k + 1, k - 1]), ans: String(k), ok: `GM = ${3 * k} − ${2 * k} = ${k}。`, bad: 'GM 是靠近中點的那一段。' }] }; }
      if (t === 'circ') { const [a, b, c] = pick([[6, 8, 10], [10, 24, 26], [12, 16, 20], [16, 30, 34], [18, 24, 30]]);
        return { vis: `<div>直角三角形 ABC，∠C = 90°，AC = ${a}，BC = ${b}，AB = ${c}。</div>`, steps: [
          { q: '第一步：外心是哪三條線的交點？', ch: opts4('三邊的垂直平分線', ASK.filter(x => x !== '三邊的垂直平分線')), ans: '三邊的垂直平分線', ok: '外心到三個頂點等距，是三邊垂直平分線的交點。', bad: '外心到三個頂點的距離相等。' },
          { q: '第二步：直角三角形的外心在哪裡？', ch: opts4('斜邊的中點', ['直角頂點 C', '三角形的外面', '一條直角邊的中點']), ans: '斜邊的中點', ok: '直角所對的弦是直徑，斜邊就是外接圓的直徑，外心是它的中點。', bad: '90° 的圓周角所對的弦是直徑。' },
          { q: '第三步：外接圓的半徑是多少？', ch: opts4(String(c / 2), [c, a, b, c / 2 + 1]), ans: String(c / 2), ok: `半徑是斜邊的一半：${c} ÷ 2 = ${c / 2}。`, bad: '斜邊是直徑，半徑要再除以 2。' }] }; }
      const [a, b, c] = pick([[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15]]), r = a * b / (a + b + c);
      return { vis: `<div>直角三角形的兩股是 ${a} 和 ${b}，斜邊 ${c}。I 是內心。</div>`, steps: [
        { q: '第一步：內心是哪三條線的交點？', ch: opts4('三個內角的平分線', ASK.filter(x => x !== '三個內角的平分線')), ans: '三個內角的平分線', ok: '內心到三邊等距，是三個內角平分線的交點。', bad: '內心到三條邊的距離相等。' },
        { q: '第二步：三角形的面積是多少？', ch: opts4(String(a * b / 2), [a * b, a + b, a * b / 4, c * a / 2]), ans: String(a * b / 2), ok: `兩股是底和高：${a} × ${b} ÷ 2 = ${a * b / 2}。`, bad: '直角三角形的兩股互相垂直，可以當底和高。' },
        { q: `第三步：面積 = 周長 × 內切圓半徑 ÷ 2，內切圓半徑是多少？`, ch: opts4(String(r), [r + 1, r * 2, r + 2, r * 3]), ans: String(r), ok: `周長 ${a + b + c}，${a * b / 2} = ${a + b + c} × r ÷ 2，r = ${r}。`, bad: '把面積、周長代進去，解 r。' }] };
    } }); };
  }

  /* ===== 九下 F 島：7 個單元小實驗 ===== */
  {
    const opts4 = (ans, wr) => {   // 選項不足 4 個時，用答案的鄰近數字補滿（只補錯的，答案一定在裡面）
      const out = [String(ans)]; wr.forEach(w => { w = String(w); if (!out.includes(w)) out.push(w); });
      const m = out[0].match(/^(\D*?)(−?\d+)(.*)$/);
      if (out.length < 4 && m) { const n0 = parseInt(m[2].replace('−', '-'), 10); for (const d of [1, -1, 2, -2, 3, 4, 5, 10]) { const c = m[1] + sg(n0 + d) + m[3]; if (!out.includes(c)) out.push(c); if (out.length >= 4) break; } }
      return shuf(out.slice(0, 4));
    };
    const nz = (lo, hi) => { let v; do v = rnd(lo, hi); while (!v); return v; };
    const pt = (h, k) => `(${sg(h)}, ${sg(k)})`;
    const fmt = v => Number.isInteger(v) ? String(v) : v.toFixed(1);
    const form = (a, h, k) => `y = ${a === 1 ? '' : a === -1 ? '−' : sg(a)}(x ${h < 0 ? '+' : '−'} ${Math.abs(h)})² ${k < 0 ? '−' : '+'} ${Math.abs(k)}`;

    L.qvertex = () => { const T = shuf(['up', 'down', 'gen']); return steps({ title: '拋物線頂點', rounds: 3, end: '三題都完成了。y = a(x − h)² + k 的頂點是 (h, k)，對稱軸是 x = h；a 的正負決定開口向上或向下。', gen(i) {
      const t = T[i];
      if (t === 'gen') { const b = pick([-6, -4, -2, 2, 4, 6]), c = rnd(1, 10), h = -b / 2, k = c - b * b / 4;
        return { vis: `<div class="mono" style="font-size:17px">y = x² ${b < 0 ? '−' : '+'} ${Math.abs(b)}x + ${c}</div>`, steps: [
          { q: '第一步：對稱軸是哪一條？（x = −b ÷ 2a）', ch: opts4(`x = ${sg(h)}`, [`x = ${sg(-h)}`, `x = ${sg(b)}`, `x = ${sg(c)}`, `x = ${sg(2 * h)}`]), ans: `x = ${sg(h)}`, ok: `x = −(${sg(b)}) ÷ 2 = ${sg(h)}。配方：(x ${h < 0 ? '+' : '−'} ${Math.abs(h)})² 。`, bad: `對稱軸 x = −b ÷ (2a)，這裡 a = 1，b = ${sg(b)}。` },
          { q: '第二步：頂點的 y 坐標是多少？（把對稱軸的 x 代回去）', ch: opts4(sg(k), [sg(c), sg(-k), sg(c + h * h), sg(k + 1)]), ans: sg(k), ok: `x = ${sg(h)} 代入：${h * h} ${b * h < 0 ? '−' : '+'} ${Math.abs(b * h)} + ${c} = ${sg(k)}，頂點 ${pt(h, k)}。`, bad: '把 x = ' + sg(h) + ' 代進 y = x² ' + (b < 0 ? '−' : '+') + ' ' + Math.abs(b) + 'x + ' + c + ' 算出 y。' }] }; }
      const a = t === 'up' ? rnd(1, 3) : -rnd(1, 3), h = nz(-6, 6), k = nz(-8, 8);
      return { vis: `<div class="mono" style="font-size:17px">${form(a, h, k)}</div>`, steps: [
        { q: '第一步：開口方向是？', ch: opts4(a > 0 ? '向上' : '向下', ['向上', '向下', '向左', '向右']), ans: a > 0 ? '向上' : '向下', ok: `a = ${sg(a)} ${a > 0 ? '> 0，開口向上' : '< 0，開口向下'}。`, bad: '看 (x − h)² 前面的係數 a 是正還是負。' },
        { q: '第二步：頂點坐標是？', ch: opts4(pt(h, k), [pt(-h, k), pt(h, -k), pt(k, h), pt(-h, -k)]), ans: pt(h, k), ok: `x ${h < 0 ? '+' : '−'} ${Math.abs(h)} = x − (${sg(h)})，所以 h = ${sg(h)}，k = ${sg(k)}。`, bad: '括號裡是 x − h，符號要反過來看；括號外的 k 就直接用。' },
        { q: '第三步：對稱軸是哪一條？', ch: opts4(`x = ${sg(h)}`, [`x = ${sg(-h)}`, `y = ${sg(k)}`, `x = ${sg(k)}`, `y = ${sg(h)}`]), ans: `x = ${sg(h)}`, ok: '對稱軸是過頂點的鉛直線 x = h。', bad: '對稱軸是 x = h，不是 y = k。' }] };
    } }); };

    L.qmax = () => { const T = shuf(['min', 'ball', 'area']); return steps({ title: '最大最小值', rounds: 3, end: '三題都完成了。開口向上有最小值、開口向下有最大值，都發生在頂點；用頂點坐標就能讀出「何時」和「多少」。', gen(i) {
      const t = T[i];
      if (t === 'min') { const h = nz(-5, 5), k = nz(-9, 9), a = pick([1, 2, 3]);
        return { vis: `<div class="mono" style="font-size:17px">${form(a, h, k)}</div>`, steps: [
          { q: '第一步：函數有最大值還是最小值？', ch: opts4('有最小值', ['有最大值', '兩個都有', '兩個都沒有']), ans: '有最小值', ok: `a = ${a} > 0，開口向上，頂點是最低點。`, bad: '開口向上時，頂點在最低處。' },
          { q: '第二步：x 是多少時，函數值最小？', ch: opts4(`x = ${sg(h)}`, [`x = ${sg(-h)}`, `x = ${sg(k)}`, `x = ${sg(-k)}`]), ans: `x = ${sg(h)}`, ok: `頂點 ${pt(h, k)}，x = ${sg(h)} 時最小。`, bad: '最小值發生在頂點的 x 坐標。' },
          { q: '第三步：最小值是多少？', ch: opts4(sg(k), [sg(-k), sg(h), sg(-h), sg(k + a)]), ans: sg(k), ok: `最小值是頂點的 y 坐標 ${sg(k)}。`, bad: '最小值是頂點的 y 坐標 k。' }] }; }
      if (t === 'ball') { const h = rnd(2, 5), k = rnd(10, 30);
        return { vis: `<div>球被丟出後，x 秒時高度 y 公尺：<span class="mono">y = −(x − ${h})² + ${k}</span>。</div>`, steps: [
          { q: '第一步：高度有最大值還是最小值？', ch: opts4('有最大值', ['有最小值', '兩個都有', '兩個都沒有']), ans: '有最大值', ok: 'a = −1 < 0，開口向下，頂點是最高點。', bad: '前面的係數是負的，圖形開口向哪裡？' },
          { q: '第二步：球在第幾秒最高？', ch: opts4(`${h} 秒`, [`${k} 秒`, `${h + 1} 秒`, `${-h} 秒`, `${h * 2} 秒`].filter(x => !x.startsWith('-'))), ans: `${h} 秒`, ok: `頂點 (${h}, ${k})，第 ${h} 秒最高。`, bad: '最高點發生在 x = h。' },
          { q: '第三步：最高是幾公尺？', ch: opts4(`${k} 公尺`, [`${h} 公尺`, `${k + h} 公尺`, `${k - h} 公尺`, `${k * 2} 公尺`]), ans: `${k} 公尺`, ok: `最大值是頂點的 y 坐標 ${k}。`, bad: '最大值是頂點的 y 坐標。' }] }; }
      const s = pick([6, 8, 10, 12, 14]), M = s / 2;
      return { vis: `<div>用一條 ${2 * s} 公尺的繩子圍成長方形，長 x 公尺，則寬是 (${s} − x) 公尺。</div>`, steps: [
        { q: '第一步：面積 y 用 x 表示是？', ch: opts4(`y = x(${s} − x)`, [`y = x(${2 * s} − x)`, `y = ${s}x`, `y = x(${s} + x)`, `y = x + (${s} − x)`]), ans: `y = x(${s} − x)`, ok: '面積 = 長 × 寬 = x(s − x)，是開口向下的二次函數。', bad: '面積是長乘寬，寬是 (' + s + ' − x)。' },
        { q: '第二步：x 是多少時，面積最大？', ch: opts4(`${M}`, [`${s}`, `${s - 1}`, `${M + 1}`, `${2 * s}`]), ans: `${M}`, ok: `y = −x² + ${s}x，對稱軸 x = ${s} ÷ 2 = ${M}；長寬相等（正方形）時面積最大。`, bad: '展開成 y = −x² + ' + s + 'x，對稱軸在 x = −b ÷ 2a。' },
        { q: '第三步：最大面積是多少平方公尺？', ch: opts4(`${M * M}`, [`${s * s}`, `${s * s / 2}`, `${M * (M + 1)}`, `${s}`]), ans: `${M * M}`, ok: `x = ${M}：${M} × ${s - M} = ${M * M}。`, bad: '把 x = ' + M + ' 代回 y = x(' + s + ' − x)。' }] };
    } }); };

    L.boxplot = () => steps({ title: '四分位數', rounds: 2, end: '兩題都完成了。資料排序後，中位數 Q2 分成前後兩半，Q1、Q3 分別是前半、後半的中位數；四分位距 = Q3 − Q1。', gen() {
      const a = []; let v = rnd(10, 40); for (let k = 0; k < 8; k++) { a.push(v); v += rnd(1, 6); }
      const med = (a[3] + a[4]) / 2, q1 = (a[1] + a[2]) / 2, q3 = (a[5] + a[6]) / 2, iq = q3 - q1;
      const o = (ans, w) => opts4(fmt(ans), w.map(fmt));
      return { vis: `<div>8 筆資料（已由小到大排好）：</div><div class="mono" style="font-size:16px">${a.join('、')}</div>`, steps: [
        { q: '第一步：中位數 Q2 是多少？', ch: o(med, [a[3], a[4], (a[0] + a[7]) / 2, med + 1, med - 1]), ans: fmt(med), ok: `8 筆資料，中位數是第 4、5 筆的平均：(${a[3]} + ${a[4]}) ÷ 2 = ${fmt(med)}。`, bad: '資料是偶數筆，中位數是中間兩筆的平均。' },
        { q: '第二步：前半 4 筆的中位數 Q1 是多少？', ch: o(q1, [a[1], a[2], q1 + 1, q1 - 1, a[0]]), ans: fmt(q1), ok: `前半是 ${a.slice(0, 4).join('、')}，中間兩筆 ${a[1]}、${a[2]} 的平均是 ${fmt(q1)}。`, bad: 'Q1 是前半（最小的 4 筆）的中位數。' },
        { q: '第三步：後半 4 筆的中位數 Q3 是多少？', ch: o(q3, [a[5], a[6], q3 + 1, q3 - 1, a[7]]), ans: fmt(q3), ok: `後半是 ${a.slice(4).join('、')}，中間兩筆 ${a[5]}、${a[6]} 的平均是 ${fmt(q3)}。`, bad: 'Q3 是後半（最大的 4 筆）的中位數。' },
        { q: '第四步：四分位距是多少？', ch: o(iq, [a[7] - a[0], q3, q3 + q1, iq + 1, iq - 1]), ans: fmt(iq), ok: `Q3 − Q1 = ${fmt(q3)} − ${fmt(q1)} = ${fmt(iq)}。`, bad: '四分位距 = Q3 − Q1，不是最大值 − 最小值（那是全距）。' }] };
    } });

    L.probtree = () => { const T = shuf(['dice', 'coin', 'ball']); return steps({ title: '機率計算', rounds: 3, end: '三題都完成了。機率 = 符合的情形數 ÷ 全部的情形數，要先確定每一種結果的機會均等，再一條一條數清楚。', gen(i) {
      const t = T[i], K = v => `${v} 種`;
      if (t === 'dice') { const s = rnd(4, 10), n = Math.min(s - 1, 13 - s);
        return { vis: `<div>同時擲兩顆公正的骰子，點數和是 ${s} 的機率。</div>`, steps: [
          { q: '第一步：兩顆骰子，全部有幾種結果？', ch: opts4(K(36), [K(12), K(6), K(21), K(18)]), ans: K(36), ok: '6 × 6 = 36 種（兩顆骰子分開看）。', bad: '第一顆 6 種，第二顆也 6 種，要相乘。' },
          { q: `第二步：點數和是 ${s} 的結果有幾種？（列出來數）`, ch: opts4(K(n), [K(n + 1), K(n - 1), K(n + 2), K(s)]), ans: K(n), ok: `有 ${Array.from({ length: 6 }, (_, k) => k + 1).filter(x => s - x >= 1 && s - x <= 6).map(x => `(${x},${s - x})`).join('、')}，共 ${n} 種。`, bad: '兩顆各 1～6，把加起來是 ' + s + ' 的配對一個一個列出來。' },
          { q: '第三步：機率是多少？', ch: opts4(fr(n, 36), [fr(n, 12), fr(n + 1, 36), fr(n, 6), fr(n - 1, 36), fr(1, 36)]), ans: fr(n, 36), ok: `${n}/36${gcd(n, 36) > 1 ? ' = ' + fr(n, 36) : ''}。`, bad: '符合的種數 ÷ 全部的種數，並化成最簡分數。' }] }; }
      if (t === 'coin') { const ex = Math.random() < .5, n = ex ? 3 : 7;
        return { vis: `<div>擲 3 枚公正的硬幣，${ex ? '恰有 1 枚是正面' : '至少有 1 枚是正面'}的機率。</div>`, steps: [
          { q: '第一步：全部有幾種結果？', ch: opts4(K(8), [K(6), K(3), K(9), K(4)]), ans: K(8), ok: '每枚 2 種，2 × 2 × 2 = 8 種。', bad: '樹狀圖每擲一枚就分成 2 條路。' },
          { q: `第二步：${ex ? '恰有 1 枚正面' : '至少 1 枚正面'}的結果有幾種？`, ch: opts4(K(n), ex ? [K(1), K(2), K(4), K(6)] : [K(8), K(6), K(4), K(3)]), ans: K(n), ok: ex ? '正反反、反正反、反反正，共 3 種。' : '8 種裡只有「反反反」沒有正面，所以 8 − 1 = 7 種。', bad: ex ? '正面可以出現在第 1、2、3 枚。' : '「至少 1 枚」的反面是「完全沒有」，那只有 1 種。' },
          { q: '第三步：機率是多少？', ch: opts4(fr(n, 8), [fr(n, 6), fr(n, 4), fr(1, 8), fr(n + 1, 8), fr(n - 1, 8)]), ans: fr(n, 8), ok: `${n} ÷ 8 = ${fr(n, 8)}。`, bad: '符合的種數 ÷ 全部的種數。' }] }; }
      const [r, b] = pick([[3, 2], [4, 2], [2, 3], [4, 3], [5, 2]]), N = r + b, tot = N * (N - 1), cnt = r * (r - 1);
      return { vis: `<div>袋中有 ${r} 顆紅球、${b} 顆藍球（大小相同）。不放回，連續抽 2 顆，兩顆都是紅球的機率。</div>`, steps: [
        { q: '第一步：依順序抽 2 顆，全部有幾種結果？', ch: opts4(K(tot), [K(N * N), K(N), K(N * (N + 1)), K(tot / 2)]), ans: K(tot), ok: `第一顆 ${N} 種，不放回，第二顆 ${N - 1} 種：${N} × ${N - 1} = ${tot}。`, bad: '不放回，第二次少一顆球。' },
        { q: '第二步：兩顆都是紅球的結果有幾種？', ch: opts4(K(cnt), [K(r * r), K(r), K(r * b), K(r * (r + 1)), K(cnt + 1), K(cnt + 2)]), ans: K(cnt), ok: `第一顆紅球 ${r} 種，第二顆剩 ${r - 1} 顆紅球：${r} × ${r - 1} = ${cnt}。`, bad: '抽走一顆紅球後，紅球少一顆。' },
        { q: '第三步：機率是多少？', ch: opts4(fr(cnt, tot), [fr(r * r, N * N), fr(r, N), fr(cnt, N * N), fr(cnt + 1, tot), fr(cnt, tot - 1)]), ans: fr(cnt, tot), ok: `${cnt}/${tot}${gcd(cnt, tot) > 1 ? ' = ' + fr(cnt, tot) : ''}。`, bad: '符合的種數 ÷ 全部的種數，並化成最簡分數。' }] };
    } }); };

    L.solid = () => { const T = shuf(['prism', 'pyr', 'cyl']), NM = { 3: '三', 4: '四', 5: '五', 6: '六' }; return steps({ title: '柱體與錐體', rounds: 3, end: '三題都完成了。n 角柱：n + 2 個面、3n 個邊、2n 個頂點；n 角錐：n + 1 個面、2n 個邊、n + 1 個頂點；圓柱表面積 = 2 個底面積 + 側面積。', gen(i) {
      const t = T[i], K = (v, u) => `${v} ${u}`;
      if (t === 'cyl') { const r = rnd(2, 5), h = pick([3, 4, 5, 6, 8, 10]), P = v => `${v}π`;
        return { vis: `<div>圓柱的底面半徑 ${r}，高 ${h}。（答案用 π 表示）</div>`, steps: [
          { q: '第一步：一個底面的面積是？', ch: opts4(P(r * r), [P(2 * r), P(r), P(r * r * h), P(2 * r * r)]), ans: P(r * r), ok: `π × ${r}² = ${P(r * r)}。`, bad: '圓面積 = π × 半徑²。' },
          { q: '第二步：側面積是？（側面展開是長方形，長是底圓周長）', ch: opts4(P(2 * r * h), [P(r * h), P(r * r * h), P(2 * r * r), P(4 * r * h)]), ans: P(2 * r * h), ok: `長 2π × ${r}，寬 ${h}：${P(2 * r * h)}。`, bad: '側面積 = 底圓周長 × 高 = 2πr × h。' },
          { q: '第三步：表面積是？', ch: opts4(P(2 * r * r + 2 * r * h), [P(r * r + 2 * r * h), P(2 * r * r + r * h), P(2 * r * h), P(r * r * h)]), ans: P(2 * r * r + 2 * r * h), ok: `2 個底面 ${P(2 * r * r)} ＋ 側面 ${P(2 * r * h)} = ${P(2 * r * r + 2 * r * h)}。`, bad: '表面積 = 2 個底面積 + 側面積，底面有上、下兩個。' }] }; }
      const n = rnd(3, 6), pr = t === 'prism', F = pr ? n + 2 : n + 1, V = pr ? 2 * n : n + 1, E = pr ? 3 * n : 2 * n, nm = `${NM[n]}角${pr ? '柱' : '錐'}`;
      return { vis: `<div>${nm}。</div>`, steps: [
        { q: '第一步：有幾個面？（含底面）', ch: opts4(K(F, '個'), [K(F + 1, '個'), K(F - 1, '個'), K(2 * n, '個'), K(n + 3, '個')]), ans: K(F, '個'), ok: pr ? `上、下底各 1 個，側面 ${n} 個，共 ${n} + 2 = ${F} 個。` : `底面 1 個，側面 ${n} 個三角形，共 ${n} + 1 = ${F} 個。`, bad: pr ? '上底、下底，再加上側面。' : '一個底面加上和底邊同樣多的側面。' },
        { q: '第二步：有幾個頂點？', ch: opts4(K(V, '個'), [K(V + 1, '個'), K(V - 1, '個'), K(3 * n, '個'), K(n, '個')]), ans: K(V, '個'), ok: pr ? `上底 ${n} 個、下底 ${n} 個，共 ${2 * n} 個。` : `底面 ${n} 個，加上頂端 1 個，共 ${n + 1} 個。`, bad: pr ? '兩個底面各有幾個頂點？' : '底面的頂點，再加一個頂端。' },
        { q: '第三步：有幾個邊？', ch: opts4(K(E, '個'), [K(E + 1, '個'), K(E - 1, '個'), K(n + 2, '個'), K(2 * n + 3, '個')]), ans: K(E, '個'), ok: pr ? `上底 ${n}、下底 ${n}、側邊 ${n}，共 ${3 * n} 個。` : `底邊 ${n} 個、從頂端往下的側邊 ${n} 個，共 ${2 * n} 個。`, bad: pr ? '上底邊、下底邊，還有連接上下的側邊。' : '底面的邊，加上連到頂端的邊。' }] };
    } }); };

    L.trig = () => { const TR = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10]], T = shuf(['sin', 'cos', 'tan']); return steps({ title: '三角函數比值', rounds: 3, end: '三題都完成了。sin A = 對邊 ÷ 斜邊，cos A = 鄰邊 ÷ 斜邊，tan A = 對邊 ÷ 鄰邊；比值只和角度有關，三角形放大後不變。', gen(i) {
      const t = T[i], [x, y, c] = pick(TR), [a, b] = Math.random() < .5 ? [x, y] : [y, x], k = rnd(2, 4), nm = { sin: '對邊', cos: '鄰邊', tan: '對邊' }[t];
      const num = t === 'cos' ? b : a, den = t === 'tan' ? b : c, ratio = fr(num, den);
      const all = [fr(a, c), fr(b, c), fr(a, b), fr(b, a), fr(c, a), fr(c, b)].filter(v => v !== ratio);
      return { vis: `<div>△ABC 中，∠C = 90°，BC = ${a}，AC = ${b}，AB = ${c}。（對 ∠A 來說，BC 是對邊，AC 是鄰邊，AB 是斜邊）</div>`, steps: [
        { q: `第一步：求 ${t} A 時，分子要用 ∠A 的${nm}，它的長度是？`, ch: opts4(String(num), [a, b, c, a + b].filter(v => v !== num)), ans: String(num), ok: `${nm}：${nm === '對邊' ? 'BC' : 'AC'} = ${num}。`, bad: `∠A 的對邊是 BC（在 A 的對面），鄰邊是 AC（和 A 相鄰的直角邊）。` },
        { q: `第二步：${t} A 是多少？`, ch: opts4(ratio, all), ans: ratio, ok: `${t} A = ${nm} ÷ ${t === 'tan' ? '鄰邊' : '斜邊'} = ${num}/${den}${gcd(num, den) > 1 ? ' = ' + ratio : ''}。`, bad: t === 'tan' ? 'tan A = 對邊 ÷ 鄰邊。' : t === 'sin' ? 'sin A = 對邊 ÷ 斜邊。' : 'cos A = 鄰邊 ÷ 斜邊。' },
        t === 'sin' ? { q: `第三步：另一個相似的直角三角形，斜邊是 ${c * k}，∠A 的對邊是多少？`, ch: opts4(String(a * k), [a, b * k, a + k, c * k - a]), ans: String(a * k), ok: `sin A 不變 = ${ratio}，對邊 = ${c * k} × ${a}/${c} = ${a * k}。`, bad: '三角形放大 ' + k + ' 倍，各邊也放大 ' + k + ' 倍。' }
        : t === 'cos' ? { q: `第三步：另一個相似的直角三角形，斜邊是 ${c * k}，∠A 的鄰邊是多少？`, ch: opts4(String(b * k), [b, a * k, b + k, c * k - b]), ans: String(b * k), ok: `cos A 不變 = ${ratio}，鄰邊 = ${c * k} × ${b}/${c} = ${b * k}。`, bad: '三角形放大 ' + k + ' 倍，各邊也放大 ' + k + ' 倍。' }
        : { q: `第三步：另一個相似的直角三角形，鄰邊是 ${b * k}，∠A 的對邊是多少？`, ch: opts4(String(a * k), [a, c * k, a + k, b * k]), ans: String(a * k), ok: `tan A 不變 = ${ratio}，對邊 = ${b * k} × ${a}/${b} = ${a * k}。`, bad: '三角形放大 ' + k + ' 倍，各邊也放大 ' + k + ' 倍。' }] };
    } }); };

    L.lifeq = () => { const T = shuf(['profit', 'prob', 'wall']); return steps({ title: '生活問題任務', rounds: 3, end: '三題都完成了。最大利潤、最大面積常寫成二次函數，頂點就是答案；機率要先算出每一個，再通分比較。', gen(i) {
      const t = T[i];
      if (t === 'profit') { const m = pick([20, 24, 28, 30]), n = pick([4, 6, 8, 10, 12]), x = (m - n) / 2, M = (m + n) / 2;
        return { vis: `<div>某商品每件賺 ${m} 元，每天賣 ${n} 件。每降價 1 元，每天多賣 1 件。降價 x 元時，每天總利潤 y = (${m} − x)(${n} + x) 元。</div>`, steps: [
          { q: '第一步：y 是什麼類型的函數？', ch: opts4('二次函數（開口向下）', ['一次函數', '二次函數（開口向上）', '常數函數']), ans: '二次函數（開口向下）', ok: '展開後 x² 的係數是 −1，是開口向下的二次函數，有最大值。', bad: '兩個一次式相乘，x² 的係數是 (−1) × 1。' },
          { q: '第二步：降價多少元，每天利潤最大？', ch: opts4(`${x} 元`, [`${m - n} 元`, `${M} 元`, `${n} 元`, `${x + 1} 元`]), ans: `${x} 元`, ok: `y = −x² + ${m - n}x + ${m * n}，對稱軸 x = ${m - n} ÷ 2 = ${x}。`, bad: '展開成 y = −x² + ' + (m - n) + 'x + ' + m * n + '，對稱軸在 x = −b ÷ 2a。' },
          { q: '第三步：最大的每天利潤是多少元？', ch: opts4(`${M * M} 元`, [`${m * n} 元`, `${M * 2} 元`, `${M * M - x} 元`, `${(M + 1) * (M + 1)} 元`]), ans: `${M * M} 元`, ok: `x = ${x}：(${m} − ${x})(${n} + ${x}) = ${M} × ${M} = ${M * M}。`, bad: '把 x = ' + x + ' 代進 (' + m + ' − x)(' + n + ' + x)。' }] }; }
      if (t === 'prob') { let r1, b1, r2, b2; do { r1 = rnd(1, 5); b1 = rnd(2, 8); r2 = rnd(1, 5); b2 = rnd(2, 8); } while (r1 * (r2 + b2) === r2 * (r1 + b1) || fr(r1, r1 + b1) === fr(r2, r2 + b2));
        const N1 = r1 + b1, N2 = r2 + b2, big = r1 * N2 > r2 * N1 ? '袋甲' : '袋乙';
        return { vis: `<div>袋甲有 ${r1} 顆紅球、${b1} 顆藍球；袋乙有 ${r2} 顆紅球、${b2} 顆藍球。各隨機抽一顆，想抽到紅球。</div>`, steps: [
          { q: '第一步：袋甲抽到紅球的機率是？', ch: opts4(fr(r1, N1), [fr(r1, b1), fr(b1, N1), fr(r1 + 1, N1), fr(r1, N1 + 1)]), ans: fr(r1, N1), ok: `${r1} ÷ (${r1} + ${b1}) = ${fr(r1, N1)}。`, bad: '分母是袋子裡全部的球。' },
          { q: '第二步：袋乙抽到紅球的機率是？', ch: opts4(fr(r2, N2), [fr(r2, b2), fr(b2, N2), fr(r2 + 1, N2), fr(r2, N2 + 1)]), ans: fr(r2, N2), ok: `${r2} ÷ (${r2} + ${b2}) = ${fr(r2, N2)}。`, bad: '分母是袋子裡全部的球。' },
          { q: '第三步：哪一袋抽到紅球的機會比較大？', ch: ['袋甲', '袋乙', '一樣大', '無法比較'], ans: big, ok: `通分：${r1}/${N1} = ${r1 * N2}/${N1 * N2}，${r2}/${N2} = ${r2 * N1}/${N1 * N2}，${r1 * N2 > r2 * N1 ? r1 * N2 : r2 * N1} 比較大。`, bad: '分母不同，先通分再比分子。' }] }; }
      const Lw = pick([8, 16, 24, 32]);
      return { vis: `<div>靠著一面牆，用 ${Lw} 公尺的籬笆圍成長方形菜園（靠牆那邊不用籬笆）。與牆垂直的兩邊各 x 公尺。</div>`, steps: [
        { q: '第一步：面積 y 用 x 表示是？（與牆平行的邊是 ' + Lw + ' − 2x）', ch: opts4(`y = x(${Lw} − 2x)`, [`y = x(${Lw} − x)`, `y = 2x(${Lw} − x)`, `y = x(${Lw} + 2x)`, `y = ${Lw}x`]), ans: `y = x(${Lw} − 2x)`, ok: `籬笆 ${Lw} 公尺，兩邊用掉 2x，剩下 ${Lw} − 2x 當另一邊。面積 = x(${Lw} − 2x)。`, bad: '靠牆的那一邊不用籬笆，所以籬笆分給 2 個 x 和 1 個長邊。' },
        { q: '第二步：x 是多少時，面積最大？', ch: opts4(String(Lw / 4), [String(Lw / 2), String(Lw / 8), String(Lw / 4 + 1), String(Lw / 4 - 1)]), ans: String(Lw / 4), ok: `y = −2x² + ${Lw}x，對稱軸 x = ${Lw} ÷ 4 = ${Lw / 4}。`, bad: '展開成 y = −2x² + ' + Lw + 'x，對稱軸 x = −b ÷ 2a = ' + Lw + ' ÷ 4。' },
        { q: '第三步：最大面積是多少平方公尺？', ch: opts4(String(Lw * Lw / 8), [String(Lw * Lw / 4), String(Lw * Lw / 16), String(Lw * Lw / 2), String(Lw * Lw / 8 + 2)]), ans: String(Lw * Lw / 8), ok: `x = ${Lw / 4}：${Lw / 4} × (${Lw} − ${Lw / 2}) = ${Lw / 4} × ${Lw / 2} = ${Lw * Lw / 8}。`, bad: '把 x = ' + Lw / 4 + ' 代回 y = x(' + Lw + ' − 2x)。' }] };
    } }); };
  }

  window.ULAB = { has: k => !!L[k], run(k, host, api) { H = host; API = api; L[k](); } };
})();

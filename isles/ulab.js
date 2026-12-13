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

  window.ULAB = { has: k => !!L[k], run(k, host, api) { H = host; API = api; L[k](); } };
})();

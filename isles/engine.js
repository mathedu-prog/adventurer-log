/* 數學島：數學排版 + 減C 出題引擎（抽自冒險者學習紀錄所） */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MATH_SYM = { pi: 'π', times: '×', div: '÷', pm: '±', mp: '∓', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', approx: '≈', angle: '∠', triangle: '△', circ: '°', degree: '°', cdot: '·', infty: '∞', Rightarrow: '⇒', rightarrow: '→', Leftrightarrow: '⇔', therefore: '∴', because: '∵', perp: '⊥', parallel: '∥', sim: '∼', cong: '≅',  alpha: 'α', beta: 'β', gamma: 'γ', theta: 'θ', delta: 'δ', Delta: 'Δ', lambda: 'λ', mu: 'μ', sigma: 'σ', omega: 'ω', phi: 'φ', parallel: '∥', perp: '⊥', sim: '∼', cong: '≅', because: '∵', therefore: '∴', to: '→', rightarrow: '→', Rightarrow: '⇒', leftrightarrow: '↔', in: '∈', cup: '∪', cap: '∩', subset: '⊂', ldots: '…', cdots: '⋯', square: '□', quad: ' ', qquad: '  ', '%': '%', '&': '&', ',': ' ', ';': ' ', ' ': ' ', '!': '', '{': '{', '}': '}', '\\': ' ', '$': '$', '#': '#', '_': '_' };
const MATH_FN = ['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'log', 'ln', 'lim', 'min', 'max'];
function mathTex(src) {
  let i = 0; const n = src.length;
  const seq = stop => { let o = ''; while (i < n && src[i] !== stop) { o += post(atom()); } return o; };
  const grp = () => { while (src[i] === ' ') i++; if (src[i] === '{') { i++; const r = seq('}'); i++; return r; } return atom(); };
  const post = base => {
    let sup = '', sub = '';
    while (i < n && (src[i] === '^' || src[i] === '_')) { const k = src[i++]; const g = grp(); if (k === '^') sup = g; else sub = g; }
    return base + (sub ? `<sub class="msub">${sub}</sub>` : '') + (sup ? `<sup class="msup">${sup}</sup>` : '');
  };
  const atom = () => {
    if (i >= n) return ''; const c = src[i++];
    if (c === '{') { const r = seq('}'); i++; return r; }
    if (c === '\\') {
      let name = ''; if (/[A-Za-z]/.test(src[i] || '')) { while (i < n && /[A-Za-z]/.test(src[i])) name += src[i++]; } else name = src[i++] || '';
      if (name === 'frac' || name === 'dfrac') { const a = grp(), b = grp(); return `<span class="mf"><span class="mn">${a}</span><span class="md">${b}</span></span>`; }
      if (name === 'sqrt') { let idx = ''; if (src[i] === '[') { i++; let t = ''; while (i < n && src[i] !== ']') t += src[i++]; i++; idx = `<sup class="msup mrt">${esc(t)}</sup>`; } const g = grp(); return `<span class="ms">${idx}√<span class="mr">${g}</span></span>`; }
      if (name === 'begin') { const e = /^\{(\w+)\}/.exec(src.slice(i)); if (e) { i += e[0].length; const end = '\\end{' + e[1] + '}', k = src.indexOf(end, i); if (k < 0) throw new Error('env'); const body = src.slice(i, k); i = k + end.length; const rows = body.split('\\\\').map(x => x.trim()).filter(Boolean).map(x => `<span>${mathTex(x.replace(/&/g, ' '))}</span>`).join(''); return e[1] === 'cases' ? `<span class="mcases"><span class="mcb">{</span><span class="mcr">${rows}</span></span>` : `<span class="mcr">${rows}</span>`; } return ''; }
      if (name === 'overline' || name === 'bar') return `<span class="mo">${grp()}</span>`;
      if (name === 'widehat' || name === 'hat') return `<span class="marc">${grp()}</span>`;
      if (name === 'vec') return `<span class="mvec">${grp()}</span>`;
      if (name === 'text' || name === 'mathrm' || name === 'mbox') { while (src[i] === ' ') i++; if (src[i] === '{') { i++; let t = ''; while (i < n && src[i] !== '}') t += src[i++]; i++; return esc(t); } return ''; }
      if (name === 'left' || name === 'right') { const d = src[i++] || ''; return d === '.' ? '' : esc(d === '<' ? '〈' : d); }
      if (MATH_FN.includes(name)) return `<span class="mfn">${name}</span>`;
      if (name in MATH_SYM) return esc(MATH_SYM[name]);
      return esc(name.length > 1 ? '\\' + name : name);
    }
    if (/[A-Za-z]/.test(c)) return `<i>${c}</i>`;
    if (c === '-') return '−';
    return esc(c);
  };
  try { const out = seq(); return out; } catch (e) { return esc(src); }
}
/* $ 之外的一般文字：排好數字分數與 ^ 上標，其餘照原樣（已跳脫）*/
function mathPlain(s) {
  let out = '', last = 0; const re = /(?<![\w/.])(\d+)\/(\d+)(?![\w/])|\^\(([^)]+)\)|\^([−-]?[A-Za-z0-9]+)/g; let m;
  while ((m = re.exec(s))) {
    out += esc(s.slice(last, m.index));
    if (m[1] !== undefined) out += `<span class="mf"><span class="mn">${m[1]}</span><span class="md">${m[2]}</span></span>`; else out += `<sup class="msup">${esc(m[3] ?? m[4])}</sup>`;
    last = m.index + m[0].length;
  }
  return out + esc(s.slice(last));
}
/* 題目／選項／詳解的顯示：有 $...$ 就排版，沒有就只做數字分數與上標 */
function mh(text) {
  const s = String(text ?? ''); if (!s) return '';
  const parts = s.split(/\$([^$]+)\$/);
  return parts.map((p, k) => k % 2 ? `<span class="mtex">${mathTex(p)}</span>` : mathPlain(p)).join('');
}
const qh = mh;
/* ===== 會考減C 內建題庫（參數化原創題）=====
   每個考點一個「出題函式」，用固定亂數種子產生 8 題；正解由程式計算、錯誤選項取自常見迷思，
   因此答案一定正確、重新載入題號也不變（RC_<考點>_<序號>）。來源一律標 original，不抄歷屆題。
   難度：L1 入門、L2 基礎、L3 銜接；領域：number／algebra／geometry／stats。 */
const RC_DOM = {
  number: { key: 'number', name: '數與量', icon: '🔢' }, algebra: { key: 'algebra', name: '代數基礎', icon: '📐' },
  geometry: { key: 'geometry', name: '基礎幾何與坐標', icon: '📐' }, stats: { key: 'stats', name: '統計與機率', icon: '📊' }
};
const rcRng = seed => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const rcHash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rcGcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
/* 分數字串：整數直接輸出，否則 p/q（顯示時會自動排成分數） */
const rcFr = (p, q = 1) => { if (q < 0) { p = -p; q = -q; } const g = rcGcd(p, q); p /= g; q /= g; return q === 1 ? String(p) : p + '/' + q; };
const rcFrT = (p, q) => { if (q < 0) { p = -p; q = -q; } const g = rcGcd(p, q); p /= g; q /= g; return q === 1 ? String(p) : (p < 0 ? '-' : '') + '$\\frac{' + Math.abs(p) + '}{' + q + '}$'; };
const rcFrM = (p, q) => { const g = rcGcd(p, q); p /= g; q /= g; return q === 1 ? String(p) : '\\frac{' + p + '}{' + q + '}'; };
const rcSg = (n, first) => n < 0 ? (first ? '-' : ' - ') + (-n) : (first ? '' : ' + ') + n;   // 係數帶號
const rcPoly = (a, b, v = 'x') => { const cf = Math.abs(a) === 1 ? (a < 0 ? '-' : '') : String(a); let s = a === 0 ? '' : cf + v; if (b !== 0) s += (a === 0 ? String(b) : (b < 0 ? '-' : '+') + Math.abs(b)); return s || '0'; };
/* 組成 4 個互異選項並洗牌；wrongs 為候選錯誤選項 */
function rcMake(r, id, dom, con, lv, question, correct, wrongs, life, expl) {
  const opts = [String(correct)], why = [''], seen = new Set(opts);
  for (const w of wrongs) { const s = String(Array.isArray(w) ? w[0] : w); if (!seen.has(s)) { seen.add(s); opts.push(s); why.push(Array.isArray(w) ? w[1] : ''); } if (opts.length === 4) break; }
  if (opts.length < 4 && /^-?\d+$/.test(String(correct))) { let k = 1; const c = +correct; while (opts.length < 4 && k < 30) { for (const s of [String(c + k), String(c - k)]) if (!seen.has(s) && opts.length < 4) { seen.add(s); opts.push(s); why.push(''); } k++; } }
  if (opts.length < 4) return null;
  const ord = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
  return { id, version: 1, domain: dom, conceptId: con, lv, sourceType: 'original', question, options: ord.map(i => opts[i]), answerIndex: ord.indexOf(0), mis: ord.map(i => why[i]), lifeline: life, explanation: expl };
}
const rcPick = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const rcNz = (r, a, b) => { let v = 0; while (!v) v = rcPick(r, a, b); return v; };
const rcOne = (r, arr) => arr[Math.floor(r() * arr.length)];
const RC_GEN = {
  /* ---------------- 數與量 ---------------- */
  INT_OPS: ['number', 1, (r, o) => { const a = rcNz(r, -15, 15), b = rcPick(r, 2, 9), c = rcPick(r, 2, 9), v = a - b * c; const pn = n => n < 0 ? `(${n})` : n; return [`計算 ${a} + ${b} × (-${c}) 的值為何？`, v, [[(a + b) * -c, '先加再乘，違反先乘除後加減'], [a + b * c, '把 × (−c) 當成 × c，漏掉負號'], [-(a + b * c), '符號全部弄反'], [v + 2 * b * c, '乘法結果的正負號弄反']], '【先乘除後加減】先算乘法，正數乘負數結果是負的，再和前面的數相加。', `先算 ${b} × (-${c}) = ${-b * c}，再算 ${a} + ${pn(-b * c)} = ${v}。`]; }],
  PERCENT: ['number', 1, (r) => { const P = rcOne(r, [200, 250, 300, 400, 500, 600, 800, 1000, 1200]), d = rcOne(r, [6, 7, 8, 9]), v = P * d / 10; return [`某商品原價 ${P} 元，打 ${d} 折後的價錢是多少元？`, v, [P * (10 - d) / 10, P * d / 100, P - d * 10, P * d], '【幾折就是乘以幾成】打 8 折＝原價 × 0.8，別把折扣金額和售價弄混。', `打 ${d} 折＝乘以 ${d / 10}，${P} × ${d / 10} = ${v}。`]; }],
  RATIO: ['number', 1, (r) => { const a = rcPick(r, 2, 6), b = rcPick(r, 3, 9), k = rcPick(r, 2, 6); if (a === b) return null; const c = a * k, x = b * k; return [`已知 ${a} : ${b} = ${c} : x，則 x = ？`, x, [b + k, b * k + a, c + b - a, a * b], '【內項乘積等於外項乘積】或觀察前項從 ' + a + ' 變成 ' + c + '，後項也要乘一樣的倍數。', `${a} 變成 ${c} 是乘以 ${k} 倍，所以 x = ${b} × ${k} = ${x}。`]; }],
  GCD: ['number', 1, (r) => { const g = rcPick(r, 2, 9), m = rcPick(r, 2, 7), n = rcPick(r, 2, 7); if (m === n || rcGcd(m, n) !== 1) return null; return [`${g * m} 與 ${g * n} 的「最大公因數」是多少？`, g, [g * m * n, m * n, g * 2 > g * m ? g + 1 : g * 2, Math.abs(g * m - g * n)], '【公因數是兩個數都能整除的數】先把兩數分別寫成共同因數的倍數，最大公因數不會比小的數還大。', `${g * m} = ${g}×${m}，${g * n} = ${g}×${n}，${m} 與 ${n} 互質，所以最大公因數是 ${g}。`]; }],
  FRAC_ADD: ['number', 2, (r) => { const a = rcPick(r, 2, 9), b = rcPick(r, 2, 9); if (a === b) return null; const p = a + b, q = a * b, g = rcGcd(p, q); const T = (x, y) => rcFrT(x, y); return [`計算 $\\frac{1}{${a}}+\\frac{1}{${b}}$ 的值為何？`, T(p, q), [[T(2, a + b), '分子分母分別相加'], [T(1, a + b), '分母直接相加'], [T(2, a * b), '通分後分子漏算'], [T(1, a * b), '只把分母相乘，漏掉分子']], '【異分母要先通分】分母不同不能直接把分母相加，先找共同的分母再把分子相加。', `通分：$\\frac{${b}}{${q}}+\\frac{${a}}{${q}}=\\frac{${p}}{${q}}${g > 1 ? '=' + rcFrM(p, q) : ''}$。`]; }],
  EXP_LAW: ['number', 2, (r) => { const base = rcOne(r, [2, 3, 5, 7]), m = rcPick(r, 2, 7), n = rcPick(r, 2, 6), t = r(); if (t < .4) return [`若 $${base}^{${m}}\\times ${base}^{${n}}=${base}^{k}$，則 k = ？`, m + n, [m * n, Math.abs(m - n), m + n + 1, m + n - 1], '【同底數相乘，指數相加】底數相同時，把指數加起來。', `${base}^${m} × ${base}^${n} = ${base}^(${m}+${n}) = ${base}^${m + n}，所以 k = ${m + n}。`]; if (t < .75) return [`若 $(${base}^{${m}})^{${n}}=${base}^{k}$，則 k = ？`, m * n, [m + n, m * n + 1, m ** 2, m * n - 1], '【冪的乘方，指數相乘】括號外還有一個指數時，兩個指數要相乘。', `(${base}^${m})^${n} = ${base}^(${m}×${n}) = ${base}^${m * n}，所以 k = ${m * n}。`]; const hi = Math.max(m, n) + 1, lo = Math.min(m, n); return [`若 $${base}^{${hi}}\\div ${base}^{${lo}}=${base}^{k}$，則 k = ？`, hi - lo, [hi + lo, hi * lo, hi - lo + 1, hi - lo - 1], '【同底數相除，指數相減】被除數的指數減去除數的指數。', `${base}^${hi} ÷ ${base}^${lo} = ${base}^(${hi}-${lo}) = ${base}^${hi - lo}，所以 k = ${hi - lo}。`]; }],
  SQRT: ['number', 2, (r) => { const k = rcPick(r, 2, 6), n = rcOne(r, [2, 3, 5, 6, 7]); if (k === n) return null; const N = k * k * n; return [`化簡 $\\sqrt{${N}}$ 的結果為何？`, `$${k}\\sqrt{${n}}$`, [[`$${n}\\sqrt{${k}}$`, '把根號內外的數弄反'], [`$${k * k}\\sqrt{${n}}$`, '把平方數直接提出，沒有開根號'], [`$${k * n}$`, '直接把兩數相乘']], '【把平方數提到根號外】先把根號裡的數拆成「完全平方數 × 另一個數」。', `${N} = ${k * k} × ${n}，所以 $\\sqrt{${N}}=${k}\\sqrt{${n}}$。`]; }],
  SQRT_ADD: ['number', 3, (r) => { const n = rcOne(r, [2, 3, 5]), k1 = rcPick(r, 2, 5), k2 = rcPick(r, 2, 5); if (k1 === k2) return null; const A = k1 * k1 * n, B = k2 * k2 * n, s = k1 + k2; return [`計算 $\\sqrt{${A}}+\\sqrt{${B}}$ 的結果為何？`, `$${s}\\sqrt{${n}}$`, [`$\\sqrt{${A + B}}$`, `$${s}\\sqrt{${n * 2}}$`, `$${k1 * k2}\\sqrt{${n}}$`], '【先化簡再合併同類項】兩個根號先各自化成「整數 × 同一個根號」，才能把前面的整數相加。', `$\\sqrt{${A}}=${k1}\\sqrt{${n}}$，$\\sqrt{${B}}=${k2}\\sqrt{${n}}$，相加得 $${s}\\sqrt{${n}}$。`]; }],
  /* ---------------- 代數基礎 ---------------- */
  LINEAR_EQ_1: ['algebra', 1, (r) => { const x = rcNz(r, -6, 9), a = rcPick(r, 2, 7), b = rcNz(r, -9, 9), c = a * x + b; const se = rcFr(c + b, a); return [`解一元一次方程式 ${a}x${rcSg(b)} = ${c}，則 x = ？`, x, [[se, '移項沒有變號（把 +b 直接加到右邊）'], [rcFr(c, a), '忘記移項，直接把右邊除以 x 的係數'], [-x, '正負號弄反'], x + 1, x - 1], '【移項要變號】把常數項移到等號另一邊時，加變減、減變加，再除以 x 的係數。', `${a}x = ${c} ${b < 0 ? '+' : '-'} ${Math.abs(b)} = ${c - b}，兩邊同除 ${a} 得 x = ${x}。`]; }],
  LINEAR_EQ_2: ['algebra', 2, (r) => { const a = rcPick(r, 2, 6), x = rcNz(r, -5, 8), b = rcNz(r, -6, 6), c = a * (x + b); if (!c) return null; return [`解方程式 ${a}(x${rcSg(b)}) = ${c}，則 x = ？`, x, [c / a + b, c - b, x + 1, -x], '【先除以括號外的數】兩邊同除 ' + a + '，括號就不用展開，再移項。', `兩邊同除 ${a}：x${rcSg(b)} = ${c / a}，所以 x = ${c / a} ${b < 0 ? '+' : '-'} ${Math.abs(b)} = ${x}。`]; }],
  POLY_ADD: ['algebra', 1, (r) => { const a = rcNz(r, -6, 7), c = rcNz(r, -6, 7), b = rcNz(r, -8, 8), d = rcNz(r, -8, 8); if (a === c || Math.abs(a - c) === 0) return null; const ok = rcPoly(a - c, b - d); return [`化簡 (${rcPoly(a, b)}) - (${rcPoly(c, d)}) 的結果為何？`, ok, [[rcPoly(a - c, b + d), '去括號時常數項沒有變號'], [rcPoly(a + c, b - d), '去括號時 x 項沒有變號'], [rcPoly(a - c, d - b), '常數項相減的順序顛倒'], [rcPoly(a + c, b + d), '把減法當成加法']], '【去括號時，前面是負號，括號內每一項都要變號】再把 x 項和常數項分別合併。', `去括號：${rcPoly(a, b)}${c < 0 ? ' + ' : ' - '}${rcPoly(Math.abs(c), 0)}${d < 0 ? ' + ' + (-d) : ' - ' + d}，合併得 ${ok}。`]; }],
  FACTOR: ['algebra', 2, (r) => { const k = rcPick(r, 2, 9), N = k * k; return [`將 $x^{2}-${N}$ 因式分解，結果為何？`, `(x+${k})(x-${k})`, [[`(x-${k})^2`, '把平方差當成完全平方（差）'], [`(x+${k})^2`, '把平方差當成完全平方（和）'], [`(x+${N})(x-${N})`, '忘記要先開根號']], '【平方差公式】a² − b² = (a + b)(a − b)，先想想 ' + N + ' 是哪個數的平方。', `${N} = ${k}²，所以 x² − ${N} = (x+${k})(x−${k})。`]; }],
  EXPAND: ['algebra', 2, (r) => { const a = rcNz(r, -6, 7), b = rcNz(r, -6, 7), S = a + b, P = a * b; if (S === P || S === 0 || a === b) return null; const f = (s, p) => `x^2${s === 0 ? '' : (s < 0 ? '-' : '+') + (Math.abs(s) === 1 ? '' : Math.abs(s)) + 'x'}${p === 0 ? '' : (p < 0 ? '-' : '+') + Math.abs(p)}`; return [`展開 (x${rcSg(a)})(x${rcSg(b)})，結果為何？`, f(S, P), [[f(P, S), '把 x 項係數與常數項弄混'], [f(S, -P), '常數項的正負號弄錯'], [f(-S, P), 'x 項係數的正負號弄錯'], [f(S, S), '常數項誤用兩數的和']], '【十字交乘的逆用】x 的係數是兩個常數相加，常數項是兩個常數相乘。', `x² + (${a}${b < 0 ? '' : '+'}${b})x + (${a})(${b}) = ${f(S, P)}。`]; }],
  INEQ: ['algebra', 2, (r) => { const a = rcPick(r, 2, 6), x = rcNz(r, -5, 8), b = rcNz(r, -8, 8), c = a * x + b; return [`解不等式 ${a}x${rcSg(b)} > ${c}，則 x 的範圍為何？`, `x > ${x}`, [[`x < ${x}`, '不等號方向錯誤'], [`x > ${-x}`, '移項時正負號弄反'], [`x < ${-x}`, '不等號與正負號都錯']], '【同加同減不變號】移項方法和解方程式一樣，兩邊同除正數時不等號方向不變。', `${a}x > ${c - b}，兩邊同除 ${a} 得 x > ${x}。`]; }],
  INEQ_NEG: ['algebra', 3, (r) => { const a = rcPick(r, 2, 5), x = rcNz(r, -5, 6), b = rcNz(r, -8, 8), c = -a * x + b; return [`解不等式 -${a}x${rcSg(b)} > ${c}，則 x 的範圍為何？`, `x < ${x}`, [[`x > ${x}`, '兩邊除以負數時沒有改變不等號方向'], [`x < ${-x}`, '正負號弄反'], [`x > ${-x}`, '不等號與正負號都錯']], '【兩邊同除以負數，不等號要反向】先移項，最後除以負的係數時別忘了把 > 改成 <。', `-${a}x > ${c - b}，兩邊同除 -${a}，不等號反向，得 x < ${x}。`]; }],
  XY_SUM: ['algebra', 3, (r) => { const x = rcPick(r, 1, 7), y = rcPick(r, 1, 7); if (x === y) return null; const S = x + y, P = x * y, v = S * S - 2 * P; return [`已知 x + y = ${S}，xy = ${P}，則 x² + y² 的值為何？`, v, [S * S, S * S + 2 * P, S * S - P, v + 2], '【把平方和湊成 (x+y)² 再減掉】想想 (x+y)² 展開後多出了哪一項。', `x² + y² = (x+y)² − 2xy = ${S}² − 2×${P} = ${S * S} − ${2 * P} = ${v}。`]; }],
  /* ---------------- 基礎幾何與坐標 ---------------- */
  QUADRANT: ['geometry', 1, (r) => { const x = rcNz(r, -9, 9), y = rcNz(r, -9, 9), N = ['第一象限', '第二象限', '第三象限', '第四象限'], k = x > 0 && y > 0 ? 0 : x < 0 && y > 0 ? 1 : x < 0 && y < 0 ? 2 : 3; return [`在坐標平面上，點 P(${x}, ${y}) 位於第幾象限？`, N[k], N.filter((_, i) => i !== k), '【看正負號】x 坐標正負決定在左邊還是右邊，y 坐標正負決定在上面還是下面。', `x ${x > 0 ? '＞' : '＜'} 0、y ${y > 0 ? '＞' : '＜'} 0，所以在${N[k]}。`]; }],
  PYTH: ['geometry', 1, (r) => { const [a, b, c] = rcOne(r, [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [9, 12, 15], [7, 24, 25]]); if (r() < .5) return [`直角三角形兩股長分別為 ${a} 與 ${b}，則斜邊長為何？`, c, [[a + b, '把斜邊當成兩股的和，沒有用畢氏定理'], c + 1, [b - a, '用兩股相減'], c * 2 - a], '【畢氏定理】斜邊² = 兩股² 相加，最後記得開根號。', `斜邊² = ${a}² + ${b}² = ${a * a + b * b}，所以斜邊 = ${c}。`]; return [`直角三角形斜邊長 ${c}，其中一股長 ${a}，則另一股長為何？`, b, [c - a, c + a, Math.round(Math.sqrt(c * c + a * a)), b + 1], '【畢氏定理】已知斜邊時，另一股² = 斜邊² − 已知股²。', `另一股² = ${c}² − ${a}² = ${c * c - a * a}，所以另一股 = ${b}。`]; }],
  ANGLE: ['geometry', 1, (r) => { const a = rcPick(r, 30, 80), b = rcPick(r, 30, 80); if (a + b >= 150) return null; const v = 180 - a - b; return [`三角形 ABC 中，∠A = ${a}°，∠B = ${b}°，則 ∠C = ？`, v + '°', [(90 - a - b > 0 ? 90 - a - b : a + b) + '°', (360 - a - b) + '°', (a + b) + '°', (v + 10) + '°'], '【三角形內角和 180°】另外兩個角的和用 180 減掉就是第三個角。', `∠C = 180° − ${a}° − ${b}° = ${v}°。`]; }],
  AREA: ['geometry', 1, (r) => { const a = rcPick(r, 3, 12), b = rcPick(r, 4, 14), h = rcPick(r, 2, 10); if (a === b || ((a + b) * h) % 2) return null; const v = (a + b) * h / 2; return [`梯形的上底 ${a}、下底 ${b}、高 ${h}，面積為何？`, v, [[(a + b) * h, '忘記最後要除以 2'], [a * b, '把上底乘下底'], (a + b + h), v + h], '【梯形面積＝(上底＋下底)×高÷2】別忘了最後要除以 2。', `(${a} + ${b}) × ${h} ÷ 2 = ${v}。`]; }],
  DIST: ['geometry', 2, (r) => { const [dx, dy, d] = rcOne(r, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15]]), x1 = rcPick(r, -4, 4), y1 = rcPick(r, -4, 4), s = r() < .5 ? 1 : -1, t = r() < .5 ? 1 : -1, x2 = x1 + s * dx, y2 = y1 + t * dy; return [`坐標平面上 A(${x1}, ${y1})、B(${x2}, ${y2}) 兩點的距離為何？`, d, [dx + dy, d + 1, dx * dy, Math.abs(dx - dy)], '【距離＝直角三角形的斜邊】橫向差和縱向差就是兩股，用畢氏定理。', `橫差 ${dx}、縱差 ${dy}，距離 = √(${dx}²+${dy}²) = ${d}。`]; }],
  POLY_ANGLE: ['geometry', 2, (r) => { if (r() < .5) { const n = rcPick(r, 5, 10); return [`${n} 邊形的內角和為何？`, (n - 2) * 180 + '°', [n * 180 + '°', (n - 1) * 180 + '°', (n - 2) * 360 + '°'], '【n 邊形內角和＝(n − 2) × 180°】可以從一個頂點拆成 n − 2 個三角形。', `(${n} − 2) × 180° = ${(n - 2) * 180}°。`]; } const n = rcOne(r, [6, 8, 9, 10, 12]), v = (n - 2) * 180 / n; return [`正 ${n} 邊形的每一個內角是多少度？`, v + '°', [360 / n + '°', (n - 2) * 180 + '°', (180 - v) + '°', (v + 10) + '°'], '【先求內角和再平分】正多邊形每個內角一樣大。', `內角和 = ${(n - 2) * 180}°，除以 ${n} 得 ${v}°。`]; }],
  REFLECT: ['geometry', 2, (r) => { const a = rcNz(r, -8, 8), b = rcNz(r, -8, 8), t = r() < .5; if (t) return [`點 P(${a}, ${b}) 對 x 軸的對稱點坐標為何？`, `(${a}, ${-b})`, [`(${-a}, ${b})`, `(${-a}, ${-b})`, `(${b}, ${a})`], '【對 x 軸對稱：x 不變，y 變號】想像把圖形沿 x 軸往下翻。', `x 坐標不變，y 坐標變號，得 (${a}, ${-b})。`]; return [`點 P(${a}, ${b}) 對 y 軸的對稱點坐標為何？`, `(${-a}, ${b})`, [`(${a}, ${-b})`, `(${-a}, ${-b})`, `(${b}, ${a})`], '【對 y 軸對稱：y 不變，x 變號】想像把圖形沿 y 軸往左右翻。', `y 坐標不變，x 坐標變號，得 (${-a}, ${b})。`]; }],
  SIMILAR: ['geometry', 3, (r) => { const a = rcPick(r, 2, 4), b = a + rcPick(r, 1, 3), s = rcPick(r, 2, 6) * a * a / rcGcd(a * a, 1), big = s * b * b / (a * a); if (!Number.isInteger(big)) return null; return [`兩個相似三角形的對應邊長比為 ${a} : ${b}，若小三角形面積為 ${s}，則大三角形面積為何？`, big, [[s * b / a, '面積比只乘邊長比，沒有平方'], [s + (b - a), '把差當成倍數'], s * b * b / a, s * (b - a)], '【相似形面積比＝邊長比的平方】不是只乘邊長比，要平方。', `面積比 = ${a}² : ${b}² = ${a * a} : ${b * b}，大三角形面積 = ${s} × ${b * b} ÷ ${a * a} = ${big}。`]; }],
  /* ---------------- 統計與機率 ---------------- */
  MEDIAN: ['stats', 1, (r) => { const xs = []; for (let i = 0; i < 5; i++) xs.push(rcPick(r, 2, 20)); const s = xs.slice().sort((a, b) => a - b), v = s[2], mean = xs.reduce((a, b) => a + b) / 5; if (new Set(xs).size < 5) return null; return [`一組數據為 ${xs.join(', ')}，則這組數據的「中位數」為何？`, v, [[xs[2], '沒有先排序就取中間'], [Math.round(mean * 10) / 10, '把平均數當成中位數'], [s[1], '位置數錯（取第 2 個）'], [s[3], '位置數錯（取第 4 個）']], '【先排序再找中間】要先把所有數字由小到大排好，再取正中間那一個。', `由小到大排列：${s.join(', ')}，共 5 個數，第 3 個數是 ${v}。`]; }],
  MEDIAN6: ['stats', 2, (r) => { const xs = []; for (let i = 0; i < 6; i++) xs.push(rcPick(r, 2, 24)); const s = xs.slice().sort((a, b) => a - b); if ((s[2] + s[3]) % 2 || new Set(xs).size < 6) return null; const v = (s[2] + s[3]) / 2; return [`一組數據為 ${xs.join(', ')}，則「中位數」為何？`, v, [s[2], s[3], xs[2], Math.round(xs.reduce((a, b) => a + b) / 6 * 10) / 10], '【偶數個數據取中間兩個的平均】先排序，再把正中間的兩個數相加除以 2。', `由小到大排列：${s.join(', ')}，中間兩個是 ${s[2]} 與 ${s[3]}，平均為 ${v}。`]; }],
  MEAN: ['stats', 1, (r) => { const m = rcPick(r, 8, 30), xs = [rcPick(r, 3, 40), rcPick(r, 3, 40), rcPick(r, 3, 40), rcPick(r, 3, 40)]; const last = m * 5 - xs.reduce((a, b) => a + b); if (last < 1 || last > 50) return null; xs.push(last); const sorted = xs.slice().sort((a, b) => a - b); return [`一組數據為 ${xs.join(', ')}，則平均數為何？`, m, [sorted[2], m + 1, m - 1, m * 5], '【平均數＝總和 ÷ 個數】先把所有數字加起來，再除以數據的個數。', `總和 = ${m * 5}，共 5 個數，平均 = ${m * 5} ÷ 5 = ${m}。`]; }],
  MODE: ['stats', 1, (r) => { const mo = rcPick(r, 3, 15), others = []; while (others.length < 4) { const v = rcPick(r, 2, 18); if (v !== mo && !others.includes(v)) others.push(v); } const xs = [mo, mo, mo, ...others.slice(0, 2), others[2]].sort(() => r() - .5), mean = Math.round(xs.reduce((a, b) => a + b) / xs.length * 10) / 10, s = xs.slice().sort((a, b) => a - b); return [`一組數據為 ${xs.join(', ')}，則「眾數」為何？`, mo, [s[3], mean, s[s.length - 1], others[3]], '【眾數是出現次數最多的數】不用排序也不用計算，只要數數看誰出現最多次。', `${mo} 出現了 3 次，次數最多，所以眾數是 ${mo}。`]; }],
  PROB: ['stats', 1, (r) => { const R = rcPick(r, 1, 6), B = rcPick(r, 2, 6), G = rcPick(r, 1, 5), t = R + B + G; if (R === B) return null; const T = rcFrT; return [`袋中有紅球 ${R} 個、白球 ${B} 個、綠球 ${G} 個，球的大小形狀都相同。任取一球，取到紅球的機率為何？`, T(R, t), [[T(R, B), '分母用了白球數，不是全部的球'], [T(B, t), '算成取到白球的機率'], [T(t - R, t), '算成「不是紅球」的機率'], T(1, t)], '【機率＝符合的個數 ÷ 全部的個數】分母是所有球的總數，不是其他顏色的球數。', `全部 ${t} 個球，紅球 ${R} 個，機率為 ${rcFrT(R, t)}。`]; }],
  MEAN_ADD: ['stats', 3, (r) => { const m = rcPick(r, 10, 30), x = rcPick(r, 1, 60); if ((5 * m + x) % 6 || x === m) return null; const v = (5 * m + x) / 6; return [`5 個數的平均數是 ${m}，再加入一個數 ${x} 後，這 6 個數的平均數是多少？`, v, [(m + x) / 2 % 1 === 0 ? (m + x) / 2 : m + 1, m, x, v + 1], '【先求原本的總和】平均數 × 個數 = 總和，再加上新的數，除以新的個數。', `原總和 = ${m} × 5 = ${5 * m}，加入後總和 ${5 * m + x}，平均 = ${5 * m + x} ÷ 6 = ${v}。`]; }]
};
/* ---- 依近十年會考前 15 題「命題模式」補充的考點（只借題型架構，數字與情境全部原創）---- */
Object.assign(RC_GEN, {
  SYS_EQ: ['algebra', 2, (r) => { const x = rcNz(r, -6, 9), y = rcNz(r, -6, 9); if (x === y || x + y === 0) return null; const k = rcOne(r, [2, 3]), S = x + y, D = x - y, v = x + k * y; return [`已知 $\\begin{cases} x + y = ${S} \\\\ x - y = ${D} \\end{cases}$，則 x + ${k}y 的值為何？`, v, [[k * x + y, '把係數乘在 x 上而不是 y'], [x - k * y, '把組合式的加號看成減號'], [x * y, '算成 x 乘 y'], [S + D, '把兩式直接相加當成答案']], '【加減消去法】兩式相加可以先求出 x，再代回其中一式求 y；最後別忘了要算的是組合式，不是只有 x 或 y。', `兩式相加：2x = ${S + D}，x = ${x}；代入得 y = ${y}。所以 x + ${k}y = ${x} ${k * y < 0 ? '-' : '+'} ${Math.abs(k * y)} = ${v}。`]; }],
  ABS_NUM: ['number', 1, (r) => { const s = new Set(); while (s.size < 4) s.add(rcNz(r, -15, 15)); const xs = [...s]; if (new Set(xs.map(Math.abs)).size < 4) return null; const m = xs.slice().sort((a, b) => Math.abs(b) - Math.abs(a))[0]; return [`在 ${xs.join('、')} 這四個數中，哪一個數的「絕對值」最大？`, m, xs.filter(v => v !== m), '【絕對值是到原點的距離】不用管正負號，只比較數字本身離 0 有多遠。', `各數絕對值依序為 ${xs.map(Math.abs).join('、')}，最大的是 ${Math.abs(m)}，所以答案是 ${m}。`]; }],
  SHIFT: ['geometry', 1, (r) => { const x = rcNz(r, -6, 6), y = rcNz(r, -6, 6), m = rcPick(r, 1, 9), n = rcPick(r, 1, 9), dx = r() < .5 ? 1 : -1, dy = r() < .5 ? 1 : -1, nx = x + dx * m, ny = y + dy * n; if (!nx || !ny) return null; const N = ['第一象限', '第二象限', '第三象限', '第四象限'], k = nx > 0 && ny > 0 ? 0 : nx < 0 && ny > 0 ? 1 : nx < 0 && ny < 0 ? 2 : 3; return [`坐標平面上點 P(${x}, ${y}) 向${dx > 0 ? '右' : '左'}平移 ${m} 單位、再向${dy > 0 ? '上' : '下'}平移 ${n} 單位後得到 P′，則 P′ 位於第幾象限？`, N[k], N.filter((_, i) => i !== k), '【先算出新坐標再判斷象限】向右加、向左減 x 坐標；向上加、向下減 y 坐標。', `P′ = (${nx}, ${ny})，x ${nx > 0 ? '＞' : '＜'} 0、y ${ny > 0 ? '＞' : '＜'} 0，在${N[k]}。`]; }],
  SQRT_DIST: ['number', 2, (r) => { if (r() < .5) { const k = rcOne(r, [2, 3, 5, 7]), m = rcPick(r, 2, 4); return [`計算 $\\sqrt{${k}}\\left(\\sqrt{${k * m * m}}+\\sqrt{${k}}\\right)$ 的值為何？`, m * k + k, [m * k, k * k * m + k, m + k, (m + 1) * k + 1], '【先化簡根號再用分配律】$\\sqrt{a}\\times\\sqrt{a}=a$，所以乘出來是整數。', `$\\sqrt{${k * m * m}}=${m}\\sqrt{${k}}$，所以原式 $=\\sqrt{${k}}\\times ${m + 1}\\sqrt{${k}}=${(m + 1)}\\times ${k}=${m * k + k}$。`]; } const a = rcPick(r, 5, 20), b = rcPick(r, 2, a - 2); return [`計算 $(\\sqrt{${a}}+\\sqrt{${b}})(\\sqrt{${a}}-\\sqrt{${b}})$ 的值為何？`, a - b, [a + b, a * b, `$${a - b}\\sqrt{${a}}$`, a - b + 1], '【平方差公式】$(m+n)(m-n)=m^{2}-n^{2}$，根號平方後會變回整數。', `原式 $=(\\sqrt{${a}})^{2}-(\\sqrt{${b}})^{2}=${a}-${b}=${a - b}$。`]; }],
  SQ_DIFF: ['algebra', 2, (r) => { const m = rcOne(r, [20, 30, 40, 50, 60, 100]), d = rcPick(r, 1, 5), v = 4 * m * d; return [`計算 $${m + d}^{2}-${m - d}^{2}$ 的值為何？`, v, [[2 * m * d, '平方差公式漏了一個 2'], [4 * d * d, '只算了 (2d)²'], [2 * d * d, '只算了 2d²'], [4 * m * m, '只算了 4m²']], '【平方差公式可以省下大筆計算】$A^{2}-B^{2}=(A+B)(A-B)$，先看兩數的和與差。', `$(${m + d}+${m - d})(${m + d}-${m - d})=${2 * m}\\times ${2 * d}=${v}$。`]; }],
  WORD_SYS: ['algebra', 2, (r) => { const p = rcOne(r, [25, 30, 35, 40, 45]), q = p + rcOne(r, [10, 15, 20]), x = rcPick(r, 2, 9), y = rcPick(r, 2, 9); if (x === y) return null; const n = x + y, T = p * x + q * y, what = r() < .5; return [`飲料店紅茶每杯 ${p} 元、奶茶每杯 ${q} 元。小美買了紅茶和奶茶共 ${n} 杯，總共花了 ${T} 元，則她買了${what ? '紅茶' : '奶茶'}幾杯？`, what ? x : y, [what ? y : x, n, T / p % 1 === 0 ? T / p : n - 1, (what ? x : y) + 1], '【設兩個未知數列兩條式子】杯數的和、金額的和各一條，再用消去法或代入法。', `設紅茶 x 杯、奶茶 y 杯：x + y = ${n}，${p}x + ${q}y = ${T}，解得 x = ${x}，y = ${y}。`]; }],
  WORD_INEQ: ['algebra', 2, (r) => { const p = rcPick(r, 12, 35), q = rcPick(r, 20, 60), k = rcPick(r, 3, 9), extra = rcPick(r, 1, p - 1), B = q + p * k + extra, ans = k; return [`小傑帶了 ${B} 元，想買 1 瓶 ${q} 元的飲料和幾個每個 ${p} 元的麵包。在不超過預算的情況下，他最多可以買幾個麵包？`, ans, [[ans + 1, '無條件進位，結果超過預算'], ans - 1, [Math.floor(B / p), '忘記先扣掉飲料的錢'], Math.ceil((B - q) / p) + 1], '【列不等式再取整數】麵包個數必須是整數，算出範圍後要取「不超過」的最大整數。', `${p}x + ${q} ≤ ${B}，x ≤ ${rcFr(B - q, p)}（約 ${((B - q) / p).toFixed(1)}），最大整數為 ${ans}。`]; }],
  LCM_GCD: ['number', 2, (r) => { const g = rcPick(r, 2, 6), m = rcPick(r, 2, 6), n = rcPick(r, 2, 6); if (m === n || rcGcd(m, n) !== 1) return null; const a = g * m, b = g * n, l = g * m * n; return [`兩個正整數的最大公因數是 ${g}、最小公倍數是 ${l}。若其中一個數是 ${a}，則另一個數是多少？`, b, [l / a, l - a, g + n, a * g], '【兩數的乘積＝最大公因數 × 最小公倍數】用這個關係可以直接把另一個數算出來。', `另一數 = ${g} × ${l} ÷ ${a} = ${b}。`]; }],
  AP_SEQ: ['algebra', 1, (r) => { const a1 = rcNz(r, -9, 15), d = rcNz(r, -5, 7), n = rcPick(r, 6, 15); return [`一個等差數列的首項是 ${a1}，公差是 ${d}，則第 ${n} 項是多少？`, a1 + (n - 1) * d, [a1 + n * d, a1 + (n + 1) * d, n * d, a1 * n + d], '【第 n 項＝首項 ＋ (n − 1) × 公差】從第 1 項走到第 n 項只走了 n − 1 步。', `${a1} + (${n} − 1) × ${d < 0 ? '(' + d + ')' : d} = ${a1 + (n - 1) * d}。`]; }],
  DICE_SUM: ['stats', 2, (r) => { const s = rcPick(r, 3, 11), w = s <= 7 ? s - 1 : 13 - s, T = rcFrT; return [`同時擲兩顆公正骰子，點數和為 ${s} 的機率為何？`, T(w, 36), [[T(w + 1, 36), '多數了一種組合'], [T(w - 1, 36), '少數了一種組合'], [T(w, 12), '樣本空間誤用 12'], T(1, s)], '【樣本空間共有 36 種】把兩顆骰子的點數排成表格，數出和剛好是目標的格子。', `和為 ${s} 共 ${w} 種，機率 = ${rcFrT(w, 36)}。`]; }],
  MIDLINE: ['geometry', 2, (r) => { const m = rcPick(r, 3, 15) * 2; if (r() < .5) return [`△ABC 中，D、E 分別是 $\\overline{AB}$、$\\overline{AC}$ 的中點，若 $\\overline{BC}=${m}$，則 $\\overline{DE}$ 的長度為何？`, m / 2, [m, m * 2, m / 2 + 1, m - 2], '【三角形兩邊中點連線平行第三邊，且長度是第三邊的一半】', `$\\overline{DE}=\\frac{1}{2}\\overline{BC}=${m / 2}$。`]; const P = m * 6; return [`△ABC 中，D、E 分別是 $\\overline{AB}$、$\\overline{AC}$ 的中點，若△ABC 的周長為 ${P}，則△ADE 的周長為何？`, P / 2, [P / 4, P, P / 3, P - m], '【△ADE 與△ABC 相似，對應邊長比是 1：2】周長比也是 1：2。', `△ADE ∼ △ABC，邊長比 1 : 2，所以周長 = ${P} ÷ 2 = ${P / 2}。`]; }],
  SPEC_RIGHT: ['geometry', 2, (r) => { const a = rcPick(r, 2, 9); return [`直角三角形 ABC 中，∠C = 90°，∠A = 30°，若 $\\overline{BC}=${a}$，則 $\\overline{AC}$ 的長度為何？`, `$${a}\\sqrt{3}$`, [`$${2 * a}$`, `$${a * 2}\\sqrt{3}$`, `$${a}\\sqrt{2}$`], '【30°–60°–90° 三邊比是 1 : √3 : 2】先找出 30° 所對的邊，它是最短的一邊。', `∠A = 30° 所對的邊 BC 最短，三邊比 BC : AC : AB = 1 : √3 : 2，所以 AC = ${a}√3。`]; }],
  CENTROID: ['geometry', 2, (r) => { const k = rcPick(r, 2, 9); if (r() < .5) return [`G 是△ABC 的重心，D 是 $\\overline{BC}$ 的中點，若中線 $\\overline{AD}=${3 * k}$，則 $\\overline{AG}$ 的長度為何？`, 2 * k, [k, 3 * k / 2 % 1 === 0 ? 3 * k / 2 : 3 * k - 1, 3 * k, 2 * k + 1], '【重心把中線分成 2 : 1，靠近頂點的那一段比較長】', `$\\overline{AG}:\\overline{GD}=2:1$，所以 $\\overline{AG}=\\frac{2}{3}\\times ${3 * k}=${2 * k}$。`]; const S = 6 * k; return [`G 是△ABC 的重心，若△ABC 的面積為 ${S}，則△GBC 的面積為何？`, S / 3, [S / 2, S / 6, S * 2 / 3, S / 4], '【重心與三個頂點連線，把三角形分成三個面積相等的小三角形】', `△GBC 面積 = ${S} ÷ 3 = ${S / 3}。`]; }],
  CIRCLE_ANG: ['geometry', 2, (r) => { const t = rcPick(r, 10, 40) * 2; return [`圓 O 上有 A、B、C 三點，圓周角 ∠ACB = ${t}°，則所對同一弧的圓心角 ∠AOB 為何？`, 2 * t + '°', [t / 2 + '°', t + '°', (180 - 2 * t > 0 ? 180 - 2 * t : 360 - 2 * t) + '°', (360 - 2 * t) + '°'], '【同弧的圓心角是圓周角的 2 倍】', `∠AOB = 2 × ${t}° = ${2 * t}°。`, (() => { const P = d => [150 + 70 * Math.cos(d * Math.PI / 180), 100 - 70 * Math.sin(d * Math.PI / 180)].map(Math.round), A = P(215), B = P(325), C = P(95); return rcSvg(300, 190, `<circle cx="150" cy="100" r="70" fill="#fff7ed" stroke="#111" stroke-width="2"/><line x1="${A[0]}" y1="${A[1]}" x2="${C[0]}" y2="${C[1]}" stroke="#111" stroke-width="2"/><line x1="${B[0]}" y1="${B[1]}" x2="${C[0]}" y2="${C[1]}" stroke="#111" stroke-width="2"/><line x1="150" y1="100" x2="${A[0]}" y2="${A[1]}" stroke="#dc2626" stroke-width="2"/><line x1="150" y1="100" x2="${B[0]}" y2="${B[1]}" stroke="#dc2626" stroke-width="2"/>${rcTx(A[0] - 16, A[1] + 12, 'A', 'font-weight="bold"')}${rcTx(B[0] + 6, B[1] + 12, 'B', 'font-weight="bold"')}${rcTx(C[0] - 4, C[1] - 8, 'C', 'font-weight="bold"')}${rcTx(156, 96, 'O', 'font-weight="bold"')}`); })()]; }],
  EXT_POLY: ['geometry', 2, (r) => { const n = rcOne(r, [5, 6, 8, 9, 10, 12, 15, 18]); if (r() < .5) return [`正 ${n} 邊形的一個外角是多少度？`, 360 / n + '°', [180 - 360 / n + '°', (n - 2) * 180 / n + '°', 180 / n + '°', 360 / n + 6 + '°'], '【多邊形的外角和永遠是 360°】正多邊形每個外角都一樣大。', `360° ÷ ${n} = ${360 / n}°。`]; const e = 360 / n; return [`某正多邊形的一個外角是 ${e}°，則它是正幾邊形？`, n, [n + 1, n - 1, 180 / e, n * 2], '【邊數＝360° ÷ 一個外角】', `360 ÷ ${e} = ${n}，所以是正 ${n} 邊形。`]; }],
  GEAR_RATIO: ['number', 2, (r) => { const a = rcPick(r, 12, 30), b = rcPick(r, 8, 24); if (a === b) return null; const g = rcGcd(a, b), t = rcPick(r, 2, 5), c = b / g * t, v = a * c / b; return [`甲齒輪有 ${a} 齒、乙齒輪有 ${b} 齒，兩個齒輪互相咬合。甲轉 ${c} 圈時，乙轉幾圈？`, v, [rcFr(b * c, a), c + a - b, a * c, c + v], '【咬合時走過的齒數相同】轉的圈數 × 齒數，兩個齒輪的乘積相等。', `甲走過 ${a} × ${c} = ${a * c} 齒，乙每圈 ${b} 齒，所以乙轉 ${a * c} ÷ ${b} = ${v} 圈。`]; }],
  FREQ_MEAN: ['stats', 2, (r) => { const vs = [60, 70, 80, 90], ns = vs.map(() => rcPick(r, 1, 8)), N = ns.reduce((x, y) => x + y), tot = vs.reduce((s, v, i) => s + v * ns[i], 0); if (N !== 10 && N !== 20 && N !== 5) return null; const mean = tot / N, mode = vs[ns.indexOf(Math.max(...ns))]; if (ns.filter(x => x === Math.max(...ns)).length > 1) return null; return [`某班小考成績如下：${vs.map((v, i) => `${v} 分 ${ns[i]} 人`).join('、')}，則全班平均成績為多少分？`, mean, [75, mode, mean + 5, mean - 5], '【加權平均＝(分數 × 人數)的總和 ÷ 總人數】不是把四個分數直接平均。', `總分 = ${vs.map((v, i) => v * ns[i]).join(' + ')} = ${tot}，人數 ${N}，平均 = ${tot} ÷ ${N} = ${mean}。`]; }],
  EXPAND_SQ: ['algebra', 1, (r) => { const a = rcPick(r, 2, 9), neg = r() < .5; return [`展開 (x ${neg ? '-' : '+'} ${a})² 後，x 的係數是多少？`, neg ? -2 * a : 2 * a, [[neg ? -a : a, '漏掉中間項的 2 倍'], [neg ? 2 * a : -2 * a, '正負號弄反'], [a * a, '把常數項當成 x 的係數'], -a * a], '【完全平方公式】$(m \\pm n)^{2}=m^{2}\\pm 2mn+n^{2}$，中間項有「2」。', `(x ${neg ? '-' : '+'} ${a})² = x² ${neg ? '-' : '+'} ${2 * a}x + ${a * a}，x 的係數是 ${neg ? -2 * a : 2 * a}。`]; }]
});
const RC_NAME_X = { SYS_EQ: '聯立方程式', ABS_NUM: '絕對值與數線', SHIFT: '坐標平移', SQRT_DIST: '根式運算', SQ_DIFF: '平方差應用', WORD_SYS: '聯立方程式應用', WORD_INEQ: '不等式應用', LCM_GCD: '公因倍數關係', AP_SEQ: '等差數列', DICE_SUM: '兩骰機率', MIDLINE: '中點連線定理', SPEC_RIGHT: '30-60-90 三角形', CENTROID: '重心', CIRCLE_ANG: '圓心角與圓周角', EXT_POLY: '多邊形外角', GEAR_RATIO: '比與比例應用', FREQ_MEAN: '加權平均', EXPAND_SQ: '完全平方公式' };
/* ---- 帶圖的考點：圖形由參數用 SVG 畫出，數字與題幹一致（圖形不一定依比例，題幹會註明）---- */
const rcSvgURI = s => 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(s)));
const rcSvg = (w, h, inner) => rcSvgURI(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="sans-serif" font-size="14"><rect width="${w}" height="${h}" fill="#fff"/>${inner}</svg>`);
const rcTx = (x, y, t, o = '') => `<text x="${x}" y="${y}"${o.includes('fill=') ? '' : ' fill="#111"'} ${o}>${t}</text>`;
const rcTri = (lab, ang) => rcSvg(300, 180, `<polygon points="120,30 40,150 220,150" fill="#eef4ff" stroke="#111" stroke-width="2"/>${rcTx(120, 22, lab[0], 'text-anchor="middle" font-weight="bold"')}${rcTx(28, 168, lab[1], 'font-weight="bold"')}${rcTx(222, 168, lab[2], 'font-weight="bold"')}${rcTx(120, 62, ang[0], 'text-anchor="middle" fill="#1d4ed8"')}${rcTx(66, 142, ang[1], 'fill="#1d4ed8"')}${rcTx(184, 142, ang[2], 'fill="#dc2626" font-weight="bold"')}`);
Object.assign(RC_GEN, {
  TRI_EXT: ['geometry', 2, (r) => { const a = rcPick(r, 3, 8) * 10, b = rcPick(r, 3, 8) * 10; if (a + b >= 170) return null; const svg = rcSvg(300, 180, `<line x1="30" y1="150" x2="275" y2="150" stroke="#111" stroke-width="2"/><polygon points="120,35 40,150 200,150" fill="#eef4ff" stroke="#111" stroke-width="2"/>${rcTx(120, 26, 'A', 'text-anchor="middle" font-weight="bold"')}${rcTx(26, 168, 'B', 'font-weight="bold"')}${rcTx(196, 168, 'C', 'font-weight="bold"')}${rcTx(272, 168, 'D', 'font-weight="bold"')}${rcTx(120, 68, a + '°', 'text-anchor="middle" fill="#1d4ed8"')}${rcTx(66, 142, b + '°', 'fill="#1d4ed8"')}${rcTx(214, 142, '?', 'fill="#dc2626" font-weight="bold"')}`); return [`如圖，B、C、D 三點在同一直線上，∠A = ${a}°，∠B = ${b}°，則外角 ∠ACD 的度數為何？（圖形未依比例）`, a + b + '°', [[180 - a - b + '°', '算成相鄰的內角 ∠ACB'], [180 - a + '°', '只扣掉一個內角'], [180 - b + '°', '只扣掉一個內角'], a + b + 10 + '°'], '【外角＝不相鄰的兩個內角的和】或用「平角 180° 減掉相鄰的內角」。', `∠ACD = ∠A + ∠B = ${a}° + ${b}° = ${a + b}°。（也可以先求 ∠ACB = ${180 - a - b}°，再用 180° 減掉）`, svg]; }],
  PARALLEL: ['geometry', 2, (r) => { const t = rcPick(r, 5, 7) * 10 + rcOne(r, [0, 5]), kind = rcOne(r, ['同位角', '內錯角', '同側內角']), tg = kind === '同側內角' ? 180 - t : t; const pos = { 同位角: [154, 152, 'start'], 內錯角: [126, 120, 'end'], 同側內角: [142, 120, 'start'] }[kind]; const svg = rcSvg(300, 190, `<line x1="20" y1="60" x2="280" y2="60" stroke="#111" stroke-width="2"/><line x1="20" y1="130" x2="280" y2="130" stroke="#111" stroke-width="2"/><line x1="80" y1="15" x2="160" y2="175" stroke="#111" stroke-width="2"/>${rcTx(8, 54, 'L₁', 'font-size="12"')}${rcTx(8, 124, 'L₂', 'font-size="12"')}${rcTx(268, 54, '▸', 'font-size="12"')}${rcTx(268, 124, '▸', 'font-size="12"')}${rcTx(120, 80, t + '°', 'fill="#1d4ed8"')}${rcTx(pos[0], pos[1] + (kind === '同位角' ? 0 : 6), 'x', `fill="#dc2626" font-weight="bold" text-anchor="${pos[2]}"`)}`); return [`如圖，L₁ ∥ L₂，兩直線被一條截線所截，則 ∠x 的度數為何？（圖形未依比例）`, tg + '°', [[180 - tg + '°', kind === '同側內角' ? '把同側內角當成相等' : '把' + kind + '當成互補'], [tg + 10 + '°', '計算錯誤'], [tg - 10 + '°', '計算錯誤']], '【平行線的截角】先判斷 ∠x 和已知角是「同位角、內錯角」（相等）還是「同側內角」（和為 180°）。', `∠x 和 ${t}° 的角互為${kind}，${kind === '同側內角' ? '和為 180°，所以 ∠x = 180° − ' + t + '° = ' + tg + '°' : '相等，所以 ∠x = ' + tg + '°'}。`, svg]; }],
  BAR_CHART: ['stats', 2, (r) => { const nm = rcOne(r, [['甲班', '乙班', '丙班', '丁班', '戊班'], ['週一', '週二', '週三', '週四', '週五'], ['一月', '二月', '三月', '四月', '五月']]), unit = nm[0] === '週一' ? '本' : nm[0] === '一月' ? '件' : '人', k = rcPick(r, 4, 5), vs = Array.from({ length: k }, () => rcPick(r, 3, 19)), mx = Math.max(...vs), mn = Math.min(...vs), sum = vs.reduce((a, b) => a + b); if (vs.filter(v => v === mx).length > 1 || vs.filter(v => v === mn).length > 1) return null; const top = Math.ceil(mx / 5) * 5, H = 120, y = v => 150 - v / top * H; let g = ''; for (let v = 0; v <= top; v += 5) g += `<line x1="40" y1="${y(v)}" x2="290" y2="${y(v)}" stroke="#d1d5db"/>${rcTx(34, y(v) + 4, v, 'text-anchor="end" font-size="11"')}`; const bw = 36, gap = (250 - bw * k) / (k + 1); vs.forEach((v, i) => { const x = 40 + gap + i * (bw + gap); g += `<rect x="${x}" y="${y(v)}" width="${bw}" height="${150 - y(v)}" fill="#60a5fa" stroke="#1d4ed8"/>${rcTx(x + bw / 2, 168, nm[i], 'text-anchor="middle" font-size="12"')}`; }); g += `<line x1="40" y1="30" x2="40" y2="150" stroke="#111" stroke-width="1.5"/><line x1="40" y1="150" x2="290" y2="150" stroke="#111" stroke-width="1.5"/>${rcTx(40, 22, '（' + unit + '）', 'font-size="11" text-anchor="middle"')}`; const svg = rcSvg(300, 180, g); const t = rcOne(r, ['sum', 'diff', 'max']);
    if (t === 'sum') return [`如圖為各組的統計長條圖（單位：${unit}），則五個${k === 4 ? '四個'.slice(0, 0) : ''}長條代表的數量全部加起來是多少${unit}？`.replace('五個長條', k + ' 個長條'), sum, [[mx - mn, '算成最大值與最小值的差'], [Math.round(sum / k), '算成平均數'], sum + 5, mx + mn], '【逐一讀出每個長條的高度再相加】', `${vs.join(' + ')} = ${sum}。`, svg];
    if (t === 'diff') return [`如圖為統計長條圖（單位：${unit}），最高的長條比最低的長條多多少${unit}？`, mx - mn, [[mx, '只讀了最高的長條'], [mn, '只讀了最低的長條'], [mx + mn, '把最高和最低相加'], mx - mn + 1], '【先找出最高與最低的長條】兩者的高度相減。', `${mx} − ${mn} = ${mx - mn}。`, svg];
    return [`如圖為統計長條圖（單位：${unit}），哪一個的數量最多？`, nm[vs.indexOf(mx)], nm.slice(0, k).filter((_, i) => vs[i] !== mx), '【看長條最高的】', `${nm[vs.indexOf(mx)]}的長條最高，是 ${mx}。`, svg]; }],
  HISTOGRAM: ['stats', 2, (r) => { const k = 5, lo = 50, w = 10, fs = Array.from({ length: k }, () => rcPick(r, 1, 9)), N = fs.reduce((a, b) => a + b), mxf = Math.max(...fs); if (fs.filter(f => f === mxf).length > 1) return null; const top = Math.ceil(mxf / 2) * 2 + 2, H = 120, y = v => 150 - v / top * H, bw = 44; let g = ''; for (let v = 0; v <= top; v += 2) g += `<line x1="40" y1="${y(v)}" x2="270" y2="${y(v)}" stroke="#e5e7eb"/>${rcTx(34, y(v) + 4, v, 'text-anchor="end" font-size="11"')}`; fs.forEach((f, i) => { const x = 40 + i * bw; g += `<rect x="${x}" y="${y(f)}" width="${bw}" height="${150 - y(f)}" fill="#86efac" stroke="#15803d"/>`; }); for (let i = 0; i <= k; i++) g += rcTx(40 + i * bw, 168, lo + i * w, 'text-anchor="middle" font-size="11"'); g += `<line x1="40" y1="30" x2="40" y2="150" stroke="#111" stroke-width="1.5"/><line x1="40" y1="150" x2="270" y2="150" stroke="#111" stroke-width="1.5"/>${rcTx(40, 22, '（人）', 'font-size="11" text-anchor="middle"')}${rcTx(272, 172, '（分）', 'font-size="11"')}`; const svg = rcSvg(310, 185, g), t = rcOne(r, ['all', 'ge', 'mode']), cut = rcPick(r, 1, 3), geN = fs.slice(cut + 1).reduce((a, b) => a + b, 0) + fs[cut], cutV = lo + cut * w;
    if (t === 'all') return [`如圖為某班一次小考成績的直方圖（每組含下限、不含上限），全班共有多少人？`, N, [[N - fs[k - 1], '漏算了最後一組'], [N + fs[0], '多算了一組'], [Math.max(...fs), '只讀了最高的長條'], N + 2], '【直方圖的總人數＝所有長條高度的和】', `${fs.join(' + ')} = ${N}。`, svg];
    if (t === 'ge') return [`如圖為某班一次小考成績的直方圖（每組含下限、不含上限），成績在 ${cutV} 分以上（含 ${cutV} 分）的有多少人？`, geN, [[geN - fs[cut], '漏算了從 ' + cutV + ' 分開始的那一組'], [geN + fs[cut - 1 < 0 ? 0 : cut - 1], '多算了前一組'], [N - geN, '算成 ' + cutV + ' 分以下'], geN + 2], '【找出分界點，把右邊每一組的長條高度相加】', `${fs.slice(cut).join(' + ')} = ${geN}。`, svg];
    const m = fs.indexOf(mxf); return [`如圖為某班一次小考成績的直方圖（每組含下限、不含上限），人數最多的是哪一組？`, `${lo + m * w}～${lo + (m + 1) * w} 分`, fs.map((_, i) => i).filter(i => i !== m).map(i => `${lo + i * w}～${lo + (i + 1) * w} 分`), '【找最高的長條】看它底下的兩個數字就是這一組的範圍。', `最高的長條是第 ${m + 1} 組，範圍 ${lo + m * w}～${lo + (m + 1) * w} 分，共 ${mxf} 人。`, svg]; }],
  COORD_PT: ['geometry', 1, (r) => { const x = rcNz(r, -5, 5), y = rcNz(r, -5, 5); if (Math.abs(x) === Math.abs(y)) return null; const s = 22, cx = 150, cy = 120; let g = ''; for (let i = -5; i <= 5; i++) { g += `<line x1="${cx + i * s}" y1="${cy - 5 * s}" x2="${cx + i * s}" y2="${cy + 5 * s}" stroke="#e5e7eb"/><line x1="${cx - 5 * s}" y1="${cy + i * s}" x2="${cx + 5 * s}" y2="${cy + i * s}" stroke="#e5e7eb"/>`; if (i) g += rcTx(cx + i * s, cy + 14, i, 'text-anchor="middle" font-size="10"') + rcTx(cx - 6, cy - i * s + 4, i, 'text-anchor="end" font-size="10"'); } g += `<line x1="${cx - 5.5 * s}" y1="${cy}" x2="${cx + 5.5 * s}" y2="${cy}" stroke="#111" stroke-width="1.5"/><line x1="${cx}" y1="${cy - 5.5 * s}" x2="${cx}" y2="${cy + 5.5 * s}" stroke="#111" stroke-width="1.5"/>${rcTx(cx + 5.5 * s + 4, cy + 4, 'x')}${rcTx(cx + 6, cy - 5.5 * s + 4, 'y')}<circle cx="${cx + x * s}" cy="${cy - y * s}" r="5" fill="#dc2626"/>${rcTx(cx + x * s + 8, cy - y * s - 6, 'A', 'font-weight="bold" fill="#dc2626"')}`; const svg = rcSvg(300, 240, g), P = (a, b) => `(${a}, ${b})`; return [`如圖，坐標平面上的 A 點，坐標為何？`, P(x, y), [[P(y, x), 'x、y 坐標的順序顛倒'], [P(-x, y), 'x 坐標的正負號弄錯'], [P(x, -y), 'y 坐標的正負號弄錯']], '【先讀橫軸（x），再讀縱軸（y）】右邊、上面為正，左邊、下面為負。', `A 點在橫軸 ${x}、縱軸 ${y} 的位置，坐標為 ${P(x, y)}。`, svg]; }],
  COORD_TRI: ['geometry', 2, (r) => { const bb = rcPick(r, 3, 7), c = rcPick(r, 1, 6), h = rcPick(r, 2, 5); if ((bb * h) % 2 || c === bb) return null; const s = 30, x0 = 30, y0 = 175; let g = ''; for (let i = 0; i <= 8; i++) g += `<line x1="${x0 + i * s}" y1="${y0 - 6 * s}" x2="${x0 + i * s}" y2="${y0}" stroke="#e5e7eb"/>${rcTx(x0 + i * s, y0 + 14, i, 'text-anchor="middle" font-size="10"')}`; for (let j = 0; j <= 6; j++) g += `<line x1="${x0}" y1="${y0 - j * s}" x2="${x0 + 8 * s}" y2="${y0 - j * s}" stroke="#e5e7eb"/>${j ? rcTx(x0 - 6, y0 - j * s + 4, j, 'text-anchor="end" font-size="10"') : ''}`; g += `<line x1="${x0}" y1="${y0}" x2="${x0 + 8.3 * s}" y2="${y0}" stroke="#111" stroke-width="1.5"/><line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y0 - 6.3 * s}" stroke="#111" stroke-width="1.5"/><polygon points="${x0},${y0} ${x0 + bb * s},${y0} ${x0 + c * s},${y0 - h * s}" fill="rgba(96,165,250,.35)" stroke="#1d4ed8" stroke-width="2"/>${rcTx(x0 - 4, y0 + 28, 'O', 'font-weight="bold"')}${rcTx(x0 + bb * s + 4, y0 - 4, 'B', 'font-weight="bold"')}${rcTx(x0 + c * s - 4, y0 - h * s - 8, 'C', 'font-weight="bold"')}`; const svg = rcSvg(300, 205, g); return [`坐標平面上，O(0, 0)、B(${bb}, 0)、C(${c}, ${h})，如圖，△OBC 的面積為何？`, bb * h / 2, [[bb * h, '忘記除以 2'], [bb + h, '把底和高相加'], [Math.floor((bb + c) * h / 2), '把 C 的橫坐標加進底'], bb * h / 2 + h], '【以 OB 為底，C 到 x 軸的距離就是高】', `底 OB = ${bb}，高 = C 的縱坐標 ${h}，面積 = ${bb} × ${h} ÷ 2 = ${bb * h / 2}。`, svg]; }]
});
/* ---- 指數補充：科學記號換算、負指數、(ab)^n 展開 ---- */
const rcComma = s => String(s).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
Object.assign(RC_GEN, {
  SCI_NOTE: ['number', 2, (r) => { const d = rcPick(r, 11, 99); if (d % 10 === 0) return null; const m = d / 10, big = r() < .5, form = r() < .6, S = (mm, k) => `$${mm}\\times 10^{${k}}$`;
    if (big) { const k = rcPick(r, 3, 8), N = rcComma(String(d) + '0'.repeat(k - 1));
      if (form) return [`將 ${N} 用科學記號表示，結果為何？`, S(m, k), [[S(m, k + 1), '小數點多移了一位'], [S(m, k - 1), '小數點少移了一位'], [S(d, k - 1), '首項不在 1 到 10 之間，不是標準的科學記號'], [S(m, -k), '指數的正負號弄錯']], '【科學記號是 a × 10ⁿ，其中 1 ≤ a < 10】先把小數點移到第一個數字後面，移了幾位，n 就是幾。', `${N} 的小數點移到第一個數字後面，共移 ${k} 位，所以是 ${S(m, k)}。`];
      return [`${S(m, k)} 化成一般數字是多少？`, N, [[rcComma(String(d) + '0'.repeat(k)), '多寫了一個 0'], [rcComma(String(d) + '0'.repeat(k - 2)), '少寫了一個 0'], [String(+(m * k).toFixed(1)), '把 10 的 n 次方當成乘以 n']], '【10ⁿ 就是把小數點往右移 n 位】位數不夠的地方用 0 補上。', `${m} 的小數點往右移 ${k} 位，得到 ${N}。`]; }
    const j = rcPick(r, 1, 6), N = '0.' + '0'.repeat(j - 1) + d;
    if (form) return [`將 ${N} 用科學記號表示，結果為何？`, S(m, -j), [[S(m, j), '指數的正負號弄錯'], [S(m, -(j + 1)), '小數點多移了一位'], [S(m, -(j + 2)), '小數點多移了兩位'], [S(d, -(j + 1)), '首項不在 1 到 10 之間，不是標準的科學記號']], '【小於 1 的數，指數是負的】把小數點往右移到第一個不是 0 的數字後面，移了幾位，指數就是負幾。', `${N} 的小數點往右移 ${j} 位才到 ${m} 的位置，所以是 ${S(m, -j)}。`];
    return [`${S(m, -j)} 化成一般小數是多少？`, N, [['0.' + '0'.repeat(j) + d, '多寫了一個 0'], ['0.' + '0'.repeat(Math.max(0, j - 2)) + d, '少寫了一個 0'], [String(+(m * j).toFixed(1)), '把 10 的負 n 次方當成乘以 n']], '【10 的負 n 次方，就是把小數點往左移 n 位】', `${m} 的小數點往左移 ${j} 位，得到 ${N}。`]; }],
  NEG_EXP: ['number', 2, (r) => { const a = rcOne(r, [2, 3, 4, 5]), n = rcPick(r, 1, 3);
    if (r() < .5) return [`$${a}^{-${n}}$ 的值為何？`, rcFrT(1, a ** n), [[String(-(a ** n)), '把負指數當成負數'], [rcFrT(1, a * n), '把指數當成乘數'], [String(a ** n), '忘記取倒數']], '【負指數表示取倒數】$a^{-n}=\\frac{1}{a^{n}}$，負號只是在說「倒過來」，不是結果變負。', `$${a}^{-${n}}=\\frac{1}{${a}^{${n}}}=${rcFrM(1, a ** n)}$。`];
    const m = rcPick(r, 1, 4), k = m + rcPick(r, 1, 3), v = rcFrT(1, a ** (k - m)); return [`計算 $${a}^{${m}}\\times ${a}^{-${k}}$ 的值為何？`, v, [[String(a ** (k - m)), '指數相減的方向弄反'], [rcFrT(1, a ** (k + m)), '指數相加而不是相減'], [String(-(a ** (k - m))), '把負指數當成負數'], rcFrT(1, a * (k - m))], '【同底數相乘，指數相加】$m+(-k)=m-k$，結果的指數是負的，就要取倒數。', `$${a}^{${m}}\\times ${a}^{-${k}}=${a}^{${m - k}}=\\frac{1}{${a}^{${k - m}}}=${rcFrM(1, a ** (k - m))}$。`]; }],
  POW_PROD: ['number', 2, (r) => { const n = rcPick(r, 2, 4);
    if (r() < .5) { const c = rcPick(r, 2, 5), V = rcOne(r, ['x', 'a', 'y']); return [`展開 $(${c}${V})^{${n}}$，結果為何？`, `$${c ** n}${V}^{${n}}$`, [[`$${c * n}${V}^{${n}}$`, '把指數乘在係數上，而不是係數乘方'], [`$${c}${V}^{${n}}$`, '係數沒有一起乘方'], [`$${c ** n}${V}$`, '變數的指數漏掉了'], `$${c + n}${V}^{${n}}$`], '【(ab)ⁿ = aⁿbⁿ】括號裡每一個因數（包含係數）都要乘方。', `$(${c}${V})^{${n}}=${c}^{${n}}\\times ${V}^{${n}}=${c ** n}${V}^{${n}}$。`]; }
    const m = rcPick(r, 2, 4); return [`展開 $(x^{${m}}y)^{${n}}$，結果為何？`, `$x^{${m * n}}y^{${n}}$`, [[`$x^{${m + n}}y^{${n}}$`, '指數相加而不是相乘'], [`$x^{${m * n}}y$`, '漏掉 y 的乘方'], [`$x^{${m}}y^{${n}}$`, '只對括號外面的 y 乘方，x 沒有'], `$x^{${m * n}}y^{${m * n}}$`], '【(aᵇ)ⁿ = aᵇⁿ，(ab)ⁿ = aⁿbⁿ】括號裡每個因式的指數都要乘上 n。', `$(x^{${m}}y)^{${n}}=x^{${m}\\times ${n}}y^{${n}}=x^{${m * n}}y^{${n}}$。`]; }]
});
/* ===== 108 課綱圖形題：盒狀圖（D-9-1）、線對稱（S-7-4、S-7-5、S-8-11）、展開圖（S-9-13）=====
   全部用 SVG 現場繪圖，數字隨機，答案由程式計算。 */
const rcNum = v => String(+(+v).toFixed(2));
const rc1 = v => +(+v).toFixed(1);
const rcQuart = x => { const n = x.length, h = n >> 1, med = a => { const m = a.length; return m % 2 ? a[(m - 1) / 2] : (a[m / 2 - 1] + a[m / 2]) / 2; }; return { q1: med(x.slice(0, h)), q2: med(x), q3: med(x.slice(n - h)) }; };   // 資料個數為奇數時，中位數不算進上下兩半
const rcPg = (pts, fill = '#eef4ff') => `<polygon points="${pts.map(p => rc1(p[0]) + ',' + rc1(p[1])).join(' ')}" fill="${fill}" stroke="#111" stroke-width="2"/>`;
const rcLn = (x1, y1, x2, y2, o = 'stroke="#111" stroke-width="2"') => `<line x1="${rc1(x1)}" y1="${rc1(y1)}" x2="${rc1(x2)}" y2="${rc1(y2)}" ${o}/>`;
const rcDash = (x1, y1, x2, y2, c = '#dc2626') => rcLn(x1, y1, x2, y2, `stroke="${c}" stroke-width="2" stroke-dasharray="6 4"`);
const rcRt = (x, y, dx, dy) => `<path d="M${rc1(x + dx * 10)},${rc1(y)} L${rc1(x + dx * 10)},${rc1(y + dy * 10)} L${rc1(x)},${rc1(y + dy * 10)}" fill="none" stroke="#111"/>`;   // 直角記號：頂點 (x,y)，往 dx、dy 方向
const rcBoxSvg = (mn, q1, md, q3, mx, unit) => {
  const lo = Math.floor((mn - 5) / 10) * 10, hi = Math.ceil((mx + 5) / 10) * 10, X0 = 30, W = 270, X = v => rc1(X0 + (v - lo) * W / (hi - lo));
  let g = '';
  for (let v = lo; v <= hi; v += 5) g += rcLn(X(v), 22, X(v), 86, 'stroke="#e5e7eb"');
  g += rcLn(X0, 86, X0 + W, 86, 'stroke="#111" stroke-width="1.5"');
  for (let v = lo; v <= hi; v += 10) g += rcLn(X(v), 86, X(v), 91, 'stroke="#111"') + rcTx(X(v), 106, v, 'text-anchor="middle" font-size="12"');
  g += rcLn(X(mn), 54, X(q1), 54) + rcLn(X(q3), 54, X(mx), 54) + rcLn(X(mn), 42, X(mn), 66) + rcLn(X(mx), 42, X(mx), 66);
  g += `<rect x="${X(q1)}" y="34" width="${rc1(X(q3) - X(q1))}" height="40" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="2"/>` + rcLn(X(md), 34, X(md), 74, 'stroke="#dc2626" stroke-width="3"');
  g += rcTx(X0 + W, 124, '（' + unit + '）', 'text-anchor="end" font-size="11"');
  return rcSvg(X0 + W + 20, 132, g);
};
const rcNetPyrSvg = (a, h) => {
  const k = Math.min(12, 230 / (a + 2 * h)), s = a * k, L = h * k, cx = 140, cy = 140, x1 = cx - s / 2, x2 = cx + s / 2, y1 = cy - s / 2, y2 = cy + s / 2;
  let g = rcPg([[x1, y1], [x2, y1], [x2, y2], [x1, y2]], '#fde68a') + rcPg([[x1, y1], [x2, y1], [cx, y1 - L]]) + rcPg([[x2, y1], [x2, y2], [x2 + L, cy]]) + rcPg([[x1, y2], [x2, y2], [cx, y2 + L]]) + rcPg([[x1, y1], [x1, y2], [x1 - L, cy]]);
  g += rcDash(cx, y1 - L, cx, y1) + rcTx(cx + 6, y1 - L / 2 + 4, '斜高 ' + h, 'font-size="12" fill="#b91c1c"') + rcTx(cx, y2 - 6, a, 'text-anchor="middle" font-size="13"') + rcTx(8, 272, '（單位：公分）', 'font-size="11"');
  return rcSvg(280, 280, g);
};
const rcNetPrismSvg = (a, b, c, h) => {
  const k = Math.min(16, 290 / (a + b + c)), H = 2 * a * k + h * k + 46, x0 = (320 - (a + b + c) * k) / 2, yR = a * k + 14, xb = x0 + a * k;
  let g = '', x = x0;
  [a, b, c].forEach(w => { g += `<rect x="${rc1(x)}" y="${rc1(yR)}" width="${rc1(w * k)}" height="${rc1(h * k)}" fill="#fde68a" stroke="#111" stroke-width="2"/>` + rcTx(x + w * k / 2, yR + 16, w, 'text-anchor="middle" font-size="13"'); x += w * k; });
  g += rcPg([[xb, yR], [xb + b * k, yR], [xb, yR - a * k]]) + rcPg([[xb, yR + h * k], [xb + b * k, yR + h * k], [xb + b * k, yR + h * k + a * k]]);
  g += rcTx(xb - 5, yR - a * k / 2 + 4, a, 'text-anchor="end" font-size="13"') + rcTx(x0 + a * k / 2, yR + h * k / 2 + 4, 'h=' + h, 'text-anchor="middle" font-size="12" fill="#b91c1c"') + rcTx(8, H - 8, '（單位：公分）', 'font-size="11"');
  return rcSvg(320, Math.round(H), g);
};
const rcNetConeSvg = (r, l, ang, showAng) => {
  const ks = 90 / l, R = r * ks, cy = 115, th = ang * Math.PI / 180, c1 = 14 + R, sx = 14 + 2 * R + 22 + (ang > 180 ? -90 * Math.cos(th / 2) : 0);
  const p1 = [sx + 90 * Math.cos(-th / 2), cy + 90 * Math.sin(-th / 2)], p2 = [sx + 90 * Math.cos(th / 2), cy + 90 * Math.sin(th / 2)];
  let g = `<circle cx="${rc1(c1)}" cy="${cy}" r="${rc1(R)}" fill="#fde68a" stroke="#111" stroke-width="2"/>` + rcLn(c1, cy, c1 + R, cy) + rcTx(c1 + R / 2, cy - 6, 'r=' + r, 'text-anchor="middle" font-size="12" fill="#b91c1c"');
  g += `<path d="M${rc1(sx)},${cy} L${rc1(p1[0])},${rc1(p1[1])} A90,90 0 ${ang > 180 ? 1 : 0} 1 ${rc1(p2[0])},${rc1(p2[1])} Z" fill="#eef4ff" stroke="#111" stroke-width="2"/>`;
  g += rcTx((sx + p1[0]) / 2 + 4, (cy + p1[1]) / 2 - 4, '母線 ' + l, 'font-size="12" fill="#b91c1c"') + (showAng ? rcTx(sx + 22, cy + 5, '?', 'font-size="18" font-weight="bold" fill="#b91c1c"') : '') + rcTx(8, 222, '（單位：公分）', 'font-size="11"');
  return rcSvg(Math.round(sx + 104), 230, g);
};
const rcSymAxis = (x, y1, y2) => rcDash(x, y1, x, y2) + rcTx(x + 6, y1 + 10, 'L', 'font-size="14" font-weight="bold" fill="#dc2626"');
const RC_CN = { 3: '三', 4: '四', 5: '五', 6: '六', 7: '七', 8: '八' };
Object.assign(RC_GEN, {
  BOX_DATA: ['stats', 3, (r) => {
    const n = rcOne(r, [7, 8, 9, 11, 12]); let x = null, Q = null;
    for (let t = 0; t < 40 && !x; t++) { const a = []; let v = rcPick(r, 3, 25); for (let i = 0; i < n; i++) { a.push(v); v += rcPick(r, 1, 7); } const q = rcQuart(a); if ([q.q1, q.q2, q.q3].every(Number.isInteger)) { x = a; Q = q; } }
    if (!x) return null;
    const { q1, q2, q3 } = Q, mn = x[0], mx = x[n - 1], h = n >> 1, sh = x.slice(); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [sh[i], sh[j]] = [sh[j], sh[i]]; }
    const head = `有 ${n} 筆資料（已隨機排列）：${sh.join('、')}。`, how = '【先由小到大排好，再切成上下兩半】中位數是 Q₂；下半部的中位數是 Q₁，上半部的中位數是 Q₃（資料個數是奇數時，中位數不算進上下兩半）。四分位距 = Q₃ − Q₁。';
    const ex = `排序後：${x.join('、')}。中位數 Q₂ = ${q2}；下半部 ${x.slice(0, h).join('、')} 的中位數 Q₁ = ${q1}；上半部 ${x.slice(n - h).join('、')} 的中位數 Q₃ = ${q3}。`;
    const t = rcOne(r, ['iqr', 'iqr', 'q1', 'q3', 'q2']);
    if (t === 'iqr') return [head + '則這組資料的四分位距為何？', q3 - q1, [[mx - mn, '把四分位距算成全距（最大值減最小值）'], [q3 - q2, '只算了 Q₃ 與中位數的差'], [q2 - q1, '只算了中位數與 Q₁ 的差'], [q3 + q1, '把相減做成相加']], how, ex + `四分位距 = ${q3} − ${q1} = ${q3 - q1}。`];
    if (t === 'q1') return [head + '則第一四分位數 Q₁ 為何？', q1, [[q2, '把整組資料的中位數當成 Q₁'], [mn, '把最小值當成 Q₁'], [q3, '把 Q₁ 與 Q₃ 弄反'], [x[Math.floor(n / 4)], '用「個數的四分之一」直接數位置']], how, ex];
    if (t === 'q3') return [head + '則第三四分位數 Q₃ 為何？', q3, [[q2, '把整組資料的中位數當成 Q₃'], [mx, '把最大值當成 Q₃'], [q1, '把 Q₁ 與 Q₃ 弄反'], [x[Math.ceil(3 * n / 4) - 1], '用「個數的四分之三」直接數位置']], how, ex];
    const avg = x.reduce((a, b) => a + b, 0) / n;
    return [head + '則這組資料的中位數為何？', q2, [[rcNum(avg), '把平均數當成中位數'], [q1, '取到下半部的中位數'], [q3, '取到上半部的中位數'], [rcNum((mn + mx) / 2), '把最小值與最大值的中點當成中位數']], '【中位數要先排序】個數是奇數取正中間那個；個數是偶數取中間兩個的平均。', ex];
  }],
  BOX_FIG: ['stats', 3, (r) => {
    let v = null;
    for (let t = 0; t < 30 && !v; t++) { const a = [5 * rcPick(r, 2, 8)]; for (let i = 0; i < 4; i++) a.push(a[i] + rcOne(r, [5, 10, 15, 20])); if (a[4] <= 100) v = a; }
    if (!v) return null;
    const [mn, q1, md, q3, mx] = v, unit = '分', svg = rcBoxSvg(mn, q1, md, q3, mx, unit), t = rcOne(r, ['iqr', 'range', 'med', 'pct']);
    const how = '【盒狀圖由左到右依序是】最小值、Q₁、中位數 Q₂、Q₃、最大值。盒子的左右邊是 Q₁、Q₃，盒內的粗線是中位數，兩端的線連到最小值與最大值。';
    if (t === 'iqr') return [`如圖為某次測驗成績的盒狀圖（單位：${unit}），則四分位距為多少？`, q3 - q1, [[mx - mn, '把四分位距算成全距'], [q3 - md, '只算了 Q₃ 與中位數的差'], [md - q1, '只算了中位數與 Q₁ 的差'], [q3, '直接讀盒子的右邊界']], how, `Q₁ = ${q1}、Q₃ = ${q3}，四分位距 = ${q3} − ${q1} = ${q3 - q1}。`, svg];
    if (t === 'range') return [`如圖為某次測驗成績的盒狀圖（單位：${unit}），則全距為多少？`, mx - mn, [[q3 - q1, '把全距算成四分位距'], [mx - q1, '從 Q₁ 算到最大值'], [q3 - mn, '從最小值算到 Q₃'], [mx, '直接讀最大值']], how, `全距 = 最大值 − 最小值 = ${mx} − ${mn} = ${mx - mn}。`, svg];
    if (t === 'med') return [`如圖為某次測驗成績的盒狀圖（單位：${unit}），則中位數為多少？`, md, [[q1, '把盒子的左邊界當成中位數'], [q3, '把盒子的右邊界當成中位數'], [rcNum((q1 + q3) / 2), '把盒子的正中央當成中位數（中位數不一定在盒子中間）'], [rcNum((mn + mx) / 2), '把全距的中點當成中位數']], how, `盒內的粗線就是中位數，讀出來是 ${md}。`, svg];
    const N = rcOne(r, [20, 40, 60, 80, 100]);
    return [`如圖為某班 ${N} 位同學的成績盒狀圖（單位：${unit}），成績落在 Q₁ 到 Q₃ 之間（盒子的部分）的同學約有幾位？`, N / 2, [[N / 4, '只算了一個四分位區間（25%）'], [N * 3 / 4, '算成 75%'], [N, '以為盒子涵蓋全部的人']], '【四分位數把資料分成四等份】Q₁ 以下約 25%、Q₁ 到 Q₂ 約 25%、Q₂ 到 Q₃ 約 25%、Q₃ 以上約 25%。', `Q₁ 到 Q₃ 包含中間兩份，約占 50%，${N} × 50% = ${N / 2} 位。`, svg];
  }],
  SYM_SHAPE: ['geometry', 2, (r) => {
    const cx = 100, cy = 90, reg = n => Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n + (n % 2 ? 0 : Math.PI / n); return [cx + 70 * Math.sin(a), cy - 70 * Math.cos(a)]; });
    const n = rcPick(r, 3, 8), regular = r() < .55;
    let name, k, pts, wr, ex;
    if (regular) { name = '正' + (n === 3 ? '三角形' : n === 4 ? '方形' : RC_CN[n] + '邊形'); k = n; pts = reg(n); wr = [[n % 2 ? 1 : n / 2, '只算了過頂點（或只算過邊中點）的那一類'], [2 * n, '把每個頂點與每條邊各算一次'], [n + 1, '多數了一條'], [n - 1, '少數了一條']]; ex = `正 n 邊形有 n 條對稱軸，所以${name}有 ${n} 條。`; }
    else {
      const o = rcOne(r, [0, 1, 2, 3]);
      if (o === 0) { name = '等腰三角形（三邊不等長）'; k = 1; pts = [[100, 20], [60, 140], [140, 140]]; wr = [[3, '把等腰三角形當成正三角形'], [2, '以為兩條腰各有一條'], [0, '以為沒有對稱軸']]; ex = '等腰三角形只有一條對稱軸：頂角的角平分線，也是底邊的中垂線。'; }
      else if (o === 1) { name = '菱形（四個角不是直角）'; k = 2; pts = [[100, 25], [150, 90], [100, 155], [50, 90]]; wr = [[4, '把菱形當成正方形'], [1, '只算了一條'], [3, '多算了一條']]; ex = '菱形的兩條對角線就是對稱軸，共 2 條（過邊中點的線不是對稱軸）。'; }
      else if (o === 2) { name = '箏形'; k = 1; pts = [[100, 20], [145, 70], [100, 160], [55, 70]]; wr = [[2, '把箏形當成菱形'], [4, '把箏形當成正方形'], [0, '以為沒有對稱軸']]; ex = '箏形只有一條對稱軸：連接兩個「相等鄰邊的交點」的那條對角線。'; }
      else { name = '等腰梯形'; k = 1; pts = [[75, 40], [125, 40], [160, 140], [40, 140]]; wr = [[2, '以為兩底的中垂線與一條對角線都是對稱軸'], [0, '以為梯形沒有對稱軸'], [4, '把等腰梯形當成正方形']]; ex = '等腰梯形只有一條對稱軸：通過上下兩底中點的那條直線。'; }
    }
    return [`如圖是一個${name}，它共有幾條對稱軸？`, k, wr, '【把圖形對折，兩邊能完全重疊的折線就是對稱軸】逐一檢查：過頂點的、過邊中點的各有幾條。', ex, rcSvg(200, 180, rcPg(pts))];
  }],
  SYM_PROP: ['geometry', 2, (r) => {
    const t = rcOne(r, ['pt', 'pt2', 'tri', 'tri2', 'iso1', 'iso2', 'iso3']);
    if (t === 'pt' || t === 'pt2') {
      const d = rcPick(r, 2, 9), s = 14, ax = 150, ay = 70, g = rcSymAxis(ax, 12, 128) + rcLn(ax - d * s, ay, ax + d * s, ay, 'stroke="#6b7280" stroke-width="1.5" stroke-dasharray="3 3"') + rcRt(ax, ay, -1, -1) + `<circle cx="${ax - d * s}" cy="${ay}" r="4" fill="#111"/><circle cx="${ax + d * s}" cy="${ay}" r="4" fill="#111"/><circle cx="${ax}" cy="${ay}" r="3" fill="#dc2626"/>` + rcTx(ax - d * s - 4, ay - 10, 'A', 'text-anchor="end" font-weight="bold"') + rcTx(ax + d * s + 4, ay - 10, 'A′', 'font-weight="bold"') + rcTx(ax + 6, ay + 18, 'M', 'font-size="12"');
      const svg = rcSvg(300, 140, g), ex = '對稱點的連線會被對稱軸垂直平分，所以 AM = A′M，AA′ = 2 × AM。';
      if (t === 'pt') return [`如圖，點 A′ 是點 A 對直線 L 的對稱點，AA′ 與 L 相交於 M。若 A 到直線 L 的距離（AM）為 ${d} 公分，則 AA′ 長幾公分？`, 2 * d, [[d, '把 AM 當成整條 AA′'], [4 * d, '多乘了一次 2']], '【對稱點的連線被對稱軸垂直平分】M 是 AA′ 的中點。', ex + ` AA′ = 2 × ${d} = ${2 * d}。`, svg];
      return [`如圖，點 A′ 是點 A 對直線 L 的對稱點，AA′ 與 L 相交於 M。若 AA′ = ${2 * d} 公分，則 A 到直線 L 的距離是多少公分？`, d, [[2 * d, '沒有除以 2'], [4 * d, '把除以 2 做成乘以 2']], '【對稱點的連線被對稱軸垂直平分】M 是 AA′ 的中點。', ex + ` AM = ${2 * d} ÷ 2 = ${d}。`, svg];
    }
    if (t === 'tri' || t === 'tri2') {
      const s = rcPick(r, 3, 12), th = 10 * rcPick(r, 3, 8), A = [70, 28], B = [38, 128], C = [116, 112], m = P => [300 - P[0], P[1]];
      const g = rcSymAxis(150, 8, 150) + rcPg([A, B, C]) + rcPg([m(A), m(B), m(C)], '#fef3c7') + rcTx(A[0], A[1] - 6, 'A', 'text-anchor="middle" font-weight="bold"') + rcTx(B[0] - 4, B[1] + 16, 'B', 'text-anchor="middle" font-weight="bold"') + rcTx(C[0] + 4, C[1] + 16, 'C', 'text-anchor="middle" font-weight="bold"') + rcTx(300 - A[0], A[1] - 6, 'A′', 'text-anchor="middle" font-weight="bold"') + rcTx(300 - B[0] + 4, B[1] + 16, 'B′', 'text-anchor="middle" font-weight="bold"') + rcTx(300 - C[0] - 4, C[1] + 16, 'C′', 'text-anchor="middle" font-weight="bold"');
      const svg = rcSvg(300, 160, g);
      if (t === 'tri') return [`如圖，△A′B′C′ 與 △ABC 對稱於直線 L。若 AB = ${s} 公分，則 A′B′ 的長度是多少公分？`, s, [[2 * s, '以為對稱後長度變兩倍'], [s + 2, '以為對稱後長度會改變']], '【線對稱的圖形：對稱線段等長、對稱角相等】翻折不改變形狀與大小。', `對稱線段等長，所以 A′B′ = AB = ${s} 公分。`, svg];
      return [`如圖，△A′B′C′ 與 △ABC 對稱於直線 L。若 ∠B = ${th}°，則 ∠B′ 是幾度？`, th + '°', [[(180 - th) + '°', '把對稱角當成補角'], [(90 - th) + '°', '把對稱角當成餘角'], [(2 * th) + '°', '以為對稱後角度變兩倍'], [(th / 2) + '°', '以為對稱後角度減半']], '【線對稱的圖形：對稱線段等長、對稱角相等】', `對稱角相等，所以 ∠B′ = ∠B = ${th}°。`, svg];
    }
    const th = 4 * rcPick(r, 8, 26), m = rcPick(r, 3, 9);   // 頂角 32°～104°（偶數）
    const g = rcPg([[150, 20], [60, 150], [240, 150]]) + rcDash(150, 20, 150, 150) + rcRt(150, 150, 1, -1) + rcTx(150, 14, 'A', 'text-anchor="middle" font-weight="bold"') + rcTx(52, 160, 'B', 'text-anchor="middle" font-weight="bold"') + rcTx(248, 160, 'C', 'text-anchor="middle" font-weight="bold"') + rcTx(150, 168, 'D', 'text-anchor="middle" font-weight="bold"');
    const svg = rcSvg(300, 176, g), head = '如圖，△ABC 中 AB = AC，AD 是它的對稱軸，D 在 BC 上。';
    if (t === 'iso1') return [head + `若頂角 ∠BAC = ${th}°，則 ∠BAD 是幾度？`, (th / 2) + '°', [[th + '°', '把整個頂角當成 ∠BAD'], [(90 - th / 2) + '°', '算成了底角的餘角'], [((180 - th) / 2) + '°', '把底角當成 ∠BAD']], '【等腰三角形的對稱軸平分頂角】', `對稱軸 AD 平分頂角，∠BAD = ${th}° ÷ 2 = ${th / 2}°。`, svg];
    if (t === 'iso2') return [head + `若 BC = ${2 * m} 公分，則 BD 是多少公分？`, m, [[2 * m, '把 BD 當成整條 BC'], [m * 2 + 2, ''], [m + 1, '']], '【對稱軸垂直平分底邊】D 是 BC 的中點。', `D 是 BC 的中點，BD = ${2 * m} ÷ 2 = ${m} 公分。`, svg];
    return [head + `若頂角 ∠BAC = ${th}°，則底角 ∠B 是幾度？`, ((180 - th) / 2) + '°', [[(180 - th) + '°', '忘了再除以 2'], [th + '°', '把頂角當成底角'], ['90°', '把對稱軸與底邊的夾角當成底角'], [(90 + th / 2) + '°', '']], '【等腰三角形兩底角相等】三角形內角和 180°，兩個底角平分剩下的度數。', `兩底角相等，∠B = (180° − ${th}°) ÷ 2 = ${(180 - th) / 2}°。`, svg];
  }],
  NET_PYR: ['geometry', 3, (r) => {
    if (r() < .4) {
      const [half, H, sl] = rcOne(r, [[3, 4, 5], [4, 3, 5], [5, 12, 13], [6, 8, 10], [8, 6, 10], [12, 5, 13]]), a = 2 * half;
      return [`正四角錐的底面是邊長 ${a} 公分的正方形，它的高（頂點到底面的距離）為 ${H} 公分，則表面積是多少平方公分？`, a * a + 2 * a * sl, [[a * a + 2 * a * H, '把高當成斜高（側面三角形的高）'], [2 * a * sl, '漏了底面'], [a * a + 4 * a * sl, '側面三角形的面積沒有除以 2']], '【先求斜高】斜高、高、底邊的一半構成直角三角形，用畢氏定理；表面積 = 底面積 + 4 個三角形。', `斜高 = √(${H}² + ${half}²) = ${sl}。表面積 = ${a}² + 4 × (½ × ${a} × ${sl}) = ${a * a} + ${2 * a * sl} = ${a * a + 2 * a * sl}。`];
    }
    const a = rcOne(r, [4, 5, 6, 8, 10]), h = rcPick(r, Math.floor(a / 2) + 2, 12), ask = rcOne(r, ['all', 'all', 'side']), svg = rcNetPyrSvg(a, h);
    if (ask === 'all') return [`如圖是一個正四角錐的展開圖，底面是邊長 ${a} 公分的正方形，每個側面三角形的高（斜高）為 ${h} 公分，則這個正四角錐的表面積是多少平方公分？`, a * a + 2 * a * h, [[2 * a * h, '漏了底面'], [a * a + 4 * a * h, '側面三角形的面積沒有除以 2'], [a * a + a * h, '只算了一個側面'], [4 * a * h, '漏了底面，而且三角形面積沒有除以 2']], '【表面積 = 展開圖所有面的面積加起來】1 個正方形 + 4 個全等三角形。', `底面 ${a}² = ${a * a}；每個側面 ½ × ${a} × ${h} = ${a * h / 2}，4 個共 ${2 * a * h}。表面積 = ${a * a} + ${2 * a * h} = ${a * a + 2 * a * h}。`, svg];
    return [`如圖是一個正四角錐的展開圖，底面是邊長 ${a} 公分的正方形，每個側面三角形的高（斜高）為 ${h} 公分，則這個正四角錐的「側面積」是多少平方公分？`, 2 * a * h, [[a * a + 2 * a * h, '把底面也算進去（那是表面積）'], [4 * a * h, '三角形面積沒有除以 2'], [a * h, '只算了一個側面'], [a * a, '只算了底面']], '【側面積只算側面】4 個全等三角形，三角形面積 = 底 × 高 ÷ 2。', `每個側面 ½ × ${a} × ${h} = ${a * h / 2}，4 個共 ${2 * a * h} 平方公分。`, svg];
  }],
  NET_CONE: ['geometry', 3, (r) => {
    const [p, q] = rcOne(r, [[1, 2], [1, 3], [1, 4], [1, 5], [2, 3], [2, 5], [3, 4], [3, 5], [4, 5]]), k = p === 1 ? rcPick(r, 2, 3) : rcPick(r, 1, 2), rad = p * k, l = q * k, ang = 360 * p / q;
    if (r() < .5) return [`如圖是一個直圓錐的展開圖，底圓半徑 ${rad} 公分，母線（斜邊）長 ${l} 公分，則這個圓錐的表面積是多少平方公分？`, `${rad * (rad + l)}π`, [[`${rad * l}π`, '只算了側面（扇形）面積，漏了底面'], [`${rad * rad + 2 * rad * l}π`, '把側面積算成 2πrl（那是圓柱的算法）'], [`${l * (rad + l)}π`, '把半徑與母線弄混'], [`${rad * rad}π`, '只算了底面']], '【表面積 = 底圓面積 + 側面（扇形）面積】側面積 = π × 底半徑 × 母線。', `底面 π × ${rad}² = ${rad * rad}π；側面 π × ${rad} × ${l} = ${rad * l}π；表面積 = ${rad * rad}π + ${rad * l}π = ${rad * (rad + l)}π。`, rcNetConeSvg(rad, l, ang, false)];
    return [`如圖是一個直圓錐的展開圖，底圓半徑 ${rad} 公分，母線長 ${l} 公分，則側面展開的扇形圓心角是幾度？`, ang + '°', [[(180 * p / q) + '°', '把整圈當成 180° 來算'], [(360 * (q - p) / q) + '°', '用「母線減半徑」算比例'], [(360 - ang) + '°', '算成缺口的角度'], [(2 * ang < 360 ? 2 * ang : ang / 2) + '°', '多乘了 2（或少乘了 2）']], '【扇形的弧長 = 底圓的周長】2π × 母線 × (圓心角 ÷ 360) = 2π × 底半徑，所以 圓心角 = 360° × 半徑 ÷ 母線。', `圓心角 = 360° × ${rad} ÷ ${l} = ${ang}°。`, rcNetConeSvg(rad, l, ang, true)];
  }],
  NET_PRISM: ['geometry', 3, (r) => {
    if (r() < .3) {
      const n = rcPick(r, 3, 8), pyr = r() < .5, nm = RC_CN[n];
      if (!pyr) return [`直${nm}角柱的展開圖（兩個底面加上所有側面）共有幾個面？`, n + 2, [[n + 1, '只算了一個底面'], [2 * n, '以為每個側面都有上下兩個'], [n, '漏了兩個底面'], [n + 3, '多算了一個面']], '【直 n 角柱有兩個 n 邊形底面，和 n 個長方形側面】', `2 個底面 + ${n} 個側面 = ${n + 2} 個面。`];
      return [`正${nm}角錐的展開圖共有幾個面？`, n + 1, [[n, '漏了底面'], [n + 2, '多算了一個底面'], [2 * n, '以為每個側面都有兩個'], [n + 3, '']], '【正 n 角錐有 1 個 n 邊形底面，和 n 個三角形側面】', `1 個底面 + ${n} 個側面 = ${n + 1} 個面。`];
    }
    const [a, b, c] = rcOne(r, [[3, 4, 5], [5, 12, 13], [6, 8, 10]]), h = rcPick(r, 4, 10), P = a + b + c, ans = a * b + P * h;
    return [`如圖是一個直角柱的展開圖，底面是兩股長為 ${a}、${b} 公分，斜邊 ${c} 公分的直角三角形，柱高 ${h} 公分，則這個直角柱的表面積是多少平方公分？`, ans, [[P * h, '只算了側面積，漏了兩個底面'], [a * b / 2 + P * h, '只算了一個底面'], [2 * a * b + P * h, '底面三角形的面積沒有除以 2'], [a * b * h / 2, '把體積當成表面積']], '【表面積 = 2 × 底面積 + 側面積】側面展開成長方形，面積 = 底面周長 × 柱高。', `底面積 = ½ × ${a} × ${b} = ${a * b / 2}；側面積 = (${a} + ${b} + ${c}) × ${h} = ${P * h}；表面積 = 2 × ${a * b / 2} + ${P * h} = ${ans}。`, rcNetPrismSvg(a, b, c, h)];
  }]
});
/* ===== 第 3 層（銜接）考點：108 課綱 N-7-2、N-7-8、N-8-1、N-8-5、A-8-3、A-8-7、F-9-2、S-9-3、S-9-5、S-9-7、D-9-2 ===== */
const rcMn = v => String(v).replace('-', '−');
const rcPiS = (p, q) => { const g = rcGcd(p, q); p /= g; q /= g; return q === 1 ? `${p}π` : `$\\frac{${p}}{${q}}\\pi$`; };
const rcTerm = (c, v, first) => c === 0 ? '' : (c < 0 ? '-' : (first ? '' : '+')) + (Math.abs(c) === 1 && v ? '' : Math.abs(c)) + v;
const rcP2 = (a, b, c) => rcTerm(a, 'x^{2}', true) + rcTerm(b, 'x') + rcTerm(c, '');
const rcP1 = (a, b) => rcTerm(a, 'x', true) + rcTerm(b, '');
const rcSimSvg = (x, y) => {
  const A = [150, 20], B = [40, 150], C = [260, 150], t = x / (x + y), D = [A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])], E = [A[0] + t * (C[0] - A[0]), A[1] + t * (C[1] - A[1])];
  return rcSvg(300, 176, rcPg([A, B, C]) + rcLn(D[0], D[1], E[0], E[1], 'stroke="#dc2626" stroke-width="2.5"') + [['A', A, 0, -6], ['B', B, -10, 16], ['C', C, 10, 16], ['D', D, -12, 4], ['E', E, 12, 4]].map(([n, P, dx, dy]) => rcTx(P[0] + dx, P[1] + dy, n, 'text-anchor="middle" font-weight="bold"')).join(''));
};
const rcChordSvg = (r, d) => {
  const R = 70, cx = 110, cy = 80, dp = d / r * R, hp = Math.sqrt(R * R - dp * dp), yy = cy + dp;
  return rcSvg(220, 172, `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#eef4ff" stroke="#111" stroke-width="2"/>` + rcLn(cx - hp, yy, cx + hp, yy) + rcLn(cx, cy, cx, yy, 'stroke="#dc2626" stroke-width="2" stroke-dasharray="5 4"') + rcRt(cx, yy, 1, -1) + `<circle cx="${cx}" cy="${cy}" r="3" fill="#111"/>` + rcTx(cx - 14, cy - 4, 'O', 'font-weight="bold"') + rcTx(cx - hp - 6, yy + 4, 'A', 'text-anchor="end" font-weight="bold"') + rcTx(cx + hp + 6, yy + 4, 'B', 'font-weight="bold"') + rcTx(cx + 6, yy + 16, 'M', 'font-size="12"'));
};
const rcSecSvg = (r, ang) => {
  const R = 80, cx = 100, cy = 100, th = ang * Math.PI / 180, p2 = [cx + R * Math.cos(th), cy - R * Math.sin(th)];
  return rcSvg(200, 200, `<path d="M${cx},${cy} L${cx + R},${cy} A${R},${R} 0 ${ang > 180 ? 1 : 0} 0 ${rc1(p2[0])},${rc1(p2[1])} Z" fill="#fde68a" stroke="#111" stroke-width="2"/>` + rcTx(cx + R / 2, cy + 16, 'r = ' + r, 'text-anchor="middle" font-size="12" fill="#b91c1c"') + rcTx(cx + 24, cy - 8, ang + '°', 'font-size="12"'));
};
Object.assign(RC_GEN, {
  SQ_SMALLEST: ['number', 3, (r) => {
    const m = rcOne(r, [2, 3, 5, 6, 7, 10, 11, 14, 15]), s = rcPick(r, 2, 6), n = m * s * s;
    return [`${n} 乘以一個最小的正整數 k，使乘積是某個整數的平方，則 k = ？`, m, [[m * s, '把平方因子也一起乘進去'], [n, '以為要乘上自己'], [s, '把平方根的部分當成答案'], [m * m, '']], '【質因數分解，看哪些質因數的次方是奇數】把每個質因數都補成偶數次方，補上的那些乘起來就是最小的 k。', `${n} = ${m} × ${s}²，其中 ${m} 的每個質因數都只有 1 次方，所以只要再乘 ${m}，就變成 (${m} × ${s})²。k = ${m}。`];
  }],
  SCI_MUL: ['number', 3, (r) => {
    const a = rcPick(r, 2, 9), b = rcPick(r, 2, 9), p = rcPick(r, 2, 6) * (r() < .5 ? 1 : -1), q = rcPick(r, 2, 6) * (r() < .5 ? 1 : -1), pr = a * b; if (pr < 10) return null;
    const c = pr / 10, k = p + q + 1, S = (m, e) => `$${rcNum(m)}\\times 10^{${e}}$`;
    return [`計算 $(${a}\\times 10^{${p}})\\times(${b}\\times 10^{${q}})$ 的值，並用科學記號表示，結果為何？`, S(c, k), [[S(pr, p + q), '乘出來的首項不在 1 到 10 之間，不是標準的科學記號'], [S(c, p + q), '化成標準形式時，忘了把指數加 1'], [S(c, p * q + 1), '把指數相乘，而不是相加'], [S(c, p + q - 1), '調整指數的方向弄反']], '【先乘係數、再乘 10 的次方】10 的次方相乘是指數相加；最後要把係數化成 1 到 10 之間。', `係數 ${a} × ${b} = ${pr}，10 的次方 ${p} + ${q} = ${p + q}，所以是 ${pr} × 10^${p + q} = ${rcNum(c)} × 10^${k}。`];
  }],
  FRAC_MIX: ['number', 3, (r) => {
    const fr = () => { const q = rcOne(r, [2, 3, 4, 5, 6]); return [rcPick(r, 1, q - 1), q]; };
    const A = fr(), B = fr(), C = fr(), add = ([p1, q1], [p2, q2]) => [p1 * q2 + p2 * q1, q1 * q2], mul = ([p1, q1], [p2, q2]) => [p1 * p2, q1 * q2], inv = ([p, q]) => [q, p], neg = ([p, q]) => [-p, q], T = ([p, q]) => rcFrT(p, q), M = ([p, q]) => rcFrM(p, q);
    if (r() < .5) return [`計算 $${M(A)}-${M(B)}\\times${M(C)}$ 的值為何？`, T(add(A, neg(mul(B, C)))), [[T(mul(add(A, neg(B)), C)), '沒有先算乘法，從左邊直接算到右邊'], [T(add(A, mul(B, C))), '把減號變成加號'], [T(mul(B, C)), '漏掉第一項']], '【先乘除，後加減】先把乘法算出來，再做減法；分數相減要先通分。', `先算 ${T(B)} × ${T(C)} = ${T(mul(B, C))}，再算 ${T(A)} − ${T(mul(B, C))} = ${T(add(A, neg(mul(B, C))))}。`];
    return [`計算 $${M(A)}+${M(B)}\\div${M(C)}$ 的值為何？`, T(add(A, mul(B, inv(C)))), [[T(mul(add(A, B), inv(C))), '沒有先算除法，從左邊直接算到右邊'], [T(add(A, mul(B, C))), '把除號當成乘號'], [T(add(A, mul(inv(B), C))), '把被除數與除數弄反']], '【先乘除，後加減】除以分數，等於乘以它的倒數。', `先算 ${T(B)} ÷ ${T(C)} = ${T(mul(B, inv(C)))}，再算 ${T(A)} + ${T(mul(B, inv(C)))} = ${T(add(A, mul(B, inv(C))))}。`];
  }],
  AP_SUM: ['number', 3, (r) => {
    const a = rcNz(r, -6, 12), d = rcNz(r, -4, 6), n = rcPick(r, 8, 20), an = a + (n - 1) * d, S = n * (a + an) / 2;
    return [`等差數列 ${[a, a + d, a + 2 * d].map(rcMn).join('、')}、…，共 ${n} 項，則這 ${n} 項的總和是多少？`, S, [[n * (a + an), '忘了除以 2'], [(n - 1) * (2 * a + (n - 2) * d) / 2, '項數少算了一項'], [n * an / 2, '漏掉首項，用 n × 末項 ÷ 2'], [S + d, '']], '【等差級數求和】先求末項（首項 + (項數 − 1) × 公差），再用（首項 + 末項）× 項數 ÷ 2。', `公差 ${d}，末項 = ${a} + ${n - 1} × ${d} = ${an}。總和 = (${a} + ${an}) × ${n} ÷ 2 = ${S}。`];
  }],
  SQRT_SQ: ['number', 3, (r) => {
    const p = rcPick(r, 1, 5), m = rcOne(r, [2, 3, 5, 6, 7]), sg = r() < .5 ? 1 : -1, rest = p * p + m, co = 2 * p * sg, F = (a, b) => `$${a}${b >= 0 ? '+' : '-'}${Math.abs(b)}\\sqrt{${m}}$`;
    return [`計算 $(${p}${sg > 0 ? '+' : '-'}\\sqrt{${m}})^{2}$ 的值為何？`, F(rest, co), [[`$${rest}$`, '漏了中間的乘積項'], [F(rest, co / 2), '中間項漏乘 2'], [F(p * p + m * m, co), '把 (√' + m + ')² 當成 ' + m * m], [F(rest, -co), '中間項的正負號弄反']], '【完全平方公式】(a ± b)² = a² ± 2ab + b²，其中 (√m)² = m。', `(${p}${sg > 0 ? '+' : '−'}√${m})² = ${p}² ${sg > 0 ? '+' : '−'} 2 × ${p} × √${m} + ${m} = ${rest} ${sg > 0 ? '+' : '−'} ${2 * p}√${m}。`];
  }],
  QUAD_SOL: ['algebra', 3, (r) => {
    const r1 = rcNz(r, -8, 8), r2 = rcNz(r, -8, 8); if (r1 === r2 || r1 + r2 === 0) return null;
    const b = -(r1 + r2), c = r1 * r2, eq = `$${rcP2(1, b, c)}=0$`, f = v => `(x${v > 0 ? '-' : '+'}${Math.abs(v)})`, big = Math.max(r1, r2), sm = Math.min(r1, r2), ex = `因式分解：${f(r1)}${f(r2)} = 0，所以 x = ${r1} 或 x = ${r2}。`;
    const how = '【因式分解法】找兩個數，相乘等於常數項、相加等於 x 的係數；每個因式等於 0 就是一個解。';
    const t = rcOne(r, ['big', 'sm', 'set']);
    if (t === 'big') return [`一元二次方程式 ${eq} 的較大解為何？`, big, [[sm, '取到較小的解'], [-big, '解的正負號弄反'], [-sm, '取到較小解，且正負號弄反'], [Math.abs(c), '']], how, ex];
    if (t === 'sm') return [`一元二次方程式 ${eq} 的較小解為何？`, sm, [[big, '取到較大的解'], [-sm, '解的正負號弄反'], [-big, '取到較大解，且正負號弄反'], [Math.abs(c), '']], how, ex];
    const S = (u, v) => `x = ${rcMn(u)} 或 x = ${rcMn(v)}`;
    return [`解一元二次方程式 ${eq}，其解為何？`, S(r1, r2), [[S(-r1, -r2), '兩個解的正負號都弄反'], [S(r1, -r2), '只弄反了一個解的正負號'], [S(-r1, r2), '只弄反了一個解的正負號'], [S(b, c), '把係數當成解']], how, ex];
  }],
  QUAD_VERTEX: ['algebra', 3, (r) => {
    const t = rcOne(r, ['ext', 'axis', 'comp']), h = rcNz(r, -6, 6), k = rcNz(r, -8, 8);
    if (t === 'comp') { const hb = rcNz(r, -4, 4), b = 2 * hb, c = rcPick(r, -5, 9), mv = c - hb * hb; return [`二次函數 $y=${rcP2(1, b, c)}$ 的最小值為何？`, mv, [[c, '直接取常數項'], [c + hb * hb, '配方時，補上的平方項該減掉卻加上去'], [-hb, '把頂點的 x 坐標當成最小值'], [hb * hb - c, '']], '【配方法】x² + bx + c = (x + b/2)² + c − (b/2)²，平方項最小是 0。', `y = (x ${hb > 0 ? '+' : '−'} ${Math.abs(hb)})² ${mv >= 0 ? '+' : '−'} ${Math.abs(mv)}，平方最小是 0，所以最小值是 ${mv}。`]; }
    const a = rcOne(r, [1, 2, -1, -2]), f = `$y=${a === 1 ? '' : a === -1 ? '-' : a}(x${h > 0 ? '-' : '+'}${Math.abs(h)})^{2}${k >= 0 ? '+' : '-'}${Math.abs(k)}$`;
    if (t === 'axis') return [`二次函數 ${f} 的圖形，對稱軸為哪一條直線？`, `x = ${rcMn(h)}`, [[`x = ${rcMn(-h)}`, '括號裡的符號要反過來看'], [`x = ${rcMn(k)}`, '把頂點的 y 坐標當成對稱軸'], [`y = ${rcMn(k)}`, '把對稱軸寫成水平線']], '【頂點式 y = a(x − h)² + k】頂點是 (h, k)，對稱軸是 x = h。', `括號裡是 x ${h > 0 ? '−' : '+'} ${Math.abs(h)}，所以 h = ${h}，對稱軸是 x = ${h}。`];
    return [`二次函數 ${f} 有${a > 0 ? '最小' : '最大'}值，這個值為何？`, k, [[h, '把頂點的 x 坐標當成極值'], [-k, '正負號弄反'], [a * k, '多乘了 a'], [-h, '']], '【頂點式 y = a(x − h)² + k】a > 0 時開口向上，頂點是最低點；a < 0 時開口向下，頂點是最高點。', `a ${a > 0 ? '> 0，開口向上，有最小值' : '< 0，開口向下，有最大值'}，就是頂點的 y 坐標 k = ${k}。`];
  }],
  POLY_DIV: ['algebra', 3, (r) => {
    const d = rcOne(r, [1, 2, 3]), p = rcOne(r, [1, 2, 3]), e = rcNz(r, -5, 5), q = rcNz(r, -5, 5), A = d * p, B = d * q + e * p, C = e * q, Q = rcP1(p, q), W = v => `$${v}$`;
    if (d === p && e === q) return null;
    return [`計算 $(${rcP2(A, B, C)})\\div(${rcP1(d, e)})$，商式為何？`, W(Q), [[W(rcP1(p, -q)), '常數項的正負號弄反'], [W(rcP1(d, e)), '把除式當成商式'], [W(rcP1(A, q)), '商式的首項直接取被除式的首項'], [W(rcP1(p, q + (q > 0 ? 1 : -1))), '常數項算錯']], '【多項式的除法】先用最高次項相除求商的首項，乘回去、相減，再繼續除；也可以反過來檢查：商 × 除式 = 被除式。', `(${rcP1(d, e)})(${Q}) = ${rcP2(A, B, C)}，所以商式是 ${Q}。`];
  }],
  FRAC_EQ: ['algebra', 3, (r) => {
    const x0 = rcNz(r, -6, 8), a = rcPick(r, 2, 6), c = rcPick(r, 2, 6); if (a === c) return null;
    const t = rcPick(r, -2, 5), u = rcPick(r, -2, 5), b = a * t - x0, d = c * u - x0, X = v => v === 0 ? 'x' : 'x' + (v > 0 ? '+' : '-') + Math.abs(v), rhs = t + u;
    return [`解方程式 $\\frac{${X(b)}}{${a}}+\\frac{${X(d)}}{${c}}=${rhs}$，x = ？`, x0, [[-x0, '解的正負號弄反'], [rcFr(rhs - c * b - a * d, a + c), '去分母時，等號右邊沒有跟著乘'], [x0 + 1, ''], [x0 - 1, '']], '【等號兩邊同乘分母的最小公倍數】把分母去掉，再用移項、合併解一元一次方程式。', `兩邊同乘 ${a * c / rcGcd(a, c)}，去分母後解得 x = ${x0}。代回去檢查：(${x0}${b >= 0 ? '+' : ''}${b}) ÷ ${a} + (${x0}${d >= 0 ? '+' : ''}${d}) ÷ ${c} = ${t} + ${u} = ${rhs}。`];
  }],
  FACTOR_CROSS: ['algebra', 3, (r) => {
    const p = rcNz(r, -7, 7), q = rcNz(r, -7, 7); if (Math.abs(p) === Math.abs(q)) return null;
    const F = (u, v, k = 1) => `$(${k === 1 ? '' : k}x${u > 0 ? '+' : '-'}${Math.abs(u)})(x${v > 0 ? '+' : '-'}${Math.abs(v)})$`;
    if (r() < .55) return [`將 $${rcP2(1, p + q, p * q)}$ 因式分解，結果為何？`, F(p, q), [[F(-p, -q), '兩個數的正負號都弄反'], [F(p, -q), '只弄反了一個數的正負號'], [F(-p, q), '只弄反了一個數的正負號']], '【十字交乘】找兩個數，相乘等於常數項、相加等於一次項係數。', `${p} × ${q} = ${p * q}，${p} + ${q} = ${p + q}，所以 = (x ${p > 0 ? '+' : '−'} ${Math.abs(p)})(x ${q > 0 ? '+' : '−'} ${Math.abs(q)})。`];
    return [`將 $${rcP2(2, 2 * q + p, p * q)}$ 因式分解，結果為何？`, F(p, q, 2), [[F(q, p, 2), '十字交乘時，兩個常數放錯位置'], [F(-p, -q, 2), '兩個數的正負號都弄反'], [`$(x${2 * p > 0 ? '+' : '-'}${Math.abs(2 * p)})(x${q > 0 ? '+' : '-'}${Math.abs(q)})$`, '把 2 配到常數項']], '【十字交乘】首項係數 2 只能拆成 2 × 1；常數項的兩個因數要試放左右，使交叉相乘相加等於一次項係數。', `(2x ${p > 0 ? '+' : '−'} ${Math.abs(p)})(x ${q > 0 ? '+' : '−'} ${Math.abs(q)}) 展開：2x² + (${2 * q} ${p > 0 ? '+' : '−'} ${Math.abs(p)})x + ${p * q}，一次項係數正好是 ${2 * q + p}。`];
  }],
  SECTOR: ['geometry', 3, (r) => {
    const R = rcPick(r, 3, 12), ang = rcOne(r, [40, 60, 72, 90, 120, 135, 150, 180, 240, 270]), arc = r() < .5, svg = rcSecSvg(R, ang);
    if (arc) return [`如圖，半徑 ${R} 公分、圓心角 ${ang}° 的扇形，弧長為多少公分？（用 π 表示）`, rcPiS(R * ang, 180), [[rcPiS(R * ang, 360), '弧長公式漏了 2（周長是 2πr）'], [rcPiS(R * R * ang, 360), '用成扇形面積的公式'], [rcPiS(2 * R, 1), '把整個圓的周長當成弧長'], [rcPiS(R * ang, 90), '多乘了 2']], '【弧長 = 圓周長 × 圓心角 ÷ 360】圓周長是 2πr。', `弧長 = 2π × ${R} × ${ang}/360 = ${rcPiS(R * ang, 180)}。`, svg];
    return [`如圖，半徑 ${R} 公分、圓心角 ${ang}° 的扇形，面積為多少平方公分？（用 π 表示）`, rcPiS(R * R * ang, 360), [[rcPiS(R * ang, 180), '用成弧長的公式'], [rcPiS(R * R, 1), '把整個圓的面積當成扇形面積'], [rcPiS(R * R * ang, 180), '多乘了 2'], [rcPiS(R * R * ang, 720), '多除了 2']], '【扇形面積 = 圓面積 × 圓心角 ÷ 360】圓面積是 πr²。', `扇形面積 = π × ${R}² × ${ang}/360 = ${rcPiS(R * R * ang, 360)}。`, svg];
  }],
  SIM_LEN: ['geometry', 3, (r) => {
    const x = rcPick(r, 1, 6), y = rcPick(r, 1, 6), k = rcPick(r, 1, 4), z = (x + y) * k, de = x * k;
    return [`如圖，△ABC 中，D 在 AB 上、E 在 AC 上，且 DE ∥ BC。若 AD = ${x}、DB = ${y}、BC = ${z}，則 DE = ？`, de, [[rcFr(z * x, y), '把比例用成 AD : DB'], [y * k, '把 DB 當成 AD 來算比例'], [z - de, '算成了 BC − DE'], [z, '']], '【平行線截比例線段】DE ∥ BC，所以 △ADE ∽ △ABC，AD : AB = DE : BC，注意 AB = AD + DB。', `AB = ${x} + ${y} = ${x + y}。${x} : ${x + y} = DE : ${z}，DE = ${z} × ${x} ÷ ${x + y} = ${de}。`, rcSimSvg(x, y)];
  }],
  CHORD_DIST: ['geometry', 3, (r) => {
    const [R, d, h] = rcOne(r, [[5, 3, 4], [5, 4, 3], [10, 6, 8], [10, 8, 6], [13, 5, 12], [13, 12, 5], [15, 9, 12], [15, 12, 9], [17, 8, 15], [17, 15, 8], [25, 7, 24], [25, 20, 15]]), svg = rcChordSvg(R, d);
    const how = '【圓心到弦的垂線會平分這條弦】圓心 O、弦的中點 M 和弦的一端 A 構成直角三角形，用畢氏定理。';
    if (r() < .5) return [`如圖，圓 O 的半徑為 ${R}，弦 AB 與圓心 O 的距離（弦心距）OM = ${d}，則弦 AB 的長度為何？`, 2 * h, [[h, '只算了弦的一半'], [2 * (R - d), '把 R − d 當成半弦長'], [R - d, ''], [2 * d, '']], how, `AM = √(${R}² − ${d}²) = ${h}，所以 AB = 2 × ${h} = ${2 * h}。`, svg];
    return [`如圖，圓 O 的半徑為 ${R}，弦 AB 的長度為 ${2 * h}，則圓心 O 到弦 AB 的距離 OM 為何？`, d, [[h, '把半弦長當成弦心距'], [R - h, ''], [R - d + 1, ''], [R, '']], how, `AM = ${2 * h} ÷ 2 = ${h}，OM = √(${R}² − ${h}²) = ${d}。`, svg];
  }],
  PROB_TREE: ['stats', 3, (r) => {
    const a = rcPick(r, 2, 5), b = rcPick(r, 2, 5), n = a + b, rep = r() < .5, same = r() < .5, T = rcFrT;
    const dn = rep ? n * n : n * (n - 1), sm = rep ? a * a + b * b : a * (a - 1) + b * (b - 1), df = 2 * a * b, ask = same ? sm : df, other = same ? df : sm;
    const alt = rep ? (same ? a * (a - 1) + b * (b - 1) : df) : (same ? a * a + b * b : df), altD = rep ? n * (n - 1) : n * n;
    return [`袋中有 ${a} 顆紅球、${b} 顆白球，球的大小形狀都相同。從袋中任取一球，${rep ? '記下顏色後放回，再任取一球' : '不放回，再任取一球'}，則兩球${same ? '顏色相同' : '顏色不同'}的機率為何？`, T(ask, dn), [[T(other, dn), '算成了相反的事件'], [T(alt, altD), rep ? '把放回當成不放回' : '把不放回當成放回，第二次的球數沒有少 1'], [T(same ? a * (rep ? a : a - 1) : a * b, dn), same ? '只算了兩球都是紅球' : '只算了「先紅後白」一種情形']], '【畫樹狀圖，列出所有情形】' + (rep ? '放回，每次都是 ' + n + ' 顆球。' : '不放回，第二次只剩 ' + (n - 1) + ' 顆球。') + '再數符合的情形。', `全部情形 ${dn} 種；${same ? '同色：紅紅 ' + (rep ? a * a : a * (a - 1)) + ' + 白白 ' + (rep ? b * b : b * (b - 1)) + ' = ' + sm : '不同色：紅白 ' + a * b + ' + 白紅 ' + a * b + ' = ' + df} 種。機率 = ${T(ask, dn)}。`];
  }]
});
const RC_CONCEPTS = Object.fromEntries(Object.entries(RC_GEN).map(([k, g]) => [k, { dom: g[0], lv: g[1] }]));
const RC_NAME = { SCI_NOTE: '科學記號', NEG_EXP: '負指數', POW_PROD: '積的乘方 (ab)ⁿ', TRI_EXT: '三角形外角', PARALLEL: '平行線截角', BAR_CHART: '長條圖判讀', HISTOGRAM: '直方圖判讀', COORD_PT: '坐標讀點', COORD_TRI: '坐標平面三角形面積', ...RC_NAME_X, INT_OPS: '整數四則', PERCENT: '折扣與百分率', RATIO: '比例式', GCD: '最大公因數', FRAC_ADD: '分數加法', EXP_LAW: '指數律', SQRT: '根號化簡', SQRT_ADD: '根號加減', LINEAR_EQ_1: '一元一次方程式', LINEAR_EQ_2: '含括號的方程式', POLY_ADD: '多項式加減', FACTOR: '平方差因式分解', EXPAND: '乘法展開', INEQ: '一元一次不等式', INEQ_NEG: '不等式（除以負數）', XY_SUM: '乘法公式應用', QUADRANT: '坐標象限', PYTH: '畢氏定理', ANGLE: '三角形內角和', AREA: '梯形面積', DIST: '兩點距離', POLY_ANGLE: '多邊形角度', REFLECT: '對稱點', SIMILAR: '相似形面積', MEDIAN: '中位數', MEDIAN6: '中位數（偶數個）', MEAN: '平均數', MODE: '眾數', PROB: '簡單機率', MEAN_ADD: '平均數變化' };
Object.assign(RC_NAME, { BOX_DATA: '四分位數與四分位距', BOX_FIG: '盒狀圖判讀', SYM_SHAPE: '圖形的對稱軸數', SYM_PROP: '線對稱的性質', NET_PYR: '正角錐展開圖與表面積', NET_CONE: '圓錐展開圖', NET_PRISM: '直角柱展開圖與表面積' });
Object.assign(RC_NAME, { SQ_SMALLEST: '平方數與質因數', SCI_MUL: '科學記號的乘法', FRAC_MIX: '分數四則混合運算', AP_SUM: '等差級數求和', SQRT_SQ: '根式的平方展開', QUAD_SOL: '一元二次方程式（因式分解）', QUAD_VERTEX: '二次函數的頂點與極值', POLY_DIV: '多項式的除法', FRAC_EQ: '含分數的一元一次方程式', FACTOR_CROSS: '十字交乘因式分解', SECTOR: '弧長與扇形面積', SIM_LEN: '平行線截比例線段', CHORD_DIST: '弦心距與弦長', PROB_TREE: '樹狀圖與古典機率' });
/* 無限出題：每次抽到這個考點，就用新的亂數種子現場產生一題（題號帶種子，作答紀錄仍可追蹤）*/
function rcFreshQ(con) {
  const g = RC_GEN[con]; if (!g) return null;
  for (let t = 0; t < 60; t++) {
    const seed = (Math.random() * 4294967296) >>> 0, r = rcRng(seed); let res = null;
    try { res = g[2](r, 0); } catch (e) { res = null; }
    if (!res) continue; const [q, c, w, life, ex, img] = res, it = rcMake(r, `RC_${con}_x${seed.toString(36)}`, g[0], con, g[1], q, c, w, life, ex);
    if (it) { it.img = img || ''; return it; }
  }
  return null;
}

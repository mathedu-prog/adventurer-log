/* 加A 引擎（試點 10 個考點）：對應會考第 16 題之後的多步驟題。原創模板，沿用「考點＋參數＋程式算答案」的做法，與減C 同格式。
   每個考點：[領域, 難度(4), (r) => [題目, 正解, 錯誤選項(含迷思說明), 提示, 詳解, 附圖] 或 null]。需先載入 engine.js。 */
const RA_NAME = {
  A_QUAD_ROOTS: '方程式的根與代數式', A_CONSEC_SQ: '連續整數平方和', A_AP_SEATS: '等差數列應用（座位）', A_PARA_TRI: '拋物線與 x 軸圍成的三角形',
  A_COORD_AREA: '坐標平面上三角形面積', A_CIRCLE_ARC: '圓內接三角形與弧度數', A_TRAP_DIAG: '梯形對角線與面積比', A_PROB_TWO: '不放回抽兩球（至少一個）',
  A_MEAN_MERGE: '兩班平均與全體平均', A_SYS_TICKETS: '聯立方程式應用（票價）'
};
const raEq = (b, c) => `x^2${b === 0 ? '' : (b < 0 ? '-' : '+') + (Math.abs(b) === 1 ? '' : Math.abs(b)) + 'x'}${c === 0 ? '' : (c < 0 ? '-' : '+') + Math.abs(c)}`;
const RA_GEN = {
  A_QUAD_ROOTS: ['algebra', 4, (r) => {
    const p = rcNz(r, -8, 8), q = rcNz(r, -8, 8); if (p === q || p + q === 0) return null;
    const S = p + q, P = p * q, v = P - S + 1;
    return [`方程式 $${raEq(-S, P)}=0$ 的兩根為 α、β，則 $(α-1)(β-1)$ 的值為何？`, v,
      [[P + S + 1, '展開後把一次項的符號弄反'], [P - S, '展開 (α−1)(β−1) 時漏掉最後的 +1'], [P + S - 1, '把 −α−β 的符號與常數都算錯'], [(p - 1) + (q - 1), '把乘積當成和']],
      '【先解出兩根，再代入】把方程式因式分解（十字交乘），求出 α、β，再算 (α−1)(β−1)。',
      `因式分解：${raEq(-S, P)} = (x${rcSg(-p)})(x${rcSg(-q)})，兩根為 ${p}、${q}。所以 (${p}−1)(${q}−1) = ${p - 1} × ${q - 1} = ${v}。`];
  }],
  A_CONSEC_SQ: ['algebra', 4, (r) => {
    const n = rcPick(r, 3, 15), N = n * n + (n + 1) * (n + 1);
    return [`兩個連續正整數的平方和為 ${N}，則其中較大的整數為何？`, n + 1,
      [[n, '解出的是較小的那一個，題目問較大的'], [n + 2, '把連續整數誤算成差 2'], [n * (n + 1), '把兩數相乘當成答案'], [N - n * n - n, '']],
      '【設較小的為 n，較大的為 n+1】列出 n² + (n+1)² = 平方和，整理成 n² + n − k = 0 再因式分解，取正整數解。',
      `設較小的整數為 n，則 n² + (n+1)² = ${N}，整理得 2n² + 2n + 1 = ${N}，即 n² + n = ${(N - 1) / 2}，(n${rcSg(n + 1)})(n${rcSg(-n)}) = 0。n 為正整數，所以 n = ${n}，較大的整數是 ${n + 1}。`];
  }],
  A_AP_SEATS: ['algebra', 4, (r) => {
    const a = rcPick(r, 10, 30), d = rcPick(r, 2, 4), m = rcPick(r, 8, 15), v = m * (2 * a + (m - 1) * d) / 2, last = a + (m - 1) * d;
    return [`某劇場第 1 排有 ${a} 個座位，之後每一排都比前一排多 ${d} 個座位，共有 ${m} 排，則這個劇場共有幾個座位？`, v,
      [[m * (2 * a + (m - 1) * d), '求和公式忘了除以 2'], [m * (2 * a + m * d) / 2, '把公差的次數算成 m，應該是 m−1'], [m * last, '把每排都當成最後一排的座位數'], [m * a + d * m, '']],
      '【等差級數：首項 + 末項，乘以項數，再除以 2】先求最後一排的座位數 a + (m−1)d。',
      `最後一排有 ${a} + ${m - 1}×${d} = ${last} 個座位。總數 = (${a} + ${last}) × ${m} ÷ 2 = ${v}。`];
  }],
  A_PARA_TRI: ['algebra', 4, (r) => {
    const d = rcOne(r, [2, 4, 6]), p = rcPick(r, -5, 3), q = p + d, a = rcOne(r, [1, 2, -1, -2]);
    const b = -a * (p + q), c = a * p * q, A = Math.abs(a), h = A * d * d / 4, v = h * d / 2;
    const ft = (co, t, first) => co === 0 ? '' : (co < 0 ? '-' : (first ? '' : '+')) + (Math.abs(co) === 1 && t ? '' : Math.abs(co)) + t;
    const eq = ft(a, 'x^2', true) + ft(b, 'x', false) + ft(c, '', false);
    return [`二次函數 $y=${eq}$ 的圖形與 x 軸交於 A、B 兩點，頂點為 C，則 △ABC 的面積為何？`, v,
      [[h * d, '三角形面積忘了乘 ½'], [h, '把頂點到 x 軸的距離（高）當成面積'], [A * d * d / 2, '高算成 d²/2，沒有注意頂點在兩根的正中間']],
      '【先求兩根得到底 AB，再用頂點的 y 坐標絕對值當高】頂點的 x 坐標是兩根的平均。',
      `令 y = 0 解得 x = ${p} 或 ${q}，所以 AB = ${d}。頂點 x = ${(p + q) / 2}，代入得 y = ${a * ((p + q) / 2 - p) * ((p + q) / 2 - q)}，高 = ${h}。面積 = ½ × ${d} × ${h} = ${v}。`];
  }],
  A_COORD_AREA: ['geometry', 4, (r) => {
    const P = []; for (let i = 0; i < 3; i++) P.push([rcPick(r, -3, 6), rcPick(r, -3, 5)]);
    const [A, B, C] = P, cr = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]), cs = Math.abs(cr); if (cs < 8) return null;
    if (new Set(P.map(p => p.join())).size < 3) return null;
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]), box = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
    const s = 28, x0 = 40 + 3 * s, y0 = 20 + 5 * s, W = 9 * s + 80, H = 8 * s + 56; let g = '';
    for (let i = -3; i <= 6; i++) g += `<line x1="${x0 + i * s}" y1="${y0 - 5 * s}" x2="${x0 + i * s}" y2="${y0 + 3 * s}" stroke="#e5e7eb"/>${rcTx(x0 + i * s, y0 + 3 * s + 14, i, 'text-anchor="middle" font-size="10"')}`;
    for (let j = -3; j <= 5; j++) g += `<line x1="${x0 - 3 * s}" y1="${y0 - j * s}" x2="${x0 + 6 * s}" y2="${y0 - j * s}" stroke="#e5e7eb"/>${j ? rcTx(x0 - 3 * s - 6, y0 - j * s + 4, j, 'text-anchor="end" font-size="10"') : ''}`;
    g += `<line x1="${x0 - 3 * s}" y1="${y0}" x2="${x0 + 6.3 * s}" y2="${y0}" stroke="#111" stroke-width="1.5"/><line x1="${x0}" y1="${y0 - 5.3 * s}" x2="${x0}" y2="${y0 + 3 * s}" stroke="#111" stroke-width="1.5"/>`;
    g += `<polygon points="${P.map(p => (x0 + p[0] * s) + ',' + (y0 - p[1] * s)).join(' ')}" fill="rgba(96,165,250,.3)" stroke="#2563eb" stroke-width="2"/>`;
    P.forEach((p, i) => { g += `<circle cx="${x0 + p[0] * s}" cy="${y0 - p[1] * s}" r="3.5" fill="#dc2626"/>` + rcTx(x0 + p[0] * s + 6, y0 - p[1] * s - 6, 'ABC'[i], 'font-weight="700" fill="#dc2626"'); });
    const alt = Math.abs(A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1]));
    return [`坐標平面上有三點 A(${A}), B(${B}), C(${C})，如圖所示，則 △ABC 的面積為何？`.replace(/\((-?\d+),(-?\d+)\)/g, '($1, $2)'), rcFr(cs, 2),
      [[String(cs), '忘了最後要乘 ½'], [String(box), '把三角形外框的長方形面積當成答案'], [rcFr(cs + 2, 2), '面積公式的差算錯一格'], [rcFr(Math.abs(cs - 2), 2), '']],
      '【把三角形外面補成長方形，再減去三個直角三角形】或用 ½ × |x₁(y₂−y₃)+x₂(y₃−y₁)+x₃(y₁−y₂)|。',
      `用外框法：外框長方形 ${Math.max(...xs) - Math.min(...xs)} × ${Math.max(...ys) - Math.min(...ys)} = ${box}，再減去角落三個直角三角形。或直接算 ½ × |${A[0]}×(${B[1]}−${C[1]}) + ${B[0]}×(${C[1]}−${A[1]}) + ${C[0]}×(${A[1]}−${B[1]})| = ½ × ${alt} = ${rcFr(cs, 2)}。`,
      rcSvg(W, H, g)];
  }],
  A_CIRCLE_ARC: ['geometry', 4, (r) => {
    const a = rcPick(r, 30, 90), b = rcPick(r, 30, 90), c = 180 - a - b; if (c < 25 || c > 100 || c === 90 || a === b) return null;
    const cx = 110, cy = 110, R = 84, pt = t => [cx + R * Math.sin(t * Math.PI / 180), cy - R * Math.cos(t * Math.PI / 180)];
    const PA = pt(0), PB = pt(2 * c), PC = pt(2 * c + 2 * a); let g = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#111" stroke-width="1.5"/><circle cx="${cx}" cy="${cy}" r="2.5" fill="#111"/>${rcTx(cx + 6, cy + 14, 'O', 'font-size="12"')}`;
    g += `<polygon points="${[PA, PB, PC].map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="rgba(96,165,250,.22)" stroke="#2563eb" stroke-width="2"/>`;
    [[PA, 'A', 0, -8], [PB, 'B', 8, 4], [PC, 'C', -14, 12]].forEach(([p, t, dx, dy]) => { g += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3" fill="#dc2626"/>` + rcTx((p[0] + dx).toFixed(1), (p[1] + dy).toFixed(1), t, 'font-weight="700" fill="#dc2626"'); });
    return [`圓 O 的內接三角形 ABC 中，∠A = ${a}°，∠B = ${b}°，則弧 AB（不含 C 點的那一段弧）的度數為何？`, (2 * c) + '°',
      [[c + '°', '求出 ∠C 就停了，圓周角要乘 2 才是它所對的弧'], [(2 * (a + b)) + '°', '算成另一側的優弧'], [(360 - a - b) + '°', '用 360° 減去圓周角，沒有換成弧度數'], [(a + b) + '°', '']],
      '【圓周角 = 它所對的弧的一半】先用三角形內角和求 ∠C，∠C 所對的弧就是弧 AB。',
      `∠C = 180° − ${a}° − ${b}° = ${c}°。∠C 是弧 AB 所對的圓周角，所以弧 AB = 2 × ${c}° = ${2 * c}°。`, rcSvg(220, 220, g)];
  }],
  A_TRAP_DIAG: ['geometry', 4, (r) => {
    const a = rcPick(r, 2, 4), b = a + rcPick(r, 1, 3), t = rcPick(r, 2, 5), S = a * a * t, v = a * t * b;
    const W = 250, H = 170, u = 14, off = 30, B = [20, 140], C = [20 + b * u, 140], A = [20 + off, 30], D = [20 + off + a * u, 30];
    const Pp = [A[0] + (C[0] - A[0]) * a / (a + b), A[1] + (C[1] - A[1]) * a / (a + b)];
    let g = `<polygon points="${[A, D, C, B].map(p => p.join(',')).join(' ')}" fill="rgba(96,165,250,.12)" stroke="#2563eb" stroke-width="2"/>`;
    g += `<line x1="${A[0]}" y1="${A[1]}" x2="${C[0]}" y2="${C[1]}" stroke="#111" stroke-width="1.4"/><line x1="${B[0]}" y1="${B[1]}" x2="${D[0]}" y2="${D[1]}" stroke="#111" stroke-width="1.4"/>`;
    [[A, 'A', -14, -4], [D, 'D', 6, -4], [C, 'C', 6, 14], [B, 'B', -14, 14], [Pp, 'P', 7, -6]].forEach(([p, tx, dx, dy]) => { g += rcTx((p[0] + dx).toFixed(1), (p[1] + dy).toFixed(1), tx, 'font-weight="700" fill="#dc2626"'); });
    return [`梯形 ABCD 中，AD ∥ BC，兩對角線 AC、BD 相交於 P。已知 AD = ${a}，BC = ${b}，且 △APD 的面積為 ${S}，則 △APB 的面積為何？`, v,
      [[t * b * b, '把面積比當成「邊長比的平方」，但這裡 △APD 與 △APB 同高，面積比等於底的比'], [S, '以為兩個三角形面積相等'], [S * b, '用了 AD : BC 的比，但忘了除以 AD'], [a * t * b + a, '']],
      '【AD ∥ BC，所以 △APD ∽ △CPB，AP : PC = AD : BC】△APD 與 △DPC 共用頂點 D、底在同一直線 AC 上，面積比就是底的比；再利用梯形對角線的性質，△APB 與 △DPC 面積相等。',
      `AD ∥ BC，△APD ∽ △CPB，所以 AP : PC = ${a} : ${b}。△APD 與 △DPC 同高，面積比 = AP : PC，所以 △DPC = ${S} × ${b}/${a} = ${v}。而 △APB 與 △DPC 面積相等（梯形對角線的性質），所以 △APB = ${v}。`, rcSvg(W, H, g)];
  }],
  A_PROB_TWO: ['stats', 4, (r) => {
    const R = rcPick(r, 2, 5), Wt = rcPick(r, 2, 6), n = R + Wt, tot = n * (n - 1) / 2, none = Wt * (Wt - 1) / 2, fav = tot - none;
    const T = (x, y) => rcFrT(x, y);
    return [`袋中有 ${R} 個紅球、${Wt} 個白球，這些球除了顏色外都相同。從袋中一次取出 2 個球，則「至少有 1 個紅球」的機率為何？`, T(fav, tot),
      [[T(R, n), '只算第一個球是紅球的機率'], [T(none, tot), '算成「兩個都是白球」的機率，沒有用 1 去減'], [T(n * n - Wt * Wt, n * n), '誤用放回的算法（兩次獨立）']],
      '【「至少一個」用 1 減去「一個也沒有」】一個紅球也沒有，就是兩個都是白球。',
      `取 2 球共有 C(${n},2) = ${tot} 種。兩個都是白球有 C(${Wt},2) = ${none} 種。至少 1 個紅球的機率 = 1 − ${none}/${tot} = ${rcFr(fav, tot)}。`];
  }],
  A_MEAN_MERGE: ['stats', 4, (r) => {
    const a = rcPick(r, 20, 32), b = rcPick(r, 20, 32); if (a === b) return null;
    const step = b / rcGcd(a, b), dd = rcNz(r, -3, 3) * step, M = rcPick(r, 66, 88), m1 = M - dd;   // 先決定 (M − m1) 是 b/gcd 的倍數，乙班平均才會是整數
    const num = M * (a + b) - a * m1, m2 = num / b; if (m1 < 50 || m1 > 98 || m2 < 40 || m2 > 100 || m2 === m1 || !Number.isInteger(m2)) return null;
    return [`甲班 ${a} 人，數學平均 ${m1} 分；乙班 ${b} 人。兩班合起來（共 ${a + b} 人）的數學平均為 ${M} 分，則乙班的平均為多少分？`, m2,
      [[rcFr(m1 + M, 2), '用兩個平均再取平均，沒有考慮人數不同'], [2 * M - m1, '以為兩班人數一樣多'], [rcFr(M * (a + b) - m1, b), '總分扣掉的是一個人的分數，應該扣甲班全部的總分']],
      '【平均 × 人數 = 總分】先算全體總分，再扣掉甲班總分，剩下就是乙班總分。',
      `全體總分 = ${M} × ${a + b} = ${M * (a + b)}，甲班總分 = ${m1} × ${a} = ${a * m1}，乙班總分 = ${M * (a + b) - a * m1}。乙班平均 = ${M * (a + b) - a * m1} ÷ ${b} = ${m2}。`];
  }],
  A_SYS_TICKETS: ['algebra', 4, (r) => {
    const p1 = rcOne(r, [100, 120, 150, 200, 250]), p2 = p1 - rcOne(r, [30, 40, 50]), x = rcPick(r, 6, 20), y = rcPick(r, 4, 20); if (x === y) return null;
    if (x <= y) return null; const n = x + y, T = p1 * x + p2 * y;
    return [`某展覽全票 ${p1} 元、學生票 ${p2} 元。一個團體共買了 ${n} 張票，總共花了 ${T} 元，則全票比學生票多幾張？`, x - y,
      [[x, '只求出全票的張數，沒有再和學生票比較'], [y, '只求出學生票的張數'], [x + y, '把兩種票的張數相加']],
      '【設全票 x 張、學生票 y 張，列出 x + y = 總張數 與 全票價 × x + 學生票價 × y = 總金額，解聯立】最後要回答的是 x − y。',
      `設全票 x 張、學生票 y 張：x + y = ${n}，${p1}x + ${p2}y = ${T}。把第一式乘 ${p2} 再相減：${p1 - p2}x = ${T - p2 * n}，x = ${x}，y = ${y}。全票比學生票多 ${x} − ${y} = ${x - y} 張。`];
  }]
};
/* ---- 第二批：相似形與圓的進階題（8 個考點） ---- */
Object.assign(RA_NAME, {
  A_SIM_AREA: '相似形的面積比', A_SIM_PARA: '平行線截三角形的面積', A_SIM_RIGHT: '直角三角形斜邊上的高',
  A_CIR_TANGENT: '圓外一點的兩條切線', A_CIR_CHORD: '弦心距與弦長', A_CIR_CROSS: '圓內兩弦的交點（相交弦）',
  A_INCIRCLE: '直角三角形的內切圓半徑', A_INCENTER_ANGLE: '三角形的內心與角度'
});
const raLab = (p, t, dx, dy) => rcTx((p[0] + dx).toFixed(1), (p[1] + dy).toFixed(1), t, 'font-weight="700" fill="#dc2626"');
const raPt = (p) => p.map(v => v.toFixed(1)).join(',');
Object.assign(RA_GEN, {
  A_SIM_AREA: ['geometry', 4, (r) => {
    const a = rcPick(r, 2, 5), b = a + rcPick(r, 1, 3), k = rcPick(r, 2, 6), S = a * a * k, v = b * b * k;
    return [`△ABC ∽ △DEF，對應邊 AB = ${a} 公分，DE = ${b} 公分。若 △ABC 的面積為 ${S} 平方公分，則 △DEF 的面積為多少平方公分？`, v,
      [[S * b / a, '面積比誤用成邊長比，忘了平方'], [S * b * b, '乘了邊長比的平方，卻忘了除以 AB 的平方'], [S + (b - a) * (b - a), ''], [S * (b - a), '']],
      '【相似形：面積比 = 對應邊長比的平方】先寫出 AB : DE，再平方得到面積比。',
      `AB : DE = ${a} : ${b}，所以面積比 = ${a * a} : ${b * b}。△DEF = ${S} × ${b * b} ÷ ${a * a} = ${v}（平方公分）。`];
  }],
  A_SIM_PARA: ['geometry', 4, (r) => {
    const m = rcPick(r, 1, 4), n = rcPick(r, 1, 4), k = rcPick(r, 2, 5), S = m * m * k, v = k * ((m + n) * (m + n) - m * m);
    const A = [110, 18], B = [28, 160], C = [200, 160], D = [A[0] + (B[0] - A[0]) * m / (m + n), A[1] + (B[1] - A[1]) * m / (m + n)], E = [A[0] + (C[0] - A[0]) * m / (m + n), A[1] + (C[1] - A[1]) * m / (m + n)];
    let g = `<polygon points="${[A, B, C].map(raPt).join(' ')}" fill="rgba(96,165,250,.12)" stroke="#2563eb" stroke-width="2"/><line x1="${D[0]}" y1="${D[1]}" x2="${E[0]}" y2="${E[1]}" stroke="#111" stroke-width="1.6"/>`;
    g += raLab(A, 'A', -4, -6) + raLab(B, 'B', -14, 12) + raLab(C, 'C', 6, 12) + raLab(D, 'D', -16, 4) + raLab(E, 'E', 6, 4);
    return [`△ABC 中，D 在 AB 上，E 在 AC 上，且 DE ∥ BC。已知 AD : DB = ${m} : ${n}，△ADE 的面積為 ${S}，則梯形 DBCE 的面積為何？`, v,
      [[k * (m + n) * (m + n), '求成整個 △ABC，沒有扣掉 △ADE'], [S * (m + n) / m - S, '面積比誤用成邊長比，忘了平方'], [k * n * n, '以為梯形面積等於 DB 為邊的小三角形'], [S * n / m, '']],
      '【DE ∥ BC，所以 △ADE ∽ △ABC】相似比是 AD : AB，注意 AB = AD + DB。梯形 = 大三角形 − 小三角形。',
      `AD : AB = ${m} : ${m + n}，面積比 = ${m * m} : ${(m + n) * (m + n)}。△ADE = ${S}，所以 △ABC = ${k * (m + n) * (m + n)}。梯形 DBCE = ${k * (m + n) * (m + n)} − ${S} = ${v}。`, rcSvg(230, 180, g)];
  }],
  A_SIM_RIGHT: ['geometry', 4, (r) => {
    const s = rcPick(r, 1, 3), u = rcPick(r, 1, 3), w = rcPick(r, 2, 4); if (u >= w) return null;
    const p = s * u * u, q = s * w * w, v = s * u * w, tot = p + q, un = Math.min(200 / tot, 110 / v);
    const B = [20, 150], C = [20 + tot * un, 150], D = [20 + p * un, 150], A = [D[0], 150 - v * un], z = 8;
    let g = `<polygon points="${[A, B, C].map(raPt).join(' ')}" fill="rgba(96,165,250,.12)" stroke="#2563eb" stroke-width="2"/><line x1="${A[0]}" y1="${A[1]}" x2="${D[0]}" y2="${D[1]}" stroke="#111" stroke-width="1.6"/><polyline points="${D[0] - z},${D[1]} ${D[0] - z},${D[1] - z} ${D[0]},${D[1] - z}" fill="none" stroke="#111" stroke-width="1.2"/>`;
    g += raLab(A, 'A', -4, -6) + raLab(B, 'B', -14, 12) + raLab(C, 'C', 6, 12) + raLab(D, 'D', -3, 16);
    return [`直角三角形 ABC 中，∠BAC = 90°，AD ⊥ BC 於 D。已知 BD = ${p}，DC = ${q}，則 AD 的長為何？`, v,
      [[p * q, '射影定理 AD² = BD × DC，最後忘了開根號'], [p + q, '把整條斜邊 BC 當成答案'], [q - p, ''], [rcFr(p + q, 2), '把高當成斜邊的一半（那是斜邊中線）']],
      '【射影定理：直角三角形斜邊上的高，AD² = BD × DC】因為 △ABD ∽ △CAD。',
      `△ABD ∽ △CAD，所以 AD : DC = BD : AD，AD² = BD × DC = ${p} × ${q} = ${p * q}，AD = ${v}。`, rcSvg(262, 175, g)];
  }],
  A_CIR_TANGENT: ['geometry', 4, (r) => {
    const th = rcOne(r, [60, 64, 70, 76, 80, 84, 90, 100, 110, 120]), R = 55, cx = 110, cy = 148, d = R / Math.sin(th / 2 * Math.PI / 180), ph = (180 - th) / 2 * Math.PI / 180;
    const P = [cx, cy - d], A = [cx - R * Math.sin(ph), cy - R * Math.cos(ph)], B = [cx + R * Math.sin(ph), cy - R * Math.cos(ph)], C = [cx, cy + R], O = [cx, cy], v = (180 - th) / 2;
    let g = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#111" stroke-width="1.5"/><line x1="${P[0]}" y1="${P[1]}" x2="${A[0]}" y2="${A[1]}" stroke="#2563eb" stroke-width="2"/><line x1="${P[0]}" y1="${P[1]}" x2="${B[0]}" y2="${B[1]}" stroke="#2563eb" stroke-width="2"/>`;
    g += `<line x1="${C[0]}" y1="${C[1]}" x2="${A[0]}" y2="${A[1]}" stroke="#111" stroke-width="1.4"/><line x1="${C[0]}" y1="${C[1]}" x2="${B[0]}" y2="${B[1]}" stroke="#111" stroke-width="1.4"/><line x1="${O[0]}" y1="${O[1]}" x2="${A[0]}" y2="${A[1]}" stroke="#777" stroke-width="1" stroke-dasharray="4 3"/><line x1="${O[0]}" y1="${O[1]}" x2="${B[0]}" y2="${B[1]}" stroke="#777" stroke-width="1" stroke-dasharray="4 3"/><circle cx="${cx}" cy="${cy}" r="2.5" fill="#111"/>`;
    g += raLab(P, 'P', 8, 4) + raLab(A, 'A', -16, -2) + raLab(B, 'B', 6, -2) + raLab(C, 'C', 6, 14) + rcTx(cx + 5, cy + 4, 'O', 'font-size="12"');
    return [`圓 O 外一點 P 作圓的兩條切線，切點為 A、B，且 ∠APB = ${th}°。若 C 為優弧 AB 上的一點（如圖），則 ∠ACB 的度數為何？`, v + '°',
      [[(180 - th) + '°', '求到圓心角 ∠AOB 就停了，圓周角要再除以 2'], [(th / 2) + '°', '求成了 ∠OAB（切線與半徑的夾角關係）'], [(90 - th) + '°', ''], [(90 + th / 2) + '°', '']],
      '【切線垂直過切點的半徑】∠OAP = ∠OBP = 90°，四邊形 OAPB 的內角和是 360°，可求 ∠AOB；∠ACB 是 ∠AOB 所對弧的圓周角。',
      `四邊形 OAPB 中，∠AOB = 360° − 90° − 90° − ${th}° = ${180 - th}°。∠ACB 與 ∠AOB 對同一段弧 AB，所以 ∠ACB = ${180 - th}° ÷ 2 = ${v}°。`, rcSvg(220, 228, g)];
  }],
  A_CIR_CHORD: ['geometry', 4, (r) => {
    const T = rcOne(r, [[5, 3, 4], [10, 6, 8], [13, 5, 12], [13, 12, 5], [17, 8, 15], [25, 7, 24], [25, 15, 20], [15, 9, 12], [20, 12, 16], [26, 10, 24]]), [R, d, h] = T, typ = rcPick(r, 0, 1);
    const cx = 110, cy = 95, u = 70 / R, y = cy + d * u, hx = h * u;
    let g = `<circle cx="${cx}" cy="${cy}" r="70" fill="none" stroke="#111" stroke-width="1.5"/><line x1="${cx - hx}" y1="${y}" x2="${cx + hx}" y2="${y}" stroke="#2563eb" stroke-width="2"/><line x1="${cx}" y1="${cy}" x2="${cx}" y2="${y}" stroke="#777" stroke-width="1.2" stroke-dasharray="4 3"/><line x1="${cx}" y1="${cy}" x2="${cx + hx}" y2="${y}" stroke="#777" stroke-width="1" stroke-dasharray="4 3"/><circle cx="${cx}" cy="${cy}" r="2.5" fill="#111"/>`;
    g += rcTx(cx - 14, cy - 2, 'O', 'font-size="12"') + raLab([cx - hx, y], 'A', -14, 4) + raLab([cx + hx, y], 'B', 6, 4) + raLab([cx, y], 'M', 4, 14);
    const w = (typ === 0) ? [[h, '只求出半弦長，弦長要乘 2'], [2 * d, ''], [2 * (R - d), '把弦心距與半徑的差（弓形高）當成半弦'], [R + h, '']] : [[h, '把半弦長當成弦心距'], [R - d, '求成弓形的高'], [R - h, ''], [h + d, '']];
    return typ === 0 ?
      [`圓 O 的半徑為 ${R}，弦 AB 到圓心 O 的距離為 ${d}（OM ⊥ AB，M 為垂足），則弦 AB 的長為何？`, 2 * h, w, '【垂直於弦的半徑平分弦】連接 OA，△OMA 是直角三角形，用畢氏定理求 AM。', `OA = ${R}、OM = ${d}，AM² = ${R}² − ${d}² = ${h * h}，AM = ${h}。M 是 AB 的中點，所以 AB = 2 × ${h} = ${2 * h}。`, rcSvg(220, 185, g)] :
      [`圓 O 的半徑為 ${R}，弦 AB 的長為 ${2 * h}，OM ⊥ AB 於 M，則圓心 O 到弦 AB 的距離 OM 為何？`, d, w, '【垂直於弦的半徑平分弦】AM 是弦長的一半，再用畢氏定理在 △OMA 中求 OM。', `AM = ${2 * h} ÷ 2 = ${h}，OA = ${R}，OM² = ${R}² − ${h}² = ${d * d}，OM = ${d}。`, rcSvg(220, 185, g)];
  }],
  A_CIR_CROSS: ['geometry', 4, (r) => {
    const a = rcPick(r, 2, 8), b = rcPick(r, 2, 8); if (a === b) return null;
    const cs = []; for (let c = 2; c <= 9; c++) if (a * b % c === 0 && c !== a && c !== b) { const d = a * b / c; if (d >= 2 && d <= 12 && d !== c && d !== a && d !== b) cs.push(c); }
    if (!cs.length) return null; const c = rcOne(r, cs), d = a * b / c, cx = 110, cy = 100, R = 80, pt = t => [cx + R * Math.sin(t * Math.PI / 180), cy - R * Math.cos(t * Math.PI / 180)];
    const A = pt(250), B = pt(100), C = pt(330), Dp = pt(160), den = (A[0] - B[0]) * (C[1] - Dp[1]) - (A[1] - B[1]) * (C[0] - Dp[0]), tt = ((A[0] - C[0]) * (C[1] - Dp[1]) - (A[1] - C[1]) * (C[0] - Dp[0])) / den, P = [A[0] + (B[0] - A[0]) * tt, A[1] + (B[1] - A[1]) * tt];
    let g = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#111" stroke-width="1.5"/><line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="#2563eb" stroke-width="2"/><line x1="${C[0]}" y1="${C[1]}" x2="${Dp[0]}" y2="${Dp[1]}" stroke="#2563eb" stroke-width="2"/>`;
    g += raLab(A, 'A', -14, 2) + raLab(B, 'B', 6, 4) + raLab(C, 'C', 4, -4) + raLab(Dp, 'D', 4, 14) + raLab(P, 'P', 5, -5);
    return [`圓內兩弦 AB、CD 相交於圓內一點 P。已知 PA = ${a}，PB = ${b}，PC = ${c}，則 PD 的長為何？`, d,
      [[a * b, '相交弦定理 PA × PB = PC × PD，最後忘了除以 PC'], [a + b - c, '把乘法關係誤用成加減'], [rcFr(a * c, b) === String(d) ? d + 1 : rcFr(a * c, b), '比例式寫成 PA : PC = PB : PD，對應錯了'], [d + 1, '']],
      '【相交弦定理：PA × PB = PC × PD】兩條弦被交點分成的兩段，乘積相等。',
      `PA × PB = PC × PD，${a} × ${b} = ${c} × PD，PD = ${a * b} ÷ ${c} = ${d}。`, rcSvg(220, 200, g)];
  }],
  A_INCIRCLE: ['geometry', 4, (r) => {
    const T = rcOne(r, [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10]]), k = rcPick(r, 1, 3), a = T[0] * k, b = T[1] * k, c = T[2] * k, v = (a + b - c) / 2;
    return [`直角三角形的兩股長分別為 ${a}、${b}，斜邊長為 ${c}，則這個三角形的內切圓半徑為何？`, v,
      [[a + b - c, '用「兩股和 − 斜邊」，最後忘了除以 2'], [c / 2, '求成外接圓半徑（斜邊的一半）'], [(a + b + c) / 2, '求成半周長'], [a * b / 2, '求成三角形面積']],
      '【面積 = 內切圓半徑 × 半周長】也可以用直角三角形的結論：r = (兩股和 − 斜邊) ÷ 2。',
      `面積 = ${a} × ${b} ÷ 2 = ${a * b / 2}，半周長 = (${a} + ${b} + ${c}) ÷ 2 = ${(a + b + c) / 2}。r = ${a * b / 2} ÷ ${(a + b + c) / 2} = ${v}。（驗算：(${a} + ${b} − ${c}) ÷ 2 = ${v}）`];
  }],
  A_INCENTER_ANGLE: ['geometry', 4, (r) => {
    const al = rcOne(r, [40, 44, 50, 56, 60, 64, 70, 76, 80, 90, 100]), v = 90 + al / 2;
    return [`△ABC 的內心為 I，若 ∠A = ${al}°，則 ∠BIC 的度數為何？`, v + '°',
      [[(90 - al / 2) + '°', '把加號寫成減號'], [(180 - al) + '°', '以為 ∠BIC 是 ∠B 與 ∠C 的和'], [(90 + al) + '°', '忘了把 ∠A 除以 2'], [(al / 2) + '°', '']],
      '【內心是三個角平分線的交點】∠IBC = ½∠B，∠ICB = ½∠C，再用 △IBC 的內角和。',
      `∠B + ∠C = 180° − ${al}° = ${180 - al}°，所以 ∠IBC + ∠ICB = ${(180 - al) / 2}°。∠BIC = 180° − ${(180 - al) / 2}° = ${v}°。`];
  }]
});
/* ---- 第三批：等比數列與三角形全等（7 個考點） ---- */
Object.assign(RA_NAME, {
  A_GP_TERM: '等比數列：由兩項求另一項', A_GP_SUM: '等比數列的前 n 項和', A_GP_MID: '等比數列中夾的兩項', A_GP_GROW: '等比數列應用（成長倍數）',
  A_CONG_ANGLE: '全等三角形的對應角', A_CONG_SIDE: '全等三角形與一元一次方程式', A_CONG_SQUARE: '正方形中的全等三角形'
});
const raPerm = (r) => { const L = ['D', 'E', 'F']; for (let i = 0; i < 12; i++) { const a = L.slice(); for (let j = 2; j > 0; j--) { const k = Math.floor(r() * (j + 1)); [a[j], a[k]] = [a[k], a[j]]; } if (a.join('') !== 'DEF') return a; } return ['E', 'F', 'D']; };
Object.assign(RA_GEN, {
  A_GP_TERM: ['algebra', 4, (r) => {
    const a = rcPick(r, 1, 5), q0 = rcPick(r, 2, 3), R = rcPick(r, 2, 3), p = q0, q = p + 2, s = q + rcPick(r, 1, 2), X = a * Math.pow(R, p - 1), Y = a * Math.pow(R, q - 1), v = a * Math.pow(R, s - 1);
    return [`某等比數列的第 ${p} 項為 ${X}，第 ${q} 項為 ${Y}，公比為正數，則第 ${s} 項為何？`, v,
      [[Y * Math.pow(Y / X, s - q), '把 Y ÷ X 當成公比，但它其實是公比的平方（相隔兩項）'], [Y + (s - q) * (Y - X) / 2, '當成等差數列來算'], [Y * Math.pow(R, s - q - 1), '公比乘的次數少了一次'], [Y * Math.pow(R, s - q + 1), '公比乘的次數多了一次']],
      '【第 q 項 ÷ 第 p 項 = 公比的 (q−p) 次方】先求出公比，再從第 q 項往後乘。',
      `第 ${q} 項 ÷ 第 ${p} 項 = ${Y} ÷ ${X} = ${Y / X}，相隔 ${q - p} 項，所以公比的 ${q - p} 次方是 ${Y / X}，公比 = ${R}（正數）。第 ${s} 項 = ${Y} × ${R}${s - q > 1 ? '^' + (s - q) : ''} = ${v}。`];
  }],
  A_GP_SUM: ['algebra', 4, (r) => {
    const a = rcPick(r, 1, 6), R = rcPick(r, 2, 3), n = rcPick(r, 4, 6), u = a * R, w = a * R * R, S = a * (Math.pow(R, n) - 1) / (R - 1);
    return [`某等比數列的第 2 項為 ${u}，第 3 項為 ${w}，則此數列前 ${n} 項的和為何？`, S,
      [[a * Math.pow(R, n), '算成了第 ' + (n + 1) + ' 項'], [a * (Math.pow(R, n) - 1), '等比級數公式忘了除以 (公比 − 1)'], [a * (Math.pow(R, n - 1) - 1) / (R - 1), '少加了最後一項（只加到第 ' + (n - 1) + ' 項）'], [u * (Math.pow(R, n) - 1) / (R - 1), '把第 2 項當成首項']],
      '【先由第 2、3 項求公比與首項】公比 = 第 3 項 ÷ 第 2 項，首項 = 第 2 項 ÷ 公比；再用 S = a(rⁿ − 1) ÷ (r − 1)。',
      `公比 = ${w} ÷ ${u} = ${R}，首項 = ${u} ÷ ${R} = ${a}。前 ${n} 項和 = ${a} × (${R}^${n} − 1) ÷ (${R} − 1) = ${a} × ${Math.pow(R, n) - 1} ÷ ${R - 1} = ${S}。`];
  }],
  A_GP_MID: ['algebra', 4, (r) => {
    const a = rcPick(r, 1, 5), R = rcPick(r, 2, 4), x = a * R, y = a * R * R, d = a * R * R * R;
    return [`四個正數 ${a}、x、y、${d} 依序成等比數列，則 x + y 的值為何？`, x + y,
      [[x, '只求出 x，沒有加上 y'], [y, '只求出 y，沒有加上 x'], [a + d, '把首項與末項相加'], [x * y, '把 x、y 相乘'], [(a + d) / 2 * 2 - x, '']],
      '【設公比為 r，則末項 = 首項 × r³】先求出公比，再算 x = 首項 × r、y = 首項 × r²。',
      `${d} = ${a} × r³，r³ = ${d / a}，r = ${R}。x = ${a} × ${R} = ${x}，y = ${x} × ${R} = ${y}。x + y = ${x + y}。`];
  }],
  A_GP_GROW: ['algebra', 4, (r) => {
    const a = rcPick(r, 2, 9), R = rcPick(r, 2, 3), m = rcOne(r, [10, 15, 20, 30]), k = rcPick(r, 3, 5), t = m * k, v = a * Math.pow(R, k), nm = R === 2 ? '2 倍' : '3 倍';
    return [`某種細菌每 ${m} 分鐘數量就變成原來的 ${nm}。現在有 ${a} 隻，經過 ${t} 分鐘後共有幾隻？`, v,
      [[a * R * k, '把倍數成長當成每次增加固定數量'], [a * Math.pow(R, k - 1), '倍數只乘了 ' + (k - 1) + ' 次，少乘了一次'], [a * Math.pow(R, k + 1), '倍數多乘了一次'], [a * Math.pow(R, t), '把分鐘數當成次數']],
      '【先算經過幾個週期】週期數 = 總分鐘 ÷ 每次的分鐘數；每過一個週期就再乘一次倍數。',
      `${t} ÷ ${m} = ${k} 個週期，數量 = ${a} × ${R}^${k} = ${a} × ${Math.pow(R, k)} = ${v}（隻）。`];
  }],
  A_CONG_ANGLE: ['geometry', 4, (r) => {
    const a = rcPick(r, 35, 85), b = rcPick(r, 35, 85), c = 180 - a - b; if (a === b || c === a || c === b || c < 25 || c > 110) return null;
    const L = raPerm(r);
    return [`已知 △ABC ≅ △${L.join('')}，∠A = ${a}°，∠B = ${b}°，則 ∠${L[2]} 的度數為何？`, c + '°',
      [[a + '°', '對應頂點弄錯，這是 ∠' + L[0] + ' 對應的 ∠A'], [b + '°', '對應頂點弄錯，這是 ∠' + L[1] + ' 對應的 ∠B'], [(a + b) + '°', '算成了 ∠A 與 ∠B 的和'], [(180 - c) + '°', '']],
      '【全等符號的頂點順序就是對應順序】第 1、2、3 個字母依序對應。先找出 ∠' + L[2] + ' 對應 △ABC 的哪個角。',
      `△ABC ≅ △${L.join('')}，所以 A↔${L[0]}、B↔${L[1]}、C↔${L[2]}，∠${L[2]} = ∠C = 180° − ${a}° − ${b}° = ${c}°。`];
  }],
  A_CONG_SIDE: ['geometry', 4, (r) => {
    const x = rcPick(r, 2, 9), m = rcPick(r, 2, 4), n = rcPick(r, 1, 5), k = rcPick(r, 2, 5), j = rcPick(r, 1, 4), AB = m * x + n, v = k * x - j; if (v <= 0 || v === AB) return null;
    const L = raPerm(r);
    return [`已知 △ABC ≅ △${L.join('')}，AB = ${m}x + ${n}，BC = ${k}x − ${j}，且 ${L[0]}${L[1]} = ${AB}，則 BC 的長為何？`, v,
      [[x, '只解出 x，還要代回 BC 的式子'], [AB, '把 AB 的長當成 BC'], [k * x, '代入時漏掉減去 ' + j], [k * AB - j, '把 ' + AB + ' 當成 x 代進 BC']],
      '【全等三角形的對應邊相等】由頂點順序找出 AB 對應的邊，列出一元一次方程式求 x，再代入 BC。',
      `A↔${L[0]}、B↔${L[1]}，所以 AB = ${L[0]}${L[1]}，${m}x + ${n} = ${AB}，x = ${x}。BC = ${k} × ${x} − ${j} = ${v}。`];
  }],
  A_CONG_SQUARE: ['geometry', 4, (r) => {
    const th = rcOne(r, [20, 25, 30, 35, 40]), S = 118, A = [30, 30], B = [30, 30 + S], C = [30 + S, 30 + S], D = [30 + S, 30], s = S * Math.tan(th * Math.PI / 180), E = [30 + s, 30 + S], F = [30 + S, 30 + S - s];
    let g = `<polygon points="${[A, B, C, D].map(raPt).join(' ')}" fill="rgba(96,165,250,.10)" stroke="#2563eb" stroke-width="2"/><line x1="${A[0]}" y1="${A[1]}" x2="${E[0]}" y2="${E[1]}" stroke="#111" stroke-width="1.5"/><line x1="${B[0]}" y1="${B[1]}" x2="${F[0]}" y2="${F[1]}" stroke="#111" stroke-width="1.5"/>`;
    g += raLab(A, 'A', -14, -2) + raLab(B, 'B', -14, 12) + raLab(C, 'C', 4, 12) + raLab(D, 'D', 4, -2) + raLab(E, 'E', -3, 15) + raLab(F, 'F', 6, 4);
    return [`正方形 ABCD 中，E 在 BC 上，F 在 CD 上，且 BE = CF。若 ∠BAE = ${th}°，則 ∠BFC 的度數為何？`, (90 - th) + '°',
      [[th + '°', '以為 ∠BFC 就等於 ∠BAE'], [45 + '°', '看成了正方形的對角線夾角'], [(90 - 2 * th) + '°', ''], [(90 + th) + '°', '']],
      '【△ABE ≌ △BCF】AB = BC、∠ABE = ∠BCF = 90°、BE = CF（SAS）。對應角相等，可以把 ∠BAE 搬到 ∠CBF。',
      `△ABE ≌ △BCF（SAS），所以 ∠CBF = ∠BAE = ${th}°。△BCF 中 ∠C = 90°，∠BFC = 90° − ${th}° = ${90 - th}°。`, rcSvg(200, 190, g)];
  }]
});
Object.assign(RC_NAME, RA_NAME);
function raFreshQ(con) {
  const g = RA_GEN[con]; if (!g) return null;
  for (let t = 0; t < 80; t++) {
    const seed = (Math.random() * 4294967296) >>> 0, r = rcRng(seed); let res = null;
    try { res = g[2](r, 0); } catch (e) { res = null; }
    if (!res || res[1] === null || res[1] === undefined) continue;
    const [q, c, w0, life, ex, img] = res, w = w0.filter(x => x !== null && String((Array.isArray(x) ? x[0] : x)) !== String(c)).filter((x, i, a) => a.findIndex(y => String(Array.isArray(y) ? y[0] : y) === String(Array.isArray(x) ? x[0] : x)) === i).filter(x => !(typeof (Array.isArray(x) ? x[0] : x) === 'number' && (Array.isArray(x) ? x[0] : x) <= 0)); if (w.length < 3) continue; const it = rcMake(r, `RA_${con}_x${seed.toString(36)}`, g[0], con, g[1], q, c, w, life, ex);
    if (it) { it.img = img || ''; return it; }
  }
  return null;
}

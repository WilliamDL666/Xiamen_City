// 小型稀疏二次规划（地编 2026-12-18，给高架竖曲线用）：min Σ w(x-x0)²/2 + Σ 超出量²·c/2，行约束 l ≤ a·x ≤ u
// 每行 {i:[变量], a:[系数], l, u, c(越界代价，Infinity=硬), r(步长)}；ADMM + 一次稀疏 LDL 分解（最小度消元）
export function solveQP(n, x0, w, rows, iters = 3000, log = null) {
  const m = rows.length, adj = Array.from({length: n}, () => new Map()), diag = Float64Array.from(w);
  for (const R of rows) for (let p = 0; p < R.i.length; p++) {diag[R.i[p]] += R.r * R.a[p] * R.a[p]; for (let q = 0; q < p; q++) {const a = R.i[p], b = R.i[q], v = R.r * R.a[p] * R.a[q]; if (a === b) {diag[a] += 2 * v; continue;} adj[a].set(b, (adj[a].get(b) || 0) + v); adj[b].set(a, (adj[b].get(a) || 0) + v);}}
  // 最小度消元：按度数分桶
  const done = new Uint8Array(n), order = new Int32Array(n), B = []; const put = v => {const d = adj[v].size; (B[d] || (B[d] = [])).push(v);}; for (let v = 0; v < n; v++) put(v);
  const LI = new Array(n), LV = new Array(n); let fill = 0;
  for (let k = 0; k < n; k++) {let v = -1; for (let d = 0; d < B.length && v < 0; d++) while (B[d] && B[d].length) {const c = B[d].pop(); if (!done[c] && adj[c].size === d) {v = c; break;}}
    done[v] = 1; order[k] = v; const I = [...adj[v].keys()], V = I.map(q => adj[v].get(q)), dv = diag[v]; LI[v] = I; LV[v] = V.map(q => q / dv); fill += I.length;
    for (let p = 0; p < I.length; p++) {const a = I[p], Aa = adj[a]; Aa.delete(v); diag[a] -= V[p] * V[p] / dv; for (let q = 0; q < p; q++) {const b = I[q], u = -V[p] * V[q] / dv; Aa.set(b, (Aa.get(b) || 0) + u); adj[b].set(a, (adj[b].get(a) || 0) + u);}}
    for (const a of I) put(a); adj[v] = null;}
  const ptr = new Int32Array(n + 1), li = new Int32Array(fill), lv = new Float64Array(fill); let t = 0; for (let k = 0; k < n; k++) {const v = order[k]; ptr[k] = t; for (let p = 0; p < LI[v].length; p++) {li[t] = LI[v][p]; lv[t++] = LV[v][p];}} ptr[n] = t;
  const solve = b => {for (let k = 0; k < n; k++) {const x = b[order[k]]; for (let p = ptr[k]; p < ptr[k + 1]; p++) b[li[p]] -= lv[p] * x;} for (let k = n - 1; k >= 0; k--) {const v = order[k]; let x = b[v] / diag[v]; for (let p = ptr[k]; p < ptr[k + 1]; p++) x -= lv[p] * b[li[p]]; b[v] = x;}};
  const rp = new Int32Array(m + 1), tot = rows.reduce((a, R) => a + R.i.length, 0), ri = new Int32Array(tot), ra = new Float64Array(tot); t = 0; rows.forEach((R, j) => {rp[j] = t; R.i.forEach((v, p) => {ri[t] = v; ra[t++] = R.a[p];});}); rp[m] = t;
  const z = new Float64Array(m), y = new Float64Array(m), L = Float64Array.from(rows, R => R.l), U = Float64Array.from(rows, R => R.u), r = Float64Array.from(rows, R => R.r), s = Float64Array.from(rows, R => R.c === Infinity ? 1 : R.c / (R.c + R.r));
  const x = Float64Array.from(x0), b = new Float64Array(n), al = 1.6; for (let j = 0; j < m; j++) {let v = 0; for (let p = rp[j]; p < rp[j + 1]; p++) v += ra[p] * x[ri[p]]; z[j] = Math.max(L[j], Math.min(U[j], v));}
  for (let it = 0; it < iters; it++) {for (let v = 0; v < n; v++) b[v] = w[v] * x0[v]; for (let j = 0; j < m; j++) {const q = r[j] * (z[j] - y[j]); for (let p = rp[j]; p < rp[j + 1]; p++) b[ri[p]] += ra[p] * q;}
    solve(b); let pr = 0; for (let j = 0; j < m; j++) {let v = 0; for (let p = rp[j]; p < rp[j + 1]; p++) v += ra[p] * b[ri[p]]; const h = al * v + (1 - al) * z[j], k = h + y[j], c = k < L[j] ? L[j] : k > U[j] ? U[j] : k; z[j] = k + (c - k) * s[j]; y[j] = k - z[j]; pr = Math.max(pr, Math.abs(v - z[j]));}
    x.set(b); if (log && (it + 1) % log === 0) console.log('  第', it + 1, '遍 最大残差', pr.toFixed(3));}
  return x;
}

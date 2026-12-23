// 商场门前地面修整（地编 2026-12-23）：湖里万达北广场中间鼓着一道 7.4 米高的土坡（高程数据把拆掉的旧楼顶算成了地面），街面 4.8 米、门口 3.1 米，
// 站在街上正门下半截全被坡挡住。这里只往下削：离门 24 米内最高 4.0 米（旁边塔楼的底写死在 3.99，不能再低），到街边升到 4.9 米；广场以外按 1:5 放坡接回原来的地
const D = [8326.74, -7232.63], V = [-.41276, -.91083], U = [.91083, -.41276], U0 = -38, U1 = 46;   // 北门、朝街方向、沿门面方向（右手为正）
export const wandaCap = (x, z) => {
  const a = x - D[0], b = z - D[1], v = a * V[0] + b * V[1], u = a * U[0] + b * U[1];
  const out = Math.max(0, U0 - u, u - U1, -12 - v, v - 62); return 4 + .9 * Math.min(1, Math.max(0, (v - 24) / 26)) + out * .2;
};
export function mallGrade(G, H) {
  if (/[?&]oldmallground/.test(globalThis.location?.search || '')) return;
  for (let j = Math.ceil((-7340 - G.z0) / G.cell); j <= (-7180 - G.z0) / G.cell; j++) for (let i = Math.ceil((8230 - G.x0) / G.cell); i <= (8420 - G.x0) / G.cell; i++) {
    const k = j * G.nx + i, c = wandaCap(G.x0 + i * G.cell, G.z0 + j * G.cell); if (H[k] > c) H[k] = c;
  }
}

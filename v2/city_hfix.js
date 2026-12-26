// ---------- 城市楼的高度纠正（地编 12-11）----------
// OSM 里大多数楼没写层数，build_world.py 只能按占地猜高度。有些老小区被猜成 45～80 米，其实是 6～7 层的楼梯房。
// 这里按片区改：city.js 每个数据块读进来时，对楼心落在片区里的楼调一次 fixBld(b)。碰撞、体块、居民楼模型（resbld.js）都读 b.h，所以一起跟着变。
// 片区是一个斜放的长方形：中心 (x, z)，沿街方向 ang（度，长边朝东偏南为正），u、v 是沿街、垂直街的范围（米）。
//   h：新高度的范围，按楼心坐标取个固定的随机数，同一栋楼每次都一样；
//   big：占地大于这个面积（㎡）的楼，原来猜矮了（低于 h[0]）也抬到 h 范围里（小的是车棚、门卫，不动）。
const ZONES = [
  // 湖里金尚路金尚小区一带（生图建模 v711 的简装老房就在中间）：卫星图上围合的这一片全是 6～7 层的板楼，四面是路；
  // 南边过了路那几栋 30 层高层是真的高，不在片区里；东边路对面的商业楼也不在。
  {name: '金尚小区一带', x: 5676.2, z: -5906.5, ang: 13, u: [-285, 195], v: [-235, 325], h: [18, 24], big: 300},
];
const Z = ZONES.map(o => ({...o, c: Math.cos(o.ang * Math.PI / 180), s: Math.sin(o.ang * Math.PI / 180)}));
const hash = (x, z) => {const t = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return t - Math.floor(t);};
// 地编 12-11 楼高校核（总策划：楼高按真实比例）：tools/v2/bld_audit.py 按规则（城中村 4～7 层、老小区板楼 6～7 层、同组塔楼取中位数）
// 和地标表（tools/v2/landmark_heights.json，维基实测高度）算好的补丁。数据块号 → [[楼序号, 原高, 新高]]，原高对得上才改。?oldhfix 关掉对比。
let HF = {}, ADD = {};
if (!/oldhfix/.test(location.search)) {
  try {const j = await (await fetch('data/hfix.json?v=1012')).json(); HF = j.c || {}; ADD = j.add || {};} catch (e) {console.warn('hfix.json', e);}
}
// 数据里缺的楼（GBFP 会展北一片是空的）：建发国际大厦、中航紫金广场，按 OSM 轮廓 + 卫星图补（tools/v2/bld_add.json）
export const extraBld = ck => (ADD[ck] || []).map(b => ({...b, p: b.p.map(q => q.slice())}));
export function fixBld(b, ck, idx) {
  if (!b || !b.p || b.p.length < 3) return;
  const L = ck && HF[ck];
  if (L) for (const e of L) if (e[0] === idx && Math.abs((b.h || 0) - e[1]) < .06) {if (e[2] < 0) b._del = 1; else b.h = e[2]; break;}   // -1 = 乱建清单里核对过的假楼，city.js 读块时去掉
  let cx = 0, cz = 0; for (const q of b.p) {cx += q[0]; cz += q[1];} cx /= b.p.length; cz /= b.p.length;
  for (const o of Z) {
    const dx = cx - o.x, dz = cz - o.z, u = dx * o.c + dz * o.s, v = -dx * o.s + dz * o.c;
    if (u < o.u[0] || u > o.u[1] || v < o.v[0] || v > o.v[1]) continue;
    const h = b.h || 0;
    let area = 0; for (let i = 0, n = b.p.length; i < n; i++) {const p = b.p[i], q = b.p[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1];} area = Math.abs(area) / 2;
    if (h > o.h[1] || (h < o.h[0] && area >= o.big)) b.h = +(o.h[0] + (o.h[1] - o.h[0]) * hash(cx, cz)).toFixed(1);
    return;
  }
}

// 新增四座商场：各层平面数据导出（生图建模 12-23）。node tools/v2/mall4_plan.mjs paji > 输出 JSON（给 mall4_plan.py 画图）
// 也打印每层的铺位、店名、面积，方便核对。
import {layout} from '../../v2/mall_core.js';
const id = process.argv[2] || 'paji', out = process.argv[3];
const {DEF} = await import(`../../v2/mall_${id}.js`);
const L = layout(DEF), R = L.raster;
const area = p => {let s = 0; for (let i = 0; i < p.length; i++) {const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1];} return Math.abs(s / 2);};
const J = {id, name: DEF.name, shell: L.G.shellPoly, bbox: DEF.bbox, garden: L.garden && {poly: L.garden.poly, stairs: L.garden.stairs.map(s => s.poly)}, levels: [], esc: L.esc.map(e => ({k: e.k, poly: e.poly, a: e.a, lanes: e.lanes, ux: e.ux, uz: e.uz, bx: e.bx, bz: e.bz, len: e.len})), doors: L.doors.map(d => ({k: d.k, seg: d.seg, name: d.name, to: d.to})), coreNames: (DEF.core || []).map(c => c.name), lifts: (DEF.lifts || []).map(l => ({p: L.G.polar(l.r, l.a), a: l.a, hw: l.hw}))};
for (const lv of L.levels) {
  const plots = lv.plots.map(o => ({id: o.id, name: o.name, big: !!o.big, enter: !!o.enter, real: !!o.real, svc: o.kind === 'svc', parts: o.parts.map(p => p.poly), doors: o.doors, c: o.c, area: Math.round(o.parts.reduce((s, p) => s + area(p.poly), 0))}));
  J.levels.push({k: lv.k, name: lv.name, y: lv.y, public: lv.public.map(p => p.poly), voids: lv.voids, cores: lv.cores.map(c => c.poly), plots});
  if (!out) {console.error(`${lv.name}（${lv.y} 米）：${plots.length} 个铺位`); for (const p of plots) console.error(`   ${p.id.padEnd(4)} ${String(p.area).padStart(5)} ㎡  ${p.name}${p.big ? '（大店）' : p.enter ? '（能进）' : ''}`);}
}
// 栅格：每层能走的格数
J.walk = R.lv.map(a => {let n = 0; for (let i = 0; i < a.length; i++) if ((a[i] & 1) && !(a[i] & 2)) n++; return Math.round(n * .0625);});
const fs = await import('node:fs');
if (out) fs.writeFileSync(out, JSON.stringify(J)); else console.log(JSON.stringify({walk: J.walk}));

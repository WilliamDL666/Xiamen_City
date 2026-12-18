// 任务点数据检查（单机一期 · 城里的任务点）：node tools/v2/check_taskpoints.mjs [--fix]
// 查 v2/data/content/taskpoints.json：
//   · JSON 合法、60 个、编号不重复、每个都有奖励（钱 + 居民信用分）、分区数对得上、类型至少五种；
//   · 每个坐标（发任务的人、每一步的目标点、找东西的三样东西）：
//       在地图范围里（world.json 的 bounds；机场岛按 airport_road.js 的 mapLand 另算）、
//       在陆地上（地形网格 grid.bin 高度 ≥ 1.2 米，不在城区湖 shore.json 里）、
//       不在城市楼块里（v2/data/c/{i}_{j}.json 的 b 多边形，外扩 1 米）、不在车行道面（同一文件的 car）里、
//       离最近车道中心线 4 米以上（street.json 的 lanes；机场岛加上 airport_road.js 的车道）；机场航站楼盒子里也不行。
// --fix：不合格的坐标就近挪到合格的地方（先找人行道中心线 street.json peds 上的点，再按螺旋往外找），写回 JSON。
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), D = p => path.join(ROOT, 'v2/data', p);
const FIX = process.argv.includes('--fix');
const LANE_MIN = 4, FIX_LANE = 5.5;   // 检查线 4 米；挪的时候多留一点余量
const errs = [], warns = [];
const err = m => errs.push(m), warn = m => warns.push(m);

// ---------- 数据 ----------
const CT = process.argv.includes('--contacts');   // 会找你的人（contacts.json）的坐标也用这一套查
const FILE = D(CT ? 'content/contacts.json' : 'content/taskpoints.json');
let data;
try {data = JSON.parse(fs.readFileSync(FILE, 'utf8'));} catch (e) {console.error('✗ JSON 不合法：' + e.message); process.exit(1);}
const W = JSON.parse(fs.readFileSync(D('world.json'), 'utf8'));
const [BX0, BZ0, BX1, BZ1] = W.bounds;
const G = W.grid, GI = new Int16Array(fs.readFileSync(D(G.bin)).buffer.slice(0));
const groundRaw = (x, z) => {
  const i = (x - G.x0) / G.cell, j = (z - G.z0) / G.cell;
  const i0 = Math.max(0, Math.min(G.nx - 2, Math.floor(i))), j0 = Math.max(0, Math.min(G.nz - 2, Math.floor(j)));
  const a = Math.min(1, Math.max(0, i - i0)), b = Math.min(1, Math.max(0, j - j0)), k = j0 * G.nx + i0;
  return (GI[k] * (1 - a) * (1 - b) + GI[k + 1] * a * (1 - b) + GI[k + G.nx] * (1 - a) * b + GI[k + G.nx + 1] * a * b) / 10;
};
const SHORE = JSON.parse(fs.readFileSync(D('shore.json'), 'utf8'));
const ST = JSON.parse(fs.readFileSync(D('street.json'), 'utf8'));
const AR = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(path.join(ROOT, 'v2/airport_road.js'), 'utf8'))).then(m => m.airportRoads());

const pip = (ring, x, z) => {let ins = false; for (let k = 0, m = ring.length - 1; k < ring.length; m = k++) {const [xi, zi] = ring[k], [xj, zj] = ring[m]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins;} return ins;};
const segD = (x, z, a, b) => {const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);};
const polyD = (ring, x, z) => {let d = 1e9; for (let k = 0; k < ring.length; k++) d = Math.min(d, segD(x, z, ring[k], ring[(k + 1) % ring.length])); return d;};

// 机场岛（地图北边界外）：mapLand 多边形算陆地；航站楼盒子不能站人
const AF = AR.frame, AIR_LAND = AR.mapLand.map(r => r[0]);
const airLocal = (x, z) => {const dx = x - AF.O[0], dz = z - AF.O[1]; return [dx * AF.r[0] + dz * AF.r[1], dx * AF.n[0] + dz * AF.n[1]];};
const inAirport = (x, z) => AIR_LAND.some(r => pip(r, x, z));
const inTerminal = (x, z) => {const [r, n] = airLocal(x, z); return r > -73 && r < 73 && n > 299 && n < 342;};

// 车道 / 人行道：32 米一格的线段索引
const CS = 32;
function segIndex(lines) {
  const idx = new Map();
  for (const l of lines) for (let k = 0; k + 1 < l.length; k++) {
    const a = l[k], b = l[k + 1];
    for (let i = Math.floor(Math.min(a[0], b[0]) / CS); i <= Math.floor(Math.max(a[0], b[0]) / CS); i++)
      for (let j = Math.floor(Math.min(a[1], b[1]) / CS); j <= Math.floor(Math.max(a[1], b[1]) / CS); j++) {const key = i + ',' + j; let v = idx.get(key); if (!v) idx.set(key, v = []); v.push([a, b]);}
  }
  return idx;
}
const LANES = segIndex([...ST.lanes.map(l => l.p), ...AR.lanes.map(l => l.p)]);
const laneDist = (x, z) => {let d = 1e9; const i0 = Math.floor(x / CS), j0 = Math.floor(z / CS); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const [a, b] of LANES.get(i + ',' + j) || []) d = Math.min(d, segD(x, z, a, b)); return d;};
const PEDS = ST.peds.map(o => o.p);

// 楼块：按 256 米地块读，读过的缓存
const CH = new Map();
const chunk = (i, j) => {const k = i + '_' + j; if (CH.has(k)) return CH.get(k); let c = null; try {c = JSON.parse(fs.readFileSync(D('c/' + k + '.json'), 'utf8'));} catch (e) {} CH.set(k, c); return c;};
function inBuilding(x, z, margin = 1) {
  const ci = Math.floor(x / W.chunk), cj = Math.floor(z / W.chunk);
  for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
    const c = chunk(i, j); if (!c) continue;
    for (const b of c.b || []) {const p = b.p; if (!p || p.length < 3) continue; if (pip(p, x, z) || polyD(p, x, z) < margin) return '楼块' + (b.n ? '「' + b.n + '」' : '');}
    for (const poly of c.car || []) for (const ring of poly) if (ring.length > 2 && pip(ring, x, z)) return '车行道面';
  }
  return '';
}
const inLake = (x, z) => SHORE.lakes.some(([wl, rings]) => rings.some(r => pip(r, x, z)));

// 一个坐标为什么不行（空串 = 合格）
function why(x, z, laneMin = LANE_MIN, deck = false) {   // deck：搭在水上的码头、栈桥（地形网格里是水，楼块数据里算一块），不查「在陆地上」「在楼块里」，要在游戏里看过确实站得上去
  if (!Number.isFinite(x) || !Number.isFinite(z)) return '坐标不是数字';
  if (inAirport(x, z)) {
    if (inTerminal(x, z)) return '在航站楼里';
    const ld = laneDist(x, z); if (ld < laneMin) return `离机场车道只有 ${ld.toFixed(1)} 米`;
    return '';
  }
  if (x < BX0 || x > BX1 || z < BZ0 || z > BZ1) return '出了地图范围';
  const h = groundRaw(x, z); if (h < 1.2 && !deck) return `不在陆地上（地面 ${h.toFixed(1)} 米）`;
  if (inLake(x, z)) return '在湖里';
  const b = !deck && inBuilding(x, z); if (b) return '在' + b + '里';
  const ld = laneDist(x, z); if (ld < laneMin) return `离车道中心线只有 ${ld.toFixed(1)} 米`;
  return '';
}

// 就近找合格的点：先找附近人行道中心线上的点，再螺旋往外找
function snap(x, z, maxR = 90) {
  const cand = [];
  for (const l of PEDS) for (let k = 0; k + 1 < l.length; k++) {
    const a = l[k], b = l[k + 1]; if (Math.min(a[0], b[0]) > x + maxR || Math.max(a[0], b[0]) < x - maxR || Math.min(a[1], b[1]) > z + maxR || Math.max(a[1], b[1]) < z - maxR) continue;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 2));
    for (let s = 0; s <= n; s++) {const px = a[0] + (b[0] - a[0]) * s / n, pz = a[1] + (b[1] - a[1]) * s / n, d = Math.hypot(px - x, pz - z); if (d <= maxR) cand.push([d, px, pz]);}
  }
  for (let r = 1; r <= maxR; r += 1) for (let a = 0, na = Math.max(8, Math.round(r * 1.5)); a < na; a++) cand.push([r + .5, x + Math.cos(a / na * 2 * Math.PI) * r, z + Math.sin(a / na * 2 * Math.PI) * r]);   // 螺旋的点稍微吃亏一点：同样远先用人行道
  cand.sort((p, q) => p[0] - q[0]);
  for (const [, px, pz] of cand) if (!why(px, pz, FIX_LANE)) return [Math.round(px * 10) / 10, Math.round(pz * 10) / 10];
  return null;
}

// ---------- 逐条检查 ----------
const P = CT ? [...Object.entries(data.people).map(([id, o]) => ({id, n: o.n, at: o.at, steps: []})), ...data.jobs.map(j => ({id: j.id, n: j.t, steps: j.steps})), ...(data.finds || []).map((f, i) => ({id: 'find' + i, n: f.n, at: f.at, steps: []}))] : data.points || [];
const AREAS = {'思明老城': 15, '鼓浪屿': 10, '厦大和南普陀': 8, '环岛路': 10, '湖里商圈': 10, '机场和邮轮': 7};
const TYPES = {deliver: '跑腿送货', guide: '指路', find: '找东西', photo: '打卡拍照', play: '借现有玩法'};
const STEP_K = new Set(['go', 'back', 'find', 'photo', 'ev']);
if (!CT && P.length !== 60) err(`任务点应该 60 个，现在 ${P.length} 个`);
const ids = new Set(), byArea = {}, byType = {};
let nCoord = 0, nFixed = 0;
const MOVED = new Map();   // 原坐标 "x,z" → 挪后的 [x, z]（写回时按文本替换，不动排版）
function coord(o, key, label) {
  const v = o[key]; if (!Array.isArray(v)) return;
  nCoord++;
  const w = why(v[0], v[1], LANE_MIN, !!o.deck); if (!w) return;
  if (FIX) {const s = snap(v[0], v[1]); if (s) {o[key] = s; MOVED.set(v[0] + ',' + v[1], s); nFixed++; console.log(`  挪了 ${label}：${v.map(n => n.toFixed(1))} → ${s}（原来${w}，挪了 ${Math.hypot(s[0] - v[0], s[1] - v[1]).toFixed(1)} 米）`); return;}}
  err(`${label} [${v}] ${w}`);
}
for (const p of P) {
  const L = `${p.id || '?'}「${p.n || '?'}」`;
  if (!p.id) err('有任务点没有编号'); else if (ids.has(p.id)) err('编号重复：' + p.id); else ids.add(p.id);
  if (!p.n) err(L + ' 没有名字');
  if (CT) {coord(p, 'at', L); p.steps.forEach((s, i) => {if (s.ev !== 'trade_trip' && s.ev !== 'supply_sell') coord(s, 'at', `${L} 第 ${i + 1} 步`); (s.items || []).forEach(it => coord(it, 'at', `${L}「${it.n}」`));}); continue;}
  if (!AREAS[p.area]) err(L + ' 区名不对：' + p.area); else byArea[p.area] = (byArea[p.area] || 0) + 1;
  if (!TYPES[p.type]) err(L + ' 类型不对：' + p.type); else byType[p.type] = (byType[p.type] || 0) + 1;
  if (!p.npc || !p.npc.n || !p.npc.say) err(L + ' 发任务的人缺名字或开场白');
  if (!p.reward || !(p.reward.money > 0) || !(p.reward.credit > 0)) err(L + ' 奖励不全（要有 money 和 credit）');
  if (p.when && !p.when.every(w => ['day', 'night', 'rain'].includes(w))) err(L + ' 时间段只能是 day / night / rain');
  if (!Array.isArray(p.steps) || !p.steps.length) err(L + ' 没有步骤');
  coord(p, 'at', L + ' 发任务的人');
  (p.steps || []).forEach((s, i) => {
    const SL = `${L} 第 ${i + 1} 步`;
    if (!STEP_K.has(s.k)) err(SL + ' 步骤类型不对：' + s.k);
    if (!s.t) err(SL + ' 没有说明');
    if ((s.k === 'go' || s.k === 'photo' || s.k === 'find') && !Array.isArray(s.at)) err(SL + ' 缺目标坐标 at');
    if (s.k === 'ev' && !s.ev) err(SL + ' 缺事件名 ev');
    if (s.k === 'find' && (!Array.isArray(s.items) || s.items.length !== 3)) err(SL + ' 找东西要正好三样');
    if (s.need && !(p.give === s.need || p.steps.slice(0, i).some(q => q.get === s.need))) err(SL + ` 要交「${s.need}」，但前面没拿到`);
    coord(s, 'at', SL + ' 目标点');
    (s.items || []).forEach((it, k) => coord(it, 'at', `${SL} 第 ${k + 1} 样「${it.n}」`));
  });
}
for (const [a, n] of Object.entries(AREAS)) if (!CT && (byArea[a] || 0) !== n) err(`${a} 应该 ${n} 个，现在 ${byArea[a] || 0} 个`);
if (!CT && Object.keys(byType).length < 5) err('类型不到五种');
// 发任务的人彼此离太近，头顶的牌子会挤在一起
for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {const a = P[i].at, b = P[j].at; if (a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 15) warn(`${P[i].id} 和 ${P[j].id} 发任务的人只隔 ${Math.hypot(a[0] - b[0], a[1] - b[1]).toFixed(1)} 米`);}

if (FIX && nFixed) {
  // 写回：只替换挪过的坐标文本，排版照旧（同一个坐标写在好几处的，一起换成同一个新坐标）
  const txt = fs.readFileSync(FILE, 'utf8').replace(/\[\s*(-?[\d.]+),\s*(-?[\d.]+)\s*\]/g, (m, a, b) => {const s = MOVED.get(+a + ',' + +b); return s ? `[${s[0]}, ${s[1]}]` : m;});
  JSON.parse(txt);
  fs.writeFileSync(FILE, txt);
  console.log(`已挪 ${nFixed} 个坐标，写回 ${path.relative(ROOT, FILE)}`);
}
console.log(`${CT ? '人和活' : '任务点'} ${P.length} 个 · 坐标 ${nCoord} 个`);
console.log('分区：' + Object.entries(byArea).map(([a, n]) => a + ' ' + n).join('，'));
console.log('类型：' + Object.entries(byType).map(([t, n]) => TYPES[t] + ' ' + n).join('，'));
for (const w of warns) console.log('  提醒：' + w);
if (errs.length) {for (const e of errs) console.log('  ✗ ' + e); console.log(`✗ ${errs.length} 处不合格`); process.exit(1);}
console.log('✓ 全部通过');

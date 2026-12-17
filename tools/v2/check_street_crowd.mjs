// 路人走法检查：node tools/v2/check_street_crowd.mjs（规则在 v2/street_crowd.js、v2/street_walk.js）
// 查：左右散开、迎面让得开、脚步按真实路程走、停下收回站姿、并排的人跟得住、坐长椅会起来、人数不变、没有人该走却不动
import {makeCrowd, sidestep, spreadOff} from '../../v2/street_crowd.js';
import {readFileSync} from 'node:fs';
import {gaitOf, stepGait, newWalk, RIG_GAIT, DUTY} from '../../v2/street_walk.js';
const must = (v, t) => {if (!v) {console.error('✗ ' + t); process.exitCode = 1;}}, {abs, hypot, cos, sin, atan2, PI} = Math;
let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
must(newWalk, '默认没开新走法');
const posAt = (l, s) => {let k = 0; while (k < l.p.length - 2 && l.L[k + 1] < s) k++; const t = (s - l.L[k]) / (l.L[k + 1] - l.L[k]), a = l.p[k], b = l.p[k + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, atan2(b[0] - a[0], b[1] - a[1])];};
const path = (p, w, id) => {const L = [0]; for (let k = 1; k < p.length; k++) L.push(L[k - 1] + hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1])); return {p, L, len: L.at(-1), w, streetId: id};};
const lane = path([[40, -80], [40, 80]], 0, 1), P = path([[0, -30], [0, 0], [12, 26]], .77, 2), narrow = path([[36.2, -30], [36.2, 30]], .77, 3);
const looks = [{age: 'adult', k: 1, w: 1}, {age: 'elder', k: 1, w: 1, distantBottom: 'longskirt'}, {age: 'kid', k: .95, w: 1}], peds = [], me = {x: 500, z: 0, y: 0}, ctx = {camera: {position: {x: 0, y: 2, z: 0}}, __P: me, getMode: () => 'walk', blocked: () => false, weather: {rain: 0}};
const opt = {lanes: [lane], ground: () => 3, posAt, peds, looks}, C = makeCrowd(ctx, {...opt, rig: true}); C.begin(.1);
must(C.limits(P).hi > 1.5 && C.limits(P).lo < -1.5, '空地旁边的路没放宽'); must(C.limits(narrow).hi <= .78, '挨着车道那一侧不该放宽');
// 让路
{const a = {off: 0, s: 0, dir: 1, v: 1.2}, b = {off: .1, s: 2.5, dir: -1, v: 1.2}, A = sidestep(a, [a, b], -1.5, 1.5), B = sidestep(b, [a, b], -1.5, 1.5); must(A !== null && B !== null && abs(A - B) > .7, `迎面没让开 ${A} ${B}`); must(sidestep(a, [a, {off: .1, s: -2, dir: -1, v: 1}], -1, 1) === null, '身后的人也让'); must(abs(sidestep(a, [a, b], -.5, .5)) <= .5, '让出了路边');}
{const L = []; for (let i = 0; i < 8; i++) L.push({off: spreadOff(L, -1.5, 1.5)}); const o = L.map(q => q.off).sort((a, b) => a - b); must(o.at(-1) - o[0] > 1.8, '没有左右散开');}

C.bench(2.6, -12, -PI / 2, 3.15); C.bench(2.6, -5, -PI / 2, 3.15);
for (let i = 0; i < 12; i++) {const p = {p: P, s: 2 + i * 4.6, dir: i % 2 ? 1 : -1, v: 1 + (i % 5) * .1, off: 0, m: i % 9 === 4 ? 1 : i % 9 === 7 ? 2 : 0, sc: 1, person: i * 5 + 1, slot: i, y: 3.15}; (P.occupied ??= new Set()).add(i); peds.push(p); C.born(p);}
must(peds.some(p => p.mate), '没有并排走的人'); must(peds.find(p => p.m === 1).v < 1, '老人没走慢');
let near = 0, pairs = 0, still = 0, all = 0, miss = 0, off2 = 0, sat = 0, up = 0, gap = 0, jump = 0, T = 0; const dt = 1 / 30, hist = [];
for (let f = 0; f < 30 * 240; f++) {C.begin(dt); T += dt;
  for (const p of peds) {const dir0 = p.dir, x0 = p.x, z0 = p.z, ph0 = p.ph, was = p.sit?.down > 0; if (p.lead) {p.s = p.lead.s; p.dir = p.lead.dir;} else if (!p.sit) p.s += p.v * p.dir * dt; if (p.s < 0 || p.s > P.len) {p.dir *= -1; p.s = Math.max(0, Math.min(P.len, p.s));}
    const [x, z, a] = posAt(P, p.s), off = C.lateral(p, dt); let px = x + cos(a) * off, pz = z - sin(a) * off; if (!(p.sit && C.seated(p, dt, px, pz))) {[px, pz] = C.smooth(p, px, pz, dt, p.v); p.x = px; p.z = pz;} C.step(p, x0, z0, dt, a + (p.dir < 0 ? PI : 0));
    const d = hypot(p.x - x0, p.z - z0), turnPh = (p.ph - ph0 + PI * 2) % (PI * 2), ran = turnPh / (PI * 2) * p.wg.cyc; if (p.dir === dir0 && !was) {all += d; miss += abs(ran - d);} if (!p.sit) {const rig = p.s * p.dir / (RIG_GAIT * p.big) + (p.phx || 0) / (RIG_GAIT * p.big); off2 = Math.max(off2, abs(sin((p.ph - DUTY * PI - rig) / 2)));} jump = Math.max(jump, d); if (!p.sit && d < .2 * dt) still++; if (p.sit?.down >= 1) sat++; if (was && !(p.sit?.down > 0)) up++; must(Number.isFinite(p.x + p.z + p.ph + p.move + p.bearing), '坐标坏了');}
  for (let i = 0; i < peds.length; i++) for (let j = i + 1; j < peds.length; j++) {const a = peds[i], b = peds[j], d = hypot(a.x - b.x, a.z - b.z); pairs++; if (d < .4) near++;} for (const p of peds) if (p.lead) gap = Math.max(gap, abs(hypot(p.x - p.lead.x, p.z - p.lead.z) - .84));
  if (f % 60 === 0) hist.push(...peds.filter(p => !p.sit).map(p => p.lat));}
must(miss / all < .04, `步子和路程对不上 ${(miss / all * 100).toFixed(1)}%`); must(off2 < 1e-6, '相位和近处骨骼人对不上'); must(readFileSync('v2/street_people.js', 'utf8').includes(`'walk'?${String(RIG_GAIT).slice(1)}:`), 'street_people.js 里骨骼人的步长变了，street_walk.js 的 RIG_GAIT 要跟着改'); must(jump < .11, `有人一帧横跳 ${jump.toFixed(2)} 米`); must(near / (30 * 240) < .12, `挤在一起太多：平均每帧 ${(near / 7200).toFixed(2)} 对`); must(still < 60, `有人该走却没动 ${still} 帧`);
must(sat > 0 && up > 0, '没人去坐长椅，或者坐下不起来'); must(C.benches.every(b => b.by.every(q => !q || q.sit?.b === b)), '长椅上留着走掉的人'); must(peds.length === 12, '人数变了');
const sd = Math.sqrt(hist.reduce((s, v) => s + v * v, 0) / hist.length); must(sd > .5, `还是挤在路中间，散开 ${sd.toFixed(2)} 米`);
{const p = peds[0], g = gaitOf(1, 1.25), o = {}; for (let i = 0; i < 60; i++) stepGait(o, g, 1.25 / 60, 1 / 60); for (let i = 0; i < 45; i++) stepGait(o, g, 0, 1 / 60); must(o.move < .02, '停下来没收回站姿'); const k = peds.find(q => q.mate), m = k.mate; C.gone(k); must(!m.lead && !m.mate, '同伴走了还跟着');}
// 停下来（聊天、等灯）时，前面站着人也不许横着滑
{const p = peds.find(q => !q.mate && !q.lead && !q.sit); let far = 0; for (let f = 0; f < 90; f++) {C.begin(dt); const [x, z, a] = posAt(P, p.s); me.x = p.x + sin(p.bearing) * 1.6; me.z = p.z + cos(p.bearing) * 1.6; me.y = p.y; const x0 = p.x, z0 = p.z, off = C.lateral(p, dt), [px, pz] = C.smooth(p, x + cos(a) * off, z - sin(a) * off, dt, p.v); p.x = px; p.z = pz; C.step(p, x0, z0, dt, p.bearing); if (f > 0) far += hypot(px - x0, pz - z0);} must(far < .02, `停下来还滑了 ${far.toFixed(2)} 米`);}
if (!process.exitCode) console.log(`路人走法检查通过：横着挪的误差 ${(miss / all * 100).toFixed(1)}%，散开 ${sd.toFixed(2)} 米，挤近 ${(near / 7200).toFixed(2)} 对 / 帧，并排间距偏差最多 ${gap.toFixed(2)} 米，坐过 ${up} 次`);

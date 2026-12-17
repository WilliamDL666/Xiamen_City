// 高架整城出图（页面控制台：const q = await import('/tools/v2/qa_deck_shots.js?1'); await q.all('改后')），图发到 qa_shot.mjs（端口 8768）。机位按第一次算好的写死在 localStorage，改前改后同一个
const V = window.__v2, wait = ms => new Promise(r => setTimeout(r, ms));
// [名字, x, z, 车行方向, 离中线, 往前看]
const AT = [['东渡匝道', -1735, -4470, -1, 0, 30], ['演武大桥', -800, 500, 1, 2, 40], ['嘉禾路', -400, -5412, 1, 2, 40], ['仙岳路', 1460, -5735, 1, 1.5, 40], ['成功大道', 4372, -6560, 1, 2, 40]];
const cams = () => {const S = V.ctx._deckSegs, W = V.ctx._deckWays, o = {}; for (const [n, x, z, d, off, f] of AT) {let B = 1e9, s; for (const q of S) {if (q.aux || q.gore || q.wi == null || !W[q.wi] || W[q.wi].foot) continue; const e = Math.hypot(q.ax - x, q.az - z) + (/link|service/.test(W[q.wi].m.hw || '') && n !== '东渡匝道' ? 60 : 0); if (e < B) {B = e; s = q;}}
  const L = Math.hypot(s.bx - s.ax, s.bz - s.az), tx = (s.bx - s.ax) / L * d, tz = (s.bz - s.az) / L * d; o[n] = [s.ax - tz * off, s.ay + 3.4, s.az + tx * off, s.ax + tx * f, s.ay + 1, s.az + tz * f].map(v => +v.toFixed(2));} 
  o['落地口'] = [-1808, 5.2, -4502, -1765, 3, -4488]; o['落地口高看'] = [-1830, 16, -4530, -1780, 2, -4490]; return o;};
export async function one(n, c, tag, tod) {const q = await import('/tools/v2/qa_refine.js?d'); V.setTod(tod === '夜里' ? 'night' : 'day'); await wait(300); await q.cam(c); await q.cam(c); for (let i = 0; i < 70; i++) {V.step(.03); V.city.update(V.camera.position, V.controls.target, 1, true); V.draw(); await wait(50);}   /* 近处地形、人行道一块块换上来，要边走边等 */ await q.shot(`C_${n}_${tod}_${tag}`, c);}
export async function all(tag, tods = ['白天', '夜里']) {const C = localStorage.qa_deck_cams ? JSON.parse(localStorage.qa_deck_cams) : cams(); localStorage.qa_deck_cams = JSON.stringify(C); for (const t of tods) for (const n in C) await one(n, C[n], tag, t); return C;}

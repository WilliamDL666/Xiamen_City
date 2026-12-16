// 早报现场任务的自动试玩（地编 12-17）：在 qa*.localhost 的游戏页里 `const q = await import('/tools/v2/qa_news.js'); await q.ready(); q.runAll()`，结果看 window.RES
// 每件任务：走到人前接活 → 每样东西、每个收件人都走过去按 F → 交活；记下够不着的、附近别的 F 提示（会抢键）、路程和报酬。会改当天的报纸和时钟，只能用测试存档
const W = ms => new Promise(r => setTimeout(r, ms)), v = () => window.__v2, C = () => window.__v2.ctx;
export const key = code => {for (const t of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(t, {code, key: code.replace('Key', '').toLowerCase(), bubbles: true, cancelable: true}));};
export const prompts = () => [...document.querySelectorAll('.xprompt')].filter(e => e.style.display === 'flex').map(e => e.innerText.replace(/\n/g, ' '));
export async function near(x, z, a = 0, d = 1.6, t = 1500) {if (!Number.isFinite(x + z)) throw new Error('坐标是空的'); v().walkAt(x + Math.sin(a) * d, z + Math.cos(a) * d, a + Math.PI); await W(t);}
export async function waitP(re, ms = 6000) {for (let t = 0; t < ms; t += 200) {if (prompts().some(p => re.test(p))) return true; await W(200);} return false;}
export async function ready() {   // 后台页面一秒不到一帧：改用定时器推帧
  if (!window.__raf0) {window.__raf0 = window.requestAnimationFrame; window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 8); window.cancelAnimationFrame = id => clearTimeout(id);}
  for (let i = 0; i < 60 && !(window.__v2?.ctx?.gifts && C().timeCtl && C().news?.core); i++) await W(1000); await W(6000);
  window.EV = []; for (const e of ['news_out', 'news_flash', 'news_task_done', 'sport', 'play_done', 'link_done', 'photo_paid']) C().on(e, x => EV.push([e, x, Math.round(C().game.clock())]));
  const T = C().trade.core.S; T.cart.length = 0; T.car.length = 0; document.querySelectorAll('button,a').forEach(b => {if (/跳过教学/.test(b.textContent)) b.click();}); v().setMode('walk'); C().avatar.setThird(false); return !!C().news;}
export async function run(id) {
  const c = C(), N = c.news.core, x = N.by.get(id), o = {bad: [], other: []}, t0 = performance.now(), m = c.game.clock() % 1440, want = Math.max(630, (x.hours?.[0] || 10) * 60 + 10), root = c.scene.getObjectByName('news_sites'), things = () => root.children.filter(q => !q.name.startsWith('news_'));
  if (m < want || m > want + 240) c.game.advance((want - m + 1440) % 1440); const d = Math.floor(c.game.clock() / 1440), mm = Math.floor(c.game.clock() % 1440);
  N.S.task = null; delete N.S.done[id]; N.S.days[d] = x.kind === 'flash' ? {main: [], brief: null, flash: [{id, m: mm - 1, out: true}]} : {main: [id], brief: null, flash: []};
  const note = () => {for (const p of prompts()) if (!p.includes(x.npc.n) && !/交给/.test(p) && !x.steps.some(s => s.act && p.includes(s.act)) && !o.other.includes(p.slice(0, 26))) o.other.push(p.slice(0, 26));};
  x.hx = undefined; await near(...x.at, .2); for (let i = 0; i < 100 && x.hx === undefined; i++) await W(200); if (x.hx === undefined) {o.bad.push('现场没摆出来'); return o;}
  let dist = 0, pos = [x.hx, x.hz]; const mv = (a, b) => {dist += Math.hypot(a - pos[0], b - pos[1]); pos = [a, b];};
  await near(x.hx, x.hz, .2, 1.6, 600); if (!await waitP(new RegExp('问问' + x.npc.n), 12000)) {o.bad.push('接不到活:' + prompts().join(';')); return o;} note(); key('KeyF'); await W(300); key('KeyF'); await W(400); if (!N.S.task) {o.bad.push('没接上'); return o;}
  for (let g = 0; N.S.task && g < 30; g++) {const s = N.step(), si = N.S.task.s;
    if (s.k === 'each') {let L = []; for (let i = 0; i < 40 && L.length !== s.n; i++) {await W(200); L = things();} if (L.length !== s.n) o.bad.push(`东西 ${L.length}/${s.n}`);
      for (const q of [...L]) {let hit = false; for (const a of [0, 2, 4]) {await near(q.position.x, q.position.z, a, 1.1, 300); note(); if (hit = await waitP(new RegExp(s.act), 4000)) break;} mv(q.position.x, q.position.z); if (!hit) {o.bad.push(`${s.act} 够不着 ${q.position.x.toFixed(0)},${q.position.z.toFixed(0)}`); N.advance(Array.from({length: s.n}, (_, i) => i).find(i => !N.S.task?.c.includes(i))); continue;} key('KeyF'); await W(350); if (N.S.task?.s !== si) break;}}
    else if (s.k === 'go') {mv(...s.at); await near(...s.at, 0, 1.4); note(); if (!await waitP(/交给/, 15000)) {const q = things()[0]; if (q) await near(q.position.x, q.position.z, 1, 1.2, 800); if (!await waitP(/交给/, 5000)) {o.bad.push('送达够不着 ' + s.who); N.advance(); continue;}} note(); key('KeyF'); await W(500);}
    else if (s.k === 'photo') {mv(...s.at); await near(...s.at, 0, 1); c.emit('photo', {}); await W(400);} else if (s.k === 'ev') {mv(...s.at); c.emit(s.ev, {id: s.id, kind: s.kind, win: true}); await W(400);}
    else {mv(x.hx, x.hz); await near(x.hx, x.hz, .2, 1.6, 900); if (!await waitP(new RegExp('交给' + x.npc.n), 15000)) {o.bad.push('回话够不着:' + prompts().join(';')); N.advance(); continue;} key('KeyF'); await W(500);}
    if (N.S.task && N.S.task.s === si && s.k !== 'each') {o.bad.push('卡在 ' + s.t); N.advance();}}
  o.pay = window.EV.filter(e => e[0] === 'news_task_done' && e[1].id === id).pop()?.[1].money; o.dist = Math.round(dist); o.sec = Math.round((performance.now() - t0) / 1000); return o;}
export async function runAll(ids) {window.RES = {}; for (const id of ids || [...C().news.core.by.values()].filter(x => x.npc).map(x => x.id)) {try {RES[id] = await run(id);} catch (e) {RES[id] = {bad: [String(e.message)]};}} RES.fin = 1; return RES;}

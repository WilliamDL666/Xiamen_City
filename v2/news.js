// 鹭岛早报（地编 2026-12-17，任务书 docs/任务书_1217_新闻和交易行.md 第二批）。规则在 news_core.js，内容在 data/content/news.json
// 每天 7:00 出三条，白天 1～2 条突发；手机「早报」看全文、带路；现场有人围着、有横幅，找派活的人按 F 接下，离开 150 米收掉
// 接到别处：行情 ctx.trade.core.setNews；车费、外卖费包一层 ctx.fareMul / foodMul；双子塔大屏广告放头条；拍照收稿 ctx.playLinks.press（稿费早上 7 点随报纸给）
// 台风：谁定了日子就写 ctx.typhoonDay = 第几天（主线第六章），早报提前一天登；没定就不登
// 对外：ctx.news = {core, today(), task(), go(id), open()}；消息 news_out {d, main}、news_flash {id}、news_task_done {id, money}
import {makeNews} from './news_core.js?v=1012';
import {makeToy} from './toy.js?v=1012';
import {makeTradeProps} from './trade_props.js?v=1012';
const KEY = 'xm.news', SHOW = 150;
// 地编 12-18：早报配图（生图建模拍的 16 张，assets/ui/news/<新闻id>.jpg，960×540）；突发快讯没有图。整宽 16:9，手机竖屏也够大；滑到才加载
const PICS = new Set(['typhoon', 'harvest', 'cruise', 'music', 'flower', 'marathon', 'foodfest', 'phone', 'kids', 'tea', 'records', 'match', 'delay', 'egret', 'flood', 'cat']);
const picOf = x => !x || !PICS.has(x.id) ? '' : `<img class="np" src="../assets/ui/news/${x.id}.jpg?v=1012" alt="" loading="lazy" decoding="async" onerror="this.remove()">`;

export async function startNews(ctx) {
  let items = null; try {items = (await (await fetch('./data/content/news.json?v=1012', {cache: 'no-cache'})).json()).items;} catch (e) {console.error('早报没读到', e); return null;}
  for (let n = 0; n < 160 && !(ctx.game?.clock && ctx.on && ctx.wallet && ctx.weather && ctx.trade?.core && ctx.playLinks); n++) await new Promise(r => setTimeout(r, 400));
  const G = ctx.game, {THREE, scene} = ctx, PI = Math.PI; if (!G?.clock || !ctx.weather) return null; const TOY = makeToy(THREE);
  for (const x of items) for (const s of x.steps || []) if (s.k === 'photo' && !s.at) s.at = x.at;
  const now = () => G.clock(), day = () => Math.floor(now() / 1440), min = () => ((now() % 1440) + 1440) % 1440, P = () => ctx.__P, mode = () => ctx.getMode?.(), toast = (a, b = '') => ctx.toast?.(a, b);
  const yen = v => '¥' + Math.round(v), hm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`, esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  let raw = null; try {raw = JSON.parse(localStorage.getItem(KEY) || 'null');} catch (e) {}
  const T = ctx.trade.core, here = () => mode() === 'drive' && ctx.drive?.S ? ctx.drive.S : P();
  const C = makeNews(items, raw, Math.floor(Math.random() * 1e9) + 1, {plan: d => ctx.weather.plan(d), typhoon: d => ctx.typhoonDay === d, weekday: d => ctx.calendar?.weekday ? ctx.calendar.weekday(d) : (d + 5) % 7,
    market: d => T.news(d).filter(e => e.text && !e.text.startsWith('早报：')), near: x => {const p = here(); return p ? Math.hypot(p.x - x.at[0], p.z - x.at[1]) : 0;}}), S = C.S;
  const save = () => {try {localStorage.setItem(KEY, JSON.stringify(S));} catch (e) {}};
  T.setNews(d => C.effects(d));
  for (const [f, kind] of [['fareMul', 'taxi'], ['foodMul', 'food']]) {const f0 = ctx[f]; ctx[f] = () => {const p = here(), b = f0 ? f0() : 1; return p ? C.rideK(kind, p.x, p.z, day(), min(), b) : b;};}
  // 机场这类地方高度不在 ctx.ground 里，要看铺面（和 taskpoints.js 同一个算法）
  const GY = (x, z) => {const g = ctx.ground(x, z); let b = g > .45 ? g : -1e9; for (const f of ctx.surfaces || []) {const h = f(x, z, Math.max(g, 0) + 2); if (h != null && h <= Math.max(g, 0) + 2.2 && h > b) b = h;} return b > -1e8 ? b : Math.max(g, 0);};
  const free = (x, z) => {for (let r = 0; r < 9; r += .8) for (let a = 0; a < 12; a++) {const px = x + Math.cos(a * PI / 6) * r, pz = z + Math.sin(a * PI / 6) * r, g = GY(px, pz); if (g > .2 && !ctx.blocked?.(px, pz, g + .5)) return [px, pz];} return [x, z];};

  // ================= 出报、突发 =================
  function led() {const A = ctx.ledShowAds; if (!A) return; for (let i = A.length; i--;) if (A[i].news) A.splice(i, 1); const x = C.live(day(), min()).sort((a, b) => S.days[day()].main.includes(b.x.id) - S.days[day()].main.includes(a.x.id)).at(-1)?.x; if (x) A.unshift({t: x.where.slice(0, 6), s: x.t.split('，')[0].slice(0, 12), art: 'stamp', c: '#ffd28a', news: true});}
  const banner = (k, t, x) => ctx.quests?.banner ? ctx.quests.banner(k, t, 0, x) : toast(`${k} · ${t}`, x);
  function publish(d) {const pic = ctx.playLinks?.press.pay?.() || null, q = C.publish(d, pic); if (!q) return; save(); led(); banner('鹭岛早报', C.by.get(q.main[0])?.t || q.brief.t, `还有 ${q.main.length} 条，手机「早报」里看`); ctx.emit?.('news_out', {d, main: q.main.slice()}); redraw();}
  function flash(x, t = x.t) {save(); led(); banner('突发', t, `${x.where} · ${x.fxt}`); ctx.emit?.('news_flash', {id: x.id}); redraw();}
  const redraw = () => {if (ctx.phoneUI?.open && ctx.phoneUI.page === 'news') ctx.phoneUI.render();};

  // ================= 带路 =================
  const nav = (x, z, n, d, r = 5) => {ctx.quests?.navTo?.({x, z, n, d, r}); if (ctx.phoneUI?.open) ctx.phoneUI.toggle(false);};
  function target() {const t = S.task, s = C.step(); if (!t) return null; const x = C.by.get(t.id); if (s.k === 'go' || s.k === 'photo' || s.k === 'ev') return {x: s.at[0], z: s.at[1], n: s.who || x.where}; if (s.k === 'each') {const m = spotsOf(x, s).find((q, i) => !t.c.includes(i)) || [x.hx ?? x.at[0], x.hz ?? x.at[1]]; return {x: m[0], z: m[1], n: x.where};} return {x: x.hx ?? x.at[0], z: x.hz ?? x.at[1], n: x.npc.n};}
  const text = () => {const s = C.step(); return s ? s.t + (s.k === 'each' && s.n > 1 ? `（${S.task.c.length}/${s.n}）` : '') : '';};
  function lead(far = 0) {const o = target(), p = P(); if (o && !(p && Math.hypot(p.x - o.x, p.z - o.z) < far)) nav(o.x, o.z, o.n, text(), C.step().k === 'photo' ? 25 : 4);}
  function go(id) {const x = C.by.get(id); if (!x) return; if (S.task?.id === id) {lead(); return;} nav(x.hx ?? x.at[0], x.hz ?? x.at[1], x.where, x.npc ? `找${x.npc.n}，按 F` : x.do, x.npc ? 6 : 30); toast('标好了 · ' + x.where, '跟着箭头走');}

  // ================= 现场：派活的人、围观的人、横幅、要动手的东西 =================
  const root = new THREE.Group(); root.name = 'news_sites'; root.userData.noFarCull = root.userData.metroKeep = true; scene.add(root);   // 地编 12-18（亲子周末现场整组藏着）：整组横跨全城、自己不动，现场边走边搭边收。indoor.js 进商场 / 地铁时给每个顶层组算一次包围盒就一直用，拿着在别处算的旧盒子把万象城门口的现场当成 600 米外藏了；metroKeep 让它跳过（perf.js 远处剔除同理）。现场只在 150 米内搭，不用别人管远近
  const MC = {}, M = c => MC[c] || (MC[c] = Object.assign(new THREE.MeshStandardMaterial({color: c, roughness: .75}), {userData: {toy: true}}));
  const mesh = (g, geo, c, x, y, z) => {const m = new THREE.Mesh(geo, M(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;};
  const CROWD = [{face: 'long', hairStyle: 'side', top: 'shirt', topColor: '#8fb3d9', bottomColor: '#3a3f47', k: 1.04}, {face: 'heart', hairStyle: 'long', hairColor: '#6b3a24', top: 'sweater', topColor: '#e8d7b8', bottom: 'longskirt', bottomColor: '#7a2e33', k: .97}, {face: 'round', hairStyle: 'curly', hairColor: '#b9b8b4', glasses: 'gold', top: 'jacket', topColor: '#9a6a4a', k: .94}, {face: 'oval', hairStyle: 'pony', top: 'stripe', topColor: '#2b3a55', bottom: 'shorts', bottomColor: '#c4ae86', k: .98}];
  const KIDS = ['twinbun', 'buzz', 'pony', 'curly', 'bob'].map((h, i) => ({face: 'bun', eyes: 'big', hairStyle: h, top: 'tee', topColor: ['#ffc93c', '#4fb3f2', '#e8616a', '#7cc47f', '#c9a0e8'][i], bottom: 'shorts', k: .7}));
  const person = look => {const a = TOY.chibi({av: 1, ...look}); a.traverse(o => {if (o.isMesh) o.castShadow = true;}); return a;};
  function markTex() {const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#2f6f62'; q.beginPath(); q.arc(64, 64, 56, 0, 7); q.fill(); q.lineWidth = 8; q.strokeStyle = '#fff'; q.stroke(); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '900 60px "Microsoft YaHei",sans-serif'; q.fillText('报', 64, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;}
  const markM = new THREE.SpriteMaterial({map: markTex(), transparent: true, depthWrite: false}); markM.userData.toy = true;
  function strip(x) {const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const q = c.getContext('2d'); q.fillStyle = '#2f6f62'; q.fillRect(0, 0, 1024, 160); q.strokeStyle = '#ffe9b8'; q.lineWidth = 8; q.strokeRect(10, 10, 1004, 140); q.fillStyle = '#fffaf0'; q.textAlign = 'center'; q.textBaseline = 'middle'; const t = x.t.split('，')[0]; let f = 84; do {q.font = `900 ${f}px "Microsoft YaHei",sans-serif`; f -= 4;} while (q.measureText(t).width > 940 && f > 40); q.fillText(t, 512, 84);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, .66), Object.assign(new THREE.MeshStandardMaterial({map: tx, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .25}), {userData: {toy: true}})); m.position.y = 3.35; g.add(m); for (const s of [-1, 1]) mesh(g, new THREE.CylinderGeometry(.035, .035, 3.7, 8), '#8a8f96', s * 2.1, 1.85, 0); g.userData.tex = tx; return g;}
  function thing(ic, i) {const g = new THREE.Group();
    if (ic === 'fish' || ic === 'box') return makeTradeProps(THREE, ic === 'fish' ? 'crate_fish' : 'crate_box');
    if (ic === 'balloon') {g.add(person(KIDS[i % 5])); return g;} if (ic === 'meal') {g.add(person({...CROWD[i % 4], topColor: ['#c0503f', '#4f74b8', '#6b7a4a', '#8a6a9a', '#e8a530'][i % 5]})); return g;}
    if (ic === 'rope') {mesh(g, new THREE.CylinderGeometry(.16, .2, .6, 12), '#3c4450', 0, .3, 0); mesh(g, new THREE.CylinderGeometry(.25, .25, .1, 12), '#3c4450', 0, .62, 0); const t = mesh(g, new THREE.TorusGeometry(.3, .045, 6, 18), '#d8b878', .5, .05, 0); t.rotation.x = PI / 2; return g;}
    if (ic === 'note') {const p = mesh(g, new THREE.BoxGeometry(.34, .015, .46), '#fffaf0', 0, .06, 0); p.rotation.y = i; for (let k = 0; k < 4; k++) {const l = mesh(g, new THREE.BoxGeometry(.26, .004, .02), '#3a2a20', 0, .07, -.15 + k * .1); l.rotation.y = 0;} return g;}
    if (ic === 'umbrella') {mesh(g, new THREE.CylinderGeometry(.22, .26, .1, 14), '#8a8f96', 0, .05, 0); mesh(g, new THREE.CylinderGeometry(.03, .03, 2.2, 8), '#f4f2ea', 0, 1.15, 0); const c = mesh(g, new THREE.ConeGeometry(1.15, .5, 8), ['#e8616a', '#4fb3f2', '#ffc93c'][i % 3], 0, 2.2, 0); c.castShadow = true; return g;}
    if (ic === 'cone') {const c = new THREE.Group(); mesh(c, new THREE.ConeGeometry(.2, .62, 14), '#ff7a2e', 0, .33, 0); mesh(c, new THREE.CylinderGeometry(.13, .155, .12, 14), '#fffaf0', 0, .3, 0); mesh(c, new THREE.BoxGeometry(.46, .04, .46), '#e0601a', 0, .02, 0); c.rotation.z = PI / 2.2; c.position.y = .2; g.add(c); return g;}
    if (ic === 'paw') {for (let k = 0; k < 4; k++) {const a = new THREE.Group(); mesh(a, new THREE.CylinderGeometry(.07, .07, .02, 10), '#5a3f34', 0, 0, 0); for (let j = -1; j <= 1; j++) mesh(a, new THREE.CylinderGeometry(.028, .028, .02, 8), '#5a3f34', j * .065, 0, .1 - Math.abs(j) * .02); a.position.set((k % 2 - .5) * .22, .03, k * .28 - .4); g.add(a);} return g;}
    if (ic === 'bird') for (let k = 0; k < 4; k++) {const b = new THREE.Group(); const o = mesh(b, new THREE.SphereGeometry(.14, 12, 8), '#fbfbf8', 0, .42, 0); o.scale.set(.8, .85, 1.5); mesh(b, new THREE.CylinderGeometry(.025, .04, .34, 8), '#fbfbf8', 0, .62, .17).rotation.x = -.15; mesh(b, new THREE.SphereGeometry(.06, 10, 8), '#fbfbf8', 0, .81, .15); mesh(b, new THREE.ConeGeometry(.018, .16, 6), '#3a3f47', 0, .8, .27).rotation.x = PI / 2; for (const s of [-1, 1]) mesh(b, new THREE.CylinderGeometry(.012, .012, .34, 5), '#3a3f47', s * .05, .17, 0); b.position.set(Math.cos(k * 1.9) * .8, 0, Math.sin(k * 1.9) * .8); b.rotation.y = k * 1.3; g.add(b); g.userData.keep = true;}
    if (ic === 'cat') {const b = mesh(g, new THREE.SphereGeometry(.17, 12, 10), '#e8923a', 0, .18, 0); b.scale.set(.85, .9, 1.35); mesh(g, new THREE.SphereGeometry(.13, 12, 10), '#e8923a', 0, .36, .2); for (const s of [-1, 1]) {mesh(g, new THREE.ConeGeometry(.045, .09, 4), '#d97a24', s * .07, .48, .2); mesh(g, new THREE.SphereGeometry(.016, 6, 6), '#2a2220', s * .045, .38, .32);} const t = mesh(g, new THREE.CylinderGeometry(.025, .03, .34, 8), '#d97a24', 0, .32, -.25); t.rotation.x = -.5;}
    return g;}
  const ring = new Map(); function spotsOf(x, s) {const k = x.id + ':' + x.steps.indexOf(s); if (ring.has(k)) return ring.get(k); const hx = x.hx ?? x.at[0], hz = x.hz ?? x.at[1], o = []; for (let i = 0; i < s.n; i++) {if (s.at?.[i]) {o.push(free(...s.at[i])); continue;} const a = i / s.n * 2 * PI + x.id.length, r = s.r * (.8 + (i % 2) * .3); let q = null; for (let t = 0; t < 12 && !q; t++) {const rr = r * (1 - t * .07), [px, pz] = [hx + Math.cos(a + t * .12) * rr, hz + Math.sin(a + t * .12) * rr], g = GY(px, pz); if (g > .2 && Math.abs(g - GY(hx, hz)) < 1.6 && !ctx.blocked?.(px, pz, g + .5)) q = [px, pz];} o.push(q || free(hx + Math.cos(a) * 2.2, hz + Math.sin(a) * 2.2));} ring.set(k, o); return o;}
  const sites = new Map(); let todo = {k: '', L: []};
  const kill = g => {root.remove(g); g.traverse(o => {if (o.userData.tex) o.userData.tex.dispose();}); for (const a of g.children) try {a.userData.disposeRig?.();} catch (e) {}};
  function site(x) {if (sites.has(x.id)) return; const [hx, hz] = free(...x.at), y = GY(hx, hz), g = new THREE.Group(); x.hx = hx; x.hz = hz; g.name = 'news_' + x.id; const put = (a, px, pz) => {a.position.set(px, GY(px, pz), pz); a.rotation.y = Math.atan2(hx - px, hz - pz); g.add(a); return a;};
    const me = person(x.npc.look); me.position.set(hx, y, hz); me.rotation.y = -.36; g.add(me); const s = new THREE.Sprite(markM); s.scale.set(.8, .8, 1); s.position.set(hx, y + 2.25 * (x.npc.look.k || 1), hz); g.add(s); g.userData = {me, s, crowd: []};
    CROWD.forEach((l, i) => {const a = 1.93 + [-1.35, -.8, .8, 1.35][i], [px, pz] = free(hx + Math.cos(a) * 2.6, hz + Math.sin(a) * 2.6); if (Math.hypot(px - hx, pz - hz) > 1.2) g.userData.crowd.push(put(person(l), px, pz));});
    const b = strip(x), [bx, bz] = free(hx - Math.cos(1.93) * 1.7, hz - Math.sin(1.93) * 1.7); b.position.set(bx, GY(bx, bz), bz); b.rotation.y = Math.atan2(hx - bx, hz - bz); g.add(b);
    if (x.props) for (let i = 0; i < 3; i++) {const a = 1.93 + [1.75, 2.05, -1.8][i], [px, pz] = free(hx + Math.cos(a) * 1.9, hz + Math.sin(a) * 1.9); if (x.props !== 'balloon') put(thing(x.props, i), px, pz);}
    root.add(g); sites.set(x.id, g);}
  function clearSite(id) {const g = sites.get(id); if (g) {kill(g); sites.delete(id);}}
  function setTodo() {   // 当前这一步要动手的东西、收件的人
    const t = S.task, s = C.step(), p = P(), k = t && s && (s.k === 'each' || s.k === 'go') ? `${t.id}:${t.s}` : '', o = k ? target() : null, near = o && p && Math.hypot(p.x - o.x, p.z - o.z) < SHOW, want = near ? k : '';
    if (want !== todo.k) {for (const q of todo.L) kill(q.g); todo = {k: want, L: []}; if (want) {const x = C.by.get(t.id), L = s.k === 'go' ? [free(...s.at)] : spotsOf(x, s); L.forEach(([px, pz], i) => {const g = s.k === 'go' ? person(CROWD[(t.s + i) % 4]) : thing(s.ic, i); g.position.set(px, GY(px, pz), pz); g.rotation.y = s.k === 'go' && p ? Math.atan2(p.x - px, p.z - pz) : i * 1.7; root.add(g); todo.L.push({g, x: px, z: pz, i});});}}
    if (s?.k === 'each') for (const q of todo.L) q.g.visible = !t.c.includes(q.i) || !!q.g.userData.keep || /cone|rope|balloon|meal/.test(s.ic);}

  // ================= 接活、做活、交活 =================
  const css = document.createElement('style'); css.textContent = `
.xn{--xb:#f1e2cb;--xc:#fffdf7;--xg:#2f6f62}:root[data-tod="night"] .xn{--xb:#46557a;--xc:rgba(255,255,255,.08);--xg:#7fd0bd}
#xnTalk{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:30;width:min(460px,calc(100vw - 24px));box-sizing:border-box;display:none;padding:14px 16px;border-radius:18px;color:var(--ui-ink);font:15px/1.6 var(--ui-font,"Microsoft YaHei",sans-serif)}#xnTalk.on{display:block}#xnTalk small{color:var(--ui-dim)}
.xn .bs{display:flex;flex-wrap:wrap;gap:8px;margin-top:9px}.xn .bs button{border:0;border-radius:999px;min-height:36px;padding:0 15px;background:var(--xb);color:var(--ui-ink);font:700 13.5px var(--ui-font,sans-serif);cursor:pointer}.xn .bs button.m{background:#2f6f62;color:#fff}.xn .bs button:focus-visible{outline:3px solid #4fb3f2}
.xn .hd{text-align:center;padding:4px 0 8px;border-bottom:2px solid var(--xg);margin-bottom:8px}.xn .hd b{display:block;font-size:22px;letter-spacing:4px}.xn .hd small,.xn .it small{color:var(--ui-dim)}
.xn .it{background:var(--xc);border-radius:14px;padding:11px 13px;margin:9px 0;font-size:13.5px;line-height:1.6}.xn .it b.t{display:block;font-size:15.5px;line-height:1.4}.xn .it i{font-style:normal;font-weight:700;font-size:12px;color:#fff;background:#2f6f62;border-radius:6px;padding:1px 7px;margin-right:6px}.xn .it i.f{background:#d9542c}.xn .it.old{opacity:.55}.xn .it img{display:block;width:100%;max-height:150px;object-fit:cover;border-radius:10px;margin-bottom:7px}.xn .it img.np{max-height:none;aspect-ratio:16/9;height:auto;width:calc(100% + 26px);max-width:none;margin:8px -13px 7px;border-radius:8px;background:var(--xb)}
@media(max-width:700px){#xnTalk{bottom:200px}}`; document.head.appendChild(css);
  const talk = document.createElement('div'); talk.id = 'xnTalk'; talk.className = 'panel xn'; talk.setAttribute('role', 'dialog'); document.body.appendChild(talk); let ask = null;
  const closeTalk = () => {ask = null; talk.classList.remove('on'); window.xmUI?.release?.('news');};
  function openTalk(x) {ask = x; window.xmUI?.hold?.('news'); talk.innerHTML = `<b>${esc(x.npc.n)}</b> <small>${esc(x.npc.role)}</small><br>${esc(x.npc.say)}<br><small>报酬 ${yen(x.r.money)} · 信用分 +${x.r.credit}</small><div class="bs"><button class="m" data-xn="yes">接下（F）</button><button data-xn="no">下次再说</button></div>`; talk.classList.add('on');}
  function yes() {const x = ask; closeTalk(); if (!x) return; if (!C.accept(x.id, day(), min())) {toast('接不了', S.task ? '先把手上这件做完' : '这件已经过时了'); return;} save(); toast('接下了 · ' + x.t.split('，')[0], text()); lead(40); redraw();}
  function step(i = null, say = '') {const r = C.advance(i); if (!r) return false; save(); if (r === 'part') toast(text(), '继续'); else if (r === 'next') {toast(say || '好了', '下一步：' + text()); lead(40);} else pay(r); redraw(); return true;}
  function pay({x, money, credit}) {try {localStorage.setItem('xm.credit', JSON.stringify((+JSON.parse(localStorage.getItem('xm.credit') || '0') || 0) + credit));} catch (e) {} ctx.wallet.add(money, '早报 · ' + x.t.split('，')[0]); if (ctx.quests?.banner) ctx.quests.banner('帮忙做完了', x.t.split('，')[0], money, `信用分 +${credit} · ${x.npc.n}：「${x.npc.done}」`); else toast(`做完了 +${yen(money)}`, x.npc.done); ctx.emit?.('news_task_done', {id: x.id, money});}
  ctx.on('photo', () => {const s = C.step(), p = P(); if (s?.k === 'photo' && p && Math.hypot(p.x - s.at[0], p.z - s.at[1]) < 45) step(null, '拍好了');});
  for (const ev of ['job_shift', 'play_done']) ctx.on(ev, v => {const s = C.step(); if (s?.k !== 'ev' || s.ev !== ev || !v || (s.id && v.id !== s.id) || (s.kind && v.kind !== s.kind) || v.practice) return; if (s.win && v.win) S.task.win = true; step(null, s.win && v.win ? `赢了，多拿 ${yen(s.win)}` : '');});

  // ================= 手机「早报」 =================
  let acts = [];
  function phoneHTML() {
    acts = []; const b = (t, f, m = '') => {acts.push(f); return `<button class="${m}" data-xnp="${acts.length - 1}">${t}</button>`;}, d = day(), m = min(), q = S.days[d], L = C.live(d, m), date = ctx.calendar?.text ? ctx.calendar.text(d) : `第 ${d + 1} 天`; if (q) S.read = d;
    const it = (x, f) => {const l = L.find(o => o.x === x), done = S.done[x.id] === d, mine = S.task?.id === x.id, fl = !!f; return `<div class="it${l || mine ? '' : ' old'}"><b class="t"><i class="${fl ? 'f' : ''}">${fl ? '突发' : '城事'}</i>${esc(f?.t || x.t)}</b>${fl ? '' : picOf(x)}${esc(x.body)}<br><small>${esc(x.where)} · ${done ? '已经帮过忙了' : l ? `${fl ? '到' : hm((x.hours?.[0] ?? 7) * 60) + '～'}${fl ? ' ' : ''}${hm(l.end)}` : '已经过去了'}<br>影响：${esc(x.fxt)}</small>${x.steps ? `<br>${mine ? '<b>正在做：</b>' + esc(text()) : `能做：找${esc(x.npc.n)}帮忙，${yen(x.r.money)}`}` : `<br>能做：${esc(x.do)}`}${(l || mine) && !done ? `<div class="bs">${b('带路', () => go(x.id), 'm')}${mine ? b('不做了', () => {C.drop(); save(); toast('放下了', '今天还能再接'); redraw();}) : ''}</div>` : ''}</div>`;};
    let h = `<div class="xn"><div class="hd"><b>鹭岛早报</b><small>${esc(date)}</small></div>`; if (!q) h += '<div class="it">今天的报纸早上 7 点出，等一下再来看。</div>';
    else {for (const f of q.flash.filter(f => f.out).reverse()) h += it(C.by.get(f.id), f); for (const id of q.main) h += it(C.by.get(id)); if (q.brief) h += `<div class="it">${q.brief.k === 'pic' ? `<img alt="你拍的照片" data-pic="${esc(q.brief.id)}" hidden>` : ''}<b class="t"><i>${{wx: '天气', pic: '来图', market: '行情'}[q.brief.k] || '短讯'}</i>${esc(q.brief.t)}</b>${esc(q.brief.b)}</div>`;}
    const o = ctx.playLinks?.press.today(), sent = ctx.playLinks?.press.list().find(p => p.d === d); if (o) h += `<div class="it"><b class="t"><i>收稿</i>今天想要：${esc(o.n)}</b>${sent ? `已经投了，明天给 ${yen(sent.pay)}。拍得更好可以换。` : `${o.dusk ? '傍晚' : '白天'}拍最值钱，¥40～¥80，明早登报给钱。`}<div class="bs">${b('带路', () => nav(o.x, o.z, o.n, '对着它按 K 拍一张', 8))}</div></div>`;
    setTimeout(pic, 0); return h + (ctx.egret?.press()||'') + '</div>';}
  async function pic() {const e = document.querySelector('#gphone [data-pic]'); if (!e || e.src) return; try {const r = await ctx.photo?.get?.(+e.dataset.pic); const u = r && (typeof r === 'string' ? r : r.thumb || r.data || r.url); if (u) {e.src = u; e.hidden = false;}} catch (er) {}}
  ctx.phonePages = Object.assign(ctx.phonePages || {}, {news: {title: '早报', html: phoneHTML}});
  document.getElementById('gphone')?.addEventListener('click', e => {const b = e.target.closest('[data-xnp]'); if (!b) return; e.stopPropagation(); acts[+b.dataset.xnp]?.();});
  talk.addEventListener('click', e => {const b = e.target.closest('[data-xn]'); if (!b) return; e.stopPropagation(); if (b.dataset.xn === 'yes') yes(); else closeTalk();});

  // ================= 每帧 =================
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.style.display = 'none'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; document.body.appendChild(pr); let hit = null, prK = '';
  const show = (a, b = '') => {const k = a ? a + '|' + b : ''; if (k === prK) return; prK = k; pr.style.display = a ? 'flex' : 'none'; if (a) {pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;}};
  (ctx.fTake = ctx.fTake || []).push(() => !!hit || !!ask);
  addEventListener('keydown', e => {if (/^(INPUT|TEXTAREA)$/.test(e.target?.tagName || '')) return; if (ask) {if (e.code === 'KeyF' && !e.repeat) yes(); else if (e.code === 'Escape') closeTalk(); else return; e.preventDefault(); e.stopImmediatePropagation(); return;}
    if (e.code !== 'KeyF' || e.repeat || !hit || mode() !== 'walk' || ctx.cutscene || ctx.phoneUI?.open) return; e.preventDefault(); e.stopImmediatePropagation(); const h = hit; hit = null; show(); if (h.k === 'ask') openTalk(h.x); else if (h.k === 'each') step(h.i); else if (h.k === 'go') step(null, C.step().say); else step();}, true);
  let slow = 0, t = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    t += dt; for (const g of sites.values()) {const u = g.userData; u.s.position.y += Math.sin(t * 2.4) * dt * .08; u.crowd.forEach((a, i) => {a.rotation.z = Math.sin(t * 1.3 + i * 2) * .03;});}
    slow -= dt; if (slow > 0) return; slow = .3; const d = day(), m = min(), p = P(); if (!p) return;
    if (!ctx.cutscene) {if (m >= 420 && !S.days[d]) publish(d); const f = C.dueFlash(d, m); if (f) flash(f); const ty = C.typhoonAlert(d, m); if (ty) flash(ty.x, ty.t);}   /* 打球、看剧情时先不打断 */ const ex = C.expire(d); if (ex) {save(); toast('昨天那件事过去了', ex.t.split('，')[0]); redraw();}
    const L = C.live(d, m).map(q => q.x).filter(x => x.steps && C.opens(x, m) && S.done[x.id] !== d); if (S.task) {const x = C.by.get(S.task.id); if (!L.includes(x)) L.push(x);}
    for (const x of L) if (Math.hypot(p.x - x.at[0], p.z - x.at[1]) < SHOW) site(x); for (const id of [...sites.keys()]) {const x = C.by.get(id), r = Math.hypot(p.x - x.at[0], p.z - x.at[1]); if (r > SHOW + 15 || !L.includes(x) && r > 45) clearSite(id); else sites.get(id).userData.s.visible = L.includes(x) && (!S.task || S.task.id === id && C.step().k === 'back');}
    setTodo(); hit = null; if (ask && (mode() !== 'walk' || Math.hypot(p.x - ask.hx, p.z - ask.hz) > 5)) closeTalk(); if (mode() !== 'walk' || ctx.cutscene || ctx.phoneUI?.open || ask || ctx.trade?.state?.()?.cur) {show(); return;}
    const s = C.step(), lv = y => Math.abs(p.y - y) < 2.5; let bd = 2.4;
    if (s && (s.k === 'each' || s.k === 'go')) for (const q of todo.L) {const r = Math.hypot(p.x - q.x, p.z - q.z); if (r < bd && lv(q.g.position.y) && !(s.k === 'each' && S.task.c.includes(q.i))) {bd = r; hit = {k: s.k, i: q.i};}}
    if (hit) {show(s.k === 'each' ? s.act : `交给${s.who.split(' · ').pop()}`, s.k === 'each' ? `${S.task.c.length}/${s.n}` : s.t); return;}
    for (const x of L) {if (!sites.has(x.id) || Math.hypot(p.x - x.hx, p.z - x.hz) > 2.4 || !lv(GY(x.hx, x.hz))) continue; if (S.task?.id === x.id) {if (s.k === 'back') hit = {k: 'back', x};} else if (!S.task) hit = {k: 'ask', x}; if (hit) break;}
    if (hit) show(hit.k === 'back' ? `交给${hit.x.npc.n}` : `问问${hit.x.npc.n}`, hit.k === 'back' ? '事情办完了' : hit.x.t.split('，')[0]); else show();});
  led(); console.log(`鹭岛早报：${items.length} 条新闻，今天${S.days[day()] ? '已出' : '7 点出'}`);
  return ctx.news = {core: C, today: () => C.live(day(), min()).map(q => q.x), task: () => S.task && {...S.task, text: text()}, go, open: () => {if (!ctx.phoneUI) return; ctx.phoneUI.toggle(true); ctx.phoneUI.page = 'news'; ctx.phoneUI.render();}};
}

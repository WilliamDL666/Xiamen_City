// 生图建模 v782：世茂 3F 餐饮第 ③ 批——「老街烤串」「椰风茶铺」（奶茶 DIY）「八市沙茶面」（自己烫面）
// 店名避开 Codex 中山路打工店「鹭岛茶语」「月华沙茶面」和夜市「阿海烧烤」。质感、玩法、教程跟 mall_food.js 的烤肉、火锅同一套：
// 柜台 + 设备 + 菜单墙 + 店员 + 坐着的客人；「自己做」第一次进店默认出教程小卡片（foodTutorial，Codex 的 ctx.tutorial 好了自动切过去）
// 接口同 makeYakiniku(ctx, H, F, w)：F 店框（原点门面中点、+v 往店里），w = {k, hw, D, name, where, floorY}
import {foodKit, cookMat, patTex, puffs, noiseLoop, blip, doorWatch, receipt, cabinet, menuWall, foodTutorial, soupMat} from './mall_food.js?v=1012';
import {menuUrl, fridge, tableSet, photoMenu, thumbsOf, dishOf, bake} from './food_props.js?v=1012';

const PI = Math.PI;
const rep = (m, x, y) => {const t = m.map; if (t) {t.wrapS = t.wrapT = 1000; t.repeat.set(x, y); t.needsUpdate = true;} return m;};   // 1000 = RepeatWrapping
const lerpC = (T, a, b, t) => new T.Color(a).lerp(new T.Color(b), Math.max(0, Math.min(1, t)));
// 招牌 / 小灯箱画布
function boardTex(H, KT, w, h, bg, fg, a, b = '', k = .9) {
  const c = H.cvs(w, h, (q, W, Hh) => {q.fillStyle = bg; q.fillRect(0, 0, W, Hh); q.strokeStyle = fg; q.globalAlpha = .6; q.lineWidth = Hh * .04; q.strokeRect(Hh * .05, Hh * .05, W - Hh * .1, Hh - Hh * .1); q.globalAlpha = 1;
    q.fillStyle = fg; q.textAlign = 'center'; H.fit(q, a, W * .86, b ? Hh * .42 : Hh * .56, W / 2, b ? Hh * .5 : Hh * .68); if (b) {q.globalAlpha = .8; H.fit(q, b, W * .8, Hh * .2, W / 2, Hh * .82, ''); q.globalAlpha = 1;}});
  return KT.texM(c, k);
}
// 红灯笼（夜市、闽南老店）：灯笼身 + 上下金箍 + 流苏 + 加色光晕
function lantern(F, KT, u, v, y, s = 1) {
  const {M} = KT, red = M('#d8261c', {emissive: '#ff3a1a', emissiveIntensity: .9}), gold = KT.metal('#d9a441', .3, .8);
  F.s(u, y, v, .16 * s, red, 1, .82, 1); F.c(u, v, .07 * s, .07 * s, y + .11 * s, y + .15 * s, gold, 10); F.c(u, v, .07 * s, .07 * s, y - .15 * s, y - .11 * s, gold, 10);
  F.c(u, v, .004, .004, y + .15 * s, y + .45, M('#2a2a2a'), 4); F.c(u, v, .025 * s, .005, y - .32 * s, y - .15 * s, M('#e8b23a'), 6);
}
// 一串：竹签 + n 块（同一份熟度材质）；组内 z 是签子方向（-z 是手柄、朝玩家）
function skewer(T, KT, o, mat) {
  const g = new T.Group(), stick = new T.Mesh(new T.CylinderGeometry(.0028, .0028, .36, 6).rotateX(PI / 2).translate(0, 0, -.03), KT.M('#d9b77e', {roughness: .7}));
  g.add(stick); const n = o.n || 4, gap = o.gap || .042;
  for (let i = 0; i < n; i++) {const m = new T.Mesh(o.g, mat); m.position.set(0, 0, -.02 + (i - (n - 1) / 2) * gap + .05); m.rotation.z = (i % 2) * .4 - .2; if (o.twist) m.rotation.y = i * .7; g.add(m);}
  return g;
}

// ---------- 世茂 3F 入口（mall_food.js 的 makeMallFood 调这个）----------
export function makeMallFood3(ctx, H, out, base) {
  const sf = H.SHOPF;
  try {if (sf.chuanr) out.chuanr = makeChuanr(ctx, H, sf.chuanr.F, Object.assign(base('chuanr'), {name: '老街烤串'}));} catch (e) {console.error('老街烤串', e);}
  try {if (sf.teadiy) out.teadiy = makeTeaDIY(ctx, H, sf.teadiy.F, Object.assign(base('teadiy'), {name: '椰风茶铺'}));} catch (e) {console.error('椰风茶铺', e);}
  try {if (sf.shacha) out.shacha = makeShacha(ctx, H, sf.shacha.F, Object.assign(base('shacha'), {name: '八市沙茶面'}));} catch (e) {console.error('八市沙茶面', e);}
}

// ======================= 老街烤串：冷柜取串，坐下在炭槽上自己烤、翻、撒孜然辣椒 =======================
export function makeChuanr(ctx, H, F, w) {
  const {THREE: T, cvs, blk, ia, standP, sitP, say, buy, at, toL} = H;
  const KT = foodKit(T, ctx.renderer, cvs), {M} = KT;
  const k = w.k, hw = w.hw, D = w.D || 7.6, SHOP = w.name || '老街烤串';
  // 一份两串；t：朝炭那面烤熟要几秒；r0/r1 生（瘦、肥），c0/c1 熟
  const ITEMS = [
    {id: 'yang', pat: 'yangrou', n: '羊肉串', p: 12, t: 12, st: 5, r0: '#b8343c', r1: '#f4e2d8', c0: '#7a3a1c', c1: '#d89a52', g: new T.BoxGeometry(.026, .022, .026), n0: 5, gap: .034, fat: 1},
    {id: 'niu', pat: 'beef', n: '牛肉串', p: 14, t: 11, st: 5, r0: '#a82a32', r1: '#e8c4be', c0: '#5e2e18', c1: '#a8784a', g: new T.BoxGeometry(.028, .02, .028), n0: 5, gap: .034},
    {id: 'chi', pat: 'wing', n: '鸡翅', p: 12, t: 20, st: 6, r0: '#f0d4b8', r1: '#f8e8d4', c0: '#c0762c', c1: '#e2a454', g: new T.CapsuleGeometry(.022, .07, 4, 10).rotateX(PI / 2).scale(1.3, .7, 1), n0: 1, gap: 0, fat: 1},
    {id: 'you', pat: 'shrimp', n: '鱿鱼', p: 15, t: 9, st: 5, r0: '#ece4e8', r1: '#d8c8d8', c0: '#d8823a', c1: '#f0b46a', g: new T.BoxGeometry(.05, .008, .12), n0: 1, gap: 0},
    {id: 'jiu', pat: 'jinzhen', n: '韭菜', p: 6, t: 6, st: 2, r0: '#4f9a3a', r1: '#8cc860', c0: '#3c6a24', c1: '#7a9a3a', g: new T.BoxGeometry(.05, .006, .1), n0: 1, gap: 0},
    {id: 'man', pat: 'cake', n: '馒头片', p: 5, t: 10, st: 4, r0: '#f6f1e6', r1: '#ece4d2', c0: '#d89a4a', c1: '#c08030', g: new T.BoxGeometry(.06, .016, .05), n0: 2, gap: .055},
    {id: 'chang', pat: 'corn', n: '烤肠', p: 8, t: 12, st: 4, r0: '#d86a6a', r1: '#c85858', c0: '#9a3a26', c1: '#b8502e', g: new T.CylinderGeometry(.014, .014, .12, 14).rotateX(PI / 2), n0: 1, gap: 0, fat: 1},
    {id: 'zhen', pat: 'jinzhen', n: '金针菇', p: 6, t: 7, st: 2, r0: '#f2ead2', r1: '#e2d6b4', c0: '#b8803e', c1: '#8a5a26', g: new T.BoxGeometry(.045, .012, .1), n0: 1, gap: 0}];
  const byId = Object.fromEntries(ITEMS.map(o => [o.id, o]));
  for (const o of ITEMS) {o.g.computeBoundingBox(); o.y0 = -o.g.boundingBox.min.y; o.tex = patTex(T, cvs, o.pat); o.mk = 0;}   // 串上不要烤网印
  // ---------- 装修：夜市风——深色砖墙、红灯笼、一串串暖光灯泡、木长桌 ----------
  const brick = (() => {const c = cvs(512, 512, (q, W) => {q.fillStyle = '#3a2620'; q.fillRect(0, 0, W, W); for (let r = 0; r < 16; r++) for (let i = -1; i < 9; i++) {const x = i * 64 + (r % 2) * 32, y = r * 32, l = 40 + Math.random() * 30;
    q.fillStyle = `rgb(${120 + l},${58 + l * .4},${40 + l * .2})`; q.fillRect(x + 2, y + 2, 60, 28);}}); return rep(KT.texM(c, .35), 3.5, 1.2);})();
  const woodT = KT.wood('#6a4428', '#2e1a0e', {r: .55}), floorM = KT.stone('#3a3634'), steel = KT.metal('#d4d7da', .22), iron = KT.metal('#3a3a3e', .35, 1.1);
  const coalM = KT.coal(), soot = M('#0c0a09', {roughness: .9, emissiveIntensity: 0}), blackT = M('#1d1d20', {roughness: .5, emissiveIntensity: .05});
  F.b(0, D / 2 + .1, 2 * hw - .3, .03, D - .2, 0, floorM);
  for (const sg of [-1, 1]) F.pl(sg * (hw - .17), D / 2 + .3, D - .7, 2.3, 1.25, brick, -sg * PI / 2);
  const KD = () => 'skewer';
  photoMenu(H, KT, F, hw, D, SHOP + ' · 自己烤 · 一份两串', ITEMS, '冷柜自取 · 孜然辣椒面免费 · 走时自动结账', 'chuanr', thumbsOf(T, KT, cvs, ITEMS, KD));
  // 天花一串串暖光灯泡 + 红灯笼
  const bulbM = M('#ffe2a0', {emissive: '#ffcf70', emissiveIntensity: 1.6});
  for (const v of [1.6, 3.4, 5.2]) {F.b(0, v, 2 * hw - .6, .006, .006, 2.62, M('#222')); for (let i = 0; i < 9; i++) {const u = -hw + .5 + i * (2 * hw - 1) / 8; F.s(u, 2.56 - Math.sin(i / 8 * PI) * .08, v, .028, bulbM);}}
  // v798：后半间的灯笼原来挂在店中间，正好挡在菜单墙前面——挪到砖墙那侧挂一排（从门口看在菜单右边）
  for (const [u, v] of [[-2.6, 1.2], [-.4, 1.2], [-(hw - .4), 3.2], [-(hw - .4), 4.9], [-(hw - .4), 6.6]]) lantern(F, KT, u, v, 2.25, 1);
  // ---------- 桌子：长条木桌，中间嵌一条炭槽（不锈钢槽壁 + 通红炭块 + 两根架签子的铁条）----------
  const TB = [{u: -1.55, v: 2.55}, {u: -1.55, v: 5.45}], GW = .64, GD = .2, GY = .8, heats = [];
  const lump = new T.IcosahedronGeometry(.018, 0);
  for (const t of TB) {
    for (const e of [-1, 1]) {F.b(t.u + e * (GW / 2 + .45), t.v, .64, .05, .9, .7, woodT); F.b(t.u, t.v + e * (GD / 2 + .23), GW + .26, .05, .3, .7, woodT);}
    F.b(t.u, t.v, 1.6, .55, .62, 0, blackT);
    for (const e of [-1, 1]) {F.b(t.u + e * (GW / 2 + .01), t.v, .02, .16, GD + .04, .6, iron); F.b(t.u, t.v + e * (GD / 2 + .01), GW + .04, .16, .02, .6, iron);}
    F.b(t.u, t.v, GW, .01, GD, .69, soot);
    for (const e of [-1, 1]) F.b(t.u, t.v + e * (GD / 2 + .005), GW + .02, .012, .012, GY - .012, iron);   // 架签子的两根铁条
    for (const sv of [-1, 1]) {F.b(t.u, t.v + sv * .8, 1.6, .42, .36, 0, woodT);}
    blk(k, ...F.p(t.u, t.v), 1.7, 2.3, F.r);
    const LG = F.grp(t.u, t.v, 0, 0);
    const coals = new T.InstancedMesh(lump, coalM, 40), q = new T.Object3D();
    for (let i = 0; i < 40; i++) {q.position.set((Math.random() - .5) * (GW - .04), .71 + Math.random() * .03, (Math.random() - .5) * (GD - .04)); q.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); q.scale.setScalar(.8 + Math.random() * .6); q.updateMatrix(); coals.setMatrixAt(i, q.matrix);}
    LG.add(coals);
    const heat = new T.Mesh(new T.PlaneGeometry(GW, GD).rotateX(-PI / 2), KT.glow('#ff5a10', .9)); heat.position.y = .735; heat.renderOrder = 3; LG.add(heat); heats.push(heat);
  }
  TB.forEach((t, i) => tableSet(H, KT, F, t.u, t.v, .75, {seats: i ? [-1, 1] : [1], dv: .33, du: [-.25, .25], end: -1, half: .8, drinks: ['beer', 'beer']}));   // v790 桌面
  // 玩家桌：不锈钢托盘（生串）、两罐调料（孜然、辣椒面）、签筒、啤酒杯
  const P0 = TB[0], G = F.grp(P0.u, P0.v, 0, 0);
  const tray = new T.Group(); tray.position.set(.66, .752, .02); G.add(tray); tray.add(new T.Mesh(new T.BoxGeometry(.3, .012, .34), KT.metal('#c4c8cc', .25)));
  const jars = [['#8a5a2a', '孜然'], ['#c8321c', '辣椒面']].map(([c], i) => {const j = new T.Group(); j.position.set(-.55, .75, -.28 + i * .12); G.add(j);
    j.add(new T.Mesh(new T.CylinderGeometry(.032, .032, .1, 16).translate(0, .05, 0), M('#f2f0ea', {transparent: true, opacity: .55, roughness: .1})));
    j.add(new T.Mesh(new T.CylinderGeometry(.03, .03, .07, 14).translate(0, .036, 0), M(c, {roughness: .9}))); j.add(new T.Mesh(new T.CylinderGeometry(.034, .034, .02, 16).translate(0, .11, 0), KT.metal('#c8ccd0', .3))); return j;});
  {const cup = new T.Mesh(new T.CylinderGeometry(.04, .034, .14, 16, 1, true).translate(0, .07, 0), M('#f4f0e8', {transparent: true, opacity: .4, roughness: .05, side: T.DoubleSide})); cup.position.set(-.62, .75, .05); G.add(cup);
    const beer = new T.Mesh(new T.CylinderGeometry(.037, .032, .11, 16).translate(0, .055, 0), M('#e8a828', {transparent: true, opacity: .85, emissiveIntensity: .3})); beer.position.copy(cup.position); G.add(beer);
    const foam = new T.Mesh(new T.CylinderGeometry(.039, .037, .02, 16).translate(0, .12, 0), M('#fbf6ea')); foam.position.copy(cup.position); G.add(foam);
    const holder = new T.Mesh(new T.CylinderGeometry(.035, .035, .12, 12, 1, true).translate(0, .06, 0), woodT); holder.position.set(-.45, .75, .28); G.add(holder);
    for (let i = 0; i < 8; i++) {const s = new T.Mesh(new T.CylinderGeometry(.0025, .0025, .3, 4).translate(0, .15, 0), M('#d9b77e')); s.position.set(-.45 + (Math.random() - .5) * .04, .76, .28 + (Math.random() - .5) * .04); s.rotation.set((Math.random() - .5) * .3, 0, (Math.random() - .5) * .3); G.add(s);}}
  // 后桌客人：炭槽上摆着烤着的串（静态）
  {const G2 = F.grp(TB[1].u, TB[1].v, 0, 0); [0, 1, 6, 5, 0].forEach((ii, j) => {const o = ITEMS[ii], m = cookMat(T, o, o.tex, KT.env); m.userData.U.uA.value = .9 + j * .15; m.userData.U.uB.value = .5 + j * .2;
    const s = skewer(T, KT, {g: o.g, n: o.n0, gap: o.gap}, m); s.position.set(-.24 + j * .12, GY + o.y0, 0); G2.add(s);});}
  // ---------- 冷柜、收银台、烤串师傅、客人 ----------
  const CU = hw - .5, CV0 = 2.9, CV1 = 6.9;
  fridge(ctx, H, KT, F, k, CU, CV0, CV1, ITEMS, '冷 柜 自 取 · 一份两串', KD);
  F.b(hw - 1.3, 1.25, 1.4, 1.0, .6, 0, M('#3a2418')); F.b(hw - 1.3, 1.25, 1.5, .05, .7, 1.0, KT.stone('#2e2e30')); F.b(hw - 1.6, 1.2, .3, .22, .25, 1.05, blackT);
  F.pl(hw - 1.3, .93, 1.3, .32, .55, boardTex(H, KT, 512, 128, '#7a1410', '#ffd27a', '扫码 · 走时结账'), 0); blk(k, ...F.p(hw - 1.3, 1.25), 1.6, .9, F.r);
  standP(k, F, hw - 1.3, 1.85, PI, 1, '#7a1410');
  // 门口明档：师傅站在长炭炉后面烤（炉子挨着门口橱窗，路过能看见）
  {const u0 = .9, v0 = 1.05; F.b(u0, v0, 1.5, .8, .5, 0, steel); F.b(u0, v0, 1.4, .02, .3, .801, soot);
    const LG = F.grp(u0, v0, 0, 0), cm = new T.InstancedMesh(lump, coalM, 30), q = new T.Object3D(); for (let i = 0; i < 30; i++) {q.position.set((Math.random() - .5) * 1.3, .81 + Math.random() * .03, (Math.random() - .5) * .25); q.rotation.set(i, i * 2, i * 3); q.updateMatrix(); cm.setMatrixAt(i, q.matrix);} LG.add(cm);
    const ht = new T.Mesh(new T.PlaneGeometry(1.35, .26).rotateX(-PI / 2), KT.glow('#ff5a10', .85)); ht.position.y = .835; ht.renderOrder = 3; LG.add(ht); heats.push(ht);
    for (let i = 0; i < 9; i++) {const o = ITEMS[i % 3 === 2 ? 6 : i % 2], m = cookMat(T, o, o.tex, KT.env); m.userData.U.uA.value = 1.1; m.userData.U.uB.value = .9; const s = skewer(T, KT, {g: o.g, n: o.n0, gap: o.gap}, m); s.position.set(-.6 + i * .15, .86 + o.y0, 0); LG.add(s);}
    F.c(u0, v0 + .05, .3, .2, 1.95, 2.1, steel, 16); F.c(u0, v0 + .05, .08, .08, 2.1, 2.7, steel, 10);
    blk(k, ...F.p(u0, v0), 1.6, .6, F.r); standP(k, F, u0, v0 + .6, PI, 1, '#f4f1ea');}
  {const t = TB[1], Fa = at(...F.p(t.u, t.v - .8), F.r, F.y), Fb = at(...F.p(t.u, t.v + .8), F.r + PI, F.y); sitP(k, Fa, -.4, 0); sitP(k, Fb, .3, 0); sitP(k, Fb, -.4, 0);}
  // ---------- 炭槽上的串（动态）：六个位置，从玩家视角左到右 ----------
  const SL = []; for (let i = 0; i < 6; i++) SL.push(.25 - i * .1);
  const cur = new T.Mesh(new T.RingGeometry(.045, .053, 24).rotateX(-PI / 2), new T.MeshBasicMaterial({color: '#ffd84a', transparent: true, opacity: .9, depthTest: false})); cur.renderOrder = 5; cur.visible = false; G.add(cur);
  const SMK = puffs(T, cvs, G, 40, '#ece8e0', .07), DUST = puffs(T, cvs, G, 30, '#8a5a2a', .02), flare = new T.Mesh(new T.PlaneGeometry(.12, .12).rotateX(-PI / 2), KT.glow('#ffb04a', 0)); flare.position.y = .72; G.add(flare);
  const sizzle = noiseLoop(ctx, 'sizzle');
  const S = {tray: [], grill: Array(6).fill(null), sel: 0, tsel: 0, seated: false, tab: [], ate: 0, burnt: 0, wasted: 0, took: 0, put: 0, flips: 0, ateAll: 0, spice: 0, paid: 0, kick: 0, fl: 0, anim: null};
  const spotM = [M('#6a4220', {roughness: 1}), M('#b8240e', {roughness: 1})], spotG = new T.BoxGeometry(.004, .002, .004);
  const mkPiece = o => {const m = cookMat(T, o, o.tex, KT.env), g = skewer(T, KT, {g: o.g, n: o.n0, gap: o.gap}, m); return {o, m: g, U: m.userData.U, a: 0, b: 0, sp: [0, 0]};};
  const paint = pc => {pc.U.uA.value = pc.a; pc.U.uB.value = pc.b;};
  const trayDraw = () => {while (tray.children.length > 1) tray.remove(tray.children[1]);
    S.tray.slice(0, 12).forEach((id, i) => {const pc = mkPiece(byId[id]); pc.m.position.set(-.12 + (i % 6) * .05, .01 + pc.o.y0 + Math.floor(i / 6) * .03, 0); pc.m.scale.setScalar(.9); tray.add(pc.m);});};
  const trayKinds = () => {const c = {}; for (const id of S.tray) c[id] = (c[id] || 0) + 1; return Object.keys(c).map(id => ({id, n: c[id]}));};
  const lvl = d => d < .35 ? '生' : d < .85 ? '半生' : d < 1.5 ? '熟了' : d < 1.9 ? '有点焦' : '焦了';
  const hudDraw = () => {if (!S.seated) return; const tk = trayKinds(); if (S.tsel >= tk.length) S.tsel = 0;
    const pc = S.grill[S.sel], st = pc ? `${pc.o.n}：朝上${lvl(pc.b)}、朝炭${lvl(pc.a)}${pc.sp[0] ? ' · 孜然' : ''}${pc.sp[1] ? ' · 辣椒' : ''}` : '空位';
    H.hud(`${SHOP} · 第 ${S.sel + 1} 串：${st}`, `托盘：${tk.length ? tk.map((t, i) => (i === S.tsel ? '【' : '') + byId[t.id].n + '×' + t.n + (i === S.tsel ? '】' : '')).join(' ') : '空（去冷柜取）'} · ←→ 选位置 · Q/E 换串 · 空格 放上/翻面 · Z 孜然 · X 辣椒 · R 吃 · F 起身`);};
  const put = () => {const s = S.sel, pc = S.grill[s];
    if (pc) {[pc.a, pc.b] = [pc.b, pc.a]; paint(pc); pc.flip = .32; S.flips++; S.kick = .5; say(`翻面：${pc.o.n}`, `朝上那面${lvl(pc.b)}`); return;}
    const tk = trayKinds(); if (!tk.length) {say('托盘是空的', '去右边冷柜取串（按 F）'); return;}
    if (S.tsel >= tk.length) S.tsel = 0; const id = tk[S.tsel].id; S.tray.splice(S.tray.indexOf(id), 1); trayDraw();
    const p = mkPiece(byId[id]); paint(p); p.m.position.set(SL[s], GY + p.o.y0, 0); G.add(p.m); S.grill[s] = p; S.kick = 1; S.put++; blip(ctx, 180, .03, .2, 'sawtooth');};
  const spice = i => {const pc = S.grill[S.sel]; if (!pc) {say('这个位置是空的', '先放一串上去'); return;} if (pc.sp[i] >= 3) {say(i ? '辣椒面够了' : '孜然够了', '撒多了也不好吃'); return;}
    pc.sp[i]++; S.spice++; const j = jars[i]; j.userData.t = .4;
    for (let n = 0; n < 8; n++) {const d = new T.Mesh(spotG, spotM[i]); const o = pc.o, len = (o.n0 - 1) * o.gap + .05; d.position.set((Math.random() - .5) * .03, o.y0 + .001, -.02 + .05 + (Math.random() - .5) * len); pc.m.add(d);
      DUST.emit(SL[S.sel] + (Math.random() - .5) * .03, GY + .12, (Math.random() - .5) * .06, {a: .5, vy: -.25, life: .5});}
    say(i ? '撒了一把辣椒面' : '撒了一把孜然', i ? '红彤彤的，香辣' : '孜然一撒，夜市的味道就出来了');};
  const eat = () => {const s = S.sel, pc = S.grill[s]; if (!pc) {say('这个位置是空的', '选一串烤着的再按 R'); return;}
    const lo = Math.min(pc.a, pc.b), hi = Math.max(pc.a, pc.b);
    if (lo < .85) {say(`${pc.o.n}还没熟`, lo === pc.a ? '朝炭那面还要烤一会儿' : '朝上那面还是生的，翻个面（空格）'); return;}
    G.remove(pc.m); S.grill[s] = null; let k2 = 1, m;
    if (hi > 1.9) {k2 = .3; m = ['烤焦了，有点苦', '下次早点翻']; S.burnt++;} else if (lo >= 1 && hi <= 1.5) {k2 = 1.2; m = ['外焦里嫩，刚刚好', '一口一串，香'];} else m = ['熟了，挺香', '再嫩一点更好'];
    const sp = (pc.sp[0] ? 1 : 0) + (pc.sp[1] ? 1 : 0); if (sp && hi <= 1.9) {k2 += .1 * sp; m[1] = sp === 2 ? '孜然加辣椒，夜市就是这个味' : pc.sp[0] ? '孜然香' : '香辣过瘾';}
    S.ateAll++; S.ate++;
    const r = buy({n: '烤串·' + pc.o.n, p: 0, st: Math.round(pc.o.st * k2), kind: 'food', id: 'cr_' + pc.o.id, d: (w.where || '') + ' ' + SHOP + '，自己烤的'});
    say(`吃了一串${pc.o.n}`, m.join(' · ') + (r && r.gain ? ` · 体力 +${r.gain}` : '')); blip(ctx, 880);};
  const keyFn = e => {const c = e.code, m = /^(?:Digit|Numpad)([1-6])$/.exec(c);
    if (c === 'KeyF' || c === 'Escape') {stand(); return true;}
    if (m) S.sel = +m[1] - 1; else if (c === 'ArrowLeft') S.sel = Math.max(0, S.sel - 1); else if (c === 'ArrowRight') S.sel = Math.min(5, S.sel + 1);
    else if (c === 'KeyQ') S.tsel = Math.max(0, S.tsel - 1); else if (c === 'KeyE') S.tsel = S.tsel + 1 >= trayKinds().length ? 0 : S.tsel + 1;
    else if (c === 'Space') put(); else if (c === 'KeyR') eat(); else if (c === 'KeyZ') spice(0); else if (c === 'KeyX') spice(1);
    else if (/^Key[WASD]$/.test(c) || c === 'ArrowUp' || c === 'ArrowDown') return true; else return false;
    hudDraw(); return true;};
  function stand() {S.seated = false; cur.visible = false; H.setGame(null); H.getUp();}
  const sitDown = () => {const [lx, lz] = F.p(P0.u, P0.v - .62), [ox, oz] = F.p(P0.u + 1.15, P0.v - 1.05), [fx, fz] = [Math.sin(F.r), Math.cos(F.r)];
    H.seat(k, lx, lz, -.5, [fx, fz], [ox, oz], 'sit', {pitch: -.55}); S.seated = true; cur.visible = true; H.setGame({kind: 'chuanr', S, key: keyFn}); hudDraw();
    if (!S.tray.length && !S.grill.some(Boolean)) say('先去冷柜取串', '右边那排亮灯的冷柜，按 F');};
  const take = o => {if (S.tray.length >= 16) {say('托盘放不下了', '先烤一些吃掉'); return;}
    const r = buy({n: SHOP + '·' + o.n, p: o.p, where: w.where}); if (!r.ok) return;
    S.tray.push(o.id, o.id); S.tab.push({n: o.n, p: o.p}); S.took++; trayDraw(); say(`取了一份${o.n}`, `¥${o.p} · 托盘里 ${S.tray.length} 串 · 回桌子按 F 坐下烤`); blip(ctx, 740);};
  ia(k, F, CU - .9, (CV0 + CV1) / 2, 2.2, () => ['取串', '冷柜自取 · 一份两串 · 按份计价'],
    () => H.openMenu('冷柜 · 选一份（两串）', ITEMS.map(o => ({n: o.n, art:menuUrl('chuanr',o.id), sub: `¥${o.p} / 两串`, act: () => take(o)})), `托盘里 ${S.tray.length} 串 · 钱当场付，走时出小票`));
  ia(k, F, P0.u + .4, P0.v - 1.0, 1.6, () => ['坐下烤串', S.tray.length ? `托盘里 ${S.tray.length} 串` : '先去冷柜取串'], sitDown);
  ia(k, F, hw - 1.3, 1.9, 1.4, () => ['问问店员', '收银台'], () => say('店员：欢迎光临', '串在右边冷柜自己拿，一份两串；孜然、辣椒面桌上有；走的时候给您出小票'));
  ia(k, F, .9, 1.7, 1.0, () => ['看师傅烤串', '门口明档'], () => say('师傅：烤串要勤翻', '朝炭那面先熟，翻过来再烤；快好了撒孜然，香味才出得来'));
  function checkout() {
    const left = S.grill.filter(Boolean).length; S.wasted += left; S.grill.forEach((pc, i) => {if (pc) {G.remove(pc.m); S.grill[i] = null;}});
    if (!S.tab.length) return;
    receipt(ctx, H, w, SHOP, S.tab, `吃了 ${S.ate} 串${S.burnt ? ` · 烤焦 ${S.burnt} 串` : ''}${S.wasted ? ` · 炉上剩 ${S.wasted} 串没吃` : ''}${S.tray.length ? ` · 托盘剩 ${S.tray.length} 串` : ''}`);
    S.tab = []; S.ate = 0; S.burnt = 0; S.wasted = 0; S.tray = []; trayDraw(); S.paid++;
  }
  const door = doorWatch(ctx, F, w, toL, checkout);
  const TUT = foodTutorial(ctx, 'chuanr', SHOP, [
    {t: '去冷柜取串', x: '右边亮灯的冷柜，走过去按 F，选一份（两串）。按份当场付钱。', k: ['F'], ok: () => S.took > 0},
    {t: '回桌边坐下', x: '走到前面那张炭槽桌旁，按 F 坐下，镜头会对着炭槽。', k: ['F'], ok: () => S.seated || S.put > 0},
    {t: '把串架到炭槽上', x: '←→ 或 1～6 选位置（黄圈），Q / E 换托盘里的串，按空格架上去。', k: ['←→', 'Q', 'E', '空格'], ok: () => S.put > 0},
    {t: '朝炭那面熟了就翻', x: '看顶上的提示「朝炭熟了」，选中那串按空格翻面。别等太久，会焦。', k: ['空格'], ok: () => S.flips > 0},
    {t: '撒孜然、辣椒面', x: '快熟的时候按 Z 撒孜然、X 撒辣椒面，吃的时候回体力更多。', k: ['Z', 'X'], ok: () => S.spice > 0, opt: true},
    {t: '两面都熟了就吃', x: '两面都是「熟了」，按 R 吃。生的不让吃，焦的苦、回体力少。', k: ['R'], ok: () => S.ateAll > 0},
    {t: '吃完走出店门', x: '起身（F）走出店门，会自动结账，弹出小票。', k: ['F'], ok: () => S.paid > 0}],
    () => door.inside || S.seated);
  const hood = new T.Vector3(0, 1.6, 0);
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt, .1);
    const inside = door.tick(S.seated); TUT.tick(dt);
    const n = S.grill.filter(Boolean).length;
    sizzle.set(inside && n ? Math.min(.08, .02 + n * .01 + S.kick * .05) : 0);
    {const fl = Math.sin(performance.now() / 240) * .15 + Math.random() * .1; if (inside) {coalM.emissiveIntensity = 1.6 + fl; for (const h of heats) h.material.opacity = .85 + fl;}}
    for (const j of jars) if (j.userData.t > 0) {j.userData.t -= dt; const e = Math.max(0, j.userData.t) / .4; j.position.y = .75 + Math.sin(e * PI) * .12; j.rotation.z = Math.sin(e * PI * 6) * .5 * e;} else {j.position.y = .75; j.rotation.z = 0;}
    DUST.tick(dt, ctx.camera);
    if (!n && !S.seated && !SMK.any()) return;
    S.kick = Math.max(0, S.kick - dt * 1.5);
    let fat = 0;
    for (const pc of S.grill) if (pc) {pc.a += dt / pc.o.t; pc.b += dt / (pc.o.t * 7); paint(pc); if (pc.o.fat && pc.a > .3 && pc.a < 1.8) fat++;
      if (pc.flip > 0) {pc.flip -= dt; const k2 = Math.min(1, (.32 - pc.flip) / .32); pc.m.rotation.z = k2 * PI * 2; pc.m.position.y = GY + pc.o.y0 + Math.sin(k2 * PI) * .03;} else {pc.m.rotation.z = 0; pc.m.position.y = GY + pc.o.y0;}}
    if (n && Math.random() < dt * (3 + n * 1.2 + S.kick * 12)) {const ids = S.grill.map((p, j) => p ? j : -1).filter(j => j >= 0), s = ids[Math.floor(Math.random() * ids.length)], pc = S.grill[s], burn = Math.max(pc.a, pc.b) > 1.8;
      SMK.emit(SL[s] + (Math.random() - .5) * .04, GY + .05, (Math.random() - .5) * .1, {a: burn ? .32 : .16, color: burn ? '#6a625a' : '#efebe2', vy: .35, life: 2.2, to: hood});}
    SMK.tick(dt, ctx.camera);
    S.fl -= dt; if (fat && Math.random() < dt * fat * .6) {S.fl = .35; const ids = S.grill.map((p, j) => p && p.o.fat ? j : -1).filter(j => j >= 0); flare.position.set(SL[ids[Math.floor(Math.random() * ids.length)]], .72, 0);}
    flare.material.opacity = Math.max(0, S.fl) * 2;
    if (S.seated) {cur.position.set(SL[S.sel], GY + .05, .11); cur.material.opacity = .65 + Math.sin(performance.now() / 160) * .25; hudDraw();}
  });
  return {S, ITEMS, take, sitDown, stand, put, eat, spice, checkout, F, TB, G, TUT};
}

// ======================= 椰风茶铺：前台拿杯，DIY 吧台自己做——小料、冰、茶、奶、糖浆，封口摇匀 =======================
export function makeTeaDIY(ctx, H, F, w) {
  const {THREE: T, cvs, blk, ia, standP, sitP, say, buy, at, toL} = H;
  const KT = foodKit(T, ctx.renderer, cvs), {M, texM} = KT;
  const k = w.k, hw = w.hw, D = w.D || 7.6, SHOP = w.name || '椰风茶铺';
  const TEAL = '#2f8f8a', TEAL2 = '#bfe6e0';
  const TOPS = [{id: 'pearl', n: '珍珠', c: '#3a2216', sh: 's'}, {id: 'coco', n: '椰果', c: '#f4f2e4', sh: 'b', a: .75}, {id: 'taro', n: '芋圆', c: '#9a7ab8', sh: 's', c2: '#e8a84a'}, {id: 'pud', n: '布丁', c: '#f2c84a', sh: 'b'}];
  const TEAS = [{id: 'black', n: '红茶', c: '#8a3a12'}, {id: 'green', n: '茉莉绿茶', c: '#c8b84a'}, {id: 'oolong', n: '乌龙', c: '#b0661e'}];
  const CUPS = [{id: 'm', n: '中杯', p: 12, s: 1, st: 12}, {id: 'l', n: '大杯', p: 15, s: 1.15, st: 16}];
  const MILK = '#f2ead8';
  // ---------- 装修：浅木地板、白墙 + 海浪色带、前台、后场设备、菜单灯箱 ----------
  F.b(0, D / 2 + .1, 2 * hw - .3, .03, D - .2, 0, KT.wood('#d8c4a0', '#a88a60', {planks: 6, rx: 3, ry: 5, r: .45, ei: .55}));
  const wave = KT.texM(cvs(512, 256, (q, W, Hh) => {q.fillStyle = '#f7f5f0'; q.fillRect(0, 0, W, Hh); q.fillStyle = TEAL2; q.fillRect(0, Hh * .62, W, Hh * .38);
    q.strokeStyle = TEAL; q.lineWidth = 6; for (let r = 0; r < 3; r++) {q.beginPath(); for (let x = 0; x <= W; x += 8) q.lineTo(x, Hh * (.6 + r * .1) + Math.sin(x / W * PI * 6 + r) * 8); q.stroke();}}), .4);
  for (const sg of [-1, 1]) F.pl(sg * (hw - .17), D / 2 + .3, D - .7, 1.2, .62, wave, -sg * PI / 2);
  const quartz = KT.stone('#f2efe8'), steel = KT.metal('#d4d7da', .22), white = M('#fbfaf7', {roughness: .35}), teal = M(TEAL, {roughness: .5, emissiveIntensity: .15}), glass = M('#e8f4f6', {transparent: true, opacity: .28, roughness: .05, depthWrite: false});
  // 菜单灯箱（后墙）：v790 换成带图位的（没图时用杯子模型现拍的小图）
  {const MI = [{id: 'yefeng', n: '椰风奶茶', p: 12, c: '#d9b48c', top: '#3a2216'}, {id: 'wulong', n: '乌龙鲜奶', p: 14, c: '#c89a6a'}, {id: 'moli', n: '茉莉绿茶', p: 10, c: '#d8cc6a'},
      {id: 'hongcha', n: '红茶拿铁', p: 14, c: '#b07a52', top: '#f4f2e4'}, {id: 'zhenzhu', n: '加 珍珠 / 椰果', p: 2, c: '#e2c8a0', top: '#3a2216'}, {id: 'yuyuan', n: '加 芋圆 / 布丁', p: 2, c: '#e8d8bc', top: '#9a7aa8'}];
    photoMenu(H, KT, F, hw, D, SHOP + ' · 自己摇一杯', MI, '前台拿杯 · 左边 DIY 吧台自己加料 · 两勺小料以内免费', 'teadiy', thumbsOf(T, KT, cvs, MI, () => 'cup'), {bg: '#f7f5f0', gold: TEAL, ink: '#2b2a33', line: TEAL, board: TEAL});}
  // 前台（右半边，挨着门口）：石英台面、海浪色前脸、收银机、杯塔；后场一排设备
  const fu = hw - 1.6;
  F.b(fu, 1.7, 2.6, 1.02, .6, 0, teal); F.b(fu, 1.7, 2.7, .05, .7, 1.02, quartz); F.pl(fu, 1.39, 1.6, .4, .6, boardTex(H, KT, 512, 128, TEAL, '#ffffff', SHOP, 'YEFENG TEA'), 0);
  F.b(fu + .8, 1.75, .32, .25, .26, 1.07, M('#2b2b30')); F.pl(fu + .8, 1.61, .26, .15, 1.22, M('#9ad8f0', {emissive: '#9ad8f0', emissiveIntensity: .8}), PI);
  for (let i = 0; i < 6; i++) F.c(fu - .7, 1.75, .045, .038, 1.07 + i * .025, 1.22 + i * .025, glass, 14);
  blk(k, ...F.p(fu, 1.7), 2.8, .8, F.r);
  F.b(fu, 3.05, 2.8, .95, .6, 0, white); F.b(fu, 3.05, 2.9, .04, .66, .95, quartz); blk(k, ...F.p(fu, 3.05), 2.9, .7, F.r);
  for (let i = 0; i < 3; i++) {const u = fu - 1.0 + i * .42; F.c(u, 3.1, .13, .13, .99, 1.48, steel, 20); F.c(u, 3.1, .135, .135, 1.48, 1.52, KT.metal('#9aa0a6', .3), 20); F.pl(u, 2.96, .16, .1, 1.25, M(TEAS[i].c, {emissiveIntensity: .4}), PI); F.b(u, 2.93, .03, .03, .08, 1.05, steel);}
  F.b(fu + .55, 3.1, .36, .5, .4, .99, M('#e9ecee', {roughness: .3})); F.b(fu + .55, 3.0, .2, .1, .2, 1.36, M('#2b2b30'));   // 封口机
  F.b(fu + 1.05, 3.1, .3, .4, .35, .99, M('#3a3a40')); F.c(fu + 1.05, 3.0, .05, .05, 1.39, 1.55, M('#c8ccd0'), 12);       // 摇摇机
  F.b(fu, 3.36, 2.8, .55, .05, 1.6, white); for (let i = 0; i < 8; i++) F.c(fu - 1.2 + i * .34, 3.3, .04, .04, 1.62, 1.72, M(['#f2c84a', '#9a7ab8', '#3a2216', '#f4f2e4'][i % 4], {emissiveIntensity: .2}), 12);   // 搁板上的料罐
  standP(k, F, fu + .2, 2.35, PI, 1, TEAL); standP(k, F, fu - .8, 2.55, 0, 1, '#f4f1ea');
  // 座位：三张小圆桌 + 客人
  for (const [u, v] of [[1.0, 5.3], [2.7, 6.3], [-1.7, 6.4]]) {F.c(u, v, .3, .3, .72, .75, white, 20); F.c(u, v, .03, .03, 0, .72, steel, 8); F.c(u, v, .18, .18, 0, .02, steel, 14); blk(k, ...F.p(u, v), .7, .7, F.r);
    F.c(u + .1, v - .05, .04, .034, .75, .88, glass, 12); F.c(u + .1, v - .05, .036, .031, .75, .85, M('#c8945a'), 12);
    tableSet(H, KT, F, u, v, .75, {seats: [], end: -1, half: .13, tc: TEAL});}
  for (const [u, v] of [[1.0, 4.75], [2.7, 6.9], [-1.7, 5.85]]) {F.c(u, v, .19, .19, .42, .47, KT.wood('#d8c4a0', '#a88a60', {r: .5}), 18); F.c(u, v, .025, .025, 0, .42, steel, 8); F.c(u, v, .15, .15, 0, .015, steel, 14);}
  // 吊灯（奶白玻璃球）、绿植、侧墙霓虹字
  for (const [u, v] of [[1.0, 4.75], [2.7, 6.9], [-1.7, 5.85]]) {F.c(u, v, .004, .004, 2.05, 2.6, M('#222'), 4); F.s(u, 1.95, v, .14, M('#fff4dc', {emissiveIntensity: 1.1, roughness: .2}));}
  const plantM = M('#3f8a4a', {roughness: .7}), potM = KT.glaze('#e8e2d6');
  for (const [u, v] of [[hw - .45, 6.95], [-hw + .45, 6.95], [hw - .45, .55]]) {F.c(u, v, .16, .12, 0, .38, potM, 16); for (let i = 0; i < 7; i++) F.s(u + Math.cos(i * 2.4) * .1, .55 + (i % 3) * .14, v + Math.sin(i * 2.4) * .1, .13, plantM, 1, 1.25, .8);}
  F.pl(hw - .19, 5.2, 1.6, .5, 1.9, texM(cvs(512, 160, (q, W, Hh) => {q.fillStyle = '#123a38'; q.fillRect(0, 0, W, Hh); q.shadowColor = '#7ff6ea'; q.shadowBlur = 18; q.fillStyle = '#d8fffa'; q.textAlign = 'center'; q.font = `bold 84px ${H.FONT}`; q.fillText('摇一杯椰风', W / 2, 112);}), .9), -PI / 2);
  sitP(k, at(...F.p(1.0, 4.75), F.r, F.y), 0, 0); sitP(k, at(...F.p(2.7, 6.9), F.r + PI, F.y), 0, 0); sitP(k, at(...F.p(-1.7, 5.85), F.r, F.y), 0, 0);
  // ---------- DIY 吧台（左墙）：组内 x 沿吧台（屏幕左 = +x）、+z 朝墙；玩家站在 -z 那边 ----------
  const BU = -hw + .5, BV = 3.6, Gd = F.grp(BU, BV, 0, -PI / 2), BY = .95;
  const gb = (x, y, z, sx, sy, sz, m, par = Gd) => {const o = new T.Mesh(new T.BoxGeometry(sx, sy, sz), m); o.position.set(x, y, z); par.add(o); return o;};
  const gc = (x, y, z, r0, r1, h, m, n = 16, par = Gd, open = false) => {const o = new T.Mesh(new T.CylinderGeometry(r0, r1, h, n, 1, open), m); o.position.set(x, y + h / 2, z); par.add(o); return o;};
  gb(0, BY / 2, .02, 1.75, BY, .55, teal); gb(0, BY + .02, .02, 1.82, .04, .6, quartz); gb(0, BY + .3, .3, 1.82, .6, .02, M(TEAL2, {roughness: .3}));
  gb(0, BY + .045, -.16, 1.7, .01, .16, KT.metal('#b8bcc0', .3));   // 滴水槽（杯子在上面滑）
  F.pl(BU + .02, BV, 1.3, .36, 1.75, boardTex(H, KT, 512, 144, TEAL, '#ffffff', 'DIY · 自己摇一杯', '小料 → 冰 → 茶 → 奶 → 糖 → 封口'), PI / 2);
  blk(k, ...F.p(BU, BV), .7, 1.85, F.r);
  const XS = [.62, .37, .12, -.13, -.38, -.62], NAMES = ['小料', '冰', '茶', '鲜奶', '糖浆', '封口摇匀'];
  // 0 小料：v798 一个不锈钢分格料盘（四格：珍珠、椰果、芋圆、布丁），每格堆成小山 + 一把小勺 + 前沿标签；整盘按材质合并
  const binX = i => .74 - i * .085, sphG = new T.SphereGeometry(.0065, 8, 6), boxG = new T.BoxGeometry(.011, .011, .011), pudG = new T.BoxGeometry(.016, .013, .016);
  {const tg = new T.Group(); Gd.add(tg); const cx = (binX(0) + binX(3)) / 2, TW = .35, TZ = .1, TD = .135, y0 = BY + .04, rimH = .05;
    gb(cx, y0 + .004, TZ, TW, .008, TD, steel, tg);   // 盘底
    for (const sz of [-1, 1]) gb(cx, y0 + rimH / 2, TZ + sz * (TD / 2 - .003), TW, rimH, .006, steel, tg);   // 前后沿
    for (const sx of [-1, 1]) gb(cx + sx * (TW / 2 - .003), y0 + rimH / 2, TZ, .006, rimH, TD, steel, tg);   // 左右沿
    for (let i = 0; i < 3; i++) gb(binX(i) - .0425, y0 + rimH / 2 - .004, TZ, .004, rimH - .008, TD - .01, steel, tg);   // 隔板
    gb(cx, y0 + rimH + .002, TZ - TD / 2 + .003, TW + .004, .004, .012, steel, tg);   // 前沿卷边
    const BED = {pearl: '#24140c', coco: '#ece4c4', taro: '#7a5f96', pud: '#d9a62e'}, scoop = KT.metal('#c9cdd1', .18);
    TOPS.forEach((t, i) => {const x0 = binX(i), hx = .036, hz = TD / 2 - .012;
      gb(x0, y0 + .022, TZ, hx * 2 + .004, .028, hz * 2 + .006, M(BED[t.id], {roughness: t.id === 'pearl' ? .2 : .5}), tg);   // 底下垫满，看着是满满一格
      const m = M(t.c, {roughness: t.id === 'pearl' ? .12 : t.id === 'coco' ? .15 : .4, transparent: !!t.a, opacity: t.a || 1}), m2 = t.c2 ? M(t.c2, {roughness: .4}) : m;
      const n = t.id === 'pud' ? 34 : 70, G = t.id === 'pud' ? pudG : t.sh === 's' ? sphG : boxG;
      for (let j = 0; j < n; j++) {const u = (Math.random() * 2 - 1), w = (Math.random() * 2 - 1), dome = (1 - u * u * .7) * (1 - w * w * .6);
        const o = new T.Mesh(G, j % 2 && t.c2 ? m2 : m); o.position.set(x0 + u * hx, y0 + .036 + dome * .022 + Math.random() * .004, TZ + w * hz);
        if (t.sh !== 's') o.rotation.set(Math.random() * .6, Math.random() * PI, Math.random() * .6); else if (t.id === 'taro') o.scale.set(1.15, .8, 1.15);
        tg.add(o);}
      const sp = new T.Group(); sp.position.set(x0 + .016, y0 + .062, TZ + .012); sp.rotation.set(-.95, .25, 0); tg.add(sp);   // 小勺：勺头埋在料里，柄斜靠后沿
      const bowl = new T.Mesh(new T.SphereGeometry(.011, 10, 6, 0, PI * 2, PI / 2, PI / 2), scoop); bowl.scale.set(1, .55, 1.25); sp.add(bowl);
      const hd = new T.Mesh(new T.CylinderGeometry(.0028, .0028, .1, 6), scoop); hd.position.set(0, .05, .006); sp.add(hd);
      const cv = document.createElement('canvas'); cv.width = 160; cv.height = 56; const g = cv.getContext('2d');
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 160, 56); g.fillStyle = t.c2 || t.c; g.fillRect(0, 0, 14, 56); g.fillStyle = TEAL; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t.n, 86, 30);
      const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; const lb = new T.Mesh(new T.PlaneGeometry(.07, .0245), new T.MeshBasicMaterial({map: tx}));
      lb.position.set(x0, y0 + rimH * .55, TZ - TD / 2 - .0005); lb.rotation.y = PI; Gd.add(lb);});   // 标签朝客人（-z）
    const out = bake(T, tg); Gd.remove(tg); Gd.add(out);}
  const binSel = new T.Mesh(new T.RingGeometry(.05, .056, 4, 1).rotateX(-PI / 2).rotateY(PI / 4), new T.MeshBasicMaterial({color: '#ffd84a', depthTest: false, transparent: true})); binSel.renderOrder = 5; Gd.add(binSel);
  // 1 冰：冰桶
  gc(XS[1], BY + .02, .1, .07, .065, .1, steel, 18, Gd, true); const iceM = M('#eef8fb', {transparent: true, opacity: .55, roughness: .05}), iceG = new T.BoxGeometry(.014, .014, .014);
  for (let j = 0; j < 12; j++) {const o = new T.Mesh(iceG, iceM); o.position.set(XS[1] + (Math.random() - .5) * .09, BY + .1, .1 + (Math.random() - .5) * .09); o.rotation.set(j, j * 2, 0); Gd.add(o);}
  // 2 茶：三个小茶桶（带龙头）
  const urns = TEAS.map((t, i) => {const x = XS[2] + (i - 1) * .1; gc(x, BY + .02, .12, .045, .045, .2, steel, 16); gb(x, BY + .14, .074, .05, .04, .005, M(t.c, {emissiveIntensity: .4})); gb(x, BY + .09, .06, .012, .012, .04, steel); return x;});
  const teaSel = new T.Mesh(new T.RingGeometry(.05, .056, 24).rotateX(-PI / 2), binSel.material); teaSel.renderOrder = 5; Gd.add(teaSel);
  // 3 鲜奶：奶壶；4 糖浆：压嘴瓶；5 封口机
  gc(XS[3], BY + .02, .08, .045, .05, .12, M('#ffffff', {roughness: .2})); gb(XS[3], BY + .1, .03, .02, .03, .02, M('#ffffff'));
  gc(XS[4], BY + .02, .1, .035, .035, .13, M('#8a4a1a', {transparent: true, opacity: .8, roughness: .1})); gc(XS[4], BY + .15, .1, .008, .008, .05, M('#2b2b30'));
  const pumpHead = gb(XS[4], BY + .205, .085, .012, .012, .05, M('#2b2b30'));
  gb(XS[5], BY + .02 + .14, .12, .16, .28, .18, M('#e9ecee', {roughness: .3})); const press = gb(XS[5], BY + .25, .03, .1, .04, .1, M('#2b2b30'));
  gc(XS[5] - .1, BY + .02, .14, .03, .03, .14, M('#f4f2ea'), 12);
  // ---------- 杯子（动态）：透明杯 + 小料 + 冰 + 茶 + 奶层 + 封口膜 + 吸管 ----------
  const cupG = new T.Group(); cupG.visible = false; Gd.add(cupG);
  const CH = .15, R0 = .037, R1 = .047, rAt = y => R0 + (R1 - R0) * y / CH;
  {const wall = new T.Mesh(new T.CylinderGeometry(R1, R0, CH, 24, 1, true).translate(0, CH / 2, 0), M('#f2f8fa', {transparent: true, opacity: .22, roughness: .05, depthWrite: false})); wall.renderOrder = 4; cupG.add(wall);}   // 杯壁最后画，免得挡住里面
  cupG.add(new T.Mesh(new T.CylinderGeometry(R0, R0, .003, 24).translate(0, .0035, 0), M('#f2f8fa', {transparent: true, opacity: .35})));
  const liqM = M(TEAS[0].c, {transparent: true, opacity: .62, roughness: .2, depthWrite: false}), liq = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 24).translate(0, .5, 0), liqM); liq.renderOrder = 2; cupG.add(liq);   // 茶汤半透，看得见珍珠和冰
  const milkM = M(MILK, {roughness: .3}), milkL = new T.Mesh(liq.geometry, milkM); milkL.renderOrder = 3; cupG.add(milkL);
  const topS = new T.InstancedMesh(sphG, M('#ffffff', {roughness: .2}), 60), topB = new T.InstancedMesh(boxG, M('#ffffff', {transparent: true, opacity: .85, roughness: .3}), 40);
  const iceI = new T.InstancedMesh(new T.BoxGeometry(.016, .016, .016), iceM, 15); for (const m of [topS, topB, iceI]) {m.count = 0; m.frustumCulled = false; cupG.add(m);}
  const film = new T.Mesh(new T.CircleGeometry(R1 - .001, 28).rotateX(-PI / 2), texM(cvs(128, 128, (q, W) => {q.fillStyle = '#f7f5f0'; q.fillRect(0, 0, W, W); q.strokeStyle = TEAL; q.lineWidth = 6; q.beginPath(); for (let x = 0; x <= W; x += 6) q.lineTo(x, W / 2 + Math.sin(x / W * PI * 4) * 12); q.stroke(); q.fillStyle = TEAL; q.font = `bold 22px ${H.FONT}`; q.textAlign = 'center'; q.fillText('椰风', W / 2, W * .82);}), .6));
  film.position.y = CH; film.visible = false; cupG.add(film);
  const straw = new T.Mesh(new T.CylinderGeometry(.0055, .0055, .22, 10).translate(0, .11, 0), M('#f08aa8')); straw.position.set(.012, CH - .08, 0); straw.rotation.z = -.15; straw.visible = false; cupG.add(straw);
  const stream = new T.Mesh(new T.CylinderGeometry(.0035, .0035, 1, 6).translate(0, -.5, 0), M('#ffffff', {transparent: true, opacity: .9})); stream.visible = false; Gd.add(stream);
  const spill = new T.Mesh(new T.CircleGeometry(.08, 20).rotateX(-PI / 2), M('#a8642a', {transparent: true, opacity: .7, roughness: .1})); spill.visible = false; Gd.add(spill);
  const cur = new T.Mesh(new T.RingGeometry(.06, .068, 28).rotateX(-PI / 2), new T.MeshBasicMaterial({color: '#ffd84a', depthTest: false, transparent: true})); cur.renderOrder = 5; cur.visible = false; Gd.add(cur);
  const S = {cups: [], cup: null, st: 0, tsel: 0, tea: 0, seated: false, pour: null, tab: [], made: 0, drank: 0, paid: 0, bought: 0, mv: null, press: 0, shakeT: 0, top: 0, ice: 0, poured: 0, milked: 0, mixedAll: 0};
  const C = () => S.cup;
  const fill = c => c.tv + c.teaL + c.milkL + c.ice * .018;   // 占杯子多少（0～1）
  const draw = () => {const c = C(); cupG.visible = !!c; if (!c) return; cupG.scale.setScalar(c.s);
    const qo = new T.Object3D(); let iS = 0, iB = 0; c.items.forEach((t, j) => {const o = TOPS.find(x => x.id === t.id), y = .006 + t.h * CH, r = rAt(y) - .009;
      qo.position.set(Math.cos(t.a) * r * t.r, y, Math.sin(t.a) * r * t.r); qo.rotation.set(j, j * 1.7, 0); qo.updateMatrix(); const col = new T.Color(t.alt && o.c2 ? o.c2 : o.c);
      if (o.sh === 's' && iS < 60) {topS.setMatrixAt(iS, qo.matrix); topS.setColorAt(iS, col); iS++;} else if (o.sh === 'b' && iB < 40) {topB.setMatrixAt(iB, qo.matrix); topB.setColorAt(iB, col); iB++;}});
    topS.count = iS; topB.count = iB; for (const m of [topS, topB]) {m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;}
    const lq = c.teaL + c.milkL, tl = Math.min(1, fill(c)) * CH;   // 液面高度
    const mixed = c.mixed, liqTop = mixed ? tl : Math.min(tl, (c.tv + c.teaL + c.ice * .018) * CH);
    liq.visible = lq > .005; liq.scale.set(rAt(liqTop / 2) - .0012, Math.max(.001, liqTop), rAt(liqTop / 2) - .0012);
    const tc = TEAS[c.tea >= 0 ? c.tea : 0].c; liqM.color.copy(mixed && c.milkL ? lerpC(T, tc, MILK, Math.min(.85, c.milkL / Math.max(.01, lq) * 1.6)) : c.teaL ? new T.Color(tc) : new T.Color(MILK));
    milkL.visible = !mixed && c.milkL > .005 && c.teaL > .005; if (milkL.visible) {const h0 = liqTop, h1 = tl; milkL.position.y = h0; milkL.scale.set(rAt((h0 + h1) / 2) - .0012, Math.max(.001, h1 - h0), rAt((h0 + h1) / 2) - .0012);}
    let n = 0; for (let j = 0; j < c.ice && n < 15; j++, n++) {const y = lq > .05 ? Math.max(.01, tl - .012 - (j % 3) * .012) : .01 + c.tv * CH + Math.floor(j / 4) * .015, a = j * 2.4, r = rAt(y) - .012;
      qo.position.set(Math.cos(a) * r * .7, y, Math.sin(a) * r * .7); qo.rotation.set(j, j * .7, j * 1.3); qo.updateMatrix(); iceI.setMatrixAt(n, qo.matrix);}
    iceI.count = n; iceI.instanceMatrix.needsUpdate = true; film.visible = c.sealed; straw.visible = !!c.drink;};
  const hudDraw = () => {if (!S.seated) return; const c = C();
    const at0 = `${NAMES[S.st]}${S.st === 0 ? '：' + TOPS[S.tsel].n : S.st === 2 ? '：' + TEAS[S.tea].n : ''}`;
    const info = c ? `杯里：${c.items.length ? [...new Set(c.items.map(t => TOPS.find(o => o.id === t.id).n))].join('、') : '没小料'} · 冰 ${c.ice} 块 · ${c.teaL > .01 ? TEAS[c.tea].n + Math.round(c.teaL * 100) + '%' : '没茶'}${c.milkL > .01 ? ' · 奶 ' + Math.round(c.milkL * 100) + '%' : ''} · 糖 ${c.sugar} 泵 · 满 ${Math.round(fill(c) * 100)}%${c.sealed ? (c.mixed ? ' · 摇匀了' : ` · 已封口，摇 ${c.shake}/6`) : ''}` : (S.cups.length ? '杯子放上去了' : '没杯子：去前台拿杯');
    H.hud(`${SHOP} · DIY · 现在在【${at0}】`, `${info} · ←→ 换工位 · Q/E 换料/换茶 · 空格 加（倒茶倒奶要按住）· R 喝 · F 离开`);};
  const newCup = () => {if (S.cup || !S.cups.length) return false; const z = S.cups.shift(); S.cup = {size: z.id, s: z.s, st: z.st, items: [], tv: 0, ice: 0, tea: -1, teaL: 0, milkL: 0, sugar: 0, sealed: false, shake: 0, mixed: false, spilt: false, scoops: 0}; cupG.position.set(XS[S.st], BY + .05, -.12); draw(); return true;};
  const move = d => {const n = Math.max(0, Math.min(5, S.st + d)); if (n === S.st) return; S.st = n; if (S.cup) S.mv = {t: 0, from: cupG.position.x, to: XS[n]}; blip(ctx, 520, .02, .08);};
  const act = () => {const c = C(); if (!c) {if (!newCup()) say('还没有杯子', '先去前台拿杯（中杯 ¥12、大杯 ¥15）'); return;}
    if (S.mv) return;
    if (c.sealed && S.st !== 5) {say('已经封口了', '到封口机那里连按空格摇匀，然后 R 喝'); return;}
    if (S.st === 0) {if (c.scoops >= 4) {say('小料够多了', '再加就没地方装茶了'); return;} c.scoops++; S.top++; const o = TOPS[S.tsel];
      for (let j = 0; j < 9; j++) c.items.push({id: o.id, a: Math.random() * 6.28, r: Math.sqrt(Math.random()), h: c.tv + Math.random() * .05, alt: j % 2});
      c.tv += .06; if (c.scoops > 2) S.tab.push({n: '加料·' + o.n, p: 2}); say(`舀了一勺${o.n}`, c.scoops > 2 ? '第三勺起每勺 +¥2' : `两勺以内免费（第 ${c.scoops} 勺）`); blip(ctx, 300, .03, .1);}
    else if (S.st === 1) {if (c.ice >= 12) {say('冰塞满了', '多冰就到这儿'); return;} c.ice += 3; S.ice++; say(c.ice <= 3 ? '少冰' : c.ice <= 6 ? '正常冰' : '多冰', `杯里 ${c.ice} 块冰`); blip(ctx, 1400, .02, .06, 'triangle');}
    else if (S.st === 4) {if (c.sugar >= 5) {say('糖浆已经五泵了', '再甜就齁了'); return;} c.sugar++; pumpHead.userData.t = .25; say(`压了一泵糖浆（${c.sugar} 泵）`, ['', '微糖', '三分糖', '半糖', '七分糖', '全糖'][c.sugar]);}
    else if (S.st === 5) {if (!c.sealed) {if (c.teaL + c.milkL < .1) {say('杯里还没东西', '先倒茶'); return;} S.press = .45; setTimeout(() => {c.sealed = true; draw(); say('封好口了', '连按空格摇一摇（摇 6 下）'); blip(ctx, 220, .05, .2, 'square');}, 220); return;}
      if (c.mixed) {say('已经摇匀了', '按 R 插吸管喝'); return;} c.shake++; S.shakeT = .3; if (c.shake >= 6) {c.mixed = true; S.mixedAll++; say('摇匀了', '奶和茶混在一起了 · 按 R 喝');}}
    draw();};
  const drink = () => {const c = C(); if (!c) {say('手上没有杯子', '去前台拿杯'); return;} if (!c.sealed || !c.mixed) {say('还没封口摇匀', '移到最右边的封口机，空格封口，再连按空格摇'); return;}
    c.drink = true; draw(); const lq = c.teaL + c.milkL, f = fill(c), mr = c.milkL / Math.max(.01, lq); let k2 = 1; const m = [];
    if (c.spilt) {k2 -= .25; m.push('洒了一点');} if (f < .7) {k2 -= .2; m.push('没装满');} else if (f <= 1.0) {k2 += .1; m.push('刚好一满杯');}
    if (c.teaL < .05) {k2 -= .3; m.push('几乎是一杯奶');} else if (c.milkL > .02 && mr >= .2 && mr <= .5) {k2 += .2; m.push('奶茶比例正好');} else if (!c.milkL) m.push('纯茶，清爽');
    if (c.sugar >= 1 && c.sugar <= 3) {k2 += .1; m.push(['', '微糖', '三分糖', '半糖'][c.sugar]);} else if (c.sugar >= 5) m.push('有点齁'); else if (!c.sugar) m.push('无糖');
    if (c.scoops) {k2 += .1; m.push('料很足');} if (c.ice >= 3 && c.ice <= 6) m.push('冰刚好');
    const r = buy({n: '奶茶·自己摇的', p: 0, st: Math.round(c.st * Math.max(.3, k2)), kind: 'food', id: 'tea2', d: (w.where || '') + ' ' + SHOP + '，DIY 自己摇的'}); S.drank++; S.made++;
    say(k2 >= 1.3 ? '好喝！比店员做的还好' : k2 >= 1 ? '不错，挺好喝' : '能喝……下次再调调', m.join(' · ') + (r && r.gain ? ` · 体力 +${r.gain}` : '')); blip(ctx, 880);
    setTimeout(() => {S.cup = null; cupG.visible = false; spill.visible = false; if (S.cups.length) say('还有杯子', '空格放下一个杯子'); hudDraw();}, 1200);};
  const keyFn = e => {const c = e.code;
    if (c === 'KeyF' || c === 'Escape') {stand(); return true;}
    if (c === 'ArrowLeft') move(-1); else if (c === 'ArrowRight') move(1); else if (/^(?:Digit|Numpad)[1-6]$/.test(c)) move(+c.slice(-1) - 1 - S.st);
    else if (c === 'KeyQ' || c === 'KeyE') {const d = c === 'KeyQ' ? -1 : 1; if (S.st === 0) S.tsel = (S.tsel + d + 4) % 4; else if (S.st === 2) S.tea = (S.tea + d + 3) % 3; else say('这个工位不用换', S.st === 1 ? '空格加冰' : '空格');}
    else if (c === 'Space') {if (e.repeat) return true; const cp = C();
      if ((S.st === 2 || S.st === 3) && cp && !cp.sealed && !S.mv) {if (S.st === 2 && cp.tea >= 0 && cp.tea !== S.tea && cp.teaL > .02) {say('杯里已经是' + TEAS[cp.tea].n, '一杯只放一种茶'); return true;} if (S.st === 2) cp.tea = S.tea; S.pour = S.st === 2 ? 'tea' : 'milk';}
      else act();}
    else if (c === 'KeyR') drink(); else if (/^Key[WASD]$/.test(c) || c === 'ArrowUp' || c === 'ArrowDown') return true; else return false;
    hudDraw(); return true;};
  addEventListener('keyup', e => {if (e.code === 'Space' && S.pour) {S.pour = null; stream.visible = false; hudDraw();}});
  function stand() {S.seated = false; S.pour = null; stream.visible = false; cur.visible = false; H.setGame(null); H.getUp();}
  const sitDown = () => {const [lx, lz] = F.p(BU + .68, BV), [ox, oz] = F.p(BU + 1.4, BV), [a, b] = F.p(BU, BV), [c, d] = F.p(BU + 1, BV);
    H.seat(k, lx, lz, 0, [a - c, b - d], [ox, oz], 'sit', {pitch: -.62}); S.seated = true; cur.visible = true; H.setGame({kind: 'teadiy', S, stream, fill:()=>C()?fill(C()):0, key: keyFn});
    if (!S.cup) newCup(); hudDraw(); if (!S.cup) say('还没有杯子', '先去前台拿杯');};
  const takeCup = z => {if (S.cups.length + (S.cup ? 1 : 0) >= 2) {say('手上已经有两个杯子了', '先做完再拿'); return;}
    const r = buy({n: SHOP + '·' + z.n, p: z.p, where: w.where}); if (!r.ok) return; S.cups.push(z); S.tab.push({n: 'DIY ' + z.n, p: z.p}); S.bought++; say(`拿了一个${z.n}`, `¥${z.p} · 去左边 DIY 吧台按 F`); blip(ctx, 740);};
  ia(k, F, fu, 1.15, 1.5, () => ['点单拿杯', 'DIY 自己摇 · 中杯 ¥12 / 大杯 ¥15'], () => H.openMenu('椰风茶铺 · 拿一个杯子', CUPS.map(z => ({n: z.n, art:menuUrl('teadiy',z.id), sub: `¥${z.p} · 两勺小料以内免费`, act: () => takeCup(z)})), '拿了杯子去左边 DIY 吧台自己做'));
  ia(k, F, BU + 1.0, BV, 1.3, () => ['站到 DIY 吧台', S.cup || S.cups.length ? '小料 → 冰 → 茶 → 奶 → 糖 → 封口' : '先去前台拿杯'], sitDown);
  ia(k, F, fu - .6, 1.15, 1.0, () => ['问问店员', '前台'], () => say('店员：你好呀', '在前台拿杯子，去左边吧台自己加料；茶和奶按住空格倒，别倒太满哦'));
  function checkout() {if (S.cup && !S.cup.drink) {S.cup = null; cupG.visible = false;} S.cups = [];
    if (!S.tab.length) return; receipt(ctx, H, w, SHOP, S.tab, `自己摇了 ${S.made} 杯`); S.tab = []; S.made = 0; S.paid++;}
  const door = doorWatch(ctx, F, w, toL, checkout);
  const TUT = foodTutorial(ctx, 'teadiy', SHOP, [
    {t: '前台拿杯', x: '门口右手边的前台，按 F 选中杯或大杯，当场付钱。', k: ['F'], ok: () => S.bought > 0},
    {t: '站到 DIY 吧台', x: '左边墙那条海浪色吧台，走过去按 F，杯子会放到最左边的小料盒前。', k: ['F'], ok: () => S.seated},
    {t: '加小料', x: '在【小料】工位，Q / E 选珍珠、椰果、芋圆、布丁，按空格舀一勺。两勺以内免费。', k: ['Q', 'E', '空格'], ok: () => S.top > 0, opt: true},
    {t: '加冰', x: '→ 移到【冰】，按空格加三块冰。可以不加。', k: ['→', '空格'], ok: () => S.ice > 0, opt: true},
    {t: '倒茶', x: '→ 移到【茶】，Q / E 选红茶、绿茶、乌龙，按住空格倒，松手停。看顶上「满 %」，别倒太满。', k: ['→', 'Q', 'E', '按住空格'], ok: () => S.poured > .15},
    {t: '加奶', x: '→ 移到【鲜奶】，按住空格倒一点奶。奶占三成左右最好喝。', k: ['→', '按住空格'], ok: () => S.milked > .03, opt: true},
    {t: '封口摇匀', x: '移到最右边【封口摇匀】，空格封口，再连按空格摇 6 下。', k: ['→', '空格'], ok: () => S.mixedAll > 0},
    {t: '插吸管喝', x: '按 R 喝。比例、甜度、满不满都会影响回多少体力。', k: ['R'], ok: () => S.drank > 0},
    {t: '走出店门', x: '按 F 离开吧台，走出店门自动结账，弹出小票。', k: ['F'], ok: () => S.paid > 0}],
    () => door.inside || S.seated);
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt, .1); door.tick(S.seated); TUT.tick(dt);
    if (!S.seated && !S.cup) return;
    const c = C();
    if (S.mv) {S.mv.t += dt / .25; const e = Math.min(1, S.mv.t); cupG.position.x = S.mv.from + (S.mv.to - S.mv.from) * e * e * (3 - 2 * e); if (S.mv.t >= 1) S.mv = null;}
    if (S.pour && c && !S.mv) {const d = dt * .2; if (S.pour === 'tea') {c.teaL += d; S.poured += d;} else {c.milkL += d; S.milked += d;}
      if (fill(c) > 1.02 && !c.spilt) {c.spilt = true; spill.visible = true; spill.position.set(cupG.position.x, BY + .053, -.12); spill.material.color.set(S.pour === 'tea' ? TEAS[c.tea].c : MILK); say('倒满了，洒出来了', '松开空格！');}
      if (fill(c) > 1.08) {S.pour = null; stream.visible = false;}
      if (S.pour) {const x = S.st === 2 ? urns[S.tea] : XS[3], top = S.st === 2 ? BY + .1 : BY + .16, bot = BY + .05 + Math.min(1, fill(c)) * CH * c.s; stream.visible = true; stream.position.set(S.st === 2 ? x : x + .03, top, S.st === 2 ? .06 - .09 : -.04); stream.scale.y = Math.max(.01, top - bot);
        stream.material.color.set(S.pour === 'tea' ? TEAS[c.tea].c : MILK); cupG.position.z = S.st === 2 ? -.03 : -.08;}
      draw(); hudDraw();} else if (!S.mv) cupG.position.z += (-.12 - cupG.position.z) * Math.min(1, dt * 8);
    if (S.press > 0) {S.press -= dt; press.position.y = BY + .25 - Math.sin(Math.max(0, S.press) / .45 * PI) * .09;}
    if (pumpHead.userData.t > 0) {pumpHead.userData.t -= dt; pumpHead.position.y = BY + .205 - Math.sin(Math.max(0, pumpHead.userData.t) / .25 * PI) * .03;}
    if (S.shakeT > 0) {S.shakeT -= dt; cupG.position.y = BY + .05 + Math.abs(Math.sin(S.shakeT * 30)) * .05; cupG.rotation.z = Math.sin(S.shakeT * 40) * .3;} else {cupG.position.y = BY + .05; cupG.rotation.z = 0;}
    if (c && c.drink) {cupG.position.y += .0; }
    if (S.seated) {cur.position.set(XS[S.st], BY + .051, -.12); cur.material.opacity = .65 + Math.sin(performance.now() / 160) * .25;
      binSel.visible = S.st === 0; binSel.position.set(binX(S.tsel), BY + .105, .1); teaSel.visible = S.st === 2; teaSel.position.set(urns[S.tea], BY + .23, .12);} else {binSel.visible = teaSel.visible = false;}
  });
  return {S, TOPS, TEAS, CUPS, takeCup, sitDown, stand, act, drink, move, keyFn, checkout, F, Gd, TUT};
}

// ======================= 八市沙茶面：玻璃柜选面和料，自助烫面台用竹篓一样样烫，浇沙茶汤 =======================
export function makeShacha(ctx, H, F, w) {
  const {THREE: T, cvs, blk, ia, standP, sitP, say, buy, at, toL} = H;
  const KT = foodKit(T, ctx.renderer, cvs), {M, texM} = KT;
  const k = w.k, hw = w.hw, D = w.D || 7.6, SHOP = w.name || '八市沙茶面';
  const RED = '#8a1c14', GOLD = '#f2c46a';
  // t：烫熟要几秒（超过 1.6 倍就老了）；r 生的颜色，c 熟的颜色
  const NOOD = [{id: 'jian', n: '碱面', p: 8, t: 8, st: 10, r: '#e8c860', c: '#f0cf68', nd: 1}, {id: 'mifen', n: '米粉', p: 8, t: 6, st: 9, r: '#f4f0e4', c: '#fbf8f0', nd: 1}, {id: 'mianxian', n: '面线', p: 8, t: 3, st: 9, r: '#f2ecd8', c: '#f8f4e8', nd: 1}];
  const TOPS = [
    {id: 'dachang', n: '大肠', p: 6, t: 4, st: 4, r: '#e8b4a4', c: '#c88a62', g: () => new T.TorusGeometry(.013, .007, 6, 12)},
    {id: 'youyu', n: '鱿鱼', p: 6, t: 3, st: 4, r: '#ece4e8', c: '#f6e2d0', g: () => new T.TorusGeometry(.016, .005, 5, 12, PI * 1.4)},
    {id: 'zhugan', n: '猪肝', p: 5, t: 3, st: 4, r: '#7a1e22', c: '#6a3a2a', g: () => new T.BoxGeometry(.035, .006, .025)},
    {id: 'yaxue', n: '鸭血', p: 4, t: 4, st: 3, r: '#5a0e12', c: '#4a1a18', g: () => new T.BoxGeometry(.02, .016, .02)},
    {id: 'dougan', n: '豆干', p: 3, t: 4, st: 3, r: '#c89a5a', c: '#b8864a', g: () => new T.BoxGeometry(.03, .01, .022)},
    {id: 'xiaren', n: '虾仁', p: 7, t: 3, st: 4, r: '#c8c0c8', c: '#f08a5a', g: () => new T.TorusGeometry(.011, .006, 6, 12, PI * 1.3)},
    {id: 'shourou', n: '瘦肉片', p: 5, t: 4, st: 4, r: '#d46a6e', c: '#c8a088', g: () => new T.BoxGeometry(.035, .004, .025)},
    {id: 'yuwan', n: '鱼丸', p: 5, t: 6, st: 4, r: '#f2eee4', c: '#fbf8f0', g: () => new T.SphereGeometry(.012, 12, 8)},
    {id: 'haili', n: '海蛎', p: 7, t: 2, st: 4, r: '#bcb8ac', c: '#d8d0c0', g: () => new T.SphereGeometry(.013, 10, 6).scale(1.3, .5, 1)}];
  const ALL = [...NOOD, ...TOPS], byId = Object.fromEntries(ALL.map(o => [o.id, o]));
  for (const o of TOPS) {o.geo = o.g();} for (const o of ALL) {o.r0 = o.r; o.c1 = o.c;}
  // ---------- 装修：红砖墙、白瓷砖墙裙、红地砖、木桌长凳、挂木牌菜单、红灯笼 ----------
  F.b(0, D / 2 + .1, 2 * hw - .3, .03, D - .2, 0, rep(KT.texM(cvs(512, 512, (q, W) => {for (let r = 0; r < 8; r++) for (let i = 0; i < 8; i++) {const l = Math.random() * 18; q.fillStyle = `rgb(${150 + l},${70 + l * .5},${52 + l * .3})`; q.fillRect(i * 64 + 2, r * 64 + 2, 60, 60);} q.fillStyle = '#e8dccc'; for (let i = 0; i <= 8; i++) {q.fillRect(i * 64 - 1, 0, 3, W); q.fillRect(0, i * 64 - 1, W, 3);}}), .3), 3.4, 3.2));
  const wallT = rep(KT.texM(cvs(512, 512, (q, W) => {q.fillStyle = "#9a3a2a"; q.fillRect(0, 0, W, W); for (let r = 0; r < 16; r++) for (let i = -1; i < 9; i++) {const l = Math.random() * 30; q.fillStyle = `rgb(${160 + l},${68 + l * .4},${48 + l * .2})`; q.fillRect(i * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28);}
    q.fillStyle = '#f4f1ea'; q.fillRect(0, W * .62, W, W * .38); q.strokeStyle = '#d8d2c4'; q.lineWidth = 2; for (let y = W * .62; y < W; y += 24) {q.beginPath(); q.moveTo(0, y); q.lineTo(W, y); q.stroke();} for (let x = 0; x < W; x += 24) {q.beginPath(); q.moveTo(x, W * .62); q.lineTo(x, W); q.stroke();}}), .35), 3, 1);
  for (const sg of [-1, 1]) F.pl(sg * (hw - .17), D / 2 + .3, D - .7, 2.5, 1.25, wallT, -sg * PI / 2);
  {const MI = [...NOOD.slice(0, 1), ...TOPS.slice(0, 9)].map(o => Object.assign({}, o, {id: o.nd ? 'mian' : o.id, n: o.nd ? '沙茶面（含汤）' : o.n}));
    photoMenu(H, KT, F, hw, D, SHOP + ' · 自己烫 · 按料计价', MI, '玻璃柜选料 · 左边自助烫面台 · 面线米粉同价 · 葱花醋免费 · 走时结账', 'shacha', thumbsOf(T, KT, cvs, MI, o => o.nd ? 'noodle' : 'pan'), {bg: '#3a0e08', board: '#5a1a10'});}
  const woodT = KT.wood('#7a4a2a', '#3a1e0e', {r: .5, coat: .5}), steel = KT.metal('#d4d7da', .22), quartz = KT.stone('#e8e4dc'), cream = KT.glaze('#f4efe4'), glass = M('#e8f4f6', {transparent: true, opacity: .25, roughness: .05, depthWrite: false});
  const plaque = (u, v, t) => F.pl(u, v, .22, .7, 2.05, texM(cvs(96, 320, (q, W, Hh) => {q.fillStyle = '#5a2a14'; q.fillRect(0, 0, W, Hh); q.fillStyle = RED; q.fillRect(6, 6, W - 12, Hh - 12); q.fillStyle = GOLD; q.textAlign = 'center'; q.font = `bold 42px ${H.FONT}`; [...t].forEach((ch, i) => q.fillText(ch, W / 2, 60 + i * 52));}), .7), PI);
  // 前台明档（右半边）：玻璃料柜 + 大汤锅（沙茶汤）+ 煮面锅，老板娘站后面
  const fu = hw - 1.6, US = new T.Vector3(), UT = {value: 0};
  F.b(fu, 1.7, 2.6, .95, .6, 0, M(RED, {roughness: .6, emissiveIntensity: .15})); F.b(fu, 1.7, 2.7, .05, .7, .95, quartz);
  F.pl(fu, 1.39, 1.8, .36, .55, boardTex(H, KT, 640, 128, RED, GOLD, SHOP, '老 汤 · 现 烫'), 0);
  {const cu = fu - .45, cv = 1.7; F.b(cu, cv, 1.4, .3, .5, 1.0, glass); F.b(cu, cv, 1.42, .015, .52, 1.3, steel);
    // v790：一格一种料，不锈钢方盒装满，玻璃前沿贴价签；柜里一条灯带
    const tmp = new T.Group(); TOPS.forEach((o, i) => {const row = i < 5 ? 1 : 0, col = row ? i : i - 5, u = cu - .56 + col * .28, v = cv - .11 + row * .2;
      const d = dishOf(T, KT, cvs, o, 'pan'); d.scale.set(1.55, 1.1, 1.35); d.position.set(u, 1.0, v); tmp.add(d);
      F.pl(u, cv - .253, .12, .05, row ? 1.255 : 1.04, KT.texM(cvs(192, 80, (q, W, Hh) => {q.fillStyle = '#fbfaf6'; q.fillRect(0, 0, W, Hh); q.fillStyle = '#c8281c'; q.fillRect(0, 0, W, 12); q.fillStyle = '#222'; q.textAlign = 'center'; H.fit(q, o.n + ' ¥' + o.p, W * .92, 40, W / 2, 58);}), .3), PI);});
    const gB = F.grp(0, 0, 0, 0); for (const me of [...bake(T, tmp).children]) gB.add(me);
    F.b(cu, cv + .2, 1.36, .01, .01, 1.28, M('#ffffff', {emissive: '#ffffff', emissiveIntensity: 1.5}));}
  const soupR = soupMat(T, KT.env, true, UT), soupW = soupMat(T, KT.env, false, UT);
  {const u = fu + .55, v = 2.95; F.c(u, v, .26, .24, .95, 1.3, steel, 24); const s = F.c(u, v, .24, .24, 1.25, 1.252, soupR, 28); F.c(u, v, .26, .26, 1.3, 1.31, KT.metal('#9aa0a6', .3), 24);
    F.c(fu + 1.15, 2.95, .22, .2, .95, 1.25, steel, 22); F.c(fu + 1.15, 2.95, .2, .2, 1.2, 1.202, soupW, 24);}
  F.b(fu + .7, 2.95, 1.6, .95, .6, 0, M('#d8d4cc', {roughness: .4})); blk(k, ...F.p(fu, 1.7), 2.8, .8, F.r); blk(k, ...F.p(fu + .7, 2.95), 1.7, .7, F.r);
  standP(k, F, fu + .55, 2.45, PI, 1, '#f4f1ea');
  ['沙茶面', '大肠', '鱿鱼', '猪肝'].forEach((t, i) => plaque(fu - 1.0 + i * .45, 3.32, t));
  F.b(fu + .05, 3.4, 2.7, 2.35, .08, 0, woodT); F.b(fu + .05, 3.35, 2.7, .1, .04, 2.25, M(RED)); blk(k, ...F.p(fu + .05, 3.4), 2.7, .12, F.r);   // 明档后墙（木隔断），木牌挂在上面
  // v798：中后部两盏原来挡住菜单墙，挪到右墙（木隔断、红布幡那侧）两盏，从门口看在菜单左边
  for (const [u, v] of [[-1.0, 1.0], [hw - .35, 4.3], [hw - .35, 6.4]]) lantern(F, KT, u, v, 2.3, 1.1);
  // 座位：三张方木桌 + 长凳，桌上有吃剩的面
  for (const [u, v] of [[1.4, 5.2], [2.9, 6.5], [-1.0, 6.5]]) {F.b(u, v, .8, .04, .8, .72, woodT); for (const e of [-1, 1]) for (const f of [-1, 1]) F.b(u + e * .34, v + f * .34, .05, .72, .05, 0, woodT);
    for (const e of [-1, 1]) F.b(u, v + e * .6, .8, .42, .24, 0, woodT); blk(k, ...F.p(u, v), .9, 1.4, F.r);
    F.c(u + .1, v, .09, .05, .76, .83, cream, 18); F.c(u + .1, v, .08, .08, .81, .812, soupR, 18);
    tableSet(H, KT, F, u, v, .76, {seats: [-1, 1], dv: .25, du: [-.15], end: 1, half: .28});}
  sitP(k, at(...F.p(1.4, 4.6), F.r, F.y), 0, 0); sitP(k, at(...F.p(2.9, 7.1), F.r + PI, F.y), .2, 0); sitP(k, at(...F.p(-1.0, 5.9), F.r, F.y), 0, 0);
  // ---------- 自助烫面台（左墙）：左边一锅开水 + 竹篓，中间碗，右边沙茶汤锅；组内 x 屏幕左 = +x，+z 朝墙 ----------
  const BU = -hw + .5, BV = 3.4, Gd = F.grp(BU, BV, 0, -PI / 2), BY = .9;
  const gb = (x, y, z, sx, sy, sz, m, par = Gd) => {const o = new T.Mesh(new T.BoxGeometry(sx, sy, sz), m); o.position.set(x, y, z); par.add(o); return o;};
  const gc = (x, y, z, r0, r1, h, m, n = 16, par = Gd, open = false) => {const o = new T.Mesh(new T.CylinderGeometry(r0, r1, h, n, 1, open), m); o.position.set(x, y + h / 2, z); par.add(o); return o;};
  gb(0, BY / 2, .02, 1.6, BY, .55, steel); gb(0, BY + .015, .02, 1.66, .03, .6, quartz); gb(0, BY + .35, .3, 1.66, .7, .02, M('#f4f1ea', {roughness: .3}));
  F.pl(BU + .02, BV, 1.2, .34, 1.78, boardTex(H, KT, 512, 144, RED, GOLD, '自助烫面台', '竹篓下锅 → 捞起 → 浇汤'), PI / 2);
  blk(k, ...F.p(BU, BV), .7, 1.7, F.r);
  const WX = .42, SX = -.42, PY = BY + .03;
  gc(WX, PY, .05, .17, .16, .24, steel, 26, Gd, true); gc(WX, PY, .05, .16, .16, .005, M('#2a2a2a'), 20); const water = new T.Mesh(new T.CircleGeometry(.16, 26).rotateX(-PI / 2), soupW); water.position.set(WX, PY + .2, .05); Gd.add(water);
  gc(SX, PY, .05, .15, .14, .22, steel, 26, Gd, true); const soup = new T.Mesh(new T.CircleGeometry(.145, 26).rotateX(-PI / 2), soupR); soup.position.set(SX, PY + .18, .05); Gd.add(soup);
  for (const x of [WX, SX]) {const ring = new T.Mesh(new T.TorusGeometry(x === WX ? .17 : .15, .006, 6, 32).rotateX(PI / 2), KT.metal('#9aa0a6', .3)); ring.position.set(x, PY + (x === WX ? .24 : .22), .05); Gd.add(ring);}
  const ladle = new T.Group(); ladle.add(new T.Mesh(new T.SphereGeometry(.04, 12, 8, 0, PI * 2, PI / 2, PI / 2), steel)); const lh = new T.Mesh(new T.CylinderGeometry(.005, .005, .3, 6), steel); lh.position.set(0, .14, .06); lh.rotation.x = -.5; ladle.add(lh);
  ladle.position.set(SX - .05, PY + .22, .1); Gd.add(ladle); const LADLE0 = ladle.position.clone();
  // 竹篓：篓身 + 长柄；烫的东西放在篓里
  const bamboo = M('#c8a060', {roughness: .7, side: T.DoubleSide}), str = new T.Group(); str.add(new T.Mesh(new T.CylinderGeometry(.06, .045, .09, 14, 1, true).translate(0, .045, 0), bamboo));
  str.add(new T.Mesh(new T.CircleGeometry(.045, 14).rotateX(PI / 2), bamboo)); const sh = new T.Mesh(new T.BoxGeometry(.012, .012, .32), M('#8a6a3a')); sh.position.set(0, .09, -.18); sh.rotation.x = .4; str.add(sh);
  const inStr = new T.Group(); inStr.position.y = .02; str.add(inStr); str.position.set(WX, PY + .3, -.02); Gd.add(str); const STR0 = str.position.clone();
  // 碗：白瓷大碗（内壁蓝边），碗里面条 + 料 + 汤面
  const bowlG = new T.Group(); bowlG.position.set(0, PY, -.12); Gd.add(bowlG);
  {const pts = []; for (let i = 0; i <= 10; i++) {const t = i / 10; pts.push(new T.Vector2(.04 + Math.sin(t * PI / 2) * .065, t * .075));} bowlG.add(new T.Mesh(new T.LatheGeometry(pts, 28), M('#f8f6f0', {roughness: .2, side: T.DoubleSide})));
    const rim = new T.Mesh(new T.TorusGeometry(.105, .004, 6, 40).rotateX(PI / 2), M('#2a5a9a')); rim.position.y = .075; bowlG.add(rim);}
  const noodleTex = c => texM(cvs(128, 128, (q, W) => {q.fillStyle = c; q.fillRect(0, 0, W, W); q.strokeStyle = 'rgba(120,90,40,.35)'; q.lineWidth = 1.5; for (let i = 0; i < 40; i++) {q.beginPath(); let x = Math.random() * W; q.moveTo(x, 0); for (let y = 0; y <= W; y += 8) q.lineTo(x + Math.sin(y * .1 + i) * 8, y); q.stroke();}}), .35);
  const NM = Object.fromEntries(NOOD.map(o => [o.id, noodleTex(o.c)]));
  const bowlC = new T.Group(); bowlG.add(bowlC);
  const soupB = new T.Mesh(new T.CircleGeometry(1, 28).rotateX(-PI / 2), soupR); soupB.visible = false; bowlG.add(soupB);
  const greens = new T.Group(); bowlG.add(greens);
  const cur = new T.Mesh(new T.RingGeometry(.12, .128, 32).rotateX(-PI / 2), new T.MeshBasicMaterial({color: '#ffd84a', depthTest: false, transparent: true})); cur.renderOrder = 5; cur.visible = false; Gd.add(cur);
  const STEAM = puffs(T, cvs, Gd, 30, '#ffffff', .1), boil = noiseLoop(ctx, 'boil');
  const S = {bag: [], sel: 0, seated: false, strI: null, bowl: [], soup: 0, cong: 0, cu: 0, tab: [], bought: 0, ate: 0, eatAll: 0, dunked: 0, noodle: 0, top: 0, souped: 0, paid: 0, anim: null, ladleT: 0};
  const bagKinds = () => {const c = {}; for (const id of S.bag) c[id] = (c[id] || 0) + 1; return Object.keys(c).map(id => ({id, n: c[id]}));};
  const lvl = (o, d) => d < .5 ? '生的' : d < .85 ? '快熟了' : d < 1.4 ? '刚好' : d < 1.7 ? '有点老' : (o.nd ? '烂了' : '老了');
  const itemMesh = (o, d) => {const t = Math.min(1, d), col = lerpC(T, o.r, o.c, t); if (o.nd) {const m = new T.Mesh(new T.SphereGeometry(.07, 18, 10, 0, PI * 2, 0, PI / 2).scale(1, o.id === 'mianxian' ? .45 : .55, 1), NM[o.id].clone()); m.material.color = col; return m;}
    return new T.Mesh(o.geo, M('#' + col.getHexString(), {roughness: .35}));};
  const bowlDraw = () => {while (bowlC.children.length) bowlC.remove(bowlC.children[0]); let ti = 0, hasN = false;
    for (const it of S.bowl) {const o = byId[it.id], m = itemMesh(o, it.d); if (o.nd) {m.position.y = .03 + (hasN ? .008 : 0); hasN = true; bowlC.add(m);}}
    for (const it of S.bowl) {const o = byId[it.id]; if (o.nd) continue; for (let j = 0; j < 3; j++) {const m = itemMesh(o, it.d), a = ti * 1.1 + j * .35, r = .035 + (ti % 2) * .02; m.position.set(Math.cos(a) * r, (hasN ? .066 : .03) + j * .003, Math.sin(a) * r); m.rotation.set(j, a, 0); bowlC.add(m);} ti++;}
    soupB.visible = S.soup > 0; const sy = .02 + Math.min(1, S.soup) * .03, rr = .04 + Math.sin(sy / .075 * PI / 2) * .065; soupB.position.y = sy; soupB.scale.setScalar(rr);};
  const strDraw = () => {while (inStr.children.length) inStr.remove(inStr.children[0]); if (!S.strI) return; const o = byId[S.strI.id];
    if (o.nd) {const m = itemMesh(o, S.strI.d); m.scale.setScalar(.7); inStr.add(m);} else for (let j = 0; j < 3; j++) {const m = itemMesh(o, S.strI.d); m.position.set((j - 1) * .02, .005, (j % 2) * .015); inStr.add(m);}};
  const hudDraw = () => {if (!S.seated) return; const bk = bagKinds(); if (S.sel >= bk.length) S.sel = 0;
    const s = S.strI ? `竹篓里：${byId[S.strI.id].n} ${lvl(byId[S.strI.id], S.strI.d)}（${Math.round(S.strI.d * 100)}%）` : '竹篓空着';
    const b = S.bowl.length ? S.bowl.map(it => byId[it.id].n).join('、') : '空碗';
    H.hud(`${SHOP} · ${s}`, `篮子：${bk.length ? bk.map((t, i) => (i === S.sel ? '【' : '') + byId[t.id].n + (t.n > 1 ? '×' + t.n : '') + (i === S.sel ? '】' : '')).join(' ') : '空（去玻璃柜选）'} · 碗里：${b}${S.soup ? ' + 沙茶汤' : ''} · Q/E 选 · 空格 下锅/捞起 · T 浇汤 · Z 葱花 · X 醋 · R 吃 · F 离开`);};
  const dunk = () => {if (S.anim) return;
    if (S.strI) {const it = S.strI; S.anim = {t: 0, k: 'up', cb: () => {S.bowl.push(it); S.strI = null; strDraw(); bowlDraw(); const o = byId[it.id]; if (o.nd) S.noodle++; else S.top++;
      say(`捞起${o.n}，倒进碗里`, lvl(o, it.d) + (it.d < .85 ? ' · 烫得不够' : it.d > 1.6 ? ' · 烫过头了' : ''));}}; return;}
    const bk = bagKinds(); if (!bk.length) {say('篮子是空的', '先去前台玻璃柜选面和料'); return;}
    if (S.sel >= bk.length) S.sel = 0; const id = bk[S.sel].id; S.bag.splice(S.bag.indexOf(id), 1); S.strI = {id, d: 0}; strDraw(); S.dunked++;
    S.anim = {t: 0, k: 'down'}; say(`${byId[id].n}放进竹篓，下锅`, `大约 ${byId[id].t} 秒，到「刚好」再按空格捞起`); blip(ctx, 200, .03, .2);};
  const pourSoup = () => {if (S.soup >= 1) {say('汤已经满了', '可以吃了（R）'); return;} if (!S.bowl.length) {say('碗里还是空的', '先烫面'); return;} S.ladleT = .9; setTimeout(() => {S.soup = Math.min(1, S.soup + .5); S.souped++; bowlDraw(); say(S.soup >= 1 ? '沙茶汤浇满了' : '浇了一勺沙茶汤', S.soup >= 1 ? '红亮亮的，香' : '再浇一勺（T）');}, 450);};
  const garnish = i => {if (!S.bowl.length) {say('碗还是空的', '先烫面'); return;} if (i === 0) {if (S.cong >= 2) return; S.cong++; for (let j = 0; j < 14; j++) {const m = new T.Mesh(new T.BoxGeometry(.006, .003, .006), M('#5aa83a')); m.position.set((Math.random() - .5) * .1, .075 + Math.random() * .01, (Math.random() - .5) * .1); greens.add(m);} say('撒了一把葱花', '');}
    else {S.cu++; say('加了一点醋', '解腻');}};
  const eat = () => {if (!S.bowl.some(it => byId[it.id].nd)) {say('还没有面', '先烫一份面'); return;} if (!S.soup) {say('还没浇汤', '按 T 浇沙茶汤'); return;}
    let st = 0; const m = []; let good = 0, bad = 0;
    for (const it of S.bowl) {const o = byId[it.id]; let k2 = 1; if (it.d < .85) {k2 = .6; bad++;} else if (it.d > 1.6) {k2 = .6; bad++;} else if (it.d <= 1.4) {k2 = 1.15; good++;} st += o.st * k2;}
    st *= S.soup >= 1 ? 1.1 : .9; if (S.cong) st *= 1.05;
    m.push(good === S.bowl.length ? '每样都烫得刚好' : bad ? `有 ${bad} 样火候不对` : '火候还行'); m.push(S.soup >= 1 ? '汤头浓' : '汤少了点');
    const r = buy({n: '沙茶面·自己烫的', p: 0, st: Math.round(st), kind: 'food', id: 'scm', d: (w.where || '') + ' ' + SHOP + '，自己烫的'});
    say(good === S.bowl.length && S.soup >= 1 ? '好吃！老八市的味道' : '吃完了一碗沙茶面', m.join(' · ') + (r && r.gain ? ` · 体力 +${r.gain}` : '')); blip(ctx, 880);
    S.ate++; S.eatAll++; S.bowl = []; S.soup = 0; S.cong = 0; S.cu = 0; while (greens.children.length) greens.remove(greens.children[0]); bowlDraw();};
  const keyFn = e => {const c = e.code;
    if (c === 'KeyF' || c === 'Escape') {stand(); return true;}
    if (c === 'KeyQ' || c === 'ArrowLeft') S.sel = Math.max(0, S.sel - 1); else if (c === 'KeyE' || c === 'ArrowRight') S.sel = S.sel + 1 >= bagKinds().length ? 0 : S.sel + 1;
    else if (c === 'Space') {if (!e.repeat) dunk();} else if (c === 'KeyT') pourSoup(); else if (c === 'KeyZ') garnish(0); else if (c === 'KeyX') garnish(1); else if (c === 'KeyR') eat();
    else if (/^Key[WASD]$/.test(c) || c === 'ArrowUp' || c === 'ArrowDown') return true; else return false;
    hudDraw(); return true;};
  function stand() {S.seated = false; cur.visible = false; H.setGame(null); H.getUp();}
  const sitDown = () => {const [lx, lz] = F.p(BU + .66, BV), [ox, oz] = F.p(BU + 1.4, BV), [a, b] = F.p(BU, BV), [c, d] = F.p(BU + 1, BV);
    H.seat(k, lx, lz, 0, [a - c, b - d], [ox, oz], 'sit', {pitch: -.62}); S.seated = true; cur.visible = true; H.setGame({kind: 'shacha', S, key: keyFn}); hudDraw();
    if (!S.bag.length && !S.bowl.length) say('篮子是空的', '先去前台玻璃柜选面和料');};
  const take = o => {if (S.bag.length >= 10) {say('篮子装满了', '先烫一些'); return;} const r = buy({n: SHOP + '·' + o.n, p: o.p, where: w.where}); if (!r.ok) return;
    S.bag.push(o.id); S.tab.push({n: o.n, p: o.p}); S.bought++; say(`拿了一份${o.n}`, `¥${o.p} · 篮子里 ${S.bag.length} 样 · 去左边自助烫面台按 F`); blip(ctx, 740);};
  ia(k, F, fu - .45, 1.15, 1.5, () => ['选面和料', '面 ¥8（含汤）· 料 ¥3～7'], () => H.openMenu('八市沙茶面 · 玻璃柜', [...NOOD, ...TOPS].map(o => ({n: o.n, art:menuUrl('shacha',o.id), sub: `¥${o.p}${o.nd ? ' · 含沙茶汤' : ''} · 烫 ${o.t} 秒左右`, act: () => take(o)})), `篮子里 ${S.bag.length} 样 · 先选一份面，再加料`));
  ia(k, F, BU + 1.0, BV, 1.3, () => ['站到自助烫面台', S.bag.length ? `篮子里 ${S.bag.length} 样` : '先去前台选面和料'], sitDown);
  ia(k, F, fu + .6, 1.15, 1.0, () => ['问问老板娘', '明档'], () => say('老板娘：来啦', '面和料在玻璃柜里挑，去左边自己烫；面烫八秒，猪肝鱿鱼三秒就够，烫老了就硬了'));
  function checkout() {S.bowl = []; S.soup = 0; S.strI = null; strDraw(); bowlDraw(); if (!S.tab.length) {S.bag = []; return;}
    receipt(ctx, H, w, SHOP, S.tab, `吃了 ${S.ate} 碗${S.bag.length ? ` · 篮子剩 ${S.bag.length} 样没烫` : ''}`); S.bag = []; S.tab = []; S.ate = 0; S.paid++;}
  const door = doorWatch(ctx, F, w, toL, checkout);
  const TUT = foodTutorial(ctx, 'shacha', SHOP, [
    {t: '玻璃柜选面和料', x: '门口右边的明档玻璃柜，按 F 先选一份面（碱面、米粉、面线），再挑几样料。按样当场付钱。', k: ['F'], ok: () => S.bought > 0},
    {t: '站到自助烫面台', x: '左边墙那排不锈钢台子，走过去按 F。左边是开水锅，右边是沙茶汤锅，中间是碗。', k: ['F'], ok: () => S.seated},
    {t: '烫面', x: 'Q / E 选篮子里的面，按空格放进竹篓下锅；看顶上的百分比到「刚好」，再按空格捞起倒进碗。', k: ['Q', 'E', '空格'], ok: () => S.noodle > 0},
    {t: '烫料', x: '料也一样一样烫：猪肝、鱿鱼、海蛎两三秒就熟，烫老了会硬。', k: ['空格'], ok: () => S.top > 0, opt: true},
    {t: '浇沙茶汤', x: '按 T 从右边汤锅舀沙茶汤浇到碗里，浇两勺才满。', k: ['T'], ok: () => S.souped > 0},
    {t: '葱花和醋（可选）', x: 'Z 撒葱花、X 加醋，免费。', k: ['Z', 'X'], ok: () => S.cong > 0 || S.cu > 0, opt: true},
    {t: '开吃', x: '按 R 吃。每样烫得刚好、汤浇满，回的体力最多。', k: ['R'], ok: () => S.eatAll > 0},
    {t: '走出店门', x: '按 F 离开烫面台，走出店门自动结账，弹出小票。', k: ['F'], ok: () => S.paid > 0}],
    () => door.inside || S.seated);
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt, .1); const inside = door.tick(S.seated); TUT.tick(dt);
    boil.set(inside ? (S.seated ? .05 : .02) : 0); if (!inside && !S.seated) return;
    UT.value += dt;
    if (S.strI && !S.anim && str.position.y < STR0.y - .1) {S.strI.d += dt / byId[S.strI.id].t; if (Math.random() < dt * 8) strDraw();}
    if (S.anim) {const a = S.anim; a.t += dt / .35; const e = Math.min(1, a.t), s = e * e * (3 - 2 * e);
      if (a.k === 'down') {str.position.set(WX, STR0.y - s * .13, .05);} else {const x = WX + (0 - WX) * s, y = STR0.y - .13 + Math.sin(s * PI) * .16 - s * .05, z = .05 + (-.12 - .05) * s; str.position.set(x, y, z); str.rotation.z = s > .7 ? (s - .7) * 3 : 0;}
      if (a.t >= 1) {const cb = a.cb; S.anim = null; if (a.k === 'up') {str.position.copy(STR0); str.rotation.z = 0;} if (cb) cb(); hudDraw();}}
    if (S.ladleT > 0) {S.ladleT -= dt; const e = 1 - S.ladleT / .9, s = Math.sin(e * PI); ladle.position.set(SX + (0 - SX) * s * .9, LADLE0.y + s * .1, .1 + (-.12 - .1) * s); ladle.rotation.z = e > .45 && e < .7 ? 1.4 : 0;} else {ladle.position.copy(LADLE0); ladle.rotation.z = 0;}
    if (Math.random() < dt * (S.seated ? 6 : 2)) STEAM.emit(WX + (Math.random() - .5) * .2, PY + .22, .05 + (Math.random() - .5) * .2, {a: .22, vy: .3, life: 2});
    if (S.soup && Math.random() < dt * 3) STEAM.emit((Math.random() - .5) * .08, PY + .08, -.12, {a: .16, vy: .25, life: 1.6});
    STEAM.tick(dt, ctx.camera);
    if (S.seated) {cur.position.set(S.strI ? WX : 0, PY + .005, S.strI ? .05 : -.12); cur.scale.setScalar(S.strI ? 1.5 : 1); cur.material.opacity = .65 + Math.sin(performance.now() / 160) * .25; hudDraw();}
  });
  return {S, NOOD, TOPS, take, sitDown, stand, dunk, pourSoup, eat, garnish, checkout, F, Gd, TUT};
}

import {clearCover} from './mall_tables.js?v=1012';
import {iceCheckout} from './cart_table.js?v=1012';
import {serviceBar} from './dining_meter.js?v=1012';
import {dine,diningOn} from './dining.js?v=1012';
import {audioOut} from './sound_desk.js?v=1012';
import {showFoodMenu} from './food_cards.js?v=1012';
import {itemPic} from './item_art.js?v=1012';
// ---------- 世茂商场里面：走廊里加的能玩的东西（全部自己建模） ----------
// 1F：服务台、幸运大转盘、新车静态展（能坐进去）、欢乐小火车（能坐一圈）、抓娃娃机、泡泡玛特机器人商店（盲盒）、许愿池、共享按摩椅、饮料机
// 2F：打地鼠、投篮机、奖品兑换柜、儿童海洋球池 + 滑梯、城市书摊、冰淇淋车、文创市集
// 3F：闽南小吃档口 + 美食广场、万达影城（售票机、爆米花、海报、检票口 → 看一场短片）、VR 体验舱
// 另外每层：带树的花池 + 长椅（坐着人）、广告灯箱、吊在走廊上空的条幅、扶梯口的楼层导览
// 能走进去的 6 家店（地编 S1，mall_shops.js）：1F 泡泡玛特（盲盒机搬进店里）、喜茶、两两书吧（城市书摊搬进店里）；2F LWINSEA 为系、罗森；3F 闽南小吃（档口搬进店里）
// 商场里能查到的真店名才写真名（泡泡玛特、万达影城），其它摊位用业态名；短片、盲盒系列、书名都是游戏里编的
// 坐标：商场本地 (lx, lz)（原点两塔中点、x 沿两塔连线），y 是相对商场地坪 Y0 的高度；整体挂在 MALL.inner 下面、跟着商场一起显示/隐藏
import {crafted} from './finish_carve.js?v=1012';
import {finishPlay,prizeToy} from './finish_mezzanine.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {makeFolk} from './toyfolk.js?v=1012';
import {buildShops} from './mall_shops.js?v=1012';
import {makeMallFood} from './mall_food.js?v=1012';
import {makePlayer, filmList} from './media.js?v=1012';   // 影城放真片（玩法设计）

export function makeMallMore(ctx, MALL) {
  const {THREE} = ctx, PI = Math.PI, DS = THREE.DoubleSide, V3 = THREE.Vector3;
  const {LV, Y0, TH, toW, toL} = MALL, TWP = ctx.W.towers;
  const BASE = new THREE.Matrix4().compose(new V3(TWP.x, Y0, TWP.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, TH, 0)), new V3(1, 1, 1));
  const root = new THREE.Group(); root.matrixAutoUpdate = false; root.matrix.copy(BASE); MALL.inner.add(root);
  let s_ = 11; const rn = () => (s_ = (s_ * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rn(), pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = k => {k = clamp(k, 0, 1); return k * k * (3 - 2 * k);};
  const rot2 = (u, v, r) => [u * Math.cos(r) + v * Math.sin(r), -u * Math.sin(r) + v * Math.cos(r)];

  // =================== 材质 / 贴图 ===================
  const FONT = '"Microsoft YaHei","PingFang SC","SimHei",sans-serif';
  const cvs = (w, h, f) => {const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c;};
  const ctexC = c => {const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;};
  const MC = new Map(), M = (c, o = {}) => {const k = c + JSON.stringify(o); let m = MC.get(k); if (!m) MC.set(k, m = new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .55, emissive: c, emissiveIntensity: .1}, o))); return m;};   // 同色同参数的材质共用一份：合并后少很多次绘制
  const soft = m => {m = m.clone(); m.userData.soft = true; return m;};
  const texM = (c, e = .6, o = {}) => {const t = ctexC(c); return new THREE.MeshStandardMaterial(Object.assign({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: e, roughness: .6}, o));};
  const fit = (q, t, maxW, size, x, y, wt = 'bold') => {q.font = `${wt} ${size}px ${FONT}`; const m = q.measureText(t).width; if (m > maxW) q.font = `${wt} ${Math.floor(size * maxW / m)}px ${FONT}`; q.fillText(t, x, y);};
  const signC = (txt, sub, bg, fg, w = 512, h = 128) => cvs(w * 2, h * 2, (q, w2, h2) => {const w = w2, h = h2;   /* 画两倍大，近看也清楚 */ q.fillStyle = bg; q.fillRect(0, 0, w, h); q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle';
    fit(q, txt, w * .9, sub ? h * .42 : h * .6, w / 2, sub ? h * .38 : h / 2); if (sub) {q.globalAlpha = .85; fit(q, sub, w * .92, h * .2, w / 2, h * .78, '');}});
  const signM = (txt, sub, bg = '#1e1e22', fg = '#f3dca0', w, h) => texM(signC(txt, sub, bg, fg, w, h), .7);

  const whiteM = M('#f4f1ea', {roughness: .35, emissiveIntensity: .45}), darkM = M('#2a2b2f', {emissiveIntensity: .15}), blackM = M('#0d0d0f', {emissiveIntensity: 0});
  const steelM = M('#c9ced2', {metalness: .8, roughness: .25, emissive: '#3a3c3e', emissiveIntensity: .5}), goldM = M('#d1a85a', {metalness: .8, roughness: .3, emissive: '#5a4320', emissiveIntensity: .5});
  const woodM = M('#a8794e', {roughness: .7, emissiveIntensity: .25}), woodD = M('#5e3e26', {roughness: .7, emissiveIntensity: .2});
  const glassM = M('#cfe6f0', {transparent: true, opacity: .2, roughness: .05, metalness: .1, depthWrite: false, side: DS, emissiveIntensity: .1});
  const netM = new THREE.MeshBasicMaterial({color: '#e8e8e8', wireframe: true, transparent: true, opacity: .35});
  const ledM = M('#fff1d0', {emissive: '#ffcf7a', emissiveIntensity: 2}), redM = M('#d2382f'), yelM = M('#f6cf5a'), pinkM = M('#f29bb8'), blueM = M('#6fb7e8'), mintM = M('#8fdcc0');
  const greenM = M('#4f8f45', {roughness: .9, flatShading: true, emissive: '#1c3a16', emissiveIntensity: .5}), soilM = M('#3b2a1e', {roughness: 1, emissiveIntensity: .1}), trunkM = M('#6b4a32', {roughness: .9});
  const fabricM = soft(M('#d9a441', {roughness: .95})), leatherM = soft(M('#2c2624', {roughness: .5, emissiveIntensity: .12})), padM = [soft(M('#3d7fd6', {roughness: .8})), soft(M('#e0463c', {roughness: .8})), soft(M('#f2c230', {roughness: .8}))];
  const screenM = M('#1a2a3a', {emissive: '#3a7fc0', emissiveIntensity: .9, roughness: .2});

  // =================== 几何攒起来（商场本地坐标），最后按材质合并 ===================
  const acc = new Map(), add = (g, m) => {let a = acc.get(m); if (!a) acc.set(m, a = []); a.push(g.index ? g.toNonIndexed() : g); return g;};
  // at(ax, az, r, y)：以 (ax, az) 为原点、朝 r 方向（+v 是“正面”，朝着站在前面的人）的小坐标系；u 是正面看过去的右手边
  function at(ax, az, r = 0, y = 0) {
    const p = (u, v) => {const [a, b] = rot2(u, v, r); return [ax + a, az + b];};
    return {p, r, y,
      b: (u, v, w, h, d, y0, m, ry = 0, rx = 0) => {const [x, z] = p(u, v), mn = Math.min(w, h, d); const g = m.userData.soft && mn > .05 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(.06, mn * .3)) : mn > .03 && !m.transparent ? new RoundedBoxGeometry(w, h, d, 1, Math.min(.03, mn * .25)) : new THREE.BoxGeometry(w, h, d);   /* 玩具风：方块都带一点倒角，边上能吃到光 */ if (rx) g.rotateX(rx); return add(g.rotateY(r + ry).translate(x, y + y0 + h / 2, z), m);},
      c: (u, v, r0, r1, y0, y1, m, n = 16) => {const [x, z] = p(u, v); return add(new THREE.CylinderGeometry(r0, r1, y1 - y0, n).translate(x, y + (y0 + y1) / 2, z), m);},
      s: (u, yy, v, rad, m, sx = 1, sy = 1, sz = 1) => {const [x, z] = p(u, v); return add(new THREE.SphereGeometry(rad, rad > .3 ? 14 : 9, rad > .3 ? 10 : 7).scale(sx, sy, sz).translate(x, y + yy, z), m);},
      pl: (u, v, w, h, yc, m, ry = 0) => {const [x, z] = p(u, v); return add(new THREE.PlaneGeometry(w, h).rotateY(r + ry).translate(x, y + yc, z), m);},
      // 一个跟着这个坐标系摆好的空组（动画用）
      grp: (u, v, yy = 0, ry = 0) => {const g = new THREE.Group(), [x, z] = p(u, v); g.position.set(x, y + yy, z); g.rotation.y = r + ry; root.add(g); return g;}};
  }
  const mesh = (geo, m, parent) => {const me = new THREE.Mesh(geo, m); (parent || root).add(me); return me;};

  // =================== 挡人 / 交互点 / 人 ===================
  const BL = [], IA = [], SIT = [], STAND = [];
  const blk = (k, cx, cz, w, d, r = 0) => BL.push({k, cx, cz, hw: w / 2, hd: d / 2, r});
  const blkC = (k, cx, cz, rad) => BL.push({k, cx, cz, rad});
  const blkE = (k, cx, cz, rx, rz) => BL.push({k, cx, cz, rx, rz});
  const hitB = (b, x, z) => {const dx = x - b.cx, dz = z - b.cz; if (b.rad) return dx * dx + dz * dz < b.rad * b.rad; if (b.rx) return (dx / b.rx) ** 2 + (dz / b.rz) ** 2 < 1;
    const c = Math.cos(b.r), s = Math.sin(b.r), u = dx * c - dz * s, v = dx * s + dz * c; return Math.abs(u) < b.hw && Math.abs(v) < b.hd;};
  const COLS = ['#2f6fc0', '#c0392b', '#e8a33d', '#3f8f45', '#ece6da', '#5a4a8a', '#1d1d20', '#d86f97', '#6fb7a8', '#b88f5f', '#7a8a9a', '#f0f0f0'];
  const sitP = (k, F, u, v, s = 1) => {const [x, z] = F.p(u, v); SIT.push({k, x, z, r: F.r, s, c: COLS[(SIT.length * 7 + 3) % COLS.length]});};
  const standP = (k, F, u, v, ry = 0, s = 1, c) => {const [x, z] = F.p(u, v); STAND.push({k, x, z, r: F.r + ry, s, c: c || COLS[(STAND.length * 5 + 2) % COLS.length]});};
  const ia = (k, F, u, v, rad, label, act) => {const [x, z] = F.p(u, v); const o = {k, x, z, r: rad, label, act}; IA.push(o); return o;};
  // 能走进去的店（地编 S1，mall_shops.js）：SHOPF[id] = {F: 店里的小坐标系（原点店面线中点、+v 往店里）, w: MALL.WALK 那一项}；shopAt(id, u, v, 转角) 在店里某点摆一个朝向（0 朝里、PI 朝门口）的小坐标系
  const SHOPF = {}; for (const w of MALL.WALK || []) SHOPF[w.id] = {F: at(w.mx, w.mz, Math.atan2(-w.nx, -w.nz), LV[w.k]), w};
  const shopAt = (id, u, v, ry = 0) => {const S = SHOPF[id]; return at(...S.F.p(u, v), S.F.r + ry, LV[S.w.k]);};

  // =================== 钱、体力、背包、存档 ===================
  const say = (a, b = '') => ctx.toast && ctx.toast(a, b);
  // 花钱 / 回体力 / 进图鉴 / 进背包全部走 game.js 的统一消费 consume（记账、限额、发 eat / buy 事件都在那边）；失败时把原因提示出来，什么都不发生
  const buy = o => {const g = ctx.game; if (!g || !g.consume) return {ok: true, gain: 0, count: 0}; const r = g.consume(Object.assign({where: '世茂商场'}, o));
    if (!r.ok) say(r.why === 'money' ? '钱不够' : r.why === 'daily' ? '今天的份用完了' : '还要等一会儿', r.msg); return r;};
  const pay = (n, what) => buy({n: what, p: n}).ok;
  const gain = (n, what) => {const W = ctx.wallet; if (W) W.add(n, what);};
  const ls = (k, d) => {try {const v = localStorage.getItem('xm.mall.' + k); return v === null ? d : JSON.parse(v);} catch (e) {return d;}};
  const lsSet = (k, v) => {try {localStorage.setItem('xm.mall.' + k, JSON.stringify(v));} catch (e) {}};
  const toBag = (name, p = 0, where) => {const r = buy(Object.assign({n: name, p, kind: 'bag', id: name}, where ? {where} : {})); return r.ok ? (r.count || 1) : 0;};   // 背包 id 就用中文名（老存档兼容）
  const qn = n => 'A' + String(n).padStart(3, '0');   // 取餐号：不足三位补零（A021），满三位原样（A100）
  let AC = null; const blip = (f0 = 880, dur = .25, type = 'sine', vol = .06) => {try {AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f0; o.connect(g); g.connect(audioOut(AC,'ui')); g.gain.setValueAtTime(vol, AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + dur); o.start(); o.stop(AC.currentTime + dur + .05);} catch (e) {}};
  const ding = () => {blip(988, .35); setTimeout(() => blip(784, .5), 260);};
  let tickets = ls('tickets', 0);

  // ---------- 能走进去的店：壳子、门头、货架、收银台、店员（mall_shops.js）；搬进店里的盲盒机、书摊、小吃档口在下面原来那几段 ----------
  const SHOPS_BUILT = buildShops({THREE, M, texM, signC, cvs, fit, FONT, blk, blkC, ia, standP, sitP, say, PI, rr, rn, LV, mats: {whiteM, woodM, woodD, steelM, glassM, darkM}}, SHOPF);

  // =================================================================================
  // ================================ 1F ============================================
  // =================================================================================
  const L0 = LV[0], L1 = LV[1], L2 = LV[2];

  // ---------- 服务台（正对大门，朝门那面） ----------
  {const F = at(-7, -30, PI, L0);
    F.b(0, 0, 3.6, 1.05, .9, 0, whiteM); F.b(0, 0, 3.8, .06, 1.05, 1.05, woodM); F.b(0, .46, 3.6, .1, .02, .5, goldM); F.b(0, .46, 3.6, .05, .02, .08, ledM);
    F.b(0, -1.1, 3.2, 3.0, .15, 0, whiteM); F.pl(0, -1.02, 2.8, .7, 2.45, signM('服务台', '问路 · 寄存 · 借充电宝', '#1e1e22', '#f3dca0', 512, 128));
    for (const u of [-.8, .8]) {F.b(u, -.15, .5, .32, .04, 1.22, screenM); F.b(u, -.12, .06, .12, .06, 1.1, darkM);}
    F.b(1.55, .5, .32, .55, .1, .55, steelM); for (let k = 0; k < 3; k++) F.b(1.55, .56, .26, .16, .02, .62 + k * .16, M(['#e86a5a', '#4a9fd8', '#f2c230'][k]));   // 宣传册架
    F.b(-1.6, .2, .4, .02, .3, 1.11, M('#ffffff'));   // 柜台上的登记本
    standP(0, F, -.5, -.6, 0); standP(0, F, .6, -.6, 0, 1, '#1d2a44');
    blk(0, ...F.p(0, -.45), 4.0, 2.1, F.r);
    ia(0, F, 0, 1.3, 2.4, () => ['服务台', '楼层导览 · 寻人广播 · 借东西'], () => openMenu('服务台 · 有什么可以帮您？', [
      {n: '楼层导览', sub: '每层有什么好玩的', act: () => openMenu('楼层导览', [], `<div style="line-height:1.9;font-size:14px">
<b>3F</b> 闽南小吃（店里点餐）· 美食广场 · 万达影城 · VR 体验舱<br><b>2F</b> LWINSEA 为系 · 罗森便利店 · 电玩（打地鼠、投篮机、奖品兑换）· 儿童海洋球池 · 冰淇淋 · 文创市集<br><b>1F</b> 泡泡玛特（盲盒机在店里）· 喜茶 · 两两书吧（城市书摊）· 新车展 · 欢乐小火车 · 抓娃娃 · 许愿池 · 按摩椅 · 幸运大转盘<br>
<span style="opacity:.7">A 塔电梯在西边核心筒朝中庭那面：康莱德酒店 37F、云上厦门 55F</span></div><div style="opacity:.6;font-size:12px;margin-top:6px">F / Esc 关闭</div>`)},
      {n: '帮我广播一下', sub: '寻人启事', act: () => {ding(); say('📢 商场广播', pick(['「请小火车没坐够的小朋友的家长，到一楼服务台领一下孩子，他说还想再坐一圈」', '「请在二楼海洋球池找孩子的家长注意：球太多了，请耐心翻找」', '「请三楼 A023 号的顾客尽快取餐，您的沙茶面快要坨了」']));}},
      {n: '借个充电宝 / 雨伞', sub: '免费', act: () => say('服务台：「给您～」', pick(['借到一把雨伞 · 厦门的雨说来就来', '借到一个充电宝 · 手机满电，可以继续拍照了', '工作人员送了你一张商场地图']))}]))
  }

  // ---------- 幸运大转盘（服务台旁边，朝大门） ----------
  const WHEEL = {spin: null, ang: 0, cd: 0};
  {const F = at(17, -30, PI, L0);
    F.b(0, 0, 2.4, .18, 1.3, 0, redM); F.b(0, .66, 2.4, .1, .02, .04, ledM);
    for (const u of [-.55, .55]) F.b(u, -.15, .12, 1.95, .12, .18, goldM);
    F.pl(0, .66, 2.1, .14, .09, signM('幸运大转盘 · 每 45 秒能转一次', null, '#7e1d17', '#f6dc8f', 512, 40));
    F.b(0, -.2, 2.9, .5, .12, 3.4, redM); F.pl(0, -.13, 2.7, .42, 3.65, signM('幸运大转盘', '转到什么拿什么', '#9e1c1c', '#f6dc8f', 512, 80));
    const G = F.grp(0, 0, 2.1), spin = new THREE.Group(); G.add(spin);
    const SECT = [['谢谢参与', '#f4f1ea', '#7a2a1a'], ['喜茶 5 元券', '#d2382f', '#fff'], ['再转一次', '#f6cf5a', '#7a2a1a'], ['¥20 红包', '#d2382f', '#fff'], ['小白鹭玩偶', '#f4f1ea', '#7a2a1a'], ['¥5 红包', '#d2382f', '#fff'], ['停车 2 小时', '#f6cf5a', '#7a2a1a'], ['冰淇淋券', '#d2382f', '#fff']];
    WHEEL.SECT = SECT;
    {const face = cvs(512, 512, q => {const c0 = 256, R = 250; SECT.forEach(([t, bg, fg], k) => {const a0 = k * PI / 4, a1 = a0 + PI / 4; q.fillStyle = bg; q.beginPath(); q.moveTo(c0, c0); q.arc(c0, c0, R, -a1, -a0); q.closePath(); q.fill();
        const c = a0 + PI / 8; q.save(); q.translate(c0 + Math.cos(c) * 150, c0 - Math.sin(c) * 150); q.rotate(-c); q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle'; fit(q, t, 160, 34, 0, 0); q.restore();});});   // 整个盘面画在一张图上（扇区 + 字），一次画完
      mesh(new THREE.CircleGeometry(1.2, 48).translate(0, 0, .07), new THREE.MeshStandardMaterial({map: ctexC(face), emissive: '#ffffff', emissiveMap: ctexC(face), emissiveIntensity: .25, roughness: .5}), spin);}
    mesh(new THREE.CircleGeometry(1.3, 48), M('#7e1d17'), G).position.z = .05;
    const rim = mesh(new THREE.TorusGeometry(1.25, .06, 8, 48), goldM, G); rim.position.z = .08;
    mesh(new THREE.CylinderGeometry(.16, .16, .1, 20).rotateX(PI / 2), goldM, spin).position.z = .1;
    const bulbM = M('#fff6d0', {emissive: '#ffd27a', emissiveIntensity: 1.6}); WHEEL.bulbM = bulbM;
    mesh(mergeGeometries([...Array(20)].map((_, k) => {const a = k / 20 * PI * 2; return new THREE.SphereGeometry(.035, 8, 6).translate(Math.cos(a) * 1.25, Math.sin(a) * 1.25, .13);})), bulbM, G);
    const ptr = mesh(new THREE.ConeGeometry(.1, .28, 12).rotateZ(PI), goldM, G); ptr.position.set(0, 1.36, .14);
    WHEEL.spinG = spin;
    blk(0, ...F.p(0, -.05), 2.6, 1.5, F.r);
    ia(0, F, 0, 1.5, 2.4, () => WHEEL.spin ? ['转盘在转…', ''] : WHEEL.cd > 0 ? ['等一会儿再转', `还要 ${Math.ceil(WHEEL.cd)} 秒`] : ['转一下幸运大转盘', '免费 · 转到什么拿什么'], () => {
      if (WHEEL.spin) return; if (WHEEL.cd > 0) {say('转盘冷却中', `还要 ${Math.ceil(WHEEL.cd)} 秒`); return;}
      const W8 = [18, 10, 12, 6, 6, 14, 14, 20], tot = W8.reduce((a, b) => a + b); let x = Math.random() * tot, idx = 0; while (x > W8[idx]) {x -= W8[idx]; idx++;}
      const c = (idx + .5) * PI / 4, need = ((PI / 2 - c - WHEEL.ang) % (2 * PI) + 4 * PI) % (2 * PI);
      WHEEL.spin = {t: 0, dur: 4.2, a0: WHEEL.ang, a1: WHEEL.ang + 2 * PI * 5 + need, idx, last: 0}; blip(660, .15);});
  }
  const wheelDone = idx => {const t = WHEEL.SECT[idx][0]; WHEEL.cd = idx === 2 ? 0 : 45;
    if (idx === 0) say('谢谢参与', '下次一定'); else if (idx === 2) say('再转一次！', '马上可以再转');
    else if (idx === 3) {gain(20, '幸运大转盘 · 红包'); say('转到 ¥20 红包！', '已经存进钱包');} else if (idx === 5) {gain(5, '幸运大转盘 · 红包'); say('转到 ¥5 红包', '已经存进钱包');}
    else if (idx === 4) {const n = toBag('小白鹭玩偶'); say('转到小白鹭玩偶！', `放进背包了（共 ${n} 个）`);} else {toBag(t); say('转到「' + t + '」', '放进背包了');}
    ding();};

  // ---------- 新车静态展：转台上一辆车，能坐进去 ----------
  const CAR = {ang: 0};
  {const F = at(0, 24, 0, L0);
    F.c(0, 0, 3.55, 3.6, 0, .2, darkM, 48); add(new THREE.TorusGeometry(3.56, .03, 6, 64).rotateX(PI / 2).translate(...[F.p(0, 0)].map(([x, z]) => [x, L0 + .19, z])[0]), ledM);
    const G = F.grp(0, 0, .2); CAR.G = G;
    mesh(new THREE.CylinderGeometry(3.35, 3.35, .04, 48), M('#d8d8dc', {roughness: .25, metalness: .3}), G).position.y = .02;
    const body = M('#2f63a8', {metalness: .5, roughness: .25, emissiveIntensity: .25}), tint = M('#24313a', {transparent: true, opacity: .5, metalness: .5, roughness: .1, side: DS, depthWrite: false, emissiveIntensity: .05});
    const rb = (w, h, d, x, y, z, m, rr_ = .12) => {const me = mesh(new RoundedBoxGeometry(w, h, d, 3, rr_), m, G); me.position.set(x, y, z); return me;};
    rb(1.86, .62, 4.3, 0, .62, 0, body, .2); rb(1.62, .55, 2.3, 0, 1.18, -.2, tint, .16); rb(1.52, .06, 1.95, 0, 1.47, -.25, body, .03);
    for (const x of [-.77, .77]) rb(.07, .5, 2.1, x, 1.18, -.2, body, .02);   // 车门立柱
    for (const [x, z] of [[-.86, 1.38], [.86, 1.38], [-.86, -1.38], [.86, -1.38]]) {const w = mesh(new THREE.CylinderGeometry(.36, .36, .26, 20).rotateZ(PI / 2), blackM, G); w.position.set(x, .36, z); const h = mesh(new THREE.CylinderGeometry(.22, .22, .27, 12).rotateZ(PI / 2), steelM, G); h.position.set(x, .36, z);}
    const hl = M('#ffffff', {emissive: '#ffffff', emissiveIntensity: 1.5}), tl = M('#ff2a2a', {emissive: '#ff2a2a', emissiveIntensity: 1.2});
    for (const x of [-.62, .62]) {rb(.42, .09, .06, x, .78, 2.14, hl, .02); rb(.4, .08, .06, x, .8, -2.14, tl, .02); rb(.18, .1, .12, x * 1.45, 1.05, .75, body, .02);}
    rb(1.0, .2, .05, 0, .55, 2.16, blackM, .02);
    const plate = mesh(new THREE.PlaneGeometry(.5, .14), texM(signC('闽D·展车', null, '#1f4fa0', '#ffffff', 256, 72), .5), G); plate.position.set(0, .4, 2.18);
    // 车里：两个座椅 + 方向盘（坐进去能看见）
    for (const x of [-.38, .38]) {rb(.5, .14, .5, x, .62, -.25, leatherM, .04); rb(.5, .6, .12, x, .95, -.55, leatherM, .04);}
    const sw = mesh(new THREE.TorusGeometry(.17, .025, 8, 24), darkM, G); sw.position.set(.38, 1.0, .25); sw.rotation.x = -.5;
    rb(1.6, .2, .4, 0, .85, .45, darkM, .05);
    // 一圈不锈钢立柱 + 红绒绳，朝中庭那面留口
    const R = 4.3, posts = []; for (let k = 0; k < 8; k++) {const a = k * PI / 4 + PI / 8; posts.push([Math.cos(a) * R, Math.sin(a) * R]);}
    for (const [u, v] of posts) {F.c(u, v, .05, .05, 0, .95, steelM, 10); F.s(u, .98, v, .07, steelM); F.c(u, v, .18, .2, 0, .04, steelM, 16);}
    const ropeM = M('#9e1c1c', {roughness: .9});
    for (let k = 0; k < 8; k++) {const a = posts[k], b = posts[(k + 1) % 8], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (mid[1] < -3) continue; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), [x, z] = F.p(...mid);
      add(new THREE.CylinderGeometry(.025, .025, L, 6).rotateZ(PI / 2).rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0])).translate(x, L0 + .82, z), ropeM);}
    const S2 = at(5.6, 19.8, PI, L0); S2.c(0, 0, .25, .3, 0, .05, darkM); S2.c(0, 0, .03, .03, 0, 1.2, steelM); S2.b(0, 0, .9, .62, .04, 1.1, darkM); S2.pl(0, .025, .84, .56, 1.41, signM('新能源 SUV 静态展', '欢迎进车里坐坐 · 按 H 按喇叭', '#1e2a3a', '#ffffff', 384, 256));
    blkC(0, 0, 24, 4.45); blkC(0, ...S2.p(0, 0), .35);
    ia(0, F, 0, -4.9, 2.4, () => ['坐进展车里看看', '车在转台上慢慢转 · F 下车'], () => {
      seat(0, ...F.p(0, -4.9), -.33, [Math.sin(CAR.ang), Math.cos(CAR.ang)], F.p(0, -4.9), 'car', {track: () => {const [u, v] = rot2(.38, -.25, CAR.ang); return F.p(u, v);}, yawRef: () => CAR.ang, pitch: -.05});
      say('坐进展车了', '真皮座椅，挺舒服 · H 按喇叭 · F 下车');});
  }

  // ---------- 欢乐小火车：东边核心筒南面一圈椭圆轨道 ----------
  const TR = {cx: 45, cz: -30.2, rx: 9.6, rz: 3.9, phi: 0, state: 'stop', t: 0, groups: [], puffs: []};
  {const {cx, cz, rx, rz} = TR, F = at(cx, cz, 0, L0), ell = (a, ex = 0, ez = 0) => [Math.cos(a) * (rx + ex), Math.sin(a) * (rz + ez)];
    // 轨道里铺一块草皮 + 小树
    const grass = new THREE.CircleGeometry(1, 48).rotateX(-PI / 2).scale(rx + 1.3, 1, rz + 1.3); add(grass.translate(cx, L0 + .012, cz), M('#7fb069', {roughness: 1, emissiveIntensity: .35}));
    const ballast = new THREE.RingGeometry(.86, 1.08, 72).rotateX(-PI / 2); {const p = ballast.attributes.position; for (let i = 0; i < p.count; i++) {const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z), rx2 = rx + (r - .97) * 6.6, rz2 = rz + (r - .97) * 6.6; p.setXYZ(i, cx + Math.cos(a) * rx2, L0 + .02, cz + Math.sin(a) * rz2);}}
    add(ballast, M('#9a8f84', {roughness: 1, emissiveIntensity: .3}));
    const N = 96; for (const off of [-.3, .3]) for (let k = 0; k < N; k++) {const a0 = k / N * PI * 2, a1 = (k + 1) / N * PI * 2, A = ell(a0, off, off), B = ell(a1, off, off), L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      add(new THREE.BoxGeometry(L + .02, .06, .05).rotateY(-Math.atan2(B[1] - A[1], B[0] - A[0])).translate(cx + (A[0] + B[0]) / 2, L0 + .07, cz + (A[1] + B[1]) / 2), steelM);}
    for (let k = 0; k < 44; k++) {const a = k / 44 * PI * 2, [x, z] = ell(a), tx = -rx * Math.sin(a), tz = rz * Math.cos(a); add(new THREE.BoxGeometry(.9, .04, .16).rotateY(-Math.atan2(tz, tx) + PI / 2).translate(cx + x, L0 + .035, cz + z), woodD);}
    for (const [u, v, s] of [[-3, 0, 1], [0, .4, .8], [3.2, -.3, 1.1]]) {F.c(u, v, .08, .1, 0, .9 * s, trunkM, 8); F.s(u, 1.1 * s, v, .6 * s, greenM, 1, 1.1, 1); F.s(u + .25, .85 * s, v + .2, .4 * s, greenM);}
    F.s(-1.4, .2, -.6, .35, M('#e86a8a', {flatShading: true}), 1.4, .6, 1); F.s(1.6, .2, .7, .35, M('#f2c230', {flatShading: true}), 1.4, .6, 1);
    // 东头一个小山洞
    {for (const [rad, len, m] of [[1.15, 1.8, M('#8a7a62', {side: DS, roughness: 1, flatShading: true})], [1.3, 1.5, M('#6f9a4a', {side: DS, roughness: 1, flatShading: true})]]) add(new THREE.CylinderGeometry(rad, rad, len, 20, 1, true, -PI / 2, PI).rotateX(-PI / 2).scale(1, 1.7, 1).translate(cx + rx, L0, cz), m);}
    // 一圈白色小栅栏，南边站台留口
    const FX = rx + 1.5, FZ = rz + 1.4, NP = 60; let prev = null;
    for (let k = 0; k <= NP; k++) {const a = k / NP * PI * 2 - PI / 2, gap = Math.abs(((a + PI / 2 + PI) % (2 * PI)) - PI) < .2; const P2 = [cx + Math.cos(a) * FX, cz + Math.sin(a) * FZ];
      if (!gap) {add(new THREE.BoxGeometry(.08, .8, .08).translate(P2[0], L0 + .4, P2[1]), whiteM); add(new THREE.SphereGeometry(.06, 8, 6).translate(P2[0], L0 + .84, P2[1]), [redM, yelM, blueM][k % 3]);}
      if (prev && !gap && !prev.gap) {const L = Math.hypot(P2[0] - prev.p[0], P2[1] - prev.p[1]); for (const h of [.35, .7]) add(new THREE.BoxGeometry(L, .06, .03).rotateY(-Math.atan2(P2[1] - prev.p[1], P2[0] - prev.p[0])).translate((P2[0] + prev.p[0]) / 2, L0 + h, (P2[1] + prev.p[1]) / 2), whiteM);}
      prev = {p: P2, gap};}
    // 站台小雨棚
    const ST = at(cx, cz - FZ - .5, PI, L0); for (const u of [-1.7, 1.7]) ST.c(u, 0, .06, .06, 0, 2.5, redM, 10);
    ST.b(0, 0, 4.0, .12, 1.5, 2.5, M('#f6cf5a')); ST.b(0, .76, 4.0, .4, .04, 2.2, redM); ST.pl(0, .79, 3.8, .36, 2.4, signM('欢乐小火车 · 一圈 ¥10', null, '#d2382f', '#fff6d0', 512, 48));
    blkE(0, cx, cz, FX + .25, FZ + .25);
    // 车头 + 三节车厢（各自一个组，每帧沿椭圆摆）
    const tBody = [M('#d2382f'), M('#f6cf5a'), M('#4a9fd8'), M('#6fbf73')], tDark = M('#222'), roofM = [M('#ffffff'), M('#f29bb8'), M('#8fdcc0')];
    const mk = (parent, geo, m, x, y, z) => {const me = mesh(geo, m, parent); me.position.set(x, y, z); return me;};
    for (let i = 0; i < 4; i++) {const g = new THREE.Group(); root.add(g); TR.groups.push(g);
      for (const [x, z] of [[-.38, .4], [.38, .4], [-.38, -.4], [.38, -.4]]) mk(g, new THREE.CylinderGeometry(.17, .17, .08, 14).rotateZ(PI / 2), tDark, x, .2, z);
      if (i === 0) {mk(g, new THREE.BoxGeometry(.9, .32, 1.45), tBody[0], 0, .4, 0); mk(g, new THREE.CylinderGeometry(.32, .32, .85, 16).rotateX(PI / 2), M('#2a2a2e', {metalness: .4}), 0, .78, .25); mk(g, new THREE.CylinderGeometry(.33, .33, .06, 16).rotateX(PI / 2), goldM, 0, .78, .55);
        mk(g, new THREE.CylinderGeometry(.11, .08, .4, 12), tDark, 0, 1.25, .5); mk(g, new THREE.CylinderGeometry(.15, .11, .08, 12), goldM, 0, 1.47, .5); mk(g, new THREE.BoxGeometry(.9, .75, .55), tBody[0], 0, .93, -.42); mk(g, new THREE.BoxGeometry(1.0, .07, .7), tDark, 0, 1.34, -.42);
        mk(g, new THREE.BoxGeometry(.6, .32, .02), glassM, 0, 1.08, -.14); mk(g, new THREE.SphereGeometry(.08, 10, 8), M('#fff6d0', {emissive: '#ffe9a0', emissiveIntensity: 2}), 0, .8, .7); mk(g, new THREE.ConeGeometry(.35, .3, 4).rotateX(PI / 2), redM, 0, .3, .82);}
      else {mk(g, new THREE.BoxGeometry(.9, .3, 1.15), tBody[i], 0, .38, 0); for (const x of [-.43, .43]) mk(g, new THREE.BoxGeometry(.04, .28, 1.15), tBody[i], x, .66, 0); mk(g, new THREE.BoxGeometry(.9, .28, .04), tBody[i], 0, .66, .56); mk(g, new THREE.BoxGeometry(.9, .45, .06), tBody[i], 0, .76, -.54);
        mk(g, new THREE.BoxGeometry(.8, .1, .4), M('#c0392b'), 0, .58, -.2); for (const [x, z] of [[-.42, .54], [.42, .54], [-.42, -.54], [.42, -.54]]) mk(g, new THREE.CylinderGeometry(.025, .025, .85, 6), steelM, x, 1.1, z); mk(g, new THREE.BoxGeometry(1.0, .06, 1.25), roofM[i - 1], 0, 1.53, 0);
        if (!crafted && i > 1) {mk(g, new THREE.CylinderGeometry(.13, .15, .38, 10), M(COLS[i * 3]), 0, .84, -.15); mk(g, new THREE.SphereGeometry(.12, 12, 10), M('#e8c4a0'), 0, 1.13, -.15); mk(g, new THREE.SphereGeometry(.125, 12, 8, 0, PI * 2, 0, PI * .55), M('#1d1a18'), 0, 1.15, -.15);}}
    }
    for (let k = 0; k < 5; k++) {const m = new THREE.MeshBasicMaterial({color: '#f4f4f4', transparent: true, opacity: 0, depthWrite: false}), me = mesh(new THREE.SphereGeometry(.16, 10, 8), m); TR.puffs.push({me, m, t: k * .5});}
    TR.speedAt = a => Math.hypot(rx * Math.sin(a), rz * Math.cos(a));
    TR.pos = (a, i = 0) => {let b = a; for (let k = 0; k < i; k++) b -= 1.55 / TR.speedAt(b); return b;};
    TR.phiStop = -PI / 2 + 1.55 / rx; TR.phi = TR.phiStop;
    TR.FZ = FZ;
    ia(0, ST, 0, 1.2, 2.2, () => TR.state === 'stop' ? ['坐欢乐小火车', '¥10 · 绕一圈，进站自动下车'] : ['小火车在跑', '等它进站'], () => {
      if (TR.state !== 'stop') {say('小火车还在跑', '等它回到站台再上'); return;} if (!pay(10, '欢乐小火车')) return;
      seat(0, ...ST.p(0, 1.2), -.12, [1, 0], ST.p(0, 1.4), 'train', {track: () => {const a = TR.pos(TR.phi, 1); return [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz];}, yawRef: () => {const a = TR.pos(TR.phi, 1); return Math.atan2(-rx * Math.sin(a), rz * Math.cos(a));}, lock: true});
      TR.t = TR.t > 5 ? TR.t : 5; TR.rider = true; say('上车了！', '呜——马上发车');});
  }
  const trainTick = dt => {const {cx, cz, rx, rz} = TR;
    TR.t += dt;
    if (TR.state === 'stop') {if (TR.t > 8) {TR.state = 'run'; TR.t = 0; TR.a0 = TR.phi; TR.a1 = TR.phi + 2 * PI; blip(523, .4, 'square', .03); setTimeout(() => blip(659, .5, 'square', .03), 200);}}
    else {const rem = (TR.a1 - TR.phi) * TR.speedAt(TR.phi), v = Math.min(2.3, .5 + TR.t * 1.1, .25 + rem * .55); TR.phi += v * dt / TR.speedAt(TR.phi);
      if (TR.phi >= TR.a1) {TR.phi = TR.phiStop; TR.state = 'stop'; TR.t = 0; if (TR.rider && sitK && sitK.kind === 'train') {getUp(); say('到站啦', '欢乐小火车 · 下次再来');} TR.rider = false;}}
    if (!MALL.inner.visible) return;
    TR.groups.forEach((g, i) => {const a = TR.pos(TR.phi, i); g.position.set(cx + Math.cos(a) * rx, L0 + .02, cz + Math.sin(a) * rz); g.rotation.y = Math.atan2(-rx * Math.sin(a), rz * Math.cos(a));});
    const e = TR.groups[0]; for (const p of TR.puffs) {p.t += dt; if (p.t > 2.5) {p.t = 0; if (TR.state === 'run') {const [ox, oz] = rot2(0, .5, e.rotation.y); p.me.position.set(e.position.x + ox, e.position.y + 1.55, e.position.z + oz); p.on = true;} else p.on = false;}
      const k = p.t / 2.5; p.me.position.y += dt * .5; p.me.scale.setScalar(.6 + k * 2.2); p.m.opacity = p.on ? .55 * (1 - k) : 0;}};

  // ---------- 抓娃娃机 ×4 + 泡泡玛特机器人商店 ×2（西边核心筒南面一排） ----------
  const CLAW = [];
  {const cols = ['#f29bb8', '#7cc3f0', '#f6cf5a', '#8fdcc0'], names = ['小白鹭', '鼓浪屿小猫', '沙茶面团子', '小海龟'], pc = [['#ffffff', '#f3b0c3'], ['#f4c27a', '#ffffff'], ['#e0a050', '#f7e3b5'], ['#6fbf73', '#cfe8a0']];
    const sign = signM('抓娃娃', '¥10 一次', '#ff6f91', '#ffffff', 256, 80);
    for (let i = 0; i < 4; i++) {const F = at(-55.2 + i * 1.3, -28.2, PI, L0), body = M(cols[i], {roughness: .35});
      F.b(0, 0, 1.15, .95, 1.0, 0, body); F.b(0, .6, 1.1, .08, .24, .86, darkM, 0, .25);
      F.c(-.28, .62, .02, .02, .94, 1.1, steelM, 8); F.s(-.28, 1.12, .62, .045, redM); F.c(.18, .64, .05, .05, .93, .97, yelM, 14); F.c(.32, .64, .04, .04, .93, .96, blueM, 14);
      F.pl(.28, .502, .34, .3, .45, blackM); F.b(.28, .51, .38, .04, .02, .62, ledM); F.pl(-.3, .502, .16, .1, .7, steelM);
      F.b(0, 0, 1.08, 1.0, .94, .95, glassM); for (const su of [-1, 1]) for (const sv of [-1, 1]) F.b(su * .55, sv * .47, .05, 1.02, .05, .95, body);
      F.b(0, 0, 1.15, .4, 1.0, 1.95, body); F.pl(0, .505, 1.04, .32, 2.15, sign); F.b(0, .51, 1.12, .04, .02, 1.94, ledM);
      F.b(0, 0, 1.06, .03, .92, .95, M('#ffffff')); F.b(.28, .28, .32, .3, .02, .98, glassM); F.b(.12, .28, .02, .3, .32, .98, glassM);
      for (let k = 0; k < 18; k++) {const u = rr(-.45, .05), v = rr(-.4, .3), c = pc[(k + i) % 4][k % 2]; if(!crafted)F.s(u, 1.06 + rn() * .12, v, rr(.08, .12), M(c, {roughness: .9}), 1, .85, 1);}
      // 爪子
      const claw = new THREE.Group(); root.add(claw); const cab = mesh(new THREE.CylinderGeometry(.008, .008, 1, 4), steelM, root), hub = mesh(new THREE.CylinderGeometry(.05, .06, .07, 12), goldM, claw), prongs = [];
      for (let q = 0; q < 3; q++) {const pv = new THREE.Group(); pv.rotation.y = q * PI * 2 / 3; claw.add(pv); const arm = new THREE.Group(); arm.position.set(0, -.03, .045); pv.add(arm); mesh(new THREE.BoxGeometry(.015, .14, .015).translate(0, -.07, 0), steelM, arm); prongs.push(arm);}
      // 最上面那只（会被抓起来的）
      const prize = new THREE.Group(); root.add(prize); if(crafted)prizeToy(prize,i,F.r);else{ mesh(new THREE.SphereGeometry(.11, 14, 10).scale(1, .9, 1), M(pc[i][0], {roughness: .9}), prize); for (const x of [-.06, .06]) mesh(new THREE.SphereGeometry(.035, 8, 6), M(pc[i][1]), prize).position.set(x, .09, 0);
      for (const x of [-.04, .04]) mesh(new THREE.SphereGeometry(.014, 6, 4), blackM, prize).position.set(x, .02, .1);}
      const C = {F, claw, cab, hub, prongs, prize, name: names[i], home: [.3, .28], game: null, spots: crafted ? [[-.188, -.021], [.054, .05], [-.18, -.074], [.013, -.068]] : [[-.3, -.25], [-.1, .1], [-.35, .15], [0, -.2]]};
      C.restY = L0 + (crafted ? 1.097 : 1.22);
      C.place = () => {C.ps = pick(C.spots); const [x, z] = F.p(...C.ps); prize.position.set(x, C.restY, z); prize.visible = true;};
      C.setClaw = (u, v, y, close) => {const [x, z] = F.p(u, v); claw.position.set(x, L0 + y, z); const top = L0 + 1.94, L = top - (L0 + y); cab.position.set(x, L0 + y + L / 2, z); cab.scale.y = Math.max(.01, L); for (const p of prongs) p.rotation.x = close ? .12 : -.5;};
      C.place(); C.setClaw(...C.home, 1.85, false); CLAW.push(C);
      blk(0, ...F.p(0, .05), 1.2, 1.15, F.r);
      ia(0, F, 0, 1.3, 1.5, () => C.game ? ['抓娃娃中…', ''] : ['抓一次娃娃', `¥10 · 这台是「${names[i]}」`], () => {if (C.game || game) return; if (!pay(10, '抓娃娃')) return; startClaw(C);});
    }
  }
  function startClaw(C) {const r = Math.random(), out = r < .33 ? 'win' : r < .78 ? 'slip' : 'miss', [u, v] = C.ps;
    C.game = {t: 0, out, tu: u + (out === 'miss' ? .12 : 0), tv: v + (out === 'miss' ? -.1 : 0), carry: false, done: false};
    seat(0, ...C.F.p(0, 1.05), 0, [0, 1], C.F.p(0, 1.3), 'claw', {lock: true, pitch: -.15}); blip(740, .12);
    game = {kind: 'claw', end: () => {}};}
  const clawTick = dt => {for (const C of CLAW) {const g = C.game; if (!g) continue; g.t += dt; const t = g.t, [hu, hv] = C.home; let u = hu, v = hv, y = 1.85, close = false;
    if (t < 1.4) {const k = ease(t / 1.4); u = hu + (g.tu - hu) * k; v = hv + (g.tv - hv) * k;}
    else if (t < 2.4) {u = g.tu; v = g.tv; y = 1.85 - .6 * ease((t - 1.4) / 1.0);}
    else if (t < 2.8) {u = g.tu; v = g.tv; y = 1.25; close = true; if (!g.carry && g.out !== 'miss' && t > 2.6) g.carry = true;}
    else if (t < 3.8) {u = g.tu; v = g.tv; y = 1.25 + .6 * ease((t - 2.8) / 1.0); close = true;}
    else if (t < 5.2) {const k = ease((t - 3.8) / 1.4); u = g.tu + (hu - g.tu) * k; v = g.tv + (hv - g.tv) * k; close = true;}
    else {close = t < 5.5;}
    if (g.out === 'slip' && g.carry && t > 3.4) {g.carry = false; g.fall = {t: 0, x: C.claw.position.x, y: C.claw.position.y - .14, z: C.claw.position.z};}
    C.setClaw(u, v, y, close);
    if (g.carry) C.prize.position.set(C.claw.position.x, C.claw.position.y - (crafted ? .153 : .16), C.claw.position.z);
    if (g.fall) {g.fall.t += dt; const k = Math.min(1, g.fall.t / .45), [x, z] = C.F.p(...C.ps); C.prize.position.set(g.fall.x + (x - g.fall.x) * k, g.fall.y + (C.restY - g.fall.y) * k * k, g.fall.z + (z - g.fall.z) * k);}
    if (g.out === 'win' && t > 5.2 && g.carry) {g.carry = false; g.drop = 0;}
    if (g.drop !== undefined) {g.drop += dt; C.prize.position.y -= dt * 2.4; if (C.prize.position.y < L0 + .5) C.prize.visible = false;}
    if (t > 6 && !g.done) {g.done = true; C.game = null; game = null; getUp();
      const doll = g.out === 'win'; setTimeout(() => ctx.emit?.('claw_result', {win: doll, name: C.name, where: '世茂商场'}), 60);   // 地编 12-17：串联用
      if (g.out === 'win') {const n = toBag('娃娃·' + C.name); say(`抓到了「${C.name}」！`, `从出口掉出来了 · 背包里共 ${n} 只`); ding(); setTimeout(() => C.place(), 1200);}
      else if (g.out === 'slip') {say('哎呀，快到出口掉下去了', pick(['爪子松了一下……', '就差一点点！', '这台爪子有点松']));blip(220, .4);}
      else {say('没抓到', pick(['爪子从旁边擦过去了', '位置偏了一点', '再来一次？']));blip(200, .4);}}}};

  // ---------- 泡泡玛特机器人商店（盲盒机，里面一只小机械臂） ----------
  const BLIND = {series: ['浪花', '渡轮', '骑楼', '凤凰花', '沙茶面', '海蛎煎', '三角梅', '钢琴', '灯塔', '白鹭', '馅饼', '风狮爷'], got: ls('blind', {}), busy: null};
  {const sign = signM('泡泡玛特', '机器人商店 · 盲盒 ¥59', '#1b1b1b', '#ffffff', 384, 96);
    for (let i = 0; i < 2; i++) {const F = SHOPF.popmart ? shopAt('popmart', -.68 + i * 1.36, SHOPF.popmart.w.D - .62, PI) : at(-48.6 + i * 1.32, -28.25, PI, L0);   // 搬进泡泡玛特店里：靠后墙并排、朝门口
      F.b(0, 0, 1.22, 1.95, .8, 0, whiteM); for (const u of [-.6, .6]) F.b(u, 0, .03, 1.95, .8, 0, pinkM); F.b(0, 0, 1.22, .1, .8, 1.95, pinkM);
      F.pl(0, .405, 1.15, .4, 2.22, sign); F.b(0, 0, 1.0, 1.05, .02, 0.8, M('#fbe3ec'));
      for (let rw = 0; rw < 4; rw++) {F.b(0, .05, 1.0, .02, .5, .82 + rw * .26, whiteM); for (let cl = 0; cl < 5; cl++) F.b(-.4 + cl * .2, .1, .14, .17, .14, .84 + rw * .26, M(['#f29bb8', '#7cc3f0', '#f6cf5a', '#8fdcc0', '#c9a0e8'][(cl + rw + i) % 5], {roughness: .4}));}
      F.pl(0, .401, 1.0, 1.05, 1.32, glassM); F.pl(.3, .402, .36, .24, .55, screenM); F.pl(-.2, .402, .4, .2, .3, blackM); F.b(-.2, .41, .46, .04, .03, .41, ledM);
      // 机械臂：一根横梁 + 一个小夹头，在玻璃里左右上下跑
      const arm = new THREE.Group(); root.add(arm); mesh(new THREE.BoxGeometry(.06, .06, .3), steelM, arm); const grab = mesh(new THREE.BoxGeometry(.08, .08, .08), M('#ff6f91'), arm); grab.position.z = .17;
      const box = mesh(new THREE.BoxGeometry(.13, .16, .13), M('#f6cf5a', {roughness: .4}), root); box.visible = false;
      const B = {F, arm, box, i}; B.armAt = (u, y) => {const [x, z] = F.p(u, .05); arm.position.set(x, L0 + y, z); arm.rotation.y = F.r;}; B.armAt(.4, 1.85); (BLIND.m = BLIND.m || []).push(B);
      blk(0, ...F.p(0, 0), 1.3, .9, F.r);
      ia(0, F, 0, 1.2, 1.4, () => BLIND.busy ? ['机械臂在拿盒子…', ''] : ['抽一个盲盒', `¥59 · 鹭岛小海鸥系列 · 已集 ${Object.keys(BLIND.got).filter(k => k !== '隐藏款').length}/12`], () => {
        if (BLIND.busy || game) return; if (!pay(59, '泡泡玛特盲盒')) return; const tu = -.4 + Math.floor(Math.random() * 5) * .2, ty = .92 + Math.floor(Math.random() * 4) * .26;
        BLIND.busy = {B, t: 0, tu, ty}; seat(0, ...F.p(0, 1.05), 0, [0, 1], F.p(0, 1.25), 'blind', {lock: true, pitch: -.1}); game = {kind: 'blind'}; blip(880, .1);});}
  }
  const blindTick = dt => {const b = BLIND.busy; if (!b) return; b.t += dt; const {B} = b, t = b.t;
    if (t < 1) {const k = ease(t); B.armAt(.4 + (b.tu - .4) * k, 1.85 + (b.ty + .1 - 1.85) * k);}
    else if (t < 1.3) {B.box.visible = true; const [x, z] = B.F.p(b.tu, .1); B.box.position.set(x, L0 + b.ty + .02, z);}
    else if (t < 2.3) {const k = ease(t - 1.3), u = b.tu + (-.2 - b.tu) * k; B.armAt(u, b.ty + .1 + (.55 - b.ty - .1) * k); const [x, z] = B.F.p(u, .2); B.box.position.set(x, B.arm.position.y - .1, z);}
    else if (t < 2.7) {B.box.position.y -= dt * 1.2;}
    else if (!b.shown) {b.shown = true; B.box.visible = false; B.armAt(.4, 1.85); revealBlind();}
    if (b.shown && b.t > 2.75 && !cardOpen) {BLIND.busy = null; game = null; getUp();}};
  function revealBlind() {const hidden = Math.random() < 1 / 18, name = hidden ? '隐藏款 · 金色凤凰木' : pick(BLIND.series), key = hidden ? '隐藏款' : name, dup = !!BLIND.got[key];
    BLIND.got[key] = (BLIND.got[key] || 0) + 1; lsSet('blind', BLIND.got); toBag('盲盒·鹭岛小海鸥' + (hidden ? '（隐藏款）' : '·' + name));
    const n = Object.keys(BLIND.got).filter(k => k !== '隐藏款').length, hue = hidden ? 45 : (BLIND.series.indexOf(name) * 30) % 360;
    showCard(`<div style="font-size:13px;letter-spacing:3px;opacity:.7">泡泡玛特 · 鹭岛小海鸥系列</div>
<div style="width:150px;height:150px;margin:16px auto;border-radius:50%;background:radial-gradient(circle at 40% 35%,hsl(${hue},90%,82%),hsl(${hue},70%,55%));box-shadow:0 0 ${hidden ? 40 : 0}px #ffd24a;display:flex;align-items:center;justify-content:center;font:800 40px ${FONT};color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.3)">${hidden ? '★' : name.slice(0, 2)}</div>
<div style="font:800 26px ${FONT}">${hidden ? '🎉 隐藏款！金色凤凰木小海鸥' : name + '小海鸥'}</div>
<div style="margin-top:8px;opacity:.8">${dup ? '重复了……可以拿去跟别人换' : '新款！'} · 已集 ${n} / 12${BLIND.got['隐藏款'] ? ' + 隐藏款' : ''}</div>`);
    if (hidden) {ding(); setTimeout(ding, 600);} else blip(dup ? 330 : 990, .4);}

  // ---------- 许愿池（西头） ----------
  const FOUNT = {jets: [], rings: [], coin: null};
  {const F = at(-79, 0, PI / 2, L0), wm = M('#7fc8dc', {transparent: true, opacity: crafted?.43:.62, roughness: .05, emissive: '#2a7f9a', emissiveIntensity: .5, depthWrite: false}), stone = M('#e2d8c6', {roughness: .5, emissiveIntensity: .08});
    F.c(0, 0, 2.35, 2.45, 0, crafted?.1:.45, stone, 40); add(new THREE.TorusGeometry(2.35, .14, 8, 48).rotateX(PI / 2).translate(...(([x, z]) => [x, L0 + .46, z])(F.p(0, 0))), stone);
    F.c(0, 0, 2.2, 2.2, .1, .12, M('#3b6f80', {emissiveIntensity: .4}), 40);
    for (let k = 0; k < 26; k++) {const a = rn() * PI * 2, r = rr(.6, 2); F.c(Math.cos(a) * r, Math.sin(a) * r, .04, .04, .12, .135, goldM, 10);}
    add(new THREE.CircleGeometry(2.22, 40).rotateX(-PI / 2).translate(...(([x, z]) => [x, L0 + .38, z])(F.p(0, 0))), wm);
    F.c(0, 0, .25, .35, .1, 1.1, stone, 16); F.c(0, 0, .9, .3, 1.1, 1.3, stone, 24); F.c(0, 0, .12, .18, 1.3, 1.9, stone, 12); F.c(0, 0, .45, .14, 1.9, 2.02, stone, 20);
    F.s(0, 2.2, 0, .14, M('#ffffff', {emissive: '#bfe9f5', emissiveIntensity: .8}));
    const jm = M('#d8f2fa', {transparent: true, opacity: .55, emissive: '#9fdcef', emissiveIntensity: .8, depthWrite: false});
    for (let k = 0; k < 6; k++) {const a = k / 6 * PI * 2, [x, z] = F.p(Math.cos(a) * 1.5, Math.sin(a) * 1.5), j = mesh(new THREE.CylinderGeometry(.02, .04, 1, 8).translate(0, .5, 0), jm); j.position.set(x, L0 + .38, z); FOUNT.jets.push({j, ph: k});}
    const top = mesh(new THREE.CylinderGeometry(.03, .06, 1, 8).translate(0, .5, 0), jm); {const [x, z] = F.p(0, 0); top.position.set(x, L0 + 2.0, z);} FOUNT.jets.push({j: top, ph: 9, top: true});
    for (let k = 0; k < 2; k++) {const m = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0, depthWrite: false}), r = mesh(new THREE.TorusGeometry(1, .015, 4, 40).rotateX(PI / 2), m); r.visible = false; FOUNT.rings.push({r, m, t: 9});}
    FOUNT.coin = mesh(new THREE.CylinderGeometry(.05, .05, .012, 14).rotateX(PI / 2), goldM); FOUNT.coin.visible = false; FOUNT.F = F;
    const S2 = at(-79, 3.4, PI / 2, L0); S2.c(0, 0, .03, .03, 0, 1.0, goldM); S2.b(0, 0, .6, .4, .03, .95, M('#2b2a28')); S2.pl(0, .02, .56, .36, 1.15, signM('许愿池', '¥1 投一枚硬币', '#2b2a28', '#e3c27a', 256, 160));
    blkC(0, -79, 0, 2.65); blkC(0, ...S2.p(0, 0), .3);
    ia(0, F, 0, 3.1, 2.2, () => ['投一枚硬币许个愿', '¥1'], () => {if (FOUNT.toss) return; if (!pay(1, '许愿池')) return; const P = ctx.__P; const [lx, lz] = toL(P.x, P.z); FOUNT.toss = {t: 0, from: [lx, lz], to: F.p(rr(-1, 1), rr(-1, 1))}; blip(1200, .1);});
  }
  const WISH = ['硬币沉到了正中间 —— 好兆头，愿望会实现的', '「叮」一声 · 祝你考试全过', '水花溅起来一圈 · 祝你发财', '硬币翻了三个跟头才落水 · 祝你天天好心情', '许的愿不能说出来哦', '一条小金鱼游过来看了看（其实没有鱼）', '祝你下次抓娃娃一次就中'];
  const fountTick = (dt, vis) => {if (vis) for (const q of FOUNT.jets) {const h = q.top ? .35 + .12 * Math.sin(T * 3) : .7 + .35 * Math.sin(T * 2.2 + q.ph); q.j.scale.set(1, h, 1);}
    const ft = FOUNT.toss; if (ft) {ft.t += dt; const k = Math.min(1, ft.t / .8), [x0, z0] = ft.from, [x1, z1] = ft.to, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k, y = L0 + 1.3 + Math.sin(k * PI) * 1.2 - k * .92;
      FOUNT.coin.visible = true; FOUNT.coin.position.set(x, y, z); FOUNT.coin.rotation.x += dt * 20;
      if (k >= 1) {FOUNT.coin.visible = false; FOUNT.toss = null; FOUNT.rings.forEach((r, i) => {r.t = -i * .25; r.r.position.set(x1, L0 + .4, z1);}); blip(400, .3, 'sine', .05); say('许了一个愿', pick(WISH));}}
    for (const r of FOUNT.rings) {r.t += dt; if (r.t < 0 || r.t > 1.4) {r.r.visible = false; continue;} r.r.visible = true; const s = .1 + r.t * .9; r.r.scale.set(s, 1, s); r.m.opacity = .7 * (1 - r.t / 1.4);}};

  // ---------- 共享按摩椅 ×4（东头，面朝核心筒） ----------
  const MAS = [];
  {const shell = soft(M('#d9cbb0', {roughness: .35, metalness: .2}));
    for (let i = 0; i < 4; i++) {const F = at(79.2, -4.8 + i * 3.2, -PI / 2, L0);
      F.b(0, 0, .9, .32, 1.35, 0, darkM); F.b(0, .05, .62, .18, .66, .32, leatherM); F.b(0, -.42, .66, 1.1, .3, .4, leatherM, 0, -.32); F.b(0, -.62, .5, .28, .26, 1.4, leatherM, 0, -.32);
      for (const u of [-.42, .42]) {F.b(u, -.05, .2, .5, 1.05, .3, shell); F.b(u, .2, .2, .06, .5, .8, leatherM);}
      F.b(0, -.55, .82, 1.3, .2, .32, shell, 0, -.32); F.b(0, .6, .52, .5, .2, .08, leatherM, 0, .55); F.b(.44, .32, .08, .06, .18, .84, screenM);
      if (i === 3) sitP(0, F, 0, -.02);
      blk(0, ...F.p(0, -.05), 1.0, 1.5, F.r);
      MAS.push({F, busy: i === 3});
      if (i !== 3) ia(0, F, 0, 1.0, 1.6, () => ['坐下按摩一会儿', '¥10 · 10 秒 · 体力 +25'], () => {if (game) return; const r = buy({n: '共享按摩椅', p: 10, st: 25, cd: 30, key: 'mall_massage'}); if (!r.ok) return;
        seat(0, ...F.p(0, .05), -.45, [Math.sin(F.r), Math.cos(F.r)], F.p(0, 1.35), 'massage', {lock: true}); game = {kind: 'massage', t: 0, line: 0, gain: r.gain}; hud('按摩中…', '放松，深呼吸');});}
    const S2 = at(76.2, -6.6, -PI / 2, L0); S2.c(0, 0, .03, .03, 0, 1.0, steelM); S2.b(0, 0, .6, .4, .03, .95, darkM); S2.pl(0, .02, .56, .36, 1.15, signM('共享按摩椅', '扫码 ¥10 · 逛累了歇会儿', '#2a2b2f', '#f3dca0', 256, 160)); blkC(0, ...S2.p(0, 0), .3);
  }
  const massTick = dt => {const g = game; g.t += dt; const left = Math.max(0, 10 - g.t); hud('按摩中 · 还剩 ' + Math.ceil(left) + ' 秒', ['肩颈揉捏模式', '腰背滚压模式', '小腿气囊模式', '全身放松模式'][Math.min(3, Math.floor(g.t / 2.6))]);
    if (g.t > 3 && g.line === 0) {g.line = 1; say('「嗯……」', '肩膀咔咔响了两声');} if (g.t > 7 && g.line === 1) {g.line = 2; say('「好舒服」', '差点睡着');}
    if (g.t >= 10) {game = null; hud(); getUp(); say('按完了', '浑身轻松 · 体力 +' + g.gain); ding();}};

  // ---------- 饮料机 + 共享充电宝柜（北边走廊） ----------
  {const F = at(-12, 27.6, PI, L0);
    F.b(0, 0, 1.1, 1.95, .8, 0, M('#2f6fc0', {roughness: .3})); F.pl(-.1, .401, .78, 1.2, 1.25, M('#e8f2f8', {emissive: '#ffffff', emissiveIntensity: .6}));
    if(!crafted) for (let rw = 0; rw < 4; rw++) for (let cl = 0; cl < 6; cl++) F.c(-.42 + cl * .128, .3, .035, .035, .75 + rw * .3, .93 + rw * .3, M(['#d2382f', '#f6cf5a', '#3f8f45', '#ffffff', '#7a4a2a', '#4a9fd8'][(cl + rw * 2) % 6]), 8);
    F.pl(-.1, .402, .78, 1.2, 1.25, glassM); F.b(.4, .41, .14, .5, .02, 1.0, darkM); F.pl(-.1, .402, .6, .16, .3, blackM); F.pl(0, .402, 1.0, .2, 1.82, signM('饮料', null, '#2f6fc0', '#ffffff', 256, 52));
    blk(0, ...F.p(0, 0), 1.2, .9, F.r);
    ia(0, F, 0, 1.1, 1.6, () => ['买瓶饮料', '¥5 · 体力 +8'], () => {const [d, id] = pick([['冰红茶', 'tea'], ['矿泉水', 'water'], ['椰子水', 'coco'], ['冰咖啡', 'coffee'], ['橙汁', 'orange']]);
      const bottle={n:d,p:5,st:8,kind:'food',id:'mall_drink_'+id,d:'世茂商场 1F 饮料机里掉出来的一瓶',where:'世茂商场 · 饮料机'};
      if(!ctx.tablePlay.eat(bottle))return;
      blip(300,.2,'square',.03);setTimeout(()=>blip(180,.25,'square',.03),250)});
    const G = at(-10.6, 27.75, PI, L0); G.b(0, 0, .55, 1.65, .4, 0, whiteM); for (let k = 0; k < 6; k++) G.b(0, .2, .4, .12, .02, .3 + k * .16, M(['#3f8f45', '#3f8f45', '#3f8f45', '#ccc', '#3f8f45', '#3f8f45'][k], {emissiveIntensity: .6}));
    G.pl(0, .202, .45, .25, 1.45, screenM); G.pl(0, .202, .5, .14, 1.73, signM('共享充电宝', null, '#3f8f45', '#ffffff', 256, 70)); blk(0, ...G.p(0, 0), .6, .5, G.r);
    ia(0, G, 0, 1.0, 1.3, () => ['借一个充电宝', '扫码借'], () => say('「嘀」借到一个充电宝', '其实游戏里手机不会没电'));
  }

  // =================================================================================
  // ================================ 2F ============================================
  // =================================================================================
  // ---------- 打地鼠 ----------
  const MOLE = {moles: [], best: ls('mole', 0)};
  {const F = at(-36.6, 25.1, PI, L1), body = M('#3d7fd6', {roughness: .35}); MOLE.F = F;
    F.b(0, 0, 1.3, .85, 1.1, 0, body); F.b(0, 0, 1.32, .04, 1.12, .85, M('#6fbf73', {roughness: .7})); F.b(0, .56, 1.3, .1, .02, .5, ledM);
    F.b(0, -.6, 1.3, 1.5, .12, .85, body); F.pl(0, -.535, 1.18, .55, 1.75, signM('打地鼠', '¥5 · 25 秒 · 按数字键砸', '#ffd24a', '#7a2a1a', 384, 180)); F.pl(0, -.535, 1.0, .3, 1.25, screenM);
    F.pl(0, .552, 1.0, .3, .4, signM('7 8 9 / 4 5 6 / 1 2 3', null, '#1d3a7a', '#ffffff', 384, 80));
    const brown = M('#8a5a3a', {roughness: .8}), nose = M('#f29bb8');
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {const u = (c - 1) * .38, v = (r - 1) * .32; F.c(u, v, .13, .13, .87, .885, blackM, 20);
      const g = new THREE.Group(), [x, z] = F.p(u, v); g.position.set(x, L1 + .65, z); g.rotation.y = F.r; root.add(g);
      mesh(new THREE.CylinderGeometry(.09, .1, .22, 14).translate(0, .11, 0), brown, g); mesh(new THREE.SphereGeometry(.09, 14, 10).translate(0, .22, 0), brown, g); mesh(new THREE.SphereGeometry(.025, 8, 6).translate(0, .23, .085), nose, g);
    if(crafted)for(const ex of [-.061,.061])mesh(new THREE.SphereGeometry(.029,8,6).translate(ex,.279,.003),brown,g);
      for (const ex of [-.035, .035]) mesh(new THREE.SphereGeometry(.014, 6, 4).translate(ex, .27, .075), blackM, g);
      MOLE.moles.push({g, up: 0, want: 0, t: 0, x, z, key: [7, 8, 9, 4, 5, 6, 1, 2, 3][r * 3 + c]});}
    const mal = new THREE.Group(); root.add(mal); mesh(new THREE.CylinderGeometry(.025, .025, .4, 8).translate(0, .2, 0), woodM, mal); mesh(new THREE.CylinderGeometry(.08, .08, .2, 14).rotateZ(PI / 2).translate(0, .42, 0), redM, mal);
    MOLE.mal = mal; MOLE.malHome = () => {const [x, z] = F.p(.75, .2); mal.position.set(x, L1 + .87, z); mal.rotation.set(0, F.r, -1.3);}; MOLE.malHome();
    blk(1, ...F.p(0, -.05), 1.4, 1.3, F.r);
    ia(1, F, 0, 1.15, 1.5, () => ['玩打地鼠', `¥5 · 最高 ${MOLE.best} 只 · 打中一只换 1 张彩票`], () => {if (game) return; if (!pay(5, '打地鼠')) return;
      seat(1, ...F.p(0, 1.0), 0, [0, 1], F.p(0, 1.35), 'mole', {lock: true, pitch: -.62}); game = {kind: 'mole', t: 0, score: 0, next: .8, key: moleKey}; for (const m of MOLE.moles) {m.up = 0; m.want = 0;} say('打地鼠开始！', '看到地鼠冒头就按对应数字键（小键盘布局 7 8 9 / 4 5 6 / 1 2 3）');});
  }
  function moleKey(e) {const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (!m) return false; const n = +m[1], q = MOLE.moles.find(o => o.key === n); if (!q) return true;
    const [x, z] = [q.x, q.z]; MOLE.mal.position.set(x, L1 + 1.1, z); MOLE.mal.rotation.set(0, MOLE.F.r, -.2); MOLE.swing = .15;
    if (q.want && q.up > .4) {q.want = 0; q.t = 0; game.score++; blip(1100, .12, 'square', .04);} else blip(160, .15, 'square', .03); return true;}
  const moleTick = dt => {const g = game; g.t += dt; const left = 25 - g.t;
    if (MOLE.swing !== undefined) {MOLE.swing -= dt; if (MOLE.swing < 0) {MOLE.swing = undefined; MOLE.malHome();}}
    if (left > 0) {g.next -= dt; if (g.next <= 0) {const free = MOLE.moles.filter(o => !o.want); if (free.length) {const q = pick(free); q.want = 1; q.t = 0; q.life = Math.max(.55, 1.1 - g.t * .02);} g.next = Math.max(.35, .85 - g.t * .02) * rr(.7, 1.2);}}
    for (const q of MOLE.moles) {if (q.want) {q.t += dt; if (q.t > q.life) q.want = 0;} q.up += ((q.want ? 1 : 0) - q.up) * Math.min(1, dt * 14); q.g.position.y = L1 + .6 + q.up * .32;}
    hud(`打地鼠 · ${Math.max(0, Math.ceil(left))} 秒`, `打中 ${g.score} 只　　<span style="opacity:.6">7 8 9 / 4 5 6 / 1 2 3</span>`);
    if (left <= -.6) {game = null; hud(); getUp(); for (const q of MOLE.moles) {q.want = 0;} tickets += g.score; lsSet('tickets', tickets); const nb = g.score > MOLE.best; if (nb) {MOLE.best = g.score; lsSet('mole', g.score);}
      say(`打中 ${g.score} 只地鼠${nb ? ' · 新纪录！' : ''}`, `换到 ${g.score} 张彩票（共 ${tickets} 张）· 去旁边兑换柜换奖品`); ding();}};
  const moleIdle = () => {for (const q of MOLE.moles) {q.up += (0 - q.up) * .2; q.g.position.y = L1 + .6 + q.up * .32;}};

  // ---------- 投篮机 ×2 ----------
  const HOOP = [];
  const hoopBest = i => {let v = ls('hoop' + i, null); if (v === null) {v = ls('hoop', 0); lsSet('hoop' + i, v);} return v;};   // 每台各记各的最高分（hoop0 / hoop1）；新键还没有时从老的共用键 hoop 迁过来
  {for (let i = 0; i < 2; i++) {const F = at(-30.8 + i * 2.6, 26.1, PI, L1), body = M(i ? '#d2382f' : '#2f6fc0', {roughness: .35});
      F.b(0, 1.25, 2.0, .95, .5, 0, body); F.b(0, 1.52, 2.0, .06, .04, .9, ledM); F.pl(0, 1.502, 1.6, .3, .55, signM('投篮机 · ¥5 · 30 秒', '按空格投，看准力度条', '#1e1e22', '#ffd24a', 384, 90));
      F.b(0, -.1, 1.9, .05, 2.5, .95, M('#c98a4a', {roughness: .6}), 0, .17); for (const u of [-.97, .97]) {F.b(u, -.1, .04, .5, 2.6, .7, body); F.b(u, -.1, .02, 1.6, 2.6, 1.2, netM);}
      for (const u of [-.85, .85]) F.b(u, -1.38, .08, 3.2, .08, .9, body);
      F.b(0, -1.33, 1.6, 1.1, .05, 2.05, whiteM); F.b(0, -1.3, .6, .45, .01, 2.2, redM); F.b(0, -1.295, .5, .35, .012, 2.25, whiteM);
      add(new THREE.TorusGeometry(.23, .018, 8, 24).rotateX(PI / 2).translate(...(([x, z]) => [x, L1 + 2.35, z])(F.p(0, -1.05))), M('#ff7a1a', {metalness: .4}));
      add(new THREE.CylinderGeometry(.23, .15, .35, 12, 1, true).translate(...(([x, z]) => [x, L1 + 2.17, z])(F.p(0, -1.05))), netM);
      F.b(0, -1.35, 1.7, .5, .1, 3.15, body);
      const sc = cvs(256, 64, () => {}), scM = texM(sc, .9); F.pl(0, -1.295, 1.4, .35, 3.4, scM);
      for (let k = 0; k < 5; k++) F.s(-.5 + k * .25, 1.02, .9, .12, M('#ff7a1a', {roughness: .8}));
      const ball = mesh(new THREE.SphereGeometry(.12, 16, 12), M('#ff7a1a', {roughness: .8})); ball.visible = false;
      const H = {F, sc, scM, ball, i, best: hoopBest(i)}; H.draw = (s, t) => {const q = sc.getContext('2d'); q.fillStyle = '#111'; q.fillRect(0, 0, 256, 64); q.fillStyle = '#ff4a2a'; q.font = 'bold 40px Consolas,monospace'; q.textBaseline = 'middle'; q.textAlign = 'left'; q.fillText(String(s).padStart(2, '0'), 20, 34); q.textAlign = 'right'; q.fillStyle = '#ffd24a'; q.fillText(String(Math.max(0, Math.ceil(t))).padStart(2, '0'), 236, 34); scM.map.needsUpdate = true; scM.emissiveMap.needsUpdate = true;};
      H.draw(0, 30); HOOP.push(H);
      blk(1, ...F.p(0, 0), 2.1, 3.2, F.r);
      ia(1, F, 0, 1.95, 1.6, () => ['玩投篮机', `¥5 · 最高 ${H.best} 分 · 一分换 1 张彩票`], () => {if (game) return; if (!pay(5, '投篮机')) return;
        seat(1, ...F.p(0, 1.85), 0, [0, 1], F.p(0, 2.2), 'hoop', {lock: true, pitch: .12}); game = {kind: 'hoop', H, t: 0, score: 0, shot: null, key: hoopKey}; say('投篮开始！', '力度条走到绿色那段时按空格');});}
  }
  const meter = () => (Math.sin(T * 3.4) + 1) / 2;
  function hoopKey(e) {if (e.code !== 'Space') return false; const g = game; if (g.shot) return true; const m = meter(), d = Math.abs(m - .5); const make = d < .08 ? true : d < .2 ? Math.random() < .5 : false;
    g.shot = {t: 0, make, side: Math.random() < .5 ? -1 : 1}; blip(300, .08); return true;}
  const hoopTick = dt => {const g = game, H = g.H, F = H.F; g.t += dt; const left = 30 - g.t;
    if (g.shot) {const s = g.shot; s.t += dt; const k = Math.min(1, s.t / .75), [x0, z0] = F.p(0, 1.6), [x1, z1] = F.p(0, -1.05), y0 = L1 + 1.3, y1 = L1 + 2.5;
      if (k < 1) H.ball.position.set(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * PI) * .9, z0 + (z1 - z0) * k);
      else {const k2 = (s.t - .75) / .5; if (s.make) {H.ball.position.set(x1, y1 - k2 * 1.3, z1); if (!s.scored) {s.scored = true; g.score += g.t > 20 ? 3 : 2; blip(1320, .15);}}
        else {const [x2, z2] = F.p(s.side * .45, -.6); H.ball.position.set(x1 + (x2 - x1) * k2, y1 + Math.sin(k2 * PI) * .35 - k2 * 1.1, z1 + (z2 - z1) * k2); if (!s.clank) {s.clank = true; blip(140, .2, 'square', .04);}}
        if (k2 >= 1) g.shot = null;}
      H.ball.visible = !!g.shot;}
    H.draw(g.score, left);
    const m = meter(), bar = `<div style="position:relative;width:240px;height:14px;margin:8px auto 2px;border-radius:7px;background:linear-gradient(90deg,#c0392b 0 30%,#e8a33d 30% 42%,#3fbf6f 42% 58%,#e8a33d 58% 70%,#c0392b 70%)"><i style="position:absolute;left:${m * 100}%;top:-4px;width:4px;height:22px;margin-left:-2px;background:#fff;border-radius:2px"></i></div>`;
    hud(`投篮机 · ${Math.max(0, Math.ceil(left))} 秒 · ${g.score} 分${g.t > 20 ? ' · 最后 10 秒 3 分球！' : ''}`, bar + '<span style="opacity:.6">空格 投篮</span>');
    if (left <= 0 && !g.shot) {game = null; hud(); getUp(); tickets += g.score; lsSet('tickets', tickets); const nb = g.score > H.best; if (nb) {H.best = g.score; lsSet('hoop' + H.i, g.score);}
      say(`投篮得了 ${g.score} 分${nb ? ' · 新纪录！' : ''}`, `换到 ${g.score} 张彩票（共 ${tickets} 张）`); ding(); H.draw(g.score, 0);}};

  // ---------- 奖品兑换柜 ----------
  {const F = at(-23.6, 26.6, PI, L1);
    F.b(0, 0, 2.4, .9, .8, 0, whiteM); F.b(0, 0, 2.4, 1.3, .8, .9, glassM); F.b(0, 0, 2.4, .06, .8, 2.2, whiteM); F.b(0, 0, 2.4, .04, .76, 1.5, glassM); F.b(0, .41, 2.4, .05, .02, .88, ledM);
    if(!crafted) for (let k = 0; k < 8; k++) F.s(-1 + k * .28, 1.08, .05, .12, M(['#ffffff', '#f4c27a', '#e0a050', '#6fbf73', '#f29bb8', '#7cc3f0'][k % 6], {roughness: .9}));
    if(!crafted) for (let k = 0; k < 6; k++) F.b(-.9 + k * .36, .05, .18, .12, .02, 1.6, M(['#d2382f', '#2f6fc0', '#f6cf5a'][k % 3]));
    F.b(0, -.3, 2.6, .6, .1, 2.3, M('#7e1d17')); F.pl(0, -.245, 2.4, .5, 2.6, signM('奖品兑换', '彩票换奖品', '#7e1d17', '#f6dc8f', 512, 100));
    blk(1, ...F.p(0, 0), 2.6, 1.0, F.r);
    const PR = [['小白鹭钥匙扣', 15], ['鼓浪屿冰箱贴', 30], ['钢琴码头小八音盒', 60], ['大号白鹭玩偶', 120]];
    ia(1, F, 0, 1.0, 1.8, () => ['奖品兑换', `手里有 ${tickets} 张彩票`], () => openMenu(`奖品兑换 · 手里 ${tickets} 张彩票`, PR.map(([n, c]) => ({n, sub: c + ' 张', act: () => {if (tickets < c) {say('彩票不够', `要 ${c} 张，手里 ${tickets} 张 · 去玩打地鼠、投篮机`); return;} tickets -= c; lsSet('tickets', tickets); const k = toBag(n); say('换到「' + n + '」', `放进背包了（共 ${k} 个）· 还剩 ${tickets} 张彩票`); ding();}}))));
  }

  // ---------- 儿童乐园：海洋球池 + 滑梯（东头） ----------
  {const F = at(78.5, 8, 0, L1), W = 5, D = 6;
    F.b(0, 0, W, .02, D, 0, M('#3d7fd6', {roughness: .9}));
    for (const [u, v, w, d] of [[0, -D / 2, W, .4], [0, D / 2, W, .4], [W / 2, 0, .4, D], [-W / 2, -1.7, .4, D / 2 - 1.1], [-W / 2, 1.7, .4, D / 2 - 1.1]]) {const n = Math.max(1, Math.round(Math.max(w, d) / 1.2)); for (let k = 0; k < n; k++) {const f = (k + .5) / n - .5; F.b(u + (w > d ? f * w : 0), v + (d > w ? f * d : 0), w > d ? w / n - .02 : w, .7, d > w ? d / n - .02 : d, 0, padM[k % 3]);}}
    F.b(-W / 2, 0, .4, .3, 1.2, 0, padM[2]);
    for (const [u, v] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2], [-W / 2, -.6], [-W / 2, .6]]) F.c(u, v, .05, .05, .7, 2.3, M('#f2c230'), 8);
    F.b(0, -D / 2, W, 1.6, .02, .7, netM); F.b(0, D / 2, W, 1.6, .02, .7, netM); F.b(W / 2, 0, .02, 1.6, D, .7, netM); F.b(-W / 2, -1.85, .02, 1.6, 2.3, .7, netM); F.b(-W / 2, 1.85, .02, 1.6, 2.3, .7, netM);
    F.b(-W / 2 - .1, 0, .2, .5, 1.6, 2.35, M('#ff6f91')); F.pl(-W / 2 - .21, 0, 1.5, .42, 2.6, signM('儿童乐园 · 海洋球', null, '#ff6f91', '#ffffff', 512, 120), -PI / 2);
    // 球：实例化
    const n = 650, im = new THREE.InstancedMesh(new THREE.SphereGeometry(.085, 8, 6), M('#ffffff', {roughness: .4, emissiveIntensity: .25}), n), m4 = new THREE.Matrix4(), col = new THREE.Color(), bc = ['#e0463c', '#f2c230', '#3d7fd6', '#3fbf6f', '#f29bb8', '#ffffff'];
    for (let k = 0; k < n; k++) {const u = rr(-W / 2 + .3, W / 2 - .3), v = rr(-D / 2 + .3, D / 2 - .3), [x, z] = F.p(u, v); m4.makeTranslation(x, L1 + .09 + rn() * rn() * .4, z); im.setMatrixAt(k, m4); im.setColorAt(k, col.set(bc[k % 6]));}
    im.frustumCulled = false; root.add(im);
    // 滑梯：角上一个小平台 + 梯子 + 斜滑道
    for (const [u, v] of [[1.2, 1.7], [2.2, 1.7], [1.2, 2.7], [2.2, 2.7]]) F.c(u, v, .05, .05, 0, 1.5, M('#3fbf6f'), 8);
    F.b(1.7, 2.2, 1.15, .1, 1.15, 1.45, M('#3fbf6f')); for (let k = 0; k < 5; k++) F.b(1.7, 2.75, .7, .04, .06, .25 + k * .28, M('#f2c230'));
    F.b(1.7, .45, .7, .05, 2.55, .9, M('#e0463c', {roughness: .3}), 0, -.44); for (const du of [-.37, .37]) F.b(1.7 + du, .45, .05, .2, 2.55, .97, M('#e0463c'), 0, -.44);
    standP(1, F, -.8, -1.2, .5, .55); standP(1, F, .6, -.3, -2.4, .58); standP(1, F, 1.7, 2.2, PI, .55, '#f29bb8'); standP(1, at(74.8, 3.6, 0, L1), 0, 0, PI / 2, 1, '#7a8a9a');
    blk(1, 78.5, 8, W + .5, D + .5, 0);
    const out = F.p(-W / 2 - 1.2, 0);
    ia(1, F, -W / 2 - 1, 0, 2.2, () => ['儿童乐园', '跳进海洋球池 · 滑滑梯'], () => openMenu('儿童乐园 · 海洋球池', [
      {n: '跳进海洋球池', sub: '大人也可以（今天没人管）', act: () => {seat(1, ...F.p(-.8, 0), -.95, [1, 0], out, 'pit'); say('扑通！陷进球里了', pick(['球一直漫到胸口', '一个小朋友朝你扔了个球', '口袋里全是球']) + ' · F 爬出来'); blip(500, .2);}},
      {n: '爬上去滑滑梯', sub: '从小平台滑进球池', act: () => {const [x0, z0] = toW(...F.p(1.7, 1.9)), [x1, z1] = toW(...F.p(1.7, -.9)); seat(1, ...F.p(1.7, 1.9), 1.05, [0, -1], out, 'slide', {lock: true}); game = {kind: 'slide', t: 0, x0, z0, x1, z1};}}]));
  }
  const slideTick = dt => {const g = game; g.t += dt; const k = ease(clamp((g.t - .5) / 1.3, 0, 1)); hold.x = g.x0 + (g.x1 - g.x0) * k; hold.z = g.z0 + (g.z1 - g.z0) * k; hold.y = Y0 + L1 + 1.05 + (-.95 - 1.05) * k;
    if (g.t > 1.85 && !g.done) {g.done = true; game = null; sitK.kind = 'pit'; sitK.lock = false; say('呜——！', '滑进球池了 · F 爬出来'); blip(700, .2); setTimeout(() => blip(500, .2), 120);}};

  // ---------- 城市书摊 + 两张阅读椅（搬进 1F 两两书吧：书摊在店中间，阅读椅和台灯在书摊后面朝门口）----------
  {const SB = SHOPF.liangliang, KB = SB ? SB.w.k : 1, F = SB ? shopAt('liangliang', 0, 2.9) : at(30, 25.2, 0, L1);
    F.b(0, 0, 4.2, 1.25, 1.1, 0, woodM); F.b(0, 0, 4.4, .05, 1.2, 1.25, woodD);
    const bc = ['#c0392b', '#2f6fc0', '#e8a33d', '#3f8f45', '#ece6da', '#5a4a8a', '#1d1d20', '#d86f97', '#b88f5f', '#6fb7a8'];
    for (const sv of [-1, 1]) for (let rw = 0; rw < 2; rw++) {F.b(0, sv * .5, 4.0, .03, .2, .3 + rw * .45, woodD); let u = -1.95; while (u < 1.9) {const w = rr(.05, .09), h = rr(.26, .36); F.b(u + w / 2, sv * .5, w - .005, h, .18, .33 + rw * .45, M(bc[Math.floor(rn() * bc.length)], {roughness: .8})); u += w;}}
    for (let k = 0; k < 6; k++) F.b(-1.7 + k * .68, rr(-.25, .25), .38, .04, .5, 1.3, M(bc[k], {roughness: .8}), rr(-.3, .3));
    F.c(1.9, 0, .02, .02, 1.3, 1.8, steelM, 6); F.b(1.9, 0, .5, .32, .03, 1.8, darkM); F.pl(1.9, .02, .46, .28, 1.96, signM('城市书摊', '本周推荐', '#2a2b2f', '#f3dca0', 256, 150));
    blk(KB, ...F.p(0, 0), 4.6, 1.5, F.r);
    ia(KB, F, 0, -1.2, 1.8, () => ['翻一本书', '城市书摊 · 随便看看'], () => {const B = pick(BOOKS); say(B[0], B[1]);});
    for (const u of [-2.6, 2.6]) {const C = SB ? shopAt('liangliang', u * .8, 5.3, PI) : at(30 + u, 22.4, 0, L1); C.b(0, 0, .8, .42, .75, 0, fabricM); C.b(0, -.3, .8, .55, .18, .42, fabricM); for (const du of [-.36, .36]) C.b(du, 0, .12, .25, .72, .42, fabricM);
      blkC(KB, ...C.p(0, 0), .55); ia(KB, C, 0, .9, 1.3, () => ['坐下看会儿书', SB ? '两两书吧的阅读椅' : '城市书摊的阅读椅'], () => {seat(KB, ...C.p(0, 0), -.5, [Math.sin(C.r), Math.cos(C.r)], C.p(0, 1.1)); const B = pick(BOOKS); say('翻开' + B[0], B[1]);});}
    const T2 = SB ? shopAt('liangliang', 0, 5.3, PI) : at(30, 22.4, 0, L1); T2.c(0, 0, .25, .25, .55, .58, woodM, 18); T2.c(0, 0, .03, .03, 0, .55, steelM, 8); T2.c(0, 0, .05, .08, .58, .9, M('#ece6da')); T2.c(0, 0, .14, .1, .9, 1.05, M('#fff1d0', {emissive: '#ffcf7a', emissiveIntensity: 1}), 14); blkC(KB, ...T2.p(0, 0), .35);
  }
  const BOOKS = [['《海风吹过骑楼》', '「中山路的骑楼一家连着一家，下雨天从头走到尾，衣服都不会湿。」'], ['《鹭岛小吃地图》', '「沙茶面的汤头要用虾头、花生和十几种香料慢慢熬……」'], ['《渡轮上的五分钟》', '「从鹭江道到鼓浪屿，坐轮渡只要几分钟，海鸥会一路跟着。」'], ['《凤凰花开的时候》', '「每年五六月，厦大的凤凰木开成一片红，毕业生就要走了。」'], ['《给猫写的信》', '「曾厝垵的猫从来不怕人，它们只怕你手里没有吃的。」'], ['《我在环岛路骑车》', '「骑到演武大桥的时候，太阳刚好落进海里。」'], ['《闽南话 30 句》', '「“呷饱未？”——吃饱了吗？这就是闽南人的你好。」']];

  // ---------- 冰淇淋车 ----------
  {const F = at(9.6, 25.3, PI, L1);
    F.b(0, 0, 1.8, .9, .85, .18, mintM); F.b(0, .43, 1.8, .2, .02, .55, M('#ffffff')); for (const u of [-.6, .6]) add(new THREE.CylinderGeometry(.18, .18, .08, 16).rotateZ(PI / 2).rotateY(F.r).translate(...(([x, z]) => [x, L1 + .18, z])(F.p(u, .45))), blackM);
    F.b(0, 0, 1.7, .32, .7, 1.08, glassM); const fl = ['#f6cf5a', '#8fbf5a', '#f4f1ea', '#f29bb8', '#7a4a2a', '#8fdcc0'];
    if(!crafted) for (let k = 0; k < 6; k++) F.c(-.65 + k * .26, .05, .1, .1, 1.08, 1.22, M(fl[k], {roughness: .9}), 14);
    F.c(.75, -.3, .03, .03, 1.08, 2.4, steelM, 8); add(new THREE.ConeGeometry(1.3, .45, 12, 1, true).translate(...(([x, z]) => [x, L1 + 2.55, z])(F.p(.75, -.3))), M('#f29bb8', {side: DS}));
    if(!crafted) for (let k = 0; k < 5; k++) F.c(-.75 + k * .07, .3, .025, .005, 1.08, 1.25, M('#d9a441'), 6);
    F.pl(0, .432, 1.2, .26, .62, signM('冰淇淋 ¥15', '芒果 · 抹茶 · 海盐', '#ffffff', '#e0463c', 384, 84));
    standP(1, F, 0, -.85, 0); blk(1, ...F.p(0, -.25), 2.0, 1.8, F.r);
    const FL = [['芒果', 10, 'mango'], ['抹茶', 10, 'matcha'], ['海盐椰子', 10, 'coco'], ['花生（厦门风味）', 12, 'peanut']];
    // 玩法设计 12-03：背包里有「冰淇淋券」就免费换一个（每次用一张）
    const ICN = '冰淇淋券', icN = () => ctx.game && ctx.game.countItem ? ctx.game.countItem(ICN) : 0;
    ia(1, F, 0, 1.1, 1.8, () => ['买个冰淇淋', icN() ? `有 ${icN()} 张冰淇淋券 · 免费换一个` : '¥15 · 体力 +10'], () => {const nc = icN(); openMenu(nc ? `冰淇淋车 · 用券免费（还有 ${nc} 张）` : '冰淇淋车 · ¥15 一个', FL.map(([n, st, id]) => ({n, id:'mall_icecream_'+id, sub: (nc ? '用券免费 · ' : '') + '体力 +' + st, act: () => {
      const free=nc>0;
      if(free&&!icN()){say('冰淇淋券已用完','请重新选择口味');return}
      if(!free&&(ctx.wallet?.money??Infinity)<15){say('余额不足','冰淇淋需要 ¥15');return;}
      const ice={n:n+'冰淇淋',p:free?0:15,st,kind:'food',id:'mall_icecream_'+id,d:'世茂商场 2F 冰淇淋车 · '+n+'口味',where:'世茂商场 · 冰淇淋车'};
      const pay=iceCheckout(ctx.game,ice,buy);
      if(diningOn){if(!dine(ctx,{name:ice.where},'cart',ice,pay))say('请稍候','当前互动结束后再来');return}
      const r=pay();if(!r.ok)return; say(n + '冰淇淋，好凉！', (free ? '用了一张冰淇淋券 · ' : '') + '体力 +' + r.gain);}})));});
  }

  // ---------- 文创市集（南边三个小摊） ----------
  {const ST = [['手绘明信片', '#e86a5a', [['鼓浪屿明信片', 10], ['双子塔夜景明信片', 10]]], ['贝壳风铃', '#4a9fd8', [['贝壳风铃', 25], ['小船摆件', 30]]], ['闽南剪纸', '#d2382f', [['剪纸 · 福', 20], ['剪纸 · 白鹭', 20]]]];
    ST.forEach(([nm, c, goods], i) => {const F = at(-9 + i * 9, -31, 0, L1), cm = M(c);
      F.b(0, 0, 2.0, .85, .9, 0, woodM); F.b(0, .46, 2.0, .7, .02, .1, cm); for (const [u, v] of [[-1, -.5], [1, -.5], [-1, .55], [1, .55]]) F.c(u, v, .03, .03, 0, v > 0 ? 2.25 : 2.45, steelM, 6);
      F.b(0, 0, 2.3, .06, 1.4, 2.35, cm, 0, .12); F.pl(0, .7, 1.6, .3, 2.05, signM(nm, null, c, '#ffffff', 384, 72));
      if (i === 0) for (let k = 0; k < 8; k++) if(!crafted)F.b(-.8 + k * .23, rr(-.2, .2), .16, .01, .11, .86, M(['#f6cf5a', '#7cc3f0', '#f29bb8', '#ffffff'][k % 4]), rr(-.4, .4));
      if (!crafted && i === 1) {for (let k = 0; k < 5; k++) {const u = -.8 + k * .4; F.c(u, .35, .004, .004, 1.45, 2.3, steelM, 4); for (let q = 0; q < 4; q++) F.c(u - .06 + q * .04, .35, .012, .012, 1.25 + (q % 2) * .1, 1.5, M('#efe9de', {metalness: .3}), 6);} F.s(.5, .95, -.1, .12, M('#f4d8c0'), 1.4, .5, 1);}
      if (!crafted && i === 2) {for (let k = 0; k < 4; k++) F.pl(-.75 + k * .5, -.43, .4, .4, 1.6, M('#d2382f', {side: DS}), PI); for (let k = 0; k < 5; k++) F.b(-.8 + k * .4, 0, .3, .01, .3, .86, M('#d2382f'));}
      standP(1, F, 0, -.85, 0); blk(1, ...F.p(0, -.2), 2.4, 1.8, 0);
      ia(1, F, 0, 1.1, 1.8, () => [nm, '鹭岛文创市集 · 买点小东西'], () => openMenu('鹭岛文创市集 · ' + nm, goods.map(([n, p]) => ({n, sub: '¥' + p, act: () => {const k = toBag(n, p, '世茂商场 · 文创市集'); if (!k) return; say('买到「' + n + '」', `放进背包了（共 ${k} 个）`);}}))));});
    const S2 = at(0, -28.6, 0, L1); S2.b(-4.5, 0, .1, 3.0, .1, 0, goldM); S2.b(4.5, 0, .1, 3.0, .1, 0, goldM); S2.b(0, 0, 9.2, .5, .08, 2.9, M('#7e1d17')); S2.pl(0, .05, 9, .42, 3.15, signM('鹭岛文创市集 · 周末限定', null, '#7e1d17', '#f6dc8f', 1024, 48));
    blkC(1, ...S2.p(-4.5, 0), .2); blkC(1, ...S2.p(4.5, 0), .2);
  }

  // =================================================================================
  // ================================ 3F ============================================
  // =================================================================================
  // [名称, 价格, 体力, 描述, 图鉴 id]：都是街边同款，id、价格、体力跟 game.js 的街边小吃一致（吃了算进美食图鉴，「尝一尝××」委托也认）
  const DISH = [['沙茶面', 25, 35, '汤头浓得发红，加了大肠和鱿鱼', 'scm'], ['海蛎煎', 20, 25, '外脆里嫩，蘸一点甜辣酱', 'hlj'], ['土笋冻', 10, 10, '看着吓人，吃着 Q 弹，配芥末和蒜蓉', 'tsd'], ['花生汤', 8, 15, '花生炖得一抿就化，甜甜的', 'hst'], ['烧肉粽', 15, 30, '香菇、卤肉、栗子，一口下去全是料', 'rz']];
  // ---------- 闽南小吃档口 + 美食广场 ----------
  function atDiningSeat(k,pos,a,level,top,reach,side=1){
    const [x,z]=toW(...pos);
    return {x,z,y:Y0+LV[k]+level,a:TH+a,top:top-level,reach,side}
  }
  function dineAtSpot(o,s,where,after,prepare){
    // 预付订单离席可继续取餐，吃完这份才清掉叫号或实体杯。
    const food={n:o.n,st:o.st,p:0,kind:'food',id:o.id,d:o.d,where};
    return ctx.tablePlay.eat(food,{seat:s,prepaid:true,prepare,after,pay:()=>buy(food)})
  }
  const FOOD = {order: null, num: 21 + Math.floor(Math.random() * 30)};
  {const SF = SHOPF.minnan, F = SF ? shopAt('minnan', 0, SF.w.D - 1.3, PI) : at(45, -34.2, 0, L2);   // 档口搬进 3F 闽南小吃店：靠后墙、朝门口；美食广场桌椅大部分留在店门口走廊，店里加两张
    F.b(0, -1.05, 7.4, 3.5, .15, 0, woodD);
    const menu = cvs(1024, 160, q => {q.fillStyle = '#2b1d14'; q.fillRect(0, 0, 1024, 160); DISH.forEach(([n, p], i) => {const x = 12 + i * 202; q.fillStyle = ['#c0392b', '#e8a33d', '#6b4a32', '#d9a441', '#3f8f45'][i]; q.fillRect(x, 12, 190, 96); q.fillStyle = '#fff6e4'; q.textAlign = 'center'; q.textBaseline = 'middle'; fit(q, n, 170, 40, x + 95, 60); q.fillStyle = '#ffd24a'; fit(q, '¥' + p, 170, 34, x + 95, 134);});});
    F.pl(0, -.97, 6.8, 1.06, 2.25, texM(menu, .8)); F.pl(0, -.97, 4.2, .5, 3.1, signM('闽南小吃', '沙茶面 · 海蛎煎 · 土笋冻 · 花生汤 · 烧肉粽', '#7e1d17', '#f6dc8f', 512, 80));
    F.b(0, 0, 7, 1.0, 1.0, 0, whiteM); F.b(0, 0, 7.2, .06, 1.1, 1.0, M('#8f7b62', {roughness: .2})); F.b(0, .3, 6.8, .4, .02, 1.06, glassM); F.b(0, .5, 7, .05, .02, .9, ledM);
    for (const u of [-2.6, -1.7]) {F.c(u, -.15, .3, .3, 1.06, 1.45, steelM, 20);} F.b(-.3, -.15, .9, .04, .5, 1.06, steelM);
    for (let k = 0; k < 4; k++) F.c(.8 + k * .3, .1, .1, .07, 1.06, 1.12 + k * 0, M('#ffffff'), 14);
    const nc = cvs(256, 96, () => {}), nM = texM(nc, 1); F.b(2.6, -.95, 1.3, .55, .08, 2.85, darkM); F.pl(2.6, -.905, 1.2, .45, 3.12, nM);
    FOOD.draw = t => {const q = nc.getContext('2d'); q.fillStyle = '#111'; q.fillRect(0, 0, 256, 96); q.fillStyle = '#ff4a2a'; q.font = 'bold 26px ' + FONT; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('请取餐', 128, 26); q.font = 'bold 44px Consolas,monospace'; q.fillText(t, 128, 66); nM.map.needsUpdate = nM.emissiveMap.needsUpdate = true;}; FOOD.draw(qn(FOOD.num - 1));
    FOOD.steam = []; for (let k = 0; k < 6; k++) {const m = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0, depthWrite: false}), me = mesh(new THREE.SphereGeometry(.12, 8, 6), m); FOOD.steam.push({me, m, t: k * .4, u: k % 2 ? -2.6 : -1.7});} FOOD.F = F;
    standP(2, F, -2.1, -.6, 0, 1, '#ffffff'); standP(2, F, 1.2, -.6, 0, 1, '#ffffff'); standP(2, F, -1.2, 1.1, PI); standP(2, F, -1.2, 1.8, PI);
    blk(2, ...F.p(0, -.45), 7.6, 2.2, F.r);
    const stand=ia(2, F, .8, 1.15, 2.2, () => FOOD.order ? [FOOD.order.called && diningOn?'取餐入座':'等叫号…', `你的号是 ${qn(FOOD.order.num)}`] : ['点一份闽南小吃', '沙茶面 · 海蛎煎 · 土笋冻……'], () => {if (FOOD.order?.called && diningOn) {
        const o=FOOD.order;
        dine(ctx,{name:'世茂 · 闽南小吃'},'food',o,()=>{
          FOOD.order=null;
          return buy({n:o.n,st:o.st,kind:'food',id:o.id,d:o.d,where:'世茂商场 · 闽南小吃'})
        },{prepaid:true,cancel:()=>say('已为你留餐','到取餐处拿回'+o.n)});
        return;
      }
      if (FOOD.order) {say('还在做', `你的号是 ${qn(FOOD.order.num)}，听到叫号就好`); return;}
      openMenu('闽南小吃 · 点餐', DISH.map(([n, p, st, d, id]) => ({n, id, sub: `¥${p} · 体力 +${st}`, act: () => {if (!buy({n, p, where: '世茂商场 · 闽南小吃'}).ok) return;   // 点餐时付钱；叫号取餐时才吃（回体力、记图鉴，见 foodTick）
        FOOD.order = {n, st, d, id, num: FOOD.num++, t: 0}; say(`点了一份${n}`, `取餐号 ${qn(FOOD.order.num)} · 先找个位子坐，叫号了会通知`);}})));});
    // 桌椅
    const tableM = M('#f4f1ea', {roughness: .3}), chairM = M('#c98a4a', {roughness: .6}), bowlM = M('#ffffff', {roughness: .3}), soupM = M('#c0602a', {roughness: .3});
    const TP = []; for (const x of [37, 45, 53]) for (const z of [-27.6, -23.2]) TP.push([x, z]); if (SF) for (const u of [-1.9, 1.9]) TP.push(SF.F.p(u, 2.4));
    let n = 0; for (const [x, z] of TP) {const T3 = at(x, z, 0, L2); T3.c(0, 0, .55, .55, .72, .76, tableM, 24); T3.c(0, 0, .04, .04, 0, .72, steelM, 8); T3.c(0, 0, .25, .28, 0, .02, steelM, 16);
      const seats = []; for (const [u, v, rr_] of [[0, .78, PI], [0, -.78, 0], [.78, 0, -PI / 2], [-.78, 0, PI / 2]]) {const C = at(...T3.p(u, v), rr_, L2); C.b(0, 0, .42, .05, .42, .43, chairM); C.b(0, -.2, .42, .42, .04, .48, chairM); for (const [a, b] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) C.c(a, b, .015, .015, 0, .43, steelM, 6);
        const busy = ((n * 7 + seats.length * 3) % 10) < 4; if (busy) {sitP(2, C, 0, .02); const [bx, bz] = T3.p(u * .55, v * .55); (ctx.foodDecor = ctx.foodDecor || []).push({parent: root, x: bx, y: L2 + .765, z: bz, ry: rr_, id: DISH[(n + seats.length) % DISH.length][4]});}   // 生图建模 12-03：桌上摆真的闽南小吃模型（food3d.js 合并成 1 次绘制），原来是圆柱占位碗
        seats.push({C, busy});}
      n++; blkC(2, x, z, 1.25);
      const idx=n-1;
      ia(2, T3, 0, 0, 2.1, () => FOOD.order?.called&&diningOn?['入座取餐',FOOD.order.n]:['找个位子坐', FOOD.order ? '等叫号' : '闽南小吃 · 点单或入座'], () => {const P = ctx.__P, [lx, lz] = toL(P.x, P.z); let best = null, bd = 1e9; for (const s of seats) if (!s.busy) {const [x2, z2] = s.C.p(0, 0), d = Math.hypot(x2 - lx, z2 - lz); if (d < bd) {bd = d; best = s;}}
        if(!best){say('这桌坐满了','换一桌吧');return}
        const o=FOOD.order,C=best.C,place=C.p(0,.02);
        if(o?.called&&diningOn){
          const s=atDiningSeat(2,place,C.r,.487,.789,.515,idx%2?1:-1);
          return dineAtSpot(o,s,'世茂商场 · 闽南小吃',()=>{if(FOOD.order===o)FOOD.order=null},
            idx<6?undefined:()=>clearCover(ctx.retailDining?.minnan,idx===6?-1.9:1.9,2.4))
        }
        const sit=()=>{seat(2,...place,-.5,[Math.sin(C.r),Math.cos(C.r)],C.p(0,.95));say('坐下了',o?'等叫号 · F 起身':'F 起身')};
        if(o||!diningOn)return sit();
        openMenu('闽南小吃 · 美食广场',[{n:'餐桌点单',sub:'听到叫号在这里取餐',act:stand.act},{n:'坐下休息',sub:'F 起身',act:sit}])
      });
    }
  }
  const foodTick = (dt, vis) => {if (vis) for (const s of FOOD.steam) {s.t += dt; if (s.t > 2.4) s.t = 0; const k = s.t / 2.4, [x, z] = FOOD.F.p(s.u + Math.sin(s.t * 2) * .05, -.15); s.me.position.set(x, L2 + 1.5 + k * .9, z); s.me.scale.setScalar(.5 + k * 1.6); s.m.opacity = .35 * (1 - k) * Math.min(1, k * 5);}
    const o = FOOD.order; if (!o) return; o.t += dt; if (o.t > 6 && !o.called) {o.called = true; FOOD.draw(qn(o.num)); ding(); say(`📢「请 ${qn(o.num)} 号顾客取餐」`, `${o.n}好了 · 柜台或餐桌取餐`);}
    if (!diningOn && o.t > 9) {
      const eat=()=>buy({n:o.n,st:o.st,kind:'food',id:o.id,d:o.d,where:'世茂商场 · 闽南小吃'});
      FOOD.order = null; const r = eat(); say(`${o.n}，好吃！`, `${o.d} · 体力 +${r.gain || 0}`);}};

  // ---------- 万达影城：售票机、爆米花、海报、检票口 ----------
  const CIN = {ticket: null, popcorn: false};
  // 电影票存进 localStorage：xm.mall.movie = 手里几张票，xm.mall.movieFilm = 买的是哪一部；刷新后票还在
  // 片单：内容表里给商场影城的开放授权短片（media.js / mediadata.js）；每项 [中文名, 简介, 序号, 内容表条目]
  const FILMS = filmList('mall').map((m, i) => [m.title, m.sub, i, m]);
  if ((+ls('movie', 0) || 0) > 0) CIN.ticket = {i: clamp(Math.floor(+ls('movieFilm', 0) || 0), 0, FILMS.length - 1)};
  const setTicket = i => {const n = Math.max(0, (+ls('movie', 0) || 0) + (i === null ? -1 : 1)); lsSet('movie', n); if (i !== null) lsSet('movieFilm', i); CIN.ticket = i === null ? (n > 0 ? CIN.ticket : null) : {i};};
  {for (let i = 0; i < 2; i++) {const F = at(35.6 + i * 1.3, 27.6, PI, L2); F.b(0, 0, .8, 1.55, .5, 0, darkM); F.pl(0, .255, .62, .5, 1.15, texM(signC('购票', '万达影城自助售票', '#1d3a7a', '#ffffff', 256, 200), .9)); F.b(0, .28, .6, .04, .14, .78, steelM); F.b(0, 0, .8, .1, .5, 1.55, M('#c0392b'));
      blk(2, ...F.p(0, 0), .9, .6, F.r);}
    ia(2, at(36.25, 27.6, PI, L2), 0, 1.0, 2.0, () => CIN.ticket ? ['已经买好票了', `《${FILMS[CIN.ticket.i][0]}》· 去右边检票口`] : ['自助购票', `¥45 · ${FILMS.length} 部短片`], () => {if (CIN.ticket) {say('票已经买了', `《${FILMS[CIN.ticket.i][0]}》· 检票口在右边`); return;}
      const got = i => {setTicket(i); blip(880, .1); say(`买到《${FILMS[i][0]}》的票`, '检票口在右边，要不要先来桶爆米花？');};
      const U = window.xmUI;
      if (U && U.mediaPicker) {   // UI 的选片卡（mediaui.js）：每部片 ¥45，钱不够面板不关、提示还差多少
        const pk = U.mediaPicker(FILMS.map(f => Object.assign({}, f[3], {price: 45})), it => {const i = FILMS.findIndex(f => f[3].id === it.id); if (i < 0) return false;
          if (!pay(45, '电影票 · ' + it.title)) {pk.msg(`钱不够：票价 ¥45，手里只有 ¥${ctx.wallet ? ctx.wallet.money : 0}`); return false;} got(i);}, {title: '万达影城 · 今日排片', money: ctx.wallet ? ctx.wallet.money : 0});
        return;}
      openMenu('万达影城 · 选一部电影（¥45）', FILMS.map(([n, sub], i) => ({n: '《' + n + '》', sub, act: () => {if (!pay(45, '电影票 · ' + n)) return; got(i);}})));});
    const F = at(41.2, 27.1, PI, L2), red = M('#d2382f');
    F.b(0, 0, 1.4, .9, .8, .15, red); for (let k = 0; k < 4; k++) F.b(-.52 + k * .35, .405, .14, .9, .01, .15, whiteM); F.b(0, 0, 1.25, .75, .68, 1.05, glassM); for (const [u, v] of [[-.62, -.33], [.62, -.33], [-.62, .33], [.62, .33]]) F.c(u, v, .02, .02, 1.05, 1.8, red, 6);
    for (let k = 0; k < 70; k++) F.s(rr(-.55, .55), 1.1 + rn() * rn() * .35, rr(-.28, .28), .045, M('#f6dc8f', {roughness: 1, emissiveIntensity: .5}));
    F.c(0, 0, .14, .12, 1.55, 1.75, steelM, 14); F.b(0, 0, 1.5, .14, .9, 1.8, red); F.pl(0, .456, 1.3, .16, 1.87, signM('爆米花 ¥18', null, '#d2382f', '#ffffff', 384, 48));
    for (const u of [-.5, .5]) add(new THREE.CylinderGeometry(.15, .15, .08, 14).rotateZ(PI / 2).rotateY(F.r).translate(...(([x, z]) => [x, L2 + .15, z])(F.p(u, .42))), blackM);
    standP(2, F, 0, -.8, 0, 1, '#c0392b'); blk(2, ...F.p(0, -.2), 1.6, 1.6, F.r);
    ia(2,F,0,1,1.7,()=>['买一桶爆米花','¥18 · 体力 +8 · 看电影更香'],()=>{
      ctx.tablePlay.eat({n:'焦糖爆米花',p:18,st:8,kind:'food',id:'mall_popcorn',d:'万达影城门口的一大桶焦糖爆米花',where:'世茂商场 · 万达影城'},{after:()=>{CIN.popcorn=true}})
    });
    // 海报灯箱
    FILMS.forEach(([n, sub], i) => {const P2 = at(45.6 + i * 2.6, 28.6, PI, L2); P2.b(0, 0, 1.45, 2.4, .16, .1, darkM); P2.pl(0, .085, 1.3, 2.15, 1.3, texM(poster(i), .8)); P2.b(0, .09, 1.45, .04, .02, 2.46, ledM); blk(2, ...P2.p(0, 0), 1.5, .3, P2.r);
      ia(2, P2, 0, .9, 1.4, () => ['看看海报', `《${n}》· ${sub}`], () => {const m = FILMS[i][3]; say(`《${n}》${m.en ? '（' + m.en + '）' : ''}`, `${sub} · ${m.author || ''} 出品 · ${m.license || ''}`);});});
    // 检票口
    const G = at(56.6, 26.8, PI, L2); for (const u of [-1.9, 1.9]) G.b(u, 0, .16, 2.8, .16, 0, M('#1e1e22')); G.b(0, 0, 4.0, .55, .2, 2.8, M('#1e1e22')); G.pl(0, .105, 3.8, .45, 3.07, signM('万达影城 · 检票口', '凭票入场 · 1 号厅', '#1e1e22', '#e3c27a', 768, 90));
    for (const u of [-.7, .7]) {G.b(u, 0, .28, .95, .8, 0, steelM); G.b(u - Math.sign(u) * .32, .1, .4, .04, .04, .9, steelM);} G.b(0, -1.8, 3.6, .01, 3.2, 0, M('#5a1d1d', {roughness: 1}));
    blk(2, ...G.p(0, 0), 4.2, .9, G.r);
    ia(2, G, 0, 1.2, 2.0, () => CIN.ticket ? ['检票入场', `《${FILMS[CIN.ticket.i][0]}》· 1 号厅`] : ['检票口', '先去左边售票机买票'], () => {if (!CIN.ticket) {say('请出示电影票', '售票机在左边，¥45 一张'); return;}
      const i = CIN.ticket.i; setTicket(null); seat(2, ...G.p(0, 1.2), 0, [0, 1], G.p(0, 1.6), 'movie', {lock: true}); playFilm(i, CIN.popcorn); CIN.popcorn = false;});
    // 门口立牌
    const SD = at(61, 25.4, PI, L2); SD.b(0, 0, .8, .1, .5, 0, darkM); SD.pl(0, .02, 1.6, 2.4, 1.3, texM(cvs(256, 384, q => {q.fillStyle = '#7fc8e8'; q.fillRect(0, 0, 256, 384); q.fillStyle = '#2f6fc0'; q.fillRect(0, 270, 256, 114); drawEgret(q, 128, 170, 1.5, 0); q.fillStyle = '#ffffff'; q.textAlign = 'center'; q.font = `bold 34px ${FONT}`; q.fillText('鹭岛奇遇', 128, 320); q.font = `20px ${FONT}`; q.fillText('热映中 · 1 号厅', 128, 354);}), .7, {transparent: true}));
    blk(2, ...SD.p(0, 0), .9, .6, SD.r);
  }
  function drawEgret(q, x, y, s, flap) {q.save(); q.translate(x, y); q.scale(s, s); q.fillStyle = '#ffffff'; q.strokeStyle = '#ffffff'; q.lineCap = 'round';
    q.beginPath(); q.ellipse(0, 0, 26, 10, -.1, 0, 7); q.fill(); q.lineWidth = 5; q.beginPath(); q.moveTo(20, -4); q.quadraticCurveTo(34, -22, 30, -34); q.stroke(); q.beginPath(); q.arc(31, -36, 5, 0, 7); q.fill();
    q.fillStyle = '#f2c230'; q.beginPath(); q.moveTo(35, -37); q.lineTo(50, -34); q.lineTo(35, -33); q.fill(); q.fillStyle = '#ffffff';
    const w = Math.sin(flap) * 26; q.beginPath(); q.moveTo(-8, -4); q.quadraticCurveTo(-20, -30 - w, -50, -26 - w); q.quadraticCurveTo(-24, -10, 10, -4); q.fill();
    q.strokeStyle = '#222'; q.lineWidth = 2.5; q.beginPath(); q.moveTo(-20, 4); q.lineTo(-44, 14); q.stroke(); q.restore();}
  function poster(i) {return cvs(256, 420, q => {const W = 256, H = 420, m = FILMS[i] && FILMS[i][3];
    if (m && !m.test) {const pal = [['#7fc8ff', '#2f6fc0', '#ffd24a'], ['#e8f4ff', '#8fb8d8', '#e8433a'], ['#ffd9a0', '#d08a4a', '#4a8a3a']][i % 3];
      const g = q.createLinearGradient(0, 0, 0, H); g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]); q.fillStyle = g; q.fillRect(0, 0, W, H);
      q.fillStyle = 'rgba(255,255,255,.25)'; for (let k = 0; k < 7; k++) {q.beginPath(); q.arc((k * 67) % W, 60 + (k * 53) % 220, 18 + (k % 3) * 10, 0, 7); q.fill();}
      q.fillStyle = pal[2]; q.beginPath(); q.arc(W / 2, 170, 58, 0, 7); q.fill(); q.fillStyle = '#fff'; q.font = `bold 46px ${FONT}`; q.textAlign = 'center'; q.fillText('▶', W / 2 + 6, 186);
      q.fillStyle = 'rgba(0,0,0,.5)'; q.fillRect(0, H - 120, W, 120); q.fillStyle = '#fff'; fit(q, m.title, W - 20, 34, W / 2, H - 80); q.font = `14px ${FONT}`; q.fillText(m.en || '', W / 2, H - 54); q.font = `12px ${FONT}`; q.fillStyle = 'rgba(255,255,255,.8)'; q.fillText(`${m.author} · ${m.license}`, W / 2, H - 32); q.fillText('万达影城 · 正在热映', W / 2, H - 12); return;}
    if (i === 0) {const g = q.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffb36b'); g.addColorStop(.55, '#ff7a6b'); g.addColorStop(.56, '#2f6fc0'); g.addColorStop(1, '#173a6a'); q.fillStyle = g; q.fillRect(0, 0, W, H); q.fillStyle = '#ffe9a0'; q.beginPath(); q.arc(180, 200, 34, 0, 7); q.fill(); drawEgret(q, 110, 140, 1.3, 1);}
    else if (i === 1) {q.fillStyle = '#0b1530'; q.fillRect(0, 0, W, H); for (let k = 0; k < 60; k++) {q.fillStyle = 'rgba(255,255,255,' + Math.random() + ')'; q.fillRect(Math.random() * W, Math.random() * 200, 2, 2);} q.fillStyle = '#1d2a4a'; q.beginPath(); q.moveTo(70, 330); q.quadraticCurveTo(80, 120, 110, 60); q.lineTo(125, 330); q.fill(); q.beginPath(); q.moveTo(140, 330); q.quadraticCurveTo(150, 150, 175, 95); q.lineTo(190, 330); q.fill();
      for (let k = 0; k < 40; k++) {q.fillStyle = '#ffd27a'; q.fillRect(78 + Math.random() * 40, 120 + Math.random() * 200, 3, 2); q.fillRect(146 + Math.random() * 40, 150 + Math.random() * 170, 3, 2);} for (const [x, y, c] of [[60, 90, '#ff5a7a'], [200, 70, '#7affc0'], [210, 150, '#ffd24a']]) for (let a = 0; a < 16; a++) {q.strokeStyle = c; q.lineWidth = 2; q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(a / 16 * 6.28) * 26, y + Math.sin(a / 16 * 6.28) * 26); q.stroke();}}
    else {q.fillStyle = '#ffd24a'; q.fillRect(0, 0, W, H); q.fillStyle = '#2a2b2f'; q.fillRect(0, 250, W, 90); q.fillStyle = '#fff'; for (let k = 0; k < 5; k++) q.fillRect(k * 60, 292, 30, 6); q.fillStyle = '#2f9fd8'; q.fillRect(80, 200, 90, 40); q.fillStyle = '#222'; q.beginPath(); q.arc(95, 248, 16, 0, 7); q.arc(160, 248, 16, 0, 7); q.fill(); q.fillStyle = '#2f9fd8'; q.fillRect(108, 150, 40, 52); q.fillStyle = '#f2c230'; q.beginPath(); q.arc(128, 140, 18, 0, 7); q.fill(); q.fillStyle = '#e86a5a'; q.fillRect(150, 176, 34, 30);}
    q.fillStyle = 'rgba(0,0,0,.45)'; q.fillRect(0, H - 82, W, 82); q.fillStyle = '#fff'; q.textAlign = 'center'; fit(q, FILMS[i][0], W - 20, 40, W / 2, H - 48); q.font = `16px ${FONT}`; q.fillText(FILMS[i][1] + ' · 万达影城', W / 2, H - 16);});}

  // ---------- VR 体验舱 ×2 ----------
  {for (let i = 0; i < 2; i++) {const F = at(-40.4 + i * 2.8, 26.2, PI, L2);
      F.c(0, 0, .95, 1.0, 0, .22, darkM, 28); add(new THREE.TorusGeometry(.97, .025, 6, 40).rotateX(PI / 2).translate(...(([x, z]) => [x, L2 + .2, z])(F.p(0, 0))), M('#7affe0', {emissive: '#3affd0', emissiveIntensity: 1.6}));
      F.c(0, -.1, .12, .16, .22, .75, steelM, 12);
      const sh = new THREE.SphereGeometry(.78, 24, 16, PI, PI, 0, PI * .8).scale(1, 1.1, 1).rotateY(F.r); {const [x, z] = F.p(0, -.05); add(sh.translate(x, L2 + 1.35, z), M('#ffffff', {side: DS, roughness: .25, metalness: .2}));}
      F.b(0, .05, .62, .16, .55, .75, leatherM); F.b(0, -.3, .6, .7, .14, .85, leatherM, 0, -.2); F.b(.3, .2, .08, .06, .3, .98, steelM); F.b(0, .1, .22, .1, .12, 1.95, darkM); F.c(0, .1, .01, .01, 1.95, 2.35, blackM, 4);
      blkC(2, ...F.p(0, 0), 1.05);
      ia(2, F, 0, 1.5, 1.8, () => ['VR 体验 · 海上过山车', '¥20 · 12 秒'], () => {if (game) return; if (!pay(20, 'VR 体验')) return; seat(2, ...F.p(0, .05), -.4, [0, 1], F.p(0, 1.6), 'movie', {lock: true}); playFilm(3, false);});}
    const S2 = at(-38.2, 23.6, PI, L2); S2.c(0, 0, .03, .03, 0, 1.0, steelM); S2.b(0, 0, .7, .45, .03, .95, darkM); S2.pl(0, .02, .66, .41, 1.17, signM('VR 体验馆', '海上过山车 ¥20', '#101820', '#7affe0', 256, 160)); blkC(2, ...S2.p(0, 0), .3);
  }

  // =================================================================================
  // =========================== 每层：花池长椅、灯箱、条幅、导览 ======================
  // =================================================================================
  const bench=[];
  function island(k, x, z, r = 0) {bench.push([k,x,z,r]);const F = at(x, z, r, LV[k]);
    F.b(0, 0, 3.2, .55, 1.0, 0, whiteM); F.b(0, 0, 3.0, .03, .8, .53, soilM);
    F.c(0, 0, .09, .12, .55, 2.1, trunkM, 8); F.s(0, 2.5, 0, .75, greenM, 1.1, 1, 1.1); F.s(.4, 2.2, .2, .5, greenM); F.s(-.45, 2.25, -.1, .55, greenM);
    for (const u of [-1.1, 1.1]) F.s(u, .75, 0, .32, greenM, 1.2, .8, 1);
    for (const sv of [-1, 1]) {const B = at(...F.p(0, sv * .95), r + (sv < 0 ? PI : 0), LV[k]); B.b(0, 0, 2.4, .06, .48, .42, woodM); for (const u of [-1, 1]) B.b(u, 0, .06, .42, .44, 0, steelM);
      for (const u of [-.65, .65]) if (((x * 3 + z * 7 + u * 10 + sv * 5 + k * 11) | 0) % 3 === 0) sitP(k, B, u, -.02);}
    blk(k, x, z, 3.4, 3.0, r);}
  for (const [k, x, z, r] of [[0, -30, 26.5, 0], [0, 30, 26.5, 0], [0, -56, 27, 0], [0, 56, 27, 0], [0, -25, -31.5, 0], [0, 66, -31.5, 0], [0, 78.5, -16, PI / 2], [0, -78.5, 16, PI / 2],
    [1, -56, 26.5, 0], [1, 56, 26.5, 0], [1, -45, -31, 0], [1, 45, -31, 0], [1, -78.5, -14, PI / 2], [1, 78.5, -12, PI / 2],
    [2, -56, 26.5, 0], [2, -45, -31, 0], [2, -22, -31, 0], [2, 66, -31, 0], [2, 78.5, 0, PI / 2], [2, -78.5, 0, PI / 2]]) island(k, x, z, r);
  // 小火车的乘客跟随车厢，在纯色组件合并后装入，保留顶点色。

  // 广告灯箱（两面）
  const ADS = [['冬季上新', '全场服饰 5 折起', '#c0392b'], ['周末亲子 DIY', '2F 儿童乐园旁', '#2f6fc0'], ['会员日', '积分双倍 · 停车免费 3 小时', '#5a4a8a'], ['美食节', '3F 闽南小吃 · 满 50 减 10', '#e8a33d']];
  for (const [k, x, z, r, a] of [[0, 25, -24, 0, 0], [0, -35, 24, 0, 1], [1, 25, -27, 0, 2], [1, -20, -29, 0, 0], [2, 25, -27, 0, 3], [2, -26, 24, 0, 1]]) {const F = at(x, z, r, LV[k]), m = texM(cvs(256, 512, q => {const [t, s, c] = ADS[a], g = q.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, c); g.addColorStop(1, '#1e1e22'); q.fillStyle = g; q.fillRect(0, 0, 256, 512);
      q.fillStyle = 'rgba(255,255,255,.15)'; q.beginPath(); q.arc(200, 120, 90, 0, 7); q.fill(); q.fillStyle = '#fff'; q.textAlign = 'center'; fit(q, t, 230, 46, 128, 300); q.font = `20px ${FONT}`; fit(q, s, 236, 20, 128, 350, ''); q.font = `14px ${FONT}`; q.fillText('世茂 Emall', 128, 480);}), .9);
    F.b(0, 0, 1.1, 2.3, .26, 0, M('#d8d8dc', {metalness: .6, roughness: .3})); F.pl(0, .135, .96, 2.0, 1.2, m); F.pl(0, -.135, .96, 2.0, 1.2, m, PI); blk(k, x, z, 1.2, .4, r);}

  // 吊在走廊上空的条幅（两面）
  {const ban = [['鹭岛生活', '生活美学'], ['海风市集', '潮流亲子'], ['厦门风味', '餐饮娱乐']].map(([a,b],i)=>texM(cvs(256,640,q=>{
      const g=q.createLinearGradient(0,0,0,640);
      g.addColorStop(0,['#143849','#48304f','#6d271f'][i]);g.addColorStop(1,['#357e78','#af7170','#b56837'][i]);
      q.fillStyle=g;q.fillRect(0,0,256,640);q.lineWidth=3;q.strokeStyle='#eac488';q.strokeRect(14,14,228,612);
      q.textAlign='center';q.fillStyle='#ffdea2';q.font='bold 58px Arial';q.fillText((i+1)+'F',128,106);
      q.fillStyle='#fff4d4';q.font='bold 51px '+FONT;[...a].forEach((ch,j)=>q.fillText(ch,128,193+j*67));
      q.font='28px '+FONT;q.fillText(b,128,472);
      for(let j=0;j<3;j++){q.beginPath();q.arc(128,645+j*23,110,Math.PI*1.16,Math.PI*1.84);q.stroke()}
    }),.53));
    const CEIL = [LV[1] - .45, LV[2] - .45, 16 - .45];
    for (let k = 0; k < 3; k++) for (const [x, z, i] of [[-42, 28.5, 0], [-18, 28.5, 1], [18, 28.5, 2], [42, 28.5, 0], [-42, -34, 1], [-18, -34, 2], [18, -34, 0], [42, -34, 1], [-80, 8, 2], [80, -2, 0]]) {const F = at(x, z, x > 70 || x < -70 ? 0 : PI / 2, CEIL[k]);
      F.pl(0, .01, .85, 1.87, -1.235, ban[k]); F.pl(0, -.01, .85, 1.87, -1.235, ban[k], PI); F.b(0, 0, .9, .04, .04, -.3, steelM); F.c(-.4, 0, .004, .004, -.3, 0, steelM, 4); F.c(.4, 0, .004, .004, -.3, 0, steelM, 4);}}

  // 扶梯口的楼层导览
  {const dir = texM(cvs(256, 512, q => {q.fillStyle = '#1e1e22'; q.fillRect(0, 0, 256, 512); q.fillStyle = '#e3c27a'; q.textAlign = 'left'; q.font = `bold 30px ${FONT}`; q.fillText('楼层导览', 24, 50);
    const R = [['3F', ['闽南小吃', '美食广场', '万达影城', 'VR 体验']], ['2F', ['为系 · 罗森', '打地鼠 · 投篮', '儿童乐园', '奖品兑换 · 市集']], ['1F', ['泡泡玛特 · 喜茶', '两两书吧', '新车展 · 小火车', '抓娃娃 · 许愿池']]];
    R.forEach(([f, it], i) => {const y = 100 + i * 135; q.fillStyle = '#e3c27a'; q.font = `bold 40px Arial`; q.fillText(f, 20, y + 30); q.fillStyle = '#ffffff'; q.font = `20px ${FONT}`; it.forEach((t, j) => q.fillText(t, 100, y + j * 27 + 6)); q.fillStyle = 'rgba(255,255,255,.2)'; q.fillRect(20, y + 112, 216, 1);});}), .8);
    for (const [k, x, z] of [[0, 18.8, -14.5], [1, 18.8, -14.5], [1, -18.8, -12.5], [2, -18.8, -12.5]]) {const F = at(x, z, PI, LV[k]); F.b(0, 0, .9, 1.9, .12, 0, darkM); F.pl(0, .065, .8, 1.6, 1.0, dir); F.pl(0, -.065, .8, 1.6, 1.0, dir, PI); blk(k, x, z, 1.0, .3, PI);}}

  // =================== 商场里不长树：之前城市行道树没避开商场，有几棵穿在走廊里 ===================
  {const inMall = (x, z) => {const [lx, lz] = toL(x, z); if (lx < -100 || lx > 100 || lz < -54 || lz > 48) return false; const qx = clamp(lx, -78, 78), qz = clamp(lz, -32, 26); return Math.hypot(lx - qx, lz - qz) <= 22;};
    const prev = ctx.noTree; ctx.noTree = (x, z) => inMall(x, z) || !!(prev && prev(x, z));
    // 地形高程在商场底下有几处比一楼地板还高（东头、西头最多高出 4 米），会从地板里冒出来盖住摆件：商场占地里一律压到地板下面
    const inFoot = (x, z) => {const [lx, lz] = toL(x, z); if (lx < -98 || lx > 98 || lz < -52 || lz > 46) return false; const qx = clamp(lx, -78, 78), qz = clamp(lz, -32, 26); return Math.hypot(lx - qx, lz - qz) <= 20;};
    const prevC = ctx.groundCap; ctx.groundCap = (x, z) => inFoot(x, z) ? Y0 + .5 : prevC ? prevC(x, z) : null;
    const m4 = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0), p = new V3();
    ctx.scene.traverse(o => {if (!o.isInstancedMesh || !o.userData.tree) return; let ch = false; for (let i = 0; i < o.count; i++) {o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); if (inMall(p.x, p.z)) {o.setMatrixAt(i, zero); ch = true;}} if (ch) o.instanceMatrix.needsUpdate = true;});}

  // =================== 双子塔模型有一大片斜玻璃（从塔身斜着落到西边地面）穿进了商场西头：只在商场体积里把它裁掉，外面看不变 ===================
  {const cs = Math.cos(TH), sn = Math.sin(TH), [cx, cz] = toW(0, -3), C = new V3(cx, Y0 + 11.3, cz), AX = new V3(cs, 0, -sn), AZ = new V3(sn, 0, cs), HS = new V3(97.5, 12, 48.5);
    // 挑出所有高过 80 米、占地和商场重叠的大网格（两座塔的外皮、那片斜玻璃）：塔身在一楼伸出了店面线，以前被旧店面贴图挡着
    const hitM = new Set(), bb = new THREE.Box3(), cn = [[-98, -52], [98, -52], [98, 46], [-98, 46]].map(([lx, lz]) => toW(lx, lz)), xs = cn.map(p => p[0]), zs = cn.map(p => p[1]);
    const MB = new THREE.Box3(new V3(Math.min(...xs), Y0 - 2, Math.min(...zs)), new V3(Math.max(...xs), Y0 + 24, Math.max(...zs)));
    ctx.scene.traverse(o => {if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || !o.geometry || o.parent === root || o.parent === MALL.inner) return; o.geometry.computeBoundingBox(); bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      if (bb.max.y - bb.min.y > 80 && bb.intersectsBox(MB)) {const [lx, lz] = toL((bb.min.x + bb.max.x) / 2, (bb.min.z + bb.max.z) / 2); if (Math.abs(lx) < 260 && Math.abs(lz) < 160) hitM.add(o);}});
    for (const o of hitM) {const m0 = o.material, m = m0.clone(), prevB = m0.onBeforeCompile, prevK = m0.customProgramCacheKey ? m0.customProgramCacheKey.bind(m0) : () => ''; o.material = m; m.onBeforeCompile = (sh, r) => {if (prevB) prevB(sh, r); sh.uniforms.uMC = {value: C}; sh.uniforms.uMX = {value: AX}; sh.uniforms.uMZ = {value: AZ}; sh.uniforms.uMH = {value: HS};
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMallW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMallW=(modelMatrix*vec4(transformed,1.)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMallW;uniform vec3 uMC,uMX,uMZ,uMH;').replace('void main() {', 'void main() {\n vec3 mq=vMallW-uMC; if(abs(dot(mq,uMX))<uMH.x&&abs(mq.y)<uMH.y&&abs(dot(mq,uMZ))<uMH.z) discard;');};
      m.customProgramCacheKey = () => prevK() + '|mallcut'; (ctx.onFrame = ctx.onFrame || []).push(() => {m.emissiveIntensity = m0.emissiveIntensity;});}
    ctx.__mallCut = hitM.size;}

  // =================== 商场正门：外壳模型（裙楼外立面）在门洞这里是一整片墙，人走到门口镜头贴到墙上满屏一片平面、然后穿墙进去 ===================
  // 在门洞范围（商场本地 x -3~13、z -57.5~-40.5 整个门厅、地面到一楼顶）把外壳的几层（外立面、玻璃门、灯带、店铺玻璃）裁开，露出后面本来就通的门厅；只裁外壳，商场室内（MALL.inner）和这里的摆件不动
  {const cs = Math.cos(TH), sn = Math.sin(TH), [cx, cz] = toW(5, -49), C = new V3(cx, Y0 + 3.2, cz), AX = new V3(cs, 0, -sn), AZ = new V3(sn, 0, cs), HS = new V3(7.95, 3.15, 8.5);
    const doCut = () => {ctx.scene.updateMatrixWorld(true); const rc = new THREE.Raycaster(); rc.camera = ctx.camera; rc.far = 40; const hit = new Set();
    for (const lx of [-2, 1, 5, 9, 12]) for (const y of [.8, 2.5, 4.2, 5.8]) {const [x0, z0] = toW(lx, -68), [x1, z1] = toW(lx, -40); rc.set(new V3(x0, Y0 + y, z0), new V3(x1 - x0, 0, z1 - z0).normalize());
      for (const h of rc.intersectObjects(ctx.scene.children, true)) {const o = h.object; if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) continue; let p = o, inner = false; while (p) {if (p === MALL.inner || p === root) inner = true; p = p.parent;} if (inner) continue;
        const [, hz] = toL(h.point.x, h.point.z); if (hz > -57.5 && hz < -40.5 && !(o.material.userData && o.material.userData.doorCut)) hit.add(o);}}
    for (const o of hit) {const m0 = o.material, m = m0.clone(), prevB = m0.onBeforeCompile, prevK = m0.customProgramCacheKey ? m0.customProgramCacheKey.bind(m0) : () => ''; o.material = m;
      m.onBeforeCompile = (sh, r) => {if (prevB) prevB(sh, r); sh.uniforms.uDoC = {value: C}; sh.uniforms.uDoX = {value: AX}; sh.uniforms.uDoZ = {value: AZ}; sh.uniforms.uDoH = {value: HS};
        if (!/vDoorCutW/.test(sh.vertexShader)) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDoorCutW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDoorCutW=(modelMatrix*vec4(transformed,1.)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDoorCutW;uniform vec3 uDoC,uDoX,uDoZ,uDoH;').replace('void main() {', 'void main() {\n vec3 dq2=vDoorCutW-uDoC; if(abs(dot(dq2,uDoX))<uDoH.x&&abs(dq2.y)<uDoH.y&&abs(dot(dq2,uDoZ))<uDoH.z) discard;');};
      m.customProgramCacheKey = () => prevK() + '|malldoor'; m.userData.doorCut = true; m.userData.noToy = true; (ctx.onFrame = ctx.onFrame || []).push(() => {m.emissiveIntensity = m0.emissiveIntensity;});}
    ctx.__mallDoorCut = (ctx.__mallDoorCut || 0) + hit.size;};
    doCut(); setTimeout(doCut, 3000); setTimeout(doCut, 12000);   /* 外壳有的网格是后面才加进来 / 被切块替换的，过几秒再补扫两次 */}

  // =================== S2 能走进去的店：店里按 F 的交互（玩法设计）===================
  // 价格和街边一个标准：街边有的同款（矿泉水、奶茶、冰棍、包子、明信片）同价同体力、同一个图鉴 id；新吃食按街边「每块钱回多少体力」定价
  // 每天的「商场店铺委托」在 game.js（MALLSHOP），这里买 / 吃的 id 前缀要对得上：heytea_、lawson_、为系·、泡泡玛特周边·、书名《》
  const SH = id => SHOPF[id] ? {F: SHOPF[id].F, k: SHOPF[id].w.k, D: SHOPF[id].w.D || 7.6} : null;
  const dirL = (F, u0, v0, u1, v1) => {const [a, b] = F.p(u0, v0), [c, d] = F.p(u1, v1); return [c - a, d - b];};   // 店里两点 → 商场本地方向（坐下时脸朝哪）
  const eatO = (n, p, st, id, d, where) => ({n, p, st, kind: 'food', id, d, where});
  const ate = (r, n, extra = '') => {if (!r.ok) return; say(n + '，' + pick(['好吃！', '真香', '舒服了']), (extra ? extra + ' · ' : '') + (r.gain ? '体力 +' + r.gain : '体力已经满了') + (r.first ? ' · 记进美食图鉴' : ''));};

  // ---------- 1F 喜茶：吧台点单 → 等出杯 → 出杯口取茶；门口高脚凳坐下喝 ----------
  const HEYTEA = {order: null, cup: null};
  {const S = SH('heytea'); if (S) {const {F, k, D} = S, W = '世茂商场 · 喜茶';
    // [名称, 价格（和吧台灯箱一致）, 体力, 描述, id]
    const TEA = [['多肉葡萄', 19, 15, '现剥葡萄果肉 + 绿妍茶底，上面一层芝士奶盖', 'heytea_grape'], ['芝芝莓莓', 19, 15, '草莓打成冰沙，配芝士奶盖', 'heytea_berry'],
      ['烤黑糖波波牛乳', 16, 13, '黑糖珍珠 + 鲜牛乳，热的也好喝', 'heytea_boba'], ['纯绿妍茶后', 9, 7, '清清爽爽一杯纯茶，不加糖', 'heytea_tea']];
    const cup = mesh(new THREE.CylinderGeometry(.075, .058, .24, 14), M('#e8a6b6', {roughness: .5})); cup.visible = false;
    const lid = mesh(new THREE.CylinderGeometry(.08, .08, .02, 14), M('#ffffff', {roughness: .3}), cup); lid.position.y = .13;
    {const [x, z] = F.p(1.1, D - 1.32); cup.position.set(x, LV[k] + 1.22, z);} HEYTEA.cup = cup;
    const teaOrder=ia(k, F, -1.4, D - 2.1, 1.7, () => HEYTEA.order ? (HEYTEA.order.ready ? ['奶茶好了', '去右边出杯口取'] : ['正在做…', HEYTEA.order.n + ' · 稍等一下']) : ['点一杯喜茶', '多肉葡萄 · 芝芝莓莓 · 波波牛乳……'], () => {
      if (HEYTEA.order) {say(HEYTEA.order.ready ? '你的' + HEYTEA.order.n + '好了' : '还在做', HEYTEA.order.ready ? '到右边出杯口拿' : '店员在摇，马上好'); return;}
      // 玩法设计 12-03：背包里有「喜茶 5 元券」（大转盘转到的）就自动用一张，每杯减 ¥5
      const G_ = ctx.game, CPN = '喜茶 5 元券', nc = G_ && G_.countItem ? G_.countItem(CPN) : 0;
      openMenu('喜茶 · 点单' + (nc ? ` · 有 ${nc} 张 5 元券，自动用一张` : ''), TEA.map(([n, p, st, d, id]) => {const q = nc ? Math.max(0, p - 5) : p; return {n, id, sub: nc ? `用券 ¥${q}（原价 ¥${p}）· 体力 +${st}` : `¥${p} · 体力 +${st}`, act: () => {
        if (nc && G_.countItem(CPN) > 0) {if (!pay(q, W + ' · ' + n + '（用 5 元券）')) return; G_.useItem(CPN);} else if (!pay(p, W + ' · ' + n)) return;   // 点单时付钱；取茶时才喝（回体力、记图鉴）
        HEYTEA.order = {n, st, d, id, t: 0, ready: false}; say(`点了一杯${n}`, nc ? '用了一张 5 元券 · 大约十秒，好了会叫你' : '大约十秒 · 好了会叫你'); blip(990, .1);}};}));});
    ia(k, F, 1.1, D - 2.1, 1.6, () => HEYTEA.order && HEYTEA.order.ready ? ['取茶', HEYTEA.order.n + ' · 出杯口'] : ['出杯口', HEYTEA.order ? '还在做…' : '先在左边吧台点单'], () => {const o = HEYTEA.order;
      if (!o) {say('出杯口还空着', '先到左边吧台点一杯'); return;} if (!o.ready) {say('还在做', '店员在摇了，再等几秒'); return;}
      const drink=()=>{HEYTEA.order=null;cup.visible=false;return buy(eatO(o.n,0,o.st,o.id,'1F 喜茶 · '+o.d,W))};
      if(diningOn){dine(ctx,{name:W},'drink',o,drink,{prepaid:true});return}
      ate(drink(),o.n,o.d);});
    // 门口两张高桌：左边两个高脚凳、右边靠门那个（另一个站着客人）
    for (const [tu, vs] of [[-(3.98 - 1.1), [.9, 2.3]], [3.98 - 1.1, [.9]]]) ia(k, F, tu, 1.6, 1.7, () => HEYTEA.order?.ready&&diningOn?['入座取茶',HEYTEA.order.n]:['坐高脚凳', '喜茶 · 窗边高桌'], () => {
      const P = ctx.__P, [lx, lz] = toL(P.x, P.z); let bv = vs[0], bd = 1e9; for (const v of vs) {const [x, z] = F.p(tu, v), d = Math.hypot(x - lx, z - lz); if (d < bd) {bd = d; bv = v;}}
        const o=HEYTEA.order,place=F.p(tu,bv),dir=dirL(F,tu,bv,tu,1.6);
        if(o?.ready&&diningOn){
          const s=atDiningSeat(k,place,Math.atan2(...dir),.776,1.078,.615,-Math.sign(tu)*Math.sign(1.6-bv));
          cup.visible=false;
          const ok=dineAtSpot(o,s,W,()=>{if(HEYTEA.order===o){HEYTEA.order=null;cup.visible=false}},()=>{
            const restore=clearCover(ctx.retailDining?.heytea,tu,1.6);
            return ()=>{restore?.();cup.visible=!!HEYTEA.order?.ready}
          });
          if(!ok)cup.visible=true;
          return
        }
        const sit=()=>{seat(k,...place,-.15,dir,F.p(tu-Math.sign(tu),bv));say('坐下了',o?'奶茶好了会叫你 · F 起身':'看看窗外 · F 起身')};
        if(o||!diningOn)return sit();
        openMenu('喜茶 · 窗边高桌',[{n:'来一杯',sub:'出杯后在此取茶',act:teaOrder.act},{n:'坐高脚凳',sub:'F 起身',act:sit}])
      });
  }}
  const heyteaTick = dt => {const o = HEYTEA.order; if (!o || o.ready) return; o.t += dt; if (o.t > 10) {o.ready = true; HEYTEA.cup.visible = true; ding(); say(`📢「${o.n}好了」`, '出杯口或窗边高桌取茶');}};

  // ---------- 2F 为系 LWINSEA：叠衣台挑衣服、试衣间换上、落地镜照一照 ----------
  // [名称, 价格, 颜色, 描述]：买了进背包（id「为系·名称」），在试衣间换上；换上的衣服记在 xm.mall.outfit，ctx.outfit 给别的场景用（比如车库里出来那个小人）
  const CLOTH = [['海风蓝T恤', 59, '#7fb2d8', '纯棉短袖，胸口一只小白鹭'], ['亚麻白衬衫', 99, '#f2ede2', '透气，海边穿刚好'], ['燕麦色防晒衣', 109, '#d9c3a0', '轻薄连帽，环岛路骑车用'], ['凤凰花红卫衣', 129, '#d2453a', '厦大凤凰木的颜色']];
  const OUTFIT = {cur: ls('outfit', null)}; ctx.outfit = OUTFIT.cur;
  {const S = SH('lwinsea'); if (S) {const {F, k, D} = S, W = '世茂商场 · 为系', hw = 3.98;
    const have = () => CLOTH.filter(c => ((ctx.game && ctx.game.S.bag) || {})['为系·' + c[0]] > 0);
    const fig = c => `<div style="position:relative;width:90px;height:150px;margin:14px auto"><div style="position:absolute;left:27px;top:0;width:36px;height:36px;border-radius:50%;background:#f6d2b8"></div><div style="position:absolute;left:22px;top:-2px;width:46px;height:18px;border-radius:24px 24px 6px 6px;background:#3a2a20"></div><div style="position:absolute;left:12px;top:40px;width:66px;height:56px;border-radius:14px;background:${c}"></div><div style="position:absolute;left:22px;top:94px;width:20px;height:50px;border-radius:8px;background:#3a5a9a"></div><div style="position:absolute;left:48px;top:94px;width:20px;height:50px;border-radius:8px;background:#3a5a9a"></div></div>`;
    for (const v0 of [2.7, 4.7]) ia(k, F, 0, v0, 1.9, () => ['看看叠衣台', '为系 · T恤 · 衬衫 · 防晒衣 · 卫衣'], () => openMenu('为系 LWINSEA · 新款', CLOTH.map(([n, p, c, d]) => ({n, sub: `¥${p} · ${d}`, act: () => {
      const r = buy({n: '为系·' + n, p, kind: 'bag', id: '为系·' + n, d: '2F 为系 · ' + d, where: W}); if (!r.ok) return; say(`买下「${n}」`, `店员帮你装好袋了 · 去后面试衣间换上（背包里共 ${r.count} 件）`); blip(990, .1);}}))));
    ia(k, F, hw - 1.0, D - .7, 1.7, () => ['进试衣间', have().length ? '换上买的新衣服' : '先在叠衣台挑一件'], () => {const hv = have();
      if (!hv.length) {say('手上还没有新衣服', '先在中间叠衣台挑一件，买了再来换'); return;}
      openMenu('试衣间 · 换上哪件？', [...hv.map(([n, , c]) => ({n, sub: OUTFIT.cur && OUTFIT.cur.n === n ? '现在穿着' : '换上', act: () => {OUTFIT.cur = {n, c}; lsSet('outfit', OUTFIT.cur); ctx.outfit = OUTFIT.cur; ctx.emit && ctx.emit('outfit', OUTFIT.cur);
        showCard(`<div style="font-size:13px;letter-spacing:3px;opacity:.7">为系 · 试衣间</div>${fig(c)}<div style="font:800 24px ${FONT}">换上了${n}</div><div style="margin-top:8px;opacity:.8">去旁边落地镜照一照</div>`); blip(880, .15);}})),
        ...(OUTFIT.cur ? [{n: '换回原来的衣服', sub: '橙色短袖', act: () => {OUTFIT.cur = null; lsSet('outfit', null); ctx.outfit = null; ctx.emit && ctx.emit('outfit', null); say('换回原来的衣服了', '');}}] : [])]);});
    ia(k, F, -(hw - .9), D - .2, 2.4, () => ['照照镜子', OUTFIT.cur ? '穿着' + OUTFIT.cur.n : '落地镜'], () => {const c = OUTFIT.cur;
      showCard(`<div style="font-size:13px;letter-spacing:3px;opacity:.7">为系 · 落地镜</div>${fig(c ? c.c : '#ff8a5c')}<div style="font:800 24px ${FONT}">${c ? '穿着' + c.n : '还是那件橙色短袖'}</div><div style="margin-top:8px;opacity:.8">${c ? pick(['挺精神的', '这颜色衬你', '可以穿去环岛路拍照了']) : '叠衣台上有新款，可以挑一件试试'}</div>`);});
  }}

  // ---------- 两两书吧：收银台买书、买明信片（书摊翻书、阅读椅在上面城市书摊那段）----------
  {const S = SH('liangliang'); if (S) {const {F, k} = S, W = '世茂商场 · 两两书吧';
    const SELL = [['《鹭岛小吃地图》', 45, '沙茶面、海蛎煎、土笋冻……一家家吃过去'], ['《海风吹过骑楼》', 39, '中山路骑楼的老故事'], ['《渡轮上的五分钟》', 36, '鼓浪屿和轮渡的小散文']];
    ia(k, F, -(3.98 - 1.4), 1.15, 1.8, () => ['收银台', '两两书吧 · 买本书 · 明信片 ¥15'], () => openMenu('两两书吧 · 收银台', [...SELL.map(([n, p, d]) => ({n, sub: `¥${p} · ${d}`, act: () => {const c = toBag(n, p, W); if (c) say(`买下${n}`, `店员盖了个书吧的章 · 背包里共 ${c} 本`);}})),
      {n: '明信片', sub: '¥15 · 鼓浪屿风景一套（和街边手信店同款）', act: () => {const r = buy({n: '明信片', p: 15, kind: 'bag', id: 'card', where: W}); if (r.ok) say('买了一套明信片', `可以盖书吧的纪念章 · 背包里共 ${r.count} 套`);}}]));
  }}

  // ---------- 泡泡玛特：收银台买周边、展台看收集进度（集齐 12 款领一次奖励）；盲盒机在上面 BLIND 那段 ----------
  {const S = SH('popmart'); if (S) {const {F, k, D} = S, W = '世茂商场 · 泡泡玛特', hw = 3.98;
    const GOODS = [['小海鸥钥匙扣', 29, '挂在包上晃来晃去'], ['小海鸥冰箱贴', 19, '鼓浪屿限定配色'], ['小海鸥帆布袋', 39, '印着十二款小海鸥']];
    ia(k, F, hw - 1.55, D - 1.5, 1.8, () => ['收银台', '泡泡玛特 · 小海鸥周边'], () => openMenu('泡泡玛特 · 周边', GOODS.map(([n, p, d]) => ({n, sub: `¥${p} · ${d}`, act: () => {
      const r = buy({n: '泡泡玛特周边·' + n, p, kind: 'bag', id: '泡泡玛特周边·' + n, d: '1F 泡泡玛特 · ' + d, where: W}); if (r.ok) say(`买了${n}`, `背包里共 ${r.count} 个`);}}))));
    ia(k, F, 0, 3.4, 1.9, () => {const n = BLIND.series.filter(s => BLIND.got[s]).length; return ['看看展台', `鹭岛小海鸥系列 · 已集 ${n}/12` + (n >= 12 && !ls('blindFull', 0) ? ' · 可以领集齐奖励！' : '')];}, () => {
      const n = BLIND.series.filter(s => BLIND.got[s]).length; let extra = '';
      if (n >= 12 && !ls('blindFull', 0)) {lsSet('blindFull', 1); gain(100, '泡泡玛特 · 集齐鹭岛小海鸥奖励'); toBag('泡泡玛特·小海鸥全家福立牌'); extra = '<div style="margin-top:10px;color:#ffd24a;font-weight:800">🎉 集齐 12 款！店员送你一块「小海鸥全家福」立牌 + ¥100 奖励</div>'; ding(); setTimeout(ding, 600);}
      showCard(`<div style="font-size:13px;letter-spacing:3px;opacity:.7">泡泡玛特 · 鹭岛小海鸥系列</div><div style="display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin:14px 0">` + BLIND.series.map((s, i) => {const g = BLIND.got[s];
        return `<div style="padding:6px 0;border-radius:10px;background:${g ? `hsl(${i * 30},70%,62%)` : 'rgba(255,255,255,.08)'};font:700 12px ${FONT};color:${g ? '#fff' : 'rgba(255,255,255,.35)'}">${g ? s : '？'}${g > 1 ? `<br><small>×${g}</small>` : ''}</div>`;}).join('') +
        `</div><div style="opacity:.8">已集 ${n} / 12${BLIND.got['隐藏款'] ? ' + 隐藏款金色凤凰木' : ' · 还有一只隐藏款'} · 盲盒机在后墙 ¥59 一个</div>` + extra);});
  }}

  // ---------- 2F 罗森：冷柜拿饮料饭团、关东煮 / 咖啡、收银台热包子 ----------
  {const S = SH('lawson'); if (S) {const {F, k, D} = S, W = '世茂商场 · 罗森', hw = 3.98, su = -(hw - 1.1);
    const FR = [['矿泉水', 3, 6, '一瓶', 'water'], ['奶茶', 15, 12, '珍珠奶茶，少糖', 'tea2'], ['冰棍', 4, 8, '绿豆冰棍', 'ice'], ['金枪鱼饭团', 8, 15, '海苔现包，三角形的', 'lawson_onigiri'], ['照烧鸡腿便当', 22, 30, '收银台可以帮你热一下', 'lawson_bento']];
    const fridge = () => openMenu('罗森 · 冷柜', FR.map(([n, p, st, d, id]) => ({n, id, sub: `¥${p} · 体力 +${st}` + (/^lawson_/.test(id) ? '' : ' · 街边同价'), act: () => ate(buy(eatO(n, p, st, id, d, W)), n, d)})));
    for (const u of [-2.0, 2.0]) ia(k, F, u, D - .45, 2.0, () => ['开冷柜', '矿泉水 ¥3 · 饭团 ¥8 · 便当 ¥22……'], fridge);
    ia(k, F, su, .85, 1.7, () => ['关东煮 · 咖啡', '罗森 · 收银台边上'], () => openMenu('罗森 · 关东煮和咖啡', [
      {n: '关东煮一杯', sub: '¥12 · 体力 +15 · 萝卜、鱼豆腐、魔芋丝', act: () => ctx.tablePlay.eat(eatO('关东煮', 12, 15, 'lawson_oden', '萝卜、鱼豆腐、魔芋丝，汤是昆布熬的', W))},
      {n: '美式咖啡', sub: '¥12 · 体力 +6 · 现磨', act: () => ctx.tablePlay.eat(eatO('罗森美式', 12, 6, 'lawson_coffee', '现磨美式，不加糖', W))}]));
    ia(k, F, su, 1.6, 1.6, () => ['收银台', '罗森 · 热包子 ¥6'], () => openMenu('罗森 · 收银台', [{n: '包子', id:'bun', sub: '¥6 · 体力 +18 · 两个肉包（街边同价）', act: () => ctx.tablePlay.eat(eatO('包子', 6, 18, 'bun', '两个肉包', W))}]));
  }}

  (ctx.onFrame = ctx.onFrame || []).push(dt => {heyteaTick(dt);});
  // 3F 餐饮店（生图建模 12-12，mall_food.js）：烤肉……店里的摆设、交互、结账；用这里的坐标、合并、挡人、交互、坐下、菜单、计分条、小票卡
  //   seat / getUp / openMenu / hud / showCard 是下面的函数声明（提升），game 变量在下面声明，只在玩家交互时才读写，不在搭建时碰
  const FOODS = makeMallFood(ctx, {THREE, SHOPF, LV, Y0, M, texM, cvs, fit, FONT, blk, ia, standP, sitP, say, buy, at, root, toL, toW,
    seat: (...a) => seat(...a), getUp: () => getUp(), openMenu: (...a) => openMenu(...a), hud: (...a) => hud(...a), showCard: h => showCard(h),
    setGame: g => {game = g; if (!g) hud();}});
  // 六家店都有正式交互了：mall_shops.js 门口那个「逛逛××」占位（店门口 v=1.3）去掉，免得离门口近的叠衣台、高桌被它抢走 F
  for (let i = IA.length - 1; i >= 0; i--) {const l = IA[i].label(); if (/^逛逛/.test(l[0])) IA.splice(i, 1);}

  // =================== 合并 ===================
  // 能走进去的店里的纯色零件（mall_shops.js 标了 shopVC）：颜色烘进顶点色，按（粗糙度、金属度）并成几块，少几十次绘制
  {const VC = new Map(); for (const [m, arr] of [...acc]) {if (!(m.userData && m.userData.shopVC)) continue; const key = m.roughness.toFixed(1) + '|' + m.metalness.toFixed(1); let e = VC.get(key);
      if (!e) {e = {m: new THREE.MeshStandardMaterial({vertexColors: true, roughness: m.roughness, metalness: m.metalness}), arr: []}; e.m.userData.toy = true; VC.set(key, e);}
      const c = m.color; for (const g of arr) {const n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) {col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;} g.setAttribute('color', new THREE.BufferAttribute(col, 3)); e.arr.push(g);} acc.delete(m);}
    for (const e of VC.values()) acc.set(e.m, e.arr);}
  for (const [m, arr] of acc) {const me = new THREE.Mesh(mergeGeometries(arr), m); if (m.transparent) me.renderOrder = 2; root.add(me);}

  // =================== 人：toy.js 的 Q 版小人（和街上行人一样），按穿着实例化 ===================
  {const FK = makeFolk(THREE), vi = o => Math.abs(Math.round(o.x * 7 + o.z * 13)) % 8;
    FK.crowd(root, SIT.map(o => ({x: o.x, y: LV[o.k], z: o.z, ry: o.r, s: o.s, v: vi(o)})), 'sit');
    FK.crowd(root, STAND.map(o => ({x: o.x, y: LV[o.k], z: o.z, ry: o.r, s: o.s, v: vi(o)})), 'stand');}

  // =================== 坐下 / 起身 / 提示 / 菜单 / 小游戏界面 ===================
  let hold = null, sitK = null, menu = null, game = null, cur = null, T = 0, cardOpen = false, film = null;
  const P_ = () => ctx.__P, yawL = (dx, dz) => TH + Math.atan2(dx, dz);
  function seat(k, lx, lz, dy, face, out, kind = 'sit', ex = {}) {const P = P_(); if (!P) return; const [x, z] = toW(lx, lz); hold = {x, y: Y0 + LV[k] + dy, z}; sitK = Object.assign({k, out, kind, dy, yaw0: ex.yawRef ? ex.yawRef() : 0}, ex);
    P.x = x; P.z = z; P.y = hold.y; P.yaw = yawL(...face); P.pitch = ex.pitch || 0;}
  function getUp() {if (!sitK) return; const s = sitK, P = P_(); sitK = null; hold = null; if (!P) return; const [x, z] = toW(...s.out); P.x = x; P.z = z; P.y = Y0 + LV[s.k]; P.pitch = 0;}
  const sitLabel = () => {const k = sitK.kind; if (k === 'train') return ['坐小火车中', '到站自动下车']; if (k === 'car') return ['下车', 'H 按喇叭']; if (k === 'pit') return ['爬出海洋球池', '']; if (sitK.lock) return ['', '']; return ['起身', ''];};

  const css = 'position:fixed;left:50%;transform:translateX(-50%);font-family:' + FONT;
  const pr = document.createElement('div'); pr.className = 'panel xprompt';                    // 样式在 ui.css
  pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>';
  document.body.appendChild(pr); let prK = '';
  const show = (a, b = '') => {const kk = a ? a + b : ''; if (kk === prK) return; prK = kk; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  const mEl = document.createElement('div'); mEl.className = 'panel xmenu';                      // 样式在 ui.css
  mEl.addEventListener('click', e => {const r = e.target.closest('[data-i]'); if (!r || !menu) return; const it = menu.items[+r.dataset.i]; if (it) {closeMenu(); it.act();}});
  document.body.appendChild(mEl);
  function openMenu(title, items, extra = '') {menu = {items};
    if(showFoodMenu(mEl,title,items,extra,closeMenu))return;
    mEl.innerHTML = `<div class="mhd">${title}</div>` + items.map((q2, i) => `<div class="mi" data-i="${i}"><b>${i + 1}</b>${itemPic(q2.id || q2.n,42,q2.n)}<span>${q2.n}<small>${q2.sub || ''}</small></span><i>›</i></div>`).join('') + (extra ? `<div class="mft">${extra}</div>` : `<div class="mft">按数字键或点击选择 · <kbd>F</kbd> / <kbd>Esc</kbd> 取消</div>`); mEl.style.display = 'block';}
  const closeMenu = () => {menu = null; mEl.classList.remove('meal-card'); mEl.style.display = 'none';};
  const hEl = document.createElement('div'); hEl.className = 'panel xhud';                       // 小游戏顶部计分条，样式在 ui.css
  document.body.appendChild(hEl); let hK = '';
  const service=diningOn?serviceBar():null;
  function hud(a, b = '') {if(service?.(game,a,b)){hK='';hEl.style.display='none';return} const kk = a ? a + b : ''; if (kk === hK) return; hK = kk; if (!a) {hEl.style.display = 'none'; return;} hEl.style.display = 'block'; hEl.innerHTML = `<div class="a">${a}</div><div class="b">${b}</div>`;}
  const cEl = document.createElement('div'); cEl.className = 'panel xcard';                      // 结果卡 / 小票，样式在 ui.css
  document.body.appendChild(cEl); let cardT = 0;
  function showCard(html) {cEl.innerHTML = html + '<div class="xft"><kbd>F</kbd> 收起</div>'; cEl.style.display = 'block'; cardOpen = true; cardT = 0;}
  const closeCard = () => {cEl.style.display = 'none'; cardOpen = false;};

  // =================== 小短片（电影 / VR）：整屏一张画布，逐帧画 ===================
  const fEl = document.createElement('div'); fEl.style.cssText = 'position:fixed;inset:0;z-index:30;display:none;background:#000;align-items:center;justify-content:center;flex-direction:column';
  const fC = document.createElement('canvas'); fC.width = 960; fC.height = 540; fC.style.cssText = 'width:min(100vw,177.8vh);height:auto;max-height:100vh;display:block';
  const fSub = document.createElement('div'); fSub.style.cssText = 'position:absolute;bottom:9%;left:0;right:0;text-align:center;color:#fff;font:600 24px ' + FONT + ';text-shadow:0 2px 6px #000';
  const fHint = document.createElement('div'); fHint.style.cssText = 'position:absolute;top:14px;right:18px;color:rgba(255,255,255,.55);font:13px ' + FONT; fHint.textContent = 'F 提前离场';
  fEl.append(fC, fSub, fHint); document.body.appendChild(fEl);
  // 真片：media.js 的播放器，<video> 放进同一个全屏浮层；按需加载（检票入场才开始拉片子）
  const mp = makePlayer(THREE, {idleText: '万达影城'}); let fVid = null;
  const SUBS = [[[0, '很久以前，海上有一座会唱歌的岛'], [4, '小白鹭每天跟着渡轮，从鹭江飞到鼓浪屿'], [8, '它说：「风是咸的，钢琴声是甜的」'], [11.6, '—— 完 ——']],
    [[0, '跨年夜，演武大桥上全是人'], [4, '双子塔的灯，一层一层亮起来'], [8, '「三、二、一 —— 新年快乐！」'], [11.6, '—— 完 ——']],
    [[0, '上集说到：一份沙茶面，要在 15 分钟内送上 58 楼'], [4, '电梯在检修？骑手默默看向了楼梯'], [8, '「您好，您的外卖到了，记得五星好评哦」'], [11.6, '—— 完 ——']],
    [[0, '系好安全带……'], [2.5, '哇 —— 冲向海面了！'], [6, '贴着演武大桥飞过去'], [9.5, '再来一圈？']]];
  function playFilm(i, pop) {
    const m = i !== 3 && FILMS[i] && FILMS[i][3];
    film = {i, t: 0, dur: i === 3 ? 12 : (m ? m.dur : 14), pop, real: !!m}; fEl.style.display = 'flex'; fHint.textContent = i === 3 ? 'F 摘下头显' : 'F 提前离场';
    fC.style.display = m ? 'none' : 'block';
    if (m) {mp.play(m, (it, early) => {if (!early && film && film.real) endFilm(false);});
      if (fVid !== mp.video) {if (fVid) fVid.remove(); fVid = mp.video; fVid.style.cssText = 'width:min(100vw,177.8vh);height:auto;max-height:100vh;display:block;background:#000'; fEl.insertBefore(fVid, fSub);}
      try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}   // 放开鼠标，好点控制条
      const U = window.xmUI; if (U && U.playbar) {film.bar = U.playbar({title: m.title, sub: m.en || '', getTime: () => mp.time, getDur: () => mp.duration, onToggle: p => p ? mp.pause() : mp.resume(), onVolume: vv => mp.setVolume(vv), exitText: '离场', onExit: () => endFilm(true)}); film.bar.el.style.zIndex = 31;}   // 压在全屏放映浮层（z 30）上面
      fVid.style.display = 'block'; fSub.textContent = `《${m.title}》${m.en ? ' ' + m.en : ''} · ${m.credit.split(' · ').slice(1).join(' · ')}`;}
    else if (fVid) fVid.style.display = 'none';
  }
  function endFilm(early) {const f = film; film = null; if (f && f.bar) f.bar.close(); if (f && f.real) mp.stop(true); fEl.style.display = 'none'; getUp(); if (!f) return;
    if (f.real && !early) ctx.emit && ctx.emit('movie_done', FILMS[f.i][3].id);   // 看完整部才算看完
    if (f.i === 3) say(early ? '摘下了 VR 头显' : 'VR 过山车结束', '有点晕，但是好爽'); else say(early ? '提前离场了' : `《${FILMS[f.i][0]}》看完了`, early ? '' : (f.pop ? '爆米花刚好吃完 · ' : '') + pick(['片尾彩蛋：小白鹭在吃沙茶面', '灯亮了，大家意犹未尽', '下次带朋友一起来']));}
  function drawFilm(f) {const q = fC.getContext('2d'), W = 960, H = 540, t = f.t, i = f.i;
    if (i === 0) {const g = q.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ffb36b'); g.addColorStop(.55, '#ff8a6b'); g.addColorStop(.56, '#2f6fc0'); g.addColorStop(1, '#173a6a'); q.fillStyle = g; q.fillRect(0, 0, W, H);
      q.fillStyle = '#ffe9a0'; q.beginPath(); q.arc(700, 260 + t * 8, 60, 0, 7); q.fill(); q.fillStyle = '#4a3a5a'; q.beginPath(); q.moveTo(560, 300); q.quadraticCurveTo(640, 220, 720, 260); q.quadraticCurveTo(800, 230, 900, 300); q.fill();
      q.strokeStyle = 'rgba(255,255,255,.35)'; q.lineWidth = 2; for (let k = 0; k < 8; k++) {q.beginPath(); for (let x = 0; x <= W; x += 20) q.lineTo(x, 330 + k * 26 + Math.sin(x * .02 + t * 2 + k) * 4); q.stroke();}
      const bx = -200 + t * 70; q.fillStyle = '#ffffff'; q.fillRect(bx, 330, 160, 26); q.fillStyle = '#d2382f'; q.fillRect(bx + 20, 310, 110, 22); q.fillStyle = '#ffffff'; q.fillRect(bx + 40, 296, 60, 14);
      drawEgret(q, bx + 80 + Math.sin(t * 1.3) * 60, 200 + Math.sin(t * 2) * 30, 1.6, t * 7);}
    else if (i === 1) {q.fillStyle = '#081026'; q.fillRect(0, 0, W, H); for (let k = 0; k < 120; k++) {q.fillStyle = `rgba(255,255,255,${.3 + .5 * Math.abs(Math.sin(k * 7.1 + t))})`; q.fillRect((k * 97) % W, (k * 53) % 300, 2, 2);}
      q.fillStyle = '#0f1d3a'; q.fillRect(0, 430, W, 110); const lit = Math.min(1, t / 7);
      for (const [x0, w, top] of [[380, 70, 90], [500, 64, 130]]) {q.fillStyle = '#1a2850'; q.beginPath(); q.moveTo(x0, 440); q.quadraticCurveTo(x0 + 6, top + 80, x0 + w * .6, top); q.lineTo(x0 + w, 440); q.fill();
        for (let fl = 0; fl < 40; fl++) {const y = 430 - fl * ((430 - top - 20) / 40); if (fl / 40 > lit) break; q.fillStyle = `hsl(${40 + fl * 3},90%,${60 + 10 * Math.sin(t * 3 + fl)}%)`; q.fillRect(x0 + 8 + fl * .4, y, w - 18 - fl * .9, 3);}}
      if (t > 8) for (let b = 0; b < 5; b++) {const bt = (t - 8 - b * .6); if (bt < 0 || bt > 2.5) continue; const cx = 150 + b * 170, cy = 120 + (b % 2) * 60, r = bt * 70; q.globalAlpha = Math.max(0, 1 - bt / 2.5); for (let a = 0; a < 24; a++) {q.fillStyle = ['#ff5a7a', '#ffd24a', '#7affc0', '#7ab8ff', '#ff9a4a'][b]; q.fillRect(cx + Math.cos(a / 24 * 6.28) * r, cy + Math.sin(a / 24 * 6.28) * r + bt * bt * 6, 4, 4);} q.globalAlpha = 1;}
      q.strokeStyle = 'rgba(255,220,150,.5)'; q.lineWidth = 3; q.beginPath(); q.moveTo(0, 470); q.quadraticCurveTo(480, 440, 960, 470); q.stroke();}
    else if (i === 2) {q.fillStyle = '#8fd0f0'; q.fillRect(0, 0, W, H); for (let k = 0; k < 9; k++) {const x = ((k * 140 - t * 160) % (W + 200) + W + 200) % (W + 200) - 140; q.fillStyle = ['#e8d8c0', '#d0c0a8', '#f0e6d6'][k % 3]; q.fillRect(x, 160 + (k % 3) * 30, 120, 300); q.fillStyle = '#a8c8e0'; for (let y = 0; y < 6; y++) for (let c = 0; c < 3; c++) q.fillRect(x + 12 + c * 36, 180 + (k % 3) * 30 + y * 40, 22, 24);}
      q.fillStyle = '#3a3b3f'; q.fillRect(0, 400, W, 140); q.fillStyle = '#fff'; for (let k = 0; k < 12; k++) q.fillRect(((k * 120 - t * 400) % W + W) % W, 468, 60, 8);
      const by = 360 + Math.abs(Math.sin(t * 9)) * -8; q.fillStyle = '#2f9fd8'; q.fillRect(380, by, 160, 36); q.fillStyle = '#222'; q.beginPath(); q.arc(400, by + 44, 22, 0, 7); q.arc(520, by + 44, 22, 0, 7); q.fill(); q.fillStyle = '#ffd24a'; q.fillRect(410, by - 70, 60, 74); q.beginPath(); q.arc(440, by - 90, 24, 0, 7); q.fill(); q.fillStyle = '#e86a5a'; q.fillRect(480, by - 50, 54, 44);
      q.fillStyle = '#fff'; q.font = `bold 26px ${FONT}`; q.textAlign = 'right'; q.fillText('剩余 ' + Math.max(0, 15 - Math.floor(t)) + ' 分钟', 930, 44);}
    else {const g = q.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6fb8f0'); g.addColorStop(.5, '#d0ecff'); g.addColorStop(.51, '#2f7fc0'); g.addColorStop(1, '#14406a'); q.save(); q.translate(W / 2, H / 2); q.rotate(Math.sin(t * .9) * .12); q.translate(-W / 2, -H / 2); q.fillStyle = g; q.fillRect(-200, -200, W + 400, H + 400);
      const hy = 270 + Math.sin(t * 1.3) * 120, vx = W / 2 + Math.sin(t * .7) * 140; q.strokeStyle = '#c0392b'; q.lineWidth = 6; for (const s of [-1, 1]) {q.beginPath(); q.moveTo(W / 2 + s * 260, H + 40); q.lineTo(vx + s * 6, hy); q.stroke();}
      q.strokeStyle = '#6b4a32'; q.lineWidth = 4; for (let k = 0; k < 14; k++) {const z = ((k / 14 + t * .9) % 1), y = hy + (H + 40 - hy) * z * z, w = 6 + 254 * z * z, x = vx + (W / 2 - vx) * z * z; q.beginPath(); q.moveTo(x - w, y); q.lineTo(x + w, y); q.stroke();}
      if (t > 6 && t < 10) {q.fillStyle = '#e8e2d6'; const bx = W - (t - 6) * 360; q.fillRect(bx, 250, 520, 18); for (let k = 0; k < 6; k++) q.fillRect(bx + 40 + k * 90, 268, 10, 120);} q.restore();}
    const S = SUBS[i]; let line = ''; for (const [t0, s] of S) if (t >= t0) line = s; fSub.textContent = line;
    if (t < .5) {q.fillStyle = `rgba(0,0,0,${1 - t * 2})`; q.fillRect(0, 0, W, H);} if (t > f.dur - .8) {q.fillStyle = `rgba(0,0,0,${(t - f.dur + .8) / .8})`; q.fillRect(0, 0, W, H);}}

  // =================== 按键 ===================
  addEventListener('keydown', e => {if (!(ctx.getMode && ctx.getMode() === 'walk')) return; const stop = () => {e.stopImmediatePropagation(); e.preventDefault();};
    if (film) {if (e.code === 'KeyF' || e.code === 'Escape') {endFilm(true); stop();} else if (/^Digit|^Space/.test(e.code)) stop(); return;}
    if (cardOpen && (e.code === 'KeyF' || e.code === 'Escape')) {closeCard(); stop(); return;}
    if (menu) {const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (m) {const it = menu.items[+m[1] - 1]; if (it) {closeMenu(); it.act();} stop(); return;} if (e.code === 'KeyF' || e.code === 'Escape') {closeMenu(); stop();} return;}
    if (game && game.key && game.key(e)) {stop(); return;}
    if (sitK && sitK.kind === 'car' && e.code === 'KeyH') {blip(392, .35, 'sawtooth', .05); setTimeout(() => blip(349, .35, 'sawtooth', .05), 60); stop(); return;}
    if (e.code !== 'KeyF') return;
    if (sitK) {if (sitK.lock || game) {if (sitK.kind === 'train') say('火车开着呢', '到站再下'); stop(); return;} getUp(); stop(); return;}
    if (cur) {cur.act(); stop();}}, true);
  (ctx.onWalk = ctx.onWalk || []).push(P => {if (hold) {P.x = hold.x; P.y = hold.y; P.z = hold.z;}});
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (hold) return false; let k = -1; for (let q = 0; q < 3; q++) if (Math.abs(y - (Y0 + LV[q])) < 1.6) k = q; if (k < 0) return false; const [lx, lz] = toL(x, z); for (const b of BL) if (b.k === k && hitB(b, lx, lz)) return true; return false;});

  // =================== 每帧 ===================
  (ctx.onFrame = ctx.onFrame || []).push(dt => {T += dt; const vis = MALL.inner.visible;
    trainTick(dt); if (WHEEL.cd > 0) WHEEL.cd -= dt;
    clawTick(dt); blindTick(dt); foodTick(dt, vis); fountTick(dt, vis);   // 计时（叫号、抓娃娃、盲盒、硬币落水）不管看不看得见都要走，只有纯动画按可见性跳过
    if (vis) {CAR.ang += dt * .22; CAR.G.rotation.y = CAR.ang; WHEEL.bulbM.emissiveIntensity = 1 + Math.sin(T * (WHEEL.spin ? 14 : 3)) * .8; if (!(game && game.kind === 'mole')) moleIdle();}
    if (WHEEL.spin) {const w = WHEEL.spin; w.t += dt; const k = Math.min(1, w.t / w.dur), e = 1 - Math.pow(1 - k, 3); WHEEL.ang = w.a0 + (w.a1 - w.a0) * e; WHEEL.spinG.rotation.z = WHEEL.ang; const sec = Math.floor(WHEEL.ang / (PI / 4)); if (sec !== w.last) {w.last = sec; blip(1400, .03, 'square', .02);} if (k >= 1) {WHEEL.spin = null; WHEEL.ang %= 2 * PI; wheelDone(w.idx);}}
    if (cardOpen) {cardT += dt; if (cardT > 6) closeCard();}
    if (film) {if (film.real) {mp.update(dt, 2, true); film.t = mp.time; if (film.t > 4 && fSub.textContent) fSub.textContent = '';} else {film.t += dt; drawFilm(film); if (film.t >= film.dur) endFilm(false);} show(); return;}
    if (game) {if (game.kind === 'mole') moleTick(dt); else if (game.kind === 'hoop') hoopTick(dt); else if (game.kind === 'massage') massTick(dt); else if (game.kind === 'slide') slideTick(dt);}
    // 坐在会动的东西上（展车转台、小火车）：跟着位置走、视线跟着转
    if (sitK && sitK.track) {const [lx, lz] = sitK.track(), [x, z] = toW(lx, lz); hold.x = x; hold.z = z; const P = P_(); if (P && sitK.yawRef) {const a = sitK.yawRef(); let d = a - sitK.yaw0; d = Math.atan2(Math.sin(d), Math.cos(d)); P.yaw += d; sitK.yaw0 = a;}}
    cur = null; const P = P_();
    if (!P || !(ctx.getMode && ctx.getMode() === 'walk')) {if (sitK) {if (game) {game = null; hud();} getUp();} if (menu) closeMenu(); show(); return;}
    if (menu || game || cardOpen || ctx.dining) {show(); return;}
    if (sitK) {const [a, b] = sitLabel(); show(a, b); return;}
    if (!vis) {show(); return;}
    const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); let bd = 1e9;
    for (const o of IA) {if (Math.abs(P.y - (Y0 + LV[o.k])) > 2) continue; const [x, z] = toW(o.x, o.z), dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); if (d > o.r) continue; const dot = (dx * fx + dz * fz) / (d || 1); if (d > .8 && dot < .25) continue; const sc = d - dot * .6; if (sc < bd) {bd = sc; cur = o;}}
    if (cur) {const [a, b] = cur.label(); show(a, b);} else show();});

  // 会动的组件：组里的小零件按材质合并成几块（少画很多次）
  function mergeGroup(g) {const by = new Map(); for (const ch of [...g.children]) {if (!ch.isMesh || ch.isInstancedMesh || Array.isArray(ch.material)) continue; ch.updateMatrix(); let geo = ch.geometry.index ? ch.geometry.toNonIndexed() : ch.geometry.clone(); geo.applyMatrix4(ch.matrix); for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k); if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    let a = by.get(ch.material); if (!a) by.set(ch.material, a = []); a.push(geo); g.remove(ch);} for (const [m, arr] of by) {const me = new THREE.Mesh(arr.length > 1 ? mergeGeometries(arr) : arr[0], m); g.add(me);}}
  mergeGroup(CAR.G); TR.groups.forEach(mergeGroup); MOLE.moles.forEach(q => mergeGroup(q.g)); mergeGroup(MOLE.mal); CLAW.forEach(C => {mergeGroup(C.prize); mergeGroup(C.claw);}); (BLIND.m || []).forEach(B => mergeGroup(B.arm));

  finishPlay(root,LV,TR.groups,bench);
  return {MALL, IA, BL, root, state: () => ({sit: sitK && sitK.kind, menu: !!menu, game: game && game.kind, film: film && film.i, tickets, train: TR.state, order: !!FOOD.order}), TR, CLAW, HOOP, MOLE, FOOD, CIN, WHEEL, BLIND, getUp, closeMenu, endFilm, menuPick: i => {if (menu && menu.items[i]) {const it = menu.items[i]; closeMenu(); it.act();}}, key: code => {const e = new KeyboardEvent('keydown', {code}); dispatchEvent(e);}};
}

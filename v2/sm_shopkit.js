import {digitalShowroom} from './retail_tech.js?v=1012';
import {shopArt} from './scene_icons.js?v=1012';
import {itemArt} from './item_art.js?v=1012';
// ---------- SM 主力店的店内摆法（地编 2026-12-12，总策划：商场第 ③ 批「每层 2～3 家主力店，店里做成 3D，能走进去」；同日返修「要满、要有质感」）----------
// sm_in.js 的 SM_SHOPS 加了 4 家（自拟店名，不画任何品牌图形）：L3 鹭岛书房（book）、海峡数码（digital）、童趣衣橱（kidswear），L2 屿居家居（home）
// 店壳（墙、吊顶、灯带、门、门头招牌）、能走、按 E 交互都还是 sm_in.js / mall_act.js 那一套；这里摆店里的东西 + 店员 + 菜单。
// 坐标：u 沿店面（−hw～hw），v 往店里（0 = 店面，D ≈ 10.4），y 从这层地面往上；门洞在 u = 0 附近（v < 1.3 别摆东西）
// 做法：每家店一个「店内坐标系」的组（组矩阵 = 商场 BASE × 铺位的位置朝向），东西直接按 (u, y, v) 摆：
//   · 同材质的盒子合成一张网格（顶点色）；书脊、衣服、配件挂件用实例化（一种一次绘制，几千个也不怕）
//   · 地面：书店、家居、童装木地板，数码浅灰石材；背景墙发光店名；吊顶射灯光锥 + 货架上的光斑（和店面装饰同一套叠加材质）
//   · 细节：价签、海报、绿植、收银台上的 POS 机和购物袋；家居店直接用装修系统 decor_furn.js 的沙发、床、柜子、灯（一组一组样板间）
// 挡人：sm_in.js 的 blk(u, v, 宽, 深)
import {makeProps, fineProps} from './props.js?v=1012';
import {MENUS} from './mall_act.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';
import {makeDecorKit, FURN} from './decor_furn.js?v=1012';

const goods = (n, p, d, id) => ({n, p, kind: 'bag', id: 'sm_' + id, art:itemArt('sm_'+id), d});
Object.assign(MENUS, {
  book: {art:itemArt('sm_book_map'), title: '书店', items: [goods('《厦门地图册》', 38, '骑楼、鼓浪屿、环岛路都在里面', 'book_map'), goods('闽南语入门', 42, '「食饱未」怎么说', 'book_minnan'), goods('绘本 · 鼓浪屿的猫', 35, '给小朋友', 'book_cat'),
    goods('笔记本', 18, '牛皮纸封面', 'notebook'), goods('书签套装', 12, '凤凰木花', 'bookmark'), goods('手冲咖啡（店里喝）', 28, '靠窗的位子', 'book_coffee')]},
  digital: {art:itemArt('sm_earbuds'), title: '数码电器', items: [goods('无线耳机', 299, '降噪', 'earbuds'), goods('手机壳', 49, '透明款', 'phonecase'), goods('充电宝', 129, '一万毫安', 'powerbank'),
    goods('智能手表', 899, '能测心率', 'watch'), goods('机械键盘', 399, '青轴', 'keyboard'), goods('平板电脑', 2999, '11 英寸', 'tablet')]},
  kidswear: {art:shopArt('cloth'), title: '童装', items: [goods('小黄鸭 T 恤', 79, '纯棉', 'kid_tee'), goods('背带裤', 129, '牛仔', 'kid_overall'), goods('雨靴', 89, '厦门的夏天', 'kid_boots'),
    goods('遮阳帽', 59, '海边用', 'kid_hat'), goods('毛绒玩具', 69, '海豚', 'kid_plush')]},
  jewelry: {art:shopArt('jewel'), title: '珠宝腕表', items: [goods('925 银手链', 399, '刻字免费', 'j_bracelet'), goods('珍珠耳钉', 680, '淡水珍珠', 'j_pearl'), goods('金吊坠 · 白鹭', 2980, '足金', 'j_pendant'),
    goods('机械腕表', 5800, '蓝宝石镜面', 'j_watch'), goods('情侣对戒', 3600, '一对', 'j_rings')]},
  beauty: {art:itemArt('sm_b_lipstick'), title: '美妆香水', items: [goods('口红', 320, '正红色', 'b_lipstick'), goods('香水 · 海盐鼠尾草', 980, '50 毫升', 'b_perfume'), goods('面霜', 760, '保湿', 'b_cream'),
    goods('眼影盘', 520, '大地色', 'b_eyeshadow'), goods('护手霜三支装', 168, '小样', 'b_handcream')]},
  sport2: {art:shopArt('sport'), title: '运动潮牌', items: [goods('跑鞋', 899, '缓震', 's_runner'), goods('篮球鞋', 1299, '高帮', 's_hoops'), goods('球衣', 499, '主场款', 's_jersey'),
    goods('运动袜三双', 99, '中筒', 's_socks'), goods('篮球', 299, '7 号', 's_ball'), goods('双肩包', 459, '防泼水', 's_bag')]},
  home: {art:itemArt('sm_candle'), title: '家居', items: [goods('香薰蜡烛', 68, '白茶味', 'candle'), goods('抱枕', 89, '亚麻', 'cushion'), goods('陶瓷马克杯', 45, '德化白瓷', 'mug'),
    goods('台灯', 199, '暖光', 'lamp'), goods('绿植 · 龟背竹', 129, '好养活', 'plant'), goods('收纳篮', 59, '藤编', 'basket')]},
});

// ---------- 店员：一家店摆完先记下来，这一轮循环跑完（微任务）统一实例化 ----------
const STAFF = []; let flushQ = false;
const staffAt = (o, u, v, faceIn = false) => {
  const [x, z] = o.P(u, v), p = new o.T.Vector3(x, o.y0, z).applyMatrix4(o.BASE);
  const d = new o.T.Vector3(o.w.nx * (faceIn ? -1 : 1), 0, o.w.nz * (faceIn ? -1 : 1)).transformDirection(o.BASE);
  STAFF.push({x: p.x, y: p.y, z: p.z, ry: Math.atan2(d.x, d.z), host: o.host || o.ctx.scene, T: o.T});   // host：商场自己的组（万象城会把落在占地里、不归它的实例全藏掉）
  if (!flushQ) {flushQ = true; queueMicrotask(() => {flushQ = false; const list = STAFF.splice(0); if (!list.length) return;
    try {makeFolk(list[0].T).crowd(list[0].host, list.map((s, i) => ({x: s.x, y: s.y, z: s.z, ry: s.ry, s: 1, v: (i * 5 + 3) % 8})), 'stand');} catch (e) {console.warn('SM 店员', e);}});}
};

// ---------- 店内按距离不画（地编 12-12 性能：离镜头 45 米外的店里整组藏掉，隔着走廊本来就看不清）----------
const CULL = []; let cullOn = false;
const cullAdd = (ctx, G, T) => {const c = new T.Vector3(0, 1.5, 5).applyMatrix4(G.matrix); CULL.push([G, c]); G.userData.cullC = c;
  if (cullOn || /[?&]nocull\b/.test(location.search)) return; cullOn = true; let t = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {t -= dt || .016; if (t > 0) return; t = .25; const cam = ctx.camera && ctx.camera.position; if (!cam) return;
    for (const [g, c] of CULL) g.visible = cam.distanceToSquared(c) < 45 * 45;});};
// ---------- 共用贴图 / 材质（第一次用时建，四家店共用）----------
let SH = null;
const shared = (T) => {
  if (SH) return SH;
  const cvs = (w, h, f, srgb = true) => {const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = T.RepeatWrapping; return t;};
  let rs = 911; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  const wood = (base, line) => cvs(256, 512, (g, w, h) => {g.fillStyle = base; g.fillRect(0, 0, w, h); const pw = w / 4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {const y0 = ((i % 2) * .5 + j) * h / 2.5; g.fillStyle = `rgba(${rnd() < .5 ? '255,240,215' : '90,60,35'},${.06 + rnd() * .1})`; g.fillRect(i * pw, y0, pw, h / 2.5);
      for (let k = 0; k < 7; k++) {g.strokeStyle = `rgba(${line},${.08 + rnd() * .12})`; g.lineWidth = 1; g.beginPath(); const x = i * pw + rnd() * pw; g.moveTo(x, y0); g.bezierCurveTo(x + 6, y0 + 40, x - 6, y0 + 120, x + 3, y0 + h / 2.5); g.stroke();}
      g.fillStyle = 'rgba(40,25,15,.35)'; g.fillRect(i * pw, y0, pw, 1.5);}
    for (let i = 1; i < 4; i++) {g.fillStyle = 'rgba(40,25,15,.4)'; g.fillRect(i * pw - 1, 0, 1.5, h);}});
  const T_ = {
    oak: wood('#c79a68', '110,70,35'), oakLight: wood('#e2cba6', '150,110,70'), walnut: wood('#8a5f3c', '60,35,18'),
    stone: cvs(256, 256, (g, w, h) => {g.fillStyle = '#d9dcdf'; g.fillRect(0, 0, w, h); for (let k = 0; k < 1500; k++) {g.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '120,125,130'},${rnd() * .12})`; g.fillRect(rnd() * w, rnd() * h, 2, 2);}
      g.fillStyle = 'rgba(140,145,150,.5)'; g.fillRect(0, 0, w, 1.5); g.fillRect(0, 0, 1.5, h);}),
    spine: cvs(16, 64, (g, w, h) => {g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, 6, w, 3); g.fillRect(0, h - 10, w, 3);   // 书脊：上下两道深色压纹 + 中间一条浅色书名块
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(3, 16, w - 6, 22); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, 1.5, h);}),
    rad: cvs(64, 64, (g, w) => {const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w);}, false),
    cone: cvs(8, 64, (g, w, h) => {const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.25, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);}, false),
    screen: cvs(128, 80, (g, w, h) => {const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2b6cff'); gr.addColorStop(.5, '#7a3cff'); gr.addColorStop(1, '#13c2ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(10, 10, 40, 6); g.fillRect(10, 22, 70, 4); g.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 4; i++) g.fillRect(10 + i * 28, 44, 22, 22);}),
  };
  const add = {blending: T.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide};
  const M = {
    vc: new T.MeshStandardMaterial({vertexColors: true, roughness: .62, metalness: .05}),
    vcGloss: new T.MeshStandardMaterial({vertexColors: true, roughness: .25, metalness: .15}),
    oak: new T.MeshStandardMaterial({map: T_.oak, roughness: .4, side: T.DoubleSide}), oakLight: new T.MeshStandardMaterial({map: T_.oakLight, roughness: .35, side: T.DoubleSide}), walnut: new T.MeshStandardMaterial({map: T_.walnut, roughness: .45}),
    stone: new T.MeshStandardMaterial({map: T_.stone, roughness: .18, metalness: .05, side: T.DoubleSide}),
    book: new T.MeshStandardMaterial({map: T_.spine, roughness: .7}),
    inst: new T.MeshStandardMaterial({roughness: .55, metalness: .05}), instGloss: new T.MeshStandardMaterial({roughness: .15, metalness: .1}),   // 实例化用：不能带 vertexColors（实例没有顶点色会变黑）
    cloth: new T.MeshStandardMaterial({roughness: .9, side: T.DoubleSide}),
    glow: new T.MeshBasicMaterial({vertexColors: true, toneMapped: false}),
    glass: new T.MeshStandardMaterial({color: '#e8f2f4', transparent: true, opacity: .18, roughness: .04, metalness: .1, depthWrite: false}),
    gold: new T.MeshStandardMaterial({color: '#e2bf72', metalness: 1, roughness: .18}), silver: new T.MeshStandardMaterial({color: '#e8ecf0', metalness: 1, roughness: .12}),
    gem: new T.MeshStandardMaterial({roughness: .05, metalness: .2}),
    spark: new T.MeshBasicMaterial({map: T_.rad, color: '#ffffff', blending: T.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false}),
    spark2: new T.MeshBasicMaterial({map: T_.rad, color: '#ffffff', blending: T.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false}),
    screen: new T.MeshBasicMaterial({map: T_.screen, toneMapped: false}),
    cone: new T.MeshBasicMaterial({map: T_.cone, color: '#4a3c26', ...add}),   // 12-12 总策划：光锥太实像柱子 → 亮度约三分之一，主要靠光斑显灯
    pool: new T.MeshBasicMaterial({map: T_.rad, color: '#c09058', ...add}),
  };
  for (const m of Object.values(M)) m.userData.noFinish = true;
  SH = {T_, M, cvs, rnd, twinkle: false};
  return SH;
};

// 合并（各几何体属性要一致：没有颜色的补白色、没有 uv 的补 0）
function mergeAll(T, arr) {
  const hasC = arr.some(g => g.attributes.color), hasUV = arr.some(g => g.attributes.uv);
  let n = 0; for (const g of arr) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), colA = hasC ? new Float32Array(n * 3).fill(1) : null, uvA = hasUV ? new Float32Array(n * 2) : null;
  let o = 0; for (const g of arr) {if (!g.attributes.normal) g.computeVertexNormals(); const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    if (colA && g.attributes.color) colA.set(g.attributes.color.array, o * 3); if (uvA && g.attributes.uv) uvA.set(g.attributes.uv.array, o * 2); o += c; g.dispose();}
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3));
  if (colA) g.setAttribute('color', new T.BufferAttribute(colA, 3)); if (uvA) g.setAttribute('uv', new T.BufferAttribute(uvA, 2)); return g;
}

// ---------- 一家店的「店内坐标系」：x = u（必要时翻成 −u 免得镜像），y 向上，z = v ----------
function shopFrame(o) {
  const T = o.T, w = o.w, props = makeProps(o.ctx);
  let ax = [w.tx, w.tz]; const az = [-w.nx, -w.nz];
  const sgn = (-ax[1] * az[0] + ax[0] * az[1]) >= 0 ? 1 : -1;   // (ax × up)·az = (−ax.z, ax.x)·az 要为正，不然镜像（字会反）：反了就把 x 轴翻过来、u 取负
  if (sgn < 0) ax = [-ax[0], -ax[1]];
  const Mf = new T.Matrix4().makeBasis(new T.Vector3(ax[0], 0, ax[1]), new T.Vector3(0, 1, 0), new T.Vector3(az[0], 0, az[1])).setPosition(w.mx, o.y0, w.mz);
  const G = new T.Group(); G.matrixAutoUpdate = false; G.matrix.copy(o.BASE).multiply(Mf); G.name = 'shop_' + o.S.id;
  const sh = shared(T), BK = new Map(), col = new T.Color(), U = u => u * sgn;
  const push = (m, g, c) => {if (g.index) g = g.toNonIndexed(); if (c !== undefined) {col.set(c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) {a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b;} g.setAttribute('color', new T.BufferAttribute(a, 3));}
    (BK.get(m) || BK.set(m, []).get(m)).push(g);};
  const sideRot = u => (u * sgn > 0 ? -1 : 1) * Math.PI / 2;   // 侧面朝店中间
  const F = {
    sgn, sh, G,
    box: (m, u, y, v, wu, h, dv, c, ry = 0) => {const g = new T.BoxGeometry(wu, h, dv); if (ry) g.rotateY(ry * sgn); g.translate(U(u), y + h / 2, v); push(m, g, c);},
    cyl: (m, u, y, v, r0, r1, h, seg, c) => {const g = new T.CylinderGeometry(r0, r1, h, seg); g.translate(U(u), y + h / 2, v); push(m, g, c);},
    ball: (m, u, y, v, r, c) => {const g = new T.IcosahedronGeometry(r, 1); g.translate(U(u), y, v); push(m, g, c);},
    floor: (m, u0, u1, v0, v1, y, rep = 1) => {const g = new T.PlaneGeometry(Math.abs(u1 - u0), v1 - v0); g.rotateX(-Math.PI / 2); g.translate(U((u0 + u1) / 2), y, (v0 + v1) / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.abs(u1 - u0) / rep, uv.getY(i) * (v1 - v0) / rep); push(m, g);},
    // 射灯：吊顶往下一束光锥
    spot: (u, v, yTop, yBot, r1) => {r1 *= .6; const seg = 10, g = new T.BufferGeometry(), pos = [], uv = [];
      for (let i = 0; i < seg; i++) {const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, P = (a, r, y) => [U(u) + Math.cos(a) * r, y, v + Math.sin(a) * r];
        for (const [p, t] of [[P(a0, r1, yBot), [0, 1]], [P(a1, r1, yBot), [1, 1]], [P(a1, .05, yTop), [1, 0]], [P(a0, r1, yBot), [0, 1]], [P(a1, .05, yTop), [1, 0]], [P(a0, .05, yTop), [0, 0]]]) {pos.push(...p); uv.push(...t);}}
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); push(sh.M.cone, g);},
    poolY: (u, v, y, s) => {const g = new T.PlaneGeometry(s, s); g.rotateX(-Math.PI / 2); g.translate(U(u), y, v); push(sh.M.pool, g);},
    poolX: (u, v, y, s) => {const g = new T.PlaneGeometry(s, s * 1.3); g.rotateY(sideRot(u)); g.translate(U(u), y, v); push(sh.M.pool, g);},   // 侧面货架上的光斑
    // 实例化：geo 单位尺寸，list = [{u, y, v, sx, sy, sz, ry, c}]
    inst: (geo, mat, list, type, anchors = list) => {if (!list.length) return; const im = new T.InstancedMesh(geo, mat, list.length), q = new T.Quaternion(), e = new T.Euler(), m4 = new T.Matrix4();
      list.forEach((it, i) => {e.set(0, (it.ry || 0) * sgn, 0); q.setFromEuler(e); m4.compose(new T.Vector3(U(it.u), it.y, it.v), q, new T.Vector3(it.sx || 1, it.sy || 1, it.sz || 1)); im.setMatrixAt(i, m4); im.setColorAt(i, col.set(it.c || '#ffffff'));});
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.frustumCulled = !legacy; if (!legacy) im.computeBoundingSphere(); G.add(im);
      if (type) props.register(G, sgn, im, anchors, type);},
    // 背景墙发光店名（透明底、发光字 + 一圈柔光），面朝门口（−v）
    neon: (text, u, y, v, wd, colr) => {const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const g = c.getContext('2d'); g.font = 'bold 170px "Microsoft YaHei","PingFang SC",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = colr; g.shadowBlur = 36; g.fillStyle = colr; for (let k = 0; k < 2; k++) g.fillText(text, 512, 100); g.shadowBlur = 0; g.fillStyle = '#ffffff'; g.globalAlpha = .8; g.fillText(text, 512, 100);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.MeshBasicMaterial({map: t, transparent: true, toneMapped: false, depthWrite: false}); m.userData.noFinish = true;
      const pg = new T.PlaneGeometry(wd, wd * 192 / 1024); pg.rotateY(Math.PI); const me = new T.Mesh(pg, m); me.position.set(U(u), y, v); G.add(me);},
    poster: (draw, u, y, v, wd, ht) => {const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * ht / wd); draw(c.getContext('2d'), c.width, c.height);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.MeshBasicMaterial({map: t, side: T.DoubleSide}); m.userData.noFinish = true;
      const pg = new T.PlaneGeometry(wd, ht); pg.rotateY(Math.PI); const me = new T.Mesh(pg, m); me.position.set(U(u), y, v); G.add(me);},   // 贴在店面内侧（面朝店里，进门回头看得到）
    plant: (u, v, s = 1) => {F.cyl(sh.M.vc, u, 0, v, .2 * s, .16 * s, .42 * s, 10, '#e9e4dc'); for (let i = 0; i < 5; i++) F.ball(sh.M.vc, u + (sh.rnd() - .5) * .3 * s, .55 * s + i * .14 * s, v + (sh.rnd() - .5) * .3 * s, (.2 - i * .02) * s, i % 2 ? '#3f7a3a' : '#5a9a48'); o.blk(u, v, .5 * s, .5 * s);},
    counter: (u, v, wu, colr) => {F.box(sh.M.vcGloss, u, 0, v, wu, 1.0, .62, colr); F.box(sh.M.vc, u, 1.0, v, wu + .06, .04, .66, '#f2efe8');
      F.box(sh.M.vc, u - wu / 2 + .3, 1.04, v, .26, .18, .2, '#202326'); F.box(sh.M.glow, u - wu / 2 + .3, 1.15, v - .06, .2, .1, .01, '#7fd3ff');   // POS 机 + 亮屏
      for (let i = 0; i < 3; i++) F.box(sh.M.vc, u + wu / 2 - .3 - i * .22, 1.04, v + .05, .18, .28, .09, i === 1 ? '#f4efe6' : o.S.col[0]);   // 购物袋（店的颜色）
      o.blk(u, v, wu, .62);},
    flush: () => {for (const [m, arr] of BK) {const g = arr.length > 1 ? mergeAll(T, arr) : arr[0]; if (!g.attributes.normal) g.computeVertexNormals(); const me = new T.Mesh(g, m); me.frustumCulled = !legacy; if (m.blending === T.AdditiveBlending) me.renderOrder = 2; G.add(me);}
      (o.host || o.ctx.scene).add(G); G.updateMatrixWorld(true); cullAdd(o.ctx, G, o.T);},   // 商场组没有变换（单位矩阵），挂上去坐标不变
  };
  return F;
}

// 首饰闪光：两组叠加小光点交替明暗（ctx.onFrame 里改透明度，只挂一次）
const twinkle = (ctx, sh) => {if (sh.twinkle) return; sh.twinkle = true; let t = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {t += dt || .016; sh.M.spark.opacity = .35 + .65 * Math.max(0, Math.sin(t * 5.3)); sh.M.spark2.opacity = .35 + .65 * Math.max(0, Math.sin(t * 4.1 + 2));});};
const SPC = ['#8c2f2f', '#2f4a6b', '#d9b26a', '#3c6b4a', '#e8e1d2', '#5a3b6b', '#c8643c', '#1f2a33', '#a8b8c0', '#e0c27a', '#7a2a3a', '#2a5a5a', '#f2ece0'];
const pickR = (r, a) => a[Math.floor(r() * a.length)];

export const SHOPKIT = {
  pal: {jewelry: ['#2a2622', '#efe9df', '#1a1a1f'], beauty: ['#f6f1ee', '#fbf6f4', '#f0c6d2'], sport2: ['#d9d6d0', '#f2f2f0', '#15181c'], book: ['#efe4d0', '#f7f0e2', '#2f4a3a'], digital: ['#eceff3', '#f7f8fa', '#18263a'], kidswear: ['#fdf3e2', '#fffaf0', '#f6a623'], home: ['#efe8dd', '#f8f4ec', '#6b5a48']},

  // ---- 鹭岛书房：两面侧墙 + 后墙两侧从地到顶的满书架（几千本书实例化），中间三张平台书堆成摞，后面咖啡吧台，门口收银台 ----
  book(o) {const F = shopFrame(o), {M} = F.sh, r = F.sh.rnd, hw = o.hw, D = o.D, Hc = o.Hc, books = [], H = Math.min(3.9, Hc - .25);
    F.floor(M.oak, -hw + .06, hw - .06, .06, D - .06, .012, 1.6);
    const shelfRun = (uFace, v0, v1, dir) => {   // 一面侧墙书架：书背朝店中间；dir = +1 右墙、−1 左墙
      const uB = uFace + dir * .22; F.box(M.walnut, uB, 0, (v0 + v1) / 2, .44, H, v1 - v0);
      const rows = 8, rh = H / rows;
      for (let rI = 0; rI < rows; rI++) {const y = rI * rh + .06; F.box(M.vc, uB - dir * .02, y - .03, (v0 + v1) / 2, .46, .03, v1 - v0, '#5a3b24');
        let v = v0 + .05; while (v < v1 - .05) {const t = .025 + r() * .045, h = rh * (.62 + r() * .3); if (r() < .05) {v += .12; continue;}
          books.push({u: uFace - dir * .02 + dir * .17, y: y + h / 2, v: v + t / 2, sx: .3 + r() * .06, sy: h, sz: t, c: pickR(r, SPC)}); v += t + .002;}
        if (rI === 3) for (let k = 0; k < 4; k++) F.box(M.vc, uFace - dir * .03, y - .02, v0 + .6 + k * (v1 - v0 - 1.2) / 3, .02, .05, .12, '#ffffff');}   // 价签
      for (let k = 0; k < 4; k++) {const vv = v0 + .8 + k * (v1 - v0 - 1.6) / 3; F.spot(uFace - dir * .9, vv, Hc - .05, .05, .55); F.poolX(uFace - dir * .02, vv, 1.9, 1.3);}
      o.blk(uB, (v0 + v1) / 2, .5, v1 - v0);};
    shelfRun(hw - .5, .9, D - .5, 1); shelfRun(-hw + .5, .9, D - .5, -1);
    for (const s of [-1, 1]) {const uc = s * (hw * .5 + .9), wd = hw - 2.8;   // 后墙两侧的书架（吧台两边）
      F.box(M.walnut, uc, 0, D - .3, wd, H, .42); for (let rI = 0; rI < 8; rI++) {const y = rI * H / 8 + .06; let u = uc - wd / 2 + .05; while (u < uc + wd / 2 - .05) {const t = .025 + r() * .045, h = H / 8 * (.62 + r() * .3); books.push({u: u + t / 2, y: y + h / 2, v: D - .52, sx: t, sy: h, sz: .3, c: pickR(r, SPC)}); u += t + .002;}}
      F.spot(uc, D - 1.2, Hc - .05, .05, .7); o.blk(uc, D - .3, wd, .45);}
    for (const [uc, vc] of [[-2.2, 3.6], [2.2, 3.6], [0, 6.0]]) {F.box(M.walnut, uc, 0, vc, 2.0, .78, 1.0); o.blk(uc, vc, 2.0, 1.0);   // 平台：书堆成摞
      for (let i = 0; i < 8; i++) {const pu = uc - .75 + (i % 4) * .5, pv = vc - .25 + Math.floor(i / 4) * .5, n = 3 + Math.floor(r() * 5); let y = .78;
        for (let k = 0; k < n; k++) {const h = .025 + r() * .02; F.box(M.vc, pu + (r() - .5) * .03, y, pv + (r() - .5) * .03, .3 + r() * .05, h, .22 + r() * .04, pickR(r, SPC), (r() - .5) * .15); y += h;}}
      F.spot(uc, vc, Hc - .05, .8, .9); F.box(M.vc, uc, .78, vc - .48, .3, .2, .02, '#ffffff');}   // 推荐卡
    F.box(M.walnut, 0, 0, D - 1.2, 3.0, 1.05, .7); F.box(M.vc, 0, 1.05, D - 1.2, 3.1, .04, .74, '#e8e2d8');   // 咖啡吧台
    F.cyl(M.vcGloss, -.9, 1.09, D - 1.2, .12, .12, .34, 10, '#2a2a2a'); F.cyl(M.vc, .3, 1.09, D - 1.2, .05, .05, .1, 8, '#f4f1ea'); F.cyl(M.vc, .55, 1.09, D - 1.2, .05, .05, .1, 8, '#f4f1ea'); o.blk(0, D - 1.2, 3.0, .8);
    F.neon(o.S.name, 0, Math.min(3.1, Hc - .7), D - .1, 2.8, '#ffd27a');
    F.poster((g, w, h) => {g.fillStyle = '#2f4a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2e6c8'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('新书上架', w / 2, 60); g.font = '20px sans-serif'; g.fillText('闽南文化 · 城市漫步', w / 2, 100); g.fillStyle = '#d9b26a'; g.fillRect(40, 130, w - 80, h - 170);}, -hw + 1.7, 1.7, .3, .8, 1.1);
    F.plant(-hw + 1.3, 1.3); F.plant(hw - 1.3, D - 1.3, .9);
    F.counter(hw - 2.1, 1.9, 1.5, '#5a3b24');
    F.inst(new o.T.BoxGeometry(1, 1, 1), M.book, books, 'book/spine1,spine2,spine3,spine4,spine5');
    F.flush(); staffAt(o, hw - 2.1, 2.5); staffAt(o, 0, D - 1.8);},

  // ---- 海峡数码：浅灰石材地面，两侧配件墙挂满（实例化），后墙一排亮屏，三张体验台上的设备都亮屏，门口收银台 ----
  digital(o) {const F = shopFrame(o), {M} = F.sh, r = F.sh.rnd, hw = o.hw, D = o.D, Hc = o.Hc, packs = [];
    if(digitalShowroom(o,F)){staffAt(o,-hw+1.53,2.08);staffAt(o,1.4,5.0);return;}
    F.floor(M.stone, -hw + .06, hw - .06, .06, D - .06, .012, 1.2);
    for (const s of [-1, 1]) {const uF = s * (hw - .2);   // 配件墙：白色洞洞板 + 一排排挂件
      F.box(M.vc, uF + s * .05, .3, (1.2 + D - .4) / 2, .08, 2.6, D - 1.6, '#f4f5f7'); F.box(M.vc, uF - s * .1, 0, (1.2 + D - .4) / 2, .3, .3, D - 1.6, '#e2e5ea');
      for (let rI = 0; rI < 7; rI++) for (let k = 0; k < 18; k++) {const v = 1.5 + k * (D - 2.3) / 18, y = .55 + rI * .33; packs.push({u: uF - s * .03, y, v, sx: .04, sy: .22 + r() * .06, sz: .14 + r() * .05, c: pickR(r, ['#1a1d22', '#e8ecf0', '#2b6cff', '#ff4d4f', '#ffd23f', '#1f2a33', '#7ed957', '#c8ccd2'])});}
      for (let k = 0; k < 4; k++) {const vv = 1.8 + k * (D - 2.8) / 3; F.spot(uF - s * .9, vv, Hc - .05, .05, .5); F.poolX(uF - s * .06, vv, 1.6, 1.2);}
      o.blk(uF, (1.2 + D - .4) / 2, .5, D - 1.6);}
    F.box(M.vc, 0, .2, D - .18, 2 * hw - 1.6, 2.9, .1, '#0f141c');   // 后墙黑色背板 + 四块亮屏
    for (let i = 0; i < 4; i++) {const uc = -hw + 1.4 + (i + .5) * (2 * hw - 2.8) / 4; F.box(M.screen, uc, 1.0, D - .24, (2 * hw - 2.8) / 4 - .2, 1.6, .02);}
    const devices = [], frames = [], displays = [], bases = [];
    for (const [uc, vc, wd] of [[-2.4, 3.6, 3.0], [2.4, 3.6, 3.0], [0, 6.4, 4.4]]) {F.box(M.vc, uc, 0, vc, wd, .9, 1.0, '#f7f8fa'); F.box(M.vc, uc, .9, vc, wd, .02, 1.0, '#e6e9ee'); o.blk(uc, vc, wd, 1.0);
      const n = Math.floor(wd / .5); for (let i = 0; i < n; i++) {const pu = uc - wd / 2 + .25 + i * (wd - .5) / (n - 1), k = i % 3;
        if (!legacy) {
          devices.push({u:pu, y:.92, v:vc, prop:k===0?'laptop':k===2?'tablet':'phone'+(1+Math.floor(i/3)%3)});
          frames.push({u:pu,y:k===0?1.035:.916,v:k===0?vc+.12:vc,sx:[.34,.1,.2][k],sy:k===0?.23:.012,sz:[.015,.19,.26][k],c:'#1a1d22'});
          displays.push({u:pu,y:k===0?1.035:.927,v:k===0?vc+.11:vc,sx:[.3,.085,.18][k],sy:k===0?.19:.004,sz:[.006,.17,.24][k]});
          bases.push({u:pu,y:.9275,v:vc,sx:k===0?.34:.001,sy:.015,sz:k===0?.24:.001,c:'#c8ccd2'});
        } else if (k === 0) {F.box(M.vc, pu, .92, vc, .34, .015, .24, '#c8ccd2'); F.box(M.vc, pu, .92, vc + .12, .34, .23, .015, '#1a1d22'); F.box(M.screen, pu, .94, vc + .11, .3, .19, .006);}   // 笔记本（屏亮）
        else {F.box(M.vc, pu, .91, vc, k === 1 ? .1 : .2, .012, k === 1 ? .19 : .26, '#1a1d22'); F.box(M.screen, pu, .925, vc, k === 1 ? .085 : .18, .004, k === 1 ? .17 : .24);}}   // 手机 / 平板（屏亮）
      F.spot(uc, vc, Hc - .05, .9, .85); F.box(M.vc, uc + wd / 2 - .2, .9, vc - .45, .14, .1, .02, '#ffffff');}   // 价签
    F.neon(o.S.name, 0, Math.min(3.35, Hc - .55), D - .16, 2.8, '#7fd3ff');
    F.poster((g, w, h) => {const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#18263a'); gr.addColorStop(1, '#2b6cff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 32px sans-serif'; g.textAlign = 'center'; g.fillText('以旧换新', w / 2, 70); g.font = '20px sans-serif'; g.fillText('手机 · 电脑 · 家电', w / 2, 110); g.fillStyle = '#7fd3ff'; g.fillRect(60, 150, w - 120, 6);}, hw - 1.7, 1.7, .3, .8, 1.1);
    F.plant(hw - 1.3, 1.3, .9);
    F.counter(-hw + 2.1, 1.9, 1.5, '#e9ecf0');
    F.inst(new o.T.BoxGeometry(1, 1, 1), M.inst, packs);
    F.inst(new o.T.BoxGeometry(), M.inst, frames, 'digital/phone1', devices);
    F.inst(new o.T.BoxGeometry(), M.screen, displays, 'digital/hide', devices);
    F.inst(new o.T.BoxGeometry(), M.inst, bases, 'digital/hide', devices);
    F.flush(); staffAt(o, -hw + 2.1, 2.5); staffAt(o, 1.4, 5.0);},

  // ---- 童趣衣橱：木地板 + 彩色地毯，两侧双层挂衣杆挂满（T 恤、裤子、裙子三种形状实例化），中间圆形展台 + 小模特，后墙玩偶格子，门口收银台 ----
  kidswear(o) {const F = shopFrame(o), {M} = F.sh, r = F.sh.rnd, hw = o.hw, D = o.D, Hc = o.Hc, T = o.T, CC = ['#ffd23f', '#ff7aa2', '#5ec4ff', '#7ed957', '#ffffff', '#ff9f43', '#b388ff', '#f25c54', '#2ec4b6'];
    F.floor(M.oak, -hw + .06, hw - .06, .06, D - .06, .012, 1.6);
    F.box(M.vc, 0, .014, 4.6, Math.min(2.6, 2 * hw - 2), .006, 3.4, '#ffe8b8');
    const shp = (pts) => {const s = new T.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); const g = new T.ExtrudeGeometry(s, {depth: .02, bevelEnabled: false}); g.translate(0, 0, -.01); g.rotateY(Math.PI / 2); return g;};
    const TEE = shp([[-.12, -.18], [.12, -.18], [.12, .06], [.2, .02], [.24, .1], [.13, .2], [.05, .2], [0, .17], [-.05, .2], [-.13, .2], [-.24, .1], [-.2, .02], [-.12, .06]]);
    const PANT = shp([[-.11, -.24], [-.02, -.24], [0, -.04], [.02, -.24], [.11, -.24], [.1, .14], [-.1, .14]]);
    const DRESS = shp([[-.18, -.24], [.18, -.24], [.07, .08], [.09, .18], [.04, .2], [0, .16], [-.04, .2], [-.09, .18], [-.07, .08]]);
    const L = {t: [], p: [], d: []};
    for (const s of [-1, 1]) {const uF = s * (hw - .45);
      for (const yb of [1.0, 1.95]) {F.box(M.vcGloss, uF, yb, (1.3 + D - .5) / 2, .03, .03, D - 1.8, '#c8ccd2');
        for (let k = 0; k < 22; k++) {const v = 1.5 + k * (D - 2.3) / 22, kind = pickR(r, ['t', 't', 'p', 'd']); L[kind].push({u: uF, y: yb - .22, v, c: pickR(r, CC), ry: (r() - .5) * .15});}}
      F.box(M.vc, uF, 0, (1.3 + D - .5) / 2, .1, .08, D - 1.8, '#d8d2c8');
      for (let k = 0; k < 3; k++) {const vv = 2 + k * (D - 3) / 2; F.spot(uF - s * .7, vv, Hc - .05, .9, .55); F.poolX(uF - s * .3, vv, 1.4, 1.2);}
      o.blk(uF, (1.3 + D - .5) / 2, .7, D - 1.8);}
    F.cyl(M.vc, 0, 0, 4.6, .8, .8, .35, 20, '#ffffff'); o.blk(0, 4.6, 1.8, 1.8); F.spot(0, 4.6, Hc - .05, .35, .9);
    for (const du of [-.38, .38]) {F.cyl(M.vc, du, .35, 4.6, .03, .03, .55, 6, '#cccccc'); L[du < 0 ? 't' : 'd'].push({u: du, y: 1.1, v: 4.6, c: pickR(r, CC), ry: Math.PI / 2}); F.ball(M.vc, du, 1.42, 4.6, .11, '#f2d0b0');}
    const n = Math.max(3, Math.floor((2 * hw - 1.4) / .8)); for (let rI = 0; rI < 4; rI++) for (let i = 0; i < n; i++) {const u = -(n - 1) * .4 + i * .8; F.box(M.vc, u, .45 + rI * .55, D - .3, .74, .02, .32, '#ffffff'); F.ball(M.vc, u, .45 + rI * .55 + .17, D - .3, .15, pickR(r, CC));}
    F.box(M.vc, 0, 0, D - .14, 2 * hw - .4, 2.7, .06, '#ffe0a8'); o.blk(0, D - .3, 2 * hw - .6, .45);
    F.neon(o.S.name, 0, Math.min(3.2, Hc - .6), D - .2, Math.min(2.8, 2 * hw - .8), '#ff9f43');
    F.poster((g, w, h) => {g.fillStyle = '#5ec4ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('夏日新款', w / 2, 70); for (let i = 0; i < 5; i++) {g.fillStyle = CC[i]; g.beginPath(); g.arc(40 + i * 44, 150, 16, 0, 7); g.fill();}}, -hw + 1.1, 1.6, .3, .7, 1.0);
    F.counter(hw - 1.3, 1.9, 1.1, '#ffd23f');
    for (const [k, g] of [['t', TEE], ['p', PANT], ['d', DRESS]]) F.inst(g, M.cloth, L[k]);
    F.flush(); staffAt(o, hw - 1.3, 2.5);},

  // ---- 屿居家居：木地板，四组样板间（客厅、卧室、餐厅、书房）全用装修系统 decor_furn.js 的家具，靠墙置物架摆满杂货，门口收银台 ----
  home(o) {const F = shopFrame(o), {M} = F.sh, r = F.sh.rnd, hw = o.hw, D = o.D, Hc = o.Hc, T = o.T;
    F.floor(M.oakLight, -hw + .06, hw - .06, .06, D - .06, .012, 1.6);
    // decor_furn：家具坐标 x = u'、z = −v'；包一层转 180° 的组 → 放到店内 (u, v) 用 at(−u·sgn, v)，朝向 (du, dv) 用 [−du·sgn, dv]
    let kit = null; try {kit = makeDecorKit(o.ctx, {lampM: new T.MeshBasicMaterial({vertexColors: true, toneMapped: false})});} catch (e) {console.warn('家居店：装修家具没起来', e);}
    o.ctx.props.register(F.G,F.sgn,null,[{u:hw-2.78,y:1.04,v:1.52}], 'home/plant');
    const sub = new T.Group(); sub.rotation.y = Math.PI; F.G.add(sub);
    const put = (type, st, u, v, du, dv, w, d) => {if (!kit || !FURN[type]) return; try {const K = kit.begin(); K.at(-u * F.sgn, v, [-du * F.sgn, dv]); FURN[type](K, st, w, d); K.flush(sub);} catch (e) {console.warn('家居店', type, e);}};
    // 12-12 总策划返修：正中一整组客厅样板间正对门口（沙发靠后墙、茶几、地毯、落地灯），卧室、餐厅往中间收，地板换浅色
    put('sofa', 'wood', 0, D - .3, 0, -1, 2.8, .95); put('ctable', 'wood', 0, D - 2.5, 0, -1, 1.2, .6); put('tvstand', 'wood', 0, D - 4.6, 0, 1, 1.8, .45);
    F.box(M.vc, 0, .014, D - 2.2, 3.4, .006, 2.6, '#cdbfa8'); o.blk(0, D - 1.6, 3.2, 2.9); o.blk(0, D - 4.6, 2, .6);
    F.cyl(M.vc, 1.9, 0, D - .6, .16, .2, .04, 12, '#2a2a2a'); F.cyl(M.vc, 1.9, .04, D - .6, .015, .015, 1.5, 6, '#2a2a2a'); F.cyl(M.glow, 1.9, 1.5, D - .6, .2, .26, .3, 12, '#fff0d0'); o.blk(1.9, D - .6, .5, .5);   // 落地灯
    // 右：卧室（床头靠后墙，往中间收）、衣柜靠右墙
    put('bed2', 'modern', hw - 3.9, D - .2, 0, -1, 1.8, 2.1); put('nightstand', 'modern', hw - 5.2, D - .2, 0, -1, .5, .42); put('nightstand', 'modern', hw - 2.6, D - .2, 0, -1, .5, .42);
    put('wardrobe', 'modern', hw - .1, D - 3.6, -1, 0, 1.6, .6); o.blk(hw - 3.9, D - 1.3, 3.4, 2.4); o.blk(hw - .4, D - 3.6, .7, 1.7);
    // 左：餐厅一组（轻奢），往中间收；左墙中式书桌 + 玄关柜 + 一组置物架
    put('dining', 'luxe', -hw + 3.9, D - 2.4, 0, -1, 1.6, .9); o.blk(-hw + 3.9, D - 2.0, 2.2, 1.8);
    put('desk', 'chinese', -hw + .1, 3.4, 1, 0, 1.4, .6); put('console', 'chinese', -hw + .1, 5.4, 1, 0, 1.2, .38); put('shelf', 'wood', -hw + .1, D - 1.4, 1, 0, 1.4, .38); o.blk(-hw + .5, 4.4, 1, 3); o.blk(-hw + .4, D - 1.4, .6, 1.6);
    // 右侧墙前段：两排置物架摆满杂货（瓶罐、香薰、绿植）
    for (let k = 0; k < 2; k++) {const vc = 2.2 + k * 1.8; F.box(M.walnut, hw - .25, 0, vc, .4, 2.0, 1.6); for (let rI = 0; rI < 4; rI++) for (let i = 0; i < 6; i++) {const y = .1 + rI * .5, vv = vc - .65 + i * .26;
      if (r() < .25) F.ball(M.vc, hw - .3, y + .2, vv, .1, '#4f8a4a'); else F.cyl(M.vc, hw - .3, y + .05, vv, .06, .08, .16 + r() * .12, 8, pickR(r, ['#f2ece2', '#c9b48c', '#6b8aa8', '#c97b5a', '#2a2a2a']));}
      F.spot(hw - 1.2, vc, Hc - .05, .05, .55); F.poolX(hw - .46, vc, 1.4, 1.2); o.blk(hw - .25, vc, .5, 1.7);}
    for (const [u, v] of [[0, D - 2.4], [hw - 3.9, D - 1.6], [-hw + 3.9, D - 2.4], [-hw + .8, 4.4]]) F.spot(u, v, Hc - .05, .05, 1.0);
    F.neon(o.S.name, 0, Math.min(3.25, Hc - .6), D - .08, 2.8, '#ffe2b0');
    F.poster((g, w, h) => {g.fillStyle = '#efe8dd'; g.fillRect(0, 0, w, h); g.fillStyle = '#6b5a48'; g.font = 'bold 30px serif'; g.textAlign = 'center'; g.fillText('住进海风里', w / 2, 70); g.fillStyle = '#c9b48c'; g.fillRect(50, 110, w - 100, h - 160);}, -hw + 1.7, 1.7, .3, .8, 1.1);
    F.plant(-hw + 1.2, 1.3); F.plant(hw - 1.2, 1.0, .9);
    F.counter(hw - 2.6, 1.6, 1.5, '#6b5a48');
    F.flush(); staffAt(o, hw - 2.6, 2.2); staffAt(o, -hw + 1.4, 6.6, true);},

  // =================== 万象城第 ③ 批：三家新业态 ===================
  // ---- 鹭江珠宝：U 形玻璃柜台（深色木底 + 玻璃罩 + 丝绒垫），戒指 / 吊坠 / 宝石 / 腕表实例化，射灯打在柜台上、首饰一闪一闪；后墙深色背板 + 金色发光店名 + 腕表陈列格 ----
  jewelry(o) {const F = shopFrame(o), {M} = F.sh, r = F.sh.rnd, hw = o.hw, D = o.D, Hc = o.Hc, T = o.T, rings = [], gems = [], pend = [], watch = [], sp1 = [], sp2 = [];
    F.floor(M.stone, -hw + .06, hw - .06, .06, D - .06, .02, 1.0);
    F.box(M.walnut, 0, 0, D - .14, 2 * hw - .4, Hc - .3, .08);   // 后墙深色木饰面
    const counter = (uc, vc, lu, lv) => {F.box(M.walnut, uc, 0, vc, lu, .92, lv); F.box(M.gold, uc, .92, vc, lu + .02, .02, lv + .02); F.box(M.vc, uc, .94, vc, lu - .1, .015, lv - .1, '#3a1420');   // 底柜、金边、酒红丝绒
      F.box(M.glass, uc, .955, vc, lu - .04, .28, lv - .04); o.blk(uc, vc, lu, lv);
      F.box(M.glow, uc, 1.215, vc, lu - .12, .01, lv - .12, '#fff4dc');   // 玻璃罩顶的灯带
      const along = lu > lv, n = Math.max(3, Math.floor((along ? lu : lv) / .2));
      for (let row = -1; row <= 1; row += 2) for (let i = 0; i < n; i++) {const f = (i + .5) / n - .5, u = uc + (along ? f * (lu - .3) : row * .13), v = vc + (along ? row * .13 : f * (lv - .3)), k = (i + (row > 0 ? 2 : 0)) % 4, y = .97;
        if (k === 0) rings.push({u, y: y + .02, v, c: r() < .5 ? '#e2bf72' : '#e8ecf0', ry: r() * 3});
        else if (k === 1) {pend.push({u, y: y + .012, v, c: '#e2bf72'}); gems.push({u, y: y + .03, v, c: pickR(r, ['#c8102e', '#1e6fd9', '#2fa36b', '#ffffff'])});}
        else if (k === 2) watch.push({u, y: y + .01, v, c: r() < .5 ? '#e8ecf0' : '#e2bf72'});
        else gems.push({u, y: y + .025, v, c: pickR(r, ['#ffffff', '#f6d0e0', '#c8e8ff'])});
        for (let q = 0; q < 2; q++) ((i + q) % 2 ? sp1 : sp2).push({u: u + (r() - .5) * .14, y: y + .05 + r() * .06, v: v + (r() - .5) * .14, sx: .16, sy: .16, sz: .16});}
      F.spot(uc, vc, Hc - .05, .95, .7); F.poolY(uc, vc, .975, Math.min(1.4, Math.max(lu, lv)));};
    counter(-hw + 1.0, 4.8, .7, 5.0); counter(hw - 1.0, 4.8, .7, 5.0); counter(0, D - 1.9, 4.0, .7);
    for (const [uc, vc] of [[-1.4, 3.6], [1.4, 3.6]]) {F.box(M.walnut, uc, 0, vc, .5, 1.0, .5); F.box(M.glass, uc, 1.0, vc, .48, .5, .48); F.cyl(M.vc, uc, 1.0, vc, .03, .03, .22, 8, '#1a1a1f'); F.ball(M.vc, uc, 1.3, vc, .09, '#2a1420');   // 中间两座独立展柜：黑丝绒半身架 + 项链
      for (let a = 0; a < 9; a++) {const t = -1 + a / 4; pend.push({u: uc + t * .08, y: 1.27 - (1 - t * t) * .06, v: vc - .07, c: '#e2bf72'});} gems.push({u: uc, y: 1.18, v: vc - .08, c: '#c8102e'}); sp1.push({u: uc, y: 1.2, v: vc - .1, sx: .22, sy: .22, sz: .22});
      F.spot(uc, vc, Hc - .05, 1.5, .4); o.blk(uc, vc, .5, .5);}
    for (const s of [-1, 1]) {const uW = s * (hw - .22); F.box(M.walnut, uW, 0, 4.8, .3, 2.6, 5.4); F.box(M.glow, uW - s * .16, 1.0, 4.8, .01, 1.2, 5.0, '#fff1d2');   // 两侧墙：发光腕表墙柜
      for (let rI = 0; rI < 3; rI++) for (let k = 0; k < 9; k++) {const v = 2.6 + k * .55, y = 1.15 + rI * .4; F.box(M.vc, uW - s * .2, y - .05, v, .1, .02, .3, '#1a1a1f'); watch.push({u: uW - s * .22, y, v, c: (k + rI) % 2 ? '#e2bf72' : '#e8ecf0'}); if ((k + rI) % 3 === 0) sp2.push({u: uW - s * .24, y: y + .04, v, sx: .14, sy: .14, sz: .14});}
      F.box(M.glass, uW - s * .2, .9, 4.8, .02, 1.5, 5.2); F.spot(uW - s * .9, 4.8, Hc - .05, .05, .5); F.poolX(uW - s * .17, 4.8, 1.6, 1.4);}
    for (let i = 0; i < 6; i++) {const u = -2.6 + i * 1.04; F.box(M.glow, u, 1.55, D - .2, .7, .5, .02, '#fff1d2'); F.box(M.vc, u, 1.6, D - .24, .55, .02, .12, '#1a1a1f'); watch.push({u, y: 1.72, v: D - .3, c: i % 2 ? '#e2bf72' : '#e8ecf0', ry: 0});}   // 后墙腕表灯格
    F.neon(o.S.name, 0, Math.min(3.1, Hc - .6), D - .2, 2.6, '#f2cf7a');
    F.poster((g, w, h) => {g.fillStyle = '#1a1a1f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e2bf72'; g.lineWidth = 4; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#e2bf72'; g.font = 'bold 30px serif'; g.textAlign = 'center'; g.fillText('海誓 · 对戒', w / 2, h / 2 - 10); g.font = '18px serif'; g.fillText('DIAMOND RINGS', w / 2, h / 2 + 24);}, -hw + 1.8, 1.8, .3, .8, 1.1);
    F.plant(-hw + .7, 1.2, .9); F.counter(hw - 2.4, 1.5, 1.2, '#1a1a1f');
    F.inst(new T.TorusGeometry(.04, .011, 6, 16).rotateX(Math.PI / 2), M.gold, rings, 'jewel/ring1,ring2,ring3,ring4');
    F.inst(new T.IcosahedronGeometry(.026, 0), M.gem, gems);
    F.inst(new T.CylinderGeometry(.02, .02, .006, 10), M.gold, pend);
    F.inst(new T.CylinderGeometry(.045, .045, .014, 16), M.silver, watch, 'jewel/watch1,watch2,watch3,watch4');
    F.inst(new T.PlaneGeometry(1, 1), M.spark, sp1); F.inst(new T.PlaneGeometry(1, 1), M.spark2, sp2);
    twinkle(o.ctx, F.sh);
    F.flush(); staffAt(o, 0, D - 1.1); staffAt(o, -hw + 1.9, 4.8, true);},

  // ---- 海风美妆：白色石材地面，两侧高柜（顶上灯箱 + 一层层瓶子实例化），中间两张试用台（镜子、小瓶、凳子），后墙大灯箱海报 + 粉色发光店名 ----
  beauty(o) {const F = shopFrame(o), {M} = F.sh, r = F.sh.rnd, hw = o.hw, D = o.D, Hc = o.Hc, T = o.T, bot = [], lip = [], BC = ['#f2c6d2', '#ffffff', '#e8b4a0', '#c8102e', '#f0e0c8', '#b0456a', '#d8d0f0', '#ffd8a8'];
    F.floor(M.stone, -hw + .06, hw - .06, .06, D - .06, .02, 1.0);
    for (const s of [-1, 1]) {const uF = s * (hw - .3);
      F.box(M.vc, uF, 0, (1.2 + D - .5) / 2, .5, 2.3, D - 1.7, '#ffffff'); F.box(M.glow, uF - s * .26, 2.0, (1.2 + D - .5) / 2, .02, .3, D - 1.9, '#ffe8f0');   // 高柜 + 顶灯箱
      for (let rI = 0; rI < 5; rI++) {F.box(M.vc, uF - s * .2, .35 + rI * .34, (1.2 + D - .5) / 2, .12, .02, D - 1.8, '#f2ece8');
        for (let k = 0; k < 26; k++) {const v = 1.5 + k * (D - 2.3) / 26, hh = .08 + r() * .1; (rI % 2 ? bot : lip).push({u: uF - s * .2, y: .36 + rI * .34 + hh / 2, v, sx: 1, sy: hh / .1, sz: 1, c: pickR(r, BC)});}}
      for (let k = 0; k < 4; k++) {const vv = 1.8 + k * (D - 2.8) / 3; F.spot(uF - s * .9, vv, Hc - .05, .05, .5); F.poolX(uF - s * .3, vv, 1.3, 1.2);}
      o.blk(uF, (1.2 + D - .5) / 2, .6, D - 1.7);}
    for (const vc of [3.6, 6.4]) {F.box(M.vc, 0, 0, vc, 3.0, .9, 1.0, '#ffffff'); F.box(M.gold, 0, .9, vc, 3.02, .02, 1.02); o.blk(0, vc, 3.0, 1.0);   // 试用台：白台面玫瑰金边
      for (const du of [-.8, .8]) {F.cyl(M.silver, du, .92, vc, .015, .015, .3, 6); const g = new T.CylinderGeometry(.22, .22, .02, 20); g.rotateX(Math.PI / 2); g.translate(du * F.sgn, 1.42, vc); F.inst(g, M.silver, [{u: 0, y: 0, v: 0}]);}   // 圆镜
      for (let i = 0; i < 10; i++) bot.push({u: -1.3 + i * .29, y: .97, v: vc + (i % 2 ? .25 : -.2), sx: 1, sy: .8, sz: 1, c: pickR(r, BC)});
      for (const du of [-1.0, 1.0]) {F.cyl(M.vc, du, 0, vc - .85, .18, .18, .5, 12, '#f0c6d2'); F.cyl(M.silver, du, 0, vc - .85, .03, .03, .48, 6);}
      F.spot(0, vc, Hc - .05, .95, .8); F.poolY(0, vc, .93, 1.5);}
    F.box(M.glow, 0, .9, D - .16, 4.0, 2.0, .02, '#ffd6e4'); F.poster((g, w, h) => {const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#f6c6d6'); gr.addColorStop(1, '#f9e6d8'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#b0456a'; g.font = 'bold 30px serif'; g.textAlign = 'center'; g.fillText('海盐 · 鼠尾草', w / 2, h / 2 - 6); g.font = '16px serif'; g.fillText('新香上市', w / 2, h / 2 + 24); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(w / 2 - 14, h / 2 + 40, 28, 50);}, 0, 1.9, D - .19, 3.6, 1.8);
    F.neon(o.S.name, 0, Math.min(3.25, Hc - .5), D - .2, 2.6, '#ff8fb6');
    F.plant(hw - 1.2, 1.2, .8); F.counter(-hw + 1.9, 1.6, 1.3, '#f0c6d2');
    F.inst(new T.CylinderGeometry(.035, .04, .1, 10), M.instGloss, bot, 'beauty/perfume1,perfume2,serum,perfume3,cream,perfume4');
    F.inst(new T.BoxGeometry(.05, .1, .05), M.instGloss, lip, 'beauty/lipstick');
    F.flush(); staffAt(o, -hw + 1.9, 2.2); staffAt(o, 1.6, 5.0);},

  // ---- 浪潮运动：木地板，左墙鞋墙（一格一只鞋，鞋底 + 鞋面实例化），右墙挂球衣（球衣形状实例化），中间长凳 + 展台（篮球、足球），后墙海报 + 橙色发光店名 ----
  sport2(o) {const F = shopFrame(o), {M} = F.sh, r = F.sh.rnd, hw = o.hw, D = o.D, Hc = o.Hc, T = o.T, sole = [], upper = [], tee = [], balls = [], SC = ['#ff5a1f', '#1a1d22', '#ffffff', '#1e6fd9', '#2fa36b', '#ffd23f', '#c8102e', '#8a8f96'];
    F.floor(M.oak, -hw + .06, hw - .06, .06, D - .06, .02, 1.6);
    {const uF = -(hw - .25); F.box(M.vc, uF, 0, (1.2 + D - .4) / 2, .12, 2.9, D - 1.6, '#2a2d31');   // 鞋墙：深灰背板 + 一格格小托板
      for (let rI = 0; rI < 7; rI++) for (let k = 0; k < 12; k++) {const v = 1.6 + k * (D - 2.4) / 12, y = .35 + rI * .36; F.box(M.vc, uF + .16, y, v, .26, .015, .3, '#f2f2f0');
        const c = pickR(r, SC); sole.push({u: uF + .16, y: y + .03, v, sx: .26, sy: .03, sz: .1, c: '#f4f4f2'}); upper.push({u: uF + .15, y: y + .075, v, sx: .2, sy: .07, sz: .09, c});}
      for (let k = 0; k < 4; k++) {const vv = 1.8 + k * (D - 2.8) / 3; F.spot(uF + .9, vv, Hc - .05, .05, .5); F.poolX(uF + .14, vv, 1.5, 1.2);} o.blk(uF + .1, (1.2 + D - .4) / 2, .45, D - 1.6);}
    {const uF = hw - .45; F.box(M.silver, uF, 1.75, (1.3 + D - .5) / 2, .03, .03, D - 1.8);   // 右墙球衣挂杆
      for (let k = 0; k < 14; k++) tee.push({u: uF, y: 1.43, v: 1.6 + k * (D - 2.3) / 14, sx: 1.5, sy: 1.5, sz: 1.5, c: pickR(r, SC)});
      for (let k = 0; k < 3; k++) {const vv = 2 + k * (D - 3) / 2; F.spot(uF - .8, vv, Hc - .05, .9, .55); F.poolX(uF - .3, vv, 1.4, 1.2);} o.blk(uF, (1.3 + D - .5) / 2, .6, D - 1.8);}
    F.box(M.walnut, 0, 0, 4.2, 2.4, .45, .5); o.blk(0, 4.2, 2.4, .5);   // 长凳
    F.cyl(M.vc, 0, 0, 6.8, .7, .7, .6, 18, '#1a1d22'); F.cyl(M.vc, 0, .6, 6.8, .72, .72, .03, 18, '#ff5a1f'); o.blk(0, 6.8, 1.6, 1.6);   // 展台
    for (const [du, dv, c] of [[-.3, -.15, '#e86a1a'], [.3, .1, '#ffffff'], [0, .35, '#e86a1a']]) balls.push({u: du, y: .75, v: 6.8 + dv, sx: .12, sy: .12, sz: .12, c});
    for (const du of [-.35, .35]) {sole.push({u: du, y: .65, v: 6.4, sx: .28, sy: .03, sz: .1, c: '#ffffff'}); upper.push({u: du, y: .7, v: 6.4, sx: .22, sy: .08, sz: .09, c: '#ff5a1f'});}
    F.spot(0, 6.8, Hc - .05, .7, .8);
    F.poster((g, w, h) => {g.fillStyle = '#15181c'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff5a1f'; g.beginPath(); g.moveTo(0, h * .7); g.lineTo(w, h * .35); g.lineTo(w, h * .5); g.lineTo(0, h * .85); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('跑起来', w / 2, 60); g.font = '18px sans-serif'; g.fillText('NEW SEASON', w / 2, 92);}, 1.8, 1.9, D - .19, 2.4, 1.8);
    F.neon(o.S.name, -1.6, Math.min(3.2, Hc - .55), D - .2, 2.4, '#ff7a3d');
    F.counter(hw - 2.6, 1.6, 1.3, '#15181c');
    const TEE = (() => {const sh = new T.Shape(), P_ = [[-.12, -.2], [.12, -.2], [.12, .06], [.2, .02], [.24, .1], [.13, .2], [.05, .2], [0, .17], [-.05, .2], [-.13, .2], [-.24, .1], [-.2, .02], [-.12, .06]]; sh.moveTo(...P_[0]); for (const p of P_.slice(1)) sh.lineTo(...p); const g = new T.ExtrudeGeometry(sh, {depth: .02, bevelEnabled: false}); g.translate(0, 0, -.01); g.rotateY(Math.PI / 2); return g;})();
    F.inst(new T.BoxGeometry(1, 1, 1), M.inst, sole, 'sport/runner1,runner2,runner3,court4,court5,court6,skate7,skate8'); F.inst(new T.BoxGeometry(1, 1, 1), M.inst, upper, 'sport/hide', sole); F.inst(TEE, M.cloth, tee); F.inst(new T.IcosahedronGeometry(1, 2), M.inst, balls);
    F.flush(); staffAt(o, hw - 2.6, 2.2); staffAt(o, -1.2, 5.4);},

  // =================== 万象城原有 6 家：原摆法之后补满（木地板 / 石材、射灯、发光店名、补货、绿植；不挡店门和交互点）===================
  mx_market(o) {const F = shopFrame(o), {M} = F.sh, r = F.sh.rnd, hw = o.hw, D = o.D, Hc = o.Hc, T = o.T, goodsL = [];
    F.floor(M.stone, -hw + .06, hw - .06, .06, D - .06, .02, 1.0);
    for (const u of [-5, -1.5, 2]) {if (Math.abs(u) > hw - 1) continue; for (let l = 0; l < 4; l++) for (const s of [-1, 1]) {let v = 6.4 - 2.45; while (v < 6.4 + 2.45) {const wd = .07 + r() * .08, hh = .13 + r() * .1; goodsL.push({face:s*Math.PI/2, u: u + s * .52, y: .2 + l * .4 + hh / 2, v: v + wd / 2, sx: .1, sy: hh, sz: wd, c: pickR(r, ['#e94b3c', '#f2b134', '#4caf50', '#3d7cc9', '#f4f1ea', '#8e5cc4', '#ff8a3d', '#2f8f83', '#d94f87', '#f7d046'])}); v += wd + .01;}}
      F.spot(u, 4.6, Hc - .05, 1.8, .6); F.spot(u, 8.2, Hc - .05, 1.8, .6);}
    for (const du of [0, .7]) {const u = -3.6 + du, v = 2.9; F.box(M.silver, u, .25, v, .45, .4, .7); F.box(M.silver, u, .62, v - .35, .45, .3, .02); for (const [a, b] of [[-.18, -.3], [.18, -.3], [-.18, .3], [.18, .3]]) F.cyl(M.vc, u + a, 0, v + b, .04, .04, .06, 8, '#222');}   // 购物车
    o.blk(-3.25, 2.9, 1.2, .8);
    F.neon(o.S.name, 0, Math.min(3.3, Hc - .5), D - .2, 3.0, '#eaffef');
    F.inst(new T.BoxGeometry(1, 1, 1), M.inst, goodsL, 'market/can,milk,snacks,bottle,noodles');
    F.flush();},
  mx_cafe(o) {const F = shopFrame(o), {M} = F.sh, hw = o.hw, D = o.D, Hc = o.Hc;
    F.floor(M.oak, -hw + .06, hw - .06, .06, D - .06, .02, 1.6);
    for (const [u, v] of [[-2.2, 2.4], [2.2, 2.4], [1.9, 5.6], [-.6, D - 2.2]]) {F.spot(u, v, Hc - .05, .78, .75); F.poolY(u, v, .77, 1.2);}
    for (const du of [-.1, .5]) {F.cyl(M.vc, du, 1.06, D - 2.2, .14, .14, .04, 16, '#f4efe6'); F.cyl(M.glass, du, 1.1, D - 2.2, .13, .13, .18, 16); F.cyl(M.vc, du, 1.1, D - 2.2, .09, .1, .07, 12, '#c98d5e');}   // 吧台上的蛋糕罩
    F.neon(o.S.name, 2.2, Math.min(3.1, Hc - .6), D - .2, 2.2, '#ffd9a0'); F.plant(-hw + .7, 1.2, .9); F.plant(hw - .7, D - .9, .9);
    F.flush();},
  mx_cinema(o) {const F = shopFrame(o), hw = o.hw, D = o.D, Hc = o.Hc;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) F.poolX(s * (hw - .1), 1.8 + i * 2.2, 1.7, 1.4);
    F.spot(-3.8, D - 3, Hc - .05, 1.1, .8); F.spot(5.3, 2.6, Hc - .05, 1.1, .6);
    F.neon(o.S.name, -3.8, Math.min(3.3, Hc - .5), D - .2, 1.8, '#f2cf7a');
    F.flush();},
  mx_kids(o) {const F = shopFrame(o), {M} = F.sh, r = F.sh.rnd, hw = o.hw, D = o.D, Hc = o.Hc, T = o.T, bl = [], KC = ['#ff5a5a', '#ffa64d', '#ffe14d', '#5ad16b', '#4da6ff', '#9a6bff', '#ff7aa2'];
    for (let i = 0; i < 14; i++) {const u = -hw + 1 + r() * (2 * hw - 2), v = 1.5 + r() * (D - 2.5), y = Hc - .9 - r() * .5; bl.push({u, y, v, sx: .22, sy: .27, sz: .22, c: pickR(r, KC)}); F.cyl(M.vc, u, y - .27 - .6, v, .004, .004, .6, 3, '#ffffff');}   // 气球
    F.spot(-4, 6, Hc - .05, .8, 1.2); F.spot(4, 6.6, Hc - .05, 2, .9);
    F.neon(o.S.name, 0, Math.min(3.2, Hc - .55), D - .2, 2.4, '#ffb347');
    F.inst(new T.IcosahedronGeometry(1, 2), M.instGloss, bl); bl.forEach(() => {});
    F.flush();},
  mx_cloth(o) {const F = shopFrame(o), {M} = F.sh, r = F.sh.rnd, hw = o.hw, D = o.D, Hc = o.Hc, T = o.T, fold = [];
    F.floor(M.oak, -hw + .06, hw - .06, .06, D - .06, .02, 1.6);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {const vv = 2.4 + k * 2.6; F.spot(s * (hw - 1.4), vv, Hc - .05, .05, .55); F.poolX(s * (hw - .12), vv, 1.4, 1.3);}
    {const u0 = -hw + 1.2, u1 = -2.0; if (u1 - u0 > 1) {F.box(M.walnut, (u0 + u1) / 2, 0, D - .25, u1 - u0, 2.4, .4); for (let rI = 0; rI < 5; rI++) {F.box(M.vc, (u0 + u1) / 2, .3 + rI * .45, D - .3, u1 - u0 - .1, .02, .36, '#e8e0d4');
      for (let u = u0 + .25; u < u1 - .2; u += .38) {let y = .32 + rI * .45; for (let k = 0; k < 3; k++) {fold.push({u, y: y + .025, v: D - .32, sx: .32, sy: .05, sz: .26, c: pickR(r, ['#e8e2d6', '#3d4a5a', '#a35a4a', '#d9c4a8', '#2a2b2f', '#c9a35a'])}); y += .055;}}}
      o.blk((u0 + u1) / 2, D - .25, u1 - u0, .45); F.spot((u0 + u1) / 2, D - 1.2, Hc - .05, .05, .7);}}
    F.neon(o.S.name, 2.0, Math.min(3.25, Hc - .5), D - .2, 1.6, '#f2dca0'); F.plant(hw - .7, 1.2, .9);
    F.inst(new T.BoxGeometry(1, 1, 1), M.inst, fold, 'cloth/tee1,sweater1,jeans1,tee2,sweater2,jeans2,tee3,sweater3,jeans3');
    F.flush();},
  mx_food(o) {const F = shopFrame(o), {M} = F.sh, hw = o.hw, D = o.D, Hc = o.Hc;
    F.floor(M.walnut, -hw + .06, hw - .06, .06, D - .06, .02, 1.6);
    for (const [u, v] of [[-1.8, 2.6], [1.8, 2.6], [-1.8, 5.6], [1.8, 5.6]]) {F.spot(u, v, Hc - .05, .8, .7); F.poolY(u, v, .8, 1.1);}
    F.neon(o.S.name, 0, Math.min(3.25, Hc - .5), D - .2, 2.4, '#ffd27a'); F.plant(-hw + .7, 1.2, .9); F.plant(hw - .7, 1.2, .9);
    F.flush();},
};

// =================== 万象城九家店返修（总策划 12-12：「从门口看进去是满的」）：每家在原摆法之后再叠一组（不改上面的函数）===================
const TEE_G = T => {const sh = new T.Shape(), P_ = [[-.12, -.22], [.12, -.22], [.12, .06], [.2, .02], [.25, .1], [.13, .2], [.05, .2], [0, .17], [-.05, .2], [-.13, .2], [-.25, .1], [-.2, .02], [-.12, .06]]; sh.moveTo(...P_[0]); for (const p of P_.slice(1)) sh.lineTo(...p); const g = new T.ExtrudeGeometry(sh, {depth: .02, bevelEnabled: false}); g.translate(0, 0, -.01); g.rotateY(Math.PI / 2); return g;};
const CLOTH_C = ['#e8e2d6', '#3d4a5a', '#a35a4a', '#d9c4a8', '#2a2b2f', '#7a8b6a', '#c9a35a', '#f4efe6', '#8a3a4a', '#5a6a8a'];
const legacy = !fineProps;
const FILL = {
  jewelry(o) {const F = shopFrame(o), {M} = F.sh, r = F.sh.rnd, hw = o.hw, D = o.D, Hc = o.Hc, T = o.T, rings = [], pend = [], wat = [], gem = [], sp = [];
    // 柜台面上：丝绒托盘 + 戒指托（一排排小黑块上立戒指）、项链架（T 形架挂吊坠）、手表枕（横放小圆柱套表）、台面小圆镜
    const tray = (uc, vc, lu, lv) => {for (let i = 0; i < 3; i++) {const f = (i + .5) / 3 - .5, u = uc + (lu > lv ? f * (lu - .5) : 0), v = vc + (lu > lv ? 0 : f * (lv - .5)); F.box(M.vc, u, .955, v, lu > lv ? .6 : .5, .03, lu > lv ? .5 : .6, ['#3a1420', '#14203a', '#1a1a1f'][i]);
        if (i === 0) for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) {const du = (b - 1.5) * .11, dv = (a - 1) * .12; F.box(M.vc, u + du, .985, v + dv, .07, .05, .05, '#101014'); rings.push({u: u + du, y: 1.05, v: v + dv, c: (a + b) % 2 ? '#e2bf72' : '#e8ecf0'}); if ((a + b) % 3 === 0) {const c=pickR(r, ['#ffffff', '#c8102e', '#1e6fd9']); if (legacy) gem.push({u:u+du, y:1.09, v:v+dv, c});}}
        else if (i === 1) for (let b = 0; b < 3; b++) {const du = (b - 1) * .16; F.cyl(M.gold, u + du, .985, v, .006, .006, .22, 6); F.box(M.gold, u + du, 1.2, v, .14, .008, .008); for (let k = -1; k <= 1; k++) {pend.push({u: u + du + k * .045, y: 1.12, v, c: '#e2bf72'}); gem.push({u: u + du + k * .045, y: 1.1, v, c: pickR(r, ['#c8102e', '#ffffff', '#2fa36b'])});}}
        else for (let b = 0; b < 5; b++) {const du = (b - 2) * .1; const g = new T.CylinderGeometry(.03, .03, .09, 10); g.rotateZ(Math.PI / 2); g.rotateY(F.sgn > 0 ? 0 : 0); F.inst(g, M.inst, [{u: u + du, y: 1.0, v, c: '#f2ece2'}]); wat.push({u: u + du, y: 1.035, v, c: b % 2 ? '#e2bf72' : '#e8ecf0'});}
        sp.push({u, y: 1.12, v, sx: .2, sy: .2, sz: .2});}};
    for (const s of [-1, 1]) F.box(M.glow, s * (hw - 1.0) - s * .36, .25, 4.8, .01, .5, 4.9, '#fff0cc');   // 柜台正面一条暖光
    for (const [uc, vc] of [[-2.8, 6.0], [2.8, 6.0]]) {for (let st = 0; st < 3; st++) F.box(M.vc, uc, st * .3, vc - .2 + st * .2, 1.2 - st * .25, .3, .8 - st * .2, '#2a1420');   // 中岛：三级丝绒台阶，摆满
      for (let st = 0; st < 3; st++) for (let k = 0; k < 4 - st; k++) {const u = uc - .45 + st * .12 + k * .3, v = vc - .45 + st * .2, y = .3 + st * .3; if (k % 2) {F.cyl(M.vc, u, y, v, .05, .07, .2, 10, '#141418'); F.ball(M.vc, u, y + .24, v, .06, '#141418'); pend.push({u, y: y + .14, v: v - .07, c: '#e2bf72'}); gem.push({u, y: y + .12, v: v - .08, c: '#c8102e'});} else {rings.push({u, y: y + .06, v, c: '#e2bf72'}); wat.push({u: u + .1, y: y + .04, v, c: '#e8ecf0'});} sp.push({u, y: y + .15, v: v - .1, sx: .22, sy: .22, sz: .22});}
      F.spot(uc, vc, Hc - .05, .9, .8); o.blk(uc, vc, 1.3, 1.0);}
    tray(-hw + 1.0, 4.8, .7, 5.0); tray(hw - 1.0, 4.8, .7, 5.0); tray(0, D - 1.9, 4.0, .7);
    for (const [u, v] of [[-hw + 1.0, 2.0], [hw - 1.0, 2.0], [-2.2, D - 1.9]]) {F.cyl(M.gold, u, 1.215, v, .06, .08, .02, 12); F.cyl(M.gold, u, 1.235, v, .008, .008, .12, 6); const g = new T.CylinderGeometry(.11, .11, .012, 20); g.rotateX(Math.PI / 2); g.translate(F.sgn * u, 1.45, v); F.inst(g, M.silver, [{u: 0, y: 0, v: 0}]);}   // 台面镜
    // 后墙：整面发光展柜（4 列 × 3 层灯格，每格一件）
    for (let cI = 0; cI < 4; cI++) for (let rI = 0; rI < 3; rI++) {const u = -2.7 + cI * 1.8, y = 1.35 + rI * .55; if (Math.abs(u) > hw - 1.6) continue;
      F.box(M.walnut, u, y - .05, D - .3, 1.5, .5, .3); F.box(M.glow, u, y, D - .16, 1.36, .38, .02, '#fff2d6'); F.box(M.glass, u, y - .03, D - .44, 1.44, .46, .02);
      if (rI === 1) {F.cyl(M.vc, u, y, D - .3, .05, .07, .22, 10, '#141418'); F.ball(M.vc, u, y + .26, D - .3, .06, '#141418'); for (let k = -3; k <= 3; k++) pend.push({u: u + k * .03, y: y + .2 - (9 - k * k) * .006, v: D - .4, c: '#e2bf72'});}
      else for (let k = -2; k <= 2; k++) wat.push({u: u + k * .24, y: y + .05, v: D - .32, c: (k + rI) % 2 ? '#e2bf72' : '#e8ecf0'});
      sp.push({u, y: y + .1, v: D - .45, sx: .24, sy: .24, sz: .24});}
    F.inst(new T.TorusGeometry(.083, .022, 6, 16), M.gold, rings, 'jewel/ring1,ring2,ring3,ring4'); F.inst(new T.CylinderGeometry(.045, .045, .015, 10).rotateX(Math.PI / 2), M.gold, pend);
    F.inst(new T.CylinderGeometry(.09, .09, .03, 16).rotateX(Math.PI / 2), M.silver, wat, 'jewel/watch1,watch2,watch3,watch4'); F.inst(new T.IcosahedronGeometry(.052, 0), M.gem, gem); F.inst(new T.PlaneGeometry(1, 1), M.spark, sp);
    F.flush(); staffAt(o, hw - 1.9, 3.4, true);},
  beauty(o) {const F = shopFrame(o), {M} = F.sh, r = F.sh.rnd, hw = o.hw, D = o.D, Hc = o.Hc, T = o.T, bot = [], box = [], BC = ['#f2c6d2', '#ffffff', '#e8b4a0', '#c8102e', '#f0e0c8', '#b0456a', '#d8d0f0', '#ffd8a8', '#2a2a2a', '#c9a35a'];
    // 两面墙到顶：上半截再加一组高柜（原来的到 2.3 米），9 层摆满；后墙两侧也加货柜
    const H = Hc - .25;
    for (const s of [-1, 1]) {const uF = s * (hw - .3); F.box(M.vc, uF, 2.3, (1.2 + D - .5) / 2, .5, H - 2.3, D - 1.7, '#ffffff');
      for (let rI = 0; rI < 4; rI++) {const y = 2.45 + rI * (H - 2.6) / 4; F.box(M.vc, uF - s * .2, y - .01, (1.2 + D - .5) / 2, .12, .02, D - 1.8, '#f2ece8');
        for (let k = 0; k < 30; k++) {const v = 1.45 + k * (D - 2.2) / 30, hh = .09 + r() * .1; (k % 3 ? bot : box).push({u: uF - s * .2, y: y + hh / 2, v, sx: 1, sy: hh / .1, sz: 1, c: pickR(r, BC)});}}
      for (let rI = 0; rI < 5; rI++) for (let k = 0; k < 30; k++) {const v = 1.45 + k * (D - 2.2) / 30, y = .37 + rI * .34; if (k % 2) bot.push({u: uF - s * .2, y: y + .06, v: v + .03, sx: .8, sy: .9, sz: .8, c: pickR(r, BC)});}   // 原来 5 层再塞密一倍
      const uc = s * (hw * .5 + 1.2), wd = hw - 4.6; if (wd > .8) {F.box(M.vc, uc, 0, D - .3, wd, H, .4, '#ffffff'); F.box(M.glow, uc, H - .35, D - .52, wd - .1, .25, .02, '#ffe8f0');
        for (let rI = 0; rI < 8; rI++) {const y = .35 + rI * (H - .8) / 8; F.box(M.vc, uc, y - .01, D - .45, wd - .05, .02, .3, '#f2ece8'); for (let u = uc - wd / 2 + .08; u < uc + wd / 2 - .05; u += .11) bot.push({u, y: y + .06, v: D - .48, sx: .9, sy: .8 + r() * .8, sz: .9, c: pickR(r, BC)});}
        o.blk(uc, D - .3, wd, .45);}}
    for (const vc of [3.6, 6.4]) {for (const du of [-1.1, -.4, .4, 1.1]) {F.box(M.vc, du, .92, vc + .05, .5, .12, .4, '#f6eef0'); for (let k = 0; k < 6; k++) bot.push({u: du - .2 + (k % 3) * .2, y: 1.1, v: vc - .07 + Math.floor(k / 3) * .22, sx: .9, sy: .9 + r() * .6, sz: .9, c: pickR(r, BC)});}   // 岛台：一个个试用装台阶
      F.box(M.glow, 0, .92, vc - .5, 2.6, .12, .02, '#ffd6e4');}
    F.inst(new T.CylinderGeometry(.035, .04, .1, 10), M.instGloss, bot, 'beauty/perfume1,perfume2,serum,perfume3,cream,perfume4'); F.inst(new T.BoxGeometry(.06, .1, .05), M.instGloss, box);
    F.flush();},
  sport2(o) {const F = shopFrame(o), {M} = F.sh, r = F.sh.rnd, hw = o.hw, D = o.D, Hc = o.Hc, T = o.T, sole = [], upper = [], tee = [], SC = ['#ff5a1f', '#1a1d22', '#ffffff', '#1e6fd9', '#2fa36b', '#ffd23f', '#c8102e', '#8a8f96', '#7a3cff', '#13c2ff'];
    // 运动木地板 + 白线（半个篮球场的线）
    const ln = (u0, v0, u1, v1) => {const L = Math.hypot(u1 - u0, v1 - v0), a = Math.atan2(u1 - u0, v1 - v0); F.box(M.vc, (u0 + u1) / 2, .026, (v0 + v1) / 2, .06, .004, L, '#ffffff', a);};
    ln(-hw + .8, 1.2, hw - .8, 1.2); ln(-hw + .8, D - .8, hw - .8, D - .8); ln(-hw + .8, 1.2, -hw + .8, D - .8); ln(hw - .8, 1.2, hw - .8, D - .8);
    for (let k = 0; k < 24; k++) {const a0 = Math.PI * k / 24, a1 = Math.PI * (k + 1) / 24, R = 2.6; ln(Math.cos(a0) * R, D - .8 - Math.sin(a0) * R, Math.cos(a1) * R, D - .8 - Math.sin(a1) * R);}
    // 后墙左半：再一面鞋墙；右墙：两排球衣挂满
    {const u0 = -hw + .8, u1 = -.6; F.box(M.vc, (u0 + u1) / 2, .2, D - .16, u1 - u0, 2.8, .08, '#2a2d31');
      for (let rI = 0; rI < 7; rI++) for (let u = u0 + .2; u < u1 - .15; u += .36) {const y = .4 + rI * .36; F.box(M.vc, u, y, D - .34, .3, .015, .26, '#f2f2f0'); sole.push({u, y: y + .03, v: D - .34, sx: .1, sy: .03, sz: .26, c: '#f4f4f2'}); upper.push({u, y: y + .075, v: D - .35, sx: .09, sy: .07, sz: .2, c: pickR(r, SC)});}
      F.spot((u0 + u1) / 2, D - 1.1, Hc - .05, .05, .7);}
    {const uF = hw - .45; F.box(M.silver, uF, 2.45, (1.3 + D - .5) / 2, .03, .03, D - 1.8); for (let k = 0; k < 16; k++) {tee.push({u: uF, y: 2.13, v: 1.5 + k * (D - 2.2) / 16, sx: 1.5, sy: 1.5, sz: 1.5, c: pickR(r, SC)}); tee.push({u: uF, y: 1.43, v: 1.5 + (k + .5) * (D - 2.2) / 16, sx: 1.5, sy: 1.5, sz: 1.5, c: pickR(r, SC)});}}
    for (const [uc, vc] of [[2.6, 3.4], [2.6, 5.6]]) {F.box(M.vc, uc, 0, vc, 1.4, .75, .7, '#1a1d22'); o.blk(uc, vc, 1.4, .7); for (let i = 0; i < 4; i++) {const u = uc - .5 + i * .33; sole.push({u, y: .78, v: vc, sx: .1, sy: .03, sz: .26, c: '#ffffff'}); upper.push({u, y: .83, v: vc, sx: .09, sy: .07, sz: .2, c: pickR(r, SC)});} F.spot(uc, vc, Hc - .05, .8, .6);}
    F.inst(new T.BoxGeometry(1, 1, 1), M.inst, sole, 'sport/runner1,runner2,runner3,court4,court5,court6,skate7,skate8'); F.inst(new T.BoxGeometry(1, 1, 1), M.inst, upper, 'sport/hide', sole); F.inst(TEE_G(T), M.cloth, tee);
    F.flush();},
  mx_cloth(o) {const F = shopFrame(o), {M} = F.sh, r = F.sh.rnd, hw = o.hw, D = o.D, Hc = o.Hc, T = o.T, tee = [], fold = [];
    for (const s of [-1, 1]) {const u = s * (hw - .7); for (let k = 0; k < 30; k++) tee.push({u: u + (r() - .5) * .04, y: 1.3, v: 1.95 + k * 6.9 / 30, sx: 1.25, sy: 1.25, sz: 1.25, c: pickR(r, CLOTH_C), ry: (r() - .5) * .2});}   // 原衣架挂满
    for (const u of [-2.2, 2.2]) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {const n = 4 + Math.floor(r() * 4); for (let k = 0; k < n; k++) fold.push({u: u - .6 + i * .4, y: .87 + k * .05, v: 4.55 + j * .5, sx: .3, sy: .045, sz: .24, c: pickR(r, CLOTH_C)});}   // 叠衣台堆满
    for (const [u, v] of [[-1.2, 7.4], [0, 7.6], [1.2, 7.4]]) {F.cyl(M.vc, u, 0, v, .3, .32, .12, 16, '#e8e2d6'); F.cyl(M.vc, u, .12, v, .02, .02, .7, 6, '#2a2b2f'); F.cyl(M.vc, u, .82, v, .15, .22, .62, 12, pickR(r, CLOTH_C)); F.cyl(M.vc, u, 1.44, v, .05, .05, .1, 8, '#f1ece4'); F.ball(M.vc, u, 1.62, v, .11, '#f1ece4'); F.spot(u, v, Hc - .05, .13, .4); o.blk(u, v, .7, .7);}   // 三个模特
    {const u0 = 1.9, u1 = 3.1, v0 = D - 1.3; F.box(M.vc, (u0 + u1) / 2, 0, v0, u1 - u0, 2.3, .05, '#d8cbb4'); F.box(M.walnut, (u0 + u1) / 2, 2.3, v0, u1 - u0 + .1, .08, 1.3); F.box(M.cloth, (u0 + u1) / 2 - .1, .15, v0 - .03, u1 - u0 - .3, 2.1, .02, '#8a3a4a'); o.blk((u0 + u1) / 2, v0 + .6, u1 - u0, 1.3);}   // 试衣间门帘
    F.inst(TEE_G(T), M.cloth, tee); F.inst(new T.BoxGeometry(1, 1, 1), M.inst, fold, 'cloth/tee1,sweater1,jeans1,tee2,sweater2,jeans2,tee3,sweater3,jeans3');
    F.flush(); staffAt(o, 3.6, 2.4);},
  mx_cafe(o) {const F = shopFrame(o), {M} = F.sh, r = F.sh.rnd, hw = o.hw, D = o.D, Hc = o.Hc, T = o.T, jars = [];
    const bv = D - 2.2; F.box(M.silver, -2.6, 1.05, bv, .7, .45, .5); F.box(M.vc, -2.6, 1.15, bv - .26, .5, .2, .02, '#1a1a1a'); F.cyl(M.silver, -2.8, 1.25, bv - .3, .03, .03, .1, 6); F.cyl(M.silver, -2.4, 1.25, bv - .3, .03, .03, .1, 6);   // 意式咖啡机
    F.cyl(M.vc, -1.0, 1.05, bv, .1, .12, .3, 10, '#2a2a2a'); F.cyl(M.glass, -1.0, 1.35, bv, .06, .12, .2, 10);   // 磨豆机
    {const u = Math.min(3.0, hw - .9); F.box(M.vc, u, 0, bv, 1.2, .95, .7, '#6b4a32'); F.box(M.glass, u, .95, bv, 1.16, .5, .66); for (let i = 0; i < 6; i++) F.cyl(M.vc, u - .4 + (i % 3) * .4, .97 + Math.floor(i / 3) * .25, bv, .1, .1, .08, 12, pickR(r, ['#f4e0c0', '#8a4a2a', '#f2c6d2', '#ffffff'])); F.box(M.glow, u, 1.43, bv, 1.1, .01, .6, '#fff2d6'); o.blk(u, bv, 1.2, .7);}   // 蛋糕柜
    for (const y of [1.33, 2.03]) for (let u = -hw + .6; u < hw - .6; u += .32) jars.push({u, y: y + .1, v: D - .5, sx: .1, sy: .2, sz: .1, c: pickR(r, ['#6b4a2a', '#3a2418', '#8a6a3a', '#5a3a1a'])});   // 墙上豆子罐
    for (const [u, v] of [[-2.2, 5.6], [0, 4.0], [2.0, 7.0]]) {if (Math.abs(u) > hw - .9) continue; F.cyl(M.vc, u, 0, v, .05, .05, .72, 6, '#2a2b2f'); F.cyl(M.vc, u, .72, v, .42, .42, .04, 16, '#f4efe6'); F.cyl(M.vc, u + .08, .76, v, .05, .04, .09, 8, '#ffffff');
      for (const s of [-1, 1]) {F.box(M.vc, u + s * .72, 0, v, .4, .45, .4, '#b07a4a'); F.box(M.vc, u + s * .9, .45, v, .05, .45, .4, '#b07a4a');} o.blk(u, v, 1.8, .9); F.spot(u, v, Hc - .05, .78, .5);}   // 加 3 张桌（共 6 张）
    {const u0 = -hw + .6, u1 = hw - .6, cups = [], syr = [];   // 吧台后墙：杯架（两层挂杯）+ 一排糖浆瓶（总策划 12-12）
      for (const y of [2.55, 2.85]) {F.box(M.walnut, 0, y - .03, D - .14, u1 - u0, .03, .18); for (let u = u0 + .15; u < u1 - .1; u += .22) cups.push({u, y: y + .06, v: D - .16, sx: .07, sy: .09, sz: .07, c: (Math.round(u * 5) % 3) ? '#f4efe6' : '#3a2a20'});}
      for (let u = -2.9; u < 1.9; u += .16) syr.push({u, y: 1.17, v: bv + .25, sx: .045, sy: .26, sz: .045, c: pickR(r, ['#c8642c', '#8a2a2a', '#e8c070', '#5a3a1a', '#f2e0c0', '#7a9a4a'])});
      F.inst(new T.CylinderGeometry(1, .85, 1, 10), M.inst, cups); F.inst(new T.CylinderGeometry(.5, .5, 1, 8), M.instGloss, syr);}
    F.inst(new T.CylinderGeometry(.5, .5, 1, 10), M.inst, jars);
    F.flush(); staffAt(o, -1.6, D - 1.4);},
  mx_food(o) {const F = shopFrame(o), {M} = F.sh, r = F.sh.rnd, hw = o.hw, D = o.D, Hc = o.Hc, T = o.T, plates = [], bowls = [];
    const dishes = (u, v, y, R) => {for (let k = 0; k < 4; k++) {const a = k * Math.PI / 2 + .4; plates.push({u: u + Math.cos(a) * R, y, v: v + Math.sin(a) * R, c: '#f6f2ea'}); bowls.push({u: u + Math.cos(a) * R * .55, y: y + .02, v: v + Math.sin(a) * R * .55, c: pickR(r, ['#c8642c', '#e8c070', '#7a9a4a', '#a83a2a', '#f2e0c0'])});}};
    for (const [u, v] of [[-1.8, 2.6], [1.8, 2.6], [-1.8, 5.6], [1.8, 5.6]]) dishes(u, v, .8, .3);
    for (const u of [-1.8, 1.8]) {const v = Math.min(7.4, D - 2.9); F.cyl(M.vc, u, 0, v, .08, .1, .74, 8, '#5a3424'); F.cyl(M.vc, u, .74, v, .6, .6, .04, 20, '#8b5a3a'); F.cyl(M.glass, u, .78, v, .32, .32, .02, 20);   // 两张圆桌 + 转盘（共 6 张）
      for (let k = 0; k < 6; k++) {const a = k * Math.PI / 3; F.cyl(M.vc, u + Math.cos(a) * .85, 0, v + Math.sin(a) * .85, .17, .17, .45, 8, '#7e1d17');} dishes(u, v, .8, .45); o.blk(u, v, 2, 2); F.spot(u, v, Hc - .05, .8, .7);}
    for (const s of [-1, 1]) for (const v of [2.8, 5.8]) {const u = s * (hw - .08); F.box(M.vc, u, 1.2, v, .02, 1.4, .6, '#f2e6c8'); F.box(M.vc, u, 2.6, v, .04, .04, .7, '#5a2a1a'); F.box(M.vc, u, 1.17, v, .04, .04, .7, '#5a2a1a');   // 字画
      for (let k = 0; k < 4; k++) F.box(M.vc, u - s * .012, 2.3 - k * .28, v + (k % 2 ? .1 : -.08), .005, .14, .06, '#1a1a1a');}
    for (const [u, v] of [[-2.6, 4.1], [0, 4.1], [2.6, 4.1], [0, 7.0]]) {if (Math.abs(u) > hw - .5) continue; F.ball(M.glow, u, Hc - 1.0, v, .22, '#ff4a3a'); F.cyl(M.gold, u, Hc - .8, v, .09, .09, .06, 8);}   // 红灯笼
    if(new URLSearchParams(location.search).has('oldmallfood')){F.inst(new T.CylinderGeometry(.1, .08, .02, 14), M.inst, plates, 'tableware/plate'); F.inst(new T.SphereGeometry(.06, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.inst, bowls, 'tableware/bowl');}
    F.flush(); staffAt(o, 1.6, D - 1.0);},
  mx_cinema(o) {const F = shopFrame(o), {M} = F.sh, hw = o.hw, D = o.D, Hc = o.Hc, T = o.T;
    const PC = [['#1a2a4a', '#ffd27a', '星际 · 远航'], ['#3a1020', '#ffffff', '鼓浪屿之夜'], ['#0f3a2a', '#e8f8a0', '熊猫 · 回家'], ['#2a1a3a', '#ff8fb6', '海上的钢琴']];
    for (let i = 0; i < 4; i++) {const u = -hw + 1.0 + i * 1.25; if (u > -1.2) break; F.box(M.glow, u, 1.2, D - .12, 1.05, 1.6, .02, '#fff4e0');   // 后墙一排海报灯箱（售票台后）
      F.poster((g, w, h) => {const [bg, fg, t] = PC[i]; g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText(t, w / 2, h - 40); g.beginPath(); g.arc(w / 2, h * .38, w * .26, 0, 7); g.fill();}, u, 2.0, D - .15, .95, 1.5);}
    F.box(M.vc, -3.8, 1.1, D - 3, 1.2, .35, .05, '#101014'); F.box(M.glow, -3.8, 1.13, D - 3.03, 1.1, .29, .01, '#7fd3ff');   // 售票台上的屏
    {const u = 5.0, v = 2.6; F.box(M.vc, u, 1.1, v, .6, .1, .5, '#c8102e'); F.box(M.glass, u, 1.2, v, .56, .55, .46); for (let i = 0; i < 40; i++) F.ball(M.vc, u + (F.sh.rnd() - .5) * .45, 1.25 + F.sh.rnd() * .25, v + (F.sh.rnd() - .5) * .35, .035, '#fff1b0'); F.box(M.vc, u, 1.75, v, .62, .12, .52, '#c8102e');}   // 爆米花机
    for (let i = 0; i < 4; i++) {const v = D - 4.1 - i * .8; for (const s of [-1, 1]) F.cyl(M.silver, -3.8 + s * .6, 0, v, .03, .03, .95, 6);}   // 排队栏杆
    F.flush(); for (let i = 0; i < 4; i++) staffAt(o, -3.8, D - 4.1 - i * .8, true); staffAt(o, -3.8, D - 2.3);},
  mx_market(o) {const F = shopFrame(o), {M} = F.sh, r = F.sh.rnd, hw = o.hw, D = o.D, Hc = o.Hc, T = o.T, goods = [], fruit = [];
    for (const v of [5.0, 7.0]) {const u = Math.min(5.6, hw - 1.4); F.box(M.vc, u, 0, v, 1.8, .8, .9, '#e8eef2'); F.box(M.glow, u, .8, v, 1.7, .02, .8, '#dff6ff'); F.box(M.glass, u, .82, v, 1.76, .15, .86);   // 冷柜（卧式）
      for (let i = 0; i < 20; i++) goods.push({u: u - .75 + (i % 10) * .165, y: .86, v: v - .2 + Math.floor(i / 10) * .4, sx: .14, sy: .1, sz: .3, c: pickR(r, ['#ffffff', '#e94b3c', '#3d7cc9', '#f2b134', '#7cc242'])}); o.blk(u, v, 1.8, .9); F.spot(u, v, Hc - .05, .9, .7);}
    {const u = Math.min(3.4, hw - 3), v = 2.3; for (let tier = 0; tier < 4; tier++) {const R = .55 - tier * .13, n = Math.max(1, Math.round(R * 22)); for (let k = 0; k < n; k++) {const a = k / n * Math.PI * 2; fruit.push({u: u + Math.cos(a) * R, y: (legacy ? .12 : .15) + tier * .13, v: v + Math.sin(a) * R * (legacy ? .8 : 1), c: pickR(r, ['#e94b3c', '#f2b134', '#7cc242', '#ff8a3d', '#ffe14d'])});}}
      if (!legacy) for(let tier=1;tier<4;tier++) F.cyl(M.vc,u,.08+(tier-1)*.13,v,.63-tier*.13,.63-tier*.13,.13,24,'#ae7748');
      F.cyl(M.vc, u, 0, v, .7, .75, .08, 16, '#8b5a2b'); o.blk(u, v, 1.5, 1.3); F.spot(u, v, Hc - .05, .3, .8);}   // 水果堆头
    F.inst(new T.BoxGeometry(1, 1, 1), M.inst, goods, 'market/milk,noodles,can,snacks'); F.inst(new T.IcosahedronGeometry(.07, 1), M.instGloss, fruit, 'market/orange,apple,grapes,watermelon,apple');
    F.flush();},
};
for (const k of Object.keys(FILL)) {const base = SHOPKIT[k]; if (base) SHOPKIT[k] = o => {base(o); if (!/[?&]v782shop\b/.test(location.search)) try {FILL[k](o);} catch (e) {console.warn('万象城返修', k, e);}};}

// ?oldmxshop：万象城原 6 家不补满（看改前）
if (typeof location !== "undefined" && /[?&]oldmxshop\b/.test(location.search)) for (const k of Object.keys(SHOPKIT)) if (k.startsWith("mx_")) delete SHOPKIT[k];

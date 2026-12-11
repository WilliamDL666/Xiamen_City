// ---------- SM 主力店的店内摆法（地编 2026-12-12，总策划：商场第 ③ 批「每层 2～3 家主力店，店里做成 3D，能走进去」）----------
// sm_in.js 的 SM_SHOPS 加了 4 家（自拟店名，不画任何品牌图形）：L3 鹭岛书房（book）、海峡数码（digital）、童趣衣橱（kidswear），L2 屿居家居（home）
// 店壳（地面、墙、吊顶、灯带、门、招牌）、能走、按 E 交互都还是 sm_in.js / mall_act.js 那一套；这里只摆店里的东西 + 店员。
// 坐标：u 沿店面（−hw～hw），v 往店里（0 = 店面，D ≈ 10.4），y 从这层地面往上；门洞在 u = 0 附近（v < 1.2 别摆东西）
// 小工具（sm_in.js 传进来）：b 盒子、q 四边形、cy 圆柱、ic 小球（都可带顶点色）、blk 挡人范围；M.vcM 顶点色材质（一次绘制）
import {MENUS} from './mall_act.js?v=768';
import {makeFolk} from './toyfolk.js?v=768';

const goods = (n, p, d, id) => ({n, p, kind: 'bag', id: 'sm_' + id, d});
Object.assign(MENUS, {
  book: {title: '书店', items: [goods('《厦门地图册》', 38, '骑楼、鼓浪屿、环岛路都在里面', 'book_map'), goods('闽南语入门', 42, '「食饱未」怎么说', 'book_minnan'), goods('绘本 · 鼓浪屿的猫', 35, '给小朋友', 'book_cat'),
    goods('笔记本', 18, '牛皮纸封面', 'notebook'), goods('书签套装', 12, '凤凰木花', 'bookmark'), goods('手冲咖啡（店里喝）', 28, '靠窗的位子', 'book_coffee')]},
  digital: {title: '数码电器', items: [goods('无线耳机', 299, '降噪', 'earbuds'), goods('手机壳', 49, '透明款', 'phonecase'), goods('充电宝', 129, '一万毫安', 'powerbank'),
    goods('智能手表', 899, '能测心率', 'watch'), goods('机械键盘', 399, '青轴', 'keyboard'), goods('平板电脑', 2999, '11 英寸', 'tablet')]},
  kidswear: {title: '童装', items: [goods('小黄鸭 T 恤', 79, '纯棉', 'kid_tee'), goods('背带裤', 129, '牛仔', 'kid_overall'), goods('雨靴', 89, '厦门的夏天', 'kid_boots'),
    goods('遮阳帽', 59, '海边用', 'kid_hat'), goods('毛绒玩具', 69, '海豚', 'kid_plush')]},
  home: {title: '家居', items: [goods('香薰蜡烛', 68, '白茶味', 'candle'), goods('抱枕', 89, '亚麻', 'cushion'), goods('陶瓷马克杯', 45, '德化白瓷', 'mug'),
    goods('台灯', 199, '暖光', 'lamp'), goods('绿植 · 龟背竹', 129, '好养活', 'plant'), goods('收纳篮', 59, '藤编', 'basket')]},
});

const STAFF = [];   // [{x, y, z, ry, host}]：一家店摆完先记下来，sm_in.js 这一轮循环跑完（微任务）再统一实例化
let flushQ = false;
const staff = (o, u, v, faceIn = false) => {   // 店员：站在 (u, v)，默认面朝店门（−v 方向）
  const [x, z] = o.P(u, v), p = new o.T.Vector3(x, o.y0, z).applyMatrix4(o.BASE);
  const yawBase = Math.atan2(-o.w.tx, -o.w.tz);   // 沿 u 的方向角；面朝门 = 朝 −v
  const d = new o.T.Vector3(o.w.nx * (faceIn ? -1 : 1), 0, o.w.nz * (faceIn ? -1 : 1)).transformDirection(o.BASE);
  STAFF.push({x: p.x, y: p.y, z: p.z, ry: Math.atan2(d.x, d.z), host: o.ctx.scene, T: o.T}); void yawBase;
  if (!flushQ) {flushQ = true; queueMicrotask(() => {flushQ = false; const list = STAFF.splice(0); if (!list.length) return;
    try {const FK = makeFolk(list[0].T); FK.crowd(list[0].host, list.map((s, i) => ({x: s.x, y: s.y, z: s.z, ry: s.ry, s: 1, v: (i * 5 + 3) % 8})), 'stand');} catch (e) {console.warn('SM 店员', e);}});}
};

export const SHOPKIT = {
  pal: {book: ['#efe4d0', '#f7f0e2', '#2f4a3a'], digital: ['#eceff3', '#f7f8fa', '#18263a'], kidswear: ['#fdf3e2', '#fffaf0', '#f6a623'], home: ['#efe8dd', '#f8f4ec', '#6b5a48']},

  // 鹭岛书房：两侧通顶书墙（一格格彩色书脊）、中间两张新书平台、后面咖啡吧台 + 两张小圆桌、门口收银台
  book(o) {const {b, cy, blk, hw, D, rnd, pick, M} = o, V = M.vcM, SP = ['#8c2f2f', '#2f4a6b', '#d9b26a', '#3c6b4a', '#e8e1d2', '#5a3b6b', '#c8643c', '#1f2a33', '#a8b8c0'];
    for (const s of [-1, 1]) {const u = s * (hw - .35);
      b(V, u, 5.4, .5, 2.9, 8.2, 0, '#6b4a32');   // 书架框
      for (let r = 0; r < 6; r++) for (let i = 0; i < 18; i++) {const h = .26 + rnd() * .08; b(V, u - s * .05, 1.5 + i * .43 + rnd() * .05, .34, h, .07 + rnd() * .05, .12 + r * .46, pick(SP));}
      blk(u, 5.4, .7, 8.4);}
    for (const v of [3.6, 6.2]) {b(V, 0, v, 2.4, .78, 1.1, 0, '#8a6446');
      for (let i = 0; i < 9; i++) b(V, -.9 + (i % 3) * .9, v - .3 + Math.floor(i / 3) * .3, .5, .05 + rnd() * .12, .34, .78, pick(SP));
      blk(0, v, 2.4, 1.1);}
    b(V, 0, D - 1.1, 3.6, 1.05, .7, 0, '#4a3628'); b(V, 0, D - .35, 3.6, .9, .3, 1.5, '#2f4a3a');   // 咖啡吧台 + 后墙菜单板
    for (const [u, c] of [[-1, '#c9b48c'], [.3, '#e8e0d0'], [1.2, '#3a2a20']]) cy(V, u, D - 1.1, .09, .09, .22, 1.05, 8, c);   // 台上的咖啡机、杯子
    blk(0, D - 1.1, 3.6, .8);
    for (const u of [-1.8, 1.8]) {cy(V, u, D - 3, .45, .45, .05, .72, 14, '#f2ece2'); cy(V, u, D - 3, .05, .05, .72, 0, 6, '#3a3a3a'); blk(u, D - 3, 1, 1);}
    b(V, hw - 1.4, 1.8, 1.4, 1.0, .6, 0, '#4a3628'); b(V, hw - 1.4, 1.8, .4, .3, .3, 1.0, '#222');   // 收银台 + 收银机
    blk(hw - 1.4, 1.8, 1.4, .6);
    staff(o, hw - 1.4, 2.4); staff(o, 0, D - 1.7);},

  // 海峡数码：后墙一面大屏墙、两侧手机 / 平板展示墙、中间两张白色长体验台（一排排手机、平板、笔记本）、门口收银台
  digital(o) {const {b, q, blk, hw, D, rnd, pick, M} = o, V = M.vcM;
    b(V, 0, D - .2, 2 * hw - 1, 2.6, .12, .4, '#10161f');   // 后墙黑底
    for (let i = 0; i < 4; i++) q(M.coveM, [[-hw + 1.2 + i * (2 * hw - 2.4) / 4 + .1, D - .28, 1.1], [-hw + 1.2 + (i + 1) * (2 * hw - 2.4) / 4 - .1, D - .28, 1.1], [-hw + 1.2 + (i + 1) * (2 * hw - 2.4) / 4 - .1, D - .28, 2.6], [-hw + 1.2 + i * (2 * hw - 2.4) / 4 + .1, D - .28, 2.6]]);   // 四块亮屏
    for (const s of [-1, 1]) {const u = s * (hw - .3); b(V, u, 5.2, .25, 2.4, 7.6, .2, '#f2f4f7');
      for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) b(V, u - s * .14, 1.8 + i * .72, .03, .26, .14, .6 + r * .6, pick(['#1a1d22', '#c8ccd2', '#2b3a55', '#d7b98a']));
      blk(u, 5.2, .5, 7.8);}
    for (const v of [3.4, 6.4]) {b(V, 0, v, 4.2, .9, .9, 0, '#f6f7f9');
      for (let i = 0; i < 7; i++) {const u = -1.8 + i * .6, k = i % 3; if (k === 2) {b(V, u, v, .34, .02, .24, .9, '#c8ccd2'); b(V, u, v + .1, .34, .22, .02, .9, '#1a1d22');} else b(V, u, v, k ? .18 : .09, .015, k ? .26 : .17, .91, '#1a1d22');}
      blk(0, v, 4.2, .9);}
    b(V, -hw + 1.4, 1.8, 1.4, 1.0, .6, 0, '#e9ecf0'); b(V, -hw + 1.4, 1.8, .4, .3, .3, 1.0, '#222'); blk(-hw + 1.4, 1.8, 1.4, .6);
    staff(o, -hw + 1.4, 2.4); staff(o, 1.2, 4.9); void rnd;},

  // 童趣衣橱：两侧矮挂衣架（彩色小衣服）、中间圆形展台 + 两个小模特、后墙一面玩偶格子、地上一块彩色地毯
  kidswear(o) {const {b, q, cy, ic, blk, hw, D, rnd, pick, M} = o, V = M.vcM, CC = ['#ffd23f', '#ff7aa2', '#5ec4ff', '#7ed957', '#ffffff', '#ff9f43', '#b388ff'];
    q(V, [[-1.6, 2.6, .012], [1.6, 2.6, .012], [1.6, 6.6, .012], [-1.6, 6.6, .012]], undefined, '#ffe8b8');   // 地毯
    for (const s of [-1, 1]) {const u = s * (hw - .6); b(M.steelM, u, 5.2, .04, .04, 7, 1.15);
      for (let i = 0; i < 14; i++) b(V, u, 1.9 + i * .48, .36, .5 - rnd() * .12, .05, .6, pick(CC)); blk(u, 5.2, .7, 7.2);}
    cy(V, 0, 4.6, .9, .9, .35, 0, 18, '#ffffff'); blk(0, 4.6, 2, 2);
    for (const u of [-.4, .4]) {cy(V, u, 4.6, .12, .14, .55, .35, 8, pick(CC)); ic(V, u, 4.6, .13, 1.05, '#f2d0b0', 1);}   // 小模特
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) {const u = -1.6 + i * .8; b(V, u, D - .3, .7, .02, .3, .5 + r * .6, '#ffffff'); ic(V, u, D - .3, .16, .5 + r * .6 + .17, pick(CC), 1);}   // 玩偶格子
    blk(0, D - .3, 4, .4);
    b(V, hw - 1.1, 1.8, 1.2, .95, .55, 0, '#ffd23f'); blk(hw - 1.1, 1.8, 1.2, .55);
    staff(o, hw - 1.1, 2.3);},

  // 屿居家居：一组沙发 + 茶几 + 地毯、一张床 + 床头柜台灯、靠墙一排置物架（瓶罐、绿植）、门口收银台
  home(o) {const {b, q, cy, ic, blk, hw, D, rnd, pick, M} = o, V = M.vcM;
    q(V, [[-hw + .8, 2.4, .012], [-.4, 2.4, .012], [-.4, 5.6, .012], [-hw + .8, 5.6, .012]], undefined, '#d8cbb4');   // 客厅地毯
    {const u0 = -hw + 2.6; b(V, u0, 5.0, 3, .45, .9, 0, '#8a9a8c'); b(V, u0, 5.35, 3, .45, .22, .45, '#8a9a8c'); b(V, u0, 3.8, 1.2, .38, .6, 0, '#6b5040'); blk(u0, 4.5, 3.2, 2.2);
      for (const du of [-.9, .9]) b(V, u0 + du, 4.95, .45, .3, .12, .5, pick(['#e8dcc8', '#c97b5a', '#d9c27a']));}   // 沙发、靠枕、茶几
    {const u0 = hw - 2.4; b(V, u0, D - 2.2, 2, .5, 2.1, 0, '#efe6d8'); b(V, u0, D - .9, 2, .9, .12, 0, '#6b5040'); b(V, u0, D - 2.6, 1.9, .12, .9, .5, '#b8c4cc');   // 床、床头板、被子
      for (const s of [-1, 1]) {b(V, u0 + s * 1.35, D - 1.2, .5, .5, .45, 0, '#6b5040'); cy(V, u0 + s * 1.35, D - 1.2, .14, .18, .32, .5, 10, '#fff4dc');} blk(u0, D - 2, 3.2, 2.6);}
    {const u0 = -hw + .35; b(V, u0, 7.8, .4, 2.2, 3.6, 0, '#a07850');
      for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) {const v = 6.2 + i * .55; if (rnd() < .3) ic(V, u0, v, .14, .5 + r * .5 + .15, '#4f8a4a', 1); else cy(V, u0, v, .07, .09, .2 + rnd() * .14, .5 + r * .5, 8, pick(['#f2ece2', '#c9b48c', '#6b8aa8', '#c97b5a']));}
      blk(u0, 7.8, .6, 3.8);}
    b(V, hw - 1.4, 1.8, 1.4, 1.0, .6, 0, '#6b5040'); blk(hw - 1.4, 1.8, 1.4, .6);
    staff(o, hw - 1.4, 2.4); staff(o, -1.2, 4.2);},
};

import {milkGlass} from './milk_glass.js?v=1012';
import {ribbon,gauge,classicKitchen} from './service_gauge.js?v=1012';
import {grip,badge} from './kitchen_touch.js';
import {offerKitchenLesson,kitchenAdapter} from './tutorial_native.js?v=1012';
// v2/milktea.js
// 打工「摇奶茶」C 模式操作面板（外包任务书 13）：独立 Canvas 2D，不 import 项目里任何文件。
// 用法：const g = openMilkTea({level, scene, toast, onCustomer, onEnd}); g.close() 静默关闭，不回调。
// scene:true → 画布全屏透明，只在屏幕下方约 45% 画操作台，左上角订单条、右上角记分牌，中间留给 3D 店面；scene:false → 独立练习用的灯箱展示架。
// 一个班现实 150 秒；倒计时归零或按 Esc 都结算（Esc 提前下班 quit:true，没有满班底薪 ¥15）。
// 清理：root、<style>、AbortController 监听、requestAnimationFrame 关闭时一次清干净，不用任何定时器；界面文字全部简体中文，颜色照真实奶茶（奶茶奶白、乌龙茶褐、珍珠黑、芋圆紫）。
// 外包任务书 31：画面手感（音效、完美星光、飞金币、飘字、连击）走公用的 v2/kitchen_fx.js。
import {makeKitchenFx} from './kitchen_fx.js';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (a, b) => a + Math.random() * (b - a);
const FONT = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const SHIFT = 150, PATIENCE = 40, TEA_LINE = .7, POUR_SPEED = .62, GREEN = .62, GOOD_NEED = 3;
const INK = '#5a3a1c', INK2 = '#8a6a45';
// ---- 插画（UI设计 12-04，外包任务书 18）：assets/ui/minigame/milktea/*.webp，模块加载就开始下载。
//      物件图全部到齐才换成插画（artReady），没到齐 / 下载失败就照旧用代码画，不会白屏 ----
const ART = {};
const TEAK = ['tea_milk', 'tea_fruit', 'tea_mango', 'tea_oolong'], TOPK = ['top_pearl', 'top_coconut', 'top_taro', 'top_pudding'];
const ART_KEYS = ['bg_counter', 'cup_m', 'cup_l', ...TEAK, 'syrup', 'ice', ...TOPK, 'shaker', 'sealer', 'pickup', 'trash'];
for (const k of ART_KEYS) {
  try {const im = new Image(); im.onload = () => {ART[k] = im;}; im.src = new URL(`../assets/ui/minigame/milktea/${k}.webp`, import.meta.url).href;} catch (e) {}
}
const artReady = () => ART_KEYS.every(k => ART[k]);
const TEA = [
  {name: '奶茶', light: '#f0dcbb', deep: '#dfc69a'}, {name: '果茶', light: '#f6b246', deep: '#e2932a'},
  {name: '杨枝甘露', light: '#f7d45e', deep: '#e7b936'}, {name: '乌龙奶茶', light: '#bd8a5c', deep: '#95643c'},
  // 第三阶段新品：smear = 要先在杯壁上抹开的料；line = 这杯茶要倒到哪条线（西瓜冰茶少冰多）
  {name: '芋泥波波', light: '#e6d4f0', deep: '#b98fd4', smear: '芋泥', smearColor: '#b98fd4'},
  {name: '西瓜冰', light: '#ff9c9c', deep: '#e05a5a', line: .52},
  {name: '热红豆奶茶', light: '#e8b9a0', deep: '#c98868', line: .62, hot: true},
  {name: '黑糖珍珠鲜奶', light: '#fdf0dc', deep: '#e8d0b0', smear: '黑糖', smearColor: '#7a3a12'},
];
const CUPS = [{name: '中杯', w: 68, h: 132}, {name: '大杯', w: 78, h: 146}];
const SUGAR = ['无糖', '半糖', '全糖'];
const ICE = ['去冰', '少冰', '正常冰'];
const TOPPINGS = [
  {name: '珍珠', color: '#2b2320', kind: 0}, {name: '椰果', color: '#fbf3df', kind: 1},
  {name: '芋圆', color: '#9a6fc0', kind: 0}, {name: '布丁', color: '#f2c35c', kind: 1},
];
// 等级：来客间隔 / 同时最多几单 / 小料样数范围
const LEVELS = [
  {gap: 11.5, max: 2, tmin: 0, tmax: 1}, {gap: 10.5, max: 2, tmin: 0, tmax: 2}, {gap: 9.5, max: 3, tmin: 1, tmax: 2},
  {gap: 8.5, max: 3, tmin: 1, tmax: 2}, {gap: 7.5, max: 3, tmin: 1, tmax: 2},
];
const teaFull = o => TEA[o.tea].name + ' · ' + CUPS[o.cup].name + ' · ' + SUGAR[o.sugar] + ' · ' + ICE[o.ice] +
  (o.top.length ? ' · 加' + o.top.map(i => TOPPINGS[i].name).join('、') : ' · 无小料');
let SEQ = 0;
// ===================== 界面 =====================
export function openMilkTea(opts = {}) {
  if (!opts._lesson && !new URLSearchParams(location.search).has('oldlesson')) return offerKitchenLesson('milktea',opts,inner=>openMilkTea(inner));
  const level = clamp(Math.round(Number(opts.level) || 1), 1, 5), cfg = LEVELS[level - 1];
  const scene = !!opts.scene;
  const toast = typeof opts.toast === 'function' ? opts.toast : null, onCustomer = typeof opts.onCustomer === 'function' ? opts.onCustomer : null, onEnd = typeof opts.onEnd === 'function' ? opts.onEnd : null;
  // 玩法设计 12-03（总策划定数值）：游戏里接入时传 base（满班底薪，默认 15）、tipK（小费倍率，默认 1）；记分牌、结算卡、onEnd 都按它算，和游戏结算对得上
  const BASE_ = opts.base != null ? Math.max(0, +opts.base || 0) : 15, TIPK = opts.tipK > 0 ? +opts.tipK : 1;
  // 第三阶段：新品按等级解锁（芋泥波波 Lv2 / 季节限定 Lv3 / 黑糖珍珠鲜奶 Lv4）；opts.upgrades = ['sealer2', 'shaker']
  const SEASON = opts.season === 'summer' || opts.season === 'winter' ? opts.season : '';
  const UPS = Array.isArray(opts.upgrades) ? opts.upgrades.map(String) : [];
  const hasUp = n => UPS.indexOf(n) >= 0;
  const TEA_POOL = (() => {
    const a = [0, 1, 2, 3];
    if (level >= 2) a.push(4);
    if (level >= 3 && SEASON === 'summer') a.push(5);
    if (level >= 3 && SEASON === 'winter') a.push(6);
    if (level >= 4) a.push(7);
    return a;
  })();
  const uid = 'mt' + (++SEQ), ac = new AbortController(), signal = ac.signal;
  let closed = false, raf = 0, last = performance.now() / 1000;
  const S = {t: 0, orders: [], tr: [], cup: null, sel: null, oid: 0, nextAt: 1.2, served: 0, satisfied: 0,
    tips: 0, ended: false, quit: false, note: '', noteT: 0, noteBad: false, fx: [], pumpT: 0, sealT: 0,
    pourJar: -1, drag: null, shakeHold: false, shakeX: 0, shakeOrigin: 0, spillCD: 0,
    sh: {pos: 0, vel: 0, good: 0, target: 0}, tutOn: false,
    iceOut: false, iceRestock: 0, accidentAt: 0, accidentDone: false, favorite: 'student',   // 第二阶段：小意外（冰块用完了）、老顾客
    autoShake: false, smearAng: null, sealDur: .5};          // 第三阶段：电动摇杯机、抹芋泥/黑糖时的绕圈角度
  const L = {}, LAY = {};
  const call = (fn, ...args) => { if (fn) { try { fn(...args); } catch (e) { /* 调用方的报错不能挡住游戏 */ } } };
  const orderOf = id => S.orders.find(o => o.id === id);
  // ---- 样式、根节点：跟着面板一起插、一起删 ----
  const styleEl = document.createElement('style');
  styleEl.textContent = `
#${uid}{position:fixed;inset:0;z-index:80;pointer-events:none;font-family:${FONT};user-select:none}
#${uid} canvas{position:absolute;inset:0;display:block;pointer-events:auto;touch-action:none;cursor:default}
#${uid} .end{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none} #${uid} .end[hidden]{display:none} #${uid} .card{pointer-events:auto;width:min(392px,86vw);padding:20px 24px 16px;border-radius:20px;text-align:center;color:#5a3a1d;background:linear-gradient(180deg,#fffcf4,#ffe9c6);border:1px solid #fff;box-shadow:0 28px 70px rgba(30,15,4,.5),0 0 0 1px rgba(255,255,255,.5)}
#${uid} .cap{font-size:10px;letter-spacing:.3em;color:rgba(90,58,29,.45)} #${uid} .stars{margin-top:4px;font-size:30px;line-height:1.1;letter-spacing:5px} #${uid} .stars i{font-style:normal;color:#ddcab0} #${uid} .stars i.on{color:#f5a623;text-shadow:0 2px 0 rgba(170,100,15,.22)}
#${uid} .title{margin-top:1px;font-size:22px;font-weight:900;letter-spacing:.16em;color:#7a4a1e} #${uid} .sub{margin-top:3px;font-size:12px;color:rgba(90,58,29,.62)}
#${uid} .rows{margin-top:11px;padding-top:7px;border-top:1px dashed rgba(122,74,30,.28);font-size:13px} #${uid} .rows div{display:flex;justify-content:space-between;padding:3px 8px;color:rgba(90,58,29,.7)} #${uid} .rows b{color:#7a4a1e;font-variant-numeric:tabular-nums}
#${uid} .total{display:flex;justify-content:space-between;align-items:baseline;margin-top:5px;padding:7px 8px 0;border-top:1px dashed rgba(122,74,30,.28);font-size:13px;font-weight:800;color:#7a4a1e} #${uid} .total b{font-size:26px;font-weight:900;color:#a86b12;font-variant-numeric:tabular-nums}
#${uid} .btns{display:flex;gap:10px;margin-top:13px} #${uid} .btns button{flex:1;border:0;border-radius:11px;padding:11px 4px;font:inherit;font-size:15px;font-weight:800;letter-spacing:.1em;cursor:pointer}
#${uid} .again{background:linear-gradient(180deg,#ffd95e,#f0a52a);color:#5a3208;box-shadow:0 5px 0 #c47c0d} #${uid} .leave{background:#efe0c4;color:#7a5a34;box-shadow:0 5px 0 #cdb18b}
#${uid} .btns button:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.2)}
`;
  document.head.appendChild(styleEl);
  const root = document.createElement('div');
  root.id = uid;
  root.innerHTML = `<canvas></canvas><div class="end" hidden><div class="card"><div class="cap">厦门 · 奶茶店</div><div class="stars"></div><div class="title">下班了</div><div class="sub"></div><div class="rows"><div><span>底薪</span><b class="r1"></b></div><div><span>提成</span><b class="r2"></b></div><div><span>小费</span><b class="r3"></b></div></div><div class="total"><span>总计</span><b class="rt"></b></div><div class="btns"><button class="again" type="button">再上一个班</button><button class="leave" type="button">下班</button></div></div></div>`;
  document.body.appendChild(root);
  const q = sel => root.querySelector(sel), cv = q('canvas'), ctx = cv.getContext('2d');
  let glass;
  if(!classicKitchen)try{glass=milkGlass(opts.THREE||window.__v2?.ctx?.THREE,TEA,TOPPINGS)}catch(e){console.warn('杯子改用插画',e)}
  const fx = makeKitchenFx(cv, {panel: 'milktea'});         // 公用厨房手感包（音效 / 完美 / 飞金币 / 连击）
  // ---- 布局：画布按窗口缩放；操作台在下方约 45% ----
  function fit() {
    const vw = Math.max(360, window.innerWidth || 1280), vh = Math.max(300, window.innerHeight || 720);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
    L.w = vw; L.h = vh; L.dpr = dpr;
    const mx = Math.max(10, vw * .012), mh = Math.max(6, vh * .012), ph = vh * .44, pw = vw - mx * 2, u = clamp(Math.min(pw / 1250, ph / 300), .78, 1.9);
    const panel = {x: mx, y: vh - ph - mh, w: pw, h: ph};
    // UI设计 12-04 重排（总策划：原来所有东西挤成中间细细一排、台面前半截全空）：分前后两排，物件和字都放大。
    // 后排（靠墙）：垃圾桶、四个茶桶、糖浆、冰桶，右边是摇杯节奏条；前排（靠人）：杯架、操作垫、四盒小料、雪克杯、封口机、出杯口。
    const cx = f => panel.x + pw * f, bTop = panel.y + ph * .07, bBase = panel.y + ph * .47, fTop = panel.y + ph * .50, fBase = panel.y + ph * .885;
    const regB = (f, wb) => ({x: cx(f) - wb * u / 2, y: bTop, w: wb * u, h: bBase - bTop, cx: cx(f), cy: (bTop + bBase) / 2, by: bBase, lab: bBase + 11 * u});
    const reg = (f, wb) => ({x: cx(f) - wb * u / 2, y: fTop, w: wb * u, h: fBase - fTop, cx: cx(f), cy: (fTop + fBase) / 2, by: fBase, lab: fBase + 11 * u});
    const rowY = fTop, rowH = fBase - fTop;
    LAY.panel = panel; LAY.u = u; LAY.rowY = rowY; LAY.rowH = rowH;
    LAY.trash = regB(.045, 62);
    LAY.jars = [.32, .395, .47, .545].map(f => regB(f, 78));   // 操作垫（前排 .215）后面空着，杯子放上去不挡后排的名字
    LAY.syrup = regB(.615, 62); LAY.ice = regB(.69, 96);
    LAY.bar = {x: cx(.765), y: bTop + (bBase - bTop) * .34, w: pw * .215, h: Math.max(22, ph * .1), cx: cx(.8725), cy: bTop + (bBase - bTop) * .34 + Math.max(22, ph * .1) / 2};
    LAY.cupSlots = [reg(.04, 58), reg(.10, 62)];
    LAY.mat = reg(.215, 140); LAY.mat.cy = fBase - 72 * u;   // 杯子立在操作垫上（updateCup 把杯子中心挪到 mat.cy）
    LAY.toppings = [.335, .41, .485, .56].map(f => reg(f, 76));
    LAY.shaker = reg(.65, 84); LAY.sealer = reg(.75, 96);
    LAY.serve = {x: cx(.825), y: fTop, w: pw * .13, h: rowH, cx: cx(.89),   /* 右下角留给 kitchen_fx 的声音按钮 */ cy: (fTop + fBase) / 2, by: fBase, lab: fBase + 11 * u};
    LAY.baseY = fBase; LAY.labelY = fBase + 11 * u;   // 旧画法兜底用
  }
  // ---- 画图小工具 ----
  const rr = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  function txt(s, x, y, size, color, align = 'center', weight = 700) { ctx.font = weight + ' ' + size + 'px ' + FONT; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); }
  const hit = (r, x, y, pad = 0) => x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
  const inRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  const ptrOf = e => { const r = cv.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
  const note = (msg, bad) => { S.note = msg; S.noteT = 2; S.noteBad = !!bad; };
  const cupDim = () => { const b = CUPS[S.cup ? S.cup.size : 0], u = LAY.u; return {w: b.w * u, h: b.h * u}; };
  // ---- 一个班 ----
  function tutSeen() { try { return localStorage.getItem('xm.job.milktea.tut') === '1'; } catch (e) { return false; } }
  function startShift() {
    S.t = 0; S.ended = false; S.quit = false; S.served = 0; S.satisfied = 0; S.tips = 0; S.tipR = 0;
    S.orders = []; S.cup = null; S.sel = null; S.oid = 0; S.nextAt = 1.2; S.tr = []; S.fx = []; S.sh = {pos: 0, vel: 0, good: 0, target: 0};
    S.pourJar = -1; S.drag = null; S.shakeHold = false; S.spillCD = 0; S.noteT = 0; S.pumpT = 0; S.sealT = 0;
    S.sh = {pos: 0, vel: 0, good: 0, target: 0}; S.tutOn = !tutSeen();
    S.iceOut = false; S.iceRestock = 0; S.accidentAt = rnd(42, 78); S.accidentDone = false;   // 每班最多一次小意外
    S.autoShake = false; S.smearAng = null; S.sealDur = .5;
    S.favorite = (opts.training ? 'student' : fx.regular());                                     // 老顾客：每班都可能来的同一位
    fx.reset(); fx.planSpecials();                                 // 高峰期 / 特殊订单按这一班重新排
    q('.end').hidden = true; last = performance.now() / 1000;
    call(toast, '上班打卡', '一个班 ' + SHIFT + ' 秒，做好一杯拖到「出杯口」');
  }
  // ---- 订单 ----
  function spawnOrder() {
    let n = clamp(cfg.tmin + (Math.random() < (level >= 3 ? .6 : .45) ? 1 : 0), cfg.tmin, cfg.tmax);
    const pool = [0, 1, 2, 3].sort(() => Math.random() - .5).slice(0, n).sort((a, b) => a - b);
    const o = {id: ++S.oid, tea: (Math.random() * 4) | 0, cup: Math.random() < .5 ? 0 : 1,
      sugar: (Math.random() * 3) | 0, ice: (Math.random() * 3) | 0, top: pool, born: S.t, appear: 0,
      cid: fx.pickCustomer(), special: fx.specialFor(S.oid), limit: PATIENCE};
    if (o.special === 'regular') {                                 // 老顾客：固定的最爱 = 珍珠奶茶 · 大杯 · 半糖 · 少冰 · 加珍珠
      o.cid = S.favorite; o.tea = 0; o.cup = 1; o.sugar = 1; o.ice = 1; o.top = [0];
    }
    if (o.special === 'delivery') o.limit = 60;                    // 外卖单：45 秒内出餐 +¥5，超时小费减半
    if (o.special === 'big') { o.bigLeft = 3; o.limit = 70; }      // 大单：一张单 3 杯，做完一起出，奖励 ×1.5
    // 第三阶段新品：各自的做法不一样（西瓜冰要少茶多冰、热红豆不加冰、芋泥/黑糖要先抹开杯壁）
    o.line = TEA[o.tea].line || TEA_LINE;
    // 新品从哪个茶桶打底：芋泥波波 / 热红豆 / 黑糖鲜奶用奶茶底，西瓜冰用果茶底
    o.jar = o.tea >= 4 ? (o.tea === 5 ? 1 : 0) : o.tea;
    if (o.tea === 4) o.top = [0];
    if (o.tea === 5) { o.sugar = 0; o.ice = 2; }              // 西瓜冰：无糖、正常冰、茶只倒一半（line 更矮）
    if (o.tea === 6) { o.ice = 0; o.sugar = 2; }
    if (o.tea === 7 && !o.top.includes(0)) o.top = [0].concat(o.top).sort();
    S.orders.push(o); S.nextAt = S.t + cfg.gap * (fx.rush ? .5 : 1) * rnd(.88, 1.12);   // 高峰期来客间隔减半
    call(onCustomer, {type: 'arrive', id: o.id, happy: true});
    call(toast, o.special ? '特殊订单' : '新客点单', '第 ' + o.id + ' 位：' + teaFull(o) +
      (o.special === 'delivery' ? '（外卖，45 秒内要出）' : o.special === 'regular' ? '（老顾客又来了）' : o.special === 'big' ? '（大单 3 杯，一起出）' : ''));
  }
  function loseOrder(o) {
    if (o.goneT != null) return;
    S.orders = S.orders.filter(x => x !== o); if (S.sel === o.id) S.sel = null;
    if (S.cup && S.cup.orderId === o.id) { S.cup = null; S.drag = null; S.shakeHold = false; S.pourJar = -1; }
    note('客人生气走了：等太久啦', true);
    fx.combo.miss();
    call(onCustomer, {type: 'leave', id: o.id, happy: false});
    call(toast, '客人走了', '第 ' + o.id + ' 位等太久，这单不算');
  }
  // ---- 取杯、加料 ----
  function pickTicket(id) {
    if (S.cup && S.cup.orderId !== id) return note('先把手上这杯做完，或拖到垃圾桶倒掉', true);
    S.sel = id;
  }
  function takeCup(i) {
    if (S.cup) return note('已经有一杯了，先递出去或倒掉', true);
    if (!S.sel) return note('先点左上角的小票选一单', true);
    S.cup = {orderId: S.sel, size: i, fill: 0, tea: -1, mixed: false, sugar: 0, ice: 0, top: [],
      shake: 0, sealed: false, inShaker: false, px: LAY.mat.cx, py: LAY.mat.cy, spill: 0, smear: 0};
    S.sh = {pos: 0, vel: 0, good: 0, target: 0};
    note('拿了' + CUPS[i].name + '，先去倒茶底');
  }
  function addSugar() {
    const c = S.cup; if (!c) return note('先点小票、再点杯子架取杯', true);
    if (c.sealed || c.inShaker) return note('这杯不能再加了', true);
    c.sugar = Math.min(3, c.sugar + 1); S.pumpT = .22; fx.sfx('plop', .3);
    const o = orderOf(c.orderId); if (o && c.sugar > o.sugar) note('糖加多了！', true);
  }
  function addIce() {
    const c = S.cup; if (!c) return note('先点小票、再点杯子架取杯', true);
    if (c.sealed || c.inShaker) return note('这杯不能再加了', true);
    if (S.iceOut) return note(S.iceRestock > 0 ? '冰块补货中（' + Math.ceil(S.iceRestock) + ' 秒）' : '冰块用完了，点一下冰桶补货', true);
    c.ice = Math.min(3, c.ice + 1); dropIn('cube'); fx.sfx('ice', .9);
    const o = orderOf(c.orderId); if (o && c.ice > o.ice) note('冰加多了！', true);
  }
  function addTopping(i) {
    const c = S.cup; if (!c) return note('先点小票、再点杯子架取杯', true);
    if (c.sealed || c.inShaker) return note('这杯不能再加了', true);
    if (c.top.length >= 4) return note('小料盒满了', true);
    c.top.push(i); dropIn('bead', TOPPINGS[i].color); fx.sfx('plop', .6);
    const o = orderOf(c.orderId); if (o && !o.top.includes(i)) note('加了单子上没有的小料', true);
  }
  function startPour(i) {
    const c = S.cup; if (!c) return note('先点小票、再点杯子架取杯', true);
    if (c.sealed || c.inShaker || S.drag) return note('这杯不能再倒茶了', true);
    if (c.tea >= 0 && c.tea !== i) c.mixed = true;
    c.tea = i; S.pourJar = i; fx.sfx('pour', .9); note('按住倒茶，到「茶」刻度线松手');
  }
  function toShaker() {
    const c = S.cup; if (!c) return note('先点小票、再点杯子架取杯', true);
    if (c.sealed) return note('已经封口了，直接拖到出杯口', true);
    if (hasUp('shaker')) {                                   // 电动摇杯机：自动摇好，但只能拿 80% 的摇匀分
      c.inShaker = true; S.autoShake = true; S.sh.pos = 0; S.sh.target = 0; S.sh.vel = 0;
      fx.sfx('shake', .9);
      note('电动摇杯机：自动摇 2 秒（匀度只算 80%）');
      return;
    }
    if (c.inShaker) { note('按住杯子左右甩'); return; }
    c.inShaker = true; S.sh.pos = 0; S.sh.target = 0; S.sh.vel = 0;
    note('按住杯子左右甩，指针在绿色区间里摇满 3 秒');
  }
  function sealCup() {
    const c = S.cup; if (!c) return note('先点小票、再点杯子架取杯', true);
    if (c.sealed) return note('已经封好了，把杯子拖到「出杯口」', true);
    c.sealed = true; c.inShaker = false; S.shakeHold = false; S.sealT = hasUp('sealer2') ? .2 : .5; S.sealDur = S.sealT; S.pourJar = -1; fx.sfx('pour', 0); fx.sfx('seal', .9);
    if (hasUp('sealer2')) fx.float('双杯封口机 · 封得快', c.px, c.py - cupDim().h * .55, '#ffe9a8', .9);
    addFx(c.px, c.py - 60, 'seal', 10); note('封口好了，把杯子拖到右边的出杯口');
  }
  function dump(msg) {
    if (!S.cup) return note('没有杯子可以倒', true);
    addFx(S.cup.px, S.cup.py, 'puff', 12);
    S.cup = null; S.drag = null; S.shakeHold = false; S.pourJar = -1;
    if (msg) note(msg); else note('倒掉了，重新做一杯');
  }
  // ---- 摇杯 ----
  function finishShake() {
    const c = S.cup; if (!c) return;
    c.shake = 1; c.inShaker = false; S.shakeHold = false;
    S.sh.pos = 0; S.sh.target = 0; S.sh.vel = 0;
    addFx(c.px, c.py - 40, 'spark', 16); fx.perfect(c.px, c.py - cupDim().h * .42); note('摇匀了，口感刚刚好！');
  }
  // ---- 出杯判分 ----
  function serve() {
    const c = S.cup, o = c && orderOf(c.orderId); if (!c) return;
    if (!o) return dump('这单的客人已经走了，倒掉');
    const waited = S.t - o.born, lineV = o.line || TEA_LINE, errs = [];
    if (c.size !== o.cup) errs.push('杯型不对');
    const needTea = o.jar != null ? o.jar : o.tea;
    if (c.mixed || c.tea !== needTea) errs.push('茶底不对');
    else if (Math.abs(c.fill - lineV) > .10) errs.push('茶量不准');
    if (c.sugar !== o.sugar) errs.push('糖度不对');
    if (c.ice !== o.ice) errs.push('冰量不对');
    if (c.top.length !== o.top.length || c.top.slice().sort().join() !== o.top.slice().sort().join()) errs.push('小料不对');
    if (c.shake < .6) errs.push('摇得不够');
    if (TEA[o.tea].smear && c.smear < .75) errs.push(TEA[o.tea].smear + '没抹匀');   // 第三阶段新品：芋泥 / 黑糖要抹开
    if (TEA[o.tea].hot && c.ice > 0) errs.push('热饮不能加冰');
    const ok = !errs.length;
    // 特殊订单的奖励 / 惩罚：老顾客 ×2、大单 ×1.5、外卖准时 +¥5、超时小费减半
    let mul = 1, bonus = 0, specNote = '';
    if (o.special === 'regular') { mul *= 2; specNote = '（老顾客 ×2）'; }
    if (o.special === 'big') { mul *= 1.5; specNote = '（大单 ×1.5）'; }
    if (o.special === 'delivery') { if (waited <= 45) { bonus = 5; specNote = '（外卖准时 +¥5）'; } else { mul *= .5; specNote = '（外卖超时，小费减半）'; } }
    const tipRaw = ok ? 1 + (c.shake >= .92 ? 1 : 0) + (waited <= 14 ? 1 : 0) : 0, tip = ok ? fx.tip(tipRaw * mul) + bonus : 0;
    S.served++; if (ok) S.satisfied++;
    if (opts.training) return;
    const tips0 = S.tips; S.tipR = (S.tipR || 0) + tip; S.tips = Math.round(S.tipR * TIPK); const tipShown = S.tips - tips0;
    o.happyT = .6;                                               // 客人换成笑脸、蹦一下再飘走
    const bigLast = !o.big || (o.bigLeft || 1) <= 1;
    if (o.big) o.bigLeft = Math.max(0, (o.bigLeft || 1) - 1);
    if (bigLast) { o.goneT = .6; if (S.sel === o.id) S.sel = null; }
    S.cup = null; S.drag = null; S.shakeHold = false; S.pourJar = -1;
    addFx(LAY.serve.cx, LAY.serve.cy, ok ? 'spark' : 'puff', ok ? 18 : 10);
    fx.combo.hit(ok);
    if (ok) {
      fx.sfx('bell', .85); fx.sfx('happy', 1);
      const hd = LAY.hud || {x: L.w - 60, y: 40, w: 1, h: 1};
      fx.coins(LAY.serve.cx, LAY.serve.cy, hd.x + hd.w * .5, hd.y + hd.h * .5, Math.max(1, Math.min(6, tipShown || 1)));
      if (tipShown) fx.float('+¥' + tipShown, LAY.serve.cx, LAY.serve.cy - 34, '#ffd75e');
    } else fx.sfx('meh', 1);
    // 成品展示：屏幕中间放大半秒（成品插画 + 星星 + 客人评语）再飞向出杯口
    const doneName = ['done_milk', 'done_fruit', 'done_mango', 'done_oolong', 'new_taro', 'new_watermelon', 'new_redbean', 'new_brownsugar'][o.tea];
    const doneArt = fx.art('milktea', doneName);
    const words = ok ? ['好喝！', '就是这一杯', '谢谢老板！', '下次还来'] : [errs[0], '不太对诶'];
    fx.showcase({stars: ok ? (tipRaw >= 3 ? 3 : 2) : 1, comment: words[(Math.random() * words.length) | 0], toX: LAY.serve.cx, toY: LAY.serve.cy,
      draw: (c2, x2, y2, s2) => { if (doneArt) c2.drawImage(doneArt, x2 - s2 / 2, y2 - s2 / 2, s2, s2); else doneCup(c2, x2, y2, s2, o.tea); }});
    note(ok ? '客人满意！小费 +¥' + tip + specNote : '客人不满意：' + errs[0], !ok);
    if (!bigLast) note('大单还差 ' + o.bigLeft + ' 杯，接着做');
    call(onCustomer, {type: 'served', id: o.id, happy: ok});
    call(toast, ok ? '客人满意' : '客人不满意', '第 ' + o.id + ' 位：' + (ok ? (tipShown ? '小费 +¥' + tipShown + specNote : '谢谢') : errs[0]));
    if (!opts.training && S.tutOn) { S.tutOn = false; try { localStorage.setItem('xm.job.milktea.tut', '1'); } catch (e) { /* 存不了就下次再教 */ } }
  }
  // ---- 结算 ----
  function finishShift(quit) {
    if (S.ended) return;
    S.ended = true; S.quit = quit; S.pourJar = -1; S.shakeHold = false; S.drag = null;
    fx.sfx('pour', 0); fx.sfx('sizzle', 0);
    const base = quit ? 0 : BASE_, comm = S.served * 3, pay = base + comm;
    const rate = S.served ? S.satisfied / S.served : 0;
    const stars = rate >= .85 ? 3 : rate >= .6 ? 2 : 1;
    const res = {pay: pay, tips: S.tips, stars: stars, served: S.served, quit: quit};
    q('.stars').innerHTML = [0, 1, 2].map(i => '<i class="' + (i < stars ? 'on' : '') + '">' + (i < stars ? '★' : '☆') + '</i>').join('');
    q('.title').textContent = quit ? '提前下班' : '下班了';
    q('.sub').textContent = '做了 ' + res.served + ' 杯 · 满意 ' + S.satisfied + ' 杯 · 满意率 ' + Math.round(rate * 100) + '%';
    q('.r1').textContent = '¥' + base + (quit ? '（没上满班）' : '');
    q('.r2').textContent = '¥' + comm; q('.r3').textContent = '¥' + res.tips;
    q('.rt').textContent = '¥' + (res.pay + res.tips);
    q('.end').hidden = false;
    call(onEnd, res);
  }
  // ---- 特效 ----
  function addFx(x, y, type, n) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), sp = type === 'spark' ? rnd(40, 170) : rnd(20, 90);
      S.fx.push({x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (type === 'spark' ? 60 : 20),
        g: type === 'puff' ? 120 : 40, life: rnd(.35, .8), max: .8, type: type,
        color: type === 'spark' ? (Math.random() < .5 ? '#ffd45e' : '#ffb02c') : (type === 'seal' ? 'rgba(255,220,120,.95)' : 'rgba(230,205,165,.9)'),
        size: rnd(2, 4.5)});
    }
  }
  const addSplash = () => addFx(S.cup ? S.cup.px : LAY.mat.cx, S.cup ? S.cup.py - 40 : LAY.mat.cy, 'puff', 6);
  // 插画版小动画：冰块 / 小料从杯口上方掉进杯里；摇杯时雪克杯口甩出几颗水珠
  function dropIn(type, color) {
    const c = S.cup; if (!c || !artReady()) return; const d = cupDim(), u = LAY.u;
    for (let i = 0; i < (type === 'cube' ? 1 : 3); i++) S.fx.push({x: c.px + rnd(-d.w * .18, d.w * .18), y: c.py - d.h * .75, vx: rnd(-10, 10), vy: rnd(20, 60), g: 900,
      life: .32, max: .32, type, color: color || '#fff', size: (type === 'cube' ? 7 : 3.4) * u, rot: rnd(0, 3)});
  }
  function spray(x, y, color) {
    for (let i = 0; i < 2; i++) S.fx.push({x, y, vx: rnd(-140, 140), vy: rnd(-160, -60), g: 520, life: .55, max: .55, type: 'drop', color, size: rnd(1.6, 3) * LAY.u});
  }
  // ---- 更新 ----
  function updateCup(dt) {
    const c = S.cup; if (!c) return;
    let tx, ty;
    if (S.drag) { tx = S.drag.x - S.drag.dx; ty = S.drag.y - S.drag.dy; }
    else if (c.inShaker) { tx = LAY.shaker.cx; ty = LAY.shaker.y + LAY.rowH * .53; }
    else { tx = LAY.mat.cx; ty = LAY.mat.cy; }
    const k = Math.min(1, dt * 16); c.px += (tx - c.px) * k; c.py += (ty - c.py) * k;
  }
  function update(dt) {
    S.dt = dt;
    fx.update(dt);
    if (!S.ended) fx.countdown(SHIFT - S.t);
    if (!S.ended) {
      if(!opts.training) S.t += dt; S.spillCD = Math.max(0, S.spillCD - dt);
      if (S.t >= SHIFT) { S.t = SHIFT; finishShift(false); }
      if (!S.ended) {
        if(!opts.training) fx.clock(S.t);                                               // 高峰期（第 60~90 秒）：横幅、节拍、小费翻倍
        if (!S.accidentDone && S.t >= S.accidentAt) {                // 小意外：冰块用完了
          S.accidentDone = true; S.iceOut = true; fx.sfx('meh', .8);
          note('冰块用完了！点一下冰桶补货，等 3 秒', true); call(toast, '小意外', '冰块用完了，点冰桶补货');
        }
        if (S.iceOut && S.iceRestock > 0) {
          S.iceRestock = Math.max(0, S.iceRestock - dt);
          if (S.iceRestock <= 0) { S.iceOut = false; fx.sfx('ice', .8); note('冰块补好了'); }
        }
        if (S.orders.length < cfg.max && S.t >= S.nextAt) spawnOrder();
        for (let i = S.orders.length - 1; i >= 0; i--) { const o = S.orders[i]; if (o.goneT == null && S.t - o.born >= (o.limit || PATIENCE)) loseOrder(o); }
        for (const o of S.orders) {                                  // 出餐后客人笑一下、蹦一下（0.6 秒后飘走）
          if (o.happyT > 0) o.happyT = Math.max(0, o.happyT - dt);
          if (o.goneT != null) o.goneT -= dt;
        }
        S.orders = S.orders.filter(o => o.goneT == null || o.goneT > 0);
        const c = S.cup;
        if (c && S.pourJar >= 0 && !c.sealed && !c.inShaker) {
          c.fill = Math.min(1, c.fill + dt * POUR_SPEED);
          if (c.fill >= 1) { S.pourJar = -1; fx.sfx('pour', 0); note('溢出来了，茶量肯定不准了', true); }
        }
        if (c && c.inShaker) {
          if (S.autoShake) {                                   // 电动摇杯机：自动摇，匀度封顶 80%（拿不到摇匀满分）
            c.shake = Math.min(.8, c.shake + dt / 2.2);
            if (c.shake >= .8) {
              S.autoShake = false; c.inShaker = false;
              fx.perfect(c.px, c.py - cupDim().h * .42, '自动摇好了');
              note('电动摇杯机：摇好了，匀度 80%');
            }
          } else {
            if (S.shakeHold) {
              S.sh.target = clamp((S.shakeX - S.shakeOrigin) / (L.w * .15), -1, 1);
              if (Math.abs(S.shakeX - S.shakeOrigin) > L.w * .20 && S.spillCD <= 0) {
                S.spillCD = .55; c.spill++; c.fill = Math.max(0, c.fill - .012);
                S.sh.good = Math.max(0, S.sh.good - .12); addSplash(); note('甩太猛，洒了一点！', true);
              }
            } else S.sh.target = 0;
            const prev = S.sh.pos;
            S.sh.pos += (S.sh.target - S.sh.pos) * Math.min(1, dt * 22);
            S.sh.vel = (S.sh.pos - prev) / Math.max(dt, .001);
            if (S.shakeHold && Math.abs(S.sh.pos) <= GREEN && Math.abs(S.sh.vel) > .3) S.sh.good += dt;
            c.shake = clamp(S.sh.good / GOOD_NEED, 0, 1);
            if (S.shakeHold && Math.abs(S.sh.vel) > 1.2 && Math.random() < dt * 7 && artReady()) spray(LAY.shaker.cx + S.sh.pos * 14 * LAY.u, LAY.baseY - 96 * LAY.u, c.tea >= 0 ? TEA[c.tea].light : '#f0dcbb');
            if (c.shake >= 1) finishShake();
          }
        }
      }
    }
    S.pumpT = Math.max(0, S.pumpT - dt); S.sealT = Math.max(0, S.sealT - dt); if (S.noteT > 0) S.noteT = Math.max(0, S.noteT - dt);
    for (let i = S.fx.length - 1; i >= 0; i--) {
      const f = S.fx[i]; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += f.g * dt; f.life -= dt; if (f.life <= 0) S.fx.splice(i, 1);
    }
    updateCup(dt);
  }
  // ---- 画：背景（只有独立模式才画，场景模式全透明） ----
  function drawBackdrop() {
    const w = L.w, h = L.h;
    const g = ctx.createRadialGradient(w * .5, h * .3, 0, w * .5, h * .3, Math.max(w, h) * .78);
    g.addColorStop(0, '#3e2c20'); g.addColorStop(.55, '#221610'); g.addColorStop(1, '#0b0705');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    if(!classicKitchen){
      // 独立模式没有三维街景，利用已解锁的成品插画搭一个同色系暖灯茶架。
      const bottom=LAY.panel.y*.8, rows=Math.min(TEA_POOL.length,Math.max(2,Math.floor(w/(bottom*.47))));
      const unit=Math.min(bottom*.39,w/(rows+1.5)),shade=ctx.createLinearGradient(0,0,0,bottom);
      shade.addColorStop(0,'#162d2c');shade.addColorStop(.65,'#386459');shade.addColorStop(1,'#659281');
      ctx.save();ctx.fillStyle=shade;ctx.fillRect(0,0,w,bottom);
      for(let x=0;x<w;x+=Math.max(14,unit*.193)){
        ctx.fillStyle='#051b2029';ctx.fillRect(x,0,2,bottom);ctx.fillStyle='#fec97716';ctx.fillRect(x+2,0,1,bottom);
      }
      const y=bottom*.91;
      ctx.fillStyle='#643a26';ctx.fillRect(0,y,w,bottom*.09);ctx.fillStyle='#d49255';ctx.fillRect(0,y,w,bottom*.05);
      ctx.shadowColor='#ffd888';ctx.shadowBlur=14;ctx.fillStyle='#ffe9aa';ctx.fillRect(0,y,w,3);
      txt('鹭 岛 茶 语',w*.5,bottom*.276,Math.max(18,unit*.22),'#fff3c3','center',900);
      ctx.shadowBlur=0;
      const names=['done_milk','done_fruit','done_mango','done_oolong','new_taro','new_watermelon','new_redbean','new_brownsugar'];
      for(let i=0;i<rows;i++){
        const idx=TEA_POOL[i===rows-1?TEA_POOL.length-1:i],pic=fx.art('milktea',names[idx]),x=w*.5+(i-(rows-1)/2)*unit*1.12;
        const halo=ctx.createRadialGradient(x,bottom*.58,0,x,bottom*.59,unit*.75);
        halo.addColorStop(0,'#fff4bf70');halo.addColorStop(1,'#ffdf9300');ctx.fillStyle=halo;ctx.fillRect(x-unit,0,unit*2,y);
        if(pic){ctx.shadowColor='#2a130e90';ctx.shadowBlur=8;ctx.drawImage(pic,x-unit*.54,y-unit*1.24,unit*1.08,unit*1.08);ctx.shadowBlur=0}
        txt(TEA[idx].name,x,y-unit*.086,Math.max(10,unit*.108),'#fff7df','center',800);
      }
      ctx.restore();return;
    }
    ctx.save(); ctx.globalAlpha = .14;
    const cols = ['#f6c46a', '#f09a5a', '#e8e0d0', '#c98a4a'];
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = cols[i % 4]; ctx.beginPath();
      ctx.arc(w * (.1 + i * .093), h * (.10 + (i % 3) * .105), Math.max(18, h * .034), 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  // ---- 画：操作台 ----
  function drawPanel() {
    const p = LAY.panel, rad = Math.min(p.h * .09, 30);
    if (artReady()) {                                           // 原木台面底图：按面板比例裁（偏下，多留台面少留墙砖）
      const im = ART.bg_counter, ar = p.w / p.h, sw = Math.min(im.width, im.height * ar), sh = sw / ar, sx = (im.width - sw) / 2, sy = (im.height - sh) * .7;
      ctx.save(); ctx.shadowColor = 'rgba(60,30,8,.32)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 9; ctx.fillStyle = '#e8c99a'; rr(p.x, p.y, p.w, p.h, rad); ctx.fill(); ctx.restore();
      ctx.save(); rr(p.x, p.y, p.w, p.h, rad); ctx.clip(); ctx.drawImage(im, sx, sy, sw, sh, p.x, p.y, p.w, p.h); ctx.restore();
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; rr(p.x + 1, p.y + 1, p.w - 2, p.h - 2, rad); ctx.stroke(); ctx.restore();
      return;
    }
    ctx.save(); ctx.shadowColor = 'rgba(60,30,8,.32)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 9;
    const g = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
    g.addColorStop(0, 'rgba(255,251,243,.95)'); g.addColorStop(.55, 'rgba(253,243,227,.93)'); g.addColorStop(1, 'rgba(246,229,203,.94)');
    ctx.fillStyle = g; rr(p.x, p.y, p.w, p.h, rad); ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = 2; rr(p.x + 1, p.y + 1, p.w - 2, p.h - 2, rad); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.globalAlpha = .2; ctx.strokeStyle = '#d9b98f'; ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) { const y = p.y + p.h * (.30 + i * .17); ctx.beginPath(); ctx.moveTo(p.x + p.w * .01, y); ctx.lineTo(p.x + p.w * .99, y); ctx.stroke(); }
    ctx.restore();
  }
  function emptyCup(cx, by, w, h) {
    ctx.save(); ctx.beginPath();
    ctx.moveTo(cx - w / 2, by - h); ctx.lineTo(cx - w * .4, by - 5);
    ctx.quadraticCurveTo(cx - w * .38, by, cx - w * .28, by); ctx.lineTo(cx + w * .28, by);
    ctx.quadraticCurveTo(cx + w * .38, by, cx + w * .4, by - 5); ctx.lineTo(cx + w / 2, by - h); ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(240,165,42,.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - w * .44, by - h * .34); ctx.lineTo(cx + w * .44, by - h * .34); ctx.stroke(); ctx.restore();
  }
  // 按宽 / 高上限等比画一张插画，底边中点对准 (cx, by)；返回画出来的框
  function pic(im, cx, by, mw, mh, alpha = 1) {
    const k = Math.min(mw / im.width, mh / im.height), w = im.width * k, h = im.height * k;
    if (alpha < 1) {ctx.save(); ctx.globalAlpha *= alpha;} ctx.drawImage(im, cx - w / 2, by - h, w, h); if (alpha < 1) ctx.restore();
    return {x: cx - w / 2, y: by - h, w, h};
  }
  function drawStationsArt() {
    const u = LAY.u, ls = Math.max(10.5, 12 * u), lab = (t, r, sz) => {const x = r.cx != null ? r.cx : r, y = r.lab != null ? r.lab : LAY.labelY; ctx.save(); ctx.font = '800 ' + (sz || ls) + 'px ' + FONT; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,248,236,.85)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText(t, x, y); ctx.restore(); txt(t, x, y, sz || ls, INK, 'center', 800);};   // 名字描一圈浅边，原木台面上看得清
    const s0 = LAY.cupSlots[0], s1 = LAY.cupSlots[1];
    pic(ART.cup_m, s0.cx, s0.by, 54 * u, 76 * u); pic(ART.cup_l, s1.cx, s1.by, 58 * u, 92 * u); lab('中杯', s0); lab('大杯', s1);
    LAY.tap = [];
    LAY.jars.forEach((r, i) => {                                // 茶桶：倒茶时出水龙头那里出一道液柱（不再整桶倾斜）
      if (S.pourJar === i) {ctx.save(); ctx.shadowColor = 'rgba(255,190,80,.85)'; ctx.shadowBlur = 16 * u;}
      const b = pic(ART[TEAK[i]], r.cx, r.by, r.w * 1.1, r.h * .86);
      if (S.pourJar === i) ctx.restore();
      LAY.tap[i] = {x: b.x + b.w * .5, y: b.y + b.h * .86};
      lab(TEA[i].name, r, TEA[i].name.length > 3 ? ls * .88 : ls);
    });
    const sy = LAY.syrup, pump = S.pumpT > 0 ? Math.sin(Math.PI * S.pumpT / .22) : 0;   // 糖浆：按一下泵头，瓶子往下一压
    ctx.save(); ctx.translate(sy.cx, sy.by); ctx.scale(1 + pump * .03, 1 - pump * .07); pic(ART.syrup, 0, 0, sy.w * .9, sy.h * .88); ctx.restore(); lab('糖浆', sy);
    const ic = LAY.ice; pic(ART.ice, ic.cx, ic.by, ic.w * 1.1, ic.h * .8); lab('冰桶', ic);
    const m = LAY.mat;
    ctx.save(); ctx.fillStyle = 'rgba(255,246,228,.55)'; ctx.beginPath(); ctx.ellipse(m.cx, m.by - 4 * u, m.w * .40, m.h * .1, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(160,120,70,.6)'; ctx.lineWidth = 1.5; ctx.setLineDash([4 * u, 4 * u]); ctx.stroke(); ctx.restore();
    LAY.toppings.forEach((r, i) => {pic(ART[TOPK[i]], r.cx, r.by, r.w * 1.1, r.h * .66); lab(TOPPINGS[i].name, r);});
    const sk = LAY.shaker, shaking = S.cup && S.cup.inShaker;
    const shaker2 = hasUp('shaker') ? fx.art('upgrade', 'up_shaker') : null;   // 第三阶段升级：电动摇杯机
    if (shaking) {                                              // 杯子倒进雪克杯：左右跟着手甩、上下颠，甩得起劲时杯口溅水珠
      const act = (S.shakeHold || S.autoShake) ? 1 : .15, toss = Math.abs(Math.sin(S.t * (S.autoShake ? 22 : 15))) * 14 * u * act;
      ctx.save(); ctx.translate(sk.cx + S.sh.pos * 14 * u, sk.by - toss); ctx.rotate(S.sh.pos * .35);
      pic(shaker2 || ART.shaker, 0, 0, sk.w * (shaker2 ? 1.35 : 1.1), sk.h * .95); ctx.restore();
    } else pic(shaker2 || ART.shaker, sk.cx, sk.by, sk.w * (shaker2 ? 1.1 : .9), sk.h * (shaker2 ? .8 : .78));
    lab(hasUp('shaker') ? '电动摇杯机' : '雪克杯', sk);
    if (S.cup && !S.cup.inShaker && !S.cup.sealed && !S.drag) {
      ctx.save(); ctx.strokeStyle = 'rgba(240,165,42,' + (.4 + .3 * Math.sin(S.t * 4)) + ')'; ctx.lineWidth = 2.5;
      rr(sk.cx - sk.w * .44, LAY.rowY + 4, sk.w * .88, LAY.rowH * .82, 14 * u); ctx.stroke(); ctx.restore();
    }
    const se = LAY.sealer, press = S.sealT > 0 ? Math.sin(Math.PI * (1 - S.sealT / (S.sealDur || .5))) : 0;   // 封口机：压头整段压下来再抬起
    const sealer2 = hasUp('sealer2') ? fx.art('upgrade', 'up_sealer2') : null;
    if (sealer2) {                                              // 第三阶段升级：双杯封口机（更宽的两个压头）
      pic(sealer2, se.cx, se.by, se.w * 1.5, se.h * .82);
      if (press > .2) {ctx.fillStyle = `rgba(255,224,130,${press * .55})`; ctx.beginPath(); ctx.ellipse(se.cx, se.by - se.h * .3, se.w * .55, se.h * .06, 0, 0, TAU); ctx.fill();}
      lab('双杯封口机', se);
    } else {
    {const im = ART.sealer, k = Math.min(se.w * .95 / im.width, se.h * .82 / im.height), w = im.width * k, h = im.height * k, x = se.cx - w / 2, y = se.by - h, cut = .52;
      ctx.drawImage(im, 0, im.height * cut, im.width, im.height * (1 - cut), x, y + h * cut, w, h * (1 - cut));
      ctx.drawImage(im, 0, 0, im.width, im.height * cut, x, y + press * h * .12, w, h * cut);
      if (press > .2) {ctx.fillStyle = `rgba(255,224,130,${press * .55})`; ctx.beginPath(); ctx.ellipse(se.cx, y + h * .62, w * .32, h * .06, 0, 0, TAU); ctx.fill();}}
    lab('封口机', se);
    }
    const sf = LAY.serve; pic(ART.pickup, sf.cx, sf.by, sf.w * .95, sf.h * .7); lab('出杯口', sf);
    if (S.cup && S.cup.sealed) {
      ctx.save(); ctx.strokeStyle = 'rgba(240,165,42,' + (.45 + .3 * Math.sin(S.t * 4)) + ')'; ctx.lineWidth = 3;
      rr(sf.x - 3, sf.y + sf.h * .12, sf.w * .9, sf.h * .74, 14 * u); ctx.stroke(); ctx.restore();
    }
    const tr = LAY.trash; pic(ART.trash, tr.cx, tr.by, tr.w * 1.05, tr.h * .62); lab('倒掉', tr);
  }
  function drawStations() {
    if (artReady()) return drawStationsArt();
    const u = LAY.u, baseY = LAY.baseY, lp = LAY.labelY, ls = Math.max(9.5, 10.5 * u);
    // 杯子架
    const s0 = LAY.cupSlots[0], s1 = LAY.cupSlots[1], sx1 = s0.cx - s0.w * .56, sx2 = s1.cx + s1.w * .56;
    ctx.save(); ctx.fillStyle = '#e2c69e'; rr(sx1, baseY - 9 * u, sx2 - sx1, 9 * u, 4 * u); ctx.fill(); ctx.strokeStyle = 'rgba(160,120,80,.5)'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
    emptyCup(s0.cx, baseY - 9 * u, 42 * u, 54 * u); emptyCup(s1.cx, baseY - 9 * u, 50 * u, 62 * u);
    txt('中杯', s0.cx, lp, ls, INK2); txt('大杯', s1.cx, lp, ls, INK2);
    // 四个茶底桶
    LAY.jars.forEach((r, i) => {
      const w = r.w * .72, h = r.h * .42, x = r.cx, by = baseY;
      ctx.save(); if (S.pourJar === i) { ctx.translate(x, by); ctx.rotate(-.2); ctx.translate(-x, -by); }
      ctx.fillStyle = 'rgba(255,255,255,.55)'; rr(x - w / 2, by - h, w, h, w * .18); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.save(); rr(x - w / 2 + 2, by - h + 2, w - 4, h - 4, w * .16); ctx.clip();
      const g = ctx.createLinearGradient(0, by - h * .74, 0, by); g.addColorStop(0, TEA[i].light); g.addColorStop(1, TEA[i].deep);
      ctx.fillStyle = g; ctx.fillRect(x - w / 2, by - h * .74, w, h * .74);
      ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x - w / 2, by - h * .74, w, 2.5); ctx.restore();
      ctx.fillStyle = '#f6efe2'; rr(x - w * .42, by - h - 7 * u, w * .84, 8 * u, 4 * u); ctx.fill(); ctx.strokeStyle = 'rgba(180,150,110,.6)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.strokeStyle = '#c9b394'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, by - h - 8 * u, 4 * u, Math.PI, TAU); ctx.stroke();
      ctx.restore(); txt(TEA[i].name, r.cx, lp, TEA[i].name.length > 3 ? 9 * u : ls, INK2);
    });
    // 糖浆瓶
    const sy = LAY.syrup, sw = sy.w * .42, sh = sy.h * .34, sx = sy.cx, pump = S.pumpT > 0 ? S.pumpT / .22 : 0;
    ctx.save(); ctx.fillStyle = '#d98b2f'; rr(sx - sw / 2, baseY - sh, sw, sh, sw * .3); ctx.fill();
    ctx.strokeStyle = '#ad6a1a'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,250,235,.85)'; rr(sx - sw * .3, baseY - sh * .64, sw * .6, sh * .26, 3 * u); ctx.fill();
    ctx.fillStyle = '#c9cfd4'; rr(sx - sw * .17, baseY - sh - 9 * u, sw * .34, 10 * u, 2 * u); ctx.fill();
    ctx.fillStyle = '#9aa4ad'; rr(sx - sw * .32, baseY - sh - 16 * u + pump * 4 * u, sw * .64, 5 * u, 2.5 * u); ctx.fill();
    ctx.restore(); txt('糖浆', sy.cx, lp, ls, INK2);
    // 冰桶
    const ic = LAY.ice, iw = ic.w * .66, ih = ic.h * .24, ix = ic.cx;
    ctx.save(); ctx.fillStyle = '#eef3f6'; rr(ix - iw / 2, baseY - ih, iw, ih, iw * .14); ctx.fill(); ctx.strokeStyle = '#b3c3cc'; ctx.lineWidth = 1.4; ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = 'rgba(255,255,255,.96)'; rr(ix - iw * .3 + (i % 3) * iw * .27, baseY - ih * .78 + Math.floor(i / 3) * ih * .30, iw * .2, iw * .2, 2 * u); ctx.fill();
      ctx.strokeStyle = 'rgba(170,200,215,.7)'; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.strokeStyle = '#c3d2da'; ctx.lineWidth = 2.5 * u; ctx.beginPath(); ctx.arc(ix, baseY - ih * 1.02, iw * .34, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.fillStyle = '#cfdde4'; rr(ix - iw * .55, baseY - ih - 5 * u, iw * 1.1, 6 * u, 3 * u); ctx.fill();
    ctx.restore(); txt('冰桶', ic.cx, lp, ls, INK2);
    // 操作垫
    const m = LAY.mat;
    ctx.save(); ctx.fillStyle = 'rgba(240,220,186,.65)';
    ctx.beginPath(); ctx.ellipse(m.cx, baseY - 2 * u, m.w * .40, m.h * .075, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(200,165,120,.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([4 * u, 4 * u]); ctx.stroke(); ctx.restore();
    // 小料盒
    LAY.toppings.forEach((r, i) => {
      const t = TOPPINGS[i], w = r.w * .64, h = r.h * .21, x = r.cx, top = baseY - h;
      ctx.save(); ctx.fillStyle = '#f2e0c2'; rr(x - w / 2, top, w, h, 6 * u); ctx.fill(); ctx.strokeStyle = 'rgba(160,120,80,.45)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.save(); rr(x - w / 2 + 3 * u, top + 3 * u, w - 6 * u, h - 5 * u, 4 * u); ctx.clip();
      for (let k = 0; k < 9; k++) {
        const px = x - w * .3 + (k % 3) * w * .3, py = top + h * .42 + Math.floor(k / 3) * h * .3; ctx.fillStyle = t.color;
        if (t.kind === 0) { ctx.beginPath(); ctx.arc(px, py, Math.max(2.4, 3.4 * u), 0, TAU); ctx.fill(); }
        else { rr(px - 3 * u, py - 3 * u, 6 * u, 6 * u, 1.6 * u); ctx.fill(); }
      }
      ctx.restore();
      for (let k = 0; k < 3; k++) { ctx.fillStyle = t.color;
        if (t.kind === 0) { ctx.beginPath(); ctx.arc(x - w * .2 + k * w * .2, top - 1.5 * u, Math.max(2.4, 3.2 * u), 0, TAU); ctx.fill(); }
        else { rr(x - w * .2 + k * w * .2 - 3 * u, top - 4 * u, 6 * u, 6 * u, 1.6 * u); ctx.fill(); } }
      ctx.restore(); txt(t.name, r.cx, lp, ls, INK2);
    });
    // 雪克杯
    const sk = LAY.shaker, kx = sk.cx, kw = sk.w * .46, kh = sk.h * .34;
    const jig = (S.cup && S.cup.inShaker) ? Math.sin(S.t * 40) * Math.min(2.4 * u, Math.abs(S.sh.vel) * 1.2 * u) : 0;
    ctx.save(); ctx.translate(kx + jig, baseY);
    const kg = ctx.createLinearGradient(-kw / 2, 0, kw / 2, 0); kg.addColorStop(0, '#c8d2d8'); kg.addColorStop(.35, '#f4f8fa'); kg.addColorStop(.7, '#d6e0e5'); kg.addColorStop(1, '#aebbc2');
    ctx.fillStyle = kg; rr(-kw / 2, -kh, kw, kh, kw * .18); ctx.fill(); ctx.strokeStyle = 'rgba(140,160,172,.8)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#dfe6ea'; rr(-kw * .53, -kh - 6 * u, kw * 1.06, 7 * u, 3 * u); ctx.fill(); ctx.strokeStyle = 'rgba(140,160,172,.8)'; ctx.stroke(); ctx.restore();
    txt('雪克杯', sk.cx, lp, ls, INK2);
    if (S.cup && !S.cup.inShaker && !S.cup.sealed && !S.drag) {
      ctx.save(); ctx.strokeStyle = 'rgba(240,165,42,' + (.4 + .3 * Math.sin(S.t * 4)) + ')'; ctx.lineWidth = 2.5;
      rr(sk.cx - sk.w * .44, LAY.rowY + 4, sk.w * .88, LAY.rowH * .82, 14 * u); ctx.stroke(); ctx.restore();
    }
    // 封口机
    const se = LAY.sealer, ex = se.cx, ew = se.w * .64, eh = se.h * .3;
    ctx.save();
    ctx.fillStyle = '#e7ebee'; rr(ex - ew / 2, baseY - eh * .52, ew, eh * .52, 6 * u); ctx.fill(); ctx.strokeStyle = 'rgba(150,165,175,.75)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#f3f6f8'; rr(ex - ew / 2, baseY - eh, ew, eh * .42, 6 * u); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#b3bfc6'; ctx.lineWidth = 4 * u; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ex - ew * .28, baseY - eh - 2 * u); ctx.lineTo(ex - ew * .02, baseY - eh - 15 * u); ctx.stroke();
    if (S.sealT > 0) { ctx.fillStyle = 'rgba(255,220,110,' + (S.sealT / .5) * .8 + ')'; ctx.beginPath(); ctx.ellipse(ex, baseY - eh * .35, ew * .4, eh * .3, 0, 0, TAU); ctx.fill(); }
    ctx.restore(); txt('封口机', se.cx, lp, ls, INK2);
    // 出杯口
    const sf = LAY.serve;
    ctx.save(); const fg = ctx.createLinearGradient(0, sf.y, 0, sf.y + sf.h); fg.addColorStop(0, 'rgba(120,80,45,.16)'); fg.addColorStop(1, 'rgba(120,80,45,.40)');
    ctx.fillStyle = fg; rr(sf.x, sf.y + sf.h * .16, sf.w * .84, sf.h * .66, 12 * u); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(sf.x + sf.w * .16, sf.y + sf.h * .33, 5 * u, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(200,150,90,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sf.x + sf.w * .16, sf.y + sf.h * .30, 7 * u, Math.PI, TAU); ctx.stroke();
    ctx.restore(); txt('出杯口', sf.x + sf.w * .42, lp, ls + .5, INK2);
    if (S.cup && S.cup.sealed) {
      ctx.save(); ctx.strokeStyle = 'rgba(240,165,42,' + (.45 + .3 * Math.sin(S.t * 4)) + ')'; ctx.lineWidth = 3;
      rr(sf.x - 3, sf.y + sf.h * .12, sf.w * .9, sf.h * .74, 14 * u); ctx.stroke(); ctx.restore();
    }
    // 垃圾桶
    const tr = LAY.trash;
    ctx.save(); ctx.fillStyle = '#c9b9a6'; rr(tr.x, tr.y + tr.h * .3, tr.w, tr.h * .62, 5 * u); ctx.fill(); ctx.strokeStyle = 'rgba(140,115,88,.6)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = '#b7a693'; rr(tr.x - 2 * u, tr.y + tr.h * .2, tr.w + 4 * u, tr.h * .15, 4 * u); ctx.fill(); ctx.strokeStyle = 'rgba(140,115,88,.5)'; ctx.stroke(); ctx.restore();
    txt('倒掉', tr.x + tr.w + 8 * u, tr.y + tr.h * .6, Math.max(9, 10 * u), INK2, 'left', 700);
  }
  // ---- 画：杯子 ----
  // 插画版杯子：先画杯里的东西（沉底的小料、茶、浮着的冰），再叠透明杯子插画，最后杯壁水珠、封膜、液柱
  function drawCupArt() {
    const c = S.cup; if (!c || c.inShaker) return;               // 倒进雪克杯时杯子在雪克杯里，不单独画
    const o0 = orderOf(c.orderId), smInfo = o0 ? TEA[o0.tea] : null;   // 这杯对应的单（新品要按它的颜色/抹料画）
    const u = LAY.u, d = cupDim(), im = c.size ? ART.cup_l : ART.cup_m;
    const H = d.h * 1.02, W = H * im.width / im.height, cx = c.px, cy = c.py - (S.drag ? 8 * u : 0), top = cy - H / 2, bot = cy + H / 2;
    const iT = top + H * .13, iB = top + H * .90, hT = W * .42, hB = W * .25;   // 杯里能装东西的梯形（按杯子插画量的：杯底厚底座不算）
    const body = () => {ctx.beginPath(); ctx.moveTo(cx - hT, iT); ctx.lineTo(cx - hB, iB); ctx.lineTo(cx + hB, iB); ctx.lineTo(cx + hT, iT); ctx.closePath();};
    const halfAt = y => hB + (hT - hB) * (iB - y) / (iB - iT);
    ctx.save(); ctx.globalAlpha = .18; ctx.fillStyle = '#4a2c12'; ctx.beginPath(); ctx.ellipse(cx, bot + 2 * u, W * .38, H * .04, 0, 0, TAU); ctx.fill(); ctx.restore();
    const lh = (iB - iT) * c.fill, ly = iB - lh, wob = S.pourJar >= 0 ? Math.sin(S.t * 18) * 1.6 * u : 0;
    ctx.drawImage(im, cx - W / 2, top, W, H);                    // 杯子插画（几乎不透明）先画在后面，杯里的东西画在它上面，最后再叠一层淡的杯子当反光
    ctx.save(); body(); ctx.clip();
    if (c.tea >= 0 && c.fill > 0) {
      const t = (o0 && o0.tea >= 4) ? TEA[o0.tea] : TEA[c.tea], g = ctx.createLinearGradient(0, ly, 0, iB); g.addColorStop(0, t.light); g.addColorStop(1, t.deep);
      ctx.fillStyle = g; ctx.fillRect(cx - W, ly, W * 2, iB - ly + 2);
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(cx, ly + wob * .3, halfAt(ly), Math.max(2, W * .05), 0, 0, TAU); ctx.fill();   // 液面
      if (!c.shake && c.sugar) {ctx.fillStyle = 'rgba(214,150,60,.28)'; ctx.fillRect(cx - W, iB - lh * .22, W * 2, lh * .22);}   // 没摇匀：糖浆沉在底下一层
    }
    c.top.forEach((ti, k) => {                                  // 小料沉底：珍珠、芋圆是球（带高光），椰果、布丁是小块
      const t = TOPPINGS[ti], r = Math.max(2.8, 4.2 * u);
      for (let j = 0; j < 3; j++) {
        const px = cx - hB * .7 + ((k * 3 + j) % 5) * hB * .35, py = iB - r * 1.1 - Math.floor((k * 3 + j) / 5) * r * 1.7;
        if (t.kind === 0) {const g = ctx.createRadialGradient(px - r * .35, py - r * .4, r * .1, px, py, r); g.addColorStop(0, ti === 0 ? '#8a7466' : '#d9c3ee'); g.addColorStop(1, t.color);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(px - r * .35, py - r * .38, r * .22, 0, TAU); ctx.fill();}
        else {ctx.fillStyle = t.color; rr(px - r, py - r, r * 2, r * 1.8, r * .45); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 1; ctx.stroke();}
      }
    });
    if (c.fill > .05) for (let i = 0; i < c.ice; i++) {        // 冰块浮在液面，轻轻上下晃
      const s = W * .2, px = cx - hT * .5 + i * hT * .5, py = ly + s * .2 + Math.sin(S.t * 2.2 + i * 1.7) * 1.4 * u;
      ctx.save(); ctx.translate(px, py); ctx.rotate(.25 * (i - 1)); ctx.fillStyle = 'rgba(245,252,255,.78)'; rr(-s / 2, -s / 2, s, s * .85, s * .2); ctx.fill();
      ctx.strokeStyle = 'rgba(170,210,228,.9)'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(-s * .3, -s * .3, s * .22, s * .12); ctx.restore();
    }
    ctx.restore();
    ctx.save(); ctx.globalAlpha = .32; ctx.drawImage(im, cx - W / 2, top, W, H); ctx.restore();   // 杯壁反光
    if (c.ice > 0 && c.fill > .2) {                             // 加了冰：杯壁挂水珠
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      for (let i = 0; i < 7; i++) {const yy = iB - (iB - ly) * ((i * 37 % 10) / 10), xx = cx + (i % 2 ? 1 : -1) * halfAt(yy) * (.55 + (i * 13 % 7) / 18);
        ctx.beginPath(); ctx.ellipse(xx, yy, 1.4 * u, 2 * u, 0, 0, TAU); ctx.fill();}
    }
    if (smInfo && smInfo.smear && c.smear > .02) {              // 第三阶段：抹开的芋泥 / 黑糖挂在杯壁上
      ctx.save(); body(); ctx.clip(); ctx.globalAlpha = Math.min(1, .3 + c.smear * .7); ctx.fillStyle = smInfo.smearColor;
      for (let k = 0; k < 7; k++) {
        const y0 = iT + (iB - iT) * (k / 7), y1 = iT + (iB - iT) * ((k + .5) / 7), sideK = k % 2 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(cx + sideK * halfAt(y0) * .9, y0);
        ctx.quadraticCurveTo(cx + sideK * halfAt((y0 + y1) / 2) * .5, (y0 + y1) / 2, cx + sideK * halfAt(y1) * .88, y1);
        ctx.lineTo(cx + sideK * halfAt(y1) * .62, y1);
        ctx.quadraticCurveTo(cx + sideK * halfAt((y0 + y1) / 2) * .28, (y0 + y1) / 2, cx + sideK * halfAt(y0) * .64, y0);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    const lineV = o0 && o0.line ? o0.line : TEA_LINE;
    const tl = iB - (iB - iT) * lineV;                          // 「茶」刻度线照留（判分要靠它）
    ctx.save(); ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(120,80,40,.7)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(cx - halfAt(tl) * .85, tl); ctx.lineTo(cx + halfAt(tl) * .85, tl); ctx.stroke(); ctx.restore();
    txt('茶', cx + hT + 7 * u, tl, Math.max(9, 10 * u), '#8a6a42', 'left', 800);
    if (c.sealed) {                                             // 封膜（封口时渐显）+ 粗吸管
      const a = S.sealT > 0 ? 1 - S.sealT / (S.sealDur || .5) : 1;
      ctx.save(); ctx.globalAlpha = a; const g = ctx.createLinearGradient(cx - W / 2, top, cx + W / 2, top);
      g.addColorStop(0, 'rgba(255,248,232,.95)'); g.addColorStop(.5, 'rgba(255,255,255,.98)'); g.addColorStop(1, 'rgba(250,236,210,.95)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, top + H * .035, W * .48, W * .1, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(240,165,42,.75)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = 'rgba(240,165,42,.35)'; ctx.beginPath(); ctx.ellipse(cx, top + H * .035, W * .25, W * .05, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#b58ad6'; ctx.lineWidth = 3.4 * u; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx + W * .1, top + H * .03); ctx.lineTo(cx + W * .24, top - 24 * u); ctx.stroke(); ctx.restore();
    }
    txt(CUPS[c.size].name, cx, bot + H * .07, Math.max(8, 9 * u), 'rgba(90,58,28,.5)', 'center', 700);
    if (S.pourJar >= 0) {                                       // 液柱：茶桶在发光，杯口正上方落下一道茶，落点有一点溅
      const t = TEA[S.pourJar], x2 = cx + wob * .4, y2 = Math.max(iT, ly - 2), y1 = top - 56 * u;
      ctx.save(); const g = ctx.createLinearGradient(0, y1, 0, y2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.25, t.deep); g.addColorStop(1, t.deep);
      ctx.strokeStyle = g; ctx.lineWidth = Math.max(4, 6 * u); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, y1); ctx.quadraticCurveTo(cx + wob, (y1 + y2) / 2, x2, y2); ctx.stroke();
      const g2 = ctx.createLinearGradient(0, y1, 0, y2); g2.addColorStop(0, 'rgba(255,255,255,0)'); g2.addColorStop(.3, 'rgba(255,255,255,.55)'); g2.addColorStop(1, 'rgba(255,255,255,.4)');
      ctx.strokeStyle = g2; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(cx - 1.2 * u, y1); ctx.quadraticCurveTo(cx - 1.2 * u + wob, (y1 + y2) / 2, x2 - 1.2 * u, y2); ctx.stroke();
      ctx.fillStyle = t.light; for (let i = 0; i < 3; i++) {const a = S.t * 9 + i * 2.1; ctx.beginPath(); ctx.arc(x2 + Math.cos(a) * 6 * u, y2 - Math.abs(Math.sin(a)) * 5 * u, 1.8 * u, 0, TAU); ctx.fill();}
      ctx.restore();
    }
  }
  function drawCup() {
    if(glass){
      try{if(glass.draw(ctx,S,LAY,orderOf(S.cup?.orderId),cupDim()))return}
      catch(e){console.warn('杯子改用插画',e);glass.dispose();glass=null}
    }
    if (artReady()) return drawCupArt();
    const c = S.cup; if (!c) return;
    const u = LAY.u, d = cupDim(), cx = c.px, cy = c.py - (S.drag ? 8 * u : 0), w = d.w, h = d.h;
    const top = cy - h / 2, bot = cy + h / 2;
    const body = () => {
      ctx.beginPath(); ctx.moveTo(cx - w / 2, top + 2); ctx.lineTo(cx - w * .385, bot - 8);
      ctx.quadraticCurveTo(cx - w * .38, bot, cx - w * .28, bot); ctx.lineTo(cx + w * .28, bot);
      ctx.quadraticCurveTo(cx + w * .38, bot, cx + w * .385, bot - 8); ctx.lineTo(cx + w / 2, top + 2); ctx.closePath();
    };
    ctx.save(); ctx.globalAlpha = .16; ctx.fillStyle = '#4a2c12'; ctx.beginPath(); ctx.ellipse(cx, bot + 5 * u, w * .46, h * .045, 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.save(); body(); ctx.clip();
    if (c.tea >= 0 && c.fill > 0) {
      const lh = Math.max(3, (h - 10) * c.fill), oF = orderOf(c.orderId);
      const tF = oF && oF.tea >= 4 ? TEA[oF.tea] : TEA[c.tea];
      const g = ctx.createLinearGradient(0, bot - lh, 0, bot); g.addColorStop(0, tF.light); g.addColorStop(1, tF.deep);
      ctx.fillStyle = g; ctx.fillRect(cx - w, bot - lh, w * 2, lh);
      c.top.forEach((ti, k) => {
        const t = TOPPINGS[ti], r = Math.max(2.6, 4 * u);
        const px = cx - w * .17 + (k % 3) * w * .17, py = bot - r * 1.5 - Math.floor(k / 3) * r * 2.7;
        ctx.fillStyle = t.color;
        if (t.kind === 0) { ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill(); }
        else { rr(px - r, py - r, r * 2, r * 2, r * .5); ctx.fill(); }
      });
      for (let i = 0; i < c.ice; i++) {
        ctx.fillStyle = 'rgba(255,255,255,.72)'; rr(cx - w * .27 + i * w * .26, bot - lh + Math.max(2, lh * .07), w * .2, h * .048, 2 * u); ctx.fill();
        ctx.strokeStyle = 'rgba(200,225,235,.85)'; ctx.lineWidth = 1; ctx.stroke();
      }
    }
    ctx.restore();
    ctx.save(); body(); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.96)'; ctx.lineWidth = 1.8; ctx.stroke(); ctx.restore();
    const oLine = orderOf(c.orderId), ly = bot - (h - 10) * ((oLine && oLine.line) || TEA_LINE);
    ctx.save(); ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(120,80,40,.62)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(cx - w * .36, ly); ctx.lineTo(cx + w * .36, ly); ctx.stroke(); ctx.restore();
    txt('茶', cx + w * .5 + 7 * u, ly, Math.max(9, 10 * u), '#8a6a42', 'left', 800);
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.96)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, top + 2, w / 2, w * .075, 0, 0, TAU); ctx.stroke(); ctx.restore();
    if (c.sealed) {
      ctx.save(); ctx.fillStyle = '#fffdf5'; rr(cx - w / 2 - 2, top - 5 * u, w + 4, 9 * u, 4.5 * u); ctx.fill(); ctx.strokeStyle = 'rgba(240,165,42,.8)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.strokeStyle = '#b58ad6'; ctx.lineWidth = 3 * u; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx + w * .12, top - 5 * u); ctx.lineTo(cx + w * .27, top - 27 * u); ctx.stroke(); ctx.restore();
    }
    txt(CUPS[c.size].name, cx, bot + h * .075, Math.max(8, 9 * u), 'rgba(90,58,28,.45)', 'center', 700);
    if (S.pourJar >= 0) {
      const j = LAY.jars[S.pourJar], t = TEA[S.pourJar];
      const x1 = j.cx + j.w * .2, y1 = LAY.baseY - j.h * .40, x2 = cx, y2 = top + 4 * u;
      ctx.save(); ctx.strokeStyle = t.light; ctx.lineWidth = Math.max(3, 5 * u); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(x1 + 14 * u, (y1 + y2) / 2, x2, y2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
    }
  }
  // 成品替身：没有 done_*.webp 时画一杯做好的奶茶（成品展示用）
  function doneCup(c2, x, y, s, tea) {
    const w = s * .5, h = s * .74, t = TEA[tea];
    c2.save(); c2.translate(x, y);
    c2.fillStyle = 'rgba(255,255,255,.3)';
    c2.beginPath(); c2.moveTo(-w / 2, -h * .5); c2.lineTo(-w * .4, h * .5); c2.lineTo(w * .4, h * .5); c2.lineTo(w / 2, -h * .5); c2.closePath(); c2.fill();
    const g = c2.createLinearGradient(0, -h * .3, 0, h * .5); g.addColorStop(0, t.light); g.addColorStop(1, t.deep);
    c2.fillStyle = g; c2.fillRect(-w * .40, -h * .28, w * .8, h * .76);
    c2.fillStyle = '#fffdf5'; c2.beginPath(); c2.ellipse(0, -h * .5, w * .52, h * .05, 0, 0, TAU); c2.fill();
    c2.fillStyle = '#2b2320'; c2.fillRect(-w * .3, h * .34, w * .6, h * .1);
    c2.strokeStyle = '#b58ad6'; c2.lineWidth = Math.max(2, s * .035); c2.lineCap = 'round';
    c2.beginPath(); c2.moveTo(w * .12, -h * .5); c2.lineTo(w * .26, -h * .72); c2.stroke();
    c2.restore();
  }
  // 小意外：冰桶空了 / 补货中的提示（第二阶段 §3.2）
  function drawIceOut() {
    if (!S.iceOut) return;
    const r = LAY.ice, u = LAY.u, pulse = .5 + .5 * Math.sin(S.t * 5);
    ctx.save();
    ctx.fillStyle = 'rgba(40,24,10,.52)'; rr(r.x - 2, r.y + r.h * .16, r.w + 4, r.h * .7, 10 * u); ctx.fill();
    txt(S.iceRestock > 0 ? '补货中 ' + Math.ceil(S.iceRestock) + ' 秒' : '点一下补货', r.cx, r.cy, Math.max(9, 10 * u), S.iceRestock > 0 ? '#ffe9a8' : '#ffd75e', 'center', 800);
    ctx.strokeStyle = 'rgba(255,200,90,' + (.45 + .4 * pulse) + ')'; ctx.lineWidth = 2.5 * u;
    rr(r.x - 4, r.y + r.h * .13, r.w + 8, r.h * .76, 12 * u); ctx.stroke();
    ctx.restore();
  }
  // ---- 画：订单条（第二阶段：小票变「客人卡」——左边客人头像 + 耐心环，纸用 ui/ticket，特殊订单带图标） ----
  function drawOrders() {
    S.tr = [];
    const tw = clamp(L.w * .157, 155, 245), th = tw * .54, gx = Math.max(8, L.w * .008);
    S.orders.forEach((o, i) => {
      o.appear = Math.min(1, o.appear + (S.dt || .016) * 3.4);
      const e = 1 - Math.pow(1 - o.appear, 3), sel = S.sel === o.id;
      const x = L.w * .012 + i * (tw + gx) - (1 - e) * (tw + 26), y = L.h * .018 + (sel ? -3 : 0);
      if (x + tw < -4) return;
      S.tr.push({x: x, y: y, w: tw, h: th, id: o.id});
      const ar = th * .29, ax = x + th * .38, ay = y + th * .41, tx = x + th * .78;   // 左头像 / 右写单子
      const lim = o.limit || PATIENCE, remain = clamp(1 - (S.t - o.born) / lim, 0, 1);
      ctx.save(); ctx.globalAlpha = e;
      fx.drawTicket(ctx, x, y, tw, th, sel);
      fx.drawFace(ctx, ax, ay, ar, {id: o.cid, patience: remain, mood: o.happyT > 0 ? 'happy' : undefined, bounce: o.happyT > 0 ? o.happyT / .6 : 0});
      const nm = o.tea === 0 && o.top.includes(0) ? '珍珠奶茶' : TEA[o.tea].name;
      txt('#' + o.id, x + tw - 10 - (o.special ? th * .36 : 0), y + th * .15, Math.max(9, th * .08), 'rgba(122,90,55,.5)', 'right', 700);
      ctx.fillStyle = TEA[o.tea].deep; ctx.beginPath(); ctx.arc(tx + 4, y + th * .33, Math.max(4, th * .048), 0, TAU); ctx.fill();
      txt(nm, tx + 12, y + th * .33, Math.max(11, tw * .069), '#4b3018', 'left', 900);
      txt(CUPS[o.cup].name + ' · ' + SUGAR[o.sugar] + ' · ' + ICE[o.ice], tx, y + th * .53, Math.max(9, tw * .056), INK2, 'left', 600);
      txt(o.top.length ? '小料：' + o.top.map(k => TOPPINGS[k].name).join('、') : '小料：不加', tx, y + th * .68, Math.max(9, tw * .056), INK2, 'left', 600);
      if (o.special === 'delivery') fx.drawDeliveryClock(ctx, x + tw - th * .13, y + th * .84, th * .22, 45 - (S.t - o.born), true);
      else if (o.special === 'big') txt('大单 · 还差 ' + (o.bigLeft || 1) + ' 杯', tx, y + th * .85, Math.max(9, tw * .056), '#c07818', 'left', 800);
      else {
        const by = y + th * .84, bw = tw - th * .82;
        ctx.fillStyle = 'rgba(160,130,100,.22)'; rr(tx, by, bw, 5, 2.5); ctx.fill();
        ctx.fillStyle = remain > .5 ? '#6dbb6a' : remain > .22 ? '#eeb14a' : '#e0674a'; rr(tx, by, bw * remain, 5, 2.5); ctx.fill();
      }
      if (o.special) fx.drawSpecIcon(ctx, x + tw - th * .17, y + th * .17, th * .28, o.special);
      if (o.special === 'delivery' && S.t - o.born > 45) txt('超时', x + tw - th * .5, y + th * .42, Math.max(8, th * .07), '#d4543a', 'right', 800);
      ctx.restore();
      if (sel) { ctx.save(); ctx.strokeStyle = '#f0a52a'; ctx.lineWidth = 2.5 * LAY.u; rr(x - 1, y - 1, tw + 2, th + 2, 11); ctx.stroke(); ctx.restore(); }
    });
  }
  // ---- 画：右上角记分牌 ----
  function drawHud() { if(opts.training)return;
    const u = LAY.u, w = clamp(L.w * .235, 252, 360), h = 64 * u, x = L.w - w - Math.max(10, L.w * .012), y = L.h * .018;
    LAY.hud = {x: x, y: y, w: w, h: h}; fx.setHud(LAY.hud);
    ctx.save(); ctx.shadowColor = 'rgba(40,20,4,.26)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    ctx.fillStyle = 'rgba(255,250,240,.9)'; rr(x, y, w, h, 14 * u); ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.6; rr(x + 1, y + 1, w - 2, h - 2, 14 * u); ctx.stroke(); ctx.restore();
    const c1 = x + w * .18, c2 = x + w * .5, c3 = x + w * .81;
    txt('已做', c1, y + h * .28, Math.max(9, 10 * u), INK2);
    txt(String(S.served), c1, y + h * .64, 23 * u, INK, 'center', 900);
    txt('杯', c1 + 21 * u, y + h * .70, Math.max(9, 10 * u), INK2, 'left', 700);
    txt('收入', c2, y + h * .28, Math.max(9, 10 * u), INK2); txt('¥' + (S.served * 3 + S.tips), c2, y + h * .64, 20 * u * (1 + fx.pulse * .22), '#b06a12', 'center', 900);
    const left = Math.max(0, SHIFT - S.t), mm = Math.floor(left / 60), ss = Math.floor(left % 60);
    txt('剩余', c3, y + h * .28, Math.max(9, 10 * u), INK2); txt(mm + ':' + String(ss).padStart(2, '0'), c3, y + h * .64, 20 * u, left < 20 ? '#d4543a' : INK, 'center', 900);
  }
  // ---- 画：杯子信息条 / 摇杯节奏条 / 底部提示 ----
  function drawChips() {
    const c = S.cup; if (!c || c.inShaker || S.drag) return;
    const parts = [CUPS[c.size].name, '茶 ' + Math.round(c.fill * 100) + '%'];
    if (c.sugar) parts.push('糖 ' + c.sugar + ' 泵');
    if (c.ice) parts.push('冰 ' + c.ice + ' 勺');
    parts.push('小料 ' + (c.top.length ? c.top.map(i => TOPPINGS[i].name).join('·') : '无'));
    const text = parts.join('　'), size = Math.max(10, 11.5 * LAY.u);
    ctx.font = '700 ' + size + 'px ' + FONT;
    const w = ctx.measureText(text).width + 22 * LAY.u, x = LAY.mat.cx - w / 2, y = LAY.panel.y - 16 * LAY.u;   // 杯子信息条放在台面上沿外，不压后排的茶桶
    ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.74)'; rr(x, y - 11 * LAY.u, w, 22 * LAY.u, 11 * LAY.u); ctx.fill();
    ctx.strokeStyle = 'rgba(200,170,130,.55)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    txt(text, LAY.mat.cx, y, size, INK2, 'center', 700);
  }
  function drawBar() {
    const c = S.cup; if (!c || !c.inShaker) return;
    const u = LAY.u, r = LAY.bar, w = r.w, h = r.h, x = r.x, y = r.y;
    ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.55)'; rr(x, y, w, h, h / 2); ctx.fill();
    ctx.fillStyle = 'rgba(110,200,115,.42)'; rr(x + w * (0.5 - GREEN / 2), y + 3, w * GREEN, h - 6, (h - 6) / 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,90,50,.25)'; ctx.lineWidth = 1; rr(x, y, w, h, h / 2); ctx.stroke();
    const px = x + w * .5 + S.sh.pos * w * .46;
    ctx.fillStyle = 'rgba(120,80,40,.22)'; rr(x + w * .06, y + h - 7 * u, w * .88, 3 * u, 2 * u); ctx.fill();
    ctx.fillStyle = '#f0a52a'; rr(x + w * .06, y + h - 7 * u, w * .88 * c.shake, 3 * u, 2 * u); ctx.fill();
    ctx.save(); ctx.shadowColor = 'rgba(120,70,20,.35)'; ctx.shadowBlur = 8;
    ctx.fillStyle = '#7a4a1e'; ctx.beginPath(); ctx.arc(px, y + h / 2, h * .36, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd45e'; ctx.beginPath(); ctx.arc(px - h * .09, y + h / 2 - h * .1, h * .1, 0, TAU); ctx.fill(); ctx.restore();
    txt('摇匀 ' + Math.round(c.shake * 100) + '% · 左右甩', r.cx, y - 11 * u, Math.max(10.5, 12 * u), INK, 'center', 800);   // 写在条的正上方（两边挨着冰桶和台面边）
  }
  function drawBanner() {
    if (S.ended) return;
    const c = S.cup, o = c ? orderOf(c.orderId) : null, so = S.sel ? orderOf(S.sel) : null;
    let msg = '点左上角的小票，选一单开工';
    if (S.noteT > 0) msg = S.note;
    else if (!S.sel) msg = '点左上角的小票，选一单开工';
    else if (!c) msg = '点左边杯子架取杯（这单要' + (so ? CUPS[so.cup].name : '') + '）';
    else if (c.sealed) msg = '把封好的杯子拖到右边的「出杯口」';
    else if (c.inShaker) msg = S.autoShake ? '电动摇杯机正在摇…' : '按住杯子左右甩，指针在绿色区间里摇满 3 秒';
    else if (o && TEA[o.tea].smear && c.smear < .8) msg = '按住杯子绕圈，把' + TEA[o.tea].smear + '抹满杯壁';
    else if (c.fill < .03) { const bj = o && o.jar != null ? o.jar : (o ? o.tea : 0); msg = '按住「' + TEA[bj < 4 ? bj : 0].name + '」桶倒茶，到「茶」刻度线松手'; }
    else if (o && c.sugar < o.sugar) msg = '点糖浆瓶加糖（' + o.sugar + ' 泵）';
    else if (o && c.ice < o.ice) msg = '点冰桶加冰（' + o.ice + ' 勺）';
    else if (o && c.top.length < o.top.length) msg = '点小料盒把料加齐';
    else if (c.shake < .99) msg = '把杯子拖进雪克杯，按住左右甩';
    else msg = '点封口机封口';
    const size = Math.max(11, 12.5 * LAY.u);
    ctx.font = '800 ' + size + 'px ' + FONT;
    const w = Math.min(LAY.panel.w * .55, ctx.measureText(msg).width + 34 * LAY.u);   // UI设计 12-04：放在台面上沿外、右半边（左半边是杯子信息条），不压前排物件的名字
    const bx = clamp(LAY.panel.x + LAY.panel.w * .66, LAY.panel.x + w / 2, LAY.panel.x + LAY.panel.w - w / 2), x = bx - w / 2, y = LAY.panel.y - 16 * LAY.u;
    ctx.save(); ctx.fillStyle = 'rgba(255,252,245,.8)'; rr(x, y - size * .85, w, size * 1.7, size); ctx.fill();
    ctx.strokeStyle = 'rgba(210,180,140,.6)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    txt(msg, bx, y, size, S.noteT > 0 && S.noteBad ? '#c04e2c' : (S.noteT > 0 ? '#3d7a3a' : INK2), 'center', 800);
  }
  // ---- 画：新手引导（第一杯，localStorage 记住） ----
  function tutTarget() {
    if (!S.tutOn || S.ended) return null;
    const ord = S.orders.find(o => o.id === S.sel) || S.orders[0];
    if (!S.cup) {
      if (!S.sel) { const rt = ord ? S.tr.find(t => t.id === ord.id) : null; return rt ? {r: rt, text: '先点左上角这张小票，选中这一单'} : null; }
      return {r: LAY.cupSlots[ord.cup], text: '点杯子架取一个' + CUPS[ord.cup].name};
    }
    const c = S.cup, o = orderOf(c.orderId) || ord; if (!o) return null;
    if (c.fill < .03) { const bj = o && o.jar != null ? o.jar : (o ? o.tea : 0); return {r: LAY.jars[bj < 4 ? bj : 0], text: '按住「' + TEA[bj < 4 ? bj : 0].name + '」桶倒茶，到「茶」刻度线松手'}; }
    if (c.sugar < o.sugar) return {r: LAY.syrup, text: '点糖浆瓶加糖：' + o.sugar + ' 泵'};
    if (c.ice < o.ice) return {r: LAY.ice, text: '点冰桶加冰：' + o.ice + ' 勺'};
    if (c.top.length < o.top.length) {
      const miss = o.top.find(k => !c.top.includes(k));
      return {r: LAY.toppings[miss >= 0 ? miss : 0], text: '点小料盒加' + (miss >= 0 ? TOPPINGS[miss].name : '小料')};
    }
    if (c.sealed) return {r: LAY.serve, text: '把封好的杯子拖到「出杯口」递给客人'};
    if (c.shake < .85) return c.inShaker ? {r: LAY.shaker, text: ''} : {r: LAY.shaker, text: '把杯子拖进雪克杯位'};
    return {r: LAY.sealer, text: '点封口机，把杯口封上'};
  }
  function drawTut() {
    const t = tutTarget(); if (!t) return;
    const r = t.r, u = LAY.u, pulse = .5 + .5 * Math.sin(S.t * 5);
    const rcx = r.cx === undefined ? r.x + r.w / 2 : r.cx;
    ctx.save(); ctx.strokeStyle = 'rgba(255,175,44,' + (.5 + .4 * pulse) + ')'; ctx.lineWidth = 3 * u;
    rr(r.x - 4 * u, r.y - 4 * u, r.w + 8 * u, r.h + 8 * u, 14 * u); ctx.stroke(); ctx.restore();
    if (!t.text) return;
    const size = Math.max(11, 12.5 * u);
    ctx.font = '800 ' + size + 'px ' + FONT;
    const tw = ctx.measureText(t.text).width + 28 * u, th = size * 1.9;
    let bx = rcx - tw / 2, by = r.y - th - 16 * u;
    if (by < L.h * .12) by = r.y + r.h + 14 * u;
    bx = clamp(bx, 8, L.w - tw - 8);
    ctx.save(); ctx.shadowColor = 'rgba(50,25,5,.3)'; ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(255,252,244,.96)'; rr(bx, by, tw, th, th / 2); ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(240,165,42,.9)'; ctx.lineWidth = 2; rr(bx, by, tw, th, th / 2); ctx.stroke(); ctx.restore();
    txt(t.text, bx + tw / 2, by + th / 2, size, '#8a5510', 'center', 800);
    const ax = clamp(rcx, bx + 16, bx + tw - 16), ay = by < r.y ? by + th : by;
    ctx.save(); ctx.fillStyle = '#f0a52a'; ctx.beginPath();
    if (by < r.y) { ctx.moveTo(ax - 7 * u, ay); ctx.lineTo(ax + 7 * u, ay); ctx.lineTo(ax, ay + 11 * u); }
    else { ctx.moveTo(ax - 7 * u, ay); ctx.lineTo(ax + 7 * u, ay); ctx.lineTo(ax, ay - 11 * u); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  // ---- 画：特效 ----
  function drawFx() {
    S.fx.forEach(f => {
      const a = clamp(f.life / f.max, 0, 1);
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = f.color;
      if (f.type === 'spark') { ctx.translate(f.x, f.y); ctx.rotate(f.life * 6); ctx.fillRect(-f.size / 2, -f.size / 2, f.size, f.size * 1.8); }
      else if (f.type === 'cube') { ctx.globalAlpha = 1; ctx.translate(f.x, f.y); ctx.rotate(f.rot + f.life * 5); ctx.fillStyle = 'rgba(240,250,255,.9)'; rr(-f.size / 2, -f.size / 2, f.size, f.size, f.size * .25); ctx.fill(); ctx.strokeStyle = 'rgba(160,200,220,.9)'; ctx.lineWidth = 1; ctx.stroke(); }
      else if (f.type === 'bead') { ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(f.x, f.y, f.size, 0, TAU); ctx.fill(); }
      else if (f.type === 'drop') { ctx.beginPath(); ctx.ellipse(f.x, f.y, f.size * .8, f.size * 1.2, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(f.x - f.size * .25, f.y - f.size * .4, f.size * .3, 0, TAU); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(f.x, f.y, f.size * 1.4, 0, TAU); ctx.fill(); }
      ctx.restore();
    });
  }
  function draw() {
    ctx.setTransform(L.dpr, 0, 0, L.dpr, 0, 0); ctx.clearRect(0, 0, L.w, L.h);
    if (!scene) drawBackdrop();
    drawPanel(); drawStations(); drawIceOut(); drawCup(); drawBar(); drawChips();
    const c=S.cup,u=LAY.u;
    if(c && !S.ended){
      const need=orderOf(c.orderId);
      if(S.shakeHold){
        const sk=LAY.shaker,x=sk.cx+S.sh.pos*14*u;
        grip(ctx,x+sk.w*.23,sk.cy+8,53*u,.1+S.sh.pos*.35);
        grip(ctx,x-sk.w*.22,sk.cy-sk.h*.14,48*u,-.1,true);
        if(Math.abs(S.sh.vel)>1.2 && S.t>(S.clink||0)){fx.sfx('ice',.29); S.clink=S.t+.38;}
      }else if(S.drag)grip(ctx,c.px+cupDim().w*.29,c.py,48*u,.35);
      if(S.pourJar>=0 && need){
        const error=(need.line||TEA_LINE)-c.fill;
        const jar=LAY.jars[S.pourJar];
        grip(ctx,jar.cx+jar.w*.24,jar.cy,46*u);
        badge(ctx,c.px,c.py-cupDim().h*.65,error>.055?'注茶 '+Math.round(c.fill*100)+'%':error<-.055?'茶量偏多':'正好 · 松手',
          Math.abs(error)<=.055?'#187452':'#754525',Math.round(11*u));
      }
    }

    if(!classicKitchen&&!opts.training&&!S.ended&&L.w>740&&L.h>450){
      const o=orderOf(c?.orderId||S.sel),steps=['选单','取杯','注茶','加料','摇匀','封口','递出'];
      const i=!o?0:!c?1:c.sealed?6:c.inShaker?4:c.fill<(o.line||.7)-.055?2:
        c.ice<o.ice||c.sugar<o.sugar||c.top.length<o.top.length?3:c.shake<.6?4:5;
      ribbon(ctx,L.w/2,LAY.panel.y-72*u,Math.min(580*u,L.w*.7),steps,i);
      if(c&&!S.drag&&!c.inShaker){
        const y=LAY.panel.y+30*u,x=LAY.mat.cx;
        const label=TEA[o?.tea||0].name;
        txt(label,x,y,14*u,INK);
        gauge(ctx,x-57*u,y+14*u,114*u,9*u,c.fill,{target:[(o?.line||.7)-.055,(o?.line||.7)+.055],alert:c.fill>(o?.line||.7)+.10});
      }
    }
    drawOrders(); drawHud(); drawBanner(); drawTut(); drawFx(); fx.draw(ctx);
  }
  // ---- 输入 ----
  function cupHit() {
    const c = S.cup; if (!c) return null;
    const d = cupDim(), u = LAY.u;
    return {x: c.px - d.w / 2 - 6 * u, y: c.py - d.h / 2 - 6 * u, w: d.w + 12 * u, h: d.h + 12 * u};
  }
  // 第三阶段：按住杯子绕圈，把芋泥 / 黑糖抹满杯壁（绕满一圈 = 100%）
  // 绕圈的圆心用「按下去时杯子在哪」，这样拖着杯子转圈也算（杯子会跟着手走）
  function smearAt(p) {
    const c = S.cup, o = c ? orderOf(c.orderId) : null;
    if (!c || !o || !TEA[o.tea].smear || c.sealed || c.inShaker || !S.smearAnchor) { S.smearAng = null; return; }
    const d = cupDim(), ax = S.smearAnchor.x, ay = S.smearAnchor.y, dx = p.x - ax, dy = p.y - ay, dist = Math.hypot(dx, dy);
    if (dist < d.w * .3 || dist > d.w * 2.4) { S.smearAng = null; return; }
    const ang = Math.atan2(dy, dx);
    if (S.smearAng != null) {
      let da = ang - S.smearAng;
      while (da > Math.PI) da -= TAU;
      while (da < -Math.PI) da += TAU;
      c.smear = clamp(c.smear + Math.abs(da) / TAU, 0, 1);
      if (c.smear >= 1 && !c.smearDone) { c.smearDone = true; fx.perfect(ax, ay - cupDim().h * .4, TEA[o.tea].smear + '抹好了'); }
    }
    S.smearAng = ang;
  }
  function startShake(p) { S.shakeHold = true; S.shakeOrigin = p.x; S.shakeX = p.x; S.sh.pos = 0; S.sh.vel = 0; fx.sfx('shake', .85); note('左右甩，指针在绿色区间里摇满 3 秒'); }
  function endShake() { S.shakeHold = false; S.sh.target = 0; }
  function endDrag() {
    const d = S.drag, c = S.cup; S.drag = null;
    if (!d || !c) return;
    if (!d.moved || Math.hypot(d.x - d.x0, d.y - d.y0) < 8) return;
    const pad = 10 * LAY.u;
    if (hit(LAY.serve, d.x, d.y, pad)) { if (c.sealed) return serve(); return note('先点封口机封口，再拖到出杯口', true); }
    if (hit(LAY.shaker, d.x, d.y, pad)) return toShaker();
    if (hit(LAY.sealer, d.x, d.y, pad)) return sealCup();
    if (hit(LAY.trash, d.x, d.y, pad)) return dump();
  }
  cv.addEventListener('pointerdown', e => {
    if (closed || S.ended) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    S.smearAng = null;
    const p = ptrOf(e), ch = cupHit();
    if (ch && inRect(ch, p.x, p.y)) {
      if (S.cup.inShaker) { if (!S.autoShake) startShake(p); return; }
      S.smearAnchor = {x: S.cup.px, y: S.cup.py}; S.smearAng = null;
      S.drag = {x: p.x, y: p.y, dx: p.x - S.cup.px, dy: p.y - S.cup.py, x0: p.x, y0: p.y, moved: false};
      return;
    }
    for (let i = 0; i < S.tr.length; i++) if (inRect(S.tr[i], p.x, p.y)) return pickTicket(S.tr[i].id);
    if (inRect(LAY.cupSlots[0], p.x, p.y)) return takeCup(0);
    if (inRect(LAY.cupSlots[1], p.x, p.y)) return takeCup(1);
    for (let i = 0; i < 4; i++) if (inRect(LAY.jars[i], p.x, p.y)) return startPour(i);
    if (inRect(LAY.syrup, p.x, p.y)) return addSugar();
    if (inRect(LAY.ice, p.x, p.y)) {
      if (S.iceOut) {                                             // 小意外：点冰桶补货，等 3 秒
        if (S.iceRestock > 0) return note('冰块还在补货，再等 ' + Math.ceil(S.iceRestock) + ' 秒', true);
        S.iceRestock = 3; fx.sfx('plop', .8); note('补货中，等 3 秒就有冰了');
        return;
      }
      return addIce();
    }
    for (let i = 0; i < 4; i++) if (inRect(LAY.toppings[i], p.x, p.y)) return addTopping(i);
    if (inRect(LAY.shaker, p.x, p.y)) return toShaker();
    if (inRect(LAY.sealer, p.x, p.y)) return sealCup();
    if (inRect(LAY.serve, p.x, p.y)) return note(S.cup ? (S.cup.sealed ? '按住杯子，把它拖到出杯口' : '先点封口机封口') : '先点小票、再点杯子架取杯', true);
    if (inRect(LAY.trash, p.x, p.y)) return dump();
  }, {signal});
  cv.addEventListener('pointermove', e => {
    if (closed) return;
    const p = ptrOf(e);
    if (S.drag) { S.drag.x = p.x; S.drag.y = p.y; S.drag.moved = true; smearAt(p); }
    else S.smearAng = null;
    if (S.shakeHold) S.shakeX = p.x;
  }, {signal});
  function onUp() {
    if (closed) return;
    if (S.pourJar >= 0) {
      fx.sfx('pour', 0);
      const c = S.cup, o = c ? orderOf(c.orderId) : null, lineV = o ? (o.line || TEA_LINE) : TEA_LINE;
      if (c && !c.sealed && Math.abs(c.fill - lineV) <= .055) fx.perfect(c.px, c.py - cupDim().h * .5);
      S.pourJar = -1; S.noteT = 0;
    }
    if (S.shakeHold) endShake();
    if (S.drag) endDrag();
  }
  cv.addEventListener('pointerup', onUp, {signal}); cv.addEventListener('pointercancel', onUp, {signal}); window.addEventListener('pointerup', onUp, {signal});
  window.addEventListener('keydown', e => {
    if (closed) return;
    if (e.key === 'Escape' || e.code === 'Escape') {
      e.preventDefault(); e.stopImmediatePropagation();
      if (!S.ended) finishShift(true); else close('silent');
    }
  }, {capture: true, signal});
  window.addEventListener('resize', () => { if (!closed) fit(); }, {signal});
  window.addEventListener('blur', () => { if (!closed) { fx.sfx('pour', 0); S.pourJar = -1; S.shakeHold = false; S.sh.target = 0; S.drag = null; } }, {signal});
  root.addEventListener('contextmenu', e => e.preventDefault(), {signal});
  q('.again').addEventListener('click', () => { if (!closed) startShift(); }, {signal});
  q('.leave').addEventListener('click', () => close('silent'), {signal});
  // ---- 关闭：所有东西一次清干净 ----
  function close() {
    if (closed) return;
    closed = true; if (raf) { cancelAnimationFrame(raf); raf = 0; }
    ac.abort();
    if (root.parentNode) root.remove(); if (styleEl.parentNode) styleEl.remove();
    glass?.dispose();fx.destroy();
    if (opts.debug) { try { if (window.__mtDbg && window.__mtDbg.S === S) delete window.__mtDbg; } catch (e) {} }
    S.orders.length = 0; S.fx.length = 0; S.cup = null; S.tr = [];
  }
  // ---- 开跑 ----
  fit(); startShift();if(opts.training){S.tutOn=false;S.orders=[{id:1,tea:0,jar:0,cup:0,sugar:1,ice:1,top:[0],born:0,appear:1,limit:1e9,cid:'student',line:.7}];S.oid=1;S.nextAt=1e9;S.accidentAt=1e9;}

  const tick = now => {
    if (closed) return;
    const dt = Math.min(.05, Math.max(0, now / 1000 - last)); last = now / 1000;
    update(dt); draw();
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  if (opts.debug) window.__mtDbg = {S: S, LAY: LAY, L: L, TEA: TEA};   // 验收用：只有测试页传 debug 才会挂出来，关闭时删掉
  return {close,...(opts.debug?{S,LAY}:{}),lesson:opts.training?kitchenAdapter('milktea',S,key=>({held:cupHit(),ticket:S.tr[0],cup:LAY.cupSlots[0],tea:LAY.jars[0],sugar:LAY.syrup,ice:LAY.ice,top:LAY.toppings[0],shake:LAY.shaker,seal:LAY.sealer,serve:LAY.serve})[key]):null};
}

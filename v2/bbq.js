import {grip, badge as tag, ticketInk} from './kitchen_touch.js';
import {grillStage} from './grill_stage.js?v=1012';
import {gauge} from './service_gauge.js?v=1012';
import {plating} from './grill_plating.js?v=1012';
import {offerKitchenLesson,kitchenAdapter} from './tutorial_native.js?v=1012';
// v2/bbq.js
// 打工「夜市烤串」C 模式操作面板。三维烤台合入原来的操作画布，缺少 WebGL 时沿用插画。
// 用法：const g = openBBQ({level, scene, toast, onCustomer, onEnd, base, tipK}); g.close() 静默关闭，不回调。
// scene:true → 画布全屏透明，只在屏幕下方约 44% 画摊位台面，左上角订单条、右上角记分牌，中间留给 3D 夜市；scene:false 画深色夜景底。
// 一个班现实 150 秒；倒计时归零或按 Esc 都结算（Esc 提前下班 quit:true，没有满班底薪）。清理：root、<style>、监听、动画帧关闭时一次清干净，不用定时器。
// 插画（外包任务书 22，assets/ui/minigame/bbq/）模块加载时探测预载；还没到或加载失败时全部退回代码画的替代形状（只会有 1~2 个网络 404，不产生 JS 报错）。
// 外包任务书 31：画面手感（音效、完美星光、飞金币、飘字、连击）走公用的 v2/kitchen_fx.js。
import {makeKitchenFx} from './kitchen_fx.js';
// 每面烤到「刚好」的秒数（正反两面都要烤；熟度 < 72% 算生，> 150% 算焦）：韭菜 2.9 · 虾串 3.4 · 五花肉串 4.4 · 鱿鱼串 4.6 · 鸡翅 5.2 · 玉米 6.0 · 生蚝 6.4
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (a, b) => a + Math.random() * (b - a);
const FONT = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const INK = '#5a3a1c', INK2 = '#8a6a45', CREAM = '#ffe9c2';
const SHIFT = 150, PATIENCE = 45, RAW = .72, BURN = 1.5, SHOW = 1.9, PER_SK = 1;
const SKEWERS = [
  {key: 'squid', art: 'sk_squid', name: '鱿鱼串', t: 4.6, raw: '#f3eee1', done: '#e3a64e', deep: '#c07a28'},
  {key: 'shrimp', art: 'sk_shrimp', name: '虾串', t: 3.4, raw: '#c4bdb0', done: '#ef7b3c', deep: '#b8541f'},
  {key: 'pork', art: 'sk_pork', name: '五花肉串', t: 4.4, raw: '#f2c9bd', done: '#dd9a45', deep: '#a8641f'},
  {key: 'wing', art: 'sk_wing', name: '鸡翅', t: 5.2, raw: '#f6d8cf', done: '#e8ad4c', deep: '#b4762a'},
  {key: 'oyster', art: 'oyster', name: '生蚝', t: 6.4, raw: '#d7cfc0', done: '#ecc076', deep: '#bd8f3d'},
  {key: 'corn', art: 'corn', name: '玉米', t: 6.0, raw: '#f2d36a', done: '#e5a12f', deep: '#b5731c'},
  // 第三阶段新品：茄子 Lv3（要刷两遍酱）、鱿鱼须大串 Lv4（大串，烤得久）
  {key: 'eggplant', art: 'eggplant', name: '烤茄子', t: 6.2, raw: '#8a5a9a', done: '#c99a4e', deep: '#8a5a1e'},
  {key: 'chive', art: 'chive', name: '韭菜', t: 2.9, raw: '#7cbd57', done: '#8f9a38', deep: '#5c6a24'},
  {key: 'tentacle', art: 'sk_tentacle', name: '鱿鱼须大串', t: 7.2, raw: '#f3eee1', done: '#e3a64e', deep: '#c07a28'},
];
// 等级：来客间隔 / 同时最多几单 / 每单几串 / 解锁几种串（Lv2 生蚝、Lv3 茄子、Lv4 韭菜 + 鱿鱼须大串）
const LEVELS = [
  {gap: 12.5, max: 2, nmin: 2, nmax: 2, kinds: 4}, {gap: 11.5, max: 2, nmin: 2, nmax: 3, kinds: 5},
  {gap: 10.5, max: 3, nmin: 2, nmax: 3, kinds: 7}, {gap: 9.5, max: 3, nmin: 3, nmax: 4, kinds: 9},
  {gap: 8.5, max: 3, nmin: 3, nmax: 4, kinds: 9},
];
// 独立模式的夜市远景：暖色灯光虚化光斑（UI设计 12-04）
const BOKEH = Array.from({length: 26}, (_, i) => ({x: ((i * 53) % 100) / 100, y: .06 + ((i * 29) % 100) / 100 * .42, r: .018 + ((i * 7) % 6) * .009, c: ['255,184,90', '255,140,70', '255,220,150', '240,110,80', '255,200,120'][i % 5], ph: i * 1.37}));
const COALS = Array.from({length: 30}, (_, i) => ({x: ((i * 37) % 100) / 100, y: ((i * 61) % 100) / 100, r: .06 + ((i * 7) % 5) * .02, ph: i * .63}));
const HEX = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const CC = {}, mix = (a, b, t) => { const A = HEX(a), B = HEX(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; };
function cookColor(k, r) {
  const key = k + ':' + Math.round(clamp(r, 0, 2) * 40);
  if (CC[key]) return CC[key];
  const s = SKEWERS[k];
  const c = r <= RAW ? mix(s.raw, s.done, clamp(r / RAW, 0, 1) * .5) : r <= BURN ? mix(s.done, s.deep, (r - RAW) / (BURN - RAW)) : mix(s.deep, '#241407', clamp((r - BURN) / .4, 0, 1));
  CC[key] = c; return c;
}
// 插画预载：先探 grill.webp，没有就试 grill.png，都没有就整局用代码形状
const ART_DIR = new URL('../assets/ui/minigame/bbq/', import.meta.url).href;
const ART = {};
const ART_NAMES = ['grill', 'tray', 'sauce', 'chili', 'bag', 'bg_stall', 'sk_squid', 'sk_squid_done', 'sk_shrimp', 'sk_shrimp_done', 'sk_pork', 'sk_pork_done', 'sk_wing', 'sk_wing_done', 'oyster', 'oyster_done', 'corn', 'corn_done', 'chive', 'chive_done', 'eggplant', 'eggplant_done', 'sk_tentacle', 'sk_tentacle_done'];
let artState = 0; // 0 探测中 1 有插画 2 没插画
function loadArt(ext) { for (const n of ART_NAMES) { if (ART[n]) continue; const im = new Image(); im.onload = () => { ART[n] = im; }; im.src = ART_DIR + n + '.' + ext; } }
(() => {
  const p = new Image();
  p.onload = () => { ART.grill = p; artState = 1; loadArt('webp'); };
  p.onerror = () => { const w = new Image(); w.onload = () => { ART.grill = w; artState = 1; loadArt('png'); }; w.onerror = () => { artState = 2; }; w.src = ART_DIR + 'grill.png'; };
  p.src = ART_DIR + 'grill.webp';   // 总策划合并时改：UI设计导出的是 webp，先探 webp，免得控制台冒一条 404
})();
const hasArt = n => artState === 1 && !!(ART[n] && ART[n].complete && ART[n].naturalWidth); let SEQ = 0;
export function openBBQ(opts = {}) {
  if (!opts._lesson && !new URLSearchParams(location.search).has('oldlesson')) return offerKitchenLesson('bbq',opts,inner=>openBBQ(inner));
  const level = clamp(Math.round(Number(opts.level) || 1), 1, 5), cfg = LEVELS[level - 1];
  const kinds = SKEWERS.slice(0, clamp(cfg.kinds, 1, SKEWERS.length)), scene = !!opts.scene;
  const toast = typeof opts.toast === 'function' ? opts.toast : null;
  const onCustomer = typeof opts.onCustomer === 'function' ? opts.onCustomer : null;
  const onEnd = typeof opts.onEnd === 'function' ? opts.onEnd : null;
  // 玩法设计 12-03：游戏里接入时传 base（满班底薪，默认 15）、tipK（小费倍率，默认 1），记分牌、结算卡、onEnd 都按它算
  const BASE_ = opts.base != null ? Math.max(0, +opts.base || 0) : 15, TIPK = opts.tipK > 0 ? +opts.tipK : 1;
  // 第三阶段：opts.upgrades = ['grill_long'] 加长炭炉（多放 2 串 → 8 个串位）
  const UPS = Array.isArray(opts.upgrades) ? opts.upgrades.map(String) : [];
  const hasUp = n => UPS.indexOf(n) >= 0;
  const SLOT_N = hasUp('grill_long') ? 8 : 6;
  const uid = 'bq' + (++SEQ), ac = new AbortController(), signal = ac.signal;
  let closed = false, raf = 0, last = performance.now() / 1000;
  const S = {
    t: 0, orders: [], slots: Array(SLOT_N).fill(null), bag: [], drag: null, tool: null,
    oid: 0, nextAt: .8, served: 0, satisfied: 0, skew: 0, tips: 0, tipR: 0, ended: false, quit: false,
    note: '', noteT: 0, noteBad: false, fx: [], smoke: [], nextFlare: 9, flare: null, spawnSmoke: 0,
    tutOn: false, bagPulse: 0, dt: .016, favorite: 'student',   // 第二阶段：老顾客
  };
  const L = {}, LAY = {}, call = (fn, ...a) => { if (fn) { try { fn(...a); } catch (e) { /* 调用方的报错不能挡住游戏 */ } } };
  const ratio = (sk, i) => sk.p[i] / SKEWERS[sk.kind].t, sideGood = r => r >= RAW && r <= BURN;
  const isBurnt = sk => ratio(sk, 0) > BURN || ratio(sk, 1) > BURN, isReady = sk => sideGood(ratio(sk, 0)) && sideGood(ratio(sk, 1));
  const note = (msg, bad) => { S.note = msg; S.noteT = 1.8; S.noteBad = !!bad; };
  const orderText = o => o.items.map(it => '1 串' + SKEWERS[it.k].name + (it.sauce ? '刷酱' : '不刷酱') + (it.chili ? '撒辣' : '不辣') + (it.cumin?'加孜然':'')).join('，');
  const styleEl = document.createElement('style');  // ---- 样式、根节点：跟着面板一起插、一起删 ----
  styleEl.textContent = `
#${uid}{position:fixed;inset:0;z-index:80;pointer-events:none;font-family:${FONT};user-select:none}
#${uid} canvas{position:absolute;inset:0;display:block;pointer-events:auto;touch-action:none;cursor:default}
#${uid} .end{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none} #${uid} .end[hidden]{display:none}
#${uid} .card{pointer-events:auto;width:min(400px,88vw);padding:20px 24px 16px;border-radius:20px;text-align:center;color:#5a3a1d;background:linear-gradient(180deg,#fffcf4,#ffe9c6);border:1px solid #fff;box-shadow:0 28px 70px rgba(30,15,4,.5),0 0 0 1px rgba(255,255,255,.5)}
#${uid} .cap{font-size:10px;letter-spacing:.3em;color:rgba(90,58,29,.45)} #${uid} .stars{margin-top:4px;font-size:30px;line-height:1.1;letter-spacing:5px} #${uid} .stars i{font-style:normal;color:#ddcab0} #${uid} .stars i.on{color:#f5a623;text-shadow:0 2px 0 rgba(170,100,15,.22)}
#${uid} .title{margin-top:1px;font-size:22px;font-weight:900;letter-spacing:.16em;color:#7a4a1e} #${uid} .sub{margin-top:3px;font-size:12px;color:rgba(90,58,29,.62)}
#${uid} .rows{margin-top:10px;padding-top:6px;border-top:1px dashed rgba(122,74,30,.28);font-size:13px} #${uid} .rows div{display:flex;justify-content:space-between;padding:2px 8px;color:rgba(90,58,29,.7)} #${uid} .rows b{color:#7a4a1e;font-variant-numeric:tabular-nums}
#${uid} .total{display:flex;justify-content:space-between;align-items:baseline;margin-top:4px;padding:6px 8px 0;border-top:1px dashed rgba(122,74,30,.28);font-size:13px;font-weight:800;color:#7a4a1e} #${uid} .total b{font-size:26px;font-weight:900;color:#a86b12;font-variant-numeric:tabular-nums}
#${uid} .btns{display:flex;gap:10px;margin-top:13px} #${uid} .btns button{flex:1;border:0;border-radius:11px;padding:11px 4px;font:inherit;font-size:15px;font-weight:800;letter-spacing:.1em;cursor:pointer}
#${uid} .again{background:linear-gradient(180deg,#ffd95e,#f0a52a);color:#5a3208;box-shadow:0 5px 0 #c47c0d} #${uid} .leave{background:#efe0c4;color:#7a5a34;box-shadow:0 5px 0 #cdb18b}
#${uid} .btns button:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.2)}`;
  document.head.appendChild(styleEl);
  const root = document.createElement('div');
  root.id = uid;
  root.innerHTML = `<canvas></canvas><div class="end" hidden><div class="card"><div class="cap">厦门 · 曾厝垵夜市</div><div class="stars"></div><div class="title">下班了</div><div class="sub"></div><div class="rows"><div><span>出餐</span><b class="r1"></b></div><div><span>满意</span><b class="r2"></b></div><div><span>底薪</span><b class="r3"></b></div><div><span>提成</span><b class="r4"></b></div><div><span>小费</span><b class="r5"></b></div></div><div class="total"><span>总计</span><b class="rt"></b></div><div class="btns"><button class="again" type="button">再上一个班</button><button class="leave" type="button">下班</button></div></div></div>`;
  document.body.appendChild(root);
  const q = sel => root.querySelector(sel), cv = q('canvas'), ctx = cv.getContext('2d');
  const fx = makeKitchenFx(cv, {panel: 'bbq'});              // 公用厨房手感包（音效 / 完美 / 飞金币 / 连击）
  let grill=null;
  try { grill=grillStage(opts.THREE||window.__v2?.ctx?.THREE,SKEWERS); }
  catch(e) { console.warn('烤台回退到插画',e); }
  const plate=new URLSearchParams(location.search).has('oldkitchen')?null:plating(grill,kinds,ART);
  const rr = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  const txt = (s, x, y, size, color, align = 'center', weight = 700) => { ctx.font = weight + ' ' + size + 'px ' + FONT; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); };
  const lab = (s, x, y, size, color, align = 'center') => { ctx.save(); ctx.shadowColor = 'rgba(16,7,2,.8)'; ctx.shadowBlur = 4; txt(s, x, y, size, color, align, 800); ctx.restore(); };
  const art = (n, x, y, w, h) => { const im = ART[n]; if (!im || !im.complete || !im.naturalWidth) return false; ctx.drawImage(im, x, y, w, h); return true; };
  // UI设计 12-04 精修用的画图小工具
  const okArt = n => { const im = ART[n]; return !!(im && im.complete && im.naturalWidth); };
  const SRC = {grill: [0, 128, 509, 251], tray: [0, 85, 506, 341], bag: [64, 60, 385, 416], sauce: [69, 33, 347, 450], chili: [0, 22, 495, 436]};   // 图里实际有内容的范围（按 512 原图量的）
  const srcOf = n => { const im = ART[n], b = SRC[n], k = im.width / 512; return b ? [b[0] * k, b[1] * k, b[2] * k, b[3] * k] : [0, 0, im.width, im.height]; };
  function artFit(n, cx, cy, mw, mh, o = {}) {   // 等比画进 mw×mh，(cx, cy) 对准中心；o: {alpha, rot, sx, sy, filter}
    if (!okArt(n)) return null; const [sx, sy, sw, sh] = srcOf(n), k = Math.min(mw / sw, mh / sh), w = sw * k, h = sh * k;
    ctx.save(); if (o.alpha != null) ctx.globalAlpha *= o.alpha; if (o.filter && FILTER) ctx.filter = o.filter;
    ctx.translate(cx, cy); if (o.rot) ctx.rotate(o.rot); ctx.scale(o.sx || 1, o.sy || 1); ctx.drawImage(ART[n], sx, sy, sw, sh, -w / 2, -h / 2, w, h); ctx.restore();
    return {w, h};
  }
  function nine(n, x, y, w, h, cf = .16) {   // 九宫格：四角不变形，中间拉伸（托盘这种圆角容器用）
    const im = ART[n], [sx, sy, sw, sh] = srcOf(n), c = Math.min(sw, sh) * cf, d = Math.min(c * h / sh * 1.4, w / 3, h / 3);
    const xs = [sx, sx + c, sx + sw - c, sx + sw], ys = [sy, sy + c, sy + sh - c, sy + sh], X = [x, x + d, x + w - d, x + w], Y = [y, y + d, y + h - d, y + h];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) ctx.drawImage(im, xs[i], ys[j], xs[i + 1] - xs[i], ys[j + 1] - ys[j], X[i], Y[j], X[i + 1] - X[i], Y[j + 1] - Y[j]);
  }
  const FILTER = 'filter' in ctx;
  const fs = n => Math.max(9, n * LAY.u), inRect = (r, x, y, pad = 0) => r && x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
  const ptr = e => { const r = cv.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; }, rect = (x, y, w, h) => ({x: x, y: y, w: w, h: h, cx: x + w / 2, cy: y + h / 2});
  function fit() {  // ---- 布局：画布跟着窗口缩放；台面在下方约 44%，中间不画东西 ----
    const vw = Math.max(360, window.innerWidth || 1280), vh = Math.max(300, window.innerHeight || 720), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
    L.w = vw; L.h = vh; L.dpr = dpr; lay();
  }
  function lay() {
    const W = L.w, H = L.h, mx = Math.max(10, W * .012), mh = Math.max(6, H * .012), ph = H * (W>=760 && H>=480 ? .575 : .44), pw = W - mx * 2;
    const p = {x: mx, y: H - ph - mh, w: pw, h: ph};
    const fx = f => p.x + pw * f, fy = f => p.y + ph * f;
    LAY.panel = p; LAY.u = clamp(Math.min(pw / 1250, ph / 330), .8, 1.9);
    LAY.tray = rect(fx(.012),fy(.045),pw*.206,ph*.845);   // UI设计 12-04：托盘加高，9 种串每格上图下字不挤
    LAY.grillBox = {x: fx(.222), y: fy(.35), w: pw * .505, h: ph * .411};
    const slotW = LAY.grillBox.w * (SLOT_N > 6 ? .088 : .148), side = Math.min(slotW * (SLOT_N>6?2.12:1.63), ph * .402), cy0 = fy(.53);   // UI设计 12-04：串位放到烤网正中（原来悬在炉子上方），熟度条跟着在上面
    LAY.slotSide = side; LAY.slotCy = cy0; LAY.slots = [];
    const step = .80 / Math.max(1, SLOT_N - 1);                 // 第三阶段升级：加长炭炉 → 8 个串位，间距自动排
    for (let i = 0; i < SLOT_N; i++) { const cx = LAY.grillBox.x + LAY.grillBox.w * (.10 + i * step); LAY.slots.push({cx: cx, cy: cy0, x: cx - slotW / 2, y: cy0 - side * .56, w: slotW, h: side * .98}); }
    LAY.barH = Math.max(9, ph * .03); LAY.tagY = cy0 - side * .56 - Math.max(10, ph * .028);
    LAY.barY = LAY.tagY - LAY.barH - Math.max(9, ph * .026);
    LAY.trayItems = [];
    const n = kinds.length, cols = n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), iw = LAY.tray.w * .84 / cols, ih = LAY.tray.h * .66 / rows;   // UI设计 12-04：只排在托盘底板范围内（托盘有透视，前沿那圈不放）
    for (let i = 0; i < n; i++) { const c = i % cols, r = (i / cols) | 0, inRow = Math.min(cols, n - r * cols); LAY.trayItems.push(rect(LAY.tray.x + LAY.tray.w * .08 + c * iw + (cols - inRow) * iw / 2, LAY.tray.y + LAY.tray.h * .2 + r * ih, iw, ih)); }
    if(plate){const t=LAY.tray=rect(fx(.031),fy(.176),pw*.184,ph*.58); const w=t.w*.97/cols,h=t.h*.965/rows;LAY.trayItems=kinds.map((_,i)=>rect(t.x+t.w*.015+(i%cols)*w,t.y+t.h*.018+Math.floor(i/cols)*h,w,h));}
    LAY.sauce = rect(fx(.745), fy(.06), pw * .085, ph * .26); LAY.chili = rect(fx(.833), fy(.08), pw * .064, ph * .24); LAY.cumin=rect(fx(.912),fy(.08),pw*.064,ph*.24);
    LAY.bag = rect(fx(.735), fy(.43), pw * .11, ph * .36); LAY.trash = rect(fx(.86), fy(.45), pw * .095, ph * .34);
    if(plate){LAY.bag=rect(fx(.731),fy(.405),pw*.151,ph*.375);LAY.trash=rect(fx(.891),fy(.45),pw*.09,ph*.34)}
    const tw = clamp(W * .158, 190, 236), th = tw * .74, gx = Math.max(8, W * .008);
    LAY.ticketW = tw; LAY.ticketH = th;
    LAY.tickets = [0, 1, 2].map(i => rect(W * .012 + i * (tw + gx), H * .018, tw, th));
    const hw = clamp(W * .235, 252, 360);
    LAY.hud = rect(W - hw - Math.max(10, W * .012), H * .018, hw, 64 * LAY.u);
    LAY.banner = {cx: LAY.grillBox.x + LAY.grillBox.w * .5, y: fy(.938)};
  }
  const tutSeen = () => { try { return localStorage.getItem('xm.job.bbq.tut') === '1'; } catch (e) { return false; } };
  function startShift() {
    S.t = 0; S.ended = false; S.quit = false; S.orders = []; S.slots = Array(SLOT_N).fill(null); S.bag = [];
    S.drag = null; S.tool = null; S.oid = 0; S.nextAt = .8; S.served = 0; S.satisfied = 0; S.skew = 0;
    S.tips = 0; S.tipR = 0; S.reaction = null; S.note = ''; S.noteT = 0; S.fx = []; S.smoke = []; S.nextFlare = rnd(8, 13);
    S.flare = null; S.spawnSmoke = 0; S.bagPulse = 0; S.tutOn = !tutSeen();
    S.favorite = (opts.training ? 'student' : fx.regular());
    fx.reset(); fx.sfx('sizzle', 0); fx.planSpecials();          // 高峰期 / 特殊订单按这一班重新排
    q('.end').hidden = true; last = performance.now() / 1000;
    call(toast, '上班打卡', '一个班 ' + SHIFT + ' 秒：两面都烤到金黄，照订单刷酱撒辣，凑齐一单出餐');
  }
  function spawnOrder() {  // ---- 订单 ----
    const first = S.oid === 0, n = first ? 2 : clamp(Math.round(rnd(cfg.nmin, cfg.nmax)), cfg.nmin, cfg.nmax), items = [];
    for (let i = 0; i < n; i++) {
      let k, sauce, chili;
      if (first) { k = i === 0 ? 0 : 2; sauce = i === 0; chili = i === 0; }   // 第一单固定：鱿鱼刷酱撒辣 + 五花肉不刷不辣，给新手引导用
      else { k = (Math.random() * kinds.length) | 0; sauce = Math.random() < .55; chili = Math.random() < .5; if (k === 6) sauce = true; }   // 第三阶段新品：茄子固定刷酱（还要刷两遍）
      items.push({k: k, sauce: sauce, chili: chili, got: null});
    }
    const o = {id: ++S.oid, items: items, born: S.t, appear: 0, cid: fx.pickCustomer(), special: fx.specialFor(S.oid), limit: PATIENCE};
    if (o.special === 'regular') {                                 // 老顾客：固定的最爱 = 鱿鱼串刷酱撒辣 + 五花肉串不刷不辣
      o.cid = S.favorite; o.items = [{k: 0, sauce: true, chili: true, got: null}, {k: 2, sauce: false, chili: false, got: null}];
    }
    if (o.special === 'delivery') o.limit = 60;                    // 外卖单：45 秒内出餐 +¥5，超时小费减半
    if (o.special === 'big') {                                     // 大单：多一串，奖励 ×1.5
      o.items.push({k: (Math.random() * kinds.length) | 0, sauce: Math.random() < .5, chili: Math.random() < .5, got: null});
    }
    for(const it of o.items){
      if(it.k===6)it.sauce=true;
      it.cumin=!first && o.special!=='regular' && Math.random()<.32;
    }
    S.orders.push(o); S.nextAt = S.t + cfg.gap * (fx.rush ? .5 : 1) * rnd(.88, 1.12);   // 高峰期来客间隔减半
    call(onCustomer, {type: 'arrive', id: o.id, happy: true});
    call(toast, o.special ? '特殊订单' : '新客点单', '第 ' + o.id + ' 位：' + orderText(o) +
      (o.special === 'delivery' ? '（外卖，45 秒内要出）' : o.special === 'regular' ? '（老顾客又来了）' : o.special === 'big' ? '（大单，多一串）' : ''));
  }
  function loseOrder(o) {
    const lost = S.bag.filter(b => b.oid === o.id).length;
    S.bag = S.bag.filter(b => b.oid !== o.id); S.orders = S.orders.filter(x => x !== o);
    note('第 ' + o.id + ' 位客人等不及走了' + (lost ? '，盘里给他的串浪费了' : ''), true);
    fx.sfx('meh', .9); fx.combo.miss();
    call(onCustomer, {type: 'leave', id: o.id, happy: false}); call(toast, '客人走了', '第 ' + o.id + ' 位等超过 ' + PATIENCE + ' 秒');
  }
  function slotAt(x, y) { for (let i = 0; i < SLOT_N; i++) if (S.slots[i] && inRect(LAY.slots[i], x, y, 8)) return i; return -1; }  // ---- 烤炉上的串 ----
  function emptySlotNear(x, y) {
    let near = inRect(LAY.grillBox, x, y, 26);
    for (let i = 0; i < SLOT_N && !near; i++) near = inRect(LAY.slots[i], x, y, 8);
    if (!near) return -1;
    let best = -1, bd = 1e9;
    for (let i = 0; i < SLOT_N; i++) { if (S.slots[i]) continue; const d = Math.abs(LAY.slots[i].cx - x) + Math.abs(LAY.slots[i].cy - y) * .35; if (d < bd) { bd = d; best = i; } }
    return best;
  }
  function reserve(sk) {
    const busy=it=>S.slots.some(other=>other!==sk&&other?.reserved===it&&!isBurnt(other));
    for(const order of S.orders){
      const match=order.items.find(it=>it.k===sk.kind&&!it.got&&!busy(it));
      if(match){sk.reserved=match;sk.oid=order.id;return;}
    }
    sk.oid=null;sk.reserved=null;
  }
  function placeNew(k, i) { S.slots[i] = {kind: k, cumin:false, side: 0, p: [0, 0], sauce: false, chili: false, sauce2: false, flipped: false, warned: false, inT: .22}; reserve(S.slots[i]); S.drag = null; addFx(LAY.slots[i].cx, LAY.slots[i].cy, 'spark', 5); sizzle(i, 6); fx.sfx('sizzle_burst', .9); note('放上烤炉了：点串翻面，两面都要烤到金黄' + (k === 6 ? '；茄子要刷两遍酱' : '')); }
  function flip(i) {
    const sk = S.slots[i]; if (!sk) return;
    sk.side = sk.side ? 0 : 1; sk.flipped = true; sk.flipT = .32; sizzle(i, 4); fx.sfx('sizzle_burst', .8); addFx(LAY.slots[i].cx, LAY.slots[i].cy, 'spark', 4);
    note('翻面了：现在烤' + (sk.side ? '反面' : '正面') + '，两面都要金黄');
  }
  function applyTool(type, x, y) {
    const i = slotAt(x, y);
    if (i < 0) return note(type==='cumin'?'把孜然罐拖到烤串上再松手':type === 'sauce' ? '把刷子拖到烤炉上的串上再松手' : '把辣椒罐拖到烤炉上的串上再松手', true);
    const sk = S.slots[i];
    if (type==='cumin'){
      if(sk.cumin)return note('已经撒过孜然了',true);
      sk.cumin=true;sk.cuminAt=S.t;sk.cuminT=.59;sk.cuminSide=sk.side;fx.sfx('shake',.47);note('撒上孜然，香气出来了');return;
    }
    if (type === 'sauce') {
      if (sk.kind === 6) {                                 // 第三阶段新品：茄子要刷两遍酱
        if (!sk.sauce) sk.sauce = true;
        else if (!sk.sauce2) sk.sauce2 = true;
        else return note('茄子已经刷好两遍酱了', true);
        sk.sauceT = .8; sizzle(i, 5); fx.sfx('plop', .5); addFx(LAY.slots[i].cx, LAY.slots[i].cy, 'sauce', 4);
        note(sk.sauce2 ? '第二遍酱刷好了' : '刷上第一遍沙茶酱（茄子要两遍）'); return;
      }
      if (sk.sauce) return note('这串已经刷过沙茶酱了', true); sk.sauce = true; sk.sauceT = .8; sizzle(i, 5); fx.sfx('plop', .5); addFx(LAY.slots[i].cx, LAY.slots[i].cy, 'sauce', 4); note('刷上沙茶酱了');
    }
    else { if (sk.chili) return note('这串已经撒过辣椒了', true); sk.chili = true; sk.chiliT = .7; sk.chiliSide=sk.side; fx.sfx('chop', .45); note('撒上辣椒粉了'); }
  }
  function findTarget(sk) {
    const o=S.orders.find(v=>v.id===sk.oid);
    if(o && sk.reserved&&!sk.reserved.got) return {o,it:sk.reserved};
    reserve(sk);
    return sk.oid ? {o:S.orders.find(v=>v.id===sk.oid),it:sk.reserved} : null;
  }
  function bagSkewer(i) {
    const sk = S.slots[i]; if (!sk) return;
    if (isBurnt(sk)) return note('这串烤焦了，只能拖到垃圾桶', true);
    if (!isReady(sk)) return note('还有一面没熟，烤到两面金黄才能装盘',true);
    if (sk.kind === 6 && !sk.sauce2) return note('茄子要刷两遍酱才能装盘', true);   // 第三阶段新品
    const tg = findTarget(sk);
    if (!tg) return note('现在没有客人要「' + SKEWERS[sk.kind].name + '」，先留在炉上', true);
    const r0 = ratio(sk, 0), r1 = ratio(sk, 1), spotOn = Math.min(r0, r1) >= .85 && Math.max(r0, r1) <= 1.2;
    const sx = LAY.slots[i].cx, sy = LAY.slots[i].cy;
    tg.it.got = {cumin:!!sk.cumin,sauce: sk.sauce, chili: sk.chili, sauce2: !!sk.sauce2, p: [sk.p[0], sk.p[1]]};
    flyTo(sk, i, LAY.bag); S.slots[i] = null; S.bag.push({oid: tg.o.id, k: sk.kind,...tg.it.got,stamp:performance.now()}); S.drag = null; S.bagPulse = .5;
    addFx(LAY.bag.cx, LAY.bag.y + LAY.bag.h * .5, 'spark', 6);
    fx.sfx('seal', .7);
    if (spotOn) fx.perfect(sx, sy - 10 * LAY.u, '火候刚好！');
    if (!opts.training && S.tutOn) { S.tutOn = false; try { localStorage.setItem('xm.job.bbq.tut', '1'); } catch (e) { /* 存不了就下次再教 */ } }
    if (tg.o.items.every(it => it.got)) completeOrder(tg.o);
    else note('已装盘：第 ' + tg.o.id + ' 单还差 ' + tg.o.items.filter(it => !it.got).length + ' 串');
  }
  function trashSkewer(i) { if (!S.slots[i]) return; flyTo(S.slots[i], i, LAY.trash); S.slots[i] = null; S.drag = null; addFx(LAY.trash.cx, LAY.trash.y + LAY.trash.h * .55, 'puff', 10); fx.sfx('plop', .55); note('扔掉了'); }
  function completeOrder(o) {
    const errs = []; let lo = 9, hi = 0;
    o.items.forEach(it => {
      const g = it.got, t = SKEWERS[it.k].t;
      g.p.forEach(pv => { const q = pv / t; lo = Math.min(lo, q); hi = Math.max(hi, q); if (q < RAW) errs.push('有一面没烤熟'); });
      if (g.sauce !== it.sauce) errs.push(it.sauce ? '忘了刷沙茶酱' : '刷了客人不要的酱');
      if (it.k === 6 && !g.sauce2) errs.push('茄子要刷两遍酱');
      if(g.cumin!==!!it.cumin)errs.push(it.cumin?'少了孜然':'这串没点孜然');
      if (g.chili !== it.chili) errs.push(it.chili ? '忘了撒辣椒' : '撒了客人不要的辣椒');
    });
    const ok = !errs.length, wait = S.t - o.born;
    let mul = 1, bonus = 0, specNote = '';                         // 特殊订单：老顾客 ×2、大单 ×1.5、外卖准时 +¥5 / 超时减半
    if (o.special === 'regular') { mul *= 2; specNote = '（老顾客 ×2）'; }
    if (o.special === 'big') { mul *= 1.5; specNote = '（大单 ×1.5）'; }
    if (o.special === 'delivery') { if (wait <= 45) { bonus = 5; specNote = '（外卖准时 +¥5）'; } else { mul *= .5; specNote = '（外卖超时，小费减半）'; } }
    const tipRaw = ok ? 2 + (wait <= 30 ? 1 : 0) + (lo >= .85 && hi <= 1.2 ? 1 : 0) : 0;
    if (opts.training) {S.served++; if (ok) S.satisfied++; return;}
    const t0 = S.tips; // 每单只结算一次 S.tipR += ok ? fx.tip(tipRaw * mul) + bonus : 0; S.tips = Math.round(S.tipR * TIPK); const add = S.tips - t0;
    S.served++; if (ok) S.satisfied++;
    S.skew += o.items.length;
    S.orders = S.orders.filter(x => x !== o); S.bag = S.bag.filter(b => b.oid !== o.id);
    addFx(LAY.bag.cx, LAY.bag.y + LAY.bag.h * .4, ok ? 'spark' : 'puff', ok ? 16 : 8);
    fx.combo.hit(ok);
    if (ok) {
      fx.sfx('bell', .85); fx.sfx('happy', 1);
      const hd = LAY.hud;
      if (hd) fx.coins(LAY.bag.cx, LAY.bag.y + LAY.bag.h * .3, hd.x + hd.w * .5, hd.y + hd.h * .5, Math.max(1, Math.min(6, add || 1)));
      if (add) fx.float('+¥' + add, LAY.bag.cx, LAY.bag.y + LAY.bag.h * .1, '#ffd75e');
    } else fx.sfx('meh', 1);
    // 成品展示：屏幕中间放大半秒（熟串插画，没图就画代码串）+ 星星 + 客人评语，再飞向打包袋
    const hero = o.items[0], kd = SKEWERS[hero.k], doneIm = hasArt(kd.art + '_done') ? ART[kd.art + '_done'] : ART[kd.art];
    const words = ok ? (o.items.some(it=>it.cumin)?['孜然够香，外焦里嫩！']:['香得很！','两面火候刚好','再来十串']) : [errs[0]||'差点火候'];
    S.reaction={...o,ok,until:S.t+2.4,words:words[0]};
    const plated=o.items.map(v=>({k:v.k,...v.got}));
    fx.showcase({stars: ok ? (tipRaw >= 3 ? 3 : 2) : 1, comment: words[(Math.random() * words.length) | 0], toX: LAY.bag.cx, toY: LAY.bag.cy,
      draw: (c2, x2, y2, s2) => { if(plate)plate.dish(c2,x2,y2,s2*1.18,s2,plated);else if (doneIm) c2.drawImage(doneIm, x2 - s2 / 2, y2 - s2 / 2, s2, s2); else drawSkewerShape(hero.k, x2, y2, s2 * .8, 1, hero.sauce, hero.chili); }});
    note(ok ? '出餐！客人满意' + (add ? '，小费 +¥' + add : '') + specNote : '出餐了，客人不满意：' + errs[0], !ok);
    call(onCustomer, {type: 'served', id: o.id, happy: ok});
    call(toast, ok ? '客人满意' : '客人不满意', '第 ' + o.id + ' 位：' + (ok ? (add ? '小费 +¥' + add + specNote : '谢谢') : errs[0]));
  }
  function finishShift(quit) {  // ---- 结算：和摇奶茶面板一样，base/tipK 都生效，每班只回调一次 onEnd ----
    if (S.ended) return;
    S.ended = true; S.quit = !!quit; S.drag = null; S.tool = null;
    fx.sfx('sizzle', 0); fx.sfx('pour', 0);
    const base = quit ? 0 : BASE_, comm = S.skew * PER_SK, pay = base + comm;
    const rate = S.served ? S.satisfied / S.served : 0, stars = rate >= .85 ? 3 : rate >= .6 ? 2 : 1;
    const res = {pay: pay, tips: S.tips, stars: stars, served: S.served, skew: S.skew, quit: !!quit};   // skew：烤了几串（玩法设计 12-04：游戏里按串算提成）
    q('.stars').innerHTML = [0, 1, 2].map(i => '<i class="' + (i < stars ? 'on' : '') + '">' + (i < stars ? '★' : '☆') + '</i>').join('');
    q('.title').textContent = quit ? '提前下班' : '下班了';
    q('.sub').textContent = '烤了 ' + S.skew + ' 串 · 满意 ' + S.satisfied + ' 单 · 满意率 ' + Math.round(rate * 100) + '%';
    q('.r1').textContent = S.served + ' 单'; q('.r2').textContent = S.satisfied + ' 单';
    q('.r3').textContent = '¥' + base + (quit ? '（没上满班）' : ''); q('.r4').textContent = '¥' + comm; q('.r5').textContent = '¥' + S.tips;
    q('.rt').textContent = '¥' + (pay + S.tips); q('.end').hidden = false;
    call(onEnd, res);
  }
  function addFx(x, y, type, n) {  // ---- 特效 / 烟 / 窜火 ----
    const color = type === 'spark' ? '#ffcf5a' : type === 'puff' ? 'rgba(222,208,190,.9)' : type === 'sauce' ? 'rgba(150,60,20,.92)' : 'rgba(214,58,30,.92)';
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), sp = type === 'spark' ? rnd(40, 160) : rnd(20, 80);
      S.fx.push({x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (type === 'spark' ? 60 : 20), g: type === 'puff' ? 100 : 40, life: rnd(.3, .7), max: .7, type: type, color: color, size: rnd(2, 4)});
    }
  }
  // UI设计 12-04：滋滋声的画面——串上冒白烟、迸油星；装盘 / 扔掉时串沿弧线飞过去
  function sizzle(i, n) {
    const r = LAY.slots[i]; if (!r) return;
    for (let k = 0; k < n; k++) S.fx.push({x: r.cx + rnd(-r.w * .3, r.w * .3), y: r.cy + rnd(-r.h * .2, r.h * .25), vx: rnd(-70, 70), vy: rnd(-150, -60), g: 260, life: rnd(.25, .5), max: .5, type: 'oil', color: Math.random() < .5 ? '#ffd27a' : '#ffb04a', size: rnd(1.2, 2.4)});
  }
  function flyTo(sk, i, dst) {
    const r = LAY.slots[i], d = S.drag && S.drag.kind === 'move' && S.drag.i === i ? S.drag : null;
    S.fx.push({type: 'fly', kind: sk.kind, sauce: sk.sauce, chili: sk.chili, done: Math.max(ratio(sk, 0), ratio(sk, 1)) >= RAW * .8, x0: d ? d.x - d.dx : r.cx, y0: d ? d.y - d.dy : r.cy, x1: dst.cx, y1: dst.y + dst.h * .35, x: 0, y: 0, vx: 0, vy: 0, g: 0, life: .42, max: .42, size: 1});
  }
  function startFlare() {
    const slot = (Math.random() * SLOT_N) | 0;
    S.flare = {slot: slot, until: S.t + 2.4};
    addFx(LAY.slots[slot].cx, LAY.grillBox.y + LAY.grillBox.h * .3, 'spark', 12);
    fx.sfx('sizzle_burst', 1);
    note('炭火窜火！旁边的串熟得快，小心别烤焦', true); call(toast, '炭火窜火', '炉火突然变大，附近的串熟得更快');
  }
  function spawnSmoke(dt) {
    S.spawnSmoke -= dt;
    if (S.spawnSmoke > 0) return;
    S.spawnSmoke = rnd(.04, .09);
    const gb = LAY.grillBox;
    S.smoke.push({x: gb.x + gb.w * rnd(.06, .94), y: gb.y + gb.h * .32, vy: rnd(-36, -16), ph: rnd(0, 6), r: Math.max(5, gb.h * (.05 + Math.random() * .04)), life: rnd(1.1, 1.9), max: 1.9});
    if (S.smoke.length > 90) S.smoke.shift();
  }
  function update(dt) {  // ---- 更新 ----
    S.dt = dt;
    for(const sk of S.slots)if(sk){
      for(const key of ['inT','flipT','sauceT','chiliT','cuminT'])if(sk[key]>0)sk[key]=Math.max(0,sk[key]-dt);
      const visible=.76*ratio(sk,1-sk.side)+.24*ratio(sk,sk.side);
      const cur=sk.doneK||0,d=(visible>=RAW*.8?1:0)-cur;
      sk.doneK=cur+Math.sign(d)*Math.min(Math.abs(d),dt/.2);
    }
    fx.update(dt);
    if (!S.ended) { fx.countdown(SHIFT - S.t); if(!opts.training) fx.clock(S.t); }    // 高峰期（第 60~90 秒）：横幅、节拍、小费翻倍
    {                                                     // 炉上还有串就一直「滋——」，串越多越响，窜火时更旺
      const nOn = S.slots.reduce((a, sk) => a + (sk ? 1 : 0), 0);
      fx.sfx('sizzle', !S.ended && nOn ? Math.min(.58, .16 + nOn * .055 + (S.flare ? .12 : 0)) : 0);
    }
    if (!S.ended) { if(!opts.training)S.t += dt; if (S.t >= SHIFT) { S.t = SHIFT; finishShift(false); } }
    if (!S.ended) {
      if (S.orders.length < cfg.max && S.t >= S.nextAt) spawnOrder();
      for (let i = S.orders.length - 1; i >= 0; i--) if (S.t - S.orders[i].born >= (S.orders[i].limit || PATIENCE)) loseOrder(S.orders[i]);
      for (let i = 0; i < SLOT_N; i++) {
        const sk = S.slots[i]; if (!sk) continue;
        const boost = S.flare && Math.abs(i - S.flare.slot) <= 1 ? 2 : 1;
        if (!opts.training || ratio(sk,sk.side)<1) sk.p[sk.side] = Math.min(SKEWERS[sk.kind].t * (SHOW + .5), sk.p[sk.side] + dt * boost);
        if (isBurnt(sk) && !sk.warned) { sk.warned = true; note('有串烤焦了！只能拖到垃圾桶', true); fx.sfx('meh', .7); }
      }
      for (let i = 0; i < SLOT_N; i++) {   // 烤炉上每串：滋滋冒烟、迸油星；焦了冒黑烟
        const sk = S.slots[i]; if (!sk) continue; const r = LAY.slots[i], burnt = isBurnt(sk);
        if (Math.random() < dt * (burnt ? 9 : 4)) S.smoke.push({x: r.cx + rnd(-r.w * .25, r.w * .25), y: r.cy - r.h * .1, vy: rnd(-46, -24), ph: rnd(0, 6), r: Math.max(5, r.w * (burnt ? .22 : .14)), life: rnd(.9, 1.5), max: 1.5, dark: burnt});
        if (!burnt && Math.random() < dt * 3.5) sizzle(i, 1);
      }
      if (!S.flare) { if (S.t >= S.nextFlare) startFlare(); }
      else if (S.t >= S.flare.until) { S.flare = null; S.nextFlare = S.t + rnd(9, 16); }
      spawnSmoke(dt);
    }
    for (let i = S.fx.length - 1; i >= 0; i--) {
      const f = S.fx[i]; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += f.g * dt; f.life -= dt;
      if (f.life <= 0) S.fx.splice(i, 1);
    }
    for (let i = S.smoke.length - 1; i >= 0; i--) {
      const s = S.smoke[i]; s.y += s.vy * dt; s.x += Math.sin(S.t * 1.6 + s.ph) * 8 * dt; s.life -= dt; s.r += dt * 9;
      if (s.life <= 0) S.smoke.splice(i, 1);
    }
    S.noteT = Math.max(0, S.noteT - dt); S.bagPulse = Math.max(0, S.bagPulse - dt);
  }
  function drawBackdrop() {  // ---- 画：夜市场景底（只有独立模式画；场景模式全透明）----
    if (artState === 1) {   // UI设计 12-04：夜空 + 远处暖光虚化 + 一串彩灯，像站在曾厝垵夜市摊位后面
      const w = L.w, h = L.h, g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0d1230'); g.addColorStop(.45, '#251a3a'); g.addColorStop(.7, '#3d2230'); g.addColorStop(1, '#1a0f10');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      if (hasArt('bg_stall')) {
        // 延续木摊背后的市集街景，暗化远景让人物和小票更清晰。
        const stall=ART.bg_stall;
        ctx.save();ctx.globalAlpha=.55;
        ctx.drawImage(stall,stall.width*.09,0,stall.width*.82,stall.height*.148,0,0,w,LAY.panel.y+4);
        ctx.restore();
      }
      const hz = ctx.createRadialGradient(w * .5, h * .55, 0, w * .5, h * .55, w * .6); hz.addColorStop(0, 'rgba(255,150,70,.22)'); hz.addColorStop(1, 'rgba(255,120,60,0)');
      ctx.fillStyle = hz; ctx.fillRect(0, 0, w, h);
      for (const b of BOKEH) {   // 远处的摊灯、霓虹：虚化光斑，慢慢明暗
        const x = w * b.x, y = h * b.y, r = Math.max(w, h) * b.r, a = .28 + .14 * Math.sin(S.t * .9 + b.ph);
        const bg = ctx.createRadialGradient(x, y, 0, x, y, r); bg.addColorStop(0, `rgba(${b.c},${a})`); bg.addColorStop(.55, `rgba(${b.c},${a * .55})`); bg.addColorStop(1, `rgba(${b.c},0)`);
        ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
      ctx.fillStyle = 'rgba(12,8,14,.55)';   // 远处摊棚剪影
      for (let i = 0; i < 9; i++) { const x0 = w * (i / 9) - 10, ww = w / 9 + 20, top = h * (.43 + ((i * 37) % 7) * .012); ctx.beginPath(); ctx.moveTo(x0, h * .6); ctx.lineTo(x0, top + 14); ctx.lineTo(x0 + ww / 2, top); ctx.lineTo(x0 + ww, top + 14); ctx.lineTo(x0 + ww, h * .6); ctx.fill(); }
      ctx.strokeStyle = 'rgba(40,30,30,.8)'; ctx.lineWidth = 1.2; ctx.beginPath();   // 一串彩灯
      for (let x = 0; x <= w; x += 8) { const y = h * .05 + Math.sin(x / w * Math.PI) * h * .06; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
      for (let i = 0; i < 22; i++) { const x = w * (i + .5) / 22, y = h * .05 + Math.sin(x / w * Math.PI) * h * .06 + 5, on = .6 + .4 * Math.sin(S.t * 2 + i * 1.9);
        const c = ['255,214,120', '255,120,90', '140,210,255', '255,180,80'][i % 4], lg = ctx.createRadialGradient(x, y, 0, x, y, 14); lg.addColorStop(0, `rgba(${c},${.9 * on})`); lg.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x, y, 14, 0, TAU); ctx.fill(); ctx.fillStyle = `rgba(${c},${on})`; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill(); }
      return;
    }
    const w = L.w, h = L.h, g = ctx.createRadialGradient(w * .5, h * .22, 0, w * .5, h * .34, Math.max(w, h) * .82);
    g.addColorStop(0, '#3a2416'); g.addColorStop(.55, '#1d120c'); g.addColorStop(1, '#0a0604');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.globalAlpha = .16;
    const cols = ['#ffb649', '#f07a3a', '#ffe0a8', '#d95f2a'];
    for (let i = 0; i < 14; i++) { ctx.fillStyle = cols[i % 4]; ctx.beginPath(); ctx.arc(w * (.06 + (i * 67) % 90 / 100 * .88), h * (.08 + (i % 4) * .075), Math.max(10, h * .022), 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  // 排队和小票使用同一个顾客与订单。出餐后留一会儿，让玩家看见表情和评价。
  function drawQueue(){
    const p=LAY.panel, W=L.w, H=L.h;
    const leaving=S.reaction&&S.t<S.reaction.until?S.reaction:null;
    const guests=leaving?[leaving,...S.orders]:S.orders;
    const n=Math.min(guests.length,3);
    const size=Math.min(p.y*.849,W*(n>2?.146:.205));
    const center=n===3?.697:n===2?.584:.465;
    const pitch=Math.min(size*.984,W*.175);
    if(!scene&&W>680){
      // 暖灯照着摊檐，短流苏随夜风偏转。
      for(const [i,x] of [.245,.29,.823,.875,.927].entries()){
        const y=p.y*(i%2?.635:.508), r=Math.min(32,W*.021);
        ctx.save();
        ctx.strokeStyle='#482017';ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(x*W,0);ctx.lineTo(x*W,y);ctx.stroke();
        ctx.translate(x*W,y);ctx.rotate(.054*Math.sin(i+S.t*1.6));
        const light=ctx.createRadialGradient(0,0,r*.21,0,0,r*2.8);
        light.addColorStop(0,'#fb842c99');light.addColorStop(1,'#f8631300');
        ctx.fillStyle=light;ctx.fillRect(-3*r,-3*r,r*6,r*6);
        ctx.fillStyle='#723528';rr(-r*.55,-r*1.34,r*1.1,r*2.68,3);ctx.fill();
        const grad=ctx.createRadialGradient(-r*.29,-r*.28,1,0,0,r*1.26);
        grad.addColorStop(0,'#ffd986');grad.addColorStop(.55,'#fd7833');grad.addColorStop(1,'#9d231a');
        ctx.fillStyle=grad;ctx.beginPath();ctx.ellipse(0,0,r,r*1.2,0,0,TAU);ctx.fill();
        ctx.strokeStyle='#ffc98291';ctx.lineWidth=1;
        for(let k=-2;k<=2;k++){
          ctx.beginPath();ctx.ellipse(0,k*r*.36,r*Math.sqrt(1-k*k*.091),r*.109,0,0,Math.PI);ctx.stroke();
        }
        ctx.fillStyle='#be4a27';ctx.fillRect(-r*.088,r*1.33,r*.176,r*.62);ctx.restore();
      }
    }
    if(!n||W<640||H<420)return;
    for(let i=n-1;i>=0;i--){
      const o=guests[i], active=o!==leaving, patience=1-(S.t-o.born)/o.limit;
      const mood=active?(patience<.3?'angry':'calm'):o.ok?'happy':'angry';
      const art=fx.art('customers','cus_'+o.cid+'_'+mood)||fx.art('customers','cus_'+o.cid+'_calm');
      if(!art)continue;
      const enter=clamp((S.t-o.born)*3,0,1), exit=active?0:clamp(1-(o.until-S.t)*2.5,0,1);
      const x=W*center+(i-(n-1)*.5)*pitch-exit*size*.47;
      const s=size*(i?.90:1), y=p.y+.107*s+(1-enter)*s*.44+Math.sin(S.t*2.7+i)*s*.011;
      ctx.save();ctx.globalAlpha=enter*(1-exit);
      ctx.shadowColor='#150a0966';ctx.shadowBlur=16;ctx.shadowOffsetY=8;
      ctx.drawImage(art,x-s*.5,y-s,s,s);
      ctx.shadowBlur=0;ctx.shadowOffsetY=0;
      if(i===0){
        const item=o.items.find(it=>!it.got)||o.items[0];
        const order=SKEWERS[item.k].name+(item.cumin?'加孜然':item.chili?(item.sauce?'刷酱，加辣':'不刷酱，加辣'):item.sauce?'刷酱，不辣':'不刷酱，不辣');
        const line=active?(patience<.3?'还要等多久呀？':order):o.words;
        const font=fs(14), bw=Math.min(W*.222,(line.length+2)*font),bh=font*2.47;
        const bx=n>1?x-s*.36-bw:x+s*.38, by=y-s*.555-bh;
        const bottom=LAY.tickets[Math.min(2,S.orders.length-1)];
        if(!bottom||bx>bottom.x+bottom.w||by>bottom.y+bottom.h){
          ctx.fillStyle='#ffefd5';rr(bx,by,bw,bh,bh*.42);ctx.fill();
          const tail=n>1?bx+bw*.88:bx+bw*.12;
          ctx.beginPath();ctx.moveTo(tail-8,by+bh-2);ctx.lineTo(tail+(n>1?9:-9),by+bh+10);ctx.lineTo(tail+8,by+bh-2);ctx.fill();
          txt(line,bx+bw*.5,by+bh*.52,Math.min(font,(bw-12)/line.length),'#623217','center',900);
        }
      }
      tag(ctx,x-s*.312,y-s*.216,'#'+o.id,ticketInk(o.id),fs(13),s*.33);
      ctx.restore();
    }
  }
  function drawPanel() {  // ---- 画：摊位台面 ----
    const p = LAY.panel, rad = Math.min(p.h * .09, 30);
    ctx.save(); ctx.shadowColor = 'rgba(16,7,2,.5)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
    const g = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
    g.addColorStop(0, 'rgba(116,71,38,.97)'); g.addColorStop(.5, 'rgba(90,52,28,.97)'); g.addColorStop(1, 'rgba(60,34,17,.98)');
    ctx.fillStyle = g; rr(p.x, p.y, p.w, p.h, rad); ctx.fill(); ctx.restore();
    ctx.save(); rr(p.x, p.y, p.w, p.h, rad); ctx.clip();
    if (hasArt('bg_stall')) {
      const im = ART.bg_stall, s = Math.max(p.w / im.width, p.h / im.height);
      ctx.globalAlpha = .98; ctx.drawImage(im, p.x + p.w / 2 - im.width * s / 2, p.y + p.h / 2 - im.height * s / 2, im.width * s, im.height * s); ctx.globalAlpha = 1;
    } else {
      ctx.strokeStyle = 'rgba(0,0,0,.16)'; ctx.lineWidth = 1;
      for (let y = p.y + p.h * .07; y < p.y + p.h; y += Math.max(14, p.h * .095)) { ctx.beginPath(); ctx.moveTo(p.x, y); ctx.lineTo(p.x + p.w, y); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,200,120,.07)'; ctx.fillRect(p.x, p.y, p.w, p.h * .2);
      for (let x = p.x + 18; x < p.x + p.w - 12; x += Math.max(28, p.w * .048)) {
        const gl = .5 + .5 * Math.sin(S.t * 2.2 + x * .03);
        ctx.strokeStyle = 'rgba(50,25,10,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, p.y + p.h * .012); ctx.lineTo(x, p.y + p.h * .035); ctx.stroke();
        ctx.fillStyle = 'rgba(255,214,125,' + (.35 + gl * .5) + ')'; ctx.beginPath(); ctx.arc(x, p.y + p.h * .05, Math.max(2, p.h * .0085), 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(255,215,150,.32)'; ctx.lineWidth = 2; rr(p.x + 1, p.y + 1, p.w - 2, p.h - 2, rad); ctx.stroke(); ctx.restore();
    lab('曾厝垵 · 烤串摊', p.x + p.w * .5, p.y + p.h * .035, fs(11), 'rgba(255,226,176,.55)');
  }
  function drawTray() {  // ---- 画：左边生串托盘 ----
    const t = LAY.tray, u = LAY.u;
    if(plate){plate.tray(ctx,LAY,S,L.dpr);tag(ctx,t.cx,t.y-17*u,"备料  ·  橙标为待烤数量","#563924",fs(11),t.w);return;}
    if (!hasArt('tray')) {
      ctx.save(); const g = ctx.createLinearGradient(0, t.y, 0, t.y + t.h);
      g.addColorStop(0, '#cfd6d8'); g.addColorStop(.5, '#aeb8bc'); g.addColorStop(1, '#8b969c');
      ctx.fillStyle = g; rr(t.x, t.y, t.w, t.h, 14 * u); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; rr(t.x + 2, t.y + 2, t.w - 4, t.h - 4, 12 * u); ctx.stroke();
      ctx.fillStyle = 'rgba(60,72,78,.32)'; rr(t.x + t.w * .03, t.y + t.h * .03, t.w * .94, t.h * .94, 11 * u); ctx.fill(); ctx.restore();
    } else nine('tray', t.x, t.y, t.w, t.h);   // UI设计 12-04：九宫格，圆角不再被拉变形
    for (let i = 0; i < kinds.length; i++) {
      const r = LAY.trayItems[i], s = Math.min(r.w * .8, r.h * .74), icy = r.y + r.h * .4;   // 每格上部 ~75% 放串，下面一行写名字
      if (hasArt(SKEWERS[i].art)) { const hov = S.drag && S.drag.kind === 'new' && S.drag.k === i; art(SKEWERS[i].art, r.cx - s / 2, icy - s / 2 - (hov ? 4 : 0), s, s); }
      else drawSkewerShape(i, r.cx, r.cy, s, 0, false, false);
      lab(SKEWERS[i].name, r.cx, r.y + r.h * .9, fs(10), 'rgba(255,240,214,.98)');
    }
    lab('生串托盘 · 拖一串到烤炉', t.cx, t.y + t.h * .035, fs(9.5), 'rgba(255,233,194,.6)');
  }
  function drawGrill() {  // ---- 画：中间长条炭烤炉（炭火发红、冒烟、6 个串位；第三阶段升级后 8 个）----
    const gb = LAY.grillBox, u = LAY.u, cx = gb.x + gb.w * .5, cy = gb.y + gb.h * .5;
    const longArt = hasUp('grill_long') ? fx.art('upgrade', 'up_grill') : null;   // 加长炭炉插画（到了就盖在炉子上）
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, gb.w * .62);
    glow.addColorStop(0, 'rgba(255,96,26,' + (.14 + .05 * Math.sin(S.t * 2.6)) + ')'); glow.addColorStop(1, 'rgba(255,70,10,0)');
    ctx.save(); ctx.fillStyle = glow; ctx.fillRect(gb.x - gb.w * .2, gb.y - gb.h * 1.2, gb.w * 1.4, gb.h * 3.2); ctx.restore();
    let spatial=false;
    if(grill){
      try{spatial=grill.draw(ctx,S,LAY,L.dpr);}
      catch(e){console.warn('烤台回退到插画',e);grill.dispose();grill=null}
    }
    if(!spatial)drawStove(gb,u,longArt);
    drawSmoke(spatial);
    if(!spatial)drawFlare();
    drawSlots(spatial);
  }
  function drawStove(gb,u,longArt) {
    if (hasArt('grill')) {   // UI设计 12-04：两头保留、中间那段平铺（原来整张拉成长条会变形），再叠一层呼吸的炭火光
      const im = ART.grill, [sx, sy, sw, sh] = srcOf('grill'), k = gb.h * 1.08 / sh, dh = sh * k, dy = gb.y + gb.h * .5 - dh / 2;
      const lw = sw * .28, mw = sw * .44, L0 = lw * k, M0 = mw * k, R0 = lw * k, n = Math.max(1, Math.round((gb.w - L0 - R0) / M0)), mstep = (gb.w - L0 - R0) / n;
      ctx.drawImage(im, sx, sy, lw, sh, gb.x, dy, L0, dh);
      for (let i = 0; i < n; i++) ctx.drawImage(im, sx + lw, sy, mw, sh, gb.x + L0 + i * mstep, dy, mstep + .6, dh);
      ctx.drawImage(im, sx + sw - lw, sy, lw, sh, gb.x + gb.w - R0, dy, R0, dh);
      const bed = {x: gb.x + gb.w * .05, y: dy + dh * .4, w: gb.w * .9, h: dh * .2}, br = .55 + .45 * Math.sin(S.t * 1.4);   // 炭火呼吸
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const c of COALS) { const x = bed.x + bed.w * c.x, y = bed.y + bed.h * c.y, r = bed.h * (1.1 + c.r * 6) * (.8 + .2 * Math.sin(S.t * 2.3 + c.ph)), a = (.10 + .12 * br) * (.7 + .3 * Math.sin(S.t * 3.1 + c.ph));
        const cg = ctx.createRadialGradient(x, y, 0, x, y, r); cg.addColorStop(0, `rgba(255,120,40,${a})`); cg.addColorStop(1, 'rgba(255,60,10,0)'); ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
      ctx.restore();
      const og = ctx.createLinearGradient(0, dy, 0, dy - gb.h * 1.2); og.addColorStop(0, `rgba(255,120,40,${.10 + .08 * br})`); og.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = og; ctx.fillRect(gb.x + gb.w * .04, dy - gb.h * 1.2, gb.w * .92, gb.h * 1.2);
    } else {
      const body = ctx.createLinearGradient(0, gb.y, 0, gb.y + gb.h);
      body.addColorStop(0, '#3d3633'); body.addColorStop(.45, '#262120'); body.addColorStop(1, '#161110');
      ctx.save(); ctx.fillStyle = body; rr(gb.x, gb.y, gb.w, gb.h, Math.min(18, gb.h * .16)); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 2; rr(gb.x, gb.y, gb.w, gb.h, Math.min(18, gb.h * .16)); ctx.stroke(); ctx.restore();
      const bed = {x: gb.x + gb.w * .025, y: gb.y + gb.h * .3, w: gb.w * .95, h: gb.h * .5};
      ctx.save(); rr(bed.x, bed.y, bed.w, bed.h, Math.min(12, bed.h * .25)); ctx.clip();
      ctx.fillStyle = '#1a0d08'; ctx.fillRect(bed.x, bed.y, bed.w, bed.h);
      for (const c of COALS) {
        const x = bed.x + bed.w * c.x, y = bed.y + bed.h * (.18 + c.y * .64), rad = bed.h * c.r * (.85 + .15 * Math.sin(S.t * 2.4 + c.ph));
        const cg = ctx.createRadialGradient(x, y, 0, x, y, rad * 1.9);
        cg.addColorStop(0, 'rgba(255,150,50,' + (.5 + .28 * Math.sin(S.t * 3 + c.ph)) + ')');
        cg.addColorStop(.5, 'rgba(214,58,14,.5)'); cg.addColorStop(1, 'rgba(110,20,6,0)');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(x, y, rad * 1.9, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,' + (140 + ((c.ph * 30) | 0) % 70) + ',60,' + (.45 + .35 * Math.sin(S.t * 2.7 + c.ph)) + ')';
        ctx.beginPath(); ctx.arc(x, y, rad * .6, 0, TAU); ctx.fill();
      }
      ctx.restore();
      ctx.save(); ctx.strokeStyle = 'rgba(150,145,138,.55)'; ctx.lineWidth = Math.max(1.4, 1.8 * u);
      for (let i = 1; i < 18; i++) { const x = gb.x + gb.w * i / 18; ctx.beginPath(); ctx.moveTo(x, gb.y + gb.h * .1); ctx.lineTo(x, gb.y + gb.h * .92); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(185,180,172,.7)'; ctx.lineWidth = Math.max(2, 2.4 * u);
      ctx.beginPath(); ctx.moveTo(gb.x + gb.w * .01, gb.y + gb.h * .13); ctx.lineTo(gb.x + gb.w * .99, gb.y + gb.h * .13); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(gb.x + gb.w * .01, gb.y + gb.h * .9); ctx.lineTo(gb.x + gb.w * .99, gb.y + gb.h * .9); ctx.stroke(); ctx.restore();
    }
    if (longArt) {                                          // 第三阶段升级：加长炭炉
      const k2 = Math.max(gb.w * 1.04 / longArt.width, gb.h * 1.12 / longArt.height);
      ctx.drawImage(longArt, gb.x + gb.w / 2 - longArt.width * k2 / 2, gb.y + gb.h / 2 - longArt.height * k2 / 2, longArt.width * k2, longArt.height * k2);
    }
  }
  function drawSmoke(spatial){
    ctx.save();if(spatial)ctx.globalAlpha=.58;
    for (const s of S.smoke) {
      const a = clamp(s.life / s.max, 0, 1) * (s.dark ? .75 : .55), g2 = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      if (s.dark) { g2.addColorStop(0, 'rgba(40,32,28,' + a + ')'); g2.addColorStop(1, 'rgba(30,24,20,0)'); }   // 焦了：黑烟
      else { g2.addColorStop(0, 'rgba(238,231,218,' + a + ')'); g2.addColorStop(1, 'rgba(220,212,200,0)'); }
      ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function drawSlots(spatial){
    for (let i = 0; i < SLOT_N; i++) if (!S.slots[i]) {
      const r = LAY.slots[i], hw = spatial?Math.min(r.w*.52,LAY.slotSide*.27):LAY.slotSide*.5;
      ctx.save(); ctx.strokeStyle = 'rgba(255,224,170,.14)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]);
      rr(r.cx - hw * .82, r.cy - LAY.slotSide*.49, hw * 1.64, LAY.slotSide*.95, Math.min(hw*.7,10 * LAY.u)); ctx.stroke(); ctx.restore();
    }
    for (let i = 0; i < SLOT_N; i++) {
      const sk = S.slots[i];
      if (!sk || (S.drag && S.drag.kind === 'move' && S.drag.i === i)) continue;
      if(spatial)drawCondimentBadges(sk,LAY.slots[i].cx,LAY.slots[i].cy,LAY.slotSide);
      else drawSkewerAt(sk, LAY.slots[i].cx, LAY.slots[i].cy, LAY.slotSide);
    }
    for (let i = 0; i < SLOT_N; i++) if (S.slots[i]) {
      drawBars(i);
      const sk=S.slots[i], r=LAY.slots[i];
      if(!sk.oid || !S.orders.some(o=>o.id===sk.oid))reserve(sk);
      if(sk.cumin&&!spatial){
        ctx.save();ctx.fillStyle='#d99b34';
        for(let j=0;j<20;j++){
          const fall=Math.max(0,1-(S.t-sk.cuminAt)*2.3+j*.01);
          ctx.beginPath();ctx.ellipse(r.cx+Math.cos(j*8)*r.w*.13,r.cy+Math.sin(j*2)*r.h*.29-fall*r.h,2.2,1,j,0,TAU);ctx.fill();
        }ctx.restore();
      }
      const q=ratio(sk,sk.side),want=sk.reserved;
      let action=isBurnt(sk)?'已焦':q>=RAW&&!isReady(sk)?'翻面':q<RAW?'烤'+(sk.side?'反':'正')+'面':
        want?.sauce&&(!sk.sauce||(sk.kind===6&&!sk.sauce2))?'刷酱':
        want?.chili&&!sk.chili?'撒辣':want?.cumin&&!sk.cumin?'孜然':'装盘';
      const danger=q>=1.15||isBurnt(sk);
      if(danger&&!sk.warnedSoon){fx.sfx('bell',.48);sk.warnedSoon=true;}
      if(q<1)sk.warnedSoon=false;
      tag(ctx,r.cx,LAY.barY-14-(danger?Math.abs(Math.sin(S.t*8))*4:0),action,
        danger?'#b32216':q>=RAW?'#187458':'#5e3c2b',fs(11),r.w+3);
      if(sk.oid)tag(ctx,r.cx,r.cy+r.h*.55,'#'+sk.oid,ticketInk(sk.oid),fs(10),r.w);
    }
  }
  function drawFlare() {
    const f = S.flare; if (!f) return;
    const r = LAY.slots[f.slot], gb = LAY.grillBox, x = r.cx, y = gb.y + gb.h * .46, age = S.t - (f.until - 2.4);
    const rise = age < .25 ? age / .25 * 1.6 : age < .6 ? 1.6 - (age - .25) / .35 * .6 : f.until - S.t < .4 ? Math.max(0, (f.until - S.t) / .4) : 1;   // 窜火：先猛地蹿高再回落
    const g = ctx.createRadialGradient(x, y, 0, x, y, gb.w * .15);
    g.addColorStop(0, 'rgba(255,170,60,.5)'); g.addColorStop(1, 'rgba(255,80,10,0)');
    ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, gb.w * .15, 0, TAU); ctx.fill(); ctx.restore();
    for (let i = 0; i < 6; i++) {
      const ph = S.t * 7 + i * 1.7, hh = gb.h * (.3 + .32 * Math.abs(Math.sin(ph))) * rise, w = gb.w * .022 * (1 + .4 * Math.sin(ph * 1.3));
      const fx0 = x + (i - 2.5) * gb.w * .018 + Math.sin(ph) * gb.w * .006;
      const fg = ctx.createLinearGradient(0, y, 0, y - hh);
      fg.addColorStop(0, 'rgba(255,222,92,.95)'); fg.addColorStop(.5, 'rgba(255,132,30,.85)'); fg.addColorStop(1, 'rgba(255,60,10,0)');
      ctx.save(); ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(fx0 - w, y);
      const sway=w*Math.sin(ph*.78);
      ctx.bezierCurveTo(fx0-w*1.9,y-hh*.34,fx0+sway,y-hh*.46,fx0+sway*.7,y-hh);
      ctx.bezierCurveTo(fx0+w*.5+sway,y-hh*.61,fx0+w*1.3,y-hh*.33,fx0+w,y);
      ctx.quadraticCurveTo(fx0,y+w*.91,fx0-w,y);
      ctx.fill(); ctx.restore();
    }
  }
  function drawSauceOn(cx, cy, s) {  // ---- 画：一串（有插画用插画，没有用代码形状；酱、辣、焦都叠上去）----
    ctx.save(); ctx.globalAlpha = .55; ctx.strokeStyle = '#8a3610'; ctx.lineWidth = Math.max(2.2, s * .045); ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const yy = cy - s * .16 + i * s * .16; ctx.beginPath(); ctx.moveTo(cx - s * .16, yy); ctx.quadraticCurveTo(cx, yy - s * .05, cx + s * .16, yy + s * .02); ctx.stroke(); }
    ctx.restore();
  }
  function drawChiliOn(cx, cy, s) {
    ctx.save(); ctx.fillStyle = '#d63a1e';
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(cx - s * .16 + (i % 3) * s * .14, cy - s * .2 + ((i / 3) | 0) * s * .16, Math.max(1.2, s * .018), 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  function badge(x, y, t, bg) {
    const w = fs(13), h = fs(12);
    ctx.save(); ctx.fillStyle = bg; rr(x - w / 2, y - h / 2, w, h, h * .3); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,210,.7)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    ctx.save();ctx.textBaseline='middle';txt(t, x, y + LAY.u*.3, fs(9), '#fff3dc', 'center', 900);ctx.restore();
  }
  function drawSkewerAt(sk, cx, cy, s) {
    const kd = SKEWERS[sk.kind], kmax = .76*ratio(sk,1-sk.side)+.24*ratio(sk,sk.side);
    const fp = sk.flipT > 0 ? 1 - sk.flipT / .32 : 1, sxk = sk.flipT > 0 ? Math.max(.06, Math.abs(Math.cos(fp * Math.PI))) : 1, lift = sk.flipT > 0 ? Math.sin(fp * Math.PI) * s * .12 : 0;
    ctx.save();
    ctx.translate(cx+s*.039,cy+s*.042);ctx.scale(.32*s,.54*s);
    const shadow=ctx.createRadialGradient(0,0,.02,0,0,1);
    shadow.addColorStop(0,'#250c03ac');shadow.addColorStop(.55,'#250c0374');shadow.addColorStop(1,'#250c0300');
    ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
    const drop = sk.inT > 0 ? sk.inT / .22 : 0; cy = cy - lift - drop * s * .18;
    const pop = 1 + Math.sin(sk.doneK * Math.PI) * .07 * (sk.doneK < 1 ? 1 : 0), sc = (1 + drop * .12) * pop;
    if (isReady(sk) && !isBurnt(sk)) {
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, s * .72);
      g.addColorStop(0, 'rgba(255,202,80,' + (.16 + .1 * Math.sin(S.t * 6)) + ')'); g.addColorStop(1, 'rgba(255,170,40,0)');
      ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, s * .72, 0, TAU); ctx.fill(); ctx.restore();
    }
    const doneA = kd.art + '_done';
    if (hasArt(kd.art) || hasArt(doneA)) {
      // 生图 → 熟图：0.2 秒淡入 + 轻微缩放（鸡翅、鱿鱼的熟图本来就大一圈）；翻面是横向压扁再展开；焦了整串变暗
      const burnK = kmax > BURN ? clamp((kmax - BURN) / .35, 0, 1) : 0, flt = burnK > 0 ? `brightness(${1 - burnK * .62}) saturate(${1 - burnK * .5})` : null;
      const draw1 = (im, a) => { if (!im || a <= .01) return; ctx.save(); ctx.globalAlpha *= a; if (flt && FILTER) ctx.filter = flt; ctx.translate(cx, cy); ctx.scale(sxk * sc, sc); ctx.drawImage(im, -s / 2, -s / 2, s, s); ctx.restore(); };
      const rawIm = hasArt(kd.art) ? ART[kd.art] : ART[doneA], doneIm = hasArt(doneA) ? ART[doneA] : rawIm;
      draw1(rawIm, 1 - sk.doneK); draw1(doneIm, sk.doneK);
      if (burnK > 0 && !FILTER) { ctx.save(); ctx.globalAlpha = clamp((kmax - BURN) / .3, .3, .85) * .9; ctx.fillStyle = '#1b0e06'; ctx.beginPath(); ctx.ellipse(cx, cy + s * .04, s * .27, s * .3, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      if (sk.sauce) {   // 刷酱：刷子来回刷，串上一层层挂上酱色（同一张图染成酱褐色叠上去，只染在串身上）
        const k = sk.sauceT > 0 ? 1 - sk.sauceT / .8 : 1;
        ctx.save(); if (FILTER) { ctx.globalAlpha *= .55 * k; ctx.filter = 'sepia(1) saturate(4) hue-rotate(-18deg) brightness(.55)'; ctx.translate(cx, cy); ctx.scale(sxk * sc, sc); ctx.drawImage(doneIm, -s / 2, -s / 2, s, s); } ctx.restore();
        if (!FILTER) drawSauceOn(cx, cy, s);
        ctx.save(); ctx.globalAlpha = .55 * k; ctx.strokeStyle = 'rgba(255,230,190,.8)'; ctx.lineWidth = Math.max(1, s * .015); ctx.beginPath(); ctx.moveTo(cx - s * .1, cy - s * .25); ctx.quadraticCurveTo(cx - s * .02, cy, cx - s * .08, cy + s * .2); ctx.stroke(); ctx.restore();   // 酱的反光
        if (sk.sauceT > 0) { const ph = Math.sin((1 - sk.sauceT / .8) * Math.PI * 5), by = cy + ph * s * .26;   // 刷子
          ctx.save(); ctx.translate(cx + s * .05, by); ctx.rotate(-.5 + ph * .08); ctx.strokeStyle = '#c9a267'; ctx.lineWidth = Math.max(3, s * .05); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * .32, -s * .3); ctx.stroke();
          ctx.fillStyle = '#7a3a18'; rr(-s * .09, -s * .05, s * .14, s * .1, s * .03); ctx.fill(); ctx.fillStyle = 'rgba(150,60,20,.95)'; ctx.beginPath(); ctx.ellipse(-s * .03, s * .06, s * .07, s * .035, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      }
      if (sk.chili) {   // 撒辣：颗粒从上面落下来，落定的辣椒点越来越多
        const k = sk.chiliT > 0 ? 1 - sk.chiliT / .7 : 1, n = Math.round(12 * k);
        ctx.save(); ctx.fillStyle = '#d63a1e'; for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(cx - s * .15 + (i * 37 % 100) / 100 * s * .3, cy - s * .28 + (i * 53 % 100) / 100 * s * .52, Math.max(1.2, s * .017), 0, TAU); ctx.fill(); } ctx.restore();
        if (sk.chiliT > 0) { artFit('chili', cx + s * .2, cy - s * .62 + Math.sin(S.t * 30) * 2, s * .5, s * .5, {rot: 2.4});
          ctx.save(); ctx.fillStyle = '#d63a1e'; for (let i = 0; i < 10; i++) { const t = ((1 - sk.chiliT / .7) * 3 + i / 10) % 1; ctx.globalAlpha = 1 - t * .5; ctx.beginPath(); ctx.arc(cx + s * .06 + Math.sin(i * 2.1) * s * .1, cy - s * .45 + t * s * .55, Math.max(1.2, s * .016), 0, TAU); ctx.fill(); } ctx.restore(); }
      }
    } else drawSkewerShape(sk.kind, cx, cy, s, kmax, sk.sauce, sk.chili);
    drawCondimentBadges(sk,cx,cy,s);
  }
  function drawCondimentBadges(sk,cx,cy,s){
    if (sk.sauce) badge(cx + Math.min(s*.23,LAY.slots[0].w*.31), cy - s * .44, '酱', '#8a3a12');
    if (sk.chili) badge(cx - Math.min(s*.23,LAY.slots[0].w*.31), cy - s * .44, '辣', '#c8321a');
    if (isBurnt(sk)) badge(cx, cy - s * .54, '焦', '#2a1710');
  }
  function drawSkewerShape(kind, cx, cy, s, r, sauce, chili) {
    const col = cookColor(kind, r), w = s * .46, h = s * .72;
    ctx.save();
    ctx.strokeStyle = '#d8b57e'; ctx.lineWidth = Math.max(1.6, s * .03); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy - h * .5); ctx.lineTo(cx, cy + s * .52); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,80,40,.3)'; ctx.lineWidth = Math.max(.8, s * .012); ctx.stroke();
    ctx.fillStyle = col; ctx.strokeStyle = 'rgba(60,30,10,.3)'; ctx.lineWidth = Math.max(1, s * .012);
    if (kind === 0) {   // 鱿鱼：一大片 + 两条触须
      ctx.beginPath(); ctx.moveTo(cx - w * .18, cy - h * .42);
      ctx.quadraticCurveTo(cx + w * .62, cy - h * .1, cx + w * .12, cy + h * .12);
      ctx.quadraticCurveTo(cx - w * .12, cy + h * .2, cx - w * .45, cy + h * .04);
      ctx.quadraticCurveTo(cx - w * .22, cy - h * .2, cx - w * .18, cy - h * .42); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - w * .1, cy + h * .02); ctx.quadraticCurveTo(cx - w * .45, cy + h * .16, cx - w * .3, cy + h * .3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + w * .04, cy + h * .04); ctx.quadraticCurveTo(cx + w * .32, cy + h * .18, cx + w * .14, cy + h * .32); ctx.stroke();
    } else if (kind === 1) {   // 虾：三只
      for (let i = 0; i < 3; i++) { const yy = cy - h * .3 + i * h * .24; ctx.beginPath(); ctx.ellipse(cx + (i % 2 ? w * .1 : -w * .08), yy, w * .22, h * .11, i % 2 ? .35 : -.35, 0, TAU); ctx.fill(); ctx.stroke(); }
    } else if (kind === 2) {   // 五花肉：四片
      for (let i = 0; i < 4; i++) { const yy = cy - h * .38 + i * h * .2; rr(cx - w * .3, yy, w * .6, h * .14, h * .06); ctx.fill(); ctx.stroke(); }
    } else if (kind === 3) {   // 鸡翅：两个
      for (let i = 0; i < 2; i++) { const yy = cy - h * .2 + i * h * .32; ctx.beginPath(); ctx.ellipse(cx, yy, w * .32, h * .17, .2 - i * .4, 0, TAU); ctx.fill(); ctx.stroke(); }
    } else if (kind === 4) {   // 生蚝：带壳
      ctx.fillStyle = '#b7aa96'; ctx.beginPath(); ctx.ellipse(cx, cy, w * .36, h * .36, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(cx, cy - h * .02, w * .26, h * .25, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.ellipse(cx - w * .07, cy - h * .08, w * .09, h * .07, 0, 0, TAU); ctx.fill();
    } else if (kind === 5) {   // 玉米
      rr(cx - w * .24, cy - h * .4, w * .48, h * .78, w * .2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(120,70,15,.35)';
      for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(cx - w * .14 + (i % 3) * w * .14, cy - h * .3 + ((i / 3) | 0) * h * .22, Math.max(1.6, s * .022), 0, TAU); ctx.fill(); }
    } else if (kind === 6) {   // 第三阶段新品：茄子——对半剖开，紫皮白肉，烤好铺蒜蓉
      ctx.fillStyle = '#7a4a8a'; rr(cx - w * .34, cy - h * .42, w * .68, h * .84, w * .24); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; rr(cx - w * .25, cy - h * .35, w * .5, h * .7, w * .18); ctx.fill();
      ctx.fillStyle = 'rgba(242,210,120,.9)';
      for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(cx - w * .14 + (i % 3) * w * .14, cy - h * .22 + Math.floor(i / 3) * h * .16, Math.max(1.4, s * .02), 0, TAU); ctx.fill(); }
    } else if (kind === 7) {   // 韭菜：一束
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, s * .04); ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) { const off = (i - 2) * w * .14; ctx.beginPath(); ctx.moveTo(cx + off * .2, cy + h * .32); ctx.quadraticCurveTo(cx + off * .8, cy - h * .05, cx + off * 1.25, cy - h * .38); ctx.stroke(); }
    } else {   // 第三阶段新品：鱿鱼须大串——一把打卷的须
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, s * .035); ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const off = (i - 2) * w * .13;
        ctx.beginPath(); ctx.moveTo(cx + off * .2, cy + h * .34);
        ctx.bezierCurveTo(cx + off, cy + h * .12, cx - off * .6, cy - h * .1, cx + off * .8, cy - h * .34); ctx.stroke();
      }
    }
    ctx.restore();
    if (sauce) drawSauceOn(cx, cy, s);
    if (chili) drawChiliOn(cx, cy, s);
  }
  function drawBars(i) {  // ---- 画：每串正反两面的熟度条 ----
    const sk = S.slots[i], r = LAY.slots[i], u = LAY.u, w = r.w * .92, h = LAY.barH;
    const gap = Math.max(2, 2.5 * u), hw = (w - gap) / 2, x0 = r.cx - w / 2;
    for (let sd = 0; sd < 2; sd++) {
      const x = x0 + sd * (hw + gap), q = ratio(sk, sd), down = sk.side === sd;
      if(plate){
        gauge(ctx,x,LAY.barY,hw,h,q/SHOW,{target:[RAW/SHOW,BURN/SHOW],alert:q>1.22});
        tag(ctx,x+hw/2,LAY.tagY+2,(sd?'反':'正')+(q>BURN?'焦':q>=RAW?'熟':''),down?'#8e3618':'#523b2b',fs(9),hw);
        continue;
      }
      ctx.save(); rr(x, LAY.barY, hw, h, h / 2); ctx.fillStyle = 'rgba(255,248,236,.92)'; ctx.fill();   // UI设计 12-04：和奶茶、后厨一样的奶白底条
      ctx.save(); rr(x, LAY.barY, hw, h, h / 2); ctx.clip();
      ctx.fillStyle = 'rgba(110,200,100,.28)'; ctx.fillRect(x + hw * (RAW / SHOW), LAY.barY, hw * ((BURN - RAW) / SHOW), h);   // 刚好区
      const fw = clamp(q / SHOW, 0, 1) * hw;
      if (fw > 1.2) { const gq = ctx.createLinearGradient(x, 0, x + hw, 0); gq.addColorStop(0, '#ffe08a'); gq.addColorStop(RAW / SHOW, '#f0b445'); gq.addColorStop(BURN / SHOW, '#d9822c'); gq.addColorStop(1, '#5a2a10');
        ctx.fillStyle = q > BURN ? '#c8401f' : gq; ctx.fillRect(x, LAY.barY, fw, h); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x, LAY.barY, fw, h * .35); }
      ctx.restore();
      ctx.fillStyle = 'rgba(90,58,29,.55)'; for (const m of [RAW, BURN]) ctx.fillRect(x + hw * m / SHOW - .5, LAY.barY - 1, 1.2, h + 2);
      ctx.strokeStyle = down ? 'rgba(240,165,42,' + (.75 + .25 * Math.sin(S.t * 6)) + ')' : 'rgba(160,120,80,.45)'; ctx.lineWidth = down ? Math.max(1.6, 2 * u) : 1;
      rr(x, LAY.barY, hw, h, h / 2); ctx.stroke(); ctx.restore();
      txt(sd ? '反' : '正', x + hw / 2, LAY.tagY, fs(10), down ? '#ffb054' : 'rgba(255,233,194,.5)', 'center', 800);
      if (down) { ctx.save(); ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.arc(x + hw / 2 + fs(9), LAY.tagY, Math.max(1.4, 1.6 * u), 0, TAU); ctx.fill(); ctx.restore(); }
    }
  }
  function spiceJar(x,y,s,angle=0){
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.rotate(angle);
    const shade=ctx.createLinearGradient(-15,0,15,0);
    shade.addColorStop(0,'#98602a');shade.addColorStop(.32,'#f9cf7b');shade.addColorStop(1,'#905020');
    ctx.strokeStyle='#784024';ctx.lineWidth=1.6;
    rr(-15,-17,30,39,7);ctx.fillStyle=shade;ctx.fill();ctx.stroke();
    rr(-13,-23,26,10,3);ctx.fillStyle='#415c4b';ctx.fill();ctx.stroke();
    rr(-15,-7,30,18,2);ctx.fillStyle='#fcebb0';ctx.fill();
    txt('孜然',0,1,11,'#754525','center',900);ctx.restore();
  }
  function drawStations() {  // ---- 画：右边沙茶酱、辣椒罐、打包袋、垃圾桶 ----
    const u = LAY.u;
    const jar=LAY.cumin;
    spiceJar(jar.cx,jar.cy,Math.min(jar.w,jar.h)*.018);
    const sa = LAY.sauce, scx = sa.cx, sby = sa.y + sa.h * .9, sw = sa.w * .7, sh = sa.h * .62;
    if (hasArt('sauce')) artFit('sauce', sa.cx, sa.cy - sa.h * .02, sa.w * .9, sa.h * .92, {alpha: S.tool && S.tool.type === 'sauce' ? .55 : 1});
    else {
      ctx.save(); const g = ctx.createLinearGradient(scx - sw / 2, 0, scx + sw / 2, 0);
      g.addColorStop(0, '#8a4522'); g.addColorStop(.4, '#bb6c3c'); g.addColorStop(1, '#7c3a1c');
      ctx.fillStyle = g; rr(scx - sw / 2, sby - sh, sw, sh, sw * .22); ctx.fill(); ctx.strokeStyle = 'rgba(60,25,8,.55)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#6d2f16'; ctx.beginPath(); ctx.ellipse(scx, sby - sh * .93, sw * .38, sh * .08, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#c9a267'; ctx.lineWidth = Math.max(2, sw * .09); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(scx + sw * .05, sby - sh * .9); ctx.lineTo(scx + sw * .36, sby - sh * 1.45); ctx.stroke();
      ctx.fillStyle = '#7a3a18'; rr(scx + sw * .26, sby - sh * 1.58, sw * .3, sh * .16, sw * .06); ctx.fill(); ctx.restore();
    }
    lab('沙茶酱 · 刷子', scx, sa.y + sa.h * 1.1, fs(9.5), CREAM);
    const ch = LAY.chili, ccx = ch.cx, cby = ch.y + ch.h * .9, cw = ch.w * .6, chh = ch.h * .55;
    if (hasArt('chili')) artFit('chili', ch.cx, ch.cy, ch.w * .9, ch.h * .9, {alpha: S.tool && S.tool.type === 'chili' ? .35 : 1});
    else {
      ctx.save(); const g = ctx.createLinearGradient(ccx - cw / 2, 0, ccx + cw / 2, 0);
      g.addColorStop(0, '#a8a196'); g.addColorStop(.45, '#d9d3c8'); g.addColorStop(1, '#968f84');
      ctx.fillStyle = g; rr(ccx - cw / 2, cby - chh, cw, chh, cw * .16); ctx.fill(); ctx.strokeStyle = 'rgba(80,70,60,.5)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#8f877c'; rr(ccx - cw * .54, cby - chh - chh * .2, cw * 1.08, chh * .22, cw * .1); ctx.fill();
      ctx.fillStyle = '#d63a1e';
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(ccx - cw * .3 + (i % 3) * cw * .3, cby - chh - chh * .1, Math.max(1, cw * .05), 0, TAU); ctx.fill(); }
      for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(ccx - cw * .5 + (i % 4) * cw * .3, cby - chh * .9 + ((i / 4) | 0) * chh * .5, Math.max(1, cw * .045), 0, TAU); ctx.fill(); }
      ctx.restore();
    }
    lab('辣椒粉', ccx, ch.y + ch.h * 1.08, fs(9.5), CREAM);
    const bg = LAY.bag, bcx = bg.cx, bby = bg.y + bg.h * .92, bw = bg.w * .62, bh = bg.h * .6;
    if (S.bagPulse > 0) { ctx.save(); ctx.strokeStyle = 'rgba(255,190,70,' + (S.bagPulse * 1.4) + ')'; ctx.lineWidth = 3; rr(bg.x - 4, bg.y - 4, bg.w + 8, bg.h + 8, 16 * u); ctx.stroke(); ctx.restore(); }
    if(plate){
      const items=S.bag.filter(v=>performance.now()-v.stamp>300),id=items.at(-1)?.oid;
      plate.dish(ctx,bcx,bg.cy-bg.h*.055,bg.w,bg.h*.85,items.filter(v=>v.oid===id));
      tag(ctx,bcx,bg.y+bg.h*.94,id?'#'+id+' · 已装 '+items.filter(v=>v.oid===id).length+' 串':'出餐盘 · 拖到这里','#265949',fs(11),bg.w);
    }else{
    if (hasArt('bag')) { const bp = S.bagPulse > 0 ? Math.sin((1 - S.bagPulse / .5) * Math.PI) : 0;   // 装盘时纸袋鼓一下
      ctx.save(); ctx.translate(bcx, bby); ctx.scale(1 + bp * .1, 1 - bp * .05); artFit('bag', 0, -bh * .58, bw * 1.25, bh * 1.2); ctx.restore(); }
    else {
      ctx.save(); ctx.fillStyle = '#c99b62'; ctx.beginPath();
      ctx.moveTo(bcx - bw / 2, bby - bh); ctx.lineTo(bcx - bw * .62, bby); ctx.lineTo(bcx + bw * .62, bby); ctx.lineTo(bcx + bw / 2, bby - bh); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(90,55,20,.5)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#8a6234'; ctx.beginPath(); ctx.ellipse(bcx, bby - bh, bw / 2, bh * .07, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(60,35,10,.55)'; ctx.beginPath(); ctx.ellipse(bcx, bby - bh * .99, bw * .42, bh * .05, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,210,.3)'; rr(bcx - bw * .4, bby - bh * .86, bw * .16, bh * .7, bw * .06); ctx.fill(); ctx.restore();
    }
    const bn = Math.min(6, S.bag.length); // 旧版包装
    for (let i = 0; i < bn; i++) {
      ctx.save(); ctx.translate(bcx - bw * .3 + i * bw * .12, bby - bh * .95); ctx.rotate((i - 2.5) * .12);
      ctx.strokeStyle = '#d8b57e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 8 * u); ctx.lineTo(0, -12 * u); ctx.stroke();
      ctx.fillStyle = cookColor(0, 1); rr(-3 * u, -18 * u, 6 * u, 8 * u, 2 * u); ctx.fill(); ctx.restore();
    }
    lab('打包袋' + (bn ? ' · ' + S.bag.length + ' 串' : ''), bcx, bg.y + bg.h * .99, fs(9.5), bn ? '#ffcf7a' : CREAM);
    }
    const tr = LAY.trash, tcx = tr.cx, tby = tr.y + tr.h * .92, tw = tr.w * .56, th = tr.h * .5;
    if (hasArt('trash')) art('trash', tcx - tw / 2, tby - th, tw, th);
    else {
      ctx.save(); const g = ctx.createLinearGradient(tcx - tw / 2, 0, tcx + tw / 2, 0);
      g.addColorStop(0, '#6f6a63'); g.addColorStop(.45, '#a5a099'); g.addColorStop(1, '#5f5a54');
      ctx.fillStyle = g; rr(tcx - tw / 2, tby - th, tw, th, tw * .12); ctx.fill(); ctx.strokeStyle = 'rgba(30,25,20,.5)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = '#8b857d'; rr(tcx - tw * .58, tby - th - th * .16, tw * 1.16, th * .18, tw * .1); ctx.fill();
      txt('扔', tcx, tby - th * .48, fs(11), 'rgba(255,240,210,.55)'); ctx.restore();
    }
    lab('垃圾桶（焦串）', tcx, tr.y + tr.h * .99, fs(9.5), CREAM);
  }
  function drawGhosts() {  // ---- 画：拖拽中的串/工具 ----
    const d = S.drag;
    if(plate&&d){
      const sk=d.kind==='move'?S.slots[d.i]:null;
      if(sk||d.kind==='new'){
        const [x,y]=plate.hold(ctx,d,sk,LAY);
        grip(ctx,x,y,51*LAY.u,.63);
      }
      return;
    }
    if (d) {
      if (d.kind === 'new') {
        ctx.save(); ctx.strokeStyle = 'rgba(255,225,150,' + (.4 + .3 * Math.sin(S.t * 6)) + ')'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
        for (let i = 0; i < SLOT_N; i++) if (!S.slots[i]) { const r = LAY.slots[i], hw = LAY.slotSide * .5; rr(r.cx - hw * .85, r.cy - hw, hw * 1.7, hw * 2, 12 * LAY.u); ctx.stroke(); }
        ctx.restore();
        if (hasArt(SKEWERS[d.k].art)) { const s2 = LAY.slotSide * .98; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 8; art(SKEWERS[d.k].art, d.x - d.dx - s2 / 2, d.y - d.dy - s2 / 2, s2, s2); ctx.restore(); }
        else drawSkewerShape(d.k, d.x - d.dx, d.y - d.dy, LAY.slotSide * .92, 0, false, false);
      } else { const sk = S.slots[d.i]; if (sk) drawSkewerAt(sk, d.x - d.dx, d.y - d.dy, LAY.slotSide); }
    }
    if (S.tool) {
      if(S.tool.type==='cumin')spiceJar(S.tool.x,S.tool.y,LAY.u,2.35);
      else drawTool(S.tool.type, S.tool.x, S.tool.y);
    }
    const held=S.tool||S.drag;
    if(held)grip(ctx,held.x+14*LAY.u,held.y+12*LAY.u,48*LAY.u,.58);
  }
  function drawTool(type, x, y) {
    const u = LAY.u;
    ctx.save();
    if (type === 'sauce') {
      ctx.strokeStyle = '#c9a267'; ctx.lineWidth = Math.max(3, 5 * u); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + 14 * u, y + 14 * u); ctx.lineTo(x - 8 * u, y - 16 * u); ctx.stroke();
      ctx.fillStyle = '#7a3a18'; rr(x - 18 * u, y - 26 * u, 18 * u, 10 * u, 5 * u); ctx.fill();
      ctx.fillStyle = 'rgba(150,60,20,.9)'; ctx.beginPath(); ctx.ellipse(x - 8 * u, y + 3 * u, 10 * u, 6 * u, -.6, 0, TAU); ctx.fill();
    } else if (okArt('chili')) { ctx.restore(); artFit('chili', x, y - 6 * u, 54 * u, 54 * u, {rot: .5 + Math.sin(S.t * 18) * .12}); return;
    } else {
      ctx.fillStyle = '#b8b0a4'; rr(x - 15 * u, y - 18 * u, 30 * u, 32 * u, 7 * u); ctx.fill();
      ctx.fillStyle = '#8f877c'; rr(x - 16 * u, y - 25 * u, 32 * u, 9 * u, 4 * u); ctx.fill();
      ctx.fillStyle = '#d63a1e';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x - 8 * u + i * 5.5 * u, y - 27 * u, Math.max(1.2, 1.6 * u), 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  }
  function drawOrders() {  // ---- 画：左上角「客人卡」（头像 + 耐心环 + 小票纸；每串写清刷不刷酱、撒不撒辣）----
    S.orders.forEach((o, i) => {
      const t = LAY.tickets[i]; if (!t) return;
      o.appear = Math.min(1, o.appear + (S.dt || .016) * 3.2);
      const e = 1 - Math.pow(1 - o.appear, 3), x = t.x - (1 - e) * 24, y = t.y, w = t.w, h = t.h;
      const left = clamp(1 - (S.t - o.born) / (o.limit || PATIENCE), 0, 1), got = o.items.filter(it => it.got).length;
      ctx.save(); ctx.globalAlpha = e;
      fx.drawTicket(ctx, x, y, w, h, false);
      ctx.fillStyle=ticketInk(o.id);ctx.fillRect(x+6,y+7,4,h-14);
      fx.drawFace(ctx, x + h * .2, y + h * .18, h * .135, {id: o.cid, patience: left});
      txt('第 ' + o.id + ' 位', x + h * .4, y + h * .16, fs(12), '#4b3018', 'left', 900);
      txt(got + '/' + o.items.length + ' 串', x + w - 12 - (o.special ? h * .16 : 0), y + h * .16, fs(10), got === o.items.length ? '#3d7a3a' : INK2, 'right', 800);
      if (o.special === 'big') txt('大单', x + h * .4, y + h * .27, fs(9), '#c07818', 'left', 800);
      if (o.special) fx.drawSpecIcon(ctx, x + w - h * .09, y + h * .17, h * .14, o.special);
      const rowH = h * .13, y0 = y + h * .39, tagS = fs(9), tagH = fs(13);
      o.items.forEach((it, j) => {
        const yy = y0 + j * rowH, dim = it.got ? .45 : 1;
        ctx.save(); ctx.globalAlpha = e * dim;
        if (it.got) txt('✓', x + 18, yy + fs(1), fs(11), '#3d7a3a', 'center', 900);
        else if (hasArt(SKEWERS[it.k].art + '_done')) { const s2 = rowH * 1.1; ctx.drawImage(ART[SKEWERS[it.k].art + '_done'], x + 18 - s2 / 2, yy - s2 / 2, s2, s2); }
        else { ctx.fillStyle = SKEWERS[it.k].deep; ctx.beginPath(); ctx.arc(x + 18, yy, fs(4), 0, TAU); ctx.fill(); }
        txt(SKEWERS[it.k].name+(it.cumin?'·孜然':''), x + 27, yy, fs(10.5), '#4b3018', 'left', 800);
        ctx.font = '800 ' + tagS + 'px ' + FONT;
        const t1 = it.sauce ? '刷酱' : '不刷酱', t2 = it.chili ? '撒辣' : '不辣';
        const w1 = ctx.measureText(t1).width + tagS * .9, w2 = ctx.measureText(t2).width + tagS * .9, cx0 = x + w - 12;
        chip(cx0 - w2, yy - tagH / 2, w2, tagH, t2, it.chili ? 'rgba(214,58,30,.15)' : 'rgba(120,100,80,.13)', it.chili ? '#b8341a' : 'rgba(90,58,29,.6)', tagS);
        chip(cx0 - w2 - 4 - w1, yy - tagH / 2, w1, tagH, t1, it.sauce ? 'rgba(138,58,18,.16)' : 'rgba(120,100,80,.13)', it.sauce ? '#8a3a12' : 'rgba(90,58,29,.6)', tagS);
        ctx.restore();
      });
      if (o.special === 'delivery') fx.drawDeliveryClock(ctx, x + w - 12, y + h * .88, h * .12, 45 - (S.t - o.born), true);
      else {
        const by = y + h - fs(9);
        ctx.fillStyle = 'rgba(160,130,100,.22)'; rr(x + 12, by, w - 24, 5, 2.5); ctx.fill();
        ctx.fillStyle = left > .5 ? '#6dbb6a' : left > .22 ? '#eeb14a' : '#e0674a';
        rr(x + 12, by, Math.max(4, (w - 24) * left), 5, 2.5); ctx.fill();
      }
      ctx.restore();
    });
  }
  function chip(x, y, w, h, text, bg, fg, size) {
    ctx.save(); ctx.fillStyle = bg; rr(x, y, w, h, h / 2); ctx.fill(); ctx.restore();
    txt(text, x + w / 2, y + h / 2, size, fg, 'center', 800);
  }
  function drawHud() { if(opts.training)return;  // ---- 画：右上角记分牌 ----
    const r = LAY.hud, u = LAY.u;
    fx.setHud(r);
    ctx.save(); ctx.shadowColor = 'rgba(30,14,4,.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    ctx.fillStyle = 'rgba(255,250,240,.9)'; rr(r.x, r.y, r.w, r.h, 14 * u); ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.5; rr(r.x, r.y, r.w, r.h, 14 * u); ctx.stroke(); ctx.restore();
    const c1 = r.x + r.w * .18, c2 = r.x + r.w * .5, c3 = r.x + r.w * .81;   // UI设计 12-04：和摇奶茶的记分牌同一套字号、排法
    txt('已出', c1, r.y + r.h * .28, Math.max(9, 10 * u), INK2); txt(String(S.served), c1, r.y + r.h * .64, 23 * u, INK, 'center', 900); txt('单', c1 + 21 * u, r.y + r.h * .70, Math.max(9, 10 * u), INK2, 'left', 700);
    txt('收入', c2, r.y + r.h * .28, Math.max(9, 10 * u), INK2); txt('¥' + (S.skew * PER_SK + S.tips), c2, r.y + r.h * .64, 20 * u * (1 + fx.pulse * .22), '#b06a12', 'center', 900);
    const left = Math.max(0, SHIFT - S.t), mm = Math.floor(left / 60), ss = Math.floor(left % 60);
    txt('剩余', c3, r.y + r.h * .28, Math.max(9, 10 * u), INK2); txt(mm + ':' + String(ss).padStart(2, '0'), c3, r.y + r.h * .64, 20 * u, left < 20 ? '#d4543a' : INK, 'center', 900);
  }
  function hintMsg() {  // ---- 画：底部提示 / 新手引导 ----
    const danger=S.slots.find(sk=>sk&&!isBurnt(sk)&&ratio(sk,sk.side)>1.16);
    if(danger)return SKEWERS[danger.kind].name+'快焦了！'+(isReady(danger)?'尽快调味装盘':'先翻面');
    if (S.slots.some(sk => sk && isBurnt(sk))) return '有串烤焦了！拖到右边垃圾桶，别卖给客人';
    if (S.slots.some(sk => sk && isReady(sk))) return '两面都金黄了：按小票刷酱、撒辣或孜然，再装盘';
    if (S.slots.some(sk => sk && ratio(sk, sk.side) > 1.15)) return '快翻面！这一面快烤焦了';
    if (S.slots.some(sk => !!sk)) return '点串翻面，两面都要烤到金黄（熟度条进金色区）';
    return '从左边托盘拖一串到烤炉空位上';
  }
  function drawBanner() {
    if (S.ended) return;
    const msg = S.noteT > 0 ? S.note : hintMsg(), size = fs(12.5);
    ctx.font = '800 ' + size + 'px ' + FONT;
    const w = Math.min(LAY.grillBox.w * .96, ctx.measureText(msg).width + 30 * LAY.u), x = LAY.banner.cx - w / 2, y = LAY.banner.y;
    ctx.save(); ctx.fillStyle = 'rgba(26,13,5,.7)'; rr(x, y - size * .95, w, size * 1.9, size * .95); ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,140,.3)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    txt(msg, LAY.banner.cx, y, size, S.noteT > 0 ? (S.noteBad ? '#ff9d7d' : '#b6f0a2') : 'rgba(255,233,194,.92)', 'center', 800);
  }
  function tutTarget() {
    if (!S.tutOn || S.ended) return null;
    const o = S.orders[0]; if (!o) return null;
    const placed = [];
    for (let i = 0; i < SLOT_N; i++) if (S.slots[i]) placed.push(i);
    if (!placed.length) { const it = o.items[0]; return {r: LAY.trayItems[it.k], from: LAY.slots[0], text: '从托盘拖一串「' + SKEWERS[it.k].name + '」到烤炉空位'}; }
    const i = placed[0], sk = S.slots[i], R = LAY.slots[i];
    const down = ratio(sk, sk.side), up = ratio(sk, 1 - sk.side);
    if (!sk.flipped) return {r: R, below: true, text: '点一下这串翻面：正面反面都要烤'};
    if (down < RAW) return {r: R, below: true, text: '等这一面烤到熟度条进金色区，再点一下翻面'};
    if (up < RAW) return {r: R, below: true, text: '点一下翻面，把另一面也烤到金黄'};
    const want = o.items.find(it => !it.got && it.k === sk.kind) || o.items[0];
    if (want.sauce && !sk.sauce) return {r: LAY.sauce, text: '两面都刚好！拖刷子到串上刷沙茶酱'};
    if (want.chili && !sk.chili) return {r: LAY.chili, text: '再拖辣椒罐到串上撒点辣椒'};
    return {r: LAY.bag, from: R, text: '拖到右边出餐盘，凑齐一单就出餐'};
  }
  function drawTut() {
    const t = tutTarget(); if (!t) return;
    const r = t.r, u = LAY.u, pulse = .5 + .5 * Math.sin(S.t * 5);
    ctx.save(); ctx.strokeStyle = 'rgba(255,170,40,' + (.55 + .35 * pulse) + ')'; ctx.lineWidth = Math.max(2.5, 3 * u);
    rr(r.x - 5 * u, r.y - 5 * u, r.w + 10 * u, r.h + 10 * u, 16 * u); ctx.stroke(); ctx.restore();
    if (t.from) {
      ctx.save(); ctx.strokeStyle = 'rgba(255,196,90,.85)'; ctx.lineWidth = Math.max(2, 2.4 * u); ctx.setLineDash([8 * u, 7 * u]); ctx.lineDashOffset = -S.t * 30;
      ctx.beginPath(); ctx.moveTo(t.from.cx, t.from.cy);
      ctx.quadraticCurveTo((t.from.cx + r.cx) / 2, Math.min(t.from.cy, r.cy) - 60 * u, r.cx, r.cy); ctx.stroke(); ctx.restore();
    }
    const size = fs(12.5);
    ctx.font = '800 ' + size + 'px ' + FONT;
    const tw = ctx.measureText(t.text).width + 30 * u, th = size * 1.9;
    let bx = clamp(r.cx - tw / 2, 8, L.w - tw - 8), by = r.y - th - 16 * u;
    if (t.below || by < L.h * .02) by = r.y + r.h + 12 * u;
    ctx.save(); ctx.shadowColor = 'rgba(30,14,4,.4)'; ctx.shadowBlur = 16; ctx.fillStyle = 'rgba(255,251,242,.97)'; rr(bx, by, tw, th, th / 2); ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(240,165,42,.9)'; ctx.lineWidth = 2; rr(bx, by, tw, th, th / 2); ctx.stroke(); ctx.restore();
    txt(t.text, bx + tw / 2, by + th / 2, size, '#8a5510', 'center', 800);
    const ax = clamp(r.cx, bx + 16, bx + tw - 16);
    ctx.save(); ctx.fillStyle = '#f0a52a'; ctx.beginPath();
    if (by < r.y) { ctx.moveTo(ax - 7 * u, by + th); ctx.lineTo(ax + 7 * u, by + th); ctx.lineTo(ax, by + th + 10 * u); }
    else { ctx.moveTo(ax - 7 * u, by); ctx.lineTo(ax + 7 * u, by); ctx.lineTo(ax, by - 10 * u); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function drawFx() {  // ---- 画：特效 ----
    S.fx.forEach(f => {
      const a = clamp(f.life / f.max, 0, 1);
      ctx.save(); ctx.globalAlpha = a * .9; ctx.fillStyle = f.color;
      if (f.type === 'spark') { ctx.translate(f.x, f.y); ctx.rotate(f.life * 6); ctx.fillRect(-f.size / 2, -f.size / 2, f.size, f.size * 1.8); }
      else if (f.type === 'oil') { ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(f.x, f.y, f.size, 0, TAU); ctx.fill(); ctx.strokeStyle = f.color; ctx.lineWidth = f.size * .8; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.vx * .02, f.y - f.vy * .02); ctx.stroke(); }
      else if (f.type === 'fly') {   // 串沿弧线飞进打包袋 / 垃圾桶，越飞越小、转一点
        const k = 1 - a, e = 1 - Math.pow(1 - k, 2), x = f.x0 + (f.x1 - f.x0) * e, y = f.y0 + (f.y1 - f.y0) * e - Math.sin(k * Math.PI) * 70 * LAY.u, s = LAY.slotSide * (1 - k * .55), kd = SKEWERS[f.kind];
        const im = hasArt(kd.art + '_done') && f.done ? ART[kd.art + '_done'] : ART[kd.art];
        ctx.globalAlpha = 1; ctx.translate(x, y); ctx.rotate(plate?(.19-k*.51):k * 1.1); if(plate)plate.portion(ctx,f.kind,f.done?(f.sauce?3:2):0,0,0,s,0,f);else if (im) ctx.drawImage(im, -s / 2, -s / 2, s, s); else drawSkewerShape(f.kind, 0, 0, s, f.done ? 1 : 0, f.sauce, f.chili);
      }
      else { ctx.beginPath(); ctx.arc(f.x, f.y, f.size * 1.3, 0, TAU); ctx.fill(); }
      ctx.restore();
    });
  }
  function draw() {
    ctx.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    ctx.clearRect(0, 0, L.w, L.h);
    if (!scene) drawBackdrop();
    drawQueue();
    drawPanel(); drawTray(); drawGrill(); drawStations(); drawGhosts();
    drawOrders(); drawHud(); drawBanner(); drawTut(); drawFx(); fx.draw(ctx);
  }
  function startNew(k, p) { S.drag = {kind: 'new', k: k, x: p.x, y: p.y, dx: p.x - LAY.trayItems[k].cx, dy: p.y - LAY.trayItems[k].cy, x0: p.x, y0: p.y, moved: false}; }  // ---- 输入 ----
  function startMove(i, p) { S.drag = {kind: 'move', i: i, x: p.x, y: p.y, dx: p.x - LAY.slots[i].cx, dy: p.y - LAY.slots[i].cy, x0: p.x, y0: p.y, moved: false}; }
  function startTool(type, p) { S.tool = {type: type, x: p.x, y: p.y}; }
  cv.addEventListener('pointerdown', e => {
    if (closed || S.ended) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const p = ptr(e);
    for (let i = 0; i < SLOT_N; i++) if (S.slots[i] && inRect(LAY.slots[i], p.x, p.y, 6)) return startMove(i, p);
    for (let i = 0; i < kinds.length; i++) if (inRect(LAY.trayItems[i], p.x, p.y, 2)) return startNew(i, p);
    if (inRect(LAY.sauce, p.x, p.y, 6)) return startTool('sauce', p);
    if(inRect(LAY.cumin,p.x,p.y,5))return startTool('cumin',p);
    if (inRect(LAY.chili, p.x, p.y, 6)) return startTool('chili', p);
    if (inRect(LAY.bag, p.x, p.y, 4)) note('把烤好的串拖到这里装盘');
    else if (inRect(LAY.trash, p.x, p.y, 4)) note('烤焦的串拖到这里扔掉');
  }, {signal});
  cv.addEventListener('pointermove', e => {
    if (closed) return;
    const p = ptr(e);
    if (S.drag) { S.drag.x = p.x; S.drag.y = p.y; if (Math.hypot(p.x - S.drag.x0, p.y - S.drag.y0) > 7) S.drag.moved = true; }
    if (S.tool) { S.tool.x = p.x; S.tool.y = p.y; }
  }, {signal});
  function onUp(e) {
    if (closed) return;
    const p = e && e.clientX != null ? ptr(e) : {x: 0, y: 0};
    if (S.drag) {
      const d = S.drag;
      S.drag = null;
      if (!d.moved) { if (d.kind === 'move') return flip(d.i); return note('按住拖到烤炉空位', true); }
      if (d.kind === 'new') { const i = emptySlotNear(p.x, p.y); if (i >= 0) return placeNew(d.k, i); return note('拖到烤炉上的空位再松手', true); }
      if (inRect(LAY.bag, p.x, p.y, 10)) return bagSkewer(d.i);
      if (inRect(LAY.trash, p.x, p.y, 10)) return trashSkewer(d.i);
      const j = slotAt(p.x, p.y);
      if (j >= 0) { if (S.slots[j]) return note('这个位置已经有串了', true); S.slots[j] = S.slots[d.i]; S.slots[d.i] = null; return note('挪到旁边了'); }
      return note('拖到烤炉、出餐盘或垃圾桶再松手', true);
    }
    if (S.tool) { const t = S.tool; S.tool = null; applyTool(t.type, p.x, p.y); }
  }
  cv.addEventListener('pointerup', onUp, {signal});
  cv.addEventListener('pointercancel', () => { if (!closed) { S.drag = null; S.tool = null; } }, {signal});
  window.addEventListener('pointerup', onUp, {signal});
  window.addEventListener('keydown', e => {
    if (closed) return;
    if (e.key === 'Escape' || e.code === 'Escape') {
      e.preventDefault(); e.stopImmediatePropagation();
      if (!S.ended) finishShift(true); else close();
    }
  }, {capture: true, signal});
  window.addEventListener('resize', () => { if (!closed) fit(); }, {signal});
  window.addEventListener('blur', () => { if (!closed) { S.drag = null; S.tool = null; } }, {signal});
  root.addEventListener('contextmenu', e => e.preventDefault(), {signal});
  q('.again').addEventListener('click', () => { if (!closed) startShift(); }, {signal});
  q('.leave').addEventListener('click', () => { close(); }, {signal});
  function close() {  // ---- 关闭：root、样式、监听、动画帧一次清干净 ----
    if (closed) return;
    closed = true;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    ac.abort();
    grill?.dispose();grill=null;
    fx.destroy();
    if (root.parentNode) root.remove();
    if (styleEl.parentNode) styleEl.remove();
    S.orders.length = 0; S.fx.length = 0; S.smoke.length = 0; S.slots = [];
    if (opts.debug) { try { if (window.__bbqDbg && window.__bbqDbg.S === S) delete window.__bbqDbg; } catch (e) {} }
  }
  fit(); startShift();if(opts.training){S.tutOn=false;S.orders=[{id:1,items:[{k:0,sauce:true,chili:true,got:null}],born:0,appear:1,limit:1e9,cid:'student'}];S.oid=1;S.nextAt=1e9;S.nextFlare=1e9;}
  // ---- 开跑 ----
  if (opts.debug) window.__bbqDbg = {S: S, LAY: LAY, L: L, kinds: kinds, SKEWERS: SKEWERS,grill};
  const tick = now => {
    if (closed) return;
    const dt = Math.min(.05, Math.max(0, now / 1000 - last)); last = now / 1000;
    update(dt); draw();
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return {close,...(opts.debug?{S,LAY}:{}),lesson:opts.training?kitchenAdapter('bbq',S,key=>({tray:LAY.trayItems[0],slot:LAY.slots[S.slots.findIndex(Boolean)]||LAY.slots[0],sauce:LAY.sauce,chili:LAY.chili,serve:LAY.bag})[key],sk=>sideGood(ratio(sk,0))):null};
}




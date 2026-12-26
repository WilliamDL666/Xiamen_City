import {gauge,ribbon,classicKitchen} from './service_gauge.js?v=1012';
import {noodleCounter} from './noodle_counter.js';
import {grip, badge, ticketInk, wisps} from './kitchen_touch.js';
import {offerKitchenLesson,kitchenAdapter} from './tutorial_native.js?v=1012';
// v2/cook.js
// 沙茶面后厨。独立三维台面，画布负责票据、火候和小屏操作。
// 用法：const g = openCook({level, scene, toast, onCustomer, onEnd}); g.close() 静默关闭，不回调。
// scene:true → 画布全屏透明，只在屏幕下方约 45% 画灶台，左上角订单篮、右上角记分牌，中间留给 3D 店内客人；
// scene:false → 画深色底方便单独测试。
// 核心玩法：配料/面按「烫的时间」分三档，相同烫煮时长自动分到一篮，各篮独立下锅、捞起和计时。
// 一个班现实 150 秒；倒计时归零或按 Esc 都结算（Esc 提前下班 quit:true，不发满班底薪）。
// 清理：root、<style>、AbortController 监听、requestAnimationFrame 关闭时一次清干净，不用任何定时器；界面文字全部简体中文。
// 外包任务书 31：画面手感（音效、完美星光、飞金币、飘字、连击）走公用的 v2/kitchen_fx.js。
import {makeKitchenFx} from './kitchen_fx.js';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (a, b) => a + Math.random() * (b - a);
const FONT = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const SHIFT = 150, PATIENCE = 45, SLOTS = 3, BASE = 18, PER_BOWL = 3;
const INK = '#5a3a1c', INK2 = '#8a6a45';
// ---- 插画（UI设计 12-04，外包任务书 18）：assets/ui/minigame/cook/*.webp，模块加载就开始下载。
//      全部到齐才换成插画版（artReady），没到齐 / 下载失败就照旧用代码画，不会白屏 ----
const ART = {};
const INGK = ['ing_intestine', 'ing_squid', 'ing_blood', 'ing_shrimp', 'ing_tofu', 'ing_liver', 'ing_pork', 'ing_fishball'], NDK = ['noodle_oil', 'noodle_rice', 'noodle_thin'];
const ART_KEYS = ['bg_kitchen', 'bg_tiles', 'pot', 'stove', 'strainer', 'ladle', 'bowl_empty', 'bowl_full', 'scallion', 'bell', 'basket', ...INGK, ...NDK];
for (const k of ART_KEYS) {
  try {const im = new Image(); im.onload = () => {ART[k] = im;}; im.src = new URL(`../assets/ui/minigame/cook/${k}.webp`, import.meta.url).href;} catch (e) {}
}
const artReady = () => ART_KEYS.every(k => ART[k]);
// 配料：颜色照真实（鸭血深红、鱿鱼白、大肠浅褐、虾橙红、猪肝暗红、肉片粉、豆腐米白、鱼丸白）
const TOPPINGS = [
  {name: '大肠', color: '#c9a06e', deep: '#a97c4c', t: 5.5},
  {name: '鱿鱼', color: '#f2efe6', deep: '#d8d2c4', t: 3.5},
  {name: '鸭血', color: '#7e3428', deep: '#5e2118', t: 7.5},
  {name: '虾', color: '#e8702f', deep: '#c9531a', t: 3.5},
  {name: '豆腐', color: '#f3ecdc', deep: '#ddd2bc', t: 5.5},
  {name: '猪肝', color: '#8a4438', deep: '#66302a', t: 3.5},
  {name: '肉片', color: '#e8b7a8', deep: '#cf9686', t: 5.5},
  {name: '鱼丸', color: '#f7f2e8', deep: '#e0d8c8', t: 5.5},
];
const NOODLES = [{name: '油面', color: '#e8c86a', deep: '#cba844', t: 7.5}, {name: '米粉', color: '#f4f0e6', deep: '#ded8ca', t: 7.5}, {name: '面线', color: '#eee6d2', deep: '#d6ccb4', t: 7.5}];
// 等级：来客间隔 / 同时最多几单 / 每碗几样配料
const LEVELS = [
  {gap: 12.5, max: 2, nmin: 2, nmax: 2}, {gap: 11.5, max: 2, nmin: 2, nmax: 3},
  {gap: 10.5, max: 3, nmin: 2, nmax: 3}, {gap: 9.5, max: 3, nmin: 3, nmax: 3}, {gap: 8.5, max: 3, nmin: 3, nmax: 4},
];
// 熟度：<=生线算生，>=老线算老，中间刚好。同篮的材料烹饪时间一致
const RAW = .78, OLD = 1.28;
const bowlName = o => (o.dry ? '干拌 ' : o.family ? '全家福 ' : o.big2 ? '加大份 ' : '') + o.top.map(i => TOPPINGS[i].name).join('、') + ' + ' + NOODLES[o.nd].name;
let SEQ = 0;
// ===================== 界面 =====================
export function openCook(opts = {}) {
  if (!opts._lesson && !new URLSearchParams(location.search).has('oldlesson')) return offerKitchenLesson('cook',opts,inner=>openCook(inner));
  const level = clamp(Math.round(Number(opts.level) || 1), 1, 5), cfg = LEVELS[level - 1];
  const scene = !!opts.scene;
  const toast = typeof opts.toast === 'function' ? opts.toast : null;
  const onCustomer = typeof opts.onCustomer === 'function' ? opts.onCustomer : null;
  const onEnd = typeof opts.onEnd === 'function' ? opts.onEnd : null;
  // 玩法设计 12-03（总策划定数值）：游戏里接入时传 base（满班底薪，默认 BASE）、tipK（小费倍率，默认 1）；记分牌、结算卡、onEnd 都按它算
  const BASE_ = opts.base != null ? Math.max(0, +opts.base || 0) : BASE, TIPK = opts.tipK > 0 ? +opts.tipK : 1;
  // 第三阶段：opts.upgrades = ['strainer4'] 第四把漏勺
  const UPS = Array.isArray(opts.upgrades) ? opts.upgrades.map(String) : [];
  const hasUp = n => UPS.indexOf(n) >= 0;
  const SLOT_N = hasUp('strainer4') ? 4 : 3, SLOTMAX = SLOT_N;
  const uid = 'ck' + (++SEQ), ac = new AbortController();
  let closed = false, raf = 0, last = performance.now() / 1000;
  const S = {
    t: 0, orders: [], slots: [], bowl: null, sel: null, oid: 0, nextAt: 1.0, served: 0, satisfied: 0, tips: 0,
    ended: false, quit: false, note: '', noteT: 0, noteBad: false, fx: [], drag: null, tutOn: false,
    potT: 0, bubbles: [], steam: [], shakePulse: 0, bellT: 0, done: false,
    pourT: 0, scT: 0, bowlK: 0,                           // 插画版动画：浇汤（汤勺飞到碗上倾倒）、撒葱花、碗从空到满渐显
    soupLow: false, accidentAt: 0, accidentDone: false, favorite: 'student',   // 第二阶段：小意外（汤快干了）、老顾客
  };
  // 一个漏勺：{items:[{kind,idx,t0}], cooking:bool, t0, w, h, x, y, drag}
  const L = {}, LAY = {};
  let mixDrag = null;                                          // 第三阶段：干拌面「拌」的拖动状态
  const call = (fn, ...a) => { if (fn) { try { fn(...a); } catch (e) { /* 调用方报错不能挡住游戏 */ } } };
  const fresh = o => o && !o.cooking && !o.done;

  const orderOf = id => S.orders.find(o => o.id === id);
  // ---- 样式、根节点：跟着面板一起插、一起删 ----
  const styleEl = document.createElement('style');
  styleEl.textContent = `
#${uid}{position:fixed;inset:0;z-index:80;pointer-events:none;font-family:${FONT};user-select:none}
#${uid} canvas{position:absolute;inset:0;display:block;pointer-events:auto;touch-action:none;cursor:default}
#${uid} .end{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none} #${uid} .end[hidden]{display:none}
#${uid} .card{pointer-events:auto;width:min(392px,86vw);padding:20px 24px 16px;border-radius:20px;text-align:center;color:#5a3a1d;background:linear-gradient(180deg,#fffcf4,#ffe9c6);border:1px solid #fff;box-shadow:0 28px 70px rgba(30,15,4,.5),0 0 0 1px rgba(255,255,255,.5)}
#${uid} .cap{font-size:10px;letter-spacing:.3em;color:rgba(90,58,29,.45)} #${uid} .stars{margin-top:4px;font-size:30px;line-height:1.1;letter-spacing:5px} #${uid} .stars i{font-style:normal;color:#ddcab0} #${uid} .stars i.on{color:#f5a623;text-shadow:0 2px 0 rgba(170,100,15,.22)}
#${uid} .title{margin-top:1px;font-size:22px;font-weight:900;letter-spacing:.16em;color:#7a4a1e} #${uid} .sub{margin-top:3px;font-size:12px;color:rgba(90,58,29,.62)}
#${uid} .rows{margin-top:11px;padding-top:7px;border-top:1px dashed rgba(122,74,30,.28);font-size:13px} #${uid} .rows div{display:flex;justify-content:space-between;padding:3px 8px;color:rgba(90,58,29,.7)} #${uid} .rows b{color:#7a4a1e;font-variant-numeric:tabular-nums}
#${uid} .total{display:flex;justify-content:space-between;align-items:baseline;margin-top:5px;padding:7px 8px 0;border-top:1px dashed rgba(122,74,30,.28);font-size:13px;font-weight:800;color:#7a4a1e} #${uid} .total b{font-size:26px;font-weight:900;color:#a86b12;font-variant-numeric:tabular-nums}
#${uid} .btns{display:flex;gap:10px;margin-top:13px} #${uid} .btns button{flex:1;border:0;border-radius:11px;padding:11px 4px;font:inherit;font-size:15px;font-weight:800;letter-spacing:.1em;cursor:pointer}
#${uid} .again{background:linear-gradient(180deg,#ffd95e,#f0a52a);color:#5a3208;box-shadow:0 5px 0 #c47c0d} #${uid} .leave{background:#efe0c4;color:#7a5a34;box-shadow:0 5px 0 #cdb18b}
#${uid} .btns button:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.2)}
`;
  document.head.appendChild(styleEl);
  const root = document.createElement('div'); root.id = uid;
  const cv = document.createElement('canvas'); root.appendChild(cv);
  const endEl = document.createElement('div'); endEl.className = 'end'; endEl.hidden = true; root.appendChild(endEl);
  document.body.appendChild(root);
  const g = cv.getContext('2d');
  const fx = makeKitchenFx(cv, {panel: 'cook'});            // 公用厨房手感包（音效 / 完美 / 飞金币 / 连击）
  // ---- 尺寸（跟随窗口 + DPR）----
  let W = 0, H = 0, DPR = 1, POT = {}, counter;
  const on = (t, f, o) => addEventListener(t, f, Object.assign({signal: ac.signal}, o || {}));
  function resize() {
    DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); cv.style.width = W + 'px'; cv.style.height = H + 'px';
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    lay();
  }
  // UI设计 12-04 重新排版（总策划）：汤锅居中偏左、3 把漏勺挂锅沿；配料 8 碟在右侧两行；面筐 3 个在左；
  // 碗、汤勺、葱花、出餐铃在右下；订单篮在屏幕左上。坐标都按灶台区域的比例算，1280×800、1920×1080 都不重叠、不被裁。
  function lay() {
    const bh = Math.round(H * (scene ? .45 : .58)), D = {x: 0, y: H - bh, w: W, h: bh};
    L.desk = D; L.old = false;
    const cw = Math.min(W - 32, 1500), x0 = (W - cw) / 2, X = f => x0 + cw * f, Y = f => D.y + bh * f;
    L.cw = cw; L.x0 = x0;
    const potW = Math.min(cw * .27, bh * .74), potH = potW * 227 / 256, pcx = X(.37), pBot = Y(.80);   // UI设计 12-04：整体往上挪，下排名字不贴屏幕底边
    L.burn = {x: pcx, y: pBot - potH * .27};   // 12-04 用户：锅要正坐在灶眼上。汤锅插画的锅底中心在 (50%, 73%)，灶台图的火圈中心在 (50%, 32.5%)，两点对齐
    L.pot = {cx: pcx, w: potW, h: potH, top: pBot - potH, bot: pBot, soupY: pBot - potH + potH * .27, soupRx: potW * .36, soupRy: potH * .14};
    POT = {x: pcx - potW / 2, y: pBot - potH * .6, w: potW, h: potH * .6};   // 旧画法兜底用
    L.sr = potW * (SLOT_N===4?.075:.087);                                                         // 漏勺头半径（也是点击范围）
    if (SLOT_N === 4) {                                                        // 第三阶段升级：第四把漏勺
      L.slotX = [-.36, -.12, .12, .36].map(f => pcx + potW * f);
      L.slotXc = [-.27, -.09, .09, .27].map(f => pcx + potW * f);
    } else {
      L.slotX = [-.3, 0, .3].map(f => pcx + potW * f);                           // 放料时提在锅沿上方
      L.slotXc = [-.255, 0, .255].map(f => pcx + potW * f);                        // 挂锅时收进汤里
    }
    const pw = cw * .066, ph = bh * .27;                                       // 配料碟
    L.tops = []; for (let k = 0; k < TOPPINGS.length; k++) {const cx = X(.565 + (k % 4) * .071), by = Y(k < 4 ? .42 : .77); L.tops.push({x: cx - pw / 2, y: by - ph, w: pw, h: ph, cx, by});}
    const nw = cw * .072, nh = bh * .3;                                        // 面筐
    L.nood = []; for (let k = 0; k < 3; k++) {const cx = X(.05 + k * .08), by = Y(.70); L.nood.push({x: cx - nw / 2, y: by - nh, w: nw, h: nh, cx, by});}
    L.bowl = {cx: X(.905), by: Y(.49), w: Math.min(cw * .125, bh * .46)};
    const ib = Y(.85), isz = Math.min(cw * .05, bh * .23);
    L.spoon = {x: X(.835), y: ib - isz * .5, r: isz * .55, by: ib, s: isz};
    L.scallion = {x: X(.885), y: ib - isz * .45, r: isz * .55, by: ib, s: isz};
    L.bell = {x: X(.935),   /* 右下角留给 kitchen_fx 的声音按钮 */ y: ib - isz * .45, r: isz * .5, by: ib, s: isz};
    const bkW = 112, bkH = 120;
    L.baskets = []; for (let k = 0; k < 3; k++) L.baskets.push({x: 16 + k * (bkW + 12), y: 16, w: bkW, h: bkH});
    for (const s of S.slots) if (!s.drag) { s.x = 0; s.y = 0; }
    L.model=false;
    for (const s of S.slots)s.hit=null;
    if(!artReady())layOld();
    else if(W>=930 && H>=570 && W/H>=1.31){
      if(counter===undefined){
        try{counter=noodleCounter(window.__v2?.ctx?.THREE,SLOT_N);}
        catch(e){console.warn('三维后厨不可用，切换到插画台面',e);counter=null;}
      }
      if(counter){counter.layout(L,W,H);L.model=true;}
    }
  }
  function layOld() {                                     // 外包原来的排法（插画没到齐时用）
    const bh = Math.round(H * (scene ? .45 : .58));       // 灶台占下方高度
    L.desk = {x: 0, y: H - bh, w: W, h: bh};
    const podW = Math.min(W * .62, 980), podH = bh - 26;
    POT = {x: (W - podW) / 2 + 8, y: H - podH * .52, w: podW * .46, h: podH * .46};
    L.bell = {x: POT.x + POT.w + 34, y: H - 44, r: 20};
    L.spoon = {x: L.bell.x + 66, y: H - 46, r: 17};
    L.scallion = {x: L.spoon.x + 62, y: H - 46, r: 17};
    L.baskets = [];
    const bkW = 84, bkg = 14, y0 = H - bh + 26;
    for (let k = 0; k < 3; k++) L.baskets.push({x: 20 + k * (bkW + bkg), y: y0, w: bkW, h: 96});
    L.nood = [];
    for (let k = 0; k < 3; k++) L.nood.push({x: 24 + k * 74, y: H - 66, w: 66, h: 40});
    L.tops = [];
    for (let k = 0; k < TOPPINGS.length; k++) L.tops.push({x: 300 + (k % 4) * 74 + (scene ? 0 : 0), y: H - 96 + Math.floor(k / 4) * 46, w: 64, h: 40});
    for (const s of S.slots) if (!s.drag) { s.x = 0; s.y = 0; } // 槽位位置由 draw 里按 seq 排
    L.sr = 46; L.old = true;
  }
  resize(); on('resize', resize);
  on('gesturestart', e => e.preventDefault(), {signal: ac.signal});
  // ---- 引导 ----
  const TUT_KEY = 'xm.job.cook.tut';
  let tutDone = false;
  try { tutDone = !!JSON.parse(localStorage.getItem(TUT_KEY) || '0'); } catch (e) {}
  const tutSeen = () => { try { localStorage.setItem(TUT_KEY, '1'); } catch (e) {} tutDone = true; };
  // ===================== 订单 / 漏勺 =====================
  function newOrder() {
    const n = Math.round(rnd(cfg.nmin, cfg.nmax));
    const pool = TOPPINGS.map((_, i) => i).sort(() => Math.random() - .5);
    const top = pool.slice(0, n).sort((a, b) => a - b);
    const o = {id: ++S.oid, top, nd: Math.floor(rnd(0, NOODLES.length)), t0: S.t, served: false, gone: false, seat: 0,
      cid: fx.pickCustomer(), special: fx.specialFor(S.oid), limit: PATIENCE, bigLeft: 1};
    if (o.special === 'regular') {                       // 老顾客：固定的最爱 = 大肠、虾、肉片、鱼丸 + 油面
      o.cid = S.favorite; o.top = [0, 3, 6, 7].slice(0, Math.max(2, Math.min(4, n))).sort((a, b) => a - b); o.nd = 0;
    }
    // 第三阶段新品：加大份 Lv2 / 全家福 Lv3 / 干拌沙茶面 Lv4（做法各不相同）
    const roll = Math.random();
    if (o.special !== 'regular') {
      if (level >= 4 && roll < .16) { o.dry = true; o.top = pool.slice(0, Math.max(3, n)).sort((a, b) => a - b); }
      else if (level >= 3 && roll < .34) { o.family = true; o.top = TOPPINGS.map((_, i) => i); }
      else if (level >= 2 && roll < .5) { o.big2 = true; o.top = TOPPINGS.map((_, i) => i).sort(() => Math.random() - .5).slice(0, Math.max(5, Math.min(6, n + 2))).sort((a, b) => a - b); }
    }
    o.need = (o.family || o.big2 || o.dry) ? o.top.length + 1 : 0;   // 新品要下齐：面 + 所有配料
    if (o.special === 'delivery') o.limit = 60;          // 外卖单：45 秒内出餐 +¥5，超时小费减半
    if (o.special === 'big') { o.bigLeft = 3; o.limit = 100; }   // 大单：一张单 3 碗，奖励 ×1.5
    S.orders.push(o); call(onCustomer, {type: 'come', order: bowlName(o), id: o.id});
    call(toast, o.special ? '特殊订单' : '新客点单', '第 ' + o.id + ' 位：' + bowlName(o) +
      (o.special === 'delivery' ? '（外卖，45 秒内要出）' : o.special === 'regular' ? '（老顾客又来了）' : o.special === 'big' ? '（大单 3 碗）' : ''));
    return o;
  }
  // 各订单单独留碗。以固定篮号显示，捞走其它篮时不会挪动正在计时的热区。
  function pickOrder(o) {
    if (!o || o.gone || o.served || o.id === S.sel) return;
    const previous=orderOf(S.sel);
    if (previous) previous.bowl=S.bowl;
    S.sel=o.id; S.bowl=o.bowl||null; S.bowlK=0;
    S.pourT=0; S.scT=0; mixDrag=null;
    fx.sfx('tick',.38);
  }
  function addIngredient(o,kind,idx) {
    if(!o || o.gone || o.served)return;
    const food=(kind==='top'?TOPPINGS:NOODLES)[idx];
    const same=it=>it.kind===kind && it.idx===idx;
    if(S.bowl?.items.some(same)||S.slots.some(s=>s.oid===o.id && s.items.some(same)))
      return note(food.name+'已经取过了',true);
    let s=S.slots.find(s=>fresh(s)&&s.oid===o.id&&s.target===food.t);
    if(!s){
      if(S.slots.length>=SLOTMAX)return note('漏勺都满了，先把熟的捞进碗里',true);
      const lane=Array.from({length:SLOTMAX},(_,i)=>i).find(i=>!S.slots.some(s=>s.lane===i));
      s={id:++SEQ,oid:o.id,lane,target:food.t,items:[],cooking:false,t0:0,done:false};
      S.slots.push(s);
    }
    const it={kind,idx};
    s.items.push(it);
    const b=kind==='top'?L.tops[idx]:L.nood[idx];
    S.fx.push({kind:'add',t:0,it,x:b.cx||b.x,y:b.cy||b.by||b.y,lane:s.lane});
    note(food.name+'放入 '+(s.lane+1)+' 号篮 · '+s.target+' 秒');
    fx.sfx('plop',.5);
  }
  function hang(s) {
    if (!s || s.cooking || s.done || !s.items.length) return;
    s.cooking = true; s.t0 = S.t; fx.sfx('sizzle_burst',.33); fx.sfx('plop', .9);
    S.shakePulse = 1;
  }
  // 熟度：返回每样的 ratio
  function ratios(s) {
    const st = s.t0;
    return s.items.map(it => {
      const target = it.kind === 'noodle' ? NOODLES[it.idx].t : TOPPINGS[it.idx].t;
      return {it, target, ratio: (S.t - st) / target};
    });
  }
  function slotWorst(s) { const r = ratios(s); let w = 0; for (const q of r) w = Math.max(w, q.ratio); return w; }
  function slotBest(s) { const r = ratios(s); let w = 9; for (const q of r) w = Math.min(w, q.ratio); return w; }
  // 捞起：判定熟度，倒进碗里
  function lift(s) {
    if (!s || !s.cooking || s.done) return;
    const order=orderOf(s.oid);
    if (!order || order.gone || order.served) return;
    pickOrder(order);
    const r = ratios(s);
    let allGood = true, allRaw = true, allOld = true;
    const res = r.map(q => {
      const c = q.ratio <= RAW ? 'raw' : q.ratio >= OLD ? 'old' : 'good';
      if(c!=='good')allGood=false; if(c!=='raw')allRaw=false;
      if (c !== 'old') allOld = false; else allGood = false;
      return {name: q.it.kind === 'noodle' ? NOODLES[q.it.idx].name : TOPPINGS[q.it.idx].name, c, ratio: q.ratio};
    });
    s.done = true; s.cooking = false;
    S.bowl = S.bowl || {items: [], soup: false, scallion: false, good: true, order: s.oid, res: [], mix: 0};
    for (const it of s.items) S.bowl.items.push(it);
    S.bowl.res = S.bowl.res.concat(res);
    S.bowl.good = S.bowl.good && allGood;
    S.fx.push({kind: 'lift', lane:s.lane, t: 0, x: s.x, y: s.y, items: s.items.slice()});
    if (allGood) fx.perfect(s.x, s.y - 8 * (LAY.u || 1), '刚好！'); else fx.sfx('meh', .8);
    if (allGood) note('全部刚好！', false); else note(allOld ? '烫老了' : allRaw ? '还没熟' : '有生有老', true);
    if (!opts.training && S.tutOn) { S.tutOn = false; tutSeen(); }   // 第一次捞完就算学会，引导收起来
    // 漏勺用完丢弃
    S.slots = S.slots.filter(x => x !== s);
  }
  // 出餐
  function serve() {
    if (!S.bowl || !S.bowl.items.length) { note('碗里还没有东西', true); return; }
    const o = orderOf(S.sel);
    if (!o || o.gone || o.served || S.bowl.order!==o.id) return note('请先选好要出的订单',true);
    const missing = o.top.filter(idx=>!S.bowl.items.some(it=>it.kind==='top'&&it.idx===idx)).map(i=>TOPPINGS[i].name);
    if (!S.bowl.items.some(it=>it.kind==='noodle'&&it.idx===o.nd)) missing.unshift(NOODLES[o.nd].name);
    if (missing.length) return note('碗里还差 '+missing.join('、'), true);
    if (o && o.dry) {                                    // 第三阶段新品：干拌面不浇汤，要拌开
      if (S.bowl.soup) { note('干拌沙茶面不用浇汤', true); return; }
      if (!S.bowl.scallion) { note('还没撒葱花', true); return; }
      if (!(S.bowl.mix >= .95)) { note('干拌面要拌一拌：按住碗左右拖几下', true); return; }
    } else if (!S.bowl.soup || !S.bowl.scallion) { note(!S.bowl.soup ? '还没浇沙茶汤' : '还没撒葱花', true); return; }
    if (o && o.need && S.bowl.items.length < o.need) { note('这单要下齐 ' + o.need + ' 样（现在 ' + S.bowl.items.length + ' 样）', true); return; }
    const wait = o ? S.t - o.t0 : 0;
    const ok = S.bowl.good && wait <= (o ? (o.limit || PATIENCE) : PATIENCE);
    let mul = 1, bonus = 0, specNote = '';                       // 特殊订单：老顾客 ×2、大单 ×1.5、外卖准时 +¥5 / 超时减半
    if (o) {
      if (o.special === 'regular') { mul *= 2; specNote = '（老顾客 ×2）'; }
      if (o.special === 'big') { mul *= 1.5; specNote = '（大单 ×1.5）'; }
      if (o.special === 'delivery') { if (wait <= 45) { bonus = 5; specNote = '（外卖准时 +¥5）'; } else { mul *= .5; specNote = '（外卖超时，小费减半）'; } }
    }
    const lastServe = o.bigLeft <= 1;
    if (o) { if (o.special==='big') o.bigLeft = Math.max(0, (o.bigLeft || 1) - 1); if (lastServe) { o.served = true; o.servedAt = S.t; } }
    S.served++; if (ok) S.satisfied++;
    if (opts.training) return;
    const tipRaw = ok ? (wait <= 20 ? 3 : wait <= 32 ? 2 : 1) : 0, tipK0 = ok ? fx.tip(tipRaw * mul) + bonus : 0, tips0 = S.tips; S.tipR = (S.tipR || 0) + tipK0; S.tips = Math.round(S.tipR * TIPK); const tip = S.tips - tips0;
    call(onCustomer, {type: ok ? 'ok' : 'bad', order: o ? bowlName(o) : '出餐', tip, wait: +wait.toFixed(1)});
    note(ok ? '客人满意！' + (tip ? ' 小费 ¥' + tip : '') + specNote : '客人不太满意', !ok);
    if (o && !lastServe) note('大单还差 ' + o.bigLeft + ' 碗，接着下');
    fx.combo.hit(ok);
    if (ok) { fx.sfx('bell', .85); fx.sfx('happy', 1); const hd = LAY.hud; if (hd) fx.coins(L.bowl.cx, L.bowl.by - 20, hd.x + hd.w * .5, hd.y + hd.h * .5, Math.max(1, Math.min(6, tip || 1))); if (tip) fx.float('+¥' + tip, L.bowl.cx, L.bowl.by - 40, '#ffd75e'); }
    else fx.sfx('meh', 1);
    // 成品展示：屏幕中间放大半秒（bowl_*.webp，没图就画一个碗）+ 星星 + 客人评语，再飞向出餐铃
    const bowlArtName = o ? (o.dry ? 'bowl_dry' : (o.family || o.big2) ? 'bowl_big' : o.nd === 1 ? 'bowl_rice' : o.nd === 2 ? 'bowl_thin' : 'bowl_rice') : 'bowl_rice';
    const bowlArt = L.model?counter.plated(S,L):fx.art('cook', bowlArtName);
    const words = ok ? ['汤头真香', '就是这个味', '好 Q！'] : ['火候差了点', '味道不太对'];
    fx.showcase({stars: ok ? (tipRaw >= 3 ? 3 : 2) : 1, comment: words[(Math.random() * words.length) | 0], toX: L.bell.x, toY: L.bell.y,
      draw: (c2, x2, y2, s2) => { if (bowlArt) c2.drawImage(bowlArt, x2 - s2 / 2, y2 - s2 / 2, s2, s2); else doneBowl(c2, x2, y2, s2, o); }});
    S.bowl = o.bowl = null; S.bellT = .5; if(lastServe) S.sel=null;
    // 出餐后客人走（大单要上完最后一碗）
    if (lastServe) setTimeout0(() => { o.gone = true; }, .8);
  }
  const timers = [];
  function setTimeout0(fn, ms) { const id = setTimeout(() => { const i = timers.indexOf(id); if (i >= 0) timers.splice(i, 1); try { fn(); } catch (e) {} }, ms * 1000); timers.push(id); return id; }
  function note(t, bad) { S.note = t; S.noteT = 1.6; S.noteBad = !!bad; }
  // 成品替身：没有 bowl_*.webp 时画一碗沙茶面（成品展示用）
  function doneBowl(c2, x, y, s, o) {
    const w = s * .82, h = s * .5;
    c2.save(); c2.translate(x, y);
    c2.fillStyle = '#fffaf0'; c2.beginPath(); c2.ellipse(0, h * .12, w * .5, h * .44, 0, 0, TAU); c2.fill();
    c2.fillStyle = '#f2e6cf'; c2.beginPath(); c2.ellipse(0, h * .05, w * .44, h * .3, 0, 0, TAU); c2.fill();
    c2.fillStyle = '#b8491f'; c2.beginPath(); c2.ellipse(0, h * .02, w * .38, h * .24, 0, 0, TAU); c2.fill();
    if (o) for (let i = 0; i < Math.min(4, o.top.length); i++) { c2.fillStyle = TOPPINGS[o.top[i]].color; c2.beginPath(); c2.ellipse(-w * .2 + (i % 2) * w * .4, -h * .02 + Math.floor(i / 2) * h * .16, w * .1, h * .06, 0, 0, TAU); c2.fill(); }
    c2.fillStyle = '#4fbf5a';
    for (let i = 0; i < 8; i++) { c2.beginPath(); c2.arc(-w * .2 + (i * 37 % 100) / 100 * w * .4, -h * .12 + (i * 23 % 100) / 100 * h * .14, Math.max(1, s * .012), 0, TAU); c2.fill(); }
    c2.restore();
  }
  function pourSoup() { if (!S.bowl || !S.bowl.items.length) { note('先捞面进碗', true); return; } const cur = orderOf(S.sel) || S.orders.find(x => !x.served && !x.gone); if (cur && cur.dry) { note('这单是干拌沙茶面，不用浇汤，最后要拌酱', true); return; } S.bowl.soup = true; S.refilling=false; S.pourT = .9; fx.sfx('pour', .55); S.pourSnd = true; S.bubbles.push({x: L.spoon.x, y: L.spoon.y, t: 0, k: 8}); }
  function addSoup() { S.refilling=true; S.soupLow = false; S.pourT = .7; S.pourSnd = true; fx.sfx('pour', .7); fx.float('加了一勺高汤', L.pot.cx, L.pot.top + 10, '#ffe9a8'); note('加了一勺高汤，汤回来了'); }
  function scallion() { if (!S.bowl || !S.bowl.items.length) { note('先捞面进碗', true); return; } S.bowl.scallion = true; S.scT = .6; fx.sfx('chop', .45); }
  // ===================== 主循环 =====================
  function tick(dt) {
    if(!opts.training || S.slots.some(s=>s.cooking && slotBest(s)<1)) S.t += dt; S.potT += dt;
    fx.update(dt); if(!opts.training) fx.countdown(SHIFT - S.t);
    fx.sfx('sizzle', S.slots.some(s => s.cooking) ? .38 : 0);   // 锅里一直咕嘟：有漏勺在锅里就「滋——」
    if(!opts.training) fx.clock(S.t);                                               // 高峰期（第 60~90 秒）：横幅、节拍、小费翻倍
    if (!S.accidentDone && S.t >= S.accidentAt) {                // 小意外：汤快干了
      S.accidentDone = true; S.soupLow = true; fx.sfx('meh', .8);
      note('汤快干了！点一下汤勺加一勺高汤', true); call(toast, '小意外', '锅里的汤快干了，点汤勺加高汤');
    }
    // 来客（高峰期来客间隔减半）
    if (S.t >= S.nextAt && S.orders.filter(o => !o.gone).length < cfg.max) { newOrder(); S.nextAt = S.t + cfg.gap * (fx.rush ? .5 : 1) * rnd(.85, 1.15); }
    // 客人等太久走掉
    for (const o of S.orders) {
      if (!o.served && !o.gone && S.t - o.t0 > (o.limit || PATIENCE)) {
        o.gone = true; call(onCustomer, {type: 'leave', order: bowlName(o), id: o.id});
        note('客人等不及走了', true); fx.sfx('meh', .9); fx.combo.miss();
      }
    }
    S.orders = S.orders.filter(o => !o.gone);
    if (S.sel && !orderOf(S.sel)) {S.sel=null;S.bowl=null;mixDrag=null;}
    S.slots=S.slots.filter(s=>orderOf(s.oid));
    for(const s of S.slots) if(s.cooking && !s.ready && slotBest(s)>RAW) {
      s.ready=true;
      fx.sfx('bell',.45);
    }
    // 漏勺里熟过头：提示（不自动捞，玩家自己负责）
    for (const s of S.slots) if (s.cooking && slotBest(s) >= OLD) { if (!s.alerted) { s.alerted = true; note('有东西烫老了！', true); } }
    // 特效
    for (const f of S.fx) f.t += dt;
    S.fx = S.fx.filter(f => f.t < (f.kind === 'lift' ? .7 : .8));
    for (const b of S.bubbles) b.t += dt; S.bubbles = S.bubbles.filter(b => b.t < 1.2);
    S.shakePulse = Math.max(0, S.shakePulse - dt * 2);
    S.pourT = Math.max(0, S.pourT - dt); S.scT = Math.max(0, S.scT - dt);
    if (S.pourSnd && S.pourT <= 0) { fx.sfx('pour', 0); S.pourSnd = false; }
    {const b = S.bowl, tgt = !b ? 0 : (b.items.length ? .4 : 0) + (b.soup ? .4 : 0) + (b.scallion ? .2 : 0); S.bowlK += (tgt - S.bowlK) * Math.min(1, dt * 3);}
    S.bellT = Math.max(0, S.bellT - dt);
    if (S.noteT > 0) S.noteT -= dt;
    // 倒计时
    if (!opts.training && !S.ended && S.t >= SHIFT) finish(false);
  }
  // ===================== 结算 =====================
  function stars() {
    const p = S.served ? S.satisfied / S.served : 0;
    if (p >= .9 && S.served >= 10) return 3; if (p >= .7 && S.served >= 6) return 2; return S.served ? 1 : 0;
  }
  function finish(quit) {
    if (S.ended) return false;
    S.ended = true; S.quit = !!quit; S.done = true;
    fx.sfx('sizzle', 0); fx.sfx('pour', 0);
    const base = quit ? 0 : BASE_, pay = base + S.served * PER_BOWL;
    const st = stars();
    const res = {pay, tips: S.tips, stars: st, served: S.served, satisfied: S.satisfied, quit: !!quit};
    endEl.hidden = false;
    const starHtml = [0, 1, 2].map(i => `<i class="${i < st ? 'on' : ''}">★</i>`).join('');
    endEl.innerHTML = `<div class="card"><div class="cap">${quit ? '提前下班' : '一个班结束'}</div>
<div class="stars">${starHtml}</div>
<div class="title">${quit ? '辛苦了' : st >= 3 ? '师傅手艺真好！' : st >= 2 ? '干得不错' : '再练练'}</div>
<div class="sub">${quit ? '没上满班，只有提成和小费' : '底薪 ¥' + BASE_ + ' + 提成 + 小费'}</div>
<div class="rows"><div><span>出了几碗</span><b>${S.served} 碗</b></div><div><span>满意的</span><b>${S.satisfied} 碗</b></div>
<div><span>底薪</span><b>¥${base}${quit ? '（没上满班）' : ''}</b></div><div><span>提成</span><b>¥${S.served * PER_BOWL}</b></div><div><span>小费</span><b>¥${S.tips}</b></div></div>
<div class="total"><span>总收入</span><b>¥${pay + S.tips}</b></div>
<div class="btns"><button class="again">再上一个班</button><button class="leave">下班</button></div></div>`;
    endEl.querySelector('.again').addEventListener('click', () => { if (!closed) restart(); }, {signal: ac.signal});   // 再开一班：不重复回调
    endEl.querySelector('.leave').addEventListener('click', () => { close(); }, {signal: ac.signal});
    call(onEnd, res);                      // 每班只在结束时回调一次
    return true;
  }
  function restart() {
    endEl.hidden = true;
    fx.reset(); fx.sfx('sizzle', 0); fx.sfx('pour', 0); fx.planSpecials();
    S.accidentAt = rnd(52, 90); S.accidentDone = false; S.soupLow = false;
    S.t = 0; S.orders = []; S.slots = []; S.bowl = null; S.sel = null; S.oid = 0; S.nextAt = 1.0;
    S.served = S.satisfied = S.tips = S.tipR = 0; S.ended = false; S.quit = false; S.note = ''; S.noteT = 0; S.fx = []; S.done = false;
    for (const id of timers) clearTimeout(id); timers.length = 0;
  }
  let sent = false;
  function closeFromEnd(res) {
    if (!closed) { try { onEnd && onEnd(res); } catch (e) {} }
    close();
  }
  // ===================== 绘制 =====================
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function drawDesk(ctx) {
    const D = L.desk;
    const gr = ctx.createLinearGradient(0, D.y, 0, H);
    gr.addColorStop(0, 'rgba(120,84,52,.94)'); gr.addColorStop(.35, 'rgba(96,64,38,.95)'); gr.addColorStop(1, 'rgba(70,45,26,.96)');
    if (!scene) { ctx.fillStyle = '#1a1512'; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = gr; ctx.fillRect(0, D.y, W, D.h);
    ctx.fillStyle = 'rgba(255,220,170,.14)'; ctx.fillRect(0, D.y, W, 3);
    // 灶台台面纹理
    ctx.strokeStyle = 'rgba(0,0,0,.10)'; ctx.lineWidth = 1;
    for (let y = D.y + 24; y < H; y += 26) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    // 汤锅
    const P = POT, cx = P.x + P.w / 2, cy = P.y + P.h / 2;
    ctx.save();
    ctx.beginPath(); ctx.ellipse(cx, cy + P.h * .32, P.w * .52, P.h * .2, 0, 0, TAU); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, cy, P.w * .5, P.h * .42, 0, 0, TAU); ctx.fillStyle = '#3b3a38'; ctx.fill();
    const soup = ctx.createRadialGradient(cx - P.w * .1, cy - P.h * .1, 4, cx, cy, P.w * .46);
    soup.addColorStop(0, '#c4552c'); soup.addColorStop(.55, '#a63f1f'); soup.addColorStop(1, '#7e2c12');
    ctx.beginPath(); ctx.ellipse(cx, cy, P.w * .44, P.h * .35, 0, 0, TAU); ctx.fillStyle = soup; ctx.fill();
    // 滚动的汤：几圈波浪 + 气泡
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, P.w * .44, P.h * .35, 0, 0, TAU); ctx.clip();
    ctx.strokeStyle = 'rgba(255,190,120,.32)'; ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      const ph = S.potT * (1.4 + k * .5);
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = i / 40 * TAU, rr = .34 - k * .07;
        const xx = cx + Math.cos(a) * P.w * rr, yy = cy + Math.sin(a) * P.h * rr + Math.sin(a * 3 + ph) * 2.4;
        i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);
      }
      ctx.stroke();
    }
    for (let k = 0; k < 7; k++) {
      const tt = (S.potT * .5 + k / 7) % 1, a = k * 2.4 + S.potT * .6;
      const xx = cx + Math.cos(a) * P.w * .3 * tt, yy = cy + Math.sin(a) * P.h * .3 * tt;
      ctx.beginPath(); ctx.arc(xx, yy, 1.6 + tt * 2.4, 0, TAU); ctx.fillStyle = `rgba(255,225,180,${.22 * (1 - tt)})`; ctx.fill();
    }
    ctx.restore();
    // 热气
    for (let k = 0; k < 5; k++) {
      const ph = (S.potT * .22 + k * .2) % 1, yy = cy - ph * P.h * .9, xx = cx + Math.sin(ph * 6 + k) * P.w * .18;
      ctx.beginPath(); ctx.arc(xx, yy, 6 + ph * 14, 0, TAU); ctx.fillStyle = `rgba(255,248,236,${.14 * (1 - ph)})`; ctx.fill();
    }
    ctx.restore();
    // 3 个挂勺位（画在锅上方）
    const baseX = cx - 150;
    S.slots.forEach((s, k) => {
      if (s.drag) return;
      drawSlot(ctx, s, baseX + s.lane * 150, cy - P.h * .62);
    });
    // 配料碟 + 面筐
    for (let k = 0; k < TOPPINGS.length; k++) {
      const b = L.tops[k], tp = TOPPINGS[k];
      ctx.beginPath(); ctx.ellipse(b.x + b.w / 2, b.y + b.h * .55, b.w * .46, b.h * .3, 0, 0, TAU); ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(b.x + b.w / 2, b.y + b.h * .5, b.w * .44, b.h * .3, 0, 0, TAU); ctx.fillStyle = '#efe6d2'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(b.x + b.w / 2, b.y + b.h * .46, b.w * .32, b.h * .2, 0, 0, TAU); ctx.fillStyle = tp.color; ctx.fill();
      ctx.fillStyle = INK; ctx.font = `600 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(tp.name, b.x + b.w / 2, b.y + b.h + 10);
    }
    for (let k = 0; k < NOODLES.length; k++) {
      const b = L.nood[k], nd = NOODLES[k];
      roundRect(ctx, b.x, b.y, b.w, b.h, 8); ctx.fillStyle = '#e4d6ba'; ctx.fill();
      ctx.fillStyle = nd.color; roundRect(ctx, b.x + 5, b.y + 5, b.w - 10, b.h - 14, 6); ctx.fill();
      ctx.fillStyle = INK; ctx.font = `600 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(nd.name, b.x + b.w / 2, b.y + b.h + 12);
    }
    // 碗（中间偏右）
    const bx = W - 250, by = H - 96;
    if (S.bowl) {
      ctx.beginPath(); ctx.ellipse(bx, by + 26, 58, 20, 0, 0, TAU); ctx.fillStyle = '#fffaf0'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(bx, by + 18, 52, 17, 0, 0, TAU); ctx.fillStyle = S.bowl.soup ? '#b8491f' : '#f6f0e2'; ctx.fill();
      for (let i = 0; i < Math.min(4, S.bowl.items.length); i++) {
        const it = S.bowl.items[i], c = it.kind === 'noodle' ? NOODLES[it.idx].color : TOPPINGS[it.idx].color;
        ctx.beginPath(); ctx.ellipse(bx - 24 + (i % 2) * 46, by + 14 + Math.floor(i / 2) * 12, 15, 7, 0, 0, TAU); ctx.fillStyle = c; ctx.fill();
      }
      if (S.bowl.scallion) { for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.arc(bx - 34 + (i * 37) % 70, by + 8 + (i * 23) % 16, 1.8, 0, TAU); ctx.fillStyle = '#4fbf5a'; ctx.fill(); } }
      ctx.fillStyle = INK2; ctx.font = `600 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('碗', bx, by + 46);
    } else {
      ctx.beginPath(); ctx.ellipse(bx, by + 26, 58, 20, 0, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
      ctx.fillStyle = 'rgba(255,240,220,.6)'; ctx.font = `600 12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('空碗（等着装）', bx, by + 4);
    }
    // 汤勺、葱碟、出餐铃
    const sp = L.spoon, sc = L.scallion, be = L.bell;
    ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r, 0, TAU); ctx.fillStyle = '#b9b3a6'; ctx.fill();
    ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r - 4, 0, TAU); ctx.fillStyle = '#d9d3c4'; ctx.fill();
    ctx.fillStyle = INK; ctx.font = `600 10px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('浇汤', sp.x, sp.y + sp.r + 12);
    ctx.beginPath(); ctx.arc(sc.x, sc.y, sc.r, 0, TAU); ctx.fillStyle = '#e8f0dc'; ctx.fill();
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(sc.x - 8 + (i % 3) * 8, sc.y - 5 + Math.floor(i / 3) * 9, 3.2, 0, TAU); ctx.fillStyle = '#4fbf5a'; ctx.fill(); }
    ctx.fillStyle = INK; ctx.font = `600 10px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('葱花', sc.x, sc.y + sc.r + 12);
    const br = be.r + (S.bellT > 0 ? 4 : 0);
    ctx.beginPath(); ctx.arc(be.x, be.y, br, 0, TAU); ctx.fillStyle = '#f2c14e'; ctx.fill();
    ctx.beginPath(); ctx.arc(be.x, be.y, br - 5, 0, TAU); ctx.fillStyle = '#ffe7a3'; ctx.fill();
    ctx.fillStyle = INK; ctx.font = `700 10px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('出餐', be.x, be.y + br + 12);
    // 订单篮（左上）
    ctx.textAlign = 'left';
    S.orders.forEach((o, k) => {
      const b = L.baskets[k]; if (!b) return;
      const on_ = S.sel === o.id;
      roundRect(ctx, b.x, b.y, b.w, b.h, 12);
      ctx.fillStyle = on_ ? 'rgba(255,236,180,.96)' : 'rgba(255,250,238,.9)'; ctx.fill();
      ctx.strokeStyle = on_ ? '#f0a52a' : 'rgba(120,84,52,.35)'; ctx.lineWidth = on_ ? 3 : 1.5; ctx.stroke();
      ctx.fillStyle = INK; ctx.font = `700 10px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillText('第 ' + o.id + ' 单', b.x + b.w / 2, b.y + 14);
      for (let i = 0; i < o.top.length; i++) { const t = TOPPINGS[o.top[i]]; ctx.beginPath(); ctx.arc(b.x + 16 + (i % 2) * 26, b.y + 32 + Math.floor(i / 2) * 18, 8, 0, TAU); ctx.fillStyle = t.color; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 1; ctx.stroke(); }
      const nd = NOODLES[o.nd];
      roundRect(ctx, b.x + 8, b.y + b.h - 26, b.w - 16, 18, 5); ctx.fillStyle = nd.color; ctx.fill();
      ctx.fillStyle = '#5a3a1c'; ctx.font = `600 9px ${FONT}`; ctx.fillText(nd.name, b.x + b.w / 2, b.y + b.h - 13);
      // 剩余耐心条
      const left = Math.max(0, 1 - (S.t - o.t0) / PATIENCE);
      ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(b.x + 8, b.y + b.h - 5, b.w - 16, 3);
      ctx.fillStyle = left > .5 ? '#5fc46a' : left > .22 ? '#f0b02a' : '#e2533f'; ctx.fillRect(b.x + 8, b.y + b.h - 5, (b.w - 16) * left, 3);
    });
  }
  function drawSlot(ctx, s, x, y) {
    s.x = x; s.y = y;
    const r = 46;
    // 漏勺：长柄 + 圆勺
    ctx.save();
    ctx.strokeStyle = '#c9a06a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + r * .4, y + r * .4); ctx.lineTo(x + r * 1.9, y + r * 1.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = s.cooking ? 'rgba(140,86,44,.95)' : '#dfd7c6'; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2; ctx.stroke();
    // 里面的东西
    const items = s.items;
    for (let i = 0; i < items.length; i++) {
      const it = items[i], c = it.kind === 'noodle' ? NOODLES[it.idx].color : TOPPINGS[it.idx].color;
      ctx.beginPath(); ctx.ellipse(x - 18 + (i % 3) * 18, y - 10 + Math.floor(i / 3) * 20, 11, 6.5, .3, 0, TAU); ctx.fillStyle = c; ctx.fill();
    }
    if (s.cooking) {
      // 环形进度：绿区（刚好）在 RAW~OLD 之间；按本篮时长走
      const worst = slotWorst(s), shown = Math.min(1.35, worst);
      const a0 = -Math.PI / 2;
      ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,.28)';
      ctx.beginPath(); ctx.arc(x, y, r + 12, 0, TAU); ctx.stroke();
      // 绿区
      ctx.strokeStyle = 'rgba(90,220,120,.55)';
      ctx.beginPath(); ctx.arc(x, y, r + 12, a0 + RAW / 1.35 * TAU, a0 + OLD / 1.35 * TAU); ctx.stroke();
      // 走过的
      ctx.strokeStyle = worst >= OLD ? '#e2533f' : worst > RAW ? '#5fc46a' : '#f0b02a';
      ctx.beginPath(); ctx.arc(x, y, r + 12, a0, a0 + shown / 1.35 * TAU); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = `700 11px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillText(worst >= OLD ? '老了！' : worst > RAW ? '刚好' : Math.round(worst * 100) + '%', x, y + r + 30);
    } else {
      ctx.fillStyle = 'rgba(255,250,238,.9)'; ctx.font = `600 10px ${FONT}`; ctx.textAlign = 'center';
      ctx.fillText(items.length ? '点它挂锅' : '空漏勺', x, y + r + 20);
    }
    ctx.restore();
  }
  function drawHud(ctx) { if(opts.training)return;
    // 右上：已出 / 收入 / 剩余
    const x = W - 214, y = 16, w = 198, h = 74;
    LAY.hud = {x: x, y: y, w: w, h: h}; fx.setHud(LAY.hud);
    roundRect(ctx, x, y, w, h, 14); ctx.fillStyle = 'rgba(38,25,14,.62)'; ctx.fill();
    ctx.fillStyle = '#ffe7b8'; ctx.font = `900 13px ${FONT}`; ctx.textAlign = 'left';
    ctx.fillText('沙茶面 · 后厨', x + 14, y + 22);
    ctx.font = `700 12px ${FONT}`; ctx.fillStyle = 'rgba(255,235,200,.9)';
    ctx.fillText('已出 ' + S.served + ' 碗', x + 14, y + 44);
    ctx.fillText('收入 ¥' + (S.served * PER_BOWL + S.tips), x + 104, y + 44);
    const left = Math.max(0, SHIFT - S.t);
    ctx.fillText('剩余 ' + Math.ceil(left) + ' 秒', x + 14, y + 64);
    // 倒计时条
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x + 14, y + h - 6, w - 28, 4);
    ctx.fillStyle = left > 40 ? '#5fc46a' : left > 15 ? '#f0b02a' : '#e2533f'; ctx.fillRect(x + 14, y + h - 6, (w - 28) * (left / SHIFT), 4);
    // 提示
    if (S.noteT > 0) {
      ctx.globalAlpha = Math.min(1, S.noteT / .5); ctx.textAlign = 'center';
      ctx.font = `800 17px ${FONT}`; ctx.fillStyle = S.noteBad ? '#ff9a7a' : '#a8f0a0';
      if(L.model)badge(ctx,W*.534,H*.112,S.note,S.noteBad?'#a53024':'#395f45',14,W*.358);else ctx.fillText(S.note, W / 2, H * .34); ctx.globalAlpha = 1;
    }
    // 新手引导
    if (S.tutOn) {
      ctx.textAlign = 'center'; ctx.font = `800 16px ${FONT}`; ctx.fillStyle = 'rgba(255,240,210,.96)';
      const y2 = H * (L.model?.056:.24);
      roundRect(ctx, W / 2 - 250, y2 - 26, 500, 52, 16); ctx.fillStyle = 'rgba(40,24,12,.72)'; ctx.fill();
      ctx.fillStyle = '#ffe7b8'; ctx.fillText('点订单取料，自动分篮 · 点篮下锅，亮绿时再点捞起', W / 2, y2 + 6);
    }
    // 当前选中订单
    const sel = S.sel && orderOf(S.sel);
    if (sel) {
      ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,240,210,.92)'; ctx.font = `700 12px ${FONT}`;
      if(L.model)badge(ctx,143,149,'已选 · '+bowlName(sel),ticketInk(sel.id),12,267);else ctx.fillText('已选：' + bowlName(sel), 20, L.old ? H - 150 : 16 + 120 + 22);
    }
  }
  function draw() {
    g.clearRect(0, 0, W, H);
    if (artReady()) { if (L.old) lay(); drawDeskArt(g); } else drawDesk(g);
    drawHud(g);
    if(!L.old && !opts.training) basketPanel(g);
    if(!classicKitchen&&!opts.training&&!S.ended&&W>=980&&H>=460){
      const o=orderOf(S.sel),b=S.bowl,live=S.slots.filter(s=>s.oid===S.sel);
      const plate=b&&o&&b.items.some(it=>it.kind==='noodle'&&it.idx===o.nd)&&o.top.every(i=>b.items.some(it=>it.kind==='top'&&it.idx===i));
      const steps=['点单','配料','烫煮','捞起',o?.dry?'拌酱':'浇汤','葱花','出餐'];
      const stage=!o?0:!plate?live.some(s=>s.cooking&&slotBest(s)>RAW)?3:live.length?2:1:
        (o.dry?b.mix<.95:!b.soup)?4:!b.scallion?5:6;
      const left=Math.min(W*.53,26+S.orders.length*122),right=W-236;
      if(right-left>330)ribbon(g,(left+right)*.5,30,Math.min(575,right-left),steps,stage);
    }
    fx.draw(g);
  }
  function basketPanel(ctx) {
    const w=L.model?L.sr*2.165:Math.min(125,L.cw*.41/SLOTMAX),y=L.model?H*.91:L.desk.y-32;
    for(let i=0;i<SLOTMAX;i++) {
      const s=S.slots.find(v=>v.lane===i), x=L.pot.cx+(i-(SLOTMAX-1)/2)*w;
      const state=s?.cooking?slotBest(s):0;
      const col=!s?'#726359':state>=OLD?'#b23227':state>RAW?'#147654':ticketInk(s.oid);
      const names=s?.items.map(it=>(it.kind==='top'?TOPPINGS:NOODLES)[it.idx].name).join('·');
      ctx.save();
      roundRect(ctx,x-w/2+3,y-26,w-6,49,10);
      ctx.fillStyle=s?'#fff7e7':'#fffbefc5';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=2;ctx.stroke();
      ctx.textAlign='center';ctx.font='bold 12px '+FONT;ctx.fillStyle=col;
      ctx.fillText(s?'#'+s.oid+' '+names:(i+1)+' 号篮',x,y-9,w-14);
      const text=!s?'空篮':!s.cooking?'下锅 '+s.target+'秒':state>=OLD?'过熟 · 捞起':state>RAW?'刚好 · 捞起':'还需 '+((RAW-state)*s.target).toFixed(1)+'秒';
      badge(ctx,x,y+9,text,col,11,w-12);ctx.restore();
      if(!classicKitchen&&s)gauge(ctx,x-w/2+9,y+22,w-18,8,state/1.56,{target:[RAW/1.56,OLD/1.56],alert:state>=OLD});
      if(s)s.hit={x:x-w/2,y:y-26,w,h:49};
    }
  }
  // ---------- 插画版 ----------
  function pic(ctx, im, cx, by, mw, mh, alpha = 1, rot = 0, ay = 1) {   // 等比画进 mw×mh，(cx, by) 对准图的底边中点（ay=1）或中心（ay=.5）
    const k = Math.min(mw / im.width, mh / im.height), w = im.width * k, h = im.height * k;
    ctx.save(); if (alpha < 1) ctx.globalAlpha *= alpha; ctx.translate(cx, by); if (rot) ctx.rotate(rot); ctx.drawImage(im, -w / 2, -h * ay, w, h); ctx.restore();
    return {w, h};
  }
  function label(ctx, t, x, y, sz = 11) {                 // 台面上的小字：深色描边，钢台面上也看得清
    ctx.font = `800 ${sz}px ${FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.strokeText(t, x, y); ctx.fillStyle = INK; ctx.fillText(t, x, y);
  }
  function itemPic(it) { return it.kind === 'noodle' ? ART[NDK[it.idx]] : ART[INGK[it.idx]]; }
  function drawDeskArt(ctx) {
    const D = L.desk, P = L.pot;
    if (!scene) {                                          // 独立模式：上面是后厨白瓷砖墙
      const im = ART.bg_tiles, k = Math.max(W / im.width, D.y / im.height);
      ctx.fillStyle = '#efe9dd'; ctx.fillRect(0, 0, W, H); ctx.drawImage(im, (W - im.width * k) / 2, D.y - im.height * k, im.width * k, im.height * k);
      ctx.fillStyle = 'rgba(40,28,18,.25)'; ctx.fillRect(0, 0, W, D.y);
    }
    {const im = ART.bg_kitchen, ar = D.w / D.h, sw = Math.min(im.width, im.height * ar), sh = sw / ar;   // 不锈钢灶台：按灶台比例裁
      ctx.drawImage(im, (im.width - sw) / 2, Math.max(0, (im.height - sh) * .35), sw, sh, D.x, D.y, D.w, D.h);
      const gr = ctx.createLinearGradient(0, D.y, 0, D.y + 18); gr.addColorStop(0, 'rgba(0,0,0,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(0, D.y, W, 18);}
    if(L.model){
      counter.draw(ctx,S,L);
      const sel=orderOf(S.sel);
      function pickLabel(box,it,kind,index){
        const chosen=sel&&(kind==='noodle'?sel.nd===index:sel.top.includes(index));
        const has=t=>t.kind===kind&&t.idx===index;
        const picked=chosen&&(S.bowl?.items.some(has)||S.slots.some(s=>s.oid===sel.id&&s.items.some(has)));
        badge(ctx,box.cx,box.cy+box.r*.998,(picked?'✓ ':'')+it.name,
          !chosen?'#5f432ce6':picked?'#18766a':ticketInk(sel.id),13,box.w);
      }
      L.tops.forEach((b,i)=>pickLabel(b,TOPPINGS[i],'top',i));
      L.nood.forEach((b,i)=>pickLabel(b,NOODLES[i],'noodle',i));
      for(const [key,text] of [['spoon',S.soupLow?'补汤':'浇汤'],['scallion','葱花'],['bell','出餐']]){
        const b=L[key];badge(ctx,b.x,b.y+b.r*1.011,text,key==='bell'?'#146657':'#57391f',14);
      }
      if(!S.orders.find(o=>o.id===S.sel)?.dry){
        badge(ctx,L.bowl.cx,L.bowl.cy+.574*L.bowl.w,S.bowl?'#'+S.bowl.order+' · '+(S.bowl.soup?'已浇汤':'等浇汤')+(S.bowl.scallion?' · 已加葱':''):'出餐碗','#30566d',13);
      }
      return drawTickets(ctx);
    }
    // 燃气灶 + 汤锅（锅一直冒泡、冒热气）
    {const B = L.burn, sw = P.w * .84, sh = sw * 215 / 256; ctx.drawImage(ART.stove, B.x - sw / 2, B.y - sh * .325, sw, sh);}   // 灶台图的火圈中心正对锅底中心
    const fl = .75 + Math.sin(S.potT * 23) * .12 + Math.sin(S.potT * 37) * .08;   // 锅底火苗一闪一闪
    ctx.save(); ctx.globalAlpha = .35 * fl; ctx.fillStyle = '#6fb6ff'; ctx.beginPath(); ctx.ellipse(L.burn.x, L.burn.y, P.w * .4, P.h * .16, 0, 0, TAU); ctx.fill(); ctx.restore();
    for (let i = 0; i < 9; i++) {   // 火苗一圈画在锅后面、比锅底宽一点：锅挡住中间，两边和锅底前沿露出火苗尖
      const a = Math.PI * (-.1 + 1.2 * i / 8), c = Math.cos(a), x = L.burn.x + c * P.w * .345, y = L.burn.y + Math.sin(a) * P.h * .27;
      const hh = P.h * (.06 + .05 * Math.abs(c)) * (.75 + .35 * Math.sin(S.potT * 17 + i * 2.1)), bw = P.w * .022;
      const g = ctx.createLinearGradient(0, y, 0, y - hh); g.addColorStop(0, 'rgba(90,150,255,.95)'); g.addColorStop(.6, 'rgba(140,200,255,.75)'); g.addColorStop(1, 'rgba(200,230,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - bw, y); ctx.quadraticCurveTo(x - bw * .3, y - hh * .6, x + c * bw, y - hh); ctx.quadraticCurveTo(x + bw * .3, y - hh * .6, x + bw, y); ctx.fill();
    }
    ctx.drawImage(ART.pot, P.cx - P.w / 2, P.top, P.w, P.h);
    const sk = S.soupLow ? .42 : 1, sy = P.soupY + P.soupRy * (1 - sk);   // 小意外：汤快干了 → 汤面下降、变小
    ctx.save(); ctx.beginPath(); ctx.ellipse(P.cx, sy, P.soupRx * (.55 + .45 * sk), P.soupRy * sk, 0, 0, TAU); ctx.clip();
    for (let k = 0; k < 12; k++) {                         // 汤面翻滚的泡
      const tt = (S.potT * .9 + k / 12) % 1, a = k * 2.39;
      const xx = P.cx + Math.cos(a) * P.soupRx * (.15 + .75 * ((k * .37) % 1)) * (.55 + .45 * sk), yy = sy + Math.sin(a) * P.soupRy * sk * (.2 + .7 * ((k * .53) % 1));
      const r = (1.5 + tt * 4.5) * P.w / 300;
      ctx.beginPath(); ctx.arc(xx, yy, r, 0, TAU); ctx.fillStyle = `rgba(255,190,130,${.55 * (1 - tt)})`; ctx.fill();
      ctx.strokeStyle = `rgba(255,236,200,${.6 * (1 - tt)})`; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,200,140,.28)'; ctx.lineWidth = 2;   // 油花波纹
    for (let k = 0; k < 2; k++) {ctx.beginPath(); for (let i = 0; i <= 36; i++) {const a = i / 36 * TAU, rr = .55 - k * .22;
      const xx = P.cx + Math.cos(a) * P.soupRx * rr * (.55 + .45 * sk), yy = sy + Math.sin(a) * P.soupRy * sk * rr + Math.sin(a * 3 + S.potT * (2 + k)) * 1.6; i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);} ctx.stroke();}
    ctx.restore();
    for (let k = 0; k < 6; k++) {                          // 热气（汤少了热气也少）
      const ph = (S.potT * .28 + k / 6) % 1, yy = sy - ph * P.h * .9 * sk, xx = P.cx + (k - 2.5) * P.soupRx * .28 + Math.sin(ph * 5 + k) * P.w * .05;
      ctx.beginPath(); ctx.arc(xx, yy, (8 + ph * 20) * P.w / 300, 0, TAU); ctx.fillStyle = `rgba(255,250,240,${.2 * Math.sin(ph * Math.PI) * sk})`; ctx.fill();
    }
    if (S.soupLow) {                                       // 汤快干了的黄字提示（点汤勺加高汤）
      const pulse = .55 + .45 * Math.sin(S.potT * 5);
      ctx.save(); ctx.strokeStyle = 'rgba(255,170,60,' + pulse + ')'; ctx.lineWidth = 3 * (LAY.u || 1);
      ctx.beginPath(); ctx.ellipse(P.cx, P.top + 6, P.w * .55, P.h * .08, 0, 0, TAU); ctx.stroke(); ctx.restore();
      label(ctx, '汤快干了！点汤勺加高汤', P.cx, P.top - 12, 12);
    }
    // 漏勺：S.slots 按顺序挂在锅沿三处；没用上的位置挂着空漏勺（装饰）
    for (let k = 0; k < L.slotX.length; k++) {const s = S.slots.find(slot=>slot.lane===k); if (s && !s.drag) drawSlotArt(ctx, s, k); else if (!s) drawStrainer(ctx, L.slotX[k], P.top + P.h * .13, k, [], false, .92);}   // 空漏勺挂在锅里：勺头靠着后锅沿，柄斜靠出锅外
    wisps(ctx,P.cx,P.soupY,P.w*.78,S.potT,.6);
    for(const f of S.fx) if(f.kind==='add'&&f.t<.34) {
      const k=f.t/.34, x=f.x+(L.slotX[f.lane]-f.x)*k,y=f.y+(P.top-f.y)*k-Math.sin(k*Math.PI)*62;
      pic(ctx,itemPic(f.it),x,y,45,40,1,0,.5);
      grip(ctx,x+16,y-6,41);
    }
    // 面筐（左）、配料碟（右两行）
    for (let k = 0; k < 3; k++) {const b = L.nood[k]; pic(ctx, ART[NDK[k]], b.cx, b.by, b.w, b.h); label(ctx, NOODLES[k].name, b.cx, b.by + 14);}
    for (let k = 0; k < TOPPINGS.length; k++) {const b = L.tops[k]; pic(ctx, ART[INGK[k]], b.cx, b.by, b.w, b.h); label(ctx, TOPPINGS[k].name, b.cx, b.by + 13);}
    // 碗：空碗 → 满碗渐显（捞进面 / 浇汤 / 撒葱各占一段）
    const B = L.bowl;
    ctx.save(); ctx.globalAlpha = .25; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(B.cx, B.by - 3, B.w * .42, B.w * .07, 0, 0, TAU); ctx.fill(); ctx.restore();
    const bh = pic(ctx, ART.bowl_empty, B.cx, B.by, B.w, B.w).h;
    if (S.bowlK > .02) pic(ctx, ART.bowl_full, B.cx, B.by + B.w * .02, B.w * 1.0, B.w * 1.02, Math.min(1, S.bowlK));
    if (S.bowl && S.bowl.soup) for (let k = 0; k < 3; k++) {const ph = (S.potT * .35 + k / 3) % 1;   // 碗里冒热气
      ctx.beginPath(); ctx.arc(B.cx + (k - 1) * B.w * .18 + Math.sin(ph * 6 + k) * 4, B.by - bh * .75 - ph * B.w * .5, 6 + ph * 12, 0, TAU); ctx.fillStyle = `rgba(255,250,240,${.22 * Math.sin(ph * Math.PI)})`; ctx.fill();}
    label(ctx, S.bowl ? '碗' : '空碗（等着装）', B.cx, B.by + 14);
    const dryOrd = S.bowl ? (orderOf(S.sel) || S.orders.find(x => !x.served && !x.gone)) : null;
    if (S.bowl && dryOrd && dryOrd.dry) {                  // 第三阶段：干拌面——碗里是酱色，显示「拌」的进度
      ctx.save(); ctx.globalAlpha = .8; ctx.fillStyle = '#8a3a12';
      ctx.beginPath(); ctx.ellipse(B.cx, B.by - bh * .55, B.w * .26, B.w * .08, 0, 0, TAU); ctx.fill(); ctx.restore();
      const k2 = clamp(S.bowl.mix || 0, 0, 1), bw2 = B.w * .7;
      ctx.fillStyle = 'rgba(0,0,0,.3)'; roundRect(ctx, B.cx - bw2 / 2, B.by + 22, bw2, 6, 3); ctx.fill();
      ctx.fillStyle = k2 >= .95 ? '#8ef0a8' : '#ffd166'; roundRect(ctx, B.cx - bw2 / 2 + 1, B.by + 23, Math.max(2, (bw2 - 2) * k2), 4, 2); ctx.fill();
      label(ctx, '拌 ' + Math.round(k2 * 100) + '%', B.cx, B.by + 40, 11);
    }
    // 汤勺（浇汤时飞到碗上方倾倒，一道红褐色液柱）、葱花碟、出餐铃
    const sp = L.spoon, sc = L.scallion, be = L.bell;
    if (S.pourT > 0) {
      const k = 1 - S.pourT / .9, up = Math.min(1, k / .25), down = Math.min(1, (1 - k) / .2), m = Math.min(up, down);
      const x = sp.x + (B.cx + B.w * .32 - sp.x) * m, y = sp.y + (B.by - bh * 1.25 - sp.y) * m, rot = -1.1 * m;
      if (m > .9) {ctx.save(); ctx.strokeStyle = '#a8401c'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - sp.s * .35, y + sp.s * .1); ctx.quadraticCurveTo(x - sp.s * .4, y + sp.s * .5, B.cx + B.w * .08, B.by - bh * .55); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,200,150,.5)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();}
      pic(ctx, ART.ladle, x, y, sp.s * 1.3, sp.s * 2.4, 1, rot, .5);
      grip(ctx,x+sp.s*.4,y-sp.s*.2,sp.s*.84,-.4);
    } else pic(ctx, ART.ladle, sp.x, sp.by, sp.s * .9, sp.s * 1.9);
    label(ctx, '浇汤', sp.x, sp.by + 13, 10);
    pic(ctx, ART.scallion, sc.x, sc.by, sc.s * 1.25, sc.s * 1.1); label(ctx, '葱花', sc.x, sc.by + 13, 10);
    if (S.scT > 0) {const k = 1 - S.scT / .6; ctx.fillStyle = '#4fbf5a';   // 葱花撒进碗
      for (let i = 0; i < 14; i++) {const x = B.cx - B.w * .25 + (i * 37 % 100) / 100 * B.w * .5, y = B.by - bh * 1.3 + k * bh * .75 + (i * 13 % 7) * 3; ctx.fillRect(x, y, 3, 3);}}
    const bs = 1 + (S.bellT > 0 ? Math.sin(S.bellT * 40) * .08 : 0);
    pic(ctx, ART.bell, be.x, be.by, be.s * bs, be.s * 1.05 * bs); label(ctx, '出餐', be.x, be.by + 13, 10);
    // 捞起：漏勺带着面沿弧线飞到碗里，一路滴汤
    for (const f of S.fx) if (f.kind === 'lift' && f.items) {
      const k = Math.min(1, f.t / .55), x = f.x + (B.cx - f.x) * k, y = f.y + (B.by - bh * .9 - f.y) * k - Math.sin(k * Math.PI) * 60;
      drawStrainer(ctx, x, y, 0, f.items, false, 1, -.3 * k);
      grip(ctx,x-L.sr*k,y-L.sr*1.8,L.sr*1.4,-.5);
      ctx.fillStyle = 'rgba(176,70,30,.85)';
      for (let i = 0; i < 4; i++) {const dk = ((f.t * 3 + i / 4) % 1); ctx.beginPath(); ctx.ellipse(x - L.sr * .3 + i * L.sr * .2, y + L.sr * .9 + dk * 40, 2.2, 3.4, 0, 0, TAU); ctx.globalAlpha = 1 - dk; ctx.fill(); ctx.globalAlpha = 1;}
    }
    drawTickets(ctx);
  }
  function drawTickets(ctx){
    // 订单篮（屏幕左上）：第二阶段变成「客人卡」——小票纸 + 客人头像 + 耐心环 + 特殊订单图标
    S.orders.forEach((o, k) => {
      const b = L.baskets[k]; if (!b) return; const on_ = S.sel === o.id;
      fx.drawTicket(ctx, b.x, b.y, b.w, b.h, on_);
      ctx.fillStyle=ticketInk(o.id);ctx.fillRect(b.x+8,b.y+5,26,4);
      const lim = o.limit || PATIENCE, left = Math.max(0, 1 - (S.t - o.t0) / lim);
      ctx.fillStyle = INK; ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'left';
      ctx.fillText('第 ' + o.id + ' 单', b.x + 46, b.y + 16);
      if (o.special === 'big') ctx.fillText('大单 ×' + (o.bigLeft || 1), b.x + 46, b.y + 30);
      fx.drawFace(ctx, b.x + 26, b.y + 40, 17, {id: o.cid, patience: left});
      if (o.special) fx.drawSpecIcon(ctx, b.x + b.w - 15, b.y + 16, 20, o.special);
      pic(ctx, ART.basket, b.x + b.w / 2 + 12, b.y + 74, b.w - 56, 34, .8);
      o.top.forEach((ti, i) => pic(ctx, ART[INGK[ti]], b.x + 46 + (i % 3) * 22, b.y + 50 + Math.floor(i / 3) * 20, 21, 18));
      pic(ctx, ART[NDK[o.nd]], b.x + 48, b.y + b.h - 12, 24, 20);
      ctx.fillStyle = INK; ctx.font = `700 10px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(NOODLES[o.nd].name, b.x + 63, b.y + b.h - 17);
      if (o.special === 'delivery') fx.drawDeliveryClock(ctx, b.x + b.w - 14, b.y + b.h - 16, 18, 45 - (S.t - o.t0), true);
      else { ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(b.x + 8, b.y + b.h - 6, b.w - 16, 3);
        ctx.fillStyle = left > .5 ? '#5fc46a' : left > .22 ? '#f0b02a' : '#e2533f'; ctx.fillRect(b.x + 8, b.y + b.h - 6, (b.w - 16) * left, 3); }
    });
  }
  // 一把漏勺：长柄朝外斜插出去，勺头在 (x, y)；items 是勺里的东西；dip=挂在汤里（料在汤里翻，下半截没在汤下）
  function drawStrainer(ctx, x, y, k, items, dip, alpha = 1, rot0 = 0) {
    const r = L.sr, im = ART.strainer, w = r * 2.5, h = w * im.height / im.width;
    const rots = SLOT_N === 4 ? [-.62, -.2, .2, .62] : [-.55, 0, .55], rot = rot0 + (rots[k] || 0) * (rot0 ? 0 : 1);
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(rot);
    ctx.drawImage(im, -w / 2, -h * .78, w, h);             // 勺头中心约在图下方 22% 处
    ctx.restore();
    items.forEach((it, i) => {
      const bob = dip ? Math.sin(S.potT * 5 + i * 1.7) * r * .12 : 0, ix = x - r * .27 * (Math.min(items.length,3)-1) + (i % 3) * r * .54, iy = y - r * .25 + Math.floor(i / 3) * r * .4 + bob;
      pic(ctx, itemPic(it), ix, iy, r * (items.length===1?1.4:.8), r * (items.length===1?1.1:.77), 1, dip ? Math.sin(S.potT * 3 + i) * .4 : 0, .5);
    });
    if (dip) {                                             // 汤没过下半截
      ctx.save(); ctx.beginPath(); ctx.ellipse(x, y + r * .25, r * 1.02, r * .55, 0, 0, Math.PI); ctx.fillStyle = 'rgba(150,52,22,.72)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,190,130,.6)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y + r * .25, r * 1.02, r * .2, 0, 0, TAU); ctx.stroke(); ctx.restore();
    }
  }
  function drawSlotArt(ctx, s, k) {
    const P = L.pot, r = L.sr, x = (s.cooking ? L.slotXc : L.slotX)[k], y = s.cooking ? P.soupY + r * .1 : P.top + P.h * .13;
    s.x = x; s.y = y;
    ctx.save();
    if(s.cooking) {
      const q=slotBest(s);
      ctx.filter=q>OLD?'sepia(.6) brightness(.7)':q>=RAW?'saturate(1.4) brightness(1.1)':'none';
    }
    drawStrainer(ctx, x, y, k, s.items, s.cooking);ctx.restore();
    if (s.cooking) {                                       // 环形进度：绿区在 RAW~OLD 之间，按本篮时长走
      const worst = slotWorst(s), shown = Math.min(1.35, worst), a0 = -Math.PI / 2, rr = r + 5;
      ctx.save(); ctx.lineCap = 'butt'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(90,220,120,.6)'; ctx.beginPath(); ctx.arc(x, y, rr, a0 + RAW / 1.35 * TAU, a0 + OLD / 1.35 * TAU); ctx.stroke();
      ctx.strokeStyle = worst >= OLD ? '#e2533f' : worst > RAW ? '#5fc46a' : '#f0b02a'; ctx.beginPath(); ctx.arc(x, y, rr, a0, a0 + shown / 1.35 * TAU); ctx.stroke(); ctx.restore();
      const t = worst >= OLD ? '老了！' : worst > RAW ? '刚好' : Math.round(worst * 100) + '%';
      ctx.font = `800 12px ${FONT}`; const tw = ctx.measureText(t).width + 14; roundRect(ctx, x - tw / 2, y - rr - 24, tw, 18, 9); ctx.fillStyle = 'rgba(40,24,12,.75)'; ctx.fill();
      ctx.fillStyle = worst >= OLD ? '#ffb4a0' : worst > RAW ? '#b6f5b0' : '#ffe39a'; ctx.textAlign = 'center'; ctx.fillText(t, x, y - rr - 11);
    } else {
      const t = s.items.length ? '点它挂锅' : '空漏勺'; ctx.font = `800 11px ${FONT}`; const tw = ctx.measureText(t).width + 14;
      roundRect(ctx, x - tw / 2, y - r - 30, tw, 18, 9); ctx.fillStyle = s.items.length ? 'rgba(240,165,42,.92)' : 'rgba(40,24,12,.6)'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(t, x, y - r - 17);
    }
  }
  // ===================== 交互 =====================
  function pos(e) { const r = cv.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; }
  on('pointerdown', e => {
    if (S.ended) return;
    const p = pos(e);
    // 第三阶段：干拌面——按住碗左右拖动来拌酱
    const curDry = orderOf(S.sel) || S.orders.find(x => !x.served && !x.gone);
    if ((!L.model||p.x<L.bowl.cx+L.bowl.w*.604) && curDry && curDry.dry && S.bowl && S.bowl.items.length && Math.hypot(p.x - L.bowl.cx, p.y - (L.bowl.by - L.bowl.w * .2)) < L.bowl.w * .8) { mixDrag = {last: p.x, dir: 0, rev: 0}; return; }
    // 漏勺
    const target = S.slots.find(s=>s.hit && !L.old && p.x>=s.hit.x && p.x<s.hit.x+s.hit.w && p.y>=s.hit.y && p.y<s.hit.y+s.hit.h)
      || (L.model&&S.slots.find(s=>counter.hit(L,s,p)))
      || S.slots.map(s=>({s,d:Math.hypot(p.x-s.x,p.y-s.y)})).sort((a,b)=>a.d-b.d).find(v=>v.d<=(L.sr||46)+6)?.s;
    if(target){ if(target.cooking)lift(target); else hang(target);return; }
    // 汤勺 / 葱花 / 出餐铃
    if (Math.hypot(p.x - L.spoon.x, p.y - L.spoon.y) <= L.spoon.r + 6) { if (S.soupLow) addSoup(); else pourSoup(); return; }
    if (Math.hypot(p.x - L.scallion.x, p.y - L.scallion.y) <= L.scallion.r + 6) { scallion(); return; }
    if (Math.hypot(p.x - L.bell.x, p.y - L.bell.y) <= L.bell.r + 6) { serve(); return; }
    // 订单篮：选中
    for (let k = 0; k < 3; k++) { const b = L.baskets[k]; if (b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { const o = S.orders[k]; if (o) pickOrder(o); return; } }
    // 配料碟 → 放到第一个空漏勺
    for (let k = 0; k < TOPPINGS.length; k++) {
      const b = L.tops[k]; if (!b) continue;
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y - 6 && p.y <= b.y + b.h + 6) {
        if (!S.sel) { note('先点左上角的订单篮', true); return; }
        const o = orderOf(S.sel); if (!o) return;
        if (!o.top.includes(k)) { note('这篮没点「' + TOPPINGS[k].name + '」', true); return; }
        addIngredient(o,'top',k);
        return;
      }
    }
    // 面筐
    for (let k = 0; k < NOODLES.length; k++) {
      const b = L.nood[k]; if (!b) continue;
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        if (!S.sel) { note('先点左上角的订单篮', true); return; }
        const o = orderOf(S.sel); if (!o) return;
        if (o.nd !== k) { note('这篮点的是「' + NOODLES[o.nd].name + '」', true); return; }
        addIngredient(o,'noodle',k); return;
      }
    }
  }, {passive: true});
  // 第三阶段：干拌面的「拌」——按住碗左右来回拖，方向换 4 次就拌开了
  on('pointermove', e => {
    if (!mixDrag || !S.bowl || S.ended) return;
    const p = pos(e), dx = p.x - mixDrag.last;
    if (Math.abs(dx) < 4) return;
    const d = dx > 0 ? 1 : -1;
    if (mixDrag.dir && d !== mixDrag.dir) mixDrag.rev++;
    mixDrag.dir = d; mixDrag.last = p.x;
    S.bowl.mix = clamp((S.bowl.mix || 0) + Math.abs(dx) / 300, 0, 1);
    if (mixDrag.rev >= 4 && S.bowl.mix >= .95 && !S.bowl.mixed) { S.bowl.mixed = true; fx.perfect(L.bowl.cx, L.bowl.by - L.bowl.w * .4, '拌好了'); note('拌开了，酱香出来了'); }
  }, {passive: true});
  on('pointerup', () => { mixDrag = null; });
  on('pointercancel', () => { mixDrag = null; });
  // 引导：第一碗捞起后算看过（写 localStorage，以后不再出）
  const tutCheck = () => {};
  // Esc
  on('keydown', e => {
    if (e.code === 'Escape' || e.code === 'Esc') { e.preventDefault(); e.stopImmediatePropagation(); if (!S.ended) finish(true); else close(); }
  }, true);
  // ===================== 时钟 =====================
  function loop(now) {
    if (closed) return;
    const t = now / 1000, dt = Math.min(.05, t - last); last = t;
    if (!S.ended) tick(dt); else { for (const f of S.fx) f.t += dt; S.fx = S.fx.filter(f => f.t < .8); S.shakePulse = Math.max(0, S.shakePulse - dt * 2); }
    tutCheck();
    draw();
    raf = requestAnimationFrame(loop);
  }
  // 开场：给第一个订单 + 引导
  S.nextAt = .8;
  if(opts.training){S.orders=[{id:1,top:[2],nd:0,t0:0,limit:1e9,cid:'student',need:2}];S.oid=1;S.nextAt=1e9;}
  if (!opts.training && !tutDone) S.tutOn = true;
  S.favorite = (opts.training ? 'student' : fx.regular()); S.accidentAt = opts.training?1e9:rnd(52, 90); fx.planSpecials();   // 老顾客 / 小意外 / 特殊订单
  raf = requestAnimationFrame(loop);
  // ===================== 关闭 =====================
  function close() {
    if (closed) return;
    closed = true;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    for (const id of timers) clearTimeout(id); timers.length = 0;
    ac.abort();
    try { root.remove(); styleEl.remove(); } catch (e) {}
    counter?.dispose();counter=null;
    fx.destroy(); delete window.xmCook?.[uid];
  }
  window.xmCook = window.xmCook || {};
  window.xmCook[uid] = {close, S, L};
  return {close,lesson:opts.training?kitchenAdapter('cook',S,key=>({ticket:L.baskets[0],noodle:L.nood[0],top:L.tops[2],slot:S.slots[0]?{x:S.slots[0].x-30,y:S.slots[0].y-30,w:60,h:60}:null,soup:{x:L.spoon.x-20,y:L.spoon.y-20,w:40,h:40},scallion:{x:L.scallion.x-20,y:L.scallion.y-20,w:40,h:40},serve:{x:L.bell.x-20,y:L.bell.y-20,w:40,h:40}})[key]):null};
}

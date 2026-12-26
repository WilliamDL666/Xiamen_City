import {gauge,ribbon,classicKitchen} from './service_gauge.js?v=1012';
import {grip,wisps} from './kitchen_touch.js';
// v2/tea.js
// 帝景苑顶楼茶桌的「功夫茶」小游戏：独立 Canvas 2D 实现，只用浏览器自带能力，不 import 项目里任何文件。
// 用法：const game = openTea({onEnd, toast, tea, scene})；game.close() 静默关闭；游戏里按 Esc 会回调 quit（score = 已经做完的几步的分，steps = 做完几步）。
// scene: true（玩法设计 12-03，C 模式）：不盖黑遮罩，操作台缩小贴屏幕下方，上面看真实的 3D 茶桌。
// 五步：温壶烫杯 → 纳茶 → 高冲 → 关公巡城 → 韩信点兵，每步 0~20 分，总分 0~100。
// 评级：0~59 茶艺新手，60~84 有模有样，85~100 功夫茶师傅。
// 清理：遮罩、<style>、AbortController 监听、requestAnimationFrame 全在关闭时清掉，不留定时器。
// 界面文字全部是简体中文。
// 外包任务书 31：画面手感（音效、完美星光、飞金币、连击）走公用的 v2/kitchen_fx.js。
import {miniResult, miniBill} from './mini_results.js?v=1012';
import {makeKitchenFx} from './kitchen_fx.js';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const FONT = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
// ---- 插画（UI设计 12-04，外包任务书 18）：assets/ui/minigame/tea/*.webp，模块加载就开始下载；
//      没下完 / 下载失败时 ART 里没有这一项，各个 draw 函数照旧用代码画（剖面图），不会白屏 ----
const ART = {};
for (const k of ['bg_tray', 'teapot', 'teapot_open', 'teapot_lid', 'kettle', 'cup_empty', 'cup_full', 'caddy', 'leaves', 'clip', 'towel']) {
  try {const im = new Image(); im.onload = () => {ART[k] = im;}; im.src = new URL(`../assets/ui/minigame/tea/${k}.webp`, import.meta.url).href;} catch (e) {}
}
const POT_W = 210, KET_W = 150, CUP_W = 100;                    // 插画画多宽（场景坐标）
// 按宽画一张图：(x, y) 是图里 (ax, ay) 那个比例点要对准的位置
function img(c, im, x, y, w, ax = .5, ay = .5, rot = 0, alpha = 1) {
  const h = w * im.height / im.width; c.save(); c.globalAlpha *= alpha; c.translate(x, y); if (rot) c.rotate(rot); c.drawImage(im, -ax * w, -ay * h, w, h); c.restore();
}
// ---- 场景坐标（画布内部逻辑尺寸 900×520，所有绘制和判定都按这个坐标系算） ----
const SCENE = {w: 900, h: 520};
const TRAY = {x: 64, y: 58, w: 772, h: 400};
const POT = {x: 300, y: 250, rx: 76, ry: 25, dep: 94};          // 紫砂壶（默认位置）
const CUPS = [{x: 452, y: 360}, {x: 568, y: 360}, {x: 684, y: 360}];
const CUP = {rx: 42, ry: 13, dep: 50};
const KET = {x: 168, y: 104};                                   // 烧水壶的休息位置：茶盘后半边的平木面上（UI设计 12-04：原来落在排水格栅上，看着像飘着）
const CADDY = {x: 176, y: 380};                                 // 茶叶罐
const GRATE = {x: 396, y: 314, w: 412, h: 112};                 // 排水格栅
const ROW_Y = 188;                                              // 巡城时壶悬在杯子上方的高度
const RATE = {water1: .30, water3: .26, cups: .34};             // 各步骤每秒上涨的比例
const STEPS = [
  {name: '温壶烫杯', hint: '按住左键往壶里倒热水，水位到「刚好满」那一档就松开'},
  {name: '纳茶', hint: '点击左下角茶叶罐，把茶叶放到壶里「七分满」（停手一会儿就封壶）'},
  {name: '高冲', hint: '按住左键冲水，鼠标往上抬——冲得越高越好，水到壶口就松开'},
  {name: '关公巡城', hint: '按住左键，鼠标左右移动让壶巡过三只杯，三杯都到「八分满」再松开'},
  {name: '韩信点兵', hint: '点击杯子滴一滴，三只杯各滴一样多次数（共 9 滴）'},
];
const GRADES = ['茶艺新手', '有模有样', '功夫茶师傅'];
const gradeOf = s => (s >= 85 ? GRADES[2] : s >= 60 ? GRADES[1] : GRADES[0]);
// 第三阶段：三种茶叶（干茶图 / 茶汤颜色 / 最佳水温 / 出汤时间 / 每秒涨水速度都略有不同）
const TEA_KINDS = {
  tgy: {name: '安溪铁观音', leaves: 'leaves', cup: '', color: '#b8621f', light: '#f6cf6e', temp: '96°C', brew: '12 秒', warm: .86, leaf: .70, cup: .80, rate: 1},
  dhp: {name: '武夷大红袍', leaves: 'leaves_dhp', cup: 'cup_dhp', color: '#9a3f12', light: '#e8a44c', temp: '100°C', brew: '15 秒', warm: .88, leaf: .72, cup: .82, rate: 1.12},
  white: {name: '福鼎白茶', leaves: 'leaves_white', cup: 'cup_white', color: '#b98a2e', light: '#f2d489', temp: '85°C', brew: '20 秒', warm: .82, leaf: .66, cup: .78, rate: .9},
};
// 当前这壶茶的目标值（SCORE 是纯函数，靠这个模块级的 TUNE 换茶叶时改目标）
let TUNE = {warm: .86, leaf: .70, cup: .80, rate: 1};
// ---- 判分（纯函数，0~20 分；输入都是 0~1 的比例） ----
// 通用：目标值附近给满分，偏了按比例扣，用在「刚好一档」的判定上
function scoreNear(v, target, below, above) {
  return clamp(Math.round(20 - Math.abs(v - target) * (v < target ? below : above)), 0, 20);
}
const SCORE = {
  warm: w => (w >= 1 ? Math.max(0, Math.round(6 - (w - 1) * 80)) : scoreNear(w, TUNE.warm, 30, 45)),
  leaf: v => (v >= 1 ? 2 : scoreNear(v, TUNE.leaf, 27, 40)),
  high: (w, h) => {                                             // 8 分看水位 + 12 分看冲高
    let wp;
    if (w >= 1) wp = Math.max(0, 3 - (w - 1) * 30); else if (w >= .86) wp = 8 - Math.abs(w - .96) / .10 * 1.2;
    else wp = Math.max(0, 8 * (w - .55) / .31);
    return clamp(Math.round(wp + 12 * clamp(h, 0, 1)), 0, 20);
  },
  patrol: (fs, spill) => {                                      // 三杯越接近八分满、越平均越好；倒到杯外扣分
    const tgt = TUNE.cup, dev = fs.reduce((a, f) => a + Math.abs(f - tgt), 0) / 3, spread = Math.max(...fs) - Math.min(...fs);
    return clamp(Math.round(20 - dev * 28 - spread * 14 - Math.min(8, spill * 3.5)), 0, 20);
  },
  drops: cs => clamp(Math.round(20 - cs.reduce((a, c) => a + Math.abs(c - 3), 0) / 2 * 5), 0, 20), // 三杯各 3 滴最匀
};
// ===================== 界面 =====================
let SEQ = 0;                                                    // 每次打开用独立 id / 样式名，多实例互不干扰
import {offerPractice, canvasBox} from './tutorial_lessons.js?v=1012';
export function openTea(opts = {}) {
  const lesson = opts.lesson;
  if (!('_native' in opts) && !/[?&]oldlesson\b/.test(location.search))
    return offerPractice('tea','功夫茶', practice => openTea({...opts, _native:true, lesson:practice,
      ...(practice && {onEnd:practice.quit, toast:null})}), () => opts.onEnd?.({training:true,quit:true,score:0}));
  const onEnd = typeof opts.onEnd === 'function' ? opts.onEnd : null;
  const toast = typeof opts.toast === 'function' ? opts.toast : null;
  // 第三阶段：opts.tea 可以是 'tgy' / 'dhp' / 'white'（也可以是老的显示名，照旧显示）
  const rawTea = opts.tea == null ? '' : String(opts.tea).trim();
  const KIND = TEA_KINDS[rawTea] || TEA_KINDS.tgy;
  const teaName = TEA_KINDS[rawTea] ? KIND.name : (rawTea || KIND.name);
  TUNE = {warm: KIND.warm, leaf: KIND.leaf, cup: KIND.cup, rate: KIND.rate};   // 换茶叶：最佳水位 / 八分满 / 涨水速度都变
  const guest = opts.guest && typeof opts.guest === 'object' ? {name: String(opts.guest.name || '熟人'), face: typeof opts.guest.face === 'string' ? opts.guest.face : ''} : null;
  const GUEST_LINES = Array.isArray(opts.lines) ? opts.lines : null;
  const petN = clamp(Math.round(Number(opts.pet) || 0), 0, 3);   // 0 没有茶宠；1~3 是养的程度
  const uid = 'tea' + (++SEQ), ac = new AbortController(), signal = ac.signal;
  const stepsHtml = STEPS.map((s, i) => `<div class="st"><b>${i + 1}</b><span>${s.name}</span><i>—</i></div>`).join('');
  // ---- 样式（跟着遮罩一起插、一起删） ----
  const styleEl = document.createElement('style');
  // 玩法设计 12-03：opts.scene = true 是 C 模式（固定镜头看真实的茶桌）：不盖黑遮罩，操作台贴屏幕下方，上面留空看 3D
  const SC = !!opts.scene;
  styleEl.textContent = `
#${uid}{position:fixed;inset:0;z-index:80;display:flex;flex-direction:column;align-items:center;justify-content:${SC ? 'flex-end' : 'center'};gap:8px;overflow:hidden;${SC ? 'padding-bottom:12px;background:transparent;pointer-events:none' : 'background:radial-gradient(120% 90% at 50% 0%,rgba(62,38,22,.92),rgba(9,5,3,.95))'};color:#f7efdf;user-select:none;touch-action:none;font-family:${FONT};animation:${uid}fin .24s ease-out}
${SC ? `#${uid} .head{display:none} #${uid} .main{pointer-events:auto;transform:scale(.78);transform-origin:50% 100%} #${uid} .end{pointer-events:auto}` : ''}
@keyframes ${uid}fin{from{opacity:0}to{opacity:1}}
#${uid} *{box-sizing:border-box} #${uid} .head{text-align:center}
#${uid} .title{font-size:clamp(20px,3.4vh,30px);font-weight:900;letter-spacing:.16em;color:#ffe9bd;text-shadow:0 2px 0 rgba(0,0,0,.45),0 0 30px rgba(255,190,100,.28)} #${uid} .title em{font-style:normal;color:#ffc65c;margin:0 2px}
#${uid} .sub{margin-top:3px;font-size:11px;letter-spacing:.24em;color:rgba(247,239,223,.5)} #${uid} .main{display:flex;align-items:center;gap:clamp(10px,2vw,26px)}
#${uid} .stage{position:relative;display:flex;flex-direction:column;gap:7px} #${uid} .hint{min-height:34px;display:flex;align-items:center;justify-content:center;gap:7px;padding:0 12px;border-radius:10px;text-align:center;background:rgba(255,232,190,.07);border:1px solid rgba(255,207,106,.16);font-size:13px;letter-spacing:.03em;color:#ffe1a8}
#${uid} .hint b{flex:0 0 auto;color:#ffc65c;font-size:12px;letter-spacing:.06em}
#${uid} canvas{display:block;border-radius:16px;touch-action:none;box-shadow:0 26px 60px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.06);cursor:default}
#${uid} .msg{position:absolute;left:50%;top:36%;transform:translate(-50%,-50%);text-align:center;pointer-events:none;opacity:0;transition:opacity .16s} #${uid} .msg.on{opacity:1}
#${uid} .msg b{display:block;font-size:clamp(20px,3.2vh,30px);font-weight:900;letter-spacing:.12em;color:#ffe9bd;text-shadow:0 3px 14px rgba(0,0,0,.8)} #${uid} .msg.bad b{color:#ffb3a1}
#${uid} .msg span{display:block;margin-top:5px;font-size:12px;letter-spacing:.05em;color:rgba(255,240,214,.75);text-shadow:0 2px 8px rgba(0,0,0,.85)}
#${uid} .side{width:clamp(148px,16vw,202px);padding:11px;border-radius:16px;background:rgba(24,14,8,.62);border:1px solid rgba(255,226,170,.16);backdrop-filter:blur(8px);box-shadow:0 20px 50px rgba(0,0,0,.45)} #${uid} .steps{display:flex;flex-direction:column;gap:5px}
#${uid} .st{display:flex;align-items:center;gap:7px;padding:6px 7px;border-radius:9px;font-size:12px;color:rgba(247,239,223,.58);border:1px solid transparent;transition:background .2s,border-color .2s,color .2s}
#${uid} .st b{flex:0 0 auto;width:18px;height:18px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:800;background:rgba(255,255,255,.08);color:rgba(255,255,255,.6)}
#${uid} .st.done b{background:rgba(255,198,92,.2);color:#ffc65c} #${uid} .st.on{background:rgba(255,198,92,.14);border-color:rgba(255,198,92,.45);color:#ffe1a8}
#${uid} .st.on b{background:#ffc65c;color:#4a2a08} #${uid} .st i{margin-left:auto;font-style:normal;font-size:12px;color:rgba(255,225,168,.5);font-variant-numeric:tabular-nums}
#${uid} .st.on i{color:#ffc65c} #${uid} .total{margin-top:9px;padding-top:8px;border-top:1px dashed rgba(255,226,170,.2);text-align:center;font-size:11px;letter-spacing:.14em;color:rgba(247,239,223,.6)}
#${uid} .total b{font-size:23px;letter-spacing:0;color:#ffe1a8;font-variant-numeric:tabular-nums;margin:0 2px} #${uid} .foot{font-size:11px;letter-spacing:.14em;color:rgba(247,239,223,.3)}
#${uid} .end{position:absolute;inset:0;z-index:3;display:flex;align-items:center;justify-content:center;background:rgba(6,4,2,.62);backdrop-filter:blur(3px)} #${uid} .end[hidden]{display:none}
#${uid} .card{width:min(396px,90vw);padding:20px 22px 18px;border-radius:18px;text-align:center;color:#5a3a1d;background:linear-gradient(180deg,#fff8e8,#ffe9c4);border:1px solid #fff;box-shadow:0 30px 70px rgba(0,0,0,.55)}
#${uid} .cap{font-size:11px;letter-spacing:.3em;color:rgba(90,58,29,.55)} #${uid} .grade{margin-top:2px;font-size:clamp(24px,4vh,32px);font-weight:900;letter-spacing:.14em;color:#7a4a1e}
#${uid} .score{display:flex;align-items:baseline;justify-content:center;gap:4px;margin-top:2px} #${uid} .score b{font-size:clamp(32px,5.2vh,44px);font-weight:900;font-variant-numeric:tabular-nums;color:#a86b12}
#${uid} .score i{font-style:normal;font-size:14px;color:#b3905c}
#${uid} .list{margin-top:10px;padding-top:8px;border-top:1px dashed rgba(122,74,30,.3);font-size:12px;line-height:1.8;color:rgba(90,58,29,.65)}
#${uid} .list div{display:flex;justify-content:space-between;padding:0 8px} #${uid} .list b{color:#7a4a1e;font-variant-numeric:tabular-nums}
#${uid} .btns{display:flex;gap:10px;margin-top:14px} #${uid} .btns button{flex:1;border:0;border-radius:11px;padding:11px 6px;font:inherit;font-size:15px;font-weight:800;letter-spacing:.1em;cursor:pointer}
#${uid} .again{background:linear-gradient(180deg,#ffd95e,#f0a52a);color:#5a3208;box-shadow:0 5px 0 #c47c0d} #${uid} .leave{background:#efe0c4;color:#7a5a34;box-shadow:0 5px 0 #cdb18b}
#${uid} .btns button:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.25)}
@media (max-height:640px){#${uid} .sub,#${uid} .foot{display:none}} @media (max-width:700px){#${uid} .side{width:132px;padding:8px}#${uid} .st{font-size:11px}}
`;
  document.head.appendChild(styleEl);
  // ---- 遮罩、标题、右侧步骤进度、结束卡片 ----
  const root = document.createElement('div');
  root.id = uid;
  root.innerHTML = `
<div class="head"><div class="title">功夫茶<em>·</em>帝景苑</div><div class="sub">${teaName} · 最佳水温 ${KIND.temp} · 出汤 ${KIND.brew} · 闽南功夫茶五步</div></div>
<div class="main"><div class="stage">
  <div class="hint"><b>第 1 步</b><span>${STEPS[0].hint}</span></div><canvas></canvas><div class="msg"><b></b><span></span></div>
  <div class="end" hidden><div class="card">
    <div class="cap">一壶泡完 · ${teaName}</div><div class="grade">茶艺新手</div><div class="score"><b>0</b><i>/ 100</i></div>
    <div class="list"></div>
    <div class="btns"><button class="again" type="button">再泡一壶</button><button class="leave" type="button">离开</button></div>
  </div></div>
</div><aside class="side"><div class="steps">${stepsHtml}</div><div class="total">总分 <b>0</b> / 100</div></aside></div>
<div class="foot">按 Esc 中途离开</div>`;
  document.body.appendChild(root);
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* 进小游戏前放开鼠标锁定 */ }
  const q = s => root.querySelector(s), cv = q('canvas'), ctx = cv.getContext('2d');
  const kfx = makeKitchenFx(cv, {panel: 'tea', comboNote: '加成 ×{m}'});   // 公用厨房手感包（音效 / 完美 / 飞金币 / 连击）
  // 功夫茶按 900×520 的场景坐标画：告诉手感包「1 场景单位 = 多少屏幕像素」，字号、粒子才不会被放大
  const syncFxUnit = () => kfx.unit(1 / Math.max(.2, L.sc || 1));
  kfx.setHud({x: 806, y: 24, w: 60, h: 46});                 // 连击标记画在右上、茶盘上方（这里没有记分牌）
  const u = {hintStep: q('.hint b'), hintText: q('.hint span'), msg: q('.msg'), msgT: q('.msg b'), msgS: q('.msg span'),
    end: q('.end'), grade: q('.grade'), scoreBig: q('.score b'), list: q('.list'), total: q('.total b'),
    steps: Array.from(root.querySelectorAll('.st'))};
  // ---- 画布布局：按窗口缩放，绘制坐标统一用 900×520 ----
  const L = {dpr: 1, sc: 1, cw: 0, ch: 0};
  function fit() {
    const vw = window.innerWidth || 800, vh = window.innerHeight || 600;
    const availH = Math.max(240, vh - (q('.head').offsetHeight || 70) - 150);
    const availW = Math.max(320, vw - (q('.side').offsetWidth || 176) - 70), ASPECT = SCENE.w / SCENE.h;
    const cw = Math.round(clamp(Math.min(availW, availH * ASPECT), 360, 980));
    L.cw = cw; L.ch = Math.round(cw / ASPECT); L.sc = cw / SCENE.w;
    syncFxUnit();
    L.dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    cv.style.width = cw + 'px'; cv.style.height = L.ch + 'px';
    cv.width = Math.round(cw * L.dpr); cv.height = Math.round(L.ch * L.dpr);
  }
  // ---- 游戏状态 ----
  const fx = [];                                                // 茶叶、水滴、水花等粒子
  const ptr = {x: 470, y: 300, id: null};
  // 第三阶段：熟人客人（opts.guest）与茶宠（opts.pet）
  const guestPos = {x: 858, y: 212};
  const petPos = {x: 112, y: 440};
  let petFlash = 0, guestBounce = 0, guestMsg = '', guestMsgT = 0, guestImg = null, guestComment = '';
  if (guest && guest.face) { try { const im = new Image(); im.onload = () => { guestImg = im; }; im.onerror = () => {}; im.src = guest.face; } catch (e) {} }
  const GUEST_DEFAULT = ['水开了，先烫杯。', '茶香不错。', '冲得有力！', '三杯一样满，好功夫。', '点点滴滴，讲究。'];
  const fresh = () => ({step: 0, phase: 'play', scores: [0, 0, 0, 0, 0], pauseT: 0, hold: false, lift: .5, water: 0,
    leaves: 0, fills: [0, 0, 0], drops: [0, 0, 0], left: 9, clicked: false, idleT: 0, spill: 0, spillT: 0,
    hSum: 0, hT: 0, settleT: 0, msg: null});
  let S = fresh(), raf = 0, closed = false, resultSent = false, last = performance.now(), tNow = 0;
  let lidK = 1, tiltK = 0, dripT = 0;                                       // 插画动画：壶盖拿起（1）/ 盖上（0）、巡城时壶往前倾
  // ---- 顶部提示 / 右侧进度 / 结束卡片 ----
  function syncHint() {
    const i = Math.min(S.step, STEPS.length - 1);
    u.hintStep.textContent = S.phase === 'over' ? '完成' : `第 ${i + 1} 步`;
    u.hintText.textContent = STEPS[i].hint + (S.step === 4 && S.phase === 'play' ? `（还剩 ${S.left} 滴）` : '');
  }
  function syncHud() {
    const done = S.phase === 'over' ? 5 : S.step + (S.phase === 'pause' ? 1 : 0);
    u.steps.forEach((el, i) => {
      el.classList.toggle('done', i < done);
      el.classList.toggle('on', i === S.step && S.phase !== 'over');
      el.querySelector('i').textContent = i < done ? String(S.scores[i]) : '—';
    });
    u.total.textContent = S.scores.reduce((a, b) => a + b, 0);
  }
  function syncMsg() {
    const m = S.msg;
    u.msg.classList.toggle('on', !!m); u.msg.classList.toggle('bad', !!(m && m.bad));
    if (m) { u.msgT.textContent = m.title; u.msgS.textContent = m.sub || ''; }
  }
  function showMsg(title, sub, bad, life) { S.msg = {title, sub, bad: !!bad, t: 0, life}; syncMsg(); }
  function setCursor() {
    cv.style.cursor = closed || S.phase !== 'play' ? 'default' : S.hold ? 'grabbing' : (S.step === 1 || S.step === 4) ? 'pointer' : 'grab';
  }
  // ---- 流程：开始某一步 / 一步结束 / 一壶泡完 ----
  function enterStep(i) {
    S.step = i; S.phase = 'play'; S.hold = false; S.spill = 0; S.spillT = 0; S.idleT = 0; S.clicked = false;
    S.settleT = 0; S.hSum = 0; S.hT = 0; S.msg = null; syncMsg();
    if (i === 0) S.water = 0; else if (i === 1) { S.leaves = 0; S.water = 0; } else if (i === 2) S.water = 0;
    else if (i === 3) S.fills = [0, 0, 0]; else { S.drops = [0, 0, 0]; S.left = 9; }
    syncHint(); syncHud(); setCursor();
  }
  function startRound() { fx.length = 0; S = fresh(); resultSent = false; u.end.hidden = true; syncMsg(); kfx.reset(); enterStep(0); }
  function endStep(score, title, sub, bad) {
    if (lesson) {
      if (bad || score < 12) {enterStep(S.step); lesson.retry(title + '，' + sub); return;}
      S.phase = 'pause'; S.pauseT = .55; S.hold = false; return;
    }
    S.scores[S.step] = clamp(Math.round(score), 0, 20); S.phase = 'pause'; S.pauseT = 1.25; S.hold = false;
    const sc = S.scores[S.step], p = potPos();                 // 每一步的手感反馈：高分「完美」+ 飞金币，失手「沉一下」
    if (sc >= 17) kfx.perfect(p.x, p.y - 14, '这一步漂亮！');
    else if (bad) kfx.sfx('meh', .8);
    else kfx.sfx('happy', .75);
    kfx.combo.hit(sc >= 15);
    if (sc >= 15) kfx.coins(p.x, p.y, SCENE.w - 96, 52, Math.max(1, Math.min(5, Math.round(sc / 5))));
    if (guest) {                                                 // 熟人客人：每一步点一下头、说一句
      const gl = GUEST_LINES ? GUEST_LINES[S.step] : null;
      guestMsg = gl ? String(gl) : GUEST_DEFAULT[S.step];
      guestBounce = 1; guestMsgT = 2.6;
    }
    showMsg(title, sub, bad, 1.25); syncHud(); setCursor();
  }
  function finishBrew() {
    if (lesson) {S.phase = 'over'; syncHint(); lesson.pass(); return;}
    const total = S.scores.reduce((a, b) => a + b, 0);
    S.phase = 'over'; S.msg = null; syncMsg();
    u.grade.textContent = gradeOf(total); u.scoreBig.textContent = total;
    // 第三阶段：熟人客人最后评价这一壶
    guestComment = guest ? (total >= 85 ? '好茶！有功夫。' : total >= 60 ? '不错，下次再来泡。' : '茶还生，再练练。') : '';
    u.list.innerHTML = STEPS.map((s, i) => `<div><span>${i + 1} · ${s.name}</span><b>${S.scores[i]} 分</b></div>`).join('') +
      (guest ? `<div><span>${guest.name}</span><b>${guestComment}</b></div>` : '') + `<div>${miniBill(miniResult('tea', total))}</div><div>体力+6～20，每天3次</div>`;
    u.end.hidden = false; syncHint(); syncHud(); setCursor();
    if (guest) { guestMsg = guestComment; guestBounce = 1; guestMsgT = 4; }
    kfx.sfx('bell', .9);
    if (toast) { try { toast('一壶好茶！', `功夫茶 · ${teaName} · ${total} 分 · ${gradeOf(total)}`); } catch (e) {} }
    resultSent = true; // 结算完成后再离开，不重复回调成中途退出。
    if (onEnd) { try { onEnd({score: total, grade: gradeOf(total), quit: false, tea: KIND.name, temp: KIND.temp, guest: guest ? guest.name : '', guestComment: guestComment}); } catch (e) {} }
  }
  // ---- 五步各自的交互 ----
  function liftAt(y) { return clamp((430 - y) / 230, 0, 1); }   // 鼠标越高，冲高值越大
  function potPourX() { return clamp(ptr.x, 416, 720); }        // 巡城时水线落点的左右范围
  function potRowX() { return potPourX() + 100; }               // 壶身体在落点右边一点
  function clickCaddy(p) {
    if (Math.abs(p.x - CADDY.x) > 60 || Math.abs(p.y - CADDY.y) > 56) {
      showMsg('点茶叶罐', '点左下角的茶叶罐，往壶里放茶叶', true, .9); return;
    }
    S.leaves = Math.min(1.06, S.leaves + .10); S.idleT = 0; S.clicked = true; spawnLeaves(); kfx.sfx('shake', .5);
    if (S.leaves >= 1) { endStep(SCORE.leaf(S.leaves), '茶叶放多了', '七分满就够了，太满了茶会苦', true); return; }
    syncHint();
  }
  function finishLeaves() {
    const v = S.leaves, sc = SCORE.leaf(v);
    if (v > .78) endStep(sc, '茶叶放多了', '七分满就够了，太满了茶会苦', true);
    else if (v < .62) endStep(sc, '茶叶放少了', '再多放一点，到「七分满」', true);
    else endStep(sc, '茶香出来了', '七分满，正合适', false);
  }
  function releaseWarm() {
    const w = S.water, sc = SCORE.warm(w);
    if (w >= 1) endStep(sc, '水溢出来了', '壶满则溢 · 下次早点收手', true);
    else if (w < .55) endStep(sc, '水太少了', '温壶要倒到「刚好满」那一档', true);
    else if (sc >= 17) endStep(sc, '温壶刚好', '壶热了，茶才出味', false);
    else endStep(sc, '还差一点', '水位不是太高就是太低', true);
  }
  function releaseHigh() {
    const w = S.water, h = S.hT > .15 ? S.hSum / S.hT : 0, sc = SCORE.high(w, h);
    if (w >= 1) endStep(sc, '水溢出来了', '冲到壶口就该松手', true);
    else if (w < .8) endStep(sc, '还没冲到壶口', '水太少，茶香出不来', true);
    else if (h < .5) endStep(sc, '冲得矮了点', '鼠标再往上抬，水线拉高', true);
    else endStep(sc, '高冲有力！', '水线拉得漂亮', false);
  }
  function releasePatrol() {
    const fs = S.fills, sc = SCORE.patrol(fs, S.spill), spread = Math.max(...fs) - Math.min(...fs);
    if (fs.every(f => f < .05)) endStep(sc, '还没倒呢', '按住左键，让壶在三只杯子上方巡城', true);
    else if (S.spill > 1.2) endStep(sc, '倒到杯外了', '水线要落在杯里', true);
    else if (spread > .12) endStep(sc, '三杯不太平均', '关公巡城，一杯一杯轮着来', true);
    else if (sc >= 17) endStep(sc, '三杯一样满！', '关公巡城，讲究的就是平均', false);
    else endStep(sc, '还差一点八分满', '三杯都倒到八分满再松手', true);
  }
  function drip(p) {
    if (S.left <= 0) return;
    S.left--; dripT = .3;                                      // 插画版：壶跟着往前点一下
    kfx.sfx('plop', .6);
    let hit = -1;
    for (let i = 0; i < 3; i++) if (Math.abs(p.x - CUPS[i].x) <= CUP.rx + 7) hit = i;
    if (hit >= 0) S.drops[hit]++; else showMsg('滴到茶盘上了', '要把每一滴滴进杯子里', true, .85);
    spawnDrop(hit); syncHint();
    if (S.left === 0) S.settleT = 0;
  }
  function finishDrops() {
    const cs = S.drops, sc = SCORE.drops(cs), span = Math.max(...cs) - Math.min(...cs);
    if (span === 0) endStep(sc, '三杯一样浓！', '韩信点兵，点点滴滴，半点不差', false);
    else if (span === 1) endStep(sc, '差不多了', '每杯再匀一点就完美', true);
    else endStep(sc, '浓淡不一', '韩信点兵要把最后几滴也分匀', true);
  }
  // ---- 粒子（茶叶、滴水、水花） ----
  function spawnLeaves() {
    for (let i = 0; i < 5; i++) fx.push({kind: 'leaf', t: 0, life: .42 + Math.random() * .18, r: 3 + Math.random() * 2,
      x0: CADDY.x + (Math.random() - .5) * 34, y0: CADDY.y - 16, x1: POT.x + (Math.random() - .5) * 96, y1: POT.y - 10 + Math.random() * 24, a: Math.random() * 6});
  }
  function spawnDrop(cup) {
    fx.push({kind: 'drop', t: 0, life: .34, x0: potRowX() - 100, y0: ROW_Y + 54,
      x1: cup >= 0 ? CUPS[cup].x : clamp(ptr.x, 120, 780), y1: cup >= 0 ? CUPS[cup].y - 22 : 424});
  }
  // ---- 每帧更新 ----
  function update(dt) {
    tNow += dt;
    kfx.update(dt);
    // 倒水 / 巡城时的水声：按住才响，松开就淡出
    kfx.sfx('pour', S.phase === 'play' && S.hold && (S.step === 0 || S.step === 2 || S.step === 3) ? (S.step === 3 ? .75 : S.step === 2 ? 1 : .8) : 0);
    dripT = Math.max(0, dripT - dt);
    petFlash = Math.max(0, petFlash - dt * 1.6);
    guestBounce = Math.max(0, guestBounce - dt * 2.3);
    if (guestMsgT > 0) guestMsgT = Math.max(0, guestMsgT - dt);
    kettleStep(dt);
    lidK += ((S.step <= 2 && S.phase !== 'over' ? 1 : 0) - lidK) * Math.min(1, dt * 5);   // 前三步壶盖拿下来放一边，之后盖回去
    tiltK += ((S.step === 3 && S.hold) || (S.step === 4 && dripT > 0) ? 1 : 0) * Math.min(1, dt * 8) - tiltK * Math.min(1, dt * 8);
    if (S.msg && (S.msg.t += dt) >= S.msg.life) { S.msg = null; syncMsg(); }
    for (let i = fx.length - 1; i >= 0; i--) {
      const p = fx[i]; p.t += dt;
      if (p.t >= p.life) { if (p.kind === 'drop') fx.push({kind: 'ripple', t: 0, life: .5, x: p.x1, y: p.y1}); fx.splice(i, 1); }
    }
    if (S.phase === 'pause') {
      if ((S.pauseT -= dt) <= 0) { if (S.step >= STEPS.length - 1) finishBrew(); else enterStep(S.step + 1); }
      return;
    }
    if (S.phase !== 'play') return;
    if (petN && S.hold && (S.step === 0 || S.step === 2)) petFlash = Math.max(petFlash, .6 + .4 * Math.sin(tNow * 8));   // 淋茶时茶宠反光
    if (S.step === 0 && S.hold) {
      S.water = Math.min(1.06, S.water + RATE.water1 * TUNE.rate * dt);
      if (S.water >= 1 && (S.spillT += dt) > .3) endStep(SCORE.warm(S.water), '水溢出来了', '壶满则溢 · 下次早点收手', true);
    } else if (S.step === 1) {
      if (S.clicked && (S.idleT += dt) > 1.5 && S.leaves >= .45) finishLeaves();
    } else if (S.step === 2 && S.hold) {
      S.water = Math.min(1.06, S.water + RATE.water3 * TUNE.rate * dt); S.hSum += S.lift * dt; S.hT += dt;
      if (S.water >= 1 && (S.spillT += dt) > .3) endStep(SCORE.high(S.water, S.hSum / Math.max(.01, S.hT)), '水溢出来了', '冲到壶口就该松手', true);
    } else if (S.step === 3 && S.hold) {
      const pourX = potPourX(); let hit = -1, best = 1e9;
      for (let i = 0; i < 3; i++) { const d = Math.abs(pourX - CUPS[i].x); if (d <= CUP.rx * .85 && d < best) { best = d; hit = i; } }
      if (hit >= 0) S.fills[hit] = Math.min(1.05, S.fills[hit] + RATE.cups * TUNE.rate * dt); else S.spill += dt;
    } else if (S.step === 4 && S.left === 0 && (S.settleT += dt) >= .6) finishDrops();
  }
  // ---- 输入（pointer 事件，触摸也能用） ----
  const toScene = e => {
    const r = cv.getBoundingClientRect();
    return {x: (e.clientX - r.left) * SCENE.w / Math.max(1, r.width), y: (e.clientY - r.top) * SCENE.h / Math.max(1, r.height)};
  };
  cv.addEventListener('pointerdown', e => {
    if (closed || S.phase !== 'play' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    const p = toScene(e); ptr.x = p.x; ptr.y = p.y;
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    ptr.id = e.pointerId;
    if (S.step === 1) { clickCaddy(p); return; }
    if (S.step === 4) { drip(p); return; }
    S.hold = true; S.lift = liftAt(p.y); setCursor();
  }, {signal});
  cv.addEventListener('pointermove', e => {
    if (closed) return;
    const p = toScene(e); ptr.x = p.x; ptr.y = p.y;
    if (S.phase === 'play') S.lift = liftAt(p.y);
  }, {signal});
  function releaseHold() {
    if (closed) return;
    try { if (ptr.id !== null) cv.releasePointerCapture(ptr.id); } catch (err) {}
    ptr.id = null;
    if (!S.hold) return;
    S.hold = false;
    if (S.phase === 'play') {
      if (S.step === 0) releaseWarm(); else if (S.step === 2) releaseHigh(); else if (S.step === 3) releasePatrol();
    }
    setCursor();
  }
  cv.addEventListener('pointerup', releaseHold, {signal});
  cv.addEventListener('pointercancel', releaseHold, {signal});
  window.addEventListener('pointerup', releaseHold, {signal});
  window.addEventListener('blur', () => { if (!closed && S.hold) releaseHold(); }, {signal});
  window.addEventListener('resize', () => { if (!closed) fit(); }, {signal});
  window.addEventListener('keydown', e => {
    if (closed) return;
    if (e.code === 'Escape' || e.key === 'Escape') {
      e.preventDefault(); e.stopImmediatePropagation(); close(S.phase === 'over' ? 'leave' : 'quit');
    }
  }, {capture: true, signal});
  root.addEventListener('contextmenu', e => e.preventDefault(), {signal});
  q('.again').addEventListener('click', () => { if (!closed) startRound(); }, {signal});
  q('.leave').addEventListener('click', () => close('leave'), {signal});
  // ---- 画图小工具 ----
  function rr(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function ell(x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, TAU); }
  function txt(s, x, y, size, color, align = 'center') {
    ctx.fillStyle = color; ctx.font = `700 ${size}px ${FONT}`; ctx.textAlign = align; ctx.fillText(s, x, y);
  }
  // ---- 底板、茶盘、排水格栅 ----
  function drawBackdrop() {
    const g = ctx.createLinearGradient(0, 0, 0, SCENE.h); g.addColorStop(0, '#2a1a10'); g.addColorStop(.55, '#180f09'); g.addColorStop(1, '#0b0604');
    ctx.fillStyle = g; ctx.fillRect(0, 0, SCENE.w, SCENE.h);
    const rg = ctx.createRadialGradient(450, 150, 40, 450, 210, 520); rg.addColorStop(0, 'rgba(255,190,110,.16)'); rg.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, SCENE.w, SCENE.h);
  }
  function drawTray() {
    if (ART.bg_tray) {                                          // 实木茶盘插画（自带排水格栅）
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 12;
      ctx.drawImage(ART.bg_tray, TRAY.x - 6, TRAY.y - 10, TRAY.w + 12, TRAY.h + 20); ctx.restore();   // 两边让出左右两根刻度尺
      if (ART.towel) img(ctx, ART.towel, 790, 424, 92, .5, .5, -.08);   // 茶巾、茶夹、一小撮茶叶：摆设
      if (ART.clip) img(ctx, ART.clip, 372, 448, 78, .5, .5, -.12);
      if (ART.leaves) img(ctx, ART.leaves, 262, 432, 56);
      return;
    }
    ctx.save();                                                 // 盘子的影子
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#3b2416'; rr(TRAY.x, TRAY.y, TRAY.w, TRAY.h, 26); ctx.fill(); ctx.restore();
    let g = ctx.createLinearGradient(0, TRAY.y, 0, TRAY.y + TRAY.h); g.addColorStop(0, '#6d482b'); g.addColorStop(.55, '#55351f'); g.addColorStop(1, '#3a2314');
    ctx.fillStyle = g; rr(TRAY.x, TRAY.y, TRAY.w, TRAY.h, 26); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,150,.2)'; ctx.lineWidth = 2; rr(TRAY.x + 6, TRAY.y + 6, TRAY.w - 12, TRAY.h - 12, 21); ctx.stroke();
    const ix = TRAY.x + 18, iy = TRAY.y + 18, iw = TRAY.w - 36, ih = TRAY.h - 36;
    g = ctx.createLinearGradient(0, iy, 0, iy + ih); g.addColorStop(0, '#7d5837'); g.addColorStop(1, '#4b2f1c');
    ctx.fillStyle = g; rr(ix, iy, iw, ih, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 3; rr(ix, iy, iw, ih, 16); ctx.stroke();
    ctx.strokeStyle = 'rgba(58,34,17,.32)'; ctx.lineWidth = 1.4; // 几道弯弯的木纹
    for (let k = 0; k < 7; k++) {
      const y = iy + 30 + k * (ih - 50) / 7; ctx.beginPath(); ctx.moveTo(ix + 10, y);
      for (let x = ix + 10; x < ix + iw - 12; x += 56) ctx.quadraticCurveTo(x + 28, y + Math.sin(x * .035 + k) * 5, x + 56, y + Math.sin(x * .02 + k * 2) * 2);
      ctx.stroke();
    }
  }
  function drawGrate() {
    if (ART.bg_tray) return;
    const {x, y, w, h} = GRATE, g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#4c311d'); g.addColorStop(1, '#2e1c10');
    ctx.fillStyle = 'rgba(0,0,0,.26)'; rr(x - 4, y - 4, w + 8, h + 8, 12); ctx.fill();
    ctx.fillStyle = g; rr(x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,160,.16)'; ctx.lineWidth = 2; rr(x + 3, y + 3, w - 6, h - 6, 8); ctx.stroke();
    const n = 17, gap = (w - 22) / n;
    for (let i = 0; i < n; i++) { ctx.fillStyle = 'rgba(12,7,4,.85)'; rr(x + 11 + i * gap + gap * .2, y + 11, gap * .55, h - 22, 3); ctx.fill(); }
  }
  // ---- 茶叶罐（第 2 步会脉冲提示） ----
  function drawCaddy() {
    const active = S.step === 1 && S.phase === 'play', pulse = active ? 1 + Math.sin(tNow * 4) * .035 : 1;
    ctx.save(); ctx.translate(CADDY.x, CADDY.y); ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ell(0, 26, 40, 12); ctx.fill();
    if (ART.caddy) {img(ctx, ART.caddy, 0, 32, 66, .5, 1); ctx.restore();} else {
    const g = ctx.createLinearGradient(-34, -14, 34, 44); g.addColorStop(0, '#d4e0cb'); g.addColorStop(.55, '#b0c1a7'); g.addColorStop(1, '#7f9278');
    ctx.fillStyle = g; rr(-34, -14, 68, 50, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(80,96,72,.45)'; ctx.lineWidth = 2; rr(-34, -14, 68, 50, 10); ctx.stroke();
    ctx.fillStyle = '#e8eee0'; ell(0, -14, 34, 11); ctx.fill();
    ctx.fillStyle = '#c3d2b8'; ell(0, -18, 26, 8); ctx.fill();
    ctx.fillStyle = '#71856a'; ell(0, -23, 8, 4); ctx.fill();
    txt('茶', 0, 28, 17, 'rgba(70,55,30,.85)');
    ctx.restore();
    }
    if (active) {                                               // 「点我放茶」浮标
      ctx.font = `700 12px ${FONT}`;
      const by = CADDY.y - 64 + Math.sin(tNow * 3.4) * 3, tw = ctx.measureText('点我放茶').width + 18;
      ctx.fillStyle = 'rgba(255,198,92,.95)'; rr(CADDY.x - tw / 2, by, tw, 21, 10); ctx.fill();
      txt('点我放茶', CADDY.x, by + 15, 12, '#4a2a08');
    }
  }
  // ---- 烧水壶（第 1 / 3 步会移到壶边倒水，第 3 步随鼠标抬高） ----
  function kettleTarget() {   // 倒水（按住）时提起来到紫砂壶上方、往前倾；不倒的时候放在茶盘上（倒水的两步放在紫砂壶右边，平时放回左上角）
    if ((S.step === 0 || S.step === 2) && S.hold) return {x: POT.x + 104, y: POT.y - 90 - (S.step === 2 ? S.lift * 100 : 0), tilt: -.5};
    if (S.step === 0 || S.step === 2) return {x: POT.x + 178, y: KET.y, tilt: 0};
    return {x: KET.x, y: KET.y, tilt: 0};
  }
  let kp = null;   // 壶现在的位置（往目标平滑移动，提起 / 放下不是一下子跳过去）
  function kettleState() {
    const t = kettleTarget(); if (!kp) kp = {...t};
    return kp;
  }
  function kettleStep(dt) {const t = kettleTarget(); if (!kp) kp = {...t}; const k = Math.min(1, dt * 11); kp.x += (t.x - kp.x) * k; kp.y += (t.y - kp.y) * k; kp.tilt += (t.tilt - kp.tilt) * k;}
  function kettleTip(k) {
    const c = Math.cos(k.tilt), s = Math.sin(k.tilt), lx = ART.kettle ? -74 : -84, ly = ART.kettle ? -18 : -24;   // 壶嘴尖（插画的壶嘴位置量过）
    return {x: k.x + lx * c - ly * s, y: k.y + lx * s + ly * c};
  }
  function drawKettle() {
    const k = kettleState(), g = ctx.createLinearGradient(-50, -20, 44, 74);
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.26)'; ell(k.x + 8, k.y + 88, 58, 14); ctx.fill();
    if (ART.kettle) {ctx.restore(); img(ctx, ART.kettle, k.x, k.y + 20, KET_W, .5, .5, k.tilt); return;}   // 白瓷随手泡，倒水时绕壶身中心往左倾
    ctx.translate(k.x, k.y); ctx.rotate(k.tilt);
    ctx.strokeStyle = '#8b6b45'; ctx.lineWidth = 10; ctx.lineCap = 'round';      // 提把
    ctx.beginPath(); ctx.moveTo(28, -22); ctx.bezierCurveTo(66, -18, 66, 34, 24, 40); ctx.stroke();
    g.addColorStop(0, '#f5f1e8'); g.addColorStop(.5, '#dcd5c6'); g.addColorStop(1, '#a9a193'); // 壶身
    ctx.fillStyle = g; rr(-50, -18, 100, 76, 26); ctx.fill();
    ctx.strokeStyle = 'rgba(125,112,92,.45)'; ctx.lineWidth = 2; rr(-50, -18, 100, 76, 26); ctx.stroke();
    ctx.fillStyle = '#d6cfc0'; ctx.beginPath(); ctx.moveTo(-44, 12); ctx.quadraticCurveTo(-74, 0, -84, -24); // 壶嘴
    ctx.lineTo(-70, -30); ctx.quadraticCurveTo(-62, -8, -32, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e2d3'; ell(-4, -18, 32, 10); ctx.fill();                 // 壶盖
    ctx.fillStyle = '#8f8574'; ell(-4, -25, 9, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ell(-16, 2, 16, 8); ctx.fill();     // 高光
    ctx.restore();
  }
  // ---- 紫砂壶（剖开画，能看见水位 / 茶叶；壶嘴朝左下，倒茶水线从壶嘴尖落下） ----
  // 插画版紫砂壶：(px, py) 是壶口；前三步壶盖拿下来（teapot_open + 壶口里的液面 / 茶叶），之后盖回去（teapot）
  function drawPotArt(px, py, fill, kind) {
    const cx = px, cy = py + 40, h = POT_W * ART.teapot.height / ART.teapot.width, rot = -.5 * tiltK;
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ell(px + 4, py + POT.dep + 18, POT.rx * .95, POT.ry * .6); ctx.fill();
    const open = lidK > .02 && ART.teapot_open;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.drawImage(open ? ART.teapot_open : ART.teapot, -POT_W / 2 - 4, -74, POT_W, h);
    if (open && fill > .02) {                                   // 壶口里看得见的液面：越满越大、越靠上
      const my = -74 + .22 * h, f = clamp(fill, 0, 1), a = clamp((f - .3) / .4, 0, 1);
      ctx.save(); ell(0, my, 35, 12); ctx.clip();
      const leavesIm = ART[KIND.leaves] || ART.leaves;          // 第三阶段：不同茶叶用不同干茶图
      if (kind === 'leaf' && leavesIm) {ctx.globalAlpha = a; ctx.drawImage(leavesIm, -30, my - 14 + (1 - f) * 10, 60, 60 * leavesIm.height / leavesIm.width);}
      else {const g = ctx.createRadialGradient(-8, my - 3, 2, 0, my, 36); g.addColorStop(0, `rgba(255,226,150,${a})`); g.addColorStop(1, `rgba(196,120,40,${a})`);
        ctx.fillStyle = g; ell(0, my + (1 - f) * 8, 35 * lerp(.55, 1, f), 12 * lerp(.55, 1, f)); ctx.fill();
        ctx.strokeStyle = `rgba(255,245,215,${a * .6})`; ctx.lineWidth = 1.2; ell(Math.sin(tNow * 3) * 4, my + (1 - f) * 8, 14, 4); ctx.stroke();}
      ctx.restore();
    }
    ctx.restore();
    if (lidK > .02 && ART.teapot_lid) {                         // 壶盖：放在壶左边的茶盘上，盖回去时沿一道弧线飞回壶口
      const k = lidK, x = lerp(px + 2, px - 150, k), y = lerp(py - 14, py + 30, k) - Math.sin(k * Math.PI) * 46;
      img(ctx, ART.teapot_lid, x, y, 64, .5, .5, (1 - k) * 0 + Math.sin(k * Math.PI) * .25);
    }
  }
  function potSpout(px, py) {                                   // 插画壶嘴尖（随倾斜角转）
    const r = -.5 * tiltK, x = -103, y = -30, c = Math.cos(r), s = Math.sin(r);
    return {x: px + x * c - y * s, y: py + 40 + x * s + y * c};
  }
  function drawPot(px, py, fill, ref, kind) {
    if (ART.teapot) return drawPotArt(px, py, fill, kind);
    const {rx, ry, dep} = POT, baseY = py + dep;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.28)'; ell(px + 4, baseY + 20, rx * .92, ry * .62); ctx.fill();
    ctx.fillStyle = '#7e4227'; ctx.beginPath(); ctx.moveTo(px - rx + 14, py + 26); ctx.quadraticCurveTo(px - rx - 28, py + 30, px - rx - 24, py + 54); // 壶嘴
    ctx.lineTo(px - rx - 12, py + 50); ctx.quadraticCurveTo(px - rx - 16, py + 36, px - rx + 14, py + 14); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6e3a22'; ctx.lineWidth = 11; ctx.lineCap = 'round';      // 壶把
    ctx.beginPath(); ctx.moveTo(px + rx - 8, py + 22); ctx.bezierCurveTo(px + rx + 34, py + 18, px + rx + 36, py + 62, px + rx - 6, py + 72); ctx.stroke();
    const g = ctx.createLinearGradient(px - rx, py, px + rx, baseY); g.addColorStop(0, '#a9562f'); g.addColorStop(.45, '#8d4326'); g.addColorStop(1, '#62301a'); // 壶身
    ctx.fillStyle = g; rr(px - rx, py, rx * 2, dep, 24); ctx.fill();
    ctx.strokeStyle = 'rgba(52,26,12,.55)'; ctx.lineWidth = 2.5; rr(px - rx, py, rx * 2, dep, 24); ctx.stroke();
    const ix = px - rx + 9, iw = rx * 2 - 18, iy = py + 7, ih = dep - 14;        // 壶内
    ctx.save(); rr(ix, iy, iw, ih, 18); ctx.clip(); ctx.fillStyle = '#251209'; ctx.fillRect(ix, iy, iw, ih);
    const lv = iy + ih - clamp(fill, 0, 1) * ih;                                // 液面
    if (fill > .004) {
      const fg = ctx.createLinearGradient(0, iy + ih, 0, lv);
      if (kind === 'leaf') { fg.addColorStop(0, '#54551d'); fg.addColorStop(1, '#87853b'); }
      else { fg.addColorStop(0, '#a3571a'); fg.addColorStop(1, '#e7b45a'); }
      ctx.fillStyle = fg; ctx.fillRect(ix, lv, iw, iy + ih - lv);
      ctx.fillStyle = kind === 'leaf' ? 'rgba(160,160,78,.92)' : 'rgba(255,207,124,.95)';
      ell(px, lv, iw * .47, 6.5); ctx.fill();
      if (kind === 'leaf' || S.leaves > 0) {                                     // 茶叶碎
        ctx.fillStyle = kind === 'leaf' ? 'rgba(50,54,16,.85)' : 'rgba(92,58,18,.5)';
        const spanH = Math.max(8, iy + ih - lv - 8);
        for (let i = 0; i < 14; i++) { ell(ix + 8 + (i * 97) % Math.max(10, iw - 16), Math.min(lv + 8 + (i * 53) % spanH, iy + ih - 3), 4.5, 2.2); ctx.fill(); }
      }
    }
    if (ref) {                                                                  // 目标区间 + 虚线参考线
      const y1 = iy + ih - ref[1] * ih, y2 = iy + ih - ref[0] * ih, my = (y1 + y2) / 2;
      ctx.fillStyle = 'rgba(150,240,170,.2)'; ctx.fillRect(ix, y2, iw, y1 - y2);
      ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(196,255,210,.9)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(ix, my); ctx.lineTo(ix + iw, my); ctx.stroke(); ctx.setLineDash([]);
      txt(ref[2], px, my - iy < 22 ? my + 15 : my - 5, 12, '#dcffe3');
    }
    ctx.restore();
    ctx.fillStyle = '#b46238'; ell(px, py, rx, ry); ctx.fill();                  // 壶口沿
    ctx.strokeStyle = 'rgba(255,205,160,.4)'; ctx.lineWidth = 1.5; ell(px, py, rx - 3, ry - 2); ctx.stroke();
    ctx.fillStyle = '#5b2c17'; ell(px, py + 2, rx - 13, ry - 7); ctx.fill();
    ctx.restore();
  }
  function potPos() { return S.step >= 3 ? {x: potRowX(), y: ROW_Y} : {x: POT.x, y: POT.y}; }
  function potFill() {
    if (S.step === 0) return S.water;
    if (S.step === 1) return S.leaves;
    if (S.step === 2) return S.water;
    if (S.step === 3) return Math.max(.1, 1 - (S.fills[0] + S.fills[1] + S.fills[2]) / 2.4 * .85);
    return .05 + S.left / 9 * .05;
  }
  function potRef() {
    if (S.step === 0) return [.78, .94, '刚好满'];
    if (S.step === 1) return [.62, .78, '七分满'];
    if (S.step === 2) return [.88, 1, '壶口'];
    return null;
  }
  // ---- 白瓷小杯（剖开画，茶汤高度一目了然） ----
  // 插画版白瓷杯：(cx, cy) 是杯口中心；杯口里画茶汤液面（越满越大越靠上），快满时叠一张满杯图渐显
  function drawCupArt(cx, cy, fill, dark, ref) {
    ctx.fillStyle = 'rgba(0,0,0,.26)'; ell(cx + 3, cy + CUP.dep + 6, CUP.rx * .9, CUP.ry * .55); ctx.fill();
    img(ctx, ART.cup_empty, cx, cy, CUP_W, .5, .37);
    const f = clamp(fill, 0, 1);
    if (f > .01) {
      const ly = cy + lerp(20, 3, f), lr = lerp(13, 33, f), d = dark > .55;
      ctx.save(); ell(cx, cy + 2, 35, 19); ctx.clip();
      const g = ctx.createRadialGradient(cx - lr * .3, ly - 3, 1, cx, ly, lr);
      g.addColorStop(0, d ? KIND.color : KIND.light); g.addColorStop(1, d ? '#6b2c08' : KIND.color);   // 第三阶段：茶汤颜色跟茶叶走
      ctx.fillStyle = g; ell(cx, ly, lr, lr * .5); ctx.fill();
      ctx.fillStyle = 'rgba(255,250,225,.45)'; ell(cx - lr * .35, ly - lr * .12, lr * .28, lr * .08); ctx.fill();
      ctx.restore();
      const cupFull = ART[KIND.cup] || ART.cup_full;            // 不同茶叶的满杯图
      if (cupFull && f > .55) img(ctx, cupFull, cx, cy, CUP_W * 1.0, .5, .39, 0, clamp((f - .55) / .35, 0, 1) * (d ? .55 : .9));
    }
    if (ref) {                                                  // 杯下的小水位条，标出「八分满」
      const bx = cx - 30, by = cy + 62, bw = 60;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(bx, by, bw, 7, 3.5); ctx.fill();
      ctx.fillStyle = f > ref + .12 ? '#ff8a5c' : f >= ref - .07 ? '#8ef0a8' : '#ffd166'; rr(bx + 1, by + 1, (bw - 2) * clamp(f / 1.05, 0, 1), 5, 2.5); ctx.fill();
      ctx.fillStyle = 'rgba(220,255,228,.95)'; ctx.fillRect(bx + bw * ref / 1.05 - 1, by - 3, 2, 13);
    }
  }
  function drawCup(cx, cy, fill, dark, ref) {
    if (ART.cup_empty) return drawCupArt(cx, cy, fill, dark, ref);
    const {rx, ry, dep} = CUP, ix = cx - rx + 7, iw = rx * 2 - 14, iy = cy + 5, ih = dep - 10;
    ctx.fillStyle = 'rgba(0,0,0,.26)'; ell(cx + 3, cy + dep + 9, rx * .95, ry * .6); ctx.fill();
    const g = ctx.createLinearGradient(cx - rx, cy, cx + rx, cy + dep);
    g.addColorStop(0, '#fffdf7'); g.addColorStop(.6, '#f2ece0'); g.addColorStop(1, '#cfc6b6');
    ctx.fillStyle = g; rr(cx - rx, cy, rx * 2, dep, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(150,140,124,.35)'; ctx.lineWidth = 1.6; rr(cx - rx, cy, rx * 2, dep, 18); ctx.stroke();
    ctx.save(); rr(ix, iy, iw, ih, 14); ctx.clip(); ctx.fillStyle = '#38200f'; ctx.fillRect(ix, iy, iw, ih);
    if (fill > .01) {
      const lv = iy + ih - clamp(fill, 0, 1) * ih, fg = ctx.createLinearGradient(0, iy + ih, 0, lv);
      fg.addColorStop(0, KIND.color); fg.addColorStop(1, KIND.light);
      ctx.fillStyle = fg; ctx.fillRect(ix, lv, iw, iy + ih - lv);
      ctx.fillStyle = dark > .55 ? 'rgba(214,120,50,.92)' : 'rgba(255,208,126,.95)'; ell(cx, lv, iw * .47, 5.5); ctx.fill();
    }
    if (ref) {
      const ly = iy + ih - ref * ih;
      ctx.setLineDash([4, 3]); ctx.strokeStyle = 'rgba(196,255,210,.85)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(ix + 1, ly); ctx.lineTo(ix + iw - 1, ly); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
    ctx.fillStyle = '#fffef9'; ell(cx, cy, rx, ry); ctx.fill();                  // 杯口
    ctx.fillStyle = '#5a3018'; ell(cx, cy + 1, rx - 8, ry - 5); ctx.fill();
    ctx.strokeStyle = 'rgba(150,170,185,.45)'; ctx.lineWidth = 1; ell(cx, cy, rx - 13, ry - 6); ctx.stroke();
  }
  function drawCups() {
    for (let i = 0; i < 3; i++) {
      drawCup(CUPS[i].x, CUPS[i].y, S.step >= 3 ? S.fills[i] : 0, S.step === 4 ? clamp(.3 + S.drops[i] * .22, 0, 1) : .3, S.step === 3 ? .8 : 0);
      if (S.step === 4) for (let k = 0; k < 3; k++) {                            // 每杯点了几滴
        ctx.beginPath(); ctx.arc(CUPS[i].x - 16 + k * 16, 428, 4.2, 0, TAU);
        ctx.fillStyle = k < S.drops[i] ? '#ffc65c' : 'rgba(255,255,255,.16)'; ctx.fill();
      }
    }
    if (S.step === 3) txt('八分满', CUPS[1].x, ART.cup_empty ? 449 : 432, 11, 'rgba(210,255,220,.75)');
  }
  // ---- 第三阶段：右侧坐着的熟人客人（opts.guest） ----
  function drawGuest() {
    if (!guest) return;
    const x = guestPos.x, y = guestPos.y, r = 30 + guestBounce * 3;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ell(x + 2, y + r + 14, r * .9, r * .22); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = 'rgba(255,244,224,.95)'; ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r * .96, 0, TAU); ctx.clip();
    if (guestImg) ctx.drawImage(guestImg, x - r, y - r, r * 2, r * 2);
    else {                                             // 没有头像图就画一个笑眯眯的熟人
      ctx.fillStyle = '#f2cfae'; ctx.beginPath(); ctx.ellipse(x, y, r * .62, r * .66, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3a2a20'; ctx.beginPath(); ctx.ellipse(x, y - r * .3, r * .62, r * .36, 0, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = '#3a2a20'; ctx.beginPath(); ctx.arc(x - r * .22, y - r * .04, r * .08, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(x + r * .22, y - r * .04, r * .08, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#7a3a2a'; ctx.lineWidth = Math.max(1.4, r * .06); ctx.beginPath(); ctx.arc(x, y + r * .12, r * .2, .2, Math.PI - .2); ctx.stroke();
    }
    ctx.restore();
    ctx.font = `700 11px ${FONT}`; const nw = ctx.measureText(guest.name).width + 14;   // 名字小牌
    ctx.fillStyle = 'rgba(40,24,10,.72)'; rr(x - nw / 2, y + r + 6, nw, 18, 9); ctx.fill();
    txt(guest.name, x, y + r + 15, 11, '#ffe9bd');
    if (guestMsgT > 0 && guestMsg) {                   // 说话气泡（在头像左边，少挡茶盘）
      const size = 12; ctx.font = `700 ${size}px ${FONT}`;
      const bw = Math.min(196, ctx.measureText(guestMsg).width + 22), bh = 30, bx = x - r - bw - 10, by = y - bh / 2;
      ctx.save(); ctx.globalAlpha = Math.min(1, guestMsgT / .4);
      ctx.fillStyle = 'rgba(255,250,238,.95)'; rr(bx, by, bw, bh, 10); ctx.fill();
      ctx.beginPath(); ctx.moveTo(bx + bw - 1, by + bh / 2 - 6); ctx.lineTo(bx + bw + 9, by + bh / 2); ctx.lineTo(bx + bw - 1, by + bh / 2 + 6); ctx.fill();
      ctx.restore();
      txt(guestMsg, bx + bw / 2, by + bh / 2, size, '#6a4420');
    }
    ctx.restore();
  }
  // ---- 第三阶段：茶盘角落的茶宠（opts.pet 1~3） ----
  function drawPet() {
    if (!petN) return;
    const x = petPos.x, y = petPos.y, glow = clamp(petFlash, 0, 1);
    ctx.save();
    if (glow > .02) {                                  // 淋茶时茶宠闪一下光
      const g = ctx.createRadialGradient(x, y - 12, 2, x, y - 12, 54);
      g.addColorStop(0, 'rgba(255,236,170,' + (.55 * glow) + ')'); g.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 12, 54, 0, TAU); ctx.fill();
    }
    const im = ART['pet_' + petN];
    if (im) img(ctx, im, x, y + 18, 62, .5, 1);
    else {                                             // 替身：一只紫砂小白鹭，养得越久颜色越深
      const body = ['#a86a4e', '#94502f', '#7a3418'][petN - 1];
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ell(x, y + 15, 24, 7); ctx.fill();
      ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(x, y - 4, 19, 15, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 8, y - 20, 9, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f2e2c8'; ctx.beginPath(); ctx.ellipse(x - 4, y - 2, 8, 5, -.3, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f0c14a'; ctx.beginPath(); ctx.moveTo(x + 15, y - 21); ctx.lineTo(x + 26, y - 18); ctx.lineTo(x + 15, y - 15); ctx.fill();
      ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.arc(x + 11, y - 22, 1.6, 0, TAU); ctx.fill();
      if (glow > .02) { ctx.fillStyle = 'rgba(255,246,200,' + (.9 * glow) + ')'; for (let i = 0; i < 3; i++) { const a = tNow * 3 + i * 2.1; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 26, y - 20 + Math.sin(a) * 14, 2.2, 0, TAU); ctx.fill(); } }
    }
    ctx.restore();
  }
  // ---- 水流、热气、粒子 ----
  function stream(x1, y1, x2, y2, w) {
    const wob = Math.sin(tNow * 9) * 2.2; ctx.save();
    ctx.strokeStyle = 'rgba(240,195,110,.6)'; ctx.lineWidth = w * 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(x1 + wob, (y1 + y2) / 2, x2, y2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,242,205,.5)'; ctx.lineWidth = w * 1.4;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(x1 + wob, (y1 + y2) / 2, x2, y2); ctx.stroke();
    ctx.fillStyle = 'rgba(240,205,130,.5)';
    for (let i = 0; i < 3; i++) {
      const a = tNow * 6 + i * 2.1; ell(x2 + Math.cos(a) * 8, y2 + Math.sin(a) * 3, 2.2, 1.4); ctx.fill();
    }
    ctx.restore();
  }
  function drawStreams() {
    if (S.phase !== 'play') return;
    if ((S.step === 0 || S.step === 2) && S.hold) {
      const t = kettleTip(kettleState());
      stream(t.x, t.y, POT.x + 6, POT.y - 8, S.step === 2 ? .9 : .72);
    } else if (S.step === 3 && S.hold) {
      const px = potPourX(); if (ART.teapot) {const t = potSpout(potRowX(), ROW_Y); stream(t.x, t.y, px, 352, .85);} else stream(px, ROW_Y + 54, px, 352, .85);
    }
  }
  function steam(x, y, n, spread, alpha) {
    ctx.strokeStyle = `rgba(255,250,240,${alpha})`; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * spread, ph = tNow * 1.2 + i * 2.1;
      ctx.beginPath(); ctx.moveTo(x + off, y);
      ctx.bezierCurveTo(x + off + Math.sin(ph) * 12, y - 18, x + off - Math.cos(ph) * 14, y - 30, x + off + Math.sin(ph + 1) * 9, y - 44);
      ctx.stroke();
    }
  }
  function drawSteam() {
    if (S.step !== 1 && (S.step !== 0 || S.water > .2)) { const p = potPos(); steam(p.x + 4, p.y - 16, 3, 30, .18); }
    if (S.step >= 3) for (let i = 0; i < 3; i++) if (S.fills[i] > .15) steam(CUPS[i].x, CUPS[i].y - 12, 2, 16, .12);
  }
  function drawFx() {
    for (const p of fx) {
      const t = clamp(p.t / p.life, 0, 1);
      if (p.kind === 'leaf') {
        const x = lerp(p.x0, p.x1, t), y = lerp(p.y0, p.y1, t) - Math.sin(t * Math.PI) * 40;
        ctx.save(); ctx.translate(x, y); ctx.rotate(p.a + t * 6);
        ctx.fillStyle = 'rgba(96,100,38,.9)'; ell(0, 0, p.r, p.r * .48); ctx.fill(); ctx.restore();
      } else if (p.kind === 'drop') {
        const x = lerp(p.x0, p.x1, t), y = lerp(p.y0, p.y1, t * t);
        ctx.fillStyle = 'rgba(255,214,130,.95)'; ell(x, y, 3.4, 5.2); ctx.fill();
        ctx.fillStyle = 'rgba(255,236,190,.45)'; ell(x, y - 8, 1.6, 4); ctx.fill();
      } else {
        ctx.strokeStyle = `rgba(255,220,150,${.5 * (1 - t)})`; ctx.lineWidth = 2;
        ell(p.x, p.y, 4 + t * 20, (4 + t * 20) * .38); ctx.stroke();
      }
    }
  }
  // ---- 左侧水位 / 茶叶尺，右侧冲高尺 ----
  function bar(x, y, h, v, band, label) {
    v = clamp(v, 0, 1);
    ctx.fillStyle = 'rgba(255,255,255,.07)'; rr(x, y, 18, h, 9); ctx.fill();
    if (band) { ctx.fillStyle = 'rgba(150,235,170,.22)'; ctx.fillRect(x + 1, y + h * (1 - band[1]), 16, h * (band[1] - band[0])); }
    const g = ctx.createLinearGradient(0, y + h, 0, y); g.addColorStop(0, '#ffd166'); g.addColorStop(1, '#e07a2e');
    ctx.save(); rr(x, y, 18, h, 9); ctx.clip();
    ctx.fillStyle = g; ctx.fillRect(x + 2, y + h * (1 - v), 14, h * v); ctx.restore();
    txt(label, x + 9, y - 9, 11, 'rgba(255,245,225,.85)');
    txt(Math.round(v * 100) + '%', x + 9, y + h + 16, 10, 'rgba(255,240,215,.7)');
  }
  function drawGauges() {
    if (S.phase === 'over') return;
    if (S.step <= 2) bar(28, 160, 238, S.step === 1 ? S.leaves : S.water,
      S.step === 0 ? [.78, .94] : S.step === 1 ? [.62, .78] : [.88, 1], S.step === 1 ? '茶叶' : '水位');
    if (S.step === 2) bar(SCENE.w - 46, 160, 238, S.lift, [.55, 1], '冲高');
  }
  function draw() {
    ctx.setTransform(L.dpr * L.sc, 0, 0, L.dpr * L.sc, 0, 0);
    drawBackdrop(); drawTray(); drawGrate(); drawCaddy(); drawPet(); drawKettle(); drawCups(); drawGuest();
    const p = potPos();
    drawPot(p.x, p.y, potFill(), potRef(), S.step === 1 ? 'leaf' : 'tea');
    drawStreams(); drawSteam(); drawFx();
    if(S.phase==='play'&&S.hold){
      if(S.step===0 || S.step===2){
        const k=kettleState();grip(ctx,k.x+50,k.y-8,55,k.tilt);
        wisps(ctx,POT.x,POT.y,94,tNow,.56);
      } else if(S.step===3){
        grip(ctx,p.x+68,p.y+8,54);grip(ctx,p.x-25,p.y-42,45,.4,true);
      }
    }
    drawGauges();
    if(!classicKitchen&&S.phase!=='over'){
      ribbon(ctx,450,9,474,STEPS.map(st=>st.name),S.step+(S.phase==='pause'?1:0));
      if(S.step>=3)for(let i=0;i<3;i++){
        const t=S.step===3?S.fills[i]:S.drops[i]/3;
        gauge(ctx,CUPS[i].x-35,CUPS[i].y+45,70,9,t,{target:S.step===3?[.75,.85]:[.96,1],alert:t>(S.step===3?.85:1)});
      }
    }
    kfx.draw(ctx);
  }
  // ---- 关闭：所有东西一次清干净 ----
  function close(mode) {                                          // 'quit' 中途退出 / 'leave' 结束离开 / 'silent' 外部关闭
    if (closed) return;
    closed = true;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    try { if (ptr.id !== null) cv.releasePointerCapture(ptr.id); } catch (e) {}
    ac.abort();                                                   // 一次摘掉所有事件监听
    kfx.destroy();
    if (root.parentNode) root.remove();
    if (styleEl.parentNode) styleEl.remove();
    fx.length = 0;
    if (mode === 'silent' || resultSent) return;                  // 外部关闭 / 这一壶结果已经给过：静默收工
    const total = S.scores.reduce((a, b) => a + b, 0), steps = Math.min(STEPS.length, S.step + (S.phase === 'pause' ? 1 : 0));   // 当前分 = 已经做完的几步的分；steps = 做完了几步
    if (onEnd) { try { onEnd({score: total, grade: gradeOf(total), quit: true, steps}); } catch (e) { /* 调用方的报错不能挡住关闭 */ } }
  }
  // ---- 开跑 ----
  fit(); startRound();
  const tick = now => {
    if (closed) return;
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000));
    last = now; update(dt); draw();
    if (lesson?.guide && S.phase === 'play') {
      const r = S.step === 1 ? {x:122,y:326,w:108,h:106} : S.step >= 3 ? {x:404,y:326,w:330,h:92}
        : S.step === 2 ? {x:406,y:56,w:142,h:114} : {x:220,y:204,w:158,h:144};
      lesson.hint(u.hintText.textContent, canvasBox(cv,r,L.sc),S.step);
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  syncMsg(); draw();
  return {close() { close('silent'); }};
}

// v2/shuffle.js
// 邮轮甲板上的「沙狐球」小游戏：独立的 Canvas 2D 实现，不 import 项目里任何文件。
// 用法：const game = openShuffle({onEnd, toast}); 关闭：game.close()，也可以按 Esc。
// 玩法：一局 3 回合，每回合双方各推 4 个盘、轮流推、我方先手。鼠标在球道底部左右移动选起点，
//       按住左键蓄力（0→100→0 来回循环），松开就朝正前方推出去。
// 计分：远端三角形得分区从远到近是 10 / 8 / 7 分，靠近玩家这一侧还有一条 −10 分。按「盘圆心」
//       落在哪个区计分；压在分界线上算低分那一档；没进区 0 分。三回合累计。
// 物理：恒定摩擦减速、等质量圆盘弹性碰撞、碰到两侧边沿或冲到远端之外就出界移除。固定步长 1/240 秒
//       （60 帧时每帧正好 4 小步），防止高速穿模。
// 清理：关闭时遮罩、<style>、所有事件监听（AbortController 一次解绑）、requestAnimationFrame 全部清掉。
// 回调约定：onEnd({win, me, ai}) 在一局打满 3 回合时回调（每局一次；点「再来一局」会开始新的一局）；
//   中途按 Esc 退出回调 onEnd({win: false, me, ai, quit: true})；close() 是外部强制关闭，静默不回调；
//   结束画面的「离开」只关闭遮罩（本局结果在打完时已经回调过了）；toast(title, sub) 可选，用来弹提示。
//   onAgain() 可选：点「再来一局」时先问它，返回 false 就不开新局（邮轮上用来收费）。
//   scene: true 可选（玩法设计 12-03，C 模式）：不盖黑遮罩，球道靠屏幕右边，左边看真实的邮轮甲板。
// 本文件只用浏览器自带的 Canvas 2D，界面文字全部是简体中文。
// ===================== 纯逻辑：力度、计分、物理（不碰 DOM，方便单独验证） =====================
import {miniResult, miniBill} from './mini_results.js?v=1012';
const LANE_W = 100, LANE_L = 300;                                  // 球道世界坐标：宽 100、长 300（约 1:3）
const DISC_R = 5.2;                                                // 圆盘半径（直径约球道宽的 1/10）
const START_Y = 12;                                                // 发球时盘心的位置（离近端）
const AIM_X = LANE_W / 2 - DISC_R - 1.5;                           // 起点左右能挪到的极限
const FRICTION = 120;                                              // 摩擦减速度（世界单位 / 秒²）
const MAX_TRAVEL = 330;                                            // 满力度能滑的距离（比球道长，所以会冲出远端）
const MAX_V = Math.sqrt(2 * FRICTION * MAX_TRAVEL);                // 满力度初速度
const CHARGE_SPEED = 56;                                           // 力度条 0→100 的速度（每秒）
const STEP = 1 / 240;                                              // 物理固定步长
const KIT_Y0 = 174, KIT_Y1 = 196;                                  // −10 横条（近端 / 远端）
const TRI_Y0 = 196, TRI_Y1 = 284, TRI_HALF = 44;                   // 三角形：底边在近端、尖朝远端
const Z7_Y = TRI_Y0 + (TRI_Y1 - TRI_Y0) / 3;                       // 7 / 8 分界
const Z8_Y = TRI_Y0 + (TRI_Y1 - TRI_Y0) * 2 / 3;                   // 8 / 10 分界
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (a, b) => a + Math.random() * (b - a);
// ---- 插画（UI设计 12-04，外包任务书 18）：assets/ui/minigame/shuffle/*.webp。模块加载时就开始下载，
//      没下完 / 下载失败时 ART 里没有这一项，各个 draw 函数照旧用代码画，不会白屏 ----
const ART = {};
for (const k of ['bg_deck', 'bg_lane', 'puck_yellow', 'puck_blue', 'flag']) {
  try {const im = new Image(); im.onload = () => {ART[k] = im;}; im.src = new URL(`../assets/ui/minigame/shuffle/${k}.webp`, import.meta.url).href;} catch (e) {}
}
const LANE_SRC = [182, 46, 304, 1826].map((v, i) => v / [640, 1920, 640, 1920][i]);   // bg_lane 里浅色枫木球道的位置（按原图 640×1920 量的比例）
const fmt = n => (n > 0 ? '+' + n : n < 0 ? '−' + (-n) : '0');     // 带正负号的中文分数
const num = n => String(n).replace('-', '−');                      // 负号用全角
function speedOfPower(p) {return MAX_V * Math.sqrt(clamp(p, 0, 100) / 100);}
function powerOfDist(d) {return clamp(d / MAX_TRAVEL * 100, 0, 100);}
// 盘心落在哪个区：10 / 8 / 7 / −10 / 0。压线算低分档，所以边界都取「低分区」那一侧
function scoreOf(x, y) {
  if (y >= KIT_Y0 && y <= KIT_Y1) return -10;                      // −10 横条，两条边界都算低分档
  if (y < KIT_Y0 || y > TRI_Y1) return 0;                          // 还没进区 / 冲过了三角形尖
  const half = TRI_HALF * (TRI_Y1 - y) / (TRI_Y1 - TRI_Y0);        // 越靠远端三角形越窄
  if (Math.abs(x) >= half) return 0;                               // 三角形斜边外不算（压边算外侧）
  if (y <= Z7_Y) return 7;                                         // 7 / 8 分界线算 7
  if (y <= Z8_Y) return 8;                                         // 8 / 10 分界线算 8
  return 10;
}
// 两个等质量圆盘的弹性碰撞：先分开重叠，再把法线方向的速度对调（切向不变）
function hitDisc(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, rr = DISC_R * 2, d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr || d2 < 1e-9) return;
  const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, push = (rr - d) / 2;
  a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn < 0) {a.vx += vn * nx; a.vy += vn * ny; b.vx -= vn * nx; b.vy -= vn * ny;}
}
// 走一小步：移动 + 摩擦 → 圆盘互撞（两遍，防连撞没解开）→ 出界移除
function stepWorld(discs, dt, onOut) {
  for (const d of discs) {
    const sp = Math.hypot(d.vx, d.vy);
    if (sp <= 0) {d.vx = d.vy = 0; continue;}
    d.x += d.vx * dt; d.y += d.vy * dt;
    const ns = Math.max(0, sp - FRICTION * dt);
    d.vx = ns ? d.vx / sp * ns : 0; d.vy = ns ? d.vy / sp * ns : 0;
  }
  for (let it = 0; it < 2; it++)
    for (let i = 0; i < discs.length; i++) for (let j = i + 1; j < discs.length; j++) hitDisc(discs[i], discs[j]);
  for (let i = discs.length - 1; i >= 0; i--) {
    const d = discs[i];
    if (d.x - DISC_R <= -LANE_W / 2 || d.x + DISC_R >= LANE_W / 2 || d.y > LANE_L) { // 两侧边沿 / 远端
      discs.splice(i, 1);
      if (onOut) onOut(d);
    }
  }
}
// 电脑的心思：场上有点分量的我方盘，有时去撞；多数时候瞄三角形里。起点、力度都带随机误差。
function planAI(discs) {
  const foes = discs.filter(d => d.side === 'me' && scoreOf(d.x, d.y) >= 7).sort((a, b) => b.y - a.y);
  const foe = foes.length && Math.random() < .38 ? foes[0] : null;
  let ty, tx;
  if (foe) {                                                        // 撞盘：对着目标稍微多推一点
    ty = Math.min(TRI_Y1 - 5, foe.y + 7); tx = foe.x;
  } else {                                                         // 得分：10 区偶尔搏，多数打 8 / 7 区
    const r = Math.random();
    if (r < .15) ty = rnd(258, 278);
    else if (r < .6) ty = rnd(232, 252);
    else ty = rnd(206, 228);
    const half = TRI_HALF * (TRI_Y1 - ty) / (TRI_Y1 - TRI_Y0);
    tx = rnd(-.55, .55) * half;
  }
  const dist = Math.max(90, ty - START_Y + (foe ? 5 : 0));
  return {
    x: clamp(tx + rnd(-2.7, 2.7), -AIM_X, AIM_X),
    power: clamp(powerOfDist(dist) + rnd(-6.2, 6.2), 5, 100),
  };
}
// ===================== 界面 =====================
let SEQ = 0;     // 每次打开都用一组独立的 id / 样式名，多个实例也不会互相踩
import {blip} from './pccommon.js';
import {grip} from './kitchen_touch.js';
const TAU=Math.PI*2;

// 直线滑行的精确离散刹停距离，沿路第一次碰到盘后不再猜测连续碰撞。
export function shuffleGuide(x,power,discs) {
  const v=speedOfPower(power),n=Math.ceil(v/(FRICTION*STEP));
  let y=START_Y+n*v*STEP-FRICTION*STEP*STEP*n*(n-1)/2;
  let blocked=false;
  for(const other of discs){
    const dx=other.x-x;
    if(Math.abs(dx)>2*DISC_R || other.y<=START_Y)continue;
    const at=Math.max(START_Y,other.y-Math.sqrt((2*DISC_R)**2-dx*dx));
    if(at<y){y=at;blocked=true;}
  }
  return {y,blocked,score:scoreOf(x,y),out:y>LANE_L};
}

export function openShuffle(opts = {}) {
  const onEnd = typeof opts.onEnd === 'function' ? opts.onEnd : null;
  const toast = typeof opts.toast === 'function' ? opts.toast : null;
  const uid = 'shfl' + (++SEQ);
  const ac = new AbortController();
  const signal = ac.signal;
  // ---- 样式（跟着遮罩一起插、一起删） ----
  const styleEl = document.createElement('style');
  styleEl.textContent = `
#${uid}{position:fixed;inset:0;z-index:80;display:flex;flex-direction:column;align-items:${opts.scene ? 'flex-end' : 'center'};justify-content:center;gap:10px;overflow:hidden;
  ${opts.scene ? 'padding-right:2vw;background:linear-gradient(90deg,rgba(0,0,0,0) 45%,rgba(3,7,14,.35));' : 'background:radial-gradient(130% 100% at 50% 0%,rgba(27,47,72,.82),rgba(3,7,14,.9));'}color:#f4efe6;user-select:none;touch-action:none;
  font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif;animation:${uid}fin .22s ease-out}
@keyframes ${uid}fin{from{opacity:0}to{opacity:1}}
#${uid} *{box-sizing:border-box}
#${uid} .head{flex:0 0 auto;text-align:center}
#${uid} .title{display:flex;align-items:center;justify-content:center;gap:9px;font-size:clamp(21px,4.4vh,33px);font-weight:900;letter-spacing:.16em; color:#fff4dc;text-shadow:0 2px 0 rgba(0,0,0,.4),0 0 32px rgba(255,186,90,.3)}
#${uid} .title svg{width:1.32em;height:.86em;filter:drop-shadow(0 2px 4px rgba(0,0,0,.4))}
#${uid} .title em{font-style:normal;color:#ffcf6a}
#${uid} .sub{margin-top:3px;font-size:11px;letter-spacing:.3em;color:rgba(244,239,230,.5)}
#${uid} .main{display:flex;align-items:center;gap:clamp(14px,2.4vw,32px);flex:0 0 auto}
#${uid} .stage{display:flex;flex-direction:column;gap:7px}
#${uid} canvas{display:block;border-radius:16px;touch-action:none;cursor:default; box-shadow:0 24px 60px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.07)}
#${uid} .power{display:flex;align-items:center;gap:9px}
#${uid} .ptrack{flex:1;height:9px;border-radius:5px;background:rgba(255,255,255,.1);box-shadow:inset 0 1px 3px rgba(0,0,0,.45);overflow:hidden}
#${uid} .ptrack i{display:block;height:100%;width:0;border-radius:5px;background:linear-gradient(90deg,#ffd166,#ff9f43)}
#${uid} .power.ai .ptrack i{background:linear-gradient(90deg,#8fd3ff,#3f9dff)}
#${uid} .power b{min-width:54px;text-align:right;font-size:11px;font-weight:600;letter-spacing:.06em;color:#ffcf6a;font-variant-numeric:tabular-nums}
#${uid} .power.ai b{color:#8fd3ff}
#${uid} .hint{min-height:13px;text-align:center;font-size:11px;letter-spacing:.05em;color:rgba(244,239,230,.46)}
#${uid} .side{width:clamp(158px,17vw,222px);padding:14px;border-radius:16px;background:rgba(10,16,28,.62); border:1px solid rgba(255,255,255,.14);backdrop-filter:blur(10px);box-shadow:0 20px 50px rgba(0,0,0,.4)}
#${uid} .round{text-align:center;font-size:12px;letter-spacing:.18em;color:rgba(244,239,230,.62)}
#${uid} .round b{font-size:17px;letter-spacing:0;color:#ffcf6a;margin:0 2px}
#${uid} .row{display:flex;align-items:center;gap:8px;margin-top:11px;padding:8px 9px;border-radius:11px;background:rgba(255,255,255,.045); border:1px solid transparent;transition:background .15s,border-color .15s}
#${uid} .row.on{background:rgba(255,207,106,.12);border-color:rgba(255,207,106,.4)}
#${uid} .row.ai.on{background:rgba(90,185,234,.14);border-color:rgba(90,185,234,.45)}
#${uid} .row .dot{flex:0 0 auto;width:15px;height:15px;border-radius:50%;box-shadow:inset 0 -2px 3px rgba(0,0,0,.25),inset 0 2px 3px rgba(255,255,255,.6)}
#${uid} .row.me .dot{background:radial-gradient(circle at 34% 30%,#fff7c2,#ffd23f 55%,#e39a16)}
#${uid} .row.ai .dot{background:radial-gradient(circle at 34% 30%,#e6f8ff,#63c7f5 55%,#2a78ad)}
#${uid} .row .nm{font-size:13px;color:rgba(244,239,230,.78)}
#${uid} .row .val{margin-left:auto;font-size:22px;font-weight:900;color:#fff4dc;font-variant-numeric:tabular-nums}
#${uid} .row .pips{font-size:9px;letter-spacing:1px;color:rgba(255,255,255,.42)}
#${uid} .turn{margin-top:12px;text-align:center;font-size:12px;letter-spacing:.14em;color:rgba(244,239,230,.55)}
#${uid} .rule{margin-top:12px;padding-top:10px;border-top:1px solid rgba(255,255,255,.09);font-size:11px;line-height:1.8;color:rgba(244,239,230,.42)}
#${uid} .rule b{color:#ffcf6a}
#${uid} .rule .bad{color:#ff8a7a}
#${uid} .foot{position:absolute;right:14px;bottom:10px;text-align:right;font-size:11px;letter-spacing:.12em;color:rgba(244,239,230,.32)}
#${uid} .end{position:absolute;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;background:rgba(3,8,16,.55);backdrop-filter:blur(3px)}
#${uid} .end[hidden]{display:none}
#${uid} .card{position:relative;width:min(430px,88vw);padding:24px 26px 20px;border-radius:20px;overflow:hidden;text-align:center;color:#5a3a1d; background:linear-gradient(180deg,#fff9ec,#ffeac4);border:1px solid #fff;box-shadow:0 30px 80px rgba(0,0,0,.55)}
#${uid} .card:before{content:'';position:absolute;left:0;right:0;top:0;height:6px;background:linear-gradient(90deg,#ffd23f,#ff9f43,#5ab9ea)}
#${uid} .res{font-size:clamp(26px,4.4vh,34px);font-weight:900;letter-spacing:.14em;color:#7a4a1e}
#${uid} .subt{margin-top:2px;font-size:12px;letter-spacing:.04em;color:rgba(90,58,29,.6)}
#${uid} .score{display:flex;align-items:baseline;justify-content:center;gap:12px;margin-top:8px}
#${uid} .score .me{color:#a86b12;font-size:14px}
#${uid} .score .ai{color:#2a78ad;font-size:14px}
#${uid} .score b{font-size:clamp(30px,5vh,42px);font-weight:900;font-variant-numeric:tabular-nums;margin:0 2px}
#${uid} .score em{font-style:normal;font-size:22px;color:#c4a06a}
#${uid} .rounds{margin-top:12px;padding-top:9px;border-top:1px dashed rgba(122,74,30,.3);font-size:12px;line-height:1.9;color:rgba(90,58,29,.62)}
#${uid} .rounds div{display:flex;justify-content:center;gap:10px}
#${uid} .rounds b{color:#7a4a1e;font-variant-numeric:tabular-nums}
#${uid} .btns{display:flex;gap:10px;margin-top:16px}
#${uid} .btns button{flex:1;border:0;border-radius:12px;padding:12px 8px;font:inherit;font-size:15px;font-weight:800;letter-spacing:.1em;cursor:pointer;transition:transform .12s,box-shadow .12s}
#${uid} .again{background:linear-gradient(180deg,#ffd95e,#f5a623);color:#5a3208;box-shadow:0 5px 0 #c47c0d}
#${uid} .leave{background:#f0e2c6;color:#7a5a34;box-shadow:0 5px 0 #cfb28a}
#${uid} .btns button:hover{transform:translateY(-1px)}
#${uid} .btns button:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.25)}
@media (max-height:660px){#${uid} .rule,#${uid} .sub{display:none}}
@media (max-width:720px){#${uid} .side{width:148px;padding:10px}#${uid} .row .val{font-size:18px}}
`;
  document.head.appendChild(styleEl);
  // ---- 遮罩和界面 ----
  const root = document.createElement('div');
  root.id = uid;
  root.innerHTML = `
<div class="head">
  <div class="title"><svg viewBox="0 0 54 34" aria-hidden="true"><path d="M5 21h44l-5 7H10z" fill="#ffd166"/><rect x="15" y="13" width="24" height="8" rx="2" fill="#fff3d6"/><rect x="19" y="7" width="5" height="6" rx="1" fill="#ff9f43"/><rect x="28" y="9" width="4" height="4" rx="1" fill="#ff9f43"/><circle cx="12" cy="17" r="1.6" fill="#5ab9ea"/><circle cx="42" cy="17" r="1.6" fill="#5ab9ea"/><path d="M2 30q4-2.5 8 0t8 0 8 0 8 0 8 0 8 0" stroke="#8fd3ff" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg><span>沙狐球</span><em>·</em><span>鼓浪屿号</span></div>
  <div class="sub">邮轮甲板 · 三回合 · 每回合各 4 个盘</div>
</div>
<div class="main">
  <div class="stage">
    <canvas></canvas>
    <div class="power"><div class="ptrack"><i></i></div><b>力度 0</b></div>
    <div class="hint">鼠标或 ← → 选位，按住左键或空格看落点，松开推盘</div>
  </div>
  <aside class="side">
    <div class="round">第 <b>1</b> / 3 回合</div>
    <div class="row me"><i class="dot"></i><span class="nm">我</span><span class="val">0</span><span class="pips">●●●●</span></div>
    <div class="row ai"><i class="dot"></i><span class="nm">电脑</span><span class="val">0</span><span class="pips">●●●●</span></div>
    <div class="turn">轮到你推</div>
    <div class="rule">三角区：<b>10</b> / <b>8</b> / <b>7</b> 分<br>靠近这头的 <span class="bad">−10</span> 要躲开<br>三回合累计，分高者赢</div>
  </aside>
</div>
<div class="foot">Esc 离开</div>
<div class="end" hidden>
  <div class="card">
    <div class="res">你赢了！</div>
    <div class="subt"></div>
    <div class="score"><span class="me">我 <b>0</b></span><em>:</em><span class="ai"><b>0</b> 电脑</span></div>
    <div class="rounds"></div>
    <div class="btns"><button class="again" type="button">再来一局</button><button class="leave" type="button">离开</button></div>
  </div>
</div>`;
  document.body.appendChild(root);
  try {if (document.pointerLockElement) document.exitPointerLock();} catch (e) { /* 进游戏前把锁定鼠标放开 */ }
  const q = s => root.querySelector(s);
  const cv = q('canvas'), ctx = cv.getContext('2d');
  const headEl = q('.head'), sideEl = q('.side');
  const u = {round: q('.round b'), meVal: q('.row.me .val'), aiVal: q('.row.ai .val'), meRow: q('.row.me'), aiRow: q('.row.ai'),
    mePips: q('.row.me .pips'), aiPips: q('.row.ai .pips'), turn: q('.turn'), hint: q('.hint'), powerBox: q('.power'), powerFill: q('.ptrack i'), powerTxt: q('.power b'),
    end: q('.end'), res: q('.res'), subt: q('.subt'), scoreMe: q('.score .me b'), scoreAi: q('.score .ai b'), rounds: q('.rounds')};
  // ---- 画布布局：球道竖着放，宽高比 1:3；周围留一圈深色甲板 ----
  const LAY = {cw: 0, ch: 0, scale: 1, x: 0, y: 0, w: 0, h: 0}, deco = {grain: []};
  const px = wx => LAY.x + (wx + LANE_W / 2) * LAY.scale, py = wy => LAY.y + (LANE_L - wy) * LAY.scale;
  function fit() {
    const vw = window.innerWidth || 800, vh = window.innerHeight || 600;
    const headH = headEl.offsetHeight || 60, sideW = sideEl.offsetWidth || 190;
    const gap = Math.max(14, Math.min(32, vw * .02));
    const availH = Math.max(320, vh - headH - 44 - 52);           // 下面留力度条 / 提示 / 脚注
    const availW = Math.max(210, vw - sideW - gap * 2 - 30);
    const ASPECT = 158 / 328;                                     // 球道 100×300，再加两边和上下的甲板
    const ch = Math.max(330, Math.min(availH, availW / ASPECT));
    const cw = Math.round(ch * ASPECT);
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    LAY.cw = cw; LAY.ch = ch; LAY.scale = Math.min(cw / 158, ch / 328);
    LAY.w = LANE_W * LAY.scale; LAY.h = LANE_L * LAY.scale; LAY.x = (cw - LAY.w) / 2;
    LAY.y = (ch - LAY.h) * 10 / 28;                                 // 上甲板窄一点、下甲板宽一点
    deco.grain = [];
    for (let i = 0; i < 30; i++) deco.grain.push({x: Math.random(), y: Math.random(), dx: (Math.random() - .5) * .03,
      len: .05 + Math.random() * .2, a: .05 + Math.random() * .1});
  }
  // ---- 游戏状态 ----
  const CON = [];                                                  // 结束时的彩纸
  const fresh = () => ({round: 1, turn: 'me', phase: 'aim', left: {me: 4, ai: 4}, total: {me: 0, ai: 0}, discs: [],
    aimX: 0, aiAimX: 0, power: 0, chargeDir: 1, msg: null, phaseT: 0, aiPlan: null, aiT: 0, acc: 0, restT: 0, fx: [], history: []});
  let S = fresh();
  let raf = 0, closed = false, resultSent = false, last = performance.now(), tNow = 0, hudDirty = true;
  // ---- 右侧记分牌 / 力度条 ----
  function syncHud() {
    u.round.textContent = S.round;
    u.meVal.textContent = num(S.total.me);
    u.aiVal.textContent = num(S.total.ai);
    u.mePips.textContent = '●●●●'.slice(0, S.left.me) + '○○○○'.slice(0, 4 - S.left.me);
    u.aiPips.textContent = '●●●●'.slice(0, S.left.ai) + '○○○○'.slice(0, 4 - S.left.ai);
    u.meRow.classList.toggle('on', (S.phase === 'aim' || S.phase === 'charge') && S.turn === 'me');
    u.aiRow.classList.toggle('on', S.phase === 'aiAim' || S.phase === 'aiCharge');
    u.turn.textContent = S.phase === 'aim' ? '轮到你推' : S.phase === 'charge' ? '蓄力中…'
      : S.phase === 'aiAim' ? '电脑在选起点…' : S.phase === 'aiCharge' ? '电脑在蓄力…'
      : S.phase === 'fly' ? '等盘停下来…' : S.phase === 'roundEnd' ? '本回合结算' : '本局结束';
    u.hint.textContent = S.phase === 'aim' ? '移动鼠标选起点 · 按住左键蓄力 · 松开推出'
      : S.phase === 'charge' ? '圆环预判停位或首次碰撞 · 松手推盘'
      : (S.phase === 'aiAim' || S.phase === 'aiCharge') ? '电脑正在选起点和力度……'
      : S.phase === 'fly' ? '盘在滑，等它停下来' : S.phase === 'roundEnd' ? '三回合累计，分高者赢'
      : '点「再来一局」或「离开」';
    cv.style.cursor = S.phase === 'aim' ? 'ew-resize' : S.phase === 'charge' ? 'grabbing' : 'default';
  }
  function syncPower() {
    const p = Math.round(S.power);
    u.powerFill.style.width = p + '%';
    const t = '力度 ' + p;
    if (u.powerTxt.textContent !== t) u.powerTxt.textContent = t;
    u.powerBox.classList.toggle('ai', S.turn === 'ai' && (S.phase === 'aiAim' || S.phase === 'aiCharge'));
  }
  // ---- 一回合 / 一局的流程 ----
  function startGame() {
    S = fresh();
    resultSent = false;
    S.msg = {title: '第 1 回合', sub: '你先推', age: 0, life: 1.7};
    CON.length = 0;
    u.end.hidden = true;
    hudDirty = true;
  }
  function newRound() {
    S.discs = []; S.left = {me: 4, ai: 4}; S.turn = 'me'; S.phase = 'aim'; S.aimX = 0; S.power = 0;
    S.aiPlan = null; S.phaseT = 0; S.acc = 0; S.restT = 0;
    S.msg = {title: `第 ${S.round} 回合`, sub: '你先推', age: 0, life: 1.5};
    hudDirty = true;
  }
  const outFx = d => S.fx.push({x: clamp(d.x, -LANE_W / 2, LANE_W / 2), y: clamp(d.y, 0, LANE_L),
    txt: '出界', col: d.side === 'me' ? '#ffd166' : '#8fd3ff', t: 0, life: .9});
  function launch(side, aimX) {
    S.left[side]--;
    aimX = clamp(aimX, -AIM_X, AIM_X);
    // 上一杆如果正好停在发球点，错开一点再放，免得新盘和旧盘叠在一起
    for (let k = 0; k < 12 && S.discs.some(d => Math.hypot(d.x - aimX, d.y - START_Y) < DISC_R * 2 + .4); k++)
      aimX = clamp(aimX + (k % 2 ? 1 : -1) * (DISC_R * 2 + .6) * (1 + (k >> 1)), -AIM_X, AIM_X);
    S.stroke={time:tNow,x:aimX,power:S.power};
    S.moving={side, x: aimX, y: START_Y, vx: 0, vy: speedOfPower(S.power)};
    S.discs.push(S.moving);blip(340+S.power*1.6,.1,'triangle',.055);
    S.phase = 'fly'; S.power = 0; S.acc = 0; S.restT = 0; S.msg = null;
    hudDirty = true;
  }
  function endThrow() {
    S.acc = 0; S.restT = 0;
    if(S.moving&&S.discs.includes(S.moving)){
      const d=S.moving, pts=scoreOf(d.x,d.y);
      if(pts>0){S.cheer=tNow;blip(520+pts*28,.17,'sine',.05);}
      else blip(178,.1,'triangle',.04);
    }
    S.moving=null;
    if (!S.left.me && !S.left.ai) {scoreRound(); return;}
    S.turn = S.turn === 'me' ? 'ai' : 'me';
    if (S.turn === 'ai') {
      S.aiPlan = planAI(S.discs);
      S.aiAimX = S.aiPlan.x; S.power = 0; S.phase = 'aiAim'; S.aiT = rnd(.55, .95);
    } else {S.phase = 'aim'; S.power = 0;}
    hudDirty = true;
  }
  function scoreRound() {
    let me = 0, ai = 0;
    for (const d of S.discs) {const s = scoreOf(d.x, d.y); if (d.side === 'me') me += s; else ai += s;}
    S.total.me += me; S.total.ai += ai;
    S.history.push({r: S.round, me, ai});
    S.phase = 'roundEnd'; S.phaseT = 2.4; S.power = 0;
    S.msg = {title: `第 ${S.round} 回合结束`, sub: `你 ${fmt(me)} · 电脑 ${fmt(ai)}`, age: 0, life: 2.3};
    hudDirty = true;
  }
  function finishGame() {
    const win = S.total.me > S.total.ai, tie = S.total.me === S.total.ai;
    S.phase = 'over'; S.power = 0; u.end.hidden = false;
    u.res.textContent = win ? '你赢了！' : '再接再厉';
    u.subt.textContent = win ? '鼓浪屿号的甲板上，这一局是你的。' : tie ? '打平了，再来一局分个胜负。' : '电脑今天手感不错，再来一局。';
    u.scoreMe.textContent = num(S.total.me); u.scoreAi.textContent = num(S.total.ai);
    u.rounds.innerHTML = S.history.map(h => `<div><span>第 ${h.r} 回合</span><b>${fmt(h.me)}</b><span>:</span><b>${fmt(h.ai)}</b></div>`).join('') + `<div>${miniBill(miniResult('shuffle', S.total.me))}</div><div>票价 ¥10 · 获胜奖金最高 ¥40</div>`;
    if (win) {const cols = ['#ffd23f', '#ff9f43', '#5ab9ea', '#fff4dc', '#ff7a6b'];
      for (let i = 0; i < 42; i++) CON.push({x: Math.random() * LAY.cw, y: Math.random() * LAY.ch * .45, vx: (Math.random() - .5) * 50,
        vy: 70 + Math.random() * 100, r: 2 + Math.random() * 4, a: Math.random() * 6, va: (Math.random() - .5) * 7, c: cols[i % 5]});}
    hudDirty = true;
    if (toast) {try {toast(win ? '你赢了！' : '再接再厉', `沙狐球 · 你 ${S.total.me} : ${S.total.ai} 电脑`);} catch (e) {}}
    resultSent = true;                                             // 一局打完只回调一次，之后再离开 / Esc 不重复回调
    if (onEnd) {try {onEnd({win, me: S.total.me, ai: S.total.ai});} catch (e) {}}
  }
  // ---- 每帧更新（固定步长物理） ----
  function update(dt) {
    if (S.msg) {S.msg.age += dt; if (S.msg.age >= S.msg.life) S.msg = null;}
    for (let i = S.fx.length - 1; i >= 0; i--) {S.fx[i].t += dt; if (S.fx[i].t >= S.fx[i].life) S.fx.splice(i, 1);}
    if (S.phase === 'charge') {
      S.power += S.chargeDir * CHARGE_SPEED * dt;
      if (S.power >= 100) {S.power = 100; S.chargeDir = -1;}
      if (S.power <= 0) {S.power = 0; S.chargeDir = 1;}
    } else if (S.phase === 'aiAim') {
      S.aiT -= dt;
      if (S.aiT <= 0) {S.phase = 'aiCharge'; S.aiT = .42; S.power = 0; hudDirty = true;}
    } else if (S.phase === 'aiCharge') {
      S.aiT -= dt;
      S.power = S.aiPlan.power * clamp(1 - S.aiT / .42, 0, 1);
      if (S.aiT <= 0) {S.power = S.aiPlan.power; launch('ai', S.aiAimX);}
    } else if (S.phase === 'fly') {
      S.acc += Math.min(dt, .05);                                  // 一帧最多补 0.05 秒，卡顿不会追帧追飞
      let n = 0;
      while (S.acc >= STEP && n < 10) {stepWorld(S.discs, STEP, outFx); S.acc -= STEP; n++;}
      if (n >= 10) S.acc = 0;
      if (S.discs.every(d => !d.vx && !d.vy)) {S.restT += dt; if (S.restT >= .22) endThrow();} else S.restT = 0;
    } else if (S.phase === 'roundEnd') {
      S.phaseT -= dt;
      if (S.phaseT <= 0) {if (S.round >= 3) finishGame(); else {S.round++; newRound();}}
    } else if (S.phase === 'over') {
      for (const c of CON) {
        c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt;
        if (c.y > LAY.ch + 12) {c.y = -12; c.x = Math.random() * LAY.cw;}
      }
    }
  }
  // ---- 画：甲板、球道、得分区、盘、瞄准 ----
  function rr(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function drawDeck() {
    const {cw, ch, scale} = LAY;
    if (ART.bg_deck) {   // 柚木甲板底图：原图木条是横的，转 90° 顺着球道方向
      const im = ART.bg_deck, sc = Math.max(ch / im.width, cw / im.height);
      ctx.save(); ctx.translate(cw / 2, ch / 2); ctx.rotate(Math.PI / 2); ctx.drawImage(im, -im.width * sc / 2, -im.height * sc / 2, im.width * sc, im.height * sc); ctx.restore();
      ctx.fillStyle = 'rgba(20,12,6,.18)'; ctx.fillRect(0, 0, cw, ch);
    } else {
    const g = ctx.createLinearGradient(0, 0, cw, ch);
    g.addColorStop(0, '#4b3627'); g.addColorStop(.5, '#3a281c'); g.addColorStop(1, '#231710');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    const pw = Math.max(12, scale * 11);                           // 甲板深色木条（顺着球道方向）
    for (let i = 0, x = -pw; x < cw + pw; i++, x += pw) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.08)';
      ctx.fillRect(x, 0, pw, ch);
      ctx.fillStyle = 'rgba(0,0,0,.24)'; ctx.fillRect(x, 0, Math.max(1, scale * .6), ch);
      const jy = (i * 73) % Math.max(40, ch * .4);
      ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(x, jy, pw, Math.max(1, scale * .5));
    }
    }
    const vg = ctx.createRadialGradient(cw / 2, ch * .42, Math.min(cw, ch) * .12, cw / 2, ch * .5, Math.max(cw, ch) * .78);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = 'rgba(221,180,116,.4)'; ctx.lineWidth = Math.max(1, scale * .7);   // 球道外一圈黄铜边
    ctx.strokeRect(LAY.x - scale * 2.4, LAY.y - scale * 2.4, LAY.w + scale * 4.8, LAY.h + scale * 4.8);
  }
  function drawLane() {
    const {x, y, w, h, scale} = LAY;
    if (ART.bg_lane) {   // 枫木球道底图：只取图里的木板那一块，贴满球道（得分区、数字照旧用代码画在上面）
      const im = ART.bg_lane, [sx, sy, sw, sh] = LANE_SRC;
      ctx.drawImage(im, sx * im.width, sy * im.height, sw * im.width, sh * im.height, x, y, w, h);
      ctx.fillStyle = 'rgba(146,96,38,.1)'; ctx.fillRect(x, py(6), w, py(0) - py(6));
      return;
    }
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#e2c48a'); g.addColorStop(.3, '#f8e9c4'); g.addColorStop(.65, '#f2dcae'); g.addColorStop(1, '#dfbf85');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    for (let i = 0; i < 6; i++) {                                 // 浅色球道木纹板
      if (i % 2) {ctx.fillStyle = 'rgba(255,250,232,.18)'; ctx.fillRect(x + i * w / 6, y, w / 6, h);}
      ctx.strokeStyle = 'rgba(160,118,62,.22)'; ctx.lineWidth = Math.max(1, scale * .35);
      ctx.beginPath(); ctx.moveTo(x + i * w / 6, y); ctx.lineTo(x + i * w / 6, y + h); ctx.stroke();
    }
    for (const gr of deco.grain) {                                // 细木纹
      ctx.strokeStyle = `rgba(150,104,52,${gr.a})`; ctx.lineWidth = Math.max(.6, scale * .18);
      ctx.beginPath(); ctx.moveTo(x + gr.x * w, y + gr.y * h);
      ctx.quadraticCurveTo(x + (gr.x + gr.dx) * w, y + (gr.y + gr.len / 2) * h, x + (gr.x + gr.dx * 2) * w, y + (gr.y + gr.len) * h);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(146,96,38,.1)'; ctx.fillRect(x, py(6), w, py(0) - py(6));   // 近端发球区
    ctx.strokeStyle = 'rgba(95,62,28,.75)'; ctx.lineWidth = Math.max(1.5, scale * .8);
    ctx.strokeRect(x + .8, y + .8, w - 1.6, h - 1.6);
    ctx.strokeStyle = 'rgba(255,252,235,.5)'; ctx.lineWidth = 1;
    ctx.strokeRect(x + 2.6, y + 2.6, w - 5.2, h - 5.2);
  }
  function drawZones() {
    const {x, w, scale} = LAY;
    const ky = py(KIT_Y1), kh = py(KIT_Y0) - py(KIT_Y1);          // −10 横条
    ctx.fillStyle = 'rgba(205,92,74,.32)'; ctx.fillRect(x, ky, w, kh);
    ctx.save(); ctx.beginPath(); ctx.rect(x, ky, w, kh); ctx.clip();
    ctx.strokeStyle = 'rgba(255,235,225,.2)'; ctx.lineWidth = Math.max(2, scale * 1.4);
    for (let sx = x - kh; sx < x + w + kh; sx += Math.max(11, scale * 5.5)) {
      ctx.beginPath(); ctx.moveTo(sx, ky + kh); ctx.lineTo(sx + kh, ky); ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(116,30,22,.85)'; ctx.font = `900 ${Math.max(11, scale * 7.4)}px "Microsoft YaHei",sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('−10', x + w / 2, ky + kh / 2);
    const tri = () => {ctx.beginPath(); ctx.moveTo(px(-TRI_HALF), py(TRI_Y0)); ctx.lineTo(px(TRI_HALF), py(TRI_Y0));
      ctx.lineTo(px(0), py(TRI_Y1)); ctx.closePath();};
    tri(); ctx.save(); ctx.clip();                                 // 三角形里按远近分三档
    ctx.fillStyle = 'rgba(255,248,222,.6)'; ctx.fillRect(x, py(Z7_Y), w, py(TRI_Y0) - py(Z7_Y));
    ctx.fillStyle = 'rgba(255,224,146,.55)'; ctx.fillRect(x, py(Z8_Y), w, py(Z7_Y) - py(Z8_Y));
    ctx.fillStyle = 'rgba(255,196,88,.6)'; ctx.fillRect(x, py(TRI_Y1), w, py(Z8_Y) - py(TRI_Y1));
    ctx.restore();
    tri(); ctx.strokeStyle = 'rgba(126,82,32,.72)'; ctx.lineWidth = Math.max(1.2, scale * .7); ctx.stroke();
    ctx.strokeStyle = 'rgba(142,95,40,.5)'; ctx.lineWidth = Math.max(1, scale * .5);
    for (const yy of [Z7_Y, Z8_Y]) {
      const hw = TRI_HALF * (TRI_Y1 - yy) / (TRI_Y1 - TRI_Y0);
      ctx.beginPath(); ctx.moveTo(px(-hw), py(yy)); ctx.lineTo(px(hw), py(yy)); ctx.stroke();
    }
    const label = (txt, wy, col, fs) => {ctx.fillStyle = col; ctx.font = `900 ${Math.max(12, scale * fs)}px "Microsoft YaHei",sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x + w / 2, py(wy));};
    label('7', 210, 'rgba(122,76,26,.9)', 8);
    label('8', 240, 'rgba(118,71,22,.95)', 8);
    label('10', 269, 'rgba(112,62,16,.98)', 6.8);
  }
  function drawDisc(d, alpha) {
    const cxp = px(d.x), cyp = py(d.y), r = DISC_R * LAY.scale, me = d.side === 'me';
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.fillStyle = 'rgba(60,32,8,.3)'; ctx.beginPath();
    ctx.ellipse(cxp + r * .18, cyp + r * .28, r * 1.02, r * .9, 0, 0, 7); ctx.fill();
    const im = ART[me ? 'puck_yellow' : 'puck_blue'];
    if (im) {   // 圆盘插画：滑动时跟着走过的路转一点，看得出在滑
      const s = r * 2.12, k = s / Math.max(im.width, im.height);
      ctx.save(); ctx.translate(cxp, cyp); ctx.rotate((d.x * .9 + d.y * .35) * .06 * (me ? 1 : -1)); ctx.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k); ctx.restore();
      ctx.globalAlpha = 1; return;
    }
    const g = ctx.createRadialGradient(cxp - r * .35, cyp - r * .38, r * .12, cxp, cyp, r * 1.05);
    if (me) {g.addColorStop(0, '#fffbe0'); g.addColorStop(.42, '#ffd84a'); g.addColorStop(.82, '#f2a91c'); g.addColorStop(1, '#c87f0e');}
    else {g.addColorStop(0, '#f0fbff'); g.addColorStop(.42, '#6ecbf7'); g.addColorStop(.82, '#2f8fc9'); g.addColorStop(1, '#1b5f8e');}
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cxp, cyp, r, 0, 7); ctx.fill();
    ctx.strokeStyle = me ? 'rgba(140,86,10,.85)' : 'rgba(16,74,112,.9)';
    ctx.lineWidth = Math.max(1, r * .13); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = Math.max(1, r * .11);
    ctx.beginPath(); ctx.arc(cxp, cyp, r * .6, 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath();
    ctx.ellipse(cxp - r * .32, cyp - r * .4, r * .24, r * .15, -.6, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  function drawAim() {
    if (!(S.phase === 'aim' || S.phase === 'charge' || S.phase === 'aiAim' || S.phase === 'aiCharge')) return;
    const aiTurn = S.phase === 'aiAim' || S.phase === 'aiCharge', aimX = aiTurn ? S.aiAimX : S.aimX;
    const me = S.turn === 'me', cxp = px(aimX), cyp = py(START_Y), r = DISC_R * LAY.scale;
    if(me && S.phase==='charge'){
      const preview=shuffleGuide(aimX,S.power,S.discs);
      const ty=py(Math.min(LANE_L,preview.y)), col=preview.blocked?'#b4ebff':preview.out||preview.score<0?'#ff746a':preview.score?'#9ff59d':'#fff2b5';
      ctx.save();ctx.strokeStyle=col;ctx.lineWidth=2.5;
      ctx.beginPath();ctx.moveTo(cxp,cyp);ctx.lineTo(cxp,ty);ctx.stroke();
      ctx.beginPath();ctx.arc(cxp,ty,r*1.15,0,TAU);ctx.fillStyle='#1c324a8a';ctx.fill();ctx.stroke();
      const text=preview.blocked?'先碰盘':preview.out?'会出界':preview.score?preview.score+' 分':'预计停位';
      const x=clamp(cxp,36,LAY.cw-36),y=clamp(ty-28,15,LAY.ch-90);
      ctx.fillStyle='#152939';rr(x-34,y-11,68,22,8);ctx.fill();
      ctx.fillStyle=col;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 12px "Microsoft YaHei"';ctx.fillText(text,x,y);ctx.restore();
    }
    ctx.save(); ctx.setLineDash([Math.max(3, r * .45), Math.max(5, r * .7)]);   // 固定朝正前方的瞄准线
    ctx.strokeStyle = me ? 'rgba(255,225,150,.3)' : 'rgba(160,220,255,.3)';
    ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cxp, cyp - r); ctx.lineTo(cxp, py(LANE_L)); ctx.stroke(); ctx.restore();
    const glow = ctx.createRadialGradient(cxp, cyp, r * .3, cxp, cyp, r * 3.2);  // 起点光晕
    glow.addColorStop(0, me ? 'rgba(255,214,90,.34)' : 'rgba(90,190,255,.3)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cxp, cyp, r * 3.2, 0, 7); ctx.fill();
    const pull = (S.phase === 'charge' || S.phase === 'aiCharge') ? S.power / 100 * 7 * LAY.scale : 0;
    const c0 = cyp + r * 1.15 + pull;                              // 球杆：蓄力越满，往后拉得越多
    ctx.strokeStyle = '#8a5a2b'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(3, r * .5);
    ctx.beginPath(); ctx.moveTo(cxp, c0); ctx.lineTo(cxp, c0 + Math.max(18, r * 3.4)); ctx.stroke();
    ctx.strokeStyle = '#d9b06a'; ctx.lineWidth = Math.max(2, r * .3);
    ctx.beginPath(); ctx.moveTo(cxp, c0 + Math.max(9, r * 2)); ctx.lineTo(cxp, c0 + Math.max(18, r * 3.4)); ctx.stroke();
    ctx.lineCap = 'butt';
    if(me)grip(ctx,cxp+3,c0+13,18*LAY.scale,.99);
    drawDisc({side: S.turn, x: aimX, y: START_Y}, .8);
    ctx.save(); ctx.setLineDash([4, 4]);
    ctx.strokeStyle = me ? 'rgba(255,225,120,.9)' : 'rgba(140,215,255,.9)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cxp, cyp, r * 1.6 + Math.sin(tNow * 4) * r * .06, 0, 7); ctx.stroke(); ctx.restore();
    ctx.fillStyle = me ? 'rgba(255,225,140,.95)' : 'rgba(150,220,255,.95)';
    ctx.font = `700 ${Math.max(10, LAY.scale * 5.2)}px "Microsoft YaHei",sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText(me ? '你' : '电脑', cxp, cyp - r * 1.9);
  }
  function drawFx() {
    for (const f of S.fx) {
      ctx.globalAlpha = Math.max(0, 1 - f.t / f.life);
      ctx.fillStyle = f.col; ctx.font = `800 ${Math.max(12, LAY.scale * 5.6)}px "Microsoft YaHei",sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(f.txt, px(f.x), py(f.y) - f.t * LAY.scale * 16);
    }
    ctx.globalAlpha = 1;
  }
  function drawBadges() {                                          // 回合结算时在每个盘旁边标得分
    if (S.phase !== 'roundEnd') return;
    for (const d of S.discs) {
      const sc = scoreOf(d.x, d.y); if (!sc) continue;
      const txt = (sc > 0 ? '+' : '−') + Math.abs(sc);
      const cxp = px(d.x), cyp = py(d.y) - DISC_R * LAY.scale - Math.max(10, LAY.scale * 4.4);
      ctx.font = `900 ${Math.max(10, LAY.scale * 4.6)}px "Microsoft YaHei",sans-serif`;
      const bw = ctx.measureText(txt).width + 12;
      rr(cxp - bw / 2, cyp - 9, bw, 18, 9);
      ctx.fillStyle = sc > 0 ? (d.side === 'me' ? 'rgba(224,150,16,.95)' : 'rgba(45,140,198,.95)') : 'rgba(188,64,50,.95)';
      ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, cxp, cyp);
    }
  }
  function drawMsg() {
    if (!S.msg) return;
    const m = S.msg, a = Math.min(1, m.age / .16, (m.life - m.age) / .28);
    if (a <= 0) return;
    const f1 = `900 ${Math.max(15, LAY.scale * 8)}px "Microsoft YaHei",sans-serif`;
    const f2 = `600 ${Math.max(11, LAY.scale * 5)}px "Microsoft YaHei",sans-serif`;
    ctx.font = f1; const w1 = ctx.measureText(m.title).width;
    let w2 = 0; if (m.sub) {ctx.font = f2; w2 = ctx.measureText(m.sub).width;}
    const bw = Math.max(w1, w2) + Math.max(36, LAY.scale * 20), bh = m.sub ? Math.max(56, LAY.scale * 25) : Math.max(38, LAY.scale * 17);
    const cxp = LAY.x + LAY.w / 2, cyp = LAY.y + LAY.h * .6;      // 放在空着的球道中段，别盖住得分区
    ctx.save(); ctx.globalAlpha = a;
    rr(cxp - bw / 2, cyp - bh / 2, bw, bh, 12);
    ctx.fillStyle = 'rgba(22,15,10,.84)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,207,106,.5)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = f1; ctx.fillStyle = '#fff3d6'; ctx.fillText(m.title, cxp, cyp - (m.sub ? bh * .16 : 0));
    if (m.sub) {ctx.font = f2; ctx.fillStyle = '#ffcf6a'; ctx.fillText(m.sub, cxp, cyp + bh * .24);}
    ctx.restore();
  }
  function drawConfetti() {
    if (ART.flag) {   // 结算时球道两头挂一串三角彩旗，跟着海风轻轻晃
      const im = ART.flag, fw = Math.max(26, LAY.scale * 12), fh = fw * im.height / im.width, t = performance.now() / 1000;
      for (let i = 0; i < 5; i++) {const fx = LAY.x + LAY.w * (i + .5) / 5, fy = LAY.y - fh * .2;
        ctx.save(); ctx.translate(fx, fy); ctx.rotate(Math.sin(t * 2.2 + i * 1.3) * .12); ctx.drawImage(im, -fw / 2, 0, fw, fh); ctx.restore();}
    }
    for (const c of CON) {
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a); ctx.fillStyle = c.c;
      ctx.fillRect(-c.r / 2, -c.r, c.r, c.r * 2); ctx.restore();
    }
  }
  function spectators(){
    const cheering=tNow-(S.cheer??-10)<1.15, u=LAY.scale;
    for(let i=0;i<6;i++){
      const side=i%2===0?1:-1, lane=side===1?LAY.x*.48:LAY.cw-LAY.x*.48;
      const bounce=cheering?Math.abs(Math.sin(9*tNow+i))*4:Math.sin(2*tNow+i);
      ctx.save();ctx.translate(lane,LAY.ch*(.26+.165*Math.floor(i/2))+u*bounce);
      ctx.scale(side*u,u);ctx.rotate(-.12);
      const coat=['#f59057','#50a89f','#f8ce56','#588fc6','#d57662','#79b2cf'][i];
      ctx.lineCap='round';ctx.strokeStyle='#462d25';ctx.lineWidth=1.2;
      const oval=(x,y,rx,ry,c)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fillStyle=c;ctx.fill();ctx.stroke();};
      oval(0,7,9,10,coat);
      for(const s of [-1,1]){
        const x=9*s+2,y=cheering?-10+bounce:5;
        ctx.strokeStyle=coat;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(5*s,9);ctx.lineTo(x,y);ctx.stroke();
        ctx.strokeStyle='#462d25';ctx.lineWidth=.7;oval(x,y,2.4,2.4,'#ffcca4');
      }
      oval(1,-3,8.5,9,'#492e25');oval(2,-2,7.5,7.4,'#ffce9e');
      for(const x of [1,6])oval(x,-3,.56,.87,'#30252b');
      ctx.beginPath();ctx.arc(3,.1,2,0,Math.PI);ctx.stroke();
      oval(1,-10,9.2,3.2,coat);ctx.restore();
    }
    if(S.stroke&&S.phase==='fly'){
      const t=(tNow-S.stroke.time)/.22;
      if(t<1){
        const x=px(S.stroke.x),y=py(START_Y)+u*(8+S.stroke.power*.07-22*Math.sin(t*Math.PI*.7));
        ctx.save();ctx.globalAlpha=1-t*t;ctx.lineWidth=u*2.8;ctx.strokeStyle='#ffdc92';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+u*29);ctx.stroke();
        grip(ctx,x+3,y+14,18*u,.99);ctx.restore();
      }
    }
  }
  function draw() {
    ctx.clearRect(0, 0, LAY.cw, LAY.ch);
    drawDeck(); drawLane(); drawZones();spectators();
    const ds = S.discs.slice().sort((a, b) => b.y - a.y);
    for (const d of ds) drawDisc(d, 1);
    if(S.moving && S.phase==='fly' && S.discs.includes(S.moving)){
      const d=S.moving;ctx.save();ctx.strokeStyle='#fff4c18a';ctx.lineWidth=4;
      ctx.beginPath();ctx.moveTo(px(d.x),py(d.y));ctx.lineTo(px(d.x-d.vx*.095),py(d.y-d.vy*.095));ctx.stroke();ctx.restore();
    }
    drawAim(); drawBadges(); drawFx(); if(S.phase!=='charge')drawMsg();
    if (S.phase === 'over') drawConfetti();
  }
  // ---- 输入 ----
  const ptr = {id: null};
  const setAim = e => {
    if (S.phase !== 'aim' || S.turn !== 'me') return;
    const rect = cv.getBoundingClientRect();
    if (!rect.width) return;
    const sx = (e.clientX - rect.left) * LAY.cw / rect.width;
    S.aimX = clamp((sx - LAY.x) / LAY.scale - LANE_W / 2, -AIM_X, AIM_X);
  };
  cv.addEventListener('pointerdown', e => {
    if (closed || S.phase !== 'aim' || S.turn !== 'me' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    setAim(e);
    S.phase = 'charge'; S.power = 0; S.chargeDir = 1; ptr.id = e.pointerId;
    try {cv.setPointerCapture(e.pointerId);} catch (err) {}
    hudDirty = true;
  }, {signal});
  cv.addEventListener('pointermove', e => {if (!closed) setAim(e);}, {signal});
  const release = e => {
    if (closed || S.phase !== 'charge') return;
    if (ptr.id !== null && e.pointerId !== undefined && e.pointerId !== ptr.id) return;
    e.preventDefault(); ptr.id = null;
    launch('me', S.aimX); hudDirty = true;
  };
  cv.addEventListener('pointerup', release, {signal});
  window.addEventListener('keyup',e=>{
    if(e.code==='Space'&&S.phase==='charge'&&ptr.id===null)release(e);
  },{signal,capture:true});
  cv.addEventListener('pointercancel',()=>{if(S.phase==='charge'){ptr.id=null;S.power=0;S.phase='aim';hudDirty=true;}},{signal});
  window.addEventListener('pointerup', release, {signal});
  window.addEventListener('keydown', e => {
    if(!closed && S.phase==='aim' &&
      ['ArrowLeft','ArrowRight','Space'].includes(e.code)){
      e.preventDefault(); e.stopImmediatePropagation();
      if(e.code==='Space'){if(!e.repeat){S.phase='charge';S.power=0;S.chargeDir=1;hudDirty=true;}}
      else S.aimX=clamp(S.aimX+(e.code==='ArrowLeft'?-2:2),-AIM_X,AIM_X);
      return;
    }
    if (!closed && (e.code === 'Escape' || e.key === 'Escape')) {e.preventDefault(); e.stopImmediatePropagation(); close(S.phase === 'over' ? 'leave' : 'quit');}
  }, {capture: true, signal});
  window.addEventListener('resize', () => {if (!closed) {fit(); hudDirty = true;}}, {signal});
  window.addEventListener('blur', () => {if (!closed && S.phase === 'charge') {S.phase = 'aim'; S.power = 0; ptr.id = null; hudDirty = true;}}, {signal});
  root.addEventListener('contextmenu', e => e.preventDefault(), {signal});
  q('.again').addEventListener('click', () => {if (!closed && (!opts.onAgain || opts.onAgain() !== false)) startGame();}, {signal});   // 玩法设计 12-03：onAgain() 返回 false 就不开新局（邮轮上再来一局也收 ¥10，钱不够提示）
  q('.leave').addEventListener('click', () => close('leave'), {signal});
  // ---- 关闭：所有东西一次清干净 ----
  function close(mode) {                                           // 'quit' 中途退出 / 'leave' 正常离开 / 'silent' 外部关闭
    if (closed) return;
    closed = true; if (raf) {cancelAnimationFrame(raf); raf = 0;}
    try {if (ptr.id !== null) cv.releasePointerCapture(ptr.id);} catch (e) {}
    ac.abort();                                                    // 一次性摘掉所有事件监听
    if (root.parentNode) root.remove(); if (styleEl.parentNode) styleEl.remove();
    if (mode === 'silent' || resultSent) return;                   // 外部关闭 / 本局结果已经给过：静默收工
    const res = mode === 'quit'
      ? {win: false, me: S.total.me, ai: S.total.ai, quit: true}
      : {win: S.total.me > S.total.ai, me: S.total.me, ai: S.total.ai};
    if (onEnd) {try {onEnd(res);} catch (e) { /* 调用方的报错不能挡住关闭 */ }}
  }
  // ---- 开跑 ----
  fit();
  startGame();
  hudDirty = true;
  const tick = now => {
    if (closed) return;
    const dt = Math.min(.05, Math.max(0, (now - last) / 1000));
    last = now; tNow += dt;
    update(dt);
    if (hudDirty) {hudDirty = false; syncHud();}
    syncPower();
    draw();
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  syncHud(); syncPower(); draw();
  return {close(){close('silent');},...(opts.debug?{get state(){return S;}}:{})};
}

import {gauge,ribbon,classicKitchen} from './service_gauge.js?v=1012';
import {cookStage} from './kitchen_stage.js';
import {grip, wisps, badge} from './kitchen_touch.js';
import {makeKitchenFx} from './kitchen_fx.js';
import {handWork, withActions, prepared} from './kitchen_steps.js?v=1012';
import {freshKitchen} from './kitchen_fresh.js?v=1012';
// v2/homecook.js
// 回家做饭 C 模式操作面板（外包任务书 24）：Canvas 2D，镜头跟随备菜、下锅和装盘。
// 用法：const g = openHomeCook({dish, scene, toast, onEnd, debug}); g.close() 静默关闭，不回调。
// scene:true → 画布全屏透明，只在屏幕下方约 45% 画家里的厨房台面，其余留给 3D 的家；
// scene:false → 先画一张厨房底图（墙砖、吊柜、暖光），家常菜和做鱼使用。
// 没有客人、没有倒计时：照菜谱一步一步做（洗 / 吐沙 / 切 / 下锅 / 火候 / 调味 / 装盘），做完给分。
// 每道菜 6～8 步，每步有权重，加起来 100 分；80 分以上 3 星、60～79 两星、60 以下一星。
// 插画（外包任务书 25，assets/ui/minigame/home/）：先探 webp 再探 png；还没到就用代码画的替代形状，照样能玩。
// 清理：root、<style>、监听、动画帧在 close() 里一次清干净，不用定时器。
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (a, b) => a + Math.random() * (b - a);
const FONT = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const INK = '#5a3a1c', INK2 = '#8a6a45';
const FIRES = ['小火', '中火', '大火'], FRATE = [.55, 1, 1.6];   // 关火 = -1；旋钮顺时针转一档
const BOTTLES = [{id: 'soy', name: '酱油'}, {id: 'salt', name: '盐'}, {id: 'sugar', name: '糖'}, {id: 'shacha', name: '沙茶酱'}, {id: 'oil', name: '油'}];
const ING_NAME = {squid: '小管', fish: '鲳鱼', shrimp: '活虾', clam: '花蛤', egg: '鸡蛋', tomato: '番茄', greens: '地瓜叶', seaweed: '紫菜', noodle: '油面', pork: '肉片', aromatics: '葱姜蒜', basil: '九层塔', oil: '油', soy: '酱油', salt: '盐', sugar: '糖', shacha: '沙茶酱'};
// 八道菜：步骤照厦门家常做法（任务书 23 的资料还没到，先按常识写，交付记录里注明）。
const DISHES = {
  squid: {name: '酱油水小管', sub: '厦门最家常的海鲜做法', vessel: 'wok', serve: 'plate', steps: [
    {k: 'wash', w: 10, t: '处理小管：拉出头和内脏，去墨囊，冲洗干净', short: '洗小管', item: 'squid', name: '小管'},
    {k: 'chop', w: 12, t: '切葱段、姜丝和蒜末', short: '切葱姜蒜', item: 'aromatics', name: '葱姜蒜', cuts: 5},
    {k: 'order', w: 16, t: '热锅少放油，下葱姜蒜爆香，再下小管翻炒', short: '按顺序下锅', to: 'wok', items: ['oil', 'aromatics', 'squid']},
    {k: 'heat', w: 28, t: '盖盖煮 2～3 分钟，小管卷曲就起锅', short: '看火候', to: 'wok', fire: 1, secs: 3.4},
    {k: 'season', w: 16, t: '加酱油 2 勺、糖少许', short: '调味', need: {soy: 2, sugar: 1}},
    {k: 'plate', w: 18, t: '起锅装盘，撒蒜苗', short: '装盘', to: 'plate'}]},
  fish: {name: '清蒸鱼', sub: '大火足汽蒸，鱼眼发白就熟', vessel: 'pot', serve: 'plate', steps: [
    {k: 'wash', w: 10, t: '鲳鱼去鳞去内脏，冲洗干净', short: '洗鱼', item: 'fish', name: '鲳鱼'},
    {k: 'chop', w: 12, t: '切姜片葱丝，鱼身深切几刀', short: '切姜葱', item: 'aromatics', name: '姜葱', cuts: 5},
    {k: 'order', w: 14, t: '水开后铺姜片、放鱼，不能冷水下锅', short: '摆盘下锅', to: 'pot', items: ['aromatics', 'fish']},
    {k: 'heat', w: 30, t: '大火足汽蒸 8 分钟，鱼眼变白就关火', short: '看火候', to: 'pot', fire: 2, secs: 5},
    {k: 'season', w: 18, t: '倒掉腥水，铺葱丝，淋热油 1 下、蒸鱼酱油 2 下', short: '调味', need: {soy: 2, oil: 1}},
    {k: 'plate', w: 16, t: '整条盛进长盘', short: '装盘', to: 'plate'}]},
  shrimp: {name: '白灼虾', sub: '水大开下锅，变红弯曲就捞', vessel: 'pot', serve: 'plate', steps: [
    {k: 'wash', w: 10, t: '虾洗净，剪须挑虾线', short: '洗虾', item: 'shrimp', name: '活虾'},
    {k: 'chop', w: 10, t: '切几片姜', short: '切姜片', item: 'aromatics', name: '姜片', cuts: 4},
    {k: 'order', w: 16, t: '水大开后下姜片和虾', short: '按顺序下锅', to: 'pot', items: ['aromatics', 'shrimp']},
    {k: 'heat', w: 30, t: '水再开煮 30 秒～1 分钟，虾变红弯曲就捞', short: '看火候', to: 'pot', fire: 2, secs: 3.2},
    {k: 'season', w: 18, t: '调三合油蘸碟：酱油 1 下、香油 1 下', short: '调蘸料', need: {soy: 1, oil: 1}, to: 'bowl'},
    {k: 'plate', w: 16, t: '捞起围一圈装盘，中间放蘸碟', short: '装盘', to: 'plate'}]},
  clam: {name: '炒花蛤', sub: '先吐沙，壳开了就出锅', vessel: 'wok', serve: 'plate', steps: [
    {k: 'soak', w: 10, t: '花蛤放 3% 盐水里吐沙（家里要提前 2～3 小时）', short: '吐沙', item: 'clam', name: '花蛤', secs: 7},
    {k: 'wash', w: 8, t: '用小刷子刷洗外壳', short: '刷洗花蛤', item: 'clam', name: '花蛤'},
    {k: 'chop', w: 12, t: '切蒜末姜丝，备好九层塔', short: '切蒜备塔', item: 'aromatics', name: '蒜姜', cuts: 4},
    {k: 'order', w: 16, t: '热锅下油，蒜姜爆香，下花蛤', short: '按顺序下锅', to: 'wok', items: ['oil', 'aromatics', 'clam']},
    {k: 'heat', w: 30, t: '盖盖闷 3 分钟，壳一开就起锅', short: '看火候', to: 'wok', fire: 1, secs: 3.4},
    {k: 'season', w: 14, t: '加酱油 1 下、糖少许', short: '调味', need: {soy: 1, sugar: 1}},
    {k: 'plate', w: 10, t: '连花蛤和九层塔一起装盘', short: '装盘', to: 'plate'}]},
  egg: {name: '番茄炒蛋', sub: '新手第一道', vessel: 'wok', serve: 'plate', steps: [
    {k: 'wash', w: 8, t: '番茄洗净', short: '洗番茄', item: 'tomato', name: '番茄'},
    {k: 'chop', w: 14, t: '番茄切块，鸡蛋打散', short: '切番茄打蛋', item: 'tomato', name: '番茄蛋液', cuts: 5},
    {k: 'order', w: 16, t: '热锅多放油，倒蛋液，再下番茄', short: '按顺序下锅', to: 'wok', items: ['oil', 'egg', 'tomato']},
    {k: 'heat', w: 28, t: '中火炒到蛋半熟、番茄出汁（约 3 分钟）', short: '看火候', to: 'wok', fire: 1, secs: 3},
    {k: 'season', w: 22, t: '加盐 1 下、糖 1 下', short: '调味', need: {salt: 1, sugar: 1}},
    {k: 'plate', w: 12, t: '连汁装盘，撒葱花', short: '装盘', to: 'plate'}]},
  greens: {name: '炒地瓜叶', sub: '闽南家常青菜', vessel: 'wok', serve: 'plate', steps: [
    {k: 'wash', w: 10, t: '择掉老梗，洗净后沥干水', short: '洗地瓜叶', item: 'greens', name: '地瓜叶'},
    {k: 'chop', w: 12, t: '拍蒜，切蒜末', short: '切蒜末', item: 'aromatics', name: '蒜末', cuts: 4},
    {k: 'order', w: 18, t: '热锅下油，蒜末爆香，大火下地瓜叶', short: '按顺序下锅', to: 'wok', items: ['oil', 'aromatics', 'greens']},
    {k: 'heat', w: 28, t: '大火快炒 30 秒～1 分钟，叶变软就起锅', short: '看火候', to: 'wok', fire: 2, secs: 2.6},
    {k: 'season', w: 16, t: '加盐 1 下', short: '调味', need: {salt: 1}},
    {k: 'plate', w: 16, t: '装盘，叶子深绿不出水', short: '装盘', to: 'plate'}]},
  soup: {name: '紫菜蛋花汤', sub: '水滚时转小火再淋蛋液', vessel: 'pot', serve: 'bowl', steps: [
    {k: 'chop', w: 18, t: '鸡蛋打散挑断蛋筋，紫菜撕碎，切葱花', short: '打蛋备紫菜', item: 'egg', name: '蛋液紫菜', cuts: 4},
    {k: 'heat', w: 30, t: '大火把水烧开（水要多）', short: '烧开水', to: 'pot', fire: 2, secs: 4, liquid: true, liquidColor: '#eaf3f0'},
    {k: 'order', w: 22, t: '转小火，沿锅边淋蛋液，静置几秒再下紫菜', short: '按顺序下锅', to: 'pot', items: ['egg', 'seaweed']},
    {k: 'season', w: 16, t: '加盐 1 下、香油 1 下，关火撒葱花', short: '调味', need: {salt: 1, oil: 1}},
    {k: 'plate', w: 14, t: '盛进汤碗', short: '装碗', to: 'bowl'}]},
  noodle: {name: '自家沙茶面', sub: '在家煮一碗', vessel: 'pot', serve: 'bowl', steps: [
    {k: 'wash', w: 10, t: '洗净青菜和肉片', short: '洗配料', item: 'pork', name: '肉片'},
    {k: 'chop', w: 14, t: '肉片切薄，青菜摘好', short: '切肉片', item: 'pork', name: '肉片', cuts: 5},
    {k: 'season', w: 16, t: '小火炒沙茶酱 2 下，加酱油 1 下调汤底', short: '调沙茶汤', need: {shacha: 2, soy: 1}},
    {k: 'heat', w: 26, t: '中火把沙茶汤煮开', short: '煮开汤底', to: 'pot', fire: 1, secs: 3.8, liquid: true, liquidColor: '#b2602c'},
    {k: 'order', w: 20, t: '面烫熟，摆上肉片青菜，冲入沙茶汤', short: '按顺序下锅', to: 'pot', items: ['noodle', 'pork', 'greens']},
    {k: 'plate', w: 14, t: '盛进汤碗，连汤带面', short: '装碗', to: 'bowl'}]},
};
// 插画预载：先探 board.webp，没有就试 board.png，都没有就整局用代码形状
const ART_DIR = new URL('../assets/ui/minigame/home/', import.meta.url).href;
// 锅坐灶眼用：[锅底中心 x 比例, 锅底中心 y 比例, 锅宽 / 灶宽, 高宽比]（按 wok / pot / steamer 插画量的）
const SEAT = {wok: [.384, .66, .50, 155 / 256], pot: [.50, .72, .44, 191 / 256], steamer: [.495, .72, .37, 256 / 206]};
const ART = {};
const ART_NAMES = ['board', 'knife', 'wok', 'pot', 'steamer', 'stove', 'sink', 'plate', 'bowl', 'spatula', 'saltbowl',
  'soy', 'oil', 'salt', 'sugar', 'shacha', 'aromatics', 'raw_squid', 'raw_fish', 'raw_shrimp', 'raw_clam', 'raw_egg',
  'raw_tomato', 'raw_greens', 'raw_seaweed', 'raw_noodle', 'basil', 'raw_pork', 'dish_squid', 'dish_fish', 'dish_shrimp',
  'dish_clam', 'dish_egg', 'dish_greens', 'dish_soup', 'dish_noodle', 'bg_kitchen', 'bg_wall'];
let artState = 0; // 0 探测中 1 有插画 2 没插画
function loadArt(ext) { for (const n of ART_NAMES) { if (ART[n]) continue; const im = new Image(); im.onload = () => { ART[n] = im; }; im.src = ART_DIR + n + '.' + ext; } }
(() => {
  const p = new Image();
  p.onload = () => { ART.board = p; artState = 1; loadArt('webp'); };
  p.onerror = () => { const w = new Image(); w.onload = () => { ART.board = w; artState = 1; loadArt('png'); }; w.onerror = () => { artState = 2; }; w.src = ART_DIR + 'board.png'; };
  p.src = ART_DIR + 'board.webp';   // 任务书 25 导出 webp：先探 webp，插画在的时候一条 404 都不会有
})();
const hasArt = n => artState === 1 && !!(ART[n] && ART[n].complete && ART[n].naturalWidth);
const RAW_ART = {squid: 'raw_squid', fish: 'raw_fish', shrimp: 'raw_shrimp', clam: 'raw_clam', egg: 'raw_egg', tomato: 'raw_tomato', greens: 'raw_greens', seaweed: 'raw_seaweed', noodle: 'raw_noodle', pork: 'raw_pork', aromatics: 'aromatics', basil: 'basil', oil: 'oil', soy: 'soy', salt: 'salt', sugar: 'sugar', shacha: 'shacha'};
// v793 锅内三档熟度图（GPT A 批，生图建模）：assets/ui/minigame/home/pan_<图名>_raw|ok|burnt.png，图里连锅一起画（炒菜带柄锅、汤类双耳汤锅）
//   熟度 0→1 生到刚好、1→1.6 刚好到焦，相邻两张交叉淡入；图没到就照旧用 drawFood 画的色块
const PAN_ID = {squid: 'xiaoguan', fish: 'fish', shrimp: 'shrimp', clam: 'clam', egg: 'tomato_egg', greens: 'diguaye', soup: 'seaweed_soup', noodle: 'shacha'};
const PAN = {};
function loadPan(id) { const p = PAN_ID[id]; if (!p) return; for (const k of ['raw', 'ok', 'burnt']) { const n = p + '_' + k; if (PAN[n]) continue; const im = new Image(); PAN[n] = im; im.src = ART_DIR + 'pan_' + n + '.png'; } }
const panReady = id => { const p = PAN_ID[id]; return !!p && ['raw', 'ok', 'burnt'].every(k => { const im = PAN[p + '_' + k]; return im && im.complete && im.naturalWidth; }); };
function drawPan(g, id, r, cr) {   // 盖在锅的位置上（锅那张插画这一帧不画）
  const p = PAN_ID[id], w = r.w * (id === 'fish' ? 1.28 : 1.02), h = w * .84, x = r.cx - w / 2, y = r.cy - h * .52;
  const [a, b, t] = cr <= 1 ? ['raw', 'ok', clamp(cr, 0, 1)] : ['ok', 'burnt', clamp((cr - 1) / .6, 0, 1)];
  g.save(); g.drawImage(PAN[p + '_' + a], x, y, w, h); if (t > 0) { g.globalAlpha = t; g.drawImage(PAN[p + '_' + b], x, y, w, h); } g.restore();
}
const HEX = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const MC = {}, mix = (a, b, t) => { t = clamp(t, 0, 1); const k = a + b + Math.round(t * 30); if (MC[k]) return MC[k]; const A = HEX(a), B = HEX(b); return (MC[k] = 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'); };
const FOOD_C = {squid: ['#f2ede3', '#cf9058'], fish: ['#e6e3da', '#cfb48c'], shrimp: ['#a7b7be', '#ee6a3c'], clam: ['#c9b596', '#d9c49e'], egg: ['#f2d34e', '#f0bb3f'], greens: ['#6aa94e', '#3f7d33'], soup: ['#eef4ee', '#f4e8c8'], noodle: ['#e8c14e', '#c45129']};
const foodCol = (id, cr) => { const P = FOOD_C[id] || ['#ddd', '#aaa']; return cr <= 1 ? mix(P[0], P[1], cr) : mix(P[1], '#3a2410', (cr - 1) / .6); };
function el(g, x, y, rx, ry, rot, fill, stroke, lw) { g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot || 0, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1; g.stroke(); } }
function artFitG(g, n, cx, cy, mw, mh, alpha) {   // 等比画进 mw×mh，(cx, cy) 对准中心
  const im = ART[n]; if (!im || !im.complete || !im.naturalWidth) return null;
  const k = Math.min(mw / im.width, mh / im.height), w = im.width * k, h = im.height * k;
  g.save(); if (alpha != null) g.globalAlpha *= alpha; g.drawImage(im, cx - w / 2, cy - h / 2, w, h); g.restore();
  return {w: w, h: h};
}
function drawRaw(g, id, cx, cy, s) {   // 生食材：有插画用插画，没有用代码形状（上面再压一行中文名，玩法照样清楚）
  if (hasArt(RAW_ART[id])) { artFitG(g, RAW_ART[id], cx, cy, s * .96, s * .96); return; }
  const u = s / 100; g.save(); g.lineCap = 'round';
  if (id === 'squid') { el(g, cx, cy, 30 * u, 20 * u, -.2, '#f4eef2', 'rgba(150,120,140,.5)', 1.4 * u); g.strokeStyle = '#e7dbe4'; g.lineWidth = 4 * u; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(cx + (i - 1) * 9 * u, cy + 16 * u); g.quadraticCurveTo(cx + (i - 1) * 14 * u, cy + 30 * u, cx + (i - 1) * 8 * u, cy + 38 * u); g.stroke(); } }
  else if (id === 'fish') { el(g, cx - 4 * u, cy, 34 * u, 21 * u, 0, '#e9e6dd', 'rgba(120,110,95,.45)', 1.5 * u); g.fillStyle = '#d8d3c8'; g.beginPath(); g.moveTo(cx - 36 * u, cy); g.lineTo(cx - 52 * u, cy - 10 * u); g.lineTo(cx - 52 * u, cy + 10 * u); g.closePath(); g.fill(); el(g, cx + 20 * u, cy - 3 * u, 2.6 * u, 2.6 * u, 0, '#4a4038'); }
  else if (id === 'shrimp') { g.strokeStyle = '#b3bcc2'; g.lineWidth = 7 * u; for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(cx - 12 * u + i * 26 * u, cy + 10 * u, 20 * u, Math.PI * 1.05, Math.PI * 2.1); g.stroke(); } }
  else if (id === 'clam') { for (let i = 0; i < 3; i++) { const x = cx - 24 * u + i * 24 * u; el(g, x, cy, 15 * u, 12 * u, i * .4, '#d6c3a2', 'rgba(120,95,60,.55)', 1.4 * u); g.strokeStyle = 'rgba(130,105,70,.6)'; g.lineWidth = 1 * u; g.beginPath(); g.moveTo(x - 10 * u, cy); g.lineTo(x + 10 * u, cy); g.stroke(); } }
  else if (id === 'egg') { for (let i = 0; i < 2; i++) el(g, cx - 8 * u + i * 18 * u, cy + 2 * u, 12 * u, 15 * u, i * .5, '#f6eedd', 'rgba(160,140,110,.55)', 1.3 * u); }
  else if (id === 'tomato') { el(g, cx, cy + 2 * u, 22 * u, 20 * u, 0, '#dc4b35', 'rgba(140,40,25,.5)', 1.4 * u); g.fillStyle = '#5e9b46'; for (let i = 0; i < 5; i++) { g.beginPath(); const a = i / 5 * TAU; g.moveTo(cx, cy - 18 * u); g.lineTo(cx + Math.cos(a) * 9 * u, cy - 18 * u + Math.sin(a) * 5 * u); g.lineTo(cx + Math.cos(a + .5) * 9 * u, cy - 18 * u + Math.sin(a + .5) * 5 * u); g.fill(); } }
  else if (id === 'greens') { g.fillStyle = '#5f9c47'; for (let i = 0; i < 3; i++) { const x = cx - 20 * u + i * 20 * u, y = cy - (i === 1 ? 10 * u : 0); g.beginPath(); g.moveTo(x, y + 22 * u); g.quadraticCurveTo(x - 16 * u, y - 4 * u, x, y - 20 * u); g.quadraticCurveTo(x + 16 * u, y - 4 * u, x, y + 22 * u); g.fill(); } }
  else if (id === 'seaweed') { g.fillStyle = '#3c3546'; g.beginPath(); g.moveTo(cx - 28 * u, cy - 18 * u); g.lineTo(cx + 28 * u, cy - 14 * u); g.lineTo(cx + 24 * u, cy + 16 * u); g.lineTo(cx - 26 * u, cy + 18 * u); g.closePath(); g.fill(); g.strokeStyle = 'rgba(130,110,140,.45)'; g.lineWidth = 1 * u; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(cx - 24 * u, cy - 10 * u + i * 10 * u); g.lineTo(cx + 24 * u, cy - 8 * u + i * 10 * u); g.stroke(); } }
  else if (id === 'noodle') { g.strokeStyle = '#e7bc43'; g.lineWidth = 4 * u; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(cx - 28 * u, cy - 12 * u + i * 8 * u); g.quadraticCurveTo(cx, cy - 20 * u + i * 10 * u, cx + 28 * u, cy - 8 * u + i * 8 * u); g.stroke(); } }
  else if (id === 'pork') { for (let i = 0; i < 3; i++) { const x = cx - 18 * u + i * 18 * u; g.fillStyle = i ? '#e7a794' : '#df9481'; g.strokeStyle = 'rgba(170,90,80,.45)'; g.lineWidth = 1 * u; g.beginPath(); g.ellipse(x, cy + (i === 1 ? -6 * u : 4 * u), 13 * u, 9 * u, -.3 + i * .3, 0, TAU); g.fill(); g.stroke(); } }
  else if (id === 'aromatics') { g.fillStyle = '#7fae63'; for (let i = 0; i < 3; i++) g.fillRect(cx - 28 * u + i * 9 * u, cy - 16 * u + i * 3 * u, 4 * u, 22 * u); el(g, cx + 6 * u, cy + 8 * u, 11 * u, 8 * u, .2, '#f0ead6', 'rgba(150,140,110,.5)', 1 * u); el(g, cx - 14 * u, cy - 6 * u, 9 * u, 7 * u, -.3, '#e9d9a8', 'rgba(150,130,80,.5)', 1 * u); }
  else if (id === 'basil') { g.fillStyle = '#4f8f3d'; for (let i = 0; i < 4; i++) { const x = cx - 18 * u + i * 12 * u; g.beginPath(); g.ellipse(x, cy + (i % 2 ? -8 * u : 6 * u), 8 * u, 13 * u, .5, 0, TAU); g.fill(); } }
  else if (id === 'oil') { g.fillStyle = '#f2efe0'; g.beginPath(); g.moveTo(cx - 10 * u, cy - 28 * u); g.lineTo(cx + 10 * u, cy - 28 * u); g.lineTo(cx + 14 * u, cy + 24 * u); g.lineTo(cx - 14 * u, cy + 24 * u); g.closePath(); g.fill(); g.fillStyle = 'rgba(225,180,60,.85)'; g.fillRect(cx - 11 * u, cy - 12 * u, 22 * u, 34 * u); }
  else if (id === 'soy') { g.fillStyle = '#4a2a12'; g.beginPath(); g.moveTo(cx - 11 * u, cy - 30 * u); g.lineTo(cx + 11 * u, cy - 30 * u); g.lineTo(cx + 15 * u, cy + 24 * u); g.lineTo(cx - 15 * u, cy + 24 * u); g.closePath(); g.fill(); g.fillStyle = '#efe4cf'; g.fillRect(cx - 12 * u, cy - 6 * u, 24 * u, 16 * u); }
  else if (id === 'salt' || id === 'sugar' || id === 'shacha') { const body = id === 'salt' ? '#f4f1e8' : id === 'sugar' ? '#f2f4f1' : '#8a3a1c'; g.fillStyle = body; g.fillRect(cx - 14 * u, cy - 22 * u, 28 * u, 44 * u); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(cx - 9 * u, cy - 16 * u, 18 * u, 8 * u); g.strokeStyle = 'rgba(90,70,50,.4)'; g.lineWidth = 1 * u; g.strokeRect(cx - 14 * u, cy - 22 * u, 28 * u, 44 * u); }
  g.restore();
}
function drawFood(g, id, cx, cy, s, cr) {   // 锅里 / 盘里的菜（按熟度变色，过了变焦黑）
  const u = s / 100, c = foodCol(id, cr), over = clamp((cr - 1) / .6, 0, 1);
  g.save(); g.lineCap = 'round';
  if (id === 'squid') {   // 酱色汤汁 + 卷起来的小管
    el(g, cx, cy + 12 * u, 34 * u, 12 * u, 0, mix('#8a4a1c', '#4a2708', over));
    for (let i = 0; i < 4; i++) { const x = cx - 22 * u + i * 15 * u, y = cy - 4 * u + (i % 2) * 8 * u; g.save(); g.translate(x, y); g.rotate((i - 1.5) * .3); el(g, 0, 0, 8 * u, 5 * u, 0, c); g.beginPath(); g.arc(3 * u, 3 * u, 5 * u, 0, Math.PI * .9); g.strokeStyle = c; g.lineWidth = 2.4 * u; g.stroke(); g.restore(); }
  } else if (id === 'fish') {
    el(g, cx, cy + 2 * u, 36 * u, 16 * u, 0, c, mix('#8a6a45', '#3a2410', over), 1.4 * u);
    g.fillStyle = c; g.beginPath(); g.moveTo(cx - 36 * u, cy + 2 * u); g.lineTo(cx - 52 * u, cy - 8 * u); g.lineTo(cx - 52 * u, cy + 12 * u); g.closePath(); g.fill();
    el(g, cx + 20 * u, cy - 2 * u, 3.4 * u, 3.4 * u, 0, cr > .85 ? '#f8f6ee' : '#4a4038');   // 鱼眼发白就熟了
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1 * u; g.beginPath(); g.moveTo(cx - 10 * u, cy - 9 * u); g.lineTo(cx - 10 * u, cy + 12 * u); g.stroke();
  } else if (id === 'shrimp') { g.strokeStyle = c; g.lineWidth = 7 * u; for (let i = 0; i < 5; i++) { const x = cx - 26 * u + i * 13 * u, y = cy + 4 * u + (i % 2) * 7 * u; g.beginPath(); g.arc(x, y, 9 * u, Math.PI * 1.05, Math.PI * 2.05); g.stroke(); } }
  else if (id === 'clam') {   // 壳开了就熟
    for (let i = 0; i < 6; i++) { const x = cx - 25 * u + (i % 3) * 25 * u, y = cy - 4 * u + ((i / 3) | 0) * 20 * u, open = cr > .8 ? .5 : 0; el(g, x, y - 3 * u, 11 * u, 8 * u, -.6 - open, '#d3bd9c', 'rgba(120,95,60,.5)', 1.2 * u); el(g, x + 2 * u, y + 2 * u, 11 * u, 8 * u, .5 + open, '#c9b18e', 'rgba(120,95,60,.5)', 1.2 * u); }
  } else if (id === 'egg') {   // 金黄的蛋 + 番茄块
    const tc = mix('#d8452e', '#7a2a12', over); el(g, cx, cy, 34 * u, 22 * u, 0, c); el(g, cx - 22 * u, cy - 8 * u, 10 * u, 8 * u, .3, c);
    for (let i = 0; i < 4; i++) el(g, cx - 18 * u + i * 13 * u, cy - 6 * u + (i % 2) * 16 * u, 7 * u, 5 * u, i * .5, tc);
  } else if (id === 'greens') { for (let i = 0; i < 5; i++) { const x = cx - 26 * u + i * 13 * u, y = cy + (i % 2 ? -7 * u : 7 * u); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 13 * u, 8 * u, (i - 2) * .35, 0, TAU); g.fill(); } }
  else if (id === 'soup') {
    el(g, cx, cy + 4 * u, 34 * u, 16 * u, 0, 'rgba(240,246,235,.9)'); el(g, cx - 12 * u, cy + 2 * u, 10 * u, 6 * u, .3, '#3c3546'); el(g, cx + 10 * u, cy - 3 * u, 9 * u, 5 * u, -.2, '#3c3546');
    g.strokeStyle = mix('#f6e7a8', '#d8b45a', over); g.lineWidth = 3 * u; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(cx - 18 * u + i * 14 * u, cy + 6 * u); g.quadraticCurveTo(cx - 10 * u + i * 14 * u, cy - 4 * u, cx - 2 * u + i * 14 * u, cy + 5 * u); g.stroke(); }
  } else if (id === 'noodle') {
    el(g, cx, cy + 4 * u, 36 * u, 16 * u, 0, mix('#a8552a', '#5a2a10', over)); g.strokeStyle = mix('#e8c14e', '#8a6a20', over); g.lineWidth = 3.4 * u;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(cx - 28 * u, cy - 8 * u + i * 8 * u); g.quadraticCurveTo(cx, cy - 16 * u + i * 9 * u, cx + 28 * u, cy - 6 * u + i * 8 * u); g.stroke(); }
    el(g, cx - 8 * u, cy - 2 * u, 8 * u, 5 * u, .2, '#e7a794'); el(g, cx + 14 * u, cy - 2 * u, 8 * u, 5 * u, .2, '#e7a794'); el(g, cx + 12 * u, cy + 8 * u, 9 * u, 5 * u, .3, '#5f9c47');
  }
  if (over > .25) { g.globalAlpha = clamp(over * .7, 0, .75); g.fillStyle = '#241407'; g.beginPath(); g.ellipse(cx, cy + 2 * u, 32 * u, 18 * u, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
  g.restore();
}
function drawDish(g, id, cx, cy, s) {   // 成品：优先成品插画；没有就画盘 / 碗 + 菜
  if (hasArt('dish_' + id)) { artFitG(g, 'dish_' + id, cx, cy, s, s); return; }
  const d = DISHES[id], u = s / 100, bowl = d.serve === 'bowl';
  g.save(); el(g, cx, cy + (bowl ? 10 : 8) * u, (bowl ? 42 : 46) * u, (bowl ? 26 : 22) * u, 0, '#fffdf8', 'rgba(160,140,115,.55)', 2 * u);
  el(g, cx, cy + (bowl ? 6 : 5) * u, (bowl ? 34 : 37) * u, (bowl ? 19 : 16) * u, 0, bowl ? '#efe6d6' : '#f4ecdd');
  drawFood(g, id, cx, cy + (bowl ? 2 : 0) * u, (bowl ? 76 : 74) * u, 1); g.restore();
}
function drawBottle(g, id, cx, by, w, h) {   // 调料瓶（原来就有插画，没有就用代码画）
  if (hasArt(id)) { const height=Math.min(h,w*.9*ART[id].height/ART[id].width); artFitG(g, id, cx, by - height / 2, w * .9, height); return; }
  const u = w / 40;
  const body = id === 'soy' ? '#4a2a12' : id === 'oil' ? '#e8e2c8' : id === 'salt' ? '#f4f1e8' : id === 'sugar' ? '#eef1ea' : '#8a3a1c';
  g.save(); g.fillStyle = body; g.strokeStyle = 'rgba(90,70,50,.45)'; g.lineWidth = 1.2 * u;
  g.beginPath(); g.moveTo(cx - 15 * u, by - h * .72); g.lineTo(cx + 15 * u, by - h * .72); g.lineTo(cx + 17 * u, by); g.lineTo(cx - 17 * u, by); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = id === 'oil' ? 'rgba(226,178,58,.9)' : id === 'soy' ? '#2e1608' : id === 'shacha' ? '#6d2c11' : '#fbf9f2';
  g.fillRect(cx - 15 * u, by - h * .48, 30 * u, h * .46);
  g.fillStyle = '#efe6d2'; g.fillRect(cx - 9 * u, by - h * .78, 18 * u, h * .12);
  g.restore();
}
let SEQ = 0;   // 面板编号，每个面板一个独立 id / 样式
import {offerPractice, canvasBox} from './tutorial_lessons.js?v=1012';
export function openHomeCook(opts = {}) {
  const lesson = opts.lesson;
  if (!('_native' in opts) && !/[?&]oldlesson\b/.test(location.search)) {
    const fish = !!opts.fishName;
    return offerPractice(fish ? 'fishcook' : 'homecook.' + (opts.dish || 'squid'), fish ? '清蒸鲜鱼' : (DISHES[opts.dish]?.name || '家常菜'), practice =>
      openHomeCook({...opts, _native:true, lesson:practice, ...(practice && {onClose:null, onEnd:null, toast:null})}),
      () => opts.onClose?.());
  }
  if (!lesson && opts.beforeStart && !opts.beforeStart()) {opts.onClose?.(); return;}
  const dishId = DISHES[opts.dish] ? opts.dish : 'squid';
  const baseDish = withActions(dishId,DISHES[dishId]), dish = dishId === 'fish' && opts.fishName ? {...baseDish, name: '清蒸' + opts.fishName, steps: baseDish.steps.map(st => ({...st, t: st.t.replaceAll('鲳鱼', opts.fishName), name: st.name === '鲳鱼' ? opts.fishName : st.name}))} : baseDish, scene = !!opts.scene;
  const fishId=dishId==='fish' ? opts.fishId || (opts.fishName === '鲈鱼' ? 'luyu' : 'pomfret') : null;
  const fresh = freshKitchen(fishId,dishId,()=>loadPan(dishId));
  const isBass = opts.fishName === '鲈鱼';
  const ingName = {...ING_NAME, egg:'蛋液', aromatics:({greens:'蒜末',shrimp:'姜片',fish:'葱姜'})[dishId] || '葱姜蒜', fish: opts.fishName || ING_NAME.fish};
  const toast = typeof opts.toast === 'function' ? opts.toast : null;
  const onEnd = typeof opts.onEnd === 'function' ? opts.onEnd : null;
  const uid = 'hc' + (++SEQ), ac = new AbortController(), signal = ac.signal;
  let closed = false, raf = 0, last = performance.now() / 1000;
  const S = {
    t: 0, dt: .016, step: 0, act: null, parts: [], score: 0, ended: false, stepStarted: false,
    drag: null, ptr: {x: 0, y: 0}, note: '', noteT: 0, noteBad: false,
    w: {inSink: false, prog: 0, hold: false}, s: {inBowl: false, t: 0},
    ch: {cuts: 0, q: [], marker: 0, ph: 0, zone: .5, half: .13, hitT: 0},
    ord: {got: 0, wrong: 0}, h: {fire: -1, cook: 0, stopped: false}, se: {cnt: {}, extra: 0},
    pan: {items: [], cook: 0, burnt: false}, plateFood: false, smoke: [], steam: [], fx: [],
    tutOn: false,
  };
  const L = {}, LAY = {};
  const call = (fn, ...a) => { if (fn) { try { fn(...a); } catch (e) { /* 调用方的报错不能挡住游戏 */ } } };
  const note = (msg, bad) => { S.note = msg; S.noteT = 3.2; S.noteBad = !!bad; };
  // ---- 样式、根节点 ----
  const styleEl = document.createElement('style');
  styleEl.textContent = `
#${uid}{position:fixed;inset:0;z-index:80;pointer-events:none;font-family:${FONT};user-select:none}
#${uid}>canvas{position:absolute;inset:0;display:block;pointer-events:auto;touch-action:none;cursor:default}
#${uid} .end{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;padding:14px} #${uid} .end[hidden]{display:none}
#${uid} .card{pointer-events:auto;width:min(392px,92vw);max-height:94vh;overflow:auto;padding:14px 22px 14px;border-radius:20px;text-align:center;color:#5a3a1d;background:linear-gradient(180deg,#fffcf4,#ffe9c6);border:1px solid #fff;box-shadow:0 28px 70px rgba(30,15,4,.5),0 0 0 1px rgba(255,255,255,.5)}
#${uid} .cap{font-size:10px;letter-spacing:.3em;color:rgba(90,58,29,.45)} #${uid} .pic{position:static;width:104px;height:104px;margin:2px auto -2px;display:block}
#${uid} .stars{font-size:26px;line-height:1.1;letter-spacing:5px} #${uid} .stars i{font-style:normal;color:#ddcab0} #${uid} .stars i.on{color:#f5a623;text-shadow:0 2px 0 rgba(170,100,15,.22)}
#${uid} .title{font-size:21px;font-weight:900;letter-spacing:.14em;color:#7a4a1e} #${uid} .sub{margin-top:2px;font-size:12px;color:rgba(90,58,29,.62)}
#${uid} .rows{margin-top:8px;padding-top:5px;border-top:1px dashed rgba(122,74,30,.28);font-size:12.5px} #${uid} .rows div{display:flex;justify-content:space-between;padding:1px 8px;color:rgba(90,58,29,.7)} #${uid} .rows b{color:#7a4a1e;font-variant-numeric:tabular-nums}
#${uid} .cmt{margin-top:6px;padding:6px 8px;border-radius:9px;background:rgba(255,255,255,.55);font-size:12px;line-height:1.5;color:#8a5510}
#${uid} .btns{display:flex;gap:10px;margin-top:10px} #${uid} .btns button{flex:1;border:0;border-radius:11px;padding:10px 4px;font:inherit;font-size:14px;font-weight:800;letter-spacing:.1em;cursor:pointer}
#${uid} .again{background:linear-gradient(180deg,#ffd95e,#f0a52a);color:#5a3208;box-shadow:0 5px 0 #c47c0d} #${uid} .eat{background:#efe0c4;color:#7a5a34;box-shadow:0 5px 0 #cdb18b}
#${uid} .btns button:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.2)}`;
  document.head.appendChild(styleEl);
  const root = document.createElement('div');
  root.id = uid;
  root.innerHTML = `<canvas></canvas><div class="end" hidden><div class="card"><div class="cap">厦门 · 自己家的灶台</div><canvas class="pic" width="208" height="208"></canvas><div class="stars"></div><div class="title"></div><div class="sub"></div><div class="rows"></div><div class="cmt"></div><div class="btns"><button class="again" type="button">再做一次</button><button class="eat" type="button">开吃</button></div></div></div>`;
  document.body.appendChild(root);
  const q = sel => root.querySelector(sel), cv = q('canvas'), ctx = cv.getContext('2d');
  // ---- 画图小工具 ----
  const rr = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  const txt = (s, x, y, size, color, align = 'center', weight = 700) => { ctx.font = weight + ' ' + size + 'px ' + FONT; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); };
  const lab = (s, x, y, size, color, align = 'center') => { ctx.save(); ctx.shadowColor = 'rgba(16,7,2,.7)'; ctx.shadowBlur = 4; txt(s, x, y, size, color, align, 800); ctx.restore(); };
  const fs = n => Math.max(9, n * LAY.u);
  const inRect = (r, x, y, pad = 0) => r && x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
  const ptr = e => { const r = cv.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
  const rect = (x, y, w, h) => ({x: x, y: y, w: w, h: h, cx: x + w / 2, cy: y + h / 2});
  const tutSeen = () => { try { return localStorage.getItem('xm.home.tut.' + dishId) === '1'; } catch (e) { return false; } };
  // ---- 布局：台面在下方约 45%，中间留给 3D 的家；菜谱卡在台面上方左侧，火候 / 分数在右上角 ----
  function fit() {
    const vw = Math.max(360, window.innerWidth || 1280), vh = Math.max(320, window.innerHeight || 800), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
    L.w = vw; L.h = vh; L.dpr = dpr; lay();
  }
  let stage;
  function lay() {
    const W = L.w, H = L.h, mx = Math.max(10, W * .012), mh = Math.max(6, H * .012);
    // 按本步需要操作的物件取景。绘制、高亮、指针命中共用同一组屏幕坐标。
    const step = S.act?.k, prep = ['wash','soak','chop','mix'].includes(step);
    const focus = !scene && W >= 760 && H >= 490;
    const dip = focus && dishId==='shrimp' && (step==='season'||step==='fold');
    const closePan=step==='heat'||(step==='fold'&&dishId!=='shrimp');
    const zoom = !focus ? 1 : dip ? 1.8 : prep ? 2.02 : step === 'order' ? 1.5 : closePan ? 1.83 : dish.vessel === 'pot' ? 1.63 : 1.44;
    const ph = H * .45 * zoom, pw = (W - mx * 2)*zoom;
    const left = !focus ? mx : dip ? W*.335-pw*.607 : prep ? -pw*.006 : step === 'order' ? W*.5-pw*.445 : closePan ? W*.5-pw*(dish.vessel==='pot'?.607:.48) : W+mx-pw;
    const p = {x:left, y:H-ph-mh, w:pw, h:ph+(focus?mh:0)};
    LAY.p = p; LAY.u = clamp(Math.min(W / 1250, H / 800), .8, 2.1);
    const fx = f => p.x + pw * f, fy = f => p.y + ph * f;
    // UI设计 12-04 重排（总策划：用户说「位置都没有放对」）：东西都摆在台面上（台面在面板高度约 27%~88%，下面是抽屉）。
    // 左：水槽、挨着水槽的盐水碗、砧板（刀平放在砧板上）；中：燃气灶，炒锅 / 汤锅坐在两个灶眼上，旋钮在灶台正面，火候条挨着灶台下沿；
    // 右：后排调料瓶立在台面上，前排盘子和碗，「关火起锅」按钮在右下。灶眼、旋钮位置按 stove 插画量的（灶眼 29% / 74%、高 36%；旋钮高 85%）。
    LAY.sink = rect(fx(.008), fy(.30), pw * .112, ph * .50);
    LAY.saltbowl = rect(fx(.118), fy(.64), pw * .058, ph * .20);
    LAY.board = rect(fx(.180), fy(.36), pw * .172, ph * .42);
    const stH = Math.min(ph * .56, pw * .34 / 1.66), stW = stH * 1.66, stCx = fx(.545), stBot = fy(.78);
    LAY.stove = rect(stCx - stW / 2, stBot - stH, stW, stH);
    // 12-04 用户：「锅要放在煤气灶的正上方」。灶眼（火圈中心）按 stove 插画量：左 27.3%、右 72.5%、高 33%；
    // 每个锅按自己插画量的「锅底中心」对准火圈中心（SEAT：锅底中心在图里的 x、y 比例，锅宽占灶宽的比例），锅的框和图同比例，窗口缩放跟着灶走。
    LAY.burnL = {x: LAY.stove.x + stW * .273, y: LAY.stove.y + stH * .33}; LAY.burnR = {x: LAY.stove.x + stW * .725, y: LAY.stove.y + stH * .33};
    LAY.ring = {rx: stW * .14, ry: stH * .17};   // 火圈（出火的那一圈）大小
    const seat = (name, b) => {const s = SEAT[name], w = stW * s[2], h = w * s[3]; return rect(b.x - w * s[0], b.y - h * s[1], w, h);};
    LAY.wok = seat('wok', LAY.burnL);
    LAY.pot = seat(dishId === 'fish' ? 'steamer' : 'pot', LAY.burnR);
    {const kr = Math.max(9, Math.min(stH * .085, pw * .02)); LAY.knobL = {x: LAY.stove.x + stW * .29, y: LAY.stove.y + stH * .805, r: kr}; LAY.knobR = {x: LAY.stove.x + stW * .716, y: LAY.stove.y + stH * .805, r: kr};}   // 左旋钮管左灶眼（炒锅），右旋钮管右灶眼（汤锅 / 蒸笼）
    LAY.meter = rect(LAY.stove.x, stBot + ph * .015, stW, ph * .085);
    LAY.shelf = rect(fx(.785), fy(.20), pw * .205, ph * .30);
    LAY.plate = rect(fx(.785), fy(.56), pw * .098, ph * .26);
    LAY.bowl = rect(fx(.890), fy(.56), pw * .098, ph * .26);
    LAY.action = rect(fx(.79), fy(.845), pw * .155, ph * .13);   // 右下角留给 kitchen_fx 的声音按钮
    LAY.rowH = clamp(H * .027, 16, 30); LAY.cardW = clamp(W * .225, 232, 340);
    const n = dish.steps.length, ch = 52 + LAY.rowH * n + 12;
    LAY.card = rect(p.x + 6, p.y - 12 - ch, LAY.cardW, ch);
    {const left = LAY.card.x + LAY.card.w + 14, tw = Math.min(W * .5, 620), cx = clamp(LAY.stove.cx, left + tw / 2, W - mx - tw / 2);   // 提示气泡：灶台正上方的空处，不压菜谱卡
      const top = Math.min(LAY.wok.y, LAY.pot.y);   // 提示气泡贴着锅顶上方，带一个小尖角指向灶台，不悬在墙上
      LAY.tip = rect(Math.max(left, cx - tw / 2), Math.max(LAY.card.y, top - 14 * LAY.u - 30), Math.min(tw, W - mx - left), 30);}
    const hw = clamp(W * .215, 246, 330);
    LAY.hud = rect(W - hw - mx, mh, hw, Math.max(56, ph * .16));
    if (dip) {
      const size=Math.min(W*.205,H*.362);
      LAY.bowl=rect(W*.599-size/2,H*.674-size/2,size,size);
      LAY.shelf=rect(W*.70,H*.294,W*.285,H*.262);
    }
    LAY.bottles = BOTTLES.map((b, i) => ({id: b.id, name: b.name, box: rect(LAY.shelf.x + LAY.shelf.w * i / 5, LAY.shelf.y, LAY.shelf.w / 5, LAY.shelf.h)}));   // 调料瓶一字排开立在台面后排
    const b = LAY.board;
    const cookware = (burn,size) => rect(burn.x-size*.5,burn.y-size*.635,size,size*.94);
    LAY.wok=cookware(LAY.burnL,stW*.438);
    LAY.pot=cookware(LAY.burnR,stW*.427);
    if (dishId==='fish') {
      const w = stW*.48;
      LAY.pot = rect(LAY.burnR.x-w*.5,LAY.burnR.y-w*.74,w,w);
      LAY.plate = rect(fx(.77),fy(.57),pw*.205,ph*.235);
    }
    if (!isBass && dishId!=='shrimp') {
      const w=Math.min(pw*.17,ph*.373);
      LAY[dish.serve]=rect(fx(.882)-w/2,fy(.705)-w/2,w,w);
    }
    if (focus) {
      LAY.card = rect(mx,14,LAY.cardW,ch);
      LAY.tip = rect(W*.26,H*.21,W*.48,34);
      LAY.meter = rect(W*.28,H*.91,W*.44,Math.max(38,H*.06));
      LAY.action = rect(W*.755,H*.894,W*.19,Math.max(42,H*.077));
    }
    if (focus && !dip && (closePan || step==='season') && stage===undefined) stage=cookStage(window.__v2?.ctx?.THREE,dishId,fishId);
    LAY.hero=null;
    if (focus && !dip && stage && (closePan || step==='season')) {
      const R=Math.min(W*.199,H*.342), cx=W*.488, cy=H*.48;
      LAY.p=rect(-.13*W,-H*.212,1.26*W,H*1.31);
      LAY.hero=LAY[dish.vessel]=rect(cx-R,cy-R*.788,2*R,1.576*R);
      LAY.stove=rect(cx-R*1.14,cy-R*.72,R*2.28,R*1.87);
      LAY.knobR=LAY.knobL={x:cx,y:cy+R*1.087,r:H*.041};
      LAY.tip=rect(cx-W*.212,H*.042,W*.424,34);
      LAY.shelf=rect(W*.731,H*.174,W*.26,H*.268);
      LAY.bottles.forEach(({box},i)=>Object.assign(box,rect(LAY.shelf.x+LAY.shelf.w*i/5,LAY.shelf.y,LAY.shelf.w/5,LAY.shelf.h)));
    }
    LAY.boardChip = rect(b.x+b.w*.06,b.cy-b.h*.21,b.w*.88,b.h*.63);
    S.smoke.length = 0; S.fx.length = 0; S.steam.length = 0;   // 窗口变了，旧粒子位置作废
  }
  function chipRectsFor(n) {
    if (isBass && S.act?.k === 'order') {
      const b=LAY.board, fish=rect(b.x+b.w*.05,b.y+b.h*.4,b.w*.90,b.h*.53);
      return n===1 ? [fish] : [rect(b.x+b.w*.08,b.y+b.h*.06,b.w*.22,b.h*.33),fish];
    }   // 砧板上的备料格子（下锅顺序用）
    const b = LAY.board, gap = Math.min(14 * LAY.u, b.w * .04), cw = Math.min((b.w * .92 - gap * (n - 1)) / n, b.h * .62), chh = cw * .92;
    const x0 = b.cx - (cw * n + gap * (n - 1)) / 2, y = b.cy - chh * .55;
    return Array.from({length: n}, (_, i) => rect(x0 + i * (cw + gap), y, cw, chh));
  }
  const knob = () => ((S.act && S.act.k === 'heat' ? S.act.to : dish.vessel) === 'pot' ? LAY.knobR : LAY.knobL);   // 正在烧哪个锅就拧哪边的旋钮
  const vessel = () => LAY[dish.vessel], serve = () => LAY[dish.serve], vesselArt = () => dish.vessel === 'pot' ? (dishId === 'fish' ? 'steamer' : 'pot') : 'wok';
  // ---- 步骤状态机 ----
  const kitchen=makeKitchenFx(cv,{panel:'home'});
  const sound=kitchen.sfx;
  const hands=handWork(dishId,S,LAY,fresh,finishStep,note);
  function startDish() {
    S.t = 0; S.step = 0; S.parts = []; S.score = 0; S.ended = false; S.stepStarted = false;
    S.drag = null; S.note = ''; S.noteT = 0; S.pan = {items: [], cook: 0, burnt: false};
    S.dip={}; S.plateFood = false; S.smoke = []; S.steam = []; S.fx = []; S.tutOn = lesson ? lesson.guide : !tutSeen();
    q('.end').hidden = true; last = performance.now() / 1000;
    beginStep();
  }
  function beginStep() {
    const st = dish.steps[S.step]; S.act = st; S.stepStarted = true;
    S.pour=null; hands.start(); lay(); S.steam.length = 0; S.fx.length = 0;
    S.drag = null; S.w = {inSink: false, prog: 0, hold: false}; S.s = {inBowl: false, t: 0};
    S.ch = {cuts: 0, q: [], marker: 0, ph: rnd(0, 2), zone: .25 + Math.random() * .5, half: .13, hitT: 0};
    S.ord = {got: 0, wrong: 0}; S.h = {fire: -1, cook: 0, stopped: false}; S.se = {cnt: {}, extra: 0};
    S.plateFood = false;
    if (hands.active()) note(hands.hint());
    else if (st.k === 'wash') note('把「' + st.name + '」拖到左边的水槽，然后按住冲水');
    else if (st.k === 'soak') note('把花蛤拖进盐水碗，等它吐干净沙再拖出来');
    else if (st.k === 'chop') note('节奏条来回走，在绿色区间点刀，切得越准越匀');
    else if (st.k === 'order' && isBass) note(hintText());
    else if (st.k === 'order') note('按菜谱顺序把备料拖进' + (st.to === 'pot' ? '汤锅' : '炒锅'));
    else if (st.k === 'heat') note('点灶台旋钮开火，调到' + FIRES[st.fire] + '，到刚好时点「关火起锅」');
    else if (st.k === 'season') note('照菜谱点调料瓶，加完点「调味好了」');
    else if (st.k === 'plate') note('把做好的菜拖到' + (st.to === 'bowl' ? '汤碗' : '盘子里'));
  }
  function finishStep(quality, msg) {
    const st = S.act;
    sound(st.k==='plate'?'bell':quality>=.85?'happy':'meh',.4);quality = clamp(quality, 0, 1);
    if (lesson) {
      if (quality < .7) {beginStep(); lesson.retry(msg); return;}
      if (S.step === dish.steps.length - 1) {S.ended = true; lesson.pass(); return;}
      S.step++; beginStep(); return;
    }
    S.parts.push({k: st.k, name: st.short, w: st.w, q: quality, pts: Math.round(st.w * quality)});
    S.score += Math.round(st.w * quality);
    S.step++; S.drag = null; S.w.hold = false;
    if (S.step >= dish.steps.length) { finishDish(); return; }
    beginStep(); if (msg && !hands.active()) note(msg, false);
  }
  function finishDish() {
    if (S.ended) return;
    S.ended = true; S.drag = null; S.w.hold = false;
    try { localStorage.setItem('xm.home.tut.' + dishId, '1'); } catch (e) { /* 存不了就下次再教 */ }
    const score = clamp(Math.round(S.score), 0, 100), stars = score >= 80 ? 3 : score >= 60 ? 2 : 1;
    showEnd(score, stars);
    call(onEnd, {dish: dishId, score: score, stars: stars, quit: false});
  }
  function quitGame() {
    if (lesson) return lesson.quit();
    if (S.ended) { close(); return; }
    S.ended = true;
    const score = clamp(Math.round(S.score), 0, 100), stars = score >= 80 ? 3 : score >= 60 ? 2 : 1;
    call(onEnd, {dish: dishId, score: score, stars: stars, quit: true});
    close();
  }
  function commentText() {
    if (S.score >= 92) return '火候、调味都刚好，一桌厦门家常味。';
    const CMT = {wash: '洗得马虎了点，下回冲干净', chop: '刀工还不太匀，节奏条进绿区再下刀', order: '下锅顺序乱了，先爆香再放主料', heat: '火候看丢了，看到「刚好」就起锅', season: '调味手重了，照菜谱的量来', plate: '装盘再仔细点就更好看了'};
    const BURN = {squid: '小管煮老了一点，下次早点起锅', fish: '鱼蒸过了，肉就柴了', shrimp: '虾煮久了发硬，变红就该捞', clam: '花蛤煮久了肉会缩，开口就起锅', egg: '蛋炒老了一点，凝固就起锅', greens: '地瓜叶炒过了，颜色发黄', soup: '汤煮过头了，蛋花也老了', noodle: '面煮软了，下次早点起锅'};
    let worst = null; for (const p of S.parts) if (!worst || p.q < worst.q) worst = p;
    if (!worst) return '再来一次吧。';
    if (worst.k === 'heat' && worst.q < .85) return BURN[dishId] || CMT.heat;
    return CMT[worst.k] || '还有进步空间，再来一次。';
  }
  function showEnd(score, stars) {
    q('.title').textContent = dish.name;
    q('.sub').textContent = score + ' 分 · ' + stars + ' 星 · ' + dish.sub;
    q('.stars').innerHTML = [0, 1, 2].map(i => '<i class="' + (i < stars ? 'on' : '') + '">' + (i < stars ? '★' : '☆') + '</i>').join('');
    q('.rows').innerHTML = S.parts.map(p => '<div><span>' + p.name + '</span><b>' + p.pts + '/' + p.w + '</b></div>').join('');
    q('.cmt').textContent = commentText();
    const pc = q('.pic'), g = pc.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, pc.width, pc.height); g.scale(pc.width / 104, pc.height / 104);
    if (fresh.plated) {
      pc.width = 720; pc.height = 270; pc.style.cssText = 'width:100%;height:auto;max-width:340px';
      fresh.draw(g,'fish',360,135,700,3);
    } else if(fresh.ready){
      pc.width=460;pc.height=460;pc.style.cssText='width:min(205px,27vh);height:auto';
      fresh.plate(g,230,230,443);
    } else drawDish(g, dishId, 52, 52, 96);
    q('.end').hidden = false;
  }
  // ---- 各步骤的操作 ----
  function finishWash() {
    const p = clamp(S.w.prog, 0, 200), q = p <= 128 ? 1 : clamp(1 - (p - 128) / 70, .45, 1);
    finishStep(q, p > 140 ? '冲太久了，鲜味都冲掉了' : '洗得干干净净');
  }
  function takeSoak() {
    const st = S.act, t = S.s.t, need = st.secs || 7;
    let q;
    if (t < need * .9) q = clamp(.3 + .6 * (t / need), 0, .9);
    else if (t <= need * 1.7) q = 1;
    else q = clamp(1 - (t - need * 1.7) / 40, .65, 1);
    finishStep(q, q >= .95 ? '花蛤把沙吐干净了' : '吐沙时间不够，花蛤有点牙碜');
  }
  function doChop() {
    sound("chop",.7);
    const st = S.act; if (S.ch.cuts >= st.cuts) return;
    const d = Math.abs(S.ch.marker - S.ch.zone) / S.ch.half, q = clamp(1 - d * .85, 0, 1);
    S.ch.q.push(q); S.ch.cuts++; S.ch.hitT = .18; S.ch.zone = .22 + Math.random() * .56;
    addFx(LAY.board.cx + rnd(-LAY.board.w * .2, LAY.board.w * .2), LAY.board.cy, '#f5d9a4', 4, 90);
    if (S.ch.cuts >= st.cuts) { const avg = S.ch.q.reduce((a, b) => a + b, 0) / S.ch.q.length; finishStep(avg, avg > .75 ? '刀工不错，切得匀' : '切得不太匀，下次看准绿区'); }
    else note(q > .6 ? '笃！' : '切偏了，看准绿色区间再下刀', q <= .3);
  }
  function cycleFire() {
    const st = S.act; if (st.k !== 'heat' || S.h.stopped) return;
    sound('seal',.5);
    S.h.fire = S.h.fire >= 2 ? -1 : S.h.fire + 1;
    if (S.h.fire < 0) note('关火了，可别让锅凉了', true); else note('火候：' + FIRES[S.h.fire]);
  }
  function finishHeat(auto) {
    const st = S.act; if (S.h.stopped) return;
    const usedFire = S.h.fire; S.h.stopped = true; S.h.fire = -1;
    const cr = S.h.cook / st.secs; let q;
    if (auto) q = .06;
    else if (cr >= .92 && cr <= 1.14) q = 1;
    else if (cr < .92) q = clamp(.25 + .75 * (cr / .92), 0, .94);
    else if (cr <= 1.9) q = 1 - .6 * ((cr - 1.14) / .76);
    else q = .1;
    if (usedFire !== st.fire) q *= lesson ? 0 : .82;
    S.pan.cook = cr; S.pan.burnt = auto || cr > 1.9;
    addFx(panCx(), panTop(), auto ? '#5a4a3a' : '#ffcf6a', auto ? 8 : 5, 90);
    finishStep(q, auto ? '烧焦了，黑烟都起来了' : q > .9 ? '火候正好，起锅' : '火候差了点');
  }
  function startSeason(id) {
    const st = S.act;
    if (lesson && (S.se.cnt[id] || 0) >= (st.need[id] || 0)) return lesson.retry('不需要再加' + ingName[id]);
    if (!S.se.cnt[id]) S.se.cnt[id] = 0;
    S.se.cnt[id]++;
    if(dishId==='shrimp') S.dip={...S.se.cnt};
    sound(id==='salt'||id==='sugar'?'shake':'plop',.35);
    S.pour={id,start:S.t};
    const req = st.need[id] || 0;
    if (req) note('加了 1 下' + ingName[id] + '（' + S.se.cnt[id] + '/' + req + '）');
    else { S.se.extra++; note('菜谱没让你加' + ingName[id] + '，手重了', true); }
    addFx(seasonTargetX(), seasonTargetY(), '#e8b46a', 4, 60);
  }
  function finishSeason() {
    const st = S.act; let err = S.se.extra;
    for (const k in st.need) err += Math.abs((S.se.cnt[k] || 0) - st.need[k]);
    const q = clamp(1 - err * .4, 0, 1);
    finishStep(q, q > .9 ? '调味刚好' : '调味差了点，照菜谱的量来');
  }
  function dropChip(p) {
    const st = S.act, d = S.drag; if (!d) return; S.drag = null;
    if (st.k === 'wash') { if (inRect(LAY.sink, p.x, p.y, 12)) { S.w.inSink = true; S.w.prog = 0; note('按住水槽冲水，冲到「干净」就松手'); } else note('把' + (st.name || ingName[st.item]) + '拖到左边水槽里', true); return; }
    if (st.k === 'soak') { if (S.s.inBowl) { takeSoak(); } else if (inRect(LAY.saltbowl, p.x, p.y, 12) || inRect(LAY.sink, p.x, p.y, 12)) { S.s.inBowl = true; S.s.t = 0; note('花蛤在盐水里吐沙，等水变浑、沙吐干净'); } else note('把花蛤拖进盐水碗里', true); return; }
    if (st.k === 'order') {
      const v = vessel(); if (!inRect(v, p.x, p.y, 14)) { note('拖到' + (st.to === 'pot' ? '汤锅' : '炒锅') + '里再松手', true); return; }
      const want = st.items[S.ord.got];
      if (d.id === want) { sound(dish.vessel==='pot'?'plop':'sizzle_burst',.62);S.ord.got++; S.pan.items.push(d.id); addFx(p.x, p.y, '#ffd27a', 5, 80); if (S.ord.got >= st.items.length) finishStep(clamp(1 - S.ord.wrong * .34, 0, 1), S.ord.wrong ? '下锅了，顺序错了 ' + S.ord.wrong + ' 次' : '下锅顺序全对'); else note('下了' + ingName[d.id] + '，接着下一样'); }
      else { if (lesson) return lesson.retry('先下' + ingName[want]); S.ord.wrong++; note('顺序不对：该先下「' + ingName[want] + '」', true); }
      return;
    }
    if (st.k === 'plate') { if (inRect(serve(), p.x, p.y, 16)) { S.plateFood = true; addFx(serve().cx, serve().cy, '#ffd27a', 8, 90); finishStep(1, '装好盘了，冒热气'); } else note('拖到' + (st.to === 'bowl' ? '汤碗' : '盘子里'), true); }
  }
  function addFx(x, y, color, n, spd) {
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), sp = rnd(spd * .4, spd); S.fx.push({x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: rnd(.3, .7), max: .7, c: color, r: rnd(1.6, 3.2)}); }
  }
  function addSteam(x, y, r, dark) {
    if (S.steam.length > 70) S.steam.shift();
    S.steam.push({x: x + rnd(-r, r), y: y, vy: rnd(-34, -16), r: r * (dark ? rnd(.45, .85) : rnd(.25, .5)), life: rnd(.8, 1.5), max: 1.5, dark: !!dark});
  }
  // ---- 灶上的位置 ----
  const panCx = () => vessel().cx;
  const panTop = () => vessel().y + vessel().h * .18;
  const panS = () => Math.min(vessel().w, vessel().h) * .9;
  const seasonTargetX = () => S.act.to === 'bowl' ? LAY.bowl.cx : panCx();
  const seasonTargetY = () => S.act.to === 'bowl' ? LAY.bowl.y+LAY.bowl.h*.437 : vessel().y + vessel().h * .42;
  // ---- 更新 ----
  function update(dt) {
    if(!S.ended) hands.tick(dt);
    const heat=!S.ended && S.act?.k==='heat' && S.h.fire>=0;
    sound('sizzle',heat?.14+.115*S.h.fire:0);
    sound('pour',!S.ended&&S.w.hold?.45:0);
    if(heat && S.h.cook>=S.act.secs*.92&&!S.h.chime){
      S.h.chime=true; sound('bell',.37);
    }
    if(!S.ended && S.motion?.down && S.motion.progress>=(S.motion.lastTick||0)+.24){
      S.motion.lastTick=S.motion.progress;
      sound(S.act.k==='mix'?'plop':'sizzle_burst',.27);
    }
    S.t += dt; S.dt = dt; S.noteT = Math.max(0, S.noteT - dt);
    if (!S.ended) {
      const st = S.act;
      if (st) {
        if (st.k === 'wash') { if (S.w.inSink && S.w.hold) { S.w.prog += dt * 44; if (lesson) S.w.prog = Math.min(110, S.w.prog); if (S.w.prog >= 168) finishWash(); } }
        else if (st.k === 'soak') { if (S.s.inBowl) S.s.t += dt; }
        else if (st.k === 'chop') { S.ch.ph = (S.ch.ph + dt * .82) % 2; S.ch.marker = S.ch.ph < 1 ? S.ch.ph : 2 - S.ch.ph; S.ch.hitT = Math.max(0, S.ch.hitT - dt); }
        else if (st.k === 'heat' && S.h.fire >= 0 && !S.h.stopped) {
          S.h.cook += dt * FRATE[S.h.fire];
          if (lesson) S.h.cook = Math.min(S.h.cook, st.secs); if (S.h.cook > st.secs * 2.05) finishHeat(true);
        }
      }
      // 锅上冒热气 / 焦了冒黑烟；装好盘也冒热气
      if (st && st.k === 'heat' && S.h.fire >= 0 && S.h.cook > st.secs * .25 && Math.random() < dt * (S.h.cook > st.secs * 1.5 ? 24 : 8)) addSteam(panCx(), panTop(), Math.min(vessel().w, vessel().h) * .16, S.h.cook > st.secs * 1.5);
    }
    if (!S.plateFood && ['season','fold','plate'].includes(S.act?.k) && (dishId!=='noodle'||S.act.k!=='season') && Math.random()<dt*6)
      addSteam(vessel().cx,vessel().cy,vessel().w*.21,false);
    if (S.plateFood && Math.random() < dt * 4) addSteam(serve().cx, serve().y + serve().h * .2, serve().w * .22, false);
    for (let i = S.fx.length - 1; i >= 0; i--) { const f = S.fx[i]; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 160 * dt; f.life -= dt; if (f.life <= 0) S.fx.splice(i, 1); }
    for (let i = S.steam.length - 1; i >= 0; i--) { const s = S.steam[i]; s.y += s.vy * dt; s.x += Math.sin(S.t * 1.7 + s.r) * 6 * dt; s.life -= dt; s.r += dt * 5; if (s.life <= 0) S.steam.splice(i, 1); }
  }
  // ---- 画：厨房底图（独立模式才画；场景模式全透明） ----
  function drawBackdrop() {
    const W = L.w, H = L.h;
    if (hasArt('bg_wall')) { const im = ART.bg_wall, k = Math.max(W / im.width, H * .62 / im.height); ctx.save(); ctx.drawImage(im, W / 2 - im.width * k / 2, 0, im.width * k, im.height * k); ctx.restore(); }
    else {
      const g = ctx.createLinearGradient(0, 0, 0, H * .62);
      g.addColorStop(0, '#f7efe1'); g.addColorStop(.7, '#efe2cf'); g.addColorStop(1, '#e2d3bd');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * .62);
      ctx.strokeStyle = 'rgba(190,172,148,.35)'; ctx.lineWidth = 1;   // 白色小地铁砖墙
      const tw = Math.max(46, W * .036), th = Math.max(18, H * .026);
      for (let y = 0, r = 0; y < H * .56; y += th, r++) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        for (let x = (r % 2) * tw / 2; x < W; x += tw) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + th); ctx.stroke(); }
      }
      const cabH = H * .105, cw2 = W * .24;   // 吊柜四扇门
      for (let i = 0; i < 4; i++) { const x = W * .02 + i * cw2, wg = ctx.createLinearGradient(0, 0, 0, cabH); wg.addColorStop(0, '#f3e6d2'); wg.addColorStop(1, '#d9c2a0'); ctx.fillStyle = wg; ctx.fillRect(x + 2, 0, cw2 - 4, cabH); ctx.strokeStyle = 'rgba(150,115,75,.45)'; ctx.lineWidth = 1.2; ctx.strokeRect(x + 2, 0, cw2 - 4, cabH); ctx.fillStyle = 'rgba(120,90,55,.55)'; ctx.fillRect(x + cw2 * .5 - 9 * LAY.u, cabH * .8, 18 * LAY.u, 3 * LAY.u); }
      ctx.fillStyle = 'rgba(60,35,15,.2)'; ctx.fillRect(W * .02, cabH, W * .96, H * .008);
    }
    const lg = ctx.createRadialGradient(W * .5, H * .1, 0, W * .5, H * .25, Math.max(W, H) * .6);   // 暖光
    lg.addColorStop(0, 'rgba(255,214,150,.28)'); lg.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
  }
  // ---- 画：台面 ----
  function drawPanel() {
    const p = LAY.p, rad = Math.min(p.h * .09, 30);
    ctx.save(); ctx.shadowColor = scene?'rgba(16,7,2,.42)':'transparent'; ctx.shadowBlur = 28; ctx.shadowOffsetY = 10;
    if (hasArt('bg_kitchen')) { ctx.save(); rr(p.x, p.y, p.w, p.h, rad); ctx.clip(); const im = ART.bg_kitchen, k = Math.max(p.w / im.width, p.h / im.height); ctx.drawImage(im, p.x + p.w / 2 - im.width * k / 2, p.y + p.h / 2 - im.height * k / 2, im.width * k, im.height * k); ctx.restore(); }
    else {
      const g = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      g.addColorStop(0, '#f6efe2'); g.addColorStop(.55, '#ece1cd'); g.addColorStop(1, '#ddcdb2');
      ctx.fillStyle = g; rr(p.x, p.y, p.w, p.h, rad); ctx.fill();
      ctx.save(); rr(p.x, p.y, p.w, p.h, rad); ctx.clip();   // 石英石台面的细纹 + 前沿
      ctx.strokeStyle = 'rgba(180,160,130,.16)'; ctx.lineWidth = 1;
      for (let i = 0; i < 26; i++) { const x = p.x + (i * 137) % p.w, y = p.y + (i * 89) % p.h; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 3 + (i % 4), y + 1); ctx.stroke(); }
      ctx.fillStyle = 'rgba(120,90,55,.14)'; ctx.fillRect(p.x, p.y + p.h * .93, p.w, p.h * .07);
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(p.x, p.y, p.w, 2);
      ctx.restore();
    }
    ctx.restore();
    if (!scene) return;
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; rr(p.x + 1, p.y + 1, p.w - 2, p.h - 2, rad); ctx.stroke(); ctx.restore();
  }
  // ---- 画：水槽、砧板、刀、盐水碗 ----
  function drawSink() {
    const r = LAY.sink, u = LAY.u;
    if (!artFitG(ctx, 'sink', r.cx, r.cy, r.w * 1.3, r.h * 1.12)) {
      ctx.save();
      const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h); g.addColorStop(0, '#eef2f2'); g.addColorStop(.55, '#d6dcde'); g.addColorStop(1, '#aab3b7');
      ctx.fillStyle = g; rr(r.x, r.y, r.w, r.h, 10 * u); ctx.fill(); ctx.strokeStyle = 'rgba(90,100,104,.55)'; ctx.lineWidth = 1.5; rr(r.x, r.y, r.w, r.h, 10 * u); ctx.stroke();
      const ix = r.x + r.w * .12, iy = r.y + r.h * .17, iw = r.w * .76, ih = r.h * .62, ig = ctx.createLinearGradient(0, iy, 0, iy + ih);
      ig.addColorStop(0, '#8f999d'); ig.addColorStop(1, '#c3cbcf'); ctx.fillStyle = ig; rr(ix, iy, iw, ih, 8 * u); ctx.fill(); ctx.strokeStyle = 'rgba(70,80,84,.4)'; ctx.lineWidth = 1.2; rr(ix, iy, iw, ih, 8 * u); ctx.stroke();
      el(ctx, r.cx, iy + ih * .58, iw * .17, ih * .09, 0, '#6f7a7e');   // 下水口
      ctx.strokeStyle = '#d7dee0'; ctx.lineWidth = Math.max(3, 4.6 * u); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(r.x + r.w * .16, r.y + r.h * .05); ctx.lineTo(r.x + r.w * .16, r.y - 20 * u); ctx.quadraticCurveTo(r.x + r.w * .16, r.y - 30 * u, r.cx, r.y - 30 * u); ctx.lineTo(r.cx, r.y + 2 * u); ctx.stroke();
      ctx.restore();
    }
    if (S.act && !S.ended && S.act.k === 'wash') {   // 水槽高亮
      pulseRect(r, 'rgba(110,190,235,.85)');
      if (S.w.inSink) {
        const size = S.act.item === 'fish' ? r.w*.95 : Math.min(r.w,r.h)*.66;
        if (!fresh.draw(ctx,S.act.item,r.cx,r.cy+r.h*.17,size,0,false,-.14))
          drawRaw(ctx,S.act.item,r.cx,r.cy+r.h*.15,size);
      }
      if (S.w.hold && S.w.inSink) {   // 冲水：水柱 + 水花
        ctx.save(); ctx.strokeStyle = 'rgba(150,215,245,.85)'; ctx.lineWidth = Math.max(2, 3.4 * u); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(r.cx, r.y + r.h*.19); ctx.lineTo(r.cx, r.y + r.h * .67 + Math.sin(S.t * 20) * 2 * u); ctx.stroke();
        ctx.fillStyle = 'rgba(180,230,250,.75)';
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(r.cx + Math.sin(S.t * 9 + i) * r.w * .12, r.y + r.h * .65 + Math.cos(S.t * 7 + i) * r.h*.06, 1.8 * u, 0, TAU); ctx.fill(); }
        ctx.restore();
      }
    }
  }
  function drawBoard() {
    const r = LAY.board, u = LAY.u;
    if (hasArt('board')) artFitG(ctx, 'board', r.cx, r.cy, r.w * 1.12, r.h * 1.02);
    else {
      ctx.save(); ctx.shadowColor = 'rgba(40,20,5,.3)'; ctx.shadowBlur = 14 * LAY.u; ctx.shadowOffsetY = 6 * LAY.u; const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h); g.addColorStop(0, '#d9b07a'); g.addColorStop(1, '#bd8f58');
      ctx.fillStyle = g; rr(r.x, r.y, r.w, r.h, 12 * u); ctx.fill();
      ctx.strokeStyle = 'rgba(120,80,40,.5)'; ctx.lineWidth = 1.4; rr(r.x, r.y, r.w, r.h, 12 * u); ctx.stroke();
      ctx.strokeStyle = 'rgba(130,90,45,.28)'; ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(r.x + r.w * i / 4, r.y + 5 * u); ctx.quadraticCurveTo(r.x + r.w * (i + .5) / 4, r.y + r.h * .5, r.x + r.w * i / 4, r.y + r.h - 5 * u); ctx.stroke(); }
      ctx.restore();
    }
    if (S.act && !S.ended && S.act.k === 'chop') pulseRect(r, 'rgba(255,190,70,.85)');
    if (!['chop','mix'].includes(S.act?.k)) drawKnife();
  }
  function drawKnife() {   // 菜刀：切的时候会抬起落下
    const r = LAY.board, u = LAY.u, ch = S.act && S.act.k === 'chop';
    const lift = ch && S.ch.hitT > 0 ? Math.sin((1 - S.ch.hitT / .18) * Math.PI) * 10 * u : 0;
    const cutting = ch && dishId==='fish' && S.ch.cuts >= 2;
    const x = r.x + r.w * (cutting ? .475 + (S.ch.cuts-2)*.122 : ch ? .30 : .66);
    const y = r.y + r.h * (ch ? (cutting ? .44 : .29) : .19) - lift*3;   // 刀平放在砧板右上角（切的时候抬起落下）
    if(ch)grip(ctx,x+r.w*.20,y-r.h*.035,Math.min(r.w*.21,62),.28);
    if (hasArt('knife')) { ctx.save(); ctx.translate(x, y); ctx.rotate((cutting ? -.95 : -.12) + (ch ? Math.sin(S.t * 3) * .04 : 0) - (lift ? .15 : 0)); artFitG(ctx, 'knife', 0, 0, r.w * .58, r.h * .32); ctx.restore(); return; }
    ctx.save(); ctx.translate(x, y); ctx.rotate(-.7 + (ch && S.ch.hitT > 0 ? -Math.sin((1 - S.ch.hitT / .18) * Math.PI) * .3 : 0));
    ctx.fillStyle = '#d9dde0'; ctx.strokeStyle = 'rgba(90,90,90,.55)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-6 * u, -22 * u); ctx.lineTo(8 * u, -22 * u); ctx.lineTo(14 * u, 18 * u); ctx.lineTo(-14 * u, 18 * u); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a2a1a'; rr(-5 * u, 16 * u, 10 * u, 20 * u, 3 * u); ctx.fill(); ctx.restore();
  }
  function drawSaltBowl() {
    const r = LAY.saltbowl, u = LAY.u;
    if (!artFitG(ctx, 'saltbowl', r.cx, r.cy, r.w * 1.2, r.h * 1.15)) { ctx.save(); el(ctx, r.cx, r.cy + r.h * .05, r.w * .36, r.h * .26, 0, '#fffdf8', 'rgba(160,140,115,.55)', 1.4); el(ctx, r.cx, r.cy + r.h * .01, r.w * .29, r.h * .19, 0, 'rgba(176,210,224,.8)'); ctx.fillStyle = '#fffdf8'; ctx.beginPath(); ctx.ellipse(r.cx, r.cy + r.h * .06, r.w * .16, r.h * .055, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    if (S.act && !S.ended && (S.act.k === 'soak' || (S.act.k === 'wash' && S.act.item === 'clam'))) pulseRect(r, 'rgba(110,190,235,.8)');
    if (S.act && S.act.k === 'soak' && S.s.inBowl) {
      const ready = S.s.t >= (S.act.secs || 7) * .9;
      drawRaw(ctx, 'clam', r.cx, r.cy - r.h * .02, Math.min(r.w, r.h) * .42);
      if (S.s.t > .3) { ctx.save(); ctx.fillStyle = 'rgba(150,120,80,' + Math.min(.35, S.s.t * .04) + ')'; ctx.beginPath(); ctx.ellipse(r.cx, r.cy - r.h * .02, r.w * .27, r.h * .17, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 3; i++) { const ph = (S.t * .7 + i * .37) % 1; ctx.beginPath(); ctx.arc(r.cx - r.w * .12 + i * r.w * .12, r.cy + r.h * .02 - ph * r.h * .16, 1.6 * u + ph * 1.2 * u, 0, TAU); ctx.fill(); } ctx.restore(); }
      if (ready) { ctx.save(); ctx.globalAlpha = .5 + .5 * Math.sin(S.t * 5); ctx.fillStyle = '#4a9e6a'; ctx.beginPath(); ctx.arc(r.x + r.w * .9, r.y + r.h * .12, 4.5 * u, 0, TAU); ctx.fill(); ctx.restore(); lab('吐好了', r.cx, r.y - 8 * u, fs(9.5), '#4a9e6a'); }
    }
  }

  // ---- 画：燃气灶、锅、火、锅里的东西 ----
  function drawStove() {
    const r = LAY.stove, u = LAY.u;
    if (hasArt('stove')) { ctx.save(); ctx.globalAlpha = .32; ctx.filter='blur('+r.h*.032+'px)'; el(ctx, r.cx, r.y + r.h * .938, r.w * .462, r.h * .054, 0, '#2a1a0c'); ctx.restore(); artFitG(ctx, 'stove', r.cx, r.cy, r.w, r.h); }   // 灶台图正好铺满 LAY.stove（锅、旋钮都按它算）
    else {
      ctx.save(); const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      g.addColorStop(0, '#e7e9e8'); g.addColorStop(.6, '#cfd3d2'); g.addColorStop(1, '#aeb4b3');
      ctx.fillStyle = g; rr(r.x, r.y + r.h * .18, r.w, r.h * .58, 14 * u); ctx.fill();
      ctx.strokeStyle = 'rgba(80,90,90,.35)'; ctx.lineWidth = 1.6; rr(r.x, r.y + r.h * .18, r.w, r.h * .58, 14 * u); ctx.stroke();
      for (const b of [LAY.burnL, LAY.burnR]) { el(ctx, b.x, b.y, LAY.ring.rx * 1.3, LAY.ring.ry * 1.3, 0, 'rgba(55,60,62,.5)'); el(ctx, b.x, b.y, LAY.ring.rx, LAY.ring.ry, 0, 'rgba(40,44,46,.55)'); }
      ctx.restore();
    }
    drawFlames(false);   // 火圈后半圈的火苗先画（被锅挡住大半），锅画完再画前半圈：火从锅底四周露出来
    if(fresh.hasPans){
      fresh.pot(ctx,LAY.wok,false);
      if(!fresh.steam(ctx,LAY.pot,S))fresh.pot(ctx,LAY.pot,true);
    } else {const pc = panCr(), pv = vessel();   // 锅里有菜、熟度图到了：画锅内图代替空锅
      if (pc != null && pv === LAY.wok) drawPan(ctx, dishId, LAY.wok, pc); else drawVessel(LAY.wok, 'wok');
      if (!fresh.steam(ctx,LAY.pot,S)) {if (pc != null && pv === LAY.pot) drawPan(ctx, dishId, LAY.pot, pc); else drawVessel(LAY.pot, dishId === 'fish' ? 'steamer' : 'pot');}}
    drawFlames(true);
    drawPanFood();
    drawKnob();
    if (S.act && !S.ended && S.act.k === 'heat') pulseRect(S.act.to === 'pot' ? LAY.pot : LAY.wok, 'rgba(255,150,60,.85)');
    if (S.act && !S.ended && S.act.k === 'season' && S.act.to !== 'bowl') pulseRect(vessel(), 'rgba(240,180,90,.7)');
  }
  function drawFlames(front) {   // 火苗：沿火圈一圈冒出来，档位越大越旺；front=false 画后半圈（锅后面），true 画前半圈（锅底前面）
    if (!(S.act && S.act.k === 'heat' && S.h.fire >= 0 && !S.h.stopped)) return;
    const b = S.act.to === 'pot' ? LAY.burnR : LAY.burnL, R = LAY.ring, lvl = S.h.fire + 1, n = 14;
    if (!front) { ctx.save(); const gg = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, R.rx * 1.8); gg.addColorStop(0, 'rgba(255,150,60,' + (.22 + .07 * lvl) + ')'); gg.addColorStop(1, 'rgba(255,90,20,0)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(b.x, b.y, R.rx * 1.8, R.ry * 1.8, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, sy = Math.sin(a); if ((sy > 0) !== front) continue;
      const x = b.x + Math.cos(a) * R.rx, y = b.y + sy * R.ry, hh = R.ry * (.55 + .28 * lvl) * (.7 + .4 * Math.sin(S.t * 11 + i * 1.9)) * (front ? .4 : 1), bw = R.rx * .12;
      const g = ctx.createLinearGradient(0, y, 0, y - hh); g.addColorStop(0, 'rgba(120,170,255,.9)'); g.addColorStop(.25, 'rgba(255,214,96,.95)'); g.addColorStop(.6, 'rgba(255,138,38,.8)'); g.addColorStop(1, 'rgba(255,70,20,0)');
      ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - bw, y); ctx.quadraticCurveTo(x - bw * .3, y - hh * .6, x + Math.cos(a) * bw, y - hh); ctx.quadraticCurveTo(x + bw * .3, y - hh * .6, x + bw, y); ctx.fill(); ctx.restore();
    }
  }

  function drawVessel(r, name) {
    if (hasArt(name)) { artFitG(ctx, name, r.cx, r.cy, r.w, r.h); return; }   // 框和插画同比例（lay 里按 SEAT 算的），正好铺满
    ctx.save();
    if (name === 'wok') {
      ctx.save(); ctx.shadowColor = 'rgba(40,20,5,.32)'; ctx.shadowBlur = 14 * LAY.u; ctx.shadowOffsetY = 7 * LAY.u; el(ctx, r.cx, r.cy + r.h * .10, r.w * .47, r.h * .33, 0, '#2a2826', 'rgba(15,12,10,.75)', 2); ctx.restore();
      el(ctx, r.cx, r.cy + r.h * .03, r.w * .44, r.h * .29, 0, '#403c39', 'rgba(20,16,14,.6)', 1.4);
      el(ctx, r.cx, r.cy + r.h * .02, r.w * .355, r.h * .215, 0, '#5a5552');
      ctx.strokeStyle = '#8a7458'; ctx.lineWidth = Math.max(3, 7 * LAY.u); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(r.x + r.w * .82, r.y + r.h * .36); ctx.lineTo(r.x + r.w * 1.04, r.y + r.h * .22); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = Math.max(2, 3 * LAY.u); ctx.beginPath(); ctx.arc(r.cx - r.w * .08, r.cy + r.h * .01, r.w * .29, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke();
    } else if (name === 'pot') {
      ctx.save(); ctx.shadowColor = 'rgba(40,20,5,.3)'; ctx.shadowBlur = 14 * LAY.u; ctx.shadowOffsetY = 7 * LAY.u;
      const g = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0); g.addColorStop(0, '#aeb6ba'); g.addColorStop(.35, '#eef2f3'); g.addColorStop(1, '#9aa3a7');
      ctx.fillStyle = g; rr(r.x + r.w * .1, r.y + r.h * .30, r.w * .8, r.h * .54, 12 * LAY.u); ctx.fill();
      ctx.strokeStyle = 'rgba(90,100,104,.55)'; ctx.lineWidth = 1.4; rr(r.x + r.w * .1, r.y + r.h * .30, r.w * .8, r.h * .54, 12 * LAY.u); ctx.stroke(); ctx.restore();
      el(ctx, r.cx, r.y + r.h * .30, r.w * .4, r.h * .065, 0, '#cbd3d6', 'rgba(90,100,104,.4)', 1.2);
      el(ctx, r.cx, r.y + r.h * .22, r.w * .3, r.h * .055, 0, '#dbe2e4', 'rgba(90,100,104,.4)', 1.2);
      ctx.fillStyle = '#7f8a8e'; rr(r.cx - r.w * .05, r.y + r.h * .10, r.w * .1, r.h * .07, 3 * LAY.u); ctx.fill();
      ctx.strokeStyle = '#8d989c'; ctx.lineWidth = Math.max(2, 3.6 * LAY.u); ctx.beginPath(); ctx.moveTo(r.x, r.y + r.h * .45); ctx.lineTo(r.x + r.w * .09, r.y + r.h * .45); ctx.moveTo(r.x + r.w * .91, r.y + r.h * .45); ctx.lineTo(r.x + r.w, r.y + r.h * .45); ctx.stroke();

    } else {   // 蒸笼：两节竹屉、竹条纹、盖沿
      for (let i = 0; i < 2; i++) {
        const y = r.y + r.h * (.34 + i * .17), w2 = r.w * .42;
        ctx.fillStyle = i ? '#e0c393' : '#cfa970'; ctx.strokeStyle = 'rgba(120,80,40,.45)'; ctx.lineWidth = 1.2; ctx.fillRect(r.cx - w2, y, w2 * 2, r.h * .11); ctx.strokeRect(r.cx - w2, y, w2 * 2, r.h * .11);
        ctx.strokeStyle = 'rgba(150,105,50,.35)'; for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.moveTo(r.cx - w2 + w2 * 2 * k / 6, y); ctx.lineTo(r.cx - w2 + w2 * 2 * k / 6, y + r.h * .11); ctx.stroke(); }
        ctx.fillStyle = i ? '#d8b57e' : '#c9a267'; ctx.strokeStyle = 'rgba(120,80,40,.45)'; ctx.beginPath(); ctx.ellipse(r.cx, y, w2, r.h * .09, 0, 0, TAU); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#b98a52'; ctx.beginPath(); ctx.ellipse(r.cx, r.y + r.h * .30, r.w * .44, r.h * .1, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function panCr() {   // 这一帧锅里该显示的熟度；null = 不画锅内图
    const st = S.act; if (!st || S.plateFood || !panReady(dishId)) return null;
    if (st.k === 'heat') return st.liquid ? null : S.h.cook / st.secs;
    if (st.k === 'season' || st.k === 'plate') return S.pan.cook || 1;
    return null;
  }
  function drawPanFood() {
    const st = S.act; if (!st) return;
    const r = vessel(), u = LAY.u;
    if (S.plateFood || fresh.plated || (dishId==='fish' && fresh.hasPans) || fresh.cook(ctx,r,S,dish.vessel==='pot')) return;
    if (st.k === 'order') {   // 已经下锅的备料
      const n = S.pan.items.length;
      for (let i = 0; i < n; i++) drawRaw(ctx, S.pan.items[i], r.cx + (i - (n - 1) / 2) * r.w * .16, r.y + r.h * .34, Math.min(r.w, r.h) * .22);
      return;
    }
    if (panCr() != null) return;   // 已经画成锅内图了
    const fy = r.y + r.h * (dish.vessel === 'wok' ? .53 : .42), fsz = Math.min(r.w, r.h) * (dish.vessel === 'wok' ? .92 : .78);
    if (st.k === 'heat') {
      if (st.liquid) {   // 烧水 / 煮汤底
        ctx.save(); el(ctx, r.cx, fy, r.w * .3, r.h * .14, 0, st.liquidColor || '#eaf3f0'); ctx.restore();
        for (let i = 0; i < 3; i++) { const a = .35 + .3 * Math.sin(S.t * 3 + i * 2); ctx.fillStyle = 'rgba(255,255,255,' + a + ')'; ctx.beginPath(); ctx.arc(r.cx - r.w * .1 + i * r.w * .1, fy - r.h * .04 + (i % 2) * 6 * u, 2.4 * u, 0, TAU); ctx.fill(); }
      } else drawFood(ctx, dishId, r.cx, fy, fsz, S.h.cook / st.secs);
      return;
    }
    if (st.k === 'season' || st.k === 'plate') drawFood(ctx, dishId, r.cx, fy, fsz, S.pan.cook || 1);
  }
  function drawKnob() {
    const k = knob(), st = S.act, on = st && st.k === 'heat';
    const f = S.h.fire, ang = f < 0 ? -2.2 : -1.35 + f * .42;
    ctx.save();
    if (on) { ctx.strokeStyle = 'rgba(255,180,80,' + (.5 + .45 * Math.sin(S.t * 5)) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(k.x, k.y, k.r * 1.35, 0, TAU); ctx.stroke(); }
    el(ctx, k.x, k.y, k.r, k.r, 0, '#6f7476', 'rgba(30,32,33,.7)', 2);
    el(ctx, k.x, k.y, k.r * .78, k.r * .78, 0, '#c7cdcf');
    ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = Math.max(2, 3 * LAY.u); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(k.x + Math.cos(ang) * k.r * .72, k.y + Math.sin(ang) * k.r * .72); ctx.stroke();
    ctx.restore();
    const name = f < 0 ? '关火' : FIRES[f];
    lab(name, k.x + k.r * 1.35, k.y, fs(11), on ? '#ffcf7a' : 'rgba(255,240,214,.95)', 'left');   // 档位字写在旋钮右边（下面挨着火候条）
  }
  // ---- 画：调料架、盘子、碗、操作按钮、备料 ----
  function drawPour(){
    if (!S.pour || S.act.k!=='season')return;
    const {id,start}=S.pour,t=(S.t-start)/.56;
    if (t>=1)return;
    const x=seasonTargetX(),y=seasonTargetY(),h=Math.min(vessel().h*.54,115),u=Math.sin(t*Math.PI);
    ctx.save();
    ctx.globalAlpha=Math.min(1,u*4);
    const dry=id==='sugar'||id==='salt';
    if(!dry){
      ctx.strokeStyle=({oil:'#e9ad32bc',soy:'#61290af0',shacha:'#bc5017'})[id];
      ctx.lineWidth=id==='shacha'?8:4;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(x+10,y-h);ctx.quadraticCurveTo(x-1,y-h*.72,x,y);ctx.stroke();
    }else{
      ctx.fillStyle='#fffce8';
      for(let i=0;i<26;i++)ctx.fillRect(x+Math.sin(i*4.31)*10,y-h*((t*2+i*.37)%1),2,3);
    }
    if(!LAY.hero){ctx.translate(x+12,y-h);ctx.rotate(-2.28);artFitG(ctx,id,0,h*.42,h*.57,h*.97);}
    ctx.restore();
  }
  function drawShelf() {
    const r = LAY.shelf, u = LAY.u;
    // 调料瓶直接立在台面上（每个瓶子底下一小块影子）
    const need = S.act && S.act.k === 'season' ? S.act.need : null;
    LAY.bottles.forEach(b => {
      const box = b.box, bw = box.w * .92, bh = box.h * .86;
      if(!LAY.hero){
        ctx.save();
        if(S.pour?.id===b.id) ctx.globalAlpha=1-Math.min(1,4*Math.sin(Math.PI*Math.min(1,(S.t-S.pour.start)/.56)));
        ctx.save(); ctx.globalAlpha *= .2; el(ctx, box.cx, box.y + box.h * .86, bw * .36, box.h * .035, 0, '#2a1a0c'); ctx.restore();
        drawBottle(ctx, b.id, box.cx, box.y + box.h * .88, bw, bh);
        ctx.restore();
      }
      if (need && need[b.id]) {
        ctx.save(); ctx.strokeStyle = 'rgba(255,180,70,' + (.45 + .4 * Math.sin(S.t * 5)) + ')'; ctx.lineWidth = 2; rr(box.x + 2, box.y + box.h * .08, box.w - 4, box.h * .84, 8 * u); ctx.stroke(); ctx.restore();
        const got = (S.se.cnt[b.id] || 0);
        lab(b.name+' '+got + '/' + need[b.id], box.cx, box.y + box.h * .97, fs(10), got > need[b.id] ? '#d4543a' : '#7a4a1e');
      } else txt(b.name, box.cx, box.y + box.h * .97, fs(10), 'rgba(90,58,29,.8)', 'center', 800);
    });
  }
  function drawServe() {
    const rp = LAY.plate, rb = LAY.bowl, r = serve(), dishArt = S.plateFood && hasArt('dish_' + dishId);   // 成品插画本身就带盘子，别再叠一层空盘
    const plate = () => { if (!artFitG(ctx, 'plate', rp.cx, rp.cy, rp.w * 1.08, rp.h * 1.02)) { el(ctx, rp.cx, rp.cy, rp.w * .44, rp.h * .28, 0, '#fffdf8', 'rgba(160,140,115,.55)', 1.6); el(ctx, rp.cx, rp.cy - rp.h * .02, rp.w * .34, rp.h * .2, 0, '#f4ecdd'); } };
    const bowl = () => { if (!artFitG(ctx, 'bowl', rb.cx, rb.cy, rb.w * 1.06, rb.h * 1.0)) { el(ctx, rb.cx, rb.cy + rb.h * .02, rb.w * .4, rb.h * .3, 0, '#fffdf8', 'rgba(160,140,115,.55)', 1.6); el(ctx, rb.cx, rb.cy - rb.h * .01, rb.w * .31, rb.h * .21, 0, '#efe6d6'); } };
    if (fresh.plated) {
      if (S.plateFood) fresh.draw(ctx,'fish',r.cx,r.cy,r.w,3);
      else {ctx.save();ctx.translate(r.cx,r.cy);ctx.scale(2.05,1);artFitG(ctx,'plate',0,0,r.w/2.05,r.h);ctx.restore(); if (S.act?.k === 'plate') pulseRect(r,'rgba(255,190,70,.85)');}
      return;
    }
    if (fresh.ready) {
      if(S.plateFood)fresh.plate(ctx,r.cx,r.cy,r.w);
      else {
        if(dishId==='shrimp' && ['season','fold','plate'].includes(S.act.k)){
          if(S.act.k==='plate') fresh.plate(ctx,r.cx,r.cy,r.w,true);
          ctx.save();
          const baseY=rb.cy+Math.min(rb.h,rb.w*.95)*.49;
          ctx.filter='blur('+Math.max(2,rb.w*.023)+'px)';
          el(ctx,rb.cx+rb.w*.035,baseY,rb.w*.30,rb.w*.05,0,'rgba(68,32,11,.32)');
          ctx.filter='none';ctx.shadowColor='rgba(70,35,11,.25)';ctx.shadowBlur=rb.w*.054;ctx.shadowOffsetY=rb.h*.026;
          bowl();ctx.restore();
          hands.sauce(ctx);
        }else if(dish.serve==='bowl')bowl();else fresh.plate(ctx,r.cx,r.cy,r.w,true);
        if(S.act.k==='plate')pulseRect(r,'rgba(255,190,70,.85)');
      }
      return;
    }
    if (!dishArt) { if (dish.serve === 'bowl') { plate(); bowl(); } else { bowl(); plate(); } }
    if (S.plateFood) drawDish(ctx, dishId, r.cx, r.cy - r.h * .02, Math.min(r.w, r.h) * (dishArt ? 1.4 : 1.12));
    if (S.act && !S.ended && S.act.k === 'plate') pulseRect(r, 'rgba(255,190,70,.85)');
    if (S.act && !S.ended && S.act.k === 'season' && S.act.to === 'bowl') { pulseRect(LAY.bowl, 'rgba(240,180,90,.7)'); if (S.se.cnt.soy) el(ctx, rb.cx, rb.cy, rb.w * .2, rb.h * .12, 0, 'rgba(90,45,15,.7)'); }
  }

  function drawActionBtn() {
    const st = S.act; if (!st || (st.k !== 'heat' && st.k !== 'season')) return;
    const r = LAY.action, u = LAY.u, on = st.k === 'heat' ? !S.h.stopped : true;
    const glow = .5 + .5 * Math.sin(S.t * 4);
    ctx.save(); ctx.shadowColor = 'rgba(150,90,20,.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
    const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h); g.addColorStop(0, on ? '#ffd95e' : '#e8e0cf'); g.addColorStop(1, on ? '#f0a52a' : '#d6cbb4');
    ctx.fillStyle = g; rr(r.x + r.w * .06, r.y + r.h * .18, r.w * .88, r.h * .64, r.h * .28); ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(255,' + (200 + 30 * glow) + ',120,' + (.55 + .3 * glow) + ')'; ctx.lineWidth = 2; rr(r.x + r.w * .06, r.y + r.h * .18, r.w * .88, r.h * .64, r.h * .28); ctx.stroke(); ctx.restore();
    lab(st.k === 'heat' ? '关火起锅' : '调味好了', r.cx, r.y + r.h * .5, fs(13), '#5a3208');
    if (st.k === 'season') lab(seasonText(), r.cx, r.y + r.h * .94, fs(9), 'rgba(255,233,194,.9)');
  }
  function seasonText() {
    const st = S.act, out = [];
    for (const k in st.need) out.push(ingName[k] + ' ' + (S.se.cnt[k] || 0) + '/' + st.need[k]);
    return out.join(' · ');
  }
  function drawChips() {   // 砧板上的备料 + 拖拽中的食材
  const st = S.act; if (!st) return;
  if (st.k === 'wash') { if (!S.w.inSink && !S.drag) drawChip(st.item, LAY.boardChip, st.name); }
  else if (st.k === 'soak') { if (!S.s.inBowl && !S.drag) drawChip(st.item, LAY.boardChip, st.name); }
  else if (st.k === 'order') { const rem = st.items.slice(S.ord.got), rects = chipRectsFor(rem.length); rem.forEach((id, i) => drawChip(id, rects[i], ingName[id], S.drag && S.drag.i === i)); }
  else if (st.k === 'chop') {
    const b=LAY.board;
    if (!fresh.board(ctx,b,S.ch.cuts-2)) hands.cut(ctx);
    drawKnife();
  }
  if(hands.active())hands.paint(ctx,ART.spatula);
  if (S.drag) {
    const {id,plate}=S.drag, {x,y}=S.ptr;
    const size = id==='fish' ? LAY.board.w*.75 : Math.min(LAY.board.w,LAY.board.h)*.57;
    if(plate && fresh.ready && !fresh.plated)fresh.plate(ctx,x,y,size*1.28);
    else if (plate && !fresh.plated) drawDish(ctx,dishId,x,y,Math.min(vessel().w,vessel().h)*.95);
    else if (!fresh.draw(ctx,st.k==='order'?prepared(dishId,id):id,x,y,size,plate?2:st.k==='order'?1:0,true,-.10)) drawRaw(ctx,id,x,y,size);
  }
}
function drawChip(id, r, name, dim) {
    if (!r || dim) return;
    const fish = id === 'fish' && fresh.plated;
    const size = fish ? r.w : Math.min(r.w,r.h)*.85;
    if (!fresh.draw(ctx,S.act.k==='order'?prepared(dishId,id):id,r.cx,r.cy,size,S.act.k==='order'?1:0,false,fish?-.075:0)) {
      ctx.save(); ctx.shadowColor='#48240d70';ctx.shadowBlur=5;ctx.shadowOffsetY=3;
      drawRaw(ctx,id,r.cx,r.cy,size);ctx.restore();
    }
  }
  // ---- 画：菜谱卡、右上角火候 / 分数、提示条、新手引导 ----
  function drawCard() {
    const c = LAY.card, u = LAY.u, n = dish.steps.length;
    ctx.save(); ctx.shadowColor = 'rgba(30,15,4,.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    ctx.fillStyle = 'rgba(255,251,243,.97)'; rr(c.x, c.y, c.w, c.h, 16 * u); ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.5; rr(c.x, c.y, c.w, c.h, 16 * u); ctx.stroke(); ctx.restore();
    txt('厦门家常菜 · 菜谱', c.x + 14 * u, c.y + 17 * u, fs(9.5), 'rgba(90,58,29,.5)', 'left', 800);
    txt(dish.name, c.x + 14 * u, c.y + 37 * u, fs(16), '#7a4a1e', 'left', 900);
    if(!classicKitchen){
      const w=c.w*.31;
      gauge(ctx,c.x+c.w-w-15*u,c.y+30*u,w,9*u,S.step/n,{done:S.ended});
      txt(S.ended?'已完成':(S.step+1)+' / '+n,c.x+c.w-w/2-15*u,c.y+17*u,fs(11),'#9d522c');
    }
    const y0 = c.y + 52 * u;
    dish.steps.forEach((st, i) => {
      const y = y0 + i * LAY.rowH, cur = i === S.step && !S.ended, done = i < S.step || S.ended;
      if (cur) { ctx.save(); ctx.fillStyle = 'rgba(245,166,35,.17)'; rr(c.x + 8 * u, y - LAY.rowH * .36, c.w - 16 * u, LAY.rowH * .82, 8 * u); ctx.fill(); ctx.strokeStyle = 'rgba(240,165,42,.55)'; ctx.lineWidth = 1.2; rr(c.x + 8 * u, y - LAY.rowH * .36, c.w - 16 * u, LAY.rowH * .82, 8 * u); ctx.stroke(); ctx.restore(); }
      const col = done ? 'rgba(90,58,29,.4)' : cur ? '#7a4a1e' : 'rgba(90,58,29,.45)';
      if (done) txt('✓', c.x + 16 * u, y, fs(10.5), '#4a8b46', 'center', 900);
      else txt(String(i + 1), c.x + 16 * u, y, fs(10), cur ? '#a8681c' : 'rgba(90,58,29,.42)', 'center', 800);
      txt(st.t, c.x + 27 * u, y, fs(11), col, 'left', cur ? 900 : 700);
    });
    if (S.tutOn && !S.ended) {   // 新手引导：当前步骤左边一个会跳的小箭头
      const y = y0 + S.step * LAY.rowH, bob = Math.sin(S.t * 6) * 2.5 * u;
      ctx.save(); ctx.fillStyle = '#f0a52a'; ctx.beginPath();
      ctx.moveTo(c.x - 6 * u, y - 8 * u + bob); ctx.lineTo(c.x - 6 * u, y + 8 * u + bob); ctx.lineTo(c.x + 3 * u, y + bob); ctx.closePath(); ctx.fill(); ctx.restore();
      lab('跟着箭头做', c.x + c.w * .5, c.y + c.h - 7 * u, fs(9), 'rgba(240,165,42,.95)');
    }
  }
  function drawHud() {
    const r = LAY.hud, u = LAY.u;
    ctx.save(); ctx.shadowColor = 'rgba(30,14,4,.32)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
    ctx.fillStyle = 'rgba(255,250,240,.92)'; rr(r.x, r.y, r.w, r.h, 14 * u); ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.5; rr(r.x, r.y, r.w, r.h, 14 * u); ctx.stroke(); ctx.restore();
    const c1 = r.x + r.w * .22, c2 = r.x + r.w * .55, c3 = r.x + r.w * .85;
    txt('火候', c1, r.y + r.h * .27, fs(9.5), INK2);
    const fire = (S.act && S.act.k === 'heat' && S.h.fire >= 0) ? FIRES[S.h.fire] : '关火';
    txt(fire, c1, r.y + r.h * .66, fs(15), fire === '大火' ? '#d4543a' : fire === '中火' ? '#b06a12' : fire === '小火' ? '#7a8a3a' : INK, 'center', 900);
    txt('分数', c2, r.y + r.h * .27, fs(9.5), INK2);
    txt(String(S.score), c2, r.y + r.h * .66, fs(17), '#b06a12', 'center', 900);
    txt('步骤', c3, r.y + r.h * .27, fs(9.5), INK2);
    txt(Math.min(S.step + 1, dish.steps.length) + '/' + dish.steps.length, c3, r.y + r.h * .66, fs(13), INK, 'center', 900);
  }
  function hintText() {
    const st = S.act; if (!st) return '';
    if(hands.active())return hands.hint();
    const name = st.name || ingName[st.item] || '';
    if (st.k === 'wash') return S.w.inSink ? '按住水槽冲水，冲到「干净」就松手' : '把「' + name + '」拖到左边的水槽';
    if (st.k === 'soak') return S.s.inBowl ? '等花蛤吐干净沙，再把它拖出来' : '把花蛤拖进盐水碗里';
    if (st.k === 'chop' && dishId==='fish') return (S.ch.cuts<2?'切姜葱':'在鱼身上划三刀')+' · 绿区按刀 '+S.ch.cuts+'/'+st.cuts;
    if (st.k === 'chop') return '节奏条来回走，在绿色区间点刀  ' + S.ch.cuts + '/' + st.cuts;
    if (isBass && st.k === 'order') return S.ord.got ? '把改好刀的鲈鱼拖进蒸笼' : '先把葱姜拖到蒸笼里的白盘上';
    if (st.k === 'order') return '按菜谱顺序把备料拖进' + (st.to === 'pot' ? '汤锅' : '炒锅') + '：' + st.items.slice(S.ord.got).map(i => ingName[i]).join(' → ');
    if (st.k === 'heat') return '点旋钮调到「' + FIRES[st.fire] + '」，到绿色区点「关火起锅」';
    if (st.k === 'season') return '照菜谱：' + seasonText() + '，加完点「调味好了」';
    if (st.k === 'plate') return '把锅里的菜拖到' + (st.to === 'bowl' ? '汤碗' : '盘子') + '里';
    return '';
  }
  function drawTip() {
    const r = LAY.tip, u = LAY.u;
    const msg = S.noteT > 0 ? S.note : hintText(), bad = S.noteT > 0 && S.noteBad;
    const size = Math.min(fs(13),r.w/Math.max(1,msg.length+2));
    ctx.font = '800 ' + size + 'px ' + FONT;
    const w = Math.min(r.w, Math.max(150, ctx.measureText(msg).width + 30 * u)), x = r.cx - w / 2, y = r.y + r.h * .5;   // 居中在灶台上方
    ctx.save(); ctx.shadowColor = 'rgba(30,14,4,.3)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
    ctx.fillStyle = 'rgba(28,16,6,.72)'; rr(x, y - r.h * .55, w, r.h * 1.1, r.h * .55); ctx.fill();
    {const tx = clamp(LAY.stove.cx, x + r.h, x + w - r.h), ty = y + r.h * .55; ctx.beginPath(); ctx.moveTo(tx - 7 * u, ty - 1); ctx.lineTo(tx, ty + 9 * u); ctx.lineTo(tx + 7 * u, ty - 1); ctx.closePath(); ctx.fill();}   // 尖角指向灶台
    ctx.restore();
    ctx.save(); ctx.strokeStyle = bad ? 'rgba(255,150,110,.7)' : 'rgba(255,210,140,.35)'; ctx.lineWidth = 1.2; rr(x, y - r.h * .55, w, r.h * 1.1, r.h * .55); ctx.stroke(); ctx.restore();
    txt(msg, x + w * .5, y, size, bad ? '#ff9d7d' : S.noteT > 0 ? '#b6f0a2' : 'rgba(255,233,194,.94)', 'center', 800);
  }
  function drawMeter() {   // 台面上方的进度条：切菜节奏 / 冲水 / 吐沙 / 火候
    const st = S.act; if (!st) return;
    const r = LAY.meter, u = LAY.u;
    if(!classicKitchen&&st.k!=='chop'){
      let v=0,label='',target,alert=false;
      if(hands.active()){v=S.motion.progress;label=S.act.short;}
      else if(st.k==='wash'){v=S.w.prog/168;target=[100/168,128/168];label=!S.w.inSink?'把食材拖进水槽':S.w.prog>=100?'已洗净 · 松手':'按住冲洗';alert=S.w.prog>128;}
      else if(st.k==='heat'){const q=S.h.cook/st.secs;v=q/2.05;target=[.92/2.05,1.14/2.05];alert=q>1.14;label=alert?'火候过头 · 快关火':q>=.92?'火候刚好 · 关火':'加热 · '+(S.h.fire<0?'关火':FIRES[S.h.fire]);}
      else if(st.k==='soak'){v=S.s.t/(st.secs||7);label=S.s.inBowl?'等待吐沙':'把花蛤放进盐水碗';}
      if(label){
        const value=Math.round(100*(st.k==='heat'?v*2.05:st.k==='wash'?v*1.68:v));
        ctx.save();ctx.fillStyle='#fff6e6fa';rr(r.x,r.y,r.w,r.h,14);ctx.fill();
        const col=alert?'#aa3123':target&&v>=target[0]?'#197357':'#79411f';
        txt(label,r.x+14,r.y+r.h*.31,fs(12),col,'left',900);
        txt(value+'%',r.x+r.w-14,r.y+r.h*.31,fs(12),col,'right',900);
        gauge(ctx,r.x+13,r.y+r.h*.57,r.w-26,r.h*.26,v,{target,alert,done:v>=1});ctx.restore();return;
      }
    }
    if(hands.active()){
      ctx.save();ctx.fillStyle='#38200fdc';rr(r.x,r.y,r.w,r.h,12);ctx.fill();
      ctx.fillStyle='#7ab95b';rr(r.x+6,r.y+r.h*.75,Math.max(1,(r.w-12)*S.motion.progress),r.h*.12,2);ctx.fill();
      txt(S.act.short+' · '+Math.round(S.motion.progress*100)+'%',r.cx,r.y+r.h*.36,fs(13),'#fff');ctx.restore();return;
    }
    let mode = null;
    if (st.k === 'chop') mode = 'chop'; else if (st.k === 'wash') mode = 'wash'; else if (st.k === 'soak') mode = 'soak'; else if (st.k === 'heat') mode = 'heat';
    if (!mode) { ctx.save(); ctx.fillStyle = 'rgba(28,16,6,.42)'; rr(r.x, r.y + r.h * .12, r.w, r.h * .8, r.h * .4); ctx.fill(); ctx.restore(); txt(meterText(), r.cx, r.y + r.h * .53, fs(10.5), 'rgba(255,233,194,.9)', 'center', 800); return; }
    const bx = r.x + r.w * .04, bw = r.w * .92, by = r.y + r.h * .48, bh = Math.max(7, r.h * .3);
    ctx.save(); ctx.fillStyle = 'rgba(28,16,6,.5)'; rr(r.x, r.y + r.h * .06, r.w, r.h * .88, r.h * .44); ctx.fill(); ctx.restore();
    ctx.fillStyle = 'rgba(255,248,236,.9)'; rr(bx, by, bw, bh, bh / 2); ctx.fill();
    if (mode === 'chop') {
      const z = bx + bw * (S.ch.zone - S.ch.half), zw = bw * S.ch.half * 2;
      ctx.fillStyle = 'rgba(110,200,100,.45)'; ctx.fillRect(z, by, zw, bh);
      const mx = bx + bw * S.ch.marker;
      ctx.fillStyle = '#f0a52a'; ctx.fillRect(mx - 1.5, by - 4 * u, 3, bh + 8 * u);
      txt('切 ' + S.ch.cuts + '/' + st.cuts, r.x + r.w * .05, r.y + r.h * .28, fs(9.5), 'rgba(255,233,194,.85)', 'left');
    } else if (mode === 'wash') {
      const p = clamp(S.w.prog, 0, 168) / 168, gw = bx + bw * 100 / 168;
      ctx.fillStyle = 'rgba(110,200,100,.4)'; ctx.fillRect(gw, by, bw * 28 / 168, bh);
      ctx.fillStyle = '#7cc4e8'; ctx.fillRect(bx, by, bw * p, bh);
      txt(S.w.inSink ? S.w.prog >= 100 ? '洗干净了，松手' : '冲水 ' + Math.floor(S.w.prog) + '%' : '先把食材拖进水槽', r.x + r.w * .05, r.y + r.h * .28, fs(9.5), 'rgba(255,233,194,.85)', 'left');
    } else if (mode === 'soak') {
      const need = st.secs || 7, p = clamp(S.s.t / (need * 1.8), 0, 1);
      ctx.fillStyle = 'rgba(110,200,100,.4)'; ctx.fillRect(bx + bw * .5, by, bw * .5, bh);
      ctx.fillStyle = '#e0b46a'; ctx.fillRect(bx, by, bw * p, bh);
      txt(S.s.inBowl ? '吐沙 ' + Math.round(clamp(S.s.t / need, 0, 1) * 100) + '%' : '把花蛤放进盐水碗', r.x + r.w * .05, r.y + r.h * .28, fs(9.5), 'rgba(255,233,194,.85)', 'left');
    } else {   // 火候：绿色区 = 刚好，右边红色 = 要焦了
      const cr = S.h.cook / st.secs, p = clamp(cr / 2.05, 0, 1);
      ctx.fillStyle = 'rgba(110,200,100,.5)'; ctx.fillRect(bx + bw * (.92 / 2.05), by, bw * (.22 / 2.05), bh);
      ctx.fillStyle = 'rgba(214,84,58,.55)'; ctx.fillRect(bx + bw * (1.9 / 2.05), by, bw * (.15 / 2.05), bh);
      ctx.fillStyle = cr > 1.14 ? '#d4543a' : '#f0b445'; ctx.fillRect(bx, by, bw * p, bh);
      txt('火候 ' + (S.h.fire < 0 ? '关火' : FIRES[S.h.fire]) + ' · ' + Math.round(clamp(cr, 0, 2.05) * 100) + '%', r.x + r.w * .05, r.y + r.h * .28, fs(9.5), 'rgba(255,233,194,.85)', 'left');
    }
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.2; rr(bx, by, bw, bh, bh / 2); ctx.stroke(); ctx.restore();
  }
  function meterText() {
    const st = S.act;
    if (st.k === 'order') return '下锅顺序：' + st.items.map((i, k) => (k < S.ord.got ? '✓' : k === S.ord.got ? '▶' : '') + ingName[i]).join(' → ');
    if (st.k === 'season') return '调味：' + seasonText();
    if (st.k === 'plate') return '把锅里的菜拖到' + (st.to === 'bowl' ? '汤碗' : '盘子');
    return '';
  }
  function pulseRect(r, color) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, 2.6 * LAY.u); ctx.setLineDash([7 * LAY.u, 5 * LAY.u]); ctx.lineDashOffset = -S.t * 30;
    rr(r.x - 3 * LAY.u, r.y - 3 * LAY.u, r.w + 6 * LAY.u, r.h + 6 * LAY.u, 12 * LAY.u); ctx.stroke(); ctx.restore();
  }
  function drawFx() {
    S.fx.forEach(f => { const a = clamp(f.life / f.max, 0, 1); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * a, 0, TAU); ctx.fill(); ctx.restore(); });
    S.steam.forEach(s => { const a = clamp(s.life / s.max, 0, 1) * (s.dark ? .9 : .45), g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 2.2); if (s.dark) { g.addColorStop(0, 'rgba(46,38,32,' + a + ')'); g.addColorStop(1, 'rgba(30,24,20,0)'); } else { g.addColorStop(0, 'rgba(242,236,226,' + a + ')'); g.addColorStop(1, 'rgba(235,228,216,0)'); } ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 2.2, 0, TAU); ctx.fill(); });
  }
  function draw() {
    ctx.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    ctx.clearRect(0, 0, L.w, L.h);
    if (!scene) drawBackdrop();
    drawPanel();
    if(LAY.hero){
      stage.draw(ctx,S,LAY,L.w,L.h);
      drawShelf(); if(S.act.k==='heat')drawKnob();
      drawActionBtn();drawPour();
      if(S.act.k!=='heat'&&!(dishId==='noodle'&&S.act.k==='season')){
        const r=LAY.hero;
        wisps(ctx,r.cx,r.cy-r.h*.12,r.w*.69,S.t,.86,false);
      }
    }else{
      drawSink(); drawBoard(); drawSaltBowl(); drawStove(); drawShelf(); drawServe(); drawActionBtn(); drawChips(); drawPour();
    }
    if(!S.ended){
      const r=vessel(),h=S.h,hot=S.act.k==='heat' && h.fire>=0;
      if(hot){
        const q=h.cook/S.act.secs;
        wisps(ctx,r.cx,r.cy-r.h*.1,r.w*.7,S.t,Math.min(1,q*1.35),q>1.45);
        const ready=q>=.92 && q<=1.14;
        const material=({fish:'鱼肉渐白',shrimp:'虾壳转红',squid:'小管卷起',clam:'花蛤开壳',greens:'叶片变软',egg:'蛋液凝固',soup:'蛋花浮起',noodle:'面条舒展'})[dishId];
        badge(ctx,r.cx,r.cy+r.h*.46,ready?'刚好 · 起锅':q>1.14?'火候偏老':S.act.liquid?'汤底升温':q>.4?material:'加热中',
          ready?'#267048':q>1.14?'#b34025':'#704529',12);
      }
      if(S.w.hold)grip(ctx,S.ptr.x+17,S.ptr.y+8,52,.36);
      if(S.drag){
        grip(ctx,S.ptr.x+28,S.ptr.y+10,46,.2);
        if(S.drag.plate)grip(ctx,S.ptr.x-33,S.ptr.y+9,46,-.2,true);
      }
      if(!LAY.hero&&S.act.k==='season'&&S.pour&&S.t-S.pour.start<.55){
        const h=Math.min(r.h*.54,115);grip(ctx,seasonTargetX()+h*.48,seasonTargetY()-h*1.24,49,-.1);
      }
    }
    drawCard(); if (!lesson) drawHud(); if (!S.ended) {drawMeter(); drawTip();} drawFx();
  }
  // ---- 输入 ----
  function chipAt(p) {
    const st = S.act; if (!st) return -1;
    if (st.k === 'wash' && !S.w.inSink) return inRect(LAY.boardChip, p.x, p.y, 4) ? 0 : -1;
    if (st.k === 'soak') { if (!S.s.inBowl) return inRect(LAY.boardChip, p.x, p.y, 4) ? 0 : -1; return inRect(LAY.saltbowl, p.x, p.y, 6) ? 0 : -1; }
    if (st.k === 'order') { const rem = st.items.slice(S.ord.got), rects = chipRectsFor(rem.length); for (let i = 0; i < rects.length; i++) if (inRect(rects[i], p.x, p.y, 4)) return i; }
    return -1;
  }
  function onDown(e) {
    if (closed || S.ended) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const p = ptr(e); S.ptr = p;
    const st = S.act; if (!st) return;
    if(hands.active()) return hands.down(p);
    if ((st.k === 'heat' || st.k === 'season') && inRect(LAY.action, p.x, p.y, 4)) {
      if (st.k === 'heat') { if (!S.h.stopped) { if (S.h.fire < 0) note('先点旋钮开火', true); else finishHeat(false); } } else finishSeason();
      return;
    }
    if (st.k === 'heat') {
      {const k = knob(); if (Math.hypot(p.x - k.x, p.y - k.y) < k.r * 1.8) return cycleFire();}
      note('点灶台旋钮调火候，到「刚好」点右边「关火起锅」', true); return;
    }
    if (st.k === 'season') {
      for (const b of LAY.bottles) if (inRect(b.box, p.x, p.y, 2)) return startSeason(b.id);
      note('点调料瓶加一下，照菜谱的量来'); return;
    }
    if (st.k === 'chop') { if (inRect(LAY.board, p.x, p.y, 10) || inRect(LAY.meter, p.x, p.y, 4)) return doChop(); note('在砧板上按节奏点刀', true); return; }
    if (st.k === 'wash' && S.w.inSink) { if (inRect(LAY.sink, p.x, p.y, 6)) { S.w.hold = true; return; } note('鼠标按住水槽冲水'); return; }
    if (st.k === 'plate') { if (inRect(vessel(), p.x, p.y, 12)) { S.drag = {id: dishId, plate: true}; return; } note('按住锅里的菜拖到' + (st.to === 'bowl' ? '汤碗' : '盘子'), true); return; }
    const ci = chipAt(p);
    if (ci >= 0) { S.drag = st.k === 'order' ? {id: st.items.slice(S.ord.got)[ci], i: ci} : {id: st.item, i: 0}; return; }
    note(hintText(), true);
  }
  function onUp() {
    if (closed) return;
    hands.up();
    const p = S.ptr, st = S.act;
    if (S.w.hold) { S.w.hold = false; if (S.w.prog >= 100) return finishWash(); return; }
    if (S.drag) dropChip(p);
  }
  cv.addEventListener('pointerdown', onDown, {signal});
  window.addEventListener('pointermove', e => { if (closed) return; S.ptr = ptr(e); hands.move(S.ptr); }, {signal});
  window.addEventListener('pointerup', onUp, {signal});
  window.addEventListener('pointercancel', () => { if (!closed) { hands.up(); S.w.hold = false; S.drag = null; } }, {signal});
  window.addEventListener('keydown', e => {
    if (closed) return;
    if (e.key === 'Escape' || e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); quitGame(); }
  }, {capture: true, signal});
  window.addEventListener('resize', () => { if (!closed) fit(); }, {signal});
  window.addEventListener('blur', () => { if (!closed) { hands.up(); S.w.hold = false; S.drag = null; } }, {signal});
  root.addEventListener('contextmenu', e => e.preventDefault(), {signal});
  q('.again').hidden = opts.allowAgain === false; if (opts.finishText) q('.eat').textContent = opts.finishText;
  q('.again').addEventListener('click', () => { if (!closed && opts.allowAgain !== false) startDish(); }, {signal});
  q('.eat').addEventListener('click', () => { close(); }, {signal});
  function close() {   // ---- 关闭：root、样式、监听、动画帧一次清干净 ----
    if (closed) return;
    closed = true;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    stage?.dispose();stage=null;
    kitchen.destroy();ac.abort();
    call(opts.onClose);
    if (root.parentNode) root.remove();
    if (styleEl.parentNode) styleEl.remove();
    S.fx.length = 0; S.steam.length = 0; S.smoke.length = 0; S.parts.length = 0;
    if (opts.debug) { try { if (window.__homeCookDbg && window.__homeCookDbg.S === S) delete window.__homeCookDbg; } catch (e) { /* 忽略 */ } }
  }
  fit(); startDish();   // ---- 开跑 ----
  if (opts.debug) window.__homeCookDbg = {S: S, LAY: LAY, L: L, dish: dishId, DISHES: DISHES,handArea:hands.area,chipRects:chipRectsFor,recipe:dish, getStep: () => S.act, px: (x, y) => Array.from(ctx.getImageData(Math.round(x * L.dpr), Math.round(y * L.dpr), 1, 1).data)};
  call(toast, dish.name, '回家做饭：照菜谱一步一步来，认真做能拿三星');
  const tick = now => {
    if (closed) return;
    const dt = Math.min(.05, Math.max(0, now / 1000 - last)); last = now / 1000;
    update(dt); draw();
    if (lesson?.guide && !S.ended) {
      const st = S.act, l = LAY;
      let r = hands.active()?hands.area():l.boardChip;
      if (st.k === 'wash' && (S.drag || S.w.inSink)) r = l.sink;
      if (st.k === 'soak' && (S.drag || S.s.inBowl)) r = l.saltbowl;
      if (st.k === 'order') r = S.drag ? vessel() : chipRectsFor(st.items.length - S.ord.got)[0];
      if (st.k === 'chop') r = l.meter;
      if (st.k === 'heat') {
        const k = knob();
        r = S.h.fire === st.fire ? l.action : {x:k.x-k.r,y:k.y-k.r,w:k.r*2,h:k.r*2};
      }
      if (st.k === 'season') r = l.bottles.find(b => (S.se.cnt[b.id] || 0) < st.need[b.id])?.box || l.action;
      if (st.k === 'plate') r = S.drag ? serve() : vessel();
      lesson.hint(hintText(), canvasBox(cv,r), S.step);
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return {close() { close(); }};
}

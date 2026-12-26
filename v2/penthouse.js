import {promenade,residence,jacquard} from './dijing_residence.js?v=1012';
import {chairsAt,skyHome} from './dijing_living.js?v=1012';
import {detailRooms} from './dijing_suite.js?v=1012';
import {audioOut} from './sound_desk.js?v=1012';
import {skyLifts, makeSkyGarage} from './sky_lifts.js?v=1012';
import {fitted, fit, seal} from './interior_fit.js?v=1012';
import {renewed,bedroom,cinema} from './room_studio.js?v=1012';
import {crafted,finish} from './home_craft.js?v=1012';
import {refinedHome, stone, oak, coast, crown, linen, weave} from './residence_finish.js?v=1012';
import {homeMirror} from './home_mirror.js?v=1012';
// ---------- 帝景苑最高那栋：顶层整层一户的大平层（坐电梯上去，第一人称走进去，屋里很多东西能按 F 互动）----------
// 参照（必应图片里的帝景苑室内照片）：
//   · CCD「福建豪宅 厦门帝景苑 713㎡ 大平层」：暖米色石材、客厅大圆形吊顶 + 环形吊灯、弧形灰沙发、圆茶几圆地毯、落地玻璃看海
//   · 何宗宪帝景苑样板间：深蓝格子书柜、白色餐厅长桌配水晶吊灯
//   · 帝景苑售楼处样板间：一整面木饰面背景墙、靠窗一圈木饰面吊顶带、低矮的灰色布艺沙发
//   · 帝景苑样板间：玻璃酒柜/展示墙；CCD×MDO 822㎡ 海景大平层：海景转角里一张带转盘的十人圆餐桌
//   泳池、按摩池、鱼缸、三角钢琴、影音室、茶台、望远镜是按「豪华一点、能互动」加的，不是照片里有的。
// 平面在自己的坐标里：x 横向，z 朝海为正，y 从地板算起；整组按塔楼位置、朝海方向摆到世界里。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {makeDijingHall} from './dijing_hall.js?v=1012';
import {buildUpper} from './penthouse_up.js?v=1012';
import {makePlayer, filmList} from './media.js?v=1012';   // 影音室放片（玩法设计）

export function makePenthouse(ctx, T) {
  // 传送到门口时可能抢先执行后台任务，不能再注册第二组电梯按键和车库。
  if (ctx.penthouse) return ctx.penthouse;
  const {THREE, scene, W, ground} = ctx;
  const {F, um, wm, hu, hw, R, g, Yf, Yc, Yt} = T, HH = Yc - Yf, U0 = HH + .3, UC = (Yt ? Yt - Yf : HH + 5) - .3;   // 二楼地板 U0、二楼天花 UC（都从一楼地板算）
  const C = F.P(um, wm);
  // ---- 朝海方向：离塔最近的海岸点，取塔楼两条主轴里更接近的那条 ----
  let bx = C[0] - 1, bz = C[1], best = 1e9;
  for (const line of W.coast || []) for (const [x, z] of line) {const d = Math.hypot(x - C[0], z - C[1]); if (d < best) {best = d; bx = x; bz = z;}}
  let dx = bx - C[0], dz = bz - C[1]; {const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;}
  const fv = [F.fx, F.fz], sv = [-F.fz, F.fx], df = dx * fv[0] + dz * fv[1], ds = dx * sv[0] + dz * sv[1];
  let sea, hs, ht, seaIsF;
  if (Math.abs(df) >= Math.abs(ds)) {sea = df > 0 ? fv : [-fv[0], -fv[1]]; hs = hw; ht = hu; seaIsF = true;} else {sea = ds > 0 ? sv : [-sv[0], -sv[1]]; hs = hu; ht = hw; seaIsF = false;}
  const lat = [sea[1], -sea[0]], TH = Math.atan2(sea[0], sea[1]);
  const L2W = (x, z) => [C[0] + lat[0] * x + sea[0] * z, C[1] + lat[1] * x + sea[1] * z];
  const W2L = (X, Z) => {const a = X - C[0], b = Z - C[1]; return [a * lat[0] + b * lat[1], a * sea[0] + b * sea[1]];};
  const inRR = (x, z, m = 0) => {const a = ht - m, b = hs - m, rr = Math.max(.1, R - m); if (Math.abs(x) > a || Math.abs(z) > b) return false;
    const qx = Math.max(-(a - rr), Math.min(a - rr, x)), qz = Math.max(-(b - rr), Math.min(b - rr, z)); return Math.hypot(x - qx, z - qz) <= rr;};
  const ring = (m = 0, seg = 10) => {const a = ht - m, b = hs - m, rr = Math.max(.1, R - m), o = [];
    for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, .5], [-1, -1, 1], [1, -1, 1.5]]) for (let k = 0; k <= seg; k++) {const t = (a0 + k / seg * .5) * Math.PI; o.push([sx * (a - rr) + Math.cos(t) * rr, sz * (b - rr) + Math.sin(t) * rr]);}
    return o;};
  // 右后角（卧室、浴室那角）贴着圆角走的多边形
  const rrC = R - .4, czc = -(hs - R), cxc = ht - R;
  const edgeX = z => z >= czc ? ht - .4 : cxc + Math.sqrt(Math.max(0, rrC * rrC - (z - czc) ** 2));
  const cornerPoly = (x0, zTop, zBot) => {const p = [[x0, zTop]]; for (let k = 0; k <= 20; k++) {const z = zTop + (zBot - zTop) * k / 20; p.push([edgeX(z), z]);} p.push([x0, zBot]); return p;};

  // =================== 贴图 ===================
  const cvs = (w, h, f) => {const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c;};
  const tex = (c, rep) => {const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (rep) t.repeat.set(...rep); return t;};
  let s_ = 11; const rn = () => (s_ = (s_ * 16807) % 2147483647) / 2147483647;
  // （原来画石纹的 veins 不用了：玩具风不要照片质感）
  const veins = (q, x0, y0, w, h, n, col, lw) => {q.strokeStyle = col; for (let k = 0; k < n; k++) {q.lineWidth = lw * (.4 + rn()); q.beginPath(); let x = x0 + rn() * w, y = y0; q.moveTo(x, y); while (y < y0 + h) {const nx = x + (rn() - .5) * w * .35, ny = y + h * (.12 + rn() * .1); q.quadraticCurveTo(x + (rn() - .5) * w * .3, (y + ny) / 2, nx, ny); x = nx; y = ny;} q.stroke();}};
  // 客厅餐厅：1.2 米见方的暖白大理石板，灰金色纹理对纹拼（四块镜像），细缝
  const marbleFloorT = tex(cvs(512, 512, (q, w, h) => {if(refinedHome)return stone(q,w,h);      // 玩具风：浅暖色大方砖（1.2 米），四块深浅交错，每块中间一圈柔光，砖缝暖灰（不画石纹）
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {const x = a * 256, y = b * 256; q.fillStyle = (a + b) % 2 ? 'hsl(36,32%,86%)' : 'hsl(38,30%,89%)'; q.fillRect(x, y, 256, 256);
      const gr = q.createRadialGradient(x + 128, y + 128, 30, x + 128, y + 128, 190); gr.addColorStop(0, 'rgba(255,252,244,.55)'); gr.addColorStop(1, 'rgba(255,252,244,0)'); q.fillStyle = gr; q.fillRect(x, y, 256, 256);
      q.fillStyle = 'rgba(255,255,255,.5)'; q.fillRect(x + 6, y + 6, 244, 3); q.fillStyle = 'rgba(150,130,105,.18)'; q.fillRect(x + 6, y + 247, 244, 3);}
    q.fillStyle = 'hsl(32,18%,68%)'; for (const v of [0, 255]) {q.fillRect(0, v, w, 3); q.fillRect(v, 0, 3, h);}}), [1 / 2.4, 1 / 2.4]);
  // 卧室书房：人字拼橡木地板
  const herringT = tex(cvs(256, 256, (q, w, h) => {q.fillStyle = '#7a5434'; q.fillRect(0, 0, w, h); const L = 64, Wd = 16, PAL = ['#c08a58', '#b07a4a', '#cc9866', '#a87146'];   // 玩具风人字拼：三四种木色的板条 + 深色缝，不画木纹噪点
    let n = 0; for (let y = -L; y < h + L; y += Wd) for (let x = -L; x < w + L; x += L) for (const s of [0, 1]) {q.save(); q.translate(x + s * Wd, y + s * Wd); q.rotate(s ? -Math.PI / 4 : Math.PI / 4); q.fillStyle = PAL[(n++ * 7) % 4]; q.fillRect(1, 1, L - 2, Wd - 2); q.fillStyle = 'rgba(255,240,215,.25)'; q.fillRect(1, 1, L - 2, 2); q.restore();}}), [1 / 1.6, 1 / 1.6]);
  // 胡桃木饰面：竖向木纹，凹槽，嵌一条细铜线
  const veneerT = tex(cvs(256, 256, (q, w, h) => {if(refinedHome)return oak(q,w,h,'#74503c');q.fillStyle = '#7d5638'; q.fillRect(0, 0, w, h);   // 玩具风胡桃木饰面：纯色大板 + 竖向凹槽（深缝 + 亮边），正中一条细铜线
    for (let x = 0; x < w; x += 64) {q.fillStyle = '#5a3a24'; q.fillRect(x, 0, 4, h); q.fillStyle = 'rgba(255,225,190,.22)'; q.fillRect(x + 4, 0, 2, h);}
    q.fillStyle = 'rgba(255,220,180,.08)'; q.fillRect(0, 0, w, h * .45); q.fillStyle = '#d4ad62'; q.fillRect(126, 0, 3, h);}));
  // 琥珀玉石（背光）：一圈圈流纹
  const onyxT = tex(cvs(256, 512, (q, w, h) => {const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f6cf8a'); gr.addColorStop(.5, '#efb565'); gr.addColorStop(1, '#f6cf8a'); q.fillStyle = gr; q.fillRect(0, 0, w, h);   // 玩具风背光玉石：柔和的琥珀色波纹带
    for (let k = 0; k < 9; k++) {q.strokeStyle = k % 2 ? 'rgba(255,240,205,.45)' : 'rgba(214,140,60,.28)'; q.lineWidth = 18 + (k % 3) * 8; q.beginPath(); for (let x = -10; x <= w + 10; x += 8) {const y = k * 60 + 20 + Math.sin(x * .025 + k) * 22; x < 0 ? q.moveTo(x, y) : q.lineTo(x, y);} q.stroke();}}));
  // 床头软包：菱形拉扣
  const tuftT = tex(cvs(128, 128, (q, w, h) => {q.fillStyle = '#c7b296'; q.fillRect(0, 0, w, h); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {const x = a * 64, y = b * 64; const gr = q.createRadialGradient(x, y, 2, x, y, 40); gr.addColorStop(0, 'rgba(80,60,40,.55)'); gr.addColorStop(.25, 'rgba(255,245,225,0)'); gr.addColorStop(1, 'rgba(255,245,225,.12)'); q.fillStyle = gr; q.fillRect(x - 40, y - 40, 80, 80);}
    q.strokeStyle = 'rgba(90,70,50,.35)'; q.lineWidth = 1.5; for (let k = -2; k < 4; k++) {q.beginPath(); q.moveTo(k * 64, 0); q.lineTo(k * 64 + 128, 128); q.stroke(); q.beginPath(); q.moveTo(k * 64 + 128, 0); q.lineTo(k * 64, 128); q.stroke();}}), [3, 1.6]);
  // 玄关地面：大理石拼花（十六角星 + 铜线圆环），圆外透明
  const medalT = tex(cvs(512, 512, (q, w, h) => {q.clearRect(0, 0, w, h); const c = 256;
    q.fillStyle = '#efe5d3'; q.beginPath(); q.arc(c, c, 252, 0, 7); q.fill(); q.strokeStyle = '#b8954f'; q.lineWidth = 6; q.beginPath(); q.arc(c, c, 246, 0, 7); q.stroke(); q.lineWidth = 3; q.beginPath(); q.arc(c, c, 200, 0, 7); q.stroke();
    q.fillStyle = '#5a4434'; q.beginPath(); for (let k = 0; k < 16; k++) {const a = k / 16 * 6.283, r = k % 2 ? 80 : 196; q.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);} q.closePath(); q.fill();
    q.fillStyle = '#d8c3a0'; q.beginPath(); for (let k = 0; k < 16; k++) {const a = (k + .5) / 16 * 6.283, r = k % 2 ? 60 : 150; q.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);} q.closePath(); q.fill();
    q.fillStyle = '#b8954f'; q.beginPath(); q.arc(c, c, 34, 0, 7); q.fill(); q.fillStyle = '#efe5d3'; q.beginPath(); q.arc(c, c, 22, 0, 7); q.fill();}));
  const tileT = tex(cvs(128, 128, (q, w, h) => {q.fillStyle = '#e9f6f8'; q.fillRect(0, 0, w, h); for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) {q.fillStyle = `hsl(${188 + rn() * 10},${55 + rn() * 15}%,${50 + rn() * 14}%)`; q.fillRect(a * 16 + 1, b * 16 + 1, 14, 14);}}));
  const causT = tex(cvs(256, 256, (q, w, h) => {q.fillStyle = '#4fbfd8'; q.fillRect(0, 0, w, h); q.strokeStyle = 'rgba(235,255,255,.4)'; q.lineWidth = 2;
    for (let k = 0; k < 40; k++) {const x = rn() * w, y = rn() * h, r = 8 + rn() * 18; q.beginPath(); for (let i = 0; i <= 7; i++) {const a = i / 7 * 6.283, d = r * (.6 + rn() * .5); const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; i ? q.lineTo(px, py) : q.moveTo(px, py);} q.stroke();}}));
  const glassT = tex(cvs(64, 256, (q, w, h) => {q.clearRect(0, 0, w, h); q.fillStyle = skyHome?'rgba(167,216,241,.063)':'rgba(196,224,236,.18)'; q.fillRect(0, 0, w, h);
    q.fillStyle = '#d8c39c'; q.fillRect(0, 0, 3, h); q.fillRect(0, h - 10, w, 10); q.fillRect(0, 0, w, 8); q.fillStyle = 'rgba(255,255,255,.35)'; q.fillRect(3, 8, 1, h - 18);}));
  const rugLivT = tex(cvs(512, 512, (q, w, h) => {q.fillStyle = '#c4b8a4'; q.fillRect(0, 0, w, h); q.strokeStyle = 'rgba(120,100,75,.45)'; for (const [r, lw] of [[240, 10], [222, 3], [150, 2], [96, 6]]) {q.lineWidth = lw; q.beginPath(); q.arc(256, 256, r, 0, 7); q.stroke();}
  }));
  const rugBedT = tex(cvs(256, 256, (q, w, h) => {q.fillStyle = '#9fa6ad'; q.fillRect(0, 0, w, h); q.strokeStyle = 'rgba(230,225,215,.5)'; q.lineWidth = 3; for (let k = 0; k < 7; k++) {q.beginPath(); q.moveTo(0, 30 + k * 34 + rn() * 10); q.bezierCurveTo(80, rn() * 256, 170, rn() * 256, 256, 30 + k * 34); q.stroke();} q.strokeStyle = '#e6dfd2'; q.lineWidth = 10; q.strokeRect(5, 5, 246, 246);}));
  // 三幅画：金箔圆、深蓝海、水墨山（鹭岛）
  const artGold = tex(cvs(refinedHome?512:256, refinedHome?384:192, (q, w, h) => {if(refinedHome)return coast(q,w,h,0);q.fillStyle = '#ede3d1'; q.fillRect(0, 0, w, h); for (const [c, x, y, r] of [['#c9a35a', 95, 92, 60], ['#2c4466', 168, 108, 46], ['#e0c27a', 196, 54, 24], ['#8aa29a', 62, 140, 28]]) {q.globalAlpha = .85; q.fillStyle = c; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill();} q.globalAlpha = 1; q.strokeStyle = '#a8864a'; q.lineWidth = 10; q.strokeRect(0, 0, w, h);}));
  const artSea = tex(cvs(refinedHome?512:256, refinedHome?384:192, (q, w, h) => {if(refinedHome)return coast(q,w,h,1);const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#dfe7ea'); gr.addColorStop(.5, '#7fa3b6'); gr.addColorStop(1, '#1f3d5c'); q.fillStyle = gr; q.fillRect(0, 0, w, h); for (let k = 0; k < 30; k++) {q.strokeStyle = `rgba(255,255,255,${.1 + rn() * .3})`; q.lineWidth = 1 + rn() * 3; q.beginPath(); const y = 90 + rn() * 100; q.moveTo(0, y); q.bezierCurveTo(80, y - 10, 170, y + 10, 256, y); q.stroke();} q.fillStyle = '#f2d39a'; q.beginPath(); q.arc(190, 70, 16, 0, 7); q.fill(); q.strokeStyle = '#2b2b2b'; q.lineWidth = 10; q.strokeRect(0, 0, w, h);}));
  const artInk = tex(cvs(refinedHome?512:256, refinedHome?384:192, (q, w, h) => {if(refinedHome)return coast(q,w,h,2);q.fillStyle = '#f1ebdd'; q.fillRect(0, 0, w, h); for (let k = 0; k < 4; k++) {const y0 = 70 + k * 28, a = .18 + k * .16; q.fillStyle = `rgba(40,40,40,${a})`; q.beginPath(); q.moveTo(0, h); let x = 0; q.lineTo(0, y0 + 30); while (x < w) {x += 20 + rn() * 30; q.lineTo(x, y0 + (rn() - .5) * 60);} q.lineTo(w, h); q.fill();}
    q.fillStyle = '#b3261e'; q.fillRect(214, 20, 14, 14); q.fillStyle = '#333'; q.font = '20px KaiTi,serif'; q.fillText('鹭', 216, 60); q.fillText('岛', 216, 82); q.strokeStyle = '#6b4a31'; q.lineWidth = 10; q.strokeRect(0, 0, w, h);}));
  // 影音墙上的「电影」：几段厦门风光动画（鹭江夜色、鼓浪屿日落、环岛路、白鹭）
  const movC = document.createElement('canvas'); movC.width = 512; movC.height = 272; const mq = movC.getContext('2d');
  const movT = new THREE.CanvasTexture(movC); movT.colorSpace = THREE.SRGBColorSpace;
  function drawMovie(t) {
    const w = 512, h = 272, sc = Math.floor(t / 7) % 4, k = (t % 7) / 7, q = mq;
    const sub = s => {q.fillStyle = 'rgba(0,0,0,.45)'; q.fillRect(0, h - 30, w, 30); q.fillStyle = '#fff'; q.font = '16px "Microsoft YaHei",sans-serif'; q.textAlign = 'center'; q.fillText(s, w / 2, h - 10); q.textAlign = 'left';};
    if (sc === 0) {
      const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1636'); gr.addColorStop(.55, '#24396b'); gr.addColorStop(.56, '#0e1a33'); gr.addColorStop(1, '#050a18'); q.fillStyle = gr; q.fillRect(0, 0, w, h);
      q.fillStyle = '#f5f0d8'; q.beginPath(); q.arc(420, 50, 16, 0, 7); q.fill();
      for (let i = 0; i < 27; i++) {const bx_ = i * 20 - (t * 6) % 20, bh = 30 + ((i * 37) % 70); q.fillStyle = '#121a30'; q.fillRect(bx_, 150 - bh, 18, bh);
        for (let y = 150 - bh + 4; y < 146; y += 7) for (let x = bx_ + 3; x < bx_ + 16; x += 5) if (((Math.round(x) * 7 + y * 3 + i) % 5) < 2) {q.fillStyle = '#ffd98a'; q.fillRect(x, y, 2, 3);}}
      for (let y = 154; y < h; y += 4) {q.fillStyle = `rgba(255,210,130,${.25 * Math.random()})`; q.fillRect(80 + Math.sin(y + t * 3) * 30, y, 300, 1);}
      sub('鹭江夜色 · 对面是鼓浪屿');
    } else if (sc === 1) {
      const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f3a35b'); gr.addColorStop(.5, '#f6d38a'); gr.addColorStop(.6, '#c9764a'); gr.addColorStop(1, '#3a2a3a'); q.fillStyle = gr; q.fillRect(0, 0, w, h);
      q.fillStyle = '#ffe2a0'; q.beginPath(); q.arc(300, 120 + k * 40, 30, 0, 7); q.fill();
      q.fillStyle = '#3b2a2c'; q.beginPath(); q.moveTo(0, 165); q.bezierCurveTo(90, 150, 140, 120, 175, 118); q.lineTo(190, 100); q.lineTo(205, 118); q.bezierCurveTo(260, 125, 330, 150, 512, 162); q.lineTo(512, 175); q.lineTo(0, 175); q.fill();
      q.fillStyle = '#2a1f24'; q.fillRect(0, 175, w, h);
      for (let y = 178; y < h; y += 4) {q.fillStyle = `rgba(255,200,120,${.3 * Math.random()})`; q.fillRect(260 + Math.sin(y * .3 + t * 2) * 20, y, 80, 1);}
      const fx0 = -60 + k * 640; q.fillStyle = '#f4f1ea'; q.fillRect(fx0, 182, 60, 10); q.fillRect(fx0 + 10, 174, 34, 8); q.fillStyle = '#c0392b'; q.fillRect(fx0, 190, 60, 3);
      sub('鼓浪屿日落 · 轮渡回厦门');
    } else if (sc === 2) {
      const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7cc2f0'); gr.addColorStop(.45, '#cfe9f7'); gr.addColorStop(.46, '#2f86b8'); gr.addColorStop(.7, '#5fb2cf'); gr.addColorStop(.71, '#ecd9a8'); gr.addColorStop(1, '#d8c08a'); q.fillStyle = gr; q.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) {q.strokeStyle = 'rgba(255,255,255,.7)'; q.lineWidth = 2; q.beginPath(); const y = 150 + i * 6, o = (t * 40 + i * 50) % 512; q.moveTo(o - 60, y); q.quadraticCurveTo(o, y - 4, o + 60, y); q.stroke();}
      for (let i = 0; i < 5; i++) {const px = ((i * 130 - t * 50) % 650 + 650) % 650 - 60; q.strokeStyle = '#3c2f22'; q.lineWidth = 6; q.beginPath(); q.moveTo(px, 272); q.quadraticCurveTo(px + 8, 180, px + 2, 120); q.stroke();
        q.fillStyle = '#1f5a2e'; for (let a = 0; a < 7; a++) {q.save(); q.translate(px + 2, 120); q.rotate(a / 7 * 6.283 + Math.sin(t * 2) * .05); q.beginPath(); q.ellipse(26, 0, 30, 6, 0, 0, 7); q.fill(); q.restore();}}
      sub('环岛路 · 海风和椰子树');
    } else {
      const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#bfe0f2'); gr.addColorStop(.7, '#e9f3ef'); gr.addColorStop(.71, '#6f9a6a'); gr.addColorStop(1, '#3c6b45'); q.fillStyle = gr; q.fillRect(0, 0, w, h);
      for (let i = 0; i < 3; i++) {const x = -40 + ((k * 600 + i * 90) % 600), y = 80 + i * 26 + Math.sin(t * 2 + i) * 6, f = Math.sin(t * 8 + i * 2) * 14;
        q.fillStyle = '#fff'; q.beginPath(); q.ellipse(x, y, 14, 5, 0, 0, 7); q.fill(); q.strokeStyle = '#fff'; q.lineWidth = 3; q.beginPath(); q.moveTo(x - 6, y); q.lineTo(x - 18, y - f); q.moveTo(x + 2, y); q.lineTo(x - 8, y - f * 1.1); q.stroke(); q.strokeStyle = '#e2b13c'; q.lineWidth = 1.5; q.beginPath(); q.moveTo(x + 14, y - 1); q.lineTo(x + 22, y); q.stroke();}
      sub('白鹭 · 厦门的市鸟');
    }
    q.fillStyle = `rgba(0,0,0,${Math.max(0, 1 - Math.min(k, 1 - k) * 14)})`; q.fillRect(0, 0, w, h);   // 段与段之间淡入淡出
    movT.needsUpdate = true;
  }

  // =================== 材质 ===================
  const M = (o, cast = true) => {const m = new THREE.MeshStandardMaterial(Object.assign({envMapIntensity: .22}, o)); m.userData.toy = true; m.userData.cast = cast; return m;};   // 室内：天空环境光压低，不然整屋被天光洗白
  const TM = o => {const m = new THREE.MeshStandardMaterial(Object.assign({transparent: true, depthWrite: false, side: THREE.DoubleSide}, o)); m.userData.toy = true; return m;};
  const floorM = M({map: marbleFloorT, color: '#fff0dc', roughness: .5, metalness: 0, emissive: '#7a6040', emissiveIntensity: .2, envMapIntensity: .08}, false);   // 精修：往暖米色靠，不发冷蓝
  const woodFloorM = M({map: herringT, roughness: .5, emissive: '#2e2014', emissiveIntensity: .1}, false);
  const bathFloorM = M({map: marbleFloorT, color: '#cfc6ba', roughness: .2, emissive: '#3a342c', emissiveIntensity: .1}, false);
  const medalM = M({map: medalT, alphaTest: .5, roughness: .2, emissive: '#3a3024', emissiveIntensity: .12}, false);
  const wallM = M({color: '#d6c6ae', roughness: .85, emissive: '#4a4034', emissiveIntensity: .12});
  const veneerM = M({map: veneerT, roughness: .5, emissive: '#2a1a10', emissiveIntensity: .12});
  const onyxM = M({map: onyxT, emissive: '#ffffff', emissiveMap: onyxT, emissiveIntensity: .55, roughness: .2}, false);
  const ceilM = M({color: '#ece4d6', roughness: .9, emissive: '#6a6052', emissiveIntensity: .15, side: THREE.DoubleSide}, false);
  const woodM = M({color: '#8f6845', roughness: .55, emissive: '#2e2014', emissiveIntensity: .12});
  const walnutM = M({map: veneerT, color: '#b08a6a', roughness: .45, emissive: '#1e140c', emissiveIntensity: .1});
  const navyM = M({color: '#25395e', roughness: .6, emissive: '#0c1424', emissiveIntensity: .25});
  const sofaM = M({color: '#a49a8d', roughness: .95, emissive: '#2c2a26', emissiveIntensity: .12});
  const camelM = M({color: '#b88f5f', roughness: .9, emissive: '#30261a', emissiveIntensity: .12});
  const velvetM = M({color: '#2f4a5e', roughness: .9, emissive: '#0d1820', emissiveIntensity: .15});
  const tuftM = M({map: tuftT, roughness: .95, emissive: '#30261a', emissiveIntensity: .12});
  const whiteM = M({color: '#ebe5da', roughness: .5, emissive: '#57524a', emissiveIntensity: .12});
  const marbleM = M({map: marbleFloorT, color: '#f4f1ec', roughness: .2, emissive: '#55524c', emissiveIntensity: .12});
  const darkStoneM = M({color: '#4e4036', roughness: .25, emissive: '#1a140f', emissiveIntensity: .1});
  const brassM = M({color: '#c9a35a', metalness: .85, roughness: .28, emissive: '#3a2c12', emissiveIntensity: .4});
  const steelM = M({color: '#c6cace', metalness: .8, roughness: .25, emissive: '#2c2e30', emissiveIntensity: .4});
  const blackM = M({color: '#16171a', roughness: .12, metalness: .2});
  const darkM = M({color: '#2b2d31', roughness: .4});
  const linenM = M({color: '#e8e0d2', roughness: .95, emissive: '#4a463e', emissiveIntensity: .12});
  const duvetM = M({color: '#d9cfc0', roughness: .95, emissive: '#3a342a', emissiveIntensity: .12});
  if(refinedHome){
    for(const t of [rugLivT,rugBedT]) weave(t.image.getContext('2d'),t.image.width,t.image.height);
    const fabric=tex(cvs(256,256,linen));
    for(const m of [sofaM,camelM,velvetM]) m.map=fabric;
    floorM.roughness=.29;
    finish(THREE,'wood',woodM,walnutM,veneerM);
    finish(THREE,'metal',steelM,brassM);
    finish(THREE,'fabric',duvetM,linenM,sofaM,camelM,velvetM,tuftM);
    finish(THREE,'stone',marbleM,darkStoneM);
    finish(THREE,'lacquer',whiteM,navyM);
  }
  if(residence){
    brassM.color.set('#d9b776');brassM.roughness=.225;
    camelM.color.set('#b78255');velvetM.color.set('#265568');
    floorM.color.set('#fff7ed');floorM.roughness=.34;
    velvetM.map=tex(cvs(256,256,(q,w,h)=>jacquard(q,w,h,linen)));
  }
  const rugLivM = M({map: rugLivT, roughness: 1, emissive: '#3c372e', emissiveIntensity: .08}, false);
  const rugBedM = M({map: rugBedT, roughness: 1, emissive: '#2c2f33', emissiveIntensity: .08}, false);
  const greenM = M({color: '#4f8f45', roughness: .9, flatShading: true, emissive: '#16300f', emissiveIntensity: .3});
  const petalM = M({color: '#fbf4f6', roughness: .6, emissive: '#5a4a50', emissiveIntensity: .25});
  const pinkM = M({color: '#d86f97', roughness: .6, emissive: '#3a1020', emissiveIntensity: .2});
  const redM = M({color: '#c0392b', roughness: .5}), orangeM = M({color: '#e8a33d', roughness: .5}), juiceM = M({color: '#f0b84a', roughness: .2});
  const bottleM = M({color: '#2a1a1e', roughness: .2, metalness: .3}), bottleGM = M({color: '#22382a', roughness: .2, metalness: .3});
  const sandM = M({color: '#e6d6b0', roughness: 1, emissive: '#3a3020', emissiveIntensity: .2}, false);
  const tileM = M({map: tileT, roughness: .2, emissive: '#1d4a55', emissiveIntensity: .3, side: THREE.DoubleSide}, false);
  const mirrorM = M({color: '#cfd8dc', metalness: .9, roughness: .05, envMapIntensity: 1}, false);
  const artM = [artGold, artSea, artInk].map(t => M({map: t, roughness: .8, emissive: '#3a342a', emissiveIntensity: .2}));
  // 会被「灯光场景」调亮调暗的几样
  const downM = M({color: '#fff6e2', emissive: '#ffe2b0', emissiveIntensity: 1.3}, false);   // 筒灯
  const coveM = M({color: '#fff1d0', emissive: '#ffcf7a', emissiveIntensity: 1.4}, false);   // 灯带
  const crystM = M({color: '#ffffff', emissive: '#fff4dc', emissiveIntensity: 1.1, roughness: .05, metalness: .3}, false);   // 水晶吊灯
  const globeM = M({color: '#fff6e4', emissive: '#ffd79a', emissiveIntensity: 1.2, roughness: .3}, false);   // 玻璃球吊灯、台灯
  const poolLedM = M({color: '#bff4ff', emissive: '#6fe0ff', emissiveIntensity: 1.6}, false);
  const screenM = M({color: '#0c0d10', roughness: .15, emissive: '#ffffff', emissiveMap: movT, emissiveIntensity: 0}, false);
  // 影音室放片：内容表里有影片就放影片（每次坐下换下一部），没有就放《鹭岛风光》动画；按需加载，起身就停
  const movP = makePlayer(THREE, {near: 3, far: 12, idleText: '影音室'}); let movI = -1, movBar = null;
  // 开片：贴到大屏 + 底部控制条（UI 的 xmUI.playbar：暂停 / 音量 / 起身）
  function movStart(it) {
    movP.play(it, (x, early) => {if (movBar) {movBar.close(); movBar = null;} screenM.emissiveMap = movT; if (!early) toast('放完了', `《${x.title}》 · 按 E 再选一部`);});
    screenM.emissiveMap = movP.texture; toast('《' + it.title + '》', '影音室 · ' + (it.author ? it.author + ' · ' + it.license + ' · ' : '') + 'E 换片 · F 起身');   // 标题只放片名，窄屏不断行
    const U = window.xmUI; if (U && U.playbar) {if (movBar) movBar.close(); movBar = U.playbar({title: it.title, sub: it.en || '', getTime: () => movP.time, getDur: () => movP.duration, onToggle: p => p ? movP.pause() : movP.resume(), onVolume: v => movP.setVolume(v), exitText: '起身', onExit: () => getUp()});}
  }
  // 选片：有 UI 的选片卡就弹（免费，按钮是「开始放映」）；没有就按顺序轮流放。返回有没有片子可放
  function movPick() {
    const fl = filmList('home'); if (!fl.length) return false;   // 影音室：《羊驼 2》《每日小狗》
    const U = window.xmUI;
    if (U && U.mediaPicker) {U.mediaPicker(fl, it => {movStart(it);}, {title: '帝景苑 · 影音室', sel: movP.item ? movP.item.id : undefined}); return true;}
    movI = (movI + 1) % fl.length; movStart(fl[movI]); return true;
  }
  const panelM = M({color: '#101418', emissive: '#7fd0ff', emissiveIntensity: .6, roughness: .2}, false);
  const fridgeInM = M({color: '#f4f7fa', emissive: '#cfe6ff', emissiveIntensity: .5}, false);
  const glassM = TM({map: glassT, roughness: .08, metalness: .25});
  const clearM = TM({color: '#dff2f5', opacity: .18, roughness: .05, metalness: .3});
  const tankWaterM = TM({color: '#4fb6d8', opacity: .32, emissive: '#1a6a8a', emissiveIntensity: .5});
  const waterM = TM({map: causT, color: '#9fe6f5', opacity: .62, roughness: .05, metalness: .15, emissive: '#2aa7c4', emissiveIntensity: .35});
  const sheerM = TM({color: '#efe6d6', opacity: .86, roughness: 1, emissive: '#6a6152', emissiveIntensity: .35});   // 纱帘：拉上要看得出来
  const drapeM = M({color: '#c8b08a', roughness: .95, emissive: '#30261a', emissiveIntensity: .12, side: THREE.DoubleSide});
  const baseList = [floorM, woodFloorM, wallM, ceilM, whiteM, marbleM, veneerM, linenM];
  for (const m of [sofaM, camelM, velvetM, linenM, duvetM, tuftM]) m.userData.soft = true;

  // =================== 几何：按材质攒起来最后合并 ===================
  const G = new THREE.Group(); G.position.set(C[0], Yf, C[1]); G.rotation.y = TH; scene.add(G);
  const acc = new Map(), add = (geo, m) => {let a = acc.get(m); if (!a) acc.set(m, a = []); const q = geo.index ? geo.toNonIndexed() : geo; a.push(q); return q;};
  // 软装（沙发、床品、靠垫、坐垫）用圆角盒子，倒边看着像布艺；硬的（墙、柜、石材）还是直角
  // 玩具风精修：软装大圆角，硬家具（柜、桌、墙、石材）也带一圈小倒角；地面、天花、玻璃、水面、灯片这些片状的不倒角
  // 落地的家具底下自动铺一块柔和的接触阴影（一、二楼地板都认），屋里不再像东西飘在地上
  const HARD = new Set([floorM, woodFloorM, bathFloorM, medalM, ceilM, glassM, clearM, tileM, waterM, tankWaterM, sheerM, screenM, panelM, rugLivM, rugBedM, downM, coveM, mirrorM]);
  const blobT = tex(cvs(128, 128, (q, w, h) => {const gr = q.createRadialGradient(64, 64, 8, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(.55, 'rgba(0,0,0,.32)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(0, 0, w, h);}));
  const blobM = new THREE.MeshBasicMaterial({map: blobT, color: '#2e2218', transparent: true, opacity: .5, depthWrite: false}); blobM.userData.toy = true;
  const FLOORS = [0, U0];
  const blob = (x0, x1, z0, z1, fl, pad = .16) => add(new THREE.PlaneGeometry(x1 - x0 + pad * 2, z1 - z0 + pad * 2).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, fl + .034, (z0 + z1) / 2), blobM);
  const box = (x0, x1, y0, y1, z0, z1, m) => {const w = x1 - x0, h = y1 - y0, d = z1 - z0, mn = Math.min(w, h, d), soft = m.userData.soft;
    const geo = !HARD.has(m) && mn > .03 ? new RoundedBoxGeometry(w, h, d, soft ? 2 : 1, Math.min(soft ? .07 : .03, mn * (soft ? .32 : .2))) : new THREE.BoxGeometry(w, h, d);
    if (!HARD.has(m) && h > .18) {const fl = FLOORS.find(f => Math.abs(y0 - f) < .08), A = w * d; if (fl !== undefined && A > .05 && A < 14 && Math.max(w, d) / Math.min(w, d) < 14) blob(x0, x1, z0, z1, fl);}
    return add(geo.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), m);};
  const cyl = (x, z, r0, r1, y0, y1, m, n = 28) => {
    if (!HARD.has(m) && Math.max(r0, r1) > .12 && y1 - y0 > .15) {const fl = FLOORS.find(f => Math.abs(Math.min(y0, y1) - f) < .08), r = Math.max(r0, r1); if (fl !== undefined) blob(x - r, x + r, z - r, z + r, fl, .12);}
    return add(new THREE.CylinderGeometry(r0, r1, y1 - y0, n).translate(x, (y0 + y1) / 2, z), m);};
  const sph = (x, y, z, r, m, sx = 1, sy = 1, sz = 1, d = 1) => add(new THREE.IcosahedronGeometry(r, d).scale(sx, sy, sz).translate(x, y, z), m);
  const disc = (x, z, r, y, m, n = 48) => add(new THREE.CircleGeometry(r, n).rotateX(-Math.PI / 2).translate(x, y, z), m);
  const arcSeg = (cx, cz, a0, a1, r0, r1, y0, y1, m) => {const am = (a0 + a1) / 2, rm = (r0 + r1) / 2, L_ = (a1 - a0) * rm + .03;
    return add(new THREE.BoxGeometry(L_, y1 - y0, r1 - r0).applyMatrix4(new THREE.Matrix4().makeRotationY(-am - Math.PI / 2)).translate(cx + Math.cos(am) * rm, (y0 + y1) / 2, cz + Math.sin(am) * rm), m);};
  const strip = (pts, y0, y1, uw, closed = true) => {const pos = [], uv = []; let s = 0; const n = closed ? pts.length : pts.length - 1;
    for (let k = 0; k < n; k++) {const [ax, az] = pts[k], [bx2, bz2] = pts[(k + 1) % pts.length], l = Math.hypot(bx2 - ax, bz2 - az);
      const q = [[ax, y0, az, s], [bx2, y0, bz2, s + l], [bx2, y1, bz2, s + l], [ax, y1, az, s]]; for (const i of [0, 1, 2, 0, 2, 3]) {const [x, y, z, u] = q[i]; pos.push(x, y, z); uv.push(u / uw, (y - y0) / (y1 - y0));} s += l;}
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gg.computeVertexNormals(); return gg;};
  const shapeOf = (pts, Cls = THREE.Shape) => new Cls(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const rectPts = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const floorMesh = (shapes, m) => {const me = new THREE.Mesh(new THREE.ShapeGeometry(shapes).rotateX(-Math.PI / 2).translate(0, .02, 0), m); me.receiveShadow = true; G.add(me); return me;};
  const BL = [], blk = (x0, x1, z0, z1) => BL.push([x0, x1, z0, z1]);
  const wall = (x0, x1, z0, z1, m = wallM) => {box(x0, x1, 0, HH, z0, z1, m); box(x0 - .02, x1 + .02, 0, .1, z0 - .02, z1 + .02, brassM); box(x0 - .04, x1 + .04, HH - .16, HH - .03, z0 - .04, z1 + .04, whiteM); blk(x0 - .15, x1 + .15, z0 - .15, z1 + .15);};   // 墙脚一道铜踢脚，墙顶一道白檐线
  const picture = (x, z, rotY, w, h, y, mi) => {add(new THREE.PlaneGeometry(w, h).rotateY(rotY).translate(x, y, z), artM[mi]);
    add(new THREE.BoxGeometry(w + .1, h + .1, .04).rotateY(rotY).translate(x - Math.sin(rotY) * .025, y, z - Math.cos(rotY) * .025), brassM);};
  // 墙面护墙板线框：axis='x' 表示墙面在 x = c（法线朝 dir），沿 z 从 a0 到 a1 分 cols 格；'z' 同理。线条往墙外凸 3.5 厘米
  const frames = (axis, c, dir, a0, a1, y0, y1, cols, m = whiteM) => {const w = (a1 - a0) / cols, t = .045, d = .035, o = c + dir * d / 2;
    const bar = (ua, ub, va, vb) => axis === 'x' ? box(o - d / 2, o + d / 2, va, vb, ua, ub, m) : box(ua, ub, va, vb, o - d / 2, o + d / 2, m);
    for (let k = 0; k < cols; k++) {const u0 = a0 + k * w + .14, u1 = a0 + (k + 1) * w - .14, v0 = y0 + .14, v1 = y1 - .14;
      bar(u0, u1, v0, v0 + t); bar(u0, u1, v1 - t, v1); bar(u0, u0 + t, v0 + t, v1 - t); bar(u1 - t, u1, v0 + t, v1 - t);}};
  // 壁灯：铜底座 + 弯臂 + 暖光玻璃球（贴在 axis 墙上，朝 dir）
  const sconce = (axis, c, dir, u, y) => {const P_ = n => axis === 'x' ? [c + dir * n, u] : [u, c + dir * n];
    {const [x, z] = P_(.02); if (axis === 'x') box(x - .02, x + .02, y - .14, y + .14, z - .07, z + .07, brassM); else box(x - .07, x + .07, y - .14, y + .14, z - .02, z + .02, brassM);}
    {const [x, z] = P_(.14); cyl(x, z, .018, .018, y - .02, y + .1, brassM, 6); sph(x, y + .2, z, .11, globeM, 1, 1.15, 1); cyl(x, z, .05, .07, y + .06, y + .1, brassM, 10);}};
  const orchid = (x, y, z, s = 1) => {cyl(x, z, .09 * s, .07 * s, y, y + .22 * s, whiteM, 14); for (let k = 0; k < 3; k++) {const a = k * 2.1, ex = x + Math.cos(a) * .12 * s, ez = z + Math.sin(a) * .12 * s;
      add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, y + .2 * s, z), new THREE.Vector3(x, y + .7 * s, z), new THREE.Vector3(ex, y + .62 * s, ez)), 6, .008, 4), greenM);
      for (let f = 0; f < 5; f++) sph(x + (ex - x) * (.4 + f * .15), y + (.66 - f * .03) * s, z + (ez - z) * (.4 + f * .15), .045 * s, k ? petalM : pinkM, 1, .5, 1, 0);}
    sph(x, y + .24 * s, z, .1 * s, greenM, 1.4, .3, 1.4, 0);};
  const plant = (x, z, s = 1) => {cyl(x, z, .42 * s, .32 * s, 0, .8 * s, whiteM, 18); if(refinedHome){
    cyl(x,z,.39*s,.39*s,.795*s,.815*s,walnutM,18);add(crown(THREE,x,.81*s,z,s),greenM);
  }else{ sph(x, 1.5 * s, z, .8 * s, greenM, 1, 1.3, 1); sph(x + .3 * s, 2.1 * s, z - .2 * s, .5 * s, greenM);} blk(x - .5 * s, x + .5 * s, z - .5 * s, z + .5 * s);};
  const books = (x, y, z, n, rot = 0) => {for (let k = 0; k < n; k++) add(new THREE.BoxGeometry(.32 - k * .03, .04, .24 - k * .02).rotateY(rot + k * .2).translate(x, y + .02 + k * .042, z), [camelM, navyM, whiteM, darkM][k % 4]);};
  const lamp = (x, y, z) => {cyl(x, z, .1, .14, y, y + .4, brassM, 14); cyl(x, z, .2, .26, y + .4, y + .7, linenM, 20); disc(x, z, .19, y + .41, globeM, 16);};

  // ---------------- 地板、天花、落地玻璃、靠窗木饰面吊顶带 ----------------
  const CX = 6, CZ0 = -6, CZ1 = 4, LZ = Math.min(13.5, hs - 8.5), BZ = -9, BZ2 = -16.6;
  // 旋转楼梯（西厅，通二楼）：中心柱 SR0、外径 SR1，转 1¼ 圈；楼板上开一个扇形洞，留 0~0.7 弧度那一片做二楼平台
  const SX = -Math.min(14, ht - 5.2), SZ = -3, SR0 = .22, SR1 = 1.75, HOLE = SR1 + .15, A0 = -Math.PI / 2, TOT = 2.5 * Math.PI;
  const PIE = [[SX, SZ]]; for (let k = 0; k <= 24; k++) {const a = .7 + (2 * Math.PI - .7) * k / 24; PIE.push([SX + Math.cos(a) * HOLE, SZ + Math.sin(a) * HOLE]);}
  const px1 = ht - 1.7, px0 = px1 - 5.4, pz0 = -7.4; let pz1 = hs - 7.5;
  while (pz1 > pz0 + 6 && !inRR(px1 + .6, pz1 + .6, .3)) pz1 -= .25;
  const bedPoly = cornerPoly(CX + .1, BZ - .1, BZ2), bathPoly = cornerPoly(CX + .1, BZ2, -hs + .4), suitePoly = cornerPoly(CX + .1, BZ - .1, -hs + .4), studyPts = rectPts(-CX + .1, -hs + .4, CX - .1, CZ0 - .1);
  {const sh = shapeOf(ring(0)); sh.holes.push(shapeOf(rectPts(px0, pz0, px1, pz1), THREE.Path), shapeOf(suitePoly, THREE.Path), shapeOf(studyPts, THREE.Path));
    floorMesh(sh, floorM); floorMesh([shapeOf(bedPoly), shapeOf(studyPts)], woodFloorM); floorMesh(shapeOf(bathPoly), bathFloorM);
    const cs = new THREE.Shape(ring(0).map(([x, z]) => new THREE.Vector2(x, z))); cs.holes.push(new THREE.Path(PIE.map(([x, z]) => new THREE.Vector2(x, z))));
    const cg = new THREE.ShapeGeometry(cs); cg.rotateX(Math.PI / 2); cg.translate(0, HH - .02, 0); G.add(new THREE.Mesh(cg, ceilM));
    const so = new THREE.Shape(ring(0).map(([x, z]) => new THREE.Vector2(x, z))); so.holes.push(new THREE.Path(ring(1.4).map(([x, z]) => new THREE.Vector2(x, z))));
    add(new THREE.ShapeGeometry(so).rotateX(Math.PI / 2).translate(0, HH - .38, 0), veneerM);
    add(strip(ring(1.4), HH - .38, HH, 1.2), veneerM); add(strip(ring(1.42), HH - .44, HH - .38, 50), coveM);}
  {const gm = new THREE.Mesh(strip(ring(.05, 12), 0, HH, 1.6), glassM); gm.renderOrder = 2; G.add(gm);
    const pz = ring(.28, 12); for (let k = 0; k < pz.length; k++) {const [ax, az] = pz[k], [bx2, bz2] = pz[(k + 1) % pz.length], l = Math.hypot(bx2 - ax, bz2 - az), a = Math.atan2(bz2 - az, bx2 - ax);
      add(new THREE.BoxGeometry(l + .02, .12, .34).rotateY(-a).translate((ax + bx2) / 2, .06, (az + bz2) / 2), darkStoneM);}}

  // ---------------- 核心筒：正面铜电梯门 + 两侧背光琥珀玉石；西面玻璃酒柜；东面鱼缸；背面胡桃木影音墙 ----------------
  box(-CX, CX, 0, HH, CZ0, CZ1, veneerM); blk(-CX - .15, CX + .15, CZ0 - .15, CZ1 + .15);
  box(-1.55, 1.55, 0, 3.2, CZ1, CZ1 + .14, brassM);
  box(-1.15, -.02, .02, 2.9, CZ1 + .14, CZ1 + .19, steelM); box(.02, 1.15, .02, 2.9, CZ1 + .14, CZ1 + .19, steelM);
  box(1.68, 1.84, 1.15, 1.45, CZ1, CZ1 + .06, brassM); box(1.72, 1.8, 1.22, 1.3, CZ1 + .06, CZ1 + .08, downM);
  box(-.5, .5, 3.3, 3.58, CZ1 + .14, CZ1 + .17, darkM); box(-.3, .3, 3.36, 3.52, CZ1 + .17, CZ1 + .18, coveM);
  for (const sd of [-1, 1]) {const xa = sd < 0 ? -5.7 : 2.9, xb = sd < 0 ? -2.9 : 5.7;
    box(xa - .08, xb + .08, .3, 3.9, CZ1, CZ1 + .06, brassM); box(xa, xb, .38, 3.82, CZ1 + .06, CZ1 + .08, onyxM);
    box(xa - .1, xb + .1, 0, .3, CZ1, CZ1 + .5, darkStoneM); orchid((xa + xb) / 2 + sd * .6, .3, CZ1 + .25, 1.2); blk(xa - .1, xb + .1, CZ1, CZ1 + .6);}
  for (const x of [-2.35, 2.35]) {box(x - .17, x + .17, 1.15, 1.6, CZ1, CZ1 + .03, darkM); box(x - .14, x + .14, 1.18, 1.57, CZ1 + .03, CZ1 + .04, panelM);}   // 智能面板（灯光 / 窗帘）
  // 玄关：大理石十六角星拼花 + 白色大理石白鹭雕塑
  {disc(0, 7.2, 2.1, .03, medalM, 64);
    cyl(0, 7.2, .42, .46, 0, 1.0, marbleM, 32); cyl(0, 7.2, .48, .48, 1.0, 1.05, brassM, 32); blk(-.6, .6, 6.6, 7.8);
    sph(0, 1.55, 7.2, .28, marbleM, 1, .7, 1.6);
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.65, 6.85), new THREE.Vector3(0, 1.98, 6.7), new THREE.Vector3(0, 2.22, 6.88), new THREE.Vector3(0, 2.36, 6.72)]), 16, .05, 8), marbleM);
    sph(0, 2.38, 6.68, .08, marbleM, 1, .85, 1.4); add(new THREE.ConeGeometry(.025, .26, 8).rotateX(-Math.PI / 2 + .2).translate(0, 2.36, 6.5), darkM);
    for (const sd of [-1, 1]) {const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(.3, .12, .7, .44, 1.0, .9); sh.bezierCurveTo(.8, .62, .65, .44, .42, .3); sh.bezierCurveTo(.5, .2, .3, .06, 0, -.1);
      add(new THREE.ExtrudeGeometry(sh, {depth: .03, bevelEnabled: false, curveSegments: 10}).scale(sd * .62, .62, 1).rotateY(sd * .3).translate(sd * .12, 1.5, 7.25), marbleM);}
    for (const x of [-.08, .08]) cyl(x, 7.25, .012, .012, 1.05, 1.4, darkM, 6);}

  // ---------------- 客厅：大圆形吊顶 + 三层环形吊灯、弧形灰沙发（靠枕、搭毯）、圆茶几、圆地毯、驼色单椅 ----------------
  {add(new THREE.RingGeometry(6.1, 6.45, 96).rotateX(Math.PI / 2).translate(0, HH - .04, LZ), coveM);
    add(new THREE.CircleGeometry(6.1, 96).rotateX(Math.PI / 2).translate(0, HH - .03, LZ), whiteM);
    add(new THREE.CylinderGeometry(6.45, 6.45, .3, 96, 1, true).translate(0, HH - .2, LZ), veneerM);
    if(refinedHome){
      // 三层灯环的拉索、切面吊坠和半透感珠头，按铜件和原灯带材质合批。
      for(const [r,drop,n] of [[1.9,1.6,48],[1.3,1.85,32],[.75,2.05,24]]){
        for(let i=0;i<n;i++){
          const a=i*Math.PI*2/n,x=r*Math.cos(a),z=LZ+r*Math.sin(a),y=HH-drop;
          const len=.085+.115*(.5+.5*Math.cos(a*6));
          if(i%(n/4)===0)cyl(x,z,.009,.009,y,HH-.04,brassM,5);
          cyl(x,z,.018,.022,y-.09-len,y-.06,brassM,5);
          const bead=new THREE.OctahedronGeometry(.038);
          add(bead.scale(1,1.9,1).translate(x,y-len-.12,z),i%3?coveM:brassM);
        }
      }
    }
    for (const [rr, y] of [[1.9, HH - 1.6], [1.3, HH - 1.85], [.75, HH - 2.05]]) {add(new THREE.TorusGeometry(rr, .06, 8, 80).rotateX(Math.PI / 2).translate(0, y, LZ), brassM); add(new THREE.TorusGeometry(rr, .035, 8, 80).rotateX(Math.PI / 2).translate(0, y - .07, LZ), coveM);}
    for (let k = 0; k < 6; k++) {const a = k / 6 * 6.283, r = k % 2 ? 1.3 : 1.9; cyl(Math.cos(a) * r, LZ + Math.sin(a) * r, .006, .006, HH - (k % 2 ? 1.85 : 1.6), HH, steelM, 4);}
    disc(0, LZ, 4.7, .025, rugLivM, 72);
    const n = 18, A0 = Math.PI + .38, A1 = 2 * Math.PI - .38;
    for (let k = 0; k < n; k++) {const a0 = A0 + (A1 - A0) * k / n, a1 = A0 + (A1 - A0) * (k + 1) / n;
      arcSeg(0, LZ, a0, a1, 3.2, 4.3, .12, .44, sofaM); arcSeg(0, LZ, a0 + .004, a1 - .004, 3.22, 4.28, .44, .5, sofaM); arcSeg(0, LZ, a0, a1, 4.05, 4.35, .44, .95, sofaM); arcSeg(0, LZ, a0, a1, 3.25, 4.3, 0, .12, darkM);
      const am = (a0 + a1) / 2, cx = Math.cos(am) * 3.8, cz = LZ + Math.sin(am) * 3.8; blk(cx - .6, cx + .6, cz - .6, cz + .6);
      if (k % 3 === 1) {const px = Math.cos(am) * 3.95, pz = LZ + Math.sin(am) * 3.95; add(new THREE.BoxGeometry(.5, .42, .14).rotateX(-.25).rotateY(-am - Math.PI / 2).translate(px, .72, pz), k % 6 === 1 ? camelM : velvetM);}}
    {const a = A0 + .5; add(new THREE.BoxGeometry(.9, .05, .9).rotateY(-a - Math.PI / 2).translate(Math.cos(a) * 3.7, .52, LZ + Math.sin(a) * 3.7), camelM);}   // 搭毯
    // 精修：隔一段多一个圆角小靠枕（浅色 / 丝绒交替）
    for (let k = 0; k < n; k += 2) {const a0 = A0 + (A1 - A0) * (k + .5) / n, px = Math.cos(a0) * 3.9, pz = LZ + Math.sin(a0) * 3.9;
      add(new RoundedBoxGeometry(.42, .36, .16, 2, .06).rotateX(-.3).rotateY(-a0 - Math.PI / 2).translate(px, .7, pz), k % 4 ? linenM : velvetM);}
    // 茶几：黄铜托盘、白瓷花瓶插花、两支蜡烛、一碗青橘
    {const tx = .25, tz = LZ - .15; cyl(tx, tz, .28, .28, .4, .42, brassM, 24);
      cyl(tx - .1, tz, .07, .05, .42, .7, whiteM, 16); for (let k = 0; k < 5; k++) {const a = k * 1.26, ex = tx - .1 + Math.cos(a) * .12, ez = tz + Math.sin(a) * .12;
        add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(tx - .1, .66, tz), new THREE.Vector3(tx - .1, .85, tz), new THREE.Vector3(ex, .95, ez)), 5, .007, 4), greenM); sph(ex, .97, ez, .045, k % 2 ? pinkM : petalM, 1, .8, 1, 1);}
      for (const dx of [.08, .16]) {const hh = dx > .1 ? .14 : .1; cyl(tx + dx, tz + .1, .025, .025, .42, .42 + hh, whiteM, 10); sph(tx + dx, .44 + hh, tz + .1, .012, globeM);}
      cyl(-.65, LZ + .6, .12, .08, .4, .47, whiteM, 16); for (let k = 0; k < 4; k++) sph(-.68 + (k % 2) * .06, .5, LZ + .57 + Math.floor(k / 2) * .06, .035, orangeM, 1, 1, 1, 1);}
    cyl(-.2, LZ + .2, 1.05, 1.05, .34, .4, marbleM); cyl(-.2, LZ + .2, .35, .45, 0, .34, brassM); blk(-1.25, .85, LZ - .85, LZ + 1.25);
    cyl(1.55, LZ + 1.3, .55, .55, .44, .48, marbleM); cyl(1.55, LZ + 1.3, .08, .25, 0, .44, brassM);
    orchid(-.45, .4, LZ + .15, 1.3); books(.3, .4, LZ + .5, 3, .4); sph(1.55, .56, LZ + 1.3, .09, brassM);
    for (const sd of [-1, 1]) {const x = sd * 3.4, z = LZ + 3.6;
      box(x - .45, x + .45, .1, .44, z - .4, z + .4, camelM); box(x - .45, x + .45, .44, .95, z + .32, z + .46, camelM); box(x - .48, x - .4, .1, .7, z - .4, z + .46, camelM); box(x + .4, x + .48, .1, .7, z - .4, z + .46, camelM);
      for (const [a, b] of [[-.4, -.35], [.4, -.35], [-.4, .4], [.4, .4]]) cyl(x + a, z + b, .025, .02, 0, .1, brassM, 6);
      blk(x - .55, x + .55, z - .5, z + .55);
      cyl(x + sd * .85, z, .28, .28, .55, .58, marbleM); cyl(x + sd * .85, z, .03, .03, 0, .55, brassM, 8); lamp(x + sd * .85, .58, z);}
    for (const sd of [-1, 1]) {cyl(sd * 4.9, LZ - 2.2, .02, .02, 0, 1.75, brassM, 6); cyl(sd * 4.9, LZ - 2.2, .2, .2, 0, .03, brassM); sph(sd * 4.9, 1.85, LZ - 2.2, .24, globeM, 1, .7, 1);}}
  // ===== 第二轮精修 · 客厅（进门第一眼）=====
  {// 吊顶叠级：圆顶外面再围一圈方形叠级（木饰面底板 + 内沿暖光灯槽），圆顶上加放射线条和两道铜圈
    const tx0 = -8.8, tx1 = 8.8, tz0 = LZ - 7.0, tz1 = Math.min(LZ + 7.0, hs - 2.4), sw = .7;
    for (const [a, b, c, d] of [[tx0, tx1, tz0, tz0 + sw], [tx0, tx1, tz1 - sw, tz1], [tx0, tx0 + sw, tz0, tz1], [tx1 - sw, tx1, tz0, tz1]]) {
      box(a, b, HH - .32, HH - .02, c, d, whiteM);}
    for (const [a, b, c, d] of [[tx0 + sw, tx1 - sw, tz0 + sw - .02, tz0 + sw + .03], [tx0 + sw, tx1 - sw, tz1 - sw - .03, tz1 - sw + .02], [tx0 + sw - .02, tx0 + sw + .03, tz0 + sw, tz1 - sw], [tx1 - sw - .03, tx1 - sw + .02, tz0 + sw, tz1 - sw]])
      box(a, b, HH - .36, HH - .3, c, d, coveM);
    for (const r of [2.6, 4.3]) add(new THREE.TorusGeometry(r, .03, 6, 96).rotateX(Math.PI / 2).translate(0, HH - .05, LZ), brassM);
    for (let k = 0; k < 24; k++) {const a = k / 24 * 6.283, r0 = 2.62, r1 = 6.05; add(new THREE.BoxGeometry(r1 - r0, .03, .05).translate((r0 + r1) / 2, 0, 0).rotateY(-a).translate(0, HH - .05, LZ), whiteM);}}
  {// 沙发背后一条弧形长边柜（胡桃木 + 大理石台面），台面上台灯、书、花瓶、果盘
    const AA0 = Math.PI + .62, AA1 = 2 * Math.PI - .62, nn = 12;
    for (let k = 0; k < nn; k++) {const a0 = AA0 + (AA1 - AA0) * k / nn, a1 = AA0 + (AA1 - AA0) * (k + 1) / nn; arcSeg(0, LZ, a0, a1, 4.55, 4.95, 0, .74, walnutM); arcSeg(0, LZ, a0, a1, 4.52, 4.98, .74, .78, marbleM);
      const am = (a0 + a1) / 2; blk(Math.cos(am) * 4.75 - .35, Math.cos(am) * 4.75 + .35, LZ + Math.sin(am) * 4.75 - .35, LZ + Math.sin(am) * 4.75 + .35);}
    const at = (a, r = 4.75) => [Math.cos(a) * r, LZ + Math.sin(a) * r];
    for (const a of [AA0 + .12, AA1 - .12]) {const [x, z] = at(a); lamp(x, .78, z);}
    {const [x, z] = at(AA0 + .55); cyl(x, z, .1, .07, .78, 1.15, whiteM, 16); for (let k = 0; k < 3; k++) cyl(x + (k - 1) * .05, z, .006, .006, 1.1, 1.55, greenM, 4); sph(x, 1.6, z, .14, greenM, 1, 1.3, 1);}
    {const [x, z] = at(Math.PI * 1.5 - .2); books(x, .78, z, 3, .3); const [x2, z2] = at(Math.PI * 1.5 + .25); cyl(x2, z2, .22, .14, .78, .86, brassM, 20); for (let k = 0; k < 4; k++) sph(x2 + (k % 2) * .08 - .04, .9, z2 + (k >> 1) * .08 - .04, .045, [orangeM, greenM, redM, orangeM][k], 1, 1, 1, 0);}
    {const [x, z] = at(AA1 - .55); cyl(x, z, .09, .12, .78, 1.05, navyM, 16); cyl(x, z, .05, .05, 1.05, 1.12, navyM, 12);}}
  {// 大地毯：一整块浅驼色方地毯垫在圆地毯下面，把沙发、单椅、茶几连成一组
    add(new THREE.PlaneGeometry(11.6, 11.2).rotateX(-Math.PI / 2).translate(0, .023, LZ + 1.6), M({color: '#d9c7a6', roughness: 1, emissive: '#3a3020', emissiveIntensity: .12}, false));
    for (const [w, d, z] of [[11.6, .12, LZ - 4.0], [11.6, .12, LZ + 7.2]]) add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, .0235, z), brassM);}
  {// 西侧装饰墙（客厅和餐厅之间）：胡桃木饰面 + 铜线 + 三个暖光展示龛（花瓶、盘子、雕塑），前面一条矮柜
    const wx = -7.6, z0 = 7.6, z1 = 12.6;
    box(wx - .15, wx + .15, 0, 3.3, z0, z1, veneerM); box(wx - .17, wx + .17, 3.3, 3.38, z0 - .02, z1 + .02, brassM); blk(wx - .3, wx + .3, z0, z1);
    for (const y of [1.1, 2.6]) box(wx + .15, wx + .17, y, y + .025, z0 + .1, z1 - .1, brassM);
    for (let k = 0; k < 3; k++) {const zc = z0 + .9 + k * 1.6; box(wx + .1, wx + .16, 1.35, 2.35, zc - .55, zc + .55, coveM); box(wx + .16, wx + .45, 1.35, 1.4, zc - .55, zc + .55, whiteM);
      if (k === 0) {cyl(wx + .3, zc, .1, .07, 1.4, 1.75, whiteM, 16); cyl(wx + .3, zc, .05, .05, 1.75, 1.85, whiteM, 12);}
      if (k === 1) add(new THREE.CylinderGeometry(.28, .28, .03, 32).rotateZ(Math.PI / 2).rotateZ(.15).translate(wx + .3, 1.7, zc), brassM);
      if (k === 2) {sph(wx + .3, 1.6, zc, .16, navyM, 1, 1.4, 1); cyl(wx + .3, zc, .08, .1, 1.4, 1.46, darkStoneM, 12);}}
    box(wx + .2, wx + .7, 0, .62, z0 + .2, z1 - .2, walnutM); box(wx + .18, wx + .72, .62, .66, z0 + .18, z1 - .18, marbleM); blk(wx + .1, wx + .8, z0 + .1, z1 - .1);
    lamp(wx + .45, .66, z0 + .7); orchid(wx + .45, .66, z1 - .8, 1); books(wx + .45, .66, (z0 + z1) / 2, 3, 1.4);}
  {// 东侧电视背景墙：浅色石材大板 + 竖向木条 + 黑色大屏 + 悬浮电视柜（灯带）+ 两侧壁灯
    const wx = 7.6, z0 = 7.2, z1 = 12.8;
    box(wx - .15, wx + .15, 0, 3.4, z0, z1, marbleM); blk(wx - .3, wx + .3, z0, z1);
    for (let z = z0 + .15; z < z1; z += .32) {if (z > z0 + 1.2 && z < z1 - 1.2) continue; box(wx - .2, wx - .15, 0, 3.4, z, z + .14, walnutM);}
    box(wx - .2, wx - .16, 1.2, 2.8, z0 + 1.35, z1 - 1.35, blackM); box(wx - .21, wx - .2, 1.24, 2.76, z0 + 1.39, z1 - 1.39, M({color: '#14202c', roughness: .15, emissive: '#1a3048', emissiveIntensity: .25}, false));
    box(wx - .65, wx - .15, .32, .62, z0 + 1.0, z1 - 1.0, walnutM); box(wx - .66, wx - .15, .29, .32, z0 + 1.0, z1 - 1.0, coveM); blk(wx - .75, wx - .1, z0 + .9, z1 - .9);
    for (const z of [z0 + .6, z1 - .6]) sconce('x', wx - .15, -1, z, 2.2);
    cyl(wx - .4, z0 + 1.5, .07, .05, .62, .9, whiteM, 14); sph(wx - .4, 1.0, z0 + 1.5, .1, greenM, 1, 1.2, 1); books(wx - .4, .62, z1 - 1.6, 2, .2);}
  {// 玄关两侧：大理石边柜（台灯 + 花瓶）、一人高的大盆栽
    for (const sd of [-1, 1]) {const x0 = sd * 3.3, x1 = sd * 5.1, z0 = 5.0, z1 = 5.45; box(Math.min(x0, x1), Math.max(x0, x1), 0, .82, z0, z1, walnutM); box(Math.min(x0, x1) - .02, Math.max(x0, x1) + .02, .82, .86, z0 - .02, z1 + .02, marbleM);
      blk(Math.min(x0, x1) - .1, Math.max(x0, x1) + .1, z0 - .1, z1 + .1); lamp(sd * 4.6, .86, (z0 + z1) / 2); cyl(sd * 3.75, (z0 + z1) / 2, .09, .06, .86, 1.2, whiteM, 14); sph(sd * 3.75, 1.3, (z0 + z1) / 2, .12, pinkM, 1, .8, 1);
      plant(sd * 5.8, 6.0, 1.1);}}
  {// 窗边休闲角：两张驼色躺椅 + 脚凳 + 圆边几，对着海
    const wz = Math.min(LZ + 7.6, hs - 1.9);
    for (const sd of [-1, 1]) {const x = sd * 1.25; box(x - .4, x + .4, .1, .4, wz - .55, wz + .35, camelM); box(x - .4, x + .4, .4, 1.0, wz - .62, wz - .45, camelM); box(x - .3, x + .3, .1, .36, wz + .5, wz + .9, camelM);
      for (const [a, b] of [[-.36, -.5], [.36, -.5], [-.36, .3], [.36, .3]]) cyl(x + a, wz + b, .02, .02, 0, .1, brassM, 6); blk(x - .5, x + .5, wz - .7, wz + 1.0);}
    cyl(0, wz, .26, .26, .52, .56, marbleM, 20); cyl(0, wz, .03, .05, 0, .52, brassM, 8); cyl(0, wz, .04, .035, .56, .66, juiceM, 10); blk(-.35, .35, wz - .35, wz + .35);}

  // 三角钢琴：亮黑漆面、掀开的琴盖、黑白琴键、琴凳；弹的人朝海坐
  const PNX = 7.8, PNZ = Math.min(16.6, hs - 6.4);
  {const sh = new THREE.Shape(); const pts = [[-.75, 0], [.75, 0], [.75, .95]]; for (let k = 1; k <= 12; k++) {const t = k / 12; pts.push([.75 - t * .55 - Math.sin(t * Math.PI) * .12, .95 + t * 1.0]);} pts.push([-.25, 2.0], [-.6, 1.85], [-.75, 1.55]);
    pts.forEach(([x, z], i) => i ? sh.lineTo(x, -z) : sh.moveTo(x, -z));
    add(new THREE.ExtrudeGeometry(sh, {depth: .3, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2}).rotateX(-Math.PI / 2).translate(PNX, .62, PNZ), blackM);
    add(new THREE.ExtrudeGeometry(sh, {depth: .025, bevelEnabled: false}).rotateX(-Math.PI / 2).translate(-.75, 0, 0).rotateZ(-.62).translate(PNX + .75, .95, PNZ), blackM);
    cyl(PNX - .2, PNZ + 1.2, .01, .01, .95, 1.75, brassM, 4);
    for (const [x, z] of [[-.6, .25], [.6, .25], [-.1, 1.7]]) cyl(PNX + x, PNZ + z, .06, .045, 0, .62, blackM, 10);
    box(PNX - .72, PNX + .72, .68, .74, PNZ - .3, PNZ, blackM); box(PNX - .7, PNX + .7, .74, .76, PNZ - .26, PNZ - .02, whiteM);
    for (let k = 0; k < 36; k++) {if (k % 7 === 2 || k % 7 === 6) continue; const x = PNX - .68 + k * .038; box(x, x + .02, .76, .78, PNZ - .18, PNZ - .02, blackM);}
    box(PNX - .4, PNX + .4, .9, 1.2, PNZ + .05, PNZ + .08, blackM);
    box(PNX - .45, PNX + .45, .42, .5, PNZ - .95, PNZ - .6, blackM); for (const [a, b] of [[-.4, -.9], [.4, -.9], [-.4, -.65], [.4, -.65]]) cyl(PNX + a, PNZ + b, .025, .025, 0, .42, blackM, 6);
    blk(PNX - .85, PNX + .85, PNZ - .05, PNZ + 2.05); blk(PNX - .5, PNX + .5, PNZ - 1, PNZ - .55);}
  // 望远镜（铜管三脚架）对着海
  const TSX = 4.4, TSZ = hs - 1.6;
  {for (let k = 0; k < 3; k++) {const a = k / 3 * 6.283; add(new THREE.CylinderGeometry(.015, .015, 1.25, 6).rotateZ(Math.cos(a) * .3).rotateX(Math.sin(a) * .3).translate(TSX + Math.cos(a) * .18, .6, TSZ + Math.sin(a) * .18), walnutM);}
    add(new THREE.CylinderGeometry(.05, .07, .95, 14).rotateX(Math.PI / 2 - .18).translate(TSX, 1.28, TSZ + .1), brassM); cyl(TSX, TSZ, .05, .05, 1.15, 1.22, brassM, 10); blk(TSX - .35, TSX + .35, TSZ - .35, TSZ + .35);}
  // 海景茶台（功夫茶）：整块原木茶台、四张原木墩、白瓷茶具、小盆景
  const TTX = -6.4, TTZ = Math.min(20.2, hs - 3.2);
  {box(TTX - 1.25, TTX + 1.25, .58, .7, TTZ - .5, TTZ + .5, walnutM); box(TTX - 1.1, TTX - .9, 0, .58, TTZ - .4, TTZ + .4, walnutM); box(TTX + .9, TTX + 1.1, 0, .58, TTZ - .4, TTZ + .4, walnutM);
    box(TTX - .45, TTX + .45, .7, .73, TTZ - .3, TTZ + .3, darkStoneM);
    cyl(TTX - .1, TTZ, .07, .08, .73, .86, whiteM, 14); sph(TTX - .1, .88, TTZ, .03, whiteM);
    for (let k = 0; k < 4; k++) cyl(TTX + .15 + (k % 2) * .12, TTZ - .12 + Math.floor(k / 2) * .22, .03, .025, .73, .78, whiteM, 10);
    cyl(TTX + .85, TTZ + .15, .12, .1, .7, .8, darkStoneM, 12); sph(TTX + .85, .95, TTZ + .15, .16, greenM, 1.3, .6, 1); cyl(TTX + .85, TTZ + .15, .015, .02, .8, .9, woodM, 5);
    for (const [x, z] of [[-.6, -.95], [.6, -.95], [-.6, .95], [.6, .95]]) cyl(TTX + x, TTZ + z, .22, .24, 0, .45, woodM, 14);
    blk(TTX - 1.35, TTX + 1.35, TTZ - .6, TTZ + .6);}
  // ===== 第二轮精修 · 闽南功夫茶席：茶盘（带排水条）、随手泡和电陶炉、盖碗、公道杯、六只小品茗杯、金蟾茶宠、茶叶罐、香炉；西侧博古架；头顶藤编吊灯 =====
  {const ty = .73, tea = M({color: '#8a3b22', roughness: .55}), gold = M({color: '#d9a640', metalness: .5, roughness: .35, emissive: '#3a2a08', emissiveIntensity: .3});
    box(TTX - .5, TTX + .25, ty, ty + .05, TTZ - .28, TTZ + .28, darkM); for (let k = 0; k < 6; k++) box(TTX - .46 + k * .12, TTX - .4 + k * .12, ty + .05, ty + .06, TTZ - .25, TTZ + .25, walnutM);
    cyl(TTX - .18, TTZ, .055, .045, ty + .06, ty + .12, whiteM, 14); cyl(TTX - .18, TTZ, .06, .06, ty + .12, ty + .13, whiteM, 14); sph(TTX - .18, ty + .15, TTZ, .022, whiteM);
    cyl(TTX - .02, TTZ + .14, .045, .035, ty + .06, ty + .16, clearM, 12);
    for (let k = 0; k < 6; k++) cyl(TTX - .42 + (k % 3) * .09, TTZ - .14 + Math.floor(k / 3) * .09, .022, .016, ty + .06, ty + .1, whiteM, 10);
    sph(TTX + .15, ty + .1, TTZ - .15, .045, gold, 1.2, .7, 1); sph(TTX + .19, ty + .14, TTZ - .15, .025, gold);
    cyl(TTX + .55, TTZ - .2, .1, .1, ty, ty + .08, darkM, 16); disc(TTX + .55, TTZ - .2, .07, ty + .081, M({color: '#ff6a3a', emissive: '#ff4a1a', emissiveIntensity: .8}, false), 16);
    sph(TTX + .55, ty + .16, TTZ - .2, .09, steelM, 1, .9, 1); add(new THREE.CylinderGeometry(.012, .016, .12, 6).rotateZ(-.9).translate(TTX + .63, ty + .2, TTZ - .2), steelM);
    for (const [dx, c] of [[.45, redM], [.6, camelM]]) {cyl(TTX + dx, TTZ + .25, .05, .05, ty, ty + .14, c, 14); cyl(TTX + dx, TTZ + .25, .052, .052, ty + .14, ty + .16, brassM, 14);}
    cyl(TTX - .85, TTZ + .25, .07, .06, ty, ty + .08, gold, 12); cyl(TTX - .85, TTZ + .25, .004, .004, ty + .08, ty + .3, linenM, 4);
    const bx_ = TTX - 2.05, z0 = TTZ - 1.1, z1 = TTZ + 1.1, H = 2.2;
    box(bx_ - .18, bx_ + .18, 0, H, z0, z0 + .05, walnutM); box(bx_ - .18, bx_ + .18, 0, H, z1 - .05, z1, walnutM); box(bx_ - .18, bx_ - .14, 0, H, z0, z1, walnutM);
    for (const y of [0, .55, 1.1, 1.62, 2.16]) box(bx_ - .18, bx_ + .18, y, y + .04, z0, z1, walnutM);
    for (const [y0, y1, zc] of [[.04, .55, TTZ - .3], [.59, 1.1, TTZ + .45], [1.14, 1.62, TTZ - .5], [1.66, 2.16, TTZ + .2]]) box(bx_ - .18, bx_ + .18, y0, y1, zc - .02, zc + .02, walnutM);
    const shelfItems = [[.04, TTZ - .7, 'vase'], [.04, TTZ + .4, 'pot'], [.59, TTZ - .3, 'pot'], [.59, TTZ + .75, 'bowl'], [1.14, TTZ - .8, 'bon'], [1.14, TTZ + .3, 'vase'], [1.66, TTZ - .2, 'pot'], [1.66, TTZ + .65, 'vase']];
    for (const [y, z, k] of shelfItems) {if (k === 'vase') {cyl(bx_, z, .08, .06, y, y + .3, k === 'vase' && z > TTZ ? navyM : whiteM, 14); sph(bx_, y + .32, z, .05, whiteM);}
      else if (k === 'pot') {sph(bx_, y + .08, z, .08, tea, 1.2, .8, 1); cyl(bx_, z, .02, .02, y + .14, y + .17, tea, 8); add(new THREE.CylinderGeometry(.012, .016, .08, 6).rotateZ(-.9).translate(bx_ + .09, y + .1, z), tea);}
      else if (k === 'bowl') cyl(bx_, z, .12, .07, y, y + .07, whiteM, 16);
      else {cyl(bx_, z, .1, .08, y, y + .07, darkStoneM, 12); sph(bx_, y + .2, z, .14, greenM, 1.4, .6, 1); cyl(bx_, z, .015, .02, y + .07, y + .18, woodM, 5);}}
    blk(bx_ - .3, bx_ + .3, z0, z1);
    cyl(TTX, TTZ, .006, .006, HH - .9, HH, linenM, 3); sph(TTX, HH - 1.15, TTZ, .32, camelM, 1, .75, 1); disc(TTX, TTZ, .22, HH - 1.38, globeM, 16);}

  // ---------------- 餐厅：大理石长桌 + 10 椅 + 长条水晶灯；海景转角一张带转盘的十人圆桌 + 三层水晶吊灯；餐边柜上黑胶唱机和音箱 ----------------
  const DX = -Math.min(13, ht - 6.2), DZ = Math.min(8.5, hs - 12);
  const chair = (x, z, rot, m = linenM) => {for (const q of [new THREE.BoxGeometry(.5, .1, .5).translate(0, .46, 0), new THREE.BoxGeometry(.5, .7, .08).translate(0, .84, -.23)]) add(q.rotateY(rot).translate(x, 0, z), m);
    for (const [a, b] of [[-.21, -.21], [.21, -.21], [-.21, .21], [.21, .21]]) add(new THREE.BoxGeometry(.035, .44, .035).translate(a, .22, b).rotateY(rot).translate(x, 0, z), brassM);};
  {box(DX - 1.1, DX + 1.1, .72, .78, DZ - 2.8, DZ + 2.8, marbleM); box(DX - .25, DX + .25, 0, .72, DZ - 2.2, DZ - 1.4, brassM); box(DX - .25, DX + .25, 0, .72, DZ + 1.4, DZ + 2.2, brassM);
    blk(DX - 1.2, DX + 1.2, DZ - 2.9, DZ + 2.9);
    for (const z of [-2.1, -.7, .7, 2.1]) {chair(DX - 1.5, DZ + z, Math.PI / 2); chair(DX + 1.5, DZ + z, -Math.PI / 2);
      for (const sd of [-1, 1]) {cyl(DX + sd * .7, DZ + z, .16, .16, .78, .79, whiteM, 20); cyl(DX + sd * .7, DZ + z + .24, .035, .03, .79, .93, clearM, 8);}}
    chair(DX, DZ - 3.3, 0); chair(DX, DZ + 3.3, Math.PI);
    box(DX - .28, DX + .28, .78, .785, DZ - 2.75, DZ + 2.75, M({color: '#2f4a5e', roughness: .9}));   // 第二轮：深蓝桌旗
    for (const z of [-.5, .5]) {cyl(DX, DZ + z, .04, .04, .785, .98, whiteM, 10); sph(DX, 1.0, DZ + z, .014, globeM);}
    orchid(DX, .78, DZ, 1.1); for (const z of [-1.4, 1.4]) {cyl(DX, DZ + z, .05, .07, .78, 1.05, brassM, 10); cyl(DX, DZ + z, .012, .012, 1.05, 1.15, linenM, 6);}
    box(DX - .06, DX + .06, HH - 1.35, HH - 1.3, DZ - 2.2, DZ + 2.2, brassM);
    for (const z of [-1.8, 1.8]) cyl(DX, DZ + z, .006, .006, HH - 1.3, HH, steelM, 4);
    for (let k = 0; k < 44; k++) {const z = DZ - 2.1 + (k >> 1) * .2, sx = (k % 2 ? .2 : -.2) + (k % 4 < 2 ? 0 : .08), yy = HH - 1.5 - (k % 3) * .16; sph(DX + sx, yy, z, .07, crystM, 1, 1.7, 1); cyl(DX + sx, z, .004, .004, yy, HH - 1.33, steelM, 3);}
    box(DX - 2.6, DX + 2.6, 0, .85, 1.1, 1.65, walnutM); box(DX - 2.62, DX + 2.62, .85, .9, 1.08, 1.67, marbleM); blk(DX - 2.7, DX + 2.7, 1, 1.75);
    cyl(DX + 1.6, 1.38, .3, .3, .9, .95, brassM); for (let k = 0; k < 3; k++) sph(DX + 1.45 + k * .15, 1.0, 1.38, .07, [orangeM, greenM, redM][k], 1, 1, 1, 0);
    for (const sd of [-1, 1]) {box(DX + sd * 2.2 - .14, DX + sd * 2.2 + .14, .9, 1.35, 1.24, 1.52, darkM); add(new THREE.CylinderGeometry(.08, .08, .01, 16).rotateX(Math.PI / 2).translate(DX + sd * 2.2, 1.18, 1.525), steelM);}}
  const recX = DX - 1.0, recZ = 1.38, rec = new THREE.Group();                     // 黑胶唱机：底座 + 转盘（转盘单独一组，播放时转）
  {box(recX - .3, recX + .3, .9, 1.0, recZ - .22, recZ + .22, walnutM);
    rec.add(new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .015, 32), blackM), new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .017, 16), redM)); rec.position.set(recX - .05, 1.01, recZ); G.add(rec);
    add(new THREE.BoxGeometry(.2, .015, .015).rotateY(.6).translate(recX + .14, 1.04, recZ - .06), steelM);}
  const RTX = -Math.min(10.6, ht - 8.4), RTZ = Math.min(17.2, hs - 6.4), susan = new THREE.Group();
  {cyl(RTX, RTZ, 1.6, 1.6, .72, .78, marbleM, 64); cyl(RTX, RTZ, .3, .55, 0, .72, brassM, 24); blk(RTX - 1.7, RTX + 1.7, RTZ - 1.7, RTZ + 1.7);
    for (let k = 0; k < 10; k++) {const a = k / 10 * 6.283, x = RTX + Math.cos(a) * 2.15, z = RTZ + Math.sin(a) * 2.15; chair(x, z, -a - Math.PI / 2, velvetM); cyl(RTX + Math.cos(a) * 1.3, RTZ + Math.sin(a) * 1.3, .15, .15, .78, .79, whiteM, 20);}
    susan.add(new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, .03, 48), clearM), new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .04, 24), brassM));
    for (let k = 0; k < 5; k++) {const a = k / 5 * 6.283, d = new THREE.Mesh(new THREE.CylinderGeometry(.14, .1, .06, 18), whiteM); d.position.set(Math.cos(a) * .45, .04, Math.sin(a) * .45); susan.add(d);
      const fd = new THREE.Mesh(new THREE.IcosahedronGeometry(.08, 0), [pinkM, greenM, camelM, redM, orangeM][k]); fd.scale.set(1, .5, 1); fd.position.set(Math.cos(a) * .45, .09, Math.sin(a) * .45); susan.add(fd);}
    const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(.18, 1), pinkM); fl.position.y = .2; susan.add(fl);
    susan.position.set(RTX, .8, RTZ); G.add(susan);
    for (const [rr, y, nn] of [[1.15, HH - 1.1, 30], [.8, HH - 1.55, 22], [.45, HH - 1.95, 14]]) {add(new THREE.TorusGeometry(rr, .03, 6, 60).rotateX(Math.PI / 2).translate(RTX, y, RTZ), brassM);
      for (let k = 0; k < nn; k++) {const a = k / nn * 6.283; for (let j = 0; j < 3; j++) sph(RTX + Math.cos(a) * rr, y - .1 - j * .1, RTZ + Math.sin(a) * rr, .045 - j * .008, crystM, 1, 1.6, 1, 0);}}
    for (let k = 0; k < 3; k++) {const a = k / 3 * 6.283; cyl(RTX + Math.cos(a) * 1.15, RTZ + Math.sin(a) * 1.15, .005, .005, HH - 1.1, HH, steelM, 3);}
    sph(RTX, HH - 2.15, RTZ, .12, crystM, 1, 1.5, 1);
    add(new THREE.RingGeometry(2.6, 2.7, 80).rotateX(Math.PI / 2).translate(RTX, HH - .03, RTZ), brassM);}

  // ---------------- 核心筒西面：通高玻璃酒柜（一格格酒瓶、暖光背板） ----------------
  const WX0 = -CX - .62, WZ0 = -5.2, WZ1 = 3.2;
  {box(WX0, -CX, 0, 3.3, WZ0, WZ1, walnutM); box(WX0 + .04, -CX - .02, .25, 3.1, WZ0 + .12, WZ1 - .12, coveM);
    const cols = 12, rows = 9; for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) {const z = WZ0 + .4 + a * (WZ1 - WZ0 - .8) / (cols - 1), y = .38 + b * .3, bm = (a + b) % 3 ? bottleM : bottleGM;
      add(new THREE.CylinderGeometry(.038, .038, .22, 10).rotateZ(Math.PI / 2).translate(WX0 + .2, y, z), bm); add(new THREE.CylinderGeometry(.014, .02, .08, 8).rotateZ(Math.PI / 2).translate(WX0 + .05, y, z), bm);
      if (b % 3 === 0 && a === 0) box(WX0 + .02, -CX - .05, y - .06, y - .045, WZ0 + .1, WZ1 - .1, brassM);}
    add(new THREE.PlaneGeometry(WZ1 - WZ0 - .1, 3.0).rotateY(-Math.PI / 2).translate(WX0 - .005, 1.65, (WZ0 + WZ1) / 2), clearM);
    for (let k = 0; k <= 4; k++) {const z = WZ0 + .05 + k * (WZ1 - WZ0 - .1) / 4; box(WX0 - .03, WX0, .15, 3.15, z - .02, z + .02, brassM);}
    blk(WX0 - .15, -CX, WZ0, WZ1);}
  // ---------------- 核心筒东面：嵌墙海水鱼缸（珊瑚、沙、热带鱼游来游去，能喂） ----------------
  const AQ = {x0: CX, x1: CX + .75, z0: -5.2, z1: 3.2, y0: .7, y1: 2.75};
  {box(AQ.x0, AQ.x1, 0, AQ.y0, AQ.z0, AQ.z1, walnutM); box(AQ.x0, AQ.x1, AQ.y1, AQ.y1 + .3, AQ.z0, AQ.z1, walnutM); box(AQ.x0, AQ.x1 - .02, AQ.y0, AQ.y0 + .12, AQ.z0, AQ.z1, sandM);
    box(AQ.x0, AQ.x0 + .02, AQ.y0, AQ.y1, AQ.z0, AQ.z1, M({color: '#1a4a6a', emissive: '#0e3550', emissiveIntensity: .6}, false));
    const coral = ['#e07a5f', '#f2cc8f', '#81b29a'].map(c => M({color: c, roughness: .8}, false));
    for (let k = 0; k < 9; k++) {const z = AQ.z0 + .5 + k * .9, h = .3 + rn() * .6; add(new THREE.ConeGeometry(.08 + rn() * .08, h, 6).translate(AQ.x0 + .2 + rn() * .3, AQ.y0 + .12 + h / 2, z), k % 3 ? greenM : pinkM); sph(AQ.x0 + .3, AQ.y0 + .18, z + .35, .12, coral[k % 3], 1.3, .7, 1, 0);}
    const tw = new THREE.Mesh(new THREE.BoxGeometry(AQ.x1 - AQ.x0 - .04, AQ.y1 - AQ.y0, AQ.z1 - AQ.z0 - .04).translate((AQ.x0 + AQ.x1) / 2, (AQ.y0 + AQ.y1) / 2, (AQ.z0 + AQ.z1) / 2), tankWaterM); tw.renderOrder = 1; G.add(tw);
    box(AQ.x1 - .01, AQ.x1 + .02, AQ.y1 - .04, AQ.y1, AQ.z0, AQ.z1, poolLedM);
    blk(AQ.x0, AQ.x1 + .15, AQ.z0, AQ.z1);}
  const NFISH = 18, fishB = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 10, 8).scale(1, .75, 1.9), M({color: '#ffffff', roughness: .4, emissive: '#222222', emissiveIntensity: .3}, false), NFISH);
  const fishT = new THREE.InstancedMesh(new THREE.ConeGeometry(.055, .1, 4).rotateX(Math.PI / 2), M({color: '#ffffff', roughness: .5}, false), NFISH);
  {const cols = ['#ff7f2a', '#2f6fe0', '#ffd23f', '#ff4d6d', '#2fd0c8', '#f2f2f2']; for (let i = 0; i < NFISH; i++) {const c = new THREE.Color(cols[i % cols.length]); fishB.setColorAt(i, c); fishT.setColorAt(i, c);} fishB.frustumCulled = fishT.frustumCulled = false; G.add(fishB, fishT);}
  const flakes = new THREE.InstancedMesh(new THREE.BoxGeometry(.015, .004, .015), M({color: '#c96f2a'}, false), 40); flakes.frustumCulled = false; flakes.visible = false; G.add(flakes);
  // ---------------- 核心筒背面：胡桃木影音墙 + 大屏 + 电视柜 ----------------
  {box(-CX + .2, CX - .2, 0, HH, CZ0 - .12, CZ0, veneerM); box(-3.05, 3.05, .75, 4.15, CZ0 - .16, CZ0 - .12, darkM); box(-2.95, 2.95, .2, .55, CZ0 - .6, CZ0 - .12, walnutM); blk(-3.1, 3.1, CZ0 - .7, CZ0);
    if(!renewed)    for (const sd of [-1, 1]) box(sd * 3.6 - .2, sd * 3.6 + .2, 0, 1.25, CZ0 - .45, CZ0 - .12, darkM);}
  const standby=renewed?cinema(G,0,CZ0-.179,Math.PI,11.56,HH-.035,8.55,[[0,0,6.63,5,1.06]],2.45,5.8,3.26,true):null;
  G.add(new THREE.Mesh(new THREE.PlaneGeometry(5.8, 3.26).rotateY(Math.PI).translate(0, 2.45, CZ0 - .165), screenM));

  // ---------------- 厨房：中岛（三盏铜边玻璃球吊灯）、吧凳、后面一排高柜、双开门冰箱（能开）、咖啡机 ----------------
  const KX = -Math.min(12.5, ht - 6.6), FRX = -CX - 1.15, FRZ = -hs + .15, CMX = -CX - 2.6, CMZ = -hs + .45;
  {box(KX - 2.6, KX + 2.6, 0, .88, -9.8, -8.2, walnutM); box(KX - 2.7, KX + 2.7, .88, .94, -9.9, -8.1, marbleM); blk(KX - 2.8, KX + 2.8, -10, -8);
    for (const x of [-1.5, 0, 1.5]) {cyl(KX + x, -7.5, .2, .2, .66, .72, camelM, 16); cyl(KX + x, -7.5, .03, .03, 0, .66, brassM, 6); cyl(KX + x, -7.5, .16, .16, .2, .22, brassM, 16);}
    box(KX - .5, KX + .5, .94, .96, -9.4, -8.6, blackM); for (const [a, b] of [[-.25, -.2], [.25, -.2], [-.25, .2], [.25, .2]]) add(new THREE.TorusGeometry(.09, .006, 4, 16).rotateX(Math.PI / 2).translate(KX + a, .965, -9 + b), steelM);
    for (const x of [-1.6, 0, 1.6]) {cyl(KX + x, -9, .006, .006, HH - 1.6, HH, steelM, 3); sph(KX + x, HH - 1.75, -9, .2, globeM); add(new THREE.TorusGeometry(.2, .015, 6, 24).rotateX(Math.PI / 2).translate(KX + x, HH - 1.75, -9), brassM);}
    cyl(KX + 1.9, -8.9, .22, .16, .94, 1.05, whiteM, 20); for (let k = 0; k < 5; k++) sph(KX + 1.85 + (k % 3) * .07, 1.07, -8.95 + (k % 2) * .08, .055, [orangeM, greenM, redM][k % 3], 1, 1, 1, 0);
    const bz0 = -hs + .15, x0 = -Math.min(ht - R, CX + 4.5), x1 = FRX - .6;
    box(x0, x1, 0, .9, bz0, bz0 + .65, whiteM); box(x0, x1, .9, .95, bz0, bz0 + .68, marbleM); box(x0, x1, 1.55, 3.2, bz0, bz0 + .4, walnutM); box(x0, x1, 1.5, 1.55, bz0, bz0 + .4, coveM);
    box(x0 + .3, x0 + 1.1, .95, 1.05, bz0 + .1, bz0 + .5, darkM);
    blk(x0 - .1, FRX + .65, bz0 - .1, bz0 + .85);}
  box(FRX - .55, FRX + .55, 0, 2.3, FRZ, FRZ + .1, steelM); box(FRX - .55, FRX - .5, 0, 2.3, FRZ, FRZ + .72, steelM); box(FRX + .5, FRX + .55, 0, 2.3, FRZ, FRZ + .72, steelM); box(FRX - .55, FRX + .55, 2.25, 2.3, FRZ, FRZ + .72, steelM); box(FRX - .55, FRX + .55, 0, .08, FRZ, FRZ + .72, steelM);
  box(FRX - .5, FRX + .5, .1, 2.2, FRZ + .1, FRZ + .12, fridgeInM); for (const y of [.6, 1.1, 1.6]) box(FRX - .5, FRX + .5, y, y + .02, FRZ + .1, FRZ + .65, clearM);
  for (let k = 0; k < 6; k++) cyl(FRX - .35 + (k % 3) * .3, FRZ + .45, .035, .035, .62 + Math.floor(k / 3) * .5, .85 + Math.floor(k / 3) * .5, [greenM, orangeM, whiteM][k % 3], 10);
  const fdoor = new THREE.Group(), fdoor2 = new THREE.Group();
  for (const [gp, sd] of [[fdoor, -1], [fdoor2, 1]]) {const d = new THREE.Mesh(new THREE.BoxGeometry(.54, 2.26, .05).translate(-sd * .27, 1.15, .025), steelM), h = new THREE.Mesh(new THREE.BoxGeometry(.03, .7, .04).translate(-sd * .5, 1.2, .07), brassM); gp.add(d, h); gp.position.set(FRX + sd * .55, 0, FRZ + .72); G.add(gp);}
  box(CMX - .2, CMX + .2, .95, 1.35, CMZ - .2, CMZ + .15, blackM); box(CMX - .18, CMX + .18, 1.35, 1.38, CMZ - .18, CMZ + .13, steelM); cyl(CMX, CMZ + .1, .04, .035, 1.0, 1.08, whiteM, 12);
  wall(-CX - .1, -CX + .1, -hs + .2, -12.6); wall(-CX - .1, -CX + .1, -10.6, CZ0);
  picture(-CX - .12, -17.5, -Math.PI / 2, 2.2, 1.5, 2.0, 2);                    // 厨房那面挂水墨

  // ---------------- 书房 / 影音室：整面深蓝书柜、胡桃木书桌、地球仪、阅读椅；中间一张对着大屏的影音沙发 ----------------
  {const z0 = -hs + .15; box(-5.5, 5.5, 0, 3.6, z0, z0 + .42, navyM);
    for (let y = 0; y <= 3.6; y += .72) {box(-5.5, 5.5, y, y + .05, z0, z0 + .44, woodM); box(-5.45, 5.45, y + .05, y + .07, z0 + .38, z0 + .4, coveM);}
    for (let x = -5.5; x <= 5.51; x += 1.1) box(x - .03, x + .03, 0, 3.6, z0, z0 + .44, woodM);
    const bk = [camelM, navyM, whiteM, darkM, velvetM];
    for (let k = 10; k < 50; k++) {const col = k % 10, row = Math.floor(k / 10), x = -5.4 + col * 1.1 + rn() * .2, y = row * .72 + .05; const nb = 3 + Math.floor(rn() * 8);
      for (let b = 0; b < nb; b++) box(x + b * .07, x + b * .07 + .055, y, y + .26 + rn() * .14, z0 + .08, z0 + .32, bk[(k + b) % 5]);
      if (k % 4 === 0) cyl(x + .8, z0 + .22, .07, .09, y, y + .3, whiteM, 12);}
    box(-5.5, 5.5, 0, .7, z0, z0 + .5, walnutM); blk(-5.6, 5.6, z0 - .1, z0 + .6);
    const dz = -hs + 3.6; box(-1.4, 1.4, .72, .78, dz - .5, dz + .5, walnutM); box(-1.35, -1.2, 0, .72, dz - .45, dz + .45, brassM); box(1.2, 1.35, 0, .72, dz - .45, dz + .45, brassM); blk(-1.5, 1.5, dz - .6, dz + .6);
    const lea = M({color: '#3b2a20', roughness: .6}); box(-.3, .3, .1, .48, dz - 1.25, dz - .75, lea); box(-.3, .3, .48, 1.15, dz - 1.28, dz - 1.18, lea);
    box(-.32, .32, .78, 1.0, dz + .2, dz + .23, darkM); box(-.3, .3, .8, .98, dz + .195, dz + .2, panelM); books(.8, .78, dz, 4); lamp(-1.0, .78, dz + .1);
    cyl(-4.3, -hs + 4.2, .04, .2, 0, .8, walnutM, 10); sph(-4.3, 1.08, -hs + 4.2, .26, M({color: '#3f7fb0', roughness: .5, emissive: '#10283a', emissiveIntensity: .3}, false)); add(new THREE.TorusGeometry(.3, .012, 6, 30).rotateY(.4).translate(-4.3, 1.08, -hs + 4.2), brassM); blk(-4.6, -4, -hs + 3.9, -hs + 4.5);
    {const x = 4.3, z = -hs + 4.2; box(x - .45, x + .45, .1, .45, z - .4, z + .4, camelM); box(x - .45, x + .45, .45, 1.05, z - .46, z - .32, camelM); blk(x - .55, x + .55, z - .5, z + .5); lamp(x + .75, 0, z - .3);}
    const sz = -13.1; if(!renewed){ box(-2.6, 2.6, .12, .46, sz, sz + .95, velvetM); box(-2.6, 2.6, .46, .95, sz - .15, sz + .02, velvetM); box(-2.75, -2.6, .12, .7, sz - .15, sz + .95, velvetM); box(2.6, 2.75, .12, .7, sz - .15, sz + .95, velvetM); box(-2.7, 2.7, 0, .12, sz - .1, sz + .9, darkM);
    for (const x of [-1.6, 0, 1.6]) box(x - .3, x + .3, .46, .82, sz + .03, sz + .16, linenM);
    }
    blk(-2.85, 2.85, sz - .25, sz + 1.0);
    box(-.8, .8, .38, .42, -10.9, -10.1, walnutM); for (const [a, b] of [[-.75, -10.85], [.75, -10.85], [-.75, -10.15], [.75, -10.15]]) cyl(a, b, .02, .02, 0, .38, brassM, 6); blk(-.9, .9, -11, -10);
    add(new THREE.PlaneGeometry(6.2, 4.2).rotateX(-Math.PI / 2).translate(0, .03, -11.2), rugBedM);
    picture(-CX + .12, -17.5, Math.PI / 2, 2.4, 1.6, 2.1, 0); picture(CX - .12, -17.5, -Math.PI / 2, 2.4, 1.6, 2.1, 1);}
  // 精修：书房两侧白墙加护墙板（一道腰线 + 上下两排线框）、壁灯；书桌加文件、笔筒、咖啡杯、相框；桌下一块地毯；阅读角边几、落地灯、绿植
  {// 墙面在 ±(CX − 0.1)（隔墙 0.2 米厚）；西墙中间有门洞（-12.6 ~ -10.6），东墙到 BZ 为止
    for (const [c, d, z0, z1, n] of [[-CX + .11, 1, -hs + 1.0, -12.75, 3], [-CX + .11, 1, -10.45, CZ0 - .25, 2], [CX - .11, -1, -hs + 1.0, BZ - .2, 4]]) {
      frames('x', c, d, z0, z1, .12, .95, n); frames('x', c, d, z0, z1, 1.1, HH - .35, n);
      const o = c + d * .03; box(Math.min(o, o + d * .05), Math.max(o, o + d * .05), .95, 1.02, z0, z1, whiteM);
      if (z1 - z0 > 4) for (const z of [z0 + 1.2, z1 - 1.2]) sconce('x', c, d, z, 2.25);}
    const dz = -hs + 3.6;
    add(new THREE.PlaneGeometry(4.2, 3.2).rotateX(-Math.PI / 2).translate(0, .031, dz - .3), rugLivM);
    for (let k = 0; k < 3; k++) box(.15 + k * .02, .45 + k * .02, .78 + k * .012, .79 + k * .012, dz - .3 + k * .01, dz + .05 + k * .01, k % 2 ? linenM : whiteM);
    cyl(-.55, dz - .2, .045, .045, .78, .9, brassM, 12); for (let k = 0; k < 4; k++) cyl(-.55 + Math.cos(k * 1.6) * .02, dz - .2 + Math.sin(k * 1.6) * .02, .006, .006, .9, 1.02, [darkM, navyM, redM, darkM][k], 5);
    cyl(.55, dz + .3, .04, .035, .78, .87, whiteM, 14); sph(.55, .86, dz + .3, .032, M({color: '#5a3a24', roughness: .3}), 1, .25, 1, 1);
    box(-.2, .1, .78, .95, dz + .38, dz + .42, whiteM);
    {const x = 4.3, z = -hs + 4.2; cyl(x - .75, z + .5, .26, .26, .52, .55, walnutM, 18); cyl(x - .75, z + .5, .03, .04, 0, .52, brassM, 8); books(x - .78, .55, z + .5, 2, .6);
      cyl(x + 1.1, z + .9, .02, .02, 0, 1.6, brassM, 6); cyl(x + 1.1, z + .9, .18, .18, 0, .025, brassM, 16); cyl(x + 1.1, z + .9, .22, .3, 1.6, 1.9, linenM, 18); disc(x + 1.1, z + .9, .21, 1.6, globeM, 16);
      plant(-4.6, -hs + 1.4, .8);}}

  // ---------------- 主卧：软包床头、床品、两盏床头吊灯、床尾凳、贵妃椅、衣柜 ----------------
  wall(CX - .1, CX + .1, -hs + .2, BZ); wall(CX, 7, BZ - .1, BZ + .1); wall(8.8, ht - .3, BZ - .1, BZ + .1);
  wall(CX, 7, BZ2 - .1, BZ2 + .1); wall(8.6, edgeX(BZ2) - .1, BZ2 - .1, BZ2 + .1);
  const BDZ = (BZ + BZ2) / 2, BDX = CX + .15;
  if(renewed)bedroom(G,BDX,0,BDZ,Math.PI/2,{w:2.09,l:2.47,h:.6,head:'#8a654e',turn:'#365166',wall:Math.min(HH-.15,3.86)});
  else{
  if(crafted){
    for(const x of [1.945,1.969,2.238,2.261])box(BDX+x,BDX+x+.009,.69,.694,BDZ-1.02,BDZ+1.02,camelM);
    for(let k=-5;k<=5;k++)box(BDX+.22,BDX+.231,.66,1.775,BDZ+k*.285-.005,BDZ+k*.285+.005,brassM);
    box(BDX+2.5,BDX+2.511,.225,.243,BDZ-1.03,BDZ+1.03,brassM);
  }
  {box(BDX, BDX + .22, 0, 1.8, BDZ - 1.6, BDZ + 1.6, tuftM); box(BDX - .02, BDX + .24, 1.8, 1.86, BDZ - 1.62, BDZ + 1.62, brassM);
    box(BDX + .22, BDX + 2.5, 0, .32, BDZ - 1.05, BDZ + 1.05, walnutM); box(BDX + .25, BDX + 2.45, .32, .6, BDZ - 1, BDZ + 1, linenM);
    box(BDX + 1.1, BDX + 2.52, .6, .66, BDZ - 1.06, BDZ + 1.06, duvetM); box(BDX + 1.9, BDX + 2.3, .66, .69, BDZ - 1.07, BDZ + 1.07, velvetM);
    for (const s of [-.5, .5]) {box(BDX + .3, BDX + .78, .6, .82, BDZ + s - .4, BDZ + s + .4, whiteM); box(BDX + .7, BDX + .85, .6, .76, BDZ + s - .3, BDZ + s + .3, camelM);}
  }}
  {
    for (const s of [-1, 1]) {const z = BDZ + s * 1.65; box(BDX + .25, BDX + .75, 0, .55, z - .28, z + .28, walnutM); box(BDX + .25, BDX + .75, .55, .58, z - .28, z + .28, marbleM);
      cyl(BDX + .5, z, .006, .006, 1.7, HH, steelM, 3); sph(BDX + .5, 1.6, z, .15, globeM); add(new THREE.TorusGeometry(.15, .012, 6, 20).rotateX(Math.PI / 2).translate(BDX + .5, 1.6, z), brassM);
      if (s > 0) books(BDX + .5, .58, z, 2); else orchid(BDX + .5, .58, z, .7);}
    box(BDX + 2.7, BDX + 3.2, 0, .45, BDZ - .8, BDZ + .8, velvetM); for (const sd of [-1, 1]) cyl(BDX + 2.95, BDZ + sd * .7, .02, .02, 0, .1, brassM, 6);
    blk(BDX, BDX + 3.3, BDZ - 1.95, BDZ + 1.95);
    add(new THREE.PlaneGeometry(4.2, 3.4).rotateX(-Math.PI / 2).translate(BDX + 2.0, .03, BDZ), rugBedM);
    const wx0 = 9.6, wx1 = ht - 1.2; box(wx0, wx1, 0, 3.2, BZ - .75, BZ - .1, walnutM); for (let x = wx0; x < wx1 - .5; x += .9) box(x + .43, x + .47, 1, 1.4, BZ - .79, BZ - .75, brassM); blk(wx0, wx1, BZ - .85, BZ);
    const lx = ht - 2.4, lz = BZ2 + 1.6; if(!residence){add(new THREE.BoxGeometry(1.7, .4, .7).rotateY(.5).translate(lx, .3, lz), velvetM); add(new THREE.BoxGeometry(.5, .5, .7).rotateZ(.5).rotateY(.5).translate(lx - .7, .6, lz - .38), velvetM);} blk(lx - 1, lx + 1, lz - .7, lz + .7);
    plant(ht - 1.6, BZ - 1.6, .8);}
  // ---------------- 主卫：窗边独立浴缸（能泡澡）+ 小水晶灯、双台盆 + 镜子、玻璃淋浴房 ----------------
  const TBX = ht - 4.4, TBZ = Math.max(-hs + 3.6, BZ2 - 3.0);
  {add(new THREE.LatheGeometry([[0, 0], [.42, .02], [.46, .2], [.48, .58], [.5, .6], [.44, .6], [.4, .25], [0, .22]].map(([x, y]) => new THREE.Vector2(x, y)), 32).scale(1, 1, 1.9).translate(TBX, 0, TBZ), whiteM);
    add(new THREE.CircleGeometry(.42, 32).scale(1, 1.85, 1).rotateX(-Math.PI / 2).translate(TBX, .5, TBZ), M({color: '#bfeaf2', emissive: '#4fb6d0', emissiveIntensity: .35, roughness: .05}, false));   // 一缸热水
    blk(TBX - .55, TBX + .55, TBZ - 1, TBZ + 1); cyl(TBX - .55, TBZ - .95, .02, .02, 0, 1.0, brassM, 8); add(new THREE.TorusGeometry(.1, .02, 6, 12, Math.PI).translate(TBX - .45, 1.0, TBZ - .95), brassM);
    for (let k = 0; k < 3; k++) cyl(TBX + .45, TBZ + 1.25, .06, .06, .1 + k * .14, .22 + k * .14, whiteM, 12);
    for (let k = 0; k < 14; k++) {const a = k / 14 * 6.283; sph(TBX + Math.cos(a) * .4, HH - 1.4 - (k % 2) * .12, TBZ + Math.sin(a) * .4, .04, crystM, 1, 1.6, 1, 0);} cyl(TBX, TBZ, .006, .006, HH - 1.3, HH, steelM, 3); add(new THREE.TorusGeometry(.4, .02, 6, 30).rotateX(Math.PI / 2).translate(TBX, HH - 1.3, TBZ), brassM);
    const vz = BZ2 - .1; box(9.2, 13.2, 0, .85, vz - .6, vz, walnutM); box(9.15, 13.25, .85, .9, vz - .62, vz, marbleM);
    for (const x of [10.2, 12.2]) {if(!residence)cyl(x, vz - .32, .22, .16, .9, 1.04, whiteM, 24); box(x - .02, x + .02, .9, 1.2, vz - .06, vz - .02, brassM);
      box(x - .55, x + .55, 1.25, 2.45, vz - .03, vz, brassM); homeMirror(ctx,G,x,1.85,vz-.04,Math.PI,1,1.1);}
    blk(9.1, 13.3, vz - .7, vz);
    const s0 = -hs + .4, sx0 = CX + .2, sx1 = CX + 2.4, sz1 = s0 + 2.0; box(sx0, sx1, 0, .06, s0, sz1, darkStoneM);
    add(new THREE.PlaneGeometry(sx1 - sx0, 2.2).translate((sx0 + sx1) / 2, 1.1, sz1), clearM); add(new THREE.PlaneGeometry(1.2, 2.2).rotateY(Math.PI / 2).translate(sx1, 1.1, s0 + .6), clearM);
    box(sx1 - .02, sx1 + .02, 0, 2.2, sz1 - .02, sz1 + .02, brassM); cyl((sx0 + sx1) / 2, s0 + .9, .2, .2, 2.3, 2.32, steelM, 20); cyl((sx0 + sx1) / 2, s0 + .9, .012, .012, 2.32, HH, steelM, 6);
    blk(sx0 - .1, sx1 + .1, s0 - .1, sz1 + .1);
    plant(ht - 2.4, BZ2 - 1.3, .7);}

  // ---------------- 泳池：沿侧面落地窗一条室内无边际泳池 + 圆形按摩池；池底马赛克、池壁变色灯带、躺椅 ----------------
  const PD = 1.3, JX = CX + 3.46, JZ = pz0 + 1.0;
  {const pw = px1 - px0, pl = pz1 - pz0, plane = (w, h, su, sv) => {const p = new THREE.PlaneGeometry(w, h); const a = p.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * su, a.getY(i) * sv); return p;};
    add(plane(pw, pl, pw / 1.2, pl / 1.2).rotateX(-Math.PI / 2).translate((px0 + px1) / 2, -PD, (pz0 + pz1) / 2), tileM);
    add(plane(pl, PD, pl / 1.2, PD / 1.2).rotateY(Math.PI / 2).translate(px0, -PD / 2, (pz0 + pz1) / 2), tileM);
    add(plane(pl, PD, pl / 1.2, PD / 1.2).rotateY(-Math.PI / 2).translate(px1, -PD / 2, (pz0 + pz1) / 2), tileM);
    add(plane(pw, PD, pw / 1.2, PD / 1.2).translate((px0 + px1) / 2, -PD / 2, pz0), tileM);
    add(plane(pw, PD, pw / 1.2, PD / 1.2).rotateY(Math.PI).translate((px0 + px1) / 2, -PD / 2, pz1), tileM);
    box(px0, px1, -PD, -.45, pz0, pz0 + .8, whiteM); box(px0, px1, -PD, -.9, pz0 + .8, pz0 + 1.6, whiteM);
    box(px0 - .35, px0, -.02, .05, pz0 - .35, pz1 + .35, marbleM); box(px0, px1, -.02, .05, pz0 - .35, pz0, marbleM); box(px0, px1, -.02, .05, pz1, pz1 + .35, marbleM);
    box(px1, px1 + .35, -.3, -.12, pz0 - .35, pz1 + .35, darkM);
    box(px0 + .02, px0 + .05, -.55, -.48, pz0 + 1.6, pz1, poolLedM); box(px1 - .05, px1 - .02, -.55, -.48, pz0 + 1.6, pz1, poolLedM); box(px0 + .05, px1 - .05, -.55, -.48, pz1 - .05, pz1 - .02, poolLedM);
    for (const x of [px0 + .5, px1 - .5]) {cyl(x, pz0 + 1.9, .03, .03, -.9, .9, steelM, 8); add(new THREE.TorusGeometry(.35, .03, 6, 16, Math.PI).rotateY(Math.PI / 2).translate(x, .9, pz0 + 1.55), steelM); cyl(x, pz0 + 1.2, .03, .03, .05, .9, steelM, 8);}
    const wg = new THREE.PlaneGeometry(pw + .35, pl); {const a = wg.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * pw / 3, a.getY(i) * pl / 3);}
    wg.rotateX(-Math.PI / 2); wg.translate((px0 + px1 + .35) / 2, -.1, (pz0 + pz1) / 2); const wm_ = new THREE.Mesh(wg, waterM); wm_.renderOrder = 1; G.add(wm_);
    const lx = px0 - 1.7;
    for (let k = 0, z = pz0 + 3.6; z < pz1 - 1 && k < 5; k++, z += 3) {
      box(lx - .95, lx + .95, .18, .3, z - .38, z + .38, woodM); box(lx - .85, lx + .95, .3, .4, z - .34, z + .34, linenM);
      add(new THREE.BoxGeometry(.85, .1, .68).rotateZ(-.75).translate(lx - 1.05, .62, z), linenM); box(lx + .5, lx + .9, .4, .46, z - .2, z + .2, camelM);
      for (const [a, b] of [[-.85, -.3], [.85, -.3], [-.85, .3], [.85, .3]]) box(lx + a - .03, lx + a + .03, 0, .18, z + b - .03, z + b + .03, woodM);
      blk(lx - 1.4, lx + 1, z - .45, z + .45);
      if (k < 4) {cyl(lx, z + 1.5, .25, .25, .45, .5, marbleM, 16); cyl(lx, z + 1.5, .04, .04, 0, .45, brassM, 6); if (k % 2 === 0) cyl(lx + .05, z + 1.45, .03, .02, .5, .62, juiceM, 8);}}
    // 按摩池：石材圆台，里面一圈坐凳
    cyl(JX, JZ, 1.45, 1.5, 0, .55, darkStoneM, 40); cyl(JX, JZ, 1.5, 1.5, .55, .6, marbleM, 40); disc(JX, JZ, 1.2, .61, M({color: '#7fd6e6', emissive: '#2fb0cc', emissiveIntensity: .5, roughness: .05}, false), 40);
    add(new THREE.TorusGeometry(1.2, .03, 6, 48).rotateX(Math.PI / 2).translate(JX, .6, JZ), poolLedM); blk(JX - 1.55, JX + 1.55, JZ - 1.55, JZ + 1.55);
    for (const [x, z] of [[px0 - .9, pz1 + 1.3], [CX + .8, CZ1 + 1.4], [-CX - .9, CZ1 + .6]]) if (inRR(x, z, 1)) plant(x, z);}
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(.04, 6, 4), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: .7}), 50); bubbles.frustumCulled = false; G.add(bubbles);
  const BUB = Array.from({length: 50}, () => ({a: rn() * 6.283, r: rn() * 1.1, y: rn() * .3}));
  const steam = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 6, 4), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: .35, depthWrite: false}), 24); steam.frustumCulled = false; steam.visible = false; G.add(steam);
  let steamAt = [0, 0, 0], steamT = 0;

  // ---------------- 窗帘：海景面、餐厅那侧、卧室那段；白纱（能开合）+ 两头香槟色绒布帘 + 铜轨 ----------------
  const curtains = [];
  {const seg = (ax, az, bx2, bz2, n) => {const L = Math.hypot(bx2 - ax, bz2 - az), ux = (bx2 - ax) / L, uz = (bz2 - az) / L, a = Math.atan2(uz, ux), w = L / n;
      box(Math.min(ax, bx2) - .02, Math.max(ax, bx2) + .02, HH - .5, HH - .44, Math.min(az, bz2) - .03, Math.max(az, bz2) + .03, brassM);
      for (let i = 0; i < n; i++) {const geo = new THREE.PlaneGeometry(w * 1.05, HH - .6, 8, 1); const p = geo.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) / w * Math.PI * 4) * .06); geo.computeVertexNormals(); geo.rotateY(-a);
        const m = new THREE.Mesh(geo, sheerM); m.position.y = (HH - .6) / 2 + .05; m.renderOrder = 3; G.add(m);
        const cS = [ax + ux * w * (i + .5), az + uz * w * (i + .5)], open = i < n / 2 ? [ax + ux * (.6 + i * .1), az + uz * (.6 + i * .1)] : [bx2 - ux * (.6 + (n - 1 - i) * .1), bz2 - uz * (.6 + (n - 1 - i) * .1)];
        curtains.push({m, cS, open, alongX: Math.abs(ux) > .5});}
      for (const [px, pz, sg] of [[ax, az, 1], [bx2, bz2, -1]]) {const geo = new THREE.PlaneGeometry(.9, HH - .55, 10, 1); const p = geo.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 18) * .07); geo.computeVertexNormals(); geo.rotateY(-a); geo.translate(px + ux * sg * .45, (HH - .55) / 2, pz + uz * sg * .45); add(geo, drapeM);}};
    const I = .62;
    seg(-(ht - R), hs - I, ht - R, hs - I, 16);
    seg(-(ht - I), hs - R, -(ht - I), -(hs - R) + 2, 18);
    seg(ht - I, BZ - .3, ht - I, -(hs - R), 5);}
  let curT = 0, curGoal = 0;

  // ---------------- 天花筒灯 ----------------
  const DLP = [];
  for (let x = -ht + 2.4; x < ht - 1; x += 3) for (let z = -hs + 2.4; z < hs - 1; z += 3) {
    if (!inRR(x, z, 2.2) || (Math.abs(x) < CX + .8 && z > CZ0 - .5 && z < CZ1 + .5) || Math.hypot(x, z - LZ) < 6.8 || Math.hypot(x - RTX, z - RTZ) < 2.9 || Math.hypot(x - SX, z - SZ) < HOLE + .5) continue;
    DLP.push([x, z]); add(new THREE.CircleGeometry(.11, 12).rotateX(Math.PI / 2).translate(x, HH - .025, z), downM); add(new THREE.RingGeometry(.11, .14, 12).rotateX(Math.PI / 2).translate(x, HH - .026, z), brassM);}

  // ---------------- 一楼再加满：橘猫、扫地机器人、煮沙茶面、烤蛋挞、蜡烛、战船模型、象棋、梳妆台、闹钟、拖鞋、小黄鸭、香薰蜡烛、火烈鸟泳圈、浮条、玄关换鞋凳、落地花瓶、智能音箱 ----------------
  const pick = a => a[Math.floor(rn() * a.length)];
  const MORE = [], snd2 = (f0, f1, dur, vol = .12, type = 'triangle') => {const a = ac(); if (!a) return; const o = a.createOscillator(), g = a.createGain(), t = a.currentTime; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(audioOut(a,'ui')); o.start(t); o.stop(t + dur + .05);};
  const flameM = new THREE.MeshBasicMaterial({color: '#ffcf6a'}), flames = [];
  const flame = (x, y, z) => {const f = new THREE.Mesh(new THREE.ConeGeometry(.025, .07, 8), flameM); f.position.set(x, y, z); f.visible = false; G.add(f); flames.push(f); return f;};
  // 橘猫：一组单独的网格，在客厅里走来走去
  const cat = new THREE.Group();
  {const fur = M({color: '#e3a35a', roughness: .9, emissive: '#3a2410', emissiveIntensity: .2}), wh = M({color: '#f4ede2', roughness: .9}), dk = M({color: '#1a1410'}, false);
    const body = new THREE.Mesh(new THREE.SphereGeometry(.2, 14, 10).scale(1, .8, 1.7), fur); body.position.y = .24; cat.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 10), fur); head.position.set(0, .38, .3); cat.add(head); cat.userData.head = head;
    for (const s of [-1, 1]) {const e = new THREE.Mesh(new THREE.ConeGeometry(.04, .08, 4), fur); e.position.set(s * .06, .5, .3); cat.add(e); const eye = new THREE.Mesh(new THREE.SphereGeometry(.018, 6, 4), dk); eye.position.set(s * .045, .4, .41); cat.add(eye);}
    const mz = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), wh); mz.position.set(0, .35, .4); cat.add(mz); const ch = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8).scale(1, .9, 1.2), wh); ch.position.set(0, .22, .2); cat.add(ch);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(.018, .028, .38, 6).translate(0, .19, 0), fur); tail.position.set(0, .28, -.32); tail.rotation.x = -.9; cat.add(tail); cat.userData.tail = tail;
    const legs = []; for (const [a, b] of [[-.09, .2], [.09, .2], [-.09, -.2], [.09, -.2]]) {const l = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .18, 6).translate(0, -.09, 0), fur); l.position.set(a, .18, b); cat.add(l); legs.push(l);} cat.userData.legs = legs;
    cat.traverse(o => {if (o.isMesh) o.castShadow = true;}); G.add(cat);}
  const CATW = [[2.2, 15.6], [-2.5, 16], [0, 18.6], [4.4, 19.6], [-4.8, 19.2], [3.6, 8.6], [-3.6, 8.8], [6.4, 11.5]].filter(([x, z]) => inRR(x, z, 1.2));
  const catS = {x: CATW[0][0], z: CATW[0][1], tx: CATW[1][0], tz: CATW[1][1], wait: 0, pets: 0};
  const onSofa = (x, z) => {const dx = x, dz = z - LZ, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx) + (Math.atan2(dz, dx) < 0 ? 2 * Math.PI : 0); return r > 3.2 && r < 4.35 && a > Math.PI + .38 && a < 2 * Math.PI - .38;};
  const petIn = () => !!((ctx.pets && ctx.pets.at('dijing').length) || (ctx.pet && ctx.pet.home === 'dijing'));   // 地编 12-11：帝景苑住了任何一只宠物（pets.js）都藏   // 玩法设计 12-05：领养的小橘（pet.js）进了帝景苑，这只程序小猫就藏起来
  MORE.push({id: 'cat', get x() {return petIn() ? 1e6 : catS.x;}, get z() {return petIn() ? 1e6 : catS.z;}, r: 1.5, label: () => ['摸摸猫', catS.pets ? `已经摸了 ${catS.pets} 次 · 它很满意` : '家里的橘猫「沙茶」'], act: () => {catS.pets++; catS.wait = 4; snd2(700, 1050, .18, .1); setTimeout(() => snd2(1000, 600, .35, .1), 180); toast('喵～', pick(['沙茶眯着眼睛蹭你的手', '它翻过来露出肚皮', '它打了个哈欠，又趴下了', '呼噜呼噜……']));}});
  // 扫地机器人：在玄关那片地上自己转
  const vac = new THREE.Group(), vacS = {on: false, x: -2.4, z: 5.6, a: .7};
  {const vb = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .08, 24), M({color: '#2a2b2e', roughness: .3, metalness: .2})); vb.position.y = .05; const led = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .01, 10), M({color: '#3bd4ff', emissive: '#3bd4ff', emissiveIntensity: 1.2}, false)); led.position.y = .095;
    const bump = new THREE.Mesh(new THREE.CylinderGeometry(.172, .172, .03, 24, 1, true, -.9, 1.8), M({color: '#9aa0a4', side: THREE.DoubleSide})); bump.position.y = .05; vac.add(vb, led, bump); vac.userData.led = led; G.add(vac);
    box(-2.75, -2.05, 0, .12, 4.62, 4.8, M({color: '#e8e8e8', roughness: .4}));}
  MORE.push({id: 'vac', get x() {return vacS.on ? vacS.x : -2.4;}, get z() {return vacS.on ? vacS.z : 5.3;}, r: 1.5, label: () => [vacS.on ? '让扫地机器人回去充电' : '启动扫地机器人', '玄关'], act: () => {vacS.on = !vacS.on; if (!vacS.on) {vacS.x = -2.4; vacS.z = 5.0;} snd2(vacS.on ? 600 : 900, vacS.on ? 900 : 500, .2, .08, 'sine'); toast(vacS.on ? '扫地机器人出发了' : '扫地机器人回座充电', vacS.on ? '「开始清扫」' : '');}});
  // 厨房：中岛上的汤锅（煮沙茶面）、小烤箱（烤蛋挞）、砧板刀架、水壶
  const ovenWin = M({color: '#3a2a20', emissive: '#ff9a3a', emissiveIntensity: 0}, false); let bakeT = -1, bakeGain = 0;
  {cyl(KX - .25, -9.15, .2, .2, .96, 1.18, steelM, 20); cyl(KX - .25, -9.15, .21, .21, 1.18, 1.2, darkM, 20); cyl(KX - .25, -9.15, .03, .03, 1.2, 1.25, darkM, 8); box(KX - .48, KX - .44, 1.08, 1.1, -9.18, -8.9, darkM);
    box(KX - 2.5, KX - 1.9, .94, 1.3, -9.4, -8.85, M({color: '#c8ccd0', metalness: .6, roughness: .3})); box(KX - 2.45, KX - 2.05, 1.0, 1.24, -8.86, -8.84, ovenWin); box(KX - 1.98, KX - 1.93, 1.0, 1.24, -8.86, -8.83, darkM);
    box(KX + .7, KX + 1.3, .94, .97, -9.6, -9.2, woodM); box(KX + 1.32, KX + 1.42, .94, 1.2, -9.55, -9.3, darkM); for (let k = 0; k < 3; k++) box(KX + 1.34 + k * .025, KX + 1.35 + k * .025, 1.2, 1.32, -9.5, -9.45, steelM);
    cyl(KX + 2.3, -9.4, .09, .1, .94, 1.16, steelM, 14); box(KX + 2.38, KX + 2.42, 1.0, 1.12, -9.42, -9.38, darkM);}
  const cookNoodle = () => eat({n: '自己煮的沙茶面', id: 'home_scm', st: 25, daily: 1, d: '在家用虾干熬的沙茶汤底，加大肠、鱿鱼、豆腐泡', dailyMsg: '今天的沙茶酱用完了，明天阿姨会再熬一锅'}, r => {puff(KX - .25, 1.3, -9.15, 5); snd2(300, 200, .6, .05, 'sawtooth'); toast('煮了一碗沙茶面', '虾干熬的沙茶汤底，加大肠、鱿鱼、豆腐泡 · 体力 +' + r.gain);});
  MORE.push({id: 'cook', x: KX - .3, z: -7.15, r: 1.7, label: () => ctx.fishCook && ctx.fishCook.stock().length ? ['厨房 · 做自己钓的鱼', '清蒸鲜鱼，或照旧煮一碗沙茶面'] : ['煮一碗沙茶面', '中岛的电磁炉 · 体力 +25 · 每天一碗'], act: () => {if (ctx.fishCook && ctx.fishCook.stock().length) ctx.fishCook.open({noodle: cookNoodle}); else cookNoodle();}});
  {const pt = (sx, sz, tx, tz) => {const [x, z] = L2W(sx, sz), [X, Z] = L2W(tx, tz); return {x, z, y: Yf, yaw: Math.atan2(X - x, Z - z)};};   // 地编 12-04：厨房点位给做饭（人站的位置 + 面朝灶台 / 冰箱）
    (ctx.homeKitchens = ctx.homeKitchens || {}).dijing = {n: '帝景苑大平层', stove: pt(KX - .3, -7.6, KX - .3, -9), fridge: pt(FRX, FRZ + 1.25, FRX, FRZ)};}
  (ctx.homeFrames = ctx.homeFrames || {}).dijing = {L2W, W2L, y: Yf, inside: (x, z) => inRR(x, z, .4) && !(x > px0 - .3 && x < px1 + .3 && z > pz0 - .3 && z < pz1 + .3), box: [-ht, ht, -hs, hs], door: [0, CZ1 + 1.3]};   // 地编 12-05：摆家具格子用（homegrid.js）；室内泳池那片（池边外扩 0.3 米）不算能摆
  MORE.push({id: 'oven', x: KX - 2.2, z: -7.2, r: 1.6, label: () => [bakeT >= 0 ? `蛋挞还要 ${Math.ceil(bakeT)} 秒` : '烤一盘蛋挞', '台面小烤箱'], act: () => {if (bakeT >= 0) return; eat({n: '自家烤的蛋挞', id: 'home_tart', st: 12, daily: 2, d: '台面小烤箱现烤，酥皮一层层的', dailyMsg: '蛋挞皮用完了，明天阿姨会再买一盒回来'}, r => {bakeGain = r.gain; bakeT = 12; ovenWin.emissiveIntensity = .9; snd2(800, 800, .1, .06, 'square'); toast('蛋挞进了烤箱', '12 秒后好');});}});
  // 餐桌：三根蜡烛能点
  let candles = false; const cFl = [-1.4, 0, 1.4].map(z => flame(DX, 1.2, DZ + z));
  MORE.push({id: 'candle', x: DX + 1.9, z: DZ - .7, r: 2, label: () => [candles ? '吹灭蜡烛' : '点上蜡烛', '餐桌'], act: () => {candles = !candles; cFl.forEach(f => {f.visible = candles;}); toast(candles ? '蜡烛点上了' : '蜡烛吹灭了', candles ? '烛光晚餐' : '');}});
  // 书房：仿古战船模型（玻璃罩）、茶几上一盘象棋
  {const sx = 3.4, sz = -17.4; box(sx - .5, sx + .5, 0, .95, sz - .3, sz + .3, walnutM); const hs_ = new THREE.Shape(); hs_.moveTo(-.42, 0); hs_.lineTo(.42, 0); hs_.quadraticCurveTo(.5, .12, .46, .16); hs_.lineTo(-.46, .16); hs_.quadraticCurveTo(-.5, .1, -.42, 0);
    add(new THREE.ExtrudeGeometry(hs_, {depth: .14, bevelEnabled: false}).translate(0, 0, -.07).translate(sx, .97, sz), woodM); for (const [dx, h] of [[-.2, .5], [.05, .62], [.28, .42]]) {cyl(sx + dx, sz, .008, .008, 1.12, 1.12 + h, woodM, 5); add(new THREE.PlaneGeometry(.2, h * .6).translate(sx + dx + .01, 1.18 + h * .45, sz), M({color: '#efe2c4', side: THREE.DoubleSide, emissive: '#3a3020', emissiveIntensity: .2}));}
    box(sx - .48, sx + .48, .95, 1.85, sz - .26, sz + .26, clearM); blk(sx - .6, sx + .6, sz - .4, sz + .4);
    MORE.push({id: 'ship', x: sx, z: sz + 1.1, r: 1.6, label: () => ['看战船模型', '玻璃罩里的木帆船'], act: () => toast('仿明代福船模型', '福船是闽南沿海的传统木帆船，尖底、高艉，适合远洋')});
    const cb = new THREE.CanvasTexture((() => {const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'); q.fillStyle = '#e8c98a'; q.fillRect(0, 0, 256, 256); q.strokeStyle = '#5a3a1a'; q.lineWidth = 2; for (let i = 0; i < 10; i++) {q.beginPath(); q.moveTo(20, 18 + i * 24); q.lineTo(236, 18 + i * 24); q.stroke();} for (let j = 0; j < 9; j++) {q.beginPath(); q.moveTo(20 + j * 27, 18); q.lineTo(20 + j * 27, 234); q.stroke();}
      for (const [x, y, t, r] of [[4, 0, '将', 0], [3, 0, '士', 0], [1, 2, '炮', 0], [4, 9, '帅', 1], [7, 7, '炮', 1], [0, 6, '兵', 1], [2, 3, '卒', 0]]) {q.fillStyle = '#f6e6c0'; q.beginPath(); q.arc(20 + x * 27, 18 + y * 24, 11, 0, 7); q.fill(); q.fillStyle = r ? '#b3261e' : '#222'; q.font = 'bold 13px KaiTi,serif'; q.textAlign = 'center'; q.fillText(t, 20 + x * 27, 23 + y * 24);} return c;})()); cb.colorSpace = THREE.SRGBColorSpace;
    add(new THREE.PlaneGeometry(.6, .6).rotateX(-Math.PI / 2).translate(0, .425, -10.5), M({map: cb, roughness: .8}, false));
    MORE.push({id: 'xq', x: 0, z: -9.4, r: 1.5, label: () => ['下一盘象棋', '影音室茶几'], act: () => {snd2(1800, 1800, .05, .08, 'square'); toast(pick(['马后炮，将军！', '红方弃车保帅', '和棋', '你赢了一盘']), '茶几上的残局');}});}
  // 卧室：梳妆台（带灯泡镜）、床头闹钟、床边拖鞋
  {const vx = 10.9, vz = BZ2 + .45; box(vx - .8, vx + .8, 0, .76, vz - .3, vz + .3, whiteM); box(vx - .82, vx + .82, .76, .79, vz - .32, vz + .32, marbleM);
    if(skyHome)homeMirror(ctx,G,vx,1.493,vz-.139,0,1.104,1.281,{arch:true});
    else {
    homeMirror(ctx,G,vx,1.4,vz-.322,Math.PI,1.1,1); for (let k = 0; k < 8; k++) {const t = k / 7; sph(vx - .6 + t * 1.2 * (k < 4 ? 0 : 1) + (k < 4 ? 0 : 0), 1, vz - .31, .03, globeM);}
    for (let k = 0; k < 5; k++) sph(vx - .62, 1.0 + k * .2, vz - .29, .028, globeM); for (let k = 0; k < 5; k++) sph(vx + .62, 1.0 + k * .2, vz - .29, .028, globeM);
    }
    for (let k = 0; k < 4; k++) cyl(vx - .4 + k * .2, vz, .025, .02, .79, .88 + (k % 2) * .06, [pinkM, whiteM, brassM, juiceM][k], 8); cyl(vx, vz + .65, .2, .2, .42, .46, velvetM, 16); cyl(vx, vz + .65, .04, .05, 0, .42, brassM, 8); blk(vx - .9, vx + .9, vz - .4, vz + .9);
    MORE.push({id: 'vanity1', x: vx, z: vz + 1.4, r: 1.6, label: () => ['坐梳妆台前', '带灯泡的化妆镜'], act: () => toast('照照镜子', pick(['今天气色不错', '换了个发型', '喷了点香水']))});
    const ax = BDX + .5, az = BDZ + 1.65; box(ax - .08, ax + .08, .58, .68, az - .03, az + .03, M({color: '#c0392b', roughness: .4})); box(ax - .06, ax + .06, .6, .66, az - .035, az - .03, M({color: '#111', emissive: '#7fff9a', emissiveIntensity: .8}, false));
    MORE.push({id: 'clock', x: ax + 1.2, z: az + .4, r: 1.4, label: () => ['看闹钟', '床头'], act: () => toast('闹钟', ctx.getTod && ctx.getTod() === 'night' ? '深夜了，该睡了' : '白天 · 闹钟定在明早 7 点')});
    for (const s of [-.12, .12]) box(BDX + 2.55, BDX + 2.85, 0, .05, BDZ + .4 + s - .06, BDZ + .4 + s + .06, M({color: '#e8dcc8', roughness: 1}));}
  // 浴室：小黄鸭漂在浴缸里、浴缸边一圈香薰蜡烛
  const duck = new THREE.Group(); {const ym = M({color: '#ffd23f', roughness: .5, emissive: '#3a2a00', emissiveIntensity: .25}), om = M({color: '#ff8a2a', roughness: .5});
    const b = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8).scale(1.2, .8, 1), ym), h = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), ym), bk = new THREE.Mesh(new THREE.ConeGeometry(.018, .04, 6).rotateZ(-Math.PI / 2), om);
    h.position.set(.05, .07, 0); bk.position.set(.1, .065, 0); duck.add(b, h, bk); duck.position.set(TBX, .52, TBZ); G.add(duck);}
  let bathCandles = false; const bcF = [];
  for (const [dx, dz] of [[-.52, -.6], [-.52, .6], [.52, 0]]) {cyl(TBX + dx, TBZ + dz, .035, .035, .6, .68, linenM, 10); bcF.push(flame(TBX + dx, .72, TBZ + dz));}
  MORE.push({id: 'duck', x: TBX - 1.2, z: TBZ + .3, r: 1.7, label: () => ['捏小黄鸭', '浴缸里漂着'], act: () => {snd2(1400, 900, .15, .1, 'square'); setTimeout(() => snd2(1300, 800, .15, .1, 'square'), 170); toast('吱——吱——', '小黄鸭在水里转了个圈');}});
  MORE.push({id: 'bathcandle', x: TBX + 1.3, z: TBZ, r: 1.6, label: () => [bathCandles ? '吹灭香薰蜡烛' : '点香薰蜡烛', '浴缸边'], act: () => {bathCandles = !bathCandles; bcF.forEach(f => {f.visible = bathCandles;}); toast(bathCandles ? '点上了香薰蜡烛' : '吹灭了', bathCandles ? '一股白兰花香' : '');}});
  // 泳池：火烈鸟泳圈漂着、窗边几根泳池浮条
  const flam = new THREE.Group(), flS = {x: (px0 + px1) / 2, z: (pz0 + pz1) / 2 + 2, vx: .1, vz: .25};
  {const pk = M({color: '#ff7aa8', roughness: .45, emissive: '#3a1020', emissiveIntensity: .25}); const ring_ = new THREE.Mesh(new THREE.TorusGeometry(.45, .17, 12, 24).rotateX(Math.PI / 2), pk);
    const neck = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, .1, .45), new THREE.Vector3(0, .5, .55), new THREE.Vector3(0, .8, .4), new THREE.Vector3(0, .85, .2)]), 12, .07, 8), pk);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), pk); hd.position.set(0, .88, .15); const bk = new THREE.Mesh(new THREE.ConeGeometry(.04, .14, 8).rotateX(Math.PI / 2 + .5), M({color: '#222'})); bk.position.set(0, .84, .05);
    flam.add(ring_, neck, hd, bk); flam.traverse(o => {if (o.isMesh) o.castShadow = true;}); G.add(flam);
    for (let k = 0; k < 3; k++) {const x = px1 + .1 - k * .14; add(new THREE.CylinderGeometry(.05, .05, 1.6, 10).rotateZ(.25).translate(x - .2, .78, pz1 + .9 + k * .2), [M({color: '#ff6a2a'}), M({color: '#3bd4ff'}), M({color: '#7fdc5a'})][k]);}}
  MORE.push({id: 'flam', get x() {return Math.max(px0 - .8, flS.x - 1.6);}, get z() {return flS.z;}, r: 2.6, label: () => ['推一下火烈鸟泳圈', '泳池里'], act: () => {flS.vx += (rn() - .3) * .8; flS.vz += (rn() - .5) * 1.2; snd2(400, 250, .3, .06, 'sine'); toast('火烈鸟泳圈漂走了', '在池子里慢慢转圈');}});
  // 玄关：换鞋凳、拖鞋、雨伞架、钥匙盘；客厅：落地花瓶插芦苇、智能音箱
  {const ex = -8.0, ez = 5.3; box(ex - .8, ex + .8, .38, .45, ez - .22, ez + .22, walnutM); for (const s of [-.7, .7]) box(ex + s - .04, ex + s + .04, 0, .38, ez - .2, ez + .2, brassM); box(ex - .78, ex + .78, .12, .15, ez - .2, ez + .2, walnutM);
    for (const s of [-.35, -.15, .15, .35]) box(ex + s - .07, ex + s + .07, .15, .2, ez - .1, ez + .12, M({color: '#e8dcc8', roughness: 1})); cyl(ex - 1.3, ez, .14, .12, 0, .55, darkStoneM, 14); for (let k = 0; k < 3; k++) cyl(ex - 1.3 + (k - 1) * .05, ez + (k % 2) * .04, .012, .012, .3, 1.0, [M({color: '#2f6fc0'}), redM, darkM][k], 6);
    cyl(ex + .5, ez, .12, .09, .45, .48, brassM, 16); box(ex + .44, ex + .52, .48, .5, ez - .02, ez + .04, steelM); blk(ex - 1.5, ex + .9, ez - .3, ez + .3);
    MORE.push({id: 'shoe', x: ex, z: ez + 1.1, r: 1.5, label: () => ['换拖鞋', '玄关换鞋凳'], act: () => toast('换上了拖鞋', '钥匙放进了铜碗里')});
    const vx = 5.5, vz = 8.6; cyl(vx, vz, .18, .25, 0, .9, M({color: '#d8c8a8', roughness: .5}), 18); for (let k = 0; k < 9; k++) {const a = k / 9 * 6.283; add(new THREE.CylinderGeometry(.006, .006, 1.3, 4).rotateZ(Math.cos(a) * .25).rotateX(Math.sin(a) * .25).translate(vx + Math.cos(a) * .15, 1.5, vz + Math.sin(a) * .15), woodM); sph(vx + Math.cos(a) * .32, 2.15, vz + Math.sin(a) * .32, .09, M({color: '#efe2c4', roughness: 1}), .6, 1.8, .6);} blk(vx - .3, vx + .3, vz - .3, vz + .3);
    cyl(-3.4 - .85, LZ + 3.6, .06, .07, .58, .78, M({color: '#2a2b2e', roughness: .5}), 16); cyl(-3.4 - .85, LZ + 3.6, .05, .05, .78, .785, M({color: '#3bd4ff', emissive: '#3bd4ff', emissiveIntensity: .8}, false), 16);
    MORE.push({id: 'speaker', x: -3.4 - .85, z: LZ + 2.4, r: 1.4, label: () => [music ? '小度，暂停音乐' : '小度，放首歌', '智能音箱（和黑胶共用全屋音响）'], act: () => IA.find(q => q.id === 'music').act()});}
  // 动起来
  (ctx.onFrame = ctx.onFrame || []).push(dt => {const t = performance.now() / 1000;
    // 猫
    if (catS.wait > 0) catS.wait -= dt; else {const dx = catS.tx - catS.x, dz = catS.tz - catS.z, d = Math.hypot(dx, dz); if (d < .1) {catS.wait = 2 + rn() * 5; const n = CATW[Math.floor(rn() * CATW.length)]; catS.tx = n[0]; catS.tz = n[1];} else {const sp_ = Math.min(d, dt * .6); catS.x += dx / d * sp_; catS.z += dz / d * sp_; cat.rotation.y = Math.atan2(dx, dz);}}
    cat.visible = !petIn();
    const walking = catS.wait <= 0; cat.position.set(catS.x, onSofa(catS.x, catS.z) ? .5 : 0, catS.z); cat.userData.legs.forEach((l, i) => {l.rotation.x = walking ? Math.sin(t * 10 + i * Math.PI) * .5 : 0;}); cat.userData.tail.rotation.z = Math.sin(t * 2.5) * .4; cat.scale.y = walking ? 1 : .85;
    // 扫地机器人
    if (vacS.on) {const nx = vacS.x + Math.sin(vacS.a) * dt * .35, nz = vacS.z + Math.cos(vacS.a) * dt * .35; if (nx < -4.2 || nx > 4.2 || nz < 4.9 || nz > 10.2 || Math.hypot(nx, nz - 7.2) < .9) vacS.a += Math.PI * (.6 + rn() * .8); else {vacS.x = nx; vacS.z = nz;}}
    vac.position.set(vacS.on ? vacS.x : -2.4, 0, vacS.on ? vacS.z : 4.95); vac.rotation.y = vacS.on ? vacS.a : 0; vac.userData.led.material.emissiveIntensity = vacS.on ? .6 + .6 * Math.sin(t * 6) : .3;
    // 蛋挞
    if (bakeT >= 0) {bakeT -= dt; if (bakeT < 0) {ovenWin.emissiveIntensity = 0; snd2(1600, 1600, .3, .1, 'sine'); setTimeout(() => snd2(1600, 1600, .3, .1, 'sine'), 350); toast('叮！蛋挞烤好了', '酥皮一层层的 · 体力 +' + bakeGain);}}
    // 小黄鸭、火烈鸟、火苗
    duck.position.y = .52 + Math.sin(t * 1.8) * .01; duck.rotation.y = t * .3;
    flS.x += flS.vx * dt; flS.z += flS.vz * dt; if (flS.x < px0 + .7 || flS.x > px1 - .7) {flS.vx *= -1; flS.x = Math.max(px0 + .7, Math.min(px1 - .7, flS.x));} if (flS.z < pz0 + 2.3 || flS.z > pz1 - .7) {flS.vz *= -1; flS.z = Math.max(pz0 + 2.3, Math.min(pz1 - .7, flS.z));}
    flS.vx *= 1 - dt * .02; flS.vz *= 1 - dt * .02; if (Math.hypot(flS.vx, flS.vz) < .08) {flS.vz += (rn() - .5) * .2 * dt * 5;} flam.position.set(flS.x, -.12 + Math.sin(t * 1.3) * .03, flS.z); flam.rotation.y = t * .12;
    for (const f of flames) if (f.visible) {f.scale.set(1, .85 + Math.sin(t * 13 + f.position.x * 7) * .2, 1);}});

  // ===== 第三轮精修（生图建模，2026-11-30）：用户说「整体还是太空、太简陋」，按样板间的成套陈设补 =====
  // 书房：阅读角（地毯 + 一对扶手椅 + 圆几 + 落地灯 + 书和花）、靠墙胡桃木边柜（两盏台灯、书、花）；茶席：草编茶席毯、落地宫灯、盆景架、靠窗矮榻
  // 吊顶条形出风口、墙上开关面板这类小东西也补上
  {const rugT3 = (bg, bd, ln) => {const t = tex(cvs(256, 256, (q, w, h) => {q.fillStyle = bd; q.fillRect(0, 0, w, h); q.fillStyle = bg; q.fillRect(16, 16, w - 32, h - 32); q.strokeStyle = ln; q.lineWidth = 4; q.strokeRect(28, 28, w - 56, h - 56); q.lineWidth = 2; q.strokeRect(38, 38, w - 76, h - 76);}));
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return M({map: t, roughness: 1}, false);};
    const rugS = rugT3('#e9dfcc', '#7a5c44', '#c9a35a');
    const matM = (() => {const t = tex(cvs(128, 128, (q, w, h) => {q.fillStyle = '#d9c79a'; q.fillRect(0, 0, w, h); q.fillStyle = 'rgba(150,120,70,.35)'; for (let y = 0; y < h; y += 6) q.fillRect(0, y, w, 2); q.fillStyle = '#4a6a3a'; q.fillRect(0, 0, w, 8); q.fillRect(0, h - 8, w, 8);}));
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return M({map: t, roughness: 1}, false);})();
    HARD.add(rugS); HARD.add(matM);
    const rug3 = (x, z, w, d, m, a = 0) => add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).rotateY(a).translate(x, .029, z), m);
    const rbox = (cx, cz, a, w, h, d, y0, m, ox = 0, oz = 0) => {const c = Math.cos(a), s = Math.sin(a), x = cx + ox * c + oz * s, z = cz - ox * s + oz * c, soft = m.userData.soft, mn = Math.min(w, h, d);
      return add(new RoundedBoxGeometry(w, h, d, soft ? 2 : 1, Math.min(soft ? .07 : .03, mn * (soft ? .32 : .2))).rotateY(a).translate(x, y0 + h / 2, z), m);};
    const arm = (cx, cz, a, m) => {blob(cx - .42, cx + .42, cz - .42, cz + .42, 0, .1); rbox(cx, cz, a, .78, .34, .74, .12, m); rbox(cx, cz, a, .78, .52, .16, .46, m, 0, -.3);
      for (const sd of [-1, 1]) rbox(cx, cz, a, .14, .3, .72, .3, m, sd * .36, 0);
      const c = Math.cos(a), s = Math.sin(a); for (const [ox, oz] of [[-.3, -.28], [.3, -.28], [-.3, .28], [.3, .28]]) cyl(cx + ox * c + oz * s, cz - ox * s + oz * c, .022, .018, 0, .12, brassM, 6);};
    const flamp = (x, z) => {cyl(x, z, .16, .16, 0, .025, brassM, 16); cyl(x, z, .018, .018, 0, 1.55, brassM, 6); cyl(x, z, .2, .27, 1.5, 1.82, linenM, 18); disc(x, z, .19, 1.5, globeM, 16); blk(x - .2, x + .2, z - .2, z + .2);};
    const vase3 = (x, y, z, sc = 1, col = pinkM) => {cyl(x, z, .07 * sc, .05 * sc, y, y + .24 * sc, whiteM, 14); sph(x, y + .3 * sc, z, .1 * sc, greenM, 1.2, .6, 1.2, 0);
      for (let k = 0; k < 5; k++) {const a = k * 1.26; sph(x + Math.cos(a) * .08 * sc, y + (.33 + (k % 2) * .05) * sc, z + Math.sin(a) * .08 * sc, .055 * sc, k % 2 ? col : petalM, 1, .8, 1, 0);}};
    // 书房阅读角：影音沙发和书桌之间、靠东墙那片空地
    {const lx = -3.7, lz = -16.4; rug3(lx, lz, 3.0, 2.6, rugS);
      arm(lx, lz + .95, Math.PI, camelM); arm(lx, lz - .95, 0, velvetM);
      cyl(lx, lz, .32, .32, .5, .53, marbleM, 24); cyl(lx, lz, .05, .07, 0, .5, brassM, 10); books(lx + .1, .53, lz - .06, 3, .4); vase3(lx - .14, .53, lz + .12, .55);
      flamp(lx - 1.35, lz + .95); blk(lx - .5, lx + .5, lz - 1.4, lz + 1.4);}
    // 书房西墙：胡桃木边柜（三扇柜门）、大理石台面、两盏台灯、一摞书、一瓶花
    {const x0 = -CX + .12, x1 = -CX + .58, z0 = -17.96, z1 = -14.76, dw = (z1 - z0 - .2) / 3; box(x0, x1, 0, .78, z0, z1, walnutM); box(x0 - .01, x1 + .02, .78, .82, z0 - .02, z1 + .02, marbleM);
      for (let k = 0; k < 3; k++) {const za = z0 + .1 + k * dw; box(x1, x1 + .012, .1, .7, za + .03, za + dw - .03, veneerM); box(x1 + .012, x1 + .03, .38, .46, za + dw / 2 - .015, za + dw / 2 + .015, brassM);}
      lamp((x0 + x1) / 2, .82, z0 + .45); lamp((x0 + x1) / 2, .82, z1 - .45); books((x0 + x1) / 2, .82, z0+1.2, 3); vase3((x0 + x1) / 2, .82, z0+2.1, .8); blk(x0 - .1, x1 + .1, z0, z1);}
    // 茶席：草编茶席毯、窗边落地宫灯、盆景架、靠窗一张矮榻（坐垫、靠枕、小炕几）
    {rug3(TTX, TTZ, 3.0, 2.4, matM);
      {const x = TTX + 2.0, z = TTZ + 1.35; cyl(x, z, .15, .17, 0, .05, walnutM, 12); cyl(x, z, .025, .025, 0, 1.15, walnutM, 6); box(x - .19, x + .19, 1.15, 1.6, z - .19, z + .19, globeM);
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(x + a * .2 - .02, x + a * .2 + .02, 1.12, 1.66, z + b * .2 - .02, z + b * .2 + .02, walnutM);
        box(x - .25, x + .25, 1.6, 1.66, z - .25, z + .25, walnutM); cyl(x, z, .02, .02, 1.66, 1.76, redM, 6); sph(x, 1.08, z, .04, redM); blk(x - .25, x + .25, z - .25, z + .25);}
      {const x = TTX - 1.0, z = TTZ - 1.45; box(x - .26, x + .26, 0, .85, z - .26, z + .26, walnutM); cyl(x, z, .2, .15, .85, 1.0, whiteM, 16);
        add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x, 1.0, z), new THREE.Vector3(x + .08, 1.15, z), new THREE.Vector3(x - .06, 1.3, z + .05), new THREE.Vector3(x + .1, 1.42, z)]), 10, .025, 6), walnutM);
        for (const [dx, dy, r] of [[.12, 1.45, .17], [-.1, 1.32, .14], [.02, 1.56, .12]]) sph(x + dx, dy, z, r, greenM, 1.3, .6, 1.1, 0); blk(x - .3, x + .3, z - .3, z + .3);}
      {const z0 = TTZ + 1.55, z1 = z0 + .7, xa = TTX - 1.5, xb = TTX + 1.2; if (inRR(xa, z1 + .3, .2) && inRR(xb, z1 + .3, .2)) {box(xa, xb, 0, .36, z0, z1, walnutM); box(xa + .05, xb - .05, .36, .46, z0 + .04, z1 - .04, linenM);
        for (const x of [xa + .35, xb - .35]) box(x - .22, x + .22, .46, .78, z1 - .2, z1 - .06, velvetM);
        box((xa + xb) / 2 - .32, (xa + xb) / 2 + .32, .46, .64, z0 + .12, z1 - .12, walnutM); cyl((xa + xb) / 2 - .1, (z0 + z1) / 2, .05, .04, .64, .72, whiteM, 10); blk(xa, xb, z0, z1);}}}
    // 吊顶条形出风口（深色细缝）：书房两道、餐厅一道、客厅窗边一道
    for (const [x0, x1, z0, z1] of [[-4.2, 4.2, -20.9, -20.78], [-4.2, 4.2, -8.0, -7.88], [-15, -9, 2.2, 2.32], [-4, 4, 19.2, 19.32]]) box(x0, x1, HH - .07, HH - .03, z0, z1, darkM);
    // 开关面板：书房门边、玄关两侧、厨房那头
    for (const [x, z, ax] of [[-CX + .03, -6.9, 'x'], [CX - .03, -6.9, 'x']]) {box(x - .015, x + .015, 1.16, 1.32, z - .07, z + .07, whiteM); box(x - .02, x + .02, 1.21, 1.27, z - .03, z + .03, downM);}}
  // ---------------- 二楼（penthouse_up.js）：几何也攒进同一批材质里合并 ----------------
  let UP = null;
  if(fitted) {
    fit(G,0,0,LZ,0,'salon');
    fit(G,0,0,-hs+.15,0,'gallery');
    fit(G,DX,0,DZ,Math.PI/2,'banquet');
    fit(G,KX,0,-9,0,'island');
    fit(G,TBX,0,TBZ,0,'spa');
    seal(G);
  }
  try {UP = buildUpper({THREE, ctx, G, add, box, cyl, sph, disc, strip, shapeOf, rectPts, ring, inRR, M, TM, tex, cvs, rn, ht, hs, R, HH, CX, CZ0, CZ1, U0, UC, SX, SZ, SR0, SR1, HOLE, A0, TOT, PIE, Yf, W2L, L2W,
    mats: {floorM, woodFloorM, wallM, veneerM, ceilM, woodM, walnutM, sofaM, camelM, velvetM, whiteM, marbleM, darkStoneM, brassM, steelM, blackM, darkM, linenM, duvetM, tuftM, rugBedM, greenM, redM, orangeM, bottleM, bottleGM, mirrorM, downM, coveM, globeM, glassM, clearM, juiceM},
    picture, lamp, books, frames, sconce, plant, seat: o => seat(o), getSt: () => st, toast: (a, b) => toast(a, b), use: (o, ok) => use(o, ok), eat: (o, ok) => eat(o, ok), rest: (dt, rate) => rest(dt, rate), emit: id => emit(id),
    puff: (x, y, z, t) => puff(x, y, z, t), liftGo: d => liftGo(d), getUp: () => getUp(), sleep: () => IA.find(q => q.id === 'bed').act(),
    DLP, toggleMusic: () => IA.find(q => q.id === 'music').act(), musicOn: () => music,
    audio: {ac: () => ac(), note: () => NOTE, beat: () => BEAT, jasmine: () => JASMINE}});} catch (e) {console.error('大平层二楼', e);}

  detailRooms({ctx,G,THREE,Yf,U0,UC,HH,ht,R,hs,LZ,KX,DX,DZ,RTX,RTZ,TTX,TTZ,TBX,TBZ,BDZ,px0,px1,pz0,pz1,blk});
  if(residence)promenade({THREE,RoundedBoxGeometry,add,cyl,disc,hs,ht,LZ,DX,DZ,KX,BDX,BDZ,BZ2,TBX,TBZ,px0,pz0,pz1,renewed,
    m:{brassM,steelM,whiteM,blackM,walnutM,marbleM,darkStoneM,velvetM,camelM,linenM,duvetM,globeM,pinkM,greenM,petalM,orangeM,blobM}});
  for (const [m, arr] of acc) {const me = new THREE.Mesh(mergeGeometries(arr), m); me.castShadow = !!m.userData.cast; me.receiveShadow = true; if (m.transparent) me.renderOrder = 1; G.add(me);}

  // =================== 能站的面、挡人 ===================
  const inPool = (x, z) => x > px0 && x < px1 && z > pz0 && z < pz1;
  ctx.surfaces.push((x, z, yNow) => {
    if (yNow < Yf - 3 || yNow > Yc) return null;
    const [lx, lz] = W2L(x, z); if (!inRR(lx, lz, 0)) return null;
    if (inPool(lx, lz)) return Yf - (lz < pz0 + .8 ? .45 : lz < pz0 + 1.6 ? .9 : PD);
    return Yf;
  });
  (ctx.freeZones = ctx.freeZones || []).push((x, z, y) => {if (y < Yf - 2 || y > Yf + UC) return false; const [lx, lz] = W2L(x, z); return inRR(lx, lz, -3);});
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {
    if (y < Yf - 2 || y > Yf + UC) return false;
    const [lx, lz] = W2L(x, z); if (!inRR(lx, lz, -3)) return false;
    if (!inRR(lx, lz, .45)) return true;
    if (y > Yf + U0 - .8) return false;                     // 二楼的家具、隔墙归 penthouse_up 管
    for (const b of BL) if (lx > b[0] && lx < b[1] && lz > b[2] && lz < b[3]) return true;
    return false;
  });

  // =================== 楼下大堂入口：裙楼朝海那面开一个门，白色雨棚、铜边、「帝景苑」招牌 ===================
  const pc = F.P((F.u0 + F.u1) / 2, (F.w0 + F.w1) / 2), [pcx, pcz] = W2L(pc[0], pc[1]);
  const hsP = seaIsF ? (F.w1 - F.w0) / 2 : (F.u1 - F.u0) / 2;
  const dZ = pcz + hsP, dX = pcx, door = L2W(dX, dZ), standPt = L2W(dX, dZ + 3.2), gy = Math.max(ground(...standPt), g);
  {const G2 = new THREE.Group(); G2.position.set(C[0], 0, C[1]); G2.rotation.y = TH; scene.add(G2);
    const bm = (geo, m) => {const me = new THREE.Mesh(geo, m); me.castShadow = true; G2.add(me);};
    bm(new THREE.BoxGeometry(9, .45, 4.2).translate(dX, gy + 4.6, dZ + 2.1), whiteM);
    bm(new THREE.BoxGeometry(9.06, .12, 4.26).translate(dX, gy + 4.36, dZ + 2.1), brassM);
    for (const sd of [-1, 1]) bm(new THREE.CylinderGeometry(.16, .16, 4.4, 12).translate(dX + sd * 4.1, gy + 2.2, dZ + 3.9), brassM);
    if(new URLSearchParams(location.search).has('oldhall')){
    bm(new THREE.BoxGeometry(6, 3.8, .12).translate(dX, gy + 1.9, dZ + .06), M({color: '#f3dcae', emissive: '#ffcf8a', emissiveIntensity: .6, roughness: .2, metalness: .3, envMapIntensity: 1}));
    for (let k = -2; k <= 2; k++) bm(new THREE.BoxGeometry(.08, 3.8, .16).translate(dX + k * 1.5, gy + 1.9, dZ + .1), brassM);
    }
    const sc = document.createElement('canvas'); sc.width = 512; sc.height = 96; const q = sc.getContext('2d'); q.fillStyle = '#2b2a28'; q.fillRect(0, 0, 512, 96); q.fillStyle = '#e3c27a'; q.font = 'bold 64px "KaiTi","STKaiti","Microsoft YaHei",serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('帝 景 苑', 256, 50);
    const st_ = new THREE.CanvasTexture(sc); st_.colorSpace = THREE.SRGBColorSpace;
    bm(new THREE.PlaneGeometry(4.2, .8).translate(dX, gy + 4.6, dZ + 4.22), M({map: st_, emissive: '#ffffff', emissiveMap: st_, emissiveIntensity: .4, envMapIntensity: 1}));}
  const NF = Math.max(30, Math.round((Yf - g) / 3.2) + 1);
  const hall=new URLSearchParams(location.search).has('oldhall')?null:makeDijingHall(ctx,{L2W,W2L,dX,dZ,gy,TH,NF});
  ctx.spots && ctx.spots.push({name: '帝景苑', sub: '湖滨南路 · 穿过大堂去两侧观光梯', x: standPt[0], z: standPt[1], yaw: Math.atan2(door[0] - standPt[0], door[1] - standPt[1])});

  // =================== 声音：钢琴（合成）、黑胶背景音乐 ===================
  let AC = null; const ac = () => {if (!AC) {try {AC = new (window.AudioContext || window.webkitAudioContext)();} catch (e) {}} if (AC && AC.state === 'suspended') AC.resume(); return AC;};
  const NOTE = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25];
  function tone(freq, t0, dur = 1.4, vol = .22, type = 'triangle') {const a = ac(); if (!a) return; const o1 = a.createOscillator(), o2 = a.createOscillator(), g1 = a.createGain(), g2 = a.createGain(), f = a.createBiquadFilter();
    o1.type = type; o2.type = 'sine'; o1.frequency.value = freq; o2.frequency.value = freq * 2; g2.gain.value = .25; f.type = 'lowpass'; f.frequency.value = Math.min(9000, freq * 7);
    o1.connect(f); o2.connect(g2); g2.connect(f); f.connect(g1); g1.connect(audioOut(a,'ui'));
    g1.gain.setValueAtTime(0, t0); g1.gain.linearRampToValueAtTime(vol, t0 + .012); g1.gain.exponentialRampToValueAtTime(.0008, t0 + dur); o1.start(t0); o2.start(t0); o1.stop(t0 + dur + .05); o2.stop(t0 + dur + .05);}
  const keyFlash = [];
  function playKey(i) {const a = ac(); if (!a) return; tone(NOTE[i], a.currentTime + .005); keyFlash.push({i, t: .25});}
  // 《茉莉花》（江南民歌，公有领域）开头几句，简谱 1=C
  const JASMINE = [[3, .5], [3, .25], [5, .25], [6, .25], [8, .25], [8, .25], [6, .25], [5, .5], [5, .25], [6, .25], [5, 1], [3, .5], [3, .25], [5, .25], [6, .25], [8, .25], [8, .25], [6, .25], [5, .5], [5, .25], [6, .25], [5, 1],
    [5, .5], [5, .5], [5, .5], [3, .25], [5, .25], [6, .5], [6, .5], [5, 1], [3, .5], [2, .25], [3, .25], [5, .5], [3, .25], [2, .25], [1, .5], [1, .25], [2, .25], [1, 1]];
  const BEAT = .62; let autoT = null;
  function autoPlay() {const a = ac(); if (!a) return; let t = a.currentTime + .1; const start = t; for (const [d, l] of JASMINE) {tone(NOTE[d - 1], t, Math.max(.8, l * BEAT * 2)); t += l * BEAT;} autoT = {start, end: t};}
  let music = false, musicNext = 0, musicBar = 0;
  const CH = [[130.81, 164.81, 196.0, 246.94], [110.0, 130.81, 164.81, 196.0], [87.31, 110.0, 130.81, 164.81], [98.0, 123.47, 146.83, 174.61]];
  function musicTick() {const a = AC; if (!music || !a) return; while (musicNext < a.currentTime + .6) {const ch = CH[musicBar % 4], t = Math.max(musicNext, a.currentTime + .02);
      for (const f of ch) tone(f, t, 3.0, .045, 'sine'); for (let k = 0; k < 4; k++) tone(ch[k] * 2, t + k * .6, 1.1, .05, 'triangle'); if (musicBar % 2) tone(ch[2] * 4, t + 1.5, 1.4, .035, 'sine');
      musicNext = t + 2.4; musicBar++;}}

  // =================== 灯光场景 ===================
  const SCN = [{n: '日常', down: 1.3, cove: 1.4, cryst: 1.1, globe: 1.2, onyx: .55, base: .12, d: '筒灯、灯带全开'},
    {n: '晚宴', down: .55, cove: 1.9, cryst: 2.8, globe: 1.6, onyx: .9, base: .2, d: '水晶灯调亮、筒灯调暗，泳池灯带慢慢变色'},
    {n: '影院', down: .05, cove: .35, cryst: .05, globe: .1, onyx: .2, base: .03, d: '只留一点灯带，适合看电影'},
    {n: '夜灯', down: 0, cove: .7, cryst: 0, globe: .35, onyx: .35, base: .05, d: '只留灯带和床头灯'}];
  let scn = 0, scnPrev = 0;
  function applyScene() {const s = SCN[scn], n = ctx.getTod && ctx.getTod() === 'night' ? 1 : 0;
    const warm = n && ctx.roomLightingUniform?.value && scn < 2 ? 1 : 0;
    downM.emissiveIntensity = s.down * (1 + warm * .22); coveM.emissiveIntensity = s.cove * (1 + warm * .18); crystM.emissiveIntensity = s.cryst * (1 + warm * .18); globeM.emissiveIntensity = s.globe * (1 + warm * .18); onyxM.emissiveIntensity = s.onyx;
    for (const m of baseList) m.emissiveIntensity = s.base * (1 + n * (3 + warm * 1.5));}
  ctx.onTod && ctx.onTod.push(() => applyScene());

  // =================== UI：互动提示、全屏过场（电梯、睡觉、泡澡）、钢琴键 ===================
  {const css = document.createElement('style'); css.textContent = `#phprompt{position:fixed;left:50%;top:64%;transform:translateX(-50%);z-index:8;padding:9px 16px;display:none;align-items:center;gap:12px;font-size:15px;font-weight:700;pointer-events:none}
#phprompt kbd{min-width:28px;height:28px;padding:0 6px;border-radius:7px;background:var(--acc,#ff7a45);color:#fff;font-family:inherit;font-weight:800;display:flex;align-items:center;justify-content:center}
#phprompt small{display:block;font-size:12px;font-weight:400;opacity:.75}
#phov{position:fixed;inset:0;z-index:30;display:none;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;opacity:0}
#phov.lift{background:repeating-linear-gradient(90deg,#3a3c40 0 3px,#44474c 3px 7px)}
#phov.dark{background:radial-gradient(#1a2233,#05070c)}
#phov .box{display:flex;align-items:center;gap:22px;padding:18px 34px;border-radius:14px;background:#111;box-shadow:inset 0 0 0 2px #6b5a36,0 10px 40px rgba(0,0,0,.5)}
#phov .fl{font:bold 92px Consolas,monospace;color:#ffb347;min-width:170px;text-align:center;text-shadow:0 0 18px rgba(255,170,60,.7)}
#phov .ar{font:56px monospace;color:#ffb347}#phov .t1{font:15px 'Microsoft YaHei',sans-serif;letter-spacing:4px;color:#d9c08a;margin-bottom:18px}#phov .t2{margin-top:20px;font:14px 'Microsoft YaHei',sans-serif;color:#bfb6a6}
#phov .big{font:600 34px 'Microsoft YaHei',sans-serif;color:#f3e6c8;letter-spacing:6px}
#phkeys{position:fixed;left:50%;bottom:13%;transform:translateX(-50%);z-index:8;display:none;gap:4px;padding:10px;border-radius:12px;background:rgba(20,20,24,.72);pointer-events:none}
#phkeys i{display:flex;align-items:flex-end;justify-content:center;width:40px;height:100px;border-radius:0 0 6px 6px;background:#f7f3ea;color:#555;font:12px/1.3 sans-serif;font-style:normal;text-align:center;padding-bottom:6px;transition:background .08s}
#phkeys i.on{background:#ffcf7a}`; document.head.appendChild(css);}
  const promptEl = document.createElement('div'); promptEl.id = 'phprompt'; promptEl.className = 'panel'; promptEl.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; document.body.appendChild(promptEl);
  const ov = document.createElement('div'); ov.id = 'phov'; document.body.appendChild(ov);
  const keysEl = document.createElement('div'); keysEl.id = 'phkeys'; keysEl.innerHTML = ['do', 're', 'mi', 'fa', 'sol', 'la', 'si', 'do'].map((s, i) => `<i>${i + 1}<br>${s}</i>`).join(''); document.body.appendChild(keysEl);
  let promptKey = '';
  const showPrompt = (k, a, b = '') => {const key = a ? k + a + b : ''; if (key === promptKey) return; promptKey = key; if (!a) {promptEl.style.display = 'none'; return;} promptEl.style.display = 'flex'; promptEl.querySelector('kbd').textContent = k; promptEl.querySelector('span').textContent = a; promptEl.querySelector('small').textContent = b;};
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  // 体力全走 game.js 的统一接口：use / eat → consume（自己家，免费但每天有限），rest → 坐着持续回（负数是健身消耗）
  const use = (o, ok) => {const g = ctx.game; if (!g || !g.consume) return null; const r = g.consume(Object.assign({where: '帝景苑', key: '帝景苑·' + (o.id || o.n)}, o)); if (!r.ok) {toast(r.msg); return null;} if (ok) ok(r); return r;};
  const eat = (o, ok) => use(Object.assign({kind: 'food'}, o), ok);
  const rest = (dt, rate) => {const g = ctx.game; if (g && g.rest) g.rest(dt, rate);};
  const emit = id => ctx.emit && ctx.emit('home', id);
  let fx = null;                                   // 全屏过场：{cls, html, dur, midAt, mid(), upd(t, el), end()}
  function cut(o) {fx = Object.assign({t: 0, done: false}, o); ov.className = o.cls; ov.innerHTML = o.html; ov.style.display = 'flex'; ov.style.opacity = 0;}

  // =================== 互动 ===================
  let st = null, hold = null;                      // st：坐着 / 弹琴 / 看望远镜 / 泡按摩池（人固定住）
  const P_ = () => ctx.__P, cam = ctx.camera;
  const fwdL = P => {const s = Math.sin(P.yaw), c = Math.cos(P.yaw); return [s * lat[0] + c * lat[1], s * sea[0] + c * sea[1]];};
  const yawTo = (ax, az) => Math.atan2(lat[0] * ax + sea[0] * az, lat[1] * ax + sea[1] * az);
  function seat(o) {const P = P_(); const [x, z] = L2W(o.x, o.z); st = o; hold = {x, z, y: Yf + (o.lv ? U0 : 0) + (o.dy || 0)}; P.x = x; P.z = z; P.y = hold.y; if (o.face) P.yaw = yawTo(...o.face); P.pitch = o.pitch || 0; if (o.on) o.on();}
  function getUp() {const o = st; if (!o) return; st = null; hold = null; const P = P_(); const [x, z] = L2W(...(o.out || [o.x, o.z])); P.x = x; P.z = z; P.y = Yf + (o.lv ? U0 : 0); if (o.off) o.off();}
  let feedT = 0, fridgeT = 0, movieOn = false, movieT = 0, diveT = -1, dive0 = null;
  const FL = [];
  const puff = (x, y, z, t = 4) => {steamAt = [x, y, z]; steamT = t;};
  const IA = [
    ...chairsAt(blk,seat,0,KX),
    {id: 'lift', x: 0, z: CZ1 + .2, r: 1.5, label: () => ['坐电梯下楼', '回到一楼大堂'], act: () => liftGo(-1)},
    {id: 'lights', x: -2.35, z: CZ1, r: 1.3, label: () => [`灯光场景：${SCN[scn].n} → ${SCN[(scn + 1) % SCN.length].n}`, '智能面板 · 全屋灯光'], act: () => {scn = (scn + 1) % SCN.length; applyScene(); toast('灯光场景 · ' + SCN[scn].n, SCN[scn].d); emit('lights');}},
    {id: 'curtain', x: 2.35, z: CZ1, r: 1.3, label: () => [curGoal ? '打开窗帘' : '关上窗帘', '智能面板 · 电动纱帘'], act: () => {curGoal = curGoal ? 0 : 1; toast(curGoal ? '纱帘慢慢合上' : '纱帘拉开，海景回来了'); emit('curtain');}},
    {id: 'piano', x: PNX, z: PNZ - .8, r: 1.3, label: () => ['坐下弹钢琴', '数字键 1-8 弹 do re mi · P 自动弹《茉莉花》'], act: () => seat({kind: 'piano', x: PNX, z: PNZ - .78, dy: -.5, face: [0, 1], pitch: -.35, out: [PNX - 1.3, PNZ - 1.2],
      on: () => {keysEl.style.display = 'flex'; toast('三角钢琴', '鼓浪屿是钢琴之岛 · 数字键 1-8 弹音阶 · P 自动弹《茉莉花》 · F 起身'); emit('piano');}, off: () => {keysEl.style.display = 'none'; ctx.miniGames?.pianoEnd();}})},
    {id: 'sofa', x: 0, z: LZ - 3.6, r: 1.7, label: () => ['坐沙发上看海', '体力慢慢恢复'], act: () => {const P = P_(), [lx, lz] = W2L(P.x, P.z); let a = Math.atan2(lz - LZ, lx); if (a < 0) a += 2 * Math.PI; a = Math.max(Math.PI + .5, Math.min(2 * Math.PI - .5, a));
      seat({kind: 'sit', x: Math.cos(a) * 3.65, z: LZ + Math.sin(a) * 3.65, dy: -.5, face: [-Math.cos(a), -Math.sin(a)], pitch: -.05, out: [Math.cos(a) * 2.6, LZ + Math.sin(a) * 2.6], on: () => toast('坐下来看海', '对面就是鼓浪屿 · F 起身')});}},
    {id: 'scope', x: TSX, z: TSZ, r: 1.3, label: () => ['用望远镜看海', '鼠标转方向'], act: () => seat({kind: 'scope', x: TSX, z: TSZ - .7, face: [0, 1], pitch: .02, out: [TSX, TSZ - 1.3], on: () => {cam.fov = 12; cam.updateProjectionMatrix(); toast('望远镜', '鼠标转方向找鼓浪屿、轮渡 · F 放下'); emit('scope');}, off: () => {cam.fov = 70; cam.updateProjectionMatrix();}})},
    // 玩法设计 12-03（总策划：功夫茶改 C 模式接进茶桌）：坐到茶桌前、镜头对着茶盘，开外包的功夫茶小游戏（tea.js，scene 模式不盖黑遮罩）；
    //   泡完按分数给体力：6 + 分数 × 0.14（0 分 +6，100 分 +20），每天 3 泡；中途 Esc 不算
    {id: 'tea', x: TTX, z: TTZ, r: 1.7, label: () => ['泡一壶功夫茶', '安溪铁观音 · 泡得越好体力加得越多（+6~20）'], act: () => {
      seat({kind: 'sit', x: TTX - .6, z: TTZ - .95, dy: -.6, face: [.3, 1], pitch: -.35, out: [TTX - .6, TTZ - 1.7]});
      if (window.xmUI && xmUI.hold) xmUI.hold('tea'); if (ctx.panelMode) ctx.panelMode('tea', true);   // 玩法设计：C 模式藏底栏、右侧 HUD（jobs.js）
        // UI设计 12-03：小游戏开着时弹窗排队、教学卡藏起来
      import('./tea.js?v=1012').then(m => m.openTea({scene: true, tea: '安溪铁观音', toast, onEnd: g => {
        if (window.xmUI && xmUI.release) xmUI.release('tea'); if (ctx.panelMode) ctx.panelMode('tea', false);
        if (g.quit) {toast('这泡不泡了', `做完 ${g.steps || 0} 步 · ${g.score || 0} 分 · 不算数 · F 起身`); return;}
        ctx.emit?.('play_result', {id: 'tea', score: g.score});
        const want = Math.round(6 + (g.score || 0) * .14);
        eat({n: '自家泡的功夫茶', id: 'home_tea', st: want, daily: 3, d: '安溪铁观音，烫杯、高冲、低斟', dailyMsg: '今天的铁观音泡淡了，明天再开一泡新茶'}, r => {puff(TTX - .1, .9, TTZ); toast(`一壶铁观音 · ${g.score} 分 · ${g.grade || ''}`, '体力 +' + r.gain + ' · F 起身'); emit('tea');});}})).catch(() => {if (window.xmUI && xmUI.release) xmUI.release('tea'); if (ctx.panelMode) ctx.panelMode('tea', false);});}},
    {id: 'music', x: recX, z: recZ, r: 1.5, label: () => [music ? '停掉唱片' : '放一张黑胶唱片', '餐边柜上的黑胶唱机'], act: () => {music = !music; if (music) {const a = ac(); musicNext = a ? a.currentTime + .1 : 0; musicBar = 0; toast('黑胶唱片', '轻音乐循环播放 · 再按一次停'); emit('music');} else toast('唱片停了');}},
    {id: 'wine', x: WX0, z: -1, r: 1.7, label: () => ['从酒柜里开瓶红酒', '体力 +5'], act: () => eat({n: '酒柜里的红酒', id: 'home_wine', st: 5, daily: 2, d: '醒好的红酒，倒一杯', dailyMsg: '今天已经喝了两杯，酒柜先锁上，明天再开'}, r => {toast('开了一瓶红酒', '醒酒、倒一杯 · 体力 +' + r.gain + ' · 喝了酒就别开车了'); emit('wine');})},
    {id: 'fish', x: AQ.x1, z: -1, r: 1.7, label: () => ['喂鱼', '嵌墙海水鱼缸'], act: () => {feedT = 7; flakes.visible = true; for (let i = 0; i < 40; i++) FL[i] = {x: AQ.x0 + .15 + rn() * .5, y: AQ.y1 - .05, z: -2.2 + rn() * 2.4, v: .05 + rn() * .08}; toast('撒了一点鱼食', '小丑鱼、蓝吊都游上来抢了'); emit('fish');}},
    {id: 'movie', x: 0, z: -12.6, r: 1.8, label: () => ['坐下看电影', '影音室 · 自动关窗帘、调暗灯光'], act: () => seat({kind: 'movie', x: 0, z: -12.75, dy: -.5, face: [0, 1], pitch: .05, out: [0, -11.6],
      on: () => {movieOn = true; if(standby)standby.visible=false; movieT = 0; scnPrev = scn; scn = 2; applyScene(); curGoal = 1; screenM.emissiveIntensity = 1;
        if (!movPick()) {toast('影音室', '《鹭岛风光》 · F 关掉起身'); }
        emit('movie');},
      off: () => {movieOn = false; if(standby)standby.visible=true; const U = window.xmUI; if (U && U._picker) U._picker.close(true); if (movBar) {movBar.close(); movBar = null;} movP.stop(true); screenM.emissiveMap = movT; screenM.emissiveIntensity = 0; scn = scnPrev; applyScene(); curGoal = 0;}})},
    {id: 'fridge', x: FRX, z: FRZ + .7, r: 1.4, label: () => ctx.grocery ? ['开冰箱', '放菜、取菜 · 拿瓶椰子水'] : ['开冰箱拿瓶饮料', '体力 +15'], act: () => {   // 玩法设计 12-04：买菜放冰箱（grocery.js）
      const drink = () => eat({n: '冰箱里的椰子水', id: 'home_fridge', st: 15, daily: 3, d: '双开门冰箱里冰着的椰子水', dailyMsg: '冰箱空了，明天阿姨会来补货'}, r => {fridgeT = 2.6; toast('冰箱里拿了瓶椰子水', '体力 +' + r.gain); emit('fridge');});
      if (ctx.grocery) ctx.grocery.fridge('dijing', {label: '拿瓶椰子水（体力 +15）', act: drink}); else drink();}},
    {id: 'coffee', x: CMX, z: CMZ, r: 1.3, label: () => ['做一杯拿铁', '体力 +10'], act: () => eat({n: '自己做的拿铁', id: 'home_latte', st: 10, daily: 3, d: '咖啡机现磨，打一层奶泡', dailyMsg: '咖啡豆磨完了，明天阿姨会带一包新豆子来'}, r => {puff(CMX, 1.1, CMZ + .1); toast('做了杯拿铁', '体力 +' + r.gain); emit('coffee');})},
    {id: 'jacuzzi', x: JX, z: JZ, r: 2.1, label: () => ['泡按摩池', '体力慢慢恢复'], act: () => seat({kind: 'jacuzzi', x: JX, z: JZ - .6, dy: -.35, face: [1, .4], pitch: 0, out: [JX - 1.9, JZ + .8], on: () => {toast('按摩池', '水温 38℃ · 气泡开到最大 · F 出来'); emit('jacuzzi');}})},
    {id: 'bed', x: BDX + 1.6, z: BDZ, r: 3.1, label: () => [ctx.game && ctx.game.isNight && ctx.game.isNight() ? '睡到天亮' : '睡个午觉（睡到傍晚）', '体力回满'], act: () => {
      const g = ctx.game; if (!g || !g.sleep) return;
      const s = g.sleep({lateTod: true}); if (!s.ok) {toast(s.msg); return;}             // 刚睡醒：只提示，不播过场
      const night = s.morning;
      cut({cls: 'dark', html: `<div class="big">Zzz…</div><div class="t2">${night ? '一觉睡到天亮' : '午觉睡到傍晚'}</div>`, dur: 3.4, mid: s.applyTod, end: () => {toast(night ? '早上好' : '睡醒了', `睡了 ${s.hours} 小时 · 体力回满了 · 窗外` + (night ? '天亮了' : '鹭江两岸的灯快亮了')); emit('sleep');}});}},
    {id: 'bath', x: TBX, z: TBZ, r: 2.3, label: () => ['泡个热水澡', '体力 +40 · 泡半个钟头'], act: () => use({n: '泡热水澡', st: 40, mins: 30, cd: 180, cdMsg: '热水器还在烧水，过一阵子再泡'}, r => cut({cls: 'dark', html: '<div class="big">♨</div><div class="t2">靠着落地窗泡澡，看着海</div>', dur: 3, end: () => {toast('泡完澡', '体力 +' + r.gain); emit('bath');}}))},
  ];
  if (UP) IA.push(...UP.IA);
  IA.push(...MORE);
  const nearPoolEdge = (lx, lz) => !inPool(lx, lz) && lx > px0 - 1.1 && lx < px0 && lz > pz0 + 1.8 && lz < pz1 - .4;

  // 主入口仍可直接按 F 上楼。车库独立于样板间的房产权限，不改变任何所有权。
  let cur = null, lobbyNear = false;
  const lift = skyLifts(ctx), at = L2W(dX, Math.max(hs,dZ)+6.3);
  const lobby = {f:1, y:gy, n:'1F 大堂'}, home = {f:NF, y:Yf, n:NF+'F 顶层住宅'};
  function enterHome() {
    const [x,z] = L2W(0,CZ1+1.2);
    Object.assign(P_(),{x,z,y:Yf,yaw:TH,pitch:0,air:false,vy:0,jT:0});
    toast('帝景苑 · '+home.n,'电梯门前按 F 下楼 · P 去空中车库');
  }
  function enterLobby() {
    ctx.teleport(...(hall?.landing||standPt),TH);
    Object.assign(P_(),{pitch:0,air:false,vy:0,jT:0});
    toast('帝景苑 · 大堂','湖滨南路 · 直行可回到室外');
  }
  function liftGo(dir) {
    const from = dir>0 ? lobby : (P_().y>Yf+U0-.8 ? {...home,f:NF+1,y:Yf+U0} : home);
    lift.ride({name:'帝景苑观光梯',at,theta:TH,from,to:dir>0?home:lobby,done:dir>0?enterHome:enterLobby});
  }
  makeSkyGarage(ctx,{L2W,W2L,theta:TH,stand:standPt,at,home,lobby,enterHome,enterLobby,
    nearLift:() => {
      if (st || fx || !P_()) return '';
      if (lobbyNear) return 'lobby';
      const p = P_(), [a,b] = W2L(p.x,p.z);
      return (cur?.id==='lift2' || (Math.abs(p.y-Yf)<1.6 && Math.hypot(a,b-CZ1)<2.4)) ? 'home' : '';
    }});

  // 生图建模 12-03（玩法内容与数值 6.2）：帝景苑没买的时候是样板间——能参观（坐电梯、开关灯和窗帘、看船模、看闹钟、望远镜、坐沙发看海），
  //   冰箱、做饭、影音室、电竞房、钢琴、泡澡、睡觉这些都提示「买下后可用」；买下后（ctx.homes.state().owned 里有 dijing）恢复正常；没有买房系统时照旧都能用
  const SHOW = new Set(['lift', 'lift2', 'lights', 'curtain', 'ship', 'clock', 'scope', 'sofa', 'shoe']);
  const owned = () => {try {return !ctx.homes || ctx.homes.state().owned.includes('dijing');} catch (e) {return true;}};
  const locked = o => !!o && !owned() && !SHOW.has(o.id);
  const LOCKTIP = '样板间 · 买下后可用（按 H 打开「房产」）';
  addEventListener('keydown', e => {
    if (!(ctx.getMode && ctx.getMode() === 'walk') || fx) return;
    if (st && st.kind === 'pc' && UP) {                        // 坐在电脑前：按键都给游戏，F / Esc 离开
      if (e.code === 'KeyF' || e.code === 'Escape') getUp(); else {UP.key(e.code, true); if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();}
      e.stopImmediatePropagation(); return;
    }
    if (st && st.kind === 'piano') {
      const m = /^Digit([1-8])$/.exec(e.code); if (m) {playKey(+m[1] - 1); ctx.miniGames?.pianoNote(+m[1]); e.stopImmediatePropagation(); return;}
      if (e.code === 'KeyP') {ctx.miniGames?.pianoEnd(); autoPlay(); toast('《茉莉花》', '江南民歌 · 琴键会跟着亮'); e.stopImmediatePropagation(); return;}
    }
    if (e.code === 'KeyE' && st && st.kind === 'movie') {movPick(); e.stopImmediatePropagation(); return;}          // 影音室：E 选片
    if (e.code === 'KeyE' && st && st.kind === 'ktv' && UP && UP.ktvOpen) {UP.ktvOpen(); e.stopImmediatePropagation(); return;}   // KTV：E 点歌
    if (e.code !== 'KeyF') return;
    if (st) {getUp(); e.stopImmediatePropagation(); return;}
    if (cur) {if (locked(cur)) toast('帝景苑样板间 · 买下后可用', '¥6000 · 按 H 打开「房产」买下，就能用冰箱、影音室、电竞房，还能在这儿过夜'); else cur.act(); e.stopImmediatePropagation(); return;}
    if (lobbyNear) {liftGo(1); e.stopImmediatePropagation();}
    else if(hall?.area(P_())==='desk'){hall.greet();e.stopImmediatePropagation();}
  }, true);
  addEventListener('keyup', e => {if (st && st.kind === 'pc' && UP) UP.key(e.code, false);}, true);
  (ctx.onWalk = ctx.onWalk || []).push(P => {
    if (fx && fx.hold) {P.x = fx.hold.x; P.y = fx.hold.y; P.z = fx.hold.z;}
    else if (hold) {P.x = hold.x; P.y = hold.y; P.z = hold.z;}
    else if (diveT >= 0) {const k = Math.min(1, diveT / .7), [ax, az] = dive0.a, [bx2, bz2] = dive0.b; const [x, z] = L2W(ax + (bx2 - ax) * k, az + (bz2 - az) * k); P.x = x; P.z = z; P.y = Yf + Math.sin(k * Math.PI) * .6 - PD * k * k;}
  });

  // =================== 每帧 ===================
  let TT = 0, poolTold = false;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q0 = new THREE.Quaternion(), V = new THREE.Vector3(), SV = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), EU = new THREE.Euler();
  const FISH = Array.from({length: NFISH}, () => ({ph: rn() * 6.283, sp: .25 + rn() * .35, y: AQ.y0 + .35 + rn() * (AQ.y1 - AQ.y0 - .6), z: 0}));
  ctx.onFrame = ctx.onFrame || [];
  ctx.onFrame.push(dt => {
    TT += dt; const P = P_();
    const lvl = P && P.y > Yf + U0 - .8 ? 1 : 0;
    if (UP) UP.frame(dt, P, lvl);
    causT.offset.x += dt * .03; causT.offset.y += dt * .018;
    susan.rotation.y += dt * .15;
    if (music) {rec.rotation.y += dt * 3.5; musicTick();}
    if (scn === 1 || scn === 3 || (ctx.getTod && ctx.getTod() === 'night')) poolLedM.emissive.setHSL((TT * .05) % 1, .8, .55); else poolLedM.emissive.set('#6fe0ff');
    // 窗帘
    curT += (curGoal - curT) * Math.min(1, dt * 1.2);
    for (const c of curtains) {c.m.position.x = c.open[0] + (c.cS[0] - c.open[0]) * curT; c.m.position.z = c.open[1] + (c.cS[1] - c.open[1]) * curT; const s = .12 + .88 * curT; if (c.alongX) c.m.scale.x = s; else c.m.scale.z = s;}
    // 鱼
    const tz0 = AQ.z0 + .3, tz1 = AQ.z1 - .3, tx = (AQ.x0 + AQ.x1) / 2;
    if (feedT > 0) feedT -= dt;
    for (let i = 0; i < NFISH; i++) {const f = FISH[i]; f.ph += dt * f.sp * (feedT > 0 ? 1.8 : 1);
      const zc = (tz0 + tz1) / 2 + Math.sin(f.ph) * (tz1 - tz0) / 2 * .95, zt = feedT > 0 ? -1 + (i % 5) * .4 + Math.sin(f.ph * 3) * .2 : zc;
      f.z = feedT > 0 ? f.z + (zt - f.z) * Math.min(1, dt * 2) : zc;
      const yt = feedT > 0 ? AQ.y1 - .22 - (i % 4) * .06 : AQ.y0 + .35 + ((i * .37) % 1) * (AQ.y1 - AQ.y0 - .6) + Math.sin(f.ph * 1.7) * .15; f.y += (yt - f.y) * Math.min(1, dt * 1.5);
      const xc = tx + Math.sin(f.ph * 2.3 + i) * .12, dir = (feedT > 0 ? zt - f.z : Math.cos(f.ph)) >= 0 ? 0 : Math.PI;
      Q.setFromEuler(EU.set(0, dir, 0)); fishB.setMatrixAt(i, M4.compose(V.set(xc, f.y, f.z), Q, S1));
      Q.setFromEuler(EU.set(0, dir + Math.sin(TT * 12 + i) * .4, 0)); fishT.setMatrixAt(i, M4.compose(V.set(xc, f.y, f.z - (dir ? -1 : 1) * .17), Q, S1));}
    fishB.instanceMatrix.needsUpdate = fishT.instanceMatrix.needsUpdate = true;
    if (flakes.visible) {for (let i = 0; i < FL.length; i++) {const f = FL[i]; f.y = Math.max(AQ.y0 + .14, f.y - f.v * dt); flakes.setMatrixAt(i, M4.compose(V.set(f.x, f.y, f.z), Q0, S1));} flakes.instanceMatrix.needsUpdate = true; if (feedT <= 0) flakes.visible = false;}
    // 冰箱门（双开）
    if (fridgeT > 0) {fridgeT -= dt; const k = fridgeT > 2 ? (2.6 - fridgeT) / .6 : fridgeT < .6 ? fridgeT / .6 : 1; fdoor.rotation.y = -k * 1.15; fdoor2.rotation.y = k * 1.15;} else fdoor.rotation.y = fdoor2.rotation.y = 0;
    // 按摩池气泡（坐进去开到最大）
    const jOn = st && st.kind === 'jacuzzi';
    for (let i = 0; i < 50; i++) {const b = BUB[i]; b.y += dt * (jOn ? .5 : .18); if (b.y > .6) {b.y = .3; b.a = rn() * 6.283; b.r = rn() * 1.1;} const s = (jOn ? 1.4 : .8) * (.5 + b.y);
      bubbles.setMatrixAt(i, M4.compose(V.set(JX + Math.cos(b.a) * b.r, b.y + .02, JZ + Math.sin(b.a) * b.r), Q0, SV.set(s, s * .5, s)));}
    bubbles.instanceMatrix.needsUpdate = true;
    if (jOn) rest(dt, 4); else if (st && (st.kind === 'sit' || st.kind === 'movie')) rest(dt, 1.2);
    // 热气、水花
    if (steamT > 0) {steamT -= dt; for (let i = 0; i < 24; i++) {const k = (TT * .5 + i / 24) % 1, s = .5 + k * 1.6; steam.setMatrixAt(i, M4.compose(V.set(steamAt[0] + Math.sin(i * 3 + TT) * .05 * k, steamAt[1] + k * .6, steamAt[2] + Math.cos(i * 2 + TT) * .05 * k), Q0, SV.set(s, s, s)));}
      steam.instanceMatrix.needsUpdate = true; steam.visible = true; steam.material.opacity = .3 * Math.min(1, steamT);} else steam.visible = false;
    if (movieOn) {movieT += dt; if (movP.item) {screenM.emissiveMap = movP.texture; movP.update(dt, 2);} else drawMovie(movieT);}
    // 钢琴：按键闪一下；自动弹的时候琴键跟着亮
    for (let i = keyFlash.length - 1; i >= 0; i--) {keyFlash[i].t -= dt; if (keyFlash[i].t <= 0) keyFlash.splice(i, 1);}
    if (autoT && AC) {const now = AC.currentTime; let t = autoT.start; for (const [d, l] of JASMINE) {if (now >= t && now < t + .18 && !keyFlash.some(q => q.i === d - 1)) keyFlash.push({i: d - 1, t: .2}); t += l * BEAT;} if (now > autoT.end) autoT = null;}
    if (keysEl.style.display !== 'none') keysEl.querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', keyFlash.some(q => q.i === i)));
    // 跳水
    if (diveT >= 0) {diveT += dt; if (diveT > .7) {diveT = -1; puff(dive0.b[0], -.1, dive0.b[1], 1.5); poolTold = true; toast('扑通！', '在泳池里游一会儿 · 从有扶手的那头台阶上岸');}}

    // ---- 全屏过场 ----
    if (fx) {fx.t += dt; const t = fx.t; if (!fx.hold && P) fx.hold = {x: P.x, y: P.y, z: P.z};
      ov.style.opacity = t < .45 ? t / .45 : t > fx.dur - .6 ? Math.max(0, (fx.dur - t) / .6) : 1; if (fx.upd) fx.upd(t, ov);
      if (!fx.done && t > (fx.midAt || fx.dur / 2)) {fx.done = true; if (fx.mid) fx.mid(); fx.hold = P ? {x: P.x, y: P.y, z: P.z} : null;}
      if (t >= fx.dur) {const e = fx.end; fx = null; ov.style.display = 'none'; if (e) e();}
      showPrompt(); return;}
    cur = null; lobbyNear = false;
    if (lift.busy) {showPrompt(); return;}
    if (!P || !(ctx.getMode && ctx.getMode() === 'walk')) {if (st && !(ctx.getMode && ctx.getMode() === 'walk')) getUp(); showPrompt(); return;}
    if (st) {if (st.hint) {const h = st.hint(); if (h) showPrompt('F', ...h); else showPrompt(); return;} const k = {piano: ['起身', '数字键 1-8 弹 · P 自动弹《茉莉花》'], scope: ['放下望远镜', '鼠标转方向'], jacuzzi: ['从按摩池出来', '体力慢慢恢复'], movie: ['关掉电影起身', (movP.item ? '正在放《' + movP.item.title + '》' : '正在放《鹭岛风光》') + ' · E 选片'], sit: ['起身', '']}[st.kind]; showPrompt('F', ...k); return;}
    if (P.y > Yf - 3 && P.y < Yf + UC) {
      const [lx, lz] = W2L(P.x, P.z), [fx_, fz_] = fwdL(P);
      let bd = 1e9;
      for (const o of IA) {if ((o.lv || 0) !== lvl) continue; const ddx = o.x - lx, ddz = o.z - lz, d = Math.hypot(ddx, ddz); if (d > o.r) continue; const dot = (ddx * fx_ + ddz * fz_) / (d || 1); if (d > .8 && dot < .25) continue; const sc = d - dot * .6; if (sc < bd) {bd = sc; cur = o;}}
      if (!cur && !lvl && diveT < 0 && nearPoolEdge(lx, lz) && fx_ > .3) cur = {label: () => ['跳进泳池', '水深 1.3 米'], act: () => {dive0 = {a: [lx, lz], b: [Math.min(px1 - 1, lx + 2.2), lz]}; diveT = 0; emit('dive');}};
      if (!lvl && inPool(lx, lz) && lz > pz0 + 1.6) {if (!poolTold && diveT < 0) {poolTold = true; toast('游泳池', '水深 1.3 米 · 从有扶手的那头台阶上岸');}} else if (!inPool(lx, lz)) poolTold = false;
      if (cur) {const [a, b] = cur.label(); showPrompt('F', a, locked(cur) ? LOCKTIP : b);} else showPrompt();
    } else if(hall){
      const zone=hall.area(P);
      if(zone==='lift'){lobbyNear=true;showPrompt('F','观光电梯 · '+NF+' 楼住宅','P 前往空中车库');}
      else if(zone==='desk')showPrompt('F','咨询礼宾管家','了解电梯和楼层');
      else if(zone==='door')showPrompt('W','穿过自动门 · 帝景苑大堂','前台两侧为观光梯');
      else showPrompt();
    } else if (Math.hypot(P.x - standPt[0], P.z - standPt[1]) < 6 && P.y < Yf - 50) {lobbyNear = true; showPrompt('F', `进帝景苑大堂 · 坐电梯上 ${NF} 楼`, '顶层整层大平层');}
    else showPrompt();
  });
  applyScene();
  return {Yf, NF, stand: standPt, L2W, W2L, IA, act: id => {const o = IA.find(q => q.id === id); if (o) o.act();}, getUp, refreshLighting: applyScene, U0, UC, stair: {SX, SZ}, UP, state: () => ({lvl: ctx.__P && ctx.__P.y > Yf + U0 - .8 ? 1 : 0, st: st && st.kind, scn: SCN[scn].n, curtain: curGoal, movieOn, music, fx: !!fx || !!lift.name?.startsWith('帝景苑')})};
}

// ---------- 鹭岛居民证（单机一期，总规划第五节「身份证（系统发）」） ----------
// · 游戏里的虚拟身份证。号码格式「鹭 2026 000123」（发证年份 + 存档里随机 6 位，生成后不再变）；不用真实身份证 18 位格式，证上也不放真实个人信息
// · 发证：新玩家捏完脸、起完名字保存后自动拍证件照 → 发证动画（卡片从下面滑上来 → 选性别（可不填）→ 盖章 →「欢迎成为鹭岛居民」）
//         老玩家第一次打开手机「证件」App，或者第一次保存外观时发证
// · 证件用 canvas 现场画（1024 × 646 横版）：浅蓝到奶白渐变底、白鹭 / 鼓浪屿 / 双子塔线稿底纹；照片、名字、性别、生日（注册那天的游戏日）、
//   住址（买了帝景苑写帝景苑某栋某室，没有写「暂住」）、号码、发证日期、装饰二维码、居民信用分和等级
// · 背面：信用分、等级阶梯、最近 10 条加分记录（听 taskpoint_done 事件，自己存一份在 xm.idcard.log）；「重新拍证件照」
// 存档 xm.idcard = {no 六位号码, year 发证年份, issued 发证日期, birth 注册那天是游戏第几天, photo 证件照 jpeg dataURL（≤ 60KB）,
//                   gender '男' | '女' | ''（不填）, sig 拍照时的外观, stale 外观换过还没重拍, log [{id, n, c, d 游戏第几天, t 日期}]}
// 信用分本身由 taskpoints.js 存在 xm.credit，这里只读
// 对外 ctx.idcard = {open(), close(), issued(), issue({anim}), present(reason) → Promise, retake(), state(), drawFront(cv), drawBack(cv)}
//   present(reason)：出示证件小动画「出示鹭岛居民证 ✓」约 1.5 秒（现在接在机场值机；以后邮轮登船、酒店入住也走这个）
const FONT = '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif';
const NUMF = '"Bahnschrift","DIN Alternate","Segoe UI",Arial,sans-serif';
const CW = 1024, CH = 646, PI = Math.PI;
const LV = [   // 居民信用分分档（任务点一期 60 个一共能拿 135 分）
  {min: 0, n: '新居民', c: ['#9cc4e4', '#5b8fbf'], d: '#3d6f9e'},
  {min: 10, n: '好邻居', c: ['#8edbb2', '#2f9e6e'], d: '#237a54'},
  {min: 40, n: '热心市民', c: ['#ffcf7a', '#ec8a2c'], d: '#b9601a'},
  {min: 90, n: '鹭岛之星', c: ['#ffa3c0', '#d8487c'], d: '#a8305c'},
];
export function levelOf(s) {let i = 0; LV.forEach((l, k) => {if (s >= l.min) i = k;}); return Object.assign({i, next: LV[i + 1] || null}, LV[i]);}

// ================= 画图小工具 =================
function rr(g, x, y, w, h, r) {g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();}
const font = (px, w = 400, f = FONT) => `${w} ${px}px ${f}`;
function fitText(g, t, maxW, px, w = 700, f = FONT) {let s = px; g.font = font(s, w, f); while (s > 12 && g.measureText(t).width > maxW) {s -= 1; g.font = font(s, w, f);} return s;}
function spaced(g, t, x, y, sp) {for (const ch of t) {g.fillText(ch, x, y); x += g.measureText(ch).width + sp;} return x;}
function spacedW(g, t, sp) {let w = 0; for (const ch of t) w += g.measureText(ch).width + sp; return w - sp;}
function rng(seed) {let a = 0; for (const ch of String(seed)) a = (a * 31 + ch.charCodeAt(0)) | 0; return () => {a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296;};}
const loadImg = url => new Promise(res => {if (!url) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = url;});

// ---- 底纹线稿：白鹭、双子塔、鼓浪屿、海浪 ----
function egret(g, x, y, s, flip = false) {   // 一只展翅飞的白鹭（头朝右）
  g.save(); g.translate(x, y); g.scale(flip ? -s : s, s);
  g.beginPath();
  g.moveTo(-46, 4); g.quadraticCurveTo(-6, 18, 28, 0);                          // 肚子
  g.moveTo(-46, 4); g.quadraticCurveTo(-14, -6, 22, -6);                        // 背
  g.moveTo(26, -2); g.bezierCurveTo(44, -10, 30, -28, 48, -34);                // S 形脖子
  g.quadraticCurveTo(56, -38, 62, -34); g.lineTo(88, -30); g.lineTo(62, -29); // 头和长嘴
  g.moveTo(-8, -4); g.bezierCurveTo(-18, -40, -52, -66, -86, -70);             // 近处的翅膀
  g.bezierCurveTo(-60, -48, -40, -30, -30, -6);
  g.moveTo(-60, -62); g.lineTo(-52, -50); g.moveTo(-72, -66); g.lineTo(-62, -54);   // 翅尖羽毛
  g.moveTo(6, -6); g.bezierCurveTo(10, -40, 30, -62, 56, -74);                  // 远处的翅膀
  g.bezierCurveTo(40, -50, 30, -30, 18, -6);
  g.moveTo(-44, 6); g.lineTo(-84, 14); g.moveTo(-44, 8); g.lineTo(-82, 20);    // 往后伸的腿
  g.stroke(); g.restore();
}
function towers(g, x, y, s) {   // 世茂海峡大厦（双子塔）：两座帆形塔冠的高楼
  g.save(); g.translate(x, y); g.scale(s, s);
  const one = (ox, w, h, peak, dir) => {   // dir 1：塔冠右边高；-1：左边高
    const hiX = dir > 0 ? ox + w : ox, loX = dir > 0 ? ox : ox + w;
    g.beginPath(); g.moveTo(loX, 0); g.lineTo(loX, -h); g.quadraticCurveTo((loX + hiX) / 2, -h - peak * .25, hiX, -h - peak); g.lineTo(hiX, 0); g.stroke();
    g.save(); g.lineWidth *= .45; g.beginPath(); for (let fy = -18; fy > -h + 10; fy -= 16) {g.moveTo(ox + 4, fy); g.lineTo(ox + w - 4, fy);} g.stroke(); g.restore();
  };
  one(0, 54, 240, 60, 1); one(70, 50, 214, 54, -1);
  g.beginPath(); g.moveTo(-18, 0); g.lineTo(138, 0); g.moveTo(-6, 0); g.lineTo(-6, -22); g.lineTo(130, -22); g.lineTo(130, 0); g.stroke();   // 裙楼
  g.restore();
}
function gulangyu(g, x, y, s) {   // 鼓浪屿：日光岩、亭子、八卦楼圆顶、树、小船
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath();
  g.moveTo(0, 0); g.quadraticCurveTo(30, -26, 60, -40); g.quadraticCurveTo(80, -96, 108, -112);          // 山
  g.quadraticCurveTo(122, -124, 134, -110); g.quadraticCurveTo(150, -92, 170, -70); g.quadraticCurveTo(200, -50, 236, -46);
  g.quadraticCurveTo(270, -36, 300, 0);
  g.moveTo(98, -112); g.lineTo(98, -134); g.lineTo(138, -134); g.lineTo(138, -112);                       // 日光岩上的亭子
  g.moveTo(92, -134); g.lineTo(118, -150); g.lineTo(144, -134);
  g.moveTo(186, -54); g.lineTo(186, -80); g.lineTo(240, -80); g.lineTo(240, -44);                          // 八卦楼
  g.moveTo(192, -80); g.arc(213, -80, 21, PI, 0); g.moveTo(213, -101); g.lineTo(213, -112);
  for (let i = 0; i < 4; i++) {g.moveTo(194 + i * 12, -76); g.lineTo(194 + i * 12, -58);}
  for (const [tx, ty] of [[40, -30], [64, -44], [262, -30]]) {g.moveTo(tx + 10, ty); g.arc(tx, ty, 10, 0, PI * 2);}   // 树
  g.moveTo(-40, 6); g.lineTo(340, 6);
  g.moveTo(320, 22); g.lineTo(360, 22); g.lineTo(352, 30); g.lineTo(326, 30); g.closePath(); g.moveTo(340, 22); g.lineTo(340, -2); g.lineTo(354, 16); g.lineTo(340, 16);   // 小帆船
  g.stroke(); g.restore();
}
function waves(g, y, amp, len, x0 = 0, x1 = CW, ph = 0) {g.beginPath(); for (let x = x0; x <= x1; x += 6) {const yy = y + Math.sin(x / len + ph) * amp; if (x === x0) g.moveTo(x, yy); else g.lineTo(x, yy);} g.stroke();}
function star(g, cx, cy, r, n = 5) {g.beginPath(); for (let i = 0; i < n * 2; i++) {const a = -PI / 2 + i * PI / n, rr2 = i % 2 ? r * .45 : r; g.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2);} g.closePath();}

// ---- 印章（单独一张画布：做旧的缺口不会抠到卡片） ----
export function makeStamp(r = 64) {
  const pad = 12, S = (r + pad) * 2, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'); g.translate(S / 2, S / 2); g.rotate(-.22);
  g.strokeStyle = g.fillStyle = '#d93a2b'; g.lineWidth = r * .09;
  g.beginPath(); g.arc(0, 0, r - g.lineWidth / 2, 0, PI * 2); g.stroke();
  g.lineWidth = r * .03; g.beginPath(); g.arc(0, 0, r * .8, 0, PI * 2); g.stroke();
  const t = '鹭岛居民登记处', n = t.length, a0 = -PI * .86, a1 = -PI * .14;
  g.font = font(Math.round(r * .2), 800); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < n; i++) {const a = a0 + (a1 - a0) * i / (n - 1); g.save(); g.rotate(a + PI / 2); g.fillText(t[i], 0, -r * .62); g.restore();}
  star(g, 0, -r * .02, r * .24); g.fill();
  g.font = font(Math.round(r * .2), 800); g.fillText('核 发', 0, r * .42);
  g.globalCompositeOperation = 'destination-out';   // 做旧：随机的小缺口
  const R = rng('stamp'); for (let i = 0; i < 70; i++) {g.globalAlpha = .25 + R() * .6; g.beginPath(); g.arc((R() - .5) * 2 * r, (R() - .5) * 2 * r, .6 + R() * 2.2, 0, PI * 2); g.fill();}
  return cv;
}
const STAMP_AT = {x: 286, y: 436, r: 64};   // 正面印章的位置：压在照片右下角

// ---- 装饰二维码（不是真二维码；联网后换成能扫的） ----
function fakeQR(g, x, y, size, seed) {
  const N = 25, m = size / N, R = rng(seed);
  g.fillStyle = '#fff'; rr(g, x - 12, y - 12, size + 24, size + 24, 16); g.fill();
  g.strokeStyle = '#a9cdea'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#17457d';
  const inF = (i, j) => (i < 8 && j < 8) || (i >= N - 8 && j < 8) || (i < 8 && j >= N - 8);
  const inLogo = (i, j) => i >= 10 && i <= 14 && j >= 10 && j <= 14;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (!inF(i, j) && !inLogo(i, j) && R() < .48) {rr(g, x + i * m + .4, y + j * m + .4, m - .8, m - .8, m * .25); g.fill();}
  const finder = (i, j) => {
    g.fillStyle = '#17457d'; rr(g, x + i * m, y + j * m, 7 * m, 7 * m, m * 1.6); g.fill();
    g.fillStyle = '#fff'; rr(g, x + (i + 1) * m, y + (j + 1) * m, 5 * m, 5 * m, m * 1.1); g.fill();
    g.fillStyle = '#17457d'; rr(g, x + (i + 2) * m, y + (j + 2) * m, 3 * m, 3 * m, m * .8); g.fill();
  };
  finder(0, 0); finder(N - 7, 0); finder(0, N - 7);
  g.fillStyle = '#2f86d0'; rr(g, x + 10.3 * m, y + 10.3 * m, 4.4 * m, 4.4 * m, m * 1.2); g.fill();   // 中间小标：「鹭」
  g.fillStyle = '#fff'; g.font = font(Math.round(m * 3.1), 800); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('鹭', x + 12.5 * m, y + 12.6 * m);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}

// ---- 卡片底：渐变、扭索纹、线稿、边框 ----
function cardBase(g, front) {
  g.clearRect(0, 0, CW, CH);
  g.save(); rr(g, 0, 0, CW, CH, 40); g.clip();
  const bg = g.createLinearGradient(0, 0, CW, CH); bg.addColorStop(0, '#bfe1f6'); bg.addColorStop(.48, '#e9f5fc'); bg.addColorStop(1, '#fff5df');
  g.fillStyle = bg; g.fillRect(0, 0, CW, CH);
  const glow = g.createRadialGradient(CW * .62, CH * .45, 20, CW * .62, CH * .45, 520); glow.addColorStop(0, 'rgba(255,255,255,.55)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glow; g.fillRect(0, 0, CW, CH);
  g.lineWidth = 1.4; g.strokeStyle = 'rgba(50,125,200,.075)';   // 扭索纹（证件防伪那种细波浪线）
  for (let i = 0; i < 19; i++) {g.beginPath(); for (let x = 0; x <= CW; x += 6) {const y = 14 + i * 34 + Math.sin(x / 64 + i * .7) * 11 + Math.sin(x / 19 + i) * 2.5; if (!x) g.moveTo(x, y); else g.lineTo(x, y);} g.stroke();}
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = 'rgba(28,92,158,.15)'; g.lineWidth = 3;
  if (front) {
    egret(g, 690, 104, .95); egret(g, 560, 66, .5, false);
    towers(g, 664, 500, 1.02);
    gulangyu(g, 352, 500, .95);
  } else {
    egret(g, 780, 108, 1.05, true); egret(g, 900, 70, .5, true);
    towers(g, 70, 560, .8); gulangyu(g, 600, 590, .9);
  }
  g.lineWidth = 2; g.strokeStyle = 'rgba(28,92,158,.1)'; waves(g, 488, 5, 40, 0, CW, 1); waves(g, 474, 4, 34, 0, CW, 2.3);
  g.restore();
}
function cardFrame(g) {
  g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.85)'; rr(g, 13, 13, CW - 26, CH - 26, 30); g.stroke();
  g.lineWidth = 4; g.strokeStyle = '#8cbfe6'; rr(g, 2, 2, CW - 4, CH - 4, 38); g.stroke();
}
function emblem(g, cx, cy, r) {   // 右上角徽标：蓝底圆章、白鹭剪影、「鹭」
  const gr = g.createLinearGradient(cx, cy - r, cx, cy + r); gr.addColorStop(0, '#4aa3e6'); gr.addColorStop(1, '#1c5aa6');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, PI * 2); g.fill();
  g.lineWidth = 3; g.strokeStyle = '#fff'; g.setLineDash([5, 5]); g.beginPath(); g.arc(cx, cy, r - 7, 0, PI * 2); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#fff'; g.font = font(Math.round(r * .95), 900); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('鹭', cx, cy + 2);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}
function lvPill(g, x, y, w, h, L, text) {
  const gr = g.createLinearGradient(x, y, x + w, y); gr.addColorStop(0, L.c[0]); gr.addColorStop(1, L.c[1]);
  g.fillStyle = 'rgba(0,30,70,.15)'; rr(g, x, y + 4, w, h, h / 2); g.fill();   // 玩具风：底下一道厚阴影
  g.fillStyle = gr; rr(g, x, y, w, h, h / 2); g.fill();
  g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.7)'; g.stroke();
  g.fillStyle = '#fff'; g.textBaseline = 'middle';
  for (let i = 0; i < 4; i++) {star(g, x + 30 + i * 24, y + h / 2, 10); g.globalAlpha = i <= L.i ? 1 : .35; g.fill(); g.globalAlpha = 1;}
  g.font = font(Math.round(h * .46), 800); g.fillText(text, x + 132, y + h / 2 + 1); g.textBaseline = 'alphabetic';
}

// ================= 正面 =================
export async function drawFront(cv, V, {stamp = true} = {}) {
  cv.width = CW; cv.height = CH; const g = cv.getContext('2d');
  const img = await loadImg(V.photo);
  cardBase(g, true);
  // 标题
  g.fillStyle = '#fff'; g.font = font(58, 900); g.fillText('鹭岛居民证', 63, 95);
  g.fillStyle = '#17457d'; g.fillText('鹭岛居民证', 60, 92);
  const tw = g.measureText('鹭岛居民证').width;
  g.fillStyle = '#4f80b3'; g.font = font(22, 600); g.fillText('厦门 · 1:1 玩具城市', 60 + tw + 22, 88);
  emblem(g, 946, 76, 44);
  g.strokeStyle = '#8fc0e6'; g.lineWidth = 2.5; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(60, 124); g.lineTo(880, 124); g.stroke(); g.setLineDash([]);
  // 照片
  const px = 60, py = 146, pw = 248, ph = 314;
  g.fillStyle = 'rgba(0,40,90,.16)'; rr(g, px - 8, py - 2, pw + 16, ph + 16, 20); g.fill();
  g.fillStyle = '#fff'; rr(g, px - 8, py - 8, pw + 16, ph + 16, 20); g.fill();
  g.save(); rr(g, px, py, pw, ph, 13); g.clip();
  g.fillStyle = '#d6ebf7'; g.fillRect(px, py, pw, ph);
  if (img) {const s = Math.max(pw / img.width, ph / img.height), iw = img.width * s, ih = img.height * s; g.drawImage(img, px + (pw - iw) / 2, py + (ph - ih) / 2, iw, ih);}
  else {g.fillStyle = '#a9c9e2'; g.beginPath(); g.arc(px + pw / 2, py + 130, 58, 0, PI * 2); g.fill(); g.beginPath(); g.ellipse(px + pw / 2, py + ph + 10, 110, 120, 0, PI, 0); g.fill();}
  g.restore();
  if (V.title) {   // 主线通关后的称号，压在照片下边（生图建模 12-17）
    g.fillStyle = '#e8842c'; rr(g, px - 4, py + ph - 46, pw + 8, 46, 12); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; fitText(g, V.title, pw * .6, 27, 800); g.fillText(V.title, px + pw * .33, py + ph - 14); g.textAlign = 'left';
  }
  // 字段
  const x0 = 352, lab = (t, x, y) => {g.fillStyle = '#6b93ba'; g.font = font(21, 600); g.fillText(t, x, y);};
  const val = (t, x, y, px2, maxW, w = 700) => {g.fillStyle = '#12304f'; fitText(g, t, maxW, px2, w); g.fillText(t, x, y);};
  lab('姓名', x0, 168); val(V.name, x0, 214, 44, 420, 800);
  lab('性别', x0, 260); val(V.gender || '未填', x0, 298, 30, 140);
  lab('生日', x0 + 170, 260); val(`鹭岛第 ${V.birth} 天`, x0 + 170, 298, 30, 260);
  lab('住址', x0, 344); val(V.addr, x0, 382, 28, 430, 600);
  lvPill(g, x0 + 4, 408, 420, 54, V.lv, `居民信用分 ${V.credit} · ${V.lv.n}`);
  // 右栏：二维码、有效期
  fakeQR(g, 820, 152, 146, 'idc' + V.no);
  g.fillStyle = '#4f80b3'; g.font = font(16, 600); g.textAlign = 'center'; g.fillText('联网后可扫码加好友', 893, 336); g.textAlign = 'left';
  lab('有效期限', 812, 384); g.fillStyle = '#12304f'; g.font = font(26, 700); g.fillText('长期有效', 812, 418);
  // 底部号码带
  g.save(); rr(g, 0, 0, CW, CH, 40); g.clip();
  g.beginPath(); g.moveTo(0, 498); for (let x = 0; x <= CW; x += 8) g.lineTo(x, 494 + Math.sin(x / 58) * 6); g.lineTo(CW, CH); g.lineTo(0, CH); g.closePath();
  const bd = g.createLinearGradient(0, 490, CW, CH); bd.addColorStop(0, '#1c56a0'); bd.addColorStop(1, '#2f8bd6'); g.fillStyle = bd; g.fill();
  g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 2; waves(g, 560, 5, 44, 0, CW, .5); waves(g, 620, 4, 36, 0, CW, 2);
  g.restore();
  g.fillStyle = 'rgba(255,255,255,.75)'; g.font = font(20, 600); g.fillText('居民号码', 62, 546);
  g.fillStyle = '#fff'; g.font = font(48, 800); let nx = spaced(g, '鹭', 60, 604, 0) + 18;
  g.font = font(52, 700, NUMF); nx = spaced(g, String(V.year), nx, 604, 4) + 22; spaced(g, V.no, nx, 604, 6);
  g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.75)'; g.font = font(20, 600); g.fillText('发证日期', 962, 546);
  g.fillStyle = '#fff'; g.font = font(34, 700, NUMF); g.fillText(V.issued, 962, 600); g.textAlign = 'left';
  cardFrame(g);
  if (stamp) {const s = makeStamp(STAMP_AT.r); g.drawImage(s, STAMP_AT.x - s.width / 2, STAMP_AT.y - s.height / 2);}
  return cv;
}

// ================= 背面 =================
export async function drawBack(cv, V) {
  cv.width = CW; cv.height = CH; const g = cv.getContext('2d');
  cardBase(g, false);
  g.fillStyle = '#fff'; g.font = font(46, 900); g.fillText('居民信用分', 63, 89); g.fillStyle = '#17457d'; g.fillText('居民信用分', 60, 86);
  g.fillStyle = '#4f80b3'; g.font = font(20, 600); g.fillText(`鹭岛居民证 · 背面 · ${V.yno}`, 60 + g.measureText('居民信用分').width * 46 / 20 + 22, 82);
  emblem(g, 946, 72, 38);
  // 左：分数、等级、进度、阶梯
  const L = V.lv;
  g.fillStyle = 'rgba(255,255,255,.78)'; rr(g, 48, 122, 392, 432, 26); g.fill(); g.lineWidth = 3; g.strokeStyle = '#cfe4f5'; g.stroke();
  g.textAlign = 'center'; g.fillStyle = L.d; g.font = font(118, 800, NUMF); g.fillText(String(V.credit), 244, 262);
  g.fillStyle = '#6b93ba'; g.font = font(20, 600); g.fillText('居民信用分', 244, 296);
  g.textAlign = 'left'; lvPill(g, 84, 316, 320, 50, L, L.n);
  const nx = L.next, p = nx ? Math.max(0, Math.min(1, (V.credit - L.min) / (nx.min - L.min))) : 1;
  g.fillStyle = '#dbe9f5'; rr(g, 84, 392, 320, 16, 8); g.fill();
  if (p > 0) {const pg = g.createLinearGradient(84, 0, 404, 0); pg.addColorStop(0, L.c[0]); pg.addColorStop(1, L.c[1]); g.fillStyle = pg; rr(g, 84, 392, Math.max(16, 320 * p), 16, 8); g.fill();}
  g.fillStyle = '#3d5f80'; g.font = font(19, 600); g.textAlign = 'center';
  g.fillText(nx ? `再得 ${nx.min - V.credit} 分，升为「${nx.n}」` : '已经是最高等级「鹭岛之星」', 244, 436);
  LV.forEach((l, i) => {   // 等级阶梯
    const x = 74 + i * 86, on = i === L.i, got = i <= L.i;
    g.fillStyle = on ? l.c[1] : got ? l.c[0] : '#e6eef6'; rr(g, x, 462, 76, 66, 14); g.fill();
    g.fillStyle = got ? '#fff' : '#8aa5bf'; g.font = font(l.n.length > 3 ? 16 : 18, 800); g.fillText(l.n, x + 38, 490);
    g.font = font(15, 600, NUMF); g.fillText(`${l.min}+`, x + 38, 514);
  });
  g.textAlign = 'left';
  // 右：最近加分
  const rx = 462, ry = 122, rw = 514;
  g.fillStyle = 'rgba(255,255,255,.78)'; rr(g, rx, ry, rw, 432, 26); g.fill(); g.lineWidth = 3; g.strokeStyle = '#cfe4f5'; g.stroke();
  g.fillStyle = '#17457d'; g.font = font(24, 800); g.fillText('最近加分', rx + 26, ry + 44);
  g.fillStyle = '#6b93ba'; g.font = font(17, 600); g.textAlign = 'right'; g.fillText('最近 10 条', rx + rw - 26, ry + 43); g.textAlign = 'left';
  const rows = (V.log || []).slice(0, 10);
  if (!rows.length) {
    g.fillStyle = '#6f8aa5'; g.font = font(20, 600); g.textAlign = 'center';
    g.fillText('还没有加分记录', rx + rw / 2, ry + 200);
    g.font = font(17, 500); g.fillText('城里头顶有「！」的人需要帮忙', rx + rw / 2, ry + 236); g.fillText('完成任务点就能加居民信用分', rx + rw / 2, ry + 262);
    g.textAlign = 'left';
  }
  rows.forEach((o, i) => {
    const y = ry + 62 + i * 36;
    if (i % 2 === 0) {g.fillStyle = 'rgba(207,228,245,.45)'; rr(g, rx + 14, y, rw - 28, 34, 10); g.fill();}
    g.fillStyle = '#2f9e6e'; g.font = font(20, 800, NUMF); g.fillText(`+${o.c}`, rx + 28, y + 24);
    g.fillStyle = '#12304f'; fitText(g, o.n || o.id, 280, 18, 600); g.fillText(o.n || o.id, rx + 84, y + 24);
    g.fillStyle = '#7a95b0'; g.font = font(15, 500); g.textAlign = 'right'; g.fillText(`第 ${o.d} 天${o.t ? ' · ' + o.t.slice(5) : ''}`, rx + rw - 28, y + 23); g.textAlign = 'left';
  });
  g.fillStyle = '#4f6f90'; g.font = font(17, 500); g.textAlign = 'center';
  g.fillText('做城里的任务点能加居民信用分 · 以后用来解锁更好的工作和房子 · 本证仅在鹭岛（游戏里）使用', CW / 2, 600);
  g.textAlign = 'left';
  cardFrame(g);
  return cv;
}

// ================= 样式（只在这里注入，不动 ui.css） =================
const CSS = `
.xidc-ov{position:fixed;inset:0;z-index:9400;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(10,30,58,.6);backdrop-filter:blur(5px);font-family:${FONT};opacity:0;transition:opacity .25s;user-select:none}
.xidc-ov.on{opacity:1}
.xidc-hd{color:#fff;font-size:26px;font-weight:800;letter-spacing:2px;margin-bottom:18px;text-shadow:0 2px 8px rgba(0,0,0,.35);min-height:34px;text-align:center}
.xidc-hd small{display:block;font-size:15px;font-weight:500;letter-spacing:0;opacity:.85;margin-top:4px}
.xidc-card{position:relative;width:min(86vw,780px,calc((100vh - 230px) * 1.585));aspect-ratio:1024/646;perspective:1800px;cursor:pointer}
.xidc-in{position:absolute;inset:0;transition:transform .75s cubic-bezier(.3,1.25,.45,1);transform-style:preserve-3d}
.xidc-in.flip{transform:rotateY(180deg)}
.xidc-in canvas{position:absolute;inset:0;width:100%;height:100%;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:3.9%/6.2%;box-shadow:0 22px 48px rgba(0,18,48,.5),0 6px 0 rgba(20,70,130,.35)}
.xidc-in canvas.bk{transform:rotateY(180deg)}
.xidc-card.rise{animation:xidcRise .95s cubic-bezier(.18,1.2,.4,1) both}
.xidc-card.thump{animation:xidcThump .32s ease-out}
@keyframes xidcRise{from{transform:translateY(85vh) rotate(-8deg) scale(.9)}to{transform:none}}
@keyframes xidcThump{35%{transform:scale(.965) translateY(6px)}}
.xidc-stamp{position:absolute;z-index:3;pointer-events:none;left:${(STAMP_AT.x - STAMP_AT.r - 12) / CW * 100}%;top:${(STAMP_AT.y - STAMP_AT.r - 12) / CH * 100}%;width:${(STAMP_AT.r + 12) * 2 / CW * 100}%;animation:xidcStamp .42s cubic-bezier(.55,0,.85,.35) both}
@keyframes xidcStamp{0%{transform:scale(2.8) rotate(-28deg);opacity:0}60%{opacity:1}100%{transform:none;opacity:1}}
.xidc-flash{position:fixed;inset:0;z-index:9500;background:#fff;pointer-events:none;animation:xidcFlash .7s ease-out forwards}
@keyframes xidcFlash{from{opacity:.95}to{opacity:0}}
.xidc-bar{margin-top:24px;display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap;min-height:46px}
.xidc-bar button{font:700 17px ${FONT};padding:11px 22px;border-radius:999px;border:0;background:#fff;color:#17457d;box-shadow:0 4px 0 #8fb8dc;cursor:pointer;transition:transform .1s}
.xidc-bar button:hover{transform:translateY(-2px)}
.xidc-bar button:active{transform:translateY(2px);box-shadow:0 2px 0 #8fb8dc}
.xidc-bar button.go{background:linear-gradient(#ffa25c,#f07a2c);color:#fff;box-shadow:0 4px 0 #b9541a}
.xidc-bar button.hot{background:linear-gradient(#5fb6f2,#2f86d0);color:#fff;box-shadow:0 4px 0 #1c5aa6}
.xidc-bar .tip{color:#d9ebff;font-size:15px}
.xidc-bar .lab{color:#fff;font-size:17px;font-weight:700;margin-right:4px}
.xidc-x{position:absolute;top:20px;right:24px;width:42px;height:42px;border-radius:50%;border:0;background:rgba(255,255,255,.18);color:#fff;font-size:22px;cursor:pointer}
.xidc-wel{position:absolute;left:50%;top:-8%;transform:translate(-50%,-50%);z-index:4;white-space:nowrap;padding:12px 30px;border-radius:999px;background:linear-gradient(#ffcf5c,#ff9a3d);color:#fff;font-size:30px;font-weight:900;letter-spacing:3px;text-shadow:0 2px 0 #c4621a;box-shadow:0 6px 0 #c4621a,0 12px 30px rgba(0,0,0,.3);animation:xidcPop .5s cubic-bezier(.3,1.6,.5,1) both}
@keyframes xidcPop{from{transform:translate(-50%,-50%) scale(.3);opacity:0}to{transform:translate(-50%,-50%) scale(1);opacity:1}}
.xidc-pr{position:fixed;left:50%;top:30%;z-index:9300;display:flex;align-items:center;gap:16px;padding:12px 24px 12px 12px;border-radius:20px;background:rgba(255,255,255,.97);box-shadow:0 10px 30px rgba(0,25,60,.35),0 4px 0 #9cc3e3;font-family:${FONT};pointer-events:none;animation:xidcPr 1.5s ease both}
.xidc-pr img{width:156px;border-radius:9px;box-shadow:0 4px 12px rgba(0,30,70,.3);animation:xidcShow .55s cubic-bezier(.3,1.3,.5,1) both;transform-origin:left center}
.xidc-pr b{display:block;font-size:21px;font-weight:900;color:#17457d}
.xidc-pr b i{display:inline-block;font-style:normal;color:#22a06b;margin-left:4px;animation:xidcPop2 .4s .45s cubic-bezier(.3,1.8,.5,1) both}
.xidc-pr small{display:block;margin-top:4px;font-size:14px;color:#5d7a99}
@keyframes xidcPr{0%{opacity:0;transform:translate(-50%,26px) scale(.92)}14%{opacity:1;transform:translate(-50%,0) scale(1)}82%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,-12px)}}
@keyframes xidcShow{from{transform:perspective(500px) rotateY(75deg);opacity:0}to{transform:none;opacity:1}}
@keyframes xidcPop2{from{transform:scale(0)}to{transform:scale(1)}}
`;

// ================= 模块 =================
export function makeIdCard(ctx) {
  const rd = k => {try {return JSON.parse(localStorage.getItem(k));} catch (e) {return null;}};
  const wr = (k, v) => {try {localStorage.setItem(k, JSON.stringify(v)); return true;} catch (e) {console.error('居民证存档', e); return false;}};
  const p2 = n => String(n).padStart(2, '0');
  const today = () => {const d = new Date(); return `${d.getFullYear()}.${p2(d.getMonth() + 1)}.${p2(d.getDate())}`;};
  const gameDay = () => {try {return ctx.game && ctx.game.day ? ctx.game.day() + 1 : 1;} catch (e) {return 1;}};
  const toast = (a, b) => {try {ctx.toast && ctx.toast(a, b);} catch (e) {}};
  if (!document.getElementById('xidc-css')) {const s = document.createElement('style'); s.id = 'xidc-css'; s.textContent = CSS; document.head.appendChild(s);}

  const C = Object.assign({log: []}, rd('xm.idcard') || {}); if (!Array.isArray(C.log)) C.log = [];
  let thumb = null;   // 出示证件用的小图缓存
  const save = () => {thumb = null; wr('xm.idcard', C);};
  const issued = () => !!C.no;
  const credit = () => +rd('xm.credit') || 0;
  const name = () => {const A = ctx.avatar, p = A && A.profile ? A.profile() : rd('xm.profile') || {}; return (p && p.name) || '鹭岛居民';};
  const sig = () => {try {return ctx.avatar ? JSON.stringify(ctx.avatar.get()) : '';} catch (e) {return '';}};
  function addr() {   // 买了帝景苑：帝景苑某栋某室（栋、室按号码定，不会变）；没有：暂住（住着别的家就写在后面）
    const H = rd('xm.homes') || {}, owned = H.owned || [], n = parseInt(C.no || '1', 10) || 1;
    if (owned.includes('dijing')) return `鹭江道 帝景苑 ${1 + n % 3} 栋 ${30 + n % 3}01 室`;
    const cur = H.cur && ctx.homes && ctx.homes.byId ? ctx.homes.byId(H.cur) : null;
    return cur ? `暂住 · ${cur.n.replace(/（.*?）/g, '')}` : '暂住';
  }
  const view = () => ({name: name(), gender: C.gender || '', birth: C.birth || 1, addr: addr(), no: C.no || '000000', year: C.year || new Date().getFullYear(),
    yno: `鹭 ${C.year || ''} ${C.no || ''}`, issued: C.issued || today(), credit: credit(), lv: levelOf(credit()), photo: C.photo || null, log: C.log, title: ctx.story?.title?.() || ''});

  // ---- 证件照：正脸半身，压成 jpeg，≤ 60KB ----
  function takePhoto() {
    const A = ctx.avatar; if (!A || !A.snapshot) return null;
    let url = null;
    for (const [w, h, q] of [[360, 456, .9], [360, 456, .8], [320, 405, .72], [280, 355, .62]]) {
      url = A.snapshot({w, h, bg: '#d6ebf7', frame: 'bust', type: 'image/jpeg', quality: q});
      if (!url || url.length * .75 <= 60 * 1024) break;
    }
    return url;
  }
  function issueData() {
    C.no = String(1 + Math.floor(Math.random() * 999999)).padStart(6, '0');
    C.year = new Date().getFullYear(); C.issued = today(); C.birth = gameDay();
    C.photo = takePhoto(); C.sig = sig(); C.stale = false; C.gender = C.gender || '';
    save();
    console.log(`鹭岛居民证：发证 鹭 ${C.year} ${C.no}，照片 ${C.photo ? Math.round(C.photo.length * .75 / 1024) : 0}KB`);
  }

  // ---- 遮罩层：开着时游戏不接键、暂停弹窗 ----
  let ov = null, onKey = null;
  function mkOverlay() {
    closeOv();
    if (document.pointerLockElement) document.exitPointerLock();
    ov = document.createElement('div'); ov.className = 'xidc-ov'; document.body.appendChild(ov);
    requestAnimationFrame(() => ov && ov.classList.add('on'));
    if (window.xmUI && xmUI.hold) xmUI.hold('idcard');
    if (ctx.panelMode) ctx.panelMode('idcard', true);
    return ov;
  }
  function closeOv() {
    if (!ov) return; const o = ov; ov = null; o.classList.remove('on'); setTimeout(() => o.remove(), 260);
    if (onKey) {removeEventListener('keydown', onKey, true); onKey = null;}
    if (window.xmUI && xmUI.release) xmUI.release('idcard');
    if (ctx.panelMode) ctx.panelMode('idcard', false);
  }
  const keys = f => {onKey = e => {e.stopImmediatePropagation(); f(e);}; addEventListener('keydown', onKey, true);};
  const cardEl = () => `<div class="xidc-card"><div class="xidc-in"><canvas class="ft"></canvas><canvas class="bk"></canvas></div></div>`;

  // ---- 发证（带动画） ----
  let issuing = null;
  function issue({anim = true} = {}) {
    if (issuing) return issuing;
    if (!issued()) issueData();
    if (!anim) return Promise.resolve(true);
    return issuing = new Promise(res => {
      const o = mkOverlay();
      o.innerHTML = `<div class="xidc-hd">咔嚓！证件照拍好了<small>鹭岛居民证正在制作……</small></div>${cardEl()}<div class="xidc-bar"></div>`;
      const fl = document.createElement('div'); fl.className = 'xidc-flash'; document.body.appendChild(fl); setTimeout(() => fl.remove(), 800);
      const hd = o.querySelector('.xidc-hd'), card = o.querySelector('.xidc-card'), ft = o.querySelector('canvas.ft'), bar = o.querySelector('.xidc-bar');
      o.querySelector('canvas.bk').style.display = 'none';
      let step = 0;
      const finish = () => {closeOv(); issuing = null; toast('鹭岛居民证收好了', '手机里的「证件」App 随时能看 · 坐飞机要出示'); res(true);};
      keys(e => {if (step === 2 && (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space')) {e.preventDefault(); finish();}});
      drawFront(ft, view(), {stamp: false}).then(() => {
        card.classList.add('rise');
        setTimeout(() => {
          if (!ov) return;
          hd.innerHTML = `${view().name}，你的鹭岛居民证<small>号码 鹭 ${C.year} ${C.no} · 性别可以不填</small>`;
          bar.innerHTML = `<span class="lab">性别</span><button data-g="男">男</button><button data-g="女">女</button><button data-g="">不填</button>`;
          step = 1;
        }, 950);
      });
      bar.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (step === 1 && b.dataset.g !== undefined) {
          step = 1.5; C.gender = b.dataset.g; save(); bar.innerHTML = '';
          drawFront(ft, view(), {stamp: false}).then(() => {
            const st = makeStamp(STAMP_AT.r); st.className = 'xidc-stamp'; card.appendChild(st);
            setTimeout(() => {
              card.classList.remove('rise'); card.classList.add('thump');
              drawFront(ft, view(), {stamp: true}).then(() => st.remove());
              setTimeout(() => {
                if (!ov) return;
                const w = document.createElement('div'); w.className = 'xidc-wel'; w.textContent = '欢迎成为鹭岛居民！'; card.appendChild(w);
                hd.innerHTML = `&nbsp;<small>&nbsp;</small>`;
                bar.innerHTML = `<button class="go" data-k="ok">收好证件</button>`; step = 2;
              }, 380);
            }, 420);
          });
        } else if (step === 2 && b.dataset.k === 'ok') finish();
      });
    });
  }

  // ---- 证件 App：看证件，点一下翻面 ----
  let vw = null;   // {ft, bk, inn, bar, back}
  async function redraw() {if (!vw) return; const V = view(); await Promise.all([drawFront(vw.ft, V), drawBack(vw.bk, V)]);}
  function renderBar() {
    if (!vw) return;
    vw.bar.innerHTML = vw.back
      ? `<button class="${C.stale ? 'hot' : ''}" data-k="retake">📷 重新拍证件照</button><button data-k="flip">翻回正面</button><button class="go" data-k="close">收好</button>`
      : `<span class="tip">点卡片翻到背面看信用分明细</span>${C.stale ? '<button class="hot" data-k="retake">📷 形象换了，重新拍证件照</button>' : ''}<button class="go" data-k="close">收好</button>`;
  }
  function open() {
    if (!issued()) return issue({anim: true});
    const o = mkOverlay();
    o.innerHTML = `<button class="xidc-x" data-k="close" title="收好（Esc）">✕</button><div class="xidc-hd">鹭岛居民证<small>鹭 ${C.year} ${C.no}</small></div>${cardEl()}<div class="xidc-bar"></div>`;
    vw = {ft: o.querySelector('canvas.ft'), bk: o.querySelector('canvas.bk'), inn: o.querySelector('.xidc-in'), bar: o.querySelector('.xidc-bar'), back: false};
    renderBar(); redraw();
    const flip = () => {vw.back = !vw.back; vw.inn.classList.toggle('flip', vw.back); renderBar();};
    o.querySelector('.xidc-card').addEventListener('click', flip);
    o.addEventListener('click', e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      if (b.dataset.k === 'close') close();
      else if (b.dataset.k === 'flip') flip();
      else if (b.dataset.k === 'retake') {
        b.disabled = true;
        const fl = document.createElement('div'); fl.className = 'xidc-flash'; document.body.appendChild(fl); setTimeout(() => fl.remove(), 800);
        retake(); if (vw.back) flip(); else renderBar();
        toast('证件照换好了', '号码不变');
      }
    });
    keys(e => {if (e.code === 'Escape' || e.code === 'Tab') {e.preventDefault(); close();} else if (e.code === 'Space' || e.code === 'KeyF') {e.preventDefault(); flip();}});
    return Promise.resolve(true);
  }
  function close() {vw = null; closeOv();}
  function retake() {if (!issued()) return false; const p = takePhoto(); if (!p) return false; C.photo = p; C.sig = sig(); C.stale = false; save(); redraw(); return true;}

  // ---- 出示证件：小动画约 1.5 秒 ----
  async function thumbURL() {
    if (thumb) return thumb;
    const cv = document.createElement('canvas'); await drawFront(cv, view());
    const s = document.createElement('canvas'); s.width = 320; s.height = Math.round(320 * CH / CW);
    const g = s.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, s.width, s.height);
    return thumb = s.toDataURL('image/png');
  }
  async function present(reason = '') {
    try {
      if (!issued()) {issue({anim: false}); toast('已为你办好鹭岛居民证', '手机「证件」App 能看，性别可以以后再填');}
      const url = await thumbURL();
      const el = document.createElement('div'); el.className = 'xidc-pr';
      el.innerHTML = `<img src="${url}" alt=""><div><b>出示鹭岛居民证<i>✓</i></b><small>${String(reason || '核验通过').replace(/[&<>"]/g, '')}</small></div>`;
      document.body.appendChild(el);
      await new Promise(r => setTimeout(r, 1500)); el.remove();
    } catch (e) {console.error('出示居民证', e);}
    return true;
  }

  // ---- 事件 ----
  const waitFree = f => {const iv = setInterval(() => {if (document.getElementById('xcc')) return; clearInterval(iv); setTimeout(f, 650);}, 200);};
  if (ctx.on) {
    ctx.on('avatar', () => {   // 保存外观：还没证就发证（新玩家开局、老玩家第一次保存）；有证就标记「照片可以重拍」
      if (!issued()) {waitFree(() => {if (!issued() && !issuing) issue({anim: true});}); return;}
      if (C.sig !== sig()) {C.stale = true; save(); setTimeout(() => toast('形象换了', '手机「证件」App 里可以重新拍证件照'), 2600);}
    });
    ctx.on('profile', () => {thumb = null;});
    ctx.on('contact_done', d => {if (!d?.credit) return; C.log.unshift({id: d.id, n: d.n, c: d.credit, d: gameDay(), t: today()}); if (C.log.length > 30) C.log.length = 30; save(); if (vw) redraw();});   // 会找你的人
    ctx.on('taskpoint_done', d => {   // 居民信用分加分记录（分数本身 taskpoints.js 存 xm.credit）
      const c = +(d && d.credit) || 0; if (!c) return;
      const P = ctx.taskpoints && ctx.taskpoints.list ? ctx.taskpoints.list.find(p => p.id === d.id) : null;
      C.log.unshift({id: d.id, n: P ? P.n : String(d.id), c, d: gameDay(), t: today()}); if (C.log.length > 30) C.log.length = 30;
      save(); if (vw) redraw();
    });
  }
  console.log(`鹭岛居民证：${issued() ? `鹭 ${C.year} ${C.no}` : '还没发证'}，信用分 ${credit()}`);
  return ctx.idcard = {open, close, issued, issue, present, retake, levelOf, state: () => Object.assign({}, C, {photo: C.photo ? C.photo.length : 0}),
    drawFront: (cv, o) => drawFront(cv, view(), o), drawBack: cv => drawBack(cv, view())};
}

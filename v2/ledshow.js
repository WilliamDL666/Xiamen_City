// 双子塔夜景 LED 大屏（UI设计；第一版 v=346，第二轮 v=352，第三轮按用户意见改「真」）
// 依据：世茂海峡大厦本来就有楼体 LED 灯光秀。厦门市住房和建设局 2025 年春节发布的节目单（厦门本地宝转载）共六段：
//   宇宙星空、白海豚、蝴蝶与三角梅凤凰木、闽南花砖翻转、琴音音符、「你好，厦门」文字；春节元宵每晚 17:20—22:00 播。
// 第三轮（用户：第二轮太假）：
//   · 每座塔各播各的整幅画面，不再两塔拼接（画布左半给 A 塔、右半给 B 塔，按塔分，不按屏幕左右分）；
//   · 画面不出楼身：所有东西都画在本塔的画面范围里，立体感只靠楼面上的透视盒子、纵深和阴影，没有飞出塔外；
//   · 颜色收敛：暗底、局部发光，留大片暗楼面；节目之间有暗场；landmarks.js 着色器把画面做成幕墙上的灯条（楼板、竖梃处暗）；光晕很弱。
// 投影仍是顺着镜头方向（从哪看都是正的，没有接缝）。播出时段：游戏时间 17:20—22:00，或画面切到「夜晚」。
// 以后加节目：往 PROG 里加 {id, n, dur, glow, draw(t, i, H)}（i：0 = A 塔、1 = B 塔；画面坐标宽 192、高 H）；加宣传：往 LED_ADS 里加。

export const LED_ADS = [
  {t: '世茂商场', s: '今日抓娃娃', art: 'claw', c: '#ff9a5c'},
  {t: '鹭约车', s: '开车接单赚钱', art: 'car', c: '#f5b84a'},
  {t: '沙茶面', s: '中山路一碗好味道', art: 'bowl', c: '#ff8a5c'},
  {t: '集印章', s: '景点打卡送奖励', art: 'stamp', c: '#f07a8a'},
];
export const LED_HOURS = [17 * 60 + 20, 22 * 60];
export const LED_SPOT = {name: '双子塔灯光秀观景点', x: 300, z: 748};

const CW = 384, CH = 768, W = CW / 2;          // 每座塔一块：宽 192
const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const rnd = s => {const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x);};
const FONT = '"Microsoft YaHei","PingFang SC","SimHei",sans-serif';
const BOXLINE = /[?&]ledbox\b/.test(location.search);   // 透视盒子的框线：默认不画

function festival(d = new Date()) {
  const y = d.getFullYear(), md = (d.getMonth() + 1) * 100 + d.getDate(), day = s => {const [m, dd] = s.split('-').map(Number); return new Date(y, m - 1, dd);};
  const near = (s, a, b) => {const t = day(s); return d >= new Date(t - a * 864e5) && d <= new Date(+t + b * 864e5);};
  const SF = {2026: '02-17', 2027: '02-06', 2028: '01-26', 2029: '02-13', 2030: '02-03'}, YX = {2026: '03-03', 2027: '02-20', 2028: '02-09', 2029: '02-27', 2030: '02-17'}, ZQ = {2026: '09-25', 2027: '09-15', 2028: '10-03', 2029: '09-22', 2030: '09-12'};
  if (SF[y] && near(SF[y], 7, 6)) return ['新春快乐', '鹭岛迎春'];
  if (YX[y] && near(YX[y], 1, 1)) return ['元宵快乐', '花灯鹭江'];
  if (ZQ[y] && near(ZQ[y], 2, 2)) return ['中秋快乐', '博饼团圆'];
  if (md >= 1001 && md <= 1007) return ['国庆快乐', '山海同庆'];
  if (md <= 103 || md >= 1231) return ['新年快乐', '厦门跨年'];
  return ['鹭岛良夜', '厦门欢迎你'];
}

export function makeLedShow(ctx, {meshes, U}) {
  const {THREE, scene} = ctx;
  if (!meshes || meshes.length < 2) return null;
  // ---------- 量塔：中心、高度；72 个方向上的左右范围 ----------
  const NA = 72;
  const meas = ['a', 'b'].map(k => {
    const ms = meshes.filter(m => new RegExp('^tw_' + k + '_glass').test(m.name)), P = [];
    let cx = 0, cz = 0, y0 = 1e9, y1 = -1e9;
    for (const m of ms) {const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 2) {P.push([p.getX(i), p.getZ(i)]); cx += p.getX(i); cz += p.getZ(i); y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i));}}
    cx /= P.length; cz /= P.length;
    const ext = [];
    for (let a = 0; a < NA; a++) {const an = a / NA * TAU, rx = Math.cos(an), rz = Math.sin(an); let lo = 1e9, hi = -1e9; for (const [x, z] of P) {const d = (x - cx) * rx + (z - cz) * rz; lo = Math.min(lo, d); hi = Math.max(hi, d);} ext.push([lo, hi]);}
    const w = ext.reduce((s, e) => s + e[1] - e[0], 0) / NA;
    return {cx, cz, y0, y1, h: y1 - y0, w, ext, H: W * (y1 - y0) / w};    // H：这座塔画面的逻辑高度（宽 192 时圆就是圆）
  });
  const [A, B] = meas;
  U.uTA.value.set(A.cx, A.cz, A.y0, A.y1); U.uTB.value.set(B.cx, B.cz, B.y0, B.y1);
  U.uLedL.value = 1; U.uLedF.value = 0;          // 按塔分：A 塔永远用左半、B 塔右半，各播整幅
  U.uLedG.value = 1.7;                            // 亮度收一点（第二轮是 3）

  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  U.uLed.value = tex;

  // ---------- 画图小工具（坐标：宽 0~192，高 0~H，都在本塔画面里） ----------
  let H = 1000;
  const lin = (y0, y1, stops) => {const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, k) => gr.addColorStop(k / (stops.length - 1), c)); return gr;};
  const bg = stops => {g.fillStyle = lin(0, H, stops); g.fillRect(0, 0, W, H);};
  function stars(t, n, seed, a0 = .6) {for (let k = 0; k < n; k++) {const a = a0 * (.3 + .7 * Math.abs(Math.sin(t * 1.6 + k * 7.3 + seed))); g.fillStyle = `rgba(220,235,255,${a})`; g.fillRect(rnd(k * 3 + seed) * W, rnd(k * 5 + seed) * H * .9, 3, 3);}}
  // 楼面上的透视盒子：外框贴着画面边、后墙缩进去，三面内墙只用细亮线和淡渐变表现，暗底
  function box(y0, y1, o = {}) {
    const d = o.depth ?? .3, x0 = 10, x1 = W - 10, vx = W / 2, vy = y0 + (y1 - y0) * (o.vy ?? .55);
    const bx0 = x0 + (vx - x0) * d * 1.4, bx1 = x1 - (x1 - vx) * d * 1.4, by0 = y0 + (vy - y0) * d, by1 = y1 - (y1 - vy) * d;
    const col = o.line || 'rgba(120,200,255,', a = o.a ?? .55;
    if (!BOXLINE) return {x0, x1, y0, y1, bx0, bx1, by0, by1, vx, vy, w: x1 - x0};   // 用户 12-03：「厦门你好外面那个框框太奇怪」→ 默认只算位置不画框；?ledbox 看原来的框
    const quad = (pts, fill) => {g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) g.lineTo(...q); g.closePath(); g.fillStyle = fill; g.fill();};
    quad([[x0, y1], [x1, y1], [bx1, by1], [bx0, by1]], lin(y1, by1, [col + (a * .35) + ')', col + '0)']));     // 地板一点反光
    quad([[x0, y0], [bx0, by0], [bx0, by1], [x0, y1]], col + (a * .12) + ')');
    quad([[x1, y0], [bx1, by0], [bx1, by1], [x1, y1]], col + (a * .12) + ')');
    g.strokeStyle = col + a + ')'; g.lineWidth = 3; g.beginPath();
    for (let k = 1; k < 5; k++) {const f = k / 5; g.moveTo(x0 + (bx0 - x0) * f, y1 + (by1 - y1) * f); g.lineTo(x1 + (bx1 - x1) * f, y1 + (by1 - y1) * f);}
    for (const [p, q] of [[[x0, y0], [bx0, by0]], [[x1, y0], [bx1, by0]], [[x0, y1], [bx0, by1]], [[x1, y1], [bx1, by1]]]) {g.moveTo(...p); g.lineTo(...q);}
    g.stroke(); g.strokeRect(bx0, by0, bx1 - bx0, by1 - by0);
    g.strokeStyle = col + Math.min(1, a + .25) + ')'; g.lineWidth = 5; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    return {x0, x1, y0, y1, bx0, bx1, by0, by1, vx, vy, w: x1 - x0};
  }
  // 东西在盒子里从远到近：k 0 = 贴着后墙（小、暗），1 = 到盒子口（大，但不超过外框）
  const depthPos = (b, k, fx = .5, fy = .5) => ({x: b.bx0 + (b.bx1 - b.bx0) * fx + ((b.x0 + (b.x1 - b.x0) * fx) - (b.bx0 + (b.bx1 - b.bx0) * fx)) * k, y: b.by0 + (b.by1 - b.by0) * fy + ((b.y0 + (b.y1 - b.y0) * fy) - (b.by0 + (b.by1 - b.by0) * fy)) * k, s: (b.bx1 - b.bx0) / b.w + (1 - (b.bx1 - b.bx0) / b.w) * k});
  function wallShadow(b, x, y, r, a) {g.save(); g.fillStyle = `rgba(0,0,0,${a})`; g.beginPath(); g.ellipse(b.vx + (x - b.vx) * .4, b.by1 - 6, r, r * .22, 0, 0, TAU); g.fill(); g.restore();}
  function extrude(text, x, y, size, ang, c0, c1, side = 'rgba(90,40,10,.9)') {
    size = Math.min(size, W * .86);                                       // 不超过本塔画面
    const sx = Math.max(.2, Math.abs(Math.cos(ang))), dir = Math.sin(ang), depth = Math.round(size * .1);
    g.save(); g.translate(x, y); g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let k = depth; k > 0; k -= 2) {g.save(); g.translate(-dir * k, k * .5); g.scale(sx, 1); g.fillStyle = side; g.fillText(text, 0, 0); g.restore();}
    g.scale(sx, 1); g.fillStyle = lin(-size / 2, size / 2, [c0, c1]); g.fillText(text, 0, 0);
    g.restore();
  }
  function vText(chars, cy, size, t, pop, c0, c1, side) {
    size = Math.min(size, W * .78);
    const n = chars.length, gap = size * 1.05, y0 = cy - (n - 1) * gap / 2;
    for (let k = 0; k < n; k++) {const q = ease((pop - k * .3) / .8); if (q <= 0) continue; g.globalAlpha = q; extrude(chars[k], W / 2, y0 + k * gap, size * (.7 + .3 * q), Math.sin(t * .9 + k) * .25, c0, c1, side); g.globalAlpha = 1;}
  }
  function egret(x, y, s, flap, a = 1) {
    g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = a; g.fillStyle = '#eef4ff';
    const w = Math.sin(flap);
    g.beginPath(); g.moveTo(-4, -2); g.quadraticCurveTo(-28, -50 * w - 8, -66, -38 * w - 24); g.quadraticCurveTo(-34, -6, 6, 4); g.fill();
    g.beginPath(); g.ellipse(0, 0, 26, 8, -.12, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(20, -3); g.quadraticCurveTo(32, -20, 36, -27); g.lineTo(41, -25); g.quadraticCurveTo(34, -12, 25, 3); g.fill();
    g.beginPath(); g.ellipse(40, -28, 6.5, 5, 0, 0, TAU); g.fill();
    g.fillStyle = '#e8b84a'; g.beginPath(); g.moveTo(45, -30); g.lineTo(62, -27); g.lineTo(45, -25); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(2, -2); g.quadraticCurveTo(-18, -54 * w - 10, -56, -46 * w - 32); g.quadraticCurveTo(-22, -8, 8, 3); g.fill();
    g.restore();
  }
  function dolphin(x, y, s, a) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = lin(-14, 14, ['#c9d8ec', '#f4f8ff']);
    g.beginPath(); g.moveTo(-40, 0); g.quadraticCurveTo(-10, -20, 30, -8); g.quadraticCurveTo(46, -4, 50, 2); g.quadraticCurveTo(30, 6, 10, 12); g.quadraticCurveTo(-20, 12, -40, 0); g.fill();
    g.beginPath(); g.moveTo(-2, -14); g.lineTo(6, -30); g.lineTo(14, -12); g.fill();
    g.beginPath(); g.moveTo(-38, 0); g.lineTo(-54, -12); g.lineTo(-50, 2); g.lineTo(-56, 12); g.fill();
    g.restore();
  }
  function boat(x, y, s, a) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
    g.fillStyle = 'rgba(240,244,255,.95)'; g.beginPath(); g.moveTo(2, -6); g.lineTo(2, -70); g.lineTo(40, -10); g.fill();
    g.fillStyle = 'rgba(240,200,110,.9)'; g.beginPath(); g.moveTo(-2, -10); g.lineTo(-2, -56); g.lineTo(-28, -12); g.fill();
    g.fillStyle = 'rgba(230,110,80,.95)'; g.beginPath(); g.moveTo(-40, -6); g.lineTo(46, -6); g.lineTo(32, 10); g.lineTo(-30, 10); g.fill();
    g.restore();
  }
  function waves(t, y, amp, c, sp, k0) {g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, y + Math.sin(x * .05 + t * 2 * sp + k0) * amp + Math.sin(x * .12 - t * 3 * sp) * amp * .35); g.lineTo(W, H); g.fill();}
  function flower(x, y, s, a, al = 1) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.globalAlpha = al;
    for (let k = 0; k < 3; k++) {g.rotate(TAU / 3); g.fillStyle = '#d8488a'; g.beginPath(); g.ellipse(0, -13, 10, 15, 0, 0, TAU); g.fill();}
    g.fillStyle = '#f6e6a8'; g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill();
    g.restore();
  }
  function tile(x, y, s, flip, seed) {
    g.save(); g.translate(x, y); g.scale(1, Math.max(.06, Math.abs(Math.cos(flip))));
    const back = Math.cos(flip) < 0;
    g.fillStyle = back ? '#6a2018' : '#a8362a'; g.fillRect(-s / 2, -s / 2, s, s);
    g.fillStyle = seed % 2 ? '#d8b878' : '#e8dcc0';
    for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {g.beginPath(); g.arc(dx * s / 2, dy * s / 2, s * .27, 0, TAU); g.fill();}
    g.fillStyle = '#2e7a5a'; g.beginPath(); g.moveTo(0, -s * .3); g.lineTo(s * .3, 0); g.lineTo(0, s * .3); g.lineTo(-s * .3, 0); g.fill();
    g.restore();
  }
  function note(x, y, s, c) {g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 9, 6.5, -.4, 0, TAU); g.fill(); g.fillRect(6, -32, 3.5, 32); g.beginPath(); g.moveTo(9, -32); g.quadraticCurveTo(24, -24, 19, -11); g.quadraticCurveTo(21, -22, 9, -24); g.fill(); g.restore();}
  function burst(x, y, q, seed, col, R) {
    const n = 26, rr = R * ease(q * 1.3);
    for (let k = 0; k < n; k++) {const a = k / n * TAU + seed, d = rr * (.8 + .2 * rnd(k + seed)), a2 = clamp(1.2 - q, 0, 1);
      g.fillStyle = col.replace('A', (a2 * .9).toFixed(2)); g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d + q * 18, 3.5, 0, TAU); g.fill();}
  }
  function art(kind, x, y, s, t) {
    g.save(); g.translate(x, y); g.scale(s, s);
    if (kind === 'bowl') {
      g.fillStyle = '#e8e4dc'; g.beginPath(); g.moveTo(-60, -4); g.quadraticCurveTo(-54, 50, 0, 50); g.quadraticCurveTo(54, 50, 60, -4); g.fill();
      g.fillStyle = '#c0502a'; g.beginPath(); g.ellipse(0, -4, 60, 15, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; for (let k = 0; k < 3; k++) {g.beginPath(); const sx = -16 + k * 16, ph = t * 3 + k; g.moveTo(sx, -22); g.bezierCurveTo(sx + 8 * Math.sin(ph), -38, sx - 8 * Math.sin(ph), -52, sx, -64); g.stroke();}
    } else if (kind === 'claw') {
      g.strokeStyle = '#8fd0f0'; g.lineWidth = 4; g.strokeRect(-46, -70, 92, 120);
      const cy = -40 + Math.sin(t * 2) * 16; g.strokeStyle = '#ffffff'; g.beginPath(); g.moveTo(0, -70); g.lineTo(0, cy); g.moveTo(-14, cy + 14); g.lineTo(0, cy); g.lineTo(14, cy + 14); g.stroke();
      for (let k = 0; k < 4; k++) {g.fillStyle = ['#e870a8', '#e8c050', '#40b890', '#f08850'][k]; g.beginPath(); g.arc(-28 + k * 19, 34, 10, 0, TAU); g.fill();}
    } else if (kind === 'car') {
      g.fillStyle = '#e8b040'; g.fillRect(-56, -20, 112, 40); g.fillStyle = '#f0d890'; g.fillRect(-30, -42, 64, 26);
      g.fillStyle = '#20242c'; g.beginPath(); g.arc(-32, 22, 13, 0, TAU); g.arc(32, 22, 13, 0, TAU); g.fill();
    } else {
      g.strokeStyle = '#e86a6a'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 50, 0, TAU); g.stroke();
      g.fillStyle = '#e86a6a'; g.font = `900 30px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('厦门', 0, 2);
    }
    g.restore();
  }

  // ---------- 节目单：暗底、局部发光；A、B 两塔同一段节目，各自整幅（文字可以不同），B 慢半拍 ----------
  const ads = (ctx.ledShowAds = LED_ADS.slice());
  let adK = 0;
  const PROG = [
    {id: 'xiamen', n: '「厦门」立体大字', dur: 15, glow: '#ffb060', draw(t, i) {
      bg(['#05060e', '#0a0c1e', '#05060e']);
      const b = box(H * .2, H * .9, {line: 'rgba(255,190,120,', a: .45});
      const k = ease((t - .5) / 3.5), [c1, c2] = i ? ['你', '好'] : ['厦', '门'];      // 字从盒子深处慢慢推到盒子口
      for (const [j, ch] of [[0, c1], [1, c2]]) {const p = depthPos(b, k, .5, j ? .7 : .3); wallShadow(b, p.x, p.y, 50 * p.s, .35 * k); extrude(ch, p.x, p.y, 168 * p.s, Math.sin(t * .6 + j + i) * .35, '#fff0c8', '#e89a40');}
    }},
    {id: 'welcome', n: '海上花园 · 厦门欢迎你', dur: 15, glow: '#7ac8ff', draw(t, i) {
      bg(['#040814', '#081830', '#040814']);
      stars(t, 26, 3 + i, .5);
      box(H * .14, H * .95, {line: 'rgba(130,210,255,', a: .35, depth: .22});
      vText(i ? ['厦', '门', '欢', '迎', '你'] : ['海', '上', '花', '园'], H * .56, i ? 128 : 140, t, t * .8 - .4, '#f4f8ff', '#9ad8ff', 'rgba(20,60,110,.9)');
    }},
    {id: 'egret', n: '白鹭', dur: 15, glow: '#a8c8ff', draw(t, i) {
      bg(['#03050c', '#0a1430', '#142450']);
      stars(t, 34, 11 + i, .55);
      const b = box(H * .14, H * .9, {line: 'rgba(170,200,255,', a: .35});
      g.fillStyle = 'rgba(250,240,210,.85)'; g.beginPath(); g.arc(b.vx + 20, b.by0 + 40, 26, 0, TAU); g.fill();
      for (let e = 0; e < 2; e++) {                                        // 白鹭从盒子深处飞到盒子口，再往上飞出画面顶（还在楼面里）
        const q = clamp((t - 1.5 - e * 3 - i * .7) / 8, 0, 1); if (q <= 0 || q >= 1) continue;
        const p = depthPos(b, Math.min(1, q * 1.4), .5 + .18 * Math.sin(q * 5 + e), .62 - q * .5);
        wallShadow(b, p.x, p.y, 40 * p.s, .3 * q); egret(p.x, p.y, 1.55 * p.s, t * 6 + e, clamp(q * 4, 0, 1) * clamp((1 - q) * 6, 0, 1));
      }
    }},
    {id: 'piano', n: '鼓浪屿钢琴琴键', dur: 14, glow: '#ffd090', draw(t, i) {
      bg(['#06040c', '#0c0818', '#06040c']);
      const b = box(H * .12, H * .94, {line: 'rgba(255,210,150,', a: .3, depth: .18});
      const n = 20, kh = (b.by1 - b.by0) / n;
      for (let k = 0; k < n; k++) {
        const y = b.by1 - (k + 1) * kh, lit = Math.exp(-Math.pow(((t * 4 + i * 3) % (n + 8)) - k, 2) * .35);
        g.fillStyle = `rgba(${225 + 30 * lit},${215 + 25 * lit},${200 - 60 * lit},${.35 + .55 * lit})`; g.fillRect(b.bx0 + 4, y + 2, b.bx1 - b.bx0 - 8, kh - 5);
        if (k % 7 !== 2 && k % 7 !== 6) {g.fillStyle = '#05040a'; g.fillRect(b.bx0 + 4, y + kh * .58, (b.bx1 - b.bx0) * .58, kh * .74);}
      }
      for (let k = 0; k < 4; k++) {const q = ((t * .22 + k / 4 + i * .13) % 1), x = W * (.25 + .5 * rnd(k + i * 5)), s = 1.2 + q * 1.1; note(x, b.by1 - q * (b.by1 - b.y0 - 30), s, `rgba(255,${210 - k * 20},140,${.9 - q * .5})`);}
    }},
    {id: 'sea', n: '海浪、帆船、白海豚', dur: 15, glow: '#6ab8ff', draw(t, i) {
      bg(['#02040c', '#061430', '#0a2a56']);
      const b = box(H * .14, H * .94, {line: 'rgba(150,210,255,', a: .32});
      g.save(); g.beginPath(); g.rect(b.x0, b.y0, b.w, b.y1 - b.y0); g.clip();              // 海和海豚都只在盒子里
      waves(t, H * .66, 10, 'rgba(40,110,190,.75)', 1, i); boat(W * (.3 + .4 * ((t * .04 + i * .5) % 1)), H * .66 - 6, 1.3, Math.sin(t * 1.4) * .1);
      waves(t, H * .72, 12, 'rgba(25,80,160,.85)', 1.3, 2 + i); waves(t, H * .8, 14, 'rgba(15,55,120,.95)', 1.6, 4 + i);
      const q = ((t - 2 + i * 2.5) % 6) / 3;
      if (q > 0 && q < 1) {const x = b.x0 + 30 + (b.w - 60) * q, y = H * .72 - Math.sin(q * Math.PI) * (H * .72 - b.y0 - 60); dolphin(x, y, 1.3 + Math.sin(q * Math.PI) * .5, -1 + q * 2);}
      g.restore();
    }},
    {id: 'flower', n: '闽南花砖、三角梅', dur: 14, glow: '#e88aa8', draw(t, i) {
      bg(['#06030a', '#0e0610', '#06030a']);
      const s = 48, cols = 4, y0 = H * .3, rows = Math.floor(H * .42 / s);        // 花砖只铺中间一段，上下留暗
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {const ph = clamp(t * 1.2 - (rows - y) * .15 - x * .2 - i * .4, 0, Math.PI); tile(8 + s / 2 + x * s, y0 + s / 2 + y * s, s - 6, ph, x + y);}
      const b = box(H * .18, H * .86, {line: 'rgba(255,190,200,', a: .3});
      for (let k = 0; k < 6; k++) {const f = ease((t - 3 - k * .6) / 1.4), p = depthPos(b, f, .2 + .6 * rnd(k + i * 13), .2 + .6 * rnd(k * 3 + i)); if (f > 0) flower(p.x, p.y, 2.2 * p.s, t * .3 + k, .9);}
    }},
    {id: 'fireworks', n: '烟花和节日祝福', dur: 15, glow: '#ffc070', draw(t, i) {
      const [w1, w2] = festival();
      bg(['#020208', '#060414', '#020208']);
      for (let k = 0; k < 5; k++) {const T0 = k * 1.2 + i * .6, q = ((t - T0) % 7.2) / 2.4; if (t < T0 || q > 1) continue;
        const col = ['rgba(255,210,120,A)', 'rgba(255,140,170,A)', 'rgba(150,210,255,A)', 'rgba(190,240,160,A)'][k % 4];
        burst(W * (.25 + .5 * rnd(k + i * 3 + Math.floor((t - T0) / 7.2))), H * (.14 + .22 * rnd(k * 7 + i)), q, k, col, 70);}
      box(H * .44, H * .96, {line: 'rgba(255,210,140,', a: .3, depth: .2});
      const w = i ? w2 : w1; vText([...w], H * .7, w.length > 4 ? 92 : 112, t, t - 1.2, '#fff4d0', '#f0a050', 'rgba(90,40,10,.9)');
    }},
    {id: 'ad', n: '游戏内宣传', dur: 14, glow: '#ffb080', draw(t, i) {
      const a = ads[adK % ads.length];
      bg(['#05040a', '#0c0814', '#05040a']);
      const b = box(H * .14, H * .92, {line: 'rgba(255,200,160,', a: .35});
      if (i === 0) vText([...a.t], H * .52, a.t.length > 3 ? 120 : 136, t, t * .9, '#fff6e8', a.c, 'rgba(80,30,10,.9)');
      else {const k = ease((t - 1) / 3), p = depthPos(b, k, .5, .42); wallShadow(b, p.x, p.y, 60 * p.s, .35 * k); art(a.art, p.x, p.y, 1.5 * p.s, t);
        g.save(); g.globalAlpha = ease((t - 3) / 1); g.font = `900 38px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#f6eee4'; [...a.s].forEach((ch, k2) => {const yy = H * .7 + k2 * 42; if (yy < b.y1 - 16) g.fillText(ch, W / 2, yy);}); g.restore();}
    }},
  ];

  // ---------- 光晕：很弱，接近真实 LED 在夜空里的散光 ----------
  const gcv = document.createElement('canvas'); gcv.width = gcv.height = 128;
  {const q = gcv.getContext('2d'), gr = q.createRadialGradient(64, 64, 6, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.4, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 128, 128);}
  const gtex = new THREE.CanvasTexture(gcv);
  const halos = meas.map(m => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: gtex, color: '#ffb060', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false}));
    sp.scale.set(m.w * 2.2, m.h * 1.12, 1); sp.position.set(m.cx, m.y0 + m.h * .52, m.cz); sp.renderOrder = 5; sp.visible = false; scene.add(sp); return sp;
  });
  const gcol = new THREE.Color('#ffb060'), gtmp = new THREE.Color();

  // ---------- 观景点（厦大上弦场，导览里那一条用这个落脚点） ----------
  {const C = [(A.cx + B.cx) / 2, (A.cz + B.cz) / 2], sp = {name: LED_SPOT.name, sub: '厦大上弦场 · 两座塔左右并排 · 灯光秀每晚 17:20—22:00', x: LED_SPOT.x, z: LED_SPOT.z, yaw: Math.atan2(C[0] - LED_SPOT.x, C[1] - LED_SPOT.z)};
    ctx.spots = ctx.spots || []; const k = ctx.spots.findIndex(q => q.name === sp.name); if (k >= 0) ctx.spots[k] = sp; else ctx.spots.push(sp);}

  // ---------- 播放：每段开头 1.6 秒暗场，再 1 秒淡入，结尾 1 秒淡出 ----------
  const S = {i: 0, t: 0, acc: 0, on: 0, fade: 1, visible: false, frames: 0, ms: 0, off: false};
  const DARK = 1.6, FADE = 1, LAG = .5;
  const frustum = new THREE.Frustum(), pm = new THREE.Matrix4(), fwd = new THREE.Vector3();
  const sphere = new THREE.Sphere(new THREE.Vector3((A.cx + B.cx) / 2, (Math.min(A.y0, B.y0) + Math.max(A.y1, B.y1)) / 2, (A.cz + B.cz) / 2), Math.max(A.h, B.h) * .62 + 60);
  const R = {x: 1, z: 0};
  const clockMin = () => {const G = (ctx.rideG) || (window.__v2 && window.__v2.ride && window.__v2.ride.G); return G ? ((G.min % 1440) + 1440) % 1440 : -1;};
  const showTime = () => {const m = clockMin(); return (ctx.U && ctx.U.uNight && ctx.U.uNight.value > .5) || (m >= LED_HOURS[0] && m < LED_HOURS[1]);};
  const fadeAt = (t, dur) => Math.min(ease((t - DARK) / FADE), ease((dur - t) / FADE));
  function render(dt) {
    S.t += dt;
    if (S.t >= PROG[S.i % PROG.length].dur) {S.t = 0; S.i++; if (PROG[S.i % PROG.length].id === 'ad') adK++;}
    const P = PROG[S.i % PROG.length], t0 = performance.now();
    S.fade = fadeAt(S.t, P.dur);
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, CW, CH);
    for (const i of [0, 1]) {
      const m = meas[i], tt = S.t - i * LAG, f = fadeAt(tt, P.dur);          // B 塔慢半拍
      if (f <= 0) continue;
      H = m.H; g.save(); g.beginPath(); g.rect(i * W, 0, W, CH); g.clip();
      g.setTransform(1, 0, 0, CH / m.H, i * W, 0);
      P.draw(tt, i, m.H);
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1 - f; g.fillStyle = '#000'; g.fillRect(i * W, 0, W, CH); g.globalAlpha = 1;   // 暗场 / 淡入淡出
      g.restore();
    }
    tex.needsUpdate = true;
    gcol.lerp(gtmp.set(P.glow), .25);
    S.ms = S.ms * .9 + (performance.now() - t0) * .1; S.frames++;
  }
  function project(cam) {
    cam.getWorldDirection(fwd); let fx = fwd.x, fz = fwd.z; const L = Math.hypot(fx, fz) || 1; fx /= L; fz /= L;
    R.x += (-fz - R.x) * .35; R.z += (fx - R.z) * .35; const l2 = Math.hypot(R.x, R.z) || 1; R.x /= l2; R.z /= l2;
    U.uLedR.value.set(R.x, R.z);
    const a = Math.round(((Math.atan2(R.z, R.x) / TAU) % 1 + 1) % 1 * NA) % NA;
    U.uAx.value.set(...A.ext[a]); U.uBx.value.set(...B.ext[a]);
  }
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    const want = showTime() && !S.off ? 1 : 0;
    S.on += (want - S.on) * Math.min(1, dt * 1.5);
    const cam = ctx.camera; let vis = false;
    if (S.on > .01 && cam) {pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(pm); vis = frustum.intersectsSphere(sphere) && cam.position.distanceTo(sphere.center) < 9000;}
    S.visible = vis;
    if (vis) {project(cam); S.acc += dt; if (S.acc >= 1 / 15) {render(Math.min(S.acc, .2)); S.acc = 0;}}
    U.uLedOn.value = S.on;                                                   // 暗场时画面是黑的，楼面就暗着（不回到彩色渐变）
    for (const h of halos) {h.visible = vis && S.on > .02; h.material.opacity = S.on * S.fade * .16; h.material.color.copy(gcol);}
  });
  return {
    S, PROG, ads, canvas: cv, festival, measure: meas, halos, spot: LED_SPOT, hours: LED_HOURS,
    // 调试：__v2.ctx.ledShow.go('egret', 7) 跳到某段第 7 秒；off(true) 关掉
    go(id, t = 0) {const k = PROG.findIndex(p => p.id === id); if (k >= 0) {S.i = k; S.t = t; if (ctx.camera) project(ctx.camera); render(0);}},
    off(v = true) {S.off = v;},
  };
}

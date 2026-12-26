// ---------- 邮轮中心候船厅补满（地编 2026-12-04，总策划排期；用户截图 docs/img/用户反馈/1203_邮轮中心空.webp：候船厅空旷）----------
// 依据：docs/外包/邮轮中心实景/资料.md 第 3、4、8 节（新航站楼 2025 年启用后的室内照片 13~17）：
//   白吊顶 + 黑色线性灯带 / 灰色抛光地面 / 白色大圆柱；边检查验台白台面 + 深蓝裙板、人工通道 + 快捷通道；「中国海关」黑底金字灯箱；
//   候船区深色连排座椅、大 LED 屏（红字「××号登船入口 ××:×× 开始检票」）、黄色隔离带排队栏、深蓝底白字指示牌。
//   免税店报道里没提（不默认有大型免税店），只做几间小商铺。招牌只用中文。
// 航站楼本体在 cruise.js（中段已有值机岛、安检、蓝色候船椅、问询台、航班屏、两头免税店 / 咖啡）。原来两头各一百多米空着：
//   北头做「通关区」（中国海关门架 → 黄色隔离带排队 → 一排边检查验台 + 快捷通道闸机），南头做「候船登船区」（成排深色连排椅 → 黄色隔离带 → 2 号 / 3 号登船口 + LED 检票屏），
//   整个吊顶加黑色线性灯带网格；坐着、排队的 Q 版旅客。只往 cruise.js 的 BLc 里加挡人的盒子，不改 cruise.js。
import {finishTerminal} from './cruise_lounge.js?v=1012';
import {bounce} from './arcade_kit.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeFolk} from './toyfolk.js?v=1012';

export async function makeCruiseHall(ctx) {
  for (let n = 0; n < 240 && !ctx.cruiseTerm; n++) await new Promise(r => setTimeout(r, 500));
  const T = ctx.cruiseTerm; if (!T || !T.toW || !T.tR) return null;
  const {THREE} = ctx, PI = Math.PI;
  const scene=new THREE.Group();scene.name='邮轮中心 · 通关及候船';ctx.scene.add(scene);
  const {toW, toL, tR, s0, s1, smid, g, BLc} = T;
  const [ox, oz] = toW(0, 0), [ux_, uz_] = toW(1, 0), [vx_, vz_] = toW(0, 1);
  const U = [ux_ - ox, uz_ - oz], V = [vx_ - ox, vz_ - oz];
  const TH = Math.atan2(-U[1], U[0]);                                   // BoxGeometry 绕 y 转 TH：本地 x → 顺长边 s
  const face = (ds, dt) => Math.atan2(U[0] * ds + V[0] * dt, U[1] * ds + V[1] * dt);   // PlaneGeometry 朝向
  const at = (s, dt) => (tR(s) || [0, 0])[0] + dt, far = (s, dt) => (tR(s) || [0, 0])[1] - dt;
  const col = c => new THREE.Color(c), parts = [], glow = [];
  const paint = (gm, c) => {const k = col(c), n = gm.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) {a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b;} if (gm.attributes.uv) gm.deleteAttribute('uv'); gm.setAttribute('color', new THREE.BufferAttribute(a, 3)); return gm;};
  const box = (sa, sb, ta, tb, y0, y1, c, arr = parts) => {const gm = new THREE.BoxGeometry(Math.abs(sb - sa), y1 - y0, Math.abs(tb - ta)).toNonIndexed(); gm.rotateY(TH); const [x, z] = toW((sa + sb) / 2, (ta + tb) / 2); gm.translate(x, g + (y0 + y1) / 2, z); arr.push(paint(gm, c));};
  const cyl = (s, t, r, y0, y1, c) => {const gm = new THREE.CylinderGeometry(r, r, y1 - y0, 12).toNonIndexed(); const [x, z] = toW(s, t); gm.translate(x, g + (y0 + y1) / 2, z); parts.push(paint(gm, c));};
  const blk = (sa, sb, ta, tb) => BLc.push([Math.min(sa, sb), Math.max(sa, sb), Math.min(ta, tb), Math.max(ta, tb)]);
  const busy = (sa, sb, ta, tb, pad = .4) => BLc.some(b => sb > b[0] - pad && sa < b[1] + pad && tb > b[2] - pad && ta < b[3] + pad);
  const cvs = (w, h, f) => {const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;};
  const HEI = '"Microsoft YaHei","PingFang SC","SimHei",sans-serif';
  const sign = (w, h, s, t, y, ds, dt, txt, bg = '#173f7a', fg = '#ffffff', bar = '#f3a530', emis = .55, fs) => {   // 深蓝底白字（底下一道橙黄条），双面
    const tx = cvs(Math.round(256 * w / h), 256, (q, W, H) => {q.fillStyle = bg; q.fillRect(0, 0, W, H); if (bar) {q.fillStyle = bar; q.fillRect(0, H - 26, W, 26);} q.fillStyle = fg; q.font = `bold ${fs || 150}px ${HEI}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, W / 2, bar ? H / 2 - 10 : H / 2);});
    const m = new THREE.MeshStandardMaterial({map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: emis, roughness: .5, side: THREE.DoubleSide}); m.userData.noToy = true;
    const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); const [x, z] = toW(s, t); me.position.set(x, g + y, z); me.rotation.y = face(ds, dt); scene.add(me); return me;};
  const tl = []; for (let s = s0 + 4; s < s1 - 4; s += 8) {const r = tR(s); if (r) tl.push(r);}
  const tMin = Math.min(...tl.map(r => r[0])), tMax = Math.max(...tl.map(r => r[1]));

  // ===== 1. 吊顶黑色线性灯带：顺长边每 6 米一道，横向每 12 米一道（黑灯槽 + 里面一条白光）=====
  const H = 7.92, LIT = [];
  for (let t = tMin + 3; t < tMax - 2; t += 6) for (let s = s0 + 3; s < s1 - 3; s += 6) {const r = tR(s + 3); if (!r || t < r[0] + 2 || t > r[1] - 2) continue; box(s, s + 6, t - .09, t + .09, H - .04, H, '#1b1d20'); box(s + .1, s + 5.9, t - .035, t + .035, H - .055, H - .04, '#ffffff', LIT);}
  for (let s = s0 + 6; s < s1 - 6; s += 12) {const r = tR(s); if (!r) continue; for (let t = r[0] + 2; t < r[1] - 2; t += 6) {box(s - .09, s + .09, t, t + 6 > r[1] - 2 ? r[1] - 2 : t + 6, H - .04, H, '#1b1d20');}}

  // ===== 2. 北头：通关区 =====
  const NA = s0 + 42, NB = smid - 62;   // 大约 -137 ~ -76
  const nMid = (NA + NB) / 2;
  // 2a 中国海关门架：两根黑柱 + 横梁灯箱（黑底金字），陆侧门进来正对着
  const CS = NA + 6, cr = tR(CS); const cT0 = cr[0] + 6, cT1 = Math.min(cr[1] - 6, cr[0] + 46);
  box(CS - .3, CS + .3, cT0 - .3, cT0 + .3, 0, 4.6, '#22252a'); box(CS - .3, CS + .3, cT1 - .3, cT1 + .3, 0, 4.6, '#22252a'); box(CS - .35, CS + .35, cT0 - .3, cT1 + .3, 4.6, 5.6, '#1a1b1e');
  blk(CS - .4, CS + .4, cT0 - .4, cT0 + .4); blk(CS - .4, CS + .4, cT1 - .4, cT1 + .4);
  for (const ds of [-1, 1]) sign(12, 1.0, CS + ds * .36, (cT0 + cT1) / 2, 5.1, ds, 0, '中国海关', '#111214', '#e8c46a', null, .7, 150);
  sign(6, 1.0, CS - .38, cT0 + 6, 3.7, -1, 0, '海关旅检 · 一次过检', '#173f7a');
  // 2a' 海关旅检：4 条通道（实景：海关旅检通道从 2 道扩到 4 道，行李和港站安检合成一次过检）——X 光机 + 进出传送带 + 取包台，旁边站一名关员
  const XS = CS + 14, xr = tR(XS), xray = [];
  for (let k = 0; k < 4; k++) {const t = xr[0] + 10 + k * 7; if (busy(XS - 5, XS + 6, t - 1, t + 1)) continue;
    box(XS - 1.2, XS + 1.2, t - .75, t + .75, 0, 1.75, '#d8dcdf'); box(XS - 1.25, XS + 1.25, t - .55, t + .55, .55, 1.25, '#2a2d31');   // 机身、通道口
    box(XS - 4.5, XS - 1.2, t - .45, t + .45, .65, .75, '#3a3d42'); box(XS + 1.2, XS + 4.5, t - .45, t + .45, .65, .75, '#3a3d42');   // 进出传送带
    box(XS - 4.5, XS - 1.2, t - .45, t + .45, 0, .65, '#b9bec3'); box(XS + 1.2, XS + 4.5, t - .45, t + .45, 0, .65, '#b9bec3');
    box(XS + 4.5, XS + 6, t - .7, t + .7, 0, .85, '#f2f3f1'); box(XS + .8, XS + 1.3, t + 1.0, t + 1.6, 0, 1.1, '#1d3f78'); box(XS + .7, XS + 1.4, t + .95, t + 1.65, 1.1, 1.5, '#2a2d31');   // 取包台、操作台 + 屏
    for (let j = 0; j < 3; j++) box(XS - 4.2 + j * 1.1, XS - 3.6 + j * 1.1, t - .3, t + .3, .75, .95 + (j % 2) * .15, ['#2f6fc0', '#c0392b', '#3a3a3a'][j]);   // 传送带上的行李
    blk(XS - 4.6, XS + 6.1, t - .8, t + .8); blk(XS + .7, XS + 1.4, t + .9, t + 1.7); xray.push([XS, t]);}
  if (xray.length) sign(7, 1.0, XS, (xray[0][1] + xray[xray.length - 1][1]) / 2, 4.6, -1, 0, '海关旅检 · 安检', '#173f7a');
  // 2b 边检查验台：一排，白台面 + 深蓝裙板，每台头顶一块蓝底白字号牌
  const BS = NB - 8, br = tR(BS), booths = [];
  let bn = 1; for (let t = br[0] + 8; t < br[1] - 22; t += 3.4) {if (busy(BS - 1, BS + 1, t - 1, t + 1)) continue;
    box(BS - .7, BS + .7, t - .8, t + .8, 0, .95, '#1d3f78'); box(BS - .75, BS + .75, t - .85, t + .85, .95, 1.02, '#f2f3f1'); box(BS + .2, BS + .7, t - .6, t + .6, 1.02, 1.35, '#f2f3f1');   // 台身、台面、前挡
    box(BS - .1, BS + .1, t - .05, t + .05, 1.02, 1.6, '#b9bec3'); box(BS - .2, BS + .2, t - .25, t + .25, 1.6, 1.9, '#2a2d31');   // 摄像头臂 + 屏
    box(BS - .04, BS + .04, t + .95, t + 1.05, 0, 2.4, '#b9bec3');   // 通道分隔立杆
    sign(.7, .5, BS - .3, t, 2.55, -1, 0, String(bn), '#173f7a', '#fff', null, .6, 170);
    booths.push([BS, t, bn]); blk(BS - .8, BS + .8, t - .9, t + .9); bn++;}
  sign(8, 1.0, BS - 4, br[0] + 8 + (bn - 1) * 1.7, 4.6, -1, 0, '边防检查 · 人工通道', '#173f7a');
  // 快捷通道闸机：靠海那头 6 道（灰机柜 + 玻璃扇门）
  const gates = [];
  for (let k = 0; k < 6; k++) {const t = br[1] - 20 + k * 2.4; if (busy(BS - 1.2, BS + 1.2, t - .5, t + .5)) continue; box(BS - 1.1, BS + 1.1, t - .2, t + .2, 0, 1.05, '#c9ced3'); box(BS - .9, BS + .9, t - .21, t - .19, 1.05, 1.08, '#2f7d5b'); box(BS - .3, BS + .3, t + .2, t + .8, .4, 1.0, '#cfe8f0'); gates.push(t); blk(BS - 1.2, BS + 1.2, t - .3, t + .3);}
  if (gates.length) sign(6, 1.0, BS - 4, (gates[0] + gates[gates.length - 1]) / 2, 4.6, -1, 0, '快捷通道', '#173f7a');
  // 2c 黄色隔离带排队区（查验台前）：立柱 + 黄色带子，来回折
  const belt = (sa, ta, sb, tb) => {const n = Math.max(1, Math.round(Math.hypot(sb - sa, tb - ta) / 2.2)); for (let k = 0; k <= n; k++) {const s = sa + (sb - sa) * k / n, t = ta + (tb - ta) * k / n; cyl(s, t, .05, 0, .95, '#9aa1a8'); cyl(s, t, .17, 0, .04, '#6c7277');}
    for (let k = 0; k < n; k++) {const a = [sa + (sb - sa) * k / n, ta + (tb - ta) * k / n], b = [sa + (sb - sa) * (k + 1) / n, ta + (tb - ta) * (k + 1) / n]; box(Math.min(a[0], b[0]) - .02, Math.max(a[0], b[0]) + .02, Math.min(a[1], b[1]) - .02, Math.max(a[1], b[1]) + .02, .84, .92, '#f2c230');}
    blk(Math.min(sa, sb) - .1, Math.max(sa, sb) + .1, Math.min(ta, tb) - .1, Math.max(ta, tb) + .1);};
  const QA = BS - 16, QB = BS - 4, qT0 = br[0] + 8, qT1 = br[0] + 8 + Math.min(30, (bn - 1) * 3.4);
  const qLanes = []; for (let k = 0; k < 6; k++) {const s = QA + 2 + k * 2; belt(s, qT0 + (k % 2 ? 0 : 2.4), s, qT1 - (k % 2 ? 2.4 : 0)); if (k < 5) qLanes.push(s + 1);}
  // 2d 头顶指示牌（深蓝底白字）
  sign(7, 1.0, nMid, at(nMid, 3), 5.0, 0, 1, '出境 · 边检通关 →', '#173f7a');

  // ===== 3. 南头：候船登船区 =====
  const SA = smid + 46, SB = s1 - 32;   // 大约 32 ~ 119
  const LED_S = SB - 4, lr = tR(LED_S), ledT = Math.min(lr[1] - 12, lr[0] + 40), gateT0 = ledT - 8, gateT1 = ledT + 8;
  // 3a LED 检票大屏（红字滚动），挂在登船口上方，朝候船区（-s）
  const ledC = document.createElement('canvas'); ledC.width = 1024; ledC.height = 192; const ledTx = new THREE.CanvasTexture(ledC); ledTx.colorSpace = THREE.SRGBColorSpace;
  const LINES = ['2、3 号登船口   请有序检票', '请留意登船牌上的开船时间', '请提前备好您的船卡'];
  let ledX = 943, ledI = 0;
  const drawLed = () => {const q = ledC.getContext('2d'); q.fillStyle = '#0a0606'; q.fillRect(0, 0, 1024, 192); q.fillStyle = '#ff2a1e'; q.font = `bold 86px ${HEI}`; q.textBaseline = 'middle'; const txt = LINES[ledI]; const w = q.measureText(txt).width; q.fillText(txt, 1024 - ledX, 98); ledX += 6; if (ledX > 1024 + w) {ledX = 0; ledI = (ledI + 1) % LINES.length;} ledTx.needsUpdate = true;};
  drawLed();
  const ledM = new THREE.MeshStandardMaterial({color: '#000000', emissive: '#ffffff', emissiveMap: ledTx, emissiveIntensity: 1}); ledM.userData.noToy = true;
  {box(LED_S - .25, LED_S + .25, ledT - 6.3, ledT + 6.3, 4.0, 6.4, '#202225'); const me = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.2), ledM); const [x, z] = toW(LED_S - .27, ledT); me.position.set(x, g + 5.2, z); me.rotation.y = face(-1, 0); scene.add(me);
    for (const t of [ledT - 6, ledT + 6]) box(LED_S - .15, LED_S + .15, t - .15, t + .15, 0, 4.0, '#c9ced3');}
  let lt = 0; (ctx.onFrame = ctx.onFrame || []).push(dt => {lt -= dt || 0; if (lt > 0) return; lt = .05; const P = ctx.camera && ctx.camera.position; if (!P) return; const [ps, pt] = toL(P.x, P.z); if (Math.abs(ps - LED_S) < 90 && Math.abs(P.y - g) < 20) drawLed();});
  // 3b 两个登船口：白色检票台 + 深蓝裙板 + 闸机，台后一道玻璃隔断，头顶号牌
  for (const [gt, name] of [[gateT0, '2 号登船口'], [gateT1, '3 号登船口']]) {const s = LED_S - 1.5;
    box(s - .6, s + .6, gt - 1.6, gt - .4, 0, 1.0, '#1d3f78'); box(s - .65, s + .65, gt - 1.65, gt - .35, 1.0, 1.06, '#f2f3f1'); box(s - .3, s + .3, gt - 1.2, gt - .8, 1.06, 1.4, '#2a2d31');
    for (const o of [.4, 1.6]) box(s - .9, s + .9, gt + o - .12, gt + o + .12, 0, 1.0, '#c9ced3');
    sign(3.2, .8, s - .8, gt, 3.4, -1, 0, name, '#173f7a'); blk(s - .9, s + .9, gt - 1.7, gt - .3); blk(s - 1, s + 1, gt + .25, gt + .55); blk(s - 1, s + 1, gt + 1.45, gt + 1.75);}
  const dividers=[];
  for(let t=lr[0]+4;t<lr[1]-4;t+=2.5){
    if([gateT0,gateT1].some(gt=>t+2.5>gt-2&&t<gt+2)||busy(LED_S-.2,LED_S+.2,t,t+2.5,0))continue;
    box(LED_S-.044,LED_S+.044,t,t+2.5,.12,2.33,'#b0d6e4',dividers);
    for(const [h,v,c] of [[0,.14,'#708799'],[.94,1.02,'#2e6395'],[2.31,2.38,'#8fa5b3']])box(LED_S-.063,LED_S+.063,t,t+2.5,h,v,c);
    box(LED_S-.081,LED_S+.081,t,t+.046,0,2.41,'#8fa5b3');
    blk(LED_S-.15,LED_S+.15,t,t+2.5);
  }
  if(dividers.length){
    const glass=new THREE.MeshBasicMaterial({transparent:true,opacity:.24,depthWrite:false,vertexColors:true,toneMapped:false});
    glass.userData.noToy=true;scene.add(new THREE.Mesh(mergeGeometries(dividers),glass));
  }
  // 3c 登船口前的黄色隔离带排队（两组，来回折）
  const gq = [];
  for (const gt of [gateT0, gateT1]) for (let k = 0; k < 4; k++) {const s = LED_S - 4 - k * 1.8; belt(s, gt - 3, s, gt + 2.2); gq.push([s - .9, gt - .4]);}
  // 3d 深色连排候船椅：一排排朝登船口（+s），中间留走道；碰到柱子、别的东西就断开
  const SEATS = [], benchRun = (s, ta, tb) => {   // 一排：座板、靠背连成一长条，每 4 个座一个扶手 + 一对脚
    box(s - .25, s + .25, ta, tb, .4, .47, '#2b2e33'); box(s - .32, s - .25, ta, tb, .47, .95, '#2b2e33'); box(s - .05, s + .05, ta, tb, .2, .26, '#9aa1a8');
    for (let t = ta; t <= tb + .01; t += 2.48) {box(s - .25, s + .2, t - .03, t + .03, .47, .66, '#9aa1a8'); box(s - .2, s + .2, t - .04, t + .04, 0, .4, '#7e858b');}
    for (let t = ta + .31; t < tb; t += .62) {SEATS.push([s, t]);box(s-.327,s-.235,t-.013,t+.013,.466,.952,"#626b71");} blk(s - .4, s + .35, ta, tb);};
  for (let s = SA + 4; s < LED_S - 14; s += 4.3) {const r = tR(s); if (!r) continue; const A = r[0] + 10, B = r[1] - 6, mid = (A + B) / 2;
    for (const [ta, tb] of [[A, mid - 1.6], [mid + 1.6, B]]) {let t = ta; while (t < tb - 2.5) {let e = t; while (e + .62 <= tb && !busy(s - .4, s + .35, e, e + .62, .2)) e += .62; if (e - t >= 2.48) benchRun(s, t, e); t = e + .62;}}}
  // 3e 几间小商铺（靠陆侧墙）：便利店、伴手礼、简餐，深蓝 / 暖色门头
  const shops = [];
  for (const [s, txt, c] of [[SA + 6, '便利店', '#1f6b4a'], [SA + 20, '厦门伴手礼', '#8a3b22'], [SA + 34, '简餐 · 饮品', '#6a4a2a']]) {const r = tR(s); if (!r) continue; const t0 = r[0] + 1.2, t1 = r[0] + 7;
    if (busy(s - 5, s + 5, t0, t1, .2)) continue;
    shops.push([s, t1]);}
  sign(7, 1.0, (SA + LED_S) / 2, at((SA + LED_S) / 2, 3), 5.0, 0, 1, '候船区 · 登船口 →', '#173f7a');

  // ===== 4. 合并 + 灯光 =====
  {const gm = mergeGeometries(parts); gm.computeVertexNormals(); const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .55}); m.userData.noToy = true; bounce(m,.84); const me = new THREE.Mesh(gm, m); me.castShadow = false; me.receiveShadow = true; scene.add(me);}
  {const gm = mergeGeometries(LIT); const m = new THREE.MeshStandardMaterial({color: '#ffffff', emissive: '#fff8ec', emissiveIntensity: 1.1}); m.userData.noToy = true; scene.add(new THREE.Mesh(gm, m));}

  // ===== 5. 旅客：对端厅按距离限制人数、排队的、查验台里坐着边检民警 =====
  const FK = makeFolk(THREE);
  const sit = SEATS.filter((_, i) => (i * 7919) % 100 < 5).map(([s, t], i) => {const [x, z] = toW(s - .05, t); return {x, y: g, z, ry: face(1, 0), v: i * 3 + 1};});
  if (sit.length) FK.crowd(scene, sit, 'sit');
  const stand = [];
  qLanes.forEach((s, k) => {for (let j = 0; j < 6; j++) if ((k * 6 + j) % 3) {const t = qT0 + 2 + j * (qT1 - qT0 - 4) / 6; const [x, z] = toW(s, t); stand.push({x, y: g, z, ry: face(0, k % 2 ? -1 : 1), v: k * 7 + j});}});
  gq.forEach(([s, t], k) => {for (let j = 0; j < 3; j++) {const [x, z] = toW(s, t - 2 + j * 1.6); stand.push({x, y: g, z, ry: face(0, 1), v: 40 + k * 3 + j});}});
  booths.forEach(([s, t], k) => {if (k % 2 === 0) {const [x, z] = toW(s - 1.4, t); stand.push({x, y: g, z, ry: face(1, 0), v: 80 + k});}});
  xray.forEach(([s, t], k) => {let [x, z] = toW(s + 1.05, t + 2.1); stand.push({x, y: g, z, ry: face(0, -1), v: 140 + k}); [x, z] = toW(s - 5.3, t); stand.push({x, y: g, z, ry: face(1, 0), v: 150 + k}); [x, z] = toW(s - 6.4, t); stand.push({x, y: g, z, ry: face(1, 0), v: 160 + k});});
  const {stairs}=finishTerminal(ctx,T,{scene,booths,xray,gates,BS,LED_S,gateT0,gateT1,shops,busy,blk,stand,face});
  const updateVisibility=()=>{
    const cam=ctx.camera.position,[s,t]=toL(cam.x,cam.z);
    scene.visible=s>s0-65&&s<s1+65&&Math.abs(t)<152&&Math.abs(cam.y-g)<40&&
      (Math.abs(t)<38||T.distEdge(s,t)<65);
  };
  updateVisibility();ctx.onFrame.push(updateVisibility);
  if (stand.length) FK.crowd(scene, stand, 'stand');
  // 玩法设计 12-04（总策划急：用户站在「登船口」牌子下找不到能上船的口）：2 号、3 号登船口也能按 F 登船，
  //   和 cruise.js 南头尽头的 GATE 1 同一套（没值机提示先值机、没安检提示先安检），三个口谁近用谁；站位在检票台北边、闸机通道口前
  const board = [];
  {const g1 = T.IA.find(o => {try {return o.label()[0] === '登船';} catch (e) {return false;}});
    if (g1) {const [x1, z1] = toW(g1.s, g1.t); board.push({n: '登船口 GATE 1', s: g1.s, t: g1.t, x: x1, z: z1});
      for (const [gt, name] of [[gateT0, '2 号登船口'], [gateT1, '3 号登船口']]) {const s = LED_S - 3.2, t = gt + 1, [x, z] = toW(s, t); board.push({n: name, s, t, x, z});
        T.IA.push({s, t, r: 2.6, label: () => ['登船 · ' + name, g1.label()[1]], act: () => g1.act()});}}}
  const cops = booths.map(([s, t], k) => {const [x, z] = toW(s + 1.15, t); return {x, y: g, z, ry: face(-1, 0), v: 120 + k};});
  if (cops.length) FK.crowd(scene, cops, 'sit');

  const out = {stairs, xray: xray.length, booths: booths.length, gates: gates.length, seats: SEATS.length, seated: sit.length, standing: stand.length, shops: shops.length, lights: LIT.length,
    zones: {customs: [NA, NB], boarding: [SA, SB]}, led: {s: LED_S, t: ledT}, board};   // board：三个能登船的口（世界坐标），「去玩」和候船厅带路用
  ctx.cruiseHall = out; console.log('候船厅补满', out); return out;
}

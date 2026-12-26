// ---------- 厦大精修第 ④ 批：校门牌匾、芙蓉隧道涂鸦、共享单车、学生、校园导览（生图建模 2026-12-11）----------
// 校门：群贤校门、白城校门的模型在 assets/xmu/gate_*.glb（b_gates.py），这里只画门额「厦门大学」牌匾（json 的 sign）
// 芙蓉隧道：OSM way 151338217（西口 (815, 547)，往东一公里多）；只做西口门洞 + 里面 60 米能走的一段，两壁是学生涂鸦（画布现画），
//   尽头一面墙画着往里延伸的隧道。游戏地形在这一片是平的（没有山），所以做成：西口外 18 米下坡引道（地面用 ctx.terrainHoles / groundHoles 挖开，
//   跟地铁出入口同一套）→ 门脸 → 隧道整段埋在地面以下（顶比地面低 0.8 米）
// 共享单车：白城校门广场、芙蓉宿舍门口、群贤校门里、南光餐厅门口各一排；走近按 F 扫码（¥1.5）→ 切到游戏自带的「骑车」模式
// 学生：芙蓉湖一圈沿岸散步（离岸 5 米），校门、餐厅门口站着聊天；阶梯教室和宿舍里的学生在 xmu_rooms.js
// 校园导览接口（给「去玩」菜单用）：ctx.xmuTour
//   .stops                 [{id, name, x, z, yaw, d（一句介绍）, how（这里能玩什么）}]，按推荐顺序
//   .go(id)                传送到这一站的观景点（自动切步行），弹介绍；返回这一站
//   .start(id?)            开始带队导览：屏幕右侧一张小卡片「第 n/11 站 · 下一站」，按 ] 或点卡片去下一站，Esc 结束
//   .next() / .stop()      下一站 / 结束导览
//   .active                正在导览的那一站的下标（没在导览是 -1）
//   ctx.emit('xmuTour', {i, id}) 每到一站发一次（ctx.emit 存在时）
import {makeFolk} from './toyfolk.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const FONT = '"PingFang SC","Microsoft YaHei",sans-serif';
const KAI = '"STXingkai","STKaiti","KaiTi","Kaiti SC",serif';

export function makeXmuCampus(ctx, B) {
  const {THREE: T, scene} = ctx;
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const walkMode = () => ctx.getMode && ctx.getMode() === 'walk';
  const toW = (b, lx, lz) => {const c = Math.cos(b.face), s = Math.sin(b.face); return [b.c[0] + lx * c + lz * s, b.c[1] - lx * s + lz * c];};
  const cvTex = (w, h, draw) => {const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;};
  const MAT = o => {const m = new T.MeshStandardMaterial(Object.assign({roughness: .85}, o)); m.userData.toy = true; return m;};
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.style.display = 'none'; document.body.appendChild(pr);
  let prKey = '';
  const show = (t, s = '') => {const k = t + '|' + s; if (k === prKey) return; prKey = k; pr.style.display = t ? 'flex' : 'none'; if (t) pr.innerHTML = `<kbd>F</kbd><div><span>${t}</span><small>${s}</small></div>`;};
  const acts = [];                                   // {x, z, r, t, s, go, y?}

  // ================= 校门牌匾 =================
  const plaque = cvTex(1024, 256, (q, w, h) => {
    q.fillStyle = '#3b1d14'; q.fillRect(0, 0, w, h); q.strokeStyle = '#c9a24a'; q.lineWidth = 14; q.strokeRect(14, 14, w - 28, h - 28); q.lineWidth = 3; q.strokeRect(34, 34, w - 68, h - 68);
    q.fillStyle = '#e8c56a'; q.font = `bold 150px ${KAI}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('厦门大学', w / 2, h / 2 + 8);});
  const plaqueM = MAT({map: plaque, emissive: '#ffffff', emissiveMap: plaque, emissiveIntensity: .25});
  for (const k of ['gate_qunxian', 'gate_baicheng']) {const b = B[k]; if (!b || !b.sign) continue;
    for (const s of b.sign) {const m = new T.Mesh(new T.PlaneGeometry(s.w, s.h), plaqueM); m.position.set(s.lx, s.z, s.lz + (s.back ? -.02 : .02)); if (s.back) m.rotation.y = Math.PI; b.root.add(m);}}

  // 旧的西校门地标（xmmarks.js 的 xmgate：一面 44 米宽的花岗岩墙 + 金字）和新门楼叠在一起：藏起来，它的两段碰撞墙也拿掉（新门楼自带碰撞）
  //   xmmarks 比这里晚加载，所以每秒找一次，找到为止（最多两分钟）
  {const g = ctx.W?.lmk?.xmgate; let tries = 0; const hideOld = () => {
    const olds = scene.children.filter(o => o !== B.gate_qunxian.root && Math.hypot(o.position.x - g.c[0], o.position.z - g.c[1]) < .5);
    if (!olds.length) {if (++tries < 120) setTimeout(hideOld, 1000); return;}
    for (const o of olds) {o.visible = false; o.traverse(k => {if (k.isMesh) k.visible = false;}); o.userData.__det = false;}
    const c = Math.cos(g.face), s = Math.sin(g.face), P = (lx, lz) => [g.c[0] + lx * c + lz * s, g.c[1] - lx * s + lz * c];
    // main.js 已经把碰撞体按网格分了桶（同一个对象），所以不删，原地把它挪到远处（中心 ±15.25 米、宽 13.5 米的两块；车道修正可能缩过，按中心认）
    const spots = [P(-15.25, 0), P(15.25, 0)];
    for (const o of ctx.colliders || []) {if (!o.bb || !o.p) continue; const cx = (o.bb[0] + o.bb[2]) / 2, cz = (o.bb[1] + o.bb[3]) / 2, w = Math.max(o.bb[2] - o.bb[0], o.bb[3] - o.bb[1]);
      if (w > 8 && w < 16 && spots.some(([x, z]) => Math.hypot(cx - x, cz - z) < 1.2)) {o.p = [[1e6, 1e6], [1e6 + .1, 1e6], [1e6, 1e6 + .1]]; o.bb = [1e6, 1e6, 1e6 + .1, 1e6 + .1];}}};
    if (g && B.gate_qunxian) hideOld();}

  // ================= 芙蓉隧道 =================
  const TP = [815, 547], TD = (() => {const dx = 1818 - 815, dz = 477 - 547, l = Math.hypot(dx, dz); return [dx / l, dz / l];})();
  const TL = 60, TW = 6.0, TWALL = 1.8, TR = TW / 2;                     // 长、宽、直墙高、拱半径
  const t2w = (s, t) => [TP[0] + TD[0] * s - TD[1] * t, TP[1] + TD[1] * s + TD[0] * t];      // s 沿隧道往里，t 往左（面朝里）为正
  const w2t = (x, z) => {const dx = x - TP[0], dz = z - TP[1]; return [dx * TD[0] + dz * TD[1], -dx * TD[1] + dz * TD[0]];};
  const RL = 18, H0 = TWALL + .6 + TR;
  const Y0 = Math.min(...[-RL - 2, -RL / 2, 0, 20, 40, TL].map(s => ctx.ground(...t2w(s, 0))));
  const DEPTH = H0 + .8, YT = Y0 - DEPTH, sink = DEPTH;
  const tFloor = s => s <= -RL ? Y0 : s >= 0 ? YT : Y0 - DEPTH * (s + RL) / RL;      // 引道一路下坡，隧道里是平的
  {const hr = Math.atan2(TD[0], TD[1]), [hx, hz] = t2w(-RL / 2, 0), TH = ctx.terrainHoles;      // 地面挖洞（引道上面）
    (ctx.groundHoles = ctx.groundHoles || []).push({x: hx, z: hz, c: Math.cos(hr), s: Math.sin(hr), hl: RL / 2, hw: TR + .3});
    if (TH && TH.n.value < TH.A.value.length) {TH.A.value[TH.n.value].set(hx, hz, Math.sin(hr), Math.cos(hr)); TH.B.value[TH.n.value].set(TR + .3, RL / 2, 0, 0); TH.n.value++;}}
  {
    const g = new T.Group(); g.position.set(TP[0], 0, TP[1]); g.rotation.y = Math.atan2(TD[0], TD[1]); scene.add(g);   // 组内 +z = 往隧道里，+x = 往左
    const N = 30, seg = TL / N;
    // 地面（跟着下坡）、两面直墙（涂鸦）、拱顶
    const fpos = [], wallL = [], wallR = [];
    const floorG = new T.PlaneGeometry(TW, TL + RL, 1, N + 12); floorG.rotateX(-Math.PI / 2); floorG.translate(0, 0, (TL - RL) / 2);
    {const p = floorG.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, tFloor(p.getZ(i)));}
    floorG.computeVertexNormals();
    const asphalt = cvTex(256, 1024, (q, w, h) => {q.fillStyle = '#4b4d50'; q.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) {q.fillStyle = `rgba(${Math.random() < .5 ? 0 : 255},${Math.random() < .5 ? 0 : 255},255,${Math.random() * .05})`; q.fillRect(Math.random() * w, Math.random() * h, 3, 3);}
      q.fillStyle = '#d9c35a'; for (let y = 0; y < h; y += 64) q.fillRect(w / 2 - 3, y, 6, 36);});
    g.add(new T.Mesh(floorG, MAT({map: asphalt})));
    // 涂鸦：两边各 4 块画布，每块 15 米
    const ART = [
      ['毕业快乐', '#ff5d8f', '#2b2d42', 'heart'], ['芙蓉湖的黑天鹅', '#1d3557', '#f1faee', 'swan'], ['自强不息 止于至善', '#e63946', '#ffe8a3', 'star'],
      ['考研加油', '#06d6a0', '#073b4c', 'rocket'], ['我们的大学', '#ffbe0b', '#3a0ca3', 'sun'], ['南强 · 厦大', '#8338ec', '#ffdcf5', 'wave'],
      ['到此一游（不是）', '#118ab2', '#fff3b0', 'cat'], ['下课去白城看海', '#ff7f11', '#0b3954', 'wave2']];
    const artTex = ([txt, bg, fg, kind], i) => cvTex(1024, 128, (q, w, h) => {
      const gr = q.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, bg); gr.addColorStop(.5, fg === '#2b2d42' ? '#ffd6e0' : bg); gr.addColorStop(1, bg); q.fillStyle = gr; q.fillRect(0, 0, w, h);
      for (let k = 0; k < 26; k++) {q.fillStyle = `hsla(${(k * 47 + i * 60) % 360},85%,${55 + (k % 3) * 10}%,.55)`; q.beginPath(); q.arc((k * 97 + i * 31) % w, (k * 53) % h, 6 + (k % 5) * 6, 0, 6.3); q.fill();}
      q.lineWidth = 5; q.strokeStyle = fg; q.fillStyle = fg;
      const cx = 140, cy = h / 2;
      if (kind === 'heart') {q.beginPath(); q.moveTo(cx, cy + 30); q.bezierCurveTo(cx - 60, cy - 10, cx - 30, cy - 50, cx, cy - 20); q.bezierCurveTo(cx + 30, cy - 50, cx + 60, cy - 10, cx, cy + 30); q.fill();}
      if (kind === 'swan') {q.beginPath(); q.ellipse(cx, cy + 18, 46, 18, 0, 0, 6.3); q.fill(); q.lineWidth = 10; q.beginPath(); q.moveTo(cx + 26, cy + 8); q.quadraticCurveTo(cx + 52, cy - 34, cx + 30, cy - 46); q.stroke(); q.fillStyle = '#e63946'; q.fillRect(cx + 22, cy - 52, 14, 8);}
      if (kind === 'star' || kind === 'sun') {q.beginPath(); for (let k = 0; k < 10; k++) {const r = k % 2 ? 18 : 44, a = k * Math.PI / 5 - Math.PI / 2; q.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);} q.closePath(); q.fill();}
      if (kind === 'rocket') {q.beginPath(); q.moveTo(cx, cy - 50); q.lineTo(cx + 18, cy + 20); q.lineTo(cx - 18, cy + 20); q.closePath(); q.fill(); q.fillStyle = '#ff9f1c'; q.beginPath(); q.moveTo(cx - 10, cy + 22); q.lineTo(cx, cy + 50); q.lineTo(cx + 10, cy + 22); q.fill();}
      if (kind === 'wave' || kind === 'wave2') {q.lineWidth = 8; for (let r = 0; r < 3; r++) {q.beginPath(); for (let x = 60; x < 230; x += 4) q.lineTo(x, cy - 20 + r * 20 + Math.sin(x / 16 + r) * 9); q.stroke();}}
      if (kind === 'cat') {q.beginPath(); q.arc(cx, cy + 6, 34, 0, 6.3); q.fill(); q.beginPath(); q.moveTo(cx - 30, cy - 10); q.lineTo(cx - 22, cy - 44); q.lineTo(cx - 6, cy - 22); q.moveTo(cx + 30, cy - 10); q.lineTo(cx + 22, cy - 44); q.lineTo(cx + 6, cy - 22); q.fill();}
      q.font = `bold 66px ${FONT}`; q.textBaseline = 'middle'; q.lineWidth = 10; q.strokeStyle = 'rgba(0,0,0,.55)'; q.strokeText(txt, 260, cy + 4); q.fillStyle = fg; q.fillText(txt, 260, cy + 4);
      q.font = `22px ${FONT}`; q.fillStyle = 'rgba(255,255,255,.8)'; q.fillText(`20${14 + i} 级`, w - 140, h - 22);});
    for (let k = 0; k < 8; k++) {
      const side = k < 4 ? 1 : -1, s0 = (k % 4) * 15, tex = artTex(ART[k], k), m = MAT({map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .45});
      const geo = new T.PlaneGeometry(15, TWALL + 1.2, 6, 1); geo.rotateY(side > 0 ? -Math.PI / 2 : Math.PI / 2);     // 面朝隧道里面；字从外往里读
      const p = geo.attributes.position; for (let i = 0; i < p.count; i++) {const z = s0 + 7.5 + p.getZ(i); p.setXYZ(i, side * TR, tFloor(z) + p.getY(i) + (TWALL + 1.2) / 2 - .6, z);}
      geo.computeVertexNormals(); g.add(new T.Mesh(geo, m));
    }
    // 拱顶（半圆，里面朝里）+ 顶灯条
    const vault = new T.CylinderGeometry(TR, TR, TL, 16, N, true, -Math.PI / 2, Math.PI); vault.rotateX(-Math.PI / 2); vault.translate(0, 0, TL / 2);
    {const p = vault.attributes.position; for (let i = 0; i < p.count; i++) {const z = p.getZ(i); p.setY(i, Math.max(0, p.getY(i)) + tFloor(z) + TWALL + .6);}}
    vault.computeVertexNormals();
    g.add(new T.Mesh(vault, MAT({color: '#d8d2c6', side: T.BackSide, emissive: '#3a352c', emissiveIntensity: .6})));
    const lampM = MAT({color: '#ffffff', emissive: '#fff3d0', emissiveIntensity: 1.4});
    for (let s = 3; s < TL; s += 6) {const l = new T.Mesh(new T.BoxGeometry(.3, .06, 1.6), lampM); l.position.set(0, tFloor(s) + TWALL + .6 + TR - .05, s); g.add(l);}
    // 尽头：画着往里延伸的隧道
    const endT = cvTex(512, 512, (q, w, h) => {q.fillStyle = '#2a2a2c'; q.fillRect(0, 0, w, h);
      for (let r = 10; r > 0; r--) {const k = r / 10; q.fillStyle = `rgba(216,210,198,${.15 + .85 * k})`; q.beginPath(); q.arc(w / 2, h * .62, 250 * k, Math.PI, 0); q.lineTo(w / 2 + 250 * k, h * .62 + 140 * k); q.lineTo(w / 2 - 250 * k, h * .62 + 140 * k); q.fill(); q.fillStyle = '#3a3a3e'; q.beginPath(); q.arc(w / 2, h * .62, 236 * k, Math.PI, 0); q.lineTo(w / 2 + 236 * k, h * .62 + 132 * k); q.lineTo(w / 2 - 236 * k, h * .62 + 132 * k); q.fill();}
      q.fillStyle = '#fff6d8'; q.beginPath(); q.arc(w / 2, h * .62, 12, 0, 6.3); q.fill();
      q.fillStyle = '#ffd166'; q.font = `bold 34px ${FONT}`; q.textAlign = 'center'; q.fillText('隧道还长着呢（约 1 公里）', w / 2, 70); q.font = `24px ${FONT}`; q.fillStyle = '#ddd'; q.fillText('这一段暂时只开放到这里', w / 2, 110);});
    const endM = MAT({map: endT, emissive: '#ffffff', emissiveMap: endT, emissiveIntensity: .5});
    const endP = new T.Mesh(new T.PlaneGeometry(TW, TWALL + .6 + TR), endM); endP.rotation.y = Math.PI; endP.position.set(0, tFloor(TL) + (TWALL + .6 + TR) / 2, TL - .05); g.add(endP);
    // 引道两边的挡土墙（花岗岩，顶上出地面 0.9 米当栏杆）+ 门脸（带拱洞的墙，从隧道底一直砌到地面栏杆）+「芙蓉隧道」牌子
    const stone = cvTex(256, 256, (q, w, h) => {q.fillStyle = '#c9c0ae'; q.fillRect(0, 0, w, h); q.strokeStyle = 'rgba(90,80,65,.45)'; q.lineWidth = 3; for (let y = 0; y <= h; y += 32) {q.beginPath(); q.moveTo(0, y); q.lineTo(w, y); q.stroke(); for (let x = (y / 32) % 2 ? 0 : 32; x < w; x += 64) {q.beginPath(); q.moveTo(x, y); q.lineTo(x, y + 32); q.stroke();}}});
    stone.wrapS = stone.wrapT = T.RepeatWrapping; stone.repeat.set(.25, .25);
    const stoneM = MAT({map: stone});
    for (const sx of [-1, 1]) {
      const geo = new T.PlaneGeometry(RL, 1, 12, 1); geo.rotateY(sx > 0 ? -Math.PI / 2 : Math.PI / 2);
      const p = geo.attributes.position; for (let i = 0; i < p.count; i++) {const z = -RL / 2 + p.getZ(i), top = p.getY(i) > 0; p.setXYZ(i, sx * TR, top ? Y0 + .9 : tFloor(z) - .2, z);}
      geo.computeVertexNormals(); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getZ(i), p.getY(i)); g.add(new T.Mesh(geo, stoneM));
      const cap = new T.Mesh(new T.BoxGeometry(.5, .16, RL + .5), MAT({color: '#e2dccf'})); cap.position.set(sx * (TR + .2), Y0 + .98, -RL / 2); g.add(cap);
      const back = new T.Mesh(new T.BoxGeometry(.4, .9, RL), stoneM); back.position.set(sx * (TR + .2), Y0 + .45, -RL / 2); g.add(back);
    }
    const FW = TW + .8, FH = DEPTH + .9;
    const sh = new T.Shape(); sh.moveTo(-FW / 2, 0); sh.lineTo(FW / 2, 0); sh.lineTo(FW / 2, FH); sh.lineTo(-FW / 2, FH); sh.closePath();
    const hole = new T.Path(); hole.moveTo(-TR, 0); hole.lineTo(TR, 0); hole.lineTo(TR, TWALL + .6); hole.absarc(0, TWALL + .6, TR, 0, Math.PI, false); hole.lineTo(-TR, 0); sh.holes.push(hole);
    const fg = new T.ExtrudeGeometry(sh, {depth: .6, bevelEnabled: false, curveSegments: 12}); fg.translate(0, YT, -.6);
    const fuv = fg.attributes.uv; for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getX(i) * .25, fuv.getY(i) * .25);
    g.add(new T.Mesh(fg, stoneM));
    const xcap = new T.Mesh(new T.BoxGeometry(FW + .4, .16, .5), MAT({color: '#e2dccf'})); xcap.position.set(0, Y0 + .98, -.3); g.add(xcap);
    const sign = cvTex(512, 128, (q, w, h) => {q.fillStyle = '#2f3b33'; q.fillRect(0, 0, w, h); q.fillStyle = '#f2e6c4'; q.font = `bold 78px ${KAI}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('芙蓉隧道', w / 2, h / 2 + 4);});
    const sg = new T.Mesh(new T.PlaneGeometry(3.6, .9), MAT({map: sign, emissive: '#ffffff', emissiveMap: sign, emissiveIntensity: .3})); sg.rotation.y = Math.PI; sg.position.set(0, YT + H0 + (FH - H0) / 2 - .1, -.62); g.add(sg);
    // 碰撞、地面
    ctx.surfaces.push((x, z, y) => {const [s, t] = w2t(x, z); if (s < -RL || s > TL || Math.abs(t) > TR + .3) return null; const f = tFloor(s); return y < Math.max(f, YT) + H0 + 1 && y > f - 3 ? f : null;});
    (ctx.blockers = ctx.blockers || []).push((x, z, y) => {const [s, t] = w2t(x, z); if (s < -RL - 1 || s > TL + 1 || Math.abs(t) > TR + 1) return false;
      const at = Math.abs(t);
      if (s < 0 && at > TR - .35 && at < TR + .45 && y < Y0 + .9) return true;                   // 引道两边挡土墙 / 栏杆
      if (s > -.4 && s < .4 && at < TR + .45 && y > Y0 - .6 && y < Y0 + .9) return true;           // 门脸顶上的横栏杆（站在地面上别掉进引道）
      if (s >= 0 && y < YT + H0 && (at > TR - .35 || s > TL - .4)) return true;                   // 隧道两壁、尽头
      return false;});
    (ctx.freeZones = ctx.freeZones || []).push((x, z, y) => {const [s, t] = w2t(x, z); return s > .5 && s < TL && Math.abs(t) < TR && y < YT + H0;});
    acts.push({x: t2w(30, 0)[0], z: t2w(30, 0)[1], r: 26, inTunnel: true, t: '看涂鸦', s: '芙蓉隧道 · 一届届学生画的', go: () => {
      const [s, t] = w2t(ctx.__P.x, ctx.__P.z), k = Math.max(0, Math.min(3, Math.floor(s / 15))) + (t > 0 ? 0 : 4), a = ART[k];
      toast(`涂鸦：「${a[0]}」`, `芙蓉隧道 · 20${14 + k} 级学生画的 · 拍照留念一张`); ctx.emit && ctx.emit('photo', 'xmu_tunnel');}});
    ctx.xmuTunnel = {TP, TD, t2w, w2t, Y0, YT, RL, TL, floor: tFloor};
  }

  // ================= 共享单车 =================
  const FK = makeFolk(T);
  const bikeGeo = (() => {
    const parts = [], add = (g, x, y, z, rx = 0, ry = 0, rz = 0) => {g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); parts.push(g.index ? g.toNonIndexed() : g);};
    const bar = (a, b, r = .025) => {const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), g = new T.CylinderGeometry(r, r, L, 5); g.translate(0, L / 2, 0);
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); g.applyQuaternion(q); g.translate(...a); parts.push(g.toNonIndexed());};
    bar([0, .33, -.5], [0, .62, -.12]); bar([0, .62, -.12], [0, .66, .32]); bar([0, .33, -.5], [0, .56, .38]); bar([0, .33, .5], [0, .66, .32]); bar([0, .33, .5], [0, .34, -.05]);
    bar([0, .62, -.12], [0, .82, -.18]); bar([0, .66, .32], [0, .98, .38]);
    add(new T.BoxGeometry(.2, .05, .26), 0, .85, -.2); add(new T.BoxGeometry(.5, .03, .03), 0, .98, .38); add(new T.BoxGeometry(.32, .2, .26), 0, .9, .58);   // 座、车把、车筐
    const frame = mergeGeometries(parts); parts.length = 0;
    add(new T.TorusGeometry(.32, .028, 5, 14), 0, .33, -.5, 0, Math.PI / 2); add(new T.TorusGeometry(.32, .028, 5, 14), 0, .33, .5, 0, Math.PI / 2);
    return {frame, wheel: mergeGeometries(parts)};
  })();
  const RACKS = [];
  const rackAlong = (b, l0, l1, lz, col) => {if (!b) return; const n = Math.floor(Math.abs(l1 - l0) / .85); const L = []; for (let i = 0; i < n; i++) {const lx = l0 + (l1 - l0) * i / (n - 1 || 1); const [x, z] = toW(b, lx, lz); L.push([x, z, b.face + Math.PI]);} RACKS.push({L, col, b});};
  rackAlong(B.fr_2, 7, 19, 13.5, '#f2c230'); rackAlong(B.fr_1, -22, -11, 13.5, '#3d9bd6');
  rackAlong(B.ng_canteen, -10, 2, 12, '#f2c230'); rackAlong(B.gate_qunxian, -9, 9, -9, '#3d9bd6');
  if (B.gate_baicheng) {const b = B.gate_baicheng; rackAlong(b, -15, -3, -14, '#f2c230'); rackAlong(b, 3, 15, -14, '#3d9bd6');}
  {const all = RACKS.flatMap(r => r.L.map(p => [...p, r.col])), fm = MAT({color: '#ffffff'}), wm = MAT({color: '#2a2a2c'});
    const IF = new T.InstancedMesh(bikeGeo.frame, fm, all.length), IW = new T.InstancedMesh(bikeGeo.wheel, wm, all.length), M4 = new T.Matrix4(), Q = new T.Quaternion(), C = new T.Color();
    all.forEach(([x, z, ry, col], i) => {M4.compose(new T.Vector3(x, ctx.ground(x, z), z), Q.setFromAxisAngle(new T.Vector3(0, 1, 0), ry), new T.Vector3(1, 1, 1)); IF.setMatrixAt(i, M4); IW.setMatrixAt(i, M4); IF.setColorAt(i, C.set(col));});
    IF.castShadow = IW.castShadow = true; scene.add(IF, IW);
    for (const r of RACKS) {const [x0, z0] = r.L[0], [x1, z1] = r.L[r.L.length - 1];
      acts.push({x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2 + 2.5, t: '扫码骑共享单车', s: '¥1.5 · 骑游戏里的电动车（按 2 下车）', go: () => {
        const res = ctx.game?.consume ? ctx.game.consume({n: '共享单车', p: 1.5, where: '厦大', key: 'xmu_bike', cd: 2}) : {ok: true};
        if (!res.ok) {toast('共享单车', res.msg || '扫不上码'); return;}
        toast('扫码成功', '车锁「咔哒」一声开了 · 校园里慢点骑'); dispatchEvent(new KeyboardEvent('keydown', {code: 'Digit4', key: '4'})); setTimeout(() => dispatchEvent(new KeyboardEvent('keyup', {code: 'Digit4', key: '4'})), 50);}});}
  }

  // ================= 学生 =================
  const LOOK = n => Array.from({length: n}, (_, i) => i);
  const walkers = [];
  {
    const SW = ctx.xmuSwans; const ring = SW && SW.lake ? SW.lake : null;
    if (ring) {
      let cx = 0, cz = 0; for (const [x, z] of ring) {cx += x; cz += z;} cx /= ring.length; cz /= ring.length;
      const path = ring.map(([x, z]) => {const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1; return [x + dx / l * 5, z + dz / l * 5];});
      const segL = path.map((p, i) => Math.hypot(path[(i + 1) % path.length][0] - p[0], path[(i + 1) % path.length][1] - p[1])), tot = segL.reduce((a, b) => a + b, 0);
      const at = d => {d = ((d % tot) + tot) % tot; for (let i = 0; i < path.length; i++) {if (d <= segL[i]) {const a = path[i], b = path[(i + 1) % path.length], t = d / (segL[i] || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])];} d -= segL[i];} return [path[0][0], path[0][1], 0];};
      for (let i = 0; i < 40; i++) walkers.push({at, d: tot * i / 40 + (i % 3) * 1.2, v: (i % 2 ? 1 : -1) * (.9 + (i % 5) * .12), side: (i % 3 - 1) * .8});
    }
    const items = walkers.map((w, i) => {const [x, z] = w.at(w.d); return {x, y: ctx.ground(x, z), z, ry: 0, v: i};});
    const WC = items.length ? FK.crowd(scene, items, 'stand') : null;
    // 站着聊天的几堆人：校门、餐厅、宿舍门口
    const groups = [];
    const near = (b, lx, lz, n) => {if (!b) return; const [x0, z0] = toW(b, lx, lz); for (let k = 0; k < n; k++) {const a = k / n * 6.28, x = x0 + Math.cos(a) * 1.1, z = z0 + Math.sin(a) * 1.1; groups.push({x, y: ctx.ground(x, z), z, ry: Math.atan2(x0 - x, z0 - z), v: (k * 5 + groups.length) % 16});}};
    near(B.gate_baicheng, -4, -12, 4); near(B.gate_qunxian, 6, -8, 3); near(B.ng_canteen, -6, 5, 4); near(B.fr_2, -12, 6, 3); near(B.fr_3, 14, 6, 3);
    if (groups.length) FK.crowd(scene, groups, 'stand');
    let tAcc = 0;
    (ctx.onFrame = ctx.onFrame || []).push(dt => {
      if (!WC || !ctx.camera) return; tAcc += dt; if (tAcc < 1 / 20) return; const d0 = tAcc; tAcc = 0;
      const cam = ctx.camera.position; if (Math.hypot(cam.x - 385, cam.z - 413) > 500) return;
      walkers.forEach((w, i) => {w.d += w.v * d0; const [x, z, a] = w.at(w.d), ry = w.v > 0 ? a : a + Math.PI, ox = Math.cos(a) * w.side, oz = -Math.sin(a) * w.side; WC.set(i, x + ox, ctx.ground(x + ox, z + oz), z + oz, ry);});
      for (const im of WC.ims) im.instanceMatrix.needsUpdate = true;
    });
  }

  // ================= 校园导览 =================
  const S = [];
  const stop = (id, name, at, d, how, pitch) => {if (!at) return; const o = {id, name, x: at[0], z: at[1], yaw: at[2] ?? 0, d, how}; if (pitch !== undefined) o.pitch = pitch; S.push(o);};
  const fromB = (k, lx, lz, back = 1) => {const b = B[k]; if (!b) return null; const [x, z] = toW(b, lx, lz); return [x, z, b.face + (back ? Math.PI : 0)];};
  const doorOf = (k, out = 3) => {const b = B[k]; if (!b?.door) return null; const [dx, dz] = b.door; return [dx + Math.sin(b.face) * out, dz + Math.cos(b.face) * out, b.face + Math.PI];};
  const lakeView = () => {const SW = ctx.xmuSwans; if (!SW?.lake) return null; const [cx, cz] = SW.center;      // 东岸（宿舍那边）离岸 6 米，面朝湖心
    let best = SW.lake[0]; for (const q of SW.lake) if (q[0] - cx > best[0] - cx) best = q;
    const dx = best[0] - cx, dz = best[1] - cz, l = Math.hypot(dx, dz) || 1, x = best[0] + dx / l * 6, z = best[1] + dz / l * 6; return [x, z, Math.atan2(cx - x, cz - z)];};
  stop('gate_qunxian', '西校门（群贤校门）', fromB('gate_qunxian', 0, 16), '厦大正门，面朝思明南路，三座歇山顶门楼，门额写着「厦门大学」；进门就是群贤楼群', '门口有共享单车');
  stop('qunxian', '群贤楼群', fromB('qx_center', 0, 55), '1921 年建校时最早盖的一批楼，陈嘉庚先生铜像立在楼前花坛里', '绕着铜像走一圈');
  stop('furong_lake', '芙蓉湖', lakeView(), '校园正中的湖，湖里有黑天鹅', '湖边按 F 喂黑天鹅');
  stop('jiageng', '嘉庚楼群 · 颂恩楼', B.jg_songen ? [...toW(B.jg_songen, 75, 0), B.jg_songen.face - Math.PI / 2] : null, '芙蓉湖西岸的五栋楼，中间最高的是颂恩楼，红砖拱廊裙座、橙红瓦重檐', '');
  if (B.jg_c) {const [x, z] = toW(B.jg_c, 35, 0); stop('lecture', '嘉庚三 · 阶梯教室', [x, z, B.jg_c.face - Math.PI / 2], '翼楼两头的门进去是阶梯教室', '入座上课，课堂小测 5 题');}
  stop('library', '图书馆', B.lib_main?.door ? [B.lib_main.door[0], B.lib_main.door[1] + 6, Math.PI] : null, '红砖坡顶、几进院落的图书馆', '从南门走进阅览室，在桌前自习');
  stop('dorm', '芙蓉宿舍', doorOf('fr_2', 6), '芙蓉一到四四栋宿舍楼围着芙蓉湖，朝湖一面是一层层拱券外廊', '沿门厅楼梯上楼，在四人间午睡、学习');
  stop('canteen', '南光餐厅', doorOf('ng_canteen', 6), '学生食堂', '从正门走到窗口按 F 打饭：沙茶面、海蛎煎……');
  stop('jiannan', '建南大会堂', B.jn_hall ? (() => {const b = B.jn_hall, [x, z] = toW(b, 0, 60); return [x, z, b.face + Math.PI];})() : null, '1954 年落成，陈嘉庚先生主持兴建，国内高校里座位最多的大礼堂之一', '走进去，在走道上按 F 入座看演出');
  {const [x, z] = [TP[0] - TD[0] * 24, TP[1] - TD[1] * 24]; stop('tunnel', '芙蓉隧道', [x, z, Math.atan2(TD[0], TD[1])], '穿山的人行隧道，两壁画满了一届届学生的涂鸦', '走进去按 F 看涂鸦');}
  stop('gate_baicheng', '白城校门', fromB('gate_baicheng', 0, -24, 0), '校区南边的门楼，正面朝演武路高架和白城沙滩，前后都挂「厦门大学」门额；从高架上开车经过正好平视门额', '门里这片广场有共享单车', .14);
  const card = document.createElement('div');
  card.style.cssText = `position:fixed;right:16px;top:42%;z-index:55;width:250px;background:rgba(24,28,34,.9);color:#f4efe4;border-radius:12px;padding:12px 14px;font:14px ${FONT};display:none;cursor:pointer;box-shadow:0 6px 24px rgba(0,0,0,.35)`;
  document.body.appendChild(card);
  const tour = {stops: S, active: -1};
  const findI = id => typeof id === 'number' ? id : S.findIndex(s => s.id === id);
  tour.go = (id) => {const i = findI(id), s = S[i]; if (!s) return null;
    if (!walkMode()) {dispatchEvent(new KeyboardEvent('keydown', {code: 'Digit2', key: '2'})); setTimeout(() => dispatchEvent(new KeyboardEvent('keyup', {code: 'Digit2', key: '2'})), 50);}
    const P = ctx.__P; P.x = s.x; P.z = s.z; P.y = ctx.ground(s.x, s.z) + .1; P.vy = 0; P.air = false; P.yaw = s.yaw; P.pitch = s.pitch ?? -.05;
    toast(s.name, s.d + (s.how ? ' · ' + s.how : '')); ctx.emit && ctx.emit('xmuTour', {i, id: s.id}); return s;};
  const renderCard = () => {const i = tour.active, s = S[i]; if (!s) {card.style.display = 'none'; return;}
    const nx = S[i + 1]; card.style.display = 'block';
    card.innerHTML = `<div style="opacity:.7;font-size:12px">厦大校园导览 · 第 ${i + 1}/${S.length} 站</div><div style="font-size:17px;margin:4px 0">${s.name}</div><div style="opacity:.85;line-height:1.45">${s.how || s.d}</div><div style="margin-top:8px;color:#f5c26b">${nx ? `下一站：${nx.name}（按 ] 或点这里）` : '最后一站了（按 ] 结束）'}</div><div style="opacity:.55;font-size:12px;margin-top:2px">Esc 结束导览</div>`;};
  tour.start = (id = 0) => {tour.active = Math.max(0, findI(id)); tour.go(tour.active); renderCard(); return S[tour.active];};
  tour.next = () => {if (tour.active < 0) return tour.start(0); if (tour.active >= S.length - 1) {tour.stop(); toast('厦大导览结束', '一圈走下来，记得去芙蓉湖边喂喂黑天鹅'); return null;} tour.active++; tour.go(tour.active); renderCard(); return S[tour.active];};
  tour.stop = () => {tour.active = -1; renderCard();};
  card.addEventListener('click', () => tour.next());
  addEventListener('keydown', e => {if (tour.active < 0) return; if (e.code === 'BracketRight') {tour.next(); e.preventDefault();} else if (e.code === 'Escape') tour.stop();});
  ctx.xmuTour = tour;

  // ================= F 交互 =================
  let cur = null, uiT = 0;
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || !cur || !walkMode()) return; e.stopImmediatePropagation(); e.preventDefault(); cur.go();});
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    uiT -= dt; if (uiT > 0) return; uiT = .15; const P = ctx.__P; cur = null;
    if (!P || !walkMode()) {show(''); return;}
    const [s, t] = w2t(P.x, P.z), inT = s > 1 && s < TL && Math.abs(t) < TR && P.y < YT + H0;
    for (const a of acts) {if (a.inTunnel ? !inT : (Math.hypot(P.x - a.x, P.z - a.z) > a.r || Math.abs(P.y - ctx.ground(P.x, P.z)) > 3)) continue; cur = a; show(a.t, a.s); return;}
    show('');
  });
  return {tour, racks: RACKS};
}

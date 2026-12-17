// ---------- 商场店面装饰 · 通用版（地编 2026-12-12，总策划：SM 二期 / 万象城套第 ② 批那一套）----------
// 不照抄各商场的布局规则：直接在商场组里找「店面玻璃」那张合并网格（透明、不透明度 < 0.1、没贴图），把三角形两两拼回一块块竖直玻璃板，
// 每块玻璃 = 一间店面：底边两端、玻璃顶高；走廊在哪一侧用商场自己的 blocker 判断（店里挡人、走廊不挡）。让出去的铺位本来就没有玻璃，自然跳过。
// 每块加：地面暖色倒影（橱窗暖光 → 深色门头 → 招牌亮线，渐隐）、橱窗里两束淡光锥 + 店内陈列光斑、玻璃两道斜高光、门楣上沿描边、
//   玻璃两头壁柱饰面（石材 / 大理石）、玻璃上方吊顶下一条灯槽。合成几张网格挂在场景里（坐标就是世界坐标）。
// 调用：dressByGlass(ctx, I, {name, pillar: 'stone' | 'marble', trim: 'steel' | 'gold', env})；?olddress 关
export function dressByGlass(ctx, I, opt = {}) {
  const T = ctx.THREE;
  if (/[?&]olddress\b/.test(location.search) || !I || !I.inner) return null;
  // ---- 找店面玻璃 ----
  let glass = null;
  I.inner.traverse(o => {if (glass || !o.isMesh || !o.material || Array.isArray(o.material)) return; const m = o.material; if (m.transparent && m.opacity < .1 && !m.map && o.geometry.attributes.position.count >= 6) glass = o;});
  if (!glass) return {panels: 0};
  glass.updateMatrixWorld(true);
  const pa = glass.geometry.attributes.position, v = new T.Vector3(), P = [];
  for (let i = 0; i < pa.count; i++) {v.fromBufferAttribute(pa, i).applyMatrix4(glass.matrixWorld); P.push([v.x, v.y, v.z]);}
  const panels = [];
  for (let i = 0; i + 5 < P.length; i += 6) {const q = P.slice(i, i + 6), ys = q.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (y1 - y0 < 1.8) continue;
    const low = q.filter(p => p[1] < y0 + .05), A = low[0]; let B = A, dmax = 0; for (const p of low) {const d = Math.hypot(p[0] - A[0], p[2] - A[2]); if (d > dmax) {dmax = d; B = p;}}
    if (dmax < 3) continue;   // 能进的店门两边的半块玻璃（不到 3 米）不算：那几间店里另有陈列，光锥会飘在店里
    panels.push({a: [A[0], A[2]], b: [B[0], B[2]], y0, y1, L: dmax});}
  // 去重（双面 / 重复的板）
  const uniq = []; for (const p of panels) if (!uniq.some(u => Math.hypot((u.a[0] + u.b[0]) / 2 - (p.a[0] + p.b[0]) / 2, (u.a[1] + u.b[1]) / 2 - (p.a[1] + p.b[1]) / 2) < .5 && Math.abs(u.y0 - p.y0) < .5)) uniq.push(p);
  // 地面：原来接近纯白，倒影看不出 → 调成浅灰、自发光减半（只动 mall_finish 认出来的抛光地面材质）
  if (opt.grayFloor) {const seen = new Set(); I.inner.traverse(o => {if (!o.isMesh) return; for (const m of [].concat(o.material)) {if (!m || seen.has(m) || !m.userData.mfU) continue; seen.add(m); m.color.multiplyScalar(opt.grayFloor === true ? .86 : opt.grayFloor); m.emissiveIntensity *= opt.grayFloor === true ? .5 : .35;}});}
  // 地面换大理石大板（万象城，总策划 12-12）：1.2 米见方、暖灰米色、明显石纹；贴图一张 = 3 × 3 块 = 3.6 米（商场地面 uv 是 4 米一张 → repeat 4 / 3.6）
  if (opt.marbleFloor) {const c = document.createElement('canvas'); c.width = c.height = 1024; const g2 = c.getContext('2d'); let s2 = 4242; const R = () => (s2 = (s2 * 16807) % 2147483647) / 2147483647;
    const S = 1024 / 3; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {const x0 = i * S, y0 = j * S, base = ['#d9cdb8', '#d2c5ae', '#ddd2bf', '#cfc2aa'][(i + 2 * j) % 4];
      g2.fillStyle = base; g2.fillRect(x0, y0, S, S); g2.save(); g2.beginPath(); g2.rect(x0, y0, S, S); g2.clip();
      for (let k = 0; k < 900; k++) {g2.fillStyle = `rgba(${R() < .5 ? '255,250,240' : '150,135,115'},${R() * .12})`; g2.fillRect(x0 + R() * S, y0 + R() * S, 2 + R() * 3, 2 + R() * 3);}
      const ang = R() * Math.PI; for (let k = 0; k < 7; k++) {g2.strokeStyle = `rgba(${R() < .6 ? '120,108,96' : '175,160,140'},${.25 + R() * .4})`; g2.lineWidth = .8 + R() * 2.6; g2.beginPath();   // 石纹：同一块里大致同向的几道弯纹
        let x = x0 + R() * S, y = y0 + R() * S; g2.moveTo(x, y); for (let t = 0; t < 9; t++) {x += Math.cos(ang) * 45 + (R() - .5) * 30; y += Math.sin(ang) * 45 + (R() - .5) * 30; g2.lineTo(x, y);} g2.stroke();}
      g2.restore(); g2.fillStyle = 'rgba(90,80,68,.55)'; g2.fillRect(x0, y0, S, 2); g2.fillRect(x0, y0, 2, S);}   // 板缝
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4 / 3.6, 4 / 3.6); t.anisotropy = 8;
    // 只认真正的大片地面：抛光地面材质里，网格水平跨度 > 40 米、本身很扁的那种（颜色按线性值判断浅色，> 0.25）
    const big = new Set(), bb = new T.Box3(); I.inner.traverse(o => {if (!o.isMesh || Array.isArray(o.material)) return; const m = o.material; if (!m || !m.userData.mfU || m.map) return;
      bb.setFromObject(o); if (bb.max.x - bb.min.x > 40 && bb.max.z - bb.min.z > 40 && .3 * m.color.r + .59 * m.color.g + .11 * m.color.b > .25) big.add(m);});
    for (const m of big) {m.map = t; m.color.set('#f2ece2'); if (m.normalScale) m.normalScale.set(.05, .05); m.emissiveIntensity *= .8; m.needsUpdate = true;}}
  // ---- 贴图、材质 ----
  const cvs = (w, h, f) => {const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;};
  let rs = 1777; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  const RK = opt.reflK ?? 1, reflT = cvs(64, 256, (g, w, h) => {for (let y = 0; y < h; y++) {const vv = y / h, fade = Math.pow(1 - vv, 1.0); let col = '255,222,176', a = Math.min(.9, .55 * RK);
      if (vv >= .5 && vv < .63) {col = '40,44,52'; a = Math.min(.9, .38 * RK);} else if (vv >= .63 && vv < .7) {col = '255,255,255'; a = Math.min(.95, .75 * RK);} else if (vv >= .7) a = 0;
      g.fillStyle = `rgba(${col},${a * fade})`; g.fillRect(0, y, w, 1);}
    for (let k = 0; k < 16; k++) {g.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '120,90,60'},${.08 + rnd() * .12})`; g.fillRect(rnd() * w, 0, 1 + rnd() * 3, h * .48);}});
  reflT.colorSpace = T.NoColorSpace; reflT.flipY = false;
  const radT = cvs(64, 64, (g, w) => {const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w);});
  const coneT = cvs(8, 64, (g, w, h) => {const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.25, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);});
  const hiT = cvs(32, 8, (g, w, h) => {const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);});
  const marble = opt.pillar === 'marble';
  const pillT = cvs(256, 512, (g, w, h) => {g.fillStyle = marble ? '#e2d2b2' : '#cbb898'; g.fillRect(0, 0, w, h);   // 12-12 总策划：万象城大理石用米黄配灰纹，和白墙拉开   // 暖灰米黄石纹（竖向纹理 + 颗粒）/ 米白大理石（灰色细纹）
    if (!marble) for (let k = 0; k < 60; k++) {const x = rnd() * w, wd = 2 + rnd() * 9; g.fillStyle = `rgba(${rnd() < .55 ? '150,132,104' : '232,222,200'},${.25 + rnd() * .35})`; g.fillRect(x, 0, wd, h);}
    if (marble) for (let k = 0; k < 22; k++) {g.strokeStyle = `rgba(${rnd() < .6 ? '105,104,108' : '150,140,125'},${.3 + rnd() * .4})`; g.lineWidth = .8 + rnd() * 2.2; g.beginPath(); let x = rnd() * w, y = 0; g.moveTo(x, y); while (y < h) {x += (rnd() - .5) * 40; y += 20 + rnd() * 40; g.lineTo(x, y);} g.stroke();}
    else for (let k = 0; k < 2200; k++) {g.fillStyle = `rgba(${rnd() < .5 ? '170,160,145' : '250,248,242'},${rnd() * .35})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);}
    g.fillStyle = 'rgba(120,112,100,.45)'; g.fillRect(0, h - 3, w, 3);});
  pillT.wrapS = pillT.wrapT = T.RepeatWrapping;
  const bandT = cvs(64, 256, (g, w, h) => {g.fillStyle = '#3b3631'; g.fillRect(0, 0, w, h); for (let k = 0; k < 10; k++) {g.strokeStyle = `rgba(200,190,175,${.15 + rnd() * .25})`; g.lineWidth = .6 + rnd(); g.beginPath(); let x = rnd() * w, y = 0; g.moveTo(x, y); while (y < h) {x += (rnd() - .5) * 18; y += 12 + rnd() * 20; g.lineTo(x, y);} g.stroke();}
    g.fillStyle = '#c9a55e'; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h); g.fillStyle = 'rgba(201,165,94,.8)'; for (let y = 0; y < h; y += 64) {g.beginPath(); g.moveTo(w / 2, y + 8); g.lineTo(w / 2 + 14, y + 32); g.lineTo(w / 2, y + 56); g.lineTo(w / 2 - 14, y + 32); g.closePath(); g.fill();}});   // 中间一串金色菱形
  bandT.wrapS = bandT.wrapT = T.RepeatWrapping;
  const add = {blending: T.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide};
  const gold = opt.trim === 'gold';
  const M = {
    refl: new T.MeshBasicMaterial({map: reflT, side: T.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}),
    pool: new T.MeshBasicMaterial({map: radT, color: '#ffe0b0', polygonOffset: true, polygonOffsetFactor: -2, ...add}),
    wall: new T.MeshBasicMaterial({map: radT, color: '#c09058', ...add}),
    cone: new T.MeshBasicMaterial({map: coneT, color: '#463822', ...add}),
    hi: new T.MeshBasicMaterial({map: hiT, color: '#8a949a', ...add}),
    cove: new T.MeshBasicMaterial({color: gold ? '#fff2d8' : '#f6faff', toneMapped: false, side: T.DoubleSide}),
    trim: new T.MeshStandardMaterial({color: gold ? '#e8c77e' : '#d9dde1', metalness: gold ? .55 : .92, roughness: gold ? .28 : .32, side: T.DoubleSide, emissive: gold ? '#b08838' : '#000000', emissiveIntensity: gold ? 1.0 : 0}),   // 金色带一点自发光，远景看得见
    band: new T.MeshStandardMaterial({color: '#ffffff', roughness: .12, metalness: .05, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1}),
    pill: new T.MeshStandardMaterial({map: pillT, color: '#ffffff', roughness: marble ? .18 : .35, side: T.DoubleSide}),
    halo: new T.MeshBasicMaterial({map: radT, color: gold ? '#6a5a40' : '#56606a', ...add}),
  };
  for (const m of Object.values(M)) m.userData.noFinish = true;
  M.band.map = bandT;
  if (opt.env) {M.band.envMap = opt.env; M.band.envMapIntensity = 1.2; M.trim.envMap = opt.env; M.trim.envMapIntensity = 1.4; M.pill.envMap = opt.env; M.pill.envMapIntensity = marble ? 1.1 : .8;}
  const BUF = {}; for (const k in M) BUF[k] = {p: [], u: []};
  const quad = (k, Q, U = [[0, 0], [1, 0], [1, 1], [0, 1]]) => {const b = BUF[k]; for (const i of [0, 1, 2, 0, 2, 3]) {b.p.push(...Q[i]); b.u.push(...U[i]);}};
  const cone = (x, z, yT, yB, r0, r1) => {for (let i = 0; i < 10; i++) {const a0 = i / 10 * Math.PI * 2, a1 = (i + 1) / 10 * Math.PI * 2, p = (a, r, y) => [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
    quad('cone', [p(a0, r1, yB), p(a1, r1, yB), p(a1, r0, yT), p(a0, r0, yT)], [[0, 1], [1, 1], [1, 0], [0, 0]]);}};
  const blocked = (x, z, y) => {try {return !!(I.blocker && I.blocker(x, z, y + .5));} catch (e) {return false;}};
  let n = 0;
  for (const p of uniq) {
    const tx = (p.b[0] - p.a[0]) / p.L, tz = (p.b[1] - p.a[1]) / p.L, mx = (p.a[0] + p.b[0]) / 2, mz = (p.a[1] + p.b[1]) / 2;
    let nx = -tz, nz = tx;   // 先猜一边是走廊：往外 1.5 米不挡人的那边
    const sideA = blocked(mx + nx * 1.5, mz + nz * 1.5, p.y0), sideB = blocked(mx - nx * 1.5, mz - nz * 1.5, p.y0);
    if (sideA && !sideB) {nx = -nx; nz = -nz;} else if (sideA === sideB) continue;   // 两边都挡 / 都不挡：不是店面
    n++;
    const y0 = p.y0, yg = p.y1, yc = yg + (opt.header ?? 1.1), off = (x, z, d) => [x + nx * d, z + nz * d];   // d > 0：往走廊
    const A = (s, d) => off(p.a[0] + tx * s, p.a[1] + tz * s, d);
    // 地面倒影
    {const a1 = A(.3, .06), b1 = A(p.L - .3, .06), a2 = A(.3, 3.4), b2 = A(p.L - .3, 3.4), yy = y0 + .012; quad('refl', [[a1[0], yy, a1[1]], [b1[0], yy, b1[1]], [b2[0], yy, b2[1]], [a2[0], yy, a2[1]]]);}
    // 橱窗光锥 + 店内光斑（店里 0.3 / 0.42 米处）
    for (const f of [.3, .7]) {const c = A(p.L * f, -.28), w = A(p.L * f, -.42); cone(c[0], c[1], yg - .05, y0 + .02, .04, .38);
      const L0 = [w[0] - tx * .9, w[1] - tz * .9], L1 = [w[0] + tx * .9, w[1] + tz * .9]; quad('wall', [[L0[0], y0 + .15, L0[1]], [L1[0], y0 + .15, L1[1]], [L1[0], y0 + 2.5, L1[1]], [L0[0], y0 + 2.5, L0[1]]]);
      const h = .8; quad('pool', [[c[0] - h, y0 + .015, c[1] - h], [c[0] + h, y0 + .015, c[1] - h], [c[0] + h, y0 + .015, c[1] + h], [c[0] - h, y0 + .015, c[1] + h]]);}
    // 玻璃斜高光
    for (const [f, wd] of [[.18, .32], [.62, .18]]) {const s = p.L * f, q0 = A(s, .012), q1 = A(s + 1.3, .012), q2 = A(s + 1.3 + wd, .012), q3 = A(s + wd, .012);
      quad('hi', [[q0[0], y0 + .3, q0[1]], [q3[0], y0 + .3, q3[1]], [q2[0], yg - .3, q2[1]], [q1[0], yg - .3, q1[1]]]);}
    // 门楣描边（玻璃顶、吊顶下）
    {const a1 = A(.1, .14), b1 = A(p.L - .1, .14); for (const [ya, yb] of gold ? [[yg - .02, yg + .33], [yc - .33, yc - .02]] : [[yg - .02, yg + .05], [yc - .09, yc - .02]]) quad('trim', [[a1[0], ya, a1[1]], [b1[0], ya, b1[1]], [b1[0], yb, b1[1]], [a1[0], yb, a1[1]]]);}
    // 两头壁柱饰面
    for (const s of [0, p.L]) {const c = A(s, .1), hw = marble ? .36 : .27, hd = marble ? .22 : .18, px = -tz, pz = tx, C = (su, sv) => [c[0] + tx * hw * su + px * hd * sv, c[1] + tz * hw * su + pz * hd * sv], cs4 = [C(-1, -1), C(1, -1), C(1, 1), C(-1, 1)], vr = (yc - y0) / 3.2;
      for (let i = 0; i < 4; i++) {const a = cs4[i], b = cs4[(i + 1) % 4]; quad('pill', [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], yc, b[1]], [a[0], yc, a[1]]], [[0, 0], [.35, 0], [.35, vr], [0, vr]]);
        if (marble) {const e = .035, ex = (b[0] - a[0]), ez = (b[1] - a[1]), el = Math.hypot(ex, ez) || 1, q0 = a, q1 = [a[0] + ex / el * e, a[1] + ez / el * e]; quad('trim', [[q0[0], y0, q0[1]], [q1[0], y0, q1[1]], [q1[0], yc, q1[1]], [q0[0], yc, q0[1]]]);}}}   // 香槟金收边
    // 走廊拼花带：店面往走廊 3.0～3.6 米，逐段检查脚下是走廊（不挡人、离地面高度对）才铺
    if (opt.band) for (let s = 0; s < p.L - .01; s += 1) {const s1 = Math.min(p.L, s + 1), sm = (s + s1) / 2;   // 量走廊宽：从店面往外每 0.5 米探一次，碰到挡人（对面店铺 / 岛）为止，最多 12 米；带子铺在正中
      let W = 0; for (let d = .5; d <= 12; d += .5) {const q = A(sm, d); if (blocked(q[0], q[1], y0)) break; W = d;} if (W < 2.5) continue;
      const dc = Math.min(W / 2, 6), a1 = A(s, dc - .3), b1 = A(s1, dc - .3), a2 = A(s, dc + .3), b2 = A(s1, dc + .3), yy = y0 + .014;
      quad('band', [[a1[0], yy, a1[1]], [b1[0], yy, b1[1]], [b2[0], yy, b2[1]], [a2[0], yy, a2[1]]], [[0, s / 4], [0, s1 / 4], [1, s1 / 4], [1, s / 4]]);}
    // 吊顶灯槽
    {const a1 = A(.4, .75), b1 = A(p.L - .4, .75), w = .16, yy = yc - .03; quad('cove', [[a1[0] - nx * w, yy, a1[1] - nz * w], [b1[0] - nx * w, yy, b1[1] - nz * w], [b1[0] + nx * w, yy, b1[1] + nz * w], [a1[0] + nx * w, yy, a1[1] + nz * w]]);
      const W2 = 1.0; quad('halo', [[a1[0] - nx * W2, yy + .02, a1[1] - nz * W2], [b1[0] - nx * W2, yy + .02, b1[1] - nz * W2], [b1[0] + nx * W2, yy + .02, b1[1] + nz * W2], [a1[0] + nx * W2, yy + .02, a1[1] + nz * W2]], [[.5, 0], [.5, 0], [.5, 1], [.5, 1]]);}
  }
  const grp = new T.Group(); grp.name = (opt.name || 'mall') + '_dress'; grp.userData.farRatio = .12;
  let tris = 0;
  for (const k in BUF) {const b = BUF[k]; if (!b.p.length) continue; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.computeVertexNormals();
    const me = new T.Mesh(g, M[k]); me.frustumCulled = false; if (M[k].blending === T.AdditiveBlending) me.renderOrder = 2; grp.add(me); tris += b.p.length / 9;}
  ctx.scene.add(grp);
  return {panels: n, found: uniq.length, tris};
}

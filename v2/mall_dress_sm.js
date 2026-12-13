// ---------- SM 一期店面装饰（地编 2026-12-12，总策划：SM 精修第 ② 批「一眼看得出质感好」）----------
// 由 mall_finish.js 在找到 sm_in 组、ctx.smIn 就绪后调一次。不改 sm_in.js（生图建模的），铺位按 sm_in.js 同一套规则重算（常量照抄，那边改了布局这里要跟着改）：
//   商业街 ST 沿 x（z −14～−6），北排店面线 z −6 朝 −z、南排 z −14 朝 +z；正门横街 CC x −8～8；8 米一间，玻璃顶 = 吊顶 − 1.15，往上是门楣
// 加的东西（同一种材质合成一个网格，整个一期多 8 次左右绘制；贴图都是小画布）：
//   1 地面倒影：每间店面前地上一条往走廊拉长、渐隐的亮色倒影贴花（近处橱窗暖光 → 深色门头 → 招牌亮线），叠加混合；扶梯正前方不铺
//   2 射灯：每间橱窗里两束暖色光锥 + 打在店内陈列图上的亮斑 + 橱窗地面光斑 —— 商品被照亮的地方比四周亮一截
//   3 门头：招牌自发光加强（原来 0.6）；门楣上下沿拉丝不锈钢描边；玻璃上两道斜的反光高光条
//   4 壁柱包石材饰面（浅米灰洞石，竖纹）；每段店面上方吊顶下一条连续发光灯槽 + 吊顶上的光晕
// ?olddress 不加这些（?oldfinish 连环境反射一起关）
export function dressSm(ctx, I) {
  const T = ctx.THREE;
  if (/[?&]olddress\b/.test(location.search)) return null;
  const LV = I.LV, ceilY = k => (k < 3 ? LV[k + 1] - .55 : 15.1);
  const ST = {x0: -88, x1: 88, z0: -14, z1: -6}, CC = {x0: -8, x1: 8}, OZ1 = 36.4, VZ0 = 27.5, UW = 8;
  const ccZ1 = k => (k === 1 ? OZ1 : 27);
  const E = [{x0: 12, x1: 21, k: 0}, {x0: 24, x1: 33, k: 1}, {x0: 12, x1: 21, k: 2}];   // 扶梯（都在商业街南侧 z −14～−10.4）
  const SEGS = k => [{a: [ST.x0, ST.z0], b: [ST.x1, ST.z0], n: [0, 1]}, {a: [ST.x0, ST.z1], b: [CC.x0, ST.z1], n: [0, -1]}, {a: [CC.x1, ST.z1], b: [ST.x1, ST.z1], n: [0, -1]},
    {a: [CC.x0, ST.z1], b: [CC.x0, Math.min(ccZ1(k), VZ0)], n: [1, 0]}, {a: [CC.x1, ST.z1], b: [CC.x1, Math.min(ccZ1(k), VZ0)], n: [-1, 0]}];

  // ---- 小画布贴图 ----
  const cvs = (w, h, f) => {const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;};
  let rs = 777; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  const reflT = cvs(64, 256, (g, w, h) => {   // v=0 贴着店面 → v=1 远处；普通混合：橱窗暖光染色、深色门头压暗、招牌一条亮线，越远越淡
    for (let y = 0; y < h; y++) {const v = y / h, fade = Math.pow(1 - v, 1.0);
      let col = '255,222,176', a = .6;                                   // 橱窗里的暖光、商品
      if (v >= .5 && v < .63) {col = '40,44,52'; a = .4;}               // 深色门头
      else if (v >= .63 && v < .7) {col = '255,255,255'; a = .8;}       // 招牌亮线
      else if (v >= .7) a = 0;
      g.fillStyle = `rgba(${col},${a * fade})`; g.fillRect(0, y, w, 1);}
    for (const x of [21, 42]) {g.fillStyle = 'rgba(30,34,40,.35)'; g.fillRect(x, 0, 2, h * .5);}   // 橱窗竖框
    for (let k = 0; k < 16; k++) {const x = rnd() * w; g.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '120,90,60'},${.08 + rnd() * .12})`; g.fillRect(x, 0, 1 + rnd() * 3, h * .48);}   // 商品的竖向色条
  });
  reflT.colorSpace = T.NoColorSpace; reflT.flipY = false;   // 画的时候 y=0 就是贴着店面那头（v=0），不要上下翻
  const radT = cvs(64, 64, (g, w) => {const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w);});
  const coneT = cvs(8, 64, (g, w, h) => {const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.25, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);});
  const hiT = cvs(32, 8, (g, w, h) => {const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);});
  const brushT = cvs(16, 256, (g, w, h) => {g.fillStyle = '#c9ced2'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y++) {g.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '40,44,48'},${rnd() * .18})`; g.fillRect(0, y, w, 1);}});
  brushT.wrapS = brushT.wrapT = T.RepeatWrapping;
  const stoneT = cvs(256, 512, (g, w, h) => {   // 浅米灰洞石：竖向纹理 + 少量孔洞
    g.fillStyle = '#b5a68c'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 70; k++) {const x = rnd() * w, wd = 2 + rnd() * 10; g.fillStyle = `rgba(${rnd() < .55 ? '150,134,110' : '232,224,210'},${.3 + rnd() * .4})`; g.fillRect(x, 0, wd, h);}
    for (let k = 0; k < 260; k++) {g.fillStyle = `rgba(150,138,120,${.15 + rnd() * .3})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 2);}
    g.fillStyle = 'rgba(120,112,100,.5)'; g.fillRect(0, h - 3, w, 3);    // 石材分缝
  });
  stoneT.wrapS = stoneT.wrapT = T.RepeatWrapping;

  const add = {blending: T.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false};
  const M = {
    refl: new T.MeshBasicMaterial({map: reflT, color: '#ffffff', side: T.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}),
    pool: new T.MeshBasicMaterial({map: radT, color: '#ffe0b0', side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, ...add}),
    wall: new T.MeshBasicMaterial({map: radT, color: '#c09058', side: T.DoubleSide, ...add}),
    cone: new T.MeshBasicMaterial({map: coneT, color: '#463822', side: T.DoubleSide, ...add}),
    hi: new T.MeshBasicMaterial({map: hiT, color: '#8a949a', side: T.DoubleSide, ...add}),
    halo: new T.MeshBasicMaterial({map: radT, color: '#56606a', side: T.DoubleSide, ...add}),
    cove: new T.MeshBasicMaterial({color: '#f6faff', toneMapped: false, side: T.DoubleSide}),
    trim: new T.MeshStandardMaterial({map: brushT, color: '#ffffff', metalness: .92, roughness: .32, side: T.DoubleSide}),
    stone: new T.MeshStandardMaterial({map: stoneT, color: '#e2d8c6', roughness: .38, metalness: 0, side: T.DoubleSide}),   // 四边形顶点顺序各段不一致：一律双面，免得一半被背面剔掉
  };
  for (const m of Object.values(M)) m.userData.noFinish = true;
  if (I.env) {M.trim.envMap = I.env; M.trim.envMapIntensity = 1.4; M.stone.envMap = I.env; M.stone.envMapIntensity = .9;}

  // ---- 几何收集：每种材质一组三角形 ----
  const BUF = {}; for (const k in M) BUF[k] = {p: [], u: []};
  const quad = (k, P, U = [[0, 0], [1, 0], [1, 1], [0, 1]]) => {const b = BUF[k]; for (const i of [0, 1, 2, 0, 2, 3]) {b.p.push(...P[i]); b.u.push(...U[i]);}};
  const boxV = (k, cx, cz, tx, tz, hw, hd, y0, y1, ur = 1) => {   // 竖直方盒四个侧面（沿 t 半宽 hw、沿法线半深 hd）
    const nx = -tz, nz = tx, C = (su, sv) => [cx + tx * hw * su + nx * hd * sv, cz + tz * hw * su + nz * hd * sv];
    const c = [C(-1, -1), C(1, -1), C(1, 1), C(-1, 1)], vr = (y1 - y0) / 3.2;
    for (let i = 0; i < 4; i++) {const a = c[i], b = c[(i + 1) % 4]; quad(k, [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [[0, 0], [ur, 0], [ur, vr], [0, vr]]);}
  };
  const cone = (k, x, z, yTop, yBot, r0, r1, seg = 10) => {
    for (let i = 0; i < seg; i++) {const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const p = (a, r, y) => [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
      quad(k, [p(a0, r1, yBot), p(a1, r1, yBot), p(a1, r0, yTop), p(a0, r0, yTop)], [[0, 1], [1, 1], [1, 0], [0, 0]]);}
  };

  // 招牌：sm_in 的 signM（自发光贴图 = 底图、强度 0.6）提到 1.5，深灰门楣底色上的白字 / 品牌色更亮
  // SM 地面：原来接近纯白（自发光很强），白地上倒影看不出来 → 底色调成浅灰、自发光再压一半
  let nFloor = 0; if (I.inner) {const seen = new Set(); I.inner.traverse(o => {if (!o.isMesh) return; const m = o.material; if (!m || seen.has(m) || !m.userData.mfU) return; seen.add(m); m.color.multiplyScalar(.86); m.emissiveIntensity *= .5; nFloor++;});}
  let nSign = 0; if (I.inner) I.inner.traverse(o => {if (!o.isMesh) return; const m = o.material; if (m && m.emissiveMap && m.emissiveMap === m.map && Math.abs(m.emissiveIntensity - .6) < .01) {m.emissiveIntensity = 1.5; m.userData.noFinish = true; nSign++;}});
  let nUnits = 0;
  for (let k = 0; k < 4; k++) {
    const y0 = LV[k], y1 = ceilY(k), yg = y1 - 1.15;
    for (const S of SEGS(k)) {
      const L = Math.hypot(S.b[0] - S.a[0], S.b[1] - S.a[1]), nu = Math.max(1, Math.round(L / UW)), ul = L / nu;
      const tx = (S.b[0] - S.a[0]) / L, tz = (S.b[1] - S.a[1]) / L, [nx, nz] = S.n;
      const P = s => [S.a[0] + tx * s, S.a[1] + tz * s], off = (p, d) => [p[0] - nx * d, p[1] - nz * d];   // d > 0：往店里
      // 连续灯槽：整段店面上方、往走廊 0.7 米
      {const a = off(P(.6), -.7), b = off(P(L - .6), -.7), w = .09, yc = y1 - .03;
        quad('cove', [[a[0] - nx * w, yc, a[1] - nz * w], [b[0] - nx * w, yc, b[1] - nz * w], [b[0] + nx * w, yc, b[1] + nz * w], [a[0] + nx * w, yc, a[1] + nz * w]]);
        const a2 = off(P(.6), -.7), b2 = off(P(L - .6), -.7), w2 = .9;
        quad('halo', [[a2[0] - nx * w2, y1 - .01, a2[1] - nz * w2], [b2[0] - nx * w2, y1 - .01, b2[1] - nz * w2], [b2[0] + nx * w2, y1 - .01, b2[1] + nz * w2], [a2[0] + nx * w2, y1 - .01, a2[1] + nz * w2]], [[.5, 0], [.5, 0], [.5, 1], [.5, 1]]);}
      for (let u = 0; u <= nu; u++) {   // 壁柱石材饰面（每间两头）
        const p = P(u * ul);
        if(I.WALK?.some(w=>w.k===k && Math.hypot(w.mx-p[0],w.mz-p[1])<w.dh))continue;
        const c = [p[0] + nx * .1, p[1] + nz * .1]; boxV('stone', c[0], c[1], tx, tz, .27, .18, y0, y1, .35);}
      for (let u = 0; u < nu; u++) {
        const s0 = u * ul, m = P(s0 + ul / 2);
        const lift = nz === -1 && Math.abs(m[1] - ST.z1) < 1 && [-20, 20].some(x => Math.abs(m[0] - x) < 1);
        const br = k === 2 && nz === -1 && Math.abs(m[0] - 68) < 1;
        if (lift || br) continue;
        nUnits++;
        // 能走进去的店（sm_in.js 的 WALK，第 ③ 批又加了 4 家）：橱窗光锥、店内陈列光斑、玻璃高光不加（会飘在店里），倒影、柱子、灯槽照加
        const walk = (I.WALK || []).some(wk => wk.k === k && wk.nx === nx && wk.nz === nz && Math.abs((m[0] - wk.mx) * wk.tx + (m[1] - wk.mz) * wk.tz) < wk.hw && Math.abs((m[0] - wk.mx) * nx + (m[1] - wk.mz) * nz) < 1);
        const a = P(s0 + .35), b = P(s0 + ul - .35);
        // 1 地面倒影
        const escHere = nz === 1 && E.some(e => (e.k === k || e.k + 1 === k) && s0 + S.a[0] < e.x1 + 1 && s0 + ul + S.a[0] > e.x0 - 1);
        if (!escHere) {const A = off(a, -.06), B = off(b, -.06), A2 = off(a, -4.2), B2 = off(b, -4.2), yy = y0 + .012;
          quad('refl', [[A[0], yy, A[1]], [B[0], yy, B[1]], [B2[0], yy, B2[1]], [A2[0], yy, A2[1]]], [[0, 0], [1, 0], [1, 1], [0, 1]]);}
        // 2 射灯（两束）
        if (!walk) for (const f of [.3, .7]) {const s = s0 + ul * f, c = off(P(s), .26), w = off(P(s), .43);
          cone('cone', c[0], c[1], yg - .05, y0 + .02, .04, .38);   // 12-12 总策划：光锥变淡变窄，靠光斑显灯
          const h = .8; quad('pool', [[c[0] - h, y0 + .015, c[1] - h], [c[0] + h, y0 + .015, c[1] - h], [c[0] + h, y0 + .015, c[1] + h], [c[0] - h, y0 + .015, c[1] + h]]);
          const L0 = [w[0] - tx * .9, w[1] - tz * .9], L1 = [w[0] + tx * .9, w[1] + tz * .9], yb = y0 + .15, yt = y0 + 2.5;
          quad('wall', [[L0[0], yb, L0[1]], [L1[0], yb, L1[1]], [L1[0], yt, L1[1]], [L0[0], yt, L0[1]]]);}
        // 3 门头描边 + 玻璃高光
        const A3 = off(P(s0 + .25), -.13), B3 = off(P(s0 + ul - .25), -.13);
        for (const [ya, yb] of [[yg - .02, yg + .05], [y1 - .09, y1 - .02]]) quad('trim', [[A3[0], ya, A3[1]], [B3[0], ya, B3[1]], [B3[0], yb, B3[1]], [A3[0], yb, A3[1]]], [[0, 0], [ul, 0], [ul, .2], [0, .2]]);
        if (!walk) for (const [f, wd] of [[.18, .32], [.62, .18]]) {const s = s0 + ul * f, p0 = off(P(s), .01), p1 = off(P(s + 1.3), .01), p2 = off(P(s + 1.3 + wd), .01), p3 = off(P(s + wd), .01);
          quad('hi', [[p0[0], y0 + .3, p0[1]], [p3[0], y0 + .3, p3[1]], [p2[0], yg - .3, p2[1]], [p1[0], yg - .3, p1[1]]]);}
      }
    }
  }

  // ---- 合并成网格，挂在商场本地坐标下 ----
  const grp = new T.Group(); grp.name = 'sm_dress'; grp.matrixAutoUpdate = false;
  const [ox, oz] = I.toW(0, 0), [ax, az] = I.toW(1, 0), [bx, bz] = I.toW(0, 1);
  grp.matrix.makeBasis(new T.Vector3(ax - ox, 0, az - oz), new T.Vector3(0, 1, 0), new T.Vector3(bx - ox, 0, bz - oz)).setPosition(ox, I.Y0, oz);
  let tris = 0;
  for (const k in BUF) {const b = BUF[k]; if (!b.p.length) continue;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.computeVertexNormals();
    const mesh = new T.Mesh(g, M[k]); mesh.name = 'sm_dress_' + k; mesh.matrixAutoUpdate = false; mesh.frustumCulled = false;
    if (M[k].blending === T.AdditiveBlending) mesh.renderOrder = 2;
    grp.add(mesh); tris += b.p.length / 9;}
  (I.inner || ctx.scene).add(grp); grp.updateMatrixWorld(true);
  return {grp, units: nUnits, tris, signs: nSign};
}

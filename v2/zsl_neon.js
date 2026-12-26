// ---------- 中山路霓虹招牌（生图建模 2026-12-03，待办 21）：只在夜里显示，整条街 2 次绘制 ----------
// 实景依据（维基共享资源）：
//   · 「厦门中山路夜景 - 木头人 - panoramio」（2009-08）：骑楼廊口横梁上是红底店招、金黄霓虹字，横梁上下各一道橙红霓虹灯管
//   · 「Zhongshan Road 07371-Xiamen」（2019）：二三楼立面上挂竖向灯箱，伸出街面，红底白字 / 白底红字为主
//   · 夜里骑楼立面是暖黄光（游记：warm yellow lights illuminating the arcade）→ 楼顶檐口一道暖白灯带
// 做法：不改 landmarks.js——从场景里中山路骑楼的实例化网格（材质名 qilou_body*）读回每栋楼的摆放矩阵，按 assets/qilou/kit.json 的开间、横梁高度挂：
//   ① 每个开间横梁上下两道霓虹灯管（橙红 / 暖黄 / 暖白，按店随机）+ 楼顶檐口暖白灯带 → 一个顶点色网格（亮度 > 1，泛光吹得起来）
//   ② 竖灯箱：开间分界的壁柱上，每 3 根挂一个（避开 landmarks.js 已有竖招的那几根），二三楼高度 → 一个贴图网格
//   写字的品类和 landmarks.js 一样只用品类字（茶叶、鱼丸……），不编店名
export async function makeZslNeon(ctx, W) {
  const {THREE, scene} = ctx, V3 = THREE.Vector3;
  if (/nozslneon/.test(location.search) || !W || !W.zsl || W.zsl.length < 2) return null;
  const KIT = await fetch('../assets/qilou/kit.json?v=1012').then(r => r.json()).catch(() => null); if (!KIT) return null;
  const kits = Object.values(KIT);
  // 中山路街线附近（< 30 米）：鹭江道那条骑楼不挂
  const Z = W.zsl, nearZ = (x, z) => {for (let i = 0; i < Z.length - 1; i++) {const [ax, az] = Z[i], [bx, bz] = Z[i + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < 30) return true;} return false;};
  // 骑楼楼身的实例化网格 → 认出是哪种（按包围盒宽、高；转角楼看前面哪个角被圆弧切掉）
  const PL = [];
  for (const im of scene.children) {
    if (!im.isInstancedMesh || !/^qilou_body/.test(im.material && im.material.name || '')) continue;
    const g = im.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox, w = bb.max.x - bb.min.x, h = bb.max.y - bb.min.y;
    let cand = kits.filter(k => Math.abs(k.w - w) < .8 && Math.abs(k.h - h) < 1.2);
    if (cand.some(k => k.corner)) {const p = g.attributes.position; let L = 0, R = 0; for (let i = 0; i < p.count; i++) {if (p.getZ(i) > -.6) {if (p.getX(i) < bb.min.x + .6) L++; if (p.getX(i) > bb.max.x - .6) R++;}}
      cand = cand.filter(k => k.corner === (L < R ? 'L' : 'R'));}   // 圆弧那头前角没有顶点
    const v = cand[0]; if (!v) continue;
    const m4 = new THREE.Matrix4();
    for (let n = 0; n < im.count; n++) {im.getMatrixAt(n, m4); if (nearZ(m4.elements[12], m4.elements[14])) PL.push({mat: m4.clone(), v});}
  }
  if (!PL.length) {console.warn('中山路霓虹：没找到骑楼'); return null;}
  // ---- ① 灯管 + 檐口灯带（顶点色）----
  const P = [], C = [];
  const box = (m, x0, x1, y0, y1, z0, z1, col) => {   // 局部长方体（不要底面），变到世界
    const v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]].map(p => new V3(...p).applyMatrix4(m));
    for (const [a, b, c, d] of [[4, 5, 6, 7], [1, 0, 3, 2], [3, 2, 6, 7], [0, 4, 7, 3], [5, 1, 2, 6], [0, 1, 5, 4]]) for (const i of [a, b, c, a, c, d]) {P.push(v[i].x, v[i].y, v[i].z); C.push(...col);}};
  const NEON = [[1.7, .3, .1], [1.7, .3, .1], [1.6, 1.05, .2], [1.75, .45, .12], [1.35, 1.2, 1.0]];   // 橙红为主（照片里的主色），暖黄、暖白点缀；亮度别太高，不然色调映射后全变白
  const hash = (a, b) => {const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s);};
  // ---- ② 竖灯箱（贴图）----
  const WORDS = ['茶叶', '鱼丸', '馅饼', '沙茶面', '花生汤', '牛轧糖', '珠宝', '眼镜', '药房', '海味', '糕饼', '小吃', '银饰', '土特产', '旅社', '凤梨酥'];
  const STY = [['#c8261c', '#fff6e6'], ['#f7f2e8', '#c3231a'], ['#c8261c', '#ffd75a'], ['#f7f2e8', '#1d3f7a'], ['#e9b53a', '#a31d16']];   // 红底白字、白底红字为主（2019 照片），金底红字、白底蓝字点缀
  const CW = 128, CH = 512, NC = WORDS.length, cvs = document.createElement('canvas'); cvs.width = CW * NC; cvs.height = CH + 16; const g2 = cvs.getContext('2d');
  WORDS.forEach((w, i) => {const [bg, fg] = STY[i % STY.length], x = i * CW;
    g2.fillStyle = bg; g2.fillRect(x, 0, CW, CH); g2.strokeStyle = fg; g2.lineWidth = 5; g2.strokeRect(x + 9, 9, CW - 18, CH - 18);
    const ch = [...w], fs = Math.min(92, (CH - 60) / ch.length * .86); g2.font = `bold ${fs}px "Microsoft YaHei","SimHei","PingFang SC",sans-serif`; g2.fillStyle = fg; g2.textAlign = 'center'; g2.textBaseline = 'middle';
    ch.forEach((c, k) => g2.fillText(c, x + CW / 2, 30 + (CH - 60) * (k + .5) / ch.length));});
  g2.fillStyle = '#e8e2d6'; g2.fillRect(0, CH, cvs.width, 16);   // 灯箱侧边：浅色铝边
  const tex = new THREE.CanvasTexture(cvs); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const LP = [], LU = [];
  const lbox = (m, xc, y0, y1, z0, z1, cell) => {
    const t = .12, u0 = cell * CW / cvs.width, u1 = (cell + 1) * CW / cvs.width, vt = 1, vb = 16 / cvs.height, ve = 8 / cvs.height;
    const q = (pts, uv) => {const w = pts.map(p => new V3(...p).applyMatrix4(m)); for (const i of [0, 1, 2, 0, 2, 3]) {LP.push(w[i].x, w[i].y, w[i].z); LU.push(...uv[i]);}};
    for (const s of [-1, 1]) {const x = xc + s * t;   // 两个大面：字从上往下
      const a = s > 0 ? [z0, z1] : [z1, z0]; q([[x, y0, a[0]], [x, y0, a[1]], [x, y1, a[1]], [x, y1, a[0]]], [[u0, vb], [u1, vb], [u1, vt], [u0, vt]]);}
    const E = [[0, ve], [1, ve], [1, ve], [0, ve]];   // 边框四面：浅色
    q([[xc - t, y0, z1], [xc + t, y0, z1], [xc + t, y1, z1], [xc - t, y1, z1]], E); q([[xc - t, y1, z0], [xc + t, y1, z0], [xc + t, y1, z1], [xc - t, y1, z1]], E); q([[xc - t, y0, z1], [xc + t, y0, z1], [xc + t, y0, z0], [xc - t, y0, z0]], E);
  };
  let nb = 0, nl = 0;
  for (const {mat, v} of PL) {
    const B = v.bay, ox = v.x0 || 0, W_ = v.bays * B, colx = i => ox + Math.min(Math.max(i * B, .45), W_ - .45), [f0, f1] = v.fascia, e12 = mat.elements[12];
    for (let k = 0; k < v.bays; k++) {   // 店招一圈霓虹灯管：照片里灯管沿招牌上下边走；招牌在 landmarks.js 里是 x ∈ [colx(k)+.5, colx(k+1)-.5]、y ∈ [f0+.03, f1-.13]、z = .17
      //   横梁上下的线脚往外凸 0.15～1 米，灯管放在线脚外面会被挡住 → 贴着招牌面（z .19～.25）沿招牌边走一圈
      const col = NEON[Math.floor(hash(e12, k) * NEON.length)], x0 = colx(k) + .44, x1 = colx(k + 1) - .44, ya = f0 + .0, yb = f1 - .08, T = .07, z0 = .19, z1 = .25;
      box(mat, x0, x1, ya, ya + T, z0, z1, col); box(mat, x0, x1, yb - T, yb, z0, z1, col); box(mat, x0, x0 + T, ya, yb, z0, z1, col); box(mat, x1 - T, x1, ya, yb, z0, z1, col); nb++;
      // 竖灯箱：landmarks.js 的竖招挂在 ((round(x·3) + k) % 3 === 0) 的壁柱上，这里挂余 2 的那几根、高一层
      const r = ((Math.round(e12 * 3) + k) % 3 + 3) % 3;
      if (k > 0 && r === 2 && v.top >= 15.5) {lbox(mat, ox + k * B, f1 + 4.4, f1 + 7.6, .35, 1.2, Math.floor(hash(k, e12) * NC)); nl++;}
    }
    box(mat, ox + .1, ox + W_ - .1, v.top - .25, v.top - .07, .02, .14, [2.2, 1.75, 1.05]);   // 楼顶檐口暖白灯带
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere();
  const tm = new THREE.MeshBasicMaterial({vertexColors: true, fog: true, side: THREE.DoubleSide}); tm.userData.noToy = true;   // 细管子，双面画（省得管面绕向出错被剔掉）
  const tubes = new THREE.Mesh(g, tm); tubes.userData.noFarCull = true; tubes.visible = false; scene.add(tubes);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(LP, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(LU, 2)); lg.computeBoundingSphere();
  const lm = new THREE.MeshBasicMaterial({map: tex, color: new THREE.Color(1.35, 1.3, 1.25), fog: true, side: THREE.DoubleSide}); lm.userData.noToy = true;
  const boxes = new THREE.Mesh(lg, lm); boxes.userData.noFarCull = true; boxes.visible = false; scene.add(boxes);
  const on = n => {tubes.visible = boxes.visible = n >= .5;};
  (ctx.onTod = ctx.onTod || []).push(t => on(t.night || 0));
  if (ctx.getTod) on(ctx.getTod() === 'night' ? 1 : 0);
  console.log(`中山路霓虹：骑楼 ${PL.length} 栋，灯管 ${nb} 个开间，竖灯箱 ${nl} 个，2 次绘制，${Math.round((P.length + LP.length) / 9)} 面`);
  return ctx.zslNeon = {tubes, boxes, n: PL.length, bays: nb, boxesN: nl};
}

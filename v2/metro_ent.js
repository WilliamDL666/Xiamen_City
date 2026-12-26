import {freePix} from './freepix.js?v=1012';
import {addJianyeGate} from './jianye_gate.js?v=1012';
import {stationLabel} from './metro_network.js?v=1012';
// ---------- 地铁 1 号线地面出入口（生图建模 2026-11-30）----------
// 模型：assets/bld/metro_ent.glb（tools/v2/bld/metro/b_metro_ent.py），照 Wikimedia Commons 实拍：镇海路站 2 号口、文灶站 4 号口、莲坂站 2 号口
//   （橙红色大雨棚往前伸、底面红格栅嵌长条灯；深灰门框 + 门头灯箱；两侧玻璃墙深灰竖框；角上立柱圆灯箱）；底座「出砖入石」接站内「闽南筑韵」主题
// 三种：S 窄口（莲坂 2 号口那种，前沿两道金线）/ M 标准（镇海路 2 号口，带立柱灯箱）/ L 宽口（文灶 4 号口，雨棚更宽更长，带立柱灯箱和出砖入石花池）
// 位置、朝向照地编 metro.js 的 ENTS（门口中心、往楼梯里的方向）；楼梯、通道、挡人、地面挖洞都还是 metro.js 的，这里只换地面上的雨棚和牌子
// 画法：每种 × 近 / 远各一个 InstancedMesh（顶点色 + aLit 夜里发光），玻璃一个，楼梯细节（防滑条、灯带）一个；门头字、圆灯箱画在一张图集上合成一个网格
//   260 米外换远景版（不到 100 面），1500 米外不画；23 个口一共约 12 次绘制
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';


import {embellishEntrance} from './metro_finish.js?v=1012';
export async function makeMetroEnts(ctx, ST) {
  const {THREE, scene, GL} = ctx;
  const LINE = '#ff7300', FONT = '"Microsoft YaHei","PingFang SC","SimHei",sans-serif';
  const gl = await GL.loadAsync('../assets/bld/metro_ent.glb?v=1012');
  gl.scene.updateMatrixWorld(true);
  let night = 0; const uLit = {value: .3};
  // ---- 材质：顶点色 + aLit（灯条、灯箱夜里亮）----
  const mat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .55}); mat.userData.toy = true;
  mat.onBeforeCompile = s => {s.uniforms.uLit = uLit;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLit;\nvarying float vLit;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = aLit;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLit;\nuniform float uLit;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vLit * uLit;');};
  mat.customProgramCacheKey = () => 'metro-ent';
  const glassMat = new THREE.MeshStandardMaterial({color: '#9cc3d2', roughness: .06, metalness: .1, transparent: true, opacity: .34, depthWrite: false, side: THREE.DoubleSide, emissive: '#ffd9a0', emissiveIntensity: 0}); glassMat.userData.toy = true;
  // ---- glb 节点 → {g: 不透明（顶点色 + aLit）, glass}，坐标是节点自己的局部（门口中心、地面、+Z 往楼梯里）----
  const bake = name => {
    const root = gl.scene.getObjectByName(name); if (!root) return {g: null, glass: null};
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), mm = new THREE.Matrix4(), opq = [], gls = [];
    root.traverse(o => {if (!o.isMesh) return; const m = o.material;
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
      g.applyMatrix4(mm.multiplyMatrices(inv, o.matrixWorld));
      if (m.userData.glass) {gls.push(g); return;}
      const n = g.attributes.position.count, ca = new Float32Array(n * 3), la = new Float32Array(n), c = m.color, l = m.userData.lit ? 1 : /^e_red/.test(m.name) ? .12 : 0;   // 红雨棚、格栅夜里微微亮（实拍夜里被底面长条灯照亮）
      for (let i = 0; i < n; i++) {ca[i * 3] = c.r; ca[i * 3 + 1] = c.g; ca[i * 3 + 2] = c.b; la[i] = l;}
      g.setAttribute('color', new THREE.BufferAttribute(ca, 3)); g.setAttribute('aLit', new THREE.BufferAttribute(la, 1)); opq.push(g);});
    return {g: opq.length ? mergeGeometries(opq) : null, glass: gls.length ? mergeGeometries(gls) : null};
  };
  // 三种口的尺寸（和 b_metro_ent.py 的 VAR 一致）：雨棚半宽 HW、前沿伸出 cant、有没有立柱灯箱、花池
  const VAR = {S: {HW: 2.75, cant: 1.6, pillar: false, planter: false}, M: {HW: 3.2, cant: 2.4, pillar: true, planter: false}, L: {HW: 3.8, cant: 3.0, pillar: true, planter: true}};
  // 每个口用哪种：照实拍定的几个口先写死，其余按编号散开
  const PICK = {'镇海路_1': 'M', '文灶_1': 'L', '莲坂_2': 'S', '莲坂_4': 'M'};
  const all = [];
  ST.forEach(st => st.ENTS.forEach(E => {const key = st.name + '_' + E.ref; let h = 0; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    all.push({st, E, v: PICK[key] || 'SML'[h % 3]});}));
  if (!all.length) return null;
  // ---- 实例池 ----
  const N = all.length, IM = {};
  const inst = (geo, m, shadow) => {if (!geo) return null; const im = new THREE.InstancedMesh(geo, m, N); im.count = 0; im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = true; im.userData.noFarCull = true; im.userData.metroEnt = true; scene.add(im); return im;};
  for (const k of Object.keys(VAR)) {const hi = bake('ent_' + k), lo = bake('ent_' + k + '_far');
    IM[k] = {hi: inst(hi.g, mat, true), glass: inst(hi.glass, glassMat, false), lo: inst(lo.g, mat, false)}; if (IM[k].glass) IM[k].glass.renderOrder = 2;}
  const SD = bake('stair_det'), stairIM = inst(SD.g, mat, false);
  // ---- 每个口的世界矩阵 ----
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  for (const a of all) a.m = new THREE.Matrix4().compose(new THREE.Vector3(a.E.x, a.E.gy ?? a.st.G, a.E.z)   /* 地编：雨棚立在出入口当地的地面上（坡上的口） */, q.setFromAxisAngle(Y, a.E.yaw), one);
  // 楼梯细节按各口落差竖向缩放（模型按落差 7 米做的；坡上的口楼梯从当地地面往下到站厅，落差更大）
  for (const a of all) {const gy = a.E.gy ?? a.st.G, sy = (gy - a.st.G + 7) / 7; a.ms = new THREE.Matrix4().compose(new THREE.Vector3(a.E.x, gy, a.E.z), q.setFromAxisAngle(Y, a.E.yaw), new THREE.Vector3(1, sy, 1));}
  // ---- 门头字 + 立柱圆灯箱：画在一张 2048 图集上 ----
  const SW = 1024, SH = 156, cv = document.createElement('canvas'); cv.width = cv.height = 2048; const qx = cv.getContext('2d');
  const fit = (t, maxW, size, wt = 'bold') => {qx.font = `${wt} ${size}px ${FONT}`; const w = qx.measureText(t).width; if (w > maxW) qx.font = `${wt} ${Math.floor(size * maxW / w)}px ${FONT}`;};
  const logo = (x, y, r) => {qx.fillStyle = LINE; qx.beginPath(); qx.arc(x, y, r, 0, 7); qx.fill(); qx.fillStyle = '#fff'; qx.textAlign = 'center'; qx.textBaseline = 'middle'; qx.font = `bold ${Math.round(r * 1.2)}px Arial`; qx.fillText('M', x, y + r * .06);};
  // 4 × 16 个站口，预留底部圆灯箱。
  qx.save(); qx.scale(.5,.5);
  all.forEach((a, i) => {const x0 = (i % 4) * SW, y0 = Math.floor(i / 4) * SH; a.slot = [x0/2, y0/2];
    qx.fillStyle = '#2f3338'; qx.fillRect(x0, y0, SW, SH); qx.fillStyle = '#4a4f56'; qx.fillRect(x0, y0 + SH - 6, SW, 6);
    qx.fillStyle = '#1e2732'; qx.beginPath(); qx.roundRect(x0 + 26, y0 + 40, 150, 76, 10); qx.fill();                       // 线路色块「1号线 Line 1」
    const nums=a.st.connections;
    nums.forEach((n,k)=>{
      const dx=x0+(nums.length===1?101:62+k*80);
      qx.fillStyle=ctx.metro.lines[n-1].color; qx.beginPath();qx.roundRect(dx-35,y0+43,70,70,10);qx.fill();
      qx.fillStyle='#fff'; qx.textAlign='center';qx.textBaseline='middle';fit(String(n),68,52);qx.fillText(String(n),dx,y0+80);
    });
    logo(x0 + 236, y0 + 78, 40);                                                                                        // M 标
    qx.textAlign = 'left'; fit(stationLabel(a.st.name), 420, 62); qx.fillText(stationLabel(a.st.name), x0 + 296, y0 + 64);
    qx.globalAlpha = .85; fit((a.st.en || '') + ' Station', 420, 24, ''); qx.fillText((a.st.en || '') + ' Station', x0 + 298, y0 + 114); qx.globalAlpha = 1;
    qx.fillStyle = 'rgba(255,255,255,.25)'; qx.fillRect(x0 + 742, y0 + 34, 3, 88);                                   // 分隔线
    qx.fillStyle = '#fff'; qx.textAlign = 'right'; fit(a.E.ref, 150, 92); qx.fillText(a.E.ref, x0 + 880, y0 + 80);    // 「N 入口 Entrance」
    qx.textAlign = 'left'; fit('入口', 120, 40); qx.fillText('入口', x0 + 892, y0 + 62); fit('Entrance', 120, 22, ''); qx.fillText('Entrance', x0 + 894, y0 + 104);});
  qx.restore();
  const DX = 0, DY = 1880, DR = 84;   // 圆灯箱（所有口共用一个）：白底、橙圈、M 标、「地铁」
  {const cx = DX + DR, cy = DY + DR; qx.fillStyle = '#ffffff'; qx.beginPath(); qx.arc(cx, cy, DR, 0, 7); qx.fill(); qx.strokeStyle = LINE; qx.lineWidth = 9; qx.beginPath(); qx.arc(cx, cy, DR - 6, 0, 7); qx.stroke();
    logo(cx, cy - 12, 44); qx.fillStyle = '#2f3338'; qx.textAlign = 'center'; qx.textBaseline = 'middle'; qx.font = `bold 26px ${FONT}`; qx.fillText('地铁', cx, cy + 52);}
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.flipY = false; freePix(tex, '地铁口门头');
  const signMat = new THREE.MeshStandardMaterial({map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: .25, roughness: .45}); signMat.userData.toy = true;
  const uvRect = (g, u0, v0, u1, v1) => {const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (u0 + (u1 - u0) * uv.getX(i)) / 2048, (v0 + (v1 - v0) * (1 - uv.getY(i))) / 2048);};
  const sg = [];
  for (const a of all) {const P = VAR[a.v];
    const g = new THREE.PlaneGeometry(4.96, .72); uvRect(g, a.slot[0], a.slot[1], a.slot[0] + SW/2, a.slot[1] + SH/2);    // 门头：门框前面那面（局部 z = −0.06），朝外（−Z）
    g.rotateY(Math.PI).translate(0, 2.935, -.068).applyMatrix4(a.m); sg.push(g);
    if (P.pillar) for (const side of [-1, 1]) {const c = new THREE.CircleGeometry(.47, 28); uvRect(c, DX, DY, DX + 2 * DR, DY + 2 * DR);   // 圆灯箱两面
      if (side < 0) c.rotateY(Math.PI); c.translate(P.HW + .55, 4.45, -P.cant + .5 + side * .116).applyMatrix4(a.m); sg.push(c);}}
  const signMesh = new THREE.Mesh(mergeGeometries(sg), signMat); signMesh.userData.noFarCull = true; signMesh.userData.metroEnt = true; scene.add(signMesh);
  // ---- 挡人：立柱、花池（玻璃墙、后墙 metro.js 已经挡了）----
  const inv = all.map(a => new THREE.Matrix4().copy(a.m).invert()), pv = new THREE.Vector3();
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {
    for (let i = 0; i < N; i++) {const a = all[i]; if (Math.abs(x - a.E.x) > 12 || Math.abs(z - a.E.z) > 14) continue; const gy = a.E.gy ?? a.st.G; if (y > gy + 3 || y < gy - 1) continue;
      pv.set(x, gy, z).applyMatrix4(inv[i]); const P = VAR[a.v];
      if (a.occupied?.(x,gy,z))return true;
      if (P.pillar && Math.abs(pv.x - (P.HW + .55)) < .45 && Math.abs(pv.z - (-P.cant + .5)) < .45) return true;
      if (P.planter && pv.x > -P.HW + .1 && pv.x < -2.6 && pv.z > 1.1 && pv.z < 6.9) return true;}
    return false;});
  // ---- 夜里亮：灯条、圆灯箱、门头字；玻璃透一点暖光 ----
  (ctx.onTod = ctx.onTod || []).push(t => {night = t.night || 0; uLit.value = .3 + night * 2.4; signMat.emissiveIntensity = .25 + night * 1.1; glassMat.emissiveIntensity = night * .18;});
  // ---- 每 0.5 秒按离镜头的距离分档、摆实例 ----
  const NEAR = 260, FAR = 1500, STAIR = 150; let tAcc = 0;
  const place = () => {const c = ctx.camera && ctx.camera.position; if (!c) return; const cnt = {};
    for (const k of Object.keys(IM)) cnt[k] = {hi: 0, lo: 0, glass: 0}; let ns = 0;
    for (const a of all) {const d = Math.hypot(a.E.x - c.x, a.E.z - c.z); if (d > FAR) {if(a.trim)a.trim.visible=false;continue;} const P = IM[a.v];
      if (d < 145 && !a.trim) {
        a.trim=embellishEntrance(ctx,a,VAR[a.v]);
        if (a.st.name === '建业路' && String(a.E.ref) === '1' && !new URLSearchParams(location.search).has('oldnight'))
          a.gate = addJianyeGate(ctx, a.trim, VAR[a.v]);
      }
      if(a.trim)a.trim.visible=d<160;
      if (d < NEAR) {P.hi.setMatrixAt(cnt[a.v].hi, a.m); if (P.glass && !(a.gate && a.trim.visible)) P.glass.setMatrixAt(cnt[a.v].glass++, a.m); cnt[a.v].hi++;} else if (P.lo) P.lo.setMatrixAt(cnt[a.v].lo++, a.m);
      if (d < STAIR && stairIM) stairIM.setMatrixAt(ns++, a.ms);}
    const fin = (im, n) => {if (!im) return; im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; if (n) im.computeBoundingSphere();};
    for (const k of Object.keys(IM)) {fin(IM[k].hi, cnt[k].hi); fin(IM[k].glass, cnt[k].glass); fin(IM[k].lo, cnt[k].lo);} fin(stairIM, ns);
    let near = false; for (const a of all) if (Math.hypot(a.E.x - c.x, a.E.z - c.z) < 700) {near = true; break;} signMesh.visible = near;};
  place();
  (ctx.onFrame = ctx.onFrame || []).push(dt => {tAcc -= dt || 0; if (tAcc > 0) return; tAcc = .5; place();});
  return ctx.metroEnts = {all, IM, place};
}

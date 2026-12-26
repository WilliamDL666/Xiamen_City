// 厦大（建南楼群、上弦场看台、嘉庚楼群——Blender 嘉庚建筑模型）和鼓浪屿（日光岩、郑成功像、龙头路）——旧版手工内容按真实坐标摆
import {makeZhongguTunnel} from './zhonggu_tunnel.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export async function makeLandmarks2(ctx) {
  const {THREE, scene, W, ground, cv, ctex, rnd, rr, pick, U, GL} = ctx;
  const V3 = THREE.Vector3, L = W.lmk || {};
  const ringBB = r => {let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of r) {x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z);} return [x0, z0, x1, z1];};
  const addColl = p => ctx.colliders.push({p, bb: ringBB(p)});
  const hashf = (a, b, c) => {const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s);};
  const vc = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .85});
  const G = [];   // 带顶点色的几何，最后合并
  const col = (g, c) => {g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); const n = g.attributes.position.count, a = new Float32Array(n * 3), cc = new THREE.Color(c); for (let i = 0; i < n; i++) {a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b;} g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;};
  const M = (x, y, z, ry = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new V3(1, 1, 1));
  const push = (g, c, m) => {g = col(g, c); g.applyMatrix4(m); G.push(g);};

  // ===================== 厦大 =====================
  const xmuMats = [];
  const load = async n => {const gl = await GL.loadAsync(`../assets/xmu/${n}.glb?v=1012`); gl.scene.updateMatrixWorld(true); let g, mat; gl.scene.traverse(o => {if (o.isMesh && !g) {g = o.geometry.clone().applyMatrix4(o.matrixWorld); mat = o.material;}});
    mat.userData.toyWin = true; mat.emissiveMap = mat.map; mat.emissive = new THREE.Color('#ffd9a0'); mat.emissiveIntensity = 0; mat.roughness = .85; xmuMats.push(mat); g.computeBoundingBox(); return {g, mat};};
  ctx.onTod.push(t => xmuMats.forEach(m => m.emissiveIntensity = t.night * .35));
  // 生图建模 12-11（厦大精修第 ① 批）：建南大会堂和四栋配楼换成 xmu.js 的 Blender 精模（照实景和卫星图），旧的两个贴图模型 ?oldxmu 才用
  const OLDJN = /oldxmu/.test(location.search);
  const [S, Wg, J, WJ] = await Promise.all([OLDJN && 'songen', OLDJN && 'wing', OLDJN && 'jiannan', OLDJN && 'wingjn'].map(n => n ? load(n) : null));
  if (J) J.mat.userData.roofCol = '#2e5f4c';     // 百度地图建南大会堂相册照片：重檐屋顶是深色带绿调的琉璃瓦，墙是米黄花岗岩   // 照实景：上弦场四周是南安楼式（花岗岩 + 红砖隅石 + 双坡顶）
  // 厦大一带真实车道的面（摆模型前检查，压到路就不摆）
  const carR = [];
  {const CHs = W.chunk, pts0 = [L.jiannan, L.jiageng?.c].filter(Boolean);
    for (const [px, pz] of pts0) for (let ci = Math.floor((px - 300) / CHs); ci <= Math.floor((px + 300) / CHs); ci++) for (let cj = Math.floor((pz - 300) / CHs); cj <= Math.floor((pz + 300) / CHs); cj++) {
      const c = ctx.city.CK.get(ci + ',' + cj); if (c && !c._xmu) {c._xmu = 1; const d = await ctx.city.fetchChunk(c); for (const r of d.car) carR.push(r);}}}
  const pipR = (r, x, z) => {let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const xi = r[i][0], zi = r[i][1], xj = r[j][0], zj = r[j][1]; if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) c = !c;} return c;};
  const onCar = (x, z) => carR.some(r => {let inside = false; for (const ring of r) if (pipR(ring, x, z)) inside = !inside; return inside;});
  // 模型贴地那一圈的轮廓（凸包）：碰撞用它，也用它检查压没压路
  const baseHull = (o, wall = false) => {
    const key = wall ? 'hullW' : 'hull';
    if (o[key]) return o[key];
    const pa = o.g.attributes.position, y0 = o.g.boundingBox.min.y, P2 = [];
    for (let k = 0; k < pa.count; k++) {const y = pa.getY(k); if (wall ? (y > y0 + 2.5 && y < y0 + 6) : y < y0 + 2.5) P2.push([pa.getX(k), pa.getZ(k)]);}   // wall：离地 2.5~6 米的墙身（台基、台阶不算，能走）
    if (wall && P2.length < 3) return baseHull(o);
    P2.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (q, a, b) => (a[0] - q[0]) * (b[1] - q[1]) - (a[1] - q[1]) * (b[0] - q[0]);
    const lo = [], hi = []; for (const q of P2) {while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q);}
    for (let k = P2.length - 1; k >= 0; k--) {const q = P2[k]; while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q);}
    return (o[key] = lo.slice(0, -1).concat(hi.slice(0, -1)));
  };
  const put = (o, x, z, th, mustFit = false) => {
    const c = Math.cos(th), s = Math.sin(th), q = ([lx, lz]) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const hull = baseHull(o).map(q);
    if (mustFit) {
      // 压到真实车道就不摆：在轮廓里撒点检查
      const b = o.g.boundingBox;
      for (let u = .1; u < 1; u += .2) for (let w = .1; w < 1; w += .2) {const lx = b.min.x + (b.max.x - b.min.x) * u, lz = b.min.z + (b.max.z - b.min.z) * w, [px, pz] = q([lx, lz]); if (pipR(hull, px, pz) && onCar(px, pz)) return false;}
    }
    const m = new THREE.Mesh(o.g, o.mat); m.position.set(x, ground(x, z) - .3, z); m.rotation.y = th; m.castShadow = m.receiveShadow = true; scene.add(m);
    {const hw = baseHull(o, true).map(q), keep = hw.filter(([x, z]) => !onCar(x, z));             // 碰撞按墙身，台基让人和车过；压到车道的那几个角去掉
      addColl(keep.length >= 3 ? keep : hw);}
    return true;
  };
  if (L.jiannan) {
    if (J) put(J, L.jiannan[0] + 7, L.jiannan[1] - 9, L.jiannan[2]);           // Esri 卫星图：建南大会堂比 OSM 楼心偏东 7 米、偏北 9 米
    if (WJ) for (const [x, z, th] of L.wings) put(WJ, x, z, th, true);
  }
  function onApproach(x,z,build){
    let started=false,at=0;
    const check=()=>{
      if(started||performance.now()<at)return;
      at=performance.now()+360;
      const p=ctx.getMode?.()==='walk'?ctx.__P:ctx.camera.position;
      if(p&&Math.hypot(p.x-x,p.z-z)<2050+Math.min(1300,ctx.camera.position.y)){
        started=true;
        build().catch(e=>{console.warn('场馆加载重试',e);at=performance.now()+10000;started=false})
      }
    };
    (ctx.onFrame ||= []).push(check);
    return Promise.resolve()
  }
  if (!OLDJN) try {onApproach(292,659,async()=>(await import('./xmu.js?v=1012')).makeXmu(ctx)).catch(e => console.error('厦大', e));} catch (e) {console.error('厦大', e);}
  if (L.jiageng && OLDJN) {      // 第 ② 批起颂恩楼和翼楼也换成 xmu.js 的精模，旧的 ?oldxmu 才摆
    const {c, u, face} = L.jiageng;
    put(S, c[0], c[1], face);
    for (const d of [-48, 48, -86, 86]) put(Wg, c[0] + u[0] * d, c[1] + u[1] * d, face, true);
  }
  // 上弦场看台：场地北半圈外面一级级花岗岩台阶，正对建南大会堂、背后是海
  if (L.xianchang && L.jiannan) {
    const r = L.xianchang; let cx = 0, cz = 0; for (const [x, z] of r) {cx += x; cz += z;} cx /= r.length; cz /= r.length;
    const gy = ground(cx, cz), jx = L.jiannan[0] - cx, jz = L.jiannan[1] - cz, jl = Math.hypot(jx, jz);
    // 照实景照片：从平的球场边一级级花岗岩台阶一直砌到建南门前的高度，顶上一段平台和白栏杆
    const gj = Math.max(gy + 2.5, ground(L.jiannan[0], L.jiannan[1]) - .2);
    let n = Math.max(6, Math.min(30, Math.round((gj - gy) / .42))), SH = (gj - gy) / n, TER = 10; const SD = .9, D0 = 2;
    const half = (x, z) => {const px = x - cx, pz = z - cz, l = Math.hypot(px, pz) || 1; return (px * jx + pz * jz) / (l * jl) >= .15;};
    // 看台只砌到建南门前那条路的路边（实景：台阶顶上就是路，路对面才是建南）：找这半圈外面最近的车道
    {const segD0 = (x, z) => {let best = 1e9, inside = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const [x1, z1] = r[i], [x0, z0] = r[j]; if (((z1 > z) !== (z0 > z)) && (x < (x0 - x1) * (z - z1) / (z0 - z1) + x1)) inside = !inside;
        const vx = x1 - x0, vz = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * vx + (z - z0) * vz) / (vx * vx + vz * vz || 1))); best = Math.min(best, Math.hypot(x0 + vx * t - x, z0 + vz * t - z));} return inside ? -1 : best;};
      let maxD = 1e9;
      try {const stj = await (ctx.streetData || fetch('data/street.json').then(q => q.json())); for (const ln of stj.lanes) for (const q of ln.p) {if (Math.abs(q[0] - cx) > 170 || Math.abs(q[1] - cz) > 170 || !half(q[0], q[1])) continue; const d = segD0(q[0], q[1]); if (d > 0) maxD = Math.min(maxD, d);}} catch (e) {}
      const lim = maxD - 5.5;                                   // 车道中线往外半个路面 + 1 米
      if (D0 + n * SD + TER > lim) {TER = Math.max(1.5, lim - D0 - n * SD); if (D0 + n * SD + TER > lim) {n = Math.max(6, Math.floor((lim - 1.5 - D0) / SD)); TER = Math.max(1.5, lim - D0 - n * SD); SH = (gj - gy) / n;}}
      ctx._xcStand = {maxD: +maxD.toFixed(1), n, TER: +TER.toFixed(1)};}
    // 地编 12-04：上弦场照卫星图重做（xianchang.js：跑道、球场、月牙看台），旧的半圈台阶只在 ?oldxc 时还建
    const OLDXC = /oldxc/.test(location.search);
    if (OLDXC) for (let k = 0; k < r.length; k++) {
      const [ax, az] = r[k], [bx, bz] = r[(k + 1) % r.length], mx = (ax + bx) / 2, mz = (az + bz) / 2;
      let ux = mx - cx, uz = mz - cz; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
      if ((ux * jx + uz * jz) / jl < .15) continue;      // 只做朝建南那半圈
      const Ls = Math.hypot(bx - ax, bz - az), th = Math.atan2(bx - ax, bz - az) + Math.PI / 2;
      for (let st = 0; st < n; st++) {
        const d = D0 + st * SD + SD / 2, top = gy + SH * (st + 1), bot = gy - .6;
        push(new THREE.BoxGeometry(Ls * (1 + d / ul) + .2, top - bot, SD + .02), st % 2 ? '#c3bba9' : '#cfc8b7', M(mx + ux * d, (top + bot) / 2, mz + uz * d, th));
      }
      const dt = D0 + n * SD + TER / 2;                                                       // 顶上平台
      push(new THREE.BoxGeometry(Ls * (1 + dt / ul) + .2, gj - gy + .6, TER), '#bdb5a3', M(mx + ux * dt, (gj + gy - .6) / 2, mz + uz * dt, th));
      const de = D0 + n * SD + .3, Le = Ls * (1 + de / ul);                                   // 平台边上的白栏杆
      push(new THREE.BoxGeometry(Le + .1, .1, .12), '#f2efe8', M(mx + ux * de, gj + 1.0, mz + uz * de, th));
      push(new THREE.BoxGeometry(Le + .1, .08, .1), '#f2efe8', M(mx + ux * de, gj + .45, mz + uz * de, th));
      for (let q = 0; q <= Math.floor(Le / 1.6); q++) {const o = -Le / 2 + q * 1.6, tx = Math.cos(th), tz = -Math.sin(th); push(new THREE.BoxGeometry(.12, 1.05, .12), '#f2efe8', M(mx + ux * de + tx * o, gj + .5, mz + uz * de + tz * o, th));}
    }
    // 能走上看台：离场地边多远就在第几级
    const segD = (x, z) => {let best = 1e9, inside = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const [x1, z1] = r[i], [x0, z0] = r[j]; if (((z1 > z) !== (z0 > z)) && (x < (x0 - x1) * (z - z1) / (z0 - z1) + x1)) inside = !inside;
      const vx = x1 - x0, vz = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * vx + (z - z0) * vz) / (vx * vx + vz * vz || 1))); best = Math.min(best, Math.hypot(x0 + vx * t - x, z0 + vz * t - z));} return inside ? -1 : best;};
    if (OLDXC) ctx.surfaces.push((x, z) => {
      if (Math.abs(x - cx) > 140 || Math.abs(z - cz) > 140 || !half(x, z)) return null;
      const d = segD(x, z);
      if (d < D0) return null;
      const st = Math.floor((d - D0) / SD);
      if (st < n) return gy + SH * (st + 1);
      return d < D0 + n * SD + TER ? gj : null;
    });
    ctx.spots.push({name: '厦门大学', sub: '上弦场 · 建南大会堂', x: cx + jx / jl * 30, z: cz + jz / jl * 30, yaw: Math.atan2(jx, jz)});
    ctx.areas = ctx.areas || []; ctx.areas.push({name: '厦门大学', x: cx, z: cz - 200, r: 600});
  }
  if (!/oldxc/.test(location.search)) try {onApproach(292,758,async()=>(await import('./xianchang.js?v=1012')).makeXianchang(ctx)).catch(e => console.error('上弦场', e));} catch (e) {console.error('上弦场', e);}
  if (!new URLSearchParams(location.search).has('oldcivic')) try {
    (await import('./civic_center.js?v=1012')).makeCivicCenter(ctx);
  } catch(e) {console.error('文化艺术中心',e);}
  if (!/notyzx/.test(location.search)) try {onApproach(1378,-4940,async()=>(await import('./sportscenter.js?v=1012')).makeSportsCenter(ctx)).catch(e => console.error('体育中心', e));} catch (e) {console.error('体育中心', e);}   // 地编 12-04：厦门体育中心（体育场、体育馆、游泳馆、室外球场）
  if (!/noswim/.test(location.search)) try {onApproach(-99,-1680,async()=>(await import('./swimhall.js?v=1012')).makeSwimHall(ctx)).catch(e => console.error('游泳馆', e));} catch (e) {console.error('游泳馆', e);}   // 地编 12-10：厦门市游泳馆（文园路 97 号，露天 50 米池 + 跳水池 + 训练池），从体育中心搬过来

  // ===================== 鼓浪屿 =====================
  const rock = (x, y, z, s, c) => {const g = new THREE.IcosahedronGeometry(1, 2), q = g.attributes.position; for (let v = 0; v < q.count; v++) {const a = q.getX(v), b = q.getY(v), cc = q.getZ(v), n = 1 + (hashf(a * 2 + x, b * 2, cc * 2 + z) - .5) * .35; q.setXYZ(v, a * n, b * n * .8, cc * n);}
    g.scale(s * rr(1, 1.4), s * rr(.75, 1), s); g.computeVertexNormals(); push(g, c, M(x, y, z, rr(0, 6)));};
  // 日光岩：在真实点位附近找最高的地方，一堆巨大的浅色花岗岩，顶上观景台、白栏杆、旗杆
  if (false && L.riguang) {             // 换成 xmmarks 里照片建模的日光岩
    let [px, pz] = L.riguang, ph = -1;
    for (let dx = -60; dx <= 60; dx += 5) for (let dz = -60; dz <= 60; dz += 5) {const h = ground(L.riguang[0] + dx, L.riguang[1] + dz); if (h > ph) {ph = h; px = L.riguang[0] + dx; pz = L.riguang[1] + dz;}}
    const RC = ['#7d7466', '#6f685c', '#8a8070', '#655e53']; let top = ph;
    for (let k = 0; k < 16; k++) {const a = rr(0, 6.28), d = rr(0, 16), s = rr(5, 12), x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d, y = ground(x, z) + s * .3 + (d < 8 ? rr(4, 12) : 0); rock(x, y, z, s, pick(RC)); top = Math.max(top, y + s * .55);}
    rock(px, top - 2, pz, 7, '#a39a88'); top += 3;
    push(new THREE.BoxGeometry(7, .5, 5), '#cfc8ba', M(px, top, pz, .4));
    for (let k = 0; k < 24; k++) {const a = k / 24 * 6.283; push(new THREE.CylinderGeometry(.04, .04, 1.1, 4), '#f4f4f2', M(px + Math.cos(a) * 3.3, top + .8, pz + Math.sin(a) * 2.4));}
    push(new THREE.TorusGeometry(1, .05, 4, 32).rotateX(Math.PI / 2).scale(3.3, 1, 2.4), '#f4f4f2', M(px, top + 1.3, pz));
    push(new THREE.CylinderGeometry(.08, .1, 9, 6), '#e8e8e8', M(px + 1.5, top + 4.5, pz));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshStandardMaterial({color: '#d8261c', side: THREE.DoubleSide, roughness: .8})); f.position.set(px + 2.7, top + 8.1, pz); scene.add(f);
    for (let k = 0; k < 60; k++) {const a = k * .22, d = 34 - k * .45, x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d, y = ground(x, z); if (y < 1) continue; push(new THREE.CylinderGeometry(.05, .05, 1.1, 4), '#f2f2f0', M(x, y + .55, z));}
    const r = []; for (let k = 0; k < 12; k++) {const a = k / 12 * 6.283; r.push([px + Math.cos(a) * 14, pz + Math.sin(a) * 14]);} addColl(r);
    ctx.spots.push({name: '日光岩', sub: '鼓浪屿最高处', x: px + 40, z: pz + 10, yaw: Math.atan2(-40, -10)});
  }
  // 郑成功像（皓月园）：海边礁石上一尊花岗岩巨像，面朝东
  if (false && L.zcg) {                 // 换成 xmmarks 里照片建模的郑成功像
    const [bx, bz] = L.zcg, y0 = Math.max(ground(bx, bz), .8), gc = '#b3aa98';
    for (let k = 0; k < 5; k++) rock(bx + rr(-4, 4), y0 + rr(1, 4), bz + rr(-4, 4), rr(4, 7), pick(['#7a7368', '#6c665c', '#857d70']));
    const t = M(bx, y0 + 8, bz, Math.PI / 2), add = (g, x, y, z, c = gc) => push(g, c, t.clone().multiply(M(x, y, z)));
    add(new THREE.CylinderGeometry(1.5, 2.6, 7.5, 12), 0, 3.75, 0); add(new THREE.CylinderGeometry(1.35, 1.5, 4, 12), 0, 9.5, 0); add(new THREE.BoxGeometry(4.2, 1.2, 2.2), 0, 11.3, 0);
    add(new THREE.CylinderGeometry(.5, .55, .8, 10), 0, 12.3, 0); add(new THREE.SphereGeometry(1.05, 14, 10), 0, 13.3, 0); add(new THREE.ConeGeometry(1.3, 1.3, 12), 0, 14.5, 0);
    add(new THREE.CylinderGeometry(.42, .38, 4.2, 8), -2, 9.3, .4); add(new THREE.CylinderGeometry(.42, .38, 3.4, 8), 2, 10, .9); add(new THREE.BoxGeometry(.25, 7, .25), 2.2, 7.2, 1.3);
    add(new THREE.BoxGeometry(5, 2.6, 3.2), 0, 12, -1.6, '#a8a08f');
    const r = []; for (let k = 0; k < 10; k++) {const a = k / 10 * 6.283; r.push([bx + Math.cos(a) * 6, bz + Math.sin(a) * 6]);} addColl(r);
    // 找一个能站、看得见正面的位置：从东边（正面）开始往两边转
    let sx = bx - 30, sz = bz;
    for (let k = 0; k < 16; k++) {const a = Math.PI / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8; const x = bx + Math.sin(a) * 26, z = bz + Math.cos(a) * 26; if (ground(x, z) > .8) {sx = x; sz = z; break;}}
    ctx.spots.push({name: '郑成功塑像', sub: '鼓浪屿 · 皓月园', x: sx, z: sz, yaw: Math.atan2(bx - sx, bz - sz)});
  }
  // 龙头路：长石凳、铸铁路灯（照实景照片，路中间不种树）、两边小店招牌（真实店名夹着小吃类别字）
  const lt = W.names.filter(([n]) => n === '龙头路').sort((a, b) => b[1].length - a[1].length)[0];
  if (lt) {
    const pts = lt[1], Sg = []; let acc = 0;
    for (let k = 0; k < pts.length - 1; k++) {const [ax, az] = pts[k], [bx, bz] = pts[k + 1], l = Math.hypot(bx - ax, bz - az); if (l < .01) continue; Sg.push({x: ax, z: az, tx: (bx - ax) / l, tz: (bz - az) / l, d: acc, l}); acc += l;}
    const at = d => {let q = Sg[0]; for (const s of Sg) if (s.d <= d) q = s; const t = d - q.d; return {x: q.x + q.tx * t, z: q.z + q.tz * t, tx: q.tx, tz: q.tz};};
    const pip = (r, x, z) => {let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const xi = r[i][0], zi = r[i][1], xj = r[j][0], zj = r[j][1]; if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) c = !c;} return c;};
    // 龙头路两边的楼要先读进来（地块是边走边读的）
    {const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]), CHs = W.chunk; for (let i = Math.floor((Math.min(...xs) - 30) / CHs); i <= Math.floor((Math.max(...xs) + 30) / CHs); i++) for (let j = Math.floor((Math.min(...zs) - 30) / CHs); j <= Math.floor((Math.max(...zs) + 30) / CHs); j++) {const c = ctx.city.CK.get(i + ',' + j); if (c) await ctx.city.fetchChunk(c);}}
    const near = ctx.colliders.filter(o => o.bb[2] > Math.min(...pts.map(p => p[0])) - 30 && o.bb[0] < Math.max(...pts.map(p => p[0])) + 30 && o.bb[3] > Math.min(...pts.map(p => p[1])) - 30 && o.bb[1] < Math.max(...pts.map(p => p[1])) + 30);
    const hit = (x, z) => near.some(o => x >= o.bb[0] && x <= o.bb[2] && z >= o.bb[1] && z <= o.bb[3] && pip(o.p, x, z));
    // 长石凳
    for (let d = 26; d < acc - 8; d += 30) {const q = at(d), ry = Math.atan2(q.tx, q.tz); for (const o of [-3.4, 3.4]) {const x = q.x - q.tz * o, z = q.z + q.tx * o, y = ground(x, z), t = M(x, y, z, ry);
      push(new THREE.BoxGeometry(.55, .12, 2.4), '#d3cdc1', t.clone().multiply(M(0, .46, 0))); push(new THREE.BoxGeometry(.45, .42, .4), '#c4bdb0', t.clone().multiply(M(0, .21, -.85))); push(new THREE.BoxGeometry(.45, .42, .4), '#c4bdb0', t.clone().multiply(M(0, .21, .85)));}}
    // 铸铁路灯：黑色灯杆 + 玻璃灯笼
    const lampG = [];
    for (let d = 6; d < acc - 4; d += 24) {const q = at(d); for (const o of [-4.3, 4.3]) {const x = q.x - q.tz * o, z = q.z + q.tx * o, y = ground(x, z);
      push(new THREE.CylinderGeometry(.07, .12, 3.6, 8), '#1f2224', M(x, y + 1.8, z)); push(new THREE.CylinderGeometry(.16, .16, .25, 8), '#1f2224', M(x, y + 3.65, z)); lampG.push(M(x, y + 3.95, z)); (ctx.lights = ctx.lights || []).push([x, z, 9, '255,210,150', .45]);}}
    {const lm = new THREE.MeshStandardMaterial({color: '#fff3d6', emissive: '#ffcf8a', emissiveIntensity: .2}); ctx.onTod.push(t => {lm.emissiveIntensity = .2 + t.night * 2.5;});
      const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(.2, .14, .45, 8), lm, lampG.length); lampG.forEach((m, k) => im.setMatrixAt(k, m)); scene.add(im);}
    // 店招：在路两边找到楼墙，挂在一层楼高
    // 维基共享资源的龙头路照片里拍到的：建设银行（蓝底白字）、新华书店、张三疯奶茶（墨绿底）、康师傅私房牛肉面（红底）
    const NM = ['糖村花生汤', '中国建设银行', '叶氏麻糍', '古茗', '新华书店', '中国邮政', '农贸市场', '馅饼', '张三疯奶茶', '鱼丸', '海蛎煎', '康师傅私房牛肉面', '芒果干', '肉松', '沙茶面', '烧肉粽', '特产', '奶茶', '土笋冻', '花生汤'];
    const BGX = {'中国建设银行': '#1f4e9a', '新华书店': '#6e2418', '张三疯奶茶': '#1f4a3c', '康师傅私房牛肉面': '#c0201a'};
    const Wd = 512, Hh = 96, [c, g] = cv(Wd, Hh * NM.length);
    NM.forEach((t, k) => {const y = k * Hh, bg = BGX[t] || ['#b3261e', '#1d4e5f', '#f2ead8', '#2c2c2c', '#7a3b1e'][k % 5]; g.fillStyle = bg; g.fillRect(0, y, Wd, Hh); g.strokeStyle = '#e8c46a'; g.lineWidth = 5; g.strokeRect(5, y + 5, Wd - 10, Hh - 10);
      g.fillStyle = bg === '#f2ead8' ? '#a8231b' : bg === '#1f4e9a' || bg === '#1f4a3c' ? '#ffffff' : '#f3d27a'; g.font = 'bold 58px "KaiTi","STKaiti","SimHei",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const sx = Math.min(1, (Wd - 40) / g.measureText(t).width); g.save(); g.translate(Wd / 2, y + Hh / 2); g.scale(sx, 1); g.fillText(t, 0, 2); g.restore();});
    const sm = new THREE.MeshStandardMaterial({map: ctex(c, false), emissive: '#ffffff', emissiveMap: ctex(c, false), emissiveIntensity: .15, roughness: .6});
    ctx.onTod.push(t => {sm.emissiveIntensity = .15 + t.night * 1.1;});
    const sg = []; let k = 0;
    for (let d = 8; d < acc - 6; d += 11) {const q = at(d); for (const sd of [-1, 1]) {let h = 0; for (let o = 4; o < 14; o += .5) if (hit(q.x - q.tz * o * sd, q.z + q.tx * o * sd)) {h = o; break;} if (!h) continue;
      const o = (h - .25) * sd, x = q.x - q.tz * o, z = q.z + q.tx * o, y = ground(x, z), ry = Math.atan2(q.tx, q.tz) + (sd > 0 ? Math.PI / 2 : -Math.PI / 2), n = k++ % NM.length;
      const pg = new THREE.PlaneGeometry(3.6, .68), uv = pg.attributes.uv; for (let v = 0; v < uv.count; v++) uv.setY(v, 1 - (n + 1 - uv.getY(v)) / NM.length);
      const t = M(x, y + 3.3, z, ry); pg.applyMatrix4(t.clone().multiply(M(0, 0, .09))); sg.push(pg);
      push(new THREE.BoxGeometry(3.9, .9, .12), '#3a3530', t.clone().multiply(M(0, 0, .02)));}}
    if (sg.length) scene.add(new THREE.Mesh(mergeGeometries(sg), sm));
  }
  // 扩大后新增的传送点（位置来自 OSM 的站点、路名）
  const road = n => W.spots[n] ? [W.spots[n][0], W.spots[n][1], W.spots[n][2]] : null;
  const poi = (k, ty) => {const p = ctx.POI.find(q => q[2] === k || (q[2].includes(k) && (!ty || q[3] === ty))); return p ? [p[0], p[1], 0] : null;};
  for (const [name, sub, at] of [
    ['中山公园', '老城北边的大公园', poi('中山公园')], ['植物园', '万石山', poi('厦门市园林植物园游客服务中心')], ['筼筜湖', '湖滨中路', road('湖滨中路')],
    ['厦门站', '火车站', poi('厦门站', 'building')], ['白鹭洲', '筼筜湖边的公园', poi('白鹭洲站')], ['胡里山', '环岛南路', road('环岛南路')],
    ['曾厝垵', '文创渔村', poi('曾厝垵')], ['会展中心', '环岛东路', poi('会展中心公交场站')],
  ]) if (at) ctx.spots.push({name, sub, x: at[0], z: at[1], yaw: at[2]});
  ctx.areas = ctx.areas || [];
  for (const [n, k, r] of [['中山公园', '中山公园', 350], ['曾厝垵', '曾厝垵', 450], ['厦门站', '厦门站', 400]]) {const q = poi(k); if (q) ctx.areas.push({name: n, x: q[0], z: q[1], r});}
  // 隧道洞口：混凝土端墙（两根墩 + 横梁 + 两侧翼墙），洞里是黑的，夜里一排暖黄灯
  {const conc = '#c9c5bd', dark = new THREE.MeshBasicMaterial({color: '#0b0c0e'}), lampM = new THREE.MeshStandardMaterial({color: '#fff3d0', emissive: '#ffcf7a', emissiveIntensity: .4});
    ctx.onTod.push(t => {lampM.emissiveIntensity = .4 + t.night * 2;});
    const darkG = [], lampG = [];
    ctx.zhonggu=makeZhongguTunnel(ctx);
    for (const [x, z, a, w] of W.portals || []) {
      if(ctx.zhonggu.mouth(x,z))continue;
      const y = ground(x, z), t = M(x, y, z, a), add = (geo, lx, ly, lz, c = conc) => push(geo, c, t.clone().multiply(M(lx, ly, lz)));
      const hw = w / 2;
      add(new THREE.BoxGeometry(2.2, 8.5, 1.6), -hw - 1.1, 4.25, 0); add(new THREE.BoxGeometry(2.2, 8.5, 1.6), hw + 1.1, 4.25, 0);
      add(new THREE.BoxGeometry(w + 4.4, 2.6, 1.6), 0, 7.2, 0); add(new THREE.BoxGeometry(w + 5.4, .5, 2), 0, 8.7, 0, '#b7b2a8');
      for (const s of [-1, 1]) {const wg = new THREE.BoxGeometry(.8, 5, 9); wg.rotateY(s * .45); add(wg, s * (hw + 4.5), 2.5, -3.6);}
      const dg = new THREE.PlaneGeometry(w, 5.9); dg.rotateY(Math.PI); dg.applyMatrix4(t.clone().multiply(M(0, 2.95, .9))); darkG.push(dg);
      add(new THREE.BoxGeometry(w + .6, 6.2, 12), 0, 3.1, 7.2);   // 地编 12-11：洞口后面原来是 12 米纯黑盒子，平地上的下穿通道（会展中心前）整个露在地面上，高处看是黑方块 → 改成混凝土外壳（埋在山里的看不到），洞口正面的黑面照旧
      for (let k = -2; k <= 2; k++) {const lg = new THREE.BoxGeometry(.5, .12, .3); lg.applyMatrix4(t.clone().multiply(M(k * w / 5, 5.6, .7))); lampG.push(lg);}
    }
    const strip = a => a.map(g => {g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); return g;});
    if (darkG.length) scene.add(new THREE.Mesh(mergeGeometries(strip(darkG)), dark));
    if (lampG.length) scene.add(new THREE.Mesh(mergeGeometries(strip(lampG)), lampM));
  }
  // 铁路：碎石道床（梯形断面）+ 两根钢轨 + 枕木，贴着地形；站台是混凝土台子
  {const ballast = [], rails = [], sleepers = [];
    for (const line of W.rails || []) {
      const P = [];
      for (let k = 0; k < line.length - 1; k++) {const [ax, az] = line[k], [bx, bz] = line[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 3)); for (let s_ = 0; s_ < n; s_++) P.push([ax + (bx - ax) * s_ / n, az + (bz - az) * s_ / n]);}
      P.push(line[line.length - 1]);
      let acc = 0;
      for (let k = 0; k < P.length - 1; k++) {
        const [ax, az] = P[k], [bx, bz] = P[k + 1], L = Math.hypot(bx - ax, bz - az); if (L < .01) continue;
        const nx = -(bz - az) / L, nz = (bx - ax) / L, ya = Math.max(ground(ax, az), .5), yb = Math.max(ground(bx, bz), .5);
        // 道床：底宽 3.6、顶宽 2.8、高 0.35
        const q = (x, z, o, y) => [x + nx * o, y, z + nz * o];
        const quadP = (A, B, C, D) => ballast.push(...A, ...B, ...C, ...A, ...C, ...D);
        quadP(q(ax, az, -1.4, ya + .35), q(bx, bz, -1.4, yb + .35), q(bx, bz, 1.4, yb + .35), q(ax, az, 1.4, ya + .35));
        for (const s_ of [-1, 1]) quadP(q(ax, az, s_ * 1.8, ya - .05), q(bx, bz, s_ * 1.8, yb - .05), q(bx, bz, s_ * 1.4, yb + .35), q(ax, az, s_ * 1.4, ya + .35));
        // 钢轨：轨距 1.435
        for (const o of [-.72, .72]) {const A = q(ax, az, o - .04, ya + .52), B = q(bx, bz, o - .04, yb + .52), C = q(bx, bz, o + .04, yb + .52), D = q(ax, az, o + .04, ya + .52); rails.push(...A, ...B, ...C, ...A, ...C, ...D);
          const A2 = q(ax, az, o - .04, ya + .38), B2 = q(bx, bz, o - .04, yb + .38); rails.push(...A2, ...B2, ...B, ...A2, ...B, ...A);}
        // 枕木：每 0.7 米一根
        for (let d = (0.7 - acc % .7) % .7; d < L; d += .7) {const t = d / L, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = ya + (yb - ya) * t; sleepers.push([x, y + .41, z, Math.atan2(nx, nz)]);}
        acc += L;
      }
    }
    const mk = (arr, mat) => {if (!arr.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m);};
    const bm = new THREE.MeshStandardMaterial({color: '#7d756b', roughness: 1, side: THREE.DoubleSide});
    const rm = new THREE.MeshStandardMaterial({color: '#9aa0a6', metalness: .85, roughness: .35, side: THREE.DoubleSide});
    mk(ballast, bm); mk(rails, rm);
    if (sleepers.length) {const sg = new THREE.BoxGeometry(2.5, .14, .24), im = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({color: '#5b5650', roughness: .95}), sleepers.length), o = new THREE.Object3D();
      sleepers.forEach(([x, y, z, a], k) => {o.position.set(x, y, z); o.rotation.set(0, a, 0); o.updateMatrix(); im.setMatrixAt(k, o.matrix);}); im.receiveShadow = true; scene.add(im);
      // 地编 降面数（2026-11-30）：枕木四万多根（一根 12 面，共 49 万面），350 米外看不见——按块（perf.js 切的子块；没切就整个）离镜头的距离开关
      let st = 0; (ctx.onFrame = ctx.onFrame || []).push(dt => {st -= dt || 0; if (st > 0) return; st = .5; const P = ctx.camera && ctx.camera.position; if (!P) return;
        const tiles = im.children.length ? im.children : [im];
        for (const t of tiles) {if (!t.__fc) {t.computeBoundingSphere(); t.updateMatrixWorld(); t.__fc = [t.boundingSphere.center.clone().applyMatrix4(t.matrixWorld), t.boundingSphere.radius];} t.visible = t.__fc[0].distanceTo(P) - t.__fc[1] < 350;}});}
    // 站台
    for (const r of W.platforms || []) {
      const y = Math.max(...r.map(([x, z]) => ground(x, z))) + 1.1;
      const sh = new THREE.Shape(r.map(([x, z]) => new THREE.Vector2(x, -z)));
      const g = new THREE.ExtrudeGeometry(sh, {depth: 1.3, bevelEnabled: false}); g.rotateX(-Math.PI / 2); g.translate(0, y - 1.3, 0);
      push(g, '#c9c6bf', new THREE.Matrix4());
    }
  }
  if (G.length) {const m = new THREE.Mesh(mergeGeometries(G), vc); m.castShadow = m.receiveShadow = true; scene.add(m);}
}

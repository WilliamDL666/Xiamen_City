// ---------- 高崎机场观光客机：停机位 / 滑行 / 起飞 / 降落（生图建模 2026-12-05，总策划第三期第 2 批）----------
// 模型：assets/bld/airliner.glb（tools/v2/bld/b_airliner.py）：白色窄体双发、海蓝腰线、无标志；节点 body + gear（起落架，起飞后藏）
//   原点 = 主起落架正下方地面（抬头绕这一点转）；机头 +Z；前登机门在原点前约 16.5 米、机身左侧
// 场地照地编 airport.js 的 ctx.places.airport：frame（r 沿跑道往东北、n 往东南朝航站楼）、stands、runway、taxi
//   停机位：机头朝航站楼（+n，照真实机场；地编 12-05 改），前门对着廊桥头（stand 点）→ 主起落架在 stand 点往跑道方向 16.5 米
// 段：park（停在机位，默认 0 号）→ taxi_out（沿机位线到滑行道 → 西南头联络道 → 05 跑道头对正）
//     （滑出先由拖车往后推出机位、推到滑行道上机头转向西南，停 3 秒摘拖车，再自己滑）
//     → takeoff（05 方向往东北：加速到 66 m/s 抬头 10°，离地后 8° 爬升、5 秒收起落架，450 米高后藏起来 = away）
//     land（23 方向从东北进近：3° 下滑、拉平、接地后刹车到 9 m/s）→ taxi_in（西南头联络道 → 滑行道 → 拐进机位，机头朝前自己开进去，停在停止线）
// 对外：ctx.airliner = {play(段名, {stand}) → Promise（段跑完 resolve）, update(dt), pos, root, seg(), rate, seat(row, col), onboard(), setOnboard(v)}（客舱见下面「客舱」一节）
//   pos 每帧更新：{x, y, z, yaw, pitch, v（米/秒）, seg}；rate 是播放倍速（默认 1，真实速度，滑出约 1.5 分钟）
//   play 不接前一段也行：takeoff 不在跑道头就先放到跑道头，taxi_out 不在机位就先放到机位，taxi_in 不在跑道上就先放到脱离点
//   坐飞机的玩法（玩法设计）：镜头挂 root 下（例：root.add(cam)，舷窗位置约 (±1.8, 3.6, 0~14)）
import {makeFolk} from './toyfolk.js?v=1012';
import {makeCabinFX} from './airliner_cabinfx.js?v=1012';
import {regional} from './regional.js?v=1012';
import {bounce} from './arcade_kit.js?v=1012';
// 从现有实体客机提取一次顶点色网格，远机位仅按楼各绘制一批，起降中的客机保持独立。
function parkedAircraft(ctx,A,body){
  if(!A.hubs)return;
  const T=ctx.THREE,pos=[],colors=[],index=[];
  body.updateMatrixWorld(true);
  body.traverse(m=>{
    if(!m.isMesh)return;
    const g=m.geometry,p=g.attributes.position,c=m.material.color,v=new T.Vector3(),base=pos.length/3;
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
      pos.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b);
    }
    for(let i=0;i<(g.index?.count||p.count);i++)index.push(base+(g.index?g.index.getX(i):i));
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(index);g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.53,side:T.DoubleSide});
  mat.userData.noToy=true;
  const {r,n,O}=A.frame;
  for(const stations of [
    [[-931,429,0],[-815,429,0],[-708,429,0],[-386,429,0],[-271,429,0]],
    [[1159,346,1],[1159,486,1],[1159,591,1],[1159,413,1],[1159,540,1]]
  ]){
    const im=new T.InstancedMesh(g,mat,stations.length);
    im.name='高崎 · 远机位';im.userData.noFarCull=true;
    stations.forEach(([x,z,d],i)=>{
      const M=new T.Matrix4().makeRotationY(Math.atan2(...n)+d*Math.PI/2);
      M.setPosition(O[0]+x*r[0]+z*n[0],A.runway.a.y+.044,O[1]+x*r[1]+z*n[1]);
      im.setMatrixAt(i,M);
    });
    im.computeBoundingSphere();ctx.scene.add(im);
  }
}
export async function makeAirliner(ctx) {
  const A = ctx.places && ctx.places.airport; if (!A || !A.frame) return null;
  const {THREE, scene} = ctx, D2R = Math.PI / 180, DOOR = 16.5;
  const gl = await ctx.GL.loadAsync('../assets/bld/airliner.glb?v=1012');
  const body = gl.scene; body.traverse(o => {if (o.isMesh) {o.castShadow = !/light/.test(o.material.name); o.material.userData.toy = true;}});
  parkedAircraft(ctx,A,body);
  const gear = body.getObjectByName('gear');
  const root = new THREE.Group(); root.name = 'airliner'; root.userData.noFarCull = true; root.userData.noNightOutline = true; root.add(body); scene.add(root);
  // ---- 航行灯（模型里的灯珠太小，这里另放发光点）：左翼尖红、右翼尖绿常亮；背上 / 肚下红色防撞灯闪、翼尖和机尾白色频闪 ----
  const lg = new THREE.SphereGeometry(.32, 8, 6), lm = c => {const m = new THREE.MeshBasicMaterial({color: c}); m.userData.noToy = true; return m;};
  const dot = (c, x, y, z, s = 1) => {const o = new THREE.Mesh(lg, lm(c)); o.position.set(x, y, z); o.scale.setScalar(s); root.add(o); return o;};
  dot('#ff3a2e', 18.1, 3.56, -4.1); dot('#3aff7a', -18.1, 3.56, -4.1);                    // glTF：+X 是飞机左边
  const BEACON = [dot('#ff2a1e', 0, 5.5, -1, 1.3), dot('#ff2a1e', 0, 1.3, 0, 1.3)], STROBE = [dot('#ffffff', 18.1, 3.7, -4.5, 1.1), dot('#ffffff', -18.1, 3.7, -4.5, 1.1), dot('#ffffff', 0, 4.75, -17.7, 1.1)];
  let blinkT = 0;
  const blink = dt => {blinkT = (blinkT + dt) % 1.2; for (const o of BEACON) o.visible = blinkT < .15; for (const o of STROBE) o.visible = (blinkT > .6 && blinkT < .66) || (blinkT > .75 && blinkT < .81);};
  // ---- 机场本地坐标 (r, n) ↔ 世界 ----
  const {O, r: RV, n: NV} = A.frame, Y0 = A.runway.a.y;
  const W = (r, n) => [O[0] + RV[0] * r + NV[0] * n, O[1] + RV[1] * r + NV[1] * n];
  const L = (x, z) => {const dx = x - O[0], dz = z - O[1]; return [dx * RV[0] + dz * RV[1], dx * NV[0] + dz * NV[1]];};
  const RW1 = L(A.runway.b.x, A.runway.b.z)[0], TX = L(A.taxi[1].x, A.taxi[1].z)[1], LINK = L(A.taxi[2].x, A.taxi[2].z)[0];
  const STANDS = A.stands.map(s => {const [r, n] = L(s.x, s.z); return {r, n: n - DOOR};});   // 主起落架位置（机头朝楼，起落架在前门往跑道 16.5 米）
  const S = {r: 0, n: 0, h: 0, dr: 0, dn: -1, pitch: 0, v: 0};   // 状态：位置、离地高、机头方向（r, n 平面单位向量）、俯仰、速度
  const pos = {x: 0, y: 0, z: 0, yaw: 0, pitch: 0, v: 0, seg: 'park'};
  let seg = 'park', Q = [], cur = null, done = null, stand = 0;

  // ---- 路径：折线拐角倒圆（二次贝塞尔），按弧长取点 ----
  function dense(pts, fil) {
    const P = [pts[0]];
    for (let k = 1; k < pts.length - 1; k++) {
      const a = pts[k - 1], b = pts[k], c = pts[k + 1], l1 = Math.hypot(a[0] - b[0], a[1] - b[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
      if (l1 < 1e-3 || l2 < 1e-3) {P.push(b); continue;}
      const t = Math.min(fil, l1 / 2, l2 / 2), p1 = [b[0] + (a[0] - b[0]) / l1 * t, b[1] + (a[1] - b[1]) / l1 * t], p2 = [b[0] + (c[0] - b[0]) / l2 * t, b[1] + (c[1] - b[1]) / l2 * t];
      for (let j = 0; j <= 12; j++) {const u = j / 12, w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u; P.push([w0 * p1[0] + w1 * b[0] + w2 * p2[0], w0 * p1[1] + w1 * b[1] + w2 * p2[1]]);}
    }
    P.push(pts[pts.length - 1]);
    const Q2 = [P[0]]; for (const p of P) {const q = Q2[Q2.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3) Q2.push(p);}
    const cum = [0]; for (let k = 1; k < Q2.length; k++) cum.push(cum[k - 1] + Math.hypot(Q2[k][0] - Q2[k - 1][0], Q2[k][1] - Q2[k - 1][1]));
    return {P: Q2, cum, L: cum[cum.length - 1]};
  }
  function at(D, s) {
    if (D.P.length < 2) return D.P[0];
    s = Math.max(0, Math.min(D.L, s)); let k = 1; while (k < D.P.length - 1 && D.cum[k] < s) k++;
    const a = D.P[k - 1], b = D.P[k], u = (s - D.cum[k - 1]) / ((D.cum[k] - D.cum[k - 1]) || 1); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  }
  // 沿路径走：起步加速、快到终点按刹车距离减速；rev = 倒着走（拖车推，机头朝反方向）
  function pathStep(pts, {v = 9, a = 1.2, rev = false, fil = 28} = {}) {
    let D, s = 0;
    return {start() {D = dense([[S.r, S.n], ...pts], fil);},
      update(dt) {
        const rem = D.L - s, vt = Math.min(v, Math.sqrt(2 * a * Math.max(rem, 0)));
        S.v += Math.max(-a * 2 * dt, Math.min(a * dt, vt - S.v)); s += Math.max(S.v, .4) * dt;
        const p = at(D, s), q1 = at(D, s - 3), q2 = at(D, s + 3); S.r = p[0]; S.n = p[1];
        const dr = q2[0] - q1[0], dn = q2[1] - q1[1], l = Math.hypot(dr, dn); if (l > 1e-3) {S.dr = (rev ? -dr : dr) / l; S.dn = (rev ? -dn : dn) / l;}
        if (s >= D.L) {S.v = 0; return true;}
      }};
  }
  const waitStep = sec => ({update(dt) {return (sec -= dt) <= 0;}});
  const gearDown = on => {if (gear) gear.visible = on;};
  function placeAt(r, n, dr, dn) {Object.assign(S, {r, n, h: 0, dr, dn, pitch: 0, v: 0}); root.visible = true; gearDown(true);}
  const parkAt = k => {stand = k; const st = STANDS[k]; placeAt(st.r, st.n, 0, 1);};   // 机头朝航站楼
  const onRunwayLineup = () => S.h === 0 && Math.abs(S.n) < 3 && Math.abs(S.r - (LINK + 50)) < 15 && S.dr > .9;

  // 起飞（05：往 +r）：滑跑加速 → 抬头 → 爬升收轮 → 450 米高藏起来
  function takeoffStep() {
    let ph = 'roll', tl = 0, gam = 0;
    return {update(dt) {
      if (ph === 'roll') {S.v += 3.8 * dt; if (S.v >= 66) {ph = 'rot'; tl = 0;}}
      else if (ph === 'rot') {tl += dt; S.v += 2.5 * dt; S.pitch = Math.min(1, tl / 3) * 10 * D2R; if (tl >= 3) {ph = 'climb'; tl = 0;}}
      else {tl += dt; S.v = Math.min(85, S.v + dt); gam = Math.min(1, tl / 4) * 8 * D2R; S.h += S.v * Math.sin(gam) * dt; S.pitch = gam + 3 * D2R; if (tl > 5) gearDown(false);}
      const hv = S.v * Math.cos(gam); S.r += S.dr * hv * dt; S.n += S.dn * hv * dt;
      if (S.h > 450) {root.visible = false; return true;}
    }};
  }
  // 降落（23：从东北往 −r）：3° 下滑 → 最后 120 米拉平抬头 → 接地刹车，到西南头联络道前减到滑行速度
  function landStep() {
    const rTD = RW1 - 90, tg = Math.tan(3 * D2R), rEnd = LINK + 50;
    let ph = 'app', aB = 0;
    return {start() {placeAt(rTD + 3200, 0, -1, 0); S.h = 3200 * tg; S.v = 70; S.pitch = 2.5 * D2R; aB = (70 * 70 - 81) / (2 * (rTD - rEnd));},
      update(dt) {
        if (ph === 'app') {S.r -= S.v * dt; const d = S.r - rTD; S.h = Math.max(0, d * tg); S.pitch = (2.5 + (d < 120 ? (1 - Math.max(d, 0) / 120) * 3 : 0)) * D2R; if (d <= 0) {ph = 'roll'; S.h = 0;}}
        else {S.v = Math.max(9, S.v - aB * dt); S.r -= S.v * dt; S.pitch = Math.max(0, S.pitch - 2 * D2R * dt); if (S.r <= rEnd) {S.pitch = 0; return true;}}
      }};
  }
  const SEGS = {
    park: o => [{start() {parkAt(o.stand ?? stand);}, update: () => true}],
    taxi_out: o => {const k = o.stand ?? stand, st = STANDS[k];
      return [{start() {if (o.prev !== 'park' || k !== stand) parkAt(k);}, update: () => true},
        pathStep([[st.r,st.n-48],[st.r+26,st.n-48]],{v:1.85,a:.38,rev:true,fil:26}), waitStep(3),   // 拖车往后推出机位，推上滑行道时机头转向西南（−r）；停 3 秒摘拖车
        pathStep([[st.r,st.n-48],[st.r,TX],[LINK,TX],[LINK,0],[LINK+50,0]],{v:15,a:1.36,fil:29}), waitStep(2)];},
    takeoff: () => [{start() {if (!onRunwayLineup()) placeAt(LINK + 50, 0, 1, 0);}, update: () => true}, takeoffStep()],
    land: () => [landStep()],
    taxi_in: o => {const k = o.stand ?? stand, st = STANDS[k];
      return [{start() {if (o.prev !== 'landed') placeAt(LINK + 50, 0, -1, 0);}, update: () => true},
        pathStep([[LINK, 0], [LINK, TX], [st.r, TX], [st.r, st.n]], {v:14,a:1.17,fil:26}), {start() {stand = k;}, update: () => true}];},   // 沿滑行道过来，拐进机位，机头朝前开到停止线
  };
  const END = {park: 'park', taxi_out: 'lineup', takeoff: 'away', land: 'landed', taxi_in: 'park'};
  function play(name, o = {}) {
    if (!SEGS[name]) return Promise.reject(new Error('客机没有这一段：' + name));
    if (done) done(false);
    Q = SEGS[name]({...o, prev: seg}); cur = null; seg = name;
    return new Promise(res => {done = ok => {done = null; res(ok);}; ctx.airliner._end = END[name];});
  }
  function apply() {
    const [x, z] = W(S.r, S.n), yaw = Math.atan2(RV[0] * S.dr + NV[0] * S.dn, RV[1] * S.dr + NV[1] * S.dn);
    root.position.set(x, Y0 + S.h, z); root.rotation.set(-S.pitch, yaw, 0, 'YXZ');
    Object.assign(pos, {x, y: Y0 + S.h, z, yaw, pitch: S.pitch, v: S.v, seg});
  }
  function update(dt) {
    blink(Math.min(dt || 0, .1));
    dt = Math.min(dt || 0, .1) * (api.rate || 1);
    let guard = 4;
    while (guard-- > 0) {
      if (!cur) {if (!Q.length) break; cur = Q.shift(); if (cur.start) cur.start();}
      if (cur.update(dt)) {cur = null; dt = 0; if (!Q.length) {seg = api._end || seg; if (done) done(true);}} else break;
    }
    apply();
  }
  // ---- 客舱（生图建模 12-05，用户「像正常乘客一样看到飞机里的东西」）：assets/bld/airliner_cabin.glb（tools/v2/bld/b_airliner_cabin.py）----
  //   20 排 2+2（A 左窗、F 右窗，过道在 C / D 之间），排距 0.945，地板高 2.8；前门进来就是第一排；前厨房 + 帘子、后厨房 / 洗手间、行李架、阅读灯、舷窗
  //   镜头或玩家进了机身（本地 |x| < 2.1、地板到 5.4 米高、机头到后隔板）才加载 / 显示客舱；在里面时机身外皮改单面、内外窗面已从模型移除，保留窗框和真实窗洞
  //   对外：seat(row, col) → {x, y, z（坐垫上面）, eye（坐着的眼睛）, yaw, pitch, local, window, aisle}；onboard() 现在是不是在机舱里；setOnboard(true / false / null = 自动)
  const CAB = {FL: 2.8, ROW1: -14.9, PITCH: .945, ROWS: 20, cols: 'ACDF', X: [1.344,.742,-.742,-1.344], DOOR: [16.05, 16.95]};   // 12-05 地板 2.8 = 前门门槛 = 廊桥地板；DOOR：左前门门洞（本地 z，机身 +X 侧）
  let passengerSeat = null, passengers = null;
  let cabinFX = null;
  let cabin = null, cabinLoading = false, onboard = false, forceOn = null, cabT = 0;
  const hullMats = []; body.traverse(o => {if (!o.isMesh) return; const m = o.material; if (/air_(white|stripe)/.test(m.name) && !hullMats.includes(m)) hullMats.push(m);});
  function loadCabin() {
    cabinLoading = true;
    ctx.GL.loadAsync('../assets/bld/airliner_cabin.glb?v=1012').then(gl => {cabin = gl.scene; cabin.traverse(o => {if (o.isMesh) {o.material.userData.toy = true; o.castShadow = false; o.receiveShadow = true; bounce(o.material,.72);}}); regional(THREE,cabin,CAB);cabin.visible = onboard; root.add(cabin); populatePassengers(); cabinFX = makeCabinFX(THREE, cabin, CAB);
      import('./toy.js?v=1012').then(({makeToy}) => {const TOY = makeToy(THREE);   // 两个乘务员：一个在前门厨房、一个在过道中间，都面朝客舱
        for (const [lk, z] of [[{top: 'shirt', topColor: '#2b3a55', bottom: 'skirt', bottomColor: '#2b3a55', shoeColor: '#2b2d31', hairStyle: 'bun', hairColor: '#1d1a18'}, 16.6], [{top: 'shirt', topColor: '#2b3a55', bottom: 'pants', bottomColor: '#2b3a55', shoeColor: '#2b2d31', hairStyle: 'short', hairColor: '#2a201b'}, -(CAB.ROW1 + (CAB.ROWS - .33) * CAB.PITCH)]]) {
          const fa = TOY.chibi(lk); fa.scale.setScalar(1); const atDoor = z > 16; fa.position.set(atDoor ? -.95 : -.28, CAB.FL, z); if (atDoor) fa.rotation.y = Math.PI / 2 + .3;   // 前面那个站在门对面迎客（不挡门），过道那个朝客舱
            // 空乘约 1.8 米，和头顶屏幕留开距离，避免旧比例的头部穿过屏幕。
          if (!atDoor) fa.rotation.y = Math.PI; fa.traverse(o => {if (o.isMesh) {o.castShadow = false; bounce(o.material,.74);}}); cabin.add(fa);}}).catch(() => {});
    }).catch(e => {console.warn('客舱', e); cabinLoading = false;});
  }
  // 乘客按穿着实例化；玩家座位留空，机舱加载后或重新分座时刷新。
  function populatePassengers() {if (!cabin) return; if (passengers) {cabin.remove(passengers); passengers.traverse(o => {if (o.isInstancedMesh) o.dispose();});}
    passengers = new THREE.Group(); passengers.name = '客舱乘客'; cabin.add(passengers); const items = [];
    for (let row = 1; row <= CAB.ROWS; row++) for (const col of [0, 1, 2, 3]) {if ((row*7+col*5) % 11 < 4 || (passengerSeat && row === passengerSeat.row && col === passengerSeat.col)) continue;
      items.push({x: CAB.X[col], y: CAB.FL, z: -(CAB.ROW1 + (row - 1) * CAB.PITCH), ry: 0, s: .96, v: (row*5 + col*3) % 16});}
    makeFolk(THREE).crowd(passengers, items, 'sit');
  }
  function setInside(on) {
    if (on === onboard) return; onboard = on;
    if (on && !cabin && !cabinLoading) loadCabin(); if (cabin) cabin.visible = on;
    for (const m of hullMats) {m.side = on ? THREE.FrontSide : THREE.DoubleSide; m.needsUpdate = true;}

  }
  const lv = new THREE.Vector3();
  const inFuse = p => {if (!p) return false; lv.set(p.x, p.y, p.z); root.worldToLocal(lv); return Math.abs(lv.x) < 2.1 && lv.z > -7 && lv.z < 18.8 && lv.y > CAB.FL - .8 && lv.y < 5.4;};
  function cabinTick(dt) {if ((cabT -= dt) > 0) return; cabT = .25; if (!root.visible) {setInside(false); return;} root.updateMatrixWorld(true); const near = ctx.camera && ctx.camera.position.distanceTo(root.position) < 45; if (near && !cabin && !cabinLoading) loadCabin(); setInside(forceOn != null ? forceOn : inFuse(ctx.camera && ctx.camera.position) || inFuse(ctx.__P)); if (cabin) cabin.visible = onboard || near;}
  function seat(row, col) {
    const i = typeof col === 'number' ? col : CAB.cols.indexOf(String(col).toUpperCase()); if (!(row >= 1 && row <= CAB.ROWS) || i < 0 || i >= CAB.X.length) return null;
    const by = CAB.ROW1 + (row - 1) * CAB.PITCH, x = CAB.X[i]; root.updateMatrixWorld(true);
    const p = new THREE.Vector3(x, CAB.FL + .43, -by).applyMatrix4(root.matrixWorld), e = new THREE.Vector3(x * .95, CAB.FL + 1.2, -(by + .05)).applyMatrix4(root.matrixWorld);   // 眼睛在座位正上方（靠窗只往过道收 5%，免得近裁剪面切墙）
    const side = i < 2 ? 1 : -1;   // A～C 在左（本地 +X），往左转头 yaw 变大
    return {x: p.x, y: p.y, z: p.z, eye: {x: e.x, y: e.y, z: e.z}, yaw: pos.yaw, pitch: pos.pitch, look: {yaw: pos.yaw + side * (i === 0 || i === 3 ? .5 : .15), pitch: -.1}, local: {x, y: CAB.FL + .43, z: -by}, window: i === 0 || i === 3, aisle: i === 1 || i === 2};
  }
  (ctx.onFrame = ctx.onFrame || []).push(dt => {cabinTick(Math.min(dt || 0, .1)); if (cabinFX) cabinFX.update(dt, onboard);});
  // 客舱能走：飞机停在地上时（不飞、不抬头），客舱地板登记成可走的面、四周机身和座位排挡人；左前门门洞留着，从廊桥直接走进来
  const toLoc = (x, z) => {const c = Math.cos(pos.yaw), s2 = Math.sin(pos.yaw), dx = x - pos.x, dz = z - pos.z; return [dx * c - dz * s2, dx * s2 + dz * c];};   // 世界 → 客机本地（只转 yaw）
  const grounded = () => root.visible && S.h < .01 && Math.abs(S.pitch) < .01;
  const inCabin = (lx, lz) => Math.abs(lx) < 1.75 && lz > -6.6 && lz < 18.5, inDoor = (lx, lz) => lx > 1.5 && lx < 2.4 && lz > CAB.DOOR[0] && lz < CAB.DOOR[1];
  (ctx.surfaces = ctx.surfaces || []).push((x, z) => {if (!grounded() || Math.abs(x - pos.x) > 30 || Math.abs(z - pos.z) > 30) return null; const [lx, lz] = toLoc(x, z); return inCabin(lx, lz) || inDoor(lx, lz) ? Y0 + CAB.FL : null;});
  const rowZ0 = -(CAB.ROW1 + (CAB.ROWS - 1) * CAB.PITCH) - .35, rowZ1 = -CAB.ROW1 + .3;
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {
    if (!grounded() || y == null || y < Y0 + CAB.FL - .6 || y > Y0 + CAB.FL + 2.5 || Math.abs(x - pos.x) > 30 || Math.abs(z - pos.z) > 30) return false;
    const [lx, lz] = toLoc(x, z), ax = Math.abs(lx); if (inDoor(lx, lz)) return false; if (ax > 2.4 || lz < -7.5 || lz > 19.5) return false;   // 机身外面（廊桥上）不管
    if (ax > 1.65 || lz < -6.5 || lz > 18.4) return true;                                        // 机身侧壁、后隔板、驾驶舱隔板
    if (lz > rowZ0 && lz < rowZ1 && ax > .415) return true;                                       // 座位排（只留过道）
    if (lz > 17.3 && ax > .78) return true; if (lz < -4.1 && ax > .55) return true;              // 前厨房柜、后厨房 / 洗手间
    return false;});
  const api = ctx.airliner = {play, update, pos, root, seg: () => seg, rate: 1, stands: STANDS.length, _end: 'park', seat, onboard: () => onboard, cabinMedia: () => cabinFX && cabinFX.info(), setPassengerSeat: (row, col) => {passengerSeat = row == null ? null : {row, col: typeof col === 'number' ? col : CAB.cols.indexOf(col)}; populatePassengers();}, setOnboard: v => {forceOn = v; cabT = 0;}, cabinLayout: CAB};
  parkAt(0); apply();
  (ctx.onFrame = ctx.onFrame || []).push(update);
  import('./apron.js?v=1012').then(m => m.makeApron(ctx)).catch(e => console.error('停机坪车', e));   // 生图建模 12-05：推飞机拖车、摆渡车、行李拖车、加油车（用户 Tripo 模型）
  return api;
}

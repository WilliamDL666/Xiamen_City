// ---------- 室内模式（生图建模 · 室内卡顿优化，2026-11-30）----------
// 人走进帝景苑大平层、双子塔各层、世茂商场里面时，降低户外开销：窗外照样看得见（楼、树、车、海都在），只是少画从室内根本看不清的东西
//   · 全城铺开的路缘石、路桩、树池（每个十几到几十个面，几万个实例）先藏起来；道路护栏节段 / 铁艺栏杆（street.js 标了 userData.indoorHide）也藏
//   · 街上的行人（street.js 的 pedMesh，带 aPhase 动画属性）藏起来；别处成群的 Q 版小人（商场、邮轮……）离玩家 200 米外的也不画
//   · 阴影不再每帧重画，改成每 1 秒刷新一次（室内的东西不动，看不出差别）
//   · 只在商场里（四面墙围着，看不到远处）：离玩家 600 米以外的场景组整块不画（地形、海这类铺满全图的不动；雾从 900 米才开始，门口往外看也看不出来）
//   · 在双子塔里：塔外壳玻璃（landmarks.js 的 tw_a_glass / tw_b_glass，双面、不透明、带灯光秀）临时改成只画正面——从里面看被剔掉，能透过落地窗看到外面；出塔恢复
//   · 在双子塔里（康莱德精修 2026-11-30，窗户能看到外面以后）：从 200 多米高往外看，远处小到只剩几个像素的东西（街具、小房子、车……按「包围盒尺寸 / 距离」< 0.012，约 0.7°）不画，每 3 秒按位置重算
//   · 帝景苑大平层的室内（penthouse.js，一组 400 多次绘制）只在玩家离它 250 米以内才画——别处根本看不见（包在楼里），以前在双子塔里、街上都在白画
// 走出去自动恢复。__v2.ctx.indoor.state() 可以看现在是不是室内模式
import {makeInteriorLight} from './interior_light.js?v=1012';
export function makeIndoor(ctx) {
  const {scene, renderer} = ctx;
  let on = null, hid = [], far = [], shT = 0, scanT = 0, farT = 0; const T3 = ctx.THREE, BOX = new WeakMap();
  const near = (x, z, cx, cz, r) => Math.hypot(x - cx, z - cz) < r;
  const lighting = makeInteriorLight(ctx);
  const where = P => {
    if (!P) return null;
    if(ctx.yachtBay?.inside(P))return 'yacht';
    if(ctx.workLounges?.active)return 'workplace';
    if(ctx.hotelFloors?.inside(P)||ctx.hotelClub?.inside(P)||ctx.hotelVenues?.inside(P))return 'kempinski';
    if(ctx.kempinski?.inside(P))return 'kempinski';
    if (ctx.hospital?.inside()) return 'hospital';
    const ph = ctx.penthouse; if (ph) {const [cx, cz] = ph.L2W(0, 0); if (near(P.x, P.z, cx, cz, 30) && P.y > ph.Yf - 1 && P.y < ph.Yf + ph.U0 + 4.5) return 'penthouse';}
    const T = ctx.towerA; if (T) {for (const f of T.FL) {if (f.k === 'mall' || f.k === 'sky' || Math.abs(P.y - f.y) > 2.2) continue; const [lx, lz] = T.W2L(P.x, P.z); if (Math.abs(lx - f.c[0]) < 28 && Math.abs(lz - f.c[1]) < 24) return 'tower';}}
    for (const id in ctx.homeFlats || {}) if (ctx.homeFlats[id].inside(P)) return 'home';   // 房地产一期的新房子（home_flat.js）：镜头拉近、晚上补光
    if (ctx.metro && ctx.metro.inside(P)) return 'metro';   // 地编：地铁站里（地面以下 2.5 米、站附近）——四面是墙，跟商场一样把远处整块藏掉
    const A = ctx.places?.airport; if (A && P.y >= A.terminal.center.y - 1 && P.y < A.terminal.center.y + A.terminal.box.H) {if (A.terminal.contains?.(P.x,P.z)) return 'airport'; if(!A.terminal.contains&&A.terminal.local){const [r,n]=A.terminal.local(P.x,P.z),b=A.terminal.box;if(r>b.r0+.5&&r<b.r1-.5&&n>b.n0+.5&&n<b.n1-.5)return 'airport';}}
    const M = ctx.MALL; if (M && M.surface) {const s = M.surface(P.x, P.z, P.y); if (s !== null && s !== undefined && Math.abs(P.y - s) < 1.5 && P.y < M.Y0 + 22) return 'mall';}
    for (const I of [ctx.mixcIn, ctx.smIn, ctx.sm2In, ctx.smBridgeIn]) if (I && I.surface) {const s = I.surface(P.x, P.z, P.y); if (s !== null && s !== undefined && Math.abs(P.y - s) < 1.5 && P.y < I.Y0 + 32) return 'mall';}   // 地编 12-12：万象城、SM 一期、二期也开室内模式（阴影 1 秒一刷、远处不画；生图建模同意）
    return null;
  };
  const pick = () => {const L = []; scene.traverse(o => {if (!o.isInstancedMesh || !o.visible || !o.geometry || !o.geometry.attributes.position) return; const g = o.geometry;
    if (o.userData.indoorHide) {L.push(o); return;}                                                 // 自己标了「室内藏」的（street.js 护栏节段 railMesh / 铁艺栏杆 ironMesh）
    if (g.attributes.aPhase) {L.push(o); return;}                                                   // 街上的行人
    const tri = (g.index ? g.index.count : g.attributes.position.count) / 3;
    if (tri > 1500 && tri < 2800) {if (!g.boundingBox) g.computeBoundingBox(); const h = g.boundingBox.max.y - g.boundingBox.min.y;   // 成群的 Q 版小人（toyfolk）：离玩家 200 米外的整群不画
      if (h > 1 && h < 1.9) {if (!o.boundingSphere) o.computeBoundingSphere(); const c = o.boundingSphere.center.clone().applyMatrix4(o.matrixWorld), P = ctx.__P; if (P && Math.hypot(c.x - P.x, c.z - P.z) > 200 + o.boundingSphere.radius) L.push(o);} return;}
    if (tri > 60 || o.count < 500) return;   // 只要成千上万个的小件
    if (!o.boundingSphere) o.computeBoundingSphere(); if (o.boundingSphere && o.boundingSphere.radius > 250) L.push(o);});   // 而且是全城铺开的（室内自己的小件不动）
    return L;};
  // 地编：出口外的近景留着（站厅里顺着通道、楼梯看出去看得到地面、楼）——离本站任一出入口 35 米以内、自己不到 600 米大的顶层对象不藏；全城一张的大网格照藏
  //       只在站厅层、走到通往那个出入口的门洞 16 米以内（看得见通道尽头的楼梯口外面）才留；站厅中间、站台层只留天空
  let actKey = '', ACT = [];
  const EXK = new WeakMap(), nearExit = o => {if (!ACT.length) return false; let k = EXK.get(o); if (k && k.key === actKey) return k.v; let b = BOX.get(o); if (!b) {b = new T3.Box3().setFromObject(o); BOX.set(o, b);}
    let v = false; if (!b.isEmpty() && b.max.x - b.min.x < 600 && b.max.z - b.min.z < 600) for (const E of ACT) {const dx = Math.max(b.min.x - E.x, 0, E.x - b.max.x), dz = Math.max(b.min.z - E.z, 0, E.z - b.max.z); if (dx * dx + dz * dz < 1225) {v = true; break;}}
    EXK.set(o, {key: actKey, v}); return v;};
  const LIT = new WeakMap(), seal = st => {
    {const P = ctx.__P; ACT = P && P.y > st.HC - 1.5 ? st.ENTS.filter(E => {const [dx, dz] = st.L2W(E.tu, E.tv); return Math.hypot(dx - P.x, dz - P.z) < 16;}) : [];   /* 离通道接进站厅（或换乘厅）的门洞 16 米以内 */ const key = st.id + ':' + ACT.map(E => E.id).join(',');
      if (key !== actKey) {actKey = key; for (const o of far) o.visible = true; far = [];}}   // 能看到外面的出入口换了：先全放出来，下面重新按新的藏
    for (const o of scene.children) {if (!o.visible || o === st.grp || o === st.top || o.isLight || o.isCamera || o.userData.metroKeep || nearExit(o)) continue;   // 封死的地铁站里：本站地下组和灯以外全藏；城市块边走边加载，每帧只扫新冒出来的
    let lit = LIT.get(o); if (lit === undefined) {lit = false; o.traverse(c => {if (c.isLight) lit = true;}); LIT.set(o, lit);} if (lit) continue; o.visible = false; far.push(o);} if (far.length > 6000) far = [...new Set(far)];};   /* 别的模块每帧自己改 visible 的，会重复记进来，攒多了去个重 */
  // 万象城只有朝 +z 的门厅能平视街景。室内保留整栋楼、玻璃门外的视线扇区与高层天际线。
  let inGallery=false;
  const enclosedGallery=P=>{
    const I=ctx.mixcIn;
    if(on!=='mall'||!I?.display||!P||P.y-I.Y0>26)return false;
    const [x,z]=I.toL(P.x,P.z);
    if(Math.abs(x)>90||z>39||z< -64)return false;
    const eye=ctx.camera?.position;
    return !!eye&&I.toL(eye.x,eye.z)[1]<44&&eye.y<I.Y0+29;
  };
  const hideFar = P => {for (const o of far) o.visible = true; far = []; inGallery=enclosedGallery(P);if (!P) return;
    // 地编：地铁站。站台层、站厅盒子里四面是墙、看不到外面（ctx.metro.enclosed）：除了本站的组和灯，场景里全部不画；通道、楼梯下半段抬头看得见出入口外面，半径缩到 200 米
    const st = on === 'metro' && ctx.metro ? ctx.metro.inside(P) : null, R = st ? 200 : 600;
    if (st && ctx.metro.enclosed(st, P)) {seal(st); return;}
    for (const o of scene.children) {if (!o.visible || o.userData.metroKeep) continue; if (st && o === st.grp) continue;   /* metroKeep：玩法设计的地铁列车、跨海过场（会动，包围盒缓存不准），不藏 */ let b = BOX.get(o); if (!b) {b = new T3.Box3().setFromObject(o); BOX.set(o, b);} if (b.isEmpty() || b.max.x - b.min.x > 1500 || b.max.z - b.min.z > 1500) continue;
      const dx = Math.max(b.min.x - P.x, 0, P.x - b.max.x), dz = Math.max(b.min.z - P.z, 0, P.z - b.max.z); let skip=Math.hypot(dx,dz)>R;
      if(inGallery&&!skip&&!o.isLight&&!o.isCamera){
        const I=ctx.mixcIn;
        if(o.userData.tree||o.userData.lamp)skip=true;
        else if(!o.isSkinnedMesh&&Math.hypot(dx,dz)>135&&b.max.y<I.Y0+95){
          // 包围盒完整落在门厅背面才剔除；大地形、穹顶和人车都留在原管理器。
          skip=Math.max(I.toL(b.min.x,b.min.z)[1],I.toL(b.max.x,b.max.z)[1],
            I.toL(b.min.x,b.max.z)[1],I.toL(b.max.x,b.min.z)[1])<30;
        }
      }
      if (skip) {o.visible = false; far.push(o);}}};
  const tiny = P => {for (const o of far) o.visible = true; far = []; if (!P) return;   // 双子塔里：远处小到几个像素的整组不画
    for (const o of scene.children) {if (!o.visible || o === phG) continue; let b = BOX.get(o); if (!b) {b = new T3.Box3().setFromObject(o); if (!b.isEmpty()) BOX.set(o, b);} if (b.isEmpty()) continue;
      const sx = b.max.x - b.min.x, sy = b.max.y - b.min.y, sz = b.max.z - b.min.z, s = Math.max(sx, sy, sz); if (s > 1500) continue;
      const d = Math.hypot((b.min.x + b.max.x) / 2 - P.x, (b.min.z + b.max.z) / 2 - P.z); if (d > 300 && s / d < .012) {o.visible = false; far.push(o);}}};
  // 帝景苑大平层室内那一组：建好以后找一次（中心在 penthouse.L2W(0,0)、高度在大平层那几层、尺寸不超过 120 米）
  let phG = null, phT = 0, mLv = null;
  const findPh = () => {const ph = ctx.penthouse; if (!ph || phG) return; const [cx, cz] = ph.L2W(0, 0);
    for (const o of scene.children) {let b = BOX.get(o); if (!b) {b = new T3.Box3().setFromObject(o); if (!b.isEmpty()) BOX.set(o, b);} if (b.isEmpty()) continue; const s = Math.max(b.max.x - b.min.x, b.max.z - b.min.z);
      if (s < 120 && Math.hypot((b.min.x + b.max.x) / 2 - cx, (b.min.z + b.max.z) / 2 - cz) < 40 && b.min.y > ph.Yf - 8 && b.max.y < ph.Yf + 30) {phG = o; return;}}};
  let shell = [];
  const seeOut = yes => {if (yes) {shell = []; const S = new Set(); scene.traverse(o => {if (o.isMesh && o.material && /^tw_[ab]_glass/.test(o.material.name || '') && !S.has(o.material)) {S.add(o.material); shell.push([o.material, o.material.side]);}}); for (const [m] of shell) {m.side = T3.FrontSide; m.needsUpdate = true;}}
    else {for (const [m, sd] of shell) {m.side = sd; m.needsUpdate = true;} shell = [];}};
  // 地铁站里（返修 2026-12-01，用户反馈「地铁站入口为什么会这样」）：地下空间原来跟着室外变夜（月光偏蓝、夜里的环境图深蓝），站厅、通道整片蓝紫发暗。
  //   进站换成固定的室内灯光：暖白、明亮均匀，环境图换成浅暖灰，不跟昼夜变；中途切白天黑夜也照样（onTod 里再套一次）；出站重新套用当前时段（ctx.setTod）
  let sunL = null, hemiL = null, envIn = null, litOn = false;
  const metroLight = () => {if (!sunL) scene.traverse(o => {if (o.isDirectionalLight && !sunL) sunL = o; if (o.isHemisphereLight && !hemiL) hemiL = o;});
    if (sunL) {sunL.intensity = .55; sunL.color.set('#fff3e2');} if (hemiL) {hemiL.intensity = 1.15; hemiL.color.set('#fff6ec'); hemiL.groundColor.set('#d9d2c6');}
    if (!envIn) {const pm = new T3.PMREMGenerator(renderer), s2 = new T3.Scene(); s2.background = new T3.Color('#cfcac2'); envIn = pm.fromScene(s2).texture; pm.dispose();}
    scene.environment = envIn; renderer.toneMappingExposure = .9; litOn = true; stGlow();};
  const metroUnlight = () => {if (!litOn) return; litOn = false; if (ctx.setTod && ctx.getTod) ctx.setTod(ctx.getTod());};
  // 夜里人还在站外（比如站在出入口往楼梯里看）：车站自己的材质（楼梯、墙、顶）自发光加强一点，看着像有自己的灯，不被月光染成蓝紫；进站后固定灯光接管，就不加
  let stMats = null, night = 0;
  const stGlow = () => {if (!stMats) {if (!ctx.metro || !ctx.metro.stations) return; stMats = new Map(); for (const st of ctx.metro.all) st.grp.traverse(o => {if (!o.isMesh) return; for (const m of [].concat(o.material)) if (m && m.isMeshStandardMaterial && !m.transparent && !stMats.has(m)) stMats.set(m, m.emissiveIntensity);});}
    const b = !litOn && night >= 1 ? .45 : 0; for (const [m, e0] of stMats) m.emissiveIntensity = e0 + b;};
  (ctx.onTod = ctx.onTod || []).push(t => {night = t.night || 0; if (litOn) metroLight(); stGlow();});
  // 58 层的玻璃也要能从里面看出去。露台保留室外灯光、桥面和海面。
  let roofGlass=false;
  const enter = k => {if (k === 'metro' && !/oldmetrolight/.test(location.search)) metroLight(); /* ?oldmetrolight 看原来跟着昼夜变的样子 */ on = k; hid = pick(); for (const o of hid) o.visible = false; if (k === 'tower') {seeOut(true); tiny(ctx.__P); farT = 3;} renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; shT = 0; if (k === 'mall' || k === 'metro') {hideFar(ctx.__P); farT = 3;}};
  const leave = () => {if (on === 'metro') metroUnlight(); for (const o of hid) o.visible = true; hid = []; hideFar(null); tiny(null); seeOut(false); on = null; renderer.shadowMap.autoUpdate = true;};
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    phT -= dt; if (phT < 0) {phT = .5; findPh(); const P = ctx.__P, ph = ctx.penthouse; if (phG && P && ph) {const [cx, cz] = ph.L2W(0, 0); phG.visible = Math.hypot(P.x - cx, P.z - cz) < 250;}}   // 大平层室内：250 米外不画
    scanT -= dt; if (scanT > 0 && !on) return; scanT = .25;                                         // 室外时每 0.25 秒看一次走没走进去
    const walk = ctx.getMode ? ctx.getMode() === 'walk' : true, k = walk ? where(ctx.__P) : null;
    const f=ctx.towerA?.FL.find(q=>q.k==='sky'),P=ctx.__P;
    let roof=false;
    if(!k&&walk&&f&&P&&Math.abs(P.y-f.y)<2.2){
      const [x,z]=ctx.towerA.W2L(P.x,P.z);
      roof=Math.abs(x-f.c[0])<26&&Math.abs(z-f.c[1])<26;
    }
    if(roofGlass&&!roof){seeOut(false);roofGlass=false;}
    if (k !== on) lighting.restore();
    if (k && !on) enter(k); else if (!k && on) leave(); else if (k && on && k !== on) {leave(); enter(k);}
    if(roof&&!roofGlass){seeOut(true);roofGlass=true;}
    lighting.update(on);   // 新房子夜里不调全局半球光（窗外会被照成白天，interior_light.js 里跳过 home），白天室内暖白照样管（地编 12-11）
    if (on) {shT += dt; if (shT > 1) {shT = 0; renderer.shadowMap.needsUpdate = true;}}
    if (on === 'metro') {const P = ctx.__P, st = ctx.metro.inside(P), lv = st ? st.id + (ctx.metro.enclosed(st, P) ? ':in' : ':open') : null; if (lv !== mLv) {mLv = lv; farT = 3; hideFar(P);} else if (st && lv.endsWith(':in')) seal(st);} else mLv = null;   // 地铁：站厅盒子 ↔ 通道 ↔ 站台换了地方，马上重算，不等 3 秒
    if(on==='mall' && inGallery!==enclosedGallery(ctx.__P)) farT=0;
    if (on === 'mall' || on === 'metro') {farT -= dt; if (farT < 0) {farT = 3; hideFar(ctx.__P);}}                     // 商场里走动，每 3 秒按新位置重算一次
    if (on === 'tower') {farT -= dt; if (farT < 0) {farT = 3; tiny(ctx.__P);}}
  });
  return {lighting, state: () => ({on, hidden: hid.length, far: far.length, ph: phG ? phG.visible : null})};
}

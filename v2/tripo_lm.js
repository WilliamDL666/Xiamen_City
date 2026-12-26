// Tripo 地标模型（生图建模 2026-12-03）：用户用 AI 生图 + Tripo 做的地标，经 tools/v2/tripo_import.py 整理后放在 assets/tripo/out/
// - 清单 assets/tripo/out/index.json 里有、配置表 data/tripo_landmarks.json 里有坐标的，才摆出来；没有就什么都不做
// - 摆放和 xmmarks.js 的 put 一样：position = (x, y, z)，rotation.y = face（模型正面 +Z）
// - replace：同一位置的旧简化模型整个藏掉（按位置找场景里的顶层对象，不改 xmmarks.js / landmarks.js）；y 跟旧模型一样高
// - cityHide：原地是城市数据楼块的，用 city.hideAt 藏掉那栋楼块（12-03 加）
// - 近处高模（≤ 3～4 万面、1～2 次绘制），350 米外换远景版 _lo（≤ 3000 面、贴图 512）——40 个全摆上，远景合计也就 12 万面、40 次绘制
// - 网址加 ?notripo 不加载（看旧的简化模型）
export async function makeTripoLm(ctx) {
  if (/notripo/.test(location.search)) return;
  const {THREE, scene, ground, GL} = ctx;
  const nc = '?t=' + Date.now();          // 清单和配置很小，不走缓存：导入完刷新页面就能看到，不用升版本号
  let idx = null, cfg = null;
  try {const r = await fetch('../assets/tripo/out/index.json' + nc); if (r.ok) idx = await r.json();} catch (e) {}
  if (!Array.isArray(idx) || !idx.length) return;
  try {cfg = (await (await fetch('data/tripo_landmarks.json' + nc)).json()).items || {};} catch (e) {console.warn('Tripo 地标：配置表读不到', e); return;}
  const list = ctx.tripoLm = [], hidden = [];
  const prep = (root, e) => root.traverse(o => {
    if (!o.isMesh) return; o.castShadow = o.receiveShadow = true;
    for (const m of [].concat(o.material)) {
      if (!m || !m.isMeshStandardMaterial || m.userData.__tp) continue; m.userData.__tp = 1;
      m.metalness = Math.min(m.metalness, .05); m.roughness = Math.max(m.roughness, .8);   // 哑光（导入脚本已经改过，这里再兜一道）
      if (!e.toyfy) m.userData.toy = true;                                                   // 照贴图原色，不套 toyfy 的提饱和
      if (e.double) m.side = THREE.DoubleSide;                                                // 12-05：人能走进去的（新邮轮航站楼，里面是 cruise.js 的候船厅）从里面也看得见墙
      for (const t of [m.map, m.normalMap]) if (t) t.anisotropy = 8;   // 总策划 12-08：斜着看贴图不糊（three 会自动夹到显卡上限）
      if (m.map) {m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = 0; const k = e.glow ?? .25; ctx.onTod.push(t => {m.emissiveIntensity = k * t.night;});}   // 夜里贴图里的窗透一点光（和 xmmarks.js 的 glowNight 一样）
    }
  });
  // 旧简化模型：场景顶层、位置在 (x, z) 半径 r 内、带网格的对象
  const findOld = (R, mine) => scene.children.filter(o => o !== mine && !o.isLight && !o.isCamera && !o.userData.tripo && Math.hypot(o.position.x - R.x, o.position.z - R.z) <= (R.r ?? 3) && (() => {let n = false; o.traverse(q => {if (q.isMesh) n = true;}); return n;})());
  const coll = (o, b, polys) => {   // 新地标（没有旧模型可藏）：按包围盒加碰撞；配置里有 coll（模型局部多边形）就按它加（地编 12-23 湖里万达：按楼身轮廓，人能走到门口）
    const c = Math.cos(o.rotation.y), s = Math.sin(o.rotation.y), P = (a, d) => [o.position.x + a * c + d * s, o.position.z - a * s + d * c];
    for (const q of polys || [[[b.min.x, b.min.z], [b.max.x, b.min.z], [b.max.x, b.max.z], [b.min.x, b.max.z]]]) {
      const p = q.map(([a, d]) => P(a, d));
      const C = {p, bb: [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))]};
      if (ctx.addColl) ctx.addColl(C); else ctx.colliders.push(C);
    }
  };
  // 旧楼换新后释放（地编 2026-12-17）：这 8 座旧楼只用来定高度和兜底；新楼摆好、高度取完以后，把旧楼自己的网格和贴图放掉，碰撞、挡土台、落脚点都是另外的数据，不受影响。
  // 进游戏后每 2 秒放一座；放之前把场景走一遍，还有别的东西用着同一份网格或贴图就整座留着。新楼没载成的根本不会进 spare。?keepold 退回（旧楼一直留着）
  const FREE = new Set(/[?&]keepold\b/.test(location.search) ? [] : ['xiehe', 'huangry', 'haitian', 'catholic', 'tianwang', 'daxiong', 'dabei', 'cangjing']), spare = [], TK = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'];
  const st = ctx.tripoFreed = {放掉: [], 留着: []};
  const uses = (root, skip, fn) => {if (root === skip) return; if (root.geometry) fn(root.geometry, [].concat(root.material || [])); for (const c of root.children) uses(c, skip, fn);};
  function freeOld({id, o}) {
    const G = new Set(), M = new Set(), S = new Set(); uses(o, null, (g, L) => {G.add(g); for (const m of L) for (const k of TK) if (m[k]) {M.add(m); S.add(m[k].source);}});
    let used = false; uses(scene, o, (g, L) => {if (G.has(g) || L.some(m => M.has(m) || TK.some(k => m[k] && S.has(m[k].source)))) used = true;});
    if (used || o.visible || o.userData.mark !== id) {st.留着.push(id); return;}
    for (const g of G) g.dispose();
    for (const m of M) {for (const k of TK) if (m[k]) {const t = m[k], d = t.source.data; m[k] = null; t.dispose(); t.source.data = null; if (d && d.close) d.close();} m.dispose();}
    scene.remove(o); o.clear(); delete o.userData.__farG; hidden.splice(hidden.indexOf(o), 1); if (ctx.dropMark) ctx.dropMark(id); st.放掉.push(id);
  }
  const STONE = new THREE.MeshStandardMaterial({color: '#a39c8f', roughness: .9}); STONE.userData.toy = true;
  let tris = 0;
  const WALKIN = ['mixc', 'sm', 'sm2', 'smBridge'], ins = {};   // 能走进去的外壳；ins：按 inside 记下摆好的外壳（天桥要等两期都摆好）
  const queue=idx.slice(),seen=new Set();
  async function addOne(it){
    // 邮轮中心由同一套实景门窗、室内与登船廊桥组成，禁用进出时替换的旧模型。
    if(ctx.W.lmk?.nanputuo&&!/[?&]oldnan\b/.test(location.search)&&['tianwang','daxiong','dabei','cangjing'].includes(it.id))return;
    if (it.id === 'cterm' || it.id === 'cruise_new') return;
    if (it.id === 'zhonghua' && /[?&]oldmalls4\b/.test(location.search)) return;   // 地编 12-23：中华城新外壳；?oldmalls4 时用 xmmarks 的旧模型
    const e = cfg[it.id];
    if (it.id === 'bagua' && ctx.W.lmk?.bagua) return;   // 新柱廊有可走的四面石阶，旧整栋碰撞会封住入口
    if (it.prop || (e && e['类'] === '道具')) return;   // 12-04 道具（prop_*）：不摆固定位置，地编按需加载 assets/tripo/out/prop_*.glb
    if (['jiannan', 'songen', 'qunxian'].includes(it.id) && !/oldxmu/.test(location.search)) return;   // 12-11 厦大精修：建南大会堂（第 ① 批）、颂恩楼和群贤楼群（第 ② 批）换成 xmu.js 的 Blender 精模
    if (!e || e.x == null || e.z == null) {console.info('Tripo 地标：', it.id, '配置表里没有坐标，先不摆'); return;}
    try {
      const v = '?v=' + (it.v || 1);
      const fn = it.id === 'paji' && /[?&]oldmalls4\b/.test(location.search) ? 'paji_old' : it.id;   // 地编 12-24：磐基新外壳；?oldmalls4 用旧模型
      const [hi, lo] = await Promise.all([GL.loadAsync(`../assets/tripo/out/${fn}.glb${v}`), it.lo ? GL.loadAsync(`../assets/tripo/out/${fn}_lo.glb${v}`).catch(() => null) : null]);
      const lod = new THREE.LOD(); lod.userData.tripo = it.id; lod.name = 'tripo:' + it.id;
      prep(hi.scene, e); lod.addLevel(hi.scene, 0);
      if (lo) {prep(lo.scene, e); lo.scene.traverse(o => {if (o.isMesh) o.castShadow = false;}); lod.addLevel(lo.scene, e.lod ?? 350);}
      const old = e.replace ? [].concat(e.replace).flatMap(R => findOld(R, lod)) : [];   // replace 可以是一个或几个位置（颂恩楼连两侧翼楼一起换）
      // cityHide：原地是城市数据楼块的（林语堂故居、音乐厅、万寿塔……），把楼心落在圆里的楼块藏掉：数字 = 以 (x, z) 为圆心的半径，或 [{x, z, r}]
      if (e.cityHide && ctx.city && ctx.city.hideAt) for (const h of (typeof e.cityHide === 'number' ? [{x: e.x, z: e.z, r: e.cityHide}] : e.cityHide)) ctx.city.hideAt(h.x, h.z, h.r);
      // y：配置里给了就用；有旧模型跟旧模型一样高；ground:'min' = 按占地四角 + 中心最低的地面放（坡地上不悬空，上坡那侧埋进坡里）；否则取中心地面
      const bb = new THREE.Box3().setFromObject(hi.scene), hx = (bb.max.x - bb.min.x) / 2, hz = (bb.max.z - bb.min.z) / 2, cf = Math.cos(e.face || 0), sf = Math.sin(e.face || 0);
      const gMin = () => Math.min(...[[0, 0], [hx, hz], [-hx, hz], [hx, -hz], [-hx, -hz]].map(([a, b]) => ground(e.x + a * cf + b * sf, e.z - a * sf + b * cf)));
      const y = e.y ?? (e.ground === 'min' ? gMin() : old.length ? old[0].position.y : ground(e.x, e.z));
      lod.position.set(e.x, y + (e.dy || 0), e.z); lod.rotation.y = e.face || 0;
      scene.add(lod); lod.updateMatrixWorld(true);
      // base：坡地上补一块花岗岩台基（从占地最低的地面垫到模型底下，悬空那一侧变成挡土台，和 xmmarks.js 的 put 一样）
      if (e.base) {const g0 = gMin(), hh = y + (e.dy || 0) - g0 + .6; if (hh > .8) {
        const bm = new THREE.Mesh(new THREE.BoxGeometry((bb.max.x - bb.min.x) * .96, hh, (bb.max.z - bb.min.z) * .96), STONE);
        bm.position.set(e.x, g0 - .6 + hh / 2 - .05, e.z); bm.rotation.y = e.face || 0; bm.castShadow = bm.receiveShadow = true; bm.userData.tripo = it.id; scene.add(bm);}}
      for (const o of old) {o.visible = false; hidden.push(o);}
      if (FREE.has(it.id)) {let ok = false; hi.scene.traverse(o => {if (o.isMesh && o.geometry.attributes.position && o.material.map && o.material.map.image) ok = true;}); for (const o of old) if (ok && o.userData.mark === it.id) spare.push({id: it.id, o});}
      if (!old.length && !WALKIN.includes(e.inside)) coll(lod, bb, e.coll);   // 万象城、SM 两期和天桥能走进去：不加包围盒碰撞，外墙由各自室内模块的 blocker 挡
      hi.scene.traverse(o => {if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;});
      list.push({id: it.id, name: e.名称, lod, old});
      if (e.inside === 'mixc') import('./mixc_in.js?v=1012').then(m => {ctx.mixcIn = m.makeMixcIn(ctx, {x: e.x, z: e.z, face: e.face || 0, y: lod.position.y});}).catch(err => console.error('万象城室内', err));   // 12-08 万象城室内（中庭、扶梯、三层、能进的店）
      // 12-10 SM 城市广场：一期 sm_in.js、二期 sm2_in.js（二期店铺在 sm2_more.js，由 sm2_in 自己引用），用外壳 lod 的位置摆；门厅亮面、地形挖洞、外壳底面都在室内模块里处理
      if (e.inside === 'sm') import('./sm_in.js?v=1012').then(m => {ctx.smIn = m.makeSmIn(ctx, {x: e.x, z: e.z, face: e.face || 0, y: lod.position.y});}).catch(err => console.error('SM 一期室内', err));
      if (e.inside === 'sm2') import('./sm2_in.js?v=1012').then(m => {ctx.sm2In = m.makeSm2In(ctx, {x: e.x, z: e.z, face: e.face || 0, y: lod.position.y});}).catch(err => console.error('SM 二期室内', err));
      if (it.id === 'paji') import('./mall_core.js?v=1012').then(m => m.mountMall(ctx, it.id, {x: e.x, z: e.z, face: e.face || 0, y: lod.position.y})).catch(err => console.error('磐基室内', err));   // 12-23 新增四座商场室内（mall_core.js，?oldmalls4 不搭）
      if (it.id === 'zhonghua') import('./mall_zhonghua_mount.js?v=1012').then(m => m.mountZhonghua(ctx, lod)).then(r => {ctx.zhonghua = r;}).catch(err => console.error('中华城室内', err));   // 地编 12-24：室内、自动门、门口和内院的摆件
      if (e.inside) ins[e.inside] = {e, lod};
      if (/^(mixc|sm|sm2)$/.test(e.inside)) import('./geo_sleep.js?v=1012').then(m => m.makeGeoSleep(ctx, {name: e.名称 + '室内', get: () => ({mixc: ctx.mixcIn, sm: ctx.smIn, sm2: ctx.sm2In}[e.inside] || {}).inner, x: e.x, z: e.z})).catch(err => console.error('室内睡眠', err));   // 地编 12-11：离开 700 米、看不见时压缩释放，走近分帧还原
      // inside（12-05 新邮轮航站楼）：人走进老航站楼占地（cruise.js 的候船厅）时换回老外壳（玻璃幕墙、吊顶），出来再换成 Tripo 新楼
      if (e.inside === 'cruiseTerm') {let it2 = 0, was = null; (ctx.onFrame = ctx.onFrame || []).push(dt => {it2 -= dt || 0; if (it2 > 0) return; it2 = .3; const CT = ctx.cruiseTerm, c = ctx.camera && ctx.camera.position; if (!CT || !c) return;
        const [s0, t0] = CT.toL(c.x, c.z), r = s0 > CT.s0 && s0 < CT.s1 ? CT.tR(s0) : null, inn = !!r && t0 > r[0] - 2 && t0 < r[1] + 2 && c.y < CT.g + 24;
        if (inn === was) return; was = inn; lod.visible = !inn; for (const o of old) {o.userData.tripoShow = inn; o.visible = inn;}});}
      if (e.replace && !old.length) console.warn('Tripo 地标：', it.id, '附近没找到要藏的旧模型（replace 的坐标或半径不对？）');
    } catch (err) {console.warn('Tripo 地标稍后重试', it.id, err);setTimeout(()=>seen.delete(it),16000);}
  }
  let bridged=false;
  function connect(){
    if(bridged||!ins.smBridge||!ins.sm||!ins.sm2)return; bridged=true;
  if (ins.smBridge && ins.sm && ins.sm2) import('./sm_bridge_in.js?v=1012').then(m => {const p1 = ins.sm.e, L = m.smLayout({x: p1.x, z: p1.z, face: p1.face || 0});
    ctx.smBridgeIn = m.makeSmBridgeIn(ctx, {a: {x: L.a[0], z: L.a[1], y: ins.sm.lod.position.y + m.LV2}, b: {x: L.b[0], z: L.b[1], y: ins.sm2.lod.position.y + m.LV2}, yb: ins.smBridge.lod.position.y});}).catch(err => console.error('SM 天桥室内', err));
  }
  // Keep pre-existing shells in the distance. Proximity, including a map jump, warms the replacement.
  let next=0,busy=0;
  function stream(){
    if(performance.now()<next||document.hidden||busy>=2||document.getElementById('load'))return;
    next=performance.now()+200;
    const p=ctx.getMode?.()==='walk'?ctx.__P:ctx.camera.position;
    if(!p)return;
    const dist=it=>{const e=cfg[it.id];if(!e||!Number.isFinite(e.x)||!Number.isFinite(e.z)||it.prop)return Infinity;
      return /^sm/.test(e.inside||'')?Math.hypot(p.x-3151,p.z+6618):Math.hypot(p.x-e.x,p.z-e.z)};
    const reach=(window.xmBudget?.safe?800:1250)+Math.min(2800,Math.max(0,ctx.camera.position.y-75)*1.5);
    const want=queue.filter(it=>!seen.has(it)&&dist(it)<reach).sort((a,b)=>dist(a)-dist(b));
    for(const it of want){
      if(busy>=2)break;
      seen.add(it);busy++;
      addOne(it).then(connect).catch(e=>console.warn('地标',e)).finally(()=>busy--);
    }
  }
  (ctx.onFrame ||= []).push(stream);
  // 旧模型可能被别的模块（远景切换、室内裁剪）重新打开，过一阵再按一次
  let T = 0; (ctx.onFrame = ctx.onFrame || []).push(dt => {T -= dt || 0; if (T > 0) return; T = 2; for (const o of hidden) if (o.visible && !o.userData.tripoShow) o.visible = false; if (spare.length) freeOld(spare.shift());});
  console.log(`Tripo 地标：摆了 ${list.length} 个（${list.map(o => o.name || o.id).join('、')}），藏掉旧模型 ${hidden.length} 个，高模合计 ${Math.round(tris / 1000)}k 面`);
}

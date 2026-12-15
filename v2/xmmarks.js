import {gardenWalk} from './garden_walk.js?v=942';
import {stop as buildCableStop} from './zhonggu_stop.js?v=942';
import {makeBaskets,stationDetail,support,towers,hillside} from './zhonggu_detail.js?v=942';
import {makePassenger} from './ferry_walk.js?v=942';
// 照实景复刻的几处地标（Blender 模型在 assets/xmmarks/）：南普陀寺、胡里山炮台、华侨博物院、厦门轮渡码头。
// 摆放数据（中心、朝向）由数据管线按 OSM 算好放在 W.lmk 里；原来这些位置上的数据楼块已经去掉。
// 模型的正面朝自己的 +Z；放到世界里 rotation.y = 朝向角（正面朝 (sin, cos)）。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeToy} from './toy.js?v=942';
import {makePenthouse} from './penthouse.js?v=942';
import {addWarmWindows} from './interior_light.js?v=942';

export async function makeXmMarks(ctx) {
  const {THREE, scene, W, ground, GL} = ctx;
  const L = W.lmk || {};
  const cache = {};
  // 南普陀的殿堂：贴图里是深红木构、橙黄琉璃瓦，套「老房子窗户」的玩具风处理会把暖色深色块提成浅灰，整座殿发白 → 这几座不套
  const TEMPLE = new Set(['tianwang', 'zhonglou', 'daxiong', 'dabei', 'cangjing']);
  // 生图建模：Blender 重建的玩具风地标（assets/bld/<key>.glb + <key>.json 摆放参数，tools/v2/bld/ 生成）。
  // 材质自带 userData：toy（已是玩具风，toyfy 跳过）、glass（玻璃，夜里透一点暖光）、lit（大堂等暖光面，夜里亮）
  const bldMats = new WeakSet();
  const prepBld = root => root.traverse(o => {
    if (!o.isMesh) return; o.castShadow = o.receiveShadow = true;
    for (const m of [].concat(o.material)) {
      if (bldMats.has(m)) continue; bldMats.add(m); m.userData.toy = true;
      if (m.userData.glass) {m.envMapIntensity = .9; m.emissive = new THREE.Color('#ffd9a0'); m.emissiveIntensity = 0; ctx.onTod.push(t => {m.emissiveIntensity = .14 * t.night;});}
      else if (m.userData.lit) {m.emissive = m.color.clone(); m.emissiveIntensity = 0; ctx.onTod.push(t => {m.emissiveIntensity = .9 * t.night;});}
    }
  });
  // ---- 地编 降绘制（2026-11-30）：远处换「远景版」——第一次离镜头 700 米以上时，把这栋模型当时的样子并成几块（素色件按材质颜色烘成顶点色并一块、
  //      玻璃并一块（夜里照样透暖光）、带贴图的按材质各并一块），挂在它自己下面；远了显示远景版、近了显示原来的件。一栋 15 次绘制左右 → 2~3 次
  //      只开关这栋模型自己的子物体（不碰顶层对象的 visible / 图层，和 indoor.js、perf.js 的远处裁剪不打架）
  const FAR_D = 700, FARL = []; let farT = 0;
  const farPlain = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .7, metalness: 0}); farPlain.userData.toy = true;
  const farOf = o => {   // o：摆好的模型（顶层），返回远景版 Group
    o.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(o.matrixWorld).invert(), G = new Map(), mm = new THREE.Matrix4();
    o.traverse(q => {if (!q.isMesh || q.isSkinnedMesh || Array.isArray(q.material) || !q.visible || q.userData.farProxy) return; const m = q.material, plain = !m.map && !m.transparent && !m.userData.glass, key = plain ? 'plain' : m.userData.roomWindows ? m.uuid : m.userData.glass && !m.map ? 'glass' : m.uuid;
      let g = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      g.applyMatrix4(mm.multiplyMatrices(inv, q.matrixWorld)); const col = plain || key === 'glass' ? m.color : new THREE.Color(1, 1, 1), n = g.attributes.position.count, ca = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {ca[i * 3] = col.r; ca[i * 3 + 1] = col.g; ca[i * 3 + 2] = col.b;} g.setAttribute('color', new THREE.BufferAttribute(ca, 3));
      if (!G.has(key)) G.set(key, {m, gs: []}); G.get(key).gs.push(g);});
    const far = new THREE.Group(); far.userData.farProxy = true;
    for (const [key, {m, gs}] of G) {let mat = m;
      if (key === 'plain') mat = farPlain;
      else if (key === 'glass') {mat = m.clone(); mat.vertexColors = true; mat.color = new THREE.Color(1, 1, 1); ctx.onTod.push(t => {mat.emissiveIntensity = m.emissiveIntensity;});}   // 跟着原来那块玻璃的夜间亮度走
      let mg; try {mg = mergeGeometries(gs);} catch (e) {mg = null;} if (!mg) continue;
      const me = new THREE.Mesh(mg, mat); me.castShadow = false; me.receiveShadow = true; me.userData.farProxy = true; far.add(me);}
    return far;};
  const farReg = o => {if (o) FARL.push(o);};
  (ctx.onFrame = ctx.onFrame || []).push(dt => {farT -= dt || 0; if (farT > 0) return; farT = .5; const P = ctx.camera && ctx.camera.position; if (!P) return; let built = 0;
    for (const o of FARL) {if (!o.parent) continue; const far = o.position.distanceTo(P) > FAR_D; if (o.userData.__far === far) continue;
      if (far && !o.userData.__farG) {if (built++ >= 2) continue; for (const c of o.children) {c.userData.__det = true; c.userData.__vis0 = c.visible;} const g = farOf(o); o.add(g); o.userData.__farG = g;}   // 一次最多现做两栋；__vis0 记下原来藏没藏（生图建模 12-03：帝景苑最高那栋的 dj_ph_* 是故意藏掉的，回到近处不能再打开，不然大平层窗外被模型玻璃挡住）
      o.userData.__far = far; for (const c of o.children) {if (c === o.userData.__farG) c.visible = far; else if (c.userData.__det) c.visible = !far && c.userData.__vis0 !== false;}}});
  const loadBld = n => cache['bld:' + n] || (cache['bld:' + n] = GL.loadAsync(`../assets/bld/${n}.glb?v=942`).then(g => {prepBld(g.scene); return g.scene;}));
  const bldJson = n => fetch(`../assets/bld/${n}.json?v=942`).then(r => r.json());
  // 按 assets/bld/<n>.json 的 c / face 摆，y 给定（缺省用 json 的 g）；返回 {m, y, P}，P(lx, lz) = 模型局部 → 世界 xz
  const bldPlace = async (n, y) => {
    const j = await bldJson(n), m = (await loadBld(n)).clone(), yy = y ?? j.g, c = Math.cos(j.face), s = Math.sin(j.face);
    m.position.set(j.c[0], yy, j.c[1]); m.rotation.y = j.face; scene.add(m); farReg(m);
    return {m, y: yy, j, P: (lx, lz) => [j.c[0] + lx * c + lz * s, j.c[1] - lx * s + lz * c]};
  };
  const load = n => n.startsWith('bld:') ? loadBld(n.slice(4)) : cache[n] || (cache[n] = GL.loadAsync(`../assets/xmmarks/${n}.glb?v=942`).then(g => {g.scene.traverse(o => {if (o.isMesh) {o.castShadow = o.receiveShadow = true; o.material.roughness = .7; if (!TEMPLE.has(n)) o.material.userData.toyWin = true;}}); return g.scene;}));
  // 加载提速（生图建模）：下面是一个个 await 往下摆的，40 个模型排队读要 6 秒左右；这里先把要用的一起发出去（load 按名字缓存，后面原样取用，结果不变）
  for (const n of ['tianwang', 'zhonglou', 'daxiong', 'dabei', 'cangjing', 'hulishan', 'qiaobo', 'lundu', 'bld:huizhan', 'bld:gangqin', 'pavilion', 'zsgate', 'zcagate', 'xmgate', 'zwgate', 'goddess', 'bagua', 'xiehe', 'huangry', 'haitian', 'catholic', 'jpcons',
    'kempinski', 'westin', 'zhonghua', 'cruise', 'ferry', 'bld:lujiang', 'customs', 'bld:fortune', 'bld:ccb', 'bld:dijing', 'bld:coast', 'bld:laiya', 'bld:dyterm', 'bld:lvfa', 'theatre', 'shuyuan', 'riguang', 'koxinga']) load(n).catch(() => {});
  const stone = new THREE.MeshStandardMaterial({color: '#9a9387', roughness: .9});
  const terr = [];
  // 摆一个模型：x, z, 朝向 face，y 取占地四角最高的地面（下面补花岗岩挡土台，坡地上不悬空）
  async function put(n, x, z, face, hw, hd, yOff = 0, base = true, low = false) {
    const src = await load(n), m = src.clone();
    const c = Math.cos(face), s = Math.sin(face);
    const P = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const gs = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd], [0, 0]].map(([a, b]) => ground(...P(a, b)));
    const y = (low ? Math.min(...gs) : Math.max(...gs)) + yOff, yMin = Math.min(...gs);   // low：贴着最低的那角放（沿街一面不悬空，后面埋进坡里）
    m.position.set(x, y, z); m.rotation.y = face; scene.add(m); farReg(m);
    if (base && y - yMin > .8) terr.push(new THREE.BoxGeometry(hw * 2 + 2, y - yMin + 1.5, hd * 2 + 2).translate(0, -(y - yMin + 1.5) / 2 - 1.3, 0).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, face, 0)), new THREE.Vector3(1, 1, 1))));
    const coll = (x0, x1, z0, z1, y0, y1) => {const p = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([a, b]) => P(a, b)); const o = {p, bb: [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))]}; if (y0 !== undefined) {o.y0 = y + y0; o.y1 = y + y1;} ctx.colliders.push(o);};
    return {m, y, P, coll};
  }
  const spotSet = (name, sub, x, z, tx, tz) => {const sp = {name, sub, x, z, yaw: Math.atan2(tx - x, tz - z)}; const k = ctx.spots.findIndex(s => s.name === name); if (k >= 0) ctx.spots[k] = sp; else ctx.spots.push(sp);};

  // ---------------- 南普陀寺：放生池 → 天王殿（两侧钟楼、鼓楼）→ 大雄宝殿 → 大悲殿 → 藏经阁，沿中轴一进进上山 ----------------
  if (L.nanputuo) {
    const [ox, oz] = L.nanputuo.o, [ax, az] = L.nanputuo.ax, lx = -az, lz = ax;
    const face = Math.atan2(-ax, -az);                                   // 殿门都朝放生池（中轴的反方向）
    const at = (d, l = 0) => [ox + ax * d + lx * l, oz + az * d + lz * l];
    const halls = [['tianwang', 37, 0, 13, 8], ['zhonglou', 52, -20, 6, 6], ['zhonglou', 52, 20, 6, 6], ['daxiong', 80, 0, 15, 10], ['dabei', 129, 0, 13, 13], ['cangjing', 164, 0, 16, 7]];   // 各殿离放生池的距离按 OSM 占地
    const HY = {};
    for (const [n, d, l, hw, hd] of halls) {
      const [x, z] = at(d, l), r = await put(n, x, z, face, hw, hd, 1.4);
      if (!l) HY[d] = {y: r.y, hd};
      if (n === 'dabei') r.coll(-8.5, 8.5, -8.5, 8.5); else if (n === 'zhonglou') r.coll(-5.5, 5.5, -5.5, 5.5);
      else r.coll(-hw + 3, hw - 3, -hd + 4, hd - 4);
    }
    // ---- 精修：两侧廊庑（白墙红裙、灰绿瓦）、中轴上一段段花岗岩台阶、殿前铜香炉（照片：殿与殿之间是院落，两侧回廊，台阶一级级往山上走）----
    {
      const G = {wall: [], red: [], roof: [], step: [], bronze: []}, ry = face;
      const blk = (k, d, l, y, ld, ll, h, dy = 0) => {const [x, z] = at(d, l); G[k].push(new THREE.BoxGeometry(ll, h, ld).translate(0, h / 2 + dy, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(ry)).translate(x, y, z));};
      const ds = Object.keys(HY).map(Number).sort((a, b) => a - b);
      for (let i = 0; i < ds.length; i++) {                                                   // 廊庑：沿中轴两侧连成一长条，每过一座殿往上一级
        const A = HY[ds[i]], c0 = ds[i] - A.hd - 3, c1 = i < ds.length - 1 ? ds[i + 1] - HY[ds[i + 1]].hd - 3 : ds[i] + A.hd + 3;
        const dm = (c0 + c1) / 2, ym = A.y - 1.4;
        for (const l of [-24, 24]) {
          blk('red', dm, l, ym, c1 - c0, 5, 1.2); blk('wall', dm, l, ym + 1.2, c1 - c0, 5, 3.4);
          for (const s_ of [-1, 1]) {const [x, z] = at(dm, l + s_ * 1.4); G.roof.push(new THREE.BoxGeometry(3.4, .3, c1 - c0 + .6).applyMatrix4(new THREE.Matrix4().makeRotationZ(-s_ * .45)).applyMatrix4(new THREE.Matrix4().makeRotationY(ry)).translate(x, ym + 5.4, z));}
        }
        if (i === ds.length - 1) break;
        const B = HY[ds[i + 1]], d0 = ds[i] + A.hd + 2, d1 = ds[i + 1] - B.hd - 2;
        if (d1 - d0 < 4) continue;
        const n = Math.max(4, Math.round(Math.abs(B.y - A.y) / .18)), st = (d1 - d0) / n;      // 中轴台阶
        for (let k = 0; k < n; k++) blk('step', d0 + st * (k + .5), 0, A.y + (B.y - A.y) * k / n - 1.5, st + .05, 10, 1.5 + (B.y - A.y) / n, 0);
      }
      for (const d of ds.slice(0, 2)) {                                                    // 殿前铜香炉
        const dd = d - HY[d].hd - 7, [x, z] = at(dd, 0), y = HY[d].y - 1.4;
        G.bronze.push(new THREE.CylinderGeometry(1.0, .8, 1.6, 12).translate(x, y + 1.6, z), new THREE.CylinderGeometry(.3, .5, .8, 8).translate(x, y + .4, z),
          new THREE.ConeGeometry(1.4, .9, 6).translate(x, y + 3.6, z), new THREE.CylinderGeometry(.08, .08, 1.0, 6).translate(x, y + 2.9, z));
      }
      const MC = {wall: '#ece3cf', red: '#8e3a26', roof: '#5f7466', step: '#b9b3a6', bronze: '#4a3b26'};
      for (const k in G) if (G[k].length) {const me = new THREE.Mesh(mergeGeometries(G[k].map(g => {g = g.index ? g.toNonIndexed() : g; for (const a_ of Object.keys(g.attributes)) if (a_ !== 'position' && a_ !== 'normal') g.deleteAttribute(a_); return g;})), new THREE.MeshStandardMaterial({color: MC[k], roughness: k === 'bronze' ? .4 : .8, metalness: k === 'bronze' ? .6 : 0})); me.castShadow = me.receiveShadow = true; scene.add(me);}
    }
    const [sx, sz] = at(-22, 0);
    spotSet('南普陀寺', '放生池 · 天王殿', sx, sz, ...at(37, 0));
  }

  // ---------------- 胡里山炮台：花岗岩围墙、城门楼、朝海的克虏伯大炮 ----------------
  if (L.hulishan) {
    const [x, z] = L.hulishan.c, face = L.hulishan.face, Wd = 84, D = 58;
    const r = await put('hulishan', x, z, face, Wd / 2, D / 2, 0);
    r.coll(-Wd / 2, Wd / 2, D / 2 - 1, D / 2 + 1);                            // 朝海那面墙
    r.coll(-Wd / 2 - 1, -Wd / 2 + 1, -D / 2, D / 2); r.coll(Wd / 2 - 1, Wd / 2 + 1, -D / 2, D / 2);
    r.coll(-Wd / 2, -6, -D / 2 - 1, -D / 2 + 1); r.coll(6, Wd / 2, -D / 2 - 1, -D / 2 + 1);
    r.coll(-6, -2.4, -D / 2 - 3, -D / 2 + 3); r.coll(2.4, 6, -D / 2 - 3, -D / 2 + 3);   // 城门两边的门垛（中间门洞能走）
    r.coll(-2.3, 2.3, D / 2 - 15.5, D / 2 - 10.5);                             // 炮座
    r.coll(-36, -16, -14, -4);                                                  // 院里营房
    const [gx, gz] = r.P(0, -D / 2 - 14);
    spotSet('胡里山', '炮台城门 · 克虏伯大炮', gx, gz, x, z);
  }

  // ---------------- 华侨博物院 ----------------
  if (L.qiaobo) {
    const [x, z] = L.qiaobo.c, r = await put('qiaobo', x, z, L.qiaobo.face, 50, 12, 0);
    r.coll(-50, 50, -9, 9); r.coll(-11, 11, -7, 12);
  }

  // ---------------- 厦门轮渡码头：岸边候船楼 + 有盖栈桥 + 两座趸船（位置全按 OSM，外观按卫星图和百度街景）----------------
  if (L.lundu) {
    const fp = await fetch('../assets/xmmarks/lundu_fp.json?v=942').then(r => r.json()), g = L.lundu;
    const m = (await load('lundu')).clone(); m.position.set(g.c[0], 0, g.c[1]); m.rotation.y = g.face; scene.add(m); farReg(m);
    const c = Math.cos(g.face), s = Math.sin(g.face), W = ([bx, by]) => [g.c[0] + bx * c - by * s, g.c[1] - bx * s - by * c];
    const [dx, dz] = W(fp.dock); ctx._lunduPt = [dx, dz, g.face];                                    // 轮渡靠在「环鼓轮渡」趸船外侧
    for (const R of [fp.term, ...fp.pons]) {const p = R.map(W); ctx.colliders.push({p, bb: [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))]});}
  }

  // ======== 第二批：会展中心、钢琴码头、菽庄花园、中山公园南门、曾厝垵牌坊、沙坡尾避风坞（照维基共享资源实景照片）========
  const {cv, ctex} = ctx;
  const gm = (col, o = {}) => new THREE.MeshStandardMaterial({color: col, roughness: .8, ...o});
  // 字牌：透明底的字，贴在模型前面（模型局部坐标 lx, ly, lz；朝 +Z）
  function textOn(r, txt, lx, ly, lz, w, h, col, font = 'bold 200px "Microsoft YaHei","PingFang SC","SimHei",sans-serif', back = false, spacing = 0) {
    const [c, g] = cv(1024, Math.round(1024 * h / w));
    g.clearRect(0, 0, c.width, c.height); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
    const fs = Math.floor(Math.min(c.height * .8, c.width / txt.length * .86)); g.font = font.replace(/\d+px/, fs + 'px');   // 字号按牌子大小来，不挤不裁
    if (spacing) {const n = txt.length; for (let i = 0; i < n; i++) g.fillText(txt[i], c.width * (i + .5) / n, c.height / 2);} else g.fillText(txt, c.width / 2, c.height / 2);
    const t = ctex(c, false), m = new THREE.MeshStandardMaterial({map: t, transparent: true, alphaTest: .3, emissive: col, emissiveMap: t, emissiveIntensity: .25, roughness: .4, metalness: .3});
    ctx.onTod.push(o => m.emissiveIntensity = .25 + o.night * .9);
    for (const s of back ? [1, -1] : [1]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(lx, ly, s * lz); if (s < 0) p.rotation.y = Math.PI;
      r.m.add(p);
    }
  }
  const pcaRect = pts => {                                     // 多边形的中心、长边方向、长和宽
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    let best = null;
    for (let k = 0; k < 90; k++) {
      const a = k / 90 * Math.PI, ux = Math.cos(a), uz = Math.sin(a);
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (const [x, z] of pts) {const u = (x - cx) * ux + (z - cz) * uz, v = -(x - cx) * uz + (z - cz) * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);}
      if (!best || (u1 - u0) * (v1 - v0) < best.A) best = {A: (u1 - u0) * (v1 - v0), a, L: u1 - u0, Wd: v1 - v0, cx: cx + ux * (u0 + u1) / 2 - uz * (v0 + v1) / 2, cz: cz + uz * (u0 + u1) / 2 + ux * (v0 + v1) / 2};
    }
    if (best.L < best.Wd) {best.a += Math.PI / 2; [best.L, best.Wd] = [best.Wd, best.L];}
    return best;
  };

  // ---------------- 会展中心：长条白楼 + 正中「飞碟」屋盖，正面朝西边广场 ----------------
  if (L.huizhan) {
    const h = L.huizhan, r = await put('bld:huizhan', h.c[0], h.c[1], h.face, 210, 82, 0);
    r.coll(-210, 210, -82, 58); r.coll(-62, 62, 58, 74);
    for (const x of [-200, -100, 0, 100, 200]) {const [wx, wz] = r.P(x, 72); (ctx.lights = ctx.lights || []).push([wx, wz, 40, '255,250,240', .6]);}
    const [sx, sz] = r.P(0, 150);
    spotSet('会展中心', '「飞碟」大屋顶 · 门前广场', sx, sz, h.c[0], h.c[1]);
  }

  // ---------------- 钢琴码头：弧形「琴盖」屋顶的码头楼 + 水上浮码头（白色膜雨棚）+ 礁石上的红白航标灯塔 ----------------
  if (L.gangqin) {
    const g = L.gangqin, r = await put('bld:gangqin', g.c[0], g.c[1], g.face, 17, 8, 0, false);
    r.m.position.y = r.y = 2.3;                                                  // 新模型（tools/v2/bld/b_gangqin.py）里水面在 z = -2.3：楼放 2.3 米，浮码头正好浮在海面上
    r.coll(-15, 14, -6, 6);
    {const sg = new THREE.Group(); sg.rotation.y = Math.PI; r.m.add(sg);         // 「鼓浪屿」贴在朝海那面（模型 -Z）的琴盖山面上
      textOn({m: sg}, '鼓浪屿', 2, 8.5, 7.25, 9, 2.2, '#e2b64c', undefined, false, true);}
    // 浮码头、斜栈桥已经在模型里（模型局部 = 世界 piers 的外接框，和 b_gangqin.py 同一套换算）：这里只补行走面
    {const c = Math.cos(g.face), s = Math.sin(g.face), Y = r.y, ZW = -2.3, zd = Y + ZW + 1.05;
      const toL = (X, Z) => {const dx = X - g.c[0], dz = Z - g.c[1]; return [dx * c - dz * s, dx * s + dz * c];};
      for (const ring of g.piers || []) {
        const lp = ring.map(([X, Z]) => toL(X, Z)), lx0 = Math.min(...lp.map(q => q[0])) + .3, lx1 = Math.max(...lp.map(q => q[0])) - .3, lz0 = Math.min(...lp.map(q => q[1])) + .3, lz1 = Math.max(...lp.map(q => q[1])) - .3;
        ctx.surfaces.push((x, z) => {const [a, b] = toL(x, z); return a > lx0 + .4 && a < lx1 - .4 && b > lz0 + .4 && b < lz1 - .4 ? zd : null;});
        // 斜栈桥：浮码头靠岸那边中间 (cx, lz1 + .2, zd) → 楼后码头平台 (clamp(cx·0.35), lz = -6.8, 楼面)
        const cx = (lx0 + lx1) / 2, a0 = [cx, lz1 + .2], a1 = [Math.max(-13.5, Math.min(12.5, cx * .35)), -6.8], dx = a1[0] - a0[0], dz = a1[1] - a0[1], Lg = Math.hypot(dx, dz);
        ctx.surfaces.push((x, z) => {const [a, b] = toL(x, z), t = ((a - a0[0]) * dx + (b - a0[1]) * dz) / (Lg * Lg); if (t < 0 || t > 1) return null;
          const px = a0[0] + dx * t - a, pz = a0[1] + dz * t - b; return px * px + pz * pz < 1.2 * 1.2 ? zd + (Y - zd) * t + .2 : null;});
      }}
    if (g.piers && g.piers.length) {const R0 = pcaRect(g.piers[0]); ctx._gqPt = [R0.cx + Math.sin(g.sea) * 10, R0.cz + Math.cos(g.sea) * 10, -R0.a];}
    // 航标灯塔：往海里 60 米的礁石上
    const sx = Math.sin(g.sea), sz = Math.cos(g.sea), bx = g.c[0] + sx * 70, bz = g.c[1] + sz * 70, bg = new THREE.Group();
    const rock = gm('#6e6a62', {roughness: .95}), red = gm('#b8241c', {roughness: .5}), wht = gm('#f2f0ea', {roughness: .5}), blk = gm('#222', {roughness: .4});
    for (const [dx, dz, s] of [[0, 0, 3.2], [3, 2, 2], [-2.5, 2.5, 1.8], [2, -3, 1.5]]) {const ro = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rock); ro.position.set(dx, s * .25, dz); ro.scale.y = .55; bg.add(ro);}
    const tw = (r0, r1, y0, y1, m) => {const me = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, y1 - y0, 16), m); me.position.y = (y0 + y1) / 2; bg.add(me);};
    tw(1.3, 1.3, 1.2, 2.2, wht); tw(1.1, .8, 2.2, 8.5, red); tw(.85, .85, 8.5, 9.2, wht); tw(1.2, 1.2, 9.2, 9.4, blk); tw(.55, .55, 9.4, 10.6, gm('#9fb3b5', {roughness: .1, emissive: '#ff4a3a', emissiveIntensity: .2})); tw(.7, .2, 10.6, 11.4, red);
    bg.position.set(bx, 0, bz); bg.traverse(o => {if (o.isMesh) o.castShadow = o.receiveShadow = true;}); scene.add(bg);
    const [px, pz] = r.P(0, 26);
    spotSet('钢琴码头', '弧形屋顶码头楼 · 浮码头 · 航标灯塔', px, pz, g.c[0], g.c[1]);
  }

  // ---------------- 菽庄花园：四十四桥（贴着海面曲折的花岗岩石桥）、渡月亭、真率亭、枕流石 ----------------
  if (L.shuzhuang) {
    const S = L.shuzhuang, br = S.bridge, gr = gm('#c9c4b8', {roughness: .85}), gr2 = gm('#b0aa9d', {roughness: .9});
    const deckY = (x, z) => Math.max(1.5, ground(x, z) + .3);
    const G = {deck: [], rail: [], pier: []};
    const seg = (arr, x0, z0, y0, x1, z1, y1, w, h, dy = 0) => {const L_ = Math.hypot(x1 - x0, z1 - z0); arr.push(new THREE.BoxGeometry(L_ + .05, h, w).translate(0, -h / 2 + dy, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.atan2(y1 - y0, L_))).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(-(z1 - z0), x1 - x0))).applyMatrix4(new THREE.Matrix4().makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)));};
    for (let i = 0; i < br.length - 1; i++) {
      const [x0, z0] = br[i], [x1, z1] = br[i + 1], y0 = deckY(x0, z0), y1 = deckY(x1, z1), L_ = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L_, nz = (x1 - x0) / L_;
      seg(G.deck, x0, z0, y0, x1, z1, y1, 2.6, .45);
      for (const s of [-1, 1]) {
        const ox = nx * s * 1.2, oz = nz * s * 1.2;
        seg(G.rail, x0 + ox, z0 + oz, y0 + .75, x1 + ox, z1 + oz, y1 + .75, .18, .14);
        for (let d = 0; d <= L_; d += 1.6) {const t = d / L_, x = x0 + (x1 - x0) * t + ox, z = z0 + (z1 - z0) * t + oz, y = y0 + (y1 - y0) * t; G.rail.push(new THREE.BoxGeometry(.2, .75, .2).translate(x, y + .37, z));}
      }
      for (let d = 2; d < L_; d += 4.5) {const t = d / L_, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = y0 + (y1 - y0) * t; if (ground(x, z) < y - 1) G.pier.push(new THREE.BoxGeometry(2.2, y + 2, .7).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(-(z1 - z0), x1 - x0))).translate(x, y / 2 - 1.2, z));}
    }
    for (const [k, m] of [['deck', gr], ['rail', gr], ['pier', gr2]]) if (G[k].length) {const me = new THREE.Mesh(mergeGeometries(G[k].map(g => {g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g;})), m); me.castShadow = me.receiveShadow = true; scene.add(me);}
    ctx.surfaces.push((x, z) => {                              // 桥面能走
      for (let i = 0; i < br.length - 1; i++) {
        const [x0, z0] = br[i], [x1, z1] = br[i + 1], dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / L2));
        if (Math.hypot(x - x0 - dx * t, z - z0 - dz * t) < 1.25) return deckY(x0, z0) + (deckY(x1, z1) - deckY(x0, z0)) * t;
      }
      return null;
    });
    // 两座六角亭：渡月亭在桥的转角上，真率亭在园里水边
    for (const [k, [x, z]] of S.pav.entries()) {
      const r = await put('pavilion', x, z, k ? .3 : .9, 3.2, 3.2, 0, false);
      if (k === 0) r.m.position.y = deckY(x, z) - .45;
    }
    // 枕流石：一块圆滚滚的巨石
    if (S.rock) {
      const g = new THREE.IcosahedronGeometry(1, 3), pa = g.attributes.position;
      for (let i = 0; i < pa.count; i++) {const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), n = 1 + .08 * Math.sin(x * 5.1 + z * 3.3) + .06 * Math.sin(y * 7.7 - x * 2.1); pa.setXYZ(i, x * n, y * n, z * n);}
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, gm('#7f7468', {roughness: .95})); m.scale.set(5.6, 4.2, 4.6); m.rotation.y = .6;
      m.position.set(S.rock[0], ground(S.rock[0], S.rock[1]) + 2.6, S.rock[1]); m.castShadow = m.receiveShadow = true; scene.add(m);
      const p = []; for (let k = 0; k < 10; k++) {const a = k / 10 * Math.PI * 2; p.push([S.rock[0] + Math.cos(a) * 6, S.rock[1] + Math.sin(a) * 5]);}
      ctx.colliders.push({p, bb: [S.rock[0] - 6, S.rock[1] - 5, S.rock[0] + 6, S.rock[1] + 5]});
    }
    const [ax, az] = br[0], [bx, bz] = br[2];
    spotSet('菽庄花园', '四十四桥 · 渡月亭 · 枕流石', ax + (ax - bx) * .8, az + (az - bz) * .8, bx, bz);
  }

  // ---------------- 中山公园南门：米白花岗岩三拱门，绿琉璃翘角顶 ----------------
  if (L.zsgate) {
    const g = L.zsgate, r = await put('zsgate', g.c[0], g.c[1], g.face, 14, 3, 0);
    for (const s of [-1, 1]) {r.coll(Math.min(s * 14, s * 11.6), Math.max(s * 14, s * 11.6), -2.6, 2.6); r.coll(Math.min(s * 7.4, s * 4.2), Math.max(s * 7.4, s * 4.2), -3, 3);}
    textOn(r, '中山公园', 0, 10.8, 3.17, 5.0, 1.4, '#f1d27a', undefined, true, true);
    const [sx, sz] = r.P(0, 26);
    gardenWalk(ctx,{x:g.c[0],z:g.c[1],y:r.y,face:g.face},'中山公园');
    spotSet('中山公园', '南门 · 三拱门', sx, sz, g.c[0], g.c[1]);
  }

  // ---------------- 曾厝垵牌坊：红砖门墩 + 红砖横梁嵌砖色匾 + 木格栅 + 深灰瓦小屋顶（2020 年实景照片）----------------
  if (L.zcagate) {
    const g = L.zcagate, r = await put('zcagate', g.c[0], g.c[1], g.face, 6, 1.4, 0);
    for (const s of [-1, 1]) r.coll(Math.min(s * 3.7, s * 5.35), Math.max(s * 3.7, s * 5.35), -.9, .9);
    textOn(r, '曾厝垵', 0, 6.33, .97, 5.3, .85, '#2e1c14', 'bold 200px "KaiTi","STKaiti","楷体",serif', true, true);   // 照片：砖色匾上深色楷书刻字
    const [sx, sz] = r.P(0, 16);
    spotSet('曾厝垵', '巷口牌坊', sx, sz, g.c[0], g.c[1]);
  }

  // ---------------- 沙坡尾避风坞：花岗岩驳岸 + 一排排泊着的木渔船 ----------------
  if (L.shapowei) {
    const ring = L.shapowei.ring, n = ring.length, lvl = L.shapowei.lvl ?? .25;
    let cx = 0, cz = 0; for (const [x, z] of ring) {cx += x; cz += z;} cx /= n; cz /= n;
    let area = 0; for (let i = 0; i < n; i++) {const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % n]; area += x0 * z1 - x1 * z0;}
    const sg = Math.sign(area) || 1;
    const quay = [], rail = [], QS = [], pos = [], col = [];
    const C = new THREE.Color(), push = (g, hex) => {g = g.index ? g.toNonIndexed() : g; C.set(hex); const p = g.attributes.position; for (let i = 0; i < p.count; i++) {pos.push(p.getX(i), p.getY(i), p.getZ(i)); col.push(C.r, C.g, C.b);}};
    let rs = 3; const R = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
    const HULL = ['#2f5f9e', '#3f7f5a', '#9e2f2a', '#2f6f86', '#c9a13a'];
    for (let i = 0; i < n; i++) {
      const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % n], L_ = Math.hypot(x1 - x0, z1 - z0); if (L_ < .5) continue;
      const ux = (x1 - x0) / L_, uz = (z1 - z0) / L_, ox = uz * sg, oz = -ux * sg;            // ox, oz：朝岸上（多边形外侧）
      // 驳岸：花岗岩条石砌的直墙，顶上 6 米宽的石板步道（能走）
      const top = Math.max(lvl + 1.4, Math.min(ground(x0 + ox * 6, z0 + oz * 6), ground(x1 + ox * 6, z1 + oz * 6))) + .05, bot = lvl - 1.5;
      quay.push(new THREE.BoxGeometry(L_ + .6, top - bot, 6.0).translate(0, (top + bot) / 2, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(-uz, ux))).translate((x0 + x1) / 2 + ox * 3, 0, (z0 + z1) / 2 + oz * 3));
      QS.push([x0, z0, ux, uz, L_, ox, oz, top]);
      for (let d = 0; d < L_; d += 2.2) rail.push(new THREE.BoxGeometry(.16, .9, .16).translate(x0 + ux * d + ox * .25, top + .45, z0 + uz * d + oz * .25));
      rail.push(new THREE.BoxGeometry(L_ + .2, .1, .14).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(-uz, ux))).translate((x0 + x1) / 2 + ox * .25, top + .9, (z0 + z1) / 2 + oz * .25));
      // 渔船：船头朝岸，一条挨一条泊在驳岸边
      for (let d = 2.5; d < L_ - 2; d += 3.4) {
        if (R() < .35) continue;
        const bx = x0 + ux * d - ox * 4.6, bz = z0 + uz * d - oz * 4.6, a = Math.atan2(ox, oz) + (R() - .5) * .25, Lb = 6.5 + R() * 3, hull = HULL[Math.floor(R() * HULL.length)];
        const T = new THREE.Matrix4().makeRotationY(a).premultiply(new THREE.Matrix4().makeTranslation(bx, lvl - .1, bz));
        const hg = new THREE.BoxGeometry(2.2, 1.0, Lb, 1, 1, 4), hp = hg.attributes.position;
        for (let k = 0; k < hp.count; k++) {const z = hp.getZ(k) / Lb + .5, y = hp.getY(k); let sx = 1; if (z > .6) sx = 1 - (z - .6) / .4 * .85; if (y < 0) sx *= .7; hp.setX(k, hp.getX(k) * sx); if (z > .8 && y > 0) hp.setY(k, y + (z - .8) * 2);}
        hg.translate(0, .3, 0); push(hg.applyMatrix4(T), hull);
        push(new THREE.BoxGeometry(2.25, .14, Lb * .7).translate(0, .82, -Lb * .1).applyMatrix4(T), '#f2efe6');
        push(new THREE.BoxGeometry(1.5, 1.1, 1.8).translate(0, 1.4, -Lb * .3).applyMatrix4(T), R() < .5 ? '#e9e6dc' : '#3f6f9a');
        push(new THREE.BoxGeometry(.1, 3.2, .1).translate(0, 2.4, Lb * .15).applyMatrix4(T), '#6a5038');
      }
    }
    const qm = new THREE.Mesh(mergeGeometries(quay.map(g => {g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g;})), gm('#b5ad9c', {roughness: .9}));
    qm.receiveShadow = qm.castShadow = true; scene.add(qm);
    const rm = new THREE.Mesh(mergeGeometries(rail.map(g => {g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g;})), gm('#e9e6de', {roughness: .6})); rm.castShadow = true; scene.add(rm);
    ctx.surfaces.push((x, z) => {for (const [x0, z0, ux, uz, L_, ox, oz, top] of QS) {const dx = x - x0, dz = z - z0, a = dx * ux + dz * uz, b = dx * ox + dz * oz; if (a > -.3 && a < L_ + .3 && b > 0 && b < 6) return top;} return null;});
    if (pos.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      const bm = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, roughness: .7})); bm.castShadow = bm.receiveShadow = true; scene.add(bm);
    }
    // 落脚点：驳岸上离中心最远的一点往外 4 米，面朝水面
    // 落脚点：驳岸上一处没有房子挡着的地方（往岸上 2.5 米），面朝水面
    const inColl = (x, z) => ctx.colliders.some(o => {if (x < o.bb[0] || x > o.bb[2] || z < o.bb[1] || z > o.bb[3] || o.y0 !== undefined) return false; let c = false; const p = o.p; for (let i = 0, j = p.length - 1; i < p.length; j = i++) {if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;} return c;});
    let best = null;
    for (let i = 0; i < n; i++) {
      const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % n], L_ = Math.hypot(x1 - x0, z1 - z0); if (L_ < 1) continue;
      const ix = -(z1 - z0) / L_ * sg, iz = (x1 - x0) / L_ * sg, mx = (x0 + x1) / 2 - ix * 3, mz = (z0 + z1) / 2 - iz * 3;      // ix, iz：朝水里
      const inRing = (x, z) => {let c = false; for (let a = 0, b = n - 1; a < n; b = a++) {if ((ring[a][1] > z) !== (ring[b][1] > z) && x < (ring[b][0] - ring[a][0]) * (z - ring[a][1]) / (ring[b][1] - ring[a][1]) + ring[a][0]) c = !c;} return c;};
      const wet = [8, 20, 35, 50].every(t => inRing(mx + ix * t, mz + iz * t)), dd = Math.hypot(mx + 760, mz - 290);   // 往艺术西区那头找
      if (wet && !inColl(mx, mz) && ![[0, 2], [2, 0], [-2, 0], [0, -2]].some(([a, b]) => inColl(mx + a, mz + b)) && (!best || dd < best.d)) best = {x: mx, z: mz, d: dd, tx: mx + ix * 40, tz: mz + iz * 40};
    }
    if (best) spotSet('沙坡尾', '避风坞 · 渔船', best.x, best.z, best.tx, best.tz);
  }

  // ======== 第三批：厦大西校门、植物园大门、白鹭女神像（照维基共享资源实景照片）========
  if (L.xmgate) {
    const g = L.xmgate, r = await put('xmgate', g.c[0], g.c[1], g.face, 22, 3, 0, false);
    r.coll(-22, -8.5, -3, 3); r.coll(8.5, 22, -3, 3);
    textOn(r, '厦门大学', 0, 7.45, 3.28, 13, 1.9, '#e6c46a', 'bold 200px "STKaiti","KaiTi","楷体","Microsoft YaHei",serif', false, true);
    const [sx, sz] = r.P(0, 30);
    spotSet('厦门大学西校门', '花岗岩大门墙 · 金色校名', sx, sz, g.c[0], g.c[1]);
  }
  if (L.zwgate) {
    const g = L.zwgate, r = await put('zwgate', g.c[0], g.c[1], g.face, 16, 1.6, 0, false);
    r.coll(-16, -7.4, -1.6, 1.6); r.coll(7.4, 16, -1.6, 1.6); r.coll(-7.4, -3.1, -.2, .2); r.coll(3.1, 7.4, -.2, .2);
    textOn(r, '厦门市园林植物园', 0, 7.35, 1.62, 13, 1.2, '#35523a', undefined, false, true);
    {const ring = [[-26, 1], [26, 1], [26, 46], [-26, 46]].map(([a, b]) => r.P(a, b));                  // 门前铺装的入口广场，一直铺到马路边（卫星图）
      ctx.plazas.push({rings: [ring], ch: 'foot', clear: true, bb: [Math.min(...ring.map(q => q[0])), Math.min(...ring.map(q => q[1])), Math.max(...ring.map(q => q[0])), Math.max(...ring.map(q => q[1]))]});}
    const [sx, sz] = r.P(0, 24);
    gardenWalk(ctx,{x:g.c[0],z:g.c[1],y:r.y,face:g.face},'植物园');
    spotSet('园林植物园', '大门', sx, sz, g.c[0], g.c[1]);
  }
  if (L.goddess) {
    const g = L.goddess, r = await put('goddess', g.c[0], g.c[1], g.face, 3, 3, 0, false);
    r.coll(-3, 3, -2.6, 2.6);
    // 白鹭女神（维基共享资源 2014 年夜景照片 + 百度地图相册）：湖里一块圆滚滚的大花岗岩（块石砌缝、顶上浑圆），
    // 上面一位长发女子跪坐在脚跟上，右手把一只白鹭举到头边，左手扶着脑后的长发；汉白玉白。原来的模型自带白底座，叠起来像一团白，换掉
    let WL0 = 5.4;
    {r.m.visible = false;
      const [cx, cz] = g.c, face = g.face;                                                     // 湖面高度：按所在分块的湖面数据读（筼筜湖这里约 5.4 米）
      try {const CHs = W.chunk, c = ctx.city.CK.get(Math.floor(cx / CHs) + ',' + Math.floor(cz / CHs)); if (c) {const d = await ctx.city.fetchChunk(c);
        const pin = (r, x, z) => {let k = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) k = !k;} return k;};
        for (const [lvl, r] of d.water || []) if (pin(r[0], cx, cz)) WL0 = lvl;}} catch (e) {}
      // 大圆石：车床旋转的蛋形 + 一点起伏；贴一张块石砌缝的贴图
      const stT = (() => {const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'); q.fillStyle = '#5e564c'; q.fillRect(0, 0, 256, 256);
        let s_ = 7; const R = () => (s_ = (s_ * 16807) % 2147483647) / 2147483647;
        // 照片里是一块块大小不一的粗花岗岩垒起来的，缝深、石面有斑点：随机多边形石块，不排成横缝
        for (let k = 0; k < 140; k++) {const x = R() * 256, y = R() * 256, rr = 10 + R() * 18, n = 5 + (R() * 3 | 0);
          q.fillStyle = `hsl(${28 + R() * 10},${8 + R() * 12}%,${46 + R() * 20}%)`; q.beginPath();
          for (let i = 0; i < n; i++) {const a = i / n * 6.283 + R() * .5, d = rr * (.7 + R() * .4); const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * .8; i ? q.lineTo(px, py) : q.moveTo(px, py);}
          q.closePath(); q.fill();}
        for (let k = 0; k < 3000; k++) {q.fillStyle = R() < .5 ? 'rgba(40,34,28,.25)' : 'rgba(255,250,240,.18)'; q.fillRect(R() * 256, R() * 256, 1.5, 1.5);}
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2); return t;})();
      const prof = [[4.4, 0], [4.3, 1.2], [3.9, 2.8], [3.7, 4.4], [3.2, 5.8], [2.5, 6.8], [1.6, 7.35], [0, 7.5]].map(([x, y]) => new THREE.Vector2(x, y));
      const lg = new THREE.LatheGeometry(prof, 56), pa = lg.attributes.position;
      for (let i = 0; i < pa.count; i++) {const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), a = Math.atan2(z, x), k = 1 + .09 * Math.sin(3 * a + y * .8) + .06 * Math.sin(7 * a - y * 1.3) + .04 * Math.sin(13 * a + y * 2.1); pa.setX(i, x * k); pa.setZ(i, z * k); if (y > 6) pa.setY(i, y + .25 * Math.sin(5 * a));}
      lg.computeVertexNormals();
      const rockM = new THREE.MeshStandardMaterial({map: stT, roughness: .9}); rockM.userData.toy = true;
      const rock = new THREE.Mesh(lg, rockM); rock.position.set(cx, WL0 - 1.4, cz); rock.castShadow = rock.receiveShadow = true; scene.add(rock);
      for (let k = 0; k < 7; k++) {const a = k * .9 + .3, d = 4.1 + (k % 3) * .5, sz = 1 + (k % 4) * .35;   // 水边几块散石
        const b = new THREE.Mesh(new THREE.DodecahedronGeometry(sz, 0), rockM); b.scale.set(1.2, .7, 1); b.rotation.set(k, k * 2, 0); b.position.set(cx + Math.cos(a) * d, WL0 - .1, cz + Math.sin(a) * d); b.castShadow = true; scene.add(b);}
      // 跪坐的女子：胶囊、球拼出来（汉白玉），整体放大 2.1 倍
      const marble = new THREE.MeshStandardMaterial({color: '#e9dfcc', roughness: .75, emissive: '#fff3dc', emissiveIntensity: 0}); marble.userData.toy = true;   // 象牙白，带一点暖，阴影看得出来
      ctx.onTod.push(t => {marble.emissiveIntensity = .45 * t.night;});
      const fig = new THREE.Group(), V = THREE.Vector3;
      const limb = (a, b, rr) => {const A = new V(...a), B = new V(...b), d = B.clone().sub(A), L = d.length(); const m = new THREE.Mesh(new THREE.CapsuleGeometry(rr, Math.max(.01, L), 6, 12), marble);
        m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize()); m.castShadow = true; fig.add(m); return m;};
      const ball = (p, rr, sx = 1, sy = 1, sz = 1) => {const m = new THREE.Mesh(new THREE.SphereGeometry(rr, 20, 14), marble); m.position.set(...p); m.scale.set(sx, sy, sz); m.castShadow = true; fig.add(m); return m;};
      for (const sd of [-1, 1]) {
        limb([sd * .12, .07, -.26], [sd * .13, .09, .22], .075);          // 小腿平贴在石头上
        limb([sd * .13, .14, .24], [sd * .11, .33, -.12], .095);           // 大腿：膝盖朝前，坐在脚跟上
      }
      ball([0, .38, -.1], .2, 1.05, .8, .9);                                 // 臀
      limb([0, .46, -.08], [.02, .9, -.02], .15);                            // 腰身，微微侧身
      ball([.02, .9, .0], .17, 1.15, .95, .85);                              // 胸
      ball([.03, 1.17, .03], .115);                                          // 头
      limb([.0, 1.2, -.06], [-.04, .78, -.2], .085).scale.set(1.3, 1, .8);   // 长发顺着后背垂下
      ball([.0, 1.21, -.03], .12, 1.05, 1, 1.1);
      limb([.17, .97, 0], [.25, 1.24, .05], .055); limb([.25, 1.24, .05], [.15, 1.47, .08], .048);   // 右手举起
      limb([-.17, .97, 0], [-.27, 1.18, -.08], .055); limb([-.27, 1.18, -.08], [-.08, 1.27, -.06], .048);   // 左手扶在脑后
      // 白鹭：身子、S 形脖子、头、长嘴、半张的翅膀
      ball([.15, 1.6, .1], .09, 1, .85, 1.7);
      limb([.15, 1.64, .2], [.13, 1.8, .22], .025); limb([.13, 1.8, .22], [.16, 1.9, .27], .022);
      ball([.165, 1.92, .29], .032); limb([.17, 1.92, .31], [.18, 1.9, .43], .009);
      for (const sd of [-1, 1]) {const w = ball([.15 + sd * .13, 1.66, .06], .1, 1.6, .25, .9); w.rotation.z = sd * .55; w.rotation.x = -.3;}
      fig.scale.set(4.3, 3.7, 4.3); fig.position.set(cx, WL0 - 1.4 + 7.45, cz); fig.rotation.y = face + Math.PI / 2; scene.add(fig);   // 玩具风：横向再胖一点，远看认得出是个跪坐的人
    }
    // 西入口广场：浅粉褐色铺装（大王椰在数据里种好了）+ 广场边一圈矮绿篱花坛
    {const ring = [[-284, -3628], [-236, -3628], [-236, -3592], [-284, -3592]];
      ctx.plazas.push({rings: [ring], ch: 'foot', clear: true, bb: [-284, -3628, -236, -3592]});
      const hm = new THREE.MeshStandardMaterial({color: '#4f9a3c', roughness: .9}), fm = new THREE.MeshStandardMaterial({color: '#e2507a', roughness: .8}); hm.userData.toy = fm.userData.toy = true;
      const hg = [], fg = [];
      for (const [x0, z0, x1, z1] of [[-284, -3628, -266, -3628], [-254, -3628, -236, -3628], [-284, -3592, -266, -3592], [-254, -3592, -236, -3592]]) {
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y = ground(cx, cz);
        hg.push(new THREE.BoxGeometry(Math.abs(x1 - x0), .7, 1.4).translate(cx, y + .35, cz));
        for (let k = 0; k < 8; k++) fg.push(new THREE.IcosahedronGeometry(.32, 1).translate(x0 + 1.2 + k * 2.4, y + .78, cz));
      }
      const mh = new THREE.Mesh(mergeGeometries(hg), hm), mf = new THREE.Mesh(mergeGeometries(fg), fm); mh.castShadow = true; scene.add(mh, mf);}
    // 草坪上的铜雕（实景：碎石铺的一块方台，外面一圈花岗岩边，上面一个跳舞的人）：玩具风小人刷成古铜色
    {const TOYK = makeToy(THREE), bronze = new THREE.MeshStandardMaterial({color: '#8a6a45', roughness: .45, metalness: .55}), grav = new THREE.MeshStandardMaterial({color: '#9a8f82', roughness: 1}), curb = new THREE.MeshStandardMaterial({color: '#e4e0d8', roughness: .8});
      for (const m of [bronze, grav, curb]) m.userData.toy = true;
      const spots = [[-200, -3612, .4, 0], [-165, -3660, 2.2, 1], [-120, -3690, -1, 2], [-210, -3700, 1.2, 3], [-60, -3700, 2.8, 4]];
      for (const [x, z, a, k] of spots) {
        const y = ground(x, z); if (y < 1.9) continue;
        const pad = new THREE.Mesh(new THREE.BoxGeometry(5, .35, 5), grav); pad.position.set(x, y + .17, z); pad.rotation.y = a; scene.add(pad);
        const cb = new THREE.Mesh(new THREE.BoxGeometry(5.6, .5, 5.6), curb); cb.position.set(x, y + .1, z); cb.rotation.y = a; scene.add(cb);
        const f = TOYK.chibi({}); f.traverse(o => {if (o.isMesh) {o.material = bronze; o.castShadow = true;}});
        const ud = f.userData; if (k % 2 === 0) {ud.legs[0].rotation.x = -1.1; ud.arms[1].rotation.z = -2.4; ud.arms[0].rotation.z = .9;} else {ud.arms[0].rotation.z = 2.6; ud.arms[1].rotation.z = -2.6; ud.legs[1].rotation.x = .6;}
        f.scale.setScalar(1.6); f.position.set(x, y + .35, z); f.rotation.y = a + k; scene.add(f);
        if (ctx.addObs) ctx.addObs(x, z, 3, new THREE.Box3().setFromObject(f).max.y - y);   // 高度按铜像实际包围盒（底座 0.35 + 放大 1.6 倍的小人），跳不过去
      }
    }
    r.m.traverse(o => {if (o.isMesh) {o.material.emissive = new THREE.Color('#ffffff'); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = 0; ctx.onTod.push(t => o.material.emissiveIntensity = .35 * t.night);}});   // 夜里打亮
    // 卫星图（GCJ 偏移改正后）：女神像立在一个圆形水湾正中；西半圈是一级级伸到水边的白色石阶广场，
    // 东半圈一道白色弧形栈桥（半径约 36 米）绕着雕像，尽头一个小平台
    {const [cx, cz] = g.c, WM = new THREE.MeshStandardMaterial({color: '#e9e6df', roughness: .7}), RM = new THREE.MeshStandardMaterial({color: '#f6f5f1', roughness: .5});
      const S = [], R = [], seg = (a0, a1, r0, r1, y0, y1, arr) => {const am = (a0 + a1) / 2, rm = (r0 + r1) / 2, L_ = (a1 - a0) * rm + .05;
        arr.push(new THREE.BoxGeometry(L_, y1 - y0, r1 - r0).applyMatrix4(new THREE.Matrix4().makeRotationY(-am - Math.PI / 2)).translate(cx + Math.cos(am) * rm, (y0 + y1) / 2, cz + Math.sin(am) * rm));};
      const A0 = .72 * Math.PI, A1 = 1.68 * Math.PI, NA = 48, r0 = 40.5, NS = 6, sw = 2.0;
      const WL = WL0, stepH = k => WL + .25 + k * .25;                                     // 湖面约 1.6 米；最里一级贴水面，一级级往外升起
      for (let k = 0; k <= NS; k++) {
        const ra = r0 + k * sw, rb = k === NS ? ra + 4 : ra + sw;
        for (let i = 0; i < NA; i++) seg(A0 + (A1 - A0) * i / NA, A0 + (A1 - A0) * (i + 1) / NA, ra, rb, WL - 3, stepH(k), S);
      }
      for (let q = 1; q <= 3; q++) {const ra = r0 + NS * sw + 4 + (q - 1) * 1.2;                 // 外沿再下三级接回草地
        for (let i = 0; i < NA; i++) seg(A0 + (A1 - A0) * i / NA, A0 + (A1 - A0) * (i + 1) / NA, ra, ra + 1.2, WL - 3, stepH(NS) - q * .35, S);}
      const yTop = stepH(NS);
      const B0 = -.95, B1 = .72, NB = 30, rj = 36, yj = WL + .9;                              // 弧形栈桥 + 两侧白栏杆
      for (let i = 0; i < NB; i++) {const a0 = B0 + (B1 - B0) * i / NB, a1 = B0 + (B1 - B0) * (i + 1) / NB;
        seg(a0, a1, rj - 2.3, rj + 2.3, yj - .5, yj, S);
        for (const s of [-1, 1]) {seg(a0, a1, rj + s * 2.2 - .06, rj + s * 2.2 + .06, yj + .95, yj + 1.05, R);
          const am = a0; R.push(new THREE.BoxGeometry(.12, 1.0, .12).translate(cx + Math.cos(am) * (rj + s * 2.2), yj + .5, cz + Math.sin(am) * (rj + s * 2.2)));}
        const am = (a0 + a1) / 2; if (i % 4 === 0) S.push(new THREE.CylinderGeometry(.35, .35, 2.2, 8).translate(cx + Math.cos(am) * rj, yj - 1.6, cz + Math.sin(am) * rj));   // 桥墩
      }
      {const am = B1 + .08, px = cx + Math.cos(am) * (rj + 2), pz = cz + Math.sin(am) * (rj + 2);         // 尽头小平台
        S.push(new THREE.BoxGeometry(10, .5, 10).applyMatrix4(new THREE.Matrix4().makeRotationY(-am)).translate(px, yj - .25, pz));}
      for (const [arr, m] of [[S, WM], [R, RM]]) {const me = new THREE.Mesh(mergeGeometries(arr.map(q => q.toNonIndexed ? q.toNonIndexed() : q)), m); me.castShadow = me.receiveShadow = true; scene.add(me);}
      // 走上去：阶梯、栈桥都当成能站的面
      ctx.surfaces.push((x, z) => {
        const dx = x - cx, dz = z - cz, r_ = Math.hypot(dx, dz); const edge = r0 + NS * sw + 4;
        if (r_ < 30 || r_ > edge + 3.6) return null;
        let a = Math.atan2(dz, dx);
        if (r_ >= r0) {let a2 = a < 0 ? a + 2 * Math.PI : a; if (a2 >= A0 && a2 <= A1) {
          if (r_ > edge) return yTop - Math.min(3, Math.ceil((r_ - edge) / 1.2)) * .35;
          return stepH(Math.min(NS, Math.floor((r_ - r0) / sw)));
        }}
        if (Math.abs(r_ - rj) < 2.3 && a >= B0 - 1e-6 && a <= B1 + 1e-6) return yj;
        return null;
      });
    }
    const [sx, sz] = r.P(0, 20);
    gardenWalk(ctx,{x:g.c[0],z:g.c[1],y:WL0,face:0},'白鹭洲');
    spotSet('白鹭洲公园', '白鹭女神像', sx, sz, g.c[0], g.c[1]);
  }

  // ======== 第四批：鼓浪屿老建筑（照维基共享资源实景照片）========
  const GLY = [
    ['bagua', '八卦楼', '红色大圆顶 · 巨柱廊', 23, 23, [[-23, 23, -23, 23]], 48],
    ['xiehe', '协和礼拜堂', '希腊复兴式门廊', 8, 14, [[-7, 7, -13, 6]], 32],
    ['huangry', '黄荣远堂', '半圆巨柱廊洋楼', 12, 13, [[-11, 11, -10, 6]], 30],
    ['haitian', '海天堂构', '中楼 · 西式楼身中式屋顶', 11, 10, [[-9, 9, -7, 6]], 28],
    ['catholic', '鼓浪屿天主堂', '白色哥特式小教堂', 8, 12, [[-6, 6, -20, 8]], 26],
    ['jpcons', '前日本领事馆', '红砖拱廊老楼', 16, 15, [[-15, 15, -11, 11]], 30],
  ];
  for (const [k, name, sub, hw, hd, cs, sd] of GLY) {
    if (!L[k]) continue;
    const g = L[k], r = await put(k, g.c[0], g.c[1], g.face, hw, hd, 0);
    for (const c of cs) r.coll(...c);
    // 落脚点：从正门往外找，第一处周围 3 米都没有房子的空地（鼓浪屿巷子窄，固定距离常常落进别人家里）
    const free = (x, z) => ![[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].some(([a, b]) => ctx.colliders.some(o => {const X = x + a, Z = z + b; if (o.y0 !== undefined || X < o.bb[0] || X > o.bb[2] || Z < o.bb[1] || Z > o.bb[3]) return false; let c = false; const p = o.p; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > Z) !== (p[j][1] > Z) && X < (p[j][0] - p[i][0]) * (Z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c;}));
    let sp = g.spot || r.P(0, sd);
    if (!g.spot)
    for (let d = hd + 5; d < hd + 70; d += 2) {const q = r.P(0, d); if (free(...q)) {sp = q; break;}}
    spotSet(name, sub, sp[0], sp[1], g.c[0], g.c[1]);
  }

  // ======== 第五批：凯宾斯基、佰翔澜悦（原威斯汀）、中华城、东渡邮轮、鹭江轮渡和海上的小船 ========
  const glowNight = (m, k = .3) => m.traverse(o => {if (o.isMesh) {o.material.emissive = new THREE.Color('#ffffff'); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = 0; ctx.onTod.push(t => o.material.emissiveIntensity = k * t.night);}});
  for (const [k, name, sub, hw, hd, sd, glow] of [
    ['kempinski', '凯宾斯基大酒店', '帆形蓝色玻璃塔楼', 62, 30, 90, .35],
    ['westin', '佰翔澜悦酒店', '翔业大厦 · 折纸一样上宽下窄、楼顶上翘的「纸飞机」', 41, 31, 80, .35]]) {   // 地编 2026-12-03：原威斯汀，2026-03-20 改名佰翔澜悦酒店（用户定）；模型 id westin 不动
    if (!L[k]) continue;
    const g = L[k], r = await put(k, g.c[0], g.c[1], g.face, hw, hd, 0);
    r.coll(-hw, hw, -hd, hd);
    glowNight(r.m, glow);
    const [sx, sz] = r.P(0, sd);
    spotSet(name, sub, sx, sz, g.c[0], g.c[1]);
  }
  // 中华城：OSM 占地 + 卫星图（GCJ 偏移改正后）的屋顶 + 百度街景的立面；碰撞按骑楼廊后面的店面线，廊下能走
  if (L.zhonghua) {
    const g = L.zhonghua, fp = await fetch('../assets/xmmarks/zhonghua_fp.json?v=942').then(r => r.json());
    const r = await put('zhonghua', g.c[0], g.c[1], g.face, 1, 1, 0, false);           // 地面已按占地压平，取中心高度
    const W = ([bx, by]) => r.P(bx, -by);                                  // Blender 局部（x，y）→ 世界
    const p = fp.inner.map(W);
    ctx.colliders.push({p, bb: [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))]});
    glowNight(r.m, .15);
    if (fp.tower) {const [ox, oy, Rt] = fp.tower, q = Array.from({length: 12}, (_, k) => W([ox + (Rt - 2.6) * Math.cos(k * Math.PI / 6), oy + (Rt - 2.6) * Math.sin(k * Math.PI / 6)]));   // 北角圆塔：柱廊后面的玻璃墙
      ctx.colliders.push({p: q, bb: [Math.min(...q.map(v => v[0])), Math.min(...q.map(v => v[1])), Math.max(...q.map(v => v[0])), Math.max(...q.map(v => v[1]))]});}
    const O = fp.outer, n = O.length;                                      // 骑楼廊外直接是人行道（实景没有草地隔着）：沿骑楼那几面外墙往外铺到马路边
    for (let i = 0; i < n; i++) {
      if (!fp.arc[i]) continue;
      const [ax, ay] = O[i], [bx, by] = O[(i + 1) % n], Lg = Math.hypot(bx - ax, by - ay), nx = (by - ay) / Lg, ny = -(bx - ax) / Lg;
      const ring = [[ax - nx * .3, ay - ny * .3], [bx - nx * .3, by - ny * .3], [bx + nx * 22, by + ny * 22], [ax + nx * 22, ay + ny * 22]].map(W);
      ctx.plazas.push({rings: [ring], ch: 'foot', clear: true, bb: [Math.min(...ring.map(q => q[0])), Math.min(...ring.map(q => q[1])), Math.max(...ring.map(q => q[0])), Math.max(...ring.map(q => q[1]))]});
    }
    for (const [mx, my, sa, txt] of fp.signs) {                             // 入口上方的招牌（街景里的真招牌：家乐福、C-CITY 中华城）
      const nx = Math.cos(sa), ny = Math.sin(sa), sg = new THREE.Group();
      sg.position.set(mx + nx * .68, 5.65, -(my + ny * .68)); sg.rotation.y = Math.atan2(nx, -ny); r.m.add(sg);
      textOn({m: sg}, txt, 0, 0, 0, 11, 1.1, txt.startsWith('C-CITY') ? '#f2f2ee' : '#1d4fa0', 'bold 200px "Microsoft YaHei","SimHei",sans-serif');
    }
    const [mx, my, sa] = fp.signs[1], nx = Math.cos(sa), ny = Math.sin(sa);   // 落脚点：C-CITY 入口外 30 米的思明南路上
    const [sx, sz] = W([mx + nx * 30, my + ny * 30]);
    spotSet('中华城', '思明南路 · 米白石材骑楼 · 家乐福', sx, sz, ...W([mx, my]));
  }
  if (L.cruise) {                                                       // 东渡邮轮中心：一艘大邮轮靠在码头边
    const m = (await load('cruise')).clone();
    m.position.set(L.cruise.c[0], 0, L.cruise.c[1]); m.rotation.y = L.cruise.face; scene.add(m); glowNight(m, .3); farReg(m);
    const c = Math.cos(L.cruise.face), s = Math.sin(L.cruise.face), P = (a, b) => [L.cruise.c[0] + a * c + b * s, L.cruise.c[1] - a * s + b * c];
    const p = [[-125, -16], [125, -16], [125, 16], [-125, 16]].map(([a, b]) => P(a, b));
    ctx.colliders.push({p, bb: [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))]});
    const [sx, sz] = P(0, -70);
    spotSet('东渡邮轮中心', '靠港的大邮轮', sx, sz, L.cruise.c[0], L.cruise.c[1]);
  }
  if (L.cterm) {try {const {makeCruiseTerminal} = await import('./cruise.js?v=942'); ctx.cruiseTerm = makeCruiseTerminal(ctx, L.cterm, L.cruise);} catch (e) {console.error('邮轮中心', e);}}
  ctx.onFrame = ctx.onFrame || [];
  // 鹭江轮渡：厦门轮渡码头 ⇄ 钢琴码头，两条船对开；靠港 40 秒，海上 5 米/秒，航线微微弯
  if (ctx._lunduPt && ctx._gqPt) {
    const A = ctx._lunduPt, B = ctx._gqPt, dx = B[0] - A[0], dz = B[1] - A[1], D = Math.hypot(dx, dz);
    const C = [(A[0] + B[0]) / 2 - dz / D * D * .12, (A[1] + B[1]) / 2 + dx / D * D * .12];
    const bz = (t, k) => (1 - t) * (1 - t) * A[k] + 2 * t * (1 - t) * C[k] + t * t * B[k];
    const DOCK = 40, RUN = D * 1.05 / 5, CY = 2 * (DOCK + RUN), boats = [];
    const classic = new URLSearchParams(location.search).has('oldharbour');
    const hull = await load('ferry');
    const cabin = classic ? null : await GL.loadAsync('../assets/bld/harbour_ferry.glb?v=942').then(g => g.scene).catch(e => {console.warn('轮渡沿用原船', e); return null;});
    for (const ph of [0, CY / 2]) {
      const m = new THREE.Group(), far = hull.clone(), close = cabin?.clone();
      m.add(far); glowNight(far, .25); if (close) m.add(close);
      scene.add(m); boats.push({m, ph, far, close});
    }
    let T = 0, fr = null, fShift = false, fWantF = false;
    ctx.onFrame.push(dt => {
      T += dt * (fr && fShift ? 6 : 1);                                         // 坐船时按住 Shift 快进
      if (ctx.getMode && ctx.getMode() !== 'walk') {fHint.style.display = 'none'; if (fr?.follow) fr = null;}
      for (const o of boats) {
        let t = (T + o.ph) % CY, u, back = false;
        if (t < DOCK) u = 0; else if (t < DOCK + RUN) u = (t - DOCK) / RUN; else if (t < 2 * DOCK + RUN) {u = 1; back = true;} else {u = 1 - (t - 2 * DOCK - RUN) / RUN; back = true;}
        u = u * u * (3 - 2 * u);
        const x = bz(u, 0), z = bz(u, 1), e = .01, x2 = bz(Math.min(1, u + e), 0), z2 = bz(Math.min(1, u + e), 1), x1 = bz(Math.max(0, u - e), 0), z1 = bz(Math.max(0, u - e), 1);
        let hd = Math.atan2(-(z2 - z1), x2 - x1) + (back ? Math.PI : 0);         // 船头（模型 +X）朝前进方向
        // 靠港、离港时船身转到和趸船平行（两端各 18% 的航程里慢慢转过去）
        const near = Math.min(u, 1 - u), dockH = u < .5 ? A[2] : B[2];
        if (near < .18) {let w = 1 - near / .18, tgt = dockH; while (tgt - hd > Math.PI / 2) tgt -= Math.PI; while (hd - tgt > Math.PI / 2) tgt += Math.PI; hd += (tgt - hd) * w * w;}
        if (o.close) {
          const show = fr?.o === o || Math.hypot(x-ctx.camera.position.x,z-ctx.camera.position.z)<280;
          o.close.visible = show; o.far.visible = !show;
        }
        o.m.position.set(x, .25 + Math.sin(T * 1.3 + o.ph) * .12, z); o.m.rotation.set(Math.sin(T * .9 + o.ph) * .015, hd, Math.sin(T * 1.1) * .02);
      }
    });
    // ---- 玩家坐轮渡：候船楼附近按 F 买票 / 上船；上最快能靠到这一头的那班（等船时间跳过），坐在船上过海，靠岸自动下船 ----
    // 船票是游戏内价格（单程 35、往返 70），没核实实际票价
    const phase = o => {const t = ((T + o.ph) % CY + CY) % CY; return t < DOCK ? 0 : t < DOCK + RUN ? 1 : t < 2 * DOCK + RUN ? 2 : 3;};   // 0 靠轮渡码头 1 往鼓浪屿 2 靠钢琴码头 3 回厦门
    const FST = [{n: '轮渡码头', c: L.lundu ? L.lundu.c : A, to: '鼓浪屿 · 钢琴码头'}, {n: '钢琴码头', c: L.gangqin ? L.gangqin.c : B, to: '厦门 · 轮渡码头'}];
    const fHint = document.createElement('div'); fHint.className = 'panel xhint'; fHint.style.display = 'none';                // 样式在 ui.css
    document.body.appendChild(fHint);
    addEventListener('keydown', e => {if (e.code === 'KeyF' && !e.repeat) fWantF = true; if (e.key === 'Shift') fShift = true;});
    addEventListener('keyup', e => {if (e.key === 'Shift') fShift = false;});
    const m0 = boats[0].m, r0 = m0.rotation.y; m0.rotation.y = 0; m0.updateMatrixWorld(true);
    const boatBox = new THREE.Box3().setFromObject(m0), BLEN = boatBox.max.x - boatBox.min.x, BH = boatBox.max.y - boatBox.min.y; m0.rotation.y = r0;
    const fDeck = () => Math.max(1.6, BH * (fr && fr.deck !== undefined ? fr.deck : .3));
    addEventListener('blur', () => {fShift = fWantF = false;});
    // 只在旧模型上用射线取甲板高度。新船在本地坐标移动，靠岸沿用原有下船和任务事件。
    (ctx.onWalk = ctx.onWalk || []).push((P, dt) => {
      if (fr) {
        const o = fr.o, hd = o.m.rotation.y, off = BLEN * .41;
        let action = '';
        if (fr.follow) action = fr.follow(P, o.m, fWantF) + ' · ';
        else {
          P.x = o.m.position.x + Math.cos(hd) * off; P.z = o.m.position.z - Math.sin(hd) * off;
          if (fr.dy === undefined) {                                               // 第一次：从船头上方往下打射线，找甲板面
            const rc = new THREE.Raycaster(new THREE.Vector3(P.x, o.m.position.y + BH + 5, P.z), new THREE.Vector3(0, -1, 0)); o.m.updateMatrixWorld(true);
            const hit = rc.intersectObject(o.m, true).filter(h => h.face && h.face.normal.y > .5 || true);
            fr.dy = hit.length ? hit[0].point.y - o.m.position.y : fDeck();
          }
          P.y = o.m.position.y + fr.dy;
        }
        if (phase(o) === fr.arrive) {
          const E = FST[fr.to]; fr = null; fHint.style.display = 'none'; fWantF = false;
          ctx.teleport && ctx.teleport(E.c[0], E.c[1]);
          const t = document.querySelector('#toast'); if (t) {t.querySelector('.a').textContent = E.n; t.querySelector('.b').textContent = E.n === '钢琴码头' ? '到鼓浪屿了 · 岛上不能开车，走走看吧' : '回到厦门岛了'; t.style.opacity = 1; setTimeout(() => t.style.opacity = 0, 2800);}
          ctx.emit && ctx.emit('ferry');
        } else {fHint.textContent = action + '去' + FST[fr.to].n + ' · 按住 Shift 快进 · 靠岸自动下船'; fHint.style.display = 'block';}
        fWantF = false; return;
      }
      let near = -1; FST.forEach((st, i) => {if (Math.hypot(P.x - st.c[0], P.z - st.c[1]) < 45) near = i;});
      if (near < 0 || (ctx.ticketUI && ctx.ticketUI.isOpen)) {fHint.style.display = 'none'; fWantF = false; return;}
      const W_ = ctx.wallet, left = W_ ? (W_.tickets.ferry || 0) : 1;
      fHint.textContent = left > 0 ? `按 F 上船（去${FST[near].to} · 手里还有 ${left} 张船票）` : `按 F 买船票（去${FST[near].to}）`; fHint.style.display = 'block';
      if (!fWantF) return; fWantF = false;
      if (left <= 0) {ctx.ticketUI && ctx.ticketUI.open({title: '鼓浪屿轮渡', sub: near === 0 ? '轮渡码头 → 钢琴码头（过鹭江海峡）' : '钢琴码头 → 轮渡码头', one: 35, round: 70, key: 'ferry', note: '鼓浪屿上不能开车，只能走路', after: '按 F 上船'}); return;}
      if (W_ && !W_.useTicket('ferry')) return;
      const start = near === 0 ? 1 : DOCK + RUN + 1;
      let best = null, bw = 1e9; for (const o of boats) {const t = ((T + o.ph) % CY + CY) % CY, w = ((start - t) % CY + CY) % CY; if (w < bw) {bw = w; best = o;}}
      T += bw; fr = {...(cabin ? makePassenger(THREE) : {}), o: best, to: 1 - near, arrive: near === 0 ? 2 : 0};
    });
    ctx._ferry = {boats, phase, get ride() {return fr;}, FST, get T() {return T;}};
  }
  // 海上的小渔船、交通艇：在鹭江海峡里慢慢兜圈
  if (ctx._lunduPt && ctx._gqPt) {
    const mx = (ctx._lunduPt[0] + ctx._gqPt[0]) / 2, mz = (ctx._lunduPt[1] + ctx._gqPt[1]) / 2;
    const hullC = ['#2f5f9e', '#9e2f2a', '#3f7f5a', '#e9e6dc'], small = [];
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group(), Lb = 9 + i * 1.5;
      const hg = new THREE.BoxGeometry(Lb, 1.4, 3, 4, 1, 1), hp = hg.attributes.position;
      for (let k = 0; k < hp.count; k++) {const x = hp.getX(k) / Lb + .5; if (x > .65) hp.setZ(k, hp.getZ(k) * (1 - (x - .65) / .35 * .9)); if (hp.getY(k) < 0) hp.setZ(k, hp.getZ(k) * .7);}
      hg.computeVertexNormals();
      g.add(new THREE.Mesh(hg, gm(hullC[i % 4], {roughness: .6})));
      const cab = new THREE.Mesh(new THREE.BoxGeometry(Lb * .3, 1.6, 2.2), gm('#f2f0ea', {roughness: .6})); cab.position.set(-Lb * .15, 1.4, 0); g.add(cab);
      g.traverse(o => {if (o.isMesh) o.castShadow = true;}); scene.add(g);
      small.push({g, r: 180 + i * 70, w: (i % 2 ? 1 : -1) * (.012 + i * .002), a: i * 1.3, ex: .6 + i * .08});
    }
    let T2 = 0;
    ctx.onFrame.push(dt => {
      T2 += dt;
      for (const o of small) {
        const a = o.a + o.w * T2, x = mx + Math.cos(a) * o.r, z = mz + Math.sin(a) * o.r * o.ex;
        if (ground(x, z) > -.5) {o.g.visible = false; continue;}                           // 兜到岸上的那段不显示
        o.g.visible = true;
        const tx = -Math.sin(a) * o.w, tz = Math.cos(a) * o.r * o.ex * o.w / o.r;
        o.g.position.set(x, .3 + Math.sin(T2 * 1.7 + o.a) * .1, z); o.g.rotation.set(0, Math.atan2(-tz, tx), Math.sin(T2 * 1.3 + o.a) * .04);
      }
    });
  }

  // ======== 第六批：鹭江道的鹭江宾馆、海关大楼（照维基共享资源实景照片）========
  // 鹭江宾馆：OSM 的 C 形占地（临海直墙 + 大圆弧）+ 百度街景的立面（红砖、白栏杆阳台、琉璃瓦檐、石柱瓦顶门廊）
  if (L.lujiang) {
    const g = L.lujiang, fp = await fetch('../assets/xmmarks/lujiang_fp.json?v=942').then(r => r.json());
    const r = await put('bld:lujiang', g.c[0], g.c[1], g.face, 44, 26, 0, false, true);   // 新模型（tools/v2/bld/b_lujiang.py），坐标同旧 lujiang.glb
    const W = ([bx, by]) => r.P(bx, -by), p = fp.outer.map(W);
    ctx.colliders.push({p, bb: [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))]});
    /* 夜景：新模型里大堂、灯笼是 lit 材质，自己会亮 */
    const [mx, my, sa] = fp.porch, nx = Math.cos(sa), ny = Math.sin(sa), sg = new THREE.Group();       // 门廊匾额「鹭江宾馆」
    {const tx = -ny, ty = nx, ring = [[-8, -.5], [8, -.5], [8, 9.5], [-8, 9.5]].map(([u, v]) => W([mx + tx * u + nx * v, my + ty * u + ny * v]));   // 门廊前的花岗岩落客区
     ctx.plazas.push({rings: [ring], ch: 'foot', clear: true, bb: [Math.min(...ring.map(q => q[0])), Math.min(...ring.map(q => q[1])), Math.max(...ring.map(q => q[0])), Math.max(...ring.map(q => q[1]))]});}
    sg.position.set(mx + nx * 6.9, 8.9, -(my + ny * 6.9)); sg.rotation.y = Math.atan2(nx, -ny); r.m.add(sg);
    textOn({m: sg}, '鹭江宾馆', 0, 0, 0, 4.4, .75, '#e8c15a', 'bold 200px "Microsoft YaHei","SimHei",sans-serif');
    const [sx, sz] = W([mx + nx * 32, my + ny * 32]);
    spotSet('鹭江宾馆', '鹭江道 · 红砖楼、琉璃瓦檐、圆弧转角', sx, sz, ...W([mx, my]));
  }
  for (const [k, name, sub, hw, hd, sd] of [['customs', '厦门海关大楼', '鹭江道老海关钟楼 · 蓝玻璃塔身', 11.85, 36, 62]]) {
    if (!L[k]) continue;
    const g = L[k], r = await put(k, g.c[0], g.c[1], g.face, hw, hd, 0, false, true);
    r.coll(-hw, hw, -hd, hd); glowNight(r.m, .25);
    const [sx, sz] = r.P(0, sd);
    spotSet(name, sub, sx, sz, g.c[0], g.c[1]);
  }

  // ======== 鹭江道两栋超高层（维基共享资源 2018 年海上拍的天际线 + 建行大厦街拍）========
  // 财富中心：192.45 米，圆角长条平面，深灰玻璃每层一道浅色横带，平顶。
  // 建设银行大厦：176.68 米（尖顶 197），前面椭圆的蓝绿玻璃塔身（每层白横带），背后米黄石材板楼，顶上白色圆鼓 + 天线，底下褐石裙楼。
  if (L.fortune || L.ccb || L.xib || L.laiya || L.coast || L.dijing) {
    const bandTex = (base, band, frac, mull) => {
      const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
      const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, base); gr.addColorStop(1, '#1d2730'); g.globalAlpha = 1; g.fillStyle = base; g.fillRect(0, 0, S, S);
      g.globalAlpha = .25; g.fillStyle = gr; g.fillRect(0, 0, S, S); g.globalAlpha = 1;
      g.fillStyle = band; g.fillRect(0, S * (1 - frac), S, S * frac);
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, S * (1 - frac) - 2, S, 2);
      g.fillStyle = mull; g.fillRect(0, 0, 3, S);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
    };
    const punchTex = (wall, win) => {
      const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
      g.fillStyle = wall; g.fillRect(0, 0, S, S); g.fillStyle = win; g.fillRect(S * .3, S * .22, S * .4, S * .5);
      g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(S * .3, S * .72, S * .4, 4);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
    };
    // 一圈墙（闭合轮廓，世界 xz）：u 按周长（每 uw 米一格），v 按层（每 fh 米一层）；法线取相邻两边外法线的平均（曲面看着顺）
    const walls = (pts, y0, y1, uw, fh, vb = 0) => {
      {let A = 0; for (let k = 0; k < pts.length; k++) {const [x1, z1] = pts[k], [x2, z2] = pts[(k + 1) % pts.length]; A += x1 * z2 - x2 * z1;} if (A > 0) pts = pts.slice().reverse();}   // 绕向统一，正面朝外
      const n = pts.length; let cx = 0, cz = 0; for (const [x, z] of pts) {cx += x; cz += z;} cx /= n; cz /= n;
      const en = pts.map(([x, z], k) => {const [x2, z2] = pts[(k + 1) % n]; let nx = z2 - z, nz = -(x2 - x); const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L; if (nx * ((x + x2) / 2 - cx) + nz * ((z + z2) / 2 - cz) < 0) {nx = -nx; nz = -nz;} return [nx, nz];});
      const vn = pts.map((_, k) => {const a = en[(k + n - 1) % n], b = en[k]; const x = a[0] + b[0], z = a[1] + b[1], L = Math.hypot(x, z) || 1; return [x / L, z / L];});
      const pos = [], nor = [], uv = []; let s = 0;
      for (let k = 0; k < n; k++) {
        const [ax, az] = pts[k], [bx, bz] = pts[(k + 1) % n], L = Math.hypot(bx - ax, bz - az), na = vn[k], nb = vn[(k + 1) % n];
        const q = [[ax, y0, az, na, s], [bx, y0, bz, nb, s + L], [bx, y1, bz, nb, s + L], [ax, y1, az, na, s]];
        for (const i of [0, 1, 2, 0, 2, 3]) {const [x, y, z, nn, ss] = q[i]; pos.push(x, y, z); nor.push(nn[0], 0, nn[1]); uv.push(ss / uw, (y - vb) / fh);}
        s += L;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
    };
    const cap = (pts, y) => {const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))); const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g.toNonIndexed();};
    const solid = (pts, y0, y1, mat, uw, fh, vb = 0) => {const m = new THREE.Mesh(mergeGeometries([walls(pts, y0, y1, uw, fh, vb), cap(pts, y1)]), mat); m.castShadow = m.receiveShadow = true; scene.add(m); return m;};
    // 占地的主轴（PCA）+ 局部坐标 → 世界
    const frame = (ring, front) => {
      let cx = 0, cz = 0; for (const [x, z] of ring) {cx += x; cz += z;} cx /= ring.length; cz /= ring.length;
      let fx, fz;
      if (front) {fx = front[0]; fz = front[1];}
      else {let a = 0, b = 0, c = 0; for (const [x, z] of ring) {const dx = x - cx, dz = z - cz; a += dx * dx; b += dx * dz; c += dz * dz;} const th = .5 * Math.atan2(2 * b, a - c); fx = Math.cos(th); fz = Math.sin(th);}
      const sx = -fz, sz = fx; let u0 = 1e9, u1 = -1e9, w0 = 1e9, w1 = -1e9;
      for (const [x, z] of ring) {const u = (x - cx) * sx + (z - cz) * sz, w = (x - cx) * fx + (z - cz) * fz; u0 = Math.min(u0, u); u1 = Math.max(u1, u); w0 = Math.min(w0, w); w1 = Math.max(w1, w);}
      const P = (u, w) => [cx + sx * u + fx * w, cz + sz * u + fz * w];
      // 外框往里收，直到框里的圆角矩形整个落在占地轮廓里（轮廓已经按路面裁过，楼就不会压到路上）
      const inR = (x, z) => {let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {const [xi, zi] = ring[i], [xj, zj] = ring[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;} return c;};
      for (let it = 0; it < 14; it++) {
        const um = (u0 + u1) / 2, wm = (w0 + w1) / 2, hu = (u1 - u0) / 2, hw = (w1 - w0) / 2, r = Math.min(hu, hw) * .62; let ok = true;
        for (const [ux, wx, a0] of [[1, 1, 0], [-1, 1, .5], [-1, -1, 1], [1, -1, 1.5]]) for (let k = 0; k <= 4 && ok; k++) {const a = (a0 + k / 4 * .5) * Math.PI, [x, z] = P(um + ux * (hu - r) + Math.cos(a) * r, wm + wx * (hw - r) + Math.sin(a) * r); if (!inR(x, z)) ok = false;}
        if (ok) break;
        u0 = um - hu * .97; u1 = um + hu * .97; w0 = wm - hw * .97; w1 = wm + hw * .97;
      }
      return {P, u0, u1, w0, w1, cx, cz, fx, fz};
    };
    const rrect = (F, um, wm, hu, hw, r, seg = 7) => {const o = []; for (const [ux, wx, a0] of [[1, 1, 0], [-1, 1, .5], [-1, -1, 1], [1, -1, 1.5]]) for (let k = 0; k <= seg; k++) {const a = (a0 + k / seg * .5) * Math.PI; o.push(F.P(um + ux * (hu - r) + Math.cos(a) * r, wm + wx * (hw - r) + Math.sin(a) * r));} return o;};
    const ellipse = (F, um, wm, a, b, n = 40) => {const o = []; for (let k = 0; k < n; k++) {const t = k / n * Math.PI * 2; o.push(F.P(um + Math.cos(t) * a, wm + Math.sin(t) * b));} return o;};
    const collRing = ring => ctx.colliders.push({p: ring, bb: [Math.min(...ring.map(q => q[0])), Math.min(...ring.map(q => q[1])), Math.max(...ring.map(q => q[0])), Math.max(...ring.map(q => q[1]))]});
    if (L.fortune) {await bldPlace('fortune', L.fortune.g - .2); collRing(L.fortune.p);}     // 新模型：tools/v2/bld/b_fortune.py
    // 椭圆玻璃塔 + 背后米黄板楼 + 褐石裙楼（建行大厦、国际银行大厦是同一路子）；front 给定就按它，不给按 OSM 圆弧那侧（顶点偏多的一侧）
    const ovalTower = (g, front, crown) => {
      let fx, fz;
      if (front) [fx, fz] = front;
      else {
        let mx = 0, mz = 0; for (const [x, z] of g.p) {mx += x; mz += z;} mx /= g.p.length; mz /= g.p.length;
        let A = 0, X = 0, Z = 0; const p = g.p; for (let k = 0; k < p.length; k++) {const [x1, z1] = p[k], [x2, z2] = p[(k + 1) % p.length], c = x1 * z2 - x2 * z1; A += c; X += (x1 + x2) * c; Z += (z1 + z2) * c;}
        fx = mx - X / 3 / A; fz = mz - Z / 3 / A; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l;
      }
      const F = frame(g.p, [fx, fz]), y0 = g.g - .3, um = (F.u0 + F.u1) / 2, D = F.w1 - F.w0, Wd = F.u1 - F.u0, Hg = crown === 'drum' ? g.h - 10.7 : g.h;
      const podium = new THREE.MeshStandardMaterial({map: punchTex('#8a6c55', '#3a3f44'), roughness: .85});
      const slabM = new THREE.MeshStandardMaterial({map: punchTex('#d2bf9f', '#4b5157'), roughness: .8});
      const glass = new THREE.MeshStandardMaterial({map: bandTex(crown === 'drum' ? '#2f5f6a' : '#2c4f78', '#c9d3d6', .2, '#7f9ba3'), metalness: .35, roughness: .25, envMapIntensity: .8});
      const white = new THREE.MeshStandardMaterial({color: '#eef0ef', roughness: .45});
      const foot = rrect(F, um, (F.w0 + F.w1) / 2, Wd / 2, D / 2, 2.5);
      solid(foot, y0, g.g + 20, podium, 3.2, 4.2);                                                  // 裙楼
      if (crown !== 'drum') solid(rrect(F, um, F.w0 + D * .2, Wd * .36, D * .2, .6, 1), g.g + 20, g.g + Hg - 4, slabM, 3.2, 3.6);   // 背后的米黄板楼（建行没有：百度街景 鹭江道开元路口，圆柱玻璃塔身单独一栋，旁边是海景国际酒店的弧形玻璃楼）
      const ea = Wd * .37, eb = D * .36, ew = F.w0 + D * .52;
      solid(ellipse(F, um, ew, ea, eb), g.g + 20, g.g + Hg, glass, 3.4, 4.1);                       // 椭圆玻璃塔身，每层一道白横带
      solid(ellipse(F, um, ew, ea * .93, eb * .93), g.g + Hg, g.g + Hg + 2, white, 4, 4);
      const [dx, dz] = F.P(um, ew - eb * .15), dr = Math.min(ea, eb) * .62, mastM = new THREE.MeshStandardMaterial({color: '#c9ccce', metalness: .6, roughness: .4});
      if (crown === 'drum') {                                                                       // 建行：白色圆鼓 + 天线到 197 米
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(dr, dr, 9, 32), white); drum.position.set(dx, g.g + Hg + 6.5, dz); drum.castShadow = true; scene.add(drum);
        const lip = new THREE.Mesh(new THREE.CylinderGeometry(dr + .6, dr + .6, .8, 32), white); lip.position.set(dx, g.g + Hg + 10.6, dz); scene.add(lip);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(.18, .45, 20, 8), mastM); mast.position.set(dx, g.g + Hg + 21, dz); scene.add(mast);
      } else {                                                                                      // 国际银行：顶上一圈白色光环（四根细柱托着）+ 短天线
        const rr_ = Math.min(ea, eb) * .8, ring = new THREE.Mesh(new THREE.TorusGeometry(rr_, .45, 6, 40), white); ring.rotation.x = Math.PI / 2; ring.position.set(dx, g.g + Hg + 9, dz); scene.add(ring);
        const ps = []; for (let k = 0; k < 4; k++) {const a = k * Math.PI / 2 + .4, c = new THREE.CylinderGeometry(.2, .2, 7, 6); c.translate(dx + Math.cos(a) * rr_, g.g + Hg + 5.5, dz + Math.sin(a) * rr_); ps.push(c);}
        scene.add(new THREE.Mesh(mergeGeometries(ps), white));
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(.15, .35, 12, 8), mastM); mast.position.set(dx, g.g + Hg + 8, dz); scene.add(mast);
      }
      collRing(foot);
    };
    if (L.ccb) {await bldPlace('ccb', L.ccb.g - .2); collRing(L.ccb.p);}               // 新模型：tools/v2/bld/b_ccb.py（照片 09：石材板楼 + 玻璃塔身 + 拱顶 + 圆盘串 + 尖塔）
    // ---- 帝景苑（百度地图相册实景照片 + 效果图）：五栋细高塔楼左低右高，香槟白立面密排白色竖线条，圆角一层层挑出的阳台，
    //      顶上深灰色两级退台塔冠；底下一圈白石材裙楼。OSM 三块地：长的两块各两栋，方的一栋
    if (L.dijing) {
      const cvT = (w, h, f) => {const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;};
      const finT = cvT(128, 128, (q, w, h) => {const g = q.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#a8cde3'); g.addColorStop(1, '#7fa9c6'); q.fillStyle = g; q.fillRect(0, 0, w, h);
        q.fillStyle = '#cdb184'; q.fillRect(0, h - 16, w, 16); q.fillStyle = '#e2c99e'; for (let x = 0; x < w; x += 32) q.fillRect(x, 0, 10, h); q.fillStyle = 'rgba(255,255,255,.25)'; q.fillRect(0, h - 18, w, 2);});
      const crownT = cvT(64, 64, (q, w, h) => {q.fillStyle = '#4f555d'; q.fillRect(0, 0, w, h); q.fillStyle = '#6b727b'; for (let x = 0; x < w; x += 16) q.fillRect(x, 0, 5, h);});
      const slabT = cvT(64, 64, (q, w, h) => {q.clearRect(0, 0, w, h); q.fillStyle = 'rgba(190,225,240,.75)'; q.fillRect(0, h - 26, w, 16); q.fillStyle = '#e6d0a8'; q.fillRect(0, h - 10, w, 10); q.fillRect(0, h - 28, w, 3);});
      const bodyM = new THREE.MeshStandardMaterial({map: finT, color: '#f7dcb0', roughness: .4, metalness: .05, emissive: '#ffd9a0', emissiveMap: finT, emissiveIntensity: 0});   // 香槟金：贴图再乘一层暖色
      const skinM = new THREE.MeshStandardMaterial({map: slabT, color: '#f2cf9c', alphaTest: .5, side: THREE.DoubleSide, roughness: .5});
      const crownM = new THREE.MeshStandardMaterial({map: crownT, roughness: .5, metalness: .2});
      const stoneM = new THREE.MeshStandardMaterial({map: punchTex('#ecdcc0', '#7d8f9c'), roughness: .7});
      const capM = new THREE.MeshStandardMaterial({color: '#f6f2ea', roughness: .5});
      for (const m of [bodyM, skinM, crownM, stoneM, capM]) m.userData.toy = true;
      ctx.onTod.push(t => {bodyM.emissiveIntensity = t.night * .35;});
      // 每块地拆成塔楼：长边是短边 1.55 倍以上就两栋
      const towers = [];
      for (const g of L.dijing.t) {
        const F = frame(g.p), Lu = F.u1 - F.u0, D = F.w1 - F.w0, wm = (F.w0 + F.w1) / 2;
        if (Lu > D * 1.3) for (const um of [F.u0 + Lu * .25, F.u1 - Lu * .25]) towers.push({F, um, wm, hu: Lu * .25 - 3.5, hw: D / 2 - 2.5, g: g.g, foot: g.p});
        else if (D > Lu * 1.3) for (const w2 of [F.w0 + D * .25, F.w1 - D * .25]) towers.push({F, um: (F.u0 + F.u1) / 2, wm: w2, hu: Lu / 2 - 2.5, hw: D * .25 - 3.5, g: g.g, foot: g.p});   // 长边是 w 方向
        else towers.push({F, um: (F.u0 + F.u1) / 2, wm, hu: Lu / 2 - 3, hw: D / 2 - 3, g: g.g, foot: g.p});
      }
      // 高度：沿一字排开的方向从低到高（效果图左低右高）
      const c0 = towers.map(t => t.F.P(t.um, t.wm)), mx = c0.reduce((a, q) => a + q[0], 0) / c0.length, mz = c0.reduce((a, q) => a + q[1], 0) / c0.length;
      let ax = c0[c0.length - 1][0] - c0[0][0], az = c0[c0.length - 1][1] - c0[0][1]; const al = Math.hypot(ax, az) || 1; ax /= al; az /= al;
      const ord = towers.map((t, i) => [(c0[i][0] - mx) * ax + (c0[i][1] - mz) * az, i]).sort((a, b) => a[0] - b[0]);
      const HS = [.72, .8, .86, .94, 1].slice(-towers.length);
      ord.forEach(([, i], k) => {towers[i].H = L.dijing.h * HS[k];});
      const podDone = new Set(), tallest = towers.reduce((a, t) => (t.H > a.H ? t : a));
      tallest.Yf = tallest.g + tallest.H - 28; tallest.Yc = tallest.Yf + 5.2; tallest.Yt = tallest.Yf + 10.2;   // 最高那栋顶上两层通高玻璃的复式大平层（penthouse.js、penthouse_up.js）
      // 塔楼：新模型（tools/v2/bld/b_dijing.py，一栋给五栋用，按 hu/hw/H 缩放）。最高那栋的裙楼用模型自带的（方地块正好对上），
      // 其他几栋的长地块裙楼还是程序化的（模型裙楼 dj_stone / dj_pod_glass / dj_lit 藏掉）；最高那栋藏掉 dj_ph_*，大平层那几层由 penthouse.js 自己做
      const dj = await loadBld('dijing'), DJ = {hu: 18.47, hw: 22.85, H: 251.1}, POD = new Set(['dj_stone', 'dj_pod_glass', 'dj_lit']); addWarmWindows(ctx, dj);
      for (const t of towers) {
        const {F, um, wm, hu, hw, g, H} = t, y0 = g - .3, PH = 14, isT = t === tallest;
        if (!podDone.has(t.foot)) {podDone.add(t.foot); const fF = t.F; const ring = rrect(fF, (fF.u0 + fF.u1) / 2, (fF.w0 + fF.w1) / 2, (fF.u1 - fF.u0) / 2, (fF.w1 - fF.w0) / 2, 4);
          if (t.foot !== tallest.foot) solid(ring, y0, g + PH, stoneM, 3.4, 4.6);
          if (t.foot === tallest.foot) ctx.colliders.push({p: ring, bb: [Math.min(...ring.map(q => q[0])), Math.min(...ring.map(q => q[1])), Math.max(...ring.map(q => q[0])), Math.max(...ring.map(q => q[1]))], y0: -50, y1: tallest.Yf - 2}); else collRing(ring);
          if (t.foot !== tallest.foot) solid(rrect(fF, (fF.u0 + fF.u1) / 2, (fF.w0 + fF.w1) / 2, (fF.u1 - fF.u0) / 2 + .6, (fF.w1 - fF.w0) / 2 + .6, 4.4), g + PH, g + PH + 1.2, capM, 4, 4);}          // 裙楼顶一圈白檐
        const m = dj.clone(), [cx, cz] = F.P(um, wm);
        m.position.set(cx, g, cz); m.rotation.y = Math.atan2(F.fx, F.fz); m.scale.set(hu / DJ.hu, H / DJ.H, hw / DJ.hw);
        m.traverse(o => {if (!o.isMesh) return; if (isT ? o.name.startsWith('dj_ph_') : POD.has(o.name)) o.visible = false;});
        scene.add(m); farReg(m);
      }
      {const t = tallest, [px, pz] = t.F.P(t.um, t.wm);   // 加载提速（生图建模）：大平层挪到开场后的后台任务；玩家开局就在楼边时 main.js 会先建好
        (ctx.deferBuild = ctx.deferBuild || []).push({name: '帝景苑大平层', x: px, z: pz, r: 260, run: () => {try {ctx.penthouse = makePenthouse(ctx, {F: t.F, um: t.um, wm: t.wm, hu: t.hu, hw: t.hw, R: Math.min(t.hu, t.hw) * .42, g: t.g, Yf: t.Yf, Yc: t.Yc, Yt: t.Yt});} catch (e) {console.error('大平层', e);}}});
        import('./geo_sleep.js?v=942').then(m => m.makeGeoSleep(ctx, {name: '帝景苑大平层', get: () => ctx.penthouse && ctx.scene.children.find(o => o.isGroup && o.position.y === ctx.penthouse.Yf), x: px, z: pz})).catch(e => console.error('大平层睡眠', e));   // 地编 12-11：离开 700 米、看不见时压缩释放，走近分帧还原
      }
    }
    // ---- 海岸国际酒店（鹭江道 96 号钻石海岸，现外滩美居酒店；百度街景 鹭江道开元路口）----
    // 下面四五层米黄石材格子裙楼（底层银行门面），上面一整片朝海鼓出来的弧面蓝玻璃板楼，竖向窄框分格；两头各一道米黄石材竖框通到顶，顶上收一圈压顶
    if (L.coast) {await bldPlace('coast', L.coast.g - .2); collRing(L.coast.p);}             // 新模型：tools/v2/bld/b_coast.py
    if (L.xib) {                                                                                     // 正面圆弧朝海：找最近的海岸点
      const g = L.xib; let cx = 0, cz = 0; for (const [x, z] of g.p) {cx += x; cz += z;} cx /= g.p.length; cz /= g.p.length;
      let best = 1e9, bx = cx - 1, bz = cz; for (const line of W.coast || []) for (const [x, z] of line) {const d = Math.hypot(x - cx, z - cz); if (d < best) {best = d; bx = x; bz = z;}}
      const l = Math.hypot(bx - cx, bz - cz) || 1; ovalTower(g, [(bx - cx) / l, (bz - cz) / l], 'halo');
    }
    // ---- 莱雅百货（中山路 × 思明南路东北角；维基共享资源 2019 年实景照片）----
    // 大圆弧转角，乳黄墙配白窗套、白色通高巨柱（二、三层），首层一圈店面和招牌，檐口白宝瓶栏杆；
    // 转角后面一个大白穹顶（鼓座 + 灯笼 + 尖顶），圆弧两头各一个小白穹顶；屋顶露台种了一排树
    if (L.laiya) {
      const g = L.laiya, [ax, az] = g.a, [bx, bz] = g.b, R = g.R, y0 = g.g - .2, G1 = 5.5, FH = 4.3, TOP = G1 + FH * 3;
      const loc = (s, t) => [g.c[0] + ax * s + bx * t, g.c[1] + az * s + bz * t];
      const cvs = (w, h, f) => {const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;};
      await bldPlace('laiya', g.g - .2);                                                              // 新模型：tools/v2/bld/b_laiya.py（墙、巨柱、穹顶、栏杆、屋顶树都在模型里）
      // 招牌：圆弧正中首层「莱雅百货」，思明南路那头竖一块「莱雅百货」灰底白字（新模型首层白墩凸出 0.6 米：牌子往外挪到 0.8 米）
      const sign = (txt, vert) => cvs(vert ? 128 : 512, vert ? 512 : 128, (q, W_, H_) => {q.fillStyle = vert ? '#6b6e70' : '#5b4636'; q.fillRect(0, 0, W_, H_); q.fillStyle = vert ? '#ffffff' : '#f3d58a'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `bold ${vert ? 96 : 84}px "Microsoft YaHei","SimHei",sans-serif`; if (vert) [...txt].forEach((c, k) => q.fillText(c, W_ / 2, H_ * (k + .5) / txt.length)); else q.fillText(txt, W_ / 2, H_ / 2 + 4);});
      const plane = (tex, w, h, x, y, z, ry) => {const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({map: tex, roughness: .5, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .05})); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;};
      {const th = Math.PI / 4, [x, z] = loc(R - (R + .8) * Math.cos(th), R - (R + .8) * Math.sin(th)), [cx_, cz_] = loc(R, R); plane(sign('莱雅百货', false), 7, 1.75, x, g.g + 4.05, z, Math.atan2(x - cx_, z - cz_));}
      {const [x, z] = loc(-.85, R + 4.5); plane(sign('莱雅百货', true), 2.2, 8.8, x, g.g + G1 + 5.2, z, Math.atan2(-ax, -az));}
      collRing(g.p);
      spotSet('莱雅百货', '中山路 × 思明南路 · 大圆弧转角、三个白穹顶', ...loc(-16, -16), ...loc(R * .3, R * .3));
    }
  }

  // ======== 鹭江道北段（第一码头一带；卫星图 + OSM）：裕景中心大基坑、北边在建塔楼工地（塔吊）、海边固定码头、趸船、有盖引桥、第一码头大栈桥伞棚 ========
  if (W.ljpier || L.yjsite || L.ljsite2 || L.djsite) {
    const M = (col, o = {}) => new THREE.MeshStandardMaterial({color: col, roughness: .85, ...o});
    const bbOf = p => [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))];
    const inP = (p, x, z) => {let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) {const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;} return c;};
    const shp = p => new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)));
    const flatG = (p, y) => new THREE.ShapeGeometry(shp(p)).rotateX(-Math.PI / 2).translate(0, y, 0);
    const slabG = (p, y0, y1) => new THREE.ExtrudeGeometry(shp(p), {depth: y1 - y0, bevelEnabled: false}).rotateX(-Math.PI / 2).translate(0, y0, 0);
    const beam = (x1, y1, z1, x2, y2, z2, w, h) => {const L_ = Math.hypot(x2 - x1, y2 - y1, z2 - z1), g = new THREE.BoxGeometry(w, h, L_), m = new THREE.Object3D(); m.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2); m.lookAt(x2, y2, z2); m.updateMatrix(); return g.applyMatrix4(m.matrix).toNonIndexed();};
    const add = (parts, mat, shadow = true) => {if (!parts.length) return null;
      parts = parts.map(g => g.index ? g.toNonIndexed() : g); const keep = ['position', 'normal', 'uv'].filter(a => parts.every(g => g.attributes[a]));   // 只留大家都有的属性，才能合并
      for (const g of parts) for (const a of Object.keys(g.attributes)) if (!keep.includes(a)) g.deleteAttribute(a);
      const m = new THREE.Mesh(mergeGeometries(parts), mat); m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m;};
    const cvs = (w, h, f) => {const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;};
    // 沿一圈多边形立一道墙（uv 横向按米 / uw）
    const fence = (p, y0, h, uw) => {                         // y0 可以是 (x, z) => 底高（贴地形）
      const pos = [], uv = [], Y = typeof y0 === 'function' ? y0 : () => y0; let s = 0;
      for (let i = 0; i < p.length; i++) {const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length], l = Math.hypot(x2 - x1, z2 - z1), u1 = s / uw, u2 = (s + l) / uw, a = Y(x1, z1), b = Y(x2, z2); s += l;
        pos.push(x1, a, z1, x2, b, z2, x2, b + h, z2, x1, a, z1, x2, b + h, z2, x1, a + h, z1); uv.push(u1, 0, u2, 0, u2, 1, u1, 0, u2, 1, u1, 1);}
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
    };
    const coll = p => ctx.colliders.push({p, bb: bbOf(p)});

    // ---- 工地：围挡（白板 + 蓝色底边）、黄土地面 ----
    const hoardT = cvs(256, 64, (q, w, h) => {q.fillStyle = '#eef0ee'; q.fillRect(0, 0, w, h); q.fillStyle = '#2a63a8'; q.fillRect(0, 31, w, 33); q.fillRect(0, 0, w, 3);   // 底下 1.2 米埋进地里，露出的底边是蓝的
      q.fillStyle = '#c9cfcf'; for (let x = 0; x < w; x += 64) q.fillRect(x, 3, 2, 28); q.fillStyle = '#3a7a4a'; q.fillRect(20, 10, 216, 2); q.fillRect(20, 21, 216, 2);});
    const hoardM = new THREE.MeshStandardMaterial({map: hoardT, roughness: .7, side: THREE.DoubleSide});
    const dirtM = M('#94795a', {roughness: 1}), pitM = M('#4d4236', {roughness: 1}), concM = M('#a7a49c', {roughness: .9}), steelM = M('#7c7d78', {roughness: .55, metalness: .4});
    const yel = M('#e2b322', {roughness: .5, metalness: .2}), dark = M('#2e3134', {roughness: .5});
    const site = S => {
      const p = S.p, gs = p.map(([x, z]) => ground(x, z)).sort((a, b) => a - b), gy = gs[gs.length >> 1];
      add([fence(p, (x, z) => ground(x, z) - 1.2, 3.7, 16)], hoardM, false);                // 围挡：贴地 2.5 米高
      add([flatG(p, gy + .06)], dirtM, false);                                            // 黄土地面（盖住原来的草地）
      coll(p);
      return gy;
    };
    // 挖掘机：黄车身 + 驾驶室 + 动臂
    const digger = (x, z, y, a, parts) => {
      const c = Math.cos(a), s = Math.sin(a), T = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
      const box = (w, h, d, lx, ly, lz) => new THREE.BoxGeometry(w, h, d).rotateY(a).translate(...T(lx, ly, lz));
      parts.y.push(box(2.8, 1.2, 3.2, 0, 1.5, 0), box(1.2, 1.4, 1.3, -.7, 2.7, .7));
      parts.d.push(box(3.2, .9, 4.4, 0, .45, 0));
      parts.y.push(beam(...T(.6, 2.2, 1.4), ...T(.6, 5.2, 4.8), .5, .6), beam(...T(.6, 5.2, 4.8), ...T(.6, 1.4, 7.0), .4, .5));
    };
    // 塔吊：格构塔身 + 起重臂 + 塔帽拉杆 + 平衡臂配重 + 司机室
    const latT = cvs(64, 64, (q, w, h) => {q.clearRect(0, 0, w, h); q.strokeStyle = '#e2b322'; q.lineWidth = 7; q.strokeRect(3, 3, w - 6, h - 6); q.beginPath(); q.moveTo(3, 3); q.lineTo(w - 3, h - 3); q.stroke();});
    const latM = new THREE.MeshStandardMaterial({map: latT, transparent: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .5});
    const crane = (x, z, y, H, a, jib, parts) => {
      const c = Math.cos(a), s = Math.sin(a), T = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
      const m = new THREE.BoxGeometry(2, H, 2), uv = m.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * H / 2);
      parts.l.push(m.translate(x, y + H / 2, z));
      parts.y.push(beam(...T(0, H + .9, -12), ...T(0, H + .9, jib), 1.4, 1.4), beam(...T(0, H + 1.6, 0), ...T(0, H + 7, 0), 1.2, 1.2),
                   beam(...T(0, H + 7, 0), ...T(0, H + 1.6, jib * .55), .15, .15), beam(...T(0, H + 7, 0), ...T(0, H + 1.6, -11), .15, .15));
      parts.c.push(new THREE.BoxGeometry(3, 2.6, 2.4).rotateY(a).translate(...T(0, H + .4, -10.5)));      // 配重
      parts.d.push(new THREE.BoxGeometry(1.8, 2, 2).rotateY(a).translate(...T(1.9, H + .3, 1)));           // 司机室
      parts.d.push(beam(...T(0, H + .1, jib * .7), ...T(0, H - 18, jib * .7), .06, .06));                  // 吊钩钢丝
    };
    const cp = {y: [], d: [], l: [], c: []};

    // ---- 裕景中心：整块基坑。北边圆形围护（冠梁外圈 + 内圈 + 径向撑），南边斜向钢支撑 ----
    if (L.yjsite) {
      const S = L.yjsite, gy = site(S), [rx, rz, R] = S.ring, bm = [], cn = [];
      add([flatG(S.p, gy + .09)], pitM, false);                                           // 坑底（整块）
      for (const [r, w] of [[R, 1.6], [R * .62, 1.2]]) {const n = 72; for (let k = 0; k < n; k++) {const a1 = k / n * 6.2832, a2 = (k + 1) / n * 6.2832; cn.push(beam(rx + Math.cos(a1) * r, gy + .7, rz + Math.sin(a1) * r, rx + Math.cos(a2) * r, gy + .7, rz + Math.sin(a2) * r, w, 1.2));}}
      for (let k = 0; k < 28; k++) {const a = k / 28 * 6.2832, a2 = (k + .5) / 28 * 6.2832;
        bm.push(beam(rx + Math.cos(a) * R, gy + .8, rz + Math.sin(a) * R, rx + Math.cos(a) * R * .62, gy + .8, rz + Math.sin(a) * R * .62, .8, .8));
        bm.push(beam(rx + Math.cos(a) * R * .62, gy + .8, rz + Math.sin(a) * R * .62, rx + Math.cos(a2) * R, gy + .8, rz + Math.sin(a2) * R, .6, .6));}
      // 南边：两向 45° 钢支撑，间距 9 米，按工地轮廓裁（离圆圈 2 米以外）
      const p = S.p, inS = (x, z) => inP(p, x, z) && Math.hypot(x - rx, z - rz) > R + 2;
      for (const [dx, dz] of [[.7071, .7071], [.7071, -.7071]]) for (let o = -260; o <= 260; o += 9) {
        const ox = rx - dz * o, oz = rz + 120 + dx * o; let a0 = null;
        for (let t = -200; t <= 202; t += 1.5) {
          const x = ox + dx * t, z = oz + dz * t, ok = t <= 200 && inS(x, z) && inS(x + dx * 3, z + dz * 3) && inS(x - dx * 3, z - dz * 3);
          if (ok && a0 === null) a0 = t;
          if (!ok && a0 !== null) {if (t - a0 > 6) bm.push(beam(ox + dx * a0, gy + .8, oz + dz * a0, ox + dx * (t - 1.5), gy + .8, oz + dz * (t - 1.5), .7, .7)); a0 = null;}
        }
      }
      add(cn, concM); add(bm, steelM);
      digger(rx - 12, rz + 8, gy + .1, .8, cp); digger(rx + 18, rz - 20, gy + .1, -1.9, cp); digger(-2310, -2040, gy + .1, 2.6, cp);
    }
    // ---- 北边工地：两个椭圆基坑 + 三台塔吊 ----
    if (L.ljsite2) {
      const S = L.ljsite2, gy = site(S), cn = [];
      for (const ov of S.ov || []) {
        add([flatG(ov, gy + .1)], pitM, false);
        for (let i = 0; i < ov.length; i++) {const [x1, z1] = ov[i], [x2, z2] = ov[(i + 1) % ov.length]; cn.push(beam(x1, gy + .6, z1, x2, gy + .6, z2, 1.4, 1.1));}
      }
      add(cn, concM);
      const oc = (S.ov || []).map(ov => [ov.reduce((a, q) => a + q[0], 0) / ov.length, ov.reduce((a, q) => a + q[1], 0) / ov.length]);
      if (oc[0]) crane(oc[0][0] + 6, oc[0][1] + 4, gy, 52, .9, 48, cp);
      if (oc[1]) crane(oc[1][0] - 4, oc[1][1] - 8, gy, 60, 3.3, 52, cp);
      if (oc[0] && oc[1]) crane((oc[0][0] + oc[1][0]) / 2 + 14, (oc[0][1] + oc[1][1]) / 2, gy, 46, -1.6, 44, cp);
      if (oc[0]) digger(oc[0][0] - 6, oc[0][1] - 10, gy + .1, .3, cp);
    }
    // ---- 帝景苑二期工地：围挡 + 两栋正在往上长的核心筒（顶上一圈黄色爬模平台）+ 两台塔吊 ----
    if (L.djsite) {
      const S = L.djsite, gy = site(S), p = S.p, cn = [];
      let cx = 0, cz = 0; for (const [x, z] of p) {cx += x; cz += z;} cx /= p.length; cz /= p.length;
      let a = 0, b = 0, c = 0; for (const [x, z] of p) {const dx = x - cx, dz = z - cz; a += dx * dx; b += dx * dz; c += dz * dz;} const th = .5 * Math.atan2(2 * b, a - c), ux = Math.cos(th), uz = Math.sin(th);
      const cores = [[cx + ux * 32, cz + uz * 32, 46], [cx - ux * 30, cz - uz * 30, 30]].filter(([x, z]) => inP(p, x, z));
      for (const [x, z, h] of cores) {
        cn.push(new THREE.BoxGeometry(13, h, 13).rotateY(-th).translate(x, gy + h / 2, z));
        cp.y.push(new THREE.BoxGeometry(17, 3.2, 17).rotateY(-th).translate(x, gy + h + 1.2, z));                       // 爬模平台
        crane(x - uz * 14, z + ux * 14, gy, h + 28, th + .6, 46, cp);
      }
      add(cn, concM);
    }
    add(cp.y, yel); add(cp.d, dark); add(cp.l, latM, false); add(cp.c, M('#d8d6cc'));

    // ---- 码头 ----
    const deckM = M('#a9a69e', {roughness: .9}), pileM = M('#7a7870', {roughness: .95}), hullM = M('#e7e5de', {roughness: .7}), hullD = M('#4a4f52', {roughness: .7});
    const railM = M('#f2f2ee', {roughness: .5}), roofW = M('#efeeea', {roughness: .6, side: THREE.DoubleSide});
    const dk = [], pl = [], rl = [], hl = [], hd = [], rfs = {}, srf = [];
    const railAlong = (p, y) => {
      for (let i = 0; i < p.length; i++) {const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length], l = Math.hypot(x2 - x1, z2 - z1); if (l < .5) continue;
        if (ground((x1 + x2) / 2, (z1 + z2) / 2) > .6) continue;                              // 贴着岸的边不立栏杆
        rl.push(beam(x1, y + 1.05, z1, x2, y + 1.05, z2, .09, .09), beam(x1, y + .55, z1, x2, y + .55, z2, .05, .05));
        for (let d = 0; d <= l; d += 2.4) {const t = d / l; rl.push(new THREE.BoxGeometry(.07, 1.1, .07).translate(x1 + (x2 - x1) * t, y + .55, z1 + (z2 - z1) * t));}}
    };
    const roofOver = (p, y, col) => {                       // 趸船雨棚：按最小外接矩形收一点，两排立柱 + 平顶
      let cx = 0, cz = 0; for (const [x, z] of p) {cx += x; cz += z;} cx /= p.length; cz /= p.length;
      let best = null; for (let k = 0; k < 90; k++) {const a = k / 90 * Math.PI, ux = Math.cos(a), uz = Math.sin(a); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
        for (const [x, z] of p) {const u = (x - cx) * ux + (z - cz) * uz, v = -(x - cx) * uz + (z - cz) * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);}
        if (!best || (u1 - u0) * (v1 - v0) < best.A) best = {A: (u1 - u0) * (v1 - v0), ux, uz, u0, u1, v0, v1};}
      const {ux, uz} = best, u0 = best.u0 + 1, u1 = best.u1 - 1, v0 = best.v0 + .8, v1 = best.v1 - .8, P_ = (u, v) => [cx + u * ux - v * uz, cz + u * uz + v * ux];
      (rfs[col] = rfs[col] || []).push(slabG([P_(u0, v0), P_(u1, v0), P_(u1, v1), P_(u0, v1)], y + 3.1, y + 3.4));
      const nU = Math.max(1, Math.ceil((u1 - u0) / 6));
      for (let k = 0; k <= nU; k++) for (const v of [v0 + .2, v1 - .2]) {const [x, z] = P_(u0 + (u1 - u0) * k / nU, v); rl.push(new THREE.BoxGeometry(.18, 3.1, .18).translate(x, y + 1.55, z));}
    };
    for (const d of W.ljpier || []) {
      if (d.k === 'deck' || d.k === 'pon') {
        const p = d.p, y = d.y, bb = bbOf(p);
        if (d.k === 'deck') {
          dk.push(slabG(p, y - .6, y));
          for (let x = bb[0] + 2; x < bb[2]; x += 6) for (let z = bb[1] + 2; z < bb[3]; z += 6) if (inP(p, x, z) && ground(x, z) < .6) pl.push(new THREE.CylinderGeometry(.35, .35, y + 2, 6).translate(x, y / 2 - 1.3, z));
        } else {
          hl.push(slabG(p, .4, y)); hd.push(slabG(p, -.4, .4));                                // 趸船：白色船舷 + 深色吃水线
          if (d.roof) roofOver(p, y, d.roof);
        }
        railAlong(p, y);
        srf.push({p, bb, y});
      } else if (d.k === 'gang') {                           // 有盖引桥
        const l = d.l, n = l.length; let tot = 0; const cum = [0]; for (let i = 1; i < n; i++) {tot += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); cum.push(tot);}
        const yAt = t => d.y[0] + (d.y[1] - d.y[0]) * t / tot;
        for (let i = 1; i < n; i++) {
          const [x1, z1] = l[i - 1], [x2, z2] = l[i], ya = yAt(cum[i - 1]), yb = yAt(cum[i]), L_ = Math.hypot(x2 - x1, z2 - z1);
          if (L_ < .3) continue;
          const nx = -(z2 - z1) / L_ * 1.35, nz = (x2 - x1) / L_ * 1.35;
          dk.push(beam(x1, ya - .2, z1, x2, yb - .2, z2, 2.7, .4));
          for (const sd of [-1, 1]) {
            rl.push(beam(x1 + nx * sd, ya + 1.0, z1 + nz * sd, x2 + nx * sd, yb + 1.0, z2 + nz * sd, .08, .08), beam(x1 + nx * sd, ya + .5, z1 + nz * sd, x2 + nx * sd, yb + .5, z2 + nz * sd, .05, .05));
            for (let s = 0; s <= L_; s += 3) {const t = s / L_; rl.push(new THREE.BoxGeometry(.12, 2.7, .12).translate(x1 + (x2 - x1) * t + nx * sd, ya + (yb - ya) * t + 1.35, z1 + (z2 - z1) * t + nz * sd));}
          }
          (rfs['#efeeea'] = rfs['#efeeea'] || []).push(beam(x1, ya + 2.8, z1, x2, yb + 2.8, z2, 3.3, .18));
          srf.push({seg: [x1, z1, x2, z2, ya, yb]});
        }
      }
    }
    add(dk, deckM); add(pl, pileM, false); add(rl, railM); add(hl, hullM); add(hd, hullD);
    for (const [col, parts] of Object.entries(rfs)) add(parts, col === '#efeeea' ? roofW : M(col, {roughness: .6, side: THREE.DoubleSide}));
    // 第一码头大栈桥：中线一排、桥头一列白色膜结构伞棚（四角锥膜 + 中柱 + 四根边柱）
    if (W.ljtent && W.ljtent.length) {
      const tm = [], tp = [], a = Math.atan2(-2333 + 2323, -2468 + 2390);
      for (const [x, z, s] of W.ljtent) {
        const hit = srf.find(o => o.p && x >= o.bb[0] && x <= o.bb[2] && z >= o.bb[1] && z <= o.bb[3] && inP(o.p, x, z)), y = hit ? hit.y : 3;
        tm.push(new THREE.ConeGeometry(s * .7071, s * .32, 4, 1, true).rotateY(Math.PI / 4 - a).translate(x, y + 4.2 + s * .16, z));
        tp.push(new THREE.CylinderGeometry(.14, .14, 4.4 + s * .32, 6).translate(x, y + (4.4 + s * .32) / 2, z));
        const c = Math.cos(-a), sn = Math.sin(-a);
        for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {const lx = u * s * .45, lz = v * s * .45; tp.push(new THREE.CylinderGeometry(.1, .1, 4.2, 5).translate(x + lx * c + lz * sn, y + 2.1, z - lx * sn + lz * c));}
      }
      add(tm, M('#f7f7f3', {roughness: .55, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: .04})); add(tp, railM);
    }
    // 能走上去：码头面、趸船面、引桥坡面
    ctx.surfaces.push((x, z) => {
      for (const o of srf) {
        if (o.p) {if (x >= o.bb[0] && x <= o.bb[2] && z >= o.bb[1] && z <= o.bb[3] && inP(o.p, x, z)) return o.y; continue;}
        const [x1, z1, x2, z2, ya, yb] = o.seg, dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz, t = ((x - x1) * dx + (z - z1) * dz) / l2;
        if (t < 0 || t > 1) continue;
        const px = x1 + dx * t - x, pz = z1 + dz * t - z; if (px * px + pz * pz < 1.3 * 1.3) return ya + (yb - ya) * t;
      }
      return null;
    });
    // 第一码头客运站（维基共享资源 2021 年实景照片）：两层白楼，二楼一排窗；正中三角山墙门廊（两根柱子、二楼小阳台）朝马路；
    // 屋顶立着一个个红字白底的字块：南半边「轮渡公司」，北半边「第一码头」
    if (L.dyterm) {
      const S = L.dyterm, R = pcaRect(S.p), ux = Math.cos(R.a), uz = Math.sin(R.a);
      let nx = -uz, nz = ux; if (nx < 0) {nx = -nx; nz = -nz;}                           // 正面朝东边马路
      const y0 = S.g - .3, H = 8.6, hl = R.L / 2, hw = R.Wd / 2;
      const P = (u, v, y) => [R.cx + ux * u + nx * v, y, R.cz + uz * u + nz * v];          // u 沿长边，v 往正面
      const rectOf = e => {const r = [[-hl - e, -hw - e], [hl + e, -hw - e], [hl + e, hw + e], [-hl - e, hw + e]].map(([u, v]) => {const q = P(u, v, 0); return [q[0], q[2]];});
        let A = 0; for (let i = 0; i < 4; i++) {const [x1, z1] = r[i], [x2, z2] = r[(i + 1) % 4]; A += x1 * z2 - x2 * z1;} return A > 0 ? r.reverse() : r;};   // 顺时针：墙的法线朝外
      const rect = rectOf(0);
      const whM = M('#f4f2ec', {roughness: .6});
      await bldPlace('dyterm', y0);                                                     // 新模型：tools/v2/bld/b_dyterm.py（白楼、壁柱、山墙门廊、屋顶红色字块钢架都在模型里；字块在下面贴）
      const pw = 4.5;
      // 屋顶红字块
      const chT = ch => cvs(64, 64, (q, w, h) => {q.fillStyle = '#f7f5f0'; q.fillRect(0, 0, w, h); q.strokeStyle = '#b3261e'; q.lineWidth = 4; q.strokeRect(3, 3, w - 6, h - 6);
        q.fillStyle = '#b3261e'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = 'bold 44px "Microsoft YaHei","SimHei",sans-serif'; q.fillText(ch, w / 2, h / 2 + 2);});
      const word = (txt, u0, u1) => [...txt].forEach((ch, k) => {
        const u = u0 + (u1 - u0) * (k + .5) / txt.length, [x, , z] = P(u, hw - 1.2, 0), m = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.9, .25), [whM, whM, whM, whM, new THREE.MeshStandardMaterial({map: chT(ch), roughness: .5, emissive: '#ffffff', emissiveMap: chT(ch), emissiveIntensity: .05}), whM]);
        m.position.set(x, y0 + H + 2.6, z); m.rotation.y = Math.atan2(nx, nz); m.castShadow = true; scene.add(m);
      });
      // 长边 u 的哪头是南（z 大）：「轮渡公司」放南半边，「第一码头」放北半边
      const southU = uz > 0 ? 1 : -1;
      word('轮渡公司', southU * hl * .9, southU * (pw + 1.2)); word('第一码头', -southU * (pw + 1.2), -southU * hl * .9);
      coll(rect);
    }
    spotSet('第一码头', '鹭江道北头 · 栈桥白色伞棚 · 趸船', -2372, -2318, -2470, -2336);
  }

  // ======== 西海域跨海高压线（卫星图 + 2009 年鹭江道拍的照片）：东渡岸边、海沧猴屿、海沧那边沙洲上三座红白相间的格构大跨越塔，导线一路往西跨海 ========
  // 塔位从卫星图量（塔影 180 米左右，照片里拿猴屿的宽度比出来约 135 米高）；海沧那座在地图边外，沙洲上
  {
    const TW = [[-2149, -2944, 130], [-3424, -2833, 135], [-4656, -2762, 120]];
    const cvsP = (w, h, f) => {const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;};
    const latT = col => cvsP(64, 64, (q, w, h) => {q.clearRect(0, 0, w, h); q.strokeStyle = col; q.lineWidth = 6; q.strokeRect(3, 3, w - 6, h - 6); q.lineWidth = 4; q.beginPath(); q.moveTo(3, 3); q.lineTo(w - 3, h - 3); q.moveTo(w - 3, 3); q.lineTo(3, h - 3); q.stroke();});
    const latM = col => new THREE.MeshStandardMaterial({map: latT(col), transparent: true, alphaTest: .35, side: THREE.DoubleSide, roughness: .6});
    const redM = latM('#c8302a'), whtM = latM('#f2f0ea'), conc = new THREE.MeshStandardMaterial({color: '#a9a69c', roughness: .9});
    const parts = {r: [], w: [], c: []}, attach = [], lights = [];
    // 一段四棱台格构：y0→y1，半宽 a→b，每面贴一张交叉斜撑的贴图（按高度重复）
    const frustum = (cx, cz, ang, y0, y1, a, b, arr) => {
      const c = Math.cos(ang), s = Math.sin(ang), P = (u, v, y) => [cx + u * c - v * s, y, cz + u * s + v * c];
      const pos = [], uv = [], rep = Math.max(1, Math.round((y1 - y0) / (a + b)));
      for (const [u1, v1, u2, v2] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) {
        const A = P(u1 * a, v1 * a, y0), B = P(u2 * a, v2 * a, y0), C = P(u2 * b, v2 * b, y1), D = P(u1 * b, v1 * b, y1);
        pos.push(...A, ...B, ...C, ...A, ...C, ...D); uv.push(0, 0, 1, 0, 1, rep, 0, 0, 1, rep, 0, rep);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); arr.push(g);
    };
    const arm = (cx, cz, ang, y, L, arr) => {             // 横担：一根格构长箱（垂直于线路方向）
      const g = new THREE.BoxGeometry(2.2, 2.6, L * 2), uvA = g.attributes.uv; for (let i = 0; i < uvA.count; i++) uvA.setX(i, uvA.getX(i) * Math.max(1, Math.round(L / 2.5)));
      g.rotateY(-ang).translate(cx, y, cz); arr.push(g.toNonIndexed());
    };
    TW.forEach(([x, z, H], i) => {
      const nb = TW[Math.min(i + 1, TW.length - 1)], pb = TW[Math.max(i - 1, 0)], lineAng = Math.atan2(nb[1] - pb[1], nb[0] - pb[0]);   // 线路方向
      const ang = lineAng, y0 = Math.max(ground(x, z), 1.0) - .3;
      const hw = [H * .09, H * .062, H * .04, H * .026, H * .019, H * .016, H * .014, H * .012, H * .011, H * .009];
      const ys = [0, .12, .25, .38, .5, .6, .7, .78, .86, .93].map(f => y0 + f * H);
      for (let k = 0; k < ys.length - 1; k++) frustum(x, z, ang, ys[k], ys[k + 1], hw[k], hw[k + 1], k % 2 ? parts.w : parts.r);
      frustum(x, z, ang, ys[ys.length - 1], y0 + H, hw[hw.length - 1], .3, parts.r);                              // 塔尖
      // 两层横担（垂直于线路）：下层长、上层短；端头挂导线
      const px = -Math.sin(ang), pz = Math.cos(ang);
      for (const [f, L] of [[.78, H * .13], [.88, H * .1]]) {
        const y = y0 + f * H; arm(x, z, ang, y, L, f < .8 ? parts.w : parts.r);
        for (const sd of [-1, 1]) {const ex = x + px * L * sd * .95, ez = z + pz * L * sd * .95; attach.push([i, ex, y - 4.5, ez]); parts.c.push(new THREE.CylinderGeometry(.25, .25, 4.5, 5).translate(ex, y - 2.25, ez).toNonIndexed());}
      }
      attach.push([i, x, y0 + H, z]);                                                                         // 塔顶地线
      lights.push([x, y0 + H + .6, z], [x + px * H * .13, y0 + .78 * H + 1.6, z + pz * H * .13], [x - px * H * .13, y0 + .78 * H + 1.6, z - pz * H * .13]);
      // 四个塔脚的混凝土基础；海里那座下面补一块沙洲
      const c = Math.cos(ang), s = Math.sin(ang);
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {const lx = x + (u * c - v * s) * hw[0], lz = z + (u * s + v * c) * hw[0]; parts.c.push(new THREE.BoxGeometry(3.2, 2.4, 3.2).translate(lx, y0 + .6, lz).toNonIndexed());
        if (ground(lx, lz) > .45) ctx.colliders.push({p: [[lx - 1.6, lz - 1.6], [lx + 1.6, lz - 1.6], [lx + 1.6, lz + 1.6], [lx - 1.6, lz + 1.6]], bb: [lx - 1.6, lz - 1.6, lx + 1.6, lz + 1.6]});}
      if (ground(x, z) < .2) {
        const sand = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(48, 2.6, 36).rotateY(-.4).translate(x, -.6, z), new THREE.MeshStandardMaterial({color: '#bfae8a', roughness: 1}));
        sand.receiveShadow = true; scene.add(sand);
      }
    });
    const mk = (arr, m) => {if (!arr.length) return; const me = new THREE.Mesh(mergeGeometries(arr.map(g => {for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g;})), m); me.castShadow = true; scene.add(me);};
    mk(parts.r, redM); mk(parts.w, whtM); mk(parts.c, conc);
    // 导线：相邻两塔同一挂点之间一条悬链线（垂度 = 档距 4%）
    const wp = [];
    for (let i = 0; i + 1 < TW.length; i++) {
      const A = attach.filter(a => a[0] === i), B = attach.filter(a => a[0] === i + 1);
      A.forEach((a, k) => {
        const b = B[k]; if (!b) return;
        const bb = b;                                                     // 各塔横担方向一致，挂点一一对应
        const span = Math.hypot(bb[1] - a[1], bb[3] - a[3]), sag = span * .04, N = 40;
        for (let t = 0; t < N; t++) {const f = (u) => [a[1] + (bb[1] - a[1]) * u, a[2] + (bb[2] - a[2]) * u - sag * 4 * u * (1 - u), a[3] + (bb[3] - a[3]) * u]; wp.push(...f(t / N), ...f((t + 1) / N));}
      });
    }
    {const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({color: '#3a3d40', transparent: true, opacity: .75})));}
    // 航空障碍灯：夜里一闪一闪的红灯
    {const lm = new THREE.MeshBasicMaterial({color: '#ff3020'}), g = mergeGeometries(lights.map(([x, y, z]) => new THREE.SphereGeometry(.7, 8, 6).translate(x, y, z)));
      const me = new THREE.Mesh(g, lm); me.visible = false; scene.add(me);
      if (ctx.onTod) ctx.onTod.push(t => {me.visible = t.night > .3 && (performance.now() % 1500) < 700;});}
  }

  // ======== 钟鼓索道（虎园路植物园西门下站 → 越过钟鼓山 → 南普陀后山上站；OSM 两头站房 + 卫星图）：能坐 ========
  // 全长约 1000 米，82 个半开放双人吊厢（携程 / 去哪儿介绍）；站房是白色钢架屋顶（卫星图）；中间的支架按地形自动立
  {
    const fresh = !new URLSearchParams(location.search).has('oldrope');
    const A = [-50, -1307], B = [9.0, -414.0];
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, nx = -uz, nz = ux;
    const RO = 2.4, HANG = 3.4;                                        // 上下行两根索各离中线 2.4 米；吊厢地板在索下 3.4 米
    const fpMax = (cx, cz) => {let m = -1e9; for (let a = -11; a <= 11; a += 1) for (let b = -5.5; b <= 5.5; b += 1) m = Math.max(m, ground(cx + ux * a + nx * b, cz + uz * a + nz * b)); return m;};
    const floorA = fpMax(...A) + .4, floorB = fpMax(...B) + .4;        // 站台面
    const stepUp = fresh ? .16 : .8, ropeA = floorA + stepUp + HANG, ropeB = floorB + stepUp + HANG;      // 进站时吊厢地板和站台齐平
    // 支架：索离地不到 12 米就在最低处加一座支架（索高 = 地面 + 17 米），直到全线都够
    const sup = [[0, ropeA], [1, ropeB]], sag = (span, s) => span * .012 * 4 * s * (1 - s);
    const ropeY = t => {
      if (fresh) {
        if (t <= sup[0][0]) return ropeA;
        if (t >= sup.at(-1)[0]) return ropeB;
      }
      for (let i = 0; i + 1 < sup.length; i++) {const [t0, y0] = sup[i], [t1, y1] = sup[i + 1]; if (t >= t0 && t <= t1) {const s = (t - t0) / (t1 - t0); return y0 + (y1 - y0) * s - sag((t1 - t0) * L, s);}} return ropeA;};
    const gAt = t => Math.max(ground(A[0] + ux * t * L + nx * RO, A[1] + uz * t * L + nz * RO), ground(A[0] + ux * t * L - nx * RO, A[1] + uz * t * L - nz * RO));
    for (let it = 0; it < 14; it++) {
      let worst = null;
      for (let t = .02; t < .98; t += .004) {const need = Math.min(10, Math.min(t, 1 - t) * L * .12 - 1), c = ropeY(t) - HANG - 1.6 - gAt(t) - need; if (c < 0 && (!worst || c < worst[1])) worst = [t, c];}   // 离站越近要求的净空越小（出站时索慢慢抬起来）
      if (!worst) break;
      sup.push([worst[0], gAt(worst[0]) + Math.min(17, 4 + Math.min(worst[0], 1 - worst[0]) * L * .15) + HANG]); sup.sort((a, b) => a[0] - b[0]);
    }
    if (fresh) {
      towers(sup,ropeY,L);
      sup[0][0]=10.95/L; sup[sup.length-1][0]=1-10.95/L; // 站顶内两段走平，吊杆从站牌下方经过
    }
    const P3 = (t, side) => [A[0] + ux * t * L + nx * RO * side, ropeY(t), A[1] + uz * t * L + nz * RO * side];
    const M_ = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, roughness: .7, ...o});
    const steel = M_('#9aa1a6', {metalness: .5, roughness: .45}), white = M_('#f1f1ec', {roughness: .5}), conc = M_('#b0aca2', {roughness: .95});
    const bars = (arr, p, q, w, h) => {const Lb = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), g = new THREE.BoxGeometry(w, h, Lb), o = new THREE.Object3D(); o.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); o.lookAt(q[0], q[1], q[2]); o.updateMatrix(); arr.push(g.applyMatrix4(o.matrix).toNonIndexed());};
    const merge = (arr, m, sh = true) => {if (!arr.length) return; const me = new THREE.Mesh(mergeGeometries(arr.map(g => {g = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(g.attributes)) if (!['position', 'normal'].includes(a)) g.deleteAttribute(a); return g;})), m); me.castShadow = sh; me.receiveShadow = true; scene.add(me);};
    const yawL = Math.atan2(ux, uz);
    // ---- 支架：钢管单柱 + 横担 + 两头托索轮组 ----
    const tw = [], cc = [];
    for (const [t, y] of sup.slice(1, -1)) {
      const x = A[0] + ux * t * L, z = A[1] + uz * t * L, g0 = Math.min(ground(x, z), gAt(t)) - .5;
      if (fresh) support(scene,x,z,y,g0,yawL);
      tw.push(new THREE.CylinderGeometry(.36, .5, y + .6 - g0, 10).translate(x, (y + .6 + g0) / 2, z));
      bars(tw, [x - nx * (RO + .8), y + .9, z - nz * (RO + .8)], [x + nx * (RO + .8), y + .9, z + nz * (RO + .8)], .55, .6);
      if (!fresh) for (const sd of [-1, 1]) bars(tw, [x + nx * RO * sd - ux * 1.6, y + .25, z + nz * RO * sd - uz * 1.6], [x + nx * RO * sd + ux * 1.6, y + .25, z + nz * RO * sd + uz * 1.6], .3, .45);
      if (!fresh) for (let k = 0; k < Math.floor((y - g0) / 3); k++) bars(tw, [x + ux * .5, g0 + k * 3, z + uz * .5], [x + ux * .5, g0 + k * 3 + .05, z + uz * .5 + .001], .6, .06);   // 爬梯横档
      cc.push(new THREE.BoxGeometry(2.2, 1.2, 2.2).translate(x, g0 + .6, z));
      ctx.colliders.push({p: [[x - 1.1, z - 1.1], [x + 1.1, z - 1.1], [x + 1.1, z + 1.1], [x - 1.1, z + 1.1]], bb: [x - 1.1, z - 1.1, x + 1.1, z + 1.1]});
    }
    merge(tw, steel); merge(cc, conc);
    // ---- 两根钢索（细长箱子串起来）----
    {const rp = []; for (const sd of [-1, 1]) {let prev = P3(fresh ? -8.5/L : 0, sd); for (let k = 1; k <= 240; k++) {const q = P3(fresh ? ((L+17)*k/240-8.5)/L : k / 240, sd); bars(rp, prev, q, .07, .07); prev = q;}} merge(rp, M_('#3b3e41', {metalness: .6, roughness: .4}), false);}
    // ---- 站房：混凝土站台 + 白色钢架屋顶（卫星图：三道白色门式架）+ 尽头的迂回轮 ----
    const stations = [];
    for (const [C, fl, ry, out] of [[A, floorA, ropeA, -1], [B, floorB, ropeB, 1]]) {
      const sp = [], wp = [], [cx, cz] = C, P = (a, b, y) => [cx + ux * a + nx * b, y, cz + uz * a + nz * b], lo = Math.min(ground(cx, cz), fl) - 3;
      {const g = new THREE.BoxGeometry(11, fl - lo, 22).rotateY(yawL).translate(cx, (fl + lo) / 2, cz); sp.push(g);}            // 站台
      for (const a of [-9, -3, 3, 9]) for (const b of [-5, 5]) {const [x, , z] = P(a, b, 0); wp.push(new THREE.BoxGeometry(.35, ry + 2.2 - fl, .35).translate(x, (ry + 2.2 + fl) / 2, z));
        ctx.colliders.push({p: [[x - .3, z - .3], [x + .3, z - .3], [x + .3, z + .3], [x - .3, z + .3]], bb: [x - .3, z - .3, x + .3, z + .3], y0: fl - 1, y1: ry + 3});}
      for (const a of [-9, -3, 3, 9]) {bars(wp, P(a, -5.6, ry + 2.2), P(a, 0, ry + 3.6), .4, .5); bars(wp, P(a, 5.6, ry + 2.2), P(a, 0, ry + 3.6), .4, .5);}   // 门式架
      bars(wp, P(-10, 0, ry + 3.6), P(10, 0, ry + 3.6), .4, .4);
      if (!fresh) {const rf = []; for (const sd of [-1, 1]) {const a = P(-10.5, 0, ry + 3.75), b = P(10.5, 0, ry + 3.75), c = P(10.5, 6 * sd, ry + 2.35), d = P(-10.5, 6 * sd, ry + 2.35); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); rf.push(g);}
        const me = new THREE.Mesh(mergeGeometries(rf), M_('#e8ebec', {side: THREE.DoubleSide, roughness: .5, transparent: true, opacity: .92})); me.castShadow = true; scene.add(me);}
      // 迂回轮（站房外头那端，水平大轮）+ 机房小屋
      const [wx, , wz] = P(out * 8.5, 0, 0);
      wp.push(new THREE.CylinderGeometry(RO + .2, RO + .2, .35, 28, 1, true).translate(wx, ry + .1, wz), new THREE.CylinderGeometry(.5, .5, 1.2, 10).translate(wx, ry + .6, wz));
      for (let k = 0; k < 6; k++) {const a = k / 6 * Math.PI; bars(wp, [wx + Math.cos(a) * RO, ry + .1, wz + Math.sin(a) * RO], [wx - Math.cos(a) * RO, ry + .1, wz - Math.sin(a) * RO], .12, .12);}
      if (fresh) {
        stationDetail(scene,cx,cz,fl,ry,yawL,out);
        const p = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{const [x,,z]=P(out*7.51+a*1.71,b*1.1,fl);return [x,z];});
        ctx.colliders.push({p,bb:[Math.min(...p.map(a=>a[0])),Math.min(...p.map(a=>a[1])),Math.max(...p.map(a=>a[0])),Math.max(...p.map(a=>a[1]))],y0:fl-1,y1:fl+3.2});
      } else {const [hx, , hz] = P(out * 8, 0, 0); sp.push(new THREE.BoxGeometry(6, 3.2, 5).rotateY(yawL).translate(hx, fl + 1.6, hz));}
      merge(sp, conc); merge(wp, white);
      const st = {cx,cz,fl,ry,out};buildCableStop(ctx,st,yawL);
      stations.push(st);
    }
    // 站牌「钟鼓索道」（北站朝虎园路那面）
    if (!fresh) {const c = document.createElement('canvas'); c.width = 512; c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#1f5e8c'; q.fillRect(0, 0, 512, 128); q.fillStyle = '#fff'; q.font = 'bold 82px "Microsoft YaHei","SimHei",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('钟鼓索道', 256, 68);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const S0 = stations[0];
      for (const k of [0, 1]) {const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.75), new THREE.MeshStandardMaterial({map: t, roughness: .5}));   // 正反两面各一块，从哪边看都不反字
        m.position.set(S0.cx - ux * (11.2 + k * .05), S0.ry + 1.6, S0.cz - uz * (11.2 + k * .05)); m.rotation.y = Math.atan2(-ux, -uz) + k * Math.PI; scene.add(m);}}
    // ---- 吊厢：82 个，绕一整圈（上行索 → 南站迂回轮 → 下行索 → 北站迂回轮）----
    const LR = L + (fresh ? 17 : -17), Lc = Math.PI * RO, LOOP = 2 * LR + 2 * Lc, NC = 82;
    const tA = (fresh ? -8.5 : 8.5) / L, tB = 1 - tA;                               // 两头迂回轮在线路上的位置
    const pose = s => {                                                // 一圈上的位置 → [x, y, z, 朝向]
      s = ((s % LOOP) + LOOP) % LOOP;
      if (s < LR) {const t = tA + (tB - tA) * s / LR; const [x, y, z] = P3(t, 1); return [x, y, z, yawL, 0];}
      s -= LR;
      if (s < Lc) {const a = s / RO, [cx, cy, cz] = P3(tB, 0); return [cx + (nx * Math.cos(a) + ux * Math.sin(a)) * RO, cy, cz + (nz * Math.cos(a) + uz * Math.sin(a)) * RO, yawL + a + (fresh ? 0 : Math.PI / 2), 1];}
      s -= Lc;
      if (s < LR) {const t = tB - (tB - tA) * s / LR; const [x, y, z] = P3(t, -1); return [x, y, z, yawL + Math.PI, 0];}
      s -= LR;
      {const a = s / RO, [cx, cy, cz] = P3(tA, 0); return [cx + (-nx * Math.cos(a) - ux * Math.sin(a)) * RO, cy, cz + (-nz * Math.cos(a) - uz * Math.sin(a)) * RO, yawL + Math.PI + a + (fresh ? 0 : Math.PI / 2), 2];}
    };
    // 吊厢模型（局部：地板在 y=0，吊杆往上 HANG 米接到索上；朝 +z 走）
    let iBody, iRoof, iHang;
    const baskets = fresh ? makeBaskets(scene,NC,HANG) : null;
    if (!fresh) {
    const body = [], roof = [], hang = [];
    body.push(new THREE.BoxGeometry(1.5, .12, 1.25).translate(0, .06, 0));                           // 地板
    body.push(new THREE.BoxGeometry(1.5, .75, .08).translate(0, .45, -.6), new THREE.BoxGeometry(1.5, .75, .08).translate(0, .45, .6));   // 前后半截挡板
    body.push(new THREE.BoxGeometry(.08, .75, 1.25).translate(-.72, .45, 0), new THREE.BoxGeometry(.08, .75, 1.25).translate(.72, .45, 0));
    body.push(new THREE.BoxGeometry(1.3, .1, .4).translate(0, .5, -.35), new THREE.BoxGeometry(1.3, .1, .4).translate(0, .5, .35));   // 两张对坐的座位
    for (const [x, z] of [[-.7, -.58], [.7, -.58], [.7, .58], [-.7, .58]]) hang.push(new THREE.CylinderGeometry(.035, .035, 1.3, 5).translate(x, 1.45, z));
    roof.push(new THREE.BoxGeometry(1.7, .14, 1.45).translate(0, 2.15, 0));
    hang.push(new THREE.CylinderGeometry(.06, .06, HANG - 2.2, 6).translate(0, 2.2 + (HANG - 2.2) / 2, 0), new THREE.BoxGeometry(.25, .3, .6).translate(0, HANG + .1, 0));
    const mk = (arr, m) => {const g = mergeGeometries(arr.map(g => {g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g;})); const im = new THREE.InstancedMesh(g, m, NC); im.castShadow = true; im.frustumCulled = false; scene.add(im); return im;};
    iBody = mk(body, M_('#ffffff', {roughness: .55})), iRoof = mk(roof, M_('#f4f2ea', {roughness: .5})), iHang = mk(hang, steel);
    const cols = ['#d8432e', '#f0b323', '#2f7fc1', '#3e9a4d'];                                         // 颜色没找到实拍，先用四色轮换
    for (let k = 0; k < NC; k++) iBody.setColorAt(k, new THREE.Color(cols[k % 4]));
    }
    const o = new THREE.Object3D(), spacing = LOOP / NC;
    let clockS = 0, ride = null, wantF = false;
    const cabinAt = k => {const p = pose(clockS + k * spacing); return {x: p[0], y: p[1] - HANG, z: p[2], yaw: p[3], seg: p[4], s: ((clockS + k * spacing) % LOOP + LOOP) % LOOP};};
    // 提示条
    const hint = document.createElement('div'); hint.className = 'panel xhint'; hint.style.display = 'none';                // 样式在 ui.css
    document.body.appendChild(hint);
    let shift = false;
    addEventListener('keydown', e => {if (e.code === 'KeyF') wantF = true; if (e.key === 'Shift') shift = true;});
    addEventListener('keyup', e => {if (e.key === 'Shift') shift = false;});
    // ---- 售票窗口：用 game.js 的通用售票窗口（和轮渡同一个），单程 / 往返（游戏内价格，没核实实际票价），上一次缆车用一程 ----
    const PRICE = {one: 40, round: 80};
    const tk = {get open() {return !!(ctx.ticketUI && ctx.ticketUI.isOpen && ctx.ticketUI.key === 'cable');}};
    function openTk(i) {
      ctx.ticketUI && ctx.ticketUI.open({title: '钟鼓索道', sub: i === 0 ? '虎园路下站 → 南站（翻过钟鼓山）' : '南站 → 虎园路下站', one: PRICE.one, round: PRICE.round, key: 'cable', note: '游戏内单程和往返票 · 到站自动下车', after: '沿金色扶手上站台，在黄框按 F 检票'});
    }
    function closeTk() {ctx.ticketUI && ctx.ticketUI.close();}
    addEventListener('blur',()=>{shift=false;wantF=false;});
    let speedK = 1, planted = false;
    (ctx.onFrame = ctx.onFrame || []).push(dt => {
      speedK = ride && shift ? 8 : 1;
      clockS += dt * 2.2 * speedK;
      if (fresh && ride && ctx.getMode() !== 'walk' && !ctx.photo?.on) {ride = null; hint.style.display = 'none'; shift = false;}
      if (baskets) {
        if (!planted && ctx.camBlocked) {planted=true;hillside(ctx,A,ux,uz,L,ropeY);}
        for (let k=0;k<NC;k++) {
          const c=cabinAt(k);
          o.position.set(c.x,c.y,c.z);o.rotation.set(0,c.yaw,0);o.updateMatrix();
          baskets.set(k,o,ctx.camera);
          if (ride?.k===k && ctx.getMode()==='walk') ctx.camera.position.set(c.x-.16*Math.sin(c.yaw),c.y+1.282,c.z-.16*Math.cos(c.yaw));
        }
        baskets.flush();return;
      }                                                                    // 2.2 米/秒
      for (let k = 0; k < NC; k++) {const c = cabinAt(k); o.position.set(c.x, c.y, c.z); o.rotation.set(0, c.yaw, 0); o.updateMatrix(); iBody.setMatrixAt(k, o.matrix); iRoof.setMatrixAt(k, o.matrix); iHang.setMatrixAt(k, o.matrix);}
      iBody.instanceMatrix.needsUpdate = iRoof.instanceMatrix.needsUpdate = iHang.instanceMatrix.needsUpdate = true;
    });
    (ctx.onWalk = ctx.onWalk || []).push((P, dt) => {
      if (ride) {
        const c = cabinAt(ride.k);
        P.x = c.x; P.z = c.z; P.y = c.y - .45; if (fresh) {P.air=false; P.vy=0; P.land=0;}                                                        // 坐着：眼睛离地板 1.2 米
        // 到对面站的迂回轮就下车
        if (c.seg === ride.endSeg) {const S = stations[ride.to], nm = ride.to === 0 ? '钟鼓索道 · 北站' : '钟鼓索道 · 南站'; P.x = S.exit[0]; P.z = S.exit[2]; P.y = S.fl; P.yaw = yawL + (ride.to ? Math.PI : 0) + Math.PI / 2;ride = null; hint.style.display = 'none'; wantF = false; ctx.emit && ctx.emit('cable');   // 到站才算坐完一趟（和轮渡一致）
          const t = document.querySelector('#toast'); if (t) {t.querySelector('.a').textContent = nm; t.querySelector('.b').textContent = '到站下车'; t.style.opacity = 1; setTimeout(() => t.style.opacity = 0, 2500);}}
        else {hint.textContent = '坐缆车中 · 按住 Shift 快进 · 到站自动下车'; hint.style.display = 'block';}
        wantF = false; return;
      }
      let near = -1;
      stations.forEach((S,i)=>{if(Math.hypot(P.x-S.cx,P.z-S.cz)<29)near=i;});
      if (near < 0) {hint.style.display = 'none'; wantF = false; if (tk.open) closeTk(); return;}
      const W_ = ctx.wallet, left = W_ ? (W_.tickets.cable || 0) : 1;
      if (tk.open) {hint.style.display = 'none'; wantF = false; return;}
      const st=stations[near], [x,z]=st.local(P.x,P.z);
      const windowHere=Math.abs(x+10.5)<1.88 && z>-20.4 && z< -17.64 && Math.abs(P.y-st.booth[1])<.6;
      const gate=Math.abs(x+4.26)<.87&&Math.abs(z)<1.38&&Math.abs(P.y-st.fl)<.52;
      if (!windowHere&&!gate) {
        wantF=false;
        if (x< -16.55||x> -3.4||z< -23||z>3.2||Math.abs(x+12.96)<1.7&&z> -17.6) {hint.style.display='none';return;}
        hint.style.display='block';hint.textContent= left>0?'沿金色扶手到乘车处，在黄框内按 F 检票':'到入口内侧的售票窗口，按 F 买票';return;
      }
      hint.textContent = windowHere ? (left>0?'已有 '+left+' 程票 · 沿金色扶手前往乘车处':'按 F 购票 · 钟鼓索道售票窗口') :
        left>0?'按 F 检票上车 · 往'+(near===0?'南站':'虎园路站')+' · 剩 '+left+' 程':'未购票 · 请到入口售票窗口';
      hint.style.display = 'block';
      if(windowHere||!left){if(wantF&&windowHere&&!left)openTk(near);wantF=false;return;}
      if (wantF) {
        wantF = false;
        if (W_ && !W_.useTicket('cable')) return;
        // 上离这一站出发口最近、正要出发的那个吊厢（北站上上行索，南站上下行索）
        const s0 = (near === 0 ? 0 : LR + Lc) + (fresh ? 7.5 : 0); let best = 0, bd = 1e9;
        for (let k = 0; k < NC; k++) {const s = cabinAt(k).s, d = ((s0 - s) % LOOP + LOOP) % LOOP; if (d < bd) {bd = d; best = k;}}
        clockS += bd;                                                                                 // 等车的时间直接跳过：车刚好到站台
        if (fresh) {P.yaw = yawL + (near ? Math.PI : 0); P.pitch = -.105;}
        ride = {k: best, to: 1 - near, endSeg: near === 0 ? 1 : 2};
      }
    });
    ctx.spots.push({name:'钟鼓索道',sub:'虎园路站 · 进门到窗口购票，沿金色扶手前往乘车处',x:stations[0].entry[0],z:stations[0].entry[2],yaw:yawL+Math.PI/2});
    ctx._cable = {sup, L, stations, cabinAt, get ride() {return ride;}, openTk, closeTk, tk, PRICE};
  }

  // ======== 厦门绿发新时代广场（原厦门国际中心，339.88 米；维基共享资源实景照片，Gensler 设计）========
  // 方塔切角，浅蓝反光玻璃竖向分格；四个切角是一条条白色竖鳍；顶下三十米朝海一面一个方形空中开口（里面两根红柱、底下红色阳台），
  // 开口左边的角上一段深蓝凹槽；平顶
  if (L.lvfa) {
    // 新模型：tools/v2/bld/b_lvfa.py（切角方塔、白竖鳍、空中开口 + 红柱红阳台、左侧深蓝带、挑高门厅）。c / face 按 pcaRect 的宽面朝海重算，在 assets/bld/lvfa.json
    const S = L.lvfa, R = pcaRect(S.p), r = await bldPlace('lvfa', S.g - .5);
    const hl = 26.3, hw = 16.13, ch = 4, ring = [[-hl + ch, -hw], [hl - ch, -hw], [hl, -hw + ch], [hl, hw - ch], [hl - ch, hw], [-hl + ch, hw], [-hl, hw - ch], [-hl, -hw + ch]].map(([u, v]) => r.P(u, -v));
    ctx.colliders.push({p: ring, bb: [Math.min(...ring.map(q => q[0])), Math.min(...ring.map(q => q[1])), Math.max(...ring.map(q => q[0])), Math.max(...ring.map(q => q[1]))]});
    spotSet('绿发中心', '厦门绿发新时代广场 · 339.88 米 · 福建最高楼', R.cx - 230, R.cz + 330, R.cx, R.cz);
  }

  // ======== 第七批：海峡大剧院、筼筜书院 ========
  if (L.theatre) {
    const g = L.theatre, r = await put('theatre', g.c[0], g.c[1], g.face, 110, 90, 0, false, true);
    r.coll(-101, 101, -81, 81); glowNight(r.m, .4);
    const [sx, sz] = r.P(0, 150);
    spotSet('海峡大剧院', '翘角大屋盖 · 白色柱廊', sx, sz, g.c[0], g.c[1]);
  }
  if (L.shuyuan) {
    const g = L.shuyuan, r = await put('shuyuan', g.c[0], g.c[1], g.face, 25, 24, 0);
    r.coll(-14, 14, -20, -13); r.coll(-15, 15, 9, 21); r.coll(-22, -17, -13, 7); r.coll(17, 22, -13, 7);
    textOn(r, '筼筜书院', 0, 4.0, 22.47, 5.2, .9, '#e7c46a', 'bold 200px "STKaiti","KaiTi","楷体",serif', false, true);
    const [sx, sz] = r.P(0, 38);
    spotSet('筼筜书院', '闽南式书院', sx, sz, g.c[0], g.c[1]);
  }

  // ======== 精修：日光岩、郑成功像（照维基共享资源实景照片重做的模型）========
  if (L.riguang) {
    let [px, pz] = L.riguang, ph = -1;
    for (let dx = -60; dx <= 60; dx += 5) for (let dz = -60; dz <= 60; dz += 5) {const h = ground(L.riguang[0] + dx, L.riguang[1] + dz); if (h > ph) {ph = h; px = L.riguang[0] + dx; pz = L.riguang[1] + dz;}}
    const r = await put('riguang', px, pz, .4, 18, 14, 0, false, true);
    const ring = []; for (let k = 0; k < 14; k++) {const a = k / 14 * 6.283; ring.push([px + Math.cos(a) * 15, pz + Math.sin(a) * 12]);}
    ctx.colliders.push({p: ring, bb: [px - 15, pz - 12, px + 15, pz + 12]});
    spotSet('日光岩', '鼓浪屿最高处 · 巨石顶上观景台', px + 42, pz + 12, px, pz);
  }
  if (L.zcg) {
    const [bx, bz] = L.zcg, face = Math.PI / 2;
    const r = await put('koxinga', bx, bz, face, 14, 12, 0, false, true);
    r.m.position.y = Math.max(ground(bx, bz), .4) - .5;                                       // 按礁石正中的地面高度放（最低那角在海里，会整块沉下去）
    const ring = []; for (let k = 0; k < 12; k++) {const a = k / 12 * 6.283; ring.push([bx + Math.cos(a) * 14, bz + Math.sin(a) * 12]);}
    ctx.colliders.push({p: ring, bb: [bx - 14, bz - 12, bx + 14, bz + 12]});
    let sx = bx - 40, sz = bz;
    for (let k = 0; k < 16; k++) {const a = face + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8; const x = bx + Math.sin(a) * 42, z = bz + Math.cos(a) * 42; if (ground(x, z) > .8) {sx = x; sz = z; break;}}
    spotSet('郑成功塑像', '鼓浪屿 · 皓月园覆鼎岩', sx, sz, bx, bz);
  }

  if (terr.length) {const t = new THREE.Mesh(mergeGeometries(terr.map(g => g.index ? g.toNonIndexed() : g)), stone); t.receiveShadow = t.castShadow = true; scene.add(t);}
}

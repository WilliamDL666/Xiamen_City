import {typedBlocks} from './typed_blocks.js?v=1012';
import {classicHarbour,quietHours} from './harbour_lights.js?v=1012';
import {paintSurface} from './anime.js?v=1012';
// ---------- 普通居民楼换成 Blender 模型（assets/bld/res_*.glb，tools/v2/bld/b_res_rXX.py 生成；规矩见 tools/v2/bld/README_居民楼.md）----------
// 城里的普通楼原来是 city.js 按 OSM 占地拉出来的体块。这里给近处的楼挑一种居民楼模型套上去：
//   · 按楼型（low / mid / res / old / villa）、占地长宽、高度挑最合适的模型和变体，缩放到占地大小（缩放超出范围的不套，还用原来的体块）
//   · 近处（HIR 米内）用精模，再远到 city.js 的模型圈用低模（*_lo.glb，make_lo.py 减面），更远的块还是原来的体块楼
//   · 每个模型烘成两份几何（不透明 + 暖光面合一份用 aLit 区分 / 玻璃），顶点色带材质颜色，全城按模型实例化（一种模型两次绘制）
// 接口：pick(bd) 这栋楼套不套（套的话返回方案并缓存在 bd.__rb）；add(c) / remove(c) 块进出模型圈；update(cam) 每次 city.update 调
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// 地编（2026-12-02，用户：「我的房屋颜色要跟现实一样，不要给我粉粉绿绿的」，长期规则）：模型里粉、绿、蓝、黄这类糖果色的墙面件，烘顶点色时换成厦门实景楼色
//   （白、米白、浅灰、浅米黄瓷砖为主，砖红、深色的窗框栏杆、白色、灰色、玻璃、暖光面不动）；按材质名哈希挑，同一种件全城一致
const REALC = ['#ecebe5', '#e6e0d3', '#dfd2b6', '#d6c39e', '#cbb68f', '#c8bba5', '#bdbbb5', '#b8846c', '#e5dccb', '#b5aa98'];   // 第二版：白、米白约两成，米黄、土黄、灰褐、灰、砖红
const realCol = m => {const c = m.color; if (m.userData.glass || m.userData.lit) return c; const h = {}; c.getHSL(h);
  if (h.s < .22 || h.l < .3) return c;                                                   // 白、灰、深色件
  if ((h.h < .045 || h.h > .96) && h.l < .5) return c.clone().lerp(c.clone().setHSL(h.h, Math.min(h.s, .45), h.l), 1);   // 砖红：只压一点饱和度
  let k = 0; for (const ch of (m.name || '') + c.getHexString()) k = (k * 31 + ch.charCodeAt(0)) >>> 0;
  return new c.constructor(REALC[k % REALC.length]);};

export function makeResBld(ctx, {STY, ground, skip}) {
  const {THREE, scene, GL} = ctx;
  const OLDSHADOW = /[?&]oldshadow\b/.test(location.search), HIR = 110, FAR = 300;            // 精模半径（米）；FAR 米外换远景版（*_lo2.glb，make_lo.py -- 1100 _lo2，玻璃并进不透明那份，一种模型一次绘制）——生图建模 2026-11-30 降面数（原来精模 160 米、没有远景档）
  const V = ['res_r01', 'res_r01_b', 'res_r01_c', 'res_r01_d', 'res_r01_e', 'res_r01_f', 'res_r02', 'res_r02_b', 'res_r02_c', 'res_r02_d', 'res_r03', 'res_r03_b', 'res_r03_c',
    'res_r04', 'res_r04_b', 'res_r04_c', 'res_r05', 'res_r05_b', 'res_r05_c', 'res_r06', 'res_r06_b', 'res_r06_c', 'res_r06_d', 'res_r06_e', 'res_r06_f', 'res_r07', 'res_r08', 'res_r09'];
  // 楼型 → 候选模型（条件：楼高 h 在范围里）。_d/_e/_f 是为城里的低层楼加的 2–4 层矮款
  const CAND = {
    low: [['res_r06_d', 7, 15], ['res_r06_e', 7, 15], ['res_r06_f', 5, 12], ['res_r01_d', 9, 15], ['res_r01_e', 9, 15], ['res_r01_f', 7, 12], ['res_r02_d', 7, 12],
      ['res_r06', 12, 21], ['res_r06_b', 12, 23], ['res_r06_c', 12, 23], ['res_r01_b', 12, 20], ['res_r02_b', 10, 16], ['res_r03_b', 16, 26], ['res_r07', 3, 7.5], ['res_r08', 9, 16]],
    mid: [['res_r01', 16, 25], ['res_r01_c', 18, 27], ['res_r02', 13, 19], ['res_r02_c', 11, 16], ['res_r03', 22, 34], ['res_r03_c', 19, 30], ['res_r04_b', 28, 42], ['res_r04_c', 33, 46]],
    res: [['res_r04', 42, 60], ['res_r04_c', 34, 48], ['res_r05', 80, 110], ['res_r05_b', 62, 90], ['res_r05_c', 88, 120]],
    old: [['res_r08', 8, 18], ['res_r03_b', 16, 26], ['res_r06_d', 7, 15], ['res_r06_f', 5, 12], ['res_r06_b', 12, 22], ['res_r01_f', 7, 12], ['res_r07', 3, 7.5]],
    villa: [['res_r09', 5, 12], ['res_r08', 9, 16]],
  };
  // 檐口高度（楼高 h 对的是它，不是屋顶最高点）：坡顶、山花、屋顶构架另算；其余平顶楼减掉屋顶上的棚子水箱
  const EAVE = {res_r07: 4.2, res_r08: 12.4, res_r09: 8.2};
  const eave = (v, H) => EAVE[v] ?? (v.startsWith('res_r04') ? H - 5.5 : v.startsWith('res_r05') ? H - 6 : H - 3);
  const GARDEN = /^(bush|bush2|flower|lawn|leaf|path|trunk)_r09/;     // 别墅的花园不要（城里的占地只有房子）
  const M = {}, ready = {v: false};
  const typed = typedBlocks(THREE, M);
  const matO = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .62, metalness: 0});
  const matG = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .14, metalness: .22, envMapIntensity: .9, emissive: '#ffd9a0', emissiveIntensity: 0});
  const matL = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .7, emissive: '#ffd9a0', emissiveIntensity: 0});
  for (const m of [matO, matG, matL]) m.userData.toy = true;
  // 生图建模（性能，2026-11-30）：暖光面（阳台灯、门厅灯）合进不透明几何，顶点属性 aLit=1 的地方夜里自己发暖光，一种模型少一次绘制
  const uLit = {value: 0}, LITC = new THREE.Color('#ffd9a0');
  matO.onBeforeCompile = sh => {
    sh.uniforms.uLitE = uLit; sh.uniforms.uLitC = {value: LITC};
    sh.vertexShader = 'attribute float aLit;\nvarying float vLit;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vLit = aLit;');
    // 玻璃按分户灯光计算，门厅才叠加常亮暖光。旧开关沿用原着色。
    const glow = typed && !classicHarbour ? 'step(.9, vLit)' : 'vLit';
    sh.fragmentShader = 'uniform float uLitE;\nuniform vec3 uLitC;\nvarying float vLit;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += uLitC * (uLitE * ' + glow + ');');
  };
  matO.customProgramCacheKey = () => 'resbld-lit';
  ctx.onTod && ctx.onTod.push(t => {matG.emissiveIntensity = .3 * t.night; matL.emissiveIntensity = .9 * t.night; uLit.value = .9 * t.night;});

  if(!classicHarbour)for(const m of [matG,matO]){
    const before=m.onBeforeCompile,oldKey=m.customProgramCacheKey();
    const glazing=m===matG;
    m.customProgramCacheKey=()=>oldKey+':residence-colour';
    m.onBeforeCompile=function(sh,r){
      before.call(this,sh,r);
      sh.uniforms.uWindowHour=quietHours;
      sh.uniforms.uWindowNight=ctx.U.uNight;
      sh.vertexShader='varying vec3 vFlatCell;\n'+sh.vertexShader.replace('#include <color_vertex>',`
        #include <color_vertex>
        float home=fract(dot(instanceMatrix[3].xz,vec2(.1493,.317)));
        vFlatCell=vec3(position.x+position.z,position.y,home);
        ${glazing?'':`
          vec3 stucco=mix(vec3(.72,.852,.997),vec3(1.102,.869,.653),home);
          stucco=mix(stucco,vec3(.933,.574,.469),step(.792,home));
          float surround=smoothstep(.182,.4,color.r)*step(abs(color.r-color.b),.31);
          vColor.xyz*=mix(vec3(1.),stucco,surround*(1.-aLit));
        `}
      `);
      sh.fragmentShader='varying vec3 vFlatCell;uniform float uWindowNight,uWindowHour;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        ${typed && !glazing ? `
        if(abs(vLit-.33333)<.005 && uWindowNight<.99) {
          vec3 skyRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
          float horizon=smoothstep(-.45,.16,skyRay.y);
          float band=.5+.5*cos(14.*skyRay.x+6.*skyRay.z+4.*skyRay.y);
          float tint=fract(floor(vFlatCell.y*.31)*.618+vFlatCell.z);
          totalEmissiveRadiance+=mix(vec3(.002,.009,.016),vec3(.07,.19,.25),horizon)
            *(.42+.38*band+.2*tint)*(1.-uWindowNight);
        }` : ''}
        if(uWindowNight>.01${glazing?'':'&&abs(vLit-.33333)<.005'}){
          vec2 suite=vFlatCell.xy/vec2(3.4,3.19);
          float home=vFlatCell.z;
          float unit=fract(dot(floor(suite),vec2(.714,.349))+home*1.719);
          float openWindow=1.-smoothstep(.205,.507,unit-.158*home+.236*uWindowHour);
          vec3 bulb=mix(vec3(1.113,.537,.184),vec3(.44,.77,.975),step(.67,fract(home+unit*.56)));
          float blind=.61+.39*smoothstep(.08,.864,fract(suite.y));
          totalEmissiveRadiance=(vec3(.016,.054,.122)+bulb*openWindow*blind)*uWindowNight;
        }
      `);
    };
  }
  paintSurface(ctx, matG, 'glass');
  paintSurface(ctx, matO, 'block');
  // 一个 glb → {O, G, L} 三份合并好的几何（模型坐标：原点占地中心、正面朝 +Z），R09 只留房子
  const bake = (root, clip, oneDraw = false) => {
    root.updateMatrixWorld(true);
    const parts = {O: [], G: [], L: [], G1: []};
    let keep = null;
    // 房子范围（b_res_r09.py：Blender X -8~6、Y -3.5~7.5 → three z -7.5~3.5），正面（+z）留出外廊和台阶
    if (clip) keep = new THREE.Box3(new THREE.Vector3(-8.9, -1, -8.3), new THREE.Vector3(6.9, 99, 6.6));
    root.traverse(o => {
      if (!o.isMesh || (clip && GARDEN.test(o.name))) return;
      let g = o.geometry.clone().applyMatrix4(o.matrixWorld); g = g.index ? g.toNonIndexed() : g;
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      if (keep) {                                                         // 房子范围以外的三角形（围墙、门楼、花园）丢掉
        const P = g.attributes.position, N = g.attributes.normal, keepP = [], keepN = [];
        for (let i = 0; i < P.count; i += 3) {const cx = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, cz = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3;
          if (cx < keep.min.x || cx > keep.max.x || cz < keep.min.z || cz > keep.max.z) continue;
          for (let j = 0; j < 3; j++) {keepP.push(P.getX(i + j), P.getY(i + j), P.getZ(i + j)); keepN.push(N.getX(i + j), N.getY(i + j), N.getZ(i + j));}}
        if (!keepP.length) return;
        g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(keepP, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(keepN, 3));
      }
      const m = o.material, c = realCol(m), n = g.attributes.position.count, col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;}
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      parts[m.userData.glass ? (oneDraw ? 'G1' : 'G') : m.userData.lit ? 'L' : 'O'].push(g);
    });
    // 暖光面并进不透明那份：aLit 0 / 1 区分（matO 着色器里夜里发光）
    for (const k of ['O', 'L', 'G1']) for (const g of parts[k]) g.setAttribute('aLit', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k === 'L' ? 1 : k === 'G1' ? 1 / 3 : 0), 1));   // 远景版玻璃：夜里亮度照 matG（0.3 / 0.9）
    parts.O.push(...parts.L, ...parts.G1); parts.L = []; parts.G1 = [];
    const out = {};
    for (const k of ['O', 'G', 'L']) out[k] = parts[k].length ? mergeGeometries(parts[k]) : null;
    return out;
  };
  const load = n => GL.loadAsync(`../assets/bld/${n}.glb?v=1012`).then(g => g.scene);
  (async () => {
    const loading = typed?.load();
    await Promise.all(V.map(async v => {
      const [hi, lo, lo2] = await Promise.all([load(v), load(v + '_lo'), load(v + '_lo2')]);
      const H = bake(hi, v === 'res_r09'), Lw = bake(lo, v === 'res_r09'), Fw = bake(lo2, v === 'res_r09', true);
      const bb = new THREE.Box3(); for (const g of Object.values(H)) if (g) {g.computeBoundingBox(); bb.union(g.boundingBox);}
      M[v] = {hi: H, lo: Lw, far: Fw, W: (bb.max.x - bb.min.x) * .92, D: (bb.max.z - bb.min.z) * .92, H: bb.max.y, cx: (bb.min.x + bb.max.x) / 2, cz: (bb.min.z + bb.max.z) / 2};
    })).catch(e => console.warn('部分原住宅模型未加载，使用已有模型和立面', e));
    await loading;
    ready.v = true; dirty = true;
    console.log('居民楼模型', Object.keys(M).length);
  })().catch(e => console.error('居民楼模型', e));

  // ---- 每栋楼挑模型 ----
  const hsh = (a, b) => {const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s);};
  const obb = p => {   // 最小外接矩形：{cx, cz, ux, uz, L(沿 u), W(沿 v), fill}
    let A = 0; for (let i = 0; i < p.length; i++) {const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; A += x1 * z2 - x2 * z1;} A = Math.abs(A) / 2;
    let best = null;
    for (let i = 0; i < p.length; i++) {
      const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, bz - az); if (l < .3) continue;
      const ux = (bx - ax) / l, uz = (bz - az) / l; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (const [x, z] of p) {const u = (x - ax) * ux + (z - az) * uz, v = -(x - ax) * uz + (z - az) * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);}
      const a = (u1 - u0) * (v1 - v0); if (!best || a < best.a) best = {a, ux, uz, L: u1 - u0, W: v1 - v0, cx: ax + ux * (u0 + u1) / 2 - uz * (v0 + v1) / 2, cz: az + uz * (u0 + u1) / 2 + ux * (v0 + v1) / 2};
    }
    if (best) best.fill = A / best.a; return best;
  };
  // bd.__why：没套上的原因（type 楼型不套 / shape 不方 / slope 坡太陡 / size 尺寸对不上），调试用
  function pick(bd) {
    if (bd.__rb !== undefined) return bd.__rb;
    bd.__rb = null;
    if (!ready.v) {bd.__rb = undefined; return null;}
    const st = STY[bd.s], cand = CAND[st];
    const classified = bd.__kind && typed?.state.enabled;
    if ((!classified && !cand) || st === 'temple' || st === 'xmu' || bd.hl || bd.rb || bd.pr || (bd.r && st !== 'villa') || (skip && skip(bd))) {bd.__why = 'type'; return null;}
    const R = obb(bd.p); if (!R || R.fill < .82) {bd.__why = 'shape'; return null;}
    let gHi = -1e9, gMn = 1e9; for (const [x, z] of bd.p) {const q = ground(x, z); gHi = Math.max(gHi, q); gMn = Math.min(gMn, q);}
    if (gHi - gMn > 1.6) {bd.__why = 'slope'; return null;}                                   // 坡太陡：还是体块（体块会往下砌墙）
    // 正面：临街那条边（bd.f），没有就取最长边；模型 X 沿正面，+Z 朝外
    let fe = (bd.f && bd.f.length) ? bd.f[0] : (bd.__front??-1);
    if (fe < 0) {let Lm = 0; for (let i = 0; i < bd.p.length; i++) {const [ax, az] = bd.p[i], [bx, bz] = bd.p[(i + 1) % bd.p.length], l = Math.hypot(bx - ax, bz - az); if (l > Lm) {Lm = l; fe = i;}}}
    const [ax, az] = bd.p[fe], [bx, bz] = bd.p[(fe + 1) % bd.p.length], el = Math.hypot(bx - ax, bz - az) || 1, ex = (bx - ax) / el, ez = (bz - az) / el;
    const alongU = Math.abs(ex * R.ux + ez * R.uz) > .7071;
    const fw = alongU ? R.L : R.W, dp = alongU ? R.W : R.L;
    let nx = alongU ? -R.uz : R.ux, nz = alongU ? R.ux : R.uz;          // 垂直正面的轴
    if (((ax + bx) / 2 - R.cx) * nx + ((az + bz) / 2 - R.cz) * nz < 0) {nx = -nx; nz = -nz;}
    if (classified) {
      const o = typed.choose(bd, R, nx, nz, fw, dp);
      if (!o) {bd.__why = 'size'; return null;}
      const g = bd.g + Math.min(12, Math.max(0, gHi - bd.g - .05));
      const mat = new THREE.Matrix4().compose(new THREE.Vector3(R.cx, g - .05, R.cz),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(o.nx, o.nz)),
        new THREE.Vector3(o.sx, o.sy, o.sz));
      return bd.__rb = {v: o.v, m: mat, x: R.cx, z: R.cz};
    }
    const smin = st === 'villa' || st === 'old' ? .5 : .6;              // 鼓浪屿、老城的小洋楼很多只有 7–9 米见方，允许多缩一点
    let best = null; const opts = [];
    for (const [v, h0, h1] of cand) {
      const m = M[v]; if (!m || bd.h < h0 || bd.h > h1) continue;
      const sx = fw / m.W, sz = dp / m.D, sy = bd.h / eave(v, m.H);
      if (sx < smin || sx > 1.6 || sz < smin || sz > 1.6 || sy < .7 || sy > 1.4) continue;
      const sc = Math.abs(Math.log(sx)) + Math.abs(Math.log(sz)) + 1.5 * Math.abs(Math.log(sy));
      opts.push({v, sx, sy, sz, sc}); if (!best || sc < best.sc) best = opts[opts.length - 1];
    }
    if (!best) {bd.__why = 'size'; return null;}
    const ok = opts.filter(o => o.sc < best.sc + .3), o = ok[Math.floor(hsh((bd.__row??bd.k) * 97, 3.3) * ok.length) % ok.length];
    const g = bd.g + Math.min(12, Math.max(0, gHi - bd.g - .05)), th = Math.atan2(nx, nz), m = M[o.v];
    // 模型包围盒中心对到占地中心
    const c = Math.cos(th), s = Math.sin(th), ox = m.cx * o.sx, oz = m.cz * o.sz;
    const mat = new THREE.Matrix4().compose(new THREE.Vector3(R.cx - (ox * c + oz * s), g - .05, R.cz - (-ox * s + oz * c)), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), th), new THREE.Vector3(o.sx, o.sy, o.sz));
    return bd.__rb = {v: o.v, m: mat, x: R.cx, z: R.cz};
  }

  // ---- 实例池：每个模型 × 精/低 × 三份几何 一个 InstancedMesh ----
  const pools = new Map(), active = new Set(), SHP = new Set();
  // three 画阴影时按主镜头的图层挑东西，没法只给阴影看，所以包一层：画阴影前把低模影子打开、画完再藏起来
  if (!OLDSHADOW && ctx.renderer && !ctx.renderer.shadowMap.__rbShadow) {const sm = ctx.renderer.shadowMap, r0 = sm.render; sm.__rbShadow = true;
    sm.render = function (...a) {for (const m of SHP) m.visible = m.count > 0; try {return r0.apply(this, a);} finally {for (const m of SHP) m.visible = false;}};}
  let dirty = false, lastX = 1e9, lastZ = 1e9, lastHigh = false;
  const pool = (v, lod) => {
    const key = v + lod; let p = pools.get(key); if (p) return p;
    p = {meshes: [], cap: 0}; pools.set(key, p); return p;
  };
  const ensure = (p, v, lod, n) => {
    if (n <= p.cap) return;
    for (const m of p.meshes) {scene.remove(m); m.dispose(); SHP.delete(m);}
    p.cap = Math.max(16, Math.ceil(n * 1.5)); p.meshes = [];
    const G = M[v][lod];
    for (const [k, mat] of [['O', matO], ['G', matG], ['L', matL]]) {
      if (!G[k]) continue;
      const im = new THREE.InstancedMesh(G[k], mat, p.cap); im.count = 0; im.visible = false; im.frustumCulled = true;
      im.castShadow = lod === 'hi' && OLDSHADOW; im.receiveShadow = true; scene.add(im); p.meshes.push(im);
    }
    // 地编 12-18（总策划：阴影那一遍省一点）：精模的影子用同一栋的低模画（面数少几倍，影子形状一样）。这份平时藏着，只在画阴影那一下打开（见下面 SHP）。?oldshadow 退回精模投影
    if (lod === 'hi' && !OLDSHADOW) for (const k of ['O', 'L', 'G']) {const g = M[v].lo?.[k]; if (!g) continue;
      const im = new THREE.InstancedMesh(g, matO, p.cap); im.count = 0; im.visible = false; im.frustumCulled = true; im.castShadow = true; im.receiveShadow = false; im.userData.shadowOnly = true; SHP.add(im); scene.add(im); p.meshes.push(im);}
  };
  function rebuild(cx, cz, high = false) {   // high：视点在高处（楼上室内、飞行俯瞰），近处的楼也都用低模（生图建模 · 室内卡顿优化）
    const lists = new Map();
    for (const c of active) for (const bd of c.d.b) {
      const r = bd.__rb; if (!r || bd.__hd) continue;
      const d = Math.hypot(r.x - cx, r.z - cz), lod = d > FAR ? 'far' : !high && d < HIR ? 'hi' : 'lo', key = r.v + lod;
      let l = lists.get(key); if (!l) lists.set(key, l = {v: r.v, lod, a: []}); l.a.push(r.m);
    }
    for (const [key, p] of pools) if (!lists.has(key)) for (const m of p.meshes) {m.count = 0; m.visible = false;}   // 生图建模（性能）：实例数 0 的池子不画（frustumCulled 关着，不藏的话空池子也算一次绘制）
    for (const [key, l] of lists) {
      const p = pool(l.v, l.lod); ensure(p, l.v, l.lod, l.a.length);
      for (const im of p.meshes) {l.a.forEach((m, i) => im.setMatrixAt(i, m)); im.count = l.a.length; im.visible = im.count > 0 && !im.userData.shadowOnly; im.instanceMatrix.needsUpdate = true;
        im.computeBoundingSphere(); im.frustumCulled = true;}   // 按实例算包围球、打开视锥剔除（原来关着，背后的楼也画；阴影那一遍按光源视锥剔除）
    }
  }
  return {
    get ready() {return ready.v;},
    pick, typed: typed?.state,
    async classify(c,d) {
      if (typed) {await typed.mapping; typed.bind(c.i + '_' + c.j, d.b);}
    },
    add(c) {active.add(c); dirty = true;},
    remove(c) {if (active.delete(c)) dirty = true;},
    update(cam) {
      if (!ready.v) return;
      const high = (cam.y || 0) > 80;
      if (dirty || high !== lastHigh || Math.hypot(cam.x - lastX, cam.z - lastZ) > 25) {dirty = false; lastX = cam.x; lastZ = cam.z; lastHigh = high; rebuild(cam.x, cam.z, high);}
    },
    dims() {const o = {}; for (const [k, m] of Object.entries(M)) o[k] = [m.W, m.D, m.H].map(v => +v.toFixed(1)); return o;},
    stats() {let n = 0, t = 0; for (const p of pools.values()) for (const m of p.meshes) {if (!m.visible || m.userData.shadowOnly) continue; n += m.count; t += m.count * (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;} return {inst: n, tris: Math.round(t), active: active.size};},
  };
}

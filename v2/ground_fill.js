// 全图灰地面（地编 2026-12-18，任务书 docs/任务书_1218_全图灰地面.md 第一节）
// 原来路、人行道、步道、绿地、水、楼都没盖到的地方画一层默认灰。现在离线分好类（tools/v2/ground_class.py）：
//   草：data/g/块.json 里的多边形，画进地块贴图的绿地通道，一直铺到路缘脚下；没存的就是铺装：浅色石板，错缝
// 不加网格、不加绘制次数，多读一个小文件。算过的地块才换，没算的照旧。?oldground 看原来的
import {tuftGeo, tuftMat, shrubGeo, leafMat} from './path_kit.js?v=1012';
import {onXianchang} from './curb_clear.js?v=1012';
const BLK = 4, CH = 256;
export async function groundFill(ctx) {
  if (/[?&]oldground\b/.test(location.search)) return null;
  const L = await fetch('data/g/index.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).catch(() => null); if (!L) return null;
  const have = new Set(L), file = new Map(), done = new Set();
  const P = new Map(), plant = ctx && !/[?&]oldtuft\b/.test(location.search) ? scatter(ctx, P) : null;
  const ZT = ctx && await zones(ctx);
  return {done,
    plant(i, j, d) {if (plant && done.has(i + '_' + j)) {P.set(i + '_' + j, d); plant.dirty = true;}},   // 地块数据到了：记下草地多边形，草丛灌木在镜头附近现算
    async load(i, j) {                                                       // 地块加载时一起读；返回 {g 草的多边形, t 楼间补的树}，没算过返回 null
      const k = Math.floor(i / BLK) + '_' + Math.floor(j / BLK); if (!have.has(k)) return null;
      if (!file.has(k)) file.set(k, fetch(`data/g/${k}.json`, {cache: 'no-cache'}).then(r => r.ok ? r.json() : {}).catch(() => ({})));
      const q = (await file.get(k))[i + '_' + j]; if (!q) return null; done.add(i + '_' + j);
      const x0 = i * CH, z0 = j * CH, pts = r => {const o = []; for (let n = 0; n < r.length; n += 2) o.push([x0 + r[n] / 10, z0 + r[n + 1] / 10]); return o;}, t = [];
      for (let n = 0; n < q.t.length; n += 4) t.push([x0 + q.t[n] / 10, z0 + q.t[n + 1] / 10, q.t[n + 2], q.t[n + 3] / 100]);
      return {g: q.g.map(p => p.map(pts)), t};
    },
    // 地面着色器：接在 path_kit.js edgeShader 后面（借它的收边、石板花纹、夜里的中性灯色）
    shader(s, i, j, n) {
      let k = 0; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (done.has((i + a) + '_' + (j + b))) k++;
      if (!k) return; s.uniforms.uGnd.value = 1; if (ZT) s.uniforms.tGZ.value = ZT(i, j, n);
    },
  };
}
// 分区小贴图（地编 12-18，用户定铺全图）：tools/v2/ground_zones.py 出的 data/g_zones.json。r = 0 普通铺装，0.5 城中村和老城的浅色水泥地，1 港口厂区工地军事铁路鼓浪屿不铺（保持原样）
//   只给碰到分区的地块网格画一张（每 256 米 128 像素，最大 512，单通道），其余不绑；最多留 160 张，实测约 5 MB
async function zones(ctx) {
  const Z = await fetch('data/g_zones.json?v=1012', {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).catch(() => null); if (!Z) return null;
  const {THREE} = ctx, L = [], cache = new Map();
  for (const [k, col] of [['c', '#808080'], ['x', '#ffffff']]) for (const p of Z[k] || []) {
    const r = p[0]; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let n = 0; n < r.length; n += 2) {x0 = Math.min(x0, r[n]); x1 = Math.max(x1, r[n]); z0 = Math.min(z0, r[n + 1]); z1 = Math.max(z1, r[n + 1]);}
    L.push({p, col, bb: [x0, z0, x1, z1]});}
  return (i, j, n) => {
    const k = i + '_' + j + '_' + n; if (cache.has(k)) {const v = cache.get(k); cache.delete(k); cache.set(k, v); return v;}
    const X0 = i * CH, Z0 = j * CH, S = n * CH, hit = L.filter(q => q.bb[0] < X0 + S && q.bb[2] > X0 && q.bb[1] < Z0 + S && q.bb[3] > Z0); let t = null;
    if (hit.length) {
      const res = Math.min(512, 128 * n), c = document.createElement('canvas'); c.width = c.height = res; const g = c.getContext('2d'), s = res / S;
      g.fillStyle = '#000'; g.fillRect(0, 0, res, res);
      for (const q of hit) {g.fillStyle = q.col; g.beginPath(); for (const r of q.p) {for (let m = 0; m < r.length; m += 2) {const x = (r[m] - X0) * s, z = (r[m + 1] - Z0) * s; m ? g.lineTo(x, z) : g.moveTo(x, z);} g.closePath();} g.fill('evenodd');}
      const px = g.getImageData(0, 0, res, res).data, u8 = new Uint8Array(res * res); for (let m = 0; m < u8.length; m++) u8[m] = px[m * 4];   // 只留一个通道，显存是 RGBA 的四分之一
      t = new THREE.DataTexture(u8, res, res, THREE.RedFormat); t.needsUpdate = true; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    }
    cache.set(k, t); if (cache.size > 160) {const [k0, v0] = cache.entries().next().value; v0?.dispose(); cache.delete(k0);}
    let b = 0; for (const v of cache.values()) if (v) b += v.image.width ** 2; ctx._gz = {n: cache.size, MB: +(b / 1048576).toFixed(1)}; return t;
  };
}
// 铺装和收边的那几句（没分类的地块 uGnd = 0，结果和原来一样）
export function groundGLSL(s) {
  s.uniforms.uGnd = {value: 0}; s.uniforms.tGZ = {value: null};
  s.fragmentShader = 'uniform sampler2D tGZ;\n' + s.fragmentShader;
  const rep = (a, b) => {if (!s.fragmentShader.includes(a)) throw Error('groundGLSL：地面着色器里找不到「' + a.slice(0, 40) + '」'); s.fragmentShader = s.fragmentShader.replace(a, b);};
  rep('vec3 c=mix(base,green,max(hill,0.));', `if(uGnd>.5){vec2 f=fwidth(p);float t=smoothstep(.25,.9,max(f.x,f.y)),r=floor(p.y/.6),o=mod(r,2.)*.5,h=pkH(vec2(floor((p.x+o)/1.),r));
  vec3 g=mix(vec3(.545,.525,.48),vec3(.50,.495,.475),smoothstep(.35,.65,broad))*mix(.93+.13*h,1.,t);g=mix(g,g*vec3(.86,.87,.9),step(.86,h)*(1.-t));
  float zr=texture2D(tGZ,(vW.xz-uChunk.xy)/uChunk.z).r+(n2(vW.xz*.9)-.5)*.12,zx=smoothstep(.8,.9,zr),zc=smoothstep(.3,.42,zr)*(1.-zx);
  vec2 q4=floor(p/3.6);float hc=pkH(q4),bl=n2(vW.xz*.35);
  vec3 cm=mix(vec3(.60,.59,.56),vec3(.555,.55,.53),bl)*(.96+.06*hc)*(1.-.22*max(pkJ(p.x,3.6,.01,f.x),pkJ(p.y,3.6,.01,f.y))*(1.-t));
  vec3 pv=mix(g*(1.-.3*max(pkJ(p.y,.6,.012,f.y),pkJ(p.x+o,1.,.012,f.x))),cm,zc);base=mix(pv,base,zx);}
 vec3 c=mix(base,green,max(hill,0.));`);
  // 草边：贴图里草地边上一圈 0.35 米只有 0.4（city.js lawnIn），满值的才是草，两条边都切成一个屏幕像素宽的硬边；远处（一个像素盖住好几格）退回原来的软边
  if (!/[?&]oldcurb\b/.test(location.search)) rep('s1=mix(o1,s1,pkM);s2.r=mix(o2,s2.r,pkM);}', `s1=mix(o1,s1,pkM);s2.r=mix(o2,s2.r,pkM);}
 if(uGnd>.5){float w=max(fwidth(gO1.b),.002),rg=(n2(vW.xz*2.3)-.5)*.08;s1.b=mix(clamp((gO1.b-.62-rg)/w+.5,0.,1.)*mix(.784,1.,smoothstep(.86,.97,gO1.b)),gO1.b,smoothstep(.35,.9,w));}`);
  // 路缘：机动车道、步道挨着草或铺装的那条边压一道浅色石边；草和铺装之间也有一道
  rep('c=mix(c,as,a);', `c=mix(c,as,a);
 if(uGnd>.5){vec3 w=fwidth(gO1);float w2=fwidth(gO2),e=1.-smoothstep(.06,.4,gO1.g);
  float k=pkB(gO1.r,w.r)*e;k=max(k,pkB(gO2,w2)*e*(1.-a));k=max(k,${/[?&]oldcurb\b/.test(location.search) ? 'pkB(gO1.b,w.b)' : 'smoothstep(.16-w.b*.5,.16+w.b*.5,gO1.b)*(1.-smoothstep(.62-w.b*.5,.62+w.b*.5,gO1.b))*(1.-smoothstep(.25,.7,w.b))'}*(1.-a)*(1.-fo)*(1.-sw)*(1.-max(hill,0.)));
  c=mix(c,vec3(.63,.61,.565),k*.9);}`);
}

// 草丛、小花、灌木（地编 12-18，总策划：「草地太平太空，加草丛、矮灌木，按距离显示」）：
//   只算镜头 80 米内的地块，点不存盘也不长期留（最多留 20 块）；镜头走 8 米以上才重排一次实例。草丛 36 米外缩没，灌木 80 米外不画
//   一共 3 次绘制，都不投影：镜头附近约 5 万个三角形，镜头每走 8 米重排一次约 1 毫秒
const RT = 36, RS = 80;
function scatter(ctx, P) {
  const {THREE, scene, ground} = ctx, cache = new Map(), N = [9000, 900, 2600];
  const ims = [[tuftGeo(THREE), tuftMat(ctx)], [tuftGeo(THREE, true), tuftMat(ctx)], [shrubGeo(THREE, 13), leafMat(ctx, {color: '#4a8a3a', bloom: ['#ffd0e0', .1]})]].map(([g, m], k) => {const im = new THREE.InstancedMesh(g, m, N[k]); im.count = 0; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.name = ['院子草丛', '院子小花', '院子灌木'][k]; scene.add(im); return im;});
  const o = new THREE.Object3D(), col = new THREE.Color(), PET = ['#ffffff', '#ffe27a', '#ff9fc0'];
  const S = {dirty: true, x: 1e9, z: 1e9, t: 0};
  // 地编 12-18（总策划：移动时卡）：一块地块的点要算几十毫秒，改成分帧算：每帧最多花 2.5 毫秒，镜头 RS+120 米内没算的块按远近排队先算好，算完再重排实例。?oldfillsync 退回一次算完
  const SYNC = /[?&]oldfillsync\b/.test(location.search), pend = new Map(), PRE = RS + 120;
  (ctx.onFrame ||= []).push(dt => {
    const c = ctx.camera.position;
    if (!SYNC) {
      const i0 = Math.floor((c.x - PRE) / CH), i1 = Math.floor((c.x + PRE) / CH), j0 = Math.floor((c.z - PRE) / CH), j1 = Math.floor((c.z + PRE) / CH);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {const k = i + '_' + j; if (P.has(k) && !cache.has(k) && !pend.has(k)) pend.set(k, ptsGen(k));}
      const t0 = performance.now();
      while (pend.size && performance.now() - t0 < 2.5) {
        let bk = null, bd = 1e18; for (const k of pend.keys()) {const [i, j] = k.split('_').map(Number), d = ((i + .5) * CH - c.x) ** 2 + ((j + .5) * CH - c.z) ** 2; if (d < bd) {bd = d; bk = k;}}
        if (bd > (PRE + CH) ** 2) {pend.delete(bk); continue;}   // 镜头走远了，不算了
        if (pend.get(bk).next().done) {pend.delete(bk); S.dirty = true;}
      }
    }
    S.t -= dt; if (S.t > 0) return; S.t = .4; if (!S.dirty && Math.hypot(c.x - S.x, c.z - S.z) < 8) return; S.dirty = false; S.x = c.x; S.z = c.z; build(c);});
  function pts(k) {const g = ptsGen(k); let r; do r = g.next(); while (!r.done); return r.value;}
  function* ptsGen(k) {   // 一块地块里的点：[x, z, 大小, 种类 0 草 1 花 2 灌木]；每算一行、一圈让一次，分帧用
    if (cache.has(k)) {const v = cache.get(k); cache.delete(k); cache.set(k, v); return v;}
    const d = P.get(k), [i, j] = k.split('_').map(Number), x0 = i * CH, z0 = j * CH, A = [], B = [], out = [];
    // 各多边形独立保留内洞。多栋楼、人行道和广场交叠处取并集，不能做异或。
    const add=(L,polys)=>{for(const p of polys||[]){
      if(L===A){for(const r of p)if(r.length>2)L.push(r);continue;}
      let lo=Infinity,hi=-Infinity;
      for(const ring of p)for(const [x,z] of ring){lo=Math.min(lo,z);hi=Math.max(hi,z);}
      L.push({p,lo,hi});
    }};
    add(A, d.lawn); for (const g of ['park', 'grass']) add(A, d.green?.[g]); add(B, d.car); add(B, d.side); add(B, d.foot); add(B,d.green?.pitch); add(B,d.green?.track); add(B, (d.water || []).map(w => w[1])); add(B, (d.b || []).map(b => [b.p || b[0]]));
    for (const pl of ctx.plazas || []) if (pl.bb[2] > x0 && pl.bb[0] < x0 + CH && pl.bb[3] > z0 && pl.bb[1] < z0 + CH) add(B, [pl.rings]);   // 地标自己的广场、操场、码头上不长
    const xs = (L, z) => {const o = []; for (const r of L) for (let n = 0, m = r.length - 1; n < r.length; m = n++) {const a = r[m], b = r[n]; if ((a[1] > z) !== (b[1] > z)) o.push(a[0] + (z - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));} return o;};
    const inside = (L, x, z) => {if(L===B)return B.some(a=>a.lo<=z&&z<a.hi&&inside(a.p,x,z));let k = 0; for (const v of xs(L, z)) if (v < x) k++; return k & 1;};
    const tree = d.t || [], nearTree = (x, z, r) => tree.some(t => (t[0] - x) ** 2 + (t[1] - z) ** 2 < r * r);
    let s = (i * 73856093 ^ j * 19349663) >>> 0; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const blob = (x, z) => Math.sin(x * .17 + Math.sin(z * .09)) * Math.sin(z * .15 + Math.sin(x * .11) * 1.3);   // 一团一团的，不是均匀撒
    for (let z = z0 + .4; z < z0 + CH; z += .8) {const a = xs(A, z).sort((p, q) => p - q), b=[];
      for(const a of B)if(z>=a.lo&&z<a.hi){
        const edge=xs(a.p,z).sort((p,q)=>p-q);
        for(let n=1;n<edge.length;n+=2)b.push([edge[n-1]-.37,edge[n]+.37]);
      }
      for (let n = 0; n + 1 < a.length; n += 2) for (let x = Math.max(a[n], x0) + R() * 1.1; x < Math.min(a[n + 1], x0 + CH); x += .8) {
        if(b.some(([lo,hi])=>lo<x&&x<hi))continue;
        const c = blob(x, z); if (R() > .06 + .7 * Math.max(0, c)) continue;
        const X = x + (R() - .5) * .7, Z = z + (R() - .5) * .7; if (inside(B,X,Z)||nearTree(X, Z, .5)) continue; out.push(X, Z, 1 + R() * .9, R() < .07 ? 1 : 0);}
      yield;}
    // 灌木：沿草地边往里 1.2 米，一丛一丛，中间空开
    for (const r of A) {let L = 0; for (let n = 0; n + 1 < r.length + 1; n++) {const a = r[n], b = r[(n + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .1) continue; const tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l;
      for (let u = (2.3 - L % 2.3); u < l; u += 2.3) {const x = a[0] + tx * u, z = a[1] + tz * u; if (x < x0 || x >= x0 + CH || z < z0 || z >= z0 + CH || blob(x * 1.7, z * 1.7) < .15) continue;
        for (const sd of [1, -1]) {const X = x - tz * 1.2 * sd, Z = z + tx * 1.2 * sd; if (inside(A, X, Z) && !inside(B, X, Z) && !inside(B, X - tz * .6 * sd, Z + tx * .6 * sd) && !nearTree(X, Z, 2.2)) {out.push(X, Z, .6 + R() * .4, 2); break;}}}
      L += l;} yield;}
    const v = Float32Array.from(out); cache.set(k, v); if (cache.size > 20) cache.delete(cache.keys().next().value); return v;
  }
  function build(c) {
    const n = [0, 0, 0], i0 = Math.floor((c.x - RS) / CH), i1 = Math.floor((c.x + RS) / CH), j0 = Math.floor((c.z - RS) / CH), j1 = Math.floor((c.z + RS) / CH);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {const k = i + '_' + j; if (!P.has(k)) continue; if (!SYNC && !cache.has(k)) {S.dirty = true; continue;} const v = pts(k);
      for (let q = 0; q < v.length; q += 4) {const x = v[q], z = v[q + 1], t = v[q + 3], d2 = (x - c.x) ** 2 + (z - c.z) ** 2;
        if (d2 > (t === 2 ? RS * RS : RT * RT) || n[t] >= N[t]) continue;
        if((x>2720&&x<3520&&z>-7100&&z< -6140&&
          (ctx.sm2In?.inShell(...ctx.sm2In.toL(x,z))||ctx.smIn?.inShell(...ctx.smIn.toL(x,z))))||
          (x>1250&&x<1820&&z>-3950&&z< -3300&&ctx.mixcIn?.insideFootprint?.(x,z)))continue;
        const hall=ctx.dijingHall;
        if(hall&&Math.abs(x-hall.exit[0])<21&&Math.abs(z-hall.exit[1])<21){
          const [a,b]=hall.local(x,z);
          if(Math.abs(a)<(b> -2.5?3.67:9.62)&&b<.82&&b> -12.94)continue;
        }
        const pets=ctx.petShop;
        if(pets&&Math.abs(x-pets.X)<9&&Math.abs(z-pets.Z)<9){
          const [u,v]=pets.W2L(x,z);
          if(Math.abs(u)<4.39&&v>=-6.11&&v<1.81)continue;
        }
        const school=ctx.firstSchool;
        if(school&&Math.abs(x-school.X)<340&&Math.abs(z-school.Z)<278&&school.contains(x,z))continue;
        if((x>-170&&x<700&&z>20&&z<860&&ctx.keepCampusClear?.(x,z))||onXianchang(x,z)||ctx.egretFloor?.(x,z)!=null||ctx.onFrontPath?.(x,z)||ctx.hospital?.clearGround(x,z)||ctx.sportsCenter?.clearGrass?.(x,z)||ctx.templeClearGrass?.(x,z)||ctx.seasidePaving?.(x,z)||ctx.mall4Clear?.(x,z))continue;   // 四座商场外壳占地、下沉花园里不长草丛灌木
        if(ctx.kempinski&&Math.abs(x-575)<85&&Math.abs(z+3561)<85){
          const [u,v]=ctx.kempinski.local(x,z);
          if(Math.abs(u)<65&&Math.abs(v)<35)continue;
        }
        const sc = v[q + 2]; o.position.set(x, ground(x, z) - (t === 2 ? .05 : 0), z); o.rotation.set(0, (x * 13 + z * 7) % 6.28, 0); o.scale.set(sc, t === 2 ? sc * (.8 + (x * 7 % 1) * .4) : sc, sc); o.updateMatrix(); ims[t].setMatrixAt(n[t], o.matrix);
        if (t === 0) {const b = .8 + ((x * 3.7 + z * 1.3) % 1) * .38; ims[0].setColorAt(n[0], col.setRGB(b, b, b));} else if (t === 1) ims[1].setColorAt(n[1], col.set(PET[(x * 5 | 0) % 3 & 3] || PET[0]));
        n[t]++;}}
    ims.forEach((im, k) => {im.count = n[k]; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;});
  }
  return S;
}

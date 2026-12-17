// 全图灰地面（地编 2026-12-18，任务书 docs/任务书_1218_全图灰地面.md 第一节）
// 原来路、人行道、步道、绿地、水、楼都没盖到的地方画一层默认灰。现在离线分好类（tools/v2/ground_class.py）：
//   草：data/g/块.json 里的多边形，画进地块贴图的绿地通道，一直铺到路缘脚下；没存的就是铺装：浅色石板，错缝
// 不加网格、不加绘制次数，多读一个小文件。算过的地块才换，没算的照旧。?oldground 看原来的
import {tuftGeo, tuftMat, shrubGeo, leafMat} from './path_kit.js?v=980';
const BLK = 4, CH = 256;
export async function groundFill(ctx) {
  if (/[?&]oldground\b/.test(location.search)) return null;
  const L = await fetch('data/g/index.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).catch(() => null); if (!L) return null;
  const have = new Set(L), file = new Map(), done = new Set();
  const P = new Map(), plant = ctx && !/[?&]oldtuft\b/.test(location.search) ? scatter(ctx, P) : null;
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
      if (!k) return; s.uniforms.uGnd.value = 1;
    },
  };
}
// 铺装和收边的那几句（没分类的地块 uGnd = 0，结果和原来一样）
export function groundGLSL(s) {
  s.uniforms.uGnd = {value: 0};
  const rep = (a, b) => {if (!s.fragmentShader.includes(a)) throw Error('groundGLSL：地面着色器里找不到「' + a.slice(0, 40) + '」'); s.fragmentShader = s.fragmentShader.replace(a, b);};
  rep('vec3 c=mix(base,green,max(hill,0.));', `if(uGnd>.5){vec2 f=fwidth(p);float t=smoothstep(.25,.9,max(f.x,f.y)),r=floor(p.y/.6),o=mod(r,2.)*.5,h=pkH(vec2(floor((p.x+o)/1.),r));
  vec3 g=mix(vec3(.545,.525,.48),vec3(.50,.495,.475),smoothstep(.35,.65,broad))*mix(.93+.13*h,1.,t);g=mix(g,g*vec3(.86,.87,.9),step(.86,h)*(1.-t));
  base=g*(1.-.3*max(pkJ(p.y,.6,.012,f.y),pkJ(p.x+o,1.,.012,f.x)));}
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
  (ctx.onFrame ||= []).push(dt => {S.t -= dt; if (S.t > 0) return; S.t = .4; const c = ctx.camera.position; if (!S.dirty && Math.hypot(c.x - S.x, c.z - S.z) < 8) return; S.dirty = false; S.x = c.x; S.z = c.z; build(c);});
  function pts(k) {   // 一块地块里的点：[x, z, 大小, 种类 0 草 1 花 2 灌木]
    if (cache.has(k)) {const v = cache.get(k); cache.delete(k); cache.set(k, v); return v;}
    const d = P.get(k), [i, j] = k.split('_').map(Number), x0 = i * CH, z0 = j * CH, A = [], B = [], out = [];
    const add = (L, polys) => {for (const p of polys || []) for (const r of p) if (r.length > 2) L.push(r);};
    add(A, d.lawn); for (const g of ['park', 'grass']) add(A, d.green?.[g]); add(B, d.car); add(B, d.side); add(B, d.foot); add(B, (d.water || []).map(w => [w[1]])); add(B, (d.b || []).map(b => [b.p || b[0]]));
    const xs = (L, z) => {const o = []; for (const r of L) for (let n = 0, m = r.length - 1; n < r.length; m = n++) {const a = r[m], b = r[n]; if ((a[1] > z) !== (b[1] > z)) o.push(a[0] + (z - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));} return o;};
    const inside = (L, x, z) => {let k = 0; for (const v of xs(L, z)) if (v < x) k++; return k & 1;};
    const tree = d.t || [], nearTree = (x, z, r) => tree.some(t => (t[0] - x) ** 2 + (t[1] - z) ** 2 < r * r);
    let s = (i * 73856093 ^ j * 19349663) >>> 0; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const blob = (x, z) => Math.sin(x * .17 + Math.sin(z * .09)) * Math.sin(z * .15 + Math.sin(x * .11) * 1.3);   // 一团一团的，不是均匀撒
    for (let z = z0 + .4; z < z0 + CH; z += .8) {const a = xs(A, z).sort((p, q) => p - q), b = xs(B, z).sort((p, q) => p - q);
      for (let n = 0; n + 1 < a.length; n += 2) for (let x = Math.max(a[n], x0) + R() * 1.1; x < Math.min(a[n + 1], x0 + CH); x += .8) {
        let h = 0; for (const v of b) if (v < x) h++; if (h & 1) continue;
        const c = blob(x, z); if (R() > .06 + .7 * Math.max(0, c)) continue;
        const X = x + (R() - .5) * .7, Z = z + (R() - .5) * .7; if (nearTree(X, Z, .5)) continue; out.push(X, Z, 1 + R() * .9, R() < .07 ? 1 : 0);}}
    // 灌木：沿草地边往里 1.2 米，一丛一丛，中间空开
    for (const r of A) {let L = 0; for (let n = 0; n + 1 < r.length + 1; n++) {const a = r[n], b = r[(n + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .1) continue; const tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l;
      for (let u = (2.3 - L % 2.3); u < l; u += 2.3) {const x = a[0] + tx * u, z = a[1] + tz * u; if (x < x0 || x >= x0 + CH || z < z0 || z >= z0 + CH || blob(x * 1.7, z * 1.7) < .15) continue;
        for (const sd of [1, -1]) {const X = x - tz * 1.2 * sd, Z = z + tx * 1.2 * sd; if (inside(A, X, Z) && !inside(B, X, Z) && !inside(B, X - tz * .6 * sd, Z + tx * .6 * sd) && !nearTree(X, Z, 2.2)) {out.push(X, Z, .6 + R() * .4, 2); break;}}}
      L += l;}}
    const v = Float32Array.from(out); cache.set(k, v); if (cache.size > 20) cache.delete(cache.keys().next().value); return v;
  }
  function build(c) {
    const n = [0, 0, 0], i0 = Math.floor((c.x - RS) / CH), i1 = Math.floor((c.x + RS) / CH), j0 = Math.floor((c.z - RS) / CH), j1 = Math.floor((c.z + RS) / CH);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {const k = i + '_' + j; if (!P.has(k)) continue; const v = pts(k);
      for (let q = 0; q < v.length; q += 4) {const x = v[q], z = v[q + 1], t = v[q + 3], d2 = (x - c.x) ** 2 + (z - c.z) ** 2; if (d2 > (t === 2 ? RS * RS : RT * RT) || n[t] >= N[t]) continue;
        const sc = v[q + 2]; o.position.set(x, ground(x, z) - (t === 2 ? .05 : 0), z); o.rotation.set(0, (x * 13 + z * 7) % 6.28, 0); o.scale.set(sc, t === 2 ? sc * (.8 + (x * 7 % 1) * .4) : sc, sc); o.updateMatrix(); ims[t].setMatrixAt(n[t], o.matrix);
        if (t === 0) {const b = .8 + ((x * 3.7 + z * 1.3) % 1) * .38; ims[0].setColorAt(n[0], col.setRGB(b, b, b));} else if (t === 1) ims[1].setColorAt(n[1], col.set(PET[(x * 5 | 0) % 3 & 3] || PET[0]));
        n[t]++;}}
    ims.forEach((im, k) => {im.count = n[k]; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;});
  }
  return S;
}

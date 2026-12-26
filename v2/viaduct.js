// ===================== 高架统一重做 · 建网格和碰撞（地编 Claude，2026-12-06）=====================
// 流程本身在 viaduct_core.js（路网图 → 统一定高 → 外轮廓 → 护栏 / 标线 / 桥墩），这里只把它出的数据建成网格、挂碰撞接口。
// landmarks.js 调这个；网址带 ?olddeck 走 landmarks.js 里原来那一大段（v=654 的样子），?olddeck=539 / 537 更早
// 材质：桥面和地面马路同一套路面（city.js 地形着色器车行道那层：同一张沥青贴图、世界坐标 1/6 平铺、大块明暗、夜里吃城市灯光图），全城高架就这一个材质；
//   顶面法线一律朝上（原来按三角形算，坡上、弯上的块和平的块亮度不一样，叠着的两块深浅不一）
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {paintLevel} from './anime.js?v=1012';
import {refinedStreet} from './street_finish.js?v=1012';
import {splitGuardrails,brtProfile,platformElevation} from './stop_rules.js?v=1012';
import {detailSupports} from './finish_support.js?v=1012';
import {fitSupports} from './pier_clearance.js?v=1012';
import {makePlatforms} from './finish_platform.js?v=1012';
import {promenade} from './seaside_walk.js?v=1012';
import {viaductCore,makeWalkCut} from './viaduct_core.js?v=1012';
import {deckLights} from './deck_lights.js?v=1012';
import {tapers, walls, grade} from './deck_ends.js?v=1012';
import {dropBikeway} from './bikeway_gone.js?v=1012';
import {leafMat, shrubGeo} from './path_kit.js?v=1012';
import {gpuOnly} from './perf.js?v=1012';

export async function buildViaducts(ctx, {farTiles, updaters}) {
  const {THREE, scene, W, ground, img, U} = ctx, Q = location.search;
  const G0 = (x, z) => Math.max(ground(x, z), 0);
  const META = await fetch('data/deck_meta.json?v=1012').then(r => r.json()).catch(() => []);
  dropBikeway(W, META, Q);
  const DESIGN = /olddesign/.test(Q) ? new Map() : new Map(((await fetch('data/viaduct_design.json', {cache: 'no-cache'}).then(r => r.json()).catch(() => ({}))).roads || []).map(r => [r.id, r]));
  const NOISE = await fetch('data/deck_noise.json?v=1012').then(r => r.json()).catch(() => ({}));
  const SMOOTH = /oldsmooth/.test(Q) ? null : await fetch('data/deck_smooth.json?v=1012').then(r => r.ok ? r.json() : null).catch(() => null);   // 路面竖曲线（离线算好的高度），?oldsmooth 看原来的
  const t0 = performance.now();
  const R = viaductCore({W, META, DESIGN, NOISE, ground, Q, SMOOTH});
  const {ways, segs} = R;
  const bayData=await ctx.stopLayout;
  const profiles=bayData && await brtProfile().catch(()=>null);
  const bayLayout=profiles?bayData:null;
  // 第一码头回转区为两条独立的单行匝道。进入匝道后车身回到路中，避免擦外侧防撞墙。
  const single=ways.filter(w=>w.busDeck&&w.stdOne).flatMap(w=>w.pts);
  if(single.length){
    const east=Math.max(...single.map(q=>q.x)),west=Math.min(...single.map(q=>q.x));
    const south=Math.max(...single.map(q=>q.z)),north=Math.min(...single.map(q=>q.z));
    ctx.brtOffset=(x,z)=>1.67*Math.min(1,Math.max(0,x-east,z-south,west-x,north-z)/22);
  }
  ctx.walkCut=makeWalkCut(ways);
  promenade(ctx,ways);
  ctx._via = {ms: Math.round(performance.now() - t0), ST: R.ST, BAD: R.BAD};
  ctx._lowFootDecks = R.lowFoot.reduce((a, v, i) => (v && a.push(i), a), []);
  ctx._deckWays = ways; ctx._deckSegs = segs; ctx._deckNose = R.NOSE; ctx._deckGore = R.GORE;

  if (SMOOTH) ctx.deckGrade = grade(segs, ways, G0);   // 贴着地面的桥面：地面的人行道、路缘石、灯杆让开（street.js 用）
  // ---------- 材质 ----------
  const asph = img('asphalt_02'), deckMat = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: .82, side: THREE.DoubleSide});
  const terrainPaint=paintLevel(ctx);
  deckMat.userData.sand=true;
  deckMat.onBeforeCompile = s => {
    Object.assign(s.uniforms, {uTerrainPaint: terrainPaint, uDeckRefine: ctx.refine?.K.on || {value:0}, tLight: U.tLight, uLB: U.uLB, uNight: U.uNight, uSand: U.uSand, t_asph: {value: asph}});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW;uniform sampler2D tLight,t_asph;uniform vec4 uLB,uTerrainPaint;uniform float uNight,uSand,uDeckRefine;float gRough;vec3 gGlow;
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5),b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5),c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5),d=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5);return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}`)
      .replace('#include <map_fragment>', `{vec2 p=vW.xz;float big=n2(p*.013)*.6+n2(p*.05)*.4;
 // 同 city.js 车行道全覆盖的分支，使用同一世界坐标、骨料色、粗糙度和夜间灯光响应。
 vec3 aggregate=texture2D(t_asph,p/6.).rgb;
 vec3 c=${refinedStreet?'mix(aggregate*vec3(.44,.47,.51),vec3(.124,.136,.149),.27)*mix(.86,1.12,big)':'mix(aggregate*.55,vec3(.16,.16,.16),.25)*mix(.92,1.05,big)'};
 c*=mix(.9,1.06,big);
 gRough=${refinedStreet?'clamp(.88-aggregate.g*.29,.66,.88)-uNight*.13':'.82-uNight*.3'};
 diffuseColor.rgb=mix(c,vec3(.93,.93,.91)*mix(.96,1.03,big),uSand);
 vec3 lamp=texture2D(tLight,(vW.xz-uLB.xy)/uLB.zw).rgb;
 gGlow=c*uNight*(.128+lamp*2.13);
 if(uTerrainPaint.w>.01){
   vec3 blue=vec3(.091,.127,.297)*(.52+.46*big)*.4;
   float pool=smoothstep(.01,.205,lamp.r);
   vec3 lit=mix(lamp*vec3(.53,.236,.047)+pool*vec3(.09,.038,.013),lamp*c*1.1,uDeckRefine);
   gGlow+=uTerrainPaint.w*(blue*c+lit);
 }}`)
      // scenery.js 会在 roughnessmap_fragment 后叠加湿润和积水。先给底材，避免冲掉雨天反射。
      .replace('#include <roughnessmap_fragment>', '#define roughness gRough\n#include <roughnessmap_fragment>\n#undef roughness')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gGlow;');
  };
  deckMat.customProgramCacheKey = () => 'deckRoad';
  const concrete = new THREE.MeshStandardMaterial({color: '#75746e', roughness: .9, side: THREE.DoubleSide}); concrete.userData.toy = true;   // 桥身侧面、底面、桥墩：中灰素色
  const railMat = new THREE.MeshStandardMaterial({color: '#e8ecef', metalness: .7, roughness: .3, side: THREE.DoubleSide});
  const lineM = new THREE.MeshStandardMaterial({color: '#f4f4f0', roughness: .6, side: THREE.DoubleSide});
  // 朝上的面：三角形一律转成逆时针（从上往下看是正面），法线写死朝上
  const upTris = a => {for (let i = 0; i < a.length; i += 9) {const ux = a[i + 3] - a[i], uz = a[i + 5] - a[i + 2], vx = a[i + 6] - a[i], vz = a[i + 8] - a[i + 2]; if (uz * vx - ux * vz < 0) for (let j = 0; j < 3; j++) {const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t;}} return a;};
  const mk = (arr, mat, up = false) => {if (!arr.length) return null; const g = new THREE.BufferGeometry(); if (up) upTris(arr);
    g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); const uv = new Float32Array(arr.length / 3 * 2); for (let i = 0, j = 0; i < arr.length; i += 3, j += 2) {uv[j] = up ? arr[i] / 6 : (arr[i] + arr[i + 2]) / 4; uv[j + 1] = up ? arr[i + 2] / 6 : arr[i + 1] / 4;} g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (up) {const n = new Float32Array(arr.length); for (let k = 1; k < n.length; k += 3) n[k] = 1; g.setAttribute('normal', new THREE.BufferAttribute(n, 3));} else g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.castShadow = !up; m.receiveShadow = true; scene.add(m); return m;};
  farTiles(mk(R.top.concat(R.ftop, R.goreTop), deckMat, true), 3500);
  farTiles(mk(R.side.concat(R.fside), concrete), 3500);
  farTiles(mk(R.fpar, concrete), 1800); farTiles(mk(R.frail, railMat), 900);
  farTiles(mk(R.hatch, lineM, true), 700);
  // 标线：按 300 米分块，离镜头 700 米外整块不画
  {const mm = ctx.roadLineMaterial || new THREE.MeshStandardMaterial({color: '#eeede7', roughness: .86, vertexColors: true, side: THREE.DoubleSide}), MK = [];
    for (const {pos, col} of R.marks.values()) {upTris(pos); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const uv=new Float32Array(pos.length/3*2);
      for(let i=0,j=0;i<pos.length;i+=3,j+=2){uv[j]=pos[i]*.5;uv[j+1]=pos[i+2]*.5;}
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
      const nn = new Float32Array(pos.length); for (let k = 1; k < nn.length; k += 3) nn[k] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mm); m.receiveShadow = true; scene.add(m); MK.push(m);}
    updaters.push((dt, cam) => {if (!cam) return; const cp = cam.position; for (const m of MK) {const c = m.geometry.boundingSphere.center; m.visible = (c.x - cp.x) ** 2 + (c.z - cp.z) ** 2 < (700 + m.geometry.boundingSphere.radius) ** 2;}});}

  // ---------- 护栏：防撞墙 + 扶手，挨着小区的路段加声屏障（截面、颜色照 v=654：F 型墙 1.06 米，浅灰白，天蓝扶手 + 白立柱；声屏障蓝灰立柱 + 半透明浅蓝板）----------
  //   线来自 viaduct_core.js 的外轮廓（已经连成整条、分流鼻半圆收口），这里只拉截面；按 400 米分块，1500 米外不画
  const BAR = [];
  {const PROF = [[0, -.3], [0, 1.0], [.04, 1.06], [.18, 1.06], [.22, 1.0], [.26, .32], [.46, .1], [.46, -.02]];
    const C_LAMP = new THREE.Color('#82cfcf'), C_WALL = new THREE.Color('#acaba5'), C_TOE = new THREE.Color('#878580'), C_RAIL = new THREE.Color('#7fbbe8'), C_POST = new THREE.Color('#f3f5f6'), C_NP = new THREE.Color('#8aa0b4');
    const cells = new Map(), cellOf = (x, z) => {const k = Math.floor(x / 400) + ',' + Math.floor(z / 400); if (!cells.has(k)) cells.set(k, {p: [], c: [], g: []}); return cells.get(k);};
    // 地编 12-12 空气墙返修：匝道快落地那段（桥面离地 < 1.6 米）的护栏要是横过地面车道（车道中心线离护栏线 < 0.5 米），整段不建 —— 原来护栏末端伸进路口转弯车道，车一拐就撞
    const SD = /[?&]oldrampbar\b/.test(location.search) ? null : await (ctx.streetData || Promise.resolve(null)).catch(() => null), LG = new Map();
    if (SD && SD.lanes) for (const l of SD.lanes) {const p = l.p; for (let k = 0; k + 1 < p.length; k++) {const key = Math.floor((p[k][0] + p[k + 1][0]) / 2 / 8) + ',' + Math.floor((p[k][1] + p[k + 1][1]) / 2 / 8); if (!LG.has(key)) LG.set(key, []); LG.get(key).push([p[k][0], p[k][1], p[k + 1][0], p[k + 1][1]]);}}
    if(!/[?&]oldboarding\b/.test(Q)&&LG.size){
      // 先对齐地面行车线，同时保留下层匝道的净空。LG 随原有的建模阶段释放。
      const along=(p,s)=>{
        const n=Math.hypot(p.nx,p.nz)||1;
        const x=p.x+s*p.nz/n,z=p.z-s*p.nx/n;
        let next=null;
        R.surfAt(x,z,p.y1+1.4,1.1,null,0,(it,r)=>{
          const dx=it.bx-it.ax,dz=it.bz-it.az,length=Math.hypot(dx,dz);
          if(!length||r.d>1.1||Math.abs(r.hw-p.hw)>1.4||Math.abs((dx*p.nx+dz*p.nz)/(length*n))>.24)return false;
          next={...p,x:it.ax+r.t*dx,z:it.az+r.t*dz,nx:dz/length,nz:-dx/length,y1:r.y-1.4,hw:r.hw};
          return true;
        });
        return next;
      };
      const fitted=fitSupports(R.piers,LG,ground,(x,z,g,top)=>R.surfAt(x,z,(top+g)*.5,(top-g)*.5+.4,null,-1.36),along);
      R.piers=fitted.rows;
      ctx._via.supports=fitted.stats;
    }
    const segX = (a, b, c, d) => {const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(c, d, a) * o(c, d, b) < 0 && o(a, b, c) * o(a, b, d) < 0;};
    const ptSeg = (p, s) => {const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((p[0] - s[0]) * dx + (p[1] - s[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(s[0] + dx * t - p[0], s[1] + dz * t - p[1]);};
    let nRampCut = 0, kept = [];
    const rampCut = c => {if (!LG.size) return false;
      if (c.a.y - Math.max(ground(c.p0[0], c.p0[1]), 0) > 1.6 && c.b.y - Math.max(ground(c.p1[0], c.p1[1]), 0) > 1.6) return false;
      {const P = ways[c.wi].pts, e0 = P[0], e1 = P[P.length - 1], x = (c.p0[0] + c.p1[0]) / 2, z = (c.p0[1] + c.p1[1]) / 2; if (!/oldrampbar2/.test(location.search) && Math.min(Math.hypot(e0.x - x, e0.z - z), Math.hypot(e1.x - x, e1.z - z)) > 30) return false;}   // 地编 12-18：只管快落地的桥头；匝道中段翻过土包时离地也会不到 1.6 米，那儿的护栏不能裁
      const a = [c.p0[0] - c.a.nx * .23, c.p0[1] - c.a.nz * .23], b = [c.p1[0] - c.b.nx * .23, c.p1[1] - c.b.nz * .23], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const sg of LG.get((Math.floor(mx / 8) + i) + ',' + (Math.floor(mz / 8) + j)) || []) {
        if (segX(a, b, [sg[0], sg[1]], [sg[2], sg[3]]) || ptSeg([sg[0], sg[1]], [a[0], a[1], b[0], b[1]]) < .5 || ptSeg(a, sg) < .5 || ptSeg(b, sg) < .5) return true;}
      return false;};
    for (const c of R.BC) if (rampCut(c)) nRampCut++; else kept.push(c);
    if (SMOOTH) {const e = tapers(kept, ground, (x, z, y, wi) => R.surfAt(x, z, y, 1.2, ways[wi])); ctx._deckEnds = {ends: e.ends, left: e.left.length};}   // 地编 12-18：护栏线头斜坡收头（deck_ends.js）
    if(bayLayout){
      for(const b of bayLayout.values())if(b.rapid)b.edge=+(3.03-(ctx.brtOffset?.(b.qx,b.qz)??1.3)).toFixed(3);
      kept=splitGuardrails(kept,ways,bayLayout);
    }
    for (const c of kept) {const ka = c.ka ?? 1, kb = c.kb ?? 1, kh = (h, k) => h > .12 ? Math.max(.12, h * k) : h, cell = cellOf((c.p0[0] + c.p1[0]) / 2, (c.p0[1] + c.p1[1]) / 2), P = cell.p, C = cell.c;
      const ia = [-c.a.nx, -c.a.nz], ib = [-c.b.nx, -c.b.nz];
      let tx = c.p1[0] - c.p0[0], tz = c.p1[1] - c.p0[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const A = (u, h, f = 0) => [c.p0[0] + ia[0] * u + tx * f, c.a.y + kh(h, ka), c.p0[1] + ia[1] * u + tz * f], B = (u, h) => [c.p1[0] + ib[0] * u, c.b.y + kh(h, kb), c.p1[1] + ib[1] * u];
      const tri = (col, ...v) => {for (const q of v) {P.push(q[0], q[1], q[2]); C.push(col.r, col.g, col.b);}};
      const quad = (col, a0, a1, b1, b0) => tri(col, a0, a1, b1, a0, b1, b0);
      for (let i = 0; i + 1 < PROF.length; i++) quad(i >= 5 ? C_TOE : C_WALL, A(...PROF[i]), A(...PROF[i + 1]), B(...PROF[i + 1]), B(...PROF[i]));
      for (const [on, F] of [[c.first, A], [c.last, B]]) if (on) for (let i = 1; i + 1 < PROF.length; i++) tri(C_WALL, F(...PROF[0]), F(...PROF[i]), F(...PROF[i + 1]));
      const slab = (u0, u1, h0, h1, col) => {quad(col, A(u0, h0), A(u0, h1), B(u0, h1), B(u0, h0)); quad(col, A(u1, h0), A(u1, h1), B(u1, h1), B(u1, h0)); quad(col, A(u0, h1), A(u1, h1), B(u1, h1), B(u0, h1)); quad(col, A(u0, h0), A(u1, h0), B(u1, h0), B(u0, h0));};
      const post = (u0, u1, h0, h1, f, col) => {const k = [[u0, -f], [u1, -f], [u1, f], [u0, f]]; for (let i = 0; i < 4; i++) {const [ua, fa] = k[i], [ub, fb] = k[(i + 1) % 4]; quad(col, A(ua, h0, fa), A(ua, h1, fa), A(ub, h1, fb), A(ub, h0, fb));} quad(col, A(u0, h1, -f), A(u1, h1, -f), A(u1, h1, f), A(u0, h1, f));};
      if (c.nz) {post(.06, .18, 1.0, 3.62, .06, C_NP); slab(.08, .16, 1.04, 1.14, C_NP); slab(.1, .14, 2.3, 2.36, C_NP); slab(.06, .18, 3.5, 3.6, C_NP);
        for (const q of [A(.12, 1.14), A(.12, 3.5), B(.12, 3.5), A(.12, 1.14), B(.12, 3.5), B(.12, 1.14)]) cell.g.push(q[0], q[1], q[2]);}
      else {slab(.07, .16, 1.24, 1.33, ways[c.wi]?.main ? C_LAMP : C_RAIL); if (tl > .8 && ka > .6) post(.085, .145, 1.04, 1.25, .03, C_POST);}
      BAR.push([c.p0[0] + ia[0] * .23, c.p0[1] + ia[1] * .23, c.a.y, c.p1[0] + ib[0] * .23, c.p1[1] + ib[1] * .23, c.b.y, c.wi]);}
    if (!/[?&]olddecklight\b/.test(location.search)) deckLights(ctx, kept.filter(c => !(c.ka < 1 || c.kb < 1)), ways, segs, updaters);   // 地编 12-18：护栏灯槽、路灯（deck_lights.js）
    kept = null;
    // 低的那截桥身做成挡墙接到地面，人和车都钻不进去
    if (SMOOTH) {const ws = walls(R.BC, ways, ground, (SD && SD.lanes) || [], (SD && SD.peds) || [], (x, z, y, wi) => R.surfAt(x, z, y - 1.6, 1.5, ways[wi])), WG = new Map(); ctx._deckWall = {len: Math.round(ws.len), skip: Math.round(ws.skip), ab: ws.ab, n: ws.box.length};
      farTiles(mk(ws.tri, concrete), 1800); const B = ws.box;
      B.forEach((q, i) => {for (let a = Math.floor((Math.min(q[0], q[3]) - .5) / 8); a <= Math.floor((Math.max(q[0], q[3]) + .5) / 8); a++) for (let b = Math.floor((Math.min(q[1], q[4]) - .5) / 8); b <= Math.floor((Math.max(q[1], q[4]) + .5) / 8); b++) {const k = a + ',' + b; if (!WG.has(k)) WG.set(k, []); WG.get(k).push(i);}});
      (ctx.blockers = ctx.blockers || []).push((x, z, y) => {const l = WG.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)); if (l) for (const i of l) {const q = B[i], dx = q[3] - q[0], dz = q[4] - q[1], t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (z - q[1]) * dz) / (dx * dx + dz * dz || 1))), yb = q[2] + (q[5] - q[2]) * t; if (y < yb - .6 && y > yb - 3.8 && Math.hypot(q[0] + dx * t - x, q[1] + dz * t - z) < .3) return true;} return false;});}
    const barM = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .75, side: THREE.DoubleSide});
    // 沿真实桥栏取色，远眺时形成连续灯带。近处保留栏杆本来的灰度和反射。
    barM.onBeforeCompile = s=>{
      s.uniforms.uBridgeInk=paintLevel(ctx);
      s.fragmentShader='uniform vec4 uBridgeInk;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        vec3 rim=vec3(1.29,.655,.217);
        float dist=smoothstep(26.,142.,length(vViewPosition));
        float blueRail=step(.08,vColor.b-vColor.r);
        float mainRail=blueRail*(1.-step(.05,abs(vColor.b-vColor.g)));
        vec3 wall=rim*dist*(.49+blueRail*.57)*vColor.b;
        totalEmissiveRadiance+=uBridgeInk.w*mix(wall,vec3(1.,.95,.72)*(.56+1.49*dist),mainRail);
      `);
    };
    const glassM = new THREE.MeshStandardMaterial({color: '#a9dcf5', roughness: .15, metalness: .1, transparent: true, opacity: .38, depthWrite: false, side: THREE.DoubleSide});
    barM.userData.toy = glassM.userData.toy = true;
    const CL = [];
    for (const cell of cells.values()) {const grp = new THREE.Group();
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(cell.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cell.c, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
      const m = gpuOnly(new THREE.Mesh(g, barM)); m.castShadow = m.receiveShadow = true; grp.add(m);   // 地编 12-18：护栏传进显卡后内存里的顶点不留（perf.js gpuOnly，?oldgpuonly 退回）
      if (cell.g.length) {const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(cell.g, 3)); gg.computeVertexNormals(); gg.computeBoundingSphere(); const mg = gpuOnly(new THREE.Mesh(gg, glassM)); mg.renderOrder = 2; grp.add(mg);}
      grp.userData.c = g.boundingSphere.center; scene.add(grp); CL.push(grp);}
    updaters.push((dt, cam) => {if (!cam) return; const cp = cam.position; for (const g of CL) {const c = g.userData.c; g.visible = (c.x - cp.x) ** 2 + (c.z - cp.z) ** 2 < 1500 * 1500;}});
    ctx._deckBar = {segs: BAR.length, cells: CL.length, rampCut: nRampCut}; ctx._deckBarCL = CL; ctx._deckBAR = BAR;
    for (const cell of cells.values()) cell.p = cell.c = cell.g = null; cells.clear(); R.BC = null;
    if (!/[?&]oldviamem\b/.test(location.search)) {LG.clear();}}   // 地编 12-18（减内存）：车道网格也是建完就不用，同理清掉。?oldviamem 退回   // 地编 12-11：建完就清——cells 跟上面每帧的 updaters 在同一个作用域里，不清会被闭包一直攥着（约 150 MB 普通数组）
  // 碰撞：护栏中线（离桥边 0.23 米）按 8 米网格分桶；只在桥面那个高度上挡
  {const BG = new Map();
    BAR.forEach((q, i) => {for (let a = Math.floor((Math.min(q[0], q[3]) - .5) / 8); a <= Math.floor((Math.max(q[0], q[3]) + .5) / 8); a++) for (let b = Math.floor((Math.min(q[1], q[4]) - .5) / 8); b <= Math.floor((Math.max(q[1], q[4]) + .5) / 8); b++) {const k = a + ',' + b; if (!BG.has(k)) BG.set(k, []); BG.get(k).push(i);}});
    const near = (px, pz, i) => {const [x0, z0, y0, x1, z1, y1] = BAR[i], dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((px - x0) * dx + (pz - z0) * dz) / (dx * dx + dz * dz || 1))); return [Math.hypot(px - x0 - dx * t, pz - z0 - dz * t), y0 + (y1 - y0) * t];};
    (ctx.blockers = ctx.blockers || []).push((x, z, y) => {for (const i of BG.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) || []) {const [d, yb] = near(x, z, i); if (d < .35 && y > yb - .6 && y < yb + 1) return true;} return false;});
    const X = (ax, az, bx, bz, cx, cz, dx, dz) => {const o = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px); return o(cx, cz, dx, dz, ax, az) * o(cx, cz, dx, dz, bx, bz) < 0 && o(ax, az, bx, bz, cx, cz) * o(ax, az, bx, bz, dx, dz) < 0;};
    const barBox = (cs, y) => {const seen = new Set(); for (const [x, z] of cs) for (const i of BG.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) || []) seen.add(i);
      for (const i of seen) {const q = BAR[i], [, yb] = near((cs[0][0] + cs[2][0]) / 2, (cs[0][1] + cs[2][1]) / 2, i); if (y < yb - .6 || y > yb + 1) continue;
        for (let k = 0; k < cs.length; k++) {const [ax, az] = cs[k], [bx, bz] = cs[(k + 1) % cs.length]; if (X(ax, az, bx, bz, q[0], q[1], q[3], q[4])) return true;}
        for (const [x, z] of cs) if (near(x, z, i)[0] < .25) return true;}
      return false;};
    let railBox0 = ctx.railBox;
    Object.defineProperty(ctx, 'railBox', {configurable: true, get: () => (cs, y, all) => (railBox0 ? railBox0(cs, y, all) : false) || barBox(cs, y), set: f => {railBox0 = f;}});
    ctx.deckBarBox = barBox;}

  R.top = R.ftop = R.goreTop = R.side = R.fside = R.fpar = R.frail = R.hatch = null; R.marks.clear();   // 地编 12-11：网格建好了，原始顶点数组不再用
  // ---------- 桥墩（柱子 + 盖梁）、分流鼻防撞桶 ----------
  if (R.piers.length) {const cols = [], caps = [];
    for(const p of R.piers){
      for(const d of p.cols)cols.push([p.x+p.nx*d,p.z+p.nz*d,p.y0,p.y1,p.cols.length>1?.9:1.1]);
      const o=p.offset||0;
      caps.push([p.x+p.nx*o,p.z+p.nz*o,p.y1,p.width??Math.max(3,p.hw*1.6),Math.atan2(p.nx,p.nz)]);
    }
    if(ctx._via.supports)detailSupports(ctx,cols,farTiles);
    const pg = new THREE.CylinderGeometry(1, 1.15, 1, 12); pg.translate(0, .5, 0);
    const cg = new THREE.BoxGeometry(1, 1, 1.8); cg.translate(0, -.5, 0);
    const im = new THREE.InstancedMesh(pg, concrete, cols.length), ic = new THREE.InstancedMesh(cg, concrete, caps.length), o = new THREE.Object3D();
    cols.forEach(([x, z, y0, y1, r], k) => {o.position.set(x, y0, z); o.rotation.set(0, 0, 0); o.scale.set(r, Math.max(.5, y1 - 1 - y0), r); o.updateMatrix(); im.setMatrixAt(k, o.matrix);});
    caps.forEach(([x, z, y, w, r], k) => {o.position.set(x, y, z); o.rotation.set(0, r + Math.PI / 2, 0); o.scale.set(w, 1, 1); o.updateMatrix(); ic.setMatrixAt(k, o.matrix);});
    im.name='高架 · 墩柱';ic.name='高架 · 盖梁';im.castShadow = ic.castShadow = true; scene.add(im, ic); farTiles(im, 2500); farTiles(ic, 2500);}
  if (R.barrels.length) {const bg = new THREE.CylinderGeometry(.42, .42, .9, 12); bg.translate(0, .45, 0); const bm = new THREE.MeshStandardMaterial({color: '#f2a623', roughness: .6}); bm.userData.toy = true;
    const im = new THREE.InstancedMesh(bg, bm, R.barrels.length), o = new THREE.Object3D(); R.barrels.forEach(([x, y, z], k) => {o.position.set(x, y, z); o.updateMatrix(); im.setMatrixAt(k, o.matrix);}); im.castShadow = true; scene.add(im); farTiles(im, 700);}

  // ---------- 人行天桥两侧的三角梅花槽（照 v=654） ----------
  // 地编 12-18：原来是横着摆的绿方块加玫红大圆球。改成沿桥边的浅色花槽，上面一蓬蓬小花簇（path_kit.js 的叶子材质），面数更少。?oldtrough 看原来的
  const oldTrough = /[?&]oldtrough\b/.test(Q);
  {const box = [], fl = [], lf = [];
    for (const w of ways) {if (!w.foot||w.yanwu) continue; const P = w.pts, hw = w.w / 2;
      for (let s = .8; s < w.len; s += 1.7) {let k = 0; while (k < P.length - 2 && P[k + 1].s < s) k++; const a = P[k], b = P[k + 1], t = Math.max(0, Math.min(1, (s - a.s) / ((b.s - a.s) || 1))), x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, y = a.y + (b.y - a.y) * t;
        if (y - G0(x, z) < 1.0) continue;
        const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, r = Math.atan2(dx, dz), tx = dx / l, tz = dz / l, clr = y - G0(x, z);
        for (const sg of [1, -1]) {const ox = x + nx * sg * (hw + .45), oz = z + nz * sg * (hw + .45); box.push([ox, y + .55, oz, r]); if (!oldTrough) {if (clr > 4 && Math.abs(Math.sin(s * 7.13 + sg) * 9137.7 % 1) > .62) lf.push([ox + nx * sg * .22, y - .02, oz + nz * sg * .22, r, .62]); continue;}
          const rnd = k2 => Math.abs((Math.sin(s * 12.9898 + sg * 78.233 + k2 * 37.719) * 43758.5453) % 1);
          for (let j = 0; j < 3; j++) {const u = (rnd(j) - .5) * 1.5, up = rnd(j + 5), pink = rnd(j + 9) > .3, yy = up > .55 ? y + .85 + rnd(j + 2) * .35 : y + .25 - rnd(j + 3) * (clr > 5 ? 1.4 : .4);
            (pink ? fl : lf).push([ox + tx * u + nx * sg * (.25 + rnd(j + 7) * .35), yy, oz + tz * u + nz * sg * (.25 + rnd(j + 7) * .35), .32 + rnd(j + 11) * .32]);}
          if (clr > 5 && rnd(20) > .55) fl.push([ox + nx * sg * .6, y - 1.2 - rnd(21) * 1.1, oz + nz * sg * .6, .3 + rnd(22) * .25]);}}}
    if (box.length && !oldTrough) {const cells = new Map(), o = new THREE.Object3D(), groups = [], leaf = leafMat(ctx, {color: '#5a9040', bloom: ['#dc3f92', .5]}), pot = new THREE.MeshStandardMaterial({color: '#d8d3c6', roughness: .85}), bg = new THREE.BoxGeometry(1.7, .34, .46), sg = shrubGeo(THREE, 21); pot.userData.toy = true;
      for (const [arr, k] of [[box, 'b'], [lf, 'l']]) for (const v of arr) {const key = Math.floor(v[0] / 250) + ',' + Math.floor(v[2] / 250); if (!cells.has(key)) cells.set(key, {b: [], l: []}); cells.get(key)[k].push(v);}
      for (const c of cells.values()) {const grp = new THREE.Group(), all = [...c.b.map(v => [v[0], v[1] - .1, v[2], v[3], 1]), ...c.l], im = new THREE.InstancedMesh(bg, pot, c.b.length), fm = new THREE.InstancedMesh(sg, leaf, all.length);
        c.b.forEach(([x, y, z, r], k) => {o.position.set(x, y - .12, z); o.rotation.set(0, r + Math.PI / 2, 0); o.scale.set(1, 1, 1); o.updateMatrix(); im.setMatrixAt(k, o.matrix);});
        all.forEach(([x, y, z, r, e], k) => {const h = Math.abs(Math.sin(x * 12.99 + z * 78.23) * 43758.5 % 1); o.position.set(x, y, z); o.rotation.set(0, r + Math.PI / 2 + (h > .5 ? Math.PI : 0), 0); o.scale.set((1.12 + h * .2) * e, (.78 + h * .4) * e, (.72 + h * .2) * e); o.updateMatrix(); fm.setMatrixAt(k, o.matrix);});
        im.name = '天桥花槽'; fm.name = '天桥三角梅'; for (const m of [im, fm]) {m.computeBoundingSphere(); m.castShadow = m.receiveShadow = true; grp.add(m);}
        let cx = 0, cz = 0; for (const v of c.b) {cx += v[0]; cz += v[2];} grp.userData.c = [cx / c.b.length, cz / c.b.length]; scene.add(grp); groups.push(grp);}
      updaters.push((dt, camera) => {if (!camera) return; const cp = camera.position; for (const g of groups) {const dx = g.userData.c[0] - cp.x, dz = g.userData.c[1] - cp.z; g.visible = dx * dx + dz * dz < 480 * 480;}});}
    if (box.length && oldTrough) {const leafM = new THREE.MeshStandardMaterial({color: '#3f9a4a', roughness: .9}), pinkM = new THREE.MeshStandardMaterial({color: '#e0429a', roughness: .8}); leafM.userData.toy = pinkM.userData.toy = true;
      const bg = new RoundedBoxGeometry(1.6, .75, .8, 1, .2), sg = new THREE.IcosahedronGeometry(1, 1), sg0 = new THREE.IcosahedronGeometry(1, 0), o = new THREE.Object3D(), cells = new Map();
      const put = (arr, kind) => {for (const v of arr) {const key = Math.floor(v[0] / 250) + ',' + Math.floor(v[2] / 250); if (!cells.has(key)) cells.set(key, {b: [], f: [], l: []}); cells.get(key)[kind].push(v);}};
      put(box, 'b'); put(fl, 'f'); put(lf, 'l'); const groups = [];
      for (const c of cells.values()) {const grp = new THREE.Group();
        for (const [arr, geo, mat, isBox] of [[c.b, bg, leafM, true], [c.f, sg, pinkM, false], [c.l, sg, leafM, false]]) {if (!arr.length) continue; const im = new THREE.InstancedMesh(geo, mat, arr.length);
          arr.forEach(([x, y, z, r], k) => {o.position.set(x, y, z); if (isBox) {o.rotation.set(0, r, 0); o.scale.set(1, 1, 1);} else {o.rotation.set(0, 0, 0); o.scale.set(r, r * .8, r);} o.updateMatrix(); im.setMatrixAt(k, o.matrix);});
          im.computeBoundingSphere(); im.castShadow = isBox; im.userData.ball = !isBox; grp.add(im);}
        let cx = 0, cz = 0; const all = c.b.concat(c.f); for (const v of all) {cx += v[0]; cz += v[2];} grp.userData.c = [cx / all.length, cz / all.length]; scene.add(grp); groups.push(grp);}
      updaters.push((dt, camera) => {if (!camera) return; const cp = camera.position; for (const g of groups) {const dx = g.userData.c[0] - cp.x, dz = g.userData.c[1] - cp.z, d2 = dx * dx + dz * dz; g.visible = d2 < 480 * 480; if (g.visible) {const ge = d2 < 200 * 200 ? sg : sg0; for (const im of g.children) if (im.userData.ball) im.geometry = ge;}}});}}
  // 演武主线照明靠护栏，取实际留下的防撞墙，不在匝道开口、跨海缝隙上猜测灯位。
  // 道路本身仍沿用城市夜灯图。光晕深度测试贴合栏面，没有十米高的灯柱挡海景。
  {
    const spots=[],last=new Set();
    for (const [ax,az,ay,bx,bz,by,wi] of BAR) {
      if (!ways[wi]?.main) continue;
      const x=(ax+bx)/2,z=(az+bz)/2,y=(ay+by)/2;
      const key=Math.floor(x/14)*4096+Math.floor(z/14);
      if(last.has(key))continue;
      last.add(key);
      spots.push(new THREE.Vector3(x,y+1.296,z));
      (ctx.lights ||= []).push([x,z,13,'255,224,173',.4]);
    }
    if (spots.length) {
      const sparks=new THREE.BufferGeometry().setFromPoints(spots);
      const glow=new THREE.ShaderMaterial({
        uniforms:{level:paintLevel(ctx)},depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
        vertexShader:`uniform vec4 level; varying float intensity;
          void main(){
            vec4 q=modelViewMatrix*vec4(position,1.);
            intensity=level.w*smoothstep(8.,33.,-q.z)*(1.-smoothstep(720.,1310.,-q.z));
            q.z+=.195;gl_Position=projectionMatrix*q;
            gl_PointSize=clamp(2900./max(1.,-q.z),4.,27.);
          }`,
        fragmentShader:`varying float intensity;
          void main(){
            vec2 p=gl_PointCoord-.5;float r=dot(p,p);
            gl_FragColor=vec4(1.,.79,.51,intensity*(exp(-21.*r)*.45+exp(-289.*r)));
          }`
      });
      const beacon=new THREE.Points(sparks,glow);beacon.name='演武 · 桥栏灯火';scene.add(beacon);
      updaters.push(()=>{beacon.visible=glow.uniforms.level.value.w>.001;});
    }
  }

  // ---------- 能走能开的面、查询接口（和 v=654 一样的接口，别的模块照旧调）----------
  const SG = new Map(), GG = new Map();
  for (const s of segs) {const x0 = Math.min(s.ax, s.bx) - s.hw, x1 = Math.max(s.ax, s.bx) + s.hw, z0 = Math.min(s.az, s.bz) - s.hw, z1 = Math.max(s.az, s.bz) + s.hw;
    for (let a = Math.floor(x0 / 20); a <= Math.floor(x1 / 20); a++) for (let b = Math.floor(z0 / 20); b <= Math.floor(z1 / 20); b++) {const k = a + ',' + b; if (!SG.has(k)) SG.set(k, []); SG.get(k).push(s);}
    if (s.aux) continue; const r = s.hw + 4;
    for (let i = Math.floor((Math.min(s.ax, s.bx) - r) / 20); i <= Math.floor((Math.max(s.ax, s.bx) + r) / 20); i++) for (let j = Math.floor((Math.min(s.az, s.bz) - r) / 20); j <= Math.floor((Math.max(s.az, s.bz) + r) / 20); j++) {const k = i + ',' + j; if (!GG.has(k)) GG.set(k, []); GG.get(k).push(s);}}
  const tOf = (s, x, z) => {const dx = s.bx - s.ax, dz = s.bz - s.az; return Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));};
  const dOf = (s, x, z, t) => Math.hypot(s.ax + (s.bx - s.ax) * t - x, s.az + (s.bz - s.az) * t - z);
  const around = (x, z, f) => {for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of GG.get((Math.floor(x / 20) + i) + ',' + (Math.floor(z / 20) + j)) || []) if (f(s)) return true; return false;};
  // 这点头顶上最低那层车行桥面的高度（city.js：穿过桥面的楼碰撞只算到桥底）
  ctx.deckYOver = (x, z) => {let best = null; around(x, z, s => {if (ways[s.wi].foot) return false; const t = tOf(s, x, z); if (dOf(s, x, z, t) <= s.hw + .45) {const y = s.ay + (s.by - s.ay) * t; if (y - G0(x, z) > 1.2 && (best === null || y < best)) best = y;} return false;}); return best;};
  // 头顶上有桥面（外扩 0.5 米）：city.js 登记路灯杆、街具碰撞时跳过；maxH 给了只算离地不到 maxH 米的
  ctx.deckOver = (x, z, maxH = 1e9) => around(x, z, s => {const t = tOf(s, x, z); return dOf(s, x, z, t) <= s.hw + .95 && s.ay + (s.by - s.ay) * t - ground(x, z) < maxH;});
  // 不长树：任何桥面的投影外扩 3 米再加树冠半径内都不种
  {const prevNT = ctx.noTree; ctx.noTree = (x, z, sc = 1) => {const Rr = 3 + 3 * sc; return around(x, z, s => {const t = tOf(s, x, z); return dOf(s, x, z, t) <= s.hw + .45 + Rr;}) || !!(prevNT && prevNT(x, z, sc));};}
  // 数据里的桥面高度 → 求解之后的高度（夜景灯带 night_lights.js、BRT 公交 street_cars.js 按 world.json 原始高度生成的，用这个对回来）
  ctx.deckYAt = (x, z, yRaw) => {let best = null, bd = 1e9; for (const s of SG.get(Math.floor(x / 20) + ',' + Math.floor(z / 20)) || []) {if (s.fill || s.gore || s.ar == null) continue; const t = tOf(s, x, z); if (dOf(s, x, z, t) > s.hw + 1) continue;
    const d = Math.abs(s.ar + (s.br - s.ar) * t - yRaw); if (d < bd) {bd = d; best = s.ay + (s.by - s.ay) * t;}} return best == null || bd > 3 ? yRaw : best;};
  if(bayLayout)ctx.brtPlatforms=makePlatforms(ctx,bayLayout,platformElevation(ctx,profiles));
  // 走在 / 开在桥面上：脚下 0.7 米以内最高的那层
  ctx.surfaces.push((x, z, yNow) => {const l = SG.get(Math.floor(x / 20) + ',' + Math.floor(z / 20)); if (!l) return null; let best = null;
    let deck=null,nearest=Infinity;
    for (const s of l) {
      const t=tOf(s,x,z),dist=dOf(s,x,z,t);
      if(dist>s.hw)continue;
      const y=s.ay+(s.by-s.ay)*t;
      if(!(y<=yNow+.7))continue;
      if(ways[s.wi]?.yanwu){
        if(dist<nearest){nearest=dist;deck=y;}
      }else if(best===null||y>best)best=y;
    }
    return deck!==null&&(best===null||deck>best)?deck:best;});
  const heart=ways.find(w=>w.yanwu&&w.m.id===488970153);
  const mid = W.yanwu.reduce((a, w) => w.p.length > a.p.length ? w : a, W.yanwu[0]), mp = mid.p[Math.floor(mid.p.length / 2)], mq = mid.p[Math.floor(mid.p.length / 2) + 1];
  ctx.spots.push({name: '演武大桥', sub: '海上的观景桥', x: heart?-550.3:mp[0], z: heart?906.2:mp[1], yaw: heart?-Math.PI/2:Math.atan2(mq[0] - mp[0], mq[1] - mp[1])});
  console.log('高架统一重做', ctx._via.ms + 'ms', R.ST);
}

// 高架灯（地编 2026-12-18，用户「灯带太假」）：灯从真实护栏上长出来。?olddecklight 回到旧灯带
// plan() 只算数，node 里也能跑（tools/v2/check_deck_lights.mjs）；deckLights() 建网格，viaduct.js 建完护栏时调
//   · 灯槽：护栏内侧 0.86 米高处一条 5 厘米细灯，远处按像素加宽，不闪、也看得见
//   · 墙根一条淡光；路灯 32 米一根，灯下一团光，光斑照桥面真实高度铺，不漏到桥下
export const U_IN = .247, H_IN = .86, POLE = {gap: 32, near: 23, out: -.1, h: 8.2, arm: 2.1};
const WARM = [255, 219, 170], COOL = [150, 205, 255];
export const isBrt = w => !!w && (w.m?.svc === 'bus' || (w.m?.hw === 'service' && w.w <= 5.3));
export function deckSurf(segs) {
  const G = new Map(), C = 24;
  for (const s of segs) {if (s.ay == null) continue; const h = s.hw; for (let a = Math.floor((Math.min(s.ax, s.bx) - h) / C); a <= Math.floor((Math.max(s.ax, s.bx) + h) / C); a++) for (let b = Math.floor((Math.min(s.az, s.bz) - h) / C); b <= Math.floor((Math.max(s.az, s.bz) + h) / C); b++) {const k = a * 8192 + b; let l = G.get(k); if (!l) G.set(k, l = []); l.push(s);}}
  // 这点高度在 [lo, hi] 里的桥面，取离 y 最近的；m 是往里收多少米才算在面上
  return (x, z, y, lo, hi, m = 0) => {let best = null, bd = 1e9; for (const s of G.get(Math.floor(x / C) * 8192 + Math.floor(z / C)) || []) {const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(s.ax + dx * t - x, s.az + dz * t - z) > s.hw - m) continue; const q = s.ay + (s.by - s.ay) * t; if (q < lo || q > hi) continue; const d = Math.abs(q - y); if (d < bd) {bd = d; best = q;}} return best;};
}
// BC：留下来的护栏段（viaduct_core.js）。返回 strips / glow / poles
export function plan(BC, ways, segs, ground) {
  const surf = deckSurf(segs), strips = [], poles = [], PG = new Map(), chains = [];
  const inp = (c, e, u) => {const p = e ? c.p1 : c.p0, q = e ? c.b : c.a; return [p[0] - q.nx * u, q.y, p[1] - q.nz * u];};
  // 演武大桥整座用冷色、不立灯杆：同一座桥两边的护栏可能归在不同编号的路上，按离主线多近算
  const MG = new Map(); for (const w of ways) if (w.main) for (const p of w.pts) {const k = Math.floor(p.x / 24) * 8192 + Math.floor(p.z / 24); if (!MG.has(k)) MG.set(k, []); MG.get(k).push(p);}
  const onMain = c => {if (ways[c.wi]?.main) return true; const [x, z] = c.p0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of MG.get((Math.floor(x / 24) + i) * 8192 + Math.floor(z / 24) + j) || []) if (Math.abs(p.y - c.a.y) < 1.2 && Math.hypot(p.x - x, p.z - z) < 17) return true; return false;};
  const inRoad = c => {const a = inp(c, 0, U_IN), b = inp(c, 1, U_IN), y = (a[1] + b[1]) / 2; return surf((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, y, y - .6, y + .6, 1.2) != null;};   // 护栏自己伸进车道的几小段不挂灯
  for (const c of BC) {const l = chains[chains.length - 1], k = l && l[l.length - 1]; if (k && !c.first && Math.hypot(k.p1[0] - c.p0[0], k.p1[1] - c.p0[1]) < .05 && Math.abs(k.b.y - c.a.y) < .05 && !inRoad(c)) l.push(c); else if (inRoad(c)) chains.push([]); else chains.push([c]);}
  for (let i = chains.length; i--;) if (!chains[i].length) chains.splice(i, 1);
  for (const l of chains) {const brt = isBrt(ways[l[0].wi]) || l.filter(onMain).length * 2 > l.length, pts = [inp(l[0], 0, U_IN), ...l.map(c => inp(c, 1, U_IN))], foot = [inp(l[0], 0, .47), ...l.map(c => inp(c, 1, .47))], edge = [inp(l[0], 0, 2.3), ...l.map(c => inp(c, 1, 2.3))]; strips.push({pts, foot, edge, cool: brt, cut: l.flatMap((c, i) => c.nose ? [i, i + 1] : [])});}
  const len = l => l.reduce((a, c) => a + Math.hypot(c.p1[0] - c.p0[0], c.p1[1] - c.p0[1]), 0), key = (x, z) => Math.floor(x / 24) * 8192 + Math.floor(z / 24);
  const crowd = (x, y, z) => {for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of PG.get((Math.floor(x / 24) + i) * 8192 + Math.floor(z / 24) + j) || []) if (Math.abs(p[1] - y) < 4 && Math.hypot(p[0] - x, p[2] - z) < POLE.near) return true; return false;};
  for (const [l] of chains.map(l => [l, len(l)]).filter(q => q[1] > 14).sort((a, b) => b[1] - a[1])) {let s = POLE.gap * .5;
    for (const c of l) {const L = Math.hypot(c.p1[0] - c.p0[0], c.p1[1] - c.p0[1]); s += L; const w = ways[c.wi]; if (s < POLE.gap || c.nose || !w || w.foot || isBrt(w) || onMain(c) || w.m?.nm === '海沧大桥') continue;
      const x = (c.p0[0] + c.p1[0]) / 2 - c.a.nx * POLE.out, z = (c.p0[1] + c.p1[1]) / 2 - c.a.nz * POLE.out, y = (c.a.y + c.b.y) / 2, hx = x - c.a.nx * POLE.arm, hz = z - c.a.nz * POLE.arm;
      if (y - Math.max(0, ground(x, z)) < 1.6 || crowd(x, y, z) || surf(x, z, y, y + 1.5, y + POLE.h + 2, -.6) != null || surf(hx, hz, y, y + 1.5, y + POLE.h + 2, -.6) != null || surf(x, z, y, y - 1.5, y + 1.5, .25) != null) continue;   // 头顶有桥、站到别人路面上的不立
      const p = [x, y, z, -c.a.nx, -c.a.nz]; poles.push(p); const k = key(x, z); if (!PG.has(k)) PG.set(k, []); PG.get(k).push(p); s = 0;}}
  return {strips, poles, surf};
}
export function deckLights(ctx, BC, ways, segs, updaters) {
  const {THREE, scene, ground, U, renderer} = ctx, D = plan(BC, ways, segs, ground), uH = {value: 1 / 900};
  const mat = new THREE.ShaderMaterial({uniforms: {uNight: U.uNight, uSand: U.uSand, uH}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    // aK：灯槽 = ±1（上下沿），墙根光和光斑 = 0；aC.a 是强度
    vertexShader: `attribute vec4 aC;attribute float aK;uniform float uH;varying vec4 vC;
void main(){vec3 p=position;float d=length((modelViewMatrix*vec4(p,1.)).xyz),s=abs(aK),w=max(.026,.62*d*2.*uH/projectionMatrix[1][1]);
 p.y+=aK*min(w,.9);vec4 m=modelViewMatrix*vec4(p,1.);m.xyz*=1.-min(.0035,.05/max(d,1.));gl_Position=projectionMatrix*m;
 float far=smoothstep(20.,220.,d);vC=vec4(aC.rgb,aC.a*mix(1.-smoothstep(380.,700.,d),mix(.62,1.,far)*(1.-smoothstep(1800.,4200.,d)),s));}`,
    fragmentShader: `uniform float uNight,uSand;varying vec4 vC;
void main(){gl_FragColor=vec4(vC.rgb*vC.rgb*vC.a*uNight*(1.-.6*uSand),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
  mat.userData.noToy = true;
  const night = () => U.uNight.value > .02, mk = (P, C, K, I, name) => {const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(C), 4, true)); g.setAttribute('aK', new THREE.BufferAttribute(new Int8Array(K), 1)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.name = name; m.userData.noFarCull = true; m.renderOrder = 1; m.visible = false; scene.add(m); return m;};
  const ribbon = list => {const P = [], C = [], K = [], I = []; for (const {pts, cool} of list) {const b = P.length / 3, c = cool ? COOL : WARM; pts.forEach(([x, y, z], i) => {P.push(x, y + H_IN, z, x, y + H_IN, z); C.push(...c, 235, ...c, 235); K.push(1, -1); if (i) {const q = b + i * 2; I.push(q - 2, q - 1, q, q - 1, q + 1, q);}});} return mk(P, C, K, I, '高架 · 护栏灯槽');};
  const all = [ribbon(D.strips)]; all[0].frustumCulled = false;
  // 墙根光 + 路灯光斑：800 米一块，走远不画
  const cells = new Map(), cell = (x, z) => {const k = Math.floor(x / 800) + ',' + Math.floor(z / 800); if (!cells.has(k)) cells.set(k, {P: [], C: [], K: [], I: [], L: []}); return cells.get(k);};
  for (const {foot, edge, cool, cut} of D.strips) {const c = cool ? COOL : WARM, S = [0], n = foot.length - 1; for (let i = 1; i <= n; i++) S.push(S[i - 1] + Math.hypot(foot[i][0] - foot[i - 1][0], foot[i][2] - foot[i - 1][2])); const ends = [0, n, ...cut].map(i => S[i]), al = i => Math.round(34 * Math.min(1, ...ends.map(e => Math.abs(S[i] - e) / 7)));   // 两头、分流鼻 7 米渐隐
    for (let i = 1; i <= n; i++) {const o = cell(foot[i][0], foot[i][2]), b = o.P.length / 3; for (const [q, a] of [[foot[i - 1], al(i - 1)], [edge[i - 1], 0], [foot[i], al(i)], [edge[i], 0]]) {o.P.push(q[0], q[1] + .035, q[2]); o.C.push(...c, a); o.K.push(0);} o.I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);}}
  const NU = 7, NT = 11, R = 11.5;
  for (const p of D.poles) {const [x, y, z, nx, nz] = p, o = cell(x, z), b = o.P.length / 3, ok = []; o.L.push(p);
    for (let j = 0; j < NT; j++) for (let i = 0; i < NU; i++) {const u = .58 + i * 1.9, t = (j / (NT - 1) * 2 - 1) * 14, X = x + nx * u - nz * t, Z = z + nz * u + nx * t; let h = D.surf(X, Z, y, y - 1.1, y + 1.1, .1); if (h == null && !i) h = D.surf(X + nx * 1.2, Z + nz * 1.2, y, y - 1.1, y + 1.1);   // 贴着墙根那一列落在桥边线上，借里面一米的高度
        const r = Math.hypot(u - POLE.arm, t * .8) / R, f = h == null ? 0 : Math.max(0, 1 - r * r) ** 2 / (1 + 2.2 * r * r);
        ok.push(h != null); o.P.push(X, (h ?? y) + .04, Z); o.C.push(...WARM, Math.round(f * 18)); o.K.push(0); if (i && j) {const q = j * NU + i; if (ok[q] && ok[q - 1] && ok[q - NU] && ok[q - NU - 1]) o.I.push(b + q - NU - 1, b + q - 1, b + q - NU, b + q - NU, b + q - 1, b + q);}}}
  // 灯杆
  const pole = (() => {const P = [], N = [], I = [], add = g => {const b = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (const i of g.index.array) I.push(i + b);}, H = POLE.h;
    add(new THREE.CylinderGeometry(.055, .1, H - .2, 6).translate(0, (H - .2) / 2 + .2, 0)); add(new THREE.BoxGeometry(.26, .9, .22).translate(0, .5, 0)); add(new THREE.CylinderGeometry(.04, .05, 1.7, 5).rotateX(Math.PI / 2 - .16).translate(0, H + .1, .82)); add(new THREE.BoxGeometry(.24, .1, .74).rotateX(-.1).translate(0, H + .22, 1.85));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;})();
  const pm = new THREE.MeshStandardMaterial({color: '#a3adb4', roughness: .6, metalness: .25}), o3 = new THREE.Object3D(), det = []; pm.userData.toy = true;
  for (const c of cells.values()) {const m = mk(c.P, c.C, c.K, c.I, '高架 · 桥面光'), q = {m, im: null, c: m.geometry.boundingSphere.center, r: m.geometry.boundingSphere.radius}; det.push(q);
    if (c.L.length) {const im = new THREE.InstancedMesh(pole, pm, c.L.length); c.L.forEach(([x, y, z, nx, nz], i) => {o3.position.set(x, y, z); o3.rotation.set(0, Math.atan2(nx, nz), 0); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix);}); im.computeBoundingSphere(); im.castShadow = true; im.name = '高架 · 路灯'; scene.add(im); q.im = im;}}
  // 灯头：一点小光晕，远处一串
  const hp = new THREE.BufferGeometry().setFromPoints(D.poles.map(([x, y, z, nx, nz]) => new THREE.Vector3(x + nx * 1.95, y + POLE.h + .12, z + nz * 1.95)));
  const hm = new THREE.ShaderMaterial({uniforms: {uNight: U.uNight}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying float a;uniform float uNight;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float d=-m.z;a=uNight*(1.-smoothstep(1500.,3200.,d));m.z+=.2;gl_Position=projectionMatrix*m;gl_PointSize=clamp(1100./max(d,1.),2.5,26.);}`,
    fragmentShader: `varying float a;void main(){vec2 p=gl_PointCoord-.5;float r=dot(p,p);gl_FragColor=vec4(vec3(1.,.8,.5)*a*(exp(-22.*r)*.34+exp(-170.*r))*(1.-smoothstep(.16,.25,r)),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}); hm.userData.noToy = true;
  const halo = new THREE.Points(hp, hm); halo.name = '高架 · 灯头'; halo.frustumCulled = false; halo.userData.noFarCull = true; halo.visible = false; if (D.poles.length) {scene.add(halo); all.push(halo);}
  const nP = D.poles.length, nS = D.strips.length; cells.clear(); D.strips = D.poles = D.surf = null;   // 建完就放掉，不让每帧的闭包攥着
  const api = ctx.deckLight = {poles: nP, strips: nS, all, det,
    // 人行桥：位置照旧（night_outline.json），换成同一种细灯。list：[[x, y, z], …] 的折线，y 是灯的高度
    foot(list) {const m = ribbon(list.map(pts => ({pts: pts.map(([x, y, z]) => [x, y - H_IN, z]), cool: true}))); m.frustumCulled = false; m.name = '人行桥 · 护栏灯'; all.push(m); return m;}};
  updaters.push((dt, cam) => {const n = night(); uH.value = 1 / Math.max(1, renderer.domElement.height); for (const m of all) m.visible = n; if (!cam) return; const p = cam.position; for (const q of det) {const d = Math.hypot(q.c.x - p.x, q.c.z - p.z) - q.r; q.m.visible = n && d < 700; if (q.im) q.im.visible = d < 900;}});
  return api;
}

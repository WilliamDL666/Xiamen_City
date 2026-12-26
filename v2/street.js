import {streetObjects,lightBox,panelUV} from './finish_curbs.js?v=1012';
import {crafted} from './finish_carve.js?v=1012';
import {freePix} from './freepix.js?v=1012';
import {linkTraffic} from './road_links.js?v=1012';
import {deckLanes, deckY, laneEndY} from './deck_traffic.js?v=1012';
import {streetRhythm} from './street_rhythm.js?v=1012';
// 街景：人行道抬高 + 路缘石、树池、街具、红绿灯、公交站（真实站名）、路边停车、车流、行人
import {sharedFaces,crowdShader,distantWalker} from './street_twin.js?v=1012';
import {newWalk,walkShader,walkDepth,walkAttributes,addPhone} from './street_walk.js?v=1012';   // 路人走路动作（生图建模 12-18），?oldwalk 看原来的
import {makeCrowd} from './street_crowd.js?v=1012';
import {pedestrianImpacts} from './pedestrian_impact.js?v=1012';
import {streetPeople} from './street_people.js?v=1012';
import {refinedStreet,graniteCurb} from './street_finish.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeToy} from './toy.js?v=1012';
import {makeLooks} from './looks.js?v=1012';
import {ENTRANCES} from './entrances.js?v=1012';

export async function makeStreet(ctx, onp) {
  const {THREE, scene, W, ground, cv, ctex, img, rnd, rr, pick, U, GL} = ctx;
  const V3 = THREE.Vector3, CH = W.chunk;
  const ST = await (ctx.streetData || fetch('data/street.json', {cache: 'no-cache'}).then(r => r.json()));
  ctx.medFix = await fetch('data/med_fix.json', {cache: 'no-cache'}).then(r => r.json()).catch(() => null);   // 地编：check_blockers.py --fix 的结果（挖开的绿化带、不要的护栏小段）   // 加载提速：用 main.js 开局拉好的那一份
  const tmpO = new THREE.Object3D();
  const hsh = (x, z) => {const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s);};

  // ---------- 材质 ----------
  const paveD = img('concrete_pavement'), paveN = img('concrete_pavement', 'nor', false);
  const sideMat = new THREE.MeshStandardMaterial({map: paveD, normalMap: paveN, roughness: .91, color: refinedStreet?'#dadbd8':'#d6d3cc'});
  // 人行道、路缘石夜里也吃灯光图
  // litSh：着色器里加「路灯灯光图」：夜里 = 自身颜色 × 脚下灯光图 × k + 自身颜色 × fill（fill：不在路灯下也看得出人形）
  const litSh = (s, k = 2.2, fill = 0) => {s.uniforms.tLight = U.tLight; s.uniforms.uLB = U.uLB; s.uniforms.uNight = U.uNight;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvLW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLW;uniform float uNight;uniform sampler2D tLight;uniform vec4 uLB;vec3 LM(vec3 w){vec2 q=(w.xz-uLB.xy)/uLB.zw;return texture2D(tLight,q).rgb;}').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(LM(vLW)*${k.toFixed(2)}+${fill.toFixed(2)})*uNight;`);};
  const lit = m => {m.onBeforeCompile = s => litSh(s);
    m.customProgramCacheKey = () => 'lit' + m.uuid;};
  lit(sideMat);
  paveD.repeat.set(1, 1);
  const curbMat = new THREE.MeshStandardMaterial({map: refinedStreet?graniteCurb(cv,ctex):img('granite_tile'), color: refinedStreet?'#f9f8f5':'#d9d6cf', roughness: .7});
  lit(curbMat);
  const vcMat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .6, metalness: .1});
  const sideGlow = c => {};

  // 带顶点色的小模型
  const col = (g, c) => {const n = g.attributes.position.count, a = new Float32Array(n * 3), cc = new THREE.Color(c); for (let i = 0; i < n; i++) {a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b;} g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.index ? g.toNonIndexed() : g;};
  const box = (w, h, d, x, y, z, c) => col(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
  const cyl = (r0, r1, h, x, y, z, c, n = 10) => col(new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z), c);
  const M = (...gs) => mergeGeometries(gs.map(g => {const q = g.clone(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(k)) q.deleteAttribute(k); return q;}));
  const remember=streetObjects(ctx,ST.bus);
  const FURN = {
    bin: M(box(.48, .95, .48, -.27, .475, 0, '#2a6aa8'), box(.48, .95, .48, .27, .475, 0, '#5c6166'), box(.5, .05, .5, -.27, .97, 0, '#1f4f80'), box(.5, .05, .5, .27, .97, 0, '#3e4246')),
    bollard: M(cyl(.09, .11, .8, -1.2, .4, 0, '#8d9296'), cyl(.09, .11, .8, 0, .4, 0, '#8d9296'), cyl(.09, .11, .8, 1.2, .4, 0, '#8d9296'), cyl(.1, .1, .08, 0, .78, 0, '#e8b030')),
    hydrant: M(cyl(.14, .16, .62, 0, .31, 0, '#c4261d'), cyl(.17, .17, .06, 0, .64, 0, '#a51e17'), crafted ? cyl(.06,.06,.386,0,0,0,'#d6d6d6').rotateZ(Math.PI/2).translate(0,.449,0) : cyl(.06, .06, .3, 0, .45, 0, '#d6d6d6').rotateZ(Math.PI / 2)),
    bench: M(box(1.7, .07, .46, 0, .46, 0, '#8a5a35'), box(1.7, .4, .06, 0, .74, -.21, '#8a5a35'), box(.06, .46, .44, -.75, .23, 0, '#3a3c3e'), box(.06, .46, .44, .75, .23, 0, '#3a3c3e')),
    sign: M(cyl(.04, .04, 2.9, 0, 1.45, 0, '#9aa0a5'), col(new THREE.CylinderGeometry(.33, .33, .04, 20).rotateX(Math.PI / 2).translate(0, 2.55, .04), '#2457a6'), col(new THREE.CylinderGeometry(.27, .27, .045, 20).rotateX(Math.PI / 2).translate(0, 2.55, .045), '#f4f4f4')),
    grate: M(box(1.4, .05, 1.4, 0, .17, 0, '#3a3a36'), box(1.5, .17, .08, 0, .085, .71, '#bdbab2'), box(1.5, .17, .08, 0, .085, -.71, '#bdbab2'), box(.08, .17, 1.5, .71, .085, 0, '#bdbab2'), box(.08, .17, 1.5, -.71, .085, 0, '#bdbab2')),
  };
  // 红绿灯：灯杆 + 横臂 + 灯箱；三个灯另用发光材质（全城统一按时间切换）
  const tlPole = M(cyl(.1, .13, 6, 0, 3, 0, '#7d8388'), cyl(.13, .13, .1, 0, 6, 0, '#6a7075')), tlArm = M(box(.12, .12, 1, 0, 5.8, .5, '#7d8388'));
  const TL = {red: new THREE.MeshStandardMaterial({color: '#3a0d0b', emissive: '#ff2a1a', emissiveIntensity: 0}), yel: new THREE.MeshStandardMaterial({color: '#3a2a08', emissive: '#ffb020', emissiveIntensity: 0}), grn: new THREE.MeshStandardMaterial({color: '#0b2a12', emissive: '#22ff66', emissiveIntensity: 0})};
  const tlBox = M(box(.42, 1.15, .32, 0, 0, 0, '#202326'));
  const tlLamp = new THREE.CircleGeometry(.12, 16);

  // ---------- 每块的近景细节 ----------
  function pipR(r, x, z) {let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const xi = r[i][0], zi = r[i][1], xj = r[j][0], zj = r[j][1]; if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) c = !c;} return c;}
  function densify(ring, step = 5) {   // 地编 降面数（2026-11-30）：原 3 米一段；地形是 10 米格子双线性插值，5 米一段贴地照样贴得住，人行道面数少四成
const out = []; for (let k = 0; k < ring.length; k++) {const a = ring[k], b = ring[(k + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / step)); for (let s = 0; s < n; s++) out.push([a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n]);} return out;}
  function sideMesh(c) {
    const pos = [], uv = [], rf = ctx.refine, dg = ctx.deckGrade;   // 精修过的人行道、路缘石由 path_refine.js 画
    for (const r of c.d.side) {
      const outer = densify(r[0]), holes = r.slice(1).map(h => densify(h));
      if (outer.length < 3) continue;
      let tris; try {tris = THREE.ShapeUtils.triangulateShape(outer.map(p => new THREE.Vector2(p[0], p[1])), holes.map(h => h.map(p => new THREE.Vector2(p[0], p[1]))));} catch (e) {continue;}
      const all = [...outer, ...holes.flat()];
      for (const t of tris) {
        let [a, b, d] = t.map(k => all[k]);
        if ((b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]) < 0) [b, d] = [d, b];
        for (const f0 of rf ? rf.split(a, b, d) : [[a, b, d]]) for (const f of dg ? dg.split(...f0) : [f0]) for (const q of f) {pos.push(q[0], ground(q[0], q[1]) + .15, q[1]); uv.push(q[0] / 2.6, q[1] / 2.6);}
      }
    }
    if (!pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const n = new Float32Array(pos.length); for (let k = 1; k < n.length; k += 3) n[k] = 1; g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    const m = new THREE.Mesh(g, sideMat); m.receiveShadow = true; return m;
  }
  // 路缘石：车道边上、外面是人行道的那一段
  function curbMesh(c) {
    const x0 = c.i * CH, z0 = c.j * CH;
    const [rc, rg] = cv(256, 256); rg.fillStyle = '#fff';
    for (const r of c.d.side) {rg.beginPath(); for (const ring of r) {ring.forEach(([x, z], k) => k ? rg.lineTo(x - x0, z - z0) : rg.moveTo(x - x0, z - z0)); rg.closePath();} rg.fill('evenodd');}
    const px = rg.getImageData(0, 0, 256, 256).data;
    const isSide = (x, z) => {const a = Math.floor(x - x0), b = Math.floor(z - z0); if (a < 0 || b < 0 || a > 255 || b > 255) return false; return px[(b * 256 + a) * 4] > 100;};
    const pos = [], nrm = [], uv = [];
    const onB = v => Math.abs(v - Math.round(v / CH) * CH) < .05;
    for (const r of c.d.car) r.forEach((ring, ri) => {
      let A = 0; for (let k = 0; k < ring.length; k++) {const a = ring[k], b = ring[(k + 1) % ring.length]; A += a[0] * b[1] - b[0] * a[1];}
      const sg = (A > 0 ? 1 : -1) * (ri === 0 ? 1 : -1);
      for (let k = 0; k < ring.length; k++) {
        const a = ring[k], b = ring[(k + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
        if (L < .2) continue;
        if ((onB(a[0]) && onB(b[0]) && Math.abs(a[0] - b[0]) < .05) || (onB(a[1]) && onB(b[1]) && Math.abs(a[1] - b[1]) < .05)) continue;
        const nx = dz / L * sg, nz = -dx / L * sg;
        const dg = ctx.deckGrade?.on, near = dg && [0, .25, .5, .75, 1].some(t => dg(a[0] + dx * t + nx, a[1] + dz * t + nz)), steps = Math.max(1, Math.ceil(L / (near ? 1 : 5)));   // 地编 降面数：路缘石原 3 米一段
        for (let s = 0; s < steps; s++) {
          const t0 = s / steps, t1 = (s + 1) / steps, ax = a[0] + dx * t0, az = a[1] + dz * t0, bx = a[0] + dx * t1, bz = a[1] + dz * t1;
          const mx = (ax + bx) / 2, mz = (az + bz) / 2;
          if (!isSide(mx + nx * 1.2, mz + nz * 1.2) || ctx.refine?.cut(mx, mz) || near && dg(mx + nx * .5, mz + nz * .5)) continue;
          const ya = ground(ax, az), yb = ground(bx, bz), h = .17, w = .22;
          // 立面（朝马路）+ 顶面
          const f = [[ax, ya - .05, az], [bx, yb + h, bz], [bx, yb - .05, bz], [ax, ya - .05, az], [ax, ya + h, az], [bx, yb + h, bz]];
          for (let k = 0; k < 6; k++) {
            const q = f[k];
            pos.push(...q); nrm.push(-nx, 0, -nz);
            if (refinedStreet) {
              const start = k === 0 || k === 3 || k === 4, top = k === 1 || k === 4 || k === 5;
              uv.push((start ? t0 : t1) * L, top ? .493 : .02);
            } else uv.push((q[0] + q[2]) / 2, q[1] * 2);
          }
          const t = [[ax, ya + h, az], [bx + nx * w, yb + h, bz + nz * w], [bx, yb + h, bz], [ax, ya + h, az], [ax + nx * w, ya + h, az + nz * w], [bx + nx * w, yb + h, bz + nz * w]];
          for (const q of t) {pos.push(...q); nrm.push(0, 1, 0); if(refinedStreet){
            const u=q[0]-a[0],v=q[2]-a[1];
            uv.push((u*dx+v*dz)/L,.51+(u*nx+v*nz)*2);
          }else uv.push(q[0] / 1.5, q[2] / 1.5);}
        }
      }
    });
    if (!pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, curbMat); m.receiveShadow = true; m.castShadow = true; return m;
  }
  curbMat.side = THREE.DoubleSide;
  function inst(geo, mat, items, fn) {
    if (!items.length) return null;
    const m = new THREE.InstancedMesh(geo, mat, items.length);
    items.forEach((it, k) => {fn(it); tmpO.updateMatrix(); m.setMatrixAt(k, tmpO.matrix);});
    m.castShadow = true; m.receiveShadow = true; return m;
  }
  // 静态小物件合并成一个网格（比实例化少很多次绘制）
  function bake(list) {   // list: [geo, matrix]
    if (!list.length) return null;
    const gs = list.map(([g, m]) => g.clone().applyMatrix4(m));
    const mesh = new THREE.Mesh(mergeGeometries(gs), vcMat); mesh.castShadow = true; mesh.receiveShadow = true; return mesh;
  }
  const mat4 = (x, y, z, ry, sx = 1, sy = 1, sz = 1) => {tmpO.position.set(x, y, z); tmpO.rotation.set(0, ry, 0); tmpO.scale.set(sx, sy, sz); tmpO.updateMatrix(); return tmpO.matrix.clone();};
  const flow = streetRhythm(ctx,ST,ground);
  // 生图建模 12-18（总策划：street.update 偶尔一帧很长）：栏杆重排分帧、放车放人限时、桥上车道按格子找；?oldstreetslice 退回原来的做法
  let SLICE = !/[?&]oldstreetslice\b/.test(location.search); ctx.streetSlice = v => {if (v !== undefined) SLICE = !!v; return SLICE;};   // 测量时同一页面来回切
  const lights = [];   // 红绿灯：组号决定先红还是先绿
  const benchQ = []; let crowd = null;   // 路人怎么走（street_crowd.js），下面行人那一节建；长椅先记着
  function furniture(c) {
    const out = [];
    const by = {};
    for (const f of c.d.fu || []) (by[f[2]] = by[f[2]] || []).push(f);
    const BK = [], parts=[];
    const padAt = (x, z, kind) => ctx.nearStopPole?.(x,z,kind) || !!ctx.refine?.ours(x, z) || !!ctx.deckGrade?.on(x, z) || !!(ctx.metroPadAt && ctx.metroPadAt(x, z)) || !!(ctx.noProp && ctx.noProp(x, z)) || (ctx.groundHoles || []).some(h => {const dx = x - h.x, dz = z - h.z; return Math.abs(dx * h.s + dz * h.c) < h.hl + 1.2 && Math.abs(dx * h.c - dz * h.s) < h.hw + 1.2;});   // 地台被车道切掉的地方：楼梯口挖洞范围外扩 1.2 米也算   // 生图建模 2026-12-01：地铁口铺装地台里不摆街具、树池（口挪到人行道上以后，树池压在楼梯口上，从雨棚下往下看像一块斜插的板；树本来就被 metro.js 的 noTree 跳过了）
    for (const [tp, arr] of Object.entries(by)) for (const [x, z, , a] of arr) if (!padAt(x, z, tp)) {
      const m=mat4(x,ground(x,z)+.15,z,a+(tp==='bench'?Math.PI:0));
      BK.push([FURN[tp],m]);if(remember)parts.push([tp,m]);
    }
    for (const [x, z, , a] of by.bench || []) if (newWalk && !padAt(x, z, 'bench')) benchQ.push([x, z, a + Math.PI, ground(x, z) + .15]);   // 路人会去坐（street_crowd.js）
    // 树池：行道树脚下
    for (const [x, z, ty] of c.d.t || []) if ((ty === 1 || ty === 3) && !padAt(x, z) && (!crafted || !ctx.noTree?.(x,z,1))) {const gs = [ground(x, z), ground(x - .75, z - .75), ground(x + .75, z - .75), ground(x - .75, z + .75), ground(x + .75, z + .75)], lo = Math.min(...gs), hi = Math.max(...gs); {const m=mat4(x, lo, z, 0, 1, (hi - lo + .17) / .17, 1);BK.push([FURN.grate,m]);if(remember)parts.push(['grate',m]);}}   // 地编 12-13：坡上的树池按最低角落地、石框往上砌到最高角（原来按中心放，一边悬空一边埋进地里）
    // 红绿灯：每道斑马线一根，立在来车方向的右手边，横臂伸到路上
    const zs = c.d.z || [];
    if (zs.length) {
      const P = [], HB = [], LR = [], LY = [], LG = [];
      for (const zz of zs) {
        flow.register(zz);
        // 地编 12-03 地面道路标准化：灯杆位置由 build_world.py 定好（只立在人行道 / 隔离带上，没地方立的不立）：[x, z, a, w, 长, 有灯, 杆x, 杆z, 横臂朝向x, 横臂朝向z, 横臂长]；老数据（4 项）照原来的算法
        const [x, z, a, w] = zz; if (zz.length > 4 && !(zz[5] && zz.length > 10)) continue;
        const ux = Math.sin(a), uz = Math.cos(a), hx = -ux, hz = -uz;
        let rx = -hz, rz = hx, px = x + rx * (w / 2 + 1.1) + ux * 2.5, pz = z + rz * (w / 2 + 1.1) + uz * 2.5, L = Math.min(5, w * .35);
        if (zz.length > 10) {px = zz[6]; pz = zz[7]; rx = -zz[8]; rz = -zz[9]; L = zz[10];}
        const y = ground(px, pz) + .15, yaw = Math.atan2(-rx, -rz), hx2 = px - rx * L, hz2 = pz - rz * L;
        P.push([px, y, pz, yaw, L]);
        HB.push([hx2, y + 5.25, hz2, Math.atan2(ux, uz)]);
        const grp = (Math.abs(Math.round(a / (Math.PI / 2))) % 2);
        lights.push(grp);
        LR.push([hx2 + ux * .17, y + 5.55, hz2 + uz * .17, Math.atan2(ux, uz), grp]);
      }
      // 灯杆：横臂朝 -right
      for (const [x, y, z, r, L] of P) {BK.push([tlPole, mat4(x, y, z, r)]); BK.push([tlArm, mat4(x, y, z, r, 1, 1, L)]);}
      for (const [x, y, z, r] of HB) BK.push([tlBox, mat4(x, y, z, r)]);
      for (const [mat, dy] of [[TL.red, .35], [TL.yel, 0], [TL.grn, -.35]]) {
        for (const grp of [0, 1]) {
          const items = LR.filter(l => l[4] === grp);
          const mm = grp === 0 ? mat : mat.userData.alt || (mat.userData.alt = mat.clone());
          const m = inst(tlLamp, mm, items, ([x, y, z, r]) => {tmpO.position.set(x, y - .35 + dy, z); tmpO.rotation.set(0, r, 0); tmpO.scale.set(1, 1, 1);});
          if (m) {m.castShadow = false; out.push(m);}
        }
      }
    }
    remember?.(c,parts);
    const bm = bake(BK); if (bm) out.push(bm);
    return out.filter(Boolean);
  }

  // ---------- 车 ----------
  // 玩具风（宣传图）：路上的车都换成圆滚滚的玩具车，一种车型一种颜色，各自合成一个带顶点色的几何体
  const TOYS = makeToy(THREE, {lo: !/noperf/.test(location.search)});
  const CARN = ['sedan', 'sedan-sports', 'hatchback-sports', 'suv', 'suv-luxury', 'taxi', 'taxi', 'van', 'delivery', 'truck'];
  const CLEN = {truck: 6.6, delivery: 6.6, van: 4.2, suv: 3.9, 'suv-luxury': 3.9};
  setTimeout(() => {if (ctx.traffic) ctx.traffic.CLEN = CLEN;}, 0);
  const CDEF = {sedan: ['car', '#f2786b'], 'sedan-sports': ['car', '#f6c94a'], 'hatchback-sports': ['car', '#6fb6ec'], suv: ['suv', '#a98be0'], 'suv-luxury': ['suv', '#f4f2ea'],
    taxi: ['taxi', '#4fc3a1'], van: ['van', '#8fd0ee'], delivery: ['truck', '#f28a2e'], truck: ['truck', '#5fb85a']};
  const carMat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .5, metalness: 0}); carMat.userData.noToy = true;
  const CARG = {};
  for (const n of new Set(CARN)) {const [k, col] = CDEF[n]; const g = mergeGeometries(TOYS.bake(TOYS.vehicle(k, col))); CARG[n] = {g, mat: carMat};}
  // 生图建模（汽车第二批）：街上车流换成 assets/cars 的街车模型（street_cars.js：每款近 / 远两档实例化、BRT 高架、观光车、共享单车）；模型读好之前先用上面的玩具车
  const SCAR = (await import('./street_cars.js?v=1012')).makeStreetCars(ctx, {ST, ground});
  Object.assign(CLEN, SCAR.CLEN);
  onp?.(.3);
  // 路边停车（每块近景）
  function parked(c) {
    if (!/[?&]parked\b/.test(location.search)) return [];   // 用户 12-04：「路边不要停车，车辆越少越好，不然容易撞到人」→ 默认不摆路边停车；?parked 看原样
    const pk = c.d.pk || [];
    if (!pk.length) return [];
    const by = {};
    if (SCAR.ok) {const gs = []; for (const [x, z, a] of pk) {const g = SCAR.parkedGeo(hsh(x, z)); if (g) gs.push(g.clone().applyMatrix4(mat4(x, ground(x, z), z, a)));}   // 新街车模型（远处那档）
      if (!gs.length) return []; const m = new THREE.Mesh(mergeGeometries(gs), SCAR.mat); m.castShadow = true; m.receiveShadow = true; return [m];}
    pk.forEach(p => {const n = CARN[Math.floor(hsh(p[0], p[1]) * CARN.length)]; if (n === 'truck' || n === 'delivery') return; (by[n] = by[n] || []).push(p);});
    const gs = [];
    for (const [n, arr] of Object.entries(by)) for (const [x, z, a] of arr) gs.push(CARG[n].g.clone().applyMatrix4(mat4(x, ground(x, z), z, a)));
    if (!gs.length) return [];
    const m = new THREE.Mesh(mergeGeometries(gs), CARG.sedan.mat); m.castShadow = true; m.receiveShadow = true; return [m];
  }
  // 车流：车道线首尾相接成网；只在镜头附近放车
  linkTraffic(ST.lanes);
  ctx.zhonggu?.connect(ST.lanes);
  const mkL = l => {const p = l.p, L = [0]; for (let k = 1; k < p.length; k++) L.push(L[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1])); return {p, L, len: L[L.length - 1], v: l.v, tunnel:l.tunnel, deck: l.deck, cars: []};}, LN = ST.lanes.map(mkL), LA = LN.concat(deckLanes(ctx, ground).map(mkL));   // 地编 12-18：LA 多了高架主线车道（deck_traffic.js，同一批车），路人只看地面的 LN
  const startH = new Map();
  const hk = (x, z) => Math.round(x / 8) + ',' + Math.round(z / 8);
  LA.forEach((l, i) => {const [x, z] = l.p[0]; const k = hk(x, z); if (!startH.has(k)) startH.set(k, []); startH.get(k).push(i);});
  function nextLane(l,car) {
    const [x, z] = l.p[l.p.length - 1], c = [];
    const [px, pz] = l.p[l.p.length - 2] || l.p[0];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const lst = startH.get((Math.round(x / 8) + a) + ',' + (Math.round(z / 8) + b)); if (!lst) continue;
      for (const i of lst) {const q = LA[i]; if (q === l) continue; const [sx, sz] = q.p[0]; if (Math.hypot(sx - x, sz - z) > 9) continue;
        // 别掉头：新车道方向和来的方向夹角 < 120°
        const [nx, nz] = q.p[Math.min(2, q.p.length - 1)], d1x = x - px, d1z = z - pz, d2x = nx - sx, d2z = nz - sz;
        if ((d1x * d2x + d1z * d2z) / ((Math.hypot(d1x, d1z) * Math.hypot(d2x, d2z)) || 1) < -.5) continue;
        if ((l.deck || q.deck) && Math.abs(laneEndY(q, ground, 0) - laneEndY(l, ground, 1)) > 1.5) continue;   // 地编 12-18：桥上桥下不互接
        c.push(q);}
    }
    if (l.deck) {const nb = c.filter(q => Math.hypot(q.p[0][0] - x, q.p[0][1] - z) < 2.5); if (nb.length) c.splice(0, c.length, ...nb);}   // 桥上顺着本车道往下接，不在接缝处横跨几条道
    if (car?.own) {const dk = c.filter(q => q.deck); if (dk.length) c.splice(0, c.length, ...dk); else car.offDeck = true;}   // 桥上专用车只接桥上的车道；没桥可接就开下去，看不见时收掉
    if(!flow.old){
      const free=c.filter(q=>q.len>1 && SCAR.keep(car,q) && !q.cars.some(v=>v.s<7));
      if(free.length){
        // 有多条出路时优先避开排长队的路段，随机性只用于同等通畅的岔路。
        const min=Math.min(...free.map(q=>q.cars.length/q.len));
        const open=free.filter(q=>q.cars.length/q.len<=min+.016);
        return open[Math.floor(Math.random()*open.length)];
      }
      return null;
    }
    return c.length ? c[Math.floor(Math.random() * c.length)] : null;
  }
  const NCAR = /[?&]morecars\b/.test(location.search) ? 70 : 28;   // 路上的车不要太多（玩家反馈）；用户 12-04 再减：车越少越好，70 → 28，?morecars 回到 70
  const carMesh = {};
  const types = [...new Set(CARN)];
  for (const n of types) {const m = new THREE.InstancedMesh(CARG[n].g, CARG[n].mat, NCAR); m.count = 0; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); carMesh[n] = m;}
  // 车灯：前白后红的小方块，夜里亮
  const headM = new THREE.MeshBasicMaterial({color: '#fff6dc'}), tailM = new THREE.MeshBasicMaterial({color: '#ff2a1a'});
  const lampG = new THREE.BoxGeometry(.32, .12, .05);
  const heads = new THREE.InstancedMesh(lampG, headM, NCAR * 2), tails = new THREE.InstancedMesh(lampG, tailM, NCAR * 2);
  heads.frustumCulled = tails.frustumCulled = false; heads.count = tails.count = 0; scene.add(heads, tails);
  ctx.onTod.push(t => {heads.visible = tails.visible = t.night > .3;});
  const cars = []; ctx.traffic = {cars, CLEN};   // CLEN 直接给（上面 setTimeout 那句在 await 之后会先跑，那时 ctx.traffic 还没有） ctx.peds = null;
  const posAt = (l, s) => {let k = 0, lo = 0, hi = l.L.length - 1; while (lo < hi) {const m = (lo + hi + 1) >> 1; if (l.L[m] <= s) lo = m; else hi = m - 1;} k = Math.min(lo, l.p.length - 2); const t = (s - l.L[k]) / ((l.L[k + 1] - l.L[k]) || 1); const a = l.p[k], b = l.p[k + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])];};
  const DL = LA.filter(l => l.deck);
  // 地编 12-18（总策划：桥上看着还是空）：另加一批只跑高架的车，不算进上面的地面车数。镜头 600 米圈里的桥上车道，连原来开上桥的车一起凑到每条道每公里 2.7 辆
  //   （主线一个方向三条道 ≈ 8 辆/公里），差多少补多少，最多 30 辆；只在看不见的地方放，多了先收看不见的；走到桥头没桥接就开下去、看不见时收掉。?olddeckfleet 关掉
  const RD = 600, DECKFLEET = DL.length && !/[?&]olddeckfleet\b/.test(location.search), OWN = {x: 1e9, z: 1e9, seg: [], acc: [], L: 0, want: 0};
  // 生图建模 12-18：桥面各小段按 200 米格子登记一次，镜头挪 40 米时只看附近的格子（原来每次扫全城桥面，一次 2～8 毫秒）；顺序和原来一样：车道先后、段先后
  const DG = new Map(); DL.forEach((l, li) => {for (let k = 1; k < l.p.length; k++) {const a = l.p[k - 1], b = l.p[k], key = Math.floor((a[0] + b[0]) / 400) * 8192 + Math.floor((a[1] + b[1]) / 400); let q = DG.get(key); if (!q) DG.set(key, q = []); q.push(li * 1e5 + k);}});
  function spawnOwn(fx, fz, nOwn) {
    if (!SCAR.ok) return;
    if (Math.hypot(fx - OWN.x, fz - OWN.z) > 40) {   // 镜头走 40 米以上才重算圈里有哪些桥面段
      OWN.x = fx; OWN.z = fz; OWN.seg = []; OWN.acc = []; OWN.L = 0;
      const seg = (l, k) => {const a = l.p[k - 1], b = l.p[k]; if (Math.hypot((a[0] + b[0]) / 2 - fx, (a[1] + b[1]) / 2 - fz) > RD) return;
        const s0 = Math.max(15, l.L[k - 1]), s1 = Math.min(l.len - 15, l.L[k]); if (s1 > s0) {OWN.seg.push([l, s0, s1]); OWN.acc.push(OWN.L += s1 - s0);}};
      if (SLICE) {const ids = []; for (let i = Math.floor((fx - RD) / 200); i <= Math.floor((fx + RD) / 200); i++) for (let j = Math.floor((fz - RD) / 200); j <= Math.floor((fz + RD) / 200); j++) {const q = DG.get(i * 8192 + j); if (q) for (const v of q) ids.push(v);}
        ids.sort((a, b) => a - b); for (const v of ids) seg(DL[Math.floor(v / 1e5)], v % 1e5);}
      else for (const l of DL) for (let k = 1; k < l.p.length; k++) seg(l, k);
    }
    let reg = 0; for (const c of cars) if (!c.own && c.l.deck && Math.hypot(c.x - fx, c.z - fz) < RD) reg++;
    OWN.want = Math.max(0, Math.min(30, Math.round(OWN.L * .0027 * (flow.old ? 1 : Math.min(1, flow.cycle.vehicles / .75))) - reg));   // 跟地面一样按钟点：白天满，半夜约四成
    for (let k = 0, tries = 0; nOwn + k < OWN.want && k < 2 && tries < 12; tries++) {
      const r = Math.random() * OWN.L; let i = 0; while (OWN.acc[i] < r) i++; const g = OWN.seg[i]; if (!g) continue;
      const [l, s0, s1] = g, s = s0 + Math.random() * (s1 - s0), [x, z] = posAt(l, s), y = deckY(l, s);
      if (!flow.allow(x, z, true, y) || l.cars.some(c => Math.abs(c.s - s) < 14)) continue;
      const t = SCAR.pick(l); if (!t || t === 'cart_sightseeing') continue;
      const car = {l, s, v: l.v * rr(.8, 1), t, yaw: posAt(l, s)[2], x, z, y, own: 1}; l.cars.push(car); cars.push(car); k++;
    }
  }
  function spawn(fx, fz, R) {
    let nd = 0, no = 0; for (const c of cars) if (c.own) no++; else if (c.l.deck) nd++; const full = nd >= (cars.length - no) * .35;   // 桥上最多占三成五，地面别空
    const dn = full ? [] : DL.filter(l => {const q = l.p[l.p.length >> 1]; return Math.hypot(q[0] - fx, q[1] - fz) < R;});   // 地编 12-18：镜头附近有高架，放车时三成先挑桥上的车道（车总数不变）
    for (let tries = 0; tries < 20; tries++) {
      const l = dn.length && Math.random() < .3 ? dn[Math.floor(Math.random() * dn.length)] : LA[Math.floor(Math.random() * LA.length)];
      if (full && l.deck) continue;
      const s = Math.random() * l.len, [x, z] = posAt(l, s);
      const d = Math.hypot(x - fx, z - fz);
      if (d > R || d < 40 || !flow.allow(x,z,true,l.deck?deckY(l,s):undefined)) continue;
      // 玩法设计 12-03（用户：「道路太小，车堵住」）：路口附近（车道两头 15 米）不放车；窄路（限速 7 m/s 以下的小路，占一半车道）只放三成
      if (s < 15 || s > l.len - 15) continue;
      if (l.v <= 7 && Math.random() > .35) continue;
      if (l.cars.some(c => Math.abs(c.s - s) < 12)) continue;
      const t = (SCAR.ok && SCAR.pick(l)) || types[Math.floor(Math.random() * types.length)];
      const car = {l, s, v: l.v * rr(.7, 1), t, yaw: 0, x, z, vm: /ebike|trike|cart/.test(t) ? rr(.45, .6) : undefined};   // 电动车、三轮、观光车开得慢
      car.yaw=posAt(l,s)[2];
      l.cars.push(car); cars.push(car); return;
    }
  }
  const mm = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), one = new V3(1, 1, 1), pv = new V3();
  const walkingAcross=[];
  function carsUpdate(dt, f) {
    walkingAcross.length=0;
    if(!flow.old)for(const p of peds)if(p.p.cross&&!p.atCurb)walkingAcross.push(p);
    const R = 520;
    let nOwn = 0; for (const c of cars) if (c.own) nOwn++;
    const targetCount=flow.old?NCAR:Math.round(NCAR*flow.cycle.vehicles);
    // 离场需先离开视野。车道和绘制实例在同一次更新中释放。
    for (let i = cars.length - 1; i >= 0; i--) {const c = cars[i]; const d=Math.hypot(c.x-f.x,c.z-f.z);
      if (flow.mayRetire(c,c.own?d>RD+60||c.offDeck||c.stuck>14||nOwn>OWN.want+2&&d>175:d>R+80||!flow.old&&(c.stuck>14||cars.length-nOwn>targetCount&&d>175),true)) {c.l.cars.splice(c.l.cars.indexOf(c), 1); cars.splice(i, 1);}}
    let n = 0; const tS = performance.now(); while (cars.length - nOwn < targetCount && n++ < 6 && (!SLICE || n < 2 || performance.now() - tS < 1)) spawn(f.x, f.z, R);   // 放车每帧最多约 1 毫秒，没放完的下一帧接着放
    if (DECKFLEET) spawnOwn(f.x, f.z, nOwn);
    const cnt = {}; for (const t of types) cnt[t] = 0;
    let hc = 0;
    SCAR.begin(); const dtAll = dt;
    for (const c of cars) {
      let x, z, y;
      if (SLICE && c.y !== undefined && lazyCar(c)) {c.acc += dtAll; [x, z] = posAt(c.l, Math.min(c.s + c.v * c.acc, c.l.len - .01)); c.x = x; c.z = z; y = c.y; if (ctx.cityRace?.closed(x, z)) continue;}   // 远处这一帧不算：沿车道按攒着的时间往前画
      else {const dt = dtAll + (c.acc || 0); c.acc = 0;
      // 跟车：同车道前面 10 米内有车就减速
      let gap = 1e9; for (const o of c.l.cars) if (o !== c && o.s > c.s) gap = Math.min(gap, o.s - c.s - ((CLEN[o.t] || 3.3) + (CLEN[c.t] || 3.3)) / 2 + 3.3);   // 按车长算车距（公交 12 米）
      {const D = ctx.drive; if (D && (D.S.on || D.parked)) {const dx = D.S.x - c.x, dz = D.S.z - c.z, fw = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw), sd = Math.abs(dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw)); if (fw > 0 && fw < 16 && sd < 2.4 && Math.abs((D.S.y || 0) - (c.y ?? D.S.y ?? 0)) < 3) gap = Math.min(gap, fw - 3);}}   // 玩家的车挡在前面：跟着停
      if(!flow.old&&c.l.len-c.s<Math.max(18,c.v*2)){
        if(!c.exit||c.exit.cars.some(b=>b.s<6)){
          if(!c.retry||c.retry<=0){c.exit=nextLane(c.l,c);c.retry=.57;}
          else c.retry-=dt;
        }
        if(!c.exit||c.exit.cars.some(b=>b.s<6))gap=Math.min(gap,c.l.len-c.s+5);
      }
      if(!flow.old&&ctx.peds&&!c.l.deck){
        const ux=Math.sin(c.yaw),uz=Math.cos(c.yaw);
        for(const p of walkingAcross){
          if(!p.p.cross||p.atCurb||Math.abs(p.x-c.x)>23||Math.abs(p.z-c.z)>23)continue;
          const dx=p.x-c.x,dz=p.z-c.z,along=dx*ux+dz*uz;
          if(along>0&&along<22&&Math.abs(dx*uz-dz*ux)<3.2)gap=Math.min(gap,along-2);
        }
      }
      const target = gap < 9 ? 0 : gap < 20 ? c.l.v * .4 : c.l.v * (c.vm || (c.vm = rr(.75, 1.05)));
      c.v += (target - c.v) * Math.min(1, dt * (target < c.v ? 4 : 1));
      if (!c.l.deck && impacts.avoidTraffic(c,CLEN[c.t]||3.3)) c.v=0;
      c.s += c.v * dt;
      // 玩法设计 12-03：堵着不动超过 10 秒、又离玩家 12 米以外（不会在眼前凭空消失）→ 收掉，空出来的名额在别处重新放一辆
      c.stuck = c.v < .3 ? (c.stuck || 0) + dt : 0;
      if (flow.old&&c.stuck > 10) {const D = ctx.drive, px = D && D.S.on ? D.S.x : f.x, pz = D && D.S.on ? D.S.z : f.z; if (Math.hypot(c.x - px, c.z - pz) > 12) {c.l.cars.splice(c.l.cars.indexOf(c), 1); c.x = 1e9; continue;}}
      if (c.s >= c.l.len) {
        const nl = flow.old?nextLane(c.l,c):c.exit||nextLane(c.l,c);
        if(!flow.old&&(!nl||nl.cars.some(b=>b.s<6))){
          c.s=c.l.len-.015;c.v=0;c.exit=null;
        }else{
          const last=c.l.p[c.l.p.length-1];
          c.l.cars.splice(c.l.cars.indexOf(c),1);
          if (!nl || !SCAR.keep(c,nl)) {c.x=1e9;continue;}
          c.s-=c.l.len;c.l=nl;nl.cars.push(c);c.exit=null;c.retry=0;
          const dist=flow.old?0:Math.hypot(last[0]-nl.p[0][0],last[1]-nl.p[0][1]);
          if(dist>.08){c.entry={last,dist};c.s-=dist;}
        }
      }
      // 地图上相邻两条车道的端点可能相差数米，按经过的实际距离走完接缝。
      let a; [x,z,a]=posAt(c.l,Math.max(0,Math.min(c.s,c.l.len-.01)));
      if(c.s<0&&c.entry){
        const {dist,last}=c.entry,u=Math.min(1,-c.s/dist);
        a=Math.atan2(x-last[0],z-last[1]);x+=(last[0]-x)*u;z+=(last[1]-z)*u;
      }else c.entry=null;
      // 转向平滑
      let da = a - c.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); c.yaw += da * Math.min(1, dt * 6);
      c.x = x; c.z = z;
      if(ctx.cityRace?.closed(x,z))continue;
      y = c.y = c.l.deck ? (q => ctx.deckYAt?.(x, z, q) ?? q)(deckY(c.l, Math.max(0, Math.min(c.s, c.l.len)))) : (c.l.tunnel?ctx.zhonggu.locate(x,z)?.y:null)??(z< -7960?ctx.gaoqiRoads?.surface(x,z):null)??ground(x,z);
      }
      mm.compose(pv.set(x, y, z), q4.setFromEuler(e3.set(0, c.yaw, 0)), one);
      if (SCAR.has(c.t)) {SCAR.put(c, x, y, z); continue;}   // 新街车模型自己带车灯（夜里亮），不用下面的灯块
      carMesh[c.t].setMatrixAt(cnt[c.t]++, mm);
      if (heads.visible && hc < NCAR * 2 - 2) {
        const L = (CLEN[c.t] || 3.3) / 2, sx = Math.sin(c.yaw), sz = Math.cos(c.yaw), rx = sz, rz = -sx;
        for (const sd of [-.55, .55]) {
          mm.compose(pv.set(x + sx * L + rx * sd, y + .7, z + sz * L + rz * sd), q4, one); heads.setMatrixAt(hc, mm);
          mm.compose(pv.set(x - sx * L + rx * sd, y + .8, z - sz * L + rz * sd), q4, one); tails.setMatrixAt(hc, mm); hc++;
        }
      }
    }
    for (let i = cars.length - 1; i >= 0; i--) if (cars[i].x === 1e9) cars.splice(i, 1);
    SCAR.flush(dt, f);
    for (const t of types) {carMesh[t].count = cnt[t]; carMesh[t].visible = cnt[t] > 0; carMesh[t].instanceMatrix.needsUpdate = true;}   // 生图建模（性能）：新街车模型接上以后旧玩具车一般是空的，空的不画
    heads.count = tails.count = hc; heads.instanceMatrix.needsUpdate = tails.instanceMatrix.needsUpdate = true;
  }

  // ---------- 行人（旧版的走路动作：UV 里存部位，顶点着色器摆腿摆手） ----------
  // 行人：玩具风 Q 版小人（宣传图），六套衣服配色；腿和胳膊带部位编号，着色器照旧摆腿摆手
  // 生图建模 12-04（总策划：路人闲聊截图里两个并排走的人连衣服都一样）：6 套固定穿着 → 16 种长相（looks.js：发型、发色、肤色、上衣下装分开、大人老人小孩、高矮胖瘦）
  const PEDV = makeLooks(17, 3);  // 13 套成人服装，另保留两位老人和两位孩子
  const PEDG = PEDV.map(o => mergeGeometries(TOYS.walkerGeo(o)));
  const pedWalk = (sh, tint) => {
    if (newWalk) {walkShader(sh, {time: U.uTime, tint, far: tint ? 1 : 0}); return;}
    sh.uniforms.uT = U.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aPart;attribute float aPhase;uniform float uT;' + (tint ? 'attribute float aTint;' : ''))
      .replace('#include <begin_vertex>', `vec3 transformed=vec3(position);
    float part=floor(aPart.x*10.+.001),piv=aPart.y,ph=uT*5.2+aPhase,sw=sin(ph),an=0.;
    if(part==1.)an=sw*.32;else if(part==2.)an=-sw*.32;else if(part==3.)an=-sw*.26;else if(part==4.)an=sw*.26;
    if(part>.5){float y=transformed.y-piv,z=transformed.z,c=cos(an),s=sin(an);transformed.y=piv+y*c-z*s;transformed.z=y*s+z*c;}
    transformed.y+=abs(sin(ph))*.03;`);
    // 中、远档：一个 InstancedMesh 装所有人，衣服颜色走 instanceColor（只染 aTint=1 的衣服部分）
    if (tint) sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', 'vColor = vec3(1.0); vColor *= color; vColor = mix(vColor, vColor * instanceColor.xyz, aTint);');
  };
  const pedMat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .8});
  pedMat.onBeforeCompile = sh => {pedWalk(sh, false); litSh(sh, 1.6, .22); crowdShader(ctx,sh,false);}; pedMat.customProgramCacheKey = () => newWalk ? 'ped-lit-walk' : 'ped-lit';   // 生图建模 12-03（总策划：夜里路人是黑影）：行人原来不吃路灯灯光图，夜里只剩月光 → 黑剪影；照人行道加灯光图 + 一点底光
  const pedMatT = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .8});
  pedMatT.onBeforeCompile = sh => {pedWalk(sh, true); litSh(sh, 1.6, .22); crowdShader(ctx,sh,true,sharedFaces?PEDV:null);}; pedMatT.customProgramCacheKey = () => newWalk ? 'ped-tint-lit-walk' : 'ped-tint-lit';
  // ---- 行人分档（生图建模 · 性能 2026-11-30）：近处 30 米内原样（2.2k 面、六套衣服）；
  //      中档 90 米内（ctx.pedLod 可调，near 设成 1e9 就是原来全用近处版，对比用）简化小人（胶囊 / 球分段减少，去掉眼睛高光、腮红、小嘴，约 0.9k 面）；再远是剪影（方块身子 + 圆脑袋 + 头发，约 0.2k 面、不投影）
  const PL = ctx.pedLod = {near: 30, mid: 90}, SHIRT = '#ff00ff', PED_NOWHERE = new THREE.Sphere(new THREE.Vector3(0, -1e7, 0), 0);
  const pedTintGeo = geos => {   // 合并 + 把占位的品红衣服换成白色、标 aTint=1
    const g = mergeGeometries(geos), C = g.attributes.color, n = C.count, t = new Float32Array(n);
    for (let i = 0; i < n; i++) if (C.getX(i) > .95 && C.getY(i) < .05 && C.getZ(i) > .95) {C.setXYZ(i, 1, 1, 1); t[i] = 1;}
    g.setAttribute('aTint', new THREE.BufferAttribute(t, 1)); return g;
  };
  const pedMidGeo = sharedFaces?(newWalk?addPhone(THREE,distantWalker(THREE,false,true),true):distantWalker(THREE,false)):(() => {
    const T3 = {...THREE,
      CapsuleGeometry: class extends THREE.CapsuleGeometry {constructor(r, l) {super(r, l, 2, 6);}},
      SphereGeometry: class extends THREE.SphereGeometry {constructor(r, w = 32, h = 16, ...o) {super(r, Math.min(w, 10), Math.min(h, 7), ...o);}}};
    const TM = makeToy(T3, {lo: true}), ch = TM.chibi({shirt: SHIRT, pants: '#3f4652', hair: '#3a2c26'}), {legs, arms} = ch.userData, drop = [];
    ch.traverse(o => {if (o.isMesh) {o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y) < .041) drop.push(o);}});
    drop.forEach(o => o.parent.remove(o));
    const partOf = o => {for (let p = o; p; p = p.parent) {const i = legs.indexOf(p); if (i >= 0) return [(1 + i) / 10, p.position.y]; const j = arms.indexOf(p); if (j >= 0) return [(3 + j) / 10, p.position.y];} return [0, 0];};
    return pedTintGeo(TM.bake(ch, partOf));
  })();
  const pedFarGeo = sharedFaces?distantWalker(THREE,true,newWalk):(() => {
    const out = [], col = (g, c, part = [0, 0]) => {
      g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
      const n = g.attributes.position.count, cc = new THREE.Color(c), ca = new Float32Array(n * 3), pa = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {ca.set([cc.r, cc.g, cc.b], i * 3); pa.set(part, i * 2);}
      g.setAttribute('color', new THREE.BufferAttribute(ca, 3)); g.setAttribute('aPart', new THREE.BufferAttribute(pa, 2)); out.push(g);
    };
    for (const [i, sd] of [[0, -1], [1, 1]]) {
      col(new THREE.BoxGeometry(.18, .52, .2).translate(sd * .11, .32, 0), '#3f4652', [(1 + i) / 10, .56]);          // 腿（连鞋）
      col(new THREE.BoxGeometry(.13, .36, .13).translate(sd * .28, .8, 0), SHIRT, [(3 + i) / 10, .97]);              // 胳膊
    }
    col(new THREE.BoxGeometry(.46, .46, .3).translate(0, .8, 0), SHIRT);                                                // 身子
    col(new THREE.SphereGeometry(.3, 8, 6).scale(1, .96, .95).translate(0, 1.32, 0), '#f6d2b8');                        // 头
    col(new THREE.SphereGeometry(.315, 8, 3, 0, Math.PI * 2, 0, Math.PI * .52).rotateX(-.35).translate(0, 1.34, -.02), '#3a2c26');   // 头发
    return pedTintGeo(out);
  })();
  const PEDC = PEDV.map(o => new THREE.Color(o.shirt));
  const PP = [...ST.peds, ...(ctx.pedPaths || [])].map(p => {const L = [0]; for (let k = 1; k < p.p.length; k++) L.push(L[k - 1] + Math.hypot(p.p[k][0] - p.p[k - 1][0], p.p[k][1] - p.p[k - 1][1])); return {p: p.p, L, len: L[L.length - 1], w: p.w, n: p.n, y: p.y, ys: p.ys};});   // ys：每个点自己的高度（车站坡道、楼梯）
  const PW = []; PP.forEach((p, i) => {for (let k = 0; k < p.n * Math.max(1, Math.round(p.len / 60)); k++) PW.push(i);});   // 按长度和热闹程度抽
  const NPED = 420;
  const pedIM = (g, mat, shadow) => {const ph = new Float32Array(NPED); for (let k = 0; k < NPED; k++) ph[k] = Math.random() * 6.3; g.setAttribute('aPhase', new THREE.InstancedBufferAttribute(ph, 1)); const m = new THREE.InstancedMesh(g, mat, NPED); m.count = 0; m.castShadow = shadow; m.frustumCulled = true; m.boundingSphere = PED_NOWHERE; scene.add(m); return m;};
  // 空的档位不画：不动 visible（indoor.js 进商场 / 地铁站会把行人 visible 关掉），而是让包围球在地底下、开视锥剔除，有人时关掉剔除
  const pedMesh = PEDG.map(g => pedIM(g, pedMat, true));
  const pedMid = pedIM(pedMidGeo, pedMatT, true), pedFar = pedIM(pedFarGeo, pedMatT, false);
  for (const m of [pedMid, pedFar]) {if(sharedFaces)m.geometry.setAttribute('aPerson',new THREE.InstancedBufferAttribute(new Float32Array(NPED),1));m.setColorAt(0, PEDC[0]); m.instanceColor.setUsage(THREE.DynamicDrawUsage);}
  if (newWalk) {   // 步子数据跟着实例走；影子也跟着迈腿（换深度材质，不多画）
    for (const m of [pedMid, pedFar]) walkAttributes(THREE, m.geometry, NPED); pedMid.customDepthMaterial = walkDepth(THREE, U.uTime, 1);
    const near = walkDepth(THREE, U.uTime, 0); for (const m of pedMesh) {m.customDepthMaterial = near; m.userData.twinGeo = g => walkAttributes(THREE, addPhone(THREE, g), NPED);}
  }
  const peds = []; ctx.peds = peds;
  const impacts=ctx.streetImpacts=pedestrianImpacts(ctx,peds);
  PP.forEach((path,index)=>{path.streetId=index;});
  const people=streetPeople(ctx,PEDV,peds,posAt,pedMesh);
  // 近景人物生成器会把职业服装写回外观，远景实例同步使用它的主色。
  PEDV.forEach((look,i)=>PEDC[i].set(look.shirt));
  if(people&&sharedFaces)PL.near=35;
  if(newWalk)crowd=ctx.streetCrowd=makeCrowd(ctx,{lanes:LN,ground,posAt,peds,looks:PEDV,flow});
  // 路人身上要用的字段一次写齐（值先空着）：个个长得一样，浏览器读得快
  const PED0 = Object.fromEntries('k acc vx vz gx gz gh slot person bag rest stopAt outAt atCurb y lastLod bearing action distance pauseUntil pauseKind hurry raining noWeatherUmbrella weatherNext foundCover wave replyAfter impact avoidRepeat mate lead sit lat dodge dodgeTo dodgeT fw phx ex ez s0 near big skirt long sty want st seed ph move wg sitAt'.split(' ').map(k => [k, undefined]));
  function pedSpawn(fx, fz, R) {
    for (let tries = 0; tries < 25; tries++) {
      const p = flow.crossCandidate()||PP[PW[Math.floor(Math.random()*PW.length)]];
      if(!p||p.len<.3)continue;
      const s = p.cross?0:Math.random()*p.len;
      const [x, z] = posAt(p, s); const d = Math.hypot(x - fx, z - fz);
      if (d > R||!flow.allow(x,z,false,p.y??p.ys?.[0])||p.cross&&!flow.allow(...p.p[1]))continue;
      peds.push({p, s, dir: Math.random() < .5 ? 1 : -1, v: rr(1, 1.5), off: rr(-p.w, p.w), m: Math.floor(Math.random() * PEDV.length), sc: rr(.96, 1.04), x, z, ...PED0}); people?.assign(peds[peds.length-1]);flow.assign(peds[peds.length-1]);crowd?.born(peds[peds.length-1]);return;
    }
  }
  const pS = new V3();
  // 生图建模 12-18（总策划：street.update 每帧 1.2～1.5 毫秒，逻辑第一名）：150 米外、或 30 米外又不在画面里的车和行人，三帧推进一次，
  //   中间两帧把时间攒着、下一次一起推（走的路一样长，不会变慢）；画照样每帧画，车按攒着的时间往前挪、人按上次的速度往前挪，远处看不出一跳一跳。
  //   正在过马路、被车撞、车道快到头（要换道）、刚进接缝的照旧每帧算；三帧轮流错开，每帧只省三分之二的人。?oldstreetslice 退回
  const LZ = {n: 0, k: 0, fr: new THREE.Frustum(), m: new THREE.Matrix4(), s: new THREE.Sphere(), c: null};
  const lazyBegin = () => {LZ.n++; const cam = ctx.camera; LZ.c = cam ? cam.position : null; if (cam) {cam.updateMatrixWorld(); LZ.fr.setFromProjectionMatrix(LZ.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));}};
  const lazyFar = (x, y, z, r) => {const c = LZ.c; if (!c) return false; const dx = x - c.x, dz = z - c.z, d2 = dx * dx + dz * dz; if (d2 > 22500) return true; if (d2 < 900) return false; LZ.s.center.set(x, y, z); LZ.s.radius = r; return !LZ.fr.intersectsSphere(LZ.s);};
  const lazyCar = c => !c.entry && c.l.len - c.s > Math.max(18, c.v * 2) + c.v * .3 && (LZ.n + (c.k ??= LZ.k++ % 3)) % 3 !== 0 && lazyFar(c.x, c.y, c.z, 3);
  const lazyPed = p => !p.impact && !p.p.cross && (LZ.n + ((p.lead || p).k ??= LZ.k++ % 3)) % 3 !== 0 && lazyFar(p.x, p.y, p.z, 1.2);
  // 生图建模 12-18：海边一带 ground() 要算海岸线，三百人每帧各问一次要 2 毫秒；镜头 30 米外的人挪过 0.25 米才重问（坡上最多差两三厘米，看不出），近处照旧每帧问
  const pedGround = (p, x, z, cam) => {const dx = x - p.gx, dz = z - p.gz; if (!(dx * dx + dz * dz <= .0625) || Math.abs(x - cam.x) + Math.abs(z - cam.z) < 30) {p.gx = x; p.gz = z; p.gh = ground(x, z);} return p.gh;};
  function pedsUpdate(dt, f) {
    const R = 220;
    const NT = Math.round(NPED * Math.max(.2, Math.min(1, ctx.pedK ?? 1)) * (flow.old?1:flow.cycle.foot));   // 地编 天气：下雨路人少（weather.js 设 ctx.pedK），先去掉离镜头 80 米外的
    for (let i = peds.length - 1; i >= 0; i--) {const d = Math.hypot(peds[i].x - f.x, peds[i].z - f.z); if (peds[i].transferred||flow.mayRetire(peds[i],d>R+40||peds.length>NT&&d>80)) {impacts.remove(peds[i]);crowd?.gone(peds[i]);people?.remove(peds[i]);peds.splice(i, 1);}}
    let n = 0; const tS = performance.now(); while (peds.length < NT && n++ < (flow.first?48:20) && (!SLICE || flow.first || n < 2 || performance.now() - tS < 1)) pedSpawn(f.x, f.z, R);   // 放人同样限时（只在看不见的地方放，晚一两帧看不出）
    const cnt = new Array(PEDV.length).fill(0), cam = ctx.camera ? ctx.camera.position : f; let nM = 0, nF = 0;
    people?.begin(dt,cam,pedMesh[0].visible);
    if(crowd){while(benchQ.length)crowd.bench(...benchQ.pop());crowd.begin(dt);}
    const dtAll = dt;
    for (const p of peds) {
      let y, ex = 0, ez = 0;
      if (SLICE && p.y !== undefined && lazyPed(p)) {p.acc += dtAll; y = p.y; ex = p.vx * p.acc; ez = p.vz * p.acc;}   // 远处这一帧不算，按上次的速度往前画
      else {const dt = dtAll + (p.acc || 0); p.acc = 0;
      const oldS=p.s,x0=p.x,z0=p.z;
      if(crowd&&p.impact&&(p.mate||p.lead))crowd.part(p);
      if(p.lead){p.s=p.lead.s;p.dir=p.lead.dir;p.pauseUntil=p.lead.pauseUntil;p.pauseKind='idle';}   // 并排走的第二个人跟着第一个
      else if(!p.sit)p.s += p.v * p.dir * dt * (p.impact?impacts.moving(p):Math.min(flow.pace(p,people?.speed(p)??1),p.mate?people?.speed(p.mate)??1:9));
      if (p.s < 0 || p.s > p.p.len) {p.dir *= -1; p.s = Math.max(0, Math.min(p.p.len, p.s));flow.curb(p);}
      const [x, z, a] = posAt(p.p, p.s), nx = Math.cos(a), nz = -Math.sin(a);
      const off=crowd?crowd.lateral(p,dt):p.off;let px=x+nx*off,pz=z+nz*off;
      if (p.p.ys) {const P = p.p, L = P.L; let k = 1; while (k < L.length - 1 && L[k] < p.s) k++; const t = Math.max(0, Math.min(1, (p.s - L[k - 1]) / ((L[k] - L[k - 1]) || 1))); y = P.ys[k - 1] + (P.ys[k] - P.ys[k - 1]) * t;}
      else y = p.p.y !== undefined ? p.p.y : Math.max(SLICE ? pedGround(p, px, pz, cam) : ground(px, pz), .5) + .15;
      if(crowd&&p.sit&&crowd.seated(p,dt,px,pz))p.y=y;
      else{
        if(crowd)[px,pz]=crowd.smooth(p,px,pz,dt,p.v);
        // 台阶、栈道与普通铺地标高分开。明确指定的桥上/地下路径继续用各自的纵断面。
        if(!p.p.ys&&p.p.y===undefined){
          const step=ctx.egretFloor?.(px,pz);
          if(step!=null)y=step;
          else if((px-cam.x)**2+(pz-cam.z)**2<36*36&&ctx.pedFloor){
            if(p.fx==null||(px-p.fx)**2+(pz-p.fz)**2>.04){
              p.fx=px;p.fz=pz;p.fh=ctx.pedFloor(px,pz,y+.14);
            }
            if(p.fh>y&&p.fh<y+.86)y=p.fh;
          }
        }
        p.y=y=impacts.advance(p,dt,px,pz,y,oldS);
      }
      if(!crowd||p.impact)p.bearing=a+(p.dir<0?Math.PI:0);
      if(crowd)crowd.step(p,x0,z0,dt,a+(p.dir<0?Math.PI:0));
      if (SLICE) {const vx = (p.x - x0) / dt, vz = (p.z - z0) / dt; if (vx * vx + vz * vz < 16) {p.vx = vx; p.vz = vz;} else p.vx = p.vz = 0;}
      }
      if(ctx.cityRace?.closed(p.x,p.z))continue;
      if (people?.draw(p,y,p.bearing))continue;
      // 骨骼预热时和旧人物开关下沿用实例，不闪回站姿。
      const lean=p.impact?.down||0;
      mm.compose(pv.set(p.x + ex, y+.18*lean, p.z + ez), q4.setFromEuler(e3.set(-1.38*lean,lean?p.impact.yaw:p.bearing,0,'YXZ')), pS.set(p.sc * (PEDV[p.m].w || 1), p.sc * (PEDV[p.m].k || 1), p.sc * (PEDV[p.m].w || 1)));
      const d = Math.hypot(p.x - cam.x, y - (cam.y ?? y), p.z - cam.z);
      const batch=pedMesh[p.m],twin=batch.userData.streetTwin;
      if(people&&sharedFaces){
        const age=PEDV[p.m].age,k=age==='kid'?.81:age==='elder'?.95:1;
        mm.scale(pv.set(k,k,k));
      }
      const useNear=!!(twin||!sharedFaces)&&d<(PL.near+(flow.old?0:p.lastLod===0?4:-2));
      const useMid=d<PL.mid+(flow.old?0:p.lastLod===2?-6:6);
      p.lastLod=useNear?0:useMid?1:2;
      if(sharedFaces&&!useNear){
        const attr=(useMid?pedMid:pedFar).geometry.attributes, slot=useMid?nM:nF;
        attr.aPerson.setX(slot,p.m);
        if(crowd){attr.aPhase.array[slot]=p.ph;crowd.write(attr.aGait,slot,p);}
        else attr.aPhase.setX(slot,p.s*p.dir*6.2-U.uTime.value*5.2);
      }
      if (useNear) {
        if(crowd){batch.geometry.attributes.aPhase.array[cnt[p.m]]=p.ph;crowd.write(batch.geometry.attributes.aGait,cnt[p.m],p);}
        else if(twin)batch.geometry.attributes.aPhase.setX(cnt[p.m],p.s*p.dir*6.2-U.uTime.value*5.2);
        batch.setMatrixAt(cnt[p.m]++,mm);
      }
      else if (useMid) {pedMid.setMatrixAt(nM, mm); pedMid.setColorAt(nM++, PEDC[p.m]);}
      else {pedFar.setMatrixAt(nF, mm); pedFar.setColorAt(nF++, PEDC[p.m]);}
    }
    if(crowd)for(const [g,n] of [...pedMesh.map((m,i)=>[m.geometry,m.userData.streetTwin?cnt[i]:0]),[pedMid.geometry,nM],[pedFar.geometry,nF]])if(n){const at=g.attributes.aGait;at.clearUpdateRanges();at.addUpdateRange(0,n*4);at.needsUpdate=true;}
    pedMesh.forEach((m, i) => {m.count = cnt[i]; if(m.userData.streetTwin && cnt[i])m.geometry.attributes.aPhase.needsUpdate=true; m.frustumCulled = cnt[i] === 0; m.instanceMatrix.needsUpdate = true;});
    for (const [m, n] of [[pedMid, nM], [pedFar, nF]]) {m.count = n; if(n&&sharedFaces)m.geometry.attributes.aPerson.needsUpdate=m.geometry.attributes.aPhase.needsUpdate=true; m.frustumCulled = n === 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;}
  }
  onp?.(.6);

  // ---------- 公交站：雨棚 + 广告灯箱 + 站牌（OSM 的真实站名） ----------
  {
    const glassM = new THREE.MeshStandardMaterial({color: '#bcd3dc', transparent: true, opacity: .35, roughness: .05, metalness: .2});
    const frameM = new THREE.MeshStandardMaterial({color: '#cfd4d8', metalness: .6, roughness: .35});
    const adM = new THREE.MeshStandardMaterial({color: '#ffffff', emissive: '#ffffff', emissiveIntensity: .3});
    {const [c, g] = cv(256, 512); const gr = ['#1f6fb2', '#e05a2a', '#2a9a6a', '#8a2aa6']; g.fillStyle = pick(gr); g.fillRect(0, 0, 256, 512); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(128, 200, 80, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(20, 380, 216, 20); g.fillRect(20, 420, 160, 14); if(crafted)lightBox(g); adM.map = ctex(c, false); adM.emissiveMap = adM.map;}
    ctx.onTod.push(t => {adM.emissiveIntensity = .3 + t.night * 1.2;});
    // 所有站台合并成四个网格：钢架、玻璃、灯箱、站名（站名都画进一张图集）
    const frameG = [], glassG = [], adG = [], nameG = [];
    const NB = ST.bus.length, COLS = 16, CW = 256, CHh = 64, rows = Math.ceil(NB / COLS);
    const [nc, ng] = cv(CW * COLS, CHh * rows);
    const part = (arr, geo, m, px, py, pz) => {const g = geo.clone(); g.translate(px, py, pz); g.applyMatrix4(m); arr.push(g.index ? g.toNonIndexed() : g);};
    ST.bus.forEach(([x, z, a, name], k) => {
      if (ctx.addObs) {const r = a + Math.PI, c_ = Math.cos(r), s_ = Math.sin(r); for (let u = -3.4; u <= 3.41; u += .85) for (const w of [-.8, .7]) ctx.addObs(x + u * c_ + w * s_, z - u * s_ + w * c_, .32, 2.6);}   // 公交站雨棚：一圈柱子 + 后墙，车开不进去
      tmpO.position.set(x, ground(x, z) + .15, z); tmpO.rotation.set(0, a + Math.PI, 0); tmpO.scale.set(1, 1, 1); tmpO.updateMatrix(); const m = tmpO.matrix.clone();
      part(frameG, new THREE.BoxGeometry(7, .12, 1.9), m, 0, 2.6, 0);
      for (const sx of [-3.4, 3.4]) {part(frameG, new THREE.BoxGeometry(.1, 2.6, .1), m, sx, 1.3, -.8); part(frameG, new THREE.BoxGeometry(.1, 2.6, .1), m, sx, 1.3, .7);}
      part(frameG, new THREE.BoxGeometry(5, .08, .45), m, -.9, .48, -.55);
      part(frameG, new THREE.BoxGeometry(3.2, .8, .06), m, -.9, 2.95, .95);
      part(glassG, new THREE.BoxGeometry(5, 2.1, .04), m, -.9, 1.35, -.82);
      const panel=new THREE.BoxGeometry(1.5,2.1,.2);
      part(adG, crafted?panelUV(panel,k):panel, m, 2.6, 1.3, -.82);
      // 站名：图集里第 k 格
      const cx = (k % COLS) * CW, cy = Math.floor(k / COLS) * CHh;
      ng.fillStyle = '#1b4f9c'; ng.fillRect(cx, cy, CW, CHh); ng.fillStyle = '#fff'; ng.font = 'bold 34px "Microsoft YaHei","SimHei",sans-serif'; ng.textAlign = 'center'; ng.textBaseline = 'middle';
      const t = (name || '公交站').replace(/公交站$/, ''); const sx = Math.min(1, (CW - 16) / ng.measureText(t).width); ng.save(); ng.translate(cx + CW / 2, cy + CHh / 2 + 2); ng.scale(sx, 1); ng.fillText(t, 0, 0); ng.restore();
      for (const [dz, ry] of [[.99, 0], [.91, Math.PI]]) {
        const pg = new THREE.PlaneGeometry(3.1, .74); pg.rotateY(ry); pg.translate(-.9, 2.95, dz);
        const uv = pg.attributes.uv; for (let q = 0; q < uv.count; q++) {let u = uv.getX(q); if (!crafted && ry) u = 1 - u; uv.setXY(q, (cx + u * CW) / (CW * COLS), 1 - (cy + (1 - uv.getY(q)) * CHh) / (CHh * rows));}
        pg.applyMatrix4(m); nameG.push(pg);
      }
    });
    const strip = arr => arr.map(g => {for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g;});
    const nameTex = ctex(nc, false); nameTex.flipY = true; freePix(nameTex, '公交站名');
    const nm = new THREE.MeshStandardMaterial({map: nameTex, emissive: '#ffffff', emissiveMap: nameTex, emissiveIntensity: .2});
    ctx.onTod.push(tt => {nm.emissiveIntensity = .2 + tt.night * .9;});
    for (const [arr, mat] of [[frameG, frameM], [glassG, glassM], [adG, adM], [nameG, nm]]) {if (!arr.length) continue; const mesh = new THREE.Mesh(mergeGeometries(strip(arr)), mat); mesh.castShadow = mat !== glassM; mesh.receiveShadow = true; scene.add(mesh);}
  }
  onp?.(1);

  // 红绿灯：每 24 秒一轮，两组交替
  function lightsUpdate() {
    const t = U.uTime.value % 24, ph = t < 10 ? 0 : t < 12 ? 1 : t < 22 ? 2 : 3;   // 0 组一绿，1 黄，2 组二绿，3 黄
    const set = (m, on) => {m.emissiveIntensity = on ? 3 : 0;};
    set(TL.grn, ph === 0); set(TL.yel, ph === 1); set(TL.red, ph >= 2);
    const alt = k => TL[k].userData.alt;
    if (alt('grn')) {set(alt('grn'), ph === 2); set(alt('yel'), ph === 3); set(alt('red'), ph < 2);}
  }
  ctx.detailHooks = ctx.detailHooks || [];
  ctx.detailHooks.push(c => [sideMesh(c), curbMesh(c), ...furniture(c), ...parked(c)].filter(Boolean));
  // ---------- 曾厝垵巷子：店门口檐下挂一排红灯笼（维基共享资源「曾厝垵牌坊内」夜景照片）；夜里亮 ----------
  {
    const ZV = [[2810, 1195], [3290, 1195], [3290, 1560], [3250, 1700], [2810, 1690]];
    const inZ = (x, z) => {let c = false; for (let i = 0, j = ZV.length - 1; i < ZV.length; j = i++) {const [xi, zi] = ZV[i], [xj, zj] = ZV[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;} return c;};
    const body = new THREE.SphereGeometry(.32, 12, 8); body.scale(1, 1.3, 1);
    const cap = new THREE.CylinderGeometry(.15, .15, .08, 10), capT = cap.clone().translate(0, .43, 0), capB = cap.clone().translate(0, -.43, 0);
    const tas = new THREE.CylinderGeometry(.03, .07, .32, 6).translate(0, -.63, 0), cord = new THREE.CylinderGeometry(.008, .008, .5, 4).translate(0, .72, 0);
    const lanM = new THREE.MeshStandardMaterial({color: '#d6281e', emissive: '#ff1e0a', emissiveIntensity: .12, roughness: .55});
    const goldM = new THREE.MeshStandardMaterial({color: '#c9a03a', roughness: .5, metalness: .4});
    const goldG = mergeGeometries([capT, capB, tas, cord].map(g => {g = g.toNonIndexed(); g.deleteAttribute('uv'); return g;}));
    {const b2 = body.toNonIndexed(); b2.deleteAttribute('uv'); body.copy(b2);}
    if (ctx.onTod) ctx.onTod.push(o => {lanM.emissiveIntensity = .12 + o.night * 1.1;});
    const mat4 = new THREE.Matrix4();
    // 竖招牌：照片里巷子两边一块块竖着挑出来的灯箱（夜里发光）。不知道真店名，只写品类词
    const SW = ['小吃', '奶茶', '民宿', '咖啡', '海鲜', '手信', '客栈', '甜品', '烧烤', '花生汤', '沙茶面', '土笋冻', '文创', '鱼丸', '特产', '果汁'];
    const SC = [['#c8221c', '#fff3d6'], ['#14864a', '#ffffff'], ['#1d5fae', '#ffffff'], ['#f2c21a', '#7a1a10'], ['#1a1a1a', '#ffd84a'], ['#e8e2d4', '#b0201a'], ['#6a2a8a', '#ffffff'], ['#0e7f86', '#ffffff']];
    const signT = (() => {
      const [c, g] = cv(1024, 1024);
      SW.forEach((w, i) => {
        const x = (i % 8) * 128, y = Math.floor(i / 8) * 512, [bg, fg] = SC[(i * 3) % SC.length];
        g.fillStyle = bg; g.fillRect(x, y, 128, 512); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(x + 9, y + 9, 110, 494);
        g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
        const n = w.length, fs = Math.min(92, 440 / n * .82); g.font = `bold ${fs}px "Microsoft YaHei","PingFang SC","SimHei",sans-serif`;
        for (let k = 0; k < n; k++) g.fillText(w[k], x + 64, y + 36 + (440 / n) * (k + .5));
      });
      const t = ctex(c, false); t.anisotropy = 4; return t;
    })();
    const signM = new THREE.MeshStandardMaterial({map: signT, emissive: '#ffffff', emissiveMap: signT, emissiveIntensity: .08, roughness: .5});
    const frameM = new THREE.MeshStandardMaterial({color: '#3a3d40', roughness: .6, metalness: .5});
    if (ctx.onTod) ctx.onTod.push(o => {signM.emissiveIntensity = .08 + o.night * .75;});
    ctx.detailHooks.push(c => {
      const P = [], SG = [];
      for (const bd of c.d.b || []) {
        if (!bd.f || !bd.f.length || bd.h < 5) continue;
        const p = bd.p, n = p.length; if (!inZ(p[0][0], p[0][1])) continue;
        let cx = 0, cz = 0; for (const [x, z] of p) {cx += x; cz += z;} cx /= n; cz /= n;
        let gHi = bd.g; for (const [x, z] of p) gHi = Math.max(gHi, ground(x, z)); const g0 = bd.g + Math.min(12, Math.max(0, gHi - bd.g - .05));   // 和楼的首层地坪一样算
        for (const k of bd.f) {
          if (((bd.k * 1000 + k * 37) % 10) < 3) continue;                       // 有的店门口不挂
          const [ax, az] = p[k], [bx, bz] = p[(k + 1) % n], L = Math.hypot(bx - ax, bz - az); if (L < 3) continue;
          const tx = (bx - ax) / L, tz = (bz - az) / L; let nx = tz, nz = -tx;
          if ((ax + bx) / 2 * nx + (az + bz) / 2 * nz - (cx * nx + cz * nz) < 0) {nx = -nx; nz = -nz;}
          for (let t = 1.2; t < L - 1; t += 2.4) {const x = ax + tx * t + nx * .75, z = az + tz * t + nz * .75; P.push([x, g0 + 2.95 + ((t * 7) % 1) * .12, z]);}
          const hs = (bd.k * 7919 + k * 131) % 1;
          if (bd.h >= 7 && hs < .6) {const t = hs < .3 ? .45 : L - .45; SG.push([ax + tx * t, az + tz * t, nx, nz, g0 + 3.5, Math.floor(hs * 1000) % SW.length]);}
        }
      }
      const out = [];
      if (SG.length) {     // 每块招牌两面（顺着巷子两头都看得见）+ 一圈深灰边框，合成一个网格
        const pos = [], uv = [], fp = [];
        for (const [x, z, nx, nz, y, w] of SG) {
          const a0 = .15, a1 = .95, h = 2.6, u0 = (w % 8) / 8, u1 = u0 + 1 / 8, v1 = 1 - Math.floor(w / 8) * .5, v0 = v1 - .5;
          const A = [x + nx * a0, z + nz * a0], B = [x + nx * a1, z + nz * a1];
          pos.push(A[0], y, A[1], B[0], y, B[1], B[0], y + h, B[1], A[0], y, A[1], B[0], y + h, B[1], A[0], y + h, A[1]);
          uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
          pos.push(B[0], y, B[1], A[0], y, A[1], A[0], y + h, A[1], B[0], y, B[1], A[0], y + h, A[1], B[0], y + h, B[1]);      // 背面：反过来再贴一张，字不会是反的
          uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
          const fr = new THREE.BoxGeometry(.06, h + .1, .14).translate(0, h / 2, 0), m4 = new THREE.Matrix4().makeRotationY(Math.atan2(nx, nz)).setPosition(x + nx * (a1 + .03), y - .05, z + nz * (a1 + .03));
          fp.push(fr.applyMatrix4(m4).toNonIndexed());
          fp.push(new THREE.BoxGeometry(.05, .05, a1 - .05).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(nx, nz)).setPosition(x + nx * (a0 + a1) / 2, y + h + .03, z + nz * (a0 + a1) / 2)).toNonIndexed());
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
        out.push(new THREE.Mesh(g, signM), new THREE.Mesh(mergeGeometries(fp.map(q => {q.deleteAttribute('uv'); return q;})), frameM));
      }
      if (!P.length) return out;
      const iL = new THREE.InstancedMesh(body, lanM, P.length), iG = new THREE.InstancedMesh(goldG, goldM, P.length);
      P.forEach(([x, y, z], i) => {mat4.makeTranslation(x, y, z); iL.setMatrixAt(i, mat4); iG.setMatrixAt(i, mat4);});
      iL.castShadow = iG.castShadow = false;
      return [iL, iG, ...out];
    });
  }
  // ---------- 道路护栏：中央隔离护栏（1.1 米）、人行道护栏（0.95 米）；白色钢护栏 + 蓝色顶扶手，立柱每 2.5 米 ----------
  // 全城几百公里，只画眼前 450 米内的（每秒按视点重新铺一次）
  const RAILS = [];                     // 每一小段：[x0, z0, x1, z1, 高]
  // 地编（2026-12-02）：tools/v2/check_blockers.py --fix 查出来横穿人行步道 / 斑马线的护栏小段（[第几条, 第几段]）不画、不挡
  const MFX = ctx.medFix || {}, RSKIP = new Set((MFX.rails || []).map(([a, b]) => a + ':' + b));
  (ST.rails || []).forEach((r, ri) => {const h = r.k === 'm' ? 1.1 : r.k === 'g' ? .72 : .95, gk = r.k === 'g' ? 1 : 0; for (let k = 0; k + 1 < r.p.length; k++) {if (RSKIP.has(ri + ':' + k)) continue;     // 切成不超过 4 米的一节节（铁艺栏杆 2 米一节）
    const [x0, z0] = r.p[k], [x1, z1] = r.p[k + 1], m = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (gk ? 2 : 4)));
    for (let j = 0; j < m; j++) RAILS.push([x0 + (x1 - x0) * j / m, z0 + (z1 - z0) * j / m, x0 + (x1 - x0) * (j + 1) / m, z0 + (z1 - z0) * (j + 1) / m, h, gk]);}});
  const RG = new Map(), RC = new Map(), RY = [];
  // 碰撞：护栏每小段按 8 米网格分桶（段跨过的格子都登记）；人走到 0.3 米内、车身矩形的四条边碰到护栏，都算撞上
  // 护栏立在地面上，站在桥面/高架上（高过护栏顶）的不挡
  const index = () => {
    RG.clear(); RC.clear(); RY.length = 0;
    RAILS.forEach((q, i) => {
      RY.push(Math.min(ground(q[0], q[1]), ground(q[2], q[3])));
      const key = Math.floor((q[0] + q[2]) / 2 / 64) + ',' + Math.floor((q[1] + q[3]) / 2 / 64); if (!RG.has(key)) RG.set(key, []); RG.get(key).push(i);
      for (let a = Math.floor((Math.min(q[0], q[2]) - .5) / 8); a <= Math.floor((Math.max(q[0], q[2]) + .5) / 8); a++)
        for (let b = Math.floor((Math.min(q[1], q[3]) - .5) / 8); b <= Math.floor((Math.max(q[1], q[3]) + .5) / 8); b++) {const k = a + ',' + b; if (!RC.has(k)) RC.set(k, []); RC.get(k).push(i);}
    });
  };
  index();
  const yOk = (i, y) => y < RY[i] + RAILS[i][4] - .15 && y > RY[i] - 2.5;   // 这个高度会撞到第 i 段
  const segD = (px, pz, i) => {const [x0, z0, x1, z1] = RAILS[i], dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - x0) * dx + (pz - z0) * dz) / L2)); return Math.hypot(px - x0 - dx * t, pz - z0 - dz * t);};
  const cross = (ax, az, bx, bz, cx, cz, dx, dz) => {const o = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px);
    const d1 = o(cx, cz, dx, dz, ax, az), d2 = o(cx, cz, dx, dz, bx, bz), d3 = o(ax, az, bx, bz, cx, cz), d4 = o(ax, az, bx, bz, dx, dz); return d1 * d2 < 0 && d3 * d4 < 0;};
  function railNear(x, z, y, r = .3) {
    const l = RC.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)); if (!l) return false;
    for (const i of l) if (yOk(i, y) && segD(x, z, i) < r) return true;
    return false;
  }
  // 车身：四个角连成的矩形，任一边和护栏段相交、或角离护栏 0.15 米内，都算撞
  function railBox(cs, y, all) {
    const seen = new Set();
    for (const [x, z] of cs) {const l = RC.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)); if (l) for (const i of l) seen.add(i);}
    const mx = cs.reduce((s, q) => s + q[0], 0) / cs.length, mz = cs.reduce((s, q) => s + q[1], 0) / cs.length;
    {const l = RC.get(Math.floor(mx / 8) + ',' + Math.floor(mz / 8)); if (l) for (const i of l) seen.add(i);}
    for (const i of seen) {
      if (!yOk(i, y)) continue;
      const [x0, z0, x1, z1] = RAILS[i];
      let h = false;
      for (let k = 0; k < cs.length && !h; k++) {const [ax, az] = cs[k], [bx, bz] = cs[(k + 1) % cs.length]; if (cross(ax, az, bx, bz, x0, z0, x1, z1)) h = true;}
      for (const [x, z] of cs) if (!h && segD(x, z, i) < .15) h = true;
      if (h) {if (!all) return true; all.add(i);}
    }
    return false;
  }
  // 车道（掉头口、匝道、路口转弯道）从护栏上穿过去的地方：护栏断开——那几节和前后 3 米内的都拿掉，正常沿车道开不会撞
  {
    const dead = new Set();
    const cells=new Set();
    for(const cell of RC.keys()){
      const [u,v]=cell.split(',').map(Number);
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)cells.add((u+a)*65536+v+b)
    }
    for (const l of ST.lanes || []) if(!l.tunnel) for (let k = 0; k + 1 < l.p.length; k++) {
      const [x, z] = l.p[k], [x2, z2] = l.p[k + 1], dx=x2-x, dz=z2-z;
      let sn,cs,y;
      for (let t = 0; t < 1; t += .5) {const px = x + (x2 - x) * t, pz = z + (z2 - z) * t;
        if(!cells.has(Math.floor(px/8)*65536+Math.floor(pz/8)))continue;
        if(y===undefined){const s=Math.atan2(dx,dz);sn=Math.sin(s);cs=Math.cos(s);y=ground(x,z)+.3}
        railBox([[2.3, 1.05], [2.3, -1.05], [-2.3, -1.05], [-2.3, 1.05]].map(([f, r]) => [px + sn * f + cs * r, pz + cs * f - sn * r]), y, dead);}
    }
    const kill = new Set(dead);
    for (const i of dead) {const q = RAILS[i], mx = (q[0] + q[2]) / 2, mz = (q[1] + q[3]) / 2;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of RC.get((Math.floor(mx / 8) + a) + ',' + (Math.floor(mz / 8) + b)) || []) {const r = RAILS[j]; if (Math.hypot((r[0] + r[2]) / 2 - mx, (r[1] + r[3]) / 2 - mz) < 3.5) kill.add(j);}}
    // 地编（2026-12-01）：地铁口前的铺装广场、接人行道的步道上不要护栏（中点落在里面、或者跨过它的边）
    if (ctx.metroPads) {const nk = kill.size; for (const it of [...ctx.metroPads.pads, ...ctx.metroPads.paths]) for (const rs of it.rings) {const o = rs[0], y = ground(o[0][0], o[0][1]) + .3; railBox(o, y, kill);}
      if (ctx.metroPadAt) RAILS.forEach((q, i) => {if (ctx.metroPadAt((q[0] + q[2]) / 2, (q[1] + q[3]) / 2)) kill.add(i);}); ctx._railPadCut = kill.size - nk;}
    // 地编 2026-12-03（开车实测：匝道落地那头横着一段街道护栏，起步就撞上）：护栏中点落在离地不到 1.2 米的桥面（匝道落地段）上的，不画、不挡。?oldramprail 看原来的
    if (ctx.deckOver && !/oldramprail/.test(location.search)) {let nr = 0; RAILS.forEach((q, i) => {if (!kill.has(i) && ctx.deckOver((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, 1.2)) {kill.add(i); nr++;}}); ctx._railRampCut = nr;}
    // 道路自动生成的行人栏杆横穿建南大会堂六级台阶，截断全部三扇门。
    // 在入桶前一起剔除外观和车、人碰撞，不改变其余路段。
    if (ctx.jiannanHall) RAILS.forEach(([ax, az, bx, bz], i) => {
      if (ax < 266 || ax > 304 || az < 680 || az > 702) return;
      const [x, z] = ctx.jiannanHall.toL((ax + bx) / 2, (az + bz) / 2);
      if (Math.abs(x) < 12.75 && z >= 33 && z <= 38.5) kill.add(i);
    });
    // 地编 2026-12-17（总策划验收时走不进 SM 一期正门：嘉禾路人行道护栏一整条横在门前 14 米）：能走进去的大门，门前 20 米内的人行道护栏留出比门宽一米的口；路中间的隔离护栏（1.1 米高的）、铁艺栏杆不动
    for (const e of ENTRANCES) {if (e.kind !== 'door' || e.scene === 'metro' || !e.door || !e.stand) continue; const l = Math.hypot(e.stand[0] - e.door[0], e.stand[1] - e.door[1]); if (l < .5) continue;
      const ux = (e.stand[0] - e.door[0]) / l, uz = (e.stand[1] - e.door[1]) / l, hw = Math.max(4, e.width || 0) / 2 + 1;
      RAILS.forEach((q, i) => {if (q[5] || q[4] > 1) return; const dx = (q[0] + q[2]) / 2 - e.door[0], dz = (q[1] + q[3]) / 2 - e.door[1], a = dx * ux + dz * uz; if (a > 0 && a < 20 && Math.abs(dx * uz - dz * ux) < hw) kill.add(i);});}
    const keep = RAILS.filter((q, i) => !kill.has(i)); ctx._railCut = [RAILS.length, kill.size];
    RAILS.length = 0; for (const q of keep) RAILS.push(q);
    index();
  }
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => railNear(x, z, y));
  ctx.railBox = railBox; ctx.railNear = railNear;
  const railGeo = (() => {                // 单位长度（x 0→1）、单位高度的一节：立柱 + 上下横杆 + 竖栅 + 顶上蓝扶手
    const parts = [], cols = [];
    const add = (g, c) => {g = g.toNonIndexed(); g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3), cc = new THREE.Color(c); for (let i = 0; i < n; i++) {a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b;} g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g);};
    add(new THREE.BoxGeometry(.03, 1, .07).translate(.015, .5, 0), '#e9ecee');                     // 立柱
    add(new THREE.BoxGeometry(1, .05, .05).translate(.5, .2, 0), '#eef0f1');                       // 下横杆
    add(new THREE.BoxGeometry(1, .05, .05).translate(.5, .86, 0), '#eef0f1');                      // 上横杆
    add(new THREE.BoxGeometry(1, .07, .08).translate(.5, .98, 0), '#2f6db5');                      // 蓝色顶扶手
    for (let k = 1; k < 10; k++) add(new THREE.PlaneGeometry(.012, .66).translate(k / 10, .53, 0), '#f2f4f5');   // 竖栅：生图建模 2026-11-30 改成单片（双面材质），一节 156 → 66 面
    return mergeGeometries(parts);
  })();
  const NR = 16000, railMesh = new THREE.InstancedMesh(railGeo, new THREE.MeshStandardMaterial({vertexColors: true, roughness: .45, metalness: .35, side: THREE.DoubleSide}), NR);
  railMesh.count = 0; railMesh.castShadow = true; railMesh.receiveShadow = true; railMesh.frustumCulled = false; scene.add(railMesh);
  railMesh.userData.indoorHide = true;   // 进室内（帝景苑 / 双子塔 / 商场）时由 indoor.js 藏起来
  // 环岛路深绿铁艺矮栏杆（百度街景）：上下两根横杆，中间一个个半圆拱交叠，杆头小圆球；单位长 1、高 1，一节拉到约 2 米
  const ironGeo = (() => {
    const P = [], T = (g) => {g = g.toNonIndexed(); g.deleteAttribute('uv'); P.push(g);};
    T(new THREE.BoxGeometry(.035, 1, .035).translate(.0175, .5, 0));
    T(new THREE.SphereGeometry(.035, 5, 3).translate(.0175, 1.03, 0));
    T(new THREE.BoxGeometry(1, .03, .03).translate(.5, .12, 0));
    T(new THREE.BoxGeometry(1, .03, .03).translate(.5, .9, 0));
    for (const c of [.17, .5, .83]) {const a = new THREE.TorusGeometry(.3, .012, 3, 9, Math.PI); a.scale(1, 1.9, 1); a.translate(c, .14, 0); T(a);}   // 生图建模 2026-11-30：拱的截面 4→3 边、9 段（一节 444 → 约 200 面）
    for (let k = 1; k < 8; k++) T(new THREE.PlaneGeometry(.014, .78).translate(k / 8, .51, 0));   // 竖杆改单片（材质双面）
    return mergeGeometries(P);
  })();
  const ironM = new THREE.MeshStandardMaterial({color: '#1f4a30', roughness: .55, metalness: .25, side: THREE.DoubleSide}); ironM.userData.toy = true;
  const NI = 6000, ironMesh = new THREE.InstancedMesh(ironGeo, ironM, NI);
  ironMesh.count = 0; ironMesh.castShadow = true; ironMesh.frustumCulled = false; scene.add(ironMesh); ironMesh.userData.indoorHide = true;
  // 地编 降面数（2026-11-30）：护栏、铁艺栏杆分远近两档——120 米内照原样（竖栅、拱、投影子），120~450 米换几面的简版（立柱 + 上下横杆 + 蓝扶手，竖栅远了看不见），不投影
  const RAIL_NEAR = 120;
  const flat = (parts, cols) => {const gs = parts.map((g, i) => {g = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); const n = g.attributes.position.count, c = new Float32Array(n * 3), cc = new THREE.Color(cols[i]); for (let k = 0; k < n; k++) {c[k * 3] = cc.r; c[k * 3 + 1] = cc.g; c[k * 3 + 2] = cc.b;} g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;}); return mergeGeometries(gs);};
  const railFarGeo = flat([new THREE.PlaneGeometry(.03, 1).translate(.015, .5, 0), new THREE.PlaneGeometry(1, .05).translate(.5, .2, 0), new THREE.PlaneGeometry(1, .05).translate(.5, .86, 0), new THREE.PlaneGeometry(1, .08).translate(.5, .98, 0)], ['#e9ecee', '#eef0f1', '#eef0f1', '#2f6db5']);
  const railFar = new THREE.InstancedMesh(railFarGeo, railMesh.material, NR); railFar.count = 0; railFar.castShadow = false; railFar.receiveShadow = true; railFar.frustumCulled = false; scene.add(railFar); railFar.userData.indoorHide = true;
  const ironFarGeo = (() => {const P = [new THREE.PlaneGeometry(.035, 1).translate(.0175, .5, 0), new THREE.PlaneGeometry(1, .03).translate(.5, .12, 0), new THREE.PlaneGeometry(1, .03).translate(.5, .9, 0), new THREE.PlaneGeometry(1, .25).translate(.5, .42, 0)]; return mergeGeometries(P.map(g => {g = g.toNonIndexed(); g.deleteAttribute('uv'); return g;}));})();   // 中间一块代替一排拱
  const ironFar = new THREE.InstancedMesh(ironFarGeo, ironM, NI); ironFar.count = 0; ironFar.castShadow = false; ironFar.frustumCulled = false; scene.add(ironFar); ironFar.userData.indoorHide = true;
  let railT = 0, railAt = null;
  const rq = new THREE.Quaternion(), rs = new V3(), rp = new V3(), rm = new THREE.Matrix4(), rE = new THREE.Euler();
  function railsUpdate(dt, f) {
    if (SLICE) return railsSliced(dt, f);
    railT -= dt;
    if (railT > 0 && railAt && Math.hypot(railAt[0] - f.x, railAt[1] - f.z) < 30) return;
    railT = 1; railAt = [f.x, f.z];
    const R = 450, c0 = Math.floor((f.x - R) / 64), c1 = Math.floor((f.x + R) / 64), r0 = Math.floor((f.z - R) / 64), r1 = Math.floor((f.z + R) / 64);
    let n = 0, ni = 0, nf = 0, nif = 0;
    for (let a = c0; a <= c1 && n < NR; a++) for (let b = r0; b <= r1 && n < NR; b++) {
      const l = RG.get(a + ',' + b); if (!l) continue;
      for (const i of l) {
        if (n >= NR) break;
        const [x0, z0, x1, z1, h, gk] = RAILS[i], L = Math.hypot(x1 - x0, z1 - z0); if (L < .1) continue;
        const g0 = ground(x0, z0), g1 = ground(x1, z1);
        rp.set(x0, g0 - .02, z0); rq.setFromEuler(rE.set(0, Math.atan2(-(z1 - z0), x1 - x0), Math.atan2(g1 - g0, L)));
        rs.set(L, h, 1); rm.compose(rp, rq, rs);
        const near = Math.hypot((x0 + x1) / 2 - f.x, (z0 + z1) / 2 - f.z) < RAIL_NEAR;
        if (gk) {if (near) {if (ni < NI) ironMesh.setMatrixAt(ni++, rm);} else if (nif < NI) ironFar.setMatrixAt(nif++, rm);} else if (near) railMesh.setMatrixAt(n++, rm); else if (nf < NR) railFar.setMatrixAt(nf++, rm);
      }
    }
    railMesh.count = n; railMesh.instanceMatrix.needsUpdate = true;
    ironMesh.count = ni; ironMesh.instanceMatrix.needsUpdate = true;
    railFar.count = nf; railFar.instanceMatrix.needsUpdate = true; ironFar.count = nif; ironFar.instanceMatrix.needsUpdate = true;
  }
  // 生图建模 12-18：栏杆重排（450 米内上万节）原来一帧排完，一次 4～9 毫秒；改成每帧最多排 2 毫秒，排完再整批换上，没排完时照旧显示上一批；
  //   离上一次排好的地方 200 米以上（传送、刚进游戏）就当帧排完，免得脚边没有栏杆
  let RJ = null, RB = null, railDone = null;
  function railsSliced(dt, f) {
    railT -= dt;
    if (!(railT > 0 && railAt && Math.hypot(railAt[0] - f.x, railAt[1] - f.z) < 30)) {
      railT = 1; railAt = [f.x, f.z]; const R = 450, c0 = Math.floor((f.x - R) / 64), r0 = Math.floor((f.z - R) / 64);
      RJ = {x: f.x, z: f.z, c1: Math.floor((f.x + R) / 64), r0, r1: Math.floor((f.z + R) / 64), a: c0, b: r0, i: 0, n: 0, ni: 0, nf: 0, nif: 0};
    }
    if (!RJ) return;
    RB ||= {r: new Float32Array(NR * 16), rf: new Float32Array(NR * 16), i: new Float32Array(NI * 16), iF: new Float32Array(NI * 16)};
    const J = RJ, full = !railDone || Math.hypot(railDone[0] - J.x, railDone[1] - J.z) > 200, t0 = performance.now(); let k = 0;
    for (; J.a <= J.c1 && J.n < NR; J.a++, J.b = J.r0) for (; J.b <= J.r1 && J.n < NR; J.b++, J.i = 0) {
      const l = RG.get(J.a + ',' + J.b); if (!l) continue;
      for (; J.i < l.length && J.n < NR; J.i++) {
        if (!full && (++k & 15) === 0 && performance.now() - t0 > 2) return;
        const [x0, z0, x1, z1, h, gk] = RAILS[l[J.i]], L = Math.hypot(x1 - x0, z1 - z0); if (L < .1) continue;
        const g0 = ground(x0, z0), g1 = ground(x1, z1);
        rp.set(x0, g0 - .02, z0); rq.setFromEuler(rE.set(0, Math.atan2(-(z1 - z0), x1 - x0), Math.atan2(g1 - g0, L)));
        rs.set(L, h, 1); rm.compose(rp, rq, rs);
        const near = Math.hypot((x0 + x1) / 2 - J.x, (z0 + z1) / 2 - J.z) < RAIL_NEAR;
        if (gk) {if (near) {if (J.ni < NI) rm.toArray(RB.i, J.ni++ * 16);} else if (J.nif < NI) rm.toArray(RB.iF, J.nif++ * 16);} else if (near) rm.toArray(RB.r, J.n++ * 16); else if (J.nf < NR) rm.toArray(RB.rf, J.nf++ * 16);
      }
    }
    for (const [m, b, n] of [[railMesh, RB.r, J.n], [railFar, RB.rf, J.nf], [ironMesh, RB.i, J.ni], [ironFar, RB.iF, J.nif]]) {m.instanceMatrix.array.set(b.subarray(0, n * 16)); m.count = n; m.instanceMatrix.needsUpdate = true;}
    railDone = [J.x, J.z]; RJ = null;
  }
  // ---------- 环岛路中央绿化带（2023 年「Huandao Road, Xiamen」照片）：修剪成方墩的深绿绿篱，靠车道一圈矮一点的红叶灌木夹黄花 ----------
  if (ST.med && ST.med.length) {
    const leafTex = (base, spots) => {const [c, g] = cv(256, 256); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2600; i++) {const [col, a] = spots[Math.floor(rnd() * spots.length)]; g.fillStyle = col; g.globalAlpha = a; g.beginPath(); g.ellipse(rr(0, 256), rr(0, 256), rr(2, 6), rr(1.5, 4), rr(0, 3.14), 0, 7); g.fill();}
      g.globalAlpha = 1; const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;};
    const hedgeM = new THREE.MeshStandardMaterial({map: leafTex('#2f5a26', [['#3f7232', .7], ['#1f4218', .6], ['#4f8a3c', .4], ['#264c1e', .5]]), roughness: .95, side: THREE.DoubleSide});
    const redM = new THREE.MeshStandardMaterial({map: leafTex('#7a2433', [['#9a2c3c', .7], ['#5e1a28', .6], ['#c23a44', .4], ['#3f6a2e', .25], ['#f0c22a', .35], ['#e89a1c', .25]]), roughness: .9, side: THREE.DoubleSide});
    const prism = (ring, h, bag) => {
      const sh = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z))), tg = new THREE.ShapeGeometry(sh); tg.rotateX(-Math.PI / 2);
      const tp = tg.attributes.position, tuv = tg.attributes.uv; for (let i = 0; i < tp.count; i++) {const x = tp.getX(i), z = tp.getZ(i); tp.setY(i, ground(x, z) + h); tuv.setXY(i, x / 2.5, z / 2.5);}
      bag.push(tg.index ? tg.toNonIndexed() : tg);
      const pos = [], uv = []; let s = 0;
      for (let i = 0; i < ring.length; i++) {const [x1, z1] = ring[i], [x2, z2] = ring[(i + 1) % ring.length], l = Math.hypot(x2 - x1, z2 - z1), g1 = ground(x1, z1), g2 = ground(x2, z2);
        pos.push(x1, g1 - .15, z1, x2, g2 - .15, z2, x2, g2 + h, z2, x1, g1 - .15, z1, x2, g2 + h, z2, x1, g1 + h, z1); uv.push(s / 2.5, 0, (s + l) / 2.5, 0, (s + l) / 2.5, h / 2.5, s / 2.5, 0, (s + l) / 2.5, h / 2.5, s / 2.5, h / 2.5); s += l;}
      const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); w.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); bag.push(w);
    };
    const cells = new Map();
    // 地编（2026-12-01）：地铁口压着的中央绿化带换成挖开以后的几块（tools/v2/metro_pads.py 的 medCut：序号 → 剩下的几块）
    //   地编（2026-12-02）：check_blockers.py --fix 把压斑马线、人行步道的绿化带挖开（data/med_fix.json，已经套过地铁口那次），优先用它
    const MC = (ctx.metroPads && ctx.metroPads.medCut) || {}, MEDL = []; ST.med.forEach((m, k) => {const fx = MFX[k]; if (fx) MEDL.push(...fx); else if (MC[k]) MEDL.push(...MC[k]); else MEDL.push(m);});
    // 地编 Claude 2026-12-06（高架统一重做）：落地的低桥面（离地 < 1.5 米）压着的绿化带那一块不种，不然方块从桥面里穿出来（湖滨西路 -1724,-4150）
    const lowDeck = m => {if (!ctx.deckOver || /oldmeddeck/.test(location.search)) return false; const P = m.o, n = P.length; let cx = 0, cz = 0; for (const [x, z] of P) {cx += x / n; cz += z / n;} const S = [[cx, cz], ...P, ...P.map(([x, z], i) => [(x + P[(i + 1) % n][0]) / 2, (z + P[(i + 1) % n][1]) / 2])]; return S.some(([x, z]) => ctx.deckOver(x, z, 1.5));};
    let nLow = 0;
    for (const m of MEDL) {
      if (lowDeck(m)) {nLow++; continue;}
      const [x0, z0] = m.o[0], key = Math.floor(x0 / 1024) + ',' + Math.floor(z0 / 1024);   // 地编 降绘制：原来 256 米一格（全城 600 多块、镜头前 160 次绘制），合成 1 公里一格
      if (!cells.has(key)) cells.set(key, {r: [], g: [], h: [], f: []});
      const c = cells.get(key);
      try {if (m.k === 'fb') {prism(m.o, .35, c.f); continue;} prism(m.o, .4, m.k === 'gr' ? c.g : c.r); for (const q of m.i) prism(q, m.k === 'gr' ? .9 : 1.1, c.h);} catch (e) {}
    }
    ctx._medLowDeck = nLow;
    const lowM = new THREE.MeshStandardMaterial({map: leafTex('#3f6e2c', [['#4f8a3a', .7], ['#2e5a22', .6], ['#5a9a42', .4]]), roughness: .9, side: THREE.DoubleSide});   // 主辅路绿化带外圈：矮绿灌木
    // 环岛路靠海路缘的花坛：红、黄、玫红的小花点在绿叶上（百度街景 环岛南路书法广场段）
    // 花点要大、不让玩具风模糊处理（模糊后红黄混成一片橙）
    const flowerTex = (() => {const [c, g] = cv(256, 256); g.fillStyle = refinedStreet ? '#385a30' : '#3f8a34'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 500; i++) {g.fillStyle = (refinedStreet ? ['#68864a', '#294a29'] : ['#4fa040', '#2f6e28'])[i % 2]; g.beginPath(); g.ellipse(rr(0, 256), rr(0, 256), rr(5, 10), rr(3, 7), rr(0, 3.14), 0, 7); g.fill();}
      for (let i = 0; i < 110; i++) {const x = rr(0, 256), y = rr(0, 256), r = refinedStreet ? rr(2.4, 6.1) : rr(10, 18), col = (refinedStreet ? ['#bb2c49','#eab450','#df5570','#cf5132','#fff1d1'] : ['#ff2a3a', '#ffd21e', '#ff5aa8', '#ff8a1c', '#ffffff'])[Math.floor(rnd() * 4.3)]; g.fillStyle = col; for (let k = 0; k < 5; k++) {g.beginPath(); g.arc(x + Math.cos(k * 1.257) * r * .55, y + Math.sin(k * 1.257) * r * .55, r * .5, 0, 7); g.fill();} g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(x, y, r * .25, 0, 7); g.fill();}
      const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;})();
    const flowerM = new THREE.MeshStandardMaterial({map: flowerTex, roughness: .9, side: THREE.DoubleSide}); flowerM.userData.noToy = true;
    if (refinedStreet) {
      for (const m of [hedgeM, lowM, redM]) m.userData.noToy = true;
      redM.color.set('#c4cabe');
    }
    const MEDG = [];
    for (const {r, g: gl, h, f} of cells.values()) {const grp = new THREE.Group(); grp.userData.indoorHide = true;
      for (const [arr, mt] of [[r, redM], [gl, lowM], [h, hedgeM], [f, flowerM]]) {
        if (!arr.length) continue;
        const g = mergeGeometries(arr.map(q => {for (const a of Object.keys(q.attributes)) if (!['position', 'uv'].includes(a)) q.deleteAttribute(a); return q;})); g.computeVertexNormals(); g.computeBoundingSphere();
        const me = new THREE.Mesh(g, mt); me.receiveShadow = true; me.castShadow = true; grp.add(me);
      }
      if (grp.children.length) {const bs = new THREE.Box3().setFromObject(grp).getBoundingSphere(new THREE.Sphere()); grp.userData.bs = bs; scene.add(grp); MEDG.push(grp);}}
    // 1 米高的绿篱，1200 米外看不见：整组的子网格不画（只开关子网格，不碰顶层对象，和室内模式、远处裁剪不打架）
    {let t = 0; (ctx.onFrame = ctx.onFrame || []).push(dt => {t -= dt || 0; if (t > 0) return; t = .5; const P = ctx.camera && ctx.camera.position; if (!P) return;
      for (const g of MEDG) {const on = g.userData.bs.center.distanceTo(P) - g.userData.bs.radius < 1200; if (g.userData.on !== on) {g.userData.on = on; for (const c of g.children) c.visible = on;}}});}
    ctx._medN = ST.med.length;
  }
  // ---------- 地编（2026-12-01）：地铁口前的铺装小广场、接到人行道的步道——和人行道同一种铺装（sideMat），比地面高 0.15 米，四周一圈路缘；楼梯口那块空着 ----------
  if (ctx.metroPads) {
    const P = [], U = [], Nn = [], CP = [], CU = [], CN = [];
    for (const it of [...ctx.metroPads.pads, ...ctx.metroPads.paths]) for (const rs of it.rings) {
      const outer = rs[0].map(([x, z]) => new THREE.Vector2(x, z)), holes = rs.slice(1).map(h => h.map(([x, z]) => new THREE.Vector2(x, z)));
      let tris; try {tris = THREE.ShapeUtils.triangulateShape(outer, holes);} catch (e) {continue;}
      const all = [...rs[0], ...rs.slice(1).flat()];
      for (const t of tris) {let [a, b, d] = t.map(k => all[k]); if ((b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]) < 0) [b, d] = [d, b];
        for (const q of [a, b, d]) {P.push(q[0], ground(q[0], q[1]) + .15, q[1]); U.push(q[0] / 2.6, q[1] / 2.6); Nn.push(0, 1, 0);}}
      for (const ring of rs) for (let i = 0; i < ring.length; i++) {const [x1, z1] = ring[i], [x2, z2] = ring[(i + 1) % ring.length], g1 = ground(x1, z1), g2 = ground(x2, z2), L = Math.hypot(x2 - x1, z2 - z1) || 1, nx = (z2 - z1) / L, nz = -(x2 - x1) / L;
        CP.push(x1, g1 - .05, z1, x2, g2 - .05, z2, x2, g2 + .15, z2, x1, g1 - .05, z1, x2, g2 + .15, z2, x1, g1 + .15, z1); for (let k = 0; k < 6; k++) CN.push(nx, 0, nz); CU.push(0, 0, L / 2.6, 0, L / 2.6, .08, 0, 0, L / 2.6, .08, 0, .08);}
    }
    const mk = (pos, uv, nrm, mat) => {if (!pos.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.noSplit = true; scene.add(m); return m;};
    const curbM = sideMat.clone(); curbM.side = THREE.DoubleSide; curbM.color = new THREE.Color('#c9c5bd');
    // 地编 2026-12-02（湖滨东路 1A、1B、莲坂 4 楼梯口被地台盖住一半）：地台数据里挖的楼梯洞和游戏里楼梯的实际位置对不齐时，
    //   着色器里按 metro.js 登记的楼梯洞（ctx.terrainHoles，和地形、海面同一组）再挖一次，楼梯挪了也不会再盖住
    //   人行道铺装（sideMat）也一样：挪过的口落在人行道上，人行道没挖洞会盖住半个楼梯口（湖滨东路 1A）——直接给 sideMat 本身挖
    const padM = sideMat, TH = ctx.terrainHoles;
    const prev0 = sideMat.onBeforeCompile, key0 = sideMat.customProgramCacheKey;   // 先存原来的（循环里会改掉 sideMat 的）
    if (TH && !/oldpadhole/.test(location.search)) for (const m of [padM, curbM]) {const prev = prev0, key = key0;
      m.onBeforeCompile = (sh, r) => {if (prev) prev.call(m, sh, r); Object.assign(sh.uniforms, {...TH.window()});
        sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vPW;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec4 uHoleA[32],uHoleB[32];uniform int uHoleN;varying vec3 vPW;\nvoid main() {\nfor(int i=0;i<32;i++){if(i>=uHoleN)break;vec2 d=vPW.xz-uHoleA[i].xy;vec2 l=vec2(d.x*uHoleA[i].w-d.y*uHoleA[i].z,d.x*uHoleA[i].z+d.y*uHoleA[i].w);if(abs(l.x)<uHoleB[i].x&&abs(l.y)<uHoleB[i].y)discard;}');};
      m.customProgramCacheKey = () => (key ? key.call(m) : '') + '-padhole' + (m === curbM ? 'c' : ''); m.needsUpdate = true;}
    mk(P, U, Nn, padM); mk(CP, CU, CN, curbM);
    ctx._metroPadTris = P.length / 9;
  }
  // ---------- 环岛路庭院灯（百度街景 环岛南路书法广场段）：黑色细杆、下面方底座，顶上四坡小屋顶罩着一个暖光灯箱 ----------
  if (ST.glamps && ST.glamps.length) {
    const T = g => {g = g.toNonIndexed(); g.deleteAttribute('uv'); return g;};
    const poleG = mergeGeometries([
      T(new THREE.BoxGeometry(.32, .45, .32).translate(0, .22, 0)),
      T(new THREE.CylinderGeometry(.06, .08, 3.2, 8).translate(0, 2.0, 0)),
      T(new THREE.BoxGeometry(.4, .06, .4).translate(0, 3.62, 0)),
      T(new THREE.ConeGeometry(.52, .34, 4).rotateY(Math.PI / 4).translate(0, 4.27, 0)),
      T(new THREE.ConeGeometry(.12, .3, 4).rotateY(Math.PI / 4).translate(0, 4.55, 0)),
    ]);
    const boxG = new THREE.BoxGeometry(.34, .44, .34).translate(0, 3.87, 0);
    const darkM = new THREE.MeshStandardMaterial({color: '#2a2d30', roughness: .6, metalness: .3});
    const glowM = new THREE.MeshStandardMaterial({color: '#fff4d8', emissive: '#ffc870', emissiveIntensity: .1, roughness: .4});
    darkM.userData.toy = glowM.userData.toy = true;
    const n = ST.glamps.length, pm = new THREE.InstancedMesh(poleG, darkM, n), bm = new THREE.InstancedMesh(boxG, glowM, n), mm = new THREE.Matrix4();
    ST.glamps.forEach(([x, z], i) => {mm.makeTranslation(x, ground(x, z) - .05, z); pm.setMatrixAt(i, mm); bm.setMatrixAt(i, mm);});
    pm.castShadow = true; pm.computeBoundingSphere(); bm.computeBoundingSphere(); scene.add(pm, bm);
    ctx.onTod.push(t => {glowM.emissiveIntensity = .1 + t.night * 2.4;});
    ctx._glampN = n;
  }
  return {update(dt, f) {flow.begin(dt,f);if (SLICE) lazyBegin();carsUpdate(dt, f); pedsUpdate(dt, f); lightsUpdate(); railsUpdate(dt, f);}, cars, peds, ST};
}

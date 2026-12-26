import {mallLounge,mallDirectory} from './finish_gallery.js?v=1012';
import {mallDetail, evergreen, parcel, leaves} from './mall_refine.js?v=1012';
// ---------- 商场公共区（地编 2026-12-12，总策划：商场第 ④ 批，万象城 / SM 一期 / SM 二期一起做）----------
// 由 mall_finish.js 在找到商场后调一次：makeMallPublic(ctx, I, cfg)。不改各商场自己的文件。
// 先在每层按 2 米网格探出「能站、不挡人、四周空」的走廊点（商场自己的 surface / blocker），能进去的店里（WALK）不算；然后：
//   · 休息座椅 + 绿植池：四周 2.4 米都空的点，互相隔 14 米以上，每层最多 8 组（加挡人）
//   · 导视牌：每部扶梯旁一座楼层索引立牌（两面发光，写各层的店），每层再放两座
//   · 中庭：悬挂装置（几十颗暖光球挂在细线上，螺旋排开）；没有中庭的 SM 一期在横街放一组节日堆头（礼盒 + 小树）
//   · 逛街的人：toyfolk 实例化，每层 20～40 人，提着购物袋在走廊点之间慢慢走（只在商场离镜头近时才动）
// ?oldpublic 关
import {currentCrowd,paperBag} from './shop_walk.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';

export function makeMallPublic(ctx, I, cfg) {
  const T = ctx.THREE;
  if (/[?&]oldpublic\b/.test(location.search) || !I || !I.inner || !I.toW) return null;
  let rs = cfg.seed || 7; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
  const host = I.inner, Y0 = I.Y0, LV = I.LV, NL = cfg.levels ?? LV.length;
  const free = (x, z, y) => {try {const s = I.surface(x, z, y + .3); return s !== null && s !== undefined && Math.abs(s - y) < .15 && !I.blocker(x, z, y + .5);} catch (e) {return false;}};
  const inShop = (lx, lz) => (I.WALK || []).some(w => {const dx = lx - w.mx, dz = lz - w.mz, u = dx * w.tx + dz * w.tz, v = -(dx * w.nx + dz * w.nz); return Math.abs(u) < w.hw + .5 && v > -.8 && v < w.D + .5;});
  const halls=[...new Set([I.lift,...(I.lifts2||[])].flatMap(l=>l?.cars?.map(c=>c.hall)||[]))];
  const atDoor=(x,z,k)=>halls.some(h=>{
    const e=h.M.elements,dx=x-e[12],dz=z-e[14];
    return Math.abs(dx*e[0]+dz*e[2])<6.3&&Math.abs(dx*e[8]+dz*e[10])<6.15;
  })||(I.act?.spots||[]).some(s=>{
    if(s.v0!==-1.2||Math.abs(s.y-LV[k])>.4)return false;
    const f=s.F,dx=x-f.ox,dz=z-f.oz;
    return Math.abs(dx*f.tx+dz*f.tz)<3.45&&Math.abs(dx*f.nx+dz*f.nz)<3.85;
  });
  const D8 = Array.from({length: 8}, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
  const clear = (x, z, y, d) => D8.every(([a, b]) => free(x + a * d, z + b * d, y));
  // ---- 走廊点 ----
  const PTS = [];
  for (let k = 0; k < NL; k++) {const y = Y0 + LV[k], L = [];
    for (let lx = cfg.x0; lx <= cfg.x1; lx += 2) for (let lz = cfg.z0; lz <= cfg.z1; lz += 2) {
      if (cfg.ok && !cfg.ok(lx, lz, k)) continue; if (inShop(lx, lz)||atDoor(lx,lz,k)) continue;
      const [x, z] = I.toW(lx, lz); if (!free(x, z, y) || !clear(x, z, y, 1.2)) continue; L.push({x, z, lx, lz});}
    PTS.push(L);}
  // ---- 材质、几何收集 ----
  const cvs = (w, h, f) => {const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;};
  const M = {vc: new T.MeshStandardMaterial({vertexColors: true, roughness: .55, metalness: .05}), steel: new T.MeshStandardMaterial({color: '#dfe3e6', metalness: .9, roughness: .25}),
    glow: new T.MeshBasicMaterial({vertexColors: true, toneMapped: false}), wire: new T.MeshBasicMaterial({color: '#9a9a9a'})};
  for (const m of Object.values(M)) m.userData.noFinish = true;
  const BK = new Map(), col = new T.Color();
  const push = (m, g, c) => {g = g.index ? g.toNonIndexed() : g; if (m.vertexColors) {col.set(c || '#ffffff'); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([col.r, col.g, col.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3));} else if (g.attributes.color) g.deleteAttribute('color'); if (g.attributes.uv && m.vertexColors) {} (BK.get(m) || BK.set(m, []).get(m)).push(g);};
  const box = (m, x, y, z, w, h, d, ry, c) => {const g = new T.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); g.rotateY(ry || 0); g.translate(x, y, z); push(m, g, c);};
  const cyl = (m, x, y, z, r0, r1, h, seg, c) => {const g = new T.CylinderGeometry(r0, r1, h, seg); g.translate(x, y + h / 2, z); push(m, g, c);};
  const ball = (m, x, y, z, r, c) => {const g = new T.IcosahedronGeometry(r, mallDetail && r < .07 ? 0 : 1); g.translate(x, y, z); push(m, g, c);};
  const BLK = [];   // 挡人：[x, z, 半径, 底, 顶]
  const yaw = I.toW(1, 0), yo = I.toW(0, 0), AX = Math.atan2(-(yaw[1] - yo[1]), yaw[0] - yo[0]);   // 商场本地 x 轴在世界里的朝向（绕 y）
  const placed = [];
  const spaced = (p, k, d) => !placed.some(q => q.k === k && Math.hypot(q.x - p.x, q.z - p.z) < d);
  // ---- 座椅 + 绿植池 ----
  const lounge=mallLounge(host,cfg.name);
  let nSeat = 0;
  for (let k = 0; k < NL; k++) {const y = Y0 + LV[k], cand = PTS[k].filter((p, i) => i % 3 === 0 && clear(p.x, p.z, y, 2.4)); let n = 0;
    for (const p of cand.sort(() => rnd() - .5)) {if (n >= (cfg.seats ?? 8) || !spaced(p, k, 14)) continue; placed.push({x: p.x, z: p.z, k}); n++; nSeat++;
      const ry = AX + (rnd() < .5 ? 0 : Math.PI / 2), cs = Math.cos(ry), sn = Math.sin(ry), at = (u, v) => [p.x + u * cs + v * sn, p.z - u * sn + v * cs];
      lounge?.rest(p.x,y,p.z,ry,nSeat);
      for (const s of [-1, 1]) {const [bx, bz] = at(s * 1.25, 0); box(M.vc, bx, y, bz, 1.6, .06, .5, ry, '#8a6446'); box(M.vc, bx, y + .42, bz, 1.6, .06, .5, ry, '#8a6446');   // 两张长椅夹一个绿植池
        for (const t of [-.65, .65]) {const [lx, lz] = at(s * 1.25 + t, 0); box(M.steel, lx, y, lz, .05, .42, .44, ry);} const [kx, kz] = at(s * 1.25, s * .22); box(M.vc, kx, y + .48, kz, 1.6, .38, .05, ry, '#8a6446');}
      box(M.vc, p.x, y, p.z, .8, .5, .8, ry, '#d8d0c2'); box(M.steel, p.x, y + .5, p.z, .84, .03, .84, ry);
      if(mallDetail){
        for(let i=-1;i<=1;i++){
          const [x,z]=at(i*.215,0);
          push(M.vc,leaves(T,x,y+.53,z,i?.397:.515,13),i?'#517544':'#365743');
        }
        for(const s of [-1,1])for(let j=-2;j<=2;j++){
          const [x,z]=at(s*1.25,j*.095);
          box(M.vc,x,y+.482,z,1.59,.014,.085,ry,j%2?'#966c4b':'#b58960');
        }
        for(let i=0;i<7*5;i++)rnd();  // 保留原七个绿球消耗的随机序列，不挪动行人和其他摆设。
      }else
      for (let i = 0; i < 7; i++) ball(M.vc, p.x + (rnd() - .5) * .5, y + .7 + rnd() * .5, p.z + (rnd() - .5) * .5, .18 + rnd() * .1, rnd() < .5 ? '#3f7a3a' : '#5a9a48');
      cyl(M.vc, p.x, y + .5, p.z, .03, .04, .6, 5, '#5a4030');
      BLK.push([p.x, p.z, 2.1, y - .5, y + 1.5]);}}
  // ---- 导视牌 ----
  const floorText = cfg.floors || LV.map((_, k) => [`${cfg.names ? cfg.names[k] : 'L' + (k + 1)}`, (I.WALK || []).filter(w => w.k === k).map(w => w.spec && w.spec.name).filter(Boolean).slice(0, 4).join(' · ') || '购物 · 餐饮']);
  const dirT = lounge ? cvs(512,1024,(g,w,h)=>mallDirectory(g,w,h,cfg,LV,I.act?.spots,floorText)) : cvs(256, 512, (g, w, h) => {g.fillStyle = cfg.signBg || '#1d2a33'; g.fillRect(0, 0, w, h); g.fillStyle = cfg.signFg || '#e8c97a'; g.font = 'bold 30px "Microsoft YaHei",sans-serif'; g.textAlign = 'center'; g.fillText(cfg.title || '楼层索引', w / 2, 46);
    g.fillRect(30, 62, w - 60, 2); const n = floorText.length; floorText.slice().reverse().forEach(([f, t], i) => {const y = 100 + i * (h - 130) / n; g.fillStyle = cfg.signFg || '#e8c97a'; g.font = 'bold 36px sans-serif'; g.textAlign = 'left'; g.fillText(f, 22, y + 10);
      g.fillStyle = '#ffffff'; g.font = '17px "Microsoft YaHei",sans-serif'; const words = t.split(' · '); words.forEach((wd, j) => g.fillText(wd, 92, y - 6 + j * 22));});});
  const signM = new T.MeshBasicMaterial({map: dirT, toneMapped: false}); signM.userData.noFinish = true;
  const signAt = (x, z, k, ry) => {const y = Y0 + LV[k]; lounge?.kiosk(x,y,z,ry,k); box(M.vc, x, y, z, .76, 2.3, .22, ry, '#2a2d31'); box(M.steel, x, y + 2.3, z, .8, .04, .26, ry);
    for (const s of [-1, 1]) {const g = new T.PlaneGeometry(.66, 1.32); if (s < 0) g.rotateY(Math.PI); g.translate(0, 1.4, s * .115); g.rotateY(ry); g.translate(x, y, z); push(signM, g);}
    BLK.push([x, z, .55, y - .5, y + 2.4]);};
  let nSign = 0;
  for (const e of I.E || []) {const k = e.k; if (k >= NL) continue; const y = Y0 + LV[k]; const cx = (e.x0 + e.x1) / 2, cz = ((e.z0 ?? 0) + (e.z1 ?? 0)) / 2;
    for (const [dx, dz] of [[e.x1 - cx + 1.6, 0], [e.x0 - cx - 1.6, 0], [0, (e.z1 ?? cz) - cz + 1.6], [0, (e.z0 ?? cz) - cz - 1.6]]) {const [x, z] = I.toW(cx + dx, cz + dz);
      if (!(I.toL && atDoor(...I.toL(x,z),k)) && free(x, z, y) && clear(x, z, y, .9) && spaced({x, z}, k, 6)) {signAt(x, z, k, AX + (dx ? Math.PI / 2 : 0)); placed.push({x, z, k}); nSign++; break;}}}
  for (let k = 0; k < NL; k++) {let n = 0; for (const p of PTS[k].slice().sort(() => rnd() - .5)) {if (n >= 2) break; if (!spaced(p, k, 18) || !clear(p.x, p.z, Y0 + LV[k], 1.6)) continue; signAt(p.x, p.z, k, AX + (rnd() < .5 ? 0 : Math.PI / 2)); placed.push({x: p.x, z: p.z, k}); n++; nSign++;}}
  // ---- 中庭悬挂装置 / 节日堆头 ----
  for (const A of cfg.atria || []) {const n = A.n || 48, yTop = Y0 + A.top, yLo = Y0 + A.low; for (let i = 0; i < n; i++) {const t = i / n, a = t * Math.PI * 2 * 3.2, rr = .25 + .7 * ((i * 37) % n) / n;
      const lx = A.x + Math.cos(a) * A.rx * rr * .75, lz = A.z + Math.sin(a) * A.rz * rr * .75, [x, z] = I.toW(lx, lz), yy = yLo + (yTop - yLo) * (.15 + .7 * ((i * 53) % n) / n);
      ball(M.glow, x, yy, z, A.r || .32, pick(cfg.ballC || ['#fff2d6', '#ffe0a8', '#fff8ec', '#ffd27a'])); cyl(M.wire, x, yy, z, .006, .006, yTop - yy, 3);}}
  for (const S of cfg.stands || []) {const [x, z] = I.toW(S.x, S.z), y = Y0 + LV[S.k];
    if(mallDetail){
      evergreen(T,x,y+.3,z,1.57,2.75,(g,c)=>push(M.vc,g,c));
      cyl(M.steel,x,y,z,2.61,2.65,.047,40);
      for(let i=0;i<97;i++){
        const t=i/97,a=t*Math.PI*12,r=1.53*(1-t*.9);
        ball(M.glow,x+Math.cos(a)*r,y+.35+t*2.58,z+Math.sin(a)*r,.037,'#ffd687');
      }
    }else for (let t = 0; t < 4; t++) cyl(M.vc, x, y + .3 + t * .65, z, 1.3 - t * .3, 1.6 - t * .3, .75, 14, '#2f6b3a'); cyl(M.vc, x, y, z, .25, .25, .3, 8, '#6b4a32'); ball(M.glow, x, y + 3.1, z, .22, '#ffd27a');
    for (let i = 0; i < 30; i++) {const a = rnd() * 6.28, h = rnd() * 2.4, R = 1.5 - h * .45; ball(M.glow, x + Math.cos(a) * R, y + .5 + h, z + Math.sin(a) * R, .06, pick(['#ff4a3a', '#ffd27a', '#7fd3ff']));}
    for (let i = 0; i < 8; i++) {const a = i / 8 * 6.28, d = 2.1 + rnd() * .4, sz = .35 + rnd() * .3; const tone=pick(mallDetail?['#923842','#284562','#cfad65','#f4e8ce','#246456']:['#c8102e','#2f7fd1','#e8c46a','#ffffff','#2fa36b']);
      if(mallDetail)parcel(box,M.vc,x+Math.cos(a)*d,y+.048,z+Math.sin(a)*d,sz,a,tone);else box(M.vc,x+Math.cos(a)*d,y,z+Math.sin(a)*d,sz,sz,sz,a,tone);}
    BLK.push([x, z, 2.7, y - .5, y + 3.5]);}
  // ---- 合并、挂上 ----
  const grp = new T.Group(); grp.name = (cfg.name || 'mall') + '_public';
  for (const [m, arr] of BK) {const g = mergeAll(T, arr); const me = new T.Mesh(g, m); me.frustumCulled = false; grp.add(me);}
  host.add(grp);
  if (BLK.length) (ctx.blockers = ctx.blockers || []).push((x, z, y) => {for (const [bx, bz, r, y0, y1] of BLK) if (Math.abs(x - bx) < r && Math.abs(z - bz) < r && y > y0 && y < y1 && Math.hypot(x - bx, z - bz) < r) return true; return false;});
  // ---- 逛街的人 ----
  const walkers = [], items = [];
  for (let k = 0; k < NL; k++) {const L = PTS[k]; if (L.length < 10) continue; const n = Math.min(cfg.people ?? 30, Math.floor(L.length / 4)), y = Y0 + LV[k];
    for (let i = 0; i < n; i++) {const p = pick(L); walkers.push({k, y, x: p.x, z: p.z, tx: p.x, tz: p.z, wait: rnd() * 4, sp: .8 + rnd() * .5, ry: rnd() * 6.28, bag: rnd() < .7}); items.push({x: p.x, y, z: p.z, ry: 0, s: .95 + rnd() * .1, bag:walkers[walkers.length-1].bag, v: (i * 7 + k * 3) % 16});}}
  let FK = null, crowd = null, bagIM = null;
  try {FK = makeFolk(T); crowd = FK.crowd(host, items, currentCrowd?'walk':'stand');} catch (e) {console.warn('商场逛街的人', e);}
  const bagN = walkers.filter(w => w.bag).length;
  if (bagN) {bagIM = new T.InstancedMesh(currentCrowd?paperBag(T):new T.BoxGeometry(.26, .3, .1), new T.MeshStandardMaterial({vertexColors:currentCrowd,roughness: .7}), bagN); bagIM.frustumCulled = false; let j = 0; for (const w of walkers) if (w.bag) {w.bi = j; bagIM.setColorAt(j, col.set(pick(['#c8102e', '#f6e1e6', '#1a1a1f', '#e8c97a', '#2f7fd1', '#ffffff']))); j++;} host.add(bagIM);}
  const m4 = new T.Matrix4(), q = new T.Quaternion(), V = new T.Vector3(), S1 = new T.Vector3(1, 1, 1), Yx = new T.Vector3(0, 1, 0);
  const lineFree = (w, x1, z1) => {const d = Math.hypot(x1 - w.x, z1 - w.z), n = Math.ceil(d / 1.5); for (let i = 1; i <= n; i++) {const t = i / n; if (!free(w.x + (x1 - w.x) * t, w.z + (z1 - w.z) * t, w.y)) return false;} return true;};
  let acc = 0, t0 = 0;
  if (crowd && crowd.set) (ctx.onFrame = ctx.onFrame || []).push(dt => {
    const cam = ctx.camera && ctx.camera.position; if (!cam || !host.visible) return; t0 += dt || .016; acc += dt || .016; if (acc < 1 / 30) return; const st = Math.min(acc, .2); acc = 0;
    for (let i = 0; i < walkers.length; i++) {const w = walkers[i];
      if (w.wait > 0) w.wait -= st;
      else {const dx = w.tx - w.x, dz = w.tz - w.z, d = Math.hypot(dx, dz);
        if (d < .3) {w.wait = 1 + rnd() * 5; const L = PTS[w.k]; for (let tries = 0; tries < 4; tries++) {const p = pick(L); if (Math.hypot(p.x - w.x, p.z - w.z) < 25 && lineFree(w, p.x, p.z)) {w.tx = p.x; w.tz = p.z; break;}}}
        else {const s = Math.min(d, w.sp * st); w.x += dx / d * s; w.z += dz / d * s; w.ry = Math.atan2(dx, dz);}}
      const item=items[i],look=FK.PAL[item.v];
      const size=currentCrowd?item.s:1;
      const bob=currentCrowd||w.wait>0?0:Math.abs(Math.sin(t0*7+i))*.03;
      crowd.set(i,w.x,w.y+bob,w.z,w.ry,size);
      if(currentCrowd&&w.bag&&bagIM){
        // 与提袋一侧手臂共享步相。脚停稳后手提袋回到身体侧面。
        const gait=crowd.motionAt(i),phase=gait?.phase||0,m=gait?.amount||0;
        const sc=size*(look.age==='kid'?.72:look.age==='elder'?.96:1);
        const side=(.32+.024*Math.sin(phase)*m)*sc*look.w,front=(.034+m*(.105+.043*Math.cos(phase)))*sc;
        const sn=Math.sin(w.ry),cs=Math.cos(w.ry);
        const lift=m*(.014-.019*Math.cos(2*phase-.45));
        V.set(w.x+cs*side+sn*front,w.y+sc*(.456+lift)*look.k,w.z-sn*side+cs*front);
        m4.compose(V,q.setFromAxisAngle(Yx,w.ry),S1.setScalar(sc));
        bagIM.setMatrixAt(w.bi,m4);continue;
      }
      if (w.bag && bagIM) {const ox = Math.cos(w.ry) * .32, oz = -Math.sin(w.ry) * .32; m4.compose(V.set(w.x + ox, w.y + .45 + bob, w.z + oz), q.setFromAxisAngle(Yx, w.ry), S1); bagIM.setMatrixAt(w.bi, m4);}}
    if (bagIM) bagIM.instanceMatrix.needsUpdate = true;
  });
  return {pts: PTS.map(L => L.length), seats: nSeat, signs: nSign, people: walkers.length};
}

function mergeAll(T, arr) {
  const hasC = arr.some(g => g.attributes.color), hasUV = arr.some(g => g.attributes.uv);
  let n = 0; for (const g of arr) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), colA = hasC ? new Float32Array(n * 3).fill(1) : null, uvA = hasUV ? new Float32Array(n * 2) : null;
  let o = 0; for (const g of arr) {if (!g.attributes.normal) g.computeVertexNormals(); const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    if (colA && g.attributes.color) colA.set(g.attributes.color.array, o * 3); if (uvA && g.attributes.uv) uvA.set(g.attributes.uv.array, o * 2); o += c; g.dispose();}
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3));
  if (colA) g.setAttribute('color', new T.BufferAttribute(colA, 3)); if (uvA) g.setAttribute('uv', new T.BufferAttribute(uvA, 2)); return g;
}

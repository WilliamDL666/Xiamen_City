// ---------- 东渡邮轮中心停靠的「鼓浪屿号」（生图建模 2026-12-03）----------
// 模型：assets/bld/cruise_ship.glb（tools/v2/bld/b_cruise_ship.py；照 P&O Oriana 实景照片：白船身、赭黄烟囱、两舷橙色救生艇、船尾阶梯退台）
// 数据：assets/bld/cruise_ship.json —— 能走的甲板面（散步甲板 14 米、船尾 9 层退台、丽都甲板 44 米、观景台 47 米）、楼梯、可交互物件位置（船的本地坐标）
// 由 cruise.js 加载（网址不带 ?oldship 时）：摆在 W.lmk.cruise 的位置和朝向（和旧的简化邮轮一样）、藏掉旧船；甲板能走、栏杆外挡人
// 船的本地坐标 (X 船首, Y 船宽, Z 离水线) → 世界：x = c.x + X·cos f − Y·sin f... 见 S2W（和 cruise.js 的 SPw(a, b) 一致：a = X，b = −Y）
// 交互物件（泳池、按摩池、躺椅、吧台、吧凳、望远镜、船首）的世界坐标：ctx.cruiseShip.ia[名字] = [x, y, z, 朝向]，玩法设计接着做
import {classicBay} from './bay_fittings.js?v=1012';
import {trimShip} from './cruise_exterior.js?v=1012';
import {makeCruiseInterior} from './cruise_interior.js?v=1012';

export function makeCruiseShip(ctx, ship) {
  const {THREE, scene, GL} = ctx, f = ship.face, [cx, cz] = ship.c;
  // 玩法设计 12-03：船要开出去（cruise_ride.js 改 ship.c / ship.face），换算每次现读，不用常量；能走的面、挡人、互动点都跟着船走
  const S2W = (X, Y) => {const cf = Math.cos(ship.face), sf = Math.sin(ship.face); return [ship.c[0] + X * cf - Y * sf, ship.c[1] - X * sf - Y * cf];};          // SPw(a = X, b = −Y)
  const W2S = (x, z) => {const cf = Math.cos(ship.face), sf = Math.sin(ship.face), dx = x - ship.c[0], dz = z - ship.c[1]; return [dx * cf - dz * sf, -(dx * sf + dz * cf)];};
  const out = {S2W, W2S, ia: {}, ready: false};
  const pip = (p, x, y) => {let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) {const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;} return c;};
  Promise.all([GL.loadAsync('../assets/bld/cruise_ship.glb?v=1012'), fetch('../assets/bld/cruise_ship.json?v=1012').then(r => r.json())]).then(async ([g, D]) => {
    const m = g.scene; m.position.set(cx, 0, cz); m.rotation.y = f; m.userData.newShip = true;
    m.traverse(o => {if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const mt = o.material;
      if (mt.userData.lit) {mt.emissive = mt.color.clone(); mt.emissiveIntensity = 0; ctx.onTod.push(t => {mt.emissiveIntensity = 1.1 * t.night;});}   // 窗带夜里亮
      else if (mt.userData.glass) {mt.emissive = new THREE.Color('#ffd9a0'); mt.emissiveIntensity = 0; ctx.onTod.push(t => {mt.emissiveIntensity = .25 * t.night;});}});
    // 藏掉旧的简化邮轮（xmmarks.js 摆在同一个位置）
    for (const o of scene.children) if (o !== m && !o.userData.newShip && Math.hypot(o.position.x - cx, o.position.z - cz) < 2 && Math.abs(o.position.y) < 1 && o.children && o.children.length) o.visible = false;
    scene.add(m);
    out.interior = makeCruiseInterior(ctx, out, m, D); if (out.interior) await out.interior.detailReady;
    const lobby = out.interior?.root.getObjectByName('中庭大堂');
    if (lobby && !new URLSearchParams(location.search).has('oldharbour')) {
      const warmed = new Set();
      out.interior.root.traverse(o => {
        const m = o.material;
        if (!m?.isMeshStandardMaterial || warmed.has(m) || m.transparent || m.emissiveIntensity > .4) return;
        warmed.add(m);
        if (!m.emissive.getHex()) m.emissive.copy(m.color);
        m.emissiveIntensity = Math.max(.19, m.emissiveIntensity);
        if (m.map && !m.emissiveMap) m.emissiveMap = m.map;
      });
      try {lobby.add((await GL.loadAsync('../assets/bld/harbour_atrium.glb?v=1012')).scene);}
      catch(e) {console.warn('中庭吊灯未加载', e);}
    }
    if (out.interior) import('./geo_sleep.js?v=1012').then(g => g.makeGeoSleep(ctx, {name: '游轮船内', group: out.interior.root})).catch(e => console.error('船内睡眠', e));   // 地编 12-11：船内离开 700 米、看不见时压缩释放，走近分帧还原（跟着船的位置）
    // ---- 能走：甲板面（带洞）+ 楼梯 ----
    const DK = D.decks, ST = D.stairs;
    const heights = (X, Y) => {const hs = [];
      for (const d of DK) if (pip(d.poly, X, Y) && !(d.holes || []).some(h => pip(h, X, Y))) hs.push(d.z);
      for (const s of ST) {const [ax, ay, az] = s.a, [bx, by, bz] = s.b, dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1, t = ((X - ax) * dx + (Y - ay) * dy) / L2;
        if (t < -.05 || t > 1.05) continue; const tt = Math.max(0, Math.min(1, t)); if (Math.hypot(ax + dx * tt - X, ay + dy * tt - Y) <= s.w / 2) hs.push(az + (bz - az) * tt);}
      if (out.interior) hs.push(...out.interior.heights(X, Y)); return hs;};
    const inBox = (X, Y) => X > -136 && X < 136 && Math.abs(Y) < 18;
    ctx.surfaces.push((x, z, yNow) => {if (yNow < 12) return null; const [X, Y] = W2S(x, z); if (!inBox(X, Y)) return null; let best = null;
      for (const h of heights(X, Y)) if (h <= yNow + .7 && (best === null || h > best)) best = h; return best;});
    // 挡人：人在船上（12 米以上）时，脚下没有能站的面（栏杆外、上层建筑墙里）就不让走
    (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (y < 12 || y > 60) return false; const [X, Y] = W2S(x, z); if (X < -140 || X > 140 || Math.abs(Y) > 22) return false;
      return !!out.interior?.blocked(X, Y, y) || !heights(X, Y).some(h => Math.abs(h - y) < .75);});
    // 船上不管城市楼块的碰撞（旧邮轮登记的那个大碰撞框在码头高度照样挡着船身）
    (ctx.freeZones = ctx.freeZones || []).push((x, z, y) => {if (y < 12) return false; const [X, Y] = W2S(x, z); return inBox(X, Y);});
    // 交互物件世界坐标
    // 互动点世界坐标：[x, y(离水线高 = 世界高度), z, yaw]，yaw 和 spots / __v2.walk 一样：看的方向 = (sin yaw, cos yaw)
    const cf = Math.cos(f), sf = Math.sin(f);   // 停在码头时的朝向（开船以后 cruise_ride.js 每帧重算 ia）
    for (const [k, [X, Y, Z, phi]] of Object.entries(D.ia)) {const [x, z] = S2W(X, Y), c = Math.cos(phi), s = Math.sin(phi), dx = c * cf - s * sf, dz = -c * sf - s * cf;
      out.ia[k] = [+x.toFixed(2), +Z.toFixed(2), +z.toFixed(2), +Math.atan2(dx, dz).toFixed(3)];}
    if(!classicBay)trimShip(ctx,m);
    out.decks = DK; out.stairs = ST; out.model = m; out.D = D; out.ship = ship; out.heights = heights; out.ready = true;
    console.log(`邮轮「鼓浪屿号」：${D.tris} 面，甲板 ${DK.length} 块、楼梯 ${ST.length} 段、交互点 ${Object.keys(D.ia).length} 个`);
  }).catch(e => console.error('邮轮模型', e));
  return out;
}

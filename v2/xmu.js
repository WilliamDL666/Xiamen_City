import {playYanwu} from './yanwu_field.js?v=1012';
import {finishQunxian} from './qunxian_walk.js?v=1012';
// ---------- 厦门大学精修（生图建模 2026-12-11 起，总策划：「复刻厦门大学本来的样子，交互性强一点」）----------
// 分批：① 建南大会堂 + 南安、南光、成智、成义四栋配楼 + 礼堂室内和演出（本文件 + xmu_jiannan.js）
//       ② 群贤、嘉庚楼群、芙蓉湖黑天鹅、图书馆   ③ 芙蓉宿舍、南光餐厅、四人宿舍和阶梯教室（xmu_rooms.js）   ④ 校门、芙蓉隧道涂鸦、共享单车、学生、校园导览（xmu_campus.js，导览接口 ctx.xmuTour）
// 模型：tools/v2/bld/xmu/b_*.py（Blender，嘉庚风格部件库 jg.py）→ assets/xmu/jn_*.glb；位置朝向来自 OSM 占地（和 Esri 卫星图对过），
//   见 tools/v2/bld/xmu/fp_jn.json、fp_b2.json。旧模型（landmarks2.js 的贴图建南、颂恩楼，tripo_lm.js 的建南、颂恩、群贤）?oldxmu 时才用。
// ② 批：qx_*（群贤楼群三段）、jg_*（嘉庚楼群五栋，连廊在北边那栋里）、lib_main（图书馆，南门口 F 自习）、芙蓉湖黑天鹅（xmu_swan.js）
// 墙面石缝、红砖、瓦垄贴图：jg_tex.js（按材质名 jg_* 套，Blender 那边按米展开 UV）
// 校区（OSM way 154986493）里的楼高以这里为准（地编 city_hfix 那边避开）；原来那几栋 OSM 方块楼用 city.hideAt 藏掉。
const V = 9; /* 9 建南大会堂正脊转向上弦场、加通风天窗 */                     // 改了 GLB 就加一（浏览器缓存）；2 = 加 UV、石缝砖瓦贴图（jg_tex.js）、红砖窗套腰线；3 = 玻璃和窗套改单面片、② 批；4 = 颂恩楼顶改重檐；8 = 白城校门重做成门楼、挪到进校小路尽头；7 = ④ 批校门、颂恩楼拱洞内墙和圆拱门；6 = ③ 批芙蓉宿舍、南光餐厅，颂恩楼红砖拱廊裙座；5 = 返修：深色玻璃白窗框、拱券外廊、群贤楼群高低进退和铜像、颂恩楼横带壁柱、图书馆坡顶
import {scienceArts} from './xmu_arts.js?v=1012';
import {jiannanPlan} from './xmu_grounds.js?v=1012';
import {jiagengPlaza} from './xmu_square.js?v=1012';
import {rebuildSongen} from './songen.js?v=1012';
import {finishCampus} from './xmu_craft.js?v=1012';
import {applyJgTex} from './jg_tex.js?v=1012';
export const XMU_BLD = {
  jn_hall:     {...jiannanPlan, hide: 40, walk: true},       // 建南大会堂（能走进去，碰撞在 xmu_jiannan.js）
  jn_nanan:    {c: [195.94, 669.66], face: 0.2269, hide: 30},                    // 南安楼
  jn_nanguang: {c: [380.81, 691.15], face: -0.3142, hide: 30},                   // 南光楼
  jn_chengzhi: {c: [104.62, 713.84], face: 0.6109, hide: 30},                    // 成智楼
  jn_chengyi:  {c: [457.36, 689.59], face: 0.1745, hide: 26},                    // 成义楼
  // ② 批：位置、朝向、碰撞多边形在各自的 json 里（Blender 脚本写的）；hideL：藏城市楼块的点（本地坐标 lx, lz, 半径）
  qx_west:   {hideL: [[-80, 8, 16], [-46, 10, 8]]},                                // 群贤楼群：囊萤楼 + 连廊
  qx_center: {hideL: [[-25, 8, 14], [0, 2, 14], [24, 8, 14]]},                     //   同安、群贤、集美
  qx_east:   {hideL: [[46, 9, 8], [81, 8, 16]]},                                    //   连廊 + 映雪楼
  jg_a: {hide: 18}, jg_b: {hide: 18}, jg_songen: {hide: 22}, jg_c: {hide: 18}, jg_d: {hide: 18},   // 嘉庚楼群（颂恩楼 + 四栋翼楼）
  // ③ 批：芙蓉一～四宿舍、南光餐厅（json 里有 c、face、L、coll、door；hideL 不写就沿长轴每 18 米藏一圈）
  fr_1: {}, fr_2: {}, fr_3: {}, fr_4: {}, ng_canteen: {},
  // ④ 批：群贤校门（OSM gatehouse 原位）、白城校门（进校小路尽头、演武路高架北边）；门额牌匾、隧道、单车、学生、导览在 xmu_campus.js
  gate_qunxian: {hide: 16}, gate_baicheng: {hide: 17},
  lib_main: {hideW: [[126, 185, 26], [160, 168, 16], [190, 170, 18], [190, 212, 18], [228, 198, 16], [150, 216, 14]]},   // 图书馆（世界坐标）
};

import {illuminateXmu} from './xmu_lights.js?v=1012';
export async function makeXmu(ctx) {
  const {THREE, scene, ground, GL} = ctx;
  const glassMats = [];
  const hullOf = (pts) => {      // 2D 凸包
    pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], hi = [];
    for (const p of pts) {while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p);}
    for (let i = pts.length - 1; i >= 0; i--) {const p = pts[i]; while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p);}
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  };
  const addColl = p => {let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of p) {x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z);}
    const o = {p, bb: [x0, z0, x1, z1]}; if (ctx.addColl) ctx.addColl(o); else ctx.colliders.push(o);};
  const out = {}, NT = [];        // NT：楼的占地（世界坐标多边形），里面不长树
  await Promise.all(Object.entries(XMU_BLD).map(async ([k, b]) => {   // b 会和 json 合并，所以用 let 语义（参数可重新赋值）
    const [gl, meta] = await Promise.all([GL.loadAsync(`../assets/xmu/${k}.glb?v=${V}`), b.c ? {} : fetch(`../assets/xmu/${k}.json?v=${V}`).then(r => r.json())]);
    b = {...meta, ...b}; const root = gl.scene;
    const [cx, cz] = b.c, y0 = ground(cx, cz), fc = Math.cos(b.face), fs = Math.sin(b.face), toW = ([lx, lz]) => [cx + lx * fc + lz * fs, cz - lx * fs + lz * fc];
    root.position.set(cx, y0, cz); root.rotation.y = b.face;
    root.traverse(o => {if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const m = o.material; if (!m) return;
      if (/glass/.test(m.name)) {if (!m.userData.jgPrep) {m.userData.jgPrep = 1; m.emissive = new THREE.Color('#ffd49a'); m.emissiveIntensity = 0; glassMats.push(m);}}
      else {m.side = THREE.DoubleSide; m.userData.toy = true;}});
    applyJgTex(THREE, root);
    scene.add(root); root.updateMatrixWorld(true);
    const hides = (b.hide ? [[cx, cz, b.hide]] : []).concat((b.hideL || (b.L ? Array.from({length: Math.ceil(b.L / 18)}, (_, i) => [-b.L / 2 + 9 + i * 18, 0, 11]) : [])).map(([lx, lz, r]) => [...toW([lx, lz]), r]), b.hideW || []);
    for (const [x, z, r] of hides) if (ctx.city && ctx.city.hideAt) ctx.city.hideAt(x, z, r); else (ctx.cityHide = ctx.cityHide || []).push({x, z, r});
    // 碰撞：墙身离地 1～4 米那一圈的凸包（台阶让人走）；礼堂能进去，另算
    if (b.coll) for (const q of b.coll) {const w = q.map(toW); addColl(w); NT.push(w);}      // ② 批起：Blender 脚本给的占地多边形（连廊、外廊下面让人走）
    else if (!b.walk) {const P2 = [], v = new THREE.Vector3();
      root.traverse(o => {if (!o.isMesh || /glass/.test(o.material?.name || '')) return; const pa = o.geometry.attributes.position;
        for (let i = 0; i < pa.count; i += 3) {v.fromBufferAttribute(pa, i); if (v.y > 1 && v.y < 4) {v.applyMatrix4(o.matrixWorld); P2.push([v.x, v.z]);}}});
      if (P2.length > 2) {const h = hullOf(P2); addColl(h); NT.push(h);}}
    else NT.push([[-26, -34.5], [26, -34.5], [26, 37], [-26, 37]].map(toW));
    out[k] = {root, y0, ...b};
  }));
  ctx.onTod.push(t => glassMats.forEach(m => m.emissiveIntensity = t.night * .55));
  scienceArts(ctx,addColl,NT);
  // 楼里不长树（城市数据的树有几棵正好落在礼堂里）：登记 noTree，已经种好的近处地块让它重种
  {const pip = (r, x, z) => {let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const [xi, zi] = r[i], [xj, zj] = r[j]; if (((zi > z) !== (zj > z)) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;} return c;};
    const BB = NT.map(r => {let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of r) {x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z);} return [x0 - 3, z0 - 3, x1 + 3, z1 + 3];});
    const prev = ctx.noTree; ctx.noTree = (x, z, sc) => NT.some((r, i) => {const b = BB[i]; if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) return false; return pip(r, x, z) || pip(r, x + 2, z) || pip(r, x - 2, z) || pip(r, x, z + 2) || pip(r, x, z - 2);}) || !!(prev && prev(x, z, sc));
    if (ctx.city && ctx.city.chunks) for (const c of ctx.city.chunks) if (c.treeMode && Math.abs(c.cx - 330) < 650 && Math.abs(c.cz - 480) < 480) c.treeMode = -1;}
  ctx.xmu = {bld: out};
  // 建南大会堂室内：门厅、观众厅、舞台、演出
  try {(await import('./xmu_jiannan.js?v=1012')).makeJiannanHall(ctx, out.jn_hall);} catch (e) {console.error('建南大会堂室内', e);}
  try {(await import('./xmu_swan.js?v=1012')).makeSwans(ctx);} catch (e) {console.error('芙蓉湖黑天鹅', e);}
  try {(await import('./xmu_rooms.js?v=1012')).makeXmuRooms(ctx, out);} catch (e) {console.error('宿舍、阶梯教室、餐厅', e);}
  try {(await import('./xmu_campus.js?v=1012')).makeXmuCampus(ctx, out);} catch (e) {console.error('校门、芙蓉隧道、单车、学生、导览', e);}
  rebuildSongen(ctx,out);
  jiagengPlaza(ctx);
  illuminateXmu(ctx,out);
  finishCampus(ctx,out);
  finishQunxian(ctx,out);
  playYanwu(ctx);
  // 图书馆：南门口按 F 进去自习一小时（室内不能走，门口做成一次「自习」：时钟拨一小时、提示学到了什么）
  if (!ctx.xmuRooms?.read && out.lib_main?.door) {
    const [dx, dz] = out.lib_main.door, TIPS = ['把《厦门大学校史》翻完了一章', '在三楼靠窗的位置看海看了一会儿', '借了一本闽南建筑的图册', '写完了一篇读书笔记', '在期刊室翻了今天的报纸'];
    const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span>进图书馆自习</span><small>待一小时（游戏时间）</small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
    let near = false;
    addEventListener('keydown', e => {
      if (e.code !== 'KeyF' || e.repeat || !near || !(ctx.getMode && ctx.getMode() === 'walk')) return;
      e.stopImmediatePropagation(); e.preventDefault();
      const r = ctx.game?.consume ? ctx.game.consume({n: '图书馆自习', where: '厦门大学图书馆', mins: 60, cd: 30}) : {ok: true};
      if (!r.ok) {ctx.toast && ctx.toast('图书馆', r.msg || '歇一会儿再来'); return;}
      ctx.toast && ctx.toast('在图书馆自习了一小时', TIPS[Math.floor(Math.random() * TIPS.length)]);
    });
    (ctx.onFrame = ctx.onFrame || []).push(() => {const P = ctx.__P; near = !!(P && Math.hypot(P.x - dx, P.z - dz) < 4.5 && ctx.getMode && ctx.getMode() === 'walk'); pr.style.display = near ? 'flex' : 'none';});
  }
  return ctx.xmu;
}

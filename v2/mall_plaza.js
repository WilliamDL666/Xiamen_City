// 商场门前广场（地编 12-23）：宝龙一城南门水幕广场在这里；湖里万达在 mall_wanda_front.js。都留消防车道和门口直路；门口坐标系：u 沿楼面、v 往外
import {makeFront} from './mall_front.js?v=1012';
import {wandaFront} from './mall_wanda_front.js?v=1012';
import {mountPowerlong} from './mall_powerlong_mount.js?v=1012';
import {pajiFront} from './mall_paji_front.js?v=1012';
// 宝龙一城南门：门口坐标（v2/data/mall_park.json 的 door）、楼心（tripo_landmarks.json），f 朝外，t 沿楼面
const PD = [7960.1, -4989.3], PC = [7953, -5034], PF = (() => {const x = PD[0] - PC[0], z = PD[1] - PC[1], n = Math.hypot(x, z); return [x / n, z / n];})(), PT = [-PF[1], PF[0]];
const PLM = (u, v) => [PD[0] + PT[0] * u + PF[0] * v, PD[1] + PT[1] * u + PF[1] * v];
export function makeMallPlaza(ctx) {
  // ---- 宝龙一城南门水幕广场（12-23 第五轮，风格统一到 SM、万象城）：都在 mall_front.js；门口直路 u -5～5、贴楼 8 米消防车道（v 0～8）留空 ----
  const PA = Math.atan2(-PT[1], PT[0]), FR = makeFront(ctx, {id: 'powerlong', MAP: PLM, ANG: PA});
  FR.path(-5, 5, 0, 44);
  // 新外壳（四个门和鲜芋仙敞开）摆好以后要换掉的两样：门口两块导览牌原来在鲜芋仙橱窗前面，挪到门柱前；鲜芋仙凸窗里的立体陈列撤掉。旧外壳时照旧
  const LV = [['B1', '精品超市 · 美食集市 · 停车场'], ['1F', '喜茶 · 周大福 · 优衣库 · 鲜芋仙'], ['2F', '六福珠宝 · 瑞幸咖啡 · 时装 · 童装'], ['3F', '莲香楼 · 七欣天 · 遇见小面 · 煲仔皇'], ['4F', '影城 · 宝龙艺术中心 · 陶乡涮涮锅']];
  const boards = (u, bay) => {const F = makeFront(ctx, {id: 'powerlong', MAP: PLM, ANG: PA}), add = ctx.addColl, C = []; if (add) ctx.addColl = o => {C.push(o); add(o);}; try {for (const s of [-1, 1]) F.kiosk(s * u, -2.6, [0, 1, 2, 3, 4], LV);} finally {if (add) ctx.addColl = add;}
    if (bay) F.windows([bay], -5.82, 3.7, .5); F.finish(); return () => {F.G.visible = false; for (const o of C) o.y0 = o.y1 = -1e9;};};
  const dropOld = boards(9.6, [-11.6, 5.6, 'cake']);
  let tries = 0; const wait = setInterval(() => {const lod = ctx.scene.getObjectByName('tripo:powerlong'); if (++tries > 300) return clearInterval(wait); if (!lod) return; clearInterval(wait);
    let fresh = false; lod.traverse(o => {if (o.isMesh && /^bf_door/.test([].concat(o.material)[0].name || '')) fresh = true;}); if (!fresh) return;
    dropOld(); boards(7.2); mountPowerlong(ctx, lod).then(r => {ctx.powerlong = r;}).catch(e => console.error('宝龙室内', e));}, 1000);
  FR.curtain(22.5, 20.5, 20, 9.5, '宝龙一城 · 水幕广场'); FR.fountain(-20, 21);
  for (const s of [-1, 1]) {for (const v of [25.2, 33]) FR.tree(s * 10.5, v, .42, true); for (const v of [19.5, 27.5, 35.5]) FR.planter(s * 7.6, v, 1.3, 4); for (const v of [11.5, 41.8]) FR.lamp(s * 6.2, v, -s);
    FR.planter(s * 15, -4.4, 3.2, 1.1); FR.planter(s * 26, -4.4, 3.2, 1.1); FR.lantern(s * 12, 10.5); FR.lantern(s * 26, 10.5);}
  [[16.5, 28.6, 0], [28.5, 28.6, 1], [-14.5, 29, 2], [-22, 29, 6], [18, 11.6, 3], [-18, 11.6, 4]].forEach(([u, v, i]) => FR.rest(u, v, i));
  FR.tree(37.5, 11.5, .75); FR.tree(-31, 13, .75); for (const v of [8, 19, 28]) FR.glow(0, v, 8, .55); FR.lantern(11, 27.5); FR.lantern(-27, 27);
  FR.windows([[26.25, 6.2, 'drink'], [18.75, 6.2, 'jewel'], [11.6, 5.6, 'wear'], [-18.75, 6.2, 'book'], [-26.25, 6.2, 'market']], -5.82, 3.7, .5);
  // 西、北、东三个侧门：两盆花、两盏门灯（花箱长边顺着墙；东门右手边是地库坡道，灯和花箱都往里收）
  for (const [gu, gv, ax] of [[59.6, -54.4, 1], [0, -93.6, 0], [-59.6, -42.4, 1]]) for (const s of [-1, 1]) {const q = (a, out) => ax ? [gu + Math.sign(gu) * out, gv + s * a] : [gu + s * a, gv - out];
    if (gu < 0 && s < 0) {FR.lantern(...q(3.4, .5)); continue;}
    FR.planter(...q(5.6, .35), ax ? 1.1 : 3, ax ? 3 : 1.1); FR.lantern(...q(3.5, 1.4));}
  FR.finish();
  try {pajiFront(ctx);} catch (e) {console.error('磐基门前', e);}          // 磐基：弧形台阶花园、雕塑、自动门（等外壳摆好再做）
  const wanda = wandaFront(ctx);                                          // 湖里万达：北广场、西门、金街
  return {powerlong: FR, wanda};
}

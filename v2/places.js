// 地点名 → 真实大门（G8，玩法设计）。任务光柱、指路箭头、打卡判定都用它
// 入口数据来自地编的入口登记表 entrances.js；这里只管"哪个地点对应哪几个门"
// 指向门外落脚点 stand（人站这儿正对大门）；有好几个门的，指离玩家最近、已经做出来（built !== false）的那个
import {ENTRANCES} from './entrances.js?v=1012';

// 地点名（导览景点名 / 任务地点名）→ 候选入口 id，按优先顺序
export const PLACE_DOORS = {
  '世茂海峡大厦': ['towerA_ground', 'mall_main'],       // 去塔楼：A 塔 3号入口（门口按 F 坐电梯）；商场正门进去也能坐电梯
  '世茂广场': ['mall_main'],
  '世茂商场': ['mall_main'],
  '云上厦门观光厅': ['towerA_ground', 'mall_main'],
  '康莱德酒店': ['towerA_ground', 'mall_main'],
  '帝景苑': ['dijing_lobby'],
  '东渡邮轮中心': ['cruise_main', 'cruise_south', 'cruise_north'],
  '厦门站': ['station_south', 'station_north'],
  '厦门轮渡码头': ['ferry_xiamen'],
  '钢琴码头': ['ferry_gulangyu'],
  '鼓浪屿钢琴码头': ['ferry_gulangyu'],
  '钟鼓索道': ['cable_huyuan', 'cable_south'],
};

// 地铁 1 号线（玩法设计）：「镇海路站」→ 这一站的全部出入口；「地铁跨海 · 集美学村」→ 吕厝站的出入口（从吕厝坐北行车过海）
for (const e of ENTRANCES) {if (e.scene !== 'metro') continue; const m = /· (\S+站) /.exec(e.name); if (m) (PLACE_DOORS[m[1]] = PLACE_DOORS[m[1]] || []).push(e.id); if (m && m[1] === '吕厝站') (PLACE_DOORS['地铁跨海 · 集美学村'] = PLACE_DOORS['地铁跨海 · 集美学村'] || []).push(e.id);}
const byId = id => ENTRANCES.find(e => e.id === id);
// 某个地点能用的入口（built === false 的先跳过）
export function doorsOf(name) {
  return (PLACE_DOORS[name] || []).map(byId).filter(e => e && e.built !== false && e.stand);
}
// 地点名 → {n 入口名, x, z, id, door: true}；from = {x, z} 时挑最近的门，否则按优先顺序取第一个；没有对应入口返回 null
export function doorOf(name, from) {
  const ds = doorsOf(name); if (!ds.length) return null;
  let e = ds[0];
  if (from && ds.length > 1) {let bd = 1e18; for (const d of ds) {const dd = (d.stand[0] - from.x) ** 2 + (d.stand[1] - from.z) ** 2; if (dd < bd) {bd = dd; e = d;}}}
  return {n: e.name, x: e.stand[0], z: e.stand[1], id: e.id, door: true, place: name};
}
// 是否站在这个地点的某个入口旁边（打卡用：门口离楼的中心可能超过打卡半径）
export function nearDoorOf(name, x, z, r = 30) {
  return doorsOf(name).some(e => Math.hypot(e.stand[0] - x, e.stand[1] - z) < r || Math.hypot(e.door[0] - x, e.door[1] - z) < r);
}
export {ENTRANCES};

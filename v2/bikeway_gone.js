// 删掉「厦门空中自行车道」（地编 2026-12-18，用户定的：整条删掉；任务书 docs/任务书_1218_全图灰地面.md 第二节）
// 按 OSM 编号认，不按序号。数据文件不动：桥面照样占着噪声表的序号，只是不生成，别的桥高度不变。?oldbikeway 看原来的
const WAY = [507018488, 507019906, 507018489, 507018491, 895819322, 895819323];
const RAMP = [507018969, 507019904];                                        // 只通到这条车道的两小段坡道
const STUB = [1231732566, 1231732568, 1231732570, 1231732571, 1231732573, 1231732554, 1388115873, 1498662669, 1231732574, 177695020];   // 旧步道的接头：v915 步道抬高以后，它们停在步道底下 7 到 19 米的半空，哪头都不通；最后两条（277 米、62 米）和步道并排却接不上去，跨机动车道处离地只有 1.7～2.3 米，车会撞
export const NAME = '厦门空中自行车道';
export function dropBikeway(W, META, Q = '') {
  if (/[?&]oldbikeway\b/.test(Q)) return 0;
  const ids = new Set([...WAY, ...RAMP, ...(/[?&]oldstub\b/.test(Q) ? [] : STUB)]), lines = []; let n = 0;
  W.decks.forEach((d, i) => {const id = META[i]?.id; if (!ids.has(id)) return; d.gone = true; n++; if (WAY.includes(id)) lines.push([d.p[0], d.p[d.p.length - 1]]);});
  if (Array.isArray(W.names)) W.names = W.names.filter(q => q[0] !== NAME); if (W.spots) delete W.spots[NAME];
  // 大小地图：那条线的两头和桥面的两头对得上（地图坐标取整，差 1 米以内）
  const at = (p, x, z) => Math.abs(p[0] - x) < 1.01 && Math.abs(p[1] - z) < 1.01;
  W.goneRoad = p => {const s = p[0], e = p[p.length - 1]; return lines.some(([a, b]) => at(a, ...s) && at(b, ...e) || at(b, ...s) && at(a, ...e));};
  return n;
}

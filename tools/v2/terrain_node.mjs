// 离线工具用的地形：和页面 main.js 一样，在 grid.bin 上叠北部、中山公园整平和山地增量（连桥面数据高度一起），不然山里的桥按平地算。用法：await terrain(W, H)，H 是 grid.bin 的 Int16Array（分米），原地改
import fs from 'fs';
import {zhongGrade, zhongBridges} from '../../v2/zhongpark_plan.js';
import {northGrade} from '../../v2/northview_plan.js';
import {applyRidge} from '../../v2/ridge.js';
import {mallGrade} from '../../v2/mall_ground.js';
export async function terrain(W, H) {
  const F = new Float32Array(H.length), f0 = globalThis.fetch, l0 = globalThis.location; for (let i = 0; i < H.length; i++) F[i] = H[i] / 10;
  northGrade(W.grid, F); zhongGrade(W.grid, F); zhongBridges(W.decks);
  globalThis.location = {search: ''}; globalThis.fetch = async u => {const b = fs.readFileSync(new URL('../../v2/' + String(u).split('?')[0], import.meta.url)); return {json: () => JSON.parse(b), arrayBuffer: () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length)};};
  try {await applyRidge(W, W.grid, F, {lakes: []});} finally {globalThis.fetch = f0; globalThis.location = l0;}
  mallGrade(W.grid, F);
  for (let i = 0; i < H.length; i++) H[i] = Math.round(F[i] * 10);
}

// 删空中自行车道前后对照：别的桥面高度、护栏段数一处不能变；地图上正好少 6 条线。node tools/v2/check_bikeway.mjs
import {terrain} from './terrain_node.mjs';
import fs from 'fs';
import {viaductCore} from '../../v2/viaduct_core.js';
const R = p => JSON.parse(fs.readFileSync(new URL('../../v2/data/' + p, import.meta.url))), W = R('world.json'), G = W.grid, H = new Int16Array(fs.readFileSync(new URL('../../v2/data/' + G.bin, import.meta.url)).buffer.slice(0));
await terrain(W, H);
const ground = (x, z) => {const i = Math.max(0, Math.min(G.nx - 1, Math.round((x - G.x0) / G.cell))), j = Math.max(0, Math.min(G.nz - 1, Math.round((z - G.z0) / G.cell))); return H[j * G.nx + i] / 10;};
import {dropBikeway} from '../../v2/bikeway_gone.js';
import {decks} from '../../v2/trail_data.js';
for (const i of decks) if (W.decks[i].k === 'foot') W.decks[i].trail = true;
const META = R('deck_meta.json'), run = () => viaductCore({W, SMOOTH: R('deck_smooth.json'), META, DESIGN: new Map((R('viaduct_design.json').roads || []).map(q => [q.id, q])), NOISE: R('deck_noise.json'), ground, Q: ''});
const A = run(), nm = W.names.length, n = dropBikeway(W, META), B = run(), by = new Map(B.ways.map(w => [w.di, w]));
let bad = 0, same = 0; const gone = [];
for (const w of A.ways) {const v = by.get(w.di); if (!v) {gone.push(w.di); continue;} let d = v.pts.length === w.pts.length ? 0 : 9; if (!d) w.pts.forEach((p, i) => {d = Math.max(d, Math.abs(p.y - v.pts[i].y), Math.abs(p.x - v.pts[i].x), Math.abs(p.z - v.pts[i].z));}); if (d > .001) {bad++; console.log('变了', w.di, w.m.id, w.m.nm, w.foot ? '人行桥' : '车行', d.toFixed(3));} else same++;}
const roads = R('map.json').roads, cut = roads.filter(r => W.goneRoad(r[1])).length;
console.log(`标记 ${n} 条，少画 ${gone.length} 条（${gone.join(' ')}），别的桥没变 ${same}、变了 ${bad}；地图线少 ${cut}，地名少 ${nm - W.names.length}`);
process.exit(bad || cut !== 6 ? 1 : 0);

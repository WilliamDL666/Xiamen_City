import {seafrontLounge,oceanSuite,oceanDinner,oceanStage} from './finish_ocean.js?v=1012';
import {crafted} from './finish_carve.js?v=1012';
import {fitGallery} from './liner_gallery.js?v=1012';
import {retrofit,windows,fitLiner} from './liner_studio.js?v=1012';
// 鼓浪屿号可游览船内：沿用现有 Oriana 级船体与玩具风，内部是游戏适配布局，不冒充原船平面图。
// 参考：Michael Byard 的 Oriana 实拍（Tiffany Court、中庭、餐厅、Theatre Royal），出处见本次验收文档。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeFolk} from './toyfolk.js?v=1012';
import {makeCruiseDecor} from './cruise_decor.js?v=1012';

// 从旧的实心楼块中切出房间、楼梯井、门窗；保留各属性，加载时一次处理。
function cutBoxes(T, geo, boxes) {
  if(!geo.boundingBox)geo.computeBoundingBox();
  const {min,max}=geo.boundingBox;
  boxes=boxes.filter(([a,b,c,d,e,f])=>min.x<d&&max.x>a&&min.y<e&&max.y>b&&min.z<f&&max.z>c);
  if(!boxes.length)return geo;
  const g = geo.index ? geo.toNonIndexed() : geo, attrs = Object.entries(g.attributes), offsets = []; let size = 0;
  for (const [, a] of attrs) {offsets.push(size); size += a.itemSize;} const out = [], eps = 1e-5;
  const clip = (p, axis, bound, sign) => {const q = []; for (let i = 0, j = p.length - 1; i < p.length; j = i++) {const a = p[j], b = p[i], da = (a[axis] - bound) * sign, db = (b[axis] - bound) * sign, ina = da >= -eps, inb = db >= -eps;
      if (ina !== inb) {const t = da / (da - db); q.push(a.map((v, k) => v + (b[k] - v) * t));} if (inb) q.push(b);} return q;};
  const pi = offsets[attrs.findIndex(([k]) => k === 'position')]; let changed = false;
  for (let i = 0; i < g.attributes.position.count; i += 3) {let polys = [Array.from({length: 3}, (_, j) => attrs.flatMap(([, a]) => Array.from({length: a.itemSize}, (_, k) => a.array[(i + j) * a.itemSize + k])))];
    const tri=polys[0];
    const lo=[0,1,2].map(k=>Math.min(tri[0][pi+k],tri[1][pi+k],tri[2][pi+k]));
    const hi=[0,1,2].map(k=>Math.max(tri[0][pi+k],tri[1][pi+k],tri[2][pi+k]));
    for (const box of boxes) {
      if(lo[0]>=box[3]||hi[0]<=box[0]||lo[1]>=box[4]||hi[1]<=box[1]||lo[2]>=box[5]||hi[2]<=box[2])continue;
      const planes = [[pi, box[0], 1], [pi, box[3], -1], [pi + 1, box[1], 1], [pi + 1, box[4], -1], [pi + 2, box[2], 1], [pi + 2, box[5], -1]], next = [];
      for (const p of polys) {if (planes.some(([a, b, s]) => p.every(v => (v[a] - b) * s <= eps))) {next.push(p); continue;}
        let inside = p; const outside = []; for (const [a, b, s] of planes) {if (inside.length < 3) break; const q = clip(inside, a, b, -s); if (q.length >= 3) outside.push(q); inside = clip(inside, a, b, s);}
        if (inside.length >= 3) {changed = true; next.push(...outside);} else next.push(p);} polys = next;
    }
    for (const p of polys) for (let j = 1; j < p.length - 1; j++) out.push(p[0], p[j], p[j + 1]);
  }
  if (!changed) {if (g !== geo) g.dispose(); return geo;} const result = new T.BufferGeometry();
  attrs.forEach(([name, a], i) => {const data = new Float32Array(out.length * a.itemSize); out.forEach((v, j) => {for (let k = 0; k < a.itemSize; k++) data[j * a.itemSize + k] = v[offsets[i] + k];}); result.setAttribute(name, new T.BufferAttribute(data, a.itemSize, a.normalized));});
  result.computeBoundingSphere(); result.computeBoundingBox(); if (g !== geo) g.dispose(); geo.dispose(); return result;
}

export function makeCruiseInterior(ctx, CS, model, D) {
  if (/[?&]oldcruiselife(?:&|$)/.test(location.search)) return null;
  const {THREE: T} = ctx, root = new T.Group(); root.name = '鼓浪屿号船内与游客'; root.userData.noFarCull = true;
  // THREE 局部坐标为 (船长X,高度Z,-船宽Y)，窗口真实开孔，舷窗外就是城市和海。
  const cuts = [[-43, 14.015, -13.1, 57, 37.9, 13.1], [-42.4, 14.015, -5.8, -24.7, 44.4, 5.8], [-11, 14.02, -16, -7, 16.95, -12.5], [17.8, 20.82, 12.4, 21.2, 22.38, 16]];
  const lobbyWindows=retrofit?windows('lobby',14.08):[];cuts.push(...lobbyWindows);
  const diningWindows = retrofit?windows('dining',26.08):[]; if(!retrofit)for (const x of [0, 12, 44]) for (const s of [-1, 1]) diningWindows.push([x - 1.6, 27.08, s > 0 ? -16 : 12.4, x + 1.6, 28.78, s > 0 ? -12.4 : 16]); cuts.push(...diningWindows);
  model.traverse(o => {if(!o.isMesh)return;
    const trim=retrofit&&o.material.name.includes('ship_cushion');
    o.geometry=cutBoxes(T,o.geometry,trim?[...cuts,[-13,46.9,-9,9,47.6,9]]:cuts);}); model.add(root);
  const mats = {}, mat = (name, color, glow = .25) => mats[name] || (mats[name] = Object.assign(new T.MeshStandardMaterial({color, roughness: .7, envMapIntensity: .22, emissive: color, emissiveIntensity: glow * .35}), {name: 'cruise_' + name, userData: {toy: true}}));
  const M = {wall: mat('wall', '#e9e1d3'), white: mat('white', '#f5f1e8'), wood: mat('wood', '#906546'), gold: mat('gold', '#c4a56b'), navy: mat('navy', '#24485b'), carpet: mat('carpet', '#416879'), red: mat('red', '#8d3542'), black: mat('black', '#282e34'), metal: mat('metal', '#b9c3c8'), leaf: mat('leaf', '#458359'), light: mat('light', '#ffe4b0', 1.3), water: mat('water', '#49afcb', .45), green: mat('foodgreen', '#78a85c'), orange: mat('foodorange', '#dca657')};
  // 木地板用本地绘制的小贴图表现板缝；家具继续使用素色，避免通篇一块平色。
  const fc = document.createElement('canvas'); fc.width = fc.height = 512; const fq = fc.getContext('2d');
  for (let j = 0; j < 8; j++) {fq.fillStyle = ['#b99471', '#b18a67', '#bd9977', '#ad8766'][j % 4]; fq.fillRect(0, j * 64, 512, 64); fq.fillStyle = '#9d795c'; fq.fillRect(0, j * 64, 512, 2); fq.fillRect(j % 2 * 256, j * 64, 2, 64);}
  const ft = new T.CanvasTexture(fc); ft.colorSpace = T.SRGBColorSpace; ft.wrapS = ft.wrapT = T.RepeatWrapping; ft.repeat.set(20, 6); M.floor = mat('floor', '#ffffff', .13); M.floor.map = ft;
  // 与帝景苑一致的材质层次：暖石材拼缝、胡桃木饰面和细织物，避免天空反光洗白室内。
  const tileCanvas = document.createElement('canvas'); tileCanvas.width = tileCanvas.height = 512; const tq = tileCanvas.getContext('2d');
  for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) {tq.fillStyle = (x + y) % 2 ? '#e6d9c4' : '#ede2d0'; tq.fillRect(x * 256, y * 256, 256, 256); tq.strokeStyle = '#c7b69c'; tq.lineWidth = 2; tq.strokeRect(x * 256 + 1, y * 256 + 1, 254, 254);}
  const tileTex = new T.CanvasTexture(tileCanvas); tileTex.colorSpace = T.SRGBColorSpace; tileTex.wrapS = tileTex.wrapT = T.RepeatWrapping; tileTex.repeat.set(34, 11); M.stoneFloor = mat('stonefloor', '#fff0dc', .1); M.stoneFloor.map = tileTex; M.stoneFloor.envMapIntensity = .08; M.stoneFloor.roughness = .45;
  const finishTextures = {}; const finishTexture = kind => {if (finishTextures[kind]) return finishTextures[kind]; const a = document.createElement('canvas'); a.width = a.height = 256; const q = a.getContext('2d');
    q.fillStyle = kind === 'wood' ? '#9b7856' : kind === 'linen' ? '#f0e8d9' : '#8396a0'; q.fillRect(0, 0, 256, 256);
    if (kind === 'wood') {for (let i = 0; i < 256; i += 64) {q.fillStyle = '#5d422f'; q.fillRect(i, 0, 3, 256); q.fillStyle = '#c2a17a'; q.fillRect(i + 3, 0, 1, 256);} q.fillStyle = '#c8a765'; q.fillRect(126, 0, 2, 256);}
    else {q.strokeStyle = kind === 'linen' ? 'rgba(120,105,80,.12)' : 'rgba(15,30,45,.16)'; q.lineWidth = 1; for (let i = 0; i < 256; i += 8) {q.beginPath(); q.moveTo(i, 0); q.lineTo(i, 256); q.moveTo(0, i); q.lineTo(256, i); q.stroke();}}
    const t = new T.CanvasTexture(a); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; finishTextures[kind] = t; return t;};
  const nav = [], obstacles = [], ramps = [], floors = [{k: 'ia_lobby', n: '5层 · 中庭大堂', z: 14.08}, {k: 'ia_cabin', n: '7层 · 客房与我的705', z: 20.08}, {k: 'ia_dining', n: '9层 · 海景自助餐厅', z: 26.08}, {k: 'ia_theatre', n: '11层 · 星海剧场', z: 32.08}, {k: 'ia_lift_top', n: '顶层 · 丽都泳池甲板', z: 44.06}];
  const renew=retrofit && !new URLSearchParams(location.search).has('oldliner');
  const GEO = new Map(), groups = new Map(), signs = [], folk = makeFolk(T), walkers = [];
  let current = null; const group = (name, z) => {const g = new T.Group(); g.name = name; g.userData.deckHeight = z; root.add(g); groups.set(name, g); current = g; return g;};
  const put = (m, g) => {let by = GEO.get(current); if (!by) GEO.set(current, by = new Map()); let a = by.get(m); if (!a) by.set(m, a = []); a.push(g.index ? g.toNonIndexed() : g);};
  const B = (m, x0, x1, y0, y1, z0, z1) => put(m, new T.BoxGeometry(x1 - x0, z1 - z0, y1 - y0).translate((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2));
  const C = (m, x, y, z, r, h, seg = 12) => put(m, new T.CylinderGeometry(r, r, h, seg).translate(x, z + h / 2, -y));
  const S = (m, x, y, z, r, sx = 1, sy = 1, sz = 1) => put(m, new T.SphereGeometry(r, 12, 8).scale(sx, sz, sy).translate(x, z, -y));
  const area = (x0, x1, y0, y1, z) => nav.push({x0, x1, y0, y1, z});
  const block = (x0, x1, y0, y1, z0, z1) => obstacles.push({x0, x1, y0, y1, z0, z1});
  const wall = (x0, x1, y0, y1, z0, z1, m = M.wall) => {B(m, x0, x1, y0, y1, z0, z1); block(x0, x1, y0, y1, z0, z1);};
  const sign = (text, x, y, z, w = 4, h = .65, phi = 0) => signs.push({text, x, y, z, w, h, phi, parent: current});
  const plant = (x, y, z) => {C(M.white, x, y, z, .45, .65); S(M.leaf, x, y, z + 1.05, .65, 1, 1, 1.35); block(x - .4, x + .4, y - .4, y + .4, z, z + 1.6);};
  const chair = (x, y, z, phi = 0, m = M.navy) => {const g = new T.Group(), a = new T.Mesh(new T.BoxGeometry(.75, .18, .8), m), b = new T.Mesh(new T.BoxGeometry(.75, .75, .12), m); a.position.y = .48; b.position.set(0, .8, -.36); g.add(a, b); g.rotation.y = phi; g.position.set(x, z, -y); g.updateMatrixWorld(true); for (const o of g.children) put(o.material, o.geometry.clone().applyMatrix4(o.matrixWorld)); block(x - .4, x + .4, y - .4, y + .4, z, z + 1.1);};
  const room = (name, z, ceiling = 5.65) => {group(name, z); B(name === '中庭大堂' || name === '海景自助餐厅' ? M.stoneFloor : M.floor, -24.7, 56, -12.9, 12.9, z - .16, z); area(-24.7, 55.7, -12.65, 12.65, z); B(M.white, -24.7, 56, -12.9, 12.9, z + ceiling, z + ceiling + .15);
    wall(55.7, 56, -12.9, 12.9, z, z + ceiling); wall(-25, -24.7, -12.9, 3, z, z + ceiling); wall(-25, -24.7, 5.6, 12.9, z, z + ceiling);
    for (const s of [-1, 1]) wall(-24.7, 56, s > 0 ? 12.7 : -12.9, s > 0 ? 12.9 : -12.7, z, z + ceiling);
    for (const x of [-17, 0, 20, 40]) B(M.light, x - 3, x + 3, -1.0, 1.0, z + ceiling - .05, z + ceiling);
    for (const y of [-12.62, 12.62]) {B(M.wood, -24.6, 55.6, y - .04, y + .04, z + .02, z + .22); B(M.gold, -24.6, 55.6, y - .05, y + .05, z + 2.45, z + 2.5);}
    // 电梯门敞开，按钮在门侧；目的地复用现有甲板导览。
    if(!renew){B(M.metal, -23.8, -18.2, 8.4, 8.65, z, z + 2.9); B(M.gold, -24, -23.75, 6.4, 8.65, z, z + 3); B(M.gold, -18.25, -18, 6.4, 8.65, z, z + 3); B(M.gold, -24, -18, 6.4, 6.65, z + 2.85, z + 3); C(M.light, -17.6, 6.55, z + 1.1, .09, .28); sign('电梯 · F 选楼层', -21, 6.35, z + 3.35, 5, .65, -Math.PI / 2);}
    D.ia['ia_lift_' + Math.round(z)] = [-20.8, 5.7, z, Math.PI / 2];
  };

  // 5层：两层高的中庭、前台、休息区和通向散步甲板的舷门。
  room('中庭大堂', 14.08); const lz = 14.08;
  // 舷门穿过原船侧壁；门楣以下不留隐形挡墙。
  obstacles.pop(); GEO.get(current).get(M.wall).pop(); wall(-24.7, -11, 12.7, 12.9, lz, lz + 5.65); wall(-7, 56, 12.7, 12.9, lz, lz + 5.65); B(M.wall, -11, -7, 12.7, 12.9, lz + 2.9, lz + 5.65);
  area(-11, -7, 12.65, 15.25, lz); B(M.wood, -11, -7, 12.7, 15.25, lz - .15, lz); sign('散步甲板 / 舷梯下船 →', -9, 12.5, lz + 2.5, 3.8, .55, -Math.PI / 2);
  if(retrofit){
    const walls=GEO.get(current).get(M.wall);
    for(let i=0;i<walls.length;i++)walls[i]=cutBoxes(T,walls[i],lobbyWindows);
  }
  C(M.gold, 10, 0, lz + .01, 5.6, .025, 32); C(M.white, 10, 0, lz + .04, 5.1, .02, 32); C(M.navy, 10, 0, lz + .065, 2.8, .02, 32);
  // 中庭上层回廊与栏杆，地面仍可从下方看清挑空。
  for (const y of [-9, 9]) {B(M.wood, -4, 28, y - 1.6, y + 1.6, lz + 3, lz + 3.15); B(M.gold, -4, 28, y > 0 ? 7.3 : -7.45, y > 0 ? 7.45 : -7.3, lz + 3.15, lz + 4.1);}
  for (const x of [-3, 27]) for (const y of [-9, 9]) C(M.white, x, y, lz, .38, 5.6);
  C(M.gold, 10, 0, lz + 5.3, 4.1, .15, 32); for (let i = 0; i < 12; i++) {const a = i * Math.PI / 6; S(i % 2 ? M.light : M.water, 10 + Math.cos(a) * 2.9, Math.sin(a) * 2.9, lz + 5.25, .5, 1, 1, .25);}
  B(M.wood, 35, 39, 4, 10, lz, lz + 1.05); B(M.white, 34.8, 39.2, 3.8, 10.2, lz + 1.05, lz + 1.15); block(34.8, 39.2, 3.8, 10.2, lz, lz + 1.2); sign('鼓浪屿号 · 服务前台', 40, 7, lz + 2.5, 7, .85, Math.PI);
  for (const y of [-8, 8]) for (const x of [2, 18]) {chair(x, y, lz, y > 0 ? 0 : Math.PI); C(M.gold, x + 2, y, lz, .8, .55);} plant(46, 10, lz); plant(46, -10, lz);
  const lobbyGuests = [{x: 38.3, y: lz, z: -7, ry: -Math.PI / 2, v: 3}, {x: 3, y: lz, z: 5, ry: .8, v: 9}, {x: 24, y: lz, z: -1, ry: 2.7, v: 12}];
  for (const x of [-15, 44]) for (const y of [-8, 8]) {B(M.carpet, x - 3.2, x + 5, y - 2.8, y + 2.8, lz, lz + .012); for (const dx of [0, 3]) {chair(x + dx, y, lz, y > 0 ? 0 : Math.PI); lobbyGuests.push({x: x + dx, y: lz, z: -y, ry: y > 0 ? 0 : Math.PI, v: lobbyGuests.length % 8});} C(M.gold, x + 1.5, y > 0 ? y - 1.5 : y + 1.5, lz, .65, .6); plant(x + 4, y, lz);}
  for (const y of [5.2, 8.6]) {B(M.black, 35.2, 35.4, y - .35, y + .35, lz + 1.15, lz + 1.65); B(M.navy, 35.12, 35.18, y - .3, y + .3, lz + 1.2, lz + 1.6); B(M.white, 34.9, 35.8, y - .4, y + .4, lz + 1.16, lz + 1.18);}
  folk.crowd(current, lobbyGuests.slice(0, 3)); folk.crowd(current, lobbyGuests.slice(3), 'sit');
  D.ia.ia_lobby = [-15, 0, lz, 0]; D.ia.ia_reception = [33.5, 7, lz, 0];

  // 5 层中庭娱乐角。朝船尾的两台机柜、铜边台球桌和同一处选项入口。
  D.ia.ia_club=[29.6,-4.6,lz,0];
  B(M.navy,28.5,33.6,-6.4,-.9,lz+.01,lz+.035);
  for(const y of [-5.35,-3.85]){
    B(M.navy,31.35,32.45,y-.55,y+.55,lz,lz+2.2);
    B(M.gold,31.27,31.42,y-.52,y+.52,lz+1.04,lz+1.96);
    B(M.black,31.21,31.29,y-.46,y+.46,lz+1.08,lz+1.88);
    B(M.water,31.18,31.23,y-.41,y+.41,lz+1.14,lz+1.82);
    for(let j=0;j<4;j++)for(let k=0;k<3;k++)
      B([M.orange,M.red,M.white][k],31.15,31.19,y-.37+j*.19,y-.2+j*.19,lz+1.58+k*.066,lz+1.63+k*.066);
    B(M.white,31.12,31.17,y-.12,y+.12,lz+1.19,lz+1.22);
    S(M.light,31.1,y,lz+1.39,.058);
    B(M.wood,30.88,31.45,y-.56,y+.56,lz+.94,lz+1.05);
    C(M.black,31.08,y-.2,lz+1.05,.037,.16);S(M.red,31.08,y-.2,lz+1.23,.083);
    for(let i=0;i<3;i++)C([M.orange,M.green,M.red][i],31.06,y+.04+i*.16,lz+1.04,.065,.055);
    B(M.light,31.23,31.36,y-.46,y+.46,lz+2.02,lz+2.14);
    block(30.88,32.45,y-.56,y+.56,lz,lz+2.2);
  }
  sign('海风娱乐厅 · F 选游戏',31.16,-4.6,lz+2.56,3.68,.53,Math.PI);
  for(const x of [29.5,31.95])for(const y of [-2.4,-1.28])C(M.wood,x,y,lz,.10,.91);
  B(M.wood,29.32,32.13,-2.62,-1.06,lz+.77,lz+.97);
  B(M.gold,29.32,32.13,-2.62,-1.06,lz+.96,lz+1);
  B(M.leaf,29.38,32.07,-2.56,-1.12,lz+1,lz+1.025);
  for(const x of [29.44,30.72,32.01])for(const y of [-2.49,-1.19])C(M.black,x,y,lz+1.024,.08,.008);
  for(let j=0;j<6;j++)S([M.red,M.orange,M.water][j%3],31.27+(j%3)*.105,-1.8+Math.floor(j/3)*.108,lz+1.08,.052);
  S(M.white,29.92,-1.75,lz+1.08,.052);
  block(29.32,32.13,-2.62,-1.06,lz,lz+1.07);

  // 7层：地毯走廊、闭合的其他舱门，以及自己的海景705客房。
  room('客房走廊与705海景房', 20.08, 2.85); const cz = 20.08;
  B(M.carpet, -24.6, 55.6, -1.9, 1.9, cz, cz + .012);
  for (const s of [-1, 1]) {if (s > 0) wall(-13, 55.6, 1.9, 2.1, cz, cz + 2.85); else {wall(-13, 9.5, -2.1, -1.9, cz, cz + 2.85); wall(12.5, 55.6, -2.1, -1.9, cz, cz + 2.85); B(M.wall, 9.5, 12.5, -2.1, -1.9, cz + 2.5, cz + 2.85);}
    for (let i = 0; i < 5; i++) {const x = -6 + i * 12; if (s < 0 && i === 1) continue; B(M.wood, x - .8, x + .8, s > 0 ? 1.82 : renew ? -1.94 : -2.14, s > 0 ? 2.14 : -1.82, cz, cz + 2.45); sign(String(s > 0 ? [701, 703, 707, 709, 711][i] : 702 + i * 2), x, s * 1.79, cz + 2.2, 1.1, .35, s > 0 ? -Math.PI / 2 : Math.PI / 2);}}
  wall(7.8, 8, -12.7, -2.1, cz, cz + 2.85); wall(28, 28.2, -12.7, -2.1, cz, cz + 2.85); block(-13, 7.8, -12.7, -2.2, cz, cz + 2.8); block(28.2, 55.6, -12.7, -2.2, cz, cz + 2.8); block(-13, 55.6, 2.2, 12.7, cz, cz + 2.8);
  // 替换房间海侧墙，方形舷窗留洞并与旧船外壳的洞对齐。
  const cabinWalls = GEO.get(current).get(M.wall); const seaWallIndex = cabinWalls.findIndex(g => {g.computeBoundingBox(); const b = g.boundingBox; return b.min.z > 12.6 && b.max.x > 55;}); if (seaWallIndex >= 0) cabinWalls.splice(seaWallIndex, 1);
  const oi = obstacles.findIndex(o => o.x0 === -24.7 && o.y0 === -12.9 && Math.abs(o.z0 - cz) < .1); if (oi >= 0) obstacles.splice(oi, 1);
  wall(-24.7, 17.8, -12.9, -12.7, cz, cz + 2.85); wall(21.2, 56, -12.9, -12.7, cz, cz + 2.85); wall(17.8, 21.2, -12.9, -12.7, cz, cz + .74); B(M.wall, 17.8, 21.2, -12.9, -12.7, cz + 2.3, cz + 2.85); block(17.8, 21.2, -12.9, -12.7, cz, cz + 3);
  for (const x of [17.8, 21.2]) B(M.gold, x - .1, x + .1, -13, -12.5, cz + .72, cz + 2.4); for (const z of [cz + .74, cz + 2.3]) B(M.gold, 17.8, 21.2, -13, -12.5, z, z + .1);
  // 半透明舷窗只是一层，真正的船外海景由世界场景提供。
  const glass = new T.MeshStandardMaterial({color: '#c4e4eb', transparent: true, opacity: .10, roughness: .15, depthWrite: false, side: T.DoubleSide}); glass.userData.toy = true; B(glass, 17.9, 21.1, -12.82, -12.80, cz + .84, cz + 2.29);
  for (const x of [17.3, 21.4]) B(M.navy, x, x + .4, -12.5, -12.1, cz + .6, cz + 2.8);
  if(!retrofit){B(M.wood, 17, 19.3, -9.7, -7.2, cz, cz + .42); B(M.white, 16.95, 19.35, -9.75, -7.15, cz + .42, cz + .72); B(M.navy, 17, 19.3, -8.2, -7.15, cz + .73, cz + .79); B(M.wood, 16.9, 19.4, -9.9, -9.7, cz, cz + 1.25); for (const x of [17.55, 18.75]) B(M.white, x - .45, x + .45, -9.5, -8.9, cz + .73, cz + .96); }block(16.9, 19.4, -9.9, -7.1, cz, cz + 1.2);
  if(!retrofit)for (const x of [15.8, 20.5]) {B(M.wood, x - .5, x + .5, -9.6, -8.8, cz, cz + .65); C(M.light, x, -9.2, cz + .65, .22, .5);} B(M.wood, 25.4, 27.4, -10.6, -6, cz, cz + .8); block(25.4, 27.4, -10.6, -6, cz, cz + .8); chair(24.7, -7.5, cz, Math.PI / 2); if(!renew)sign('705 · 我的海景房', 11, -2.15, cz + 2.6, 3, .4, Math.PI / 2); sign('海上好眠', 8.15, -8, cz + 1.9, 3, .6, 0);
  D.ia.ia_cabin = [11, -4.5, cz, -Math.PI / 2]; D.ia.ia_cabin_bed = [18, -5.2, cz, -Math.PI / 2];

  // 9层：可取餐的自助台、托盘、不同菜色、餐桌与就餐旅客。
  room('海景自助餐厅', 26.08); const dz = 26.08;
  const dw = GEO.get(current).get(M.wall); for (let i = 0; i < dw.length; i++) dw[i] = cutBoxes(T, dw[i], diningWindows);
  if(!retrofit)for (const x of [0, 12, 44]) for (const s of [-1, 1]) {const y = s * 12.78; for (const xx of [x - 1.6, x + 1.6]) B(M.gold, xx - .07, xx + .07, y - .1, y + .1, dz + .95, dz + 2.8); for (const zz of [dz + .98, dz + 2.72]) B(M.gold, x - 1.6, x + 1.6, y - .1, y + .1, zz, zz + .08); B(glass, x - 1.5, x + 1.5, y - .015, y + .015, dz + 1.08, dz + 2.7);}
  B(M.wood, 28, 32, -9.7, 9.7, dz, dz + .95); B(M.metal, 27.8, 32.2, -10, 10, dz + .95, dz + 1.04); block(27.8, 32.2, -10, 10, dz, dz + 1.1);
  for (let i = 0; i < 8; i++) {const y = -8.6 + i * 2.45; B(M.metal, 28.2, 31.6, y - .85, y + .85, dz + 1.05, dz + 1.12); if (retrofit && crafted)continue; B(i % 2 ? M.orange : M.green, 28.4, 31.4, y - .7, y + .7, dz + 1.13, dz + 1.23); C(M.metal, 30, y, dz + 1.3, .2, .1);}
  B(M.white, 24.5, 27, -11.6, -10.1, dz, dz + .9); for (let i = 0; i < 6; i++) C(M.white, 25.8, -10.8, dz + .92 + i * .035, .32, .025); sign('海景自助餐 · F 取餐', retrofit?26.95:33, 0, dz + (retrofit?3.58:2.8), retrofit?5.1:8, retrofit?.49:.9, Math.PI);
  const diners = []; for (const x of [-7, 5, 17, 43]) for (const y of [-7.5, 7.5]) {C(M.gold, x, y, dz, .22, .75); C(M.white, x, y, dz + .75, 1.55, .08, 20); block(x - 1.3, x + 1.3, y - 1.3, y + 1.3, dz, dz + .9);
    C(M.metal, x, y, dz + 3.5, .035, 2); const shade = new T.ConeGeometry(.85, .38, 12, 1, true); shade.translate(x, dz + 3.4, -y); put(M.gold, shade); C(M.light, x, y, dz + 3.18, .45, .08);
    for (const s of [-1, 1]) {chair(x, y + s * 2.1, dz, s > 0 ? 0 : Math.PI); C(M.white, x + .4, y, dz + .84, .3, .025); if (x !== 17 && s*y>0) diners.push({x, y: dz, z: -(y + s * 2.1), ry: s > 0 ? 0 : Math.PI, v: diners.length % 8});}}
  folk.crowd(current, diners, 'sit'); plant(50, -10, dz); plant(50, 10, dz); D.ia.ia_dining = [24, 0, dz, 0];

  // 11层：两侧座椅和中央过道，舞台、红帷幕、演员与发光装饰。
  room('星海剧场', 32.08); const tz = 32.08; B(M.carpet, -8, 39, -11.8, 11.8, tz, tz + .015); B(M.wood, 40, 55, -10.5, 10.5, tz, tz + .75); block(40, 55, -10.5, 10.5, tz, tz + .8); B(M.red, 53.5, 54, -11.4, 11.4, tz + .8, tz + 5.5);
  for (let i = 0; i < 14; i++) C(M.red, 53.2, -10.8 + i * 1.65, tz + .8, .6, 4.7); sign('星海剧场 · 海上之夜', 52.9, 0, tz + 4.3, 15, 1.2, Math.PI);
  for (const y of [-12.55, 12.55]) for (let x = -5; x < 51; x += 6) {B(M.navy, x, x + 1.2, y - .08, y + .08, tz + .3, tz + 5.4); B(M.gold, x + 2.8, x + 3.1, y - .1, y + .1, tz + 2.2, tz + 3.6);}
  const audience = []; for (let r = 0; r < 8; r++) for (const y of [-8.2, -6.9, -5.6, -4.3, -3, 3, 4.3, 5.6, 6.9, 8.2]) {const x = r * 3.3 + 4; chair(x, y, tz, Math.PI / 2, M.red); if ((r + Math.round(y)) % 3 === 0) audience.push({x, y: tz, z: -y, ry: Math.PI / 2, v: audience.length % 8});}
  folk.crowd(current, audience, 'sit'); const performers = folk.crowd(current, [-5, 0, 5].map((y, i) => ({x: 47.5, y: tz + .75, z: -y, ry: -Math.PI / 2, v: i + 2})));
  for (const y of [-8, -4, 0, 4, 8]) {C(M.light, 43, y, tz + 5, .22, .15); B(M.gold, 40.1, 40.2, y - .8, y + .8, tz + .77, tz + .82);} D.ia.ia_theatre = [-5, 0, tz, 0]; D.ia.ia_show = [27, -1.3, tz, 0];

  // 中央通行核心：10段折返梯，3米一层，两端平台及侧向连廊都是真正可走的面。
  group('贯通楼梯', 29); const base = 14.08, step = (44.06 - base) / 10;
  const active = z => floors.some(f => Math.abs(f.z - z) < .12);
  for (let k = 0; k <= 10; k++) {const z = base + step * k; for (const a of [[-42.2, -40, -3.2, 5.6], [-29, -24.7, -3.2, 5.6], [-40, -29, 3.1, 5.6]]) {B(M.wood, ...a, z - .16, z); area(...a, z);}
    if (k < 10) {const east = k % 2 === 0, ax = east ? -40 : -29, bx = east ? -29 : -40, y = east ? -2 : 1.1, a = [ax, y, z], b = [bx, y, z + step]; ramps.push({a, b, w: 1.65});
    if(!renew){for (let i = 0; i < 18; i++) {const x0 = ax + (bx - ax) * i / 18, x1 = ax + (bx - ax) * (i + 1) / 18, h = z + step * i / 18; B(M.wood, Math.min(x0, x1), Math.max(x0, x1), y - .83, y + .83, h - .18, h + .012);}}
    if(!renew){for (const s of [-1, 1]) {const g = new T.BoxGeometry(Math.hypot(bx - ax, step), .08, .07); g.rotateZ(Math.atan2(step, bx - ax)); g.translate((ax + bx) / 2, z + step / 2 + 1, -(y + s * .92)); put(M.gold, g);}}
    }
    wall(-42.5, -42.25, -5.8, 5.8, z, z + step); wall(-42.25, -24.7, -5.8, -5.6, z, z + step); wall(-42.25, -24.7, 5.6, 5.8, z, z + step);
    if (!active(z)) wall(-24.95, -24.7, -5.6, 5.6, z, z + step); else {wall(-24.95, -24.7, -5.6, 3.1, z, z + 2.8); sign(z > 43 ? '丽都甲板 · 泳池与酒吧 →' : floors.find(f => Math.abs(f.z - z) < .12).n + ' →', -25.1, 4.3, z + 2.2, 2.7, .5, Math.PI);
      if(renew && z<43)sign('中央扶梯  ·  按 F 乘梯',-24.492,4.313,z+2.283,2.34,.379,0);}
  }
  // 顶层井口栏杆，朝甲板的东侧留通行口。
  D.decks.find(d => d.name === '丽都甲板').holes.push([[-42.4, -5.8], [-24.7, -5.8], [-24.7, 5.8], [-42.4, 5.8]]);
  for (const y of [-5.9, 5.9]) B(M.white, -42.5, -24.8, y - .07, y + .07, 44.06, 45.15); B(M.white, -42.5, -42.35, -5.9, 5.9, 44.06, 45.15);

  // 顶层沿用已有泳池、16张躺椅、池畔吧台，再补伞具、晒太阳和散步的游客。
  group('甲板伞具与游客', 44.06); const uz = 44.06;
    if(!renew){wall(-24.1, -23.9, -6.1, -4.6, uz, uz + 2.9); wall(-20.1, -19.9, -6.1, -4.6, uz, uz + 2.9); wall(-24.1, -19.9, -6.2, -6, uz, uz + 2.9); B(M.white, -24.2, -19.8, -6.3, -4.5, uz + 2.9, uz + 3.1); sign('电梯 · F 选择楼层', -22, -4.5, uz + 2.65, 3.8, .5, Math.PI / 2);}
  for (const x of [-18, -7, 5]) for (const y of [-10.5, 10.5]) {C(M.metal, x, y, uz, .055, 2.6); const g = new T.ConeGeometry(1.8, .55, 12); g.translate(x, uz + 2.7, -y); put(x === -7 ? M.white : M.navy, g); block(x - .12, x + .12, y - .12, y + .12, uz, uz + 2.9);}
  const sun = []; for (const i of [0, 2, 4, 6, 9, 11, 13, 15]) {const s = i < 8 ? -1 : 1, x = -15 + (i % 8) * 3.4; sun.push({x, y: uz + .1, z: -s * 9.2, ry: s > 0 ? 0 : Math.PI, v: i % 8});} const sunCrowd = folk.crowd(current, sun, 'sit');
  const walkerLane=renew?-19.04:-21;
  const walking = [{a: [walkerLane, -7.3], b: [walkerLane, 7.3]}, {a: [19, -10.5], b: [47, -10.5]}, {a: [-60, 8], b: [-45, 8]}, {a: [19, 10.5], b: [47, 10.5]}];
  const walkersCrowd = folk.crowd(current, walking.map((w, i) => ({x: w.a[0], y: uz, z: -w.a[1], ry: 0, v: i + 8}))); walking.forEach((w, i) => walkers.push({...w, i}));
  // 晒太阳游客身体后仰，使用已有坐姿，不侵入泳池边主通道。
  for (const im of sunCrowd.ims) im.userData.sunbathing = true;
  sign('楼梯 ↓ 大堂 · 客房 · 餐厅 · 剧场', -24.4, 4.4, uz + 2.4, 6, .8, 0); D.ia.ia_stairs = [-23.4, 4.2, uz, Math.PI];

  // 合并静态结构；文字共用一张1024图集，每个区域最多一个文字网格。
  for (const [parent, by] of GEO) for (const [m, arr] of by) {const me = new T.Mesh(mergeGeometries(arr), m); me.name = parent.name + ':' + m.name; me.receiveShadow = true; me.castShadow = false; parent.add(me);}
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = T.MathUtils.ceilPowerOfTwo(Math.ceil(signs.length / 2) * 48); const q = cv.getContext('2d'), labelG = new Map();
  signs.forEach((s, i) => {const x = i % 2 * 512, y = Math.floor(i / 2) * 48, stretch = 510 * s.h / (46 * s.w); q.fillStyle = '#17334b'; q.fillRect(x, y, 510, 46); q.fillStyle = '#ffedbe'; q.textAlign = 'center'; q.textBaseline = 'middle'; let fs = 28; q.font = `bold ${fs}px "Microsoft YaHei",sans-serif`; while (q.measureText(s.text).width * stretch > 492) {q.font = `bold ${--fs}px "Microsoft YaHei",sans-serif`;} q.save(); q.translate(x + 255, y + 24); q.scale(stretch, 1); q.fillText(s.text, 0, 0); q.restore();
    const g = new T.PlaneGeometry(s.w, s.h), uv = g.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, (x + uv.getX(j) * 510) / 1024, 1 - (y + (1 - uv.getY(j)) * 46) / cv.height); g.rotateY(s.phi + Math.PI / 2).translate(s.x, s.z, -s.y); let a = labelG.get(s.parent); if (!a) labelG.set(s.parent, a = []); a.push(g.toNonIndexed());});
  const texture = new T.CanvasTexture(cv); texture.colorSpace = T.SRGBColorSpace; const sm = new T.MeshStandardMaterial({map: texture, emissiveMap: texture, emissive: '#ffffff', emissiveIntensity: .65, roughness: .6, side: T.DoubleSide}); sm.userData.toy = true;
  if(renew)sm.side=T.FrontSide;
  for (const [p, arr] of labelG) p.add(new T.Mesh(mergeGeometries(arr), sm));
  let time = 0; ctx.onFrame.push(dt => {time += dt; const P = ctx.__P, loc = P && CS.W2S(P.x, P.z), cam = ctx.camera.position, cl = CS.W2S(cam.x, cam.z), near = Math.hypot(cl[0], cl[1]) < 340, aboard = loc && Math.abs(loc[0]) < 140 && Math.abs(loc[1]) < 20 && P.y > 11; root.visible = !!near;
    if (!near) return; for (const [name, g] of groups) g.visible = !aboard || name === '贯通楼梯' || (name === '甲板伞具与游客' ? P.y > 41 : Math.abs(P.y - g.userData.deckHeight) < 5.8);
    for (const w of walkers) {const phase = (time * .055 + w.i * .23) % 2, t = phase < 1 ? phase : 2 - phase, x = w.a[0] + (w.b[0] - w.a[0]) * t, y = w.a[1] + (w.b[1] - w.a[1]) * t, phi = Math.atan2(-(w.b[1] - w.a[1]), w.b[0] - w.a[0]) + (phase > 1 ? Math.PI : 0); walkersCrowd.set(w.i, x, uz, -y, Math.PI / 2 - phi);}
    gallery?.visible(aboard,P?.y);
    if(retrofit&&P?.y>41&&groups.get('甲板伞具与游客').visible)poolSurface.material.uniforms.clock.value=time;
    for (let i = 0; i < 3; i++) performers.set(i, 47.5 + Math.sin(time * .8 + i) * .45, tz + .75 + Math.abs(Math.sin(time * 1.6 + i)) * .08, -(i - 1) * 5, -Math.PI / 2 + Math.sin(time) * .2);
  });
  const heights = (X, Y) => {const hs = nav.filter(a => X >= a.x0 && X <= a.x1 && Y >= a.y0 && Y <= a.y1).map(a => a.z); for (const s of ramps) {const t = (X - s.a[0]) / (s.b[0] - s.a[0]); if (t >= 0 && t <= 1 && Math.abs(Y - s.a[1]) < s.w / 2) hs.push(s.a[2] + (s.b[2] - s.a[2]) * t);} return hs;};
  const blocked = (X, Y, z) => obstacles.some(a => z < a.z1 - .15 && z + 1.65 > a.z0 + .1 && X > a.x0 - .22 && X < a.x1 + .22 && Y > a.y0 - .22 && Y < a.y1 + .22);
  // Blender MCP 精修模型与各区域同层显隐，继续跟随原船变换；保留原有互动及通道。
  if(retrofit)fitLiner(groups,block);
  const gallery=renew?fitGallery(groups,floors,ramps,block):null;
  const poolSurface=retrofit&&groups.get('甲板伞具与游客').getObjectByName('池面');
  if(retrofit&&crafted){
    seafrontLounge(groups.get('中庭大堂'));oceanSuite(groups.get('客房走廊与705海景房'));
    oceanDinner(groups.get('海景自助餐厅'));oceanStage(groups.get('星海剧场'));
  }
  const decor = makeCruiseDecor(ctx, groups, obstacles);
  const detailReady = Promise.all([ctx.GL.loadAsync('../assets/bld/cruise_interior_detail.glb?v=1012'), fetch('../assets/bld/cruise_interior_detail.json?v=1012').then(r => {if (!r.ok) throw Error('邮轮精修碰撞数据加载失败'); return r.json();}), decor.ready]).then(([gl, data]) => {
    const links = {'cruise_lobby_detail': '中庭大堂', 'cruise_cabin_detail': '客房走廊与705海景房', 'cruise_dining_detail': '海景自助餐厅', 'cruise_theatre_detail': '星海剧场'};
    for (const [key, name] of Object.entries(links)) {const g = gl.scene.getObjectByName(key); if (!g) throw Error('邮轮精修缺少区域：' + key); g.traverse(o => {if (!o.isMesh) return; if(retrofit&&key==='cruise_cabin_detail'){
          o.geometry=cutBoxes(T,o.geometry,[[16.72,20.17,6.91,19.55,21.62,10.15],[15.18,20.18,8.56,16.42,22.23,9.72],[19.84,20.18,8.56,21.16,22.23,9.72]]);
        }
        o.castShadow = !o.material.userData.lit; o.receiveShadow = true; o.material.envMapIntensity = .22; o.material.userData.toy = true;
        const kind = /walnut/.test(o.material.name) ? 'wood' : /linen/.test(o.material.name) ? 'linen' : /fabric|velvet/.test(o.material.name) ? 'fabric' : null;
        if (kind) {const p = o.geometry.attributes.position, n = o.geometry.attributes.normal, uv = new Float32Array(p.count * 2), scale = kind === 'wood' ? .5 : 4; for (let i = 0; i < p.count; i++) {const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i)); uv[i * 2] = (nx > ny && nx > nz ? p.getZ(i) : p.getX(i)) * scale; uv[i * 2 + 1] = (ny > nx && ny > nz ? p.getZ(i) : p.getY(i)) * scale;} o.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2)); o.material.map = finishTexture(kind);}
        if (o.material.userData.lit) {o.material.emissive.copy(o.material.color); o.material.emissiveIntensity = .8;} else {if(retrofit&&kind){
          o.material.color.set(kind==='wood'?'#fcddc6':kind==='linen'?'#fffaf4':'#82a6be');
          o.material.emissive.copy(o.material.color);o.material.emissiveIntensity=.51;o.material.emissiveMap=o.material.map;
        }else{o.material.emissive.set('#30261a'); o.material.emissiveIntensity = .12;}}}); groups.get(name).add(g);}
    if(retrofit)for(const x of [15.8,20.5])block(x-.55,x+.55,-9.7,-8.64,cz,cz+.8);
    obstacles.push(...data.obstacles); return {groups: Object.keys(links), obstacles: data.obstacles.length};
  });
  return {root, gallery, floors, nav, ramps, obstacles, heights, blocked, groups, detailReady, decor, walkers: walkersCrowd, window: {X: 20, Y: -12.8, z: cz + 1.6}};
}

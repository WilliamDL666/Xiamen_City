import {iconURL,marketCover} from './ui_icons.js?v=1012';
import {siteArt} from './wave_art.js?v=1012';
import {linkMap} from './road_links.js?v=1012';
import {here,localPlan,stops} from './venue_map.js?v=1012';
import {destinationUI,siteHint,directoryStyle,drawCourtPlans} from './city_destinations.js?v=1012';
import {matches,shortcuts,drawOutings,outingStyle} from './outings.js?v=1012';
import {mapArt,mapSymbol} from './task_map.js?v=1012';
import {drawBusMap} from './bus_map.js?v=1012';
import {mapTasks,drawTaskMarks} from './task_map.js?v=1012';
// 地图：右上角小地图 + 按 M（或点小地图）打开的大地图，样子照着高德的二维地图
// 小地图：步行/开车时车头朝上跟着转，俯瞰时上北下南，只标大地名和路名
// 大地图：拖动平移、滚轮/双击/双指缩放；地名按缩放分级出现（区 → 街道、山、湖 → 社区、景点、学校 → 商店、餐馆、公交站），
//         路名顺着路写；点一下弹出地点卡片，可以"去这里"；左上角能搜地名和路名
import {ENTRANCES} from './entrances.js?v=1012';
// 入口图标（UI设计 U6）：门 = 橙色、轮渡 = 蓝色、缆车 = 青色；A 塔电梯在商场里面，并到商场正门那个图标上
const ENT_IC = {door: ['#ff7a45', '门'], ferry: ['#2f8fe0', '船'], cable: ['#16a6a0', '缆']};
const ENT_SHOW = ENTRANCES.filter(e => e.kind !== 'lift').map(e => {
  const sub = ENTRANCES.filter(l => l.kind === 'lift' && l.via === e.id).map(l => l.name.replace('电梯', '') + ' · 由商场进');
  return {e, x: e.door[0], z: e.door[1], ic: ENT_IC[e.kind === 'board' ? e.scene : 'door'] || ENT_IC.door, sub: sub.join('、')};
});
export async function makeMinimap(ctx) {
  const {W} = ctx; let pxM = .5, pxR = 100; const OLDMINI = /[?&]oldmini\b/.test(location.search);
  const D = await (await fetch('data/map.json', {cache: 'no-cache'})).json();
  if (W.goneRoad) D.roads = D.roads.filter(r => !W.goneRoad(r[1]));   // 删掉的空中自行车道（bikeway_gone.js）
  linkMap(D);

  // ---------------- 样式 ----------------
  const st = document.createElement('style');
  st.textContent = `
#mini{position:fixed;right:14px;top:14px;width:230px;height:230px;border-radius:14px;overflow:hidden;z-index:6;box-shadow:0 4px 18px rgba(0,0,0,.35);border:2px solid rgba(255,255,255,.85);background:#f2efe9;cursor:pointer}
#mini canvas{width:100%;height:100%;display:block}
#mini .mn{position:absolute;left:8px;top:6px;width:22px;height:22px;border-radius:50%;background:rgba(255,255,255,.9);color:#d33;font:bold 12px/22px sans-serif;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.3)}
#mini .ms{position:absolute;right:8px;bottom:6px;font:11px sans-serif;color:#555;background:rgba(255,255,255,.75);padding:1px 5px;border-radius:4px}
#bigmap{position:fixed;inset:0;z-index:20;background:rgba(20,26,34,.45);display:none;font-family:"PingFang SC","Microsoft YaHei",sans-serif}
#bigmap.on{display:block}
#bigmap .frame{position:absolute;left:3vw;top:4vh;right:3vw;bottom:4vh;border-radius:12px;overflow:hidden;background:#f2efe9;box-shadow:0 10px 40px rgba(0,0,0,.45)}
#bigmap canvas{width:100%;height:100%;display:block;cursor:grab;touch-action:none}
#bigmap canvas.drag{cursor:grabbing}
#bigmap .search{position:absolute;left:14px;top:14px;width:300px}
#bigmap .search input{width:100%;box-sizing:border-box;height:40px;border:none;border-radius:8px;padding:0 14px 0 36px;font-size:14px;box-shadow:0 2px 8px rgba(0,0,0,.22);outline:none;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='2.5'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='M20 20l-4-4'/%3E%3C/svg%3E") 12px center no-repeat}
#bigmap .res{margin-top:4px;background:#fff;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,.22);overflow:hidden;display:none}
#bigmap .res div{padding:8px 14px;font-size:13px;cursor:pointer;display:flex;justify-content:space-between;gap:10px;color:#333}
#bigmap .search input{color:#222}
#bigmap .res div.illustrated{align-items:center;gap:7px}
#bigmap .res .illustrated img{width:40px;height:34px;flex:none;border-radius:7px;object-fit:cover}
#bigmap .res .illustrated i{margin-left:auto;max-width:42%;text-overflow:ellipsis;overflow:hidden}
#bigmap .res .illustrated img.categoryGlyph{object-fit:contain;padding:1px 3px;box-sizing:border-box}
#bigmap .res div:hover{background:#f0f5ff}
#bigmap .res i{font-style:normal;color:#999;font-size:12px;white-space:nowrap}
#bigmap .btns{position:absolute;right:14px;bottom:44px;display:flex;flex-direction:column;gap:8px}
#bigmap .btns button,#bigmap .close{width:36px;height:36px;border:none;border-radius:8px;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.22);font-size:18px;color:#444;cursor:pointer;line-height:36px;padding:0}
#bigmap .btns button:hover,#bigmap .close:hover{background:#f3f6fb}
#bigmap .close{position:absolute;right:14px;top:14px;font-size:16px}
#bigmap .scale{position:absolute;left:14px;bottom:12px;font-size:11px;color:#444;display:flex;flex-direction:column;gap:2px}
#bigmap .scale b{display:block;height:5px;border:2px solid #555;border-top:none}
#bigmap .tip{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);font-size:12px;color:#555;background:rgba(255,255,255,.85);padding:3px 10px;border-radius:10px}
#bigmap .card{position:absolute;min-width:180px;max-width:280px;background:#fff;border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,.3);padding:10px 12px;transform:translate(-50%,calc(-100% - 34px));display:none}
#bigmap .card:after{content:'';position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:none;border-top-color:#fff}
#bigmap .card h4{margin:0 22px 3px 0;font-size:15px;color:#222}
#bigmap .card p{margin:0 0 8px;font-size:12px;line-height:1.6;color:#655b50;white-space:pre-line;overflow-wrap:anywhere}
#bigmap .card .go{border:none;background:#2f80ff;color:#fff;border-radius:6px;padding:6px 14px;font-size:13px;cursor:pointer}
#bigmap .card .go:hover{background:#1f6fee}
#bigmap .card .x{position:absolute;right:8px;top:6px;border:none;background:none;color:#aaa;font-size:16px;cursor:pointer}
@media (max-width:700px){#mini{width:150px;height:150px}#bigmap .frame{left:0;top:0;right:0;bottom:0;border-radius:0}#bigmap .search{width:calc(100% - 80px)}}`;
  st.textContent+=outingStyle+directoryStyle;
  document.head.appendChild(st);

  // 小地图
  const wrap = document.createElement('div');
  wrap.id = 'mini';
  wrap.innerHTML = '<canvas></canvas><div class="mn">N</div><div class="ms"></div>';
  document.body.appendChild(wrap);
  const cvs = wrap.querySelector('canvas'), g = cvs.getContext('2d'), north = wrap.querySelector('.mn'), scaleEl = wrap.querySelector('.ms');
  // 大地图
  const big = document.createElement('div');
  big.id = 'bigmap';
  big.innerHTML = `<div class="frame"><canvas></canvas>
    <div class="search"><input placeholder="搜索地点、路名" spellcheck="false"><div class="res"></div></div>
    <button class="close" title="关闭（M / Esc）">✕</button><div class="ttl">厦门 · 大地图</div>
    <div class="btns"><button data-z="zone" title="切换城区和园区地图" style="font-size:13px;font-weight:bold" hidden>全市</button><button data-z="in" title="放大">＋</button><button data-z="out" title="缩小">－</button><button data-z="me" title="回到我的位置">◎</button></div>
    <div class="scale"><span></span><b></b></div>
    <div class="tip">¥ 金钱 · 礼盒：道具 · 放大镜：线索 ｜ 拖动平移 · 滚轮缩放</div>
    <div class="card"><button class="x">✕</button><img class="cover" alt="" hidden><h4></h4><p></p><button class="go">去这里</button><button class="lead" hidden>导航</button></div></div>`;
  document.body.appendChild(big);
  const bcv = big.querySelector('canvas'), bg = bcv.getContext('2d'), frame = big.querySelector('.frame');
  const inp = big.querySelector('input'), resEl = big.querySelector('.res'), card = big.querySelector('.card');
  const choices=ctx.outings.choices,cover=card.querySelector('.cover'),lead=card.querySelector('.lead');
  const areaButton=big.querySelector('[data-z="zone"]');
  shortcuts(big.querySelector('.search'),choices,o=>showOuting(o));
  const bscale = big.querySelector('.scale span'), bbar = big.querySelector('.scale b');

  // ---------------- 道路样式（宽度按米，跟着比例尺换算；min 是最细几像素） ----------------
  const RS = [
    {w: 22, fill: '#f9a83a', edge: '#d9821a', min: 3.2},     // 0 快速路
    {w: 16, fill: '#ffd76a', edge: '#e2b145', min: 2.8},     // 1 主干道
    {w: 12, fill: '#fff1a8', edge: '#dcc88a', min: 2.2},     // 2 次干道
    {w: 9, fill: '#ffffff', edge: '#cfc9bd', min: 1.8},      // 3 支路
    {w: 6, fill: '#ffffff', edge: '#d8d3c8', min: 1.3},      // 4 小区路
    {w: 4, fill: '#ffffff', edge: '#dedad0', min: .9},       // 5 辅路
    {w: 5, fill: '#f6f2ea', edge: '#d9d2c4', min: 1},        // 6 步行街
    {w: 2, fill: '#e3ddd2', edge: null, min: .7},            // 7 小路
    {w: 3.5, fill: '#ffffff', edge: '#8e9399', min: 2.2},    // 8 铁路（灰底白段）
  ];
  // 地名样式：类别 → 颜色、字号、图标
  const CAT = {
    dist: {c: '#4a4a4a', s: 15, b: 1, t: '地名'}, comm: {c: '#6e6e6e', s: 12, t: '社区'}, peak: {c: '#8b6f47', s: 12, pre: '▲', t: '山峰'},
    isl: {c: '#4f6f8f', s: 11, t: '岛礁'}, water: {c: '#3576b8', s: 12, t: '水域'}, hill: {c: '#3f7f3f', s: 12, t: '山'}, beach: {c: '#a07a3a', s: 11, t: '沙滩'},
    res: {c: '#8a8a8a', s: 11, t: '小区'},
    food: {c: '#d9822b', s: 11.5, ic: '餐', t: '餐饮'}, shop: {c: '#c25fa0', s: 11.5, ic: '购', t: '购物'}, hotel: {c: '#7a5fc2', s: 11.5, ic: '住', t: '酒店住宿'},
    sight: {c: '#2f8f4e', s: 11.5, ic: '景', t: '景点'}, edu: {c: '#3d7cc9', s: 11.5, ic: '学', t: '学校'}, med: {c: '#d9534f', s: 11.5, ic: '医', t: '医疗'},
    bank: {c: '#2a9d8f', s: 11.5, ic: '银', t: '银行'}, trans: {c: '#3d7cc9', s: 11, ic: '交', t: '交通'}, gov: {c: '#5b6b7b', s: 11.5, ic: '政', t: '政府机构'},
    fuel: {c: '#bb3c32', s: 12, ic: '油', t: '加油站'}, charge: {c: '#237d59', s: 12, ic: '电', t: '充电站'},
    other: {c: '#6b6b6b', s: 11, ic: '·', t: '地点'},
  };
  // 级别 → 最大比例（米/像素）才显示：缩得越近，出来的越多
  const RKMAX = [1e9, 40, 9, 2.4, .9];

  // ---------------- 空间索引：200 米一格 ----------------
  const GS = 200, idx = new Map();
  const put = (o, x0, z0, x1, z1) => {for (let a = Math.floor(x0 / GS); a <= Math.floor(x1 / GS); a++) for (let b = Math.floor(z0 / GS); b <= Math.floor(z1 / GS); b++) {const k = a + ',' + b; if (!idx.has(k)) idx.set(k, []); idx.get(k).push(o);}};
  const bb = pts => {let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of pts) {x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z);} return [x0, z0, x1, z1];};
  const items = [];
  for (const r of D.land) items.push({t: 'land', r, b: bb(r[0])});
  for (const r of ctx.mapLand || []) items.push({t: 'land', r, b: bb(r[0])});
  for(const t of ['green','water'])for(const p of ctx.north[t])items.push({t,r:[p],b:bb(p)});
  for(const p of ctx.north.islets)items.push({t:'green',r:[p],b:bb(p)});
  for(const p of ctx.northBuildings)items.push({t:'bld',p,b:bb(p)});
  for (const r of D.green) items.push({t: 'green', r, b: bb(r[0])});
  for (const r of D.water) items.push({t: 'water', r, b: bb(r[0])});
  for (const p of D.bld) if(!ctx.hospital?.replaced(p))items.push({t: 'bld', p, b: bb(p)});
  for (const p of ctx.hospital?.buildings||[])items.push({t:'bld',p,b:bb(p)});
  for (const [c, p] of D.roads) items.push({t: 'road', c, p, b: bb(p)});
  for (const [c, p] of ctx.mapRoads || []) items.push({t: 'road', c, p, b: bb(p)});   // 地编 12-05：运行时加的路（高崎、五缘湾等）
  for(const trail of ctx.trail?.map || []) items.push({t:'trail',...trail,b:bb(trail.p)});
  for(const p of [...ctx.north.piers,...(ctx.waterfront?.paths||[])])items.push({t:'trail',p,col:'#ba8752',branch:false,b:bb(p)});
  const LABS = (D.labels || []).map(([x, z, n, cat, rk], k) => ({t: 'lab', x, z, n, cat, rk, k}));
  for(const s of ctx.trail?.stops || []) LABS.push({t:'lab',x:s.x,z:s.z,n:s.title,cat:'sight',rk:2,k:LABS.length});
  for(const [x,z,n] of ctx.north.labels)LABS.push({t:'lab',x,z,n,cat:'sight',rk:2,k:LABS.length});
  for (const o of LABS) {
    if(choices.some(d=>(d.walkIn||d.cat==='医疗')&&Math.hypot(d.x-o.x,d.z-o.z)<220&&(o.n===d.name||o.n===d.short||d.id==='first_hospital'&&/第一医院/.test(o.n)||d.id==='tcm_hospital'&&/中医院/.test(o.n))))continue;
    if(ctx.hospital&&o.n.includes('中山医院')&&Math.hypot(o.x-240,o.z+3430)<210)continue;
    // 一中的全名点与可进入的校门相距几米，用校门替代，保留其它学校和操场。
    if(o.n==='福建省厦门第一中学'&&choices.some(d=>d.id==='school'))continue;
    items.push(o);
  }
  items.forEach((o, k) => {o.id = k; if (o.t === 'lab') put(o, o.x, o.z, o.x, o.z); else put(o, ...o.b);});
  // 路名：沿着路写
  const NAMES = W.names.filter(([n, p]) => p.length > 1).map(([n, p]) => {let L = 0; for (let k = 1; k < p.length; k++) L += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]); const xs = p.map(q => q[0]), zs = p.map(q => q[1]); return {n, p, L, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs)};}).filter(o => o.L > 60);

  // 线段裁到矩形里（Liang–Barsky）：返回 [x0,y0,x1,y1,长度] 或 null
  function clip([x0, y0], [x1, y1], X0, Y0, X1, Y1) {
    let t0 = 0, t1 = 1; const dx = x1 - x0, dy = y1 - y0;
    for (const [p, q] of [[-dx, x0 - X0], [dx, X1 - x0], [-dy, y0 - Y0], [dy, Y1 - y0]]) {
      if (p === 0) {if (q < 0) return null; continue;}
      const r = q / p; if (p < 0) {if (r > t1) return null; if (r > t0) t0 = r;} else {if (r < t0) return null; if (r < t1) t1 = r;}
    }
    const a = x0 + dx * t0, b = y0 + dy * t0, c = x0 + dx * t1, d = y0 + dy * t1, L = Math.hypot(c - a, d - b);
    return L > .5 ? [a, b, c, d, L] : null;
  }
  // ---------------- 画一张地图（大小地图共用） ----------------
  // v: {cx, cz, mpp(设备像素), rot, ox, oy}；o: {big, me, maxLab, rkCap}
  function render(g, Wc, Hc, v, dpr, o) {
    const {cx, cz, mpp, rot, ox, oy} = v, mcss = mpp * dpr, cs = Math.cos(rot), sn = Math.sin(rot);
    const proj = (x, z) => {const dx = x - cx, dz = z - cz; return [ox + (dx * cs - dz * sn) / mpp, oy + (dx * sn + dz * cs) / mpp];};
    g.setTransform(1, 0, 0, 1, 0, 0);
    const district=o.big?B.district:here(ctx);
    if(district){
      const hits=localPlan(ctx,district,g,Wc,Hc,v,dpr,proj,o.big);
      if(!o.big)miniTasks=hits;
      return overlay(hits);
    }
    g.fillStyle = '#7ccaf4'; g.fillRect(0, 0, Wc, Hc);           // 海（玩具风配色，UI设计）
    g.save();
    g.translate(ox, oy); g.rotate(rot); g.scale(1 / mpp, 1 / mpp); g.translate(-cx, -cz);
    const R = Math.hypot(Math.max(ox, Wc - ox), Math.max(oy, Hc - oy)) * mpp + 40;
    const seen = new Set(), vis = [];
    for (let a = Math.floor((cx - R) / GS); a <= Math.floor((cx + R) / GS); a++) for (let b = Math.floor((cz - R) / GS); b <= Math.floor((cz + R) / GS); b++) {const l = idx.get(a + ',' + b); if (l) for (const it of l) if (!seen.has(it.id)) {seen.add(it.id); vis.push(it);}}
    // 地块、楼、路的轮廓记成现成的路径，下次直接画，不再一个点一个点地描（流畅度第 4 样；?old4 退回每次重描）
    const path = (it, rings, close) => {if (it.pa && !ctx._old4) return it.pa; const q = new Path2D(); for (const ring of rings) {ring.forEach(([px, pz], k) => k ? q.lineTo(px, pz) : q.moveTo(px, pz)); if (close) q.closePath();} return it.pa = q;};
    const poly = (it, fill) => {g.fillStyle = fill; g.fill(path(it, it.r, true), 'evenodd');};
    for (const it of vis) if (it.t === 'land') poly(it, '#fbedc4');
    for (const it of vis) if (it.t === 'green') poly(it, '#a9dc8b');
    for (const it of vis) if (it.t === 'water') poly(it, '#7ccaf4');
    if (mcss < 3.5) {g.fillStyle = '#f4dfbe'; g.strokeStyle = '#e3c79c'; g.lineWidth = mpp; for (const it of vis) if (it.t === 'bld') {const q = path(it, [it.p], true); g.fill(q); g.stroke(q);}}
    const air=ctx.airportRoad;
    if(air?.chart&&Math.hypot(cx-air.frame.O[0],cz-air.frame.O[1])<R+2100){
      const {blocks,aprons,taxiways,RW}=air.chart,{O,r,n}=air.frame;
      g.save();g.transform(r[0],r[1],n[0],n[1],O[0],O[1]);
      g.fillStyle='#d6e2db';
      for(const ring of aprons){g.beginPath();for(const [x,z] of ring)g.lineTo(x,z);g.fill();}
      g.lineJoin='round';g.lineWidth=23;g.strokeStyle='#a9bec2';
      for(const pts of taxiways){g.beginPath();for(const [x,z] of pts)g.lineTo(x,z);g.stroke();}
      g.fillStyle='#708ba1';g.fillRect(RW.r0,-RW.w/2,RW.r1-RW.r0,RW.w);
      g.fillStyle='#fff2d8';for(let j=RW.r0+24;j<RW.r1-24;j+=76)g.fillRect(j,-2,39,4);
      g.fillStyle='#a6b8c9';for(const [a,b,c,d] of blocks)g.fillRect(a,c,b-a,d-c);
      g.fillStyle='#4c9ec5';
      for(const d of Object.values(ctx.places?.airport?.hubs||{})){
        const f=air[d.id];g.fillRect(f.dr+d.min,f.front,d.max-d.min,f.dn+340-f.front);
      }
      g.restore();
    }
    // 路：先画所有描边再画填充；低级的在下面；缩得很远时小路不画
    const roads = vis.filter(it => it.t === 'road').sort((a, b) => (b.c % 10) - (a.c % 10));
    g.lineCap = 'round'; g.lineJoin = 'round';
    const line = it => {g.beginPath(); it.p.forEach(([px, pz], k) => k ? g.lineTo(px, pz) : g.moveTo(px, pz));};
    const skip = c => (c >= 6 && c !== 8 && mcss > 2.5) || (c >= 4 && c <= 5 && mcss > 6) || (c === 3 && mcss > 12);
    for (const pass of [0, 1]) for (const it of roads) {
      const c = it.c % 10, s = RS[c], tun = it.c >= 10;
      if (skip(c)) continue;
      const wpx = Math.max(s.min * dpr, s.w / mpp) * mpp;
      if (pass === 0) {if (!s.edge) continue; g.strokeStyle = s.edge; g.lineWidth = wpx + 1.6 * dpr * mpp; g.setLineDash(tun ? [6 * dpr * mpp, 4 * dpr * mpp] : []); g.stroke(path(it, [it.p]));}
      else {g.strokeStyle = tun ? '#f4f1ea' : s.fill; g.lineWidth = wpx; g.setLineDash(c === 7 ? [3 * dpr * mpp, 3 * dpr * mpp] : c === 8 ? [7 * dpr * mpp, 7 * dpr * mpp] : []); g.stroke(path(it, [it.p]));}
    }
    g.setLineDash([]);
    // 步道只占底图一层，不改路网、不顶掉其它任务的导航线。
    if(mcss<24)for(const it of vis)if(it.t==='trail'){
      line(it);g.strokeStyle=it.col;g.lineWidth=Math.max(2.6,(it.branch?1.35:2.25)*dpr*mpp);
      g.setLineDash(it.branch?[3*dpr*mpp,2*dpr*mpp]:[]);g.stroke();
    }
    g.setLineDash([]);
    drawCourtPlans(ctx,g,cx,cz,mpp,mcss);
    // 导航路线（网约车）：橙色粗线，终点一个红点
    const nav = ctx.nav;
    if (nav && nav.route && nav.route.length > 1) {
      const rp = nav.route;
      g.beginPath(); rp.forEach(([px, pz], k) => k ? g.lineTo(px, pz) : g.moveTo(px, pz));
      g.strokeStyle = 'rgba(30,30,30,.35)'; g.lineWidth = Math.max(7 * dpr * mpp, 4); g.stroke();
      g.strokeStyle = '#ff9a2e'; g.lineWidth = Math.max(4.5 * dpr * mpp, 2.5); g.stroke();
      const [ex, ez] = rp[rp.length - 1];
      g.beginPath(); g.arc(ex, ez, 7 * dpr * mpp, 0, 7); g.fillStyle = nav.endColor || '#d8322c'; g.fill(); g.lineWidth = 2.5 * dpr * mpp; g.strokeStyle = '#fff'; g.stroke();
    }
    g.restore();
    // 玩法设计 12-03：ctx.mapMarks = [{x, z, color, label}]（送快递的全部送货点，带编号的圆点）
    for (const mk of ctx.mapMarks || []) {const [px, py] = proj(mk.x, mk.z), r = 8 * dpr; g.beginPath(); g.arc(px, py, r, 0, 7); g.fillStyle = mk.color || '#2f6fb3'; g.fill(); g.lineWidth = 2 * dpr; g.strokeStyle = '#fff'; g.stroke();
      if (mk.label) {g.fillStyle = '#fff'; g.font = `bold ${10 * dpr}px Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(mk.label, px, py + .5);}}


    // ---- 文字：先大地名，再路名，再小地名和店；互相不压 ----
    const placed = [], boxes = [];
    const free = (x0, y0, x1, y1) => {for (const q of boxes) if (x0 < q[2] && x1 > q[0] && y0 < q[3] && y1 > q[1]) return false; return true;};
    const halo = (txt, x, y) => {g.strokeText(txt, x, y); g.fillText(txt, x, y);};
    g.textBaseline = 'middle'; g.lineJoin = 'round';
    const M = 6 * dpr;
    if (o.me) {const [mx, my] = proj(o.me.x, o.me.z), r = 20 * dpr; boxes.push([mx - r, my - r, mx + r, my + r]);}   // 自己的箭头那儿不写字
    if (o.pin) {const [px, py] = proj(o.pin.x, o.pin.z), r = 13 * dpr; boxes.push([px - r, py - 38 * dpr, px + r, py]);}
    for (const q of ENT_SHOW) {const [ex, ey] = proj(q.x, q.z), r = 12 * dpr; boxes.push([ex - r, ey - r, ex + r, ey + r]);}   // 入口图标那儿不写别的字
    const labs = vis.filter(it => it.t === 'lab' && it.rk <= o.rkCap && mcss <= RKMAX[it.rk]);
    labs.sort((a, b) => a.rk - b.rk || ((a.x - cx) ** 2 + (a.z - cz) ** 2) - ((b.x - cx) ** 2 + (b.z - cz) ** 2));
    let nLab = 0;
    const drawLab = it => {
      if (nLab >= o.maxLab) return;
      const S = CAT[it.cat] || CAT.other, [sx, sy] = proj(it.x, it.z);
      if (sx < -50 || sy < -20 || sx > Wc + 50 || sy > Hc + 20) return;
      const fs = S.s * dpr, txt = (S.pre ? S.pre + ' ' : '') + it.n;
      g.font = `${S.b ? 'bold ' : ''}${fs}px "PingFang SC","Microsoft YaHei",sans-serif`;
      const tw = g.measureText(txt).width, ic = S.ic ? fs * 1.35 : 0;
      // 有图标的：图标在点上，字在右边；没有图标的：字居中
      const x0 = S.ic ? sx - ic / 2 : sx - tw / 2, x1 = S.ic ? sx + ic / 2 + 3 * dpr + tw : sx + tw / 2, y0 = sy - Math.max(fs, ic) / 2, y1 = sy + Math.max(fs, ic) / 2;
      if (!free(x0 - M / 2, y0 - M / 3, x1 + M / 2, y1 + M / 3)) return;
      boxes.push([x0 - M / 2, y0 - M / 3, x1 + M / 2, y1 + M / 3]); nLab++;
      placed.push({it, x0, y0, x1, y1});
      if (S.ic) {
        if(!mapArt(g,it.cat,sx,sy,ic*.63)){g.beginPath(); g.arc(sx, sy, ic / 2, 0, 6.2832); g.fillStyle = S.c; g.fill(); g.lineWidth = 1.5 * dpr; g.strokeStyle = '#fff'; g.stroke();
        g.font = `bold ${fs * .78}px "PingFang SC","Microsoft YaHei",sans-serif`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(S.ic, sx, sy + .5 * dpr);}
        g.font = `${fs}px "PingFang SC","Microsoft YaHei",sans-serif`; g.textAlign = 'left';
        g.lineWidth = 3 * dpr; g.strokeStyle = 'rgba(255,255,255,.95)'; g.fillStyle = S.c; halo(txt, sx + ic / 2 + 3 * dpr, sy);
      } else {
        g.textAlign = 'center'; g.lineWidth = 3.2 * dpr; g.strokeStyle = 'rgba(255,255,255,.95)'; g.fillStyle = S.c; halo(txt, sx, sy);
      }
    };
    for (const it of labs) if (it.rk <= 1) drawLab(it);
    // 路名
    if (mcss < 7) {
      const fs = 11 * dpr, done = new Map(); let nRoad = 0;
      g.font = `${fs}px "PingFang SC","Microsoft YaHei",sans-serif`; g.textAlign = 'center';
      for (const r of NAMES) {
        if (nRoad >= o.maxRoad) break;
        if (r.L / mpp < 40 || r.x1 < cx - R || r.x0 > cx + R || r.z1 < cz - R || r.z0 > cz + R) continue;   // 全城的路名先按范围筛掉，画不到的不投影
        const sp = r.p.map(([x, z]) => proj(x, z));
        // 每段裁到画面里，量出看得见的总长，字写在看得见部分的正中间
        const mg = 14 * dpr, segs = []; let vis = 0;
        for (let k = 0; k < sp.length - 1; k++) {const c = clip(sp[k], sp[k + 1], mg, mg, Wc - mg, Hc - mg); if (c) {segs.push(c); vis += c[4];}}
        const tw = g.measureText(r.n).width;
        if (vis < tw * 1.15) continue;
        let h = vis / 2, sg = segs[0]; for (const c of segs) {sg = c; if (h <= c[4]) break; h -= c[4];}
        const [ax, ay, bx, by, sl] = sg, f = Math.min(1, h / sl);
        let ang = Math.atan2(by - ay, bx - ax); if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
        const mx = ax + (bx - ax) * f, my = ay + (by - ay) * f;
        const k = Math.max(0, r.p.length > 1 ? Math.min(r.p.length - 2, Math.floor(r.p.length / 2)) : 0);
        const prev = done.get(r.n); if (prev && prev.some(([px, py]) => Math.hypot(px - mx, py - my) < 260 * dpr)) continue;
        const hw = Math.abs(Math.cos(ang)) * tw / 2 + Math.abs(Math.sin(ang)) * fs / 2, hh = Math.abs(Math.sin(ang)) * tw / 2 + Math.abs(Math.cos(ang)) * fs / 2;
        if (!free(mx - hw - 3, my - hh - 3, mx + hw + 3, my + hh + 3)) continue;
        boxes.push([mx - hw - 3, my - hh - 3, mx + hw + 3, my + hh + 3]); nRoad++;
        if (!done.has(r.n)) done.set(r.n, []); done.get(r.n).push([mx, my]);
        placed.push({it: {n: r.n, cat: 'road', x: r.p[k][0], z: r.p[k][1]}, x0: mx - hw, y0: my - hh, x1: mx + hw, y1: my + hh});
        g.save(); g.translate(mx, my); g.rotate(ang); g.lineWidth = 3 * dpr; g.strokeStyle = 'rgba(255,255,255,.95)'; g.fillStyle = '#505050'; halo(r.n, 0, 0); g.restore();
      }
    }
    for (const it of labs) if (it.rk > 1) drawLab(it);
    if(!o.big||!directory.focused){
    // 入口（U6）：圆角方块 + 字；大地图在旁边写名字，A 塔电梯写在商场正门下面
    for (const q of ENT_SHOW) {
      const [ex, ey] = proj(q.x, q.z), s = o.big ? 11 * dpr : 8.5 * dpr;
      if (ex < -s || ey < -s || ex > Wc + s || ey > Hc + s) continue;
      if(!mapArt(g,q.e.kind==='board'?q.e.scene:'door',ex,ey,s*1.18)){g.beginPath(); if (g.roundRect) g.roundRect(ex - s, ey - s, 2 * s, 2 * s, s * .45); else g.rect(ex - s, ey - s, 2 * s, 2 * s);
      g.fillStyle = q.ic[0]; g.fill(); g.lineWidth = 2 * dpr; g.strokeStyle = '#fff'; g.stroke();
      g.font = `900 ${s * 1.15}px "PingFang SC","Microsoft YaHei",sans-serif`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(q.ic[1], ex, ey + .5 * dpr);}
      if (o.big && mcss < 6) {
        const fs = 12.5 * dpr; g.font = `bold ${fs}px "PingFang SC","Microsoft YaHei",sans-serif`; g.textAlign = 'left';
        g.lineWidth = 3.2 * dpr; g.strokeStyle = 'rgba(255,255,255,.96)'; g.fillStyle = '#2b3242'; halo(q.e.name, ex + s + 4 * dpr, ey);
        if (q.sub) {g.font = `${fs * .88}px "PingFang SC","Microsoft YaHei",sans-serif`; g.fillStyle = q.ic[0]; halo(q.sub, ex + s + 4 * dpr, ey + fs * 1.2);}
      }
    }
    // 插队3补能站：运行时安全车位，大小地图使用同一组位置；不写入路网。
    for (const q of ctx.vehicleEnergy?.stations || []) {if (!q.ready) continue; const [x, y] = proj(q.x, q.z), r = (o.big ? 11 : 9) * dpr;
      if (x < -r || y < -r || x > Wc + r || y > Hc + r) continue; const cat = q.type === 'fuel' ? 'fuel' : 'charge', S = CAT[cat];
      if(!mapArt(g,cat,x,y,r*1.18)){g.fillStyle = S.c; g.strokeStyle = '#fff'; g.lineWidth = 2 * dpr; g.beginPath(); g.roundRect(x-r,y-r,r*2,r*2,3*dpr); g.fill(); g.stroke();
      g.font = `bold ${r*1.35}px "Microsoft YaHei"`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(S.ic,x,y+.5*dpr);}
      placed.push({it:{n:q.name,cat,x:q.x,z:q.z},x0:x-r,y0:y-r,x1:x+r,y1:y+r});
      if (o.big && mcss < 6) {g.font = `bold ${12*dpr}px "Microsoft YaHei"`;g.textAlign='left';g.strokeStyle='#fff';g.fillStyle=S.c;halo(q.name,x+r+4*dpr,y);}
    }
    const taskHits=drawTaskMarks(g,{proj,dpr,w:Wc,h:Hc,me:o.me?proj(o.me.x,o.me.z):null},mapTasks(ctx));const busHits=drawBusMap(ctx,g,{proj,dpr,w:Wc,h:Hc,big:o.big});placed.push(...busHits,...taskHits);if(!o.big)miniTasks=[...taskHits,...busHits];
    }
    const visibleOutings=o.big&&directory.focused?(directory.tab==='hotels'?choices.filter(s=>s.cat==='酒店'):[]):choices;
    const places=drawOutings(g,visibleOutings,proj,dpr,Wc,Hc,o.big,o.pin?.outing);
    places.unshift(...directory.paint(g,proj,dpr,Wc,Hc,o.big,mcss));
    placed.unshift(...places);
    if(!o.big)miniTasks.unshift(...places);
    return overlay(placed);
    function overlay(placed){
    // 选中的点：红色大头针
    if (o.pin) {
      const [px, py] = proj(o.pin.x, o.pin.z), s = dpr;
      g.beginPath(); g.moveTo(px, py); g.bezierCurveTo(px - 9 * s, py - 13 * s, px - 11 * s, py - 20 * s, px - 11 * s, py - 24 * s); g.arc(px, py - 24 * s, 11 * s, Math.PI, 0); g.bezierCurveTo(px + 11 * s, py - 20 * s, px + 9 * s, py - 13 * s, px, py);
      g.fillStyle = '#f0453a'; g.fill(); g.lineWidth = 1.5 * s; g.strokeStyle = '#fff'; g.stroke();
      g.beginPath(); g.arc(px, py - 24 * s, 4 * s, 0, 6.2832); g.fillStyle = '#fff'; g.fill();
    }
    // 自己：蓝色箭头（带一圈淡蓝光晕）
    if (o.me) {
      const [mx, my] = proj(o.me.x, o.me.z);
      g.save(); g.translate(mx, my);
      g.beginPath(); g.arc(0, 0, 20 * dpr, 0, 6.2832); g.fillStyle = 'rgba(255,122,69,.2)'; g.fill();
      g.rotate(Math.PI - o.me.h + rot);   // heading = atan2(dx,dz)，屏幕上 +z 朝下
      const s = 9 * dpr;
      g.beginPath(); g.moveTo(0, -s * 1.3); g.lineTo(s, s); g.lineTo(0, s * .45); g.lineTo(-s, s); g.closePath();
      g.fillStyle = '#ff7a45'; g.fill(); g.lineWidth = 2.2 * dpr; g.strokeStyle = '#fff'; g.stroke();
      g.restore();
    }
    return placed;
    }
  }

  // ---------------- 小地图 ----------------
  let miniTasks=[];
  let dpr = 1, t = 0, me = {x: 0, z: 0, h: 0}, lastMode = 'fly';
  wrap.addEventListener('click', e => {const rect=cvs.getBoundingClientRect(),x=(e.clientX-rect.left)*cvs.width/rect.width,y=(e.clientY-rect.top)*cvs.height/rect.height;const hit=miniTasks.find(q=>x>=q.x0&&x<=q.x1&&y>=q.y0&&y<=q.y1);openBig();if(hit){if(hit.it.site)showSite(hit.it.site);else if(hit.it.outing)showOuting(hit.it.outing);else if(hit.it.cat==='inside')showInside(hit.it);else if(hit.it.cat==='bus')ctx.cityBus?.open(hit.it.id);else showTask(hit.it);}});
  ctx._old4 ??= /[?&]old4\b/.test(location.search); let still = '', stillT = 0;
  function drawSmall(x, z, heading, mode, speed = 0, height = 0) {
    dpr = Math.min(2, devicePixelRatio || 1);
    const Wc = Math.round(wrap.clientWidth * dpr), Hc = Math.round(wrap.clientHeight * dpr);
    if (!Wc || !Hc) return;
    if (cvs.width !== Wc || cvs.height !== Hc) {cvs.width = Wc; cvs.height = Hc;}
    const room=ctx.hospital?.inside();
    if(room){
      miniTasks=[];
      ctx.hospital.drawFloor(room,g,Wc,Hc,dpr);
      north.style.transform='none';
      scaleEl.textContent=room.caption;
      return;
    }
    // 比例：米/像素。步行近、开车随速度拉远、俯瞰按高度
    const mcss = mode === 'walk' ? .55 : mode === 'drive' ? .8 + speed * .05 : Math.min(8, Math.max(1, height / 180));
    const rot = mode === 'fly' ? 0 : heading - Math.PI;   // 朝前的方向放到上面
    pxM = mcss / dpr; pxR = Math.max(Wc, Hc) / 2;   // 地编 12-18：一个像素多少米、转头一弧度边上挪几个像素（update 里判断「有没有动 1 像素」用）
    const ox = Wc / 2, oy = mode === 'drive' ? Hc * .66 : Hc / 2;
    render(g, Wc, Hc, {cx: x, cz: z, mpp: mcss / dpr, rot, ox, oy}, dpr, {me: {x, z, h: heading}, maxLab: 8, maxRoad: 6, rkCap: 2});
    north.style.transform = `rotate(${rot}rad)`;
    scaleEl.textContent = `1 像素 ≈ ${mcss.toFixed(1)} 米`;
  }

  // ---------------- 大地图 ----------------
  const B = {on: false, cx: 0, cz: 0, mpp: 2.2, pin: null, dirty: true, placed: []};
  const MPPMIN = .18, MPPMAX = 30;
  const matchNow=document.createElement('button');matchNow.type='button';matchNow.className='matchNow';matchNow.hidden=true;card.append(matchNow);
  const resetPoint=()=>{B.pin=null;B.dirty=true;card.style.display='none';resEl.style.display='none';inp.value=''};
  const directory=destinationUI(ctx,{box:frame.querySelector('.search'),frame,me,B,outing:o=>{showOuting(o);directory.highlight(o)},select:showSite,reset:resetPoint,
    fit(rows){
      const xs=rows.map(o=>o.x),zs=rows.map(o=>o.z),w=frame.clientWidth,h=frame.clientHeight;
      const margin=w>785?310:0;
      B.mpp=Math.min(MPPMAX,Math.max(2,(Math.max(...xs)-Math.min(...xs))/Math.max(200,w-margin-218),(Math.max(...zs)-Math.min(...zs))/Math.max(125,h-176)));
      B.cx=(Math.max(...xs)+Math.min(...xs)-margin*B.mpp)/2;B.cz=(Math.max(...zs)+Math.min(...zs))/2;
    }
  });
  function showSite(o){
    if(B.district)mapScope(null);
    inp.blur();resEl.style.display='none';
    if(directory.tab!==(o.trip?'journey':'sports')||!frame.querySelector('.fieldRows [data-point="'+o.id+'"]'))directory.page(o.trip?'journey':'sports',o.kind,false);
    B.mpp=o.trip?1.2:o.kind===1?.54:.205;B.cx=o.x-(frame.clientWidth>785?125:0)*B.mpp;B.cz=o.z-65*B.mpp;
    showCard(o.x,o.z,o.n,siteHint(o)+' · '+dist(o.x,o.z),siteArt(o));
    B.pin.site=o;directory.highlight(o);
    lead.hidden=false;lead.textContent=ctx.quests?.nav?.n===o.n?'结束导航':'导航';
    card.querySelector('.go').textContent=o.trip?'去集合点':'去球场';
    matchNow.hidden=false;matchNow.textContent=o.trip?'体验':'开赛';
    placeCard();
  }
  const startTrip=o=>ctx.bay?.choose(o.trip);
  matchNow.onclick=async()=>{
    const a=B.pin?.site;if(!a)return;
    if(here(ctx))return ctx.toast('请先回到市区');
    closeBig();
    if(a.trip)return startTrip(a);
    if(!await ctx.sport?.quick(a.kind,a.id))ctx.toast('请先结束当前行程，再去球场');
  };
  ctx.destinationMap={focus(a){openBig();if(a)showSite(a);else directory.page('sports')},filter(kind){openBig();directory.page('sports',kind)},show(tab){openBig();directory.page(tab)},hotel(o){openBig();directory.page('hotels');showOuting(o);directory.highlight(o)}};
  function mapScope(site){
    B.district=site;
    const current=here(ctx);
    frame.classList.toggle('localMap',!!site);areaButton.hidden=!current;
    areaButton.textContent=site?'全市':current===ctx.firstSchool?'校内':'园内';
    frame.querySelector('.ttl').textContent=site?.title||'厦门 · 大地图';
    inp.placeholder=!site?'搜索地点、路名':site===ctx.firstSchool?'搜索校内场馆、教学楼':'搜索园内地点、项目';
    B.pin=null;B.dirty=true;card.style.display='none';
    if(site){
      const w=frame.clientWidth,h=frame.clientHeight;
      B.mpp=Math.max(.35,2*site.w/Math.max(180,w-100),2*site.d/Math.max(160,h-170));
      B.cx=site.X+B.mpp*12;B.cz=site.Z-B.mpp*26;
    }else if(current){
      const d=choices.find(o=>o.id===(current===ctx.firstSchool?'school':'park'));
      B.cx=d?.x??me.x;B.cz=d?.z??me.z;B.mpp=2.2;
    }
  }
  function openBig() {
    B.on = true; B.cx = me.x; B.cz = me.z; B.mpp = 2.2; B.pin = null; B.dirty = true;
    big.classList.add('on');inp.value='';resEl.style.display='none';
    directory.page('main',0,false);mapScope(here(ctx));
    document.exitPointerLock?.();
  }
  function closeBig() {B.on = false; big.classList.remove('on'); resEl.style.display = 'none'; inp.blur();}
  big.querySelector('.close').addEventListener('click', closeBig);
  big.addEventListener('pointerdown', e => {if (e.target === big) closeBig();});   // 点外面的暗处关闭
  addEventListener('keydown', e => {
    if (e.target === inp) return;
    if (e.code === 'KeyM'&&!e.repeat) {B.on ? closeBig() : openBig();}
    if (e.code === 'Escape' && B.on) closeBig();
  });
  // 屏幕 ↔ 世界（大地图不转，上北下南）
  const bsize = () => [bcv.clientWidth, bcv.clientHeight];
  const toWorld = (px, py) => {const [w, h] = bsize(); return [B.cx + (px - w / 2) * B.mpp, B.cz + (py - h / 2) * B.mpp];};
  const toScreen = (x, z) => {const [w, h] = bsize(); return [w / 2 + (x - B.cx) / B.mpp, h / 2 + (z - B.cz) / B.mpp];};
  function zoomAt(px, py, f) {
    const [wx, wz] = toWorld(px, py), [w, h] = bsize();
    B.mpp = Math.min(MPPMAX, Math.max(MPPMIN, B.mpp * f));
    B.cx = wx - (px - w / 2) * B.mpp; B.cz = wz - (py - h / 2) * B.mpp; B.dirty = true;
  }
  // 拖动 / 双指缩放 / 点击
  const ptrs = new Map(); let pd = null, pinch = null;
  const local = e => {const r = bcv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top];};
  bcv.addEventListener('pointerdown', e => {
    e.stopPropagation(); bcv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, local(e));
    if (ptrs.size === 1) pd = {p: local(e), cx: B.cx, cz: B.cz, moved: false};
    else if (ptrs.size === 2) {const [a, b] = [...ptrs.values()]; pinch = {d: Math.hypot(a[0] - b[0], a[1] - b[1]), mpp: B.mpp}; if (pd) pd.moved = true;}
    resEl.style.display = 'none'; inp.blur();
  });
  bcv.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, local(e));
    if (pinch && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      zoomAt(mx, my, (pinch.mpp * pinch.d / Math.max(d, 1)) / B.mpp); return;
    }
    if (!pd) return;
    const [x, y] = local(e), dx = x - pd.p[0], dy = y - pd.p[1];
    if (Math.hypot(dx, dy) > 4) {pd.moved = true; bcv.classList.add('drag');}
    if (pd.moved) {B.cx = pd.cx - dx * B.mpp; B.cz = pd.cz - dy * B.mpp; B.dirty = true; card.style.display = B.pin ? card.style.display : 'none'; placeCard();}
  });
  const up = e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId); bcv.classList.remove('drag');
    if (ptrs.size < 2) pinch = null;
    if (ptrs.size === 0) {if (pd && !pd.moved) clickAt(...local(e)); pd = null;}
  };
  bcv.addEventListener('pointerup', up); bcv.addEventListener('pointercancel', up);
  bcv.addEventListener('wheel', e => {e.preventDefault(); e.stopPropagation(); const [x, y] = local(e); zoomAt(x, y, Math.exp(e.deltaY * (e.deltaMode ? .05 : .0018)));}, {passive: false});
  bcv.addEventListener('dblclick', e => {const [x, y] = local(e); zoomAt(x, y, .5);});
  big.querySelectorAll('.btns button').forEach(b => b.addEventListener('click', () => {
    const [w, h] = bsize();
    if(b.dataset.z==='zone'){inp.value='';resEl.style.display='none';mapScope(B.district?null:here(ctx));return;}
    if (b.dataset.z === 'in') zoomAt(w / 2, h / 2, .5);
    else if (b.dataset.z === 'out') zoomAt(w / 2, h / 2, 2);
    else {if(here(ctx)&&!B.district)mapScope(here(ctx));B.cx = me.x; B.cz = me.z; B.mpp = Math.min(B.mpp, 1.2); B.dirty = true;}
  }));
  // 点一下：看看点到了什么（地名、路名、或者附近最近的地名），弹出卡片
  const dist = (x, z) => {const d = Math.hypot(x - me.x, z - me.z); return d < 1000 ? `距你 ${Math.round(d)} 米` : `距你 ${(d / 1000).toFixed(1)} 公里`;};
  function clickAt(px, py) {
    const dprB = Math.min(2, devicePixelRatio || 1), X = px * dprB, Y = py * dprB;
    let hit = null, bd = 1e9;
    for (const q of [...B.placed].sort((a,b)=>2*(!!b.it.site-!!a.it.site)+(b.it.cat==='task')-(a.it.cat==='task'))) {const cxp = Math.max(q.x0, Math.min(X, q.x1)), cyp = Math.max(q.y0, Math.min(Y, q.y1)), d = Math.hypot(cxp - X, cyp - Y); if (d < 14 * dprB && d < bd) {bd = d; hit = q.it;}}
    const [wx, wz] = toWorld(px, py);
    if(hit?.site){showSite(hit.site);return;}
    if(hit?.outing){showOuting(hit.outing);return;}
    if(B.district){
      if(hit?.cat==='inside')showInside(hit);
      else {card.style.display='none';B.pin=null;B.dirty=true;}
      return;
    }
    if (hit) {
      const S = hit.cat === 'road' ? {t: '道路'} : (CAT[hit.cat] || CAT.other);
      const x = hit.cat === 'road' ? wx : hit.x, z = hit.cat === 'road' ? wz : hit.z;
      if(hit.cat==='bus'){ctx.cityBus?.open(hit.id);return;}if(hit.cat==='task'){showTask(hit);return;}
      showCard(x, z, hit.n, `${S.t} · ${dist(x, z)}`); if (hit.cat !== 'road') B.pin.door = true;   // 地编：点中的是地名（店、景点、地铁站），传送落在它的大门前
    } else {
      // 没点中：报附近最近的地名
      let nb = null, nd = 1e9;
      for (const o of LABS) {if (o.rk > 3) continue; const d = Math.hypot(o.x - wx, o.z - wz); if (d < nd) {nd = d; nb = o;}}
      showCard(wx, wz, '地图上的位置', (nb && nd < 600 ? `${nb.n}附近 · ` : '') + dist(wx, wz));
    }
  }
  function showInside(it){
    B.cx=it.x;B.cz=it.z-65*B.mpp;
    showCard(it.x,it.z,it.n,B.district.title);
    B.pin.inside=it;
    card.querySelector('.go').textContent='去这里';
  }
  function showOuting(o,park=-1){
    if(B.district)mapScope(null);
    inp.blur();resEl.style.display='none';
    const title=park<0?o.name:'方特 · '+ctx.parks.names[park];
    B.cx=o.x;B.mpp=1.15;
    showCard(o.x,o.z,title,o.info);
    Object.assign(B.pin,{outing:o,park});
    card.classList.add('feature');cover.hidden=false;
    cover.src=siteArt(o);
    card.querySelector('.go').textContent=ctx.outings.action(o,park);
    lead.hidden=!!here(ctx);lead.textContent=o.waterfront?'开始导航':o.hub?'导航到航站楼':o.cat==='医疗'?'导航到医院':o.walkIn?'导航到正门':o.id==='park'?'导航到车站':'导航到校门';
    // 让卡片与地图钉同时出现在画面里，横屏手机给搜索栏留位。
    B.cz=o.z-Math.min(frame.clientHeight*.5-23,card.offsetHeight*.5+45)*B.mpp;
    placeCard();
  }
  lead.onclick=()=>{
    if(B.pin?.site){
      const a=B.pin.site;
      if(here(ctx))return ctx.toast('请先回到市区再导航');
      const cancel=ctx.quests?.nav?.n===a.n;
      ctx.quests?.navTo(cancel?null:{x:a.x,z:a.z,n:a.n,d:siteHint(a),r:a.trip?10:4});closeBig();
      ctx.toast(cancel?'结束导航':'导航到'+a.n,cancel?'':a.trip?a.hint:'到球场按 F 开始');
      return;
    }
    if(B.pin?.car&&!B.pin.outing){
      const {x,z,car}=B.pin;
      const nav=ctx.quests.nav;
      const cancel=nav?.x===x&&nav.z===z;
      ctx.quests.navTo(cancel?null:{x,z,n:car,r:20});
      closeBig();ctx.toast(cancel?'结束导航':'车机导航 · '+car,ctx.nav?'订单结束后恢复私人路线':'V 切换到驾驶座查看路线');return;
    }
    const o=B.pin?.outing;if(!o)return;
    if(here(ctx)){ctx.toast('请先回到市区再步行导航');return;}
    ctx.quests?.navTo({x:o.x,z:o.z,n:o.via,d:o.hint,r:5});
    closeBig();ctx.toast('导航到'+o.via,o.hint);
  };
  function showCard(x, z, title, sub, art=ctx.guidePic?.(title)) {
    directory.highlight(null);matchNow.hidden=true;
    card.classList.toggle('feature',!!art);cover.hidden=!art;lead.hidden=true;
    if(art)cover.src=art;else cover.removeAttribute('src');
    const trail=ctx.trail?.stops.find(s=>s.x===x&&s.z===z);
    B.pin = {x, z, trail};
    if(!here(ctx)&&ctx.drive?.S.on&&ctx.drive.vehicle==='car'&&!new URLSearchParams(location.search).has('oldcabin')){
      B.pin.car=title;lead.hidden=false;
      const nav=ctx.quests?.nav;lead.textContent=nav?.x===x&&nav.z===z?'结束导航':'车机导航';
    } B.dirty = true;card.querySelector('.go').textContent=trail?'上步道':'去这里';
    card.querySelector('h4').textContent = title; card.querySelector('p').textContent = sub;
    card.style.display = 'block'; placeCard();
  }
  function showTask(task){showCard(task.x,task.z,task.n,task.d+'\n'+task.reward+' · '+dist(task.x,task.z));B.pin.task=task.id;card.querySelector('.go').textContent='带我去';placeCard();}
  function placeCard() {if (!B.pin || card.style.display === 'none') return; let [sx, sy] = toScreen(B.pin.x, B.pin.z);if(!cover.hidden||B.pin.outing||B.pin.inside||B.pin.car||B.pin.site){
    sx=Math.max(card.offsetWidth/2+3,Math.min(frame.clientWidth-card.offsetWidth/2-3,sx));
    sy=Math.max(card.offsetHeight+42,Math.min(frame.clientHeight-14,sy));
  }else if(B.pin.task){sx=Math.max(155,Math.min(frame.clientWidth-155,sx));sy=Math.max(card.offsetHeight+45,Math.min(frame.clientHeight-20,sy));}card.style.left = sx + 'px'; card.style.top = sy + 'px';}
  card.querySelector('.x').addEventListener('click', () => {directory.highlight(null);card.style.display = 'none'; B.pin = null; B.dirty = true;});
  card.querySelector('.go').addEventListener('click', () => {if (B.pin) {
    if(B.pin.site){
      const a=B.pin.site;
      if(here(ctx))return ctx.toast('请先回到市区');
      if(a.trip){
        if(ctx.sport?.busy()||ctx.cutscene||ctx.taxi?.riding||ctx.metroRide?.R.trip||ctx.work?.cur?.()||ctx.trade?.busy?.())return ctx.toast('请先结束当前行程');
        if(ctx.getMode()!=='walk')ctx.setMode('walk');
        if(ctx.getMode()!=='walk')return;
        ctx.teleport(a.x,a.z,a.trip==='rail'?Math.PI:undefined);closeBig();
        ctx.toast(a.n,'到达集合点 · 点击附近的体验按钮');return;
      }
      if(ctx.sport?.arrive(a))closeBig();
      else ctx.toast('请先结束当前行程，再去球场');
      return;
    }
    if(B.pin.trail){
      const stop=B.pin.trail; B.pin=null;closeBig();ctx.trail.visit(stop);return;
    }
    if(B.pin.inside){
      if(B.district===here(ctx))B.pin.inside.go();
      closeBig();return;
    }
    if(B.pin.outing){
      if(ctx.outings.enter(B.pin.outing,B.pin.park))closeBig();
      return;
    }
    if(B.pin.task){const task=mapTasks(ctx).find(t=>t.id===B.pin.task);if(!task){ctx.toast?.('这件事现在不能接','任务状态已更新，请重新选择');card.style.display='none';B.pin=null;B.dirty=true;return;}if(task.go()){B.pin=null;closeBig();}return;}const f = B.pin.door && ctx.doorFront ? ctx.doorFront(B.pin.x, B.pin.z, {R: 80}) : null; if (f) ctx.teleport?.(f.x, f.z, f.yaw); else ctx.teleport?.(B.pin.x, B.pin.z); B.pin = null; closeBig();}});   // 地编 2026-12-03：80 米内有登记的大门就落在门前 3 米、脸朝门
  // 搜索：地名 + 路名
  const SEARCH = LABS.filter(o=>o.id!==undefined).map(o => ({n: o.n, x: o.x, z: o.z, t: (CAT[o.cat] || CAT.other).t, rk: o.rk}));
  {const seenR = new Set(); for (const r of NAMES) {if (seenR.has(r.n)) continue; seenR.add(r.n); const m = r.p[Math.floor(r.p.length / 2)]; SEARCH.push({n: r.n, x: m[0], z: m[1], t: '道路', rk: 1.5});}}
  inp.addEventListener('keydown', e => {e.stopPropagation(); if (e.key === 'Escape') {inp.value = ''; resEl.style.display = 'none'; inp.blur();} if (e.key === 'Enter') resEl.firstChild?.click();});
  inp.addEventListener('keyup', e => e.stopPropagation());
  inp.addEventListener('input', () => {
    const q = inp.value.trim(); resEl.innerHTML = '';
    if(q){B.pin=null;B.dirty=true;directory.highlight(null);card.style.display='none'}
    if (!q) {resEl.style.display = 'none'; return;}
    const energySearch = (ctx.vehicleEnergy?.stations || []).filter(s => s.ready).map(s => ({n:s.name,x:s.x,z:s.z,t:s.type === 'fuel' ? '加油站' : '充电站',rk:1}));
    const taskSearch=mapTasks(ctx).map(t=>({...t,t:'任务',rk:0,task:t}));
    for(const s of ctx.hypermarket?.stores||[]) {
      const n=s.name+' · 大型商超'+(s.id==='huli'?' 超市':'');
      if(n.includes(q))taskSearch.push({n,x:s.x,z:s.z,t:s.sub,rk:-1,hyper:s.id});
    }
    const featured=[];
    for(const o of choices){
      if(matches(o,q))featured.push({n:o.name,t:o.cat,outing:o});
      if(o.id==='park')ctx.parks.names.forEach((name,i)=>{
        const n='方特 · '+name;
        const part=q.replace(/[\s·]/g,'').replace('东方神话','东方神画').replace('水世界','水上乐园');
        if(part&&('厦门方特'+name).includes(part)){
          const row={n,t:'直达园区',outing:o,park:i};
          if(part.includes(name))featured.unshift(row);else featured.push(row);
        }
      });
    }
    const local=stops(B.district).filter(d=>d.n.includes(q)).map(d=>({...d,t:B.district===ctx.firstSchool?'校内':'园内'}));
    const r = local.concat(directory.search(q),featured,SEARCH.concat(energySearch,taskSearch).filter(o => o.n.includes(q)).sort((a, b) => (a.n.startsWith(q) ? 0 : 1) - (b.n.startsWith(q) ? 0 : 1) || a.rk - b.rk || a.n.length - b.n.length)).slice(0, /球场|运动|体育场/.test(q)?22:10);
    if (!r.length) {resEl.innerHTML = '<div><span>没有找到</span></div>'; resEl.style.display = 'block'; return;}
    for (const o of r) {
      const d = document.createElement('div'); d.innerHTML = `<span></span><i></i>`; d.querySelector('span').textContent = o.n; d.querySelector('i').textContent = o.t;
      const art=o.hyper?marketCover(o.hyper):o.site?siteArt(o.site):o.outing?siteArt(o.outing):ctx.guidePic?.(o.n);
      if(art){const im=new Image();im.src=art;im.alt='';d.prepend(im);d.classList.add('illustrated')}
      else {
        const im=new Image();im.alt='';im.className='categoryGlyph';
        const kind=Object.keys(CAT).find(key=>CAT[key].t===o.t);
        im.src=mapSymbol(kind)||iconURL(o.task?'task':'map');
        d.prepend(im);d.classList.add('illustrated')
      }
      d.addEventListener('click', () => {
        resEl.style.display='none';inp.blur();
        if(o.site){showSite(o.site);return;}
        if(o.hyper){closeBig();ctx.hypermarket.open(o.hyper);return;}
        if(o.cat==='inside'){showInside(o);return;}
        if(o.outing){showOuting(o.outing,o.park);return;}
        if(B.district)mapScope(null);
        B.cx = o.x; B.cz = o.z; B.mpp = Math.min(B.mpp, o.t === '道路' ? 2 : 1); resEl.style.display = 'none'; inp.blur(); if(o.task)showTask(o.task);else showCard(o.x, o.z, o.n, `${o.t} · ${dist(o.x, o.z)}`);});
      resEl.appendChild(d);
    }
    resEl.style.display = 'block';
  });
  // 比例尺：挑一个整数长度，大概 60~120 像素
  function drawScale() {
    const steps = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
    let L = steps[0]; for (const s of steps) if (s / B.mpp <= 120) L = s;
    bscale.textContent = L >= 1000 ? `${L / 1000} 公里` : `${L} 米`; bbar.style.width = (L / B.mpp) + 'px';
  }
  let bt = 0;
  function drawBig(dt) {
    if(B.district&&here(ctx)!==B.district)mapScope(here(ctx));
    bt -= dt;
    if (!B.dirty && bt > 0) return;
    bt = .25; B.dirty = false;
    const d = Math.min(2, devicePixelRatio || 1), Wc = Math.round(bcv.clientWidth * d), Hc = Math.round(bcv.clientHeight * d);
    if (!Wc || !Hc) return;
    if (bcv.width !== Wc || bcv.height !== Hc) {bcv.width = Wc; bcv.height = Hc;}
    B.placed = render(bg, Wc, Hc, {cx: B.cx, cz: B.cz, mpp: B.mpp / d, rot: 0, ox: Wc / 2, oy: Hc / 2}, d, {me:!B.district&&here(ctx)?null:me, big: true, maxLab: 400, maxRoad: 120, rkCap: 4, pin: B.pin});
    drawScale(); placeCard();
  }

  return {
    search: SEARCH, get big() {return B.on;},
    open: openBig, close: closeBig, B,
    update(dt, x, z, heading, mode, speed, height) {
      me.x = x; me.z = z; me.h = heading; lastMode = mode;
      if (B.on) {drawBig(dt); return;}
      t -= dt; stillT -= dt; if (t > 0) return; t = OLDMINI ? .08 : .1;   // 地编 12-18：每秒 10 次就够；下面挪动、转头不到 1 像素也算没动（?oldmini 退回）
      // 站着没动、没转头：半秒重画一次就够（上面的公交、任务点还会变）
      const key = OLDMINI ? [x.toFixed(1), z.toFixed(1), heading.toFixed(2), mode, speed.toFixed(1), Math.round(height), ctx.nav?.route?.length || 0, ctx.mapMarks?.length || 0].join() : [Math.round(x / pxM), Math.round(z / pxM), Math.round(heading * pxR), mode, Math.round(speed), Math.round(height), ctx.nav?.route?.length || 0, ctx.mapMarks?.length || 0].join(); if (key === still && stillT > 0 && !ctx._old4) return; still = key; stillT = .5;
      drawSmall(x, z, heading, mode, speed, height);
    },
  };
}

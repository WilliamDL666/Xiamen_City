import {catalogOn,kindName,shopSample} from './mall_catalog.js?v=1012';
import {shopArt,mini} from './scene_icons.js?v=1012';
import {compact} from './travel_hud.js?v=1012';
// 设计依据：厦门玩具城市现有电脑端米白/墨线界面；原生JS、DOM浮层，不增加音效或新玩法。
// 店名和门位只读现有数据；本模块只负责附近列表与落脚，不触发购买、营业或游戏完成。
const RADIUS = 180, DENSE = 3, PAGE = 5, INTERVAL = .5;
const FOOD = new Set(['food', 'cafe', 'burger', 'seafood', 'bbq', 'hotpot', 'tea', 'nw', 'restaurant', 'fast_food', 'drink','cake','noodle','ice_cream', 'bar', 'pub', 'food_court']);
const PLAY = new Set(['kids', 'cinema', 'arcade', 'karaoke_box', 'amusement_arcade', 'toy']);
const POI_KIND = new Set(['shop', 'pharmacy', ...FOOD, ...PLAY]);
export const nearbyKind = kind => FOOD.has(kind) ? '吃' : PLAY.has(kind) ? '玩' : '买';
const finite = p => p && [p.x, p.z, p.y, p.yaw].every(Number.isFinite);
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y);
const hosts = ctx => [['mixc', '万象城', ctx.mixcIn], ['sm1', 'SM一期', ctx.smIn], ['sm2', 'SM二期', ctx.sm2In], ['shimao', '世茂广场', ctx.MALL]];
const point = (h, x, z, y, nx, nz) => {const [wx, wz] = h.toW(x, z), [ax, az] = h.toW(x + nx, z + nz); return {x: wx, z: wz, y: h.Y0 + y, yaw: Math.atan2(ax - wx, az - wz)};};
export function mallShopEntries(ctx) {
  const out = [];
  for (const [zone, area, h] of hosts(ctx)) {
    if (!h) continue;
    const seen = new Set();
    for (const w of h.WALK || []) {
      const s = w.spec; if (!s || seen.has(s.id)) continue; seen.add(s.id);
      const p = point(h, w.mx + w.nx * 1.2, w.mz + w.nz * 1.2, h.LV[w.k], -w.nx, -w.nz);
      if (finite(p)) out.push({...p, id: zone + ':' + s.id, name: s.name, kind:s.kind, type: nearbyKind(s.kind), zone, area, floor: w.k, floorName: (zone === 'sm1' ? ['B1', 'L1', 'L2', 'L3'][w.k] : 'L' + (w.k + 1)), source: '商场门位', host: h});
    }
    // SM二期餐厅公开了真实门面坐标F；售票/抓娃娃等柜台区域不冒充店门。
    for (const s of h.act?.spots || []) {
      if (seen.has(s.shop.id) || s.v0 !== -1.2) continue; seen.add(s.shop.id);
      const F = s.F, k = h.LV.findIndex(y => Math.abs(y - s.y) < .4), p = point(h, F.ox - F.nx * 1.2, F.oz - F.nz * 1.2, s.y, F.nx, F.nz);
      if (finite(p)) out.push({...p, id: zone + ':' + s.shop.id, name: s.shop.name, kind:s.shop.kind||s.menu, type: nearbyKind(s.shop.kind), zone, area, floor: k, floorName: zone==='sm1'?['B1','L1','L2','L3'][k]:'L' + (k + 1), source: '商场门位', host: h});
    }
  }
  return out;
}
function segment(x, z, a, b) {const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz; if (!l) return null; const t = Math.max(.1, Math.min(.9, ((x - a[0]) * dx + (z - a[1]) * dz) / l)); return [a[0] + dx * t, a[1] + dz * t];}
function frontages(ctx, P) {
  const out = [];
  for (const c of ctx.city?.chunks || []) {
    if (!c.d || Math.abs(c.cx - P.x) > 500 || Math.abs(c.cz - P.z) > 500) continue;
    for (const b of c.d.b || []) {
      if (!b.f?.length || b.h < 6.5) continue;
      const cx = b.p.reduce((n, q) => n + q[0], 0) / b.p.length, cz = b.p.reduce((n, q) => n + q[1], 0) / b.p.length;
      for (const k of b.f) {const a = b.p[k], d = b.p[(k + 1) % b.p.length], dx = d[0] - a[0], dz = d[1] - a[1], L = Math.hypot(dx, dz); if (L < 2) continue;
        let nx = -dz / L, nz = dx / L; if (((a[0] + d[0]) / 2 - cx) * nx + ((a[1] + d[1]) / 2 - cz) * nz < 0) {nx = -nx; nz = -nz;} out.push({a, b: d, nx, nz});}
    }
  }
  return out;
}
export function outdoorShopEntries(ctx, P) {
  const out = [], add = (id, name, type, p, area, source) => {if (finite(p) && !ctx.blocked?.(p.x, p.z, p.y)) out.push({...p, id, name, type, area, zone: 'street', floorName: '街边', source});};
  for (const s of ctx.stalls || []) {const r = s.root?.position, yaw = r ? Math.atan2(r.x - s.x, r.z - s.z) : 0; add(s.key, s.name, s.kind === 0 ? '吃' : '买', {...s, y: ctx.ground(s.x, s.z), yaw}, s.where, '现有摊位');}
  for (const key of ['yuehua', 'milktea']) {const s = ctx.workShops?.[key]; if (s?.door) add('work:' + key, s.name, '吃', s.door, s.addr, '现有店门');}
  for (const s of ctx.market?.stalls || []) add('market:' + s.id, s.n, '买', s, '八市 · ' + s.street, '八市摊位');
  const n = ctx.workShops?.nightmarket; if (n?.counter) {const p = n.queue?.[0] || n.counter; add('night:bbq', n.shop || '阿海烧烤', '吃', {...p, yaw: Math.atan2(n.counter.x - p.x, n.counter.z - p.z)}, '曾厝垵', '现有夜市顾客位');}
  const faces = frontages(ctx, P);
  for (const [x, z, name, kind] of ctx.POI || []) {
    if (!POI_KIND.has(kind) || !name || Math.hypot(x - P.x, z - P.z) > RADIUS + 40) continue;
    // 不给同一店的OSM点和已建好门位各列一项。
    if (out.some(s => s.name === name && Math.hypot(s.x - x, s.z - z) < 65)) continue;
    let best = null, bd = 40;
    for (const f of faces) {const q = segment(x, z, f.a, f.b); if (!q) continue; const d = Math.hypot(x - q[0], z - q[1]); if (d >= bd) continue;
      const p = {x: q[0] + f.nx * 1.6, z: q[1] + f.nz * 1.6, yaw: Math.atan2(-f.nx, -f.nz)}; p.y = ctx.ground(p.x, p.z);
      if (!Number.isFinite(p.y) || p.y < 0 || ctx.blocked?.(p.x, p.z, p.y)) continue; best = p; bd = d;}
    if (best) add('poi:' + name + ':' + x + ':' + z, name, nearbyKind(kind), best, '附近街区', 'POI与已建门面');
  }
  return out;
}
export function nearbyShopList(ctx) {
  const P = ctx.__P; if (!P || ![P.x, P.y, P.z].every(Number.isFinite)) return {zone: '', area: '', items: []};
  for (const [zone, area, h] of hosts(ctx)) {if (!h) continue; const y = h.surface(P.x, P.z, P.y); if (y == null || Math.abs(P.y - y) > 1.2) continue;
    return {zone, area, items: mallShopEntries(ctx).filter(s => s.zone === zone).map(s => ({...s, distance: distance(P, s)})).sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id))};}
  if (Math.abs(P.y - ctx.ground(P.x, P.z)) > 2) return {zone: '', area: '', items: []};
  const items = outdoorShopEntries(ctx, P).map(s => ({...s, distance: distance(P, s)})).filter(s => s.distance <= RADIUS && Math.abs(s.y - P.y) < 12).sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id));
  const zsl = (ctx.W?.zsl || []).some((a, i, l) => {if (!l[i + 1]) return false; const q = segment(P.x, P.z, a, l[i + 1]); return q && Math.hypot(q[0] - P.x, q[1] - P.z) < 65;});
  const area = items.some(s => /^八市/.test(s.area) && s.distance < 80) ? '八市' : zsl ? '中山路' : items.some(s => s.area === '曾厝垵' && s.distance < 150) ? '曾厝垵' : '附近街区';
  // 曾厝垵的装饰小摊只公开总数，不能编造每摊店名；已有真柜台也应在该商圈显示。
  const show = items.length >= DENSE || (area === '曾厝垵' && items.length > 0);
  return {zone: show ? 'street' : '', area, items: show ? items : []};
}
export function nearbyShopBusy(ctx) {
  if (ctx.getMode?.() !== 'walk' || ctx.cutscene || ctx.phoneUI?.open || ctx.ticketUI?.isOpen || ctx.cruiseRide?.bookingBusy() || ctx.photo?.on || ctx.work?.cur() || ctx.sport?.busy() || ctx.fishing?.busy() || ctx.fishCook?.busy() || ctx.flight?.busy() || ctx.ferrisRide?.busy() || ctx.sea?.busy() || ctx.myboat?.busy()) return true;
  if (ctx.cruiseRide?.state().onboard || ctx.metroRide?.R?.aboard || Object.values(ctx.mallAct || {}).some(a => a.busy())) return true;
  if (['penthouse', 'mallMore', 'towerA', 'cruiseTerm'].some(k => {const s = ctx[k]?.state?.(); return s && (s.st || s.sit || s.fx || s.menu || s.game || s.film != null);})) return true;
  if (document.body.classList.contains('xhold') || document.body.classList.contains('xscene')) return true;
  return ['tpCard', 'xplay', 'xplask', 'gphone', 'gshop', 'bigmap'].some(id => !!document.getElementById(id)?.getClientRects().length);
}
export function arriveNearbyShop(ctx, id) {
  if (nearbyShopBusy(ctx)) return false;
  const s = nearbyShopList(ctx).items.find(s => s.id === id); if (!s || !finite(s) || ctx.blocked?.(s.x, s.z, s.y)) {ctx.toast?.('暂时无法到达这家店门口', '请换一家或走近一点'); return false;}
  const P = ctx.__P; ctx._skipAutoHome = true; Object.assign(P, {x: s.x, z: s.z, y: s.y, yaw: s.yaw, pitch: 0, vy: 0, air: false, jT: 0, land: 0});
  ctx.toast?.('已到 ' + s.name + ' 门口', s.floorName + ' · 自行进店交互'); return true;
}
export function makeNearbyShops(ctx) {
  const style = document.createElement('style'); style.textContent = `
    #nearbyShops{position:fixed;left:16px;top:76px;width:248px;max-width:calc(100vw - 32px);z-index:6;padding:12px;box-sizing:border-box;font-size:13px}
    #nearbyShops[hidden]{display:none!important}#nearbyShops *{box-sizing:border-box}#nearbyShops header{display:flex;align-items:center;justify-content:space-between;gap:8px}
    #nearbyShops h2{font-size:17px;margin:0}#nearbyShops small{display:block;color:var(--ui-dim);font-size:11px;margin:4px 0 10px}
    #nearbyShops button{font:inherit;color:var(--ui-ink);cursor:pointer;border:2px solid var(--ui-rim);border-radius:10px;background:var(--ui-hi);box-shadow:0 3px 0 var(--ui-rim);min-height:40px;touch-action:manipulation}
    #nearbyShops button:hover{background:var(--ui-cream2)}#nearbyShops button:active{transform:translateY(3px);box-shadow:none}#nearbyShops button:focus-visible{outline:3px solid var(--ui-mint);outline-offset:3px}
    #nearbyShops .ns-toggle{width:40px;flex:none}#nearbyShops .ns-list{display:grid;gap:9px;list-style:none;margin:0;padding:0}#nearbyShops .ns-go{display:grid;grid-template-columns:24px minmax(0,1fr) 42px;align-items:center;gap:7px;text-align:left;width:100%;min-height:50px;padding:6px 8px}
    #nearbyShops .ns-name{overflow-wrap:anywhere;line-height:1.4;font-weight:800}#nearbyShops .ns-name em{display:block;font-size:10px;font-style:normal;font-weight:500;color:var(--ui-dim)}#nearbyShops .ns-type{font-weight:900;color:var(--ui-ink)}#nearbyShops .ns-distance{font-size:11px;text-align:right;font-variant-numeric:tabular-nums}
    #nearbyShops footer{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:12px;font-size:11px}#nearbyShops footer button{padding:4px 9px}#nearbyShops button:disabled{opacity:.45;cursor:default;box-shadow:none}
    @media(max-height:680px){#nearbyShops{top:66px;padding:9px}#nearbyShops .ns-list{gap:7px}#nearbyShops .ns-go{min-height:42px;padding:4px 7px}#nearbyShops small{margin-bottom:7px}}
  `; document.head.appendChild(style);
  const el = document.createElement('aside'); el.id = 'nearbyShops'; el.className = 'panel'; el.hidden = true; el.setAttribute('aria-label', '附近店铺');
  el.innerHTML = '<header><h2>附近店铺</h2><button class="ns-toggle" aria-expanded="true" aria-label="收起附近店铺">−</button></header><div class="ns-body"><small class="ns-area"></small><ul class="ns-list"></ul><footer><button class="ns-prev" aria-label="上一页店铺">‹</button><span class="ns-page"></span><button class="ns-next" aria-label="下一页店铺">›</button></footer></div>'; document.body.appendChild(el);
  if(compact){
    el.querySelector('.ns-toggle').setAttribute('aria-expanded','false');
    el.querySelector('.ns-toggle').setAttribute('aria-label','展开附近店铺');
    el.querySelector('.ns-toggle').textContent='+';
  }
  let filter='';
  const tabs=document.createElement('div');tabs.className='ns-picks';
  if(catalogOn){
    style.textContent+=`
      #nearbyShops.mall-list{width:258px;max-height:calc(100dvh - 180px);overflow-y:auto;scrollbar-width:thin}
      #nearbyShops.mall-list .ns-area{margin:3px 0 7px}
      #nearbyShops.mall-list .ns-go{grid-template-columns:38px minmax(0,1fr) 41px;padding:4px 7px;min-height:52px;gap:7px}
      #nearbyShops.mall-list .ns-type{display:grid;place-items:center;border-radius:9px;background:#fff0d8;height:37px}
      #nearbyShops.mall-list .ns-name em{font-size:11px;line-height:1.35}
      #nearbyShops.mall-list .ns-distance{color:var(--ui-ink);font-weight:800}
      #nearbyShops .ns-picks:not([hidden]){display:flex;gap:4px;margin:4px 0 11px}
      #nearbyShops .ns-picks button{flex:1;min-height:33px;white-space:nowrap;font-size:12px;padding:1px;font-weight:700}
      #nearbyShops .ns-picks button[aria-pressed="true"]{color:#fff;background:#ae4c19;border-color:#984015;box-shadow:0 2px #863511}
      @media(max-width:680px){#nearbyShops.mall-list:has([aria-expanded="false"]){width:184px;padding:7px}
      #nearbyShops.mall-list:has([aria-expanded="false"]) .ns-body{display:none}}
      @media(max-height:450px){#nearbyShops.mall-list{top:42px;max-height:calc(100dvh - 110px)}}
    `;
    for(const [k,name] of [['','全部'],['吃','餐饮'],['买','购物'],['玩','娱乐']]){
      const b=document.createElement('button');b.dataset.kind=k;b.textContent=name;tabs.appendChild(b);
      b.onclick=()=>{filter=k;page=0;render();};
    }
    el.querySelector('.ns-area').after(tabs);
  }
  let page = 0, zone = '', collapsed = compact, signature = '', timer = 0, snapshot = {items: []};
  const list = el.querySelector('.ns-list'), toggle = el.querySelector('.ns-toggle');
  function render() {
    const mall=catalogOn&&snapshot.zone&&snapshot.zone!=='street';
    el.classList.toggle('mall-list',!!mall);
    tabs.hidden=!mall||(compact&&collapsed);
    const chosen=mall&&filter&&!tabs.hidden?filter:'';
    const filtered=chosen?snapshot.items.filter(s=>s.type===chosen):snapshot.items;
    for(const b of tabs.children){
      b.setAttribute('aria-pressed',String(b.dataset.kind===chosen));
      b.disabled=!!b.dataset.kind&&!snapshot.items.some(s=>s.type===b.dataset.kind);
    }
    const pages = Math.max(1, Math.ceil(filtered.length / PAGE)); page = Math.min(page, pages - 1);
    el.querySelector('.ns-area').textContent = snapshot.area + (mall?' · '+snapshot.items.length+' 家店 · N 选店':' · 距离从近到远 · N 选择店铺');
    el.querySelector('.ns-page').textContent = (page + 1) + ' / ' + pages + ' · 共' + filtered.length + '家';
    el.querySelector('.ns-prev').disabled = page === 0; el.querySelector('.ns-next').disabled = page === pages - 1;
    el.querySelector('footer').style.display=compact && collapsed?'none':'';
    const rows = compact && collapsed ? snapshot.items.slice(0,2) : filtered.slice(page * PAGE, (page + 1) * PAGE), key = rows.map(s => s.id).join('|');
    if (key !== signature) {signature = key; list.replaceChildren(...rows.map(s => {const li = document.createElement('li'), b = document.createElement('button'); b.className = 'ns-go'; b.dataset.shop = s.id;
      b.innerHTML = '<span class="ns-type"></span><span class="ns-name"><span></span><em></em></span><span class="ns-distance"></span>'; const category = b.querySelector('.ns-type'); category.title=s.type;category.innerHTML=mall?mini(shopSample(s.kind,s.type),34):mini(shopArt(s.kind,s.type),24);if(!category.firstChild)category.textContent=s.type; b.querySelector('.ns-name>span').textContent = s.name; b.querySelector('em').textContent = s.floorName+(mall?' · '+kindName(s):''); b.setAttribute('aria-label', '到' + s.name + '门口'); li.appendChild(b); return li;}));}
    rows.forEach((s, i) => {list.children[i].querySelector('.ns-distance').textContent = Math.round(s.distance) + '米';});
  }
  toggle.addEventListener('click', () => {collapsed = !collapsed; if(compact){page=0;render();}else el.querySelector('.ns-body').hidden = collapsed; toggle.textContent = collapsed ? '+' : '−'; toggle.setAttribute('aria-expanded', String(!collapsed)); toggle.setAttribute('aria-label', (collapsed ? '展开' : '收起') + '附近店铺');});
  el.querySelector('.ns-prev').addEventListener('click', () => {page = Math.max(0, page - 1); render();}); el.querySelector('.ns-next').addEventListener('click', () => {page++; render();});
  list.addEventListener('click', e => {const b = e.target.closest('button[data-shop]'); if (!b) return; if (arriveNearbyShop(ctx, b.dataset.shop)) {snapshot = nearbyShopList(ctx); render();}});
  el.addEventListener('keydown', e => {if (e.code === 'Escape') {if (!collapsed) toggle.click(); e.preventDefault(); e.stopImmediatePropagation();}
    else if (['ArrowUp', 'ArrowDown'].includes(e.code)) {const buttons = [...el.querySelectorAll('button:not(:disabled)')].filter(b => b.getClientRects().length), i = buttons.indexOf(document.activeElement); buttons[(i + (e.code === 'ArrowDown' ? 1 : buttons.length - 1)) % buttons.length]?.focus(); e.preventDefault(); e.stopImmediatePropagation();}
    else if (['Space', 'Enter', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.stopPropagation();});
  addEventListener('keydown', e => {if (e.code !== 'KeyN' || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || el.hidden || nearbyShopBusy(ctx)) return;
    document.exitPointerLock?.(); if (collapsed) toggle.click(); (list.querySelector('button') || toggle).focus(); e.preventDefault(); e.stopImmediatePropagation();}, true);
  (ctx.onFrame = ctx.onFrame || []).push(dt => {timer -= dt || 0; if (timer > 0) return; timer = INTERVAL;
    if (nearbyShopBusy(ctx)) {el.hidden = true; return;} snapshot = nearbyShopList(ctx); el.hidden = !snapshot.items.length; if (el.hidden) {zone = ''; return;}
    if (zone !== snapshot.zone) {zone = snapshot.zone; page = 0; filter='';} render();});
  return ctx.nearbyShops = {list: () => nearbyShopList(ctx), go: id => arriveNearbyShop(ctx, id)};
}

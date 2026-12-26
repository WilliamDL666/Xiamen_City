// ---------- 改车：网购改装件 → 车库里给自己的车装上 / 卸下（玩法设计 2026-12-05，总策划第三期第 3 批 ⑤）----------
// 装车：生图建模 v2/carmod.js（applyMod(car, {paint, wheel, sticker, spoiler}) / canMod / current；警车、出租车不让改；越野车、皮卡、厢式货车不装尾翼）
// 商品：shop_items.json 的 car 8 样（车漆 4、轮毂 2、白鹭车贴、碳纤尾翼）。网购下单（life.js onBuy）→ 进车库的「改装件」（一件一个，按件数记）。
// 车库面板（garage.js，C 键）最下面一节「改装件 · 当前这台车」：四个位置各显示装着什么（卸下）、手里有哪些能装（装上；换下来的回到改装件里）。
// 存档 xm.mycar = {parts: {id: 件数}, cars: {车型 id: {paint, wheel, sticker, spoiler}}}；换车（garage.js 发 vehicle_use）以后按存档 applyMod 一次。
// 对外：ctx.carmodUI = {html(车型 id), click(动作, 车型 id), addPart(id, n), state()}
import {applyMod, canMod} from './carmod.js?v=1012';

import {parts,stock,fit,stats} from './vehicle_tune.js?v=1012';
export async function makeMyCar(ctx) {
  const DATA = await fetch('./data/content/shop_items.json?v=1012').then(r => r.json()).catch(() => null);
  const ITEMS = {}; for (const o of (DATA && DATA.car) || []) ITEMS[o.id] = o;
  const SLOT = parts;
  const LS = 'xm.mycar', S = (() => {try {return Object.assign({parts: {}, cars: {}}, JSON.parse(localStorage.getItem(LS)) || {});} catch (e) {return {parts: {}, cars: {}};}})();
  const save = () => {try {localStorage.setItem(LS, JSON.stringify(S));} catch (e) {}};
  const emit = (e, v) => {try {ctx.emit && ctx.emit(e, v);} catch (err) {}};
  const GA = () => ctx.garage;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const name = id => (ITEMS[id] && ITEMS[id].n) || id;

  // ---- 把存档里这台车的改装装到模型上（车库 model(id) 有缓存，开着的、停着的都是这一个模型）----
  async function apply(id) {
    const g = GA(); if (!g || !g.byId) return; const c = g.byId(id); if (!c || c.bike) return;
    const m = await g.model(id).catch(() => null); if (!m) return;
    const want = {...stock,...S.cars[id]};
    try {await applyMod(m, want);} catch (e) {console.warn('改车', id, e);}
  }
  if (ctx.on) ctx.on('vehicle_use', id => apply(id));
  setTimeout(() => {const g = GA(); if (g && g.G) apply(g.G.cur);}, 1500);   // 开局 garage 已经 equip 过当前车（那时这里还没加载）

  // ---- 车库面板里的一节 ----
  function status(id) {   // → {ok, why, slots: [可改的位置]}
    const g = GA(), c = g && g.byId(id); if (!c) return {ok: false, why: '还没选车'};
    if (c.bike) return {ok: false, why: '电动车不能改装'};
    const k = canMod({group: {userData: {carId: c.glb}}, src: 'cars:' + (c.glb || c.id)});
    if (!k.ok) return {ok: false, why: k.why || '这台车不让改'};
    let slots = SLOT.map(s => s[0]); if (c.moto) slots = ['paint', 'wheel']; else if (!k.spoiler || c.id === 'van') slots = slots.filter(s => s !== 'spoiler');   // 厢式货车太高，carmod.js 也不装尾翼
    return {ok: true, slots:slots.filter(a=>!fit(c,a))};
  }
  const haveFor = slot => Object.keys(S.parts).filter(id => S.parts[id] > 0 && ITEMS[id] && ITEMS[id].slot === slot);
  function html(id) {
    const g = GA(), c = g && g.byId(id); if (!c) return '';
    const st = status(id), cur = S.cars[id] || {}, total = Object.values(S.parts).reduce((a, n) => a + n, 0);
    let h = `<div style="display:flex;align-items:flex-end;justify-content:space-between;margin:16px 2px 8px"><div><div class="tip">改装件 · 现在这台：${esc(c.n)}</div><div style="font-size:17px;font-weight:900">🔧 装上 / 卸下</div></div><span class="tip">手里 ${total} 件</span></div>`;   // 不用 .hd（车库面板里 .hd 钉在顶上）
    if (!st.ok) return h + `<div class="tip">${esc(st.why)}。改装件在手机「网购」的改车页买，送到车库</div>`;
    h += '<div class="grid">';
    for (const [slot, sn] of SLOT) {if (!st.slots.includes(slot)||!cur[slot]&&!haveFor(slot).length&&!['paint','wheel','sticker','spoiler'].includes(slot)) continue;
      const on = cur[slot], have = haveFor(slot);
      h += `<div class="cv"><div class="nm">${sn}</div><div class="sb">${on ? '装着：' + esc(name(on)) : '原厂'}</div><div class="ft" style="flex-wrap:wrap;gap:6px">
${on ? `<button class="b g" data-cm="off:${slot}">卸下</button>` : ''}${have.map(p => `<button class="b" data-cm="on:${p}">装${esc(name(p))}${S.parts[p] > 1 ? ' ×' + S.parts[p] : ''}</button>`).join('')}${!on && !have.length ? '<span class="tip">网购里买</span>' : ''}</div></div>`;}
    return h + '</div>';
  }
  async function click(act, id) {
    const [k, a] = act.split(':'), st = status(id); if (!st.ok) return st.why;
    const cur = S.cars[id] = S.cars[id] || {};
    if (k === 'on') {const it = ITEMS[a]; if (!it || !(S.parts[a] > 0)) return '这件已经用完了'; if (!st.slots.includes(it.slot)) return `这台车不装${name(a)}`;
      const old = cur[it.slot]; if (old) S.parts[old] = (S.parts[old] || 0) + 1;   // 换下来的回到改装件
      S.parts[a]--; cur[it.slot] = a; save(); await apply(id); emit('carmod', {id, slot: it.slot, part: a}); emitCount();
      return `${name(a)} 装上了`;}
    if (k === 'off') {const old = cur[a]; if (!old) return ''; S.parts[old] = (S.parts[old] || 0) + 1; cur[a] = null; save(); await apply(id); return `${name(old)} 卸下来了，放回改装件`;}
    return '';
  }
  // 成就用：装着改装件的位置一共几个（所有车加起来）、有没有一台四样装满
  function emitCount() {let n = 0, full = false; for (const id in S.cars) {const c = S.cars[id], k = SLOT.filter(([s]) => c[s]).length; n += k; if (['paint','wheel','sticker','spoiler'].every(a=>c[a])) full = true;} emit('carmod_count', n); if (full) emit('carmod_full', 1);}
  function addPart(id, n = 1) {if (!ITEMS[id]) return false; S.parts[id] = (S.parts[id] || 0) + n; save(); return true;}
  let visible=false;
  const can=(id,p)=>ITEMS[p]?fit(GA()?.byId(id),ITEMS[p].slot):'配件尚未上架';
  const prices=(id,draft)=>{
    const old=S.cars[id]||{},buy=[],swap=[];
    for(const [slot]of SLOT){
      const p=draft[slot]||null;
      if(p===(old[slot]||null))continue;
      swap.push(slot);
      if(p&&!S.parts[p])buy.push(p);
    }
    return {swap,buy,cost:buy.reduce((t,p)=>t+ITEMS[p].p,0)};
  };
  let pending=false;
  async function install(id,draft,quote){
    if(pending||!GA().G.owned.includes(id))return '请先在车库买下这台车';
    if(!status(id).ok)return status(id).why;
    const {swap,buy,cost}=prices(id,draft);
    for(const slot of swap){
      const p=draft[slot];
      if(p&&(can(id,p)||ITEMS[p]?.slot!==slot))return '该车型不适用此配件';
    }
    if(cost!==quote)return '价格变动，请重新确认';
    pending=true;
    const orig={...stock,...S.cars[id]};
    let m;
    try{
      m=await GA().model(id);
      const applied=await applyMod(m,draft);
      if(swap.some(s=>draft[s]&&applied[s]!==draft[s])){await applyMod(m,orig);return '实车没有可用安装位，未扣款';}
      if(cost&&!ctx.wallet.spend(cost,'鹭岛车坊 · 配件 '+buy.length+' 件')){await applyMod(m,orig);return '余额不足，未安装';}
      for(const s of swap){
        if(orig[s])S.parts[orig[s]]=(S.parts[orig[s]]||0)+1;
        const p=draft[s];
        if(p&&!buy.includes(p))S.parts[p]--;
      }
      S.cars[id]={...draft};save();emitCount();
      for(const slot of swap)if(draft[slot])emit('carmod',{id,slot,part:draft[slot]});
      GA().refresh();if(ctx.phoneUI?.open)ctx.phoneUI.render();
      return true;
    }catch(e){
      console.warn('车坊安装',e);
      if(m)await applyMod(m,orig).catch(()=>{});
      return '配件资源载入异常，请重试';
    }finally{pending=false;}
  }
  async function open(id=GA().G.cur,item){
    if(visible||ctx.islandStudio||ctx.cityRace?.active||ctx.cutscene)return;
    if(Math.abs(ctx.drive.S.v)>1.2&&ctx.getMode()==='drive'){ctx.toast('请先停车再试装');return;}
    visible=true;
    try{
      const {workshop}=await import('./car_workshop.js?v=1012');
      if(ctx.islandStudio){visible=false;return;}
      await workshop(ctx,{id,item,ITEMS,S,prices,install,save,close:()=>{visible=false;GA().refresh();if(ctx.phoneUI?.open)ctx.phoneUI.render()}});
    }catch(e){visible=false;console.error(e);ctx.toast('车坊加载失败');}
  }
  return ctx.carmodUI = {html,click,addPart,apply,open,can,get visible(){return visible},
    stats:id=>stats(GA().byId(id),S.cars[id]),state:()=>JSON.parse(JSON.stringify(S))};
}

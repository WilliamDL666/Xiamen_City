import {mallTable} from './mall_tables.js?v=1012';
import {mealStats} from './living_core.js?v=1012';
import {finishWindows} from './mall_windows.js?v=1012';
import {catalogOn, installCatalog, productPicture} from './mall_catalog.js?v=1012';
import {audioOut} from './sound_desk.js?v=1012';
import {shopArt,mini} from './scene_icons.js?v=1012';
import {itemArt,itemPic} from './item_art.js?v=1012';
// ---------- 商场店里能交互（生图建模 2026-12-10，总策划转用户：「商场里的影城，电玩城，餐厅什么的都需要可以交互的」）----------
// 范围：万象城、SM 一期、SM 二期所有能走进去的店。宿主（mixc_in.js / sm_in.js / sm2_in.js）把店的位置交过来，这里统一做：
//   · 门口和店里的提示「按 E · 点餐 / 买票 / 买币 / 抓娃娃 / 逛逛」，按 E 弹出这家店的面板（和电梯楼层面板同一套 .xmgate 样式，数字键或点按钮）
//   · 餐厅：每家 4～6 样真实菜品和价格，走 ctx.game.consume 扣钱、回体力（发 'eat'，food3d 有模型的菜摆上桌）；没有模型的菜这里自己摆一份在面前桌上，吃完慢慢缩没
//     烤肉店每张桌的烤盘上肉片滋滋冒烟、火锅店锅里冒热气（宿主传 fx），离得近有滋滋声
//   · 影城：售票台选场次（media.js 里开放授权的真短片，三部），进影厅按 E 坐下 → 镜头对着大银幕放一段（最长 60 秒，空格 / Esc 跳过），看完回体力；爆米花柜台买爆米花、可乐
//   · 电玩城（卡通尼）：前台买游戏币（存 xm.mall.coins）；抓娃娃机是真能玩的小游戏（← → 移爪、空格下爪），抓到的娃娃进背包（家里置物架能摆）；
//     街机挂 pcgame.js 的「环岛路狂飙」赛车
//   · 商店：服装、运动店买了当场穿上（ctx.wear.set）并进背包；周大福首饰、超市零食日用品进背包（能吃的直接走 food）
// 宿主坐标：spots 全在宿主本地坐标（toW 换到世界），y 是本地楼面高度；F = {ox, oz, tx, tz, nx, nz}，n 朝店里，店的范围 u ∈ [u0, u1]、v ∈ [v0, v1]
// 调试：ctx.mallAct = {list(), run(i)}（qa 用来逐家按一遍）
import {makeRacer} from './pcgame.js?v=1012';
import {makePlayer, filmList} from './media.js?v=1012';

const FONT = '"Microsoft YaHei","PingFang SC","SimHei",sans-serif';
const F_ = (n, p, st, dish, id) => ({n, p, st, dish, kind: 'food', id});
// ---- 菜单（照真实店的常见菜和价格，单位元）----
export const MENUS = {
  bbq: {title: '宫绣 · 韩国烤肉', items: [F_('五花肉', 68, 25, 'meat'), F_('牛舌', 88, 25, 'meat'), F_('雪花牛肉', 128, 35, 'meat'), F_('石锅拌饭', 38, 30, 'rice'), F_('大酱汤', 28, 15, 'soup'), F_('冷面', 32, 20, 'noodle')]},
  hotpot: {title: '二爷饕锅 · 火锅', items: [F_('鸳鸯锅底', 58, 10, 'pot'), F_('鲜毛肚', 52, 20, 'meat'), F_('手切嫩牛肉', 48, 25, 'meat'), F_('虾滑', 38, 20, 'meat'), F_('手擀面', 12, 15, 'noodle'), F_('酸梅汤', 18, 5, 'drink')]},
  hotpot2: {title: '新陶乡 · 火锅', items: [F_('菌汤锅底', 48, 10, 'pot'), F_('肥牛卷', 46, 25, 'meat'), F_('鸭血', 22, 10, 'meat'), F_('腐竹', 18, 10, 'meat'), F_('冬瓜', 12, 8, 'rice')]},
  seafood: {title: '不念·山海肴 · 闽菜海鲜', items: [F_('姜母鸭', 88, 35, 'meat', 'jmy'), F_('海蛎煎', 38, 20, 'fish', 'hlj'), F_('清蒸石斑', 168, 35, 'fish'), F_('土笋冻', 28, 10, 'rice', 'tsd'), F_('沙茶面', 32, 30, 'noodle', 'scm')]},
  tea: {title: '陶陶居 · 粤式点心', items: [F_('虾饺皇', 38, 15, 'dimsum'), F_('叉烧包', 26, 15, 'dimsum'), F_('流沙包', 28, 15, 'dimsum'), F_('豉汁凤爪', 32, 12, 'dimsum'), F_('鲜虾肠粉', 30, 18, 'rice'), F_('菊普茶（茶位）', 18, 5, 'drink')]},
  nw: {title: '西贝莜面村 · 西北菜', items: [F_('莜面窝窝', 39, 25, 'noodle'), F_('牛大骨', 99, 35, 'meat'), F_('黄米凉糕', 29, 12, 'cake'), F_('羊肉串', 49, 20, 'meat'), F_('酸奶', 15, 5, 'drink')]},
  burger: {title: '麦当劳', items: [F_('巨无霸套餐', 38, 35, 'burger'), F_('麦辣鸡腿堡', 22, 25, 'burger'), F_('薯条（中）', 12, 10, 'fries'), F_('麦乐鸡 5 块', 13, 12, 'fries'), F_('可口可乐', 9, 5, 'drink'), F_('麦旋风', 15, 8, 'cake')]},
  food: {title: '闽南小吃', items: [F_('沙茶面', 28, 30, 'noodle', 'scm'), F_('海蛎煎', 32, 20, 'fish', 'hlj'), F_('面线糊', 18, 20, 'noodle', 'mxh'), F_('烧肉粽', 15, 25, 'rice', 'rz'), F_('四果汤', 12, 8, 'drink', 'sgt'), F_('花生汤', 10, 8, 'drink', 'hst')]},
  cafe: {title: '咖啡 · 烘焙', items: [F_('美式咖啡', 25, 8, 'coffee'), F_('拿铁', 30, 10, 'coffee'), F_('可颂', 18, 12, 'cake'), F_('芝士蛋糕', 32, 15, 'cake'), F_('肉松小贝', 16, 12, 'cake')]},
  popcorn: {title: '影城 · 爆米花柜台', items: [F_('焦糖爆米花（大）', 25, 10, 'fries'), F_('可乐（大）', 12, 5, 'drink'), F_('爆米花 + 可乐套餐', 32, 15, 'fries'), F_('热狗', 18, 12, 'burger')]},
  market: {title: '超市', items: [F_('薯片', 9, 6, 'fries'), F_('方便面', 5, 15, 'noodle'), F_('牛奶', 6, 6, 'drink'), F_('矿泉水', 2, 3, 'drink', 'water'), F_('凤梨酥', 28, 8, 'cake', 'fls'), F_('牛轧糖', 25, 6, 'cake', 'nzt'),
    {n: '牙刷', p: 12, kind: 'bag', id: 'mall_toothbrush', d: '日用品'}, {n: '抽纸 3 包', p: 10, kind: 'bag', id: 'mall_tissue', d: '日用品'}, {n: '折叠雨伞', p: 39, kind: 'bag', id: 'mall_umbrella', d: '厦门夏天说下雨就下雨'}]},
  jewel: {title: '周大福', items: [{n: '足金转运珠', p: 388, kind: 'bag', id: 'cft_bead', d: '周大福 · 红绳转运珠'}, {n: '小金猪吊坠', p: 688, kind: 'bag', id: 'cft_pig', d: '周大福 · 足金吊坠'},
    {n: '足金手镯', p: 1888, kind: 'bag', id: 'cft_bangle', d: '周大福 · 古法金手镯'}, {n: '珍珠耳钉', p: 299, kind: 'bag', id: 'cft_pearl', d: '周大福 · 淡水珍珠'}]},
  sport: {title: 'Nike', items: [{n: '跑鞋（白）', p: 699, wear: {shoe: 'sneaker', shoeColor: '#f4f4f2'}}, {n: '跑鞋（黑）', p: 699, wear: {shoe: 'sneaker', shoeColor: '#2b2d31'}},
    {n: '运动背心', p: 249, wear: {top: 'jersey', topColor: '#2b2d31'}}, {n: '运动短裤', p: 199, wear: {bottom: 'sportshorts', bottomColor: '#2b2d31'}}, {n: '连帽卫衣', p: 499, wear: {top: 'hoodie', topColor: '#2b2d31'}}, {n: '鸭舌帽', p: 159, wear: {hat: 'cap', hatColor: '#2b2d31'}}]},
  cloth: {title: '服装', items: [{n: '基础 T 恤（白）', p: 49, wear: {top: 'tee', topColor: '#f4f2ea'}}, {n: '牛津衬衫', p: 149, wear: {top: 'shirt', topColor: '#8fb3d9'}}, {n: 'POLO 衫', p: 129, wear: {top: 'polo', topColor: '#2b3a55'}},
    {n: '直筒牛仔裤', p: 199, wear: {bottom: 'pants', bottomColor: '#3a4a6a'}}, {n: '半身裙', p: 179, wear: {bottom: 'skirt', bottomColor: '#c4ae86'}}, {n: '帆布鞋', p: 129, wear: {shoe: 'canvas', shoeColor: '#f4f2ea'}}]},
  kids: {title: '儿童乐园', items: [{n: '海洋球 + 滑梯 30 分钟', p: 38, kind: 'play', st: 10, mins: 30, msg: '在海洋球池里滚了半小时，开心'}, {n: '蹦床 20 分钟', p: 30, kind: 'play', st: -5, mins: 20, msg: '蹦得满头大汗'}, {n: '旋转木马一圈', p: 15, kind: 'play', st: 5, mins: 5, msg: '叮叮当当转了一圈'}]},
  coin: {title: '卡通尼 · 游戏币', items: [{n: '10 个币', p: 20, coin: 10}, {n: '25 个币', p: 45, coin: 25}, {n: '60 个币（送 5 个）', p: 100, coin: 65}]},
};
// 增补美食街和咖啡店的堂食特选，原商品顺序、售价、任务 id 保持不变。
if(diningOn){
  MENUS.food.items.push(F_('厚切牛排',89,32,'steak'),F_('炙烧三文鱼寿司',39,18,'sushi'));
  MENUS.cafe.items.push(F_('草莓千层蛋糕',32,15,'cake'));
}
const PROMPT = {menu: '点餐', shop: '逛逛', ticket: '买票', film: '坐下看电影', coin: '买游戏币', claw: '抓娃娃', racer: '玩赛车', kids: '玩一会儿'};
const PLUSH = [['小熊', '#c98a5a'], ['兔兔', '#f4c6d6'], ['小恐龙', '#7cc46a'], ['海豚', '#6ab0e8'], ['小黄鸭', '#ffd84a'], ['熊猫', '#f4f4f2']];

let UI = null;   // 全部商场共用一套界面（面板、提示、小游戏浮层）
export const sharedUI = ctx => UI || (UI = makeUI(ctx));   // 房地产（home_flat.js）也用这一套面板、提示
import {dine,diningOn} from './dining.js?v=1012';
import {dressDining,plated} from './retail_food.js?v=1012';
import {storeFittings} from './finish_boutique.js?v=1012';
export function makeMallAct(ctx, o) {
  dressDining(ctx,o);
  finishWindows(ctx,o);
  storeFittings(ctx,o);
  const {THREE: T} = ctx, {toW, toL, Y0} = o, spots = o.spots || [], fxs = o.fx || [];
  const P = () => ctx.__P, walkMode = () => !ctx.getMode || ctx.getMode() === 'walk';
  const ls = (k, d) => {try {const v = localStorage.getItem('xm.mall.' + k); return v === null ? d : JSON.parse(v);} catch (e) {return d;}}, lsSet = (k, v) => {try {localStorage.setItem('xm.mall.' + k, JSON.stringify(v));} catch (e) {}};
  const say = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const game = () => ctx.game;
  const buy = it => {const g = game(); if (!g || !g.consume) return {ok: true}; const r = g.consume(Object.assign({where: o.name}, it)); if (!r.ok) say(r.msg || '买不了'); return r;};
  const pay = (p, n) => buy({n, p}).ok;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const inSpot = (s, lx, lz, yr) => {if (Math.abs(yr - s.y) > (s.dy || 1.6)) return false; const dx = lx - s.F.ox, dz = lz - s.F.oz, u = dx * s.F.tx + dz * s.F.tz, v = dx * s.F.nx + dz * s.F.nz; return u >= s.u0 && u <= s.u1 && v >= s.v0 && v <= s.v1;};
  if (!UI) UI = makeUI(ctx);
  const root = new T.Group(); root.name = 'mall_act_' + (o.id || ''); ctx.scene.add(root);

  // ================= 面板 =================
  function menu(s, title, items, sub = '', serveHere) {
    if(catalogOn && s.menu && (o.catalog || ['sm1','sm2','mixc'].includes(o.id))){
      installCatalog();
      const wallet=ctx.wallet?.money;
      const balance=!Number.isFinite(wallet)||wallet>=99999999?'∞':'¥'+wallet.toLocaleString('zh-CN');
      const seated=diningOn&&s.act==='menu'&&s.menu!=='popcorn'&&!o.catalog;
      const table=seated&&mallTable(ctx,s),here=table&&(serveHere??table.near);
    const tabs=table?'<div class="tableWays"><button data-k="-2" aria-pressed="'+!!here+'">'+table.tableName+' · 入座享用</button><button data-k="-1" aria-pressed="'+!here+'">自己动手 · 料理体验</button></div>':'';
    const cards=items.map((it,i)=>{
        const art=productPicture(s,it);
        const desc=seated?(here?'桌边点餐':'料理体验'):it.wear?'购买并穿戴':it.d;
        return `<button class="st" data-k="${i}"><kbd>${i+1}</kbd><span class="swatch">${art?'<img src="'+esc(art)+'" alt="'+esc(it.n)+'">':''}</span>
          <span class="tx"><b>${esc(it.n)}</b><small>${esc(it.sub||('¥'+it.p+(it.st>0?' · 基础体力 +'+(it.kind==='food'?mealStats(it)[0]:it.st):'')))}</small>${desc?'<em>'+esc(desc)+'</em>':''}</span></button>`;
      }).join('');
      const zone={sm1:'SM 一期',sm2:'SM 二期',mixc:'万象城'}[o.id]||o.name;
      UI.open(`<div class="hd"><h2><i>${mini(MENUS[s.menu]?.art||shopArt(s.shop.kind,'买'),30)}</i>${esc(s.shop.name)}</h2></div>
        <button class="x" aria-label="关闭">✕</button><div class="sub"><b>${zone} · ${items.length} ${seated?'道菜品':'件可选'}</b><span class="mn">余额 ${balance}</span></div>
        ${tabs}<div class="grid">${cards}</div><div class="ft">${seated?'选一道菜入座 · 享用后结账':'点选商品或按数字键购买'}　<kbd>Esc</kbd> 关闭</div>`,
        k=>{
      if(k<0&&table)return menu(s,title,items,sub,k===-2);
      const it=items[k];if(it)(it.act||(()=>order(s,it,here?table:null)))()
    },true);
      return;
    }
    UI.open(`<div class="hd"><h2><i>${mini(MENUS[s.menu]?.art || shopArt(s.menu||s.act),32) || esc(s.icon || '🍽')}</i>${esc(title)}</h2></div><button class="x" title="关闭（Esc）">✕</button><div class="sub"><b>${esc(sub || s.shop.name)}</b><span class="mn">手里 ¥${ctx.wallet ? ctx.wallet.money : '—'}</span></div>
<div class="grid">${items.map((it, k) => `<button class="st" data-k="${k}"><kbd>${k + 1}</kbd>${it.art ? `<img src="${esc(productPicture(s,it))}" alt="" style="width:clamp(34px,5vw,56px);aspect-ratio:1;object-fit:contain;flex:none">` : itemPic(it.id||"",51,it.n)}<span class="tx"><b>${esc(it.n)}</b><small>${esc(it.sub || (it.p ? '¥' + it.p : '免费') + (it.st > 0 ? ' · 基础体力 +' + (it.kind==='food'?mealStats(it)[0]:it.st) : ''))}</small></span></button>`).join('')}</div>
<div class="ft" style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;opacity:.75"><span>点一下或按数字键</span><span><kbd>Esc</kbd> 关闭</span></div>`, k => {const it = items[k]; if (it) (it.act || (() => order(s, it)))();});
  }
  function order(s, it, table) {
    if (it.coin) {if (!pay(it.p, '游戏币 ' + it.coin + ' 个')) return; coins(coins() + it.coin); say(`买了 ${it.coin} 个游戏币`, `现在有 ${coins()} 个币`); UI.close(); return;}
    if (it.wear) {const r = buy({n: it.n, p: it.p, kind: 'bag', id: 'wear_' + s.shop.id + '_' + it.n, d: s.shop.name + ' 买的衣服'}); if (!r.ok) return; ctx.wear && ctx.wear.set(it.wear); say(`买下「${it.n}」，当场穿上了`, '衣服也放进了背包 · 帝景苑衣帽间里随时换'); UI.close(); return;}
    if (it.kind === 'play') {const r = buy({n: it.n, p: it.p, st: it.st, mins: it.mins}); if (!r.ok) return; say(it.msg, it.mins ? `过了 ${it.mins} 分钟` : ''); UI.close(); return;}
    if (it.kind === 'bag') {const r = buy({n: it.n, p: it.p, kind: 'bag', id: it.id, d: it.d}); if (!r.ok) return; say(`买了「${it.n}」`, '放进背包了'); UI.close(); return;}
    const id = it.id || ('mall_' + s.shop.id + '_' + it.n);
    const payMeal=()=>buy({n: it.n,p:it.p,st:it.st,kind:'food',id,d:s.shop.name+' · '+it.n,mins:15});
    if(diningOn&&s.act==='menu'&&(table||s.menu==='popcorn')){
      if(ctx.wallet.money<it.p){say('余额不足','用餐需要 ¥'+it.p);return}
      const meal={...it,where:s.shop.name,kind:'food',id};
      if(ctx.tablePlay.eat(meal,{seat:table?.seat,prepare:table?.prepare,pay:payMeal}))UI.close();
      return
    }
    if(diningOn && s.act==='menu' && s.menu!=='popcorn'){
      if(Number.isFinite(ctx.wallet?.money)&&ctx.wallet.money<it.p){say('余额不足','用餐需要 ¥'+it.p);return}
      if(dine(ctx,s.shop,s.menu,it,payMeal))UI.close();
      return
    }
    const r=payMeal();if(!r.ok)return;
    if (!it.id) serve(it.dish || 'rice',it.n);
    say(`${it.n} 上桌了`, r.gain ? `体力 +${r.gain}` : '吃饱了'); UI.close();
  }
  // ---- 没有 3D 模型的菜：在面前桌上（找不到桌面就端在手边高度）摆一份，吃 10 秒慢慢缩没 ----
  const dishM = c => {const m = new T.MeshStandardMaterial({color: c, roughness: .55}); m.userData.toy = true; return m;};
  const ray = new T.Raycaster();
  function serve(kind,name) {
    const p = P(); if (!p) return; const dx = Math.sin(p.yaw || 0), dz = Math.cos(p.yaw || 0);
    let x = p.x + dx * .6, z = p.z + dz * .6, y = p.y + .78;
    ray.set(new T.Vector3(x, p.y + 1.4, z), new T.Vector3(0, -1, 0)); ray.far = 1.2;
    const host = o.host || ctx.scene; const h = ray.intersectObject(host, true).find(q => q.point.y > p.y + .4 && q.point.y < p.y + 1.2); if (h) y = h.point.y + .005;
    const g = new T.Group(); g.position.set(x, y, z);
    const add = (geo, c, px = 0, py = 0, pz = 0, ry = 0) => {const m = new T.Mesh(geo, dishM(c)); m.position.set(px, py, pz); m.rotation.y = ry; g.add(m); return m;};
    const plate = () => add(new T.CylinderGeometry(.16, .13, .025, 20), '#f6f4ee', 0, .012);
    const bowl = c => {add(new T.CylinderGeometry(.11, .07, .08, 18), '#f2efe8', 0, .04); add(new T.CylinderGeometry(.1, .1, .01, 18), c, 0, .075);};
    const full=plated(T,kind,name);
    if(full)g.add(full);
    else if (kind === 'meat') {plate(); for (let i = 0; i < 5; i++) add(new T.BoxGeometry(.09, .012, .05), i % 2 ? '#c4564a' : '#d97a6a', -.08 + i * .04, .03 + i * .004, (i % 2) * .03, i * .4);}
    else if (kind === 'noodle') {bowl('#e3c07a'); for (let i = 0; i < 4; i++) add(new T.TorusGeometry(.04 + i * .012, .006, 4, 16), '#f3dfa6', 0, .082, 0);}
    else if (kind === 'soup' || kind === 'pot') {bowl(kind === 'pot' ? '#c3301c' : '#b8873a');}
    else if (kind === 'rice') {bowl('#f6f2e6'); add(new T.SphereGeometry(.07, 12, 8, 0, 6.3, 0, 1.4), '#fbf8ef', 0, .07);}
    else if (kind === 'fish') {plate(); add(new T.SphereGeometry(.12, 12, 8), '#d9c4a0', 0, .04).scale.set(1, .25, .45);}
    else if (kind === 'dimsum') {for (const [a, b] of [[-.08, 0], [.08, 0]]) {add(new T.CylinderGeometry(.08, .08, .06, 16), '#c9a465', a, .03, b); for (let i = 0; i < 3; i++) add(new T.SphereGeometry(.025, 10, 8), '#f6efe0', a + (i - 1) * .03, .07, b);}}
    else if (kind === 'burger') {plate(); add(new T.CylinderGeometry(.06, .065, .03, 16), '#d9a25a', 0, .04); add(new T.CylinderGeometry(.065, .065, .015, 16), '#6b3a24', 0, .06); add(new T.SphereGeometry(.062, 16, 8, 0, 6.3, 0, 1.5), '#e0a85e', 0, .067);}
    else if (kind === 'fries') {add(new T.BoxGeometry(.08, .1, .05), '#d52b1e', 0, .05); for (let i = 0; i < 8; i++) add(new T.BoxGeometry(.008, .07, .008), '#ffcf4a', -.03 + (i % 4) * .02, .12, -.01 + Math.floor(i / 4) * .02);}
    else if (kind === 'drink' || kind === 'coffee') {add(new T.CylinderGeometry(.04, .033, .14, 14), kind === 'coffee' ? '#f4f2ea' : '#d52b1e', 0, .07); add(new T.CylinderGeometry(.041, .041, .01, 14), kind === 'coffee' ? '#6b3a24' : '#f4f4f2', 0, .145);}
    else if (kind === 'cake') {plate(); add(new T.CylinderGeometry(.06, .06, .05, 3), '#f2d49b', 0, .05, 0, .5);}
    root.add(g); const t0 = performance.now();
    UI.fxs.add(() => {const k = (performance.now() - t0) / 1000; if (k < 8) return true; const s = Math.max(0, 1 - (k - 8) / 4); g.scale.setScalar(s); if (s > 0) return true; root.remove(g); g.traverse(m => {if (m.isMesh) {m.geometry.dispose(); m.material.dispose();}}); return false;});
  }

  // ================= 影城 =================
  const coins = n => {if (n === undefined) return +ls('coins', 0) || 0; lsSet('coins', n);};
  const films = () => {const fl = filmList('mall'); return fl.slice(0, 3);};
  function ticket(s) {
    const fl = films(), have = ls('ticket', null);
    menu(s, `${s.shop.name} · 售票台`, fl.map((f, i) => ({n: `《${f.title}》`, sub: `${['10:30', '14:20', '19:45'][i]} 场 · ${i === 0 ? 'IMAX ¥55' : '¥45'}${f.en ? ' · ' + f.en : ''}`, act: () => {
      if (!pay(i === 0 ? 55 : 45, '电影票《' + f.title + '》')) return; lsSet('ticket', {mall: o.id, i}); say(`买到《${f.title}》的票`, '进影厅找个座位按 E 坐下'); UI.close();}})), have ? `手里已经有一张票 · 再买会换成新的` : '选一场');
  }
  let watch = null; const mp = makePlayer(T, {idleText: '影城'});
  function film(s) {
    const tk = ls('ticket', null); if (!tk || tk.mall !== o.id) {say('先去售票台买票', s.shop.name + ' 售票台在门口'); return;}
    const fl = films(), f = fl[tk.i] || fl[0]; lsSet('ticket', null);
    const S = s.screen;
    if (!S) {   // 没有影厅（万象城的影城只做了门厅）：检票进场后全屏放映
      mp.play(f, (it, early) => end(!!early)); const ov = UI.cinema(mp.video, `${s.shop.name} · 《${f.title}》${f.en ? ' ' + f.en : ''}`); ctx.cutscene = () => {};
      watch = {t: 0, f, S: null, ov}; UI.hint(`《${f.title}》放映中 · 空格 / Esc 离场`); try {document.exitPointerLock && document.exitPointerLock();} catch (e) {} return;}
    const [sx, sz] = toW(S.x, S.z), [cx, cz] = toW(S.cam[0], S.cam[2]);
    if (!S.mesh) {const m = new T.Mesh(new T.PlaneGeometry(S.w, S.h), new T.MeshBasicMaterial({color: '#ffffff', toneMapped: false})); m.position.set(sx, Y0 + S.y, sz); m.lookAt(cx, Y0 + S.y, cz); m.visible = false; root.add(m); S.mesh = m;}
    const p = P(); const back = p ? {x: p.x, y: p.y, z: p.z, yaw: p.yaw} : null;
    mp.play(f, () => end(false)); S.mesh.material.map = mp.texture; S.mesh.material.needsUpdate = true; S.mesh.visible = true;
    const cam = ctx.camera, at = new T.Vector3(sx, Y0 + S.y, sz);
    ctx.cutscene = () => {if (S.mesh.material.map !== mp.texture) {S.mesh.material.map = mp.texture; S.mesh.material.needsUpdate = true;} cam.position.set(cx, Y0 + S.cam[1], cz); cam.lookAt(at);};
    watch = {t: 0, f, S, back}; UI.hint(`《${f.title}》放映中 · 空格 / Esc 离场`);
    try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}
  }
  function end(early) {
    const w = watch; if (!w) return; watch = null; mp.stop && mp.stop(true); if (w.S) w.S.mesh.visible = false; if (w.ov) w.ov.remove(); ctx.cutscene = null; UI.hint('');
    const r = buy({n: '看电影', p: 0, st: early ? 5 : 20, mins: Math.round(w.t / 60) + 10}); say(early ? '提前离场了' : `《${w.f.title}》这一段看完了`, r.gain ? `心情不错 · 体力 +${r.gain}` : '');
  }

  // ================= 电玩城：抓娃娃、赛车 =================
  function claw() {
    if (coins() < 2) {say('游戏币不够', '抓一次 2 个币 · 先去前台买币'); return;}
    coins(coins() - 2);
    const W = 480, H = 420, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const toys = []; for (let i = 0; i < 14; i++) {const k = Math.floor(Math.random() * PLUSH.length); toys.push({k, x: 60 + Math.random() * 290, y: 330 + Math.random() * 40 - (i % 3) * 18, r: 22 + Math.random() * 5});}
    const C = {x: 240, y: 40, st: 'move', t: 20, grab: null, open: 1}, keys = {};
    const draw = () => {g.fillStyle = '#2a1450'; g.fillRect(0, 0, W, H); g.fillStyle = '#e9f7ff22'; g.fillRect(20, 20, W - 40, H - 40);
      g.fillStyle = '#5a2a8a'; g.fillRect(20, 380, W - 40, 20); g.fillStyle = '#111'; g.fillRect(380, 300, 80, 100); g.fillStyle = '#fff'; g.font = `bold 14px ${FONT}`; g.fillText('出口', 402, 330);
      for (const t of toys) {if (t === C.grab) continue; drawToy(t);}
      g.strokeStyle = '#cfd6dc'; g.lineWidth = 3; g.beginPath(); g.moveTo(C.x, 20); g.lineTo(C.x, C.y); g.stroke();
      g.fillStyle = '#cfd6dc'; g.fillRect(C.x - 14, C.y - 6, 28, 10); const a = 8 + C.open * 14;
      g.beginPath(); g.moveTo(C.x - 10, C.y + 4); g.lineTo(C.x - a, C.y + 26); g.moveTo(C.x + 10, C.y + 4); g.lineTo(C.x + a, C.y + 26); g.lineWidth = 4; g.stroke();
      if (C.grab) {C.grab.x = C.x; C.grab.y = C.y + 30; drawToy(C.grab);}
      g.fillStyle = '#7ef9ff'; g.font = `bold 18px ${FONT}`; g.fillText(C.st === 'move' ? `← → 移动爪子 · 空格下爪 · ${Math.ceil(C.t)} 秒` : C.st === 'win' ? '抓到啦！' : C.st === 'lose' ? '差一点…… 没抓住' : '……', 30, H - 4);};
    const sprites=PLUSH.map((_,i)=>{const img=new Image();img.src=itemArt('plush_'+i);return img;});
    const drawToy = t => {
      const img=sprites[t.k];
      if(img.naturalWidth){const r=t.r*1.296;g.drawImage(img,t.x-r,t.y-r,2*r,2*r);return;}
      g.fillStyle = PLUSH[t.k][1]; g.beginPath(); g.arc(t.x, t.y, t.r, 0, 7); g.fill(); g.beginPath(); g.arc(t.x - t.r * .6, t.y - t.r * .8, t.r * .35, 0, 7); g.arc(t.x + t.r * .6, t.y - t.r * .8, t.r * .35, 0, 7); g.fill();
      g.fillStyle = '#222'; g.beginPath(); g.arc(t.x - 7, t.y - 3, 2.5, 0, 7); g.arc(t.x + 7, t.y - 3, 2.5, 0, 7); g.fill();};
    const step = dt => {
      if (C.st === 'move') {C.t -= dt; const v = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0); C.x = Math.max(50, Math.min(W - 60, C.x + v * 160 * dt)); if (C.t <= 0) C.st = 'down';}
      else if (C.st === 'down') {C.y += 170 * dt; const hit = toys.filter(t => Math.abs(t.x - C.x) < t.r && C.y + 30 > t.y - t.r).sort((a, b) => a.y - b.y)[0]; if (hit || C.y > 350) {C.st = 'close'; C.tc = 0; C.target = hit;}}
      else if (C.st === 'close') {C.tc += dt; C.open = Math.max(0, 1 - C.tc * 2); if (C.tc > .6) {const t = C.target; if (t && Math.abs(t.x - C.x) < t.r * .7 && Math.random() < .55) C.grab = t; C.st = 'up';}}
      else if (C.st === 'up') {C.y -= 130 * dt; if (C.grab && C.y < 140 && Math.random() < dt * .35) C.grab = null; if (C.y <= 40) {C.y = 40; C.st = C.grab ? 'carry' : 'lose'; C.tw = 0;}}
      else if (C.st === 'carry') {C.x += 160 * dt; if (C.x >= 420) {C.open = 1; const t = C.grab; toys.splice(toys.indexOf(t), 1); C.grab = null; C.st = 'win'; C.tw = 0; C.won = t;}}
      else {C.tw += dt; if (C.tw > 1.6) return false;}
      draw(); return true;};
    UI.game(cv, '卡通尼 · 抓娃娃机', `一次 2 个币 · 还剩 ${coins()} 个币`, (code, down) => {keys[code] = down; if (down && code === 'Space' && C.st === 'move') C.st = 'down';}, step, () => {
      if (C.won) {const [n] = PLUSH[C.won.k]; buy({n: '娃娃 · ' + n, p: 0, kind: 'bag', id: 'plush_' + C.won.k, d: '卡通尼抓娃娃机抓到的 · 能摆在家里的置物架上'}); say(`抓到了一只${n}！`, '放进背包了 · 回家按 L 摆架子上');}
      else say('没抓到', `还剩 ${coins()} 个币`);});
  }
  let racer = null;
  function race() {
    if (coins() < 3) {say('游戏币不够', '玩一局 3 个币 · 先去前台买币'); return;}
    coins(coins() - 3); racer = racer || makeRacer(640, 360); racer.start && racer.start();
    UI.game(racer.canvas, '卡通尼 · 街机「环岛路狂飙」', '3 个币一局 · ' + racer.help.replace(/<[^>]+>/g, ''), (code, down) => racer.key(code, down), dt => {racer.frame(dt, false); return !racer.S || racer.S.playing !== false || (racer.__t = (racer.__t || 0) + dt) < 2.5;}, () => {racer.stop(); racer.__t = 0; say('赛车结束', `最好成绩 ${racer.best || 0} 米`);});
  }

  // ================= 烤肉、火锅的小动画 + 滋滋声 =================
  const smokeT = (() => {const [c, g] = ctx.cv(64, 64); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);})();
  const FX = fxs.map(f => {const [x, z] = toW(f.x, f.z), y = Y0 + f.y, g = new T.Group(); g.position.set(x, y, z); root.add(g); const e = {f, g, x, z, y, meat: [], puff: []};
    if (f.kind === 'grill') for (let i = 0; i < 4; i++) {const m = new T.Mesh(new T.BoxGeometry(.1, .012, .05), new T.MeshStandardMaterial({color: '#d9707a', roughness: .5})); m.position.set(-.12 + (i % 2) * .22 + (i > 1 ? .02 : 0), .01, -.06 + (i > 1 ? .12 : 0)); m.rotation.y = i * .7; g.add(m); e.meat.push(m);}
    for (let i = 0; i < 3; i++) {const s = new T.Sprite(new T.SpriteMaterial({map: smokeT, color: f.kind === 'grill' ? '#cfcfcf' : '#ffffff', transparent: true, depthWrite: false, opacity: 0})); s.scale.setScalar(.25); g.add(s); e.puff.push({s, t: i / 3});}
    return e;});
  const cooked = [new T.Color('#d9707a'), new T.Color('#7a3a22')];

  // ================= 每帧：提示、浮层、动画 =================
  let near = null, nearI = -1;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt || 0, .1); const p = P();
    if (watch) {watch.t += dt; mp.update && mp.update(dt, 0, true); if (watch.t > 60) end(false);}
    if (!p) return; const [lx, lz] = toL(p.x, p.z), yr = p.y - Y0;
    // 动画只在附近（宿主中心 120 米内）跑
    const close = Math.hypot(lx, lz) < 160;
    let loud = 0;
    if (close) for (const e of FX) {const d = Math.hypot(p.x - e.x, p.z - e.z); if (d > 40) continue; if (e.f.kind === 'grill') loud = Math.max(loud, Math.max(0, 1 - d / 7));
      const T0 = performance.now() / 1000;
      for (const [i, m] of e.meat.entries()) {const k = ((T0 / 25 + i * .21) % 1); m.material.color.copy(cooked[0]).lerp(cooked[1], k); m.position.y = .012 + Math.abs(Math.sin(T0 * 9 + i * 2)) * .004;}
      for (const q of e.puff) {q.t += dt / (e.f.kind === 'grill' ? 1.6 : 2.4); if (q.t > 1) q.t -= 1; q.s.position.set(Math.sin(q.t * 6 + q.s.id) * .06, .05 + q.t * (e.f.kind === 'grill' ? .7 : .9), Math.cos(q.t * 5) * .05); q.s.material.opacity = Math.sin(q.t * Math.PI) * (e.f.kind === 'grill' ? .35 : .5); q.s.scale.setScalar(.15 + q.t * .35);}}
    UI.sizzle(o.id, loud);
    near = null; nearI = -1;
    if (!walkMode() || ctx.cutscene || UI.busy()) {UI.prompt(o.id, ''); return;}
    for (let i = 0; i < spots.length; i++) if (inSpot(spots[i], lx, lz, yr)) {near = spots[i]; nearI = i; break;}
    UI.prompt(o.id, near?.shop.kind==='market'&&ctx.hypermarket?'进入大型商超':near ? (near.prompt || PROMPT[near.act] || '交互') : '', near ? near.shop.name + (near.hintSub ? ' · ' + near.hintSub : '') : '');
  });
  function run(s) {
    if (!s) return false;
    if (s.shop.kind==='market'&&ctx.hypermarket) return ctx.hypermarket.enter(s.shop.id==='sm_walmart'?'sm':'mixc');
    if (s.act === 'menu' || s.act === 'shop' || s.act === 'kids' || s.act === 'coin') {const M = MENUS[s.menu]; menu(s, M.title === '超市' || M.title === '服装' ? `${s.shop.name} · ${M.title}` : M.title, M.items.map(it => Object.assign({}, it, it.coin ? {sub: `¥${it.p} · 手里 ${coins()} 个币`} : {}))); return true;}
    if (s.act === 'ticket') {ticket(s); return true;}
    if (s.act === 'film') {film(s); return true;}
    if (s.act === 'claw') {claw(); return true;}
    if (s.act === 'racer') {race(); return true;}
    return false;
  }
  addEventListener('keydown', e => {if (watch && (e.code === 'Space' || e.code === 'Escape')) {end(true); e.stopImmediatePropagation(); e.preventDefault(); return;}
    if ((e.code !== 'KeyE' && e.code !== 'KeyF') || e.repeat || UI.busy() || !near || !walkMode()) return; if (run(near)) {e.stopImmediatePropagation(); e.preventDefault();}}, true);
  (ctx.fTake = ctx.fTake || []).push(() => !!near && walkMode());   // 店里按 F 归这里，不去上旁边的车
  const api = {toW, Y0, near: () => nearI, list: () => spots.map((s, i) => ({i, shop: s.shop.name, act: s.act})), run: i => run(spots[i]), spots, close: () => {ctx.dining?.close?.();UI.close()}, busy: () => UI.busy() || !!ctx.dining};
  (ctx.mallAct = ctx.mallAct || {})[o.id] = api;
  return api;
}

// ---------- 共用界面：提示条、.xmgate 面板、小游戏浮层、滋滋声 ----------
function makeUI(ctx) {
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>E</kbd><div><span></span><small></small></div>'; pr.querySelector('kbd').style.display = 'none'; pr.style.display = 'none'; document.body.appendChild(pr);
  const hintEl = document.createElement('div'); hintEl.className = 'panel'; hintEl.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:13;padding:8px 16px;font-weight:700;display:none'; document.body.appendChild(hintEl);
  let owner = '', pan = null, onPick = null, gameEl = null, G = null;
  const fxs = new Set(); let last = performance.now();
  // 跟着游戏主循环走（浏览器标签在后台时 requestAnimationFrame 会停，主循环有自己的兜底）
  (ctx.onFrame = ctx.onFrame || []).push(() => {const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; for (const f of [...fxs]) if (!f()) fxs.delete(f); if (G) {if (!G.step(dt)) closeGame();}});
  const close = () => {if (pan) {pan.remove(); pan = null; onPick = null;}};
  function open(html, pick, catalog=false) {close(); pan = document.createElement('div'); pan.className = 'xmgate panel'+(catalog?' mall-catalog':''); pan.style.width = 'min(620px,calc(100vw - 40px))'; pan.innerHTML = html; onPick = pick;
    pan.addEventListener('click', e => {const b = e.target.closest('[data-k]'); if (b) {onPick && onPick(+b.dataset.k); return;} if (e.target.closest('.x')) close();});
    document.body.appendChild(pan);
    if(catalog){pan.setAttribute('role','dialog');pan.setAttribute('aria-label',pan.querySelector('h2').textContent);}
    try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}}
  function game(cv, title, sub, key, step, done) {close(); gameEl = document.createElement('div'); gameEl.className = 'xmgate panel'; gameEl.style.width = 'auto';
    gameEl.innerHTML = `<div class="hd"><h2><i>🕹</i>${title}</h2></div><button class="x" title="关闭（Esc）">✕</button><div class="sub"><b>${sub}</b></div>`; cv.style.cssText = 'display:block;margin:8px auto 0;border-radius:10px;max-width:100%'; gameEl.appendChild(cv);
    gameEl.querySelector('.x').addEventListener('click', () => closeGame()); document.body.appendChild(gameEl); G = {key, step, done};
    try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}}
  function closeGame() {if (!G) return; const g = G; G = null; gameEl && gameEl.remove(); gameEl = null; try {g.done && g.done();} catch (e) {console.warn(e);}}
  addEventListener('keydown', e => {
    if (G) {if (e.code === 'Escape') closeGame(); else G.key(e.code, true); e.stopImmediatePropagation(); e.preventDefault(); return;}
    if (!pan) return; const n = +e.key; if (n >= 1 && n <= 9) {onPick && onPick(n - 1); e.stopImmediatePropagation(); e.preventDefault(); return;}
    if (e.code === 'Escape') {close(); e.stopImmediatePropagation(); e.preventDefault();}}, true);
  addEventListener('keyup', e => {if (G) {G.key(e.code, false); e.stopImmediatePropagation();}}, true);
  // 滋滋声：一段循环的高通白噪声，音量跟最近的烤盘距离走（第一次按键后才建 AudioContext）
  let ac = null, gain = null; const loud = {};
  const initAudio = () => {if (ac) return; try {ac = new (window.AudioContext || window.webkitAudioContext)(); const n = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .2 ? 1 : .35);
    const s = ac.createBufferSource(); s.buffer = n; s.loop = true; const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2400; gain = ac.createGain(); gain.gain.value = 0; s.connect(hp).connect(gain).connect(audioOut(ac,'ui')); s.start();} catch (e) {ac = null;}};
  addEventListener('keydown', initAudio, {once: true}); addEventListener('pointerdown', initAudio, {once: true});
  return {open, close, game, fxs, busy: () => !!pan || !!G,
    prompt(id, a, b = '') {if (a) owner = id; else if (owner !== id) return; if (!a) {pr.style.display = 'none'; owner = ''; return;} pr.style.display = 'flex'; {const k = pr.querySelector('kbd'), m = /^按 ([A-Z]) /.exec(a); if (k) k.textContent = m ? m[1] : 'E';} pr.querySelector('span').textContent = /^按/.test(a) ? a : '按 E · ' + a; pr.querySelector('small').textContent = b;},
    cinema(video, title) {const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:12;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center';
      const h = document.createElement('div'); h.textContent = title; h.style.cssText = `color:#e8c46a;font:700 18px ${FONT};margin-bottom:10px`; d.appendChild(h);
      if (video) {video.style.cssText = 'width:min(96vw,160vh);height:auto;max-height:86vh;display:block;background:#000'; d.appendChild(video);} document.body.appendChild(d); return d;},
    hint(t) {hintEl.style.display = t ? 'block' : 'none'; hintEl.textContent = t;},
    sizzle(id, v) {loud[id] = v; if (!gain) return; const m = Math.max(...Object.values(loud)); gain.gain.value = m * .12;}};
}

// ---------- 万象城、SM 一期：能进的店（WALK：门口中点 mx, mz、沿店面 t、朝外 n、半宽 hw、进深 D、楼层 k）→ spots ----------
const KIND = {market: ['shop', 'market', '🛒'], food: ['menu', 'food', '🍜'], cafe: ['menu', 'cafe', '☕'], burger: ['menu', 'burger', '🍔'], jewel: ['shop', 'jewel', '💍'], sport: ['shop', 'sport', '👟'], cloth: ['shop', 'cloth', '👕'], kids: ['kids', 'kids', '🎠'],
  book: ['shop', 'book', '📚'], digital: ['shop', 'digital', '📱'], home: ['shop', 'home', '🛋'], kidswear: ['shop', 'kidswear', '🧸'],
  jewelry: ['shop', 'jewelry', '💎'], beauty: ['shop', 'beauty', '💄'], sport2: ['shop', 'sport2', '👟']};   // 地编 12-12 万象城第 ③ 批   // 地编 12-12 第 ③ 批（菜单在 sm_shopkit.js 往 MENUS 里填）
export function walkSpots(WALK, LV, o = {}) {
  const out = [];
  for (const w of WALK) {const S = w.spec, F = {ox: w.mx, oz: w.mz, tx: w.tx, tz: w.tz, nx: -w.nx, nz: -w.nz}, y = LV[w.k], shop = {id: S.id, name: S.name, kind: S.kind};
    const P = (u, v) => [F.ox + u * F.tx + v * F.nx, F.oz + u * F.tz + v * F.nz];
    if (S.kind === 'cinema') {   // 万象城影城门厅（mixc_in.js）：售票台在 u −3.8、v D−3；爆米花在 (5.3, 2.6)；检票口 u 1.6～6.4、v D−2
      out.push({shop, F, y, u0: -w.hw, u1: -.5, v0: w.D - 5.6, v1: w.D - 1.5, act: 'ticket', icon: '🎬', hintSub: '售票台'});
      out.push({shop, F, y, u0: 3.4, u1: w.hw, v0: .4, v1: 4.6, act: 'menu', menu: 'popcorn', icon: '🍿', hintSub: '爆米花柜台'});
      out.push({shop, F, y, u0: .8, u1: w.hw, v0: w.D - 3.3, v1: w.D, act: 'film', icon: '🎬', hintSub: '检票进场'});
      continue;}
    const K = KIND[S.kind] || ['shop', 'market', '🛍']; out.push({shop, F, y, u0: -w.hw, u1: w.hw, v0: -1.2, v1: w.D, act: K[0], menu: K[1], icon: K[2]});}
  return out;
}

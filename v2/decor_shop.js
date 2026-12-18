import {roomArt} from './scene_icons.js?v=981';
// 网购 App 里的「装修」「家电」两个页签（生图建模 · 2026-12-11，装修第三批）
// 流程：选房间 → 选家具位 → 四种风格卡片 → 下单；30～60 游戏分钟后纸箱送进家里，走过去按 F 拆箱安装；换风格旧的退一半钱
// 只管界面，规则都在 home_jinshang.js 的 ctx.decor（order / install / price …）
import {makeDecorKit, FURN, APPL, accentWall} from './decor_furn.js?v=981';
import {TYPES as TY} from './decor_data.js?v=981';
const C = () => window.__v2 && window.__v2.ctx;
// ---------- 实物缩略图：用游戏的渲染器离屏画一张（2 倍大再缩小 = 抗锯齿），按「家具类型:风格」缓存 ----------
const TH = {}; let TK = null;
const previewAngles=new Map();
function thumb(type, st, width, angle=0) {const key = [type,st,width||'',angle].join(':'); if (TH[key] !== undefined) return TH[key]; const c = C(); if (!c || !c.renderer || !c.THREE) return '';
  try {const T = c.THREE, R = c.renderer, W = 416, H = 312;
    if (!TK) {const sc = new T.Scene(); sc.add(new T.HemisphereLight('#ffffff', '#b8a890', 1.6)); const d = new T.DirectionalLight('#fff4e0', 2.2); d.position.set(2, 4, 3); sc.add(d); const d2 = new T.DirectionalLight('#dfe8ff', .8); d2.position.set(-3, 2, 1); sc.add(d2);
      TK = {sc, kit: makeDecorKit(c, {lampM: new T.MeshBasicMaterial({vertexColors: true})}), rt: new T.WebGLRenderTarget(W, H), cam: new T.PerspectiveCamera(26, W / H, .05, 50), buf: new Uint8Array(W * H * 4),
        lut: Array.from({length: 256}, (_, i) => {const v = i / 255; return Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055));})};}
    const t = TY[type], g = new T.Group(), K = TK.kit.begin(); K.at(0, 0, [0, -1]);
    if (t.kind === 'finish') {K.floor(-.9, -1.3, .9, 0, st, false); accentWall(K, st, 1.8, 2.3, false);}
    else if (t.kind === 'app') {const on = t.on ? TY[t.on] : {}; if (type === 'tv' || type === 'console') FURN.tvstand(K, 'modern', on.w, on.d); APPL[type](K, t.w || on.w, t.d || on.d, {base: 'modern'});}
    else FURN[type](K, st, width || t.w, t.d);
    K.flush(g); TK.sc.add(g); const bb = new T.Box3().setFromObject(g), ctr = bb.getCenter(new T.Vector3()), sz = bb.getSize(new T.Vector3()), r = Math.max(sz.x, sz.y * 1.25, sz.z) * .5 + .05;
    const dir = new T.Vector3(...[[.49,.382,1],[-.73,.36,1],[0,.19,1],[.08,1.37,1]][angle]).normalize(), cam = TK.cam; cam.position.copy(ctr).addScaledVector(dir, r / Math.sin(13 * Math.PI / 180) * .92); cam.lookAt(ctr); cam.updateMatrixWorld();
    const prevT = R.getRenderTarget(), pc = R.getClearColor(new T.Color()), pa = R.getClearAlpha(); try {R.setRenderTarget(TK.rt); R.setClearColor('#000000', 0); R.clear(); R.render(TK.sc, cam);
    R.readRenderTargetPixels(TK.rt, 0, 0, W, H, TK.buf);} finally {R.setRenderTarget(prevT); R.setClearColor(pc, pa);
    TK.sc.remove(g); g.traverse(o => o.geometry && o.geometry.dispose());}
    const cv = document.createElement('canvas'); cv.width = W / 2; cv.height = H / 2; const big = document.createElement('canvas'); big.width = W; big.height = H; const q = big.getContext('2d'), im = q.createImageData(W, H), L = TK.lut, B = TK.buf;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {const i = ((H - 1 - y) * W + x) * 4, j = (y * W + x) * 4; im.data[j] = L[B[i]]; im.data[j + 1] = L[B[i + 1]]; im.data[j + 2] = L[B[i + 2]]; im.data[j + 3] = B[i + 3];}
    q.putImageData(im, 0, 0); cv.getContext('2d').drawImage(big, 0, 0, W / 2, H / 2); return TH[key] = cv.toDataURL('image/png');}
  catch (e) {console.error('装修缩略图', e); return TH[key] = '';}}
const pic = (type, st, bg = '#f6f1e8', cls = 'xl-ic') => {const u = thumb(type, st); return u ? `<span class="${cls}" style="--bg:${bg}"><img src="${u}" alt="" style="object-fit:contain"></span>` : '';};
function sample(s,st,S){
  const angle=previewAngles.get(s[0]+':'+st)||0,src=thumb(s[2],st,s[6],angle);
  if(!src)return swatch(S.c);
  const view=['右前方','左前方','正面','俯视'][angle],title=S.n+TY[s[2]].n+' · '+view+'，点按换角度';
  const bg={wood:'#f0e5d2',luxe:'#e9e7df',modern:'#e6e9ee',chinese:'#eddfcf'}[st];
  return `<button type="button" aria-label="${esc(title)}" title="${esc(title)}" class="xl-ic" data-xl="dkangle:${s[0]}:${st}" style="cursor:pointer;border:0;padding:0;--bg:${bg};background:radial-gradient(ellipse at 45% 32%,#fffdf8 5%,${bg} 88%)">
    <img alt="" src="${src}" style="object-fit:contain;width:98%;height:96%">
    <span style="position:absolute;right:4px;bottom:4px;display:grid;place-items:center;background:#fffaf0ee;color:#714e34;border-radius:50%;width:21px;height:21px;box-shadow:0 1px 3px #65452824"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11V6M3 11H8M3 11A9 7 0 1 1 5 17"/></svg></span>
  </button>`;
}
const D = () => {const c = C(); return c && c.decor;};
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const yuan = n => '¥' + Number(n || 0).toLocaleString('zh-CN');
const ICON = {finish: '🧱', bed2: '🛏️', bed1: '🛏️', nightstand: '🗄️', wardrobe: '🚪', sofa: '🛋️', ctable: '☕', tvstand: '📺', dining: '🍽️', desk: '✍️', shelf: '📚', kitchen: '🍳', vanity: '🚿',
  tv: '📺', console: '🎮', fridge: '🧊', ac: '❄️', washer: '🫧', vacuum: '🤖', heater: '♨️'};
const ROOMI = {客餐厅: '🛋️', 客厅: '🛋️', 餐厅: '🍽️', 主卧: '🛏️', 次卧: '🛏️', 书房: '📚', 厨房: '🍳', 卫生间: '🚿', 洗衣间: '🫧'};
const STYLE_SUB = {modern: '白灰黑 · 细金属腿 · 悬空柜', wood: '浅橡木 · 圆腿 · 棉麻', chinese: '胡桃木 · 回纹格栅 · 宫灯', luxe: '大理石 · 金边 · 丝绒'};
let room = null, slot = null, msg = null;
const note = (t, bad) => {msg = {t, bad, at: performance.now()}; render();};
const msgHTML = () => msg && performance.now() - msg.at < 6000 ? `<div class="xl-msg${msg.bad ? ' bad' : ''}">${esc(msg.t)}</div>` : '';
function render() {const c = C(); if (c && c.phoneUI && c.phoneUI.open && c.phoneUI.page === 'eshop') c.phoneUI.render();}
const top = () => {const bd = document.querySelector('#gphone .bd'); if (bd) bd.scrollTop = 0;};
const ic = (e, bg = '#f2e0cc', cls = 'xl-ic s') => `<span class="${cls}" style="--bg:${bg}"><em>${e}</em></span>`;
const swatch = c => `<span class="xl-ic" style="--bg:${c.main}"><em style="display:flex;gap:4px;font-style:normal">${[c.dark, c.wood, c.soft, c.accent].map(x => `<i style="display:inline-block;width:13px;height:30px;border-radius:4px;background:${x};box-shadow:0 0 0 1px rgba(0,0,0,.12)"></i>`).join('')}</em></span>`;

// 某个家具位现在的状态
function stat(d, id) {const sel = d.state(), now = d.clock(), sh = d.ship().find(x => x.id === id), bx = d.boxes().find(x => x.id === id);
  return {cur: sel[id], sh, bx, left: sh ? Math.max(1, Math.round(sh.due - now)) : 0};}
const stName = (d, st) => st === 'std' ? '' : (d.STYLES[st] ? d.STYLES[st].n : '');
function line(d, s) {const t = d.TYPES[s[2]], q = stat(d, s[0]);
  const now = q.bx ? `<b style="color:#d65a31">纸箱到了 · 回家按 F 安装</b>` : q.sh ? `${stName(d, q.sh.st)}${t.n}在路上 · 还有 ${q.left} 分钟` : q.cur ? `已装 · ${stName(d, q.cur) || '已装好'}` : t.kind === 'finish' ? '水泥地白墙' : '空着';
  return now;}

export function renoHTML(tab) {const d = D(), c = C();
  if (!d) return '<div class="card tip">装修还没准备好……</div>';
  if (tab === 'pet') return petHTML(d);
  const k = d.unit();
  if (!d.owned() || !k) return `<div class="card xl-empty"><b>${d.owned() ? '还没选户型' : '还没有能装修的房子'}</b><span>${d.owned() ? '去金尚小区 3 楼，在主卧床垫那里按 F 选一户' : '金尚小区的简装老房可以从毛坯一件件装起来：在「房产」里买下（¥1200），进屋选一户'}</span></div>`;
  const U = c.homeJinshang.UNITS[k], S = d.SLOTS[k], head = `<div class="lb xl-lb">金尚小区 · ${esc(U.n)} · ${U.area} ㎡</div>`;
  if (tab === 'appl') {   // 家电：一张清单，不分风格
    let h = head + msgHTML();
    for (const s of S.filter(s => d.TYPES[s[2]].kind === 'app')) {const t = d.TYPES[s[2]], q = stat(d, s[0]), busy = q.sh || q.bx;
      h += `<div class="xl-fu${q.cur ? ' on' : ''}">${pic(s[2], 'std', '#eef3f7', 'xl-ic s') || ic(ICON[s[2]] || '📦', '#dfe9f2')}<div class="n"><b>${esc(t.n)} · ${esc(s[1])}</b><small>${yuan(d.price(s[0], 'std'))}${t.kind === 'finish' ? '<i style="font-style:normal;opacity:.7"> 按面积计价</i>' : ''} · ${esc(t.sub || '')}</small><small>${line(d, s)}</small></div>
${q.cur ? '<button class="b2" disabled>已装</button>' : busy ? '<button class="b2" disabled>等送货</button>' : `<button class="b1" data-xl="dkbuy:${s[0]}:std">下单</button>`}</div>`;}
    return h + '<div class="card tip">家电 30～60 分钟送到家，纸箱放在要装的位置；走过去按 F 拆箱就装好。装好以后走到跟前按 F 就能用：看电视、打游戏、开冰箱、开空调、洗衣服、让机器人扫地、开热水器。</div>';
  }
  if (slot) {   // 第三层：四种风格
    const s = S.find(q => q[0] === slot); if (!s) {slot = null; return renoHTML(tab);}
    const t = d.TYPES[s[2]], q = stat(d, s[0]), paid = (q.cur && d.paid) ? d.paid(s[0]) : 0;
    let h = `<button class="xs-link" data-xl="dkback"><span>‹ ${esc(s[1])}</span><i></i></button>${head}<div class="card tip"><b>${esc(t.n)}</b>${t.kind==='furn'?' · 点图片换角度':''}${t.sub ? ' · ' + esc(t.sub) : ''}${t.kind === 'finish' ? ` · ${d.area(s[0])} ㎡ · 按面积计价` : ''}${q.cur ? ` · 现在是${esc(stName(d, q.cur))}${paid ? `，换掉退 ${yuan(Math.round(paid / 2))}` : ''}` : ''}</div>${msgHTML()}<div class="xl-grid">`;
    for (const st of d.STYLE_ORDER) {const S2 = d.STYLES[st], on = q.cur === st, way = (q.sh && q.sh.st === st) || (q.bx && q.bx.st === st);
      h += `<div class="xl-it">${t.kind==='finish'?`<img src="../assets/ui/decor/style_${st==='luxe'?'luxury':st}.webp" style="width:100%;aspect-ratio:1.6;object-fit:cover;border-radius:10px" alt="">`:sample(s,st,S2)}<b>${esc(S2.n)} <i style="display:inline-flex;gap:2px;vertical-align:middle">${[S2.c.main, S2.c.dark, S2.c.wood, S2.c.accent].map(x => `<i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${x};box-shadow:0 0 0 1px rgba(0,0,0,.15)"></i>`).join('')}</i></b><small>${esc(STYLE_SUB[st] || '')}</small><div class="pf"><span class="pr">${yuan(d.price(s[0], st))}${t.kind === 'finish' ? '<i style="font-style:normal;font-size:.8em;opacity:.7"> 按面积计价</i>' : ''}</span>${on ? '<span class="mt">已装</span>' : ''}</div>
<button class="add${on || way ? ' in' : ''}" ${on || q.sh || q.bx ? 'disabled' : ''} data-xl="dkbuy:${s[0]}:${st}">${on ? '现在用的' : way ? (q.bx ? '纸箱到了' : '在路上') : q.sh || q.bx ? '等上一单' : '下单'}</button></div>`;}
    return h + '</div>';
  }
  if (room) {   // 第二层：这间房的家具位
    let h = `<button class="xs-link" data-xl="dkback"><span>‹ 全部房间</span><i></i></button>${head}${msgHTML()}`;
    for (const s of S.filter(s => s[1] === room && d.TYPES[s[2]].kind !== 'app')) {const t = d.TYPES[s[2]], q = stat(d, s[0]);
      h += `<div class="xl-fu${q.cur ? ' on' : ''}">${(t.kind==='finish' && roomArt('硬装')) || (q.cur && pic(s[2], q.cur, '#f6f1e8', 'xl-ic s')) || ic(ICON[s[2]] || '📦')}<div class="n"><b>${esc(t.n)}</b><small>${line(d, s)}</small></div><button class="${q.cur ? 'b2' : 'b1'}" data-xl="dkslot:${s[0]}">${q.cur ? '换风格' : '选风格'}</button></div>`;}
    return h + '<div class="card tip">每件都能单独选风格：现代、原木、中式、轻奢。换风格时旧的折价退一半钱。</div>';
  }
  // 第一层：房间
  const sel = d.state(); let all = 0, done = 0, h = head + msgHTML();
  for (const r of d.rooms(k)) {const L = S.filter(s => s[1] === r && d.TYPES[s[2]].kind !== 'app'); if (!L.length) continue; const n = L.filter(s => sel[s[0]]).length, w = L.filter(s => stat(d, s[0]).sh || stat(d, s[0]).bx).length; all += L.length; done += n;
    h += `<div class="xl-fu${n === L.length ? ' on' : ''}">${roomArt(r) || ic(ROOMI[r] || '🏠')}<div class="n"><b>${esc(r)}</b><small>已装 ${n} / ${L.length}${w ? ` · ${w} 件在路上或待安装` : ''}</small></div><button class="b1" data-xl="dkroom:${esc(r)}">选家具</button></div>`;}
  return h.replace(head, head + `<div class="card tip">全屋已装 ${done} / ${all} 件 · 先选房间，再选家具和风格</div>`);
}
export function renoClick(k, a, b) {const d = D(); if (!d) return;
  if (k==='dkangle'){
    const key=a+':'+b,s=d.slotOf(a);
    if(slot!==a||!s||!d.STYLES[b])return;
    const target=[...document.querySelectorAll('#gphone [data-xl^="dkangle:"]')].find(n=>n.dataset.xl==='dkangle:'+key);
    if(!target)return;
    previewAngles.set(key,((previewAngles.get(key)||0)+1)%4);
    const active=document.activeElement===target,box=target.parentElement;
    target.outerHTML=sample(s,b,d.STYLES[b]);
    if(active)box.querySelector('[data-xl^="dkangle:"]')?.focus({preventScroll:true});
    return;
  }
  if (k === 'dkpet') {const it = (d.petItems ? d.petItems() : []).find(q => q.id === a); if (!it) return; const r = d.order({kind: 'pet', ...it}); note(r === true ? `下单成功：${it.n} · 30～60 分钟送到${d.homeName(d.petHome())}` : (r || '没买成'), r !== true); return;}
  if (k === 'dkroom') {room = a; slot = null; msg = null; render(); top(); return;}
  if (k === 'dkslot') {slot = a; msg = null; render(); top(); return;}
  if (k === 'dkback') {if (slot) slot = null; else room = null; msg = null; render(); top(); return;}
  if (k === 'dkbuy') {const r = d.order(a, b); if (r === true) {const s = d.slotOf(a), t = d.TYPES[s[2]]; note(`下单成功：${stName(d, b)}${t.n} · 30～60 分钟送到家`);} else note(r || '没买成', true);}
}
export function renoReset() {msg = null;}
// 「宠物」页签：商品由地编 ctx.decor.addPetItems([...]) 注册；纸箱送到当前设定的家（哪一套都行）
function petHTML(d) {const L = d.petItems ? d.petItems() : [];
  if (!L.length) return '<div class="card xl-empty"><b>🐾 宠物店即将开业</b><span>猫粮、狗粮、猫砂、玩具、窝……开张以后在这里下单，纸箱送到你设定的家。</span></div>';
  const home = d.petHome(), now = d.clock(), sh = d.petShip(), bx = d.petBoxes();
  let h = `<div class="lb xl-lb">${home ? `送到：${esc(d.homeName(home))}` : '还没设家 · 先在「房产」里设一个家'}</div>${msgHTML()}`;
  for (const it of L) {const w = sh.filter(x => x.id === it.id), b = bx.filter(x => x.id === it.id), soon = w.length ? Math.max(1, Math.round(Math.min(...w.map(x => x.due)) - now)) : 0;
    const st = [b.length ? `<b style="color:#d65a31">${b.length} 箱到了 · 回家按 F 拆开</b>` : '', w.length ? `${w.length} 箱在路上 · 最快 ${soon} 分钟` : ''].filter(Boolean).join(' · ');
    h += `<div class="xl-fu">${it.img ? `<span class="xl-ic s" style="--bg:#f6e7d6"><img src="${esc(it.img)}" alt="" style="object-fit:contain"></span>` : ic(esc(it.icon || '🐾'), '#f6e7d6')}<div class="n"><b>${esc(it.n)}</b><small>${yuan(it.price)}${it.sub ? ' · ' + esc(it.sub) : ''}</small>${st ? `<small>${st}</small>` : ''}</div><button class="b1" data-xl="dkpet:${esc(it.id)}"${home ? '' : ' disabled'}>下单</button></div>`;}
  return h + '<div class="card tip">30～60 分钟送到家，纸箱放在进门往里一点的地上；走过去按 F 拆开。</div>';}

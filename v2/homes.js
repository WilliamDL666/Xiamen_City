import {neighbourhoods} from './neighbourhoods.js?v=1012';
import {crafted} from './home_craft.js?v=1012';
import {refinedHome, doorFinish} from './residence_finish.js?v=1012';
// ---------- 住处成长线：买房、设为家、回家、在家睡觉（玩法设计 2026-12-03）----------
// 用户原话：「设置家，然后不同钱买不同的家，帝景苑可以是体验，然后价格不同，家的豪华程度也不同」
// 三档（数值见 docs/玩法内容与数值.md 6.2）：
//   ① 沙坡尾民宿小屋 ¥600：没有室内，门口按 F 进屋睡一觉（过场），体力回满、时间快进
//   ② 康莱德海景套房（双子塔 45F，长包房）¥3000：复用 tower.js 的套房；没买的照旧能在 37F 前台办入住，但睡一晚收 ¥388
//   ③ 帝景苑顶层大平层 ¥6000：复用 penthouse.js；没买之前是「样板间」，能参观、不能过夜；买了就是家
// 买下的可以「设为家」：开局在家门口出生；按 H 打开「房产」菜单，能回家、买房、去参观；在家里的床上睡觉不收钱
// 对外接口（给 UI设计 的「房产」App）：ctx.homes = {HOMES, state(), buy(id), setHome(id), goHome(), visit(id), sleepGate(), open(), close()}；状态变了发 ctx.emit('homes', state)
// 存档 xm.homes = {owned: [id], cur: id | null}
import {ENTRANCES} from './entrances.js?v=1012';
import {PLANS, planURL} from './home_plans.js?v=1012';   // 生图建模 12-10 房地产一期：户型图

export function makeHomes(ctx) {
  const {THREE, scene} = ctx;
  const store = {get(k, d) {try {const v = localStorage.getItem('xm.' + k); return v === null ? d : JSON.parse(v);} catch (e) {return d;}}, set(k, v) {try {localStorage.setItem('xm.' + k, JSON.stringify(v));} catch (e) {}}};
  const ent = id => ENTRANCES.find(e => e.id === id);
  const stand = (id, fb) => {const e = ent(id); return e ? {x: e.stand[0], z: e.stand[1], yaw: e.yaw || 0} : fb;};
  // 民宿门：沙坡尾导览点东边 12 米那栋 5 层老楼朝西的那面（游戏里实测楼面中点 (-692.7, 261.3)、朝外法线 (-0.878, -0.479)）
  const BNB = {x: -692.7, z: 261.3, nx: -.878, nz: -.479};
  const HOMES = [
    {id: 'bnb', tier: 1, n: '沙坡尾民宿小屋', where: '沙坡尾 · 避风坞边的老楼', price: 600,
      desc: '一间朝街的小屋：一张床、一扇窗，楼下就是沙坡尾的小店和避风坞。',
      perks: ['门口按 F 进屋睡觉：体力回满、时间快进到天亮 / 傍晚'],
      door: {x: BNB.x + BNB.nx * 2, z: BNB.z + BNB.nz * 2, yaw: Math.atan2(-BNB.nx, -BNB.nz)}},
    {id: 'conrad', tier: 2, n: '康莱德海景套房（长包房）', where: '双子塔 A 塔 45F', price: 3000,
      desc: '世茂海峡大厦 A 塔 45 层的海景套房，包下来就是你的房间，房卡一直有效。',
      perks: ['床上睡觉不收钱（没包下的话，前台入住后睡一晚 ¥388）', '套房里的电视、浴缸、海景都能用'],
      door: stand('towerA_ground', {x: -693, z: 535, yaw: 2.36})},
    // 生图建模 12-10 房地产一期（docs/会话笔记/房地产-一期方案.md）：真实小区、真实户型；没买的可以进去参观样板间
    {id: 'lianban', tier: 1, n: '莲坂小区 · 老两房', where: '莲坂小区 13 号 402 · 6 层楼梯房 4 楼', price: 900, flat: true,
      desc: '1990 年代的老小区：瓷砖地、淡绿墙裙、木沙发和功夫茶几，阳台装着防盗网晾着衣服。南北通透，楼下就是莲坂。',
      perks: ['床上睡觉不收钱', '厨房能煮面线糊、照菜谱做家常菜', '电视、功夫茶、热水澡、洗衣机', '置物架（按 L）摆抓娃娃抓到的玩偶'],
      tip: '单元门按 F 上楼 · 4 楼 402', door: {x: 2325.2, z: -4634.2, yaw: 0}},
    {id: 'shangcheng', tier: 2, n: '国贸上城 · 精装三房', where: '中海·国贸上城 3 号楼 1802 · 电梯 18 楼', price: 2000, flat: true,
      desc: '洪文双十中学旁的电梯高层，户型照开发商 D 户型放大（约 185 ㎡）：五开间朝南，客厅落地窗，主卧、次卧、儿童房三间卧室，主卫 + 公卫，厨房封闭，入户门在北面连廊。',
      perks: ['三间卧室都能睡', '厨房能煮沙茶面、照菜谱做家常菜', '65 寸电视、功夫茶、两个淋浴、洗衣机', '置物架（按 L）摆抓娃娃抓到的玩偶'],
      tip: '楼北面大堂按 F 坐电梯 · 18 楼出电梯往西走连廊 · 1802', door: {x: 6975.6, z: -4596.4, yaw: 0}},
    {id: 'hupan', tier: 3, n: '湖畔润璟 · 湖景四房', where: '湖畔润璟 2 号楼 2501 · 电梯 25 楼', price: 4500, flat: true,
      desc: '湖边水库东岸的改善盘，2025 年底交房。照开发商 E 户型放大：7 米多宽的南面横厅，整排落地窗正对湖面，南北双阳台；西南角转角窗主卧带衣帽间和浴缸卫生间，次卧套房带独立卫生间，还有北面带阳台的次卧和儿童房。',
      perks: ['落地窗前看湖（按 F）', '四间卧室都能睡', '厨房能炖姜母鸭、照菜谱做家常菜', '75 寸电视、茶几功夫茶、浴缸 + 两个淋浴、阳台洗衣烘干', '置物架（按 L）摆抓娃娃抓到的玩偶'],
      tip: '楼东面大堂按 F 坐电梯 · 25 楼出电梯往西 · 2501', door: {x: 7511.7, z: -5288.8, yaw: 0}},
    {id: 'taiwan', tier: 3, n: '台湾山庄 · 巴厘香墅独栋', where: '台湾山庄二期巴厘香墅 18 号 · 地上三层 + 地下室', price: 12000, flat: true,
      desc: '仙岳路边、SM 对面的老牌别墅区，新加坡事务所做的「新亚洲」风格：白墙、深灰四坡大挑檐、古铜色框的两层通高玻璃。客厅挑高两层，前院锦鲤池、方块绿篱，后院木平台能烧烤；二楼主卧套房带衣帽间、浴缸和南阳台，三楼书房、茶室、健身房和露台；地下室是家庭影院、电竞房和吧台，楼梯一级一级走下去。',
      perks: ['客厅挑高两层，南面整面玻璃对着前院', '五间卧室都能睡（主卧、两间儿童房、客房、三楼长辈房）', '地下室家庭影院：阶梯沙发、星空顶、能选片', '电竞房：三套电竞椅 + 曲面屏、瞄准训练、街机「环岛路狂飙」', '厨房炖姜母鸭、后院烧烤、茶室功夫茶、吧台调饮料', '楼梯一级一级走（B1 到 3F）· 置物架（按 L）摆抓娃娃的玩偶'],
      tip: '院门往北走到正门按 F 开门 · 门厅北边的楼梯走上走下（B1 到 3F）', door: {x: 2794.5, z: -6430.4, yaw: -2.705}},
    // 生图建模 12-11 装修玩法：毛坯简装老房，买下后四种户型任选一户，以后在「网购」里买家具家电装修
    {id: 'jinshang', tier: 1, n: '金尚小区 · 简装老房（可装修）', where: '金尚小区 3 楼 · 7 层楼梯房 · 四种户型任选', price: 1200, flat: true,
      desc: '湖里金尚路边 1998 年的老小区，一梯两户、南北通透。房子是毛坯：水泥地、白墙、灯泡吊在电线上。买下后在 3 楼四户里挑一种户型：A 两房 65 ㎡、B 两房大客厅 75 ㎡、C 小三房 79 ㎡、D 三房 89 ㎡。',
      perks: ['四种户型任选一户（买下后弹出选择）', '还没装修也能住：主卧地上有张床垫，卫生间能冲澡', '以后每个房间的家具位都能选风格：现代 / 原木 / 中式 / 轻奢'],
      tip: '单元门按 F 上楼 · 3 楼 · 买下后选一户', door: {x: 5666.1, z: -5915.4, yaw: -0.227}},
    {id: 'dijing', tier: 3, n: '帝景苑顶层大平层', where: '鹭江道 · 帝景苑顶层', price: 6000,
      desc: '鹭江道边整层一户的海景大平层，两层，二楼是娱乐层。没买之前是售楼处的样板间，可以随便参观。',
      perks: ['床上睡觉不收钱（样板间不能过夜）', '整层两层都是你的：钢琴、KTV、电竞房、博饼……'],
      door: stand('dijing_lobby', {x: -1447, z: -2979, yaw: 1.84})},
  ];
  const byId = id => HOMES.find(h => h.id === id);
  const S = store.get('homes', {owned: [], cur: null}); S.owned = S.owned || [];
  const save = () => {store.set('homes', S); ctx.emit && ctx.emit('homes', state());};
  const state = () => ({owned: S.owned.slice(), cur: S.cur});
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);

  function buy(id) {
    const h = byId(id); if (!h) return {ok: false, why: 'id', msg: '没有这套房'};
    if (S.owned.includes(id)) return {ok: false, why: 'owned', msg: '已经是你的了'};
    const W = ctx.wallet; if (W && !W.spend(h.price, '买房 · ' + h.n)) return {ok: false, why: 'money', msg: `钱不够：要 ¥${h.price}，手里 ¥${W.money}`};
    S.owned.push(id); if (!S.cur || !byId(S.cur) || byId(S.cur).price < h.price) S.cur = id; save();   // 买了更贵的，自动设为家
    toast('买下了 · ' + h.n, S.cur === id ? '已经设为你的家 · 按 H 回家' : '按 H 可以把它设为家');
    ctx.emit && ctx.emit('home_buy', id);
    return {ok: true, msg: '买下了'};
  }
  function setHome(id) {
    if (!S.owned.includes(id)) return {ok: false, why: 'not_owned', msg: '先买下来才能设为家'};
    S.cur = id; save(); toast('设为家 · ' + byId(id).n, '以后开局就在家门口，按 H 随时回家'); return {ok: true};
  }
  const tp = d => {if (!d) return; const sm = ctx.setMode || (window.__v2 && window.__v2.setMode); if (ctx.getMode && ctx.getMode() !== 'walk' && sm) sm('walk'); if (ctx.teleport) ctx.teleport(d.x, d.z); const P = ctx.__P; if (P) P.yaw = d.yaw;};
  function goHome() {
    const h = byId(S.cur); if (!h) {toast('还没有家', '按 H 看看能买哪套房'); return false;}
    tp(h.door); toast('到家了 · ' + h.n, h.tip || (h.id === 'bnb' ? '门口按 F 进屋睡觉' : h.id === 'conrad' ? '走近酒店入口，选 45F 海景套房' : '门口按 F 坐电梯上顶层')); return true;
  }
  function visit(id) {const h = byId(id); if (!h) return false; tp(h.door); toast(h.n, S.owned.includes(id) ? '这是你的房子' + (h.tip ? ' · ' + h.tip : '') : h.flat ? `样板间可以随便参观 · ${h.tip} · ¥${h.price}` : h.id === 'dijing' ? '样板间可以随便参观 · 门口按 F 坐电梯上顶层' : `还没买 · ¥${h.price} · 按 H 买下`); return true;}

  // ---- 睡觉的门禁：game.sleep() 先问这里（帝景苑样板间不能过夜；康莱德套房没包下要付一晚 ¥388；其它地方照旧）----
  function where() {
    const ind = ctx.indoor && ctx.indoor.state && ctx.indoor.state().on, P = ctx.__P;
    if (ind === 'penthouse') return 'dijing';
    for (const id in ctx.homeFlats || {}) if (ctx.homeFlats[id].inside(P)) return ctx.homeFlats[id].home || id;   // 房地产一期的新房子（home_flat.js）
    if (ind === 'tower' && P && ctx.towerA) {const f = (ctx.towerA.FL || []).find(q => q.k === 'room'); if (f && Math.abs(P.y - f.y) < 3) return 'conrad';}
    return null;
  }
  function sleepGate() {
    const w = where(); if (!w || S.owned.includes(w)) return null;
    if (w === 'dijing') return {ok: false, why: 'showroom', msg: '这是样板间：可以参观，不能过夜 · 买下帝景苑（¥6000，按 H）就是你的家'};
    if (w === 'conrad') return {ok: true, pay: 388, text: '康莱德海景套房 · 住一晚'};
    {const h = byId(w); if (h && h.flat) return {ok: false, why: 'showroom', msg: `这是样板间：可以参观，不能过夜 · 买下${h.n}（¥${h.price}，按 H）就是你的家`};}
    return null;
  }
  // 进帝景苑没买：提示一次「样板间参观中」
  let lastW = null;
  (ctx.onFrame = ctx.onFrame || []).push(() => {const w = where(); if (w !== lastW) {lastW = w; if (w === 'dijing' && !S.owned.includes('dijing')) toast('帝景苑 · 样板间参观中', '随便看 · 床不能睡 · 买下 ¥6000 就是你的家（按 H）');
    else if (w && byId(w) && byId(w).flat) toast(byId(w).n + (S.owned.includes(w) ? ' · 到家了' : ' · 样板间参观中'), S.owned.includes(w) ? '床、厨房、电视、热水澡都能用' : `随便看 · 床不能睡 · 买下 ¥${byId(w).price} 就是你的家（按 H）`);}});

  // ---- 民宿门口：一扇木门 + 「鹭岛民宿」招牌 + 一盏红灯笼；走近按 F ----
  {const g = new THREE.Group(), y = ctx.ground(BNB.x, BNB.z), yaw = Math.atan2(BNB.nx, BNB.nz);
    g.position.set(BNB.x + BNB.nx * .42, y, BNB.z + BNB.nz * .42);   // 楼面底下有一圈窗台线挑出来，门往外放 0.42 米压在它前面 g.rotation.y = yaw;
    const mt = c => {const m = new THREE.MeshStandardMaterial({color: c, roughness: .7}); m.userData.toy = true; return m;};
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.3, .12), mt('#6b4226')); door.position.set(0, 1.15, 0); g.add(door);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.55, .08), mt('#efe6d2')); frame.position.set(0, 1.27, -.03); g.add(frame);
    const [c, q] = ctx.cv(256, 96); q.fillStyle = '#5a3a22'; q.fillRect(0, 0, 256, 96); q.strokeStyle = '#d8b46a'; q.lineWidth = 6; q.strokeRect(6, 6, 244, 84);
    q.fillStyle = '#f6e3b4'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = 'bold 44px "Microsoft YaHei","PingFang SC",sans-serif'; q.fillText('鹭岛民宿', 128, 50);
    const sm = new THREE.MeshStandardMaterial({map: ctx.ctex(c, false), roughness: .7}); sm.userData.toy = true;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .52), sm); sign.position.set(0, 2.85, .08); g.add(sign);
    const lan = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 10), new THREE.MeshStandardMaterial({color: '#e0392b', emissive: '#ff5a3a', emissiveIntensity: .8})); lan.material.userData.toy = true; lan.scale.y = 1.2; lan.position.set(1.0, 2.4, .35); g.add(lan);
    if (refinedHome) doorFinish(ctx,g,yaw);
    if (crafted) {
      const brass = new THREE.MeshStandardMaterial({color:'#ca9c56',metalness:.52,roughness:.29});
      const rings = new THREE.InstancedMesh(new THREE.TorusGeometry(.2,.006,5,24).rotateX(Math.PI/2),brass,7);
      for(let k=-3;k<=3;k++){
        const r = Math.sqrt(1-(k*.26)**2);
        rings.setMatrixAt(k+3,new THREE.Matrix4().makeScale(r,1,r).setPosition(1,2.4+k*.0624,.35));
      }
      g.add(rings);
    }
    g.traverse(o => {if (o.isMesh) o.castShadow = true;}); scene.add(g);}

  // ---- 界面：门口 F 提示、H 房产菜单、睡觉过场 ----
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; document.body.appendChild(pr); let prK = '';
  const prompt = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  const mEl = document.createElement('div'); mEl.className = 'panel xmenu'; document.body.appendChild(mEl); let menu = null;
  mEl.addEventListener('click', e => {const r = e.target.closest('[data-i]'); if (!r || !menu) return; const it = menu.items[+r.dataset.i]; closeMenu(); if (it && it.act) it.act();});
  function openMenu(title, items, ft) {menu = {items}; mEl.innerHTML = `<div class="mhd">${title}</div>` + items.map((q, i) => `<div class="mi" data-i="${i}"><b>${i + 1}</b><span>${q.n}<small>${q.sub || ''}</small></span><i>›</i></div>`).join('') + `<div class="mft">${ft || '按数字键或点击选择 · <kbd>Esc</kbd> 关闭'}</div>`; mEl.style.display = 'block'; try {document.exitPointerLock();} catch (e) {}}
  const closeMenu = () => {menu = null; mEl.style.display = 'none';};
  const cut = document.createElement('div'); cut.style.cssText = 'position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;flex-direction:column;background:#0b1020;color:#fff;font:700 40px "Microsoft YaHei","PingFang SC",sans-serif;transition:opacity .6s';
  document.body.appendChild(cut);
  function sleepCut(text, mid) {cut.innerHTML = `<div>Zzz…</div><div style="font-size:18px;font-weight:400;margin-top:12px;opacity:.8">${text}</div>`; cut.style.display = 'flex'; cut.style.opacity = 0; requestAnimationFrame(() => {cut.style.opacity = 1;}); setTimeout(() => {mid && mid();}, 1500); setTimeout(() => {cut.style.opacity = 0;}, 2600); setTimeout(() => {cut.style.display = 'none';}, 3300);}
  function bnbSleep() {
    const g = ctx.game; if (!g || !g.sleep) return;
    const s = g.sleep({lateTod: true}); if (!s.ok) {toast(s.msg || '现在睡不着'); return;}
    sleepCut(s.morning ? '在民宿睡到天亮' : '在民宿睡了个午觉', () => {s.applyTod && s.applyTod(); toast(s.morning ? '早上好 · 沙坡尾' : '睡醒了', '体力回满了');});
  }
  function homeMenu() {
    const items = [];
    if (S.cur) items.push({n: '回家', sub: byId(S.cur).n + ' · 传送到家门口', act: goHome});
    for (const h of HOMES) {
      const own = S.owned.includes(h.id), cur = S.cur === h.id, tag = '★'.repeat(h.tier);
      if (!own) items.push({n: `买下 ${h.n}`, sub: `${tag} · ¥${h.price} · ${h.where}`, act: () => {const r = buy(h.id); if (!r.ok) toast('没买成', r.msg);}});
      else if (!cur) items.push({n: `设为家：${h.n}`, sub: `${tag} · 已拥有`, act: () => setHome(h.id)});
      items.push({n: (own ? '去 ' : h.id === 'dijing' ? '参观样板间 · ' : '去看看 · ') + h.n, sub: h.desc, act: () => visit(h.id)});
    }
    openMenu(`房产 · ${S.cur ? '家：' + byId(S.cur).n : '还没有家'}`, items.slice(0, 9), '买下的房子可以设为家：开局在家门口，按 H 随时回家 · 价格是游戏内示意价 · <kbd>Esc</kbd> 关闭');
  }
  // 民宿门口的 F
  let act = null;
  (ctx.onFrame = ctx.onFrame || []).push(() => {
    const P = ctx.__P, walk = ctx.getMode && ctx.getMode() === 'walk'; act = null;
    if (!P || !walk || menu) {prompt(''); return;}
    const d = HOMES[0].door; if (Math.hypot(P.x - d.x, P.z - d.z) < 2.6 && Math.abs(P.y - ctx.ground(d.x, d.z)) < 2) {
      if (S.owned.includes('bnb')) {prompt('进屋睡一觉', '鹭岛民宿 · 体力回满、时间快进'); act = bnbSleep;}
      else {prompt('鹭岛民宿 · 买下小屋', `¥${HOMES[0].price} · 买了就能在这儿睡觉`); act = () => {const r = buy('bnb'); if (!r.ok) toast('没买成', r.msg);};}
    } else prompt('');
  });
  addEventListener('keydown', e => {
    if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName || '')) return;
    const stop = () => {e.stopImmediatePropagation(); e.preventDefault();};
    if (menu) {const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (m) {const it = menu.items[+m[1] - 1]; if (it) {closeMenu(); it.act && it.act();} stop(); return;} if (e.code === 'Escape' || e.code === 'KeyH') {closeMenu(); stop(); return;} return;}
    if (e.code === 'KeyH' && !e.repeat && ctx.getMode && ctx.getMode() !== 'fly') {const api = ctx.homes; if (api && api.openApp) api.openApp(); else homeMenu(); stop(); return;}   // UI设计 12-03：H 打开手机里的「房产」App（phone_ui.js），没有就用原来的菜单
    if (e.code === 'KeyF' && act && !e.repeat) {const f = act; act = null; f(); stop();}
  }, true);

  // ---- 开局在家门口：有家的话，加载完（新手教学没在跑）传送过去一次 ----
  if (S.cur && !/[?&]nohome\b/.test(location.search)) {let n = 0; const t = setInterval(() => {n++;
    const tut = document.querySelector('.xtut, #xtut'), ready = ctx.__P && ctx.getMode && ctx.getMode() === 'walk' && !document.getElementById('load');
    if (ctx._skipAutoHome) {clearInterval(t); return;}   // 玩法设计 12-06：开局还没回家之前玩家已经用「去玩」传送走了，就别再把人拉回家（用户：第一次去玩总回帝景苑）
    if (ready && !tut) {clearInterval(t); goHome();} else if (n > 60) clearInterval(t);}, 1000);}

  // 置物架（shelf.js）用：玩家现在是不是在自己买下的家里（帝景苑 / 康莱德套房按室内判断，民宿按门口 10 米）
  const inHome = () => {const w = where(); if (w && S.owned.includes(w)) return w; const P = ctx.__P, d = HOMES[0].door; if (P && S.owned.includes('bnb') && Math.hypot(P.x - d.x, P.z - d.z) < 10 && Math.abs(P.y - ctx.ground(d.x, d.z)) < 2) return 'bnb'; return null;};
  // 玩法设计 12-03：家里的置物架、送手信给熟人（《玩法设计-背包物品用途方案》）
  import('./shelf.js?v=1012').then(m => m.makeShelf(ctx)).catch(e => console.error('置物架', e));
  import('./jobs.js?v=1012').then(m => m.makeJobs(ctx)).catch(e => console.error('打工', e));   // 玩法设计 12-03：打工（摇奶茶、后厨、服务员、送快递）
  import('./gifts.js?v=1012').then(m => m.makeGifts(ctx)).catch(e => console.error('送手信', e));
  // 放大户型后，返回位置取各楼当前的单元门站点，避免旧坐标落在墙后。
  const entrance=(id,home)=>{
    if(!home)return;
    const door=id==='taiwan'?{...home.gate,yaw:byId(id).door.yaw}:id==='jinshang'?home.stand(home.UNITS[home.pick()]?.J||'J1'):home.stand;
    if(door)Object.assign(byId(id).door,door);
  };
  // 生图建模 12-10 房地产一期：各小区的楼和室内（楼的外壳开局就盖，室内走近 120 米再搭）
  import('./home_lianban.js?v=1012').then(m => entrance('lianban',m.makeLianban(ctx))).catch(e => console.error('莲坂小区', e));
  import('./home_shangcheng.js?v=1012').then(m => entrance('shangcheng',m.makeShangcheng(ctx))).catch(e => console.error('国贸上城', e));
  import('./home_hupan.js?v=1012').then(m => entrance('hupan',m.makeHupan(ctx))).catch(e => console.error('湖畔润璟', e));
  import('./home_taiwan.js?v=1012').then(m => entrance('taiwan',m.makeTaiwan(ctx))).catch(e => console.error('台湾山庄', e));
  import('./home_jinshang.js?v=1012').then(m => entrance('jinshang',m.makeJinshang(ctx))).catch(e => console.error('金尚小区', e));
  const plan = id => PLANS[id] ? {url: planURL(id), ...PLANS[id], more: (PLANS[id].more || []).map(k => planURL(k))} : null;   // more：别墅这种几层的，二楼三楼的户型图   // 「房产」App 的户型图
  const communities=neighbourhoods(ctx);
  return ctx.homes = {communities, HOMES, state, buy, setHome, goHome, visit, sleepGate, open: homeMenu, close: closeMenu, byId, where, inHome, plan};
}

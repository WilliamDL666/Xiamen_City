// 四座新商场（mall_core.js）店里的「动手」互动：每个业态一种，同业态共用玩法、内容按店变（生图建模 12-23，总策划）
//   服装：挑一件 → 小人走进试衣间 → 出来站镜子前，← → 转身前后看 → 买或放回
//   包和鞋：从架上拿 → 背上 / 穿上站镜子前，C 换颜色 → 买或放回
//   眼镜：视力表小测（按 E 开口方向）→ 测出度数 → 挑镜框戴上照镜子
//   美妆：前调、中调、后调各挑一样，倒进瓶子，自己起名
//   珠宝：戒指刻字；腕表珠宝这家是试戴近景（选表盘、表带、盘面颜色）
//   生活馆：自己倒一支蜡烛（选模具、香味、颜色，按住空格倒蜡到线）
//   茶饮：自己配一杯（茶底、小料、甜度、冰量），带盖吸管分层杯
//   B1（12-23）：甜品裱蛋糕、烘焙烤面包、咖啡拉拿铁、果汁榨一杯、茶冲工夫茶、面馆餐室配一碗、花店包花、文具书店盖手账、超市照单买菜 + 自助结账、下沉花园露营烤串
//   L2（12-23）：运动店投篮机、设计师店印 T 恤（买下当场穿上）、潮玩店拆盲盒（七只收集，一只隐藏款）
//   吃喝点单（serveFood）：端上来的画面就是菜单图标那一幅（mall_menus.js 的 foodArt）放大
// 镜头：ctx.cutscene 接管（人站住、键盘不走路）；3D 段放一个照着玩家外观捏的小人（avatar_parts.js 的 build），玩家本人这时候是藏着的
import {sharedUI} from './mall_act.js?v=1012';
import {makeAvatarParts, normLook} from './avatar_parts.js?v=1012';
import {goodsIcon, foodArt} from './mall_menus.js?v=1012';
import {menuPicture} from './product_cards.js?v=1012';
import {milkGlass} from './milk_glass.js?v=1012';

const FONT = '"Microsoft YaHei","PingFang SC","SimHei",sans-serif';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
let parts = null;

// 业态 → 动手互动在菜单里的那一行
export const PLAY_ENTRY = {
  piano: {n: '动手 · 弹一段曲子', sub: '挑一首，跟着亮的键弹', g: '🎹', c: '#6a2a3a'},
  pcbuild: {n: '动手 · 装一台电脑', sub: '按顺序装零件，点亮灯效', g: '🖥', c: '#1f6a72'},
  bookmark: {n: '动手 · 做一张书签', sub: '选纸、贴压花、系绳、写一句', g: '🔖', c: '#2f6a9a'},
  wear: {n: '动手 · 进试衣间', sub: '挑一件，换上，镜子前转一圈', g: '👕', c: '#c97a4a'},
  bag: {n: '动手 · 拿下来试背', sub: '背上 / 穿上照镜子，可换颜色', g: '👜', c: '#a0622e'},
  glasses: {n: '动手 · 测视力配镜', sub: '视力表小测，测完挑镜框', g: '👓', c: '#3d6a8a'},
  beauty: {n: '动手 · 调一瓶香水', sub: '前调、中调、后调，自己起名', g: '🧪', c: '#c77a9a'},
  jewel: {n: '动手 · 戒指刻字', sub: '选金属，刻上一句话', g: '💍', c: '#b8923a'},
  watch: {n: '动手 · 试戴腕表', sub: '近看手腕，选表盘、表带', g: '⌚', c: '#2a3a4a'},
  home: {n: '动手 · 倒一支蜡烛', sub: '选模具、香味和颜色', g: '🕯', c: '#c9a06a'},
  drink: {n: '动手 · 自己配一杯', sub: '茶底、小料、甜度、冰量', g: '🧋', c: '#d58e43'},
  // B1（12-23）
  cake: {n: '动手 · 裱一个蛋糕', sub: '转台上挤奶油花、放水果、写字', g: '🎂', c: '#e8909a'},
  bake: {n: '动手 · 烤一炉面包', sub: '揉面、刷蛋液、看颜色出炉', g: '🥐', c: '#c98d5e'},
  latte: {n: '动手 · 拉一杯拿铁', sub: '选豆子和奶，倒奶时晃出图案', g: '☕', c: '#8a5a3a'},
  juice: {n: '动手 · 榨一杯果汁', sub: '挑三样水果，打匀装瓶起名', g: '🧃', c: '#ff9a2a'},
  gongfu: {n: '动手 · 冲一泡工夫茶', sub: '烫杯、看秒数出汤、三杯分匀', g: '🍵', c: '#6b8a4a'},
  bowl: {n: '动手 · 自己配一碗', sub: '主食、汤底或主菜、浇头，看火候', g: '🍜', c: '#c8643c'},
  bouquet: {n: '动手 · 包一束花', sub: '挑花、配叶、包装纸、丝带、卡片', g: '💐', c: '#d16b86'},
  journal: {n: '动手 · 盖一页手账', sub: '选图案盖章、贴胶带、写标题', g: '📒', c: '#2f4a6b'},
  shoplist: {n: '动手 · 照单买菜', sub: '推车找齐购物单，自助结账扫码', g: '🛒', c: '#2f7a4a'},
  bbq: {n: '动手 · 露营烤串', sub: '四串轮流翻面，两面金黄就好', g: '🍢', c: '#c8402a'},
  // L2（12-23）
  hoop: {n: '动手 · 投篮机', sub: '定角度、定力度，五投三中送护腕', g: '🏀', c: '#e8743a'},
  tee: {n: '动手 · 印一件 T 恤', sub: '选底色、印图案、写一句，买下就穿上', g: '👕', c: '#2f4a6b'},
  blind: {n: '动手 · 拆盲盒', sub: '九个盒子挑一个，撕开看抽到谁', g: '🎁', c: '#8a6ab0'},
};
export const playKind = o => {const n = o.name + ' ' + (o.type || ''); if (o.name === '腕表珠宝') return 'watch';
  if (o.cat === 'music') return 'piano'; if (o.cat === 'tech') return 'pcbuild'; if (o.cat === 'book' && o.k === 3) return 'bookmark';   // L3（12-24）
  if (o.cat === 'cake') return /饼|烘焙|面包/.test(n) ? 'bake' : 'cake'; if (o.cat === 'dine') return 'bowl'; if (o.cat === 'flower') return 'bouquet'; if (o.cat === 'book') return 'journal'; if (o.cat === 'market') return 'shoplist';
  if (o.cat === 'drink' && !/喜茶/.test(o.name)) return /咖啡|TIMS/i.test(n) ? 'latte' : /果汁|Juicy|鲜果/i.test(n) ? 'juice' : 'gongfu';
  if (o.cat === 'toy') return 'blind'; if (o.cat === 'wear' && /运动/.test(o.type || '')) return 'hoop'; if (o.cat === 'wear' && /设计师/.test(o.type || '')) return 'tee';   // L2（12-23）
  return PLAY_ENTRY[o.cat] ? o.cat : null;};

export function makePlay(ctx, {toW, Y0}) {
  const T = ctx.THREE, say = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const buy = (o, it) => {const g = ctx.game; if (!g || !g.consume) return true; const r = g.consume(Object.assign({where: o.name}, it)); if (!r.ok) say(r.msg || '买不了'); return r.ok;};
  let cur = null, curO = null;   // 正在玩的：{end()}
  // ---------- 店里的坐标 ----------
  const at = (o, u, v, dy = 0) => {const w = o.fit.w, x = w.mx + w.tx * u - w.nx * v, z = w.mz + w.tz * u - w.nz * v, p = toW(x, z); return new T.Vector3(p[0], Y0 + o.y + dy, p[1]);};
  const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  // ---------- 面板（和商场其他面板同一个样式） ----------
  let pan = null, keyFn = null, frameFn = null;
  const onKey = e => {if (!cur) return; const typing = e.target && /INPUT|TEXTAREA/.test(e.target.tagName);
    if (e.code === 'Escape') {e.stopImmediatePropagation(); e.preventDefault(); stop(); return;}
    if (typing) {e.stopImmediatePropagation(); if (e.code === 'Enter' && keyFn) {keyFn('Enter'); e.preventDefault();} return;}
    e.stopImmediatePropagation(); e.preventDefault(); if (keyFn) keyFn(e.code, true);};
  const onUp = e => {if (!cur || (e.target && /INPUT/.test(e.target.tagName))) return; e.stopImmediatePropagation(); if (keyFn && /^(Arrow|KeyA$|KeyD$|Space$)/.test(e.code)) keyFn(e.code, false);};   // 只有按住类的键才要松开事件
  addEventListener('keydown', onKey, true); addEventListener('keyup', onUp, true);
  (ctx.onFrame = ctx.onFrame || []).push(dt => {if (cur && frameFn) frameFn(Math.min(.1, dt || .016));});
  function panel(title, icon, html, wide = false) {if (pan) pan.remove(); pan = document.createElement('div'); pan.className = 'xmgate panel'; pan.style.width = wide ? 'min(640px,calc(100vw - 40px))' : 'min(460px,calc(100vw - 40px))';
    pan.innerHTML = `<div class="hd"><h2><i>${icon}</i>${esc(title)}</h2></div><button class="x" title="不玩了（Esc）">✕</button>${html}`;
    pan.querySelector('.x').addEventListener('click', () => stop()); document.body.appendChild(pan); try {document.exitPointerLock && document.exitPointerLock();} catch (e) {} return pan;}
  // 选项按钮行：items [{n, sub, art}]，点了调 pick(i)
  const rows = items => `<div class="grid">${items.map((it, k) => `<button class="st" data-k="${k}"><kbd>${k + 1}</kbd>${it.art ? `<img src="${it.art}" alt="" style="width:48px;height:48px;object-fit:contain;flex:none">` : ''}<span class="tx"><b>${esc(it.n)}</b><small>${esc(it.sub || '')}</small></span></button>`).join('')}</div>`;
  function choose(title, icon, sub, items, pick) {const p = panel(title, icon, `<div class="sub"><b>${esc(sub)}</b></div>${rows(items)}<div class="ft" style="font-size:12px;opacity:.75;margin-top:6px">点一下或按数字键 · <kbd>Esc</kbd> 不玩了</div>`);
    p.addEventListener('click', e => {const b = e.target.closest('[data-k]'); if (b) pick(+b.dataset.k);});
    keyFn = c => {const n = /^Digit(\d)$/.exec(c); if (n && +n[1] >= 1 && +n[1] <= items.length) pick(+n[1] - 1);};}
  function hud(html) {if (pan) pan.remove(); pan = document.createElement('div'); pan.className = 'panel'; pan.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:13;padding:10px 18px;font-weight:700;text-align:center;max-width:min(680px,calc(100vw - 30px))'; pan.innerHTML = html; document.body.appendChild(pan); return pan;}
  // 镜子：画面四周一圈木框 + 微微的反光
  let mirrorEl = null; const mirror = on => {if (on && !mirrorEl) {mirrorEl = document.createElement('div'); mirrorEl.style.cssText = 'position:fixed;inset:5vh 22vw 13vh;border:14px solid #b8925a;border-radius:16px;box-shadow:0 0 0 4px #6b4a2a,inset 0 0 60px rgba(255,255,255,.18),0 0 0 100vmax rgba(20,16,12,.55);pointer-events:none;z-index:11';
    mirrorEl.innerHTML = '<div style="position:absolute;inset:0;background:linear-gradient(115deg,rgba(255,255,255,.10) 0 18%,transparent 18% 60%,rgba(255,255,255,.07) 60% 66%,transparent 66%)"></div>'; document.body.appendChild(mirrorEl);}
    if (!on && mirrorEl) {mirrorEl.remove(); mirrorEl = null;}};
  // ---------- 小人（照着玩家外观捏，可以换装） ----------
  let doll = null; const look = () => (ctx.wear && ctx.wear.look && ctx.wear.look()) || (ctx.avatar && ctx.avatar.get && ctx.avatar.get()) || {};   // 身上正穿着的（买过换过的），不是捏脸时的底子
  function setDoll(patch, pos, yaw) {if (!parts) parts = makeAvatarParts(T); const old = doll; const L = normLook(Object.assign({}, look(), patch || {}));
    doll = parts.build(L); doll.scale.set(L.w, L.k, L.w); doll.userData.k = L.k; doll.traverse(m => {if (m.isMesh) {m.castShadow = false; m.frustumCulled = false;}});
    if (old) {doll.position.copy(old.position); doll.rotation.y = old.rotation.y; dropDoll(old);} if (pos) doll.position.copy(pos); if (yaw !== undefined) doll.rotation.y = yaw; ctx.scene.add(doll); return doll;}
  function dropDoll(d = doll) {if (!d) return; ctx.scene.remove(d); if (d.userData.disposeRig) d.userData.disposeRig(); else d.traverse(m => {if (m.isMesh && m.geometry) m.geometry.dispose();}); if (d === doll) doll = null;}
  // ---------- 镜头 ----------
  const cam = {p: new T.Vector3(), t: new T.Vector3(), P: new T.Vector3(), Tt: new T.Vector3(), snap: true};
  const tick = dt => {const c = ctx.camera, a = cam.snap ? 1 : 1 - Math.exp(-dt * 5); cam.snap = false; cam.p.lerp(cam.P, a); cam.t.lerp(cam.Tt, a); c.position.copy(cam.p); c.lookAt(cam.t); c.updateMatrixWorld();};
  tick.focusCamera = true;
  const aim = (p, t, snap = false) => {cam.P.copy(p); cam.Tt.copy(t); if (snap) {cam.p.copy(p); cam.t.copy(t); cam.snap = true;}};
  // ---------- 开始 / 结束 ----------
  function begin() {stop(); sharedUI(ctx).close(); cur = {}; ctx.cutscene = tick; const c = ctx.camera; cam.p.copy(c.position); cam.P.copy(c.position); const d = new T.Vector3(); c.getWorldDirection(d); cam.t.copy(c.position).add(d); cam.Tt.copy(cam.t);}
  function stop() {if (!cur) return; cur = null; keyFn = frameFn = null; drop(); if (pan) {pan.remove(); pan = null;} mirror(false); dropDoll(); if (ctx.cutscene === tick) ctx.cutscene = null;}
  // 小人走一段：from → to，走完调 done
  function walk(from, to, sec, done) {const d = doll; d.position.copy(from); d.rotation.y = yawTo(from, to); let t = 0;
    frameFn = dt => {t += dt; const k = Math.min(1, t / sec); d.position.lerpVectors(from, to, k); d.position.y = from.y + Math.abs(Math.sin(t * 9)) * .03;
      aim(curO ? at(curO, 0, .5, 1.85) : d.position.clone().setY(d.position.y + 1.8), d.position.clone().setY(d.position.y + .9));   // 镜头站在店门里头（不会钻进墙和天花），转着看人走
      if (k >= 1) {d.position.y = from.y; frameFn = null; done();}};}
  // 镜子前：小人面朝镜子（镜头当镜子），← → 转身；opts.keys 额外的键
  function atMirror(o, pos, faceYaw, title, lines, keys) {doll.position.copy(pos); doll.rotation.y = faceYaw; mirror(true); let spin = 0, auto = 1.2;
    const f = new T.Vector3(Math.sin(faceYaw), 0, Math.cos(faceYaw)), k = doll.userData.k || 1, close = keys.close || false;
    aim(pos.clone().addScaledVector(f, close ? 1.05 : keys.dist || 2.5).setY(pos.y + (close ? 1.42 : 1.15) * k), pos.clone().setY(pos.y + (close ? 1.4 : .92) * k), true);
    const draw = () => hud(`<div style="font-size:15px;margin-bottom:4px">${title()}</div><div style="font-size:13px;opacity:.85">← → 转身前后看 · ${lines()} · <kbd>Esc</kbd> 放回去</div>`); draw();
    frameFn = dt => {if (!doll) return; if (auto > 0) {auto -= dt; doll.rotation.y = faceYaw + Math.sin((1.2 - auto) / 1.2 * Math.PI) * .5;} else doll.rotation.y += spin * dt * 2.2;};
    keyFn = (c, down) => {if (c === 'ArrowLeft' || c === 'KeyA') {spin = down ? -1 : 0; auto = 0;} else if (c === 'ArrowRight' || c === 'KeyD') {spin = down ? 1 : 0; auto = 0;} else if (down && keys[c]) {keys[c](); if (cur) draw();}};}
  // 照镜子的地方：门里 1.6 米的中间过道，人朝门口站；镜头（＝镜子）在门外走廊上往店里看，店里的桌子、店员挡不着
  const mirrorSpot = o => {const v = 1.6; return {pos: at(o, 0, v), face: yawTo(at(o, 0, v), at(o, 0, v - 1)), dist: 2.4};};
  const tryOn = (o, it, extra = {}) => {const p = Object.assign({}, it.wear || {}, extra); if (!it.wear && it.m) {if (it.m.t === 'bag') Object.assign(p, {bag: it.m.k === 4 ? 'backpack' : 'tote', bagColor: it.m.c}); if (it.m.t === 'shoe') Object.assign(p, {shoe: it.m.k === 2 || it.m.k === 3 ? 'canvas' : 'sneaker', shoeColor: it.m.c}); if (it.m.t === 'glasses') p.glasses = it.m.k === 3 ? 'sun' : 'frame';} return p;};
  function sell(o, it, patch, nameOverride) {const n = nameOverride || it.n; if (!buy(o, {n, p: it.p, kind: 'bag', id: it.id || ('wear_' + o.key + '_' + n), d: o.name + (it.wear ? ' 买的衣服' : ' · ' + (it.d || ''))})) return false;
    if (patch && ctx.wear) ctx.wear.set(patch); say(`买下「${n}」${patch ? '，当场穿上了' : ''}`, patch ? '也放进了背包 · 帝景苑衣帽间里随时换' : '放进背包了'); return true;}
  // =============== 服装：试衣间 ===============
  function wear(o) {const goods = o.goods.filter(it => it.wear); const pl = ctx.__P;
    choose('挑一件去试', '👕', `${o.name} · 从架上挑一件`, goods.map(it => ({n: it.n, sub: '¥' + it.p, art: goodsIcon(it.m)})), i => {const it = goods[i]; keyFn = null; if (pan) {pan.remove(); pan = null;}
      const {hw, D} = o.fit, rm = o.room || [-hw * .4, D - 1.6], room = at(o, rm[0], rm[1] + .95), door = at(o, rm[0], rm[1]);
      const start = pl ? new T.Vector3(pl.x, Y0 + o.y, pl.z) : at(o, 0, 1.2); setDoll(null, start);
      hud(`拿着「${esc(it.n)}」去试衣间……`); walk(start, door, Math.max(1.2, start.distanceTo(door) / 1.6), () => {
        doll.visible = false; hud('试衣间里 · 换衣服……'); aim(at(o, 0, .5, 1.85), room.clone().setY(room.y + 1.1));
        let t = 0; frameFn = dt => {t += dt; if (t > 1.6) {frameFn = null; setDoll(tryOn(o, it)); doll.visible = true; const ms = mirrorSpot(o); hud(`换好「${esc(it.n)}」了，去镜子前看看`);
          walk(door, ms.pos, Math.max(1, door.distanceTo(ms.pos) / 1.5), () => atMirror(o, ms.pos, ms.face, () => `穿着「${esc(it.n)}」· ¥${it.p}`, () => '<kbd>1</kbd> 买下 · <kbd>2</kbd> 再换一件',
            {dist: ms.dist, Digit1: () => {if (sell(o, it, it.wear)) stop();}, Digit2: () => {mirror(false); dropDoll(); wear(o);}}));}};});});}
  // =============== 包和鞋：拿下来试 ===============
  function bagTry(o) {const goods = o.goods; const ms = mirrorSpot(o);
    choose('从架上拿一个', '👜', `${o.name} · 背上或穿上照镜子`, goods.map(it => ({n: it.n, sub: '¥' + it.p, art: goodsIcon(it.m)})), i => {const it = goods[i]; keyFn = null;
      const alts = [it.m.c, '#2a2b2f', '#c9a37a', '#8a2f3a', '#e8e2d6', '#3d5a7a'].filter((c, j, a) => a.indexOf(c) === j); let ci = 0;
      const cname = c => ({'#2a2b2f': '黑', '#c9a37a': '驼色', '#8a2f3a': '酒红', '#e8e2d6': '米白', '#3d5a7a': '雾蓝'}[c] || '原色');
      const patch = () => {const p = tryOn(o, it); for (const k of ['bagColor', 'shoeColor']) if (p[k]) p[k] = alts[ci]; return p;};
      setDoll(patch(), ms.pos, ms.face); atMirror(o, ms.pos, ms.face, () => `「${esc(ci ? it.n.replace(/（.*）/, '') : it.n)}」· ${cname(alts[ci])} · ¥${it.p}`, () => '<kbd>↑</kbd><kbd>↓</kbd> 换颜色 · <kbd>1</kbd> 买下 · <kbd>2</kbd> 换一个',
        {dist: ms.dist, ArrowUp: () => {ci = (ci + 1) % alts.length; const y = doll.rotation.y; setDoll(patch(), ms.pos, y);}, ArrowDown: () => {ci = (ci + alts.length - 1) % alts.length; const y = doll.rotation.y; setDoll(patch(), ms.pos, y);},
          Digit1: () => {const n = ci ? `${it.n.replace(/（.*）/, '')}（${cname(alts[ci])}）` : it.n; if (sell(o, Object.assign({}, it, {id: it.id ? it.id + '_' + ci : undefined}), patch(), n)) stop();}, Digit2: () => {mirror(false); dropDoll(); bagTry(o);}});});}
  // =============== 画布小游戏的壳 ===============
  function canvasGame(title, icon, W, H, draw, key, foot) {if (curO && curO.fit) aim(at(curO, 0, .6, 1.7), at(curO, 0, curO.fit.D * .8, 1.15));   // 面板后面是店里（原来停在玩家镜头，朝外时会看到商场外面）
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.style.cssText = 'display:block;margin:8px auto 0;border-radius:12px;max-width:100%';
    const p = panel(title, icon, '', true); p.appendChild(cv); const ft = document.createElement('div'); ft.style.cssText = 'font-size:13px;font-weight:700;text-align:center;margin-top:8px;opacity:.85'; p.appendChild(ft);
    const g = cv.getContext('2d'); let t = 0; frameFn = dt => {t += dt; draw(g, t, dt); ft.innerHTML = foot();}; keyFn = key; draw(g, 0, 0); ft.innerHTML = foot(); return {cv, p, ft};}
  const askName = (p, def, ok) => {const box = document.createElement('div'); box.style.cssText = 'display:flex;gap:8px;justify-content:center;margin-top:8px';
    box.innerHTML = `<input maxlength="10" value="${esc(def)}" style="font:700 16px ${FONT};padding:6px 10px;border-radius:8px;border:2px solid #d9c4a8;width:200px"><button class="st" style="padding:6px 14px"><b>就叫这个</b></button>`;
    p.appendChild(box); const inp = box.querySelector('input'); setTimeout(() => {inp.focus(); inp.select();}, 30); const go = () => {const v = (inp.value || def).trim().slice(0, 10) || def; inp.blur(); box.remove(); ok(v);} /* 起好名字输入框就收掉，不然按 1 会打进框里 */; box.querySelector('button').addEventListener('click', go); keyFn = c => {if (c === 'Enter') go();};};
  // =============== 眼镜：视力表 → 配镜 ===============
  function eyes(o) {const DIRS = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'] /* E 不转时开口朝右，画布顺时针转 */, ROW = [4.0, 4.3, 4.6, 4.8, 5.0, 5.1, 5.2]; let row = 0, dir = 0, miss = 0, done = false, flash = 0, fr = 0, lastOk = 3.8;
    const next = () => {dir = Math.floor(Math.random() * 4);}; next();
    const draw = (g, t) => {g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, 560, 340); g.fillStyle = '#2a2b2f'; g.font = `700 15px ${FONT}`; g.fillText(`${o.name} · 视力表`, 16, 26);
      if (flash > 0) {flash -= .03; g.fillStyle = `rgba(${miss ? '220,60,60' : '60,180,90'},${Math.max(0, flash) * .45})`; g.fillRect(150, 60 + fr * 40 - 18, 280, 36);}   // 刚答的那一行闪一下（对绿错红），画在字底下
      for (let i = 0; i < ROW.length; i++) {const y = 60 + i * 40, s = 30 - i * 3.6; if (i === row && !done) {g.fillStyle = '#ffe9b8'; g.fillRect(150, y - 18, 280, 36);} g.fillStyle = '#8a8e92'; g.fillText(ROW[i].toFixed(1), 446, y + 5);
        for (let j = 0; j < (i < 2 ? 2 : 4); j++) {const x = 220 + j * 50 - (i < 2 ? -25 : 0); drawE(g, x, y, s, i === row && j === 0 && !done ? dir : (i * 3 + j) % 4, i <= row || done ? '#1d1d1f' : '#c9ccd0');}}
      if (done) {g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(90, 110, 380, 120); g.fillStyle = '#1d1d1f'; g.font = `800 22px ${FONT}`; const dg = Math.max(0, Math.round((5.0 - lastOk) * 10) * 50);
        g.fillText(`视力 ${lastOk.toFixed(1)} · ${dg ? '近视 ' + dg + ' 度' : '不用配度数'}`, 120, 160); g.font = `700 15px ${FONT}`; g.fillText('按 1 去挑镜框（度数给你配好）', 120, 200);}};
    function drawE(g, x, y, s, d, col) {g.save(); g.translate(x, y); g.rotate(d * Math.PI / 2); g.fillStyle = col; const u = s / 5; g.fillRect(-s / 2, -s / 2, u, s); for (let k = 0; k < 3; k++) g.fillRect(-s / 2, -s / 2 + k * 2 * u, s, u); g.restore();}
    canvasGame('测视力', '👓', 560, 340, draw, (c, down) => {if (!down) return; if (done) {if (c === 'Digit1') frames(o, Math.max(0, Math.round((5.0 - lastOk) * 10) * 50)); return;}
      const k = DIRS.indexOf(c); if (k < 0) return; fr = row; if (k === dir) {lastOk = ROW[row]; flash = 1; miss = 0; row++; if (row >= ROW.length) done = true; else next();} else {miss++; flash = 1; if (miss >= 2) done = true; else next();}},
    () => done ? '测完了' : '看高亮那一行第一个 E：<kbd>↑</kbd><kbd>→</kbd><kbd>↓</kbd><kbd>←</kbd> 按它开口的方向 · 错两次就停');}
  function frames(o, deg) {const goods = o.goods.filter(it => it.m && it.m.t === 'glasses'), ms = mirrorSpot(o);
    choose('挑镜框', '👓', deg ? `已配 ${deg} 度 · 挑一副戴上看看` : '不用度数 · 挑一副戴上看看', goods.map(it => ({n: it.n, sub: '¥' + it.p, art: goodsIcon(it.m)})), i => {const it = goods[i]; keyFn = null;
      setDoll(tryOn(o, it), ms.pos, ms.face); atMirror(o, ms.pos, ms.face, () => `戴着「${esc(it.n)}」${deg ? ' · ' + deg + ' 度' : ''} · ¥${it.p}`, () => '<kbd>1</kbd> 配这副 · <kbd>2</kbd> 换一副',
        {close: true, Digit1: () => {if (sell(o, it, tryOn(o, it), deg && !/墨镜/.test(it.n) ? `${it.n.replace(/（.*）/, '')}（${deg} 度）` : it.n)) stop();}, Digit2: () => {mirror(false); dropDoll(); frames(o, deg);}});});}
  // =============== 美妆：调香水 ===============
  function perfume(o) {const NOTE = [[['柑橘', '#ffb84a'], ['海盐', '#8ec8e8'], ['佛手柑', '#c8e070'], ['粉红胡椒', '#f08aa0']], [['白茶', '#e8e0c0'], ['玫瑰', '#e86a8a'], ['茉莉', '#f8f0d0'], ['无花果', '#a8c070']],
      [['雪松', '#b08a5a'], ['檀香', '#d0a070'], ['麝香', '#e8d8e0'], ['琥珀', '#e8a040']]], STEP = ['前调', '中调', '后调'];
    let st = 0, sel = [-1, -1, -1], hi = 0, pour = 0, named = null; const bottleK = Math.floor(Math.random() * 3);
    const draw = (g, t, dt) => {g.fillStyle = '#fbf6f2'; g.fillRect(0, 0, 560, 340); const bx = 360, by = 70, bw = 130, bh = 200;
      g.fillStyle = '#e8eef0'; g.beginPath(); if (bottleK === 1) g.ellipse(bx + bw / 2, by + bh / 2 + 20, bw / 2, bh / 2 - 10, 0, 0, 7); else g.roundRect(bx, by + 20, bw, bh - 20, bottleK ? 40 : 14); g.fill();
      let fill = 0; for (let i = 0; i < 3; i++) if (sel[i] >= 0) {const h = i < st ? 1 : Math.min(1, pour); g.fillStyle = NOTE[i][sel[i]][1]; const hh = (bh - 40) / 3 * h; g.fillRect(bx + 8, by + bh - 8 - fill - hh, bw - 16, hh); fill += hh;}
      if (st < 3 && sel[st] >= 0) pour = Math.min(1, pour + dt * 1.5);
      g.fillStyle = '#c9a35a'; g.fillRect(bx + bw / 2 - 20, by - 2, 40, 26); g.fillRect(bx + bw / 2 - 8, by - 26, 16, 26);
      if (named) {g.fillStyle = '#fff'; g.fillRect(bx + 14, by + 110, bw - 28, 40); g.fillStyle = '#1d1d1f'; g.font = `800 15px ${FONT}`; g.textAlign = 'center'; g.fillText(named, bx + bw / 2, by + 136); g.textAlign = 'left';}
      g.fillStyle = '#1d1d1f'; g.font = `800 18px ${FONT}`; g.fillText(st < 3 ? `第 ${st + 1} 步 · 挑${STEP[st]}` : named ? '调好了' : '给它起个名字', 24, 40);
      if (st < 3) NOTE[st].forEach(([n, c], i) => {const y = 70 + i * 60; g.fillStyle = i === hi ? '#ffe9b8' : '#fff'; g.fillRect(24, y, 280, 50); g.fillStyle = c; g.beginPath(); g.arc(52, y + 25, 16, 0, 7); g.fill(); g.fillStyle = '#1d1d1f'; g.font = `700 17px ${FONT}`; g.fillText(`${i + 1}  ${n}`, 80, y + 31);});
      else for (let i = 0; i < 3; i++) {g.fillStyle = '#5a4a40'; g.font = `700 15px ${FONT}`; g.fillText(`${STEP[i]}：${NOTE[i][sel[i]][0]}`, 24, 90 + i * 30);}};
    const pick = i => {if (st >= 3) return; sel[st] = i; pour = 0; setTimeout(() => {if (cur && st < 3) {st++; hi = 0; if (st === 3) askName(G.p, `${NOTE[0][sel[0]][0]}${NOTE[1][sel[1]][0]}`, n => {named = n; keyFn = c => {if (c === 'Digit1' && buy(o, {n: `自调香水「${n}」`, p: 520, kind: 'bag', id: 'pj_perfume_' + n, d: `${o.name} · ${sel.map((s, j) => NOTE[j][s][0]).join(' / ')}`})) {say(`调好了「${n}」`, '放进背包了'); stop();}};});}}, 700);};
    const G = canvasGame('调一瓶香水', '🧪', 560, 340, draw, (c, down) => {if (!down || st >= 3) return; const n = /^Digit(\d)$/.exec(c); if (n && +n[1] <= 4) pick(+n[1] - 1); if (c === 'ArrowUp') hi = (hi + 3) % 4; if (c === 'ArrowDown') hi = (hi + 1) % 4; if (c === 'Enter' || c === 'Space') pick(hi);},
      () => st < 3 ? '按 <kbd>1</kbd>～<kbd>4</kbd> 选一样，倒进瓶子' : named ? `<kbd>1</kbd> 装瓶带走 ¥520 · <kbd>Esc</kbd> 算了` : '起好名字按回车');
    G.cv.addEventListener('click', e => {const r = G.cv.getBoundingClientRect(), x = (e.clientX - r.left) * 560 / r.width, y = (e.clientY - r.top) * 340 / r.height; if (x < 310 && y > 70) pick(Math.min(3, Math.floor((y - 70) / 60)));});}
  // =============== 珠宝：戒指刻字 ===============
  function ring(o) {const MET = [['铂金', '#e4e8ec', 2980], ['18K 金', '#e8c46a', 2580], ['玫瑰金', '#e8b4a0', 2580]]; let mi = 0, text = '', stage = 0;
    const draw = (g, t) => {g.fillStyle = '#1f1c22'; g.fillRect(0, 0, 560, 340); const [mn, mc] = MET[mi]; const cx = 280, cy = 175;
      const grd = g.createLinearGradient(cx - 200, 0, cx + 200, 0); grd.addColorStop(0, '#6a6460'); grd.addColorStop(.3, mc); grd.addColorStop(.55, '#ffffff'); grd.addColorStop(.75, mc); grd.addColorStop(1, '#5a5450');
      g.strokeStyle = grd; g.lineWidth = 46; g.beginPath(); g.ellipse(cx, cy, 190, 62, 0, 0, 7); g.stroke(); g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(cx, cy, 168, 44, 0, 0, 7); g.stroke();
      // 字刻在戒圈内侧（下半弧），一个字一个字沿弧排
      const s = text || (stage ? '' : '……'); g.font = `700 20px ${FONT}`; g.fillStyle = 'rgba(40,30,20,.75)';
      [...s].forEach((ch, i, a) => {const ang = Math.PI / 2 - (i - (a.length - 1) / 2) * .16; const x = cx + Math.cos(ang) * 178, y = cy + Math.sin(ang) * 52; g.save(); g.translate(x, y); g.rotate(ang - Math.PI / 2); g.textAlign = 'center'; g.fillText(ch, 0, 7); g.restore();});
      g.fillStyle = '#f4efe6'; g.font = `800 18px ${FONT}`; g.fillText(`${o.name} · ${mn}素圈 · ¥${MET[mi][2] + [...text].length * 50}`, 20, 32); g.font = `600 13px ${FONT}`; g.fillStyle = '#b8b0a8'; g.fillText('刻字每个字 ¥50 · 最多 8 个字', 20, 54);
      const sp = (t * 120) % 760 - 100; g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(sp, cy - 40, 8, 30, .5, 0, 7); g.fill();};
    const G = canvasGame('戒指刻字', '💍', 560, 340, draw, (c, down) => {if (!down) return; if (c === 'ArrowRight' || c === 'ArrowUp') mi = (mi + 1) % 3; if (c === 'ArrowLeft' || c === 'ArrowDown') mi = (mi + 2) % 3; if (c === 'Digit1' && stage === 1) {const n = `${MET[mi][0]}刻字戒指「${text}」`; if (buy(o, {n, p: MET[mi][2] + [...text].length * 50, kind: 'bag', id: 'pj_ring_' + text, d: o.name})) {say(`刻好了「${text}」`, '放进背包了'); stop();}}},
      () => stage ? '<kbd>←</kbd><kbd>→</kbd> 换金属 · <kbd>1</kbd> 就要这枚 · <kbd>Esc</kbd> 算了' : '在下面写要刻的字（最多 8 个），按回车刻上');
    const box = document.createElement('div'); box.style.cssText = 'display:flex;gap:8px;justify-content:center;margin-top:8px'; box.innerHTML = `<input maxlength="8" placeholder="比如：鹭岛 2026" style="font:700 16px ${FONT};padding:6px 10px;border-radius:8px;border:2px solid #d9c4a8;width:220px"><button class="st" style="padding:6px 14px"><b>刻上</b></button>`;
    G.p.appendChild(box); const inp = box.querySelector('input'); inp.addEventListener('input', () => {text = [...inp.value].slice(0, 8).join('');}); setTimeout(() => inp.focus(), 30);
    const go = () => {text = [...inp.value.trim()].slice(0, 8).join('') || '鹭岛'; stage = 1; inp.blur(); box.remove();}; box.querySelector('button').addEventListener('click', go);
    const k0 = keyFn; keyFn = (c, down) => {if (c === 'Enter' && !stage) {go(); return;} k0(c, down);};}
  // =============== 腕表：试戴近景 ===============
  function watchTry(o) {const DIAL = ['圆盘', '方盘', '酒桶', '三眼计时', '八角'], STRAP = [['钢带', '#c9ccd0'], ['金带', '#d8b26a'], ['棕皮', '#5a3b2a'], ['黑皮', '#1d1d1f'], ['酒红皮', '#8a2f3a'], ['藏青橡胶', '#2a3a5a']], FACE = [['白盘', '#f4efe6'], ['蓝盘', '#1d2a3a'], ['绿盘', '#2f4a3a'], ['黑盘', '#1d1d1f']];
    let d = 0, s = 0, f = 0; const skin = (look().skin) || '#f6d2b8', PRICE = [12800, 6800, 15800, 18800, 22800];
    const draw = (g, t) => {g.fillStyle = '#efe6da'; g.fillRect(0, 0, 560, 340); g.fillStyle = '#d8c8b0'; g.fillRect(0, 250, 560, 90);
      // 手腕：从左边伸进来的小臂 + 手
      g.fillStyle = skin; g.beginPath(); g.roundRect(-40, 130, 430, 92, 46); g.fill(); g.beginPath(); g.ellipse(410, 176, 62, 52, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, 196, 380, 26);
      const [sn, sc] = STRAP[s]; g.fillStyle = sc; g.beginPath(); g.roundRect(186, 106, 60, 140, 8); g.fill(); if (s >= 2) {g.fillStyle = 'rgba(255,255,255,.14)'; for (let y = 112; y < 242; y += 10) g.fillRect(190, y, 52, 2); g.fillStyle = '#c9ccd0'; g.fillRect(196, 232, 40, 6);} else {g.fillStyle = 'rgba(0,0,0,.18)'; for (let x = 196; x < 246; x += 12) g.fillRect(x, 106, 2, 140);}   // 表带：绕手腕一圈，上下露出来
      const cs = s === 1 ? '#d8b26a' : '#e8ecf0', fc = FACE[f][1], cx = 216, cy = 176; g.save(); g.translate(cx, cy); g.scale(.72, .72); g.translate(-cx, -cy); g.fillStyle = cs; g.beginPath();
      if (d === 1) g.roundRect(cx - 52, cy - 52, 104, 104, 14); else if (d === 2) g.roundRect(cx - 44, cy - 62, 88, 124, 34); else if (d === 4) {for (let i = 0; i < 8; i++) {const a = i * Math.PI / 4 + Math.PI / 8; g.lineTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60);}} else g.arc(cx, cy, 58, 0, 7); g.fill();
      g.fillStyle = fc; g.beginPath(); if (d === 1) g.roundRect(cx - 42, cy - 42, 84, 84, 8); else if (d === 2) g.roundRect(cx - 34, cy - 52, 68, 104, 26); else g.arc(cx, cy, 47, 0, 7); g.fill();
      const ink = fc === '#f4efe6' ? '#1d1d1f' : '#f4efe6'; g.fillStyle = ink; for (let i = 0; i < 12; i++) {const a = i * Math.PI / 6; g.fillRect(cx + Math.cos(a) * 38 - 2, cy + Math.sin(a) * 38 - 2, 4, 4);}
      if (d === 3) for (const [x, y] of [[-17, 0], [17, 0], [0, 17]]) {g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.arc(cx + x, cy + y, 10, 0, 7); g.stroke();}
      const now = new Date(), hh = now.getHours() % 12 + now.getMinutes() / 60, mm = now.getMinutes() + now.getSeconds() / 60, ss = now.getSeconds() + (t % 1);
      const hand = (a, L, w, c) => {g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * L, cy - Math.cos(a) * L); g.stroke();};
      hand(hh / 12 * 6.283, 24, 5, ink); hand(mm / 60 * 6.283, 36, 3.5, ink); hand(ss / 60 * 6.283, 40, 1.5, '#d8552e'); g.fillStyle = cs; g.fillRect(cx + (d === 2 ? 44 : 56), cy - 7, 10, 14);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(cx - 18, cy - 24, 30, 12, -.5, 0, 7); g.fill(); g.restore();
      g.fillStyle = '#1d1d1f'; g.font = `800 18px ${FONT}`; g.fillText(`${o.name} · 试戴`, 20, 32); g.font = `700 15px ${FONT}`; g.fillText(`${DIAL[d]} · ${FACE[f][0]} · ${sn}`, 20, 58); g.fillText(`¥${PRICE[d] + (s === 1 ? 4000 : 0)}`, 20, 82);};
    canvasGame('试戴腕表', '⌚', 560, 340, draw, (c, down) => {if (!down) return; if (c === 'ArrowLeft') d = (d + 4) % 5; if (c === 'ArrowRight') d = (d + 1) % 5; if (c === 'ArrowUp') s = (s + 5) % 6; if (c === 'ArrowDown') s = (s + 1) % 6; if (c === 'Digit2') f = (f + 1) % 4;
      if (c === 'Digit1') {const n = `${DIAL[d]}腕表（${FACE[f][0]} · ${STRAP[s][0]}）`; if (buy(o, {n, p: PRICE[d] + (s === 1 ? 4000 : 0), kind: 'bag', id: `pj_watch_${d}_${s}_${f}`, d: o.name + ' · 试戴后买下'})) {say(`买下「${n}」`, '放进背包了'); stop();}}},
    () => '<kbd>←</kbd><kbd>→</kbd> 表盘 · <kbd>↑</kbd><kbd>↓</kbd> 表带 · <kbd>2</kbd> 盘面颜色 · <kbd>1</kbd> 买下 · <kbd>Esc</kbd> 摘下');}
  // =============== 生活馆：倒蜡烛 ===============
  function candle(o) {const MOLD = ['玻璃杯', '铁盒', '柱形模'], SCENT = [['白茶', '#f4efe6'], ['雪松', '#d9b8a0'], ['海盐', '#c8e0ec'], ['桂花', '#f6d06a']], COL = ['#f4efe6', '#f2c6d2', '#c9d6d0', '#d8d0f0', '#f6d06a'];
    let st = 0, mo = 0, sc = 0, co = 0, lvl = 0, pouring = false, res = '', named = null; const LINE = .78;
    const draw = (g, t, dt) => {g.fillStyle = '#f4ede2'; g.fillRect(0, 0, 560, 340); g.fillStyle = '#c9a37a'; g.fillRect(0, 280, 560, 60);
      const cx = 360, w = mo === 2 ? 90 : mo === 1 ? 150 : 110, h = mo === 2 ? 170 : mo === 1 ? 70 : 130, by = 278;
      if (pouring && st === 3) {lvl = Math.min(1.1, lvl + dt * .32); g.fillStyle = COL[co]; g.fillRect(cx - 4, 40, 8, by - 40 - lvl * h); g.fillStyle = '#8a8e92'; g.beginPath(); g.moveTo(cx - 40, 20); g.lineTo(cx + 30, 20); g.lineTo(cx + 6, 44); g.lineTo(cx - 10, 44); g.fill();}
      g.fillStyle = COL[co]; g.fillRect(cx - w / 2 + 5, by - Math.min(1, lvl) * h, w - 10, Math.min(1, lvl) * h); if (lvl > 1) {g.fillRect(cx - w / 2 - 6, by - h - 4, w + 12, 6);}
      g.strokeStyle = mo === 1 ? '#8a8e92' : 'rgba(120,150,160,.8)'; g.lineWidth = 5; g.strokeRect(cx - w / 2, by - h, w, h); g.setLineDash([6, 5]); g.strokeStyle = '#d8552e'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - w / 2 - 14, by - LINE * h); g.lineTo(cx + w / 2 + 14, by - LINE * h); g.stroke(); g.setLineDash([]);
      if (st >= 4) {g.fillStyle = '#2a2b2f'; g.fillRect(cx - 1.5, by - lvl * h - 22, 3, 22); const fl = 1 + Math.sin(t * 12) * .12; g.fillStyle = '#ffb030'; g.beginPath(); g.ellipse(cx, by - lvl * h - 30, 6 * fl, 12 * fl, 0, 0, 7); g.fill();}
      g.fillStyle = '#1d1d1f'; g.font = `800 18px ${FONT}`; g.fillText(['① 选模具', '② 选香味', '③ 选颜色', '④ 按住空格倒蜡，到红线松手', named ? '做好了' : '⑤ 给蜡烛起名'][st], 20, 36); g.font = `700 15px ${FONT}`;
      const opts = st === 0 ? MOLD : st === 1 ? SCENT.map(s => s[0]) : st === 2 ? COL.map((c, i) => ['米白', '樱粉', '雾绿', '淡紫', '鹅黄'][i]) : [];
      opts.forEach((n, i) => {g.fillStyle = '#fff'; g.fillRect(20, 60 + i * 42, 200, 34); if (st === 2) {g.fillStyle = COL[i]; g.fillRect(28, 66 + i * 42, 22, 22);} g.fillStyle = '#1d1d1f'; g.fillText(`${i + 1}  ${n}`, st === 2 ? 58 : 32, 83 + i * 42);});
      if (st >= 3) {g.fillText(`${MOLD[mo]} · ${SCENT[sc][0]}味`, 20, 70); if (res) g.fillText(res, 20, 100); if (named) {g.font = `800 17px ${FONT}`; g.fillText(`「${named}」`, 20, 134);}}};
    const G = canvasGame('倒一支蜡烛', '🕯', 560, 340, draw, (c, down) => {const n = /^Digit(\d)$/.exec(c);
      if (st < 3 && down && n) {const i = +n[1] - 1; if (st === 0 && i < 3) {mo = i; st++;} else if (st === 1 && i < 4) {sc = i; st++;} else if (st === 2 && i < 5) {co = i; st++;}}
      else if (st === 3 && c === 'Space') {if (down) pouring = true; else if (pouring) {pouring = false; const e = Math.abs(lvl - LINE); res = e < .05 ? '刚刚好！' : lvl > 1 ? '倒溢了一点，擦擦就好' : e < .12 ? (lvl < LINE ? '少了一点点' : '多了一点点') : lvl < LINE ? '有点少，矮矮的一支' : '倒多了'; st = 4;
        askName(G.p, `${SCENT[sc][0]}小烛`, nm => {named = nm; keyFn = c2 => {if (c2 === 'Digit1' && buy(o, {n: `手作蜡烛「${nm}」`, p: 128, kind: 'bag', id: 'pj_candle_' + nm, d: `${o.name} · ${MOLD[mo]} · ${SCENT[sc][0]}味`})) {say(`做好了「${nm}」`, '放进背包了'); stop();}};});}}},
      () => st < 3 ? '按数字键选' : st === 3 ? '按住 <kbd>空格</kbd> 倒，到红线松手' : named ? '<kbd>1</kbd> 带走 ¥128 · <kbd>Esc</kbd> 算了' : '起好名字按回车');}
  let glass = null; const drop = () => {if (glass) {try {glass.dispose();} catch (e) {} glass = null;}};   // 立体杯（单独的小渲染器），关面板就释放
  // ---- 画布里的选项卡：和 SM 面板一样的奶油圆角卡片、橙色序号 ----
  const CARD = (g, x, y, w, h, n, on) => {g.fillStyle = '#e8d2ac'; g.beginPath(); g.roundRect(x, y + 3, w, h, 10); g.fill(); g.fillStyle = on ? '#ffe3a6' : '#fffaf0'; g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill();
    g.strokeStyle = on ? '#f08a2c' : '#f0ddba'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#f08a2c'; g.beginPath(); g.arc(x + 18, y + h / 2, 10, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.font = `800 13px ${FONT}`; g.textAlign = 'center'; g.fillText(String(n), x + 18, y + h / 2 + 5); g.textAlign = 'left';};
  const PIC = {}, pic = id => {if (!(id in PIC)) {const src = menuPicture(id, ''); PIC[id] = src ? Object.assign(new Image(), {src}) : null;} const m = PIC[id]; return m && m.complete && m.naturalWidth ? m : null;};
  // =============== 茶饮：自己配一杯 ===============
  function teaDIY(o) {const BASE = [['乌龙奶茶', '#c88a4a'], ['茉莉绿茶', '#d8d890'], ['葡萄果茶', '#a05bb7'], ['黑糖牛乳', '#8a5a3a']], TOP = ['波波', '芝士奶盖', '鲜果粒', '不加'], SUG = ['三分糖', '五分糖', '七分糖'], ICE = ['少冰', '正常冰', '去冰'], ART = ['tea2', 'heytea_tea', 'heytea_grape', 'heytea_boba'];
    let st = 0, b = 0, tp = 0, su = 1, ic = 1, shake = 0;
    // 右边的立体杯：城里奶茶店同一只（milk_glass.js），茶底、小料、糖、冰一步步加进去；没有 WebGL2 就退回下面的画法
    const RC = [{light: '#e3ab68', deep: '#a5662c'}, {light: '#e4ee9c', deep: '#a9bd4a'}, {light: '#d684de', deep: '#7c2f92'}, {light: '#e9cda2', deep: '#b07f4c', smearColor: '#4e2106'}];
    const EX = [{color: '#2a140c', kind: 0}, {color: '#e8503c', kind: 1}, {color: '#8cc63f', kind: 1}], cup = {px: 420, py: 178, tea: 0, fill: 0, sealed: false, sugar: 0, shake: 0, smear: 0, ice: 0, top: [], cream: false};
    drop(); try {glass = milkGlass(T, RC, EX);} catch (e) {console.warn('配茶杯改用平面画法', e);}
    const draw3d = (g, t, dt) => {if (shake > 0) shake -= dt; cup.tea = b; cup.fill = st >= 1 ? .84 : 0; cup.top = st >= 2 ? [[0], [], [1, 2], []][tp] : []; cup.cream = st >= 2 && tp === 1; cup.sugar = st >= 3 ? [.6, 1.2, 2][su] : 0; cup.ice = st >= 4 ? [1, 2, 0][ic] : 0;
      cup.smear = st >= 1 && b === 3 ? 1 : 0; cup.sealed = st >= 5; cup.shake = st >= 5 ? 1 : shake > 0 ? Math.min(1, 1 - shake / .9) : 0; cup.px = 420 + (shake > 0 ? Math.sin(t * 34) * 13 : 0);
      return glass.draw(g, {cup, t, drag: false, pourJar: -1, sealT: 0, sealDur: .5}, {u: 1, mat: {cx: -999}}, null, {h: 200, guide: false, label: o.name});};
    const draw = (g, t, dt) => {g.fillStyle = '#fbf3ea'; g.fillRect(0, 0, 560, 340); const cx = 400, top = 60, bot = 290, wT = 110, wB = 84, hgt = bot - top;
      const yAt = k => bot - k * hgt, wAt = y => wB + (wT - wB) * (bot - y) / hgt; const layer = (k0, k1, c) => {const y0 = yAt(k1), y1 = yAt(k0); g.fillStyle = c; g.beginPath(); g.moveTo(cx - wAt(y0) / 2 + 3, y0); g.lineTo(cx + wAt(y0) / 2 - 3, y0); g.lineTo(cx + wAt(y1) / 2 - 3, y1); g.lineTo(cx - wAt(y1) / 2 + 3, y1); g.fill();};
      let solid = false; if (glass) try {solid = draw3d(g, t, dt);} catch (e) {console.warn('配茶杯改用平面画法', e); drop();}
      if (!solid) {const jig = shake > 0 ? Math.sin(t * 50) * 4 : 0; if (shake > 0) shake -= dt; g.save(); g.translate(jig, 0);
      if (st >= 1) layer(0, .82, BASE[b][1]); if (st >= 2 && tp === 0) for (let i = 0; i < 14; i++) {g.fillStyle = '#3a1a10'; g.beginPath(); g.arc(cx - 34 + (i % 7) * 11, bot - 10 - Math.floor(i / 7) * 10, 5, 0, 7); g.fill();}
      if (st >= 2 && tp === 1) layer(.82, .95, '#fff6dc'); if (st >= 2 && tp === 2) for (let i = 0; i < 8; i++) {g.fillStyle = ['#e94b3c', '#f2b134', '#7cc242'][i % 3]; g.fillRect(cx - 36 + (i % 4) * 20, bot - 70 - Math.floor(i / 4) * 60, 12, 12);}
      if (st >= 4 && ic < 2) for (let i = 0; i < (ic ? 6 : 3); i++) {g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(cx - 30 + (i % 3) * 22, top + 40 + Math.floor(i / 3) * 24, 16, 16);}
      g.strokeStyle = 'rgba(180,190,200,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - wT / 2, top); g.lineTo(cx - wB / 2, bot); g.lineTo(cx + wB / 2, bot); g.lineTo(cx + wT / 2, top); g.stroke();
      if (st >= 5) {g.fillStyle = '#f4f2ec'; g.fillRect(cx - wT / 2 - 6, top - 12, wT + 12, 14); g.strokeStyle = '#c23728'; g.lineWidth = 7; g.beginPath(); g.moveTo(cx + 10, top - 10); g.lineTo(cx + 26, top - 70); g.stroke();} g.restore();}
      g.fillStyle = '#1d1d1f'; g.font = `800 18px ${FONT}`; g.fillText(['① 选茶底', '② 加小料', '③ 甜度', '④ 冰量', '⑤ 按 空格 摇一摇', '做好了'][st], 20, 36); g.font = `700 15px ${FONT}`;
      const opts = [BASE.map(x => x[0]), TOP, SUG, ICE][st] || []; opts.forEach((n, i) => {const h = st === 0 ? 50 : 40, y = 56 + i * (h + 9), m = st === 0 && pic(ART[i]); CARD(g, 20, y, 250, h, i + 1, false); g.fillStyle = '#3a2c22'; g.font = `800 16px ${FONT}`; g.fillText(n, 58, y + h / 2 + 6);
        if (m) {g.save(); g.beginPath(); g.roundRect(218, y + 4, 42, 42, 9); g.clip(); g.drawImage(m, 218, y + 4, 42, 42); g.restore();}});
      if (st >= 4) {g.fillText(`${BASE[b][0]} · ${TOP[tp]}`, 20, 80); g.fillText(`${SUG[su]} · ${ICE[ic]}`, 20, 106);}};
    const name = () => `自配${BASE[b][0]}${tp < 3 ? '加' + TOP[tp] : ''}`;
    canvasGame('自己配一杯', menuPicture('heytea_boba', '') ? `<img src="${menuPicture('heytea_boba', '')}" alt="" style="width:32px;height:32px;border-radius:9px;vertical-align:middle">` : '🧋', 560, 340, draw, (c, down) => {if (!down) return; const n = /^Digit(\d)$/.exec(c), i = n ? +n[1] - 1 : -1;
      if (st === 0 && i >= 0 && i < 4) {b = i; st = 1;} else if (st === 1 && i >= 0 && i < 4) {tp = i; st = 2;} else if (st === 2 && i >= 0 && i < 3) {su = i; st = 3;} else if (st === 3 && i >= 0 && i < 3) {ic = i; st = 4;}
      else if (st === 4 && c === 'Space') {shake = .9; setTimeout(() => {if (cur) st = 5;}, 900);}
      else if (st === 5 && c === 'Digit1') {if (buy(o, {n: name(), p: 22, st: 10, kind: 'food', id: 'pj_tea_diy', d: `${o.name} · ${SUG[su]} ${ICE[ic]}`, mins: 10})) {say(`「${name()}」做好了`, '边走边喝 · 体力 +10'); stop();}}},
    () => st < 4 ? '按数字键选' : st === 4 ? '按 <kbd>空格</kbd> 盖上摇匀' : '<kbd>1</kbd> 付款 ¥22 带走 · <kbd>Esc</kbd> 算了');}
  // =============== 茶饮点单：端上来一杯带盖、分层、插吸管的奶茶杯（不进堂食桌，边走边喝） ===============
  function serve(o, it) {const c0 = (it.m && it.m.c) || '#c88a4a', boba = /波波|珍珠/.test(it.n), cheese = /芝芝|奶盖/.test(it.n), fruit = /葡萄|莓|柚|青柠|果/.test(it.n);
    const draw = (g, t) => {g.fillStyle = '#fbf3ea'; g.fillRect(0, 0, 560, 340); g.fillStyle = '#e8d8c0'; g.fillRect(0, 300, 560, 40);
      const cx = 380, top = 70, bot = 298, wT = 116, wB = 88, hgt = bot - top, wAt = y => wB + (wT - wB) * (bot - y) / hgt;
      const layer = (k0, k1, col) => {const y0 = bot - k1 * hgt, y1 = bot - k0 * hgt; g.fillStyle = col; g.beginPath(); g.moveTo(cx - wAt(y0) / 2 + 3, y0); g.lineTo(cx + wAt(y0) / 2 - 3, y0); g.lineTo(cx + wAt(y1) / 2 - 3, y1); g.lineTo(cx - wAt(y1) / 2 + 3, y1); g.fill();};
      layer(0, .5, c0); layer(.5, .8, fruit ? c0 + 'cc' : '#e9d2b0'); if (cheese) layer(.8, .93, '#fff4d6');
      if (boba) for (let i = 0; i < 16; i++) {g.fillStyle = '#2a140c'; g.beginPath(); g.arc(cx - 36 + (i % 8) * 10.5, bot - 9 - Math.floor(i / 8) * 10, 5, 0, 7); g.fill();}
      if (fruit) for (let i = 0; i < 7; i++) {g.fillStyle = shadeHex(c0, .25); g.beginPath(); g.arc(cx - 34 + (i % 4) * 22, bot - 60 - Math.floor(i / 4) * 70 - (i % 2) * 18, 8, 0, 7); g.fill();}
      for (let i = 0; i < 5; i++) {g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(cx - 32 + (i % 3) * 24, top + 40 + Math.floor(i / 3) * 26, 15, 15);}
      g.strokeStyle = 'rgba(170,180,190,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - wT / 2, top); g.lineTo(cx - wB / 2, bot); g.lineTo(cx + wB / 2, bot); g.lineTo(cx + wT / 2, top); g.stroke();
      g.fillStyle = '#f2f0ea'; g.beginPath(); g.roundRect(cx - wT / 2 - 7, top - 14, wT + 14, 16, 6); g.fill(); g.fillStyle = '#e2ded4'; g.beginPath(); g.ellipse(cx, top - 14, wT / 2 - 6, 9, 0, Math.PI, 0); g.fill();   // 拱形盖
      g.strokeStyle = boba ? '#2a2b2f' : '#c23728'; g.lineWidth = boba ? 10 : 7; g.beginPath(); g.moveTo(cx + 8, top + 30); g.lineTo(cx + 26, top - 78); g.stroke();
      g.fillStyle = '#ffffff'; g.fillRect(cx - 30, top + 110, 60, 36); g.fillStyle = '#2a2b2f'; g.font = `800 13px ${FONT}`; g.textAlign = 'center'; g.fillText(o.name, cx, top + 126); g.font = `600 11px ${FONT}`; g.fillText('少冰 · 五分糖', cx, top + 141); g.textAlign = 'left';
      g.fillStyle = '#1d1d1f'; g.font = `800 20px ${FONT}`; g.fillText(it.n, 24, 46); g.font = `700 15px ${FONT}`; g.fillStyle = '#5a4a40'; g.fillText(`¥${it.p} · 体力 +${it.st || 10}`, 24, 74);
      g.fillText('店员封好口、插上吸管递给你', 24, 104); const k = (Math.sin(t * 3) + 1) / 2; g.fillStyle = `rgba(213,142,67,${.4 + k * .5})`; g.fillText('边走边喝，不用找座', 24, 130);};
    begin(); curO = o; canvasGame(it.n, '🧋', 560, 340, draw, (c, down) => {if (!down) return; if (c === 'Digit1') {if (buy(o, {n: it.n, p: it.p, st: it.st, kind: 'food', id: it.id || ('pj_tea_' + it.n), d: o.name + ' · ' + it.n, mins: 10})) {say(`「${it.n}」到手`, `体力 +${it.st || 10} · 边走边喝`); stop();}}},
      () => '<kbd>1</kbd> 付款带走 · <kbd>Esc</kbd> 不要了');}
  const shadeHex = (h, k) => {const n = parseInt(h.slice(1, 7), 16), f = x => Math.round(x + (255 - x) * k); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;};
  // =============== B1 的动手互动（生图建模 12-23）：每个业态一种，别和一楼那 8 个重样 ===============
  const NUM = c => {const n = /^Digit(\d)$/.exec(c); return n ? +n[1] - 1 : -1;};
  const OPT = (g, list, sel = [], x = 20, y = 60, w = 210, col = null) => list.forEach((n, i) => {CARD(g, x, y + i * 38, w, 32, i + 1, sel.includes(i)); if (col) {g.fillStyle = col[i]; g.beginPath(); g.arc(x + 46, y + 16 + i * 38, 10, 0, 7); g.fill();}
    g.fillStyle = '#3a2c22'; g.font = `700 15px ${FONT}`; g.fillText(n, x + (col ? 64 : 36), y + 22 + i * 38);});
  const tx = (g, s, x, y) => {g.fillStyle = '#1d1d1f'; g.fillText(s, x, y);};   // 说明文字一律深色（画完东西 fillStyle 还留着上一样的颜色）
  const HEAD = (g, bg, s) => {g.fillStyle = bg; g.fillRect(0, 0, 560, 340); g.fillStyle = '#1d1d1f'; g.font = `800 18px ${FONT}`; g.fillText(s, 20, 36); g.font = `700 15px ${FONT}`;};
  const ART = (g, m, x, y, s) => {g.save(); g.translate(x, y); g.scale(s, s); foodArt(g, m); g.restore();};
  const finish = (G, N, def, item, msg) => askName(G.p, def, nm => {N.named = nm; keyFn = c2 => {if (c2 === 'Digit1') {const it = item(nm); if (buy(curO, it)) {say(msg(nm), it.kind === 'food' ? `体力 +${it.st}` : '放进背包了'); stop();}}};});
  // ---- 甜品：转台上裱一个蛋糕（选蛋糕胚、奶油，按住空格挤一圈奶油花，放水果，写字） ----
  function cakeDeco(o) {const N = {}; const BASE = [['香草', '#fff3e0'], ['巧克力', '#6b3a24'], ['抹茶', '#c9e2c4'], ['草莓', '#f6d6dc']], CRM = [['白奶油', '#ffffff'], ['樱粉', '#f6c6d2'], ['淡紫', '#d8c4f0'], ['柠檬黄', '#fff0a0']], FR = [['草莓', '#e8303a'], ['蓝莓', '#3a3a8a'], ['芒果', '#ffb020'], ['薄荷叶', '#4aa04a']];
    let st = 0, b = 0, cr = 0, rot = 0, pip_ = false; const ros = new Array(14).fill(0), fruits = [];
    const draw = (g, t, dt) => {HEAD(g, '#fbf1ec', ['① 选蛋糕胚', '② 选奶油', '③ 按住空格挤一圈奶油花（转台在转）', '④ 按 1～4 放水果，回车写字', N.named ? '做好了' : '⑤ 在小牌子上写一句'][st]);
      const cx = 380, R = 92, top = 175, H = 80; if (st === 2) {rot += dt * 1.3; if (pip_) ros.forEach((v, j) => {const a = ((j * 6.283 / 14 + rot) % 6.283 + 6.283) % 6.283; if (Math.abs(a - Math.PI / 2) < .25) ros[j] = Math.min(1, v + dt * 3.2);});}
      g.fillStyle = '#c9ccd0'; g.fillRect(cx - 14, top + H + 10, 28, 46); g.beginPath(); g.ellipse(cx, top + H + 56, 70, 12, 0, 0, 7); g.fill(); g.fillStyle = '#e8eaec'; g.beginPath(); g.ellipse(cx, top + H + 8, R + 18, 22, 0, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#8a8e92'; g.stroke();
      const body = st >= 1 ? CRM[cr][1] : BASE[b][1]; g.fillStyle = body; g.fillRect(cx - R, top, R * 2, H); g.beginPath(); g.ellipse(cx, top + H, R, 26, 0, 0, Math.PI); g.fill(); if (st >= 1) {g.fillStyle = BASE[b][1]; g.fillRect(cx - R, top + H * .45, 8, 14);}
      g.fillStyle = st >= 1 ? CRM[cr][1] : shadeHex(BASE[b][1], .15); g.beginPath(); g.ellipse(cx, top, R, 28, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 2; g.stroke();
      const rs = ros.map((v, j) => ({v, a: j * 6.283 / 14 + rot})).sort((p, q) => Math.sin(p.a) - Math.sin(q.a));
      for (const {v, a} of rs) if (v > 0) {const x = cx + Math.cos(a) * R * .86, y = top + Math.sin(a) * 24; g.fillStyle = CRM[cr][1]; g.beginPath(); g.arc(x, y - 6 * v, 10 * v, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1.5; g.stroke();}
      fruits.forEach(([i, dx, dy]) => {g.fillStyle = FR[i][1]; g.beginPath(); if (i === 3) g.ellipse(cx + dx, top + dy, 9, 4, .5, 0, 7); else g.arc(cx + dx, top + dy - 4, i === 1 ? 6 : 9, 0, 7); g.fill();});
      if (N.named) {g.fillStyle = '#f4e6c8'; g.fillRect(cx - 44, top - 58, 88, 26); g.fillStyle = '#6b3a24'; g.font = `800 14px ${FONT}`; g.textAlign = 'center'; tx(g, N.named, cx, top - 40); g.textAlign = 'left'; g.fillRect(cx - 1, top - 32, 2, 26);}
      if (st === 0) OPT(g, BASE.map(x => x[0]), [b], 20, 60, 200, BASE.map(x => x[1])); else if (st === 1) OPT(g, CRM.map(x => x[0]), [cr], 20, 60, 200, CRM.map(x => x[1])); else if (st === 3) OPT(g, FR.map(x => x[0]), [], 20, 60, 200, FR.map(x => x[1]));
      else {tx(g, `${BASE[b][0]}胚 · ${CRM[cr][0]}`, 20, 76); tx(g, `奶油花 ${ros.filter(v => v > .6).length} / 14`, 20, 102); if (fruits.length) tx(g, `水果 ${fruits.length} 颗`, 20, 128);}};
    const G = canvasGame('裱一个蛋糕', '🎂', 560, 340, draw, (c, down) => {const i = NUM(c);
      if (st === 0 && down && i >= 0 && i < 4) {b = i; st = 1;} else if (st === 1 && down && i >= 0 && i < 4) {cr = i; st = 2;}
      else if (st === 2 && c === 'Space') {pip_ = down; if (!down && ros.every(v => v > .6)) st = 3;} else if (st === 2 && down && c === 'Enter') st = 3;
      else if (st === 3 && down && i >= 0 && i < 4 && fruits.length < 8) {const a = Math.random() * 6.283, rr = Math.random() * 46; fruits.push([i, Math.cos(a) * rr, Math.sin(a) * rr * .28]);}
      else if (st === 3 && down && c === 'Enter') {st = 4; finish(G, N, '生日快乐', nm => ({n: `手作蛋糕「${nm}」`, p: 168, kind: 'bag', id: 'pj_cake_' + nm, d: `${o.name} · ${BASE[b][0]}胚 ${CRM[cr][0]}`}), nm => `蛋糕「${nm}」装好盒了`);}},
      () => st < 2 ? '按数字键选' : st === 2 ? '按住 <kbd>空格</kbd> 挤，松开换位置 · <kbd>回车</kbd> 挤够了' : st === 3 ? '<kbd>1</kbd>～<kbd>4</kbd> 放水果 · <kbd>回车</kbd> 下一步' : N.named ? '<kbd>1</kbd> 装盒带走 ¥168 · <kbd>Esc</kbd> 算了' : '写好按回车');}
  // ---- 烘焙：揉面 → 刷蛋液 → 进烤箱，看颜色出炉 ----
  function bake(o) {const TY = [['可颂', 2], ['菠萝包', 0], ['法棍', 1], ['吐司', 3]]; let st = 0, ty = 0, knead = 0, gloss = 0, brushing = false, h = 0, res = '', sq = 0;
    const col = () => h < .5 ? lerpC('#f4e4c0', '#e8c890', h / .5) : h < .78 ? lerpC('#e8c890', '#c98a3a', (h - .5) / .28) : lerpC('#c98a3a', '#4a2412', Math.min(1, (h - .78) / .3));
    const loaf = (g, x, y, c, s) => {const k = TY[ty][1]; g.fillStyle = c; g.beginPath();
      if (k === 2) {for (let i = -2; i <= 2; i++) {g.ellipse(x + i * 22 * s, y - (2 - Math.abs(i)) * 6 * s, (26 - Math.abs(i) * 5) * s, (22 - Math.abs(i) * 4) * s, 0, 0, 7);}} else if (k === 0) g.ellipse(x, y, 56 * s, 42 * s, 0, 0, 7); else if (k === 1) g.roundRect(x - 100 * s, y - 20 * s, 200 * s, 40 * s, 20 * s); else {g.roundRect(x - 60 * s, y - 30 * s, 120 * s, 60 * s, 8 * s); g.ellipse(x, y - 30 * s, 60 * s, 26 * s, 0, Math.PI, 0);}
      g.fill(); if (k === 0) {g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let i = -2; i <= 2; i++) {g.beginPath(); g.moveTo(x - 40 * s, y + i * 14 * s); g.lineTo(x + 40 * s, y + i * 14 * s + 10); g.stroke();}} if (k === 1) {g.strokeStyle = 'rgba(255,240,210,.6)'; g.lineWidth = 4; for (let i = -2; i <= 2; i++) {g.beginPath(); g.moveTo(x + i * 36 * s - 12, y - 8 * s); g.lineTo(x + i * 36 * s + 12, y + 8 * s); g.stroke();}}
      if (gloss > 0) {g.fillStyle = `rgba(255,255,255,${gloss * .3})`; g.beginPath(); g.ellipse(x - 14 * s, y - 14 * s, 18 * s, 8 * s, -.4, 0, 7); g.fill();}};
    const draw = (g, t, dt) => {HEAD(g, '#f6ede0', ['① 做哪一种', '② 连按空格揉面', '③ 按住空格刷蛋液', '④ 进烤箱：颜色到金黄按空格出炉', '出炉了'][st]);
      if (st === 0) OPT(g, TY.map(x => x[0]), [ty]);
      if (st === 1) {sq = Math.max(0, sq - dt * 3); g.fillStyle = '#c9a37a'; g.fillRect(250, 250, 280, 20); g.fillStyle = '#f4e4c0'; g.beginPath(); g.ellipse(390, 220 + sq * 8, 70 + sq * 18, 40 - sq * 10, 0, 0, 7); g.fill(); tx(g, `揉了 ${knead} / 8 下`, 20, 80);}
      if (st === 2) {if (brushing) gloss = Math.min(1, gloss + dt * .6); loaf(g, 390, 210, '#f4e4c0', 1); g.fillStyle = '#c9a35a'; g.fillRect(420, 120 - (brushing ? Math.sin(t * 20) * 10 : 0), 14, 60); tx(g, `蛋液 ${Math.round(gloss * 100)}%`, 20, 80);}
      if (st >= 3) {if (st === 3) h += dt * .085; g.fillStyle = '#3a3d40'; g.fillRect(250, 70, 290, 230); g.fillStyle = st === 3 ? `rgba(255,140,40,${.35 + Math.sin(t * 6) * .08})` : '#5a5d60'; g.fillRect(266, 86, 258, 170); loaf(g, 395, 190, col(), .9);
        g.fillStyle = '#1d1d1f'; g.fillRect(266, 266, 258, 18); g.fillStyle = '#e8c890'; g.fillRect(266 + 258 * .5 / 1.2, 266, 258 * .3 / 1.2, 18); g.fillStyle = '#ffffff'; g.fillRect(266 + Math.min(1.2, h) / 1.2 * 258 - 2, 262, 4, 26);
        g.fillStyle = '#1d1d1f'; tx(g, TY[ty][0], 20, 80); if (res) {g.font = `800 17px ${FONT}`; tx(g, res, 20, 112);}}};
    const G = canvasGame('烤一炉面包', '🥐', 560, 340, draw, (c, down) => {const i = NUM(c);
      if (st === 0 && down && i >= 0 && i < 4) {ty = i; st = 1;} else if (st === 1 && down && c === 'Space') {knead++; sq = 1; if (knead >= 8) st = 2;}
      else if (st === 2 && c === 'Space') {brushing = down; if (!down && gloss > .8) st = 3;}
      else if (st === 3 && down && c === 'Space') {res = h < .5 ? '还白着，有点生' : h < .8 ? '金黄酥脆，刚刚好！' : h < .95 ? '颜色深了一点，焦香' : '烤糊了……'; st = 4; const p = 18;
        keyFn = c2 => {if (c2 === 'Digit1' && buy(o, {n: `自己烤的${TY[ty][0]}`, p, st: 12, kind: 'food', id: 'pj_bake_' + ty, d: `${o.name} · ${res}`, mins: 10})) {say(`「自己烤的${TY[ty][0]}」`, '体力 +12'); stop();}};}},
      () => st === 0 ? '按数字键选' : st === 1 ? '连按 <kbd>空格</kbd>' : st === 2 ? '按住 <kbd>空格</kbd> 刷' : st === 3 ? '看颜色，<kbd>空格</kbd> 出炉（白条走到浅棕那段最好）' : '<kbd>1</kbd> 装袋 ¥18 · <kbd>Esc</kbd> 算了');}
  const lerpC = (a, b, t) => {const A = parseInt(a.slice(1), 16), B2 = parseInt(b.slice(1), 16), f = s => Math.round(((A >> s) & 255) * (1 - t) + ((B2 >> s) & 255) * t); return `rgb(${f(16)},${f(8)},${f(0)})`;};
  // ---- 咖啡：拉一杯拿铁（选豆子、奶，萃一份浓缩，按住空格倒奶，← → 晃出叶子） ----
  function latte(o) {const BEAN = ['深烘 · 巧克力味', '中烘 · 坚果味', '浅烘 · 花果香'], MILK = ['牛奶', '燕麦奶', '椰奶']; let st = 0, be = 0, mi = 0, shot = 0, fill = 0, art = 0, wig = 0, pouring = false, res = '', lastW = 0;
    const draw = (g, t, dt) => {HEAD(g, '#f3ece2', ['① 选豆子', '② 选奶', '③ 按空格萃一份浓缩', '④ 按住空格倒奶，← → 晃一晃，满了松手', '拉好了'][st]);
      if (st === 2 && shot > 0 && shot < 1) shot = Math.min(1, shot + dt * .5); if (st === 2 && shot >= 1) st = 3;
      if (pouring) {fill += dt * .2; if (fill > .55) art += dt * 16;}
      const cx = 390, cy = 190, R = 110; g.fillStyle = '#e8e4dc'; g.beginPath(); g.arc(cx, cy, R + 34, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#a89a88'; g.stroke(); g.lineWidth = 18; g.strokeStyle = '#8a7a68'; g.beginPath(); g.arc(cx + R + 30, cy, 22, -1.2, 1.2); g.stroke(); g.lineWidth = 12; g.strokeStyle = '#ffffff'; g.stroke();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, R + 12, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#8a7a68'; g.stroke(); g.lineWidth = 2; g.strokeStyle = '#d2ab5e'; g.beginPath(); g.arc(cx, cy, R + 6, 0, 7); g.stroke();
      const lv = Math.min(1, shot * .35 + fill * .65); g.fillStyle = lv > 0 ? lerpC('#5a2a14', '#c89a6a', Math.min(1, fill * 1.2)) : '#f4f2ee'; g.beginPath(); g.arc(cx, cy, R * Math.min(1, .5 + lv * .5), 0, 7); g.fill();
      if (art > 0) {const s = Math.min(1, art / 40); g.fillStyle = MILK[mi] === '椰奶' ? '#fffaf0' : '#fbf6ee';
        if (wig >= 3) {for (let i = 0; i < Math.min(7, wig + 1); i++) {g.beginPath(); g.ellipse(cx, cy + 40 - i * 13, (44 - i * 4) * s, 7 * s, 0, 0, 7); g.fill();} g.strokeStyle = '#fbf6ee'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy + 50); g.lineTo(cx, cy - 60 * s); g.stroke();}
        else {g.beginPath(); g.arc(cx - 20 * s, cy - 10, 30 * s, 0, 7); g.arc(cx + 20 * s, cy - 10, 30 * s, 0, 7); g.fill(); g.beginPath(); g.moveTo(cx - 48 * s, cy); g.lineTo(cx + 48 * s, cy); g.lineTo(cx, cy + 56 * s); g.fill();}}
      g.fillStyle = '#1d1d1f'; g.fillRect(24, 300, 24, -200); g.fillStyle = '#c89a6a'; g.fillRect(26, 298, 20, -196 * Math.min(1.05, lv)); g.fillStyle = '#d8552e'; g.fillRect(20, 300 - 200 * .9, 32, 3);
      if (st === 0) OPT(g, BEAN, [be], 70); else if (st === 1) OPT(g, MILK, [mi], 70); else {tx(g, BEAN[be].split(' · ')[0] + ' · ' + MILK[mi], 70, 80); if (res) {g.font = `800 17px ${FONT}`; tx(g, res, 70, 110);}}};
    const G = canvasGame('拉一杯拿铁', '☕', 560, 340, draw, (c, down) => {const i = NUM(c);
      if (st === 0 && down && i >= 0 && i < 3) {be = i; st = 1;} else if (st === 1 && down && i >= 0 && i < 3) {mi = i; st = 2;} else if (st === 2 && down && c === 'Space' && !shot) shot = .01;
      else if (st === 3 && c === 'Space') {if (down) pouring = true; else if (pouring) {pouring = false; const lv = shot * .35 + fill * .65; const shape = wig >= 3 ? '一片叶子' : art > 20 ? '一颗心' : '一个圆点';
        res = lv > 1.02 ? `满出来了，${shape}还在` : lv > .86 ? `拉出了${shape}！` : `少了一点，${shape}`; st = 4; keyFn = c2 => {if (c2 === 'Digit1' && buy(o, {n: `自己拉的${MILK[mi]}拿铁`, p: 28, st: 8, kind: 'food', id: 'pj_latte_' + mi, d: `${o.name} · ${res}`, mins: 10})) {say(`「${res}」`, '体力 +8'); stop();}};}}
      else if (st === 3 && down && pouring && fill > .5 && (c === 'ArrowLeft' || c === 'ArrowRight') && c !== lastW) {wig++; lastW = c;}},
      () => st < 2 ? '按数字键选' : st === 2 ? '<kbd>空格</kbd> 萃取' : st === 3 ? '按住 <kbd>空格</kbd> 倒奶 · 倒到一半以后 <kbd>←</kbd><kbd>→</kbd> 交替晃 · 到红线松手' : '<kbd>1</kbd> 付款 ¥28 · <kbd>Esc</kbd> 算了');}
  // ---- 果汁：挑三样水果，按住空格打匀，起个名字装瓶 ----
  function juice(o) {const N = {}; const FRU = [['橙子', '#ff9a2a'], ['西瓜', '#f2687a'], ['青苹果', '#b8d84a'], ['芒果', '#ffd24a'], ['莓果', '#c84a7a'], ['胡萝卜', '#f07a2a']]; let st = 0, bl = 0, blending = false; const pk = [];
    const mix = () => {const cs = pk.map(i => parseInt(FRU[i][1].slice(1), 16)), f = s => Math.round(cs.reduce((a, c) => a + ((c >> s) & 255), 0) / cs.length); return `rgb(${f(16)},${f(8)},${f(0)})`;};
    const draw = (g, t, dt) => {HEAD(g, '#fff8ee', ['① 挑水果（最多三样，回车开打）', '② 按住空格打，打到顺滑', '③ 装瓶', N.named ? '做好了' : '④ 给这瓶起名字'][st]);
      if (blending) bl = Math.min(1, bl + dt * .35); const cx = 390, jig = blending ? Math.sin(t * 60) * 3 : 0; g.save(); g.translate(jig, 0);
      g.fillStyle = '#3a3d40'; g.fillRect(cx - 60, 270, 120, 50); g.fillStyle = 'rgba(210,230,240,.6)'; g.beginPath(); g.moveTo(cx - 70, 70); g.lineTo(cx + 70, 70); g.lineTo(cx + 50, 270); g.lineTo(cx - 50, 270); g.fill();
      if (pk.length && st >= 1) {g.fillStyle = mix(); const lvl = 270 - (60 + bl * 120); g.globalAlpha = Math.min(1, bl * 1.4); g.fillRect(cx - 55, lvl, 110, 270 - lvl); g.globalAlpha = 1;}
      pk.forEach((i, n) => {for (let j = 0; j < 5; j++) {const a = j * 1.3 + n * 2 + (blending ? t * 8 : 0), r2 = 30 * (1 - bl); g.fillStyle = FRU[i][1]; g.globalAlpha = 1 - bl; g.beginPath(); g.arc(cx + Math.cos(a) * r2 + (n - 1) * 20, 230 - j * 14 - n * 10, 14 * (1 - bl * .7), 0, 7); g.fill(); g.globalAlpha = 1;}});
      g.restore(); if (st >= 2) {ART(g, {t: 'drink', k: 1, c: pk.length ? FRU[pk[0]][1] : '#ff9a2a'}, 200, 150, 1.6);}
      if (st === 0) OPT(g, FRU.map(x => x[0]), pk, 20, 56, 200, FRU.map(x => x[1])); else {tx(g, pk.map(i => FRU[i][0]).join(' + '), 20, 76); tx(g, `顺滑 ${Math.round(bl * 100)}%`, 20, 102); if (N.named) {g.font = `800 17px ${FONT}`; tx(g, `「${N.named}」`, 20, 132);}}};
    const G = canvasGame('榨一杯果汁', '🧃', 560, 340, draw, (c, down) => {const i = NUM(c);
      if (st === 0 && down && i >= 0 && i < 6) {const j = pk.indexOf(i); if (j >= 0) pk.splice(j, 1); else if (pk.length < 3) pk.push(i);} else if (st === 0 && down && c === 'Enter' && pk.length) st = 1;
      else if (st === 1 && c === 'Space') {blending = down; if (!down && bl >= 1) {st = 2; setTimeout(() => {if (!cur) return; st = 3; finish(G, N, pk.map(i => FRU[i][0]).join('') + '汁', nm => ({n: `自己榨的「${nm}」`, p: 26, st: 10, kind: 'food', id: 'pj_juice', d: o.name + ' · ' + pk.map(i => FRU[i][0]).join('、'), mins: 10}), nm => `「${nm}」装好瓶了`);}, 700);}}},
      () => st === 0 ? '<kbd>1</kbd>～<kbd>6</kbd> 挑（再按一下放回）· <kbd>回车</kbd> 开打' : st === 1 ? '按住 <kbd>空格</kbd>，到 100% 松手' : N.named ? '<kbd>1</kbd> 付款 ¥26 · <kbd>Esc</kbd> 算了' : '起好名字按回车');}
  // ---- 茶：冲一泡工夫茶（烫杯、选茶、看着时间出汤、三个小杯分匀） ----
  function gongfu(o) {const TEA = [['铁观音', [8, 14], '#d8c070'], ['大红袍', [6, 12], '#a8502a'], ['白毫银针', [15, 25], '#e8d890'], ['凤凰单丛', [5, 10], '#c89a5a']]; let st = 0, te = 0, steam = 0, tm = 0, pit = 0, res = '', res2 = ''; const cups = [0, 0, 0];
    const draw = (g, t, dt) => {HEAD(g, '#f2ead8', ['① 按空格烫杯', '② 选茶', '③ 注水了，数着秒，按空格出汤', '④ 按 1 2 3 往三个小杯里分（分匀）', '冲好了'][st]); if (steam > 0) steam -= dt * .5; if (st === 2) tm += dt;
      g.fillStyle = '#8a6a48'; g.fillRect(240, 270, 310, 24); const gx = 330, gy = 150; g.fillStyle = '#f4f1ea'; g.beginPath(); g.moveTo(gx - 54, gy); g.quadraticCurveTo(gx, gy + 90, gx + 54, gy); g.fill(); g.lineWidth = 3; g.strokeStyle = '#8a7a68'; g.stroke(); g.strokeStyle = '#2f5fb0'; g.lineWidth = 2; g.beginPath(); g.moveTo(gx - 46, gy + 14); g.quadraticCurveTo(gx, gy + 46, gx + 46, gy + 14); g.stroke();
      g.beginPath(); g.ellipse(gx, gy, 54, 16, 0, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = '#2f5fb0'; g.stroke();
      if (st >= 2) {g.fillStyle = TEA[te][2]; g.globalAlpha = Math.min(1, .3 + tm / 14); g.beginPath(); g.ellipse(gx, gy + 4, 46, 12, 0, 0, 7); g.fill(); g.globalAlpha = 1;} g.fillStyle = '#e8e4dc'; g.lineWidth = 2; g.strokeStyle = '#8a7a68'; g.beginPath(); g.ellipse(gx, gy - 14, 46, 10, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(gx, gy - 24, 8, 0, 7); g.fill(); g.stroke();
      if (st >= 3) {g.fillStyle = 'rgba(220,235,240,.7)'; g.fillRect(430, 110, 70, 90); g.fillStyle = TEA[te][2]; g.fillRect(434, 196 - 80 * pit, 62, 80 * pit);}
      for (let i = 0; i < 3; i++) {const x = 300 + i * 80, y = 250; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x - 24, y - 30); g.lineTo(x + 24, y - 30); g.lineTo(x + 14, y); g.lineTo(x - 14, y); g.closePath(); g.fill(); g.lineWidth = 3; g.strokeStyle = '#8a7a68'; g.stroke(); g.fillStyle = TEA[te][2]; g.fillRect(x - 18, y - 4 - 22 * Math.min(1, cups[i] / .34), 36, 22 * Math.min(1, cups[i] / .34)); g.fillStyle = '#1d1d1f'; tx(g, String(i + 1), x - 4, y + 38);
        if (steam > 0) {g.strokeStyle = `rgba(255,255,255,${steam})`; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - 34); g.quadraticCurveTo(x + 10, y - 50, x, y - 66); g.stroke();}}
      if (st === 1) OPT(g, TEA.map(x => x[0]), [te]); else if (st >= 2) {tx(g, TEA[te][0] + ` · 建议 ${TEA[te][1][0]}～${TEA[te][1][1]} 秒`, 20, 76); if (st === 2) {g.font = `800 34px ${FONT}`; tx(g, tm.toFixed(1) + ' 秒', 20, 130);} if (res) tx(g, res, 20, 130); if (res2) tx(g, res2, 20, 156);}};
    const G = canvasGame('冲一泡工夫茶', '🍵', 560, 340, draw, (c, down) => {const i = NUM(c); if (!down) return;
      if (st === 0 && c === 'Space') {steam = 1; st = 1;} else if (st === 1 && i >= 0 && i < 4) {te = i; st = 2; tm = 0;}
      else if (st === 2 && c === 'Space') {const [a, b] = TEA[te][1]; res = tm < a - 2 ? '淡了，茶味还没出来' : tm <= b ? '茶汤正好，回甘！' : tm <= b + 6 ? '浓了一点，有点涩' : '泡太久了，苦'; pit = 1; st = 3;}
      else if (st === 3 && i >= 0 && i < 3 && pit > 0) {const d = Math.min(pit, .17); cups[i] += d; pit = Math.max(0, pit - d); if (pit <= .001) {const sp = Math.max(...cups) - Math.min(...cups); res2 = sp < .1 ? '三杯一样多，分得匀' : '有一杯多了点'; st = 4;
        keyFn = c2 => {if (c2 === 'Digit1' && buy(o, {n: `工夫茶（${TEA[te][0]}）`, p: 38, st: 12, kind: 'food', id: 'pj_gongfu_' + te, d: `${o.name} · ${res}`, mins: 15})) {say(`一泡${TEA[te][0]}`, '体力 +12'); stop();}};}}},
      () => st === 0 ? '<kbd>空格</kbd> 烫杯' : st === 1 ? '按数字键选' : st === 2 ? '看秒数，<kbd>空格</kbd> 出汤' : st === 3 ? '<kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> 每按一下倒一点' : '<kbd>1</kbd> 坐下喝 ¥38 · <kbd>Esc</kbd> 算了');}
  // ---- 面馆 / 餐室：自己配一碗（面或饭、汤底或主菜、最多三样浇头，看火候捞面 / 出锅） ----
  function bowl(o) {const nd = /面/.test(o.name), A = nd ? ['细面', '宽面', '米粉', '手擀面'] : ['白米饭', '糙米饭', '意面', '藜麦'], B2 = nd ? [['牛骨汤', '#b5482d'], ['番茄汤', '#e8643c'], ['沙茶汤', '#c8643c'], ['清汤', '#f2e8c0']] : [['鸡排', '#e8a040'], ['番茄牛腩', '#a83a2a'], ['三文鱼', '#f08a5a'], ['煎豆腐', '#f4ecd0']];
    const C = nd ? [['牛肉', '#8a3a2a'], ['卤蛋', '#c98d3a'], ['青菜', '#4a9a3a'], ['豆芽', '#f4f1d0'], ['葱花', '#6ab04a'], ['辣油', '#c8102e']] : [['西兰花', '#3a8a3a'], ['玉米', '#f2d24a'], ['溏心蛋', '#f6c040'], ['紫甘蓝', '#8a3a8a'], ['小番茄', '#e8403a'], ['芝麻', '#f4f1ea']];
    let st = 0, a = 0, b = 0, ph = 0, res = ''; const tp = [];
    const draw = (g, t, dt) => {HEAD(g, '#f6efe4', [nd ? '① 选面' : '① 选主食', nd ? '② 选汤底' : '② 选主菜', '③ 加浇头（最多三样，回车）', nd ? '④ 煮面：白条走到绿区按空格捞' : '④ 看火候：白条走到绿区按空格出锅', '做好了'][st]);
      if (st === 3) ph += dt * 1.1; const cx = 390, cy = 180;
      if (st === 3) {g.fillStyle = '#5a5d60'; g.fillRect(cx - 110, cy - 10, 220, 120); g.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 5; i++) {g.beginPath(); g.arc(cx - 80 + i * 40, cy + 10 + Math.sin(t * 5 + i) * 4, 8, 0, 7); g.fill();}
        const x = (Math.sin(ph) + 1) / 2; g.fillStyle = '#1d1d1f'; g.fillRect(250, 290, 280, 16); g.fillStyle = '#5ab04a'; g.fillRect(250 + 280 * .45, 290, 280 * .15, 16); g.fillStyle = '#ffffff'; g.fillRect(250 + x * 280 - 2, 286, 4, 24);}
      else {g.fillStyle = '#d8cfc0'; g.fillRect(cx - 38, cy + 70, 76, 14); g.fillStyle = '#f4f1ea'; g.beginPath(); g.moveTo(cx - 120, cy); g.quadraticCurveTo(cx, cy + 160, cx + 120, cy); g.fill(); g.lineWidth = 3; g.strokeStyle = '#8a7a68'; g.stroke();
        g.strokeStyle = '#2f5fb0'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 104, cy + 22); g.quadraticCurveTo(cx, cy + 74, cx + 104, cy + 22); g.stroke(); g.fillStyle = '#2f5fb0'; for (let i = -3; i <= 3; i++) {g.beginPath(); g.arc(cx + i * 26, cy + 34 + 12 * (1 - (i / 3.6) ** 2), 4, 0, 7); g.fill();}
        g.fillStyle = nd && st >= 1 ? B2[b][1] : '#fbf8f0'; g.beginPath(); g.ellipse(cx, cy, 116, 34, 0, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#2f5fb0'; g.stroke();
        if (st >= 0 && nd) {g.strokeStyle = '#f2d8a0'; g.lineWidth = 4; for (let i = 0; i < 8; i++) {g.beginPath(); g.moveTo(cx - 80 + i * 20, cy - 6); g.quadraticCurveTo(cx - 70 + i * 20, cy + 12, cx - 60 + i * 20, cy - 4); g.stroke();}}
        if (!nd && st >= 1) {g.fillStyle = B2[b][1]; g.beginPath(); g.ellipse(cx + 20, cy - 6, 50, 18, 0, 0, 7); g.fill();}
        tp.forEach((i, n) => {for (let j = 0; j < 4; j++) {g.fillStyle = C[i][1]; g.beginPath(); g.arc(cx - 70 + n * 50 + (j % 2) * 14, cy - 8 + Math.floor(j / 2) * 12, 7, 0, 7); g.fill();}});}
      if (st === 0) OPT(g, A, [a]); else if (st === 1) OPT(g, B2.map(x => x[0]), [b], 20, 60, 200, B2.map(x => x[1])); else if (st === 2) OPT(g, C.map(x => x[0]), tp, 20, 56, 200, C.map(x => x[1]));
      else {tx(g, `${A[a]} · ${B2[b][0]}`, 20, 76); tx(g, tp.map(i => C[i][0]).join('、') || '不加浇头', 20, 102); if (res) {g.font = `800 17px ${FONT}`; tx(g, res, 20, 132);}}};
    const name = () => nd ? `${B2[b][0].replace('汤', '')}${A[a]}` : `${B2[b][0]}${A[a]}`;
    const G = canvasGame(nd ? '自己配一碗面' : '自己配一份饭', nd ? '🍜' : '🍛', 560, 340, draw, (c, down) => {const i = NUM(c); if (!down) return;
      if (st === 0 && i >= 0 && i < 4) {a = i; st = 1;} else if (st === 1 && i >= 0 && i < 4) {b = i; st = 2;} else if (st === 2 && i >= 0 && i < 6) {const j = tp.indexOf(i); if (j >= 0) tp.splice(j, 1); else if (tp.length < 3) tp.push(i);} else if (st === 2 && c === 'Enter') {st = 3; ph = -Math.PI / 2;}
      else if (st === 3 && c === 'Space') {const x = (Math.sin(ph) + 1) / 2; res = x >= .45 && x <= .6 ? (nd ? '面刚好，有嚼劲！' : '火候刚好！') : x < .45 ? (nd ? '面有点硬' : '嫩了一点') : (nd ? '面煮软了' : '有点老'); st = 4;
        keyFn = c2 => {if (c2 === 'Digit1' && buy(o, {n: `自己配的${name()}`, p: nd ? 32 : 46, st: 25, kind: 'food', id: 'pj_bowl_' + a + b, d: `${o.name} · ${res}`, mins: 25})) {say(`「${name()}」端上桌`, '坐下慢慢吃 · 体力 +25'); stop();}};}},
      () => st < 2 ? '按数字键选' : st === 2 ? '<kbd>1</kbd>～<kbd>6</kbd> 加（再按一下拿掉）· <kbd>回车</kbd> 下锅' : st === 3 ? '<kbd>空格</kbd> 在绿区里按' : `<kbd>1</kbd> 端上桌 ¥${nd ? 32 : 46} · <kbd>Esc</kbd> 算了`);}
  // ---- 花店：包一束花（三样花、配叶、包装纸、丝带、卡片） ----
  function bouquet(o) {const N = {}; const own = (o.goods || []).filter(g => g.m && g.m.t === 'flower' && g.m.k !== 3).map(g => [g.n.replace(/一束|手捧|（.*）/g, '').slice(0, 5), g.m.c]);
    const FL = [...own, ['玫瑰', '#e8506a'], ['满天星白', '#ffffff'], ['向日葵', '#f6d06a'], ['绣球', '#a890d8']].slice(0, 6), LEAF = ['尤加利', '满天星', '龟背叶', '不加'], PAP = [['牛皮纸', '#c9a37a'], ['雾粉', '#f2d0d8'], ['奶白', '#f4efe6'], ['墨绿', '#2f4a3a']], RIB = [['正红', '#c8102e'], ['香槟金', '#d8b26a'], ['白', '#ffffff']];
    let st = 0, lf = 0, pa = 0, ri = 0; const pk = [];
    const draw = (g) => {HEAD(g, '#f4f6f0', ['① 挑花（最多三样，回车）', '② 配叶', '③ 包装纸', '④ 丝带', N.named ? '包好了' : '⑤ 写卡片'][st]); const cx = 390;
      if (st >= 1 && lf < 3) for (let i = 0; i < 7; i++) {const a = -2.6 + i * .35; g.strokeStyle = '#4a8a3a'; g.lineWidth = lf === 1 ? 2 : 5; g.beginPath(); g.moveTo(cx, 220); g.lineTo(cx + Math.cos(a) * 130, 200 + Math.sin(a) * 130); g.stroke(); if (lf === 1) for (let j = 0; j < 4; j++) {g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx + Math.cos(a) * (70 + j * 16), 200 + Math.sin(a) * (70 + j * 16), 3, 0, 7); g.fill();} if (lf === 2 && i % 2) {g.fillStyle = '#2f7a3a'; g.beginPath(); g.ellipse(cx + Math.cos(a) * 110, 200 + Math.sin(a) * 110, 22, 14, a, 0, 7); g.fill();}}
      pk.forEach((i, n) => {for (let j = 0; j < 4; j++) {const a = -2.2 + (n * 4 + j) * .14 + (j % 2) * .05, r = 60 + (j % 3) * 22; g.fillStyle = FL[i][1]; g.beginPath(); g.arc(cx + Math.cos(a) * r, 190 + Math.sin(a) * r, 18, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.arc(cx + Math.cos(a) * r, 190 + Math.sin(a) * r, 7, 0, 7); g.fill();}});
      if (st >= 2) {g.fillStyle = PAP[pa][1]; g.beginPath(); g.moveTo(cx - 100, 150); g.lineTo(cx + 100, 150); g.lineTo(cx + 22, 320); g.lineTo(cx - 22, 320); g.fill(); g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.moveTo(cx - 100, 150); g.lineTo(cx, 170); g.lineTo(cx - 22, 320); g.fill();}
      if (st >= 3) {g.fillStyle = RIB[ri][1]; g.fillRect(cx - 30, 262, 60, 10); g.beginPath(); g.ellipse(cx - 20, 268, 16, 9, -.4, 0, 7); g.ellipse(cx + 20, 268, 16, 9, .4, 0, 7); g.fill();}
      if (N.named) {g.fillStyle = '#ffffff'; g.fillRect(cx + 40, 230, 110, 44); g.fillStyle = '#1d1d1f'; g.font = `700 14px ${FONT}`; tx(g, N.named, cx + 48, 258);}
      if (st === 0) OPT(g, FL.map(x => x[0]), pk, 20, 56, 200, FL.map(x => x[1])); else if (st === 1) OPT(g, LEAF, [lf]); else if (st === 2) OPT(g, PAP.map(x => x[0]), [pa], 20, 60, 200, PAP.map(x => x[1])); else if (st === 3) OPT(g, RIB.map(x => x[0]), [ri], 20, 60, 200, RIB.map(x => x[1]));
      else tx(g, pk.map(i => FL[i][0]).join(' + '), 20, 76);};
    const G = canvasGame('包一束花', '💐', 560, 340, draw, (c, down) => {const i = NUM(c); if (!down) return;
      if (st === 0 && i >= 0 && i < FL.length) {const j = pk.indexOf(i); if (j >= 0) pk.splice(j, 1); else if (pk.length < 3) pk.push(i);} else if (st === 0 && c === 'Enter' && pk.length) st = 1;
      else if (st === 1 && i >= 0 && i < 4) {lf = i; st = 2;} else if (st === 2 && i >= 0 && i < 4) {pa = i; st = 3;} else if (st === 3 && i >= 0 && i < 3) {ri = i; st = 4; finish(G, N, '送给你', nm => ({n: '自己包的一束花', p: 168, kind: 'bag', id: 'pj_bouquet_' + pk.join(''), d: `${o.name} · ${pk.map(i => FL[i][0]).join('、')} · 卡片「${nm}」`}), () => '花包好了');}},
      () => st === 0 ? '数字键挑（再按一下放回）· <kbd>回车</kbd> 下一步' : st < 4 ? '按数字键选' : N.named ? '<kbd>1</kbd> 带走 ¥168 · <kbd>Esc</kbd> 算了' : '写好按回车');}
  // ---- 文具 / 书店：盖一页手账（选图案，方向键挪，空格盖章，T 贴胶带） ----
  function journal(o) {const N = {}; const MOT = ['帆船', '三角梅', '灯塔', '小猫'], INK = ['#2f4a6b', '#c8402a', '#3c6b4a', '#5a3b6b']; let mo = 0, x = 300, y = 170, done = false; const marks = [], keys = new Set();
    const stamp = (g, k, x0, y0, c, a) => {g.save(); g.translate(x0, y0); g.rotate(a); g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 3;
      if (k === 0) {g.beginPath(); g.moveTo(-26, 10); g.lineTo(26, 10); g.lineTo(18, 22); g.lineTo(-18, 22); g.fill(); g.beginPath(); g.moveTo(0, 6); g.lineTo(0, -30); g.lineTo(22, 4); g.fill(); g.beginPath(); g.moveTo(-3, -24); g.lineTo(-20, 4); g.lineTo(-3, 4); g.fill();}
      else if (k === 1) for (let i = 0; i < 5; i++) {const a2 = i * 1.257; g.beginPath(); g.ellipse(Math.cos(a2) * 12, Math.sin(a2) * 12, 12, 7, a2, 0, 7); g.fill();}
      else if (k === 2) {g.beginPath(); g.moveTo(-10, 26); g.lineTo(10, 26); g.lineTo(6, -16); g.lineTo(-6, -16); g.fill(); g.fillRect(-9, -24, 18, 8); g.beginPath(); g.moveTo(9, -20); g.lineTo(34, -30); g.lineTo(34, -10); g.fill();}
      else {g.beginPath(); g.arc(0, 4, 18, 0, 7); g.fill(); g.beginPath(); g.moveTo(-16, -6); g.lineTo(-12, -24); g.lineTo(-2, -12); g.fill(); g.beginPath(); g.moveTo(16, -6); g.lineTo(12, -24); g.lineTo(2, -12); g.fill(); g.beginPath(); g.moveTo(16, 14); g.quadraticCurveTo(36, 18, 30, 0); g.stroke();}
      g.restore();};
    const draw = (g, t, dt) => {const sp = 160 * dt; if (keys.has('ArrowLeft')) x -= sp; if (keys.has('ArrowRight')) x += sp; if (keys.has('ArrowUp')) y -= sp; if (keys.has('ArrowDown')) y += sp; x = Math.max(260, Math.min(530, x)); y = Math.max(70, Math.min(310, y));
      HEAD(g, '#efe6d6', done ? '这一页好了' : '盖一页手账'); g.fillStyle = '#fbf8f0'; g.fillRect(240, 50, 300, 280); g.strokeStyle = '#e4dccb'; g.lineWidth = 1; for (let i = 0; i < 14; i++) {g.beginPath(); g.moveTo(240, 60 + i * 20); g.lineTo(540, 60 + i * 20); g.stroke();}
      for (const m of marks) {if (m.tape) {g.fillStyle = 'rgba(159,200,224,.55)'; g.save(); g.translate(m.x, m.y); g.rotate(m.a); g.fillRect(-50, -10, 100, 20); g.restore();} else {g.globalAlpha = .82; stamp(g, m.k, m.x, m.y, INK[m.k], m.a); g.globalAlpha = 1;}}
      if (!done) {g.globalAlpha = .35; stamp(g, mo, x, y, INK[mo], 0); g.globalAlpha = 1; g.strokeStyle = '#8a6a48'; g.setLineDash([4, 4]); g.strokeRect(x - 36, y - 36, 72, 72); g.setLineDash([]);}
      if (N.named) {g.fillStyle = '#1d1d1f'; g.font = `800 18px ${FONT}`; tx(g, N.named, 256, 44 + 34);}
      OPT(g, MOT, [mo], 20, 60, 190, INK); g.fillStyle = '#1d1d1f'; g.font = `700 14px ${FONT}`; tx(g, `盖了 ${marks.filter(m => !m.tape).length} 个章`, 20, 230);};
    const G = canvasGame('盖一页手账', '📒', 560, 340, draw, (c, down) => {if (c.startsWith('Arrow')) {if (down) keys.add(c); else keys.delete(c); return;} if (!down || done) return; const i = NUM(c);
      if (i >= 0 && i < 4) mo = i; else if (c === 'Space') marks.push({k: mo, x, y, a: (Math.random() - .5) * .4}); else if (c === 'KeyT') marks.push({tape: true, x, y, a: (Math.random() - .5) * .3});
      else if (c === 'Enter' && marks.length) {done = true; finish(G, N, '今天的厦门', nm => ({n: `手账本「${nm}」`, p: 36, kind: 'bag', id: 'pj_journal_' + nm, d: `${o.name} · 自己盖的第一页`}), nm => `「${nm}」放进背包了`);}},
      () => done ? (N.named ? '<kbd>1</kbd> 带走 ¥36 · <kbd>Esc</kbd> 算了' : '给这一页起个标题') : '<kbd>1</kbd>～<kbd>4</kbd> 换图案 · 方向键挪 · <kbd>空格</kbd> 盖章 · <kbd>T</kbd> 贴胶带 · <kbd>回车</kbd> 好了');}
  // ---- 超市：照购物单推车找货（方向键走、空格拿），再到自助结账一样样扫（东西过扫码框时按空格） ----
  function shopList(o) {const POOL = [['芒果', {t: 'groc', k: 0, c: '#ffb030'}, 70, 110, 12], ['青菜', {t: 'groc', k: 3, c: '#5a9a48'}, 70, 230, 6], ['鲜牛奶', {t: 'groc', k: 1, c: '#f8f8f4'}, 250, 56, 22], ['酸奶', {t: 'groc', k: 1, c: '#f4c6d2'}, 420, 56, 12],
      ['海苔脆片', {t: 'groc', k: 2, c: '#2f4a3a'}, 200, 150, 16], ['花生酥', {t: 'groc', k: 2, c: '#e8c46a'}, 200, 230, 18], ['矿泉水', {t: 'groc', k: 4, c: '#9fd8ff'}, 330, 150, 15], ['橙汁', {t: 'drink', k: 1, c: '#ff9a2a'}, 330, 230, 12], ['吐司', {t: 'bread', k: 3}, 460, 150, 14], ['可颂', {t: 'bread', k: 2}, 460, 230, 9]];
    const list = POOL.map((_, i) => i).sort(() => Math.random() - .5).slice(0, 4), got = new Set(), SH = [[30, 90, 30, 170], [180, 120, 40, 140], [310, 120, 40, 140], [440, 120, 40, 140], [200, 36, 280, 20]];
    let st = 0, cx = 520, cy = 300, belt = [], scanned = 0, flash = 0, fc = '', msg = ''; const keys = new Set();
    const hit = (x, y) => SH.some(([a, b, w, h]) => x > a - 12 && x < a + w + 12 && y > b - 12 && y < b + h + 12);
    const draw = (g, t, dt) => {g.fillStyle = '#eef0ec'; g.fillRect(0, 0, 560, 340); g.font = `700 13px ${FONT}`;
      if (st === 0) {const sp = 150 * dt; let nx = cx, ny = cy; if (keys.has('ArrowLeft')) nx -= sp; if (keys.has('ArrowRight')) nx += sp; if (keys.has('ArrowUp')) ny -= sp; if (keys.has('ArrowDown')) ny += sp; nx = Math.max(14, Math.min(546, nx)); ny = Math.max(20, Math.min(326, ny)); if (!hit(nx, cy)) cx = nx; if (!hit(cx, ny)) cy = ny;
        for (const [a, b, w, h] of SH) {g.fillStyle = '#c9a37a'; g.fillRect(a, b, w, h);} g.fillStyle = '#2f7a4a'; ['果蔬', '零食', '饮料', '面包'].forEach((s, i) => g.fillText(s, [28, 182, 312, 442][i], [84, 114, 114, 114][i])); g.fillText('冷柜 · 奶', 300, 30);
        POOL.forEach(([n, m, x, y], i) => {if (got.has(i)) return; ART(g, m, x - 14, y - 14, .3);});
        g.fillStyle = '#2f6bc8'; g.fillRect(500, 280, 56, 56); g.fillStyle = '#fff'; g.fillText('自助', 512, 306); g.fillText('结账', 512, 324);
        g.fillStyle = '#e94b3c'; g.fillRect(cx - 12, cy - 9, 24, 18); g.fillStyle = '#2a2b2f'; g.beginPath(); g.arc(cx - 8, cy + 11, 3, 0, 7); g.arc(cx + 8, cy + 11, 3, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(14, 282, 220, 52); g.fillStyle = '#1d1d1f'; g.fillText('购物单：', 20, 298); list.forEach((i, n) => {g.fillStyle = got.has(i) ? '#5ab04a' : '#1d1d1f'; g.fillText((got.has(i) ? '✓ ' : '· ') + POOL[i][0], 20 + (n % 2) * 106, 314 + Math.floor(n / 2) * 16);});
        if (msg) {g.fillStyle = '#c8402a'; g.fillText(msg, 250, 330);}
        if (list.every(i => got.has(i)) && cx > 494 && cy > 274) {st = 1; belt = list.map((i, n) => ({i, x: 40 - n * 110, ok: false}));}}
      else if (st === 1) {g.fillStyle = '#3a3d40'; g.fillRect(0, 200, 560, 50); g.fillStyle = '#1d1d1f'; g.fillRect(280, 160, 60, 110); g.fillStyle = flash > 0 ? fc : 'rgba(255,60,60,.5)'; g.fillRect(284, 196, 52, 6); if (flash > 0) flash -= dt * 2;
        for (const b of belt) if (!b.ok) {b.x += dt * 120; if (b.x > 600) b.x = -60; ART(g, POOL[b.i][1], b.x - 24, 176, .5);} g.fillStyle = '#1d1d1f'; g.font = `800 18px ${FONT}`; g.fillText('自助结账：东西走到扫码框里按空格', 20, 36); g.font = `700 15px ${FONT}`;
        g.fillText(`扫了 ${scanned} / ${belt.length}`, 20, 70); if (scanned >= belt.length) {st = 2;}}
      else {const tot = list.reduce((a, i) => a + POOL[i][4], 0); g.fillStyle = '#1d1d1f'; g.font = `800 20px ${FONT}`; g.fillText(`一共 ¥${tot}`, 20, 60); g.font = `700 15px ${FONT}`; list.forEach((i, n) => {ART(g, POOL[i][1], 30 + n * 120, 110, .8); g.fillText(`${POOL[i][0]} ¥${POOL[i][4]}`, 30 + n * 120, 210);});}};
    const G = canvasGame('照单买菜 · 自助结账', '🛒', 560, 340, draw, (c, down) => {if (c.startsWith('Arrow')) {if (down) keys.add(c); else keys.delete(c); return;} if (!down) return;
      if (st === 0 && c === 'Space') {let best = -1, bd = 46; POOL.forEach(([n, m, x, y], i) => {const d = Math.hypot(cx - x, cy - y); if (!got.has(i) && d < bd) {bd = d; best = i;}}); if (best < 0) msg = '附近没有货'; else if (list.includes(best)) {got.add(best); msg = '';} else msg = `单上没有${POOL[best][0]}`;}
      else if (st === 1 && c === 'Space') {const b = belt.find(b => !b.ok && Math.abs(b.x - 310) < 26); if (b) {b.ok = true; scanned++; flash = 1; fc = '#5ab04a';} else {flash = 1; fc = '#e94b3c';}}
      else if (st === 2 && c === 'Digit1') {const tot = list.reduce((a, i) => a + POOL[i][4], 0); if (buy(o, {n: '超市一袋（' + list.map(i => POOL[i][0]).join('、') + '）', p: tot, kind: 'bag', id: 'pj_market_' + list.join(''), d: o.name + ' · 自助结账'})) {say('买齐了', '装了一袋放进背包'); stop();}}},
      () => st === 0 ? '方向键推车 · 走到货旁边按 <kbd>空格</kbd> 拿 · 拿齐了去右下角自助结账' : st === 1 ? '东西走到扫码框里按 <kbd>空格</kbd>' : '<kbd>1</kbd> 付款 · <kbd>Esc</kbd> 不买了');}
  // ---- 下沉花园露营：烤串（四串，按 1～4 翻面，两面都金黄才好；C 撒孜然；空格装盘） ----
  function bbq(o) {const SK = [['羊肉串', '#c87a6a'], ['鱿鱼', '#f4e6d0'], ['玉米', '#f2e070'], ['鸡翅', '#f0c0a0']], S = SK.map(() => ({s: [0, 0], d: 0, cumin: 0})); let st = 0, res = '', good = 0;
    const cc = (base, v) => v < .45 ? lerpC(base, '#d9a04a', v / .45 * .5) : v < .85 ? lerpC('#d9a04a', '#a8601a', (v - .45) / .4) : lerpC('#a8601a', '#1d1008', Math.min(1, (v - .85) / .25));
    const draw = (g, t, dt) => {HEAD(g, '#2a2620', ''); g.fillStyle = '#f4e6c8'; g.font = `800 18px ${FONT}`; g.fillText(st ? '装盘了' : '烤串：按 1～4 翻面，两面都金黄就好', 20, 36); g.font = `700 15px ${FONT}`;
      g.fillStyle = '#1d1d1f'; g.fillRect(160, 80, 380, 220); for (let i = 0; i < 40; i++) {g.fillStyle = `rgba(255,${90 + (i * 37) % 80},30,${.4 + .3 * Math.sin(t * 3 + i)})`; g.beginPath(); g.arc(170 + (i * 47) % 360, 100 + (i * 29) % 190, 10, 0, 7); g.fill();}
      g.strokeStyle = '#8a8e92'; g.lineWidth = 2; for (let x = 170; x < 540; x += 18) {g.beginPath(); g.moveTo(x, 80); g.lineTo(x, 300); g.stroke();}
      S.forEach((k, i) => {if (!st) k.s[k.d] += dt * (.07 + i * .006); const y = 110 + i * 50; g.strokeStyle = '#c9a35a'; g.lineWidth = 4; g.beginPath(); g.moveTo(140, y); g.lineTo(520, y); g.stroke();
        const up = k.s[1 - k.d]; for (let j = 0; j < 5; j++) {g.fillStyle = cc(SK[i][1], Math.max(up, k.s[k.d] * .3)); g.beginPath(); if (i === 2) g.ellipse(230 + j * 52, y, 26, 16, 0, 0, 7); else g.roundRect(208 + j * 52, y - 14, 42, 28, 8); g.fill();}
        if (k.cumin) {g.fillStyle = '#5a3a1a'; for (let j = 0; j < 24; j++) g.fillRect(210 + (j * 53) % 250, y - 10 + (j * 7) % 20, 2, 2);}
        g.fillStyle = '#f4e6c8'; g.fillText(`${i + 1} ${SK[i][0]}`, 20, y + 5); for (let s2 = 0; s2 < 2; s2++) {g.fillStyle = '#4a4640'; g.fillRect(100 + s2 * 24, y - 8, 18, 16); g.fillStyle = cc(SK[i][1], k.s[s2]); g.fillRect(102 + s2 * 24, y - 6, 14, 12);}});
      if (res) {g.fillStyle = '#f6d06a'; g.font = `800 17px ${FONT}`; g.fillText(res, 20, 326);}};
    const G = canvasGame('露营烤串', '🍢', 560, 340, draw, (c, down) => {if (!down) return; const i = NUM(c);
      if (!st && i >= 0 && i < 4) S[i].d ^= 1; else if (!st && c === 'KeyC') S.forEach(k => k.cumin = 1);
      else if (!st && c === 'Space') {good = S.filter(k => k.s.every(v => v >= .45 && v < .9)).length; const burnt = S.filter(k => k.s.some(v => v >= 1)).length; res = `烤好 ${good} 串` + (burnt ? `，糊了 ${burnt} 串` : '') + (S[0].cumin ? '，撒了孜然' : ''); st = 1;
        keyFn = c2 => {if (c2 === 'Digit1' && buy(o, {n: `自己烤的串（${Math.max(1, good)} 串好的）`, p: 24, st: 6 + good * 4, kind: 'food', id: 'pj_bbq', d: `${o.name} · ${res}`, mins: 15})) {say('坐在草地上吃串', `体力 +${6 + good * 4}`); stop();}};}},
      () => !st ? '<kbd>1</kbd>～<kbd>4</kbd> 翻面（左边两个小方块是两面的颜色）· <kbd>C</kbd> 撒孜然 · <kbd>空格</kbd> 装盘' : '<kbd>1</kbd> 付款 ¥24 坐下吃 · <kbd>Esc</kbd> 算了');}
  // ---- 甜品、面包、正餐、B1 饮料的点单：端上来的就是菜单图标那一幅（mall_menus.js 的 foodArt），放大摆在盘子 / 桌上 ----
  function serveFood(o, it) {const dish = it.dish || 'meal', line = {meal: '店员端到桌上：坐下慢慢吃', cake: '装在小碟子里，配一把叉子', bread: '装进纸袋，还热乎', drink: '做好递给你，可以带走'}[dish] || '端上来了', mins = dish === 'meal' ? 25 : 10;
    const draw = (g, t) => {g.fillStyle = '#f6efe4'; g.fillRect(0, 0, 560, 340); g.fillStyle = '#c9a37a'; g.fillRect(0, 286, 560, 54); g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.ellipse(400, 300, 150, 22, 0, 0, 7); g.fill();
      ART(g, it.m, 256, 12, 3); g.fillStyle = '#1d1d1f'; g.font = `800 20px ${FONT}`; g.fillText(it.n, 24, 46); g.font = `700 15px ${FONT}`; g.fillStyle = '#5a4a40'; g.fillText(`¥${it.p} · 体力 +${it.st || 10}`, 24, 74); g.fillText(line, 24, 104);
      const k = (Math.sin(t * 3) + 1) / 2; g.fillStyle = `rgba(200,100,60,${.4 + k * .5})`; g.fillText(o.name, 24, 130);};
    begin(); curO = o; canvasGame(it.n, {meal: '🍽', cake: '🍰', bread: '🥐', drink: '🥤'}[dish] || '🍽', 560, 340, draw, (c, down) => {if (!down) return; if (c === 'Digit1') {if (buy(o, {n: it.n, p: it.p, st: it.st, kind: 'food', id: it.id, d: o.name + ' · ' + it.n, mins})) {say(`「${it.n}」`, `体力 +${it.st || 10}`); stop();}}},
      () => '<kbd>1</kbd> 付款 · <kbd>Esc</kbd> 不要了');}
  // ---------- 入口 ----------
  // ======== L2（生图建模 12-23）：运动店投篮、设计师店印 T 恤、潮玩店拆盲盒 ========
  // ---- 运动：投篮机（先按空格定出手角度，再按空格定力度；力度条上亮的那段是这个角度能进的力度；五个球） ----
  function hoop(o) {const G0 = 600, X0 = 90, Y0 = 268, RX = 468, RY = 128, RW = 20; let st = 0, ph = 0, ang = 50, pw = 0, ball = null, n = 0, score = 0, msg = '', done = false;
    const vOf = p => 380 + p * 320, need = a => {const r = a * Math.PI / 180, dx = RX - X0, dy = Y0 - RY, k = dx * Math.tan(r) - dy; return k > 0 ? Math.sqrt(G0 * dx * dx / (2 * k * Math.cos(r) ** 2)) : 1e9;};
    const zone = () => {const p = (need(ang) - 380) / 320; return [p - .045, p + .045];};
    const draw = (g, t, dt) => {HEAD(g, '#eef1f4', done ? `投完了：五个进 ${score} 个` : `投篮机 · 第 ${Math.min(n + 1, 5)} 个球 · 进了 ${score}`);
      g.fillStyle = '#c98d5e'; g.fillRect(0, 300, 560, 40); g.strokeStyle = '#f4efe6'; g.lineWidth = 3; g.beginPath(); g.arc(X0 + 40, 300, 60, Math.PI, 0); g.stroke();
      g.fillStyle = '#2a2b2f'; g.fillRect(RX + 34, 60, 8, 240); g.fillStyle = '#f8f8f4'; g.fillRect(RX + 10, 76, 30, 70); g.strokeStyle = '#c8402a'; g.lineWidth = 2; g.strokeRect(RX + 14, 100, 20, 24);
      g.strokeStyle = '#e8603a'; g.lineWidth = 4; g.beginPath(); g.moveTo(RX - RW, RY); g.lineTo(RX + RW, RY); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.5; for (let i = 0; i < 5; i++) {g.beginPath(); g.moveTo(RX - RW + i * 10, RY); g.lineTo(RX - RW * .6 + i * 6, RY + 30); g.stroke();}
      if (st === 0) {ph += dt * 1.4; ang = 42 + 23 * (Math.sin(ph) + 1) / 2;} else if (st === 1) {ph += dt * 1.3; pw = (Math.sin(ph) + 1) / 2;}
      const r = ang * Math.PI / 180; if (st <= 1) {g.strokeStyle = '#8a8e92'; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(X0, Y0); g.lineTo(X0 + Math.cos(r) * 90, Y0 - Math.sin(r) * 90); g.stroke(); g.setLineDash([]);}
      if (st === 1 || st === 2) {const [z0, z1] = zone(); g.fillStyle = '#1d1d1f'; g.fillRect(30, 110, 18, 160); g.fillStyle = '#5ab04a'; g.fillRect(30, 270 - 160 * Math.min(1, z1), 18, 160 * (Math.min(1, z1) - Math.max(0, z0))); g.fillStyle = '#ffd23a'; g.fillRect(26, 268 - 160 * pw, 26, 4);}
      if (ball) {ball.t += dt; const v = vOf(ball.p), x = X0 + v * Math.cos(ball.a) * ball.t, y = Y0 - v * Math.sin(ball.a) * ball.t + G0 * ball.t * ball.t / 2;
        if (!ball.res && y >= RY && ball.prevY < RY) {const d = Math.abs(x - RX); ball.res = d < RW - 6 ? 'in' : d < RW + 8 ? 'rim' : 'out';}
        ball.prevY = y; g.fillStyle = '#e8743a'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.strokeStyle = '#5a2a1a'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 10, 0, 7); g.moveTo(x - 10, y); g.lineTo(x + 10, y); g.stroke();
        if (y > 330 || x > 580) {n++; if (ball.res === 'in') {score++; msg = '进了！';} else msg = ball.res === 'rim' ? '打框弹出来了' : '没进'; ball = null; if (n >= 5) {done = true; st = 3;} else {st = 0; ph = Math.random() * 6;}}}
      else if (st <= 1) {g.fillStyle = '#e8743a'; g.beginPath(); g.arc(X0, Y0, 10, 0, 7); g.fill();}
      g.font = `700 15px ${FONT}`; tx(g, msg, 200, 70); if (done) {g.font = `800 20px ${FONT}`; tx(g, score >= 3 ? `进了 ${score} 个，店员送你一副运动护腕` : `进了 ${score} 个，进三个以上有小礼物`, 120, 200);}};
    const G = canvasGame('投篮机', '🏀', 560, 340, draw, (c, down) => {if (!down) return;
      if (c === 'Space' && st === 0) {st = 1; ph = -Math.PI / 2;} else if (c === 'Space' && st === 1) {st = 2; ball = {t: 0, a: ang * Math.PI / 180, p: pw, prevY: Y0}; msg = '';}
      else if (done && c === 'Digit1') {if (score >= 3 && buy(o, {n: '运动护腕（投篮赢的）', p: 0, kind: 'bag', id: 'pj_hoop_band', d: `${o.name} · 五投 ${score} 中`})) say('护腕放进背包了', `五投 ${score} 中`); n = 0; score = 0; done = false; st = 0; msg = '';}},
      () => st === 0 ? '<kbd>空格</kbd> 定出手角度' : st === 1 ? '<kbd>空格</kbd> 在绿段里定力度' : st === 2 ? '看球……' : `<kbd>1</kbd> ${score >= 3 ? '领护腕，' : ''}再来五个 · <kbd>Esc</kbd> 不玩了`);}
  // ---- 设计师店：印一件 T 恤（选底色 → 选图案、方向键挪位置、空格印，最多三个 → 回车起名 → 买下当场穿上） ----
  function teePrint(o) {const COL = [['白', '#f6f4ee'], ['墨黑', '#2a2b2f'], ['雾蓝', '#9ab0c8'], ['砖红', '#b5482d'], ['燕麦', '#d8c8a8']], MOT = ['白鹭', '三角梅', '帆船', '骑楼'], INK = ['#2f4a6b', '#c8402a', '#3c6b4a', '#c9a35a'];
    let st = 0, ci = 0, mo = 0, x = 380, y = 170; const marks = [], keys = new Set(), N = {};
    const motif = (g, k, x0, y0, c) => {g.save(); g.translate(x0, y0); g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 3;
      if (k === 0) {g.beginPath(); g.ellipse(0, 0, 18, 9, -.3, 0, 7); g.fill(); g.beginPath(); g.moveTo(10, -6); g.quadraticCurveTo(16, -26, 26, -24); g.stroke(); g.beginPath(); g.moveTo(-6, 0); g.lineTo(-30, -14); g.lineTo(-10, 6); g.fill(); g.beginPath(); g.moveTo(0, 8); g.lineTo(-2, 24); g.moveTo(6, 8); g.lineTo(8, 24); g.stroke();}
      else if (k === 1) for (let i = 0; i < 3; i++) {const a = i * 2.094; g.beginPath(); g.ellipse(Math.cos(a) * 11, Math.sin(a) * 11, 13, 9, a, 0, 7); g.fill();}
      else if (k === 2) {g.beginPath(); g.moveTo(-24, 12); g.lineTo(24, 12); g.lineTo(16, 24); g.lineTo(-16, 24); g.fill(); g.beginPath(); g.moveTo(2, 8); g.lineTo(2, -28); g.lineTo(22, 6); g.fill(); g.beginPath(); g.moveTo(-2, -22); g.lineTo(-18, 6); g.lineTo(-2, 6); g.fill();}
      else {g.fillRect(-24, -6, 48, 30); g.clearRect && 0; g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 3; i++) {g.beginPath(); g.arc(-15 + i * 15, 24, 6, Math.PI, 0); g.fill();} g.fillStyle = c; g.beginPath(); g.moveTo(-28, -6); g.lineTo(0, -24); g.lineTo(28, -6); g.fill();}
      g.restore();};
    const shirt = g => {const c = COL[ci][1]; g.fillStyle = c; g.beginPath(); g.moveTo(300, 70); g.lineTo(340, 56); g.quadraticCurveTo(380, 76, 420, 56); g.lineTo(460, 70); g.lineTo(490, 120); g.lineTo(458, 136); g.lineTo(448, 118); g.lineTo(448, 300); g.lineTo(312, 300); g.lineTo(312, 118); g.lineTo(302, 136); g.lineTo(270, 120); g.closePath(); g.fill(); g.lineWidth = 3; g.strokeStyle = '#6a5e52'; g.stroke();
      g.strokeStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.moveTo(352, 60); g.quadraticCurveTo(380, 84, 408, 60); g.stroke();};
    const draw = (g, t, dt) => {const sp = 150 * dt; if (st === 1) {if (keys.has('ArrowLeft')) x -= sp; if (keys.has('ArrowRight')) x += sp; if (keys.has('ArrowUp')) y -= sp; if (keys.has('ArrowDown')) y += sp;} x = Math.max(335, Math.min(425, x)); y = Math.max(110, Math.min(270, y));
      HEAD(g, '#f2eee6', ['① 选 T 恤底色', '② 选图案、挪位置，空格印（最多三个，回车下一步）', '③ 起个名字', '印好了'][st]); shirt(g);
      for (const m of marks) motif(g, m.k, m.x, m.y, ci === 1 && m.k === 0 ? '#f6f4ee' : INK[m.k]);
      if (N.named) {g.fillStyle = ci === 1 ? '#f6f4ee' : '#2a2b2f'; g.font = `800 15px ${FONT}`; g.textAlign = 'center'; g.fillText(N.named, 380, 285); g.textAlign = 'left';}
      if (st === 1 && marks.length < 3) {g.globalAlpha = .4; motif(g, mo, x, y, INK[mo]); g.globalAlpha = 1; g.strokeStyle = '#8a6a48'; g.setLineDash([4, 4]); g.strokeRect(x - 34, y - 32, 68, 64); g.setLineDash([]);}
      if (st === 0) OPT(g, COL.map(c => c[0]), [ci], 20, 60, 200, COL.map(c => c[1])); else OPT(g, MOT, [mo], 20, 60, 200, INK);
      g.fillStyle = '#1d1d1f'; g.font = `700 14px ${FONT}`; tx(g, `印了 ${marks.length} / 3 个`, 20, 240); tx(g, '¥199 · 买下当场穿上', 20, 266);};
    const G = canvasGame('印一件 T 恤', '👕', 560, 340, draw, (c, down) => {if (c.startsWith('Arrow')) {if (down) keys.add(c); else keys.delete(c); return;} if (!down) return; const i = NUM(c);
      if (st === 0 && i >= 0 && i < COL.length) {ci = i; st = 1;} else if (st === 1 && i >= 0 && i < 4) mo = i; else if (st === 1 && c === 'Space' && marks.length < 3) marks.push({k: mo, x, y});
      else if (st === 1 && c === 'Enter' && marks.length) {st = 2; askName(G.p, '我的厦门', nm => {N.named = nm; st = 3; keyFn = c2 => {if (c2 === 'Digit1' && sell(o, {n: `自印 T 恤「${nm}」`, p: 199, id: 'pj_tee_' + ci + '_' + nm, wear: true}, {top: 'tee', topColor: COL[ci][1]})) stop();};});}},
      () => st === 0 ? '按数字键选底色' : st === 1 ? '<kbd>1</kbd>～<kbd>4</kbd> 换图案 · 方向键挪 · <kbd>空格</kbd> 印 · <kbd>回车</kbd> 下一步' : st === 2 ? '在下面写一句（十个字以内）' : '<kbd>1</kbd> 买下 ¥199 当场穿上 · <kbd>Esc</kbd> 算了');}
  // ---- 潮玩：拆盲盒（九个盒子挑一个 → 连按空格撕开 → 看抽到哪一只；藏着一只金色白鹭，十二分之一） ----
  const BLIND_GOT = new Set();
  function blindBox(o) {const SER = [['白鹭', '#f6f4ee', '#e8a84a'], ['海龟', '#5a9a6a', '#3a6a4a'], ['橘猫', '#f0a050', '#f6f4ee'], ['小章鱼', '#e87a8a', '#c85a6a'], ['海豚', '#7aa8d8', '#e8eef4'], ['招潮蟹', '#d8503a', '#f6d0a0']], GOLD = ['金色白鹭（隐藏款）', '#e8c050', '#fff2c0'];
    let st = 0, pick = 4, tear = 0, got = null, shake = 0;
    const fig = (g, f, x, y, s) => {g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#2a2b2f'; g.globalAlpha = .15; g.beginPath(); g.ellipse(0, 52, 40, 8, 0, 0, 7); g.fill(); g.globalAlpha = 1;
      g.fillStyle = f[1]; g.beginPath(); g.ellipse(0, 18, 34, 34, 0, 0, 7); g.fill(); g.beginPath(); g.arc(0, -26, 26, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#5a4a3a'; g.stroke();
      g.fillStyle = f[2]; g.beginPath(); g.ellipse(0, 26, 18, 16, 0, 0, 7); g.fill(); g.fillStyle = '#1d1d1f'; g.beginPath(); g.arc(-9, -28, 3.5, 0, 7); g.arc(9, -28, 3.5, 0, 7); g.fill();
      g.fillStyle = '#f0907a'; g.globalAlpha = .6; g.beginPath(); g.arc(-15, -18, 4, 0, 7); g.arc(15, -18, 4, 0, 7); g.fill(); g.globalAlpha = 1;
      const n = f[0]; g.fillStyle = f[2];
      if (/白鹭/.test(n)) {g.fillStyle = '#e8a84a'; g.beginPath(); g.moveTo(-4, -20); g.lineTo(4, -20); g.lineTo(0, -8); g.fill(); g.strokeStyle = f[1]; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -50); g.quadraticCurveTo(10, -66, 18, -60); g.stroke();}
      else if (/猫/.test(n)) {g.fillStyle = f[1]; for (const e of [-1, 1]) {g.beginPath(); g.moveTo(e * 22, -38); g.lineTo(e * 14, -58); g.lineTo(e * 4, -46); g.fill();}}
      else if (/章鱼/.test(n)) for (let i = 0; i < 5; i++) {g.fillStyle = f[1]; g.beginPath(); g.ellipse(-24 + i * 12, 50, 6, 12, 0, 0, 7); g.fill();}
      else if (/海龟/.test(n)) {g.fillStyle = f[2]; for (let i = 0; i < 3; i++) {g.beginPath(); g.arc(-12 + i * 12, 14, 6, 0, 7); g.fill();}}
      else if (/海豚/.test(n)) {g.fillStyle = f[1]; g.beginPath(); g.moveTo(-6, -50); g.lineTo(10, -66); g.lineTo(10, -48); g.fill();}
      else if (/蟹/.test(n)) {g.fillStyle = f[1]; for (const e of [-1, 1]) {g.beginPath(); g.arc(e * 42, -4, 12, 0, 7); g.fill();}}
      if (f === GOLD) {g.strokeStyle = '#fff2c0'; g.lineWidth = 2; for (let i = 0; i < 8; i++) {const a = i * .785; g.beginPath(); g.moveTo(Math.cos(a) * 62, Math.sin(a) * 62 - 6); g.lineTo(Math.cos(a) * 76, Math.sin(a) * 76 - 6); g.stroke();}}
      g.restore();};
    const draw = (g, t, dt) => {HEAD(g, '#f4eef6', ['① 挑一个盒子（1～9）', '② 连按空格撕开包装', '抽到了！'][st]);
      if (st === 0) for (let i = 0; i < 9; i++) {const x = 250 + (i % 3) * 90, y = 70 + Math.floor(i / 3) * 86; g.fillStyle = i === pick ? '#ffe9b8' : '#fff'; g.fillRect(x - 4, y - 4, 78, 78); g.fillStyle = ['#8a6ab0', '#e87a8a', '#5a9ad8'][i % 3]; g.fillRect(x, y, 70, 70); g.fillStyle = '#fff'; g.font = `800 26px ${FONT}`; g.fillText('?', x + 27, y + 46); g.font = `700 12px ${FONT}`; g.fillText(String(i + 1), x + 4, y + 14);}
      if (st === 1) {shake = Math.max(0, shake - dt * 4); const dx = Math.sin(t * 40) * 6 * shake; g.save(); g.translate(390 + dx, 180); g.fillStyle = ['#8a6ab0', '#e87a8a', '#5a9ad8'][pick % 3]; g.fillRect(-70, -70, 140, 140); g.fillStyle = '#fff'; g.font = `800 50px ${FONT}`; g.fillText('?', -14, 18);
        g.fillStyle = '#f2eee6'; for (let i = 0; i < tear; i++) {g.beginPath(); g.moveTo(-70 + i * 18, -70); g.lineTo(-58 + i * 18, -40 - (i % 2) * 14); g.lineTo(-46 + i * 18, -70); g.fill();} g.restore();
        g.fillStyle = '#1d1d1f'; g.fillRect(310, 290, 160, 12); g.fillStyle = '#c8402a'; g.fillRect(310, 290, 160 * tear / 8, 12);}
      if (st === 2) {const s = Math.min(1.6, .2 + (t - got.t0) * 2.4); g.fillStyle = got.f === GOLD ? '#fff4d0' : '#fff'; g.beginPath(); g.arc(390, 175, 110, 0, 7); g.fill(); fig(g, got.f, 390, 180, s);
        g.font = `800 20px ${FONT}`; tx(g, got.f[0] + (got.f === GOLD ? '！！' : ''), 300, 318);}
      g.font = `700 14px ${FONT}`; tx(g, '海岛动物系列 · ¥59 一个', 20, 70); tx(g, `收集了 ${BLIND_GOT.size} / 7`, 20, 96); let yy = 126; for (const f of [...SER, GOLD]) {g.fillStyle = BLIND_GOT.has(f[0]) ? f[1] : '#d8d4cc'; g.beginPath(); g.arc(30, yy - 5, 7, 0, 7); g.fill(); g.font = `600 13px ${FONT}`; tx(g, BLIND_GOT.has(f[0]) || f !== GOLD ? f[0] : '？？？', 44, yy); yy += 22;}};
    const G = canvasGame('拆盲盒', '🎁', 560, 340, draw, (c, down) => {if (!down) return; const i = NUM(c);
      if (st === 0 && i >= 0 && i < 9) pick = i; else if (st === 0 && (c === 'Enter' || c === 'Space')) {if (!buy(o, {n: '盲盒 · 海岛动物系列', p: 59, kind: 'bag', id: 'pj_blind_' + Date.now(), d: o.name + ' · 还没拆'})) return; st = 1; tear = 0;}
      else if (st === 1 && c === 'Space') {tear++; shake = 1; if (tear >= 8) {const f = Math.random() < 1 / 12 ? GOLD : SER[Math.floor(Math.random() * SER.length)]; got = {f, t0: performance.now() / 1000}; BLIND_GOT.add(f[0]); st = 2; say(`抽到「${f[0]}」`, f === GOLD ? '隐藏款！' : `收集了 ${BLIND_GOT.size} / 7`);}}
      else if (st === 2 && c === 'Digit1') {st = 0;}},
      () => st === 0 ? '<kbd>1</kbd>～<kbd>9</kbd> 挑盒子 · <kbd>空格</kbd> 买下拆开 ¥59' : st === 1 ? '<kbd>空格</kbd> 连按撕开' : '<kbd>1</kbd> 再拆一个 · <kbd>Esc</kbd> 不拆了');}
  // ---- L3（12-24）琴行：跟着亮起的键弹一段（三首公版小曲，现合成琴音） ----
  let AC = null; const tone = f => {try {if (document.documentElement.dataset.citySound === 'off') return; AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    const t = AC.currentTime, o = AC.createOscillator(), v = AC.createGain(); o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(.001, t); v.gain.exponentialRampToValueAtTime(.22, t + .015); v.gain.exponentialRampToValueAtTime(.001, t + .7); o.connect(v); v.connect(AC.destination); o.start(t); o.stop(t + .75);} catch (e) {}};
  function piano(o) {const HZ = [262, 294, 330, 349, 392, 440, 494, 523], KN = ['do', 're', 'mi', 'fa', 'sol', 'la', 'si', 'do\u0307'];
    const SONG = [['小星星', '11556654433221'], ['两只老虎', '12311231345345'], ['欢乐颂', '334554321123322']];
    let st = 0, s = 0, i = 0, miss = 0, lit = -1, litT = -9, now = 0, flash = -9;
    const draw = (g, t) => {now = t; HEAD(g, '#f8ecec', ['① 挑一首', '② 照着亮的键弹', '弹完了'][st]);
      if (st === 0) OPT(g, SONG.map(x => x[0]), [s], 170, 80, 220);
      else {const q = SONG[s][1]; for (let j = 0; j < q.length; j++) {g.fillStyle = j < i ? '#c96a7a' : j === i && st === 1 ? '#f2b134' : '#e0d4c8'; g.beginPath(); g.arc(40 + j * 34, 74 + Math.sin(j * .9) * 6, 12, 0, 7); g.fill(); g.fillStyle = j <= i ? '#fff' : '#6a5a4a'; g.font = `800 13px ${FONT}`; g.fillText(q[j], 36 + j * 34, 79 + Math.sin(j * .9) * 6);}
        const want = st === 1 ? +q[i] - 1 : -1; for (let k = 0; k < 8; k++) {const x = 40 + k * 60, on = k === lit && now - litT < .25; g.fillStyle = on ? '#f6b8c4' : k === want ? '#ffe39a' : '#fffdf8'; g.fillRect(x, 120, 56, 180); g.strokeStyle = '#3a2c22'; g.lineWidth = 2; g.strokeRect(x, 120, 56, 180);
          g.fillStyle = '#3a2c22'; g.font = `800 16px ${FONT}`; g.fillText(KN[k], x + 16, 270); g.font = `700 13px ${FONT}`; g.fillText(k + 1, x + 24, 292);}
        for (const k of [0, 1, 3, 4, 5]) {g.fillStyle = '#2a1a14'; g.fillRect(40 + k * 60 + 40, 120, 32, 104);}
        if (now - flash < .3) {g.fillStyle = 'rgba(220,80,80,.18)'; g.fillRect(0, 0, 560, 340);}
        if (st === 2) {g.fillStyle = 'rgba(255,255,255,.93)'; g.fillRect(100, 120, 360, 110); g.fillStyle = '#1d1d1f'; g.font = `800 22px ${FONT}`; g.fillText(`《${SONG[s][0]}》 ${'★'.repeat(miss === 0 ? 3 : miss < 4 ? 2 : 1)}`, 140, 165); g.font = `700 15px ${FONT}`; tx(g, miss ? `错了 ${miss} 个键` : '一个没错，店员都鼓掌了', 140, 200);}}};
    canvasGame('弹一段曲子', '🎹', 560, 340, draw, (c, down) => {if (!down) return; const n = NUM(c);
      if (st === 0) {if (n >= 0 && n < 3) {s = n; st = 1; i = 0; miss = 0;} return;}
      if (st === 1 && n >= 0 && n < 8) {tone(HZ[n]); lit = n; litT = now; if (n === +SONG[s][1][i] - 1) {i++; if (i >= SONG[s][1].length) st = 2;} else {miss++; flash = now;} return;}
      if (st === 2 && c === 'Digit1') {st = 0; lit = -1;}},
      () => st === 0 ? '<kbd>1</kbd>～<kbd>3</kbd> 挑一首' : st === 1 ? '<kbd>1</kbd>～<kbd>8</kbd> 按亮着的键' : '<kbd>1</kbd> 再弹一首 · <kbd>Esc</kbd> 放下');}
  // ---- 数码店：装一台电脑（零件要按顺序装），点亮灯效 ----
  function pcBuild(o) {const N = {}, CASE = [['曜石黑', '#2a2b2f'], ['珍珠白', '#f4f4f2'], ['海盐蓝', '#5a9ac8']], GLOW = [['鹭岛青', '#2fd0c0'], ['凤凰红', '#ff5a5a'], ['晚霞紫', '#b07aff'], ['柠檬黄', '#ffd84a']];
    const PART = [['显卡', 3], ['处理器', 0], ['内存条', 2], ['散热器', 1]], ORDER = ['处理器', '散热器', '内存条', '显卡'];
    let st = 0, cs = 0, gw = 0, done = 0, bad = -9, now = 0, spin = 0;
    const draw = (g, t, dt) => {now = t; spin += dt * (st >= 3 ? 9 : 0); HEAD(g, '#e9f2f4', ['① 选机箱', `② 按顺序装零件（下一个装什么？已装 ${done}/4）`, '③ 选灯效颜色', N.named ? '开机成功' : '④ 开机了，给它起个名字'][st]);
      const col = st >= 2 ? GLOW[gw][1] : '#9aa4ac'; g.fillStyle = CASE[cs][1]; g.beginPath(); g.roundRect(290, 58, 240, 260, 12); g.fill(); g.fillStyle = '#161a20'; g.fillRect(304, 72, 212, 232);
      g.fillStyle = '#245a46'; g.fillRect(320, 86, 150, 190); for (let k = 0; k < 9; k++) {g.fillStyle = '#c8a23a'; g.fillRect(328 + k * 15, 92 + (k * 53) % 170, 5, 3);}
      if (done > 0) {g.fillStyle = '#c9ccd0'; g.fillRect(352, 108, 54, 54); g.fillStyle = '#6a6e74'; g.fillRect(362, 118, 34, 34);}
      if (done > 1) {g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(379, 135, 34, 0, 7); g.stroke(); g.fillStyle = '#2a2e36'; for (let k = 0; k < 5; k++) {g.beginPath(); g.ellipse(379 + Math.cos(spin + k * 1.257) * 15, 135 + Math.sin(spin + k * 1.257) * 15, 13, 6, spin + k * 1.257, 0, 7); g.fill();}}
      if (done > 2) for (let k = 0; k < 2; k++) {g.fillStyle = '#2a2e36'; g.fillRect(422 + k * 16, 100, 11, 92); g.fillStyle = col; g.fillRect(422 + k * 16, 100, 11, 7);}
      if (done > 3) {g.fillStyle = '#3a404a'; g.fillRect(326, 206, 178, 34); g.fillStyle = col; g.fillRect(326, 206, 178, 5); for (const x of [356, 410]) {g.strokeStyle = '#c9ccd0'; g.lineWidth = 2; g.beginPath(); g.arc(x, 226, 11, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x, 226); g.lineTo(x + Math.cos(spin) * 11, 226 + Math.sin(spin) * 11); g.stroke();}}
      if (st >= 3) {g.globalAlpha = .18 + .06 * Math.sin(t * 3); g.fillStyle = col; g.fillRect(304, 72, 212, 232); g.globalAlpha = 1;}
      if (now - bad < .9) {g.fillStyle = '#c8301a'; g.font = `800 15px ${FONT}`; g.fillText('装不上，先装别的', 40, 250);}
      if (st === 0) OPT(g, CASE.map(x => x[0]), [cs], 30, 70, 210, CASE.map(x => x[1]));
      if (st === 1) OPT(g, PART.map(x => x[0]), PART.map((x, j) => ORDER.indexOf(x[0]) < done ? j : -1), 30, 70, 210);
      if (st === 2) OPT(g, GLOW.map(x => x[0]), [gw], 30, 70, 210, GLOW.map(x => x[1]));
      if (N.named) {g.font = `800 20px ${FONT}`; tx(g, `「${N.named}」`, 40, 130); g.font = `700 14px ${FONT}`; tx(g, `${CASE[cs][0]}机箱 · ${GLOW[gw][0]}灯`, 40, 164); tx(g, '做成摆件带走 ¥199', 40, 194);}};
    const G = canvasGame('装一台电脑', '🖥', 560, 340, draw, (c, down) => {if (!down) return; const n = NUM(c);
      if (st === 0) {if (n >= 0 && n < 3) cs = n; else if (c === 'Enter') st = 1;}
      else if (st === 1) {if (n >= 0 && n < 4) {if (PART[n][0] === ORDER[done]) {done++; if (done === 4) st = 2;} else if (ORDER.indexOf(PART[n][0]) > done) bad = now;}}
      else if (st === 2) {if (n >= 0 && n < 4) gw = n; else if (c === 'Enter') {st = 3; finish(G, N, '我的第一台', nm => ({n: `自装主机摆件（${nm}）`, p: 199, kind: 'bag', id: 'pj_pc_' + Date.now(), d: `${CASE[cs][0]} · ${GLOW[gw][0]}灯`}), nm => `「${nm}」打包好了`);}}},
      () => st === 0 ? '<kbd>1</kbd>～<kbd>3</kbd> 选颜色 · <kbd>回车</kbd> 开始装' : st === 1 ? '<kbd>1</kbd>～<kbd>4</kbd> 装零件（想想先后）' : st === 2 ? '<kbd>1</kbd>～<kbd>4</kbd> 选灯色 · <kbd>回车</kbd> 开机' : N.named ? '<kbd>1</kbd> 买下摆件 · <kbd>Esc</kbd> 不要了' : '起个名字');}
  // ---- 书店：做一张书签 ----
  function bookmark(o) {const N = {}, PAPER = [['米白宣纸', '#f6f0dc'], ['天青', '#bcdce8'], ['藕粉', '#f4d4da'], ['竹纸黄', '#e8d8a0']], FL = [['凤凰花', '#e8502a'], ['三角梅', '#d8388a'], ['银杏叶', '#e8c02a'], ['蕨叶', '#4f8a44']], CORD = [['朱红', '#c8301a'], ['靛蓝', '#2f4a8a'], ['墨绿', '#2f5a3a']];
    let st = 0, pa = 0, fl = 0, cd = 0, x = 280, y = 120; const stuck = [];
    const leaf = (g, k, px, py, r) => {g.save(); g.translate(px, py); g.rotate(r); g.fillStyle = FL[k][1]; g.strokeStyle = FL[k][1]; g.lineWidth = 2;
      if (k < 2) for (let j = 0; j < (k ? 3 : 5); j++) {g.rotate(6.283 / (k ? 3 : 5)); g.beginPath(); g.ellipse(0, -10, k ? 9 : 6, 11, 0, 0, 7); g.fill();}
      else if (k === 2) {g.beginPath(); g.moveTo(0, 12); g.quadraticCurveTo(-22, -4, -14, -14); g.quadraticCurveTo(-4, -8, 0, -12); g.quadraticCurveTo(4, -8, 14, -14); g.quadraticCurveTo(22, -4, 0, 12); g.fill(); g.fillRect(-1, 10, 2, 9);}
      else {g.beginPath(); g.moveTo(0, 20); g.lineTo(0, -20); g.stroke(); for (let j = -14; j < 16; j += 7) for (const e of [-1, 1]) {g.beginPath(); g.ellipse(e * 7, j, 7, 2.6, e * -.6, 0, 7); g.fill();}}
      if (k < 2) {g.fillStyle = '#ffe39a'; g.beginPath(); g.arc(0, 0, 3.5, 0, 7); g.fill();} g.restore();};
    const draw = g => {HEAD(g, '#f0ece2', ['① 选一张纸', `② 贴压花（${stuck.length}/5）`, '③ 选挂绳', N.named ? '做好了' : '④ 写一句话'][st]);
      g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(226, 58, 120, 264); g.fillStyle = PAPER[pa][1]; g.fillRect(220, 52, 120, 264); g.fillStyle = '#8a7a6a'; g.beginPath(); g.arc(280, 66, 5, 0, 7); g.fill();
      if (st >= 2) {g.strokeStyle = CORD[cd][1]; g.lineWidth = 4; g.beginPath(); g.moveTo(280, 66); g.bezierCurveTo(250, 40, 320, 30, 300, 20); g.moveTo(280, 66); g.bezierCurveTo(310, 46, 360, 56, 372, 90); g.stroke(); g.fillStyle = CORD[cd][1]; g.fillRect(366, 88, 12, 26);}
      for (const q of stuck) leaf(g, q.k, q.x, q.y, q.r);
      if (st === 1) {g.globalAlpha = .55; leaf(g, fl, x, y, 0); g.globalAlpha = 1; g.strokeStyle = '#c8301a'; g.setLineDash([4, 4]); g.strokeRect(x - 22, y - 22, 44, 44); g.setLineDash([]); OPT(g, FL.map(v => v[0]), [fl], 20, 70, 170, FL.map(v => v[1]));}
      if (st === 0) OPT(g, PAPER.map(v => v[0]), [pa], 20, 70, 170, PAPER.map(v => v[1]));
      if (st === 2) OPT(g, CORD.map(v => v[0]), [cd], 20, 70, 170, CORD.map(v => v[1]));
      if (N.named) {g.fillStyle = '#3a2c22'; g.font = `700 17px ${FONT}`; [...N.named].forEach((ch, j) => g.fillText(ch, 310, 96 + j * 21)); g.font = `700 14px ${FONT}`; tx(g, '¥12 带走', 390, 290);}};
    const G = canvasGame('做一张书签', '🔖', 560, 340, draw, (c, down) => {if (!down) return; const n = NUM(c);
      if (st === 0) {if (n >= 0 && n < 4) pa = n; else if (c === 'Enter') st = 1;}
      else if (st === 1) {if (n >= 0 && n < 4) fl = n; else if (c === 'ArrowLeft') x = Math.max(242, x - 14); else if (c === 'ArrowRight') x = Math.min(318, x + 14); else if (c === 'ArrowUp') y = Math.max(94, y - 14); else if (c === 'ArrowDown') y = Math.min(290, y + 14);
        else if (c === 'Space') {stuck.push({k: fl, x, y, r: (stuck.length * 2.4) % 6.28}); y = 94 + (y - 94 + 56) % 196; if (stuck.length >= 5) st = 2;} else if (c === 'Enter' && stuck.length) st = 2;}
      else if (st === 2) {if (n >= 0 && n < 3) cd = n; else if (c === 'Enter') {st = 3; finish(G, N, '慢慢读', nm => ({n: `手作书签（${nm}）`, p: 12, kind: 'bag', id: 'pj_bm_' + Date.now(), d: `${PAPER[pa][0]} · ${CORD[cd][0]}绳`}), () => '书签夹进书里了');}}},
      () => st === 0 ? '<kbd>1</kbd>～<kbd>4</kbd> 选纸 · <kbd>回车</kbd> 下一步' : st === 1 ? '<kbd>1</kbd>～<kbd>4</kbd> 换花 · <kbd>↑↓←→</kbd> 挪 · <kbd>空格</kbd> 贴 · <kbd>回车</kbd> 贴好了' : st === 2 ? '<kbd>1</kbd>～<kbd>3</kbd> 选绳 · <kbd>回车</kbd> 写字' : N.named ? '<kbd>1</kbd> 买下 · <kbd>Esc</kbd> 不要了' : '写一句');}
  const RUN = {piano, pcbuild: pcBuild, bookmark, wear, bag: bagTry, glasses: eyes, beauty: perfume, jewel: ring, watch: watchTry, home: candle, drink: teaDIY, cake: cakeDeco, bake, latte, juice, gongfu, bowl, bouquet, journal, shoplist: shopList, bbq, hoop, tee: teePrint, blind: blindBox};
  return {serve(o, it) {try {if (it.m && it.m.t !== 'cup') serveFood(o, it); else serve(o, it);} catch (e) {console.error('茶饮点单', e); stop();}}, start(kind, o) {if (!RUN[kind]) return false; begin(); curO = o; try {RUN[kind](o);} catch (e) {console.error('动手互动', e); stop();} return true;}, stop, get active() {return !!cur;}};
}

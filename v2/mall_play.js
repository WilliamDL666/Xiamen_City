// 四座新商场（mall_core.js）店里的「动手」互动：每个业态一种，同业态共用玩法、内容按店变（生图建模 12-23，总策划）
//   服装：挑一件 → 小人走进试衣间 → 出来站镜子前，← → 转身前后看 → 买或放回
//   包和鞋：从架上拿 → 背上 / 穿上站镜子前，C 换颜色 → 买或放回
//   眼镜：视力表小测（按 E 开口方向）→ 测出度数 → 挑镜框戴上照镜子
//   美妆：前调、中调、后调各挑一样，倒进瓶子，自己起名
//   珠宝：戒指刻字；腕表珠宝这家是试戴近景（选表盘、表带、盘面颜色）
//   生活馆：自己倒一支蜡烛（选模具、香味、颜色，按住空格倒蜡到线）
//   茶饮：自己配一杯（茶底、小料、甜度、冰量），带盖吸管分层杯
// 镜头：ctx.cutscene 接管（人站住、键盘不走路）；3D 段放一个照着玩家外观捏的小人（avatar_parts.js 的 build），玩家本人这时候是藏着的
import {sharedUI} from './mall_act.js?v=1012';
import {makeAvatarParts, normLook} from './avatar_parts.js?v=1012';
import {goodsIcon} from './mall_menus.js?v=1012';

const FONT = '"Microsoft YaHei","PingFang SC","SimHei",sans-serif';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
let parts = null;

// 业态 → 动手互动在菜单里的那一行
export const PLAY_ENTRY = {
  wear: {n: '动手 · 进试衣间', sub: '挑一件，换上，镜子前转一圈', g: '👕', c: '#c97a4a'},
  bag: {n: '动手 · 拿下来试背', sub: '背上 / 穿上照镜子，可换颜色', g: '👜', c: '#a0622e'},
  glasses: {n: '动手 · 测视力配镜', sub: '视力表小测，测完挑镜框', g: '👓', c: '#3d6a8a'},
  beauty: {n: '动手 · 调一瓶香水', sub: '前调、中调、后调，自己起名', g: '🧪', c: '#c77a9a'},
  jewel: {n: '动手 · 戒指刻字', sub: '选金属，刻上一句话', g: '💍', c: '#b8923a'},
  watch: {n: '动手 · 试戴腕表', sub: '近看手腕，选表盘、表带', g: '⌚', c: '#2a3a4a'},
  home: {n: '动手 · 倒一支蜡烛', sub: '选模具、香味和颜色', g: '🕯', c: '#c9a06a'},
  drink: {n: '动手 · 自己配一杯', sub: '茶底、小料、甜度、冰量', g: '🧋', c: '#d58e43'},
};
export const playKind = o => o.name === '腕表珠宝' ? 'watch' : PLAY_ENTRY[o.cat] ? o.cat : null;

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
  function stop() {if (!cur) return; cur = null; keyFn = frameFn = null; if (pan) {pan.remove(); pan = null;} mirror(false); dropDoll(); if (ctx.cutscene === tick) ctx.cutscene = null;}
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
  // =============== 茶饮：自己配一杯 ===============
  function teaDIY(o) {const BASE = [['乌龙奶茶', '#c88a4a'], ['茉莉绿茶', '#d8d890'], ['葡萄果茶', '#a05bb7'], ['黑糖牛乳', '#8a5a3a']], TOP = ['波波', '芝士奶盖', '鲜果粒', '不加'], SUG = ['三分糖', '五分糖', '七分糖'], ICE = ['少冰', '正常冰', '去冰'];
    let st = 0, b = 0, tp = 0, su = 1, ic = 1, shake = 0;
    const draw = (g, t, dt) => {g.fillStyle = '#fbf3ea'; g.fillRect(0, 0, 560, 340); const cx = 400, top = 60, bot = 290, wT = 110, wB = 84, hgt = bot - top;
      const yAt = k => bot - k * hgt, wAt = y => wB + (wT - wB) * (bot - y) / hgt; const layer = (k0, k1, c) => {const y0 = yAt(k1), y1 = yAt(k0); g.fillStyle = c; g.beginPath(); g.moveTo(cx - wAt(y0) / 2 + 3, y0); g.lineTo(cx + wAt(y0) / 2 - 3, y0); g.lineTo(cx + wAt(y1) / 2 - 3, y1); g.lineTo(cx - wAt(y1) / 2 + 3, y1); g.fill();};
      const jig = shake > 0 ? Math.sin(t * 50) * 4 : 0; if (shake > 0) shake -= dt; g.save(); g.translate(jig, 0);
      if (st >= 1) layer(0, .82, BASE[b][1]); if (st >= 2 && tp === 0) for (let i = 0; i < 14; i++) {g.fillStyle = '#3a1a10'; g.beginPath(); g.arc(cx - 34 + (i % 7) * 11, bot - 10 - Math.floor(i / 7) * 10, 5, 0, 7); g.fill();}
      if (st >= 2 && tp === 1) layer(.82, .95, '#fff6dc'); if (st >= 2 && tp === 2) for (let i = 0; i < 8; i++) {g.fillStyle = ['#e94b3c', '#f2b134', '#7cc242'][i % 3]; g.fillRect(cx - 36 + (i % 4) * 20, bot - 70 - Math.floor(i / 4) * 60, 12, 12);}
      if (st >= 4 && ic < 2) for (let i = 0; i < (ic ? 6 : 3); i++) {g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(cx - 30 + (i % 3) * 22, top + 40 + Math.floor(i / 3) * 24, 16, 16);}
      g.strokeStyle = 'rgba(180,190,200,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - wT / 2, top); g.lineTo(cx - wB / 2, bot); g.lineTo(cx + wB / 2, bot); g.lineTo(cx + wT / 2, top); g.stroke();
      if (st >= 5) {g.fillStyle = '#f4f2ec'; g.fillRect(cx - wT / 2 - 6, top - 12, wT + 12, 14); g.strokeStyle = '#c23728'; g.lineWidth = 7; g.beginPath(); g.moveTo(cx + 10, top - 10); g.lineTo(cx + 26, top - 70); g.stroke();} g.restore();
      g.fillStyle = '#1d1d1f'; g.font = `800 18px ${FONT}`; g.fillText(['① 选茶底', '② 加小料', '③ 甜度', '④ 冰量', '⑤ 按 空格 摇一摇', '做好了'][st], 20, 36); g.font = `700 15px ${FONT}`;
      const opts = [BASE.map(x => x[0]), TOP, SUG, ICE][st] || []; opts.forEach((n, i) => {g.fillStyle = '#fff'; g.fillRect(20, 60 + i * 42, 220, 34); g.fillStyle = '#1d1d1f'; g.fillText(`${i + 1}  ${n}`, 32, 83 + i * 42);});
      if (st >= 4) {g.fillText(`${BASE[b][0]} · ${TOP[tp]}`, 20, 80); g.fillText(`${SUG[su]} · ${ICE[ic]}`, 20, 106);}};
    const name = () => `自配${BASE[b][0]}${tp < 3 ? '加' + TOP[tp] : ''}`;
    canvasGame('自己配一杯', '🧋', 560, 340, draw, (c, down) => {if (!down) return; const n = /^Digit(\d)$/.exec(c), i = n ? +n[1] - 1 : -1;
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
  // ---------- 入口 ----------
  const RUN = {wear, bag: bagTry, glasses: eyes, beauty: perfume, jewel: ring, watch: watchTry, home: candle, drink: teaDIY};
  return {serve(o, it) {try {serve(o, it);} catch (e) {console.error('茶饮点单', e); stop();}}, start(kind, o) {if (!RUN[kind]) return false; begin(); curO = o; try {RUN[kind](o);} catch (e) {console.error('动手互动', e); stop();} return true;}, stop, get active() {return !!cur;}};
}

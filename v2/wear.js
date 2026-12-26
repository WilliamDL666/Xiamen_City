// ---------- 换装（玩法设计 2026-12-04；总策划转用户：「换装那个不用做，帝景苑有衣帽间，然后到时候在那里修改就行」）----------
// 只在帝景苑 2F 衣帽间换（penthouse_up.js 的衣柜「dress」和穿衣镜「mirror」两处按 F 都调 ctx.wear.dress()），全部免费，不做衣铺、理发店、衣柜 App。
// 外观存档 xm.look（looks.js 的 look 对象：hairStyle/hairColor、top/topColor、bottom/bottomColor、shoe/shoeColor、hat/hatColor、glasses、bag/bagColor），
// 用 toy.js 的 TOY.setLook 套到玩家出现的小人身上：上下车的小人（garage.js 听 'wear' 事件）、电动车骑手、摩托骑手。（拍照模式里没有玩家小人，所以不用套）
// 衣帽间：镜头转到穿衣镜前正面看自己（摆一个和你一样的小人，镜头站在对面），屏幕左边一列分类，点一下当场换上；「运动服」「泳衣」成套也在里面。界面先用简单样式，UI设计 以后精修。
// 对外：ctx.wear = {look(), set(patch), reset(), dress()}；变了发 ctx.emit('wear', look)。
import {makeToy} from './toy.js?v=1012';
import {OUTFIT, HAIR_COLORS, PLAYER_DEFAULT, SETS} from './looks.js?v=1012';

export function makeWear(ctx) {
  const {THREE, scene} = ctx, TOY = makeToy(THREE), PI = Math.PI;
  const LS = 'xm.look';
  let LOOK = (() => {try {return Object.assign({}, PLAYER_DEFAULT, JSON.parse(localStorage.getItem(LS)) || {});} catch (e) {return Object.assign({}, PLAYER_DEFAULT);}})();
  const save = () => {try {localStorage.setItem(LS, JSON.stringify(LOOK));} catch (e) {}};
  const emit = (e, v) => {try {ctx.emit && ctx.emit(e, v);} catch (err) {}};

  // ---- 套到骑手身上（电动车、摩托）：坐姿 + 头盔，手伸向车把 ----
  function dressRider(r) {if (!r) return; TOY.setLook(r, Object.assign({}, LOOK, {sit: true, hat: null, helmet: '#f5c518'}));
    const A = r.userData.arms; if (r.userData.pose) r.userData.pose('bike'); else if (A) {for (const a of A) {a.rotation.x = -1.15; a.rotation.z = 0;} A[0].position.x = -.25; A[1].position.x = .25;}
    r.traverse(o => {if (o.isMesh) o.castShadow = true;});}
  function applyAll() {
    const D = ctx.drive; if (!D) return;
    if (D.bike) for (const c of D.bike.children) if (c.userData && c.userData.arms && c.userData.legs) dressRider(c);
    if (D.car) D.car.traverse(o => {if (o !== D.car && o.userData && o.userData.arms && o.userData.legs && o.userData._wearRider !== false) {o.userData._wearRider = true; dressRider(o);}});
  }
  function set(patch) {LOOK = Object.assign({}, LOOK, patch); save(); applyAll(); emit('wear', LOOK);}
  const reset = () => set(Object.assign({}, PLAYER_DEFAULT));
  setTimeout(() => {applyAll(); emit('wear', LOOK);}, 2500);   // 开局：车库、电动车都加载好了再套一次
  if (ctx.on) ctx.on('vehicle', applyAll);

  // =================== 帝景苑 2F 衣帽间 ===================
  // 穿衣镜在衣帽间西墙（局部 x -12.38，z -11.5，镜面朝 +x）。小人站在镜子前 0.9 米、背对镜子；镜头在对面 2.4 米、往 -z 偏 1.5 米（避开软凳），让小人落在画面右边、左边留给换装面板
  const panel = document.createElement('div'); panel.className = 'panel'; panel.id = 'xwear';
  panel.style.cssText = 'position:fixed;left:16px;top:16px;bottom:16px;width:min(360px,46vw);z-index:40;display:none;flex-direction:column;border-radius:18px;background:rgba(255,250,240,.96);font:14px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 10px 30px rgba(0,0,0,.25);overflow:hidden';
  document.body.appendChild(panel);
  const st = document.createElement('style'); st.textContent = `#xwear .tabs{display:flex;flex-wrap:wrap;gap:6px;padding:12px 12px 8px;border-bottom:1px solid #eadfcc}
#xwear .tabs button{border:0;border-radius:12px;padding:6px 11px;background:#f1e6d2;color:#6a4a2a;font:inherit;cursor:pointer}#xwear .tabs button.on{background:#e8612d;color:#fff}
#xwear .list{flex:1;overflow:auto;padding:10px 12px}#xwear .it{display:flex;align-items:center;gap:8px;padding:8px 10px;margin-bottom:6px;border-radius:12px;background:#fff;border:2px solid transparent;cursor:pointer}
#xwear .it.on{border-color:#e8612d}#xwear .it b{flex:1;font-weight:600}#xwear .dots{display:flex;gap:6px;flex-wrap:wrap}#xwear .dot{width:22px;height:22px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #c9b9a0;cursor:pointer}
#xwear .dot.on{box-shadow:0 0 0 3px #e8612d}#xwear .ft{display:flex;gap:8px;padding:10px 12px;border-top:1px solid #eadfcc}#xwear .ft button{flex:1;border:0;border-radius:12px;padding:10px;font:inherit;font-weight:700;cursor:pointer}
body.xwear #toast{display:none!important}#xwear .ft .ok{background:#e8612d;color:#fff}#xwear .ft .rs{background:#f1e6d2;color:#6a4a2a}#xwear h3{margin:12px 14px 0;font-size:17px}`;
  document.head.appendChild(st);
  const CATS = [['hairStyle', '发型'], ['hairColor', '发色'], ['top', '上衣'], ['bottom', '下装'], ['shoe', '鞋'], ['hat', '帽子'], ['glasses', '眼镜'], ['bag', '包'], ['sets', '成套']];
  const colorKey = {top: 'topColor', bottom: 'bottomColor', shoe: 'shoeColor', hat: 'hatColor', bag: 'bagColor'};
  let cat = 'top', dressing = null;
  function draw() {
    const items = cat === 'hairColor' ? Object.entries(HAIR_COLORS).map(([k, o]) => ({k, n: o.n, sw: o.c, on: LOOK.hairColor === o.c}))
      : cat === 'sets' ? Object.entries(SETS).map(([k, o]) => ({k, n: o.n})).concat([{k: '_default', n: '开局那一身（橙色 T 恤）'}])
      : Object.entries(OUTFIT[cat] || {}).map(([k, o]) => ({k, n: o.n, colors: o.colors, on: (LOOK[cat] || 'none') === k}));
    const ck = colorKey[cat];
    panel.innerHTML = `<h3>👗 帝景苑衣帽间 · 随便换</h3><div class="tabs">${CATS.map(([k, n]) => `<button data-wcat="${k}" class="${k === cat ? 'on' : ''}">${n}</button>`).join('')}</div>
<div class="list">${items.map(o => `<div class="it ${o.on ? 'on' : ''}" data-wit="${o.k}">${o.sw ? `<span class="dot" style="background:${o.sw}"></span>` : ''}<b>${o.n}</b>${o.on && o.colors && ck ? `<span class="dots">${o.colors.map(c => `<span class="dot ${LOOK[ck] === c ? 'on' : ''}" data-wcol="${c}" style="background:${c}"></span>`).join('')}</span>` : ''}</div>`).join('')}</div>
<div class="ft"><button class="rs" data-wdo="reset">换回开局那身</button><button class="ok" data-wdo="done">穿好了（Esc）</button></div>`;
  }
  panel.addEventListener('click', e => {
    const t = e.target.closest('[data-wcat],[data-wit],[data-wcol],[data-wdo]'); if (!t) return; e.stopPropagation();
    if (t.dataset.wcat) {cat = t.dataset.wcat; draw(); return;}
    if (t.dataset.wdo === 'reset') {reset(); refresh(); return;}
    if (t.dataset.wdo === 'done') {close(); return;}
    if (t.dataset.wcol) {set({[colorKey[cat]]: t.dataset.wcol}); refresh(); return;}
    const k = t.dataset.wit;
    if (cat === 'hairColor') set({hairColor: HAIR_COLORS[k].c});
    else if (cat === 'sets') set(k === '_default' ? Object.assign({}, PLAYER_DEFAULT) : Object.assign({}, SETS[k].look));
    else {const o = OUTFIT[cat][k], ck = colorKey[cat], p = {[cat]: k === 'none' ? null : k};
      if (ck && o && o.colors && !o.colors.includes(LOOK[ck])) p[ck] = o.colors[0];   // 换了款式、原来的颜色这款没有：用这款的第一个颜色
      set(p);}
    refresh();
  });
  function refresh() {draw(); if (dressing) {TOY.setLook(dressing.av, LOOK); dressing.av.traverse(o => {if (o.isMesh) o.castShadow = true;});}}
  function dress() {
    if (ctx.openCharCreate) {ctx.openCharCreate(); return;}   // 单机一期：衣帽间改成打开捏脸换装界面（charcreate.js）；下面的老面板留着备用
    if (dressing) return;
    const PH = ctx.penthouse, P = ctx.__P; if (!PH || !PH.L2W || !P) {ctx.toast && ctx.toast('衣帽间', '要在帝景苑二楼的衣帽间换'); return;}
    const U = (PH.UP && PH.UP.U) || 0, fy = PH.Yf + U;
    const w = (x, z) => {const r = PH.L2W(x, z); return Array.isArray(r) ? r : [r.x, r.z];};
    const [ax, az] = w(-11.45, -11.5), [cx, cz] = w(-9.05, -13.0), [fx, fz] = w(-10.45, -11.5);   // 小人、镜头、小人面朝的方向点
    const av = TOY.chibi(LOOK); av.position.set(ax, fy, az); av.rotation.y = Math.atan2(fx - ax, fz - az); av.traverse(o => {if (o.isMesh) o.castShadow = true;}); scene.add(av);
    const eye = 1.3, yaw = Math.atan2(ax - cx, az - cz), dist = Math.hypot(ax - cx, az - cz), pitch = Math.atan2(.6 - eye, dist);   // 镜头抬高一点往下看：从头到鞋都在画面里，软凳在镜头下方
    const hold = Pp => {Pp.x = cx; Pp.z = cz; Pp.y = fy + eye - 1.62; Pp.yaw = yaw; Pp.pitch = pitch;};
    const back = {x: P.x, z: P.z, y: P.y, yaw: P.yaw};
    (ctx.onWalk = ctx.onWalk || []).push(hold);
    const key = e => {if (e.code === 'Escape') {e.stopImmediatePropagation(); e.preventDefault(); close();} else if (e.code === 'KeyF') {e.stopImmediatePropagation(); e.preventDefault();}};   // 换装时 F 不触发帝景苑别的互动
    addEventListener('keydown', key, true);
    dressing = {av, hold, key, back};
    if (ctx.panelMode) ctx.panelMode('wear', true); if (window.xmUI && xmUI.hold) xmUI.hold('wear'); document.body.classList.add('xwear');   // 换装时连楼层横幅（#toast）也藏
    if (document.pointerLockElement) document.exitPointerLock();
    panel.style.display = 'flex'; draw();
  }
  function close() {if (!dressing) return; const d = dressing; dressing = null;
    ctx.onWalk = (ctx.onWalk || []).filter(f => f !== d.hold); removeEventListener('keydown', d.key, true); scene.remove(d.av);
    const P = ctx.__P; if (P) {P.x = d.back.x; P.z = d.back.z; P.y = d.back.y; P.yaw = d.back.yaw; P.pitch = 0;}
    panel.style.display = 'none'; document.body.classList.remove('xwear'); if (ctx.panelMode) ctx.panelMode('wear', false); if (window.xmUI && xmUI.release) xmUI.release('wear');
    ctx.toast && ctx.toast('换好了', '出门骑车、上下车都是这一身');}
  return ctx.wear = {look: () => Object.assign({}, LOOK), set, reset, dress, close, applyAll};
}

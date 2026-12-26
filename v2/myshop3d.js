// ---------- 「我的店」在 3D 里的变化（玩法设计 2026-12-06，总策划派）----------
// 盘下的店（life.js 的 biz：milktea 鹭岛茶语、noodle 月华沙茶面、bbq 阿海烧烤）门口：
//   · 招牌：原招牌前面挂一块新招牌「（店主名）的奶茶店」（游戏里还没有玩家名字设置，先用「小鹭」，ctx.myShop3d.setOwner(名字) 能改）；
//   · 装修档次：1 档门边加灯箱（发光边框），2 档门口两盆绿植，3 档外摆两张小桌四张凳，4 档门头一串灯泡 + 再加两张桌；
//   · 雇了几个员工，店里就站几个穿围裙的店员小人；
//   · 营业时间门口排队的客人：人数按今天的营业额（每 ¥350 一个，最多 6 个；奶茶店用店里原有的排队点，别的店沿门口往外排）。
// 店的位置：奶茶店、沙茶面店读 ctx.workShops.milktea / yuehua 的 door（yaw 是朝店里看的方向）；烧烤店读打工员工位（ctx.work.jobs() 的 stall）。
// 不改原来的店铺文件，全部是另加的小物件；每 2 秒按 ctx.life.biz() 刷新一次，离得远（400 米外）不画。
import {makeToy} from './toy.js?v=1012';

export function makeMyShop3D(ctx) {
  const {THREE, scene} = ctx, PI = Math.PI, TOY = makeToy(THREE);
  const clock = () => ctx.game && ctx.game.clock ? ctx.game.clock() : 0, mday = () => ((clock() % 1440) + 1440) % 1440;
  let OWNER = (() => {try {return localStorage.getItem('xm.shopOwner') || '小鹭';} catch (e) {return '小鹭';}})();
  const KIND = {milktea: '奶茶店', noodle: '沙茶面店', bbq: '烤串店'};
  const COL = {milktea: ['#f08a4b', '#fff3e0'], noodle: ['#c62f26', '#fff6e8'], bbq: ['#b8231c', '#ffe9a8']};
  const HOURS = {milktea: [600, 1320], noodle: [420, 1290], bbq: [1020, 1350]};
  const MC = {}; const M = (c, o = {}) => MC[c + JSON.stringify(o)] || (MC[c + JSON.stringify(o)] = (() => {const m = new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .7}, o)); m.userData.toy = true; return m;})());
  const box = (g, w, h, d, x, y, z, c, o) => {const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c, o)); m.position.set(x, y + h / 2, z); m.castShadow = true; g.add(m); return m;};
  const cyl = (g, r0, r1, h, x, y, z, c, o) => {const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 14), M(c, o)); m.position.set(x, y + h / 2, z); m.castShadow = true; g.add(m); return m;};
  const ball = (g, r, x, y, z, c, o) => {const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), M(c, o)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;};

  // ---- 每家店的位置：门口点 p、朝外方向 out（单位向量）、横向 side、招牌高度 / 宽度、店员站位、排队点 ----
  // 原来的门头招牌：店铺组里门口 4 米内、离地 2～4 米、高 0.5～1.2 米的画布招牌里最宽的那块；新招牌原样大小盖在它前面
  const SIGN = {};
  function findSign(group, door, R = 4, minW = 0) {if (!group) return null; const k = group.uuid + ':' + door.x.toFixed(0); if (SIGN[k] !== undefined) return SIGN[k];
    let best = null; const b = new THREE.Box3(), c = new THREE.Vector3(), z = new THREE.Vector3();
    group.traverse(o => {if (!o.isMesh || !o.material || !o.material.map || !o.material.map.isCanvasTexture) return; b.setFromObject(o); b.getCenter(c); b.getSize(z);
      if (o.parent && /^myshop_/.test(o.parent.name)) return;
      const w = Math.hypot(z.x, z.z), h = z.y; if (Math.hypot(c.x - door.x, c.z - door.z) > R || w < minW || c.y - door.y < 2 || c.y - door.y > 4 || h < .5 || h > 1.2) return;
      if (!best || w > best.w) best = {x: c.x, y: c.y, z: c.z, w, h};});
    return SIGN[k] = best;}
  function spotOf(id) {
    const WS = ctx.workShops || {};
    const mk = (door, signY, signW, staff, queue, sign) => {const fx = Math.sin(door.yaw), fz = Math.cos(door.yaw), out = [-fx, -fz], side = [fz, -fx]; return {p: door, out, side, signY, signW, staff, queue, sign};};
    if (id === 'milktea' && WS.milktea && WS.milktea.door) {const S = WS.milktea, st = S.stations && S.stations.milktea;
      return mk(S.door, 2.55, 2.6, st ? [st] : [], S.queue || [], findSign(S.group, S.door));}
    if (id === 'noodle' && WS.yuehua && WS.yuehua.door) {const S = WS.yuehua, st = S.stations || {};
      return mk(S.door, 2.75, 3.0, [st.cook, st.waiter, S.cashier].filter(Boolean), [], findSign(S.group, S.door));}
    if (id === 'bbq') {const j = ctx.work && ctx.work.jobs && ctx.work.jobs().find(q => q.id === 'stall'); const sp = (ctx.spots || []).find(s => s.name === '阿海烧烤 · 夜市烤串'); if (!j || !sp) return null;
      // 落脚点朝向是朝店里（实测门头招牌法线和它相反）：门口 = 员工位往街上 1.2 米；店员面朝街
      const x = j.at.x - Math.sin(sp.yaw) * 1.2, z = j.at.z - Math.cos(sp.yaw) * 1.2, door = {x, z, y: ctx.ground(x, z), yaw: sp.yaw};
      return mk(door, 3.15, 6.2, [{x: j.at.x, z: j.at.z, y: door.y, yaw: sp.yaw + PI}], [], findSign(scene, door, 6, 4));}
    return null;
  }

  // ---- 招牌（画布）----
  function signTex(id) {const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const q = cv.getContext('2d'), [bg, fg] = COL[id];
    q.fillStyle = bg; q.fillRect(0, 0, 1024, 256); q.strokeStyle = fg; q.lineWidth = 10; q.strokeRect(14, 14, 996, 228);
    // 店名：「我的店」App 里改的；没改过就是「店主名的××店」
    const t = (NAME[id] || `${OWNER}的${KIND[id]}`); let fs = 130; q.font = `900 ${fs}px "Microsoft YaHei",sans-serif`; while (q.measureText(t).width > 900 && fs > 60) {fs -= 6; q.font = `900 ${fs}px "Microsoft YaHei",sans-serif`;}
    q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(t, 512, 120); q.font = '600 34px "Microsoft YaHei",sans-serif'; q.fillText('新店主 · 照常营业', 512, 214);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; return tx;}

  // ---- 搭一家店的装饰（按档次、员工、排队人数重搭）----
  const G = {}, KEY = {}, NAME = {};
  const LOOKS = [{shirt: '#e85d4a', pants: '#2a2f3a', hair: '#1d1a18'}, {shirt: '#4a8fd8', pants: '#3a3f47', hair: '#4a3428'}, {shirt: '#f2c14e', pants: '#2b3a55', hair: '#1d1a18'}, {shirt: '#7cc47f', pants: '#5a4a3a', hair: '#2a201b'}, {shirt: '#ffffff', pants: '#2b2d31', hair: '#a19e97'}, {shirt: '#c08bd8', pants: '#3a4a6a', hair: '#1d1a18'}];
  function build(id, st) {
    const sp = spotOf(id); if (!sp) return;
    const g = new THREE.Group(); g.name = 'myshop_' + id;
    const {p, out, side} = sp, at = (o, s, y = 0) => [p.x + out[0] * o + side[0] * s, p.y + y, p.z + out[1] * o + side[1] * s], yawOut = Math.atan2(out[0], out[1]);
    // 招牌：门口往外 0.25 米，盖在原招牌前
    {const m = new THREE.MeshStandardMaterial({map: signTex(id), emissive: '#ffffff', emissiveMap: null, emissiveIntensity: 0, roughness: .5}); m.userData.noToy = true;
      if (st.level >= 1) {m.emissiveMap = m.map; m.emissiveIntensity = .55;}   // 1 档起招牌是灯箱（夜里发光）
      const S0 = sp.sign; if (S0) {sp.signW = S0.w; sp.signY = S0.y - p.y; sp.sOff = (S0.x - p.x) * side[0] + (S0.z - p.z) * side[1]; sp.oOff = (S0.x - p.x) * out[0] + (S0.z - p.z) * out[1];}   // 原招牌的位置和宽度
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(sp.signW, S0 ? S0.h : sp.signW / 4), m);
      if (S0) sg.position.set(S0.x + out[0] * .2, S0.y, S0.z + out[1] * .2); else {const [x, y, z] = at(.25, 0, sp.signY); sg.position.set(x, y, z);}
      sg.rotation.y = yawOut; g.add(sg);
      if (st.level >= 1) {const fr = M('#fff6d0', {emissive: '#ffe08a', emissiveIntensity: .9}); for (const [w, h, dx, dy] of [[sp.signW + .16, .08, 0, sp.signW / 8 + .04], [sp.signW + .16, .08, 0, -sp.signW / 8 - .04], [.08, sp.signW / 4 + .16, sp.signW / 2 + .04, 0], [.08, sp.signW / 4 + .16, -sp.signW / 2 - .04, 0]]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .06), fr); const [bx, by, bz] = at((sp.oOff || 0) + .22, dx + (sp.sOff || 0), sp.signY + dy); b.position.set(bx, by, bz); b.rotation.y = yawOut; g.add(b);}}}
    // 2 档：门口两盆绿植
    if (st.level >= 2) for (const s of [-1, 1]) {const [x, , z] = at(.6, s * (sp.signW / 2 + .3)); cyl(g, .26, .2, .45, x, p.y, z, '#b5653a'); ball(g, .4, x, p.y + .85, z, '#3f8a4a'); ball(g, .22, x + .15, p.y + 1.15, z, '#4fa05a');}
    // 3 档：外摆两张小桌四张凳；4 档再加两张、门头一串灯泡
    const pil = id === 'milktea' ? pillar(sp) : null;   // 奶茶店在骑楼下：外摆只留一套，贴着骑楼柱子放在柱子那一排，不挡人行道（总策划 12-06）
    if (st.level >= 3 && pil) {const d = pil.s > 0 ? -1 : 1, [x, , z] = at(pil.o, pil.s + d * .95);
      cyl(g, .38, .38, .05, x, p.y + .7, z, '#f4efe6'); cyl(g, .05, .05, .7, x, p.y, z, '#5a5f64');
      for (const [o2, s2, c] of [[pil.o + .6, pil.s + d * .95, '#2f6fb8'], [pil.o, pil.s + d * 1.65, '#d63b2f']]) {const [sx, , sz] = at(o2, s2); cyl(g, .17, .17, .42, sx, p.y, sz, c);}}
    else if (st.level >= 3) {const n = st.level >= 4 ? 4 : 2; for (let i = 0; i < n; i++) {const s = (i % 2 ? 1 : -1) * 1.4, o = 2.2 + Math.floor(i / 2) * 1.8, [x, , z] = at(o, s);
      cyl(g, .38, .38, .05, x, p.y + .7, z, '#f4efe6'); cyl(g, .05, .05, .7, x, p.y, z, '#5a5f64');
      for (const k of [-1, 1]) {const [sx, , sz] = at(o, s + k * .65); cyl(g, .17, .17, .42, sx, p.y, sz, k > 0 ? '#2f6fb8' : '#d63b2f');}}}
    if (st.level >= 4) {const lit = new THREE.MeshBasicMaterial({color: '#ffd98a'}); lit.userData.noToy = true; for (let i = 0; i <= 10; i++) {const s = -sp.signW / 2 - .3 + (sp.signW + .6) * i / 10 + (sp.sOff || 0), sag = Math.sin(i / 10 * PI) * .25, [x, y, z] = at((sp.oOff || 0) + .4, s, sp.signY + sp.signW / 8 + .35 - sag);
      const b = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), lit); b.position.set(x, y, z); g.add(b);}}
    // 店员：雇了几个站几个（员工位旁边错开 0.7 米，穿店里颜色的围裙）
    for (let i = 0; i < st.staff.length; i++) {const has = sp.staff[i], base = has || sp.staff[0] || p, off = has ? 0 : (i - sp.staff.length + 1) * .7;   // 员工位不够就在第一个员工位旁边一个挨一个站
      const av = TOY.chibi({shirt: COL[id][0], pants: '#2a2f3a', hair: ['#1d1a18', '#4a3428', '#2a201b'][i % 3]}); av.traverse(o => {if (o.isMesh) o.castShadow = true;});
      av.userData.shopStaff = true; av.visible = !(id === 'milktea' && ctx.work && ctx.work.cur && ctx.work.cur() === 'milktea');
      av.position.set(base.x + side[0] * off, base.y != null ? base.y : p.y, base.z + side[1] * off); av.rotation.y = yawOut; g.add(av);}
    // 排队的客人（营业时间）
    for (let i = 0; i < st.queue; i++) {const Q = sp.queue[i], [x, y, z] = Q ? [Q.x, Q.y != null ? Q.y : p.y, Q.z] : at(1 + i * .85, st.level >= 3 ? -2.6 : .2);
      const av = TOY.chibi(LOOKS[i % LOOKS.length]); av.traverse(o => {if (o.isMesh) o.castShadow = true;}); av.position.set(x, y, z); av.rotation.y = yawOut + PI; g.add(av);}
    g.userData.noFarCull = false; scene.add(g); G[id] = g;
  }
  // 骑楼柱子：门口往外 1～5 米、左右 4 米内按挡人规则扫一遍，离门最近的那根柱子的中心（门口坐标系里的 o 往外、s 横向）
  function pillar(sp) {const {p, out, side} = sp; let best = null;
    for (let o = 1; o <= 5; o += .25) for (let s = -4; s <= 4; s += .25) {const x = p.x + out[0] * o + side[0] * s, z = p.z + out[1] * o + side[1] * s;
      if (ctx.blocked && ctx.blocked(x, z, p.y + .05)) {const d = Math.hypot(o, s); if (!best || d < best.d) best = {o, s, d};}}
    if (!best) return null; let so = 0, ss = 0, n = 0;
    for (let o = best.o - .8; o <= best.o + .8; o += .2) for (let s = best.s - .8; s <= best.s + .8; s += .2) {const x = p.x + out[0] * o + side[0] * s, z = p.z + out[1] * o + side[1] * s; if (ctx.blocked(x, z, p.y + .05)) {so += o; ss += s; n++;}}
    return n ? {o: so / n, s: ss / n} : best;}
  function clear(id) {const g = G[id]; if (!g) return; scene.remove(g); g.traverse(o => {if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map && o.material.map.isCanvasTexture) o.material.map.dispose();}); G[id] = null;}

  // ---- 每 2 秒对一次状态 ----
  function want(id) {const L = ctx.life, b = L && L.biz ? L.biz(id) : null; if (!b || !b.owned) return null;
    const m = mday(), [a, z] = HOURS[id], open = m >= a && m < z, rev = (b.today && (b.today.rev || b.today.income)) || 0;
    NAME[id] = b.name || null;
    return {name: b.name || '', level: b.level || 0, staff: b.staff || [], queue: open ? Math.max(1, Math.min(6, Math.round(rev / 350))) : 0};}
  let t = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    // 固定柜台镜头前的装饰店员让开；逐帧跟随真实上班状态，结束／提前退出后立即恢复，不等两秒重建。
    const milk = G.milktea, working = ctx.work && ctx.work.cur && ctx.work.cur() === 'milktea';
    if (milk) for (const av of milk.children) if (av.userData.shopStaff) av.visible = !working;
    t -= dt || 0; if (t > 0) return; t = 2; const P = ctx.__P;
    for (const id of ['milktea', 'noodle', 'bbq']) {const st = want(id), k = st ? JSON.stringify(st) + OWNER : '';
      if (k !== KEY[id]) {KEY[id] = k; clear(id); if (st) build(id, st);}
      if (G[id] && P) {const sp = G[id].children[0]; if (sp) G[id].visible = Math.hypot(sp.position.x - P.x, sp.position.z - P.z) < 400;}}});
  function setOwner(n) {n = String(n || '').trim().slice(0, 6); if (!n) return false; OWNER = n; try {localStorage.setItem('xm.shopOwner', n);} catch (e) {} return true;}
  return ctx.myShop3d = {setOwner, owner: () => OWNER, spotOf};
}

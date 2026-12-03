// ---------- 打工 · B 模式（在场景里玩）：服务员（玩法设计 2026-12-03，《总策划-打工玩法设计》三点五节）----------
// 月华沙茶面服务员：在店门口的堂食区真的走来走去（现有走路操作），按 F 做每件事：
//   客人到门口（头顶「领座」）→ 走过去按 F 领到空桌 → 坐下以后冒「点单」→ 到桌边按 F 记单 → 后厨做 8~12 秒，出菜窗口（员工位）冒出一碗
//   → 到出菜窗口按 F 取菜（一次最多端 2 碗，记着是哪桌的）→ 送到对的桌按 F 上菜（送错了客人皱眉）→ 吃 15~20 秒 → 冒「买单」→ 按 F 收钱收桌。
// 每桌有耐心条（等领座、等点单、等上菜、等买单时往下掉），掉光了客人生气走掉。考验先做哪件事。
// 一班 180 秒；结算：每桌 ¥4（随等级涨）+ 小费（耐心剩得越多越多）+ 底薪，交给 jobs.js 的 clockOut。
// 位置：地编搭好月华沙茶面以后照店里的桌子、出菜窗口对；现在是中山路那栋骑楼门口的占位堂食区（桌椅只在上班时摆出来）。
import {makeToy} from './toy.js?v=590';

export async function makeJobsB(ctx) {
  for (let n = 0; n < 120 && !(ctx.work && ctx.work.B); n++) await new Promise(r => setTimeout(r, 500));
  const W = ctx.work; if (!W || !W.B) return null;
  const {THREE, scene} = ctx, PI = Math.PI, TOY = makeToy(THREE);
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const SHIRTS = ['#e0463c', '#3f7faf', '#f2c14e', '#5fbf7f', '#c86fb0', '#ef8c3a', '#6b6bd6'];
  const mat = c => {const m = new THREE.MeshStandardMaterial({color: c, roughness: .7}); m.userData.toy = true; return m;};
  const woodM = mat('#8a5a34'), topM = mat('#f2ead8'), stoolM = mat('#c23b2c');
  // 气泡：一张小画布当精灵，画图标 + 耐心条
  function bubble() {const [cv, q] = ctx.cv(192, 112), tex = ctx.ctex(cv, false), m = new THREE.SpriteMaterial({map: tex, transparent: true, depthTest: false}); m.userData.toy = true; const s = new THREE.Sprite(m); s.scale.set(1.1, .64, 1); s.renderOrder = 5;
    s.userData.draw = (txt, k, col) => {q.clearRect(0, 0, 192, 112); if (!txt) {tex.needsUpdate = true; s.visible = false; return;} s.visible = true; q.fillStyle = 'rgba(255,253,245,.95)'; q.beginPath(); q.roundRect ? q.roundRect(6, 6, 180, 74, 18) : q.rect(6, 6, 180, 74); q.fill(); q.beginPath(); q.moveTo(86, 80); q.lineTo(106, 80); q.lineTo(96, 96); q.fill();
      q.fillStyle = col || '#3a2a20'; q.font = 'bold 30px "Microsoft YaHei",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, 96, 34);
      if (k != null) {q.fillStyle = '#e6ddd0'; q.fillRect(24, 56, 144, 10); q.fillStyle = k > .5 ? '#5fbf7f' : k > .25 ? '#f2c14e' : '#e0463c'; q.fillRect(24, 56, 144 * Math.max(0, k), 10);} tex.needsUpdate = true;};
    return s;}

  // =================== 服务员 ===================
  W.B.waiter = (j, lv, done) => {
    const st = W.jobs().find(o => o.id === 'waiter').at, s0 = (W.state().pos && W.state().pos.waiter) || j.st0, yaw = s0.yaw || 0;
    const fx = Math.sin(yaw), fz = Math.cos(yaw), sx = Math.cos(yaw), sz = -Math.sin(yaw);
    const L = (f, s) => [s0.x + fx * f + sx * s, s0.z + fz * f + sz * s], Y = (x, z) => ctx.ground(x, z);
    const SHIFT = 180, N = Math.min(6, 4 + Math.floor((lv - 1) / 2));   // 开 4 张桌，Lv3、Lv5 各多开一张
    const root = new THREE.Group(); root.name = 'job_waiter'; scene.add(root);
    // 地编 12-03 搭好了镇邦路 78 号的月华沙茶面（ctx.workShops.yuehua）：用店里真的桌凳、出菜口、进门点；没有才用占位堂食区
    const SH = ctx.workShops && ctx.workShops.yuehua;
    let door, pass, passY, tables;
    if (SH && SH.tables && SH.tables.length) {
      door = [SH.door.x, SH.door.z]; pass = [SH.pass.x, SH.pass.z]; passY = SH.pass.y;
      tables = SH.tables.slice().sort((a, b) => Math.hypot(a.x - pass[0], a.z - pass[1]) - Math.hypot(b.x - pass[0], b.z - pass[1])).slice(0, N).map((tb, i) => {
        const y = SH.y || Y(tb.x, tb.z), bub = bubble(); bub.position.set(tb.x, y + 2.1, tb.z); root.add(bub); bub.userData.draw('');
        return {i, x: tb.x, z: tb.z, y, top: tb.y, seats: tb.seats.map(s => [s.x, s.y, s.z, s.yaw]), bub, st: 'free', pat: 1, grp: null, t: 0, no: tb.id};});
    } else {
      const TP = [[4, -3], [4, 2.5], [7.5, -3], [7.5, 2.5], [11, -3], [11, 2.5]].slice(0, N);
      door = L(13, -6.5); pass = [s0.x, s0.z]; passY = Y(pass[0], pass[1]) + 1.0;
      // 占位桌椅：圆桌 + 四张小红凳（只在上班时摆出来）
      tables = TP.map(([f, s], i) => {const [x, z] = L(f, s), y = Y(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw;
        const top = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .05, 20), topM); top.position.y = .74; g.add(top); const leg = new THREE.Mesh(new THREE.CylinderGeometry(.06, .2, .72, 10), woodM); leg.position.y = .36; g.add(leg);
        const seats = []; for (let k = 0; k < 4; k++) {const a = k * PI / 2 + PI / 4, px = Math.sin(a) * .85, pz = Math.cos(a) * .85, sm = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .42, 12), stoolM); sm.position.set(px, .21, pz); g.add(sm);
          const c = Math.cos(yaw), sn = Math.sin(yaw); seats.push([x + px * c + pz * sn, y + .42, z - px * sn + pz * c, yaw + a + PI]);}
        g.traverse(o => {if (o.isMesh) o.castShadow = o.receiveShadow = true;}); root.add(g);
        const bub = bubble(); bub.position.set(x, y + 2.2, z); root.add(bub); bub.userData.draw('');
        return {i, x, z, y, top: y + .77, seats, bub, st: 'free', pat: 1, grp: null, t: 0, no: i + 1};});
    }
    // 桌号牌：桌上立一个小数字（送菜认桌）
    tables.forEach(t => {const [cv, q] = ctx.cv(64, 64); q.fillStyle = '#c23b2c'; q.beginPath(); q.arc(32, 32, 30, 0, 7); q.fill(); q.fillStyle = '#fff'; q.font = 'bold 40px Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(t.no, 32, 34);
      const m = new THREE.SpriteMaterial({map: ctx.ctex(cv, false)}); m.userData.toy = true; const sp = new THREE.Sprite(m); sp.scale.set(.32, .32, 1); sp.position.set(t.x, t.top + .3, t.z); root.add(sp);});
    // 出菜窗口：上方一块「出菜窗口」牌 + 台面上摆做好的碗
    const passBub = bubble(); passBub.position.set(pass[0], passY + 1.3, pass[1]); root.add(passBub); passBub.userData.draw('出菜窗口', null, '#c23b2c');
    let bowlGeo = null; if (ctx.food3d && ctx.food3d.geoOf) ctx.food3d.geoOf('scm').then(gm => {bowlGeo = gm;});
    const bowlM = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .6}); bowlM.userData.toy = true;
    const bowl = () => bowlGeo ? new THREE.Mesh(bowlGeo, bowlM) : new THREE.Mesh(new THREE.CylinderGeometry(.14, .09, .1, 14), mat('#f3efe6'));
    // 状态
    let t = 0, served = 0, tips = 0, lost = 0, nextG = 2, carry = [], ready = [], gid = 0;
    const waitGrp = [];   // 门口等领座的客人
    const hud = window.xmUI && xmUI.workHud ? xmUI.workHud({job: W.jobs().find(o => o.id === 'waiter'), rows: [['已服务', '0 桌'], ['小费', '¥0'], ['端着', '—']], left: SHIFT}) : null;
    const hudSet = () => {const rows = [['已服务', served + ' 桌'], ['小费', '¥' + tips], ['端着', carry.length ? carry.map(c => c + ' 号桌').join('、') : '—'], ['走掉', lost + ' 桌']]; if (hud) hud.set({rows, left: Math.max(0, Math.ceil(SHIFT - t))}); else hudEl.innerHTML = `<b>月华沙茶面 · 服务员</b><br>${rows.map(r => r.join('：')).join('<br>')}<br>还剩 ${Math.max(0, Math.ceil(SHIFT - t))} 秒 · Esc 提前下班`;};
    const hudEl = document.createElement('div'); if (!hud) {hudEl.className = 'panel'; hudEl.style.cssText = 'position:fixed;right:16px;top:200px;z-index:21;padding:10px 14px;border-radius:14px;background:rgba(255,253,245,.9);font:13px/1.6 "Microsoft YaHei",sans-serif;color:#3a2a20'; document.body.appendChild(hudEl);}
    // 客人：一组 1~3 个 Q 版小人
    function newGroup() {const n = 1 + Math.floor(Math.random() * 3), ppl = []; for (let k = 0; k < n; k++) {const look = {shirt: SHIRTS[Math.floor(Math.random() * SHIRTS.length)], pants: '#3a4a6a', hair: Math.random() < .5 ? '#2a2220' : '#5a3a22'}, av = TOY.chibi(look); av.userData.look = look; av.traverse(o => {if (o.isMesh) o.castShadow = true;});
        const ox = (k - (n - 1) / 2) * .7; av.position.set(door[0] + sx * ox, Y(door[0], door[1]), door[1] + sz * ox); av.rotation.y = yaw + PI; root.add(av); ppl.push(av);}
      const bub = bubble(); bub.position.set(door[0], Y(door[0], door[1]) + 2.3, door[1]); root.add(bub);
      return {id: ++gid, ppl, bub, pat: 1, t: 0};}
    const dropGroup = (g, angry) => {for (const av of g.ppl) {if (angry) av.traverse(o => {if (o.isMesh && o.material && o.material.color && /f5c|ffd|f0c|fce/i.test(o.material.color.getHexString())) {o.material = o.material.clone(); o.material.color.set('#ff9a8a');}}); leaving.push({av, t: 0, dir: angry ? -1 : 1});} root.remove(g.bub);};
    const leaving = [];
    // 耐心掉得多快（秒）：等领座 25、等点单 30、等上菜 45、等买单 30；等级高一点客人也更耐心
    const PAT = {seat: 25, order: 30, food: 45, pay: 30}, patK = 1 + (lv - 1) * .08;
    const near = (x, z, r) => {const P = ctx.__P; return Math.hypot(P.x - x, P.z - z) < r;};
    // F 提示 + 动作
    const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
    let act = null, prK = '';
    const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
    const key = e => {if (e.code === 'KeyF' && !e.repeat && act) {e.stopImmediatePropagation(); e.preventDefault(); const f = act; act = null; f();} else if (e.code === 'Escape') {e.stopImmediatePropagation(); end(true);}};
    addEventListener('keydown', key, true);
    // 领座：站着的小人换成坐姿小人（toy.chibi sit），坐在凳子上、面朝桌子；凳子不够的多出来的人不坐（一组最多坐满这张桌的凳子）
    function seatAt(tb, g) {tb.st = 'order'; tb.pat = 1; tb.grp = g; tb.t = 0; root.remove(g.bub);
      g.ppl = g.ppl.map((av, k) => {root.remove(av); const s = tb.seats[k % tb.seats.length], sa = TOY.chibi(Object.assign({sit: true}, av.userData.look || {})); sa.userData.look = av.userData.look; sa.traverse(o => {if (o.isMesh) o.castShadow = true;});
        sa.position.set(s[0], s[1] - .5, s[2]); sa.rotation.y = s[3]; root.add(sa); return sa;}).slice(0, tb.seats.length);}
    function step(dt) {
      t += dt; nextG -= dt;
      if (nextG <= 0 && t < SHIFT - 25 && waitGrp.length < 2) {waitGrp.push(newGroup()); nextG = Math.max(14, 24 - t / 15) * (0.8 + Math.random() * .4);}
      for (const g of waitGrp.slice()) {g.pat -= dt / (PAT.seat * patK); g.bub.userData.draw('领座', g.pat, '#3f7faf'); if (g.pat <= 0) {waitGrp.splice(waitGrp.indexOf(g), 1); dropGroup(g, true); lost++; toast('客人等太久走了', '门口的客人没人领座');}}
      for (const tb of tables) {
        if (tb.st === 'order') {tb.pat -= dt / (PAT.order * patK); tb.bub.userData.draw('点单 ' + tb.no + ' 号', tb.pat, '#c23b2c');}
        else if (tb.st === 'cook') {tb.t -= dt; tb.pat -= dt / (PAT.food * patK); tb.bub.userData.draw('等上菜', tb.pat); if (tb.t <= 0) {tb.st = 'food'; ready.push(tb.no); const b = bowl(); b.position.set(pass[0] + sx * (ready.length - 2) * .3, passY, pass[1] + sz * (ready.length - 2) * .3); b.userData.no = tb.no; root.add(b); tb.passBowl = b;}}
        else if (tb.st === 'food') {tb.pat -= dt / (PAT.food * patK); tb.bub.userData.draw('等上菜', tb.pat);}
        else if (tb.st === 'eat') {tb.t -= dt; tb.bub.userData.draw('😋 吃着呢'); if (tb.t <= 0) {tb.st = 'pay'; tb.pat = 1;}}
        else if (tb.st === 'pay') {tb.pat -= dt / (PAT.pay * patK); tb.bub.userData.draw('买单 ¥', tb.pat, '#2f7a55');}
        if (['order', 'cook', 'food', 'pay'].includes(tb.st) && tb.pat <= 0) {lost++; toast(`${tb.no} 号桌生气走了`, tb.st === 'pay' ? '买单等太久，钱也没给' : '等太久了'); freeTable(tb, true);}
      }
      for (const l of leaving.slice()) {l.t += dt; const a = l.av.position, tx = door[0] + sx * 6 * l.dir, tz = door[1] + sz * 6 * l.dir, dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz); if (d < .2 || l.t > 8) {root.remove(l.av); leaving.splice(leaving.indexOf(l), 1); continue;}
        const s = Math.min(d, (l.dir < 0 ? 2.4 : 1.5) * dt); a.x += dx / d * s; a.z += dz / d * s; a.y = Y(a.x, a.z); l.av.scale.setScalar(1); l.av.rotation.y = Math.atan2(dx, dz);}
      // F：离谁近、该做什么
      act = null; const P = ctx.__P; if (!P) return;
      let best = null, bd = 1.6;
      const cand = (d, a, b, f) => {if (d < bd) {bd = d; best = [a, b, f];}};
      if (waitGrp.length) {const g = waitGrp[0], d = Math.hypot(P.x - door[0], P.z - door[1]); const free = tables.find(x => x.st === 'free'); cand(d - .5, '领座', free ? `带到 ${free.no} 号桌` : '没有空桌了', () => {if (!free) {toast('没有空桌', '先收拾吃完的桌子'); return;} waitGrp.shift(); seatAt(free, g);});}
      for (const tb of tables) {const d = Math.hypot(P.x - tb.x, P.z - tb.z);
        if (tb.st === 'order') cand(d, `记单 · ${tb.no} 号桌`, '沙茶面 · 大肠 + 鱿鱼', () => {tb.st = 'cook'; tb.t = 8 + Math.random() * 4; toast(`${tb.no} 号桌下单了`, '后厨做好会在出菜窗口');});
        else if (tb.st === 'food' && carry.includes(tb.no)) cand(d, `上菜 · ${tb.no} 号桌`, '', () => {carry.splice(carry.indexOf(tb.no), 1); tb.st = 'eat'; tb.t = 15 + Math.random() * 5; tb.tip = tb.pat; const b = bowl(); b.position.set(tb.x, tb.top + .01, tb.z); root.add(b); tb.tableBowl = b;});
        else if (carry.length && ['order', 'cook', 'food', 'eat', 'pay'].includes(tb.st) && !carry.includes(tb.no)) cand(d + .4, `${tb.no} 号桌`, '端的不是这桌的菜', () => {toast('送错桌了', `手上是 ${carry.join('、')} 号桌的`); tb.pat = Math.max(0, tb.pat - .15);});
        else if (tb.st === 'pay') cand(d, `收钱收桌 · ${tb.no} 号桌`, '', () => {const tip = Math.round(((tb.tip || 0) * .6 + tb.pat * .4) * 3); tips += tip; served++; ctx.emit && ctx.emit('job_unit_live', 'waiter'); toast(`${tb.no} 号桌买单了`, tip ? `小费 ¥${tip}` : '没给小费'); freeTable(tb, false);});}
      {const d = Math.hypot(P.x - pass[0], P.z - pass[1]); const can = ready.filter(n => !carry.includes(n));
        if (can.length) cand(d, '取菜', `${can[0]} 号桌的沙茶面${carry.length >= 2 ? '（手上已经端了 2 碗）' : ''}`, () => {if (carry.length >= 2) {toast('端不下了', '一次最多 2 碗'); return;} const no = can[0]; carry.push(no); ready.splice(ready.indexOf(no), 1); const tb = tables.find(x => x.no === no); if (tb && tb.passBowl) {root.remove(tb.passBowl); tb.passBowl = null;}});}
      if (best) {show(best[0], best[1]); act = best[2];} else show();
      hudSet();
      if (t >= SHIFT && !tables.some(x => ['order', 'cook', 'food', 'eat', 'pay'].includes(x.st))) end(false);
      else if (t >= SHIFT + 40) end(false);   // 打烊后最多再等 40 秒收尾
    }
    function freeTable(tb, angry) {if (tb.grp) dropGroup(tb.grp, angry); tb.grp = null; tb.st = 'free'; tb.pat = 1; tb.bub.userData.draw(''); if (tb.tableBowl) {root.remove(tb.tableBowl); tb.tableBowl = null;} if (tb.passBowl) {root.remove(tb.passBowl); tb.passBowl = null;} const k = ready.indexOf(tb.no); if (k >= 0) ready.splice(k, 1); const c = carry.indexOf(tb.no); if (c >= 0) carry.splice(c, 1);}
    let ended = false;
    function end(quit) {if (ended) return; ended = true; ctx.onFrame = (ctx.onFrame || []).filter(f => f !== frame); removeEventListener('keydown', key, true); pr.remove(); hudEl.remove(); if (hud) hud.close(); scene.remove(root);
      const stars = served === 0 ? 1 : lost === 0 && served >= 4 ? 3 : served >= 2 && lost <= 1 ? 2 : 1;
      done({served, tips, stars, quit});}
    const frame = dt => {if (ctx.getMode && ctx.getMode() !== 'walk') return; step(Math.min(dt, .1));};
    (ctx.onFrame = ctx.onFrame || []).push(frame);
    toast('上班啦 · 月华沙茶面服务员', '客人到门口就去领座（F）→ 记单 → 出菜窗口取菜 → 上对的桌 → 收钱收桌 · 头顶的条是耐心 · Esc 提前下班');
  };
  ctx.emit && ctx.emit('work');
  return true;
}

// ---------- 打工 · B 模式（在场景里玩）：服务员（玩法设计 2026-12-03，《总策划-打工玩法设计》三点五节）----------
// 月华沙茶面服务员：在店门口的堂食区真的走来走去（现有走路操作），按 F 做每件事：
//   客人到门口（头顶「领座」）→ 走过去按 F 领到空桌 → 坐下以后冒「点单」→ 到桌边按 F 记单 → 后厨做 8~12 秒，出菜窗口（员工位）冒出一碗
//   → 到出菜窗口按 F 取菜（一次最多端 2 碗，记着是哪桌的）→ 送到对的桌按 F 上菜（送错了客人皱眉）→ 吃 15~20 秒 → 冒「买单」→ 按 F 收钱收桌。
// 每桌有耐心条（等领座、等点单、等上菜、等买单时往下掉），掉光了客人生气走掉。考验先做哪件事。
// 一班 180 秒；结算：每桌 ¥4（随等级涨）+ 小费（耐心剩得越多越多）+ 底薪，交给 jobs.js 的 clockOut。
// 位置：地编搭好月华沙茶面以后照店里的桌子、出菜窗口对；现在是中山路那栋骑楼门口的占位堂食区（桌椅只在上班时摆出来）。
import {waiterTray,menuFor} from './waiter_tray.js?v=1012';
import {blip} from './pccommon.js';
import {makeToy} from './toy.js?v=1012';

import {deliveries} from './shift_routes.js?v=1012';
export async function makeJobsB(ctx) {
  for (let n = 0; n < 120 && !(ctx.work && ctx.work.B); n++) await new Promise(r => setTimeout(r, 500));
  const W = ctx.work; if (!W || !W.B) return null;
  const say = (id, k, def = '') => W.say ? W.say(id, k, def) : def;   // jobs.json 随机台词
  const {THREE, scene} = ctx, PI = Math.PI, TOY = makeToy(THREE);
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const Y = (x, z) => ctx.ground(x, z);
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
    const lesson = j.lesson;
    const s0 = j.role?j.st0:W.state().pos?.waiter || j.st0, yaw = s0.yaw || 0;
    const fx = Math.sin(yaw), fz = Math.cos(yaw), sx = Math.cos(yaw), sz = -Math.sin(yaw);
    const L = (f, s) => [s0.x + fx * f + sx * s, s0.z + fz * f + sz * s], Y = (x, z) => ctx.ground(x, z);
    const SHIFT = 180, N = Math.min(6, 4 + Math.floor((lv - 1) / 2));   // 开 4 张桌，Lv3、Lv5 各多开一张
    const root = new THREE.Group(); root.name = 'job_waiter'; scene.add(root);
    // 地编 12-03 搭好了镇邦路 78 号的月华沙茶面（ctx.workShops.yuehua）：用店里真的桌凳、出菜口、进门点；没有才用占位堂食区
    const SH = j.role?W.room(j.id):ctx.workShops?.yuehua;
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
    const fallback=new THREE.CylinderGeometry(.14,.09,.1,20),china=mat('#fff4d9');
    const bowlM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6});
    bowlM.userData.toy=true;
    const bowl=tb=>{
      const group=new THREE.Group();
      tb.menu.forEach(([,key],i)=>{
        const food=new THREE.Mesh(fallback,china);
        food.position.set(tb.menu.length>1?(i?1:-1)*.119:0,.05,0);
        if(tb.menu.length>1)food.scale.setScalar(.81);
        group.add(food);
        ctx.food3d?.geoOf?.(key)?.then(geo=>{if(geo){food.geometry=geo;food.material=bowlM;food.position.y=0}});
      });
      return group;
    };
    // 状态
    let t = 0, served = 0, tips = 0, lost = 0, nextG = 2, carry = [], ready = [], gid = 0;
    const tray = waiterTray(tables, carry);
    const waitGrp = [];   // 门口等领座的客人
    const hud = !lesson && window.xmUI && xmUI.workHud ? xmUI.workHud({job: W.jobs().find(o => o.id === j.id), rows: [['已服务', '0 桌'], ['小费', '¥0'], ['端着', '—']], left: SHIFT}) : null;
    let prevHud='';
    const hudSet = () => {const code=[served,tips,ready.join(','),carry.join(','),lost,Math.ceil(t)].join('|');if(code===prevHud)return;prevHud=code;const rows = [['已服务', served + ' 桌'], ['小费', '¥' + tips], ['可取餐', ready.length ? ready.join('、')+' 号桌' : '—'], ['端着', carry.length ? carry.map(c => c + ' 号桌').join('、') : '—'], ['走掉', lost + ' 桌']]; if (hud) hud.set({rows, left: Math.max(0, Math.ceil(SHIFT - t))}); else hudEl.innerHTML = `<b>月华沙茶面 · 服务员</b><br>${rows.map(r => r.join('：')).join('<br>')}<br>还剩 ${Math.max(0, Math.ceil(SHIFT - t))} 秒 · Esc 提前下班`;};
    const hudEl = document.createElement('div'); if (!hud && !lesson) {hudEl.className = 'panel'; hudEl.style.cssText = 'position:fixed;right:16px;top:200px;z-index:21;padding:10px 14px;border-radius:14px;background:rgba(255,253,245,.9);font:13px/1.6 "Microsoft YaHei",sans-serif;color:#3a2a20'; document.body.appendChild(hudEl);}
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
    pr.style.pointerEvents='auto';pr.style.cursor='pointer';pr.addEventListener('click',e=>{if(!act)return;e.stopPropagation();const f=act;act=null;f()});
    const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
    const key = e => {if (e.code === 'KeyF' && !e.repeat && act) {e.stopImmediatePropagation(); e.preventDefault(); const f = act; act = null; f();} else if (e.code === 'Escape') {e.stopImmediatePropagation(); end(true);}};
    addEventListener('keydown', key, true);
    // 领座：站着的小人换成坐姿小人（toy.chibi sit），坐在凳子上、面朝桌子；凳子不够的多出来的人不坐（一组最多坐满这张桌的凳子）
    function seatAt(tb, g) {tb.st = 'order'; tb.pat = 1; tb.grp = g; tb.t = 0; root.remove(g.bub); tb.order = say('waiter', 'table_lines', '沙茶面 · 大肠 + 鱿鱼');
      tb.order=tb.order.replace(/扁食汤/g,'鱼丸汤').replace(/卤大肠/g,'海蛎煎');
      tb.menu=menuFor(tb.order);
      for(const av of g.ppl)root.remove(av);
      g.ppl = g.ppl.slice(0,tb.seats.length).map((av, k) => { const s = tb.seats[k % tb.seats.length], sa = TOY.chibi(Object.assign({sit: true}, av.userData.look || {})); sa.userData.look = av.userData.look; sa.traverse(o => {if (o.isMesh) o.castShadow = true;});
        sa.position.set(s[0], s[1] - .5, s[2]); sa.rotation.y = s[3]; root.add(sa); return sa;}).slice(0, tb.seats.length);}
    function step(dt) {
      if (!lesson) {t += dt; nextG -= dt;}
      else if (!gid) waitGrp.push(newGroup());
      if (nextG <= 0 && t < SHIFT - 25 && waitGrp.length < 2) {waitGrp.push(newGroup()); nextG = Math.max(14, 24 - t / 15) * (0.8 + Math.random() * .4);}
      for (const g of waitGrp.slice()) {g.pat -= (lesson ? 0 : dt) / (PAT.seat * patK); g.bub.userData.draw('领座', g.pat, '#3f7faf'); if (g.pat <= 0) {waitGrp.splice(waitGrp.indexOf(g), 1); dropGroup(g, true); lost++; toast('门口的客人走了', `「${say('waiter', 'cust_angry', '没人领座')}」`);}}
      for (const tb of tables) {
        if (tb.st === 'order') {tb.pat -= (lesson ? 0 : dt) / (PAT.order * patK); tb.bub.userData.draw('点单 ' + tb.no + ' 号', tb.pat, '#c23b2c');}
        else if (tb.st === 'cook') {tb.t -= dt; tb.pat -= (lesson ? 0 : dt) / (PAT.food * patK); tb.bub.userData.draw('等上菜', tb.pat); if (tb.t <= 0) {tb.st = 'food'; ready.push(tb.no); blip(1046,.22,'sine',.04); const b = bowl(tb); b.position.set(pass[0] + sx * (ready.length - 2) * .3, passY, pass[1] + sz * (ready.length - 2) * .3); b.userData.no = tb.no; root.add(b); tb.passBowl = b;}}
        else if (tb.st === 'food') {tb.pat -= (lesson ? 0 : dt) / (PAT.food * patK); tb.bub.userData.draw('等上菜', tb.pat);}
        else if (tb.st === 'eat') {tb.t -= dt; tb.bub.userData.draw('😋 吃着呢'); if (tb.t <= 0) {tb.st = 'pay'; tb.pat = 1;}}
        else if (tb.st === 'pay') {tb.pat -= (lesson ? 0 : dt) / (PAT.pay * patK); tb.bub.userData.draw('买单 ¥', tb.pat, '#2f7a55');}
        if (['order', 'cook', 'food', 'pay'].includes(tb.st) && tb.pat <= 0) {lost++; toast(`${tb.no} 号桌生气走了`, `「${say('waiter', 'cust_angry', '等太久了')}」${tb.st === 'pay' ? ' · 钱也没给' : ''}`); freeTable(tb, true);}
      }
      for (const l of leaving.slice()) {l.t += dt; const a = l.av.position, tx = door[0] + sx * 6 * l.dir, tz = door[1] + sz * 6 * l.dir, dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz); if (d < .2 || l.t > 8) {root.remove(l.av); leaving.splice(leaving.indexOf(l), 1); continue;}
        const s = Math.min(d, (l.dir < 0 ? 2.4 : 1.5) * dt); a.x += dx / d * s; a.z += dz / d * s; a.y = Y(a.x, a.z); l.av.scale.setScalar(1); l.av.rotation.y = Math.atan2(dx, dz);}
      // F：离谁近、该做什么
      act = null; const P = ctx.__P; if (!P) return;
      tray.draw(dt,P);
      if(!lesson)tray.track(dt,P,waitGrp,ready,door,pass);
      let best = null, bd = 1.6;
      const cand = (d, a, b, f) => {if (d < bd) {bd = d; best = [a, b, f];}};
      if (waitGrp.length) {const g = waitGrp[0], d = Math.hypot(P.x - door[0], P.z - door[1]); const free = tables.find(x => x.st === 'free'); cand(d - .5, '领座', free ? `带到 ${free.no} 号桌` : '没有空桌了', () => {if (!free) {toast('没有空桌', '先收拾吃完的桌子'); return;} waitGrp.shift(); seatAt(free, g);});}
      for (const tb of tables) {const d = Math.hypot(P.x - tb.x, P.z - tb.z);
        if (tb.st === 'order') cand(d, `记单 · ${tb.no} 号桌`, tb.order, () => {tb.st = 'cook'; blip(490,.08,'triangle',.035); tb.t = tb.duration = lesson ? 1 : 8 + Math.random() * 4; toast(`${tb.no} 号桌下单了`, `「${tb.order}」· 后厨做好会在出菜窗口`);});
        else if (tb.st === 'food' && carry.includes(tb.no)) cand(d, `上菜 · ${tb.no} 号桌`, '', () => {carry.splice(carry.indexOf(tb.no), 1); blip(742,.13,'sine',.035); tb.st = 'eat'; tb.t = tb.duration = lesson ? 1 : 15 + Math.random() * 5; tb.tip = tb.pat; const b = bowl(tb); b.position.set(tb.x, tb.top + .01, tb.z); root.add(b); tb.tableBowl = b;});
        else if (carry.length && tb.st === 'food' && !carry.includes(tb.no)) cand(d + .4, `${tb.no} 号桌`, '端的不是这桌的菜', () => {toast('送错桌了', `手上是 ${carry.join('、')} 号桌的`); tb.pat = Math.max(0, tb.pat - .15);});
        else if (tb.st === 'pay') cand(d, `收钱收桌 · ${tb.no} 号桌`, '', () => {if (lesson) {show(); lesson.pass(); return;} const tip = Math.round(((tb.tip || 0) * .6 + tb.pat * .4) * 3); tips += tip; served++; ctx.emit && ctx.emit('job_unit_live', 'waiter'); toast(`${tb.no} 号桌买单了`, `「${say('waiter', tip >= 2 ? 'cust_happy' : 'cust_meh', '多谢')}」· ${tip ? '小费 ¥' + tip : '没给小费'}`); freeTable(tb, false);});}
      {const d = Math.hypot(P.x - pass[0], P.z - pass[1]); const can = ready.filter(n => !carry.includes(n));
        if (can.length) cand(d, '取菜', `${can[0]} 号桌 · ${tables.find(tb=>tb.no===can[0]).menu.map(d=>d[0]).join('、')}${carry.length >= 2 ? '（手上已经端了 2 碗）' : ''}`, () => {if (carry.length >= 2) {toast('端不下了', '一次最多 2 碗'); return;} const no = can[0]; carry.push(no); blip(620,.09,'triangle',.032); ready.splice(ready.indexOf(no), 1); const tb = tables.find(x => x.no === no); if (tb && tb.passBowl) {root.remove(tb.passBowl); tb.passBowl = null;}});}
      if (best) {show(best[0], best[1]); act = best[2];} else show();
      if (lesson) {
        const tb = tables[0], target = tb.st === 'free' ? door : tb.st === 'cook' || (tb.st === 'food' && !carry.length) ? pass : [tb.x,tb.z];
        const label = tb.st === 'free' ? '门口领座' : tb.st === 'order' ? tb.no+' 号桌记单' :
          tb.st === 'cook' ? '去出菜窗口等餐' : tb.st === 'food' ? (carry.length ? tb.no+' 号桌上菜' : '出菜窗口取菜') :
          tb.st === 'eat' ? '等客人吃完' : tb.no+' 号桌收钱';
        const [x,z] = target;
        if (lesson.guide && ctx.mapMarks?.[0]?.label !== label) ctx.mapMarks = [{x,z,label,color:'#e0702a'}];
        lesson.hint(label + (best ? ' · 按 F' : ' · 距离 ' + Math.round(Math.hypot(P.x-x,P.z-z)) + ' 米'), best ? pr : null);
      } else hudSet();
      if (t >= SHIFT && !tables.some(x => ['order', 'cook', 'food', 'eat', 'pay'].includes(x.st))) end(false);
      else if (t >= SHIFT + 40) end(false);   // 打烊后最多再等 40 秒收尾
    }
    function freeTable(tb, angry) {if (tb.grp) dropGroup(tb.grp, angry); tb.grp = null; tb.st = 'free'; tb.pat = 1; tb.bub.userData.draw(''); if (tb.tableBowl) {root.remove(tb.tableBowl); tb.tableBowl = null;} if (tb.passBowl) {root.remove(tb.passBowl); tb.passBowl = null;} const k = ready.indexOf(tb.no); if (k >= 0) ready.splice(k, 1); const c = carry.indexOf(tb.no); if (c >= 0) carry.splice(c, 1);}
    let ended = false;
    function end(quit) {if (ended) return; ended = true; ctx.onFrame = (ctx.onFrame || []).filter(f => f !== frame); removeEventListener('keydown', key, true); pr.remove(); tray.remove(); fallback.dispose(); china.dispose(); bowlM.dispose(); hudEl.remove(); if (hud) hud.close(); scene.remove(root);
      const stars = served === 0 ? 1 : lost === 0 && served >= 4 ? 3 : served >= 2 && lost <= 1 ? 2 : 1;
      if (lesson) return;
      done({served, tips, stars, quit});}
    const frame = dt => {if (lesson?.done || (ctx.getMode && ctx.getMode() !== 'walk')) return; step(Math.min(dt, .1));};
    (ctx.onFrame = ctx.onFrame || []).push(frame);
    if (lesson) {lesson.stop = () => end(true); return;}
    toast('上班啦 · '+j.shop+'服务员', '客人到门口就去领座（F）→ 记单 → 出菜窗口取菜 → 上对的桌 → 收钱收桌 · 头顶的条是耐心 · Esc 提前下班');
  };
  // =================== 送快递（玩法设计 12-03）===================
  // 驿站员工位打卡 → 分拣（按片区把件放上 1~4 号架，几秒钟）→ 一趟 5~8 件，地图上标出全部送货点（3D 光柱 + 小地图编号）→ 自己排路线，开车 / 骑车去，
  //   到楼下下车走到楼门口按 F 放进快递柜。大件（Lv2 起每趟一件）要开厢式货车或皮卡。每件 ¥3~6（按离驿站多远、几楼），全部按时送完奖金 ¥10，超时每件扣 ¥1。
  // 送货点：地编给了 ctx.workShops.courier.drops（楼门口）就用；没有就在驿站 120~550 米内找贴着楼墙、能站人的点当占位楼门。
  W.B.courier = (j, lv, done) => {
    const lesson = j.lesson;
    const s0 = j.role?j.st0:W.state().pos?.courier||j.st0, SHC=j.role?{doors:deliveries(j.id)}:ctx.workShops?.courier;
    const ok = (x, z) => {const g = Y(x, z); return g > -.5 && !(ctx.blocked && ctx.blocked(x, z, g + .5));};
    const wallNear = (x, z) => {const g = Y(x, z) + .5; for (let k = 0; k < 8; k++) {const a = k / 8 * 2 * PI; if (ctx.blocked && ctx.blocked(x + Math.sin(a) * 2.5, z + Math.cos(a) * 2.5, g)) return a;} return null;};
    const road = (x, z) => {const w = ctx.whereAmI ? ctx.whereAmI(x, z).split(' · ').pop() : ''; return w || '老小区';};
    const n = Math.min(8, 5 + Math.floor((lv - 1) / 1.5) + (Math.random() < .5 ? 1 : 0));
    let drops = [];
    const SRC = SHC && ((SHC.drops && SHC.drops.length && SHC.drops) || (SHC.doors && SHC.doors.length && SHC.doors));   // 地编 12-03 给的是 doors（9 个楼门，站位离门 1.1 米）
    if (SRC) drops = SRC.slice().sort(() => Math.random() - .5).slice(0, n).map(d => ({x: d.x, z: d.z, name: d.name || road(d.x, d.z) + ' 楼门'}));
    else {for (let tries = 0; tries < 900 && drops.length < n; tries++) {const a = Math.random() * 2 * PI, r = 120 + Math.random() * 430, x = s0.x + Math.sin(a) * r, z = s0.z + Math.cos(a) * r;
        if (!ok(x, z) || wallNear(x, z) === null || drops.some(d => Math.hypot(d.x - x, d.z - z) < 70)) continue; drops.push({x, z, name: `${road(x, z)} ${10 + Math.floor(Math.random() * 180)} 号 楼门`});}}
    if (lesson) {
      if (SRC) drops = SRC.map(d => ({x:d.x,z:d.z,name:d.name || road(d.x,d.z)+' 楼门'}));
      const dist = d => Math.hypot(d.x-s0.x,d.z-s0.z);
      drops = drops.sort((a,b) => dist(a)-dist(b)).slice(0,1);
    }
    if (!drops.length) {toast('今天没有件', '驿站附近没找到送货点'); done({served: 0, stars: 1, quit: true}); return;}
    drops.forEach((d, i) => {const dist = Math.hypot(d.x - s0.x, d.z - s0.z); d.no = i + 1; d.floor = 1 + Math.floor(Math.random() * 7); d.pay = Math.min(6, Math.max(3, Math.round(3 + dist / 220 + (d.floor >= 5 ? 1 : 0)))); d.big = lv >= 2 && i === 0; d.done = false; d.note = say('courier', 'notes');
      const a = Math.atan2(d.x - s0.x, d.z - s0.z); d.zone = ['南片', '东片', '北片', '西片'][((Math.round(a / (PI / 2)) % 4) + 4) % 4];});
    // ---- 分拣：每件按片区按 1~4（南 / 东 / 北 / 西），按错了这件晚一秒 ----
    const ZN = ['南片', '东片', '北片', '西片'];
    const panel = document.createElement('div'); panel.className = 'panel'; panel.style.cssText = 'position:fixed;left:50%;bottom:104px;transform:translateX(-50%);z-index:30;width:min(560px,94vw);padding:14px 18px;border-radius:18px;background:rgba(255,250,240,.92);font:14px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 10px 30px rgba(0,0,0,.25)';
    document.body.appendChild(panel);
    let si = 0, miss = 0, phase = 'sort', t = 0, lim = 300 + drops.length * 15;
    const drawSort = msg => {const d = drops[si]; panel.innerHTML = `<b>${j.shop} · 分拣（${si + 1} / ${drops.length}）</b><div style="font-size:20px;margin:8px 0">📦 ${d.name}${d.big ? ' <span style="color:#c23b2c">大件</span>' : ''}</div>${d.note ? `<div style="color:#7a5a3a;margin:-4px 0 6px">备注：${d.note}</div>` : ''}<div>放哪个架？${ZN.map((z, k) => `<kbd>${k + 1}</kbd> ${z}`).join('　')}</div><div style="color:#c23b2c;min-height:18px">${msg || ''}</div><small>片区按离驿站的方向分：南、东、北、西 · Esc 不干了</small>`;};
    drawSort();
    const sortHint = () => lesson?.hint('按 ' + (ZN.indexOf(drops[0].zone)+1) + ' 放到' + drops[0].zone + '货架',panel,'sort');
    sortHint();
    // ---- 光柱 + 小地图 ----
    const root = new THREE.Group(); root.name = 'job_courier'; scene.add(root);
    const beamM = new THREE.MeshBasicMaterial({color: '#2fa8ff', transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide}); beamM.userData.toy = true;
    const bigM = new THREE.MeshBasicMaterial({color: '#ff7a1a', transparent: true, opacity: .58, depthWrite: false, side: THREE.DoubleSide}); bigM.userData.toy = true;
    function showDrops() {for (const d of drops) {const y = Y(d.x, d.z), b = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 90, 14, 1, true), d.big ? bigM : beamM); b.position.set(d.x, y + 45, d.z); b.renderOrder = 3; root.add(b); d.beam = b;
        const lb = bubble(); lb.position.set(d.x, y + 3.2, d.z); lb.scale.set(2.4, 1.4, 1); root.add(lb); lb.userData.draw(`${d.no} · ${d.floor} 楼${d.big ? ' 大件' : ''}`, null, d.big ? '#c23b2c' : '#2f6fb3'); d.lb = lb;}
      ctx.mapMarks = drops.filter(d => !d.done).map(d => ({x: d.x, z: d.z, label: String(d.no), color: d.big ? '#e0702a' : '#2f6fb3'}));}
    const hud = !lesson && window.xmUI && xmUI.workHud ? xmUI.workHud({job: W.jobs().find(o => o.id === j.id), rows: [['已送', '0 件'], ['还剩', drops.length + ' 件']], left: lim}) : null;
    const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
    let act = null, prK = '', got = 0, earned = 0, late = 0;
    const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
    const veh = () => {const g = ctx.garage, c = g && g.byId && g.byId(g.G.cur); return c ? c.id : '';};
    const key = e => {
      if (phase === 'sort') {const m = /^(?:Digit|Numpad)([1-4])$/.exec(e.code); if (m) {e.stopImmediatePropagation(); e.preventDefault(); const d = drops[si];
          if (ZN[+m[1] - 1] === d.zone) {si++; if (si >= drops.length) {phase = 'go'; panel.remove(); showDrops(); toast(`分拣完了 · ${drops.length} 件上车`, `地图上的蓝点、光柱就是送货点，路线自己排 · 橙色是大件${drops.some(x => x.big) ? '，要开厢式货车或皮卡' : ''} · 到楼下下车走到楼门口按 F`);} else drawSort();}
          else {if (lesson) {lesson.retry('片区不对'); sortHint(); return;} miss++; t += 1; drawSort(`放错了，这件是${d.zone}的`);} return;}}
      if (e.code === 'KeyF' && !e.repeat && act) {e.stopImmediatePropagation(); e.preventDefault(); const f = act; act = null; f(); return;}
      if (e.code === 'Escape' && (phase === 'sort' || ctx.getMode() === 'walk')) {e.stopImmediatePropagation(); end(true);}};
    addEventListener('keydown', key, true);
    const frame = dt => {
      if (lesson?.done) return;
      if (!lesson) t += Math.min(dt, .1); act = null;
      if (phase !== 'go') return;
      const P = ctx.__P, mode = ctx.getMode ? ctx.getMode() : 'walk', left = drops.filter(d => !d.done);
      if (hud) hud.set({rows: [['已送', got + ' 件'], ['还剩', left.length + ' 件'], ['挣了', '¥' + earned]], left: Math.max(0, Math.ceil(lim - t))});
      if (!left.length || t > lim + 120) {end(false); return;}
      // 最近的未送件：步行到 2.2 米内按 F；开着车提示下车
      let best = null, bd = 1e9; for (const d of left) {const dd = Math.hypot(P.x - d.x, P.z - d.z); if (dd < bd) {bd = dd; best = d;}}
      lesson?.hint(bd < 2.4 ? '下车步行靠近楼门，按 F 投递' : '沿蓝色光柱到楼门 · ' + Math.round(bd) + ' 米', bd < 2.4 ? pr : null);
      if (mode === 'walk' && bd < 2.4) {
        if (best.big && !['van', 'pickup'].includes(veh())) {show(`${best.no} 号 · 大件`, '大件要开厢式货车或皮卡来送（车库换车）'); return;}
        show(`放快递柜 · ${best.no} 号`, `${best.name} · ${best.floor} 楼 · ¥${best.pay}${best.note ? ' · 备注：' + best.note : ''}${t > lim ? ' · 超时了' : ''}`);
        act = () => {if (lesson) {show(); lesson.pass(); return;} best.done = true; got++; const pay = best.pay - (t > lim ? 1 : 0); earned += pay; if (t > lim) late++; root.remove(best.beam); root.remove(best.lb); ctx.mapMarks = drops.filter(d => !d.done).map(d => ({x: d.x, z: d.z, label: String(d.no), color: d.big ? '#e0702a' : '#2f6fb3'}));
          toast(`送到了 · ${best.no} 号`, `收件人：「${t > lim ? say('courier', 'cust_meh', '晚了点') : say('courier', 'recipient', '多谢')}」· ¥${pay} · 还剩 ${drops.filter(d => !d.done).length} 件`);};
      } else if (mode !== 'walk' && bd < 30) show(`${best.no} 号就在附近`, '下车走到楼门口按 F 放快递柜');
      else show();
    };
    (ctx.onFrame = ctx.onFrame || []).push(frame);
    let ended = false;
    function end(quit) {if (ended) return; ended = true; ctx.onFrame = (ctx.onFrame || []).filter(f => f !== frame); removeEventListener('keydown', key, true); panel.remove(); pr.remove(); if (hud) hud.close(); scene.remove(root); ctx.mapMarks = [];
      const all = got === drops.length, bonus = all && !late ? 10 : 0, stars = got === 0 ? 1 : all && !late && miss <= 1 ? 3 : got >= drops.length * .6 ? 2 : 1;
      if (lesson) return;
      done({served: got, perAmt: earned, bonus, tips: 0, stars, quit});}
    if (lesson) {lesson.stop = () => end(true); return;}
    toast('上班啦 · '+j.shop, '先分拣：按数字键把每件放到对的片区架子上');
  };
  ctx.emit && ctx.emit('work');
  return true;
}

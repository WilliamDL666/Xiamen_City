import {walkActor} from './shop_walk.js?v=1012';
// ---------- 打工第二批：鼓浪屿导游（玩法设计 2026-12-04，总策划派；B 模式，在场景里玩）----------
// 资料：docs/外包/夜市导游实景/资料.md 第二部分（真实半日游路线、讲解词、游客常问，带出处），压成 v2/data/tour.json。
// 玩法：三丘田码头员工位按 F 接团 → 5~8 个 Q 版游客跟着你（右下角举着小旗）→ 按路线走，下一个讲解点有光柱、小地图有编号点，
//   走到点上按 F 讲解（屏幕下方出讲解词，游客围一圈听）→ 送到钢琴码头讲完结束。
//   走太快：游客跟着你走过的路追（最快 4.6 米/秒，你跑起来 6.5），落后 10 米头顶冒「等等我！」，离你 45 米外超过 10 秒就跟丢了。
//   走错路：这一段离下一个点比你走到过的最近处又远了 60 米，算一次走错。
//   路上游客随机提问，弹三个选项按 1~3 答（15 秒），答对给小费。
// 路线：老街建筑线 9 个点 · 约 1.4 公里（Lv1 起）；全岛经典线 12 个点 · 约 3.5 公里（Lv3 起，接团时按 1 / 2 选）。
// 钱：底薪（jobs.js）+ 每个讲解点 ¥(2 + 这一段直线距离 / 18) + 答对一题 ¥3 + 全程没人跟丢 ¥10（全岛线 ¥15）。
//   估算：实际走的路约是直线的 1.3 倍，平均每秒 3.5 米（走跑结合、等人），每个点讲 7.5 秒。老街线约 10 分钟、约 ¥124（每分钟约 ¥12）；全岛线约 24 分钟、约 ¥260（每分钟约 ¥11）。
import {makeToy} from './toy.js?v=1012';

import {walkBook} from './shift_routes.js?v=1012';
export function makeTour(ctx) {
  const W = ctx.work; if (!W || !W.B) return null;
  const {THREE, scene} = ctx, PI = Math.PI, TOY = makeToy(THREE);
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const Y = (x, z) => ctx.ground(x, z);
  const SHIRTS = ['#e0463c', '#3f7faf', '#f2c14e', '#5fbf7f', '#c86fb0', '#ef8c3a', '#6b6bd6', '#2fa39a'];
  let DATA = null, CH = null;
  fetch('./data/tour.json?v=1012').then(r => r.json()).then(d => {DATA = d;}).catch(e => console.warn('导游路线', e));
  fetch('./data/content/chatter.json?v=1012').then(r => r.json()).then(d => {CH = d;}).catch(() => {});

  // 头顶气泡（打工客人 / 路人闲聊同一套样式）
  function bubble() {const W_ = 384, H_ = 96, [cv, q] = ctx.cv(W_, H_), tex = ctx.ctex(cv, false), m = new THREE.SpriteMaterial({map: tex, transparent: true, depthTest: false}); m.userData.toy = true;
    const s = new THREE.Sprite(m); s.scale.set(1.7, .425, 1); s.position.y = 1.55; s.renderOrder = 6; s.visible = false;
    s.userData.draw = (t, col) => {q.clearRect(0, 0, W_, H_); if (!t) {s.visible = false; tex.needsUpdate = true; return;} s.visible = true;
      let fs = 30; q.font = `bold ${fs}px "Microsoft YaHei",sans-serif`; while (q.measureText(t).width > W_ - 36 && fs > 16) {fs -= 2; q.font = `bold ${fs}px "Microsoft YaHei",sans-serif`;}
      const w = Math.min(W_ - 8, q.measureText(t).width + 36), x0 = (W_ - w) / 2; q.fillStyle = 'rgba(255,253,245,.96)'; q.beginPath(); q.roundRect ? q.roundRect(x0, 4, w, 70, 20) : q.rect(x0, 4, w, 70); q.fill();
      q.beginPath(); q.moveTo(W_ / 2 - 10, 74); q.lineTo(W_ / 2 + 10, 74); q.lineTo(W_ / 2, 90); q.fill(); q.fillStyle = col || '#3a2a20'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(t, W_ / 2, 40); tex.needsUpdate = true;};
    return s;}
  // 右下角举着的小旗（每帧摆在镜头前）
  function makeFlag() {const g = new THREE.Group(), pm = new THREE.MeshBasicMaterial({color: '#d9d4c8'}), fm = new THREE.MeshBasicMaterial({color: '#e0463c', side: THREE.DoubleSide}), ym = new THREE.MeshBasicMaterial({color: '#f2c14e', side: THREE.DoubleSide});
    pm.userData.toy = fm.userData.toy = ym.userData.toy = true;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .42, 6), pm); pole.position.y = .21; g.add(pole);
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(.2, -.06); sh.lineTo(0, -.12); const fl = new THREE.Mesh(new THREE.ShapeGeometry(sh), fm); fl.position.set(.004, .42, 0); g.add(fl);
    const st = new THREE.Mesh(new THREE.CircleGeometry(.014, 5), ym); st.position.set(.05, .36, .001); g.add(st);
    g.traverse(o => {if (o.isMesh) {o.renderOrder = 9; o.material.depthTest = false;}}); return g;}

  const panelCss = 'position:fixed;left:50%;bottom:104px;transform:translateX(-50%);z-index:30;width:min(600px,94vw);padding:14px 18px;border-radius:18px;background:rgba(255,250,240,.94);font:14px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 10px 30px rgba(0,0,0,.25);line-height:1.6';

  W.B.tour = (j, lv, done) => {
    const lesson = j.lesson, book=j.role?walkBook(j):DATA;
    const floor=(x,z)=>j.park?j.st0.y:j.id==='tour_t'?Math.max(ctx.ground(x,z),ctx.pedFloor(x,z,ctx.__P.y+.12)):ctx.ground(x,z);
    if (!book) {toast('导游服务站还没开门', '路线资料还没加载好，过一会儿再来'); done({served: 0, stars: 1, quit: true}); return;}
    const root = new THREE.Group(); root.name = 'tour'; scene.add(root);
    const panel = document.createElement('div'); panel.className = 'panel'; panel.style.cssText = panelCss; panel.style.display = 'none'; document.body.appendChild(panel);
    const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
    let prK = '';
    const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
    const flag = makeFlag(); scene.add(flag);
    const beamM = new THREE.MeshBasicMaterial({color: '#f2c14e', transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide}); beamM.userData.toy = true;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 90, 16, 1, true), beamM); beam.renderOrder = 3; root.add(beam);

    let phase = 'pick', route = null, stops = [], si = 0, ended = false, hud = null;
    let served = 0, earned = 0, tips = 0, lost = 0, wrong = 0, asked = 0, right = 0, legBest = 1e9, t = 0, talkT = 0, qT = 40 + Math.random() * 20, chatT = 10, q = null;
    const P = ctx.__P, trail = [{x: P.x, z: P.z}], ppl = [];

    // ---- 选路线 ----
    function pickRoute(k) {
      const R = book.routes[k]; route = R;
      stops = R.stops.map(id => {const s = book.stops[id], sp = s.spot && (ctx.spots || []).find(o => o.name === s.spot); return {id, y:s.y, n: s.n, talk: s.talk, x: sp ? sp.x : s.xz[0], z: sp ? sp.z : s.xz[1]};});
      stops[0].x = P.x; stops[0].z = P.z;   // 起点就是接团的地方（三丘田码头员工位）
      stops.forEach((s, i) => {const d = i ? Math.hypot(s.x - stops[i - 1].x, s.z - stops[i - 1].z) : 0; s.pay = j.role?Math.min(24,Math.round(3+d/19)):Math.round(2+d/18);});
      const n = Math.min(8, 5 + Math.floor((lv - 1) / 1.5) + (Math.random() < .5 ? 1 : 0));
      for (let i = 0; i < n; i++) {const av = TOY.chibi({shirt: SHIRTS[(i * 3 + 1) % SHIRTS.length], pants: ['#3a4a6a', '#5a6f8f', '#f4f2ea'][i % 3], hair: ['#2a2220', '#5a3a22', '#1d1a18'][i % 3]}); av.traverse(o => {if (o.isMesh) o.castShadow = true;});
        const a = PI * (.3 + 1.4 * i / Math.max(1, n - 1)) + P.yaw, x = P.x + Math.sin(a) * 2.6, z = P.z + Math.cos(a) * 2.6; av.position.set(x, floor(x, z), z); root.add(av);
        const b = bubble(); av.add(b); ppl.push({av, b, bT: 0, lagT: 0, farT: 0, lag: false, gone: false});}
      phase = 'walk'; si = 0; legBest = 1e9; panel.style.display = 'none';
      hud = !lesson && window.xmUI && xmUI.workHud ? xmUI.workHud({job: W.jobs().find(o => o.id === j.id), rows: rows()}) : null;
      toast(`接到团了 · ${R.n}`, `${n} 位游客跟着你的小旗 · 先在集合点给大家讲两句（F）· 走太快会有人跟丢 · Esc 提前收团`);
      mark();
    }
    const rows = () => [['讲解', `${served} / ${stops.length}`], ['游客', `${ppl.filter(p => !p.gone).length} 人`], ['小费', `¥${tips}`]];
    function mark() {const s = stops[si]; if (!s) {beam.visible = false; ctx.mapMarks = []; return;} beam.visible = true; beam.position.set(s.x, (s.y??floor(s.x,s.z)) + 45, s.z);
      ctx.mapMarks = [{x: s.x, z: s.z, label: String(si + 1), color: '#e0702a'}];}
    if (lv >= 3) {
      panel.style.display = 'block';
      panel.innerHTML = `<b>${j.shop} · 今天带哪条线？</b><div style="margin:8px 0"><kbd>1</kbd> ${book.routes.short.n}（${book.routes.short.d}）</div><div><kbd>2</kbd> ${book.routes.full.n}（${book.routes.full.d}）</div><small>Esc 不接了</small>`;
    } else pickRoute('short');

    // ---- 讲解 ----
    function talk() {const s = stops[si]; phase = 'talk'; talkT = 7.5; show(); ppl.forEach(p => {p.ring = null;});
      panel.style.display = 'block'; panel.innerHTML = `<b>🚩 ${s.n}</b>${s.talk.map(x => `<div style="margin-top:6px">${x}</div>`).join('')}<small style="color:#8a7a6a">游客围过来听着呢 · 讲完自动继续（F 跳过）</small>`;}
    function talkDone() {
      if (lesson) {phase = 'walk'; ask(); return;}
      const s = stops[si]; served++; earned += s.pay; ctx.emit && ctx.emit('job_unit_live', 'tour');
      const k = ppl.filter(p => !p.gone); if (k.length) {const p = k[Math.floor(Math.random() * k.length)]; say(p, ['讲得真好！', '原来是这样', '长知识了', '拍张照先'][Math.floor(Math.random() * 4)], 2.5);}
      panel.style.display = 'none'; si++; legBest = 1e9; phase = 'walk';
      if (si >= stops.length) {end(false); return;}
      toast(`讲完了 · ${s.n}（+¥${s.pay}）`, `下一站：${stops[si].n} · 跟着光柱走，${si + 1} / ${stops.length}`); mark();}

    // ---- 提问 ----
    function ask() {const k = ppl.filter(p => !p.gone); if (!k.length) return; const p = k[Math.floor(Math.random() * k.length)], qa = book.qa[Math.floor(Math.random() * book.qa.length)];
      const ord = [0, 1, 2].sort(() => Math.random() - .5); q = {p, qa, ord, t: 15}; asked++; say(p, '导游，' + qa.q, 15); drawQ();}
    function drawQ() {panel.style.display = 'block'; panel.innerHTML = `<b>游客提问：</b>${q.qa.q}${q.ord.map((o, i) => `<div style="margin-top:6px"><kbd>${i + 1}</kbd> ${q.qa.opts[o]}</div>`).join('')}<small style="color:#8a7a6a">按 1~3 回答 · ${lesson ? '不限时' : '还剩 ' + Math.ceil(q.t) + ' 秒'}</small>`;}
    function answer(i) {const ok = i >= 0 && q.ord[i] === q.qa.a, p = q.p;
      if (lesson) {
        if (!ok) {lesson.retry('答案不对'); return;}
        say(p, '谢谢导游！', 3); panel.style.display = 'none'; lesson.pass(); return;
      }
      if (ok) {right++; tips += 3; say(p, ['对对对！谢谢导游', '学到了！', '导游真厉害'][Math.floor(Math.random() * 3)], 3); toast('答对了 · 小费 +¥3', q.qa.opts[q.qa.a]);}
      else {say(p, '啊？好像不是这样吧', 3); toast(i < 0 ? '没来得及回答' : '答得不太对', '正确答案：' + q.qa.opts[q.qa.a]);}
      q = null; panel.style.display = 'none'; qT = 45 + Math.random() * 35;}

    const say = (p, txt, sec) => {p.b.userData.draw(txt); p.bT = sec;};
    const key = e => {
      if (ended || lesson?.done) return;
      if (e.code === 'Escape') {e.stopImmediatePropagation(); e.preventDefault(); end(true); return;}
      const m = /^(?:Digit|Numpad)([1-3])$/.exec(e.code);
      if (m && phase === 'pick') {e.stopImmediatePropagation(); e.preventDefault(); if (+m[1] <= 2) pickRoute(+m[1] === 1 ? 'short' : 'full'); return;}
      if (m && q) {e.stopImmediatePropagation(); e.preventDefault(); answer(+m[1] - 1); return;}
      if (e.code === 'KeyF' && !e.repeat) {
        if (phase === 'talk' && talkT < 6) {e.stopImmediatePropagation(); e.preventDefault(); talkDone(); return;}
        if (phase === 'walk' && !q && near()) {e.stopImmediatePropagation(); e.preventDefault(); talk();}
      }
    };
    addEventListener('keydown', key, true);
    const near = () => {const s = stops[si]; return s && Math.hypot(P.x - s.x, P.z - s.z) < 10 && (s.y==null||Math.abs(P.y-s.y)<2.9);};

    // 沿你走过的路往回量 d 米的那个点（游客就追这个点，所以跟着你绕巷子，不穿墙）
    function backAt(d) {let acc = Math.hypot(P.x - trail[trail.length - 1].x, P.z - trail[trail.length - 1].z), px = trail[trail.length - 1].x, pz = trail[trail.length - 1].z;
      if (acc >= d) {const f = d / acc; return [P.x + (px - P.x) * f, P.z + (pz - P.z) * f];}
      for (let i = trail.length - 2; i >= 0; i--) {const l = Math.hypot(trail[i].x - px, trail[i].z - pz); if (acc + l >= d) {const f = (d - acc) / (l || 1); return [px + (trail[i].x - px) * f, pz + (trail[i].z - pz) * f];} acc += l; px = trail[i].x; pz = trail[i].z;}
      return [px, pz];}
    const cam = new THREE.Vector3(), fw = new THREE.Vector3(), rt = new THREE.Vector3(), up = new THREE.Vector3();
    function frame(dt) {
      if (ended || lesson?.done) return; dt = Math.min(dt || 0, .1); t += dt;
      if (root.parent !== scene) scene.add(root);
      // 小旗：镜头偏右下，躲开右边那列 HUD
      const C = ctx.camera; if (C && ctx.getMode && ctx.getMode() === 'walk') {if (flag.parent !== scene) scene.add(flag); C.getWorldPosition(cam); C.getWorldDirection(fw); rt.crossVectors(fw, C.up).normalize(); up.crossVectors(rt, fw).normalize();
        flag.position.copy(cam).addScaledVector(fw, .75).addScaledVector(rt, .14).addScaledVector(up, -.34); flag.scale.setScalar(.7); flag.quaternion.copy(C.quaternion); flag.rotateZ(Math.sin(t * 2.2) * .06); flag.visible = true;} else flag.visible = false;
      if (phase === 'pick') return;
      if (stops[si]) beam.visible = Math.hypot(P.x - stops[si].x, P.z - stops[si].z) > 12;   // 走到跟前就收起光柱，不然镜头罩在黄柱子里
      const last = trail[trail.length - 1]; if (Math.hypot(P.x - last.x, P.z - last.z) > .5) {trail.push({x: P.x, z: P.z}); if (trail.length > 500) trail.shift();}
      // 游客
      const live = ppl.filter(p => !p.gone);
      live.forEach((p, i) => {const a = p.av.position; let tx, tz;
        if (phase === 'talk') {if (!p.ring) {const ang = P.yaw + (i - (live.length - 1) / 2) * 2.6 / Math.max(1, live.length - 1); let x = P.x + Math.sin(ang) * 2.8, z = P.z + Math.cos(ang) * 2.8;
          if (ctx.blocked(x, z, Y(x, z) + .5)) {x = P.x - Math.sin(ang) * 2.8; z = P.z - Math.cos(ang) * 2.8;} p.ring = [x, z];} [tx, tz] = p.ring;}   // 讲解：在你前面围成半圈（前面是墙就站到身后）
        else [tx, tz] = backAt(1.8 + i * 1.15);
        const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
        if (d > .25) {const sp = Math.min(4.6, Math.max(1.6, d * 1.4)), s = Math.min(d, sp * dt); a.x += dx / d * s; a.z += dz / d * s; p.av.rotation.y = Math.atan2(dx, dz);
          walkActor(p.av,s,dt);}
        else {if (phase === 'talk') p.av.rotation.y = Math.atan2(P.x - a.x, P.z - a.z); walkActor(p.av,0,dt);}
        a.y = floor(a.x,a.z);
        // 掉队、跟丢
        const lag = d > 10; if (lag && !p.lag) say(p, '等等我！', 2.5); p.lag = lag;
        const far = Math.hypot(P.x - a.x, P.z - a.z) > 45; p.farT = far ? p.farT + dt : 0;
        if (!lesson && p.farT > 10) {p.gone = true; root.remove(p.av); lost++; toast('有位游客跟丢了', '走慢一点，回头看看小旗后面的人');}
        if (p.bT > 0 && (p.bT -= dt) <= 0) p.b.userData.draw('');});
      // 走错路
      if (phase === 'walk' && stops[si]) {const d = Math.hypot(P.x - stops[si].x, P.z - stops[si].z); legBest = Math.min(legBest, d); if (d > legBest + 60) {wrong++; legBest = d; toast('好像走错路了', `往光柱那边走 · 下一站：${stops[si].n}`); const k = live[0]; if (k) say(k, '导游，是这边吗？', 3);}}
      // 讲解
      if (phase === 'talk') {talkT -= dt; if (talkT <= 0) talkDone(); show();}
      else if (q) {if (!lesson) q.t -= dt; if (q.t <= 0) answer(-1); else drawQ(); show();}
      else if (near()) {const s = stops[si]; show(`讲解 · ${s.n}`, `${si + 1} / ${stops.length} · +¥${s.pay}${live.some(p => p.lag) ? ' · 还有人没跟上' : ''}`);}
      else show();
      // 路上提问、闲聊
      if (phase === 'walk' && !q && si > 0) {qT -= dt; if (qT <= 0 && asked < (route === book.routes.full ? 5 : 3)) ask();}
      if (!j.role && phase === 'walk' && CH && (chatT -= dt) <= 0) {chatT = 14 + Math.random() * 10; const k = live.filter(p => p.bT <= 0); if (k.length) say(k[Math.floor(Math.random() * k.length)], (Math.random() < .7 ? CH.gulangyu : CH.any)[Math.floor(Math.random() * (Math.random() < .7 ? CH.gulangyu : CH.any).length)] || '', 3);}
      if (lesson) {
        const n = q && q.ord.indexOf(q.qa.a);
        if (q) lesson.hint('按 ' + (n+1) + ' 回答游客：' + q.qa.opts[q.qa.a],panel.querySelectorAll('kbd')[n],'ask');
        else if (phase === 'talk') lesson.hint('读完讲解，稍等游客提问',panel);
        else lesson.hint('在码头按 F 开始讲解',pr);
      }
      if (hud) hud.set({rows: rows()});
      if (!live.length) {toast('团都走散了', '一个游客都没跟上，今天先收团吧'); end(true);}
    }
    (ctx.onFrame = ctx.onFrame || []).push(frame);
    if (lesson) lesson.stop = () => end(true);
    function end(quit) {if (ended) return; ended = true;
      ctx.onFrame = (ctx.onFrame || []).filter(f => f !== frame); removeEventListener('keydown', key, true); panel.remove(); pr.remove(); if (hud) hud.close(); scene.remove(root); scene.remove(flag); ctx.mapMarks = [];
      if (lesson) return;
      const full = route === book.routes.full, all = !!route && served >= stops.length, bonus = all && !lost ? (full ? 15 : 10) : 0;
      const stars = !route ? 1 : all && !lost && wrong === 0 && right >= asked - 1 ? 3 : all && lost <= 1 && wrong <= 2 ? 2 : 1;
      if (all&&!j.role) ctx.emit && ctx.emit('job_tour_done', full ? 'full' : 'short');
      done({served, perAmt: earned, tips, bonus, stars, quit: quit || !all});}
  };
  return W.B.tour;
}

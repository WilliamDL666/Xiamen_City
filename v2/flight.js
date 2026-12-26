// ---------- 坐飞机：高崎机场观光航班（玩法设计 2026-12-05，总策划第三期第 3 批 ④）----------
// 客机：生图建模 v2/airliner.js 的 ctx.airliner（play('park' | 'taxi_out' | 'takeoff' | 'land' | 'taxi_in') → Promise，pos，root，rate）
// 机场：地编 airport.js 的 ctx.places.airport（checkin 值机柜台、security 安检口、gates 登机口（door 廊桥头）、stands、runway、frame）
// 文案：v2/data/content/shows.json 的 flight（checkin 值机、cabin 各段广播、guide 飞过景点时的介绍）
// 流程：值机、安检 → 自行沿廊桥走入客舱 → 在随机分配座位旁按 F 坐下。
// 推出、滑行、起飞、绕岛、降落期间保持第一人称客舱视角；鼠标转头，Esc 跳到降落。
// 回到机位且廊桥接好后按 F 起身，自行从前门走回登机口。
// 镜头取自 seat() 的座位眼睛位置，并继承机身俯仰、转弯侧倾；没有屏幕假窗框。
// 事件：flight_tour（坐完一班）、flight_night（夜里坐完）→ achv.js。对外 ctx.flight = {busy(), state()}
export async function makeFlight(ctx) {
  if (/[?&]oldflight(?:&|$)/.test(location.search)) return (await import('./flight_legacy.js?v=1012')).makeFlight(ctx);
  const {THREE} = ctx, PI = Math.PI, TAU = PI * 2;
  const TX = await fetch('./data/content/shows.json?v=1012').then(r => r.json()).then(j => j.flight).catch(() => null) || {};
  const pick = a => {a = (a || []).filter(s => !/六百八/.test(s)); return a.length ? a[Math.floor(Math.random() * a.length)] : '';};   // 外包写的「六百八」和定价对不上，不用那句
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const emit = (e, v) => {try {ctx.emit && ctx.emit(e, v);} catch (err) {}};
  const mday = () => {const G = ctx.game; return G && G.clock ? ((G.clock() % 1440) + 1440) % 1440 : 720;};
  const PRICE = 480, OPEN = [360, 1320];
  const AP = () => ctx.places && ctx.places.airport;
  const LS = 'xm.flight', S = (() => {try {return Object.assign({ticket: 0, sec: 0, flights: 0}, JSON.parse(localStorage.getItem(LS)) || {});} catch (e) {return {ticket: 0, sec: 0, flights: 0};}})();
  const save = () => {try {localStorage.setItem(LS, JSON.stringify(S));} catch (e) {}};

  // 票面航站楼与托运标签一同存档。先前版本的有效登机牌默认在 T3 办理。
  if(!Array.isArray(S.claims))S.claims=[];
  if(S.hub!=='T4')S.hub='T3';
  const hub=()=>AP()?.hubs?.[S.hub];
  const bagFor=id=>S.claims.find(b=>b.hub===id);
  const guide=(d)=>{if(!d)return;
    if(S.sec)nav(d.gate,'二层 · '+d.gate.n,'通过安检后沿蓝色灯带直达二层候机厅');
    else if(S.ticket)nav(d.security,d.id+' 国内安检','二层安检 · 可先到值机岛旁托运');
    else nav(d.check,d.id+' 国内值机','上二层值机，领取登机牌');
  };

  // ---- 界面：F 提示、顶上一行广播 / 介绍、坐着时收起工具栏 ----
  const pr = document.createElement('div'); pr.className = 'panel xprompt xflightprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let prK = '';
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  {const st = document.createElement('style'); st.textContent = 'body.xflight #bar,body.xflight #help,body.xflight #where,body.xflight #xent,body.xflight #qarrow,body.xflight .xprompt:not(.xflightprompt),body.xflight #gst,body.xflight #qtrack,body.xflight #rcard{opacity:0!important;pointer-events:none!important;transition:opacity .3s}'; document.head.appendChild(st);}
  const top = document.createElement('div');
  top.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:30;max-width:min(600px,86vw);padding:10px 20px;border-radius:16px;background:rgba(255,250,240,.94);font:bold 17px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 8px 24px rgba(0,0,0,.18);text-align:center;display:none;transition:opacity .4s';
  document.body.appendChild(top);
  let topT = 0;
  const say = (t, sub = '', sec = 6) => {if (!t) return; top.innerHTML = t + (sub ? `<div style="font:13px 'Microsoft YaHei',sans-serif;color:#8a6a50;margin-top:2px">${sub}</div>` : ''); top.style.display = 'block'; top.style.opacity = '1'; topT = sec;};
  const nav = (p, n, d) => {const Q = ctx.quests; if (Q && Q.navTo) Q.navTo(p ? {x: p.x, z: p.z, n, d, r: 1.5} : null);};

  // ---- 景点位置（绕岛的航线和 guide 都用）----
  const spotAt = re => {const s = (ctx.spots || []).find(q => re.test(q.name)); return s ? [s.x, s.z] : null;};
  function marks() {
    const T = ctx.towerA, tw = T && T.L2W ? T.L2W(0, 0) : null, H = ctx.haicangBridge;
    let hc = null; if (H && H.root) {const b = new THREE.Box3().setFromObject(H.root), v = b.getCenter(new THREE.Vector3()); hc = [v.x, v.z];}
    return [['haicang_bridge', hc || spotAt(/海沧大桥/)], ['gulangyu', spotAt(/^日光岩$|^鼓浪屿$/)], ['twin_towers', tw ? (Array.isArray(tw) ? tw : [tw.x, tw.z]) : spotAt(/双子塔/)],
      ['yanwu_bridge', spotAt(/^演武大桥$|演武大桥/)], ['huandao', spotAt(/曾厝垵 · 大门|^曾厝垵|胡里山/)]].filter(m => m[1]);
  }

  // ---- 绕岛航线：起飞收尾点 → 各景点（往岛外推 350 米，从海上看）→ 23 号跑道东北头进近点（高 168 米，机头朝西南）----
  function route(p0, yaw0) {
    const A = AP(), F = A.frame, [rx, rz] = F.r, O = F.O, RL = (x, z) => (x - O[0]) * rx + (z - O[1]) * rz;
    const rTD = RL(A.runway.b.x, A.runway.b.z) - 90, ap = r => [O[0] + rx * r, O[1] + rz * r], [ax, az] = ap(rTD + 3200), [bx, bz] = ap(rTD + 3800);
    const M = marks(), cx = M.reduce((s, m) => s + m[1][0], 0) / (M.length || 1), cz = M.reduce((s, m) => s + m[1][1], 0) / (M.length || 1);
    // 起飞收尾时机头朝东北、已经在地图北边外面：先往右（朝岛这边）掉头，再沿北岸往西去海沧大桥
    const fx = Math.sin(yaw0), fz = Math.cos(yaw0), px = -fz, pz = fx, sd = ((cx - p0.x) * px + (cz - p0.z) * pz) >= 0 ? 1 : -1;   // p：朝岛的那一侧
    const pts = [new THREE.Vector3(p0.x, p0.y, p0.z), new THREE.Vector3(p0.x + fx * 900 + px * sd * 900, p0.y + 60, p0.z + fz * 900 + pz * sd * 900), new THREE.Vector3(p0.x + px * sd * 2200, 560, p0.z + pz * sd * 2200)];
    for (const [, [x, z]] of M) {const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1; pts.push(new THREE.Vector3(x + dx / l * 350, 600, z + dz / l * 350));}
    pts.push(new THREE.Vector3(bx, 240, bz), new THREE.Vector3(ax, A.runway.a.y + 168, az));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', .5); curve.arcLengthDivisions = 2000;
    return {curve, L: curve.getLength(), M};
  }

  // ---- 自己登机、入座、在客舱里飞行 ----
  let F = null, serial = 0;
  const busy = () => !!F, alive = g => F && F.gen === g;
  const delta = a => Math.atan2(Math.sin(a), Math.cos(a));
  const v3 = new THREE.Vector3(), lookQ = new THREE.Quaternion(), lookE = new THREE.Euler(0, 0, 0, 'YXZ');
  const assigned = () => F && ctx.airliner.seat(F.row, F.col);
  const localPlayer = () => {const P = ctx.__P, R = ctx.airliner.root; R.updateMatrixWorld(true); return R.worldToLocal(new THREE.Vector3(P.x, P.y, P.z));};
  const atSeat = () => {const p = localPlayer(), s = assigned(); return s && Math.abs(p.x) < .43 && Math.abs(p.z - s.local.z) < .55 && Math.abs(p.y - ctx.airliner.cabinLayout.FL) < .4;};
  function hold(P) {if (!F || !F.seated) return;
    F.offY = Math.max(-PI * .85, Math.min(PI * .85, F.offY + delta(P.yaw - F.lastY)));
    F.offP = Math.max(-1.05, Math.min(.85, F.offP + P.pitch - F.lastP)); syncSeat(false);
  }
  // 飞机本帧移动后再同步座位和相机，避免抖动或在起飞转弯时落在机身外。
  function syncSeat(camera = true) {if (!F || !F.seated) return; const AL = ctx.airliner, P = ctx.__P, s = assigned(); if (!s) return;
    Object.assign(P, {x: s.eye.x, y: s.eye.y - 1.62, z: s.eye.z, yaw: AL.pos.yaw + F.offY, pitch: F.offP, air: false, vy: 0, jT: 0});
    F.lastY = P.yaw; F.lastP = P.pitch;
    if (camera) {ctx.camera.position.set(s.eye.x, s.eye.y, s.eye.z); lookQ.setFromEuler(lookE.set(F.offP, PI + F.offY, 0)); ctx.camera.quaternion.copy(AL.root.quaternion).multiply(lookQ);}
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const readyBridge = () => {const J = AP().jetbridges, b = J && J.bridges.find(b => b.k === F.gate.stand); return b && b.e > .99 && J.parkedStand() === F.gate.stand;};
  function board(gate) {
    const AL = ctx.airliner; if (!AL || !gate || !gate.door) {toast('飞机还没到', '稍后再来'); return;}
    if(gate.hub&&gate.hub!==S.hub){say('请核对航站楼',S.hub+' 办理的机票，请到 '+S.hub+' 登机');guide(hub());return;}
    S.ticket = 0; S.sec = 0; save(); nav(null); show();
    const layout=AL.cabinLayout;
    const row=2+Math.floor(Math.random()*(layout.ROWS-1)), col=layout.cols[Math.floor(Math.random()*layout.cols.length)];
    F = {phase: 'board', gen: ++serial, row, col, seated: false, offY: 0, offP: 0, seen: {}, night: mday() >= 1140 || mday() < 330, gate};
    AL.setPassengerSeat(row, col); AL.play('park', {stand: gate.stand}); AL.rate = 1;
    // 确保更新顺序是客机移动 → 绕岛航线 → 座位相机。
    ctx.onFrame = ctx.onFrame.filter(f => f !== flightTick); ctx.onFrame.push(flightTick);
    (ctx.onWalk = ctx.onWalk || []).push(hold);
    say(`登机牌：${row} 排 ${col} 座`, '自己沿廊桥进入客舱 · 走到座位旁按 F 坐下', 12);
  }
  async function sit() {if (!F || F.phase !== 'board' || !readyBridge() || !atSeat()) return;
    const g = F.gen, AL = ctx.airliner; F.seated = true; F.phase = 'seat'; F.offY = F.offP = 0; F.lastY = ctx.__P.yaw; F.lastP = ctx.__P.pitch;
    AL.setOnboard(true); document.body.classList.add('xflight'); show(); syncSeat();
    say(`${F.row} 排 ${F.col} 座 · 已系好安全带`, '鼠标转头看客舱和窗外 · Esc 跳到降落'); await wait(3000); if (!alive(g) || F.phase !== 'seat') return;
    F.phase = 'taxi_out'; AL.rate = F.gate.hub==='T4'?5:3; say('拖车推出，准备滑行', '请保持就座');
    await AL.play('taxi_out', {stand: F.gate.stand}); if (!alive(g) || F.phase !== 'taxi_out') return;
    F.phase = 'takeoff'; AL.rate = 1; say('飞机正在起飞，请坐好', '你仍坐在自己的客舱座位上');
    await AL.play('takeoff'); if (!alive(g) || F.phase !== 'takeoff') return;
    const p = AL.pos, R = route(p, p.yaw); AL.root.visible = true;
    F.phase = 'circuit'; F.circuit = {R, s: 0, v: R.L / 210, last: null}; say(pick(TX.cabin && TX.cabin.cruise) || '绕厦门岛一圈', '转头看看舷窗外的厦门');
  }
  async function land(g) {if (!alive(g) || ['land', 'taxi_in', 'arrived', 'off'].includes(F.phase)) return; const AL = ctx.airliner;
    F.phase = 'land'; F.circuit = null; AL.rate = 1; AL.root.visible = true;
    say('飞机开始下降，请系好安全带', '23 号跑道进近'); await AL.play('land'); if (!alive(g) || F.phase !== 'land') return;
    F.phase = 'taxi_in'; say('已经落地，滑回机位', '停稳后才可起身'); AL.rate = F.gate.hub==='T4'?5:3;
    await AL.play('taxi_in', {stand: F.gate.stand}); if (!alive(g) || F.phase !== 'taxi_in') return;
    AL.rate = 1; F.phase = 'arrived'; say('飞机已停稳', '等待廊桥对接后，按 F 起身，再从前门下机', 12);
  }
  function standUp() {if (!F || F.phase !== 'arrived' || !readyBridge()) return; const s = assigned(), AL = ctx.airliner, P = ctx.__P;
    v3.set(0, AL.cabinLayout.FL, s.local.z); AL.root.localToWorld(v3); F.seated = false; F.phase = 'off'; AL.setOnboard(null); document.body.classList.remove('xflight');
    Object.assign(P, {x: v3.x, y: v3.y, z: v3.z, yaw: AL.pos.yaw, pitch: 0, air: false, vy: 0}); say('请从前门下机', '自己沿过道、廊桥走回登机口', 12);
  }
  function finish(done) {const f = F; if (!f) return; F = null; ctx.airliner.setOnboard(null); ctx.airliner.setPassengerSeat(null); ctx.airliner.rate = 1;
    ctx.onWalk = (ctx.onWalk || []).filter(h => h !== hold); document.body.classList.remove('xflight'); show();
    if(done){
      S.flights++;
      const d=hub();
      if(S.bag&&d)S.claims.push({hub:S.hub,tag:S.bag,flight:S.flights});
      const luggage=S.bag;S.bag=null;save();
      emit('flight_tour', S.flights); if (f.night) emit('flight_night', 1);
      if(d){
        nav(f.gate.arrivals,'国内到达 · 下楼','沿绿色楼梯下至一层取行李');
        arrival=d;returnStair=f.gate.landing;
        say('欢迎回到厦门 · 第 '+S.flights+' 次',luggage?'沿国内到达指示前行，凭 '+luggage+' 领取行李':'无托运行李，请沿国内到达前往接机厅');
      }else say('欢迎回到厦门', '观光航班 · 第 '+S.flights+' 次');
    }
    else {S.ticket = 1; S.sec = 1; save(); say('已取消登机', '登机牌保留，可回到登机口再次登机');}
  }
  addEventListener('keydown', e => {if (!F) return;
    if (e.code === 'Escape') {e.stopImmediatePropagation(); e.preventDefault(); if (F.phase === 'board') finish(false); else if (F.seated) land(F.gen); return;}
    if (e.code === 'KeyF') {e.stopImmediatePropagation(); e.preventDefault(); if (e.repeat) return; if (F.phase === 'board') sit(); else if (F.phase === 'arrived') standUp(); return;}
    if (F.seated && /^(Key[WASDVHGMJYCE]|Arrow.*|Space|Shift.*|Tab|Digit[1-4])$/.test(e.code)) {e.stopImmediatePropagation(); e.preventDefault();}
  }, true);
  function flightTick(dt) {
    dt = Math.min(dt || 0, .1);
    if (topT > 0) {topT -= dt; if (topT <= .4) top.style.opacity = '0'; if (topT <= 0) top.style.display = 'none';}
    if (!F) return; const AL = ctx.airliner;
    if (F.phase === 'board') {if (atSeat()) show(`坐到 ${F.row} 排 ${F.col} 座`, readyBridge() ? '按 F 坐下并系好安全带' : '廊桥正在对接，请稍候'); else show(`登机牌：${F.row} 排 ${F.col} 座`, '沿廊桥进客舱，在过道里找到自己的座位');}
    if (F.phase === 'arrived') show('飞机已停稳', readyBridge() ? '按 F 起身，自行下机' : '廊桥正在对接，请保持就座');
    if (F.phase === 'off') {const p = ctx.__P, gt = F.gate; if (Math.hypot(p.x - gt.x, p.z - gt.z) < 2.5 && Math.abs(p.y - gt.y) < 1) {finish(true); return;}}
    const C = F.circuit;
    if (C && F.phase === 'circuit') {
      C.s += C.v * dt; const u = Math.min(1, C.s / C.R.L), R = AL.root, c = C.R.curve, p = c.getPointAt(u), t = c.getTangentAt(u);
      const yaw = Math.atan2(t.x, t.z), pitch = Math.asin(Math.max(-1, Math.min(1, t.y)));
      const dyaw = C.last == null ? 0 : delta(yaw - C.last); C.last = yaw; C.bank = (C.bank || 0) * .9 + Math.max(-.5, Math.min(.5, -dyaw / Math.max(dt, .001) * 2.2)) * .1;
      R.position.copy(p); R.rotation.set(-pitch, yaw, C.bank, 'YXZ'); R.visible = true;
      Object.assign(AL.pos, {x: p.x, y: p.y, z: p.z, yaw, pitch});
      for (const [k, [x, z]] of C.R.M) if (!F.seen[k] && Math.hypot(x - p.x, z - p.z) < 1400) {F.seen[k] = true; const L = (TX.guide || {})[k]; if (L) say(pick(L), '', 7); break;}
      if (u >= 1) land(F.gen);
    }
    if (F && F.seated) syncSeat();
  }
  (ctx.onFrame = ctx.onFrame || []).push(flightTick);

  // ---- 走近值机柜台 / 安检口 / 登机口按 F ----
  let near = null, arrival=null, returnStair=null;
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || F || !near || !(ctx.getMode && ctx.getMode() === 'walk')) return;
    e.stopImmediatePropagation(); e.preventDefault(); const A = AP(), m = mday();
    if(near.k==='service'){
      const {key,hub:id}=near.point,d=A.hubs?.[id];
      if(key==='dining'){
        const choices=[['沙茶面',25,35,'scm'],['花生汤',8,14,'gaoqi4_1'],['奶茶',15,12,'tea'],['手冲咖啡',16,10,'gaoqi4_2']];
        return ctx.tablePlay.menu('高崎 '+id+' · 候机餐桌',
          choices.map(([n,p,st,id])=>({n,p,st,id,cd:3,mins:5})),{seat:near.point.seat})
      }
      if(key==='water'){
        const result=ctx.game?.consume?.({n:'机场饮用水',st:4,cd:10,where:'高崎 '+id});
        say('自助饮水',result?.ok?'已接一杯水 · 体力 +'+result.gain:result?.msg||'请稍后再来');return;
      }
      if(key==='rest'){
        const result=ctx.game?.consume?.({n:'候机休息',st:12,mins:15,where:'高崎 '+id});
        if(result?.ok)say('休息了 15 分钟','体力 +'+result.gain+' · 请留意登机时间');
        return;
      }
      if(key==='cart'&&d&&ctx.atlas?.menu){
        const stop=near.point;
        ctx.atlas.menu('候机区电瓶车',id+' · 免费接驳',d.carts.filter(s=>s!==stop).map(target=>[target.stop,()=>{
          ctx.teleport(target.x,target.z,target.yaw);
          near=null;show();say('已到达 '+target.stop,id+' · 免费接驳');
        }]));
        return;
      }
      if(key==='shuttle'){
        const to=id==='T3'?A.hubs.T4:A.hubs.T3;
        ctx.teleport(to.door.x,to.door.z,to.door.yaw);
        say('已到达 '+to.id+' 航站楼','免费摆渡车 · 二层出发，一层到达');
        near=null;show();return;
      }else if(key==='drop'){
        if(!S.ticket||S.hub!==id){say('请先在 '+id+' 值机','办理后可免费托运一件行李');return;}
        if(S.sec){say('已经过安检','请携带随身行李登机');return;}
        if(!S.bag){S.bag='XM'+(1001+S.flights);save();}
        say('托运完成 · '+S.bag,'返程在 '+id+' 一层行李提取区领取');guide(d);
      }else if(key==='claim'){
        const item=bagFor(id);
        if(!item){say('本转盘暂无您的行李',S.bag?'起飞前已办托运，返程后领取':'未托运可直接前往接机厅');return;}
        S.claims.splice(S.claims.indexOf(item),1);save();arrival=null;
        say('行李已取回 · '+item.tag,'欢迎抵厦，请前往接机厅');nav(d.exit,'接机厅 · 出口','机场巴士与停车场');
      }else if(key==='ground'){
        const item=bagFor(id);
        if(item){nav(d.claim,'行李提取','核对行李牌');say('行李仍在转盘',item.tag+' · '+id+' 一层');}
        else{nav(d.exit,'到达出口','楼前可乘航站楼摆渡车');say('接机厅 · '+id,'前往门外乘车，可坐免费摆渡车换楼');}
      }else if(key==='exhibit'){
        say('从老航站楼到西指廊','这里保留了民航机身展陈和闽南古厝的记忆。');
      }else if(key==='gift'){
        if(!ctx.atlas?.menu){say('鹭岛伴手礼','凤梨酥、馅饼和闽南茶礼 · 旅行纪念展柜');return;}
        ctx.atlas.menu('鹭岛伴手礼','高崎机场 · '+id+'  /  购买后放入背包',[
          ['厦门馅饼',18,16,'xmn_pie'],['凤梨酥',26,19,'xmn_pineapple'],['闽南茶礼',48,8,'xmn_tea']
        ].map(([n,p,st,item])=>[n+'  ¥'+p,()=>{
          const result=ctx.game?.consume?.({n,p,st,id:item,kind:'bag',where:'高崎 '+id});
          toast(n,result?.ok?'已放入背包':result?.msg||'暂未购买');
        }]));
      }else if(d&&ctx.atlas?.menu&&(key==='tea'||key==='scm')){
        const menu=key==='scm'?[['沙茶面',25,35,'scm'],['花生汤',8,14,'gaoqi4_1']]:[['奶茶',15,12,'tea'],['手冲咖啡',16,10,'gaoqi4_2']];
        if(ctx.tablePlay)return ctx.tablePlay.menu(near.point.action,menu.map(([n,p,st,id])=>({n,p,st,id,cd:3})),{desc:'高崎机场 · '+id});
        ctx.atlas.menu(near.point.action,'高崎机场 · '+id,menu.map(([n,p,st,foodID])=>[n+'  ¥'+p,()=>{
          const result=ctx.game?.consume?.({n,p,st,id:foodID,kind:'food',where:'高崎 '+id,cd:3});
          toast(n,result?.ok?'用餐完成 · 体力 +'+result.gain:result?.msg||'暂未购买');
        }]));
      }else if(key==='depart'){
        if(d){guide(S.ticket?hub():d);say('环岛观光 · '+(S.ticket?S.hub:id),S.sec?'请在二层前往 '+hub().gate.n:S.ticket?'二层国内安检'+(S.bag?' · 行李牌 '+S.bag:' · 可选托运'):'请到二层人工柜台或自助机值机');return;}
        const next=S.sec?A.gates[0]:S.ticket?A.security[1]:A.checkin[0];
        const target=S.sec?'1 号登机口':S.ticket?'国内安检':'A 岛值机柜台';
        nav(next,target,'厦门环岛观光');
        say('鹭岛观光  ·  '+(S.sec?'请登机':S.ticket?'已值机':'未购票'),'已指引至'+target+'  ·  06:00 – 22:00');
      }else if(key==='declare'||key==='info'){
        say(key==='declare'?'海关申报咨询':'国际出发问询','海关 → 国际值机 → 边检 → 安检。环岛观光请走国内通道。');
      }else{
        const food=key==='scm'?{id:key,n:'沙茶面',st:35,p:25}:{id:key,n:'奶茶',st:12,p:15};
        if(ctx.tablePlay)return ctx.tablePlay.eat({...food,where:'高崎 '+(id||'T3'),cd:3});
        const result=ctx.game?.consume?.({...food,kind:'food',where:'高崎 '+(id||'T3'),cd:3});
        if(result?.ok)say(food.n+'  ·  ¥'+food.p,'已用餐  ·  体力 +'+result.gain);
        else toast('暂未购买',result?.msg||'请稍后再试');
      }
      return;
    }
    if (near.k === 'checkin') {
      if (m < OPEN[0] || m >= OPEN[1]) {toast('观光航班停了', '06:00 – 22:00 起飞'); return;}
      if(S.ticket){toast('登机牌已经有了',S.hub+' · '+(S.sec?'请前往登机口':'请前往安检'));guide(hub());return;}
      const W = ctx.wallet; if (!W || !W.spend(PRICE, '观光航班机票')) {toast('钱不够', `一张票 ¥${PRICE}，手里只有 ¥${W ? W.money : 0}`); return;}
      S.hub=near.hub||'T3';S.ticket=1;S.sec=0;S.bag=null;arrival=null;returnStair=null;save();
      say(S.hub+' · 登机牌拿好',hub()?'¥480 · 可到值机岛旁托运，随后前往国内安检':'观光航班 · 下一步安检');
      if (ctx.idcard) ctx.idcard.present('值机 · 高崎机场观光航班');   // 单机一期：值机出示鹭岛居民证（idcard.js）
      if(hub()){
        guide(hub());
        // 在值机时安排本楼廊桥，避免旅客走到空机位才看到客机。
        if(ctx.airliner?.seg?.()==='park')ctx.airliner.play('park',{stand:hub().gate.stand});
        return;
      }
      const sc = A.security[1] || A.security[0]; nav(sc, '安检', '过了安检去 1 号登机口');
    } else if (near.k === 'security') {
      if (!S.ticket) {toast('先值机', '值机柜台在进门那两排'); return;}
      if(hub()){
        if(near.hub!==S.hub){say('请核对航站楼',S.hub+' 机票请在本楼安检');guide(hub());return;}
        S.sec=1;save();guide(hub());
        say('安检通过 · '+S.hub,'请留在二层，按指示前往 '+hub().gate.n,6);return;
      }
      if (S.sec) {toast('已经过了安检', '去 1 号登机口'); return;}
      S.sec = 1; save(); say('安检通过', '手机、钥匙放篮子里了 · 下一步：1 号登机口', 4);
      const gt = A.gates.find(g => g.bridge) || A.gates[0]; nav(gt, gt.n, '登机口按 F，顺着廊桥上飞机');
    } else if (near.k === 'gate') {
      if (!S.ticket || !S.sec) {toast(S.ticket ? '先过安检' : '先值机买票', S.ticket ? '安检口在大厅中间' : `值机柜台 · 观光航班 ¥${PRICE}`); return;}
      board(near.gate);
    }
  }, true);
  let look = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    look -= dt || 0; if (look > 0) return; look = .2;
    const A = AP(), P = ctx.__P; near = null;
    if (F || !A || !P || !(ctx.getMode && ctx.getMode() === 'walk')) {if (!F) show(); return;}
    const T = A.terminal && A.terminal.center; if (T && Math.hypot(P.x-T.x,P.z-T.z)>520 && (!A.t4||Math.hypot(P.x-A.t4.door.x,P.z-A.t4.door.z)>520)) {show(); return;}
    const close = (p, r) => p && Math.hypot(P.x - p.x, P.z - p.z) < r && Math.abs(P.y - p.y) < 2;
    if(arrival&&close(arrival.arrive,5)){
      const bag=bagFor(arrival.id);
      if(bag)nav(arrival.claim,'行李提取 · '+bag.tag,'走到转盘前核对行李牌');
      else nav(arrival.exit,'接机厅 · 出口','机场巴士与停车场');
      arrival=null;
    }
    if(returnStair&&arrival&&close(returnStair,5)){
      returnStair=null;nav(arrival.arrive,'一层 · 国内到达','按绿色指示牌前往行李转盘');
    }
    const svc=A.services?.near(P);
    const desk=svc?.key==='self'?svc:A.checkin?.find(p=>close(p,1.8));
    const security=A.security?.find(p=>close(p,2.2));
    if(svc&&svc.key!=='self'){near={k:'service',point:svc};show(svc.action,svc.detail);return;}
    if(desk){near={k:'checkin',hub:desk.hub}; show(S.ticket ? '登机牌已经有了' : `买观光航班机票 · ¥${PRICE}`, S.ticket ? '去安检' : '绕厦门岛飞一圈 · 06:00 – 22:00');}
    else if(security){near={k:'security',hub:security.hub}; show('过安检', S.ticket ? (S.sec ? '已经过了' : '把包放上传送带') : '先去值机');}
    else if ((A.gates || []).some(g => g.bridge && close(g, 2.2))) {near = {k: 'gate', gate: A.gates.find(g => g.bridge && close(g, 2.2))}; show('登机 · 观光航班', S.ticket && S.sec ? '顺着廊桥上飞机' : S.ticket ? '先过安检' : '先去值机买票');}
    else show();
  });
  setTimeout(() => {const A = AP(); if (!A || !ctx.spots || !A.checkin || !A.checkin.length) return; const n = '高崎机场 · 值机柜台', c = A.hubs?.T3.entry||A.checkin[0];
    if (!ctx.spots.some(s => s.name === n)) ctx.spots.push({name: n, sub: '观光航班 · 值机买票、安检、登机', x: c.x, z: c.z, yaw: c.yaw});}, 5000);
  return ctx.flight = {busy, state: () => ({ticket: S.ticket, sec: S.sec, flights: S.flights, hub:S.hub,bag:S.bag||null,claim:S.claims[0]?.hub,hasT3:!!bagFor('T3'),hasT4:!!bagFor('T4'), phase: F && F.phase, seat: F ? {row: F.row, col: F.col} : null, seated: !!(F && F.seated)})};
}

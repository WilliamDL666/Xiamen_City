// ---------- 烟花、无人机秀排期 + 昼夜跟游戏时钟走（玩法设计 2026-12-05，总策划第三期第 3 批 ⑧）----------
// 表演本身：外包 36 的 v2/skyshow.js（makeSkyShow → playFireworks / playDrones / stop / update / playing / onEnd；stop() 不回调 onEnd）
// 节目单：v2/data/content/shows.json 的 fireworks、drones（when 写成「周五、周六 20:30」「除夕、初一 21:00」这种）、crowd（before / wow / after）
// 观赏点：地编 showspots.js 的 ctx.places.seaworld.fireworksView、ctx.places.lujiang.droneView = {n, seats, stand: {x, z, y, r}, cam: {x, y, z, lx, ly, lz}, show: {x, y, z, w}, face}
//
// ① 昼夜：游戏原来的天色是手动档（day / dusk / night，按钮、睡觉、邮轮才换），时钟走到晚上天还是亮的。
//    这里看游戏时钟：05:30–17:00 白天、17:00–19:00 黄昏、19:00–05:30 夜里，跨过分界那一刻切一次（中间手动换的不去改；沙盘模式不动）。
// ② 日历：游戏第 0 天 = 2026 年 12 月 4 日星期五，往后按天数推星期和日期（ctx.calendar）。节日场按日期表（除夕、初一、中秋、国庆、12 月 31 日），节日当天放节日场、不放平常场。
// ③ 到点就放：在哪都会放（远处也看得到）；开场前 60 分钟（游戏时间，真 1 分钟）手机提醒一次。观赏点开场前 60 分钟到散场后 20 分钟有一群路人坐台阶、站岸边，头顶偶尔冒一句 crowd 里的话。
// ④ 到观赏点按 F 坐下：坐到最近的空台阶，镜头切到观赏点的 cam（鼠标可以转头），Esc 站起来。去玩里「看烟花 / 看无人机秀」直达台阶。
// 事件：show_watch {kind: 'fireworks' | 'drones', id}（在现场看完一场）→ achv.js。对外 ctx.showtime = {next(kind), calendar, playing(), sky}
import {makeSkyShow} from './skyshow.js?v=1012';
import {nightExtras} from './sky_petals.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';

export async function makeShowTime(ctx) {
  const {THREE, scene} = ctx, PI = Math.PI;
  const DATA = await fetch('./data/content/shows.json?v=1012').then(r => r.json()).catch(() => null) || {};
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const emit = (e, v) => {try {ctx.emit && ctx.emit(e, v);} catch (err) {}};
  const clock = () => ctx.game && ctx.game.clock ? ctx.game.clock() : 0, mday = () => ((clock() % 1440) + 1440) % 1440, dayN = () => Math.floor(clock() / 1440);
  const pick = a => a && a.length ? a[Math.floor(Math.random() * a.length)] : '';
  const hm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.round(m) % 60).padStart(2, '0')}`;

  // =================== ① 昼夜跟着时钟 ===================
  const phase = m => m >= 330 && m < 420 && !/[?&]oldlook/.test(location.search) ? 'dawn' : m >= 330 && m < 1020 ? 'day' : m >= 1020 && m < 1140 ? 'dusk' : 'night';   // 地编 景色第 4 项：05:30–07:00 日出
  let lastPh = null;
  // 时钟坏了（NaN）不动天色；只在跨过分界那一刻换一次，中间手动换的不去改
  function syncTod(force) {if(ctx.bay?.lightMinutes!=null)return;if (!isFinite(clock())) return; const ph = phase(mday()); if (ph === lastPh && !force) return; lastPh = ph;
    const cur = ctx.getTod && ctx.getTod(); if (!ctx.setTod || cur === 'sand' || cur === ph) return;
    const CR = ctx.cruiseRide; try {if (CR && CR.state && CR.state().onboard) return;} catch (e) {}   // 邮轮上它自己管天色
    ctx.setTod(ph);}
  setTimeout(() => syncTod(true), 3000);

  // =================== ② 日历 ===================
  const EPOCH = Date.UTC(2026, 11, 4), WD = ['日', '一', '二', '三', '四', '五', '六'];
  const dateOf = d => {const t = new Date(EPOCH + d * 864e5); return {y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), w: t.getUTCDay()};};
  const iso = o => `${o.y}-${String(o.m).padStart(2, '0')}-${String(o.d).padStart(2, '0')}`;
  // 农历节日（先写死 2027、2028 两年）；公历节日按月日
  const LUNAR = {'2027-02-05': '除夕', '2027-02-06': '初一', '2028-01-25': '除夕', '2028-01-26': '初一', '2027-09-15': '中秋', '2028-10-03': '中秋'};
  const holiday = o => LUNAR[iso(o)] || (o.m === 10 && o.d === 1 ? '国庆' : o.m === 12 && o.d === 31 ? '跨年' : null);
  const calendar = {date: (d = dayN()) => dateOf(d), weekday: (d = dayN()) => dateOf(d).w, holiday: (d = dayN()) => holiday(dateOf(d)),
    text: (d = dayN()) => {const o = dateOf(d), h = holiday(o); return `${o.m} 月 ${o.d} 日 周${WD[o.w]}${h ? ' · ' + h : ''}`;}};
  ctx.calendar = calendar;
  // 节目什么时候放：when 字符串 → (日期对象) → 开场分钟 | null
  const WMAP = {一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 0, 天: 0};
  function rule(when) {const tm = /(\d{1,2}):(\d{2})/.exec(when || ''); if (!tm) return () => null; const at = +tm[1] * 60 + +tm[2];
    const wk = [...(when.match(/周([一二三四五六日天])/g) || [])].map(s => WMAP[s[1]]), hol = ['除夕', '初一', '中秋', '国庆', '跨年', '春节'].filter(h => when.includes(h) || (h === '国庆' && /十月一日|10 月 1 日/.test(when)) || (h === '跨年' && /12 月 31 日/.test(when)));
    return o => {const h = holiday(o); if (hol.length) return h && (hol.includes(h) || (hol.includes('春节') && (h === '除夕' || h === '初一'))) ? at : null; return wk.includes(o.w) && !h ? at : null;};}
  const VENUE = {seaworld: () => ctx.places && ctx.places.seaworld && ctx.places.seaworld.fireworksView, lujiang: () => ctx.places && ctx.places.lujiang && ctx.places.lujiang.droneView};
  VENUE.yanwu = VENUE.lujiang;   // 中秋演武大桥那场先放鹭江观赏点
  const PROGS = [...(DATA.fireworks || []).map(p => ({kind: 'fireworks', p, where: p.where || 'seaworld', at: rule(p.when)})), ...(DATA.drones || []).map(p => ({kind: 'drones', p, where: p.where || 'lujiang', at: rule(p.when)}))];
  const classic=new URLSearchParams(location.search).has('oldfireworks');
  const daily=new Map(),tag=s=>s.p.id+'@'+s.d;
  function showsOn(d){
    if(daily.has(d))return daily.get(d);
    const o=dateOf(d),main=PROGS.map(s=>({...s,d,start:s.at(o)})).filter(s=>s.start!=null).sort((a,b)=>a.start-b.start);
    // 春节烟花与无人机原节目单同刻，后场在前场结束后接续。
    for(let i=1;i<main.length;i++)main[i].start=Math.max(main[i].start,main[i-1].start+(main[i-1].p.mins||5)+1);
    const extra=classic?[]:nightExtras(d,main);
    // 插播由当天种子选择，给两处海岸都留出无人机节目，避开已排定的节庆长场。
    const flights=DATA.drones||[];
    if(flights.length&&extra.length>=2){
      const ix=((Math.imul(d+11,1103515245)>>>0)%extra.length);
      for(const j of [ix,...(extra.length>=4?[(ix+1)%extra.length]:[])]){
        const slot=extra[j],program=flights[(ix+j+Math.abs(d))%flights.length],shapes=program.shapes;
        if(!shapes?.length)continue;
        slot.kind='drones';
        slot.p={...slot.p,n:program.n+' · 海岸短场',id:'coast_drone_'+j,count:880,shapes:[0,1,2].map(k=>({...shapes[(ix+k+j)%shapes.length],secs:9}))};
      }
    }
    const all=classic?main:main.concat(extra).sort((a,b)=>a.start-b.start);
    if(daily.size>32)daily.delete(daily.keys().next().value);
    daily.set(d,all);return all;
  }
  function next(kind){
    if(cur&&(!kind||cur.kind===kind))return {...cur,t:cur.d*1440+cur.start};
    const now=clock();
    for(let d=dayN();d<dayN()+14;d++)for(const s of showsOn(d)){
      if((kind&&s.kind!==kind)||played.has(tag(s)))continue;
      const t=d*1440+s.start;
      if(t+(s.p.mins||5)>now)return {...s,t};
    }
    return null;
  }
  const whenText = s => {if (!s) return '这两周没有'; const dd = s.d - dayN(); return `${dd === 0 ? '今天' : dd === 1 ? '明天' : '周' + WD[dateOf(s.d).w]} ${hm(s.start)}`;};

  // =================== ③ 放 ===================
  const sky = makeSkyShow({THREE, scene, camera: ctx.camera, classic});
  let cur = null, played = new Set(), reminded = new Set();
  sky.onEnd(() => {if (!cur) return; const c = cur; cur = null; if(c.ambient)return; endAt[c.where === 'yanwu' ? 'lujiang' : c.where] = {t: clock(), s: c}; if (watch && watch.kind === c.kind && watch.where===c.where) {emit('show_watch', {kind: c.kind, id: c.p.id}); emit(c.kind === 'fireworks' ? 'show_fw' : 'show_dr', c.p.id); toast(`${c.p.n} 散场了`, pick(DATA.crowd && DATA.crowd.after) || '');}});
  function launch(s) {const V = VENUE[s.where] && VENUE[s.where](); if (!V) return; const sh = V.show, st = V.stand;
    if(sky.playing)sky.stop();
    cur=null;
    try {if (s.kind === 'fireworks') sky.playFireworks(s.p, {x:sh.x,y:0,z:sh.z,water:Math.hypot(V.cam.x-sh.x,V.cam.z-sh.z),face:Math.atan2(V.cam.x-sh.x,V.cam.z-sh.z)});
      else {const k = .55, C = V.cam; sky.playDrones(Object.assign({count: 1600}, s.p), {x: sh.x, y: sh.y || 120, z: sh.z, face: Math.atan2(C.x - sh.x, C.z - sh.z), scale: 1.3, launch: {x: st.x + (sh.x - st.x) * k, y: 0, z: st.z + (sh.z - st.z) * k, spread: 300}});}   // 起飞场：岸边往表演中心 55% 的海面上，不从人头顶飞过去
    } catch (e) {console.warn('夜空表演', e); return;}
    if(!sky.playing)return false;
    cur=s;
    if(s.ambient){
      if(near(s))toast(s.p.n,'抬头看看海面上空');
      return true;
    }
    toast(`${s.p.n} 开始了`, near(s) ? '抬头看！' : `在${V.n}，远远也看得到`);return true;}
  const near = s => {const V = VENUE[s.where] && VENUE[s.where](), P = ctx.__P; return V && P && Math.hypot(P.x - V.stand.x, P.z - V.stand.z) < 120;};
  // 时钟一下跳很多（睡觉、手机「时间」里跳到某个时刻）：跳过去的场次算放过了，不补放；落在某场正放的几分钟里（mins 以内）才照放
  let lastTick=null;
  function tick(){
    const now=clock(),d=dayN();if(!Number.isFinite(now))return;
    const jumped=lastTick!=null&&(now-lastTick>4||now<lastTick-.1);
    if(jumped&&cur){sky.stop();cur=null;nearS=null;show();if(watch)standUp();}
    if(cur&&!sky.playing)cur=null;
    if(lastTick==null||Math.floor(lastTick/1440)!==d){
      for(const set of [played,reminded])for(const key of set)if(+key.split('@')[1]<d-1)set.delete(key);
    }
    lastTick=now;
    for(const s of showsOn(d)){
      const t=s.d*1440+s.start,key=tag(s);
      if(!s.ambient&&!reminded.has(key)&&now>=t-60&&now<t){
        reminded.add(key);const V=VENUE[s.where]?.();toast('📱 '+hm(s.start)+' '+s.p.n,(V?.n||'')+' · 还有 '+Math.ceil(t-now)+' 分钟 · 「去玩」里能直达');
      }
      if(played.has(key)||now<t)continue;
      if(now>=t+(s.p.mins||5)+(!jumped&&s.ambient?1:0)){played.add(key);continue;}
      if(sky.playing&&(!cur?.ambient||s.ambient))continue;
      if(launch(s))played.add(key);
    }
  }

  // ---- 观赏点的人群（开场前 30 分钟 ～ 散场后 20 分钟）----
  const CROWD = {};
  const FK = makeFolk(THREE);
  function crowdFor(where) {if (CROWD[where]) return CROWD[where]; const V = VENUE[where] && VENUE[where](); if (!V) return null;
    const items = []; const rnd = (i, k) => {const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x);};
    V.seats.forEach((s, i) => {if (rnd(i, 1) < .55) items.push({x: s.x, y: s.y, z: s.z, ry: s.yaw, v: 300 + i, sit: true});});
    const sit = items.slice(), stand = [];
    for (let i = 0; i < 26; i++) {const a = rnd(i, 3) * 2 * PI, r = Math.sqrt(rnd(i, 4)) * (V.stand.r || 8); stand.push({x: V.stand.x + Math.cos(a) * r, y: V.stand.y, z: V.stand.z + Math.sin(a) * r, ry: V.face + (rnd(i, 5) - .5) * .6, v: 400 + i});}
    const A = FK.crowd(scene, sit, 'sit'), B = FK.crowd(scene, stand, 'stand');
    return CROWD[where] = {ims: [...A.ims, ...B.ims], pts: [...sit, ...stand], on: true};}
  // 游戏时钟平时 1 秒 = 1 分钟；表演放的时候 slowClock 放慢到 1 秒 = 1 秒（20:30 开场、20:35 散场，跟节目单一致）。人群、坐下提示跟着「正在放」走，开场前 60 分钟（真 1 分钟）来人，散场后 20 分钟走
  const endAt = {};
  function crowdTick() {const now = clock(), d = dayN(); const want = {}, W = s => s.where === 'yanwu' ? 'lujiang' : s.where;
    for (const s of [...showsOn(d - 1), ...showsOn(d)]) {const t = s.d * 1440 + s.start; if(now>=t-(s.ambient?12:60)&&now<t+(s.p.mins||5)&&!played.has(tag(s))&&!want[W(s)])want[W(s)]=s;}
    if (cur) want[W(cur)] = cur;
    for (const w in endAt) if (now >= endAt[w].t && now - endAt[w].t < 20 && !want[w]) want[w] = endAt[w].s;
    for (const w of ['seaworld', 'lujiang']) {const on = !!want[w]; if (on) crowdFor(w); const C = CROWD[w]; if (C && C.on !== on) {C.on = on; for (const im of C.ims) im.visible = on;}}
    return want;}
  // 头顶冒一句（和路人闲聊同样的奶白气泡）
  const W_ = 384, H_ = 96, [bcv, bq] = ctx.cv(W_, H_), btex = ctx.ctex(bcv, false), bmat = new THREE.SpriteMaterial({map: btex, transparent: true, depthTest: false}); bmat.userData.toy = true;
  const bub = new THREE.Sprite(bmat); bub.scale.set(1.7, .425, 1); bub.renderOrder = 6; bub.visible = false; scene.add(bub);
  function bubble(t, p) {bq.clearRect(0, 0, W_, H_); let fs = 30; bq.font = `bold ${fs}px "Microsoft YaHei",sans-serif`; while (bq.measureText(t).width > W_ - 36 && fs > 16) {fs -= 2; bq.font = `bold ${fs}px "Microsoft YaHei",sans-serif`;}
    const w = Math.min(W_ - 8, bq.measureText(t).width + 36), x0 = (W_ - w) / 2; bq.fillStyle = 'rgba(255,253,245,.96)'; bq.beginPath(); bq.roundRect ? bq.roundRect(x0, 4, w, 70, 20) : bq.rect(x0, 4, w, 70); bq.fill();
    bq.beginPath(); bq.moveTo(W_ / 2 - 10, 74); bq.lineTo(W_ / 2 + 10, 74); bq.lineTo(W_ / 2, 90); bq.fill(); bq.fillStyle = '#3a2a20'; bq.textAlign = 'center'; bq.textBaseline = 'middle'; bq.fillText(t, W_ / 2, 40); btex.needsUpdate = true;
    bub.position.set(p.x, p.y + (p.sit ? 1.75 : 1.95), p.z); bub.visible = true; bubT = 3.5;}
  let bubT = 0, sayT = 6;

  // =================== ④ 坐下看 ===================
  let watch = null;   // {kind, where, seat, hold, offY, offP, lastY, lastP}
  function sitDown(s) {const V = VENUE[s.where] && VENUE[s.where](), P = ctx.__P; if (!V || !P) return;
    const C = V.cam, yaw = Math.atan2(C.lx - C.x, C.lz - C.z), pitch = Math.atan2(C.ly - C.y, Math.hypot(C.lx - C.x, C.lz - C.z));
    const w = {kind: s.kind, where: s.where, offY: 0, offP: 0, lastY: null, lastP: null};
    w.hold = Pp => {if (w.lastY == null) {w.lastY = Pp.yaw; w.lastP = Pp.pitch;} w.offY += Pp.yaw - w.lastY; w.offP += Pp.pitch - w.lastP; w.offP = Math.max(-.9, Math.min(.9, w.offP));
      Pp.x = C.x; Pp.z = C.z; Pp.y = C.y - 1.62; Pp.yaw = yaw + w.offY; Pp.pitch = pitch + w.offP; w.lastY = Pp.yaw; w.lastP = Pp.pitch;};
    (ctx.onWalk = ctx.onWalk || []).push(w.hold); watch = w; show();
    if (ctx.panelMode) ctx.panelMode('show', true);
    toast(`坐下了 · ${V.n}`, cur ? '鼠标转头 · Esc 站起来' : `${hm(s.start)} 开始 · 鼠标转头 · Esc 站起来`);}
  function standUp() {const w = watch; if (!w) return; watch = null; ctx.onWalk = (ctx.onWalk || []).filter(f => f !== w.hold); if (ctx.panelMode) ctx.panelMode('show', false);
    const V = VENUE[w.where] && VENUE[w.where](), P = ctx.__P; if (V && P) {P.x = V.stand.x; P.z = V.stand.z; P.y = V.stand.y; P.yaw = V.face; P.pitch = 0;}}
  addEventListener('keydown', e => {if (!watch) return; if (e.code === 'Escape' || e.code === 'KeyF') {e.stopImmediatePropagation(); e.preventDefault(); standUp();}}, true);

  // ---- 提示、F ----
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let prK = '', nearS = null;
  (ctx.fTake = ctx.fTake || []).push(() => !!nearS && !watch);
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || watch || !nearS || !(ctx.getMode && ctx.getMode() === 'walk')) return; e.stopImmediatePropagation(); e.preventDefault(); sitDown(nearS);}, true);

  // 放的时候游戏时钟放慢到 1 秒 = 1 秒（平时 1 秒 = 1 分钟）：这一帧时钟往前走了多少，拿回 59/60。睡觉、快进这种一下跳很多的不管
  let lastClk = null;
  function slowClock() {const now = clock(); if (ctx.timeScale) {lastClk = now; return;}   // 有 timectl.js 的 ctx.timeScale 就由它在 ride.js 里直接放慢，这里不用再拿回
    if (!cur?.ambient && sky.playing && lastClk != null) {const d = now - lastClk; if (d > 0 && d < 3 && ctx.game && ctx.game.advance) ctx.game.advance(-d * 59 / 60);} lastClk = clock();}
  // 云：表演的时候，镜头看表演中心那个方向 35° 以内的玩具云藏起来（白云比加法混合的光点亮，叠在前面就看不清图案），散场放回来
  let cloudG = null, cloudHid = [];
  const cv1 = new THREE.Vector3(), cv2 = new THREE.Vector3();
  function clouds() {
    if (!cloudG) cloudG = scene.children.find(o => o.isGroup && o.userData && o.userData.mat && o.children.length && o.children[0].isSprite) || null;
    const want = cur && sky.playing ? VENUE[cur.where] && VENUE[cur.where]() : null, cam = ctx.camera && ctx.camera.position;
    if (!want || !cloudG || !cam) {if (cloudHid.length) {for (const sp of cloudHid) sp.visible = true; cloudHid = [];} return;}
    const sh = want.show; cv1.set(sh.x - cam.x, (sh.y || 120) - cam.y, sh.z - cam.z).normalize(); const cosA = Math.cos(35 / 180 * PI);
    for (const sp of cloudG.children) {cv2.set(cloudG.position.x + sp.position.x - cam.x, cloudG.position.y + sp.position.y - cam.y, cloudG.position.z + sp.position.z - cam.z).normalize();
      const hide = cv1.dot(cv2) > cosA; if (hide && sp.visible) {sp.visible = false; cloudHid.push(sp);} else if (!hide && !sp.visible && cloudHid.includes(sp)) {sp.visible = true; cloudHid = cloudHid.filter(q => q !== sp);}}
  }
  let acc = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt || 0, .1);
    const paused=ctx.timeCtl?.rate?.()==='pause';
    sky.pause(paused);
    if(paused)return;
    if(lastTick!=null&&Math.abs(clock()-lastTick)>4){tick();acc=0;}
    try {sky.update(dt);} catch (e) {console.warn('夜空表演更新',e);sky.stop();cur=null;}
    slowClock(); clouds();
    if (bubT > 0) {bubT -= dt; if (bubT <= 0) bub.visible = false;}
    acc -= dt; if (acc > 0) return; acc = .5;
    syncTod(false); tick(); const want = crowdTick();
    // 人群冒话：开场前 before、放的时候 wow、散场 after
    const P = ctx.__P; sayT -= .5;
    for (const w in want) {const C = CROWD[w]; if (!C || !P) continue; const V = VENUE[w](); if (Math.hypot(P.x - V.stand.x, P.z - V.stand.z) > 60 || sayT > 0) continue;
      const s = want[w], t = s.d * 1440 + s.start, now = clock(), L = DATA.crowd || {}, line = now < t ? pick(L.before) : cur ? pick(L.wow) : pick(L.after);
      if (line) {bubble(line, C.pts[Math.floor(Math.random() * C.pts.length)]); sayT = 7 + Math.random() * 5;}}
    // 观赏点附近按 F 坐下（开场前 30 分钟到散场）
    nearS = null; if (watch || !P || !(ctx.getMode && ctx.getMode() === 'walk')) {if (!watch) show(); return;}
    for (const w in want) {const V = VENUE[w](); if (Math.hypot(P.x - V.stand.x, P.z - V.stand.z) < (V.stand.r || 8) + 14) {nearS = want[w]; break;}}
    if (nearS) show(`坐下看${nearS.kind === 'fireworks' ? '烟花' : '无人机秀'}`, `${nearS.p.n} · ${cur ? '正在放' : hm(nearS.start) + ' 开始'}`); else show();
  });
  setTimeout(() => {for (const [w, n] of [['seaworld', '海上世界 · 看烟花'], ['lujiang', '鹭江 · 看无人机秀']]) {const V = VENUE[w](); if (V && ctx.spots && !ctx.spots.some(s => s.name === n)) ctx.spots.push({name: n, sub: '夜空表演观赏台阶', x: V.stand.x, z: V.stand.z, yaw: V.face});}}, 6000);
  return ctx.showtime = {next, whenText, calendar, sky, playing: () => cur && {kind:cur.kind,n:cur.p.n,ambient:!!cur.ambient,where:cur.where},
    venueFor:kind=>VENUE[next(kind)?.where]?.(), schedule:(d=dayN())=>showsOn(d).map(s=>({id:s.p.id,start:s.start,n:s.p.n,where:s.where,ambient:!!s.ambient})), venue: w => VENUE[w] && VENUE[w](), sitDown, standUp,
    debugPlay: id => {const s = showsOn(dayN()).find(q=>q.p.id===id)||PROGS.find(q => q.p.id === id); if (s) launch({...s, d: dayN(), start: mday()});}};
}

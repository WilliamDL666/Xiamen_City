import {walkActor} from './shop_walk.js?v=1012';
import {offerPractice} from './tutorial_lessons.js?v=1012';
// ---------- 打工（玩法设计 2026-12-03，总策划《总策划-打工玩法设计》，用户：「赚钱的东西可以多一些，还可以摇奶茶，当服务员，送快递，当厨师」）----------
// 框架：岗位表、营业时间、打卡上班（员工位按 F）、班次、下班结算（底薪 / 提成 / 小费 / 星级分开列）、等级 1~5（按好评升级）、体力、成就和每日委托事件。
// 做法（三点五节）：C 模式 = 镜头固定在员工位 + 外包的半透明操作面板（摇奶茶 milktea.js、沙茶面后厨 cook.js），3D 里 Q 版客人排队、拿到东西笑着走、等太久生气走；
//   面板没到之前用这里的占位面板（数字键 1~3 做好递出），流程照样走通。B 模式（服务员、送快递）在场景里玩，见 jobs_b.js（后面几块）。
// 界面（UI设计 12-03 接口）：ctx.work = {jobs(), go(id), cur(), state(), setStation(id, pos)}；数据变了发 ctx.emit('work')；
//   上班 / HUD / 结算用 window.xmUI.workIn / workHud / workResult，没加载时用这里的简易兜底。
// 员工位：地编搭好店以后 ctx.work.setStation(id, {x, z, y, yaw}) 对位置；现在是中山路骑楼廊下的占位点。
// 事件：job_shift {id, served, stars, total}（每日委托、成就）、job_unit 岗位 id（每做一单发一次，成就「奶茶 100 杯」这种）、job_level 'id:lv'。存档 xm.jobs
import {makeToy} from './toy.js?v=1012';
import {FULL_N, cutPay, shiftsOn} from './jobs_pay.js?v=1012';

// 数值（每现实分钟 ¥12~14，总策划 12-03 定：和网约车相当或略高）：一班约 2.5 分钟；底薪 + 每单提成 + 小费。等级每升一级底薪和提成 +12%
//   C 模式外包面板：底薪 ¥8（传 base 给面板）、提成 ¥3 照面板、小费按面板的减半（传 tipK: .5），面板记分牌和游戏结算对得上
import {expandJobs, roleOf, extraPay, marketSpot, offset} from './shift_sites.js?v=1012';
import {makeShiftDistrict} from './shift_district.js?v=1012';
import {startShift} from './shift_play.js?v=1012';
const ORIGINAL = [
  {id: 'milktea', title: '奶茶店员', shop: '鹭岛茶语', where: '中山路', hours: [600, 1320], base: 8, per: 3, unit: '杯', st: 12, mode: 'C', panel: ['./milktea.js', 'openMilkTea'],
    ad: '摇得一手好奶茶，半糖少冰记得牢', boss: {n: '阿芬姐', k: 'job_milktea'}, ranks: ['见习店员', '摇茶学徒', '熟手店员', '摇茶能手', '金牌奶茶师'],
    st0: {x: -1613.33, z: -1480.92, yaw: -3.03}},
  {id: 'waiter', title: '服务员', shop: '月华沙茶面', where: '中山路', hours: [420, 1290], base: 15, per: 4, unit: '桌', st: 14, mode: 'B',
    ad: '领座、点单、上菜、收桌，眼观六路', boss: {n: '阿珍姨', k: 'job_waiter'}, ranks: ['见习服务员', '跑堂', '熟手服务员', '店堂能手', '金牌服务员'],
    st0: {x: -1634.16, z: -1500.12, yaw: .112}},   // 出菜窗口（员工位），在后厨员工位旁边 3.5 米
  {id: 'courier', title: '快递员', shop: '鹭岛快递驿站', where: '镇海路', hours: [480, 1200], base: 0, per: 4, unit: '件', st: 16, mode: 'B',
    ad: '一趟七八件，路线自己排，老小区要爬楼', boss: {n: '老郑', k: 'job_courier'}, ranks: ['见习快递员', '跑腿小哥', '熟手快递员', '片区能手', '鹭岛快递王'],
    st0: {x: -1190, z: -1140, yaw: 2.36}},   // 占位：镇海路地铁站旁边（地编搭好驿站会 setStation）
  {id: 'cook', title: '后厨', shop: '月华沙茶面', where: '中山路', hours: [420, 1290], base: 8, per: 3, unit: '碗', st: 14, mode: 'C', panel: ['./cook.js', 'openCook'],
    ad: '配料下漏勺，鱿鱼烫老了要挨骂', boss: {n: '阿珍姨', k: 'job_cook'}, ranks: ['帮厨', '烫面学徒', '熟手师傅', '大师傅', '沙茶面大师'],
    st0: {x: -1637.64, z: -1499.73, yaw: .112}},
  // 第二批（总策划 12-04）：夜市烤串，C 模式，外包 bbq.js（openBBQ）；店是地编曾厝垵夜市里的「阿海烧烤」（ctx.workShops.nightmarket，员工位自动 setStation('stall')），17:00–22:30
  //   面板按串算提成（每串 ¥1），onEnd 带 skew（烤了几串，12-04 加上了），提成和结算都按串算。底薪 ¥8、小费减半，和奶茶、后厨一样（每分钟约 ¥12）
  {id: 'stall', title: '夜市烤串', shop: '阿海烧烤', where: '曾厝垵', hours: [1020, 1350], base: 8, per: 1, unit: '串', st: 14, mode: 'C', panel: ['./bbq.js', 'openBBQ'],
    ad: '炭火烤串，两面金黄，刷酱撒辣照单来', boss: {n: '阿海', k: 'job_stall'}, ranks: ['递串小工', '烤串学徒', '熟手烤串', '炭火师傅', '曾厝垵串神'],
    st0: {x: 2997.24, z: 1664.70, yaw: 1.116}},
  // 第二批（总策划 12-04）：鼓浪屿导游，B 模式，jobs_tour.js；员工位在三丘田游客中心旁的空地，面朝海；白天营业；每个讲解点的钱按这一段距离算（这里的 per 只是打工 App 上显示的大概数）
  {id: 'tour', title: '鼓浪屿导游', shop: '三丘田码头', where: '鼓浪屿', hours: [480, 1020], base: 8, per: 5, unit: '个点', st: 18, mode: 'B',
    ad: '举着小旗带团走老街，讲得好游客给小费', boss: {n: '阿雯姐', k: 'job_tour'}, ranks: ['见习导游', '带团小哥', '熟手导游', '金牌讲解', '鼓浪屿活地图'],
    st0: {x: -2531, z: -834, yaw: -1.46}},   // 面朝八卦楼（第一站）
];
const XP = [0, 4, 10, 18, 30];   // 累计好评到这么多升到 2~5 级（★2 算 1 个好评，★3 算 2 个）
const SHIFT_S = 150;            // 占位面板一班 150 秒

export async function makeJobs(ctx) {
  const {THREE, scene} = ctx, PI = Math.PI;
  for (let n = 0; n < 120 && !(ctx.game && ctx.game.clock && ctx.__P); n++) await new Promise(r => setTimeout(r, 500));
  const G = ctx.game; if (!G || !G.clock) return null;
  const JOBS=expandJobs(ctx,ORIGINAL);
  const roles=new Map(JOBS.map(j=>[j.id,roleOf(j)]));
  const career=id=>roles.get(id)||id;
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const emit = (e, v) => {try {ctx.emit && ctx.emit(e, v);} catch (err) {}};
  const LS = 'xm.jobs', S = (() => {try {return Object.assign({j: {}}, JSON.parse(localStorage.getItem(LS)) || {});} catch (e) {return {j: {}};}})();
  const save = () => {try {localStorage.setItem(LS, JSON.stringify(S));} catch (e) {}};
  const js = id => S.j[career(id)] || (S.j[career(id)] = {xp: 0, shifts: 0, best: 0, units: 0, earned: 0});
  const lvOf = id => {const x = js(id).xp; let l = 1; for (let i = 1; i < XP.length; i++) if (x >= XP[i]) l = i + 1; return l;};
  const today = () => shiftsOn(S, Math.floor(G.clock() / 1440));   // 今天每份工做了几班
  const byId = id => JOBS.find(j => j.id === id);
  // 外包文案 v2/data/content/jobs.json（总策划 12-03 验收）：岗位名、店名、招聘语、老板、称号，和一堆随机台词
  //   老板 boss 是字符串「阿珍姨 · 老板娘」，这里包成 {n, k} 给 UI；台词字段：boss_in 上班、boss_out_good / boss_out_bad 下班、levelup 升级、
  //   cust_happy / cust_meh / cust_angry 客人头顶气泡、tips 上班时左上角轮播、orders_flavor 奶茶点单、table_lines 服务员记单、recipient / notes 快递、basket_call 后厨吆喝
  let TX = {};
  fetch('./data/content/jobs.json?v=1012').then(r => r.json()).then(d => {TX = d || {}; emit('work');}).catch(() => {});
  const raw = (id, k) => {if(!['title','shop','boss','ranks','ad'].includes(k))id=career(id);const c = (ctx.content && ctx.content.jobs && ctx.content.jobs[id]) || TX[id]; return c ? c[k] : undefined;};
  const say = (id, k, def = '') => {const a = raw(id, k); return Array.isArray(a) ? (a.length ? a[Math.floor(Math.random() * a.length)] : def) : (a || def);};
  const txt = (j, k) => {const v = raw(j.id, k);
    if (k === 'boss') return typeof v === 'string' && v ? {n: v, k: j.boss.k} : j.boss;
    return v != null && (k === 'ranks' || !Array.isArray(v)) ? v : j[k];};
  const mday = () => ((G.clock() % 1440) + 1440) % 1440;
  const isOpen = j => {const [a, b] = j.hours, m = mday(); return a <= b ? m >= a && m < b : m >= a || m < b;};
  const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');
  const mult = lv => 1 + .12 * (lv - 1);
  const station = j => j.role ? j.st0 : S.pos?.[j.id] || j.st0;
  (ctx.fTake??=[]).push(()=>!!around());
  const premium=j=>extraPay(j,mday(),ctx.weather?.rain||0);
  const gate=j=>{
    if(j.role==='catch'&&!ctx.fishing)return '钓具准备中';
    if(j.role==='sail'&&!ctx.myboat?.charter)return '游艇准备中';
    if(j.role==='lens'&&!ctx.photo)return '相机准备中';
    if(j.role==='haul'&&!['pickup','van'].includes(ctx.garage?.G.cur))return '请先在车库选用厢式货车或皮卡';
    if(j.role==='sail'||j.role==='catch')return ctx.weather?.closed?.(j.role==='catch'?'fish':'sea')||undefined;
    if(j.mode==='B'&&!B[roleOf(j)])return '岗位准备中';
  };

  // ---- 给 UI设计 的接口 ----
  function jobs() {
    return JOBS.map(j => {const s = js(j.id), lv = lvOf(j.id), m = mult(lv), at = station(j);
      return {id: j.id,role:roleOf(j),art:j.art,extra:premium(j),earned:s.earned||0,ranks:txt(j,'ranks'),local:S.places?.[j.id]||0,market:j.market,park:j.park, title: txt(j, 'title'), shop: txt(j, 'shop'), where: j.where, hours: j.hours.slice(), open: isOpen(j),
        pay: {base: Math.round(j.base * m), per: Math.round(j.per * m * 10) / 10, unit: j.unit}, lv, rank: (txt(j, 'ranks') || j.ranks)[lv - 1], xp: s.xp, xpNext: lv < 5 ? XP[lv] : null,
        st: ctx.living?.shift(j.st,false)??j.st, ad: txt(j, 'ad'), boss: txt(j, 'boss'), at: {x: at.x, z: at.z,y:at.y, n: txt(j, 'shop')}, shifts: s.shifts, today: today()[roleOf(j)] || 0, cut: (today()[roleOf(j)] || 0) >= FULL_N, best: s.best || 0,
        locked:gate(j)};});
  }
  function go(id) {const j = byId(id); if (!j) return false; const at = station(j);
    if(cur){toast('正在上班','完成当前班次或提前下班后再换岗');return false;}
    if(j.park&&!ctx.parks?.plaza.active){toast('方特三园广场','请搭乘方特专线，或在岗位详情选择直达');return false;}
    if (ctx.quests && ctx.quests.navTo) ctx.quests.navTo({x: at.x, z: at.z, n: txt(j, 'shop') + ' · ' + txt(j, 'title'), d: `${hm(j.hours[0])}–${hm(j.hours[1])} 营业 · 到员工位按 F 打卡上班`});
    toast('去上班：' + txt(j, 'shop'), `跟着光柱走 · ${j.where} · ${isOpen(j) ? '现在营业中' : '现在还没开门，' + hm(j.hours[0]) + ' 开'}`); return true;}
  function arrive(id){
    const j=byId(id),v=window.__v2;
    if(!j||!v||cur||ctx.cutscene||ctx.taxi?.busy||ctx.garage?.hasPassenger?.()||ctx.metroRide?.R?.trip||ctx.sport?.busy?.()||ctx.trade?.busy?.()||ctx.myboat?.busy?.()||ctx.fishing?.busy?.()||ctx.parks?.riding||ctx.sea?.busy?.()||ctx.photo?.on||ctx.parks?.game||ctx.atlas?.panel.open||ctx.garage?.busy?.()||v.ride?.R?.job){
      toast('请先结束当前行程或活动');return false;
    }
    const at=station(j);
    if(ctx.getMode()!=='walk')v.setMode('walk');
    if(ctx.getMode()!=='walk')return false;
    ctx.clearLifeKeys?.();
    if(j.market){
      if(!ctx.hypermarket?.enter(j.market))return false;
      const spot=marketSpot(ctx.hypermarket.active);
      if(Math.hypot(spot.x-at.x,spot.z-at.z,spot.y-at.y)>.05){j.st0=spot;placeMark(j);}
      if(ctx.blocked(spot.x,spot.z,spot.y))return false;
      Object.assign(ctx.__P,{x:spot.x,z:spot.z,y:spot.y,yaw:spot.yaw+PI,pitch:-.09});
    }
    else if(j.park){ctx.parks?.plaza.open(at.x-2760,at.z+6510,at.yaw+PI);}
    else{
      const pt=offset(at,0,j.role?1.06:.9);
      const y=at.y??ctx.ground(at.x,at.z);
      const target=ctx.blocked(pt.x,pt.z,y)?at:pt;
      if(ctx.trade?.stop?.(target.x,target.z))return false;
      v.walkAt(target.x,target.z,at.yaw+PI);
      if(at.y!=null&&!ctx.blocked(target.x,target.z,y))Object.assign(ctx.__P,{x:target.x,y,z:target.z,yaw:at.yaw+PI});
    }
    ctx.quests?.navTo?.(null);
    if(!isOpen(j))toast(txt(j,'shop')+' · 未营业','开门时间 '+hm(j.hours[0]));
    return true;
  }
  let cur = null;   // 正在上班：{j, t0, ...}

  // ---- 打卡：员工位 F 提示 ----
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let prK = '', near = null;
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  // 员工位小标记：地上一块「员工通道」黄牌（走近才看得出是哪）
  const signM = new THREE.MeshStandardMaterial({color: '#f2c14e', roughness: .6}); signM.userData.toy = true;
  const marks = {};
  function placeMark(j) {const at = station(j); if (marks[j.id]) {scene.remove(marks[j.id]);marks[j.id].geometry.dispose();}
    // 落脚点（每日委托「今天去××上一个班」的光柱按名字找）：站在员工位前 1.2 米
    const sn = j.shop + ' · ' + j.title, sp = {name: sn, sub: `打工 · 到员工位按 F 打卡上班`, x: at.x + Math.sin(at.yaw) * 1.2, z: at.z + Math.cos(at.yaw) * 1.2, yaw: at.yaw + PI}, k = ctx.spots.findIndex(s => s.name === sn); if(!j.role){if (k >= 0) ctx.spots[k] = sp; else ctx.spots.push(sp);} const g = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, .03, 20), signM); g.position.set(at.x, (at.y != null ? at.y : ctx.ground(at.x, at.z)) + .02, at.z); g.name = 'job_mark_' + j.id; scene.add(g); marks[j.id] = g;}
  JOBS.forEach(placeMark);
  const district=makeShiftDistrict(ctx,JOBS);
  const playerReady=()=>ctx.getMode?.()==='walk'&&!ctx.phoneUI?.open&&!ctx.cutscene&&!ctx.photo?.on&&!ctx.fishing?.busy?.()&&!ctx.myboat?.busy?.()&&!ctx.living?.visible&&!ctx.hypermarket?.panel?.visible&&!ctx.atlas?.panel.open&&!document.querySelector('dialog[open]');
  function around(){
    const P=ctx.__P;
    if(!P||cur)return null;
    const hit=JOBS.find(j=>{const at=station(j);return (!j.market||ctx.hypermarket?.active?.id===j.market)&&(!j.park||ctx.parks?.plaza.active)&&Math.hypot(P.x-at.x,P.z-at.z)<1.62&&Math.abs(P.y-(at.y??ctx.ground(at.x,at.z)))<1.25;});
    return hit&&playerReady()?hit:null;
  }
  pr.style.pointerEvents='auto';pr.style.cursor='pointer';pr.onclick=()=>{const j=around();if(j)clockIn(j);};
  const setupMarkets=()=>{
    if(!ctx.hypermarket||JOBS.some(j=>j.market))return;
    for(const j of expandJobs(ctx,ORIGINAL).filter(j=>j.market)){JOBS.push(j);roles.set(j.id,j.role);placeMark(j);}
    emit('work');
  };
  setupMarkets();
  function press(e){
    if(!/^(KeyF|Escape|Digit[1-4]|Numpad[1-4])$/.test(e.code)||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.target?.matches?.('input,textarea,[contenteditable]')||document.body.classList.contains('xwres'))return;
    if(cur)return cur.tick?.key?.(e);
    if(e.code!=='KeyF'||e.repeat||!(near=around()))return;
    e.stopImmediatePropagation();e.preventDefault();clockIn(near);
  }
  let wasOpen = '';
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    const P = ctx.__P; near = null; tipTick(dt || 0);
    setupMarkets();
    for(const j of JOBS)if(j.market){
      const s=ctx.hypermarket.stores.find(s=>s.id===j.market),p=marketSpot(s);
      if(Math.hypot(p.x-j.st0.x,p.z-j.st0.z,p.y-j.st0.y)>.05){j.st0=p;placeMark(j);}
      marks[j.id].visible=ctx.hypermarket.active===s;
    }
    district.update(cur?.j);
    for (const id in marks) if (marks[id].parent !== scene) scene.add(marks[id]);   // 城市地块卸载时被一起摘掉的话挂回去
    const op = JOBS.map(j => isOpen(j) ? 1 : 0).join(''); if (op !== wasOpen) {wasOpen = op; emit('work');}
    if (cur) {cur.tick?.(dt); show(); return;}
    if (!P || !(ctx.getMode && ctx.getMode() === 'walk')) {show(); return;}
    near=around();
    if (!near) {show(); return;}
    const lv = lvOf(near.id), m = mult(lv);
    show(isOpen(near) ? `打卡上班 · ${txt(near, 'shop')}${txt(near, 'title')}` : `${txt(near, 'shop')} · 还没开门`,
      isOpen(near) ? `Lv${lv} · 底薪 ¥${Math.round(near.base * m)} + 每${near.unit} ¥${Math.round(near.per * m * 10) / 10} · ${premium(near)[0]?'补贴 ¥'+premium(near)[0]+' · ':''}体力 -${ctx.living?.shift(near.st,false)??near.st}${(today()[roleOf(near)] || 0) >= FULL_N ? ` · 今天做了 ${today()[roleOf(near)]} 班，工钱打六折（小费照拿），换份工还是全额` : ''}` : `营业时间 ${hm(near.hours[0])}–${hm(near.hours[1])}`);
  });

  function clockIn(j) {
    if(cur)return;
    district.update(j);
    const issue=gate(j);if(issue)return toast(issue);
    if(window.__v2?.ride?.R?.job||ctx.trade?.busy?.()||ctx.taxi?.riding)return toast('请先完成当前订单');
    if(j.role==='sail'&&!ctx.sea?.berth?.('yacht'))return toast('码头还在准备');
    if (!isOpen(j)) {toast(txt(j, 'shop') + '还没开门', `营业时间 ${hm(j.hours[0])}–${hm(j.hours[1])}`); return;}
    const need=ctx.living?.shift(j.st,false)??j.st;
    if ((G.S.st || 0) < need) {toast('太累了，上不了班', `这班需要 ${need} 体力，还差 ${Math.ceil(need-(G.S.st||0))} · 先吃点东西或休息一下`); return;}
    const runner = j.mode==='field' ? (job,level,done)=>{const active=cur;active.tick=startShift(ctx,job,level,done);} : j.mode === 'C' ? runC : B[roleOf(j)]; if (!runner) {toast(txt(j, 'shop') + '还在装修', '这个岗位的店面还在搭，过几天再来'); return;}
    const boss = txt(j, 'boss'), line = say(j.id, 'boss_in', '来啦！今天也拜托你了。');
    if(j.mode!=='field' && window.xmUI && xmUI.workIn) xmUI.workIn({job: jobRow(j.id), line}); else if(j.mode!=='field')toast(`${boss.n}：${line}`, `${txt(j, 'shop')} · ${txt(j, 'title')} · 上班啦`);
    cur = {j, premium:premium(j)[0],t0: performance.now()};show(); emit('work');
    if (j.mode === 'C' && window.xmUI && xmUI.hold) xmUI.hold('job');   // UI设计 12-03：C 模式期间弹窗排队、教学卡藏起来
    try {
      if (j.role || j.mode === 'C' || /[?&]oldlesson\b/.test(location.search)) runner(j, lvOf(j.id), r => clockOut(j, r));
      else {
        const {x,y,z,yaw} = ctx.__P, marks = ctx.mapMarks;
        document.exitPointerLock?.();
        offerPractice(j.id, txt(j, 'title'), lesson => {
          if (!lesson) {cur.t0 = performance.now(); return runner(j, lvOf(j.id), r => clockOut(j,r));}
          runner({...j,lesson}, 1, lesson.quit);
          return {close() {
            lesson.stop?.();
            ctx.mapMarks = marks;
            if (ctx.getMode() === 'walk') Object.assign(ctx.__P,{x,y,z,yaw});
          }};
        }, () => clockOut(j,{training:true}));
      }
    }
    catch (err) {console.error('打工 · ' + j.id, err); cur = null; if (window.xmUI && xmUI.release) xmUI.release('job'); emit('work'); toast('今天上不了班', '店里出了点状况，换个时间再来');}   // 玩法出错不能把人卡在「上班中」
  }
  const jobRow = id => jobs().find(o => o.id === id);

  // ---- 下班结算：底薪（干满一班才给；Esc 提前下班不给底薪，只给提成和小费，总策划 12-03）+ 提成（每单）+ 小费 + 星级；好评升级 ----
  function clockOut(j, r = {}) {
    if(!cur||cur.j!==j)return;
    if(r.training||r.quit&&!r.served&&!r.skew&&!r.perAmt&&!r.tips){cur=null;if(window.xmUI&&xmUI.release)xmUI.release('job');emit('work');return;}
    const lv = lvOf(j.id), m = mult(lv), served = Math.max(0, r.served | 0), stars = Math.max(1, Math.min(3, r.stars | 0 || 1)), quitEarly = !!r.quit;
    // perAmt：每单钱不一样时（快递按距离、楼层）由玩法给总数
    const base = quitEarly ? 0 : Math.round(j.base * m), per = Math.round((r.perAmt != null ? r.perAmt : served * j.per) * m), tips = Math.max(0, Math.round(r.tips || 0)), bonus = Math.max(0, Math.round(r.bonus || 0))+(!quitEarly&&served?cur.premium:0);
    const T = today(), nth = (T[roleOf(j)] || 0) + 1, full = base + per + tips + bonus, total = cutPay(full - tips, nth - 1, tips), s = js(j.id), lv0 = lv; if (full > 0) T[roleOf(j)] = nth;
    S.places??={};S.places[j.id]=(S.places[j.id]||0)+1;
    S.ledger??=[];S.ledger.unshift({d:Math.floor(G.clock()/1440),t:hm(mday()),name:txt(j,'shop'),job:txt(j,'title'),id:j.id,total,stars,served,unit:j.unit,bonus,quit:quitEarly});S.ledger.length=Math.min(60,S.ledger.length);
    s.shifts++; s.units += served; s.earned += total; s.best = Math.max(s.best || 0, stars); s.xp += stars >= 3 ? 2 : stars >= 2 ? 1 : 0; save();
    G.S.st = Math.max(0, (G.S.st || 0) - (ctx.living?.shift(j.st,true)??j.st));
    const lv1 = lvOf(j.id), lvUp = lv1 > lv0 ? {lv: lv1, rank: (txt(j, 'ranks') || j.ranks)[lv1 - 1]} : undefined;
    cur = null; emit('work');
    if(!quitEarly)emit('job_shift', {id: roleOf(j),site:j.id, served, stars, total});
    for (let k = 0; k < served; k++) emit('job_unit', roleOf(j)); if (lvUp) emit('job_level', roleOf(j) + ':' + lv1);
    const boss = txt(j, 'boss'), line = lvUp ? say(j.id, 'levelup', '升级啦！') : stars >= 2 ? say(j.id, 'boss_out_good', stars >= 3 ? '干得漂亮！明天还来啊。' : '不错不错，辛苦了。') : say(j.id, 'boss_out_bad', '今天有点手忙脚乱，慢慢来。');
    const pay = () => {ctx.wallet && ctx.wallet.add(total, `打工 · ${txt(j, 'shop')}${txt(j, 'title')}`);};
    const res = {job: jobRow(j.id), base, per: {n: r.unitN != null ? r.unitN : served, amt: per, unit: j.unit}, tips, bonus: bonus || undefined, cut: full > total ? {n: nth, amt: full - total} : undefined, total, stars, line: `${boss.n}：${line}`, lvUp};
    pay();   // 钱下班就到账，不等结算弹窗关掉（弹窗只负责显示）
    if (window.xmUI && xmUI.release) xmUI.release('job');   // 先放开弹窗队列再出结算（UI设计 建议的顺序）
    if (window.xmUI && xmUI.workResult) xmUI.workResult(Object.assign(res, {onClose: () => {}})); else fallbackResult(j, res);
  }
  function fallbackResult(j, r) {
    const el = document.createElement('div'); el.className = 'panel'; el.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:40;padding:18px 22px;border-radius:18px;min-width:280px;font:14px "Microsoft YaHei",sans-serif;background:var(--card,#fffdf6);color:var(--cink,#33281f);box-shadow:0 14px 40px rgba(0,0,0,.3)';
    el.innerHTML = `<h3 style="margin:0 0 8px">下班啦 · ${txt(j, 'shop')}${txt(j, 'title')}</h3><div>底薪 ¥${r.base}</div><div>提成 ${r.per.n} ${j.unit} × ¥${Math.round(j.per * mult(lvOf(j.id)) * 10) / 10} = ¥${r.per.amt}</div><div>小费 ¥${r.tips}</div>${r.bonus ? `<div>奖金 ¥${r.bonus}</div>` : ''}${r.cut ? `<div>今天第 ${r.cut.n} 班，工钱打六折（小费不折） −¥${r.cut.amt}</div>` : ''}<div style="font-size:18px;font-weight:700;margin:6px 0">合计 ¥${r.total}　<span style="color:#e0a020">${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</span></div><div style="color:#7a5a3a">${r.line}</div>${r.lvUp ? `<div style="color:#2f7a55;font-weight:700">升到 Lv${r.lvUp.lv} · ${r.lvUp.rank}！</div>` : ''}<div style="margin-top:10px;font-size:12px;color:#8a7a6a">点一下关闭</div>`;
    el.addEventListener('click', () => el.remove()); document.body.appendChild(el); setTimeout(() => el.remove(), 9000);
  }

  // =================== C 模式：镜头固定在员工位 + 操作面板 + 3D 排队客人 ===================
  const TOY = makeToy(THREE), SHIRTS = ['#e0463c', '#3f7faf', '#f2c14e', '#5fbf7f', '#c86fb0', '#ef8c3a'];
  // 客人说话的气泡：画布精灵，挂在 3D 客人头顶（跟着人走），字长了自动缩小
  function talkBubble() {const W_ = 384, H_ = 96, [cv, q] = ctx.cv(W_, H_), tex = ctx.ctex(cv, false), m = new THREE.SpriteMaterial({map: tex, transparent: true, depthTest: false}); m.userData.toy = true;
    const s = new THREE.Sprite(m); s.scale.set(1.9, .475, 1); s.position.y = 1.55; s.renderOrder = 6; s.visible = false;
    s.userData.draw = t => {q.clearRect(0, 0, W_, H_); if (!t) {s.visible = false; tex.needsUpdate = true; return;} s.visible = true;
      let fs = 30; q.font = `bold ${fs}px "Microsoft YaHei",sans-serif`; while (q.measureText(t).width > W_ - 36 && fs > 16) {fs -= 2; q.font = `bold ${fs}px "Microsoft YaHei",sans-serif`;}
      const w = Math.min(W_ - 8, q.measureText(t).width + 36), x0 = (W_ - w) / 2; q.fillStyle = 'rgba(255,253,245,.96)'; q.beginPath(); q.roundRect ? q.roundRect(x0, 4, w, 70, 20) : q.rect(x0, 4, w, 70); q.fill();
      q.beginPath(); q.moveTo(W_ / 2 - 10, 74); q.lineTo(W_ / 2 + 10, 74); q.lineTo(W_ / 2, 90); q.fill(); q.fillStyle = '#3a2a20'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(t, W_ / 2, 40); tex.needsUpdate = true;};
    return s;}
  // 上班时左上角轮播技巧提示（jobs.json 的 tips，每 9 秒换一条）
  const tipEl = document.createElement('div'); tipEl.className = 'panel'; tipEl.id = 'xjtip';
  tipEl.style.cssText = 'position:fixed;left:16px;top:66px;max-width:300px;padding:8px 12px;font-size:13px;line-height:1.5;z-index:7;display:none;pointer-events:none;transition:opacity .3s';
  document.body.appendChild(tipEl);
  let tipJ = null, tipT = 0;
  function note(t) {if (!cur) return; tipEl.innerHTML = t; tipEl.style.display = 'block'; tipT = 3.5;}
  // 后厨新篮子进来：前厅吆喝一声（jobs.json 的 basket_call 取「三号桌，」这种开头，后面换成面板里真的那一碗），在提示位置停 4 秒
  function shout(order) {if (!cur) return; const m = /^(.+?桌)[，,]/.exec(say(cur.j.id, 'basket_call')); if (!m || !order) return;
    tipEl.innerHTML = `📣 ${m[1]}，${order.replace(/、/g, '').replace(' + ', '')}！`; tipEl.style.display = 'block'; tipT = 4;}
  function tipTick(dt) {if (!cur) {if (tipJ) {tipJ = null; tipEl.style.display = 'none';} return;}
    if (tipJ !== cur.j) {tipJ = cur.j; tipT = 0;}
    if ((tipT -= dt) > 0) return; tipT = 9; const t = say(cur.j.id, 'tips'); if (!t) {tipEl.style.display = 'none'; return;} tipEl.innerHTML = `💡 ${t}`; tipEl.style.display = 'block';
    // C 模式外包面板左上角放点单小票，这时提示挪到面板上沿左边
    if (cur.j.mode === 'C') {tipEl.style.top = 'auto'; tipEl.style.bottom = 'calc(46% + 10px)';} else {tipEl.style.top = '66px'; tipEl.style.bottom = 'auto';}}
  // C 模式面板期间（打工 C 模式、功夫茶、沙狐球）：藏底栏、小地图、右侧 HUD 列（打工记分牌留着）、左上地名和准星；全部关掉才还原（总策划 12-03）
  {const st = document.createElement('style'); st.textContent = 'body.xscene #bar,body.xscene #help,body.xscene #where,body.xscene #credit,body.xscene #cross,body.xscene #xmann,body.xscene #xmsea,body.xscene #xent,body.xscene #phprompt,body.xscene .xprompt{display:none!important}body.xscene #hudR>*:not(#xwhud){visibility:hidden!important}'; document.head.appendChild(st);}
  const PM = new Set();
  function panelMode(key, on) {if (on) PM.add(key); else PM.delete(key); document.body.classList.toggle('xscene', PM.size > 0);}
  ctx.panelMode = panelMode;
  function runC(j, lv, done) {
    const at = station(j), y0 = at.y != null ? at.y : ctx.ground(at.x, at.z), fx = Math.sin(at.yaw), fz = Math.cos(at.yaw), sx = Math.cos(at.yaw), sz = -Math.sin(at.yaw);
    const P = ctx.__P, back = {x: P.x, z: P.z, y: P.y, yaw: P.yaw, pitch: P.pitch};
    // 镜头：站在员工位往外看，略低头看柜台和排队的人；每帧按住，不让走开
    const hold = {x: at.x, z: at.z, y: y0, yaw: at.yaw, pitch: -.12};
    // 地编给了固定镜头（月华沙茶面后厨 cookCam：pos 眼睛位置、look 看向哪）：照它摆（步行镜头眼睛高 1.62 米）
    // 哪个工种用地编哪家店：后厨 → 月华沙茶面（cookCam、配料柜 counter）；奶茶 → 鹭岛茶语（cam、排队位 queue）
    const SH = !j.role && ctx.workShops && ctx.workShops[{cook: 'yuehua', milktea: 'milktea', stall: 'nightmarket'}[j.id]];
    const cam = SH && (j.id === 'cook' ? SH.cookCam : SH.cam);
    if (cam) {const p = cam.pos, l = cam.look, dx = l.x - p.x, dz = l.z - p.z; hold.x = p.x; hold.z = p.z; hold.y = p.y - 1.62; hold.yaw = Math.atan2(dx, dz); hold.pitch = Math.atan2(l.y - p.y, Math.hypot(dx, dz));}
    const onWalk = Pp => {if (!cur || cur.j !== j) return; Pp.x = hold.x; Pp.z = hold.z; Pp.y = hold.y; Pp.yaw = hold.yaw; Pp.pitch = hold.pitch;};
    (ctx.onWalk = ctx.onWalk || []).push(onWalk);
    // 3D 客人：从门外（员工位前 9 米）走到排队位（前 1.6 米，左右错开），拿到东西开心地蹦一下走掉；等太久红着脸走掉
    let slotPos = k => [at.x + fx * 2.6 + sx * (k - 1) * 1.2, at.z + fz * 2.6 + sz * (k - 1) * 1.2], doorPos = [at.x + fx * 9 + sx * 2, at.z + fz * 9 + sz * 2];
    let leaveAt = st => [doorPos[0] + (st === 'angry' ? -sx * 3 : sx * 3), doorPos[1] + (st === 'angry' ? -sz * 3 : sz * 3)];
    let faceK = k => SH && SH.counter ? SH.counter.yaw : at.yaw + PI;
    if (SH && SH.queue && SH.queue.length >= 3) {   // 鹭岛茶语、阿海烧烤：排队位 queue[0] 在柜台（炉）前点单，后面依次排；客人从队尾那头走来
      // 客人顺着骑楼廊下从排队尾巴那头走过来；买到了从店门正对的柱子空当出去上街，生气的顺廊下快步走掉
      const q = SH.queue, a = q[q.length - 1], b = q[q.length - 2], ex = a.x - b.x, ez = a.z - b.z, e = Math.hypot(ex, ez) || 1, dy = SH.door ? SH.door.yaw || 0 : 0;
      slotPos = k => [q[k].x, q[k].z]; faceK = k => q[k].yaw; doorPos = [a.x + ex / e * 5, a.z + ez / e * 5];
      // 奶茶面板占了屏幕下半截：镜头再低一点头，让柜台前点单的客人（头顶约 1.05 米）露在面板上面
      if (cam) {const eye = hold.y + 1.62, hd = Math.hypot(q[0].x - hold.x, q[0].z - hold.z), fv = ((ctx.camera && ctx.camera.fov) || 70) / 2 * PI / 180;
        hold.pitch = Math.min(hold.pitch, -Math.atan2(eye - (q[0].y + 1.05), hd) - Math.atan(.12 * Math.tan(fv)));}
      leaveAt = st => st === 'angry' ? [doorPos[0] + ex / e * 3, doorPos[1] + ez / e * 3] : SH.door ? [SH.door.x - Math.sin(dy) * 6, SH.door.z - Math.cos(dy) * 6] : [q[0].x - ex / e * 8, q[0].z - ez / e * 8];}   // 没有门（夜市摊）：买到的顺巷子往另一头走
    else if (SH && SH.counter && SH.door) {   // 月华沙茶面：客人从店门外走进来，在配料柜前（点单处）一字排开；counter.yaw 是客人面朝柜子的方向
      const cy = SH.counter.yaw, ox = -Math.sin(cy), oz = -Math.cos(cy), px = Math.cos(cy), pz = -Math.sin(cy);
      slotPos = k => [SH.counter.x + px * (k - 1) * .9 + ox * .2, SH.counter.z + pz * (k - 1) * .9 + oz * .2]; doorPos = [SH.door.x + ox * 7, SH.door.z + oz * 7];}
    const people = new Map();
    let slotUse = [null, null, null];
    // 头顶气泡（jobs.json）：来了说点单（奶茶 orders_flavor），拿到了满意 cust_happy / 一般 cust_meh，等太久走掉 cust_angry；几秒后收起
    // 点单气泡说面板里真的那一单：外包奶茶面板来客后马上 toast('新客点单', '第 N 位：杨枝甘露 · 大杯 · 半糖 · 少冰 · 无小料')，从这里记下
    //   （jobs.json 的 orders_flavor 是随机说法，和面板的单子对不上，所以点单不用它）
    const ORD = new Map();
    const toastC = (a, b = '') => {const m = a === '新客点单' && /^第 (\d+) 位：(.+)$/.exec(b); if (m) {ORD.set(+m[1], m[2].replace(/ · 无小料$/, '')); return;}
      if (a === '客人走了') {note(`😤 ${b}`); return;}
      if (a === '客人满意' || a === '客人不满意') {note(`${a === '客人满意' ? '😊' : '😕'} ${b}`); return;} toast(a, b);};   // 新客点单不出大字横幅（总策划 v=594）：小票 + 客人头顶气泡已经说了
    const say1 = (p, k, sec = 4) => {const t = say(j.id, k); if (!t) return; p.bub.userData.draw(t); p.bubT = sec;};
    function onCustomer(ev) {
      if (!ev) return;
      // 外包后厨 cook.js 的事件名不一样：come {id, order} = 来客；ok / bad {order, tip}（没带 id，出的是最早那一单）= 拿到了满意 / 不满意；leave {id} = 等太久走了
      if (ev.type === 'come') {ORD.set(ev.id, ev.order); shout(ev.order); ev = {type: 'arrive', id: ev.id};}
      else if (ev.type === 'ok' || ev.type === 'bad') {let first = null; for (const [id, q] of people) if (q.st === 'in') {first = id; break;} if (first == null) return; ev = {type: 'served', id: first, happy: ev.type === 'ok'};}
      if (ev.type === 'arrive') {const k = slotUse.indexOf(null); const av = TOY.chibi({shirt: SHIRTS[Math.floor(Math.random() * SHIRTS.length)], pants: '#3a4a6a', hair: Math.random() < .5 ? '#2a2220' : '#5a3a22'}); av.traverse(o => {if (o.isMesh) o.castShadow = true;});
        av.position.set(doorPos[0], ctx.ground(doorPos[0], doorPos[1]), doorPos[1]); scene.add(av); const p = {av, k: k < 0 ? 0 : k, st: 'in', t: 0, bub: talkBubble(), bubT: 0}; av.add(p.bub); if (k >= 0) slotUse[k] = ev.id; people.set(ev.id, p);
}
      else if (people.has(ev.id)) {const p = people.get(ev.id); p.st = ev.type === 'served' ? (ev.happy === false ? 'meh' : 'happy') : 'angry'; p.t = 0; if (slotUse[p.k] === ev.id) slotUse[p.k] = null;
        say1(p, p.st === 'happy' ? 'cust_happy' : p.st === 'meh' ? 'cust_meh' : 'cust_angry', 3.5);
        if (p.st === 'angry') p.av.traverse(o => {if (o.isMesh && o.material && o.material.color && /f5c|ffd|f0c|fce/i.test(o.material.color.getHexString())) {o.material = o.material.clone(); o.material.color.set('#ff9a8a');}});}   // 脸红了
    }
    const walkTo = (p, tx, tz, dt, sp = 1.6) => {const a = p.av.position, dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz); if (d < .05) return true; const s = Math.min(d, sp * dt); a.x += dx / d * s; a.z += dz / d * s; a.y = ctx.ground(a.x, a.z); p.av.rotation.y = Math.atan2(dx, dz);
      walkActor(p.av,s,dt); return false;};
    cur.tick = dt => {for (const [id, p] of people) {p.t += dt;
      if (p.bubT > 0 && (p.bubT -= dt) <= 0) p.bub.userData.draw('');
      if (p.st === 'in') {const [tx, tz] = slotPos(p.k); if (walkTo(p, tx, tz, dt)) {if (!p.said) {p.said = true; const o = ORD.get(id); if (o) {p.bub.userData.draw(o); p.bubT = 5;}}p.av.rotation.y = faceK(p.k); walkActor(p.av,0,dt);}}
      else {const leave = leaveAt(p.st);
        if (p.st === 'happy' && p.t < .5) {p.av.position.y = ctx.ground(p.av.position.x, p.av.position.z) + Math.sin(p.t / .5 * PI) * .35; continue;}
        if (walkTo(p, leave[0], leave[1], dt, p.st === 'angry' ? 2.4 : 1.5) || p.t > 12) {scene.remove(p.av); people.delete(id);}}}};
    panelMode('job', true);
    const finish = r => {panelMode('job', false); ctx.onWalk = (ctx.onWalk || []).filter(f => f !== onWalk); for (const [, p] of people) scene.remove(p.av); people.clear();
      if (hud) hud.close(); const Pp = ctx.__P; Pp.x = back.x; Pp.z = back.z; Pp.y = back.y; Pp.yaw = back.yaw; Pp.pitch = 0; done(r);};
    let hud = null;
    let panel = null;
    // 外包面板打完会画自己的结算卡；我们统一用 UI设计 的结算弹窗，所以收到 onEnd 就把面板静默关掉
    const opts = {level: lv, toast: toastC, onCustomer, scene: true, base: Math.round(j.base * mult(lv)), tipK: .5,
      onEnd: r => {if (r && r.skew != null) {r.perAmt = r.skew; r.unitN = r.skew;}   // 烤串面板按串算提成，结算里写「提成 · N 串」
        try {panel && panel.close && panel.close();} catch (e) {} setTimeout(() => {try {panel && panel.close && panel.close();} catch (e) {}}, 0); finish(r || {});}};
    const [file, fn] = j.panel || [];
    import(file + '?v=1012').then(m => {if (!m[fn]) throw 0; panel = m[fn](opts);}).catch(() => {hud = placeholderPanel(j, lv, opts);});
  }
  // 占位操作面板（外包面板没到之前）：屏幕下方半透明，最多挂 3 单，数字键 1~3「做好递出」（做一杯要 2 秒），等太久客人走掉
  function placeholderPanel(j, lv, o) {
    const el = document.createElement('div'); el.className = 'panel'; el.style.cssText = 'position:fixed;left:50%;bottom:104px;transform:translateX(-50%);z-index:30;width:min(720px,94vw);padding:12px 16px;border-radius:18px;background:rgba(255,250,240,.86);font:14px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 10px 30px rgba(0,0,0,.25)';
    document.body.appendChild(el);
    const ITEMS = j.id === 'cook' ? ['沙茶面 · 大肠 + 鱿鱼', '沙茶面 · 鸭血 + 豆腐', '沙茶面 · 虾 + 瘦肉', '面线糊 · 油条'] : ['珍珠奶茶 · 半糖少冰', '四季春 · 去冰', '杨枝甘露 · 正常糖', '芋泥波波 · 少糖'];
    let t = 0, nid = 1, served = 0, tips = 0, happy = 0, lost = 0, next = 2, making = null; const orders = [];
    const endIt = quit => {clearInterval(iv); removeEventListener('keydown', key, true); el.remove(); for (const q of orders) o.onCustomer({type: 'leave', id: q.id, happy: false});
      const stars = served === 0 ? 1 : lost === 0 && happy >= served * .7 ? 3 : happy >= served * .4 ? 2 : 1; o.onEnd({pay: 0, tips, stars, served, quit});};
    const key = e => {const m = /^(?:Digit|Numpad)([1-3])$/.exec(e.code); if (m) {e.stopImmediatePropagation(); e.preventDefault(); const q = orders[+m[1] - 1]; if (q && !making) making = {q, t: 0};}
      else if (e.code === 'Escape') {e.stopImmediatePropagation(); endIt(true);}};
    addEventListener('keydown', key, true);
    const iv = setInterval(() => {const dt = .1; t += dt; next -= dt;
      // 数值：一班 150 秒来 6~7 位客人，做一杯 4 秒；全做好约 ¥15 + 7×¥3 + 小费 ¥7 ≈ ¥43 / 2.5 分钟 ≈ 每分钟 ¥17（Lv1 满分上限；正常玩 ¥11~14，乱玩只拿底薪约 ¥6）
      if (next <= 0 && orders.length < 3 && t < SHIFT_S - 10) {const q = {id: nid++, item: ITEMS[Math.floor(Math.random() * ITEMS.length)], wait: 0, max: Math.max(16, 30 - lv * 1.5 - t / 20)}; orders.push(q); o.onCustomer({type: 'arrive', id: q.id}); next = Math.max(17, 25 - t / 30);}
      for (const q of orders.slice()) {if (making && making.q === q) continue; q.wait += dt; if (q.wait > q.max) {orders.splice(orders.indexOf(q), 1); lost++; o.onCustomer({type: 'leave', id: q.id, happy: false}); o.toast('客人等太久走了', q.item);}}
      if (making) {making.t += dt; if (making.t >= 4) {const q = making.q; making = null; orders.splice(orders.indexOf(q), 1); served++; const left = 1 - q.wait / q.max; const tip = left > .5 ? 1 : 0; tips += tip; if (tip) happy++; o.onCustomer({type: 'served', id: q.id, happy: tip > 0});}}
      if (t >= SHIFT_S) {endIt(false); return;}
      el.innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:6px"><b>${txt(j, 'shop')} · ${txt(j, 'title')}（占位面板，外包的${j.id === 'cook' ? '后厨' : '摇奶茶'}面板到了就换）</b><span>还剩 ${Math.ceil(SHIFT_S - t)} 秒 · 已做 ${served} ${j.unit} · 小费 ¥${tips}</span></div>`
        + `<div style="display:flex;gap:8px">${[0, 1, 2].map(i => {const q = orders[i]; if (!q) return '<div style="flex:1;padding:8px;border-radius:12px;background:rgba(0,0,0,.05);color:#aaa">（空）</div>'; const left = Math.max(0, 1 - q.wait / q.max), mk = making && making.q === q;
          return `<div style="flex:1;padding:8px;border-radius:12px;background:#fff"><b>${i + 1}</b> ${q.item}<div style="height:6px;border-radius:3px;background:#eee;margin-top:6px"><div style="height:6px;border-radius:3px;width:${mk ? making.t / 4 * 100 : left * 100}%;background:${mk ? '#3f7faf' : left > .5 ? '#5fbf7f' : left > .25 ? '#f2c14e' : '#e0463c'}"></div></div><small>${mk ? '做着呢…' : '按 ' + (i + 1) + ' 做好递出'}</small></div>`;}).join('')}</div>`
        + `<div style="margin-top:6px;font-size:12px;color:#8a7a6a">数字键 1~3 选单子做（每${j.unit}约 4 秒）· 客人等太久会生气走掉 · Esc 提前下班（只拿四成底薪）</div>`;}, 100);
    return {close() {}};
  }

  // =================== B 模式（服务员、送快递）：后面几块做，接口 B[id](j, lv, done) ===================
  const B = {};
  for(const name of ['photo','shift_fish','shift_dock'])ctx.on?.(name,v=>cur?.tick?.signal?.(name,v));
  // 每日首单只监听已结算的事件，额外奖励不重复计算订单收入。
  for(const [event,name,amt] of [['taxi_done','首趟载客',8],['food_done','首单外卖',6],['biz_buy','新店开业',60]]){
    ctx.on?.(event,()=>{
      const day=Math.floor(G.clock()/1440);
      S.awards??={};if(S.awards[event]===day)return;
      S.awards[event]=day;save();ctx.wallet.add(amt,'兼职奖励 · '+name);
      toast(name+' +¥'+amt,'今天的兼职奖励已到账');emit('work');
    });
  }
  const api = ctx.work = {jobs,press,go,arrive,framing:()=>cur?.j.role==='lens',shotOK:()=>cur?.tick?.frameOK?.(),room:district.room,claimsF:()=>!!cur||!!around(), cur: () => cur ? cur.j.id : null, state: () => JSON.parse(JSON.stringify(S)), JOBS, B, say, panelMode,   // say(岗位, 字段)：jobs.json 里随机一条（B 模式用）
    setStation(id, pos) {const j = byId(id); if (!j || j.role || !pos) return false; S.pos = S.pos || {}; S.pos[id] = {x: pos.x, z: pos.z, y: pos.y, yaw: pos.yaw || 0}; save(); placeMark(j); emit('work'); return true;},
    resetStation(id) {if (S.pos) delete S.pos[id]; save(); const j = byId(id); if (j) placeMark(j);}};
  import('./chatter.js?v=1012').then(m => m.makeChatter(ctx)).catch(e => console.error('路人闲聊', e));   // 玩法设计 12-04：街上路人头顶偶尔冒一句（chatter.json）
  import('./jobs_b.js?v=1012').then(m => m.makeJobsB(ctx)).catch(e => console.error('打工 B 模式', e));   // 服务员、送快递（在场景里玩）
  import('./play.js?v=1012').then(m => m.makePlay(ctx)).catch(e => console.error('去玩', e));   // 玩法设计 12-04：「去玩」清单，一键传送到能玩的点
  import('./grocery.js?v=1012').then(m => m.makeGrocery(ctx)).catch(e => console.error('八市买菜', e));   // 玩法设计 12-04：八市买菜、菜篮、新鲜度、冰箱
  import('./wear.js?v=1012').then(m => m.makeWear(ctx)).catch(e => console.error('换装', e));   // 玩法设计 12-04：帝景苑衣帽间换装、外观存档
  import('./myshop3d.js?v=1012').then(m => m.makeMyShop3D(ctx)).catch(e => console.error('我的店 3D', e));   // 玩法设计 12-06：盘下的店门口招牌、装修、店员、排队
  import('./life.js?v=1012').then(m => m.makeLife(ctx)).catch(e => console.error('网购、摆家具', e));   // 玩法设计 12-05：ctx.life（lifeui.js 的网购、家居 App）
  import('./timectl.js?v=1012').then(m => m.makeTimeCtl(ctx)).catch(e => console.error('时间调节', e));   // 玩法设计 12-06：手机「时间」：跳到某个时刻、时间流速
  import('./showtime.js?v=1012').then(m => m.makeShowTime(ctx)).catch(e => console.error('夜空表演排期', e));   // 玩法设计 12-05：烟花、无人机秀排期，昼夜跟时钟
  import('./myboat.js?v=1012').then(m => m.makeMyBoat(ctx)).catch(e => console.error('租船买船', e));   // 玩法设计 12-06：租船、买船、自己开
  import('./seafun.js?v=1012').then(m => m.makeSeaFun(ctx)).catch(e => console.error('海上体验', e));   // 玩法设计 12-05：游艇、海上摩托、帆船、夜游小艇
  import('./fishing.js?v=1012').then(m => m.makeFishing(ctx)).catch(e => console.error('海边钓鱼', e));   // 任务书 40 · P1：鹭江道轮渡码头、演武大桥观景台、海上世界码头三处钓鱼点
  import('./pet.js?v=1012').then(m => m.makePet(ctx)).catch(e => console.error('养猫', e));   // 玩法设计 12-05：鼓浪屿橘猫小橘，喂熟领养回帝景苑
  import('./mycar.js?v=1012').then(m => m.makeMyCar(ctx)).catch(e => console.error('改车', e));   // 玩法设计 12-05：网购改装件、车库里装上 / 卸下
  import('./flight.js?v=1012').then(m => m.makeFlight(ctx)).catch(e => console.error('坐飞机', e));   // 玩法设计 12-05：高崎机场观光航班
  import('./ferris_ride.js?v=1012').then(m => m.makeFerrisRide(ctx)).catch(e => console.error('坐摩天轮', e));   // 玩法设计 12-05：海上世界摩天轮买票、上舱、转一圈
  import('./sports.js?v=1012').then(m => m.makeSports(ctx)).catch(e => console.error('体育运动', e));   // 玩法设计 12-04：跑圈计时、点球大战（上弦场）
  import('./jobs_tour.js?v=1012').then(m => m.makeTour(ctx)).catch(e => console.error('打工 · 鼓浪屿导游', e));   // 第二批：鼓浪屿导游（B 模式）   // 服务员、送快递（在场景里玩）
  console.log('打工：' + JOBS.map(j => txt(j, 'shop') + txt(j, 'title')).join('、'));
  emit('work');
  return api;
}

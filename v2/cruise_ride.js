import {audioOut} from './sound_desk.js?v=980';
import {deckArt} from './scene_icons.js?v=980';
// ---------- 坐邮轮「鼓浪屿号」（玩法设计 2026-12-03）----------
// 方案：docs/会话笔记/玩法设计-邮轮玩法方案.md（总策划定：票价 ¥128 / ¥168、航程约 30 分钟可 Shift 快进、沙狐球做——沙狐球外包，见外包任务书 3）
// 船：生图建模的 cruise_ship.js（甲板能走、41 个互动点 ia_*）。这里只管玩法：
//   · 值机柜台自选班次（cruise.js 调 openBooking）：环鼓浪屿海上观光 10:00 / 14:00 / 16:30 ¥128（含自助餐一次）；鹭江夜游 19:30 / 21:00 ¥168（再含一杯饮料）；金厦海域 11:00 / 15:30 ¥158
//   · 登船（cruise.js toDeck → boardPos / onBoard）：从散步甲板舷梯口上船；随时能上，等开船时按住 Shift 快进
//   · 开船：船真的在海上开（航线照游戏里的海岸线定，检查过船身 260 × 32 米一路不碰岸），人跟着船走（每帧按船身坐标搬人）
//   · 广播：外包写的广播稿 ctx.content.cruise（A 环岛 / B 夜游），到景点停 40 秒放一段
//   · 船上玩的：自助餐、泳池、按摩池、躺椅、吧台、望远镜、三个拍照点、纪念品亭、观景台沙发、汽笛、沙狐球（外包的 shuffle.js 到了就能玩）
//   · 回到东渡：过场「靠港」，盖章「邮轮 · 环鼓浪屿」（guide.js 片区「海上」），坐完一趟发 cruise / voyage 事件（每日委托「坐一趟邮轮」）；拍照发 cruise / photo（「拍 3 张照片」）
// 时钟：game.clock() / game.advance()（1 秒 = 1 游戏分钟）
// 对外：ctx.cruiseRide = {buy, ckLabel, passText, boardPos, onBoard, sailing, state, R, dbg}
// 网址带 ?nocruiseride 关掉（cruise.js 那边判断），回到原来「值机 → 登船 → 甲板」的流程

import {ROUTES, prepareRoutes, posAt, hhmm, nextDeparture, validTicket, dayText} from './cruise_routes.js?v=980';
import {makeCruiseBooking} from './cruise_booking.js?v=980';
const VMAX = 9, ACC = .25, STOP_S = 40, FF = 6, SEA = 1 / 60, SLOW_M = 25;   // 航速 9 米 / 秒，加减速 0.25 米 / 秒²，景点停 40 秒，Shift 快进 ×6
const FALLBACK = {haicang: '海沧大桥', gly_west: '鼓浪屿西 · 日光岩', shuzhuang: '菽庄花园', zcg: '皓月园 · 郑成功像', lujiang: '鹭江', skyline: '鹭江道天际线', twin: '双子塔灯光秀', gly_night: '鼓浪屿夜景', yanwu: '演武大桥 · 沙坡尾', hulishan: '胡里山近海', jinxia: '金厦方向海面'};

export async function makeCruiseRide(ctx) {
  const {THREE} = ctx, PI = Math.PI;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let n = 0; n < 240 && !(ctx.cruiseShip && ctx.cruiseShip.ready && ctx.cruiseShip.D && ctx.cruiseTerm && ctx.__P); n++) await wait(500);
  const CS = ctx.cruiseShip, T = ctx.cruiseTerm;
  if (!CS || !CS.ready || !CS.D || !T) {console.warn('坐邮轮：船没准备好'); return null;}
  const ship = CS.ship || T.ship, D = CS.D, HOME = {x: ship.c[0], z: ship.c[1], f: ship.face};
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const W = () => ctx.wallet;
  // ---- 时钟 ----
  // game.js 12-03 交出了 clock / advance；老版本没有时退回调试接口里的 ride.G
  const GM = () => ctx.game && ctx.game.clock ? ctx.game : null;
  const GC = () => (window.__v2 && window.__v2.ride && window.__v2.ride.G) || null;
  const now = () => {const g = GM(); if (g) return g.clock(); const r = GC(); return r ? r.min : 0;};
  const mday = m => ((m % 1440) + 1440) % 1440;
  const hhmm = m => {m = mday(m); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');};
  let ffAcc = 0;   // 快进攒满 1 分钟再拨一次（advance 每次都存档，别每帧写）
  const addMin = k => {ffAcc += k; if (ffAcc < 1) return; const m = Math.floor(ffAcc); ffAcc -= m; const g = GM(); if (g && g.advance) g.advance(m); else {const r = GC(); if (r) r.min += m;}};
  // ---- 存档 ----
  const LS = 'xm.cruise', st0 = (() => {try {return JSON.parse(localStorage.getItem(LS)) || {};} catch (e) {return {};}})();
  const R = {st: 'dock', tk: validTicket(st0.tk), trips: st0.trips || 0, photos: st0.photos || {}, ach: st0.ach || {}, onboard: false, s: 0, v: 0, si: 0, hold: 0, route: null, seat: null, scope: null, rebookT: 0};
  const save = () => {try {localStorage.setItem(LS, JSON.stringify({tk: R.tk, trips: R.trips, photos: R.photos, ach: R.ach}));} catch (e) {}};

  // ---- 航线：Catmull-Rom 平滑，按弧长取点 ----
  prepareRoutes();
  const wrap = a => {while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a;};
  const faceAt = (r, s) => {const a = posAt(r, s - 30), b = posAt(r, s + 30), f = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); const k = Math.min(1, s / 150); return HOME.f + wrap(f - HOME.f) * k;};   // 出港头 150 米从停靠朝向慢慢转到航向

  // ---- 船的位置：改 ship.c / ship.face（cruise.js 的 SPw、cruise_ship.js 的 S2W / W2S 都现读），模型跟着挪；船上的人跟着搬 ----
  const iaW = k => {const a = D.ia[k]; if (!a) return null; const [X, Y, Z, phi] = a, [x, z] = CS.S2W(X, Y), cf = Math.cos(ship.face), sf = Math.sin(ship.face), c = Math.cos(phi), s = Math.sin(phi);
    return [x, Z, z, Math.atan2(c * cf - s * sf, -c * sf - s * cf)];};
  const onShip = P => {if (!P || P.y < 10) return null; const [X, Y] = CS.W2S(P.x, P.z); return Math.abs(X) < 140 && Math.abs(Y) < 20 ? [X, Y] : null;};
  const setPose = (x, z, f) => {
    const P = ctx.__P, loc = onShip(P), df = wrap(f - ship.face);
    ship.c[0] = x; ship.c[1] = z; ship.face = f; CS.model.position.x = x; CS.model.position.z = z; CS.model.rotation.y = f; CS.model.updateMatrixWorld(true);
    if (loc) {const [nx, nz] = CS.S2W(loc[0], loc[1]), cr = ctx.metroRide?.R?.carry; if (cr) {cr[0] += nx - P.x; cr[1] += nz - P.z;} P.x = nx; P.z = nz; P.yaw += df;}   // 被船带着走的不算人在跑，和地铁记在一处，不然站着也按跑步扣体力
    for (const k in D.ia) CS.ia[k] = iaW(k);   // 别的模块读 ctx.cruiseShip.ia 也是对的
  };

  // ---- 界面：顶部航次条、底部广播字幕、过场、拍照卡、F 提示 ----
  const css = document.createElement('style');
  css.textContent = `#crBar{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:21;display:none;padding:8px 18px;border-radius:14px;background:rgba(12,36,62,.82);color:#fff;font:14px "Microsoft YaHei",sans-serif;text-align:center;box-shadow:0 4px 14px rgba(0,0,0,.25);pointer-events:none}
#crBar b{display:block;font-size:15px;color:#ffe2a8;margin-bottom:2px}
#crSub{position:fixed;bottom:118px;left:50%;transform:translateX(-50%);z-index:21;display:none;max-width:min(680px,88vw);padding:12px 18px;border-radius:12px;background:rgba(8,24,42,.8);color:#fff;font:15px/1.65 "Microsoft YaHei",sans-serif;pointer-events:none}
#crSub b{color:#ffd27a;margin-right:6px}
#crCut{position:fixed;inset:0;z-index:30;display:none;align-items:center;justify-content:center;flex-direction:column;background:radial-gradient(#173a5a,#04101c);color:#f3e6c8;font:600 30px "Microsoft YaHei",sans-serif;letter-spacing:6px;pointer-events:none;opacity:0}
#crCut small{font:15px "Microsoft YaHei",sans-serif;margin-top:16px;letter-spacing:2px;opacity:.8}
#crFlash{position:fixed;inset:0;z-index:29;background:#fff;opacity:0;pointer-events:none;transition:opacity .35s}
#crCard{position:fixed;right:22px;bottom:130px;z-index:22;display:none;width:230px;padding:10px 10px 12px;background:#fffdf7;border-radius:6px;box-shadow:0 8px 24px rgba(0,0,0,.3);transform:rotate(-3deg);font:13px "Microsoft YaHei",sans-serif;color:#333;pointer-events:none}
#crCard .ph{height:120px;border-radius:3px;background:linear-gradient(#7fb6e6,#cfe6f5 55%,#2f6f9f 56%,#1f4f7a);margin-bottom:8px;position:relative;overflow:hidden}
#crCard .ph i{position:absolute;left:50%;bottom:30%;transform:translateX(-50%);font:600 18px "Microsoft YaHei",sans-serif;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.5);white-space:nowrap}
#crCard b{display:block;font-size:14px;margin-bottom:2px}`;
  document.head.appendChild(css);
  const el = (id, cls) => {const d = document.createElement('div'); d.id = id; if (cls) d.className = cls; document.body.appendChild(d); return d;};
  const bar = el('crBar'), sub = el('crSub'), cutEl = el('crCut'), flash = el('crFlash'), card = el('crCard');
  const pr = el('crPrompt', 'panel xprompt'); pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none';
  let prK = '';
  const show = (a, b = '') => {const k = a ? a + '|' + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  let subT = 0; const say = (title, text) => {sub.innerHTML = `<b>${title}</b>${text}`; sub.style.display = 'block'; subT = Math.max(10, Math.min(36, text.length / 5));};
  let cardT = 0; const photoCard = (place, line) => {card.innerHTML = `<div class="ph"><i>${place}</i></div><b>${place}</b>${line}`; card.style.display = 'block'; cardT = 4;};
  let cut = null; const doCut = (html, dur, mid, end) => {cut?.cancel?.(); cut = {t: 0, dur, mid, end, done: false}; cutEl.innerHTML = html; cutEl.style.display = 'flex';};

  // ---- 声音 ----
  let AC = null; const ac = () => {if (!AC) {try {AC = new (window.AudioContext || window.webkitAudioContext)();} catch (e) {}} if (AC && AC.state === 'suspended') AC.resume(); return AC;};
  const snd = (f, t0, dur, vol) => {const a = ac(); if (!a) return; const o = a.createOscillator(), o2 = a.createOscillator(), gn = a.createGain(), fl = a.createBiquadFilter(); o.type = o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.5; fl.type = 'lowpass'; fl.frequency.value = 900;
    o.connect(fl); o2.connect(fl); fl.connect(gn); gn.connect(audioOut(a,'ride')); gn.gain.setValueAtTime(0, t0); gn.gain.linearRampToValueAtTime(vol, t0 + .15); gn.gain.setValueAtTime(vol, t0 + dur - .3); gn.gain.linearRampToValueAtTime(0, t0 + dur); o.start(t0); o2.start(t0); o.stop(t0 + dur + .05); o2.stop(t0 + dur + .05);};
  const horn = (n = 1) => {const a = ac(); if (!a) return; for (let i = 0; i < n; i++) snd(110, a.currentTime + i * 2.8, 2.2, .12);};
  const beep = (f = 880) => {const a = ac(); if (!a) return; const o = a.createOscillator(), gn = a.createGain(); o.frequency.value = f; o.connect(gn); gn.connect(audioOut(a,'ride')); gn.gain.setValueAtTime(.06, a.currentTime); gn.gain.exponentialRampToValueAtTime(.001, a.currentTime + .25); o.start(); o.stop(a.currentTime + .3);};

  // ---- 船票 ----
  const nextDep = nextDeparture;
  const content = k => {const c = ctx.content && ctx.content.cruise && ctx.content.cruise[k]; return c || null;};
  const spotText = (k, id) => {const c = content(k), s = c && (c.spots || []).find(o => o.id === id); return s ? [s.name, s.text] : [FALLBACK[id] || id, ''];};
  const booking = makeCruiseBooking(ctx, {R, now, save});
  const {buy, passText, openBooking} = booking;
  const ckLabel = () => ['值机 · 选择邮轮航线', R.tk ? passText() : '环鼓浪屿 / 鹭江夜游 / 金厦海域 · 选班次再买票'];
  function skipToDeparture() {
    if (!R.tk || R.st !== 'dock' || !onShip(P_())) return false;
    const left = Math.max(0, R.tk.at - now());
    if (left) {const g = GM(), clock = GC(); if (g?.advance) g.advance(left); else if (clock) clock.min += left; else return false;}
    ffAcc = 0;
    depart(); return true;
  }
  // 登船（玩法设计 12-05，总策划转用户：「我在轮船上只能在走廊上，而且什么都玩不了」）：直接落在顶层丽都甲板泳池边，面朝泳池。
  //   顶层和散步甲板各一部电梯（ia_lift_top / ia_lift_prom），顶层电梯旁一块「甲板导览」（ia_guide），点一项传送到那个点前；下船还是散步甲板舷梯口，或者靠港时导览里直接下船
  D.ia.ia_lift_top = D.ia.ia_lift_top || [-22, -3.2, 44.06, 0];
  D.ia.ia_guide = D.ia.ia_guide || [-22, 3.2, 44.06, 0];
  D.ia.ia_lift_prom = D.ia.ia_lift_prom || [-98, 12.4, 14.08, 0];
  const locW = (X, Y, Z) => {const [x, z] = CS.S2W(X, Y); return [x, Z, z];};
  const newEntry = CS.interior && !new URLSearchParams(location.search).has('oldharbour');
  const LAND = newEntry ? [-5, 0, 14.08] : [-13.9, -6.2, 44.06];
  const boardPos = () => {const [x, y, z] = locW(...LAND), [px, , pz] = locW(...(newEntry ? [10,0,14.08] : [-13.9,0,44.06])); return [x, y, z, Math.atan2(px - x, pz - z)];};
  // 甲板导览：船上能玩的点（局部坐标的站位；不写就站在互动点上）
  const DECK = [['ia_buffet', '🍲', '自助餐', '丽都甲板船头那边', [41.6, 0]], ['ia_bar', '🍹', '吧台', '泳池旁的圆吧台', [32.5, 0]], ['ia_pool', '🏊', '泳池', '07:00–19:00 开放', [-13.9, -6.2]],
    ['ia_hottub_1', '♨️', '按摩池', '泡一泡回体力', [14, -5.2]], ['ia_shuffle', '🥌', '沙狐球', '¥10 一局，和电脑比三回合'], ['ia_shop', '🛍️', '纪念品亭', '船长帽、明信片', [-65.5, 4.6]],
    ['ia_lounge_1', '🌅', '观景台', '最高一层，看鼓浪屿'], ['ia_photo_bow', '📸', '船头拍照', '散步甲板最前面'], ['ia_photo_name', '📸', '船名牌拍照', '「鼓浪屿号」大字'], ['ia_scope_l', '🔭', '望远镜', '观景台两边']];
  const LIFE = CS.interior;
  if (LIFE) DECK.unshift(['ia_lift_top', '☀️', '顶层 · 丽都泳池甲板', '泳池、躺椅、池畔酒吧与散步游客', [-20.5, -3.2]], ['ia_lobby', '🏛️', '5层 · 中庭大堂', '挑空中庭、服务前台与散步甲板出口'], ['ia_cabin', '🛏️', '7层 · 我的705海景房', '客房走廊 · 床边按F睡觉，舷窗看海'], ['ia_dining', '🍽️', '9层 · 海景自助餐厅', '在取餐台按F吃饭，船票含一次'], ['ia_theatre', '🎭', '11层 · 星海剧场', '座椅、舞台与海上之夜表演']);
  if(D.ia.ia_club)DECK.unshift(['ia_club','🎱','5层 · 海风娱乐厅','台球、磁吸飞镖、乒乓、迷你高尔夫、街机、派对']);
  const deckRows = (lift = false) => lift && LIFE ? LIFE.floors.map(f => ({k: '_lift_' + f.k, ic: '↕️', n: f.n, d: '乘电梯前往本层'})).concat([{k: '_lift_ia_lift_prom', ic: '🚪', n: '散步甲板 · 舷梯口', d: '靠港时可以下船'}]) : DECK.map(([k, ic, n, d]) => ({k, ic, n, d})).concat(R.st === 'dock' ? [...(R.tk ? [{k: '_depart', ic: '🕒', n: '跳到本班开船', d: passText()}] : []), {k: '_off', ic: '🚪', n: '下船', d: '回到候船厅（靠港时才能下）'}] : canEarly() ? [{k: '_early', ic: '⚓', n: '提前靠岸', d: '双子塔看过了，直接回东渡码头'}] : []);
  const deckList = lift=>deckRows(lift).map(o=>({...o,art:deckArt(o.k)}));
  function standAt(X, Y, Z, fx, fy) {const P = P_(); if (!P) return; const [x, y, z] = locW(X, Y, Z), [tx, , tz] = locW(fx, fy, Z); Object.assign(P,{air:false,vy:0,jT:0,land:0}); P.x = x; P.z = z; P.y = y; P.yaw = Math.atan2(tx - x, tz - z); P.pitch = 0;}
  function deckGo(k) {
    if(cut?.travel||club||shuffleOpen)return;
    if (k.startsWith('_lift_')) {liftTo(k.slice(6)); return;}
    if (k === '_depart') {skipToDeparture(); return;}
    if (k === '_early') {dockEarly(); return;}
    if (k === '_off') {if (R.st !== 'dock') {toast('船在海上', '靠港以后再下船'); return;} R.onboard = false; R.seat = null; T.offShip(); return;}
    const it = DECK.find(o => o[0] === k), a = D.ia[k]; if (!it || !a) return; if (R.seat) R.seat = null;
    const [X, Y] = it[4] || [a[0], a[1]]; endScope();
    if (newEntry && k === 'ia_lift_top') standAt(-18,-4,44.06,-7,0);
    else if(k==='ia_club')standAt(27.6,-3.9,14.08,31.35,-3.6);
    else if (newEntry && k === 'ia_cabin') standAt(15,-4,20.08,18,-9);
    else if (newEntry && k === 'ia_dining') standAt(15,0,26.08,25,6);
    else if (newEntry && !it[4]) standAt(X,Y,a[2],X+Math.cos(a[3]||0),Y+Math.sin(a[3]||0));
    else standAt(X, Y, a[2], a[0], a[1]);
    toast(`到了 · ${it[2]}`, k==='ia_club'?'按 F 选游戏 · 六项娱乐免费体验':'按 F 开始');}
  const openLift = () => {if (LIFE && ctx.play) ctx.play.open({deck: true, lift: true}); else liftTo(!onShip(P_()) || P_().y < 40);};
  // 固定到随船移动的轿厢/踏步；进厢才切近景，离开后恢复玩家原先的视角。
  function travel(trip,onArrival) {
    if(cut || !trip)return;
    const third=ctx.avatar?.third();
    if(third)ctx.avatar.setThird(false);
    const travel=t=>standAt(...trip.pose(t));
    const cancel=()=>{
      trip.end?.();
      if(third)ctx.avatar.setThird(true);
    };
    cut={t:0,dur:trip.dur,travel,cancel,end(){cancel();onArrival?.();}};
    travel(0);
  }
  function liftTo(top) {
    if(cut)return;
    if (LIFE && typeof top === 'string' && top !== 'ia_lift_prom') {const f = LIFE.floors.find(f => f.k === top); if (!f) return; R.seat = null; endScope();
      const from=onShip(P_());
      if(LIFE.gallery && from && from[0]>-30) {
        const trip=LIFE.gallery.ride(P_().y,f.z);
        if(trip)travel(trip,()=>toast('电梯到了 · '+f.n,'已开门 · Y 打开船上导览'));
        else toast('已在本层',f.n);
        return;
      }
      doCut('<div>电梯运行中</div><small>' + f.n + '</small>', 2.1, () => standAt(f.z > 43 ? -20.5 : -22, f.z > 43 ? -3.2 : 4.5, f.z, -10, f.z > 43 ? -3.2 : 4.5), () => toast('电梯到了 · ' + f.n, '楼梯也能逐层步行 · Y打开船上导览')); return;}
    if (top === 'ia_lift_prom') top = false; if (R.seat) R.seat = null; if (top) {standAt(-20.5, -3.2, 44.06, -13.9, -3.2); toast('电梯到了 · 顶层丽都甲板', '泳池、自助餐、沙狐球都在这层 · 旁边的「甲板导览」能直接过去');}
    else {standAt(-99.5, 12.4, 14.08, -104, 14.6); toast('电梯到了 · 散步甲板', R.st === 'dock' ? '舷梯口就在旁边，按 F 下船' : '船在海上，靠港以后舷梯口才开');}}
  function onBoard(skip = false) {R.onboard = true; R.seat = null;
    if (skip && skipToDeparture()) return;
    if (newEntry) {toast('欢迎登船 · 5 层中庭', '点「船内楼层」前往客房、餐厅、剧场或泳池甲板' + (R.tk ? ' · '+passText() : '')); return;}
    if (!R.tk) {toast('欢迎登船！这里是顶层甲板', '今天没买船票 · 随便逛逛 · 下船：坐电梯到散步甲板，舷梯口按 F'); return;}
    const left = Math.round(R.tk.at - now());
    toast('欢迎登船！这里是顶层甲板', `泳池、自助餐、沙狐球都在这层 · ${passText()}${left > 0 ? ` · 还有 ${left} 分钟开船，按住 Shift 快进` : ''} · 电梯旁的「甲板导览」能直接过去`);}

  const floorsBtn = document.createElement('button');
  floorsBtn.id='shipFloors'; floorsBtn.hidden=true;
  floorsBtn.style.cssText='position:fixed;z-index:34;left:14px;bottom:clamp(108px,19vh,180px);padding:11px 17px;border:2px solid #f2b578;background:#fff8e9;color:#733c21;font:bold 15px system-ui;border-radius:21px;cursor:pointer;box-shadow:0 3px 12px #35241135';
  floorsBtn.textContent='船内楼层  ↑↓';
  floorsBtn.onclick=()=>{if(!floorsBtn.hidden) ctx.play?.open({deck:true});};
  document.body.appendChild(floorsBtn);

  // ---- 开船、航行、靠港 ----
  const P_ = () => ctx.__P;
  let shift = false;
  addEventListener('keydown', e => {if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') shift = true;});
  addEventListener('keyup', e => {if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') shift = false;});
  addEventListener('blur', () => {shift = false;});
  function depart() {
    const r = ROUTES[R.tk.r]; R.st = 'sail'; R.route = R.tk.r; R.s = 0; R.v = 0; R.si = 0; R.hold = 0; R.seen = {}; R.twin = false;
    R.story = R.route === 'B' && ctx.story?.core?.cur?.()?.id === 'c8d';   // 主线这一趟：景点之间自动快进，看完双子塔就能提前靠岸
    // 在海上时钟按真实时间走：船票写航行 39 分钟，就真的只过 39 分钟（以前 1 秒算 1 分钟，坐一趟过掉一天半）
    if (ctx.timeScale && !ctx.timeScale.atSea) {const f = ctx.timeScale, g = () => R.st === 'sail' ? Math.min(f(), SEA) : f(); g.atSea = true; ctx.timeScale = g;}
    // 天色跟着航次：夜游换夜晚，白天航次 16:30 那班换黄昏
    if (ctx.setTod && ctx.getTod) {const want = R.route === 'B' ? 'night' : mday(R.tk.at) >= 960 ? 'dusk' : 'day'; if (R.route === 'B' || (ctx.getTod() !== want && ctx.getTod() !== 'sand')) ctx.setTod(want);}
    horn(2); const c = content(R.route); say(r.name, c && c.welcome ? c.welcome : '船马上要离开东渡邮轮中心码头了，请站稳扶好。');
    ctx.emit && ctx.emit('cruise', 'depart');
  }
  function arrive() {
    const done = R.route, r = ROUTES[done];
    R.tk = null; save();   // 船票这就用掉（不然靠港过场里又判定一次「到点开船」）
    doCut('<div>靠港</div><small>拖轮顶着船身慢慢靠上东渡码头 · 系好缆绳</small>', 3.2, () => {setPose(HOME.x, HOME.z, HOME.f); R.st = 'dock'; R.v = 0; R.route = null;}, () => {
      horn(2); const c = content(done); say('到港', c && c.bye ? c.bye : '船回到东渡码头了，下船请当心脚下。');
      R.trips++; const first = R.trips === 1; save();
      if (ctx.game && ctx.game.stampAt) ctx.game.stampAt('邮轮 · 环鼓浪屿');
      ctx.emit && ctx.emit('cruise_voyage', done);   // achv.js：坐完夜游（B）解锁「夜游鹭江」
      toast('回到东渡码头', `${r.name}坐完了${first ? ' · 第一次坐邮轮！' : ''} · 舷梯口（散步甲板左舷）按 F 下船`);
      ctx.emit && ctx.emit('cruise', 'voyage');});
  }
  function sailStep(dt) {
    const r = ROUTES[R.route];
    if (R.hold > 0) {R.hold -= dt; R.v = 0; if (R.hold <= 0) {R.hold = 0; if (r.stops[R.si][1] === 'twin') {R.twin = true; ctx.emit && ctx.emit('cruise_twin', R.route); if (R.story) toast('双子塔看完了', '按 F 提前靠岸，也可以坐完全程');} R.si++;} return;}
    const sStop = R.si < r.stopS.length ? r.stopS[R.si] : r.len, d = sStop - R.s;
    const vT = Math.max(1.2, Math.min(VMAX, Math.sqrt(2 * ACC * Math.max(0, d))));
    R.v = R.v < vT ? Math.min(vT, R.v + ACC * dt) : vT;
    R.s = Math.min(sStop, R.s + R.v * dt);
    if (R.s >= sStop - .05) {
      if (R.si < r.stopS.length) {R.hold = STOP_S; const id = r.stops[R.si][1], [nm, tx] = spotText(R.route, id); R.seen[id] = 1; horn(); say(nm, tx || `这里是${nm}。`);}
      else {R.st = 'arriving'; arrive(); return;}
    }
    const [x, z] = posAt(r, R.s); setPose(x, z, faceAt(r, R.s));
  }
  // 主线那趟：离下一站还远就自动快进，快到了和停着看的时候按平常速度
  const autoFF = () => {if (!R.story || R.st !== 'sail' || R.hold > 0) return false; const r = ROUTES[R.route]; return (R.si < r.stopS.length ? r.stopS[R.si] : r.len) - R.s > SLOW_M;};
  const canEarly = () => R.st === 'sail' && R.story && R.twin;
  function dockEarly() {if (!canEarly()) return false; if (R.seat) getUp(); R.st = 'arriving'; arrive(); return true;}
  // 每帧：开船判定、改签、航行
  function update(dt) {
    const P = P_(), here = onShip(P);
    if (R.onboard && !here && P && P.y < 10) R.onboard = false;   // 下船了（cruise.js offShip 传回候船厅）
    if (here) R.onboard = true;
    const k = (shift && (R.st === 'sail' || (R.st === 'dock' && R.tk && R.onboard))) || autoFF() ? FF : 1;
    if (k > 1) addMin(dt * (k - 1) * (R.st === 'sail' ? ctx.timeScale ? ctx.timeScale() : SEA : 1));   // 快进：游戏时钟一起快
    if (R.st === 'dock' && R.tk) {
      if (R.onboard && now() >= R.tk.at) depart();
      else if (!R.onboard && now() > R.tk.at + 1) {const n = nextDep(now(), R.tk.r) || nextDep(now()); const old = hhmm(R.tk.at); R.tk.r = n.r; R.tk.at = n.at; save(); toast('没赶上船', `${old} 那班开走了，登船牌改签到 ${hhmm(n.at)} ${ROUTES[n.r].name}`);}
    }
    if (R.st === 'sail') {let left = dt * k; while (left > 0 && R.st === 'sail') {const h = Math.min(left, .05); sailStep(h); left -= h;}}
  }

  // ---- 船上的互动 ----
  const use = o => ctx.game && ctx.game.consume ? ctx.game.consume(Object.assign({where: '鼓浪屿号'}, o)) : {ok: false, msg: '现在用不了，稍后再试'};
  const no = r => {beep(220); toast(r.msg || '不行');};
  const stTxt = r => r.gain ? `体力 +${r.gain}` : '体力已经满了';
  const hr = () => mday(now()) / 60;
  const routeLine = () => (R.route ? ROUTES[R.route].name : R.tk ? '停靠东渡 · 等开船' : '停靠东渡') + ' · ' + hhmm(now());
  // 坐 / 躺：按船身坐标存位置，船开着也坐得稳；F 起身
  const sit = (k, kind, msg) => {const a = D.ia[k]; if (!a) return; R.seat = {X: a[0], Y: a[1], Z: a[2] - (kind === 'lie' ? .85 : .45), k, kind}; const P = P_(); const w = iaW(k); P.yaw = w[3]; P.pitch = kind === 'lie' ? .12 : 0; toast(msg, 'F 起身');};
  const getUp = () => {if (!R.seat) return; const w = R.seat.exit?locW(...R.seat.exit):iaW(R.seat.k), P = P_(); R.seat = null; if (w) {P.x = w[0]; P.y = w[1]; P.z = w[2];}};
  const PHOTO = {ia_photo_bow: '船头', ia_photo_name: '船名牌「鼓浪屿号」', ia_photo_ring: '船尾救生圈墙', ia_scope_l: '左舷望远镜', ia_scope_r: '右舷望远镜'};
  // 成就「邮轮摄影师」「夜游鹭江」12-03 并进 achv.js（事件 cruise_photo = 拍照点 id、cruise_voyage = 航线 A / B），这里不再自己发奖
  const gotPhoto = k => {R.photos[k] = 1; save(); ctx.emit && ctx.emit('cruise', 'photo'); ctx.emit && ctx.emit('cruise_photo', k);};
  const snap = (k, place) => {flash.style.transition = 'none'; flash.style.opacity = '.9'; requestAnimationFrame(() => {flash.style.transition = 'opacity .45s'; flash.style.opacity = '0';}); beep(1500); photoCard(place, routeLine()); gotPhoto(k);};
  // 望远镜：镜头拉近看景点（开着船时看最近的景点，停在码头看海沧大桥），8 秒或 F 结束
  const scope = k => {const w = iaW(k), cam = ctx.camera || (window.__v2 && window.__v2.camera); if (!w || !cam) return;
    let best = null, bd = 1e9; const all = Object.values(ROUTES).flatMap(r => r.stops); for (const [, id, [tx, tz]] of all) {const d = Math.hypot(tx - w[0], tz - w[2]); if (d < bd) {bd = d; best = [id, tx, tz];}}
    const P = P_(); if (best) P.yaw = Math.atan2(best[1] - w[0], best[2] - w[2]); P.pitch = .02;
    R.scope = {k, t: 8, cam, fov0: cam.fov}; R.seat = {X: D.ia[k][0], Y: D.ia[k][1], Z: D.ia[k][2], k, kind: 'scope'};
    const nm = best ? (spotText(R.route || 'A', best[0])[0] || FALLBACK[best[0]]) : '海面'; toast('望远镜', `镜头拉近：${nm} · 鼠标转一转 · F 放下`); snap(k, nm + '（望远镜）');};
  const endScope = () => {if (!R.scope) return; R.scope.cam.fov = R.scope.fov0; R.scope.cam.updateProjectionMatrix(); R.scope = null;};
  const DISH = [['海鲜粥', 'zhou'], ['沙茶面', 'scm'], ['炸五香', 'wuxiang'], ['四果汤', 'siguo']];
  let dishI = 0, shopI = 0;
  const SHOP = [['邮轮模型', 88, '一艘「鼓浪屿号」邮轮模型'], ['船长帽', 60, '一顶白色船长帽'], ['白鹭冰箱贴', 25, '一个白鹭冰箱贴']];
  let shuffleOpen = null,club=null;
  function leaveClub(){
    club=null;
    if(R.seat?.kind==='club')R.seat=null;
    window.xmUI?.release?.('linerClub');
    ctx.panelMode?.('linerClub',false);
  }
  async function playClub(){
    if(club||shuffleOpen||cut||!onShip(P_()))return;
    club={};
    try{
      const {openClub}=await import('./cruise_club.js');
      const p=P_(),loc=onShip(p);
      if(!loc||cut){club=null;return;}
      R.seat={X:loc[0],Y:loc[1],Z:p.y,k:'ia_club',kind:'club'};
      window.xmUI?.hold?.('linerClub');
      ctx.panelMode?.('linerClub',true);
      club=openClub({onClose:leaveClub,onResult:r=>ctx.emit?.('cruise_game',r)});
    }catch(error){
      leaveClub();console.error('海风娱乐厅',error);toast('娱乐厅加载失败','请重新按 F 进入');
    }
  }
  const IA = [
    {k: 'ia_gangway', r: 2.6, label: () => R.st === 'dock' ? ['下船', '回到候船厅'] : ['舷梯门关着', '靠港以后再下船'], act: () => {if (R.st !== 'dock') {toast('船在海上', '舷梯门关着 · 靠港以后再下船'); return;} R.onboard = false; R.seat = null; T.offShip();}},
    {k: 'ia_lift_top', r: 2, label: () => [LIFE ? '乘电梯 · 选择楼层' : '坐电梯 · 下散步甲板', R.st === 'dock' ? '舷梯口在散步甲板，下船走那边' : '船头拍照点、舷梯口都在散步甲板'], act: () => LIFE ? openLift() : liftTo(false)},
    {k: 'ia_lift_prom', r: 2, label: () => [LIFE ? '乘电梯 · 选择楼层' : '坐电梯 · 上顶层甲板', '泳池、自助餐、沙狐球都在顶层'], act: () => LIFE ? openLift() : liftTo(true)},
    {k: 'ia_guide', r: 2.2, label: () => ['甲板导览', '船上能玩的都在这，点一项直接过去'], act: () => {if (ctx.play && ctx.play.open) ctx.play.open({deck: true}); else toast('甲板导览', DECK.map(o => o[2]).join('、'));}},
    {k: 'ia_horn', r: 2.6, label: () => ['拉汽笛', '呜——'], act: () => {horn(); toast('呜——', R.st === 'dock' ? '汽笛声传遍了整个东渡港' : '汽笛声在海面上传得老远');}},
    {k: 'ia_buffet', r: 2.6, label: () => R.tk && !R.tk.buffet ? ['吃自助餐', '船票含一次 · 海鲜粥、沙茶面、炸五香、四果汤挑两样 · 体力 +40'] : ['加一道菜', `${DISH[dishI % DISH.length][0]} ¥30 · 体力 +15（每按一次换一样）`],
      act: () => {if (R.tk && !R.tk.buffet) {const a = DISH[Math.floor(Math.random() * DISH.length)], b = DISH[(DISH.indexOf(a) + 1 + Math.floor(Math.random() * (DISH.length - 1))) % DISH.length]; const r = use({n: '邮轮自助餐', st: 40, kind: 'food', id: 'cruise_buffet', d: '鼓浪屿号海景自助餐', mins: 20});
        if (!r.ok) {no(r); return;} R.tk.buffet = true; save(); beep(1200); toast('吃了自助餐', `${a[0]} + ${b[0]} · 船票含的 · ${stTxt(r)}`); return;}
        const [n, id] = DISH[dishI++ % DISH.length]; const r = use({n, p: 30, st: 15, kind: 'food', id: 'cruise_' + id, d: '鼓浪屿号自助餐加的一道' + n}); if (!r.ok) {no(r); return;} beep(1200); toast('加了一道' + n, `¥30 · ${stTxt(r)}`);}},
    {k: 'ia_bar', r: 2.6, label: () => R.tk && ROUTES[R.tk.r].drink && !R.tk.drink ? ['来一杯饮料', '夜游船票含一杯 · 椰子水'] : ['来一杯饮料', '椰子水 ¥35 · 体力 +10'],
      act: () => {const free = R.tk && ROUTES[R.tk.r].drink && !R.tk.drink; const r = use({n: '椰子水', p: free ? 0 : 35, st: 10, kind: 'food', id: 'cruise_drink', d: '鼓浪屿号吧台的一杯冰椰子水'}); if (!r.ok) {no(r); return;} if (free) {R.tk.drink = true; save();} beep(1200); toast('冰椰子水', (free ? '船票含的 · ' : '¥35 · ') + stTxt(r));}},
    {k: 'ia_pool', r: 2.6, label: () => hr() >= 7 && hr() < 19 ? ['下水游一会儿', '泳池 · 体力 +25（每天 3 次）'] : ['泳池关了', '泳池 07:00 – 19:00 开放'],
      act: () => {if (!(hr() >= 7 && hr() < 19)) {toast('泳池关了', '夜里不开 · 明天 07:00 再来'); return;} const r = use({n: '邮轮泳池', st: 25, mins: 20, daily: 3, cap: 80}); if (!r.ok) {no(r); return;} doCut('<div>游泳</div><small>在丽都甲板泳池里游了 20 分钟</small>', 2.4, null, () => toast('游完了', '海风吹着很舒服 · ' + stTxt(r)));}},
    ...['ia_hottub_1', 'ia_hottub_2'].map(k => ({k, r: 2.2, label: () => ['泡按摩池', '体力 +15（每天 3 次）'], act: () => {const r = use({n: '邮轮按摩池', st: 15, mins: 15, daily: 3, cap: 80}); if (!r.ok) {no(r); return;} doCut('<div>泡按摩池</div><small>热水冒着泡泡 · 泡了 15 分钟</small>', 2.2, null, () => toast('泡完了', stTxt(r)));}})),
    ...Object.keys(D.ia).filter(k => /^ia_lounger_/.test(k)).map(k => ({k, r: 1.6, label: () => ['躺躺椅', '看海晒太阳 · 慢慢回体力'], act: () => sit(k, 'lie', '躺在甲板躺椅上')})),
    ...Object.keys(D.ia).filter(k => /^ia_barstool_/.test(k)).map(k => ({k, r: 1.2, label: () => ['坐吧凳', ''], act: () => sit(k, 'sit', '坐在吧台边')})),
    ...Object.keys(D.ia).filter(k => /^ia_table_/.test(k)).map(k => ({k, r: 1.6, label: () => ['坐下', '餐桌'], act: () => sit(k, 'sit', '在餐桌边坐下')})),
    ...Object.keys(D.ia).filter(k => /^ia_lounge_/.test(k)).map(k => ({k, r: 1.8, label: () => ['坐沙发', '观景台 · 慢慢回体力（不能过夜）'], act: () => sit(k, 'sit', '坐在观景台沙发上')})),
    ...['ia_scope_l', 'ia_scope_r'].map(k => ({k, r: 2, label: () => ['看望远镜', k === 'ia_scope_l' ? '左舷' : '右舷'], act: () => scope(k)})),
    ...['ia_photo_bow', 'ia_photo_name', 'ia_photo_ring'].map(k => ({k, r: 2.4, label: () => ['拍张照', PHOTO[k] + (R.photos[k] ? ' · 拍过了' : '')], act: () => snap(k, PHOTO[k])})),
    {k: 'ia_shop', r: 2.6, label: () => {const [n, p] = SHOP[shopI % SHOP.length]; return ['逛纪念品亭', `这回拿：${n} ¥${p}（每按一次买一样）`];},
      act: () => {const [n, p, d] = SHOP[shopI++ % SHOP.length]; const r = use({n, p, kind: 'bag', id: n, d}); if (!r.ok) {no(r); return;} beep(1300); toast('买了' + n, `¥${p} · 放进背包（现在有 ${r.count} 件）`);}},
    {k:'ia_club',r:3.15,label:()=>['海风娱乐厅','台球 · 飞镖 · 乒乓 · 高尔夫 · 街机 · 派对'],act:playClub},
    {k: 'ia_shuffle', r: 2.6, label: () => ['玩沙狐球', '¥10 一局 · 和电脑比三回合'], act: () => {
      if (shuffleOpen||club) return;
      import('./shuffle.js?v=980').then(m => {if (!m.openShuffle) throw 0; if (!W() || !W().spend(10, '鼓浪屿号 · 沙狐球')) {no({msg: '钱不够：一局 ¥10'}); return;}
        // 再来一局也收 ¥10，钱不够就不开新局（shuffle.js 的 onAgain 钩子）
        // C 模式（玩法设计 12-03）：站到发球线、镜头顺着球道看，面板不盖黑遮罩、球道靠右；面板关掉（离开 / Esc）就放人
        {const a = D.ia.ia_shuffle; R.seat = {X: a[0], Y: a[1], Z: a[2], k: 'ia_shuffle', kind: 'game'}; if (window.xmUI && xmUI.hold) xmUI.hold('shuffle'); if (ctx.panelMode) ctx.panelMode('shuffle', true); const w = iaW('ia_shuffle'), P = P_(); P.yaw = w[3]; P.pitch = -.25;}
        shuffleOpen = m.openShuffle({scene: true, toast, onAgain: () => {if (W() && W().spend(10, '鼓浪屿号 · 沙狐球')) return true; beep(220); toast('钱不够', `再来一局要 ¥10，手里只有 ¥${W() ? W().money : 0}`); return false;}, onEnd: r => {shuffleOpen = null; if (r && !r.quit) {ctx.emit?.('play_result', {id: 'shuffle', score: r.me}); toast(r.win ? '沙狐球赢了！' : '沙狐球输了', `你 ${r.me} : ${r.ai} 电脑`); ctx.emit && ctx.emit('cruise', 'shuffle');}}}) || {};})
        .catch(() => toast('沙狐球台在保养', '球盘还没摆出来（小游戏在做）· 过两天再来'));}},
  ].filter(o => D.ia[o.k]);

  if (LIFE) {
    const buffet = IA.find(o => o.k === 'ia_buffet'); IA.push({k: 'ia_dining', r: 3, label: buffet.label, act: buffet.act});
    IA.push({k: 'ia_cabin_bed', r: 2.4, label: () => ['在自己的705海景房睡觉', '使用原有睡眠规则 · 跳过时间、恢复体力'], act: () => {const r = ctx.game?.sleep({lateTod: true}); if (!r?.ok) {no(r || {msg: '现在睡不了'}); return;} R.seat = {X: 18, Y: -8.3, Z: 20.08, k: 'ia_cabin_bed', kind: 'bed'}; doCut('<div>海上好眠</div><small>705海景房 · 睡了约' + r.hours + '小时</small>', 2.8, r.applyTod, () => {getUp(); toast('睡醒了', '体力已恢复 · 舷窗外就是海');});}});
    IA.push({k: 'ia_reception', r: 2.6, label: () => ['服务前台 · 船内导览', '我的房间705 · 各层可用楼梯或电梯到达'], act: () => ctx.play?.open({deck: true})});
    IA.push({k: 'ia_stairs', r: 2, label: () => ['步行下到船里', '沿楼梯下行 · 11层剧场、9层餐厅、7层客房、5层大堂'], act: () => toast('中央楼梯已开放', '从面前的入口走进去，沿扶手逐层上下')});
    IA.push({k: 'ia_show', r: 2.1, label: () => ['坐下看海上之夜', '星海剧场 · F起身'], act: () => {R.seat = {X: 27, Y: -3, Z: 32.08 - .1, k: 'ia_show', kind: 'theatre'}; standAt(27, -3, 32.08, 48, -3); toast('海上之夜正在演出', 'F起身 · 中间过道可自由通行');}});
    if(LIFE.gallery){
      LIFE.gallery.seats.forEach(({at,exit},i)=>{
        const k='ia_book_'+i;
        D.ia[k]=at;
        IA.push({k,r:1.56,label:()=>['坐下休息','海风书吧 · 慢慢恢复体力'],act:()=>{
          sit(k,'sit','坐在海风书吧');R.seat.exit=exit;
        }});
      });
      for(const f of LIFE.floors) {
        const k='ia_car_'+Math.round(f.z);
        D.ia[k]=f.z>43?[-22,-5.47,f.z,0]:[-21,7.39,f.z,0];
        IA.push({k,r:1.46,label:()=>['乘电梯 · 选择楼层',f.n],act:openLift});
      }
    }
    if(LIFE.gallery)LIFE.ramps.forEach(({a,b},i)=>{
      for(const up of [true,false]){
        const k='ia_escalator_'+i+(up?'_up':'_down');
        const [x,y,z]=up?a:b, dir=Math.sign((up?b:a)[0]-x);
        D.ia[k]=[x-.78*dir,y,z,0];
        IA.push({k,r:1.28,label:()=>[up?'乘扶梯上行':'乘扶梯下行','沿扶梯也可以直接步行'],act:()=>travel(LIFE.gallery.escalator(i,up))});
      }
    });
    for (const f of LIFE.floors) {const k = 'ia_lift_' + Math.round(f.z); if (D.ia[k]) IA.push({k, r: 2.1, label: () => ['乘电梯 · 选择楼层', f.n], act: openLift});}
  }

  // 船名牌：观景台后墙空着，贴「鼓浪屿号 GULANGYU」（挂在船模型下面，跟着船走）
  {const a = D.ia.ia_photo_name; if (a) {const w = iaW('ia_photo_name'), o = new THREE.Vector3(w[0], w[1] + 1.6, w[2]), d = new THREE.Vector3(Math.sin(w[3]), 0, Math.cos(w[3]));
    const hit = new THREE.Raycaster(o, d, 0, 12).intersectObject(CS.model, true)[0], dist = hit ? hit.distance - .06 : 3;
    const [cv, q] = ctx.cv(1024, 256); q.fillStyle = '#0d2a4a'; q.fillRect(0, 0, 1024, 256); q.strokeStyle = '#e8c070'; q.lineWidth = 8; q.strokeRect(14, 14, 996, 228);
    q.fillStyle = '#f6e7c4'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = 'bold 120px "Microsoft YaHei",sans-serif'; q.fillText('鼓浪屿号', 512, 108); q.font = 'bold 46px Arial'; q.fillText('G U L A N G Y U', 512, 200);
    const m = new THREE.MeshStandardMaterial({map: ctx.ctex(cv, false), emissive: '#ffffff', emissiveMap: ctx.ctex(cv, false), emissiveIntensity: .2, roughness: .5}); m.userData.toy = true;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), m); plate.position.copy(o).addScaledVector(d, dist); plate.position.y = w[1] + 1.85; plate.rotation.y = w[3] + PI; scene().add(plate); CS.model.attach(plate);
    ctx.onTod && ctx.onTod.push(t => {m.emissiveIntensity = .2 + (t.night || 0) * .7;});}}
  function scene() {return ctx.scene;}

  // ---- F 键、每帧 ----
  let cur = null; const EARLY = {act: dockEarly, label: () => ['提前靠岸', '双子塔看过了，直接回东渡码头']};
  addEventListener('keydown', e => {if (club||shuffleOpen||booking.busy() || e.code !== 'KeyF' || cut || !(ctx.getMode && ctx.getMode() === 'walk')) return;
    if (R.seat) {if (R.scope) endScope(); getUp(); e.stopImmediatePropagation(); return;}
    if (cur) {cur.act(); e.stopImmediatePropagation();}}, true);
  let stepped = false;
  const holdSeat = P => {if (!R.seat || !P) return; const [x, z] = CS.S2W(R.seat.X, R.seat.Y); P.x = x; P.z = z; P.y = R.seat.Z;};
  (ctx.onWalk = ctx.onWalk || []).push((P, dt) => {stepped = true; update(dt); holdSeat(P);});
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    if (!stepped) update(dt); stepped = false;
    const P = P_();
    if(cut?.travel){
      cut.t=Math.min(cut.dur,cut.t+dt);
      cut.travel(cut.t);
      if(cut.t>=cut.dur){const done=cut.end;cut=null;done();}
    } else if (cut) {cut.t += dt; cutEl.style.opacity = cut.t < .4 ? cut.t / .4 : cut.t > cut.dur - .5 ? Math.max(0, (cut.dur - cut.t) / .5) : 1;
      if (!cut.done && cut.t > cut.dur / 2) {cut.done = true; cut.mid && cut.mid();}
      if (cut.t >= cut.dur) {const e = cut.end; cut = null; cutEl.style.display = 'none'; e && e();}}
    if (subT > 0) {subT -= dt; if (subT <= 0) sub.style.display = 'none';}
    if (cardT > 0) {cardT -= dt; if (cardT <= 0) card.style.display = 'none';}
    if (R.scope) {R.scope.t -= dt; R.scope.cam.fov = 14; R.scope.cam.updateProjectionMatrix(); if (R.scope.t <= 0) {endScope(); getUp();}}
    if (R.seat && R.seat.kind === 'game' && !document.querySelector('[id^="shfl"]')) {R.seat = null; shuffleOpen = null; if (window.xmUI && xmUI.release) xmUI.release('shuffle'); if (ctx.panelMode) ctx.panelMode('shuffle', false);}   // 沙狐球面板关了：放人
    if (R.seat && R.seat.kind!=='club' && R.seat.kind !== 'scope' && R.seat.kind !== 'game' && ctx.game && ctx.game.rest) ctx.game.rest(dt, 1.5);
    const here = onShip(P);
    const hideFloors = !!club || !newEntry || !ctx.play || !here || ctx.getMode?.() !== 'walk' || !!cut || booking.busy() || !!R.scope || R.seat?.kind==='game';
    if (floorsBtn.hidden !== hideFloors) floorsBtn.hidden = hideFloors;
    // 顶部航次条
    if (here && (R.tk || R.st !== 'dock')) {
      let l2 = '';
      if (R.st === 'dock') {const m = Math.ceil(R.tk.at - now()); l2 = m > 0 ? `${dayText(R.tk.at, now())} ${hhmm(R.tk.at)} 开船 · 还有 ${m} 游戏分钟 · Y 导览可跳到开船 / Shift 快进` : '马上开船';}
      else if (R.st === 'sail' && R.route) {const r = ROUTES[R.route]; if (R.hold > 0) l2 = `正在 ${spotText(R.route, r.stops[R.si][1])[0]} · 停 ${Math.ceil(R.hold)} 秒`;
        else {const nx = R.si < r.stops.length ? spotText(R.route, r.stops[R.si][1])[0] : '东渡码头', d = (R.si < r.stopS.length ? r.stopS[R.si] : r.len) - R.s; l2 = `下一站：${nx} · 约 ${Math.max(1, Math.round(d / VMAX / 60 / (shift || autoFF() ? FF : 1)))} 分钟 · ${(R.v * 1.944).toFixed(0)} 节${shift || autoFF() ? ' · 快进 ×6' : ''}${canEarly() ? ' · 按 F 提前靠岸' : ''}`;}}
      else l2 = '靠港中';
      bar.innerHTML = `<b>鼓浪屿号 · ${R.route ? ROUTES[R.route].name : R.tk ? ROUTES[R.tk.r].name : ''}</b>${l2}`; bar.style.display = 'block';
    } else bar.style.display = 'none';
    // F 提示
    cur = null;
    if (club || !P || cut || booking.busy() || !here || !(ctx.getMode && ctx.getMode() === 'walk')) {show(); return;}
    if (R.seat) {show(R.scope ? '放下望远镜' : '起身', ''); return;}
    const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw); let bd = 1e9;
    for (const o of IA) {const w = CS.ia[o.k] || iaW(o.k); if (!w || Math.abs(w[1] - P.y) > 1.6) continue; const dx = w[0] - P.x, dz = w[2] - P.z, d = Math.hypot(dx, dz); if (d > o.r) continue; const dot = (dx * fx + dz * fz) / (d || 1); if (d > 1 && dot < .2) continue; const sc = d - dot * .6; if (sc < bd) {bd = sc; cur = o;}}
    if (!cur && canEarly()) cur = EARLY;
    if (cur) {const [a, b] = cur.label(); show(a, b);} else show();
  });

  const api = {buy, openBooking, skipToDeparture, bookingBusy: booking.busy, ckLabel, passText, boardPos, onBoard, deckList, deckGo, liftTo, interact: k => {const o = IA.find(o => o.k === k); if (o) o.act();}, sailing: () => R.st !== 'dock', state: () => ({st: R.st, tk: R.tk, route: R.route, s: Math.round(R.s), v: R.v, si: R.si, hold: R.hold, onboard: R.onboard, seat: R.seat && R.seat.k}), R, ROUTES,
    dbg: {depart: () => {if (!R.tk) R.tk = {r: 'A', at: now(), buffet: false, drink: false}; depart();}, jump: s => {R.s = s; const r = ROUTES[R.route]; R.si = r.stopS.filter(x => x < s).length; const [x, z] = posAt(r, s); setPose(x, z, faceAt(r, s));}, home: () => {setPose(HOME.x, HOME.z, HOME.f); R.st = 'dock';}, iaW}};
  console.log(`坐邮轮：环鼓浪屿 ${(ROUTES.A.len / 1000).toFixed(1)} 公里、鹭江夜游 ${(ROUTES.B.len / 1000).toFixed(1)} 公里，船上互动 ${IA.length} 个`);
  return ctx.cruiseRide = api;
}

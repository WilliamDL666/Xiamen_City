import {finds,findURL,mini} from './scene_icons.js?v=990';
import {makeTaskRewards,taskReward} from './task_rewards.js?v=990';
// ---------- 城里的任务点（单机一期，总规划第六节；数据 data/content/taskpoints.json，第一批 60 个）----------
// 街上站着发任务的街坊：头顶一块上下浮的「！」牌子，接了变「…」，做完牌子就没了；离玩家 150 米外不摆出来。
// 走近按 F 弹对话卡（开场白 → 接受 / 下次再说）；一次最多同时接 3 个；接了借 quest.js 的追踪卡、光柱、指路箭头指过去（追踪键 tp:编号）。
// 步骤：go 走到某处（可交东西、拿东西、带人跟着走）、back 回发任务的人那儿、find 一片区域里找三样东西、photo 到某处拍照（photo 事件）、ev 等现有玩法事件
//   （fish_catch、job_shift、buy、cat_feed、sea_trip、metro、cruise、sport……只听已有事件，不改别的玩法）。
// 做完发钱 + 居民信用分（存 xm.credit，身份证要用），发 ctx.emit('taskpoint_done', {id, credit})；进度存 xm.taskpoints；标了 repeat 的过 3 个游戏日能再接。
// 对外：ctx.taskpoints = {list, tracked(key), mapEntries(), go(id), phoneHTML(), count(), credit(), accept(id), drop(id), state()}
import {makeToy} from './toy.js?v=990';

const MAXACC = 3, SHOW = 150, AGAIN = 3;
const TYPE_N = {deliver: '跑腿', guide: '指路', find: '找东西', photo: '拍照', play: '帮个忙'};
const WHEN_N = {day: '白天', night: '晚上', rain: '雨天'};

export async function makeTaskPoints(ctx, api = {}) {
  const {THREE, scene} = ctx, PI = Math.PI;
  for (let n = 0; n < 120 && !(ctx.game && ctx.game.day && ctx.wallet && ctx.on && ctx.ground); n++) await new Promise(r => setTimeout(r, 500));
  const G = ctx.game; if (!G || !ctx.on) return null;
  let D;
  try {D = await (await fetch('./data/content/taskpoints.json?v=990', {cache: 'no-cache'})).json();} catch (e) {console.warn('任务点数据没读到', e); return null;}
  const LIST = (D.points || []).filter(p => p && p.id && Array.isArray(p.at) && Array.isArray(p.steps) && p.steps.length);
  const EXT = new Map(), isExt = id => String(id).startsWith('ct:');   // 外来的活：会找你的人（contacts.js）派的，步骤在这里跑，接活、期限、发钱归它自己管；编号以 ct: 开头
  const byId = id => LIST.find(p => p.id === id) || EXT.get(id);
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const store = {get(k, d) {try {const v = localStorage.getItem('xm.' + k); return v === null ? d : JSON.parse(v);} catch (e) {return d;}}, set(k, v) {try {localStorage.setItem('xm.' + k, JSON.stringify(v));} catch (e) {}}};
  // 存档：acc 已接 {id: {s 第几步, c 事件计数, f 找到的序号}}、done 做完过 {id: {n 次数, d 哪天}}、bag 小背包 {东西: 任务编号}
  const S = Object.assign({acc: {}, done: {}, bag: {}}, store.get('taskpoints', {}));
  S.acc = S.acc || {}; S.done = S.done || {}; S.bag = S.bag || {};
  for (const id of Object.keys(S.acc)) if (!byId(id) && !isExt(id)) delete S.acc[id];   // ct: 的等 contacts.js 来认领
  const save = () => store.set('taskpoints', S);
  const rewards=makeTaskRewards(ctx,S.done);
  const rewardText=p=>{if(p.ext)return `¥${p.reward.money} · 信用 +${p.reward.credit}`+(p.left?' · '+p.left():'');const r=p.reward||{},extra=taskReward(p);return `¥${+r.money||0} · 信用 +${+r.credit||0}`+(extra.kind==='money'?'':' · '+extra.text);};
  const credit = () => +store.get('credit', 0) || 0;
  const day = () => G.day();
  const mode = () => (api.getMode ? api.getMode() : ctx.getMode ? ctx.getMode() : 'walk');
  const me = () => {const m = mode(); return m === 'drive' ? (api.drive ? api.drive.S : ctx.drive && ctx.drive.S) : m === 'walk' ? (api.P || ctx.__P) : null;};
  const night = () => (G.isNight ? G.isNight() : (ctx.getTod && ctx.getTod() === 'night'));
  const rainy = () => (ctx.weather && 'rain' in ctx.weather ? !!ctx.weather.rain : null);   // 还没有天气系统：雨天任务先当全天都有

  // ---------- 能不能接 ----------
  const accN = () => Object.keys(S.acc).filter(id => !isExt(id)).length;
  function cooling(p) {const d = S.done[p.id]; if (!d) return 0; if (!p.repeat) return -1; const left = AGAIN - (day() - d.d); return left > 0 ? left : 0;}   // -1 = 做完了不能再接；>0 = 还要等几天
  function timeOK(p) {
    if (p.ch && ctx.story && !ctx.story.core.S.all && (ctx.story.core.cur()?.ci ?? 99) + 1 < p.ch) return false;   // ch：主线到第几章才出现（码头的陈小姐等第一章做完）
    const w = p.when || []; if (!w.length) return true;
    const r = rainy();
    return w.some(k => k === 'night' ? night() : k === 'day' ? !night() : k === 'rain' ? r !== false : true);
  }
  const offered = p => !S.acc[p.id] && cooling(p) === 0 && timeOK(p);   // 街上头顶「！」、小地图标图标

  // ---------- 小人 ----------
  const TOY = makeToy(THREE);
  const root = new THREE.Group(); root.name = 'taskpoints'; scene.add(root);
  const standY = (x, z) => {
    const g = ctx.ground(x, z); let best = g > .45 ? g : -1e9;
    for (const s of ctx.surfaces || []) {const h = s(x, z, Math.max(g, 0) + 2); if (h != null && h <= Math.max(g, 0) + 2.2 && h > best) best = h;}
    return best > -1e8 ? best : Math.max(g, 0);
  };
  const free = (x, z) => {   // 万一落在楼里 / 墙里（检查脚本看不到的地标模型），往外找一块能站的地
    if (!ctx.blocked) return [x, z];
    for (let r = 0; r < 16; r += 1) for (let a = 0; a < 12; a++) {const px = x + Math.cos(a / 12 * 2 * PI) * r, pz = z + Math.sin(a / 12 * 2 * PI) * r, y = standY(px, pz); if (y > -.5 && !ctx.blocked(px, pz, y + .5)) return [px, pz]; if (!r) break;}
    return [x, z];
  };
  const hash = s => {let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h;};
  const PAL = ['#3f7faf', '#c8553d', '#4f6b3a', '#e2a54c', '#6a4fc8', '#5f8f9f', '#d98a4a', '#8a6a4a'];
  const lookOf = (name, look) => look || {shirt: PAL[hash(name) % PAL.length], pants: ['#3a3a3a', '#2b3a55', '#2f2a24'][hash(name + 'p') % 3], hair: '#2a1d18'};
  function person(look) {const av = TOY.chibi(look || {}); av.traverse(m => {if (m.isMesh) m.castShadow = true;}); return av;}
  // 头顶的牌子：「！」橙色、「…」蓝灰；三张贴图大家共用
  function signTex(txt, bg) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d');
    q.fillStyle = 'rgba(0,0,0,.18)'; q.beginPath(); q.arc(64, 68, 50, 0, 7); q.fill();
    q.fillStyle = bg; q.beginPath(); q.arc(64, 62, 50, 0, 7); q.fill(); q.lineWidth = 7; q.strokeStyle = '#fff8ec'; q.stroke();
    q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '900 68px "Microsoft YaHei",sans-serif'; q.fillText(txt, 64, txt === '！' ? 66 : 54);
    const t = ctx.ctex ? ctx.ctex(c, false) : new THREE.CanvasTexture(c); return t;
  }
  const SIGN = {'!': signTex('！', '#ff7a45'), '…': signTex('…', '#5b7fb0')};
  const signMat = k => {const m = new THREE.SpriteMaterial({map: SIGN[k], transparent: true, depthWrite: false}); m.userData.toy = true; return m;};
  const SM = {'!': signMat('!'), '…': signMat('…')};
  // 找东西：每样东西一个浮着的小图标（表情字），离 60 米内才出来
  const ICON = new Map();
  function iconMat(ic,name) {
    const src = findURL(name);
    if(src){
      if(ICON.has(src))return ICON.get(src);
      const texture=new THREE.TextureLoader().load(src);texture.colorSpace=THREE.SRGBColorSpace;
      const sprite=new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false});
      sprite.userData.toy=true;ICON.set(src,sprite);return sprite;
    }
    if (ICON.has(ic)) return ICON.get(ic);
    const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d');
    const g = q.createRadialGradient(64, 64, 10, 64, 64, 62); g.addColorStop(0, 'rgba(255,240,200,.95)'); g.addColorStop(.6, 'rgba(255,200,120,.45)'); g.addColorStop(1, 'rgba(255,200,120,0)');
    q.fillStyle = g; q.fillRect(0, 0, 128, 128);
    q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '72px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; q.fillText(ic || '❔', 64, 70);
    const m = new THREE.SpriteMaterial({map: ctx.ctex ? ctx.ctex(c, false) : new THREE.CanvasTexture(c), transparent: true, depthWrite: false}); m.userData.toy = true; ICON.set(ic, m); return m;
  }

  // 每个任务点运行时的东西：giver 发任务的人、sign 牌子、hx/hz 站的位置（可能被 free 挪过一点）
  for (const p of LIST) {p.hx = p.at[0]; p.hz = p.at[1];}
  function ensureGiver(p) {
    if (p.giver) return;
    const [x, z] = free(p.at[0], p.at[1]); p.hx = x; p.hz = z; p.hy = standY(x, z);
    const av = person(p.npc && p.npc.look); av.position.set(x, p.hy, z); av.rotation.y = hash(p.id) % 628 / 100; root.add(av); p.giver = av;
    const sg = new THREE.Sprite(SM['!']); sg.scale.set(.95, .95, 1); sg.position.set(x, p.hy + 2.35, z); root.add(sg); p.sign = sg;
    if (ctx.addObs) ctx.addObs(x, z, .3, 1.6);
  }
  const extra = new Map();   // 收件人、跟着走的人、找的东西：key → {o, x, z, linger}
  function extraAt(key, make) {let e = extra.get(key); if (!e) {e = make(); extra.set(key, e); root.add(e.o);} return e;}
  function dropExtra(key) {const e = extra.get(key); if (e) {root.remove(e.o); extra.delete(key);}}

  // ---------- 步骤 ----------
  const stepOf = p => {const a = S.acc[p.id]; return a ? p.steps[a.s] : null;};
  const followerKey = p => p.id + ':with';
  function stepAt(p, s) {   // 当前这一步该往哪儿走（光柱、箭头、小地图）
    if (!s) return null;
    if (s.k === 'back') return {x: p.hx, z: p.hz, n: p.npc.n};
    if (s.k === 'ev') {
      const P = ctx.play, r = s.play && P && P.resolve && P.resolve(s.play); if (r) return {x: r.x, z: r.z, n: r.n || p.n};
      if (s.stall != null) {const me0 = me() || {x: p.hx, z: p.hz}; let b = null, bd = 1e18; for (const t of ctx.stalls || []) if (t.kind === s.stall) {const d = (t.x - me0.x) ** 2 + (t.z - me0.z) ** 2; if (d < bd) {bd = d; b = t;}} if (b) return {x: b.x, z: b.z, n: b.name || (s.stall ? '手信摊' : '小吃摊')};}
    }
    if (s.goods) {   // 手上货还不够：先指去进货的地方
      const T = ctx.trade?.core, a = S.acc[p.id], f = T?.place(s.from), n = g => [...T.hold('cart'), ...T.hold('car')].reduce((t, l) => t + (l.g === g && l.at && l.at !== s.p ? l.n : 0), 0);
      if (f && Object.keys(s.goods).some(g => n(g) < s.goods[g] - (a?.g?.[g] || 0))) return {x: f.x, z: f.z, n: f.n};
    }
    if (s.ev === 'trade_trip' && ctx.trade?.loaded?.()) return null;   // 有货时交易行自己带路
    if (Array.isArray(s.at)) return {x: s.at[0], z: s.at[1], n: s.who || (s.k === 'find' ? '找东西的地方' : s.k === 'photo' ? '拍照的地方' : p.n)};
    return null;
  }
  function stepText(p) {
    const a = S.acc[p.id], s = stepOf(p); if (!s) return '';
    if (s.k === 'find') {const f = a.f || []; return s.t + `（${f.length} / ${s.items.length}：` + s.items.map((it, i) => (f.includes(i) ? '✓' : '') + it.n).join('、') + '）';}
    if (s.goods) return s.t + '（' + Object.keys(s.goods).map(g => `${s.goodsN?.[g] || g} ${Math.min(s.goods[g], a.g?.[g] || 0)} / ${s.goods[g]}`).join('，') + '）';
    if (s.k === 'ev' && (s.n || 1) > 1) return s.t + `（${a.c || 0} / ${s.n}）`;
    if (s.k === 'back') return s.t || '回去找' + p.npc.n;
    return s.t;
  }
  function refresh() {
    save();
    if (ctx.quests && ctx.quests.renderTrack) ctx.quests.renderTrack();
    if (ctx.phoneUI && ctx.phoneUI.open && ctx.phoneUI.page === 'task') ctx.phoneUI.render();
  }
  function accept(id) {
    const p = byId(id); if (!p || S.acc[id]) return false;
    if (accN() >= MAXACC) {toast('手上的事太多了', `一次最多接 ${MAXACC} 件，先做完一件再来`); return false;}
    if (!offered(p)) return false;
    S.acc[id] = {s: 0, c: 0, f: [], t: day()};
    if (p.give) S.bag[p.give] = id;
    if (ctx.quests && ctx.quests.setTrack) ctx.quests.setTrack('tp:' + id);
    toast('接下了 · ' + p.n, (p.give ? `拿到「${p.give}」 · ` : '') + stepText(p));
    refresh(); return true;
  }
  function clearBag(id) {for (const k of Object.keys(S.bag)) if (S.bag[k] === id) delete S.bag[k];}
  function release(p) {   // 跟着走的人、收件人：玩家走开 60 米再收掉（不在眼前凭空消失）；发任务的人等玩家走远了回原位
    for (const [k, e] of extra) if (k.startsWith(p.id + ':')) {if (k.includes(':it:')) dropExtra(k); else e.linger = true;}
    if (p.giver && p.walking) {p.walking = false; p.homing = true;}
  }
  function retrack(id) {
    if (!ctx.quests || !ctx.quests.Q || ctx.quests.Q.track !== 'tp:' + id) return;
    const next = Object.keys(S.acc)[0]; ctx.quests.setTrack(next ? 'tp:' + next : 'main');
  }
  function drop(id) {
    const p = byId(id); if (!p || !S.acc[id]) return false;
    if (p.ext) return p.onDrop();   // 退不退、扣不扣信用由 contacts.js 决定，它会再叫 ext.stop
    delete S.acc[id]; clearBag(id); release(p); retrack(id);
    toast('放下了 · ' + p.n, '想做的时候再去找' + p.npc.n); refresh(); return true;
  }
  function advance(p) {
    const a = S.acc[p.id], s = p.steps[a.s];
    if (s && (s.follow || s.with)) {const f = s.follow ? p.giver : extra.get(followerKey(p)); if (s.follow) {p.walking = false; p.homing = true;} else if (f) f.linger = true;}
    a.s++; a.c = 0; a.f = []; delete a.g; delete a.miss;
    if (a.s >= p.steps.length) {finish(p); return;}
    const n = p.steps[a.s];
    if (n.with) spawnFollower(p, n);
    if (n.follow) p.walking = true;
    toast('下一步 · ' + p.n, stepText(p)); refresh();
  }
  function finish(p) {
    if (p.ext) {stopExt(p.id); p.onFinish(); return;}
    const r = p.reward || {}, m = +r.money || 0, c = +r.credit || 0;
    delete S.acc[p.id]; clearBag(p.id);
    const d = S.done[p.id] || {n: 0}; d.n++; d.d = day(); S.done[p.id] = d;
    save(); store.set('credit', credit() + c);   // 先记完成再发钱：钱包记账会刷新手机，不能重入后重复发
    if (m && ctx.wallet) ctx.wallet.add(m, '任务点 · ' + p.n);
    const extraReward=rewards.finish(p);
    release(p);
    const line = `居民信用分 +${c}` + (extraReward ? ' · '+extraReward : '') + (p.npc.done ? ` · ${p.npc.n}：「${p.npc.done}」` : '');
    if (ctx.quests && ctx.quests.banner) ctx.quests.banner('任务点完成', p.n, m, line); else toast('任务点完成 · ' + p.n, line);
    try {ctx.emit && ctx.emit('taskpoint_done', {id: p.id, credit: c});} catch (e) {console.error(e);}
    retrack(p.id); refresh();
  }
  function spawnFollower(p, s) {
    const P = me() || {x: p.hx, z: p.hz}, k = followerKey(p);
    dropExtra(k);
    const e = extraAt(k, () => ({o: person(lookOf(s.with.n, s.with.look)), x: p.hx + 1.2, z: p.hz + 1.2, name: s.with.n}));
    e.x = p.hx + 1.2; e.z = p.hz + .8; e.o.position.set(e.x, standY(e.x, e.z), e.z); e.o.visible = true; e.linger = false;
    void P;
  }

  // ---------- 事件 ----------
  function match(s, v) {
    if (s.eq != null) return v === s.eq || !!(v && typeof v === 'object' && v.id === s.eq);
    if (s.re) {try {return typeof v === 'string' && new RegExp(s.re).test(v);} catch (e) {return false;}}
    if (s.has) return !!v && typeof v === 'object' && Object.keys(s.has).every(k => v[k] === s.has[k]);
    return true;
  }
  function onEv(ev, v) {
    let hit = false;
    for (const id of Object.keys(S.acc)) {
      const p = byId(id), s = p && stepOf(p); if (!s || s.k !== 'ev' || s.ev !== ev || !match(s, v)) continue;
      const a = S.acc[id];
      if (s.goods) {   // 供货：只算从别处进来的（away），几样货不分先后
        const n = s.goods[v?.g] && v.p === s.p ? Math.max(0, Math.floor(+v.away || 0)) : 0; if (!n) continue; hit = true; a.g = a.g || {}; a.g[v.g] = (a.g[v.g] || 0) + n;
        if (Object.keys(s.goods).every(g => (a.g[g] || 0) >= s.goods[g])) advance(p); else {toast(p.n, stepText(p)); refresh();} continue;
      }
      a.c = (a.c || 0) + 1; hit = true;
      if (a.c >= (s.n || 1)) advance(p); else {toast(p.n, stepText(p)); refresh();}
    }
    if (hit) save();
  }
  const EVS = new Set(), listen = p => {for (const s of p.steps) if (s.k === 'ev' && s.ev && !EVS.has(s.ev)) {const ev = s.ev; EVS.add(ev); ctx.on(ev, v => onEv(ev, v));}};
  for (const p of LIST) listen(p);
  ctx.on('photo', () => {
    const P = me() || ctx.__P; if (!P) return;
    for (const id of Object.keys(S.acc)) {const p = byId(id), s = p && stepOf(p); if (s && s.k === 'photo' && Math.hypot(P.x - s.at[0], P.z - s.at[1]) <= (s.r || 50)) {toast('拍到了 · ' + p.n, '这张能交差'); advance(p);}}
  });

  // ---------- 对话卡 + F 提示 ----------
  const css = document.createElement('style');
  css.textContent = `
#tpCard{position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:24;display:none;width:min(440px,92vw);box-sizing:border-box;padding:16px 18px 14px;border-radius:22px;background:var(--ui-cream,#fff8ec);color:var(--ui-ink,#3a3f4b);border:3px solid var(--ui-rim2,#f0d6b8);box-shadow:0 5px 0 var(--ui-rim2,#f0d6b8),0 16px 40px rgba(30,40,70,.28);font:14px/1.6 var(--ui-font,"Microsoft YaHei",sans-serif)}
#tpCard .hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap}#tpCard .hd b{font-size:17px;font-weight:900}#tpCard .hd small{color:var(--ui-dim,#7d7466);font-weight:700}
#tpCard .tg{margin-left:auto;font-size:11px;font-weight:900;padding:2px 9px;border-radius:999px;background:var(--ui-chip,#f5d9c8);color:var(--ui-orange-d,#c9714c)}
#tpCard .say{margin:8px 0 6px;padding:10px 12px;border-radius:14px;background:var(--ui-cream2,#fff2de);font-size:14.5px}
#tpCard .tt{font-weight:900;font-size:15px}#tpCard .st{font-size:12.5px;color:var(--ui-dim,#7d7466)}
#tpCard .rw{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 10px}#tpCard .rw span{font-size:12px;font-weight:900;padding:3px 10px;border-radius:999px;background:var(--ui-chip,#f5d9c8)}
#tpCard .bt{display:flex;gap:10px}#tpCard button{flex:1;height:42px;border-radius:999px;font:900 15px/1 var(--ui-font,"Microsoft YaHei",sans-serif);cursor:pointer}
#tpCard .ok{border:0;color:#fff;background:linear-gradient(180deg,var(--ui-orange2,#ff9a4d),var(--ui-orange,#ff7a45));box-shadow:0 3px 0 var(--ui-orange-d,#e8612d)}
#tpCard .no{border:2px solid var(--ui-rim2,#f0d6b8);background:var(--ui-hi,#fff3ea);color:var(--ui-ink,#3a3f4b)}
#tpCard button:active{transform:translateY(2px);box-shadow:none}#tpCard .ft{margin-top:8px;font-size:11px;color:var(--ui-dim,#7d7466);text-align:center}
.xtp [data-hidden-go]{width:100%;min-height:40px;border:2px solid var(--ui-orange-d,#c9714c);border-radius:12px;background:var(--ui-orange,#ff7a45);color:#fff;font:900 14px var(--ui-font,"Microsoft YaHei",sans-serif);box-shadow:0 3px 0 var(--ui-orange-d,#c9714c);cursor:pointer}.xtp [data-hidden-go]:active{transform:translateY(3px);box-shadow:none}.xtp [data-hidden-go]:focus-visible{outline:3px solid var(--ui-sky,#70b4d4);outline-offset:3px}.xtp .xq-top{display:block}.xtp .xq-top .xq-r{display:block;white-space:normal;overflow-wrap:anywhere;margin-top:6px}.xtp .xq-s li i{flex:none}.xtp h4{margin:14px 2px 6px;font-size:13px;color:var(--ui-dim,#7d7466)}.xtp .xq-npc{font-size:12px;color:var(--ui-text2,#7d7466);margin:2px 0 4px}`;
  document.head.appendChild(css);
  const card = document.createElement('div'); card.id = 'tpCard'; document.body.appendChild(card);
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let prK = '', cardP = null, near = null, okFn = null;
  const prompt = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  const tagOf = p => [p.area, TYPE_N[p.type]].concat((p.when || []).map(w => WHEN_N[w] + (w === 'rain' && rainy() === null ? '（天气还没做）' : ''))).filter(Boolean).join(' · ');
  function closeCard() {card.style.display = 'none'; cardP = null; okFn = null;}
  function openCard(p) {
    const a = S.acc[p.id], cd = cooling(p), r = p.reward || {};
    let say = p.npc.say, body = '', btn = '';
    okFn = null;
    if (a) {say = '还在等你哦，' + stepText(p); btn = `<button class="ok" data-tpc="track">追踪这件事</button><button class="no" data-tpc="drop">放下不做了</button>`;}
    else if (cd !== 0) {say = p.npc.done || '上回多谢你啦！'; body = `<div class="st">${cd > 0 ? `过 ${cd} 个游戏日再来，${esc(p.npc.n)}还有事找你` : '这件事已经办完了'}</div>`; btn = `<button class="no" data-tpc="close">好</button>`;}
    else if (accN() >= MAXACC) {body = `<div class="tt">${esc(p.n)}</div><div class="st">你手上已经有 ${MAXACC} 件事了，先做完一件再来找${esc(p.npc.n)}。</div>`; btn = `<button class="no" data-tpc="close">好，等下再来</button>`;}
    else {
      body = `<div class="tt">${esc(p.n)}</div><div class="st">第一步：${esc(p.steps[0].t || '')}${p.give ? ` · 会拿到「${esc(p.give)}」` : ''}</div>
<div class="rw"><span>💰 ¥${+r.money || 0}</span><span>🪪 居民信用分 +${+r.credit || 0}</span>${taskReward(p).kind!=='money'?`<span>${esc(taskReward(p).text)}</span>`:''}${p.repeat ? '<span>做完过 3 天能再接</span>' : ''}</div>`;
      btn = `<button class="ok" data-tpc="ok">接受（1）</button><button class="no" data-tpc="close">下次再说（2）</button>`; okFn = () => {closeCard(); accept(p.id);};
    }
    body += finds(p, a);
    card.innerHTML = `<div class="hd"><b>${esc(p.npc.n)}</b><small>${esc(p.npc.role || '')}</small><span class="tg">${esc(tagOf(p))}</span></div><div class="say">「${esc(say)}」</div>${body}<div class="bt">${btn}</div><div class="ft">按 1 / Enter 接受 · 2 / Esc 关掉 · 走开自动收起</div>`;
    card.style.display = 'block'; cardP = p; prompt();
    try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}
  }
  card.addEventListener('click', e => {
    const b = e.target.closest('[data-tpc]'); if (!b || !cardP) return; const p = cardP, k = b.dataset.tpc;
    if (k === 'ok' && okFn) okFn(); else if (k === 'track') {closeCard(); if (ctx.quests) ctx.quests.setTrack('tp:' + p.id); refresh(); toast('开始追踪 · ' + p.n, stepText(p));} else if (k === 'drop') {closeCard(); drop(p.id);} else closeCard();
  });
  addEventListener('keydown', e => {
    if (cardP) {
      if (e.code === 'Escape' || e.code === 'Digit2' || e.code === 'Numpad2' || e.code === 'KeyF') {closeCard(); e.stopImmediatePropagation(); e.preventDefault(); return;}
      if ((e.code === 'Enter' || e.code === 'Digit1' || e.code === 'Numpad1') && okFn) {okFn(); e.stopImmediatePropagation(); e.preventDefault(); return;}
      return;
    }
    if (e.code !== 'KeyF' || e.repeat || !near || mode() !== 'walk') return;
    openCard(near); e.stopImmediatePropagation(); e.preventDefault();
  }, true);

  (ctx.fTake = ctx.fTake || []).push(() => !!near || !!cardP);

  // ---------- 每帧 ----------
  let tt = 0, tick = 0;
  const legs = (o, sp, t) => {const u = o.userData || {}, sw = sp > .3 ? Math.sin(t * 9) * .55 : 0; (u.legs || []).forEach((l, i) => {l.rotation.x = i ? -sw : sw;}); (u.arms || []).forEach((l, i) => {l.rotation.x = i ? sw * .7 : -sw * .7;});};
  function follow(o, P, dt, ent) {   // 跟着玩家走：拖在后面 1.8 米；离太远（开车、传送）就直接跟到身边
    const m = mode(); if (m === 'fly') {o.visible = false; return;}
    if (m === 'drive') {o.visible = false; ent.inCar = true; return;}   // 坐你的车
    o.visible = true;
    let x = o.position.x, z = o.position.z; const dx = P.x - x, dz = P.z - z, d = Math.hypot(dx, dz);
    if (ent.inCar || d > 30) {ent.inCar = false; x = P.x - 1.6; z = P.z - 1.2; o.position.set(x, P.y, z); return;}
    let sp = 0;
    if (d > 1.8) {sp = Math.min(9, 1.4 + (d - 1.8) * 2.2); const st = Math.min(d - 1.8, sp * dt); x += dx / d * st; z += dz / d * st; o.rotation.y = Math.atan2(dx, dz);}
    o.position.set(x, o.position.y + (P.y - o.position.y) * Math.min(1, dt * 6), z); legs(o, sp, tt);
  }
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    tt += dt; tick -= dt;
    if (root.parent !== scene) scene.add(root);   // 城市地块卸载时可能把同时加进场景的东西一起摘掉：挂回去
    const P = ctx.__P, m = mode(), Q = me() || P;
    // 0.4 秒一次：摆人 / 收人（150 米内才摆）、到达判定
    if (tick <= 0 && Q) {
      tick = .4;
      for (const p of LIST) {
        const d = Math.hypot(Q.x - p.hx, Q.z - p.hz), acc = !!S.acc[p.id], show = d < SHOW && (acc || timeOK(p) || p.walking);
        p.av0 = offered(p);
        if (show) ensureGiver(p);
        if (p.giver) {
          if (p.homing && Math.hypot(Q.x - p.giver.position.x, Q.z - p.giver.position.z) > 120) {p.homing = false; p.giver.position.set(p.hx, p.hy, p.hz); legs(p.giver, 0, 0);}
          const vis = p.walking ? p.giver.visible : (acc || timeOK(p) || p.homing) && Math.hypot(Q.x - p.giver.position.x, Q.z - p.giver.position.z) < SHOW;   // 只在晚上 / 白天出来的人，时间不对就不站街
          if (!p.walking) p.giver.visible = vis;
          p.sign.visible = vis && (p.av0 || acc) && !p.walking;
          if (p.sign.visible) {const k = acc ? '…' : '!'; if (p.sign.material !== SM[k]) p.sign.material = SM[k];}
        }
      }
      for (const [k, e] of [...extra]) if (e.linger && Math.hypot(Q.x - e.o.position.x, Q.z - e.o.position.z) > 60) dropExtra(k);
      // 到达：go / back
      if (m !== 'fly') for (const id of Object.keys(S.acc)) {
        const p = byId(id), s = p && stepOf(p); if (!s || (s.k !== 'go' && s.k !== 'back')) continue;
        const tx = s.k === 'back' ? p.hx : s.at[0], tz = s.k === 'back' ? p.hz : s.at[1], r = (s.r || (s.k === 'back' ? p.ext ? 6 : 4 : 6)) + (m === 'drive' ? 6 : 0);
        if (Math.hypot(Q.x - tx, Q.z - tz) > r) continue;
        if (s.need && !S.bag[s.need]) {const a = S.acc[id]; if (!a.miss) {a.miss = 1; toast('东西不见了', `「${s.need}」不在身上，在手机任务点里放下这件事，再去找${p.npc.n}重新接`);} continue;}
        if (s.need) delete S.bag[s.need];
        if (s.get) S.bag[s.get] = id;
        if (s.say) toast((s.who || p.npc.n) + '：', s.say + (s.get ? ` · 拿到「${s.get}」` : ''));
        else if (s.get) toast('拿到了', `「${s.get}」`);
        if (s.with || s.follow) {const nm = s.with ? s.with.n : p.npc.n; toast('到了 · ' + nm, '「多谢你带路！」');}
        advance(p);
      }
    }
    if (!Q) {prompt(); return;}
    // 牌子上下浮
    for (const p of LIST) if (p.sign && p.sign.visible) p.sign.position.y = p.giver.position.y + 2.35 + Math.sin(tt * 2.4 + p.hx) * .12;
    // 收件人：当前这一步是 go 且写了 who，近了才摆出来
    for (const id of Object.keys(S.acc)) {
      const p = byId(id), a = S.acc[id], s = p && stepOf(p); if (!s) continue;
      if (s.k === 'go' && s.who) {
        const k = id + ':who:' + a.s, d = Math.hypot(Q.x - s.at[0], Q.z - s.at[1]);
        if (d < SHOW) {const e = extraAt(k, () => {const o = person(lookOf(s.who)); const [x, z] = free(s.at[0], s.at[1]); o.position.set(x, standY(x, z), z); o.rotation.y = hash(s.who) % 628 / 100; return {o};}); e.o.visible = true; e.linger = false;}
        else if (extra.has(k)) extra.get(k).o.visible = false;
      }
      if ((s.with || s.follow) && P) {const f = s.follow ? (ensureGiver(p), p.giver) : (extra.get(followerKey(p)) || (spawnFollower(p, s), extra.get(followerKey(p)))).o; if (s.follow) p.walking = true; follow(f, P, dt, s.follow ? p : extra.get(followerKey(p)));}
      // 找东西：60 米内出图标，走到 2.2 米内捡起来
      if (s.k === 'find') {
        const f = a.f || (a.f = []);
        s.items.forEach((it, i) => {
          const k = id + ':it:' + i; if (f.includes(i)) {dropExtra(k); return;}
          const d = Math.hypot(Q.x - it.at[0], Q.z - it.at[1]);
          if (d < 60) {const e = extraAt(k, () => {const o = new THREE.Sprite(iconMat(it.ic,it.n)); o.scale.set(.9, .9, 1); const y = standY(it.at[0], it.at[1]); o.position.set(it.at[0], y + .75, it.at[1]); return {o, y};}); e.o.visible = true; e.o.position.y = e.y + .75 + Math.sin(tt * 3 + i) * .12;}
          else if (extra.has(k)) extra.get(k).o.visible = false;
          if (d < 2.2 && m === 'walk') {f.push(i); dropExtra(k); const left = s.items.length - f.length; toast('找到了 · ' + it.n, left ? `还差 ${left} 样` : '三样都找齐了'); if (!left) advance(p); else refresh();}
        });
      }
    }
    // 发任务的人：站着轻轻晃、F 提示
    near = null;
    if (cardP) {if (!P || m !== 'walk' || Math.hypot(P.x - cardP.hx, P.z - cardP.hz) > 5 && !cardP.walking) closeCard(); prompt(); return;}
    if (m !== 'walk' || !P || ctx.story?.mute?.() || ctx.ticketUI?.isOpen) {prompt(); return;}   // 主线的人先说；买票窗开着时不抢
    let bd = 2.6;
    for (const p of LIST) {if (!p.giver || !p.giver.visible || p.walking) continue; const d = Math.hypot(P.x - p.giver.position.x, P.z - p.giver.position.z); if (d < bd && Math.abs(P.y - p.giver.position.y) < 2.5) {bd = d; near = p;}}
    if (near) {const a = S.acc[near.id]; prompt(a ? `和${near.npc.n}说话` : near.av0 ? `${near.npc.n}有事找你` : `和${near.npc.n}聊两句`, a ? stepText(near) : `${near.npc.role || ''} · ${near.n}`);}
    else prompt();
  });

  // ---------- 追踪卡（quest.js tracked() 调）----------
  function tracked(key) {
    const id = String(key || '').replace(/^tp:/, ''), p = byId(id), a = p && S.acc[id]; if (!a) return null;
    const s = stepOf(p), at = stepAt(p, s);
    let c = a.s, n = p.steps.length;
    if (s && s.k === 'find') {c = a.s * 3 + (a.f || []).length; n = p.steps.length * 3;}
    return {lb: (p.ext ? '街坊 · ' : '任务点 · ') + p.area, t: p.n, d: stepText(p), c, n, at, r: (p.reward || {}).money || 0, key: 'tp:' + id, tp: p};
  }

  // ---------- 任务地图：按实时状态提供标记，传送统一走去玩 ----------
  function meetingPoint(p){
    for(let i=0;i<12;i++){const angle=i*Math.PI/6,x=p.hx+Math.cos(angle)*1.8,z=p.hz+Math.sin(angle)*1.8,y=standY(x,z);if(Math.abs(y-standY(p.hx,p.hz))<1.5&&!ctx.blocked?.(x,z,y)&&!ctx.blocked?.(x,z,ctx.ground(x,z)))return {x,z,y,n:p.npc.n,yaw:Math.atan2(p.hx-x,p.hz-z)};}
    return {x:p.hx+1.8,z:p.hz,n:p.npc.n,yaw:-Math.PI/2};
  }
  function go(id) {
    const p=byId(id);if(!p)return false;
    const a=S.acc[id];if(!a&&!offered(p)){toast('这件事现在不能接','时间、冷却或完成状态已经改变');return false;}
    const step=a&&stepOf(p),at=a?stepAt(p,step):meetingPoint(p);
    const ok=step?.play?ctx.play?.go(step.play):at&&ctx.play?.goTo(at);
    if(ok){if(a)ctx.quests?.setTrack('tp:'+id);ctx.phoneUI?.toggle(false);toast('到了 · '+p.n,a?stepText(p):'走近按 F 和'+p.npc.n+'说话');}return !!ok;
  }
  function mapEntries(){
    const out=[];
    for(const p of LIST){const a=S.acc[p.id];if(!a&&(!offered(p)||accN()>=MAXACC))continue;
      const at=a?stepAt(p,stepOf(p)):{x:p.hx,z:p.hz};if(!at)continue;
      out.push({id:'tp:'+p.id,x:at.x,z:at.z,n:(a?'进行中 · ':'')+p.n,d:a?stepText(p):p.npc.n+'：'+p.npc.say,reward:rewardText(p),kind:taskReward(p).kind,go:()=>go(p.id)});
    }return out.concat(rewards.hidden());
  }
  function cluesHTML(){return '<h4>线索手账 · 每条链集齐三条</h4>'+rewards.chains().map(c=>`<article class="xq"><h3 class="xq-t">${esc(c.n)} · ${c.clues.length} / 3</h3>${c.sources.map((id,i)=>`<p class="xq-d">${c.clues.includes(id)?'✓ '+esc(c.texts[i]):'待寻找：'+esc(byId(id)?.n||id)}</p>`).join('')}<p class="xq-d">${c.done?'✓ 隐藏任务已完成，纪念品已进背包':c.unlocked?esc(c.d):'集齐后解锁隐藏拍照任务'}</p>${c.unlocked&&!c.done?`<button class="b1" data-hidden-go="${c.id}">带我去隐藏任务 ›</button>`:''}</article>`).join('');}

  // ---------- 手机任务页「任务点」分类（phone_ui.js 调）----------
  const fmtD = d => d == null ? '' : d > 1000 ? (d / 1000).toFixed(1) + ' 公里' : Math.round(d) + ' 米';
  function phoneHTML() {
    const Q = me() || ctx.__P, dist = (x, z) => Q ? Math.hypot(Q.x - x, Q.z - z) : null;
    const trk = ctx.quests && ctx.quests.Q ? ctx.quests.Q.track : '';
    const nDone = LIST.filter(p => S.done[p.id]).length;
    let h = `<section class="xdaily xtp" aria-label="任务点"><div class="xd-head"><span><b>任务点</b><small>街坊找你帮忙：走近头顶有「！」的人按 F · 最多同时接 ${MAXACC} 件</small></span><strong style="white-space:nowrap;flex:none">${nDone} / ${LIST.length}</strong></div>
<div class="xd-bonus"><b>🪪 居民信用分（身份证上会显示）</b><strong>${credit()}</strong></div>`;
    h+=cluesHTML();
    const acc = Object.keys(S.acc).map(byId).filter(Boolean);
    h += `<h4>已接的 · ${accN()} / ${MAXACC}${acc.length > accN() ? ` · 街坊派的 ${acc.length - accN()} 件` : ''}</h4>`;
    if (!acc.length) h += `<div class="card tip">还没接任务点。下面是离你最近的几位街坊，点「带我去」到街坊身边，再按 F 接任务。</div>`;
    for (const p of acc) {
      const a = S.acc[p.id], at = stepAt(p, stepOf(p)), on = trk === 'tp:' + p.id, r = p.reward || {};
      h += `<article class="xq${on ? ' on' : ''}"><div class="xq-top"><span class="xq-tag${on ? '' : ' k'}">${on ? '追踪中' : esc(p.area)}</span><span class="xq-r">${esc(rewardText(p))}</span></div>
<h3 class="xq-t">${esc(p.n)}</h3><div class="xq-npc">${esc(p.npc.n)} · ${esc(p.npc.role || '')}</div>
${finds(p, a)}<ul class="xq-s">${p.steps.map((s, i) => `<li class="${i < a.s ? 'ok' : ''}"><i></i>${esc(i === a.s ? stepText(p) : s.t || (s.k === 'back' ? '回去找' + p.npc.n : ''))}</li>`).join('')}</ul>
<div class="xq-f">${at ? `<span class="xq-at">📍 ${esc(at.n || '')}${dist(at.x, at.z) != null ? ' · ' + fmtD(dist(at.x, at.z)) : ''}</span>` : ''}${Object.keys(S.bag).filter(k => S.bag[k] === p.id).map(k => `<span class="xq-at">${mini(findURL(k)) || '🎒'} ${esc(k)}</span>`).join('')}</div>
<div class="xq-btn">${on ? '<button class="b2" disabled>正在追踪</button>' : `<button class="b2" data-xp="track:tp:${p.id}">追踪</button>`}<button class="b2" data-tp="drop:${p.id}">放下</button></div></article>`;
    }
    const open = LIST.filter(p => p.av0 && !S.acc[p.id]).map(p => ({p, d: dist(p.hx, p.hz)})).sort((x, y) => (x.d || 0) - (y.d || 0)).slice(0, 8);
    h += `<h4>附近没接的</h4>`;
    if (!open.length) h += `<div class="card tip">附近暂时没有人找你帮忙，换个时间（白天 / 晚上）再看看。</div>`;
    for (const {p, d} of open) {
      const r = p.reward || {};
      h += `<article class="xq"><div class="xq-top"><span class="xq-tag k">${esc(tagOf(p))}</span><span class="xq-r">${esc(rewardText(p))}</span></div>
<h3 class="xq-t">${esc(p.n)}</h3>${finds(p)}<p class="xq-d">${esc(p.npc.n)}：「${esc(p.npc.say)}」</p>
<div class="xq-f"><span class="xq-at">📍 ${esc(p.npc.n)} · ${fmtD(d)}</span></div><div class="xq-btn"><button class="b1" data-tp="nav:${p.id}">带我去 ›</button></div></article>`;
    }
    const later = LIST.filter(p => !S.acc[p.id] && cooling(p) === 0 && !timeOK(p)).length;
    h += `<div class="card tip">完成 ${nDone} / ${LIST.length}${later ? ` · 还有 ${later} 位街坊要换个时间（晚上 / 白天）才出来` : ''}。做完的任务有的过 3 个游戏日能再接。</div></section>`;
    return h;
  }
  document.addEventListener('click', e => {
    const hidden=e.target.closest?.('[data-hidden-go]');if(hidden){const task=rewards.hidden().find(t=>t.id==='hidden:'+hidden.dataset.hiddenGo);if(task?.go())ctx.phoneUI?.toggle(false);return;}
    const b = e.target.closest && e.target.closest('[data-tp]'); if (!b) return; e.stopPropagation();
    const [k, id] = b.dataset.tp.split(':'), p = byId(id); if (!p) return;
    if (k === 'drop') drop(id);
    else if (k === 'nav') go(id);
  }, true);

  console.log(`任务点：${LIST.length} 个，已接 ${accN()}，做完 ${Object.keys(S.done).length}，居民信用分 ${credit()}`);
  if (ctx.quests && ctx.quests.renderTrack) ctx.quests.renderTrack();
  // ---------- 外来的活（contacts.js）：add 登记、start 开始、stop 收掉（不发钱）、has 在不在做、text 现在这步、open 说到第几步 ----------
  function stopExt(id) {const p = byId(id); if (!p?.ext || !S.acc[id]) return false; delete S.acc[id]; clearBag(id); release(p); retrack(id); refresh(); return true;}
  const ext = {
    add(p) {p.ext = true; p.hx = p.at[0]; p.hz = p.at[1]; EXT.set(p.id, p); listen(p); const a = S.acc[p.id]; if (a && !(a.s >= 0 && a.s < p.steps.length)) delete S.acc[p.id];},
    start(id, track = true) {const p = byId(id); if (!p?.ext || S.acc[id]) return false; S.acc[id] = {s: 0, c: 0, f: [], t: day()}; if (p.steps[0].with) spawnFollower(p, p.steps[0]); if (track) ctx.quests?.setTrack?.('tp:' + id); refresh(); return true;},
    stop: stopExt, get: byId, has: id => !!S.acc[id], text: id => {const p = byId(id); return p && S.acc[id] ? stepText(p) : '';}, ids: () => Object.keys(S.acc).filter(isExt)};
  return ctx.taskpoints = {ext, list: LIST, tracked, mapEntries, go, rewards, phoneHTML, count: accN, credit, accept, drop, state: () => JSON.parse(JSON.stringify(S))};
}

import {jobCover} from './ui_icons.js?v=1012';
// 打工界面（UI设计 · 2026-12-03）：手机「打工」App、打卡上班提示、上班记分牌、下班结算弹窗。
// 只管界面，不管数据：数据和逻辑在玩法设计的 ctx.work（打工框架）。样式在 ui.css「打工」一节。
// 用法写在共享笔记「UI设计-组件用法.md」第 9 节。
//   ctx.work.jobs() → [{id, title, shop, where, hours:[开门分钟, 打烊分钟], open, pay:{base, per, unit}, lv, rank, xp, xpNext, st, ad, boss:{n}, at, shifts, best, locked, how, ranks}]
//   ctx.work.go(id)   点「去上班」         ctx.work.cur() → 正在上班的岗位 id 或 null
//   xmUI.workIn({job, line})                                   打卡上班提示（走弹窗队列）
//   xmUI.workHud({job, rows:[[名, 值], …], left}) → {set({rows, left}), close()}   右侧 HUD 列顶上的小记分牌
//   xmUI.workResult({job, base, per:{n, amt, unit}, tips, bonus, total, stars, line, lvUp:{lv, rank}, onClose})   下班结算
// 图：横幅 assets/ui/job/job_<id>.webp，老板头像 assets/ui/npc/job_<id>.webp（tools/v2/ui_art_export.py 导出），没有就用色块占位。
import {JOB_ART, NPC_ART} from './ui_art.js?v=1012';
import {picture,board} from './shift_board.js?v=1012';
import {newRoles} from './shift_sites.js?v=1012';
const xmUI = window.xmUI = window.xmUI || {};
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const C = () => window.__v2 && window.__v2.ctx;
const hhmm = m => {m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');};
const yuan = n => '¥ ' + Math.round(n || 0).toLocaleString('zh-CN');

// 每个岗位的占位色、图标、没传 how 时的玩法说明
const LOOK = {
  milktea: {c1: '#9fe3c9', c2: '#3cc8a8', ic: '🧋', how: '看单子选杯型，加茶底、糖、冰、小料，按住鼠标左右甩着摇，摇到绿色区间最好喝，封口递出去。'},
  waiter: {c1: '#f6a58a', c2: '#c8553d', ic: '🍜', how: '客人进门先领座，头上冒气泡就去记单，厨房出菜送到对的桌，吃完收拾、收钱。别让客人等太久。'},
  courier: {c1: '#8cc6f5', c2: '#2f8fe0', ic: '📦', how: '在驿站把包裹分拣上车，一趟 5～8 件。自己规划路线，开车或骑车送到楼门口，按门铃或放进快递柜。'},
  cook: {c1: '#ffc27a', c2: '#f08a24', ic: '🥢', how: '看篮子里的配料，按顺序放进漏勺下锅烫，进度条到点就捞，倒进碗里浇沙茶汤、撒葱。鱿鱼烫久了会老。'},
  // 第二批（玩法设计 12-04 代加，总策划派；UI设计 待命）：img 是横幅先借用的图（还没有专门的 job_*.webp 时用）
  stall: {c1: '#ffb36b', c2: '#d9481f', ic: '🍢', img: 'ui/minigame/bbq/bg_stall.webp', how: '从托盘拖串上烤网，两面都烤到金黄（别烤焦），照单刷酱、撒辣，凑齐一单装袋出餐。'},
  tour: {c1: '#9fd3f5', c2: '#2f7ab8', ic: '🚩', img: 'ui/spot/bgl.jpg', how: '在三丘田码头接团，举着小旗带游客按路线走，到讲解点按 F 讲解；走太快会有人跟丢，路上游客提问按 1~3 回答，答对有小费。'},
};
const fieldGuide={
  stock:'跟着黄圈去三个货区。按 F 看补货单，再按 1～3 选商品，最后回服务台核对小票。',
  bell:'到迎宾处接箱子，记住房号，到客梯交接，再去大堂吧打包餐点。走到黄圈按 F。',
  ground:'把行李送到标出的值机柜台，分辨普通、易碎和超重件。记住第一件的航班与柜号。',
  brew:'按 F 研磨，按数字选豆。指针进金色区域时按 F 停止萃取，再按配方选配料。共四杯。',
  live:'按 F 开始，等指针进入金色区域，按亮起的 1、2、3。每连对四拍多得 ¥2。',
  care:'每走 9 米停下来照顾小麦。喂食、梳毛和擦爪后，带它回店按 F 交还。',
  lens:'按 F 举起相机，拖动镜头，按提示分别拍摄居中、靠左与靠右的人像。空格保存到相册。',
  haul:'自备厢式货车或皮卡。在站点按 F 装好三件物品，上车抵达收件点，停车下车卸货。',
  sail:'工作艇由码头提供。用 W / S 控制速度，A / D 转向，穿过三组浮标后减速返港按 F。',
  catch:'跟着标记到钓位按 F。两次选「卖钱」后收班，卖鱼款另外到账。带走、放生不算交货。'
};
const kind=id=>({tea:'milktea',pet:'care',music:'live',coffee:'brew',photo:'lens',move:'haul',skipper:'sail',fish:'catch',air:'ground'}[id?.split('_')[0]]||id?.split('_')[0]);
const look = id => LOOK[kind(id)] || {c1: '#ffc27a', c2: '#e8612d', ic: '💼', how: ''};
// 总策划 12-07：岗位小图标换成生图（外包任务书 41 第 6 节），没有对应图的用通用公文包
const JOB_IC = {milktea: 'work_milktea', waiter: 'work_waiter', courier: 'work_courier', cook: 'work_noodle', stall: 'work_skewer', tour: 'work_guide'};
const jic = id => newRoles[kind(id)]?picture(newRoles[kind(id)][7],'jic'):`<img class="jic" src="../assets/ui/work/${JOB_IC[kind(id)] || 'work_other'}.webp" alt="">`;
const jobOf = j => typeof j === 'string' ? (jobsAll().find(o => o.id === j) || {id: j}) : (j || {});
function jobsAll() {const W = C() && C().work; try {return W && W.jobs ? W.jobs() || [] : [];} catch (e) {console.error('打工 jobs()', e); return [];}}
const banner = (o, cls = '') => {if(o.art!=null)return '<div class="xwb sh-cover '+cls+'">'+picture(o.art);o={...o,id:o.role||o.id};const L = look(o.id); return `<div class="xwb ${cls}" style="--c1:${L.c1};--c2:${L.c2}"><span class="ph">${jic(o.id)}</span>${L.img && !JOB_ART.has('job_' + o.id) ? `<img src="../assets/${L.img}" alt="" onerror="this.remove()">` : ''}${JOB_ART.has('job_' + o.id) ? `<img src="${jobCover(o.id)}" alt="" onerror="this.remove()">` : ''}`;};
const bossAv = (o, cls = '') => {const L = look(o.id), k = 'job_' + (o.role||o.id); return `<span class="xwav ${cls}" style="--c:${L.c2}">${NPC_ART.has(k) ? `<img src="../assets/ui/npc/${k}.webp" alt="">` : `<b>${esc(((o.boss && o.boss.n) || o.shop || '老板').slice(0, 1))}</b>`}</span>`;};
const hoursTxt = h => h?.[0]===0&&h[1]===1440?'全天营业':h && h.length === 2 ? `${hhmm(h[0])}–${hhmm(h[1])}` : '全天';

const lvBar = o => {const max = !o.xpNext; const pct = max ? 100 : Math.max(4, Math.min(100, (o.xp || 0) / o.xpNext * 100));
  return `<div class="xwlv"><span class="lv">Lv.${o.lv || 1}</span><b>${esc(o.rank || '新人')}</b><i class="bar"><i style="width:${pct}%"></i></i><small>${max ? '满级' : `好评 ${o.xp || 0} / ${o.xpNext}`}</small></div>`;};
const lockLine = o => o.locked ? `<div class="xwlk">🔒 ${esc(o.locked)}</div>` : '';
const stateTag = o => o.locked ? '<em class="tg lock">🔒 未开放</em>' : o.open ? '<em class="tg on">营业中</em>' : '<em class="tg off">已打烊</em>';
const goBtn = (o, cur) => cur === o.id ? '<button class="b1 on" data-xw="go:' + o.id + '">上班中 · 去店里</button>'
  : o.locked ? '<button class="b1 poor" disabled>还没开放</button>'
  : `<button class="b1${o.open ? '' : ' closed'}" data-xw="go:${o.id}">${o.open ? '去上班' : `去店里 · ${o.hours ? hhmm(o.hours[0]) : ''} 开门`}</button>`;

// ================= 手机「打工」App =================
let sel=null,view=0,cat=0,sort=0,scroll=0;
export function workHTML(){
 const c=C(),W=c?.work;
 if(!W)return '<div class="card tip">正在读取招聘信息…</div>';
 const A=jobsAll(),cur=W.cur(),o=A.find(j=>j.id===sel);
 return o?detailHTML(o,cur):board(c,A,view,cat,sort,cur);
}
function detailHTML(o, cur) {
  const L = look(o.id), ranks = o.ranks || [];
  return `<button class="xs-link xw-back" data-xw="back"><span>‹ 全部岗位</span><i></i></button>
<div class="xwj big${cur === o.id ? ' cur' : ''}">${banner(o, 'big')}${stateTag(o)}<i class="hr">🕘 ${hoursTxt(o.hours)}</i></div>
<div class="xwj-b"><div class="xwj-n"><b>${esc(o.title)}</b></div><div class="xwj-w">📍 ${esc(o.shop)}${o.where ? ' · ' + esc(o.where) : ''}</div>
${lockLine(o)}<div class="xwboss">${bossAv(o, 'big')}<div><small>${esc((o.boss && o.boss.n) || '老板')}</small><p>${esc(o.ad || '店里正缺人手，来帮忙吧！')}</p></div></div>
<div class="xwsec"><h4>怎么干</h4><p>${esc(o.role==='tour'&&o.id!=='tour'?'集合后按 F 讲解，沿途注意跟团人数。跟着小地图路标前进，游客提问时按 1～3 选择答案。':fieldGuide[o.role]||L.how||o.ad)}</p></div>
<div class="xwsec"><h4>工资</h4><div class="xwpay"><span><b>¥${o.pay ? o.pay.base : 0}</b>底薪</span>${o.pay && o.pay.per ? `<span><b>¥${o.pay.per}</b>每${esc(o.pay.unit || '单')}</span>` : ''}<span><b>＋</b>好评小费</span></div>
<small class="xwnote">${o.extra[0]?o.extra[1]+' +¥'+o.extra[0]+' · ':''}消耗体力 ${o.st || 0}${o.best ? ` · 最好成绩 ${'★'.repeat(o.best)}` : ''}${o.shifts ? ` · 上过 ${o.shifts} 个班` : ''}${o.cut ? ` · 今天做了 ${o.today} 班，再做工钱打六折，小费照拿` : ' · 同工种每天前 3 班全额'}</small></div>
<div class="xwsec"><h4>等级</h4>${lvBar(o)}${ranks.length ? `<ol class="xwranks">${ranks.map((r, i) => `<li class="${i + 1 === (o.lv || 1) ? 'now' : i + 1 < (o.lv || 1) ? 'ok' : ''}"><i>${i + 1}</i>${esc(r)}</li>`).join('')}</ol>` : ''}</div>
<small class="xwnote">本店上过 ${o.local} 班 · 同工种累计收入 ${yuan(o.earned)}</small>
<div class="xhm-btn">${cur?'<span>请先结束当前班次</span>':o.locked&&o.role==='haul'?'<button class="b1" data-xw="garage">打开车库</button>':o.locked?goBtn(o,cur):`${o.park?'':'<button class="b2" data-xw="go:'+o.id+'">导航</button>'}<button class="b1" data-xw="arrive:${o.id}">直达到岗</button>`}</div></div></div>`;
}
// 手机里的按钮：data-xw="open:id" / "back" / "go:id"（phone_ui.js 转过来）
export function workClick(a, b) {
  const c = C(), W = c && c.work; if (!W) return;
  const [k, id] = a.split(':');
  const bd=document.querySelector('#gphone .bd');
  if(k==='go'||k==='arrive'){c.phoneUI.toggle(false);if(W[k](id))sel=null;return;}
  if(k==='garage'){c.phoneUI.toggle(false);c.garage?.toggle(true);return;}
  if(k==='app'){c.phoneUI.page=id;c.phoneUI.render();bd.scrollTop=0;return;}
  if(k==='open'){scroll=bd.scrollTop;sel=id;}
  if(k==='back')sel=null;
  if(k==='view'){view=+id;cat=0;}
  if(k==='cat')cat=+id;
  if(k==='sort')sort=(sort+1)%3;
  c.phoneUI.render();bd.scrollTop=k==='back'?scroll:0;
}
export function workReset(){sel=null;view=0;cat=0;sort=0;scroll=0;}

// ================= 打卡上班提示（弹窗队列里出，3.2 秒） =================
let inEl = null;
xmUI.workIn = function ({job, line} = {}) {
  const o = jobOf(job), L = look(o.id);
  if (!inEl) {inEl = document.createElement('div'); inEl.id = 'xwin'; document.body.appendChild(inEl);}
  const show = () => {inEl.innerHTML = `<div class="k">打卡上班</div>${bossAv(o, 'big')}<div class="tx"><small>${esc((o.boss && o.boss.n) || o.shop || '')}</small><p>${esc(line || '来啦！今天也拜托了。')}</p></div><div class="sub" style="--c:${L.c2}">${jic(o.id)} ${esc(o.title || '')} · ${esc(o.shop || '')}</div>`; inEl.classList.add('on');};
  const hide = () => inEl.classList.remove('on');
  if (xmUI.popup) xmUI.popup({el: inEl, show, hide, ms: 3200, key: 'workIn', pass: true}); else {show(); setTimeout(hide, 3200);}
};

// ================= 上班记分牌（右侧 HUD 列最上面） =================
let hud = null;
xmUI.workHud = function ({job, rows = [], left} = {}) {
  const o = jobOf(job), L = look(o.id);
  if (hud) hud.close();
  const el = document.createElement('div'); el.id = 'xwhud'; el.className = 'panel';
  el.innerHTML = `<div class="hd" style="--c:${L.c2}"><span>${jic(o.id)}</span><b>${esc(o.title || '上班中')}</b><em class="lt"></em></div><div class="rs"></div>`;
  const col = document.getElementById('hudR'); if (col) col.insertBefore(el, col.firstChild); else document.body.appendChild(el);
  document.body.classList.add('xwork');
  const api = {
    set({rows: r, left: l} = {}) {
      if (r) el.querySelector('.rs').innerHTML = r.map(([k, v]) => `<div class="r"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');
      if (l !== undefined) {const t = el.querySelector('.lt'); if (l == null) t.textContent = ''; else {const s = Math.max(0, Math.ceil(l)); t.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; t.classList.toggle('hurry', s <= 20);}}
    },
    close() {el.remove(); if (hud === api) {hud = null; document.body.classList.remove('xwork');}},
  };
  api.set({rows, left}); hud = api; return api;
};

// ================= 下班结算弹窗（点「好的」或 Enter / Esc 收起，不自动消失） =================
let resEl = null;
xmUI.workResult = function (r = {}) {
  const o = jobOf(r.job), L = look(o.id), st = Math.max(0, Math.min(3, r.stars || 0));
  if (hud) hud.close();
  if (!resEl) {resEl = document.createElement('div'); resEl.id = 'xwres'; document.body.appendChild(resEl);}
  const p = r.per || {}, unit = p.unit || (o.pay && o.pay.unit) || '单';
  const bn = (o.boss && o.boss.n) || '', said = bn && r.line && r.line.startsWith(bn + '：') ? r.line.slice(bn.length + 1) : r.line;   // 老板名上面已经写了，话里再带「阿芬姐：」就去掉
  const total = r.total != null ? r.total : (r.base || 0) + (p.amt || 0) + (r.tips || 0) + (r.bonus || 0);
  let closed = false;
  const close = () => {if (closed) return; closed = true; resEl.classList.remove('on'); document.body.classList.remove('xwres'); removeEventListener('keydown', key, true); setTimeout(() => {if (!resEl.classList.contains('on')) resEl.innerHTML = '';}, 300); try {r.onClose && r.onClose();} catch (e) {console.error('打工结算 onClose', e);}};
  const key = e => {if (e.code === 'Enter' || e.code === 'Escape' || e.code === 'Space') {e.preventDefault(); e.stopImmediatePropagation(); close();}};
  resEl.innerHTML = `<div class="card">${banner(o, 'res')}<div class="k">下班啦</div></div>
<div class="stars">${[1, 2, 3].map(i => `<i class="${i <= st ? 'on' : ''}" style="--d:${i * .12}s">★</i>`).join('')}</div>
<div class="who">${esc(o.title || '')} · ${esc(o.shop || '')}</div>
<div class="bill"><div class="r"><span>底薪</span><b>${yuan(r.base)}</b></div>
<div class="r"><span>提成${p.n != null ? ` · ${p.n} ${esc(unit)}` : ''}</span><b>${yuan(p.amt)}</b></div>
<div class="r"><span>小费</span><b>${yuan(r.tips)}</b></div>${r.bonus ? `<div class="r"><span>奖金</span><b>${yuan(r.bonus)}</b></div>` : ''}${r.cut ? `
<div class="r"><span>今天第 ${r.cut.n} 班，工钱打六折，小费照拿</span><b>−${yuan(r.cut.amt)}</b></div>` : ''}
<div class="r tot"><span>总计</span><b>${yuan(total)}</b></div></div>
<div class="say">${bossAv(o)}<div><small>${esc((o.boss && o.boss.n) || '老板')}</small><p>${esc(said || (st >= 2 ? '干得不错，下次还来！' : '慢慢来，熟了就快了。'))}</p></div></div>${r.cut ? `
<small class="xwnote" style="margin:8px 16px 0;text-align:center">同一份工每天前 3 班全额，换份工或者明天再来又是全额</small>` : ''}
${r.lvUp ? `<div class="up" style="--c:${L.c2}">⬆ 升到 Lv.${r.lvUp.lv}${r.lvUp.rank ? ' · ' + esc(r.lvUp.rank) : ''}</div>` : ''}
<button class="ok">好的</button></div>`;
  resEl.querySelector('.ok').addEventListener('click', close);
  try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}
  resEl.classList.remove('on'); void resEl.offsetWidth; resEl.classList.add('on'); document.body.classList.add('xwres');
  addEventListener('keydown', key, true);
  return {close};
};

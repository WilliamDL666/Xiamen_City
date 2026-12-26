// 设计依据：既有电脑浏览器版、原生JS/DOM、奶油色卡片与深蓝航海色；沿用项目按键和声音，不新增角色。
import {ROUTES, sailings, hhmm, dayText, duration} from './cruise_routes.js?v=1012';

export function makeCruiseBooking(ctx, {R, now, save}) {
  const passText = () => R.tk ? `${ROUTES[R.tk.r].name} · ${dayText(R.tk.at, now())} ${hhmm(R.tk.at)} 开船` : '';
  const treat = id => id === 'B' && !R.tk ? ctx.story?.core?.help?.('c8d') || 0 : 0;   // 主线第八章：林阿姨请这张夜游票，只请一次
  const fare = id => Math.max(0, ROUTES[id].price - treat(id));
  // 所有入口共用一次持票检查；先验证原始班次，再扣款，失败不改船票。
  function buy(id, at) {
    if (R.st !== 'dock') return {ok: false, msg: '正在航行，靠港以后再买票'};
    if (R.tk) return {ok: true, pass: passText(), reused: true};
    const r = ROUTES[id], t = now();
    if (!r || !Number.isSafeInteger(at) || at < t || !sailings(t).some(s => s.r === id && s.at === at))
      return {ok: false, msg: '这个班次已经开船或不在售，请重新选择'};
    const p = fare(id), gift = p < r.price;
    if (p && (!ctx.wallet || !ctx.wallet.spend(p, `鼓浪屿号 · ${r.name} ${dayText(at, t)} ${hhmm(at)}`)))
      return {ok: false, msg: `余额不足，船票需要 ¥${p}`};
    if (gift) ctx.story.core.takeHelp('c8d');
    R.tk = {r: id, at, buffet: false, drink: false, gift}; save();
    ctx.toast && ctx.toast(gift ? '林阿姨请你坐船' : '船票已买好', passText());
    return {ok: true, pass: passText()};
  }
  let root = null, timer = null, restore = null, hold = null;
  const busy = () => !!root;
  function close() {
    if (!root) return;
    clearInterval(timer); root.remove(); root = null;
    ctx.panelMode && ctx.panelMode('cruiseBooking', false);
    window.xmUI && window.xmUI.release && window.xmUI.release('cruiseBooking');
    restore && restore.isConnected && restore.focus();
  }
  function openBooking(onBooked = () => {}) {
    if (root) return;
    if (R.st !== 'dock') {ctx.toast && ctx.toast('正在航行', '靠港后再选下一次行程'); return;}
    restore = document.activeElement; hold = ctx.__P ? {...ctx.__P} : null;
    ctx.panelMode && ctx.panelMode('cruiseBooking', true);
    window.xmUI && window.xmUI.hold && window.xmUI.hold('cruiseBooking');
    document.exitPointerLock && document.exitPointerLock();
    root = document.createElement('div'); root.id = 'crBooking';
    root.innerHTML = `<style>
#crBooking{position:fixed;inset:0;z-index:105;background:#071c32ba;display:grid;place-items:center;padding:20px;box-sizing:border-box;color:#193349;font:15px/1.5 "Microsoft YaHei",sans-serif}
#crBooking *{box-sizing:border-box}#crBooking .cb-box{width:min(860px,100%);max-height:calc(100dvh - 40px);overflow:auto;background:var(--cream,#fff9ec);border:3px solid #193349;border-radius:22px;box-shadow:0 8px 0 #0b213b}
#crBooking header{background:#193349;color:#fff9ec;padding:22px 26px;position:relative}#crBooking h2{font-size:26px;margin:3px 45px 4px 0}#crBooking header small{color:#9edbd4;letter-spacing:2px}#crBooking header p{margin:0;color:#d8e4e7}
#crBooking button{font:inherit;font-weight:700;border:2px solid #193349;border-radius:10px;background:#fffdf5;color:#193349;cursor:pointer;padding:9px 15px;box-shadow:0 3px 0 #193349}#crBooking button:hover:not(:disabled){background:#d6eee5}#crBooking button:focus-visible{outline:3px solid #ed9242;outline-offset:3px}#crBooking button:active:not(:disabled){transform:translateY(2px);box-shadow:0 1px 0 #193349}#crBooking button:disabled{opacity:.48;cursor:default;box-shadow:none}
#crBooking .cb-close{position:absolute;right:18px;top:23px;padding:4px 12px;background:#fff9ec;font-size:23px}#crBooking main{padding:20px 26px}#crBooking .cb-days{display:flex;gap:10px;margin:0 0 16px}#crBooking button[aria-pressed=true],#crBooking button[aria-pressed=true]:hover:not(:disabled){background:#193349;color:#fff9ec}
#crBooking .cb-route{background:#fffdf7;border:2px solid #b7c9c6;border-radius:14px;padding:14px 18px;margin:12px 0}#crBooking .cb-route h3{margin:0 0 5px;font-size:19px;display:flex;justify-content:space-between;gap:12px}#crBooking .cb-route p{margin:3px 0;color:#4f6670;font-size:14px}#crBooking .cb-times{display:flex;flex-wrap:wrap;gap:10px;margin:12px 0 4px}#crBooking .cb-times button{min-width:98px;font-size:14px}
#crBooking .cb-note{font-size:13px;color:#526b74;margin:12px 0 0}#crBooking footer{border-top:2px dashed #c4d1cb;padding:16px 26px;display:flex;align-items:center;justify-content:space-between;gap:14px}#crBooking .cb-primary{background:#eeb75c}#crBooking .cb-status{flex:1;min-width:0}#crBooking .cb-status b{display:block}#crBooking .cb-error{color:#a63729;font-weight:700;min-height:22px;margin-top:8px}#crBooking .cb-ticket{padding:25px;background:#e9f2e9;border:2px dashed #52796a;border-radius:14px}#crBooking .cb-actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:22px}
#crBooking .cb-error:empty{display:none}
@media(min-width:760px){#crBooking .cb-box{width:min(1000px,100%)}#crBooking header{padding:16px 22px}#crBooking h2{font-size:24px}#crBooking main{padding:14px 22px}#crBooking .cb-days{margin-bottom:12px}#crBooking .cb-route{display:grid;grid-template-columns:minmax(0,1fr) 320px;column-gap:16px;margin:8px 0;padding:10px 14px}#crBooking .cb-route h3,#crBooking .cb-route p{grid-column:1;margin:1px 0;line-height:1.4}#crBooking .cb-route h3{font-size:18px}#crBooking .cb-times{grid-column:2;grid-row:1/4;align-content:center;justify-content:flex-end;margin:0}#crBooking .cb-times button{min-width:88px;padding:8px 12px}#crBooking footer{padding:12px 22px}}
@media(max-width:600px){#crBooking{padding:10px}#crBooking .cb-box{max-height:calc(100dvh - 20px)}#crBooking header,#crBooking main,#crBooking footer{padding:15px}#crBooking h2{font-size:23px}#crBooking footer{flex-wrap:wrap}#crBooking .cb-route{padding:12px}#crBooking .cb-route h3{font-size:17px}#crBooking .cb-close{top:17px;right:14px}}
</style><section class="cb-box" role="dialog" aria-modal="true" aria-labelledby="cb-title"><header><small>东渡邮轮中心 · 鼓浪屿号</small><h2 id="cb-title">选一段海上时光</h2><p id="cb-clock"></p><button class="cb-close" aria-label="关闭选票">×</button></header><main></main><footer></footer></section>`;
    document.body.appendChild(root);
    const $ = q => root.querySelector(q), main = $('main'), footer = $('footer');
    let day = 0, selected = null, viewDay = Math.floor(now()/1440);
    $('.cb-close').onclick = close;
    function ticket() {
      const r = ROUTES[R.tk.r];
      main.innerHTML = `<div class="cb-ticket"><small>登船牌 · 已付款，无需重复购买</small><h2>${r.name}</h2><p>${passText()}</p><p>${R.tk.gift ? '林阿姨请客' : '¥' + r.price} · 含一次自助餐${r.drink ? '和一杯饮料' : ''}</p><p>${r.desc}</p></div><p class="cb-note">可以先逛候船厅。跳到开船会完成安检、廊桥登船，并把游戏时间推进到本班时刻。</p><div class="cb-actions"><button data-wait>留在候船厅</button><button class="cb-primary" data-skip>跳到开船 →</button></div>`;
      footer.innerHTML = '<span>已持有本次船票 · 下船后回值机柜台可重新领牌</span>';
      const done = skip => {const text = passText(); close(); onBooked(text, skip);};
      $('[data-wait]').onclick = () => done(false); $('[data-skip]').onclick = () => done(true);
      tick(); $('[data-wait]').focus();
    }
    function pick() {
      main.innerHTML = `<div class="cb-days" role="group" aria-label="出发日期"><button data-day="0" aria-pressed="${day === 0}">今天</button><button data-day="1" aria-pressed="${day === 1}">明天</button></div>`;
      for (const [id,r] of Object.entries(ROUTES)) {
        const mins = duration(r), rows = sailings(now(), id).filter(s => Math.floor(s.at/1440) === Math.floor(now()/1440)+day);
        const card = document.createElement('article'); card.className = 'cb-route';
        card.innerHTML = `<h3><span>${r.name}</span><span>${treat(id) ? '林阿姨请客 · 免票' : '¥' + r.price}</span></h3><p>${r.desc}</p><p>航行约 ${mins} 分钟 · Shift 快进约 ${Math.ceil(mins/6)} 分钟 · 含自助餐${r.drink ? '＋饮料' : ''}</p><div class="cb-times"></div>`;
        for (const t of rows) {const b = document.createElement('button'); b.dataset.at = t.at; b.dataset.r = id; b.textContent = hhmm(t.at); b.setAttribute('aria-label', `${r.name} ${dayText(t.at, now())} ${hhmm(t.at)}`); b.setAttribute('aria-pressed',selected?.r === id && selected?.at === t.at); b.onclick = () => {selected = t; pick(); root.querySelector(`[data-r="${id}"][data-at="${t.at}"]`).focus();}; card.querySelector('.cb-times').appendChild(b);}
        main.appendChild(card);
      }
      main.insertAdjacentHTML('beforeend','<p class="cb-note">时长为现实航行时间，包含景点停留。游戏时钟与航行同时前进；每张船票限本次行程。</p><div class="cb-error" role="status" aria-live="polite"></div>');
      footer.innerHTML = `<div class="cb-status">${selected ? `<b>${ROUTES[selected.r].name} · ${dayText(selected.at,now())} ${hhmm(selected.at)}</b>含一次自助餐${ROUTES[selected.r].drink ? '和一杯饮料' : ''}` : '<b>先选一个开船时刻</b>三条航线，沿岸风景各不相同'}</div><button class="cb-primary" data-buy ${!selected ? 'disabled' : ''}>${selected ? treat(selected.r) ? '领票 · 林阿姨请客' : `买票 · ¥${ROUTES[selected.r].price}` : '选择班次后买票'}</button>`;
      root.querySelectorAll('[data-day]').forEach(b => b.onclick = () => {day = +b.dataset.day; selected = null; pick(); root.querySelector(`[data-day="${day}"]`).focus();});
      $('[data-buy]').onclick = () => {if (!selected) return; const res = buy(selected.r, selected.at); if (!res.ok) {$('.cb-error').textContent = res.msg; tick(); return;} onBooked(res.pass, false); ticket();};
      tick();
    }
    function tick() {
      if (!root) return;
      if (R.st !== 'dock') {close(); return;}
      if (!R.tk && Math.floor(now()/1440) !== viewDay) {viewDay = Math.floor(now()/1440); selected = null; day = 0; pick(); return;}
      $('#cb-clock').textContent = `现在是第 ${Math.floor(now()/1440)+1} 天 ${hhmm(now())} · 钱包 ¥${ctx.wallet ? ctx.wallet.money : 0}`;
      root.querySelectorAll('[data-at]').forEach(b => {const past = +b.dataset.at < now(); b.disabled = past; b.textContent = hhmm(+b.dataset.at) + (past ? ' 已开' : '');});
      const confirm = $('[data-buy]'); if (confirm) confirm.disabled = !selected || selected.at < now();
    }
    if (R.tk) ticket(); else pick();
    tick(); timer = setInterval(tick, 700); $('.cb-close').focus();
  }
  (ctx.onWalk = ctx.onWalk || []).push(P => {if (root && hold && R.st === 'dock') {P.x = hold.x; P.y = hold.y; P.z = hold.z;}});
  addEventListener('keydown', e => {
    if (!root) return;
    if (e.code === 'Escape') {e.preventDefault(); e.stopImmediatePropagation(); close(); return;}
    if (e.code === 'Tab') {const all = [...root.querySelectorAll('button:not(:disabled)')]; const i = all.indexOf(document.activeElement); e.preventDefault(); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus();}
    // 不让F、Y、空格和方向键穿透到走路/去玩/甲板互动，保留按钮原生键盘行为。
    e.stopImmediatePropagation();
  }, true);
  return {buy, passText, openBooking, busy, close};
}

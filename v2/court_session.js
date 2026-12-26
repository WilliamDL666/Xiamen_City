import {scoreFlash} from './score_flash.js?v=1012';
// 两种运动共享键盘、摇杆、休息与结算。球场按需构建，结束即释放，不改城市存档中的外观。
import { makeBasket } from './court_basket.js?v=1012';
import { makeShuttle } from './court_shuttle.js?v=1012';
const entries = [
  ['three', '半场 3 对 3', '传切配合，先得 21 分或打满 3 分钟'],
  ['duel', '一对一', '变向突破，攻防转换先出三分线'],
  ['free', '自由练习', '随时投篮、上篮或扣篮，没有倒计时'],
  ['arc', '五点三分', '五处轮换，60 秒挑战最高分'],
  ['classic', '定点投篮', '保留原来的角度和力度挑战'],
  ['single', '羽毛球单打', '21 分制，领先 2 分取胜，30 分封顶'],
  ['double', '羽毛球双打', '轮换发球，与搭档前后补位'],
  ['feed', '多球练习', '跟随落点，接住 15 次不同方向的来球'],
];
const keys = ['ShiftLeft', 'KeyL', 'KeyK', 'KeyI', 'KeyJ', 'KeyQ'];
const layout = `<style>
:host{--ink:#232c43;--yellow:#ffaf59;--yellow-d:#ec7939;--bw:2px;--r-btn:16px;--lip:5px;--lift:3px;--glide:ease-out;--t-fast:120ms;--f-display:"Microsoft YaHei",sans-serif;--cream:#fff8e7;--cream-d:#eacaa1;position:fixed;inset:0;z-index:8000;color:var(--ink);font:700 14px var(--f-display);touch-action:none;user-select:none}
.btn,.rbtn,.choice,.tog{
  position:relative;border:var(--bw) solid var(--ink);
  transition:transform var(--t-fast) var(--glide),box-shadow var(--t-fast) var(--glide),filter var(--t-fast);
  user-select:none;-webkit-user-select:none;
}


.btn{
  --c:var(--yellow);--cd:var(--yellow-d);
  display:inline-flex;align-items:center;justify-content:center;gap:8px;
  min-height:44px;padding:8px 18px 11px;border-radius:var(--r-btn);
  background:var(--c);color:var(--ink);
  box-shadow:inset 0 calc(var(--lip)*-1) 0 var(--cd),0 var(--lift) 0 var(--ink);
  font-family:var(--f-display);font-weight:900;font-size:1rem;text-transform:uppercase;letter-spacing:.04em;
  overflow:hidden;
}
.btn::before,.rbtn::before{content:"";position:absolute;left:12%;right:12%;top:3px;height:30%;
  border-radius:99px;background:rgba(255,255,255,.4);pointer-events:none}
.btn>*,.rbtn>*{position:relative}
.btn:active:not(:disabled),.btn.is-down{
  transform:translateY(var(--lift));
  box-shadow:inset 0 calc(var(--lip)*-.5) 0 var(--cd),0 0 0 var(--ink)}


*{box-sizing:border-box}
button{touch-action:none;cursor:pointer}button:focus-visible{outline:3px solid #fff;outline-offset:3px}
.bar,.card,.status,.help,.notice,.meter{position:absolute;border:2px solid var(--ink);border-radius:17px;background:var(--cream);box-shadow:0 3px 0 #18253b85}
.bar{left:max(2%,env(safe-area-inset-left));top:3%;display:flex;align-items:center;gap:12px;padding:0 13px;overflow:hidden;height:48px;font-variant-numeric:tabular-nums}
.bar b{font-size:16px}.bar strong{font-size:20px;background:var(--ink);padding:13px 12px;color:white}.bar span{color:#a33310}.bar time{font-size:18px}
.close{position:absolute;top:3%;right:max(2%,env(safe-area-inset-right));--c:var(--cream);--cd:var(--cream-d)}
.backdrop{position:absolute;inset:0;background:linear-gradient(#0e283761,#0a203493);display:grid;place-items:center}
.card{position:relative;max-width:96vw;width:460px;max-height:95dvh;overflow:auto;touch-action:pan-y;padding:20px;border-radius:24px;text-align:center}
.card header{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
h2,p{margin:0 0 10px}h2{font-size:24px}header h2{margin:0}.card p{font-weight:500}
.card .choice{display:flex;justify-content:flex-start;text-align:left;width:100%;gap:10px;margin-top:9px;touch-action:pan-y}
.choice:not(:first-of-type){--c:white;--cd:#e1d5c0}
.choice b{display:block;font-size:16px}.choice small{font-size:12px;font-weight:500;display:block;margin-top:2px}
kbd{font:800 13px Arial;display:inline-grid;place-items:center;min-width:24px;height:24px;background:var(--ink);color:white;border-radius:7px}
.status{top:calc(3% + 54px);left:2%;font-size:12px;padding:5px 11px}
.status i{display:block;height:5px;border-radius:3px;background:#dbcdb8;width:88px;margin-top:4px;overflow:hidden}
.status em{background:#0baa87;display:block;height:100%;transform-origin:left}
.help,.notice,.meter{left:50%;transform:translateX(-50%);padding:10px 15px;text-align:center}
.help{bottom:3%;background:#14253eeb;color:white;line-height:1.5;width:max-content;max-width:80vw}
.notice{top:13%;background:var(--yellow);padding:7px 16px;white-space:nowrap}
.meter{bottom:12%;width:min(44vw,300px);padding:6px 10px}
.meter div{position:relative;width:100%;height:11px;background:#db6728;border-radius:8px;overflow:hidden}
.meter i,.meter em{position:absolute;top:0;bottom:0}.meter i{background:#0e9e7a;width:19%}.meter em{background:white;width:5px;border-inline:1px solid var(--ink)}
[hidden],.notice:empty,.pad,.actions{display:none!important}
@media(pointer:coarse),(max-width:920px){
  .bar{font-size:11px;height:40px;gap:6px;padding:0 7px}.bar strong,.bar b,.bar time{font-size:14px}.close{font-size:13px;padding-inline:11px}
  .notice{top:18%;font-size:12px}.status{top:calc(3% + 45px);font-size:11px}.help{display:none}
  .pad:not([hidden]),.actions:not([hidden]){position:absolute;display:grid!important;bottom:max(4%,env(safe-area-inset-bottom));place-items:center}
  .pad{left:4%;width:110px;height:110px;background:#172d4a6b;border-radius:50%;border:2px solid white}
  .pad i{background:var(--cream);width:44px;height:44px;border:2px solid var(--ink);border-radius:50%;pointer-events:none}
  .actions{right:3%;gap:7px;grid-template-columns:repeat(2,1fr)}
  .actions button{font-size:14px;min-width:60px;padding:6px 10px 9px}
  .meter{bottom:29%;width:min(38vw,220px)}
}
@media(max-height:550px){.card{width:665px;padding:12px}.list{display:grid;grid-template-columns:1fr 1fr;gap:8px}.card .choice{padding:6px 9px 10px;margin-top:0}.card header{margin-bottom:10px}.notice{top:21%}}
@media(max-width:420px){.card{padding:13px}.choice small{letter-spacing:0}.status i{width:60px}.meter{bottom:22%}}
.switch{display:flex;gap:6px;margin:4px 0 12px}.switch button{flex:1;font-size:15px}.switch button[aria-pressed="false"]{--c:white;--cd:#e1d5c0}
@media(max-height:410px){.card p{display:none}.card header h2{font-size:18px}.switch button,.card header button{min-height:34px;font-size:13px}.choice small{font-size:11px}}
</style>
<div class="backdrop"><section class="card"></section></div>
<section class="live" hidden><div class="bar"><b></b><strong></strong><time></time><span></span></div>
<div class="status"><span>体力</span><i><em></em></i></div><button class="btn close">暂停</button>
<div class="help"></div><div class="notice" aria-live="polite"></div>
<div class="meter" hidden><div><i></i><em></em></div></div>
<div class="pad"><i></i></div><div class="actions"></div></section>`;
export function openCourt(ctx, h, finish, record) {
  const host = document.createElement('div');
  host.id = 'xm-court';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = layout;
  const points = scoreFlash(root);
  document.body.append(host);
  const find = (s) => root.querySelector(s),
    card = find('.card'),
    live = find('.live'),
    overlay = find('.backdrop');
  const pad = find('.pad'),
    keysHeld = new Set(),
    abort = new AbortController();
  const dir = { x: 0, z: 0, run: false },
    stick = { x: 0, z: 0 };
  const buttons = keys.map((k) => {
    const b = document.createElement('button');
    b.className = 'btn';
    b.dataset.key = k;
    find('.actions').append(b);
    return b;
  });
  const put = (s, v) => {
    const el = find(s);
    if (el.textContent !== v) el.textContent = v;
  };
  const prev = ctx.avatar?.mesh?.visible;
  const style = document.createElement('style');
  style.textContent = 'body.xsport #cross, body.xsport #toast{visibility:hidden!important}';
  host.append(style);
  let phase = 'menu',
    session,
    mode,
    last = -1,
    closed = false;
  function read() {
    const hit = (a, b) => Number(keysHeld.has(a) || keysHeld.has(b));
    dir.x = stick.x + hit('KeyD', 'ArrowRight') - hit('KeyA', 'ArrowLeft');
    dir.z = stick.z + hit('KeyS', 'ArrowDown') - hit('KeyW', 'ArrowUp');
    dir.run = !!hit('ShiftLeft', 'ShiftRight');
  }
  function reset() {
    keysHeld.clear();
    stick.x = stick.z = 0;
    pad.firstChild.style.transform = '';
    read();
  }
  function clear() {
    points.close();
    reset();
    session?.close();
    session = null;
    delete ctx.sports.court;
    if (ctx.avatar?.mesh) ctx.avatar.mesh.visible = prev;
  }
  function leave(classic = false) {
    if (closed) return;
    closed = true;
    abort.abort();
    clear();
    host.remove();
    if (ctx.cutscene === frame) ctx.cutscene = null;
    finish(classic);
  }
  let shuttles = !!h.shuttleMenu;
  function menu() {
    clear();
    phase = 'menu';
    overlay.hidden = false;
    live.hidden = true;
    card.innerHTML =
      '<header><h2>球场约战</h2><button class="btn" data-back>离开</button></header><p></p><div class="switch"><button class="btn">篮球</button><button class="btn">羽毛球</button></div><div class="list"></div>';
    put('p', h.n);
    if(h.kind!=null)find('.switch').remove();
    find('[data-back]').onclick = () => leave();
    [...root.querySelectorAll('.switch button')].forEach((button, i) => {
      button.setAttribute('aria-pressed', String(shuttles === !!i));
      button.onclick = () => {
        shuttles = !!i;
        menu();
      };
    });
    entries.forEach(([id, label, sub], i) => {
      if (i >= 5 !== shuttles) return;
      const b = document.createElement('button');
      b.className = 'btn choice';
      b.innerHTML = '<kbd>' + (i + 1) + '</kbd><span><b>' + label + '</b><small>' + sub + '</small></span>';
      b.onclick = () => start(id);
      find('.list').append(b);
    });
  }
  function start(id) {
    if (id === 'classic') {
      leave(true);
      return;
    }
    mode = id;
    last = -1;
    clear();
    try {
      shuttles = ['single', 'double', 'feed'].includes(id);
      session = shuttles ? makeShuttle(ctx, h, id) : makeBasket(ctx, h, id);
      ctx.sports.court = session.m;
      if (ctx.avatar?.mesh) ctx.avatar.mesh.visible = false;
      play();
      session.draw(0.016);
      hud();
    } catch (error) {
      leave();
      console.error(error);
      ctx.toast?.('球场加载失败');
    }
  }
  function play() {
    reset();
    phase = 'play';
    live.hidden = false;
    overlay.hidden = true;
  }
  function pause(result = false) {
    points.close();
    if (phase !== 'play') return;
    phase = result ? 'result' : 'pause';
    reset();
    session.m.cancel?.();
    live.hidden = true;
    overlay.hidden = false;
    const m = session.m,
      st = session.stats();
    if (result) record(m);
    const head = result
      ? st.away == null
        ? '挑战完成'
        : st.home === st.away
          ? '平局'
          : st.home > st.away
            ? '我方获胜'
            : '对方获胜'
      : '中场休息';
    card.innerHTML =
      '<h2>' +
      head +
      '　' +
      st.home +
      (st.away == null ? ' 分' : ' ∶ ' + st.away) +
      '</h2><p>' +
      st.summary +
      '</p><button class="btn main">' +
      (result ? '再来一局' : '继续比赛') +
      '</button> <button class="btn menu">换玩法</button> <button class="btn exit">离场</button>';
    find('.main').onclick = result ? () => start(mode) : play;
    find('.menu').onclick = menu;
    find('.exit').onclick = () => leave();
  }
  function press(k, on) {
    if (phase !== 'play') return;
    if (on) keysHeld.add(k);
    else keysHeld.delete(k);
    read();
    session.m.input(k, on, dir);
  }
  function key(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopImmediatePropagation();
    if (e.code === 'Tab' || (e.code === 'Enter' && root.activeElement?.tagName === 'BUTTON')) return;
    e.preventDefault();
    if (e.repeat) return;
    const on = e.type === 'keydown';
    if (on && e.code === 'Escape') {
      if (phase === 'play') pause();
      else if (phase === 'pause') play();
      else leave();
    } else if (phase === 'menu' && on) {
      const row = entries[e.code === 'Enter' ? (shuttles ? 5 : 0) : Number(e.key) - 1];
      if (row && (h.kind==null || (entries.indexOf(row)>=5)===shuttles)) start(row[0]);
    } else if (on && e.code === 'Enter' && phase === 'result') start(mode);
    else press(e.code === 'Space' ? 'KeyK' : e.code, on);
  }
  const opts = { capture: true, signal: abort.signal };
  for (const k of ['keydown', 'keyup']) window.addEventListener(k, key, opts);
  window.addEventListener('blur', () => pause(), { signal: abort.signal });
  for (const k of ['pointerdown', 'pointerup', 'click', 'contextmenu'])
    host.addEventListener(
      k,
      (e) => {
        e.stopPropagation();
        if (k === 'contextmenu') e.preventDefault();
      },
      { signal: abort.signal },
    );
  for (const b of buttons) {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      press(b.dataset.key, true);
    };
    b.onlostpointercapture = () => press(b.dataset.key, false);
  }
  function move(e) {
    if (!pad.hasPointerCapture(e.pointerId)) return;
    const r = pad.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      z = e.clientY - r.top - r.height / 2;
    const d = Math.max(33, Math.hypot(x, z));
    stick.x = x / d;
    stick.z = z / d;
    read();
    pad.firstChild.style.transform = 'translate(' + stick.x * 33 + 'px,' + stick.z * 33 + 'px)';
  }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId);
    move(e);
  };
  pad.onpointermove = move;
  pad.onlostpointercapture = () => {
    stick.x = stick.z = 0;
    pad.firstChild.style.transform = '';
    read();
  };
  find('.close').onclick = () => pause();
  function hud() {
    const m = session.m;
    const meter = find('.meter');
    meter.hidden = m.charge == null;
    if (!meter.hidden) {
      const range=m.window||.095;
      find('.meter i').style.left=(m.sweet-range)*100+'%';
      find('.meter i').style.width=range*200+'%';
      find('.meter em').style.left = Math.min(0.985, m.charge) * 100 + '%';
    }
    if (m.elapsed - last < 0.09) return;
    last = m.elapsed;
    const s = session.stats(),
      t = Math.ceil(m.left);
    const form=shuttles?(m.cue||('抢点重杀 '+m.flash)):(m.line+'　连中 '+m.streak+'　完美 '+m.perfect);
    put('.status span',form+'　·　体力 '+Math.round(s.stamina*100));
    put('.bar b', s.text);
    put('.bar strong', s.away == null ? s.home + ' 分' : s.home + ' ∶ ' + s.away);
    put('time', Number.isFinite(t) ? Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') : '');
    put('.bar span', s.sub);
    put('.help', (mode === 'arc' ? '' : 'WASD 移动　Shift 冲刺　') + s.help);
    put('.notice', m.elapsed < m.until && m.flight?.kind !== 'dunk' ? m.message : '');
    find('.status em').style.transform = 'scaleX(' + s.stamina + ')';
    buttons.forEach((b, i) => {
      b.hidden = !s.keys[i];
      if (b.textContent !== s.keys[i]) b.textContent = s.keys[i];
    });
    pad.hidden = mode === 'arc';
  }
  function frame(dt) {
    if (phase !== 'play' || !session) return;
    const m = session.m;
    for (let left = Math.min(0.1, dt); left > 0; left -= 1 / 60) m.step(Math.min(left, 1 / 60), dir);
    session.draw(dt);
    points.update(m);
    hud();
    if (m.end) pause(true);
  }
  document.exitPointerLock?.();
  frame.focusCamera = true;
  ctx.cutscene = frame;
  if(h.friend)start('duel');
  else menu();
}

// 带鱼回家：只在已买下的帝景苑灶台开工；食材预留，取消返还，成功只给一盘，不让重开面板刷菜。
import {fishBagId, fishMealId} from './fishgear.js?v=1012';
export function makeFishCook(ctx, fish) {
  if (ctx.fishCook) return ctx.fishCook;
  const game = () => ctx.game, toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const stock = () => fish.map(f => ({...f, count: game() && game().countItem ? game().countItem(fishBagId(f.n)) : 0})).filter(f => f.count > 0);
  let active = null, ticket = null, hold = null, opened = false, starting = false, serial = 0, noodle = null;
  const panel = document.createElement('div'); panel.id = 'xfishcook'; panel.className = 'panel'; document.body.appendChild(panel);
  const style = document.createElement('style'); style.textContent = `#xfishcook{display:none;position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:70;width:min(440px,92vw);max-height:86dvh;overflow:auto;box-sizing:border-box;background:var(--ui-cream);color:var(--ui-ink);border:2px solid var(--ui-rim2);border-radius:20px;padding:18px;font:14px var(--ui-font);box-shadow:var(--ui-shadow)}#xfishcook h3{margin:0 0 8px}#xfishcook p{font-size:12px;line-height:1.6;color:var(--ui-text2)}#xfishcook button{min-height:42px;padding:8px 12px;border:2px solid var(--ui-rim2);border-radius:12px;background:var(--ui-cream2);color:var(--ui-ink);font:inherit;cursor:pointer;margin:4px 0}#xfishcook .fish{display:flex;align-items:center;gap:12px;border-bottom:1px solid var(--line2);padding:6px 0}#xfishcook .fish img{width:68px;height:46px;object-fit:contain}#xfishcook .fish b{flex:1;min-width:0}#xfishcook button:focus-visible{outline:3px solid var(--ui-sky);outline-offset:2px}`; document.head.appendChild(style);
  function atKitchen() {
    const ph = ctx.penthouse, P = ctx.__P, h = ctx.homes && ctx.homes.state && ctx.homes.state();
    if (!h || !h.owned.includes('dijing') || !ph || !P || (ctx.getMode && ctx.getMode() !== 'walk')) return false;
    const stove = ph.IA.find(a => a.id === 'cook'); if (!stove) return false;
    const [x, z] = ph.L2W(stove.x, stove.z); return Math.hypot(P.x - x, P.z - z) < 3 && Math.abs(P.y - ph.Yf) < 3;
  }
  function reserve(name) {
    if (!game() || !game().useItem(fishBagId(name))) return false;
    ticket = {name, done: false}; return true;
  }
  function finish(r) {
    if (!ticket || ticket.done) return false;
    ticket.done = true;
    if (!r || r.quit) {game().addItem(fishBagId(ticket.name)); toast('这条鱼先收好了', '食材已返还背包，下次再做'); return false;}
    const id = fishMealId(ticket.name); game().addItem(id);
    ctx.emit && ctx.emit('home_cook', {dish: 'fish', fish: ticket.name, score: r.score, stars: r.stars});
    toast('清蒸' + ticket.name + '做好了', '已放进背包 · 吃掉恢复25体力'); return true;
  }
  function cleanup() {
    if (ticket && !ticket.done) finish({quit: true});
    ticket = null; active = null; hold = null; starting = false; opened = false; serial++;
    panel.style.display = 'none'; if (ctx.panelMode) ctx.panelMode('fishcook', false);
    if (window.xmUI && xmUI.release) xmUI.release('fishcook');
  }
  function close() {const m = active; active = null; if (m) m.close(); cleanup();}
  function render() {
    panel.innerHTML = `<h3>厨房 · 今天做清蒸鱼</h3><p>选一条自己钓的鱼，洗鱼、切姜葱、摆盘、蒸制、调味、装盘。取消会返还食材；做好放进背包，吃掉恢复25体力。</p>${stock().map(f => `<div class="fish"><img src="../assets/ui/fish/fish_${f.id}.webp" alt=""><b>${f.n} ×${f.count}</b><button data-cook-fish="${f.id}" ${starting ? 'disabled' : ''}>做清蒸鱼</button></div>`).join('') || '<p>没有鲜鱼了，先去海边钓一条带回来。</p>'}${noodle ? '<button data-noodle>照旧煮一碗沙茶面</button>' : ''}<button data-close>收起（Esc）</button>`;
  }
  function open(options = {}) {
    if (active || starting || (ctx.fishing && ctx.fishing.busy())) return false;
    if (!atKitchen()) {toast('回家到灶台再开工', '买下帝景苑后，在厨房电磁炉前按 F'); return false;}
    opened = true; noodle = options.noodle || null; hold = {...ctx.__P}; render(); panel.style.display = 'block';
    if (document.pointerLockElement) document.exitPointerLock();
    if (ctx.panelMode) ctx.panelMode('fishcook', true); if (window.xmUI && xmUI.hold) xmUI.hold('fishcook'); return true;
  }
  async function cook(id) {
    const f = stock().find(f => f.id === id); if (!opened || !f || starting || active || !atKitchen()) return false;
    starting = true; const run = ++serial; render();
    try {
      const m = await import('./homecook.js?v=1012'); if (run !== serial) return false;
      if (!atKitchen()) {starting = false; render(); return false;}
      panel.style.display = 'none';
      active = m.openHomeCook({dish: 'fish', fishName: f.n, fishId: f.id, beforeStart: () => atKitchen() && reserve(f.n), scene: false, allowAgain: false, finishText: '收起 · 菜已放进背包', toast, onEnd: finish, onClose: cleanup});
      starting = false; return true;
    } catch (e) {cleanup(); console.error('钓鱼做饭', e); toast('厨房暂时没准备好', '食材已返还，稍后再试'); return false;}
  }
  panel.addEventListener('click', e => {const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); if (b.dataset.cookFish) cook(b.dataset.cookFish); else if (b.hasAttribute('data-noodle')) {const f = noodle; close(); f && f();} else if (b.hasAttribute('data-close')) close();});
  addEventListener('keydown', e => {if (!opened || active) return; if (['Escape', 'KeyF'].includes(e.code)) {e.preventDefault(); e.stopImmediatePropagation(); close();}}, true);
  (ctx.onFrame = ctx.onFrame || []).push(() => {if (hold && (opened || active || starting)) Object.assign(ctx.__P, {x: hold.x, y: hold.y, z: hold.z});});
  return ctx.fishCook = {open, close, cook, stock, atKitchen, busy: () => opened || !!active || starting};
}

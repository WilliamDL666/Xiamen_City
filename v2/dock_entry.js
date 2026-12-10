// 东渡入口复用航站楼运行时门位与原选票流程，不改变船票、航线或人物任务。
export function dockEntryAt(ctx, player) {
  const t = ctx.cruiseTerm;
  if (!t || !player || ![player.x, player.y, player.z].every(Number.isFinite) || Math.abs(player.y - t.g) > 3) return null;
  const [s, v] = t.toL(player.x, player.z), edge = t.tR(s);
  if (edge && v > edge[0] + 1.5) return null; // 已进候船厅，交回柜台、安检等原互动。
  const points = t.DOORS.map(([a, b], i) => {const s0 = (a + b) / 2, r = t.tR(s0), [x, z] = t.toW(s0, r[0] - 6); return {id: 'door_' + i, x, z, radius: 10};});
  const spot = ctx.spots?.find(p => p.name === '东渡邮轮中心');
  if (spot) points.push({id: 'guide', x: spot.x, z: spot.z, radius: 12});
  return points.map(p => ({...p, distance: Math.hypot(player.x - p.x, player.z - p.z)})).filter(p => p.distance <= p.radius).sort((a, b) => a.distance - b.distance)[0] || null;
}
export function makeDockEntry(ctx) {
  const pr = document.createElement('div'); pr.id = 'dockEntryPrompt'; pr.className = 'panel xprompt'; pr.style.display = 'none';
  pr.innerHTML = '<kbd>F</kbd><div><span>选择邮轮航线 · 东渡坐船</span><small>环鼓浪屿 / 鹭江夜游 / 金厦海域 · 门口人物对话用 Alt+F</small></div>'; document.body.appendChild(pr);
  const css = document.createElement('style'); css.textContent = 'body.dock-entry-active .xprompt:not(#dockEntryPrompt),body.dock-entry-active #gprompt{display:none!important}'; document.head.appendChild(css);
  const visible = id => {const e = document.getElementById(id); return !!e?.getClientRects().length;};
  function available() {
    if (ctx.getMode?.() !== 'walk' || !dockEntryAt(ctx, ctx.__P)) return false;
    const t = ctx.cruiseTerm.state();
    if (t.fx || t.sit || ctx.cruiseRide?.bookingBusy() || ctx.photo?.on || ctx.work?.cur() || ctx.sport?.busy() || ctx.fishing?.busy() || ctx.fishCook?.busy() || ctx.flight?.busy() || ctx.ferrisRide?.busy() || ctx.sea?.busy() || ctx.myboat?.busy()) return false;
    if (document.body.classList.contains('xhold') || document.body.classList.contains('xscene')) return false;
    return !['tpCard', 'xplay', 'xplask', 'gphone', 'gshop'].some(visible);
  }
  let active = false;
  function refresh() {const next = available(); if (next === active) return; active = next; pr.style.display = next ? 'flex' : 'none'; document.body.classList.toggle('dock-entry-active', next);}
  (ctx.onFrame = ctx.onFrame || []).push(refresh);
  (ctx.fTake = ctx.fTake || []).push(available);
  // 在main创建ctx后即注册，先于异步加载的任务点；Alt+F仍走原人物对话，不改taskpoints.js。
  addEventListener('keydown', e => {
    if (e.code === 'KeyF' && ctx.cruiseRide?.bookingBusy()) {e.preventDefault(); e.stopImmediatePropagation(); return;}
    if (e.code !== 'KeyF' || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || !available()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    ctx.cruiseTerm.openCheckin(); refresh();
  }, true);
  return ctx.dockEntry = {near: () => dockEntryAt(ctx, ctx.__P), available};
}

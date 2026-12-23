// 打车实坐一趟（地编 2026-12-23，总策划：四座商场各叫一次车、坐到、下车，看车停在路边、人下来能走）。
// 页面里：const T = await import('/tools/v2/qa_taxi.js?c=' + Date.now()); T.ride('宝龙一城', [x, z]) → 结果放在 window.__taxi[名字]。
// 隐藏页面每秒只有一帧左右，这里用 __v2.step 自己推游戏时间（和 qa_logic.js 一样），乘车过程不靠真实帧。
const sleep = ms => new Promise(r => setTimeout(r, ms));
const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {code, key: code, bubbles: true}));
export async function ride(name, start, load = 20000) {
  const v = window.__v2, c = v.ctx, tx = c.taxi, R = {name}; (window.__taxi = window.__taxi || {})[name] = R; R.step = '起步';
  window.__eyeOn = false; v.setMode('walk'); v.walkAt(start[0], start[1], 0); await sleep(load);
  const L = tx.find(name), dest = L.find(o => o.gate && o.n === name) || L.find(o => o.n === name) || L[0]; R.dest = dest && dest.n;
  const quote = async () => {tx.quote(dest); for (let k = 0; k < 40 && !tx.draft; k++) await sleep(100); await sleep(200); return tx.draft;};
  let d = await quote(); if (!d) {R.err = '报价失败'; return R;}
  v.walkAt(d.pick.x, d.pick.z, d.pick.yaw); await sleep(1500); tx.close?.(); d = await quote(); if (!d) {R.err = '上车点报价失败'; return R;}
  R.上车点 = [Math.round(d.pick.x), Math.round(d.pick.z)]; R.下车点 = [+d.drop.x.toFixed(1), +d.drop.z.toFixed(1)];
  const pe = d.path.pts.at(-1); R.车停处 = [+pe[0].toFixed(1), +pe[1].toFixed(1)]; R.到门口步行米 = d.walk; R.路程米 = Math.round(d.path.len); R.门口 = d.dest.gate || '';
  R.step = '叫车'; await tx.request(); for (let k = 0; k < 50 && !tx.order; k++) await sleep(100); if (!tx.order) {R.err = '没接单'; return R;}
  R.step = '等车'; for (let k = 0; k < 400 && tx.order && tx.order.state !== 'wait'; k++) {v.step(1 / 30, 15); await sleep(0);}
  if (tx.order?.state !== 'wait') {R.err = '车没到：' + tx.order?.state; return R;}
  R.step = '上车'; tx.board(); for (let k = 0; k < 900 && tx.order; k++) {v.step(1 / 30, 15); if (k % 20 === 0) await sleep(0);}
  if (tx.order) {R.err = '没到站：' + tx.order.state; return R;}
  await sleep(300); v.step(1 / 30, 10);
  const p = v.camera.position, p0 = [p.x, p.z]; R.下车后人在 = [+p.x.toFixed(1), +p.z.toFixed(1)]; R.人离下车点米 = +Math.hypot(p.x - d.drop.x, p.z - d.drop.z).toFixed(1);
  // 车停处是不是在商场广场 / 铺装上（从上往下打一条线，先碰到 mall_park 的铺装或广场砖就算停进广场了），是不是被楼挡着
  const T = c.THREE, rc = new T.Raycaster(); rc.set(new T.Vector3(pe[0], 300, pe[1]), new T.Vector3(0, -1, 0)); const ms = [];
  c.scene.traverse(o => {if (o.isMesh && o.visible && o.layers.mask && /mall_park_(pave|plaza)|tripo:/.test((o.name || '') + (o.parent?.name || '') + (o.parent?.parent?.name || ''))) ms.push(o);});
  const hit = rc.intersectObjects(ms, false)[0]; R.车停处压着 = hit ? (hit.object.name || hit.object.parent?.name || '?') : '路面（没碰到广场砖、铺装和商场楼）';
  R.车停处被挡 = !!c.blocked?.(pe[0], pe[1], c.ground(pe[0], pe[1]) + .1);
  // 下车后往门口走 3 秒（游戏时间），看走不走得动
  v.walkAt(p0[0], p0[1], Math.atan2(d.dest.x - p0[0], d.dest.z - p0[1])); v.step(1 / 30, 5);
  key('KeyW', true); v.step(1 / 30, 90); key('KeyW', false); v.step(1 / 30, 5);
  R.下车后走了米 = +Math.hypot(v.camera.position.x - p0[0], v.camera.position.z - p0[1]).toFixed(1);
  R.导航 = c.quests?.nav ? {n: c.quests.nav.n, x: Math.round(c.quests.nav.x), z: Math.round(c.quests.nav.z)} : null;
  R.step = '完'; return R;
}
export default ride;

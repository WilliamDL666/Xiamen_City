// 地编 2026-12-17：显卡掉线（驱动重启、显存不够被浏览器收走）以后的处理。
// 掉线：盖一层提示。恢复：先存档，再自动刷新页面（省内存放掉了大画布的原图，原地恢复会缺图）。
// 自动刷新过、进游戏后不到一分钟又掉线，或者 10 秒等不到恢复：不再自动刷新，给一个「重新打开」按钮，免得反复刷新停不下来。
// ?noglguard 关。自测：__glGuard.lose() 掉线，__glGuard.restore() 恢复。
const KEY = 'xm_gl_reload', LIMIT = 60000, WAIT = 10000;
export function guardGL(renderer, {save = () => {}, reload = () => location.reload(), store = sessionStorage, doc = document, now = () => performance.now()} = {}) {
  if (/[?&]noglguard\b/.test(location.search)) return null;
  let again = false, readyAt = -1, box = null, timer = 0, state = 'ok';
  try {again = store.getItem(KEY) === '1'; store.removeItem(KEY);} catch (e) {}   // 这一页是不是刚自动刷新出来的
  const soon = () => again && (readyAt < 0 || now() - readyAt < LIMIT);   // 还在加载也算
  const keep = () => {try {save();} catch (e) {console.warn('掉线存档', e);}};
  function show(text, button) {
    if (!box) {box = doc.createElement('div'); box.id = 'glguard'; box.setAttribute('role', 'alertdialog');
      box.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:rgba(11,18,32,.92);color:#fff;font:600 18px/1.6 "Microsoft YaHei",sans-serif;text-align:center';
      for (const t of ['pointerdown', 'mousedown', 'click', 'wheel', 'touchstart']) box.addEventListener(t, e => e.stopPropagation());
      doc.body.appendChild(box);}
    box.replaceChildren(); const p = doc.createElement('div'); p.textContent = text; box.appendChild(p);
    if (button) {const b = doc.createElement('button'); b.textContent = '重新打开'; b.style.cssText = 'padding:10px 30px;border:0;border-radius:22px;background:#ffb35c;color:#3a2410;font:700 17px "Microsoft YaHei",sans-serif;cursor:pointer';
      b.onclick = () => {keep(); reload();}; box.appendChild(b);}
  }
  function byHand() {state = 'hand'; clearTimeout(timer); keep(); doc.exitPointerLock?.(); show('画面出了点问题，进度已经存好了', true);}
  function lost() {
    if (state !== 'ok') return; state = 'lost'; keep();
    if (soon()) return byHand();
    show('画面出了点问题，正在重新打开'); timer = setTimeout(byHand, WAIT);
  }
  function restored() {
    if (state !== 'lost') return; state = 'reload'; clearTimeout(timer); keep();
    try {store.setItem(KEY, '1');} catch (e) {return byHand();}   // 记不下来就没法防反复刷新，改成按钮
    setTimeout(reload, 900);   // 留一点时间让人看到提示
  }
  const el = renderer.domElement; el.addEventListener('webglcontextlost', lost); el.addEventListener('webglcontextrestored', restored);
  const api = {ready() {readyAt = now();}, get state() {return state;}, get again() {return again;},
    lose() {api.ext = api.ext || renderer.getContext().getExtension('WEBGL_lose_context'); api.ext?.loseContext();}, restore() {api.ext?.restoreContext();}};
  return api;
}

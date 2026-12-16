// 生图建模 12-17：手机相册里的「阿嬷的画」——左边阿嬷的明信片（assets/ui/story/card_c1…webp，960×640），右边玩家在同一个地方拍的照片
//   走到那一章就翻到那一张；在画里的地方附近拍照，缩略图自动贴到右边（存 xm.storyPics，只存 320 宽的小图）；看过的章末场面在这里重看
const ART = new Set(['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8']);
const NEAR = 600;
export function makeStoryAlbum(ctx, api, {core, data, placeOf, replay, esc}) {
  const LS = 'xm.storyPics', CH = data.chapters; let on = false, pics = {};
  try {pics = JSON.parse(localStorage.getItem(LS)) || {};} catch (e) {}
  const css = document.createElement('style');
  css.textContent = `.sa-c{background:#fff9ec;border:2px solid var(--ui-rim,#d6b98d);border-radius:16px;padding:10px;margin-bottom:12px;color:#453c32}.sa-h{display:flex;justify-content:space-between;gap:8px;align-items:baseline;font-weight:900;font-size:14px}.sa-h small{font-size:12px;font-weight:700;color:#7d6c55}
.sa-p{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.sa-p>*{aspect-ratio:3/2;border-radius:8px;overflow:hidden;background:#efe3cb;display:flex;align-items:center;justify-content:center;text-align:center;font:700 12px/1.5 "Microsoft YaHei",sans-serif;color:#7d6c55;padding:0}.sa-p img{width:100%;height:100%;object-fit:cover;display:block}.sa-p .no{border:2px dashed #cdb487;box-sizing:border-box;padding:8px}
.sa-l{margin:8px 2px 0;font-size:13px;line-height:1.6}.sa-b{margin-top:8px;border:2px solid var(--ui-rim,#d6b98d);border-radius:999px;background:#fff4dc;color:#453c32;font:800 12px "Microsoft YaHei",sans-serif;padding:6px 14px;min-height:34px;cursor:pointer}.sa-off{opacity:.6}`;
  document.head.appendChild(css);
  const here = () => core.cur()?.ci ?? CH.length, count = () => CH.filter(c => pics[c.id]).length, lastOf = c => c.steps.at(-1);
  const redraw = () => {if (ctx.phoneUI?.open && ctx.phoneUI.page === 'photos') ctx.phoneUI.render();};
  function html() {
    const h = here();
    return `<div class="card tip">左边是阿嬷画的，右边放你在同一个地方拍的。站到画里的地方附近，按 K 拍一张就会贴上来。</div>` + CH.map((c, i) => {
      if (i > h) return `<div class="sa-c sa-off"><div class="sa-h">${esc(c.n)}<small>还没翻到</small></div></div>`;
      const e = lastOf(c).end, seen = e && core.S.seen[e] && ctx.story?.SC.ends[e];
      return `<div class="sa-c"><div class="sa-h">${esc(c.n)}<small>${esc(c.card)}</small></div><div class="sa-p"><div>${ART.has(c.id) ? `<img src="../assets/ui/story/card_${c.id}.webp" alt="阿嬷画的${esc(c.card)}">` : esc(c.card)}</div>${pics[c.id] ? `<div><img src="${pics[c.id]}" alt="你在${esc(c.card)}拍的照片"></div>` : '<div class="no">这一格还空着</div>'}</div><p class="sa-l">${esc(c.line)}</p>${seen ? `<button class="sa-b" data-sa="end:${e}">再看一遍「${esc(ctx.story.SC.ends[e].title)}」</button>` : ''}</div>`;
    }).join('');
  }
  // 拍完照：离哪张画的地方近就贴到哪张
  ctx.on('photo', o => {
    const m = api.getMode(), p = m === 'drive' ? api.drive.S : api.P; if (!p || (o && typeof o !== 'object')) return;
    let best = null, bd = NEAR; CH.forEach((c, i) => {if (i > here()) return; const q = placeOf(c.card); if (!q) return; const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < bd) {bd = d; best = c;}}); if (!best) return;
    const t0 = Date.now() - 4000; let n = 0;
    const grab = async () => {try {const a = await ctx.photo.album(), r = a.reduce((x, y) => !x || y.id > x.id ? y : x, null); if (r?.data && (!r.time || r.time >= t0)) {pics[best.id] = r.data; localStorage.setItem(LS, JSON.stringify(pics)); redraw(); return;}} catch (e) {} if (++n < 8) setTimeout(grab, 600);};
    setTimeout(grab, 500);
  });
  document.addEventListener('click', e => {
    const a = e.target.closest?.('[data-sa]');
    if (a) {e.stopPropagation(); const k = a.dataset.sa; if (k === 'tab') {on = true; redraw();} else if (k.startsWith('end:')) {ctx.phoneUI?.toggle?.(false); setTimeout(() => replay(k.slice(4)), 250);} return;}
    if (e.target.closest?.('[data-pc="photos"],[data-pc="album"]')) on = false;
  }, true);
  const stick = (id, data) => {pics[id] = data; try {localStorage.setItem(LS, JSON.stringify(pics));} catch (e) {} redraw();};   // 小任务里直接贴一张（第八张）
  return {count, html, stick,
    patch(page) {const old = page.html; page.html = () => {
      const h = old(), tab = `<button data-sa="tab" aria-pressed="${on}">阿嬷的画 ${count()}/${CH.length}</button>`, m = h.match(/<div class="pc-tabs">[\s\S]*?<\/div>/); if (!m) return h;
      let t = m[0].replace('</div>', tab + '</div>'); if (!on) return h.replace(m[0], t);
      return m[0].replace(/aria-pressed="true"/g, 'aria-pressed="false"').replace('</div>', tab + '</div>') + html();
    };}};
}

// 商场外墙大屏广告轮播（地编 12-23 第三轮：总策划「大屏白天全黑、夜里一整块浅蓝，做几幅自拟的广告轮播，不出现真品牌」）
// 屏幕位置由 tools/v2/mall_wanda_shell.py 记下、tools/v2/mall_wanda_place.py 换成模型局部坐标写进 v2/data/mall_screens.json：
//   { "<地标 id>": [[a, d, 底高 z, 宽, 高, 法向 na, nd], ...] }，挂在 tripo_lm.js 的 LOD（'tripo:'+id）下面，跟着模型走。
// 广告全是自拟的：活动、电影、美食、骑行、促销，用画布现画，不用图片、不出现真实品牌。每 7 秒横向擦换一幅。
const ADS = [
  {bg: ['#b3121b', '#e2401c'], fg: '#ffe7a8', t: '鹭岛冬日嘉年华', s: '12.24 — 1.3  金街夜市 · 灯会 · 舞台', deco: 'lantern'},
  {bg: ['#0b1a3c', '#1f4c8f'], fg: '#ffffff', t: '星港夜航', s: '海风影城  本周上映', deco: 'stars'},
  {bg: ['#f59b23', '#ffcf5a'], fg: '#5a2304', t: '沙茶面美食节', s: '金街 18 家老店  一碗 12 元起', deco: 'bowl'},
  {bg: ['#0a8f9c', '#45c7c0'], fg: '#ffffff', t: '环岛路骑行季', s: '周末扫码租车  看海 30 公里', deco: 'wave'},
  {bg: ['#e0407a', '#ff8fb1'], fg: '#ffffff', t: '新年焕新季', s: '全场满 300 减 50', deco: 'dots'},
];
function draw(g, W, H, ad) {
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, ad.bg[0]); gr.addColorStop(1, ad.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = .35; g.fillStyle = ad.fg;
  if (ad.deco === 'lantern') for (let i = 0; i < 6; i++) {const x = W * (.08 + i * .17), y = H * (.12 + (i % 2) * .06); g.fillStyle = '#ffd36b'; g.beginPath(); g.ellipse(x, y + 18, 16, 21, 0, 0, 7); g.fill(); g.fillRect(x - 1, 0, 2, y);}
  if (ad.deco === 'stars') for (let i = 0; i < 60; i++) {const x = (i * 97) % W, y = (i * 53) % (H * .6); g.fillRect(x, y, 2 + (i % 3), 2 + (i % 3));}
  if (ad.deco === 'bowl') {g.globalAlpha = .5; g.fillStyle = '#fff4d6'; g.beginPath(); g.ellipse(W * .84, H * .56, W * .13, H * .2, 0, 0, Math.PI); g.fill(); g.fillStyle = '#c4501a'; g.fillRect(W * .71, H * .54, W * .26, H * .04);}
  if (ad.deco === 'wave') {g.lineWidth = 6; g.strokeStyle = '#ffffff'; for (let k = 0; k < 3; k++) {g.beginPath(); for (let x = 0; x <= W; x += 8) g.lineTo(x, H * (.78 + k * .07) + Math.sin(x / 40 + k) * 8); g.stroke();}}
  if (ad.deco === 'dots') for (let i = 0; i < 26; i++) {g.beginPath(); g.arc((i * 131) % W, (i * 71) % H, 6 + (i % 4) * 4, 0, 7); g.fill();}
  g.restore();
  g.fillStyle = ad.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${Math.round(H * .26)}px "Microsoft YaHei","PingFang SC",sans-serif`; g.fillText(ad.t, W / 2, H * .44, W * .9);
  g.font = `${Math.round(H * .1)}px "Microsoft YaHei","PingFang SC",sans-serif`; g.fillText(ad.s, W / 2, H * .72, W * .9);
}
export function makeMallScreens(ctx) {
  const T = ctx.THREE, scene = ctx.scene, list = [];
  let night = 0, t0 = performance.now() / 1000;
  ctx.onTod = ctx.onTod || []; ctx.onTod.push(t => {night = t.night || 0; for (const s of list) s.mat.color.setScalar(1 - .15 * night);});
  fetch('./data/mall_screens.json?v=1012').then(r => r.json()).then(data => {
    const start = performance.now();
    const poll = setInterval(() => {
      for (const id of Object.keys(data)) {
        const lod = scene.getObjectByName('tripo:' + id); if (!lod || lod.userData.screens) continue; lod.userData.screens = 1;
        data[id].forEach(([a, d, z, w, h, na, nd], k) => {
          const W = 512, H = Math.round(512 * h / w), pages = ADS.map(ad => {const c = document.createElement('canvas'); c.width = W; c.height = H; draw(c.getContext('2d'), W, H, ad); return c;});
          const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.drawImage(pages[k % ADS.length], 0, 0);
          const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
          const mat = new T.MeshBasicMaterial({map: tex}); mat.color.setScalar(1 - .15 * night);
          const m = new T.Mesh(new T.PlaneGeometry(w - .6, h - .6), mat); m.name = 'mall_screen';
          m.position.set(a, z + h / 2, d); m.rotation.y = Math.atan2(na, nd); lod.add(m); m.updateMatrixWorld(true);
          list.push({pages, g, tex, mat, mesh: m, W, H, k, cur: k % ADS.length, wipe: -1});
        });
      }
      if (Object.keys(data).every(id => scene.getObjectByName('tripo:' + id)?.userData.screens) || performance.now() - start > 180e3) clearInterval(poll);
    }, 1000);
  }).catch(e => console.warn('mall_screens', e));
  // 每 7 秒换一幅；换的时候 0.6 秒从左往右擦过去。离相机 600 米外不更新贴图
  const cam = ctx.camera, P = new T.Vector3();
  (ctx.onFrame = ctx.onFrame || []).push(() => {
    const now = performance.now() / 1000 - t0;
    for (const s of list) {
      const slot = Math.floor((now + s.k * 2.3) / 7), nxt = (slot + s.k) % ADS.length, ph = (now + s.k * 2.3) % 7;
      if (nxt === s.cur && s.wipe < 0) continue;
      if (cam) {s.mesh.getWorldPosition(P); if (P.distanceTo(cam.position) > 600) {s.cur = nxt; s.wipe = -1; continue;}}
      const f = Math.min(1, ph / .6);
      s.g.drawImage(s.pages[s.cur], 0, 0); s.g.drawImage(s.pages[nxt], 0, 0, s.W * f, s.H, 0, 0, s.W * f, s.H);
      s.tex.needsUpdate = true;
      if (f >= 1) {s.cur = nxt; s.wipe = -1;} else s.wipe = 1;
    }
  });
  return {list};
}

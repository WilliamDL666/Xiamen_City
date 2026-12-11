// ---------- 嘉庚风格部件库 · 游戏端材质（生图建模 2026-12-11，总策划：外墙太干净，加石块分缝、红砖、瓦垄，以后所有嘉庚楼都用）----------
// 配套 tools/v2/bld/xmu/jg.py：Blender 那边每个面按米展开 UV（u 沿水平、v 沿面往上——墙面就是高度，屋面沿坡），材质名 jg_*
// 这里用画布自己画贴图（不用照片），按材质名套上去，同一张贴图兼做凹凸（bumpMap）：
//   jg_granite / jg_granite2（花岗岩）：一皮 0.5 米、一块 1 米左右错缝，每块深浅略不同，石缝凹进去
//   jg_stone（白石线脚、柱子）：细一点的分块
//   jg_brick（红砖）：顺砖错缝，灰白砂浆缝（材质颜色改白，颜色全在贴图里）
//   jg_green / jg_tile（绿琉璃、橙红瓦）：瓦垄 0.25 米一条（筒瓦的圆鼓亮面 + 两边阴影）、0.33 米一道瓦口横线
// 没有 UV 的旧模型不套（不然着色器会出黑块）
let T = null;
function make(THREE) {
  const tex = (w, h, draw, rep) => {const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;};
  const rnd = (i) => {const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s);};
  const grey = (g, v) => {const k = Math.max(0, Math.min(255, v * 255 | 0)); g.fillStyle = `rgb(${k},${k},${k})`;};
  const speckle = (g, w, h, n, a) => {for (let i = 0; i < n; i++) {grey(g, rnd(i) > .5 ? 1 : .7); g.globalAlpha = a * rnd(i + 9); g.fillRect(rnd(i + 3) * w, rnd(i + 5) * h, 2, 2);} g.globalAlpha = 1;};
  // 花岗岩：512 像素 = 2 米
  const ashlar = (course, lens, seed) => (g, w, h) => {
    grey(g, .55); g.fillRect(0, 0, w, h);
    const ppm = w / 2, ch = course * ppm, rows = Math.round(h / ch); let k = seed;
    for (let r = 0; r < rows; r++) {let x = r % 2 ? -lens[0] * ppm / 2 : 0;
      while (x < w) {const L = lens[(k++) % lens.length] * ppm; grey(g, .86 + rnd(k) * .14); g.fillRect(x + 2, r * ch + 2, L - 4, ch - 4);
        if (x + L > w) {g.fillRect(x + 2 - w, r * ch + 2, L - 4, ch - 4);} x += L;}}
    speckle(g, w, h, 2500, .25);};
  const stone = tex(512, 512, ashlar(.5, [1, .75, 1.25, 1], 1), [.5, .5]);
  const fine = tex(256, 256, ashlar(.5, [.5, .5, .75], 7), [.5, .5]);
  // 红砖：512 像素 = 1 米；一皮 0.0625 米，砖长 0.25 米，砂浆缝浅灰
  const brick = tex(512, 512, (g, w, h) => {g.fillStyle = '#d9cfbf'; g.fillRect(0, 0, w, h); const ch = h / 16, L = w / 4;
    for (let r = 0; r < 16; r++) for (let i = -1; i < 5; i++) {const x = i * L + (r % 2 ? L / 2 : 0), v = rnd(r * 9 + i);
      g.fillStyle = `rgb(${172 + v * 40 | 0},${70 + v * 22 | 0},${50 + v * 16 | 0})`; g.fillRect(x + 3, r * ch + 3, L - 6, ch - 5);}
    speckle(g, w, h, 1500, .15);}, [1, 1]);
  // 瓦：512 像素 = 1 米；u 方向四条瓦垄
  const tile = tex(512, 512, (g, w, h) => {const P = w / 4;
    for (let x = 0; x < w; x++) {const f = (x % P) / P, v = f < .55 ? .72 + .28 * Math.sin(f / .55 * Math.PI) : .5 + .12 * Math.sin((f - .55) / .45 * Math.PI); grey(g, v); g.fillRect(x, 0, 1, h);}
    for (let y = 0; y < h; y += h / 3) {g.globalAlpha = .45; grey(g, .25); g.fillRect(0, y, w, 4); g.globalAlpha = .2; grey(g, 1); g.fillRect(0, y + 4, w, 3); g.globalAlpha = 1;}}, [1, 1]);
  return {stone, fine, brick, tile};
}
const RULE = {jg_granite: ['stone', .05], jg_granite2: ['stone', .05], jg_stone: ['fine', .03], jg_brick: ['brick', .04], jg_green: ['tile', .06], jg_tile: ['tile', .06]};
// 给一个 GLB 场景套嘉庚贴图（同一个材质只处理一次）
export function applyJgTex(THREE, root) {
  T = T || make(THREE);
  root.traverse(o => {
    if (!o.isMesh || !o.geometry.attributes.uv) return;
    const m = o.material, r = m && RULE[m.name]; if (!r || m.userData.jgTex) return;
    m.userData.jgTex = 1; const t = T[r[0]]; m.map = t; m.bumpMap = t; m.bumpScale = r[1] * 10;
    if (r[0] === 'brick') m.color.set('#ffffff');
    m.needsUpdate = true;
  });
}

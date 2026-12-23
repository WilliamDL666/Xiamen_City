// 地编 12-23：湖里万达、宝龙一城、磐基中心、中华城四座外壳夜里亮起来（总策划：参照万象城、SM 外壳夜里的样子）
// 外壳是 tripo_lm.js 摆的 glb（raw/mall_build 那套材质名）。tripo_lm 只给贴图 0.25 倍的夜光，玻璃是深色贴图，几乎不亮。
// 这里按材质名重新给夜光：灯箱、金字、LED、大屏按自己的颜色亮；玻璃把贴图反过来当夜光（玻璃格子亮、窗框暗），像里面开着灯。
// 只改这三座的材质，onTod 排在 tripo_lm 后面，覆盖它设的 emissiveIntensity。
const IDS = ['wanda', 'powerlong', 'paji', 'zhonghua'];
// [匹配材质名, 夜里亮度, 方式]：map = 用原贴图发光；inv = 贴图反相发光（暖色）；flat = 纯色发光
const RULES = [
  [/^(led|led_b|gold|sign_gold|sign_w|sign_blue)$/, 1.5, 'map'],
  // 第 6 项 = 白天也保留的发光（第四轮，总策划：金街匾额的字白天太暗；匾额在牌坊瓦檐的阴影里）
  [/^gold_hi$/, 1.6, 'map', null, null, .55],
  [/^sign_red$/, 1.0, 'map'],
  [/^red$/, .4, 'map'],   // 宝龙的红色竖板：只微微透光，全亮像霓虹灯
  [/^sp\d$/, 1.2, 'map'],
  [/^screen$/, .15, 'flat', '#1b2a44'],                 // 屏幕外框暗着，画面由 mall_screens.js 的广告轮播贴上去
  // 第 5 项写成 [每格贴图横着分几格, 竖着分几格, 关灯比例, 'uv'] = 按窗自己的贴图格子随机（12-24）：亮块和窗框、店面正好对齐；0 = 一整块面一起亮暗
  // 第 5 项 = 随机亮灯的格子大小 [横, 高]（米，按世界坐标分格：有的格全亮、有的半亮、有的关灯，和城里楼的窗一样；贴图只是一格窗，没法在贴图里随机）
  [/^(glass_shop|gj_shop)$/, 1.25, 'inv', '#ffcf8f', [6, 6, .25]],
  [/^glass_light$/, 1.0, 'inv', '#ffe6bd'],
  [/^wd_glass$/, .9, 'inv', '#ffdcae', [3, 5.5, .5]],
  [/^(glass_pl|glass_pj)$/, .9, 'inv', '#f6ead6', [3, 4, .55]],   // 塔楼写字楼：偏白，一半多的格关灯
  [/^punch_pj$/, .9, 'inv', '#ffd49a', [3, 4, .5]],
  // 宝龙一城（12-23 第五轮，湖蓝加金）
  [/^b[lf]_win(d?\d|_\w+)$/, .95, 'map', null, null, .3], [/^bl_sign$/, .95, 'map', null, null, .25], [/^b[lf]_door$/, 1.05, 'map', null, null, .3],
  [/^bl_glass$/, .75, 'inv', '#ffe0a8', [1, 1, .35, 'uv']], [/^bl_tower$/, .7, 'inv', '#ffe9c4', [1, 1, .55, 'uv']], [/^bl_lit$/, 1.4, 'map', null, null, .4],
  [/^bl_poster$/, .7, 'map', null, null, .2], [/^bl_(scale|wave|gold|stripe)$/, .3, 'map', null, null, .12], [/^bl_(stone|cream|floor)$/, .12, 'map', null, null, .2], [/^bl_(blue|deep|roof|ink)$/, .1, 'map', null, null, .06],
  // 湖里万达（12-23 第五轮，正红加橙）
  [/^wf_win[dgh]?\d?$/, .95, 'map', null, null, .3], [/^wf_stall\d$/, 1.1, 'map', null, null, .3], [/^wf_house\d$/, .35, 'map', null, null, .22], [/^wf_sign$/, .95, 'map', null, null, .25], [/^wf_door$/, 1.05, 'map', null, null, .3],
  [/^wf_glass$/, .8, 'inv', '#ffd9a0', [1, 1, .3, 'uv']], [/^wf_(lit|hi)$/, 1.4, 'map', null, null, .45], [/^wf_lat$/, .62, 'map', null, null, .16], [/^wf_rib$/, .6, 'map', null, null, .16], [/^wf_poster$/, .7, 'map', null, null, .2],
  [/^wf_(gold|strip[eo]|paint)$/, .3, 'map', null, null, .12], [/^wf_(stone|cream|cool)$/, .12, 'map', null, null, .2], [/^wf_/, .12, 'map', null, null, .08],
  // 中华城（12-24 第四轮，红砖加花砖）：橱窗贴图画的就是亮着灯的店里，直接发光；楼上的窗用 glass：只有玻璃那几块亮，红砖、窗套、百叶不沾光
  [/^z[hyf]_w_\w+$/, .95, 'map', null, null, .3], [/^z[hy]_sign$/, .95, 'map', null, null, .25], [/^z[hf]_door$/, 1.05, 'map', null, null, .3], [/^zh_(hi|lamp)$/, 1.4, 'map', null, null, .45], [/^zh_name$/, 1.15, 'map', null, null, .4],
  [/^zh_win2$/, 1.0, 'glass', '#ffd9a0', [1, 1, .4, 'uv'], 0, [.8, '#ffc79a']], [/^zh_win3$/, 1.0, 'glass', '#ffd9a0', [1, 2, .4, 'uv'], 0, [.8, '#ffc79a']], [/^zh_lens$/, .4, 'glass', '#ffe8c8'],
  [/^z[hy]_(tiles|gold)$/, .32, 'map', null, null, .14], [/^zh_(gable|stripe|stripr|tile|hema)$/, .3, 'map', null, null, .12], // 墙面暖光（12-24 总策划：夜里红砖全黑、米色墙发灰）：贴图自己的颜色乘暖色，二层花坛和檐口往上打的光由下往上变弱
  [/^zh_brick$/, .62, 'map', '#ffc79a', [0, 0, 0, 'wash'], .16], [/^zh_(pal|balu|cream_|green_)$/, .44, 'map', '#ffcf94', [0, 0, 0, 'wash'], .16],
  [/^z[hy]_(pal|balu|pave|brick|yard|cream_|green_|sky)$/, .16, 'map', null, null, .16],
  // 磐基（12-24，酒红加金）
  [/^p[jf]_[ws]_\w+$/, .95, 'map', null, null, .3], [/^pj_sign$/, .95, 'map', null, null, .25], [/^p[jf]_door$/, 1.05, 'map', null, null, .3], [/^pj_(hi|lamp)$/, 1.4, 'map', null, null, .45],
  [/^pj_tall$/, 1.0, 'glass', '#ffd9a0', [1, 1, .35, 'uv'], 0, [.72, '#ffcf9a']], [/^pj_office$/, .95, 'glass', '#ffe2b4', [1, 1, .5, 'uv'], 0, [.5, '#ffd0a0']], [/^pj_tower$/, .9, 'glass', '#ffe2b4', [1, 1, .5, 'uv'], 0, [.46, '#ffd0a0']], [/^pj_lens$/, .6, 'glass', '#ffe8c8'],
  [/^pj_dia$/, .6, 'map', '#ffd0a4', [0, 0, 0, 'wash'], .16], [/^pj_(pal|stone)$/, .42, 'map', '#ffcf94', [0, 0, 0, 'wash'], .16], [/^pj_gold$/, .5, 'map', null, null, .14],
  [/^(wd_panel|wd_stone|stone_pl|stone_pj|gj_wall|granite|tile|ridge)$/, .06, 'map'],
];

export function makeMallNight(ctx) {
  const T = ctx.THREE, cache = new Map();
  // 贴图反相：亮度低（玻璃）的地方发光，亮的（窗框、窗间墙）不发光；乘上暖色
  const pack = (c, map, key) => {const t = new T.CanvasTexture(c); t.colorSpace = map.colorSpace; t.wrapS = map.wrapS; t.wrapT = map.wrapT; t.repeat.copy(map.repeat); t.offset.copy(map.offset); t.flipY = map.flipY; t.anisotropy = 4; t.needsUpdate = true; cache.set(key, t); return t;};
  const invTex = (map, col, glass, wall) => {   // wall = [亮度, 颜色]：玻璃以外的墙也微微亮，不透明度写成 200，亮灯随机只管玻璃（255）
    const key = map.uuid + col + (glass ? 'g' : ''); if (cache.has(key)) return cache.get(key);
    const img = map.image; if (!img || !img.width) return null;
    const s = Math.min(1, 512 / Math.max(img.width, img.height)), w = Math.max(4, img.width * s | 0), h = Math.max(4, img.height * s | 0);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h), p = d.data; let lo = 255, hi = 0;
    if (glass) {const C = new T.Color(col), W = wall && new T.Color(wall[1]).convertLinearToSRGB(); for (let i = 0; i < p.length; i += 4) {const v = p[i + 2] > p[i] + 24 && p[i + 1] > p[i + 2] * .84 && p[i + 2] > p[i + 1] * .97 ? .72 + .28 * p[i + 1] / 255 : 0; if (!v) {if (wall) {p[i] *= W.r * wall[0]; p[i + 1] *= W.g * wall[0]; p[i + 2] *= W.b * wall[0]; p[i + 3] = 200;} else p[i] = p[i + 1] = p[i + 2] = 0; continue;} p[i] = C.r * 255 * v; p[i + 1] = C.g * 255 * v; p[i + 2] = C.b * 255 * v;} g.putImageData(d, 0, 0); return pack(c, map, key);}   // 只认玻璃的青蓝色
    for (let i = 0; i < p.length; i += 4) {const l = .3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2]; if (l < lo) lo = l; if (l > hi) hi = l;}
    const C = new T.Color(col), span = Math.max(20, hi - lo), L = (i) => .3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2];
    // 找窗框：整列 / 整行偏亮的是框，框之间是一格窗；每格随机亮暗（有的全亮、有的半亮、有的关灯），和城里楼的窗一样
    const cm = new Float32Array(w), rm = new Float32Array(h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {const l = L((y * w + x) * 4); cm[x] += l / h; rm[y] += l / w;}
    const cut = (a) => {const mid = (Math.min(...a) + Math.max(...a)) / 2, id = new Int16Array(a.length); let k = 0; for (let i = 0; i < a.length; i++) {if (a[i] > mid && i && a[i - 1] <= mid) k++; id[i] = k;} return [id, k + 1];};
    const [cx, nx] = cut(cm), [cy, ny] = cut(rm), LV = [1, 1, .85, .6, .3, .12, .05], cell = new Float32Array(nx * ny);
    let seed = 7; for (let i = 0; i < cell.length; i++) {seed = (seed * 16807) % 2147483647; cell[i] = LV[seed % LV.length];}
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {const i = (y * w + x) * 4, v = Math.min(1, Math.max(0, (hi - L(i)) / span)) ** 1.4 * cell[cy[y] * nx + cx[x]];
      p[i] = C.r * 255 * v; p[i + 1] = C.g * 255 * v; p[i + 2] = C.b * 255 * v;}
    g.putImageData(d, 0, 0);
    return pack(c, map, key);
  };
  const lit = [];   // [材质, 夜里亮度]
  // 每块面（连在一起的三角形）一个随机数，存成顶点属性 aMn = [贴图格 u, 贴图格 v, 随机数]；u、v 往面的中间收一点点，边上不会算到隔壁格
  const cells = (o, su, sv) => {const g = o.geometry, uv = g.attributes.uv, p = g.attributes.position, map = [].concat(o.material)[0].map; if (g.attributes.aMn || !uv || !g.index) return; const n = uv.count, F = new Int32Array(n), I = g.index.array;
    for (let i = 0; i < n; i++) F[i] = i; const top = i => {while (F[i] !== i) i = F[i] = F[F[i]]; return i;};
    for (let i = 0; i < I.length; i += 3) {const a = top(I[i]); F[top(I[i + 1])] = a; F[top(I[i + 2])] = a;}
    const U = new Float32Array(n * 3), v2 = new T.Vector2(), S = new Map(); if (map) map.updateMatrix();
    for (let i = 0; i < n; i++) {v2.fromBufferAttribute(uv, i); if (map) v2.applyMatrix3(map.matrix); U[i * 3] = v2.x * su; U[i * 3 + 1] = v2.y * sv; const r = top(i), s = S.get(r) || S.set(r, [0, 0, 0, 0, 0, 0]).get(r); s[0]++; s[1] += U[i * 3]; s[2] += U[i * 3 + 1]; s[3] += p.getX(i); s[4] += p.getY(i); s[5] += p.getZ(i);}
    for (let i = 0; i < n; i++) {const s = S.get(top(i)), k = s[0], h = Math.sin(s[3] / k * 12.99 + s[4] / k * 78.23 + s[5] / k * 37.72) * 43758.5453; U[i * 3] += (s[1] / k - U[i * 3]) * .002; U[i * 3 + 1] += (s[2] / k - U[i * 3 + 1]) * .002; U[i * 3 + 2] = h - Math.floor(h);}
    g.setAttribute('aMn', new T.BufferAttribute(U, 3));};
  const WASH = y0 => `{float wy = vMnY - ${y0.toFixed(2)}; totalEmissiveRadiance *= wy < 5.4 ? .62 + .5 * smoothstep(0., 4.6, wy) : .6 + .6 * exp(-(wy - 5.4) / 4.) + .25 * smoothstep(16., 20., wy);}`;
  // 按世界坐标分格随机亮暗：cell = [横, 高, 关灯比例]
  const rand = (m, [cw, ch, off, way], wall) => {const ob = m.onBeforeCompile, ok = m.customProgramCacheKey;
    m.onBeforeCompile = (sh, r) => {if (ob) ob.call(m, sh, r);
      const pick = `totalEmissiveRadiance *= mh < ${off.toFixed(2)} ? .04 + .1 * mh : (mh < ${(off + (1 - off) * .3).toFixed(2)} ? .45 : 1.);`;
      if (way === 'uv') {sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aMn; varying vec3 vMn;').replace('#include <project_vertex>', '#include <project_vertex>\nvMn = aMn;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMn;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {float mh = fract(sin(dot(vec3(floor(vMn.xy), floor(vMn.z * 251.0 + .5)), vec3(12.9898, 78.233, 37.719))) * 43758.5453); ${wall === undefined ? pick : `if (emissiveColor.a > .9) {${pick}} else ${WASH(wall)}`}}`);
        if (wall !== undefined) sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vMn;', 'varying vec3 vMn; varying float vMnY;'), sh.vertexShader = sh.vertexShader.replace('varying vec3 vMn;', 'varying vec3 vMn; varying float vMnY;').replace('vMn = aMn;', 'vMn = aMn; vMnY = (modelMatrix * vec4(transformed, 1.0)).y;'); return;}
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMnW;').replace('#include <project_vertex>', '#include <project_vertex>\nvMnW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMnW;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {vec3 mc = floor(vMnW / vec3(${cw.toFixed(2)}, ${ch.toFixed(2)}, ${cw.toFixed(2)}) + .001); float mh = fract(sin(dot(mc, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
         totalEmissiveRadiance *= mh < ${off.toFixed(2)} ? .04 + .1 * mh : (mh < ${(off + (1 - off) * .3).toFixed(2)} ? .45 : 1.);}`);};
    m.customProgramCacheKey = () => (ok ? ok.call(m) : '') + `|mn${cw},${ch},${off},${way || ''}${wall === undefined ? '' : 'w' + wall}`;};
  // 墙面洗墙光：按离地高度，骑楼里靠近廊顶的灯处亮，二层往上从花坛处往上变弱，檐口下再亮一点
  const wash = (m, y0) => {const ob = m.onBeforeCompile, ok = m.customProgramCacheKey;
    m.onBeforeCompile = (sh, r) => {if (ob) ob.call(m, sh, r);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vMnY;').replace('#include <project_vertex>', '#include <project_vertex>\nvMnY = (modelMatrix * vec4(transformed, 1.0)).y;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMnY;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${WASH(y0)}`);};
    m.customProgramCacheKey = () => (ok ? ok.call(m) : '') + `|mw${y0.toFixed(2)}`;};
  const fit = (root) => {
    root.traverse(o => {if (!o.isMesh) return;
      for (const m of [].concat(o.material)) {if (!m) continue; const R0 = RULES.find(R => R[0].test((m.name || '').replace(/\.\d+$/, ''))); if (R0 && R0[4] && R0[4][3]) cells(o, R0[4][0], R0[4][1]);
        if (m.userData.__night) continue; m.userData.__night = 1;
        const nm = (m.name || '').replace(/\.\d+$/, ''), r = RULES.find(R => R[0].test(nm)); if (!r) continue;
        const [, k, how, col, cell, day, wall] = r;
        if (how === 'flat') {m.emissive = new T.Color(col); m.emissiveMap = null;}
        else if (how === 'inv' || how === 'glass') {const t = m.map && invTex(m.map, col, how === 'glass', wall); if (!t) continue; m.emissive = new T.Color('#ffffff'); m.emissiveMap = t;}
        else {if (!m.map) continue; m.emissive = new T.Color(col || '#ffffff'); m.emissiveMap = m.map;}
        if (cell && cell[3] === 'wash') wash(m, root.position.y); else if (cell) rand(m, cell, wall && root.position.y);
        m.needsUpdate = true; lit.push([m, k, day || 0]);}});
  };
  let night = (ctx.look?.TOD?.[ctx.getTod?.()] || {night: 0}).night || 0;
  const apply = () => {for (const [m, k, day] of lit) m.emissiveIntensity = Math.max(k * night, day);};
  ctx.onTod.push(t => {night = t.night || 0; queueMicrotask(apply);});   // 等这一轮 onTod 全跑完（tripo_lm 的在后面也会改）再设
  // 外壳是异步加载的：每秒找一次，三座都找到就停
  const left = new Set(IDS);
  const look = setInterval(() => {
    for (const id of [...left]) {const o = ctx.scene.getObjectByName('tripo:' + id); if (!o) continue; left.delete(id); fit(o); apply();}
    if (!left.size) clearInterval(look);
  }, 1000);
  setTimeout(() => clearInterval(look), 180000);
  return {lit, ids: IDS};
}

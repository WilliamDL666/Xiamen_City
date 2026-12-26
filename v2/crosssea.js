// ---------- 地铁 1 号线跨海段过场布景（地编，2026-11-30）----------
// 给 metro_ride.js 换掉占位的 mkStage：坐车北行出吕厝后一闪白，人和车到「布景坐标」里——列车沿 lx = −1.9 往 +Z 开，停在集美学村站（lz = LST）
// 布景是 1:1 照真实地理摆的（tools/v2/crosssea.py → data/crosssea.json）：
//   +Z 是真实线路从高崎隧道口指向集美学村站的方向，+X 是车头朝前时的左手边（西），隧道口在 lz = −120，车站在 lz = LST
//   海岸线（OSM）、厦门大桥 / 杏林大桥 + 鹰厦线铁路桥 / 集美大桥（OSM 位置）、海堤路（开口段 800 米是桥、集美一侧还是海堤）、
//   龙舟池、南薰楼、鳌园、两岸楼群（3D-GloBFP 楼高，集美学村核心区按嘉庚风格：红砖墙 + 绿琉璃 / 橙红瓦大屋顶）
// 实景照片对照（地编-跨海段交接.md 有出处）：轨道桥在公路桥西侧、全线高架；海堤段公路和轨道之间是绿化带（三角梅）；
//   车窗外一边是海、远处一道低平的长梁桥；集美学村站是全线唯一的地面站，站房嘉庚风格（米白墙、红砖壁柱、拱窗、红瓦坡顶）
// 对外：makeSeaStage(ctx) → {LST, Z0, load(), build(P)}；build 同步返回 {g, sky}（和占位 mkStage 一样），数据没到时先建不靠数据的部分，到了再补
import {bayFinish, inlet, campusWalls, bayLife, groves, bridgeLines} from './metro_bay.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const SEA_Z0 = -120, SEA_LST = 2150.3;   // 和 tools/v2/crosssea.py 输出的 Z0 / LST 一致（隧道口 → 集美学村站 2270 米）

export function makeSeaStage(ctx) {
  const {THREE, cv, ctex} = ctx, PI = Math.PI;
  let DATA = null, pend = null;
  const load = () => pend || (pend = fetch('data/crosssea.json?v=1012').then(r => r.json()).then(d => {DATA = d; if (Math.abs(d.LST - SEA_LST) > .5) console.warn('跨海布景：data LST', d.LST, '≠ 代码', SEA_LST); for (const f of waiters) f(); waiters.length = 0; return d;}).catch(e => console.error('跨海布景数据', e)));
  const waiters = [];
  setTimeout(load, 25000);   // 开局 25 秒后后台取（1.4 MB），一般坐上车之前早到了

  // ---------- 几何累加器（顶点色、非索引、平面法线）----------
  function GB() {
    const P = [], C = [];
    const col = c => {const k = new THREE.Color(c); return [k.r, k.g, k.b];};
    const o = {P, C,
      tri(a, b, c, k) {P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); const q = typeof k === 'string' || typeof k === 'number' ? col(k) : k; for (let i = 0; i < 3; i++) C.push(q[0], q[1], q[2]);},
      quad(a, b, c, d, k) {const q = typeof k === 'string' || typeof k === 'number' ? col(k) : k; o.tri(a, b, c, q); o.tri(a, c, d, q);},
      box(x0, x1, y0, y1, z0, z1, k) {const q = col(k);
        const v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
        for (const [a, b, c, d] of [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]]) o.quad(v[a], v[b], v[c], v[d], q);},
      // 沿 (x, z) 方向摆的长方体：中心 (cx, cz)、朝向 h（绕 Y，0 = 沿 +Z）、半宽 hw、半长 hl
      obox(cx, cz, h, hw, hl, y0, y1, k) {const q = col(k), c = Math.cos(h), s = Math.sin(h), p = (u, v) => [cx + u * c + v * s, cz - u * s + v * c];
        const A = p(-hw, -hl), B = p(hw, -hl), Cc = p(hw, hl), D = p(-hw, hl), v = [[A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], [D[0], y0, D[1]], [Cc[0], y0, Cc[1]], [Cc[0], y1, Cc[1]], [D[0], y1, D[1]]];
        for (const [a, b, cc, d] of [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]]) o.quad(v[a], v[b], v[cc], v[d], q);},
      geo() {const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return g;}};
    return o;
  }
  const toy = m => {m.userData.toy = true; return m;};
  const litV = (o = {}) => {const m = toy(new THREE.MeshStandardMaterial(Object.assign({vertexColors: true, roughness: .85, metalness: 0, envMapIntensity: .35, side: THREE.DoubleSide}, o)));
    m.onBeforeCompile = s => {s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * .14;');}; return m;};   // 玩具风：自带一点自发光，背光面不发黑
  const rnd = (() => {let s = 20171231; return () => (s = (s * 16807) % 2147483647) / 2147483647;})();
  const pal = ['#f3efe6', '#e9e4d8', '#dfe6ec', '#f1e2d3', '#e6ecdf', '#f4eadb', '#d9dfe6', '#efe9f2', '#f6f1e1', '#e3e0d8'];

  function build(P) {
    const {scene, SW, LC, YS, RAIL_S, LST, FONT} = P;
    const g = new THREE.Group(); g.userData.metroKeep = true; g.visible = false; scene.add(g);
    let mask = null, LD = null;   // 陆地格子（数据到了才有；桥墩落脚要用，所以放最前面）
    const initMask = D => {if (mask) return; LD = D.land; mask = new Uint8Array(LD.nx * LD.nz); for (const [j, a, c] of D.land.runs) mask.fill(1, j * LD.nx + a, j * LD.nx + c);};
    if (DATA) initMask(DATA);
    const root = new THREE.Group(); {const [x, z] = SW(0, 0); root.position.set(x, 0, z); root.rotation.y = LC.yaw;} g.add(root);   // 本地 X = lx、Z = lz
    const add = (geo, mat, ro) => {const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = false; m.frustumCulled = false; if (ro !== undefined) m.renderOrder = ro; root.add(m); return m;};
    // 天空（渐变球，跟着镜头走；metro_ride.js 的 stageOn 按昼夜改 top / hor）
    const sky = new THREE.Mesh(new THREE.SphereGeometry(9000, 24, 12), toy(new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {top: {value: new THREE.Color('#3f8fe0')}, hor: {value: new THREE.Color('#d8ecf8')}},
      vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 top,hor;varying vec3 vP;void main(){float h=clamp(normalize(vP).y*2.2,0.,1.);gl_FragColor=vec4(mix(hor,top,h),1.);}'})));
    sky.renderOrder = -10; g.add(sky);
    // 海面：游戏里同一种水面着色器（生图建模调过的去冰感版本）；布景远离真实海岸，岸线贴图读不到，关掉岸边浪花、深浅水色拉近
    const seaMat = ctx.waterMat ? ctx.waterMat({deep: [.012, .075, .12], shallow: [.02, .11, .15], amp: .13, foam: 0}) : toy(new THREE.MeshStandardMaterial({color: '#2a6f86', roughness: .2}));
    {const sea = add(new THREE.PlaneGeometry(22000, 22000).rotateX(-PI / 2), bayFinish ? inlet(ctx,LST) : seaMat); sea.position.set(0, YS, LST / 2);}
    const M = {lit: litV(), glass: toy(new THREE.MeshStandardMaterial({color: '#9cc3d2', roughness: .15, metalness: .1, transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide})),
      glow: toy(new THREE.MeshBasicMaterial({vertexColors: true}))};
    if (bayFinish) {const tick=bayLife(ctx,root,YS,GB,M);(ctx.onFrame=ctx.onFrame||[]).push(()=>{if(g.visible)tick();});}
    const LH = 2.6, GY = YS + LH, DY = YS + 3.0;                     // 陆地、海堤顶面
    const TOP = RAIL_S - .3, BOT = RAIL_S - 2.5;                      // 轨道梁顶（道床）、梁底
    const DYKE = [[-140, 245], [1045, LST + 70]];                      // 海堤：高崎一侧一小段 + 开口桥（245~1045）+ 集美一侧到岸（OSM 海堤路：桥 240~1049）
    const inDyke = z => DYKE.some(([a, b]) => z >= a && z <= b);
    const ROAD = [-26, -6];                                            // 海堤路：20 米宽、四车道，在轨道东侧（右手边）
    const ST0 = LST - 64, ST1 = LST + 64;                              // 集美学村站台范围

    // ================= 1. 轨道桥（全线高架）+ 隧道口 =================
    {const b = GB(), Z1 = LST + 320;
      // 箱梁：顶宽 9.6、底宽 5.2，站里另做
      const girder = (z0, z1) => {const tw = 4.8, bw = 2.6; b.quad([-tw, TOP, z0], [tw, TOP, z0], [tw, TOP, z1], [-tw, TOP, z1], '#c9c6bf');
        for (const s of [-1, 1]) {b.quad([s * tw, TOP, z0], [s * tw, TOP - .45, z0], [s * tw, TOP - .45, z1], [s * tw, TOP, z1], '#d6d3cc'); b.quad([s * tw, TOP - .45, z0], [s * bw, BOT, z0], [s * bw, BOT, z1], [s * tw, TOP - .45, z1], '#bdb9b1');}
        b.quad([-bw, BOT, z0], [bw, BOT, z0], [bw, BOT, z1], [-bw, BOT, z1], '#a9a59d');};
      girder(-120, ST0); girder(ST1, Z1);
      // 道床 + 钢轨（两条线 lx = ±1.9，轨距 1.435）
      for (const tx of [-1.9, 1.9]) {b.box(tx - 1.3, tx + 1.3, TOP, TOP + .14, -330, Z1, '#9a978f'); for (const r of [-.7175, .7175]) b.box(tx + r - .04, tx + r + .04, TOP + .14, RAIL_S, -330, Z1, '#6f7378');}
      // 两侧矮墙（1.1 米）+ 墙顶扶手；站台段不要
      for (const [z0, z1] of [[-120, ST0], [ST1, Z1]]) for (const s of [-1, 1]) {b.box(s * 4.8 - (s > 0 ? .25 : 0), s * 4.8 + (s < 0 ? .25 : 0), TOP, TOP + 1.1, z0, z1, '#dedbd3'); b.box(s * 4.68 - .05, s * 4.68 + .05, TOP + 1.1, TOP + 1.18, z0, z1, '#8b9096');}
      // 桥墩：每 30 米一根，海里从海底起、海堤上 / 陆地上从地面起；顶上一道盖梁
      for (let z = -90; z < Z1; z += 30) {if (z > ST0 - 10 && z < ST1 + 10) continue; const base = inDyke(z) ? DY : landAt(0, z) ? GY : YS - 2;
        b.box(-1.15, 1.15, base, BOT, z - 1, z + 1, '#b8b4ab'); b.box(-3, 3, BOT - 1.2, BOT, z - 1.2, z + 1.2, '#c4c0b7');}
      // 接触网：每 50 米两侧各一根立柱 + 伸到轨道上方的腕臂；两根接触线、两根承力索
      for (let z = -100; z < Z1; z += 50) for (const s of [-1, 1]) {const x = s * 4.35; b.box(x - .14, x + .14, TOP + 1.1, RAIL_S + 7, z - .14, z + .14, '#7f878f'); b.box(Math.min(x, s * 1.4), Math.max(x, s * 1.4), RAIL_S + 6.1, RAIL_S + 6.22, z - .05, z + .05, '#8d949b'); b.box(Math.min(x, s * .2), Math.max(x, s * .2), RAIL_S + 5.35, RAIL_S + 5.45, z - .05, z + .05, '#8d949b');}
      for (const tx of [-1.9, 1.9]) {b.box(tx - .03, tx + .03, RAIL_S + 5.17, RAIL_S + 5.23, -330, Z1, '#2b2d30'); b.box(tx - .03, tx + .03, RAIL_S + 6.05, RAIL_S + 6.1, -330, Z1, '#2b2d30');}
      // 隧道（高崎一侧，出来就是海）：lz −330 ~ −120 一节封闭的洞（墙、顶、灯带）+ 洞口端墙 + 外面一座土坡
      const TY = RAIL_S + 6.6;
      for (const s of [-1, 1]) b.box(s * 5.4 - .3, s * 5.4 + .3, BOT, TY, -340, -120, '#56595c');
      b.box(-5.7, 5.7, BOT, TOP, -340, -120, '#6b6d70');   // 洞里的底板
      b.box(-5.7, 5.7, TY, TY + .6, -340, -120, '#4a4d50');
      b.box(-9, -5.7, BOT - 6, TY + 3, -122, -118, '#cfcac0'); b.box(5.7, 9, BOT - 6, TY + 3, -122, -118, '#cfcac0'); b.box(-5.7, 5.7, TY, TY + 3, -122, -118, '#cfcac0');   // 洞门
      b.box(-9.4, 9.4, TY + 3, TY + 3.5, -123, -117, '#e3dfd6'); b.box(-12, 12, GY, BOT - 6, -125, -117, '#cfcac0');
      {const hill = (x, z) => [x, Math.max(GY, TY + 2 - Math.max(0, -120 - z) * .0 - Math.abs(x) * .55), z];   // 土坡：横着往两边落
        for (let z = -340; z < -120; z += 22) for (const s of [-1, 1]) {const z1 = Math.min(-120, z + 22), xs = [6, 14, 24, 34]; for (let i = 0; i < xs.length - 1; i++) b.quad(hill(s * xs[i], z), hill(s * xs[i + 1], z), hill(s * xs[i + 1], z1), hill(s * xs[i], z1), i ? '#8fae6e' : '#86a566');}
        b.quad([-6, TY + .6, -340], [6, TY + .6, -340], [6, TY + .6, -120], [-6, TY + .6, -120], '#86a566');}
      add(b.geo(), M.lit);
      // 隧道灯（每 12 米一盏，不受光）
      const gl = GB(); for (let z = -336; z < -122; z += 12) for (const s of [-1, 1]) gl.box(s * 5.05 - .06, s * 5.05 + .06, RAIL_S + 3.2, RAIL_S + 3.5, z, z + 2.4, '#fff3cf');
      add(gl.geo(), M.glow);
      // 海堤段公路一侧的透明声屏障（墙顶以上 1.3 米，钢立柱每 3 米，玻璃一块）——近处一根根掠过窗外
      const sb = GB(), gs = GB();
      for (const [a, z1] of DYKE) {const z0 = Math.max(a, -110), zz = Math.min(z1, ST0 - 2); if (zz <= z0) continue;
        for (let z = z0; z < zz; z += 3) sb.box(-4.86, -4.74, TOP + 1.1, TOP + 2.45, z - .05, z + .05, '#6d7780');
        sb.box(-4.88, -4.72, TOP + 2.4, TOP + 2.5, z0, zz, '#6d7780'); gs.quad([-4.8, TOP + 1.1, z0], [-4.8, TOP + 1.1, zz], [-4.8, TOP + 2.4, zz], [-4.8, TOP + 2.4, z0], '#ffffff');}   // 顶比车窗里的眼睛低：坐车看得到墙外的海
      add(sb.geo(), M.lit); add(gs.geo(), M.glass, 2);
    }

    // ================= 2. 海堤 + 海堤路 + 开口段公路桥 =================
    {const b = GB();
      for (const [z0, z1] of DYKE) {
        b.quad([-34, DY, z0], [12, DY, z0], [12, DY, z1], [-34, DY, z1], '#c3bfb2');                                    // 堤顶
        for (const [x, s] of [[-34, -1], [12, 1]]) b.quad([x, DY, z0], [x + s * 9, YS - 1.5, z0], [x + s * 9, YS - 1.5, z1], [x, DY, z1], '#9d998f');   // 两侧块石护坡
        b.box(ROAD[0], ROAD[1], DY, DY + .06, z0, z1, '#5f6266');                                                       // 路面
        b.box(-16.08, -15.92, DY + .06, DY + .075, z0, z1, '#e8c547');                                                 // 中间黄线
        for (const x of [-21, -11]) for (let z = z0 + 2; z < z1 - 3; z += 12) b.box(x - .07, x + .07, DY + .06, DY + .075, z, z + 5, '#f2f2f2');   // 车道虚线
        b.box(-6, -3.4, DY, DY + .25, z0, z1, '#b9b4a8'); b.box(-5.7, -3.7, DY + .25, DY + 1.1, z0, z1, '#4f8a45');      // 公路和轨道桥之间的绿化带（三角梅花坛）
        b.box(-32, -26.5, DY, DY + .2, z0, z1, '#bdb6a8'); b.box(5.5, 11, DY, DY + .2, z0, z1, '#bdb6a8');             // 两边人行道
        for (const x of [-33.5, 11.5]) {b.box(x - .06, x + .06, DY + .2, DY + 1.25, z0, z1, '#e9e7e2'); for (let z = z0; z < z1; z += 2.5) b.box(x - .07, x + .07, DY + .2, DY + 1.2, z - .07, z + .07, '#e9e7e2');}   // 白栏杆
        for (let z = z0 + 6; z < z1; z += 32) {for (const x of [-27, -5]) {b.box(x - .12, x + .12, DY, DY + 10, z - .12, z + .12, '#8e959c'); b.box(Math.min(x, x + (x < -16 ? 2.2 : -2.2)), Math.max(x, x + (x < -16 ? 2.2 : -2.2)), DY + 9.8, DY + 10, z - .1, z + .1, '#8e959c');}}   // 路灯
      }
      // 三角梅：绿化带上一簇簇玫红
      for (const [z0, z1] of DYKE) for (let z = z0 + 1; z < z1; z += 1.7) {const c = rnd() < .7 ? '#e0397a' : rnd() < .5 ? '#f06aa0' : '#c92f5f'; b.box(-5.6 + rnd() * 1.4, -5.6 + rnd() * 1.4 + .5, DY + 1.05, DY + 1.45, z, z + .6, c);}
      // 开口段公路桥（245 ~ 1045，两头接海堤，中间拱起 6 米）
      const RB = z => {const t = (z - 245) / 800; return DY + 6 * Math.sin(Math.max(0, Math.min(1, t)) * PI) ** .6;};
      for (let z = 245; z < 1045; z += 10) {const y0 = RB(z), y1 = RB(z + 10);
        b.quad([ROAD[0], y0, z], [ROAD[1], y0, z], [ROAD[1], y1, z + 10], [ROAD[0], y1, z + 10], '#5f6266');
        for (const x of ROAD) {b.quad([x, y0, z], [x, y0 - 1.6, z], [x, y1 - 1.6, z + 10], [x, y1, z + 10], '#c9c5bc'); b.quad([x, y0, z], [x, y0 + 1.1, z], [x, y1 + 1.1, z + 10], [x, y1, z + 10], '#dedbd3');}
        b.quad([ROAD[0], y0 - 1.6, z], [ROAD[1], y0 - 1.6, z], [ROAD[1], y1 - 1.6, z + 10], [ROAD[0], y1 - 1.6, z + 10], '#aaa69e');
        if (bayFinish) bridgeLines(b,z,y0,y1);
        b.quad([-16.1, y0 + .05, z], [-15.9, y0 + .05, z], [-15.9, y1 + .05, z + 10], [-16.1, y1 + .05, z + 10], '#e8c547');}
      for (let z = 265; z < 1040; z += 40) {const y = RB(z); for (const x of [-22, -10]) b.box(x - .9, x + .9, YS - 2, y - 1.6, z - .9, z + .9, '#b8b4ab'); b.box(-25, -7, y - 2.6, y - 1.6, z - 1, z + 1, '#c4c0b7');}
      add(b.geo(), M.lit);
      // 海堤纪念碑（高崎一侧堤头，OSM 点 −25, −76；实物是一座白色高碑）
      const mo = GB(); mo.box(-46, -36, GY, GY + 1.2, -82, -72, '#d9d4c8'); mo.box(-43.5, -38.5, GY + 1.2, GY + 22, -79.5, -74.5, '#f1eee6'); mo.box(-44, -38, GY + 22, GY + 23.2, -80, -74, '#e3c46a'); add(mo.geo(), M.lit);
    }

    // 海堤路上的车（四车道、靠右行：往集美的走东边两条）：只在布景显示时动
    {const RB = z => z < 245 || z > 1045 ? DY : DY + 6 * Math.sin(Math.max(0, Math.min(1, (z - 245) / 800)) * PI) ** .6;
      const cg = (() => {const q = GB(); q.box(-.9, .9, .25, 1.15, -2.2, 2.2, '#ffffff'); q.box(-.8, .8, 1.15, 1.75, -1.2, 1.0, '#ffffff'); q.box(-.82, .82, 1.2, 1.65, -1.1, .9, '#33414d'); for (const x of [-.9, .9]) for (const z of [-1.4, 1.4]) q.box(x - .12, x + .12, 0, .55, z - .35, z + .35, '#222222'); return q.geo();})();
      const NC = 56, cm = new THREE.InstancedMesh(cg, M.lit, NC), CARS = [], co = new THREE.Color(), cc = ['#f4f4f2', '#d8dde2', '#2d3238', '#c0392b', '#2f6db5', '#f0c419', '#7f8c8d', '#e8e2d0'];
      for (let i = 0; i < NC; i++) {const ln = i % 4, x = [-23.5, -18.5, -13.5, -8.5][ln], dir = ln < 2 ? 1 : -1; CARS.push({x, dir, z: -140 + rnd() * (LST + 210), v: 13 + rnd() * 5}); cm.setColorAt(i, co.set(cc[i % cc.length]));}
      cm.frustumCulled = false; cm.castShadow = cm.receiveShadow = false; root.add(cm);
      const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), Yax = new THREE.Vector3(0, 1, 0), L = LST + 210; let last = performance.now();
      const upd = () => {const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; if (!g.visible) return;
        CARS.forEach((c, i) => {c.z += c.dir * c.v * dt; if (c.z > LST + 70) c.z -= L; if (c.z < -140) c.z += L; q4.setFromAxisAngle(Yax, c.dir > 0 ? 0 : PI); m4.compose(v3.set(c.x, RB(c.z) + .06, c.z), q4, one); cm.setMatrixAt(i, m4);}); cm.instanceMatrix.needsUpdate = true;};
      upd(); (ctx.onFrame = ctx.onFrame || []).push(upd);}

    // ================= 3. 集美学村站（地面站：站台在高架上，站房嘉庚风格）=================
    {const b = GB(), PY = RAIL_S + 1.05;
      b.box(-9.6, 9.6, BOT, TOP, ST0 - 4, ST1 + 4, '#c9c6bf');                                                          // 站台层结构
      for (let z = ST0; z <= ST1; z += 16) for (const x of [-7, 7]) b.box(x - 1, x + 1, GY, BOT, z - 1, z + 1, '#e8e1d2');   // 站下柱子（米白）
      for (const s of [-1, 1]) {const x0 = s * 3.38, x1 = s * 9.2;
        b.box(Math.min(x0, x1), Math.max(x0, x1), TOP, PY, ST0, ST1, '#d8d3c8');                                       // 侧式站台
        b.box(Math.min(x0, s * 4.0), Math.max(x0, s * 4.0), PY, PY + .01, ST0, ST1, '#e8c547');                       // 站台边黄线
        for (let z = ST0 + 2; z < ST1; z += 2.4) b.box(s * 3.45 - .04, s * 3.45 + .04, PY, PY + 1.2, z - .04, z + .04, '#8c939a');   // 半高安全门（1.2 米，比车窗里的视线低）
        b.box(s * 3.45 - .05, s * 3.45 + .05, PY + 1.16, PY + 1.24, ST0, ST1, '#9aa1a8');
        b.box(s * 9.1 - .15, s * 9.1 + .15, PY, PY + 1.1, ST0, ST1, '#e8e1d2');                                       // 外侧矮墙
        for (let z = ST0 + 4; z < ST1; z += 10) b.box(s * 8.4 - .22, s * 8.4 + .22, PY, PY + 5.6, z - .22, z + .22, '#efe8d8');   // 雨棚柱
        for (let z = ST0 + 10; z < ST1 - 6; z += 18) {b.box(s * 7.2 - .5, s * 7.2 + .5, PY, PY + .45, z - 1, z + 1, '#9aa1a8');}}   // 座椅
      // 大坡屋顶（嘉庚风格：橙红瓦、屋脊两头燕尾翘起、山墙米白 + 红砖腰线）
      const RY = PY + 5.6, RH = 3.2;
      for (let z = ST0 - 2; z < ST1 + 2; z += 4) {const z1 = z + 4; b.quad([-10.2, RY, z], [0, RY + RH, z], [0, RY + RH, z1], [-10.2, RY, z1], (z / 4) % 2 ? '#c9562f' : '#c25230'); b.quad([10.2, RY, z], [0, RY + RH, z], [0, RY + RH, z1], [10.2, RY, z1], (z / 4) % 2 ? '#c9562f' : '#c25230');}
      b.box(-.35, .35, RY + RH - .1, RY + RH + .35, ST0 - 2, ST1 + 2, '#3d8a5c');                                       // 绿琉璃屋脊
      for (const [z, d] of [[ST0 - 2, -1], [ST1 + 2, 1]]) {b.tri([-10.2, RY, z], [10.2, RY, z], [0, RY + RH, z], '#f1eadb'); b.box(-10.2, 10.2, RY - .6, RY, z - .15 * d - .15, z - .15 * d + .15, '#b5523b');
        b.obox(0, z + d * .5, 0, .3, .9, RY + RH + .2, RY + RH + .6, '#3d8a5c'); b.obox(0, z + d * 1.3, 0, .25, .4, RY + RH + .5, RY + RH + 1.1, '#3d8a5c');}   // 燕尾脊
      b.quad([-10.2, RY - .02, ST0 - 2], [10.2, RY - .02, ST0 - 2], [10.2, RY - .02, ST1 + 2], [-10.2, RY - .02, ST1 + 2], '#f3efe6');   // 雨棚底（吊顶）
      // 站房（东侧地面，2 层）：米白墙、红砖壁柱、拱窗、红瓦四坡顶 + 中间一座带弧形山花的门楼
      if (bayFinish) {
        for(const side of [-1,1]){
          const x=side*8.4;
          b.box(x-.24,x+.24,PY+4.92,PY+5.59,ST0,ST1,'#a9422b');
          for(const y of [4.95,5.45])b.box(x-.251,x+.251,PY+y,PY+y+.094,ST0,ST1,'#ffe6bd');
          for(let z=ST0+4;z<ST1;z+=10){
            b.box(x-.30,x+.30,PY,PY+.71,z-.30,z+.30,'#a5482b');
            b.box(x-.37,x+.37,PY+4.4,PY+5.04,z-.37,z+.37,'#d6b480');
            b.box(x-.45,x+.45,PY+4.78,PY+5.18,z-.47,z+.47,'#ab4936');
            b.box(Math.min(x,side*3.8),Math.max(x,side*3.8),PY+5.28,PY+5.58,z-.14,z+.14,'#d3c4ad');
            for(const s of [-1,1])b.box(side*5.23-.08,side*5.23+.08,PY+5.17,PY+5.25,z+s*2.4-1.4,z+s*2.4+1.4,'#fffada');
          }
          for(const dz of [-44,-20,4,28,52])for(const s of [-1,1]){
            const xx=side*8.3,z=LST+dz+s*1.68;
            b.box(xx-.05,xx+.05,PY+3.97,PY+5.29,z-.05,z+.05,'#646e71');
          }
          for(let z=ST0+10;z<ST1-6;z+=18){
            const xx=side*7.2;
            b.box(xx-.53,xx+.53,PY+.43,PY+.51,z-1,z+1,'#db8653');
            for(const s of [-1,1]){
              b.box(xx+side*.41-.04,xx+side*.41+.04,PY+.49,PY+.96,z+s*.83-.04,z+s*.83+.04,'#6d7980');
            }
            b.box(xx+side*.41-.06,xx+side*.41+.06,PY+.66,PY+.94,z-1,z+1,'#c47742');
          }
        }
      }
      const bx0 = bayFinish ? -64 : -44, bx1 = bx0 + 27, bz0 = LST - 34, bz1 = LST + 34, H1 = GY + 8;   // 两层；屋脊比站台低，车上往下看得到红瓦顶
      b.box(bx0, bx1, GY, H1, bz0, bz1, '#efe7d6');
      for (let z = bz0; z <= bz1; z += 5.6) b.box(bx1 - .1, bx1 + .5, GY, H1 + .3, z - .55, z + .55, '#b5523b');       // 红砖壁柱
      for (let z = bz0 + 2.8; z < bz1; z += 5.6) for (const y of [GY + 1.0, GY + 4.8]) {b.box(bx1 + .02, bx1 + .12, y, y + 2.6, z - 1.1, z + 1.1, '#3a4b58'); b.obox(bx1 + .07, z, 0, .05, 1.1, y + 2.6, y + 3.1, '#3a4b58');}   // 拱窗（方窗 + 窗头）
      b.box(bx0 - .3, bx1 + .6, H1, H1 + .5, bz0 - .3, bz1 + .3, '#b5523b');
      for (let z = bz0; z < bz1; z += 4) {const z1 = z + 4, hx = (bx0 + bx1) / 2; b.quad([bx1 + .6, H1 + .5, z], [hx, H1 + 3.4, z], [hx, H1 + 3.4, z1], [bx1 + .6, H1 + .5, z1], '#c9562f'); b.quad([bx0 - .3, H1 + .5, z], [hx, H1 + 3.4, z], [hx, H1 + 3.4, z1], [bx0 - .3, H1 + .5, z1], '#c9562f');}
      {const hx = (bx0 + bx1) / 2; for (const [z, d] of [[bz0 - .3, -1], [bz1 + .3, 1]]) b.tri([bx0 - .3, H1 + .5, z], [bx1 + .6, H1 + .5, z], [hx, H1 + 3.4, z], '#efe7d6');
        b.box(bx1 - 1, bx1 + 1.4, GY, H1 + 3, LST - 6, LST + 6, '#f4eee0'); b.box(bx1 + 1.4, bx1 + 1.6, GY, GY + 4.5, LST - 2.2, LST + 2.2, '#3a4b58');   // 门楼 + 大门
        for (let i = 0; i <= 8; i++) {const a0 = i / 8 * PI, a1 = (i + 1) / 8 * PI; if (i < 8) b.quad([bx1 + 1.42, H1 + 3 + Math.sin(a0) * 2, LST - Math.cos(a0) * 6], [bx1 + 1.42, H1 + 3 + Math.sin(a1) * 2, LST - Math.cos(a1) * 6], [bx1 + 1.42, H1 + 3, LST - Math.cos(a1) * 6], [bx1 + 1.42, H1 + 3, LST - Math.cos(a0) * 6], '#f4eee0');}   // 弧形山花
        b.box(bx1 + 1.43, bx1 + 1.5, H1 + 1.8, H1 + 2.8, LST - 3.6, LST + 3.6, '#b5523b');}
      add(b.geo(), M.lit);
      const gs = GB(); for (const s of [-1, 1]) gs.quad([s * 3.45, PY + .1, ST0 + 1], [s * 3.45, PY + .1, ST1 - 1], [s * 3.45, PY + 1.16, ST1 - 1], [s * 3.45, PY + 1.16, ST0 + 1], '#ffffff'); add(gs.geo(), M.glass, 2);
      // 站名牌：站台上吊牌（朝列车）+ 站房门楼上「集美学村站」
      const [nC, nG] = cv(1024, 256); nG.fillStyle = '#ffffff'; nG.fillRect(0, 0, 1024, 256); nG.fillStyle = LINE_C; nG.fillRect(0, 0, 1024, 20); nG.fillRect(0, 236, 1024, 20); nG.textAlign = 'center'; nG.textBaseline = 'middle';
      nG.fillStyle = '#1d1d1f'; nG.font = `bold 110px ${FONT}`; nG.fillText('集美学村', 512, 110); nG.fillStyle = '#4a4f55'; nG.font = `44px ${FONT}`; nG.fillText('Jimei Xuecun', 512, 192);
      const nm = toy(new THREE.MeshBasicMaterial({map: ctex(nC, false), side: THREE.DoubleSide}));
      const signs = []; for (const dz of [-44, -20, 4, 28, 52]) for (const s of [-1, 1]) {const p = new THREE.PlaneGeometry(4.6, 1.15).rotateY(s > 0 ? -PI / 2 : PI / 2).translate(s * 8.3, PY + 3.4, LST + dz); signs.push(p);}
      {const p = new THREE.PlaneGeometry(7, 1.75).rotateY(PI / 2).translate(bx1 + 1.5, GY + 7.6, LST); signs.push(p);}
      add(mergeGeometries(signs), nm);
    }

    // ================= 4. 不靠数据的远景：远山（北边天马山一带、南边厦门岛上的山）=================
    {const b = GB(), cone = (x, z, r, h, c) => {const n = 9; for (let i = 0; i < n; i++) {const a0 = i / n * 2 * PI, a1 = (i + 1) / n * 2 * PI, j0 = .75 + .25 * Math.sin(i * 2.3), j1 = .75 + .25 * Math.sin((i + 1) * 2.3); b.tri([x + Math.cos(a0) * r * j0, YS, z + Math.sin(a0) * r * j0], [x + Math.cos(a1) * r * j1, YS, z + Math.sin(a1) * r * j1], [x, YS + h, z], c);}};
      for (let i = 0; i < 11; i++) cone(-2600 + i * 820 + (rnd() - .5) * 300, LST + 6200 + rnd() * 1800, 900 + rnd() * 500, 220 + rnd() * 240, i % 2 ? '#6f8f72' : '#678a6c');   // 天马山、美人山一带
      for (let i = 0; i < 7; i++) cone(-3000 + i * 900 + (rnd() - .5) * 300, -3600 - rnd() * 1500, 700 + rnd() * 400, 120 + rnd() * 130, '#73917a');                   // 厦门岛中部的山（仙岳山、狐尾山一带）
      add(b.geo(), M.lit);}

    // ================= 5. 靠数据的部分：陆地、护岸、桥、楼、树、龙舟池、鳌园、南薰楼、小船 =================
    function landAt(x, z) {if (!mask) return false; const i = Math.floor((x - LD.x0) / LD.cell), j = Math.floor((LD.z1 - z) / LD.cell); return i >= 0 && j >= 0 && i < LD.nx && j < LD.nz && mask[j * LD.nx + i] === 1;}
    function addData(D) {
      initMask(D);
      const b = GB(), C = LD.cell;
      // 陆地：一行行的段落按「上下行同一段」合并成长方形
      {let open = new Map(); const flush = (k, r) => {const x0 = LD.x0 + r.a * C, x1 = LD.x0 + r.c * C, z1 = LD.z1 - r.j0 * C, z0 = LD.z1 - (r.j1 + 1) * C; b.quad([x0, GY, z0], [x1, GY, z0], [x1, GY, z1], [x0, GY, z1], (r.a * 7 + r.j0 * 3) % 5 ? '#a9ad95' : '#9fab8c');};
        const byRow = new Map(); for (const r of D.land.runs) {if (!byRow.has(r[0])) byRow.set(r[0], []); byRow.get(r[0]).push(r);}
        for (let j = 0; j < LD.nz; j++) {const now = new Map(); for (const [, a, c] of byRow.get(j) || []) {const k = a + ',' + c, o = open.get(k); if (o) {o.j1 = j; now.set(k, o); open.delete(k);} else now.set(k, {a, c, j0: j, j1: j});} for (const [k, r] of open) flush(k, r); open = now;}
        for (const [k, r] of open) flush(k, r);}
      // 护岸：沿 OSM 海岸线，从岸线往海里 8 米斜下去（盖住陆地格子的锯齿）；顶上一条浅色压顶
      for (const line of D.coast) for (let i = 0; i + 1 < line.length; i++) {const [ax, az] = line[i], [bx, bz] = line[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < .5) continue;
        let nx = -(bz - az) / L, nz = (bx - ax) / L; const mx = (ax + bx) / 2, mz = (az + bz) / 2; if (landAt(mx + nx * 9, mz + nz * 9) && !landAt(mx - nx * 9, mz - nz * 9)) {nx = -nx; nz = -nz;}   // n 指向海
        b.quad([ax - nx * 3, GY + .02, az - nz * 3], [bx - nx * 3, GY + .02, bz - nz * 3], [bx, GY + .02, bz], [ax, GY + .02, az], '#d4cfc3');
        b.quad([ax, GY, az], [bx, GY, bz], [bx + nx * 8, YS - 1.5, bz + nz * 8], [ax + nx * 8, YS - 1.5, az + nz * 8], '#9b978d');}
      add(b.geo(), M.lit);
      // 桥：厦门大桥、杏林大桥（公路）、鹰厦线铁路桥、集美大桥——OSM 中线，箱梁 + 桥墩 + 栏杆 + 路灯
      {const bb = GB(), H = {xmdq: [YS + 11, 11.5, 40], xl: [YS + 15, 15, 45], jmdq: [YS + 13, 16, 50], xa: [YS + 16, 16, 60]};
        const deck = (p, y, hw, span, col = '#5f6266', side = '#cfcbc2', rail = true) => {let acc = 0;
          for (let i = 0; i + 1 < p.length; i++) {const [ax, az] = p[i], [bx, bz] = p[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < .1) continue; const nx = -(bz - az) / L * hw, nz = (bx - ax) / L * hw;
            bb.quad([ax - nx, y, az - nz], [ax + nx, y, az + nz], [bx + nx, y, bz + nz], [bx - nx, y, bz - nz], col);
            for (const s of [-1, 1]) {bb.quad([ax + s * nx, y, az + s * nz], [bx + s * nx, y, bz + s * nz], [bx + s * nx, y - 2, bz + s * nz], [ax + s * nx, y - 2, az + s * nz], side); if (rail) bb.quad([ax + s * nx, y, az + s * nz], [bx + s * nx, y, bz + s * nz], [bx + s * nx, y + 1.1, bz + s * nz], [ax + s * nx, y + 1.1, az + s * nz], '#e2dfd8');}
            bb.quad([ax - nx, y - 2, az - nz], [ax + nx, y - 2, az + nz], [bx + nx, y - 2, bz + nz], [bx - nx, y - 2, bz - nz], '#a7a39b');
            const h = Math.atan2(bx - ax, bz - az);
            for (let s = (span - acc % span) % span; s < L; s += span) {const t = s / L, x = ax + (bx - ax) * t, z = az + (bz - az) * t, base = landAt(x, z) ? GY : YS - 2;
              for (const o of [-hw * .5, hw * .5]) bb.obox(x + Math.cos(h) * o, z - Math.sin(h) * o, h, .9, .9, base, y - 2, '#b8b4ab');
              bb.obox(x, z, h, hw * .85, 1, y - 3, y - 2, '#c4c0b7');
              if (rail) for (const s2 of [-1, 1]) {const lx = x + Math.cos(h) * s2 * (hw - .5), lz = z - Math.sin(h) * s2 * (hw - .5); bb.obox(lx, lz, h, .12, .12, y, y + 10, '#8e959c');}}
            acc += L;}};
        for (const r of D.bridges) {if (r.k === 'ht') continue; const [y, w, span] = H[r.k] || [YS + 12, r.w / 2, 45]; deck(r.p, y, Math.min(w, r.w / 2 + 2) * (r.k === 'xl' || r.k === 'jmdq' ? .55 : .5), span);}
        for (const r of D.rail) if (r.bridge && r.name === '鹰厦线') deck(r.p, YS + 11, 3.2, 32, '#8f8c85', '#cfcbc2', false);
        // 杏林大桥 / 集美大桥的主跨：桥中间各立一对 H 形塔（远处看得出是座大桥）
        for (const r of D.bridges) {if (r.k !== 'xl' && r.k !== 'jmdq') continue; const p = r.p, m = Math.floor(p.length / 2), [ax, az] = p[m - 1], [bx, bz] = p[m], x = (ax + bx) / 2, z = (az + bz) / 2, h = Math.atan2(bx - ax, bz - az), y = H[r.k][0];
          for (const o of [-9, 9]) bb.obox(x + Math.cos(h) * o, z - Math.sin(h) * o, h, .9, .9, y, y + 26, '#d9d6cf'); bb.obox(x, z, h, 9, .7, y + 22, y + 23.4, '#d9d6cf');}
        add(bb.geo(), M.lit);}
      // 楼：3D-GloBFP 占地挤出来；嘉庚风格的楼：红砖墙 + 白石腰线 + 绿琉璃 / 橙红瓦四坡顶
      {const bb = GB(), skipIn = LMp('南薰楼');
        for (let k = 0; k < D.blds.length; k++) {const B = D.blds[k], p = B.p, n = p.length; let cx = 0, cz = 0; for (const q of p) {cx += q[0]; cz += q[1];} cx /= n; cz /= n;
          if (skipIn && pip(skipIn, cx, cz)) continue;
          if (bayFinish && p.some(([x,z])=>z>-170&&z<LST+75&&x<12&&(x>-34||x>-66&&Math.abs(z-LST)<37)))continue;
          if (Math.abs(cx) < 16 && cz > -360 && cz < LST + 340) continue;                                      // 轨道桥正底下（数据里偶尔有）
          const h = B.h, y0 = GY, y1 = GY + h, jg = B.jg && h <= 26,   /* 嘉庚建筑都不高（南薰楼另做）；核心区里的新高楼照普通楼 */ wc = jg ? (k % 3 ? '#c4573e' : '#e8dcc4') : pal[k % pal.length], rc = jg ? (k % 2 ? '#3f8f5f' : '#cf6a32') : shade(pal[(k * 7) % pal.length], .86);
          for (let i = 0; i < n; i++) {const a = p[i], c = p[(i + 1) % n]; bb.quad([a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], wc);
            if (jg) bb.quad([a[0], y1 - .9, a[1]], [c[0], y1 - .9, c[1]], [c[0], y1 - .2, c[1]], [a[0], y1 - .2, a[1]], '#f2ece0');
            else if (h > 24) for (let yy = y0 + 6; yy < y1 - 2; yy += 9) bb.quad([a[0], yy, a[1]], [c[0], yy, c[1]], [c[0], yy + 1.4, c[1]], [a[0], yy + 1.4, a[1]], '#8fa6b8');}   // 高楼：几道深色窗带
          if (jg) {const rh = Math.min(6, Math.max(2.5, Math.sqrt(polyA(p)) * .2)), ins = p.map(q => [cx + (q[0] - cx) * .55, cz + (q[1] - cz) * .55]);
            for (let i = 0; i < n; i++) {const a = p[i], c = p[(i + 1) % n], a2 = ins[i], c2 = ins[(i + 1) % n]; bb.quad([a[0], y1, a[1]], [c[0], y1, c[1]], [c2[0], y1 + rh, c2[1]], [a2[0], y1 + rh, a2[1]], rc);}
            cap(bb, ins, y1 + rh, rc);}
          else cap(bb, p, y1, rc);}
        // 南薰楼（OSM 轮廓；15 层约 54 米，嘉庚建筑里最高的一座：米白楼身、红砖竖线、绿琉璃顶 + 顶上小亭）
        if (skipIn) {const p = skipIn, n = p.length, y1 = GY + 50; let cx = 0, cz = 0; for (const q of p) {cx += q[0]; cz += q[1];} cx /= n; cz /= n;
          for (let i = 0; i < n; i++) {const a = p[i], c = p[(i + 1) % n]; bb.quad([a[0], GY, a[1]], [c[0], GY, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], i % 2 ? '#efe6d2' : '#e6dcc6'); for (let yy = GY + 3.5; yy < y1; yy += 3.4) bb.quad([a[0], yy, a[1]], [c[0], yy, c[1]], [c[0], yy + .45, c[1]], [a[0], yy + .45, a[1]], '#b5523b');}
          cap(bb, p, y1, '#3f8f5f'); bb.obox(cx, cz, 0, 5, 5, y1, y1 + 4.5, '#efe6d2'); for (let i = 0; i < 4; i++) {const a0 = i * PI / 2, a1 = a0 + PI / 2; bb.tri([cx + Math.cos(a0) * 7.5, y1 + 4.5, cz + Math.sin(a0) * 7.5], [cx + Math.cos(a1) * 7.5, y1 + 4.5, cz + Math.sin(a1) * 7.5], [cx, y1 + 9.5, cz], '#3f8f5f');}}
        // 鳌园：集美解放纪念碑（陈嘉庚墓旁，约 28 米白碑，碑顶金色题字处）
        const ao = LMat('陈嘉庚墓'); if (ao) {const [x, z] = ao; bb.box(x - 8, x + 8, GY, GY + 1.6, z - 8, z + 8, '#d9d4c8'); bb.box(x - 2.4, x + 2.4, GY + 1.6, GY + 28, z - 2.4, z + 2.4, '#f2efe8'); bb.box(x - 2.8, x + 2.8, GY + 26, GY + 28.6, z - 2.8, z + 2.8, '#e3c46a');}
        add(bb.geo(), bayFinish ? campusWalls(ctx,M.lit,YS) : M.lit);}
      // 龙舟池等湖面（陆地上的水面，用同一种水）
      {const ps = []; for (const w of D.ponds) {if (w.p.length < 3) continue; const sh = new THREE.Shape(w.p.map(q => new THREE.Vector2(q[0], -q[1]))); const ge = new THREE.ShapeGeometry(sh).rotateX(-PI / 2).translate(0, GY + .08, 0); ps.push(ge);}
        if (ps.length) add(mergeGeometries(ps), seaMat);}
      // 树：陆地上撒，离楼远一点；护岸后面的绿化、公园里多一些
      {const BH = new Map(); for (const B of D.blds) {let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of B.p) {x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]);} for (let i = Math.floor(x0 / 40); i <= Math.floor(x1 / 40); i++) for (let j = Math.floor(z0 / 40); j <= Math.floor(z1 / 40); j++) {const k = i + ',' + j; if (!BH.has(k)) BH.set(k, []); BH.get(k).push([x0 - 3, x1 + 3, z0 - 3, z1 + 3]);}}
        const free = (x, z) => {for (const r of BH.get(Math.floor(x / 40) + ',' + Math.floor(z / 40)) || []) if (x > r[0] && x < r[1] && z > r[2] && z < r[3]) return false; return true;};
        if (bayFinish) groves(THREE,root,M.lit,free,landAt,DYKE,GY,DY,LST);
        else {
        const T = []; for (let n = 0; n < 60000 && T.length < 7000; n++) {const x = (rnd() - .5) * 6000, z = -1400 + rnd() * (LST + 4200); if (Math.abs(x) < 40 && z > -400 && z < LST + 400) continue; if (!landAt(x, z) || !free(x, z)) continue; T.push([x, z, .8 + rnd() * .7]);}
        for (const [a, c] of DYKE) for (let z = a + 4; z < c - 4; z += 11) T.push([8.2, z, .75 + rnd() * .2]);   // 海堤西侧人行道一排树
        const tg = mergeGeometries([new THREE.CylinderGeometry(.25, .35, 3, 5).translate(0, 1.5, 0), new THREE.IcosahedronGeometry(2.6, 0).scale(1, .9, 1).translate(0, 4.6, 0)].map(q => {q = q.toNonIndexed(); const n = q.attributes.position.count, cc = new Float32Array(n * 3); for (let i = 0; i < n; i++) {const tr = q.attributes.position.getY(i) < 2.9; cc[i * 3] = tr ? .45 : 1; cc[i * 3 + 1] = tr ? .35 : 1; cc[i * 3 + 2] = tr ? .25 : 1;} q.setAttribute('color', new THREE.BufferAttribute(cc, 3)); return q;}));
        const im = new THREE.InstancedMesh(tg, M.lit, T.length), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), co = new THREE.Color();
        T.forEach(([x, z, s], i) => {m4.compose(v3.set(x, (Math.abs(x - 8.2) < .1 && inDyke(z)) ? DY + .2 : GY, z), q4, s3.set(s, s * (.9 + rnd() * .3), s)); im.setMatrixAt(i, m4); co.setHSL(.27 + rnd() * .08, .45 + rnd() * .15, .36 + rnd() * .12); im.setColorAt(i, co);});
        im.castShadow = im.receiveShadow = false; im.frustumCulled = false; root.add(im);}}
      // 小船：开阔水面上十几条（窗外照片里海上有渔船）
      {const bb = GB(); let n = 0; for (let t = 0; t < 400 && n < 16; t++) {const x = (rnd() - .5) * 3000, z = 100 + rnd() * (LST + 900); if (Math.abs(x) < 60 || landAt(x, z) || landAt(x + 20, z) || landAt(x - 20, z)) continue; const h = rnd() * PI * 2, L = 5 + rnd() * 6;
          bb.obox(x, z, h, L * .2, L / 2, YS - .3, YS + .9, n % 3 ? '#f2f0ea' : '#3c78b8'); bb.obox(x - Math.sin(h) * L * .12, z - Math.cos(h) * L * .12, h, L * .14, L * .18, YS + .9, YS + 2.4, '#e6e1d6'); n++;}
        add(bb.geo(), M.lit);}
      console.log('跨海布景：楼', D.blds.length, '· 陆地行段', D.land.runs.length);
      function LMp(n) {const o = D.landmarks[n]; return o && o.p ? o.p : null;}
      function LMat(n) {const o = D.landmarks['点·' + n]; return o ? o.at : null;}
    }
    function polyA(p) {let a = 0; for (let i = 0; i < p.length; i++) {const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1];} return Math.abs(a) / 2;}
    function pip(p, x, z) {let ins = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) {if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) ins = !ins;} return ins;}
    function cap(bb, p, y, c) {const ct = p.map(q => new THREE.Vector2(q[0], q[1])); let tr; try {tr = THREE.ShapeUtils.triangulateShape(ct, []);} catch (e) {tr = [];} for (const [a, b2, c2] of tr) bb.tri([p[a][0], y, p[a][1]], [p[b2][0], y, p[b2][1]], [p[c2][0], y, p[c2][1]], c);}
    function shade(c, k) {const o = new THREE.Color(c); o.multiplyScalar(k); return '#' + o.getHexString();}
    if (DATA) addData(DATA); else {waiters.push(() => addData(DATA)); load();}
    g.traverse(o => {if (o.isMesh) o.castShadow = o.receiveShadow = false;});
    return {g, sky};
  }
  const LINE_C = '#FF7300';
  return {LST: SEA_LST, Z0: SEA_Z0, load, build};
}

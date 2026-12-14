// ---------- 八市（厦门第八市场，地编 2026-12-04，总策划《买菜做饭和换装设计》第一节；玩法设计 grocery.js 读 ctx.market.stalls）----------
// 依据：docs/外包/八市家常菜/资料.md 第一部分 + OSM 街道（开禾路 106280928、营平路 170666758、古营路 170666753；第八市场点 −2056, −1986）：
//   · 八市是「马路市场」：开禾路为主街，营平路、古营路交叉成十字形格局（2012 改造「十字形格局不变」）
//   · 两侧彩钢板遮阳篷盖住街边；颜色分区（2012 改造方案原话）：水产段蓝、食肉段红、蔬菜区绿、其他白；摊位统一底色招牌 + 摊位编号（不编店名）
//   · 海鲜摊：泡沫箱整齐码放、塑料大盆装活鲜、氧气泵打氧、碎冰铺鱼；地面常年是湿的
//   · 菜摊：水叶菜一捆捆竖着码；肉摊挂钩、案板；干货摊一袋袋、一罐罐
//   · 5:30 起摊，6:00–9:00 最挤，午后海鲜、肉收了只剩一半，18:00–19:00 收摊
//   · 卫星图上整条街被遮阳篷盖住看不清，摊位按 OSM 街道两侧排：离楼不够站摊主的地方跳过，路口留空
// 摊位道具（摊台、泡沫箱、大盆、电子秤、遮阳伞……）用户在 Tripo 做，到了 assets/tripo/out/prop_*.glb 再换；现在都是体块占位。
// 对外：ctx.market = {stalls: [{id, n, kind, x, z, y, yaw}]}（x, z 是买菜的人站的地方，yaw 是摊子正面朝向）, hours, open(kind)
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeFolk} from './toyfolk.js?v=916';

const STREETS = {
  K: {n: '开禾路', p: [[-1986.0, -1836.3], [-2004.9, -1887.8], [-2019.2, -1922.4], [-2027.3, -1934.6], [-2030.9, -1939.8], [-2037.4, -1948.4], [-2056.9, -1975.4], [-2062.4, -1983.0], [-2077.6, -1990.3]], zones: [[0, 55, 'dry'], [55, 118, 'sea'], [118, 999, 'veg']]},
  Y: {n: '营平路', p: [[-2004.9, -1887.8], [-1943.8, -1935.9], [-1842.8, -2013.4]], zones: [[0, 75, 'meat'], [75, 140, 'dry'], [140, 999, 'sea']]},
  G: {n: '古营路', p: [[-1881.7, -1878.3], [-1894.3, -1891.7], [-1943.8, -1935.9], [-1952.2, -1943.3], [-1983.8, -1989.1], [-1992.0, -1997.1]], zones: [[0, 55, 'dry'], [55, 999, 'veg']]},
};
const JUNC = [[-1986.0, -1836.3], [-2004.9, -1887.8], [-1943.8, -1935.9], [-1842.8, -2013.4], [-1881.7, -1878.3]];
const ZC = {sea: '#3f78b8', meat: '#c0392b', veg: '#3f9a5a', dry: '#eef0f0'}, ZN = {sea: '水产', meat: '鲜肉', veg: '蔬菜', dry: '干货'};
const HOURS = {sea: [330, 780], meat: [330, 780], veg: [330, 1110], dry: [360, 1140], mob: [330, 600]};
const V_ROAD = 3.0, V_T0 = 3.75, V_T1 = 4.8, V_SELL = 5.35, CLR = 5.8, SL = 3.0, GAP = .45;   // 横向：篷前沿、台子前后、摊主站的位置、离楼至少

export async function makeBashi(ctx) {
  for (let n = 0; n < 240 && !(ctx.city && ctx.city.CK && ctx.city.fetchChunk); n++) await new Promise(r => setTimeout(r, 500));
  const {THREE, scene, ground} = ctx, PI = Math.PI;
  // 地块里的楼（摊位不能压楼）
  const B = []; {const CH = ctx.W ? ctx.W.chunk : 256;
    for (let ci = Math.floor(-2120 / CH); ci <= Math.floor(-1820 / CH); ci++) for (let cj = Math.floor(-2040 / CH); cj <= Math.floor(-1820 / CH); cj++) {const c = ctx.city.CK.get(ci + ',' + cj); if (!c) continue; try {const d = await ctx.city.fetchChunk(c); for (const b of d.b || []) B.push(b.p);} catch (e) {}}}
  const pip = (r, x, z) => {let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;} return c;};
  const inBld = (x, z) => B.some(r => pip(r, x, z));

  // ===== 摊位：每条街按 1 米重采样，两侧每 3.45 米试一个摊 =====
  const SLOTS = [];
  for (const [key, S] of Object.entries(STREETS)) {
    const P = []; {let acc = 0; for (let k = 0; k + 1 < S.p.length; k++) {const [ax, az] = S.p[k], [bx, bz] = S.p[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L)); for (let i = 0; i < n; i++) {const t = i / n; P.push({x: ax + (bx - ax) * t, z: az + (bz - az) * t, tx: (bx - ax) / L, tz: (bz - az) / L, s: acc + L * t});} acc += L;}}
    const LEN = P[P.length - 1].s, at = s => P[Math.max(0, Math.min(P.length - 1, Math.round(s)))];
    const zoneOf = s => (S.zones.find(([a, b]) => s >= a && s < b) || S.zones[S.zones.length - 1])[2];
    for (const sg of [1, -1]) for (let s = 6; s < LEN - 4; s += SL + GAP) {
      const p = at(s), nx = -p.tz * sg, nz = p.tx * sg, W_ = (a, v) => [p.x + p.tx * a + nx * v, p.z + p.tz * a + nz * v];
      if (JUNC.some(([jx, jz]) => Math.hypot(p.x - jx, p.z - jz) < 9.5)) continue;
      let ok = true; for (const a of [-SL / 2, 0, SL / 2]) for (const v of [V_T0, V_SELL, CLR]) if (inBld(...W_(a, v))) ok = false;
      if (!ok) continue;
      let vb = 8; for (let v = CLR; v < 8; v += .3) if ([-SL / 2, 0, SL / 2].some(a => inBld(...W_(a, v)))) {vb = v - .25; break;}
      SLOTS.push({key, s, p, sg, nx, nz, W: W_, kind: zoneOf(s), vb});
    }
  }
  // 编号：每个区自己从 1 排
  const NUM = {}; for (const st of SLOTS) {NUM[st.kind] = (NUM[st.kind] || 0) + 1; st.no = NUM[st.kind]; st.id = 'bs_' + st.kind + '_' + st.no; st.n = ZN[st.kind] + ' ' + st.no + ' 号摊';}

  // ===== 几何体：按「一直在」和各类「开摊时才有」分组合并 =====
  const GR = {fix: [], sea: [], meat: [], veg: [], dry: [], mob: [], cover_sea: [], cover_meat: [], cover_veg: [], cover_dry: [], wet: []};
  const col = (g, c) => {g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals();
    const cc = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;};
  // 摊位局部系：a 顺街、v 往街边（楼那边）、y 向上
  const put = (st, g, a, v, y, c, grp, ry = 0) => {const m4 = new THREE.Matrix4().makeBasis(new THREE.Vector3(st.p.tx, 0, st.p.tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(st.nx, 0, st.nz)), [x, z] = st.W(a, v);
    if (ry) g.rotateY(ry); m4.setPosition(x, ground(x, z) + y, z); g.applyMatrix4(m4); GR[grp].push(col(g, c));};
  const box = (st, a0, a1, v0, v1, y0, y1, c, grp = 'fix') => put(st, new THREE.BoxGeometry(a1 - a0, y1 - y0, v1 - v0), (a0 + a1) / 2, (v0 + v1) / 2, (y0 + y1) / 2, c, grp);
  const cyl = (st, a, v, r0, r1, h, y, c, grp, seg = 10) => put(st, new THREE.CylinderGeometry(r0, r1, h, seg), a, v, y + h / 2, c, grp);
  const ball = (st, a, v, r, y, c, grp, sx = 1, sy = 1, sz = 1) => {const g = new THREE.SphereGeometry(r, 7, 5); g.scale(sx, sy, sz); put(st, g, a, v, y, c, grp);};
  const rnd = (i, k) => {const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s);};
  const quadW = (pts, c, grp) => {const arr = []; const [p0, p1, p2, p3] = pts; arr.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) {const q = []; q.push(...p0, ...p2, ...p1, ...p0, ...p3, ...p2); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.computeVertexNormals();} GR[grp].push(col(g, c));};
  const W3 = (st, a, v, y) => {const [x, z] = st.W(a, v); return [x, ground(x, z) + y, z];};

  SLOTS.forEach((st, i) => {
    const k = st.kind, h = SL / 2, vb = Math.min(st.vb, 7);
    // 彩钢板遮阳篷（前低后高）+ 前沿立柱 + 前沿一条檐板（分区底色）
    quadW([W3(st, -h - GAP / 2, V_ROAD, 2.8), W3(st, h + GAP / 2, V_ROAD, 2.8), W3(st, h + GAP / 2, vb, 3.4), W3(st, -h - GAP / 2, vb, 3.4)], ZC[k], 'fix');
    for (const a of [-h, h]) box(st, a - .03, a + .03, V_ROAD + .05, V_ROAD + .11, 0, 2.8, '#7d8790');
    box(st, -h - GAP / 2, h + GAP / 2, V_ROAD - .02, V_ROAD + .04, 2.62, 2.82, ZC[k]);
    for(let j=0;j<9;j++)box(st,-h+j*SL/9,-h+(j+1)*SL/9,V_ROAD-.05,V_ROAD+.03,2.51,2.63,j%2?'#f4e8d9':ZC[k]);
    for(const a of [-.83,.83]){
      cyl(st,a,V_T0+.16,.012,.011,.36,2.52,'#313743','fix',5);
      cyl(st,a,V_T0+.16,.071,.196,.113,2.41,ZC[k],'fix',9);
      ball(st,a,V_T0+.16,.088,2.399,'#fff3b3','fix',1,.73,1);
    }
    // 摊台
    if (k === 'sea') {box(st, -h + .1, h - .1, V_T0, V_T1, 0, .78, '#e9eef0'); box(st, -h + .05, h - .05, V_T0 - .05, V_T1 + .05, .78, .84, '#b9c2c8');}
    else if (k === 'meat') {box(st, -h + .1, h - .1, V_T0, V_T1, 0, .85, '#f2f0ea'); box(st, -h + .05, h - .05, V_T0 - .05, V_T1 + .05, .85, .9, '#c9cdd0'); box(st, -h + .2, h - .2, V_T1 + .15, V_T1 + .2, 2.05, 2.1, '#9aa1a6');}
    else {box(st, -h + .1, h - .1, V_T0, V_T1, 0, .72, '#8a6a4a'); box(st, -h + .05, h - .05, V_T0 - .1, V_T1 + .05, .72, .77, '#a8835c');}
    // 收摊时盖的帆布
    box(st, -h + .05, h - .05, V_T0 - .08, V_T1 + .08, .78, 1.05, k === 'veg' ? '#4f7f5c' : '#3d6fb0', 'cover_' + k);
    // 货（开摊时）
    if (k === 'sea') {
      for (let j = 0; j < 4; j++) {const a = -h + .45 + j * .72; box(st, a - .3, a + .3, V_T0 + .1, V_T0 + .55, .84, 1.08, '#f7f7f4', 'sea'); box(st, a - .27, a + .27, V_T0 + .13, V_T0 + .52, 1.08, 1.1, '#e6f2f7', 'sea');
        for(let f=0;f<3;f++){
          const u=a+(f-1)*.151,v=V_T0+.31,skin=['#72a0ba','#deb46f','#dd7153'][(i+j+f)%3];
          ball(st,u,v,.067,1.146,skin,'sea',.9,.78,2.29);
          ball(st,u,v,.042,1.19,'#d4dbca','sea',.53,.22,2.41);
          for(const d of [-1,1])ball(st,u+d*.023,v+.154,.033,1.151,skin,'sea',.83,.5,1.26);
          ball(st,u+.026,v-.094,.013,1.183,'#162938','sea');
          box(st,u-.039,u+.04,v-.146,v-.126,1.151,1.16,'#b63e38','sea');
        }}
      for (let j = 0; j < 3; j++) {const a = -h + .6 + j * .95; box(st, a - .32, a + .32, V_T1 - .45, V_T1 - .05, .84, 1.06, '#f7f7f4', 'sea');}
      // 地上的蓝色大盆（装活鲜、打氧）+ 后面码起来的泡沫箱
      for (let j = 0; j < 2; j++) {const a = -.75 + j * 1.5; cyl(st, a, V_T0 - .55, .42, .34, .3, 0, '#2f6fb8', 'sea', 14); cyl(st, a, V_T0 - .55, .39, .39, .02, .27, '#6f8c86', 'sea', 14);
        box(st, a + .05, a + .07, V_T0 - .55, V_T0 - .05, .27, .29, '#2b2b2b', 'sea'); box(st, a + .05, a + .07, V_T0 - .07, V_T0 - .05, .29, .84, '#2b2b2b', 'sea');}
      for (let j = 0; j < 5; j++) box(st, -h + .3 + (j % 3) * .55, -h + .8 + (j % 3) * .55, V_SELL + .2, V_SELL + .6, Math.floor(j / 3) * .32, Math.floor(j / 3) * .32 + .3, '#f4f4f1', 'sea');
      box(st, h - .55, h - .2, V_T0 + .2, V_T0 + .5, .84, .92, '#d9dde0', 'sea');   // 电子秤
    } else if (k === 'meat') {
      for (let j = 0; j < 4; j++) {const a = -h + .6 + j * .65; box(st, a - .04, a + .04, V_T1 + .16, V_T1 + .2, 1.75, 2.05, '#8a8f94', 'meat'); box(st, a - .16, a + .16, V_T1 + .08, V_T1 + .28, 1.25, 1.75, j % 2 ? '#d98a7c' : '#e3a08f', 'meat');}
      box(st, -.6, .3, V_T0 + .25, V_T0 + .8, .9, .98, '#c49a6c', 'meat');   // 案板
      for (let j = 0; j < 3; j++) box(st, .5 + j * .3 - h * 0, .75 + j * .3, V_T0 + .15, V_T0 + .6, .9, .98, '#d98a7c', 'meat');
      ball(st, -1, V_T0 + .4, .1, 1.02, '#f1e2c8', 'meat', 1, .8, 1); ball(st, -.8, V_T0 + .4, .1, 1.02, '#f1e2c8', 'meat', 1, .8, 1);
    } else if (k === 'veg') {
      const VC = ['#3f8a3a', '#5aa24a', '#2f7a3f', '#7fb85a'];
      for(let j=0;j<6;j++){
        const a=-h+.35+j*.46,c=VC[(i+j)%4],v=V_T0+.31;
        box(st,a-.215,a+.215,v-.252,v+.32,.78,.84,'#b97942','veg');
        for(let l=0;l<3;l++){
          const u=a+.12*(l-1),z=v+.15*(l%2);
          if((i+j)%3===0){ball(st,u,z,.131,.923,l%2?'#eb8e28':'#d34524','veg',.9,.81,.91);cyl(st,u,z,.047,.019,.048,1.009,c,'veg',5);}
          else{
            cyl(st,u,z,.061,.035,.175,.824,'#d5e5a0','veg',6);
            for(const d of [-1,1])ball(st,u+.048*d,z+.045*d,.075,1.061,d===1?c:'#68a641','veg',.82,1.66,.97);
          }
        }
      }
      for (let j = 0; j < 3; j++) {const a = -h + .5 + j * 1; for (let b = 0; b < 5; b++) ball(st, a + (b % 3 - 1) * .13, V_T1 - .3 + Math.floor(b / 3) * .14, .075, .84, ['#c8402e', '#d9a03a', '#8a4fa0', '#e0c050'][(i + j) % 4], 'veg');}
      for (let j = 0; j < 3; j++) cyl(st, -1 + j, V_T0 - .4, .28, .22, .25, 0, '#c9a46a', 'veg', 10);   // 地上竹筐
    } else {
      const DC = ['#c0392b', '#d9a441', '#7a4a2a', '#e8d9b0', '#5a3a2a'];
      for (let j = 0; j < 5; j++) {const a = -h + .35 + j * .58; cyl(st, a, V_T0 + .3, .22, .25, .38, .77, '#d8c7a0', 'dry', 10); cyl(st, a, V_T0 + .3, .2, .2, .03, 1.15, DC[(i + j) % 5], 'dry', 10);}
      for(let j=0;j<4;j++){
        const x=-h+.5+j*.65,v=V_T1-.25;
        cyl(st,x,v,.12,.11,.26,.77,['#7a2f20','#3a2a1a'][j%2],'dry',8);
        cyl(st,x,v,.122,.12,.109,.85,'#f0c886','dry',8);
        cyl(st,x,v,.117,.117,.046,1.03,'#ad3a26','dry',8);
      }
      for (let j = 0; j < 3; j++) cyl(st, -1 + j, V_T0 - .35, .26, .28, .55, 0, '#cbb58a', 'dry', 10);   // 地上大麻袋
    }
  });
  // 湿地面：水产段的路面一条深色、反光的湿痕
  for (const st of SLOTS) if (st.kind === 'sea') quadW([W3(st, -SL / 2 - GAP, -.5, .03), W3(st, SL / 2 + GAP, -.5, .03), W3(st, SL / 2 + GAP, V_T0, .03), W3(st, -SL / 2 - GAP, V_T0, .03)], '#46505a', 'wet');

  // ===== 流动菜摊：营平路、开禾路路口附近几把红白遮阳伞 + 地上竹筐 =====
  const MOB = [];
  {const spots = [[-1998.5, -1874], [-2013, -1892], [-1990, -1898], [-1951, -1925]];
    spots.forEach(([x, z], i) => {if (inBld(x, z)) return; const g0 = ground(x, z), st = {p: {tx: 1, tz: 0}, nx: 0, nz: 1, W: (a, v) => [x + a, z + v]};
      cyl(st, 0, 0, .025, .025, 2.2, 0, '#d9d9d6', 'mob', 6);
      {const arr = [], R = 1.25, N = 12; for (let k = 0; k < N; k++) {const a0 = k / N * PI * 2, a1 = (k + 1) / N * PI * 2, p0 = [x, g0 + 2.55, z], p1 = [x + Math.cos(a0) * R, g0 + 2.05, z + Math.sin(a0) * R], p2 = [x + Math.cos(a1) * R, g0 + 2.05, z + Math.sin(a1) * R];
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...p0, ...p2, ...p1], 3)); g.computeVertexNormals(); GR.mob.push(col(g, k % 2 ? '#f4f1ea' : '#c8352b'));}}
      for (let k = 0; k < 3; k++) {const a = -.6 + k * .6; cyl(st, a, .55, .3, .24, .28, 0, '#c9a46a', 'mob', 10); for (let b = 0; b < 3; b++) cyl(st, a + (b - 1) * .09, .55, .06, .08, .3, .2, ['#3f8a3a', '#5aa24a', '#7fb85a'][(i + k + b) % 3], 'mob', 6);}
      const [px, pz] = [x, z - 1.4]; MOB.push({id: 'bs_mob_' + (i + 1), n: '流动菜摊', kind: 'veg', x, z: z + 1.6, y: g0, yaw: 0, mob: true, seller: [x, z - .4]});});}

  // ===== 摊位招牌：一张贴图集（统一底色 + 品类 + 编号）=====
  const NS = SLOTS.length, COLS = 4, ROWS = Math.ceil(NS / COLS);
  const atlas = document.createElement('canvas'); atlas.width = 1024; atlas.height = Math.max(64, ROWS * 64); const q = atlas.getContext('2d');
  SLOTS.forEach((st, i) => {const cx = (i % COLS) * 256, cy = Math.floor(i / COLS) * 64; q.fillStyle = ZC[st.kind]; q.fillRect(cx, cy, 256, 64);
    q.fillStyle = st.kind === 'dry' ? '#2a3a4a' : '#ffffff'; q.font = 'bold 40px "Microsoft YaHei","SimHei",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(`${ZN[st.kind]} ${st.no}`, cx + 128, cy + 34);});
  const atex = new THREE.CanvasTexture(atlas); atex.colorSpace = THREE.SRGBColorSpace; atex.anisotropy = 4;
  {const pos = [], uv = []; SLOTS.forEach((st, i) => {const u0 = (i % COLS) / COLS, u1 = u0 + 1 / COLS, v1 = 1 - Math.floor(i / COLS) / ROWS, v0 = v1 - 1 / ROWS, w = 1.3;
      const a = W3(st, -w / 2, V_ROAD - .06, 2.32), b = W3(st, w / 2, V_ROAD - .06, 2.32), c = W3(st, w / 2, V_ROAD - .06, 2.64), d = W3(st, -w / 2, V_ROAD - .06, 2.64);
      // 正面朝街心（−v）：从街心看过去 a 在右手还是左手，跟 sg 有关，统一用双面 + 按法线翻转 uv
      const flip = st.sg < 0; const U0 = flip ? u1 : u0, U1 = flip ? u0 : u1;
      pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(U1, v0, U0, v0, U0, v1, U1, v0, U0, v1, U1, v1);});
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({map: atex, roughness: .6, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: atex, emissiveIntensity: .15}); m.userData.noToy = true; const me = new THREE.Mesh(g, m); me.name = 'bashi_signs'; scene.add(me);}

  // ===== 合并 =====
  const MESH = {};
  for (const [k, arr] of Object.entries(GR)) {if (!arr.length) continue; const gm = mergeGeometries(arr);
    const m = k === 'wet' ? new THREE.MeshStandardMaterial({vertexColors: true, roughness: .08, metalness: .2, transparent: true, opacity: .5, depthWrite: false}) : new THREE.MeshStandardMaterial({vertexColors: true, roughness: .75, side: k === 'fix' ? THREE.DoubleSide : THREE.FrontSide});
    m.userData.noToy = true; const me = new THREE.Mesh(gm, m); me.name = 'bashi_' + k; me.castShadow = k !== 'wet'; me.receiveShadow = true; scene.add(me); MESH[k] = me;}
  // 摊台挡人
  if (ctx.addObs) for (const st of SLOTS) for (const a of [-.8, .8]) {const [x, z] = st.W(a, (V_T0 + V_T1) / 2); ctx.addObs(x, z, .7, 1);}

  // ===== 人：摊主（开摊时站在台子后面）、买菜的人（早上多）、街上走来走去的人 =====
  const FK = makeFolk(THREE), sellers = [], buyers = [];
  SLOTS.forEach((st, i) => {const [x, z] = st.W((rnd(i, 1) - .5) * 1.2, V_SELL), [fx, fz] = [-st.nx, -st.nz]; sellers.push({x, y: ground(x, z), z, ry: Math.atan2(fx, fz), v: 200 + i, kind: st.kind});
    const nb = 1 + Math.floor(rnd(i, 2) * 2); for (let b = 0; b < nb; b++) {const [bx, bz] = st.W((b - .5) * .8 + (rnd(i, 3 + b) - .5) * .4, V_ROAD + .1 - rnd(i, 7 + b) * .5); buyers.push({x: bx, y: ground(bx, bz), z: bz, ry: Math.atan2(st.nx, st.nz) + (rnd(i, 9 + b) - .5) * .6, v: 400 + i * 2 + b, kind: st.kind, r: rnd(i, 11 + b)});}});
  for (const m of MOB) {sellers.push({x: m.seller[0], y: m.y, z: m.seller[1], ry: 0, v: 380 + sellers.length, kind: 'mob'});}
  // 每类一组，按营业时间整组显示 / 藏
  const crowdBy = (list, kinds) => {const o = {}; for (const k of kinds) {const L = list.filter(p => p.kind === k); if (L.length) o[k] = FK.crowd(scene, L, 'stand');} return o;};
  const SELL = crowdBy(sellers, ['sea', 'meat', 'veg', 'dry', 'mob']);
  // 买菜的人：按人多人少分三档（r < .3 午后也在、< .65 早上 9 点后还在、其余只在早高峰）
  const tier = p => p.r < .3 ? 'a' : p.r < .65 ? 'b' : 'c';
  const BUY = {}; for (const t of ['a', 'b', 'c']) {const L = buyers.filter(p => tier(p) === t); if (L.length) BUY[t] = {c: FK.crowd(scene, L, 'stand'), L};}
  // 街上走的人：沿三条街来回走
  const WALK = [], PATHS = Object.values(STREETS).map(S => {const L = S.p, cum = [0]; for (let i = 1; i < L.length; i++) cum.push(cum[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); return {L, cum, len: cum[cum.length - 1]};});
  for (let i = 0; i < 24; i++) WALK.push({x: 0, y: -50, z: 0, ry: 0, v: 600 + i * 3, path: PATHS[i % 3], s: rnd(i, 20) * 150, dir: rnd(i, 21) < .5 ? 1 : -1, off: (rnd(i, 22) - .5) * 3, sp: .9 + rnd(i, 23) * .5, r: rnd(i, 24), bob: rnd(i, 25) * 6});
  const WC = FK.crowd(scene, WALK.map(w => ({x: w.x, y: w.y, z: w.z, ry: 0, v: w.v})), 'stand');
  const pathAt = (P, s) => {s = Math.max(0, Math.min(P.len, s)); let i = 0; while (i < P.L.length - 2 && P.cum[i + 1] < s) i++; const a = P.L[i], b = P.L[i + 1], l = P.cum[i + 1] - P.cum[i] || 1, f = (s - P.cum[i]) / l, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, tx, tz];};

  const mday = () => {const c = ctx.game && ctx.game.clock ? ctx.game.clock() : null; return c == null ? 8 * 60 : ((c % 1440) + 1440) % 1440;};
  const open = k => {const [a, b] = HOURS[k], m = mday(); return m >= a && m < b;};
  let acc = 0, tAll = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt || 0, .1); tAll += dt; const cam = ctx.camera && ctx.camera.position; if (!cam || Math.abs(cam.x + 1960) > 600 || Math.abs(cam.z + 1940) > 600) return;
    acc -= dt; const m = mday();
    if (acc <= 0) {acc = 1;
      for (const k of ['sea', 'meat', 'veg', 'dry', 'mob']) {const o = open(k); if (MESH[k]) MESH[k].visible = o; if (SELL[k]) for (const im of SELL[k].ims) im.visible = o;}
      for (const k of ['sea', 'meat', 'veg', 'dry']) if (MESH['cover_' + k]) MESH['cover_' + k].visible = !open(k);   // 收了的摊盖帆布
      if (MESH.wet) MESH.wet.visible = m >= 300 && m < 960;
      const busy = m >= 360 && m < 540 ? 3 : m >= 330 && m < 780 ? 2 : m >= 780 && m < 1110 ? 1 : 0;
      for (const [t, B_] of Object.entries(BUY)) {const show = busy >= (t === 'a' ? 1 : t === 'b' ? 2 : 3); for (const im of B_.c.ims) im.visible = show;}
      WALK.forEach(w => {w.on = w.r < (busy === 3 ? .95 : busy === 2 ? .6 : busy === 1 ? .25 : .05);});}
    WALK.forEach((w, i) => {if (!w.on) {if (w.shown !== false) {WC.set(i, 0, -50, 0, 0, .01); w.shown = false;} return;}
      w.s += w.dir * w.sp * dt; if (w.s > w.path.len - 3) {w.s = w.path.len - 3; w.dir = -1;} if (w.s < 3) {w.s = 3; w.dir = 1;} w.bob += dt * 6;
      const [x, z, tx, tz] = pathAt(w.path, w.s), ox = -tz * w.off, oz = tx * w.off; WC.set(i, x + ox, ground(x, z) + Math.abs(Math.sin(w.bob)) * .04, z + oz, Math.atan2(tx * w.dir, tz * w.dir)); w.shown = true;});
  });

  // ===== 给玩法设计：摊位点（买菜的人站在台子前面的路边）=====
  const stalls = SLOTS.map(st => {const [x, z] = st.W(0, V_ROAD - .2); return {id: st.id, n: st.n, kind: st.kind, x, z, y: ground(x, z), yaw: Math.atan2(-st.nx, -st.nz), street: STREETS[st.key].n};}).concat(MOB.map(({seller, ...m}) => m));
  ctx.market = Object.assign(ctx.market || {}, {stalls, hours: HOURS, open, zones: ZN});
  if (ctx.spots && !ctx.spots.some(s => s.name === '八市')) {const [x, z] = [-2012, -1900]; ctx.spots.push({name: '八市', sub: '第八市场 · 开禾路', x, z, yaw: Math.atan2(-.45, -.9)});}
  console.log(`八市：摊位 ${SLOTS.length}（${Object.entries(NUM).map(([k, n]) => ZN[k] + ' ' + n).join('、')}）+ 流动菜摊 ${MOB.length}，摊主 ${sellers.length}、买菜的人 ${buyers.length}、街上走的 ${WALK.length}`);
  return ctx.market;
}

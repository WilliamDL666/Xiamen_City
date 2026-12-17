// 全城高架普查（地编，2026-12-01，用户：「检查所有高架，重叠的、分叉的、断的、围栏错的全部修复」）
// 用法：游戏页面开着（__v2 已加载完），fetch 这个文件 eval，然后 await VD.run()；结果在 window.VDR：
//   {n: {a, b, c, d, e}（五类「处」数）, sub: {细分项: 处数}, list: [{cat, sub, x, z, road, other, v}...]}
//   VD.table('a') 打印某一类的清单；改前用 ?olddeck 开页面跑一遍对比
// 量的是 landmarks.js 找平、补缝、截演武大桥之后真正画出来的桥面（ctx._deckSegs）和护栏（ctx._deckBAR），路名来自 v2/data/deck_meta.json（tools/v2/deck_meta.py 从 raw/osm3/osm.json 对回）
// 四类：
//   a 重叠 / 穿插：两条不同高架平面投影叠上（离对方中线 < 对方画出来的半宽），桥面竖向差 0.3 ~ 5.9 米（上层桥身 1.4 米厚，净空 < 4.5 米，看着就是插进去）
//      细分 a1 桥面插进别的桥面（差 0.3~1.4 米）、a2 净空不够（差 1.4~5.9 米，减去 1.4 米桥身净空 < 4.5 米）；两条接在一起的地方（接口 80 米内）归 e1
//   b 分叉 / 连接板：
//      b1 不同道路被找平：桥面被抬高（比数据高 > 5 厘米），抬高后和平面叠着的另一条不同道路（不接在一起）同高（差 < 0.3 米）
//      b2 补缝连了不同道路：补缝路面（1.6 米）铺向的那条桥面不是同一条路，两条也没接在一起
//      b3 不同道路的桥面同高叠成一块（平面叠上、高差 < 0.3 米、两条没接在一起）
//      b4 陡坡：离接口、端点 120 米以外，连续 20 米坡度 > 8%（数据管线的匝道坡是 5.5%；更陡的是跟着地形颠、被别的桥拽上去 / 压下来的斜坡板）
//   c 断开：
//      c1 台阶：两条桥面首尾相接（端点 1 米内），接口高差 > 0.15 米
//      c2 缺口：端点离地 > 1.2 米、不接任何桥面，但 40 米内有同一条路（同名 / 同 ref / 同等级单行）的另一条桥面端点
//      c3 悬空断头：端点离地 > 1.2 米、不接任何桥面、附近也没有同路的桥
//      c4 桥面内部高度突变：相邻两点（≤ 6 米）坡度 > 15%（人行天桥有台阶，不算）
//   d 护栏错（只看车行桥面）：
//      d1 挡路：墙两侧 0.8 米处都是能开的桥面（高差 < 0.3 米，外侧是别的桥面 / 补缝）——墙杵在两幅连成一片的路中间
//      d2 缺护栏：桥面边缘离地 > 1.5 米，0.6 米内没有墙，边外 0.5 米也没有别的桥面接着（高差 < 0.3 米）——车能开下去
//      d3 横穿车道 / 埋进桥面：墙线落在别的车行桥面里面（离对方中线 < 对方半宽 − 0.3 米），且对方路面比墙底高 −0.3 ~ 1.0 米
//      d4 悬空：墙底和自己桥面高差 > 5 厘米
//   e 分岔 / 匝道接口不平顺（用户：「分岔路口上去的都很假」）：
//      e1 接口斜板：两条接在一起的桥面，接口 80 米内平面叠着、却高差 0.15~5.9 米（匝道悬在主线上方 / 插在主线下面，没先并成一块再分开）
//      e2 接口陡坡：离接口、端点 120 米内连续 12 米以上坡度 > 7%
//      e3 落地台阶：不接别的桥面的端点离地 0.15~1.2 米（接地面路时悬着一截）或埋进地面
window.VD = (() => {
  const v = __v2, C = v.ctx, W = C.W, ground = v.ground;
  const R = (x, d = 1) => +x.toFixed(d), CLR = 5.9;   // 桥面差 < 5.9 米 = 净空（减去 1.4 米桥身）< 4.5 米
  async function run() {
    const META = await fetch('data/deck_meta.json?v=' + Date.now()).then(r => r.json());
    const low = new Set(C._lowFootDecks || []), DI = []; W.decks.forEach((d, i) => {if (!low.has(i)) DI.push(i);});   // 画出来的第 wi 条 → world.json 第 DI[wi] 条
    const WY0 = C._deckWays, dk = wi => W.decks[WY0?.[wi]?.di ?? DI[wi]], mt = wi => WY0?.[wi]?.m || META[DI[wi]] || {};   // 地编 12-18：直接读游戏里的路表；按序号对会被没画的桥、后加的步道桥错开
    const foot = wi => dk(wi).k === 'foot';
    const roadName = wi => {const m = mt(wi); return (m.nm || m.ref || (m.svc === 'bus' ? 'BRT高架' : m.hw)) + (m.ref && m.nm ? '/' + m.ref : '') + ' #' + m.id + ' L' + (m.layer || '?') + ' w' + dk(wi).w;};
    // 同一条路：同名（或同 ref），或者都没名字、同等级、同 layer、同宽的单行道（分幅路的两幅）；BRT 只和 BRT 算同路
    const same = (i, j) => {if (i === j) return true; const a = mt(i), b = mt(j); if ((a.svc === 'bus') !== (b.svc === 'bus')) return false;
      if (a.nm && b.nm) return a.nm === b.nm; if (a.ref && b.ref) return a.ref === b.ref; if (!a.nm && !b.nm && !a.ref && !b.ref) return a.hw === b.hw && a.layer === b.layer && Math.abs(dk(i).w - dk(j).w) <= .8; return false;};
    // b2 / b3 专用（地编 2026-12-03，总策划：「同一条路一幅有名字、一幅没名字，被统计成两条路……查实后排除掉」）：
    //   ① 分幅路一幅有名字一幅没名字（湖明桥 / 无名 tertiary 那种）：同层、同等级、同宽 ±0.8 米 → 同一条路
    //   ② 匝道并线：xxx_link 和它的主线等级（trunk_link ↔ trunk / 环岛干道…）同层、平面贴着走——实景并线段本来就和主线同高，不算「不同道路叠成一块」
    //   不同层的（L1 叠 L2）照报
    const base = h => (h || '').replace('_link', '');
    const sameB = (i, j) => {if (same(i, j)) return true; const a = mt(i), b = mt(j); if ((a.svc === 'bus') !== (b.svc === 'bus') || a.layer !== b.layer) return false;
      if (!!(a.nm || a.ref) !== !!(b.nm || b.ref) && a.hw === b.hw && Math.abs(dk(i).w - dk(j).w) <= 1.2) return true;
      if ((/_link$/.test(a.hw || '') || /_link$/.test(b.hw || '')) && base(a.hw) === base(b.hw)) return true;
      return false;};
    // 每条画出来的桥面的点（找平之后）
    const segs = (C._deckSegs || []).filter(s => !s.fill && !s.gore), fills = (C._deckSegs || []).filter(s => s.fill || s.gore);   // gore：分岔导流区路面（地编 标准断面）
    const WP = new Map(); for (const s of segs) {if (!WP.has(s.wi)) WP.set(s.wi, []); WP.get(s.wi).push(s);}
    const G = new Map(), CELL = 20, add = (g, s, r) => {for (let i = Math.floor((Math.min(s.ax, s.bx) - r) / CELL); i <= Math.floor((Math.max(s.ax, s.bx) + r) / CELL); i++) for (let j = Math.floor((Math.min(s.az, s.bz) - r) / CELL); j <= Math.floor((Math.max(s.az, s.bz) + r) / CELL); j++) {const k = i + ',' + j; if (!g.has(k)) g.set(k, []); g.get(k).push(s);}};
    for (const s of segs) add(G, s, s.hw + 1.5); for (const s of fills) add(G, s, s.hw + 1.5);
    // 投影到桥面段；桥面在首尾端点齐头切断，超出一条桥面头尾的点不算在它上面（距离给无穷大）
    const prj = (s, x, z) => {const dx = s.bx - s.ax, dz = s.bz - s.az, t0 = ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1), t = Math.max(0, Math.min(1, t0)); if ((s.f && t0 < -.02) || (s.l && t0 > 1.02)) return [Infinity, s.ay + (s.by - s.ay) * t, t]; return [Math.hypot(s.ax + dx * t - x, s.az + dz * t - z), s.ay + (s.by - s.ay) * t, t];};
    const near = (x, z) => G.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || [];
    // 两条桥面接在一起（端点在对方桥面上 / 端点相接）的接口位置
    const ENDS = []; for (const [wi, L] of WP) {const a = L[0], b = L[L.length - 1]; ENDS.push({wi, x: a.ax, z: a.az, y: a.ay, s0: true}, {wi, x: b.bx, z: b.bz, y: b.by, s0: false});}
    const JOIN = []; for (const e of ENDS) for (const s of near(e.x, e.z)) {if (s.wi === e.wi || s.fill || s.gore) continue; const [d] = prj(s, e.x, e.z); if (d <= s.hw + .45 + .5) JOIN.push([e.wi, s.wi, e.x, e.z]);}   // 只看平面：端点落在别的桥面上就算接在一起（高差另算）
    const joinedNear = (i, j, x, z, r = 40) => JOIN.some(q => ((q[0] === i && q[1] === j) || (q[0] === j && q[1] === i)) && Math.hypot(q[2] - x, q[3] - z) < r);
    const list = [], seen = new Set();
    // 分流鼻（标准断面，地编 2026-12-03）：两侧护栏在导流区尖上用半圆收住，半圆夹在两条桥面边上，d1 / d3 / d4 在鼻子 3 米内的是鼻子本身，不算
    const NOSES = (C._deckNose || []).filter(n => n.done), atNose = (x, z) => NOSES.some(n => Math.hypot(n.c[0] - x, n.c[2] - z) < 3);
    const put = (cat, sub, x, z, wi, wj, val) => {if (/^d[134]$/.test(sub) && atNose(x, z)) return; const key = sub + '|' + Math.min(wi, wj ?? -1) + '|' + Math.max(wi, wj ?? -1) + '|' + Math.floor(x / 40) + ',' + Math.floor(z / 40); if (seen.has(key)) return; seen.add(key);
      list.push({cat, sub, x: R(x), z: R(z), road: roadName(wi), other: wj == null ? '' : roadName(wj), v: val});};
    // ---------- 原始数据高度（找平前），用来量「被抬高」 ----------
    const RAW = new Map(); for (const [wi] of WP) {const p = dk(wi).p, S = []; for (let k = 0; k + 1 < p.length; k++) S.push({ax: p[k][0], az: p[k][1], ay: p[k][2], bx: p[k + 1][0], bz: p[k + 1][1], by: p[k + 1][2]}); RAW.set(wi, S);}
    const rawY = (wi, x, z) => {let best = null; for (const s of RAW.get(wi)) {const [d, y] = prj(s, x, z); if (!best || d < best[0]) best = [d, y];} return best ? best[1] : null;};
    // ---------- a / b3 / b1：沿每条桥面中线和两边每 2 米取点 ----------
    for (const s of segs) {
      const L = Math.hypot(s.bx - s.ax, s.bz - s.az), n = Math.max(1, Math.ceil(L / 2)), nx = -(s.bz - s.az) / (L || 1), nz = (s.bx - s.ax) / (L || 1), hw = s.hw + .45;
      for (let k = 0; k <= n; k++) {const t = k / n, cx = s.ax + (s.bx - s.ax) * t, cz = s.az + (s.bz - s.az) * t, y = s.ay + (s.by - s.ay) * t;
        for (const off of [0, hw * .9, -hw * .9]) {const x = cx + nx * off, z = cz + nz * off;
          // 对方每条桥面取高差最小的那段（地编 2026-12-03：桥面段按圆头算，点落在一段的端头外、坡上，拿端点高度比会多出 0.3 米左右的假高差——桥面加宽后圆头更大，a1 / e1 多报一倍）
          const MO = new Map(); for (const o of near(x, z)) {if (o.wi === s.wi || o.fill || o.gore) continue; const [d, yo] = prj(o, x, z); if (d > o.hw + .45) continue; const m = MO.get(o.wi); if (!m || Math.abs(y - yo) < Math.abs(m[1])) MO.set(o.wi, [o, y - yo]);}
          for (const [o, dy] of MO.values()) {const ad = Math.abs(dy);
            if (ad >= .3 && ad < CLR && dy > 0) {   // 只从上面那条量一次
              if (foot(s.wi) && foot(o.wi)) continue;
              if (joinedNear(s.wi, o.wi, x, z, 80)) {if (!foot(s.wi) && !foot(o.wi) && ad > .15) put('e', 'e1', x, z, s.wi, o.wi, R(ad, 2)); continue;}
              put('a', ad < 1.4 ? 'a1' : 'a2', x, z, s.wi, o.wi, R(ad, 2));
            } else if (ad < .3 && s.wi < o.wi && !sameB(s.wi, o.wi) && !joinedNear(s.wi, o.wi, x, z, 150) && !(foot(s.wi) || foot(o.wi))) put('b', 'b3', x, z, s.wi, o.wi, R(ad, 2));
          }
        }
      }
    }
    // b1：被抬高的点，抬高处叠着的那条不是同一条路
    for (const s of segs) {if (foot(s.wi)) continue; for (const [t, y] of [[0, s.ay], [1, s.by]]) {const x = s.ax + (s.bx - s.ax) * t, z = s.az + (s.bz - s.az) * t, r = rawY(s.wi, x, z); if (r == null || y - r < .05) continue;
      if (dk(s.wi).k === 'main' && y < r) continue;
      // 抬高后和叠着的另一条不同道路同高（差 < 0.3 米）、两条又不是接在一起的 → 被找平成一块（为过路拱起、跟地形顺平的抬高不算）
      let by = null; for (const o of near(x, z)) {if (o.wi === s.wi || o.fill || o.gore || foot(o.wi)) continue; const [d, yo] = prj(o, x, z); if (d <= o.hw + .45 && Math.abs(yo - y) < .3 && !same(s.wi, o.wi) && !joinedNear(s.wi, o.wi, x, z, 150)) {by = o.wi; break;}}
      if (by != null) put('b', 'b1', x, z, s.wi, by, R(y - r, 2));}}
    // b2：补缝连到不同道路
    for (const f of fills) {if (f.gore) continue; const x = (f.ax + f.bx) / 2, z = (f.az + f.bz) / 2; let to = null; for (const o of near(x, z)) {if (o.wi === f.wi || o.fill || o.gore) continue; const [d, yo] = prj(o, x, z); if (d <= o.hw + .45 + 1 && Math.abs(yo - (f.ay + f.by) / 2) < .5) {to = o.wi; break;}}
      if (to != null && !sameB(f.wi, to) && !joinedNear(f.wi, to, x, z, 150)) put('b', 'b2', x, z, f.wi, to, 1.6);}
    // b4 / c4 / e2：坡度（连续 > 7%：离接口 / 端点 120 米内的算 e2 接口陡坡，其余 > 8% 且 ≥ 20 米的算 b4 斜坡板）
    const nearJoint = (wi, x, z) => JOIN.some(q => (q[0] === wi || q[1] === wi) && Math.hypot(q[2] - x, q[3] - z) < 120) || ENDS.some(e => e.wi === wi && Math.hypot(e.x - x, e.z - z) < 120);
    const steep = (wi, x, z, run, mx) => {if (foot(wi) || run < 12) return; if (nearJoint(wi, x, z)) put('e', 'e2', x, z, wi, null, R(mx * 100, 0) + '% ' + R(run, 0) + 'm'); else if (mx > .08 && run >= 20) put('b', 'b4', x, z, wi, null, R(mx * 100, 0) + '% ' + R(run, 0) + 'm');};
    for (const [wi, L] of WP) {let run = 0, x0 = 0, z0 = 0, mx = 0;
      for (const s of L) {const l = Math.hypot(s.bx - s.ax, s.bz - s.az); if (l < .5) continue; const g = Math.abs(s.by - s.ay) / l;
        if (g > .15 && l <= 6.5 && Math.abs(s.by - s.ay) > .5 && !foot(wi)) put('c', 'c4', s.ax, s.az, wi, null, R(g * 100, 0) + '%');
        if (g > .07) {if (!run) {x0 = s.ax; z0 = s.az; mx = 0;} run += l; mx = Math.max(mx, g);} else {steep(wi, x0, z0, run, mx); run = 0;}}
      steep(wi, x0, z0, run, mx);}
    // ---------- c1 / c2 / c3：端点 ----------
    for (const e of ENDS) {
      const gy = Math.max(ground(e.x, e.z), 0), up = e.y - gy;
      let touch = false, step = null;
      for (const f of ENDS) {if (f === e || f.wi === e.wi) continue; if (Math.hypot(f.x - e.x, f.z - e.z) < 1) {touch = true; const dy = Math.abs(f.y - e.y); if (dy > .15 && e.wi < f.wi) step = [f.wi, dy];}}
      if (step) put('c', 'c1', e.x, e.z, e.wi, step[0], R(step[1], 2));
      if (!touch) for (const s of near(e.x, e.z)) {if (s.wi === e.wi) continue; const [d, y] = prj(s, e.x, e.z); if (d <= s.hw + .45 + .5 && Math.abs(y - e.y) < .5) {touch = true; break;}}
      if (!touch && !foot(e.wi) && (up > .15 && up <= 1.2 || e.y - ground(e.x, e.z) < -.15 && ground(e.x, e.z) > .5)) put('e', 'e3', e.x, e.z, e.wi, null, '端点离地 ' + R(up, 2) + 'm');
      if (touch || up <= 1.2 || foot(e.wi)) continue;
      let mate = null; for (const f of ENDS) {if (f.wi === e.wi || !same(e.wi, f.wi)) continue; const d = Math.hypot(f.x - e.x, f.z - e.z); if (d < 40 && (!mate || d < mate[1])) mate = [f.wi, d];}
      if (mate) put('c', 'c2', e.x, e.z, e.wi, mate[0], '缺口 ' + R(mate[1]) + 'm 离地 ' + R(up) + 'm');
      else put('c', 'c3', e.x, e.z, e.wi, null, '离地 ' + R(up) + 'm');
    }
    // ---------- d：护栏 ----------
    const BAR = C._deckBAR || [], BG = new Map();
    BAR.forEach((q, i) => {for (let a = Math.floor((Math.min(q[0], q[3]) - 1) / 8); a <= Math.floor((Math.max(q[0], q[3]) + 1) / 8); a++) for (let b = Math.floor((Math.min(q[1], q[4]) - 1) / 8); b <= Math.floor((Math.max(q[1], q[4]) + 1) / 8); b++) {const k = a + ',' + b; if (!BG.has(k)) BG.set(k, []); BG.get(k).push(i);}});
    const wallNear = (x, z, y, r) => {for (const i of BG.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) || []) {const q = BAR[i], s = {ax: q[0], az: q[1], ay: q[2], bx: q[3], bz: q[4], by: q[5]}, [d, yb] = prj(s, x, z); if (d < r && Math.abs(yb - y) < .5) return true;} return false;};
    const surf = (x, z, y, skip, tol = .3) => {for (const o of near(x, z)) {if (o.wi === skip || foot(o.wi)) continue; const [d, yo] = prj(o, x, z); if (d <= (o.gore ? o.hw : o.fill ? .85 : o.hw + .45) && Math.abs(yo - y) < tol) return o.wi;} return null;};
    for (const q of BAR) {const wi = q[6], L = Math.hypot(q[3] - q[0], q[4] - q[1]), n = Math.max(1, Math.round(L)), tx = (q[3] - q[0]) / (L || 1), tz = (q[4] - q[1]) / (L || 1);
      for (let j = 0; j <= n; j++) {const t = j / n, x = q[0] + (q[3] - q[0]) * t, z = q[1] + (q[4] - q[1]) * t, y = q[2] + (q[5] - q[2]) * t;
        const a = surf(x - tz * .8, z + tx * .8, y, -9), b = surf(x + tz * .8, z - tx * .8, y, -9);
        if (a != null && b != null && (a !== wi || b !== wi)) put('d', 'd1', x, z, wi, a === wi ? b : a, '两侧都是路面');
        for (const o of near(x, z)) {if (o.wi === wi || o.fill || o.gore || foot(o.wi)) continue; const [d, yo] = prj(o, x, z); if (d < o.hw + .45 - .3 && yo - y > -.3 && yo - y < 1) {put('d', 'd3', x, z, wi, o.wi, R(yo - y, 2)); break;}}
        let own = null; for (const o of WP.get(wi) || []) {const [d, yo] = prj(o, x, z); if (d <= o.hw + .45 + .1 && (own == null || Math.abs(yo - y) < Math.abs(own - y))) own = yo;}
        if (own != null && Math.abs(own - y) > .05) put('d', 'd4', x, z, wi, null, R(y - own, 2));
      }}
    for (const s of segs) {if (foot(s.wi)) continue; const L = Math.hypot(s.bx - s.ax, s.bz - s.az); if (L < .5) continue; const nx = -(s.bz - s.az) / L, nz = (s.bx - s.ax) / L, hw = s.hw + .45, n = Math.max(1, Math.round(L / 2));
      for (let k = 1; k < n; k++) {const t = k / n, cx = s.ax + (s.bx - s.ax) * t, cz = s.az + (s.bz - s.az) * t, y = s.ay + (s.by - s.ay) * t;
        if (y - Math.max(ground(cx, cz), 0) < 1.5) continue;
        for (const sg of [1, -1]) {const ex = cx + nx * sg * (hw - .23), ez = cz + nz * sg * (hw - .23);
          if (wallNear(ex, ez, y, .6)) continue;
          if (surf(cx + nx * sg * (hw + .5), cz + nz * sg * (hw + .5), y, -9) != null) continue;
          if (surf(cx + nx * sg * (hw + .5), cz + nz * sg * (hw + .5), y, -9, .6) != null) continue;
          put('d', 'd2', ex, ez, s.wi, null, '离地 ' + R(y - Math.max(ground(cx, cz), 0)) + 'm');}}}
    // ---------- f：标准断面（地编 2026-12-03，总策划验收要的三个数，目标都是 0）----------
    //   f1 同一条路宽度不一：同名（或同 ref）、同等级、同是不是匝道、同单双向的车行桥面，画出来的全宽不止一种（BRT、service 不算）
    //   f2 收窄段：一条桥面中间有一段比它自己的标准宽窄 0.4 米以上（不同高、平面叠着的两条让开缝收窄的），离两头 60 米内的渐变不算
    //   f3 护栏断头：护栏线头（不和别的墙段首尾相接）在离地 > 1.5 米的地方——墙到这儿断了（分流鼻、落地处不算）
    //   f4 平面重叠：a1 / a2 / b3 / e1 合起来按 30 米并成一处
    {const WY = C._deckWays || [], key = wi => {const m = mt(wi); return (m.nm || m.ref || '') + '|' + base(m.hw) + (/_link/.test(m.hw || '') ? 'L' : '') + (WY[wi] && WY[wi].stdOne ? '1' : '2');};
      const GW = new Map(); WY.forEach((w, wi) => {const m = mt(wi); if (w.foot || m.svc === 'bus' || !(m.nm || m.ref) || /^(service|living_street)/.test(m.hw || '')) return; const k = key(wi); if (!GW.has(k)) GW.set(k, new Map()); const ws = Math.round(w.w * 10) / 10; if (!GW.get(k).has(ws)) GW.get(k).set(ws, wi);});
      for (const [k, M] of GW) if (M.size > 1) {const wi = [...M.values()][0], s = WP.get(wi) && WP.get(wi)[0]; put('f', 'f1', s ? R(s.ax) : 0, s ? R(s.az) : 0, wi, [...M.values()][1], k.split('|')[0] + ' 宽 ' + [...M.keys()].join(' / '));}
      for (const [wi, L] of WP) {if (foot(wi) || !WY[wi]) continue; const full = WY[wi].w / 2 - .45; let cum = 0; const tot = L.reduce((a, s) => a + Math.hypot(s.bx - s.ax, s.bz - s.az), 0); let run = null;
        for (const s of L) {const l = Math.hypot(s.bx - s.ax, s.bz - s.az), mid = cum + l / 2; cum += l; const nar = s.hw < full - .4 && mid > 60 && mid < tot - 60;
          if (nar && !run) run = s; if (!nar && run) {put('f', 'f2', R(run.ax), R(run.az), wi, null, '窄到 ' + R((run.hw + .45) * 2) + 'm（标准 ' + R(WY[wi].w) + 'm）'); run = null;}}
        if (run) put('f', 'f2', R(run.ax), R(run.az), wi, null, '窄到 ' + R((run.hw + .45) * 2) + 'm');}
      const EK = new Map(), ek = (x, z) => Math.round(x * 20) + ',' + Math.round(z * 20); for (const q of BAR) for (const [x, z] of [[q[0], q[1]], [q[3], q[4]]]) {const k = ek(x, z); EK.set(k, (EK.get(k) || 0) + 1);}
      for (const q of BAR) {const L = Math.hypot(q[3] - q[0], q[4] - q[1]) || 1, tx = (q[3] - q[0]) / L, tz = (q[4] - q[1]) / L;
        for (const [x, z, y, d] of [[q[0], q[1], q[2], -1], [q[3], q[4], q[5], 1]]) {if (EK.get(ek(x, z)) !== 1) continue; if (y - Math.max(ground(x, z), 0) < 1.5) continue;
          // 线头往前 1.5 米：一侧是路面、另一侧悬空（离地 > 1.5 米）——这条边还该有墙，墙却断了
          const px = x + tx * d * 1.5, pz = z + tz * d * 1.5, A = surf(px - tz * .8, pz + tx * .8, y, -9, .6), B = surf(px + tz * .8, pz - tx * .8, y, -9, .6);
          if ((A == null) === (B == null)) continue; if (y - Math.max(ground(px, pz), 0) < 1.5) continue; put('f', 'f3', R(x), R(z), q[6], null, '离地 ' + R(y - Math.max(ground(x, z), 0)) + 'm');}}
      const OV = []; for (const r of list) {if (!['a1', 'a2', 'b3', 'e1'].includes(r.sub)) continue; if (!OV.some(o => Math.hypot(o.x - r.x, o.z - r.z) < 30)) OV.push(r);} for (const r of OV) list.push({cat: 'f', sub: 'f4', x: r.x, z: r.z, road: r.road, other: r.other, v: r.sub});}
    const n = {a: 0, b: 0, c: 0, d: 0, e: 0, f: 0}, sub = {}; for (const r of list) {n[r.cat]++; sub[r.sub] = (sub[r.sub] || 0) + 1;}
    window.VDR = {ver: (document.querySelector('script[src*="main.js"]') || {}).src, olddeck: /[?&]olddeck/.test(location.search), n, sub, list};
    return {n, sub};
  }
  const table = (cat, k = 40) => (window.VDR.list.filter(r => r.cat === cat || r.sub === cat).slice(0, k).map(r => [r.sub, r.x, r.z, r.road, r.other, r.v].join(' | ')).join('\n'));
  return {run, table};
})();

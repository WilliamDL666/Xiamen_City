// 新增四座商场：换层跟着搭的检查（生图建模 12-23）。页面里跑，不进游戏代码。
// 用法（开发者工具或测试脚本里，页面带 ?debug，测试别用自己的存档）：
//   (0, eval)(await (await fetch('/tools/v2/check_mall4_lv.js')).text());
//   __lc4.start('paji');            // 后台跑一整套：四种入口（街上走进、空中飞进、传送、车库）、扶梯 B1→顶层→B1、直梯 B1→顶层→B1、直梯来回 3 次看内存
//   __lc4.res                       // 跑的过程和结果（done: true 跑完）；__lc4.ok() 全过返回 true
// 查的东西：入口后玩家所在层的店都搭好；每段扶梯 / 直梯到的那层到达时已搭好（没搭好直梯不开门）；隔两层以上的拆掉；来回 3 次几何数、店数、人数不涨
// 单项：await __lc4.entry('street' | 'air' | 'tp' | 'garage')、await __lc4.esc(0, 4)、await __lc4.lift(4)、__lc4.state()
window.__lc4 = (() => {
  const c = __v2.ctx, step = n => {for (let i = 0; i < n; i++) __v2.step(1 / 30, 1);};
  const tick = async n => {for (let i = 0; i < n; i += 10) {step(Math.min(10, n - i)); await new Promise(r => setTimeout(r, 0));}};
  let M = null, L = null, LV = null, N = 0;
  const use = id => {M = c.malls4[id]; if (!M) throw new Error('没挂这座商场：' + id); L = M.L; LV = L.LV; N = LV.length;};
  const B = () => M.built, P = () => c.__P;
  const put = (lx, lz, ly) => {const [x, z] = M.toW(lx, lz); c.teleport(x, z, 0); P().y = M.Y0 + ly + .1;};
  const pip = (p, x, z) => {let s = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) {const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) s = !s;} return s;};
  // 每层：该搭的店数、搭了的店数、开着的互动点、店里的人
  function state() {const b = B(); if (!b) return {state: M.state}; const out = {want: M.wantLv(), lvMax: M.lvMax, job: b.lvJob && b.lvJob.k, levels: {}};
    for (let k = 0; k < N; k++) {const todo = (b.todo[k] || []).length, d = b.lvd[k], fit = (b.todo[k] || []).filter(t => t.o.fit).length, sp = (b.todo[k] || []).filter(t => {const s = M.spotBy && M.spotBy.get(t.o); return s && s.dy === undefined;}).length;
      out.levels[k] = {st: d ? (d.ready ? '搭好' : '在搭') : '—', fit, todo, spots: sp, folk: d && d.folk ? d.folk.objs.length : 0};}
    const r = c.renderer.info.memory; out.mem = {geo: r.geometries, tex: r.textures, people: b.crowd ? b.crowd.all.length : 0, shops: b.shops.length};
    return out;}
  const lvOk = k => {const b = B(), d = b && b.lvd[k], t = (b && b.todo[k]) || []; return !!(d && d.ready && t.every(x => x.o.fit));};
  async function waitLv(k, n = 3000) {for (let i = 0; i < n; i += 15) {if (lvOk(k)) return i; await tick(15);} return -1;}
  async function waitBuilt(n = 1500) {for (let i = 0; i < n; i += 15) {if (M.state === 'built') return i; await tick(15);} return -1;}
  // 地面层朝外的第一扇门，门外 3 米（本地）；没有门就用包围盒前边
  const door = () => {const SP = L.G.shellPoly, d = L.doors.find(d => d.to === 'out' && d.k === (M.D.ground || 0)); if (!d) {const b = M.D.bbox; return [[(b.x0 + b.x1) / 2, b.z1 + 3], [0, 1]];}
    const m = [(d.seg[0][0] + d.seg[1][0]) / 2, (d.seg[0][1] + d.seg[1][1]) / 2], tx = d.seg[1][0] - d.seg[0][0], tz = d.seg[1][1] - d.seg[0][1], tl = Math.hypot(tx, tz); let nx = tz / tl, nz = -tx / tl; if (pip(SP, m[0] + nx * .5, m[1] + nz * .5)) {nx = -nx; nz = -nz;}
    const b = M.D.bbox, out = [m[0] + nx * 3, m[1] + nz * 3]; for (let i = 0; i < 40 && out[0] > b.x0 && out[0] < b.x1 && out[1] > b.z0 && out[1] < b.z1; i++) {out[0] += nx; out[1] += nz;} return [out, [nx, nz]];};
  // 四种入口：先拆掉，从外面进来
  async function entry(kind) {M.drop(); await tick(3); const [[dx, dz], [nx, nz]] = door(), g = LV[M.D.ground || 0], b = M.D.bbox;
    if (kind === 'street') {for (let d = 240; d >= 0; d -= 20) {put(dx + nx * d, dz + nz * d, g); await tick(20);}}
    else if (kind === 'air') {for (let d = 240; d >= 0; d -= 40) {put(dx + nx * (d - 30), dz + nz * (d - 30), g + 120); await tick(15);} put((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, M.D.top + 60); await tick(30);}
    else if (kind === 'tp') {put(dx, dz, g); await tick(3);}
    else if (kind === 'garage') {put(b.x1 + 6, (b.z0 + b.z1) / 2, LV[0]); await tick(10);}
    const fb = await waitBuilt(), want = M.wantLv(), fl = await waitLv(want); return {kind, framesToBuilt: fb, k0: M.k0, want, framesToLv: fl, ok: fb >= 0 && fl >= 0};}
  // 扶梯一段段坐：k0 → k1（每段约 12 秒，人跟着扶梯走）
  async function esc(k0, k1) {const log = [], dir = k1 > k0 ? 1 : -1;
    for (let k = k0; k !== k1; k += dir) {const lo = dir > 0 ? k : k - 1, e = L.esc.find(e => e.k === lo); if (!e) {log.push({arrive: k + dir, err: '没有 ' + lo + ' 层的扶梯'}); break;}
      const P4 = e.poly, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], A = m(P4[0], P4[3]), Bq = m(P4[1], P4[2]), yA = LV[lo], yB = LV[lo + 1];
      const [s, t] = dir > 0 ? [A, Bq] : [Bq, A], [ys, yt] = dir > 0 ? [yA, yB] : [yB, yA], F = 360;
      for (let i = 0; i <= F; i += 6) {const f = i / F; put(s[0] + (t[0] - s[0]) * f, s[1] + (t[1] - s[1]) * f, ys + (yt - ys) * f); await tick(6);}
      const kk = k + dir, ready = lvOk(kk), far = Object.keys(B().lvd).map(Number).filter(q => Math.abs(q - kk) >= 2);
      log.push({arrive: kk, readyOnArrive: ready, waitFrames: await waitLv(kk, 1500), farKept: far});}
    return {log, ok: log.every(x => !x.err && x.readyOnArrive && !x.farKept.length)};}
  // 直梯：站进轿厢正中，按目的层；门开着的时候那层必须搭好
  async function lift(kT, li = 0) {const b = B(), Lf = b.lifts[li], C = Lf.cars[0], e = C.M.elements; const at = () => {const [x, z] = M.toW(e[12] + e[8] * 1.09, e[14] + e[10] * 1.09); P().x = x; P().z = z; P().y = M.Y0 + C.y + .1;};
    const k0 = M.wantLv(); Lf.send(C, k0); for (let i = 0; i < 900 && !(C.cur === k0 && C.st === 'open'); i += 6) await tick(6);
    at(); await tick(10); Lf.send(C, kT); let holds = 0, openNotReady = 0, frames = 0;
    for (; frames < 2400; frames += 3) {at(); await tick(3); if (C._hold) holds++; if (C.cur === kT && C.door > .05 && !lvOk(kT)) openNotReady++; if (C.cur === kT && C.st === 'open') break;}
    return {to: kT, frames, heldFrames: holds * 3, doorOpenWhileNotReady: openNotReady, ok: C.cur === kT && openNotReady === 0 && lvOk(kT)};}
  const api = {res: null, state, entry, esc, lift, waitLv, tick, put, use};
  // 一整套（后台跑，结果在 __lc4.res）
  api.start = id => {use(id); const top = N - 1, res = api.res = {id, done: false, entry: [], esc: [], lift: [], mem: [], err: null};
    (async () => {for (const k of ['street', 'air', 'tp', 'garage']) res.entry.push(await entry(k));
      // 从 B1 开始坐：先传送到 B1 的第一部扶梯下口
      const e0 = L.esc.find(e => e.k === 0); if (e0) {const P4 = e0.poly; put((P4[0][0] + P4[3][0]) / 2, (P4[0][1] + P4[3][1]) / 2, LV[0]); await waitLv(0);}
      res.esc.push(await esc(0, top)); res.esc.push(await esc(top, 0));
      const snap = t => {const s = state(); res.mem.push({t, ...s.mem});}; snap('起');
      for (let i = 0; i < 3; i++) {res.lift.push(await lift(top)); res.lift.push(await lift(0)); snap('回' + (i + 1));}
      const m0 = res.mem[1], m3 = res.mem[res.mem.length - 1];   // 从第一趟回来算起（第一趟会先把沿路的店、贴图都搭一遍）
      res.memOk = m3.shops === m0.shops && Math.abs(m3.people - m0.people) <= Math.max(8, m0.people * .05) && m3.geo - m0.geo < 60;   // 人数随进出店上下浮动几个
      res.done = true;})().catch(e => {res.err = String(e && e.stack || e); res.done = true;});
    return 'started';};
  api.ok = () => {const r = api.res; return !!(r && r.done && !r.err && r.entry.every(x => x.ok) && r.esc.every(x => x.ok) && r.lift.every(x => x.ok) && r.memOk);};
  return api;
})(); 'ok'

// ---------- 厦大精修第 ③ 批：四人宿舍、阶梯教室、南光餐厅（生图建模 2026-12-11）----------
// 宿舍：芙蓉一～四任一栋正门按 F 上楼，进「上床下桌」四人间（4 号床是你的：午睡回体力；书桌学习一小时；阳台看芙蓉湖）；门口按 F 下楼
// 阶梯教室：嘉庚三（jg_c）两头的门按 F 进去；十排阶梯座位、黑板、讲台。走道上按 F 入座 → 上课答题小游戏（5 题，按 1～4 或点选项，每题 12 秒）
// 南光餐厅：正门按 F 打饭（沙茶面、海蛎煎、卤肉饭、花生汤；ctx.game.consume 扣钱回体力）
// 两个室内是「口袋房间」：盖在门口附近空地的地面以下 28 米（城市里看不见），进出门都是传送；
//   地面、墙、家具碰撞走 ctx.surfaces / ctx.blockers，ctx.freeZones 让镜头自动切第一人称；房间只在人进去时才显示、点灯
// 题库只用核实过的校史：1921 年陈嘉庚创办、校训「自强不息，止于至善」、鲁迅 1926 年来厦大任教、建南大会堂 1954 年落成（人民政协网 2014-11-13）
import {addStudy,campusEdge,secondaryStudy} from './academy.js?v=900';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeFolk} from './toyfolk.js?v=900';

const FONT = '"PingFang SC","Microsoft YaHei",sans-serif';
const QUIZ = [
  ['厦门大学是谁创办的？', ['陈嘉庚', '林文庆', '李光前', '胡文虎'], 0],
  ['厦门大学创办于哪一年？', ['1911 年', '1921 年', '1931 年', '1949 年'], 1],
  ['厦门大学的校训是？', ['自强不息，止于至善', '厚德载物', '博学笃行', '实事求是'], 0],
  ['1926 年来厦大任教的作家是？', ['老舍', '巴金', '鲁迅', '郁达夫'], 2],
  ['建南大会堂是哪一年落成的？', ['1921 年', '1937 年', '1954 年', '1988 年'], 2],
  ['厦大思明校区紧挨着哪座寺庙？', ['南普陀寺', '开元寺', '鼓山涌泉寺', '少林寺'], 0],
  ['「穿西装、戴斗笠」说的是哪种建筑风格？', ['骑楼', '嘉庚风格', '土楼', '徽派'], 1],
  ['嘉庚楼群里最高的是哪一栋？', ['群贤楼', '颂恩楼', '囊萤楼', '映雪楼'], 1],
  ['芙蓉湖里游着的是什么鸟？', ['白鹭', '鸳鸯', '黑天鹅', '丹顶鹤'], 2],
  ['厦大思明校区门口对着哪座桥？', ['演武大桥', '海沧大桥', '集美大桥', '杏林大桥'], 0],
];
const MENU = [
  {id: 'xmu_shacha', n: '沙茶面', p: 12, st: 30, d: '南光餐厅 · 闽南沙茶汤底，加大肠和豆干'},
  {id: 'xmu_oyster', n: '海蛎煎', p: 10, st: 24, d: '南光餐厅 · 地瓜粉、鸭蛋、海蛎，配甜辣酱'},
  {id: 'xmu_lurou', n: '卤肉饭套餐', p: 9, st: 28, d: '南光餐厅 · 一荤两素加例汤'},
  {id: 'xmu_peanut', n: '花生汤', p: 4, st: 10, d: '南光餐厅 · 甜汤，花生炖得一抿就化'},
];

export function makeXmuRooms(ctx, B) {
  const {THREE: T, scene} = ctx;
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const walkMode = () => ctx.getMode && ctx.getMode() === 'walk';
  const toW = (b, lx, lz) => {const c = Math.cos(b.face), s = Math.sin(b.face); return [b.c[0] + lx * c + lz * s, b.c[1] - lx * s + lz * c];};
  // ---------------- 公用：F 提示、弹窗
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.style.display = 'none'; document.body.appendChild(pr);
  let prKey = '';
  const show = (t, s = '') => {const k = t + '|' + s; if (k === prKey) return; prKey = k; pr.style.display = t ? 'flex' : 'none'; if (t) pr.innerHTML = `<kbd>F</kbd><div><span>${t}</span><small>${s}</small></div>`;};
  const box = document.createElement('div');
  box.style.cssText = `position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:200;min-width:340px;max-width:92vw;background:rgba(24,28,34,.94);color:#f4efe4;border-radius:14px;padding:18px 20px;font:15px ${FONT};box-shadow:0 10px 40px rgba(0,0,0,.45);display:none`;
  document.body.appendChild(box);
  let modal = null;                          // {keys(e) → true 表示吃掉, close()}
  const closeModal = () => {if (!modal) return; const m = modal; modal = null; box.style.display = 'none'; m.close && m.close();};
  const openModal = (html, m) => {modal = m; box.innerHTML = html; box.style.display = 'block'; try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}};
  const btn = (i, label, sub = '') => `<button data-i="${i}" style="display:flex;gap:10px;align-items:center;width:100%;margin:6px 0;padding:9px 12px;border:0;border-radius:9px;background:#3a414c;color:#fff;font:15px ${FONT};cursor:pointer;text-align:left"><kbd style="background:#f4efe4;color:#222;border-radius:4px;padding:0 6px;font-weight:700">${i + 1}</kbd><span style="flex:1">${label}</span><small style="opacity:.7">${sub}</small></button>`;
  box.addEventListener('click', e => {const b = e.target.closest('button[data-i]'); if (b && modal && modal.pick) modal.pick(+b.dataset.i);});
  addEventListener('keydown', e => {
    if (!modal) return;
    const d = /^(Digit|Numpad)([1-4])$/.exec(e.code);
    if (d && modal.pick) {modal.pick(+d[2] - 1); e.stopImmediatePropagation(); e.preventDefault(); return;}
    if (e.code === 'Escape' || (e.code === 'KeyF' && modal.fClose)) {closeModal(); e.stopImmediatePropagation(); e.preventDefault();}
  }, true);

  // ---------------- 公用：按颜色合批的盒子
  function Kit() {
    const G = new Map();
    const put = (col, geo) => {const k = typeof col === 'string' ? col : col.k; if (!G.has(k)) G.set(k, {col, list: []}); G.get(k).list.push(geo);};
    return {
      box(col, u0, y0, v0, u1, y1, v1) {const g = new T.BoxGeometry(Math.abs(u1 - u0), Math.abs(y1 - y0), Math.abs(v1 - v0)); g.translate((u0 + u1) / 2, (y0 + y1) / 2, (v0 + v1) / 2); put(col, g);},
      cyl(col, u, y0, v, r, h, seg = 10, r2 = r) {const g = new T.CylinderGeometry(r2, r, h, seg); g.translate(u, y0 + h / 2, v); put(col, g);},
      plane(col, u, y, v, w, h, ry = 0) {const g = new T.PlaneGeometry(w, h); g.rotateY(ry); g.translate(u, y, v); put(col, g);},
      done(grp) {for (const {col, list} of G.values()) {
        const m = typeof col === 'string' ? new T.MeshStandardMaterial({color: col, roughness: .8}) : col.m; m.userData.toy = true;
        const mesh = new T.Mesh(mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g)), m); mesh.receiveShadow = true; grp.add(mesh);}}};
  }
  const cvTex = (w, h, draw) => {const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;};
  const texMat = (tex, basic = false) => {const m = basic ? new T.MeshBasicMaterial({map: tex, toneMapped: false}) : new T.MeshStandardMaterial({map: tex, roughness: .9}); return {k: 'tex' + Math.random(), m};};

  // ---------------- 口袋房间
  const rooms = [];
  function pocket(o) {
    const [ox, oz] = o.O, Y0 = ctx.ground(ox, oz) - 28;
    const R = {...o, Y0, grp: null, inside: false, toL: (x, z) => [x - ox, z - oz]};
    const inRect = (u, v) => u > -.5 && u < o.W + .5 && v > -.5 && v < o.D + .5;
    ctx.surfaces.push((x, z, y) => {const u = x - ox, v = z - oz; if (!inRect(u, v) || y > Y0 + o.H + 2) return null; const f = o.floor(u, v); return f === null ? null : Y0 + f;});
    (ctx.blockers = ctx.blockers || []).push((x, z, y) => {
      if (R.seat) return false;
      const u = x - ox, v = z - oz; if (!inRect(u, v) || y < Y0 - 2 || y > Y0 + o.H + 1) return false;
      if (u < o.pad || u > o.W - o.pad || v < o.pad || v > o.D - o.pad) return true;
      for (const s of o.solids) if (u > s[0] && u < s[2] && v > s[1] && v < s[3] && (s[4] === undefined || y < Y0 + s[4])) return true;
      return false;
    });
    (ctx.freeZones = ctx.freeZones || []).push((x, z, y) => {const u = x - ox, v = z - oz; return inRect(u, v) && y > Y0 - 2 && y < Y0 + o.H + 1;});
    R.enter = (back) => {
      if (!R.grp) {R.grp = new T.Group(); R.grp.position.set(ox, Y0, oz); R.grp.visible = false; scene.add(R.grp); o.build(R.grp, R);}
      const P = ctx.__P; R.back = Math.hypot(P.x-back.x,P.z-back.z)<5 ? {...back,x:P.x,z:P.z,y:P.y} : back; const [u, v, yaw] = o.spawn;
      P.x = ox + u; P.z = oz + v; P.y = Y0 + o.floor(u, v) + .05; P.vy = 0; P.air = false; P.yaw = yaw; P.pitch = 0;
      o.onEnter && o.onEnter(R);
    };
    R.leave = () => {const P = ctx.__P, b = R.back; R.seat = null; if (!b) return; P.x = b.x; P.z = b.z; P.y = b.y ?? (ctx.ground(b.x, b.z) + .1); P.vy = 0; P.air = false; P.yaw = b.yaw; P.pitch = 0;};
    rooms.push(R); return R;
  }
  const backOf = (b, lx, lz) => {const [x, z] = toW(b, lx, lz); return {x, z, yaw: b.face};};

  // ================= 四人宿舍（上床下桌）=================
  // 房间 u 0～3.6（宽）、v 0～7（深，门在 v = 0），阳台 v 7.15～8.4；y 0 是地板
  const BEDS = [{u0: 0, v0: .8, c: '#7fa7c9', cur: '#d8c9e6'}, {u0: 0, v0: 2.9, c: '#e2a96b', cur: null}, {u0: 2.65, v0: .8, c: '#9cc59a', cur: '#f0d3a8'}, {u0: 2.65, v0: 2.9, c: '#c96f6f', cur: null, mine: true}];
  const dormPt = [490, 445];               // 芙蓉湖东岸和芙蓉二之间的草地底下（卫星图上只有树，没有楼）
  let fan = null;
  const dorm = pocket({
    id: 'dorm', W: 3.6, D: 8.4, H: 3.3, pad: .22, O: dormPt, spawn: [2.85, .55, 0],
    floor: (u, v) => (u > -.3 && u < 3.9 && v > -.3 && v < 8.7 ? (v > 7.08 ? -.05 : 0) : null),
    solids: [[-1, .75, .97, 4.95], [2.63, .75, 5, 4.95], [-1, 5.0, .62, 6.9], [2.98, 5.0, 5, 6.9], [-1, 6.98, .55, 7.18], [3.05, 6.98, 5, 7.18]],
    build(g) {
      const K = Kit(), WALL = '#f1eee6', DADO = '#a9cbb8', WOOD = '#b98b5e', METAL = '#d9dcdf';
      K.box('#d6cfc1', -.15, -.1, -.15, 3.75, 0, 7.08); K.box('#c8c3b8', -.15, -.15, 7.08, 3.75, -.05, 8.55);           // 地砖、阳台地
      K.box('#f6f4ee', -.15, 3.0, -.15, 3.75, 3.1, 8.55);                                                                  // 天花
      for (const [u0, u1] of [[-.15, 0], [3.6, 3.75]]) {K.box(WALL, u0, 0, -.15, u1, 3, 8.55); K.box(DADO, u0 < 0 ? 0 : 3.59, 0, 0, u0 < 0 ? .01 : 3.6, 1.0, 7.0);}
      K.box(WALL, -.15, 0, -.15, 2.3, 3, 0); K.box(WALL, 3.35, 0, -.15, 3.75, 3, 0); K.box(WALL, 2.3, 2.15, -.15, 3.35, 3, 0);   // 门墙（门洞 2.3～3.35）
      K.box('#8a5a3a', 2.32, 0, -.12, 3.33, 2.13, -.06); K.cyl('#d8c06a', 3.15, 1.0, -.03, .03, .08, 6);                    // 门、把手
      K.box(WALL, -.15, 0, 7.0, .6, 3, 7.15); K.box(WALL, 3.0, 0, 7.0, 3.75, 3, 7.15); K.box(WALL, .6, 2.4, 7.0, 3.0, 3, 7.15);   // 阳台门洞
      K.box(METAL, .6, 0, 7.04, .66, 2.4, 7.11); K.box(METAL, 2.94, 0, 7.04, 3.0, 2.4, 7.11); K.box(METAL, .6, 2.34, 7.04, 3.0, 2.4, 7.11);
      K.box(WALL, -.15, 0, 8.4, 3.75, 1.1, 8.55); K.box('#e8e4da', -.2, 1.1, 8.38, 3.8, 1.16, 8.6);                          // 阳台栏板
      K.box(METAL, -.1, 2.7, 7.4, 3.7, 2.73, 7.43); K.box(METAL, -.1, 2.7, 8.0, 3.7, 2.73, 8.03);                            // 晾衣杆
      const CL = ['#e46a5a', '#f3f1ea', '#5b8bd0', '#f2c94c', '#6fbf8f'];
      CL.forEach((c, i) => {const u = .3 + i * .65; K.box(c, u, 1.95, 7.38, u + .45, 2.68, 7.45);});
      K.box('#f4f4f2', .1, 0, 7.5, .7, .82, 7.95); K.box('#dfe6ea', .1, 1.2, 7.98, .7, 1.8, 8.0);                            // 洗手池、镜子
      K.cyl('#d2453c', 3.2, 0, 7.6, .11, .38, 10); K.cyl('#3f8fd2', 3.2, 0, 7.9, .11, .38, 10);                              // 热水瓶
      // 上床下桌 ×4
      BEDS.forEach((b, i) => {
        const u0 = b.u0, u1 = u0 + .95, v0 = b.v0, v1 = v0 + 2.0, ai = u0 < 1 ? u1 : u0;           // ai：靠走道那一边
        for (const [u, v] of [[u0 + .03, v0 + .03], [u1 - .03, v0 + .03], [u0 + .03, v1 - .03], [u1 - .03, v1 - .03]]) K.box(METAL, u - .03, 0, v - .03, u + .03, 1.95, v + .03);
        K.box(WOOD, u0, 1.62, v0, u1, 1.68, v1); K.box('#f4f1ea', u0 + .04, 1.68, v0 + .04, u1 - .04, 1.8, v1 - .04);    // 床板、床垫
        K.box(b.c, u0 + .05, 1.8, v0 + .5, u1 - .05, 1.86, v1 - .05); K.box('#ffffff', u0 + .15, 1.8, v0 + .08, u1 - .15, 1.9, v0 + .42);   // 被子、枕头
        K.box(METAL, ai - .02, 1.85, v0 + .55, ai + .02, 1.95, v1); K.box(METAL, ai - .02, 1.95, v0 + .55, ai + .02, 1.98, v1);          // 护栏
        const lv = v0 + .1;                                                                                    // 梯子（床头那一端）
        for (const du of [-.02, .3]) K.box(METAL, ai + (u0 < 1 ? 0 : -.3) + du, 0, lv - .02, ai + (u0 < 1 ? 0 : -.3) + du + .03, 1.65, lv + .02);
        for (let r = 1; r < 5; r++) K.box(METAL, ai + (u0 < 1 ? 0 : -.3), r * .34, lv - .02, ai + (u0 < 1 ? .33 : .03), r * .34 + .03, lv + .02);
        const du0 = u0 < 1 ? 0 : 3.0, du1 = du0 + .6;                                                         // 书桌（靠墙 0.6 深）、书架
        K.box(WOOD, du0, .72, v0 + .45, du1, .76, v1 - .05); K.box(WOOD, du0, 0, v1 - .1, du1, .72, v1 - .05);
        K.box(WOOD, du0, 1.2, v0 + .45, du1 - .3, 1.23, v1 - .05);
        for (let k = 0; k < 7; k++) K.box(['#c0392b', '#2e86c1', '#f5b041', '#27ae60', '#8e44ad'][(k + i) % 5], du0 + .02, 1.23, v0 + .6 + k * .09, du0 + .24, 1.23 + .22 + (k % 3) * .03, v0 + .67 + k * .09);
        const cu = u0 < 1 ? .3 : 3.3;                                                                          // 笔记本电脑、台灯、杯子
        K.box('#2b2f36', cu - .17, .76, v0 + 1.1, cu + .17, .78, v0 + 1.35); K.box('#2b2f36', u0 < 1 ? cu + .15 : cu - .17, .78, v0 + 1.1, u0 < 1 ? cu + .17 : cu - .15, 1.0, v0 + 1.35);
        K.cyl('#f2f2f2', cu, .76, v0 + .7, .06, .02, 8); K.box('#f2f2f2', cu - .01, .78, v0 + .69, cu + .01, 1.1, v0 + .71); K.box('#fff4c2', cu - .08, 1.08, v0 + .62, cu + .08, 1.12, v0 + .8);
        K.cyl(['#e74c3c', '#3498db', '#f1c40f', '#1abc9c'][i], cu, .76, v0 + 1.6, .04, .1, 8);
        const ch = u0 < 1 ? .85 : 2.75; K.box('#3d4652', ch - .2, .45, v0 + .95, ch + .2, .5, v0 + 1.35); K.box('#3d4652', u0 < 1 ? ch + .17 : ch - .2, .5, v0 + .95, u0 < 1 ? ch + .2 : ch - .17, .95, v0 + 1.35);   // 椅子
        for (const [u, v] of [[ch - .17, v0 + .98], [ch + .17, v0 + .98], [ch - .17, v0 + 1.32], [ch + .17, v0 + 1.32]]) K.box('#8d949c', u - .015, 0, v - .015, u + .015, .45, v + .015);
        if (b.cur) {const cm = {k: 'cur' + i, m: new T.MeshStandardMaterial({color: b.cur, roughness: 1, transparent: true, opacity: .88, side: T.DoubleSide})};   // 床帘
          K.box(cm, ai - .01, 1.98, v0, ai + .01, 2.75, v1); K.box(cm, u0, 1.98, v1 - .01, u1, 2.75, v1 + .01); K.box(cm, u0, 2.73, v0, u1, 2.75, v1);}
      });
      // 衣柜、海报、日光灯、篮球
      for (const u0 of [0, 3.0]) {K.box('#e9e1d1', u0, 0, 5.0, u0 + .6, 2.3, 6.9); K.box('#b9ab92', u0 < 1 ? .6 : 2.99, .1, 5.94, u0 < 1 ? .61 : 3.0, 2.2, 5.96);}
      const poster = (txt, sub, bg) => texMat(cvTex(256, 360, (q, w, h) => {q.fillStyle = bg; q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; q.font = `bold 46px ${FONT}`; q.textAlign = 'center'; q.fillText(txt, w / 2, h / 2); q.font = `24px ${FONT}`; q.fillText(sub, w / 2, h / 2 + 48);}));
      K.plane(poster('自强不息', '止于至善', '#7a2e2a'), .02, 2.3, 4.0, .5, .7, Math.PI / 2);
      K.plane(poster('期末加油', '考的全会 · 蒙的全对', '#2d5a8a'), 3.58, 2.3, 4.0, .5, .7, -Math.PI / 2);
      K.plane(poster('芙蓉二', '312 室', '#3f6b56'), 2.82, 1.7, -.055, .35, .5, Math.PI);
      for (const v of [2.2, 4.8]) K.box({k: 'lamp', m: new T.MeshStandardMaterial({color: '#ffffff', emissive: '#fff6dd', emissiveIntensity: 1.2})}, 1.2, 2.94, v - .6, 2.4, 3.0, v + .6);
      K.cyl('#d87b2a', 1.8, 0, 6.3, .12, .24, 10);
      // 窗外：芙蓉湖（画在阳台外 5 米的一大块板上）
      const view = cvTex(1024, 512, (q, w, h) => {
        const sky = q.createLinearGradient(0, 0, 0, h * .55); sky.addColorStop(0, '#7fb6e6'); sky.addColorStop(1, '#d9ecf6'); q.fillStyle = sky; q.fillRect(0, 0, w, h);
        q.fillStyle = '#4e7d4b'; for (let i = 0; i < 40; i++) {q.beginPath(); q.arc(i * 28, h * .5, 30 + (i * 37 % 20), Math.PI, 0); q.fill();}
        q.fillStyle = '#e9e1d1'; q.fillRect(620, h * .3, 260, h * .17); q.fillStyle = '#d0703f'; q.beginPath(); q.moveTo(600, h * .3); q.lineTo(900, h * .3); q.lineTo(860, h * .22); q.lineTo(640, h * .22); q.fill();
        const lk = q.createLinearGradient(0, h * .52, 0, h); lk.addColorStop(0, '#6e9fa8'); lk.addColorStop(1, '#3f6f78'); q.fillStyle = lk; q.fillRect(0, h * .52, w, h * .48);
        q.strokeStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 30; i++) {const y = h * .56 + i * 7; q.beginPath(); q.moveTo((i * 97) % w, y); q.lineTo((i * 97) % w + 60, y); q.stroke();}
        for (const [x, y, s] of [[300, h * .7, 1], [420, h * .66, .8], [700, h * .76, 1.1]]) {q.fillStyle = '#16161a'; q.beginPath(); q.ellipse(x, y, 26 * s, 11 * s, 0, 0, 6.3); q.fill(); q.lineWidth = 6 * s; q.strokeStyle = '#16161a'; q.beginPath(); q.moveTo(x + 14 * s, y - 4); q.quadraticCurveTo(x + 30 * s, y - 30 * s, x + 20 * s, y - 40 * s); q.stroke(); q.fillStyle = '#c0392b'; q.fillRect(x + 14 * s, y - 44 * s, 10 * s, 5 * s);}
      });
      K.plane(texMat(view, true), 1.8, 1.8, 13.4, 22, 11, Math.PI);
      for(const {u0,v0,c} of BEDS){
        for(let j=0;j<6;j++)K.box('#e1e8e6',u0+.06,1.861,v0+.61+.213*j,u0+.89,1.865,v0+.64+.213*j);
        K.box(c,u0+.14,1.81,v0+.195,u0+.86,1.913,v0+.235);
        const x=u0+.35;
        K.cyl('#d79563',x,.76,v0+.63,.069,.122);
        for(let j=0;j<5;j++)K.cyl('#54985a',x+.039*Math.sin(j),.877,v0+.63+.034*Math.cos(j),.027,.082+j*.019,6,.007);
      }
      K.done(g);
      fan = new T.Group(); fan.position.set(1.8, 2.75, 3.55); const fm = new T.MeshStandardMaterial({color: '#e8e8e8'}); fm.userData.toy = true;
      fan.add(new T.Mesh(new T.CylinderGeometry(.1, .12, .12, 10), fm)); const rod = new T.Mesh(new T.CylinderGeometry(.02, .02, .25, 6), fm); rod.position.y = .18; fan.add(rod);
      for (let k = 0; k < 3; k++) {const bl = new T.Mesh(new T.BoxGeometry(.62, .015, .12), fm); bl.position.set(Math.cos(k * 2.094) * .38, -.02, Math.sin(k * 2.094) * .38); bl.rotation.y = -k * 2.094; fan.add(bl);}
      g.add(fan);
      makeFolk(T).crowd(g, [{x: .82, y: 0, z: .8 + 1.15, ry: -Math.PI / 2, v: 3}, {x: .82, y: 0, z: 2.9 + 1.15, ry: -Math.PI / 2, v: 10}], 'sit');   // 两个室友坐在书桌前
      g.add(new T.AmbientLight('#fff4e2', .5)); const pl = new T.PointLight('#fff2da', 5, 0, 2); pl.position.set(1.8, 2.7, 3.5); g.add(pl);
      const pl2 = new T.PointLight('#dceeff', 3, 0, 2); pl2.position.set(1.8, 2.4, 7.8); g.add(pl2);
    },
    onEnter() {const L = ['室友：「晚上一起去南光吃沙茶面？」', '室友：「谁的外卖？放门口了啊。」', '室友：「明天早八，我先睡了。」', '室友：「阳台上那件红衣服谁的？要下雨了。」'];
      toast(`${dorm.bname} · 312 室`, L[Math.floor(Math.random() * L.length)] + ' · 4 号床是你的');},
  });
  dorm.acts = [
    {u: [2.4, 3.5], v: [-.5, .9], t: '下楼', s: '回到楼门口', go: () => dorm.leave()},
    {u: [1.6, 2.65], v: [2.85, 3.6], t: '爬上 4 号床午睡', s: '睡一个半小时 · 回体力', go: () => {
      const r = ctx.game?.consume ? ctx.game.consume({n: '宿舍午睡', where: '芙蓉宿舍', mins: 90, st: 35, cd: 240}) : {ok: true};
      toast(r.ok ? '午睡了一个半小时' : '宿舍', r.ok ? '醒来听见楼下有人在抱吉他 · 体力回来了' : (r.msg || '刚睡过，还不困'));}},
    {u: [1.8, 2.65], v: [3.6, 4.95], t: '在 4 号床的书桌前学习', s: '待一小时', go: () => {
      const r = ctx.game?.consume ? ctx.game.consume({n: '宿舍自习', where: '芙蓉宿舍', mins: 60, cd: 30}) : {ok: true};
      const T2 = ['把高数作业写完了', '背了两个单元的单词', '整理完这周的课堂笔记', '给家里打了个视频电话'];
      toast(r.ok ? '在宿舍学了一小时' : '宿舍', r.ok ? T2[Math.floor(Math.random() * T2.length)] : (r.msg || '歇一会儿再来'));}},
    {u: [.6, 3.0], v: [7.15, 8.4], t: '在阳台看芙蓉湖', s: '', go: () => {
      const n = ctx.xmuSwans?.swans?.length || 7; toast('阳台', `芙蓉湖上 ${n} 只黑天鹅慢慢游 · 对岸的嘉庚楼群红瓦一片`);}},
  ];

  // ================= 阶梯教室 =================
  // u 0～18（宽）、v 0～20（深，黑板在 v = 0）；讲台 v 0～2.6 高 0.3；第 i 排（0～9）从 v = 5 + 1.4 i 起，高 0.36 (i + 1)；后门在最后面的平台
  const ROW0 = 5, RP = 1.4, RH = .36, NR = 10, BLK = [[1.2, 8.2], [9.8, 16.8]];
  const rowOf = v => Math.floor((v - ROW0) / RP);
  const lecFloor = (u, v) => {if (u < -.3 || u > 18.3 || v < -.3 || v > 20.3) return null; if (v < 2.6) return .3; if (v < ROW0) return 0; return Math.min(NR, rowOf(v) + 1) * RH;};
  const jc = B.jg_c;
  const lecPt = [488, 385];                  // 同一片草地，宿舍南边
  const lecSolids = [[-1, -1, 19, .9, 1.4], [7.6, .6, 10.4, 1.4]];                         // 黑板下的粉笔槽一带、讲桌
  for (let i = 0; i < NR; i++) for (const [a, b] of BLK) lecSolids.push([a, ROW0 + i * RP + .05, b, ROW0 + i * RP + RP - .05]);
  const SEATS = [];
  for (let i = 0; i < NR; i++) for (const [a, b] of BLK) for (let k = 0; k < 10; k++) SEATS.push({r: i, u: a + .35 + k * .7, v: ROW0 + i * RP + 1.0, y: (i + 1) * RH});
  let quiz = null, best = +(localStorage.getItem('xmu_quiz_best') || 0);
  const lec = pocket({
    id: 'lec', W: 18, D: 20, H: 7.4, pad: .25, O: lecPt, spawn: [15.8, 19.3, Math.PI],
    floor: lecFloor, solids: lecSolids,
    build(g) {
      const K = Kit(), WALL = '#efe9dc', WOOD = '#9a6c44', SEAT = '#2f5d8a';
      K.box('#cfc6b4', -.2, -.1, -.2, 18.2, 0, 5);
      for (let i = 0; i <= NR; i++) {const v0 = ROW0 + i * RP, v1 = i === NR ? 20.2 : v0 + RP; K.box(i % 2 ? '#c4bba8' : '#cbc2af', -.2, 0, v0, 18.2, (i + 1) * RH, v1);}
      K.box('#b59c78', -.2, 0, -.2, 18.2, .3, 2.6);                                                        // 讲台
      K.box('#f7f5ef', -.2, 7.2, -.2, 18.2, 7.4, 20.2);
      K.box(WALL, -.4, 0, -.2, -.2, 7.4, 20.2); K.box(WALL, 18.2, 0, -.2, 18.4, 7.4, 20.2); K.box(WALL, -.4, 0, -.4, 18.4, 7.4, -.2);
      K.box(WALL, -.4, 0, 20.2, 15.0, 7.4, 20.4); K.box(WALL, 16.6, 0, 20.2, 18.4, 7.4, 20.4); K.box(WALL, 15.0, NR * RH + 2.2, 20.2, 16.6, 7.4, 20.4);
      K.box('#7a4e30', 15.0, NR * RH, 20.25, 15.8, NR * RH + 2.2, 20.35);                                   // 后门（半开）
      // 东墙一排高窗（窗外画着嘉庚楼群）
      const out = texMat(cvTex(512, 256, (q, w, h) => {const s = q.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#86bde8'); s.addColorStop(1, '#e3f0f6'); q.fillStyle = s; q.fillRect(0, 0, w, h);
        q.fillStyle = '#5a8a55'; for (let i = 0; i < 20; i++) {q.beginPath(); q.arc(i * 28, h * .9, 26, Math.PI, 0); q.fill();}
        q.fillStyle = '#ece6da'; q.fillRect(140, h * .35, 220, h * .5); q.fillStyle = '#c8663a'; q.beginPath(); q.moveTo(120, h * .36); q.lineTo(380, h * .36); q.lineTo(330, h * .2); q.lineTo(170, h * .2); q.fill();
        q.fillStyle = '#39505c'; for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) q.fillRect(152 + c * 23, h * .42 + r * 22, 12, 14);}), true);
      for (let k = 0; k < 4; k++) {const v = 4 + k * 4.2; K.plane(out, 18.19, 4.6, v + 1.2, 2.6, 2.4, -Math.PI / 2); K.box('#ffffff', 18.1, 3.3, v - .1, 18.2, 3.4, v + 2.5); K.box('#ffffff', 18.1, 5.8, v - .1, 18.2, 5.9, v + 2.5);}
      // 黑板、投影幕、讲桌、粉笔槽
      const board = cvTex(1600, 400, (q, w, h) => {q.fillStyle = '#2f4a3c'; q.fillRect(0, 0, w, h); q.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 60; i++) q.fillRect(Math.random() * w, Math.random() * h, 120, 2);
        q.fillStyle = '#f2f0e6'; q.font = `bold 64px ${FONT}`; q.fillText('中国近代建筑 · 第 3 讲', 70, 100); q.font = `44px ${FONT}`;
        q.fillText('嘉庚风格：西式屋身 + 闽南屋顶（「穿西装、戴斗笠」）', 70, 190); q.fillText('材料：花岗岩、红砖、橙红瓦 —— 就地取材', 70, 260);
        q.fillStyle = '#f5d76e'; q.fillText('课堂小测：5 题，答对 4 题平时分 +5', 70, 340);});
      K.plane(texMat(board), 9, 2.4, -.18, 12, 3, 0); K.box('#5b4632', 2.9, .85, -.2, 15.1, .95, -.05);
      K.plane(texMat(cvTex(64, 64, (q) => {q.fillStyle = '#f4f4f4'; q.fillRect(0, 0, 64, 64);}), true), 16.4, 4.6, -.17, 2.6, 2.0, 0);
      K.box(WOOD, 7.8, .3, .8, 10.2, 1.45, 1.3); K.box('#2b2f36', 8.6, 1.45, .9, 9.0, 1.47, 1.2);
      // 座位：每排两块，每块 10 个翻板椅 + 一条长桌板
      for (let i = 0; i < NR; i++) {const y = (i + 1) * RH, v0 = ROW0 + i * RP;
        for (const [a, b] of BLK) {K.box(WOOD, a, y + .72, v0 + .1, b, y + .76, v0 + .5); K.box('#7a5636', a, y + .3, v0 + .45, b, y + .72, v0 + .5);
          for (let k = 0; k < 10; k++) {const u = a + .35 + k * .7; K.box(SEAT, u - .24, y + .42, v0 + .8, u + .24, y + .48, v0 + 1.2); K.box(SEAT, u - .24, y + .48, v0 + 1.18, u + .24, y + .95, v0 + 1.24);}}}
      for(let row=0;row<NR;row++)for(const [a] of BLK)for(let j=0;j<10;j++){
        if((row+j)%3===0)continue;
        const u=a+.34+j*.7,y=(row+1)*RH+.762,z=ROW0+row*RP+.28;
        K.box('#f9eed9',u-.16,y,z-.12,u+.16,y+.018,z+.12);
        K.box('#405f77',u-.004,y+.018,z-.12,u+.004,y+.02,z+.12);
        K.cyl('#6ca395',u+.227,y,z,.038,.18);
      }
      // 老师（讲台上）
      makeFolk(T).crowd(g,[{x:6.6,y:.31,z:1.6,v:4}]);
      for (let k = 0; k < 3; k++) K.box({k: 'llamp', m: new T.MeshStandardMaterial({color: '#ffffff', emissive: '#fff6dd', emissiveIntensity: 1.2})}, 2 + k * 5.5, 7.1, 6, 4 + k * 5.5, 7.2, 16);
      K.done(g);
      // 来上课的同学：200 个座位坐了七十来个（Q 版小人，坐姿朝 +z，转过来面朝黑板）
      const sits = []; SEATS.forEach((s, i) => {if ((i * 37 + 11) % 17 < 6) sits.push({x: s.u, y: s.y, z: s.v - .05, ry: Math.PI, v: i % 16});});
      makeFolk(T).crowd(g, sits, 'sit');
      g.add(new T.AmbientLight('#fff6e8', 1.0));
      for (const [u, v] of [[4.5, 6], [13.5, 6], [4.5, 15], [13.5, 15]]) {const p = new T.PointLight('#fff4e0', 22, 0, 2); p.position.set(u, 6.6, v); g.add(p);}
    },
    onEnter() {toast('嘉庚三 · 阶梯教室', `走道上按 F 入座上课 · 课堂小测最好成绩 ${best}/5`);},
  });
  const nearSeat = (u, v) => {const r = rowOf(v); if (r < 0 || r >= NR) return -1; let bi = -1, bd = 9; SEATS.forEach((s, i) => {if (s.r !== r) return; const d = Math.abs(s.u - u); if (d < bd) {bd = d; bi = i;}}); return bi;};
  function startQuiz() {
    const r = ctx.game?.consume ? ctx.game.consume({n: '阶梯教室上课', where: '嘉庚三', mins: 45, cd: 60}) : {ok: true};
    if (!r.ok) {toast('阶梯教室', r.msg || '这节课刚上完，下课歇一会儿'); return;}
    const qs = QUIZ.slice().sort(() => Math.random() - .5).slice(0, 5);
    quiz = {qs, i: 0, ok: 0, t: 12, lock: 0};
    const render = () => {const q = quiz.qs[quiz.i];
      openModal(`<div style="opacity:.7;font-size:13px">课堂小测 · 第 ${quiz.i + 1}/5 题 · 已答对 ${quiz.ok}</div><div style="font-size:19px;margin:8px 0 10px">${q[0]}</div>${q[1].map((a, i) => btn(i, a)).join('')}<div style="height:5px;background:#444;border-radius:3px;margin-top:10px"><div id="xq_bar" style="height:5px;width:100%;background:#f5b041;border-radius:3px"></div></div>`,
        {pick, close: () => {if (quiz && quiz.i < 5) {toast('阶梯教室', '提前交卷了'); quiz = null;}}});};
    function pick(k) {if (!quiz || quiz.lock > 0) return; const q = quiz.qs[quiz.i], good = k === q[2]; if (good) quiz.ok++;
      const bs = box.querySelectorAll('button[data-i]'); bs.forEach((b, i) => {b.style.background = i === q[2] ? '#2e8b57' : i === k ? '#b03a2e' : '#3a414c';});
      quiz.lock = .9; quiz.after = () => {quiz.i++; if (quiz.i >= 5) finish(); else {quiz.t = 12; render();}};}
    function finish() {const n = quiz.ok; quiz = null; closeModal();
      if (n > best) {best = n; localStorage.setItem('xmu_quiz_best', String(n));}
      toast(n >= 4 ? `答对 ${n}/5 · 老师点名表扬` : `答对 ${n}/5`, n >= 4 ? '平时分 +5 · 下课铃响了' : n >= 2 ? '还行 · 回去把校史再翻翻' : '上课别走神 · 下课铃响了');}
    quiz.render = render; quiz.pick = pick; render();
  }
  lec.acts = [{u: [14.6, 17.2], v: [19.0, 20.2], t: '从后门出去', s: '回到嘉庚三门口', go: () => lec.leave()}];

  // ================= 南光餐厅：打饭 =================
  function openMenu() {
    openModal(`<div style="font-size:18px;margin-bottom:6px">南光餐厅 · 今日窗口</div><div style="opacity:.7;font-size:13px;margin-bottom:6px">按 1～4 打饭，Esc 走开</div>${MENU.map((d, i) => btn(i, d.n, `¥${d.p} · 体力 +${d.st}`)).join('')}`, {fClose: true, pick: k => {
      const d = MENU[k]; if (!d) return; closeModal();
      const r = ctx.game?.consume ? ctx.game.consume({n: d.n, p: d.p, st: d.st, kind: 'food', id: d.id, d: d.d, where: '南光餐厅', mins: 20, key: 'xmu_canteen', cd: 20}) : {ok: true, gain: d.st};
      toast(r.ok ? `吃了一份${d.n}` : '南光餐厅', r.ok ? `${d.d} · ${r.gain === 0 ? '体力本来就是满的' : '体力 +' + (r.gain ?? d.st)}` : (r.msg || '刚吃过，等会儿再来'));}});
  }

  // ================= 门口：进出 =================
  const DOORS = [];
  const {meal,read}=addStudy(ctx,pocket,openMenu);
  const school=secondaryStudy(ctx,pocket,i=>{
    if(i===0){
      const questions=[['哪一个地标靠近厦大白城？',['演武大桥','海沧大桥'],0],['厦门岛西南面隔海相望的是？',['大嶝岛','鼓浪屿'],1],['雨林世界和多肉植物区在哪里？',['海湾公园','园林植物园'],1]];
      let n=0,score=0;
      const ask=()=>{
        const [question,choices,right]=questions[n];
        openModal('<b>地理随堂测　'+(n+1)+' / 3</b><p>'+question+'</p>'+choices.map((v,j)=>btn(j,v,'')).join(''),{fClose:true,pick:j=>{
          if(j<0||j>=choices.length)return;
          if(j===right)score++;closeModal();
          if(++n<questions.length)ask();
          else {ctx.atlas?.save('quiz',Math.max(score,ctx.atlas?.state.quiz||0));toast('地理测验　'+score+' / 3','演武大桥 · 鼓浪屿 · 园林植物园');}
        }});
      };ask();return;
    }
    if(i===1){
      openModal('<b>一中食堂</b>'+MENU.map((d,j)=>btn(j,d.n,'¥'+d.p+' · 体力 +'+d.st)).join(''),{fClose:true,pick:j=>{
        const d=MENU[j];if(!d)return;closeModal();
        const r=ctx.game?.consume?.({n:d.n,p:d.p,st:d.st,kind:'food',id:d.id,where:'一中食堂',mins:20,key:'yz_lunch',cd:20})||{ok:true};
        toast('一中食堂',r.ok?'吃了一份'+d.n:r.msg||'稍后再来');
      }});return;
    }
    const n=i===2?'图书室自习':'公寓午休',r=ctx.game?.consume?.({n,where:'厦门一中',mins:i===2?60:30,st:i===2?0:16,key:'yz_'+i,cd:60})||{ok:true};
    toast(n,r.ok?(i===2?'读完一章地理课本':'午休了半小时'):r.msg||'稍后再来');
  });
  campusEdge(ctx);
  if(B.lib_main?.door){
    const [x,z]=B.lib_main.door;
    DOORS.push({x,z,r:4.5,t:'进图书馆',s:'地方文献阅览室 · 自习',go:()=>read.enter({x,z,yaw:B.lib_main.face})});
  }
  for (const k of ['fr_1', 'fr_2', 'fr_3', 'fr_4']) if (B[k]?.door) {const b = B[k], name = {fr_1: '芙蓉一', fr_2: '芙蓉二', fr_3: '芙蓉三', fr_4: '芙蓉四'}[k];
    DOORS.push({x: b.door[0], z: b.door[1], r: 3.2, t: `进${name}宿舍`, s: '上楼去 312 室（四人间）', go: () => {dorm.bname = name; const [x, z] = b.door; dorm.enter({x, z, yaw: b.face});}});}
  if (jc) for (const sx of [-1, 1]) {const [x, z] = toW(jc, sx * 31.5, 0); DOORS.push({x, z, r: 3.2, t: '进嘉庚三阶梯教室', s: '上课答题小游戏', go: () => lec.enter({x, z, yaw: jc.face + sx * Math.PI / 2})});}
  if (B.ng_canteen?.door) {const [x, z] = B.ng_canteen.door; DOORS.push({x, z, r: 4.0, t: '进南光餐厅打饭', s: '沙茶面 · 海蛎煎 · 卤肉饭 · 花生汤', go: ()=>meal.enter({x,z,yaw:B.ng_canteen.face})});}

  let cur = null, uiT = 0;
  pr.style.pointerEvents='auto';pr.style.cursor='pointer';
  pr.onclick=()=>{if(walkMode()&&!modal){if(lec.seat)window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF'}));else cur?.go();}};
  (ctx.fTake??=[]).push(()=>!!(walkMode()&&(cur||modal||lec.seat)));
  addEventListener('keydown', e => {
    if (e.code !== 'KeyF' || e.repeat || modal || !walkMode() || !ctx.__P) return;
    if (lec.seat) {e.stopImmediatePropagation(); e.preventDefault(); const s = SEATS[lec.seat.i], P = ctx.__P, au = s.u < 9 ? (s.u < 4.7 ? .7 : 9) : (s.u > 13.3 ? 17.3 : 9);
      lec.seat = null; P.x = lecPt[0] + au; P.z = lecPt[1] + s.v; P.y = lec.Y0 + s.y; P.vy = 0; show(''); return;}
    if (!cur) return; e.stopImmediatePropagation(); e.preventDefault(); cur.go();
  });
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    const P = ctx.__P; if (!P) return;
    if (quiz && quiz.lock > 0) {quiz.lock -= dt; if (quiz.lock <= 0) quiz.after();}
    else if (quiz && modal) {quiz.t -= dt; const bar = box.querySelector('#xq_bar'); if (bar) bar.style.width = Math.max(0, quiz.t / 12 * 100) + '%'; if (quiz.t <= 0) quiz.pick(-1);}
    for (const R of rooms) {
      const [u, v] = R.toL(P.x, P.z), on = R.grp && u > -1 && u < R.W + 1 && v > -1 && v < R.D + 1 && P.y > R.Y0 - 2 && P.y < R.Y0 + R.H + 1;
      if (R.grp && R.grp.visible !== on) R.grp.visible = on;
      R.inside = !!on;
    }
    if (dorm.inside && fan) fan.rotation.y += dt * 6;
    if (lec.seat) {const s = SEATS[lec.seat.i]; P.x = lecPt[0] + s.u; P.z = lecPt[1] + s.v; P.y = lec.Y0 + s.y; P.vy = 0;}
    uiT -= dt; if (uiT > 0) return; uiT = .12;
    cur = null; if (!walkMode() || modal) {show(''); return;}
    if (lec.seat) {cur = null; show('起身', quiz ? '' : '回到走道'); return;}
    for (const R of rooms) if (R.inside) {const [u, v] = R.toL(P.x, P.z);
      for (const a of R.acts || []) if (u > a.u[0] && u < a.u[1] && v > a.v[0] && v < a.v[1]) {cur = a; show(a.t, a.s); return;}
      if (R === lec) {const r = rowOf(v); const aisle = !BLK.some(([a, b]) => u > a && u < b);
        if (aisle && r >= 0 && r < NR) {const i = nearSeat(u, v); if (i >= 0) {cur = {go: () => {lec.seat = {i}; P.yaw = Math.PI; P.pitch = -.08; startQuiz();}}; show('入座上课', `第 ${r + 1} 排 · 课堂小测 5 题`); return;}}}
      show(''); return;}
    for (const d of DOORS) if (Math.hypot(P.x - d.x, P.z - d.z) < d.r) {cur = d; show(d.t, d.s); return;}
    show('');
  });
  ctx.learning={inside:()=>rooms.find(r=>r.inside)?.id};
  ctx.xmuRooms = {school,dorm, lec, meal, read, DOORS, openMenu, startQuiz, SEATS};
}

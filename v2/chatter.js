// ---------- 路人闲聊（玩法设计 2026-12-04，总策划派；外包文案 v2/data/content/chatter.json，170 条）----------
// 玩家步行走近 Q 版路人（6 米内）时，隔 20~30 秒挑一个没说过话的人，在他头顶冒一句气泡，3.5 秒收起。
// 文案按玩家所在片区选：地铁（车厢、站台）> 轮渡（码头、船上）> 鼓浪屿 > 厦大 > 环岛路 > 中山路一带；游戏时间 20:00~05:00 混入 night，其余时间混入 any；rain 等有天气再用。
// 说话的人：街上的行人 ctx.peds（street.js，只在玩家 220 米内生成）+ toyfolk.js 摆的小人（地铁站台、商场、邮轮码头……，按实例化网格的包围球先筛附近的）。
// 开车、打工 C 模式 / 功夫茶 / 沙狐球（body.xscene）、拍照模式、弹窗暂停（xmUI.held）时不出。
// 性能：每 0.5 秒查一次附近的人；平时每帧只更新正在说话那一个的气泡位置。
import {makeFolk} from './toyfolk.js?v=1012';

// 话题跟着沿岸行走的人。相隔一条街的住户与游客仍可保留自己的台词。
const local={
  yellow:['看看海浪那边','栏杆下有只小螃蟹','沿岸走能看到白鹭','再走走就到沙滩啦'],
  guanyin:['从中间巷子去看海','去看那座沙堡吧','骑楼下等你','沙滩那边有只白海豚'],
  wharf:['这条巷子通大学路','贴着栈道拍船好看','等一等，船在晃呢','对岸就是艺术西区'],
  art:['去彩虹墙拍一张吧','我挑了张海报','这几个杯子是手捏的','老厂房现在真热闹'],
  doves:['小声点，别惊着它们','那只灰鸽刚飞上屋顶','白鸽在草丛里找种子','往湖边走能看到白鹭女神'],
  huli:['院子里停着一艘船','从兴隆路过来的','这座楼有些年头了','这边能看见老船']
};
const night={
  yellow:['今晚的海风很舒服','星星落到脚下啦'],
  guanyin:['沿着廊灯往前走','傍晚的海最好看'],
  wharf:['暖灯映在水里了','这儿能拍到双子塔'],
  art:['看，夜市的灯亮了','舞台的灯也亮了','旧厂房夜里真好看']
};
function strollLine(id,dark,pick){
  const key=id>=10&&id<=12?'yellow':id>=20&&id<=25?'guanyin':
    id>=30&&id<=32?'wharf':id>=33&&id<=35?'art':id===36?'huli':id===37?'doves':null;
  if(!key)return '';
  return pick(dark&&night[key]&&Math.random()<.53?night[key]:local[key]);
}

export async function makeChatter(ctx) {
  const {THREE, scene} = ctx;
  const TX = await fetch('./data/content/chatter.json?v=1012').then(r => r.json()).catch(() => null);
  if (!TX) return null;
  const pick = a => a && a.length ? a[Math.floor(Math.random() * a.length)] : '';

  // ---- 片区 ----
  function area(P) {
    const MR = ctx.metroRide; if ((MR && MR.R && MR.R.aboard) || P.y < ctx.ground(P.x, P.z) - 4) return 'metro';   // 车厢里、或在地下（站厅、站台）
    const F = ctx._ferry; if (F && (F.ride || (F.FST || []).some(s => Math.hypot(P.x - s.c[0], P.z - s.c[1]) < 70))) return 'ferry';
    const w = ctx.whereAmI ? ctx.whereAmI(P.x, P.z) : '';
    if (/鼓浪屿/.test(w)) return 'gulangyu';
    if (/厦门大学|厦大|南普陀|白城/.test(w)) return 'xmu';
    if (/环岛|曾厝垵|黄厝|演武|椰风寨|胡里山/.test(w)) return 'huandao';
    if (/中山路|局口|大中路|镇邦|大同路|开禾|八市|思明南路|思明北路/.test(w)) return 'zhongshan';
    return null;
  }
  const isNight = () => {const G = ctx.game; if (!G || !G.clock) return false; const m = ((G.clock() % 1440) + 1440) % 1440; return m >= 1200 || m < 300;};
  function line(P) {
    const a = area(P), tm = isNight() ? 'night' : 'any';
    return a && Math.random() < .65 ? pick(TX[a]) || pick(TX[tm]) : pick(TX[tm]) || pick(TX.any);
  }

  // ---- 气泡（和打工客人那套一样：奶白圆角 + 小尖角，字长了缩小）----
  const W_ = 384, H_ = 96, [cv, q] = ctx.cv(W_, H_), tex = ctx.ctex(cv, false), mat = new THREE.SpriteMaterial({map: tex, transparent: true, depthTest: false});
  mat.userData.toy = true;
  const bub = new THREE.Sprite(mat); bub.scale.set(1.7, .425, 1); bub.renderOrder = 6; bub.visible = false; bub.name = 'chatter_bubble';
  function draw(t) {q.clearRect(0, 0, W_, H_);
    let fs = 30; q.font = `bold ${fs}px "Microsoft YaHei",sans-serif`; while (q.measureText(t).width > W_ - 36 && fs > 16) {fs -= 2; q.font = `bold ${fs}px "Microsoft YaHei",sans-serif`;}
    const w = Math.min(W_ - 8, q.measureText(t).width + 36), x0 = (W_ - w) / 2; q.fillStyle = 'rgba(255,253,245,.96)'; q.beginPath(); q.roundRect ? q.roundRect(x0, 4, w, 70, 20) : q.rect(x0, 4, w, 70); q.fill();
    q.beginPath(); q.moveTo(W_ / 2 - 10, 74); q.lineTo(W_ / 2 + 10, 74); q.lineTo(W_ / 2, 90); q.fill(); q.fillStyle = '#3a2a20'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(t, W_ / 2, 40); tex.needsUpdate = true;}

  // ---- toyfolk 的小人：已经摆好的从场景里找一次，以后新摆的包一层登记 ----
  const FOLK = new Set();
  scene.traverse(o => {if (o.isInstancedMesh && o.userData.folkL) FOLK.add(o);});
  {const FK = makeFolk(THREE), crowd0 = FK.crowd; if (!FK._chat) {FK._chat = true; FK.crowd = (...a) => {const r = crowd0(...a); for (const im of r.ims) FOLK.add(im); return r;};}}
  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), c3 = new THREE.Vector3();
  const shown = o => {for (let p = o; p; p = p.parent) {if (!p.visible) return false; if (p === scene) return true;} return false;};   // 摘下来的、被 indoor.js 藏起来的不算

  // ---- 找附近的人 ----
  const said = new WeakSet(), saidF = new Set();   // 说过话的：街上行人按对象记，小人按「网格 + 编号」记
  function nearby(P) {
    const out = [];
    for (const p of ctx.peds || []) {if (said.has(p)) continue; const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < 6 && d > .8) out.push({d, ped: p});}
    for (const im of FOLK) {
      if (!im.parent) {FOLK.delete(im); continue;}
      if (!im.boundingSphere) im.computeBoundingSphere();
      c3.copy(im.boundingSphere.center).applyMatrix4(im.matrixWorld); if (Math.hypot(c3.x - P.x, c3.z - P.z) > im.boundingSphere.radius + 8 || Math.abs(c3.y - P.y) > 12) continue;
      if (!shown(im)) continue;
      for (let k = 0; k < im.count; k++) {const key = im.uuid + ':' + k; if (saidF.has(key)) continue;
        im.getMatrixAt(k, m4); v3.setFromMatrixPosition(m4).applyMatrix4(im.matrixWorld); const d = Math.hypot(v3.x - P.x, v3.z - P.z);
        if (d < 6 && d > .8 && Math.abs(v3.y - P.y) < 2.5) out.push({d, im, k, key});}
    }
    return out;
  }
  // 说话那个人头顶在哪（每帧跟着走）：街上行人、站着的小人头顶约 1.65 米，坐着的约 1.45 米；气泡中心再高 0.3 米，小尖角正好落在头顶上
  function headAt(s, P) {
    if (s.ped) {const p = s.ped, pp = p.p; const y = pp.ys ? P.y : pp.y !== undefined ? pp.y : Math.max(ctx.ground(p.x, p.z), .5) + .15; return v3.set(p.x, y + 1.95 * (p.sc || 1), p.z);}
    s.im.getMatrixAt(s.k, m4); v3.setFromMatrixPosition(m4).applyMatrix4(s.im.matrixWorld); return v3.set(v3.x, v3.y + (s.im.userData.folkL && s.im.userData.folkL.sit ? 1.75 : 1.95), v3.z);
  }

  // ---- 节奏 ----
  let cur = null, curT = 0, wait = 8 + Math.random() * 6, look = 0;
  const quiet = () => !(ctx.getMode && ctx.getMode() === 'walk') || document.body.classList.contains('xscene') || (ctx.photo && ctx.photo.on) || (window.xmUI && xmUI.held && xmUI.held());
  function stop() {cur = null; bub.visible = false; if (bub.parent) bub.parent.remove(bub);}
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt || 0, .2); const P = ctx.__P; if (!P) return;
    if (quiet()) {if (cur) stop(); return;}
    if (cur) {curT -= dt; if (curT <= 0 || (cur.ped && !(ctx.peds || []).includes(cur.ped)) || (cur.im && !cur.im.parent)) {stop(); return;}
      const h = headAt(cur, P); if (Math.hypot(h.x - P.x, h.z - P.z) > 14) {stop(); return;} bub.position.copy(h); if (bub.parent !== scene) scene.add(bub); return;}
    wait -= dt; if (wait > 0) return;
    look -= dt; if (look > 0) return; look = .5;
    const c = nearby(P); if (!c.length) return;
    c.sort((a, b) => a.d - b.d); const s = c[Math.floor(Math.random() * Math.min(3, c.length))];   // 最近的两三个里随便一个
    const t = strollLine(s.ped?.p?.promenade,isNight(),pick)||line(P); if (!t) return;
    if (s.ped) said.add(s.ped); else {saidF.add(s.key); if (saidF.size > 400) saidF.clear();}
    s.line=t;cur = s; curT = 3.5; wait = 20 + Math.random() * 10; draw(t); bub.visible = true; bub.position.copy(headAt(s, P)); scene.add(bub);
  });
  return ctx.chatter = {area: () => ctx.__P && area(ctx.__P), say: () => {wait = 0; look = 0;}, get cur() {return cur;}};
}

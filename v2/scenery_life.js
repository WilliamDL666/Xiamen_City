import {northView} from './northview.js?v=965';
import {kaihe} from './kaihe.js?v=965';
import {pigeonLawn} from './pigeon_lawn.js?v=965';
import {pearlTower} from './pearl_tower.js?v=965';
import {huliMemorial} from './huli_memorial.js?v=965';
import {artWorks} from './port_works.js?v=965';
import {guanyin} from './guanyin.js?v=965';
import {huangcuo} from './huangcuo.js?v=965';
import {shoreline} from './tide_bank.js?v=965';
// ---------- 景色第 6 项（地编 2026-12-11）：帆船、渔船补点、筼筜湖白鹭、树随风摇 ----------
// 已经有的不重复做：海上世界 / 鹭江的渔船和游艇（boats.js）、三处海面的海鸥白鹭和海豚（wildlife.js），都是生图建模 12-05 做的。
// 这里补：
//   · 帆船：海上几片海域各一艘帆船（Tripo 模型 veh_sailboat，6 米），沿椭圆航线慢慢走，顺风侧倾、随浪起伏；
//     航线上每个点先验一遍是不是海（ctx.ground < -2），不是海的整条不要。暴雨、夜里收回去（不画）。
//   · 渔船：环岛路外海、鼓浪屿南边再下锚几艘闽南渔船（veh_fishing_boat），随浪晃。
//   · 白鹭：筼筜湖（厦门市鸟，湖心白鹭洲）上空两小群白鹭绕圈，扇几下滑一段（模型借 wildlife.glb 的 egret）；夜里、下雨不出来；离镜头 1.2 公里外整群不画不算。
//   · 树随风摇：城市里的树冠（city.js 的 leafMat / farLeafMat / palmLeaf，按颜色认）在顶点着色器里按高度摆动，越高摆得越多；
//     风力跟天气走：晴 0.35、多云 0.5、阴 0.65、小雨 0.9、暴雨 2.2。只动树冠顶点（影子不跟着摇，看不出来）。
// 对外：ctx.sceneryLife = {sails, fishers, egrets, wind()}
import {loadVeh} from './tripo_veh.js?v=965';

export async function makeSceneryLife(ctx) {
  shoreline(ctx);
  northView(ctx);
  kaihe(ctx);
  huangcuo(ctx);
  guanyin(ctx);
  pigeonLawn(ctx);
  pearlTower(ctx);
  huliMemorial(ctx);
  artWorks(ctx);
  const {THREE, scene} = ctx;
  const root = new THREE.Group(); root.name = 'scenery_life'; root.userData.noFarCull = true; scene.add(root);
  const isSea = (x, z) => {try {return ctx.ground(x, z) < -2;} catch (e) {return false;}};
  let night = false; (ctx.onTod = ctx.onTod || []).push(t => {night = (t.night || 0) > .5;});
  const wx = () => ctx.weather ? ctx.weather.rawParams() : {rain: 0, cover: 0};
  const U = {wind: {value: .35}, t: {value: 0}};

  // ---------------- 树随风摇 ----------------
  const LEAF_C = new Set(['3a962a', '4fae32']);
  function sway(m) {
    if (m.userData.sway || !m.isMeshStandardMaterial || m.map) return; m.userData.sway = true;
    const ob = m.onBeforeCompile, k0 = m.customProgramCacheKey;
    m.onBeforeCompile = function (s, r) {ob && ob.call(this, s, r);
      if (!s.vertexShader.includes('#include <begin_vertex>')) return;
      s.uniforms.uSwW = U.wind; s.uniforms.uSwT = U.t;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uSwW,uSwT;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
{vec3 ip=vec3(0.);
#ifdef USE_INSTANCING
ip=instanceMatrix[3].xyz;
#endif
 float hh=max(transformed.y-2.5,0.),ph=uSwT*1.6+ip.x*.071+ip.z*.053;   /* 地编 景色第 6 项：树冠随风摆，越高摆得越多，每棵相位不同 */
 vec2 sw=vec2(sin(ph)*.65+sin(ph*2.3+1.3)*.25+.4,cos(ph*.8+.7)*.35)*hh*hh*.0045*uSwW;transformed.xz+=sw;}`);};
    m.customProgramCacheKey = function () {return (k0 ? k0.call(this) : '') + '_sway';};
    m.needsUpdate = true;
  }
  const swayScan = () => scene.traverse(o => {if (o.isInstancedMesh && o.material && !Array.isArray(o.material) && o.material.color && LEAF_C.has(o.material.color.getHexString())) sway(o.material);});
  let scanT = 0, scanN = 0;

  // ---------------- 船 ----------------
  const sails = [], fishers = [];
  async function boat(id, len) {const m = await loadVeh(ctx, id).catch(() => null); if (!m) return null; const g = new THREE.Group(); g.add(m); m.position.y = -len * .04; root.add(g); return g;}
  // 帆船航线：椭圆（中心、长短半轴、朝向），每个点都要是海
  const SAIL = [[-1350, 1250, 260, 120, .3], [-3350, 250, 220, 110, 1.1], [1500, 1850, 300, 130, -.2], [6400, 1500, 280, 120, .5]];
  for (const [cx, cz, a, b, r] of SAIL) {
    const pts = []; for (let k = 0; k < 24; k++) {const t = k / 24 * Math.PI * 2, x = Math.cos(t) * a, z = Math.sin(t) * b; pts.push(new THREE.Vector3(cx + x * Math.cos(r) - z * Math.sin(r), 0, cz + x * Math.sin(r) + z * Math.cos(r)));}
    if (!pts.every(p => isSea(p.x, p.z))) continue;
    const g = await boat('veh_sailboat', 6); if (!g) continue;
    const c = new THREE.CatmullRomCurve3(pts, true, 'centripetal'); c.arcLengthDivisions = 400;
    sails.push({g, c, L: c.getLength(), s: Math.random(), v: 2.6 + Math.random(), ph: Math.random() * 6.28});
  }
  for (const [x, z, yw] of [[-1750, 1500, .4], [-1580, 1640, 2.2], [850, 2000, -.6], [-3150, 650, 1.4], [3600, 2250, .9]]) {
    if (!isSea(x, z)) continue; const g = await boat('veh_fishing_boat', 10); if (!g) continue;
    g.position.set(x, 0, z); g.rotation.y = yw; fishers.push({g, yaw: yw, ph: Math.random() * 6.28});
  }

  // ---------------- 筼筜湖白鹭 ----------------
  const egrets = [];
  try {
    const gl = await ctx.GL.loadAsync('../assets/bld/wildlife.glb?v=965'), src = gl.scene.getObjectByName('egret');
    if (src) for (const [cx, cz, n] of [[906, -4620, 7], [266, -3977, 5]]) {
      const grp = new THREE.Group(); root.add(grp); const birds = [];
      let gy = 0; try {gy = Math.max(ctx.ground(cx, cz), 0);} catch (e) {}
      for (let i = 0; i < n; i++) {
        const o = src.clone(true); o.scale.setScalar(1.5); o.traverse(q => {if (q.isMesh) {q.castShadow = false; if (q.material) q.material.userData.toy = true;}}); grp.add(o);
        birds.push({o, wl: o.getObjectByName('egret_wl'), wr: o.getObjectByName('egret_wr'), r: 35 + Math.random() * 45, th: Math.random() * 6.28, w: (Math.random() < .5 ? -1 : 1) * (7 + Math.random() * 3), h: gy + 16 + Math.random() * 18, ph: Math.random() * 10});
      }
      egrets.push({grp, birds, cx, cz});
    }
  } catch (e) {console.warn('筼筜湖白鹭', e);}

  // ---------------- 每帧 ----------------
  const tmp = new THREE.Vector3(), tan = new THREE.Vector3();
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt, .25); U.t.value += dt;
    const p = wx(), rn = p.rain || 0, storm = rn > .7;
    const wt = .35 + .3 * (p.cover || 0) + .55 * Math.min(rn, .6) / .6 + 1.3 * Math.max(0, rn - .6) / .4;   // 晴 .35 → 暴雨 2.2
    U.wind.value += (wt - U.wind.value) * Math.min(1, dt * .5);
    if ((scanT += dt) > ([2, 10, 30, 60][scanN] ?? 90)) {scanT = 0; scanN++; try {swayScan();} catch (e) {}}
    const cam = ctx.camera.position, t = U.t.value, wk = U.wind.value;
    for (const S of sails) {
      S.g.visible = !night && !storm; if (!S.g.visible) continue;
      S.s = (S.s + S.v * dt / S.L) % 1; S.c.getPointAt(S.s, tmp); S.c.getTangentAt(S.s, tan);
      S.g.position.set(tmp.x, Math.sin(t * 1.1 + S.ph) * .12, tmp.z);
      S.g.rotation.set(Math.sin(t * .9 + S.ph) * .03, Math.atan2(tan.x, tan.z), .1 + .08 * wk + Math.sin(t * .7 + S.ph) * .04, 'YXZ');   // 顺风侧倾，风大倾得多
    }
    for (const F of fishers) {F.g.position.y = Math.sin(t * .9 + F.ph) * .1 * (1 + wk * .5); F.g.rotation.set(Math.sin(t * .8 + F.ph) * .025 * (1 + wk), F.yaw + Math.sin(t * .12 + F.ph) * .15, Math.sin(t * 1.1 + F.ph) * .04 * (1 + wk), 'YXZ');}
    for (const E of egrets) {
      const vis = !night && rn < .3 && Math.hypot(cam.x - E.cx, cam.z - E.cz) < 1200; E.grp.visible = vis; if (!vis) continue;
      for (const B of E.birds) {
        B.th += B.w / B.r * dt; B.ph += dt; const tg = B.w > 0 ? 1 : -1;
        B.o.position.set(E.cx + Math.cos(B.th) * B.r, B.h + Math.sin(B.th * 2 + B.ph * .1) * 2, E.cz + Math.sin(B.th) * B.r);
        B.o.rotation.set(0, Math.atan2(-Math.sin(B.th) * tg, Math.cos(B.th) * tg), -tg * .25, 'YXZ');
        const cyc = B.ph % 4, ang = cyc < 2 ? Math.sin(B.ph * 6) * .55 : .08;   // 扇两秒、滑两秒（白鹭扇得慢）
        if (B.wl) B.wl.rotation.z = ang; if (B.wr) B.wr.rotation.z = -ang;
      }
    }
  });
  return ctx.sceneryLife = {root, sails, fishers, egrets, wind: () => U.wind.value, swayScan};
}

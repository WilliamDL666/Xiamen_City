import {fitTwoWheeler,ride} from './cycle_fit.js?v=1012';
import {callSite} from './vehicle_approach.js?v=1012';
import {serviceBay} from './car_service.js?v=1012';
import {restoreCar,syncTint} from './car_dents.js?v=1012';
import {makeDisplay} from './car_display.js?v=1012';
import {driverCluster} from './driver_cluster.js?v=1012';
// 开车：一辆车（Kenney 轿车，缩放到 4.5 米），WASD/方向键开，空格手刹，R 回到最近的路上
// 路面高度跟着地形 + 桥面/高架（ctx.surfaces），只有真实的楼会撞；开不进海
import {illustrated,chassisShade} from './vehicle_ink.js?v=1012';
import {vehicleFinish} from './vehicle_finish.js?v=1012';
import {oldAvatar} from './avatar_rig.js?v=1012';
import {makeToy} from './toy.js?v=1012';

export async function makeDrive(ctx) {
  const {THREE, scene, ground} = ctx;
  const V3 = THREE.Vector3;
  const finish=vehicleFinish(ctx), gauges=driverCluster(THREE), display=makeDisplay(ctx);
  // 车身：玩具风薄荷绿小圆车（宣传图）
  const TOY = makeToy(THREE), CC = TOY.cuteCar('#5fd3c8');
  const car = new THREE.Group(); let body = CC.group; car.add(body);
  const shadow=illustrated?chassisShade(THREE,car,1,1):null;
  const axles=new WeakMap();
  let pitchLoad=0,loadV=0,previousV=0;
  let wheels = CC.wheels, siren = null;
  // 新车模（生图建模 汽车第一批，garage.js 读进来）：interior 内饰组、steer 方向盘、eye 驾驶员眼睛、glass 车窗材质。驾驶座视角时打开内饰、车窗调得更透，方向盘跟着打方向转
  let mdl = null, steerQ0 = null, inOn = false; ctx.inCabin = () => inOn;   // 地编 天气：车内驾驶座视角时雨刷才出来（weather_fx.js）
  const _eye = new THREE.Vector3(), _qz = new THREE.Quaternion(), _Z = new THREE.Vector3(0, 0, 1), STEER_K = 3;   // 方向盘转角 = 前轮转角 × 3（往左打 = 从驾驶座看逆时针；方向盘本地 Z 朝驾驶员，所以取负）（前轮最多约 0.55 弧度 → 方向盘约 95°）
  function inside(on) {if(!on)display?.hide();if (on === inOn) return; inOn = on; if (!mdl) return; if (mdl.interior) mdl.interior.visible = on; if(mdl.exteriorSeats)mdl.exteriorSeats.visible=!on; mdl.saloon?.setInside(on); for (const g of mdl.glass || []) g.opacity = on ? .073 : mdl.src==='cars:car_gulf_gt' ? .72 : .5; syncTint(mdl,on); cabinLight(on);}
  // 车内补光（玩法设计 12-03，总策划：车顶挡了天光，S 级米色座椅、木纹门板在车内视角里全是黑的）：
  //   只给内饰材质（生图建模约定 i_ 开头，加车顶内衬 c_liner；车灯 / 仪表 / 氛围灯这些 lit 的不动）一点「自发光 = 自己的颜色」，
  //   白天 0.5、夜里 0.1 并带一点氛围灯的暖色（夜里车内要暗，氛围灯才显得出来）；挡风玻璃外面的画面不受影响。切回车外还原。不加灯，免得所有材质重新编译
  let cabinShade=0;
  addEventListener('keydown',e=>{
    if(e.code!=='KeyL'||e.repeat||!inOn||!mdl?.saloon||ctx.getMode?.()!=='drive'||ctx.cutscene||ctx.phoneUI?.open||/INPUT|TEXTAREA/.test(e.target?.tagName))return;
    cabinShade=(cabinShade+1)%mdl.saloon.tones.length;mdl.saloon.light(cabinShade);
    ctx.toast?.('氛围灯 · '+['原车','冰蓝','紫藤','珊瑚','暖金'][cabinShade],'L 切换氛围灯');
  });
  let cabNight = 0; const CAB = new Map(), AMB = new THREE.Color('#ffb171');   // 夜里补光带一点氛围灯的暖橙色
  (ctx.onTod = ctx.onTod || []).push(t => {cabNight = Math.min(1, t.night || 0); if (inOn) cabinLight(true);});
  function cabinLight(on) {
    if (!mdl || !mdl.group) return; const k = .5 * (1 - cabNight) + .1 * cabNight;
    mdl.group.traverse(o => {const m = o.isMesh && o.material; if (!m || !m.emissive || m.userData.lit || m.userData.glass || !/^i_|^c_liner$/.test(m.name || '')) return;
      if (!CAB.has(m)) CAB.set(m, {e: m.emissive.clone(), ei: m.emissiveIntensity});
      if (on) {m.emissive.copy(m.color).lerp(m.color.clone().multiply(AMB), cabNight * .45); m.emissiveIntensity = k;} else {const s = CAB.get(m); m.emissive.copy(s.e); m.emissiveIntensity = s.ei;}});
  }
  // 车灯
  const tailM = new THREE.MeshBasicMaterial({color: '#c01810'});
  const beam = new THREE.SpotLight('#fff1d0', 0, 60, .55, .5, 1.2); beam.position.set(0, .8, 2); beam.target.position.set(0, 0, 25);
  // 地编 2026-12-17（第一次上车卡 0.7 秒）：车灯原来挂在车上，车一露面场景里就多一盏灯，眼前所有材质都得重新编译。改成一直挂在场景里、每帧跟着车走，车不在时强度 0，灯的盏数不变
  const beamG = new THREE.Group(); beamG.name = 'carBeam'; beamG.userData.metroKeep = true; beamG.add(beam, beam.target); scene.add(beamG); let beamI = 0;
  (ctx.onFrame = ctx.onFrame || []).push(() => {const on = car.visible && car.parent === scene; beam.intensity = on ? beamI : 0; if (on) {beamG.position.copy(car.position); beamG.quaternion.copy(car.quaternion);}});
  ctx.onTod.push(t => {ctx._night = t.night; beamI = t.night * 60; tailM.color.set(t.night > .3 ? '#ff2a1a' : '#c01810');});
  car.userData.noFarCull=true; car.visible = false; scene.add(car);
  // ---- 电动车（送外卖）：两个轮子、踏板车身、车把、后座一个保温箱，上面骑着人（戴头盔）----
  const SC = TOY.scooter(), bike = SC.group; bike.userData.wheels = SC.wheels;
  bike.traverse(o => {if (o.isMesh) o.castShadow = true;});
  bike.userData.noFarCull=true; bike.visible = false; scene.add(bike);
  // 换成生图建模的新电动车 assets/cars/bike_delivery.glb（读不到就继续用上面的玩具车）；骑手还是原来那个戴黄头盔的小人。节点：wheel-front-left / wheel-back-left（绕本地 X 转）、steer（整个车把，绕本地 Z 转）、eye（骑手眼睛）
  let bikeSteer = null, bikeQ0 = null, bikeEye = null;
  (async () => {try {const {GLTFLoader} = await import('three/addons/loaders/GLTFLoader.js'); const sc = (await new GLTFLoader().loadAsync('../assets/cars/bike_delivery.glb?v=1012')).scene, ws = [];
    sc.traverse(o => {if (/^wheel-(front|back)-(left|right)$/.test(o.name)) ws.push(o); else if (o.name === 'steer') bikeSteer = o; else if (o.name === 'eye') bikeEye = o; if (o.isMesh) {o.castShadow = true; if (o.material && o.material.userData) o.material.userData.toy = true;}});
    if (!ws.length) return; for (const ch of [...bike.children]) if (ch !== SC.rider) bike.remove(ch);
    bike.add(sc); bike.userData.wheels = ws; bikeQ0 = bikeSteer ? bikeSteer.quaternion.clone() : null; SC.rider.position.set(0,.4,-.33);
    if(!oldAvatar)fitTwoWheeler(SC.rider,bikeSteer,'bike');
  } catch (e) {console.warn('电动车新模型没读到，继续用玩具车', e);}})();
  // 车型参数：car 小汽车；bike 电动车（限速 30 km/h 左右，车身窄，镜头近）
  const VT = {car: {MAX: 25, ACC: 7.5, BRK: 16, hl: 1.7, hw: .84, wb: 2.2, back: 7.6, up: 2.9, lean: .012, steer: 1}, bike: {MAX: 8.6, ACC: 4.2, BRK: 9, hl: .85, hw: .32, wb: 1.25, back: 4.6, up: 2.1, lean: .06, steer: 1}};
  let veh = 'car', V = VT.car, parked = false;
  // 同一时刻只归一个乘员所有。停放、骑手视角和上下车动作期间都要让出座位。
  let inTransfer=false;
  function showOccupants(cockpit=inOn) {
    const occupied=S.on && !inTransfer && !cockpit;
    SC.rider.visible=occupied&&veh==='bike';
    if(mdl?._rider)mdl._rider.visible=occupied&&veh==='car';
    if(driver)driver.visible=occupied&&veh==='car';
  }
  const vis = () => {const on = S.on || parked; car.visible = on && veh === 'car'; bike.visible = on && veh === 'bike'; if (!S.on) {inside(false);ctx.streetImpacts?.leave?.();} showOccupants();};
  function setVehicle(t) {veh = VT[t] ? t : 'car'; V = VT[veh]; vis();}
  // 换车型（车库）：换掉车身模型、轮子，按模型尺寸和车型性能改参数
  let driver = null;
  const seat = new V3();
  function pedalPose(actor) {
    const rig=actor?.userData.rig;
    if(!illustrated||!rig)return;
    for(const thigh of rig.legs)thigh.rotation.x=-1.84;
    for(const calf of rig.knees)calf.rotation.x=.81;
    for(const foot of rig.feet)foot.rotation.x=.67;
  }
  function dressDriver(look) {
    if (!driver || !look) return;
    TOY.setLook(driver,{...look,av:1,sit:true});
    driver.userData._wearRider=false;
    driver.userData.pose?.('drive');
    pedalPose(driver);
    if(mdl.eye) {mdl.eye.getWorldPosition(seat);car.worldToLocal(seat);}
    else seat.set(-.35,1.19,-.12);
    // 按踏板至眼点的净高控制坐姿，矮跑车保留膝盖弯曲的余量。
    const fit=illustrated?Math.min(1,Math.max(.76,seat.y*.84/(.94*(look.k||1)))):1;
    const scale=(look.k||1)*.94*fit;
    driver.scale.set((look.w||1)*.94*fit,scale,(look.w||1)*.94*fit);
    driver.position.copy(seat);driver.position.y-=1.26*scale;driver.position.z-=.105;
    if(mdl.src==='cars:car_gulf_gt'){
      // 低趴座舱留出发顶和肘部净空，方向盘和镜头仍按原始节点定位。
      driver.scale.x*=.9;driver.scale.y*=.943;driver.position.y-=.016;
    }
    showOccupants();
  }
  // makeGame 在 makeDrive 之后才建立事件系统。由 avatar.js 收到换装事件时同步驾驶员。
  function setCarModel(m, st) {
    ctx.streetImpacts?.leave?.();
    restoreCar(m);finish.setup(st?.moto&&!illustrated?null:m);gauges.fit(m);
    pitchLoad=loadV=0;previousV=S.v;
    if(shadow){
      shadow.scale.set(st?.moto ? .54 : 2*(m.hw||.83),1,2*(m.hl||1.7));
      for(const w of m.wheels||[])if(!axles.has(w))axles.set(w,w.position.y);
    }
    if(driver){car.remove(driver);driver.userData.disposeRig?.();driver=null;}
    car.remove(body); body = m.group; car.add(body); wheels = m.wheels || []; siren = m.siren || null; if (mdl && mdl !== m) inside(false); mdl = m; steerQ0 = m.steer ? m.steer.quaternion.clone() : null; inOn = false; if (m.interior) m.interior.visible = false;
    Object.assign(VT.car, {MAX: 25, ACC: 7.5, BRK: 16, steer: 1, lean: .012}, st || {}, {hl: m.hl || 1.7, hw: m.hw || .84, wb: m.wb || 2.2, back: 6.4 + (m.hl || 1.7) * .75, up: 2.2 + (m.h || 1.5) * .5});
    // 两轮摩托（玩法设计 2026-11-30）：车身窄（碰撞宽度跟模型走）、过弯往里压车（lean 大）、车上坐一个骑手小人（驾驶视角藏起来）
    if (st && st.moto && !m._rider) {m._rider = TOY.chibi({...SC.rider.userData.look,sit:true,helmet:'#f5c518'}); m._rider.position.set(0, .34, -.3); m.group.add(m._rider);}
    if(!oldAvatar && m._rider)fitTwoWheeler(m._rider,m.steer,m.vehicleId||'moto_scooter');
    if (!oldAvatar && !st?.moto && !m._rider) {
      driver=new THREE.Group();driver.name='playerDriver';driver.visible=false;car.add(driver);
      dressDriver(ctx.avatar?.get() || ctx.wear?.look() || {});
    }
    if (veh === 'car') V = VT.car;
    service.bind(st?.moto?null:m);showOccupants();
  }
  // 上车动画里车灯闪一下
  function flashLights(on) {finish.flash(on); beamI = on ? 80 : (ctx._night || 0) * 60; body.traverse(o => {if (o.isMesh && o.material && o.material.emissive && /fffbe8|fff6dc/.test('#' + o.material.color.getHexString())) o.material.emissiveIntensity = on ? 2 : .25;});}

  const S = {x: 0, z: 0, y: 0, yaw: 0, v: 0, steer: 0, vy: 0, pitch: 0, roll: 0, on: false};
  // 落在哪层：地面（海里不行）或者桥面，取不高于当前 + 1.2 米的最高那层
  function floor(x, z, yNow) {
    const bore=ctx.zhonggu?.floor(x,z,yNow);
    if(bore!=null)return bore;
    let best = -1e9;
    for (const f of ctx.surfaces) {const h = f(x, z, yNow + .5); if (h !== null && h !== undefined && h <= yNow + 1.2 && h > best) best = h;}
    const g = ground(x, z);
    if (g > .45 && g <= yNow + 1.2 && g > best) best = g;
    return best;
  }
  // 找最近的车道放车
  function placeOnRoad(x, z, height, summon=false) {
    const underground=ctx.zhonggu?.floor(x,z,height)!=null;
    const L = ctx.street?.ST?.lanes || [];
    let bd = 1e18, bp = [x, z], ba = 0;
    for (const l of L) if(!!l.tunnel===underground) for (let k = 0; k < l.p.length - 1; k += 1) {const [px, pz] = l.p[k], d = (px - x) ** 2 + (pz - z) ** 2; if (d < bd) {bd = d; bp = [px, pz]; const q = l.p[k + 1]; ba = Math.atan2(q[0] - px, q[1] - pz);}}
    if(summon){
      const clear=(px,pz,yaw)=>{
        const base=underground?ctx.zhonggu?.floor(px,pz,height):ground(px,pz);
        return Number.isFinite(base)&&!hit(px,pz,yaw,base,true,true);
      };
      const slot=callSite(L,x,z,V.hw,V.hl,underground,clear);
      if(slot){bp=[slot.x,slot.z];ba=slot.yaw}
      S.roll=0;S.pitch=0;
    }
    S.x = bp[0]; S.z = bp[1]; S.yaw = ba; S.v = 0; S.steer = 0; S.vy = 0;
    if(underground){S.y=ctx.zhonggu.locate(S.x,S.z)?.y??height;return;}
    let y = -1e9; for (const f of ctx.surfaces) {const h = f(S.x, S.z, ground(S.x, S.z) + 2); if (h !== null && h !== undefined && h > y) y = h;}
    S.y = Math.max(y, ground(S.x, S.z));
    if(summon&&Number.isFinite(height)){
      const road=floor(S.x,S.z,height);
      if(road>-.25 && Math.abs(road-height)<Math.abs(S.y-height))S.y=road;
    }
  }
  const corners = (x, z, yaw, L = V.hl, Wd = V.hw) => {const s = Math.sin(yaw), c = Math.cos(yaw); return [[L, Wd], [L, -Wd], [-L, Wd], [-L, -Wd]].map(([f, r]) => [x + s * f + c * r, z + c * f - s * r]);};
  // 车身是个矩形：楼（沿车身一圈 12 个点 + 楼角插进车身）、护栏、树干 / 路灯 / 街具 / 公交站、路上的车、行人，都不许穿过去
  let lastHit = '';
  const service=serviceBay(ctx,S);
  let point=null;
  function hit(x, z, yaw, y, probe = false, swept = false) {
    const s = Math.sin(yaw), c = Math.cos(yaw), L = probe.hl || V.hl, Wd = probe.hw || V.hw;
    const loc = (px, pz) => {const dx = px - x, dz = pz - z; return [dx * s + dz * c, dx * c - dz * s];};   // 世界 → 车身坐标（前、右）
    const inBox = (px, pz, m) => {const [f, r] = loc(px, pz); return Math.abs(f) < L + m && Math.abs(r) < Wd + m;};
    const record=(px,pz,other=0)=>{
      if(!probe&&swept){const [f,r]=loc(px,pz);point={f:f/L,r:r/Wd,other}}
      return true;
    };
    const P_ = []; for (const f of [-1, -.5, 0, .5, 1]) for (const r of [-1, 1]) P_.push([x + s * f * L + c * r * Wd, z + c * f * L - s * r * Wd]);
    P_.push([x + s * L, z + c * L], [x - s * L, z - c * L]);
    let firstPoint=null;
    for(const [px,pz] of P_){
      if(!(ctx.blockedB?ctx.blockedB(px,pz,y+.5):ctx.blocked(px,pz,y+.5)))continue;
      lastHit='bld';
      if(probe||!swept)return true;
      if(!firstPoint)firstPoint=[px,pz];
      if(Math.abs(loc(px,pz)[1])<.01)return record(px,pz);
    }
    if(firstPoint)return record(...firstPoint);
    const R = L + 1, x0 = x - R, x1 = x + R, z0 = z - R, z1 = z + R;
    const inTunnel=ctx.zhonggu?.floor(x,z,y)!=null;
    if (!inTunnel && ctx.collIn && ctx.collIn(x0, z0, x1, z1, o => {if (o.y0 !== undefined && (y + .5 > o.y1 || y + 1.6 < o.y0)) return false; for (const [px, pz] of o.p) if (px > x0 && px < x1 && pz > z0 && pz < z1 && inBox(px, pz, 0)) return record(px,pz); return false;})) {lastHit = 'bld'; return true;}
    const cs = corners(x, z, yaw, L, Wd);
    if (!inTunnel && ctx.railBox && ctx.railBox([cs[0], cs[1], cs[3], cs[2]], y + .3)) {
      lastHit='rail';
      if(swept&&!probe){
        // 将护栏命中的车体分成障碍可能接触的六段，区别蹭门和正撞。
        for(const f of [0,.67,-.67])for(const r of [-.61,.61]){
          const px=x+s*f*L+c*r*Wd,pz=z+c*f*L-s*r*Wd,b=corners(px,pz,yaw,L*.34,Wd*.4);
          if(ctx.railBox([b[0],b[1],b[3],b[2]],y+.3))return record(px+s*f*L*.48,pz+c*f*L*.48);
        }
      }
      return true;
    }
    // 小障碍（路灯、树干、站牌……）登记时没有高度：底座按它所在位置的地面算，只有车身高度和它重叠（底座下 1.5 米 ~ 底座上 3.5 米）才算撞上，
    // 这样桥上的车不会被桥下的路灯、树卡住（桥面一般比下面的路高 4.5 米以上）；护栏走上面的 railBox，不受影响
    const sturdy = !probe && veh === 'car' && ctx.carFx && ctx.carFx().sturdy;   // 硬派越野（玩法设计 2026-11-30）：1.2 米以下的矮街具（垃圾桶、路桩、长椅、消防栓）直接压过去
    if (!inTunnel && ctx.obsIn && ctx.obsIn(x0, z0, x1, z1, (ox, oz, r, h) => {if (sturdy && (h ?? 6) < 1.2) return false; const gb = ground(ox, oz); return y > gb - 1.5 && y < gb + 3.5 && inBox(ox, oz, r)&&record(ox,oz);})) {lastHit = 'obs'; return true;}
    const T = ctx.traffic;
    if (T) for (const t of T.cars) {
      if (Math.abs(t.x - x) > 9 || Math.abs(t.z - z) > 9 || Math.abs((t.y??y)-y)>2.3) continue;
      const hl = ((T.CLEN && T.CLEN[t.t]) || 3.3) / 2 - .8, ts = Math.sin(t.yaw), tc = Math.cos(t.yaw);
      for (const k of [-1, 0, 1]) if (inBox(t.x + ts * hl * k, t.z + tc * hl * k, .85)) {lastHit='car';record(t.x+ts*hl*k,t.z+tc*hl*k,(t.v||0)*(ts*s+tc*c)); if (!probe&&swept) t.v=0;return true;}
    }
    if (!swept&&ctx.peds) for (const p of ctx.peds) {
      const inside=ctx.streetImpacts?ctx.streetImpacts.touch(p,x,z,s,c,L,Wd,y):
        Math.abs((p.y??ground(p.x,p.z))-y)<1.38&&inBox(p.x,p.z,.3);
      if(inside){lastHit='ped';return true;}
    }
    return false;
  }
  // ---- 脱困（玩法设计 12-03，用户：「经常开车撞到了走不动」）----
  // 原来车身一旦和楼、护栏、别的车叠在一起，往哪挪都算撞，就永远卡死。现在：
  //   ① 车身叠着东西超过 0.25 秒 → 在周围 0.4~4.5 米找一个空位挪过去（先试车后方，再试两侧）
  //   ② 按着油门或倒车 2 秒都没动、前后各 0.5 米也都过不去 → 同样挪一下
  //   ③ 还是不行（四周全堵）→ 提示按 R 回到最近的车道（main.js 的 R 键复位后也会再找一次空位）
  const free = (x, z, yaw) => {const f = floor(x, z, S.y + .6); return f > -1e8 && f <= S.y + 1.2 && f >= S.y - 3 && !hit(x, z, yaw, Math.max(f, S.y - .2));};
  function unstick(quiet, force) {   // force：车身没叠着东西、但前后都被夹住，也要挪到一个能往前或往后开的空位
    if (!force && free(S.x, S.z, S.yaw)) return true;
    const sy = Math.sin(S.yaw), cy = Math.cos(S.yaw), roomy = (x, z) => free(x + sy * .6, z + cy * .6, S.yaw) || free(x - sy * .6, z - cy * .6, S.yaw);
    for (const r of [.4, .8, 1.3, 2, 3, 4.5]) for (let k = 0; k < 16; k++) {
      const a = S.yaw + Math.PI + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8, x = S.x + Math.sin(a) * r, z = S.z + Math.cos(a) * r;
      if (free(x, z, S.yaw) && (!force || roomy(x, z))) {S.x = x; S.z = z; S.v = 0; const f = floor(x, z, S.y + .6); S.y = f; S.vy = 0; if (!quiet && ctx.toast) ctx.toast('卡住了，帮你挪开了一点', '还不行就按 R 回到最近的车道'); return true;}
    }
    if (!quiet && ctx.toast) ctx.toast('四周都堵住了', '按 R 回到最近的车道');
    return false;
  }
  let olT = 0, stallT = 0, stallX = 0, stallZ = 0, tipT = 0;
  function stuckCheck(dt, up, dn) {
    tipT -= dt;
    if (hit(S.x, S.z, S.yaw, S.y) && lastHit !== 'ped') {olT += dt; if (olT > .25) {olT = 0; const ok = unstick(tipT > 0); if (!ok) tipT = 4; else tipT = 2;}} else olT = 0;
    if ((up || dn) && Math.hypot(S.x - stallX, S.z - stallZ) < .5) {stallT += dt;
      if (stallT > 2) {stallT = 0; const s = Math.sin(S.yaw), c = Math.cos(S.yaw); if (!free(S.x + s * .5, S.z + c * .5, S.yaw) && !free(S.x - s * .5, S.z - c * .5, S.yaw)) {unstick(false, true); tipT = 2;}}}
    else {stallT = 0; stallX = S.x; stallZ = S.z;}
  }
  function update(dt, keys) {
    const up = keys.KeyW || keys.ArrowUp, dn = keys.KeyS || keys.ArrowDown, lf = keys.KeyA || keys.ArrowLeft, rt = keys.KeyD || keys.ArrowRight, hb = keys.Space;
    const impacts=ctx.streetImpacts,holding=impacts?.prepare(S,V,veh,dt);
    finish.update(dt,S.on&&veh==='car'&&(holding||hb||(dn&&S.v>-.05)||(up&&S.v<-.05)),S.steer);
    const wear=service.step(dt,veh==='car'&&!mdl?._rider);
    const energyBlocked = service.held||ctx.vehicleEnergy && !ctx.vehicleEnergy.canDrive();
    if (dt > 0 && S.on && !energyBlocked&&!holding) stuckCheck(dt, up, dn);
    // 油门、刹车、倒车
    const tune=veh==='car'&&mdl?.vehicleId?ctx.carmodUI?.stats(mdl.vehicleId):null;
    const MAX=(tune?.MAX??V.MAX)*(wear?.vmax??1),ACC=(tune?.ACC??V.ACC)*(wear?.accel??1),BRK=tune?.BRK??V.BRK;
    if (up) S.v += (S.v < 0 ? BRK : ACC * (1 - Math.max(0, S.v) / MAX)) * dt;
    else if (dn) S.v -= (S.v > 0 ? BRK : 4) * dt;
    else S.v -= Math.sign(S.v) * Math.min(Math.abs(S.v), 2.2 * dt);
    if (hb) S.v -= Math.sign(S.v) * Math.min(Math.abs(S.v), 14 * dt);
    S.v = Math.max(veh === 'bike' ? -2 : -7, Math.min(MAX, S.v));
    if (energyBlocked||holding) S.v = 0;
    // 转向：速度越快打得越小
    const tgt = (lf ? 1 : 0) - (rt ? 1 : 0), maxS = .55*(wear?.turn??1)*(tune?.steer || V.steer || 1)*(1-(1-(tune?.wetGrip??1))*(ctx.weather?.wet||0)) / (1 + Math.abs(S.v) * .06);
    S.steer += (tgt * maxS - S.steer) * Math.min(1, dt * 6);
    const yawRate = S.v * Math.tan(S.steer) / V.wb * (hb ? 1.4 : 1);
    const nyaw = S.yaw + yawRate * dt;
    const wanted = S.v * dt, travelled = Math.sign(wanted) * (ctx.vehicleEnergy ? ctx.vehicleEnergy.allowance(Math.abs(wanted)) : Math.abs(wanted));
    const nx = S.x + Math.sin(nyaw) * travelled, nz = S.z + Math.cos(nyaw) * travelled;
    const f = floor(nx, nz, S.y);
    // 先判断这一步能否行驶，再沿实际轨迹查行人。原地、切车、探路不会结算碰撞。
    const moving=dt>0&&S.on&&Math.abs(travelled)>1e-6;
    lastHit='';point=null;
    const blocked=f< -1e8||f>S.y+1.2||hit(nx,nz,nyaw,S.y,false,moving);
    const contact=impacts&&!blocked&&moving?impacts.sweep(S,nx,nz,nyaw,travelled,V):null;
    if (blocked||contact) {
      if(contact){
        // 降帧时一帧可能走过一米多，先行至接触前的最后安全点，防止隔空碰撞。
        const t=contact.clear,u=S.x+(nx-S.x)*t,v=S.z+(nz-S.z)*t,a=S.yaw+(nyaw-S.yaw)*t;
        if(t>0&&!contact.initial&&!hit(u,v,a,S.y,true,true)){
          S.x=u;S.z=v;S.yaw=a;ctx.vehicleEnergy?.consume(Math.abs(travelled)*t);
        }
        lastHit='ped';
      }
      const ped=lastHit==='ped',impact=contact&&impacts.apply(contact,S);
      if (Math.abs(S.v) > 2.5 && f > -1e8 && (!ped||impact)) {S.hits = (S.hits || 0) + (ctx.crashMul ? ctx.crashMul() : 1); S.bump = .25;}
      if(!ped&&moving&&wear&&point&&Math.abs(S.v)>1.45&&!hit(S.x,S.z,S.yaw,S.y,true,true)){
        const dv=S.v-point.other;
        if(dv*S.v>0){
          service.hit(point.f,point.r,dv);
          if(Math.abs(dv)>=12)ctx.hospital?.injure('crash');
        }
      }
      S.v *= ped ? 0 : -.25;
      if (!ped&&!hit(S.x, S.z, nyaw, S.y)) S.yaw = nyaw * .5 + S.yaw * .5;
    }
    else {
      if (dt > 0 && S.on) ctx.vehicleEnergy?.consume(Math.abs(travelled));
      S.x = nx; S.z = nz; S.yaw = nyaw;
      if (Math.abs(travelled) < Math.abs(wanted)) S.v = 0;
      if (f < S.y - .15) {S.vy -= 22 * dt; S.y = Math.max(f, S.y + S.vy * dt);} else {S.vy = 0; S.y += (f - S.y) * Math.min(1, dt * 14);}
    }
    // 车身前后、左右的倾斜跟着路面
    const s = Math.sin(S.yaw), c = Math.cos(S.yaw);
    const hf = floor(S.x + s * 1.8, S.z + c * 1.8, S.y), hbk = floor(S.x - s * 1.8, S.z - c * 1.8, S.y);
    if (hf > -1e8 && hbk > -1e8) S.pitch += (Math.atan2(hbk - hf, 3.6) - S.pitch) * Math.min(1, dt * 8);
    S.roll += (-S.steer * S.v * V.lean - S.roll) * Math.min(1, dt * 5);
    pose(dt);
  }
  function pose(dt){
    if (veh === 'bike') {bike.position.set(S.x, S.y, S.z); bike.rotation.set(S.pitch * .5, S.yaw, Math.max(-.45, Math.min(.45, S.roll)), 'YXZ'); for (const w of bike.userData.wheels) w.rotation.x += S.v * dt / .3; if (bikeSteer && bikeQ0) bikeSteer.quaternion.copy(bikeQ0).multiply(_qz.setFromAxisAngle(_Z, S.steer));}
    else {car.position.set(S.x, S.y, S.z); const j=service.spring;
      // 只动模型，碰撞和驾驶相机仍然取路面坡度。以车轴为支点保持轮胎着地。
      if(illustrated&&!mdl?._rider){
        const acc=dt>0?(S.v-previousV)/dt:0;
        const target=Math.max(-.018,Math.min(.025,-acc*.00192));
        previousV=S.v;
        let left=Math.min(.1,dt);
        while(left>0){
          const h=Math.min(left,.012);
          loadV+=((target-pitchLoad)*183-loadV*18)*h;
          pitchLoad+=loadV*h;left-=h;
        }
        for(const w of wheels)if(axles.has(w))w.position.y=axles.get(w)+pitchLoad*w.position.z-S.roll*w.position.x;
      }
      car.rotation.set(S.pitch+j*service.pitch+pitchLoad,S.yaw,S.roll+j*service.roll,'YXZ');
      for (const w of wheels) {w.rotation.x += S.v * dt / .34; if (w.userData.front) w.rotation.y = S.steer;}
      if (mdl && mdl.steer && steerQ0) mdl.steer.quaternion.copy(steerQ0).multiply(_qz.setFromAxisAngle(mdl.handwheelAxis||_Z, -S.steer * STEER_K));}
    if (!oldAvatar && S.on) {
      const cyclist = veh==='bike'?SC.rider:mdl?._rider;
      const actor=cyclist||driver;
      if((actor?.visible||cyclist) && actor.userData.pose) {
        actor.userData.pose(cyclist?'bike':'drive',0,S.steer);
        // 略抬大腿，脚尖向前伸到踏板。
        if(!cyclist)pedalPose(actor);
        if(!cyclist||!ride(cyclist,S.steer))actor.userData.grip(veh==='bike'?bikeSteer:mdl?.steer,!!cyclist,S.steer*(cyclist?1:STEER_K));
      }
    }
  }
  // 跟车镜头
  const camPos = new V3(), look = new V3(); let camK = 1;
  // 保留驾驶舱，再提供不受 A 柱、雨刷与仪表台遮挡的车头机位。
  const CAMS = ['follow','cockpit','hood'], CAMN = {follow:'车外 · 跟车',cockpit:'车内 · 驾驶座',hood:'车头 · 看路'};
  const SEAT = {car: {f: .15, r: -.38, h: 1.15}, bike: {f: -.15, r: 0, h: 1.55}}, HOOD = {car: {f: 1.55, h: 1.12}, bike: {f: .55, h: 1.2}};
  let camMode = 0; try {const s = localStorage.getItem('xm.camMode'); camMode = Math.max(0,CAMS.indexOf(s));} catch (e) {}
  let zoomK = 1, zoomKT = 1, lookOff = 0, lookT = 0, dragX = null, camT = 0, camJump = false;
  function cycleCam() {camMode = (camMode + 1) % CAMS.length; try {localStorage.setItem('xm.camMode', CAMS[camMode]);} catch (e) {} camJump = true; lookOff = lookT = 0;
    if (ctx.toast) ctx.toast('视角：' + CAMN[CAMS[camMode]], ['滚轮调远近 · V 切到驾驶座','左键左右看 · L 换氛围灯 · V 切车头','V 回到跟车视角'][camMode]);}
  addEventListener('keydown', e => {if (e.code === 'KeyV' && !e.repeat && ctx.getMode && ctx.getMode() === 'drive' && !ctx.cutscene) cycleCam();});  // 第一人称：按住鼠标左右拖看两边（最多约 50°），松开慢慢回正
  addEventListener('pointerdown', e => {if (e.button === 0 && CAMS[camMode] === 'cockpit' && ctx.getMode && ctx.getMode() === 'drive' && e.target && e.target.tagName === 'CANVAS') dragX = e.clientX;});
  addEventListener('pointermove', e => {if (dragX !== null) lookT = Math.max(-1.4, Math.min(1.4, -(e.clientX - dragX) * .005));});   // 最多约 80°，看得到侧窗外
  addEventListener('pointerup', () => {dragX = null; lookT = 0;});
  function zoom(dy) {zoomKT = Math.max(.6, Math.min(2, zoomKT * Math.pow(1.05, dy * .01 / 3)));}
  function camInside(cam, dt, first) {            // 驾驶座 / 引擎盖：镜头固定在车上，不加延迟（不晕），轻微随速度晃
    const s = Math.sin(S.yaw), c = Math.cos(S.yaw), kind = veh === 'bike' ? 'bike' : 'car', m = CAMS[camMode] === 'cockpit' ? SEAT[kind] : Object.assign({r: 0}, HOOD[kind]);
    camT += dt; const sp = Math.min(1, Math.abs(S.v) / 12), bob = Math.sin(camT * (6 + sp * 6)) * .012 * sp;
    lookOff += (lookT - lookOff) * Math.min(1, dt * (dragX !== null ? 10 : 3));
    let ex = S.x + s * m.f + c * m.r, ez = S.z + c * m.f - s * m.r, ey = S.y + m.h + bob;
    const seatCar = kind === 'car' && CAMS[camMode] === 'cockpit' && mdl && mdl.eye; inside(!!seatCar); 
    const seatBike = kind === 'bike' && CAMS[camMode] === 'cockpit' && bikeEye; showOccupants(!!seatCar || kind==='bike' && CAMS[camMode]==='cockpit');   // 骑手视角把小人藏起来，不然镜头在他脑袋里
    if (seatBike) {bike.updateMatrixWorld(true); bikeEye.getWorldPosition(_eye); ex = _eye.x; ey = _eye.y + bob; ez = _eye.z;}
    const roadView = CAMS[camMode]==='hood'||(kind==='car'&&!seatCar);
    if (roadView) {
      // 以当前车辆包围盒定位，避免大面包车、摩托或带装饰的车挡住前方。
      const front=V.hl+.19;
      ex=S.x+s*front; ez=S.z+c*front;
      ey=S.y+(kind==='bike'?1.39:Math.min(1.83,1.03+.28*(mdl?.h||1.5)))-front*Math.sin(S.pitch)+bob*.3;
    } else if (seatCar) {
      car.updateMatrixWorld(true); mdl.eye.getWorldPosition(_eye);
      const fast=mdl.h<1.35, truck=mdl.vehicleId==='van', moto=!!mdl._rider;
      if(!mdl.saloon)gauges.draw(S.v,dt);
      const lift=mdl.src==='cars:car_gulf_gt'?.036:moto?0:truck?-.01:mdl.vehicleId==='hothatch'?.046:mdl.vehicleId==='retro'?.028:fast?.081:.105;
      const shift=mdl.src==='cars:car_gulf_gt'?.115:moto?0:truck?.06:fast?.053:mdl.vehicleId==='hothatch'?.114:mdl.vehicleId==='retro'?.15:.024;
      display?.update(mdl,S,dt,lift,shift);
      ex=_eye.x+s*shift; ey=_eye.y+lift+bob*.53; ez=_eye.z+c*shift;
    }
    const ya = S.yaw + lookOff, ls = Math.sin(ya), lc = Math.cos(ya);
    cam.position.set(ex, ey, ez); camPos.copy(cam.position); cam.lookAt(ex + ls * 10, ey - (roadView?1.48:seatCar && mdl?.saloon ? .48 : .74) - S.pitch * 8.2, ez + lc * 10);
  }
  function camera(cam, dt, first) {
    if (camJump) {first = true; camJump = false;}
    if (CAMS[camMode] === 'cockpit' || CAMS[camMode] === 'hood') return camInside(cam, dt, first);
    inside(false); showOccupants(false);
    zoomK +=(zoomKT - zoomK) * Math.min(1, dt * 6 || 1);
    const far = veh==='car'?1.04:1;
    const s = Math.sin(S.yaw), c = Math.cos(S.yaw), back = (V.back + Math.abs(S.v) * .12) * far * zoomK, upH = (V.up + Math.abs(S.v) * .04) * (veh==='car'?1.21:1) * zoomK;
    const want = new V3(S.x - s * back, S.y + upH, S.z - c * back);
    const tube=ctx.zhonggu?.floor(S.x,S.z,S.y)!=null;
    const gw = ctx.zhonggu?.floor(want.x,want.z,S.y) ?? (tube?S.y:ground(want.x,want.z));
    if(tube)want.y=Math.min(want.y,gw+4); if (want.y < gw + 1.2) want.y = gw + 1.2;
    // 车和镜头之间被楼挡住：把镜头拉近。拉近要快、退回要慢，而且平滑着走，不再一帧瞬移（以前碰到护栏就闪一下）
    {const hx = S.x, hy = S.y + 1.6, hz = S.z, bl = ctx.camBlocked || ctx.blockedB || ctx.blocked; let kT = 1;
      for (let t = .2; t <= 1.001; t += .1) {const px = hx + (want.x - hx) * t, py = hy + (want.y - hy) * t, pz = hz + (want.z - hz) * t;
        if ((tube&&ctx.zhonggu.locate(px,pz)&&ctx.zhonggu.floor(px,pz,S.y)==null)||bl(px, pz, py)) {kT = Math.max(.15, t - .14); break;}}
      if (first || kT<camK) camK = kT; else camK += (kT - camK) * Math.min(1, dt * (kT < camK ? 10 : 2.5));
      if (camK < .999) want.set(hx + (want.x - hx) * camK, hy + (want.y - hy) * camK + (1 - camK) * 1.2, hz + (want.z - hz) * camK);}
    if (first || camK<.99) camPos.copy(want); else camPos.lerp(want,1-Math.exp(-dt*9));
    const ahead=4+Math.abs(S.v)*.09, turn=S.steer*Math.min(1.8,Math.abs(S.v)*.15);
    look.set(S.x+s*ahead+c*turn,S.y+(veh==='bike'?1.1:1.28)-ahead*S.pitch*.55,S.z+c*ahead-s*turn);
    cam.position.copy(camPos); cam.lookAt(look);
  }
  return {
    racePose(dt,brake){inside(false);if(driver)driver.visible=true;service.step(dt,true);finish.update(dt,brake,S.steer);pose(dt)},
    get occupant(){return veh==='bike'?SC.rider:mdl?._rider||driver},
    get activeModel(){return veh==='bike'?null:mdl},
    transfer(value){
      inTransfer=value;
      if(value){
        inside(false);
        const cyclist=veh==='bike'?SC.rider:mdl?._rider;
        const actor=cyclist||driver;
        if(actor?.userData.pose){
          actor.userData.pose(cyclist?'bike':'drive',0,S.steer);
          if(!cyclist)pedalPose(actor);
          if(!cyclist||!ride(cyclist,S.steer))actor.userData.grip?.(veh==='bike'?bikeSteer:mdl?.steer,!!cyclist,S.steer*(cyclist?1:STEER_K));
        }
      }
      showOccupants();
    },
    S, car, bike, dressDriver, update, camera, zoom, cycleCam, unstick, get carModelId() {return mdl?.vehicleId || 'mint';}, get camMode() {return CAMS[camMode];}, placeOnRoad, setVehicle, setCarModel, flashLights, hit, get lastHit() {return lastHit;}, get vehicle() {return veh;}, get parked() {return parked;},
    start(x, z, height) {placeOnRoad(x, z, height); S.on = true; parked = false; vis(); update(0, {}); },
    resume() {S.on = true; parked = false; S.v = 0; vis(); update(0, {});},             // 停在路边的车直接开走（上车动画之后）
    park(v = true) {parked = v; if (v) {S.on = false; S.v = 0;} vis(); if (v) update(0, {});},   // 车停着（人下车了 / 叫车到路边）
    stop(keep) {S.on = false; parked = !!keep; vis();},
  };
}

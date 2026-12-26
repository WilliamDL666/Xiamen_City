// ---------- 天气效果（地编 2026-12-11，天气系统第 ② 步）：雨丝、雨声 / 风声 / 雷声、闪电 ----------
// 由 weather.js 调起，?noweather 时不加载。
// 雨丝：一组实例（6000 条细线），只在镜头周围 16 米的一个方盒里画；落下、循环、被风吹斜、朝向镜头全在顶点着色器里算，CPU 每帧只更新几个参数。
//   雨量小时只画前面一部分实例（按每条的随机号筛），不新建、不删。
//   屋顶遮雨：下雨时从镜头头顶往下拍一张 64×64 米、64×64 的「最高面高度图」（只画高度、不更新阴影和矩阵、不画全城铺开的实例网格（树、路灯、路桩），2～4 毫秒；只在镜头走出 12 米时重拍，站着不动不拍），
//   雨丝落到屋顶 / 骑楼 / 桥 / 室内天花板以下就不画 → 屋里不下雨、窗外照样看得到雨，没有一刀切的断面；在地下（地铁站）整个不画。
//   高度图拍不了的时候退回：进屋（avatar 判断的室内、室内模式）时镜头 6 米内不画、6～10 米慢慢淡出。
// 声音采用已有环境实录，随游戏静音设置、室内遮挡和天气变化。
// 闪电：雷雨时 6～16 秒一次，曝光和天空连闪两下（scenery.setFlash）。
// 第 ④ 步：路人打伞（一组实例的伞面 + 一组伞柄，跟着 ctx.peds 走，只给镜头 90 米内的人打，最多 160 把）；
//   车内驾驶座视角（drive.js 的 ctx.inCabin）下雨时挡风玻璃下沿两根雨刷来回刮（小雨慢、带停顿，暴雨快）。
import {makeTireWake} from './tire_wake.js?v=1012';
export function makeWeatherFX(ctx, W, scenery) {
  const {THREE} = ctx;
  const classic=new URLSearchParams(location.search).has('oldrain');
  // 在入口、雨篷、室内停留时，行人和主角的伞与雨声使用同一个遮雨判断。
  function sheltered(x,y,z) {
    if(ctx.dijingHall?.inside(x,z,y)||ctx.ground(x,z)>y+1.2)return true;
    const size=ctx.W.chunk;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const key=(Math.floor(x/size)+i)+','+(Math.floor(z/size)+j);
      const faces=ctx.city?.CK.get(key)?.streetFaces;
      if(!faces)continue;
      for(const f of faces){
        if(!f.retail||y<f.g-.55||y>f.g+1.1)continue;
        const dx=x-f.x,dz=z-f.z,d=dx*f.nx+dz*f.nz;
        if(d>-.08&&d<1.19&&Math.abs(dx*f.nz-dz*f.nx)<f.len*.5)return true;
      }
    }
    const p=ctx.__P;
    if(p&&Math.abs(x-p.x)+Math.abs(z-p.z)<1.2&&indoorNow())return true;
    return false;
  }
  // 后轮两侧的细雾共用一个点批次，纯视觉表现，不参与车体碰撞。
  const wake=makeTireWake(ctx,sheltered);
  const nMist=104,particles=new THREE.BufferGeometry(),drops=new THREE.BufferAttribute(new Float32Array(nMist*3),3);
  particles.setAttribute('position',drops);
  // 车轮后缘的薄雾用软边小水滴，避免轮胎近景放大成方格。
  const mistMat=new THREE.PointsMaterial({size:.053,color:0xc0dfed,opacity:.36,transparent:true,depthWrite:false});
  mistMat.onBeforeCompile=sh=>{
    sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 d=gl_PointCoord-.5;
      diffuseColor.a*=1.-smoothstep(.035,.48,length(d*vec2(1.16,.98)));
    `);
  };
  const spray=new THREE.Points(particles,mistMat);
  spray.frustumCulled=false;spray.visible=false;spray.name='轮胎水雾';ctx.scene.add(spray);
  function wheelMist(rn,t) {
    const s=ctx.drive?.S;
    spray.visible=!!(s&&rn>.11&&ctx.drive.vehicle!=='bike'&&ctx.getMode()==='drive'&&Math.abs(s.v)>2.2&&!s.air&&!ctx.cutscene);
    if(!spray.visible)return;
    spray.position.set(s.x,s.y+.09,s.z);spray.rotation.y=s.yaw;
    const speed=Math.min(Math.abs(s.v)/17,1.25);
    spray.material.opacity=Math.min(.41,rn*speed*.53);
    for(let i=0;i<nMist;i++){
      const phase=(t*2.6+i*.618)%1;
      const side=i%2?1:-1;
      drops.setXYZ(i,side*(.79+phase*(.48+.29*Math.sin(i*73))),phase*(1-phase)*speed*(.98+.54*Math.sin(i*43)),(s.v<0?1:-1)*(1.42+phase*2.95*speed));
    }
    drops.needsUpdate=true;
  }
  // ---------------- 雨丝 ----------------
  const N = 6000, R = 16, H = 22;
  const base = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);
  const geo = new THREE.InstancedBufferGeometry(); geo.index = base.index; geo.setAttribute('position', base.attributes.position); geo.setAttribute('uv', base.attributes.uv);
  const off = new Float32Array(N * 4); for (let i = 0; i < N; i++) {off[i * 4] = Math.random(); off[i * 4 + 1] = Math.random(); off[i * 4 + 2] = Math.random(); off[i * 4 + 3] = Math.random();}
  geo.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4)); geo.instanceCount = N;
  const RU = {uCam: {value: new THREE.Vector3()}, uT: {value: 0}, uR: {value: R}, uH: {value: H}, uSpd: {value: 12}, uLen: {value: .8}, uRain: {value: 0}, uIn: {value: 0},
    uWind: {value: new THREE.Vector2(1.2, .5)}, uRoof: {value: null}, uRoofC: {value: new THREE.Vector2()}, uRoofS: {value: 64}, uRoofOn: {value: 0}, uCol: {value: new THREE.Color('#c8d2dc')}, uA: {value: .35}};
  if (scenery && scenery.roofU) Object.assign(RU, scenery.roofU);   // 屋顶高度图的 uniform 跟 scenery 地面共用（地面头顶有遮挡的不起涟漪）
  const mat = new THREE.ShaderMaterial({uniforms: RU, transparent: true, depthWrite: false, fog: false,
    vertexShader: `uniform vec3 uCam;uniform float uT,uR,uH,uSpd,uLen,uRain,uIn,uRoofS,uRoofOn;uniform vec2 uWind,uRoofC;uniform sampler2D uRoof;attribute vec4 aOff;varying float vA;varying float vX;
void main(){
 if(aOff.w>uRain){gl_Position=vec4(2.,2.,2.,1.);vA=0.;vX=0.;return;}
 vec2 w=uCam.xz+mod(aOff.xy*2.*uR-uCam.xz,2.*uR)-uR;                 // 跟着镜头的方盒，滚动循环
 float fall=mod(aOff.z*uH+uT*uSpd*(.85+.3*aOff.w),uH);
 vec3 d=normalize(vec3(uWind.x,-uSpd,uWind.y));
 vec3 p0=vec3(w.x,uCam.y+uH*.45-fall,w.y)+vec3(uWind.x,0.,uWind.y)*(fall/uSpd);
 if(uRoofOn>.5){vec2 ru=vec2((p0.x-uRoofC.x)/uRoofS+.5,(uRoofC.y-p0.z)/uRoofS+.5);
  if(ru.x>0.&&ru.x<1.&&ru.y>0.&&ru.y<1.&&p0.y<texture2D(uRoof,ru).r+.15){gl_Position=vec4(2.,2.,2.,1.);vA=0.;vX=0.;return;}}   // 头顶有遮挡：不下
 vec3 vd=normalize(p0-cameraPosition),sd=normalize(cross(d,vd));
 float cd=length(p0-d*uLen*.5-cameraPosition);                       // 雨丝中点离镜头多远
 vec3 p=p0+sd*position.x*.0128*mix(.35,1.,smoothstep(1.,4.,cd))-d*position.y*uLen*(.36+.76*aOff.x);   // 贴着镜头的变细
 float r=length(p0.xz-uCam.xz);
 vA=(.6+.4*position.y)*(.65+.35*aOff.y)*(1.-smoothstep(.65*uR,uR,r))*smoothstep(1.2,3.2,cd)*mix(1.,smoothstep(6.,10.,r),uIn);   // 远处淡出；离镜头 3.2 米内淡出、1.2 米内不画（总策划：贴脸的几根像灰色粗棍子）；屋里 6～10 米淡出
 vX=position.x*2.;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform vec3 uCol;uniform float uA;varying float vA;varying float vX;void main(){float a=vA*uA*(1.-vX*vX);if(a<.004)discard;gl_FragColor=vec4(uCol,a);}`});
  const rain = new THREE.Mesh(geo, mat); rain.frustumCulled = false; rain.renderOrder = 10; rain.visible = false; rain.name = '雨丝';
  rain.userData.noFarCull = true; ctx.scene.add(rain);   // 远处剔除（perf.js）按物体位置算：雨丝放在原点会被当成远处物体藏掉

  // ---------------- 路人打伞 ----------------
  const NU = 160, canG = new THREE.ConeGeometry(.6, .24, 10, 1, true).translate(0, .12, 0), stickG = new THREE.CylinderGeometry(.016, .016, .95, 5).translate(0, -.47, 0);
  const umbMat = new THREE.MeshStandardMaterial({roughness: .55, side: THREE.DoubleSide}), stickMat = new THREE.MeshStandardMaterial({color: '#2a2a2a', roughness: .6});
  const umb = new THREE.InstancedMesh(canG, umbMat, NU), stick = new THREE.InstancedMesh(stickG, stickMat, NU);
  const UCOL = ['#d8342c', '#1f3f8a', '#f2c230', '#2a8a5a', '#333a44', '#e07ab0', '#f0f0f0', '#7a4bc4'].map(c => new THREE.Color(c));
  for (const m of [umb, stick]) {m.count = 0; m.frustumCulled = false; m.userData.noFarCull = true; m.name = m === umb ? '路人雨伞' : '雨伞柄'; ctx.scene.add(m);}
  umb.setColorAt(0, UCOL[0]);
  let pedH = 0, pedRef = null;
  const um = new THREE.Matrix4(), uq = new THREE.Quaternion(), ue = new THREE.Euler(), uv = new THREE.Vector3(), us = new THREE.Vector3(1, 1, 1);
  function pedY(p) {
    const P = p.p; if (P.ys) {const L = P.L; let k = 1; while (k < L.length - 1 && L[k] < p.s) k++; const t = Math.max(0, Math.min(1, (p.s - L[k - 1]) / ((L[k] - L[k - 1]) || 1))); return P.ys[k - 1] + (P.ys[k] - P.ys[k - 1]) * t;}
    if (P.y !== undefined) return P.y;
    let g = 0; try {g = ctx.ground ? ctx.ground(p.x, p.z) : 0;} catch (e) {} return Math.max(g, .5) + .15;
  }
  function umbrellas(rn, t) {
    const P = ctx.peds, k = .75 * Math.min(1, Math.max(0, (rn - .12) / .35));
    if (!pedRef) ctx.scene.traverse(o => {if (!pedRef && o.isInstancedMesh && o.material && o.material.customProgramCacheKey && /^ped/.test(String(o.material.customProgramCacheKey()))) pedRef = o;});
    if (pedRef && !pedH) {pedRef.geometry.computeBoundingBox(); pedH = pedRef.geometry.boundingBox.max.y || 1.7;}
    if (!P || !P.length || k <= 0 || !pedH || (pedRef && !pedRef.visible)) {umb.count = stick.count = 0; return;}
    const cam = ctx.camera.position; let n = 0;
    for (const p of P) {
      if (n >= NU) break; if(ctx.streetPeople?.pool?.live.has(p))continue; const dx = p.x - cam.x, dz = p.z - cam.z; if (dx * dx + dz * dz > 8100) continue;
      if (p.__u === undefined) p.__u = Math.random(); if (p.__u > k) continue;
      const ground=pedY(p);
      // 遮雨结果在近处缓存约半步。远处路人只绘制简化伞，不每帧查找雨篷。
      if(dx*dx+dz*dz<36*36){
        if(p._dryUntil===undefined||p._dryUntil<t||p._dryUntil>t+.36){
          p._dry=sheltered(p.x,ground,p.z);p._dryUntil=t+.22+p.__u*.12;
        }
        if(p._dry)continue;
      }
      const y = ground + pedH * (p.sc || 1) + .1 + .03 * Math.sin(t * 5 + p.__u * 40);
      uq.setFromEuler(ue.set(.08 * Math.sin(t * 2.3 + p.__u * 17), p.__u * 6.3, .08 * Math.cos(t * 1.9 + p.__u * 23)));
      um.compose(uv.set(p.x, y, p.z), uq, us); umb.setMatrixAt(n, um); stick.setMatrixAt(n, um); umb.setColorAt(n, UCOL[Math.floor(p.__u * 977) % UCOL.length]); n++;
    }
    umb.count = stick.count = n; umb.instanceMatrix.needsUpdate = stick.instanceMatrix.needsUpdate = true; if (umb.instanceColor) umb.instanceColor.needsUpdate = true;
  }

  // ---------------- 雨刷（车内驾驶座视角）----------------
  const wiper = new THREE.Group(); wiper.name = '雨刷'; wiper.visible = false; wiper.userData.noFarCull = true; ctx.scene.add(wiper);
  const wMat = new THREE.MeshBasicMaterial({color: '#141414'}), WARM = [];
  for (const sx of [-.3, .22]) {const piv = new THREE.Group(); piv.position.set(sx, -.4, -.95); const b = new THREE.Mesh(new THREE.BoxGeometry(.024, .6, .008).translate(0, .3, 0), wMat); b.renderOrder = 11; piv.add(b); wiper.add(piv); WARM.push(piv);}
  let wPh = 0;
  function wipers(rn, dt) {
    const on = rn > .08 && ctx.inCabin && ctx.inCabin() && ctx.getMode && ctx.getMode() === 'drive';
    wiper.visible = !!on; if (!on) {wPh = 0; return;}
    const cam = ctx.camera; wiper.position.copy(cam.position); wiper.quaternion.copy(cam.quaternion);
    const per = rn > .6 ? 1 : 1.7, pause = rn > .6 ? 0 : .9;   // 一个来回几秒；小雨刮完停一下
    wPh = (wPh + dt) % (per + pause); const x = Math.min(1, wPh / per), s = Math.sin(Math.PI * x);
    for (const piv of WARM) piv.rotation.z = 1.42 * (1 - s);   // 1.42 = 平躺在挡风玻璃下沿，0 = 竖起来
  }

  // ---------------- 屋顶高度图 ----------------
  const roofRT = new THREE.WebGLRenderTarget(64, 64, {type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true});
  const roofMat = new THREE.ShaderMaterial({side: THREE.DoubleSide,
    vertexShader: 'varying float vY;void main(){\n#include <begin_vertex>\nvec4 wp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;\n#endif\nwp=modelMatrix*wp;vY=wp.y;gl_Position=projectionMatrix*viewMatrix*wp;}',
    fragmentShader: 'varying float vY;void main(){gl_FragColor=vec4(vY,0.,0.,1.);}'});
  const roofCam = new THREE.OrthographicCamera(-32, 32, 32, -32, 0, 64); roofCam.up.set(0, 0, -1);
  const roofC = new THREE.Vector2(1e9, 1e9), clr = new THREE.Color(-1000, 0, 0), keepC = new THREE.Color();
  let roofY = 0, instT = 1e9, inst = [];
  function captureRoof(pos) {
    const r = ctx.renderer, S = ctx.scene, L = ctx.look || {};
    if (instT > 20) {instT = 0; inst = []; S.traverse(o => {if (o.isInstancedMesh) inst.push(o);});}   // 实例网格名单 20 秒刷新一次
    const hide = [L.toySky, L.nightSky, L.clouds, L.sea, rain, ...inst].filter(o => o && o.visible), vis = hide.map(o => o.visible);
    roofCam.position.set(pos.x, pos.y + 61, pos.z); roofCam.lookAt(pos.x, pos.y, pos.z); roofCam.updateMatrixWorld();
    const au = S.matrixWorldAutoUpdate, sm = r.shadowMap.autoUpdate, ov = S.overrideMaterial, fog = S.fog, rtPrev = r.getRenderTarget(), ca = r.getClearAlpha(); r.getClearColor(keepC);
    try {
      hide.forEach(o => o.visible = false); S.matrixWorldAutoUpdate = false; r.shadowMap.autoUpdate = false; S.overrideMaterial = roofMat; S.fog = null;
      r.setRenderTarget(roofRT); r.setClearColor(clr, 1); r.clear(); r.render(S, roofCam);
      roofC.set(pos.x, pos.z); RU.uRoofC.value.copy(roofC); RU.uRoof.value = roofRT.texture; RU.uRoofOn.value = 1;
    } catch (e) {RU.uRoofOn.value = 0; console.warn('rain roof', e);}
    finally {r.setRenderTarget(rtPrev); r.setClearColor(keepC, ca); S.overrideMaterial = ov; S.fog = fog; r.shadowMap.autoUpdate = sm; S.matrixWorldAutoUpdate = au; hide.forEach((o, i) => o.visible = vis[i]);}
  }

  // ---------------- 声音 ----------------
  const thunder=k=>ctx.fieldAudio?.shot('thunder',k*.36);
  // ---------------- 闪电 ----------------
  let flashT = -1, nextBolt = 8, boom = -1, boomK = 0, inK = 0;
  function flashV(t) {   // 连闪两下
    if (t < 0) return 0;
    const a = Math.exp(-t * 18) * (t < .02 ? t / .02 : 1), b = t > .16 ? Math.exp(-(t - .16) * 9) * .8 : 0;
    return Math.max(a, b);
  }
  const under = () => {const cam = ctx.camera; try {return ctx.ground ? cam.position.y < ctx.ground(cam.position.x, cam.position.z) - 2.5 : false;} catch (e) {return false;}};
  const indoorNow = () => {try {const A = ctx.avatar, I = ctx.indoor && ctx.indoor.state && ctx.indoor.state(); return !!((A && A.inside && A.inside()) || (I && I.on));} catch (e) {return false;}};

  function tick(dt) {
    dt = Math.min(dt, .25);
    const p = W.rawParams(), rn = p.rain, cam = ctx.camera, ug = under(), ind = indoorNow()||ctx.dijingHall?.inside(cam.position.x,cam.position.z,cam.position.y);
    const exposed=!(ug||ind||classic||W.sand());
    wake.tick(dt,exposed);
    wheelMist(exposed?rn*.46:0,RU.uT.value);
    inK += ((ind ? 1 : 0) - inK) * Math.min(1, dt * 3);
    // 雨丝
    rain.visible = rn > .01 && !ug && !W.sand();
    if (rain.visible) {
      RU.uCam.value.copy(cam.position); RU.uT.value += dt; RU.uRain.value = Math.min(1, rn * 1.05);
      instT += dt; if (Math.hypot(cam.position.x - roofC.x, cam.position.z - roofC.y) > 12 || Math.abs(cam.position.y - roofY) > 20) {roofY = cam.position.y; captureRoof(cam.position);}
      RU.uIn.value = RU.uRoofOn.value > .5 ? 0 : inK;
      RU.uSpd.value = 9 + 6 * rn; RU.uLen.value = classic?.55+.6*rn:.138+.289*rn; RU.uWind.value.set(.72+2.6*rn*rn+.53*Math.sin(RU.uT.value*.57),.32+1.2*rn*rn+.36*Math.cos(RU.uT.value*.38));
      const F = ctx.scene.fog; if (F) RU.uCol.value.copy(F.color).multiplyScalar(1.15).addScalar(.06 + .5 * flashV(flashT));
      RU.uA.value = classic?.3+.3*rn:.31+.16*rn;
    }
    umbrellas(ug || W.sand() ? 0 : rn, RU.uT.value || 0); wipers(ug ? 0 : rn, dt);
    // 闪电（暴雨，雨量大于 0.75）
    if (flashT >= 0) {flashT += dt; if (flashT > 1.2) flashT = -1;}
    if (rn > .75 && W.get().kind==='thunder' && !W.sand()) {nextBolt -= dt; if (nextBolt <= 0) {nextBolt = 6 + Math.random() * 10; flashT = 0; boom = .8 + Math.random() * 2.2; boomK = .6 + Math.random() * .4;}}
    if (boom >= 0) {boom -= dt; if (boom < 0) thunder(boomK * (ind ? .6 : 1));}
    scenery.setFlash(flashV(flashT) * (ind ? .45 : 1) * (ug ? 0 : 1));
    ctx.fieldRain=ug ? 0 : rn*(1-.65*inK);
  }
  (ctx.onFrame = ctx.onFrame || []).push(tick);
  return {rain, captureRoof, sheltered, state: () => ({roof: RU.uRoofOn.value, rain: rain.visible, indoor: inK, under: under(), audio: ctx.fieldAudio?.state()?.context==='running', flash: flashT})};
}

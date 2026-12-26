import {freePix} from './freepix.js?v=1012';
import {cutRoof} from './tower_well.js?v=1012';
import {paintSurface,paintLevel} from './anime.js?v=1012';
// 手工地标，按真实坐标摆：双子塔 + 世茂商场、演武大桥、中山路骑楼、海堤和鹭江道步道
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {makeMall} from './mall.js?v=1012';
import {makeLedShow} from './ledshow.js?v=1012';

export async function makeLandmarks(ctx, onp) {
  // 地编 降绘制（2026-11-30）：全城一张的大网格被 perf.js splitBig 切成 900 米一块，镜头前每块都算一次绘制（远到看不见的细东西也画）。
  // 这里按块离镜头的距离开关：护栏扶手、标线、海边栏杆柱这种细的远了不画，桥面、桥身留得远一些
  const FT = []; let ftT = 0;
  const farTiles = (m, d) => {if (m) FT.push([m, d]);};
  (ctx.onFrame = ctx.onFrame || []).push(dt => {ftT -= dt || 0; if (ftT > 0) return; ftT = .5; const P = ctx.camera && ctx.camera.position; if (!P) return;
    for (const [m, d] of FT) for (const t of m.children) {if (!t.geometry) continue;
      if (!t.__fc) {if (t.isInstancedMesh) t.computeBoundingSphere(); else if (!t.geometry.boundingSphere) t.geometry.computeBoundingSphere(); const sp = t.isInstancedMesh ? t.boundingSphere : t.geometry.boundingSphere; t.updateMatrixWorld(); t.__fc = [sp.center.clone().applyMatrix4(t.matrixWorld), sp.radius];}
      t.visible = t.__fc[0].distanceTo(P) - t.__fc[1] < d;}});
  const {THREE, scene, W, ground, cv, ctex, img, rnd, rr, pick, U, GL} = ctx;
  const V3 = THREE.Vector3;
  const tex = (c, rep = true) => ctex(c, rep);
  const M = (x, y, z, ry = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new V3(1, 1, 1));
  const ringBB = r => {let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of r) {x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z);} return [x0, z0, x1, z1];};
  const addColl = (p, y0, y1) => ctx.colliders.push({p, bb: ringBB(p), y0, y1});
  const addPlaza = (rings, ch, clear = false) => ctx.plazas.push({rings, ch, clear, bb: ringBB(rings[0])});
  const updaters = [];
  // 地编 降面数：记下这个文件自己加进场景的对象（加载时别的模块也在往场景里加，按调用栈认），最后给其中「少量、细模」的实例化楼换远景盒子（见文件末尾）
  const LMADD = new Set(), add0 = ctx.scene.add; ctx.scene.add = function (...os) {if (/landmarks\.js/.test(new Error().stack || '')) for (const o of os) LMADD.add(o); return add0.apply(this, os);};

  // ===================== 双子塔 + 世茂商场 =====================
  const TW = W.towers, TH = TW.th, cs = Math.cos(TH), sn = Math.sin(TH);
  const L2W = (lx, lz) => ({x: TW.x + lx * cs + lz * sn, z: TW.z - lx * sn + lz * cs});
  const g0 = Math.max(ground(TW.x, TW.z), 1);
  {
    const twGlass = (() => {
      const S = 1024, n = 8, cw = S / n, [c, g] = cv(S, S), [e, ge] = cv(S, S);
      g.fillStyle = '#6f8ba6'; g.fillRect(0, 0, S, S); ge.fillStyle = '#000'; ge.fillRect(0, 0, S, S);
      for (let k = 0; k < n; k++) {const gr = g.createLinearGradient(k * cw, 0, k * cw + cw, 0); gr.addColorStop(0, 'rgba(255,255,255,.05)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,.05)'); g.fillStyle = gr; g.fillRect(k * cw, 0, cw, S);}
      for (let r = 0; r < n; r++) {g.fillStyle = 'rgba(40,55,72,.35)'; g.fillRect(0, r * cw + cw * .86, S, cw * .14); g.fillStyle = 'rgba(220,232,242,.5)'; g.fillRect(0, r * cw + cw * .86, S, 2);
        for (let k = 0; k < n; k++) if (rnd() < .22) {ge.globalAlpha = rr(.25, .7); ge.fillStyle = pick(['#fff1d6', '#ffe0a8', '#e6f0ff']); ge.fillRect(k * cw + 3, r * cw + 4, cw - 6, cw * .8); ge.globalAlpha = 1;}}
      g.fillStyle = 'rgba(215,228,238,.75)'; for (let k = 0; k < n * 2; k++) g.fillRect(k * cw / 2 - 1, 0, 2, S);
      const t1 = freePix(tex(c), '塔楼玻璃'), t2 = freePix(tex(e), '塔楼玻璃'); t1.repeat.set(1 / n, 1 / n); t2.repeat.set(1 / n, 1 / n);
      return new THREE.MeshStandardMaterial({map: t1, emissiveMap: t2, emissive: '#ffffff', emissiveIntensity: 0, color: '#dde9f3', metalness: .65, roughness: .08, envMapIntensity: 1.5});
    })();
    // 塔身夜里的灯光秀：彩色渐变顺着楼层流、一道亮带从下往上扫
    const LEDU = {uLed: {value: null}, uLedOn: {value: 0}, uLedL: {value: 1}, uLedF: {value: 0}, uLedG: {value: 3}, uLedR: {value: new THREE.Vector2(1, 0)}, uTA: {value: new THREE.Vector4()}, uTB: {value: new THREE.Vector4()},
      uAx: {value: new THREE.Vector2()}, uBx: {value: new THREE.Vector2()}};   // 值由 ledshow.js 每帧填
    const TWU = Object.assign({uT: U.uTime, uN: U.uNight}, LEDU);
    const twLed = twGlass.clone();
    twLed.onBeforeCompile = s => {
      Object.assign(s.uniforms, TWU);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTW;varying vec3 vTN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTW=(modelMatrix*vec4(transformed,1.)).xyz;vTN=normalize(mat3(modelMatrix)*objectNormal);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vTW;varying vec3 vTN;uniform float uT,uN;
uniform sampler2D uLed;uniform float uLedOn,uLedL,uLedF,uLedG;uniform vec2 uLedR,uAx,uBx;uniform vec4 uTA,uTB;
// 大屏投影（第二轮）：顺着镜头方向投（uLedR = 镜头的右方向，水平），从哪个方向看都是一整幅正着的画、没有接缝重影；
// 画面上左边那座塔播左半幅、右边那座播右半幅（uLedL：A 塔在左 = 1），两塔拼成一幅画。不依赖 UV；两塔在画面里前后重叠时 uLedF=1，每座塔都播整幅（横向压窄）
vec3 ledSample(vec3 P,out float um){
  vec2 p=P.xz;bool a=distance(p,uTA.xy)<distance(p,uTB.xy);vec4 T=a?uTA:uTB;vec2 X=a?uAx:uBx;
  float x=dot(p-T.xy,uLedR);um=x;float u=clamp((x-X.x)/max(X.y-X.x,1.),0.,1.),v=clamp((P.y-T.z)/(T.w-T.z),0.,1.);
  bool lf=a?(uLedL>.5):(uLedL<.5);
  return texture2D(uLed,uLedF>.5?vec2(u,v):vec2((lf?0.:.5)+u*.5,v)).rgb;}`).replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=1.-.55*uLedOn;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  {float y=vTW.y;vec3 led=mix(vec3(.9,.95,1.),.55+.45*cos(6.2832*(vec3(0.,.33,.67)+y*.0025-uT*.05)),.55);
   float fl=smoothstep(.8,1.,fract(y/3.3));float w=exp(-pow(fract(y/170.-uT*.09)-.5,2.)*70.);float sw=.5+.5*sin((vTW.x+vTW.z)*.06-uT*1.1);
   float tide=sin(.048*y+.011*(vTW.x-vTW.z)-uT*.61);
   vec3 sail=mix(vec3(.037,.62,1.3),vec3(.535,.152,.78),.51+.46*tide);
   sail=mix(sail,vec3(1.15,.57,.22),smoothstep(.75,.999,tide));
   float ribbon=pow(max(tide,0.),22.);
   totalEmissiveRadiance+=uN*((fl*(.22+.37*sw)+w*.19)*sail+led*.11*w+sail*(.031+.235*ribbon))*(1.-uLedOn);
   if(uLedOn>.001){float um;vec3 sc=ledSample(vTW,um);
     // 第三轮：像装在幕墙上的 LED 灯条——每层楼中间一条亮带、楼板处暗，竖梃（约 1.5 米一根）处暗，幕墙结构线隐约可见；远了线条按平均亮度淡掉免得闪
     float fy=fract(vTW.y/4.2),band=.3+.7*(1.-smoothstep(.16,.46,abs(fy-.5)));
     float mu=fract(um/1.5),mul=mix(.42,1.,smoothstep(.0,.07,min(mu,1.-mu)));
     float farY=clamp(fwidth(vTW.y/4.2)*2.,0.,1.),farX=clamp(fwidth(um/1.5)*2.,0.,1.);
     sc*=mix(band,.72,farY)*mix(mul,.9,farX);
     totalEmissiveRadiance+=sc*uLedG*uLedOn;}}`);
    };
    twLed.customProgramCacheKey = () => 'twled';
    const finMat = new THREE.MeshStandardMaterial({color: '#e9eef2', metalness: .85, roughness: .25, emissive: '#d6ecff', emissiveIntensity: 0, side: THREE.DoubleSide});
    const drumMat = new THREE.MeshStandardMaterial({color: '#eef1f3', metalness: .6, roughness: .3});
    const mallGlass = (() => {
      const S = 512, n = 8, cw = S / n, [c, g] = cv(S, S), [e, ge] = cv(S, S); g.fillStyle = '#3a5264'; g.fillRect(0, 0, S, S); ge.fillStyle = '#000'; ge.fillRect(0, 0, S, S);
      for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) {const x = k * cw, y = r * cw, gr = g.createLinearGradient(0, y, 0, y + cw); gr.addColorStop(0, '#6f8ea6'); gr.addColorStop(.5, '#2f4658'); gr.addColorStop(1, '#25384a'); g.fillStyle = gr; g.fillRect(x + 3, y + 3, cw - 6, cw - 6);
        if (rnd() < .6) {ge.globalAlpha = rr(.35, 1); ge.fillStyle = pick(['#ffe2b0', '#fff1d6', '#ffd08a', '#f6f0ff']); ge.fillRect(x + 3, y + cw * .25, cw - 6, cw * .72); ge.globalAlpha = 1;}}
      g.fillStyle = '#d9dde0'; for (let k = 0; k <= n; k++) {g.fillRect(k * cw - 2, 0, 4, S); g.fillRect(k * cw + cw / 2 - 1, 0, 2, S);} for (let r = 0; r <= n; r++) g.fillRect(0, r * cw - 2, S, 4);
      const t1 = freePix(tex(c), '塔楼玻璃'), t2 = freePix(tex(e), '塔楼玻璃'); t1.repeat.set(1 / n, 1 / n); t2.repeat.set(1 / n, 1 / n);
      return new THREE.MeshStandardMaterial({map: t1, emissiveMap: t2, emissive: '#ffffff', emissiveIntensity: 0, metalness: .45, roughness: .15, envMapIntensity: 1.2});
    })();
    ctx.onTod.push(t => {const n = t.night; finMat.emissiveIntensity = n * .7; twGlass.emissiveIntensity = n * 1.2; twLed.emissiveIntensity = n * 1.2; mallGlass.emissiveIntensity = n * 1.3;});
    const twMeshes = [];
    // 生图建模：Blender 重建的双子塔 + 商场 + 帆形副楼（assets/bld/towers.glb，tools/v2/bld/b_towers.py），坐标系和旧 towers.glb / mall.glb 一样，一个文件替代两个。
    // 材质自带 userData.toy；两座塔的玻璃（tw_a_glass / tw_b_glass）换成带夜间灯光秀的版本；lit（商场里的暖光面）夜里亮
    const ledOf = m0 => {const m = m0.clone(); m.userData.toy = true; m.envMapIntensity = 1.1; m.onBeforeCompile = twLed.onBeforeCompile; m.customProgramCacheKey = () => 'twled-bld'; return m;};
    const gl = await GL.loadAsync('../assets/bld/towers.glb?v=1012');
    gl.scene.position.set(TW.x, g0 - .5, TW.z); gl.scene.rotation.y = TH; gl.scene.updateMatrixWorld(true);
    const ledM = new Map(), litMs = new Set(), TWPLAIN = [];
    gl.scene.traverse(o => {
      if (!o.isMesh) return; const nm = o.name || o.parent?.name || '';
      let mat = o.material; mat.userData.toy = true;
      if (/^tw_[ab]_glass/.test(nm)) {if (!ledM.has(mat)) ledM.set(mat, ledOf(mat)); mat = ledM.get(mat);}
      else if (mat.userData.lit && !litMs.has(mat)) {litMs.add(mat); mat.emissive = mat.color.clone(); mat.emissiveIntensity = 0;}
      else if (mat.userData.glass) {mat.envMapIntensity = .9; paintSurface(ctx, mat, 'glass');}
      const gw = o.geometry.clone().applyMatrix4(o.matrixWorld);
      // 生图建模（性能，2026-11-30）：素色不透明的部件（173 个，没有贴图、不是玻璃、不发光）合成一个顶点色网格，原来每个部件一次绘制、全城都看得见这一大串
      if (!/^tw_[ab]_glass/.test(nm) && mat.isMeshStandardMaterial && !mat.userData.glass && !mat.userData.lit && !mat.map && !mat.emissiveMap && !mat.transparent) TWPLAIN.push([gw, mat, /^tw_fins/.test(nm)]);
      else {const m = new THREE.Mesh(gw, mat); m.name = nm; m.castShadow = m.receiveShadow = true; scene.add(m); if (/^tw_[ab]_glass/.test(nm)) twMeshes.push(m);}
      // 碰撞：帆形副楼和圆鼓按贴地那一圈的凸包挡人（商场本身能走进去，由 MALL.blocker 管）
      if (/^(sail_glass|drum_glass)/.test(nm)) {
        const pa = gw.attributes.position, P2 = []; let yMin = 1e9;
        for (let k = 0; k < pa.count; k++) if (pa.getY(k) < g0 + 12) {P2.push([pa.getX(k), pa.getZ(k)]); yMin = Math.min(yMin, pa.getY(k));}
        if (P2.length > 2) {
          P2.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
          const cr = (o_, a, b) => (a[0] - o_[0]) * (b[1] - o_[1]) - (a[1] - o_[1]) * (b[0] - o_[0]);
          const lo = [], hi = []; for (const q of P2) {while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q);}
          for (let k = P2.length - 1; k >= 0; k--) {const q = P2[k]; while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q);}
          const hull = lo.slice(0, -1).concat(hi.slice(0, -1));
          // 地编 12-12 空气墙返修：帆形副楼是架空体块（最低点离地 9 米），原来碰撞从地面一直挡上去，底下的路成了看不见的墙 → 最低点离地 3 米以上的，碰撞只从最低点往上算
          if (hull.length > 2) {if (yMin > g0 + 3 && !/[?&]oldsail\b/.test(location.search)) addColl(hull, yMin - .3, g0 + 400); else addColl(hull);}
        }
      }
    });
    if (TWPLAIN.length) {   // 顶点色 = 材质颜色；材质本身的自发光（少数部件有）放进 aEm，着色器里加回去；粗糙度 / 金属度取个中间值（玩具风哑光）
      const gs = TWPLAIN.map(([g, m, fin]) => {g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
        const n = g.attributes.position.count, ca = new Float32Array(n * 3), ea = new Float32Array(n * 3), e = m.emissive ? m.emissive.clone().multiplyScalar(m.emissiveIntensity ?? 1) : new THREE.Color(0, 0, 0);
        for (let i = 0; i < n; i++) {ca[i * 3] = m.color.r; ca[i * 3 + 1] = m.color.g; ca[i * 3 + 2] = m.color.b; ea[i * 3] = e.r; ea[i * 3 + 1] = e.g; ea[i * 3 + 2] = e.b;}
        g.setAttribute('color', new THREE.BufferAttribute(ca, 3)); g.setAttribute('aEm', new THREE.BufferAttribute(ea, 3));
        // 保留原模型银色塔冠和竖鳍的身份，合批后仍可逐段亮灯。
        const strips=new Uint8Array(n);
        if(fin) strips.fill(1);
        g.setAttribute('aStrip',new THREE.BufferAttribute(strips,1));return g;});
      const pm = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .6, metalness: .12, envMapIntensity: .6}); pm.userData.toy = true;
      pm.onBeforeCompile = s => {s.uniforms.uTwang=paintLevel(ctx);s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aEm;\nattribute float aStrip;\nuniform vec4 uTwang;\nvarying vec3 vEm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEm = aEm + vec3(.53,2.4,2.15)*aStrip*uTwang.w*(.084*smoothstep(25.,65.,position.y)+smoothstep(.856,.91,position.y/mix(301.5,262.2,step(-640.,position.x))));');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEm;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vEm;');};
      pm.customProgramCacheKey = () => 'towers-plain';
      const m = new THREE.Mesh(cutRoof(THREE,mergeGeometries(gs),TW), pm); m.name = 'towers_plain'; m.castShadow = m.receiveShadow = true; scene.add(m);
    }
    ctx.onTod.push(t => {for (const m of ledM.values()) m.emissiveIntensity = t.night * 1.2; for (const m of litMs) m.emissiveIntensity = .9 * t.night;});
    try {ctx.ledShow = makeLedShow(ctx, {meshes: twMeshes, U: LEDU, th: TH});} catch (e) {console.warn('双子塔大屏没起来', e);}   // UI设计：夜景 LED 大屏
    onp(.2);
    onp(.35);
    // 东南角的椭圆穹顶裙房：新模型里有了，这里只留碰撞
    // 地编 12-12 空气墙返修：生图建模 Blender 重建的 towers.glb 里东南角已经没有这个穹顶了（实地是一片路面、树），这圈碰撞成了马路上看不见的墙（车道从中间穿过）→ 不再加；?olddome 恢复
    if (/[?&]olddome\b/.test(location.search)) {const r = []; for (let k = 0; k < 24; k++) {const a = k / 24 * Math.PI * 2, q = L2W(122 + Math.cos(a) * 28.5, -10 + Math.sin(a) * 21.5); r.push([q.x, q.z]);} addColl(r);}
    // 正门玻璃门厅 + 门头字
    const ENTM = new THREE.MeshStandardMaterial({emissive: '#ffffff', emissiveIntensity: .2, roughness: .1, metalness: .3}), ENTSIGN = [];
    {const fr = new THREE.MeshStandardMaterial({color: '#f4f3ef', roughness: .35, metalness: .1}), put = (g, m, lx, y, lz, ry = 0) => {const p = L2W(lx, lz), o = new THREE.Mesh(g, m); o.position.set(p.x, g0 - .5 + y, p.z); o.rotation.y = TH + ry; o.castShadow = true; scene.add(o); return o;};
      const [c, g] = cv(512, 320); g.fillStyle = '#1d2a33'; g.fillRect(0, 0, 512, 320);
      for (let k = 0; k < 6; k++) {const x = 8 + k * 83; const gr = g.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, '#c9b48c'); gr.addColorStop(1, '#7a6748'); g.fillStyle = gr; g.fillRect(x, 8, 77, 304); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, 8, 77, 60);
        g.fillStyle = '#e7e9ea'; g.fillRect(x + 37, 8, 3, 304); g.fillRect(x, 200, 77, 4);}
      const [e, ge] = cv(512, 320); ge.fillStyle = '#000'; ge.fillRect(0, 0, 512, 320); ge.fillStyle = '#ffe6bf'; for (let k = 0; k < 6; k++) ge.fillRect(10 + k * 83, 10, 73, 300);
      ENTM.map = tex(c, false); ENTM.emissiveMap = tex(e, false); ENTM.needsUpdate = true;
      put(new THREE.PlaneGeometry(16, 6.8), ENTM, 5, 3.4, -54.9, Math.PI);
      put(new THREE.BoxGeometry(18, 1, 3), fr, 5, 7.3, -53.5); put(new THREE.BoxGeometry(1, 7.8, 3), fr, -3.5, 3.9, -53.5); put(new THREE.BoxGeometry(1, 7.8, 3), fr, 13.5, 3.9, -53.5);
      for (const lx of [-2.9, 12.9]) put(new THREE.PlaneGeometry(2.8, 6.8), ENTM, lx, 3.4, -53.5, lx < 5 ? -Math.PI / 2 : Math.PI / 2);
      const [nc, ng] = cv(1024, 128); ng.clearRect(0, 0, 1024, 128); ng.fillStyle = '#ffffff'; ng.font = 'bold 92px "Microsoft YaHei","SimHei",sans-serif'; ng.textAlign = 'center'; ng.textBaseline = 'middle'; ng.fillText('厦门海峡世茂广场', 512, 66);
      const nm = new THREE.MeshStandardMaterial({map: tex(nc, false), transparent: true, emissive: '#ffffff', emissiveMap: tex(nc, false), emissiveIntensity: .3, depthWrite: false}); ENTSIGN.push(nm);
      put(new THREE.PlaneGeometry(16, 2), nm, 5, 9.6, -52.1, Math.PI);}
    // 首层店招：世茂 Emall 里真实的店名 + 业态字
    {const NM = ['泡泡玛特', '达美乐比萨', '太哼冰室', 'BOLON', '万达影城', 'The Green Party', '咖啡', '珠宝', '服饰', '运动', '美妆', '童装', '餐厅', '眼镜', '书店', '甜品'];
      const Wd = 512, Hh = 80, [c, g] = cv(Wd, Hh * NM.length); NM.forEach((t, k) => {const y = k * Hh, bg = ['#151515', '#f4f1ea', '#1f3b57', '#8c1d18', '#2b2b2b', '#e9e2d4'][k % 6], fg = ['#ffffff', '#1d1d1d', '#f2e3b3', '#ffffff', '#e8c46a', '#7a2a1a'][k % 6];
        g.fillStyle = bg; g.fillRect(0, y, Wd, Hh); g.fillStyle = fg; g.font = `bold ${/^[A-Za-z ]+$/.test(t) ? 52 : 56}px "Microsoft YaHei","SimHei",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const sx = Math.min(1, (Wd - 40) / g.measureText(t).width); g.save(); g.translate(Wd / 2, y + Hh / 2 + 2); g.scale(sx, 1); g.fillText(t, 0, 0); g.restore();});
      const sm = new THREE.MeshStandardMaterial({map: tex(c, false), emissive: '#ffffff', emissiveMap: tex(c, false), emissiveIntensity: .15, roughness: .5}); ENTSIGN.push(sm); const gs = []; let k = 0;
      const add = (lx, lz, ry) => {const n = k++ % NM.length, pg = new THREE.PlaneGeometry(6.4, 1.0), uv = pg.attributes.uv; for (let v = 0; v < uv.count; v++) uv.setY(v, 1 - (n + 1 - uv.getY(v)) / NM.length); const p = L2W(lx, lz); pg.applyMatrix4(M(p.x, g0 - .5 + 6.28, p.z, TH + ry)); gs.push(pg);};
      for (let x = -74; x <= 74; x += 11.5) {if (Math.abs(x - 5) < 12) continue; add(x, -52.06, Math.PI); add(x, 46.06, 0);}
      for (let z = -26; z <= 20; z += 11.5) {add(-98.06, z, -Math.PI / 2); add(98.06, z, Math.PI / 2);}
      scene.add(new THREE.Mesh(mergeGeometries(gs), sm));}
    ctx.onTod.push(t => {ENTM.emissiveIntensity = .25 + t.night * 1.1; ENTSIGN.forEach(m => m.emissiveIntensity = .2 + t.night * 1.3);});
    // 屋顶花园、两塔之间的玻璃中庭：新模型（towers.glb）里有了
    // 外墙大屏
    {const [c, g] = cv(512, 160); const gr = g.createLinearGradient(0, 0, 512, 160); gr.addColorStop(0, '#1b2a6b'); gr.addColorStop(.5, '#c2337a'); gr.addColorStop(1, '#f2a33a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 160);
      for (let k = 0; k < 14; k++) {g.fillStyle = `rgba(255,255,255,${rr(.05, .25)})`; g.beginPath(); g.arc(rnd() * 512, rnd() * 160, rr(10, 60), 0, 7); g.fill();} g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < 160; y += 3) g.fillRect(0, y, 512, 1);
      const sm = new THREE.MeshStandardMaterial({color: '#111', map: tex(c, false), emissive: '#ffffff', emissiveMap: tex(c, false), emissiveIntensity: .25, roughness: .3});
      ctx.onTod.push(t => {sm.emissiveIntensity = .35 + t.night * 1.4;});
      for (const [lx, lz, ry] of [[-30, -36.45, Math.PI], [40, -36.45, Math.PI], [0, 32.45, 0]]) {const p = L2W(lx, lz), m = new THREE.Mesh(new THREE.PlaneGeometry(30, 6.5), sm); m.position.set(p.x, g0 + 27.2, p.z); m.rotation.y = TH + ry; m.translateZ(.25); scene.add(m);
        const f = new THREE.Mesh(new THREE.BoxGeometry(31, 7.5, .3), new THREE.MeshStandardMaterial({color: '#2a2d31', roughness: .5})); f.position.set(p.x, g0 + 27.2, p.z); f.rotation.y = TH + ry; f.translateZ(-.2); scene.add(f);}}
    // 入口弧形雨棚：新模型里有了
    // 塔下花岗岩广场（画进地面贴图）+ 商场和帆形裙楼挡人
    const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([a, b]) => {const q = L2W(a, b); return [q.x, q.z];});
    addPlaza([rect(-230, 160, -110, 90)], 'foot');
    // 商场：能走进去（旧版的室内整体搬过来：三层走廊、中庭、扶梯、天窗、白鹭雕塑、灯球）
    const MALL = makeMall(ctx);
    ctx.MALL = MALL;
    // A 塔（300 米那栋）里面：电梯上 37F 康莱德空中大堂、45F 海景套房、55F 云上厦门观光厅、58F 户外空中步道（tower.js）
    // 加载提速（生图建模）：A 塔室内（tower.js）+ 大门招牌挪到开场后的后台任务（ctx.deferBuild）；玩家开局就在塔边（读档在里面）时 main.js 会在开场前先建好
    (ctx.deferBuild = ctx.deferBuild || []).push({name: '双子塔室内', x: TW.x, z: TW.z, r: 320, run: async () => {
    try {const tall = twMeshes.reduce((a, m) => {m.geometry.computeBoundingBox(); return !a || m.geometry.boundingBox.max.y > a.geometry.boundingBox.max.y ? m : a;}, null); const {makeTowerInterior} = await import('./tower.js?v=1012'); ctx.towerA = await makeTowerInterior(ctx, {TW, MALL, mesh: tall});} catch (e) {console.error('双子塔室内', e);}
    try {const {makeEntranceSigns} = await import('./entrance_signs.js?v=1012'); ctx.entranceSigns = makeEntranceSigns(ctx);} catch (e) {console.error('大门招牌', e);}
    }});
    // 商场走廊里能玩的东西：小火车、抓娃娃、打地鼠、投篮、美食广场、影城……（mall_more.js）
    (ctx.deferBuild ||= []).push({name:'世茂商场活动', x:TW.x, z:TW.z, r:740, run:async()=>{
    try {const {makeMallMore} = await import('./mall_more.js?v=1012'); ctx.mallMore = makeMallMore(ctx, MALL);} catch (e) {console.error('商场里的玩意', e);}
    // 地编 12-11：商场室内（约 53 MB）离开 700 米、看不见时压缩释放，走近 560 米内分帧还原（geo_sleep.js）
    try {const {makeGeoSleep} = await import('./geo_sleep.js?v=1012'); makeGeoSleep(ctx, {name: '商场室内', group: MALL.inner, x: TW.x, z: TW.z});} catch (e) {console.error('商场室内睡眠', e);}
    }});
    // 大门看得见（地编 D7）：门头招牌、地面发光引导、商场里去 A 塔电梯的指路、A 塔 3号入口（entrance_signs.js，位置取自 entrances.js）
    // 大门招牌（entrance_signs.js）要用到 ctx.towerA，跟 A 塔室内一起放进上面那个后台任务里建
    // 新引擎曝光和环境光不一样：室内自发光压一压
    MALL.ceilM.emissiveIntensity = .45; MALL.whiteM.emissiveIntensity = .2; MALL.floorM.emissiveIntensity = .2; MALL.floorM.envMapIntensity = .9; MALL.shopM.emissiveIntensity = .6; MALL.ceilM.color.set('#d8d4cc');
    ctx.surfaces.push((x, z, y) => MALL.surface(x, z, y));
    (ctx.blockers = ctx.blockers || []).push(MALL.blocker);
    (ctx.pedPaths = ctx.pedPaths || []).push(...MALL.paths.map(q => ({p: q.p.X.map((x, i) => [x, q.p.Z[i]]), y: q.p.Y[0], w: q.w, n: Math.max(2, Math.round(q.n / 3))})));
    (ctx.onWalk = ctx.onWalk || []).push((P, dt) => {const e = MALL.escAt(P.x, P.z); if (!e) return; const v = .5 * e.dir * dt; P.x += sn * v; P.z += cs * v;});
    updaters.push((dt, cam) => {const near = Math.hypot(cam.position.x - TW.x, cam.position.z - TW.z) < 400 && cam.position.y < MALL.Y0 + 60; MALL.inner.visible = near; if (near) MALL.escTick(U.uTime.value);});
    ctx.areas = ctx.areas || [];
    ctx.areas.push({name: '世茂海峡大厦', x: TW.x, z: TW.z, r: 220});
    const door = L2W(5, -78);
    ctx.spots.push({name: '世茂广场', sub: '厦门海峡世茂广场 · 双子塔', x: door.x, z: door.z, yaw: Math.atan2(sn, cs)});
  }
  onp(.45);

  // ===================== 演武大桥 + 两头的匝道高架 =====================
  // 地编 Claude 2026-12-06 高架统一重做（任务书 docs/会话笔记/高架统一重做_任务书.md）：全城车行高架改由 viaduct.js / viaduct_core.js 一条流程生成；
  //   下面这一大段原样留着对比：网址带 ?olddeck 看 v=654 的样子，?olddeck=539 / ?olddeck=537 看更早的
  if (!/[?&]olddeck/.test(location.search)) {const {buildViaducts} = await import('./viaduct.js?v=1012'); await buildViaducts(ctx, {farTiles, updaters});}
  else {
    // 高度在数据管线里按 OSM 节点连接算好了（落地点、跨不跨路、匝道顺坡爬到主线）
    // 地编（2026-12-02，用户反馈「路上会有这样的东西挡住」，思明南路口那截一人高的灰墙 + 三角梅）：OSM 的人行桥里有一批桥面只比地面高 0~4 米、底下是陆地的
    //   （真天桥跨路要 5 米以上净空；这些是高度算低了 / 本来就在地面上的步道），画出来就是横在路口、人行道上的一截矮墙加护栏花槽，人车都过不去。
    //   规则：人行桥全程净空 < 4.5 米、一半以上落在陆地（地面 > 1.5 米，水面低于 1）上、两头也没接着高的桥（不是天桥的坡道）——不画、不挡，当地面步道
    const clr = d => {let mx = 0, land = 0, n = 0; for (let k = 0; k < d.p.length; k++) {const a = d.p[k], b = d.p[Math.min(k + 1, d.p.length - 1)]; for (let f = 0; f < 1; f += .25) {const x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, y = a[2] + (b[2] - a[2]) * f, g = ground(x, z); n++; mx = Math.max(mx, y - Math.max(g, 0)); if (g > 1.5) land++;}} return {mx, land: land / n};};
    const DC = W.decks.map(clr), ends = d => [d.p[0], d.p[d.p.length - 1]];
    const lowFoot = W.decks.map((d, i) => d.k === 'foot' && DC[i].mx < 4.5 && DC[i].land > .5 && !W.decks.some((e, j) => j !== i && DC[j].mx >= 4.5 && ends(d).some(a => e.p.some(b => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.5))));
    // 每条桥面对回 OSM 的路名、ref、等级、单行（tools/v2/deck_meta.py 从 raw/osm3/osm.json 生成，和 world.json decks 一一对应）
    const META = await fetch('data/deck_meta.json?v=1012').then(r => r.json()).catch(() => []);
    // 地编 2026-12-03 高架按走廊手工设计（用户：「按照真实地图，真实高架情况」）：data/viaduct_design.json（tools/v2/viaduct_design.py 生成）里有的桥面，
    //   中线用设计好的线代替（双幅主线拉开留中央隔离带、匝道从外侧按渐变段分出去），车道数照设计；高度、护栏、分流鼻、桥墩、碰撞照下面的标准流程。?olddesign 看原来的 OSM 线
    const DESIGN = /olddesign|[?&]olddeck=5|[?&]oldstd(&|$)/.test(location.search) ? new Map() : new Map(((await fetch('data/viaduct_design.json', {cache: 'no-cache'}).then(r => r.json()).catch(() => ({}))).roads || []).map(r => [r.id, r]));
    // 地编 2026-12-03（求解器判主线，湖滨西路南）：OSM 里同一条匝道画了两遍（#179613790 和 #912621818 起点差 9 米、终点同一点、一路叠着），两条各自求高度、各自做墙，
    //   就成了互相插着的两块桥面。车行桥面两两比：一条八成以上的点落在另一条路面里、另一条也有六成以上落在它上面——只画长的那条（另一条不画、不挡，和矮天桥一样记进 _lowFootDecks）。?olddup 看原来的
    if (!/olddup/.test(location.search)) {const on = (A, B) => {let k = 0; for (const [x, z] of A.p) {let ok = false; for (let i = 0; i + 1 < B.p.length && !ok; i++) {const [ax, az] = B.p[i], [bx, bz] = B.p[i + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < B.w / 2) ok = true;} if (ok) k++;} return k / A.p.length;};
      const len = d => d.p.reduce((a, q, k) => k ? a + Math.hypot(q[0] - d.p[k - 1][0], q[1] - d.p[k - 1][1]) : 0, 0), bb = d => {let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of d.p) {x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z);} return [x0, z0, x1, z1];};
      const CI = W.decks.map((d, i) => i).filter(i => W.decks[i].k !== 'foot' && !lowFoot[i]), BB = CI.map(i => bb(W.decks[i])); let nd = 0;
      for (let a = 0; a < CI.length; a++) for (let b = a + 1; b < CI.length; b++) {const A = W.decks[CI[a]], B = W.decks[CI[b]], ba = BB[a], bq = BB[b]; if (lowFoot[CI[a]] || lowFoot[CI[b]] || ba[2] < bq[0] - 5 || bq[2] < ba[0] - 5 || ba[3] < bq[1] - 5 || bq[3] < ba[1] - 5) continue;
        const my = d => d.p.reduce((t, q) => t + q[2], 0) / d.p.length, bus = i => (META[i] || {}).svc === 'bus'; if (Math.abs(my(A) - my(B)) > 3 || bus(CI[a]) !== bus(CI[b])) continue;   // 上下叠着的（BRT 架在车行高架上方）不算重复
        const ab = on(A, B), bA = on(B, A); if (Math.max(ab, bA) < .8 || Math.min(ab, bA) < .6) continue;
        lowFoot[len(A) >= len(B) ? CI[b] : CI[a]] = true; nd++;}
      ctx._deckDup = nd;}
    ctx._lowFootDecks = lowFoot.reduce((a, v, i) => (v && a.push(i), a), []);
    const ways = []; W.decks.forEach((d, i) => {if (lowFoot[i]) return; const D = DESIGN.get((META[i] || {}).id), P = D ? D.p : d.p; ways.push({p: P.map(q => [q[0], q[1]]), y: P.map(q => q[2]), w: d.w, layer: d.layer, main: d.k === 'main', foot: d.k === 'foot', lanes: d.lanes, di: i, m: META[i] || {}, des: D || null});});
    for (const w of ways) {w.L = [0]; for (let k = 1; k < w.p.length; k++) w.L.push(w.L[k - 1] + Math.hypot(w.p[k][0] - w.p[k - 1][0], w.p[k][1] - w.p[k - 1][1]));}
    // ===== 地编 2026-12-03 高架标准断面（用户：「高架道路大小不一样，宽窄程度不一样」）=====
    //   每车道 3.5 米 + 两侧路肩各 0.5 米 + 护栏各 0.5 米：桥面宽 = 车道数 × 3.5 + 2 米。车道数：同一条路（同名 / 同 ref、同等级、同单双向）里 OSM 有标 lanes 的取众数 → 没名字的用自己标的 →
    //   等级默认：匝道（_link）1 条（另加 3 米应急车道，桥面 8.5 米）；trunk / primary 单行 3 条、双向 4 条；secondary / tertiary 单行 2 条、双向 2 条；trunk / primary / secondary 单向主线最少 3 条。BRT、service 小路、人行天桥照原宽（BRT 车站、公交按它摆）。
    //   同一条路全程一个宽度；只在首尾相接、宽度不同的接口两边各 60 米渐变（见求解器后面「渐变」）。?oldstd 看原来的
    const OLDDECK_ = /[?&]olddeck=5/.test(location.search), STD = !OLDDECK_ && !/[?&]oldstd(&|$)/.test(location.search);
    if (STD) {const grp = w => (w.m.nm || w.m.ref || '') + '|' + (w.m.hw || '').replace('_link', '') + (/_link/.test(w.m.hw || '') ? 'L' : ''), one = w => w.m.one === 'yes' || w.m.one === '-1';
      const G = new Map(); for (const w of ways) {if (w.foot || !(w.m.nm || w.m.ref) || !w.m.ln) continue; const k = grp(w) + (one(w) ? '1' : '2'); if (!G.has(k)) G.set(k, []); G.get(k).push(w.m.ln);}
      const mode = a => {const c = {}; let b = a[0]; for (const v of a) {c[v] = (c[v] || 0) + 1; if (c[v] > c[b]) b = v;} return b;};
      let ns = 0; for (const w of ways) {if (w.foot || w.m.svc === 'bus' || /^(service|living_street|footway|path|cycleway)/.test(w.m.hw || '')) continue;
        const h = (w.m.hw || '').replace('_link', ''), link = /_link/.test(w.m.hw || ''), o = one(w) || w.main && !w.m.hw;
        let ln = ((w.m.nm || w.m.ref) && G.has(grp(w) + (o ? '1' : '2')) ? mode(G.get(grp(w) + (o ? '1' : '2'))) : 0) || w.m.ln;   /* 同一条路一律取众数（OSM 个别段标的车道数不一样也不跟，全程一个宽度） */
        if (!ln) ln = link ? 1 : /^(trunk|primary|motorway)$/.test(h) ? (o ? 3 : 4) : (o ? 2 : 2);
        if (!link && o && /^(trunk|primary|secondary|motorway)$/.test(h)) ln = Math.max(ln, 3);
        if (w.des) ln = w.des.lanes;   // 手工设计的走廊：车道数照设计   // 总策划 12-03（用户：「高架路是不是太窄了，只能一辆车通过」）：主线单向不少于 3 车道
        w.stdLanes = ln; w.stdOne = o; w.w0 = w.w; w.stdEmg = link && ln === 1 ? 3 : 0;   // 单车道匝道：1 车道 3.5 + 右侧应急车道 3 米，桥面 8.5 米，能并排两辆车、能超车
        w.w = ln * 3.5 + w.stdEmg + 2; ns++;}
      ctx._deckStd = ns;}
    ctx._deckWays = ways;   // 检查脚本用（check_viaducts.js 的 f 类：同一条路宽度、收窄段）
    // 桥面：沥青面 + 侧面 + 两边护栏（混凝土矮墙 + 钢管扶手），桥墩每 30 米一对
    // ?olddeck=539 看 v=539 的样子；?olddeck=537 看 v=538 之前的样子（对比截图用）；单写 ?olddeck 是 v=654 的这一段
    const OLDDECK = /[?&]olddeck=5/.test(location.search), OLD537 = /[?&]olddeck=537/.test(location.search);
    const asph = img('asphalt_02'), deckMat = new THREE.MeshStandardMaterial({map: asph, roughness: .85, color: '#9a9a9a'});
    ctx.onTod.push(t => {deckMat.emissive.set('#3a2e20'); deckMat.emissiveIntensity = OLDDECK ? t.night * .9 : 0;});
    // 地编 v=540（用户：「高架的材质跟公路的材质要一样」）：桥面和地面马路用同一套路面——city.js 地形着色器里车行道那一层原样搬过来：
    //   同一张沥青贴图、按世界坐标 1/6 平铺、×0.55 再混 25% 中灰、大块明暗起伏、粗糙度 0.82（夜里湿一点）、夜里一样吃城市灯光图、沙盘模式一样变浅
    //   原来桥面是贴图 × #9a9a9a（暗一档、偏暖），夜里另外加一层橙色自发光，和地面马路一眼就分得出来
    if (!OLDDECK) {
      deckMat.map = null; deckMat.color.set('#ffffff'); deckMat.roughness = .82;
      deckMat.onBeforeCompile = s => {
        Object.assign(s.uniforms, {tLight: U.tLight, uLB: U.uLB, uNight: U.uNight, uSand: U.uSand, t_asph: {value: asph}});
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW;uniform sampler2D tLight,t_asph;uniform vec4 uLB;uniform float uNight,uSand;float gRough;vec3 gGlow;
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5),b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5),c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5),d=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5);return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}`)
          .replace('#include <map_fragment>', `{vec2 p=vW.xz;float big=n2(p*.013)*.6+n2(p*.05)*.4;
 vec3 c=mix(texture2D(t_asph,p/6.).rgb*.55,vec3(.16,.16,.16),.25)*mix(.92,1.05,big)*mix(.9,1.06,big);
 gRough=.82-uNight*.3;
 diffuseColor.rgb=mix(c,vec3(.93,.93,.91)*mix(.96,1.03,big),uSand);
 gGlow=c*uNight*(.08+texture2D(tLight,(vW.xz-uLB.xy)/uLB.zw).rgb*2.2);}`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=gRough;')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gGlow;');
      };
      deckMat.customProgramCacheKey = () => 'deckRoad';
    }
    const concrete = new THREE.MeshStandardMaterial({color: '#75746e', roughness: .9}); concrete.userData.toy = true;   // 桥身侧面、桥墩：中灰素色（玩具风；比防撞墙深一档，两样分得开；原来的混凝土贴图发黄）
    const railMat = new THREE.MeshStandardMaterial({color: '#e8ecef', metalness: .7, roughness: .3});
    const lineM = new THREE.MeshStandardMaterial({color: '#f4f4f0', roughness: .6});
    const top = [], side = [], par = [], rail = [], lines = [], piers = [];
    const HCPIER = !/oldhaicang/.test(location.search);
    const segs = [], BC = [];
    // 哪些桥面、哪一侧、哪一段挨着住宅楼要装声屏障：tools/v2/deck_noise.py 算好的 {桥面编号: [[起点弧长, 终点弧长, 侧], ...]}
    const NOISE = await fetch('data/deck_noise.json?v=1012').then(r => r.json()).catch(() => ({}));
    ways.forEach((w, i) => {w.i = i; w.noise = NOISE[i];});
    const P3 = (a, b, c) => [a, b, c];
    for (const w of ways) {
      const n = w.p.length;
      // 每个点的法线（相邻两段平均）
      const N = w.p.map((_, k) => {const a = w.p[Math.max(0, k - 1)], b = w.p[Math.min(n - 1, k + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l];});
      // 细分：每 6 米一个点，高度插值
      const pts = [];
      for (let k = 0; k < n - 1; k++) {const L = w.L[k + 1] - w.L[k], m = Math.max(1, Math.ceil(L / 6)); for (let s = 0; s < m; s++) {const t = s / m; pts.push({x: w.p[k][0] + (w.p[k + 1][0] - w.p[k][0]) * t, z: w.p[k][1] + (w.p[k + 1][1] - w.p[k][1]) * t, y: w.y[k] + (w.y[k + 1] - w.y[k]) * t, nx: N[k][0] * (1 - t) + N[k + 1][0] * t, nz: N[k][1] * (1 - t) + N[k + 1][1] * t, s: w.L[k] + L * t});}}
      pts.push({x: w.p[n - 1][0], z: w.p[n - 1][1], y: w.y[n - 1], nx: N[n - 1][0], nz: N[n - 1][1], s: w.L[n - 1]});
      for (const p of pts) {const l = Math.hypot(p.nx, p.nz) || 1; p.nx /= l; p.nz /= l;}
      w.pts = pts;
    }
    // 两条桥面共用的 OSM 节点（接口）：JN['a,b'] = [[x, z], ...]；joined(a, b, x, z)：两条在 (x, z) 附近 150 米内接在一起（匝道并线、分岔、首尾相连）
    const NODE = new Map(), JN = new Map();
    ways.forEach(w => w.p.forEach(([x, z]) => {const k = Math.round(x * 2) + ',' + Math.round(z * 2); if (!NODE.has(k)) NODE.set(k, new Set()); NODE.get(k).add(w.i);}));
    for (const [k, st] of NODE) if (st.size > 1) {const [x, z] = k.split(',').map(v => v / 2), ids = [...st]; for (const a of ids) for (const b of ids) if (a !== b) {const kk = a + ',' + b; if (!JN.has(kk)) JN.set(kk, []); JN.get(kk).push([x, z]);}}
    const joined = (a, b, x, z) => (JN.get(a + ',' + b) || []).some(([jx, jz]) => Math.hypot(jx - x, jz - z) < 150);
    for (const w of ways) for (const p of w.pts) p.yr = p.y;   // 数据里的原始高度：检查脚本、夜景灯带、BRT 公交按它对回改过的高度（ctx.deckYAt）
    const sameDeck = OLD537 ? () => true : (a, b) => a.layer === b.layer && Math.abs(a.w - b.w) <= .8;
    if (OLDDECK) {
      // —— v=538 / v=539 的做法（留着对比）——
      // 演武大桥 layer 4 的尖峰压到 10.5 米（v=539）；找平只认同路两幅、抬升封顶 0.5 米（v=538）
      if (!OLD537) for (const w of ways) if (w.main) for (const p of w.pts) if (p.y > 3.2) p.y = Math.min(p.y, 10.5);
      const FLAT_CAP = OLD537 ? 1e9 : .5;
      const car = ways.filter(w => !w.foot), PG = new Map();
      for (const w of car) for (let k = 0; k + 1 < w.pts.length; k++) {const a = w.pts[k], b = w.pts[k + 1], r = w.w / 2 + 8;
        for (let i = Math.floor((Math.min(a.x, b.x) - r) / 20); i <= Math.floor((Math.max(a.x, b.x) + r) / 20); i++) for (let j = Math.floor((Math.min(a.z, b.z) - r) / 20); j <= Math.floor((Math.max(a.z, b.z) + r) / 20); j++) {const kk = i + ',' + j; if (!PG.has(kk)) PG.set(kk, []); PG.get(kk).push([w, a, b]);}}
      for (const w of car) for (const p of w.pts) p.y0 = p.y;
      const LINK = new Map(); for (const w of car) for (const p of w.pts) {const k = Math.round(p.x * 2) + ',' + Math.round(p.z * 2); if (!LINK.has(k)) LINK.set(k, []); LINK.get(k).push(p);}
      let raised = 0;
      for (let it = 0; it < 40; it++) {let ch = 0;
        for (const w of car) {const hw = w.w / 2; for (const p of w.pts) for (const [o, a, b] of PG.get(Math.floor(p.x / 20) + ',' + Math.floor(p.z / 20)) || []) {if (o === w) continue;
          const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z);
          if (d > hw + o.w / 2 - 1) continue; const yo = a.y + (b.y - a.y) * t; if (yo - p.y > .01 && yo - p.y0 < 1.5 && !joined(w.i, o.i, p.x, p.z) && sameDeck(w, o)) {p.y = Math.min(yo, p.y0 + FLAT_CAP); ch++;}}}
        for (const w of car) {const P = w.pts; for (let k = 1; k < P.length; k++) {const lim = P[k - 1].y - .08 * (P[k].s - P[k - 1].s); if (lim - P[k].y > .01) {P[k].y = Math.min(lim, P[k].y0 + FLAT_CAP); ch++;}} for (let k = P.length - 2; k >= 0; k--) {const lim = P[k + 1].y - .08 * (P[k + 1].s - P[k].s); if (lim - P[k].y > .01) {P[k].y = Math.min(lim, P[k].y0 + FLAT_CAP); ch++;}}}
        for (const arr of LINK.values()) if (arr.length > 1) {const m = Math.max(...arr.map(p => p.y)); for (const p of arr) if (m - p.y > .01) {p.y = Math.min(m, p.y0 + FLAT_CAP); ch++;}}
        if (!ch) break;}
      for (const w of car) for (const p of w.pts) if (p.y - p.y0 > .01) raised++;
      ctx._deckLevel = raised;
    } else {
      // ===================== 高架高度求解（地编 v=540 全城高架普查） =====================
      // 用户：「检查所有高架，重叠的、分叉的、断的、围栏错的全部修复」「分岔路口上去的都很假」；普查脚本 tools/v2/check_viaducts.js。
      // 改前的毛病都出在高度上：
      //   ① 数据管线（build_world.py）桥面高 = 脚下地面 + 离地高度，地面高程混着楼、树、小岛，桥面跟着地形一颠一颠（海沧大桥过猴屿一下抬 21 米，坡度 98%）；
      //   ② 离地高度按 OSM layer 硬给（layer 4 = 22.5 米），layer 只是「谁在谁上面」的次序，不是高度——演武大桥三条并排的线高低不一、接口台阶 11.5 米；
      //      匝道还会被连着的高层桥面「顺坡」拽上去（湖滨西路的匝道被 layer 2 拽到 14.6 米）；
      //   ③ 两座高架真交叉时只差 0.3~4.5 米（桥身 1.4 米厚，净空不够），平行叠着的两幅高低不一，匝道汇入主线前还悬在主线上方 2~3 米（「斜板」）。
      // 规则（只动高度，不动 OSM 的平面走向）：
      //   a. 地面基准沿桥做「上包络」（坡度 ≤ 5%）：桥面不跟地形噪点颠，过小岛、山包就平缓地拱过去；落地点（离地 < 0.35 米）不动
      //   b. 离地高度一律封顶 7 米（一层高架，过路净空 5.6 米）；只有 BRT 高架照原样（14.6 米，车站、公交都按它摆）；
      //      高架只在真跨过别的高架的地方才升上去（下一条 c），封顶后接口两边不一样高的地方按 5.6% 顺坡
      //   c. 两条不相干的高架平面交叉：OSM layer 高的（一样就原来高的）在上，至少高出 6.3 米（桥身 1.4 + 净空 4.9），升降坡度 ≤ 5%，前后自然拱起
      //   d. 匝道分岔 / 汇入：接口处两条桥面平面叠着的那一截，「次要」那条（等级低、在接口处到头的）和「主线」同高、并成一块，
      //      分开以后才按 ≤ 6% 的坡度升降——看不到悬在主线上方的斜板和台阶
      //   e. 平行叠着、又不相接的两幅（分幅路的上下行、并排的两座桥）：低的抬到和高的一样，坡度 ≤ 5%
      //   f. 两头都不接东西的断头（OSM 接的是隧道口、数据边界）：端点落到地面，往回按 5.5% 顺坡
      const LVL = STD && !/oldlevel/.test(location.search);   // 地编 2026-12-03 标准断面第三版：固定层高——一层 7 米、二层 14 米（层间 7 米 = 桥身 1.4 + 净空 5.6），BRT 放 15 米；?oldlevel 看原来的（一层封顶 7 米、低的照数据，交叉让 6.3 米、BRT 照数据）
      const car = ways.filter(w => !w.foot), CLR = LVL ? 7 : 6.3, GT = .05, GR = .05, GLK = .06;
      const RK = {trunk: 6, primary: 5, secondary: 4, tertiary: 3, unclassified: 2, residential: 2, living_street: 1, service: 1};
      const rank = w => {const h = w.m.hw || ''; return (RK[h.replace('_link', '')] || 1) - (/_link/.test(h) ? .5 : 0);};
      const brt = w => w.m.svc === 'bus' || (w.m.hw === 'service' && w.w <= 5.3);   // BRT 高架和它两头的联络道（5.2 米宽）
      // 节点：桥面上每 6 米一个点；不同桥面坐标重合的点（OSM 共用节点）算一个
      const NK = new Map(), NG = [], HR = [], NW = [], ADJ = [];
      for (const w of car) for (const p of w.pts) {const k = Math.round(p.x * 2) + ',' + Math.round(p.z * 2); let n = NK.get(k);
        if (n === undefined) {n = NG.length; NK.set(k, n); NG.push(Math.max(ground(p.x, p.z), 0)); HR.push(-1e9); NW.push(new Set()); ADJ.push([]);}
        p.n = n; NW[n].add(w); HR[n] = Math.max(HR[n], p.yr - NG[n]);}
      // 地编 2026-12-03（求解器判主线）：丁字口——匝道端头落在另一条车行桥面的中段（不是 OSM 共用节点：桥面只截了架起来那段，端头那个点不在对方折点上），
      //   原来两条不算接在一起，后面「次要的锁到主线高度」管不到，匝道端头悬在主线上下 2 米（湖滨西路南 #912621820 落在 #179613789 中段）。
      //   端头只有自己用、离别的车行桥面中线 < 半宽 + 0.5 米、两边原始高度差 < 6 米的，吸到对方最近的取样点上，两条共用这个节点。?oldtsnap 看原来的
      if (!/oldtsnap/.test(location.search)) {let ts = 0; const TG = new Map(); for (const w of car) w.pts.forEach((p, k) => {const kk = Math.floor(p.x / 10) + ',' + Math.floor(p.z / 10); if (!TG.has(kk)) TG.set(kk, []); TG.get(kk).push([w, k]);});
        for (const w of car) for (const p of [w.pts[0], w.pts[w.pts.length - 1]]) {if (NW[p.n].size > 1) continue; let best = null;
          for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [o, k] of TG.get((Math.floor(p.x / 10) + i) + ',' + (Math.floor(p.z / 10) + j)) || []) {if (o === w) continue; const q = o.pts[k], d = Math.hypot(q.x - p.x, q.z - p.z);
            if (d > Math.max(3.5, o.w / 2 + .5) || Math.abs(q.yr - p.yr) > 6) continue;
            const q2 = o.pts[Math.min(k + 1, o.pts.length - 1)], q1 = o.pts[Math.max(0, k - 1)], dx = q2.x - q1.x, dz = q2.z - q1.z, l = Math.hypot(dx, dz) || 1, lat = Math.abs((p.x - q.x) * -dz / l + (p.z - q.z) * dx / l);
            if (lat > o.w / 2 + .5) continue; if (!best || d < best[0]) best = [d, q];}
          if (best) {NW[p.n].delete(w); p.n = best[1].n; NW[p.n].add(w); HR[p.n] = Math.max(HR[p.n], p.yr - NG[p.n]); ts++;}}
        ctx._deckTSnap = ts;}
      for (const w of car) for (let k = 1; k < w.pts.length; k++) {const a = w.pts[k - 1].n, b = w.pts[k].n; if (a === b) continue; const L = Math.max(.1, w.pts[k].s - w.pts[k - 1].s); ADJ[a].push([b, L]); ADJ[b].push([a, L]);}
      const NN = NG.length, PIN = new Uint8Array(NN);
      for (let n = 0; n < NN; n++) if (HR[n] < .35) PIN[n] = 1;
      // 包络：up = true 时 V[n] = max(V[n], V[m] − g·L)，否则 V[n] = min(V[n], V[m] + g·L)；fixed 的点不改
      const env = (V, g, fixed, up = true, AD = ADJ) => {const Q = [], inQ = new Uint8Array(NN); for (let n = 0; n < NN; n++) if (Number.isFinite(V[n])) {Q.push(n); inQ[n] = 1;}
        while (Q.length) {const n = Q.pop(); inQ[n] = 0; for (const [m, L] of AD[n]) {if (fixed && fixed[m]) continue; const c = up ? V[n] - g * L : V[n] + g * L; if (up ? c > V[m] + 1e-4 : c < V[m] - 1e-4) {V[m] = c; if (!inQ[m]) {inQ[m] = 1; Q.push(m);}}}}
        return V;};
      // a. 地面基准上包络
      const E = env(NG.slice(), GT, PIN);
      for (let n = 0; n < NN; n++) if ([...NW[n]].every(w => w.des)) E[n] = NG[n];   // 手工设计的走廊：层高按脚下地面算（地面包络会从远处山坡沿路网传过来，成功大道下行被垫高到 16.8 米）
      // b. 离地高度封顶 7 米（BRT 照旧），接口处按 5.6% 顺坡
      const HA = HR.map((h, n) => PIN[n] ? h : ([...NW[n]].some(brt) ? (LVL && h > 4 ? 15.05 : h) : (LVL ? (h > 4 ? 7.05 : h) : Math.min(h, 7.05))));   /* 架起来（离地 > 4 米）的一律放到一层（7 米），不再 5 米、6 米高低不一；放 8 米试过：OSM 匝道多数 130~150 米长，6% 爬不上 8 米，匝道顶头比主线低 0.4 米、被主线的墙挡住 */
      env(HA, .056, PIN);
      const Y = HA.map((h, n) => PIN[n] ? NG[n] + .05 : E[n] + h);   // 落地点贴着地面路（+5 厘米），不悬着、不埋着
      const DBGN = +((location.search.match(/dbgnode=(\d+)/) || [])[1] ?? -1), rec = tag => {if (DBGN >= 0) (ctx._dbg = ctx._dbg || []).push([tag, +Y[DBGN].toFixed(2), +HA[DBGN].toFixed(2), +E[DBGN].toFixed(2)]);}; rec('init');
      // 落地点往外按 ≤ 6.5% 放开：旁边再怎么拱（地形、过路），落地那一截也不会一下子跳上去
      const pinClamp = () => {const PU = new Array(NN).fill(Infinity); for (let n = 0; n < NN; n++) if (PIN[n]) PU[n] = Y[n]; env(PU, .065, null, false); for (let n = 0; n < NN; n++) if (!PIN[n]) Y[n] = Math.min(Y[n], PU[n]);};
      // 车行桥面的线段网格（20 米一格）
      const PG = new Map();
      for (const w of car) for (let k = 0; k + 1 < w.pts.length; k++) {const a = w.pts[k], b = w.pts[k + 1], r = w.w / 2 + 2;
        for (let i = Math.floor((Math.min(a.x, b.x) - r) / 20); i <= Math.floor((Math.max(a.x, b.x) + r) / 20); i++) for (let j = Math.floor((Math.min(a.z, b.z) - r) / 20); j <= Math.floor((Math.max(a.z, b.z) + r) / 20); j++) {const kk = i + ',' + j; if (!PG.has(kk)) PG.set(kk, []); PG.get(kk).push([w, k]);}}
      const prj = (w, k, x, z) => {const a = w.pts[k], b = w.pts[k + 1], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L2)); return [Math.hypot(a.x + dx * t - x, a.z + dz * t - z), t, dx / Math.sqrt(L2), dz / Math.sqrt(L2)];};
      const yAt = (w, k, t) => w.foot ? w.pts[k].y + (w.pts[k + 1].y - w.pts[k].y) * t : Y[w.pts[k].n] + (Y[w.pts[k + 1].n] - Y[w.pts[k].n]) * t, yrAt = (w, k, t) => w.pts[k].yr + (w.pts[k + 1].yr - w.pts[k].yr) * t;
      // f. 断头落地（在别的桥面上、或者在数据边界外的不算）
      {const [bx0, bz0, bx1, bz1] = W.bounds, U = new Array(NN).fill(Infinity); let nd = 0;
        for (const w of car) for (const p of [w.pts[0], w.pts[w.pts.length - 1]]) {if (NW[p.n].size > 1 || PIN[p.n]) continue;
          if (p.x < bx0 + 60 || p.x > bx1 - 60 || p.z < bz0 + 60 || p.z > bz1 - 60) continue;
          let on = false; for (const [o, k] of PG.get(Math.floor(p.x / 20) + ',' + Math.floor(p.z / 20)) || []) {if (o === w) continue; const [d, t] = prj(o, k, p.x, p.z); if (d < o.w / 2 + 1 && Math.abs(yrAt(o, k, t) - p.yr) < 2) {on = true; break;}}   // 端点落在别的桥面上、高度也差不多（接在一起）才不算断头
          if (on) continue; PIN[p.n] = 1; Y[p.n] = NG[p.n] + .05; U[p.n] = Y[p.n]; nd++;}
        env(U, .055, null, false); for (let n = 0; n < NN; n++) if (!PIN[n]) Y[n] = Math.min(Y[n], U[n]); ctx._deckDangle = nd;}
      rec('dangle'); pinClamp(); rec('pinClamp');
      // 人行天桥（不动高度，只当障碍）：车行高架从它上面过要高出 6 米
      const FG = new Map(); for (const w of ways) if (w.foot) for (let k = 0; k + 1 < w.pts.length; k++) {const a = w.pts[k], b = w.pts[k + 1], r = w.w / 2 + 2;
        for (let i = Math.floor((Math.min(a.x, b.x) - r) / 20); i <= Math.floor((Math.max(a.x, b.x) + r) / 20); i++) for (let j = Math.floor((Math.min(a.z, b.z) - r) / 20); j <= Math.floor((Math.max(a.z, b.z) + r) / 20); j++) {const kk = i + ',' + j; if (!FG.has(kk)) FG.set(kk, []); FG.get(kk).push([w, k]);}}
      // 平面叠着的点对：A 上第 k 个点落在 B 的桥面范围里
      const OV = [];
      for (const A of car) A.pts.forEach((p, k) => {const best = new Map(), ck = Math.floor(p.x / 20) + ',' + Math.floor(p.z / 20); for (const [B, k2] of (PG.get(ck) || []).concat(FG.get(ck) || [])) {if (B === A) continue; const [d, t, ux, uz] = prj(B, k2, p.x, p.z); if (d > (A.w + B.w) / 2 + 1) continue; const o = best.get(B); if (!o || d < o.d) best.set(B, {A, k, B, k2, t, d, ux, uz});}
        for (const o of best.values()) {const q = A.pts[Math.min(k + 1, A.pts.length - 1)], q0 = A.pts[Math.max(0, k - 1)], dx = q.x - q0.x, dz = q.z - q0.z, l = Math.hypot(dx, dz) || 1; o.cos = Math.abs((dx * o.ux + dz * o.uz) / l); o.ov = o.d < (A.w + o.B.w) / 2 - (LVL ? -.3 : .3); OV.push(o);   /* 标准断面第三版：边挨边（差 0.3 米内）的两幅也算叠着、并成同高——同一条路两幅边沿压着、高差 0.3 米的台阶（普查 a1）不再有 */}});
      const OVK = new Map(); for (const o of OV) OVK.set(o.A.i + ':' + o.k + ':' + o.B.i, o);
      // d. 匝道分岔 / 汇入：接口 J 上两条桥面 A、B，「次要」那条从 J 往外、平面还叠着 B 的那一截锁成和 B 同高
      const role = (w, n) => rank(w) * 100 + w.w + (w.pts[0].n !== n && w.pts[w.pts.length - 1].n !== n ? 50 : 0) + w.i * 1e-6;
      const LOCK = new Map(), JZ = [];
      for (let n = 0; n < NN; n++) {if (NW[n].size < 2) continue; const ws = [...NW[n]];
        for (const A of ws) for (const B of ws) {if (A === B || role(A, n) > role(B, n)) continue; if (A.des && A.des.parent && +B.m.id !== A.des.parent) continue;   /* 手工设计的匝道只锁在它的母线上（接口上别的连接道高，锁上去匝道在并线段比主线高 1~2 米） */ let r = 0; const jp = A.pts.find(p => p.n === n);
          A.pts.forEach((p, i) => {if (p.n !== n) return; for (const dir of [1, -1]) for (let k = i + dir; k >= 0 && k < A.pts.length; k += dir) {const o = OVK.get(A.i + ':' + k + ':' + B.i); if (!o) break; if (!PIN[A.pts[k].n]) LOCK.set(A.pts[k].n, o); r = Math.max(r, Math.hypot(A.pts[k].x - jp.x, A.pts[k].z - jp.z));}});
          JZ.push([A, B, jp.x, jp.z, r + 25]);}}
      const nearJ = (A, B, x, z) => JZ.some(([a, b, jx, jz, r]) => ((a === A && b === B) || (a === B && b === A)) && Math.hypot(x - jx, z - jz) < r);
      // c / e：交叉（上面那条要高出 6 米）、平行叠着（低的抬到一样高）
      const CR = [], SR = [];
      const sameNm = (A, B) => (A.m.nm && A.m.nm === B.m.nm) || (A.m.ref && A.m.ref === B.m.ref);
      for (const o of OV) {const p = o.A.pts[o.k]; if (o.B.foot) {if (p.yr > o.B.pts[o.k2].y) CR.push(o); continue;}
        // 接口附近：平行的那截（并线 / 分岔）交给 d；斜着交叉的只在接口本身 (两条路宽) 以内不管，再远就是从对方上面跨过去，照样要让开 6 米
        if (LOCK.has(p.n) || (o.cos > .7 ? nearJ(o.A, o.B, p.x, p.z) : JZ.some(([a, b, jx, jz]) => ((a === o.A && b === o.B) || (a === o.B && b === o.A)) && Math.hypot(p.x - jx, p.z - jz) < o.A.w + o.B.w))) continue;
        if (LVL && o.cos > .7 && !o.ov) continue;   // 第三版：并排走、没压上（中间有缝）的两条不用上下让开——原来离 1 米内就当交叉，成功大道下行被旁边的入口匝道顶高一层（16 米）
        const la = o.A.layer, lb = o.B.layer, ya = p.yr, yb = yrAt(o.B, o.k2, o.t);
        // 同名的两幅（分幅路上下行、并排两座桥，弯道上也算）并成同高；不同名的平行段原来就差不到 3 米、又都是 / 都不是 BRT 也并成同高；
        // 不同名、原来就上下分开 3 米以上的平行段是真叠层（一条从另一条上面斜跨过去，比如 BRT 斜跨嘉禾路），按交叉处理
        if ((o.cos > .7 && sameNm(o.A, o.B)) || (o.cos > .94 && Math.abs(ya - yb) < 3 && brt(o.A) === brt(o.B))) {if (o.ov) SR.push(o); continue;}
        if (la > lb || (la === lb && (ya > yb + .05 || (Math.abs(ya - yb) <= .05 && o.A.i > o.B.i)))) CR.push(o);}
      ctx._deckCR = CR; ctx._deckSR = SR; ctx._deckLOCK = LOCK;   // 调试：交叉 / 平行并高 / 锁定的点对
      // 地编 2026-12-03 海沧大桥悬索段（总策划 / 生图建模：塔、主缆、吊索在 haicang_bridge.js，读这里的桥面）：实景跨中上拱、通航净空约 55 米，
      //   原来按「离地 7 米」求出来是 V 形（跨中 8~13 米、两头 30~45 米），邮轮「鼓浪屿号」从桥下过会穿桥面。
      //   x 在西锚碇 -2660 ~ 东锚碇 -1552 之间：抛物线 y = 55 − k (x + 2106)²，k 取两头坡度正好 4%（锚碇处约 44 米）；锚碇以外往引桥按 ≤ 4% 顺下（只当下限）。?oldhaicang 看原来的
      const HC = !/oldhaicang/.test(location.search), HCX = [-2660, -1552], HCM = -2106, HCK = .04 / (2 * 554), HCY = x => 55 - HCK * (x - HCM) ** 2;
      const HCN = []; if (HC) for (const w of car) {if (!/海沧大桥/.test(w.m.nm || '')) continue; for (const p of w.pts) if (p.z < -5930 && p.z > -6030 && p.x > -3300 && p.x < -1450) HCN.push([p.n, p.x]);}
      const DESM = car.filter(w => w.des && !/_link/.test(w.m.hw || '')).map(w => {const D = []; w.pts.forEach(p => {if (!D.length || D[D.length - 1][0] !== p.n) D.push([p.n, p.s]);}); return D;});
      // 手工设计主线两头的接口（三条以上桥面共用的节点）：接进来的每条桥面离接口 40 米内都和接口同高——几条在接口处平面叠着，同高才并成一块路面，
      //   差 0.3~0.6 米时中间立着一截截台阶墙（厦港互通成功大道口，用户截图「护栏斜插在车道中间」）
      const JPL = []; for (const w of car) if (w.des && !/_link/.test(w.m.hw || '')) for (const e of [w.pts[0], w.pts[w.pts.length - 1]]) {const J = e.n; if (NW[J].size < 3 || JPL.some(q => q[0] === J)) continue;
        const ns = []; for (const o of NW[J]) {const P = o.pts, st = P[0].n === J, en = P[P.length - 1].n === J; for (const [ok, dir] of [[st, 1], [en, -1]]) {if (!ok) continue; const s0 = dir > 0 ? 0 : P[P.length - 1].s;
          for (let k = dir > 0 ? 0 : P.length - 1; k >= 0 && k < P.length; k += dir) {if (Math.abs(P[k].s - s0) > 40) break; if (P[k].n !== J) ns.push(P[k].n);}}}
        JPL.push([J, [...new Set(ns)]]);}
      ctx._deckJPL = JPL.map(q => [q[0], q[1].length]);
      // 手工设计的匝道：接母线那头（和母线共用节点）起 50 米跟母线同高（下面锁匝道照旧），再直线顺到另一头接着的桥面 / 地面——中间不再被别的约束拽得忽高忽低（并线前高出 1~2 米，分流鼻出不来）
      const DESR = car.filter(w => w.des && w.des.parent).map(w => {const par = car.find(o => +o.m.id === w.des.parent); if (!par) return null; const PN = new Set(par.pts.map(p => p.n)); const P = w.pts, rev = !PN.has(P[0].n);
        const L = P[P.length - 1].s, D = []; P.forEach(p => {if (!D.length || D[D.length - 1][0] !== p.n) D.push([p.n, rev ? L - p.s : p.s]);}); if (rev) D.reverse(); D.flat = w.des.flatLen ?? 50; return D;}).filter(Boolean);
      for (let it = 0; it < 10; it++) {
        const Y0 = Y.slice();
        // 只抬不压：交叉的上层、平行叠着的低的那幅
        const R = new Array(NN).fill(-Infinity);
        for (const o of CR) {const n = o.A.pts[o.k].n, v = yAt(o.B, o.k2, o.t) + CLR; if (v > Y[n] + .01) R[n] = Math.max(R[n], v);}
        for (const o of SR) {const n = o.A.pts[o.k].n, v = yAt(o.B, o.k2, o.t); if (v > Y[n] + .02) R[n] = Math.max(R[n], v);}
        env(R, GR, PIN); for (let n = 0; n < NN; n++) if (!PIN[n] && R[n] > Y[n]) Y[n] = R[n];
        // 匝道锁在主线高度，往外按 ≤ 6% 放开
        const Lo = new Array(NN).fill(-Infinity), Hi = new Array(NN).fill(Infinity);
        // 手工设计的走廊：主线高度照设计——一层（地面 + 7 米）走平，两头按 ≤ 5% 顺到接着的桥面高度；在锁匝道之前定死（匝道锁的是主线这一轮的高度）（别处的抬高沿路网传过来会把成功大道下行顶成 16.8 米的驼峰）
        for (const D of DESM) {const y0 = Y0[D[0][0]], y1 = Y0[D[D.length - 1][0]], L = D[D.length - 1][1];   /* 两头高度取这一轮开始时的（轮中途接口会被临时抬到 20 米，轮末又压回 12 米） */
          for (const [n, s] of D) {if (PIN[n]) continue; const T = NG[n] + 7.05; let v = T + Math.max(0, y0 - T - .05 * s, y1 - T - .05 * (L - s)); v = Math.min(v, y0 + .05 * s, y1 + .05 * (L - s)); Y[n] = v; Hi[n] = Lo[n] = v;}}
        for (const D of DESR) {const yA = Y0[D[0][0]], yO = Y0[D[D.length - 1][0]], L = D[D.length - 1][1], S0 = Math.min(D.flat, L * .4);
          for (let i = 1; i < D.length - 1; i++) {const [n, s] = D[i]; if (PIN[n]) continue; const v = s <= S0 ? yA : yA + (yO - yA) * (s - S0) / Math.max(1, L - S0); Y[n] = s <= S0 ? v : Math.max(v, Y[n]);}}   /* 坡段只当下限：交叉要从别的桥上面跨过去时照样抬 */   /* 两头节点归接着的路管，只定中间；不设上下限（会顺着路网把跨线桥那头压低） */
        for (const [J, ns] of JPL) for (const n of ns) if (!PIN[n]) Y[n] = Y0[J];   // 接口 40 米内同高
        for (const [n, x] of HCN) {if (PIN[n]) continue; if (x >= HCX[0] && x <= HCX[1]) {const v = HCY(x); Y[n] = v; Lo[n] = Hi[n] = v;} else {const v = HCY(x < HCX[0] ? HCX[0] : HCX[1]) - .04 * (x < HCX[0] ? HCX[0] - x : x - HCX[1]); if (v > Y[n]) Y[n] = v; Lo[n] = Math.max(Lo[n], v);}}   // 海沧大桥悬索段上拱
        for (const [n, o] of LOCK) {const v = yAt(o.B, o.k2, o.t); Y[n] = v; Lo[n] = Hi[n] = v;}
        // 平行叠着、低的那幅是落地点（抬不动）：高的那幅压到和它一样
        for (const o of SR) {const n = o.A.pts[o.k].n, nb = o.B.pts[o.t < .5 ? o.k2 : o.k2 + 1].n; if (PIN[nb] && !PIN[n] && !LOCK.has(n)) {const v = yAt(o.B, o.k2, o.t); if (v < Y[n] - .02) {Y[n] = v; Hi[n] = Math.min(Hi[n], v);}}}
        env(Lo, GLK, PIN); env(Hi, GLK, PIN, false);
        for (let n = 0; n < NN; n++) if (!PIN[n] && !LOCK.has(n)) Y[n] = Math.min(Math.max(Y[n], Lo[n]), Hi[n]);
        pinClamp();
        rec('it' + it);         let mx = 0; for (let n = 0; n < NN; n++) mx = Math.max(mx, Math.abs(Y[n] - Y0[n])); if (mx < .02) break;
      }
      rec('loopEnd');
      // 收尾：平行叠着的两幅最后再对齐一遍（前面各种放坡可能让它们差几十厘米，路面露台阶）——低的抬到高的，低的是落地点就把高的压下来
      for (let it = 0; it < 4; it++) for (const o of SR) {const n = o.A.pts[o.k].n, v = yAt(o.B, o.k2, o.t), nb = o.B.pts[o.t < .5 ? o.k2 : o.k2 + 1].n; if (PIN[n] || (LVL && LOCK.has(n)) || Math.abs(v - Y[n]) > 1.5) continue;   /* 第三版：锁在主线上的匝道段不再被旁边并排的连接道拽高 */ if (v > Y[n] + .02 || (PIN[nb] && v < Y[n] - .02)) Y[n] = v;}
      rec('srFinal');
      // 地编 2026-12-03（高架收尾，普查 c4「桥面内部高度突变」25 处，湖滨西路南匝道群、海沧大桥东立交那几处 21~70% 的陡坎）：
      //   上面锁匝道、收尾对齐是直接改点的高度，邻点没跟着顺坡；最后再限一遍坡度：落地点和锁定点不动，其余先削掉冒尖（≤ 7%，和普查 e2 一样），再填平凹坑。?oldslope 看原来的
      if (!/oldslope/.test(location.search)) {const FX = new Uint8Array(NN); for (let n = 0; n < NN; n++) if (PIN[n] || (/oldlockfx/.test(location.search) && LOCK.has(n))) FX[n] = 1;   /* 地编 2026-12-03：锁定点也参与限坡（两个锁定点挨着、锁的高度不一样时中间是陡坎，湖滨西路南 51~70%） */
        const D = Y.slice(); env(D, .07, FX, false); for (let n = 0; n < NN; n++) if (!FX[n]) Y[n] = Math.min(Y[n], D[n]);
        const U = Y.slice(); env(U, .07, FX, true); for (let n = 0; n < NN; n++) if (!FX[n]) Y[n] = Math.max(Y[n], U[n]);}
      rec('limiter');
      for (const w of car) for (const p of w.pts) p.y = Y[p.n];
      let raised = 0; for (const w of car) for (const p of w.pts) if (Math.abs(p.y - p.yr) > .05) raised++;
      ctx._deckLevel = raised; ctx._deckSolve = {nodes: NN, lock: LOCK.size, cross: CR.length, par: SR.length};
      // g. 平行叠着、却没法并成同高的两条（一条往上爬、一条往下落的匝道并排走；OSM 中线只隔 5~7 米，按 8 米宽画就叠上了）：
      //    两条各收窄一点，让开一道 0.3 米的缝，最窄收到 5.2 米（一条车道 + 路肩）；收窄前后按 1:8 渐变，不出锯齿
      // 标准断面第三版：匝道往外让（总策划：「分开以后匝道不能和任何桥面重叠，OSM 叠着的往外挪」）——
      //   求完高度后，次要的那条（匝道 / 等级低的）上每个点：平面压着别的车行桥面、高差 0.3 米 ~ 层间距（并不成同高、又没分开一层）的，
      //   沿自己的法线往离开对方中线的方向挪，挪到两块桥面边缘留 0.3 米缝；挪动量前后按 1:8 渐变，接口节点（几条共用的点）不挪，最多挪 8 米。?oldshift 看不挪的
      if (LVL && !/oldshift/.test(location.search)) {let nsh = 0;
        for (const A of car) {if (!/_link/.test(A.m.hw || '') || A.des) continue; const P = A.pts, POS = new Array(P.length).fill(0), NEG = new Array(P.length).fill(0); let any = false;
          P.forEach((p, k) => {const ck = Math.floor(p.x / 20) + ',' + Math.floor(p.z / 20); for (const [B, k2] of PG.get(ck) || []) {if (B === A || role(A, -1) > role(B, -1)) continue;
            const [d, t, ux, uz] = prj(B, k2, p.x, p.z), yb = yAt(B, k2, t); if (Math.abs(ux * p.nz - uz * p.nx) < .7) continue;   /* 斜着交叉的不挪（交叉按层高让开） */ if (Math.abs(p.y - yb) < .3 || Math.abs(p.y - yb) >= CLR - .2) continue;
            const need = (A.w + B.w) / 2 + .3 - d; if (need <= 0) continue; const a = B.pts[k2], b = B.pts[k2 + 1], px = a.x + (b.x - a.x) * t, pz = a.z + (b.z - a.z) * t;
            let sg = Math.sign((p.x - px) * p.nx + (p.z - pz) * p.nz); if (!sg) sg = 1; const v = Math.min(8, need / Math.max(.3, Math.abs((p.x - px) * p.nx + (p.z - pz) * p.nz) / (d || 1) || 1));
            if (sg > 0) POS[k] = Math.max(POS[k], v); else NEG[k] = Math.max(NEG[k], v); any = true;}});
          if (!any) continue;
          for (const S of [POS, NEG]) {for (let k = 1; k < P.length; k++) S[k] = Math.max(S[k], S[k - 1] - (P[k].s - P[k - 1].s) / 8); for (let k = P.length - 2; k >= 0; k--) S[k] = Math.max(S[k], S[k + 1] - (P[k + 1].s - P[k].s) / 8);}
          // 接口节点不挪，往外按 1:8 放开
          const Z = P.map(p => NW[p.n].size > 1 ? 0 : Infinity); for (let k = 1; k < P.length; k++) Z[k] = Math.min(Z[k], Z[k - 1] + (P[k].s - P[k - 1].s) / 8); for (let k = P.length - 2; k >= 0; k--) Z[k] = Math.min(Z[k], Z[k + 1] + (P[k + 1].s - P[k].s) / 8);
          P.forEach((p, k) => {const off = Math.max(-Z[k], Math.min(Z[k], POS[k] >= NEG[k] ? POS[k] : -NEG[k])); if (Math.abs(off) < .01) return; p.x += p.nx * off; p.z += p.nz * off; nsh++;});}
        ctx._deckShift = nsh;}
      for (const w of ways) for (const p of w.pts) p.hw = w.w / 2;
      const HT = new Map(); for (const w of car) HT.set(w, w.pts.map(() => w.w / 2));
      let narrowed = 0;
      for (const o of OV) {if (LVL || o.B.foot || o.cos < .7) continue; const p = o.A.pts[o.k], dy = Math.abs(p.y - yAt(o.B, o.k2, o.t));   /* 标准断面也照收：分层（叠着的同高合并或拉开 6 米）做完之前，不同高、平面叠着的两条不收窄，车从叠着那边的边开下去（开车实测仙岳路 3 处） */ if (dy < .3 || dy >= CLR - .2) continue;
        const ex = (o.A.w + o.B.w) / 2 - ((LVL ? prj(o.B, o.k2, p.x, p.z)[0] : o.d) - .3); if (ex <= 0) continue;   /* 第三版：匝道往外挪过了，按挪后的距离算还叠不叠 */ const T = HT.get(o.A); T[o.k] = Math.min(T[o.k], Math.max(/oldnarrow/.test(location.search) || !/_link/.test(o.A.m.hw || '') ? 2.6 : 2.2, o.A.w / 2 - ex / 2));   /* 地编 2026-12-03：匝道（_link）最窄收到 4.4 米（一条车道 + 路肩），湖滨西路南那种上下匝道并排、中线只隔 4~8 米的不再叠着 */ narrowed++;}
      for (const w of car) {const T = HT.get(w), P = w.pts; for (let k = 1; k < P.length; k++) T[k] = Math.min(T[k], T[k - 1] + (P[k].s - P[k - 1].s) / 8); for (let k = P.length - 2; k >= 0; k--) T[k] = Math.min(T[k], T[k + 1] + (P[k + 1].s - P[k].s) / 8); P.forEach((p, k) => {p.hw = T[k];});}
      ctx._deckNarrow = narrowed;
      // 标准断面的渐变：两条车行桥面首尾相接（共用端点、方向差 < 35°）、宽度不一样——两边各在接口 60 米内渐变到两者的平均宽度，不出台阶
      if (STD) {let nt = 0; for (const w of car) for (const end of [0, 1]) {const P = w.pts, e = end ? P[P.length - 1] : P[0], e2 = end ? P[Math.max(0, P.length - 2)] : P[Math.min(1, P.length - 1)];
          let best = null; for (const o of NW[e.n]) {if (o === w || o.foot) continue; const Q = o.pts, oe = Q[0].n === e.n ? Q[0] : Q[Q.length - 1].n === e.n ? Q[Q.length - 1] : null; if (!oe) continue; if (Math.abs(o.w - w.w) < .1) {best = null; break;}
            const oe2 = oe === Q[0] ? Q[Math.min(1, Q.length - 1)] : Q[Math.max(0, Q.length - 2)], ax = e.x - e2.x, az = e.z - e2.z, bx = oe2.x - oe.x, bz = oe2.z - oe.z, c = (ax * bx + az * bz) / ((Math.hypot(ax, az) * Math.hypot(bx, bz)) || 1);
            if (c > Math.cos(35 * Math.PI / 180)) best = o;}
          if (!best) continue; const mid = (w.w + best.w) / 4, s0 = end ? P[P.length - 1].s : 0; nt++;
          for (const p of P) {const d = Math.abs(p.s - s0); if (d < 60) p.hw = mid + (w.w / 2 - mid) * (d / 60);}}
        ctx._deckTaper = nt;}
    }
    // 桥面下方 0.06~1.4 米内最近的别的桥面顶面高度（20 米网格）：桥身往下延伸时遇到就收住，不插进下层路面（用户：高低两层不能重叠穿插）
    const DG = new Map();
    for (const w of ways) for (let k = 0; k + 1 < w.pts.length; k++) {const a = w.pts[k], b = w.pts[k + 1], r = w.w / 2 + 1;
      for (let i = Math.floor((Math.min(a.x, b.x) - r) / 20); i <= Math.floor((Math.max(a.x, b.x) + r) / 20); i++) for (let j = Math.floor((Math.min(a.z, b.z) - r) / 20); j <= Math.floor((Math.max(a.z, b.z) + r) / 20); j++) {const kk = i + ',' + j; if (!DG.has(kk)) DG.set(kk, []); DG.get(kk).push([w, a, b]);}}
    // 地编 2026-12-03（高架收尾，普查里人行天桥和车行高架打架：成功大道、secondary 桥上的天桥只比车行桥面高 0.4~5 米，插进去 / 净空不够）：
    //   车行桥面求解完以后，人行天桥跨车行桥面的地方——layer 高的（或本来就在上面的）抬到车行桥面 + 6 米；layer 低、在下面的压到车行桥面 − 5.9 米（但不低于地面 + 5.5 米）；
    //   往两头按 25% 顺下来（天桥两头本来就是台阶）。?oldfoot 看原来的
    if (!/oldfoot/.test(location.search)) {let lifted = 0; for (const w of ways) {if (!w.foot) continue; const P = w.pts, lo = P.map(() => -1e9), hi = P.map(() => 1e9);
      P.forEach((p, k) => {for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [o, a, b] of DG.get((Math.floor(p.x / 20) + i) + ',' + (Math.floor(p.z / 20) + j)) || []) {if (o.foot || o === w) continue;
        const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z) > o.w / 2 + w.w / 2 + .5) continue;
        const yc = a.y + (b.y - a.y) * t; if (Math.abs(p.y - yc) >= 5.9) continue;
        if ((w.layer || 1) > (o.layer || 1) || ((w.layer || 1) === (o.layer || 1) && p.y >= yc)) lo[k] = Math.max(lo[k], yc + 6);
        else {const g = Math.max(ground(p.x, p.z), 0) + 5.5; if (yc - 5.9 >= g) hi[k] = Math.min(hi[k], yc - 5.9); else lo[k] = Math.max(lo[k], yc + 6);}}});
      if (lo.every(v => v < -1e8) && hi.every(v => v > 1e8)) continue;
      const ny = P.map((p, k) => {let up = -1e9, dn = 1e9; P.forEach((q, j) => {const d = Math.abs(q.s - p.s) * .25; if (lo[j] > -1e8) up = Math.max(up, lo[j] - d); if (hi[j] < 1e8) dn = Math.min(dn, hi[j] + d);}); return Math.min(Math.max(p.y, up), dn < 1e8 ? Math.max(dn, -1e9) : 1e9);});
      let mx = 0; P.forEach((p, k) => {if (Math.abs(ny[k] - p.y) > .01) {mx = Math.max(mx, Math.abs(ny[k] - p.y)); p.y = ny[k]; lifted++;}}); if (mx) (ctx._footLiftW = ctx._footLiftW || []).push([w.i, Math.round(P[0].x), Math.round(P[0].z), +mx.toFixed(1), P.length, Math.round(P[P.length - 1].s)]);}
      ctx._footLift = lifted;}
    const deckBelow = (p, wi) => {let best = null;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [o, a, b] of DG.get((Math.floor(p.x / 20) + i) + ',' + (Math.floor(p.z / 20) + j)) || []) {if (o.i === wi) continue;
        const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z) > o.w / 2 + .2) continue;
        const y = a.y + (b.y - a.y) * t; if (y < p.y - .06 && y > p.y - 1.4 && (best === null || y > best)) best = y;}
      return best;};
    for (const w of ways) for (const p of w.pts) p.below = OLD537 ? null : deckBelow(p, w.i);
    for (const w of ways) {
      const pts = w.pts;
      for (let k = 0; k < pts.length - 1; k++) {
        const a = pts[k], b = pts[k + 1], ha = a.hw || w.w / 2, hb = b.hw || w.w / 2, hw = (ha + hb) / 2;   // 每个点各自的半宽（v=540 起平行叠着的匝道会收窄，见上面 g）
        const aL = [a.x + a.nx * ha, a.z + a.nz * ha], aR = [a.x - a.nx * ha, a.z - a.nz * ha], bL = [b.x + b.nx * hb, b.z + b.nz * hb], bR = [b.x - b.nx * hb, b.z - b.nz * hb];
        const ua = a.s / 6, ub = b.s / 6;
        // 路面（两种绕向都放一份不划算：算一下朝上）
        top.push([aL[0], a.y, aL[1], ua, 0], [bR[0], b.y, bR[1], ub, w.w / 6], [aR[0], a.y, aR[1], ua, w.w / 6], [aL[0], a.y, aL[1], ua, 0], [bL[0], b.y, bL[1], ub, 0], [bR[0], b.y, bR[1], ub, w.w / 6]);
        const elevated = a.y - Math.max(ground(a.x, a.z), 0) > 1.2;
        if (elevated) {
          // 桥身往下 1.4 米；底下有别的桥面（a.below / b.below）就收住，不插进下层的路面——用户：高低两层不能重叠穿插
          const dA = a.below == null ? a.y - 1.4 : Math.max(a.y - 1.4, Math.min(a.below + .02, a.y - .06));
          const dB = b.below == null ? b.y - 1.4 : Math.max(b.y - 1.4, Math.min(b.below + .02, b.y - .06));
          for (const [p0, p1, sgn] of [[aL, bL, 1], [aR, bR, -1]]) {
            side.push([p0[0], dA, p0[1]], [p1[0], b.y, p1[1]], [p0[0], a.y, p0[1]], [p0[0], dA, p0[1]], [p1[0], dB, p1[1]], [p1[0], b.y, p1[1]]);
            side.push([p0[0], dA, p0[1]], [p0[0], a.y, p0[1]], [p1[0], b.y, p1[1]], [p0[0], dA, p0[1]], [p1[0], b.y, p1[1]], [p1[0], dB, p1[1]]);
            // 底面
            side.push([aL[0], dA, aL[1]], [aR[0], dA, aR[1]], [bR[0], dB, bR[1]], [aL[0], dA, aL[1]], [bR[0], dB, bR[1]], [bL[0], dB, bL[1]]);
          }
        }
        // 车行桥面的护栏（防撞墙 + 扶手 / 声屏障）先记下来，等所有桥面都过一遍、知道哪里和别的桥面接上了再做（见下面「高架护栏」）
        if (!w.foot) for (const [p0, p1, sg] of [[aL, bL, 1], [aR, bR, -1]]) BC.push({wi: w.i, p0, p1, sg, a, b, nz: (w.noise || []).some(([s0, s1, sd]) => sd === sg && (a.s + b.s) / 2 >= s0 && (a.s + b.s) / 2 <= s1)});
        // 人行天桥：外边一道 0.9 米混凝土矮墙 + 上面一根钢管
        if (w.foot) for (const [p0, p1, sg] of [[aL, bL, 1], [aR, bR, -1]]) {
          const ix = -sg * a.nx * .35, iz = -sg * a.nz * .35, jx = -sg * b.nx * .35, jz = -sg * b.nz * .35;
          const box = (h0, h1, inset0, inset1, arr) => {
            const A0 = [p0[0] + ix * inset0, p0[1] + iz * inset0], A1 = [p0[0] + ix * inset1, p0[1] + iz * inset1], B0 = [p1[0] + jx * inset0, p1[1] + jz * inset0], B1 = [p1[0] + jx * inset1, p1[1] + jz * inset1];
            for (const [X, Z] of [[A0, B0], [A1, B1]]) {arr.push([X[0], a.y + h0, X[1]], [Z[0], b.y + h1, Z[1]], [X[0], a.y + h1, X[1]], [X[0], a.y + h0, X[1]], [Z[0], b.y + h0, Z[1]], [Z[0], b.y + h1, Z[1]]); arr.push([X[0], a.y + h0, X[1]], [X[0], a.y + h1, X[1]], [Z[0], b.y + h1, Z[1]], [X[0], a.y + h0, X[1]], [Z[0], b.y + h1, Z[1]], [Z[0], b.y + h0, Z[1]]);}
            arr.push([A0[0], a.y + h1, A0[1]], [A1[0], a.y + h1, A1[1]], [B1[0], b.y + h1, B1[1]], [A0[0], a.y + h1, A0[1]], [B1[0], b.y + h1, B1[1]], [B0[0], b.y + h1, B0[1]]);
          };
          box(-.05, .9, 0, 1, par);
          box(1.05, 1.15, .3, .7, rail);
        }
        // 主桥上的车道分隔虚线
        if (OLDDECK && w.main && w.lanes > 1) for (let ln = 1; ln < w.lanes; ln++) {
          const off = -hw + .8 + ln * 3.5;
          const ph = a.s % 9; if (ph < 3) {
            const x0 = a.x - a.nx * off, z0 = a.z - a.nz * off, x1 = b.x - b.nx * off, z1 = b.z - b.nz * off, dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, ox = -dz / l * .08, oz = dx / l * .08;
            lines.push([x0 - ox, a.y + .03, z0 - oz], [x1 + ox, b.y + .03, z1 + oz], [x1 - ox, b.y + .03, z1 - oz], [x0 - ox, a.y + .03, z0 - oz], [x0 + ox, a.y + .03, z0 + oz], [x1 + ox, b.y + .03, z1 + oz]);
          }
        }
        segs.push({ax: a.x, az: a.z, bx: b.x, bz: b.z, ay: a.y, by: b.y, ar: a.yr, br: b.yr, hw: hw - .45, wi: w.i, f: k === 0, l: k === pts.length - 2});   // f / l：这条桥面的头一段 / 末一段（桥面在端点齐头切断，超出去不算桥面）
        // 桥墩
        if (elevated && Math.floor(a.s / 30) !== Math.floor(b.s / 30) && !(HCPIER && /海沧大桥/.test(w.m.nm || '') && a.x > -2665 && a.x < -1547 && a.z < -5930 && a.z > -6030)) {   // 海沧大桥悬索段不立高架桥墩：两座塔就是支点（实景两塔之间、边跨都没有桥墩）
          const g = Math.min(ground(a.x, a.z), -4);
          for (const o of [-hw * .5, hw * .5]) piers.push({x: a.x + a.nx * o, z: a.z + a.nz * o, y0: g, y1: a.y - 1.4});
        }
      }
    }
    const mk = (arr, mat, uv = false) => {
      if (!arr.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(arr.flatMap(v => [v[0], v[1], v[2]]), 3));
      if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(arr.flatMap(v => [v[3], v[4]]), 2));
      else {const u = []; for (const v of arr) u.push((v[0] + v[2]) / 4, v[1] / 4); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));}
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; scene.add(m); return m;
    };
    // 路面三角形的绕向不定：双面画
    deckMat.side = THREE.DoubleSide; concrete.side = THREE.DoubleSide; railMat.side = THREE.DoubleSide; lineM.side = THREE.DoubleSide;
    farTiles(mk(top, deckMat, true), 3500); farTiles(mk(side, concrete), 3500); farTiles(mk(par, concrete), 1800); farTiles(mk(rail, railMat), 900); farTiles(mk(lines, lineM), 700);   // 远了不画（见开头 farTiles）
    // 桥面标线（地编 v=540，用户：「高架的材质跟公路的材质要一样」——车道线、边线也一样）：照 build_world.py 地面马路的标线规则——
    //   双向路中间两道黄实线（各离中线 0.15 米），每侧车道之间白虚线；单行路车道之间白虚线；trunk / primary / secondary 两边离路缘 0.5 米白实线；
    //   线宽 0.15 米，虚线 3 米画、6 米空；颜色、材质和 city.js 地面标线一样。service（BRT、小路）、路宽 < 6 米的不画；
    //   车道数照地面的算法从路宽反推（单行 3.4 米一条道，双向 6.8 米一对）；落在别的桥面上（匝道并进主线那一截、两幅并在一起）的那几段不画，免得一条边线横穿别人的车道
    if (!OLDDECK) {
      const MG = new Map(); for (const sg of segs) {const r = sg.hw + 1; for (let i = Math.floor((Math.min(sg.ax, sg.bx) - r) / 20); i <= Math.floor((Math.max(sg.ax, sg.bx) + r) / 20); i++) for (let j = Math.floor((Math.min(sg.az, sg.bz) - r) / 20); j <= Math.floor((Math.max(sg.az, sg.bz) + r) / 20); j++) {const k = i + ',' + j; if (!MG.has(k)) MG.set(k, []); MG.get(k).push(sg);}}
      const onDeck = (x, z, y, wi) => {for (const sg of MG.get(Math.floor(x / 20) + ',' + Math.floor(z / 20)) || []) {if (sg.wi === wi || ways[sg.wi].foot) continue; const dx = sg.bx - sg.ax, dz = sg.bz - sg.az, t = Math.max(0, Math.min(1, ((x - sg.ax) * dx + (z - sg.az) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(sg.ax + dx * t - x, sg.az + dz * t - z) <= sg.hw + .65 && Math.abs(sg.ay + (sg.by - sg.ay) * t - y) < .6) return true;} return false;};
      const MC = new Map(), YL = [.92, .72, .2], WH = [.95, .95, .93];   // 按 300 米分块，离镜头 700 米外整块不画（细线远了也看不见）
      for (const w of ways) {if (w.foot) continue; const m = w.m, wd = w.stdLanes ? w.stdLanes * 3.5 + (w.stdEmg || 0) : w.w - 1; if (/^(service|living_street)/.test(m.hw || '') || (!w.stdLanes && wd < 6)) continue;
        const one = w.stdLanes ? w.stdOne : m.one === 'yes' || m.one === '-1' || w.main, lanes = w.stdLanes || (one ? Math.max(1, Math.round(wd / 3.4)) : Math.max(2, 2 * Math.round(wd / 6.8))), LN = [];   // 标准断面：车道线条数 = 定好的车道数，每条 3.5 米
        if (!one) {LN.push([-.15, 0, YL], [.15, 0, YL]); const per = Math.max(1, lanes >> 1); for (let k = 1; k < per; k++) for (const sd of [-1, 1]) LN.push([sd * k * (wd / 2) / per, 1, WH]);}
        else if (w.stdEmg) {const sd = m.one === '-1' ? -1 : 1; LN.push([sd * (wd / 2 - w.stdEmg), 0, WH]);}   // 单车道匝道：车道和右侧应急车道之间一道白实线（法线 n 朝行车方向右手边）
        else for (let k = 1; k < lanes; k++) LN.push([-wd / 2 + k * wd / lanes, 1, WH]);
        if (w.stdLanes) for (const sd of [-1, 1]) LN.push([sd * wd / 2, 0, WH]);   // 标准断面：车行道两边白实线（外面是 0.5 米路肩）
        else if (/^(trunk|primary|secondary)$/.test(m.hw || '') || w.main) for (const sd of [-1, 1]) LN.push([sd * (wd / 2 - .5), 0, WH]);
        const P = w.pts;
        for (const [off, dash, c] of LN) for (let k = 0; k + 1 < P.length; k++) {const a = P[k], b = P[k + 1], len = b.s - a.s; if (len < .01) continue;
          const pcs = []; if (!dash) pcs.push([a.s, b.s]); else {let s0 = a.s; while (s0 < b.s - .01) {const ph = ((s0 % 9) + 9) % 9; if (ph < 3) {const s1 = Math.min(b.s, s0 + 3 - ph); pcs.push([s0, s1]); s0 = s1 + .001;} else s0 += 9 - ph;}}
          for (const [s0, s1] of pcs) {const f0 = (s0 - a.s) / len, f1 = (s1 - a.s) / len, at = f => {const nx = a.nx + (b.nx - a.nx) * f, nz = a.nz + (b.nz - a.nz) * f, l = Math.hypot(nx, nz) || 1, sc = ((a.hw || w.w / 2) + ((b.hw || w.w / 2) - (a.hw || w.w / 2)) * f) / (w.w / 2), o = off * sc; return [a.x + (b.x - a.x) * f + nx / l * o, a.y + (b.y - a.y) * f + .04, a.z + (b.z - a.z) * f + nz / l * o];};
            const A = at(f0), B = at(f1), fm = at((f0 + f1) / 2); if (onDeck(fm[0], fm[2], fm[1] - .04, w.i)) continue;
            const dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz) || 1, ox = -dz / l * .075, oz = dx / l * .075, ck = Math.floor(A[0] / 300) + ',' + Math.floor(A[2] / 300);
            if (!MC.has(ck)) MC.set(ck, {pos: [], col: []}); const {pos, col} = MC.get(ck);
            pos.push(A[0] - ox, A[1], A[2] - oz, B[0] + ox, B[1], B[2] + oz, B[0] - ox, B[1], B[2] - oz, A[0] - ox, A[1], A[2] - oz, A[0] + ox, A[1], A[2] + oz, B[0] + ox, B[1], B[2] + oz);
            for (let q = 0; q < 6; q++) col.push(...c);}}}
      const mm = new THREE.MeshStandardMaterial({color: '#f2f2ee', roughness: .7, vertexColors: true, side: THREE.DoubleSide}), MK = []; let nq = 0;
      for (const {pos, col} of MC.values()) {const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        const nn = new Float32Array(pos.length); for (let k = 1; k < nn.length; k += 3) nn[k] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.computeBoundingSphere();
        const m = new THREE.Mesh(g, mm); m.receiveShadow = true; scene.add(m); MK.push(m); nq += pos.length / 18;}
      updaters.push((dt, cam) => {if (!cam) return; const cp = cam.position; for (const m of MK) {const c = m.geometry.boundingSphere.center; m.visible = (c.x - cp.x) ** 2 + (c.z - cp.z) ** 2 < (700 + m.geometry.boundingSphere.radius) ** 2;}});
      ctx._deckMarks = nq;
    }
    // 法线朝上修一下（双面材质用的是正面法线，朝下会发黑）
    scene.traverse(o => {if (o.isMesh && (o.material === deckMat || o.material === lineM)) {const n = o.geometry.attributes.normal; for (let k = 0; k < n.count; k++) if (n.getY(k) < 0) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k));}});
    // ===================== 高架护栏（地编）：防撞墙 + 扶手，挨着小区的路段加声屏障；车撞得上、翻不出去 =====================
    // 依据（百度图片实景，2026-11-30）：仙岳路高架、演武大桥两侧都是浅灰白混凝土防撞墙（F 型：外侧竖直、内侧下半截斜坡），墙顶一道浅色钢扶手；
    //       厦门城市高架穿过小区的路段，临小区一侧在防撞墙上立钢立柱、装浅蓝透明隔声板（2.5 米上下高）；演武大桥是临海观景桥，不装声屏障
    // 玩具风：墙高 1.06 米、顶上两个角切圆，浅灰白；扶手天蓝方管（和街上护栏的蓝扶手同色）+ 白立柱；声屏障蓝灰立柱 + 半透明浅蓝板
    // 墙里 0.3 米那点落在别的车行桥面上（匝道并线、分岔、上下行两幅叠着）不做墙，路中间不留障碍；两幅之间缝 < 1.5 米的补一条路面也不做墙；离地不到 0.3 米的落地段不做
    // 全城按 400 米分块合并（每块一个不透明网格 + 一个声屏障玻璃网格），离镜头 1500 米外整块不画
    {
      const PROF = [[0, -.3], [0, 1.0], [.04, 1.06], [.18, 1.06], [.22, 1.0], [.26, .32], [.46, .1], [.46, -.02]];   // 截面 [离桥边往里, 高]：外侧底 → 墙顶 → 内侧斜坡
      const C_WALL = new THREE.Color('#acaba5'), C_TOE = new THREE.Color('#878580'), C_RAIL = new THREE.Color('#7fbbe8'), C_POST = new THREE.Color('#f3f5f6'), C_NP = new THREE.Color('#8aa0b4');
      // 判断「这点在别的桥面上」：20 米网格
      const GG = new Map();
      for (const s of segs) {const r = s.hw + 4; for (let i = Math.floor((Math.min(s.ax, s.bx) - r) / 20); i <= Math.floor((Math.max(s.ax, s.bx) + r) / 20); i++) for (let j = Math.floor((Math.min(s.az, s.bz) - r) / 20); j <= Math.floor((Math.max(s.az, s.bz) + r) / 20); j++) {const k = i + ',' + j; if (!GG.has(k)) GG.set(k, []); GG.get(k).push(s);}}
      // 这点落在别的车行桥面上（高差 < 1 米）：匝道并线、分岔、上下行两幅叠在一起——都不做墙（用户：道路中间不需要有障碍物；v=363 的中央分隔墙去掉了）
      const onOther = (x, z, y, wi, tol, sameOnly, margin = .45, noCut = false) => {for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of GG.get((Math.floor(x / 20) + i) + ',' + (Math.floor(z / 20) + j)) || []) {if (s.wi === wi || ways[s.wi].foot) continue;
        if (sameOnly && !sameDeck(ways[wi], ways[s.wi])) continue;   // 预留：只有需要「只认同路两幅」时才传 true
        const dx = s.bx - s.ax, dz = s.bz - s.az, t0 = ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1), t = Math.max(0, Math.min(1, t0));
        if (!OLDDECK && !noCut && ((s.f && t0 < -.02) || (s.l && t0 > 1.02))) continue;   // 地编 v=540：超出别的桥面端点的不算在它上面（桥面齐头切断）——原来按圆头算，首尾相接的两段在接缝两边的墙都被判掉，留个口子
        if (Math.hypot(s.ax + dx * t - x, s.az + dz * t - z) <= s.hw + margin && Math.abs(s.ay + (s.by - s.ay) * t - y) < (tol || 1)) return true;} return false;};
      // 头顶上有桥面（在桥面范围外扩 0.5 米内）：city.js 登记路灯杆、街具碰撞时跳过（小障碍不分高度，会挡住桥上开过去的车）；
      // maxH 给了的话只算离地不到 maxH 米的桥面（city.js 画路灯时用 10：路灯 9.5 米高，桥再低就从桥面里穿出来，干脆不画）
      // 地编 2026-12-03：这点头顶上最低那层车行桥面的高度（没有就 null）——city.js 把穿过桥面的楼的碰撞只算到桥底，桥上的车不再被楼挡（check_deck_rail.js 车道障碍「bld」）
      ctx.deckYOver = (x, z) => {let best = null; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of GG.get((Math.floor(x / 20) + i) + ',' + (Math.floor(z / 20) + j)) || []) {if (ways[s.wi].foot) continue;
        const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(s.ax + dx * t - x, s.az + dz * t - z) <= s.hw + .45) {const y = s.ay + (s.by - s.ay) * t; if (y - Math.max(ground(x, z), 0) > 1.2 && (best === null || y < best)) best = y;}} return best;};
      ctx.deckOver = (x, z, maxH = 1e9) => {for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of GG.get((Math.floor(x / 20) + i) + ',' + (Math.floor(z / 20) + j)) || []) {
        const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(s.ax + dx * t - x, s.az + dz * t - z) <= s.hw + .95 && s.ay + (s.by - s.ay) * t - ground(x, z) < maxH) return true;} return false;};
      // 不长树（地编 高架返修）：任何桥面、高架、匝道、天桥的投影外扩 3 米、再加树冠半径（3 米 × 树的缩放 sc）内都不种，不管桥多高
      // （v=371 前只管离地 14 米以下的桥，湖里那段还有树冠冒在车道上）；检查脚本 tools/v2/check_tree_deck.py：树冠和桥面相交 29 → 0
      {const prevNT = ctx.noTree; ctx.noTree = (x, z, sc = 1) => {const R = 3 + 3 * sc; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of GG.get((Math.floor(x / 20) + i) + ',' + (Math.floor(z / 20) + j)) || []) {
        const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(s.ax + dx * t - x, s.az + dz * t - z) <= s.hw + .45 + R) return true;} return !!(prevNT && prevNT(x, z, sc));};}
      // ===== 地编 2026-12-03 高架标准断面 · 分岔导流区（用户：「栏杆连接特别奇怪」）=====
      //   两条车行桥面从同一个节点分开（方向差 < 35°、高差 < 0.6 米）：沿两条往外走，量两块桥面边缘之间的缝——从不再重叠到缝宽 1.5 米这一段是导流区：
      //   铺路面（登记成两边桥面都认的路面，下面判墙时墙外是导流区就不做墙；分流鼻之前不露地面缝）+ 白色导流斜纹；缝到 1.5 米处是分流鼻（下面两侧护栏用半圆收住、摆防撞桶）
      //   ?oldstdrail 看不做导流区、护栏不连成整条的
      const STDRAIL = STD && !/oldstdrail/.test(location.search), GORE = [], NOSE = [];
      const DEEPT = STD && !/oldlevel/.test(location.search) ? 1.1 : 1.6;   // 墙线落进别的车道、对方高差在这以内才不做墙。第三版：差 1.1~1.6 米的（匝道贴着主线底下走）照做墙——原来判掉了，车从匝道边开下去（仙岳路 #128827174）；墙在上层桥面底下
      if (STDRAIL) {const carW = ways.filter(w => !w.foot), GSEG = [];
        // 沿一条桥面从第 k0 个点往 dir 方向走 s 米：中线点、法线、半宽、高
        const walk = (w, k0, dir, s) => {const P = w.pts; let acc = 0, k = k0; while (true) {const k2 = k + dir; if (k2 < 0 || k2 >= P.length) return null; const a = P[k], b = P[k2], l = Math.abs(b.s - a.s) || .001;
            if (acc + l >= s) {const f = (s - acc) / l, nx = a.nx + (b.nx - a.nx) * f, nz = a.nz + (b.nz - a.nz) * f, nl = Math.hypot(nx, nz) || 1; return {x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, y: a.y + (b.y - a.y) * f, nx: nx / nl, nz: nz / nl, hw: (a.hw || w.w / 2) + ((b.hw || w.w / 2) - (a.hw || w.w / 2)) * f};}
            acc += l; k = k2;}};
        const NM = new Map(); for (const w of carW) w.pts.forEach((p, k) => {if (p.n == null) return; if (!NM.has(p.n)) NM.set(p.n, []); NM.get(p.n).push([w, k]);});
        for (const L of NM.values()) {if (L.length < 2) continue; const D = []; for (const [w, k] of L) for (const dir of [1, -1]) {const q = w.pts[k + dir]; if (!q) continue; const p = w.pts[k], l = Math.hypot(q.x - p.x, q.z - p.z) || 1; D.push({w, k, dir, ux: (q.x - p.x) / l, uz: (q.z - p.z) / l});}
          for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) {const A = D[i], B = D[j]; if (A.w === B.w || A.ux * B.ux + A.uz * B.uz < Math.cos(35 * Math.PI / 180)) continue;
            let s0 = null, s1 = null, side = 0; const pa = [], pb = [];
            for (let s = 0; s <= 160; s += 1.5) {const a = walk(A.w, A.k, A.dir, s), b = walk(B.w, B.k, B.dir, s); if (!a || !b) break; if (Math.abs(a.y - b.y) > 1.2) break;   /* 并线前匝道还差 1 米左右的也算（不然那儿露个黑洞、两个墙头杵着） */
              const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), gap = d - a.hw - b.hw; if (!side && d > .3) side = Math.sign(dx * a.nx + dz * a.nz) || 1; if (!side) continue;
              const sb = d > .3 ? (-Math.sign(dx * b.nx + dz * b.nz) || -side) : -side;   // B 朝 A 那一侧
              if (gap > -.05 && s0 === null) s0 = s;
              if (s0 !== null) {pa.push([a.x + a.nx * side * a.hw, a.y, a.z + a.nz * side * a.hw]); pb.push([b.x + b.nx * sb * b.hw, b.y, b.z + b.nz * sb * b.hw]);}
              if (s0 !== null && gap >= 1.6) {s1 = s; break;}}
            if (s0 === null || s1 === null || pa.length < 2) continue;
            GORE.push([...pa, ...pb.slice().reverse()]);
            for (let q = 0; q + 1 < pa.length; q++) {const m0 = [(pa[q][0] + pb[q][0]) / 2, (pa[q][2] + pb[q][2]) / 2], m1 = [(pa[q + 1][0] + pb[q + 1][0]) / 2, (pa[q + 1][2] + pb[q + 1][2]) / 2], hw = Math.max(Math.hypot(pa[q + 1][0] - pb[q + 1][0], pa[q + 1][2] - pb[q + 1][2]), Math.hypot(pa[q][0] - pb[q][0], pa[q][2] - pb[q][2])) / 2 + .15;
              GSEG.push({ax: m0[0], az: m0[1], bx: m1[0], bz: m1[1], ay: pb[q][1], by: pb[q + 1][1], hw, wi: A.w.i, gore: true}, {ax: m0[0], az: m0[1], bx: m1[0], bz: m1[1], ay: pa[q][1], by: pa[q + 1][1], hw, wi: B.w.i, gore: true});}   /* 两份：wi 是 A 的那份给 B 看（B 的高度），反过来一样 */   // 两份：各算「对方」的路面，两边桥面判墙时都认
            const e1 = pa[pa.length - 1], e2 = pb[pb.length - 1]; NOSE.push({a: e1, b: e2, c: [(e1[0] + e2[0]) / 2, (e1[1] + e2[1]) / 2, (e1[2] + e2[2]) / 2], g: [(pa[0][0] + pb[0][0]) / 2, (pa[0][2] + pb[0][2]) / 2]});}}
        for (const g of GSEG) {segs.push(g); const r = g.hw + 4; for (let i = Math.floor((Math.min(g.ax, g.bx) - r) / 20); i <= Math.floor((Math.max(g.ax, g.bx) + r) / 20); i++) for (let j = Math.floor((Math.min(g.az, g.bz) - r) / 20); j <= Math.floor((Math.max(g.az, g.bz) + r) / 20); j++) {const k = i + ',' + j; if (!GG.has(k)) GG.set(k, []); GG.get(k).push(g);}}}
      if (OLDDECK) for (const c of BC) {
        const mx = (c.p0[0] + c.p1[0]) / 2, mz = (c.p0[1] + c.p1[1]) / 2, my = (c.a.y + c.b.y) / 2, ix = -c.sg * (c.a.nx + c.b.nx) / 2, iz = -c.sg * (c.a.nz + c.b.nz) / 2;
        // 墙线（离桥边 0.23 米）每米一个点、再加中间往里 0.3 米那点：哪一点落在别的车行桥面上（高差 < 1.6 米）就不做——墙会陷进别人的路面、或者杵在两幅叠着的路中间
        const onW = (f, ins) => {const p = [c.p0[0] + (c.p1[0] - c.p0[0]) * f + ix * ins, c.p0[1] + (c.p1[1] - c.p0[1]) * f + iz * ins]; return onOther(p[0], p[1], c.a.y + (c.b.y - c.a.y) * f, c.wi, 1.6);};
        const nW = Math.max(2, Math.ceil(Math.hypot(c.p1[0] - c.p0[0], c.p1[1] - c.p0[1])));
        c.keep = my - Math.max(ground(mx, mz), 0) > .3 && !onW(.5, .3); for (let j = 0; j <= nW && c.keep; j++) if (onW(Math.min(.99, Math.max(.01, j / nW)), .23)) c.keep = false;
        // 两幅之间只隔一条不到 1.5 米的缝（并排、没叠上）：墙也不做，缝用一条路面补平（下面「补缝」），车能横着开过去、不会掉进缝里
        if (c.keep && onOther(mx - ix * 1.5, mz - iz * 1.5, my, c.wi, .25)) {c.keep = false; c.fill = true;}
      } else {
        // 地编 v=540：墙按每米判断，落在别的桥面上（高差 < 1 米）的那几米不做、其余照做——原来 6 米一段只要有一点碰到就整段不做，
        // 匝道分岔口、两幅并线处留下一截截没护栏的边（普查 d2「缺护栏」）
        const OLDGAP = /oldgap/.test(location.search);   // ?oldgap 看改前的分岔口护栏
        const NB = [], lp = (a, b, f) => ({x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, y: a.y + (b.y - a.y) * f, yr: a.yr + (b.yr - a.yr) * f, nx: a.nx + (b.nx - a.nx) * f, nz: a.nz + (b.nz - a.nz) * f, s: a.s + (b.s - a.s) * f});
        for (const c of BC) {
          const mx = (c.p0[0] + c.p1[0]) / 2, mz = (c.p0[1] + c.p1[1]) / 2, my = (c.a.y + c.b.y) / 2, ix = -c.sg * (c.a.nx + c.b.nx) / 2, iz = -c.sg * (c.a.nz + c.b.nz) / 2;
          const onW = (f, ins) => {const p = [c.p0[0] + (c.p1[0] - c.p0[0]) * f + ix * ins, c.p0[1] + (c.p1[1] - c.p0[1]) * f + iz * ins]; return onOther(p[0], p[1], c.a.y + (c.b.y - c.a.y) * f, c.wi, 1);};
          const nW = Math.max(2, Math.ceil(Math.hypot(c.p1[0] - c.p0[0], c.p1[1] - c.p0[1])));
          c.keep = false; NB.push(c);
          if (my - Math.max(ground(mx, mz), 0) <= .3) continue;
          // 地编 2026-12-03（开车实测从缺口开下去的 4 处里 3 处）：补缝要两头都真搭在对方桥面上——两幅分开的地方只有中间搭着，补缝路面伸出去外沿悬空又没墙，车从那儿开下去
          const fillOK = f => onOther(c.p0[0] + (c.p1[0] - c.p0[0]) * f - ix * 1.5, c.p0[1] + (c.p1[1] - c.p0[1]) * f - iz * 1.5, c.a.y + (c.b.y - c.a.y) * f, c.wi, .25);
          if (fillOK(.5) && !onW(.5, .23) && (OLDGAP || (fillOK(.05) && fillOK(.95)))) {c.fill = true; continue;}
          // 墙外 0.57 米（离墙线 0.8 米）就是别的同高桥面：两块路面挨着，墙夹在中间挡路（普查 d1）——也不做
          const outS = f => {const x = c.p0[0] + (c.p1[0] - c.p0[0]) * f - ix * .57, z = c.p0[1] + (c.p1[1] - c.p0[1]) * f - iz * .57; return onOther(x, z, c.a.y + (c.b.y - c.a.y) * f, c.wi, .3);};
          // 地编 2026-12-03（高架收尾，普查 d2「匝道分岔口 1~2 米护栏缺口」111 处）：两条桥刚分开那 1~2 米，墙线还压着对方桥面的边、墙外却已经悬空——
          //   原来「墙线压着别的桥面」就不做，留了口子。改成只看墙外：墙外 0.57 米有同高能开的路面才不做（墙夹在两块路面中间，d1）；墙线压着别的桥面、墙外悬空的照做
          //   墙线落进别的桥面车道里（离对方中线 < 半宽 + 0.15 米，就是压过路缘进了车道，普查 d3）的那几米也不做
          const deepW = f => {const x = c.p0[0] + (c.p1[0] - c.p0[0]) * f + ix * .23, z = c.p0[1] + (c.p1[1] - c.p0[1]) * f + iz * .23; return onOther(x, z, c.a.y + (c.b.y - c.a.y) * f, c.wi, DEEPT, false, .15);};
          const ok = []; for (let j = 0; j <= nW; j++) {const f = Math.min(.99, Math.max(.01, j / nW)); ok.push(OLDGAP ? !onW(f, .23) && !onW(f, .6) && !outS(f) : !outS(f) && !deepW(f));}
          if (ok.every(v => v)) {c.keep = true; continue;}
          for (let j = 0; j < nW;) {if (!ok[j] || !ok[j + 1]) {j++; continue;} let e = j + 1; while (e < nW && ok[e + 1]) e++;
            const f0 = j / nW, f1 = e / nW; if ((f1 - f0) * nW >= 1) NB.push({wi: c.wi, sg: c.sg, nz: c.nz, keep: true, p0: [c.p0[0] + (c.p1[0] - c.p0[0]) * f0, c.p0[1] + (c.p1[1] - c.p0[1]) * f0], p1: [c.p0[0] + (c.p1[0] - c.p0[0]) * f1, c.p0[1] + (c.p1[1] - c.p0[1]) * f1], a: lp(c.a, c.b, f0), b: lp(c.a, c.b, f1)}); j = e;}
        }
        BC.length = 0; BC.push(...NB);
      }
      // 补缝路面（别的桥面铺过来的那 1.6 米）盖到的墙也不做：两幅缝边上一边判出来要补缝、另一边没判出来时，补缝的路面会压在对面的墙上
      {const FS = []; for (const c of BC) if (c.fill) {const o = 1.6 / 2; FS.push({wi: c.wi, ax: c.p0[0] + c.sg * c.a.nx * o, az: c.p0[1] + c.sg * c.a.nz * o, bx: c.p1[0] + c.sg * c.b.nx * o, bz: c.p1[1] + c.sg * c.b.nz * o, ay: c.a.y, by: c.b.y, ox: c.sg * (c.a.nx + c.b.nx) / 2, oz: c.sg * (c.a.nz + c.b.nz) / 2});}
        const FG = new Map(); for (const f of FS) {const k = Math.floor((f.ax + f.bx) / 40) + ',' + Math.floor((f.az + f.bz) / 40); if (!FG.has(k)) FG.set(k, []); FG.get(k).push(f);}
        const inFill = (x, z, y, wi) => {for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const f of FG.get((Math.floor(x / 20) + i) + ',' + (Math.floor(z / 20) + j)) || []) {if (f.wi === wi) continue;
          const dx = f.bx - f.ax, dz = f.bz - f.az, t = Math.max(0, Math.min(1, ((x - f.ax) * dx + (z - f.az) * dz) / (dx * dx + dz * dz || 1)));
          if (Math.hypot(f.ax + dx * t - x, f.az + dz * t - z) <= .85 && Math.abs(f.ay + (f.by - f.ay) * t - y) < 1.6) return true;} return false;};
        for (const c of BC) {if (!c.keep) continue; const ix = -c.sg * (c.a.nx + c.b.nx) / 2, iz = -c.sg * (c.a.nz + c.b.nz) / 2, n = Math.max(2, Math.ceil(Math.hypot(c.p1[0] - c.p0[0], c.p1[1] - c.p0[1])));
          for (let j = 0; j <= n; j++) {const f = j / n, x = c.p0[0] + (c.p1[0] - c.p0[0]) * f + ix * .23, z = c.p0[1] + (c.p1[1] - c.p0[1]) * f + iz * .23; if (inFill(x, z, c.a.y + (c.b.y - c.a.y) * f, c.wi)) {c.keep = false; break;}}}
        // 地编 2026-12-03（高架「能开」收尾）：护栏补漏——上面几条规则（墙外有路面、墙线进了别的车道、补缝）各自都对，叠在一起还会在分岔、补缝收头处留口子，
        //   开车实测能从口子开下去。最后沿每条车行桥面两边每米再查一遍：离地 > 1.5 米、0.6 米内没墙、墙外 0.5 和 1.2 米处都没有能开的路面（桥面 / 补缝，高差 < 0.6 米）、
        //   墙线也不在别的车道里——补一段墙。?oldpatch 看不补的
        if (!OLDDECK && !/oldpatch/.test(location.search)) {const WG = new Map(), WL = [];
          for (const c of BC) {if (!c.keep) continue; const ix = -c.sg * (c.a.nx + c.b.nx) / 2, iz = -c.sg * (c.a.nz + c.b.nz) / 2, q = [c.p0[0] + ix * .23, c.p0[1] + iz * .23, c.a.y, c.p1[0] + ix * .23, c.p1[1] + iz * .23, c.b.y], k = WL.length; WL.push(q);
            for (let a = Math.floor((Math.min(q[0], q[3]) - 1) / 8); a <= Math.floor((Math.max(q[0], q[3]) + 1) / 8); a++) for (let b = Math.floor((Math.min(q[1], q[4]) - 1) / 8); b <= Math.floor((Math.max(q[1], q[4]) + 1) / 8); b++) {const kk = a + ',' + b; if (!WG.has(kk)) WG.set(kk, []); WG.get(kk).push(k);}}
          const wallNear = (x, z, y) => {for (const k of WG.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) || []) {const q = WL[k], dx = q[3] - q[0], dz = q[4] - q[1], t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (z - q[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(q[0] + dx * t - x, q[1] + dz * t - z) < .6 && Math.abs(q[2] + (q[5] - q[2]) * t - y) < .5) return true;} return false;};
          const drv = (x, z, y, wi) => onOther(x, z, y, wi, .6) || inFill(x, z, y, wi);
          let np = 0;
          for (const s of segs) {if (ways[s.wi].foot) continue; const L = Math.hypot(s.bx - s.ax, s.bz - s.az); if (L < .5) continue; const ux = (s.bx - s.ax) / L, uz = (s.bz - s.az) / L, E = s.hw + .45, n = Math.max(1, Math.ceil(L));
            for (const sg of [1, -1]) {const nx = -uz * sg, nz = ux * sg; let run = null;
              const at = t => {const cx = s.ax + (s.bx - s.ax) * t, cz = s.az + (s.bz - s.az) * t; return {cx, cz, y: s.ay + (s.by - s.ay) * t};};
              const flush = () => {if (run && run.j1 > run.j0) {const A = at(run.j0 / n), Bq = at(run.j1 / n); BC.push({wi: s.wi, sg: 1, keep: true, patch: true, p0: [A.cx + nx * E, A.cz + nz * E], p1: [Bq.cx + nx * E, Bq.cz + nz * E], a: {x: A.cx, z: A.cz, y: A.y, nx, nz}, b: {x: Bq.cx, z: Bq.cz, y: Bq.y, nx, nz}}); np++;} run = null;};
              for (let j = 0; j <= n; j++) {const {cx, cz, y} = at(j / n), ex = cx + nx * E, ez = cz + nz * E, wx = ex - nx * .23, wz = ez - nz * .23;
                const need = y - Math.max(ground(cx, cz), 0) > 1.5 && !wallNear(wx, wz, y) && !drv(cx + nx * (E + .5), cz + nz * (E + .5), y, s.wi) && !drv(cx + nx * (E + 1.2), cz + nz * (E + 1.2), y, s.wi) && !onOther(wx, wz, y, s.wi, DEEPT, false, .15);
                if (need) {if (!run) run = {j0: j}; run.j1 = j;} else flush();}
              flush();}}
          // 补缝路面的外沿（离桥边 1.6 米）：外面也没有能开的路面（两幅在这儿分开了）——也补墙
          for (const f of FS) {const ol = Math.hypot(f.ox, f.oz) || 1, ox = f.ox / ol, oz = f.oz / ol, L = Math.hypot(f.bx - f.ax, f.bz - f.az); if (L < .5) continue; const n = Math.max(1, Math.ceil(L)); let run = null;
            const at = t => ({cx: f.ax + (f.bx - f.ax) * t + ox * .8, cz: f.az + (f.bz - f.az) * t + oz * .8, y: f.ay + (f.by - f.ay) * t});
            const flush = () => {if (run && run.j1 > run.j0) {const A = at(run.j0 / n), Bq = at(run.j1 / n); BC.push({wi: f.wi, sg: 1, keep: true, patch: true, p0: [A.cx, A.cz], p1: [Bq.cx, Bq.cz], a: {x: A.cx, z: A.cz, y: A.y, nx: ox, nz: oz}, b: {x: Bq.cx, z: Bq.cz, y: Bq.y, nx: ox, nz: oz}}); np++;} run = null;};
            for (let j = 0; j <= n; j++) {const {cx, cz, y} = at(j / n), wx = cx - ox * .23, wz = cz - oz * .23;
              const need = y - Math.max(ground(cx, cz), 0) > 1.5 && !wallNear(wx, wz, y) && !drv(cx + ox * .5, cz + oz * .5, y, f.wi) && !drv(cx + ox * 1.2, cz + oz * 1.2, y, f.wi) && !onOther(wx, wz, y, f.wi, DEEPT, false, .15);
              if (need) {if (!run) run = {j0: j}; run.j1 = j;} else flush();}
            flush();}
          // 两段墙的头相距 2.5 米以内（两条桥面交汇的尖角、补缝收头）、中间底下又没有能开的路面：连一段墙把楔形口子堵上
          {const EP = []; for (const c of BC) {if (!c.keep) continue; const ix = -c.sg * (c.a.nx + c.b.nx) / 2, iz = -c.sg * (c.a.nz + c.b.nz) / 2; EP.push({x: c.p0[0] + ix * .23, z: c.p0[1] + iz * .23, y: c.a.y, wi: c.wi}, {x: c.p1[0] + ix * .23, z: c.p1[1] + iz * .23, y: c.b.y, wi: c.wi});}
            const EG = new Map(); EP.forEach((e, i) => {const k = Math.floor(e.x / 4) + ',' + Math.floor(e.z / 4); if (!EG.has(k)) EG.set(k, []); EG.get(k).push(i);});
            const shared = e => {let c = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const k of EG.get((Math.floor(e.x / 4) + i) + ',' + (Math.floor(e.z / 4) + j)) || []) {const f = EP[k]; if (f !== e && Math.hypot(f.x - e.x, f.z - e.z) < .15 && Math.abs(f.y - e.y) < .3) c++;} return c > 0;};
            const free = EP.filter(e => !shared(e)), done = new Set();
            for (const e of free) {let best = null; for (const f of free) {if (f === e || done.has(f)) continue; const d = Math.hypot(f.x - e.x, f.z - e.z); if (d < .3 || d > 2.5 || Math.abs(f.y - e.y) > .6) continue; if (!best || d < best[0]) best = [d, f];}
              if (!best || done.has(e)) continue; const f = best[1], mx = (e.x + f.x) / 2, mz = (e.z + f.z) / 2, my = (e.y + f.y) / 2;
              if (my - Math.max(ground(mx, mz), 0) < 1.5 || drv(mx, mz, my, -9) || inFill(mx, mz, my, -9)) continue;
              if ([[e.x, e.z, e.y], [mx, mz, my], [f.x, f.z, f.y]].some(([px, pz, py]) => onOther(px, pz, py, -9, 1.6, false, .15))) continue;   // 连的墙不能横在任何车道里（湖滨西路南匝道群：连墙挡住了另一条匝道）
              const L = Math.hypot(f.x - e.x, f.z - e.z), nx = -(f.z - e.z) / L, nz = (f.x - e.x) / L;
              BC.push({wi: e.wi, sg: 1, keep: true, patch: true, p0: [e.x + nx * .23, e.z + nz * .23], p1: [f.x + nx * .23, f.z + nz * .23], a: {x: e.x, z: e.z, y: e.y, nx, nz}, b: {x: f.x, z: f.z, y: f.y, nx, nz}}); done.add(e); done.add(f); np++;}}
          ctx._railPatch = np;}}
      // ===== 地编 2026-12-03 高架标准断面 · 护栏连成整条 + 分流鼻（用户：「栏杆连接特别奇怪」）=====
      //   哪里要墙还是上面那套规则定（墙外是别的同高桥面 / 导流区 / 补缝不做，墙线进了别的车道不做，最后补漏）——这些规则开车实测过，不动；
      //   这里把它们出来的一小段一小段墙首尾相接的连成整条线（跨桥面也接），拐角平滑（转角 < 25° 的切角，急转的保留），相邻段共用法线、只在整条线两头做端面：
      //   没有台阶、没有一截截凸出来的墙头；分岔处两侧护栏的线头在分流鼻用半圆连起来，鼻子前摆三个防撞桶
      if (STDRAIL) {const LOWRAIL = /lowrail/.test(location.search), RAILIN = /railin/.test(location.search); let nRailIn = 0, nInOther = 0;
        const RG = new Map(); for (const B of ways) if (B.pts) for (let k = 0; k + 1 < B.pts.length; k++) {const q = B.pts[k], key = Math.floor(q.x / 20) + ',' + Math.floor(q.z / 20); if (!RG.has(key)) RG.set(key, []); RG.get(key).push([B, k]);}
        const K = BC.filter(c => c.keep && !c.fill), REST = BC.filter(c => !c.keep || c.fill);
        const S = K.map(c => {const ox = c.sg * (c.a.nx + c.b.nx) / 2, oz = c.sg * (c.a.nz + c.b.nz) / 2, ol = Math.hypot(ox, oz) || 1; return {c, e: [{x: c.p0[0], z: c.p0[1], y: c.a.y}, {x: c.p1[0], z: c.p1[1], y: c.b.y}], ox: ox / ol, oz: oz / ol, link: [null, null]};});
        const EG = new Map(); S.forEach(s => s.e.forEach((p, k) => {const key = Math.floor(p.x / 2) + ',' + Math.floor(p.z / 2); if (!EG.has(key)) EG.set(key, []); EG.get(key).push([s, k]);}));
        // 线头配对：0.35 米内、高差 < 0.3 米、朝外方向一致，互为最近的才接
        const cand = (s, k) => {const p = s.e[k]; let best = null; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [t, m] of EG.get((Math.floor(p.x / 2) + i) + ',' + (Math.floor(p.z / 2) + j)) || []) {if (t === s || t.link[m]) continue;
          const q = t.e[m], d = Math.hypot(q.x - p.x, q.z - p.z); if (d > .35 || Math.abs(q.y - p.y) > .3 || s.ox * t.ox + s.oz * t.oz < .3) continue; if (!best || d < best[0]) best = [d, t, m];} return best;};
        for (const s of S) for (const k of [0, 1]) {if (s.link[k]) continue; const b = cand(s, k); if (!b) continue; const back = cand(b[1], b[2]); if (!back || back[1] !== s || back[2] !== k) continue; s.link[k] = [b[1], b[2]]; b[1].link[b[2]] = [s, k];}
        const seen = new Set(), CH = [];
        const trace = (s0, k0) => {const P = [{...s0.e[k0], ox: s0.ox, oz: s0.oz, c: s0.c}]; let s = s0, k = k0; while (s && !seen.has(s)) {seen.add(s); const o = 1 - k; P.push({...s.e[o], ox: s.ox, oz: s.oz, c: s.c}); const nx = s.link[o]; if (!nx) break; s = nx[0]; k = nx[1];} return P;};
        for (const s of S) for (const k of [0, 1]) if (!seen.has(s) && !s.link[k]) CH.push({P: trace(s, k)});
        for (const s of S) if (!seen.has(s)) CH.push({P: trace(s, 0), closed: true});
        // 分流鼻：两侧离鼻子最近的线头（3 米内）用半圆连起来，半圆朝导流区那边鼓（鼻子尖对着来车）
        const ends = () => {const E = []; CH.forEach((h, i) => {if (h.dead || h.closed || h.P.length < 2) return; E.push({i, end: 0, p: h.P[0]}, {i, end: 1, p: h.P[h.P.length - 1]});}); return E;};
        const joinCH = (ei, ej, mid) => {const A = CH[ei.i], B = CH[ej.i]; let a = A.P, b = B.P; if (ei.end === 0) a = a.slice().reverse(); if (ej.end === 1) b = b.slice().reverse(); A.P = [...a, ...(mid || []), ...b]; B.dead = true;};
        for (const N of NOSE) {const E = ends(); let ba = null, bb = null; for (const e of E) {const da = Math.hypot(e.p.x - N.a[0], e.p.z - N.a[2]), db = Math.hypot(e.p.x - N.b[0], e.p.z - N.b[2]); if (da < 3 && (!ba || da < ba[0])) ba = [da, e]; if (db < 3 && (!bb || db < bb[0])) bb = [db, e];}
          if (!ba || !bb || ba[1].i === bb[1].i) continue; const pa = ba[1].p, pb = bb[1].p, cx = (pa.x + pb.x) / 2, cz = (pa.z + pb.z) / 2, r = Math.hypot(pa.x - pb.x, pa.z - pb.z) / 2; if (r < .3 || Math.abs(pa.y - pb.y) > 1.2) continue;
          const a0 = Math.atan2(pa.z - cz, pa.x - cx), dir = Math.sign(Math.cos(a0 + Math.PI / 2) * (N.g[0] - cx) + Math.sin(a0 + Math.PI / 2) * (N.g[1] - cz)) || 1, mid = [];
          for (let q = 1; q < 6; q++) {const t = a0 + dir * Math.PI * q / 6; mid.push({x: cx + Math.cos(t) * r, z: cz + Math.sin(t) * r, y: pa.y + (pb.y - pa.y) * q / 6, ox: -Math.cos(t), oz: -Math.sin(t), c: pa.c});}   // 鼻子外侧（朝外）是两幅中间的空当
          joinCH(ba[1], bb[1], mid); N.done = true;}
        // 再接一遍：线头 1 米内、朝外方向几乎一样、连线顺着墙走（不横穿路面）的也接上
        {const E = ends(), used = new Set(); for (const e of E) {if (used.has(e.i)) continue; let best = null; for (const f of E) {if (f.i === e.i || used.has(f.i)) continue; const dx = f.p.x - e.p.x, dz = f.p.z - e.p.z, d = Math.hypot(dx, dz);
            if (d > 1 || Math.abs(f.p.y - e.p.y) > .3 || e.p.ox * f.p.ox + e.p.oz * f.p.oz < .8 || Math.abs(dx * e.p.ox + dz * e.p.oz) > .3 * d + .05) continue; if (!best || d < best[0]) best = [d, f];}
          if (best) {joinCH(e, best[1]); used.add(e.i); used.add(best[1].i);}}}
        // 平滑：转角 < 25° 的点切成两个点（离拐点 ≤ 1/4 段长、最多 1 米），急转的保留；两遍
        const turn = (a, b, c) => {const ux = b.x - a.x, uz = b.z - a.z, vx = c.x - b.x, vz = c.z - b.z, l = (Math.hypot(ux, uz) * Math.hypot(vx, vz)) || 1; return Math.acos(Math.max(-1, Math.min(1, (ux * vx + uz * vz) / l)));};
        const lp = (a, b, d) => {const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, f = Math.min(.25, d / l); return {x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, y: a.y + (b.y - a.y) * f, ox: a.ox, oz: a.oz, c: a.c};};
        BC.length = 0; BC.push(...REST); let nb = 0, nc = 0;
        for (const h of CH) {if (h.dead) continue; let P = []; for (const p of h.P) if (!P.length || Math.hypot(p.x - P[P.length - 1].x, p.z - P[P.length - 1].z) > .05) P.push(p); if (P.length < 2) continue;
          // 地编 12-04（总策划：护栏拐进车道 18 段 / 8 条桥面，逆行卡车）：点离自己那条桥面中线比半宽近 0.5 米以上的，沿横向推回桥面边线（离边 0.23 米）；分流鼻 6 米内不动（那里本来就要拐进来）。?railin 看改前
          if (!RAILIN) for (const p of P) {const W_ = ways[p.c.wi]; if (!W_ || !W_.pts || W_.pts.length < 2 || NOSE.some(N => N.done && Math.hypot(N.c[0] - p.x, N.c[2] - p.z) < 6)) continue;
            let best = null; const Q = W_.pts; for (let k = 0; k + 1 < Q.length; k++) {const a = Q[k], b = Q[k + 1], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / L2)), qx = a.x + dx * t, qz = a.z + dz * t, d = Math.hypot(p.x - qx, p.z - qz);
              if (t > 0 && t < 1 && (!best || d < best[0])) best = [d, qx, qz, (a.hw || W_.w / 2) + ((b.hw || W_.w / 2) - (a.hw || W_.w / 2)) * t];}
            if (!best || best[0] < .3) continue; const [d, qx, qz, hw] = best; if (d > hw - .5) continue; const k = (hw - .23) / d; p.x = qx + (p.x - qx) * k; p.z = qz + (p.z - qz) * k; nRailIn++;}
          for (let it = 0; it < 2; it++) {const Q = [P[0]]; for (let q = 1; q + 1 < P.length; q++) {if (turn(P[q - 1], P[q], P[q + 1]) > 25 * Math.PI / 180) {Q.push(P[q]); continue;} Q.push(lp(P[q], P[q - 1], 1), lp(P[q], P[q + 1], 1));} Q.push(P[P.length - 1]); P = Q;}
          // 平滑完点太密：直的地方每 3 米留一个点，弯处（方向变 > 4°）、坡度变的地方（省掉会差 2 厘米以上）照留
          {const R = [P[0]]; for (let q = 1; q + 1 < P.length; q++) {const L = R[R.length - 1]; const d0 = Math.hypot(P[q].x - L.x, P[q].z - L.z) || .01, d1 = Math.hypot(P[q + 1].x - P[q].x, P[q + 1].z - P[q].z) || .01; if (d0 >= 3 || turn(L, P[q], P[q + 1]) > 4 * Math.PI / 180 || Math.abs((P[q].y - L.y) / d0 - (P[q + 1].y - P[q].y) / d1) * d0 > .02) R.push(P[q]);} R.push(P[P.length - 1]); P = R;}
          const NV = P.map((p, q) => {const a = P[Math.max(0, q - 1)], b = P[Math.min(P.length - 1, q + 1)], tx = b.x - a.x, tz = b.z - a.z, tl = Math.hypot(tx, tz) || 1; let nx = -tz / tl, nz = tx / tl; if (nx * p.ox + nz * p.oz < 0) {nx = -nx; nz = -nz;} return {nx, nz};});
          // 落在别的车行桥面里、同一层（高差 < 0.6 米，开过去不会掉）的点记下来，两头都落在里面的那段墙不做（主线护栏斜穿进并进来的匝道，逆行迎面撞上：演武大桥 × trunk_link #662747831）
          if (!RAILIN) for (const p of P) {p.inOther = false; const kx = Math.floor(p.x / 20), kz = Math.floor(p.z / 20);
            for (let i = -1; i <= 1 && !p.inOther; i++) for (let j = -1; j <= 1 && !p.inOther; j++) for (const [B, k] of RG.get((kx + i) + ',' + (kz + j)) || []) {if (B === ways[p.c.wi] || B.foot) continue; const a = B.pts[k], b = B.pts[k + 1];
              const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / L2)), d = Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t), hw = (a.hw || B.w / 2) + ((b.hw || B.w / 2) - (a.hw || B.w / 2)) * t, yb = a.y + (b.y - a.y) * t;
              if (t > 0 && t < 1 && d < hw - .5 && Math.abs(yb - p.y) < .6) {p.inOther = true; break;}}}
          nc++;
          // 墙段朝向要和原来一致（朝外法线 = 前进方向往左转 90°，(-tz, tx)），整条线反着走的倒过来——不然墙顶、扶手的面朝下，从上面看是一块块黑方块
          {const a = P[0], b = P[1], tx = b.x - a.x, tz = b.z - a.z; if (NV[0].nx * -tz + NV[0].nz * tx < 0) {P.reverse(); NV.reverse();}}
          for (let q = 0; q + 1 < P.length; q++) {const a = P[q], b = P[q + 1]; if (Math.hypot(b.x - a.x, b.z - a.z) < .05) continue;
            // 地编 12-04（玩法设计查出来的：吕厝匝道 #179613790 坡脚那几段护栏斜着拐进车道，宽车模卡住）：匝道（_link）落地那头两头都离地不到 1.5 米的护栏不做——贴着地，开出去也摔不着（一头高的照做，不然从高的那头冲出去会摔）
            if (a.inOther && b.inOther) {nInOther++; continue;}
            if (!LOWRAIL && /_link/.test((ways[b.c.wi] && ways[b.c.wi].m && ways[b.c.wi].m.hw) || '') && Math.max(a.y - Math.max(ground(a.x, a.z), 0), b.y - Math.max(ground(b.x, b.z), 0), a.y - Math.max(ground(a.x + NV[q].nx * 2.5, a.z + NV[q].nz * 2.5), 0), b.y - Math.max(ground(b.x + NV[q + 1].nx * 2.5, b.z + NV[q + 1].nz * 2.5), 0)) < 1.5) continue;   // 墙外 2.5 米的地面也要够高（外面是坡下 / 水边的照做）   // ?lowrail 看改前
            BC.push({wi: b.c.wi, ck: 'c' + nc, sg: 1, keep: true, std: true, nz: !!b.c.nz,   /* 点的 c 是「以这点为终点」的那段原墙，这一段归它 */ p0: [a.x, a.z], p1: [b.x, b.z], a: {x: a.x, z: a.z, y: a.y, nx: NV[q].nx, nz: NV[q].nz}, b: {x: b.x, z: b.z, y: b.y, nx: NV[q + 1].nx, nz: NV[q + 1].nz}}); nb++;}}
        // 导流区路面 + 白色斜纹；分流鼻防撞桶
        {const top2 = [], hatch = [];
          for (const poly of GORE) {try {const tri = THREE.ShapeUtils.triangulateShape(poly.map(q => new THREE.Vector2(q[0], q[2])), []); for (const t of tri) {const [a, b, c] = t.map(k => poly[k]), up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0; for (const k of (up ? t : [t[0], t[2], t[1]])) top2.push([poly[k][0], poly[k][1] + .005, poly[k][2]]);}} catch (e) {}   /* 三角形一律朝上（导流区轮廓顺时针时朝下，双面材质背面一翻就是黑方块） */
            const n = poly.length / 2; for (let q = 1; q < n - 1; q += 2) {const a = poly[q], b = poly[poly.length - 2 - q], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, ox = -dz / l * .12, oz = dx / l * .12;   // 斜纹：一边的点连到另一边错一格的点
              hatch.push([a[0] - ox, a[1] + .04, a[2] - oz], [b[0] + ox, b[1] + .04, b[2] + oz], [b[0] - ox, b[1] + .04, b[2] - oz], [a[0] - ox, a[1] + .04, a[2] - oz], [a[0] + ox, a[1] + .04, a[2] + oz], [b[0] + ox, b[1] + .04, b[2] + oz]);}}
          const gm = mk(top2, deckMat); if (gm) {const nn = gm.geometry.attributes.normal; for (let k = 0; k < nn.count; k++) if (nn.getY(k) < 0) nn.setXYZ(k, -nn.getX(k), -nn.getY(k), -nn.getZ(k)); farTiles(gm, 3500);}
          const hm = mk(hatch, lineM); if (hm) {const nn = hm.geometry.attributes.normal; for (let k = 0; k < nn.count; k++) if (nn.getY(k) < 0) nn.setXYZ(k, -nn.getX(k), -nn.getY(k), -nn.getZ(k)); farTiles(hm, 700);}
          const BAR3 = []; for (const N of NOSE) {if (!N.done) continue; const ex = N.a[0] - N.b[0], ez = N.a[2] - N.b[2], el = Math.hypot(ex, ez) || 1, gx = N.g[0] - N.c[0], gz = N.g[1] - N.c[2], gl = Math.hypot(gx, gz) || 1;
            for (const [u, v] of [[.9, 0], [2.1, -.5], [2.1, .5]]) BAR3.push([N.c[0] + gx / gl * u + ex / el * v, N.c[1], N.c[2] + gz / gl * u + ez / el * v]);}
          if (BAR3.length) {const bg = new THREE.CylinderGeometry(.42, .42, .9, 12); bg.translate(0, .45, 0); const bm = new THREE.MeshStandardMaterial({color: '#f2a623', roughness: .6}); bm.userData.toy = true; const im = new THREE.InstancedMesh(bg, bm, BAR3.length), o3 = new THREE.Object3D();
            BAR3.forEach(([x, y, z], k) => {o3.position.set(x, y, z); o3.updateMatrix(); im.setMatrixAt(k, o3.matrix);}); im.castShadow = true; scene.add(im); farTiles(im, 700);}}
        ctx._deckNose = NOSE; ctx._deckGore = GORE;   // 调试 / 截图找位置用
        ctx._deckStdRail = {railIn: nRailIn, inOther: nInOther, chains: nc, walls: nb, gore: GORE.length, nose: NOSE.filter(n => n.done).length, noseAll: NOSE.length};}
      const cells = new Map(), BAR = [];
      const ENDK = new Set(); if (!OLDDECK) for (const c of BC) if (c.keep) {ENDK.add((c.ck ?? c.wi) + '|' + c.sg + '|' + c.p1[0].toFixed(2) + ',' + c.p1[1].toFixed(2) + 'e'); ENDK.add((c.ck ?? c.wi) + '|' + c.sg + '|' + c.p0[0].toFixed(2) + ',' + c.p0[1].toFixed(2) + 's');}   // 墙段首尾相接的不做端面
      const cellOf = (x, z) => {const k = Math.floor(x / 400) + ',' + Math.floor(z / 400); if (!cells.has(k)) cells.set(k, {p: [], c: [], g: []}); return cells.get(k);};
      BC.forEach((c, n) => {
        if (!c.keep) return;
        const pv = BC[n - 2], nx_ = BC[n + 2];
        const first = OLDDECK ? !(pv && pv.keep && pv.wi === c.wi && pv.b === c.a) : !ENDK.has((c.ck ?? c.wi) + '|' + c.sg + '|' + c.p0[0].toFixed(2) + ',' + c.p0[1].toFixed(2) + 'e'), last = OLDDECK ? !(nx_ && nx_.keep && nx_.wi === c.wi && nx_.a === c.b) : !ENDK.has((c.ck ?? c.wi) + '|' + c.sg + '|' + c.p1[0].toFixed(2) + ',' + c.p1[1].toFixed(2) + 's');
        const cell = cellOf((c.p0[0] + c.p1[0]) / 2, (c.p0[1] + c.p1[1]) / 2), P = cell.p, C = cell.c;
        const ia = [-c.sg * c.a.nx, -c.sg * c.a.nz], ib = [-c.sg * c.b.nx, -c.sg * c.b.nz];
        let tx = c.p1[0] - c.p0[0], tz = c.p1[1] - c.p0[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        const A = (u, h, f = 0) => [c.p0[0] + ia[0] * u + tx * f, c.a.y + h, c.p0[1] + ia[1] * u + tz * f], B = (u, h) => [c.p1[0] + ib[0] * u, c.b.y + h, c.p1[1] + ib[1] * u];
        const tri = (col, ...v) => {for (const q of v) {P.push(q[0], q[1], q[2]); C.push(col.r, col.g, col.b);}};
        const quad = (col, a0, a1, b1, b0) => tri(col, a0, a1, b1, a0, b1, b0);
        // 墙身（截面沿这一小段拉出来）+ 两头断开处的端面
        for (let i = 0; i + 1 < PROF.length; i++) quad(i >= 5 ? C_TOE : C_WALL, A(...PROF[i]), A(...PROF[i + 1]), B(...PROF[i + 1]), B(...PROF[i]));
        for (const [on, F] of [[first, A], [last, B]]) if (on) for (let i = 1; i + 1 < PROF.length; i++) tri(C_WALL, F(...PROF[0]), F(...PROF[i]), F(...PROF[i + 1]));
        // 沿段的长条（扶手、框）：4 个面
        const slab = (u0, u1, h0, h1, col) => {quad(col, A(u0, h0), A(u0, h1), B(u0, h1), B(u0, h0)); quad(col, A(u1, h0), A(u1, h1), B(u1, h1), B(u1, h0)); quad(col, A(u0, h1), A(u1, h1), B(u1, h1), B(u0, h1)); quad(col, A(u0, h0), A(u1, h0), B(u1, h0), B(u0, h0));};
        // 段起点的立柱：4 个侧面 + 顶
        const post = (u0, u1, h0, h1, f, col) => {const k = [[u0, -f], [u1, -f], [u1, f], [u0, f]]; for (let i = 0; i < 4; i++) {const [ua, fa] = k[i], [ub, fb] = k[(i + 1) % 4]; quad(col, A(ua, h0, fa), A(ua, h1, fa), A(ub, h1, fb), A(ub, h0, fb));} quad(col, A(u0, h1, -f), A(u1, h1, -f), A(u1, h1, f), A(u0, h1, f));};
        if (c.nz) {   // 声屏障：蓝灰立柱 + 底框、腰框、顶框 + 半透明浅蓝板
          post(.06, .18, 1.0, 3.62, .06, C_NP); slab(.08, .16, 1.04, 1.14, C_NP); slab(.1, .14, 2.3, 2.36, C_NP); slab(.06, .18, 3.5, 3.6, C_NP);
          for (const q of [A(.12, 1.14), A(.12, 3.5), B(.12, 3.5), A(.12, 1.14), B(.12, 3.5), B(.12, 1.14)]) cell.g.push(q[0], q[1], q[2]);
        } else {      // 扶手：天蓝方管 + 白立柱
          slab(.07, .16, 1.24, 1.33, C_RAIL); post(.085, .145, 1.04, 1.25, .03, C_POST);
        }
        BAR.push([c.p0[0] + ia[0] * .23, c.p0[1] + ia[1] * .23, c.a.y, c.p1[0] + ib[0] * .23, c.p1[1] + ib[1] * .23, c.b.y, c.wi]);
      });
      // 补缝：从桥边往外铺 1.6 米路面（和自己同高），也登记成能走能开的面
      {const fill = []; for (const c of BC) {if (!c.fill) continue; const oa = [c.sg * c.a.nx * 1.6, c.sg * c.a.nz * 1.6], ob = [c.sg * c.b.nx * 1.6, c.sg * c.b.nz * 1.6];
        const A0 = [c.p0[0], c.a.y - .01, c.p0[1]], B0 = [c.p1[0], c.b.y - .01, c.p1[1]], A1 = [c.p0[0] + oa[0], c.a.y - .01, c.p0[1] + oa[1]], B1 = [c.p1[0] + ob[0], c.b.y - .01, c.p1[1] + ob[1]];
        fill.push([...A0, 0, 0], [...B0, 1, 0], [...B1, 1, .27], [...A0, 0, 0], [...B1, 1, .27], [...A1, 0, .27]);
        segs.push({ax: (A0[0] + A1[0]) / 2, az: (A0[2] + A1[2]) / 2, bx: (B0[0] + B1[0]) / 2, bz: (B0[2] + B1[2]) / 2, ay: c.a.y, by: c.b.y, hw: .85, wi: c.wi, fill: true});}
        if (fill.length) {const m = mk(fill, deckMat, true); if (m) {const nn = m.geometry.attributes.normal; for (let k = 0; k < nn.count; k++) if (nn.getY(k) < 0) nn.setXYZ(k, -nn.getX(k), -nn.getY(k), -nn.getZ(k));}}
        ctx._deckFill = fill.length / 6;}
      const barM = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .75, side: THREE.DoubleSide});
      const glassM = new THREE.MeshStandardMaterial({color: '#a9dcf5', roughness: .15, metalness: .1, transparent: true, opacity: .38, depthWrite: false, side: THREE.DoubleSide});
      barM.userData.toy = glassM.userData.toy = true;
      const CL = [];
      for (const cell of cells.values()) {
        const grp = new THREE.Group();
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(cell.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cell.c, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
        const m = new THREE.Mesh(g, barM); m.castShadow = m.receiveShadow = true; grp.add(m);
        if (cell.g.length) {const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(cell.g, 3)); gg.computeVertexNormals(); gg.computeBoundingSphere(); const mg = new THREE.Mesh(gg, glassM); mg.renderOrder = 2; grp.add(mg);}
        grp.userData.c = g.boundingSphere.center; scene.add(grp); CL.push(grp);
      }
      updaters.push((dt, cam) => {if (!cam) return; const cp = cam.position; for (const g of CL) {const c = g.userData.c; g.visible = (c.x - cp.x) ** 2 + (c.z - cp.z) ** 2 < 1500 * 1500;}});
      ctx._deckBar = {segs: BAR.length, cut: BC.filter(c => !c.keep).length, noise: BC.filter(c => c.keep && c.nz).length, cells: CL.length}; ctx._deckBarCL = CL; ctx._deckBAR = BAR;   // 调试：测帧率时整批开关
      // 碰撞：护栏中线（离桥边 0.23 米）按 8 米网格分桶；只在桥面那个高度上挡（桥下、上下层的不挡）
      const BG = new Map();
      BAR.forEach((q, i) => {for (let a = Math.floor((Math.min(q[0], q[3]) - .5) / 8); a <= Math.floor((Math.max(q[0], q[3]) + .5) / 8); a++) for (let b = Math.floor((Math.min(q[1], q[4]) - .5) / 8); b <= Math.floor((Math.max(q[1], q[4]) + .5) / 8); b++) {const k = a + ',' + b; if (!BG.has(k)) BG.set(k, []); BG.get(k).push(i);}});
      const near = (px, pz, i) => {const [x0, z0, y0, x1, z1, y1] = BAR[i], dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((px - x0) * dx + (pz - z0) * dz) / (dx * dx + dz * dz || 1))); return [Math.hypot(px - x0 - dx * t, pz - z0 - dz * t), y0 + (y1 - y0) * t];};
      // 人（脚的高度）、车身边上的点（车底 + 0.5）：离护栏中线 0.35 米内、高度在桥面 -0.6 ~ +1.0 米之间就挡住
      (ctx.blockers = ctx.blockers || []).push((x, z, y) => {for (const i of BG.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) || []) {const [d, yb] = near(x, z, i); if (d < .35 && y > yb - .6 && y < yb + 1) return true;} return false;});
      // 车身矩形：四条边和护栏中线相交、或车角离中线 0.25 米内 → 撞上（drive.js 每帧用 ctx.railBox 查；街上护栏的 railBox 由 street.js 后面再挂上，这里接在它后面一起查）
      const X = (ax, az, bx, bz, cx, cz, dx, dz) => {const o = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px); return o(cx, cz, dx, dz, ax, az) * o(cx, cz, dx, dz, bx, bz) < 0 && o(ax, az, bx, bz, cx, cz) * o(ax, az, bx, bz, dx, dz) < 0;};
      const barBox = (cs, y) => {
        const seen = new Set(); for (const [x, z] of cs) for (const i of BG.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) || []) seen.add(i);
        for (const i of seen) {
          const q = BAR[i], [, yb] = near((cs[0][0] + cs[2][0]) / 2, (cs[0][1] + cs[2][1]) / 2, i); if (y < yb - .6 || y > yb + 1) continue;
          for (let k = 0; k < cs.length; k++) {const [ax, az] = cs[k], [bx, bz] = cs[(k + 1) % cs.length]; if (X(ax, az, bx, bz, q[0], q[1], q[3], q[4])) return true;}
          for (const [x, z] of cs) if (near(x, z, i)[0] < .25) return true;
        }
        return false;
      };
      let railBox0 = ctx.railBox;
      Object.defineProperty(ctx, 'railBox', {configurable: true, get: () => (cs, y, all) => (railBox0 ? railBox0(cs, y, all) : false) || barBox(cs, y), set: f => {railBox0 = f;}});
      ctx.deckBarBox = barBox;
    }
    if (piers.length) {
      const pg = new THREE.CylinderGeometry(.9, 1.1, 1, 12); pg.translate(0, .5, 0);
      const im = new THREE.InstancedMesh(pg, concrete, piers.length), o = new THREE.Object3D();
      piers.forEach((p, k) => {o.position.set(p.x, p.y0, p.z); o.scale.set(1, p.y1 - p.y0, 1); o.updateMatrix(); im.setMatrixAt(k, o.matrix);});
      im.castShadow = true; scene.add(im); farTiles(im, 2500);
    }
    // 人行天桥两侧的三角梅花槽（百度街景 演武路厦大西村天桥：桥两边外沿一溜绿叶花槽，紫红色三角梅一团团垂到桥下；厦门的天桥几乎都这样）
    {
      const box = [], fl = [], lf = [];
      for (const w of ways.filter(w => w.foot)) {
        const hw = w.w / 2, tot = w.L[w.L.length - 1];
        for (let s = .8; s < tot; s += 1.7) {
          let k = 0; while (k < w.L.length - 2 && w.L[k + 1] < s) k++;
          const t = (s - w.L[k]) / (w.L[k + 1] - w.L[k] || 1), x = w.p[k][0] + (w.p[k + 1][0] - w.p[k][0]) * t, z = w.p[k][1] + (w.p[k + 1][1] - w.p[k][1]) * t, y = w.y[k] + (w.y[k + 1] - w.y[k]) * t;
          if (y - Math.max(ground(x, z), 0) < 1.0) continue;                       // 只在架起来的桥身和坡道上
          const dx = w.p[k + 1][0] - w.p[k][0], dz = w.p[k + 1][1] - w.p[k][1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, r = Math.atan2(dx, dz);
          for (const sg of [1, -1]) {
            const ox = x + nx * sg * (hw + .45), oz = z + nz * sg * (hw + .45);
            box.push([ox, y + .55, oz, r]);
            const rnd = k2 => Math.abs((Math.sin(s * 12.9898 + sg * 78.233 + k2 * 37.719) * 43758.5453) % 1);
            const tx = dx / l, tz = dz / l, clr = y - Math.max(ground(x, z), 0);
            // 一团团花大小不一、前后错开；中间夹几团叶子；高的桥才往下垂
            for (let j = 0; j < 3; j++) {
              const u = (rnd(j) - .5) * 1.5, up = rnd(j + 5), pink = rnd(j + 9) > .3;
              const yy = up > .55 ? y + .85 + rnd(j + 2) * .35 : y + .25 - rnd(j + 3) * (clr > 5 ? 1.4 : .4);
              (pink ? fl : lf).push([ox + tx * u + nx * sg * (.25 + rnd(j + 7) * .35), yy, oz + tz * u + nz * sg * (.25 + rnd(j + 7) * .35), .32 + rnd(j + 11) * .32]);
            }
            if (clr > 5 && rnd(20) > .55) fl.push([ox + nx * sg * .6, y - 1.2 - rnd(21) * 1.1, oz + nz * sg * .6, .3 + rnd(22) * .25]);
          }
        }
      }
      if (box.length) {
        const leafM = new THREE.MeshStandardMaterial({color: '#3f9a4a', roughness: .9}), pinkM = new THREE.MeshStandardMaterial({color: '#e0429a', roughness: .8});
        leafM.userData.toy = pinkM.userData.toy = true;
        // 按 250 米分块：块外看不见的整块不画，离镜头 700 米外的也不画（全城 190 多座天桥，花团几万个）
        const bg = new RoundedBoxGeometry(1.6, .75, .8, 1, .2), sg = new THREE.IcosahedronGeometry(1, 1), sg0 = new THREE.IcosahedronGeometry(1, 0), o = new THREE.Object3D(), cells = new Map();
        const put = (arr, kind) => {for (const v of arr) {const key = Math.floor(v[0] / 250) + ',' + Math.floor(v[2] / 250); if (!cells.has(key)) cells.set(key, {b: [], f: [], l: []}); cells.get(key)[kind].push(v);}};
        put(box, 'b'); put(fl, 'f'); put(lf, 'l');
        const groups = [];
        for (const c of cells.values()) {
          const grp = new THREE.Group();
          for (const [arr, geo, mat, isBox] of [[c.b, bg, leafM, true], [c.f, sg, pinkM, false], [c.l, sg, leafM, false]]) {
            if (!arr.length) continue;
            const im = new THREE.InstancedMesh(geo, mat, arr.length);
            arr.forEach(([x, y, z, r], k) => {o.position.set(x, y, z); if (isBox) {o.rotation.set(0, r, 0); o.scale.set(1, 1, 1);} else {o.rotation.set(0, 0, 0); o.scale.set(r, r * .8, r);} o.updateMatrix(); im.setMatrixAt(k, o.matrix);});
            im.computeBoundingSphere(); im.castShadow = isBox; im.userData.ball = !isBox; grp.add(im);
          }
          let cx = 0, cz = 0; const all = c.b.concat(c.f); for (const v of all) {cx += v[0]; cz += v[2];} grp.userData.c = [cx / all.length, cz / all.length];
          scene.add(grp); groups.push(grp);
        }
        updaters.push((dt, camera) => {if (!camera) return; const cp = camera.position; for (const g of groups) {const dx = g.userData.c[0] - cp.x, dz = g.userData.c[1] - cp.z; const d2 = dx * dx + dz * dz; g.visible = d2 < 480 * 480; if (g.visible) {const ge = d2 < 200 * 200 ? sg : sg0; for (const im of g.children) if (im.userData.ball) im.geometry = ge;}}});   // 远一点的花团用 20 面的低模
      }
    }
    // 桥上路灯：每 36 米一盏，立在护栏上
    {const lamps = [];
      for (const w of ways.filter(w => w.main)) for (let s = 10; s < w.L[w.L.length - 1]; s += 36) {
        let k = 0; while (k < w.L.length - 2 && w.L[k + 1] < s) k++;
        const t = (s - w.L[k]) / (w.L[k + 1] - w.L[k] || 1), x = w.p[k][0] + (w.p[k + 1][0] - w.p[k][0]) * t, z = w.p[k][1] + (w.p[k + 1][1] - w.p[k][1]) * t;
        let y; {const P = w.pts; let j = 0; while (j < P.length - 2 && P[j + 1].s < s) j++; const u = Math.max(0, Math.min(1, (s - P[j].s) / ((P[j + 1].s - P[j].s) || 1))); y = P[j].y + (P[j + 1].y - P[j].y) * u;}   // 找平、求解之后的桥面高度（原来用数据里的高度，灯杆会悬空 / 埋进桥面）
        const dx = w.p[k + 1][0] - w.p[k][0], dz = w.p[k + 1][1] - w.p[k][1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, hw = w.w / 2 - .2;
        {const lx = x + nx * hw * .9, lz = z + nz * hw * .9; if (segs.some(sg => sg.wi !== w.i && !ways[sg.wi].foot && Math.abs((sg.ay + sg.by) / 2 - y) < 1.5 && (() => {const dx = sg.bx - sg.ax, dz = sg.bz - sg.az, t = Math.max(0, Math.min(1, ((lx - sg.ax) * dx + (lz - sg.az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(sg.ax + dx * t - lx, sg.az + dz * t - lz) <= sg.hw + .45;})())) continue;}   // 灯位落在别的桥面上（两幅并在一起那段，护栏也拿掉了）：这盏不立，免得杵在车道里
        lamps.push([x + nx * hw, y, z + nz * hw, Math.atan2(-nx, -nz)]);
        (ctx.lights = ctx.lights || []).push([x - nx * 1.5, z - nz * 1.5, 16, '255,215,160', .5]);
      }
      const pole = new THREE.CylinderGeometry(.08, .12, 10, 8); pole.translate(0, 5, 0);
      const arm = new THREE.BoxGeometry(.12, .12, 2.4); arm.translate(0, 9.9, 1.1);
      const head = new THREE.BoxGeometry(.5, .16, 1.2); head.translate(0, 9.85, 2.2);
      const hm = new THREE.MeshStandardMaterial({color: '#eef1f3', emissive: '#ffe2b0', emissiveIntensity: 0});
      ctx.onTod.push(t => {hm.emissiveIntensity = t.night * 3.2;});
      const a = new THREE.InstancedMesh(mergeGeometries([pole, arm]), railMat, lamps.length), b = new THREE.InstancedMesh(head, hm, lamps.length), o = new THREE.Object3D();
      lamps.forEach(([x, y, z, r], k) => {o.position.set(x, y, z); o.rotation.set(0, r, 0); o.updateMatrix(); a.setMatrixAt(k, o.matrix); b.setMatrixAt(k, o.matrix);});
      a.castShadow = true; scene.add(a, b);}
    ctx._deckSegs = segs;   // 调试 / 检查脚本用：找平、补缝之后真正的桥面段（hw 比画出来的窄 0.45）
    // 走在桥面上
    const SG = new Map();
    for (const s of segs) {const x0 = Math.min(s.ax, s.bx) - s.hw, x1 = Math.max(s.ax, s.bx) + s.hw, z0 = Math.min(s.az, s.bz) - s.hw, z1 = Math.max(s.az, s.bz) + s.hw;
      for (let a = Math.floor(x0 / 20); a <= Math.floor(x1 / 20); a++) for (let b = Math.floor(z0 / 20); b <= Math.floor(z1 / 20); b++) {const k = a + ',' + b; if (!SG.has(k)) SG.set(k, []); SG.get(k).push(s);}}
    // 数据里的桥面高度 → 求解之后的高度（夜景灯带 night_lights.js、BRT 公交 street_cars.js 的线路是按 world.json 原始高度生成的，用这个对回来）
    ctx.deckYAt = (x, z, yRaw) => {let best = null, bd = 1e9; for (const s of SG.get(Math.floor(x / 20) + ',' + Math.floor(z / 20)) || []) {if (s.fill || s.ar == null) continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(s.ax + dx * t - x, s.az + dz * t - z) > s.hw + 1) continue;
      const d = Math.abs(s.ar + (s.br - s.ar) * t - yRaw); if (d < bd) {bd = d; best = s.ay + (s.by - s.ay) * t;}} return best == null || bd > 3 ? yRaw : best;};
    ctx.surfaces.push((x, z, yNow) => {
      const l = SG.get(Math.floor(x / 20) + ',' + Math.floor(z / 20)); if (!l) return null;
      let best = null;
      for (const s of l) {
        const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L2));
        if (Math.hypot(s.ax + dx * t - x, s.az + dz * t - z) > s.hw) continue;
        const y = s.ay + (s.by - s.ay) * t;
        if (y <= yNow + .7 && (best === null || y > best)) best = y;
      }
      return best;
    });
    // 护栏挡人：桥面外边一圈（只在桥面高度上起作用）——用「站不住就不能走」实现：桥面外落差 > 2.5 米时 main.js 不让走
    const mid = W.yanwu.reduce((a, w) => w.p.length > a.p.length ? w : a, W.yanwu[0]);
    const mp = mid.p[Math.floor(mid.p.length / 2)], mq = mid.p[Math.floor(mid.p.length / 2) + 1];
    ctx.spots.push({name: '演武大桥', sub: '海上的观景桥', x: mp[0], z: mp[1], yaw: Math.atan2(mq[0] - mp[0], mq[1] - mp[1])});
  }
  onp(.65);

  // ===================== 中山路骑楼 =====================
  {
    const QK = await (await fetch('../assets/qilou/kit.json?v=1012')).json();
    const qShop = new THREE.MeshStandardMaterial({color: '#e8e2d6', emissive: '#ffe2b8', emissiveIntensity: .3, roughness: .4});
    const qGlow = new THREE.MeshStandardMaterial({color: '#9fd0f2', emissive: '#ffc46b', emissiveIntensity: 0, roughness: .25});   // 玩具风：骑楼窗户是浅天蓝玻璃（夜里照旧亮暖黄灯）
    paintSurface(ctx, qGlow, 'casement');
    const bodyMats = [];
    // 地编 12-18（总策划：首次传贴图卡顿）：骑楼墙面 2048 贴图在后台缩成 1024 再用，第一次传显卡从 70～200 毫秒降到约四分之一。
    // 近景对比（docs/img/流畅度/骑楼近_*、骑楼底层_*）放大两倍也看不出差别。1536 的不动。?oldqilou 退回原图
    async function halfQilouTex(root) {const seen = new Set(); const ts = []; root.traverse(o => {if (o.isMesh) for (const m of [].concat(o.material)) {const t = m.map; if (t && !seen.has(t) && t.image?.width >= 2048) {seen.add(t); ts.push(t);}}});
      await Promise.all(ts.map(async t => {try {const im = t.image, bm = await createImageBitmap(im, {resizeWidth: im.width / 2, resizeHeight: im.height / 2, resizeQuality: 'high'}); im.close?.(); t.image = bm; t.needsUpdate = true;} catch (e) {}}));}
    const QV = await Promise.all(Object.entries(QK).map(async ([name, info]) => {
      const gl = await GL.loadAsync(`../assets/qilou/${name}.glb?v=1012`); gl.scene.updateMatrixWorld(true); const parts = {};
      if (!/[?&]oldqilou\b/.test(location.search)) await halfQilouTex(gl.scene);
      gl.scene.traverse(o => {if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld); const k = /glow/.test(o.name) ? 'glow' : /shop/.test(o.name) ? 'shop' : 'body';
        if (k === 'body') {const m = o.material; m.userData.toyWin = true; m.userData.desat = .65; m.color.set(['#f6efe2', '#f1e8d6', '#f8f3ea', '#efe5d0', '#f4ecdc'][Object.keys(QK).indexOf(name) % 5]).multiplyScalar(1.12); m.emissiveMap = m.map;   /* 百度街景 2020 中山路：骑楼是米白、象牙白的石材立面，按型号只差一点点冷暖 */ m.emissive = new THREE.Color('#ffcf8a'); m.emissiveIntensity = 0; m.roughness = .85; bodyMats.push(m); parts.body = {g, m};} else parts[k] = {g};});
      return {name, ...info, parts, inst: []};
    }));
    for (const m of bodyMats) paintSurface(ctx, m, 'arcade');
    const QN = QV.filter(v => !v.corner), QC = QV.filter(v => v.corner);      // 普通骑楼 / 路口的圆弧转角楼
    ctx.onTod.push(t => {bodyMats.forEach(m => m.emissiveIntensity = t.night * .22); qShop.emissiveIntensity = .3 + t.night * 1.2; qGlow.emissiveIntensity = t.night * 2.2;});
    // 沿一条街铺骑楼：Z 街线，X 横街开口，QF 骑楼正面离街线的距离；opt.block 要让开的楼/地标占地，opt.wet 靠海那侧不铺，opt.spot 设落脚点
    async function arcade(Z, X, QF, opt = {}) {
    const usedS = new Set();
    // 街线按 1 米重采样
    const pts = [];
    for (let k = 0; k < Z.length - 1; k++) {const [ax, az] = Z[k], [bx, bz] = Z[k + 1], L = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(L)); for (let s = 0; s < m; s++) pts.push([ax + (bx - ax) * s / m, az + (bz - az) * s / m]);}
    pts.push(Z[Z.length - 1]);
    const nrm = k => {const a = pts[Math.max(0, k - 3)], b = pts[Math.min(pts.length - 1, k + 3)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l, dx / l, dz / l];};
    const PL = [];
    // 横街：数据管线里找出的所有和中山路相交的路（有名没名都算），在骑楼那条线上的开口：[x, z, 哪一侧, 半宽]
    // 中山路两边的地块先读进来，拿到真实车道的面：骑楼楼身不能压在车道上
    const carR = [];
    {const xs = Z.map(p => p[0]), zs = Z.map(p => p[1]), CHs = W.chunk;
      for (let ci = Math.floor((Math.min(...xs) - 40) / CHs); ci <= Math.floor((Math.max(...xs) + 40) / CHs); ci++) for (let cj = Math.floor((Math.min(...zs) - 40) / CHs); cj <= Math.floor((Math.max(...zs) + 40) / CHs); cj++) {
        const c = ctx.city.CK.get(ci + ',' + cj); if (c) {const d = await ctx.city.fetchChunk(c); for (const r of d.car) carR.push(r);}}}
    const pipR = (r, x, z) => {let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const xi = r[i][0], zi = r[i][1], xj = r[j][0], zj = r[j][1]; if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) c = !c;} return c;};
    const onCar = (x, z) => carR.some(r => {let inside = false; for (const ring of r) if (pipR(ring, x, z)) inside = !inside; return inside;});
    const gaps = (X || []).map(([x, z, sd, hw]) => {let gi = 0, bd = 1e9; for (let k = 0; k < pts.length; k++) {const d = Math.hypot(pts[k][0] - x, pts[k][1] - z); if (d < bd) {bd = d; gi = k;}} return {gi, sd, hw};});
    const gapAt = (i0, i1, sg) => gaps.find(g => g.sd === sg && g.gi + g.hw >= i0 && g.gi - g.hw <= i1);
    // 靠海的街：先看两侧哪边往外 150 米多是海，那一侧不铺
    let only = null;
    if (opt.wet) {const cnt = {}; for (const sg of [-1, 1]) {cnt[sg] = 0; for (let k = 0; k < pts.length; k += 15) {const [nx, nz] = nrm(k); for (const d of [80, 150, 220]) if (ground(pts[k][0] + nx * sg * d, pts[k][1] + nz * sg * d) < 0) cnt[sg]++;}} only = cnt[-1] > cnt[1] ? 1 : -1;}
    for (const sg of [-1, 1]) {
      if (only && sg !== only) continue;
      let i = 3, prev = null, startC = true;
      while (i < pts.length - 4) {
        let v = pick(QN); if (v === prev) v = pick(QN); prev = v;
        const [nx, nz] = nrm(i), a = [pts[i][0] + nx * sg * QF, pts[i][1] + nz * sg * QF];
        const span = v_ => {let j_ = i; while (j_ < pts.length - 1) {const [mx, mz] = nrm(j_), b_ = [pts[j_][0] + mx * sg * QF, pts[j_][1] + mz * sg * QF]; if (Math.hypot(b_[0] - a[0], b_[1] - a[1]) >= v_.w) break; j_++;} return j_;};
        let j = span(v);
        if (j >= pts.length - 1) break;
        // 横街口、街头那一栋换成圆弧转角楼（实景照片：新新百货、蔡高公司……路口都是圆角）：转角朝向开口那一头
        if (QC.length) {
          const [mx0, mz0] = nrm(j), b0 = [pts[j][0] + mx0 * sg * QF, pts[j][1] + mz0 * sg * QF], flip = (b0[1] - a[1]) * nx * sg - (b0[0] - a[0]) * nz * sg < 0;
          const en = !gapAt(i, j, sg) && (gapAt(j + 1, j + 8, sg) || j + 8 >= pts.length - 4);
          if (startC || en) {const side = (startC ? !flip : flip) ? 'L' : 'R', cs = QC.filter(c => c.corner === side);
            if (cs.length) {const c = pick(cs), j2 = span(c); if (j2 < pts.length - 1 && !gapAt(i, j2, sg)) {v = c; j = j2; prev = null;}}}
        }
        const [mx, mz] = nrm(j), b = [pts[j][0] + mx * sg * QF, pts[j][1] + mz * sg * QF];
        const cxm = (a[0] + b[0]) / 2 + nx * sg * 6, czm = (a[1] + b[1]) / 2 + nz * sg * 6;
        {const gp = gapAt(i, j, sg); if (gp) {i = Math.ceil(gp.gi + gp.hw) + 1; prev = null; startC = true; continue;}}
        // 让楼的「后方」(-z) 朝外：(dz,-dx) 要和外法线 sg*n 同向
        let o = a, e = b;
        {const dx = b[0] - a[0], dz = b[1] - a[1]; if (dz * nx * sg - dx * nz * sg < 0) {o = b; e = a;}}
        const dx = e[0] - o[0], dz = e[1] - o[1], th = Math.atan2(-dz, dx);
        const y = Math.min(ground(o[0], o[1]), ground(e[0], e[1])) - .1;
        const mat = new THREE.Matrix4().compose(new V3(o[0], y, o[1]), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, th, 0)), new V3(1, 1, 1));
        {const tp = (lx, lz) => {const p = new V3(lx, 0, lz).applyMatrix4(mat); return onCar(p.x, p.z);};
          if (tp(.5, -v.d + .5) || tp(v.w - .5, -v.d + .5) || tp(v.w / 2, -v.d + .5) || tp(v.w / 2, -v.d * .6) || tp(.5, -v.d * .6) || tp(v.w - .5, -v.d * .6) || tp(.3, -4.9) || tp(v.w - .3, -4.9) || tp(v.w / 2, -4.9)) {i = j + 1; prev = null; continue;}}   // 楼身前沿（廊后）也不能压路
        if (opt.block && opt.block.length) {const bk = (lx, lz) => {const p = new V3(lx, 0, lz).applyMatrix4(mat); return opt.block.some(r => pipR(r, p.x, p.z));};
          if (bk(.5, -.5) || bk(v.w - .5, -.5) || bk(v.w / 2, -v.d / 2) || bk(.5, -v.d + .5) || bk(v.w - .5, -v.d + .5) || bk(v.w / 2, -.5)) {i = j + 1; prev = null; continue;}}
        if (opt.wet) {const p = new V3(v.w / 2, 0, -v.d - 3).applyMatrix4(mat), p2 = new V3(v.w / 2, 0, -v.d / 2).applyMatrix4(mat);
          if (ground(p.x, p.z) < .5 || ground(p2.x, p2.z) < .5) {i = j + 1; prev = null; continue;}}
        v.inst.push(mat); PL.push({mat, v}); usedS.add(sg); startC = false;
        // 碰撞：廊下 4.6 米能走，后面的楼身挡人
        const AD = 4.6, corner = (lx, lz) => {const p = new V3(lx, 0, lz).applyMatrix4(mat); return [p.x, p.z];};
        addColl([corner(0, -AD), corner(v.w, -AD), corner(v.w, -v.d), corner(0, -v.d)]);
        // 柱子
        addColl([corner(-.3, -.1), corner(.5, -.1), corner(.5, -.9), corner(-.3, -.9)]);
        i = j + 1;
      }
    }
    // 露出来的山墙（横街口、街头）：套件只做了正面，侧面是白板——贴老房子立面；廊下 4.6 米留空，廊顶以上和后面楼身补墙
    {
      const F = ctx.city.MATS.old[0].userData.F, AD = 4.6;
      const sideM = new THREE.MeshStandardMaterial({map: freePix(F.map, '骑楼山墙'), color: '#eadcc3', roughness: .9, side: THREE.DoubleSide});
      const fronts = []; // 每栋楼正面两个角的世界坐标
      for (const q of PL) {const a = new V3(0, 0, 0).applyMatrix4(q.mat), b = new V3(q.v.w, 0, 0).applyMatrix4(q.mat); q.a = a; q.b = b; fronts.push(a, b);}
      const pos = [], uv = [];
      const quad = (q, x, z0, z1, y0, y1) => {
        const P_ = [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y0, z0], [x, y1, z1], [x, y1, z0]];
        for (const [px, py, pz] of P_) {const w = new V3(px, py, pz).applyMatrix4(q.mat); pos.push(w.x, w.y, w.z); uv.push(-pz / F.tw, py / F.th);}
      };
      let n = 0;
      for (const q of PL) {
        for (const [end, x] of [[q.a, 0], [q.b, q.v.w]]) {
          if ((q.v.corner === 'L' && x === 0) || (q.v.corner === 'R' && x === q.v.w)) continue;   // 圆弧转角那头自己有侧墙
          const covered = fronts.some(f => f !== end && f.distanceTo(end) < 1.3);
          if (covered) continue;
          const h = q.v.h * .97, top = (q.v.fascia ? q.v.fascia[1] : 5.2);
          quad(q, x, -AD, -q.v.d, -.3, h);       // 后面楼身
          quad(q, x, 0, -AD, top, h);            // 廊顶以上
          n++;
        }
      }
      if (pos.length) {const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
        const m = new THREE.Mesh(g, sideM); m.castShadow = m.receiveShadow = true; scene.add(m);}
      console.log('骑楼露出来的山墙', n);
    }
    // ---------- 廊下店面和招牌 ----------
    // 店名：OSM 里中山路上真有的店，就挂在它所在的那一间；别的开间只写品类字（茶叶、鱼丸……），不编店名
    {
      const KIND2T = {restaurant: 'food', fast_food: 'food', cafe: 'food', ice_cream: 'food', bakery: 'cake', bank: 'jewel', jewelry: 'jewel', pharmacy: 'med', marketplace: 'goods', shop: 'goods', clothes: 'cloth'};
      const GEN = [['茶叶', 'tea'], ['鱼丸', 'food'], ['馅饼', 'cake'], ['服饰', 'cloth'], ['鞋业', 'shoe'], ['珠宝', 'jewel'], ['眼镜', 'jewel'], ['钟表', 'jewel'], ['药房', 'med'],
        ['海味', 'goods'], ['糕饼', 'cake'], ['小吃', 'food'], ['茶具', 'tea'], ['土特产', 'goods'], ['花生汤', 'food'], ['沙茶面', 'food'], ['牛轧糖', 'cake'], ['凤梨酥', 'cake'],
        ['银饰', 'jewel'], ['箱包', 'shoe'], ['童装', 'cloth'], ['百货', 'goods'], ['文具', 'goods'], ['布艺', 'cloth']];
      const real = (ctx.POI || []).filter(p => p[3] !== 'transport' && p[3] !== 'bicycle_rental' && p[3] !== 'building' && p[3] !== 'post_box' && p[3] !== 'place_of_worship');
      const used = new Set();
      const OWNBAY = [{x: -1613.82, z: -1485.08, r: 1.6, name: '鹭岛茶语'}];   // 自己建了真店面的开间（开间中心往街上 2 米那一点）
      const bays = [];   // 每个开间：{q, k, name, t}
      let gi = 0;
      for (const q of PL) {
        const nb = q.v.bays, B_ = q.v.bay;
        for (let k = 0; k < nb; k++) {
          const c = new V3((q.v.x0 || 0) + k * B_ + B_ / 2, 0, 2).applyMatrix4(q.mat);
          let best = null, bd = 18;
          for (const p of real) {const d = Math.hypot(p[0] - c.x, p[1] - c.z); if (d < bd && !used.has(p[2])) {bd = d; best = p;}}
          let name, t;
          if (best) {used.add(best[2]); name = best[2].replace(/[（(].*?[)）]/g, ''); t = KIND2T[best[3]] || 'goods';}
          else {const g_ = GEN[(gi * 7 + Math.floor(rnd() * 3)) % GEN.length]; name = g_[0]; t = g_[1]; gi++;}   // 品类字轮着来，相邻开间不重复
          // 地编 12-03：打工用的奶茶店「鹭岛茶语」（workshops.js）占这一间：横招写店名，不贴店内画面（真的店面在后面）
          const own = OWNBAY.find(o => Math.hypot(o.x - c.x, o.z - c.z) < o.r);
          if (own) {name = own.name; bays.push({q, k, name, t, own: true}); continue;}
          bays.push({q, k, name, t});
        }
      }
      // ---- 店内画面图集：8 种店，每种 2 张，一点透视画出房间、货架、柜台、灯 ----
      const TYPES = ['tea', 'food', 'cake', 'cloth', 'shoe', 'jewel', 'med', 'goods'];
      const CS = 256, [ic, ig] = cv(CS * 4, CS * 4);
      const room = (x0, y0, t, sd) => {
        let s = sd; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
        const W_ = CS, H_ = CS, bx = x0 + W_ * .2, by = y0 + H_ * .16, bw = W_ * .6, bh = H_ * .56;
        const pal = {tea: ['#5a3d26', '#c9a56a'], food: ['#c9b89a', '#b3322a'], cake: ['#d8c3a0', '#a8682b'], cloth: ['#b9b2a8', '#3f4a54'], shoe: ['#b5a690', '#5e4128'],
          jewel: ['#3b3430', '#c9a64e'], med: ['#cfd8d3', '#2d7a4f'], goods: ['#b8a47e', '#8e3a26']}[t];
        // 天花、地面、两侧墙、后墙
        const quad = (p, c) => {ig.beginPath(); ig.moveTo(...p[0]); for (const q_ of p.slice(1)) ig.lineTo(...q_); ig.closePath(); ig.fillStyle = c; ig.fill();};
        quad([[x0, y0], [x0 + W_, y0], [bx + bw, by], [bx, by]], '#d8cfbd');
        quad([[x0, y0 + H_], [x0 + W_, y0 + H_], [bx + bw, by + bh], [bx, by + bh]], t === 'tea' ? '#5e4430' : '#8f877a');
        quad([[x0, y0], [bx, by], [bx, by + bh], [x0, y0 + H_]], pal[0]);
        quad([[x0 + W_, y0], [bx + bw, by], [bx + bw, by + bh], [x0 + W_, y0 + H_]], pal[0]);
        ig.fillStyle = pal[0]; ig.fillRect(bx, by, bw, bh);
        ig.fillStyle = 'rgba(0,0,0,.18)'; ig.fillRect(x0, y0, W_ * .2, H_); ig.fillStyle = 'rgba(0,0,0,.1)'; ig.fillRect(x0 + W_ * .8, y0, W_ * .2, H_);
        // 货架：后墙几层、两侧墙也有
        const goods = (gx, gy, gw, gh) => {for (let u = gx; u < gx + gw - 3; u += 4 + R() * 6) {const w = 3 + R() * 5, h = gh * (.5 + R() * .45); ig.fillStyle = `hsl(${Math.floor(R() * 360)},${40 + R() * 40}%,${35 + R() * 35}%)`; ig.fillRect(u, gy + gh - h, Math.min(w, gx + gw - u), h);}};
        const shelfN = t === 'cloth' || t === 'shoe' ? 3 : 4;
        for (let r_ = 0; r_ < shelfN; r_++) {
          const sy = by + 6 + r_ * (bh - 12) / shelfN, sh = (bh - 12) / shelfN;
          ig.fillStyle = pal[1]; ig.fillRect(bx + 4, sy + sh - 3, bw - 8, 3);
          if (t === 'cloth') {for (let u = bx + 8; u < bx + bw - 10; u += 7) {ig.fillStyle = `hsl(${Math.floor(R() * 360)},${30 + R() * 40}%,${40 + R() * 30}%)`; ig.fillRect(u, sy + 2, 6, sh - 8);}}
          else if (t === 'jewel' || t === 'med') {for (let u = bx + 8; u < bx + bw - 10; u += 12) {ig.fillStyle = t === 'jewel' ? '#e8d9a8' : `hsl(${Math.floor(R() * 360)},30%,80%)`; ig.fillRect(u, sy + sh - 9, 8, 6);}}
          else goods(bx + 6, sy + 3, bw - 12, sh - 7);
        }
        for (const sd_ of [0, 1]) for (let r_ = 0; r_ < 4; r_++) {   // 侧墙货架（透视斜线）
          const f0 = .15 + r_ * .2, yA = y0 + H_ * f0, yB = by + bh * f0;
          ig.strokeStyle = pal[1]; ig.lineWidth = 2; ig.beginPath();
          if (!sd_) {ig.moveTo(x0, yA + H_ * .12); ig.lineTo(bx, yB + bh * .12);} else {ig.moveTo(x0 + W_, yA + H_ * .12); ig.lineTo(bx + bw, yB + bh * .12);} ig.stroke();
          for (let u = 0; u < 7; u++) {const f = u / 7, xx = sd_ ? x0 + W_ - (W_ - bx - bw + x0) * f : x0 + (bx - x0) * f, yy = (yA + (yB - yA) * f) + H_ * .12 * (1 - f * .4);
            ig.fillStyle = `hsl(${Math.floor(R() * 360)},${30 + R() * 40}%,${40 + R() * 30}%)`; ig.fillRect(xx - 3, yy - 10 * (1 - f * .5), 5 * (1 - f * .4), 10 * (1 - f * .5));}
        }
        // 柜台（前面正中）
        const cy0 = y0 + H_ * .7;
        ig.fillStyle = t === 'jewel' ? '#cfe3ea' : pal[1]; ig.fillRect(x0 + W_ * .22, cy0, W_ * .56, H_ * .14);
        ig.fillStyle = 'rgba(255,255,255,.35)'; ig.fillRect(x0 + W_ * .22, cy0, W_ * .56, 3);
        if (t === 'food') {ig.fillStyle = '#2b2b2b'; ig.fillRect(bx + bw * .2, by + 4, bw * .6, bh * .22); ig.fillStyle = '#ffd36a'; for (let r_ = 0; r_ < 3; r_++) ig.fillRect(bx + bw * .25, by + 9 + r_ * 6, bw * (.3 + R() * .2), 2);}
        if (t === 'med') {ig.fillStyle = '#2d8a57'; ig.fillRect(bx + bw / 2 - 6, by + 4, 12, 30); ig.fillRect(bx + bw / 2 - 15, by + 13, 30, 12);}
        if (t === 'cake' || t === 'food') for (let u = 0; u < 6; u++) {ig.fillStyle = `hsl(${30 + R() * 20},${50 + R() * 30}%,${55 + R() * 20}%)`; ig.beginPath(); ig.ellipse(x0 + W_ * (.28 + u * .09), cy0 - 3, 7, 4, 0, 0, 6.3); ig.fill();}
        // 吸顶灯
        for (let u = 0; u < 3; u++) for (let r_ = 0; r_ < 2; r_++) {const lx = x0 + W_ * (.3 + u * .2), ly = y0 + H_ * (.05 + r_ * .06); const gr = ig.createRadialGradient(lx, ly, 0, lx, ly, 14); gr.addColorStop(0, 'rgba(255,250,230,1)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); ig.fillStyle = gr; ig.fillRect(lx - 14, ly - 14, 28, 28);}
        // 玻璃上一道斜的反光
        const rg = ig.createLinearGradient(x0, y0, x0 + W_, y0 + H_); rg.addColorStop(0, 'rgba(255,255,255,.18)'); rg.addColorStop(.35, 'rgba(255,255,255,0)'); rg.addColorStop(.6, 'rgba(255,255,255,.08)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
        ig.fillStyle = rg; ig.fillRect(x0, y0, W_, H_);
      };
      TYPES.forEach((t, n) => {for (const v_ of [0, 1]) {const cell = n * 2 + v_; room((cell % 4) * CS, Math.floor(cell / 4) * CS, t, 1234 + cell * 97);}});
      const itex = freePix(ctex(ic, false), '骑楼店内');
      const shopM = new THREE.MeshStandardMaterial({map: itex, emissive: '#ffffff', emissiveMap: itex, emissiveIntensity: .1, roughness: .15, metalness: 0, envMapIntensity: .8, color: '#d9d4cc'});
      paintSurface(ctx, shopM, 'shop');
      // ---- 招牌图集：横招 512×112，竖招 112×448 ----
      const HW = 512, HH = 112, VW = 112, VH = 448;
      const names = [...new Set(bays.map(b => b.name))];
      const nH = names.length, colsH = 4, rowsH = Math.ceil(nH * 2 / colsH);
      const [sc, sgc] = cv(HW * colsH, HH * rowsH + VH * Math.ceil(nH * 2 / 18));
      const STY = [['#1d3f7a', '#f3d27a'], ['#1f4d3a', '#f4e6b8'], ['#5a3220', '#f1d9a6'], ['#a8231b', '#f5d27a'], ['#1b1b1b', '#e9c46a'], ['#0f5a52', '#ffffff'], ['#7a1f1a', '#f6e0a0'], ['#24364f', '#ffffff']];   // 中山路实景里多是深底金字/白字
      const FONT = ['"KaiTi","STKaiti","楷体",serif', '"Microsoft YaHei","PingFang SC",sans-serif', '"SimSun","STSong",serif'];
      const cellH = {}, cellV = {};
      let hi = 0, vi = 0;
      const vy0 = HH * rowsH;
      for (const nm of names) for (const sv of [0, 1]) {
        const st = STY[(hi * 3 + sv * 5 + nm.length) % STY.length], fnt = FONT[(hi + sv) % FONT.length];
        // 横招
        {const x = (hi % colsH) * HW, y = Math.floor(hi / colsH) * HH;
          sgc.fillStyle = st[0]; sgc.fillRect(x, y, HW, HH);
          sgc.strokeStyle = st[1]; sgc.lineWidth = 4; sgc.strokeRect(x + 7, y + 7, HW - 14, HH - 14);
          let fs = 70; sgc.font = `bold ${fs}px ${fnt}`; while (sgc.measureText(nm).width > HW - 50 && fs > 20) {fs -= 4; sgc.font = `bold ${fs}px ${fnt}`;}
          sgc.fillStyle = st[1]; sgc.textAlign = 'center'; sgc.textBaseline = 'middle'; sgc.fillText(nm, x + HW / 2, y + HH / 2 + 3);
          (cellH[nm] = cellH[nm] || []).push([x, y]); hi++;}
        // 竖招：一个字一行
        {const x = (vi % 18) * VW, y = vy0 + Math.floor(vi / 18) * VH;
          if (x + VW <= sc.width) {
            sgc.fillStyle = st[0]; sgc.fillRect(x, y, VW, VH); sgc.strokeStyle = st[1]; sgc.lineWidth = 4; sgc.strokeRect(x + 6, y + 6, VW - 12, VH - 12);
            const ch = [...nm].slice(0, 6), fs = Math.min(78, (VH - 40) / ch.length * .9); sgc.font = `bold ${fs}px ${fnt}`; sgc.fillStyle = st[1]; sgc.textAlign = 'center'; sgc.textBaseline = 'middle';
            ch.forEach((c, k) => sgc.fillText(c, x + VW / 2, y + 20 + (VH - 40) * (k + .5) / ch.length));
            (cellV[nm] = cellV[nm] || []).push([x, y]);}
          vi++;}
      }
      const stex = freePix(ctex(sc, false), '中山路招牌');
      const signM = new THREE.MeshStandardMaterial({map: stex, emissive: '#ffffff', emissiveMap: stex, emissiveIntensity: .05, roughness: .55, side: THREE.DoubleSide});
      const frameM = new THREE.MeshStandardMaterial({color: '#3a3532', roughness: .6, metalness: .3});
      ctx.onTod.push(t => {shopM.emissiveIntensity = .1 + t.night * .7; signM.emissiveIntensity = .05 + t.night * 1.25;});
      const SP = [], SU = [], GPp = [], GPu = [], FR = [];
      const pushQuad = (P, Uv, arrP, arrU, m4) => {const tri = [0, 1, 2, 0, 2, 3]; for (const i of tri) {const w = new V3(...P[i]).applyMatrix4(m4); arrP.push(w.x, w.y, w.z); arrU.push(...Uv[i]);}};
      const uvR = (x, y, w, h, TW, TH) => [[x / TW, 1 - (y + h) / TH], [(x + w) / TW, 1 - (y + h) / TH], [(x + w) / TW, 1 - y / TH], [x / TW, 1 - y / TH]];
      const fasc = QK[Object.keys(QK)[0]].fascia;
      let vcount = 0;
      for (const b of bays) {
        const {q, k} = b, B_ = q.v.bay, ox = q.v.x0 || 0, W_ = q.v.bays * B_, colx = i => ox + Math.min(Math.max(i * B_, .45), W_ - .45);   // 转角楼：正面开间从 x0 起
        // 店内
        const tIdx = TYPES.indexOf(b.t), cell = tIdx * 2 + ((k + Math.round(q.mat.elements[12])) & 1), cx0 = (cell % 4) * CS, cy0 = Math.floor(cell / 4) * CS;
        if (!b.own) pushQuad([[ox + k * B_ + .4, .15, -3.985], [ox + (k + 1) * B_ - .4, .15, -3.985], [ox + (k + 1) * B_ - .4, 3.9, -3.985], [ox + k * B_ + .4, 3.9, -3.985]], uvR(cx0, cy0, CS, CS, CS * 4, CS * 4), SP, SU, q.mat);
        // 横招：两根柱头之间、招牌横梁正面
        const cH = cellH[b.name][(k + q.v.bays) % cellH[b.name].length];
        const x0 = colx(k) + .5, x1 = colx(k + 1) - .5, y0 = fasc[0] + .03, y1 = fasc[1] - .13;   // 照片里招牌占满整根横梁
        pushQuad([[x0, y0, .17], [x1, y0, .17], [x1, y1, .17], [x0, y1, .17]], uvR(cH[0] + 2, cH[1] + 2, HW - 4, HH - 4, sc.width, sc.height), GPp, GPu, q.mat);
        FR.push(new THREE.BoxGeometry(x1 - x0 + .1, y1 - y0 + .1, .06).translate((x0 + x1) / 2, (y0 + y1) / 2, .13).applyMatrix4(q.mat));
        // 竖招：一半的楼在开间分界的壁柱上挂一块，伸出街面
        if (k > 0 && cellV[b.name] && ((Math.round(q.mat.elements[12] * 3) + k) % 3 === 0)) {
          const cV = cellV[b.name][0], xs = ox + k * B_, ya = fasc[1] + .7, yb = ya + 3.0;
          for (const ox of [-.04, .04]) pushQuad([[xs + ox, ya, .35], [xs + ox, ya, 1.05], [xs + ox, yb, 1.05], [xs + ox, yb, .35]], uvR(cV[0] + 2, cV[1] + 2, VW - 4, VH - 4, sc.width, sc.height), GPp, GPu, q.mat);
          FR.push(new THREE.BoxGeometry(.05, 3.1, .78).translate(xs, (ya + yb) / 2, .7).applyMatrix4(q.mat));
          for (const yy of [ya + .3, yb - .3]) FR.push(new THREE.BoxGeometry(.05, .05, .4).translate(xs, yy, .17).applyMatrix4(q.mat));
          vcount++;
        }
      }
      const mk = (P, Uv, m) => {const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2)); g.computeVertexNormals(); const me = new THREE.Mesh(g, m); me.receiveShadow = true; scene.add(me); return me;};
      mk(SP, SU, shopM); mk(GPp, GPu, signM).castShadow = true;
      if (FR.length) {const fm = new THREE.Mesh(mergeGeometries(FR), frameM); fm.castShadow = fm.receiveShadow = true; scene.add(fm);}
      console.log('骑楼店面', bays.length, '真实店名', used.size, '竖招牌', vcount);
    }
    // 街面 + 廊下地面：从街心一直铺到骑楼廊里，整条街都是浅色花岗岩大板（维基共享资源实景照片：骑楼柱子直接落在铺装上，没有草地）
    for (const sg of [-1, 1]) {
      if (!usedS.has(sg)) continue;
      const r = [];
      for (let k = 0; k < pts.length; k += 4) {const [nx, nz] = nrm(k); const o_ = opt.spot ? -.3 : QF - 1; r.push([pts[k][0] + nx * sg * o_, pts[k][1] + nz * sg * o_]);}   // 鹭江道街心是车道，只铺廊下
      for (let k = pts.length - 1; k >= 0; k -= 4) {const [nx, nz] = nrm(k); r.push([pts[k][0] + nx * sg * (QF + 5), pts[k][1] + nz * sg * (QF + 5)]);}
      addPlaza([r], 'foot', true);
    }
    // 步行街街具（百度街景 2020 中山路中华电影院门口）：街一侧隔一段一个木花箱，里面一丛绿灌木，箱边带木坐凳；骑楼柱廊前摆修剪成圆球的盆景
    if (opt.spot) {
      const T = g => {g = g.toNonIndexed(); g.deleteAttribute('uv'); return g;};
      const woodM = new THREE.MeshStandardMaterial({color: '#a8774a', roughness: .85}), leafM = new THREE.MeshStandardMaterial({color: '#4f9a3c', roughness: .9}),
        potM = new THREE.MeshStandardMaterial({color: '#cfc8bc', roughness: .8});
      woodM.userData.toy = leafM.userData.toy = potM.userData.toy = true;
      paintSurface(ctx, leafM, 'canopy');
      const boxG = T(new RoundedBoxGeometry(2.6, .7, 1.1, 2, .08).translate(0, .35, 0)), seatG = T(new RoundedBoxGeometry(2.6, .1, .45, 1, .03).translate(0, .45, .8));
      const shrubG = mergeGeometries([T(new THREE.IcosahedronGeometry(.55, 1).scale(1.5, .8, .9).translate(-.5, .95, 0)), T(new THREE.IcosahedronGeometry(.5, 1).scale(1.3, .9, .9).translate(.6, 1.0, 0))]);
      const potG = T(new THREE.CylinderGeometry(.32, .26, .55, 12).translate(0, .27, 0)), ballG = mergeGeometries([T(new THREE.IcosahedronGeometry(.32, 1).translate(0, .85, 0)), T(new THREE.IcosahedronGeometry(.26, 1).translate(0, 1.35, 0)), T(new THREE.IcosahedronGeometry(.18, 1).translate(0, 1.75, 0)), T(new THREE.CylinderGeometry(.03, .03, 1.4, 5).translate(0, 1.2, 0))]);
      const PB = [], PP = [];
      let side = 1;
      for (let k = 18; k < pts.length - 18; k += 34) {
        const [nx, nz, tx, tz] = nrm(k); side = -side;
        if (gapAt(k - 3, k + 3, side) || gapAt(k - 3, k + 3, -side)) continue;
        const x = pts[k][0] + nx * side * 4.2, z = pts[k][1] + nz * side * 4.2;
        if (onCar(x, z)) continue;
        PB.push([x, z, Math.atan2(tx, tz) + Math.PI / 2 + (side > 0 ? Math.PI : 0)]);
      }
      for (const sg of [-1, 1]) {if (!usedS.has(sg)) continue;
        for (let k = 6; k < pts.length - 6; k += 9) {
          if (gapAt(k - 2, k + 2, sg)) continue;
          const [nx, nz] = nrm(k), x = pts[k][0] + nx * sg * (QF - .7), z = pts[k][1] + nz * sg * (QF - .7);
          if (!onCar(x, z) && ((k / 9) | 0) % 2 === 0) PP.push([x, z]);
        }}
      const o3 = new THREE.Object3D(), inst = (geo, mat, list, rot) => {if (!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length);
        if (geo === shrubG) im.userData.flowerBox = true;
        list.forEach(([x, z, r], i) => {o3.position.set(x, ground(x, z) - .02, z); o3.rotation.set(0, rot ? r : 0, 0); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix);}); im.castShadow = true; im.computeBoundingSphere(); scene.add(im);};
      inst(boxG, woodM, PB, true); inst(seatG, woodM, PB, true); inst(shrubG, leafM, PB, true); inst(potG, potM, PP); inst(ballG, leafM, PP);
      for (const [x, z, r] of PB) {const c = Math.cos(r), s_ = Math.sin(r); addColl([[-1.3, -.55], [1.3, -.55], [1.3, .55], [-1.3, .55]].map(([a, b]) => [x + a * c + b * s_, z - a * s_ + b * c]));}
      console.log('中山路街具：木花箱坐凳', PB.length, '圆球盆景', PP.length);
    }
    // 夜里骑楼廊下透出店里的暖光，照到街面
    for (let k = 0; k < pts.length; k += 4) {const [nx, nz] = nrm(k); for (const sg of [-1, 1]) {if (!usedS.has(sg)) continue; (ctx.lights = ctx.lights || []).push([pts[k][0] + nx * sg * (QF + 1), pts[k][1] + nz * sg * (QF + 1), 9, '255,214,160', .4]); if (k % 12 === 0) ctx.lights.push([pts[k][0] + nx * sg * (QF - 2.5), pts[k][1] + nz * sg * (QF - 2.5), 13, '255,220,170', .35]);}}
    if (opt.spot) {
      const zt = Z[Math.floor(Z.length * .2)]; let m0 = 0, bd = 1e9; for (let k = 0; k < pts.length; k++) {const d = Math.hypot(pts[k][0] - zt[0], pts[k][1] - zt[1]); if (d < bd) {bd = d; m0 = k;}}   // 落在骑楼最整齐的那段（原来正好是十字路口）
      const [, , tx, tz] = nrm(m0);
      ctx.spots.unshift({name: '中山路', sub: '骑楼老街 · 步行街', x: pts[m0][0], z: pts[m0][1], yaw: Math.atan2(tx, tz)});
      ctx.areas = ctx.areas || [];
      ctx.areas.push({name: '中山路步行街', x: pts[m0][0], z: pts[m0][1], r: 380});
    }
    console.log('骑楼', opt.label || '', PL.length, '栋，其中路口圆弧转角', PL.filter(q => q.v.corner).length, '栋');
    (ctx._qcorner = ctx._qcorner || []).push(...PL.filter(q => q.v.corner).map(q => {const c = new V3(q.v.corner === 'R' ? q.v.w : 0, 0, 0).applyMatrix4(q.mat); return [Math.round(c.x), Math.round(c.z), q.v.name];}));
    return {PL, pts, nrm, usedS};
    }
    await arcade(W.zsl, W.zsx, 8.5, {spot: true, label: '中山路', block: W.lmk && W.lmk.laiya ? [W.lmk.laiya.p] : []});   // 莱雅百货单独建模，骑楼让开
    if (W.ljq && W.ljq.length > 1) await arcade(W.ljq, W.ljx, 12.5, {block: W.ljkeep || [], wet: true, label: '鹭江道'});
    for (const v of QV) {
      if (!v.inst.length) continue;
      for (const [k, pt] of Object.entries(v.parts)) {
        if (k === 'shop') continue;            // 店面玻璃另外做了（带店内画面）
        const mat = k === 'body' ? pt.m : k === 'shop' ? qShop : qGlow;
        const im = new THREE.InstancedMesh(pt.g, mat, v.inst.length);
        if (k === 'body') im.userData.arcadeKit = QK[v.name];
        v.inst.forEach((m, n) => im.setMatrixAt(n, m));
        im.castShadow = k === 'body'; im.receiveShadow = true; scene.add(im);
      }
    }
  }
  onp(.85);

  ctx.finishLakeEdge?.();
  // ===================== 海堤：岸边一道花岗岩墙 + 栏杆；鹭江道一段加宽成海边步道 =====================
  {
    const stone = new THREE.MeshStandardMaterial({map: img('seaworn_stone_tiles'), roughness: .9, color: '#cfc8bb'});
    const balM = new THREE.MeshStandardMaterial({color: '#e9e6df', roughness: .6});
    const wall = [], bal = [];
    // 鹭江道：离路 60 米以内的那段海岸，栏杆做成白色宝瓶栏杆（简化成柱 + 扶手）
    const LJ = W.ljd.flat();
    const nearLJ = (x, z) => {let d = 1e9; for (const [a, b] of LJ) d = Math.min(d, Math.hypot(a - x, b - z)); return d < 70;};
    const posts = [], prom = [], promA = [];   // promA：步道板压到车行道的那部分，改铺沥青（地编 2026-12-10 路面返修）
    // 沿岸步道板（地编 水边返修）：海堤里侧铺一条 5 米宽的石板路，高 2.02 米（地面统一 2 米，main.js 的 ground() 已把岸边陷下去的那几米抬平）；
    // 地形网格面 4 米一个顶点，挨着海堤那一窄条还可能比海面低、露出海水；这条板子盖住它，铺装边也顺着岸线走（原来是锯齿状的大块铺装一直伸到水边）
    // 地编 2026-12-10 路面返修：步道板让路——data/prom_w.json（tools/v2/prom_width.py）记着每 4 米一小段最多铺多宽才不压车行道（海边路面上的褐色块）；
    //   板子还是铺满 5 米（要盖住海堤边地形网格陷下去、露出海水的那一窄条），只是压到车行道的外侧那部分改用沥青，看着就是路面一直铺到海堤
    const PW = await fetch('data/prom_w.json?v=1012').then(r => r.json()).catch(() => ({}));
    const landSide = (x0, z0, x1, z1) => {const L = Math.hypot(x1 - x0, z1 - z0) || 1; return [(z1 - z0) / L, -(x1 - x0) / L];};   // W.coast 海岸线方向一致，陆地在 (dz, −dx) 那一侧（见 main.js 的水边地面修正）
    // 菽庄花园内已有沿桥护栏。只在五处实际穿越老海堤的桥口让开，模型、碰撞同一判定。
    const overGarden=(line,k,x,z)=>W.lmk?.shuzhuang&&line[0][0]===-2662&&line[0][1]===120.6&&(
      ((k===3||k===4)&&(x+2609.36)**2+(z-131.37)**2<3.7**2)||
      (k>=9&&k<=11&&(x+2600.96)**2+(z-171.62)**2<6.8**2)||
      ((k===20||k===21)&&(x+2599.18)**2+(z-239.2)**2<6.5**2)||
      (k===27&&(x+2585.3)**2+(z-238.4)**2<4.12**2)||
      (k===29&&(x+2578.4)**2+(z-245.1)**2<4.1**2));
    for (const [li, line] of W.coast.entries()) {
      for (let k = 0; k < line.length - 1; k++) {
        const [ax, az] = line[k], [bx, bz] = line[k + 1], L = Math.hypot(bx - ax, bz - az);
        const n = Math.max(1, Math.ceil(L / 4));
        for (let s = 0; s < n; s++) {
          const x0 = ax + (bx - ax) * s / n, z0 = az + (bz - az) * s / n, x1 = ax + (bx - ax) * (s + 1) / n, z1 = az + (bz - az) * (s + 1) / n;
          const y0 = Math.max(1.1, ground(x0, z0)), y1 = Math.max(1.1, ground(x1, z1));
          if (y0 > 6 || y1 > 6) continue;
          const cut = overGarden(line,k,(x0+x1)/2,(z0+z1)/2) ? [0,1] : ctx.walkCut?.(x0,z0,x1,z1);
          if(cut){
            // 一道扶手可能只被擦到头尾。岸墙压到桥板底下，入口两侧仍然有栏杆。
            const lj=nearLJ(x0,z0);
            const at=(t,h)=>[x0+(x1-x0)*t,h===null?-3:y0+(y1-y0)*t+h,z0+(z1-z0)*t];
            const strip=(arr,a,b,h,H)=>arr.push(at(a,H),at(b,h),at(a,h),at(a,H),at(b,H),at(b,h));
            strip(wall,0,1,null,-.71);
            for(const [a,b] of [[0,cut[0]],[cut[1],1]]){
              if(b-a<.003)continue;
              strip(wall,a,b,-.71,.3);strip(bal,a,b,.3,.5);strip(bal,a,b,1.13,1.25);
              posts.push([...at(a,.3),lj]);
              if(b<1)posts.push([...at(b,.3),lj]);
            }
            continue;
          }
          // 海堤立面：从岸顶直到水下 3 米
          wall.push([x0, y0 + .3, z0], [x1, -3, z1], [x0, -3, z0], [x0, y0 + .3, z0], [x1, y1 + .3, z1], [x1, -3, z1]);
          if (ctx.refine?.quay((x0 + x1) / 2, (z0 + z1) / 2)) continue;   // 精修过的海堤：栏杆、石板带由 path_refine.js 画，墙还是这一道
          const lj = nearLJ(x0, z0);
          // 栏杆：扶手
          const hh = lj ? 1.05 : .95;
          bal.push([x0, y0 + .3 + hh - .12, z0], [x1, y1 + .3 + hh, z1], [x0, y0 + .3 + hh, z0], [x0, y0 + .3 + hh - .12, z0], [x1, y1 + .3 + hh - .12, z1], [x1, y1 + .3 + hh, z1]);
          bal.push([x0, y0 + .3, z0], [x1, y1 + .5, z1], [x0, y0 + .5, z0], [x0, y0 + .3, z0], [x1, y1 + .3, z1], [x1, y1 + .5, z1]);
          posts.push([x0, y0 + .3, z0, lj]);
          const ls = landSide(x0, z0, x1, z1);
          if (ls && !(ctx.deckOver && ctx.deckOver((x0 + x1) / 2, (z0 + z1) / 2, 4))) {const [nx, nz] = ls, w = PW[li + '_' + k + '_' + s] ?? 5, y = Math.max(y0, y1) + .02;   // 桥面贴地（离地 < 4 米）的那段让给桥
            const quad = (arr, a, b) => arr.push([x0 + nx * a, y, z0 + nz * a], [x1 + nx * a, y, z1 + nz * a], [x1 + nx * b, y, z1 + nz * b], [x0 + nx * a, y, z0 + nz * a], [x1 + nx * b, y, z1 + nz * b], [x0 + nx * b, y, z0 + nz * b]);
            if (w > 0) quad(prom, 0, w); if (w < 5) quad(promA, w, 5);}
        }
      }
    }
    const mk = (arr, mat) => {const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr.flat(), 3)); const u = []; for (const v of arr) u.push((v[0] + v[2]) / 3, v[1] / 3); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; scene.add(m);};
    stone.side = THREE.DoubleSide; balM.side = THREE.DoubleSide;
    mk(wall, stone); mk(bal, balM);
    {const promM = new THREE.MeshStandardMaterial({map: img('granite_tile_04'), color: '#c9c3b8', roughness: .8, side: THREE.DoubleSide}); const pg = new THREE.BufferGeometry();
      pg.setAttribute('position', new THREE.Float32BufferAttribute(prom.flat(), 3)); const u = []; for (const v of prom) u.push(v[0] / 3, v[2] / 3); pg.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      const nn = new Float32Array(prom.length * 3); for (let k = 1; k < nn.length; k += 3) nn[k] = 1; pg.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); const pm = new THREE.Mesh(pg, promM); pm.receiveShadow = true; scene.add(pm);}
    if (promA.length) {const am = new THREE.MeshStandardMaterial({map: img('asphalt_02'), color: '#9a9a9a', roughness: .85, side: THREE.DoubleSide}), ag = new THREE.BufferGeometry();   // 和桥面同一套沥青
      ag.setAttribute('position', new THREE.Float32BufferAttribute(promA.flat(), 3)); const u = []; for (const v of promA) u.push(v[0] / 6, v[2] / 6); ag.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      const nn = new Float32Array(promA.length * 3); for (let k = 1; k < nn.length; k += 3) nn[k] = 1; ag.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); const me = new THREE.Mesh(ag, am); me.receiveShadow = true; scene.add(me);}
    ctx._seawallPosts = posts;   // 检查脚本用：海堤顶（栏杆脚）的位置
    // 鹭江道海边步道：花岗岩铺地；每棵榕树一圈圆形石砌树池（实景照片）
    for (const r of W.ljprom || []) if (r.length > 3) addPlaza([r], 'foot', true);
    if (W.ljban && W.ljban.length) {
      const pot = new THREE.CylinderGeometry(1.75, 1.85, .55, 14, 1, true); pot.translate(0, .27, 0);
      const rim = new THREE.RingGeometry(1.45, 1.8, 14); rim.rotateX(-Math.PI / 2); rim.translate(0, .55, 0);
      const soil = new THREE.CircleGeometry(1.46, 14); soil.rotateX(-Math.PI / 2); soil.translate(0, .45, 0);
      const potM = new THREE.MeshStandardMaterial({map: img('seaworn_stone_tiles'), color: '#b9b2a6', roughness: .95, side: THREE.DoubleSide});
      const soilM = new THREE.MeshStandardMaterial({color: '#4a3f33', roughness: 1});
      const n = W.ljban.length, iP = new THREE.InstancedMesh(mergeGeometries([pot, rim]), potM, n), iS = new THREE.InstancedMesh(soil, soilM, n), o = new THREE.Object3D();
      W.ljban.forEach(([x, z], k) => {o.position.set(x, ground(x, z) - .05, z); o.rotation.set(0, (x * 7.3 + z) % 6.28, 0); o.updateMatrix(); iP.setMatrixAt(k, o.matrix); iS.setMatrixAt(k, o.matrix);
        addColl([[x - 1.3, z - 1.3], [x + 1.3, z - 1.3], [x + 1.3, z + 1.3], [x - 1.3, z + 1.3]], ground(x, z) - 2, ground(x, z) + .6);});
      iP.receiveShadow = iS.receiveShadow = true; iP.castShadow = true;
      scene.add(iP, iS);
    }
    // 鹭江道海滨花园的白色张拉膜“风帆”（卫星图 + 2018 年海上拍的天际线：财富中心南边岸上两组白帆）
    {
      const pos = [], m = new THREE.MeshStandardMaterial({color: '#f4f3ee', roughness: .55, side: THREE.DoubleSide}), poles = [];
      const tent = (cx, cz, r, hB, hT, rot, n) => {
        const y0 = ground(cx, cz), A = [cx + .8, y0 + hT, cz - .6], C = [];
        for (let k = 0; k < n; k++) {const a = rot + k * Math.PI * 2 / n; C.push([cx + Math.cos(a) * r, y0 + hB + (k % 2) * 2.6, cz + Math.sin(a) * r]); poles.push([C[k][0], y0, C[k][2], C[k][1] - y0]);}
        poles.push([A[0], y0, A[2], hT + 1.2]);
        const N = 6, P = (b, c, i, j) => {const wb = i / N, wc = j / N, wa = 1 - wb - wc, s = 4 * wb * wc * 2.2 + wa * (wb + wc) * 1.2; return [A[0] * wa + b[0] * wb + c[0] * wc, A[1] * wa + b[1] * wb + c[1] * wc - s, A[2] * wa + b[2] * wb + c[2] * wc];};
        for (let k = 0; k < n; k++) {const b = C[k], c = C[(k + 1) % n];
          for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) {pos.push(...P(b, c, i, j), ...P(b, c, i + 1, j), ...P(b, c, i, j + 1)); if (i + j < N - 1) pos.push(...P(b, c, i + 1, j), ...P(b, c, i + 1, j + 1), ...P(b, c, i, j + 1));}}
      };
      tent(-2333, -1791, 9, 3.2, 13, .3, 4); tent(-2330, -1777, 8, 3, 11, .9, 4); tent(-2315, -1763, 6.5, 2.8, 9.5, .5, 4);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      const me = new THREE.Mesh(g, m); me.castShadow = me.receiveShadow = true; scene.add(me);
      const pg = new THREE.CylinderGeometry(.09, .12, 1, 6); pg.translate(0, .5, 0);
      const ip = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({color: '#d9dcdf', metalness: .5, roughness: .4}), poles.length), o = new THREE.Object3D();
      poles.forEach(([x, y, z, h], k) => {o.position.set(x, y, z); o.scale.set(1, h, 1); o.updateMatrix(); ip.setMatrixAt(k, o.matrix); addColl([[x - .2, z - .2], [x + .2, z - .2], [x + .2, z + .2], [x - .2, z + .2]], y - 1, y + h);});
      scene.add(ip);
    }
    // 鹭江道海滨公园（卫星图 + 2014 年实景照片）：北段步道加宽、园路、圆形红色花架、林子边一排老华盛顿棕榈（带枯叶“裙子”）+ 修剪的圆球灌木和红花，
    // 白帆底下红砖广场，南边浅色铺装大广场里一个个圆形石树池
    if (W.ljpark && W.ljpark.perg) {
      const P = W.ljpark;
      for (const k of ['wide', 'pz', 'paths', 'tp']) for (const r of P[k] || []) if (r.length > 3) addPlaza([r], 'foot', true);
      // 红砖铺地（贴地的一层面）
      {
        const [c, g] = cv(256, 256); g.fillStyle = '#9c4f3c'; g.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 64) {const o = (y / 32) % 2 ? 32 : 0; g.fillStyle = pick(['#a85a44', '#94483a', '#b0644c', '#8c4436']); g.fillRect((x + o) % 256 + 2, y + 2, 60, 28); if (x + o + 64 > 256) g.fillRect(x + o - 256 + 2, y + 2, 60, 28);}
        const t = tex(c); t.repeat.set(1, 1);
        const geos = [];
        const inR = (r, x, z) => {let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;} return c;};
        for (const r of P.tp || []) {                                     // 按 1 米一格贴着地形铺（地面有起伏，一整片平面会陷进地里）
          const [x0, z0, x1, z1] = ringBB(r), pos = [], uv = [], S = 1, V = (x, z) => {pos.push(x, ground(x, z) + .05, z); uv.push(x / 4, z / 4);};
          for (let x = x0; x < x1; x += S) for (let z = z0; z < z1; z += S) if (inR(r, x + S / 2, z + S / 2)) {V(x, z); V(x, z + S); V(x + S, z); V(x + S, z); V(x, z + S); V(x + S, z + S);}
          const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sg.computeVertexNormals(); geos.push(sg);
        }
        if (geos.length) {const m = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({map: t, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2})); m.receiveShadow = true; scene.add(m);}
      }
      // 广场树池：圆形石砌，半径 2.2
      if (P.pots && P.pots.length) {
        const pot = new THREE.CylinderGeometry(2.2, 2.3, .5, 16, 1, true); pot.translate(0, .25, 0);
        const rim = new THREE.RingGeometry(1.9, 2.25, 16); rim.rotateX(-Math.PI / 2); rim.translate(0, .5, 0);
        const soil = new THREE.CircleGeometry(1.92, 16); soil.rotateX(-Math.PI / 2); soil.translate(0, .42, 0);
        const iP = new THREE.InstancedMesh(mergeGeometries([pot, rim]), new THREE.MeshStandardMaterial({map: img('seaworn_stone_tiles'), color: '#c2bbae', roughness: .95, side: THREE.DoubleSide}), P.pots.length);
        const iS = new THREE.InstancedMesh(soil, new THREE.MeshStandardMaterial({color: '#4a3f33', roughness: 1}), P.pots.length), o = new THREE.Object3D();
        P.pots.forEach(([x, z], k) => {o.position.set(x, ground(x, z) - .05, z); o.updateMatrix(); iP.setMatrixAt(k, o.matrix); iS.setMatrixAt(k, o.matrix); addColl([[x - 1.8, z - 1.8], [x + 1.8, z - 1.8], [x + 1.8, z + 1.8], [x - 1.8, z + 1.8]], ground(x, z) - 2, ground(x, z) + .5);});
        iP.castShadow = true; iP.receiveShadow = iS.receiveShadow = true; scene.add(iP, iS);
      }
      // 华盛顿棕榈：细高树干，顶下一截枯叶“裙子”，顶上一圈扇形叶；树下三个修剪圆球 + 一小片红花
      if (P.palm && P.palm.length) {
        const n = P.palm.length, H = 11;
        const trunk = new THREE.CylinderGeometry(.28, .38, H - 3, 7); trunk.translate(0, (H - 3) / 2, 0);
        const skirt = new THREE.CylinderGeometry(.62, .78, 4.2, 10, 4); skirt.translate(0, H - 3 + 1.3, 0);
        {const p = skirt.attributes.position; for (let i = 0; i < p.count; i++) {const a = Math.atan2(p.getZ(i), p.getX(i)), w = 1 + .12 * Math.sin(a * 7 + p.getY(i) * 3); p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w);}}
        const fans = [];
        for (let k = 0; k < 24; k++) {
          const a = k / 24 * Math.PI * 2 + (k % 3) * .15, tilt = [.95, .35, -.5][k % 3];      // 往上、斜出、下垂三层扇叶
          const f = new THREE.CircleGeometry(1.9, 9, -.6, 1.2); f.translate(.6, 0, 0); {const q = f.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, -.25 * Math.abs(q.getY(i)));}                      // 扇叶：一个扇形
          f.rotateX(-Math.PI / 2); f.rotateZ(tilt); f.rotateY(-a); f.translate(Math.cos(a) * .3, H + .5 - .3 * tilt, Math.sin(a) * .3); fans.push(f);
          const st = new THREE.CylinderGeometry(.03, .03, 1.1, 3); st.rotateZ(Math.PI / 2 - tilt * .5); st.rotateY(-a); st.translate(Math.cos(a) * .55, H - .05, Math.sin(a) * .55); fans.push(st);
        }
        fans.forEach(g => {if (!g.attributes.normal) g.computeVertexNormals();});
        const fanG = mergeGeometries(fans.map(g => {const q = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(q.attributes)) if (!['position', 'normal'].includes(a)) q.deleteAttribute(a); return q;}));
        const bark = new THREE.MeshStandardMaterial({color: '#6f6252', roughness: 1}), skM = new THREE.MeshStandardMaterial({color: '#584430', roughness: 1, flatShading: true});
        const fanM = new THREE.MeshStandardMaterial({color: '#3f6a34', roughness: .85, side: THREE.DoubleSide, flatShading: true});
        const shr = new THREE.IcosahedronGeometry(.75, 1); shr.scale(1, .8, 1); shr.translate(0, .55, 0);
        const flw = new THREE.CircleGeometry(1.4, 12); flw.rotateX(-Math.PI / 2); flw.translate(0, .12, 0);
        const [fc, fg] = cv(64, 64); fg.fillStyle = '#3e6a30'; fg.fillRect(0, 0, 64, 64); for (let i = 0; i < 260; i++) {fg.fillStyle = pick(['#d4283a', '#e0405a', '#c8203a', '#f06a7a']); fg.fillRect(rr(0, 62), rr(0, 62), 3, 3);}
        const iT = new THREE.InstancedMesh(trunk, bark, n), iK = new THREE.InstancedMesh(skirt, skM, n), iF = new THREE.InstancedMesh(fanG, fanM, n);
        const iB = new THREE.InstancedMesh(shr, new THREE.MeshStandardMaterial({color: '#3f6b2f', roughness: .9, flatShading: true}), n * 3), iR = new THREE.InstancedMesh(flw, new THREE.MeshStandardMaterial({map: tex(fc), roughness: .9}), n);
        const o = new THREE.Object3D();
        P.palm.forEach(([x, z], k) => {
          const y = ground(x, z) - .1, s = .95 + ((x * 13.1 + z * 7.7) % 1 + 1) % 1 * .35;
          o.position.set(x, y, z); o.rotation.set(0, (x * 3.1 + z) % 6.28, 0); o.scale.set(1, s, 1); o.updateMatrix(); iT.setMatrixAt(k, o.matrix); iK.setMatrixAt(k, o.matrix);
          o.scale.set(s * .95, s, s * .95); o.updateMatrix(); iF.setMatrixAt(k, o.matrix);
          for (let j = 0; j < 3; j++) {const a = j * 2.1 + k; o.position.set(x + Math.cos(a) * 1.9, ground(x + Math.cos(a) * 1.9, z + Math.sin(a) * 1.9) - .05, z + Math.sin(a) * 1.9); o.scale.set(1, 1, 1); o.updateMatrix(); iB.setMatrixAt(k * 3 + j, o.matrix);}
          o.position.set(x + 1.2, ground(x + 1.2, z + .8), z + .8); o.updateMatrix(); iR.setMatrixAt(k, o.matrix);
          addColl([[x - .4, z - .4], [x + .4, z - .4], [x + .4, z + .4], [x - .4, z + .4]], y - 1, y + H);
        });
        for (const m of [iT, iK, iF, iB]) m.castShadow = true;
        for (const m of [iT, iK, iF, iB, iR]) m.receiveShadow = true;
        scene.add(iT, iK, iF, iB, iR);
      }
      // 圆形红花架（照片：红色格栅一圈往外翻，上面立着红白相间的尖片）
      {
        const [cx, cz, R] = P.perg, y0 = ground(cx, cz), red = [], wht = [];
        const at = (r, a, y) => [cx + Math.cos(a) * r, y0 + y, cz + Math.sin(a) * r];
        const bar = (p, q, w, h, arr) => {const L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), g = new THREE.BoxGeometry(w, h, L), o = new THREE.Object3D(); o.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); o.lookAt(q[0], q[1], q[2]); o.updateMatrix(); arr.push(g.applyMatrix4(o.matrix).toNonIndexed());};
        const N = 16;
        for (let k = 0; k < N; k++) {
          const a = k / N * Math.PI * 2, [px, , pz] = at(R - 2, a, 0);
          bar(at(R - 2, a, 0), at(R - 2, a, 3.3), .28, .28, red);
          bar(at(R - 2, a, 3.3), at(R - 2, a + Math.PI * 2 / N, 3.3), .3, .35, red);                       // 环梁
          addColl([[px - .25, pz - .25], [px + .25, pz - .25], [px + .25, pz + .25], [px - .25, pz + .25]], y0 - 1, y0 + 3.5);
        }
        for (let k = 0; k < N * 3; k++) {
          const a = (k + .5) / (N * 3) * Math.PI * 2;
          bar(at(R - 4, a, 3.55), at(R + .3, a, 4.3), .08, .22, red);                                     // 往外翻的格栅
          if (k % 2 === 0) {const p1 = at(R - 1.2, a, 3.8), p2 = at(R + .3, a, 4.3), p3 = at(R - .2, a, 5.6);    // 立着的尖片：红白相间
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...p1, ...p2, ...p3], 3)); g.computeVertexNormals(); (k % 4 ? red : wht).push(g);}
        }
        const sideM = o => new THREE.MeshStandardMaterial({color: o, roughness: .6, side: THREE.DoubleSide});
        const mr = new THREE.Mesh(mergeGeometries(red.map(g => {for (const a of Object.keys(g.attributes)) if (!['position', 'normal'].includes(a)) g.deleteAttribute(a); return g;})), sideM('#b8322c'));
        const mw = new THREE.Mesh(mergeGeometries(wht), sideM('#f2f0ea'));
        mr.castShadow = mw.castShadow = true; scene.add(mr, mw);
      }
      ctx.spots.push({name: '海滨公园', sub: '鹭江道 · 红花架、华盛顿棕榈、白帆广场', x: -2352, z: -1872, yaw: Math.atan2(-2337 + 2352, -1844 + 1872)});
    }
    const pg = new THREE.BoxGeometry(.22, 1, .22); pg.translate(0, .5, 0);
    const im = new THREE.InstancedMesh(pg, balM, posts.length), o = new THREE.Object3D();
    posts.forEach(([x, y, z, lj], k) => {o.position.set(x, y, z); o.scale.set(1, lj ? 1.05 : .95, 1); o.updateMatrix(); im.setMatrixAt(k, o.matrix);});
    scene.add(im); farTiles(im, 700);   // 海边栏杆柱 1 米高，700 米外看不见
    // 海边不能走过栏杆：沿海岸线 0.6 米宽的一条挡人带
    for (const line of W.coast) for (let k = 0; k < line.length - 1; k++) {
      const [ax, az] = line[k], [bx, bz] = line[k + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, nx = -dz / L * .35, nz = dx / L * .35;
      // 只挡到栏杆顶（海堤顶 + 1.3 米）；桥面从上面跨过去的那段不挡（v=376 前挡到 4 米，演武大桥西头、东头匝道、鼓浪屿那几处桥面上的车被它卡住）
      // 地编 2026-12-03（check_deck_rail.js 车道障碍「bld」：演武大桥西头 (-1357, -506)）：海岸线一段可以长到 40 多米，原来只看中点在不在桥下——中点不在、一头压在桥面底下的照样挡车。切成 ≤ 4 米一小段各自判断
      const m = Math.max(1, Math.ceil(L / 4));
      for (let j = 0; j < m; j++) {const x0 = ax + dx * j / m, z0 = az + dz * j / m, x1 = ax + dx * (j + 1) / m, z1 = az + dz * (j + 1) / m;
        if (overGarden(line,k,(x0+x1)/2,(z0+z1)/2)) continue;
        if (ctx.deckOver && (ctx.deckOver((x0 + x1) / 2, (z0 + z1) / 2) || ctx.deckOver(x0, z0) || ctx.deckOver(x1, z1))) continue;
        addColl([[x0 - nx, z0 - nz], [x1 - nx, z1 - nz], [x1 + nx, z1 + nz], [x0 + nx, z0 + nz]], -10, Math.max(1.1, ground((x0 + x1) / 2, (z0 + z1) / 2)) + .3 + 1.3);}
    }
    // 鹭江道传送点：路的海侧
    const lj = W.spots['鹭江道'];
    if (lj) {const [x, z, a] = lj; const nx = Math.cos(a), nz = -Math.sin(a); const s = ground(x + nx * 20, z + nz * 20) < ground(x - nx * 20, z - nz * 20) ? 1 : -1;
      ctx.spots.push({name: '鹭江道', sub: '海边步道 · 对面就是鼓浪屿', x: x + nx * s * 14, z: z + nz * s * 14, yaw: a});}
  }
  // 其它传送点：大学路（厦大）、龙头路（鼓浪屿）
  for (const [nm, sub] of [['龙头路', '鼓浪屿 · 最热闹的小街']]) {
    const s = W.spots[nm]; if (s) ctx.spots.push({name: nm === '大学路' ? '厦门大学' : '鼓浪屿龙头路', sub, x: s[0], z: s[1], yaw: s[2]});
  }
  ctx.areas.push({name: '鼓浪屿', x: W.gly[0], z: W.gly[1], r: 1000});
  onp(1);

  // ---- 地编 降面数（2026-11-30）：这个文件加的实例化「细模楼件」（中山路骑楼这类：一个实例上千面、几个到一两百个实例）1500 米外换成每个实例一个盒子（12 面），颜色取材质色 ----
  {const FAR = 1500, pairs = [], box = new THREE.Box3(), V = new THREE.Vector3();
    if (ctx.scene.add !== add0) ctx.scene.add = add0;
    for (const o of LMADD) {
      if (!o.isInstancedMesh || o.count < 1 || o.count > 300 || Array.isArray(o.material)) continue;
      const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3; if (t < 800) continue;
      if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox); const sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      const bg = new THREE.BoxGeometry(Math.max(sz.x, .1), Math.max(sz.y, .1), Math.max(sz.z, .1)).translate(c.x, c.y, c.z);
      const fm = new THREE.MeshStandardMaterial({color: (o.material.color || new THREE.Color('#dddddd')).clone().multiplyScalar(o.material.map ? .9 : 1), roughness: .85}); fm.userData.toy = true;
      const fi = new THREE.InstancedMesh(bg, fm, o.count); for (let i = 0; i < o.count; i++) {o.getMatrixAt(i, fi.matrix); fi.setMatrixAt(i, fi.matrix);} fi.matrix.identity();
      fi.castShadow = false; fi.receiveShadow = true; fi.computeBoundingSphere(); fi.visible = false; ctx.scene.add(fi);
      o.computeBoundingSphere(); pairs.push([o, fi, o.boundingSphere.center.clone(), o.boundingSphere.radius]);}
    let t = 0;
    updaters.push((dt, cam) => {t -= dt || 0; if (t > 0 || !cam) return; t = .5; const cp = cam.position;
      for (const [o, fi, c, r] of pairs) {const far = c.distanceTo(cp) - r > FAR; if (o.userData.__far === far) continue; o.userData.__far = far; o.visible = !far; fi.visible = far;}});
    ctx._lmFarBoxes = pairs.length;}

  // 地编 12-03：打工用的店（月华沙茶面店，镇邦路 78 号；以后奶茶店、快递驿站也放这）
  import('./workshops.js?v=1012').then(m => m.makeWorkShops(ctx)).catch(e => console.error('打工店面', e));
  return {update(dt, camera) {for (const f of updaters) f(dt, camera);}};
}

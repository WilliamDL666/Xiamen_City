// ---------- 景色（地编 2026-12-11，总策划派「景色七项」）----------
// main.js 把天空、云、太阳、海放进 ctx.look，再加载这个模块；地址加 ?oldlook 就不加载，画面回到老样子，方便对比。
// 第 1 项 天空和云：
//   · 天空球换新着色器：地平线浅蓝 → 头顶深蓝，平滑过渡（老的分两段直线插值，0.12 处有一道折痕）。
//   · 太阳周围一圈光晕 + 一个小日盘（夜里关掉）。
//   · 两层贴图云画在天空着色器里：中层成团的云、高层拉丝的卷云，方向、快慢各不同，慢慢飘；
//     加上原来那圈卡通公告板云（main.js 的 clouds），整圈慢慢转 → 共三层。云贴图是一张 256² 的可平铺噪声，开局算一次。
//   · 给夜空留的接口（Codex 做星星和月亮用）：ctx.skyDome.setNight({uniforms, glsl})
//       glsl 里写一个函数 vec3 skyNight(vec3 d, vec3 c)：d = 视线方向（单位向量，y 朝上），c = 这一点原来的天色，返回叠上星星 / 月亮后的颜色。
//       画的顺序：渐变 → 太阳光晕 → skyNight → 云（云会挡住星星和月亮）→ 地平线雾。
//       着色器里现成能用的：uniform float uT（秒，一直在走）、uNightK（白天 0、黄昏 0.45、夜里 1）。
//       uniforms 是 three.js 的 {名字: {value}}，会合进天空材质；调用以后着色器重新编译一次。
// 第 2 项 远处雾气：
//   · 雾的曲线从直线换成指数（lookChunks，main.js 一开头、材质编译之前调用）：近处一两百米几乎不糊，越远越淡、越偏雾色；雾色换成蓝灰，近一些（白天 1500～14000 米）。
//   · 天空地平线一圈混成雾色（uHaze），远山、远楼退进雾里和天接上，没有一道硬边。
//   · 低空积云带：天空着色器里贴着地平线一圈厚云，顶上亮、底部偏灰，方位上有高有低有断开。卡通公告板云去掉，画风统一。
//   · 远处白地：城市地形只加载 5～6.5 公里内的块，再远露出底下的大海面；海面着色器原来把「陆地」格子当成岸边、画成白浪 → 改成灰绿陆地色，再被雾盖住。
// 第 3 项 调色：
//   · 色调映射 ACES → AgX（亮处柔和、高光不炸、颜色不跑偏），在 AgX 函数里接着做一点饱和度（1.25）和 S 曲线对比（0.25）——
//     直接写进 three.js 的色调映射片段，不加后处理通道、不多一张渲染目标，零额外开销；夜里泛光那条路（OutputPass）用的是同一个函数。
//   · 去掉画布 CSS 滤镜（原来 saturate 1.3 + contrast：颜色发荧光、塑料感，还把截图、拍照一起染色）。
//   · 天空不走色调映射：天空着色器里自己补一点饱和度，免得去掉 CSS 后天发灰。草地颜色往自然的黄绿拉一点（city.js，?oldlook 不变）。
export const XM_SAT = 1.38, XM_CON = .36;   // 第 4 项一起微调：v730 偏灰偏暗 → 饱和、对比各加一点（白天曝光另 ×1.1）
import {coastalHead,coastalBody,coastalLight,luminescence} from './tide_coast.js?v=1012';
import {solarCycle} from './sky_cycle.js?v=1012';
import {setupPaint} from './anime.js?v=1012';
import {stormSky,wetHeader,wetReflection} from './wet_street.js?v=1012';
import {makeWeather} from './weather.js?v=1012';
export function lookChunks(THREE, renderer) {
  if (/[?&]oldlook/.test(location.search)) return;
  {const C = THREE.ShaderChunk, a = 'vec3 AgXToneMapping( vec3 color ) {';
    if (C.tonemapping_pars_fragment.includes(a)) {
      C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(a, 'vec3 AgXToneMapping0( vec3 color ) {') + `
vec3 AgXToneMapping( vec3 color ) {   // 地编 景色第 3 项：AgX 之后在显示空间做饱和度和 S 曲线
	vec3 g = pow( max( AgXToneMapping0( color ), 0.0 ), vec3( 1.0 / 2.2 ) );
	g = clamp( mix( vec3( dot( g, vec3( 0.2126, 0.7152, 0.0722 ) ) ), g, ${XM_SAT.toFixed(3)} ), 0.0, 1.0 );
	g = mix( g, g * g * ( 3.0 - 2.0 * g ), ${XM_CON.toFixed(3)} );
	return pow( g, vec3( 2.2 ) );
}`;
      if (renderer) renderer.toneMapping = THREE.AgXToneMapping;
    } else console.warn('scenery: AgX 片段没找到，色调映射不改');}
  const a = 'float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );';
  if (THREE.ShaderChunk.fog_fragment.includes(a)) THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace(a, 'float fogFactor = 1.0 - exp( -1.7 * max( vFogDepth - fogNear, 0.0 ) / ( fogFar - fogNear ) );');
  else console.warn('scenery: fog chunk 没找到');
}
export function makeScenery(ctx) {
  if (/[?&]oldlook/.test(location.search)) return null;
  const {THREE, U, onTod} = ctx, L = ctx.look;
  if (!L || !L.toySky) return null;
  const SG = {...luminescence(ctx),uSunD: {value: L.sunDir}, uGlint: {value: 0}, uGlintC: {value: new THREE.Color('#ffb27a')}, uWSat: {value: 1}, uSRef: {value: 1}, uWGrey: {value: 0}, uWAmp: {value: 1}, uWFire: {value: 0}};   // 海面夕阳反光带的参数（第 4 项）

  // ---- 云贴图：可平铺的值噪声分形。R = 成团的云，G = 横向拉长的卷云，B = 另一份团云（做细节和明暗）----
  function cloudTex(N = 256) {
    let sd = 7;
    const lat = (px, py) => {const a = new Float32Array(px * py); for (let i = 0; i < a.length; i++) {sd = (sd * 16807) % 2147483647; a[i] = sd / 2147483647;} return a;};
    const vn = (A, px, py, x, y) => {const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, x0 = xi % px, x1 = (xi + 1) % px, y0 = yi % py, y1 = (yi + 1) % py;
      const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = A[y0 * px + x0], b = A[y0 * px + x1], c = A[y1 * px + x0], e = A[y1 * px + x1];
      return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v;};
    const fbm = (oct, px0, py0) => {const Ls = []; for (let k = 0; k < oct; k++) Ls.push([lat(px0 << k, py0 << k), px0 << k, py0 << k, Math.pow(.5, k)]);
      const out = new Float32Array(N * N); let mx = 0, mn = 9;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {let s = 0; for (const [A, px, py, w] of Ls) s += vn(A, px, py, i / N * px, j / N * py) * w; out[j * N + i] = s; if (s > mx) mx = s; if (s < mn) mn = s;}
      for (let k = 0; k < out.length; k++) out[k] = (out[k] - mn) / (mx - mn); return out;};
    const R = fbm(6, 4, 4), G = fbm(5, 4, 8), B = fbm(5, 8, 8), d = new Uint8Array(N * N * 4);
    for (let k = 0; k < N * N; k++) {d[k * 4] = R[k] * 255; d[k * 4 + 1] = G[k] * 255; d[k * 4 + 2] = B[k] * 255; d[k * 4 + 3] = 255;}
    const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return t;
  }

  // ---- 天空着色器 ----
  const old = L.toySky.material.uniforms;
  const uni = {
    top: {value: old.top.value.clone()}, mid: {value: old.mid.value.clone()}, hor: {value: old.hor.value.clone()},
    uGr: {value: new THREE.Vector4(0, .2, .08, .8)}, uSun: {value: L.sunDir}, uSunC: {value: new THREE.Color('#ffe8c8')}, uHalo: {value: 1},
    uCloudC: {value: new THREE.Color('#ffffff')}, uCloud: {value: 1}, uCirrus: {value: 1},
    uFogC: {value: new THREE.Color('#cfe4f4')}, uHaze: {value: 1}, uBand: {value: 1}, uBandK: {value: 1}, uSkyK: {value: 1},
    uT: U.uTime, uRise:{value:0}, uNightK: {value: 0}, tCl: {value: cloudTex()},
    uRainSky: {value: 0}, uCover: {value: 0}, uCDark: {value: 0}, uGrey: {value: 0}, uFlash: {value: 0}, uFire: {value: 0},   // uFire 火烧云 0～1（weather.js 经 setFire 设）
      // 天气：云量、云变暗、天发灰（weather.js 经 setWeather 设）
  };
  let nightGLSL = 'vec3 skyNight(vec3 d,vec3 c){return c;}';
  const frag = () => `uniform vec3 top,mid,hor,uSun,uSunC,uCloudC,uFogC;uniform vec4 uGr;uniform float uRise,uRainSky,uCover,uCDark,uGrey,uFlash,uFire,uT,uHalo,uCloud,uCirrus,uHaze,uNightK,uBand,uBandK,uSkyK;uniform sampler2D tCl;varying vec3 vP;
${nightGLSL}
void main(){
 vec3 d=normalize(vP);float h=d.y,hp=max(h,0.);
 vec3 c=mix(hor,mid,smoothstep(uGr.x,uGr.y,hp));c=mix(c,top,smoothstep(uGr.z,uGr.w,hp));            /* 地平线浅 → 头顶深，平滑过渡；过渡位置每段天色不同（第 5 项：黄昏金橙带拉宽、头顶蓝紫占得多） */
 float sd=max(dot(d,uSun),0.);
 c+=uSunC*(pow(sd,6.)*.14+pow(sd,48.)*.28+pow(sd,600.)*.55)*uHalo;                          /* 太阳光晕：大圈淡、小圈亮 */
 c=mix(c,uSunC*1.6+.35,smoothstep(.99965,.99985,sd)*uHalo);                                 /* 日盘 */
 c=skyNight(d,c);
 c=mix(c,c*vec3(1.2,.62,.5)+vec3(.16,.03,0.)*(1.-hp),uFire*.6);                               /* 火烧云：整片天往暖红偏，低处更暖 */
 if(h>0.){vec2 p=d.xz/(h+.1);float f=smoothstep(0.,.2,h);
  float a=texture2D(tCl,p*.2+uT*vec2(.0023,.00083)).r,a2=texture2D(tCl,p*.66+uT*vec2(.0042,.00167)).b;   /* 中层团云：大形 + 细节，两张一起飘 */
  float cv=max(uCover,uFire*.64),ca=smoothstep(mix(.53,.12,cv),mix(.78,.5,cv),a*.78+a2*.32)*f*max(uCloud,uFire);   /* 天气：云量越大，门槛越低、云越满 */
  float lit=clamp(.5+(a2-.45)*.9+pow(sd,3.)*.5,0.,1.25);                                     /* 假明暗：细节噪声当厚薄，向着太阳那边亮 */
  lit=mix(lit,.45+(a2-.45)*.6,uCover*.8);vec3 cc=mix(mix(c,uCloudC,.55)*.8,uCloudC,lit);
  cc=mix(cc,vec3(dot(cc,vec3(.2126,.7152,.0722)))*vec3(.93,.97,1.03),uCDark*.75)*mix(1.,.42,uCDark*(.6+.4*(1.-a2)));   /* 阴天、雨天：云发灰变暗，厚的地方更暗 */
  vec3 fc=mix(vec3(.5,.06,.07),vec3(1.5,.5,.1),clamp(lit*1.1+pow(sd,8.)*.5-.45,0.,1.))*mix(1.,.72,smoothstep(.15,.6,h));   /* 火烧云：云底深红、向阳的边橙金，越高越暗一点 */
  cc=mix(cc,fc,uFire*(1.-uCDark));
  /* 面向太阳的积云边缘比云腹更亮。复用同一张噪声图和云层坐标。 */
  float coastGold=(1.-smoothstep(.1,.36,abs(uSun.y)))*uHalo*(1.-uCover);
  float cloudEdge=ca*(1.-ca)*4.;
  float amber=coastGold*(.14+.82*sd*sd)*(1.-smoothstep(.28,.86,h));
  vec3 fringe=mix(vec3(1.,.346,.141),vec3(1.,.57,.365),uRise);
  cc=mix(cc,cc*vec3(1.,.757,.896)+fringe*.226,amber*.76);
  cc+=mix(uSunC,fringe,clamp(amber,0.,1.))*cloudEdge*(.085+.48*sd*sd*sd)*uHalo*(1.-uCover);
  cc*=1.-.106*ca*max(0.,.91-a2);
  c=mix(c,cc,ca*.93);
  c+=fringe*amber*.086*(1.-smoothstep(.08,.32,h))*(1.-ca);
  vec2 q=p*.2;q=vec2(q.x*.8-q.y*.6,q.x*.6+q.y*.8);
  float b=texture2D(tCl,q+uT*vec2(-.00035,.00055)).g;                                       /* 高层卷云：拉丝、更慢、方向不同 */
  c=mix(c,mix(uCloudC,vec3(1.2,.42,.3),uFire),smoothstep(.6,.92,b)*f*uCirrus*(.38+.3*uFire));   /* 火烧云：卷云也染成粉红 */
  float threads=smoothstep(.52,.84,b)*smoothstep(.02,.17,h)*(1.-smoothstep(.3,.68,h));
  c+=mix(vec3(.96,.32,.29),vec3(.89,.55,.33),sd)*(.16*threads*coastGold*(1.-ca));
  float ov=smoothstep(.6,.97,uCover);                                                       /* 天气：阴天以上满天一层云幕，有厚薄起伏，不漏蓝 */
  if(ov>0.){vec3 oc=mix(uCloudC*.92,vec3(dot(uCloudC,vec3(.2126,.7152,.0722))),.5)*mix(.95,.72,a)*mix(1.,.45,uCDark*(.5+.5*a2))*mix(1.,.55,uNightK);
   c=mix(c,oc,ov*smoothstep(-.02,.12,h));}
 }
 {float az=atan(d.z,d.x)/6.2832;                                                            /* 低空积云带：贴着地平线一圈厚云，顶上鼓包亮、底部偏灰 */
  float s1=texture2D(tCl,vec2(az*4.+uT*.00012,.37)).r,s2=texture2D(tCl,vec2(az*15.+uT*.0002,.71)).b;
  float s3=texture2D(tCl,vec2(az*52.+uT*.0003,.15)).r;
  float tp=.012+.075*smoothstep(.42,.85,s1)+.022*s2+.02*s3*s3+.04*uCover;                                /* 这一方位云顶多高：大起伏 + 中、小鼓包（顶是圆的，不尖） */
  float dt=texture2D(tCl,vec2(az*34.+uT*.0003,h*14.)).b;
  float body=(1.-smoothstep(tp-.018,tp,h+(dt-.5)*.024))*smoothstep(.3,.5,s1)*uBand;
  float up=clamp(h/max(tp,.001),0.,1.);
  vec3 bc=mix(mix(uFogC,vec3(.5,.55,.62),.45)*uBandK,uCloudC,smoothstep(.15,.95,up)*(.75+.35*dt));bc=mix(bc,mix(uFogC,vec3(dot(bc,vec3(.2126,.7152,.0722))),.5)*mix(1.,.6,uCDark),uCover*.85);
  bc+=uSunC*pow(sd,4.)*.25*up;bc=mix(bc,mix(vec3(.6,.16,.14),vec3(1.2,.55,.25),up*(.5+.5*pow(sd,2.))),uFire*.8);   /* 火烧云：低空云带也烧起来 */
  c=mix(c,bc,body*.96);}
 c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722)))*vec3(.95,.99,1.05),uGrey);                         /* 天气：整片天发灰 */
 ${stormSky}
 /* 雨夜低云映出城灯的琥珀色，头顶保留冷蓝。 */
 float lowHaze=smoothstep(.014,.068,h)*(1.-smoothstep(.074,.345,h));
 c+=vec3(.077,.033,.016)*uNightK*uRainSky*lowHaze;
 c=mix(c,uFogC,(1.-smoothstep(-.03,.09,h))*uHaze);
 c=c*(1.+uFlash*2.2)+vec3(.55,.6,.75)*uFlash*.25;                                              /* 闪电：整片天亮一下 */                                          /* 地平线一圈雾色，接远处的雾 */
 c=max(mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.2),0.)*uSkyK;                                /* 天空不走色调映射：补一点饱和度（原来靠画布 CSS 滤镜） */
 gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`;
  const mat = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uni,
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: frag()});
  const oldMat = L.toySky.material; L.toySky.material = mat; oldMat.dispose();
  // 省：天空球放大到 15000 米（相机远平面 16000），在不透明物体里最后画、开深度测试 → 楼、地、海挡住的像素不再算天空着色器（原来先画整屏）
  L.toySky.geometry.dispose(); L.toySky.geometry = new THREE.SphereGeometry(15000, 32, 16); L.toySky.renderOrder = 1e6;

  // 每段天色：光晕、云的多少跟着走（天空三色、云色 main.js 的 setTod 已经设好）
  const LOOK = {
    day: {sref: .35, halo: 1, cloud: 1, cirrus: 1, nk: 0, band: 1, bandK: 1, expK: 1.1, skyK: 1, glint: 0, wsat: 1, fog: '#b7cde0', fogN: 1500, fogF: 14000},
    dawn: {halo: 1.3, cloud: .85, cirrus: 1, nk: .3, band: 1, bandK: .95, expK: 1.08, skyK: 1, glint: 1, wsat: .45, sunK: 1.2, glintC: '#ffc9a0', fog: '#efc6b8', fogN: 1400, fogF: 13500},
    dusk: {halo: 1.35, cloud: .9, cirrus: 1.1, nk: .45, band: 1, bandK: .9, expK: 1.05, skyK: 1, glint: 1.2, wsat: .25, sunK: 1.2, gr: [0, .2, .1, .42], glintC: '#ffb27a', fog: '#e9b7a3', fogN: 1400, fogF: 13000},
    night: {sref: .5, halo: 0, cloud: .55, cirrus: .5, nk: 1, band: .7, bandK: .55, expK: 1.18, skyK: 1.05, glint: 0, wsat: .6, fog: '#1d2955', fogN: 1200, fogF: 12000},
  };
  function apply(t) {
    const tk = ctx.getTod && ctx.getTod(), k = LOOK[tk] ? tk : t.night >= 1 ? 'night' : t.night > 0 ? 'dusk' : 'day', o = LOOK[k];
    uni.uHalo.value = o.halo; uni.uCloud.value = o.cloud; uni.uCirrus.value = o.cirrus; uni.uNightK.value = o.nk;
    uni.uSunC.value.set(t.sunC || '#ffe8c8'); uni.uCloudC.value.set(t.cloud || '#ffffff');
    uni.uBand.value = o.band; uni.uBandK.value = o.bandK; uni.uGr.value.fromArray(o.gr || [0, .2, .08, .8]);
    SG.uGlint.value = o.glint || 0; SG.uSRef.value = o.sref ?? 1; SG.uWSat.value = o.wsat ?? 1; if (L.sun && !t.sand && t.night < 1) L.sun.intensity = t.sun * (o.sunK || 1); SG.uGlintC.value.set(o.glintC || '#ffffff');
    // 第 2 项 远处雾气：雾更近、更偏蓝灰（曲线在 lookChunks 里换成指数，近处几乎不糊、远处慢慢吃掉）；沙盘不动
    const F = ctx.scene.fog;
    if (!t.sand && F) {F.color.set(o.fog); F.near = o.fogN; F.far = o.fogF;}
    uni.uFogC.value.copy(F && !t.sand ? F.color : new THREE.Color(t.fog || '#cfe4f4'));
    if (L.clouds) L.clouds.visible = false;   // 卡通公告板云去掉（总策划：画风统一成着色器云）
    if (ctx.renderer && ctx.renderer.toneMapping === THREE.AgXToneMapping && !t.sand) {ctx.renderer.domElement.style.filter = ''; ctx.renderer.toneMappingExposure = t.exp * o.expK; uni.uSkyK.value = o.skyK;}   // 夜里原来靠 CSS brightness 提亮：改成曝光   // 第 3 项：调色全在色调映射里，不用 CSS 滤镜
    // 天气：记下这段天色的基准值，再把天气叠上去（weather.js 过渡时只调 setWeather，不碰天色本身）
    B.sand = !!t.sand; B.night = t.night || 0; if (F) {B.fogC.copy(F.color); B.fogN = F.near; B.fogF = F.far;}
    B.sun = L.sun ? L.sun.intensity : 1; B.hemi = L.hemi ? L.hemi.intensity : 1;
    if (L.sun) B.sunC = L.sun.color.clone(); if (L.hemi) {B.hemiC = L.hemi.color.clone(); B.hemiG = L.hemi.groundColor.clone();} B.exp = ctx.renderer ? ctx.renderer.toneMappingExposure : 1;
    B.halo = uni.uHalo.value; B.glint = SG.uGlint.value; B.glintC = SG.uGlintC.value.clone(); B.ok = true; B.envTop = t.envTop; B.envBot = t.envBot; B.env0 = ctx.scene.environment; envQ = -1; if (envRT) {envRT.dispose(); envRT = null;}   // main.js 刚换了自己的环境图；我烘的那张释放掉，按新天色重烘
    if (W) setWeather(W);
  }
  // ---- 天气叠加（weather.js）：云量、云暗、天和雾发灰、雾远近、阳光 / 天光 / 曝光、海面发灰 ----
  const B = {fogC: new THREE.Color(), ok: false}, tmpC = new THREE.Color();
  let W = null;
  function setWeather(p) {
    W = p; if (!B.ok) return;
    const sand = B.sand, k = sand ? 0 : 1;
    uni.uRainSky.value = classicRain?0:(p.rain||0)*k;
    uni.uCover.value = p.cover * k; uni.uCDark.value = p.dark * k; uni.uGrey.value = p.grey * k * (1 - .5 * Math.min(B.night, 1));
    uni.uHalo.value = B.halo * (1 - k * Math.min(1, Math.max(0, (p.cover - .35) / .5)));
    SG.uGlint.value = B.glint * (1 - k * Math.min(1, Math.max(0, (p.cover - .3) / .55))); SG.uWGrey.value = p.wgrey * k; SG.uWAmp.value = 1 + ((p.wamp ?? 1) - 1) * k;
    WU.value = (p.wet || 0) * k; envFor(p); WL.value = (1 - .75 * Math.min(B.night, 1)) * Math.min(1.2, p.hemi);
    const fi = FIRE * k; uni.uFire.value = fi; SG.uWFire.value = fi;
    if (B.glintC) SG.uGlintC.value.copy(B.glintC).lerp(FC.glint, fi * .6); SG.uGlint.value *= 1 + .6 * fi; uni.uHalo.value *= 1 + .3 * fi;
    if (sand) return;
    const F = ctx.scene.fog;
    if (F) {const g = B.fogC.r * .2126 + B.fogC.g * .7152 + B.fogC.b * .0722; tmpC.setRGB(g * .95, g * .99, g * 1.04);
      F.color.copy(B.fogC).lerp(tmpC, p.grey).multiplyScalar(p.fl); F.color.lerp(tmpC.setRGB(.14,.268,.489).multiplyScalar(1-.91*B.night),uni.uRainSky.value*.53); F.near = B.fogN * p.fn; F.far = B.fogF * p.ff; uni.uFogC.value.copy(F.color);}
    if (L.sun) L.sun.intensity = B.sun * p.sun;
    if (L.hemi) L.hemi.intensity = B.hemi * p.hemi;
    const gk = p.grey * .85, toGrey = (o, b) => {if (!o || !b) return; const g = b.r * .2126 + b.g * .7152 + b.b * .0722; o.copy(b).lerp(tmpC.setRGB(g, g, g * 1.03), gk);};   // 阴雨天天光、阳光的颜色也发灰（原来偏蓝的天光把蓝玻璃照得更蓝）
    if (L.sun) toGrey(L.sun.color, B.sunC); if (L.hemi) {toGrey(L.hemi.color, B.hemiC); toGrey(L.hemi.groundColor, B.hemiG);}
    if (L.hemi && uni.uRainSky.value>0) {L.hemi.color.multiply(tmpC.setRGB(1.-.15*uni.uRainSky.value,1.,1.+.31*uni.uRainSky.value));}
    if (fi > 0) {if (F) {F.color.lerp(FC.fog, fi * .35); uni.uFogC.value.copy(F.color);} if (L.sun) L.sun.color.lerp(FC.sun, fi * .5); if (L.hemi) L.hemi.color.lerp(FC.hemi, fi * .25);}   // 火烧云：雾、阳光、天光都染红
    if (ctx.renderer) ctx.renderer.toneMappingExposure = B.exp * (p.exp + (1 - p.exp) * .6 * Math.min(B.night, 1)) * (1 + 1.4 * flash);   // 夜里曝光少压一点：城市灯光别跟着暗
    B.wexp = ctx.renderer ? ctx.renderer.toneMappingExposure / (1 + 1.4 * flash) : 1;
  }
  let flash = 0;
  // 火烧云（weather.js 每帧按时段、天气算好 0～1 传进来）：云、卷云、低空云带、天色、海面、雾、阳光一起往橙红走
  let FIRE = 0; const FC = {glint: new THREE.Color('#ff6a3a'), fog: new THREE.Color('#e8957a'), sun: new THREE.Color('#ff8a50'), hemi: new THREE.Color('#ffb090')};
  function setFire(v) {v = Math.max(0, Math.min(1, v)); if (Math.abs(v - FIRE) < .004 && !(v === 0 && FIRE > 0)) return; FIRE = v; if (W) setWeather(W);}
  function setFlash(v) {   // 闪电（weather_fx.js 每帧调）：曝光、天空一起亮
    if (v === flash || B.sand || !B.ok) return; flash = v; uni.uFlash.value = v;
    if (ctx.renderer && B.wexp) ctx.renderer.toneMappingExposure = B.wexp * (1 + 1.4 * v);
  }
  // 环境图跟着天气变灰变暗（玻璃幕墙、金属反射的就是它；原来一直是晴天渐变，双子塔阴雨天还亮蓝像自己发光）
  // 用一个小渐变球烘一张 PMREM，只在灰度跨过 0.2 一档时重烘（一次切换最多四五次，每次几毫秒）；夜里、沙盘不动 main.js 的
  const pmrem = new THREE.PMREMGenerator(ctx.renderer);
  const gScene = new THREE.Scene(), gGeo = new THREE.SphereGeometry(10, 16, 8);
  gGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(gGeo.attributes.position.count * 3), 3));
  gScene.add(new THREE.Mesh(gGeo, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide})));
  let envRT = null, envQ = -1;
  let glassQ = -1;
  function envFor(p) {
    {const g = B.sand ? 0 : Math.round(p.grey * 5) / 5; if (g !== glassQ) {glassQ = g; glassFix(g);}}   // 玻璃跟天气走（夜里也要）
    if (!B.envTop || B.sand || B.night >= 1) {if (envRT) {envRT.dispose(); envRT = null;} envQ = -1; return;}
    const q = Math.round(p.grey * 5) / 5; if (q === envQ) return; envQ = q;
    if (envRT) {envRT.dispose(); envRT = null;}
    if (q <= 0) {if (B.env0) ctx.scene.environment = B.env0; return;}
    const a = new THREE.Color(B.envTop), b = new THREE.Color(B.envBot), dk = 1 - .55 * q * (p.dark ?? 0) - .2 * q;
    for (const c of [a, b]) {const g = c.r * .2126 + c.g * .7152 + c.b * .0722; c.lerp(new THREE.Color(g, g * 1.02, g * 1.06), q).multiplyScalar(dk);}
    const P = gGeo.attributes.position, C = gGeo.attributes.color, c = new THREE.Color();
    for (let i = 0; i < P.count; i++) {c.copy(b).lerp(a, Math.max(0, P.getY(i) / 10)); C.setXYZ(i, c.r, c.g, c.b);} C.needsUpdate = true;
    envRT = pmrem.fromScene(gScene); ctx.scene.environment = envRT.texture;
  }
  // 玻璃幕墙（材质名带 glass 的、双子塔合并块 towers_plain）：阴雨天颜色往灰、往暗拉，不再亮蓝像自己发光；晴天还原
  function glassFix(q) {
    ctx.scene.traverse(o => {
      if (!o.isMesh || !o.material) return; const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) {if (!m.color || !(/glass/i.test(m.name || '') || o.name === 'towers_plain' || /tw_[ab]_glass/.test(o.name || ''))) continue;
        const w0 = m.userData.wxC; if (!(w0 && w0.isColor)) m.userData.wxC = typeof w0 === 'number' ? tmpC.clone().setHex(w0) : m.color.clone();   // 远景代理（perf.js toJSON 复制）把 Color 存成了数字 → 读 .r 是 NaN、玻璃纯黑
        const c0 = m.userData.wxC, g = c0.r * .2126 + c0.g * .7152 + c0.b * .0722;
        m.color.copy(c0).lerp(tmpC.setRGB(g, g, g * 1.03), .65 * q).multiplyScalar(1 - .4 * q);}
    });
  }
  // 湿地面：city.js 的地形材质（含马路、人行道铺装）创建时调 ctx.wetMat(m)；已经建好的在这里补一遍
  const classicRain=new URLSearchParams(location.search).has('oldrain');
  const WU = {value: 0};
  // 屋顶高度图（weather_fx.js 拍，跟雨丝共用）：地面头顶有遮挡（骑楼、桥、屋檐）的地方不起涟漪、不积水
  const RF = {uRoof: {value: null}, uRoofC: {value: new THREE.Vector2()}, uRoofS: {value: 64}, uRoofOn: {value: 0}};
  // 湿地面的着色器片段：P 世界坐标、N2 噪声函数、SAND 沙盘系数、UP 朝上系数（地形 = 1，别的材质只湿朝上的面）
  const WET_HEAD = 'uniform float uWet,uWT,uWL,uRoofS,uRoofOn;uniform vec2 uRoofC;uniform sampler2D uRoof;float wRip=0.,wRing=0.;'+wetHeader;
  const wetRough = (P, N2, SAND, UP) => `
if(uWet>.001){float cov=0.;if(uRoofOn>.5){vec2 ru=vec2((${P}.x-uRoofC.x)/uRoofS+.5,(uRoofC.y-${P}.z)/uRoofS+.5);if(ru.x>0.&&ru.x<1.&&ru.y>0.&&ru.y<1.&&texture2D(uRoof,ru).r>${P}.y+1.)cov=1.;}   /* 头顶有遮挡：少湿、不积水 */
 float wup=${UP},wk=uWet*(1.-${SAND})*(1.-.6*cov)*wup,pd=smoothstep(.5,.66,${N2}(${P}.xz/6.))*smoothstep(.45,1.,uWet)*(1.-${SAND})*(1.-cov)*wup;   /* 天气：雨天地面压暗、变滑反光，低洼处一摊摊积水 */
 ${classicRain?'':`
  float low=rainField(${P}.xz/3.9)*.72+rainField(${P}.xz*1.18)*.28;
  pd=smoothstep(.505,.658,low)*smoothstep(.23,.85,uWet)*(1.-${SAND})*(1.-cov)*wup*wetStone;
  wetLens=uWet*wetStone*(1.-cov)*(1.-${SAND})*wup;
  wetPool=pd;
 `}
 diffuseColor.rgb*=mix(1.,.88,wk)*mix(1.,.74,pd);roughnessFactor=mix(roughnessFactor,.42,wk*.85);roughnessFactor=mix(roughnessFactor,.18,pd);   /* 积水更黑更亮：倒影更明显 */
 wRip=smoothstep(.5,1.,uWet)*(1.-${SAND})*(1.-cov)*(.3+.7*pd)*wup;
 ${classicRain?'':'wRip=wetLens*sqrt(uRainGauge)*(.16+.63*pd);'} }`;
  const wetNormal = P => `
if(wRip>.001){float rf=wRip*(1.-smoothstep(10.,32.,length(${P}-cameraPosition)));   /* 暴雨：地上一圈圈雨点涟漪（只在镜头 32 米内） */
 if(rf>.001){vec2 g=vec2(0.);float rr=0.;for(int L=0;L<2;L++){vec2 q=${P}.xz*(L==0?2.68:3.87)+float(L)*7.31,id=floor(q),f=fract(q)-.5;float h=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5);
  vec2 dd=f-(vec2(fract(h*13.7),fract(h*71.3))-.5)*.5;float r=length(dd),ph=fract(uWT*(1.22+h*.52)+h),x=(r-ph*.45)*38.,e=exp(-x*x*.08)*(1.-ph)*(1.-ph);g+=dd/max(r,.001)*sin(x)*e;rr+=max(sin(x),0.)*e;}
  normal=normalize(normal+(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz*rf*.22);wRing=rr*rf;}}`;
  const WET_EMIT = '\ntotalEmissiveRadiance+=vec3(.55,.6,.66)*wRing*.1*uWL;   /* 涟漪的亮边 */';
  const WL = {value: 1};
  const wetU = () => Object.assign({}, RF, {uWet: WU, uWT: U.uTime, uWL: WL, uRainGauge: uni.uRainSky});
  ctx.wetMat = m => {
    if (!m || m.userData.wet) return; m.userData.wet = true; const ob = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {ob && ob(s, r); Object.assign(s.uniforms, wetU());
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + WET_HEAD)
        .replace('gGlow=c*uNight', 'wetStone=clamp(1.-gr-sa-sp-hill,0.,1.);wetLight=LM(vW);gGlow=c*uNight')
        .replace('#include <opaque_fragment>', wetReflection('vW')+'\n#include <opaque_fragment>\nif(wetLens>.045)gl_FragColor.a=.964-.17*wetLens-.397*wetPool;')
        .replace('roughnessFactor=gRough;', 'roughnessFactor=gRough;' + wetRough('vW', 'n2', 'uSand', '1.'))
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + wetNormal('vW'))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + WET_EMIT);};
    m.customProgramCacheKey = () => 'terrain_wet';   // 换缓存键：不然 three.js 按老键「terrain」复用没打补丁的程序
    m.needsUpdate = true;
  };
  ctx.scene.traverse(o => {const m = o.material; if (m && !Array.isArray(m) && m.customProgramCacheKey && m.customProgramCacheKey() === 'terrain') ctx.wetMat(m);});
  // 别的铺地材质（马路在地形里；人行道、路缘石是 street.js 的路面块，中山路铺装、高架桥面单独一种）：不改它们的文件，这里在运行时套同一层补丁
  // 认的是缓存键：…-padhole（人行道、路缘石）、zslpave、deckRoad；别的模块想让自己的地面也会湿，给材质设 userData.wetGround = true
  const WET_KEY = /-padhole|^zslpave|^deckRoad/;
  function wetGeneric(m) {
    if (m.userData.wet || !(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial)) return; m.userData.wet = true;
    const ob = m.onBeforeCompile, k0 = m.customProgramCacheKey;
    m.onBeforeCompile = function (s, r) {ob && ob.call(this, s, r);
      if (!s.fragmentShader.includes('#include <roughnessmap_fragment>') || !s.fragmentShader.includes('#include <normal_fragment_maps>') || !s.vertexShader.includes('#include <worldpos_vertex>')) return;
      Object.assign(s.uniforms, wetU());
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWW=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWW;' + WET_HEAD + 'float wn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5),b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5),c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5),d=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5);return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}')
        .replace('#include <opaque_fragment>', wetReflection('vWW')+'\n#include <opaque_fragment>\nif(wetLens>.045)gl_FragColor.a=.964-.17*wetLens-.397*wetPool;')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + wetRough('vWW', 'wn2', '0.', 'smoothstep(.6,.85,(vec4(normalize(vNormal),0.)*viewMatrix).y)'))
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + wetNormal('vWW'))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + WET_EMIT);};
    m.customProgramCacheKey = function () {return (k0 ? k0.call(this) : '') + '_wet';};
    m.needsUpdate = true;
  }
  // 路面块是陆续建的：开头几十秒多扫几次，之后两分钟扫一次（一次约 1 毫秒）
  let wetScanT = 0, wetScanN = 0;
  const wetScan = () => ctx.scene.traverse(o => {if (!o.isMesh || o.isInstancedMesh) return; const m = o.material; if (!m || Array.isArray(m) || m.userData.wet) return;
    let k = ''; try {k = m.customProgramCacheKey ? String(m.customProgramCacheKey()) : '';} catch (e) {}
    if (m.userData.wetGround || WET_KEY.test(k)) wetGeneric(m);});
  (ctx.onFrame = ctx.onFrame || []).push(dt => {wetScanT += dt; if (wetScanT > ([3, 12, 30, 60][wetScanN] ?? 120)) {wetScanT = 0; wetScanN++; try {wetScan();} catch (e) {console.warn('wet scan', e);}}});
  onTod.push(apply);
  {const k = ctx.getTod && ctx.getTod(); if (k && L.TOD && L.TOD[k]) apply(L.TOD[k]);}

  // ---- 第 2 项：远处没加载地形的地方，大海面原来按「陆地 = 岸边」画成一片白浪 → 画成灰绿的陆地（远处被雾吃掉），不再像一块白地 ----
  // 第 4 项：黄昏 / 日出海面上一条夕阳反光带（反射方向对着太阳 → 加亮，被波纹拉成竖条）；海水颜色饱和一点、偏清透的蓝绿（v730 偏灰）
  if (L.seaMat) {
    const ob = L.seaMat.onBeforeCompile;
    Object.assign(SG, {uSkyH: uni.hor, uSkyM: uni.mid});
    L.seaMat.onBeforeCompile = (s, r) => {ob(s, r); Object.assign(s.uniforms, SG);
      s.fragmentShader=coastalHead+s.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\nif(uLake<.5 && wLand<.45 && wFoam<.69)gl_FragColor.a=.164;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunD,uGlintC,uSkyH,uSkyM;uniform float uGlint,uWSat,uSRef,uWGrey,uWAmp,uWFire;\nfloat wHs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5);}float wVN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wHs(i),wHs(i+vec2(1,0)),f.x),mix(wHs(i+vec2(0,1)),wHs(i+vec2(1,1)),f.x),f.y);}');
      const R = (a, b) => {if (s.fragmentShader.includes(a)) s.fragmentShader = s.fragmentShader.replace(a, b); else console.warn('scenery: sea patch miss', a.slice(0, 40));};
      R('float wFoam,wFd;', 'float wFoam,wFd,wLand;');
      R('diffuseColor.rgb=mix(c,vec3(.85,.9,.92),wFoam);}', `diffuseColor.rgb=mix(c,vec3(.85,.9,.92),wFoam);}
{vec2 u2=(vW.xz-uGB.xy)/uGB.zw;float gh=(uLake>.5||u2.x<0.||u2.x>1.||u2.y<0.||u2.y>1.)?-5.:texture2D(tSh,u2).r;wLand=smoothstep(-1.2,.4,gh);
 vec3 lc;{vec2 cq=vW.xz/150.,ci=floor(cq),cf=fract(cq);float hb=wHs(ci),rd=max(1.-smoothstep(.03,.065,cf.x),1.-smoothstep(.03,.065,cf.y));   /* 没加载的远处陆地（直升机高空看得到）：画成航拍城市——150 米一个街区、街道，街区里 22 米一栋楼深浅不一，少量红屋顶，公园街区和山头是绿的 */
  float h2=wHs(floor(vW.xz/22.)+ci*7.),bv=.15+.07*h2;vec3 rf=vec3(bv*1.02,bv,bv*.94);rf=mix(rf,vec3(.22,.13,.1),step(.93,h2));vec3 ct=mix(rf,vec3(.1,.1,.105),rd*.8);
  float pk=step(.86,hb)+smoothstep(.66,.8,wVN(vW.xz/520.))+smoothstep(12.,45.,gh);ct=mix(ct,mix(vec3(.07,.12,.05),vec3(.05,.09,.04),h2),clamp(pk,0.,1.)*(1.-rd*.6));
  float fd=smoothstep(1500.,4500.,length(vW-cameraPosition));lc=mix(ct,vec3(.15,.15,.14)*mix(1.,.6,smoothstep(12.,45.,gh)),fd);}   /* 远了糊成平均色，免得格子闪 */
 vec3 wc=diffuseColor.rgb;wc=max(mix(vec3(dot(wc,vec3(.2126,.7152,.0722))),wc,mix(1.,1.3,uWSat))*mix(vec3(1.),vec3(.9,1.04,1.03),uWSat),0.);   /* 海水：更饱和、往清透蓝绿偏 */
 wc=mix(wc,mix(uShal,vec3(.2,.2,.14),.18),smoothstep(-1.3,-1.,gh)*(1.-wLand)*(1.-uLake));   /* main.js 的底色已经混了白浪；岸线图当陆地的浅水（会展中心旁浅湖）换回浅海色 */
 {float dp=(uLake>.5||u2.x<0.||u2.x>1.||u2.y<0.||u2.y>1.)?600.:max(texture2D(tSh,u2).g,0.),n=wSmp(vW.xz,23.,vec2(.02,.013),.6).z,sb=exp(-dp/16.)*(1.-uLake),cs=wSmp(vW.xz,4.3,vec2(.03,.02),2.2).z;      /* 第 5 项：浅滩透出沙底（贴岸 30 米内偏沙绿，带一点水下光斑）；远海更深一档 */
  wc=mix(wc,vec3(.30,.34,.22)*(.85+.4*cs),sb*.42);wc*=mix(1.,.82,smoothstep(160.,700.,dp)*(1.-uLake));
  wc=mix(wc,vec3(dot(wc,vec3(.2126,.7152,.0722)))*vec3(.9,1.,1.04)*.95,uWGrey);   /* 天气：阴天、雨天海面发灰 */
  wc=mix(wc,wc*vec3(1.2,.55,.45)+vec3(.12,.03,0.),uWFire*.75);   /* 火烧云：海水映红 */
  float fl=smoothstep(10.,2.5,dp)*(.7+.3*smoothstep(.35,.6,n))*(1.-uLake)*uFoam;wFoam=max(wFoam,fl);
  // 东、南浴场与鼓浪屿沿岸的浅水，去掉旧岸线距离场造成的直角白边。
  // 仅在贴岸的水面补采样。海堤和湖仍沿用原来的水陆过渡，保留远处岸线。
  float sandCove=max(
    max(smoothstep(330.,472.,vW.x)*smoothstep(764.,886.,vW.z),smoothstep(4560.,4790.,vW.x)*smoothstep(-1820.,-1580.,vW.z)),
    max(max(smoothstep(8040.,8230.,vW.x)*smoothstep(-3970.,-3760.,vW.z),smoothstep(10100.,10390.,vW.x)*smoothstep(-7630.,-7320.,vW.z)),
         (1.-smoothstep(-1880.,-1790.,vW.x))*smoothstep(-3540.,-3310.,vW.x)*smoothstep(-242.,-155.,vW.z)));
  sandCove*=(1.-uLake)*(1.-smoothstep(15.,41.,dp))*(1.-smoothstep(0.,.98,gh));
  if(sandCove>.001){
    vec2 off=vec2(3.6)/uGB.zw;
    float dd=.38*dp+.155*dot(vec4(texture2D(tSh,u2+off).g,texture2D(tSh,u2-off).g,texture2D(tSh,u2+vec2(off.x,-off.y)).g,texture2D(tSh,u2+vec2(-off.x,off.y)).g),vec4(1.));
    float curl=.5+.5*sin(dd*1.25+uTime*.99+n*7.1+cs*1.24+sin(vW.x*.371+vW.z*.419+uTime*.52));
    float surf=smoothstep(.87,.995,curl)*smoothstep(.35,.81,n*.64+cs*.46);
    float froth=(.34*surf+.08*smoothstep(.5,.87,cs))*(1.-smoothstep(7.,30.,dd))*uFoam;
    vec3 seaGlass=mix(vec3(.046,.648,.71),uShal,clamp(dd*.048,0.,.89))*(.878+.17*n+.119*(cs-.35));
    seaGlass=mix(seaGlass,vec3(dot(seaGlass,vec3(.2126,.7152,.0722)))*vec3(.91,.98,1.),uWGrey);
    seaGlass=mix(seaGlass,seaGlass*vec3(1.2,.55,.45)+vec3(.12,.03,0.),uWFire*.75);
    wc=mix(wc,seaGlass,(1.-smoothstep(5.,18.,dd))*sandCove);
    wFoam=mix(wFoam,froth,sandCove);
    wLand*=1.-sandCove;
  }
  ${coastalBody}
 }
 wFoam*=1.-smoothstep(-1.3,-1.,gh)*(1.-uLake);   /* 岸线图把高于 -1 米的都算陆地（离岸 0 米 → 满浪花）：会展中心旁 -0.8 米的浅湖原来整片画成白浪；这些地方不起浪 */
 diffuseColor.rgb=mix(mix(diffuseColor.rgb,wc,(1.-uLake)),vec3(.95,.97,.98),wFoam*(1.-uLake));
 diffuseColor.rgb=mix(diffuseColor.rgb,lc,wLand);wFoam*=1.-wLand;}`);
      R('roughnessFactor=mix(roughnessFactor,.75,wFoam);', 'roughnessFactor=mix(roughnessFactor,.75,wFoam);roughnessFactor=mix(roughnessFactor,1.,wLand);');
      R('vec3 wn=normalize(vec3(-g.x,1.,-g.y));', 'g*=uWAmp;g+=wSmp(p,1.7,vec2(.08,-.06),.9).xy*.32*uAmp*(1.-smoothstep(15.,110.,length(vW-cameraPosition)))*(1.-wFoam);g*=1.-wLand;vec3 wn=normalize(vec3(-g.x,1.,-g.y));');   // 第 5 项：贴近海面时多一层细碎小浪（只动法线，不动顶点：船和码头不会像浮在浪上）
      R('reflectedLight.indirectSpecular*=mix(1.,uGraze,smoothstep(.3,.95,gz));', 'reflectedLight.indirectSpecular*=mix(1.,uGraze,smoothstep(.3,.95,gz))*(1.-wLand)*mix(vec3(1.),vec3(.88,1.04,1.06),1.-uLake);reflectedLight.directSpecular*=1.-wLand;');
      R('*1.5*(1.-wFoam);}', `*1.5*(1.-wFoam)*(1.-wLand);}
if(uGlint>.01){vec3 rv=reflect(-normalize(vViewPosition),normalize(normal)),sv=normalize((viewMatrix*vec4(uSunD,0.)).xyz);float gd=max(dot(rv,sv),0.);
 totalEmissiveRadiance+=uGlintC*(pow(gd,90.)*5.+pow(gd,14.)*.45)*uGlint*(1.-wLand)*(1.-wFoam);}
if(uLake<.5){vec3 vv=normalize(vViewPosition),nn=normalize(normal);float fr=pow(1.-clamp(dot(nn,vv),0.,1.),5.);   /* 第 5 项：海面映天色——越平视越多（菲涅尔），被波纹打碎 */
 vec3 rw=(vec4(reflect(-vv,nn),0.)*viewMatrix).xyz;vec3 sk=mix(uSkyH,uSkyM,smoothstep(0.,.35,rw.y));sk=mix(sk,vec3(dot(sk,vec3(.2126,.7152,.0722)))*.85,uWGrey);
 sk=mix(sk,vec3(1.1,.32,.14),uWFire*.85);   /* 火烧云：海面倒映橙红的天 */
 ${coastalLight}
 totalEmissiveRadiance+=sk*fr*(.55+.9*uWFire)*uSRef*(1.-wLand)*(1.-wFoam);}`);
    };
    L.seaMat.needsUpdate = true;
  }

  setupPaint(ctx, uni);
  ctx.skyDome = {
    mat, uniforms: uni,
    setNight({uniforms = {}, glsl} = {}) {Object.assign(uni, uniforms); if (glsl) nightGLSL = glsl; mat.fragmentShader = frag(); mat.needsUpdate = true;},
  };
  ctx.scenery = {uni, apply, LOOK, setWeather, setFlash, setFire, roofU: RF, fire: () => FIRE, isSand: () => !!B.sand};
  try {makeWeather(ctx, ctx.scenery);} catch (e) {console.warn('weather', e);}
  setTimeout(() => import('./scenery_life.js?v=1012').then(m => m.makeSceneryLife(ctx)).catch(e => console.warn('景色第 6 项', e)), 8000);   // 帆船、渔船补点、筼筜湖白鹭、树随风摇
  import('./mall_finish.js?v=1012').then(m => {ctx.mallFinish = m.makeMallFinish(ctx);}).catch(e => console.warn('商场质感', e));   // 地编 12-12：SM、万象城室内质感（环境反射、抛光地面筒灯倒影、玻璃反光、金属），?oldfinish 关
  solarCycle(ctx,uni,SG,LOOK,()=>W);
  return ctx.scenery;
}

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
export function makeScenery(ctx) {
  if (/[?&]oldlook/.test(location.search)) return null;
  const {THREE, U, onTod} = ctx, L = ctx.look;
  if (!L || !L.toySky) return null;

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
    uSun: {value: L.sunDir}, uSunC: {value: new THREE.Color('#ffe8c8')}, uHalo: {value: 1},
    uCloudC: {value: new THREE.Color('#ffffff')}, uCloud: {value: 1}, uCirrus: {value: 1},
    uFogC: {value: new THREE.Color('#cfe4f4')}, uHaze: {value: 0},
    uT: U.uTime, uNightK: {value: 0}, tCl: {value: cloudTex()},
  };
  let nightGLSL = 'vec3 skyNight(vec3 d,vec3 c){return c;}';
  const frag = () => `uniform vec3 top,mid,hor,uSun,uSunC,uCloudC,uFogC;uniform float uT,uHalo,uCloud,uCirrus,uHaze,uNightK;uniform sampler2D tCl;varying vec3 vP;
${nightGLSL}
void main(){
 vec3 d=normalize(vP);float h=d.y,hp=max(h,0.);
 vec3 c=mix(hor,mid,smoothstep(0.,.2,hp));c=mix(c,top,smoothstep(.08,.8,hp));            /* 地平线浅 → 头顶深，平滑过渡 */
 float sd=max(dot(d,uSun),0.);
 c+=uSunC*(pow(sd,6.)*.14+pow(sd,48.)*.28+pow(sd,600.)*.55)*uHalo;                          /* 太阳光晕：大圈淡、小圈亮 */
 c=mix(c,uSunC*1.6+.35,smoothstep(.99965,.99985,sd)*uHalo);                                 /* 日盘 */
 c=skyNight(d,c);
 if(h>0.){vec2 p=d.xz/(h+.1);float f=smoothstep(0.,.2,h);
  float a=texture2D(tCl,p*.2+uT*vec2(.0011,.0005)).r,a2=texture2D(tCl,p*.66+uT*vec2(.0019,.0008)).b;   /* 中层团云：大形 + 细节，两张一起飘 */
  float ca=smoothstep(.53,.78,a*.78+a2*.32)*f*uCloud;
  float lit=clamp(.5+(a2-.45)*.9+pow(sd,3.)*.5,0.,1.25);                                     /* 假明暗：细节噪声当厚薄，向着太阳那边亮 */
  vec3 cc=mix(mix(c,uCloudC,.55)*.8,uCloudC,lit);
  c=mix(c,cc,ca*.93);
  vec2 q=p*.2;q=vec2(q.x*.8-q.y*.6,q.x*.6+q.y*.8);
  float b=texture2D(tCl,q+uT*vec2(-.00035,.00055)).g;                                       /* 高层卷云：拉丝、更慢、方向不同 */
  c=mix(c,uCloudC,smoothstep(.6,.92,b)*f*uCirrus*.38);
 }
 c=mix(c,uFogC,(1.-smoothstep(-.03,.09,h))*uHaze);                                          /* 地平线一圈雾色，接远处的雾 */
 gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`;
  const mat = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uni,
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: frag()});
  const oldMat = L.toySky.material; L.toySky.material = mat; oldMat.dispose();

  // 每段天色：光晕、云的多少跟着走（天空三色、云色 main.js 的 setTod 已经设好）
  const LOOK = {
    day: {halo: 1, cloud: 1, cirrus: 1, nk: 0},
    dusk: {halo: 1.35, cloud: .9, cirrus: 1.1, nk: .45},
    night: {halo: 0, cloud: .55, cirrus: .5, nk: 1},
  };
  function apply(t) {
    const k = t.night >= 1 ? 'night' : t.night > 0 ? 'dusk' : 'day', o = LOOK[k];
    uni.uHalo.value = o.halo; uni.uCloud.value = o.cloud; uni.uCirrus.value = o.cirrus; uni.uNightK.value = o.nk;
    uni.uSunC.value.set(t.sunC || '#ffe8c8'); uni.uCloudC.value.set(t.cloud || '#ffffff');
    if (t.fog) uni.uFogC.value.set(t.fog);
  }
  onTod.push(apply);
  {const k = ctx.getTod && ctx.getTod(); if (k && L.TOD && L.TOD[k]) apply(L.TOD[k]);}

  // 第三层：原来那圈卡通公告板云，整圈慢慢转（约 25 分钟一圈），看着在飘
  (ctx.onFrame = ctx.onFrame || []).push(dt => {if (L.clouds) L.clouds.rotation.y += (dt || 0) * .0042;});

  ctx.skyDome = {
    mat, uniforms: uni,
    setNight({uniforms = {}, glsl} = {}) {Object.assign(uni, uniforms); if (glsl) nightGLSL = glsl; mat.fragmentShader = frag(); mat.needsUpdate = true;},
  };
  return ctx.scenery = {uni, apply, LOOK};
}

// 小路精修（地编 12-18，任务书 docs/任务书_1218_小路精修.md）
// 公用件：v2/path_refine.js（游戏里）和样板页 tools/v2/qa_path.html 都用这一份。
// 里面有：
//   PAVE        铺装花纹（着色器函数）。做法①（地面着色器里画）和做法②（沿中线铺薄面）共用同一份
//   edgeShader  把地块贴图的软边收成清楚的线；做法①也在这里
//   sweep       沿一条线把断面拉成网格：路面、路缘、压顶、栏杆横杆都用它
//   paveMat     做法②的路面材质，一次绘制
//   Stuff       路边小件（长椅、垃圾桶、灯、栏杆柱、树池）并成一个网格，灯头夜里发光，不加灯源
//   crown / tuftGeo / shrubGeo  树冠、草丛、灌木
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- 铺装花纹 ----------
// u 顺着路（米），v 横着路（米），fu、fv 是一个屏幕像素盖住多少米。缝比像素细时按占比淡成平均色，远处不闪
import {groundGLSL} from './ground_fill.js?v=1012';
export const PAVE = `
float pkH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float pkSt(float e,float x,float f){return clamp((x-e)/max(f,1e-4)+.5,0.,1.);}
float pkJ(float x,float P,float w,float f){float d=abs(fract(x/P+.5)-.5)*P;f=max(f,1e-4);
 return mix(clamp((w*.5-d)/f+.5,0.,1.)*min(1.,w/f),w/P,smoothstep(.2,.6,f/P));}
vec3 pkTac(vec3 c,float u,float v,float fu,float fv,float dots){          // 盲道：0.4 米宽，直条顺路走，提示砖是圆点
 vec3 y=vec3(.70,.43,.075);float g=0.;
 if(dots>.5){vec2 q=(fract(vec2(u,v)/.1)-.5)*.1;g=(1.-smoothstep(.018,.018+max(fu,fv),length(q)))*(1.-smoothstep(.02,.06,max(fu,fv)));}
 else g=pkJ(v+.05,.1,.034,fv);
 y*=.86+.34*g;y*=1.-.3*pkJ(u,.4,.01,fu);return y;}
float pkN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pkH(i),pkH(i+vec2(1,0)),f.x),mix(pkH(i+vec2(0,1)),pkH(i+vec2(1,1)),f.x),f.y);}
vec3 pkStreet(float part,float u,float v,float hw,float fu,float fv,float tiny){
 if(part<4.5){                                       // 沥青：细颗粒、两条轮迹略深、贴路缘一道浅一点的排水边
  vec3 c=vec3(.135,.133,.131)*mix(.9+.2*pkN(vec2(u,v)*.35),1.,.3);
  float f=max(fu,fv);c*=1.+(pkH(floor(vec2(u,v)/.022))-.5)*.34*(1.-smoothstep(.008,.03,f));
  float lane=abs(v)-1.72,t=abs(abs(lane)-.8);c*=1.-.13*(1.-smoothstep(.12,.42,t))*(.7+.3*pkN(vec2(u*.2,v)));
  c=mix(c,vec3(.185,.19,.195),pkSt(hw-.32,abs(v),fv)*.55);return c;}
 if(part<5.5){                                       // 人行道：灰花岗岩 0.6×0.3 错缝，顺着路；中间黄色盲道，两边收边
  float q=v/.3,r=floor(q),o=mod(r,2.)*.3,h=pkH(vec2(r,floor((u+o)/.6)));
  vec3 c=vec3(.47,.465,.455)*mix(.9+.2*h,1.,tiny);c=mix(c,c*vec3(1.08,1.01,.93),step(.78,h)*(1.-tiny));
  c*=1.-.34*max(pkJ(v,.3,.008,fv),pkJ(u+o,.6,.008,fu));
  float e=max(1.-pkSt(1.55,v,fv),pkSt(3.85,v,fv));c=mix(c,vec3(.29,.29,.295)*(1.-.3*pkJ(u,.6,.01,fu)),e);
  float b=pkSt(2.5,v,fv)*(1.-pkSt(2.9,v,fv));return mix(c,pkTac(c,u,v-2.5,fu,fv,0.),b);}
 if(part<6.5)return pkTac(vec3(0.),u,v-2.5,fu,fv,1.);
 if(part<7.5){float h=pkH(floor(vec2(u,v)/.2));return mix(vec3(.36,.345,.33),vec3(.43,.36,.315),step(.6,h)*(1.-tiny))*mix(.9+.2*h,1.,tiny)*(1.-.34*max(pkJ(u,.2,.01,fu),pkJ(v,.2,.01,fv)));}
 if(part<8.5)return vec3(.16,.095,.05)*(.8+.4*pkN(vec2(u,v)*5.));
 float r=floor(u/1.2),h=pkH(vec2(r,floor(v/.6)));vec3 c=vec3(.56,.53,.475)*mix(.94+.11*h,1.,tiny)*(1.-.3*max(pkJ(u,1.2,.01,fu),pkJ(v,.6,.01,fv)));
 return mix(c,vec3(.30,.295,.29),pkJ(u,4.8,.3,fu));
}
// part：0 主路 1 路缘石 2 压顶石 3 海边石板带 4 沥青车道 5 人行道（中间盲道） 6 盲道提示砖 7 设施带小方砖 8 种植土 9 楼前铺装
vec3 pkPave(float part,float u,float v,float hw,float fu,float fv){
 vec3 granite=vec3(.585,.545,.475),slate=vec3(.175,.185,.205),curb=vec3(.67,.645,.59);
 float tiny=smoothstep(.25,.9,max(fu,fv));           // 一块石板不到一个像素时，深浅差也收掉
 if(part>.5&&part<1.5){vec3 c=curb*mix(.94+.11*pkH(vec2(floor(u),3.)),1.,tiny);return c*(1.-.42*pkJ(u,1.,.014,fu));}
 if(part>1.5&&part<2.5){vec3 c=vec3(.74,.71,.65)*mix(.95+.09*pkH(vec2(floor(u/1.5),7.)),1.,tiny);return c*(1.-.4*pkJ(u,1.5,.014,fu));}
 if(part>3.5)return pkStreet(part,u,v,hw,fu,fv,tiny);
 if(part>2.5){                                       // 海边石板带：1.2×0.9 的大板错缝，靠草一侧一道深色细条
  float q=v/.9,r=floor(q),o=mod(r,2.)*.6;
  vec3 c=vec3(.64,.60,.525)*mix(.93+.13*pkH(vec2(r,floor((u+o)/1.2))),1.,tiny);
  c*=1.-.36*max(pkJ(v,.9,.012,fv),pkJ(u+o,1.2,.012,fu));
  float e=pkSt(4.45,v,fv)*(1.-pkSt(4.63,v,fv));
  return mix(c,slate*1.35*(1.-.3*pkJ(u,.6,.012,fu)),e);
 }
 float a=abs(v);
 // 大板：横向 0.72 米一列，长 1.2 米，隔列错半块
 float q=(a-.36)/.72,r=floor(q),id=r+(v<0.?17.:0.),o=mod(r,2.)*.6;
 float h=pkH(vec2(id,floor((u+o)/1.2)));
 vec3 c=granite*mix(.92+.15*h,1.,tiny);c=mix(c,c*vec3(1.06,1.,.93),step(.72,h)*(1.-tiny)*.7);
 c*=1.-.36*max(pkJ(a-.36,.72,.012,fv),pkJ(u+o,1.2,.012,fu));
 // 中间深灰装饰带：两边各一道浅色细边，中间小方石
 float band=1.-pkSt(.36,a,fv),core=1.-pkSt(.28,a,fv);
 vec3 s=slate*mix(.86+.3*pkH(vec2(floor(v/.28+.5),floor(u/.28))),1.,tiny);
 s*=1.-.35*max(pkJ(v+.14,.28,.012,fv),pkJ(u,.28,.012,fu));
 c=mix(c,vec3(.75,.72,.66),band);c=mix(c,s,core);
 // 每 12 米一道横向深色条，和路灯的间距对上
 float cr=abs(fract(u/12.+.5)-.5)*12.,cb=(1.-pkSt(.16,cr,fu))*(1.-band)*(1.-smoothstep(.15,.5,fu));
 c=mix(c,slate*1.35*(1.-.3*pkJ(a-.36,.72,.012,fv)),cb);
 // 贴路缘一圈收边石
 float ed=pkSt(hw-.45,a,fv);
 c=mix(c,vec3(.43,.415,.39)*mix(.94+.12*pkH(vec2(floor(u/.6),v<0.?1.:2.)),1.,tiny)*(1.-.34*pkJ(u,.6,.012,fu))*(1.-.4*pkJ(a-(hw-.45),9.,.014,fv)),ed);
 return c;
}`;

export const AREA = `uniform vec3 uPkA[4];float pkArea(vec2 p){float m=0.;for(int i=0;i<4;i++)m=max(m,1.-smoothstep(uPkA[i].z-30.,uPkA[i].z,distance(p,uPkA[i].xy)));return m;}`;
// ---------- 地面着色器：收边 ----------
// K = {on, way, win, tex, hw, area}，都是 {value}，所有地块共用。on=0 时和原来一模一样；area = 4 个圆 (x, z, 半径)，只有圆里生效，边上 30 米慢慢变回原来的
export function edgeShader(s, K) {   // 另外：夜里「直接加的橙」换成按路面颜色照亮
  Object.assign(s.uniforms, {uPk: K.on, uPkWay: K.way, uPkWin: K.win, tPk: K.tex, uPkHw: K.hw, uPkA: K.area});
  const F = s.fragmentShader, rep = (a, b) => {if (!s.fragmentShader.includes(a)) throw Error('edgeShader：地面着色器里找不到「' + a.slice(0, 40) + '」'); s.fragmentShader = s.fragmentShader.replace(a, b);};
  rep('vec3 T(sampler2D t,vec2 p)', `uniform float uPk,uPkWay,uPkHw;uniform vec3 uPkWin;uniform sampler2D tPk;uniform float uGnd;${AREA}float pkM;vec3 gO1;float gO2;
${PAVE}
// 贴图里 1 个像素宽的软边 → 1 个屏幕像素宽的硬边；缩到看不清时退回原来的值，所以远处不闪
float pkE(float x,float m,float t,float w){float h=clamp((x-t)/max(w,.004)+.5,0.,1.)*m;return mix(h,x,smoothstep(.35,.9,w));}
float pkB(float x,float w){return smoothstep(.1-w*.5,.1+w*.5,x)*(1.-smoothstep(.5-w*.5,.5+w*.5,x))*(1.-smoothstep(.25,.7,w));}   // 软边上 0.1～0.5 那一道：石边
vec3 T(sampler2D t,vec2 p)`);
  const n0 = 'lamp*vec3(.53,.236,.047)+pool*vec3(.09,.038,.013)'; rep(n0, `mix(${n0},lamp*c*1.1,pkM)`);
  const a = 's2=texture2D(tS2,su).rgb;';
  rep(a, a + `
 gO1=s1;gO2=s2.r;pkM=uPk*max(uGnd,pkArea(vW.xz));
 if(pkM>.001){vec3 w1=fwidth(s1),w2=fwidth(s2),o1=s1;float o2=s2.r;
  float rag=(n2(vW.xz*3.1)-.5)*.34+(n2(vW.xz*11.)-.5)*.3;             // 草边 5～10 厘米的起伏，只有草有
  float m=mix(.784,1.,smoothstep(.86,.97,s1.b));
  s1=vec3(pkE(s1.r,1.,.5,w1.r),pkE(s1.g,1.,.5,w1.g),pkE(s1.b,m,.4+rag*.8,w1.b));
  s2.r=pkE(s2.r,1.,.5,w2.r);s1=mix(o1,s1,pkM);s2.r=mix(o2,s2.r,pkM);}`);
  // 做法①：小路的「顺路、横路」坐标存在一张贴图里，着色器直接画花纹
  const b = 'c*=mix(.9,1.06,big);';
  rep(b, `float pkIn=0.;if(uPk>.5&&uPkWay>.5){vec2 q=(p-uPkWin.xy)/uPkWin.z;vec2 t=texture2D(tPk,q).rg;vec2 f=fwidth(t);
  if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){pkIn=1.-pkSt(uPkHw,abs(t.x),f.x);
   vec3 pv=pkPave(0.,t.y,t.x,uPkHw,f.y,f.x);pv=mix(pv,pkPave(1.,t.y,t.x,uPkHw,f.y,f.x),pkSt(uPkHw-.13,abs(t.x),f.x));c=mix(c,pv,pkIn);}}
 ` + b.replace('c*=', 'c*=') );
  groundGLSL(s);
  return F !== s.fragmentShader;
}

// ---------- 线：平滑 + 等距取点 ----------
export function line(pts, step = 1) {
  const C = [], n = pts.length;                                         // 先柔一下拐点，免得拐弯处路面撕开
  for (let i = 0; i < n; i++) {const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[Math.min(n - 1, i + 1)]; C.push(i && i < n - 1 ? [(a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4] : b);}
  const out = []; let left = 0, u = 0;
  for (let i = 0; i + 1 < n; i++) {const [ax, az] = C[i], [bx, bz] = C[i + 1], L = Math.hypot(bx - ax, bz - az) || 1e-6;
    for (let d = left; d < L; d += step) {out.push({x: ax + (bx - ax) * d / L, z: az + (bz - az) * d / L, u}); u += step; left = d + step - L;}}
  for (let i = 0; i < out.length; i++) {const a = out[Math.max(0, i - 2)], b = out[Math.min(out.length - 1, i + 2)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; out[i].nx = -dz / l; out[i].nz = dx / l;}   // 横向：朝前走时的右手边
  return out;
}
export const at = (P, u, v) => {const i = Math.max(0, Math.min(P.length - 1, Math.round(u / (P[1].u - P[0].u)))), p = P[i]; return {x: p.x + p.nx * v, z: p.z + p.nz * v, a: Math.atan2(p.nx, p.nz), p};};

// ---------- 沿线拉断面 ----------
// prof：[[v0, h0, v1, h1, part, 分几份]…]，v 横向、h 离地高；y(x, z) 是地面高；点上的 kl、kr 是左右两侧收窄的比例
export function sweep(P, prof, y, acc = {pos: [], nrm: [], puv: [], part: [], ix: []}) {
  for (const [v0, h0, v1, h1, part, div = 1] of prof) {
    const l = Math.hypot(v1 - v0, h1 - h0), nu = (v1 - v0) / l, nh = -(h1 - h0) / l;
    for (let q = 0; q < div; q++) {
      const a = v0 + (v1 - v0) * q / div, b = v0 + (v1 - v0) * (q + 1) / div, ha = h0 + (h1 - h0) * q / div, hb = h0 + (h1 - h0) * (q + 1) / div, base = acc.pos.length / 3;
      P.forEach((p, i) => {
        for (const [v, h] of [[a, ha], [b, hb]]) {const w = v * (v < 0 ? p.kl ?? 1 : p.kr ?? 1), x = p.x + p.nx * w, z = p.z + p.nz * w; acc.pos.push(x, y(x, z) + h, z); acc.nrm.push(p.nx * nh, nu, p.nz * nh); acc.puv.push(p.u, v); acc.part.push(part); (acc.fa ||= []).push(p.f ?? 1);}
        if (i) {const k = base + i * 2; acc.ix.push(k - 2, k - 1, k, k - 1, k + 1, k);}
      });
    }
  }
  return acc;
}
export const ROAD = hw => [[-hw, -.1, -hw, .09, 1], [-hw, .09, -hw + .13, .09, 1], [-hw + .13, .09, -hw + .13, .03, 1],
  [-hw + .13, .03, hw - .13, .03, 0, 4],
  [hw - .13, .03, hw - .13, .09, 1], [hw - .13, .09, hw, .09, 1], [hw, .09, hw, -.1, 1]];
// 街道：v=0 是路缘石的外沿（朝车道），往外依次是路缘石、设施带、人行道。总宽 4 米，和现在的人行道一样宽
export const WALK = [[0, -.05, 0, .19, 1], [0, .19, .15, .19, 1], [.15, .17, 1.4, .17, 7, 2], [1.4, .17, 4, .17, 5, 3], [4, .17, 4, -.1, 1]];
export const WALK0 = WALK.filter((q, i) => i !== 3);
// 盲道（人行道中间 v 2.5～2.9）离旧树、灯杆、杂物不到 0.6 米的地方：盲道那一段往旁边绕开（地编 12-18，检查脚本 tools/v2/qa_tactile.mjs）
//   tacShift(P, obs)：obs = [{u, v, r}]（r 是东西半径），在点上记 p.td（盲道中线挪多少米，前后 4 米慢慢挪回）；返回还躲不开的个数
//   sweepTac(P, y, acc)：人行道那一条按 p.td 拉，花纹的 v 不变（两边收边不动，只把盲道挤过去）；WALK0 是去掉这一条的 WALK
export const TAC = 2.7, TAC_GAP = .8, TAC_MAX = 1.05;
export function tacNeed(c, o) {const need = TAC_GAP + o.r; if (Math.abs(o.v - c) >= need - 1e-3) return 0; return o.v >= c ? o.v - need - c : o.v + need - c;}
export function tacShift(P, obs) {
  for (const p of P) p.td = 0; if (!obs.length || P.length < 2) return 0; const st = P[1].u - P[0].u, ix = u => Math.max(0, Math.min(P.length - 1, Math.round(u / st))), H = new Map();
  // 东西前后 1.5 米内：盲道中线挑离原位最近、又躲得开所有东西的位置；再往外 4 米慢慢挪回
  for (const o of obs) for (let j = ix(o.u - 1.5); j <= ix(o.u + 1.5); j++) (H.get(j) || H.set(j, []).get(j)).push(o);
  for (const [j, os] of H) {const k = P[j].kr ?? 1, c0 = TAC * k, lo = c0 - TAC_MAX * k, hi = c0 + TAC_MAX * k, cand = [c0, lo, hi];
    for (const o of os) {const n = TAC_GAP + o.r; cand.push(o.v - n, o.v + n);}
    let best = null, bv = 1e9; for (const c of cand) {if (c < lo - 1e-6 || c > hi + 1e-6) continue; const viol = os.reduce((a, o) => a + Math.max(0, TAC_GAP + o.r - Math.abs(o.v - c) - 1e-4), 0), sc = viol * 100 + Math.abs(c - c0); if (sc < bv) {bv = sc; best = c;}}
    P[j].td = best - c0; P[j].tdH = best !== c0 ? 1 : os;}   // 原位就躲得开的点不算硬点，让旁边的慢慢挪回穿过去（只要也躲得开）
  const hard = [...H.keys()].filter(j => P[j].tdH === 1); for (let j = 0; j < P.length; j++) {if (P[j].tdH === 1) continue; let v = 0; for (const h of hard) {const du = Math.abs(P[j].u - P[h].u); if (du >= 4) continue; const c = P[h].td * (.5 + .5 * Math.cos(Math.PI * du / 4)); if (Math.abs(c) > Math.abs(v)) v = c;} const os = P[j].tdH, k = P[j].kr ?? 1; P[j].td = os && os.some(o => tacNeed(TAC * k + v, o)) ? 0 : v;}
  for (const p of P) delete p.tdH;
  let bad = 0; for (const o of obs) {const i = ix(o.u), k = P[i].kr ?? 1; if (tacNeed(TAC * k + P[i].td, o)) bad++;} return bad;
}
export function sweepTac(P, y, acc) {
  for (const seg of [0, 1]) {const base = acc.pos.length / 3;
    P.forEach((p, i) => {const k = p.kr ?? 1, m = TAC + (p.td || 0) / k;
      for (const [v, t] of seg ? [[m, TAC], [4, 4]] : [[1.4, 1.4], [m, TAC]]) {const w = v * k, x = p.x + p.nx * w, z = p.z + p.nz * w; acc.pos.push(x, y(x, z) + .17, z); acc.nrm.push(0, 1, 0); acc.puv.push(p.u, t); acc.part.push(5); (acc.fa ||= []).push(p.f ?? 1);}
      if (i) {const q = base + i * 2; acc.ix.push(q - 2, q - 1, q, q - 1, q + 1, q);}});}
  return acc;
}
// 种植带：中间留口的地方不拉
export const BED = (a, b, h = .27, y = .16) => [[a, y, a, h, 1], [a, h, a + .12, h, 1], [a + .12, h, a + .12, h - .06, 1], [a + .12, h - .06, b - .12, h - .06, 8], [b - .12, h - .06, b - .12, h, 1], [b - .12, h, b, h, 1], [b, h, b, y, 1]];
// 海边：压顶石（栏杆立在上面）→ 5 米石板带 → 矮路缘
export const QUAY = [[-.09, -.5, -.09, .34, 2], [-.09, .34, .44, .34, 2], [.44, .34, .44, .03, 2], [.44, .03, 5, .03, 3, 3], [5, .03, 5, .1, 1], [5, .1, 5.14, .1, 1], [5.14, .1, 5.14, -.1, 1]];

export function paveGeo(THREE, acc) {
  const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
  g.setAttribute('position', f(acc.pos, 3)); g.setAttribute('normal', f(acc.nrm, 3)); g.setAttribute('puv', f(acc.puv, 2)); g.setAttribute('part', f(acc.part, 1)); g.setAttribute('fa', f(acc.fa || new Array(acc.part.length).fill(1), 1)); g.setIndex(acc.ix); g.computeBoundingSphere();
  return g;
}
// 夜里的亮度、沙盘的颜色和 terrainMat 用同一套算法，挨着草地不会一明一暗
// 两头：点上带 f（0～1），沥青按碎斑、铺装到 3 米处用一条横石条收口，外面就是旧路面
export function paveMat(ctx, ink, hw) {
  const {THREE, U} = ctx, m = new THREE.MeshStandardMaterial({roughness: .82, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1});   // 车道线的偏移是 -2，压在沥青上面
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, {tLight: U.tLight, uLB: U.uLB, uNight: U.uNight, uSand: U.uSand, uTerrainPaint: ink, uPkHw: hw});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 puv;attribute float part,fa;varying vec2 vP;varying float vQ,vFa;varying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=puv;vQ=part;vFa=fa;vW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vP;varying float vQ,vFa;varying vec3 vW;uniform sampler2D tLight;uniform vec4 uLB,uTerrainPaint;uniform float uNight,uSand,uPkHw;vec3 gGlow;${PAVE}`)
      .replace('#include <map_fragment>', `{bool tar=vQ>3.5&&vQ<4.5;if(vFa<.999&&vFa<(tar?.65*pkN(vP*vec2(.5,1.3))+.35*pkN(vP*5.):.5))discard;
 vec2 f=fwidth(vP);vec3 c=pkPave(vQ,vP.x,vP.y,uPkHw,f.x,f.y);
 if(!tar&&vFa<.57){float j=abs(fract(vP.y/.8+.5)-.5)*.8,e=min(vFa-.5,.57-vFa)*6.;c=vec3(.6,.585,.555)*(.93+.12*pkH(floor(vec2(vP.y/.8+.5,3.))))*(1.-.45*max(1.-smoothstep(.008,.008+f.y*1.5,j),1.-smoothstep(.015,.015+f.x*1.5,e)));}   // 接头：0.42 米宽一条横石条，新旧铺装各到石条为止
 vec3 lamp=texture2D(tLight,(vW.xz-uLB.xy)/uLB.zw).rgb;
 diffuseColor.rgb=mix(c,vec3(.8,.8,.77),uSand);
 gGlow=c*uNight*(.08+lamp*2.2);
 gGlow+=uTerrainPaint.w*c*(vec3(.091,.127,.297)*.75+lamp*1.1);}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gGlow;');
  };
  m.customProgramCacheKey = () => 'pathkit-pave'; m.userData.sand = m.userData.noToy = true; m.userData.hw = hw.value;   // hw：全城共用池子按它分
  return m;
}

// ---------- 路边小件：并成一个网格 ----------
export class Stuff {
  constructor(THREE) {this.T = THREE; this.l = []; this.m = new THREE.Matrix4();}
  // 记一个零件；后面 stamp 整组盖章
  add(g, color, glow = 0) {
    g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const n = g.attributes.position.count, c = new this.T.Color(color), a = new Float32Array(n * 3), e = new Float32Array(n).fill(glow);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new this.T.BufferAttribute(a, 3)); g.setAttribute('glow', new this.T.BufferAttribute(e, 1)); this.l.push(g); return this;
  }
  box(w, h, d, x, y, z, c, e) {return this.add(new this.T.BoxGeometry(w, h, d).translate(x, y, z), c, e);}
  cyl(r1, r0, h, x, y, z, c, n = 8, e = 0) {return this.add(new this.T.CylinderGeometry(r1, r0, h, n).translate(x, y, z), c, e);}
  join() {const g = mergeGeometries(this.l); this.l = []; return g;}
  stamp(g, x, y, z, a = 0, s = 1) {this.l.push(g.clone().applyMatrix4(this.m.makeRotationY(a).scale(new this.T.Vector3(s, s, s)).setPosition(x, y, z))); return this;}
}
// 镜头前 4 米内的树干、树冠打成网点变淡，不挡车和路
const NEAR = (p, a = '1.2', b = '4.2') => `{float nd=distance(${p},cameraPosition);if(nd<${b}&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>.12+.88*smoothstep(${a},${b},nd))discard;}`;
// tree：树干、椰子树也用它（实例化），离地 1.16 米以下可以刷白
export function stuffMat(ctx, {tree = false, white = false, two = false} = {}) {
  const {THREE, U} = ctx, m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: tree ? .9 : .62, metalness: 0, side: two ? THREE.DoubleSide : THREE.FrontSide});
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, {uNight: U.uNight, tLight: U.tLight, uLB: U.uLB});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow;varying float vG,vH;varying vec3 vS;').replace('#include <begin_vertex>', `#include <begin_vertex>
vG=glow;vH=position.y;
#ifdef USE_INSTANCING
vS=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
#else
vS=(modelMatrix*vec4(transformed,1.)).xyz;
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vG,vH;varying vec3 vS;uniform float uNight;uniform sampler2D tLight;uniform vec4 uLB;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n${tree ? NEAR('vS') : ''}${white ? 'diffuseColor.rgb=mix(vec3(.80,.79,.75),diffuseColor.rgb,smoothstep(1.16,1.19,vH));' : ''}`)
      // 夜里的天光是蓝的：白漆、浅石头会被染成深蓝，这里补一点暖灰，树干也不会死黑
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uNight*(vG*vec3(2.6,1.75,.85)+diffuseColor.rgb*(vec3(${tree ? '.115,.1,.08' : '.07,.055,.04'})+${tree ? '1.15' : '1.3'}*texture2D(tLight,(vS.xz-uLB.xy)/uLB.zw).rgb));`);
  };
  m.customProgramCacheKey = () => 'pathkit-stuff' + tree + white; m.userData.noToy = true;
  return m;
}
const WOOD = '#b9794a', WOOD2 = '#a96b3f', IRON = '#46525c', WHITE = '#f1eee6', STONE = '#cfc8ba', SOIL = '#8a6748';
export function models(THREE) {
  const K = new Stuff(THREE), M = {};
  // 长椅：浅色石墩脚 + 木条，坐的人脸朝 +z
  for (const z of [.17, .02, -.13]) K.box(1.8, .05, .125, 0, .45, z, z === .02 ? WOOD2 : WOOD);
  for (const [y, z] of [[.63, -.24], [.79, -.285]]) K.add(new THREE.BoxGeometry(1.8, .12, .04).rotateX(-.27).translate(0, y, z), WOOD);
  for (const x of [-.68, .68]) K.box(.13, .42, .46, x, .21, .01, STONE).add(new THREE.BoxGeometry(.07, .5, .06).rotateX(-.27).translate(x, .64, -.285), IRON);
  M.bench = K.join();
  // 垃圾桶：两格，蓝、灰，圆顶
  for (const [x, c] of [[-.24, '#3f7fae'], [.24, '#6d767c']]) K.box(.42, .72, .42, x, .42, 0, c).box(.46, .07, .46, x, .83, 0, IRON).box(.24, .07, .02, x, .66, .212, '#22292e');
  K.box(.98, .08, .46, 0, .04, 0, STONE); M.bin = K.join();
  // 庭院灯：3.6 米，细杆、伞形灯帽、圆灯罩
  K.cyl(.17, .2, .16, 0, .08, 0, STONE, 10).cyl(.045, .065, 3.1, 0, 1.7, 0, IRON).cyl(.09, .06, .1, 0, 3.27, 0, IRON).cyl(.15, .11, .3, 0, 3.46, 0, '#fff3d6', 10, 1).cyl(.06, .33, .13, 0, 3.67, 0, IRON, 10);
  M.lamp = K.join();
  // 矮灯：石柱，顶下一圈光
  K.cyl(.085, .095, .46, 0, .23, 0, STONE).cyl(.075, .075, .1, 0, .51, 0, '#fff3d6', 8, .9).cyl(.1, .1, .05, 0, .585, 0, IRON); M.low = K.join();
  // 栏杆柱
  K.box(.17, .92, .17, 0, .46, 0, WHITE).box(.23, .07, .23, 0, .955, 0, WHITE).box(.21, .08, .21, 0, .04, 0, STONE); M.post = K.join();
  // 街上的：消防栓、配电箱、路牌杆、雨水口、井盖、共享单车
  K.cyl(.1, .12, .5, 0, .25, 0, '#c8372c').cyl(.13, .13, .05, 0, .52, 0, '#a92a21').add(new THREE.SphereGeometry(.1, 8, 4, 0, 6.3, 0, 1.57).translate(0, .545, 0), '#c8372c').add(new THREE.CylinderGeometry(.05, .05, .32, 8).rotateZ(Math.PI / 2).translate(0, .38, 0), '#e8e4da'); M.hydrant = K.join();
  K.box(1.1, .1, .5, 0, .05, 0, STONE).box(1, 1.15, .42, 0, .67, 0, '#a9bcae').box(1.06, .05, .48, 0, 1.27, 0, '#8fa495').box(.02, 1, .01, 0, .67, .214, '#7d9184').box(.2, .14, .01, -.25, .95, .214, '#f2c53d'); M.cabinet = K.join();
  K.box(.8, .03, .42, 0, 0, 0, '#3b4046'); for (let i = -4; i <= 4; i++) K.box(.035, .012, .34, i * .08, .018, 0, '#15181b'); M.drain = K.join();
  K.add(new THREE.CylinderGeometry(.36, .36, .03, 18), '#4a4f55').add(new THREE.CylinderGeometry(.28, .28, .036, 18), '#3d4248'); M.cover = K.join();
  for (const [n, c] of [['bikeA', '#2f8fe0'], ['bikeB', '#35b37a']]) {const W1 = .33, tube = (x, y, X, Y, r, col) => {const d = Math.hypot(X - x, Y - y); K.add(new THREE.CylinderGeometry(r, r, d, 5).rotateZ(Math.atan2(Y - y, X - x) - Math.PI / 2).translate((x + X) / 2, (y + Y) / 2, 0), col);};
    for (const x of [-.52, .52]) K.add(new THREE.TorusGeometry(W1, .03, 4, 14).translate(x, W1, 0), '#2b3036').cyl(.06, .06, .1, x, W1, 0, '#c9ced2', 6);
    tube(-.52, .33, -.2, .36, .022, c); tube(-.2, .36, -.3, .86, .025, c); tube(-.24, .6, .38, .72, .035, c); tube(-.2, .36, .38, .72, .03, c); tube(.52, .33, .36, .98, .024, c); K.box(.26, .06, .14, -.31, .89, 0, '#2b3036').box(.05, .04, .5, .34, 1, 0, '#2b3036').box(.26, .18, .3, .56, .86, 0, '#dfe4e7'); M[n] = K.join();}
  // 方树池：石框 + 土
  for (const [w, d, x, z] of [[1.3, .12, 0, .59], [1.3, .12, 0, -.59], [.12, 1.06, .59, 0], [.12, 1.06, -.59, 0]]) K.box(w, .12, d, x, .04, z, STONE); K.add(new THREE.PlaneGeometry(1.08, 1.08).rotateX(-Math.PI / 2).translate(0, .06, 0), SOIL); M.square = K.join();
  // 树池：一圈石边 + 土
  {const r = new THREE.RingGeometry(.98, 1.16, 18).rotateX(-Math.PI / 2).translate(0, .1, 0); K.add(r, STONE).add(new THREE.CylinderGeometry(1.16, 1.18, .2, 18, 1, true).translate(0, 0, 0), STONE).add(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2).translate(0, .06, 0), SOIL);} M.pit = K.join();
  return M;
}
// 找最近点的格子表：一条线上的点每 4 米一格登记，查的时候只看这一格。out = {d 距离, v 横向, u 纵向, i 第几个点}，太远返回 null
export function nearest(P, R) {
  const M = new Map(), K = (i, j) => i * 65536 + j, box = [1e9, 1e9, -1e9, -1e9], S = 4;
  P.forEach((p, n) => {box[0] = Math.min(box[0], p.x - R); box[1] = Math.min(box[1], p.z - R); box[2] = Math.max(box[2], p.x + R); box[3] = Math.max(box[3], p.z + R);
    for (let i = Math.floor((p.x - R) / S); i <= Math.floor((p.x + R) / S); i++) for (let j = Math.floor((p.z - R) / S); j <= Math.floor((p.z + R) / S); j++) {const k = K(i, j); let a = M.get(k); if (!a) M.set(k, a = []); a.push(n);}});
  return (x, z, out = {}) => {if (x < box[0] || z < box[1] || x > box[2] || z > box[3]) return null; const l = M.get(K(Math.floor(x / S), Math.floor(z / S))); if (!l) return null;
    let b = R * R, n = -1; for (const i of l) {const p = P[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) {b = d; n = i;}} if (n < 0) return null; const p = P[n]; out.d = Math.sqrt(b); out.i = n; out.u = p.u + (x - p.x) * p.nz - (z - p.z) * p.nx; out.v = (x - p.x) * p.nx + (z - p.z) * p.nz; return out;};
}
// 栏杆横杆：沿线拉一根方管，颜色写进顶点
export function rail(THREE, K, P, v, y0, r, h, color) {
  const acc = {pos: [], nrm: [], puv: [], part: [], ix: []};
  sweep(P, [[v - r, y0 + h, v - r, y0 + h + 2 * r, 0], [v - r, y0 + h + 2 * r, v + r, y0 + h + 2 * r, 0], [v + r, y0 + h + 2 * r, v + r, y0 + h, 0], [v + r, y0 + h, v - r, y0 + h, 0]], () => 0, acc);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(acc.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(acc.nrm, 3)); g.setIndex(acc.ix); K.add(g, color);
}

// ---------- 植物 ----------
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
// 一团叶簇：二十面体按方向推拉，边缘有起伏；法线按整棵树的形状偏一点，明暗整体
function clump(THREE, r, x, y, z, d, R, flat = .84, rough = .2) {
  const g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position, a = [R() * 6, R() * 6, R() * 6], v = new THREE.Vector3(); g.deleteAttribute('uv');
  for (let i = 0; i < p.count; i++) {v.fromBufferAttribute(p, i); const k = 1 + rough * (Math.sin(v.x * 3.7 + a[0]) * Math.sin(v.y * 4.1 + a[1]) + .6 * Math.sin(v.z * 5.3 + a[2])); p.setXYZ(i, v.x * r * k, v.y * r * k * (v.y < 0 ? flat * .72 : flat), v.z * r * k);}
  const n = g.attributes.normal; for (let i = 0; i < p.count; i++) {v.fromBufferAttribute(p, i).normalize(); n.setXYZ(i, v.x, v.y, v.z);}
  return g.translate(x, y, z);
}
// 树：4 团大的错开 + 外圈 5 团小的；约 600 面（现在近景树约 420 面的 1.5 倍以内）
export function crown(THREE, seed = 5) {
  const R = rng(seed), L = [[1.75, .15, 6.35, -.1, 1], [1.5, 1.5, 5.35, .45, 1], [1.55, -1.45, 5.5, .35, 1], [1.45, -.1, 5.2, -1.5, 1],
    [.95, 2.25, 4.75, -.75, 0], [.9, -2.15, 4.85, -.8, 0], [.95, .5, 4.75, 1.75, 0], [.85, 1.05, 7.15, .55, 0], [.8, -1.15, 6.95, -.75, 0]];
  const leaf = mergeGeometries(L.map(([r, x, y, z, d]) => clump(THREE, r, x, y, z, d, R, .82, d ? .17 : .1)));
  // 明暗写进顶点色：下暗上亮，团和团挨着的地方也压暗
  const p = leaf.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.min(1, Math.max(0, (y - 3.9) / 3.6)), rim = Math.min(1, Math.hypot(x, (y - 5.6) * .9, z) / 2.9), s = (.5 + .5 * k) * (.72 + .28 * rim); c[i * 3] = s; c[i * 3 + 1] = s; c[i * 3 + 2] = s;}
  leaf.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const limb = (x, y, z, X, Y, Z, r0, r1, n) => {const d = new THREE.Vector3(X - x, Y - y, Z - z), g = new THREE.CylinderGeometry(r1, r0, d.length(), n, 1, true); g.deleteAttribute('uv'); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((x + X) / 2, (y + Y) / 2, (z + Z) / 2);};
  const bark = mergeGeometries([limb(0, -.1, 0, .01, .45, 0, .46, .27, 8), limb(.01, .45, 0, .08, 3.1, -.03, .27, .19, 8), limb(.06, 2.7, -.02, -.05, 5.4, .05, .19, .09, 5), limb(.05, 2.7, 0, 1.4, 4.7, .35, .13, .06, 5), limb(.05, 2.9, 0, -1.35, 4.8, .3, .13, .06, 5)]);
  return {leaf, bark};
}
// 给树干上顶点色、glow，配 stuffMat({tree: true})
export function barkGeo(THREE, g, color) {g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new Float32Array(n * 3), C = new THREE.Color(color); for (let i = 0; i < n; i++) C.toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(n), 1)); return g;}
// 椰子树：细干略弯、一圈圈叶痕，树头 13 片羽状叶。干、叶一个网格，配 stuffMat({tree: true, two: true})
export function palm(THREE, seed = 7) {
  const R = rng(seed), pos = [], nrm = [], col = [], C = new THREE.Color(), V = (x, y, z) => new THREE.Vector3(x, y, z), tri = (a, b, c, n, k, kt = k) => {for (const [p, q] of [[a, k], [b, k], [c, kt]]) {pos.push(p.x, p.y, p.z); nrm.push(n.x, n.y, n.z); col.push(q.r, q.g, q.b);}};
  const H = 7.4, bend = t => .75 * t * t, N = 22, S = 8, ring = (t, r) => Array.from({length: S}, (_, k) => {const a = k / S * 6.2832; return V(bend(t) + Math.cos(a) * r, t * H, Math.sin(a) * r);}), dir = k => {const a = (k + .5) / S * 6.2832; return V(Math.cos(a), .1, Math.sin(a)).normalize();};
  const rad = t => .125 + .075 * Math.exp(-t * 9) - .035 * t, A = new THREE.Color('#a39a8b'), B = new THREE.Color('#7f7567');
  for (let i = 0; i < N; i++) {const t0 = i / N, t1 = (i + .8) / N, t2 = (i + 1) / N, a = ring(t0, rad(t0) * 1.05), b = ring(t1, rad(t1)), c = ring(t1, rad(t1) * .93), d = ring(t2, rad(t2) * .95);   // 每节收一下，留一道深色环纹
    for (let k = 0; k < S; k++) {const q = (k + 1) % S, n = dir(k); tri(a[k], b[k], b[q], n, A); tri(a[k], b[q], a[q], n, A); tri(c[k], d[k], d[q], n, B); tri(c[k], d[q], c[q], n, B);}}
  const top = V(bend(1), H, 0), g0 = new THREE.Color('#3f7a35'), g1 = new THREE.Color('#79a94a'), g2 = new THREE.Color('#8c9a52');
  for (let f = 0; f < 13; f++) {const a = f * 2.39996, up = f < 5 ? .95 : f < 9 ? .5 : .05, L = 2.7 + R() * .5, hx = Math.cos(a), hz = Math.sin(a), at = t => V(top.x + hx * L * (t - .1 * t * t), top.y + up * 1.5 * t - (1.25 + (1 - up) * .7) * t * t * 1.25, top.z + hz * L * (t - .1 * t * t)), side = V(-hz, 0, hx), M = 9;
    C.copy(f > 9 ? g2 : g0);
    for (let i = 0; i < M; i++) {const t = .1 + .88 * i / M, p = at(t), p2 = at(t + .085), l = .62 * Math.sin(Math.PI * Math.min(1, .2 + t * .82)) + .08, out = at(Math.min(1, t + .16)).sub(p).normalize();
      for (const s of [-1, 1]) {const e = p.clone().addScaledVector(side, s * l).addScaledVector(out, l * .55); e.y -= l * .42; tri(p, p2, e, V(side.x * s * .35, .93, side.z * s * .35).normalize(), C, g1);}}
    for (let i = 0; i < 5; i++) {const p = at(i / 5), q = at((i + 1) / 5), w = .035 * (1 - i / 6); tri(p.clone().addScaledVector(side, w), q, p.clone().addScaledVector(side, -w), V(0, 1, 0), g1);}}
  for (let k = 0; k < 5; k++) {const a = k * 1.2566, c = new THREE.SphereGeometry(.13, 6, 4).translate(top.x + Math.cos(a) * .2, top.y - .18, Math.sin(a) * .2).toNonIndexed(), P = c.attributes.position, Q = c.attributes.normal, K = new THREE.Color('#8a9a3f'); for (let i = 0; i < P.count; i++) {pos.push(P.getX(i), P.getY(i), P.getZ(i)); nrm.push(Q.getX(i), Q.getY(i), Q.getZ(i)); col.push(K.r, K.g, K.b);}}
  const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', F(pos, 3)); g.setAttribute('normal', F(nrm, 3)); g.setAttribute('color', F(col, 3)); g.setAttribute('glow', F(new Array(pos.length / 3).fill(0), 1)); return g;
}
export function shrubGeo(THREE, seed = 9) {
  const R = rng(seed), g = mergeGeometries([clump(THREE, .52, 0, .3, 0, 1, R, .78, .13), clump(THREE, .38, .42, .22, .14, 0, R, .8, .08), clump(THREE, .36, -.4, .2, -.1, 0, R, .8, .08)]);
  const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(.5 + .5 * Math.min(1, Math.max(0, p.getY(i) / .6)), i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
// 叶子材质：三档明暗 + 点缀的花。花只落在外侧、朝上的一面，一小簇一小簇；uBloom 是花色，w 是花的多少
export function leafMat(ctx, {color, bloom = null, top = 4.6} = {}) {
  const {THREE, U} = ctx, m = new THREE.MeshStandardMaterial({color, vertexColors: true, roughness: .85});
  const B = {value: new THREE.Vector4(...(bloom ? [...new THREE.Color(bloom[0]).toArray(), bloom[1]] : [0, 0, 0, 0]))}; m.userData.bloom = B;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, {uBloom: B, uNight: U.uNight, uSand: U.uSand, tLight: U.tLight, uLB: U.uLB});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL,vLN,vWL;').replace('#include <begin_vertex>', `#include <begin_vertex>
vL=position;vLN=normal;
#ifdef USE_INSTANCING
vL.xz+=fract(instanceMatrix[3].xz*.37)*9.;
vWL=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
#else
vWL=(modelMatrix*vec4(transformed,1.)).xyz;
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vL,vLN,vWL;uniform vec4 uBloom,uLB;uniform sampler2D tLight;uniform float uNight,uSand;
float lh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973)+.1);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
// 圆点格子：每格一朵，大小、位置错开。返回 (盖没盖住, 编号)
vec2 dots(vec3 p,float r){vec3 c=floor(p),f=fract(p);float best=9.,id=0.;
 for(int i=0;i<8;i++){vec3 o=vec3(i&1,(i>>1)&1,(i>>2)&1)+floor(f-.5);vec3 q=c+o;float h=lh(q);vec3 g=o+.5+.36*(vec3(lh(q+7.),lh(q+19.),lh(q+31.))*2.-1.)-f;float d=length(g)/(r*(.65+.7*h));if(d<best){best=d;id=h;}}
 float w=fwidth(best);return vec2(1.-smoothstep(1.-w,1.+w,best),id);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
${NEAR('vWL', '.8', '3.4')}
{float far=smoothstep(.1,.5,length(fwidth(vL)));
 vec2 a=dots(vL*2.1,.5),b=dots(vL*3.6+11.,.46);                         // 两层叶斑：亮的一层、暗的一层，边缘清楚
 float up=clamp(vLN.y*.5+.5,0.,1.);
 vec3 c=diffuseColor.rgb;
 c*=mix(1.,.74,b.x*(1.-far)*(1.-up*.5));
 c=mix(c,c*vec3(1.42,1.26,.96),a.x*smoothstep(.35,.8,up)*(.5+.5*a.y)*(1.-far*.6));
 if(uBloom.w>0.){float out_=smoothstep(.34,.66,up),ff=smoothstep(.008,.03,length(fwidth(vL)));   // 小花三四厘米，聚成拳头大的花簇；远了按占比混成一片
  vec2 k=dots(vL*5.6+23.,.5);float cl=k.x*step(1.-uBloom.w,k.y)*smoothstep(.3,.55,up+.35*lh(floor(vL*9.)));vec2 f=dots(vL*25.+5.,.46);
  float on=mix(f.x*step(.12,f.y),.62,ff)*cl*out_;on=mix(on,uBloom.w*out_*.3,far);
  c=mix(c,uBloom.rgb*mix(.74+.5*f.y,.97,ff),on);}
 diffuseColor.rgb=mix(c,vec3(.34,.5,.28),uSand*.6);}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(uNight*(vec3(.055,.081,.098)+1.5*texture2D(tLight,(vWL.xz-uLB.xy)/uLB.zw).rgb*(1.-.6*clamp(vLN.y,0.,1.)))+(1.-uNight)*vec3(.05,.07,.03));');
  };
  m.customProgramCacheKey = () => 'pathkit-leaf'; m.userData.noToy = true;
  return m;
}
// 绿篱：沿线拉一条，边缘有起伏。P 的取点越密越自然（0.5 米）
export function hedge(THREE, P, v, w, y, h, seed = 3) {
  const prof = [[-.5, 0], [-.54, .45], [-.42, .86], [-.14, 1.02], [.16, .99], [.43, .85], [.53, .42], [.5, 0]], pos = [], col = [], ix = [], n = prof.length;
  P.forEach((p, i) => {prof.forEach(([a, b], k) => {const j = Math.sin(p.u * 2.3 + k * 1.7 + seed) * Math.sin(p.u * 1.1 + k * 2.9), end = i === 0 || i === P.length - 1 ? .55 : 1, q = v + a * w * (1 + .16 * j) * end, x = p.x + p.nx * q, z = p.z + p.nz * q;
    pos.push(x, y(x, z) + b * h * (1 + .12 * Math.sin(p.u * 1.7 + k + seed)) * (end < 1 ? .72 : 1), z); const s = .48 + .52 * b; col.push(s, s, s);});
    if (i) for (let k = 0; k + 1 < n; k++) {const b = i * n + k; ix.push(b - n, b - n + 1, b, b - n + 1, b + 1, b);}});
  for (const b of [0, (P.length - 1) * n]) for (let k = 1; k + 1 < n; k++) b ? ix.push(b, b + k, b + k + 1) : ix.push(b, b + k + 1, b + k);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// 草丛：九片弯叶，单面三角，约 18 面；只在镜头附近画（uFar 以外缩到 0，不会突然冒出来）
export function tuftGeo(THREE, flower = false) {
  const R = rng(flower ? 77 : 31), pos = [], nrm = [], col = [], push = (p, c) => {pos.push(...p); nrm.push(0, 1, 0); col.push(c, c, c);};
  for (let k = 0; k < (flower ? 4 : 9); k++) {const a = k * 2.4 + R() * .7, r = .02 + R() * .07, h = .13 + R() * .13, w = .016 + R() * .012, l = .05 + R() * .08, cx = Math.cos(a), sz = Math.sin(a), X = cx * r, Z = sz * r, px = -sz * w, pz = cx * w, m = [X + cx * l * .4, h * .62, Z + sz * l * .4], t = [X + cx * l, h, Z + sz * l];
    push([X - px, -.02, Z - pz], .55); push([X + px, -.02, Z + pz], .55); push([m[0] + px * .8, m[1], m[2] + pz * .8], .9);
    push([X - px, -.02, Z - pz], .55); push([m[0] + px * .8, m[1], m[2] + pz * .8], .9); push(t, 1.15);}
  const g = new THREE.BufferGeometry(), head = [];
  if (flower) for (let k = 0; k < 3; k++) {const a = k * 2.1 + .4, x = Math.cos(a) * .085, z = Math.sin(a) * .085, y = .2 + k * .035, r = .04; for (let q = 0; q < 5; q++) {const b = q * 1.2566, c = b + 1.2566; for (const [X, Z, Y] of [[0, 0, .012], [Math.cos(c) * r, Math.sin(c) * r, 0], [Math.cos(b) * r, Math.sin(b) * r, 0]]) {pos.push(x + X, y + Y, z + Z); nrm.push(0, 1, 0); col.push(2, 2, 2);}}}
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
export function tuftMat(ctx, far = 34) {
  const {THREE, U} = ctx, m = new THREE.MeshStandardMaterial({color: '#ffffff', vertexColors: true, roughness: .95, side: THREE.DoubleSide});
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, {uNight: U.uNight, uTime: U.uTime, tLight: U.tLight, uLB: U.uLB});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;varying vec2 vXZ;varying float vHead;')
      .replace('#include <color_vertex>', `vHead=step(1.5,color.r);vColor=mix(vec3(.15,.42,.06)*color.r,vec3(1.),vHead);
#ifdef USE_INSTANCING_COLOR
 vColor*=mix(vec3(instanceColor.g),instanceColor,vHead);
#endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
 vec3 wq=(modelMatrix*instanceMatrix[3]).xyz;vXZ=wq.xz;
 transformed*=1.-smoothstep(${(far * .62).toFixed(1)},${far.toFixed(1)},length(wq-cameraPosition));
 transformed.xz+=vec2(.022,.013)*sin(uTime*1.7+wq.x*.8+wq.z*.6)*smoothstep(.04,.25,position.y);
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;uniform sampler2D tLight;uniform vec4 uLB;varying vec2 vXZ;varying float vHead;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')   // 草叶两面都按朝上受光，和草地一个亮度
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uNight*(.05+2.*texture2D(tLight,(vXZ-uLB.xy)/uLB.zw).rgb);');
  };
  m.customProgramCacheKey = () => 'pathkit-tuft' + far; m.userData.noToy = true;
  return m;
}

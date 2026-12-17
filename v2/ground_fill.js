// 全图灰地面（地编 2026-12-18，任务书 docs/任务书_1218_全图灰地面.md 第一节）
// 原来路、人行道、步道、绿地、水、楼都没盖到的地方画一层默认灰。现在离线分好类（tools/v2/ground_class.py）：
//   草：data/g/块.json 里的多边形，画进地块贴图的绿地通道，一直铺到路缘脚下；没存的就是铺装：浅色石板，错缝
// 不加网格、不加绘制次数，多读一个小文件。算过的地块才换，没算的照旧。?oldground 看原来的
const BLK = 4, CH = 256;
export async function groundFill() {
  if (/[?&]oldground\b/.test(location.search)) return null;
  const L = await fetch('data/g/index.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).catch(() => null); if (!L) return null;
  const have = new Set(L), file = new Map(), done = new Set();
  return {done,
    async load(i, j) {                                                       // 地块加载时一起读；返回 {g 草的多边形, t 楼间补的树}，没算过返回 null
      const k = Math.floor(i / BLK) + '_' + Math.floor(j / BLK); if (!have.has(k)) return null;
      if (!file.has(k)) file.set(k, fetch(`data/g/${k}.json`, {cache: 'no-cache'}).then(r => r.ok ? r.json() : {}).catch(() => ({})));
      const q = (await file.get(k))[i + '_' + j]; if (!q) return null; done.add(i + '_' + j);
      const x0 = i * CH, z0 = j * CH, pts = r => {const o = []; for (let n = 0; n < r.length; n += 2) o.push([x0 + r[n] / 10, z0 + r[n + 1] / 10]); return o;}, t = [];
      for (let n = 0; n < q.t.length; n += 4) t.push([x0 + q.t[n] / 10, z0 + q.t[n + 1] / 10, q.t[n + 2], q.t[n + 3] / 100]);
      return {g: q.g.map(p => p.map(pts)), t};
    },
    // 地面着色器：接在 path_kit.js edgeShader 后面（借它的收边、石板花纹、夜里的中性灯色）
    shader(s, i, j, n) {
      let k = 0; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (done.has((i + a) + '_' + (j + b))) k++;
      if (!k) return; s.uniforms.uGnd.value = 1;
    },
  };
}
// 铺装和收边的那几句（没分类的地块 uGnd = 0，结果和原来一样）
export function groundGLSL(s) {
  s.uniforms.uGnd = {value: 0};
  const rep = (a, b) => {if (!s.fragmentShader.includes(a)) throw Error('groundGLSL：地面着色器里找不到「' + a.slice(0, 40) + '」'); s.fragmentShader = s.fragmentShader.replace(a, b);};
  rep('vec3 c=mix(base,green,max(hill,0.));', `if(uGnd>.5){vec2 f=fwidth(p);float t=smoothstep(.25,.9,max(f.x,f.y)),r=floor(p.y/.6),o=mod(r,2.)*.5,h=pkH(vec2(floor((p.x+o)/1.),r));
  vec3 g=mix(vec3(.545,.525,.48),vec3(.50,.495,.475),smoothstep(.35,.65,broad))*mix(.93+.13*h,1.,t);g=mix(g,g*vec3(.86,.87,.9),step(.86,h)*(1.-t));
  base=g*(1.-.3*max(pkJ(p.y,.6,.012,f.y),pkJ(p.x+o,1.,.012,f.x)));}
 vec3 c=mix(base,green,max(hill,0.));`);
  // 路缘：机动车道、步道挨着草或铺装的那条边压一道浅色石边；草和铺装之间也有一道
  rep('c=mix(c,as,a);', `c=mix(c,as,a);
 if(uGnd>.5){vec3 w=fwidth(gO1);float w2=fwidth(gO2),e=1.-smoothstep(.06,.4,gO1.g);
  float k=pkB(gO1.r,w.r)*e;k=max(k,pkB(gO2,w2)*e*(1.-a));k=max(k,pkB(gO1.b,w.b)*(1.-a)*(1.-fo)*(1.-sw)*(1.-max(hill,0.)));
  c=mix(c,vec3(.63,.61,.565),k*.9);}`);
}

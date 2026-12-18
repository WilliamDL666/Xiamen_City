// 玩具风统一处理（宣传图）：地标、街具、灯具……场景里写实做法的材质，一律往「哑光软塑料 + 糖果色」靠
// - 纯色材质：颜色饱和度提一点、往中亮度靠；金属感去掉；粗糙度统一偏哑
// - 带贴图的：取贴图模糊一层（mip 偏移）再提饱和——大形状和颜色留着，砖缝、污渍、水渍这些写实细节抹平；凹凸贴图去掉
// - 玻璃（低粗糙、偏金属）：浅天蓝、少反光
// 不碰：城市楼群/地形/水/行人这些自定义着色器的材质，玩具模型本身（userData.toy），透明文字牌，车流
export function makeToyfy(THREE) {
  const done = new WeakSet();
  const baseKey = THREE.MeshStandardMaterial.prototype.customProgramCacheKey, baseOBC = THREE.Material.prototype.onBeforeCompile;
  const hsl = {h: 0, s: 0, l: 0};
  const glassCol = new THREE.Color('#9ccff0');
  function one(m) {
    if (!m || done.has(m)) return; done.add(m);
    if (!m.isMeshStandardMaterial || m.userData.toy || m.userData.water || m.userData.noToy || m.userData.layer !== undefined) return;
    if (m.customProgramCacheKey !== baseKey || m.onBeforeCompile !== baseOBC) return;      // 已经有自己的着色器改动
    if (m.transparent && m.map) return;                                                              // 文字牌、贴花
    const glass = m.metalness > .3 && m.roughness < .35;
    if (glass) {m.color.lerp(glassCol, .65); m.metalness = .08; m.roughness = .22; m.envMapIntensity = .7;}
    else {
      m.color.getHSL(hsl);
      if (hsl.s > .08) m.color.setHSL(hsl.h, Math.min(1, hsl.s * 1.18 + .05), hsl.l + (.6 - hsl.l) * .28);
      else m.color.setHSL(hsl.h, hsl.s, hsl.l + (.82 - hsl.l) * .25);                               // 白、灰：提亮一点
      m.metalness = Math.min(m.metalness, .12); m.roughness = Math.max(m.roughness, .5);
    }
    if (m.normalMap) {m.normalMap = null; m.needsUpdate = true;}
    if (m.roughnessMap) {m.roughnessMap = null; m.needsUpdate = true;}
    if (m.map && !m.alphaTest) {
      m.onBeforeCompile = s => {
        s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
  vec4 sampledDiffuseColor = mix(texture2D(map, vMapUv), texture2D(map, vMapUv, 2.6), .7);
  { float L = dot(sampledDiffuseColor.rgb, vec3(.299, .587, .114)); sampledDiffuseColor.rgb = clamp(mix(vec3(L), sampledDiffuseColor.rgb, 1.3) * 1.06, 0., 1.); }
#ifdef TOY_DESAT
  { float Ld = dot(sampledDiffuseColor.rgb, vec3(.299, .587, .114)); sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, vec3(Ld) * vec3(1.04, 1.0, .93), TOY_DESAT); }   // 骑楼：贴图自带的粉、黄压成米白石材
#endif
#ifdef TOY_WIN
  float toyWinK = 0.;
  { // 老房子、骑楼、厦大楼：贴图里又暗又没颜色的地方是深色玻璃 → 换成浅天蓝玻璃（上浅下深一点），带颜色的深色（木门、红砖）不动
    vec3 cc = sampledDiffuseColor.rgb; float mx = max(cc.r, max(cc.g, cc.b)), mn = min(cc.r, min(cc.g, cc.b)), L2 = dot(cc, vec3(.299, .587, .114)), sat = (mx - mn) / max(mx, .001);
    float warm = step(max(cc.g, cc.b) * 1.08, cc.r);                       // 偏红棕的（砖、木门、瓦）不算玻璃
    float k = (1. - smoothstep(.16, .32, L2)) * (1. - warm);
#ifdef TOY_ROOF
    // 指定了屋面颜色的楼（建南大会堂：深色琉璃瓦）：朝上的面上的深色是瓦，不是玻璃
    float roofK = smoothstep(.3, .55, dot(normalize(vNormal), normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz))) * (1. - smoothstep(.2, .45, L2));
    cc = mix(cc, TOY_ROOF * (.8 + L2 * 1.2), roofK); k *= 1. - roofK;
#endif
    vec3 glass = mix(vec3(.50, .74, .92), vec3(.78, .9, .98), fract(vMapUv.y * 6.) * .0 + .5 + .5 * (1. - smoothstep(.0, .2, L2)) * .0);
    sampledDiffuseColor.rgb = mix(cc, glass, k); toyWinK = k;
    float dw = (1. - smoothstep(.12, .34, L2)) * warm;                    // 偏暖的深色块（楼顶沥青、深褐）提亮成浅暖灰，不要一块块黑的
    sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, vec3(.86, .8, .74), dw * .8);
  }
#endif
  diffuseColor *= sampledDiffuseColor;
#endif`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#if defined(TOY_WIN) && defined(USE_MAP)
  totalEmissiveRadiance += vec3(1., .78, .45) * toyWinK * min(1., length(emissive) * 4.) * 1.6;   // 夜里（材质亮起来时）窗户发暖黄灯光
#endif`);
      };
      if (m.userData.toyWin) m.defines = Object.assign(m.defines || {}, {TOY_WIN: ''});
      if (m.userData.desat) m.defines = Object.assign(m.defines || {}, {TOY_DESAT: m.userData.desat.toFixed(2)});
      if (m.userData.roofCol) {const c = new THREE.Color(m.userData.roofCol); m.defines = Object.assign(m.defines || {}, {TOY_ROOF: `vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)})`});}
      m.customProgramCacheKey = () => (m.userData.toyWin ? 'toyfy-win' : 'toyfy') + (m.userData.roofCol || '') + (m.userData.desat ? 'd' + m.userData.desat : '');
      m.needsUpdate = true;
    }
  }
  function apply(root) {root.traverse(o => {if (!o.material || o.isSprite) return; for (const m of [].concat(o.material)) one(m);});}
  // 地编 12-18（总策划：逻辑降频）：不再每 2 秒把整个场景走一遍。场景里谁加了东西（add），就记下它所在的顶层那一组，下次只走这些；
  // 换材质不经过 add，所以每 20 秒还是整场走一遍兜底。?oldtoyfy 退回每 2 秒整场
  const dirty = new Set(); let full = 0, scn = null;
  const O3 = THREE.Object3D.prototype, add0 = O3.add;
  if (!O3.__toyAdd) {O3.__toyAdd = true; O3.add = function (...a) {const r = add0.apply(this, a); if (scn) {if (this === scn) for (const o of a) dirty.add(o); else {let p = this; while (p.parent && p.parent !== scn) p = p.parent; if (p.parent === scn) dirty.add(p);}} return r;};}
  function tick(scene, dt) {   // 每 2 秒叫一次
    if (/[?&]oldtoyfy\b/.test(location.search)) return apply(scene);
    scn = scene; if ((full -= dt) <= 0) {full = 20; dirty.clear(); return apply(scene);}
    for (const o of dirty) if (o.parent) apply(o); dirty.clear();
  }
  return {apply, one, done, tick};
}

// 夜间室内补光：复用已有半球环境光，不增加点光源、阴影贴图或绘制通道。
// 地编 12-11 白天室内暖白（总策划派活：「白天室内整体偏蓝，莲坂、金尚房子里都这样」）：白天的环境图是蓝天渐变（#8fb6dc → #7a7f8e）、
//   半球光天空色 #e2f1ff，室内的墙、地板全靠这两样打亮，就整片发蓝。人在室内（地铁除外，地铁有自己的固定灯光）时：
//   环境图换成暖白灰（#e4dacb），半球光天空色、地面色换成暖白（#fff2e2 / #cdbfa8），亮度不变；黄昏按 night 渐弱，夜里不管（夜里还是原来那套）。
//   出门恢复当前时段的原样，室外颜色不变。?olddaylight 看原来的样子。
const control = ctx => ctx.roomLightingUniform || (ctx.roomLightingUniform = {value: /[?&]oldindoorlight(?:&|$)/.test(location.search) ? 0 : 1});

export function makeInteriorLight(ctx) {
  const {scene, THREE: T} = ctx, enabled = control(ctx); let hemi = null, saved = null, room = null, strength = 0;
  const dayOn = !/[?&]olddaylight\b/.test(location.search); let envDay = null, envSaved = null, dayK = 0;
  const DAYC = new T.Color('#fff2e2'), DAYG = new T.Color('#cdbfa8');
  const envWarm = () => {if (!envDay) {const pm = new T.PMREMGenerator(ctx.renderer), s2 = new T.Scene(); s2.background = new T.Color('#e4dacb'); envDay = pm.fromScene(s2).texture; pm.dispose();} return envDay;};
  const envRestore = () => {if (envSaved && scene.environment === envDay) scene.environment = envSaved; envSaved = null;};
  const restore = () => {envRestore(); dayK = 0; if (!saved || !hemi) return; hemi.intensity = saved.intensity; hemi.color.copy(saved.color); hemi.groundColor.copy(saved.ground); saved = null; strength = 0;};
  const update = key => {room = key; const n = ctx.U.uNight.value, scn = key === 'penthouse' ? ctx.penthouse?.state().scn : null;
    // 地铁已有固定暖白方案；影院和夜灯场景继续按玩家选择保留较暗氛围。
    const weight = scn === '影院' ? .08 : scn === '夜灯' ? .28 : scn === '晚宴' ? .8 : 1;
    const a = enabled.value && key && key !== 'metro' && key !== 'home' ? T.MathUtils.smoothstep(n, .45, 1) * weight : 0;   // 新房子（home_flat）夜里的灯由它自己管
    const d = dayOn && key && key !== 'metro' ? 1 - T.MathUtils.smoothstep(n, 0, .6) : 0;   // 白天室内暖白的权重
    if (!a && !d) {restore(); return;} if (!hemi) scene.traverse(o => {if (o.isHemisphereLight && !hemi) hemi = o;}); if (!hemi) return;
    if (!saved) saved = {intensity: hemi.intensity, color: hemi.color.clone(), ground: hemi.groundColor.clone()};
    hemi.intensity = T.MathUtils.lerp(saved.intensity, 1.65, a); hemi.color.copy(saved.color).lerp(new T.Color('#fff1dc'), a); hemi.groundColor.copy(saved.ground).lerp(new T.Color('#c4ae8c'), a); strength = a;
    if (d) {hemi.color.lerp(DAYC, d); hemi.groundColor.lerp(DAYG, d);} dayK = d;
    if (d > .5) {if (scene.environment !== envWarm()) {envSaved = scene.environment; scene.environment = envDay;}} else envRestore();
  };
  // setTod 已经重置了室外光；重新保存新时段，防止离开室内时恢复成上一时段。
  ctx.onTod.push(() => {saved = null; strength = 0; envSaved = null; update(room);});   // setTod 已经换了新的环境图：这里重新记
  return {update, restore, setEnabled: yes => {enabled.value = yes ? 1 : 0; ctx.penthouse?.refreshLighting(); update(room);}, state: () => ({enabled: !!enabled.value, room, strength, day: dayK, intensity: hemi?.intensity ?? null})};
}

// 仅在帝景苑原有玻璃表面中选择部分窗格透出暖光，保留窗框与未开灯的房间。
export function addWarmWindows(ctx, root) {
  const enabled = control(ctx), done = new Set();
  root.traverse(o => {if (!o.isMesh) return; for (const m of [].concat(o.material)) {if (!/^dj_(glass|pod_glass|ph_glass)$/.test(m.name) || done.has(m) || m.userData.roomWindows) continue; done.add(m); m.userData.roomWindows = true;
    const before = m.onBeforeCompile, cache = m.customProgramCacheKey.bind(m);
    m.onBeforeCompile = shader => {before.call(m, shader); shader.uniforms.uRoomLight = enabled; shader.uniforms.uRoomNight = ctx.U.uNight;
      shader.vertexShader = 'varying vec3 vRoomPos; varying vec3 vRoomNormal;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoomPos = position; vRoomNormal = normal;');
      shader.fragmentShader = 'uniform float uRoomLight; uniform float uRoomNight; varying vec3 vRoomPos; varying vec3 vRoomNormal;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float faceU = abs(vRoomNormal.x) > .5 ? vRoomPos.z : vRoomPos.x;
        vec2 cell = vec2((faceU + 100.) / 2.6, (vRoomPos.y - 14.) / 3.6);
        vec2 f = fract(cell); float occupied = step(.36, fract(sin(dot(floor(cell), vec2(17.13, 91.7))) * 43758.5453));
        float inset = smoothstep(.06,.14,f.x) * (1.-smoothstep(.86,.94,f.x)) * smoothstep(.12,.2,f.y) * (1.-smoothstep(.8,.88,f.y));
        totalEmissiveRadiance += vec3(1., .63, .28) * occupied * inset * uRoomLight * smoothstep(.45,1.,uRoomNight) * 1.15;
      `);};
    m.customProgramCacheKey = () => cache() + '|warm-room-windows'; m.needsUpdate = true;
  }});
}

// 夜间室内补光：复用已有半球环境光，不增加点光源、阴影贴图或绘制通道。
const control = ctx => ctx.roomLightingUniform || (ctx.roomLightingUniform = {value: /[?&]oldindoorlight(?:&|$)/.test(location.search) ? 0 : 1});

export function makeInteriorLight(ctx) {
  const {scene, THREE: T} = ctx, enabled = control(ctx); let hemi = null, saved = null, room = null, strength = 0;
  const restore = () => {if (!saved || !hemi) return; hemi.intensity = saved.intensity; hemi.color.copy(saved.color); hemi.groundColor.copy(saved.ground); saved = null; strength = 0;};
  const update = key => {room = key; const n = ctx.U.uNight.value, scn = key === 'penthouse' ? ctx.penthouse?.state().scn : null;
    // 地铁已有固定暖白方案；影院和夜灯场景继续按玩家选择保留较暗氛围。
    const weight = scn === '影院' ? .08 : scn === '夜灯' ? .28 : scn === '晚宴' ? .8 : 1;
    const a = enabled.value && key && key !== 'metro' ? T.MathUtils.smoothstep(n, .45, 1) * weight : 0;
    if (!a) {restore(); return;} if (!hemi) scene.traverse(o => {if (o.isHemisphereLight && !hemi) hemi = o;}); if (!hemi) return;
    if (!saved) saved = {intensity: hemi.intensity, color: hemi.color.clone(), ground: hemi.groundColor.clone()};
    hemi.intensity = T.MathUtils.lerp(saved.intensity, 1.65, a); hemi.color.copy(saved.color).lerp(new T.Color('#fff1dc'), a); hemi.groundColor.copy(saved.ground).lerp(new T.Color('#c4ae8c'), a); strength = a;
  };
  // setTod 已经重置了室外光；重新保存新时段，防止离开室内时恢复成上一时段。
  ctx.onTod.push(() => {saved = null; strength = 0; update(room);});
  return {update, restore, setEnabled: yes => {enabled.value = yes ? 1 : 0; ctx.penthouse?.refreshLighting(); update(room);}, state: () => ({enabled: !!enabled.value, room, strength, intensity: hemi?.intensity ?? null})};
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

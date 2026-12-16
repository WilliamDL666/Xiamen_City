// 同步操控球员的脚步，沿用城市实录和人物音量。素材来源见 assets/media/field/来源.md。
export function matchAudio(ctx) {
  let player = null, foot = 0, sample = 0, strike = 0, last = -Infinity;
  function step(m) {
    const p = m.selected;
    if (!p || p.red || p.dive || p.jump || m.end || m.restart || m.celebration) {
      player = null;
      return;
    }
    // 传球会立即切换到接球队员，支撑脚仍属于上一位球员。
    const plant = player && player.strike > strike && player.action !== 'throw' && player.action !== 'tackle';
    // 与 football_players 的摆腿相位一致，每半周落地一次。
    const phase = Math.floor(p.run * 0.82 / Math.PI);
    const speed = Math.hypot(p.vx, p.vz);
    const stride = player === p && phase !== foot && speed > 1.2 && !p.strike;
    player = p;
    foot = phase;
    strike = p.strike;
    if ((!plant && !stride) || m.time - last < 0.2 || !ctx.fieldAudio?.live?.()) return;
    last = m.time;
    ctx.fieldAudio.shot(plant || ++sample % 2 ? 'step1' : 'step2', plant ? 0.23 : speed > 5 ? 0.18 : 0.11);
  }
  return { step };
}

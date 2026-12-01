// 检查：坐地铁到跨海段，在车厢里按位置拍窗外、量帧时间（地编 跨海段布景，2026-11-30）
// 用法：游戏页面开着（__v2、ctx.metroRide 已加载），fetch 这个文件 eval；之后：
//   await CS.board()                     —— 让 0 号车停在吕厝（北行、门开着），人放进 3 号车厢，再把时刻表拨到刚进跨海段
//   await CS.at(lz, yawOff, pitch, side, snapName)  —— 车开到布景 z = lz（隧道口 −120、集美学村站 LST），人站在车厢横向 side 米处（+ 左手），朝 车头方向 + yawOff 看
//   CS.perf()                            —— 当前画面：draw call、三角形、8 帧平均 GPU+CPU 时间（毫秒）
window.CS = (() => {
  const v = __v2, MR = v.ctx.metroRide, wait = ms => new Promise(r => setTimeout(r, ms));
  const sg = () => MR.SEG.find(s => s.stage && s.k === 'run' && s.dir === 'N');
  const dw = () => MR.SEG.find(s => s.stage && s.k === 'dwell');
  async function board() {
    const st = v.ctx.metro.stations[7]; await v.ctx.seaStage.load(); v.view(st.x, st.z, 120); await wait(3000);
    MR.arriveIn(7, 'N', -8); const o = MR.trainAt(0).cars[2]; v.walk(o.x, o.z, 0, 0); v.P.x = o.x; v.P.z = o.z; v.P.y = o.y; v.step(.016, 4); await wait(800);
    MR.T = sg().t0 - 3; v.step(.016, 1); MR.T = sg().t0 + .5; v.step(.016, 1); v.step(.016, 1); await wait(1500);
    return MR.state();
  }
  async function moveT(target) {const T0 = MR.T; for (let k = 1; k <= 8; k++) {MR.T = T0 + (target - T0) * k / 8; v.step(.016, 1);}}
  async function at(lz, yawOff = 0, pitch = -.04, side = 0, name, along = 0) {
    let target;
    if (lz === 'station') target = dw().t0 + 6;
    else {const S = sg(); let lo = S.t0, hi = S.t0 + S.dur - .01; const T0 = MR.T; for (let i = 0; i < 40; i++) {const m = (lo + hi) / 2; MR.T = m; if (MR.trainAt(0).s < lz + 300) lo = m; else hi = m;} MR.T = T0; target = lo;}
    await moveT(target);
    const t = MR.trainAt(0), o = t.cars[2], P = v.P; P.x = o.x + Math.cos(o.h) * side + Math.sin(o.h) * along; P.z = o.z - Math.sin(o.h) * side + Math.cos(o.h) * along; P.y = o.y; P.yaw = o.h + yawOff; P.pitch = pitch; v.step(.016, 2);
    await wait(2500); v.step(.016, 1); if (name) await v.snap(name);
    const s = MR.state(), [lx, lz2] = [(P.x - o.x) * Math.cos(o.h) - (P.z - o.z) * Math.sin(o.h), (P.x - o.x) * Math.sin(o.h) + (P.z - o.z) * Math.cos(o.h)]; return {lz: +(t.s - 300).toFixed(1), stage: s.seg && s.seg.stage, aboard: s.aboard, inCar: [+lx.toFixed(2), +lz2.toFixed(2)]};
  }
  function perf() {const R = v.ctx.renderer, Sc = v.ctx.scene, gl = R.getContext(); R.info.autoReset = false; R.info.reset(); R.render(Sc, v.camera); gl.finish(); const calls = R.info.render.calls, tris = R.info.render.triangles; R.info.autoReset = true;
    const a = performance.now(); for (let i = 0; i < 8; i++) R.render(Sc, v.camera); gl.finish(); return {calls, tris, ms: +((performance.now() - a) / 8).toFixed(2)};}
  return {board, at, perf};
})();

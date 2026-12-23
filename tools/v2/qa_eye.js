// 人眼高度截图的小工具（地编 2026-12-23）：页面里 await import('/tools/v2/qa_eye.js?c=' + Date.now()) 之后用 window.__e2 / LB / PLM / __tod / __ui。
// 步行模式下把小人藏起来，相机钉在小人位置 + 1.65 米（飞行模式最低只能到 4 米左右，不是人眼）。
const v = window.__v2, T = v.ctx.THREE;
window.__ui = on => {let st = document.getElementById('__hideui'); if (!st) {st = document.createElement('style'); st.id = '__hideui'; document.head.appendChild(st);}
  st.textContent = on ? '' : '.panel,#bar,.xprompt,#hud,#mini,#toast,#stCard,#gprompt{visibility:hidden!important}';};
window.__tod = t => {const b = [...document.querySelectorAll('button')].find(b => b.innerText.trim() === t); if (b) b.click(); return !!b;};
// 湖里万达外壳的 Blender 坐标 → 世界坐标（tools/v2/mall_wanda_shell.py 同一套）
const F = -2.77, C = Math.cos(F), S = Math.sin(F), pl = (x, z) => (a, d) => [x + a * C + d * S, z - a * S + d * C], O0 = pl(8363.9, -7118.9)(-1, -2.8);
window.LB = (bx, by) => pl(O0[0], O0[1])(bx, -by);
// 宝龙一城南门坐标系：u 沿门面，v 往门外
const PD = [7960.1, -4989.3], PC = [7953, -5034], n = Math.hypot(PD[0] - PC[0], PD[1] - PC[1]), PF = [(PD[0] - PC[0]) / n, (PD[1] - PC[1]) / n], PT = [-PF[1], PF[0]];
window.PLM = (u, w) => [PD[0] + PT[0] * u + PF[0] * w, PD[1] + PT[1] * u + PF[1] * w];
// 中华城外壳的 Blender 局部坐标 → 世界（xmmarks.js 的 zhonghua：中心 (-1195.6, -1310.3)，face −0.8488）
{const f = -0.8488, c = Math.cos(f), s = Math.sin(f); window.ZB = (bx, by) => [-1195.6 + bx * c + (-by) * s, -1310.3 - bx * s + (-by) * c];}
// 高处看：相机放在 p（世界 x, z）高 h，看 t（世界 x, z）高 th
window.__hi = async (p, h, t, th = 0, w = 2500) => {window.__eyeOn = false; v.setMode?.('fly'); await new Promise(r => setTimeout(r, 400));
  const k = () => {v.camera.position.set(p[0], h, p[1]); v.camera.lookAt(t[0], th, t[1]);}; window.__hiK = k; if (!window.__hiHook) {window.__hiHook = 1; v.ctx.onFrame.push(() => window.__hiK && !window.__eyeOn && window.__hiK());}
  await new Promise(r => setTimeout(r, w)); return 'ok';};
window.__hideMe = () => {v.ctx.scene.getObjectByName('playerAvatar')?.traverse(o => o.layers.mask = 0);};
window.__eyeOn = true; window.__pitch = 0;
if (!window.__eyeHook) {window.__eyeHook = () => {if (!window.__eyeOn) return; const a = v.ctx.scene.getObjectByName('playerAvatar'); if (!a) return;
  const d = v.camera.getWorldDirection(new T.Vector3()); d.y = 0; d.normalize();
  const P = v.P; d.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); v.camera.position.set(P.x, P.y + 1.65, P.z); v.camera.lookAt(P.x + d.x * 10, P.y + 1.65 + window.__pitch * 10, P.z + d.z * 10);}   // 室内是第一人称，小人不跟着走，所以认玩家坐标和朝向;
  v.ctx.onFrame.push(window.__eyeHook);}
window.__e2 = async (c, t, w = 3000, pitch = 0) => {window.__eyeOn = true; window.__pitch = pitch; v.walkAt(c[0], c[1], Math.atan2(t[0] - c[0], t[1] - c[1]));
  await new Promise(r => setTimeout(r, w)); window.__hideMe(); v.camera.position.x += .0001; await new Promise(r => setTimeout(r, 800)); return 'ok';};
export default true;

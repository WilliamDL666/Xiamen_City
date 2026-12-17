// 远处合并的楼（v2/far_merge.js）：合并前后各画一张比像素（地编 2026-12-17）。qa*.localhost 的游戏页里：
// const F = await import('/tools/v2/qa_far_merge.js'); await F.build(); await F.run('day'); await F.run('night') → window.FM
const nap = ms => new Promise(r => setTimeout(r, ms));
export async function build() {const v = window.__v2, C = v.ctx; v.walk(2865, 1607, 55, 0); for (let i = 0; i < 400 && Object.values(C.farMerge).some(m => !m.ready); i++) {v.step(1 / 10, 5); if (i % 10 === 0) await nap(1);} return Object.values(C.farMerge).map(m => [m.name, m.ready, m.G.children.length, m.done.size].join(' '));}
export async function run(tod = 'day', dirs = 6, only) {
  const v = window.__v2, C = v.ctx, R = C.renderer, gl = R.getContext(), cam = C.camera, out = window.FM = [], w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, N = w * h * 4, A = new Uint8Array(N), B = new Uint8Array(N), D = new Uint8Array(N);
  const sh = q => {R.info.reset(); v.draw(); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, q); return R.info.render.calls;}, df = (p, q, k) => Math.abs(p[k] - q[k]) + Math.abs(p[k + 1] - q[k + 1]) + Math.abs(p[k + 2] - q[k + 2]);
  const src = C.renderSkip.src, s0 = [...src]; v.setTod(tod); R.info.autoReset = false;
  for (const [id, M] of Object.entries(C.farMerge)) {if (only && only !== id) continue; const b = M.box, c = b.getCenter(new C.THREE.Vector3()), hx = (b.max.x - b.min.x) / 2, hz = (b.max.z - b.min.z) / 2, near = id === 'xmu' ? 610 : 165;
    for (let i = 0; i < dirs; i++) {const a = i / dirs * Math.PI * 2 + .2, q = (i % 2 ? 2.2 : 1) * near, x = c.x + Math.sin(a) * (hx + q), z = c.z + Math.cos(a) * (hz + q); if (!i) {v.walk(x, z, 0, 0); v.step(1 / 20, 30);}
      cam.position.set(x, Math.max(C.ground(x, z), 0) + (i % 3 ? 3 : 60), z); cam.lookAt(c.x, c.y, c.z); cam.updateMatrixWorld(true); C.farCull?.off(); for (const m of Object.values(C.farMerge)) m.G.visible = false; src.length = 0;
      const d0 = sh(A); M.G.visible = true; src.push(() => M.done); const d1 = sh(B); M.G.visible = false; src.length = 0; sh(D); let n = 0, big = 0; for (let k = 0; k < N; k += 4) {if (df(A, D, k) > 3) continue; const e = df(A, B, k); if (e > 9) n++; if (e > 60) big++;}
      out.push([id, tod, i % 2 ? '远' : '近', i % 3 ? '平' : '高', '差', n, '明显', big, '画', d0, d1].join(' ')); await nap(1);}}
  src.length = 0; src.push(...s0); R.info.autoReset = true; return out;
}

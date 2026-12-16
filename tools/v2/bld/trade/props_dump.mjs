// 数三角面、查脚底和尺寸，并把几何体导成二进制给 props_preview.py 画预览（不用开浏览器）
// 用法：node tools/v2/bld/trade/props_dump.mjs <three.module.js 路径> <输出目录>
import fs from 'node:fs'; import path from 'node:path'; import {pathToFileURL} from 'node:url';
const [three, out] = process.argv.slice(2); const T = await import(pathToFileURL(path.resolve(three)));
const src = fs.readFileSync('v2/trade_props.js', 'utf8'); const M = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
let bad = 0;
for (const k of M.TRADE_KINDS) {
  const g = M.makeTradeProps(T, k), b = new T.Box3().setFromObject(g), a = []; let nan = 0, flip = 0, meshes = 0;
  g.updateMatrixWorld(true); g.traverse(o => {if (!o.isMesh) return; meshes++; const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = q.attributes.position, N = q.attributes.normal, C = q.attributes.color, v = new T.Vector3(), n = new T.Vector3(), c = new T.Color();
    for (let i = 0; i < P.count; i++) {v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(N, i); C ? c.fromBufferAttribute(C, i) : c.copy(o.material.color); if (!isFinite(v.x + v.y + v.z + n.x + n.y + n.z)) nan++; a.push(v.x, v.y, v.z, n.x, n.y, n.z, c.r, c.g, c.b);}});
  // 面的绕向要和法线同侧，不然会被背面剔除
  for (let i = 0; i < a.length; i += 27) {const A = new T.Vector3(a[i], a[i + 1], a[i + 2]), B = new T.Vector3(a[i + 9], a[i + 10], a[i + 11]), C = new T.Vector3(a[i + 18], a[i + 19], a[i + 20]); const f = B.sub(A).cross(C.sub(A)); if (f.length() > 1e-10 && f.dot(new T.Vector3(a[i + 3] + a[i + 12] + a[i + 21], a[i + 4] + a[i + 13] + a[i + 22], a[i + 5] + a[i + 14] + a[i + 23])) < 0) flip++;}
  const s = b.getSize(new T.Vector3()), ok = g.userData.tris <= 1500 && !nan && !flip && Math.abs(b.min.y) < .004; if (!ok) bad++;
  console.log(ok ? '过' : '不过', k.padEnd(12), '三角面', g.userData.tris, '绘制', meshes, '脚底', b.min.y.toFixed(3), '宽高深', [s.x, s.y, s.z].map(x => x.toFixed(2)).join(' × '), nan ? 'NaN ' + nan : '', flip ? '反面 ' + flip : '');
  if (out) fs.writeFileSync(path.join(out, 'prop_' + k + '.bin'), Buffer.from(new Float32Array(a).buffer));
}
process.exit(bad ? 1 : 0);

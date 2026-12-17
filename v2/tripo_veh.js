// ---------- Tripo 船和车的公共加载（生图建模 2026-12-05）----------
// assets/tripo/out/<id>.glb（tools/v2/tripo_import.py 导入：照实物长度缩放、正面 +Z、原点底面中心、≤ 1 万面）；版本号读 out/index.json 的 v（重新导入后自动换新）
// loadVeh(ctx, id) → Promise<Object3D>（每次给一份克隆，材质共用）
const cache = {};
let index = null;
const idx = () => index || (index = fetch('../assets/tripo/out/index.json', {cache: 'no-store'}).then(r => r.json()).catch(() => ({models: []})));
export async function loadVeh(ctx, id) {
  if (!cache[id]) cache[id] = idx().then(j => {
    const L = j.models || j.items || j; const m = Array.isArray(L) ? L.find(q => q.id === id) : null;
    return ctx.GL.loadAsync(`../assets/tripo/out/${id}.glb?v=${m ? m.v : 1}`);
  }).then(gl => {gl.scene.traverse(o => {if (o.isMesh) {o.castShadow = true; o.receiveShadow = true; if (o.material) {o.material.userData.toy = true; for (const t of [o.material.map, o.material.normalMap]) if (t) t.anisotropy = 8;}}}); return gl.scene;});
  const src = await cache[id].catch(e => {delete cache[id]; throw e;}); return src.clone(true);
}

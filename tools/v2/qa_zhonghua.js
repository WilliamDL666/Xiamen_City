// 中华城实测（地编 2026-12-24）：await import('/tools/v2/qa_zhonghua.js?c=' + Date.now())
await import('/tools/v2/qa_mall.js?c=' + Date.now()); const v = window.__v2, sl = t => new Promise(r => setTimeout(r, t));
window.TW = (x, z) => {const c = Math.cos(-.7436), s = Math.sin(-.7436); return [-1195.6 + x * c + z * s, -1310.3 - x * s + z * c];};      // 室内本地 → 世界
window.TL = (X, Z) => {const c = Math.cos(-.7436), s = Math.sin(-.7436), dx = X + 1195.6, dz = Z + 1310.3; return [dx * c - dz * s, dx * s + dz * c];};
window.__mem = () => ({MB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(0), 贴图: v.renderer.info.memory.textures, 几何: v.renderer.info.memory.geometries});
window.__err = []; if (!window.__ce) {window.__ce = console.error; console.error = (...a) => {window.__err.push(a.map(String).join(' ').slice(0, 220)); window.__ce(...a);};}
window.__run = f => {window.__done = 0; f().then(r => {window.__done = r ?? 1;}).catch(e => {window.__done = String(e.stack).slice(0, 500);}); return 'start';};
export default true;

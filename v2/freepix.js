// 地编 2026-12-17（省内存）：只画一次的大画布，真的传进显卡以后把原图放掉。
// 用法：freePix(贴图, '名字')。只给点名的几处用：画完不再改、不克隆贴图、不换设置、不只给一个渲染器用的，不要用。
// 放掉以后画布剩 1×1。万一又被重传一次，three 只会往原来那张图的角上写 1 个点，不会整张变黑。
// 显卡掉线恢复时没有原图可传，由 gl_guard.js 存档并重新打开页面。?keeppix 全部不放（看改前）；单项：?keepfacade 立面原稿、?keepwall 立面数组、?keepcanvas 其余大画布。
const off = /[?&]keeppix\b/.test(location.search);
export const pix = {on: !off, wait: 0, n: 0, MB: 0, list: {}};   // 量内存时看：还在等上传的张数、已放的张数和大小

const note = (name, bytes) => {pix.n++; pix.wait--; pix.MB += bytes / 1048576; pix.list[name] = +((pix.list[name] || 0) + bytes / 1048576).toFixed(1);};
// three 传完一张贴图才会调 onUpdate，所以没传的不会被放掉
function once(tex, run) {
  if (off || !tex) return tex;
  const prev = tex.onUpdate; pix.wait++;
  tex.onUpdate = t => {tex.onUpdate = prev || null; if (prev) prev(t); run();};
  return tex;
}
const keepCanvas = /[?&]keepcanvas\b/.test(location.search);
export const freePix = (tex, name) => keepCanvas ? tex : once(tex, () => {
  const c = tex.image; if (!c || !c.getContext) {pix.wait--; return;}
  const bytes = c.width * c.height * 4; c.width = c.height = 1; note(name, bytes);});
// 纹理数组：数据由调用的地方自己也丢掉（drop），不然闭包还拿着
export const freeArray = (tex, name, drop) => once(tex, () => {
  const bytes = tex.image.data.byteLength; tex.image.data = null; drop?.(); note(name, bytes);});

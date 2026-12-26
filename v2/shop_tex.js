// 店内图（assets/mall/shop_interiors.jpg，8192×4608，4×4 格 16 种店）四家商场共用一份，分块传进显卡（地编 2026-12-17，流畅度 3b；?oldshop 退回各载各的）
// 原来世茂、万象城、SM 一期、二期各载一份，每份解开约 200 MB；走近门口那一帧当场解码加整张上传，一下卡半秒多。
// 现在：先垫一张 1024×576 的小图；哪家的店第一次要画了，后台线程才去解码、切成 32 块，一帧传一块，传完再把材质换成大图。像素和原图一样。
const BIG = '../assets/mall/shop_interiors.jpg?v=1012', SMALL = '../assets/mall/shop_interiors_s.jpg?v=1012', W = 8192, H = 4608, PW = 2048, PH = 576;
const CODE = `let full = null; onmessage = async e => {try {
  if (e.data.url) {const b = await (await fetch(e.data.url)).blob(); full = await createImageBitmap(b, {imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none'}); postMessage({w: full.width, h: full.height}); return;}
  const {x, y, w, h} = e.data, p = await createImageBitmap(full, x, y, w, h); postMessage({p, x, y}, [p]);
} catch (err) {postMessage({err: String(err)});}};`;
let one = null;
export function shopPic(ctx, mat) {   // mat：要贴店内图的材质，贴图由这里给
  const {THREE: T, renderer: R} = ctx, load = u => {const t = new T.TextureLoader().load(u); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;};
  if (/[?&]oldshop\b/.test(location.search)) {mat.map = load(BIG); return;}
  if (!one) one = make(T, R, load, ctx);
  mat.map = one.now; one.mats.push(mat); mat.onBeforeRender = () => {if (one.st === 0) one.go();};
}
function make(T, R, load, ctx) {
  const S = {now: load(SMALL), mats: [], st: 0, ms: []}; let wk = null, rt = null, got = null, i = 0;   // st：0 没人要 1 在解码、在传 2 换好了
  const swap = t => {S.now = t; S.st = 2; for (const m of S.mats) m.map = t;}, N = (W / PW) * (H / PH);
  const fail = e => {console.warn('店内图分块没成，整张载', e); wk?.terminate(); wk = null; rt?.dispose(); rt = null; got = null; swap(load(BIG));};
  const ask = () => wk.postMessage({x: (i % (W / PW)) * PW, y: Math.floor(i / (W / PW)) * PH, w: PW, h: PH});
  S.go = () => {S.st = 1; if (!window.Worker || !window.createImageBitmap || R.capabilities.maxTextureSize < W) return fail('这台电脑不支持');
    const u = URL.createObjectURL(new Blob([CODE], {type: 'text/javascript'})); wk = new Worker(u); wk.onerror = e => fail(e.message);
    wk.onmessage = ({data: d}) => {URL.revokeObjectURL(u); if (d.err || (d.w && (d.w !== W || d.h !== H))) return fail(d.err || '尺寸不对'); got = d;};
    wk.postMessage({url: new URL(BIG, document.baseURI).href});};
  (ctx.onFrame = ctx.onFrame || []).push(() => {if (S.st !== 1 || !got || !wk) return; const d = got, t0 = performance.now(); got = null;
    if (d.w) {   // 解好了：先在显卡里占好地方
      rt = new T.WebGLRenderTarget(W, H, {depthBuffer: false, generateMipmaps: false, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: 8, colorSpace: T.SRGBColorSpace});
      const r0 = R.getRenderTarget(); R.setRenderTarget(rt); R.setRenderTarget(r0); ask();
    } else {const src = new T.Texture(d.p); if (++i === N) rt.texture.generateMipmaps = true; R.copyTextureToTexture(new T.Vector2(d.x, d.y), src, rt.texture); d.p.close();
      if (i < N) ask(); else {wk.terminate(); wk = null; swap(rt.texture);}}
    S.ms.push(Math.round(performance.now() - t0));});
  return ctx.shopTex = S;
}

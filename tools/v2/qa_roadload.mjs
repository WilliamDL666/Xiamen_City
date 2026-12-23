// 路面变正常要几秒（地编 2026-12-23，总策划第四轮第 3 件：传送 / 开车进新区域后，路面先是绿的）。
// 开一个无头 Edge（前台速度，不受隐藏页面降帧影响；临时配置目录、qa 域名，不碰用户存档），每 0.25 秒看一次玩家周围 150 米内的地块：
//   lod < 1 = 还在用远处合块的低清地面（4 米 / 像素，路几乎画不出来，看着是绿的）；lod 2 = 近处高清；near = 标线等近景已经上了
// 用法：node tools/v2/qa_roadload.mjs [端口]     需要本地静态服务（默认 8766）已经开着。跑完自动关。
import {spawn} from 'child_process'; import fs from 'fs'; import path from 'path'; import os from 'os';
const PORT = +(process.argv[2] || 8766), DBG = 9334;
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'qaroad-'));
const br = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${DBG}`, `--user-data-dir=${prof}`, '--window-size=1280,720', '--no-first-run', '--disable-extensions', '--ignore-gpu-blocklist', 'about:blank'], {stdio: 'ignore'});
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0; const wait = new Map();
const send = (method, params = {}) => new Promise((res, rej) => {const i = ++id; wait.set(i, {res, rej}); ws.send(JSON.stringify({id: i, method, params}));});
const ev = async (expr, ms = 600000) => {const r = await send('Runtime.evaluate', {expression: expr, awaitPromise: true, returnByValue: true, timeout: ms}); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value;};
// 页面里的采样器：记时间线，返回汇总
const SAMPLER = `window.__RL = (sec, R) => new Promise(done => {
  const v = __v2, C = v.ctx.city.chunks, t0 = performance.now(), line = []; let fr = 0, worst = 0; const tick = () => fr++; v.ctx.onFrame.push(tick);
  const at = () => {const a = v.ctx.scene.getObjectByName('playerAvatar'), S = v.drive?.S; return (S && window.__RLcar) ? [S.x, S.z] : [v.camera.position.x, v.camera.position.z];};   // 步行时 playerAvatar 不跟着传送走，用相机
  const id = setInterval(() => {const [x, z] = at(); let n = 0, lo = 0, hi = 0, mk = 0, mkLo = 0;
    for (const c of C) {if (Math.hypot(c.cx - x, c.cz - z) > R + 181) continue; const rx = Math.max(0, Math.abs(c.cx - x) - 128), rz = Math.max(0, Math.abs(c.cz - z) - 128); if (Math.hypot(rx, rz) > R) continue;
      n++; const L = c.terrain ? c.lod : -1; if (L < 1) lo++; if (L === 2) hi++; if (c.near) {mk++; if (L < 1) mkLo++;}}
    const t = (performance.now() - t0) / 1000; line.push([+t.toFixed(2), n, lo, hi, mk, mkLo, Math.round(x), Math.round(z)]);
    if (t >= sec) {clearInterval(id); v.ctx.onFrame.splice(v.ctx.onFrame.indexOf(tick), 1); done({line, fps: +(fr / t).toFixed(1)});}}, 250);
});`;
async function patchFolk(p) {const B = (await send('Fetch.getResponseBody', {requestId: p.requestId})); let t = B.base64Encoded ? Buffer.from(B.body, 'base64').toString('utf8') : B.body;
  const a = 'o.wp = null; const f = o.onArrive; f && f(o);', n = t.split(a).length - 1;
  t = t.replace(a, 'const f = o.onArrive, w = o.wp; o.wp = null; if (f) {if (o.path) o.wp = w; f(o);}'); console.log('mall_folk.js 测量页面里补丁', n ? '已打' : '没找到那一句');
  await send('Fetch.fulfillRequest', {requestId: p.requestId, responseCode: 200, responseHeaders: [{name: 'Content-Type', value: 'text/javascript; charset=utf-8'}], body: Buffer.from(t).toString('base64')});}
const DUMP = `(()=>{const v=__v2,a=v.camera.position,cam=v.camera.position;return JSON.stringify({p:[Math.round(a.x),Math.round(a.z)],cam:[Math.round(cam.x),Math.round(cam.y),Math.round(cam.z)],c:v.ctx.city.chunks.filter(c=>Math.hypot(c.cx-a.x,c.cz-a.z)<300).map(c=>[c.i,c.j,c.terrain?c.lod:'无',c.farB?'farB':'',c.d?'d':'',Math.round(Math.hypot(c.cx-a.x,c.cz-a.z))])})})()`;
const sum = (tag, r) => {const L = r.line, lastBad = [...L].reverse().find(s => s[2] > 0), ok = lastBad ? (lastBad === L.at(-1) ? null : [lastBad[0] + .25]) : L[0], hi = L.find(s => s[3] === s[1] && s[1] > 0);
  const bad = L.filter(s => s[2] > 0).length * .25, mkBad = L.filter(s => s[5] > 0).length * .25;
  let run = 0, maxRun = 0; for (const s of L) {run = s[2] > 0 ? run + .25 : 0; maxRun = Math.max(maxRun, run);}
  const o = {tag, 路面正常秒: ok ? ok[0] : '没到', 全高清秒: hi ? hi[0] : '没到', 低清累计秒: bad, 最长连续低清秒: maxRun, 标线压在低清地上秒: mkBad, 帧率: r.fps};
  console.log(JSON.stringify(o)); return o;};
try {
  let tgt; for (let k = 0; k < 40 && !tgt; k++) {await sleep(500); try {tgt = (await (await fetch(`http://127.0.0.1:${DBG}/json`)).json()).find(t => t.type === 'page');} catch (e) {}}
  ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  ws.onmessage = m => {const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) {const w = wait.get(d.id); wait.delete(d.id); d.error ? w.rej(new Error(d.error.message)) : w.res(d.result);}
    else if (d.method === 'Fetch.requestPaused') patchFolk(d.params);
    else if (d.method === 'Runtime.exceptionThrown') console.log('页面报错', (d.params.exceptionDetails.exception?.description || '').slice(0, 160));};
  await send('Runtime.enable'); await send('Page.enable');
  // mall_folk.js 第 97 行：先把 o.wp 置空再调 onArrive，onArrive 里读 o.wp[0] 报错，报错打断主循环（画面冻住）。生图建模的文件，这里只在测量页面的网络响应里补一下，不改磁盘
  await send('Fetch.enable', {patterns: [{urlPattern: '*mall_folk.js*', requestStage: 'Response'}]});
  await send('Network.enable');
  const all = [];
  for (const pass of ['清缓存', '有缓存']) {
    if (pass === '清缓存') await send('Network.clearBrowserCache'); else await send('Page.navigate', {url: 'about:blank'});
    await send('Page.navigate', {url: `http://qa61.localhost:${PORT}/v2/index.html?notitle&r=${Date.now()}`});
    const t0 = Date.now(); while (Date.now() - t0 < 300000) {await sleep(3000); try {if (await ev('!!(window.__v2&&__v2.ctx&&__v2.ctx.traffic)')) break;} catch (e) {}}
    console.log(pass, '页面好了', Math.round((Date.now() - t0) / 1000), '秒');
    // 确认用的是显卡（不是 SwiftShader 软件渲染）
    console.log('显卡', await ev(`(()=>{const g=__v2.ctx.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)})()`));
    await sleep(15000); await ev(SAMPLER);
    const out = [];
    await ev(`__v2.setMode('walk'); __v2.walkAt(2577.3, -4622.4, 2.967); 1`); out.push(sum(pass + '·传送到磐基', await ev('__RL(40, 150)')));
    await ev(`__v2.walkAt(7960.7, -4985.3, -2.984); 1`); out.push(sum(pass + '·传送到宝龙', await ev('__RL(40, 150)')));
    await ev('window.__RLcar = true; 1'); const R = ev('__RL(64, 150)');
    await ev(`(async()=>{const L=await import('/tools/v2/qa_logic.js');try{return await L.drive('仙岳路',60,16.7);}catch(e){console.log('仙岳路找不到，改东渡路');return L.drive('东渡路',60,16.7);}})()`); out.push(sum(pass + '·仙岳路开车 60 码', await R));
    all.push(...out);
  }
  const out = all;
  fs.writeFileSync(path.join(os.tmpdir(), 'qa_roadload.json'), JSON.stringify(out, null, 1));
} catch (e) {console.error('出错', e.message);}
finally {try {await send('Browser.close');} catch (e) {} br.kill(); await sleep(1500); try {fs.rmSync(prof, {recursive: true, force: true});} catch (e) {} process.exit(0);}

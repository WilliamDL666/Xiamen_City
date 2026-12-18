// 三条路线各跑 N 次，每次新开页面（地编 2026-12-18，总策划：量法改成每条路线新开页面各跑三次取中位数）。
// 无头 Edge、临时配置目录、qa 域名，不碰用户存档；同一时间只开一个页面。
// 用法：node tools/v2/qa_routes.mjs 输出.json [次数=3] [查询串]      只看显卡：node tools/v2/qa_routes.mjs gpu
import {spawn} from 'child_process'; import fs from 'fs'; import path from 'path'; import os from 'os';
const OUT = process.argv[2] || 'routes.json', N = +(process.argv[3] || 3), QS = process.argv[4] || '', PORT = 9334;
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const ROUTES = {'中山路到东渡': [[-1597, -1279], [-1712, -4060]], '成功大道到忠仑公园': [[4300, -6000], [5900, -4650]], '沙坡尾到演武大桥': [[-737, 114], [-331, 837]]};
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function page(url, fn) {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'qaroute-'));
  const br = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, '--window-size=1280,720', '--no-first-run', '--disable-extensions', '--ignore-gpu-blocklist', 'about:blank'], {stdio: 'ignore'});
  let ws, id = 0; const wait = new Map();
  const send = (method, params = {}) => new Promise((res, rej) => {const i = ++id; wait.set(i, {res, rej}); ws.send(JSON.stringify({id: i, method, params}));});
  const ev = async (expr, ms = 900000) => {const r = await send('Runtime.evaluate', {expression: expr, awaitPromise: true, returnByValue: true, timeout: ms}); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value;};
  try {
    let tgt; for (let k = 0; k < 40 && !tgt; k++) {await sleep(500); try {tgt = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(t => t.type === 'page');} catch (e) {}}
    ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
    ws.onmessage = m => {const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) {const w = wait.get(d.id); wait.delete(d.id); d.error ? w.rej(new Error(d.error.message)) : w.res(d.result);}};
    await send('Runtime.enable'); await send('Page.enable'); await send('Page.navigate', {url});
    const r = await fn(ev); if (r && typeof r === 'object') {await send('HeapProfiler.collectGarbage'); await sleep(1500); await send('HeapProfiler.collectGarbage'); r.gc = Math.round((await send('Runtime.getHeapUsage')).usedSize / 1048576);}   // gc：跑完强制回收两次再读，heap 是没回收的读数（含垃圾）
    return r;
  } finally {try {await send('Browser.close');} catch (e) {} br.kill(); await sleep(1500); try {fs.rmSync(prof, {recursive: true, force: true});} catch (e) {}}
}
const ready = async ev => {const t0 = Date.now(); while (Date.now() - t0 < 240000) {await sleep(3000); try {if (await ev('!!(window.__v2&&__v2.ctx&&__v2.ctx.traffic)')) break;} catch (e) {}} await sleep(8000); await ev('window.V=__v2;1');};
const base = `http://qa60.localhost:8765/v2/index.html?debug${QS}`;
if (OUT === 'gpu') {console.log(await page(base, async ev => {await ready(ev); return ev(`(()=>{const gl=__v2.ctx.renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER)})()`);})); process.exit(0);}
const res = {}; const med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
for (let n = 0; n < N; n++) for (const [k, [A, B]] of Object.entries(ROUTES)) {
  try {
    const r = await page(base, async ev => {await ready(ev); return ev(`(async()=>{const F=await import('/tools/v2/qa_fly.js');F.setup();const r=await F.fly(${JSON.stringify(A)},${JSON.stringify(B)});return {max:r.max,over33:r.over33,over50:r.over50,med:r.med,n:r.n,holes:r.holes,heap:Math.round(performance.memory.usedJSHeapSize/1048576),path:__v2.ctx.pathProf&&+((__v2.ctx.pathProf.sum||0)/(__v2.ctx.pathProf.fr||1)).toFixed(2)};})()`);});
    (res[k] = res[k] || []).push(r); console.log(k, n + 1, JSON.stringify(r));
  } catch (e) {console.log(k, n + 1, '出错', e.message.slice(0, 200));}
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
}
const sum = {}; for (const [k, a] of Object.entries(res)) sum[k] = {max: med(a.map(r => r.max)), over33: med(a.map(r => r.over33)), over50: med(a.map(r => r.over50)), runs: a.map(r => [r.max, r.over33, r.over50].join('/'))};
res.中位数 = sum; fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); console.log('中位数', JSON.stringify(sum)); process.exit(0);

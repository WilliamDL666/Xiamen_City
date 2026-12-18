// JS 堆按文件拆账（地编 2026-12-18，总策划：减内存）。开一个无头 Edge（临时配置目录、qa 域名，不碰用户存档），
// 从页面一开始就做堆采样，在 开局 / 中山路走 / 东渡开车 / 高空飞 四个时刻各记一次：精确的 JS 堆、类型数组外存、按文件和按函数排的前几名、场景几何和贴图。
// 用法：node tools/v2/qa_heap.mjs [输出 json] [查询串]    例：node tools/v2/qa_heap.mjs docs/会话笔记/_heap.json "&oldchunkdata"
// 需要 8765 端口的本地服务已经开着。只开这一个页面，跑完自动关。
import {spawn} from 'child_process'; import fs from 'fs'; import path from 'path'; import os from 'os';
const OUT = process.argv[2] || 'heap.json', QS = process.argv[3] || '', PORT = 9333;
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'qaheap-'));
const br = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, '--window-size=1280,720', '--no-first-run', '--disable-extensions', '--ignore-gpu-blocklist', 'about:blank'], {stdio: 'ignore'});
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0; const wait = new Map();
const send = (method, params = {}) => new Promise((res, rej) => {const i = ++id; wait.set(i, {res, rej}); ws.send(JSON.stringify({id: i, method, params}));});
const ev = async (expr, ms = 600000) => {const r = await send('Runtime.evaluate', {expression: expr, awaitPromise: true, returnByValue: true, timeout: ms}); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value;};
const MB = b => Math.round(b / 1048576 * 10) / 10;
function agg(p) {   // 采样结果：按分配发生的文件（v2 下的模块）和函数归类，只算还活着的
  const byUrl = new Map(), byFn = new Map();
  const walk = (n, stack) => {const f = n.callFrame, me = (f.url || '').replace(/^.*\/(v2|tools)\//, '$1/').replace(/\?.*$/, '');
    const st = me ? [...stack, {me, fn: f.functionName || '(匿名)', line: f.lineNumber + 1}] : stack;
    if (n.selfSize) {const own = [...st].reverse().find(s => /^v2\//.test(s.me)) || st[st.length - 1] || {me: '(引擎)', fn: '', line: 0};
      byUrl.set(own.me, (byUrl.get(own.me) || 0) + n.selfSize); const k = own.me + ':' + own.line + ' ' + own.fn; byFn.set(k, (byFn.get(k) || 0) + n.selfSize);}
    for (const c of n.children || []) walk(c, st);};
  walk(p.head, []);
  const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, b]) => [k, MB(b)]);
  return {files: top(byUrl, 15), funcs: top(byFn, 20)};
}
async function stage(tag) {
  await send('HeapProfiler.collectGarbage'); await sleep(500);
  const u = await send('Runtime.getHeapUsage'); const p = (await send('HeapProfiler.getSamplingProfile')).profile;
  const sc = await ev(`(async()=>{const M=await import('/tools/v2/qa_mem.js?c=${Date.now()}');const s=M.scene();return {sum:s.sum,top:s.top.slice(0,12),dup:M.dup(),chunks:M.chunks(),ctx:M.ctxData(undefined,s.seenG).top.slice(0,8)};})()`);
  const ta = await ev(`(()=>{const f=new Map(),l=new Map();let all=0;const keep=[];for(const e of window.__TA||[]){if(!e[0].deref())continue;keep.push(e);all+=e[2];const k=e[1].replace(/:\\d+$/,'');f.set(k,(f.get(k)||0)+e[2]);l.set(e[1],(l.get(e[1])||0)+e[2]);}window.__TA.length=0;window.__TA.push(...keep);const t=(m,n)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,b])=>[k,Math.round(b/1048576*10)/10]);return {liveMB:Math.round(all/1048576),files:t(f,20),lines:t(l,25)};})()`);
  const r = {tag, typed: ta, heap: {used: MB(u.usedSize), total: MB(u.totalSize), typedArrays: MB(u.backingStorageSize || 0), embedder: MB(u.embedderHeapUsedSize || 0)}, ...agg(p), scene: sc};
  console.log(tag, JSON.stringify(r.heap), '前三', JSON.stringify(r.files.slice(0, 3)), '类型数组前三', JSON.stringify(ta.files.slice(0, 3))); return r;
}
try {
  let tgt; for (let k = 0; k < 40 && !tgt; k++) {await sleep(500); try {tgt = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(t => t.type === 'page');} catch (e) {}}
  ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  const ERR = []; ws.onmessage = m => {const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown' && ERR.length < 5) {ERR.push(1); console.log('页面报错', (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text || '').slice(0, 300));} if (d.id && wait.has(d.id)) {const w = wait.get(d.id); wait.delete(d.id); d.error ? w.rej(new Error(d.error.message)) : w.res(d.result);}};
  await send('Runtime.enable'); await send('Page.enable'); await send('HeapProfiler.enable');
  await send('HeapProfiler.startSampling', {samplingInterval: 65536});
  // 类型数组记账：64 KB 以上的，记下是哪个文件建的（调用栈里第一个 v2/ 文件），用 WeakRef 看还活不活
  await send('Page.addScriptToEvaluateOnNewDocument', {source: `(()=>{const L=window.__TA=[];const C={};for(const n of ['Float32Array','Uint32Array','Uint16Array','Int32Array','Uint8Array','Float64Array','Int16Array','Int8Array','Uint8ClampedArray']){const O=window[n];window[n]=new Proxy(O,{construct(t,a,nt){const r=Reflect.construct(t,a,nt);if(r.byteLength>=65536){const st=(new Error().stack||'').split('\\n');let w='';for(const l of st){const m=/\\/(v2|tools)\\/([\\w.]+\\.js)[^:]*:(\\d+)/.exec(l);if(m){w=m[1]+'/'+m[2]+':'+m[3];break;}}if(!w){for(const l of st){const m=/\\/([\\w.-]+\\.js)/.exec(l);if(m&&!/qa_/.test(m[1])){w='('+m[1]+')';break;}}}L.push([new WeakRef(r),w||'(?)',r.byteLength]);}return r;}});}})();`});
  await send('Page.navigate', {url: `http://qa59.localhost:8765/v2/index.html?debug${QS}`});
  const t0 = Date.now(); while (Date.now() - t0 < 240000) {await sleep(3000); try {if (await ev('!!(window.__v2&&__v2.ctx&&__v2.ctx.traffic)')) break;} catch (e) {}}
  await sleep(10000); await ev('window.V=__v2;1');
  const out = [];
  out.push(await stage('开局'));
  if (process.env.QUICK) {fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); throw new Error('只量开局');}
  await ev(`(async()=>{const L=await import('/tools/v2/qa_logic.js');return L.walk('中山路',40);})()`); out.push(await stage('中山路走'));
  await ev(`(async()=>{const L=await import('/tools/v2/qa_logic.js');return L.drive('东渡路',40);})()`); out.push(await stage('东渡开车'));
  await ev(`(async()=>{const F=await import('/tools/v2/qa_fly.js');F.setup();return F.both();})()`); out.push(await stage('高空飞一圈'));
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log('写好', OUT);
} catch (e) {console.error('出错', e.message);}
finally {try {await send('Browser.close');} catch (e) {} br.kill(); await sleep(1500); try {fs.rmSync(prof, {recursive: true, force: true});} catch (e) {} process.exit(0);}

// 测试页的内存看护（配 tools/v2/qa_guard.py）：空闲内存低于 1.2 GB 时，这一页自己跳到空白页把内存还回去。只引一次；服务没开就只提醒一句
const U = 'http://127.0.0.1:8768';
if (!window.__guard) {window.__guard = {free: null, on: false};
  (async () => {let bad = 0; for (;;) {
    try {const r = await (await fetch(U + '/wait')).json(); bad = 0; Object.assign(window.__guard, {free: r.free, on: true});
      if (r.stop) {await fetch(U + '/closed').catch(() => 0); location.replace('about:blank'); return;}}
    catch (e) {window.__guard.on = false; if (++bad === 1) console.warn('内存看护没开：先在后台跑 python -X utf8 tools/v2/qa_guard.py <存图文件夹>'); await new Promise(q => setTimeout(q, 5000));}}})();}
export default window.__guard;

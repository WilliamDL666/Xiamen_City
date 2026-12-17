// 收图小程序：样板页 QP.save(名字) 把画面发过来，存进指定目录。只听本机。用法：node tools/v2/qa_shot.mjs docs/img/小路精修
import http from 'http'; import fs from 'fs'; import path from 'path';
const dir = process.argv[2] || 'docs/img/小路精修'; fs.mkdirSync(dir, {recursive: true});
http.createServer((q, r) => {
  r.setHeader('Access-Control-Allow-Origin', '*'); r.setHeader('Access-Control-Allow-Headers', '*');
  if (q.method !== 'POST') return r.end('ok');
  let b = ''; q.on('data', d => b += d).on('end', () => {const n = path.basename(decodeURIComponent(q.url.slice(1))), m = /^data:image\/\w+;base64,(.+)$/.exec(b); if (!m || !/\.jpg$/.test(n)) {r.statusCode = 400; return r.end('no');}
    fs.writeFileSync(path.join(dir, n), Buffer.from(m[1], 'base64')); console.log('存好', n); r.end('ok');});
}).listen(8768, '127.0.0.1', () => console.log('等图：' + dir));

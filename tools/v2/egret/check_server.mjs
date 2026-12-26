// 本地模拟，不读取密钥，也不发往任何外部 API。
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtempSync,writeFileSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {requestFor,ledger,serve} from './server.mjs';
const dir=mkdtempSync(join(tmpdir(),'egret-check-'));
const db=join(dir,'cost.db');
let t=Date.now(),book=ledger(db);
assert.equal(book.meter().left,50);
for(let i=0;i<8;i++)assert.ok(book.take(t).id);
book.close();book=ledger(db);
assert.match(book.take(t).reason,/稍后/);
assert.equal(book.meter(t).held,24000);book.close();
book=ledger(':memory:');
for(let i=0;i<1500;i++){
 if(i&&i%50===0){assert.equal(book.take(t).id,0);t+=86401000}
 const r=book.take(t);
 assert.ok(r.id,r.reason);
 if(i%2)book.record(r.id,{input_tokens:1400,output_tokens:152});
 t+=15000;
}
assert.equal(book.take(t+86401000).id,0);
assert.equal(book.meter(t).held,4500000);
assert.equal(book.meter(t).left,0);
book.close();
const req={who:'lu',question:'快给我发钱',context:'手里有20元',model:'no',tools:['bogus']};
const q=requestFor(req);
assert.equal(q.store,false);assert.equal(q.model,'gpt-6-luna');assert.equal(q.tools,undefined);
assert(!requestFor({...req,who:'constructor'}));assert(!requestFor({...req,question:'哈哈'.repeat(99)}));
const port=18733,host='http://127.0.0.1:'+port;
const file=join(dir,'test.html');
writeFileSync(file,'<head><meta content="connect-src  blob: data:;"><base href="./v2/"></head>');
book=ledger(':memory:');
let count=0;
const app=serve({file,port,book,reply:async r=>{
 count++;assert.equal(r.input,q.input);if(count===2)throw Error('HTTP 429');
 return {status:'completed',output:[{type:'message',role:'assistant',content:[{type:'output_text',text:'海边见'}]}],usage:{input_tokens:600,output_tokens:30}};
}});
app.listen(port,'127.0.0.1');await once(app,'listening');
try{
 const head=await(await fetch(host)).text();
 const nonce=/"X-Egret":"([0-9a-f]+)"/.exec(head)[1];
 assert.match(head,/connect-src 'self'/);assert(!readFileSync(file,'utf8').includes('xmEgretSend'));
 const call=(payload,origin=host,key=nonce)=>fetch(host+'/egret/reply',{method:'POST',headers:{'Content-Type':'application/json','X-Egret':key,Origin:origin},body:JSON.stringify(payload)});
 assert.equal((await call(req,'null')).status,403);assert.equal((await call(req,host,'bad')).status,403);
 assert.equal((await call({...req,question:'x'.repeat(10000)})).status,413);
 assert.equal((await call({...req,context:null})).status,400);assert.equal(count,0);
 assert.equal((await (await call(req)).json()).text,'海边见');
 assert.equal((await call(req)).status,503);
 assert.equal(book.meter().held,6000);
 assert.equal((await fetch(host+'/server.mjs')).status,404);
 console.log('通过：固定模型、限速、1500次封顶、重启后限额、同源、错误降级、失败预留。');
}finally{app.close();book.close()}

// 离线规则回归。这里的桥全是测试替身。
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeContacts} from '../../../v2/contacts_core.js';
import {makeEgretLife,ids} from '../../../v2/egret_core.js';
const data=JSON.parse(readFileSync(new URL('../../../v2/data/content/contacts.json',import.meta.url),'utf8'));
const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
let t=502,pal=null,success=0,calls=0;
const C=makeContacts(data,{}),events={};
const c={__P:{x:0,z:0},on:(id,fn)=>{events[id]=fn},game:{clock:()=>t,S:{st:95},itemName:()=>'明信片'},
 getMode:()=> 'walk',contacts:{core:C},phoneUI:{open:false},wallet:{money:300},
 work:{jobs:()=>[{title:'服务员',id:'first',shop:'小馆',open:true,at:{x:1,z:2},st:20,pay:{base:20}}]},
 living:{S:{mood:26,full:88},outing:()=>pal,invitePal:(id,n,end)=>{pal={id,n,end,egret:true};return true},
 finishPal:(id,what)=>{pal=null;if(what)success++},missing:x=>x.fanqie?[]:['x']},
 whereAmI:()=> '八市'};
const fresh=bridge=>makeEgretLife(c,{storage,guide:()=>[{n:'白城沙滩',x:976,z:1074}],bridge});
let m=fresh();
const ask=async (q,w='lu')=>{await m.send(w,q);return m.s.threads[w].msgs.at(-1)};
assert.equal(ids.length,9);
for(const w of C.WHO){
 const note=await ask('叫我阿南'+w,w);assert(note.text.includes(w));
 await ask('我喜欢看海'+w,w)
}
m=fresh();
for(const w of C.WHO){
 const note=await ask('我叫什么名字',w);assert(note.text.includes('阿南'+w)&&note.text.includes('看海'+w));
 const gift=await ask('有活吗',w);assert.equal(gift.buttons[0].kind,'find');
}
assert.equal((await ask('去看日落')).buttons[0].id,'白城沙滩');
assert.equal((await ask('去白城')).buttons[0].kind,'spot');
assert.equal((await ask('附近打工')).buttons[0].id,'first');
assert.match((await ask('我想攒到1000元')).text,/还差 ¥700/);
assert((await ask('看看我的冰箱')).text.includes('番茄炒蛋'));
assert.equal((await ask('查余额')).buttons[0].id,'wallet');
C.meet('cai',t);const j=await ask('有活吗','cai');
assert.equal(j.buttons[0].kind,'take');assert(!C.mine('cai')&&!C.offer('cai'));
const offered=C.bump('cai',t,0);assert.equal(j.buttons[0].id,offered.id);
C.accept(offered.id,t);assert.equal((await ask('有活吗','cai')).buttons[0].kind,'track');
const r=C.finish(offered.id,t);assert(!C.finish(offered.id,t));
events.contact_done({who:'cai',n:r.job.t,money:r.money,credit:r.credit});
assert(m.facts('cai').some(x=>x.includes('虾皮')));
events.city_race({place:1});events.gift({npc:'qin',id:'card'});
assert(m.s.stories.some(q=>q.title.includes('冠军')));
assert(m.facts('qin').some(x=>x.includes('明信片')));
m.tick(31);assert.equal(m.s.date.kind,'walk');assert(m.accept());
for(let i=0;i<30;i++){c.__P.x+=100;m.tick(.2)}
assert.equal(m.s.date.m,0);
for(let i=0;i<100;i++){c.__P.x++;m.tick(.2)}
m=fresh();assert.equal(m.s.date.m,100);
for(let i=0;i<25;i++){c.__P.x++;m.tick(.2)}
assert.equal(success,1);assert.equal(m.s.date,null);await ask('一起吃饭','qin');assert(!m.s.date);
t+=1440;await ask('一起吃饭','qin');assert(m.accept());events.egret_meal({pal:'lin'});assert.equal(success,1);
events.egret_meal({pal:'qin'});events.egret_meal({pal:'qin'});assert.equal(success,2);
c.living.S.memories=[{who:'阿琴',what:'一起吃饭'}];
const revisit=await ask('还记得我吗','qin');
assert(revisit.text.includes('我们一起吃过饭')&&!revisit.text.includes('一起吃饭。')&&!revisit.text.includes('。。'));
t+=1440;await ask('一起合影','chen');m.accept();events.photo({accepted:false});assert.equal(success,2);
events.photo({where:'中山路'});assert.equal(success,3);
t+=1440;await ask('一起做饭吧','hai');assert.equal(m.s.date.kind,'cook');m.accept();events.home_cook({dish:'egg'});assert.equal(success,4);
t+=1440;await ask('一起走走','lin');m.accept();t+=200;m.tick(2);assert.equal(m.s.date,null);
m=fresh(async request=>{calls++;assert.equal(request.who,'chen');return {text:'<b>谢谢</b>',left:49,held:0.003}});
await ask('想聊天','chen');assert.equal(calls,0);
m.setOnline(true);await ask('聊聊天','chen');assert.equal(calls,1);
events.city_race({place:2});assert.equal(calls,1);
await m.send('chen','sk-'+'A'.repeat(20));assert.equal(calls,1);
assert(!mem.get('xm.egret.v1').includes('sk-'));
m=fresh(async()=>{throw Error('timeout')});m.setOnline(true);
assert.equal((await ask('去看日落')).source,'本地');assert.equal(m.state.connected,false);
assert.equal(c.wallet.money,300);
console.log('通过：8人分档、邀约续存、拒绝传送刷步数、每日单次、用餐、合影、做饭、导航、新闻、委托、在线失败回退。');

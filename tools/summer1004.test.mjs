import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {categories,collection,petKey,petLook,estimate,unlock} from '../v2/pet_dresser.js';
import {parts,fit,stock} from '../v2/vehicle_tune.js';
import {DOG_BREEDS,CAT_BREEDS} from '../v2/pet_breeds.js';
const shiba={id:'p9',breed:'shiba'},cat={id:'p4',breed:'orange'},sample={breed:'orange'};
const full={head:'boater',neck:'navy',back:'bag',face:'tea'};
function fixture(balance=550){
 const wear=[],s={pets:[shiba,cat],kib:1};let saved;
 return {s,wear,get saved(){return saved},
   p:{_S:s,list:()=>s.pets,save:()=>{saved=JSON.parse(JSON.stringify(s))},body:id=>id==='p4'?{wear:a=>wear.push([id,a])}:null,
      out:()=>shiba,outBody:()=>({wear:a=>wear.push([shiba.id,a])})},
   w:{get cash(){return balance},spend:n=>{if(n>balance)return false;balance-=n;return true}}
 }
}
test('四类配饰统一定价且缩略图和模型一一对应',()=>{
 assert.equal(new Set(collection.map(o=>o.id)).size,16);
 assert.equal(CAT_BREEDS.length+DOG_BREEDS.length,14);
 for(const k of Object.keys(categories))assert.equal(collection.filter(it=>it.slot===k).length,4);
 const src=readFileSync(new URL('../v2/pet_wear.js',import.meta.url),'utf8');
 for(const it of collection){
   assert.ok(it.p>0&&src.includes("'"+it.id+"'"));
   const thumb=readFileSync(new URL('../assets/ui/summer/wear/'+it.id+'.webp',import.meta.url));
   assert.equal(thumb.subarray(8,12).toString(),'WEBP')
 }
});
test('试戴不修改老存档，余额不足时不扣款也不穿戴',()=>{
 const {s,p,w,wear}=fixture(35),old=JSON.stringify(s);
 assert.deepEqual(petLook(s,cat),{});
 assert.equal(estimate(s,shiba,full).cost,296);
 assert.match(unlock(p,w,shiba,full,296),/余额/);
 assert.equal(JSON.stringify(s),old);assert.equal(w.cash,35);assert.deepEqual(wear,[])
});
test('整套解锁后共享，不重复扣费，回家及外出时实时更换',()=>{
 const f=fixture(),{p,w,s,wear}=f;
 assert.equal(unlock(p,w,shiba,full,296),true);
 assert.deepEqual(petLook(f.saved,shiba),full);
 assert.deepEqual(petLook(f.saved,cat),{});
 assert.equal(unlock(p,w,cat,full,0),true);assert.equal(w.cash,254);
 assert.notEqual(unlock(p,w,cat,full,0),true);
 assert.deepEqual(wear,[['p9',full],['p4',full]]);
 assert.equal(unlock(p,w,shiba,{},0),true);assert.deepEqual(petLook(s,shiba),{});
 assert.deepEqual(petLook(f.saved,cat),full);assert.equal(f.saved.kib,1);
 assert.equal(estimate(s,shiba,full).cost,0);assert.equal(s.wardrobe.owned.length,4)
});
test('展示伙伴能保存搭配，指定宠物的摘下操作优先于默认搭配',()=>{
 const {s,p,w}=fixture();assert.equal(petKey(sample),'breed:orange');
 assert.equal(unlock(p,w,sample,{face:'tea'},55),true);
 assert.deepEqual(petLook(s,{id:'new',breed:sample.breed}),{face:'tea'});
 assert.equal(unlock(p,w,cat,{},0),true);assert.deepEqual(petLook(s,cat),{});
 assert.deepEqual(petLook(s,sample),{face:'tea'});assert.equal(w.cash,495)
});
test('拒绝无效配件、错槽、过期报价以及不在册的伙伴',()=>{
 const {s,p,w}=fixture();
 for(const draft of [{head:'missing'},{neck:'bag'},{face:'__proto__'}])assert.equal(estimate(s,cat,draft),null);
 assert.notEqual(unlock(p,w,shiba,full,40),true);
 assert.notEqual(unlock(p,w,{...cat,id:'other'},full,296),true);assert.equal(w.cash,550);
 assert.deepEqual(petLook({wardrobe:{owned:['ink'],looks:{p4:{face:'tea',neck:'ink'}}}},cat),{})
});
test('车坊保持原车按槽适配，工作车与敞篷车仍遵守限制',()=>{
 assert.deepEqual(Object.keys(stock),parts.map(p=>p[0]));assert.equal(parts.length,16);
 assert.equal(fit({id:'sport'},'paint'),'');assert.ok(fit({id:'police'},'paint'));
 assert.ok(fit({id:'convert'},'carbon'));assert.ok(fit({id:'benz_g'},'spoiler'))
});

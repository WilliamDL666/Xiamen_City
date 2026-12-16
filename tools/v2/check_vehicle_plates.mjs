import assert from 'node:assert/strict';
import {createPlateRegistry,validPlate} from '../../v2/plate_registry.js';
let state=null,writes=0;const storage={getItem:()=>state,setItem:(k,v)=>{assert.equal(k,'xm.plates');state=v;writes++;}},r=createPlateRegistry(storage,()=>0),all=[];
for(let i=0;i<1000;i++)all.push(r.get('car'+i));for(let i=0;i<1000;i++)all.push(r.npc());assert.equal(new Set(all).size,2000);assert(all.every(validPlate));assert(all.every(s=>!/[IO]/.test(s)));assert.equal(writes,1000,'NPC不写存档');
const before=writes,p=r.get('car1');assert.equal(writes,before);assert.equal(createPlateRegistry(storage).get('car1'),p,'刷新不能改玩家号码');
for(const raw of ['null','7','[]','broken',JSON.stringify({cars:{one:p,two:p,bad:'闽D·II000'}})]){state=raw;const q=createPlateRegistry(storage,()=>0),a=q.get('one'),b=q.get('two');assert(validPlate(a)&&validPlate(b));assert.notEqual(a,b);}
assert(!validPlate('闽D·ABCDE'));assert(!validPlate('闽D·12345'));assert(!validPlate('闽D·A1IO2'));
assert.throws(()=>r.get(''),/车型id/);
const broken=createPlateRegistry({getItem(){throw Error('读取失败')},setItem(){throw Error('写入失败')}},()=>0);
const cached=broken.get('taxi');
assert(validPlate(cached));assert.equal(broken.get('taxi'),cached);assert.notEqual(broken.npc(),cached);
assert.equal(broken.state().writes,0,'存储异常时，车牌仍然可用且不虚报写入');
console.log(JSON.stringify({uniquePlates:all.length,constantRng:true,reloadStable:true,corruptSaveRecovery:true,npcStorageWrites:0}));

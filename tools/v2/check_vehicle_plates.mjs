import {v12Tone} from '../../v2/vehicle_audio.js';
import assert from 'node:assert/strict';
import {createPlateRegistry,validPlate} from '../../v2/plate_registry.js';
let state=null,writes=0;const storage={getItem:()=>state,setItem:(k,v)=>{assert.equal(k,'xm.plates');state=v;writes++;}},r=createPlateRegistry(storage,()=>0),all=[];
for(let i=0;i<1000;i++)all.push(r.get('car'+i));for(let i=0;i<1000;i++)all.push(r.npc());assert.equal(new Set(all).size,2000);assert(all.every(validPlate));assert(all.every(s=>!/[IO]/.test(s)));assert.equal(writes,1000,'NPC不写存档');
const before=writes,p=r.get('car1');assert.equal(writes,before);assert.equal(createPlateRegistry(storage).get('car1'),p,'刷新不能改玩家号码');
for(const raw of ['null','7','[]','broken',JSON.stringify({cars:{one:p,two:p,bad:'闽D·II000'}})]){state=raw;const q=createPlateRegistry(storage,()=>0),a=q.get('one'),b=q.get('two');assert(validPlate(a)&&validPlate(b));assert.notEqual(a,b);}
assert(!validPlate('闽D·ABCDE'));assert(!validPlate('闽D·12345'));assert(!validPlate('闽D·A1IO2'));assert.equal(v12Tone(0,false).rpm,850);assert.equal(v12Tone(0,false).hz,85);assert(v12Tone(0,true).rpm>v12Tone(0,false).rpm);for(let s=0;s<100;s+=.5){const t=v12Tone(s,true);assert(t.rpm>=850&&t.rpm<=8100);assert(Math.abs(t.hz-t.rpm/10)<1e-9);}
console.log(JSON.stringify({uniquePlates:all.length,constantRng:true,reloadStable:true,corruptSaveRecovery:true,npcStorageWrites:0}));

import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createEnergyLedger} from '../../v2/vehicle_energy_core.js';
import {MORE_CARS, energyProfile, drivenEnergyCar} from '../../v2/vehicle_catalog.js';
import {STATION_SITES} from '../../v2/vehicle_station_sites.js';
import {planStation} from '../../v2/vehicle_station_plan.js';
const checks=[],check=(n,f)=>{f();checks.push(n);};
const storage=(initial=null)=>({v:initial,writes:0,getItem(){return this.v;},setItem(k,v){assert.equal(k,'xm.vehicle_energy');this.v=v;this.writes++;}});
const car={id:'mint'},ev={id:'evsuv',energy:'electric'},mini=MORE_CARS.find(c=>c.id==='evmini');
check('补能站来源与数量：六油六电，误标fuel的充电站已纠正',()=>{assert.equal(STATION_SITES.filter(s=>s.type==='fuel').length,6);assert.equal(STATION_SITES.filter(s=>s.type==='electric').length,6);assert.equal(STATION_SITES.find(s=>s.osm==='way/578317270').type,'electric');assert.equal(STATION_SITES.filter(s=>s.source==='game').length,5);assert.equal(new Set(STATION_SITES.map(s=>s.id)).size,12);});
check('新车型类别和已有新能源/电动车油电类型正确',()=>{assert(MORE_CARS.find(c=>c.body==='wedge'));assert(mini);assert(MORE_CARS.find(c=>c.id==='mpv'));assert.equal(energyProfile({id:'evsedan'}).type,'electric');assert.equal(energyProfile({id:'bike',bike:true}).type,'electric');assert.equal(energyProfile(car).type,'fuel');});
check('4键切电动车不误扣车库cur的油；切回真实车身读回原车',()=>{const all=[car,ev,{id:'bike',bike:true}],garage={G:{cur:'mint'},byId:id=>all.find(c=>c.id===id)};assert.equal(drivenEnergyCar(garage,{vehicle:'bike',carModelId:'mint'}).id,'bike');garage.G.cur='bike';assert.equal(drivenEnergyCar(garage,{vehicle:'car',carModelId:'evsuv'}).id,'evsuv');});
check('旧存档首次满量；正常公里数准确扣油并累计',()=>{const l=createEnergyLedger(storage());assert.equal(l.get(car).amount,48);l.consume(car,1000);assert(Math.abs(l.get(car).amount-47.925)<1e-9);assert.equal(l.get(car).km,1);});
check('电车按kWh计，车款独立，换车不补满',()=>{const l=createEnergyLedger(storage());l.consume(ev,2000);const a=l.get(ev).amount;assert.equal(a,74.62);assert.equal(l.get(car).amount,48);l.consume(car,2000);assert.equal(l.get(ev).amount,a);assert.equal(l.get(mini).capacity,28);});
check('空油不能行驶，距离裁到剩余能量，绝不负数',()=>{const l=createEnergyLedger(storage(JSON.stringify({cars:{mint:{amount:.000075,km:3}}})));assert(Math.abs(l.allowance(car,100)-1)<1e-9);assert(Math.abs(l.consume(car,100)-1)<1e-9);assert.equal(l.get(car).amount,0);assert.equal(l.allowance(car,20),0);});
check('零位移、坏输入、不合法负距离均不耗能',()=>{const s=storage(),l=createEnergyLedger(s);const a=l.get(car);for(const d of [0,-50,NaN,Infinity])assert.equal(l.consume(car,d),0);assert.deepEqual(l.get(car),a);});
check('补给不溢出；重复补满不增加；保存再加载保持里程油量',()=>{const s=storage(),l=createEnergyLedger(s);l.consume(car,10000);l.flush();const l2=createEnergyLedger(s);assert.equal(l2.get(car).km,10);assert.equal(l2.get(car).amount,47.25);assert.equal(l2.fill(car,999),.75);assert.equal(l2.fill(car,5),0);assert.equal(l2.get(car).amount,48);});
check('损坏与旧格式存档恢复；负量钳为零、过量钳到容量',()=>{for(const raw of ['x','7','"abc"','[]','null'])assert.equal(createEnergyLedger(storage(raw)).get(car).amount,48);assert.equal(createEnergyLedger(storage('{"cars":{"mint":{"amount":-5}}}')).get(car).amount,0);assert.equal(createEnergyLedger(storage('{"cars":{"mint":{"amount":999}}}')).get(car).amount,48);});
check('每帧记账不每帧写磁盘，显式flush才持久化',()=>{const s=storage(),l=createEnergyLedger(s);for(let i=0;i<1000;i++)l.consume(car,.1);assert.equal(s.writes,0);l.flush();assert.equal(s.writes,1);l.flush();assert.equal(s.writes,1);});
const context=()=>({ground:()=>2,blocked:()=>false,street:{ST:{lanes:[{p:[[-200,0],[200,0]]}]}}});
check('车位在路边且有入口，不把设施摆到车道中央',()=>{const p=planStation(context(),{x:0,z:14});assert(p);assert(Math.abs(p.z)>=8);assert.equal(p.entry.z,0);assert.equal(p.y,2);assert(Number.isFinite(p.yaw));});
check('被围楼块/海面/全部碰撞拒绝规划，不能伪造可达站',()=>{for(const c of [Object.assign(context(),{ground:()=>-5}),Object.assign(context(),{blocked:()=>true})])assert.equal(planStation(c,{x:0,z:14}),null);const b=[{p:[[-200,-200],[200,-200],[200,200],[-200,200]]}];assert.equal(planStation(context(),{x:0,z:14},b),null);});
check('遇到店铺建筑避让后选择外侧空地，整条通道不穿楼',()=>{const b=[{p:[[-5,9],[5,9],[5,22],[-5,22]]}],p=planStation(context(),{x:0,z:14},b);assert(p);assert(Math.abs(p.x)>5||p.z>22||p.z<9);assert(p.offset>0);});
check('整车探测挡住护栏时拒绝，探测标志始终打开',()=>{const c=context();let probes=0;c.drive={lastHit:'rail',hit(x,z,yaw,y,probe){assert.deepEqual(probe,{hl:3,hw:1.25});probes++;return true;}};assert.equal(planStation(c,{x:0,z:14}),null);assert(probes>0);});
check('真实驾驶碰撞函数：普通叫车不抛错、探测尺寸生效且不刹停街车',()=>{
  const source=readFileSync(new URL('../../v2/drive.js',import.meta.url),'utf8');
  // 只载入矩形几何与命中判定。两者之间还有车损服务的初始化，依赖整套驾驶场景。
  const corners=source.match(/^  const corners = .+$/m)?.[0];
  const collision=source.match(/^  function hit\([\s\S]*?^  \}$/m)?.[0];
  assert(corners&&collision,'未能从 drive.js 读取碰撞函数');
  let box;
  const npc={x:0,z:0,yaw:0,v:5};
  const ctx={blocked:()=>false,railBox:b=>{box=b;return false;},traffic:{cars:[npc]}};
  const {hit,contact}=new Function('ctx',[
    "const V={hl:1.7,hw:.84},ground=()=>2,veh='car';let lastHit='',point=null;",
    corners,collision,'return {hit,contact:()=>point};'
  ].join('\n'))(ctx);
  const span=i=>Math.max(...box.map(p=>p[i]))-Math.min(...box.map(p=>p[i]));
  assert.equal(hit(100,100,0,2),false);
  assert(Math.abs(span(1)-3.4)<1e-9);
  assert(Math.abs(span(0)-1.68)<1e-9);
  assert.equal(hit(100,100,0,2,{hl:3,hw:1.25}),false);
  assert.equal(span(1),6);
  assert.equal(span(0),2.5);
  // 选址、静态重叠查询和试探性扫掠只读，不得干预交通或留下车损接触点。
  assert.equal(hit(0,0,0,2,{hl:3,hw:1.25}),true);
  assert.equal(npc.v,5);
  assert.equal(hit(0,0,0,2),true);
  assert.equal(npc.v,5);
  assert.equal(hit(0,0,0,2,true,true),true);
  assert.equal(npc.v,5);
  assert.equal(contact(),null);
  // drive.update 真正移动车身时传入 probe=false、swept=true。
  assert.equal(hit(0,0,0,2,false,true),true);
  assert.equal(npc.v,0);
  assert.equal(contact().other,5);
});
console.log(JSON.stringify({passed:checks.length,checks},null,2));

import assert from 'node:assert/strict';
import {routeShape,sampleBus,projectStop,makeBusState,advanceBus,busETA,canBoardBus,selectFleet,BUS_DWELL} from '../../v2/bus_rules.js';
const shape=routeShape([[0,0],[0,100],[100,100]]),route={id:'test',speed:9,stops:[{id:'a',s:0},{id:'b',s:100},{id:'c',s:200}]};
assert.equal(shape.length,200);assert.deepEqual(sampleBus(shape,150),{x:50,z:100,y:0,yaw:Math.PI/2});assert.equal(projectStop(shape,70,102).s,170);
const b=makeBusState(route);assert(canBoardBus(b,'a'));assert(!canBoardBus(b,'b'));assert.equal(busETA(b,0),0);
advanceBus(b,14);assert.equal(b.phase,'dwell');let stops=[];
for(let i=0;i<1000&&stops.length<2;i++)advanceBus(b,.1,s=>stops.push(s.id));assert.deepEqual(stops,['b','c']);assert.equal(b.s,200);assert.equal(b.hold,BUS_DWELL);assert(!canBoardBus(b,'c'));
assert.equal(busETA(b,-1),Infinity);const before=b.s;advanceBus(b,NaN);assert.equal(b.s,before);
advanceBus(b,40);assert.equal(b.trips,1);assert.equal(selectFleet(Array(55).fill(route)).length,40);
const slow=makeBusState(route);advanceBus(slow,60);assert(slow.s<=200);assert(Number.isFinite(slow.s));
console.log('公交规则：路径采样、站点投影、15秒停靠、不越站、终点不可上车、折返循环、40辆上限和坏dt通过');

const {readFile}=await import('node:fs/promises');const data=JSON.parse(await readFile(new URL('../../v2/data/bus_routes.json',import.meta.url),'utf8'));
const refs=new Set(data.routes.map(r=>r.ref));assert(refs.size>=7&&refs.size<=12);assert(data.routes.length<=40);
for(const r of data.routes){assert(r.stops.length>=2);assert(r.points.length>1);assert(r.source.startsWith('https://www.openstreetmap.org/relation/'));assert(r.points.every(p=>p.every(Number.isFinite)));const shape=routeShape(r.points);assert(r.stops.every((s,i)=>Number.isFinite(s.s)&&s.s>=0&&s.s<=shape.length+.1&&(!i||s.s>r.stops[i-1].s)));const b=makeBusState(r),seen=[];for(let i=0;i<12000&&seen.length<r.stops.length-1;i++)advanceBus(b,1,s=>seen.push(s.id));assert.equal(seen.length,r.stops.length-1,r.ref+'全程到站');assert.equal(b.next,r.stops.length-1);assert.equal(b.v,0);assert.equal(b.phase,'dwell');}
console.log(`实际数据：${refs.size}条线路、${data.routes.length}个运行方向、所有站点单调与全程逐站停车通过`);

assert(!data.routes.some(r=>r.ref==='855'));assert.equal(data.routes.filter(r=>r.ref==='29').length,2);const fleet=selectFleet(data.routes);assert.equal(fleet.length,33);assert.equal(new Set(fleet.map(b=>b.id)).size,33);for(const r of data.routes)assert.equal(fleet.filter(b=>b.route.id===r.id).length,3);
console.log('返修：855停用、29双方向、每方向3辆共33辆、车辆标识唯一通过');

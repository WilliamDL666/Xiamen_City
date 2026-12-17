// 实际航行模块回归，替换浏览器DOM/音频，不替换开船、位姿、餐饮、到港或事件逻辑。
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeCruiseRide} from '../../v2/cruise_ride.js';
let storage={};globalThis.localStorage={getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v};
globalThis.window={}; globalThis.addEventListener=()=>{};
globalThis.document={head:{appendChild(){}},body:{appendChild(){}},createElement:()=>({style:{},innerHTML:'',querySelector:()=>({textContent:''})}),querySelector:()=>null};
const checks=[];
async function env(t=540,tk=null,tod='day') {
  storage={'xm.cruise':JSON.stringify({tk,trips:3,photos:{old:1}})};
  const events=[],ship={c:[-2090,-4987],face:4.5379};let time=t,money=1000,calls=0;
  const S2W=(X,Y)=>[ship.c[0]+X*Math.cos(ship.face)-Y*Math.sin(ship.face),ship.c[1]-X*Math.sin(ship.face)-Y*Math.cos(ship.face)];
  const W2S=(x,z)=>{const a=x-ship.c[0],b=z-ship.c[1];return [a*Math.cos(ship.face)-b*Math.sin(ship.face),-a*Math.sin(ship.face)-b*Math.cos(ship.face)]};
  const ctx={THREE:{},cruiseTerm:{offShip(){}},__P:{x:0,y:2,z:0,yaw:0},onFrame:[],onWalk:[],getMode:()=> 'walk',toast:()=>{},
    game:{clock:()=>time,advance:n=>time+=n,stampAt:n=>events.push(['stamp',n]),consume:()=>({ok:true})},wallet:{get money(){return money},spend(n){money-=n;return true}},
    getTod:()=>tod,setTod:v=>{tod=v;calls++},emit:(...e)=>events.push(e),
    cruiseShip:{ready:true,D:{ia:{}},ship,S2W,W2S,ia:{},model:{position:{x:ship.c[0],z:ship.c[1]},rotation:{y:ship.face},updateMatrixWorld(){}}}};
  const r=await makeCruiseRide(ctx),frame=dt=>ctx.onFrame.forEach(f=>f(dt));
  return {r,ctx,ship,events,frame,time:()=>time,setTime:t=>time=t,tod:()=>tod,calls:()=>calls,board(){const [x,y,z,yaw]=r.boardPos();Object.assign(ctx.__P,{x,y,z,yaw});r.onBoard();}};
}
async function check(n,f){await f();checks.push(n)}
await check('未知旧票安全清除，旧航次统计和照片保留',async()=>{const e=await env(540,{r:'X',at:600});assert.equal(e.r.R.tk,null);assert.equal(e.r.R.trips,3);assert.match(e.r.ckLabel()[0],/值机/);assert(e.r.R.photos.old)});
await check('岸上不能跳开船，登船后准确跳到所选班次、只开一次',async()=>{const e=await env(540.6);assert(e.r.buy('C',930).ok);assert(!e.r.skipToDeparture());assert.equal(e.time(),540.6);e.board();assert(e.r.skipToDeparture());assert.equal(e.time(),930);assert.equal(e.r.state().route,'C');assert(!e.r.skipToDeparture());assert.equal(e.events.filter(x=>x[1]==='depart').length,1)});
await check('等船到点自动开船；错过岸上航次免费改签同线，餐饮标记不重置',async()=>{const e=await env(599,{r:'A',at:600,buffet:true});e.setTime(602);e.frame(0);assert.equal(e.r.R.tk.at,840);assert(e.r.R.tk.buffet);assert.equal(e.ctx.wallet.money,1000);e.board();e.setTime(840);e.frame(.1);assert.equal(e.r.state().route,'A')});
await check('夜游在白天/沙盘/原已夜间三种状态都刷新夜灯',async()=>{for(const tod of ['day','sand','night']){const e=await env(540,null,tod);e.r.buy('B',1170);e.board();e.r.skipToDeparture();assert.equal(e.tod(),'night');assert.equal(e.calls(),1)}});
await check('航行后船模、玩家、互动坐标一起移动，船上导览可跳开船',async()=>{const e=await env();e.r.buy('A',600);e.board();assert(e.r.deckList().some(x=>x.k==='_depart'));e.r.deckGo('_depart');const before=e.ctx.cruiseShip.W2S(e.ctx.__P.x,e.ctx.__P.z);e.frame(30);assert(e.r.state().s>0);const after=e.ctx.cruiseShip.W2S(e.ctx.__P.x,e.ctx.__P.z);assert(Math.hypot(before[0]-after[0],before[1]-after[1])<1e-6);assert.equal(e.ctx.cruiseShip.model.position.x,e.ship.c[0]);assert.equal(e.ctx.cruiseShip.model.rotation.y,e.ship.face);assert(e.ctx.cruiseShip.ia.ia_guide.every(Number.isFinite))});
await check('主线那趟自动快进，约 6 分钟看完双子塔，能提前靠岸；钟只走真实时间，船动不算人跑',async()=>{
  const e=await env(1100);let sec=0;const carry=[0,0];e.ctx.metroRide={R:{carry}};e.ctx.timeScale=()=>1;e.ctx.story={core:{cur:()=>({id:'c8d'}),help:()=>0}};
  e.r.buy('B',1170);e.board();e.r.skipToDeparture();assert(e.r.R.story);const t0=e.time(),x0=e.ctx.__P.x,z0=e.ctx.__P.z;
  const tick=()=>{e.setTime(e.time()+.05*e.ctx.timeScale());e.frame(.05);sec+=.05};
  assert(!e.r.deckList().some(x=>x.k==='_early'));while(!e.r.R.twin&&sec<900)tick();
  assert(e.events.some(x=>x[0]==='cruise_twin'));assert(sec>270&&sec<390,'看完双子塔用了 '+sec);console.log('主线夜游看完双子塔 '+Math.round(sec)+' 秒，游戏钟走 '+Math.round(e.time()-t0)+' 分钟');
  assert(Math.hypot(carry[0]-(e.ctx.__P.x-x0),carry[1]-(e.ctx.__P.z-z0))<1);e.r.deckGo('_early');assert.equal(e.r.R.st,'arriving');
  while(e.r.R.st!=='dock'||!e.events.some(x=>x[0]==='cruise_voyage'))tick();assert(e.time()-t0<60);assert.equal(e.ctx.timeScale(),1);});
await check('平时夜游不自动快进，坐完全程游戏钟走约 39 分钟',async()=>{const e=await env(1100);let sec=0;e.ctx.timeScale=()=>1;e.r.buy('B',1170);e.board();e.r.skipToDeparture();const t0=e.time();assert(!e.r.R.story);
  while(e.r.R.st!=='dock'&&sec<4000){e.setTime(e.time()+.05*e.ctx.timeScale());e.frame(.05);sec+=.05}assert(sec>2100&&sec<2500,sec);assert(Math.abs(e.time()-t0-sec/60)<2,e.time()-t0);assert(!e.r.deckList().some(x=>x.k==='_early'));});
await check('三线均可实际航行到港，船票消耗、事件与计数各结算一次',async()=>{for(const id of ['A','B','C']){const e=await env();e.r.buy(id,id==='A'?600:id==='B'?1170:660);e.board();e.r.skipToDeparture();for(let i=0;i<100&&!e.events.some(x=>x[0]==='cruise_voyage');i++)e.frame(60);e.frame(4);e.frame(1);assert.equal(e.r.state().st,'dock');assert.equal(e.r.R.tk,null);assert.equal(e.r.R.trips,4);assert.equal(e.events.filter(x=>x[0]==='cruise_voyage'&&x[1]===id).length,1);assert.equal(e.events.filter(x=>x[1]==='voyage').length,1);assert.deepEqual(e.ship.c,[-2090,-4987]);}});
await check('实际值机接线：取消不领牌，买票发牌，手动安检保留，跳时只登船一次',async()=>{
  const src=readFileSync(new URL('../../v2/cruise.js',import.meta.url),'utf8'),a=src.indexOf('  const openCheckin ='),b=src.indexOf('  const IA =',a);
  let callback,boards=0,skips=0,st={st:'dock',onboard:false};
  const ctx={cruiseRide:{openBooking:f=>callback=f,state:()=>st,skipToDeparture:()=>skips++}};
  const api=new Function('ctx','toDeck','location',`let fx=null,pass=null,cleared=false;const beep=()=>{},toast=()=>{},getUp=()=>{};${src.slice(a,b)};return{open:openCheckin,state:()=>({pass,cleared})}`)(ctx,()=>boards++,{search:''});
  api.open();assert.equal(api.state().pass,null);callback('金厦海域 · 今天 15:30',false);assert.equal(api.state().pass,'金厦海域 · 今天 15:30');assert(!api.state().cleared);
  callback('金厦海域 · 今天 15:30',true);assert(api.state().cleared);assert.equal(boards,1);
  st={st:'dock',onboard:true};callback('金厦海域 · 今天 15:30',true);assert.equal(skips,1);assert.equal(boards,1);
  st.st='sail';callback('金厦海域 · 今天 15:30',true);assert.equal(skips,1);assert.equal(boards,1);
});
console.log(JSON.stringify({passed:checks.length,checks},null,2));

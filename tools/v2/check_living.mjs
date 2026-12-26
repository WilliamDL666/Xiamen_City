// node tools/v2/check_living.mjs · Node 24。纯内存，替换场景与浏览器，保留实际生活/消费/奖励模块。
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {registerHooks} from 'node:module';
import {CATALOG,BY_ID,DEPARTMENTS,productArt} from '../../v2/life_catalog.js';
import {bonus,eat,elapse,initial,count,add,take,award,settle,recipes,mealStats} from '../../v2/living_core.js';
import {marketQuote} from '../../v2/hypermarket_price.js';

const gameDir=new URL('../../v2/',import.meta.url);
const stubs={'living_place.js':'installGoods','living_delivery.js':'installDelivery','living_ui.js':'livingPanel'};
registerHooks({load(url,context,next){
  const name=stubs[new URL(url).pathname.split('/').pop()];
  if(!name)return next(url,context);
  return {format:'module',shortCircuit:true,source:'export function '+name+'(){return {remove(){},result(){},unbox(){},refresh(){},hud(){},pulse(){},open(){},message(){},knock(){},music(){},close(){}}}'};
}});
const {makeLiving}=await import('../../v2/living.js');
function store(){
  const obj={};
  Object.defineProperties(obj,{
    length:{get(){return Object.keys(this).length}},
    key:{value(i){return Object.keys(this)[i]??null}},
    getItem:{value(k){return this[k]??null}},
    setItem:{value(k,v){this[k]=String(v)}},
    removeItem:{value(k){delete this[k]}},
    clear:{value(){for(const k of Object.keys(this))delete this[k]}}
  });
  return obj;
}
function boot(start=720,db=store()){
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:db});
  let time=start;
  const handlers={},pets=['dog','cat'].map(kind=>({id:kind,kind,name:kind,full:30,clean:10,love:2,mood:20}));
  const ctx={
    __P:{x:1,z:1},onFrame:[],on(k,fn){(handlers[k]??=[]).push(fn)},emit(k,v){for(const fn of handlers[k]||[])fn(v)},
    pets:{list:()=>pets,save(){}},gifts:{NPC:[{id:'lin',n:'林阿姨'}],warm(){}},
    hypermarket:{active:{id:'sm'},lockers:[{storeId:'lianban',name:'自提柜',x:1,z:1}]},
    wallet:{money:10000,infinite:false,spend(n){if(!this.infinite&&n>this.money)return false;if(!this.infinite)this.money-=n;return true},add(n){this.money+=n}},
    game:{S:{st:10},clock:()=>time,day:()=>Math.floor(time/1440),advance(q){time+=q},save(){},fresh(){},
      consume(o){const gain=ctx.living.meal(o);this.S.st+=gain;return {ok:true,gain}}}
  };
  const A=makeLiving(ctx);
  return {ctx,A,db,pets,W:ctx.wallet,S:A.S};
}
function verifyModes(){
  const source=readFileSync(new URL('living_slot.js',gameDir),'utf8'),db=store(),sessionStorage=store();
  function enter(search=''){
    const window={localStorage:db};
    runInNewContext(source,{URLSearchParams,window,location:{search},sessionStorage,console});
    return window.localStorage;
  }
  db.setItem('xm.money',432);db.setItem('xm.avatar','衣服');db.setItem('xm.infMoney',true);
  const live=enter('?living=1');
  assert.equal(live.getItem('xm.money'),null);assert.equal(live.getItem('xm.avatar'),'衣服');
  for(const k of ['xm.infMoney','xm.infStamina'])assert.equal(live.getItem(k),'false');
  live.setItem('xm.money',75);live['xm.temporary']='试玩';
  assert.equal(enter().getItem('xm.money'),'75');
  assert.ok(Object.keys(live).includes('xm.temporary'));
  delete live['xm.temporary'];assert.equal(live.getItem('xm.temporary'),null);
  assert.equal(enter('?living=0').getItem('xm.money'),'432');assert.equal(db['xm.infMoney'],'true');
  enter('?living=1').clear();
  assert.equal(db['xm.money'],'432');assert.equal(db['xm.avatar'],'衣服');
}
const units=(A,id)=>A.uses(id)*BY_ID.get(id).qty;
function productChecks(){
  assert.equal(CATALOG.length,351);assert.equal(BY_ID.size,CATALOG.length);assert.equal(DEPARTMENTS.length,20);
  const groups=new Set(DEPARTMENTS.map(o=>o.id));
  for(const o of CATALOG){
    const {id,n,use,dept}=o;
    assert.ok(groups.has(dept)&&n&&o.desc&&o.unit&&Number.isSafeInteger(o.p)&&o.p>0,id);
    assert.equal(productArt(id),o.pic,id);assert.ok(statSync(new URL(o.pic,gameDir)).size>100,id);
    const {A,S,W,ctx,pets}=boot();
    const before=W.money;
    const r=A.checkout([{id,qty:1}],'到店',{storeId:'sm'});
    assert.ok(r.ok,id);assert.equal(before-W.money,o.p,id);assert.equal(A.stock(id),units(A,id),id);
    const uid=S.lots[0].uid,used=A.use(uid);
    assert.ok(used.ok,id+' '+used.msg);
    if(use==='eat'){
      assert.equal(ctx.game.S.st,10+mealStats(o)[0],id);
      assert.equal(A.stock(id),0,id);
    }else if(use==='cook'||use==='heat'){
      if(dept==='spice'||['oil','olive_oil','corn_oil'].includes(id)){
        assert.equal(S.flavor,id,id);
        assert.ok(A.checkout([{id:'fanqie',qty:1}]).ok);
        assert.ok(A.use(S.lots.find(l=>l.id==='fanqie').uid).ok);
      }
      assert.equal(A.stock(id),units(A,id)-1,id);assert.equal(S.lots.at(-1)?.dish?.use,'eat',id);
    }else if(use==='pet'){
      assert.equal(pets.filter(p=>p.love>2).length,1,id);
      if(id.startsWith('dog')||['leash','tennisball'].includes(id))assert.ok(pets[0].love>2,id);
      if(id==='litterbox')assert.equal(A.stock(id),1,id);
    }else if(['wash','clean','laundry'].includes(use)){
      assert.ok(S.fresh>ctx.game.clock(),id);assert.equal(A.stock(id),units(A,id)-1,id);
    }else if(use==='gift'){
      assert.ok(S.friends['林阿姨']>0);assert.equal(A.stock(id),0);
    }else{
      assert.ok(['tool','sleep','decor','umbrella','music'].includes(use),id);
      assert.ok(A.equip(id),id);assert.ok(A.use(uid).ok,id);assert.equal(!!A.equip(id),false,id);
    }
  }
}
function kitchenChecks(){
  assert.equal(recipes.length,10);
  for(const r of recipes){
    const {A,S}=boot();
    assert.ok(statSync(new URL(r.plate,gameDir)).size>100,r.id);
    assert.equal(A.cook(r.id,true).ok,false);assert.ok(A.checkout(A.missing(r.needs)).ok);
    if(r.tool){
      assert.equal(A.cook(r.id,true).ok,false);
      assert.ok(A.checkout([{id:r.tool,qty:1}]).ok);
      assert.ok(A.use(S.lots.find(l=>l.id===r.tool).uid).ok);
    }
    const old=Object.fromEntries(Object.keys(r.needs).map(k=>[k,A.stock(k)]));
    assert.ok(A.cook(r.id,true).ok,r.id);
    for(const [k,n] of Object.entries(r.needs))assert.equal(A.stock(k),old[k]-n,r.id);
    const dish=S.lots.find(l=>l.dish?.id==='dish_'+r.id);assert.equal(dish.dish.pic,r.plate);
    assert.ok(A.use(dish.uid).ok);assert.equal(A.use(dish.uid).ok,false);
    if(r.id==='egg'){assert.equal(A.stock('jidan'),4);assert.equal(S.lastBill.total,13)}
  }
  const s=initial();
  add(s,'jidan',4,2);add(s,'jidan',2,1);
  assert.equal(take(s,{jidan:2,fanqie:1}),false);assert.equal(count(s,'jidan'),6);
  assert.equal(take(s,{jidan:3}),true);assert.equal(s.lots[0].end,2880);assert.equal(count(s,'jidan'),3);
  add(s,'salt',1);elapse(s,2880);assert.equal(count(s,'jidan'),0);assert.equal(count(s,'salt'),1);
  for(const qty of [0,-2,1.1,100,NaN])assert.equal(marketQuote([{id:'salt',qty}],'sm'),null);
  assert.equal(marketQuote([{id:'salt',qty:1},{id:'salt',qty:1}],'sm'),null);
  assert.equal(marketQuote([{id:'missing',qty:1}],'sm'),null);
  assert.equal(marketQuote([{id:'salt',qty:1}],'none'),null);
}
function moodChecks(){
  for(const [n,p,gain] of [[69,0,32],[70,15,37],[89,15,37],[90,30,42]]){
    const s=initial();s.mood=n;
    assert.equal(bonus(n),p);assert.equal(eat(s,{id:'dinner',st:32,n:'晚餐'},0).st,gain);
  }
  const s=initial(),milk=BY_ID.get('milk_tea');
  elapse(s,450);assert.ok(s.hungry);assert.equal(s.full,20);
  assert.equal(eat(s,milk,450).mood,12);assert.equal(s.hungry,false);
  assert.equal(eat(s,milk,451).mood,6);assert.equal(eat(s,milk,452).mood,0);
  elapse(s,632);assert.equal(eat(s,milk,632).mood,12);
  s.full=100;s.mood=90;elapse(s,1352,true);assert.equal(s.full,88);assert.equal(s.mood,80);
  const {A,ctx,W,S}=boot();
  S.mood=70;A.meal(milk);assert.equal(S.task.key,'kite');A.accept();
  assert.equal(A.shift(10,false),8);assert.equal(A.shift(10,true),8);assert.equal(A.shift(10,false),10);
  const event={id:'kite',score:104,runId:'风筝第1局'},start=W.money;
  ctx.emit('city_activity',event);assert.equal(W.money-start,52+45);assert.equal(S.friends['阿楷'],8);
  ctx.emit('city_activity',event);assert.equal(W.money-start,97);
  const evening=boot(2*1440+720);evening.S.mood=90;evening.A.meal(milk);assert.equal(evening.S.task.key,'cruise');
  evening.A.accept();evening.ctx.emit('cruise_voyage','A');assert.equal(evening.S.task?.key,'cruise');
  evening.ctx.emit('cruise_voyage','B');assert.equal(evening.S.done[3],2);
}
function rewardChecks(){
  const cases=[
    ['sport',{id:'football',scores:[3,1],win:true},100],['sport',{id:'hoop',scores:[5,4],win:true},80],
    ['sport',{id:'badminton',scores:[11,8],win:true},60],['sport',{id:'pk',goals:2},30],
    ['sport',{id:'hoop',makes:4,kind:'tp'},32],['sport',{id:'swim',acc:.75,dist:100,time:80},125],
    ['sport',{id:'run',dist:400,time:100},50],['sport',{id:'dance',acc:.9},54],
    ['city_activity',{id:'kite',score:104},52],['city_race',{id:'race',place:1,drift:2},208],
    ['cruise_game',{id:'club',win:true,score:95},53],['claw_result',{win:true},18],
    ['play_result',{id:'shuffle',win:true},40],['play_result',{id:'piano',score:95},45],
    ['play_result',{id:'tea',score:70},20],['play_result',{id:'ktv',score:85},20],
    ['job_shift',{id:'stock',stars:3,served:5},15],['home_cook',{stars:3,score:95},25],['beach_pick',{id:'shell'},10]
  ];
  for(const id of ['pond','picnic','paint','sing','volley','florist','garden'])cases.push(['city_activity',{id,score:100},30]);
  for(const [id,goals] of Object.entries({racer:[1000,2000,3000],piano:[3200,6000,10000],rider:[420,900,1200],egret:[90,200,300]})){
    for(const goal of goals){
      cases.push(['pcscore',{id,goal,sc:goal},20]);
      assert.equal(award('pcscore',{id,goal,sc:goal-1}),undefined,id);
    }
    assert.equal(award('pcscore',{id,sc:goals[1]-1}),undefined,id);
  }
  for(const [type,event,pay] of cases){
    assert.equal(award(type,event)?.cash,pay,type+' '+event.id);
    for(const k of ['quit','practice','training'])assert.equal(award(type,{...event,[k]:true}),undefined);
    const {ctx,S,W,db}=boot(),v={...event,runId:'first'},start=W.money;
    ctx.emit(type,{...v,quit:true});ctx.emit(type,{...v,practice:true});assert.equal(W.money,start);
    ctx.emit(type,v);ctx.emit(type,v);assert.equal(W.money-start,pay);assert.equal(S.awards.length,1);
    const again=boot(760,db);again.ctx.emit(type,v);assert.deepEqual(again.S.awards,S.awards);assert.equal(again.W.money,10000);
  }
  for(const id of ['football','hoop','badminton']){
    for(const scores of [[0,1],[1,1]])assert.equal(award('sport',{id,scores,win:true}),undefined);
    assert.equal(award('sport',{id,scores:[3,1],win:false}),undefined);
  }
  for(const kind of ['feed','free'])assert.equal(award('sport',{id:'hoop',makes:4,kind}),undefined);
  assert.equal(award('cruise_game',{win:false,score:100}),undefined);
  assert.equal(award('play_result',{id:'shuffle',win:false,score:90}),undefined);
  assert.equal(award('play_result',{id:'bobing',score:100}),undefined);
  assert.equal(award('city_race',{place:2}),undefined);
  const s=initial(),w=award('sport',{id:'football',scores:[3,1],win:true});
  const paid=Array.from({length:7},(_,i)=>settle(s,w,0,'round'+i).paid);
  assert.deepEqual(paid,[100,100,100,30,30,30,0]);assert.equal(s.badges.length,1);
  assert.equal(settle(s,w,1,'round6'),undefined);
  for(let i=7;i<10;i++)assert.equal(settle(s,w,1,'round'+i).paid,100);
  assert.equal(s.badges.length,2);assert.equal(s.scores[w.key].best,3);assert.equal(s.scores[w.key].wins,10);
  assert.equal(s.chain,10);
}
// 仅触发四台电脑的计分和离桌事件，不创建 WebGL 或音频设备。
async function computerChecks(){
  globalThis.document={createElement:()=>({getContext:()=>({})})};
  const {makePCs}=await import('../../v2/pcdesk.js');
  const desk=makePCs(1),p=desk.pcs[0],scores=[];
  desk.onScore=(id,sc,goal)=>scores.push({id,sc,goal});
  const simulated={dist:3000,fish:0,bowls:1,score:6000};
  const ids=['racer','piano','rider','egret'];
  p.start();
  for(const level of [[2000,6000,900,200],[3000,10000,1200,300],[1000,3200,420,90]]){
    for(let i=0;i<4;i++){
      const digit='Digit'+(i+1),n=scores.length;
      p.key(digit,true);Object.assign(p.game.S,simulated);p.key('Backspace',true);
      p.key(digit,true);Object.assign(p.game.S,simulated);p.stop();p.start();
      assert.equal(scores.length,n,'电脑中途退出不报分');
      p.key(digit,true);Object.assign(p.game.S,simulated,{over:true});p.key('Backspace',true);
      assert.equal(scores.length,n+1);
      const event=scores.at(-1);assert.equal(event.id,ids[i]);assert.equal(event.goal,level[i]);
      assert.equal(!!award('pcscore',event),event.sc>=level[i]);
    }
    p.key('KeyQ',true);p.key('KeyQ',false);
  }
}
function mealChecks(){
  const {A,S,W,ctx}=boot(),n='沙茶面',where='曾厝垵夜市';
  assert.deepEqual(mealStats({id:'scm',n}),[35,48,7]);
  assert.deepEqual(mealStats({id:'bun',n:'包子'}),[18,20,2]);
  assert.deepEqual(mealStats({id:'dish_egg',stars:3,cooked:true}),[30,44,8]);
  assert.deepEqual(mealStats({n:'花生汤',where}),[10,12,5]);
  S.full=40;S.favorite=n;const item={id:'zeng_noodle',n,st:16,where};
  const before=JSON.stringify(S);
  assert.match(A.mealHint(item),/体力 \+16 · 饱腹 \+34 · 心情 \+9 · 下一班省 2/);
  assert.equal(JSON.stringify(S),before);
  assert.ok(A.pack({name:n,price:18,pic:'bowl',stamina:16}).ok);
  assert.equal(S.full,40);assert.equal(S.mood,50);
  A.meal(item);assert.equal(S.full,74);assert.equal(S.mood,59);
  const uid=S.lots[0].uid;
  assert.ok(A.use(uid).ok);assert.equal(A.use(uid).ok,false);
  assert.equal(S.full,100);assert.equal(S.mood,64);
  ctx.game.S.st=99;assert.match(A.mealHint(item),/体力 \+1 · 饱腹 \+0 · 心情 \+0/);
  A.meal(item);assert.equal(S.mood,64);
  W.money=0;S.full=19;S.hungry=true;
  assert.ok(A.simpleMeal().ok);assert.equal(S.hungry,false);assert.equal(W.money,0);
  S.full=19;S.hungry=true;assert.equal(A.simpleMeal().ok,false);
  const pal=boot();pal.A.meet();pal.A.meal({...item,treat:true});
  assert.equal(pal.S.mood,69);assert.equal(pal.S.memories.length,2);
  const low=boot();low.S.mood=30;low.S.favorite='番茄';low.A.sync();low.A.accept();
  low.A.meal(item);assert.equal(low.W.money,10000);low.A.meal({n:'番茄',st:4});
  assert.equal(low.W.money,10015);
}
function ledgerChecks(){
  const {A,S,ctx}=boot();
  A.ledger(-23,'配送订单');A.ledger(23,'原路退款 · 配送订单');A.ledger(0,'便利店',18);
  A.ledger(300,'我的店 · 结账');A.ledger(-14,'限定餐备货');A.ledger(32,'限定餐销售');
  assert.deepEqual(S.ledger[0],{day:0,earn:332,cost:37,refund:23,waived:18,manual:18,auto:300});
  ctx.homes={state:()=>({owned:['flat']}),HOMES:[{id:'flat',n:'小屋',door:{x:2,z:3}}]};
  S.address='locker';S.service='door';
  assert.ok(A.order([{id:'jidan',qty:1}],'商超',false,{destId:'flat',service:'desk'}).ok);
  assert.equal(S.orders[0].mode,'desk');assert.equal(S.orders[0].dest.id,'flat');
  assert.equal(S.address,'locker');assert.equal(S.service,'door');
  assert.ok(A.handle(S.orders[0].id,'return').ok);assert.equal(A.handle(S.orders[0].id,'return').ok,false);
}
async function fixtureChecks(){
  const {match,footballResult}=await import('../../v2/football_rules.js');
  const {A,S,ctx,W}=boot(1440+600);
  S.mood=90;A.sync();assert.equal(S.task.key,'ball');A.accept();
  for(const goals of [[0,1],[1,1],[3,1]]){
    const m=match();m.goals=goals;m.time=299.99;
    assert.equal(footballResult(m,'tyzx'),undefined);
    m.step(.02);const r=footballResult(m,'tyzx');
    ctx.emit('sport',r);ctx.emit('sport',r);
    if(!r.win)assert.equal(W.money,10000);
  }
  assert.equal(W.money,10220);assert.equal(S.done[3],1);
  for(let i=0;i<2;i++)ctx.emit('play_result',{id:'piano',score:98});
  assert.equal(W.money,10310,'暂停城市时钟时两次独立重赛均应结算');
}
async function kiteChecks(){
  const {games}=await import('../../v2/days_games.js');
  const {ctx,A,S,W}=boot();S.mood=65;A.sync();A.accept();assert.equal(S.task.key,'kite');
  class Vector3{
    constructor(x,y,z){this.set(x,y,z)}
    set(x,y,z){Object.assign(this,{x,y,z});return this}
    distanceTo(t){return Math.hypot(t.x-this.x,t.y-this.y,t.z-this.z)}
    length(){return Math.hypot(this.x,this.y,this.z)}
    normalize(){return this}
  }
  let player,ring,finished=false;
  const obj=(x,y,z)=>({position:new Vector3(x,y,z),scale:{},rotation:{},quaternion:{setFromUnitVectors(){}}});
  const a={T:{Vector3},anchor(){},view(){},sound(){},info(){},help(){},time:0,mouse:{},
    group:(...args)=>player=obj(...args),
    shape(kind,c,x,y,z){const o=obj(x,y,z);if(kind==='ring')ring=o;return o},
    finish(t,score){finished=true;ctx.emit('city_activity',{id:'kite',score})}};
  const game=games.kite(a);
  for(let i=0;i<3600&&!finished;i++){
    a.time+=1/60;a.mouse.x=ring.position.x/5;a.held=player.position.y<ring.position.y;
    game.step(1/60);
  }
  assert.ok(finished);assert.equal(S.done[2],0);assert.equal(S.awards.length,1);
  assert.equal(W.money,10045+Math.round((160-Math.round(a.time))/2));
}
for(const fn of [verifyModes,productChecks,kitchenChecks,moodChecks,rewardChecks,computerChecks,mealChecks,ledgerChecks,fixtureChecks,kiteChecks]){
  try{await fn();console.log('PASS',fn.name)}
  catch(e){console.error('FAIL',fn.name,e);process.exitCode=1}
}

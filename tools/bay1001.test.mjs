// 使用内存存档。可与 tools/test_court_basket.mjs、tools/test_court_shuttle.mjs 一起运行。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {basketball} from '../v2/court_basket_rules.js';
import {match} from '../v2/football_rules.js';
import {badminton} from '../v2/court_shuttle_rules.js';
import {raceModel} from '../v2/race_physics.js';
import {track} from '../v2/race_routes.js';

test('300 元独立档：保留存款、旧生活档和原档，只跨档分享纪念章',()=>{
 const db=new Map([['xm.money','860'],['island.life.v1.xm.money','172']]);
 const store={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,String(v)),removeItem:k=>db.delete(k)};
 const file=readFileSync(new URL('../v2/living_slot.js',import.meta.url),'utf8');
 const slot=id=>{
   const win={localStorage:store};
   runInNewContext(file,{window:win,URLSearchParams,location:{search:'?living='+id},sessionStorage:store,console});return win;
 };
 const a=slot(300);
 assert.equal(a.localStorage.getItem('xm.money'),'300');
 assert.equal(a.localStorage.getItem('xm.infMoney'),'false');
 a.localStorage.setItem('xm.money',502);
 assert.ok(a.xmLifeMedal(true));
 assert.equal(slot(1).localStorage.getItem('xm.money'),'172');
 assert.equal(slot(300).localStorage.getItem('xm.money'),'502');
 const old=slot(0);
 assert.equal(old.localStorage.getItem('xm.money'),'860');
 assert.ok(old.xmLifeMedal());
});

test('三分出手时机与完美命中',()=>{
 const m=basketball('free',()=>.36),d={x:0,z:0};
 assert.ok(m.window>0);
 m.input('KeyK',true,d);
 for(let n=0;n<100&&m.charge<m.sweet-.01;n++)m.step(1/80,d);
 m.input('KeyK',false,d);
 for(let n=0;n<105;n++)m.step(1/60,d);
 assert.deepEqual(m.score,[3,0]);assert.equal(m.perfect,1);
 assert.equal(m.bestChain,1);
});

test('足球内外旋镜像，衰减与球速统计',()=>{
 for(const k of [-1,0,1]){
   const m=match();m.bend=k;m.kick('shot',0,0,.8);
   assert.equal(Math.sign(m.ball.spin),k);
   assert.equal(m.fastest,112);assert.equal(m.benders,Math.abs(k));
   const spin=Math.abs(m.ball.spin);
   for(let j=0;j<8;j++)m.step(1/60);
   if(k)assert.ok(Math.abs(m.ball.spin)<spin&&Math.abs(m.ball.spin)>0);
   assert.ok(Number.isFinite(m.ball.x+m.ball.z));
 }
});

test('羽毛球高点跳杀按触球位置判定',()=>{
 const m=badminton('feed',()=>.5),d={x:0,z:0};
 for(let i=0;i<240;i++){
   m.step(.016,d);const f=m.flight,p=m.selected;
   if(m.cue.includes('跳杀')&&f.y>2&&Math.hypot(f.x-p.x,f.z-p.z)<.9){
     m.input('KeyK',true,d);m.input('KeyK',false,d);break;
   }
 }
 for(let i=0;i<8;i++)m.step(.016,d);
 assert.equal(m.smashes,1);assert.equal(m.flash,1);
});

test('连续路线的每道检查点只计一次，复跑可追逐个人最佳',()=>{
 const t=track({street:{ST:{lanes:[{p:[[0,0],[300,0],[512,0],[800,0]]}]}},ground:()=>2},{segments:[0],solo:true,width:3});
 const setup={MAX:37,ACC:11,BRK:20,grip:1,steer:1,wetGrip:.8};
 const m=raceModel(t,setup);
 for(let i=0;i<1300&&!m.done;i++)m.step(.05,{KeyW:true},0);
 assert.ok(m.done);assert.equal(m.splits.length,t.gates.length);
 assert.ok(m.splits.every((q,i)=>q>0&&(!i||q>m.splits[i-1])));
 const next=raceModel(t,setup,{trace:m.record});next.step(.48,{KeyW:true},0);
 assert.ok(next.ghost.s>0);
});

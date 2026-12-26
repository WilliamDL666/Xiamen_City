import assert from 'node:assert/strict';
import {loadMiniScores,miniResult,PIANO_SCORE,ktvHit,MINI_RULES} from '../../v2/mini_results.js';
const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
assert.equal(Object.keys(MINI_RULES).length,11);
assert.deepEqual(loadMiniScores(storage),{});
assert.equal(PIANO_SCORE(8,8),100); assert.equal(PIANO_SCORE(8,10),80);assert.equal(PIANO_SCORE(0,0),0);
assert.equal(ktvHit(.09),1);assert.equal(ktvHit(.091),.7);assert.equal(ktvHit(.24),.7);assert.equal(ktvHit(.241),0);
assert.deepEqual(miniResult('shuffle',-24,storage),{id:'shuffle',score:-24,best:-24,money:0,record:false});
assert.equal(miniResult('shuffle',-12,storage).best,-12);assert.equal(miniResult('shuffle',-20,storage).best,-12);
for(let i=0;i<100;i++)assert.equal(miniResult('piano',100,storage).money,0);
assert.equal(miniResult('piano',NaN,storage),null);assert.equal(miniResult('claw',-1,storage),null);
mem.set('xm.miniScores','{"tea":"100","ktv":null,"unknown":99,"shuffle":-20}');assert.deepEqual(loadMiniScores(storage),{shuffle:-20});
mem.set('xm.miniScores','invalid');assert.deepEqual(loadMiniScores(storage),{});
console.log('小游戏：11项规则、计分窗口、钢琴准确率、负分纪录、重玩零现金、坏档恢复通过');

const {cleanHistory,recordPlay}=await import('../../v2/play_history.js');
const hist={};recordPlay(hist,'shuffle',{score:-30});assert.equal(cleanHistory(hist).shuffle.best.score,-30);recordPlay(hist,'shuffle',{score:-12});assert.equal(cleanHistory(hist).shuffle.best.score,-12);
console.log('负分沙狐球历史在刷新后保留通过');

assert.equal(miniResult('constructor',1,storage),null);

const {makePlayHistory}=await import('../../v2/play_history.js');
globalThis.localStorage=storage;mem.clear();const ev={};const ctx={on:(e,f)=>(ev[e]??=[]).push(f),onFrame:[]};const history=makePlayHistory(ctx);const emit=(e,r)=>ev[e]?.forEach(f=>f(r));emit('home','piano');emit('mini_replay',{id:'piano'});emit('mini_replay',{id:'piano'});emit('play_result',{id:'piano',score:100});assert.equal(history.get('piano').count,3);assert.equal(history.get('piano').best.score,100);
console.log('钢琴坐下后再练两遍按3局计数，结算不重复计次通过');

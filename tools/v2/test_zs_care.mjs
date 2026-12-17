// node tools/v2/test_zs_care.mjs
import assert from 'node:assert/strict';
import {makeCare} from '../../v2/zs_care.js';
const saves=new Map();
globalThis.localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)};
const wallet={money:110,spend(cost){
  if(this.money<cost)return false;
  this.money-=cost;return true;
}};
let time=0;
const game={clock:()=>time,advance:n=>time+=n,S:{st:100},save(){},stCap:()=>100};
const ctx={game,wallet,toast(){},weather:{rain:1},getMode:()=>'walk',atlas:{panel:{}},__P:{x:0,y:0,z:0},ground:()=>0};
let c=makeCare(ctx);
function buttons(id){
  let rows=[];
  c.visit(id,(_,msg,items=[])=>{rows=items;});
  return rows;
}
function complete(...ids){
  for(const id of ids){
    const rows=buttons(id);
    assert.equal(rows.length,1,id);
    rows[0][1]();
  }
}
const random=Math.random;
try{
  Math.random=()=>0;
  for(let i=0;i<500;i++)c.tick(.2);
}finally{Math.random=random;}
assert.equal(c.s.kind,'cold');
assert.equal(buttons('pay').length,0);
const take=buttons('register')[0][1];
take();take();
assert.equal(wallet.money,105);
c=makeCare(ctx);
assert.equal(c.s.step,'doctor');
complete('doctor','lab','pay','pharmacy');
assert.equal(c.s.kind,'well');
assert.equal(wallet.money,85);
assert.equal(time,15);
c.injure();
c.escort();
assert.equal(buttons('triage').length,0);
c.arrive();
complete('triage');
assert.equal(c.s.helped,1);
assert.equal(c.s.kind,'hurt');
complete('triage','scan','treat','observe','nurse','rest');
assert.equal(time,105);
assert.equal(game.S.st,100);
assert.equal(wallet.money,40);
complete('checkin','measure','report');
complete('register','doctor','lab','pay');
assert.equal(wallet.money,0);
assert.equal(c.s.visits,4);
let aid;
c.visit('register',(_,msg,items)=>{aid=items[0][1];});
aid();
assert.equal(c.s.step,'register');
aid();
assert.equal(c.s.step,'doctor');
assert.equal(wallet.money,0);
c.escort();c.rescue();
assert.equal(makeCare(ctx).s.escort,false);
assert.equal(c.s.helped,1);
console.log('中山医院 · 门急诊、体检、陪送、救援、存档与费用测试通过');

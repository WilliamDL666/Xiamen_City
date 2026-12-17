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
assert.equal(c.s.step,'doctor');
assert.match(c.bill(),/应付 ¥13/);
complete('doctor');
c=makeCare(ctx);
const take=buttons('pharmacy')[0][1];
take();take();
assert.equal(wallet.money,97);
assert.equal(c.s.kind,'well');
c.injure('fall');c.escort();
assert.equal(buttons('triage').length,0);
c.arrive();
complete('triage');
assert.equal(c.s.helped,1);
assert.equal(c.s.step,'bone');
complete('bone','scan');
assert.equal(wallet.money,69);
assert.equal(c.s.kind,'well');
c.injure('crash');
complete('triage','scan');
assert.equal(wallet.money,69);
assert.equal(c.target().place,'输液区');
complete('observe');
assert.equal(wallet.money,24);
assert.equal(game.S.st,100);
assert.match(c.bill(),/实付 ¥45/);
complete('checkin','measure','report');
assert.equal(wallet.money,4);
complete('nurse');
let aid;
c.visit('rest',(_,msg,items)=>{aid=items[0][1];});
aid();
assert.equal(c.s.step,'rest');
aid();
assert.equal(c.s.kind,'well');
assert.equal(wallet.money,4);
assert.equal(c.s.visits,5);
c.escort();c.rescue();
assert.equal(makeCare(ctx).s.escort,false);
assert.equal(c.s.helped,1);
saves.set('xm.zs.care1',JSON.stringify({kind:'cold',step:'pharmacy'}));
c=makeCare(ctx);
complete('pharmacy');
assert.equal(wallet.money,4);
console.log('中山医院 · 三类分诊和结算、体检、住院、陪送、救援、存档兼容测试通过');

import test from 'node:test';
import assert from 'node:assert/strict';
import {impactAt,accrue,condition,estimate,wearBook} from '../../v2/car_wear.js';

test('速度门槛与车体方位',()=>{
  for(const speed of [0,NaN,2.5,-2.2])assert.equal(impactAt({speed,f:1,r:0}),undefined);
  for(const [f,r,part] of [[1,.5,'nose'],[-1,.4,'tail'],[.16,1,'lf'],[-.5,1,'lr'],[0,-1,'rf'],[-.3,-1,'rr']]){
    const a=impactAt({speed:6,f,r}),b=impactAt({speed:26,f,r});
    assert.equal(a.part,part);assert.equal(b.part,part);
    assert.ok(b.level>a.level);
    const w=accrue(accrue({},b),b);
    assert.equal(w[part].n,Math.min(100,b.level*2));
  }
});
test('轻擦不影响动力，高速正面和侧向损伤分别影响动力及转向',()=>{
  const front=impactAt({speed:35,f:1,r:.8});
  const side=impactAt({speed:30,f:-.49,r:-1});
  assert.equal(condition(accrue({},impactAt({speed:3,f:1,r:0}))).vmax,1);
  const w=accrue({},front);assert.ok(w.power&&w.lamp);
  assert.ok(condition(w).vmax<1);
  const d=accrue({},side);assert.ok(d.axle&&d.glass);assert.ok(condition(d).turn<1);
  assert.ok(impactAt({speed:20,f:1,r:0,sturdy:.5}).level<impactAt({speed:20,f:1,r:0}).level);
});
test('独立车档、重载、差额、余额、一次扣款、结算与恢复',()=>{
  const data=new Map(),fake={setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)};
  const a=wearBook(fake);a.hit('mint',impactAt({speed:16,f:.1,r:-1}));
  const b=wearBook(fake),wallet={money:0,spend(n){if(this.money<n)return false;this.money-=n;return true}};
  assert.deepEqual(b.get('mint'),a.get('mint'));assert.deepEqual(b.get('sport'),{});
  const {total}=estimate(b.get('mint'),0,true);
  assert.equal(total,25+estimate(b.get('mint'),0,false).total);
  assert.equal(b.repair('mint',0,true,total,wallet),false);
  wallet.money=total;
  assert.equal(b.repair('mint',0,true,total-1,wallet),false);
  assert.equal(wallet.money,total);
  assert.equal(b.repair('mint',0,true,total,wallet).paid,total);assert.equal(wallet.money,0);
  assert.deepEqual(wearBook(fake).get('mint'),{});assert.equal(b.repair('mint',0,true,total,wallet),false);
});
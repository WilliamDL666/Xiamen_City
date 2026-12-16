import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clearPearl,radiusAt,pearl,podiumY,glassY,topY,orbR} from '../../v2/pearl_plan.js';
import {terrace} from '../../v2/hillside.js';

test('保留气象台路和海上明珠南侧小楼，场地只替换三栋泛用体块',()=>{
  let removed=[],kept=false;
  for(const i of [-4,-5])for(const j of [-18,-19]){
    const d=JSON.parse(readFileSync(new URL('../../v2/data/c/'+i+'_'+j+'.json',import.meta.url),'utf8'));
    const before=d.b,roads=JSON.stringify(d.car);clearPearl(d,i,j);
    assert.equal(JSON.stringify(d.car),roads);
    removed.push(...before.filter(b=>!d.b.includes(b)).map(b=>b.p[0].join(',')));
    kept||=d.b.some(b=>b.n==='海上明珠');
    for(const [x,z,type] of d.t)assert.ok(type!==0||Math.hypot(x-pearl[0],z-pearl[1])>radiusAt(0));
  }
  assert.equal(kept,true);
  assert.deepEqual(removed.sort(),['-1023.8,-4640.3','-1012.2,-4621.4','-1057.1,-4598.3'].sort());
});
test('塔顶按海拔计算，白色球顶与塔体相接',()=>{
  assert.equal(topY,195);assert.ok(podiumY>100&&topY-podiumY<100);
  assert.ok(topY-orbR*2<glassY&&glassY<topY-orbR);
  assert.ok(radiusAt(0)>radiusAt(.3)&&radiusAt(1)>radiusAt(.3)*2);
});
test('坡道碰撞和三角面一致，地脊处不会切穿地面',()=>{
  const ground=(x,z)=>Math.max(0,1-Math.abs(x-.5)*2-Math.abs(z-.5)*2);
  const t=terrace([0,1,2],[0,1,2],ground);
  assert.ok(t.height(.5,.5)>ground(.5,.5));assert.equal(t.height(2.1,2),null);
  t.faces(([a,b,c,d])=>{
    for(const tri of [[a,b,c],[a,c,d]]) {
      const [x,y,z]=a.map((_,i)=>tri.reduce((v,n)=>v+n[i]/3,0));
      assert.ok(Math.abs(y-t.height(x,z))<1e-8);
    }
  });
});

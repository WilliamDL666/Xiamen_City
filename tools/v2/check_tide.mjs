import {test} from 'node:test';
import assert from 'node:assert/strict';
import {shores,coastPoint,sandLevel,flight,tideHeight,rampSand} from '../../v2/tide_plan.js';
test('十二段潮间带使用当地岸线方向，朝向保持正交',()=>{
  assert.equal(shores.length,12);
  for(const s of shores){
    const [x,z]=coastPoint(s,0,0);assert.equal(x,s[1]);assert.equal(z,s[2]);
    const [x1,z1]=coastPoint(s,7,24);assert.ok(Math.abs(Math.hypot(x1-x,z1-z)-25)<1e-8);
  }
});
test('潮位连续过零点，飞鹭的两端准确回到沙面，翼折叠',()=>{
  for(let m=-1;m<31*1440;m+=5){
    const h=tideHeight(m);assert.ok(h>.48&&h<1.19);assert.ok(Math.abs(tideHeight(m+1)-h)<.003);
  }
  for(const q of [-1,1])for(let i=0;i<=100;i++){
    const {x,z,y,fold}=flight(i/100,q,.83);
    if(!i||i===100){assert.ok(Math.abs(x)<1e-12);assert.equal(z,0);assert.equal(y,0);assert.equal(fold,0);}
    else {assert.ok(z>=0&&y>=0&&y<=5.21&&fold<=1&&fold>=0);}
  }
});
test('贝壳贴坡按三角形插值，只有与沙滩相邻的海底顶点允许抬高',()=>{
  const plane=(x,z)=>.4*x-.3*z+5;
  for(const [x,z] of [[.4,.5],[13,27.82],[-2.71,15.13]])
    assert.ok(Math.abs(sandLevel(plane,x,z)-plane(x,z))<1e-10);
  const ground=(x,z)=>x===6636&&z===-100?.82:-5;
  const patch=(X,Z)=>{
    const heights=Array.from({length:9},(_,i)=>ground(X+i%3*4,Z+Math.floor(i/3)*4));
    rampSand({getX:i=>X+i%3*4,getZ:i=>Z+Math.floor(i/3)*4,getY:i=>heights[i],setY:(i,h)=>{heights[i]=h},count:9},ground,2,4);
    return heights;
  };
  const a=patch(6624,-104),b=patch(6632,-104);
  assert.equal(a[5],b[3]);assert.equal(a[5],-.171);assert.equal(a[4],-5);assert.equal(b[4],.82);
});

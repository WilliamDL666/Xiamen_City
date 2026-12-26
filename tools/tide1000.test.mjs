// 运行 node --test tools/tide1000.test.mjs，不启动图形界面。
import test from 'node:test';
import assert from 'node:assert/strict';
import {pool} from '../v2/tire_wake.js';
import {blueHours} from '../v2/tide_coast.js';
import {followMotion} from '../v2/figure_breeze.js';

test('轮胎与路面使用的积水场在负坐标、格点附近连续，干路无水',()=>{
  let deep=0,dry=0;
  for(let x=-245;x<330;x+=.1){
    const f=pool(x,-3359,1);
    assert.ok(f>=0&&f<=1);
    assert.equal(pool(x,-3359,.17),0);
    assert.ok(Math.abs(pool(x+.00001,-3359,1)-f)<.001);
    assert.ok(pool(x,-3359,.61)<=f);
    if(f>.9)deep++;
    if(f===0)dry++;
  }
  assert.ok(deep>50&&dry>50);
});

test('蓝眼泪按游戏日排期，两轮不重叠且不因读档改变',()=>{
  const times=new Set();
  for(let d=0;d<365;d++){
    const [a,b]=blueHours(d);
    assert.deepEqual([a,b],blueHours(d));
    assert.ok(a>=1140&&a+93<b&&b+93<=1440);
    times.add(a);
  }
  assert.ok(times.size>=20);
});

test('衣摆和发梢独立回弹，切换暂停和跑步后保持有限角度',()=>{
  const joint=()=>({rotation:{set(x,y,z){Object.assign(this,{x,y,z})}}});
  const fabric=joint(),r={fringe:joint(),tail:joint(),hips:{getObjectByName:()=>fabric},head:{getObjectByName:()=>null}};
  for(let i=0;i<220;i++)followMotion(r,i/60,i*.12,true,true,false,false,false);
  const angle=r.tail.rotation.x;
  assert.ok(Math.abs(angle)>.001&&Math.abs(angle)<.45);
  assert.ok(Math.abs(fabric.rotation.x)>.001);
  followMotion(r,3000,0,false,false,false,false,false);
  assert.ok(Math.abs(r.tail.rotation.x)<.5);
  for(let i=0;i<120;i++)followMotion(r,3000+i/60,0,false,false,false,true,false);
  assert.ok(Math.abs(fabric.rotation.x)<.0001);
});

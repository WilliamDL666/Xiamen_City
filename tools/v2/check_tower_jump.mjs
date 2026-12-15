import test from 'node:test';
import assert from 'node:assert/strict';
import { skyMotion, jumpTime, slideTime } from '../../v2/sky_motion.js';

test('蹦极只在台外下降，弹起后回到原点，关闭时无位置跳变',()=>{
  let deepest=0, rise=0, last=skyMotion(0);
  for(let i=1;i<=Math.ceil(jumpTime*240);i++){
    const m=skyMotion(i/240);
    assert.ok(m.down>=-1e-6 && m.down<115 && Math.abs(m.v)<38);
    assert.ok(Math.abs(m.down-last.down)<.16 && Math.abs(m.out-last.out)<.04);
    if(m.down>.01)assert.ok(m.out>=1.99);
    deepest=Math.max(deepest,m.down);
    if(i<11*240) rise=Math.max(rise,deepest-m.down);
    last=m;
  }
  assert.ok(rise>30&&deepest>90);
  assert.ok(last.done && last.down===0 && Math.abs(last.out+1.36)<1e-5);
});

test('各种帧率的最后一帧都能稳定结束，速降落点在裙房外侧',()=>{
  for(const fps of [15,24,30,60,120,144]){
    for(const slide of [true,false]){
      const time=slide?slideTime:jumpTime;
      let m=skyMotion(0,slide,245.5);
      for(let t=1/fps;t<time+.1;t+=1/fps){
        const prev=m;m=skyMotion(t,slide,245.5);
        if(slide){
          assert.ok(m.down>=prev.down && m.out>=prev.out);
          if(m.down>200)assert.ok(m.out>32);
        }
        if(m.done)break;
      }
      assert.ok(m.done && m.down===(slide?245.5:0));
      assert.ok(Math.abs(m.v)<1e-8);
    }
  }
});

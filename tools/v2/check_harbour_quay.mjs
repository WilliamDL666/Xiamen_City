import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {legacyQuay,blocks,edge,length,alleys} from '../../v2/harbour_plan.js';
const data=name=>JSON.parse(readFileSync(new URL('../../v2/data/'+name+'.json',import.meta.url),'utf8'));

test('只替换压到避风坞东岸的八个普通地块，具名楼宇不参与替换',()=>{
  const q=[-4,-3].flatMap(i=>data('c/'+i+'_0').b).filter(legacyQuay);
  assert.equal(q.length,8);
  assert.ok(q.every(b=>!legacyQuay({...b,n:'保留楼宇'})));
});

test('栈道和原水岸同向，两头接回原驳岸',()=>{
  const ring=data('world').lmk.shapowei.ring;
  assert.deepEqual(edge.slice(0,2),ring[21]);
  const [x,z,a]=edge;
  assert.ok(Math.hypot(x+length*Math.cos(a)-ring[20][0],z-length*Math.sin(a)-ring[20][1])<.001);
  assert.ok(blocks.every(b=>b.front<=-6&&b.front-b.back>3&&b.back>=-17));
});

test('临水行人路线和七条巷道宽度足够，24 张招牌不重名',()=>{
  assert.equal(blocks.length,24);assert.equal(new Set(blocks.map(b=>b.name)).size,24);
  assert.equal(alleys.length,7);
  for(const x of alleys)for(const {u,w} of blocks)assert.ok(x<u-1.1||x>u+w+1.1);
  for(const [i,b] of blocks.entries()){
    if(i>0)assert.ok(b.u>blocks[i-1].u+blocks[i-1].w);
    assert.ok(b.front+1.67<-3.74);
  }
});

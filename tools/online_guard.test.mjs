// node --test tools/online_guard.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../v2/gl_guard.js',import.meta.url),'utf8');
function fixture({again=false,saved=true,storage=true}={}) {
  const el=new EventTarget(), entries=new Map(), tasks=new Map(), log=[];
  if(again)entries.set('xm_gl_reload','1');
  let next=0,overlay;
  const box=()=>({
    style:{},setAttribute(){},addEventListener(){},
    replaceChildren(...items){this.children=items},
    appendChild(item){this.children.push(item)}
  });
  const doc={createElement:box,body:{appendChild(v){overlay=v}}};
  const store={
    getItem:k=>entries.get(k),
    setItem(k,v){if(!storage)throw Error('拒绝写入');entries.set(k,v)}
  };
  const sandbox={location:{search:''},performance:{now:()=>0},
    window:{xmArchives:{flush(){log.push('save');return saved}}},
    setTimeout:(fn,ms)=>{tasks.set(++next,{fn,ms});return next},clearTimeout:n=>tasks.delete(n)};
  const make=vm.runInNewContext(source.replace('export function guardGL','function guardGL')+'\nguardGL',sandbox);
  const guard=make({domElement:el},{doc,store,reload(){log.push('reload')}});
  return {guard,log,entries,
    loss(){const e=new Event('webglcontextlost',{cancelable:true});el.dispatchEvent(e);assert.ok(e.defaultPrevented)},
    restore(){el.dispatchEvent(new Event('webglcontextrestored'))},
    drain(){while(tasks.size){const [n,t]=tasks.entries().next().value;tasks.delete(n);t.fn()}},
    button(){return overlay.children.at(-1)}
  };
}
for(const restore of [true,false]){
  test(restore?'恢复事件被合并为一次重开':'没有收到恢复信号也只重开一次',()=>{
    const f=fixture();
    f.loss();f.loss();
    assert.equal(f.guard.state,'lost');
    assert.equal(f.entries.get('xm.lightOnce'),'1');
    if(restore){f.restore();f.restore()}
    f.drain();f.restore();f.drain();
    assert.deepEqual(f.log,['save','reload']);
  });
}
for(const state of [{again:true},{saved:false},{storage:false}]){
  test('无法安全重开时只显示手动入口 '+JSON.stringify(state),()=>{
    const f=fixture(state);
    f.loss();f.restore();f.drain();
    assert.equal(f.guard.state,'hand');
    assert.deepEqual(f.log,['save']);
    assert.equal(typeof f.button().onclick,'function');
    f.button().onclick();
    assert.deepEqual(f.log,['save','save','reload']);
  });
}

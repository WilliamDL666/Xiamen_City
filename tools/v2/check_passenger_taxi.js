// 在临时浏览器上下文的 qa995.localhost/v2/?living=1&notitle&nowarm 中运行
// await (await import('../tools/v2/check_passenger_taxi.js')).checkTaxi()
import {ENTRANCES} from '../../v2/entrances.js';
const assert=(ok,why)=>{if(!ok)throw Error(why)};
const wait=()=>new Promise(done=>setTimeout(done,70));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export async function checkTaxi(matrix=true){
  assert(/^qa\d+\.localhost$/.test(location.hostname)&&window.islandLifeSlot,'请使用隔离测试档');
  const v=window.__v2,c=v.ctx,t=c.taxi,w=c.wallet;
  assert(!t.busy&&!w.infinite&&!JSON.parse(localStorage.getItem('xm.taxiReserve')),'需要空闲、有限资金的测试档');
  const malls=['mall_main','mixc_main','sm1_main','sm2_main','sm2_red','sm2_blue'];
  const entries=ENTRANCES.filter(e=>malls.includes(e.id)).map(({id,name,stand})=>({id,n:name,x:stand[0],z:stand[1]}));
  const stores=c.hypermarket.stores.map(s=>{
    const dest=t.find(s.name).find(d=>d.n===s.name);
    const gate=s.mall?entries.find(e=>e.id===(s.id==='sm'?'sm1_main':'mixc_main')):s;
    assert(dest&&distance(dest,gate)<.01,'门店迎客点错误 '+s.name);
    return {id:s.id,...dest};
  });
  assert(stores.length===5&&entries.length===6&&t.find('超市').slice(0,5).every(o=>o.t==='大型商超'),'搜索门店不全');
  for(const [key,id] of [['沃尔玛','sm'],['Ole','mixc'],['鲜港','wuyuan'],['悦邻','lianban'],['山姆','huli']]){
    assert(distance(t.find(key)[0],stores.find(s=>s.id===id))<.01,key+' 未优先使用商超门口');
  }
  const places=[...stores.filter(s=>!s.mall),...entries];
  const paths=[];
  if(matrix)for(const a of places)for(const b of places){
    if(a===b)continue;
    const q=t.plan(a,b);
    if(q.error){
      assert(distance(a,b)<300&&q.error.includes('步行'),a.id+' → '+b.id+' '+q.error);
      paths.push({from:a.id,to:b.id,error:q.error});continue;
    }
    for(const p of [q.drop,q.pick])assert(!c.blocked(p.x,p.z,c.ground(p.x,p.z)),'上下车点有障碍');
    const last=q.feed.pose(q.feed.len);
    assert(distance(last,q.at)<2&&Math.cos(last.yaw-q.at.yaw)>=.75,'司机到站方向不符');
    assert(q.entry+q.walk<distance(a,b)&&q.path.len>=32,'绕行过远');
    paths.push({from:a.id,to:b.id,pickup:q.entry,dropoff:q.walk,ride:Math.round(q.path.len)});
  }
  const ui=selector=>document.querySelector('#xm-taxi '+selector);
  async function book(name,tier){
    t.open();
    const input=ui('#xt-in');assert(input,'未进入叫车搜索 '+ui('main').innerText);
    input.value=name;input.dispatchEvent(new Event('input',{bubbles:true}));
    ui('[data-t="go0"]').click();await wait();
    assert(t.draft,'未能询价 '+name+' '+ui('main').innerText);
    t.action('tier'+tier);
    const quoted=+ui('.chosen em').innerText.slice(1);
    await t.request();
    assert(t.order?.price===quoted&&t.order.driver.plate,'派车未成功 '+ui('output').innerText);
    return quoted;
  }
  const start=stores.find(s=>s.id==='lianban');
  v.walk(start.x,start.z);
  const cash=w.money;
  const reserve=await book('沃尔玛',0);
  assert(w.money===cash-reserve,'预扣金额错误');
  t.cancel();t.cancel();
  assert(w.money===cash,'重复取消退款错误');
  const trips=[],changes=[];
  for(const [name,tier] of [['沃尔玛',0],['Ole',1],['悦邻',2]]){
    const before=w.money,quoted=await book(name,tier),r=t.order;
    const {pick}=r.q;
    v.walkAt(pick.x,pick.z,pick.yaw);
    for(let i=0;i<240&&r.state!=='wait';i++)v.step(.25);
    assert(r.state==='wait'&&distance(v.P,pick)<2,'司机未抵达上车点');
    t.board();v.step(.18,5);
    assert(r.state==='seated','未成功上车');
    if(!tier){
      v.step(.2,12);
      for(const destination of ['鲜港','沃尔玛']){
        const was=r.price,price=await book(destination,tier);
        assert(t.order===r&&before-w.money===price,'改签差额错误');
        changes.push({destination,was,price});
      }
    }
    const {drop}=r.q;
    const full=r.travelled+r.q.path.len-r.s;
    t.action('skip');
    for(let i=0;i<80&&t.busy;i++)v.step(.16);
    const receipt=t.history[0];
    assert(!t.busy&&receipt?.id===r.id&&receipt.paid===r.price&&before-w.money===r.price,'行程结算不符');
    assert(distance(v.P,drop)<.5&&Math.abs(receipt.travelled-full)<.1,'落客位置或总里程错误');
    t.action('rate5');t.close();
    trips.push({name:r.q.dest.n,driver:r.driver.driver,quoted,paid:receipt.paid,stars:receipt.stars});
  }
  return {paths,trips,changes,reserve,initial:cash,remaining:w.money};
}

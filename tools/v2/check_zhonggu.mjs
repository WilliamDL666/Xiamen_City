// 本地先在仓库根目录启动 http 服务，再用 node tools/v2/check_zhonggu.mjs [URL]。
// 用独立浏览器上下文跑正式地图，静音，不读取或更改玩家存档。
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:[process.cwd(),process.cwd()+'/raw/qa1212']}));
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',args:['--mute-audio']});
try {
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  if(process.env.LOCAL_THREE)await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',route=>route.fulfill({
    path:process.env.LOCAL_THREE+'/'+route.request().url().split('0.160.0/')[1],headers:{'Access-Control-Allow-Origin':'*'}
  }));
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    localStorage.setItem('xm.tut',JSON.stringify({done:true,tips:{garage:true,indoor:true}}));
    localStorage.setItem('xm.citySound','0');
  });
  const url=new URL(process.argv[2]||'http://127.0.0.1:8765/v2/');
  for(const flag of ['notitle','noresume','noautores'])url.searchParams.set(flag,'1');
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__v2?.ctx.roadGuide&&!window.__v2.ctx.deferLeft,null,{timeout:240000});
  const results=await page.evaluate(async()=>{
    const v=window.__v2,c=v.ctx;
    for(const z of [-1280,-700,-85])await v.city.loadAround(0,z,365);
    // 保留楼体、护栏、路灯等真实碰撞，临时隔离随机车流以复现同一行驶线。
    const zt=c.zhonggu,drive=v.drive;
    v.setMode('drive');
    const lanes=c.street.ST.lanes, tubes=lanes.filter(l=>l.tunnel), S=drive.S;
    const cars=c.traffic.cars.splice(0);
    try{
    let results=[];
    if(tubes.length!==4)throw Error('缺隧道车道');
    for(const l of tubes){
     const p=l.p,first=p[0],end=p.at(-1),near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
     const approach=lanes.filter(o=>!o.tunnel).sort((a,b)=>near(a.p.at(-1),first)-near(b.p.at(-1),first))[0].p;
     const departure=lanes.filter(o=>!o.tunnel).sort((a,b)=>near(a.p[0],end)-near(b.p[0],end))[0].p;
     const path=[...approach.slice(-4,-1),...p,...departure.slice(1,5)];
     const fail=[];
     for(let i=0;i<path.length-1;i++){
        const [x,z]=path[i],[u,w]=path[i+1], yaw=Math.atan2(u-x,w-z);
        for(let j=0;j<5;j++){
          const X=x+(u-x)*j/5,Z=z+(w-z)*j/5,y=zt.locate(X,Z)?.y??c.ground(X,Z);
          if(drive.hit(X,Z,yaw,y,true)&&fail.length<8)fail.push([i,X.toFixed(1),Z.toFixed(1),drive.lastHit]);
        }
     }
     const [x,z]=path[0], yaw=Math.atan2(path[1][0]-x,path[1][1]-z);
     Object.assign(S,{x,z,yaw,y:c.ground(x,z),steer:0,v:7,vy:0,on:true});
     let i=0,steps=0,stalled=0,worst=0,minY=999;
     for(;steps<6000&&i<path.length-1;steps++){
       const distance=j=>Math.hypot(path[j][0]-S.x,path[j][1]-S.z);
       while(i<path.length-1&&distance(i)<6.8)i++;
       const da=Math.atan2(path[i][0]-S.x,path[i][1]-S.z)-S.yaw,ang=Math.atan2(Math.sin(da),Math.cos(da));
       drive.update(.035,{KeyW:S.v<10,KeyA:ang>.025,KeyD:ang<-.025});
       if(i%10===0)drive.camera(v.camera,.035,true);
       const q=zt.locate(S.x,S.z);if(q)worst=Math.max(worst,Math.abs(q.y-S.y));minY=Math.min(minY,S.y);
       if(Math.abs(S.v)<1&&++stalled>10)break;
     }
     results.push({L:p.length,fail,i,last:path.length-1,steps,worst,minY,stalled,end:[S.x,S.y,S.z,drive.lastHit]})
    }
    return results
    }finally{c.traffic.cars.push(...cars)}
  });
  console.table(results);
  for(const r of results){
    assert.equal(r.i,r.last,'没有驶出隧道');
    assert.deepEqual(r.fail,[],'沿车道出现碰撞');
    assert.ok(r.minY<0&&r.worst<.35,'隧道行车高度异常');
  }
  assert.deepEqual(errors,[]);
} finally {await browser.close()}

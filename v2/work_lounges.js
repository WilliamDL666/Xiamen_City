// 两栋楼用 data/c/3_-22:b16、7_-20:b1 原地块。沿街中点为局部原点，向内为 -z。
const specs=[
 {id:'island_net',name:'岛屿电竞网咖',short:'岛屿网咖',aliases:['网吧','网咖','电竞馆','上网','电脑游戏','电玩'],
  info:'从绿白遮阳篷下走进网咖。左边现磨咖啡，右边办理上机卡。前区 20 个散座，后区 20 个组队机位，直接到电脑前也能上机。',
  X:784.3,Z:-5471.85,a:1.7783,w:28,d:21,h:9.5,parcel:[773.525,-5469.7],net:true},
 {id:'hai_office',name:'海岚商务中心',short:'海岚办公楼',aliases:['办公楼','写字楼','上班','打工','办公室','文员','商务中心'],
  info:'走进大厅，穿过金色灯带下的通道。后方工位可接文员班，右侧玻璃会议室可接会议筹备班，按完成情况领薪。',
  X:1796.5,Z:-5025.9,a:.2557,w:30,d:22,h:66.2,parcel:[1793.55,-5037.1]}
];
export function workDestinations(){
  return specs.map(({id,name,short,aliases,info,X,Z,a})=>({id,name,short,aliases:[...aliases],info,
   x:X+4*Math.sin(a),z:Z+4*Math.cos(a),yaw:a+Math.PI}));
}
// 在第一批街区载入之前登记，避免草丛和树干先于门厅生成。
export function reserveWorkPlazas(ctx){
  if(ctx.workPlots)return ctx.workPlots;
  const nav=workDestinations(),sites=specs.map((o,i)=>{
    const c=Math.cos(o.a),s=Math.sin(o.a),world=(x,z)=>[o.X+x*c+z*s,o.Z-x*s+z*c];
    const local=(x,z)=>[(x-o.X)*c-(z-o.Z)*s,(x-o.X)*s+(z-o.Z)*c];
    const path=o.net?9.83:13.45;
    const ring=[[-o.w/2,-.2],[o.w/2,-.2],[o.w/2,2.14],[4.5,2.14],[4.5,path],[-4.5,path],[-4.5,2.14],[-o.w/2,2.14]].map(p=>world(...p));
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    (ctx.plazas??=[]).push({ch:'foot',rings:[ring],clear:true,bb:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]});
    return {...o,...nav[i],world,local,path,y:ctx.ground(o.X,o.Z)+.158,fixtures:[],points:[]};
  });
  const previousNoTree=ctx.noTree;
  ctx.noTree=(x,z,r)=>{
    for(const o of sites){
      if(Math.abs(x-o.X)+Math.abs(z-o.Z)>50)continue;
      const [u,v]=o.local(x,z);
      if(v>=-o.d&&v<=o.path+2.8&&Math.abs(u)<(v<=3?o.w/2:7.2))return true;
    }
    return !!previousNoTree?.(x,z,r);
  };
  return ctx.workPlots=sites;
}
export function installWorkLounges(ctx){
  if(ctx.workLounges)return ctx.workLounges;
  const sites=reserveWorkPlazas(ctx);
  for(const o of sites)o.y=ctx.ground(o.X,o.Z)+.158;
  let active=null,busy=false,loading=false,ui,models,interact;
  const api=ctx.workLounges={sites,get active(){return active},target,
    get ready(){return !!models},get busy(){return busy},
    get panel(){return ui?.panel},get pc(){return ui?.pc},open:()=>target()?.f(),close:()=>ui?.close()};
  const near=(o,x,z,y)=>Math.abs(x-o.X)+Math.abs(z-o.Z)<65&&y>o.y-1.6&&y<o.y+5.8;
  const inside=(o,x,z)=>Math.abs(x)<o.w/2&&z>=-o.d&&z<=0;
  const reach=(o,x,z)=>inside(o,x,z)||z>=0&&(z<=2.9&&Math.abs(x)<o.w/2||z<=o.path&&Math.abs(x)<3.5);
  function floor(x,z,y){
    for(const o of sites)if(o.root&&near(o,x,z,y)){
      const [u,v]=o.local(x,z);
      if(reach(o,u,v))return o.y-.12*Math.min(1,Math.max(0,v-1.8));
    }
    return null;
  }
  (ctx.surfaces??=[]).push(floor);
  (ctx.freeZones??=[]).push((x,z,y)=>floor(x,z,y)!==null);
  (ctx.blockers??=[]).push((x,z,y)=>{
    for(const o of sites)if(o.root&&near(o,x,z,y)){
      const [u,v]=o.local(x,z);
      if(Math.abs(u)>o.w/2+.25||v< -o.d-.2||v>o.path+.15)continue;
      if(v<.19&&(Math.abs(u)>o.w/2-.24||v< -o.d+.26||v>-.22&&Math.abs(u)>1.87))return true;
      if(o.fixtures.some(([a,b,c,d])=>Math.abs(u-a)<c&&Math.abs(v-b)<d))return true;
    }
    return false;
  });
  function available(){
    return !busy&&!ctx.cutscene&&!ctx.living?.visible&&!ctx.phoneUI?.open&&!ctx.work?.cur?.()&&
      !ctx.taxi?.visible&&!document.querySelector('dialog[open]')&&ctx.getMode?.()==='walk';
  }
  function target(){
    if(!active||!available()||!ctx.__P)return;
    const [u,v]=active.local(ctx.__P.x,ctx.__P.z);
    if(!inside(active,u,v))return;
    let hit,dist=Infinity;
    for(const p of active.points){
      const d=Math.hypot(u-p.x,v-p.z);
      if(d<dist&&d<p.r){dist=d;hit=p;}
    }
    if(!hit)return;
    const o=active;
    return {label:hit.text,f:async()=>{
      if(!available()||o!==active)return;
      busy=true;
      try{
        if(!ui){
          const {deskPanel}=await import('./work_lounge_jobs.js?v=1012');
          ui=deskPanel(ctx);
        }
        if(o===active&&ctx.getMode?.()==='walk')ui.open(o,hit);
      }catch(e){console.error('场馆服务台',e);ctx.toast?.('服务台加载失败','请稍后重试');}
      finally{busy=false;}
    }};
  }
  if(ctx.atlas){
    const prior=ctx.atlas.local;
    ctx.atlas.local=()=>target()||prior?.();
  }
  (ctx.fTake??=[]).push(()=>!!ui?.panel?.open);
  // 近景只构建一次。每个场地单独控制幕墙、内景、门扇的可见性。
  api.loading=import('./work_lounge_models.js?v=1012').then(m=>{
    for(const o of sites){
      const root=m.exterior(ctx.THREE,o);
      root.userData.noFarCull=true;
      root.position.set(o.X,o.y,o.Z);root.rotation.y=o.a;root.visible=false;
      ctx.city.hideAt(...o.parcel,1.12);
      ctx.scene.add(root);root.updateMatrixWorld(true);o.root=root;
    }
    models=m;
  }).catch(e=>console.error('网咖与办公楼建造失败',e));
  (ctx.onFrame??=[]).push(dt=>{
    if(!models)return;
    const c=ctx.camera.position,p=ctx.__P,walk=p&&ctx.getMode?.()==='walk';
    let next=null;
    for(const o of sites){
      const far=Math.hypot(c.x-o.X,c.z-o.Z),nearP=walk&&near(o,p.x,p.z,p.y);
      o.root.visible=far<(o.net?1700:3700)||nearP;
      const close=nearP||far<100&&Math.abs(c.y-o.y)<24;
      if(close&&!o.room){
        o.room=models.interior(ctx.THREE,o);o.root.add(o.room);o.root.updateMatrixWorld(true);
      }
      if(o.room)o.room.visible=!!close;
      if(!close)continue;
      const [x,z]=nearP?o.local(p.x,p.z):[55,55];
      if(inside(o,x,z))next=o;
      // 门扇有玩家靠近就打开，冲刺和快速到达时保证门洞无遮挡。
      const want=Math.abs(x)<3.4&&Math.abs(z)<4.4;
      o.open=Math.max(0,Math.min(1,o.open+(want?1:-1)*Math.min(.32,(dt||.016)*3.4)));
      if(want&&Math.abs(z)<1.45)o.open=1;
      for(const d of o.doors)d.position.x=d.userData.side*o.open*2.12;
    }
    if(active!==next){
      if(active)ui?.close();active=next;
      if(active){
        ctx.toast?.(active.name,active.net?'左侧水吧 · 右侧前台 · 前区散座 · 后区组队':'后方工位与右侧会议室可接工作');
        if(!loading){loading=true;import('./work_lounge_jobs.js?v=1012').then(m=>{if(!ui)ui=m.deskPanel(ctx)}).catch(()=>{loading=false});}
      }
    }
    ui?.tick(dt||0);
  });
  return api;
}

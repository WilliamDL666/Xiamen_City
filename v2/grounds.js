// 城内步行区和独立园区共用门口、场景加载、行人、碰撞与昼夜变化。
// 独立场景沿用原地点的平面坐标，退出恢复原来的落脚点和朝向。
import {fitout} from './arcade_kit.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';

export function grounds(ctx){
  const T=ctx.THREE,all=[],doors=[],A=ctx.atlas;
  function gate(x,z,label,f,r=3,y=ctx.ground(x,z)){doors.push({x,y,z,label,f,r});}
  function place(x,y,z,yaw=Math.PI){
    const p=ctx.__P;
    ctx.sharedBike?.release();A.close();
    Object.assign(p,{x,y,z,yaw,pitch:0,vy:0,air:false,jT:0});
  }
  function site(id,title,X,Z,w,d,build,Y=0){
    const s={id,title,X,Z,w,d,Y,build,actions:[],obs:[],seats:[],walkers:[],ticks:[],active:false,parts:[]};
    s.goto=(x,z,a=Math.PI)=>place(X+x,Y+.02,Z+z,a);
    s.open=(x=0,z=d-6,a=Math.PI)=>{
      const p=ctx.__P;
      if(!s.active)s.back=[p.x,p.y,p.z,p.yaw];
      if(!s.root)load(s);
      s.goto(x,z,a);s.root.visible=true;s.active=true;
    };
    s.leave=()=>{if(!s.back)return;place(...s.back);s.active=false;s.root.visible=false;};
    all.push(s);return s;
  }
  function load(s){
    const {X,Y,Z,w,d}=s;
    const q=fitout(T,ctx.scene,s.title);
    s.root=q.root;q.root.position.set(X,Y,Z);
    const y=(x,z)=>Y?0:ctx.ground(X+x,Z+z);
    const stop=(x,z,W,D,h=3)=>s.obs.push([x,z,W*.5+.18,D*.5+.18,y(x,z),h]);
    const act=(x,z,label,f,r=2.7,h=y(x,z))=>s.actions.push({x:x+X,z:z+Z,label,f,r,y:Y+h});
    const person=(x,z,v=0,ry=0,sit=false,h=y(x,z))=>(sit?s.seats:s.walkers).push({x,y:h,z,v,ry});
    const tree=(x,z,H=5,flower=false)=>{
      const base=y(x,z);q.tube(x,base-.34,z,H*.037,H*.91,'#744734',7);
      for(let j=0;j<6;j++){
        const a=j*2.4,u=x+Math.sin(a)*H*.21,v=z+Math.cos(a)*H*.21;
        q.oval(u,base+H*(.72+.05*j),v,H*.236,H*.18,H*.226,
          (flower?['#b74656','#ef8190','#f4989c']:['#226058','#38825a','#74a949'])[j%3],7);
      }
      stop(x,z,.25,.25,H);
    };
    const lamp=(x,z,h=4)=>{
      if(s.id.startsWith('xmu_'))(s.lamps??=[]).push([x,z,h]);
      const a=y(x,z);q.tube(x,a-.12,z,.086,h,'#224457',7);q.tube(x,a,z,.17,.5,'#4a5955',7);
      q.tube(x,a+h-.57,z,.26,.52,'#fff4bb',8);q.tube(x,a+h-.05,z,.38,.09,'#794941',8);
    };
    const kit=Object.assign(q,{ctx,s,act,person,y,tree,lamp,stop,menu:A.menu,save:A.save,state:A.state,
      tick:f=>s.ticks.push(f),phase:()=>{q.flush();s.parts.push(q.root.children.at(-1));}});
    if(Y&&!s.world&&!s.enclosed){
      q.box(0,-.55,0,2*w+15,.55,2*d+15,'#9abf78');
      for(let i=0;i<48;i++){
        const a=i*Math.PI/24;
        if(s.id==='fantawild'&&Math.cos(a)>.2)continue;
        // 矩形乐园的边界必须逐边向外留出整片山体，避免山坡侵入四角的轨道。
        const r=/^ft[012]$/.test(s.id)?1/Math.max(Math.abs(Math.sin(a)),Math.abs(Math.cos(a))):1;
        q.oval(Math.sin(a)*(w+78)*r,-13,Math.cos(a)*(d+78)*r,77,29+13*Math.sin(i*9),72,i%2?'#447a70':'#51947c',8);
      }
      for(const a of [-1,1]){
        q.box(a*w,0,0,.5,1.64,d*2,'#327453');q.box(0,0,a*d,w*2,1.64,.5,'#327453');
      }
    }
    s.build(kit);s.onBuild?.();
    const n=q.root.children.length;q.flush();s.paint=q.root.children[n];
    for(const [people,pose] of [[s.walkers,'stand'],[s.seats,'sit']]){
      if(!people.length)continue;
      // 室外人物只在步行距离内交给显卡，建筑和路牌仍能远望。
      const group=new T.Group();q.root.add(group);
      // 同一排座位和同一小片看台合并。球场两端分别选择细节，保留原有服饰序号。
      const bins=new Map();
      for(let i=0;i<people.length;i++){
        const p=people[i];
        const key=people.length<48?0:Math.floor((p.x+31)/62)+512*Math.floor((p.z+31)/62);
        if(!bins.has(key))bins.set(key,[]);
        bins.get(key).push(p.v==null?{...p,v:i}:p);
      }
      const ims=[];
      for(const bin of bins.values())ims.push(...makeFolk(T).crowd(group,bin,pose).ims);
      const v=new T.Vector3();
      s.ticks.push(()=>{
        const cam=ctx.camera.position;
        if(s.local){const [a,b]=s.local(cam.x,cam.z);v.set(a,cam.y-Y,b);}
        else v.set(cam.x-X,cam.y-Y,cam.z-Z);
        for(const im of ims){
          const bs=im.boundingSphere;
          im.visible=v.distanceToSquared(bs.center)<(bs.radius+(bins.size>1?142:68))**2&&Math.abs(v.y)<(bins.size>1?126:78);
        }
      });
    }
  }
  const here=(s,x,z)=>Math.abs(x-s.X)<s.w+4&&Math.abs(z-s.Z)<s.d+4;
  const zone=(x,z,h)=>all.find(s=>s.Y&&!s.world&&s.root&&Math.abs(s.Y-h)<56&&here(s,x,z));
  ctx.surfaces.push((x,z,h)=>zone(x,z,h)?.Y??null);
  (ctx.freeZones??=[]).push((x,z,h)=>!!zone(x,z,h));
  ctx.blockers.push((x,z,h)=>{
    for(const s of all){
      if(s.world||!s.active||!here(s,x,z)||s.Y&&Math.abs(h-s.Y)>56)continue;
      const a=x-s.X,b=z-s.Z;
      if(s.Y&&(Math.abs(a)>s.w-.61||Math.abs(b)>s.d-.61))return true;
      if(s.obs.some(([u,v,w,d,y,H])=>Math.abs(a-u)<w&&Math.abs(b-v)<d&&h-s.Y>y-1.5&&h-s.Y<y+H))return true;
    }
    return false;
  });
  A.local=()=>{
    const p=ctx.__P;let best=1e8,hit;
    function consider(a){
      if(Math.abs(p.y-a.y)>2.35||Math.abs(p.x-a.x)>a.r)return;
      const d=Math.hypot(p.x-a.x,p.z-a.z);if(d<best&&d<a.r){hit=a;best=d;}
    }
    for(const a of doors)consider(a);
    for(const s of all)if(s.active)for(const a of s.actions)consider(a);
    return hit;
  };
  let time=0;
  ctx.onFrame.push(dt=>{
    const p=ctx.__P;if(!p)return;time+=dt;
    for(const s of all){
      const cam=ctx.camera.position,walk=ctx.getMode?.()==='walk';
      const active=s.contains?walk&&Math.abs(p.y-s.Y)<32&&s.contains(p.x,p.z):s.Y?walk&&Math.abs(p.y-s.Y)<60&&here(s,p.x,p.z):
        (Math.abs(cam.x-s.X)<s.w+170&&Math.abs(cam.z-s.Z)<s.d+170&&cam.y<260)||
        (walk&&p.y<160&&here(s,p.x,p.z));
      const visible=active||!!s.world&&Math.hypot(cam.x-s.X,cam.z-s.Z,cam.y*.62)<1120;
      if(visible&&!s.root)load(s);
      if(!s.root)continue;
      if(s.active&&!active)s.onExit?.();
      s.active=active;s.root.visible=visible;
      if(!visible)continue;
      const n=ctx.U.uNight.value;
      if(!s.enclosed)s.paint.material.color.setRGB(1-n*.55,.995-n*.52,1-n*.39);
      for(const f of s.ticks)f(dt,time,n);
    }
  });
  return ctx.grounds={site,gate,all,doors,place};
}

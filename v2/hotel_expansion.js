import {roomArt} from './hotel_wall.js?v=1012';
import {privateTable} from './hotel_table.js?v=1012';
import {hotelServices} from './hotel_services.js?v=1012';
import {furnishSky,styles} from './hotel_salons.js?v=1012';

// 独立的楼板与各店客梯共用朝向和原址。室内俯视不显示外壳，离层立即恢复。
export function installHotelFloors(ctx){
  const ui=ctx.atlas,T=ctx.THREE;
  let active=null,origin=null;
  const all=Object.keys(styles).map(id=>{
    const [hotel,title]=styles[id],root=new T.Group(),obs=[];
    root.name=hotel+' · '+title;root.userData.metroKeep=true;root.visible=false;
    ctx.scene.add(root);
    let built=false,rot=0,c=1,s=0;
    const local=(x,z)=>{const dx=x-root.position.x,dz=z-root.position.z;return {x:dx*c-dz*s,z:dx*s+dz*c};};
    const world=(x,z)=>({x:root.position.x+x*c+z*s,z:root.position.z-x*s+z*c});
    function inside(p){
      if(!p||active!==h||Math.abs(p.y-h.Y)>3.95)return false;
      const {x,z}=local(p.x,p.z);
      return Math.abs(x)<15.12&&z<4.2&&z> -21.2;
    }
    function ensure(){
      if(built)return root;
      const sea=id==='conrad',lake=id==='kempinski';
      const host=sea?ctx.towerA:lake?ctx.kempinski:ctx.kempinski.inns.byId(id);
      if(!host)return;
      const lobby=sea&&host.FL.find(f=>f.k==='lobby');
      const at=sea?host.L2W:host.world;
      const [u,v]=at(0,0),[a,b]=at(0,1);
      const [x,z]=sea?at(lobby.c[0],lobby.c[1]+7.5):at(0,lake?26:-4);
      h.Y=sea?lobby.y+18:host.Y+(lake?16.5:17);
      rot=Math.atan2(a-u,b-v);c=Math.cos(rot);s=Math.sin(rot);
      root.position.set(x,h.Y,z);root.rotation.y=rot;
      h.host=host;
      const block=(x,z,w,d)=>obs.push([x,z,w/2+.215,d/2+.215]);
      for(const sign of [-1,1])block(5*sign,-7.2,3.38,1.22);
      furnishSky(ctx,h,block);
      h.services=hotelServices(ctx,h,root);
      h.art=roomArt(ctx,h);
      root.updateMatrixWorld(true);
      built=true;return root;
    }
    function jump(x=0,z=1.28,yaw=Math.PI){
      if(!ensure())return false;
      const p=ctx.__P;
      if(!active)origin={x:p.x,y:p.y,z:p.z,yaw:p.yaw,pitch:p.pitch};
      if(active!==h){unload();active=h;root.visible=true;
        const exterior=h.host.landmark;
        if(exterior){h.wasVisible=exterior.visible;exterior.visible=false;}
      }
      Object.assign(p,world(x,z),{y:h.Y+.06,yaw:rot+yaw,pitch:0,air:false,vy:0,jT:0});
      return true;
    }
    const h={id,name:root.name,title,hotel,root,Y:0,obs,ensure,world,local,inside,jump};
    return h;
  });
  const byId=id=>all.find(h=>h.id===id),inside=p=>!!active?.inside(p);
  function unload(){
    if(!active)return;
    const {host,root,wasVisible}=active;
    root.visible=false;
    if(host.landmark)host.landmark.visible=wasVisible??true;
    active.dining?.reset();
    active=null;
  }
  function leave(){
    if(!active)return;
    unload();
    Object.assign(ctx.__P,origin,{air:false,jT:0,vy:0});origin=null;
  }
  function visit(id){
    if(!byId(id)?.jump())return false;
    ctx.toast?.(active.name,'正前方有饮品工坊与城市礼物柜台，参加人气活动赚小费。穿过中廊参观套房，身后客梯返回。');
    return true;
  }
  function target(p=ctx.__P){
    const h=active;
    if(!h?.inside(p))return;
    const service=h.services?.target(p);
    if(service)return service;
    const {x,z}=h.local(p.x,p.z);
    if(Math.abs(x)<2.43&&z>1.55)return {label:'客梯 · 返回来处',f:leave};
    if(z< -10.65&&x>4.5){
      const host=h.host;
      if(h.id==='conrad')return {label:'海景睡房 · 休息',f:()=>{
        if(!host.state().key)return ctx.toast?.('需要房卡','请前往康莱德 37F 前台办理入住');
        const r=ctx.game.sleep();ctx.toast?.('海景睡房',r.ok?'休息了 '+r.hours+' 小时，体力已恢复':r.msg);
      }};
      return {label:h.title+' · 入住与休息',f:host.suiteRest};
    }
    if(x< -4.5&&z< -11)return h.dining??=privateTable(ctx,h);
    if(Math.abs(x)<4.4&&z< -12.25)return h.art??=roomArt(ctx,h);
    if(Math.abs(x)>8&&z> -7.5)return {label:h.title+' · 客房茶饮',f:()=>ctx.hotelClub.drinks(h.id)};
  }
  ctx.freeZones.push((x,z,y)=>inside({x,z,y}));
  ctx.surfaces.push((x,z,y)=>inside({x,z,y})?active.Y+.06:null);
  ctx.blockers.push((u,v,y)=>{
    if(!active||Math.abs(y-active.Y)>4.6)return false;
    const {x,z}=active.local(u,v);
    if(Math.abs(x)>18||z< -24||z>7)return false;
    return Math.abs(x)>14.52||z>3.48||z< -20.46||active.obs.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d);
  });
  const prev=ui.local;
  ui.local=()=>inside(ctx.__P)?target():prev?.();
  ctx.onFrame.push(()=>{
    if(active&&!inside(ctx.__P)){unload();origin=null;}
  });
  return ctx.hotelFloors={all,byId,inside,visit,leave,target,get name(){return active?.name||'';}};
}

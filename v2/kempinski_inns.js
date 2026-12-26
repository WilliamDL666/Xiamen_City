// 每个门槛是原地标或楼座临街边的中心。+Z 向街，厅内 -Z 向客梯。
import {arrival} from './stay_arrival.js?v=1012';
import {suite} from './stay_suites.js?v=1012';
import {traceWestin} from './hotel_facades.js?v=1012';
import {hotelCourt} from './kempinski_court.js?v=1012';
import {HOTEL_SITES} from './kempinski_sites.js?v=1012';
import {entrance, tower, themes} from './kempinski_decor.js?v=1012';

const W=9.6,D=15,H=5.2;
// 给原 GLB 切出大堂和客房。逐面裁剪、插值保留原顶点属性，不触碰缓存中的几何体。
function openFacade(T,obj,root,porch=false){
  root.updateWorldMatrix(true,false);obj.updateWorldMatrix(true,true);
  const inv=root.matrixWorld.clone().invert(),p=new T.Vector3();
  const front=porch?4.13:.65;
  const box=[[0,W,1],[0,-W,-1],[1,9.29,1],[1,-.38,-1],[2,front,1],[2,-D,-1]];
  obj.traverse(m=>{
    if(!m.isMesh||porch&&m.name==='stone_lj')return;
    const g=m.geometry,mat=inv.clone().multiply(m.matrixWorld),attrs=Object.entries(g.attributes);
    if(!g.boundingBox)g.computeBoundingBox();
    const bb=g.boundingBox.clone().applyMatrix4(mat);
    if(bb.min.y>9.29||bb.max.y<-.38||bb.min.x>W||bb.max.x<-W||bb.min.z>front||bb.max.z<-D)return;
    const v=[],out=attrs.map(()=>[]);
    for(let i=0;i<g.attributes.position.count;i++){
      p.fromBufferAttribute(g.attributes.position,i).applyMatrix4(mat);
      const a=[p.x,p.y,p.z];
      for(const [,q] of attrs)for(let n=0;n<q.itemSize;n++)a.push(q[['getX','getY','getZ','getW'][n]](i));
      v.push(a);
    }
    function add(a){
      let n=3;
      for(let j=0;j<attrs.length;j++)for(let h=0;h<attrs[j][1].itemSize;h++)out[j].push(a[n++]);
    }
    function emit(poly){for(let j=2;j<poly.length;j++){add(poly[0]);add(poly[j-1]);add(poly[j]);}}
    const idx=g.index?.array;
    for(let i=0;i<(idx?.length??v.length);i+=3){
      let poly=[0,1,2].map(d=>v[idx?idx[i+d]:i+d]);
      for(const [axis,bound,sign] of box){
        if(!poly.length)break;
        const stay=[],discard=[];
        for(let k=0;k<poly.length;k++){
          const a=poly[k],b=poly[(k+1)%poly.length],da=(a[axis]-bound)*sign,db=(b[axis]-bound)*sign;
          (da>0?stay:discard).push(a);
          if((da>0)!==(db>0)){
            const t=da/(da-db),q=a.map((x,j)=>x+(b[j]-x)*t);stay.push(q);discard.push(q);
          }
        }
        emit(stay);poly=discard;
      }
    }
    if(!out[0].length){m.visible=false;return;}
    const res=new T.BufferGeometry();
    attrs.forEach(([name,a],i)=>res.setAttribute(name,new T.Float32BufferAttribute(out[i],a.itemSize)));
    res.computeBoundingSphere();m.geometry=res;
  });
}
export function hotelInns(ctx){
  const {THREE:T,atlas:ui}=ctx,all=HOTEL_SITES.slice(1).map(s=>{
    const {id,door:[X,Z],a}=s,theme=themes[id],Y=ctx.ground(X,Z)+.176,c=Math.cos(a),sn=Math.sin(a);
    const root=new T.Group();root.name=s.name;root.position.set(X,Y,Z);root.rotation.y=a;root.userData.metroKeep=true;ctx.scene.add(root);
    const world=(x,z)=>[X+c*x+sn*z,Z-sn*x+c*z],local=(x,z)=>[(x-X)*c-(z-Z)*sn,(x-X)*sn+(z-Z)*c];
    const levels=[],near=(u,v)=>Math.abs(u-X)<33&&Math.abs(v-Z)<33;
    const ensure=i=>levels[i]??=i?suite(T,root,id):arrival(T,root,s);
    const shell=theme.build?tower(T,root,s,theme):null;
    if(shell){
      const [x,z]=theme.build,p=shell.outline.map(([x,z])=>world(x,z));
      const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);
      (ctx.colliders??=[]).push({p,bb:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]});
      if(ctx.city?.hideAt)ctx.city.hideAt(x,z,3);else(ctx.cityHide??=[]).push({x,z,r:3});
    }
    const apronRing=[[-5.1,0],[5.1,0],[5.1,theme.apron+.37],[-5.1,theme.apron+.37]].map(([x,z])=>world(x,z));
    const ax=apronRing.map(p=>p[0]),az=apronRing.map(p=>p[1]);
    if(id!=='lujianghotel')ctx.plazas?.push({rings:[apronRing],ch:'foot',clear:true,bb:[Math.min(...ax),Math.min(...az),Math.max(...ax),Math.max(...az)]});
    const porch=entrance(T,root,s,theme);
    hotelCourt(ctx,root,id,Y,world,local);
    const distant=new T.Mesh(new T.BoxGeometry(19.23,9.42,.14),new T.MeshBasicMaterial({color:theme.dark}));
    distant.name=s.short+' · 远景玻璃';distant.position.set(0,4.57,0);root.add(distant);root.updateMatrixWorld(true);
    const floor=y=>y-Y>=H-.43?1:0;
    const within=(x,z)=>Math.abs(x)<W&&z<=.04&&z>=-D;
    function inside(p){
      if(!p||!near(p.x,p.z)||p.y-Y<-.68||p.y-Y>9.27)return false;
      return within(...local(p.x,p.z));
    }
    const approach=(x,z)=>z>0&&z<=theme.apron&&Math.abs(x)<2.55;
    (ctx.freeZones??=[]).push((u,v,y)=>{
      if(!near(u,v)||y-Y<-.76||y-Y>9.27)return false;
      const [x,z]=local(u,v);
      return within(x,z)||(!floor(y)&&approach(x,z));
    });
    ctx.surfaces.push((u,v,y)=>{
      if(!near(u,v)||y-Y<-1.2||y-Y>9.27)return null;
      const [x,z]=local(u,v),i=floor(y);
      return within(x,z)||(!i&&approach(x,z))?Y+i*H+.045:null;
    });
    (ctx.blockers??=[]).push((u,v,y)=>{
      if(!near(u,v)||y-Y<-1.28||y-Y>9.27)return false;
      const [x,z]=local(u,v),ax=Math.abs(x),i=floor(y);
      if(z>.03){
        if(z<.4&&ax<W&&(i||ax>1.85))return true;
        if(id==='lujianghotel')return z>5.04&&z<6.96&&(Math.abs(ax-2.6)<.89||Math.abs(ax-7)<.89);
        return z<theme.apron&&ax>2.82&&ax<3.78&&z>theme.apron-1.45;
      }
      if(within(x,z)){
        if(ax>W-.38||z<-D+.48||z>-.32&&(i||ax>1.85))return true;
        return ensure(i).obstacles.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d);
      }
      return !!shell&&ax<shell.w+.16&&z>=-shell.d-.16;
    });
    const key='stay_'+id,guest=()=>ui.state[key]>ctx.game.clock();
    const jump=(i=0,x=0,z=-12.1,yaw=0)=>{
      ensure(i);const [u,v]=world(x,z);
      Object.assign(ctx.__P,{x:u,y:Y+i*H+.045,z:v,yaw:a+yaw,pitch:0,air:false,vy:0,jT:0});
    };
    const toast=(a,b)=>ctx.toast?.(a,b);
    const buy=(n,p,st=0,mins=0,cd=0,food=false)=>{
      if(food)return ctx.tablePlay.eat({n,p,st,mins,cd,where:s.short,id:'bar_'+id});
      const r=ctx.game.consume({n,p,st,mins,cd,where:s.short,kind:'hotel'});
      if(!r.ok)toast(n,r.msg);else if(st)toast(n,'体力 +'+r.gain+' · '+mins+' 分钟');
      return r.ok;
    };
    function book(){
      if(!guest()){
        if(!buy(theme.suite+' · 一晚',theme.rate))return;
        ui.save(key,ctx.game.clock()+1440);
      }
      jump(1);toast(theme.suite,'房卡有效期 24 小时 · 床边可休息');
    }
    const offer=()=>[guest()?'持房卡返回客房':'入住'+theme.suite+'  ¥'+theme.rate,book];
    const topFloor=['行政层 · 饮品工坊 / 城市礼物 / 套房',()=>ctx.hotelFloors.visit(id)];
    function desk(){
      ui.menu(s.short+' · 前台','房费含 24 小时住宿和浴室使用权。',[offer(),['参观客房',()=>jump(1)],['大堂吧',bar],...ctx.hotelVenues.links(id),topFloor,['娱乐会所 · 台球 / 飞镖 / 钢琴',()=>ctx.hotelClub.visit(id)]]);
    }
    function bar(){
      ui.menu(s.short+' · '+theme.bar,'入住客人与访客均可用餐。',theme.food.map(([n,p,st])=>[n+'  ¥'+p,()=>buy(n,p,st,12,20,true),{n}]));
    }
    function rest(){
      ui.menu(theme.suite,'入住后可睡到傍晚或次日清晨。',guest()?[['休息',()=>{
        const r=ctx.game.sleep();toast(theme.suite,r.ok?'休息了 '+r.hours+' 小时，体力已恢复':r.msg);
      }]]:[offer()]);
    }
    function target(p){
      if(!inside(p))return;
      const [x,z]=local(p.x,p.z),i=floor(p.y),act=(label,f)=>({label,f});
      if(Math.abs(x)<2&&z<-11.95)return i?act('客梯 · 大堂 / 餐饮 / 休闲',()=>ui.menu('酒店客梯',theme.suite,[['返回大堂',()=>jump(0)],...ctx.hotelVenues.links(id),topFloor,['前往娱乐会所',()=>ctx.hotelClub.visit(id)]])):act('客梯 · 客房服务',desk);
      if(!i){
        if(x< -2&&z< -7.6)return act(s.short+' · 前台入住',desk);
        if(x>2&&z<-7.6)return act(theme.bar+' · 点餐',bar);
        if(Math.abs(x)>3.5&&z< -1.7)return act('休息区 · 茶点',bar);
      }else{
        if(Math.hypot(x-3.017,z+14.372)<1.876)return act('迷你吧 · 茶饮与咖啡',()=>ctx.hotelClub.drinks(id));
        if((id==='sheraton'||id==='westin'?x>3.82&&z< -10.3:x< -2.5&&z<-8))return act('浴室 · 泡澡',()=>guest()?buy('泡澡',0,12,20,60):desk());
        if(x>2.3&&z< -1.9)return act(theme.suite+' · 休息',rest);
        if(x< -2.5&&z>-7)return act('客房送餐',bar);
      }
    }
    let time=0,ready=false;
    ctx.onFrame.push(dt=>{
      const p=ctx.__P,c=ctx.camera.position,d=Math.hypot(c.x-X,c.z-Z);
      root.visible=d<4600&&ctx.hotelClub?.activeId!==id&&ctx.hotelVenues?.active?.id!==id&&!ctx.hotelFloors?.byId(id)?.inside(p);if(!root.visible)return;
      const n=ctx.U.uNight.value;
      if(shell)shell.tick(n);
      const close=d<155||inside(p);porch.visible=close;
      distant.visible=!close;
      if(!close&&!ready)return;
      if(close){
        ensure(0);ensure(1);ready=true;
        const open=p&&near(p.x,p.z)&&p.y-Y<H-.4&&Math.abs(local(p.x,p.z)[0])<3.2&&Math.abs(local(p.x,p.z)[1])<3.75;
        time=Math.min(1,Math.max(0,time+(open?1:-1)*dt*4.7));
        porch.children.forEach(o=>{if(o.userData.slide)o.position.x=o.userData.slide*time*2.15;});
      }
      for(const level of levels)if(level)level.room.visible=close;
      ready=close;
    });
    return {...s,Y,world,local,inside,root,jump,target,levels,ensure,suiteRest:rest};
  });
  const byId=id=>all.find(s=>s.id===id),at=p=>all.find(s=>s.inside(p));
  if(ui){const old=ui.local;ui.local=()=>at(ctx.__P)?.target(ctx.__P)||old?.();}
  return {all,byId,inside:p=>!!at(p),cut:(id,m)=>{
    const root=byId(id).root;
    byId(id).landmark=m;
    if(ctx.hotelVenues?.active?.id===id||ctx.hotelFloors?.byId(id)?.inside(ctx.__P))m.visible=false;
    // 独立地标和入口不能在传送时先后切图层。外壳沿用 xmmarks 的 700m 合批层级。
    m.userData.noFarCull=true;
    if(id==='westin')traceWestin(ctx,root,m);
    openFacade(T,m,root,id==='lujianghotel');
    root.removePendingFacade?.();
  }};
}

// 同一份门店坐标供导航、入口、行走和结账使用。室外新门店用游戏底图原地块。
import {hyperFront,hyperHall,hyperLayout} from './hypermarket_model.js?v=1012';
import {marketPanel} from './hypermarket_panel.js?v=1012';
export function installHypermarkets(ctx){
  if(ctx.hypermarket)return ctx.hypermarket;
  if(new URLSearchParams(location.search).has('oldmarket'))return;
  const T=ctx.THREE;
  const stores=[
    {id:'huli',name:'山姆会员商店 · 湖里',sub:'虎屿北路  /  仓储大包装',logo:'#055c95',tint:'#b3dff4',rack:'#476786',floor:'#c6cdd0',w:104,d:59,h:9.8,X:-383.2,Z:-7458.6,a:-.285,direct:true,parcel:[-367,-7483]},
    {id:'wuyuan',name:'五缘湾 · 鲜港超市',sub:'五缘湾  /  冰鲜水产与进口食品',logo:'#126173',tint:'#a6dacf',rack:'#617d85',floor:'#f1efe8',w:53,d:42,h:6.4,X:6717,Z:-7729,a:.198,direct:true,parcel:[6712,-7750]},
    {id:'lianban',name:'莲坂 · 悦邻大超市',sub:'莲坂商圈  /  熟食工坊与家庭生活',logo:'#952637',tint:'#eba54f',rack:'#bc8355',floor:'#f2e8d0',w:61,d:48,h:6.25,X:2667.55,Z:-3945,a:-2.336},
    {id:'sm',name:'SM 一期 · 沃尔玛超市',sub:'SM 城市广场 B1  /  家庭采购',logo:'#1065aa',tint:'#ffd352',rack:'#6f9dc3',floor:'#ecefec',w:65,d:48,h:6.3,X:3175.4,Z:-6691.8,a:1.756-Math.PI,mall:'smIn'},
    {id:'mixc',name:"万象城 · Ole' 精品超市",sub:'万象城 1F  /  精品烘焙与进口食品',logo:'#194e3d',tint:'#d8b16f',rack:'#a9744b',floor:'#e9dcc9',w:50,d:41,h:5.88,X:1550.5,Z:-3661.2,a:.033-Math.PI,mall:'mixcIn'},
  ];
  let current=null,room=null,spot=null,cart=false;
  const by=id=>stores.find(s=>s.id===id),say=(a,b)=>ctx.toast?.(a,b);
  function updateDoor(s){
    const h=s.mall&&ctx[s.mall],m=h?.WALK?.find(w=>w.spec?.kind==='market');
    if(m&&!s.mapped){
      [s.X,s.Z]=h.toW(m.mx,m.mz);
      const [u,v]=h.toW(m.mx+m.nx,m.mz+m.nz);
      s.a=Math.atan2(u-s.X,v-s.Z);s.Y=h.Y0+h.LV[m.k];s.mapped=true;
    }
    s.Y??=ctx.ground(s.X,s.Z)+.142;
    const c=Math.cos(s.a),r=Math.sin(s.a);
    s.local=(x,z)=>[(x-s.X)*c-(z-s.Z)*r,(x-s.X)*r+(z-s.Z)*c];
    s.world=(x,z)=>[s.X+x*c+z*r,s.Z-x*r+z*c];
    [s.x,s.z]=s.world(0,s.mall?1.85:4.2);s.y=s.Y;s.yaw=s.a+Math.PI;
    // 独立商场内部与楼层共用平面坐标，借助独立楼高避开商场其他铺面与街区。
    s.level=s.direct?s.Y:s.Y+310;
  }
  for(const s of stores){
    s.layout=hyperLayout(s);updateDoor(s);
    if(s.parcel)ctx.city?.hideAt(...s.parcel,1.35);
    if(!s.mall){
      s.front=hyperFront(T,s);s.front.position.set(s.X,s.Y,s.Z);s.front.rotation.y=s.a;s.front.visible=false;ctx.scene.add(s.front);
    }
  }
  const lockers=stores.filter(s=>s.front).map(s=>{
    const [x,z]=s.world(8.45,2.84);
    return {storeId:s.id,name:s.name+' · 鹭岛驿站',x,y:s.Y+.041,z,yaw:s.yaw};
  });
  const locker=lockers.find(o=>o.storeId==='lianban');
  const hud=document.createElement('button');
  hud.id='marketHud';hud.type='button';hud.hidden=true;document.body.append(hud);
  const state={stores,locker,lockers,open,arrive,enter,exit,get active(){return current},get cart(){return cart},get spot(){return spot},setCart(v){cart=v},go};
  const panel=marketPanel(ctx,state);
  // 菜谱勾选后标记第一个仍缺货的分区。标记常驻复用，不跟当前货架一起销毁。
  const pin=new T.Group();
  pin.name='菜谱 · 下一站';pin.visible=false;ctx.scene.add(pin);
  const pointer=new T.Mesh(new T.ConeGeometry(.32,.52,6),new T.MeshBasicMaterial({color:0xf79d23}));
  pointer.rotation.z=Math.PI;pin.add(pointer);
  const band=new T.Mesh(new T.TorusGeometry(.24,.047,6,20),new T.MeshBasicMaterial({color:0xffefd0}));
  band.position.y=.28;pin.add(band);
  let clock=0,refreshIn=0;
  hud.onclick=()=>open();
  function place(x,y,z,yaw){
    if(ctx.trade?.stop?.(x,z))return false;
    if(ctx.getMode?.()!=='walk')ctx.setMode('walk');
    if(ctx.getMode?.()!=='walk')return false;
    ctx.sharedBike?.release?.();ctx.seaSwim?.reset?.();ctx._skipAutoHome=true;
    Object.assign(ctx.__P,{x,y,z,yaw,pitch:-.06,vy:0,air:false,jT:0,land:0});
    return true;
  }
  function arrive(id){
    const s=by(id);if(!s)return false;
    updateDoor(s);panel.close();
    if(!place(s.x,s.y,s.z,s.yaw))return false;
    leave();
    say(s.name,s.mall?'走到超市门口按 F 进入':'朝入口往里走 · F 进店');
    return true;
  }
  function mount(s){
    if(room?.store===s)return;
    if(room){
      const seen=new Set();
      room.root.traverse(o=>{
        if(!o.isMesh)return;
        if(o.isInstancedMesh){o.dispose();return;} // 行人共用的模型和材质不释放
        o.geometry.dispose();
        if(!seen.has(o.material)){o.material.map?.dispose();o.material.dispose();seen.add(o.material)}
      });
      room.root.removeFromParent();
    }
    room=hyperHall(T,s);room.store=s;room.root.position.set(s.X,s.level,s.Z);room.root.rotation.y=s.a;
    ctx.scene.add(room.root);room.root.updateMatrixWorld(true);
  }
  function activate(s){
    if(current===s)return;
    leave();mount(s);current=s;room.root.visible=true;
    say(s.name,'F 查看分区和购物车 · 服务台可办理配送');
  }
  function enter(id){
    const s=by(id);if(!s)return false;
    panel.close();updateDoor(s);
    const [x,z]=s.world((s.w-5)/10,-7.15);
    if(!place(x,s.level,z,s.yaw+.11))return false;
    activate(s);return true;
  }
  function leave(){
    if(!current)return;
    panel.close();hud.hidden=true;spot=null;pin.visible=false;refreshIn=0;
    current=null;cart=false;
    if(room)room.root.visible=false;
  }
  function exit(){
    if(!current)return false;
    const s=current;
    if(!place(s.x,s.y,s.z,s.a))return false;
    leave();say('欢迎下次光临',s.name);return true;
  }
  function go(id){
    if(!current)return;
    const s=current,a=s.layout.find(o=>o.id===id);
    const sample=id==='sample';
    const [x,z]=sample?s.world(-s.w*.37,-s.d+2.58):s.world(a?a.x:5.7,a?a.z+a.d*.5+1.14:-4.55);
    panel.close();
    if(!place(x,s.level,z,s.yaw))return;
    say(sample?'今日试吃':a?a.code+' · '+a.name:'收银区',sample?'按 F 品尝 · 每店每天限一次':a?'按 F 选购':'按 F 结账');
  }
  function open(id){if(current&&!id)panel.show(current,selection(current,...current.local(ctx.__P.x,ctx.__P.z)));else panel.choose(id)}
  const within=(x,z,s)=>Math.abs(x)<=s.w/2&&z<=0&&z>=-s.d;
  const door=(u,v,y,s)=>Math.abs(u-s.X)+Math.abs(v-s.Z)<140&&y>=s.level-1.2&&y<s.level+s.h;
  function atStation(u,v,y){
    for(const s of stores){
      if(!s.front||Math.abs(u-s.X)+Math.abs(v-s.Z)>21||Math.abs(y-s.Y)>2.6)continue;
      const [x,z]=s.local(u,v);
      if(x>=6.39&&x<=12.73&&z>=.4&&z<=2.97)return [s,x,z];
    }
  }
  function floor(u,v,y){
    const station=atStation(u,v,y);
    if(station)return station[0].Y+.041;
    for(const s of stores)if((s.direct||current===s)&&door(u,v,y,s)&&within(...s.local(u,v),s))return s.level;
    return null;
  }
  (ctx.surfaces??=[]).push(floor);
  (ctx.freeZones??=[]).push((u,v,y)=>floor(u,v,y)!==null);
  (ctx.blockers??=[]).push((u,v,y)=>{
    const station=atStation(u,v,y);
    if(station)return station[2]<(station[1]>10.28?2.48:1.61);
    for(const s of stores)if((s.direct||current===s)&&door(u,v,y,s)){
      const [x,z]=s.local(u,v);
      if(!within(x,z,s))continue;
      if(Math.abs(x)>=s.w/2-.53||z < -s.d+.42||z>-.3&&(!s.direct||Math.abs(x)>2.25))return true;
      return room?.store===s&&room.solid(x,z);
    }
    return false;
  });
  function nearEntrance(p){
    for(const s of stores){
      if(Math.abs(p.y-s.Y)>1.9||Math.abs(p.x-s.X)+Math.abs(p.z-s.Z)>12)continue;
      const [x,z]=s.local(p.x,p.z);
      if(Math.abs(x)<3.02&&z>=-1.5&&z<4.85)return s;
    }
  }
  function selection(s,x,z){
    if(Math.abs(x)<2.45&&z> -1.85)return 'exit';
    if(Math.abs(x-14.15)<2.93&&z>=-6.35&&z< -1.41){
      const dept={wuyuan:'seafood',sm:'daily',lianban:'veg',huli:'drink',mixc:'bakery'}[s.id];
      return s.layout.find(a=>a.id===dept);
    }
    if(z>-6.55&&Math.abs(x)>2.55)return z>-2&&Math.abs(x)<5?'cart':'checkout';
    let best=3.1,hit;
    for(const a of s.layout){
      const dist=Math.hypot(Math.max(0,Math.abs(x-a.x)-a.w/2),Math.max(0,Math.abs(z-a.z)-a.d/2));
      if(dist<best){best=dist;hit=a;}
    }
    if(z< -s.d+3.06&&Math.abs(x+s.w*.37)<4)return 'sample';
    return hit||'guide';
  }
  function available(){
    return ctx.getMode?.()==='walk'&&!ctx.living?.visible&&ctx.__P&&!ctx.cutscene&&!ctx.phoneUI?.open&&!ctx.work?.cur?.()&&!document.querySelector('dialog[open],.xmgate');
  }
  function target(){
    const p=ctx.__P;
    if(!p||(!current&&!stores.some(s=>Math.abs(p.x-s.X)+Math.abs(p.z-s.Z)<24))||!available())return;
    if(!current){
      for(const o of lockers){
        if(Math.abs(o.y-p.y)>1.8||Math.abs(o.x-p.x)+Math.abs(o.z-p.z)>9)continue;
        const [x,z]=by(o.storeId).local(p.x,p.z);
        if(x>6.36&&x<13.03&&z>1.36&&z<4.36)return {label:x>10.36?'门卫代收 · 查看订单':'自提柜 · 查件取件',f:()=>ctx.living?.open('orders')};
      }
      const s=nearEntrance(p);if(s&&!s.mall)return {label:'进入 '+s.name,f:()=>enter(s.id)};
      return;
    }
    const hit=selection(current,...current.local(p.x,p.z));
    const label=hit==='exit'?'离开商超':hit==='checkout'?'收银与配送':hit==='cart'?(cart?'归还推车':'领取购物车'):hit==='guide'?'商超导览':hit==='sample'?'今日试吃':hit.code+' · '+hit.name;
    return {label,f:()=>{
      if(hit==='cart'){cart=!cart;say(cart?'已领取购物车':'已还车 · 改用提篮','选好商品后到收银台结账')}
      else if(hit==='exit')exit();
      else panel.show(current,hit);
    }};
  }
  if(ctx.atlas){
    const old=ctx.atlas.local;
    ctx.atlas.local=()=>current?target():(target()||old?.());
  }
  let text='';
  ctx.onFrame.push(dt=>{
    const p=ctx.__P,walk=p&&ctx.getMode?.()==='walk',c=ctx.camera.position;
    let interior;
    for(const s of stores){
      if(s.mall&&!s.mapped&&ctx[s.mall])updateDoor(s);
      if(s.front){
        const far=Math.abs(s.X-c.x)+Math.abs(s.Z-c.z);
        s.front.visible=far<(s.direct?2200:560);
        if(s.direct&&far<58&&Math.abs(c.y-s.Y)<16&&!current){mount(s);room.root.visible=true;}
      }
      if(walk&&(s.direct||current===s)&&door(p.x,p.z,p.y,s)&&within(...s.local(p.x,p.z),s))interior=s;
    }
    if(interior)activate(interior);
    else if(current)leave();
    if(!current){
      if(room&&(!room.store.direct||Math.hypot(c.x-room.store.X,c.z-room.store.Z)>94))room.root.visible=false;
      return;
    }
    const s=current,[x,z]=s.local(p.x,p.z);
    room.tick(dt,[x,z,p.yaw-s.a],cart,panel.count(s),ctx.game.clock());
    spot=selection(s,x,z);hud.hidden=!available();
    clock+=dt||0;
    if(pin.visible){pin.position.y=s.level+3.06+.14*Math.sin(clock*3);pin.rotation.y=clock*2}
    refreshIn-=dt||0;if(refreshIn>0)return;refreshIn=.15;
    panel.refreshEta();
    const guide=panel.task(s),a=guide?.next;
    pin.visible=!!a;
    if(a){const [X,Z]=s.world(a.x,a.z+a.d*.5+1.1);pin.position.set(X,s.level+3.06,Z)}
    const tip=guide?(a?' → '+a.code+' · '+guide.needs[0].o.n:' 食材已齐'):'　/　按菜谱买';
    const next=s.name+'　'+(cart?'推车':'提篮')+' '+panel.count(s)+' 件　¥'+panel.total(s)+tip;
    if(text!==next)hud.textContent=text=next;
  });
  return ctx.hypermarket=Object.assign(state,{target,panel,local:()=>current?.local(ctx.__P.x,ctx.__P.z)});
}

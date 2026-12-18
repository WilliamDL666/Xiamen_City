// 湖滨中路原楼址。大堂由街上直接走入，楼上的空间与入口共用本地坐标。
import {hotelShell} from './kempinski_building.js?v=992';
import {floors,hotelFloor} from './kempinski_rooms.js?v=992';

export function kempinski(ctx,site){
  const {THREE:T}=ctx,[X,Z]=site.c,A=site.face,S=Math.sin(A),C=Math.cos(A),Y=ctx.ground(X,Z);
  const world=(x,z)=>[X+C*x+S*z,Z-S*x+C*z];
  const local=(x,z)=>[(x-X)*C-(z-Z)*S,(x-X)*S+(z-Z)*C];
  const root=new T.Group();root.position.set(X,Y,Z);root.rotation.y=A;root.name='凯宾斯基大酒店 · 湖滨中路';
  root.userData.metroKeep=true;ctx.scene.add(root);
  const shell=hotelShell(T,root),rooms=[];
  function ensure(i){return rooms[i]??=hotelFloor(T,root,i);}
  // 让全城首次着色器预热识别四层共用的材质，正常游戏帧再只绘制镜头所在层。
  for(let i=0;i<floors.length;i++)ensure(i);
  root.updateMatrixWorld(true);
  function level(y){
    for(let i=floors.length-1;i>=0;i--){
      const f=floors[i];if(y-Y>=f.y-.58&&y-Y<f.y+f.h)return i;
    }
    return -1;
  }
  const within=(f,x,z)=>Math.abs(x)<f.w&&z>=f.a&&z<=f.d;
  function inside(p){
    if(!p||Math.abs(p.x-X)>44||Math.abs(p.z-Z)>44)return false;
    const i=level(p.y);if(i<0)return false;
    return within(floors[i],...local(p.x,p.z));
  }
  (ctx.freeZones??=[]).push((x,z,y)=>inside({x,y,z}));
  ctx.surfaces.push((u,v,y)=>{
    if(Math.abs(u-X)>46||Math.abs(v-Z)>46)return null;
    const i=level(y),[x,z]=local(u,v);
    return i>=0&&within(floors[i],x,z)?Y+floors[i].y+.035:null;
  });
  (ctx.blockers??=[]).push((u,v,y)=>{
    if(Math.abs(u-X)>78||Math.abs(v-Z)>78||y<Y-1.55||y>Y+198)return false;
    const [x,z]=local(u,v),i=level(y);
    if(i<0)return y<Y+30?Math.abs(x)<62.53&&Math.abs(z)<30.08:false;
    const f=floors[i];
    if(within(f,x,z)){
      if(y-Y>f.y+f.h-1.68||Math.abs(x)>f.w-.21||z<f.a+.38)return true;
      if(z>f.d-.21&&(i||Math.abs(x)>3.35))return true;
      for(const [a,b,w,d] of ensure(i).obstacles)if(Math.abs(x-a)<w&&Math.abs(z-b)<d)return true;
      return false;
    }
    if(i===3)return Math.abs(x)<12&&z> -1&&z<17;
    if(z>30&&z<39.55){
      if([31.21,37.83].some(p=>Math.hypot(Math.abs(x)-10.13,z-p)<.563))return true;
      return Math.abs(Math.abs(x)-3.66)<.22&&z<37.08;
    }
    return Math.abs(x)<62.51&&Math.abs(z)<30.011;
  });

  const AUI=ctx.atlas;
  const jump=(i,x,z,yaw=0)=>{
    ensure(i);
    const p=ctx.__P,[u,v]=world(x,z);
    Object.assign(p,{x:u,y:Y+floors[i].y+.035,z:v,yaw:A+yaw,pitch:0,air:false,vy:0,jT:0});
  };
  const menu=(...args)=>AUI.menu(...args),toast=(a,b)=>ctx.toast?.(a,b);
  function serve(n,price,st,mins,cd,id){
    const r=ctx.game.consume({n,p:price,where:'凯宾斯基',id,st,mins,cd,kind:id?'food':'hotel'});
    if(!r.ok){toast(n,r.msg);return false;}
    if(st)toast(n,'经过 '+mins+' 分钟 · 体力 +'+r.gain);
    return true;
  }
  const guest=()=>AUI.state.kempStay>ctx.game.clock();
  const buffet=()=>AUI.state.kempMeal>ctx.game.clock();
  function booking(){
    if(!guest()){
      if(!serve('湖景套房 24 小时',388,0,0,0))return;
      AUI.save('kempStay',ctx.game.clock()+1440);
    }
    jump(3,0,3.34);toast('湖景套房','电梯原路返回大堂 · 靠近床边可休息');
  }
  function reception(){
    menu('凯宾斯基 · 前台','欢迎来到筼筜湖畔。房卡在办理入住后 24 个游戏小时内有效。',[
      [guest()?'使用房卡返回套房':'入住湖景套房   ¥388',booking],
      ['参观湖景套房',()=>jump(3,0,3.34)],
      ['前往二楼咖啡厅',()=>jump(1,0,7.42)],
      ['健身中心与泳池',()=>jump(2,0,7.42)]]);
  }
  function elevator(i){
    menu('酒店客梯','当前楼层  ·  '+floors[i].name,floors.flatMap((f,j)=>i===j?[]:[
      [f.level+'   '+f.name+(j===3&&!guest()?'  ·  参观':''),()=>jump(j,0,f.a+2.48)]]));
  }
  function buffetMenu(station){
    const food=[['海鲜冷盘',23,'sea'],['手作点心',15,'dim'],['莓果芝士塔',11,'pie']][station];
    const meal=AUI.state.kempTray;
    if(!buffet()){
      menu('二楼咖啡厅 · 自助餐','用餐时间为 120 个游戏分钟。购票后可在三座餐台取餐，带到窗边餐位享用。',[
        ['开餐   ¥118',()=>{
          if(!serve('二楼自助餐',118,0,0,0))return;
          AUI.save('kempMeal',ctx.game.clock()+120);AUI.save('kempTray',[]);buffetMenu(station);
        }]]);
    }else{
      const tray=meal||[],selected=tray.some(a=>a[0]===food[0]);
      menu(food[0],'本次用餐还剩 '+Math.round(AUI.state.kempMeal-ctx.game.clock())+' 分钟。\n'+
        (tray.length?'餐盘里有 '+tray.map(a=>a[0]).join('、'):'餐盘空着，可以在各餐台各选一份。'),
        selected?[['从餐盘移除',()=>AUI.save('kempTray',tray.filter(a=>a[0]!==food[0]))]]:
        [['取一份'+food[0],()=>{AUI.save('kempTray',[...tray,food]);toast('已取餐','可继续挑选，或到窗边餐桌用餐');}]]);
    }
  }
  function eat(){
    const tray=AUI.state.kempTray;
    if(!buffet()||!tray?.length){toast('窗边餐位','请先去开放厨房前的自助餐台取餐');return;}
    const st=tray.reduce((a,f)=>a+f[1],0);
    menu('窗边餐位',tray.map(f=>f[0]).join('、')+'，预计恢复 '+st+' 点体力。',[
      ['享用本餐  ·  15 分钟',()=>{
        if(serve('凯宾自助餐',0,st,15,0,'kemp_buffet'))AUI.save('kempTray',[]);
      }]]);
  }
  function target(p){
    if(!inside(p))return;
    const i=level(p.y),[x,z]=local(p.x,p.z),f=floors[i],dist=(u,v)=>Math.hypot(x-u,z-v);
    const action=(label,fn)=>({label,f:fn});
    if(dist(0,f.a+.32)<3.62)return action('酒店客梯 · 选择楼层',()=>elevator(i));
    if(!i){
      if(x<-5.82&&x> -17.39&&z<12.88)return action('前台 · 办理入住',reception);
      if(x>5.97&&x<17.39&&z<12.19)return action('凯宾美食廊 · 西点',()=>menu('凯宾美食廊','大堂吧供应烘焙点心与咖啡。',[
        ['拿铁咖啡   ¥18',()=>serve('拿铁咖啡',18,8,7,15,'kemp_latte')],
        ['莓果芝士塔   ¥26',()=>serve('莓果芝士塔',26,13,10,20,'kemp_pie')]]));
      if(Math.abs(x)>9&&z>12.89&&z<26)return action('大堂吧 · 下午茶',()=>menu('大堂吧','在窗边享用茶点。',[
        ['双层下午茶   ¥58',()=>serve('凯宾下午茶',58,21,23,30,'kemp_tea')]]));
      if(dist(0,17.7)<4.43)return action('酒店导览',()=>menu('源昌凯宾斯基大酒店','面向客梯，左侧前台办理入住，右侧美食廊供应西点。客梯通往自助餐厅、泳池和湖景套房。',[
        ['前台服务',reception],['查看楼层',()=>elevator(0)]]));
    }
    if(i===1){
      const station=Math.round(x/10.78)+1;
      if(station>=0&&station<=2&&Math.abs((station-1)*10.78-x)<4.83&&Math.abs(z-13.1)<3.65){
        return action(['海鲜冷盘','手作点心','甜品咖啡'][station]+' · '+(buffet()?'取餐':'自助餐'),()=>buffetMenu(station));
      }
      if(z>16.94&&Math.abs(x)>3.18)return action('窗边餐位 · 用餐',eat);
    }
    if(i===2){
      if(z<12.67&&Math.abs(x)>3.28)return action('健身房 · 训练',()=>menu('湖景健身房','跟随跑步机训练计划，消耗 6 点体力。',[
        ['慢跑 15 分钟',()=>{
          if(ctx.game.S.st<6){toast('健身房','先休息一下再来');return;}
          const r=ctx.game.consume({n:'室内慢跑',st:-6,mins:15,where:'凯宾斯基'});
          toast('训练结束','慢跑 15 分钟，体力 '+r.gain);
        }]]));
      if(z>25.36)return action('日光躺椅 · 放松',()=>serve('池畔休息',0,12,15,30));
      if(z>12.82&&Math.abs(x)<15.56)return action('恒温泳池 · 放松',()=>menu('恒温泳池','25 米恒温泳道，畅游后在池畔休息。',[
        ['水中舒展 20 分钟',()=>serve('恒温泳池',0,15,20,40)]]));
    }
    if(i===3){
      if(x>1.57&&z>6.18)return action('湖景套房 · 休息',()=>menu('湖景套房','入住后可休息至傍晚或次日清晨，恢复全部体力。',
        guest()?[['休息',()=>{const r=ctx.game.sleep();toast('湖景套房',r.ok?'休息了 '+r.hours+' 小时，体力已恢复':r.msg);}]]:
        [['办理入住   ¥388',booking]]));
      if(x< -2.44&&z<6.56)return action('浴缸 · 泡澡',()=>guest()?serve('泡澡',0,12,20,60):reception());
      if(x< -1.97&&z>7)return action('湖景茶桌 · 客房送餐',()=>menu('客房送餐','在套房内享用茶点。',[
        ['咖啡蛋糕套餐   ¥42',()=>serve('客房下午茶',42,20,16,30,'kemp_room')]]));
    }
  }
  if(AUI){const old=AUI.local;AUI.local=()=>target(ctx.__P)||old?.();}
  let time=0;
  ctx.onFrame.push(dt=>{
    const c=ctx.camera.position,dx=c.x-X,dz=c.z-Z,D=dx*dx+dz*dz;
    root.visible=D<4900**2;
    if(!root.visible)return;
    const n=ctx.U.uNight.value;
    for(const m of shell.pod.children)if(m.material.vertexColors)m.material.color.setRGB(1-.56*n,1-.64*n,1-.69*n);
    shell.windows.visible=n>.21;shell.detail.visible=shell.lights.visible=D<226**2;
    const observer=ctx.getMode?.()==='walk'&&inside(ctx.__P)?ctx.__P:c;
    const i=inside(observer)?level(observer.y):0;
    shell.tower.visible=i!==3;
    if(!shell.tower.visible)shell.windows.visible=false;
    for(const m of shell.tower.children)m.material.color.setRGB(1-.84*n,1-.76*n,1-.59*n);
    time+=dt;
    for(let j=0;j<rooms.length;j++)if(rooms[j]){
      const visible=i===j&&D<109**2&&Math.abs(c.y-Y-floors[j].y)<24;
      if(shell.screen[j]){
        shell.screen[j].visible=!visible;
        shell.screen[j].children[0].material.color.setRGB(1-.82*n,1-.73*n,1-.62*n);
      }
      rooms[j].room.visible=visible;if(visible)rooms[j].tick(time);
    }
  });
  return ctx.kempinski={world,local,inside,rooms,root,Y,target};
}

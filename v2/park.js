// 方特是一条虚构的游戏接驳线，不修改运营线网、票价表、换乘寻路与任务的站号。
import {fitout} from './arcade_kit.js?v=990';

const gold='#ffcd69',brick='#ba4636',aqua='#258e9a',ivory='#fff1d2',ink='#234055',blue='#2565ac';
const TAU=Math.PI*2;
export function spire(q,x,z,h,r,color,cap=blue){
  q.tube(x,0,z,r,h,color,12);
  q.turn(x,h,z,[[r,0,ivory],[r*1.21,.3,ivory],[r*1.27,.6,cap],[r*.68,r*1.41,cap],[.15,r*2.96,cap],[0,r*3.2,gold]],12);
  for(let j=0;j<8;j++){
    const a=j*TAU/8;
    q.box(x+Math.sin(a)*r,h-2.9,z+Math.cos(a)*r,r*.37,1.96,.11,ink,a);
    q.box(x+Math.sin(a)*(r+.065),h-2.95,z+Math.cos(a)*(r+.065),r*.42,.1,.21,gold,a);
  }
  const top=h+r*3;
  q.tube(x,top,z,.067,2,gold,7);q.box(x+.76,top+1.04,z,1.52,.86,.08,brick);
}
export function pagoda(q,x,z,levels=4,R=5){
  for(let j=0;j<levels;j++){
    const r=R-j*.59,H=j*3.7;
    q.tube(x,H,z,r*.62,3.65,brick,8);
    for(let i=0;i<8;i++){
      const a=i*TAU/8,u=x+Math.sin(a)*r*.82,v=z+Math.cos(a)*r*.82;
      q.tube(u,H,z+Math.cos(a)*r*.82,.14,3.3,gold,7);
      q.oval(u,H+2.7,v,.34,.54,.34,'#f83e25',7);
    }
    q.turn(x,H+2.88,z,[[0,0,brick],[r,0,gold],[r*1.06,.34,ink],[r*.8,.51,ink],[r*.45,1.04,'#417378']],8);
  }
  q.turn(x,levels*3.7,z,[[2,0,ink],[.43,2.2,gold],[0,4.86,gold]],8);
}
function causeway(q){
  const {box:b,sign,beam,tube:t}=q;
  b(0,-.64,321,980,.21,510,'#309fc4');b(0,2.9,206,651,.78,5.8,'#b8b7a8');
  for(const a of [-1,1]){
    b(0,3.68,206+a*.82,646,.16,.16,ink);
    b(0,3.65,206+a*2.78,646,.74,.13,ivory);
  }
  for(let j=-16;j<=16;j++){
    const x=j*20;
    b(x,-2,206,1.4,5,2,ivory);
    b(x,0,236+16*Math.sin(j),14,1,1.4,'#a6e2df');
    b(x,0,330+47*Math.cos(j),10,1,2.35,'#82dfee');
    if(j%4===0){
      t(x,3,208.5,.21,13,ivory);
      for(let i=-2;i<=2;i++)beam(x,15.5,208.5,x+i*16,4.25,208.5,.095,ivory,5);
    }
  }
}
function train(T,s){
  const q=fitout(T,s.root,'方特专线 · 三节车厢'),b=q.box;
  for(let j=-1;j<=1;j++){
    const x=j*13.9;
    b(x,.36,0,13.64,3.15,3.25,ivory);b(x,2.99,0,13.8,.49,3.39,'#f7b237');
    b(x,.18,0,13.44,.54,3.21,ink);
    for(let i=0;i<6;i++)for(const sd of [-1,1]){
      const u=x+(i-2.5)*2.19,z=sd*1.64;
      b(u,1.57,z,1.91,1.27,.08,ink);
      b(u,1.68,z+sd*.04,1.77,1.07,.05,'#529eb6');
      if(i%3===1){
        b(u,.61,z+sd*.12,1.73,2.37,.11,aqua);
        for(const a of [-1,1])b(u+a*.41,1.41,z+sd*.19,.62,1.37,.05,ink);
      }else b(u,.79,z,2.29,.52,.07,'#e86630');
    }
    if(j<1)b(x+6.92,.58,0,.32,2.73,3.04,ink);
  }
  b(20.82,1.51,0,.42,1.68,3.11,ink);b(21,1.21,0,.14,.34,2.44,'#fff6a1');
  q.sign(0,3.04,1.705,4.86,.43,'方特直达  ·  游戏专线','#273749');
  return q.flush();
}
export function resort(ctx){
  const T=ctx.THREE,A=ctx.atlas,G=ctx.grounds;
  const sites=[],names=['梦幻王国','东方神画','水上乐园'],catalog=[[],[],[]],color=[brick,'#70374c',aqua];
  let ride=null,origin='',visitor=null,keep=false;
  const plaza=G.site('fantawild','方特 · 中洲岛',2760,-6510,145,114,q=>{
    const {box:b,oval:o,tube:t,tree,person,lamp,sign,stop,act}=q;
    causeway(q);
    // 两侧售票街、游客中心与连廊。
    const storefront=['游客服务','纪念品店','亲子服务','海风冰室','闽南好食','寄存处'];
    for(const sd of [-1,1]){
      for(let i=0;i<6;i++){
        const x=sd*(27+i*15.4),z=-46;
        const paint=['#df7154','#e4a250','#358791','#d44653','#7588bc','#db8153'][i];
        b(x,0,z,15.32,9,10,paint);b(x,9,z,15.74,.57,11,ivory);
        for(let j=0;j<5;j++)b(x,9.53+j*.45,z,15.83-j*.42,.51,11-j*2.24,i%2?brick:blue);
        b(x,.17,z+5.2,14.12,3.23,.17,ink);
        for(let j=-3;j<=3;j++){
          const u=x+2.03*j;
          b(u,5.58,z+5.14,1.43,2.62,.23,ivory);b(u,5.73,z+5.3,1.14,2.26,.16,ink);
          b(u,.24,z+5.24,1.82,3,.19,j%2?'#ffcc7e':'#6498ac');
          b(u,3.41,z+6.32,2.04,.41,2.81,j%2?paint:ivory);
        }
        b(x,3.96,z+5.26,13.8,1.34,.23,ink);
        sign(x,4.04,z+5.4,13.4,1.16,storefront[i],ink);stop(x,z,15.31,10);
      }
      for(const k of [-1,1]){
        const x=sd*(k<0?34:85),z=24;
        t(x,.07,z,9.4,.46,'#dfa962',28);t(x,.52,z,9.1,.39,'#337a53',28);stop(x,z,14,14);
        for(let i=0;i<22;i++){
          const a=i*TAU/22,u=x+Math.sin(a)*7.75,v=z+Math.cos(a)*7.75;
          o(u,1.16,v,1.52,.89,1.39,i%2?'#e54a69':'#ffa558',7);
          if(i%5===2)tree(x+.57*(u-x),z+.57*(v-z),6.6);
        }
      }
      for(let i=0;i<7;i++){
        const x=sd*16,z=15+i*8.5;
        lamp(x,z,6);q.plant(x,0,z,1.74);
        b(x,2.05,z,.23,3.1,1.39,brick);sign(x,2.06,z+.13,1.28,2.98,'方特',brick,ivory,0,'FANTAWILD');
        if(i%2===0){q.bench(x-sd*2,0,z,3,1.57);person(x-sd*2,z,i,-sd*1.57,true);}
      }
      for(let j=0;j<12;j++){
        const x=sd*(28+j*7.3);tree(x,-70,8+j%3*2,j%3===0);
        t(x,0,-58,.12,11,ivory);b(x+1,8,-58,2,2.7,.09,[brick,blue,aqua][j%3]);
      }
    }
    b(0,.014,0,226,.034,154,'#f3d7a4');
    b(0,.006,56,41,.026,115,'#fae2b5');
    for(let i=-10;i<=10;i++)b(i*10,.048,-1,.062,.005,155,'#b68365');
    for(let i=-7;i<=7;i++)b(0,.052,i*10,226,.005,.062,'#b68365');
    for(let i=0;i<3;i++){
      const x=(i-1)*73,z=i===1?-47:-18;
      for(const a of [-1,1]){
        if(i===0)spire(q,x+a*12,z,14,3.7,'#f8c890');
        if(i===1)pagoda(q,x+a*13,z,4,5.4);
        if(i===2){
          t(x+a*12,0,z,2.11,10,ivory);t(x+a*12,3,z,2.18,2,aqua);
          o(x+a*12,11,z,3.6,3.6,3.6,'#54ceee',14);
          for(let j=0;j<4;j++)t(x+a*12,6+j,z,2.21,.19,gold);
        }
        stop(x+a*12,z,7.46,7.46);
        for(let j=0;j<5;j++){
          t(x+a*(5+j),0,z+3,.106,1.29,ink);
          b(x+a*(5+j),1,z+3,1.1,.13,.14,gold);
        }
      }
      b(x,5.9,z,25,3.32,2.37,color[i]);
      b(x,9.23,z,25.48,.36,2.95,gold);
      sign(x,6.11,z+1.2,18.43,2.87,'方特'+names[i],color[i],ivory,0,['DREAMLAND','ORIENTAL HERITAGE','WATER PARK'][i]);
      for(let j=-2;j<=2;j++)b(x+j*2,0,z,1.14,1.03,.85,ink);
      act(x,z+3,'进入'+names[i],()=>go(i),6);
      for(let j=0;j<9;j++)person(x-11+3*j,z+6+(j*7)%9,i+j,j);
    }
    for(const sd of [-1,1]){
      for(let k=0;k<12;k++){
        const x=sd*(21+k*8);
        tree(x,48,6.9,k%4===2);q.bench(x,0,44,3);lamp(x+2.3,45,4.5);
      }
      for(let k=0;k<10;k++)tree(sd*119,-67+k*14,9);
      for(let k=0;k<5;k++)t(sd*8,0,76+k*6,.35,5,ink);
    }
    b(0,4.65,89,19,.66,32,ivory);b(0,5.3,89,20,.46,32.7,'#d25435');
    sign(0,3.26,73.8,13,1.5,'M   方特站    ·    返回厦门',ink,ivory,Math.PI);
    act(0,75,'乘直达地铁回城',()=>depart(true),7);
    t(0,.08,0,14,.46,stone(),32);t(0,.55,0,13.5,.055,'#2cbfd1',32);
    stop(0,0,25,25);
    for(let i=0;i<22;i++){
      const x=Math.sin(i*TAU/22)*9,z=Math.cos(i*TAU/22)*9;
      q.beam(x,.64,z,x*.54,6,z*.54,.105,'#a7fbff');
      q.beam(x*.54,6,z*.54,x*.28,5.65,z*.28,.095,'#91efff');
    }
    o(0,7,0,4.98,4.98,4.98,'#329fd7',20);
    for(let i=0;i<7;i++)t(0,4+i,0,Math.sqrt(25-(i-3)**2)+.025,.079,gold,36);
    function stone(){return '#f9e3b9';}
    sign(0,5.6,5.1,9,2.9,'厦门方特',blue,ivory,0,'中 洲 岛   ·   三 园 度 假 区');
    act(0,23,'查看三园导览',directory,9);
  },444);
  const hud=document.createElement('button');
  hud.className='park-directory';
  hud.type='button';hud.style.cssText='display:none;position:fixed;left:50%;transform:translateX(-50%);top:max(12px,env(safe-area-inset-top));padding:10px 18px;border-radius:22px;border:2px solid #ffb873;background:#fff7e9;color:#69381f;font:bold 15px system-ui;z-index:66;cursor:pointer;box-shadow:0 4px 14px #50301f36';
  document.body.append(hud);
  function depart(back,st,park=-1){
    if(ride)return;
    if(!back){origin=st.name;ctx.metroRide.leave();ctx.metroRide.R.trip=null;plaza.open(0,62);}
    else plaza.goto(0,62);
    if(!visitor)visitor=train(T,plaza);
    visitor.visible=true;
    ride={elapsed:0,back,park};ctx.toast('方特直达 · 游戏专线',back?'返回'+origin:origin+' → 中洲岛');
  }
  function arrive(){
    if(!ride)return;
    const {back,park}=ride;ride=null;visitor.visible=false;
    if(back)plaza.leave();
    else if(park>=0)go(park);
    else plaza.goto(0,53);
    ctx.toast(back?origin+'站':names[park]||'厦门方特','已到站');
  }
  function go(i){
    if(i<0){plaza.goto(0,53);return;}
    const s=sites[i];if(!s)return ctx.toast('园区正在准备');
    s.open(0,s.d-12);
  }
  function directory(){
    const i=sites.findIndex(s=>s.active);
    if(i>=0)return sites[i].directory();
    A.menu('方特 · 三园导览','三座园区可步行到门口，也可选园区直接入园。',[
      ...names.map((n,j)=>[n+'　'+catalog[j].length+' 项',()=>go(j)]),['返回'+origin,()=>depart(true)]]);
  }
  function active(){return plaza.active||sites.some(s=>s.active);}
  function modal(){return !!ride||!!api.game;}
  A.keep=()=>active()&&keep;
  hud.onclick=()=>{if(ride)arrive();else {keep=true;directory();}};
  ctx.onFrame.push(dt=>{
    if(!A.panel.open)keep=false;
    if(ride){
      if(!plaza.active){visitor.visible=false;ride=null;}
      else{
        const u=Math.min(1,(ride.elapsed+=dt)/8),dir=ride.back?-1:1;
        const x=dir*(u-.5)*480;
        visitor.position.set(x,3.88,206);visitor.rotation.y=dir<0?Math.PI:0;
        const cam=ctx.camera;
        cam.position.set(plaza.X+x+25*dir,plaza.Y+10+7*u,plaza.Z+232+u*12);
        cam.lookAt(plaza.X+x,plaza.Y+5,plaza.Z+201);
        cam.updateMatrixWorld();if(u>=1)arrive();
      }
    }
    hud.style.display=active()&&!api.game&&!A.panel.open?'block':'none';
    const text=ride?'直达地铁  ·  跳过行程':'三园导览　·　项目与返程';
    if(hud.textContent!==text)hud.textContent=text;
  });
  const api={plaza,sites,names,catalog,go,active,depart,arrive,directory,modal,
    keep:()=>{keep=true;},get riding(){return !!ride;},game:null};
  ctx.parks=api;
}

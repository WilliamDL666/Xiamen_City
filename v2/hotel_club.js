// 酒店休闲层。沿各酒店自身轴线生成，同一个房间只在来访时装配。
import {crafted} from './finish_carve.js?v=1012';
import {salonTrim} from './finish_club.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
import {openWorkshop,houseList} from './hotel_services.js?v=1012';

const styles={
  panji:['磐基','书廊','桂花冷萃','#772d3f','#9a5c39'],
  sheraton:['喜来登','花园','白桃气泡水','#266451','#895536'],
  westin:['佰翔','云端','海盐拿铁','#245072','#775039'],
  lujianghotel:['鹭江宾馆','海韵','闽南功夫茶','#246668','#86462e'],
  kempinski:['凯宾斯基','湖畔','榛果卡布奇诺','#164a50','#925a38'],
  conrad:['康莱德','海景','柚香冰美式','#243a5b','#794a33']
};
const tau=Math.PI*2,brass='#cea15b',glow='#ffe6a0',paper='#fff5d9',black='#1d1a20',oak='#4e2a28',green='#086950',dark='#29232a';
function room(T,parent,id) {
  const [hotel,title,,accent,wood]=styles[id],k=fitout(T,parent,title+' · 娱乐会所');
  const {box:b,tube:t,beam,oval:o,turn,sign,panel,plant}=k;
  const obs=[],keep=(x,z,w,d)=>obs.push([x,z,w*.5+.28,d*.5+.28]);
  // 拼木、嵌边地毯和分层灯槽
  b(0,-.15,0,18.3,.171,14.3,wood);
  for(let j=0;j<40;j++)for(let i=-2;i<=2;i++){
    const x0=Math.max(-9,i*4-2+(j%3-1)),x1=Math.min(9,i*4+2+(j%3-1));
    b((x0+x1)/2,.019,-6.825+j*.35,x1-x0-.011,.011,.343,[wood,'#a56b4a','#975e3c','#925837'][(i+7*j+3)%4]);
  }
  function rug(x,z,w,d,col){
    b(x,.031,z,w,.008,d,dark);b(x,.039,z,w-.14,.005,d-.14,brass);b(x,.044,z,w-.2,.005,d-.2,col);
    for(const s of [-1,1])for(let i=-8;i<=8;i++)b(x+i*w/20,.049,z+s*(d*.5-.21),.073,.002,.073,brass,.785);
  }
  rug(-4.28,.78,6.64,4.79,accent);rug(4.49,-2.6,5.89,4.83,oak);rug(4.66,3.42,5.89,4.12,accent);
  b(0,4.81,0,18.24,.13,14.23,'#ead4ae');
  for(const s of [-1,1]){
    b(0,0,s*7.1,18,4.85,.23,oak);b(s*9.1,0,0,.23,4.85,14.4,oak);
    for(let j=-8;j<=8;j++){
      b(j,.29,s*6.97,.91,3.94,.1,(j+9)%4?wood:accent);
      b(j+.469,.3,s*6.91,.019,3.94,.04,brass);
    }
    for(let j=-6;j<=6;j++){
      b(s*8.95,.26,j,.1,3.94,.928,accent);
      for(let i=0;i<5;i++)b(s*8.89,.25,j+.16*(i-2),.12,3.89,.041,wood);
    }
    for(const [y,h,r,c] of [[.05,.24,.28,dark],[.314,.039,.29,brass],[4.04,.1,.32,glow],[4.14,.37,.65,dark],[4.49,.085,.75,glow],[4.57,.24,.96,wood]]){
      b(0,y,s*(7-r/2),18,h,r,c);b(s*(9-r/2),y,0,r,h,14,c);
    }
    for(let j=-2;j<=2;j++){
      const x=j*3.82;
      b(x,2.39,s*6.828,.119,.774,.128,brass);
      o(x,2.83,s*6.703,.174,.302,.172,paper,11);
    }
    plant(s*8.01,.038,5.9,1.62);keep(s*8.01,5.9,1.18,1.18);
    plant(s*7.96,.038,-5.87,1.97);keep(s*7.96,-5.87,1.3,1.3);
    for(const u of [-1,1]){
      t(4.54*s,4.702,3.09*u,1.48,.106,brass,48);t(4.54*s,4.678,3.09*u,1.37,.064,paper,48);
    }
  }
  for(let j=-6;j<=6;j++)b(.212*j,4.707,0,.142,.128,12.342,wood);
  for(let j=0;j<21;j++){
    const x=Math.sin(j*2.31)*1.23,z=Math.cos(j*2.31)*1.37,y=3.64+.49*Math.cos(.67*j);
    t(x,y,z,.012,4.71-y,brass,6);t(x,y,z,.062,.147,brass,8);o(x,y-.067,z,.127,.177,.127,paper,10);
  }
  b(0,0,6.768,3.31,3.8,.251,black);b(0,.04,6.622,2.94,3.373,.056,brass);
  for(const s of [-1,1])b(.684*s,.05,6.574,1.326,3.2,.047,'#81634a');
  sign(0,3.565,6.616,2.27,.406,'返 程 客 梯',black,glow,Math.PI,'ELEVATORS');
  sign(-3.77,1.89,6.77,3.2,1.14,'娱乐会所   /   '+title,accent,paper,Math.PI,'台球     ·     飞镖     ·     钢琴');
  // 黄铜护角、六袋、15 颗球、两根球杆
  const X=-4.28,Z=.78;
  keep(X,Z,4.12,2.34);
  for(const s of [-1,1])for(const q of [-1,1]){
    const x=X+s*1.659,z=Z+q*.813;
    turn(x,.048,z,[[0,0,oak],[.217,0,brass],[.19,.076,brass],[.128,.19,wood],[.186,.3,wood],[.115,.56,oak],[.217,.733,wood],[.19,.79,brass]],14);
  }
  b(X,.714,Z,4,.255,2.218,oak);b(X,.861,Z,4.09,.039,2.279,brass);
  b(X,.948,Z,4.095,.041,2.29,green);
  for(const s of [-1,1]){
    b(X,.922,Z+s*1.094,4.125,.157,.151,wood);b(X+s*1.994,.922,Z,.151,.157,2.209,wood);
    b(X,.986,Z+s*.987,3.81,.056,.102,'#124e45');b(X+s*1.871,.986,Z,.106,.056,1.88,'#124e45');
    for(const j of [-1,0,1]){
      t(X+j*1.854,1.033,Z+s*.981,.137,.042,brass,16);t(X+j*1.854,1.075,Z+s*.981,.109,.009,black,16);
    }
    for(let j=-3;j<=3;j++)if(j)o(X+j*.484,1.082,Z+s*1.108,.019,.009,.027,paper);
    t(X+s*.942,2.669,Z,.016,2.09,brass);
    turn(X+s*.942,2.524,Z,[[0,0,paper],[.419,0,paper],[.431,.056,brass],[.113,.278,green],[.045,.356,brass]],24);
  }
  for(let j=0;j<5;j++)for(let i=0;i<=j;i++){
    const m=(j*(j+1)/2+i),x=X+.733+j*.134,z=Z+(i-j*.5)*.154;
    o(x,1.066,z,.077,.077,.077,['#f4ad33','#195895','#c33729','#81488e',black,'#eb9c33','#61a177'][m%7],14);
    if(m>6)t(x,1.045,z,.078,.041,paper,14);
    o(x,1.133,z,.026,.011,.026,paper,8);
  }
  o(X-.912,1.065,Z,.076,.076,.076,paper,14);
  for(let i=0;i<2;i++){
    beam(X-1.661,1.12,Z+.61+i*.127,X-1,1.116,Z+.64+i*.127,.034,black);
    beam(X-1,1.116,Z+.64+i*.127,X+.901,1.113,Z+.705+i*.127,.019,'#edc78c');
  }
  // 剑麻镖盘，双倍与三倍区分色
  const dx=-4.28,dy=1.873;
  b(dx,.38,-6.697,4.32,3.59,.312,dark);
  for(let j=-10;j<=10;j++)b(dx+j*.201,.432,-6.51,.154,3.412,.069,accent);
  beam(dx,dy,-6.495,dx,dy,-6.39,1.312,oak,56);beam(dx,dy,-6.39,dx,dy,-6.31,1.214,black,56);
  const marks=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
  for(let j=0;j<20;j++){
    const a=j*tau/20,p=(r,da=0)=>[dx+r*Math.sin(a+da),dy+r*Math.cos(a+da),-6.288],d=tau/40;
    const normal=j%2?paper:'#201b1c',bonus=j%2?'#139572':'#cc3928';
    for(const [r,r2,col] of [[.106,.57,normal],[.57,.64,bonus],[.64,.926,normal],[.926,1,bonus]]){
      panel([p(r,-d),p(r,d),p(r2,d),p(r2,-d)],col);
    }
    beam(...p(.112,d),...p(1,d),.004,brass,5);
    sign(...p(1.106),.185,.123,String(marks[j]),black,paper);
  }
  beam(dx,dy,-6.346,dx,dy,-6.268,.108,green,20);beam(dx,dy,-6.268,dx,dy,-6.24,.059,'#d03522',18);
  sign(dx,3.538,-6.329,2.08,.393,'绅 士 飞 镖',black,glow,0,'DARTS');
  b(dx,.033,-3.56,2.362,.009,.072,brass);keep(dx,-6.65,4.32,.83);

  // 三角钢琴：连贯的弧形琴壳、打开的琴盖、独立的 88 键与黄铜弦列
  const px=4.47,pz=-2.03;
  keep(px,-3.19,3.45,3.29);keep(px,-.802,1.557,.688);
  for(const [x,z]of [[-1.366,.27],[1.366,.27],[-.802,-2.429]]){
    turn(px+x,.044,pz+z,[[.064,0,brass],[.085,.106,brass],[.057,.175,black],[.099,.79,black],[.142,.914,black]],10);
  }
  const edge=[[-1.614,.195],[1.614,.195],[1.614,-.951],[1.55,-1.201],[1.359,-1.41],[1.104,-1.52],[.804,-1.594],[.475,-1.646],[.178,-1.76],[-.021,-1.957],[-.128,-2.294],[-.226,-2.557],[-.408,-2.777],[-.717,-2.921],[-1.027,-2.954],[-1.342,-2.809],[-1.554,-2.566],[-1.614,-2.312]];
  for(let i=0;i<edge.length;i++){
    const [x,z]=edge[i], [u,v]=edge[(i+1)%edge.length];
    const cap=(x,z,h)=>[px-1.614+(1.614+x)*.874,1.309+(x+1.614)*.473+h,pz+z];
    panel([[px+x,.831,pz+z],[px+u,.831,pz+v],[px+u,1.323,pz+v],[px+x,1.323,pz+z]],black);
    panel([[px+x,1.189,pz+z],[px+u,1.189,pz+v],[px-.6,1.189,pz-.862],[px-.6,1.189,pz-.862]],wood);
    for(const h of [0,.051])panel([cap(x,z,h),cap(u,v,h),cap(-.6,-.862,h),cap(-.6,-.862,h)],black);
    beam(...cap(x,z,.024),...cap(u,v,.024),.027,dark);beam(px+x,1.323,pz+z,px+u,1.323,pz+v,.016,brass);
  }
  beam(px+.943,1.28,pz-.53,px+.684,2.53,pz-.768,.028,black);
  for(let i=0;i<42;i++){
    const u=px-1.288+i*.066;beam(u,1.231,pz-.05,u,1.231,pz-(i<16?2.506:1.337),i%7?.007:.029,brass,5);
  }
  b(px,.833,pz+.423,3.214,.149,.613,black);
  for(let j=0;j<52;j++){
    const x=px+(j-25.5)*.058;
    b(x,.982,pz+.497,.056,.037,.418,paper);
    if(j<51&&![1,4].includes(j%7))b(x+.029,1.018,pz+.408,.031,.042,.262,black);
  }
  sign(px,1.19,pz+.205,.622,.151,'L U D A O',black,brass);
  b(px,1.316,pz-.107,.955,.478,.058,dark);b(px,1.331,pz-.062,.889,.437,.032,paper);
  for(let n=0;n<3;n++)for(let j=0;j<5;j++)for(const d of [-1,1])b(px+.223*d,1.411+n*.126+j*.015,pz-.043,.358,.004,.004,oak);
  for(let n=0;n<72;n++)o(px+(n%2?.228:-.228)+((n*29)%37-18)*.009,1.418+(n%3)*.126+(n%7)*.008,pz-.035,.009,.006,.004,black);
  for(const s of [-1,1]){
    for(const q of [-1,1])t(px+s*.559,.051,-.816+q*.207,.053,.519,black);
    t(px+.206*s,.16,pz+.356,.029,.74,brass);
  }
  b(px,.56,-.813,1.35,.129,.556,black);if(!crafted)o(px,.707,-.813,.761,.113,.36,oak,17);
  for(const j of [-1,0,1])b(px+j*.124,.15,pz+.45,.081,.045,.37,brass);
  for(let i=-18;i<=18;i++){
    const h=1.19+.812*Math.cos(i*.414)+.377*Math.cos(i*.88);
    b(px+i*.142,1.96-h*.29,-6.732,.063,h,.111,brass);
  }
  sign(px,3.59,-6.594,2.788,.431,'海  风  琴  室',black,glow,0,'PIANO');
  // 水吧。镜面背柜、杯架、手冲台与可操作饮品
  keep(0,-5.593,3.681,2.692);
  b(0,.038,-4.729,3.628,1.026,.842,accent);
  for(let j=-13;j<=13;j++)b(j*.129,.122,-4.29,.033,.871,.076,brass);
  b(0,1.03,-4.736,3.711,.062,.927,brass);b(0,1.092,-4.732,3.81,.078,.997,paper);
  b(0,.033,-6.531,3.663,3.881,.573,black);
  for(let j=0;j<3;j++){
    const y=1.106+j*.604;
    b(0,y,-6.084,3.52,.048,.367,brass);
    for(let n=-7;n<=7;n++){
      const x=.211*n,h=.316+((n+8+j*3)%3)*.057,c=[green,'#853829','#b58039',accent][(n+9+j)%4];
      turn(x,y+.048,-6.087,[[.067,0,c],[.068,h*.271,c],[.068,h*.31,paper],[.068,h*.637,paper],[.068,h*.709,c],[.029,h*.809,c],[.022,h,c],[.024,h+.036,brass]],9);
    }
  }
  sign(0,3.277,-6.193,3.324,.664,hotel+'   ·   '+title,accent,glow,0,'CLUB   &   LOUNGE');
  for(const s of [-1,1]){
    b(1.59*s,1.171,-4.74,.181,.269,.182,oak);o(1.59*s,1.594,-4.74,.166,.218,.166,glow,12);
    b(1.59*s,1.802,-4.74,.16,.024,.161,brass);
  }
  if(!crafted)for(let i=0;i<4;i++)k.latte(-.689+i*.201,1.172,-4.521);
  if(!crafted)k.pastry(.721,1.173,-4.771,true);
  for(const s of [-1,1]){
    for(const z of [2.39,4.639]){
      const x=4.75+s*1.632;
      keep(x,z,1.281,1.256);
      if(crafted)continue;
      t(x,.057,z,.379,.269,oak,16);t(x,.216,z,.564,.218,brass,18);o(x,.49,z,.696,.234,.663,'#dc9868',18);
      for(let j=-7;j<=7;j++){
        const u=j*.194;
        t(x+s*Math.cos(u)*.529,.406,z+Math.sin(u)*.538,.134,.526+.246*Math.cos(u),'#c26c48',10);
      }
    }
    keep(4.75,3.47,1.532,2.04);
  }
  for(let j=0;j<2;j++){
    const z=3.013+j*.979;
    t(4.75,.052,z,.284,.071,black,16);t(4.75,.121,z,.061,.544,brass);t(4.75,.658,z,.566,.063,paper,26);
    if(!crafted){k.latte(4.488,.727,z+.079);k.pastry(4.89,.727,z-.052);}
  }
  for(let j=-2;j<=2;j++){
    t(-5.19+j*.566,.035,5.364,.194,.141,black);
    beam(-5.19+j*.566,.076,5.364,-5.053+j*.566,1.972,5.14,.029,wood);
    beam(-5.053+j*.566,1.972,5.14,-4.972+j*.566,2.966,5.03,.021,paper);
  }
  for(const h of [.12,1.78])b(-5.02,h,5.41,3.26,.061,.183,brass);
  keep(-5.02,5.41,3.26,.6);
  salonTrim(k.root,id,styles[id]);
  k.flush();return obs;
}

export function hotelClub(ctx){
  const T=ctx.THREE,root=new T.Group(),ui=ctx.atlas;
  root.name='酒店 · 娱乐会所';root.visible=false;root.userData.metroKeep=true;ctx.scene.add(root);
  let id=null,origin=null,obs=[],c=1,s=0;
  // 会所是封闭的独立楼层。外墙 GLB 会迟于房间载入，所以同时照顾首次进入和后到的模型。
  let host=null,hiddenShell=null;
  function coverExterior(){
    const shell=host?.landmark;
    if(shell?.visible){shell.visible=false;hiddenShell=shell}
  }
  function exitRoom(){
    root.visible=false;origin=null;
    if(hiddenShell&&ctx.hotelVenues?.active?.id!==id&&!ctx.hotelFloors?.byId(id)?.inside(ctx.__P))hiddenShell.visible=true;
    hiddenShell=host=null;
  }
  const loc=(x,z)=>[(x-root.position.x)*c-(z-root.position.z)*s,(x-root.position.x)*s+(z-root.position.z)*c];
  const near=(x,z,y)=>origin!==null&&Math.abs(y-root.position.y)<3.05&&Math.abs(x-root.position.x)<13&&Math.abs(z-root.position.z)<13;
  const inside=p=>{
    if(!p||!near(p.x,p.z,p.y))return false;
    const [x,z]=loc(p.x,p.z);return Math.abs(x)<9.16&&Math.abs(z)<7.16;
  };
  ctx.freeZones.push((x,z,y)=>inside({x,z,y}));
  ctx.surfaces.push((x,z,y)=>inside({x,z,y})?root.position.y+.049:null);
  ctx.blockers.push((x,z,y)=>{
    if(!near(x,z,y))return false;
    const [u,v]=loc(x,z);
    return Math.abs(u)>8.47||Math.abs(v)>6.27||obs.some(([a,b,w,d])=>Math.abs(a-u)<w&&Math.abs(b-v)<d);
  });
  function visit(h){
    if(origin||!styles[h])return false;
    const sea=h==='conrad',lake=h==='kempinski',hotel=sea?ctx.towerA:lake?ctx.kempinski:ctx.kempinski.inns.byId(h);
    if(!hotel)return false;
    const floor=sea&&hotel.FL.find(q=>q.k==='lobby');
    const at=sea?hotel.L2W:hotel.world,[x,z]=sea?at(...floor.c):at(0,lake?12:-7.6),[u,v]=at(0,0),[a,b]=at(0,1);
    const y=sea?floor.y+10:hotel.Y+(lake?35:12);
    if(id!==h){
      root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});
      root.clear();obs=room(T,root,h);id=h;
    }
    s=a-u;c=b-v;
    const rot=Math.atan2(s,c);
    root.position.set(x,y,z);root.rotation.y=rot;root.visible=true;root.updateMatrixWorld(true);
    const p=ctx.__P;
    origin={x:p.x,y:p.y,z:p.z,yaw:p.yaw,pitch:p.pitch};
    host=hotel;coverExterior();
    Object.assign(p,{x:x+s*5.23,y:y+.049,z:z+c*5.23,yaw:rot+Math.PI,pitch:0,air:false,jT:0,vy:0});
    ctx.toast?.(styles[h][0]+' · '+styles[h][1]+'会所','左侧台球、飞镖，右侧钢琴，身后客梯返回');
    return true;
  }
  function leave(){
    if(!origin)return;
    Object.assign(ctx.__P,origin,{vy:0,air:false,jT:0});
    exitRoom();
  }
  function drinks(h,seat){
    const [hotel,flavour,gift]=houseList[h];
    const options=[[flavour,18,14],['温热牛奶',9,8],['柠檬水',0,4]].map(([n,p,st])=>[n+(p?'   ¥'+p:'   免费'),()=>{
      ctx.tablePlay.eat({n,p,st,where:hotel,id:'hotel_sip',kind:'food',mins:6,cd:18},{seat});
    },{n,note:'现饮 · 基础体力 +'+st}]);
    options.push(['调饮工坊 · 制作或打包',()=>openWorkshop(ctx,h,'drink')],['城市礼物 · '+gift,()=>openWorkshop(ctx,h,'gift')]);
    ui.menu(hotel+' · 饮品与手作','一人份现制饮品，含客房服务费。参加手作可赚小费，集齐六店印章有额外奖励。',options);
  }
  async function start(game){
    if(!inside(ctx.__P))return;
    const {playClub}=await import('./club_play.js?v=1012');
    if(!inside(ctx.__P))return;
    return playClub(ctx,game,root,root.position.y);
  }
  function target(){
    const p=ctx.__P;
    if(!inside(p))return;
    const [x,z]=loc(p.x,p.z);
    if(Math.abs(x)<2&&z>4.16)return {label:'客梯 · 返回来处',f:leave};
    if(x< -2.18&&z< -2.41)return {label:'飞镖 · 投掷挑战',f:()=>start('dart')};
    if(x< -1.18&&z<3.7&&z> -2.41&&x> -7.84)return {label:'台球 · 瞄准进袋',f:()=>start('pool')};
    if(x>2&&z<.687&&x<7.65)return {label:'三角钢琴 · 弹奏',f:()=>start('piano')};
    if(Math.abs(x)<2.26&&z< -2.23||x>2.05&&z>1.15)return {label:'会所 · 茶饮与咖啡',f:()=>drinks(id)};
  }
  const prev=ui.local;ui.local=()=>inside(ctx.__P)?target():prev?.();
  ctx.onFrame.push(()=>{if(origin){if(!inside(ctx.__P))exitRoom();else coverExterior()}});
  return {inside,root,visit,leave,drinks,start,target,get activeId(){return origin?id:null},get name(){return id?styles[id][0]+' · '+styles[id][1]+'会所':'';}};
}

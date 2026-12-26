// 海上世界与厦门站。餐台、可站位置和菜单从同一家商铺数据产生。
import {carve,crafted} from './finish_carve.js?v=1012';

import {dishTargets,pointToOrder} from './sample_aim.js?v=1012';
import {dishKind,drawDish} from './table_meals.js?v=1012';

const {sin,cos,PI}=Math;
const mint='#16796e',shell='#ffefcc',ink='#23334d',orange='#f48146',straw='#ffcc66',white='#fff8e9';
const menu={
  烤肠:['脆皮烤肠',9,10],白桃乌龙:['白桃乌龙',12,8],
  冰淇淋:['草莓双球',13,11,'cone'],奶茶:['手摇奶茶',16,14,'tea'],
  烤串:['炭火肉串',14,15,'skewer'],海蛎煎:['海蛎煎',20,25,'oyster'],
  烧仙草:['烧仙草',12,12,'jelly'],糖画:['海豚糖画',10,8],
  沙茶面:['沙茶面',22,30,'noodle'],鱼丸:['鱼丸汤',14,17,'soup'],
  茶:['功夫茶',9,6],鲜椰:['椰子水',12,10],咖啡:['拿铁咖啡',17,11],
  冰粉:['红糖冰粉',10,9],花茶:['茉莉花茶',11,7],土笋冻:['土笋冻',16,12,'ice'],
  芒果:['芒果冰',16,14,'juice'],蛋挞:['蛋挞',8,11],
  海鲜:['蒜蓉烤生蚝',36,28,'sea'],薯饼:['厦门馅饼',7,10],
  茶点:['麻糍',7,10],五香:['炸五香',12,14,'roll'],汤:['花生汤',7,11,'peanut'],
  甜汤:['四果汤',12,12,'fruit'],串:['鱼丸串',10,11],果汁:['鲜榨柳橙汁',13,9],
  可颂:['海盐可颂',14,17],餐盒:['卤肉饭套餐',19,27]
};
const shop={
 海鲜餐厅:['海鲜','海蛎煎','鱼丸','沙茶面','甜汤'],咖啡:['咖啡','可颂','蛋挞','茶点'],
 冰淇淋:['冰淇淋','芒果','甜汤'],奶茶:['奶茶','白桃乌龙','花茶'],
 餐厅:['沙茶面','鱼丸','五香','汤','餐盒'],便利店:['鲜椰','可颂','薯饼','果汁'],
 烤肠:['烤肠','烤串','鲜椰'],鱼丸串:['串','鱼丸','五香'],椰子水:['鲜椰','芒果'],
 饮料:['果汁','白桃乌龙','鲜椰'],餐饮:['餐盒','沙茶面','鱼丸','五香','汤'],
 饮品:['咖啡','白桃乌龙','果汁','奶茶'],伞桌:['海鲜','鱼丸','奶茶','冰淇淋','烤串','海蛎煎','沙茶面','五香','甜汤']
};
export function snackList(title){
  const name=title.replace(/推车$|亭$/,'');
  const ids=shop[name]||(Object.hasOwn(menu,name)?[name]:[]);
  return ids.map(k=>{
    const [n,p,st,recipe]=menu[k];
    return {n,p,st,recipe,id:'seaside_'+k,kind:'food',cd:2,mins:4}
  });
}
function bind(ctx,where,pos,items,seat,r=2.42,targets){
  if(!items.length||!ctx.grounds||!ctx.tablePlay)return;
  const service=()=>ctx.tablePlay.menu(where,items,{angle:pos.yaw,seat,aim:service.aim?.()});
  if(crafted)pointToOrder(ctx,service,items,targets);
  service.foodAction=true;service.yaw=pos.yaw;
  ctx.grounds.gate(pos.x,pos.z,where+(seat?' · 入座点餐':' · 点单'),service,r,pos.y);
}
// 现做窗口的餐台。台面物件和菜单对应，整条街合并一次绘制。
function foodStand(k,items,theme,wide=false){
 const {box:b,ball:o,disk:d,ring:ring,line:l}=k;
 const width=wide?3.45:2.04;
 b(ink,0,.501,0,width,.981,.65,.057);
 b(theme,0,.52,.33,width-.084,.85,.027,.024);
 b(shell,0,.984,0,width+.132,.091,.744,.023);
 for(const i of [-1,1]){
   b(straw,0,.53+i*.371,.353,width-.132,.024,.016,0,0,.26);
   b(ink,i*(width*.5-.081),1.26,-.255,.052,2.49,.056,.012)
 }
 b(theme,0,2.421,-.06,width+.151,.246,.64,.028);
 b(shell,0,2.286,.164,width+.124,.039,.178,0,0,.84);
 k.sign(0,.521,.356,1.322,.414,items[0].n,'XIAMEN',theme,shell);
 for(let i=-2;i<=2;i++)b(i%2?orange:white,i*.315,1.99,-.235,.262,.53,.023,.009);
 if(wide)for(let i of [-1,1]){
   d(straw,i*1.3,2.154,.046,.023,.378,8);
   d(theme,i*1.3,1.986,.046,.146,.101,12);
   o(white,i*1.3,1.907,.046,.068,.066,.068,8,0,.64);
 }
 b(ink,.712,1.162,.153,.259,.28,.104,.022);
 b('#418d9b',.712,1.2,.21,.203,.153,.016,0,0,.31);
 l(straw,[[.64,1.09,.21],[.784,1.09,.21]],.011,5,.42);
 for(let i=-1;i<=1;i++)ring(i===0?orange:shell,.707,1.043+.023*(i+1),-.082,.105,.105,.014,0,10);
}
// 餐台上沿用实物菜谱，缩减重复配料和弧面分段，合入场地批次。
function sample(k,n){
 const kind=dishKind(n);
 const brush={
   counter:true,
   box(x,y,z,w,h,d,color,r,a){k.box(color,x,y,z,w,h,d,w<.02?0:r,a)},
   oval(x,y,z,w,h,d,color,a=0){
     if(w<.004&&h<.003)return;
     const draw=()=>k.ball(color,0,0,0,w,h,d,w>.02?8:5);
     k.at(x,y,z,a,1,draw)
   },
   ring(x,y,z,r,t,color){k.ring(color,x,y,z,r,r,t,0,r>.062?14:9)},
   wheel(x,y,z,r,h,color,rb=r){k.pot(color,x,y,z,[[-h*.5,rb,.86],[h*.5,r,1.08]],r>.049?14:8)},
   lathe(x,y,z,profile,color){k.pot(color,x,y,z,profile.map(([r,h])=>[h,r]),16)},
   line(path,r,color){k.line(color,path,r,5)},
   leaves(x,y,z,r,count){
     for(let j=0;j<count;j++){
       const a=j*6.283/count;
       this.oval(x+r*.56*sin(a),y+.01,z+r*.56*cos(a),r*.23,.004,r*.44,j%2?0x96bf43:0x52a334,a)
     }
   },
   sesame(x,y,z,r){
     for(let i=0;i<5;i++)k.ball(straw,x+r*.7*sin(i*1.257),y,z+r*.7*cos(i*1.257),.006,.002,.004,5)
   }
 };
 k.disk(white,0,.012,0,.169,.021,16);
 k.ring(straw,0,.023,0,.165,.165,.004,0,16);
 k.at(0,.023,0,PI,1,()=>{
   if(kind==='cone')k.pot(mint,0,0,0,[[0,.056],[.024,.033],[.102,.035]],10);
   if(kind==='cup'&&/乌龙|花茶|功夫茶|咖啡/.test(n)){
     for(let j of [-1,1])k.at(j*.076,0,0,j<0?PI:0,1,()=>drawDish(brush,n,kind));
   }else drawDish(brush,n,kind)
 })
}
// 标牌、菜品、准星判定共享同一个陈列位置。
function samples(items,width){
 return Array.from({length:3},(_,j)=>[(j-1)*width-.112,.112,0,j%items.length,.197])
}
function display(k,items,width){
 for(const [x,,,i] of samples(items,width)){
   const {n,p}=items[i];
   k.at(x,0,0,0,1,()=>sample(k,n));
   k.box(ink,x,.047,.223,.34,.087,.019,.01);
   k.sign(x,.047,.234,.323,.078,n+'  ¥'+p,'',ink,white)
 }
}

export function seasideTables(ctx,out,canopies,booths,P){
 const {frame,shops,vendors,market}=out;
 const angle=Math.atan2(-frame.s[1],frame.s[0]),[x,z]=frame.O,y=out.fountain.y;
 const row=p=>[(p.x-x)*frame.s[0]+(p.z-z)*frame.s[1],(p.x-x)*frame.t[0]+(p.z-z)*frame.t[1]];
 const cases=[];
 for(const point of shops.concat(vendors,market.stalls)){
   const list=snackList(point.n);
   if(!list.length)continue; // 市集书店、票务、手作等商户没有餐品。
   const [u,v]=row(point),tent=market.stalls.indexOf(point);
   const put=(t,face,height,width,dx=0,scale=1)=>{
     const [X,Z]=P(u,t),spots=samples(list,width).map(([a,h,z,id,r])=>[dx+scale*a,scale*h,z,id,r*scale]);
     bind(ctx,'海上世界 · '+point.n,point,list,null,2.42,dishTargets(X,y+height,Z,angle+face,spots));
     cases.push([u,0,t,face,k=>{
       if(!point.kind&&tent<0)foodStand(k,list,/咖啡|茶|冰/.test(point.n)?mint:'#ab4634');
       k.at(dx,height,0,0,scale,()=>display(k,list,width))
     }])
   };
   if(tent>=0){
     const q=booths[tent];
     put(q.t+q.fd*1.05,q.fd<0?PI:0,.956,.64)
   }else if(point.kind){
     const cart=point.kind==='cart';
     put(v+(cart?1.6:1),PI,cart?1.042:1.034,.524)
   }else put(v+1.527,PI,1.032,.476,-.184,.873)
 }
 for(let i=0;i<canopies.length;i++){
   const u=canopies[i],[cx,cz]=P(u.s,u.t);
   for(let j=0;j<u.seats.length;j++){
     // 其余位置为排好的坐姿游客保留。
     if((i*4+j)%3!==1)continue;
     const t=u.seats[j],[sx,sz]=P(t.s,t.t),a=Math.atan2(cx-sx,cz-sz);
     const seat={x:sx,z:sz,y:y+.47,a,top:.314,reach:.616,side:j%2?1:-1};
     bind(ctx,'海上世界 · 海风伞座',{x:sx,z:sz,y,yaw:a},snackList('伞桌'),seat,1.84);
   }
 }
 // 导出到一组随距离切换的模型，行人靠近时再绘制餐具与菜单。
 if(crafted)carve(ctx.scene,'海上世界 · 小吃市集与临海食窗',k=>{
   for(const [s,h,t,a,build] of cases)k.at(s,h,t,a,1,()=>build(k))
 },{x,y,z,yaw:angle,range:228})
}

export function stationDining(ctx,root,spots,toWorld,base,heading,rect){
 for(const p of spots){
   const [x,z]=toWorld(p.x-p.s*1.85,p.z);
   const list=snackList(p.n),[X,Z]=toWorld(p.x,p.z),a=heading-p.s*PI/2;
   if(!list.length)continue;
   const targets=samples(list,.496).map(([u,h,z,i,r])=>[u-.14,h,z,i,r]);
   bind(ctx,'厦门站 · '+p.n+'窗口',{x,y:base,z,yaw:heading+p.s*PI/2},list,null,2.27,
     dishTargets(X,base+1.034,Z,a,targets));
   if(crafted)rect(p.x-.364,p.x+.364,p.z-1.717,p.z+1.717,p.y-.025,p.y+1.09)
 }
 if(!crafted)return;
 carve(root,'候车厅 · 现做窗口',k=>{
   for(const p of spots)k.at(p.x,p.y,p.z,-p.s*PI/2,1,()=>{
     const items=snackList(p.n);
     if(!items.length)return;
     foodStand(k,items,p.n==='饮品'?mint:ink,true);
     k.at(-.14,1.034,0,0,1,()=>display(k,items,.496));
     k.sign(-1.124,1.353,.038,.483,.658,items[0].n,'¥ '+items[0].p,ink,shell);
     k.box(ink,-1.124,1.059,.023,.55,.059,.249,.021)
   })
 },{range:128})
}

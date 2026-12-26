// 行政酒廊里的现调吧和城市礼物柜。底面标高 0，正面朝向本地 +Z。
import {fitout} from './arcade_kit.js?v=1012';
import {serviceDesk} from './hotel_service_games.js?v=1012';

const ivory='#fff0cf',gold='#e1b05e',oak='#774636',walnut='#422427',steel='#b0c5cb',ink='#213038',jade='#347668';
export const houseList={
 panji:['磐基','桂花冷萃','书廊藏书灯','#722e44','#d58143','桂花蜜|冷萃咖啡|燕麦奶','menu/local/cold.webp'],
 sheraton:['喜来登','白桃气泡水','花园永生花','#235947','#ee967f','白桃汁|苏打水|青柠汁','goods/peachjuice.webp'],
 westin:['佰翔','海盐拿铁','云端客机摆件','#25547e','#916349','浓缩咖啡|鲜牛奶|海盐奶盖','menu/local/seasalt.webp'],
 lujianghotel:['鹭江宾馆','闽南功夫茶','鹭江帆影','#155f61','#a95130','热泉水|乌龙茶汤|桂花蜜','food_hd/home_tea.webp'],
 kempinski:['凯宾斯基','榛果卡布奇诺','湖月金桥','#144f57','#a66d49','榛果糖浆|浓缩咖啡|奶泡','menu/cafe_latte.png'],
 conrad:['康莱德','柚香冰美式','双塔夜灯','#2b3955','#df8536','红柚汁|冰水|浓缩咖啡','menu/local/icedlatte.webp']
};
function millwork(k,x,bar,hue,name,item){
 const {box:b,tube:t,sign,oval:o,turn}=k,z=-7.2;
 b(x,.02,z,3.14,.126,1.074,walnut);
 b(x,.146,z,3.272,.789,1.12,hue);
 for(let j=-18;j<=18;j++)b(x+j*.087,.151,z+.567,.026,.772,.039,j%5?oak:gold);
 for(const i of [-1,1]){
  b(x+1.645*i,.132,z,.042,.79,1.1,oak);
  b(x+1.512*i,.09,z-.49,.066,2.531,.067,gold);
  t(x+1.512*i,2.625,z-.49,.056,.052,gold);
  o(x+1.512*i,2.714,z-.49,.062,.087,.062,ivory);
  for(let j=0;j<6;j++)b(x+i*1.667,.151,z+.18*(j-2.5),.022,.771,.039,gold);
 }
 b(x,.933,z,3.381,.042,1.21,gold);
 b(x,.975,z,3.399,.072,1.22,ivory);
 b(x,2.201,z-.446,3.263,.412,.149,walnut);
 b(x,2.243,z-.363,3.12,.328,.022,gold);
 sign(x,2.258,z-.347,3.087,.294,name+'   /   '+(bar?'调饮工坊':'城市礼物'),hue,ivory);
 for(const j of [-1,0,1]){
  const X=x+j*1.049;
  t(X,2.036,z-.426,.019,.181,gold);
  turn(X,1.991,z-.426,[[0,0,ivory],[.136,0,ivory],[.148,.026,gold],[.067,.112,hue],[.035,.134,gold]],14);
 }
 b(x,.326,z+.601,1.793,.408,.023,gold);
 sign(x,.34,z+.616,1.761,.379,item,hue,ivory,0,bar?'HOUSE SPECIAL':'XIAMEN SOUVENIRS');
 // 台面小票机、收款屏与商品立牌
 const i=bar?1:-1,X=x+i*1.32;
 b(X,1.047,z+.319,.312,.038,.18,walnut);
 b(X,1.083,z+.273,.045,.116,.043,gold);
 b(X,1.132,z+.294,.342,.226,.037,ink);
 sign(X,1.151,z+.315,.315,.192,bar?'调 饮':'装 盒',hue,ivory,0,bar?'¥18':'¥32');
 b(X-i*.294,1.047,z+.312,.167,.105,.162,ink);
 b(X-i*.294,1.15,z+.344,.135,.009,.073,steel);
 b(X-i*.294,1.15,z+.321,.113,.095,.003,ivory);
 for(let j=0;j<4;j++)b(X-i*.294,1.169+j*.014,z+.324,.078,.004,.003,oak);
}
function coffee(k,hue,tint,recipe,tea){
 const {box:b,tube:t,sign,beam,oval:o,turn}=k,z=-7.2,x=-5;
 for(const u of [-1,1])for(let j=0;j<2;j++){
  const X=x+u*(.71+.453*j);
  b(X,1.047,z-.326,.414,.113,.352,oak);
  turn(X,1.158,z-.316,[[.132,0,walnut],[.142,.04,hue],[.115,.096,gold],[.115,.344,j?tint:'#dba562'],[.118,.367,gold],[.051,.397,hue],[0,.401,hue]],18);
  o(X,1.579,z-.316,.037,.03,.037,gold);
  beam(X,1.234,z-.224,X,1.236,z-.106,.019,steel);
  t(X,1.193,z-.106,.019,.106,gold);
  sign(X,1.034,z-.144,.406,.113,recipe[(u===1?2:0)+j]||'冰水',hue,ivory);
 }
 if(!tea){
  b(x,1.047,z-.26,1,.529,.341,ink);
  b(x,1.319,z-.112,.966,.217,.33,hue);
  b(x,1.508,z-.146,.98,.049,.471,steel);
  b(x,1.05,z+.028,.969,.04,.462,steel);
  for(let j=-12;j<=12;j++)b(x+j*.037,1.091,z+.139,.014,.006,.246,ink);
  for(const s of [-1,1]){
   const X=x+s*.252;
   t(X,1.268,z+.013,.091,.067,gold);
   beam(X,1.283,z+.038,X+s*.187,1.253,z+.217,.019,ink);
   t(X,1.232,z+.046,.013,.042,steel);
   k.latte(X,1.098,z+.128);
   beam(X,1.426,z+.061,X,1.426,z+.076,.057,gold,18);
   beam(X,1.426,z+.077,X,1.426,z+.084,.048,ivory,18);
   beam(X,1.426,z+.086,X+.017*s,1.46,z+.086,.004,ink,5);
   for(let j=-2;j<=2;j++)t(X+j*.077,1.557,z-.139,.037,.091,ivory,10);
  }
 }else{
  b(x,1.049,z-.067,.987,.093,.6,walnut);
  for(let j=-10;j<=10;j++)b(x+j*.045,1.143,z-.067,.032,.011,.587,oak);
  turn(x,1.154,z-.15,[[.122,0,walnut],[.214,.114,oak],[.201,.19,'#ae5133'],[.144,.239,oak],[.161,.25,gold],[.133,.262,oak],[.046,.302,oak],[0,.312,oak]],22);
  o(x,1.487,z-.15,.041,.041,.041,oak);
  beam(x-.1,1.251,z-.15,x-.347,1.416,z-.15,.041,oak);
  for(let j=0;j<10;j++){
   const p=i=>[x+.184+.151*Math.sin(i*.314),1.301+.087*Math.cos(i*.314),z-.15];
   beam(...p(j),...p(j+1),.02,oak);
  }
  for(let j=-2;j<=2;j++)t(x+j*.155,1.155,z+.143,.058,.078,ivory);
 }
 for(let j=0;j<3;j++){
  const X=x-1.329+j*.262;
  turn(X,1.047,z+.229,[[.087,0,hue],[.115,.149,tint],[.101,.211,tint],[.117,.217,gold],[.107,.236,ivory],[0,.236,ivory]],16);
  o(X,1.286,z+.216,.072,.021,.072,ivory);
  beam(X+.021,1.25,z+.218,X+.082,1.445,z+.221,.009,hue);
 }
 k.pastry(x+.612,1.048,z+.254,true);k.pastry(x+.301,1.048,z+.4);k.latte(x-.25,1.048,z+.423);
}
function gifts(k,hue,tint){
 const {box:b,beam,sign,tube:t,oval:o}=k,x=5,z=-7.2;
 for(const s of [-1,1]){
  const X=x+s*1.1;
  b(X,1.047,z-.44,.743,.89,.049,oak);
  for(let j=0;j<3;j++){
   const y=1.052+j*.317;
   b(X,y,z-.309,.779,.026,.36,gold);
   for(let i=-1;i<=1;i++){
    const a=X+i*.234,h=.15+((j+i+1)%3)*.037,c=[hue,tint,'#bf6354'][(j-i+1)%3];
    b(a,y+.027,z-.282,.215,h,.2,c);
    b(a,y+h+.03,z-.282,.229,.034,.22,ivory);
    b(a,y+.027,z-.169,.035,h+.043,.007,gold);
    for(const u of [-1,1])o(a+u*.024,y+h+.088,z-.26,.033,.022,.021,gold);
   }
  }
 }
 // 珐琅托盘、缎带卷、丝带剪、礼品袋
 t(x,1.047,z-.074,.512,.053,walnut,32);t(x,1.101,z-.074,.487,.038,gold,32);t(x,1.14,z-.074,.462,.031,hue,32);
 for(let i=0;i<3;i++){
  const X=x+1.046+i*.205;
  b(X,1.047,z+.19,.173,.224,.156,[hue,tint,oak][i]);
  b(X,1.05,z+.27,.031,.211,.01,gold);
  for(const s of [-1,1])beam(X+s*.047,1.271,z+.218,X+s*.033,1.354,z+.218,.005,oak);
  beam(X-.033,1.354,z+.218,X+.033,1.354,z+.218,.005,oak);
 }
 for(let i=0;i<3;i++)t(x+.733,1.047+i*.066,z+.311,.1,.063,[gold,tint,hue][i]);
 sign(x,1.049,z+.532,.71,.135,'城市限定藏品',hue,ivory);
}
function specimen(T,root,id,hue,tint){
 const k=fitout(T,root,'城市藏品 · '+houseList[id][2]),{box:b,tube:t,beam,oval:o,panel}=k;
 t(0,0,0,.425,.035,ivory,30);
 if(id==='conrad'){
  for(const s of [-1,1])for(let j=0;j<15;j++){
   const w=.24-(j/15)**2*.189,x=s*(.157+.065*j/15);
   b(x,.037+j*.041,.066*s,w,.039,.177,hue);b(x,.038+j*.041,.066*s,w+.005,.008,.181,gold);
  }
 }else if(id==='westin'){
  o(0,.276,0,.46,.095,.102,ivory,19);
  beam(0,.03,0,0,.233,0,.024,gold);
  for(const s of [-1,1]){
   panel([[-.14,.291,.066*s],[.14,.291,.061*s],[.219,.309,.426*s],[.13,.309,.417*s]],hue);
   beam(-.072,.227,s*.218,.083,.227,s*.218,.046,tint,12);
   panel([[.294,.323,0],[.391,.296,0],[.441,.491,0],[.376,.487,0]],hue);
   for(let i=-3;i<5;i++)o(.065*i,.301,.091*s,.014,.018,.016,hue);
  }
 }else if(id==='kempinski'){
  t(0,.039,0,.372,.042,hue,32);o(.039,.393,0,.219,.219,.089,gold,22);
  for(let i=-9;i<=9;i++){
   const y=.186-i*i*.001;
   b(i*.043,y,.127,.044,.032,.107,oak);t(i*.043,y,.154,.007,.091,ivory,6);
  }
 }else if(id==='sheraton'){
  t(0,.039,0,.147,.137,hue,13);
  for(let j=0;j<14;j++){
   const x=.166*Math.sin(j*4),z=.156*Math.cos(j*4),y=.309+j*.019;
   beam(0,.112,0,x,y,z,.009,jade,6);
   for(let q=0;q<5;q++)o(x+.048*Math.cos(q*1.257),y,z+.048*Math.sin(q*1.257),.041,.045,.038,j%2?tint:ivory);
   o(x,y+.034,z,.043,.039,.041,gold);
  }
 }else if(id==='lujianghotel'){
  o(0,.14,0,.39,.082,.149,oak,18);t(0,.165,0,.013,.468,gold);
  for(const s of [-1,1])panel([[.021*s,.222,0],[.341*s,.222,0],[.176*s,.386,.067],[.021*s,s===1?.487:.601,0]],s===1?tint:ivory);
 }else{
  for(let j=0;j<3;j++)b(.025*j,.037+j*.081,0,.546,.079,.35,[hue,oak,tint][j],j*.241);
  t(0,.277,0,.016,.311,gold);k.turn(0,.442,0,[[.227,0,gold],[.214,.016,ivory],[.134,.186,ivory],[.132,.192,gold],[0,.197,hue]],18);
 }
 const model=k.flush();model.position.set(5,1.173,-7.274);return model;
}
export function openWorkshop(ctx,id,mode){return serviceDesk(ctx,id,houseList,mode)}
export function hotelServices(ctx,h,group){
 const {id}=h,{THREE:T}=ctx,[name,drink,gift,hue,tint,recipe]=houseList[id];
 const kit=fitout(T,group,name+' · 调饮及礼物工坊');
 for(const bar of [true,false])millwork(kit,bar?-5:5,bar,hue,name,bar?drink:gift);
 coffee(kit,hue,tint,recipe.split('|'),id==='lujianghotel');gifts(kit,hue,tint);kit.flush();
 const model=specimen(T,group,id,hue,tint);
 ctx.onFrame.push(dt=>{if(group.visible&&ctx.__P&&h.inside(ctx.__P))model.rotation.y+=dt*.73});
 const open=mode=>openWorkshop(ctx,id,mode);
 function target(p){
  const {x,z}=h.local(p.x,p.z);
  if(Math.abs(Math.abs(x)-5)>1.83||z< -6.85||z> -4.97)return;
  return x<0?{label:'调饮工坊 · '+drink,f:()=>open('drink')}:{label:'城市礼物 · '+gift,f:()=>open('gift')};
 }
 return {target,open,model};
}

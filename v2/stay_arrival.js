import {atelier,PI,tau,cos,sin,lit,gold,brass,ivory,ink} from './stay_atelier.js?v=1012';

// 四处门厅保留街边门槛和客梯的原坐标。其余围合和接待动线随建筑分别设计。
export function arrival(T,parent,site){
 const id=site.id,p=atelier(T,parent,id,19.2,15,5.15,{name:site.short+' · 接待大厅',tile:id==='lujianghotel'?'#d2b996':'#eadbc6'});
 const {k,root,W,H,D,wall,b,t,o,beam,sign,block,post,painting,pot,arm,teaTable,chandelier,glazed,bouquet,lamp,ring,rug,dark,wood,cream,pop,accent,wicket,shade}=p;
 root.position.z=-D;
 wall(0,-D+.083,19,0,id==='panji'?dark:wood);
 wall(-W+.09,0,14.93,PI/2);wall(W-.09,0,14.93,-PI/2);
 for(const n of [-1,1])p.windows(n*5.75,D-.114,7.51,0,4);
 p.lift(0,-D+.31,0,'客房   /   餐厅   /   行政层');
 if(id==='lujianghotel'){
   // 原建筑的八字窗和西侧透光时间轴，保留中间步行口。
   for(const n of [-1,1]){
     const a=n*.46,x=n*3.87,z=2.21;
     const at=(u,v,y,w,h,d,col)=>b(x+cos(a)*u+sin(a)*v,y,z-sin(a)*u+cos(a)*v,w,h,d,col,a);
     at(0,0,0,3.77,1.04,.25,dark);at(0,0,3.88,3.77,1.27,.25,cream);
     glazed(x,1.02,z,3.69,2.91,a,.31,'#78b5ad');
     for(let j=-6;j<=6;j++){
       at(j*.296,0,1.01,.045,2.88,.126,wood);
       for(const y of [1.43,3.46])at(j*.296,.072,y,.241,.32,.034,Math.abs(j)%3===0?'#cc914d':accent)
     }
     for(const y of [1.01,1.67,3.27,3.87])at(0,0,y,3.83,.097,.21,dark);
     for(const s of [-1,1])at(s*1.872,0,.03,.15,H,.29,wood);
     block(x,z,3.8,.26,a);p.arch(n*7.45,1.07,2.69,1.49,1.17,dark,.17);
     for(const x of [n*2,n*5.78,n*9]){b(x,.03,1.09,.313,H,.33,cream);block(x,1.09,.33,.37)}
     for(let j=0;j<9;j++)b(n*(.73+j*1.026),H-.18,0,.09,.186,14.77,wood)
   }
   for(let j=0;j<5;j++){
     const z=-5.74+j*1.76;b(-7.54,.03,z,1.67,.012,1.61,lit);
     p.sheet(-7.54,.05,z,1.54,1.47,164,g=>{
       g.fillStyle='#f9e6bd';g.fillRect(-.8,-.8,1.6,1.6);g.fillStyle='#865f45';g.textAlign='center';g.font='bold .224px serif';g.fillText(['1925','1958','1980','2017','2025'][j],0,-.29);
       for(let i=-3;i<=3;i++)g.fillRect(i*.168-.073,.055*Math.sin(i*5+j),.146,.39);
       g.fillRect(-.69,.44,1.38,.06)
     });painting(-9.31,1.96,z,PI/2,1.41,1.02,j%4)
   }
   wicket(-4.05,-3.91,3.74,0,'鹭江宾馆',dark);sign(-4.19,2.26,-7.28,3.66,.873,'鷺  江  賓  館',dark,gold,0,'一九五八  ·  厦门');
   b(0,4.16,2.65,4.04,.83,.26,dark);sign(0,4.28,2.795,3.72,.62,'鹭  江  宾  馆',dark,'#f4cd83');
   arm(6.09,-5.22,0,3.65,'#427673');arm(8.14,-3.72,-PI/2,1.29);teaTable(6.09,-3.63);rug(6,-3.54,5.86,4.967,'#be7b52');
   p.chandelier(0,1.44,1.051,4.47,27,1);pot(2.63,-5.85,1.5);pot(-2.63,-5.85,1.29);
   // 门内的几何花砖、旧铜壁灯与小型邮格。
   for(let j=0;j<10;j++)for(let n of [-1,1]){
     const z=2.191-.889*j;
     b(n*1.356,.036,z,.338,.006,.338,accent,PI*.25);
     b(n*1.356,.045,z,.191,.006,.191,ivory,PI*.25);
     b(n*1.356,.052,z,.103,.003,.103,'#90422e')
   }
   for(let j=0;j<4;j++){
     const x=3.037+j*1.742;
     for(let r=0;r<5;r++)b(x,1.376+r*.31,-7.076,1.644,.053,.31,gold);
     for(let r=0;r<4;r++)for(let u=-1;u<=1;u++){
        b(x+u*.51,1.44+r*.309,-7.056,.49,.237,.237,(j+r)%2?dark:wood);
        b(x+u*.51,1.52+r*.309,-6.912,.11,.052,.04,gold)
     }
   }
   for(let n of [-1,1])for(let x of [n*2.12,n*5.78]){
     t(x,1.789,3.201,.138,.13,brass);t(x,1.916,3.201,.187,.638,lit);t(x,2.555,3.201,.19,.076,brass)
   }
   b(-.11,.041,4.64,3.45,.017,2.19,'#854033');ring(0,.067,4.64,.91,.027,.016,gold);
 }else if(id==='panji'){
   // 低横梁、石钵、透空十字木屏，右侧围合下沉感茶座。
   for(let j=-11;j<=11;j++)b(j*.79,4.69,0,.677,.445,14.94,dark);
   for(const n of [-1,1])for(const z of [1.73,-2.96]){
     const x=n*3.64;
     for(const s of [-1,1])b(x+s*1.23,.032,z,.163,4.79,.29,dark);
     b(x,4.28,z,2.56,.36,.26,brass);
     for(let i=-4;i<=4;i++)b(x+i*.25,.3,z,.029,4.02,.082,wood);
     for(let i=1;i<16;i++)b(x,.19+i*.252,z,2.54,.03,.047,wood);
     for(let i=0;i<4;i++)for(let j=-1;j<=1;j++)b(x+.67*j,.8+i*.912,z+.057,.36,.33,.065,i===1?gold:dark);
     block(x,z,2.62,.32);
     t(x,.037,z+1.12,.77,.145,ink,24);k.turn(x,.164,z+1.12,[[.37,0,ink],[.48,.42,'#62605b'],[.83,.85,'#a9aa99'],[.738,.92,'#d0bda3'],[0,.77,'#253544']],32);
     t(x,1.008,z+1.12,.679,.033,'#588981',24);block(x,z+1.12,1.55,1.55);
     for(const j of [-1,0,1])o(x+j*.239,1.081,z+1.22,.134,.057,.096,ivory);
     shade(x,z+.6,1.9,1.56)
   }
   p.wicket(-5.54,-5.14,5.68,0,'磐基希尔顿',cream);painting(-5.58,2.77,-7.23,0,5.89,2.25,2);
   for(let n of [-1,1]){
     for(let z of [-1.814,2.817]){
       const x=n*3.64;
       for(let i=0;i<9;i++){
         const a=i*2.399,r=.37*Math.sqrt(i/9);
         o(x+r*cos(a),1.081,z+r*sin(a),.147,.017,.119,i%2?'#536744':'#78834c',9)
       }
       for(let i=0;i<8;i++)o(x+.115*cos(tau*i/8),1.162,z+.093*sin(tau*i/8),.091,.103,.084,i%2?'#ffe7ca':'#fae8ef');
       o(x,1.203,z,.096,.086,.096,gold)
     }
     for(let m=0;m<3;m++)b(n*(1.96+m*.091),.035,0,.057,.019,14.43,m===1?gold:dark);
   }
   for(let z of [-1.94,2.05,5.265]){
     b(-8.482,.038,z,1.41,.71,2.463,dark);b(-8.482,.736,z,1.47,.086,2.516,'#af8a5d');
     t(-8.482,.823,z,.508,.154,'#615550',18);bouquet(-8.482,.977,z,1.21,'#ece1bc');block(-8.482,z,1.48,2.537)
   }
   b(-1.52,3.75,-5.12,.096,.81,1.79,dark);
   for(let j=-1;j<2;j++){arm(7.73,j*3.28,-PI/2,2.41,'#ccb59a');teaTable(6.32,j*3.28,.474)}
   for(const n of [-1,1]){b(n*2.07,4.391,0,.193,.14,14.81,lit);pot(n*7.84,4.97,1.76)}
   for(let j=0;j<4;j++){const z=4.55-j*2.75;t(0,3.672,z,.037,1.07,brass);b(0,3.35,z,.438,.589,.44,lit);b(0,3.319,z,.5,.046,.49,dark)}
 }else if(id==='sheraton'){
   for(let j=0;j<4;j++)for(const n of [-1,1])post(n*(j%2?7.9:3.64),j<2?3.78:-2.48,.474,ivory);
   for(let j=0;j<6;j++){const x=j*3.04-7.6;b(x,4.633,0,2.836,.479,14.9,cream);b(x+1.457,4.605,0,.064,.42,14.9,lit)}
   rug(0,-.68,6.39,6.39,'#b3875d',1);ring(0,.042,-.68,3.28,.088,.011,dark);
   for(const n of [-1,1]){
     const x=n*5.86;
     glazed(x,.08,3.78,3.42,4.4,0,.26,'#aad3cf');
     for(let i=0;i<3;i++)for(let j=0;j<4;j++){
       const u=x-1.077+i*1.077,y=.74+j*1.003;
       for(let l=0;l<18;l++){
         const v=l*tau/18;
         beam(u+.466*cos(v),y+.466*sin(v),3.83,u+.466*cos(v+tau/18),y+.466*sin(v+tau/18),3.83,.025,gold,5);
       }
     }
     block(x,3.78,3.43,.12);
     arm(x,.91,PI,2.94,'#bd8c63');teaTable(x,-.22,.57);pot(8.71*n,1.64,1.34)
   }
   wicket(-5.32,-5.1,6.11,0,'喜来登 · 礼宾');painting(-5.35,2.4,-7.2,0,6,2.27);
   arm(5.28,-5.28,0,4.91,accent);teaTable(5.28,-3.93);chandelier(0,-.67,1.44,4.47,38);chandelier(5.31,-3.23,.786,4.32,12);
   // 石材柱廊中部的铜环挂饰与休息区背墙。
   for(let j=0;j<4;j++)ring(0,4.348+j*.057,-.68,2.217+j*.18,.09,.111,j%2?brass:lit,54);
   for(let j=0;j<24;j++){
     const theta=tau*j/24,x=2.474*cos(theta),z=2.474*sin(theta)-.68,y=2.893+.299*cos(theta*4);
     t(x,y,z,.012,H-y,gold,6);o(x,y,z,.069,.171,.069,j%2?gold:lit)
   }
   for(let n of [-1,1])for(let u of [3.64,7.9]){
     for(let y of [.432,.587,3.35,3.454])t(n*u,y,3.78,.525,.061,brass,24);
     pot(n*(u+.425),4.684,.875)
   }
   for(let i=-2;i<=2;i++){
     const x=5.68+i*1.197;
     b(x,.61,-7.224,1.156,3.384,.122,dark);
     b(x,.67,-7.125,1.05,3.266,.093,'#a56138');
     for(let j=-2;j<3;j++)b(x+j*.162,.833,-7.067,.033,2.938,.034,gold)
   }
   for(let n of [-1,1]){lamp(5.598+n*2.158,.515,-5.116,1.368);p.arm(5.615+n*1.799,-3.068,PI+n*.422,1.256,cream)}
   pot(2.21,-6.21,1.34);pot(-2.21,-6.21,1.34)
 }else{
   rug(0,.04,5.25,13.66,'#9b8876',2);rug(0,-.12,6.01,6.01,'#796252',1);
   for(let n=0;n<5;n++)ring(0,4.782+n*.052,-.12,3.89-n*.307,.284,.236,n%2?lit:dark,48);
   chandelier(0,-.12,1.91,4.58,68,1);
   for(const [x,z,r,y] of [[0,-.13,.899,.862],[-.976,.32,.389,.676],[.976,.314,.389,.653]]){
     t(x,.065,z,r*.73,y-.062,dark,28);t(x,y,z,r,.067,wood,27);t(x,y+.067,z,r-.014,.025,gold,28);
     bouquet(x,y+.092,z,r*1.44+.293,'#a42849');block(x,z,r*1.96,r*1.96);
   }
   for(const n of [-1,1]){
     post(n*4.42,3.521,.481);post(n*4.42,-3.53,.446);
     rug(n*6.92,-.072,4.51,6.11,'#93785e');arm(n*8.39,0,-n*PI/2,3.75,'#d1bda4',dark,true);
     for(const s of [-1,1])arm(n*6.49,1.84*s,s===1?PI:0,1.89,pop);
     teaTable(n*6.73,0,.804);painting(n*9.335,2.386,0,-n*PI/2,4.68,2.1,3)
   }
   wicket(-5.81,-5.27,5.62,0,'佰翔澜悦');sign(-5.33,2.405,-7.21,4.262,.73,'佰 翔 澜 悦',dark,ivory,0,'厦门    /    仙岳路');
   painting(5.56,2.2,-7.2,0,5.36,2.17,1);pot(3.27,-5.35,1.47)
 }
 const out=p.end();for(const v of out.obstacles)v[1]-=D;return out;
}

// 环吧、玻璃冰柱和弧梯形成贯通二层的视觉重心，正中留出从正门到电梯的通道。
export function lakeAtrium(T,parent){
 const a=atelier(T,parent,'kempinski',39.24,25,7.8,{name:'凯宾斯基 · 中庭',tile:'#e5cdae'});
 const {root,b,t,o,k,beam,ring,arm,post,lamp,painting,wall,wicket,block,teaTable,rug,sign,dark,cream,wood,pot,shade}=a;
 root.position.z=17.5;
 wall(0,-12.39,39);for(const n of [-1,1]){
   wall(n*19.49,0,25,PI/2,wood);a.windows(n*11.5,12.41,15.75,0,6);
   for(const v of [-7.21,6.67])post(n*15.72,v,.637);
   b(n*11.19,4.632,-9.2,15.95,.45,6.41,dark);b(n*11.19,4.562,-6.08,15.99,.073,.12,lit);
   for(const [x,r] of (n<0?[[-15.626,6.851],[-6.396,6.363]]:[[11.19,15.96]])){
     b(x,6.064,-5.95,r,.108,.13,brass);a.glazed(x,5.06,-5.96,r,1,0,.37);
     const spans=Math.ceil(r/.8);for(let i=0;i<=spans;i++)b(x-r/2+i*r/spans,5,-5.96,.052,1.11,.05,brass)
   }
   for(const z of [-8.15,-3.12,2.11,7.27]){
     painting(n*19.27,2.66,z,-n*PI/2,4.4,3.21,n===1?2:1)
   }
   t(n*2.63,.046,-11,.34,6.68,wood,18);pot(n*3.79,-9.89,1.88);
 }
 a.lift(0,-12.13,0,'酒店客梯');sign(0,4.12,-12.21,4.66,.634,'源 昌 凯 宾 斯 基',dark,ivory);
 wicket(-10.58,-8.168,10.29,0,'前 台  ·  礼 宾',cream);painting(-10.61,2.19,-12.17,0,11.15,3.27,1);
 const x=7.99,z=-1.43;
 rug(x,z,11.36,11.36,'#754733',1);
 for(const [r,y,h,c]of [[3.75,.055,.163,dark],[3.58,.177,.872,wood],[3.67,1.027,.062,lit],[3.79,1.081,.112,brass],[3.79,1.19,.058,cream]])ring(x,y,z,r,.38,h,c,62,1,-1.41,5.6);
 for(let j=0;j<19;j++){
  const u=x+4.45*cos(.317*j),v=z+4.45*sin(.317*j);t(u,.044,v,.226,.079,dark);t(u,.124,v,.051,.708,gold);t(u,.818,v,.276,.114,'#864230',14);
  if(j%3===1)lamp(x+3.72*cos(.317*j),1.258,z+3.72*sin(.317*j),.96);
 }
 for(let j=0;j<16;j++){
   const u=x+3.48*cos(tau*j/16),v=z+3.48*sin(tau*j/16);block(u,v,1.56,1.56)
 }
 t(x,.035,z,1.49,2.21,dark,36);
 for(let i=0;i<8;i++){const y=1.07+i*.196;t(x,y,z,1.64,.029,gold,40);for(let j=0;j<28;j++)t(x+1.521*cos(j*.224),y+.029,z+1.521*sin(j*.224),.05,.162,['#d9b257','#527274','#b75230'][j%3],6)}
 for(let j=0;j<4;j++){
  ring(x,3.56+j*1.24,z,1.69,.046,.066,j%2?lit:gold);
  for(let i=0;i<52;i++)t(x+1.67*cos(i*tau/52),3.62+j*1.24,z+1.67*sin(i*tau/52),.051,1.184,i%4?'#f5d9a9':lit,5)
 }
 for(let n=0;n<32;n++){
   const a0=PI*.97-n*.047,c=cos(a0),s=sin(a0),h=.161*n+.055,xx=-10.66+5.11*c,zz=-.862-5.11*s;
   b(xx,.038,zz,2.386,h,.341,dark,a0);b(xx,h,zz,2.431,.034,.356,cream,a0);
   for(const r of [3.89,6.31]){
     const p=-10.66+r*c,q=-.862-r*s;
     t(p,h,q,.023,1.12,brass,6);beam(p,h+1.12,q,-10.66+r*cos(a0-.047),h+1.281,-.862-r*sin(a0-.047),.057,wood);
   }
   if(n%2===0)block(xx,zz,2.375,.55,a0);
 }
 // 卵石浅池上的蓝白玻璃群雕
 const px=-5.58,pz=2.56;
 t(px,.035,pz,2.38,.17,'#756856',56,.63);t(px,.196,pz,2.27,.029,'#67a5a8',56,.63);ring(px,.224,pz,2.32,.052,.041,gold,54,.63);
 for(let i=0;i<80;i++){const u=i*2.4,r=2.125*Math.sqrt(i/80);o(px+cos(u)*r,.217,pz+sin(u)*r*.6,.155,.077,.123,i%2?'#f6eed6':'#d5c8ac',5)}
 for(let i=-5;i<=5;i++){
   const u=px+.34*i,v=pz+.36*sin(i*5),h=1.792+1.29*cos(i*1.18)**2+.61*sin(i*9);
   k.turn(u,.264,v,[[.139,0,'#106c84'],[.095,h*.34,'#248ab5'],[.12,h*.66,'#a5d6d7',1,.18],[.189,h*.78,ivory,1,.232],[.076,h*.94,'#cbeae8',1,.154],[0,h,'#f3fffd',1,.077]],10)
 }
 block(px,pz,4.72,2.72);rug(0,5.25,4.67,13.16,'#bf9460');
 for(const [u,v] of [[-10,8.23],[10,8.56],[-16,4.27],[15.982,-.66]]){
   arm(u,v-1.33,0,3.41,'#bd8967');teaTable(u,v,.75);arm(u-1.13,v+1.28,PI-.35,1.27);arm(u+1.13,v+1.28,PI+.35,1.27);lamp(u+2.137,.04,v-1.61,2.164);
 }
 a.chandelier(-4.97,2.64,2.41,6.83,64,1);
 for(let i=0;i<5;i++)ring(-4.97,7.42+i*.056,2.64,3+i*.25,.21,.163,i%2?gold:lit,58);
 const out=a.end();for(const r of out.obstacles)r[1]+=17.5;return out;
}

export function skyDesk(ctx,f,angle,TW){
 const u=atelier(ctx.THREE,ctx.scene,'conrad',19,9,f.H,{name:'康莱德 · 弧形云端接待台',blank:true});
 const {root,b,t,beam,lamp,ring,sign,cream,dark,wood}=u;
 root.position.set(TW.x,f.y,TW.z);root.rotation.y=angle;
 const [x,z]=[f.c[0],f.c[1]+14.5];
 for(const s of [-1,1])u.decor.push(['front',x+s*1.85,1.09,z+.105,Math.PI-s*.11,2.46]);
 for(let j=-23;j<=23;j++){
   const v=j*.22,p=v*.066,q=z+v*v*.033;
   for(const [y,h,w,col]of [[.026,.12,.815,wood],[.146,.837,.81,j%3?'#e8d4bd':'#eadcc7'],[.952,.035,.925,lit],[.991,.094,.99,'#fff6e9']])b(x+v,y,q,.26,h,w,col,-p);
   b(x+v+.041,.17,q-.429,.022,.783,.043,brass,-p)
 }
 for(const i of [-3.264,3.264])u.bouquet(x+i,1.093,z+i*i*.033,.82,'#faf5de');
 for(const i of [-4,-1.15,1.15,4])lamp(x+i,1.094,z+i*i*.033,1.29);
 for(const i of [-2.5,0,2.5]){b(x+i,1.084,z+i*i*.033,.38,.083,.143,dark);b(x+i,1.146,z+i*i*.033,.492,.242,.057,ink)}
 sign(x,.392,z-.45,2.04,.37,'康 莱 德','#755544',ivory,PI);
 for(let i=0;i<4;i++)ring(x,f.H-.351+i*.072,z,4.81+i*.19,.169,.188,i%2?cream:lit,72,.534);
 // 下落的飞鸟玻璃吊片。两翼扇形铺开，中段保留完整海平线。
 for(let i=0;i<59;i++){
   const v=(i/58-.5)*11.315,u=x+v,w=z-1.032+cos(v*1.28)*.66+sin(i*6)*.252,y=f.H-2.381+.515*cos(v*1.32)+.236*sin(i*1.823);
   t(u,y,w,.008,f.H-y,brass,4);
   for(let n of [-1,1]){
     const a=.153+.026*cos(i),q=n*.261;
     uWing(u,y,w,a,q,i%3?ivory:gold)
   }
 }
 function uWing(x,y,z,a,d,c){
   u.k.panel([[x,y,z-.059],[x+d*.873,y+a,z-.047],[x+d,y+a+.068,z+.157],[x,y,z+.14]],c,1.1)
 }
 for(let i=0;i<25;i++){
   const p=x+(i-12)*.348,q=z-.83+sin(i*.6)*.69,y=f.H-1.07+.24*sin(i*.83);
   if(y<2.61)continue;t(p,y,q,.006,f.H-y,brass,4);
   for(const n of [-1,1])beam(p,y,q,p+n*.188,y+.091,q+.107,.021,ivory,5)
 }
 u.end();ctx.onFrame.push(()=>root.visible=Math.abs(ctx.camera.position.y-f.y)<10&&!ctx.hotelVenues?.active);
}

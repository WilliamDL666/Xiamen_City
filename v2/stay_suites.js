import {crafted} from './finish_carve.js?v=1012';
import {atelier,gold,brass,PI,tau,cos,sin,lit,ink,ivory} from './stay_atelier.js?v=1012';
function king(p,x,z,a,style){
 p.decor.push(['bed',x,0,z,a]);
 const {k,b,t,block,H,lamp,panel,wood,accent,cream,dark,pop,painting,rug}=p;
 const pt=(u,v)=>[x+cos(a)*u+sin(a)*v,z+cos(a)*v-sin(a)*u];
 const box=(u,y,v,w,h,d,c)=>{const [l,m]=pt(u,v);b(l,y,m,w,h,d,c,a)};
 const v3=(u,y,v)=>{const [l,m]=pt(u,v);return[l,y,m]};
 const [mx,mz]=pt(0,1.65);
 rug(mx,mz,5.89,4.43,style==='sheraton'?'#aa967e':style==='lujianghotel'?'#71877a':style==='panji'?'#81644c':'#988979',style==='panji'?2:0,a);
 box(0,.036,0,5.26,H-.077,.165,dark);
 for(const n of [-1,1]){
   box(n*2.28,.074,.096,.54,H-.15,.093,wood);
   box(n*2.01,.082,.157,.035,H-.206,.032,lit);
   for(let j=0;j<7;j++)box(n*(2.11+j*.061),.19,.155,.024,H-.399,.044,gold)
 }
 for(let j=0;j<11;j++)box((j-5)*.356,.13,.092,.35,H-.294,.109,style==='westin'||style==='sheraton'?(j%2?'#ab7953':'#af7e5e'):cream);
 box(0,.125,.214,3.87,1.294,.153,style==='lujianghotel'?'#386560':style==='sheraton'?dark:'#b69d7f');
 box(0,1.399,.193,3.91,.056,.18,lit);
 if(style==='panji'){
   for(let j=-8;j<=8;j++)box(.193*j,.28,.304,.183,1.09,.073,'#826153');
   for(const n of [-1,1]){const [u,v]=pt(n*.86,.202);painting(u,2.32,v,a,1.45,1.17,10,n===1?1:0,2)}
 }else if(style==='lujianghotel'){
   for(let j=-15;j<=15;j++)box(.071*j,.471,.317,.024,.846,.023,brass);
   for(let j=0;j<=8;j++)box(0,.565+j*.087,.331,2.29,.017,.024,wood);
   box(0,1.53,.198,3.856,1.75,.077,'#995f4b');
   for(let j=0;j<15;j++)box(0,1.55+j*.119,.259,3.78,.071,.051,'#a37057');
   const [u,v]=pt(0,.277);p.arch(u,v,2.105,1.462,.932,'#e7b771',.079,a);painting(u,2.11,v+.079,a,2.64,1.068,10)
 }else if(style==='westin'){
   box(0,1.472,.175,3.996,2.535,.041,'#8b684a');
   for(let n of [-1,1]){
     box(n*1.655,.252,.226,.475,H-.63,.143,'#694127');
     box(n*1.655,1.352,.312,.297,1.472,.152,lit);
     for(let s of [.062,1.47])box(n*1.655,1.339+s,.34,.363,.047,.204,brass)
   }
   for(let i=-1;i<=1;i++){const [u,v]=pt(i*.792,.231);painting(u,2.454+.138*cos(PI*i),v,a,.61,1.176,10,i+1,3)}
   for(let j=-5;j<=5;j++)box(j*.274,.252,.304,.267,1.15,.095,'#a9a19a')
 }else if(style==='sheraton'){
   // 全高菱格软包、左右独立金属阅读灯。
   box(0,.177,.276,3.274,2.03,.079,'#7b4432');
   for(let j=-4;j<=4;j++)for(let i=0;i<5;i++){
     const u=j*.359,y=.406+i*.392;
     panel([v3(u-.184,y,.319),v3(u,y-.197,.323),v3(u+.184,y,.319),v3(u,y+.197,.333)],(i+j)%2?'#94644c':'#89513c',1.08)
   }
   box(0,2.21,.273,3.438,.066,.127,brass);
   for(let n of [-1,1]){const [u,v]=pt(n*1.662,.605);t(u,1.45,v,.016,H-1.45,gold);t(u,1.22,v,.181,.485,lit);t(u,1.201,v,.187,.054,brass)}
   const [u,v]=pt(0,.181);painting(u,2.784,v,a,2.78,.782,10)
 }else{const [u,v]=pt(0,.17);painting(u,2.234,v,a,3.38,1.317,10)}
 box(0,.079,1.405,2.155,.31,2.196,dark);box(0,.34,1.416,2.11,.281,2.15,'#eee6d8');
 // 独立床垫、被面滚边和两端自然垂折。
 const cross=[-1.13,-1.12,-1.071,-.986,-.78,-.44,0,.49,.83,.986,1.071,1.12,1.13];
 const heights=[.219,.493,.632,.716,.728,.742,.723,.742,.727,.716,.632,.493,.219];
 const layers=[.816,1.056,1.116,1.62,1.923,1.979,2.38,2.43,2.524,2.626,2.674];
 for(let j=0;j<layers.length-1;j++)for(let i=0;i<12;i++){
   const xyz=(u,v)=>v3(cross[u],heights[u]+.011*sin(u*6.11+v)-[0,0,0,0,0,0,0,0,0,.099,.384][v],layers[v]);
   const col=j===4||j===6?gold:j===5?accent:ivory;
   panel([xyz(i,j),xyz(i+1,j),xyz(i+1,j+1),xyz(i,j+1)],col,[.62,.79,.92,1,1.03,1,1.03,.99,.95,.84,.745,.55][i]*(j>7?.7:1));
 }
 box(0,.734,1.112,1.987,.064,.387,'#fffaf1');box(0,.74,1.295,1.92,.049,.019,pop);
 for(const n of [-1,1]){
    if(!crafted){
   box(n*.501,.62,.611,.939,.512,.339,'#f9eee4');box(n*.502,.66,.851,.95,.326,.306,'#ffffff');
   box(n*.408,.708,1.01,.612,.224,.19,style==='sheraton'?cream:pop);
    }
   box(n*1.587,.052,.602,.702,.519,.731,wood);box(n*1.587,.565,.602,.767,.057,.763,cream);
   for(const y of [.164,.398])box(n*1.587,y,.975,.27,.041,.049,gold);
   const [u,v]=pt(n*1.587,.586);if(style!=='westin'&&style!=='sheraton')lamp(u,.623,v,1.066);block(u,v,.74,.735,a)
 }
 const [ax,az]=pt(0,1.306);block(ax,az,2.17,2.55,a);
 const [bx,bz]=pt(0,.067);block(bx,bz,5.22,.27,a);
 if(style!=='sheraton'){
   box(0,.14,3.013,1.939,.199,.476,wood);if(!crafted)box(0,.31,3.013,1.942,.16,.514,pop);
   for(const n of [-1,1]){const [u,v]=pt(n*.94,3.013);t(u,.138,v,.255,.32,pop,16)}
   const [u,v]=pt(0,3.013);block(u,v,2.36,.55,a)
 }
}
function bath(p,x,z,a=0){
 const {b,k,t,block,beam,wall,glazed,ring,painting,wood,cream,dark}=p;
 k.turn(x,.047,z,[[.802,0,'#ddd0b9'],[1.074,.59,ivory],[1.064,.632,'#ffffff'],[.97,.631,ivory],[.804,.224,'#d5e9ea'],[0,.197,cream]],36,.527);
 t(x,.473,z,.913,.012,'#8ccbd0',32,.529);block(x,z,2.12,1.15);
 t(x+1.244,.062,z,.047,1,brass);beam(x+1.244,1.056,z,x+.838,1.054,z,.043,gold);
 for(const n of [-1,1])t(x+1.207,.958,z+.107*n,.053,.098,ivory);
}
function desk(p,x,z,a){
 p.decor.push(['desk',x,.821,z,a]);
 const {b,arm,block,wood,dark,lamp}=p,at=(u,v)=>[x+cos(a)*u+sin(a)*v,z+cos(a)*v-sin(a)*u];
 b(x,.743,z,2.21,.075,.745,wood,a);
 for(const n of [-1,1]){const [u,v]=at(n*.949,0);b(u,.04,v,.104,.709,.682,dark,a)}
 const [u,v]=at(-.785,-.088);lamp(u,.816,v,.847);block(x,z,2.16,.74,a);
 const [q,r]=at(.16,.795);arm(q,r,a+PI,.697,'#a79980');
 b(x,.825,z,.516,.019,.361,ivory,a);b(x,.844,z,.02,.022,.331,ink,a+.18)
}
// 房内落地柜、起居灯光和装饰线。各组家具均保留床尾和电梯通道。
function furniture(p,id){
 const {b,t,o,k,root,block,beam,dark,wood,pop,cream,accent,lamp,post,chandelier,ring,pot,painting,shade,bouquet,H,D,W}=p;
 const cabinet=(x,z,a,w,screen=true)=>{
   const U=cos(a),V=sin(a),pt=(u,v)=>[x+U*u+V*v,z-V*u+U*v];
   const box=(u,y,v,l,h,d,c)=>{const [m,n]=pt(u,v);b(m,y,n,l,h,d,c,a)};
   box(0,.04,0,w-.129,.121,.441,dark);box(0,.16,0,w,.495,.532,wood);
   const n=Math.max(2,Math.round(w/.76));
   for(let j=0;j<n;j++){
     const u=(j+.5-n*.5)*w/n;
     box(u,.17,.286,w/n-.034,.431,.046,dark);box(u,.19,.318,w/n-.091,.385,.033,wood);
     box(u,.49,.351,.196,.023,.025,gold)
   }
   box(0,.631,0,w+.047,.049,.634,cream);box(0,.612,.307,w,.023,.041,brass);
   for(let i of [-1,1]){
     const [X,Z]=pt(i*(w/2-.341),0);if(i<0)lamp(X,.683,Z,.984);else bouquet(X,.68,Z,.643,pop)
   }
   block(x,z,w,.598,a);
   if(screen){
     const length=Math.min(w-1.2,2.52);
     box(0,.68,0,.97,.063,.211,dark);box(0,.719,0,.113,.247,.127,brass);
     box(0,.853,0,length+.096,length*.563+.104,.147,ink);
     box(0,.899,.079,length,length*.563,.026,'#1c3643');
     for(let j=0;j<8;j++)box(0,1.039+j*.028,.094,length-.015,.021,.012,j%3?'#224752':'#27555c');
     const [X,Z]=pt(0,.117);p.sign(X,.943+length*.225,Z,length*.638,.227,'欢迎入住  ·  厦门','#1c3643','#ffe5aa',a)
   }else{k.tea(x,.683,z,1);k.pastry(x+U*.312,.683,z-V*.312,true)}
 };
 const stem=(x,z)=>{
   t(x,.039,z,.286,.064,dark,24);t(x,.096,z,.032,1.577,gold);
   k.turn(x,1.37,z,[[.342,0,brass],[.338,.031,lit],[.236,.478,'#fff5c8'],[.231,.511,brass],[0,.516,cream]],28);block(x,z,.46,.46)
 };
 // 整窗帘和白纱分层，留出海景与湖景。
 for(let n of [-1,1]){
   const c=id==='sheraton'?'#95614a':id==='lujianghotel'?'#50817e':id==='panji'?'#8e6f57':id==='westin'?'#afa4ac':'#c89757';
   for(let j=0;j<6;j++)t(n*(W-1.08-j*.107),.045,D-.316+.052*(j%2),.072,H-.103,j%2?cream:c,8);
   b(n*(W-.887),1.07,D-.471,1.489,.096,.066,gold)
 }
 b(0,H-.353,D-.598,18.87,.35,.311,wood);b(0,H-.379,D-.711,18.83,.028,.089,lit);
 if(id==='lujianghotel'){
   cabinet(-8.99,2.231,PI/2,4.28,false);stem(-7.127,1.878);
   painting(-4.813,1.806,-2.314,0,3.676,1.48,10);
   const x=5.28,z=2.411;
   for(let i=-1;i<=1;i++){
     t(x+i*.696,2.559,z,.019,H-2.561,dark);
     o(x+i*.696,2.69+.15*cos(i*PI),z,.304,.368,.304,'#f8be6e',12);
     t(x+i*.696,2.355+.15*cos(i*PI),z,.161,.086,brass);
     t(x+i*.696,2.207+.15*cos(i*PI),z,.037,.16,'#983528')
   }
   for(let j=0;j<6;j++)b(9.331,.07,-1.35+j*.883,.145,.92,.853,dark)
 }else if(id==='sheraton'){
   cabinet(1.034,-.847,-PI/2,4.96,true);stem(-7.85,4.443);
   // 胡桃木外框和软包靠窗长凳。
   b(-4.604,.069,6.669,5.44,.34,.739,dark);
   for(let j=-2;j<=2;j++)b(-4.604+j*1.079,.401,6.669,1.059,.147,.781,'#b79069');
   block(-4.604,6.669,5.44,.77);chandelier(5.52,-1.008,.718,H-.36,16,1);
   for(let j=0;j<12;j++)b(1.582,2.676,2.186-j*.581,.095,H-2.678,.045,brass);
   for(let j of [-1,1])b(5.754,H-.196,-.69+j*2.864,7.426,.196,.085,wood)
 }else if(id==='panji'){
   cabinet(8.883,1.629,-PI/2,4.516,true);stem(-7.581,.339);
   for(let a=0;a<4;a++){
     const x=3.286+a*1.446;
     b(x,H-.238,.366,.176,.219,5.167,dark);b(x,H-.251,.366,.081,.026,5.138,lit)
   }
   for(let z of [2.374,5.677]){
     const x=1.557;for(let j=0;j<9;j++)b(x,.054,z-.361+j*.098,.113,H-.112,.04,wood)
   }
   cabinet(-4.821,6.709,PI,3.935,false);pot(2.824,6.094,1.37)
 }else if(id==='westin'){
   cabinet(1.626,4.111,-PI/2,4.309,true);stem(-7.331,5.221);
   for(let i=-5;i<=5;i++)b(2.062,2.321,3.992+i*.565,.164,H-2.331,.056,dark);
   for(let n of [-1,1])b(6.01+n*2.621,H-.175,3.162,.128,.157,6.21,wood);
   p.arm(7.44,5.36,PI+.66,1.304,'#918195');p.teaTable(6.201,5.22,.467);stem(8.547,4.683)
 }else{
   cabinet(-8.866,2.408,PI/2,4.452,true);stem(-7.369,.542);stem(3.019,3.561);
   for(let n of [-1,1])for(let j=0;j<3;j++)b(5.472+n*(2.66+.119*j),H-.112,-.24,.069,.115,11.13,j===1?lit:wood)
 }
}

export function suite(T,parent,id){
 const lake=id==='kempinski',old=id==='lujianghotel',w=19.2,d=lake?13:15,H=lake?3.82:4.07;
 const p=atelier(T,parent,id,w,d,H,{name:'临窗套房',tile:old?'#ad7755':lake?'#b48556':'#d0bfaa'});
 const {root,b,t,k,beam,block,glazed,wall,post,windows,painting,arm,teaTable,sign,pot,lamp,chandelier,bouquet,rug,wood,cream,dark,pop,accent,D,W}=p;
 root.position.set(0,lake?136:5.2,lake?7.5:-7.5);
 wall(0,-D+.086,w,0,cream);p.lift(0,-D+.312,0,'大堂   /   餐厅   /   康体');
 for(const n of [-1,1])wall(n*(W-.09),0,d,PI/2,old?'#e6caac':cream);
 windows(0,D-.121,w,0,old?10:7,H,true);
 for(const n of [-1,1])for(const j of [1,2,3,4,5,6,7,8]){
   const x=n*(W-.11*j-.12);
   t(x,.074,D-.39+.043*(j%2),.096,H-.13,j%2?'#e5d1b1':'#b8a386',8);
 }
 const slab=(x,z,len,a=0,col=wood,h=H)=>{wall(x,z,len,a,col,true,h);block(x,z,len,.22,a)};
 const glass=(x,z,len,a=0)=>{
   glazed(x,.062,z,len,H-.09,a,.226,'#8bc1c0');block(x,z,len,.095,a);
   for(const v of [-.5,0,.5]){const u=x+v*len*cos(a),q=z-v*len*sin(a);t(u,.025,q,.038,H-.025,brass)}
   for(const y of [.062,H-.153])b(x,y,z,len,.07,.089,brass,a)
 };
 if(id==='westin'){
   slab(2.06,3.98,6.67,PI/2,dark,2.32);king(p,6,.04,0,id);
   glass(6.02,-3.57,6.57);bath(p,6.36,-4.81);
   rug(-4.644,2.81,7.48,6.857,'#89877b',0);arm(-4.46,5.32,PI,4.24,cream,dark,true);
   arm(-7.17,3.369,1.9,1.29,pop);teaTable(-4.7,3.48,.843);desk(p,-8.728,-.128,PI/2);
   chandelier(-4.59,2.45,1.03,3.77,20);painting(-5.55,1.92,-7.19,0,4.689,1.698,3);
 }else if(id==='sheraton'){
   king(p,8.83,-.81,-PI/2,id);slab(1.58,-1.01,6.79,PI/2,wood,2.65);
   glass(6.252,-3.747,6.17);bath(p,5.791,-4.822);
   for(let j=0;j<13;j++)b(8.97-j*.107,.12,-3.706,.052,3.78,.068,dark);
   rug(-4.71,1.91,7.86,6.2,'#ad8560',2);arm(-7.93,1.516,PI/2,3.879,'#ae5e44');
   arm(-5.87,4.129,PI,1.736,cream);arm(-5.7,-.98,0,1.7);teaTable(-5.83,1.478,.85);
   chandelier(-5.83,1.478,.778,3.7,19);desk(p,5.676,6.666,PI);
   painting(-9.292,2.164,1.465,PI/2,4.65,1.77,1);
 }else if(old){
   king(p,5.283,-.42,0,id);slab(1.74,2.39,4.56,PI/2,dark,1.28);
   for(let j=0;j<4;j++)p.arch(1.74,4.05-j*1.066,2.683,.533,.55,wood,.075,PI/2);
   rug(-4.533,3.815,7.38,5.22,'#b67a53');arm(-4.78,1.68,0,3.53,accent);teaTable(-4.78,3.47,.724);
   for(const n of [-1,1]){
     const x=-4.78+n*1.411;arm(x,5.11,PI+n*.33,1.11,'#ba8c62');
     for(let j=-5;j<=5;j++)b(x+j*.082,.49,5.46,.023,.398,.02,'#d8b17d',.21);
   }
   chandelier(-4.78,3.49,.857,3.781,26,1);desk(p,8.88,4.631,-PI/2);slab(-6.51,-2.566,5.98,0,cream);bath(p,-6.614,-4.02);
   for(let n=0;n<5;n++)b(0,3.818,n*3.224-6.39,19.17,.232,.18,dark)
 }else{
   const hilton=id==='panji';
   if(hilton){
     slab(1.495,-3.99,6.628,PI/2,dark);slab(1.495,5.442,4,PI/2,dark);
     king(p,5.471,-2.198,0,id);arm(6.921,4.789,PI+.46,1.563,pop);teaTable(5.373,4.23,.416,.394);
     for(const n of [-1,1])post(n*2.13,3.718,.157,wood);
     desk(p,-8.61,4,PI/2);
   }else{
     slab(1.57,4.33,4.26,PI/2,dark);
     king(p,8.934,1.686,-PI/2,id);desk(p,5.575,-5.522,0);
     chandelier(-5.45,2.496,1.108,3.596,28,1);
   }
   if(lake){
     rug(.24,.018,3.728,10.587,'#906539',0);
     for(const n of [-1,1]){
       const u=n*1.633;
       b(u,.052,-1.918,.396,3.73,.373,dark);b(u,1.665,-2.111,.25,.755,.075,lit);
       block(u,-1.918,.401,.39)
     }
     b(0,3.187,-1.918,3.624,.633,.378,wood);
     for(let j=0;j<3;j++)b(0,3.164+j*.177,-2.117,3.511,.047,.049,gold);
     chandelier(4.726,1.684,.859,3.594,19,1);
     arm(2.815,4.729,-PI+.351,1.287,accent);teaTable(4.166,4.529,.467,.477);
     for(const n of [-1,1])painting(4.229+n*1.142,1.973,-6.207,0,1.793,1.886,2);
     b(.098,.054,4.247,2.236,.802,.582,wood);b(.098,.856,4.247,2.343,.065,.682,cream);bouquet(.095,.935,4.247,1.064,'#e28c37');block(.098,4.247,2.33,.69)
   }
   rug(-4.711,2.76,6.6,5.67,hilton?'#937760':'#708489',hilton?2:0);
   arm(-4.89,.662,0,3.774,hilton?'#af8255':cream);arm(-2.602,2.66,-PI/2,1.583,pop);teaTable(-4.836,2.671,.88);
   slab(-6.754,-1.612,5.492,0,wood);glass(-3.993,-3.408,3.591,PI/2);
   bath(p,-7.261,-3.516);painting(-6.674,1.913,-1.437,0,4.236,1.286,2)
 }
 // 玄关行李台、吧柜及洗漱镜。
 const sx=3.017;
 b(sx,.031,-D+.628,1.91,.916,.664,dark);b(sx,.94,-D+.628,2,.066,.785,cream);block(sx,-D+.628,1.94,.75);
 k.latte(sx+.461,1.013,-D+.562);k.tea(sx-.36,1.015,-D+.642);
 for(const n of [-1,1]){b(sx+n*.395,.186,-D+.286,.039,.58,.031,gold);pot(n*8.367,D-1.423,.984)}
 const washX=id==='westin'||id==='sheraton'?-6.31:-6.615;
 b(washX,.054,-D+.668,3.067,.768,.812,wood);b(washX,.822,-D+.668,3.159,.084,.866,cream);block(washX,-D+.659,3.145,.862);
 b(washX,1.136,-D+.196,2.984,1.483,.114,brass);
 b(washX,1.196,-D+.275,2.884,1.36,.057,'#b5d2d1');
 for(const n of [-1,1]){t(washX+n*.734,.918,-D+.743,.34,.117,ivory,18,.643);lamp(washX+n*1.285,.924,-D+.583,.69)}
 furniture(p,id);
 const out=p.end();for(const v of out.obstacles)v[1]+=root.position.z;return out;
}

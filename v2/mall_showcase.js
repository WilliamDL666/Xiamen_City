// 新商场的近景装修。几何进入商场现有的合批与楼层回收，不在场景常驻。
// 坐标与 mall_style.room 保持一致。通道上方的装饰净高至少 2.25 米。
const gold='#d99a48',milk='#fff1d3',lit='#fff4c7',ink='#352336',walnut='#813b27',jade='#165852',red='#af3029';
const arc=(n,F)=>Array.from({length:n+1},(_,i)=>F(i*Math.PI/n,i/n));
function cord(R,c,P,r=.012,l=0,n=5){R.k.line(c,P.map(([u,y,v])=>[u*R.f,y,-v]),r,n,l)}
function bead(R,c,u,y,v,x,h=x,d=x,n=8,l=0){R.k.ball(c,u*R.f,y,-v,x,h,d,n,0,l)}
function hanging(R,u,y,v,r=.1,c=gold){
  R.B(c,u,y+r,v,.014,R.H-y-r,.014);
  R.pot(c,u,y+r*.72,v,[[0,.48*r],[.35*r,.42*r],[.46*r,.22*r]],8);
  bead(R,lit,u,y,v,r,r*1.2,r,9,1.15);
}
// 只有岛台、铁板上用到的薄玻璃。合到一张双面网格，避免透明遮住陈列品。
function glass(R,T,panes){
 const P=[];for(const [u,y,v,w,h,d] of panes){
    const a=[u-w/2,y,v-d/2],b=[u+w/2,y,v-d/2],c=[u+w/2,y+h,v+d/2],e=[u-w/2,y+h,v+d/2];
    P.push(...a,...b,...c,...a,...c,...e);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));
 R.mesh(new T.Mesh(g,new T.MeshBasicMaterial({color:'#abf5ff',transparent:true,opacity:.115,depthWrite:false,side:T.DoubleSide})));
}
// 中华城骑楼。风琴檐、瓷白券拱和花砖色收边，四个铺型各自配色。
function arcade(R,O,T){
 const {B,H,D,hw}=R,mid=D/2,kind=O.cfg.kind;
 const [accent,pale]=({bakery:['#a73423','#ffd998'],watch:['#272f48','#a5c7d1'],beauty:['#a54265','#ffcbcb'],jewel:[jade,'#a6dfc6']})[kind];
 const panes=[];
 for(const e of [-1,1]){
   const u=e*(hw-.41);
   B(accent,u,2.6,mid,.79,H-2.6,D-.4);
   B(milk,u,2.56,mid,.82,.06,D-.4);
   B(gold,u,2.53,mid,.77,.035,D-.4);
   for(const y of [1.09,1.66,2.19])B(lit,e*(hw-.37),y,mid,.085,.025,D-2.42,0,1.25);
   const count=18,L=D-2.24;
   for(let i=0;i<count;i++){
     const v=1.12+(i+.5)*L/count,c=i%2?accent:milk;
     B(c,u,2.36,v,.64,.19,L/count);
     bead(R,c,e*(hw-.68),2.365,v,.048,.115,L/count*.51,7);
   }
   for(const v of [2.4,D-2.4]){
     const x=e*1.78;
     B(accent,x,.111,v,.939,.56,1.063,.028);B(gold,x,.67,v,.96,.026,1.071);
     for(let a=-3;a<=3;a++)for(const s of [-1,1])B(walnut,x+s*.472,.14,v+a*.133,.012,.49,.028);
     for(const s of [-1,1]){
       for(const t of [-1,1])B(gold,x+s*.473,.771,v+t*.526,.021,.525,.021);
       B(lit,x+s*.467,1.262,v,.02,.013,1.05,0,.85);
       B(gold,x+.476*s,1.28,v,.022,.026,1.074);
       B(gold,x,1.28,v+s*.526,.954,.026,.026);
       panes.push([x,.771,v+s*.53,.947,.507,0]);
     }
     panes.push([x,1.29,v,.944,0,1.04]);
   }
 }
 glass(R,T,panes);
 for(const v of [1.34,D-1.34]){
   const y=Math.max(2.42,H-.96);
   const rail=(dy)=>arc(24,a=>[(hw-.54)*Math.cos(a),y+(H-y-.22)*Math.sin(a)+dy,v]);
   cord(R,accent,rail(0),.148,0,8);cord(R,gold,rail(-.13),.037);
   cord(R,lit,rail(-.18),.021,1.18);
   for(const s of [-1,1])B(milk,s*(hw-.53),y,v,.29,H-y,.32);
 }
 for(let j=-3;j<=3;j++)B(j%2?walnut:accent,j*.85,H-.15,mid,.095,.12,D-.16);
 for(const e of [-1,1])B(lit,1.25*e,H-.075,mid,.042,.026,D-.65,0,1.25);
 const y=Math.min(3.1,H-.57);
 for(const s of [-1,1]){B(gold,.64*s,y,mid,.019,H-y,.019);if(s===1)B(accent,0,y-.32,mid,2.27,.62,.12,.055);
   R.sign(0,y,mid+s*.072,2.19,.53,R.shop,O.cfg.en,accent,milk,s>0?Math.PI:0);
   for(const t of [-1,1])hanging(R,1.4*t,y-.06,mid+s*.3,.083);
 }
 for(const v of [.53,D-.53])for(const s of [-1,1]){let x=s*(hw-.95);B(accent,x,.1,v,1.42,.36,.445);B(pale,x,.138,v,1.428,.035,.452)}
}
// 糕点的切面与糖霜。不同尺寸的商品允许重复，离门最近的层架放精细点心。
export function pastry(R,i,u,y,v){
 const k=i%4;
 if(!k){
   R.pot('#d88c34',u,y,v,[[0,.071],[.028,.103],[.063,.107],[.08,.09]],9);
   R.disk('#ffe387',u,y+.078,v,.087,.013,9);
   bead(R,'#b94228',u,y+.089,v,.039,.021,.034,6);
 }else if(k===1){
   R.pot('#a6512a',u,y,v,[[0,.086],[.045,.087],[.051,.091,1,milk],[.074,.091,1,milk],[.082,.087,1,'#753121'],[.11,.087]],8);
   R.disk(milk,u,y+.112,v,.09,.018,9);
   for(let j=-1;j<2;j++)bead(R,j?'#dd4738':'#9a203d',u+j*.041,y+.141,v+.018*(j%2),.023,.032,.023,6);
 }else if(k===2){
   R.k.ball('#d8913b',u*R.f,y+.044,-v,.068,.055,.135,8);
   for(let j=-1;j<2;j++)cord(R,'#ffe5a2',[[u-.04,y+.084,v+.057*j-.02],[u,y+.099,v+.057*j],[u+.038,y+.084,v+.057*j+.016]],.008);
 }else for(let j=-2;j<=2;j++)bead(R,j%2?'#f0a44d':'#c9782d',u+.044*j,y+.044-.006*Math.abs(j),v-.023*j*j,.034,.047-.01*Math.abs(j),.078-.02*Math.abs(j),6);
}
// 宝龙鲜芋仙。三拱长卡座，柜檐和奶霜色吊顶串起街道与中庭。
function taro(R){
 const {B,D,H,hw,f}=R,mid=D/2,plum='#663874',orchid='#bb83ca',peach='#ffc886',pear='#69905d';
 for(const s of [-1,1]){
   const x=s*(hw-.24);
   B('#ebceb7',x,2.77,mid,.43,H-2.77,D-.12);
   B(plum,x,2.8,mid,.47,.24,D-.18);
   for(const y of [2.84,3.01])B(gold,x,y,mid,.5,.029,D-.18);
   for(let j=0;j<5;j++)B(j%2?milk:'#c58e5e',s*(hw-.21-j*.21),H-.21,mid,.115,.19,D-.12);
   B(lit,s*(hw-1.32),H-.195,mid,.062,.06,D-.35,0,1.2);
 }
 for(let j=0;j<8;j++){
   const v=.57+j*(D-1.14)/7;
   const ribbon=arc(24,(a,t)=>[(t-.5)*(2*hw-.52),H-.43+.17*Math.cos(a*3+j*.65),v]);
   cord(R,j%2?'#bb814a':'#edbd89',ribbon,.093,0,8);
   if(j%2)cord(R,lit,ribbon.map(([x,y,z])=>[x,y-.087,z]),.022,1.18);
 }
 const x=-hw+.094;
 for(const [j,v] of [2,mid,D-2].entries()){
   B([peach,'#e5b6d5','#9fd1bf'][j],x,.98,v,.05,1.04,1.57);
   for(const e of [-1,1])B(milk,x+.037,1.01,v+.82*e,.07,.77,.075);
   for(const [r,c] of [[.82,milk],[.74,plum],[.692,lit]])cord(R,c,arc(16,a=>[x+.052,1.76+.43*Math.sin(a)*r,v+r*Math.cos(a)]),r===.82?.068:.028,c===lit?1:0);
   // 侧墙浮雕。芋圆、果叶和小花
   for(let k=0;k<6;k++){
     const a=k*Math.PI/3;bead(R,milk,x+.046,1.55+.22*Math.sin(a),v+.22*Math.cos(a),.042,.125,.125,7);
   }
   bead(R,plum,x+.075,1.55,v,.062,.147,.147);
   for(let a=-3;a<=3;a++)B(a%2?'#bc7eaa':'#ce93b8',x+.106,.51,v+a*.25,.057,.557,.242,.044);
   for(const e of [-1,1])B(gold,x+.125,.523,v+e*.81,.02,.5,.014);
   R.ring(gold,-hw+.98,.742,v,.344);
   for(const e of [-1,1]){
     const a=-hw+.98+e*.08,b=v+e*.124;
     cord(R,milk,[[a,.835,b],[a+.069,.86,b],[a+.13,.926,b+.025]],.01);
     bead(R,orchid,a-.021,.846,b,.031,.022,.03,6);
   }
 }
 for(const v of [1.58,D-1.58]){
   const y=Math.min(H-.75,2.86);
   for(const e of [-1,1]){B(gold,e*.66,y,v,.018,H-y,.018);hanging(R,e*1.25,y-.11,v,.12,plum)}
   B(gold,0,y-.305,v,1.92,.61,.134,.075);
   for(const e of [-1,1])R.sign(0,y,v+e*.075,1.83,.54,'鲜芋仙','手作芋圆   ·   MEET FRESH',plum,milk,e>0?Math.PI:0);
   for(let j=-2;j<=2;j++)bead(R,[peach,milk,orchid,milk,peach][j+2],.145*j,y-.335,v,.09,.078,.09,8);
 }
 for(const v of [1.12,mid-1.08,mid+1.08,D-1.12]){
   B(walnut,hw-.286,.095,v,.48,2.324,.093,.025);
   B(gold,hw-.54,.11,v,.026,2.21,.037);
 }
 for(const v of [2.325,D-2.325]){
   for(let j=0;j<9;j++){const z=v+(j-4)*.255;B(j%2?orchid:milk,hw-.36,2.32,z,.673,.18,.255);bead(R,j%2?orchid:milk,hw-.655,2.318,z,.048,.12,.129,7)}
   for(let j=0;j<3;j++)B(lit,hw-.38,.696+j*.52,v,.072,.02,2.19,0,1);
   for(let j=0;j<12;j++)B(orchid,hw-.434,.13,v+(j-5.5)*.18,.029,.516,.081);
 }
 for(let j=0;j<5;j++)hanging(R,1.32+Math.sin(j*.89)*.44,2.51+.32*(j%2),mid+(j-2)*.351,.086);
 for(const v of [1.35,D-1.35]){
   const u=-hw+.41;
   R.pot('#ffdbb0',u,.035,v,[[0,.14],[.38,.211],[.41,.215,1,gold]],12);
   for(let j=-3;j<=3;j++){const a=j*2.4,du=Math.sin(a)*.138,dv=Math.cos(a)*.138;
     cord(R,pear,[[u,.413,v],[u+du,.69,v+dv]],.012);bead(R,j%2?'#73ab75':jade,u+du,.718+du,v+dv,.086,.15,.123,7)}
 }
}

// 磐基。以茶园的等高线和手袋的提环作吊顶轮廓，分开处理两个主力店。
function gallery(R){
 const {B,H,D,hw,shop,k}=R,bag=shop==='Coach',tea=shop==='喜茶'||shop==='BASAO',y=H-.19;
 const c=bag?'#632737':tea?jade:'#92385c',v=D*(tea?.39:.51);
 const a=Math.min(hw*.55,2.03),b=Math.min(D*.24,1.58);
 for(let i=0;i<4;i++)k.ring(i%2?lit:c,0,y-i*.071,-v,a-i*.085,b-i*.082,i%2?.023:.045,i%2?1.05:0,38);
 for(let j=-3;j<=3;j++){
   const u=j*a*.225,t=v+Math.sin(j*1.21)*b*.45,h=Math.max(2.6,H-1.02+.26*Math.cos(j*1.81));
   hanging(R,u,h,t,.077+.014*(3-Math.abs(j)),gold);
   k.ring(gold,u*R.f,h-.012,-t,.177,.177,.011,0,12);
 }
 for(const s of [-1,1]){
   const x=(hw-.28)*s;
   B(c,x,H-.48,D/2,.49,.45,D-.5);B(gold,x,H-.51,D/2,.48,.03,D-.5);
   B(lit,x-.208*s,H-.52,D/2,.045,.023,D-.6,0,1.4);
 }
 if(bag){
   for(const s of [-1,1]){
     const u=s*2.15,t=D*.46;
     for(const d of [-1,1])B(gold,u+d*.684,.88,t+.32,.021,.62,.021);
     cord(R,gold,arc(15,p=>[u+.684*Math.cos(p),1.48+.52*Math.sin(p),t+.32]),.023,0,7);
     for(let j=0;j<14;j++)B(j%2?'#7c4835':'#a97b4a',s*(1.79+j*.16),.09,D-.175,.081,3.43,.087);
     for(const t of [1.8,D-1.65])hanging(R,s*(hw-1.01),2.62,t,.14);
   }
   const z=D*.68+.35;
   for(let j=0;j<3;j++)R.ring(j===1?lit:gold,0,.118+.052*j,z,.558,.012);
 }
 if(tea&&shop==='喜茶'){
   const cv=D-2.05,x=-2;
   for(let j=0;j<5;j++)pastry(R,j,x-.42+.21*j,1.117,cv);
   for(const s of [-1,1]){
     const u=s*3.88;
     for(let j=0;j<10;j++)B(j%2?'#845137':'#af7943',u+(j-4.5)*.19,.06,D-.167,.106,3.66,.105);
     for(let j=0;j<3;j++){
       const x=u+(j-1)*.44;
       B(milk,x,1.041,D-.343,.387,.255,.242,.024);
       R.pot(j%2?gold:jade,x,1.285,D-.343,[[0,.092],[.032,.122],[.37,.122],[.38,.11,1,gold],[.446,.032]],10);
       B(gold,x,1.17,D-.499,.092,.071,.104);
     }
     B('#724738',u,.765,D-.371,1.74,.257,.47,.045);
     for(const yy of [1.875,2.52]){B('#d59458',u,yy,D-.329,1.74,.046,.379);B(lit,u,yy-.023,D-.478,1.65,.02,.027,0,1.1);
       for(let j=-3;j<=3;j++){
         const x=u+.212*j;R.disk(milk,x,yy+.184,D-.33,.085,.28,9);R.disk(j%2?gold:'#287869',x,yy+.327,D-.33,.088,.043,9);
       }}
     for(let j=0;j<6;j++){
       const z=1+j*.405;
       cord(R,j%2?gold:jade,arc(24,(p,t)=>[(t-.5)*(hw-3.07)+s*(.5*hw+1.26),H-.33+.23*Math.cos(3*p+j*.47),z]),.056);
     }
   }
 }
}
// 儿童城。条纹气球、云彩与彩虹墙，保留原有游乐垫和出入口。
function nursery(R){
 const {H,hw,D,B}=R,colors=['#ed6a5c','#ffac3a','#ffdf77','#76d6ae','#5caddc','#ae8bd8'];
 for(let j=0;j<6;j++)cord(R,colors[j],arc(22,p=>[(2.92-j*.133)*Math.cos(p),.41+(2.18-.13*j)*Math.sin(p),D-.19]),.093,0,7);
 for(const s of [-1,1]){
   for(let j=0;j<5;j++)bead(R,'#fff7e6',s*(2.87+.24*(j-2)),.602+.049*(2-Math.abs(j-2)),D-.287,.26,.28+.072*(2-Math.abs(j-2)),.109);
   for(let j=0;j<3;j++){
     const u=s*(3.373+j*1.48),v=4.25+Math.sin(j*1.73)*.99,h=H-.78-(j%2)*.225,r=.362-j*.025;
     B(gold,u,h+r,v,.015,H-h-r,.015);
     R.pot(colors[j+(s>0?0:3)],u,h,v,[[-.46,.068],[-.3,.183],[-.09,r],[.097,r],[.296,.215],[.367,.087]],12);
     R.ring(milk,u,h+.015,v,r,.023);R.pot('#bc773c',u,h-.727,v,[[0,.087],[.139,.109],[.157,.119,1,milk]],9);
     for(const e of [-1,1])B(gold,u+.074*e,h-.58,v,.016,.158,.016);
   }
 }
}
// 厦门海味。透光挡板与煎蟹明档，金边木条柜面和红色小布帘。
function seafood(R,T){
 const {hw,D,H,B}=R,v=D-2.35,w=Math.min(2*hw-3.6,5),x=-.8;
 glass(R,T,[[x,1.0,v-.42,w,.312,0]]);
 B(gold,x,1.309,v-.42,w,.018,.019);B(ink,x,.817,v-.372,w,.046,.036);
 for(let j=-1;j<=1;j++)B(gold,x+j*(w*.5-.013),.98,v-.42,.021,.34,.022);
 for(let j=0;j<24;j++)B(j%2?'#b85f31':'#96502f',x+w*((j+.5)/24-.5),.073,v-.368,.094,.73,.038);
 B(walnut,x,2.22,v-.19,w+.119,.212,.138,.03);
 B(gold,x,2.224,v-.268,w,.036,.021);
 for(let j=0;j<9;j++){
   const u=x+(j-4)*w/9;
   B(j%2?'#9e2723':red,u,2.028,v-.252,w/9-.025,.281,.036,.011);
   B(milk,u,2.06,v-.274,w/9-.051,.016,.014);
   if(j%2===0) R.sign(u,2.185,v-.277,.26,.187,['丙','州','煎','蟹','鲜'][j/2],'',red,milk);
 }
 for(let j=0;j<4;j++){
   const u=x-.37+j*.231;
   R.pot(j%2?milk:'#382e2e',u,1.01,v-.16,[[0,.067],[.115,.066],[.165,.035],[.198,.039,1,red]],9);
   R.disk('#e48e36',u,1.218,v-.16,.042,.027,9);
 }
 for(const s of [-1,1]){
   const u=x+s*(w*.5-.206);
   B(ink,u,2.701,v-.397,.02,H-2.701,.02);
   R.pot('#c63823',u,2.244,v-.397,[[0,.083],[.066,.156],[.211,.184],[.386,.159],[.483,.08]],12,.46);
   for(const h of [2.242,2.731])R.disk(gold,u,h,v-.397,.096,.042,10);
   B(gold,u,2.072,v-.397,.035,.161,.035);
   for(let j=0;j<10;j++)B(j%2?'#127789':'#19496a',s*(3.02+(j-5)*.194),.09,D-.148,.139,H-.26,.059);
 }
}
// 宝龙分店按原货架位置设置顶架和吊装。架底留空，不侵入客人路线。
function branchLights(R,cfg){
 const {hw,H,B,D}=R;
 if(H<2.88||hw<2.6)return;
 const garden=R.shop==='云裳花艺',reading=R.shop.includes('书房');
 for(const s of [-1,1]){
   const u=s*hw*.57;
   const v=D*.47;
   if(reading||garden){
     for(let j=-1;j<2;j++) B(j?walnut:gold,u+j*.26,H-.17,v,.065,.15,D*.74);
     for(let i=-2;i<=2;i++)B(walnut,u,H-.2,v+D*.148*i,.75,.043,.054);
   }
   for(let i=0;i<4;i++){
     const a=v+(i-1.5)*D*.193,h=Math.max(2.62,H-.58-(i%2)*.18);
     if(!garden){hanging(R,u,h,a,.104+i%2*.04,reading?walnut:cfg.c2);continue;}
     for(let j=-1;j<=1;j+=2)cord(R,gold,[[u+j*.23,H-.17,a],[u+j*.145,h,a]],.009);
     R.pot('#b26e45',u,h-.158,a,[[0,.095],[.148,.183],[.19,.19]],10);
     R.ring(gold,u,h,a,.186);
     for(let j=0;j<9;j++){
       const q=j*2.4+i;
       const x=u+Math.cos(q)*.183,z=a+Math.sin(q)*.18;
       bead(R,[jade,'#90b84a','#448854'][j%3],x,h+.063,z,.11,.103,.119,6);
       bead(R,['#e97976','#fff3c5','#ffb846'][i%3],x,h+.15,z,.062,.065,.064,6);
       if(j%3===1)for(let a=1;a<5;a++)bead(R,a%2?'#5a9449':jade,x+(x-u)*.59,h+.08-a*.056,z+Math.sin(q)*.084,.036,.055,.034,6);
     }
   }
 }
}
export function dressShowcase(R,O,T){
 if(O.cfg?.branch)branchLights(R,O.cfg);
 if(O.cfg?.t==='zh')arcade(R,O,T);
 else if(O.cfg?.t==='taro')taro(R);
 else if(R.shop==='儿童城')nursery(R);
 else if(R.shop==='丙州煎蟹')seafood(R,T);
 else if(['喜茶','Coach','松风美妆','BASAO'].includes(R.shop))gallery(R);
}

// 抓娃娃机。前景绒偶用带轮廓的截面，耳、脸和爪臂跟柜体共批。
export function clawBox(R,u,v,yaw,col,i){
 const {B}=R,x=u+.118*Math.sin(i*3.9),z=v-.048,trim=['#a52a4f','#186a88','#ad4a29','#227463'][i%4];
 B(ink,u,.04,v,.834,.103,.746);
 B(col,u,.119,v,.895,.69,.821,.068);B(milk,u,.787,v,.917,.057,.828);
 B(trim,u,.125,v-.411,.724,.55,.024,.052);B(milk,u-.094,.176,v-.433,.422,.279,.034,.023);
 B(ink,u-.094,.205,v-.454,.368,.218,.019);B(gold,u-.09,.381,v-.47,.277,.017,.013);
 B(ink,u+.24,.236,v-.438,.123,.231,.024);B(gold,u+.24,.378,v-.46,.051,.022,.009);
 B('#ffc54e',u+.243,.263,v-.46,.049,.048,.013);
 B(milk,u,.606,v-.398,.785,.12,.277,.046);B(col,u,.706,v-.42,.735,.028,.221);
 B(ink,u-.179,.723,v-.45,.023,.102,.021);bead(R,'#ea4238',u-.179,.82,v-.45,.043,.04,.04,7);
 R.disk('#ffad39',u+.161,.747,v-.466,.074,.047,10,.51);
 B('#b3d7f0',u,.835,v+.406,.88,1.04,.018);
 for(const s of [-1,1]){
   for(const e of [-1,1])B(col,u+s*.423,.823,v+e*.391,.049,1.059,.049);
   B(lit,u+s*.393,.858,v-.404,.013,.975,.014,0,1.42);
   B(milk,u+s*.265,2.04,v-.027,.19,.174,.209,.056);
   B(col,u+s*.265,2.05,v-.138,.128,.114,.016,.02);
 }
 B(col,u,1.835,v,.924,.264,.867,.067);B(lit,u,1.83,v,.801,.016,.712,0,1.3);
 B(trim,u,1.855,v-.435,.856,.196,.018);
 R.sign(u,1.959,v-.45,.638,.174,'抓娃娃','¥10 一次',trim,milk);
 for(const s of [-1,1])for(let j=0;j<3;j++)bead(R,lit,u+s*.376,1.902+j*.053,v-.451,.014,.014,.012,5,1.18);
 const tints=['#ffc18b','#ffc5d5','#fff5de','#a6ded8','#e4bfde'];
 for(let j=0;j<6;j++){
   const a=u+(j%3-1)*.251,b=v+(j<3?-.162:.163),h=j<3?.985:1.078,fur=tints[(i+j)%5],rabbit=(i+j)%2;
   bead(R,fur,a,h,b,.117,.108,.096,7);
   for(const s of [-1,1]){
     bead(R,fur,a+s*.065,h+.094,b,.038,rabbit?.086:.039,.031,5);
     B(ink,a+s*.043,h+.008,b-.087,.018,.026,.015);
     B('#df787b',a+s*.063,h-.017,b-.076,.027,.014,.016);
   }
   B(milk,a,h-.022,b-.096,.063,.036,.011);B(ink,a,h-.015,b-.104,.021,.013,.009);
   if(j>=3)B(fur,a,.845,b,.158,.157,.139);
 }
 B(ink,x,1.51,z,.019,.29,.019);B(gold,x,1.737,z,.161,.082,.141);
 R.disk('#eb5546',x,1.514,z,.069,.088,10);
 for(let a=0;a<6;a+=2.0944)cord(R,'#a28b62',[[x,1.49,z],...[ [.09,1.434],[.11,1.337],[.05,1.307] ].map(([r,h])=>[x+r*Math.cos(a),h,z+r*Math.sin(a)])],.01);
}
export function hoopNet(R,u,v){
 const z=v+.48;
 for(let j=0;j<8;j++){
   const a=j*Math.PI/4,p=(b,y,r)=>[u+r*Math.cos(b),y,z+r*Math.sin(b)];
   cord(R,milk,[p(a,1.65,.17),p(a+.392,1.541,.127),p(a+.785,1.447,.112)],.006,0,4);
   cord(R,milk,[p(a+.785,1.65,.17),p(a+.392,1.541,.127),p(a,1.447,.112)],.006,0,4);
 }
 R.ring(milk,u,1.446,z,.113,.006);
 for(const s of [-1,1]){
   const x=u+s*.534;
   cord(R,'#f8662d',[[x,1.01,v-.715],[x,1.45,v-.48],[x,2.089,v+.46],[x,2.089,v+.716]],.022);
   for(let j=0;j<8;j++)R.B('#22435c',x,1.019,v-.54+.15*j,.014,.332+.097*j,.014);
 }
}
export function crabModel(R,u,y,v,s=1,col='#d9602a'){
 bead(R,col,u,y+.044*s,v,.101*s,.052*s,.079*s,8);
 for(const e of [-1,1]){
   const p=(x,h,d)=>[u+e*x*s,y+h*s,v+d*s];
   for(let i=0;i<3;i++)cord(R,col,[p(.069,.042,.009*i),p(.139,.039,.05*i-.015),p(.169,.004,.055*i-.005)],.009*s,0,4);
   cord(R,col,[p(.062,.022,-.038),p(.143,.04,-.051),p(.132,.073,-.1)],.018*s,0,5);
   bead(R,col,...p(.131,.068,-.099),.032*s,.024*s,.031*s,6);
   bead(R,ink,...p(.043,.074,-.057),.011*s,.014*s,.011*s,5);
   bead(R,'#ffd499',...p(.032,.092,.01),.014*s,.003*s,.008*s,5);
 }
}

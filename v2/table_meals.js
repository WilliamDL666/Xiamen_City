// 餐桌实物保留器皿和可拿起的部分。体积单位为米，盘底坐在模型原点。
import {specialty,serveSpecial} from './meal_recipes.js?v=1012';
import {sculpt,portion,china,jade,ink,gold} from './dining_models.js?v=1012';
const {sin,cos,PI}=Math,tau=PI*2;
const red=0xc23728,leaf=0x4f9b36,choc=0x6d311d,pink=0xf65c87,wood=0xa15324,cream=0xffda94;
export function dishKind(n){
 if(/爆米花/.test(n))return 'corn';
 if(/冰淇淋|雪糕|甜筒|双球|冰激凌|麦旋风/.test(n))return 'cone';
 if(n==='椰子水'||/椰青|椰子/.test(n)&&!/饼|水|奶|饮|冰/.test(n))return 'coco';
 if(/多肉葡萄|波波|蜜桃|铁观音|大红袍|白毫银针|绿妍|莓莓|冷萃|香槟|果昔|特调|果汁|芭乐汁|苏打|乌龙|青柠/.test(n))return 'cup';
 if(/堡|鸡块|薯条|三明治|巨无霸|麦乐鸡/.test(n))return 'burger';
 if(/肉串|鱼丸串|烤串|烧烤|烤肠|香肠/.test(n))return 'skewer';
 if(/寿司|刺身/.test(n))return 'sushi';
 const pick=specialty(n);
 if(pick)return pick;
 if(/下午茶|芝士塔|茶点|糕|西点|曲奇|蛋挞|泡芙|可颂|果挞|酥皮|椰子饼|面包|甜品|甜点|甜食/.test(n))return 'cake';
 if(/特饮|调饮|柚子|茶|饮|水|可乐|咖啡|卡布|拿铁|美式|牛乳|雪碧|瓜汁|柠檬|酸奶|鲜奶|椰汁|牛奶|酸梅汤|气泡|橙汁|冰饮|奶昔/.test(n)&&!/沙茶|煮|菜|水果|面|饭|虾|锅|烧|肉|酱汁|茶楼/.test(n))return 'cup';
 if(/汤|面|粉|砂锅|粥|捞|锅|羹/.test(n))return 'noodle';
 if(/饭|粽|炒米|盖浇/.test(n))return 'rice';
 if(/饺|小点|点心|笼|烧卖|蒸点|包|鱼丸|馄饨/.test(n))return 'dim';
 if(/三文鱼|扇贝|鱼排|虾|蟹|海鲜|牡蛎|生蚝|海蛎/.test(n))return 'sea';
 if(/沙拉|蔬|水果|沙律|果盘|鲜果|蔬果/.test(n))return 'fruit';
 if(/排|炙|肉|鸡|鸭|荤|烤|铁板/.test(n))return 'steak';
 return 'house'
}

const flavor=n=>/葡萄/.test(n)?0xa05bb7:/桃|玫瑰/.test(n)?0xec8594:/芭乐/.test(n)?0x9bc673:/水|雪碧/.test(n)&&!/水果|西瓜/.test(n)?0x92d2e5:/抹茶|绿茶|青提|青柠/.test(n)?0x8ec952:/巧克力|可可|咖啡/.test(n)?0x8e4324:/花生/.test(n)?0xd98944:/芒果|香芒|橙/.test(n)?0xffb721:/草莓|玫瑰|西瓜|莓/.test(n)?0xff6783:/椰|牛乳|原味/.test(n)?0xfff3dd:0xffbc62;
function glass(b,n,kind){
 const coco=kind==='coco',coffee=/拿铁|咖啡|浓缩|美式|卡布/.test(n),tea=/功夫茶|茉莉|绿茶|龙井|乌龙|菊普|红茶|铁观音|大红袍|白毫银针|绿妍/.test(n);
 if(coco){
   b.oval(0,.086,0,.085,.099,.085,0x8fb736);
   b.wheel(0,.15,0,.054,.043,0xffedbd,.077);
   b.wheel(0,.172,0,.023,.006,0x793e21,.019);
 }else if(tea||coffee){
   b.lathe(0,0,0,[[0,0],[.036,0],[.042,.017],[.054,.041],[.055,.089],[.051,.091],[.048,.068],[0,.011]],tea?jade:china);
   b.ring(0,.09,0,.054,.002,gold);
   if(coffee)b.wheel(0,.083,0,.051,.004,0x692e1b);
   if(tea){
     b.wheel(0,.084,0,.05,.002,n.includes('白桃')?0xf19772:n.includes('茉莉')?0xe8aa3c:0xb46220);
     b.ring(0,.031,0,.047,.0017,gold);
     if(n.includes('茉莉'))for(let j=0;j<3;j++){
       const x=.027*cos(j*2.094),z=.027*sin(j*2.094);
       for(let i=0;i<5;i++)b.oval(x+.006*cos(i*1.256),.0859,z+.006*sin(i*1.256),.005,.0009,.0029,china,-i*1.256,7);
       b.oval(x,.086,z,.0026,.001,.0026,gold,0,7)
     }
     if(n.includes('白桃'))for(let i=-1;i<=1;i++){
       b.oval(i*.015,.087,i*.011,.014,.003,.009,0xffdac1,.7,9);
       b.oval(i*.015-.004,.09,i*.011,.009,.002,.006,0xffb6a5,.7,8)
     }
   }
   if(coffee){
     if(!/美式|手冲/.test(n))for(let j=0;j<6;j++)for(let s of [-1,1])b.oval(.011*s*(1-j*.091),.0856,j*.008-.022,.017-j*.002,.0007,.0042,china,-s*.3,8);
     b.line([[.049,.075,0],[.081,.078,0],[.077,.046,0],[.044,.023,0]],.0065,china)
   }
   return
 }else{
   const col=/可乐|酸梅/.test(n)?0x692235:/奶茶/.test(n)?0xd58e43:flavor(n);
   b.wheel(0,.087,0,.055,.169,col,.043);
   b.wheel(0,.061,0,.053,.062,0xfff6cd,.049);
   for(const s of [-1,1])b.oval(0,.061,.052*s,.016,.018,.004,jade);
   b.wheel(0,.178,0,.058,.014,china,.057);b.ring(0,.176,0,.056,.003,red);
   for(let i=0;i<11;i++){
     const a=i*tau/11;
     b.oval(.046*cos(a),.013,.046*sin(a),.006,.007,.006,/奶茶|波波|奶盖/.test(n)?0x6e312b:0xffe0a7,0,7)
   }
 }
 b.line([[.007,.158,.006],[.01,.237,0],[.044,.258,0]],.0048,red)
}
function cone(b,n){
 b.wheel(0,.096,0,.055,.191,0xd68128,.011,22);
 for(let u of [-1,1])for(let j=0;j<10;j++)b.line(Array.from({length:7},(_,i)=>{
   const a=j*tau/10+u*i*.26,r=.014+.00696*i;
   return [r*cos(a),.009+i*.03,r*sin(a)]
 }),.00163,0xffc25d,9);
 b.ring(0,.19,0,.055,.004,cream);
 b.oval(0,.213,0,.066,.064,.066,flavor(n),.04,17);
 b.oval(.003,.286,0,.058,.054,.056,/牛乳/.test(n)?0xffe1c1:0xfff6dc,0,16);
 for(let i=0;i<25;i++){
   const a=i*2.422,r=.046*Math.sqrt((i+1)/25);
   b.box(.003+r*cos(a),.341-r*r*10.4,r*sin(a),.004,.004,.012,[pink,leaf,choc,gold][i%4],0,a)
 }
 b.oval(-.018,.342,.004,.019,.021,.018,red,0,12);
 b.line([[-.019,.354,.004],[-.024,.372,.004],[-.029,.376,.004]],.0016,leaf)
}
function popcorn(b,n){
 b.wheel(0,.094,0,.105,.188,china,.073,20);
 for(let i=0;i<10;i++){
   const a=i*tau/10;
   b.line([[.073*sin(a),.008,.073*cos(a)],[.097*sin(a),.177,.097*cos(a)]],.012,red,5);
 }
 b.ring(0,.187,0,.104,.006,china);b.ring(0,.013,0,.075,.004,gold);
 for(let s of [-1,1])b.oval(0,.103,s*.091,.05,.036,.014,gold);
 for(let i=0;i<74;i++){
   const a=i*2.423,r=.093*Math.sqrt(i/74),x=r*cos(a),y=.251-r*r*6+.006*sin(i*7.641),z=r*sin(a);
   const color=i%3===0?cream:i%4===0?0xffecac:/海盐/.test(n)?0xfff5cb:0xf29635;
   b.oval(x,y,z,.018,.018,.017,color,0,7);
   b.oval(x+.008,y+.011,z-.006,.012,.013,.012,0xffebac,0,6)
 }
}
function skewer(b,n){
 const sausage=/烤肠|香肠/.test(n),ball=n.includes('鱼丸');
 for(let j=-1;j<=1;j++){
   const x=j*.054;
   b.line([[x,.025,-.159],[x,.038,.135]],.0038,cream,4);
   if(sausage){
     b.oval(x,.044,.023,.024,.023,.104,j===0?0xce4c22:0xb73a18);
     for(let i=0;i<5;i++)b.line([[x-.012,.062,i*.03-.045],[x,.068,i*.03-.038],[x+.013,.061,i*.03-.031]],.0028,0xffbc68,5);
     continue
   }
   for(let i=0;i<4;i++){
     if(ball){
       const z=i*.046-.028;
       b.oval(x,.044,z,.023,.024,.024,0xffe1b0);
       b.oval(x+.005,.067,z,.004,.002,.006,leaf);continue
     }
     b.box(x,.036,i*.046-.035,.05,.047,.045,i%2?0xaa3619:0xc75019,.011,i*.6+j);
     for(let t=-1;t<=1;t++)b.box(x+t*.009,.061,i*.046-.03,.003,.002,.03,choc,0,-.32)
   }
 }
}
function prawns(b,x,y,z,a,k=1){
 for(let j=0;j<7;j++){
   const t=j*.434+a;
   b.oval(x+cos(t)*.032*k,y+.017*k,z+sin(t)*.032*k,(.023-.0019*j)*k,(.022-.0016*j)*k,.017*k,j%2===0?0xff6235:0xffb678,-t,9);
 }
 b.oval(x+.042*cos(a)*k,y+.032*k,z+.042*sin(a)*k,.0045,.0045,.0045,ink,0,6);
 for(let s of [-1,1])b.oval(x+.038*cos(a+2.92+.19*s)*k,y+.024*k,z+.038*sin(a+2.92+.19*s)*k,.011*k,.012*k,.017*k,red,-a+.39*s,7)
}
function lunch(b,kind,n){
 if(kind==='noodle'){
   b.lathe(0,0,0,[[0,.008],[.07,.01],[.081,.024],[.128,.101],[.132,.128],[.129,.139],[.126,.137],[.121,.116],[.097,.071],[.063,.031],[0,.021]],china);
   b.ring(0,.128,0,.13,.0036,jade);b.ring(0,.137,0,.13,.002,gold);
   b.wheel(0,.118,0,.122,.008,/沙茶|辣|牛/.test(n)?0xc34a12:0xe79d34);
   if(/汤|茶|面|粉/.test(n))for(let i=0;i<(b.counter?4:17);i++)b.ring(.04*sin(i),.121+.002*cos(i*1.16),.034*cos(i),.055+i*.001,.004,0xffdc8d,5.79,i*2.2);
   if(!/鱼丸|花生|四果/.test(n))prawns(b,-.044,.121,.006,.231,1.061);
   else for(let i=0;i<5;i++)b.oval(.062*sin(1.256*i),.124,.058*cos(1.256*i),.025,.027,.024,china);
   b.leaves(.041,.124,.039,.052,5);b.sesame(0,.145,0,.051,14);
   b.oval(.047,.128,-.046,.041,.009,.034,china);
   b.oval(.047,.137,-.046,.021,.006,.019,gold);
 }else if(kind==='rice'){
   b.oval(0,.023,0,.121,.054,.111,cream);
   const grains=b.counter?27:130;
   for(let i=0;i<grains;i++){
     const a=i*2.41,r=.109*Math.sqrt(i/grains);
     b.oval(cos(a)*r,.081-r*r*2.99,sin(a)*r,.009,.006,.005,[0xffda91,0xffedbc,0xedb541,0xffda93,0xffba64,0xffda93,0xffda93,leaf,red][i%9],a,6)
   }
   if(/海鲜|蟹|虾/.test(n))prawns(b,.017,.082,.012,1.343,1.369);
   else for(let j=-1;j<=1;j++)b.box(j*.041,.086,j*.005,.039,.026,.092,0xb24e1a,.009,.262);
   if(/香菇/.test(n))for(const [x,z,h] of [[.061,.044,.092],[-.06,.026,.103],[.063,-.049,.092]]){
     b.oval(x,h,z,.026,.014,.024,0x77351e,.29,9);
     for(const s of [-1,1])b.line([[x+.013,h+.013,z+s*.011],[x,h+.015,z],[x-.013,h+.013,z-s*.011]],.0022,0xffdfa4,5)
   }
   b.leaves(-.053,.084,-.051,.041,5)
 }else if(kind==='sea'){
   b.leaves(0,.023,0,.13,9);
   for(let j=0;j<4;j++){
     const a=j*PI/2+.53;
     prawns(b,.078*sin(a),.039,.078*cos(a),a+.41,1.33)
   }
   b.oval(0,.048,0,.041,.035,.041,0xffb225);
   b.oval(0,.069,0,.028,.021,.027,0xffe585)
 }else if(kind==='dim'){
   b.wheel(0,.028,0,.133,.038,honeyWood,.131);
   b.ring(0,.067,0,.132,.009,0xe6b06e);b.ring(0,.049,0,.132,.012,wood);
   for(let i=0;i<4;i++){
     const x=.07*sin(i*PI/2+.123),z=.07*cos(i*PI/2+.123);
     b.oval(x,.063,z,.049,.03,.047,china);
     if(/鱼丸/.test(n))continue;
     for(let j=0;j<10;j++){
       const a=j*PI/5;
       b.oval(x+.024*sin(a),.077,z+.024*cos(a),.021,.023,.019,0xffe7c3,a,8)
     }
     b.oval(x,.098,z,.021,.011,.021,0xf67c48)
   }
 }else{
   b.leaves(0,.023,0,.138,9);
   for(let i=0;i<13;i++){
     const a=i*2.445,r=Math.sqrt(i/13)*.108;
     const hues=kind==='fruit'?[0xff5965,0xe9b335,leaf,0xe64833,0xf29628]:[0xcd451a,0xd06826,0xf8ac60,leaf,0xc53113];
     b.box(r*sin(a),.049-.105*r,r*cos(a),.045,.037,.041,hues[i%5],.01,a);
   }
 }
}
const honeyWood=0xe4ae64;

function make(T,build){
 const b=sculpt(T);build(b);
 const mesh=b.finish();mesh.material.userData.noToy=true;mesh.frustumCulled=true;
 return mesh
}
export function servePortion(T,n,kind=dishKind(n)){
 if(['cake','sushi','steak','burger'].includes(kind)){
   const dish=portion(T,kind,n,true);
   dish.scale.setScalar(kind==='burger'?.309:kind==='sushi'?.294:.363);
   dish.material.userData.noToy=true;return dish
 }
 return make(T,k=>drawDish(k,n,kind))
}
export function drawDish(k,n,kind=dishKind(n)){
   if(kind==='cone')cone(k,n);
   else if(kind==='corn')popcorn(k,n);
   else if(kind==='cup'||kind==='coco')glass(k,n,kind);
   else if(kind==='skewer')skewer(k,n);
   else if(serveSpecial(k,kind,n)===false)lunch(k,kind,n)
}
export function trayKit(T,names,{counter=false,drink=false}={}){
 const root=new T.Group(),pivot=new T.Group(),targets=[];
 const object=(key,name,mesh,x,y,z,holder=root)=>{
   mesh.name=name;mesh.position.set(x,y,z);mesh.userData.station=key;
   holder.add(mesh);if(key)targets.push(mesh);return mesh
 };
 root.name='桌边 · 可拿取的餐具';root.add(pivot);
 const tray=object('bite','托盘与餐盘',make(T,b=>{
   b.box(0,-.003,0,.718,.019,.454,0x69321e,.009);
   b.box(0,.005,0,.704,.015,.441,0xb46231,.006);
   for(const s of [-1,1]){
     b.box(.349*s,.018,0,.012,.018,.44,gold,.004);
     b.box(0,.018,.214*s,.696,.019,.012,cream,.004)
   }
   b.box(.016,.016,0,.635,.003,.396,0xf9e3bd);
   b.plate(0,.018,0,.183);
   b.box(.219,.022,.143,.062,.009,.048,jade,.004);
   if(counter){
     // 一双托住餐盘的手与袖口，近景能看到五根手指。
     for(let s of [-1,1]){
       b.oval(.312*s,-.028,-.079,.064,.044,.104,0xf4bc87,s*.21);
       b.oval(.336*s,.017,-.121,.023,.019,.055,0xffc69d,s*.52);
       for(let i=0;i<4;i++)b.oval(.358*s,-.008,-.089+i*.022,.03,.019,.016,0xf8bd8d);
       b.line([[.316*s,-.04,-.148],[.347*s,-.12,-.23],[.409*s,-.226,-.448]],.066,0x233b70);
       b.oval(.334*s,-.079,-.177,.079,.073,.057,0xffb144,s*.08)
     }
   }
 }),0,0,0);
 const water=object('water','水杯',make(T,b=>{
   b.wheel(0,.053,0,.045,.105,0xb5e1ef,.036,24);
   b.wheel(0,.106,0,.042,.003,0x4395a9);
   b.ring(0,.108,0,.044,.003,china);
   for(let i=0;i<3;i++)b.box(.016*cos(i*2.09),.109,.016*sin(i*2.09),.022,.014,.027,0xdaf5ff,.004,i*.55)
 }),-.245,.021,.115);
 const side=object('spice','佐料碟',make(T,b=>{
   b.wheel(0,.023,0,.058,.042,china,.038);
   b.ring(0,.044,0,.057,.002,jade);
   b.wheel(0,.043,0,.053,.004,drink?0xffcfe5:0x722214);
   for(let i=0;i<17;i++)b.oval(.038*sin(i*1.83),.046,.032*cos(i*4.93),.006,.004,.003,[gold,drink?pink:leaf,cream,red][i%4],i,6)
 }),-.249,.021,-.067);
 const tool=object('tool','勺子和筷子',make(T,b=>{
   for(const i of [0,1]){
     b.box(i*.021,.009,0,.01,.011,.282,0x6a3726,.003);
     b.box(i*.021,.009,-.094,.012,.012,.086,red);
     b.box(i*.021,.009,-.049,.013,.012,.011,gold)
   }
   b.oval(.082,.014,.104,.031,.011,.047,china);
   b.oval(.082,.021,.103,.023,.005,.037,0xbddfe7);
   b.line([[.082,.017,.093],[.082,.017,-.055],[.082,.042,-.129]],.011,china)
 }),.201,.035,.003);
 const pinch=object(null,'夹起的食物',make(T,b=>{
   b.oval(0,0,0,.034,.023,.03,drink?cream:0xeab45f);
   b.oval(.007,.02,0,.014,.005,.013,drink?pink:leaf);
   for(let i of [-1,1])b.line([[i*.02,0,0],[.108+i*.015,.05,-.028],[.202+i*.012,.084,-.084]],.005,wood,6)
 }),0,0,0);
 pinch.visible=false;
 const food=names.map((n,i)=>{
   const kind=dishKind(n);
   const mesh=object('bite',n,servePortion(T,n,kind),0,.029,0,pivot);
   mesh.visible=i===0;
   return {n,mesh,kind,scale:mesh.scale.x}
 });
 const garnish=object(null,'点缀',make(T,k=>{
   for(let i=0;i<38;i++){
     const a=i*3.41,r=.078*Math.sqrt((i+1)/38);
     k.box(r*cos(a),.008*cos(i/4),r*sin(a),.008,.006,.013,[drink?pink:leaf,gold,cream][i%3],.002,a)
   }
 }),0,.12,0);
 garnish.visible=false;
 return {root,pivot,tray,water,side,tool,food,targets,garnish,pinch}
}
export function clearTray(root){
 root.removeFromParent();
 root.traverse(o=>{
   o.geometry?.dispose();o.material?.dispose()
 })
}

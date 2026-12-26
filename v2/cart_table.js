// 厦门夜市与世茂冰淇淋车。用餐桌原有的 Three.js 渲染器，整套器皿、食物和工具随离席销毁。
import {sculpt,accents,textureTable,jade,china,ink,gold} from './dining_models.js?v=1012';
const tau=2*Math.PI,white=0xfffbef,steel=0xc5d4de,caramel=0xbb6735,green=0x61ae45,scarlet=0xe9441b;
const gelato={mango:0xffbd31,matcha:0x90c461,coco:0xe8fffc,peanut:0xe1ac71};
// 每种菜的三个制作动作各控制一个实物部件，食用阶段逐份取走。
const recipes={
  noodle:['烫熟油面','添虾仁和青菜','浇沙茶汤','broth',0xcd622a],
  soup:['鱼丸下锅','撒葱花','浇鲜汤','broth',0xeab856],
  peanut:['舀花生仁','添白糖','冲入热汤','broth',0xffdb9e],
  fruit:['盛刨冰','加水果蜜豆','淋糖水','broth',0xffc071],
  jelly:['盛烧仙草','加蜜豆芋圆','淋上奶汁','broth',0x542b2f],
  juice:['堆雪花冰','铺芒果丁','浇椰奶','broth',0xffc839],
  tea:['加黑糖珍珠','倒入乌龙奶茶','搅匀插吸管','milk',0xebaf75],
  oyster:['倒蛋液和海蛎','铲起翻煎','切块装盘','pan',0xec9c32],
  skewer:['摆串上炉','刷酱翻烤','撒孜然装盘','pan',0xaf4726],
  pancake:['摊入面糊','翻煎至金黄','撒花生碎切块','pan',0xe5a14a],
  sea:['摆生蚝','焗烤蒜蓉','撒葱花装盘','pan',0xf5bd6d],
  duck:['铺姜片','翻炒鸭肉','收汁装盘','pan',0xa43817],
  roll:['炸五香卷','滚动翻面','切段装盘','pan',0xcc7334],
  ice:['土笋冻脱模','淋蒜醋','切块装盘','pan',0xf8e5bf],
  cone:['挖一球冰淇淋','再加一球','撒脆粒递甜筒','cone',0xf1c778]
};
export function cartOrder(item){
 const key=item.id||'';
 const id=item.recipe||(key.startsWith('mall_icecream_')?'cone':key.startsWith('zeng_')?key.slice(5):'');
 if(!Object.hasOwn(recipes,id))return;
 const [first,second,third,mode,color]=recipes[id];
 const name=id==='tea'?'喝':id==='cone'?'尝':'吃';
 const steps=[first,second,third,name+'第一口',name+'第二口',name+'完结账'].map((title,i)=>({
   title,anim:['prepare','flavour','serve','taste','taste','taste'][i],to:'center'
 }));
 return {id,steps,mode,color,spicy:item.d?.includes('微辣'),half:item.d?.includes('半糖'),flavor:gelato[key.slice(14)]||(/草莓/.test(item.n)?0xff6a92:/牛乳|香草/.test(item.n)?0xffefcf:/抹茶/.test(item.n)?gelato.matcha:gelato.mango),coupon:mode==='cone'&&item.p===0};
}
export function cartTable(T,o){
 const {id,mode,color,flavor}=o;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,2,-2,.1,40);
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),group=(parent=scene)=>{const g=new T.Group();parent.add(g);return g};
 const make=(parent,build)=>{
   const k=sculpt(T);build(k);
   const mesh=k.finish();parent.add(mesh);return mesh;
 };
 const cold=['ice','fruit','juice','tea','jelly','cone'].includes(id),cone=mode==='cone',pan=mode==='pan',milk=mode==='milk';
 const wet=!pan&&!cone;
 const center=group(),left=group(),right=group();
 const board=textureTable(T);
 board.scale.setScalar(3);board.material.map.repeat.multiplyScalar(3);
 scene.add(board,accents(T,cold?'cake':'soup'));
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
 const pen=shadowCanvas.getContext('2d'),fade=pen.createRadialGradient(64,64,0,64,64,64);
 fade.addColorStop(0,'#fff');fade.addColorStop(.56,'#fffc');fade.addColorStop(1,'#fff0');pen.fillStyle=fade;pen.fillRect(0,0,128,128);
 const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),color:0x311015,transparent:true,opacity:.56,depthWrite:false});
 const shadow=(holder,x,z,r,y=.002)=>{
   const plane=new T.Mesh(new T.PlaneGeometry(r*2.49,r*2.63).rotateX(-Math.PI/2),shade);
   plane.position.set(x+.064,y,z+.086);holder.add(plane);
 };
 shadow(left,0,0,.776);shadow(right,0,0,.76);shadow(center,0,0,cone?.78:1.104);
 for(const sign of [-1,1]){
   shadow(scene,1.42*sign,-1.44,.456);
   for(const side of [-1,1])shadow(scene,2.465*sign,1.67*side,.244);
 }
 shadow(scene,0,-1.8,.41);
 // 托盘、配料碟、石纹工作面
 make(scene,k=>{
  k.box(0,.018,0,6.41,.046,2.21,0x643427,.02);
  k.box(0,.036,0,6.27,.034,2.128,0xaf5d37,.013);
  for(const s of [-1,1]){
   k.box(0,.057,s,6.19,.012,.02,gold);
   for(let j=-17;j<=17;j++)k.box(j*.174,.059,s*.949,.048,.012,.048,0xe7bc83,.003,.78);
  }
 });
 make(left,k=>{
   if(cone){
     k.box(0,.23,0,1.29,.407,1.46,steel,.152);k.box(0,.43,0,1.198,.124,1.37,ink,.059);
     k.box(0,.472,0,1.149,.143,1.322,flavor,.068);
     for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
       const x=j*.189,z=i*.215;
       k.oval(x,.532+.037*Math.cos(i+j),z,.164,.12,.192,flavor);
       k.oval(x,.652+.037*Math.cos(i+j),z,.027,.014,.039,i%2?gold:china,j,7);
     }
   }else if(id==='noodle'||id==='soup'){
     k.wheel(0,.057,0,.733,.142,ink,.595);
     k.lathe(0,.091,0,[[0,0],[.507,0],[.576,.042],[.627,.519],[.617,.542],[.579,.534],[.546,.098],[0,.08]],steel);
     k.ring(0,.63,0,.601,.02,white);
     k.wheel(0,.49,0,.588,.092,0x87ced6,.576);
     for(const s of [-1,1]){
       k.line([[s*.526,.437,-.194],[s*.706,.471,-.148],[s*.736,.47,.137],[s*.53,.437,.213]],.037,steel,14);
       k.box(.734*s,.47,0,.098,.097,.267,ink,.028);
     }
     for(let j=0;j<11;j++){
       if(id==='noodle'){
         k.ring(.091*Math.sin(j*3),.539+j*.005,.092*Math.cos(j),.316+.054*Math.sin(j),.021,0xffcc61,6.12,j);
       }else k.oval(.12*Math.sqrt(j)*Math.cos(j*2.4),.56,.12*Math.sqrt(j)*Math.sin(j*2.4),.119,.101,.118,white);
     }
   }else{
     k.plate(0,0,0,.736,jade);
     for(let j=0;j<15;j++){
       const a=j*2.4,r=.118*Math.sqrt(j),x=r*Math.cos(a),z=r*Math.sin(a);
       if(id==='peanut'||id==='tea')k.oval(x,.212,z,.137,.114,.136,id==='tea'?ink:id==='peanut'?gold:white);
       else if(id==='oyster'||id==='sea'){
          k.oval(x,.187,z,.132,.067,.111,china,a);
          k.oval(x,.209,z,.111,.069,.077,0x8a8471,a);
       }else if(id==='pancake'||id==='juice'||id==='fruit'||id==='ice'||id==='jelly'){
          if(id==='pancake')k.oval(x,.139,z,.105,.076,.078,j%2?gold:0x915932,a);
          else k.box(x,.164,z,.17,.161,.167,id==='fruit'?[0xfb8126,0xcb3123,green,china][j%4]:id==='ice'?0x9fdace:id==='jelly'?0x522829:0xffb40e,.041,a);
       }else{
         k.oval(x,.171,z,.132,.09,.161,j%2?0xb84a31:0xdb824c,a);
         k.oval(x,.25,z,.031,.021,.098,0xfeb07c,a,8);
       }
     }
   }
 });
 make(right,k=>{
    k.plate(0,0,0,.717);
    for(let i=0;i<4;i++){
      const x=(i%2-.5)*.497,z=(Math.floor(i/2)-.5)*.497;
      k.wheel(x,.124,z,.237,.14,jade,.175);
      k.ring(x,.193,z,.23,.014,gold);
      k.wheel(x,.19,z,.217,.014,[0x734027,cold?0xffb541:green,scarlet,0xffe3c4][i]);
      if(!cold)k.sesame(x,.207,z,.19,15);
      else for(let j=0;j<11;j++){
        const angle=j*2.411,r=.049*Math.sqrt(j);
        k.oval(x+Math.cos(angle)*r,.231,z+Math.sin(angle)*r,.059,.047,.061,[0x44212d,0xfda616,0xf35449,0xfbe5c6][i],angle,9);
      }
    }
 });
 const vessel=group(center),plate=group(center),content=group(center);
 const height=pan?.185:cone?.35:milk?.5:.484;
 make(vessel,k=>{
   if(pan){
     if(id==='ice'){
       k.box(0,.05,0,2.11,.091,1.72,0xecbb7c,.042);
       for(let j=-7;j<=7;j++)k.box(0,.098,j*.101,1.98,.002,.011,0xd49358);
     }else{
       k.wheel(0,.134,0,.932,.099,ink,.863);k.ring(0,.191,0,.944,.06,0x313139);
       k.ring(0,.216,0,.986,.016,steel);
       k.box(.994,.194,.384,.439,.104,.152,steel,.023,-.35);
       k.box(1.324,.195,.506,.601,.125,.23,0x612d20,.053,-.35);
       if(id==='skewer'||id==='sea')for(let j=-9;j<=9;j++)k.box(0,.195,j*.088,Math.sqrt(.85-(j*.088)**2)*2,.026,.043,0x675557);
     }
   }else if(cone){
     k.plate(0,0,0,.842);k.wheel(0,.165,0,.312,.173,jade,.369);k.ring(0,.246,0,.305,.028,gold);
   }else if(milk){
     k.plate(0,0,0,.852);
     k.lathe(0,.071,0,[[0,0],[.395,0],[.522,1.089],[.52,1.11],[.48,1.11],[.431,.695],[0,.695]],china);
     k.ring(0,1.146,0,.507,.024,jade);k.wheel(0,.584,0,.48,.395,jade,.442);
     k.oval(0,.598,.458,.18,.161,.025,gold);
   }else{
     k.plate(0,0,0,1.04);
     k.lathe(0,.053,0,[[0,0],[.431,0],[.548,.093],[.746,.402],[.852,.565],[.819,.578],[.786,.531],[.632,.263],[0,.261]],china);
     k.ring(0,.631,0,.832,.022,jade);k.ring(0,.568,0,.808,.011,gold);
   }
 });
 if(pan)make(plate,k=>{
  k.plate(0,0,0,1.049);if(id!=='pancake')k.leaves(.09,.068,-.11,.868,9);
 });
 if(cone)make(content,k=>{
    k.wheel(0,.641,0,.441,.976,0xe9a64c,.088);k.ring(0,1.126,0,.417,.04,0xffcd79);
    for(let j=0;j<11;j++)for(const sign of [-1,1]){
      const points=[];
      for(let i=0;i<=12;i++){
       const t=i/12,a=tau*j/11+t*1.61*sign,r=.089+.353*t;
       points.push([r*Math.cos(a),.154+.968*t,r*Math.sin(a)]);
      }
      k.line(points,.011,0xffdb91,16);
    }
 });
 const broth=wet?make(content,k=>{
    k.wheel(0,0,0,milk?.477:.743,.04,color,milk?.461:.716);
    k.ring(0,.023,0,milk?.455:.728,.009,0xffe599);
 }):null;
 const parts=[],toppings=[];
 for(let i=0;i<3;i++){
   const piece=group(content);
   const a=tau*i/3+.36,x=Math.cos(a)*.353,z=Math.sin(a)*.353;
   piece.position.set(x,height,z);
   if(cone){piece.position.set(i===2?0:i===1?-.161:.173,[1.678,1.35,1.242][i],i===2?-.118:.091)}
   else if(['skewer','roll','duck','ice'].includes(id))piece.position.set((i-1)*.406,height+.076,0);
   else if(pan)piece.position.set(0,height+.016,0);
   else if(milk)piece.position.set(x*.52,.9,z*.52);
   const origin=piece.position.clone();
   make(piece,k=>{
     if(cone){
       const r=i===0?.377:.301;
       k.oval(0,0,0,r,r*.944,r,flavor,0,24);
       for(let j=0;j<12;j++){const a=tau*j/12;
         k.oval(.784*r*Math.cos(a),-.39*r,.784*r*Math.sin(a),.22*r,.163*r,.22*r,flavor,a,8)}
     }else if(id==='noodle'){
       for(let j=0;j<8;j++){
        const path=Array.from({length:25},(_,h)=>{const a=h*.39+j*.58,r=.198+.112*Math.sin(h*.39+j*1.2);return [r*Math.cos(a),j*.018+.029+.026*Math.cos(h*.7+j),r*Math.sin(a)]});
        k.line(path,.025,j%2?0xffda6c:0xffbe53,26);
       }
     }else if(['soup','peanut','tea','jelly','fruit','juice'].includes(id)){
       const count=id==='soup'?3:13;
       for(let j=0;j<count;j++){
        const ang=2.4*j+i,d=(milk?.04:.066)*Math.sqrt(j),u=d*Math.sin(ang),v=d*Math.cos(ang);
        const c=[0xff6446,0xffb53c,0x81b146,0x9e4029,white][j%5];
        if(id==='peanut')k.oval(u,.078+j*.005,v,.115,.052,.071,j%3?0xf6bf72:0xbf693e,ang,8);
        else if(id==='soup')k.oval(Math.sin(ang)*.177,j*.071+.062,Math.cos(ang)*.177,.173,.169,.17,china);
        else if(id==='tea')k.oval(u,.069+j*.012,v,.054,.051,.053,0x432028);
        else k.box(u,.083+j*.013,v,.177,.144,.182,id==='juice'?white:id==='fruit'?c:0x412032,.038,ang);
       }
     }else if(id==='skewer'){
       k.box(0,.012,.092,.039,.042,1.598,0xfcba6f,.016);
       for(let j=0;j<5;j++){
        const z=j*.245-.475;
        k.box(0,.042,z,.276,.201,.24,[0x9d341b,0xd3682b,0xb63616,green,0xea8029][j],.064,j*.41);
        if(j===3)continue;
        for(const sign of [-1,1])k.box(0,.144,z+sign*.056,.157,.012,.016,0x773721,.006,.39);
        k.oval(.052,.151,z,.033,.012,.022,0xffd676,0,8);
       }
     }else if(id==='oyster'||id==='pancake'){
       k.shape(new T.CylinderGeometry(.77,.737,.101,30,1,false,a,2.043),0,.033,0,color);
       k.shape(new T.CylinderGeometry(.644,.65,.031,30,1,false,a,2.049),0,.092,0,id==='oyster'?0xf7c85b:0xffbc64);
       if(id==='oyster')for(let j=0;j<6;j++){
         const t=a+.273+j*.282,r=.354+(j%2)*.19;
         k.oval(r*Math.sin(t),.144,r*Math.cos(t),.111,.068,.081,j%2?0x958062:china,t)
       }
     }else if(id==='sea'){
       const ang=a+.36;piece.position.set(x,height,z);origin.copy(piece.position);
       k.oval(0,.098,0,.268,.098,.347,0x59626a,ang);
       k.oval(0,.148,0,.247,.069,.336,china,ang);k.oval(0,.215,0,.166,.086,.238,0xb1a587,ang);
     }else if(id==='roll'){
       k.shape(new T.CylinderGeometry(.164,.147,1.107,16).rotateX(Math.PI/2),0,.105,0,caramel);
       for(let j=-2;j<=2;j++){
        k.shape(new T.TorusGeometry(.159,.014,6,26),0,.104,j*.191,0x883720);
        k.oval(.028,.263,j*.18,.069,.014,.031,0xffc071,.74);
       }
       k.oval(0,.102,.545,.138,.137,.025,0xf5c277);
       for(let j=0;j<7;j++)k.oval(.083*Math.cos(j),.109+.083*Math.sin(j),.571,.022,.019,.012,j%2?green:caramel,j,8);
     }else if(id==='duck'){
       for(let j=-1;j<=1;j++){
         k.oval(.036*j,.102,j*.377,.199,.139,.206,j?caramel:0x983112);
         k.box(0,.246,j*.375,.119,.024,.219,gold,.011,j*.45);
       }
     }else if(id==='ice'){
       for(let j=-1;j<=1;j++){k.wheel(0,.076,j*.372,.178,.165,0xb4ded6,.164);k.oval(0,.166,j*.372,.107,.018,.071,0xc5947a)}
     }
   });
   const garnish=make(piece,k=>{
     if(cone)k.sesame(0,i===0?.343:.279,0,.176,19);
     else if(id==='noodle'||id==='soup'){
       if(id==='noodle'){
         k.ring(0,.225,0,.104,.053,0xff683e,5.26,a);k.leaves(-.128,.226,.101,.168,4);
       }
       for(let j=0;j<6;j++)k.ring(.204*Math.cos(j),.207,.207*Math.sin(j),.038,.013,o.spicy&&j%2?scarlet:green);
     }else if(id==='oyster'||id==='pancake'){
       for(let j=0;j<16;j++){
        const t=a+.174+1.713*j/16,r=.209+.509*((j*7)%11)/11;
        k.oval(r*Math.sin(t),.176,r*Math.cos(t),.041,.014,.018,id==='oyster'?green:caramel,t,7);
       }
     }else if(id==='tea'){
       for(let j=0;j<(o.half?2:4);j++)k.box(.137*Math.cos(j),.202,.139*Math.sin(j),.116,.108,.115,white,.019,j);
     }else if(id==='jelly'||id==='fruit'||id==='juice'){
       for(let j=0;j<8;j++)k.box(.167*Math.sin(j),.255,.168*Math.cos(j),.159,.109,.152,id==='juice'?0xffb41e:[0x899e3e,0xfa6349,gold,0xee9a5f][j%4],.028,j);
     }else{
       const sy=id==='skewer'?.141:id==='peanut'?.165:id==='ice'?.193:.276;
       k.sesame(0,sy,0,.128,o.half?8:17);
       if(!cold)for(let j=-1;j<=1;j++)k.ring(.088,sy,j*.297,.034,.012,o.spicy?scarlet:green);
     }
   });
   parts.push({piece,origin});toppings.push(garnish);
 }
 const blanch=id==='noodle'||id==='soup';
 const boil=[];
 if(blanch)for(let i=0;i<16;i++){
   const bubble=new T.Mesh(new T.SphereGeometry(.036,8,6),new T.MeshBasicMaterial({color:0xfff5d6,transparent:true,opacity:.72}));
   left.add(bubble);boil.push(bubble)
 }
 const tools={};
 for(const kind of ['spoon','spatula','ladle','knife','scoop','chop','basket']){
  tools[kind]=make(scene,k=>{
    if(kind==='chop'){
      for(const s of [-1,1]){
       k.line([[.035*s,0,0],[.091*s,.246,.659],[.113*s,.44,1.239]],.028,0x50251b);
       k.line([[.089*s,.251,.655],[.1*s,.302,.891],[.111*s,.451,1.243]],.034,scarlet);
      }
      return;
    }
    k.line([[0,0,0],[.044,.192,.622],[.108,.476,1.217]],.037,steel);
    k.line([[.066,.302,.87],[.086,.383,1.062],[.109,.486,1.22]],.071,jade);
    if(kind==='basket'){
      k.ring(0,0,0,.415,.019,steel);
      for(let s=-6;s<=6;s++){
        const x=s*.059,z=Math.sqrt(.417**2-x*x);
        k.line([[x,0,-z],[x,-.057,0],[x,0,z]],.008,steel);
        k.line([[-z,0,x],[0,-.057,x],[z,0,x]],.008,steel);
      }
    }else if(kind==='spatula'||kind==='knife'){
      k.box(0,0,0,kind==='knife'?.037:.489,kind==='knife'?.341:.032,.648,steel,.016);
      if(kind==='spatula')for(let j=-1;j<=1;j++)k.box(j*.086,.019,0,.031,.006,.316,ink);
    }else if(kind==='ladle'){
      k.oval(0,0,0,.231,.124,.227,steel);k.oval(0,.09,0,.188,.054,.18,color);
    }else if(kind==='scoop'){
      k.shape(new T.SphereGeometry(.351,25,14,0,tau,0,Math.PI/2).rotateX(Math.PI),0,0,0,steel);
      k.ring(0,0,0,.352,.022,china);
    }else k.oval(0,0,0,.163,.045,.269,steel);
  });
  tools[kind].rotation.y=.85;
 }
 const stream=make(scene,k=>k.wheel(0,0,0,.033,1,color,.053));
 const straw=milk?make(content,k=>k.line([[-.241,1.082,.097],[-.321,1.634,.061],[-.537,1.713,.055]],.045,jade)):null;
 const marker=new T.Mesh(new T.TorusGeometry(1,.014,5,70).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffde67,transparent:true,opacity:.81}));
 center.add(marker);
 const steam=[];
 if(!cold){
   const cv=document.createElement('canvas');cv.width=cv.height=72;
   const k=cv.getContext('2d'),grad=k.createRadialGradient(36,36,0,36,36,36);
   grad.addColorStop(0,'#fff9ef');grad.addColorStop(1,'#fff0');k.fillStyle=grad;k.fillRect(0,0,72,72);
   const map=new T.CanvasTexture(cv);
   for(let i=0;i<7;i++){
     const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));center.add(sprite);steam.push(sprite)
   }
 }
 let width=0,heightPx=0,portrait;
 function resize(){
  if(width===innerWidth&&heightPx===innerHeight)return;
  width=innerWidth;heightPx=innerHeight;const aspect=width/heightPx;
  portrait=aspect<1.13;
  const span=portrait?Math.max(5.8,aspect*5.81):Math.max(6.56,aspect*4.23);
  camera.left=-span/2;camera.right=span/2;camera.top=span/aspect/2;camera.bottom=-camera.top;
  camera.position.set(0,cone?6.38:7.9,cone?8.16:6.97);
  camera.lookAt(0,cone?.832:.361,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  left.position.set(portrait?-1.976:-2.082,.066,.054);right.position.set(-left.position.x,.066,.054);
  center.position.y=.074;
 }
 const toScreen=vec=>{const q=vec.clone().project(camera);return {x:(q.x+1)*width*.5,y:(1-q.y)*heightPx*.5}};
 function tick(m){
   resize();
   const step=m.index,p=m.move?m.travel:0,q=p*p*(3-2*p),lift=Math.sin(p*Math.PI),time=m.time;
   const plating=step<2?0:step===2?q:1,cooked=step===1?q:step>1?1:0,served=step>=3;
   const bite=step-3,part=parts[bite],taste=m.move&&served;
   const transfer=step===0?1-q:0;
   boil.forEach((dot,j)=>{
     const u=(time*.89+j*.251)%1,rad=j%2?.49:.161,ang=j*2.411;
     dot.position.set(rad*Math.cos(ang),.532+u*.091,rad*Math.sin(ang));dot.scale.setScalar(Math.sin(u*Math.PI)*1.26);
   });
   marker.visible=!m.move&&!m.done;
   marker.position.y=pan?.191:cone?1.18:milk?1.118:.658;
   marker.scale.setScalar((cone?.506:pan?1.017:milk?.57:.889)+.022*Math.sin(time*4));
   m.target=toScreen(marker.getWorldPosition(V()));
   plate.visible=pan&&plating>.068;plate.position.x=1.57*(1-plating);
   vessel.visible=!pan||plating<.964;
   vessel.position.x=pan?-1.642*plating:0;
   if(pan)vessel.scale.setScalar(1-plating*.551);
   if(cone){
     content.position.set(.305*Math.sin(plating*Math.PI),plating*.264,plating*.444);
     content.rotation.z=-plating*.137;
     if(bite===2&&taste){content.position.y+=q;content.position.z+=1.97*q;content.scale.setScalar(1-q*.906)}
   }
   content.visible=!m.done;
   if(broth){
     const level=milk?cooked:plating;
     broth.visible=level>0&&!m.done;
     broth.position.y=(milk?.759:.284)+level*(milk?.324:.25)-Math.max(0,bite+q)*.078;
     broth.scale.setScalar(1-.097*Math.max(0,bite+q));
   }
   if(straw){
     straw.visible=plating>.58&&!m.done;
     const u=taste?lift:0;vessel.position.z=u*.364;content.position.z=u*.364;
     vessel.position.y=u*.259;content.position.y=u*.259;
   }
   const flip=pan&&!['ice','duck','sea'].includes(id)&&step===1&&!!m.move;
   for(let i=0;i<3;i++){
     const {piece,origin}=parts[i];
     piece.visible=step<=3||i>=bite;piece.position.copy(origin);
     const entering=cone?(i===0?1-cooked:transfer):transfer;
     piece.position.x-=entering*(2.046+origin.x*.537);
     if(milk)piece.position.y-=Math.max(0,bite+q)*.073;
     piece.position.y+=(cone?(.741-origin.y)*entering:.138*entering)+Math.sin(entering*Math.PI)*(cone?1.2:.553);
     if(pan)piece.position.y+=plating*.05+(step===2?lift*.4:0);
     if(flip){piece.position.y+=lift*.662;piece.rotation.x=tau*q;}else piece.rotation.x=0;
     const curtain=cone||pan?plating:cooked;
     toppings[i].visible=curtain>.05;toppings[i].scale.setScalar(curtain);
     toppings[i].position.y=(1-curtain)*.436;
     const b=taste&&i===bite?q:0;
     if(b>0){piece.position.y+=b*(milk?.13:1.27);piece.position.z+=b*(milk?0:cone?1.25:2.358);piece.position.x*=1-b;}
     piece.scale.setScalar((cone?1:1-.42*entering)*(1-.916*b));
   }
   for(const m of Object.values(tools))m.visible=false;
   stream.visible=false;
   if(m.move){
     const pouring=milk&&step===1||mode==='broth'&&step===2;
     const tool=tools[blanch&&step===0?'basket':served?(pan?'chop':'spoon'):cone?'scoop':pan?step===2&&['roll','oyster','pancake','ice'].includes(id)?'knife':'spatula':pouring?'ladle':'spoon'];
     tool.visible=!(cone&&step>=2||milk&&served);
     tool.position.set(0,.558,0);tool.rotation.z=0;
     if(served&&part){tool.position.copy(part.piece.position);tool.position.y+=.133}
     else if(cone){tool.position.copy(parts[step===0?1:0].piece.position);tool.position.y-=.046;tool.rotation.z=q*1.19}
     else if(pouring){
       const y=milk?1.09:.639;
       tool.position.set(.267*Math.cos(tau*p),y+.563,-.218+.237*Math.sin(tau*p));
       tool.rotation.z=-lift*.71;
       stream.position.copy(tool.position);stream.position.y-=.302;stream.scale.y=lift*.671;stream.visible=true;
     }else if(step===0){tool.position.set(-2.042*transfer,(blanch?.502:.337)+.555*lift,0)}
     else if(pan){
       tool.position.set(step===2?.371*Math.sin(tau*p*2):.185,.264+(flip?.597*lift:.127*Math.sin(tau*p*2)),.065);
       tool.rotation.z=flip?-lift:0;
     }else tool.position.set(.422*Math.cos(tau*p),milk?1.24:.724,.397*Math.sin(tau*p));
   }
   for(let j=0;j<steam.length;j++){
     const cloud=steam[j],t=(time*.631+j*.149)%1;
     cloud.position.set(.531*Math.cos(1.894*j)+.183*t,height+.207+t*.827,.304*Math.sin(j*1.63));
     if(blanch&&j%2){cloud.position.x-=2.085;cloud.position.y+=.107}
     cloud.scale.set(.273+.276*t,.439+.353*t,1);
     cloud.material.opacity=(m.done?0:.201)*Math.sin(Math.PI*t);
   }
 }
 function dispose(){
    const resources=new Set();
    scene.traverse(m=>{
     if(m.isMesh)resources.add(m.geometry);
     if(m.material){resources.add(m.material);if(m.material.map)resources.add(m.material.map)}
    });
    resources.forEach(r=>r.dispose());
 }
 return {tick,dispose,render:r=>r.render(scene,camera)};
}

// 每次下单持有自己的结算回调，付款前离席不核销。用券订单不会在券消失时自动改收现金。
export function iceCheckout(game,ice,buy){
 let receipt;
 return ()=>{
   if(receipt)return receipt;
   const free=ice.p===0;
   if(free&&!(game?.countItem?.('冰淇淋券')>0))return {ok:false,msg:'冰淇淋券已用完'};
   const r=buy(ice);
   if(r.ok){
     receipt=r;
     if(free)game.useItem('冰淇淋券');
   }
   return r;
 };
}

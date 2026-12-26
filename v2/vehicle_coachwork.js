// 玩家车在车库、驾驶、竞速和车梯共用同一份外形。沿原模型局部坐标建曲面，+Z 车头。
// 图样参照 Aventador LP 700-4、Mercedes-Maybach S 级 Z223。保留原车门及驾驶舱节点。
import * as T from 'three';
import {illustrated} from './vehicle_ink.js?v=1012';

const TAU=Math.PI*2;
const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const shift=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
const ink='#080d17',steel='#6a7988',silver='#e3ebef',amber='#ffc86c',smoke='#222f41',red='#9b151b';
const paint='c_body',head='c_headlight',tail='c_taillight';

// 分材质积累三角形，细条、镀铬面和格栅不单独增加绘制。轮辐和轮圈一体，随原车轮转动。
function surfaces(){
  const bins=new Map(),colors=new Map();
  function tri(color,a,b,c){
    const type=color.startsWith('#')?'c_black':color;
    if(!bins.has(type))bins.set(type,{position:[],tint:[]});
    const bin=bins.get(type);
    bin.position.push(...a,...b,...c);
    if(type==='c_black'){
      if(!colors.has(color))colors.set(color,new T.Color(color).toArray());
      const v=colors.get(color);
      bin.tint.push(...v,...v,...v);
    }
  }
  function face(col,poly){
    for(let i=2;i<poly.length;i++)tri(col,poly[0],poly[i-1],poly[i]);
  }
  function strip(col,a,b,loop=false){
    for(let j=0;j<a.length-(loop?0:1);j++){
      const k=(j+1)%a.length;
      tri(col,a[j],a[k],b[k]);tri(col,b[k],b[j],a[j]);
    }
  }
  function line(col,path,w,axis=1){
    const row=dx=>path.map(p=>p.map((v,i)=>i===axis?v+dx:v));
    strip(col,row(-w/2),row(w/2));
  }
  function pipe(col,path,r=.008,n=5){
    for(let i=1;i<path.length;i++){
      const from=new T.Vector3(...path[i-1]),to=new T.Vector3(...path[i]);
      const d=to.clone().sub(from).normalize(),u=new T.Vector3(0,1,0);
      if(Math.abs(d.y)>.95)u.set(1,0,0);
      u.cross(d).normalize();const v=d.clone().cross(u);
      const ring=p=>range(n,j=>p.clone().addScaledVector(u,r*Math.cos(TAU*j/n)).addScaledVector(v,r*Math.sin(TAU*j/n)).toArray());
      strip(col,ring(from),ring(to),true);
    }
  }
  function geometry(type){
    const {position,tint}=bins.get(type),g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(position,3));
    if(tint.length)g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
    g.computeVertexNormals();return g;
  }
  function install(group,mats){
    for(const type of bins.keys()){
      const mat=type==='c_black'?new T.MeshStandardMaterial({roughness:.34,metalness:.26,vertexColors:true}):mats[type].clone();
      mat.name=type;mat.side=T.DoubleSide;mat.userData.toy=true;
      if(type===paint)mat.map=null;
      const mesh=new T.Mesh(geometry(type),mat);
      mesh.name='原厂型面 · '+type;group.add(mesh);
    }
  }
  return {face,strip,line,pipe,geometry,install};
}

function forgedRim(o,sport,blades=5){
  const q=surfaces(),g=o.geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  const {min,max}=g.boundingBox,r=max.y,sign=Math.sign(max.x+min.x),x=sign>0?max.x:min.x;
  const pt=(a,t,d=0)=>[x+sign*d,t*r*Math.cos(a),t*r*Math.sin(a)];
  const ring=(t,d)=>range(40,j=>pt(TAU*j/40,t,d));
  const bevel=(c,t,d,u,e)=>q.strip(c,ring(t,d),ring(u,e),true);
  bevel(ink,.96,-.072,.97,-.012);bevel(steel,.97,-.012,1,.004);
  bevel(silver,1,.004,.961,.008);bevel(steel,.961,.008,.917,.001);
  bevel(ink,.917,.001,.902,-.017);
  if(sport){
    // 五组分叉锻造轮辐，保留刹车盘和卡钳的可见间隙。
    for(let i=0;i<blades;i++)for(const s of [-1,1]){
      const a=i*TAU/blades,b=s*5/blades;
      const bar=(off,d)=>[pt(a+b*(.13+off*.133),.18,d-.003),pt(a+b*(.125+off*.072),.52,d+.009),pt(a+b*(.355+off*.049),.955,d+.001)];
      q.strip(ink,bar(-1,-.026),bar(-1,0));q.strip(ink,bar(1,-.026),bar(1,0));
      q.strip(steel,bar(-1,0),bar(.54,.007));q.strip(silver,bar(.54,.007),bar(1,0));
    }
  }else{
    // 抛光大饼轮毂，二十个通风槽与内凹轮心。
    bevel(silver,.914,0,.845,.005);bevel(ink,.845,.005,.64,.006);
    bevel(steel,.64,.006,.579,.011);bevel(silver,.579,.011,.26,.014);
    for(let i=0;i<20;i++){
      const a=i*TAU/20;
      q.face(silver,[pt(a-.045,.63,.009),pt(a+.043,.63,.009),pt(a+.081,.857,.009),pt(a-.006,.857,.009)]);
    }
  }
  bevel(steel,.266,.009,.22,.021);bevel(ink,.22,.021,.125,.022);
  bevel(sport?amber:silver,.125,.022,.095,.024);
  q.face(ink,ring(.095,.024));
  for(let i=0;i<5;i++)q.face(silver,range(6,k=>shift(pt(i*TAU/5,.176,.024),0,.006*Math.cos(k*TAU/6),.006*Math.sin(k*TAU/6))));
  o.geometry=q.geometry('c_black');
  o.material.vertexColors=true;o.material.color.set(0xffffff);o.material.side=T.DoubleSide;
  o.material.map=null;o.material.needsUpdate=true;
}

// 原厂固定尾翼与旧款装饰件共用黑色网格。只截取翼面、端板和支架，避免改动缓存模型。
function keepFactoryWing(o) {
  const g=o.geometry,p=g.getAttribute('position'),indices=g.index?.array,selected=[];
  const inWing=i=>{
    const x=Math.abs(p.getX(i)),y=p.getY(i),z=-p.getZ(i);
    return z>1.90&&z<2.24&&(y>.89||(x>.479&&x<.521&&z>2&&z<2.12&&y>.78));
  };
  for(let i=0;i<(indices?.length??p.count);i+=3){
    const a=indices?.[i]??i,b=indices?.[i+1]??(i+1),c=indices?.[i+2]??(i+2);
    if(inWing(a)&&inWing(b)&&inWing(c))selected.push(a,b,c);
  }
  if(!selected.length)return false;
  const wing=g.clone();wing.setIndex(selected);o.geometry=wing;o.name='factory_wing';
  return true;
}
function adapt(m,sport){
  const root=m.group,scene=root.children[0],mats={},drop=[];
  root.traverse(o=>{
    if(!o.isMesh)return;
    const n=o.material.name;
    mats[n]??=o.material;
    if(n==='c_rim')forgedRim(o,sport);
    if(sport){
      // 旧饰件叠在笼子外表，拆掉独立件。笼子本身的尾灯面保留作为灯底，避免开洞。
      if(o.name==='body__c_black'&&keepFactoryWing(o))return;
      if(/^body__c_(black|grille|taillight|headlight|lamphouse|trim2?)$/.test(o.name))drop.push(o);
      else if(n==='c_taillight'||n==='c_tailframe')o.material=mats.c_black;
      if(n===paint)o.material.side=T.DoubleSide;
    }else if(/^body__c_(lightbar|headlight|taillight|grille|chrome|trim2)$/.test(o.name))drop.push(o);
  });
  for(const o of drop)o.removeFromParent();
  // 轴距增加的 18.6 厘米全部留给后排。轮弧、座椅和车门枢轴一起平移，不把轮胎拉成椭圆。
  if(!sport){
    scene.updateWorldMatrix(true,true);
    for(const o of scene.children){
      if(/^wheel-/.test(o.name)){o.position.z+=Math.sign(o.position.z)*.093;continue}
      if(!o.children.length&&!o.isMesh){o.position.z+=.093;continue}
      const delta=.093;
      o.traverse(mesh=>{
        if(!mesh.isMesh)return;
        const g=mesh.geometry=mesh.geometry.clone(),p=g.attributes.position;
        const a=mesh.matrixWorld,b=a.clone().invert(),v=new T.Vector3();
        for(let i=0;i<p.count;i++){
          v.fromBufferAttribute(p,i).applyMatrix4(a);
          v.z+=.093-.186*T.MathUtils.clamp((-v.z-.61)/.76,0,1)-delta;
          v.applyMatrix4(b);p.setXYZ(i,v.x,v.y,v.z);
        }
        g.computeBoundingBox();g.computeBoundingSphere();
      });
      o.position.z+=delta;
    }
    for(const mat of [mats.c_body,mats.c_roof]){mat.color.set('#192c46');mat.map=null;}
    m.bicolour=true;
  }
  return mats;
}

export function coachwork(m,c){
  if(c.glb==='car_gulf_gt'&&m.src==='cars:car_gulf_gt'){
    // 专用曲面车身已包含轮圈、中网、前铲与四出排气，保留原件避免重复套件。
    m.axleSpan=2.71;
    m.plateMounts=[false,[.45,-2.241]]; // 贯通进气口，银湾 GT 仅保留后牌。
    m.exhaust={x:.135,y:.226,z:-2.305};
    return;
  }
  const sport=c.id==='lambo';
  if(!illustrated||m.src!=='cars:'+c.glb||new URLSearchParams(location.search).has('oldcars'))return;
  if(!c.moto&&!sport&&c.id!=='benz_s'&&!new URLSearchParams(location.search).has('oldtouring')){
    const blades=/sport|hothatch|convert|wedge/.test(c.id)?5:/taxi|wagon|sedan|ev/.test(c.id)?8:/exec|mpv/.test(c.id)?10:6;
    const mats={};
    m.group.traverse(o=>{
      if(!o.isMesh||!o.material)return;
      const n=o.material.name;
      if(n==='c_rim'){
        const g=o.geometry;g.computeBoundingBox();
        if(g.boundingBox.max.y>.13&&Math.abs(g.boundingBox.min.x+g.boundingBox.max.x)>.01)forgedRim(o,true,blades);
      }
      if(c.id==='sport'&&n==='c_grille')o.visible=false;
      mats[n]??=o.material;
    });
    if(c.id==='sport'&&mats[paint]){const q=surfaces();coastGt(q);q.install(m.group,mats);}
  }
  if(!sport&&c.id!=='benz_s'&&c.id!=='mint')return;
  if(c.id==='mint'){mintLights(m);return}
  const mats=adapt(m,sport),q=surfaces();
  if(sport)aventador(q);else maybach(q);
  q.install(m.group,mats);
  m.axleSpan=sport?2.70:3.396;
  m.plateMounts=sport?[[.29,2.396],[.429,-2.386]]:[[.458,2.772],[.687,-2.744]];
  m.exhaust=sport?{x:.09,y:.217,z:-2.39}:{x:.61,y:.30,z:-2.68};
}


// 鹭岛 GT 车头进气双层网格、引擎散热片、前轮导流口、侧裙、车尾扩散器与四出尾喉。
// 接口固定于原车车架，保留双车门可动范围、升降玻璃和用户装配的尾翼。
function coastGt({face,strip,line,pipe}){
  const bow=[[0,2.236],[.32,2.196],[.56,2.126],[.78,2.015],[.861,1.824],[.878,1.704]];
  for(const s of [-1,1]){
    const hull=(h,d=0)=>bow.map(([x,z])=>[s*x,h,z+d]);
    strip(ink,hull(.205),hull(.246));strip(smoke,hull(.246),hull(.268,-.082));
    strip(paint,hull(.268,-.082),hull(.326,-.13));line(steel,hull(.242,.002),.005);
    // 沿车鼻弧度排列格栅
    const grille=(x,y,d=0)=>[s*x,y,2.217-.375*x*x+d];
    const row=(y,l,r,d=0)=>range(9,i=>grille(l+(r-l)*i/8,y,d));
    strip(ink,row(.256,0,.552),row(.52,0,.463));pipe(smoke,row(.519,0,.463,.003),.009);
    for(let j=0;j<5;j++)line(smoke,row(.27+j*.048,0,.54-j*.016,.002),.011);
    for(let j=0;j<16;j++)pipe('#364451',[grille(.034*j,.268,.004),grille(.029*j,.514,.004)],.003,3);
    const duct=[[.563,.274,2.108],[.773,.288,1.979],[.821,.485,1.875],[.676,.516,2.026],[.532,.461,2.117]].map(([x,y,z])=>[x*s,y,z]);
    face(ink,duct);pipe(smoke,[...duct,duct[0]],.012);
    for(let i=1;i<=3;i++){
      const a=mix(duct[0],duct[4],i/4),b=mix(duct[1],duct[2],i/4);
      line(steel,[shift(a,0,0,.014),shift(b,0,0,.04)],.009);
    }
    const lower=[[.90,.222,.96],[.919,.195,.32],[.926,.188,-.445],[.933,.202,-.87],[.919,.292,-.99]].map(([x,y,z])=>[s*x,y,z]);
    const upper=lower.map((p,i)=>[s*.89,.314+Math.max(i-2,0)*.031,p[2]]);
    strip(smoke,lower,upper);strip(ink,lower,lower.map(p=>shift(p,0,-.023,0)));
    strip(paint,upper,upper.map(p=>shift(p,-s*.087,.043,0)));
    line(silver,lower.map(p=>shift(p,.002*s,.004,0)),.008);
    const gill=[[.913,.7,.904],[.918,.693,.604],[.916,.613,.659],[.918,.38,.871],[.913,.401,.922]].map(([x,y,z])=>[s*x,y,z]);
    face(ink,gill);pipe(smoke,[...gill,gill[0]],.011);line(steel,[gill[1],gill[0]],.008);
    for(let i=0;i<4;i++)pipe(steel,[[s*.923,.667-i*.066,.686+i*.051],[s*.924,.667-i*.066,.889]],.006);
    const diffuser=(y,d)=>[[0,y,-2.19+d],[.49*s,y,-2.13+d],[.738*s,y,-2.036+d]];
    strip(ink,diffuser(.207,0),diffuser(.36,-.01));strip(smoke,diffuser(.207,0),diffuser(.162,.116));
    line(steel,diffuser(.354,-.013),.01);
    for(let i=0;i<3;i++){
      const x=.071+i*.126;
      face(ink,[[s*x,.212,-2.201+x*.13],[s*x,.13,-2.172+x*.13],[s*x,.162,-1.943],[s*x,.223,-1.939]]);
    }
    for(const t of [.459,.604]){
      const lip=(r,d)=>range(24,i=>[s*(t+Math.cos(i*TAU/24)*r*1.21),.263+Math.sin(i*TAU/24)*r,-2.21+t*.099+d]);
      strip(steel,lip(.055,.115),lip(.051,0),true);strip(silver,lip(.051,0),lip(.044,0),true);face(ink,lip(.044,.001));
    }
  }
  const vent=(t,d=0)=>[-1,1].map(s=>[s*(.22+.056*t),.817-.059*t+d,1.45+.317*t]);
  strip(ink,vent(0),vent(1));strip(smoke,vent(0),vent(0,-.058));strip(ink,vent(1),vent(1,-.05));
  for(const s of [0,1])strip(smoke,[vent(0)[s],vent(1)[s]],[vent(0,-.05)[s],vent(1,-.05)[s]]);
  for(let i=0;i<5;i++)strip(smoke,vent(i/5+.02,.01),vent(i/5+.11,.002));
}

function aventador({strip,face,pipe,line}){
  // 低位双层前铲、一体式后扩散器和中置六边形尾喉。
  const xz=[[-.93,2.053],[-.86,2.253],[-.37,2.369],[0,2.39],[.37,2.369],[.86,2.253],[.93,2.053]];
  const edge=(y,d=0)=>xz.map(([x,z])=>[x,y,z+d]);
  strip(smoke,edge(.107),edge(.145));strip(ink,edge(.145),edge(.165,-.31));
  strip(paint,edge(.165,-.021),edge(.185,-.025));
  strip(ink,edge(.165,-.021),edge(.156,-.24));
  const lip=[[-.34,.384,2.353],[0,.396,2.382],[.34,.384,2.353]];
  strip(paint,lip,[[-.44,.462,2.12],[0,.473,2.12],[.44,.462,2.12]]);
  strip(paint,lip,lip.map(([x,y,z])=>[x*.86,.191,z-.015]));
  face(ink,[[-.236,.208,2.389],[.236,.208,2.389],[.236,.372,2.389],[-.236,.372,2.389]]);
  face(amber,[[-.046,.444,2.262],[.046,.444,2.262],[.04,.424,2.312],[0,.411,2.344],[-.04,.424,2.312]]);
  const diffuser=[[-.85,-2.23],[-.42,-2.357],[0,-2.38],[.42,-2.357],[.85,-2.23]];
  const deck=(h,offset=0)=>diffuser.map(([x,z])=>[x,h,z+offset]);
  strip(ink,deck(.124),deck(.334));strip(steel,deck(.122),deck(.141));
  strip(smoke,deck(.124),deck(.091,.47));
  strip(ink,deck(.332),deck(.512));strip(smoke,deck(.509),deck(.552,.076));
  const throat=[[-.223,.196],[-.268,.272],[-.209,.318],[.209,.318],[.268,.272],[.223,.196]];
  const ring=(factor,z)=>throat.map(([x,y])=>[x*factor,.257+(y-.257)*factor,z]);
  strip(steel,ring(1.1,-2.369),ring(1,-2.407),true);
  strip(silver,ring(1,-2.407),ring(.881,-2.405),true);
  face(ink,ring(.881,-2.401));
  line(steel,[[-.023,.205,-2.406],[.023,.305,-2.406]],.012,0);
  // 收敛式百叶贴合斜后窗。宽度从上到下逐步放大。
  for(let i=0;i<5;i++){
    const z=-.85-i*.171,h=1.114+.217*(z+.85),w=.431+i*.017;
    strip(smoke,[[-w,h,z],[w,h,z]],[[-w,h-.017,z-.13],[w,h-.017,z-.13]]);
    line(steel,[[-w,h-.015,z-.131],[w,h-.015,z-.131]],.008);
  }
  for(const s of [-1,1]){
    const points=list=>list.map(([x,y,z])=>[s*x,y,z]);
    const sill=points([[.948,.216,.935],[.979,.212,-.277],[1.006,.318,-.958]]);
    strip(ink,sill,sill.map(([x,,z])=>[x,.131,z]));
    strip(steel,sill.map(([x,,z])=>[x,.132,z]),sill.map(([x,,z])=>[x+s*.01,.15,z]));
    strip(smoke,[sill[0],sill[2]],points([[.92,.184,.935],[.973,.241,-.956]]));
    strip(smoke,sill.map(([x,,z])=>[x,.149,z]),sill.map(([x,,z])=>[x*.91,.162,z]));
    // 把后翼子板前的散热百叶换成凹入式梯形进气口。
    const vent=points([[.98,.647,-.604],[1.006,.72,-.991],[1.033,.369,-.998],[.994,.249,-.612]]);
    face(ink,vent);
    strip(smoke,vent,points([[.962,.67,-.596],[.99,.767,-1.03],[1.018,.34,-1.02],[.969,.21,-.584]]),true);
    strip(paint,[vent[1],vent[2],vent[3]],points([[1.015,.741,-1.057],[1.033,.321,-1.038],[.997,.212,-.61]]));
    for(let i=0;i<4;i++)line(smoke,points([[.99,.565-i*.068,-.626],[1.028,.657-i*.074,-.988]]),.019);
    line(steel,points([[.99,.596,-.626],[1.028,.43,-.988]]),.012);
    strip(ink,points([[.771,.862,-.85],[.755,.906,-1.121],[.77,.894,-1.428]]),points([[.829,.838,-.889],[.874,.862,-1.102],[.844,.871,-1.312]]));
    // 轮眉上沿的折面压住原模型的缺口，形成楔形引擎盖两条脊线。
    const brow=points([[.605,.723,.932],[.631,.734,1.172],[.651,.736,1.339],[.667,.689,1.54],[.646,.613,1.742],[.562,.517,1.959],[.44,.474,2.113],[.34,.384,2.353]]);
    strip(paint,brow,points([[.42,.706,.941],[.45,.649,1.17],[.49,.619,1.339],[.5,.581,1.54],[.5,.539,1.74],[.51,.503,1.959],[.39,.469,2.118],[.323,.382,2.352]]));
    strip(paint,brow,points([[.72,.753,.93],[.749,.79,1.17],[.783,.778,1.339],[.742,.713,1.54],[.73,.635,1.74],[.662,.526,1.959],[.556,.472,2.115],[.39,.379,2.332]]));
    line(smoke,points([[.413,.712,.941],[.441,.657,1.17],[.476,.628,1.34],[.481,.59,1.54],[.464,.55,1.74],[.406,.509,1.96],[.304,.476,2.12],[.205,.438,2.239]]),.006,0);
    // 灯面按翼子板曲率逐截面铺开，Y 形灯芯和投射灯在外侧。
    const lensL=points([[.462,.451,2.184],[.519,.504,2.025],[.589,.587,1.835],[.662,.682,1.625]]);
    const lensR=points([[.67,.437,2.176],[.791,.529,2.025],[.862,.61,1.835],[.851,.703,1.625]]);
    strip(ink,lensL,lensR);
    const led=(k,t)=>shift(mix(lensL[k],lensR[k],t),0,.008,.004);
    strip(head,[led(0,.22),led(1,.49),led(2,.35),led(3,.16)],[led(0,.354),led(1,.61),led(2,.46),led(3,.31)]);
    strip(head,[led(1,.52),led(2,.758),led(3,.792)],[led(1,.643),led(2,.87),led(3,.926)]);
    const beam=range(16,i=>{const a=i*TAU/16;return shift(led(2,.587),.033*Math.cos(a),.015*Math.sin(a)+.007,-.041*Math.sin(a))});
    face(head,beam);pipe(steel,[...beam,beam[0]],.006);
    // 双侧大型进气腔与内凹斜叶片。
    const air=points([[.344,.384,2.369],[.743,.412,2.269],[.862,.355,2.188],[.84,.186,2.258],[.489,.179,2.341]]);
    const inner=air.map(p=>shift(mix(p,[s*.63,.29,2.22],.175),0,0,-.009));
    strip(ink,[inner[0],inner[1],inner[2]],[inner[4],inner[3],inner[3]]);strip(smoke,air,inner,true);
    strip(paint,air,points([[.296,.409,2.321],[.76,.434,2.201],[.904,.36,2.06],[.885,.164,2.188],[.463,.163,2.321]]),true);
    for(let i=0;i<3;i++)line(steel,points([[.483+i*.028,.331-i*.047,2.332],[.795,.348-i*.047,2.271]]),.009);
    // 尾灯每侧三枚 Y，下面是散热栅与扩散器。
    const arc=x=>-2.355+.117*x*x+.14*x**6;
    const panel=(x,y,offset=0)=>[s*x,y,arc(x)-offset];
    const xs=range(13,i=>.315+i*.049);
    strip(ink,xs.map(x=>panel(x,.691)),xs.map(x=>panel(x,.519)));
    strip(paint,xs.map(x=>panel(x,.691)),xs.map(x=>panel(x,.742,-.094)));
    for(let i=0;i<3;i++){
      const x=.355+i*.167,p=(t,y)=>panel(x+t,y,.009),h=.596+.018*i;
      pipe(tail,[p(0,h),p(.067,h),p(.144,h+.048)],.013);
      pipe(tail,[p(.067,h),p(.144,h-.046)],.012);
    }
    for(let i=0;i<4;i++)line(smoke,xs.map(x=>panel(x,.369+i*.039,.025)),.013);
    for(const x of [.328,.47,.633,.786])face(ink,points([[x,.096,-2.397+x*.084],[x,.277,-2.382+x*.096],[x,.175,-1.933],[x,.082,-2.019]]));
    // 量产车的小鸭尾沿后盖上沿收口。
    strip(paint,points([[0,.848,-2.122],[.59,.833,-2.115],[.879,.776,-1.989]]),points([[0,.831,-2.299],[.59,.828,-2.253],[.875,.761,-2.093]]));
    line(ink,points([[0,.816,-2.296],[.59,.811,-2.259],[.875,.745,-2.094]]),.021);
  }
}

function maybach({strip,pipe,face,line}){
  // 格栅、车灯和保险杠沿同一条弧线，端部包进翼子板。
  const front=(x,y,h=0)=>[x,y,2.762-.155*x*x-.202*x**4-.37*x**8+h];
  const back=(x,y,h=0)=>[x,y,-2.724+.076*x*x+.172*x**4+.25*x**8-h];
  const star=(y,z)=>{
    const p=i=>[.046*Math.sin(i),y+.046*Math.cos(i),z];
    pipe(silver,range(23,i=>p(TAU*i/22)),.0035);
    for(let i=0;i<3;i++)pipe(silver,[[0,y,z+.002],p(TAU*i/3)],.005);
  };
  // 中央镀铬筋和引擎盖立标。
  pipe(silver,[[0,1.006,.904],[0,.985,1.352],[0,.954,2.018],[0,.905,2.338],[0,.854,2.54],[0,.854,2.737]],.009);
  pipe(steel,[[0,.836,2.565],[0,.912,2.565]],.014);
  star(.953,2.565);star(.915,-2.732);
  const mid=range(19,i=>(i-9)*.05);
  const rail=(y,w=1,h=0)=>mid.map(x=>front(x*w,y,h));
  strip(ink,rail(.419,.917,-.009),rail(.862,1,-.009));
  strip(steel,rail(.864),rail(.864,1,-.11));
  line(silver,rail(.859,1,.008),.025);
  line(silver,rail(.414,.91,.004),.018);
  for(let i=-11;i<=11;i++){
    const x=i*.038;
    const blade=t=>[front(x*.925+t,.424),front(x*.988+t,.627,.009),front(x+t,.844)];
    strip(silver,blade(-.005),blade(.004));strip(steel,blade(.004),blade(.012).map(p=>shift(p,0,0,-.009)));
  }
  line(silver,mid.map(x=>back(x*.82,.854,.006)),.016);
  line(steel,mid.map(x=>back(x*.78,.849,.002)),.012);
  // 牌照座、中置下进气口与贯通镀铬下沿。
  for(const fun of [front,back]){
    const xs=range(27,i=>(i-13)*.063);
    const row=(y,h=0)=>xs.map(x=>fun(x,y,h));
    strip(ink,row(.253,-.026),row(.398,-.026));
    const dir=fun===front?-1:1;
    strip(smoke,row(.252,-.026),row(.25,-.26));
    strip(ink,row(.398,-.026),row(.398,-.13));
    for(const k of [0,26]){
      const top=row(.397,-.025)[k],low=row(.252,-.025)[k],s=Math.sign(top[0]);
      strip(paint,[top,low],[[s*.89,.389,dir*2.263],[s*.879,.259,dir*2.246]]);
      strip(paint,[[s*.89,.389,dir*2.263],[s*.879,.259,dir*2.246]],[[s*.949,.411,dir*2.075],[s*.915,.263,dir*2.085]]);
    }
    line(silver,row(.258),.017);line(steel,row(.399),.012);
    line(silver,row(.268),.008);
  }
  for(const [fun,h] of [[front,.458],[back,.687]]){
    const xs=range(7,i=>(i-3)*.08);
    strip(ink,xs.map(x=>fun(x,h-.085,.007)),xs.map(x=>fun(x,h+.085,.007)));
  }
  for(const s of [-1,1]){
    const lip=[front(.41*s,.41),front(.427*s,.43),front(.462*s,.828),front(.443*s,.86)];
    pipe(silver,lip,.012);
    strip(steel,lip,lip.map(p=>shift(p,0,0,-.089)));
    const brow=[[.464,.782],[.512,.811],[.641,.822],[.752,.831],[.827,.82],[.854,.805]];
    const lower=[[.464,.708],[.513,.681],[.641,.691],[.752,.725],[.827,.746],[.854,.77]];
    const upper=brow.map(([x,y])=>front(x*s,y,-.011));
    const base=lower.map(([x,y])=>front(x*s,y,-.011));
    strip(ink,upper,base);
    strip(steel,upper,upper.map(p=>shift(p,0,0,-.094)));
    strip(smoke,base,base.map(p=>shift(p,0,0,-.079)));
    line(head,upper.map(p=>shift(p,0,-.014,.006)),.014);
    line(steel,base,.007);
    for(let i=0;i<3;i++){
      const x=.531+i*.085,y=.731+i*.013;
      const led=range(12,j=>front(s*(x+.027*Math.cos(j*TAU/12)),y+.024*Math.sin(j*TAU/12),-.001));
      face(head,led);pipe(steel,[...led,led[0]],.005);
    }
    const inset=[[.463,.414],[.52,.539],[.629,.533],[.733,.527],[.816,.475],[.83,.394]].map(([x,y])=>front(s*x,y,-.005));
    strip(ink,inset,inset.map(([x,,z])=>[x,.398,z]));pipe(silver,inset,.009);
    for(const y of [.435,.477])line(steel,range(8,i=>front(s*(.531+i*.033),y, .004)),.012);
    // 贯穿至后翼子板的分层尾灯，三枚分体灯芯。
    const lamp=[[.188,.854],[.326,.884],[.53,.923],[.697,.937],[.8,.933],[.862,.895]];
    const upperR=lamp.map(([x,y])=>back(x*s,y));
    const lowerR=[.841,.816,.782,.785,.808,.849].map((y,i)=>back(s*lamp[i][0],y));
    strip(red,upperR,lowerR);
    strip(steel,upperR,upperR.map(p=>shift(p,0,0,.097)));
    strip(smoke,lowerR,lowerR.map(p=>shift(p,0,0,.082)));
    line(silver,upperR,.009);
    for(const f of [.22,.678])line(tail,upperR.map((p,i)=>shift(mix(p,lowerR[i],f),0,0,-.008)),.022);
    for(let i=0;i<3;i++){
      const x=.496+i*.09;
      pipe(tail,[back(x*s,.867,.011),back((x+.048)*s,.813,.011)],.011);
    }
    const corners=[[-.143,.349],[-.129,.372],[.128,.372],[.15,.342],[.12,.288],[-.118,.288]];
    const outlet=k=>corners.map(([x,y])=>back(s*(.608+x*k),.33+(y-.33)*k,.03));
    strip(steel,outlet(1),outlet(1).map(p=>shift(p,0,0,.145)),true);
    strip(silver,outlet(1),outlet(.802),true);face(ink,outlet(.802));
    line(tail,range(7,i=>back(s*(.538+i*.041),.443,.008)),.018);
    // 下裙条与 C 柱盾形徽记。
    for(const z of [-1.638,1.758]){
      const arch=(x,r)=>range(23,i=>[s*x,.36+Math.sin(i*Math.PI/22)*r,z+Math.cos(i*Math.PI/22)*r]);
      strip(ink,arch(.949,.39),arch(.692,.385));
      strip(ink,arch(.949,.39),arch(.929,.437));
    }
    const seam=[[-1.217,.318],[-1.14,.294],[1.263,.294],[1.329,.321]].map(([z,y])=>[s*.935,y,z]);
    strip(paint,seam,seam.map(([x,,z])=>[x,.426,z]));line(silver,seam.map(p=>shift(p,s*.003,0,0)),.021);strip(steel,seam,seam.map(p=>shift(p,-s*.126,-.011,0)));
    const stamp=[[.889,1.072,-1.687],[.845,1.178,-1.645],[.87,1.085,-1.793]];
    const stampPts=stamp.map(([x,y,z])=>[x*s,y,z]);
    face(steel,stampPts);pipe(amber,[...stampPts,stampPts[0]],.004);
  }
}

// 初始车原有圆片会被弧形翼子板挡住。用倾斜的有厚度灯碗代替，沿车头圆角包边。
function mintLights(m){
  const q=surfaces(),mats={},remove=[];
  m.group.traverse(o=>{
    if(!o.isMesh)return;
    mats[o.material.name]??=o.material;
    if(/^body__c_(headlight|lens|chrome|taillight)$/.test(o.name))remove.push(o);
  });
  for(const o of remove)o.removeFromParent();
  for(const s of [-1,1]){
    for(const dir of [1,-1]){
      const f=dir===1,R=f?.115:.087;
      const pt=(x,y,d)=>[s*((f?.525:.55)+x),(f?.8:.866)+y,dir*((f?1.62:1.685)-x*.85-y*(f?.345:.013)+d)];
      const ring=(r,d)=>range(24,i=>pt(r*Math.cos(i*TAU/24),r*Math.sin(i*TAU/24),d));
      q.strip(paint,ring(R+.03,-.17),ring(R,0),true);
      q.strip(silver,ring(R,0),ring(R*.913,.012),true);
      q.strip(ink,ring(R*.913,.012),ring(R*.85,.018),true);
      q.strip(f?head:tail,ring(R*.85,.018),ring(R*.716,.016),true);
      q.face(smoke,ring(R*.716,.013));
      q.face(f?head:tail,ring(R*.37,.022));
      q.line(steel,[pt(-R*.73,0,.017),pt(R*.73,0,.017)],.009);
    }
    const bridge=[[0,.707,1.81],[.169,.707,1.805],[.361,.727,1.748],[.472,.76,1.671]].map(([x,y,z])=>[s*x,y,z]);
    q.line(ink,bridge,.041);q.line(silver,bridge.map(p=>shift(p,0,.006,.004)),.013);
    const lip=[[0,.316,1.762],[.34,.321,1.733],[.591,.362,1.586],[.651,.405,1.502]].map(([x,y,z])=>[s*x,y,z]);
    q.line(ink,lip,.077);q.line(silver,lip.map(p=>shift(p,0,-.011,.004)),.011);
  }
  q.install(m.group,mats);
}

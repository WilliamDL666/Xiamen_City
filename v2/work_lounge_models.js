import {finishWork} from './finish_work.js?v=1012';
import {cafeShell,gamingHall} from './work_lounge_cafe.js?v=1012';
// 同材质的楼板、工位、椅子等按几何体合批。地块坐标见 work_lounges。
const navy=0x16253a,steel=0x364965,ink=0x101929,cyan=0x3df5ef,
 gold=0xd2a166,milk=0xffe4ae,bronze=0x795340,
 wood=0xb57852,linen=0xf2e8d7,teal=0x186668,slate=0x33474f;
const fonts='"Microsoft YaHei","PingFang SC",Arial,sans-serif';
function kit(T,o,inside=false){
 const root=new T.Group(), batches=new Map(),geos={},sprites=new Map(),obj=new T.Object3D();
 root.name=o.name+(inside?' · 内景':' · 门厅及外立面');
 const reg=(type,geo)=>geos[type]=geo;
 reg('b',new T.BoxGeometry());reg('c',new T.CylinderGeometry(.5,.5,1,16));
 reg('v',new T.CylinderGeometry(.5,.34,1,16));
 reg('s',new T.SphereGeometry(.5,10,7));reg('r',new T.TorusGeometry(.46,.04,6,18));
 reg('p',new T.PlaneGeometry());
 if(o.net&&inside){
  const pad=reg('pad',new T.BoxGeometry(1,1,1,4,4,3)),pos=pad.attributes.position;
  const v=new T.Vector3(),p=new T.Vector3();
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i);v.copy(p).clampScalar(-.37,.37);
   p.sub(v).setLength(.13).add(v);pos.setXYZ(i,p.x,p.y,p.z);
  }
  pad.computeVertexNormals();
 }
 const plain=new T.MeshStandardMaterial({roughness:.58,metalness:.1});
 // 室内的柔光补偿，避免随室外方向光入夜而变黑。屏幕和灯具单独使用自发光色。
 if(inside){
  const fill=o.net?'vec3(0.57, 0.47, 0.34) * (0.92 + 0.13 * normal.y)':'(0.36 + 0.10 * normal.y)';
  plain.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * '+fill+';')};
  plain.customProgramCacheKey=()=>o.net?'cafe-oak':'lounge-diffuse';
 }
 const mats={n:plain,e:new T.MeshBasicMaterial({toneMapped:false}),
  g:new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:inside?.15:.20,side:T.DoubleSide})};
 function put(type,x,y,z,w,h,d,color,mat='n',rx=0,ry=0,rz=0){
  const key=type+mat;
  if(!batches.has(key))batches.set(key,{type,mat,items:[]});
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz);obj.updateMatrix();
  batches.get(key).items.push([obj.matrix.clone(),color]);
 }
 function finish(){
  const color=new T.Color();
  for(const {type,mat,items} of batches.values()){
   mats[mat].userData.toy=true;
   const mesh=new T.InstancedMesh(geos[type],mats[mat],items.length);
   items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color.set(c))});
   mesh.receiveShadow=mat==='n';mesh.castShadow=!inside&&type==='b'&&mat==='n';mesh.name=root.name+' '+type+' '+mat;root.add(mesh);
  }
  return root;
 }
 const box=(...a)=>put('b',...a),ball=(...a)=>put('s',...a);
 const cyl=(x,y,z,d,h,color,m,rx,ry,rz)=>put('c',x,y,z,d,h,d,color,m,rx,ry,rz);
 const ring=(x,y,z,w,c,rx=0,d=w,th=w)=>put('r',x,y,z,w,d,th,c,'e',rx);
 function image(key,x,y,z,w,h,paint,ry=0,rx=0){
  if(!sprites.has(key)){
   const cv=document.createElement('canvas');cv.width=1024;cv.height=Math.max(80,Math.round(1024*h/w));
   paint(cv.getContext('2d'),cv.width,cv.height);
   const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
   const mat=new T.MeshBasicMaterial({map:tex,toneMapped:false});
   sprites.set(key,key);mats[key]=mat;
  }
  put('p',x,y,z,w,h,1,0xffffff,key,rx,ry);
 }
 function badge(text,x,y,z,w,h,fg,bg,ry=0,subtitle=''){
  image(text+fg+bg,x,y,z,w,h,(g,W,H)=>{
   g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
   g.font='bold '+Math.min(H*(subtitle?.51:.68),W*.91/text.length)+'px '+fonts;
   g.fillText(text,W*.5,H*(subtitle?.37:.53));
   if(subtitle){g.font='bold '+H*.17+'px '+fonts;g.globalAlpha=.8;g.fillText(subtitle,W*.5,H*.78,W*.91)}
  },ry);
 }
 const block=(x,z,w,d)=>o.fixtures.push([x,z,w/2,d/2]);
 const spot=(kind,x,z,text,n=0,r=1.75)=>o.points.push({kind,x,z,text,n,r});
 function plant(x,z,s=1,y=0){
  put('v',x,y+.34*s,z,.75*s,.68*s,.75*s,o.net?0xb96b47:linen);
  cyl(x,y+.68*s,z,.77*s,.064*s,gold);cyl(x,y+.715*s,z,.69*s,.02*s,bronze);
  for(let i=0;i<13;i++){
   const a=i*2.4,r=(.16+(i%3)*.078)*s,l=(.74+.11*(i%4))*s;
   ball(x+Math.sin(a)*r,y+.66*s+l*.52,z+Math.cos(a)*r,.21*s,l,.15*s,
     [0x25806b,0x469262,0x579d67,0x286651][i%4],'n',.25+(i%3)*.23,a,.15);
  }
  block(x,z,.71*s,.71*s);
 }
 return {root,put,box,ball,cyl,ring,image,badge,block,spot,plant,finish};
}
export function exterior(T,o){
 const k=kit(T,o),{root,box:b,cyl,badge,plant,block,finish}=k;
 const {net,w,d,h,path}=o,W=w/2,t=net?5.2:6.2,col=net?0x184c43:linen,edge=milk;
 b(0,-.19,-d*.5,w,.38,d,col);
 b(0,-.11,.9,w,.22,1.8,net?0xbca68a:0xb3a795);
 b(0,-.16,2.35,w,.21,1.13,net?0xbca68a:0xb3a795,'n',.108);
 // 从原有人行道铺至门前。两侧矮柱灯与石材分缝均留在步道边界外。
 const ln=path-2.88,count=Math.ceil(ln/.9);
 b(0,-.17,2.88+ln/2,7,.1,ln,net?0x926946:bronze);
 for(let i=0;i<count;i++)for(let j=0;j<6;j++)
   b((j-2.5)*1.16,-.119,2.88+(i+.5)*ln/count,1.147,.014,ln/count-.018,net?(j%2?0xd9caba:0xe6d8c1):(j%2?0xd1bfac:0xc9b7a6));
 for(const s of [-1,1]){
   b(s*3.31,-.109,2.88+ln/2,.078,.012,ln,milk,'e');
   for(let j=0;j<3;j++){
     const x=s*3.72,z=3.49+j*(ln-.97)/2;
     cyl(x,.098,z,.238,.47,slate);cyl(x,.397,z,.206,.153,edge,'e');cyl(x,.488,z,.251,.047,bronze);
     block(x,z,.32,.32);
   }
 }
 b(0,t+.16,-d/2,w,.32,d,col);b(0,t/2,-d+.08,w,t,.16,col);
 for(const s of [-1,1]){
  if(!net)b(s*(W-.08),t/2,-d/2,.16,t,d,col);
  // 街面为可透视的高侧窗。中间 4.2 米为自动平移双扇门。
  const span=W-2.1;
  b(s*(2.1+span/2),t/2,0,span,t,.05,0x418198,'g');
  for(let i=0;i<=5;i++){
   const x=s*(2.1+i*span/5);
   b(x,t/2,.05,.105,t,.21,net?0x634530:bronze);
   if(i===0||i===5||i===3){
    b(x,t/2,.16,.34,t,.44,col);b(x,t/2,.4,.075,t-.17,.045,edge,'e');
   }
  }
  b(s*(2.1+span/2),.23,.05,span,.46,.2,col);
  b(s*(2.1+span/2),1.18,.02,span,.065,.1,edge,'e');
  const sign=net?(s>0?'前台  /  服务':'饮品  /  休息'):(s>0?'访客  /  会议':'办公  /  共享');
  b(s*(W-3.2),2.24,.241,3.76,.694,.14,net?0x634530:bronze);
  badge(sign,s*(W-3.2),2.25,.32,3.6,.562,net?'#f4e2bb':'#ffeaad',net?'#184234':'#27454a');
  plant(s*3.55,1.03,1.12);plant(s*(W-1.6),.85,1.27);
  b(s*1.85,.014,.9,.055,.022,1.8,edge,'e');
 }
 b(0,t-.47,0,w,.94,.21,col);b(0,(t+3.5)*.5,-.01,w,t-3.5,.085,0x39728b,'g');
 b(0,3.47,.13,w,.12,.25,net?0xb3844e:gold);
 b(0,3.78,1.02,9.7,.22,2.65,col);b(0,3.73,2.36,9.72,.11,.08,edge,'e');
 b(0,3.943,1.086,9.91,.118,2.839,net?0x634530:bronze);
 b(0,3.48,.479,4.477,.331,.292,net?0x163f34:slate);
 b(0,3.408,.652,4.28,.027,.037,edge,'e');
 for(const s of [-1,1]){
   b(s*2.236,1.8,.433,.215,3.6,.474,net?0x845434:bronze);
   b(s*2.236,1.8,.681,.071,3.44,.031,milk,'e');
   b(s*2.25,.12,.438,.402,.244,.63,net?0xb3844e:gold);
 }
 for(let x=-4.4;x<4.5;x+=1.1)b(x,3.645,1.2,.14,.045,1.87,milk,'e');
 o.open=0;o.doors=[];
 for(const s of [-1,1]){
  const f=kit(T,o);
  f.box(s*1.04,1.72,.22,2.04,3.4,.038,0x77acbe,'g');
  for(const x of [.034,2.035])f.box(s*x,1.72,.22,.065,3.42,.1,net?0x634530:bronze);
  f.box(s*1.04,1.18,.223,2.04,.067,.075,edge,'e');
  f.box(s*.19,1.25,.305,.05,.71,.065,gold,'e');
  f.box(s*1.04,.06,.22,2.04,.1,.08,col);
  const dr=f.finish();dr.userData.side=s;root.add(dr);o.doors.push(dr);
 }
 if(net){
  cafeShell(k);
 }else{
  // 逐层退台的玻璃办公塔楼，保留原地图上的高度与地块。
  const n=16,story=(h-t-2.2)/n;
  b(0,t+story*n/2,-d/2,w-.74,n*story,d-.7,0x3f6d87);
  for(let i=0;i<n;i++){
   const y=t+i*story;
   b(0,y+.27,-d/2,w,.54,d,col);
   for(const s of [-1,1]){
    for(let j=-5;j<=5;j++){
     const c=(i*23+j*29+62)%7;
     b(j*2.63,y+story*.53,-d*.5+s*(d*.5-.29),2.525,story-.65,.14,
       c===1||c===4?0xebce97:c===3?0x658da3:0x39627c,c===1?'e':'n');
    }
    b(s*(W-.34),y+story*.52,-d/2,.13,story-.69,d-.86,i%3===0?0x5a8298:0x375675);
   }
  }
  for(const s of [-1,1]){
   for(let j=0;j<=11;j++)b((j-5.5)*2.63,t+story*n/2,-d/2+s*(d/2-.14),j%3?.125:.31,n*story,.27,j%3?gold:linen);
   for(let j=0;j<=8;j++)b(s*(W-.15),t+story*n/2,-d/2+(j-4)*2.63,.27,n*story,.18,linen);
  }
  b(0,h-2.15,-d/2,w,.45,d,linen);b(0,h-.96,-d/2,w-4,2,d-5,slate);
  b(0,5.01,.498,13.61,1.906,.378,bronze);
  b(0,5.01,.699,13.43,1.787,.066,gold);
  badge('海 岚 商 务 中 心',0,5.02,.747,13.34,1.69,'#fbe5ad','#213e42',0,'H A I L A N   B U S I N E S S   C E N T E R');
  b(0,6.02,.26,w,.095,.2,milk,'e');
 }
 return finish();
}

function display(k,x,y,z,w,h,style){
 k.image('screen'+style,x,y,z,w,h,(g,W,H)=>{
  const gradient=g.createLinearGradient(0,0,W,H);
  gradient.addColorStop(0,'#173944');gradient.addColorStop(1,'#28636d');
  g.fillStyle=gradient;g.fillRect(0,0,W,H);
  const text=(t,x,y,n,color)=>{g.fillStyle=color;g.font='bold '+n+'px '+fonts;g.fillText(t,x,y)};
  {
   text('H A I L A N   /   海岚',48,76,38,'#f8dc9f');text('团队月报     /     MONTHLY',595,76,29,'#a8e7de');
   for(let i=0;i<3;i++){
    g.fillStyle='#ffffff19';g.fillRect(44+i*316,125,293,125);
    text(['目标进度','项目完成','客户满意度'][i],68+i*316,165,25,'#baece9');
    text(['83 %','24 / 28','96.7'][i],68+i*316,227,52,'#fff7d7');
   }
   for(let i=0;i<12;i++){
    const v=48+(i*29%71)+i*9;
    g.fillStyle=i===11?'#ffd491':'#69d6bf';g.fillRect(50+i*76,H-65-v,48,v);
    text(String(i+1),60+i*76,H-25,23,'#ddf7ee');
   }
  }
 });
}
// 双位灯号和交互名称取同一序号，40 张椅子共用灯具批次。
const digits=['1111110','0110000','1101101','1111001','0110011','1011011','1011111','1110000','1111111','1111011'];
const bars=[[0,2],[1,1],[1,-1],[0,-2],[-1,-1],[-1,1],[0,0]];
function chairNumber(b,x,y,z,n,color){
 b(x,y,z,.282,.19,.019,ink);
 for(let i=0;i<2;i++){
  const segments=digits[i?n%10:Math.floor(n/10)];
  bars.forEach(([dx,dy],j)=>{
   if(segments[j]==='1')b(x+(i-.5)*.114+dx*.034,y+dy*.036,z+.012,dx?.01:.059,dx?.06:.01,.006,color,'e');
  });
 }
}
function workstation(k,x,z,n){
 const {box:b,cyl,ball,ring,block,spot}=k;
 const tone=teal;
 b(x,.765,z,2.36,.08,.95,wood);
 b(x,.53,z-.39,1.88,.36,.06,slate);
 for(const s of [-1,1])b(x+.86*s,.36,z,.061,.72,.72,linen);
 b(x,.70,z+.47,1.96,.03,.03,tone,'n');
 b(x-.1,.821,z-.15,.51,.032,.27,ink);b(x-.1,1.012,z-.22,.06,.43,.065,slate);
 b(x-.1,1.36,z-.18,1.16,.69,.071,ink);
 display(k,x-.1,1.37,z-.139,1.11,.624,2);
 b(x-.56,1.037,z-.14,.043,.013,.015,cyan,'e');
 b(x-.03,.811,z+.216,1.17,.012,.42,slate);
 b(x-.15,.836,z+.19,.641,.036,.239,linen);
 for(let j=0;j<4;j++){
  for(let i=0;i<9;i++)b(x-.425+i*.068,.86,z+.106+j*.051,.058,.011,.038,slate);
 }
 ball(x+.41,.853,z+.23,.116,.083,.175,linen);b(x+.41,.89,z+.21,.017,.009,.041,tone,'e');
 {
  b(x+.69,.835,z+.19,.47,.056,.365,linen);
  b(x+.69,.871,z+.19,.45,.024,.34,n%2?teal:bronze);
  cyl(x+.792,.92,z-.16,.15,.212,linen);cyl(x+.792,1.033,z-.16,.13,.012,bronze);
  b(x-.81,.47,z,.36,.52,.77,linen);
  for(let j=0;j<3;j++)b(x-.81,.29+j*.154,z+.39,.196,.02,.022,bronze);
 }
 const az=z+1.03;
 cyl(x,.287,az,.087,.432,steel);cyl(x,.09,az,.155,.07,steel);
 for(let j=0;j<5;j++){
  const a=j*Math.PI*.4,dx=Math.sin(a),dz=Math.cos(a);
  b(x+dx*.161,.105,az+dz*.161,.046,.04,.325,steel,'n',0,a);
  ball(x+dx*.31,.049,az+dz*.31,.086,.091,.1,ink);
 }
 b(x,.524,az,.591,.142,.587,teal);
 b(x,.918,az+.259,.559,.734,.135,teal,'n',.115);
 for(const s of [-1,1]){
  b(x+s*.326,.641,az,.055,.233,.066,steel);
  b(x+s*.326,.766,az,.084,.055,.35,slate);
 }
 block(x,z+.43,2.3,1.79);
 spot('desk',x,z+1.94,'办公区 · 接文员班',n+1,1.33);
}
function sofa(k,x,z,shade){
 const {box:b,block}=k;
 b(x,.246,z,3.55,.336,1.029,bronze);
 for(let i=-1;i<2;i++){
  b(x+1.01*i,.503,z+.06,1,.211,.836,shade);
  b(x+1.01*i,.827,z-.38,1,.828,.226,shade,'n',-.13);
 }
 for(const s of [-1,1]){
  b(x+s*1.643,.551,z,.248,.617,1.05,shade);
  b(x+s*1.173,.803,z-.091,.528,.485,.261,s>0?0xdba766:linen,'n',-.2,0,s*.23);
 }
 block(x,z,3.6,1.12);
}
function business(k){
 const {box:b,cyl,ring,ball,plant,badge,block,spot}=k;
 // 入口中轴上方的三重吊灯、两侧的拉丝金属和石材墙板。
 for(let i=0;i<3;i++){
  const d=4.58-i*1.08,y=5.37-i*.57;
  ring(0,y,-4.92,d,milk,Math.PI/2,d,.98);
  for(let j=0;j<16;j++){
   const a=j*Math.PI/8,x=Math.sin(a)*d*.45,z=-4.92+Math.cos(a)*d*.45;
   if(!(j%4))cyl(x,(y+6.2)/2,z,.019,6.2-y,gold);
   cyl(x,y-.17,z,.055,.389,gold);ball(x,y-.39,z,.125,.242,.125,0xffffd8,'e');
  }
 }
 for(let i=0;i<=8;i++){
  for(const s of [-1,1]){
   const z=-1.28-i*2.42;
   b(s*14.783,3,z,.104,5.98,2.376,i%2?0xded2bb:0xe4dbc7);
   b(s*14.711,3,z+1.164,.058,6,.06,bronze);
   b(s*14.683,2.984,z+1.18,.051,4.85,.044,milk,'e');
  }
 }
 for(let i=-7;i<=7;i++){
  b(i*1.927,3,-21.81,1.881,6,.118,slate);
  b(i*1.927+.902,3,-21.72,.025,6,.074,wood);
  b(i*1.927,6.149,-11,.151,.098,21.66,bronze);
  if(i%2)b(i*1.927,6.078,-11,.091,.044,20.47,milk,'e');
 }
 // 左侧服务台和木饰面背景。
 b(-8.819,2.29,-7.46,10.616,4.58,.296,teal);block(-8.819,-7.46,10.616,.296);
 for(let i=0;i<46;i++){
  const x=-13.91+i*.225;
  b(x,2.29,-7.247,.078,4.58,.133,i%5?wood:gold);
 }
 b(-8.82,2.991,-7.158,7.185,1.792,.184,slate);
 badge('海 岚 商 务 中 心',-8.82,2.99,-7.056,7.09,1.721,'#ffe8af','#25464b',0,'H A I L A N    /    B U S I N E S S');
 b(-8.41,.58,-5.353,7.62,1.16,1.148,linen);b(-8.41,1.172,-5.353,7.83,.12,1.32,bronze);
 b(-8.41,.175,-4.751,7.676,.097,.078,milk,'e');
 for(let j=-15;j<=15;j++)b(-8.41+j*.24,.643,-4.75,.047,.763,.07,gold);
 badge('接 待  /  RECEPTION',-8.41,.646,-4.671,3.55,.624,'#fff0c7','#225056');
 block(-8.41,-5.353,7.83,1.32);
 for(let j=0;j<2;j++){
  const x=-10.079+j*3.383;
  b(x,1.42,-5.399,.122,.362,.17,slate);b(x,1.658,-5.411,.87,.532,.074,slate);
  display(k,x,1.658,-5.369,.805,.452,2);
 }
 spot('concierge',-8.41,-3.74,'大厅 · 查看今日岗位',0,2.26);
 plant(-13.402,-5.07,1.39);plant(-3.62,-5.17,1.26);
 for(const x of [5.49,10.43]){
  sofa(k,x,-5.879,teal);cyl(x,.444,-4.23,1.692,.091,wood);cyl(x,.224,-4.23,.522,.392,bronze);
  cyl(x,.616,-4.23,.14,.26,teal);
  for(let i=-1;i<2;i++)ball(x+i*.104,.837,-4.23,.149,.194,.16,i===1?linen:gold);
  b(x+.457,.534,-4.13,.37,.063,.557,linen,'n',0,.29);block(x,-4.23,1.54,1.54);
 }
 plant(13.303,-5.76,1.64);plant(3.113,-5.76,1.23);
 // 后部玻璃会议室。从大厅和办公区之间的通道直接步入。
 function partition(x,z,w,d){
  b(x,2.433,z,w,4.856,d,0x64b5b1,'g');
  b(x,1.163,z,w+.017,.073,d+.017,gold);
  for(const y of [.073,4.85])b(x,y,z,w+.038,.118,d+.038,bronze);
  const n=Math.ceil(Math.max(w,d)/2.61);
  for(let i=0;i<=n;i++)b(x+(w>.2?w*(i/n-.5):0),2.43,z+(d>.2?d*(i/n-.5):0),.08,4.86,.08,bronze);
  block(x,z,w,d);
 }
 partition(3.129,-15.306,.071,12.708);partition(4.159,-8.952,2.09,.071);partition(11.239,-8.952,6.95,.071);
 b(8.9,5.48,-8.952,11.74,1.367,.199,slate);
 badge('会 议 室    /    MEETING',6.615,4.433,-8.877,5.849,.753,'#ffe4ab','#23474b');
 badge('办 公 区    /    STUDIO',-6.292,4.443,-8.923,5.849,.754,'#ffe4ab','#23474b');
 for(const x of [-8.991,-3.584])cyl(x,5.345,-8.965,.036,1.802,bronze);
 b(9.353,.767,-15.56,3.154,.15,6.593,wood);b(9.353,.851,-15.56,.46,.027,6.375,bronze);
 for(let i=-1;i<=1;i++)b(9.353,.366,-15.56+i*2.478,2.224,.739,.171,slate);
 for(let i=-2;i<=2;i++){
  for(const s of [-1,1]){
   const x=9.353+2.033*s,z=-15.56+i*1.237;
   b(x,.527,z,.633,.122,.637,teal);b(x+.308*s,.87,z,.101,.892,.622,teal);
   cyl(x,.255,z,.081,.426,slate);cyl(x,.062,z,.55,.084,slate);
   b(x-.887*s,.866,z,.37,.035,.523,linen);
   cyl(x-1.303*s,.951,z+.225,.14,.202,teal);
  }
  b(9.353,4.23,-15.56+i*1.38,2.983,.074,.165,milk,'e');
  for(const s of [-1,1])cyl(9.353+s,5.22,-15.56+i*1.38,.022,2,bronze);
 }
 block(9.353,-15.56,4.835,6.617);
 b(9.048,2.45,-21.614,6.592,3.78,.122,ink);
 display(k,9.048,2.45,-21.532,6.437,3.611,2);
 plant(4.313,-20.63,1.21);plant(13.511,-20.63,1.21);
 spot('meeting',8.72,-11.22,'会议室 · 接会议筹备班',0,2.301);
 for(const x of [5.873,12.85])spot('meeting',x,-15.55,'会议室 · 接会议筹备班',0,2.18);
 for(let j=0;j<3;j++){
  const z=-11.363-4.603*j;
  for(let i=0;i<5;i++){
   const x=-12.55+i*2.376;
   workstation(k,x,z,i+j*5);
   b(x,.996,z-.447,2.341,.525,.038,i%2?teal:slate);
  }
  b(-7.798,4.412,z,11.881,.186,.155,bronze);b(-7.798,4.31,z,11.816,.038,.122,milk,'e');
  for(const s of [-1,1])cyl(-7.798+s*4.987,5.34,z,.024,1.926,bronze);
 }
 b(-7.824,2.872,-21.671,11.87,2.75,.147,bronze);
 for(let i=0;i<4;i++)b(-7.824,1.549+i*.882,-21.325,11.87,.067,.64,wood);
 for(let i=0;i<50;i++){
  const j=i*7%47;
  b(-13.377+j*.231,1.814+i%3*.882,-21.368,.16,.44+.11*(j%3),.373,[linen,teal,gold,navy,wood][i%5]);
 }
 for(let j=0;j<3;j++)plant(1.944,-11.081-j*4.57,1.115);
}
export function interior(T,o){
 const k=kit(T,o,true),{box:b}=k,{w,d,net}=o;
 finishWork(k.root,net);
 if(net)return gamingHall(T,o,k,chairNumber);
 const t=6.2;
 b(0,t-.015,-d/2,w-.16,.03,d-.16,linen);
 // 带细缝的地砖与通向内部的导向嵌条。
 b(0,-.037,-d/2,w,.086,d,0xc7baa9);
 for(let i=-w/2;i<w/2;i++)for(let j=0;j<d;j++)
  b(i+.5,.006,-j-.5,.992,.012,.992,(i+j)%2?0xe1d5bf:0xe9decd);
 for(const s of [-1,1]){
  b(s*(w*.5-.191),.129,-d/2,.086,.25,d-.2,bronze);
  b(s*(w*.5-.238),.253,-d/2,.03,.023,d-.2,milk,'e');
  b(s*1.441,.018,-4.1,.049,.009,8.2,gold,'e');
 }
 business(k);
 return k.finish();
}

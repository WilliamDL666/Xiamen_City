import {around} from './meal_seats.js?v=1012';
import {atelier,PI,tau,cos,sin,lit,gold,brass,ivory,ink} from './stay_atelier.js?v=1012';

// 手掌破水与脚后水珠各自跟随蹬腿周期，所有水滴共用一套几何体和材质。
function spray(T,root,x,y,z,w,d,wake){
 const m=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:'#d0fcff',transparent:true,opacity:.76,depthWrite:false}),52);
 m.frustumCulled=false;m.name='泳池 · 飞溅';m.visible=false;m.material.userData.noToy=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(m);
 const temp=new T.Matrix4();
 return ()=>{
   const motion=wake.w;
   m.visible=motion>.11&&Math.abs(wake.x)<w/2;
   if(!m.visible)return;
   const s=sin(wake.z),c=cos(wake.z),t=wake.phase||0;
   for(let i=0;i<m.count;i++){
     const n=i%2?-1:1,foot=i>31;
     const u=((t*(foot?2:1)/tau+((i%8)*.018)+n*.25+(foot?.25:.13))%1);
     const l=foot?u*1.47:u*2.11;
     if(l>1){temp.makeScale(0,0,0);m.setMatrixAt(i,temp);continue}
     const dv=n*(foot?.137:.33)+n*l*(.26+.147*sin(i*4)),du=(foot?-.82:.43)-l*(.91+.39*cos(i*1.45));
     const a=wake.x+du*s+dv*c,b=wake.y+du*c-dv*s;
     const r=Math.abs(a)<w/2&&Math.abs(b)<d/2?(.009+.018*(.5+.5*sin(i*9.2)))*motion:0;
     temp.makeScale(r,1.76*r,r).setPosition(x+a,y+.018+motion*4*l*(1-l)*(foot?.121+.082*sin(i):.22+.126*cos(i)),z+b);
     m.setMatrixAt(i,temp)
   }
   m.instanceMatrix.needsUpdate=true
 }
}

// 一张网格平面画出泳池底砖、泳道与两层错速折射波纹。岸边与泳道线单独建模。
// 分道浮子在身体接触处压入水下，离开后随水面弹回，横游不穿过硬杆。
function poolRopes(T,root,x,y,z,w,d,lanes,wake){
 if(lanes<2)return ()=>{};
 const count=Math.ceil(w/.29),step=w/count;
 const g=new T.CylinderGeometry(.055,.055,step*.958,8).rotateZ(PI/2);
 const row=new T.InstancedMesh(g,new T.MeshStandardMaterial({roughness:.43}),(lanes-1)*count);
 row.name='泳道浮子';row.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(row);
 const matrix=new T.Matrix4(),a=new T.Color('#ee6c3e'),b=new T.Color(ivory);
 for(let j=0;j<row.count;j++)row.setColorAt(j,(j%count)%5===0?a:b);
 function update(t){
   let slot=0;
   for(let r=1;r<lanes;r++){
     const v=d*(r/lanes-.5),dv=v-wake.y;
     for(let j=0;j<count;j++){
       const u=(j+.5)*step-w/2,du=u-wake.x;
       const dip=Math.max(0,1-du*du*.47-dv*dv*1.18);
       const h=.014+.009*sin(4*t+u*2.7+v)-dip*dip*.25;
       row.setMatrixAt(slot++,matrix.makeTranslation(x+u,y+h,z+v))
     }
   }
   row.instanceMatrix.needsUpdate=true
 }
 update(0);return update
}
function mosaic(p,x,z,w,d,y,blue=false,lanes=0){
 p.decor.push(['swim',x,y,z,0,w,d]);
 const {T,root}=p,clock={value:0},wake=new T.Vector4(100,100,0,0);
 const mat=new T.ShaderMaterial({uniforms:{clock,wake:{value:wake},size:{value:new T.Vector2(w,d)},n:{value:lanes},tint:{value:new T.Color(blue?'#197fa6':'#14899d')}},
  vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`uniform vec2 size; uniform vec4 wake; uniform float clock,n; uniform vec3 tint; varying vec2 st;
  void main(){
   vec2 a=st*size;
   float i=clock*1.23;
   vec2 h=a+vec2(.055*cos(a.y*4.+i),.04*sin(2.7*a.x+i*.7));
   vec2 v=smoothstep(vec2(.43),vec2(.49),abs(fract(h*4.)-.5));
   float e=min(min(a.x,a.y),min(size.x-a.x,size.y-a.y));
   float r=sin(h.y*6.75+cos(h.x*2.31-i)+i)+cos(h.x*3.7+sin(h.y*4.8+i*.72)-i);
   vec3 c=mix(tint,vec3(.25,.764,.76),.27+.2*sin(h.x*.79+h.y*.12+i*.26)+.54*exp(-e*1.34));
   if(n>0. && abs(fract(h.y/size.y*n)-.5)<.032)c*=.57;
   float spec=pow(max(0.,1.-abs(r)*.49),8.);
   c+=vec3(.08,.134,.146)*spec+vec3(.051)*(v.x+v.y)*(1.-smoothstep(4.,15.,length((st-.5)*size)));
   c+=.38*pow(max(0.,sin(h.x*.681+h.y*.212)*cos(h.y*8.36+sin(a.x*3.+i))),10.);
   vec2 offset=(st-.5)*size*vec2(1.,-1.)-wake.xy;
   float radius=length(offset);
   if(radius<3.4){
     vec2 axis=vec2(sin(wake.z),cos(wake.z));
     float ahead=dot(offset,axis),side=dot(offset,vec2(axis.y,-axis.x));
     float spread=max(0.,-ahead);
     float wave=sin(19.*radius-6.8*clock+1.4*r);
     float bow=smoothstep(.6,1.,wave)*exp(-radius*1.52)*.56;
     float trail=(1.-smoothstep(.05,.36,abs(abs(side)-.27-.235*spread+.105*r)))*
       smoothstep(-.66,.55,-ahead)*exp(-.49*spread);
     float glints=.4+.6*smoothstep(-.3,.87,sin(34.*ahead+clock*6.+r*7.));
     c=mix(c,vec3(.86,1.,1.),clamp(bow+trail*wake.w*glints,0.,.88));
     c*=1.-.29*exp(-5.*(side*side+pow(abs(ahead+.39*wake.w)*.51,2.)));
   }
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`});
 mat.userData.noToy=true;
 const m=new T.Mesh(new T.PlaneGeometry(w,d),mat);m.rotation.x=-PI/2;m.position.set(x,y,z);root.add(m);
 const drops=spray(T,root,x,y,z,w,d,wake);
 const ropes=poolRopes(T,root,x,y,z,w,d,lanes,wake);
 const tick=t=>{clock.value=t;drops();ropes(t)};tick.water={X:x,Z:z,A:w,B:d,level:y,wake,ladders:[]};
 return tick;
}
function ladder(p,x,z,side,y=.12){
 const {t,beam}=p,c='#cdd6d4';
 for(let n of [-1,1]){
   const k=z+n*.346;t(x+side*.49,y,k,.039,.669,c);t(x-side*.315,y,k,.039,.669,c);
   for(let i=0;i<10;i++){const a=PI*i/10;beam(x+side*(.087+.403*cos(a)),y+.669+.182*sin(a),k,x+side*(.087+.403*cos(a+PI/10)),y+.669+.182*sin(a+PI/10),k,.039,c)}
 }
}
function parasol(p,x,z,r,col){
 const {panel,beam,t}=p;t(x,.04,z,.273,.09,ink);t(x,.1,z,.036,2.649,brass);t(x,2.75,z,.068,.12,ivory);
 const pt=(i,f,y)=>[x+cos(tau*i/10)*f*r,y,z+sin(tau*i/10)*f*r];
 for(let i=0;i<10;i++){
   const c=i%2?col:ivory;
   panel([[x,2.771,z],pt(i,1,2.254),pt(i+1,1,2.254)],c);
   panel([pt(i,1,2.254),pt(i+1,1,2.254),pt(i+1,1,2.133),pt(i,1,2.133)],c);
   beam(x,2.713,z,...pt(i,1,2.218),.019,brass)
 }
 p.block(x,z,.24,.24)
}
function chaise(p,x,z,n,c){
 p.decor.push(['pool',x,.46,z-n*.623,0,n]);
 const {b,o,beam,block,dark,wood}=p;
 b(x,.108,z,.841,.186,2.115,wood);b(x,.289,z-n*.304,.811,.13,1.57,c);
 for(let i of [-1,1])beam(x+i*.4,.335,z+n*.385,x+i*.4,.799,z+n*1.055,.044,dark);
 for(let j=0;j<9;j++)b(x,.331+j*.059,z+n*(.411+.079*j),.816,.125,.108,c);
 o(x,.92,z+n*.96,.393,.112,.134,ivory);
 for(let j of [-1,1])b(x,.421,z-n*.623+j*.119,.77,.035,.224,j>0?ivory:'#dcc795');
 block(x,z,.84,2.09);
}
export const wellness={
 conrad:['高空海景泳池',36,17,5.37,1.59,.42,23,7.42],
 panji:['露天花园泳池',32,24,6.94,-3.873,.69,17.75,8.09],
 sheraton:['采光顶恒温泳池',39,18,6,1.17,1.41,25,7.71],
 westin:['城景室内泳池',35,16,4.31,-1.74,.37,22.7,6.31],
 lujianghotel:['七楼观海露台',29,16,4.14]
};
export function leisure(T,parent,id){
 const [name,w,d,H,X,Z,A,B]=wellness[id],outdoor=id==='panji'||id==='lujianghotel',truss=id==='sheraton',sky=id==='conrad',port=id==='lujianghotel';
 const p=atelier(T,parent,id,w,d,H,{name,open:outdoor||truss,tile:port?'#be8962':outdoor?'#cdb493':sky?'#d6cabc':'#d8bea1'}),
 {W,D,k,wall,b,t,ring,beam,panel,windows,pot,post,block,arm,teaTable,glazed,sign,wood,dark,cream,accent}=p;
 const seats=[];let cam,second;
 wall(0,-D,w,0,port?'#d9b492':outdoor?'#b99474':cream,false);p.lift(0,-D+.29,0,'客梯  /  大堂');
 for(let n of [-1,1]){pot(n*2.39,-D+.79,1.532);sign(n*5.82,1.6,-D+.151,4.27,.619,name,dark,ivory)}
 if(outdoor){
   // 无边栏板外留视野，屋顶平台设小坐席和防护玻璃。
   for(let [x,z,v,a] of [[0,D,w,0],[-W,0,d,PI/2],[W,0,d,PI/2]]){
     glazed(x,.034,z,v,1.15,a,.146);
     for(let y of [.07,1.19])b(x,y,z,v,.074,.092,port?wood:brass,a);
     for(let i=-v/2;i<=v/2;i+=1.13)t(x+i*cos(a),.06,z-i*sin(a),.03,1.152,brass)
   }
 }else{
   windows(0,D,w,PI,16,H,true);wall(-W,0,d,PI/2,wood);
   if(sky||truss)windows(W,0,d,-PI/2,8);else wall(W,0,d,-PI/2,wood);
 }
 if(port){
   for(let i=0;i<108;i++)b(0,.03,-7.98+i*.148,w,.008,.012,'#91654b');
   for(let i=0;i<5;i++){
     const x=-11.17+i*5.48,z=i%2?3.79:4.76;
     parasol(p,x,z+.227,2.02,i%2?'#deac5e':'#f0c57d');
     t(x,.056,z,.156,.681,brass);t(x,.737,z,.852,.063,wood,24);t(x,.794,z,.811,.017,'#dda664',24);
     block(x,z,1.671,1.62);seats.push({x,z,r:.83,free:around(x,z,1.44,2,.514,.893,.793,PI/2)});
     for(let n of [-1,1]){arm(x+n*1.44,z,-n*PI/2,.95,ivory,wood,true);k.tea(x+n*.417,.819,z,2);k.dim(x+n*.25,.82,z-.336)}
     pot(x-2.13,7.29,1.31)
   }
   for(let n of [-1,1]){
     const x=n*9.43;
     b(x,3.28,-4.982,9.456,.176,5.89,dark);
     for(let j=-4;j<5;j++)b(x+j,3.1,-4.984,.119,.179,6.11,wood);
     for(let j of [-1,1]){post(x+4.33*j,-2.391,.136,wood,3.28);p.lamp(x+j*2,2.35,-2.49,1.741)}
     b(x,.045,-4.641,7.51,.97,1.249,wood);b(x,1.015,-4.64,7.651,.079,1.34,cream);block(x,-4.64,7.65,1.33);
     for(let j=-5;j<=5;j++)k.pastry(x+j*.545,1.099,-4.586,j%2);
     p.people.push({x:x+1,y:.04,z:-5.72,v:5,ry:0});seats.push({x,z:-4.648,r:1.17})
   }
   return {...p.end(),W,D,seats,cam:[-12.87,-1.96,-4.61,4.99,1.73,1.498],second:[1.098,7.42,8.1,-2.33,1.61,1.737]}
 }
 const lanes=truss?3:id==='westin'?2:0;
 const wave=mosaic(p,X,Z,A,B,.162,outdoor||truss,lanes);
 b(X,.033,Z,A+.739,.105,B+.716,ivory);b(X,.129,Z,A+.285,.031,B+.28,'#34717a');

 for(let n of [-1,1]){
   ladder(p,X+n*A/2,Z+n*(B/2-1.246),n,.155);
   wave.water.ladders.push([X+n*A/2,Z+n*(B/2-1.246)]);
   for(let i=-A/2;i<A/2;i+=.48)b(X+i,.136,Z+n*(B/2+.231),.015,.007,.268,'#9a825c')
 }
 function lounge(x,z,n,c){chaise(p,x,z,n,c);seats.push({x,z,r:.98})}
 if(sky){
   for(let [xx,rr] of [[-4.62,5.1],[6.87,4.664]])for(let i=0;i<9;i++)ring(xx,H-.129-.054*i,Z,rr-.423*i,.31,.142,[wood,lit,cream,ivory,cream,lit,wood,lit,brass][i],54,.877);
   for(let x of [-14.333,-8.4,3.4,14.69])post(x,D-.813,.467,cream);
   for(let x of [-13.85,-10.77,-7.68,9.63,12.66])lounge(x,-5.89,-1,'#668b91');
   for(let [x,z]of [[-16,6.731],[-15.5,1.379],[16.127,-1.673],[16.127,5.538]])pot(x,z,2.14);
   cam=[-13.714,-3.616,3.839,2.641,1.23,1.453];second=[14.466,6.141,-3.47,-.12,1.546,1.74]
 }else if(outdoor){
   for(let z of [-7.77,-1.57,5.34]){parasol(p,10.043,z,2.55,'#d7ab79');for(let x of [8.437,11.69])lounge(x,z+.104,1,'#73614f')}
   for(let i=-3;i<=2;i++)lounge(i*3.22-1.66,8.669,1,'#c9ab79');
   for(let i=0;i<10;i++){let z=-10+2.244*i;pot(-15.12,z,1.831+.42*sin(i));pot(14.775,z,1.676+.244*cos(i))}
   for(let n of [-1,1]){
     for(let j=0;j<5;j++){b(n*10.245,2.86+j*.08,-9.041,9.12,.084,.136,wood);b(n*(5.533+2*j),.041,-9.041,.14,2.86,.144,dark)}
     for(let i=-2;i<=2;i++)pot(n*(10+i*1.751),-10.785,1.632)
   }
   cam=[-13.89,-6.42,3.66,2.98,1.504,1.407];second=[5.82,9.86,1.61,-2.69,1.78,1.38]
 }else if(truss){
   for(let i=0;i<=14;i++){
     const x=-W+w*i/14;
     for(let n of [-1,1]){
       beam(x,H-.17,0,x,H-2.013,n*D,.11,ivory);
       beam(x,H-2.12,0,x,H-2.12,n*D,.076,cream);
       for(let j=0;j<6;j++){const z=n*D*j/6,h=H-.256-1.853*j/6;
         beam(x,h,z,x,H-2.125,z+n*D/6,.046,ivory);
         if(i<14){b(x+w/28,h,z,w/14,.061,.109,ivory);
          panel([[x,h+.073,z],[x+w/14,h+.073,z],[x+w/14,h-.233,z+n*D/6],[x,h-.233,z+n*D/6]],j%2?'#b8dded':'#96c3d9',1.09)}
       }
     }
   }
   for(let x of [-15,-9,-3,3,9,15])post(x,D-.71,.256,ivory,H-2.083);
   for(let x of [-13.79,-7.36,7.72,14.56]){
     parasol(p,x,-5.862,1.865,'#376450');
     for(let n of [-1,1])lounge(x+1.35*n,-5.774,-1,'#528d71')
   }
   for(let s of [-1,1])for(let z of [6.992,4.311,-.397])pot(s*17.821,z,1.97);
   cam=[-14.186,6.386,.879,-1.081,1.351,1.74];second=[16.43,-2.854,.71,.177,1.454,1.896]
 }else{
   for(let n of [-1,1]){
     b(0,H-.414,n*4.02,w,.418,.843,dark);b(0,H-.436,n*3.937,w,.031,.329,lit);
     for(let j=0;j<12;j++)b(n*(16.918-.195*j),H-.384,0,.128,.388,d,wood);
     for(let i=0;i<3;i++)post(n*(4.813+4.882*i),D-.774,.343,wood)
   }
   for(let j=0;j<4;j++)b(0,H-.137,j*1.49-2.19,w,.139,.085,lit);
   for(let x of [-11.472,-8.94,-6.513,6.432,8.884])lounge(x,-5.541,-1,'#665361');
   for(let z of [-3.648,.318,4.254]){p.painting(17.27,2.06,z,-PI/2,3.118,2.596,3);pot(16.436,z,1.672)}
   cam=[13.985,-3.59,-4.177,1.376,1.347,1.34];second=[-14.697,5.29,2.309,-.583,1.301,1.617]
 }
 return {...p.end(),tick:wave,W,D,seats,water:wave.water,cam,second};
}

export function lakeDetails(T,parent,i){
 const p=atelier(T,parent,'kempinski',39.24,35,i===1?6:5,{blank:true,name:i===1?'二楼咖啡厅 · 窗廊与酒柜':'湖畔泳池 · 格栅灯槽与救生台'});
 const {b,t,k,wood,dark,cream,post,beam,pot}=p;
 let tick;
 if(i===1){
   for(let j=0;j<4;j++){
     const z=2.17+j*7.169;
     b(0,5.358,z,39,.648,.61,dark);b(0,5.322,z,38.86,.064,.251,lit);
     for(let n of [-1,1])for(let x=0;x<6;x++)b(n*(2.354+x*3.051),5.741,z+2.105,.294,.259,7.165,wood)
   }
   for(let n of [-1,1]){
     for(let x of [3.37,9.238,15.01])b(n*x,5.04,22.282,.383,.323,15.041,wood);
     for(let [x,z]of [[17.728,17.182],[17.665,25.312],[5.927,29.201],[12.642,29.201]]){
       post(x*n,z,.32,wood);b(x*n,1.597,z-.37,.52,.922,.203,lit)
     }
     for(let x of [2.664,9.541,15.648]){
       b(n*x,.07,29.331,4.16,.808,.796,dark);
       b(n*x,.871,29.313,4.277,.089,.871,cream);
       for(let j=-2;j<=2;j++)if(j%2)p.lamp(n*x+j*1.441,.961,29.3,1.257);else p.bouquet(n*x+j*.935,.966,29.251,.751);
       p.block(n*x,29.331,4.26,.838)
     }
   }
   for(let n of [-1,1])for(let j=0;j<4;j++){
     const x=n*18.963,z=18.997+j*2.653; b(x,.042,z,.625,3.749,2.621,dark);
     for(let r=0;r<4;r++){
       b(x-n*.306,.963+r*.601,z,.57,.068,2.535,wood);
       for(let f=0;f<8;f++){
         t(x-n*.37,1.033+r*.601,z-1.044+f*.295,.087,.26,f%2?'#3e5b43':'#882f2a',8);
         t(x-n*.37,1.29+r*.601,z-1.044+f*.295,.031,.108,gold,8)
       }
     }
   }
 }else{
   tick=mosaic(p,0,19.71,25.06,8.79,.214,true,4);
   for(const n of [-1,1])for(const z of [16.83,19.71,21.1])tick.water.ladders.push([n*12.61,z]);
   for(let j=-7;j<=7;j++){
     const x=j*2.428;
     b(x,4.57,19.69,.226,.436,18.651,wood);b(x,4.532,19.69,.091,.045,13.22,lit)
   }
   for(let n of [-1,1]){
     for(let z of [12.783,24.678]){
       b(0,4.241,z,38,.356,.45,dark);
       post(n*15.685,z,.445,cream,4.347)
     }
     for(let i=-6;i<=6;i++)b(n*19.253,.146,19.73+i*1.233,.185,3.519,1.178,i%2?'#678d9b':'#417783')
   }
   for(let n of [-1,1]){ladder(p,12.61*n,19.71,n,.213);pot(17.32*n,23.648,1.769)}
   for(let j of [-1,1])for(let n of [-1,1])beam(-14+j*.484,.057,17+n*.603,-14+j*.41,1.63,17+n*.352,.058,'#ba4732');
   for(let j=0;j<6;j++)b(-14,.153+j*.22,16.44+.044*j,1.017,.067,.151,ivory);
   b(-14,1.641,17,1.08,.12,.971,'#c7492f');b(-14,1.726,17.482,1.077,.639,.081,ivory);p.block(-14,17,1.03,1.036)
 }
 const out=p.end();return {...out,water:tick?.water,tick:tick||out.tick}
}

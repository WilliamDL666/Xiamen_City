import {random,clamp} from './bay_art.js?v=1012';
// 潜点坐标以海床为零，水面 14 m，回收线在北侧沉船前。
export function enter(a){
 const {T,art,cam,scene,keys}=a,{G,puff,rod,ring,disc,box,mesh,batch,shade,map}=art;
 const rnd=random(8765),pi=Math.PI,s=Math.sin,c=Math.cos;
 const floor=G(),sea=14;
 scene.background=new T.Color('#177693');scene.fog=new T.FogExp2('#147698',.045);
 const {sky,sun}=art.light(2.2,2.6);sky.color.set('#baefff');sky.groundColor.set('#62b7bf');sun.color.set('#c4ffed');
 const seaFloor=mesh(floor,new T.PlaneGeometry(112,112,105,105),new T.MeshStandardMaterial({color:0xe0c998}),0,0,0);
 seaFloor.rotation.x=-pi/2;
 const pos=seaFloor.geometry.attributes.position;
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i);pos.setZ(i,.21*s(x*.66)*s(y*.41)+.08*s(x*.23+y*2.3));
 }
 seaFloor.geometry.computeVertexNormals();
 const caustic=`float cell(vec2 p,float t){
   vec2 q=p+vec2(sin(p.y+t),sin(p.x-t))*.32;
   float k=sin(q.x*3.+sin(q.y*2.+t))+cos(q.y*2.5-sin(q.x*2.-t));
   return pow(1.-min(1.,abs(k)),4.);
 }`;
 const clock={value:0};
 seaFloor.material.onBeforeCompile=m=>{
   m.uniforms.uDive=clock;
   m.fragmentShader='uniform float uDive;'+caustic+'\n'+m.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 p=vViewPosition.xy;
     vec2 uv2=vec2(dot(vec3(viewMatrix[0].xyz),-vViewPosition),dot(vec3(viewMatrix[2].xyz),-vViewPosition))+cameraPosition.xz;
     float b=.5*cell(uv2*1.4,uDive)+.65*cell(uv2*.9,-uDive*.74);
     diffuseColor.rgb*=.62+.56*b+.09*sin(uv2.x*16.+sin(uv2.y*3.));
   `);
 };
 mesh(scene,new T.PlaneGeometry(130,130),new T.ShaderMaterial({
   uniforms:{time:clock},side:T.DoubleSide,
   vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform float time;varying vec2 p;'+caustic+`void main(){
      float k=.67*cell(p*.43,time)+.4*cell(p*.7,-time);
      vec3 col=mix(vec3(.008,.21,.37),vec3(.63,1.,.97),.7*exp(-.12*distance(p,vec2(-5.,6.)))+.42*k);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
 }),0,sea,0).rotation.x=-pi/2;
 const glow=new T.MeshBasicMaterial({color:0x86ffea});
 // 礁石、扇珊瑚、管状海绵，随水深交错。
 const boulder=new T.DodecahedronGeometry(.5,1),palette=[0xff6264,0xffac3e,0xef628d,0x8d6dce,0x64e8a4];
 function coral(x,z,h,k){
   const clr=palette[k%palette.length],root=G(floor,x,0,z);root.rotation.y=rnd()*.96-.48;
   puff(root,0x366874,0,.05,0,h*1.6,h*.65,h);
   if(k%3===0){
     for(let j=0;j<9;j++){
       const dx=(rnd()-.5)*h,dz=(rnd()-.5)*h,H=(.32+rnd()*.65)*h;
       disc(root,clr,dx,H*.5+.15,dz,.17*h,H);
       ring(root,0xffdfa3,dx,H+.16,dz,h*.082,h*.016).rotation.x=pi/2;
       disc(root,0x672750,dx,H+.157,dz,.12*h,.009);
     }
   }else if(k%3===1){
     function branch(x,y,z,u,len,level){
       const X=x+len*s(u),Y=y+len*c(u),Z=z+len*(rnd()-.5)*.63;
       rod(root,clr,x,y,z,X,Y,Z,len*.13,.6);
       if(!level){puff(root,0xffbf99,X,Y,Z,h*.052,h*.063,h*.052);return}
       for(const f of [-1,1])branch(X,Y,Z,u*.66+f*(.3+rnd()*.48),len*.73,level-1);
     }
     branch(0,h*.17,0,.02,h*.37,4);
   }else for(let j=0;j<13;j++){
     const r=rnd()*h*.47,ang=2.4*j;
     puff(root,clr,r*s(ang),h*.27+j*.035*h,r*c(ang),h*.6,h*.1,h*.4).rotation.z=.33*s(ang);
   }
 }
 for(let i=0;i<185;i++){
   const x=rnd()*49-24.5,z=rnd()*44-26;
   if(Math.abs(x)<5.5&&z>-15&&z<16||Math.abs(z+6)<4&&Math.abs(x)<10)continue;
   const k=rnd()*2.1+.38;
   mesh(floor,boulder,[0x417578,0x327678,0x355673][i%3],x,k*.19,z,k*1.65,k,k*1.2).rotation.y=x;
   if(i%3===0)coral(x+.8,z+.57,k*.85,i%17);
   for(let j=0;j<6;j++)rod(floor,j%2?0x429f74:0x24857c,x+j*.15,0,z+1,x+j*.16+.38,.38+rnd()*1.47,z+.8,.09,.16);
 }
 for(const [i,q] of [[-4,9,3],[5,7,2.3],[4.2,10,2.5],[-6,6,3.3],[-3.7,3,2.2],[3,-2,1.9],[-2.5,-4,1.6],[-3,13,2.2]].entries())coral(...q,[1,0,4,6,2,3,7,8][i]);
 for(let i=0;i<280;i++){
   const x=rnd()*28-14,z=rnd()*30-16,h=rnd()*.24+.07;
   puff(floor,i%2?0xb79e75:0x90af92,x,.07,z,h,h*.63,h*1.39);
 }
 // 破损船壳沿锥形肋骨逐块铺设；缺口、舷窗、断桅、锚链均有实体。
 const hull=G(floor,0,.35,-9);hull.rotation.set(.12,.26,-.105);
 const wood=[0x875340,0xab7151,0x754535,0x613c36],brass=0xe5aa52;
 const width=x=>2.3*Math.max(.04,1-(Math.abs(x)/8)**2);
 for(let i=-8;i<=8;i++){
   const r=width(i),d=width(i+1),bow=2.65+.025*i*i;
   for(const f of [-1,1]){
     rod(hull,0x482c26,i,-.4,0,i,bow,r*f,.125);
     if(i===8)continue;
     for(let j=0;j<8;j++){
       if((i===-4||i===-3)&&j>3||j>=6&&rnd()>.8)continue;
       const u=j/8+.1;
       const o=box(hull,wood[Math.abs(i+j)%4],i+.5,bow*u-.25,f*(r+d)*u*.5,1.15,bow*.16,.125);
       o.rotation.set(Math.atan2(f*r,bow),-Math.atan2(f*(d-r)*u,1),.045*i,'YZX');
     }
     if(i%2!==0&&Math.abs(i)<6&&i!==-3){
       disc(hull,0x16313c,i,bow*.74,r*.88*f,.45,.11).rotation.x=pi/2;
       ring(hull,brass,i,bow*.74,(r*.88+.07)*f,.224,.04);
     }
   }
   if(i>-8&&i<8)box(hull,wood[Math.abs(i)%3],i,bow-.12,0,1,.1,r*2);
 }
 for(const [x,h] of [[-4,5.2],[.4,9.1],[5,6.2]]){
   rod(hull,wood[1],x,1,0,x+.5,h,0,.16,.62);
   rod(hull,wood[0],x-2.45,h-.9,.05,x+2.6,h-.6,0,.08);
   for(const f of [-1,1])rod(hull,0x423a37,x+f*2,2.6,1.6,x+.45,h-.2,0,.023);
   for(let i=0;i<12;i++)if(i!==3&&i!==9){
     const H=(.3+rnd()*1.7)*(h/7),X=x-2+i*.37;
     box(hull,0xc29764,X,h-.8-H*.5+i*.018,-.1+.38*s(i*.26),.39,H,.03).rotation.y=-.17;
   }
 }
 for(let i=0;i<30;i++){const x=rnd()*14-7;puff(hull,0x358779,x,2.62+.025*x*x,width(x),.9,.35,.61)}
 for(let j=0;j<19;j++)ring(floor,0x564133,-5+j*.23,1.7*Math.exp(-.23*j)+.12,-4+j*.14,.147,.035).rotation.y=j%2*1.1;
 batch(floor);
 // 潜流、光柱和鱼群
 const ray=new T.ShaderMaterial({
   vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 u;void main(){gl_FragColor=vec4(.39,.93,.88,.095*u.y*pow(sin(u.x*3.14159),2.));}',
   transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false
 });
 for(let i=0;i<21;i++){
   const g=mesh(scene,new T.PlaneGeometry(.8+rnd()*3,21),ray,rnd()*39-19,7,rnd()*23-15);g.rotation.z=.4;
 }
 const schools=Array.from({length:3},(_,j)=>{
   const g=G(scene);
   for(let i=0;i<13;i++){
     const p=G(g,rnd()*7-3.5,rnd()*2.7-1,rnd()*4-2),col=[0xffae32,0x35caff,0xff7055][j];
     p.scale.setScalar(.5+rnd()*.83);
     puff(p,col,0,0,0,.58,.263,.139);
     puff(p,col,-.3,0,0,.19,.25,.034).rotation.z=.2;
     for(const z of [-.052,.052]){
       puff(p,0x0c273c,.16,.035,z,.046,.048,.027);
       puff(p,0xfdecbf,-.041,.01,z,.069,.254,.042).rotation.z=-.15;
     }
     puff(p,0xffc156,0,.111,0,.24,.1,.035);
   }
   return batch(g);
 });
 const air=G();
 for(let j=0;j<190;j++){
   const r=.012+rnd()*.046;
   puff(air,0x96e7e4,rnd()*29-14.5,rnd()*18-4,rnd()*29-13,r,r,r);
 }
 batch(air);
 // 海龟沿礁盘外缘洄游，前鳍从肩部下划、后鳍调整转弯姿态。
 const turtle=G(),body=G(turtle),fins=[],jade=0x56a992,cream=0xfce199;
 puff(body,cream,0,0,0,1.47,.36,1.14);
 puff(body,0x184543,-.03,.082,0,1.55,.66,1.22);
 puff(body,jade,.75,.028,0,.49,.365,.42);
 puff(body,cream,.84,-.045,0,.346,.201,.37);
 for(const side of [-1,1]){
   const f=G(turtle,.43,.025,.395*side);
   puff(f,jade,-.141,0,side*.39,.325,.134,1.03).rotation.y=-.34*side;
   puff(f,0x367c71,-.37,-.016,side*.74,.208,.097,.49).rotation.y=-.81*side;
   for(let j=0;j<5;j++)puff(f,0x257568,-.038-j*.039,.058,side*(.137+j*.106),.063,.03,.093);
   batch(f);fins.push(f);
   puff(body,jade,-.59,-.055,.405*side,.53,.127,.23).rotation.y=.68*side;
   puff(body,0x133740,.831,.062,.181*side,.097,.108,.043);
   puff(body,0xf9ffef,.849,.092,.204*side,.026,.026,.015);
   for(let j=0;j<3;j++)puff(body,0x297c69,.676-.045*j,.106-.031*j,.167*side,.065,.048,.03);
 }
 for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
   if(Math.abs(i)+Math.abs(j)>2)continue;
   const x=i*.286,z=j*.334;
   const p=mesh(body,new T.CylinderGeometry(.195,.21,.076,6),i%2?0x598947:0x84a444,x-.02,.4-.31*x*x-.56*z*z,z,.92,1,1.04);
   p.rotation.set(-z*.98,.516,x*.68);
 }
 batch(body);
 const seenPoint=new T.Vector3();
 let framed=false;
 a.afterPhoto=()=>{if(framed){a.state.turtle=true;a.save();a.note('海龟留影成功　·　已收入海风相册')}};
 const targets=[[-3,2,6,'航海罗盘'],[4,2.2,.5,'旧航图'],[.6,4.7,-7,'船长日志']].map(([x,y,z,n],i)=>{
   const p=G(scene,x,y,z),r=G(p),base=G(p);
   const light=new T.PointLight(0x47ffff,5,4);p.add(light);
   ring(r,glow,0,0,0,.66,.027);
   for(let j=0;j<12;j++)box(r,glow,.58*s(j*pi/6),.58*c(j*pi/6),0,.025,.09,.02).rotation.z=-j*pi/6;
   if(i===0){
     disc(base,brass,0,0,0,.73,.17).rotation.x=pi/2;
     disc(base,0xfff4c5,0,0,.09,.59,.02).rotation.x=pi/2;
     rod(base,0xf05237,-.14,-.21,.13,.14,.21,.13,.068,.08);
   }else if(i===1){
     box(base,0xffe8ab,0,0,0,.67,.48,.07);
     for(let j of [-1,1])disc(base,0xedba6c,.31*j,0,0,.12,.58);
     for(let j of [-1,1])box(base,0xbc3526,0,0,.051,.045,.33,.015).rotation.z=j*.7;
   }else{
     box(base,0x922d22,0,0,0,.56,.69,.16);box(base,brass,-.216,0,.081,.046,.69,.012);
     ring(base,brass,.04,0,.085,.139,.02);
   }
   return {p,r,base,y,n};
 });
 const arrow=a.extra.appendChild(document.createElement('b'));
 arrow.style.cssText='position:absolute;top:16%;left:50%;padding:5px 13px;border-radius:30px;background:#062130b8;color:#9cfff2;transform:translate(-50%);pointer-events:none;white-space:nowrap';
 let yaw=0,pitch=-.153,oxygen=100,collected=0,done=false,auto=false,focus=false,elapsed=0;
 const speed=new T.Vector3(),goal=new T.Vector3(),vec=new T.Vector3();
 cam.position.set(.1,4.75,14.6);cam.fov=66;cam.updateProjectionMatrix();
 a.drag=(x,y)=>{yaw-=x*.004;pitch=clamp(pitch-y*.004,-1.21,1.35);focus=false};
 a.pad([['KeyQ','潜'],['KeyW','↑'],['Space','浮'],['KeyA','←'],['KeyS','↓'],['KeyD','→']]);
 const scan=a.bind('KeyF','定位 F',()=>{if(!done)focus=true});
 const take=a.bind('KeyE','回收 E',()=>{
   if(done||auto||collected===3)return;
   const target=targets.find(t=>t.p.visible&&t.p.position.distanceTo(cam.position)<2.65);
   if(!target){focus=true;a.note('靠近发光物再回收');return}
   target.p.visible=false;collected++;a.note('已回收 · '+target.n);a.ctx.fieldAudio?.shot('bell',.17);focus=true;
 });
 const ascend=a.bind('KeyR','上浮返航 R',()=>{if(done){again();return}auto=!auto;ascend.textContent=auto?'继续探索 R':'上浮返航 R'});
 function again(){
   done=false;auto=false;focus=false;oxygen=100;elapsed=collected=yaw=0;pitch=-.153;
   targets.forEach(t=>t.p.visible=true);cam.position.set(.1,4.75,14.6);speed.set(0,0,0);
   ascend.textContent='上浮返航 R';take.hidden=scan.hidden=false;
 }
 const held=k=>+keys.has(k);
 a.step=dt=>{
   const t=a.t;clock.value=t*.59;
   schools.forEach((g,i)=>{const u=t*.28+i*2.47;g.position.set(s(u)*7,3+i*1.41+.37*s(t),c(u)*3+4-i*2.32);g.rotation.y=Math.atan2(3*s(u),7*c(u))});
   air.position.y=s(t*.47)*1.38;
   const turn=2.72+t*.153;
   turtle.position.set(s(turn)*6.4,4.67+.72*s(t*.69),4.1-c(turn)*5.3);
   turtle.rotation.set(.075*s(2*t),Math.atan2(-5.3*s(turn),6.4*c(turn)),.086*c(t*.69),'YXZ');
   fins.forEach((f,i)=>{f.rotation.x=(i?1:-1)*(.5*c(t*2.58)+.12);f.rotation.y=.21*s(t*2.58)*(i?1:-1)});
   cam.updateMatrixWorld();
   seenPoint.copy(turtle.position).project(cam);
   framed=seenPoint.z<1&&seenPoint.z>0&&Math.abs(seenPoint.x)<.85&&Math.abs(seenPoint.y)<.72&&cam.position.distanceTo(turtle.position)<8;

   let next,near=1e6;
   for(let i=0;i<3;i++){
     const f=targets[i];if(!f.p.visible)continue;f.p.position.y=f.y+.14*s(t*1.8+i);
     f.r.rotation.z=t*.36;f.base.rotation.y=.52*s(t*1.55+i);
     const d=f.p.position.distanceTo(cam.position);if(d<near){near=d;next=f}
   }
   if(done)return;
   elapsed+=dt;
   if(next)goal.copy(next.p.position);else goal.copy(cam.position).setY(13.7);
   vec.subVectors(goal,cam.position);
   const aim=Math.atan2(-vec.x,-vec.z),diff=Math.atan2(s(aim-yaw),c(aim-yaw));
   if(focus&&next){
     yaw+=diff*Math.min(1,dt*8);
     pitch+=(Math.asin(clamp(vec.y/Math.max(.001,near),-1,1))-pitch)*Math.min(1,dt*8);
   }
   yaw+=(held('ArrowLeft')-held('ArrowRight'))*dt*1.8;
   pitch=clamp(pitch+(held('ArrowUp')-held('ArrowDown'))*dt*1.4,-1.38,1.38);
   const f=held('KeyW')-held('KeyS'),l=held('KeyD')-held('KeyA'),v=held('Space')-held('KeyQ');
   const depth=sea-cam.position.y;
   oxygen=clamp(oxygen+dt*(depth<1.15?13:-(.68+.034*depth+.21*Math.abs(f))),0,100);
   if(oxygen<=0)auto=true;
   if(auto)vec.set(0,1,0);else vec.set(l*c(yaw)-f*s(yaw)*c(pitch),v+f*s(pitch),-l*s(yaw)-f*c(yaw)*c(pitch)).clampLength(0,1);
   speed.lerp(vec.multiplyScalar(3.68),1-Math.exp(-dt*5));
   cam.position.addScaledVector(speed,dt);
   const P=cam.position;P.y=clamp(P.y,.84,13.68);P.x=clamp(P.x,-19,19);P.z=clamp(P.z,-19,18);
   if(Math.abs(P.x)<8&&Math.abs(P.z+9+P.x*.26)<2.38&&P.y<3.68)P.y=3.68;
   cam.rotation.set(pitch+.006*s(t*1.7),yaw,-.014*l,'YXZ');
   arrow.hidden=auto;
   arrow.textContent=next?(near<2.65?'可回收 · ':Math.abs(diff)<.28?'◆　':diff>0?'◀　':'▶　')+next.n+'　'+near.toFixed(1)+' m':'回收完成 · 按 R 返航';
   take.classList.toggle('gold',near<2.65);
   a.stats('潜探　/　遗物 '+collected+' / 3　·　氧气 '+Math.ceil(oxygen)+'%',auto?'向水面上浮':depth.toFixed(1)+' m　·　'+Math.floor(elapsed)+' 秒',oxygen/100);
   a.hint(framed&&!a.state.turtle?'发现绿海龟　·　按 C 拍照收藏':'拖动转向　·　WASD 游动　·　Q 下潜　·　空格上浮　·　定位后按住 W 靠近');
   if((auto||collected===3)&&P.y>13.52){
     cam.position.set(0,13.65,6.5);cam.lookAt(0,2.9,-6);
     done=true;arrow.hidden=true;take.hidden=scan.hidden=true;ascend.textContent='重新下潜 R';
     a.stats('平安返航 · '+Math.floor(elapsed)+' 秒','回收 '+collected+' / 3 件',collected/3);
     if(collected===3){
       a.state.dive=Math.min(a.state.dive||Infinity,Math.ceil(elapsed));a.save();a.stamp('reef');
       a.hint('三件遗物均已带回　·　最佳 '+a.state.dive+' 秒');
     }else a.hint('已返回水面　·　重新下潜可再次搜寻三件遗物');
   }
 };
}

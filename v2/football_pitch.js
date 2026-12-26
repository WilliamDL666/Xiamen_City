import {newKit,standGeometry} from './football_kit.js?v=1012';
import {speedTrail} from './court_motion.js?v=1012';

// 沿球门后网织一张动态网格，冲击波从落点向外扩散，边缘固定。
// 使用进球快照，回弹和落地只作用于转播，不干扰下一轮的判定坐标。
function goalImpact(T,root){
  const w=42,h=13,count=(w+1)*(h+1),geo=new T.BufferGeometry(),edges=[];
  const pos=new T.BufferAttribute(new Float32Array(count*3),3);
  pos.setUsage(T.DynamicDrawUsage);
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
    const n=j*(w+1)+i;
    if(i<w)edges.push(n,n+1);
    if(j<h)edges.push(n,n+w+1);
  }
  geo.setIndex(edges);geo.setAttribute('position',pos);
  const mat=new T.LineBasicMaterial({color:0xfff7d1,transparent:true,depthWrite:false});
  const net=new T.LineSegments(geo,mat);
  net.visible=net.frustumCulled=false;
  root.add(net);
  let last,impactZ,impactY,start;
  return sceneTime=>{
    const {celebration:scene,time}=sceneTime;
    net.visible=false;
    if(!scene)return;
    const b=scene.ball,t=time-scene.start;
    if(last!==scene){
      last=scene;
      impactZ=b.z;
      impactY=Math.min(1.98,b.h+.225);
      start=Math.abs(b.x);
    }
    const sign=Math.sign(b.x);
    const hit=Math.max(0,t-.11);
    const bend=.67*Math.sin(24*hit)*Math.exp(-hit*5);
    const travel=Math.min(1,t/.11);
    b.x=sign*(start+(54.47-start)*travel+Math.max(0,bend)-Math.min(.93,hit*2.55));
    b.h=Math.max(0,impactY-.225-4.9*hit*hit);
    if(t<.07||t>.69)return;
    net.visible=true;
    mat.opacity=Math.min(.9,(t-.07)*15,(.69-t)*3);
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
      const z=7.32*i/w-3.66,y=1.98*j/h;
      const d=Math.hypot(z-impactZ,y-impactY),age=hit-.075*d;
      const edge=Math.min(1,i*.7,(w-i)*.7,j*.8,(h-j)*.8);
      const impulse=age>0?Math.sin(24*age)*Math.exp(-5*age-d*.94)*edge:0;
      pos.setXYZ(j*(w+1)+i,sign*(54.7+.67*impulse),y,z);
    }
    pos.needsUpdate=true;
  };
}

// 比赛层与体育中心的草坪、球门、弯道看台同坐标。场外时不保留纹理和实例。
export function venue(T,root,stands=true) {
  let seed=802;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function board(w,h,paint){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    paint(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map;
  }
  const pitch=board(2014,1311,(q,w,h)=>{
    for(let n=0;n<16;n++){
      const x=w*n/16;
      q.fillStyle=n%2?'#57a853':'#4c994e';q.fillRect(x,0,w/16+1,h);
    }
    // 割草纹沿边线交错，保留球路和白线的可读性。
    for(let j=0;j<10;j++){
      q.fillStyle=j%2?'#152f501f':'#fffbe406';q.fillRect(0,j*h/10,w,h/10+.7);
    }
    const edge=q.createRadialGradient(w*.5,h*.45,w*.12,w*.5,h*.48,w*.59);
    edge.addColorStop(0,'#9bdf6912');edge.addColorStop(1,'#06423451');
    q.fillStyle=edge;q.fillRect(0,0,w,h);
    for(let n=0;n<165000;n++){
      q.fillStyle=rand()<.6?'#10492714':'#fdf59724';
      q.fillRect(rand()*w,rand()*h,1.4,rand()*6+.6);
    }
    const light=q.createLinearGradient(0,0,w*.22,h);
    light.addColorStop(0,'#e5dd7526');light.addColorStop(.42,'#e1cf730f');light.addColorStop(1,'#13455b38');
    q.fillStyle=light;q.fillRect(0,0,w,h);
    q.translate(w/2,h/2);q.scale(19,19);q.lineWidth=.145;
    q.strokeStyle=q.fillStyle='#ffffec';
    const pi=Math.PI;
    function arc(x,y,r,a=0,b=pi*2,dot=false){
      q.beginPath();q.arc(x,y,r,a,b);if(dot)q.fill();else q.stroke();
    }
    q.strokeRect(-52.5,-34,105,68);q.fillRect(-.076,-34,.152,68);
    arc(0,0,9.15);arc(0,0,.2,0,2*pi,true);
    for(const s of [1,-1]){
      q.save();q.scale(s,1);
      q.strokeRect(36,-20.16,16.5,40.32);q.strokeRect(47,-9.16,5.5,18.32);
      const a=Math.acos(5.5/9.15);
      arc(41.5,0,9.15,pi-a,pi+a);arc(41.5,0,.18,0,2*pi,true);
      arc(52.5,-34,1,pi/2,pi);arc(52.5,34,1,pi,pi*1.5);
      q.restore();
    }
  });
  const turf=new T.Mesh(new T.PlaneGeometry(106,69).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map:pitch,roughness:1}));
  turf.material.userData.noToy=true;
  turf.receiveShadow=true;
  turf.position.y=-.014;root.add(turf);
  const ad=board(1024,88,(q,w,h)=>{
    q.fillStyle='#122d49';q.fillRect(0,0,w,h);
    for(let i=0;i<14;i++){
      q.fillStyle=i%3?'#ff813b':'#00c4ca';
      q.beginPath();q.moveTo(24*i,h);q.lineTo(24*i+63,0);q.lineTo(24*i+80,0);q.lineTo(24*i+17,h);q.fill();
    }
    q.textAlign='center';q.fillStyle='#fff1d5';q.font='900 48px "Microsoft YaHei"';
    q.fillText('鹭 岛 足 球 联 赛    /    XIAMEN',695,62);
  });
  const strips=new T.InstancedMesh(new T.PlaneGeometry(11.7,1),new T.MeshBasicMaterial({map:ad}),12);
  const tmp=new T.Object3D();
  let n=0;
  // 避开近边线视野，给摄影机留出退让空间。
  for(let i=-4;i<=4;i++){
    tmp.position.set(i*11.87,.51,-36);tmp.updateMatrix();strips.setMatrixAt(n++,tmp.matrix);
  }
  strips.count=n;root.add(strips);
  // 远边线两队的遮棚、替补椅、补给箱。球员机位靠近时也能看清结构。
  const pieces=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.64}),168);
  let used=0;
  const tile=(x,y,z,w,h,d,c,rx=0)=>{
    tmp.position.set(x,y,z);tmp.rotation.set(rx,0,0);tmp.scale.set(w,h,d);tmp.updateMatrix();
    pieces.setMatrixAt(used,tmp.matrix);pieces.setColorAt(used++,new T.Color(c));
  };
  for(const s of [-1,1]){
    const mid=13*s,tint=s<0?0xe84f20:0x077aaa;
    tile(mid,2.58,-37.93,10.26,.14,2.85,0x163246,-.088);
    tile(mid,2.66,-36.51,10.29,.24,.081,tint);
    tile(mid,1.16,-39.11,10.15,2.3,.088,0x304c63);
    for(let k=-5;k<6;k+=2)tile(mid+k,1.26,-39.03,.083,2.56,.094,0xf3be70);
    for(let k=-6;k<=6;k++){
      const x=mid+.713*k;
      tile(x,.47,-37.8,.614,.135,.62,tint);tile(x,.232,-37.91,.17,.47,.17,0x163246);
      tile(x,.91,-38.09,.588,.84,.15,tint,-.12);tile(x,1.31,-38.138,.585,.045,.144,0xffeccc);
    }
    tile(mid-s*5.6,.29,-37.49,.95,.57,.61,tint);tile(mid-s*5.6,.6,-37.49,.97,.102,.65,0xf1eaca);
  }
  tmp.rotation.set(0,0,0);tmp.scale.set(1,1,1);
  pieces.count=used;root.add(pieces);
  // 利用看台的实际下沿、台阶间距与高差批绘观众。
  const clock={value:0},cheer={value:0},color=new T.Color();
  if(stands){
  const mat=new T.MeshStandardMaterial({roughness:.93,vertexColors:newKit});
  const crowd=new T.InstancedMesh(newKit?standGeometry(T,false):new T.IcosahedronGeometry(.3,0),mat,newKit?8000:18000);
  const heads=newKit?new T.InstancedMesh(standGeometry(T,true),mat,8000):crowd;
  let headCount=0;
  const palette=['#ff8843','#fff1d1','#3a5991','#f4cb4a','#de4a28','#f0f8ef','#185773'];
  n=0;
  for(let i=0;i<32;i++)for(let along=-109;along<=109;along+=.91){
    const radius=48.76+(.5+i)*.9;
    const a=Math.max(0,Math.abs(along)-42.195)/48.76;
    const x=a?Math.sign(along)*(42.195+radius*Math.sin(a)):along;
    const side=radius*Math.cos(a);
    if(rand()<.18||Math.abs(along)%12<1.25||x*x/10609+side*side/8649>.96)continue;
    const y=(i+1)*.45;
    tmp.position.set(x,y+.46,-side);
    if(newKit){tmp.rotation.y=-Math.atan2(x,side);tmp.scale.set(.32,.42,.3);}
    else tmp.scale.set(1.12,1.67,.92);
    tmp.updateMatrix();crowd.setMatrixAt(n,tmp.matrix);crowd.setColorAt(n++,color.set(palette[Math.floor(rand()*palette.length)]));
    tmp.position.y+=.52;
    if(newKit){
      tmp.scale.setScalar(.227);
      tmp.updateMatrix();
      heads.setMatrixAt(headCount,tmp.matrix);
      heads.setColorAt(headCount++,color.set(['#ffcd99','#f8b183','#ba7251','#f7c19e'][Math.floor(rand()*4)]));
      continue;
    }
    tmp.scale.setScalar(.78);
    tmp.updateMatrix();crowd.setMatrixAt(n,tmp.matrix);crowd.setColorAt(n++,color.set(rand()>.3?'#422c2a':'#c9875e'));
  }
  crowd.count=n;root.add(crowd);
  if(newKit){heads.count=headCount;root.add(heads);tmp.rotation.y=0;}
  crowd.material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{gameTime:clock,cheering:cheer});
    s.vertexShader='uniform float gameTime,cheering;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float row=instanceMatrix[3].x*.22+instanceMatrix[3].z*.37;
      float hop=max(0.,sin(row+gameTime*6.));
      transformed.y+=(.036*sin(row+gameTime*2.)+.38*hop*cheering)/max(.1,instanceMatrix[1].y);`);
  };
  }
  // 四角旗面从杆顶往外传递波纹。
  const poles=new T.InstancedMesh(new T.CylinderGeometry(.027,.031,1.65,7),new T.MeshStandardMaterial({color:'#fbf3db'}),4);
  const pennants=[];
  for(const x of [-52.5,52.5])for(const z of [-34,34]){
    tmp.position.set(x,.82,z);tmp.scale.setScalar(1);tmp.updateMatrix();
    poles.setMatrixAt(pennants.length,tmp.matrix);
    const flag=new T.Mesh(new T.PlaneGeometry(.58,.39,12,3).translate(.29,0,0),
      new T.MeshStandardMaterial({color:x<0?'#ff6721':'#ffcd34',side:T.DoubleSide}));
    flag.position.set(x,1.44,z);
    flag.rotation.y=x<0?2.6:-.57;
    pennants.push(flag);root.add(flag);
  }
  root.add(poles);
  const scraps=new T.InstancedMesh(new T.PlaneGeometry(.065,.14),new T.MeshBasicMaterial({side:T.DoubleSide}),108);
  root.add(scraps);scraps.frustumCulled=false;
  const stream=Array.from({length:108},(_,i)=>({
    u:rand(),v:rand(),az:rand()*2*Math.PI,lag:rand()*.44,side:i%2?1:-1
  }));
  const bits=new T.InstancedMesh(new T.TetrahedronGeometry(.027),new T.MeshBasicMaterial(),48);
  root.add(bits);bits.frustumCulled=false;
  for(let i=0;i<48;i++)bits.setColorAt(i,color.set(i%2?'#9bbe58':'#358952'));
  for(let i=0;i<108;i++)scraps.setColorAt(i,color.set(['#ff6414','#ffc02e','#34c8dd','#fff1c3'][i%4]));
  const impact=goalImpact(T,root),trail=speedTrail(T,root,.104,0xff8736,.15);
  const point=new T.Vector3();
  let lastTime=0;
  function update(m){
    impact(m);
    const {ball}=m;
    const flying=!m.owner&&!m.restart&&Math.hypot(ball.vx,ball.vz)>15.5;
    trail.update(m.time-lastTime,point.set(ball.x,ball.h+(newKit?.155:.225),ball.z),flying?ball:null);
    lastTime=m.time;
    const scene=m.celebration,t=m.time;
    clock.value=t;
    cheer.value=scene?Math.min(1,(t-scene.start)*5):0;
    for(const flag of pennants){
      const pos=flag.geometry.attributes.position;
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i);
        pos.setZ(i,x*(.22*Math.sin(11*x-t*6)+.082*Math.sin(19*x-t*7)));
      }
      pos.needsUpdate=true;
    }
    scraps.count=bits.count=0;
    if(scene){
      const p=scene.players[scene.index];
      for(const k of stream){
        const a=t-scene.start-k.lag;
        if(a<0)continue;
        const y=.24+(4.85+3.4*k.u)*a-4.25*a*a;
        if(y<.02)continue;
        tmp.position.set(p.x+k.side*(2.2-a*(.62+k.v*1.67)),y,p.z+Math.cos(k.az)*1.38);
        tmp.rotation.set(k.az+7*a,4*a,k.u+9*a);tmp.updateMatrix();
        scraps.setMatrixAt(scraps.count++,tmp.matrix);
      }
      scraps.instanceMatrix.needsUpdate=true;
    }else{
      for(const p of m.players){
        if(p.red||p.keeper||Math.hypot(p.x-m.ball.x,p.z-m.ball.z)>13)continue;
        const fast=Math.hypot(p.vx,p.vz)>7.45;
        if(!fast&&!p.strike)continue;
        for(let i=0;i<(p.strike?14:5)&&bits.count<48;i++){
          const k=stream[i],a=(t*3.45+k.v)%1,trail=.23+a*(fast?.91:.34);
          tmp.position.set(p.x-Math.sin(p.yaw)*trail+.29*Math.cos(k.az),
            .045+Math.sin(a*Math.PI)*(.1+.21*k.u),p.z-Math.cos(p.yaw)*trail+.27*Math.sin(k.az));
          tmp.rotation.set(k.az+t*7,t*3,k.u+t*4);tmp.updateMatrix();
          bits.setMatrixAt(bits.count++,tmp.matrix);
        }
      }
      bits.instanceMatrix.needsUpdate=true;
    }
  }
  const close=()=>{pitch.dispose();ad.dispose();trail.close()};
  close.update=update;return close;
}

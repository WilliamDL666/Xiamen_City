// 湖滨南路总院。以路口为局部原点，+x 沿街向东，-z 朝筼筜湖。
// 轮廓对照 map.json 原建筑足迹、2025 年门急诊项目公开资料，按游戏车行尺度留出落客带。
import {fitout} from './arcade_kit.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';
const X=237,Z=-3355,A=.283,C=Math.cos(A),S=Math.sin(A),P=Math.PI;
const at=(x,z)=>[X+x*C+z*S,Z+z*C-x*S];
const door=(x,z,yaw=P)=>[...at(x,z),yaw+A];
export const hospitalSite={
  go:door(12,-1),out:door(12,-21.9),er:door(-31,-21.9),
  ward:door(110,-55.8),drop:door(-31,-14,-P/2),
  medical:door(113,-112.6),exam:door(187,-91.6),
  service:door(29,-97.1),history:door(129,-11.1)
};
export function hospitalClears(x,z){
  if(x<100||x>460||z< -3610||z> -3315)return false;
  const u=(x-X)*C-(z-Z)*S,v=(x-X)*S+(z-Z)*C;
  return u>=-86&&u<=211&&v<=4&&v>=-159-.21*u;
}
export function buildHospitalSite(ctx){
  const T=ctx.THREE,root=new T.Group(),buildings=[],Y=ctx.ground(X,Z);
  root.name='厦门大学附属中山医院 · 湖滨南路总院';
  root.position.set(X,Y,Z);root.rotation.y=A;ctx.scene.add(root);
  const q=fitout(T,root,'总院楼群'), D=fitout(T,root,'近景 · 分流区'), glow=kitchen(T);
  const b=q.box,t=D.box,portals=[];
  const navy='#19405b',teal='#008684',white='#fffcf1',ice='#d7e2e7',steel='#8399a8',red='#c53d49';
  const stop=(x,z,w,d,h=3,map=false,y=-.2)=>{
    const p=[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]].map(([a,c])=>at(a,c));
    const xs=p.map(v=>v[0]),zs=p.map(v=>v[1]);
    const col={p,y0:y+Y,y1:h+Y,bb:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
    ctx.colliders.push(col);if(map)buildings.push([...p,p[0]]);
  };
  // 基地位于地形 2m 平台，北界退离湖岸步道，南口保留既有双向车道。
  b(63,-.57,-69,282,.59,142,'#c0c9c9');
  b(103,-.58,-157,202,.60,34,'#88a16a');
  b(6, .02,-13,150,.019,10,'#6d7b87');
  b(-7,.04,-4,11,.012,15,'#6d7b87');
  b(68,.02,-76,10,.019,131,'#72828b');
  b(136,.02,-46,125,.019,10,'#72828b');
  // 玻璃竖梃、石材挑檐和屋面机组保留实体轮廓。连续窗格并入单个批次。
  const skin=curtain(T,root,ctx.U?.uNight);
  function block(x,z,w,d,n,y,step,c,mode='ward'){
    const h=step*n,end=y+h,main=mode==='clinic',newWing=main||mode==='tower';
    b(x,y,z,w,h,d,c);
    stop(x,z,w+.35,d+.35,end,!y,y-.1);
    const sides=[[x,z+d/2,w,0],[x+w/2,z,d,P/2],[x,z-d/2,w,P],[x-w/2,z,d,-P/2]];
    for(let j=0;j<n;j++){
      const f=y+step*j;
      const paired=newWing&&j%2===0&&j<n-1, ht=paired?step*2:step;
      const base=main&&!j?.04:.76,win=ht-base-(newWing?1.04:.68);
      for(let k=0;k<4;k++){
        const [u,v,l,a]=sides[k],sa=Math.sin(a),ca=Math.cos(a);
        const span=l-(newWing?.15:2.1);
        if(!j&&k===0&&(main||mode==='entrance'))continue;
        skin.row(u+sa*.055,f+base,v+ca*.055,span,win,a,Math.round(span/(newWing?4.05:4.5)),paired?2:1);
        b(u+sa*.125,f+base-.11,v+ca*.125,span+.12,.18,.31,steel,a);
        if(paired)b(u+sa*.09,f+step,v+ca*.09,span,.28,.17,'#526574',a);
      }
      if(paired)j++;
    }
    for(const [u,v,l,a] of sides){
      const sa=Math.sin(a),ca=Math.cos(a);
      const bays=Math.round(l/(newWing?4.05:9));
      for(let i=0;i<=bays;i++){
        const dx=(i/bays-.5)*(l-(newWing?.21:1.88)),depth=newWing?.53:.42;
        const tone=newWing?(i%4?'#8d9293':'#d5cec0'):white;
        const f=main&&a===0?9.4:mode==='entrance'&&a===0?step:0;
        b(u+dx*ca+sa*.18,y+f,v-dx*sa+ca*.18,newWing?.175:.68,h-f,depth,tone,a);
        if(newWing)t(u+dx*ca+sa*.455,y+f,v-dx*sa+ca*.455,.068,h-f,.04,ice,a);
      }
    }
    const parapet=mode==='tower'?4.1:main?2.8:1;
    b(x,end,z,w+.6,parapet,d+.6,c);
    b(x,end+parapet-.14,z,w+.98,.17,d+.98,white);
    b(x,end+parapet,z,w-.62,.05,d-.62,'#93a0a2');
    b(x,end+parapet,z-1,w*.36,2.4,d*.33,ice);
    b(x,end+parapet+2.4,z-1,w*.36+.45,.23,d*.33+.5,steel);
    for(let j=0;j<4;j++){
      const u=x-w*.32+4.7*(j%2),v=z+(j<2?1:-1)*d*.29;
      b(u,end+parapet,v,3.6,1.7,3.2,ice);
      q.tube(u,end+parapet+1.7,v,1.29,.19,navy,9);
      q.tube(u,end+parapet+1.9,v,.4,.18,steel,7);
      for(let k=0;k<5;k++)t(u,end+parapet+.3+k*.22,v+1.65,3.2,.13,.1,steel);
    }
  }
  const granite='#ecdfce';
  block(0,-54,110,60,9,0,4.7,granite,'clinic');
  block(0,-68,84,30,13,42.3,3.86,'#f2eee4','tower');
  block(111,-74,66,32,17,0,3.72,'#e3c9b0','entrance');
  block(113,-128,84,26,12,0,3.8,'#f3e5ce');
  block(29,-116,60,33,10,0,3.83,'#e4d9c4');
  block(187,-131,35,74,9,0,3.75,ice);
  block(181,-73,42,27,6,0,3.8,ice);
  block(129,-23,52,19,4,0,3.83,'#ecd9bd');
  block(-31,-119,41,19,6,0,3.2,'#e7c5a9');
  block(-69,-69,12,74,6,0,3.2,'#f2d4be');
  for(const s of [-1,1]){
    b(s*34,43,-68,8,52.4,31,'#d4dfe0');
    b(s*34,43,-68,5.8,50,31.35,'#3e6379');
    for(let j=-2;j<=2;j++)b(s*34+j*1.28,43,-68,.19,50,31.68,ice);
    q.sign(0,92.17,-68+s*15.44,47,4.51,'厦门大学附属中山医院','#f6efe2','#aa282e',s===1?0:P);
    b(s*27,45.1,-37,9,3.3,6,ice);
    for(let j=0;j<9;j++)t(s*27,45.34+j*.31,-33.92,8.6,.14,.2,steel);
  }
  for(const [x,z,h,id,name] of [[111,-58,64,1,'外科病房大楼'],[113,-115,46,2,'内科病房大楼'],[187,-94,34,3,'体检中心'],[29,-99.5,39,4,'综合楼'],[129,-13.5,16,5,'振河楼']]){
    b(x,h-2.32,z+.61,19,2.6,.73,granite);
    q.sign(x,h-2.28,z+1,18.9,2.52,id+' 号楼  ·  '+name,granite,'#973823');
    b(x-12,h-6,z+.61,4,6,.76,teal);q.sign(x-12,h-5.9,z+1.02,4,5.81,''+id,teal);
    if(id===1)continue;
    t(x,0,z+.65,8.5,3.55,1.21,navy);
    t(x,3.38,z+1.7,11,.42,4.3,ice);
    D.sign(x,3.34,z+3.88,9,.52,name,navy);
    for(const dx of [-3,-2.05,2.05,3])t(x+dx,.08,z+1.29,.87,2.98,.1,'#689aa5');
    t(x,.1,z+1.3,3.32,2.95,.1,'#25455a');
    t(x,3.06,z+1.37,3.32,.22,.18,teal);
    portals.push([x,z+1.47,1.55,teal]);
    stop(x,z+.6,8.5,1.63,3.8);
  }
  // 多层医技连廊跨越相邻内街，底层净空让救护车通过。
  function bridge(x,z,w,d){
    const along=w>d,l=Math.max(w,d),a=along?0:P/2;
    b(x,6,z,w,4.27,d,ice);b(x,5.69,z,w+.1,.34,d+.1,steel);
    for(const s of [-1,1]){
      skin.row(x+(along?0:s*(w/2+.04)),6.55,z+(along?s*(d/2+.04):0),l,2.97,a+(s>0?0:P),Math.ceil(l/3.3),1);
      for(let i=-l/2;i<l/2;i+=3.28)b(x+i*Math.cos(a)+s*Math.sin(a)*(w/2+.07),6,z-i*Math.sin(a)+s*Math.cos(a)*(d/2+.07),.13,4,.17,white,a);
    }
    stop(x,z,w,d,10.3,false,5.69);
  }
  bridge(66.5,-69,23.4,5.2);bridge(16,-91.75,5.2,16);bridge(65,-121,12.8,5.16);
  bridge(111,-102.5,6.4,25.6);bridge(162.25,-124,14.95,5.5);
  bridge(125,-45.25,5.8,26);
  // 道路一侧的石材大挑檐、两层通高门厅和成列圆柱。
  for(const [cx,z,w,h] of [[0,-24,110,9.4],[111,-58,66,3.72]]){
    skin.row(cx,.04,z+.05,w,h-.48,0,Math.round(w/3.7),h>5?2:1);
    for(let u=cx-w/2;u<=cx+w/2;u+=2.13)t(u,.06,z+.16,.089,h-.35,.19,navy);
    for(let j=1;j<h/1.74;j++)t(cx,1.74*j,z+.17,w,.09,.16,navy);
  }
  function gate(x,z,w,h,name,eng,tint){
    const depth=8.85,end=z+depth;
    b(x,h,z+depth/2,w,1.4,depth,granite);
    b(x,h-.16,z+depth/2,w+.12,.16,depth+.17,steel);
    D.panel([[x-w/2,h-.175,z],[x+w/2,h-.175,z],[x+w/2,h-.175,end],[x-w/2,h-.175,end]],'#706255');
    b(x,h+1.38,z+depth/2,w+.16,.22,depth+.19,white);
    q.sign(x,h,end+.06,Math.min(17,w-.1),1.38,name+'  '+eng,granite,tint);
    const poles=w>30?[-18,-10,-5.2,5.2,10,18]:[-8,8];
    for(const dx of poles){
      const u=x+dx;
      q.tube(u,.03,end-2,.47,h,granite,14);
      D.tube(u,.04,end-2,.52,.55,steel,14);
      D.tube(u,.58,end-2,.53,.057,white,14);
      D.tube(u,h-.6,end-2,.51,.5,ice,14);
      stop(u,end-2,1.06,1.06,h);
    }
    for(let u=x-w/2+1;u<x+w/2;u+=2.5){
      t(u,h-.22,z+depth/2,.061,.05,depth,'#c1afa2');
      for(const v of [1.3,4.2,7.1])glow.tube(u,h-.232,z+v,.14,.04,'#fff7dc',8);
    }
    for(const dx of [-4,0,4]){
      const u=x+dx;
      t(u,0,z+.63,4.02,3.45,.8,navy);
      t(u,.05,z+1.08,2.2,2.65,.044,'#264158');
      portals.push([u,z+1.37,1.03,tint]);
      for(const v of [-.72,-.36,.36,.72])glow.box(u+v,2.4,z+1.17,.12,.065,.06,'#fffabc');
      for(const s of [-1,1]){
        const a=u+1.52*s;
        t(a,.03,z+1.15,.98,2.73,.12,'#7fb6c2');
        t(a,1.32,z+1.24,1.02,.24,.11,tint);
        for(let j=-1;j<=1;j++)t(a+.25*j,1.39,z+1.31,.09,.09,.045,white);
        t(u+1.02*s,.08,z+1.23,.055,2.59,.09,ice);
        t(a,2.44,z+1.22,.98,.027,.07,white);
      }
      glow.box(u,2.58,z+1.07,1.95,.13,.05,'#ffefb6');
      D.sign(u,2.84,z+1.24,3.84,.53,dx===0?name:dx<0?'↑  入口   IN':'↓  出口   OUT',tint);
    }
    t(x,3.4,z+.65,12.9,.2,1.37,white);
    t(x,.07,z+1.87,12.6,.017,1.35,'#705f53');
    stop(x,z+.64,12.2,1.39,3.64);
    if(h>5){
      for(const s of [-1,1]){
        const u=x+s*7.49;
        t(u,1.62,z+.52,2.22,1.42,.23,navy);D.sign(u,1.75,z+.65,2.02,1.18,name,tint,white,0,eng);
        D.plant(u,.04,z+1.33,1.35);
      }
    }
  }
  gate(12,-24,43,7.1,'门  诊','OUTPATIENT','#972335');
  gate(-31,-24,24,5.05,'急  诊','EMERGENCY',red);
  gate(110,-58,22,4.13,'住 院 部','INPATIENT',navy);
  // 沿街院名墙、分诊牌。
  b(36,.02,-2,31,2.52,.87,'#dbc8ab');
  b(36,2.54,-2,31.34,.18,.96,granite);
  q.sign(36,.27,-1.52,30.9,2.2,'厦门大学附属中山医院','#ecd9bd','#99602b');
  stop(36,-2,31,.9);
  function post(x,z,title,sub,tint){
    t(x,0,z,2.53,4.26,.39,navy);t(x,.1,z,2.82,.26,.63,steel);
    t(x,3.95,z,2.61,.29,.42,tint);
    D.sign(x,2.5,z+.21,2.46,1.16,title,tint,white,0,sub);
    D.sign(x,1.76,z+.21,2.46,.65,'门诊大厅   ↑',navy);
    D.sign(x,1.1,z+.21,2.46,.65,'急诊入口   ←',navy);
    D.sign(x,.44,z+.21,2.46,.65,'住院部      →',navy);
    stop(x,z,2.54,.6,4.26);
  }
  post(4,-3,'院区导览','INFORMATION',teal);post(59,-3,'住院部  →','INPATIENT',navy);
  post(-19,-5,'←  急 诊','EMERGENCY',red);
  plaza(D,glow,stop);
  ambulance(D,glow,stop,-45,-14);
  for(const [x,z,r,tint] of portals){
    t(x,.066,z+1.68,2*r,.023,2.9,'#526776');
    for(const s of [-1,1])for(let i=0;i<2;i++){
      const v=z+.9+i*.84;
      glow.box(x+.19*s,.092,v,.55,.009,.082,white,-s*.65);
    }
  }
  skin.flush();q.flush();D.flush();
  const slide=portals.map(([x,z,r,c])=>slidingDoor(T,D.root,x,z,r,c));
  const bright=glow.mesh(true);D.root.add(bright);
  // 外场人流与室内共用角色和步幅。换乘道、三道门及救护车泊位留空。
  const crowd=new T.Group();root.add(crowd);
  let walkers,clock=0;
  function visitors(dt,near){
    crowd.visible=near;if(!near)return;
    if(!walkers){
      const folk=makeFolk(T);
      folk.crowd(crowd,[[37.36,3],[38.64,2],[77.7,2]].map(([x,v])=>({x,z:-6.77,y:.04,ry:P,v})),'sit');
      folk.crowd(crowd,[[-39.6,-21.6,.92,1],[-38.6,-21.1,-2,4],[3.7,-21.91,2.2,4],[4.77,-21.94,-1.2,7],[119,-55.4,-2.7,1],[19.5,-2.41,-2.8,7]]
        .map(([x,z,ry,v])=>({x,y:.06,z,ry,v})));
      walkers=folk.crowd(crowd,[{x:26,y:.05,z:-20,v:9},{x:-27,y:.05,z:-20,v:10}],'walk');
    }
    clock+=Math.min(.1,dt||0);
    for(let i=0;i<2;i++){
      const a=clock*.147+i*3.6,u=Math.cos(a);
      walkers.set(i,(i?-19:28)+8.7*Math.sin(a),.051,-20.34+.64*u,Math.atan2(8.7*u,-.64*Math.sin(a)),1,Math.sin(clock*6.6)*Math.abs(u));
    }
  }
  const frame=dt=>{
    const a=ctx.camera.position;
    const d2=(a.x-X)**2+(a.z-Z)**2+a.y*a.y;
    root.visible=d2<2800**2;D.root.visible=d2<380**2;
    if(!root.visible)return;
    visitors(dt,d2<245**2);
    if(d2<380**2&&ctx.__P){
      const p=ctx.__P,x=p.x-X,z=p.z-Z;
      for(const f of slide)f(x*C-z*S,x*S+z*C,p.y-Y,dt);
    }
    const n=ctx.U?.uNight?.value??0;
    for(const m of [q.root.children[0],D.root.children[0]])m.material.color.setRGB(1-.75*n,1-.688*n,1-.51*n);
  };
  (ctx.onFrame??=[]).push(frame);frame();
  return {root,buildings};
}

// 同一面玻璃仅一个四边形；白昼天空、入夜室内两张共用程序窗带用同一套坐标。
export function curtain(T,root,night){
  const xyz=[],uv=[],index=[];
  function row(x,y,z,w,h,a,n,m){
    const ca=Math.cos(a),sa=Math.sin(a),start=xyz.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      xyz.push(x+ca*w*(u-.5),y+h*v,z-sa*w*(u-.5));uv.push((n*u+start/4%8)/8,(m*v+Math.floor(start/13)%4)/4);
    }
    index.push(start,start+1,start+2,start,start+2,start+3);
  }
  function paint(dusk){
    const cv=document.createElement('canvas');cv.width=1024;cv.height=512;
    const g=cv.getContext('2d');
    for(let j=0;j<4;j++)for(let i=0;i<8;i++){
      const value=(i*17+j*5+i*j*9)%13,lit=dusk&&value>4;
      g.save();g.translate(128*i,128*j);
      const glass=g.createLinearGradient(0,0,0,128);
      const tint=lit?(value%2?['#ab8770','#fff0c5','#9d9891']:['#8cabc8','#d6eee2','#6e8591']):dusk?['#162641','#1b4264','#19364c']:['#284352','#709cb4','#aad3db'];
      for(let k=0;k<3;k++)glass.addColorStop(k/2,tint[k]);
      g.fillStyle=glass;g.fillRect(0,0,128,128);
      g.fillStyle=dusk?'#16193459':'#27445a54';g.fillRect(2,6,124,8+value*2);
      g.fillStyle='#dceffb39';g.beginPath();g.moveTo(4,120);g.lineTo(90,5);g.lineTo(121,5);g.lineTo(36,120);g.fill();
      if(value>6){
        g.fillStyle='#f5edd93d';g.fillRect(2,4,32,121);
        for(let k=4;k<=30;k+=5){g.fillStyle='#ffe4bc48';g.fillRect(k,5,2,117);}
      }
      if(lit){g.fillStyle='#fffada';g.fillRect(49,12,49,4);g.fillStyle='#1c334858';g.fillRect(6,99,82,23);}
      const strip=(x,y,w,h)=>{
        g.fillStyle=dusk?'#172442':'#203447';g.fillRect(x,y,w,h);
        g.fillStyle=dusk?'#49607f':'#c5d4dc';g.fillRect(x,y,w>h?w:1,h>w?h:1);
      };
      strip(1,0,4,128);strip(39,0,3,128);strip(86,0,3,128);
      strip(0,3,128,4);strip(0,91,128,3);strip(0,122,128,6);
      if(value%3===1){g.fillStyle='#18354b85';g.fillRect(44,96,40,24);strip(43,96,42,4);}
      g.restore();
    }
    const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
    return map;
  }
  function flush(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);
    const mat=new T.MeshBasicMaterial({map:paint(false),toneMapped:false});
    mat.userData.noToy=true;
    const soft=paint(true);
    mat.onBeforeCompile=s=>{
      s.uniforms.glassNight={value:soft};s.uniforms.clinicTime=night??{value:0};
      s.fragmentShader='uniform sampler2D glassNight; uniform float clinicTime;\n'+s.fragmentShader.replace('#include <map_fragment>',
        'diffuseColor *= mix(texture2D(map,vMapUv),texture2D(glassNight,vMapUv),clinicTime);');
    };
    const mesh=new T.Mesh(geo,mat);mesh.name='门急诊及病区 · 玻璃幕墙';root.add(mesh);
  }
  return {row,flush};
}

function plaza(q,g,stop){
  const {box:b,oval:o,tube:t,sign:s}=q,white='#fdf6de',teal='#006c7a',ink='#283e55',amber='#f8ba56',stone='#d9c5a9';
  // 湖滨南路中分带开口对准原路网；跨车道斑马线、进出双箭头。
  for(const [x,z] of [[12,-13],[-31,-13],[110,-46]])
    for(let i=-4;i<=4;i++)b(x,.063,z+i*1.07,5,.013,.5,white);
  for(const x of [-54,-47,-20,-12,1,23,31,39,47,55,62])b(x,.061,-13.2,3,.013,.136,white);
  for(const [x,z,d] of [[-18,-11,1],[-21,-16,-1],[32,-15,1],[46,-11,-1],[88,-46,1]]){
    b(x,.06,z,2.1,.011,.25,white);
    for(const a of [1,-1])b(x+.78*d,.06,z+.29*a,.93,.012,.22,white,.7*a*d);
  }
  for(const z of [-18,-8])for(const [x,w] of [[-61,13],[-20,14],[1,6],[40,45]])b(x,.04,z,w,.14,.21,stone);
  for(let j=-3;j<=2;j++)b(j*10+16,.04,-5.5,.028,.014,15,'#9fada9');
  for(let j=0;j<8;j++)b(3,.04,-j*2.7,122,.014,.031,'#adb9b6');
  for(const [x,z,w,d]of [[-71,-19,7,21],[90,-19,15,6],[176,-18,36,22],[146,-101,26,12],[46,-92,14,9],[71,-148,136,9]]){
    b(x,.05,z,w,.36,d,stone);b(x,.41,z,w-.36,.08,d-.36,'#76a157');stop(x,z,w,d,.57);
  }
  function hedge(x,z,w){
    b(x,.04,z,w,.37,1.67,stone);b(x,.41,z,w-.26,.42,1.55,'#31684a');
    for(let k=0;k<w;k+=1.26){
      const u=x-w*.5+k+.55;
      o(u,.81,z,.76,.4,.82,k%2>.9?'#668b35':'#67964b',5);
      o(u,.92,z+.47,.53,.23,.31,k%2<.8?'#e75768':'#ffac6b',5);
    }
    stop(x,z,w,1.67,1.1);
  }
  hedge(36,-.65,32);hedge(-42,-3,37);hedge(88,-1,24);hedge(141,-1,64);
  hedge(-48,-20,10);hedge(45,-21,13);hedge(92,-54,17);
  function tree(x,z,k){
    const h=4.2+Math.sin(x)*1.1;
    q.tube(x,.07,z,1.16,.015,'#646a62',9);t(x,.07,z,.219,h,'#71523c',7);
    for(let j=0;j<5;j++){
      const u=x+1.57*Math.cos(j*2.4),v=z+Math.sin(j*2.4)*1.38;
      if(j%2)q.beam(x,h*.51,z,u,h+.37,v,.106,'#705341',5);
      o(u,h+j*.32,v,1.94,1.43,1.85,(k%4===0?['#bc4a71','#ec817e','#f5af8e']:['#246d5b','#36814f','#76a53e'])[j%3],6);
    }
    stop(x,z,.58,.58,h);
  }
  for(const [j,x] of [-61,-53,-40,-24,24,52,76,92,102,119,137,156,173,191].entries())tree(x,-5,j+1);
  for(let j=0;j<20;j++)tree(-61+j*13.49,-136-Math.max(0,j-5)*1.35,j);
  for(let j=0;j<6;j++)tree(199,-76-j*15,j);
  for(const x of [-59,38,53,78,93,124,138,153,168,183]){
    q.bench(x,.05,-6.77,2.82);stop(x,-6.77,2.9,.73,.6);
    if(x<180){
      t(x+2,.04,-6.73,.102,4.78,ink,7);t(x+2,4.64,-6.73,.37,.19,ink,9);
      t(x+2,.06,-6.73,.19,.54,ink,9);g.tube(x+2,4.34,-6.73,.25,.29,'#ffefc7',7);
      stop(x+2,-6.73,.3,.3,4.8);
    }
  }
  // 路缘防撞球和无障碍引导，保持门前步行带净宽。
  for(const x of [-53,-51,-49,-43,-40,-37,-35,-27,-25,-23,-20,-17,0,3,6,18,21,24,27,30,33]){
    o(x,.33,-18.53,.31,.31,.31,'#82919c',8);t(x,.08,-18.53,.19,.15,'#6f777b',8);stop(x,-18.53,.49,.49,.64);
  }
  for(const x of [8,-34]){
    b(x,.076,-20.08,.51,.018,4.26,amber);
    for(let j=-2;j<=2;j++)b(x+j*.088,.095,-20.07,.034,.015,4.26,'#ffdf9e');
  }
  // 挡墙与通透铁艺围栏，南面共留三处步行口。
  function fence(x,z,w,a=0){
    const c=Math.cos(a),r=Math.sin(a);
    b(x,0,z,w,.43,.52,stone,a);
    for(const h of [.54,1.74])b(x,h,z,w,.092,.104,teal,a);
    for(let i=-w/2;i<=w/2;i+=.64)b(x+i*c,.39,z-i*r,.058,1.37,.058,teal,a);
    for(let i=-w/2;i<=w/2;i+=6.4)b(x+i*c,.1,z-i*r,.37,1.85,.37,stone,a);
    stop(x,z,a?.55:w,a?w:.55,1.92);
  }
  fence(-77,-71,137,P/2);fence(203,-87,172,P/2);fence(101,-173,202);
  fence(-39,-140,76);fence(.4,-156,33,P/2);
  fence(-68,1,16);fence(138,1,127);
  // 车位和落客亭
  for(let j=0;j<10;j++){
    const x=78+j*2.8;
    b(x,.044,-99,.09,.012,5.5,white);
    b(x+1.4,.06,-101,1.96,.16,.19,'#deb457');
  }
  b(87,.05,-27,4.52,3.07,3.83,stone);b(87,1.13,-27,4.58,1.43,3.91,'#367086');
  b(87,3.06,-27,5.41,.44,4.74,teal);s(87,3.07,-24.57,4.8,.44,'停车服务   P',teal);
  stop(87,-27,4.62,4,3.5);
}

function ambulance(q,g,stop,x,z){
  const {box,sign}=q,red='#c22c3f',blue='#227faa',ice='#eff4f0',rubber='#263347',glass='#347089';
  const b=(u,y,v,w,h,d,c)=>box(x+u,y,z+v,w,h,d,c);
  b(0,.35,0,5.78,.77,2.08,ice);b(-.8,1.12,0,4.1,1.52,2.08,ice);
  b(1.66,1.09,0,1.13,1.28,2.02,glass);b(1.48,2.35,0,1, .13,2.06,ice);
  b(.76,2.64,0,.49,.17,1.67,blue);b(-1.01,2.64,0,1.7,.11,1.3,'#c1d4dd');
  b(2.89,.49,0,.08,.38,1.23,rubber);
  for(const a of [-1,1]){
    b(2.9,.74,.83*a,.09,.18,.37,'#fff2bb');
    b(-2.92,1.05,.9*a,.08,.55,.23,red);
    b(-.27,.76,1.056*a,5.25,.2,.043,red);
    b(-.27,.61,1.056*a,5.25,.058,.044,blue);
    b(1.02,1.18,1.053*a,.12,1.35,.075,ice);
    b(2.18,1.14,1.041*a,.12,1.27,.14,ice);
    b(1.88,1.35,1.18*a,.27,.31,.14,rubber);
    b(-1.89,1.29,1.064*a,1.48,.8,.053,glass);
    sign(x-.03,1.21,z+1.073*a,1.43,1.07,'120',ice,blue,a>0?0:P);
    for(const u of [-1.79,1.89]){
      const r=.434;
      for(let i=0;i<12;i++){
        const p=j=>[x+u+r*Math.cos(j*P/6),.48+r*Math.sin(j*P/6)];
        q.panel([[...p(i),z+.86*a],[...p(i+1),z+.86*a],[...p(i+1),z+1.12*a],[...p(i),z+1.12*a]],rubber);
      }
      q.oval(x+u,.48,z+a*1.12,.434,.46,.07,rubber,12);
      q.oval(x+u,.48,z+a*1.19,.264,.28,.06,'#c4d0d5',10);
      q.oval(x+u,.48,z+a*1.25,.085,.09,.037,rubber,7);
    }
    g.box(x+.76,2.68,z+a*.56,.51,.13,.49,'#59c9ff');
  }
  stop(x,z,5.93,2.46,2.81);
}

// 移门扇、窄铝框和防撞条做在同一网格上。门后的碰撞由实际建筑负责。
export function slidingDoor(T,parent,x,z,r,color,clear=false){
  const k=kitchen(T),b=k.box,al='#b7d3d8';
  for(const y of [.09,2.7])b(0,y,0,r,.084,.093,al);
  for(const side of [-1,1]){
    b(side*(r/2-.023),.1,0,.045,2.6,.084,al);
    b(side*(r/2-.086),.25,0,.035,2.34,.048,'#f9ffff');
  }
  if(!clear)b(0,.14,0,r-.05,2.56,.035,'#5393a8');
  b(0,1.16,0,r,.195,.092,color);
  for(let j=-2;j<=2;j++)b(j*r*.164,1.226,0,.065,.065,.099,'#ffffff');
  const leaf=k.mesh(true),other=leaf.clone();
  if(clear){
    const pane=new T.Mesh(new T.BoxGeometry(r-.05,2.53,.036),new T.MeshBasicMaterial({color:'#80ceeb',opacity:.21,transparent:true,depthWrite:false}));
    pane.position.y=1.4;leaf.add(pane);other.add(pane.clone());
  }
  parent.add(leaf,other);
  let f=0;
  const move=()=>{leaf.position.set(x-f-r*.5,0,z);other.position.set(x+f+r*.5,0,z);};
  move();
  return (u,v,y,dt)=>{
    const goal=Math.abs(y)<3&&Math.abs(u-x)<r+1.32&&Math.abs(v-z)<4.2?r:0;
    if(f===goal)return;
    const max=(dt||.016)*7;
    f=Math.max(f-max,Math.min(f+max,goal));move();
  };
}

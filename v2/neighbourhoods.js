// 近处保留阳台、窗台、生活物件和门牌；远景只留楼体、窗带和楼顶。所有邻居楼仅做外立面。
import {fitout} from './arcade_kit.js?v=927';
import {makeFolk} from './toyfolk.js?v=927';
import {estates} from './neighbourhood_plan.js?v=927';

const {PI:pi,sin,cos}=Math,ivory='#fbecd4',ink='#253e52',gold='#dba25d',wood='#9a5e3b',green='#286452',roof='#4c575c';
const offset=(x,z,a,u,v)=>[x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)];
function neighbour(q,p,row,index,near,luminous){
  const [x,z,w,d,n,num,a=0]=row,old=p.old,high=n>9,fh=high?3.18:3.04,H=fh*n;
  const tint=(old?['#e6c798','#c38465','#e3b98c','#dfd6b6']:['#c2c6ca','#d2bfab','#b1bcc5','#cabfab'])[index%4];
  const bay=high?5.16:3.7,count=Math.max(2,Math.floor(w/bay)),step=(w-.6)/count;
  const b=(u,y,v,W,h,D,c)=>{const [U,V]=offset(x,z,a,u,v);q.box(U,y,V,W,h,D,c,a);};
  const at=(u,v)=>offset(x,z,a,u,v);
  if(!near){
    b(0,-.21,0,w,H+.24,d,tint);b(0,0,0,w+.28,.62,d+.25,high?'#685f59':'#928065');
    b(0,H,0,w+.71,.42,d+.73,ivory);
    if(old){
      for(let j=0;j<7;j++)b(0,H+.41+j*.23,0,w+.9-j*.44,.24,(d+1.14)*(1-j*.143),j%2?'#a34b32':'#c7623f');
      b(0,H+1.94,0,w-1.02,.22,.41,ivory);
    }else{
      b(0,H+.4,0,w-.21,.66,d-.54,'#647184');
      b(-w*.15,H+.98,0,w*.46,3.21,d*.64,'#64778c');
      b(-w*.15,H+4,0,w*.48,.41,d*.66,ivory);
    }
    for(const side of [-1,1])for(let i=0;i<count;i++){
      const u=(i+.5-count/2)*step,v=side*(d/2+.08);
      if(high)b(u-step*.48,.36,v,.34,H+.13,.6,ivory);
      for(let j=0;j<n;j++){
        if(side>0&&j===0&&Math.abs(u)<3.1)continue;
        const lit=((j*23+i*17+index*13+side*7)%11+11)%11;
        const pane=high?.87:.68,h=high?2.42:1.83,y=j*fh+(high?.41:.84);
        b(u,y,v,pane*step,h,.18,lit%2?'#47738b':'#6995a7');
        if(lit<4&&luminous){
          const [X,Z]=at(u,v+side*.103);
          luminous.box(X,y,Z,pane*step,h,.033,lit===0?'#ffe2a2':lit===1?'#ffd193':'#ffe1bb',a);
        }
      }
    }
    for(const side of [-1,1])for(let j=0;j<n;j++){
      b(side*(w/2+.05),j*fh+.86,0,.14,1.87,d*.4,'#40728b');
      b(side*(w/2+.084),j*fh+.84,0,.141,2,.17,ivory);
    }
    return;
  }
  const edge=d/2;
  for(let j=0;j<n;j++){
    const h=j*fh,front=edge+.26;
    for(const s of [-1,1])b(0,h+.18,s*front,w+.46,.17,.86,high?ivory:'#957e6a');
    for(let i=0;i<count;i++){
      const u=(i+.5-count/2)*step;
      if(!j&&Math.abs(u)<3.1)continue;
      b(u,h+(high?.41:.84),front,.063,high?2.41:1.8,.09,ink);
      b(u,h+2.26,front,step*(high?.87:.68),.062,.09,ivory);
      if(!j)continue;
      if(high){
        if(i===0||i===count-1||i===2){
          b(u,h+.055,front+.41,step,.22,1.48,ivory);
          b(u,h+.28,front+1.11,step-.15,.82,.13,(i+j)%3?'#6994a5':'#86a5af');
          b(u,h+1.12,front+1.11,step,.085,.15,ink);
          for(let k=-1;k<=1;k++)b(u+k*step*.47,h+.3,front+1.13,.07,.86,.081,ink);
          if(j%4===1){
            b(u-.9,h+1.13,front+.92,1.62,.21,.32,'#aa5c45');
            b(u-.9,h+1.34,front+.92,1.65,.28,.36,'#467650');
          }
        }
      }else{
        b(u,h+.41,front+.21,step*.83,.18,.81,ivory);
        for(const k of [-4,-3,-2,-1,0,1,2,3,4])b(u+step*k*.093,h+.59,front+.59,.042,2.17,.042,'#79857e');
        for(const r of [.69,1.56,2.69])b(u,h+r,front+.59,step*.8,.049,.072,ink);
        if((i+j)%3===0){
          b(u,h+2.59,front+.81,step*.78,.035,.071,wood);
          for(let k=-1;k<=1;k++)b(u+k*.68,h+1.91,front+.81,.54,.69,.11,[ivory,'#df7155','#74aaba'][k+1]);
        }else if((i+j)%3===1){
          b(u+.64,h+.63,front+.88,.96,.67,.53,'#c6baa8');
          for(let k=-2;k<3;k++)b(u+.64,h+.94+k*.10,front+1.16,.73,.038,.04,'#725d53');
        }else{
          b(u,h+.64,front+.74,1.94,.3,.36,'#b1663a');
          b(u,h+.94,front+.74,1.98,.4,.38,'#578145');
          for(let k=-2;k<3;k++)b(u+k*.39,h+1.22,front+.9,.25,.18,.27,k%2?'#ee4e78':'#c23e56');
        }
      }
    }
  }
  const v=edge+.24;
  b(0,.01,v,3.51,2.83,.49,old?green:ink);
  for(const s of [-1,1]){
    b(s*.81,.16,v+.28,1.44,2.41,.07,old?'#436858':'#b6b5a1');
    b(s*.15,.84,v+.33,.067,.75,.11,gold);
    b(s*1.88,.08,v+.29,.21,2.8,.28,ivory);
    b(s*1.88,1.54,v+.48,.16,.84,.11,'#ffe2a1');
  }
  b(0,2.82,v+.71,4.91,.33,2.11,old?'#988675':gold);
  b(0,2.11,v+1.63,3.94,.73,.19,ink);
  for(const side of [-1,1]){
    // 单元门旁门禁、瓷砖门楣、信箱和小盆栽。
    b(side*2.47,.06,v+.16,.98,.76,.49,old?'#ae5a3c':'#907965');
    b(side*2.47,.79,v+.16,1.03,.09,.54,ivory);
    const [px,pz]=at(side*2.47,v+.16);
    q.oval(px,1.09,pz,.49,.4,.47,'#437e4a',7);
    for(let i=-1;i<=1;i++)for(let j=0;j<3;j++){
      const u=side*(2.47+i*.311);
      b(u,1.53+j*.29,v+.08,.29,.27,.16,old?'#7f9185':'#b69167');
      b(u,1.72+j*.29,v+.19,.21,.043,.04,ink);
    }
    b(side*1.46,1.11,v+.35,.16,.38,.08,ink);
    b(side*1.46,1.32,v+.393,.111,.09,.042,'#86b484');
    for(let i=0;i<3;i++)b(side*.72,.37+i*.29,v+.34,1.02,.12,.05,old?'#326356':'#8d9f99');
    b(side*1.06,2.71,v+1.26,.76,.11,.19,'#ffe8bf');
  }
  b(0,.016,v+1.01,4.03,.089,1.59,'#c6b29e');
  b(0,.105,v+.8,2.6,.047,.75,old?'#9a7451':'#6f6862');
  const [U,V]=at(0,v+1.74);
  q.sign(U,2.14,V,3.86,.68,old&&n<5?num+'人家':num+' 号楼',ink,ivory,a);
}


// 同一庭院的铺装、卵石拼花、阴影与花圃合在一张局部底图，进入附近才绘制。
// 从各矩形和花圃外缘计算 UV，同高的相接地砖只画一次。
function courtyard(T,s,q,pads,trees){
  if(!pads.length)return;
  const {old,gardens=[]}=s.spec;
  let seed=Math.round(2913+s.X*71+s.Z*43);
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const ext=(a,b,sign)=>Math[sign>0?'max':'min'](...pads.map(p=>p[a]+sign*p[b]/2));
  const x0=ext(0,2,-1),z0=ext(1,3,-1),w=ext(0,2,1)-x0,d=ext(1,3,1)-z0;
  const canvas=document.createElement('canvas'),scale=Math.min(21,1152/Math.max(w,d));
  canvas.width=Math.ceil(scale*w);canvas.height=Math.ceil(scale*d);
  const c=canvas.getContext('2d');
  c.scale(canvas.width/w,canvas.height/d);c.translate(-x0,-z0);
  const ellipse=(x,z,a,b,color,angle=0)=>{
    c.beginPath();c.ellipse(x,z,a,b,angle,0,pi*2);c.fillStyle=color;c.fill();
  };
  const tiles=old?['#cbb9a1','#dbcaae','#d3c1a7','#d1bfab','#e2d3bc','#d9cfae']:['#d3cfc3','#ded7cc','#cbc9be','#d1cabe','#ebe2ce','#dbd6c9'];
  c.fillStyle=old?'#a99f8c':'#aaa99f';c.fillRect(x0,z0,w,d);
  const span=old?.74:1.22,step=old?.48:.64;
  for(let j=0;j*step<d;j++)for(let i=0;(i-j%2*.5)*span<w;i++){
    c.fillStyle=tiles[Math.floor(rnd()*tiles.length)];
    c.fillRect(x0+(i-j%2*.5)*span,z0+j*step,span-.024,step-.027);
  }
  for(const [x,z,a,b] of pads){
    for(const [r,t,k] of [[.14,.29,old?'#a57b5d':'#8b9392'],[.39,.055,'#9b704a']]){
      c.strokeStyle=k;c.lineWidth=t;c.strokeRect(x-a/2+r,z-b/2+r,a-2*r,b-2*r);
    }
  }
  // 铺装分缝和深色截水带。
  for(let a=x0+4.7;a<x0+w;a+=7.25){
    c.fillStyle='#837d7160';c.fillRect(a,z0,.11,d);
    c.fillStyle='#ffffff9c';c.fillRect(a+.11,z0,.056,d);
  }
  for(let a=z0+5.4;a<z0+d;a+=7.25){
    c.fillStyle='#837d7160';c.fillRect(x0,a,w,.11);
    c.fillStyle='#ffffff9c';c.fillRect(x0,a+.11,w,.056);
  }
  if(s.spec.water){
    const [x,z]=s.spec.water;
    for(const [r,t,col] of [[.22,.38,'#938578'],[.56,.16,'#d8be86'],[.8,.08,'#897662']]){
      c.beginPath();const R=old?4.2:s.bridge.r+.64;
      c.ellipse(x,z,R+r,R*(old?.78:.5)+r,0,0,pi*2);c.strokeStyle=col;c.lineWidth=t;c.stroke();
    }
  }
  // 曲线草坪，石材收边。保留花木之间可走的草地。
  for(const [x,z,a,b,yaw=0] of gardens){
    const points=Array.from({length:44},(_,i)=>{
      const v=i*pi/22,dr=1+.07*cos(3*v+x)+.041*sin(5*v-z)+.09*cos(2*v+x*.3);
      return [cos(v)*a*dr,sin(v)*b*dr];
    });
    c.save();c.translate(x,z);c.rotate(-yaw);
    c.beginPath();points.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v));c.closePath();
    c.lineWidth=.53;c.strokeStyle='#786d618e';c.stroke();
    c.lineWidth=.35;c.strokeStyle=old?'#d59465':'#f2dfbb';c.stroke();
    c.clip();c.fillStyle=old?'#8dba58':'#77ae61';c.fill();
    c.lineWidth=.55;c.strokeStyle='#285d3d64';c.stroke();
    for(let j=0;j<a*b*3.5;j++){
      const u=(rnd()*2-1)*a,v=(rnd()*2-1)*b;
      ellipse(u,v,.21+.6*rnd(),.18+.36*rnd(),j%2?'#46843a26':'#c1dd692d');
    }
    c.restore();
  }
  for(const [x,z,a,b,,ca,sa] of s.obs){
    const A=-Math.atan2(sa,ca);
    if(a+b>10||a*b<.16)continue;
    if(a*b>2.9){
      c.save();c.translate(x+.26,z+.19);c.rotate(A);
      c.fillStyle='#27394739';c.fillRect(-a,-b,2*a,2*b);c.restore();
    }
    ellipse(x,z,a*1.21,b*1.15,'#262f3d42',A);
  }
  for(const [x,z,r] of trees){
    ellipse(x+.86*r,z+.52*r,3.04*r,2.58*r,'#20354542',.34);
    for(let j=0;j<90;j++){
      const a=j*2.4,k=3.02*r*Math.sqrt(rnd());
      ellipse(x+r*.85+cos(a)*k,z+.52*r+.81*sin(a)*k,(.12+.76*rnd())*r,(.18+.59*rnd())*r,j%9?'#20364a30':'#ffebad75',a);
    }
    for(let j=0;j<13;j++){
      ellipse(x+(rnd()*2-1)*r*3.4,z+(rnd()*2-1)*r*3.1,.13,.057,j%2?'#d7a54b':'#978348',rnd()*pi);
    }
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const g=new T.BufferGeometry(),xyz=[],uv=[],index=[];
  for(const [j,[x,z,a,b]] of pads.entries()){
    for(const [u,v] of [[x-a/2,z-b/2],[x-a/2,z+b/2],[x+a/2,z+b/2],[x+a/2,z-b/2]]){
      xyz.push(u,.067+j*.002,v);uv.push((u-x0)/w,1-(v-z0)/d);
    }
    const i=4*j;index.push(i,i+1,i+2,i,i+2,i+3);
  }
  g.setIndex(index);g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const m=new T.MeshBasicMaterial({map,toneMapped:false});m.userData.noToy=true;
  const p=new T.Mesh(g,m);p.name='石板路与树荫';q.root.add(p);s.paving=m;
}


// 榕荫下是分段花境，近侧压低避免遮住行人和小桥。高木和设施通过 block 单独设碰撞。
function shrubs(s,q){
  const {old,gardens=[]}=s.spec;
  const colors=old?['#c75243','#f9b740','#feeab0','#d63f6c']:['#da3466','#f68fa3','#fff3d3','#e04c80'];
  for(const [j,[x,z,a,b,A=0]] of gardens.entries()){
    const k=Math.min(1,Math.min(a,b)*.46),angle=x*.7+z*.3;
    for(let i=0;i<13;i++){
      const t=angle+i*.217,r=.64+.086*cos(5*t+z);
      const [u,v]=offset(x,z,A,a*r*cos(t),b*r*sin(t));
      const h=k*(.32+.19*cos(i*.93+x)),w=Math.min(.6,.21+.076*(a+b));
      q.oval(u,.14+h*.5,v,w,h,w*.9,i%4===1?'#42724d':i%2?'#74a644':'#227653',6);
      if(i%3===2||i===0){
        const t=angle+i*1.33;
        for(let l=0;l<4;l++){
          const R=.078+.041*cos(l*2.41),B=t+l*2.3;
          q.oval(u+.25*cos(B),.14+h*1.28+.081*sin(B),v+.25*sin(B),R*1.51,R,R*1.39,colors[(j+l%2)%4],4);
        }
      }
    }
    for(let i=0;i<5;i++){
      const t=angle-i*.27,r=.57;
      const [u,v]=offset(x,z,A,a*r*cos(t),b*r*sin(t));
      q.oval(u,.14,v,.43,.12+.096*cos(i*3.2),.39,['#8c9883','#b6b29a','#83947a'][i%3],5);
    }
    for(let i=0;i<4;i++){
      const [u,v]=offset(x,z,A,a*.3*cos(i+angle),b*.31*sin(i+angle));
      for(let n=0;n<5;n++){
        const t=n*1.257+i,p=.24+.1*cos(t+i);
        q.panel([[u-.06,.09,v],[u+.14*cos(t),.24,v+.13*sin(t)],[u+p*cos(t),.39+.2*cos(t),v+p*sin(t)],[u+.062,.12,v]],n%2?'#327653':'#90b84d');
      }
    }
  }
}

// 共用的小区构件以门外步行范围为单位合批。住处本体、院门和电梯均由原模块管理。
function garden(ctx,s,q,lights){
  const {box:b,tube:t,oval:o,sign,beam}=q,{spec:p,people,seats,block}=s;
  const old=p.old,theme=old?green:'#43515a',honey='#ffe3a3';
  const pads=[],trees=[...(p.canopy||[])];
  function resident(x,z,v,ry=0,sit=false,scale=1){
    (sit?seats:people).push({x,z,y:.09,v,ry,s:scale});
  }
  function tree(x,z,r=1){
    trees.push([x,z,r]);
    const H=4.1*r;
    t(x,0,z,.26*r,H,wood,7);
    for(let j=0;j<7;j++){
      const a=j*2.39,u=x+cos(a)*1.69*r,v=z+sin(a)*1.69*r,h=H+j*.41*r;
      beam(x,H*.56,z,u,h,v,.121*r,wood,5);
      o(u,h,v,1.79*r,1.43*r,1.74*r,j%2?'#306a50':'#519049',7);
      o(u,h+.83*r,v,1.51*r,.93*r,1.44*r,j%2?'#6a9c47':'#79ad58',6);
    }
    block(x,z,.59,.59,H);
  }
  function flowers(x,z,l=3){
    b(x,.01,z,l,.46,.95,old?'#aa7754':'#c8b799');
    b(x,.47,z,l+.09,.1,1.04,ivory);
    for(let i=0;i<l;i+=.59){
      const u=x-l/2+i+.26;
      o(u,.72,z,.48,.39,.51,'#368058',6);
      for(let j=-1;j<=1;j++)o(u+.19*j,.94+.09*cos(i*5+j),z+.18,.19,.17,.21,j===1?ivory:i%3>1?'#dd4776':'#f49562',5);
    }
    block(x,z,l,.98,.84);
  }
  function bollard(x,z){
    t(x,0,z,.14,.74,ink,8);t(x,.68,z,.19,.29,honey,8);t(x,.98,z,.22,.08,theme,8);
    lights.tube(x,.68,z,.194,.29,honey,8);block(x,z,.22,.22,1);
  }
  function paving(x,z,w,d,color){
    pads.push([x,z,w,d]);
    b(x,.013,z,w,.036,d,color);
  }
  function seat(x,z,l=3){
    q.bench(x,.06,z,l);b(x,.57,z-.29,l,.32,.11,wood);block(x,z,l,.73,.9);
  }
  if(s.id==='conrad'){
    // 酒店入口与环路之间只有约 1.6 米宽。保持车道及无障碍落客线净空。
    for(const side of [-1,1]){
      const x=side*6.1;
      b(x,0,.29,.36,3.85,.46,'#6e5340');
      b(x,1.19,.55,.19,1.88,.15,honey);lights.box(x,1.2,.64,.16,1.86,.04,honey);
      for(let i=0;i<3;i++)q.plant(side*(4.29+i*.59),.01,.31,.64);
      block(side*4.89,.31,1.72,.48,.91);
      block(x,.29,.36,.46,3.85);
    }
    b(0,3.64,.95,13.26,.29,2.18,theme);b(0,3.73,2.06,13.24,.15,.1,gold);
    b(0,3.82,1.83,9.33,1.1,.28,ink);sign(0,3.87,1.99,9.2,.97,'康莱德　·　空中大堂',ink,honey);
    for(let i=-4;i<=4;i++)t(i*1.15,3.58,1.36,.12,.08,honey,8);
    resident(-3.85,1.14,2,.78);resident(3.54,1.08,6,-.6);
    return;
  }
  if(s.id==='bnb'){
    // 沙坡尾保留既有小院的摆放区域，只沿两侧巷道添住户。
    paving(-9,-5,8,4.1,'#d3bc9c');seat(-10,-4);resident(-10,-4,5,.21,true);
    flowers(-11,-5.6,4);tree(-15,-5.2,.79);flowers(5,-5.1,4.5);
    b(-8,0,.93,.15,3.65,.15,wood);b(7,0,.93,.15,3.65,.15,wood);
    for(let j=-7;j<=6;j++){
      beam(j,3.3+.005*j*j,.93,j+1,3.3+.005*(j+1)**2,.93,.025,wood,4);
      if(j%2===0){
        o(j,3.04+.005*j*j,.93,.23,.31,.22,'#e64a2e',9);
        t(j,2.64+.005*j*j,.93,.064,.21,gold,6);
      }
    }
    block(-8,.93,.15,.15,3.65);block(7,.93,.15,.15,3.65);
    resident(5.2,-2.9,7,-.74);
    return {pads,trees};
  }
  if(s.id==='lianban'){
    paving(0,-20,39,24,'#e2cdae');paving(18,5,9,26,'#d3bc9b');paving(7,18,35,5,'#dbc3ac');
    flowers(9,-10,6);flowers(-11,-32,7);flowers(16,13,4);
    for(const x of [-18,16])tree(x,-22,1.27);
    tree(19,1);tree(15,19,.88);
  }else if(s.id==='jinshang'){
    paving(-13,-13,50,7,'#dcc49e');paving(-22,-24,14,21,'#ddc9ab');paving(-8,-39,38,15,'#d9be96');
    flowers(2,-16,8);flowers(-23,-31,8);flowers(-36,-10,6);
    for(const x of [-28,-17,6])tree(x,-33);
    tree(-18,-11,.84);
  }else if(s.id==='dijing'){
    paving(-4,19,45,25,'#dbc7ac');paving(2,4,16,4,'#e6d7bd');
    flowers(-9,8,9);flowers(15,5,7);tree(-21,12,1.16);tree(17,13);tree(-6,31);
  }else if(s.id==='taiwan'){
    paving(75,-3,22,20,'#d6bd93');paving(56,7.9,62,2.7,'#cfb184');
    flowers(42,7.4,7.8);flowers(31,7,5);tree(65,2);tree(85,-6,1.11);
    // 沿小区车道标出原模型中十二栋相邻独栋的门牌，主宅仍是 18 号。
    for(const [j,[u,v]] of [[-21,1],[27,-1],[48,0],[-21,30],[3,31],[26,30],[49,31],[72,30],[3,60],[26,61],[49,60],[72,61]].entries()){
      b(u+5.7,0,5.11-v,1.34,1.46,.46,theme);
      sign(u+5.7,.79,5.36-v,1.31,.54,(j<1?17:j+18)+' 号',theme,honey);
    }
  }else{
    if(s.id==='shangcheng'){
      paving(-1,-24,46,24,'#dfc9aa');paving(22,0,6,34,'#e3d1b2');
      flowers(13,-36,8);flowers(-14,-12,6);tree(-20,-19,1.12);tree(20,-32,1.14);
      tree(18,-20);tree(-13,-31);
    }else{
      paving(-4,-27,62,31,'#dfd1b7');paving(-28,-4,6,23,'#dccaa8');
      flowers(5,-14,10);flowers(-26,-37,8);tree(-25,-27);tree(-27,-12);tree(14,-33,1.31);
      tree(30,-36);tree(7,-39);
    }
  }
  for(const item of p.grove||[])tree(...item);
  shrubs(s,q);
  for(const pt of [p.gate,p.notice]){
    const [x,z]=pt;
    b(x,0,z,4.32,1.75,.59,theme);b(x,1.73,z,4.58,.11,.69,gold);
    for(const a of [0,pi])sign(x,.51,z+.312*cos(a),4.13,1.02,p.title,theme,honey,a,p.floor);
    flowers(x,z+.89,4.62);
    block(x,z,4.45,.64,1.76);
    for(const i of [-1,1])bollard(x+2.62*i,z);
  }
  const [x,z]=p.bench;
  if(old){
    // 大榕树下的象棋亭、棋子与坐着聊天的住户。
    for(const u of [-2,2])for(const v of [-1.7,1.7]){
      b(x+u,0,z+v,.26,2.92,.26,'#c99c6c');block(x+u,z+v,.28,.28,3);
    }
    for(let i=0;i<6;i++)b(x,2.9+.21*i,z,5.5-i*.87,.23,4.81-.72*i,i%2?'#a0553a':'#c37241');
    t(x,.05,z,.26,.68,ivory);b(x,.72,z,1.44,.1,1.02,'#dfa863');
    for(let j=0;j<9;j++)b(x-.44+.11*j,.82,z,.009,.006,.91,wood);
    for(let j=0;j<10;j++)b(x,.82,z-.45+j*.1,.89,.006,.011,wood);
    for(let i=0;i<13;i++)t(x-.44+(i*5%9)*.11,.83,z-.45+(i*7%10)*.1,.044,.046,i%2?'#ac3028':ink,8);
    for(const s of [-1,1]){
      t(x+s*1.19,.05,z,.42,.48,ivory,8);resident(x+s*1.19,z,s<0?7:9,-s*pi/2,true);
    }
    block(x,z,3.09,1.07,1);
  }else{
    seat(x,z,4);resident(x-.7,z,6,.18,true);resident(x+.52,z,3,-.24,true);flowers(x,z-1.1,4.54);
    // 坐凳背后两根立柱支撑花架，柱脚收在花槽内，不占无障碍通道。
    for(const side of [-1,1]){
      const u=x+side*1.97;
      b(u,.51,z-1.11,.21,2.48,.21,wood);
      beam(u,2.08,z-1.12,u,2.92,z+.16,.079,wood,6);
    }
    for(let j=-1;j<=1;j++)b(x,2.9,z+j*.68-.41,5.03,.18,.14,wood);
    for(let i=-7;i<=7;i++){
      const u=x+i*.34;
      b(u,3.05,z-.358,.116,.15,2.64,'#a97450');
      for(const v of [z-.98,z+.34]){
        if((i*31+v)%4>3)continue;
        o(u,3.16,v,.41,.23+.067*sin(i*2.4),.63,i%2?'#447e41':'#286d47',6);
        if(i%3!==1)for(let j=0;j<3;j++)o(u+.153*(j-1),3.03+.076*sin(i+j),v+.46,.147,.107,.144,j%2?'#ef8ca7':'#d43e75',4);
      }
    }
    for(let i=-2;i<=2;i++)lights.tube(x+i*.89,2.794,z+.24,.086,.11,honey,6);
  }
  const [u,v]=p.shed;
  if(old){
    for(const side of [-1,1])b(u+side*3.41,0,v,.13,2.46,.16,ink);
    b(u,2.46,v,7.2,.17,2.66,'#497e7f');
    for(let j=0;j<5;j++){
      const X=u+j*1.34-2.7;
      for(const s of [-1,1])o(X,.34,v+s*.59,.13,.28,.28,ink,8);
      b(X,.46,v,.59,.34,1.16,[green,'#bb513a',ivory,ink,gold][j]);b(X,.8,v-.19,.52,.16,.78,ink);
      t(X,.65,v+.58,.06,.55,ink,7);b(X,1.18,v+.59,.61,.08,.09,ink);
    }
    block(u,v,7.24,1.95,2.7);
  }else{
    b(u,0,v,3.86,3.15,2.48,theme);
    for(let j=-1;j<=1;j++)for(const s of [-1,1]){
      b(u+j*1.19,.87,v+s*1.25,1.13,1.92,.1,'#7eb6c0');
      b(u+j*1.19,.89,v+s*1.31,1.1,.28,.04,'#476069');
    }
    b(u,3.13,v,4.72,.31,3.22,wood);b(u,3.42,v,4.83,.16,3.32,gold);
    sign(u,2.49,v+1.33,3.6,.56,'物业服务',theme,honey);
    for(const side of [-1,1]){
      b(u+side*1.94,.82,v,.091,1.93,1.93,'#7ca3a2');
      b(u+side*1.99,.88,v,.056,.33,1.94,'#546570');
      b(u+side*1.99,.81,v,.054,1.94,.065,ink);
      for(let k=-1;k<=1;k++)b(u+side*2.06,.14,v+k*.83,.11,2.99,.074,wood);
      sign(u+side*2.01,2.55,v,1.76,.42,'门　岗',theme,honey,side*pi/2);
    }
    sign(u,2.49,v-1.33,3.6,.56,'物业服务',theme,honey,pi);
    resident(u+2.66,v+1.02,2,-.87);
    block(u,v,3.88,2.51,3.62);
  }
  const [cx,cz]=p.water;
  if(old){
    t(cx,.069,cz,4.2,.027,'#5ca8ad',26,.78);
    for(const s of [-1,1])for(const i of [-1,1])t(cx+s*.75,.1,cz+i*.68,.09,2.71,gold,6);
    b(cx,1.4,cz,1.82,.21,1.61,'#43a7bc');b(cx,2.81,cz,2.45,.34,2.13,'#d94531');
    t(cx,3.14,cz,.73,.33,'#e7653d',8);
    for(let i=0;i<=10;i++){
      const f=i/10; b(cx+1+f*2.2,1.44-1.24*f,cz,.36,.17,1.17,'#ffba2b');
      b(cx-1-f*1.24,1.42-1.25*f,cz,.24,.11,1.14,'#ce7641');
    }
    resident(cx+2.1,cz+1.7,1,-1.8,false,.74);block(cx+.4,cz,5.67,1.52,3.5);
  }else pond(q,s,lights,cx,cz,s.id==='taiwan'?5.3:7.63);
  // 楼门口晾晒、收件和家长看护的位置避开住户的入户轴线。
  if(s.id==='lianban'){
    resident(16.1,-17,4,-1.31);resident(17,-16,1,-1.78,false,.77);
    seat(15,7,3);resident(15,7,9,0,true);
  }else if(s.id==='jinshang'){
    resident(-13,-42,7,1.13);resident(-11.6,-41,1,-1.93,false,.72);
    seat(-11,-33,3);resident(-11,-33,9,.14,true);
  }else{
    const [px,pz]=s.id==='hupan'?[8,-24]:s.id==='dijing'?[7,18]:s.id==='taiwan'?[69,-4]:[-5,-16];
    resident(px,pz,2,1.4);resident(px+1.47,pz+.42,6,-1.67);
    resident(px+.82,pz+1.12,3,-2.65,false,.69);
  }
  const [kx,kz]=p.kiosk;
  if(old){
    b(kx,0,kz,6.18,3.58,2.9,'#bc7d4b');b(kx,.49,kz+1.51,5.78,2.23,.27,ink);
    for(let i=-4;i<=4;i++){
      b(kx+i*.65,2.66,kz+2.09,.651,.29,1.26,i%2?'#ce5137':ivory);
      for(let j=0;j<3;j++)b(kx+i*.63,.81+j*.57,kz+1.71,.51,.42,.19,[gold,'#65b3b1','#e6ba75','#e25447'][Math.abs(i+2*j)%4]);
    }
    sign(kx,2.87,kz+1.47,5.92,.65,'街坊杂货铺',green,honey);block(kx,kz,6.3,3.47,3.62);
    // 柜台另一侧朝向院子，布置棚窗与买菜的果框。
    b(kx,.73,kz-1.51,5.48,1.81,.14,'#295c64');
    for(let i=-4;i<=4;i++){
      const X=kx+i*.61;
      b(X,2.45,kz-1.85,.63,.19,.99,i%2?'#326a61':'#fae7b2');
      b(X,2.21,kz-2.3,.63,.29,.09,i%2?'#326a61':'#fae7b2');
      for(let j=0;j<2;j++)b(X,.91+j*.64,kz-1.63,.52,.56,.13,['#df9b53','#8cba83','#f3d589','#be5c39'][Math.abs(i+2*j)%4]);
    }
    sign(kx,2.8,kz-1.47,5.91,.65,'街坊杂货铺',green,honey,pi);
    for(const a of [-1,1]){
      b(kx+a*3.12,.26,kz,.13,2.73,2.3,ivory);
      b(kx+a*3.19,1.08,kz,.056,1.31,1.88,'#508586');
      sign(kx+a*3.23,2.45,kz,2.12,.48,'鲜果　饮料',green,honey,a*pi/2);
      for(let j=-1;j<=1;j++)b(kx+a*3.2,1.06,kz+.63*j,.08,1.34,.068,ivory);
    }
    resident(kx+1.79,kz+2.78,7,-1.45);
  }else{
    // 取件格和快递柜沿院墙排布。
    b(kx,0,kz,4.5,2.36,1.09,theme);
    for(let i=-3;i<=3;i++)for(let j=0;j<4;j++)b(kx+i*.605,.19+j*.51,kz+.56,.579,.47,.098,(i+j)%3?'#d4c7ae':'#ac8864');
    sign(kx,2.22,kz+.62,4.54,.6,'邻里驿站',theme,honey);block(kx,kz,4.64,1.22,2.86);
  }
  return {pads,trees};
}

function pond(q,s,lights,x,z,r){
  const {tube:t,oval:o,beam,box:b}=q;
  for(const [w,h,c] of [[r+.62,.16,'#d5bb96'],[r,.19,'#448d96'],[r-.57,.202,'#5badac']])
    t(x,0,z,w,h,c,42,.5);
  // 水池短轴留出 2.4 米小桥，走路面只抬升 30 厘米。
  for(const side of [-1,1]){
    for(let i=0;i<8;i++){
      const d=(r-1.4)/8,u=1.4+(i+.5)*d;
      s.block(x+side*u,z,d,r*Math.sqrt(1-(u/r)**2),.8);
      const a=i*.729;
      o(x+side*u,.26,z+sin(a)*r*.25,.47,.083,.47,'#628058',6);
      if(i%3===0)o(x+side*u,.39,z+sin(a)*r*.25,.21,.14,.24,'#ee887b',6);
    }
    for(let i=0;i<=8;i++){
      const f=i/8,v=z+(f-.5)*(r+2.2),h=.17+.21*sin(pi*f);
      const u=x+side*1.25;t(u,h,v,.077,.84,ivory,8);t(u,h+.84,v,.11,.09,gold,8);
      if(i<8)beam(u,h+.74,v,u,.91+.21*sin(pi*(i+1)/8),v+(r+2.2)/8,.082,ivory,7);
    }
    s.block(x+side*1.25,z,.09,r+2.2,1.25);
    lights.box(x+side*1.26,.31,z,.073,.088,r,'#ffe3a3');
    for(let j=-3;j<=3;j++)o(x+side*(.83+.093*sin(j))*r,.44,z+j*.34,.76,.64,.74,j%2?'#667b76':'#8e9f8c',6);
  }
  for(let i=0;i<18;i++){
    const f=(i+.5)/18;
    b(x,.044,z+(f-.5)*(r+2.2),2.52,.097+.205*sin(pi*f),(r+2.2)/18+.017,i%2?'#c7a378':'#b38861');
  }
  s.bridge={x,z,r};
}

export function neighbourhoods(ctx){
  const T=ctx.THREE,areas=[];
  for(const [id,spec] of Object.entries(estates)){
    const {o:[X,Z,A],homes}=spec,Y=ctx.ground(X,Z),obs=[];
    const root=new T.Group();root.position.set(X,Y,Z);root.rotation.y=A;root.name=spec.title+' · 邻里';ctx.scene.add(root);
    const at=(x,z)=>offset(X,Z,A,x,z),local=(x,z)=>offset(0,0,-A,x-X,z-Z);
    const collider=(list)=>(x,z,w,d,h,a=0)=>list.push([x,z,w*.5+.19,d*.5+.19,h,cos(a),sin(a)]);
    const block=collider(obs);
    const s={id,spec,X,Y,Z,at,local,root,obs,block,seats:[],people:[]};areas.push(s);
    for(const [x,z] of spec.hide||[])ctx.city?.hideAt(x,z,.42);
    if(homes.length){
      const shells=fitout(T,root,'相邻住栋'),lit=fitout(T,root,'邻楼夜窗');
      for(const [i,row] of homes.entries()){
        const [x,z,w,d,n,,a=0]=row;
        neighbour(shells,spec,row,i,false,lit);
        block(x,z,w+.35,d+.62,n*3.21,a);
      }
      shells.flush();lit.flush();s.far=shells.root.children[0];s.lit=lit.root.children[0];
    }
    // 预热时按单栋、院落、铺装、合批拆分；生成中的组不挂入场景，不提前占用路面。
    function* buildSteps(){
      const staged=new T.Group(),q=fitout(T,staged,'院落与楼牌'),lamps=fitout(T,staged,'庭院灯');
      const pending=obs.slice(),draft={...s,obs:pending,block:collider(pending),people:[],seats:[]};
      for(const [i,row] of homes.entries()){
        neighbour(q,spec,row,i,true);
        yield;
      }
      const ground=garden(ctx,draft,q,lamps);
      yield;
      q.flush();lamps.flush();
      if(ground){
        yield;
        courtyard(T,draft,q,ground.pads,ground.trees);
      }
      yield;
      const crowd=new T.Group();
      for(const [people,pose] of [[draft.seats,'sit'],[draft.people,'stand']])if(people.length)makeFolk(T).crowd(crowd,people,pose);
      q.root.visible=lamps.root.visible=crowd.visible=false;
      root.add(q.root,lamps.root,crowd);
      obs.push(...pending.slice(obs.length));
      Object.assign(s,{detail:q.root,lamps:lamps.root,crowd,fixture:q.root.children[0].material,
        bridge:draft.bridge,paving:draft.paving,seats:draft.seats,people:draft.people});
      const host=s.seats[0]||s.people[0];
      if(host){
        const [x,z]=at(host.x,host.z);
        const label=id==='conrad'?'向礼宾问路':id==='bnb'?'问问老街坊':spec.old?'跟街坊聊聊':'向邻居打听';
        ctx.grounds?.gate(x,z,label,()=>ctx.toast(spec.title+'　·　'+spec.floor,ctx.homes?.byId(id)?.tip||
          (id==='conrad'?'从 3 号门乘电梯到 45 楼。':id==='bnb'?'挂红灯笼的那扇木门就是民宿。':'沿花园小径到海景大堂，坐观光电梯上楼。')),2.38,Y);
      }
    }
    let steps;
    s.part=()=>{
      if(s.detail)return;
      if(!steps)steps=buildSteps();
      if(steps.next().done)steps=null;
    };
    // 直接传送到家时，在首帧内补齐余下各步，保证摆件与阻挡同时出现。
    s.build=()=>{while(!s.detail)s.part();};
  }
  ctx.blockers.push((x,z,h)=>{
    for(const s of areas){
      if(Math.abs(x-s.X)>100||Math.abs(z-s.Z)>100||h<s.Y-1.4||h>s.Y+108)continue;
      const [u,v]=s.local(x,z);
      if(s.obs.some(([a,b,w,d,H,c,t])=>h<s.Y+H&&Math.abs((u-a)*c-(v-b)*t)<w&&Math.abs((u-a)*t+(v-b)*c)<d))return true;
    }
    return false;
  });
  ctx.surfaces.push((x,z,y)=>{
    for(const s of areas){
      if(!s.bridge||Math.abs(x-s.X)>100||Math.abs(z-s.Z)>100||Math.abs(y-s.Y)>2.9)continue;
      const [u,v]=s.local(x,z),p=s.bridge,t=(v-p.z)/(p.r+2.2);
      if(Math.abs(u-p.x)<1.28&&Math.abs(t)<.5)return s.Y+.141+.205*cos(pi*t);
    }
    return null;
  });
  let waiting=false;
  const idle=typeof requestIdleCallback==='function'?fn=>requestIdleCallback(fn,{timeout:180}):fn=>setTimeout(fn,30);
  const distance=(s,p)=>Math.hypot(s.X-p.x,s.Z-p.z,(s.Y-p.y)*.73);
  ctx.onFrame.push(()=>{
    const p=ctx.camera.position,n=ctx.U.uNight.value;
    let nearest,best=450;
    for(const s of areas){
      const d=distance(s,p);
      const present=d<1350;
      s.root.visible=!!present;
      if(!present)continue;
      if(s.far){
        s.far.material.color.setRGB(1-n*.72,1-n*.65,1-n*.43);
        s.lit.visible=n>.1;
        s.lit.material.color.setRGB(.36+n*.68,.44+n*.57,.49+n*.48);
      }
      if(!s.detail&&d<234)s.build();
      if(!s.detail){
        if(d<best){best=d;nearest=s;}
        continue;
      }
      s.detail.visible=d<234;s.crowd.visible=d<122;
      s.lamps.visible=n>.19&&s.detail.visible;
      if(s.detail.visible){
        if(s.paving)s.paving.color.setRGB(1-n*.66,1-n*.63,1-n*.45);
        s.fixture.color.setRGB(1-n*.52,1-n*.51,1-n*.36);
      }
    }
    // 每帧只为最近的一个社区排一次空闲任务，不为远景增加任何绘制。
    if(nearest&&!waiting){
      waiting=true;
      idle(deadline=>{
        waiting=false;
        if(nearest.detail||distance(nearest,ctx.camera.position)>=450)return;
        if(!deadline||deadline.didTimeout||deadline.timeRemaining()>3.5)nearest.part();
      });
    }
  });
  return areas;
}

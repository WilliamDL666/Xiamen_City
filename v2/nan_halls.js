// 五老峰下四座主殿和钟鼓楼。中轴取 world.lmk 的米制坐标。
// 形制参考厦门史志网 https://xm.fjdsfzw.org.cn/2023-09-02/content_139384.html
// 天王殿五开间和大悲殿八角三檐参照 https://you.ctrip.com/sight/xiamen21/2344.html
// 匾额、窗花、梁枋和瓦垄均在本地绘制，无外部图片。
import {fitout} from './arcade_kit.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';
const {PI,sin,cos,abs,min,max,hypot,atan2}=Math;
const gold='#ffcd71',brass='#be783d',red='#c93926',dark='#54261c',walnut='#902716',
      ivory='#fff0cb',teal='#207077',navy='#174151',jade='#4d9882',stone='#c6beaf';
const plus=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

// 单图集按不同开间映射，凹进横梁与立柱之间。下方留两行给六块扁额。
function palette(T,parent){
  const cv=document.createElement('canvas');cv.width=cv.height=2048;
  const g=cv.getContext('2d'),pts=[],uv=[],idx=[];
  const frame=(x,y,w,h,c,r)=>{g.strokeStyle=c;g.lineWidth=r;g.strokeRect(x,y,w,h);};
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const disk=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*PI);g.fill();};
  function flower(x,y,r){
    g.save();g.translate(x,y);g.scale(r,r);
    for(let i=0;i<8;i++){
      g.rotate(PI/4);g.fillStyle=i%2?gold:ivory;g.beginPath();g.ellipse(0,-.55,.16,.46,0,0,2*PI);g.fill();
    }
    disk(0,0,.31,red);disk(0,0,.2,gold);g.restore();
  }
  function lattice(x,y,w,h,t){
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
    for(let i=-h;i<w+h;i+=t)for(let a of [-1,1]){
      g.lineWidth=6;g.strokeStyle='#9c4526';g.beginPath();g.moveTo(x+i,y);g.lineTo(x+i+a*h,y+h);g.stroke();
      g.lineWidth=1.6;g.strokeStyle='#edac5f';g.stroke();
    }
    g.restore();frame(x,y,w,h,gold,3);
  }
  // 门、木格扇、圆窗及梁枋。
  for(let i=0;i<4;i++){
    g.save();g.translate(i*512,0);
    const gradient=g.createLinearGradient(0,0,0,512);
    gradient.addColorStop(0,'#461c1a');gradient.addColorStop(.38,'#98301f');
    gradient.addColorStop(.84,'#c14829');gradient.addColorStop(1,'#792019');
    rect(0,0,512,512,gradient);frame(15,15,482,482,brass,5);
    if(i<=1){
      const width=i?118:236;
      for(let j=0;j<(i?4:2);j++){
        const x=20+j*width;
        frame(x,18,width-2,476,dark,6);frame(x+6,24,width-15,462,'#e56d39',3);
        rect(x+15,45,width-32,266,i?'#f9ae55':'#321e20');lattice(x+15,45,width-32,266,i?28:37);
        frame(x+15,360,width-32,103,brass,4);flower(x+width/2,411,30);
        if(!i){
          const X=x+(j?35:width-35);
          disk(X,337,14,gold);disk(X,338,9,dark);disk(X,337,5,brass);
          for(let u=1;u<=5;u++)disk(x+u*width/6,28,5,gold);
        }
      }
    }else if(i===2){
      rect(0,0,512,512,'#be432a');
      for(const [r,c] of [[197,dark],[192,ivory],[171,'#bbae96'],[164,dark],[156,'#3d2820']])disk(256,253,r,c);
      g.save();g.beginPath();g.arc(256,253,154,0,2*PI);g.clip();lattice(90,90,330,330,39);g.restore();flower(256,253,43);
    }else{
      rect(0,0,512,512,navy);frame(11,28,490,456,gold,13);frame(25,59,462,393,'#42a28e',21);
      for(let j=0;j<7;j++){
        const x=51+j*68;
        disk(x,256,41,brass);disk(x,256,37,j%2?red:teal);
        g.save();g.translate(x,256);g.scale(1,3.42);flower(0,0,29);g.restore();
      }
    }
    g.restore();
  }
  const names=['天 王 殿','大 雄 宝 殿','大 悲 殿','藏 经 阁','钟 楼','鼓 楼'];
  for(const [i,t] of names.entries()){
    const x=i%2*1024,y=512+Math.floor(i/2)*512;
    rect(x,y,1024,512,'#381d16');frame(x+18,y+18,988,476,brass,17);
    rect(x+32,y+35,960,442,i===1?'#80321f':'#142f36');frame(x+46,y+48,932,415,gold,5);
    for(let j=0;j<4;j++)flower(x+(j%2?947:77),y+(j<2?85:427),27);
    g.save();g.font='bold 264px STKaiti,KaiTi,serif';g.textAlign='center';g.textBaseline='middle';
    g.translate(x+512,y+263);g.scale(min(1,865/g.measureText(t).width),1.25);
    g.fillStyle='#865623';g.fillText(t,4,7);g.fillStyle='#ffdf8b';g.fillText(t,0,0);g.restore();
  }
  function image(id,a,b,h){
    const i=pts.length/3,k=id-4,x=k<0?id*512:k%2*1024,y=k<0?0:512*(1+(k>>1));
    for(const [p,t,v] of [[a,0,0],[b,1,0],[b,1,1],[a,0,1]]){
      pts.push(p[0],p[1]+h*v,p[2]);uv.push((x+3+t*(k<0?506:1018))/2048,1-(y+509-v*506)/2048);
    }
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  function flush(){
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
    const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false});mat.userData.noToy=true;
    const m=new T.Mesh(geo,mat);m.name='匾额 · 漆木雕花';parent.add(m);return mat;
  }
  return {image,flush};
}

// 四方歇山及八角攒尖共用的青釉瓦，坡面以多段内凹曲线成形，垄线和瓦缝随视距抗锯齿。
function glazed(T,parent){
  const pts=[],uv=[],idx=[],color=[];
  function tile(A,B,C,D,x,X,v,V,tone,light){
    const i=pts.length/3;
    for(const [p,u,t] of [[A,x,v],[B,X,v],[C,X,V],[D,x,V]]){
      pts.push(...p);uv.push(u,t);const k=light*(.85+.29*min(1,t/12));
      color.push(tone.r*k,tone.g*k,tone.b*k);
    }
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  function flush(){
    const geo=new T.BufferGeometry();geo.setIndex(idx);
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
    const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
    m.userData.noToy=true;
    m.onBeforeCompile=s=>{
      s.vertexShader='varying vec2 nptUv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nnptUv=uv;');
      s.fragmentShader='varying vec2 nptUv;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 f=fract(nptUv);
      float rib=pow(max(0.,1.-abs(2.*f.x-1.)*2.),.5);
      float cov=1.-smoothstep(.16,.61,fwidth(nptUv.x));
      float lip=1.-smoothstep(0.,.19,f.y);
      float tone=fract(sin(dot(floor(nptUv),vec2(7.18,37.99)))*421.);
      diffuseColor.rgb*=1.+cov*(rib*.57-.146-.15*lip+(tone-.5)*.13);
      diffuseColor.rgb+=cov*vec3(.09,.12,.07)*pow(rib,3.);
      `);
    };
    const mesh=new T.Mesh(geo,m);mesh.name='青釉筒瓦 · 八角攒尖与歇山';parent.add(mesh);return m;
  }
  return {tile,flush};
}

export function nanHalls(ctx,root,{at,solid,groundD,podiums}){
  const T=ctx.THREE,body=fitout(T,root,'山门四殿 · 台榭'),paint=palette(T,root),ceramic=glazed(T,root),
        light=kitchen(T),parts=[];
  let fine;
  function detail(x,d,name){
    fine=fitout(T,root,name);
    parts.push({key:fine,center:at(d,x)});
  }
  function chain(k,P,r,c,n=5){
    for(let i=1;i<P.length;i++)k.beam(...P[i-1],...P[i],r,c,n);
  }
  function rim(k,a,b,lo,hi,c,l=1){
    k.panel([plus(a,0,lo,0),plus(b,0,lo,0),plus(b,0,hi,0),plus(a,0,hi,0)],c,l);
  }
  const corners=(x,z,w,h,oct)=>oct?Array.from({length:8},(_,i)=>{
    const a=(i-.5)*PI/4;return [x+w*sin(a)/cos(PI/8),z+h*cos(a)/cos(PI/8)];
  }):[[x-w,z+h],[x+w,z+h],[x+w,z-h],[x-w,z-h]];
  // 逐边生成屋面环带。下檐止于楼身，上檐在半坡收进山花，再合拢成中脊。
  function roof(x,y,z,w,h,rise,inner,oct=false,small=false){
    const closed=!inner,curve=min(1.7,h*.171),inW=inner?.[0]??(oct?.13:w*.727),inH=inner?.[1]??(oct?.13:0);
    const base=corners(x,z,w,h,oct),N=base.length,jadeGlaze=new T.Color(oct?'#33736b':'#357665');
    const shape=t=>corners(x,z,w+(inW-w)*(closed&&!oct?min(1,t/.5):t),h+(inH-h)*t,oct);
    const rings=Array.from({length:7},(_,j)=>shape(j/6));
    const vert=(i,j,a)=>{
      const [u,v]=mix(rings[j][i],rings[j][(i+1)%N],a),t=j/6;
      const flare=abs(2*a-1)**4;
      const up=closed&&!oct?1-.74*t:1-t;
      return [u,y+rise*(.38*t+.62*t*t)+curve*flare*up,v];
    };
    for(let i=0;i<N;i++){
      const A=base[i],B=base[(i+1)%N],L=hypot(B[0]-A[0],B[1]-A[1]);
      const count=max(8,Math.ceil(L/1.32)),rolls=Math.round(L/.24);
      const shade=.81+.17*cos(PI*2*i/N-.7);
      for(let k=0;k<count;k++){
        const a=k/count,b=(k+1)/count;
        for(let j=0;j<6;j++){
          const A=vert(i,j,a),B=vert(i,j,b),C=vert(i,j+1,b),D=vert(i,j+1,a);
          if(closed&&!oct&&i%2&&j>=3){
            // 山花板
            body.panel([A,B,C,D],j===3?'#bd512e':'#792d20');
            if(k===0||k===count-1)fine.panel([A,B,C,D],gold);
          }else ceramic.tile(A,B,C,D,a*rolls,b*rolls,j*rise*1.3,(j+1)*rise*1.3,jadeGlaze,shade);
        }
        const U=vert(i,0,a),V=vert(i,0,b);
        rim(body,U,V,-.43,-.12,walnut);rim(body,U,V,-.12,.015,ivory);
        // 檐底封板与金色封边
        const e=vert(i,3,a),f=vert(i,3,b);
        if(closed)body.panel([plus(e,0,-.54,0),plus(f,0,-.54,0),[x,y+.13,z],[x,y+.13,z]],dark);
        body.panel([plus(U,0,-.43,0),plus(V,0,-.43,0),plus(f,0,-.54,0),plus(e,0,-.54,0)],dark);
        rim(fine,U,V,-.45,-.39,brass);
        fine.beam(...U,...V,.057,ivory,5);
      }
      const a=vert(i,0,0),path=Array.from({length:7},(_,j)=>vert(i,j,0));
      const vx=(a[0]-x)/hypot(a[0]-x,a[2]-z),vz=(a[2]-z)/hypot(a[0]-x,a[2]-z);
      const tip=(t,dy)=>plus(a,t*vx,dy,t*vz);
      path.unshift(tip(.94,1.08),tip(.57,.49),tip(.24,.17));
      chain(body,path,.158,ivory,6);chain(fine,path.map(p=>plus(p,0,.13,0)),.075,brass);
      chain(fine,[tip(.94,1.08),tip(.31,.78),tip(-.24,.3),tip(-1.1,.25)],.072,teal);
      fine.oval(...tip(.46,.53),.128,.192,.13,red,6);
      // 飞檐风铎
      const [cx,cy,cz]=tip(.12,-.49);
      fine.tube(cx,cy-.34,cz,.019,.39,brass,4);
      fine.turn(cx,cy-.64,cz,[[.15,0,gold],[.16,.05,brass],[.094,.23,gold],[0,.31,brass]],6);
      if(!small)fine.beam(cx,cy-.63,cz,cx,cy-.87,cz,.048,brass,5);
    }
    if(!closed)return;
    const top=y+rise;
    if(oct){
      body.turn(x,top-.31,z,[[.88,0,teal],[.77,.36,brass],[.66,.49,gold],[.41,.61,ivory],[.51,.9,brass],[.32,1.34,gold],[.55,1.46,teal],[.31,1.54,gold],[.16,1.86,gold],[0,2.71,gold]],12);
      return;
    }
    const ridge=(u,dy=0)=>[x+u*inW,top+curve*.26*abs(u)**4+dy,z];
    for(let i=-12;i<12;i++){
      const a=ridge(i/12),b=ridge((i+1)/12);
      rim(body,a,b,-.02,.53,teal);body.beam(...plus(a,0,.56,0),...plus(b,0,.56,0),.147,ivory,6);
      for(const s of [-1,1])fine.oval(...plus(a,0,.26,s*.085),.142,.128,.081,i%2?gold:'#e4793c',6);
    }
    // 燕尾脊与剪瓷双龙。脊两端分叉昂起，中间一颗火焰珠。
    for(const s of [-1,1]){
      const tail=(d,y)=>plus(ridge(s),s*d,y,0);
      for(const b of [-1,1]){
        const P=[tail(-1,.56),tail(.24,.78),tail(1.43,b>0?1.22:.68),tail(2.78,b>0?2.46:1.27)];
        chain(body,P,.156,ivory,6);chain(fine,P.map(p=>plus(p,0,.14,0)),.069,gold);
      }
      if(small)continue;
      const u=t=>s*(.119+.76*t);
      const back=Array.from({length:23},(_,j)=>ridge(u(j/22),1.15+.43*cos(j*.48)+.21*cos(j*.84)));
      chain(body,back,.202,'#df9255',7);
      chain(fine,back.map(p=>plus(p,0,.17,0)),.08,jade);
      for(let i=1;i<21;i+=2){
        const a=back[i];
        fine.beam(...a,...plus(a,s*.19,.33,.01),.113,i%4===1?teal:red,5);
      }
      const p=back[0],tip=plus(p,-s*.44,-.08,0);
      body.oval(...p,.38,.4,.28,brass,8);body.oval(...tip,.32,.16,.214,gold,6);
      for(const b of [-1,1]){
        fine.oval(...plus(p,-s*.15,.106,b*.227),.087,.108,.086,ivory,5);
        fine.oval(...plus(p,-s*.17,.106,b*.28),.047,.058,.05,navy,5);
        chain(fine,[p,plus(p,s*.32,.418,.141*b),plus(p,s*.81,.51,.22*b)],.084,ivory);
      }
    }
    body.turn(x,top+.51,z,[[.61,0,teal],[.21,.45,brass],[.32,.55,gold],[.14,.73,red]],8);
    body.oval(x,top+1.61,z,.53,.58,.53,red,12);
    for(let i=-2;i<=2;i++)fine.beam(x+i*.15,top+1.82,z,x+i*.358,top+2.89-.23*abs(i),z,.11,gold,5);
  }

  // 法向朝外的一面，便于同一组构件沿四面或八面轮转。
  function wall(A,B,y,H,bays,front,id,through=false,upper=false){
    const w=hypot(A[0]-B[0],A[1]-B[1]),step=w/bays,dx=(B[0]-A[0])/w,dz=(B[1]-A[1])/w;
    const a=atan2(-dz,dx),P=(t,h,u)=>[A[0]+dx*t-dz*u,y+h,A[1]+dz*t+dx*u];
    const b=(k,t,h,d,W,L,D,c)=>k.box(...P(t,h,d),W,L,D,c,a);
    const chip=(id,t,h,d,W,H)=>paint.image(id,P(t-W/2,h,d),P(t+W/2,h,d),H);
    const small=id>3,special=front&&id<2&&!upper;
    b(body,w/2,H-.49,0,w+.18,.69,.56,walnut);
    for(let i=0;i<bays;i++){
      const d=(i+.5)*step,axis=i===(bays-1)/2,portal=axis&&through;
      if(!portal){
        const door=front&&!upper&&abs(d-w*.5)<step*1.3;
        const level=door?.12:.91;
        b(body,d,0,-.12,step,H-.41,.242,red);
        b(body,d,0,.08,step,.49,.17,stone);
        b(body,d,level-.07,.18,step-.32,H-1.12-level,.21,dark);
        chip(door?0:!upper&&front?2:1,d,level,.292,step-.5,H-1.32-level);
        b(fine,d,level-.11,.27,step-.26,.14,.27,brass);
        b(fine,d,H-1.35,.27,step-.26,.148,.23,brass);
        if(door){
          for(const s of [-1,1])fine.oval(...P(d+s*.23,1.68,.335),.083,.139,.09,gold,6);
        }
      }
      chip(3,d,H-.89,.312,step-.16,.49);
      if(!front||upper||small)continue;
      const point=P(d,H-.41,1.99);
      if(axis)continue;
      const [x,v,z]=point;
      body.tube(x,v-.54,z,.03,.64,brass,6);
      body.turn(x,v-1.61,z,[[.18,0,brass],[.2,.1,gold],[.39,.21,red],[.453,.56,'#f54328'],[.399,.84,'#ee5021'],[.26,.98,red],[.19,1.14,gold]],12);
      for(let j=0;j<10;j++){
        const X=sin(j*PI/5),Z=cos(j*PI/5);
        chain(fine,[[x+.277*X,v-1.48,z+.277*Z],[x+.471*X,v-1.04,z+.471*Z],[x+.327*X,v-.67,z+.327*Z]],.015,gold,4);
      }
      light.tube(x,v-1.66,z,.19,.15,'#ffbd45',8);fine.tube(x,v-2.09,z,.065,.42,red,6);
    }
    for(let i=0;i<=bays;i++){
      const t=i*step;
      b(body,t,0,.11,.272,H-.31,.32,walnut);
      if(!front)continue;
      const [x,Y,z]=P(t,0,1.72);
      const col=upper||small?.255:.341;
      body.turn(x,Y,z,[[col*1.48,0,'#827469'],[col*1.45,.21,ivory],[col*.91,.46,stone],[col,.54,brass],[col,H-1.04,special?'#d5cec1':red],[col*1.21,H-.97,gold],[col*1.27,H-.65,red]],10);
      if(!upper)solid(x,-z,col,col);
      // 蟠龙柱浮雕，鳞纹和柱身分离
      if(special){
        const q=Array.from({length:35},(_,j)=>{
          const u=j*.386+i*.27,r=col+.048;
          return [x+r*cos(u),Y+.62+(H-1.77)*j/34,z+r*sin(u)];
        });
        chain(fine,q,.079,'#faf0d7',5);
        for(let j=1;j<34;j+=3){
          const [X,h,Z]=q[j];
          fine.oval(X,h,Z,.143,.079,.137,'#c4b9a5',5);
        }
      }
      // 多层斗栱，出挑、横栱交替。
      for(let j=0;j<3;j++){
        b(fine,t,H-1.13+j*.28,1.77+j*.1,.77+j*.57,.193,.64,[brass,teal,red][j]);
        b(fine,t,H-.95+j*.28,1.81+j*.1,.48,.155,1.16+j*.49,j%2?gold:walnut);
        for(const sign of [-1,1])b(fine,t+sign*(.259+j*.28),H-.952+j*.28,1.81+j*.1,.209,.16,.72,ivory);
      }
    }
    if(front){
      b(body,w*.5,H-.4,1.92,w+.561,.62,.54,walnut);
      b(body,w*.5,H-.47,1.89,w+.65,.086,.66,gold);
      for(let j=0;j<bays;j++)chip(3,step*(j+.5),H-.307,2.202,step,.49);
      for(let i=0;i<bays;i++){
        const t=(i+.5)*step;
        b(body,t,H-.22,.98,.31,.39,2.08,walnut);
      }
      if(!upper){
        const len=small?2.88:min(5.1,w*.48),h=len*.36;
        for(const s of [-1,1])b(body,w*.5+s*len*.29,H-.36,2.55,.23,.31,1.14,walnut);
        b(body,w*.5,H-h+.054,3.18,len+.27,h+.22,.246,brass);
        chip(4+id,w*.5,H-h+.153,3.318,len,h);
      }
    }
  }

  function parapet(y,z,w,h,half,gate){
    for(const side of [-1,1]){
      const x=side*(w-.24),a=half+.17;
      for(const [X,Z,B,D] of [[x,z,.16,h*2-.44],[side*(w+(gate?a:0))*.5,z-h+.22,w-(gate?a:0),.16],
          [side*(a+w)*.5,z+h-.21,w-a,.16]]){
        for(const dh of [.19,.84])body.box(X,y+dh,Z,B,.131,D,dh<.5?stone:ivory);
        const n=Math.ceil(max(B,D)/1.934);
        for(let j=0;j<n;j++){
          const t=(j+.5)/n-.5,u=B>D?X+B*t:X,v=B>D?Z:Z+t*D;
          fine.tube(u,y,v,.104,1.06,stone,6);fine.oval(u,y+1.144,v,.139,.16,.14,ivory,6);
          for(const sign of [-1,1])fine.tube(u+(B>D?sign*B*.32/n:0),y+.294,v+(B>D?0:sign*D*.32/n),.053,.57,stone,5);
        }
      }
      solid(x,-z,.11,h-.25);solid(side*(a+w)*.5,-z-h+.21,(w-a)*.5,.11);
    }
    for(const side of [-1,1])solid(side*(w+(gate?half:0))*.5,-z+h-.22,(w-(gate?half:0))*.5,.11);
  }
  function block(x,z,w,h,oct,through){
    if(through){
      const a=w/5-.115;
      for(const s of [-1,1])solid(s*(w+a)/2,-z,.5*(w-a),h+.22);
    }else if(!oct)solid(x,-z,w+.22,h+.22);
    else{
      const p=corners(0,z,w+.185,h+.185,true).map(([x,v])=>at(-v,x));
      const X=p.map(q=>q[0]),Z=p.map(q=>q[1]);
      ctx.colliders.push({p,bb:[min(...X),min(...Z),max(...X),max(...Z)]});
    }
  }
  function build(id,x,d,y,w,h,H,bays){
    detail(x,d,['天王殿','大雄宝殿','大悲殿','藏经阁','钟楼','鼓楼'][id]+' · 剪瓷斗栱');
    const z=-d,oct=id===2,tower=id>=4,gate=id===0;
    const ring=(w,h,H,y,tall=false)=>{
      const r=corners(x,z,w,h,oct);
      if(oct){
        const r=corners(x,z,w+2.2,h+2.2,true);
        for(let j=0;j<8;j++){
          const a=[r[j][0],y+H-.24,r[j][1]],b=[r[(j+1)%8][0],y+H-.24,r[(j+1)%8][1]];
          rim(body,a,b,0,.68,walnut);body.panel([a,b,[x,y+H-.24,z],[x,y+H-.24,z]],dark);
        }
      }
      else body.box(x,y+H-.13,z,2*w+4.28,.56,2*h+4.28,dark);
      for(let i=0;i<r.length;i++){
        const front=oct?i%2===0:i===0||(gate&&i===2);
        wall(r[i],r[(i+1)%r.length],y,H,oct?1:i%2?3:bays,front,id,!tall&&gate&&front,tall);
      }
    };
    ring(w,h,H,y);
    block(x,z,w,h,oct,gate);
    if(gate){
      // 天王殿中间开间可以穿行。影壁侧板收边，檐下与门道均有天花。
      for(const s of [-1,1]){
        body.box(s*w/5,y,z,.17,H,2*h,red);
        for(let j=-2;j<=2;j++){
          body.box(s*w/5,y,z+j*h*.4,.43,H,.31,dark);
          if(s===1)body.box(0,y+H-.42,z+j*h*.4,w*.421,.338,.33,walnut);
        }
        if(s===1)body.box(0,y+H-.1,z,w*.479,.14,2*h,walnut);
        for(let i=-1;i<=1;i++){
          const u=s*(w/5-.53),Z=z+4.56*i;
          fine.box(u,y+4.53,Z,.19,1.84,.16,dark);
          fine.turn(u,y+4.02,Z,[[.126,0,brass],[.28,.19,red],[.32,.54,red],[.168,.78,gold]],8);
          light.tube(u,y+4.25,Z,.328,.34,'#ffc058',8);
          fine.tube(u,y+3.68,Z,.036,.36,red,5);
        }
      }
    }
    if(!oct){
      const upper=id===3||tower,W=w-.79,D=h-.83;
      roof(x,y+H+.511,z,w+3.56,h+3.41,2.57,[W-.11,D-.11]);
      const yy=y+H+2.514,band=upper?(tower?3.82:4.36):1.31;
      if(upper){
        ring(W,D,band,yy,true);
        body.box(x,yy-1.22,z,2*W+3.93,1.388,2*D+3.93,walnut);
        body.box(x,yy-.041,z,2*W+4.02,.1,2*D+4.02,brass);
        for(let i=0;i<=bays*6;i++)fine.tube(x-W+(2*W*i)/(bays*6),yy+.51,z+D+1.31,.056,.96,red,5);
        body.box(x,yy+1.33,z+D+1.31,2*W+.36,.16,.18,brass);
      }else{
        body.box(x,yy,z,W*2,band+.3,D*2,red);
        for(const s of [-1,1]){
          body.box(x,yy+1.13,z+s*D,W*2+.72,.56,.94,dark);
          for(let j=0;j<bays;j++){
            const a=x-W+j*W*2/bays;
            paint.image(3,[a,yy+.65,z+s*(D+.03)],[a+W*2/bays,yy+.65,z+s*(D+.03)],.5);
          }
        }
      }
      roof(x,yy+band+.62,z,W+(upper?3.22:2.24),D+(upper?3.12:2.25),tower?3.25:id===1?5.91:5.09,null,false,tower);
    }else{
      for(let i=0;i<3;i++){
        const Y=y+H+.49+i*3.6,R=w+2.84-2.61*i;
        if(i){
          const q=corners(x,z,R-1.48,R-1.48,true);
          for(let k=0;k<8;k++){
            const A=q[k],B=q[(k+1)%8],a=[A[0],Y-1.89,A[1]],b=[B[0],Y-1.89,B[1]];
            rim(body,a,b,0,1.54,red);rim(body,a,b,1.54,2.08,walnut);
            paint.image(3,plus(a,0,.94,.04),plus(b,0,.94,.04),.51);
          }
        }
        roof(x,Y,z,R,R,i===2?4.41:2.59,i===2?null:[R-4.29,R-4.29],true);
      }
    }
    if(!tower){
      const p=podiums[id];
      parapet(y,z,p.w,(p.back-p.front)/2,p.half,gate);
    }
  }

  // 三段石刻台阶前的白象，座、须弥垫、头饰和卷鼻逐项做出。
  function elephant(x,y,d,s){
    const z=-d;
    solid(x,d,.91,1.35);
    body.box(x,y,z,1.92,.24,2.84,stone);
    body.box(x,y+.24,z,1.74,.49,2.63,'#a99e90');
    body.box(x,y+.73,z,1.89,.15,2.83,ivory);
    for(const k of [-1,1])for(const l of [-1,1]){
      body.tube(x+.389*k,y+.83,z+.6*l,.23,.8,ivory,8);
      fine.tube(x+.389*k,y+.87,z+.6*l,.262,.078,brass,8);
    }
    body.oval(x,y+1.87,z-.18,.779,.898,1.099,'#ece5d8',12);
    body.oval(x,y+2.282,z+.61,.625,.671,.671,ivory,10);
    const trunk=[[0,2.247,1.13],[.04,1.931,1.34],[.081,1.473,1.38],[.18,1.26,1.57],[.294,1.35,1.79],[.31,1.59,1.818]];
    chain(body,trunk.map(([u,v,w])=>[x+u*s,y+v,z+w]),.143,ivory,8);
    for(const k of [-1,1]){
      body.oval(x+k*.565,y+2.17,z+.477,.179,.55,.428,'#ded2bf',9);
      fine.oval(x+k*.369,y+2.383,z+1.056,.044,.052,.05,dark,6);
      fine.beam(x+k*.26,y+1.93,z+1.07,x+k*.39,y+2.027,z+1.66,.06,ivory,6);
      fine.box(x+k*.719,y+1.84,z-.234,.089,.515,.89,brass);
      fine.box(x+k*.767,y+1.941,z-.234,.047,.53,.739,teal);
    }
    body.oval(x,y+2.85,z+.61,.376,.22,.36,brass,8);
  }
  const layouts=[[37,10.77,7.91,6.72,5],[80,13.63,9.73,7.51,7],[129,9.5,9.5,6.92,1],[164,10.13,7.19,6.48,5]];
  for(let i=0;i<layouts.length;i++){
    const [d,w,h,H,bays]=layouts[i];
    build(i,0,d,podiums[i].top+.045,w,h,H,bays);
    if(i<2)for(const s of [-1,1])elephant(s*(podiums[i].half+1.82),groundD(d),podiums[i].front-1.63,s);
  }
  for(const s of [-1,1]){
    const y=groundD(56.5),u=s*20;
    build(s===1?4:5,u,52,y,3.99,4.29,5.49,3);
    body.box(u,y-1.16,-52,11.52,1.184,11.78,stone);
  }
  const base=body.flush().children[0],glow=light.mesh(true);
  base.castShadow=true;root.add(glow);
  const boards=paint.flush(),tiles=ceramic.flush();
  for(const q of parts)q.mesh=q.key.flush().children[0];
  (ctx.onFrame??=[]).push(()=>{
    if(!root.visible)return;
    const p=ctx.camera.position,n=ctx.U.uNight.value;
    base.material.color.setRGB(1-.47*n,1-.57*n,1-.51*n);
    boards.color.setRGB(1-.29*n,1-.38*n,1-.42*n);
    tiles.color.setRGB(1-.59*n,1-.56*n,1-.42*n);
    for(const q of parts){
      const [x,z]=q.center,m=q.mesh;
      m.visible=(p.x-x)**2+(p.z-z)**2+p.y*p.y<225**2;
      if(m.visible)m.material.color.setRGB(1-.49*n,1-.56*n,1-.45*n);
    }
  });
}

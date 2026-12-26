import {banyan,palm} from './native_grove.js?v=1012';
import * as T from 'three';
import {masonry} from './coast_batch.js?v=1012';
import {prints} from './local_prints.js?v=1012';
import {fromSongen as world,toSongen as local,inner,bank,marbleSquare,newSquare} from './xmu_grounds.js?v=1012';

// 依照厦大建院资料，嘉庚广场以花岗岩台阶衔接楼群，以弧线收进芙蓉湖。
// https://archt.xmu.edu.cn/info/1013/12943.htm
const pi=Math.PI,white='#eddfcd',stone='#bca798',gray='#857e78',bronze='#9f6d37',gold='#ffc17a';
function paving(ctx){
  const cv=document.createElement('canvas'),g=cv.getContext('2d');cv.width=cv.height=512;
  let seed=32;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  g.fillStyle='#ad9986';g.fillRect(0,0,512,512);
  for(let i=0;i<8;i++)for(let k=0;k<8;k++){
    const l=Math.round(209+rnd()*11);
    g.fillStyle='rgb('+l+','+(l-10)+','+(l-22)+')';g.fillRect(i*64+1,k*64+1,63,63);
    g.fillStyle='#ffffff74';g.fillRect(i*64+1,k*64+1,63,1);
  }
  for(let i=0;i<19000;i++){g.fillStyle=rnd()<.4?'#ffffff36':'#5e5a4e16';g.fillRect(rnd()*512,rnd()*512,rnd()*1.3+1,1.2);}
  const map=new T.CanvasTexture(cv);map.wrapT=map.wrapS=T.RepeatWrapping;
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const m=new T.MeshLambertMaterial({map,side:T.DoubleSide});
  m.userData.toy=true;m.customProgramCacheKey=()=> 'jg-square-01';
  m.onBeforeCompile=s=>{
    s.uniforms.squareNight=ctx.U.uNight;
    s.vertexShader='varying vec2 sq;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsq=position.xz;');
    s.fragmentShader='varying vec2 sq; uniform float squareNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      // 校训石两边的对称铺装、同心圆、嵌线和柱灯落在石材上的光。
      vec2 sp=vec2(sq.x,abs(sq.y));
      float r=length(sq-vec2(58.,0.));
      vec2 h=abs(fract((sp+vec2(0.,4.))/8.)-.5)*8.;
      float edge=min(abs(sp.y-9.),min(abs(sp.y-29.),abs(sp.x-72.)));
      float ring=min(abs(r-11.75),abs(r-12.6));
      float thin=1.-smoothstep(.07,.16,min(h.x,h.y));
      float band=1.-smoothstep(.21,.35,min(edge,ring));
      outgoingLight*=1.-.14*thin-.305*band;
      vec2 ds=sp-vec2(88.,19.);
      vec2 dv=vec2(sp.x-85.,mod(sp.y+4.,12.)-6.);
      vec2 dc=sp-vec2(33.,23.);
      float k=.19+.8*exp(-dot(ds,ds)*.029)+.49*exp(-dot(dc,dc)*.047)+.34*exp(-dot(dv,dv)*.22);
      k+=.51*exp(-pow(abs(sp.x-30.)*.126,2.));
      outgoingLight+=squareNight*vec3(.53,.331,.191)*k;
      #include <opaque_fragment>`);
  };
  return m;
}

function flag(ctx,parent,h){
  const cv=document.createElement('canvas'),g=cv.getContext('2d');cv.width=600;cv.height=400;
  g.fillStyle='#dc2621';g.fillRect(0,0,600,400);g.fillStyle='#ffdf17';
  for(const [x,y,r] of [[5,5,3],[10,2,1],[12,4,1],[12,7,1],[10,9,1]]){
    g.beginPath();const angle=r===3?-pi/2:Math.atan2(5-y,5-x);
    for(let k=0;k<10;k++){
      const a=angle+pi*k/5,d=20*r*(k%2 ? .382 : 1);
      g.lineTo(20*x+Math.cos(a)*d,20*y+Math.sin(a)*d);
    }
    g.closePath();g.fill();
  }
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
  const m=new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false});m.userData.toy=true;
  m.onBeforeCompile=s=>{
    s.uniforms.waveClock=ctx.U.uTime;
    s.vertexShader='uniform float waveClock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.z+=sin(uv.x*9.-waveClock*2.9+uv.y*.45)*.41*uv.x;
      transformed.y+=uv.x*(.19*sin(uv.x*6.-waveClock*2.)-.38);`);
  };
  const me=new T.Mesh(new T.PlaneGeometry(4.26,2.84,18,6).translate(2.13,0,0),m);
  me.position.set(94.9,h+16.41,0);me.rotation.y=1.04;parent.add(me);
}
function forecourt(ctx,root){
  const q=masonry(ctx,root,'嘉庚广场 · 花盘、校训石及望湖栏'),{box:b,pole,orb,beam}=q;
  const ground=(u,v)=>ctx.ground(...world(u,v));
  const step=(u,v)=>Math.abs(v)<29.22&&u>=23.36&&u<=37.48 ? Math.min(9,Math.ceil((37.48-u)/.766)) : 0;
  const stepH=.163;
  const positions=[],uv=[],ix=[],vertices=[];
  // 逐行贴合游戏的真实高程。台阶另加踏面，四周留通行的缓坡。
  const n=54,nv=54;
  for(let j=0;j<=nv;j++){
    const v=-54+j*2,a=inner(v),d=bank(v);
    for(let i=0;i<=n;i++){
      const u=a+(d-a)*i/n,h=ground(u,v)+.223;
      positions.push(u,h,v);vertices.push(h);uv.push(u/7.6,v/7.6);
      if(i<n&&j<nv){
        const k=j*(n+1)+i;
        ix.push(k,k+n+1,k+1, k+1,k+n+1,k+n+2);
      }
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();
  const groundMesh=new T.Mesh(geo,paving(ctx));groundMesh.receiveShadow=true;groundMesh.name='嘉庚广场 · 花岗石铺地';
  root.add(groundMesh);
  function floor(u,v){
    if(!marbleSquare(u,v))return ground(u,v)+.05;
    const j=Math.min(nv-1,Math.floor((v+54)/2)),t=(v+54)/2-j;
    const a=inner(2*j-54)*(1-t)+inner(2*j-52)*t,d=bank(2*j-54)*(1-t)+bank(2*j-52)*t;
    const r=Math.max(0,Math.min(n,(u-a)*n/(d-a))),i=Math.min(n-1,Math.floor(r)),s=r-i,k=j*(n+1)+i;
    return t+s<=1?vertices[k]*(1-t-s)+t*vertices[k+n+1]+s*vertices[k+1]:
      vertices[k+n+2]*(t+s-1)+(1-t)*vertices[k+1]+(1-s)*vertices[k+n+1];
  }
  const top=(u,v)=>floor(u,v)+stepH*step(u,v);
  ctx.surfaces.push((x,z,y)=>{
    if(x<210||x>356||z<289||z>444||y>19)return null;
    const [u,v]=local(x,z);
    return marbleSquare(u,v)?top(u,v):null;
  });

  function quad(a,b,c,d,col,glow){q.face([a,b,c,d],col,glow);}
  for(let i=0;i<9;i++){
    const end=37.48-.766*i,start=i===8?23.36:end-.766,h=(i+1)*stepH;
    for(let k=0;k<30;k++){
      const v=-29.22+58.44*k/30,w=v+58.44/30;
      const A=[start,floor(start,v)+h,v],B=[start,floor(start,w)+h,w];
      const C=[end,floor(end,w)+h,w],D=[end,floor(end,v)+h,v];
      quad(A,B,C,D,i%2?white:'#d2bfae',.18);
      quad(D,C,[end,C[1]-.19,w],[end,D[1]-.19,v],gray,i%3 ? .18:'#f2ab58');
      if(k===0||k===29){
        const [a,b]=k?[B,C]:[A,D];
        quad(a,b,[b[0],b[1]-h-.1,b[2]],[a[0],a[1]-h-.1,a[2]],stone,.12);
      }
    }
  }
  // 高踏步背面朝门廊逐渐落到校道，两端石栏收住高差。
  for(let i=0;i<31;i++){
    const v=-29.22+i*58.44/30;
    const pt=(u,w)=>[u,u===23.36?top(u+.002,w*.99999):ground(u,w)+.197,w];
    if(i<30){
      const w=v+58.44/30;
      quad(pt(18,v),pt(18,w),pt(23.36,w),pt(23.36,v),stone,.199);
    }
    if(i===0||i===30){
      for(let k=0;k<=15;k++){
        const u=19.35+k,sy=floor(u,v)+stepH*step(Math.max(23.36,u),v*.999)*Math.min(1,(u-18)/5.36);
        b(u,sy+.28,v,1.042,.73,.434,stone,.22);
        b(u,sy+.667,v,1.055,.115,.527,white,.26);
        if(k%5===0)b(u,sy+.858,v,.476,.274,.471,gray,.196);
        ctx.addObs?.(...world(u,v),.414,3.14);
      }
    }
  }
  ctx.surfaces.push((x,z,y)=>{
    if(x<224||x>255||z<320||z>379||y>17)return null;
    const [u,v]=local(x,z);
    if(Math.abs(v)>29.22||u<18||u>=23.36)return null;
    const t=(u-18)/5.36;
    return top(23.362,v)*t+(ground(18,v)+.197)*(1-t);
  });
  // 台阶在两侧弯向配楼，中心轴和过街路口连续。
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const u=48.73+i*.663;
      for(let j=0;j<12;j++){
        let a=(30+j*2)*s,d=a+2*s;
        const A=[u,floor(u,a)+.063,a],B=[u,floor(u,d)+.063,d];
        beam(A,B,.143,i%2?gray:stone,.22,.068);
      }
    }
  }
  // 弧形水岸的挡墙与嵌入式点灯。
  for(let j=-54;j<54;j+=2){
    const a=bank(j),d=bank(j+2),m=floor(a,j),n=floor(d,j+2);
    quad([a,m,j],[d,n,j+2],[d,n-1,j+2],[a,m-1,j],stone,.185);
    beam([a,m+.083,j],[d,n+.083,j+2],.42,white,.181,.163);
    if(Math.abs(j)>7&&Math.abs(j)<49){
      if(!(j%4)){
        b(a,m+.473,j,.493,.93,.497,stone,.176);
        b(a,m+.971,j,.618,.181,.618,white,.189);
        b(a,m+1.088,j,.351,.062,.351,gold,'#ffd994');
      }
      const at=h=>beam([a,m+h,j],[d,n+h,j+2],.103,bronze,.21);
      at(.94);at(.45);
    }
  }
  const board=prints(root,1,2);
  for(let s of [-1,1]){
    const u=88,v=19.36*s,y=top(u,v);
    b(u,y+.145,v,2.14,.315,6.62,gray,.3);
    b(u,y+.949,v,1.343,1.531,5.908,stone,.21);
    b(u,y+1.778,v,1.532,.179,6.131,white,.315);
    for(let side of [-1,1])board.plaque(u+side*.683,y+.986,v,5.714,1.406,s>0?'自 强 不 息':'止 于 至 善','','#9b7866','#ffe5aa',side*pi/2);
    for(let i=-2;i<=2;i++)ctx.addObs?.(...world(u,v+i*1.28),.836,1.841);
    for(let v of [7,14,26,38,50]){
      const u=85,y=top(u,v*s);pole(u,y+.318,v*s,.157,.694,gray,.25,8);
      pole(u,y+.678,v*s,.14,.123,gold,'#ffbf6e',8);pole(u,y+.756,v*s,.179,.045,gray,.3,8);
      ctx.addObs?.(...world(u,v*s),.152,.74);
    }
    for(let d of [18.5,26.65]){
      const u=28.123,v=d*s,y=top(u,v);
      pole(u,y+.16,v,1.447,.32,gray,.194,16);
      pole(u,y+.65,v,.965,.75,stone,.194,16,.709);
      pole(u,y+1.19,v,.821,.577,white,.172,24,1.649);
      pole(u,y+1.524,v,1.652,.134,stone,.331,24);
      orb(u,y+1.58,v,1.601,.31,1.601,'#518335',.13,1);
      for(let j=0;j<33;j++)orb(u+Math.cos(j*2.4)*Math.sqrt(j)*.249,y+1.927-j*.006,v+Math.sin(j*2.4)*Math.sqrt(j)*.249,.223,.198,.185,j%4?'#cc3457':'#ee8072',.206);
      ctx.addObs?.(...world(u,v),1.451,3.23);
    }
  }
  // 留出中轴拍照视线，高杆棕榈、花池和榕荫沿两侧布置。
  const guard=(u,v,r,h)=>ctx.addObs?.(...world(u,v),r,h);
  for(const side of [-1,1]){
    for(const u of [58.4,69.5,80.6,91.7]){
      const v=side*50.61,y=top(u,v);
      b(u,y+.123,v,3.864,.412,3.318,stone,.137);
      b(u,y+.339,v,3.591,.087,3.056,'#496f38',.1);
      const seed=u*side;
      palm(q,u,y+.3,v,10.4+Math.sin(seed),seed);
      guard(u,v,.379,10);
      for(let k=0;k<19;k++){
        const a=k*6.283/19;
        orb(u+1.43*Math.cos(a),y+.526,v+1.24*Math.sin(a),.403,.298,.39,k%2?'#719a3f':'#427336',.145);
        orb(u+1.41*Math.cos(a),y+.761,v+1.23*Math.sin(a),.163,.141,.176,k%2?'#d04b64':'#ff9664',.234);
      }
    }
    for(const u of [34.82,44.86]){
      const v=side*32.36,y=top(u,v);
      palm(q,u,y,v,9.91,u*side);guard(u,v,.33,10);
    }
    for(let i=0;i<10;i++){
      const u=58.8+3.74*i,v=side*(57.99+4.59*Math.sin(1.728*i+side)),y=ground(u,v);
      if(y<1.7||ctx.blockedB?.(...world(u,v),y))continue;
      banyan(q,u,y,v,7.4+1.34*Math.cos(i+side),i+side);guard(u,v,.42,7.6);
    }
    for(const u of [52,63,74,85]){
      const v=side*47.317,y=top(u,v);
      for(let j=0;j<6;j++)b(u,y+.47,v+.113*(j-2.5),2.523,.108,.098,'#a26b44',.145);
      for(const i of [-1,1])b(u+.961*i,y+.239,v,.179,.475,.59,gray,.16);
      guard(u,v,.44,.499);guard(u-.914,v,.31,.499);guard(u+.914,v,.31,.499);
    }
  }
  board.finish();
  const y=top(94.9,0);
  for(let i=0;i<3;i++)b(94.9,y+i*.177,0,3.927-i*.44,.221,4.648-i*.44,i===1?gray:stone,.231);
  pole(94.9,y+9.07,0,.116,17.55,'#e3d4b9',.236,12,.063);orb(94.9,y+17.88,0,.188,.188,.188,gold,.438);
  ctx.addObs?.(...world(94.9,0),.127,18);
  flag(ctx,root,y);
  ctx.surfaces.push((x,z)=>{
    if(x<302||x>315||z<373||z>385)return null;
    const [u,v]=local(x,z);
    for(let i=2;i>=0;i--)if(Math.abs(u-94.9)<1.961-i*.22&&Math.abs(v)<2.326-i*.22)return y+i*.177+.111;
    return null;
  });
  q.finish();
}

// 对芙蓉湖的真实岸线三角化。倒影根据视点投影到塔楼立面上，波纹只扰动倒影，不再重画整座城市。
function mirror(ctx,root){
  const lake=ctx.xmuSwans;if(!lake)return;
  const pts=lake.lake.map(point=>new T.Vector2(...local(...point)));
  const faces=T.ShapeUtils.triangulateShape(pts,[]);
  const g=new T.BufferGeometry().setFromPoints(pts.map(v=>new T.Vector3(v.x,lake.level+.029,v.y)));
  g.setIndex(faces.flat());
  const uniforms={night:ctx.U.uNight,wave:ctx.U.uTime,dusk:{value:ctx.getTod?.()==='dusk'?1:0}};
  ctx.onTod.push(()=>{uniforms.dusk.value=ctx.getTod?.()==='dusk'?1:0;});
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,depthWrite:false,transparent:true,forceSinglePass:true,uniforms,
    vertexShader:`varying vec2 st;void main(){st=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 st;
      uniform float night, wave, dusk;
      float hash(vec2 p){return fract(52.982*fract(dot(floor(p),vec2(.06711,.005838))));}
      void main(){
        vec2 d=cameraPosition.xz-vec2(221.,341.);
        vec2 eye=vec2(dot(vec2(.920515,.39070),d),dot(vec2(-.39070,.920515),d));
        float w1=sin(.54*st.x+.72*wave+.6*st.y)+.61*sin(st.x*4.-1.34*wave-.3*st.y);
        float w2=.8*sin(-.69*wave+st.x*7.1+sin(st.y*1.33+wave))+.72*sin(st.x*2.7+wave);
        float f=(st.x-16.)/max(.1,eye.x-st.x);
        float h=(cameraPosition.y-1.4)*f+.51*w1+.73*w2;
        float u=abs(st.y+(st.y-eye.y)*f+1.09*w1+.85*w2);
        vec3 water=mix(mix(vec3(.147,.423,.493),vec3(.68,.268,.239),dusk),vec3(.018,.062,.148),night);
        float edge=smoothstep(0.,12.,eye.x-st.x)*smoothstep(1.,10.,h);
        float head=16.-max(0.,h-86.)*1.23;
        float mass=(1.-smoothstep(head-1.,head+1.,u))*(1.-smoothstep(96.,99.,h));
        float roof=smoothstep(84.,87.,h);
        vec3 form=mix(vec3(.123,.265,.326),vec3(.68,.153,.072),roof);
        float side=abs(mod(u+24.,48.)-24.);
        float win=step(.61,hash(vec2(u*.29,h*.26)))*.14;
        vec3 col=mix(form,vec3(.13,.151,.219),night)
            +vec3(1.,.52,.168)*(.25+.75*max(night,dusk))*(win+.66*roof+.43*smoothstep(10.,14.,u));
        float wing=(1.-smoothstep(10.,14.,side))*(1.-smoothstep(25.,36.,h))*step(20.,u)*step(u,104.);
        float sheen=step(.96,hash(vec2(st.x*2.91+wave*.671,st.y*.72)))*max(0.,w2);
        float v=edge*max(mass,wing);
        water=mix(water,col,(.7+.1*w1)*v)+vec3(.32,.309,.31)*sheen*(.27+.31*dusk);
        gl_FragColor=vec4(water,.4+.28*v+.042*w1);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  material.userData.toy=true;
  const me=new T.Mesh(g,material);me.name='芙蓉湖 · 嘉庚楼群水影';me.renderOrder=.5;root.add(me);
}
export function jiagengPlaza(ctx){
  if(!newSquare)return;
  const root=new T.Group();root.name='芙蓉湖西岸 · 嘉庚广场';root.position.set(221,0,341);
  root.rotation.y=-.4014;ctx.scene.add(root);forecourt(ctx,root);mirror(ctx,root);
  ctx.onFrame.push(()=>{const p=ctx.camera.position;root.visible=(p.x-325)**2+(p.z-385)**2<1450**2;});
}

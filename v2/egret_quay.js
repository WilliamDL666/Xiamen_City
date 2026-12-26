// 白鹭洲中公园。依据摄影中的梳发侧影、上宽下窄的拼石和水边方台复建。
// https://www.chinaqw.com/qx/2018/10-03/203968.shtml
// https://fj.cri.cn/20180705/e09ce52c-73ff-cf9a-b1ff-a8d4de1d5ae4.html
import * as T from 'three';
import {masonry} from './coast_batch.js?v=1012';

export const egretLanding=[-144.4,-3625.3];
const top=9.13;
function granite(){
  const profile=[
    [-.73,1.981,1.76,-.36,-.17],[.26,2.129,1.761,-.362,-.12],[1.32,2.304,2.202,-.27,-.065],
    [2.29,2.576,2.656,-.18,.041],[3.28,2.92,3.175,-.096,.136],[4.31,3.184,3.644,-.031,.378],
    [5.28,3.324,3.845,.021,.473],[6.28,3.217,3.678,.093,.305],[7.21,3.132,3.161,.139,-.186],
    [8.15,2.631,2.555,.131,-.348],[8.839,2.153,2.047,.076,-.24],[top,1.625,1.678,.024,-.066],
    [top+.006,.013,.013,0,0]
  ];
  const v=[],uv=[],tri=[],count=56;
  for(let i=0;i<profile.length;i++){
    const [y,w,d,cx,cz]=profile[i];
    for(let j=0;j<=count;j++){
      const a=j/count*Math.PI*2,r=.996+.038*Math.cos(3*a-.57*y)+.017*Math.sin(5*a+.41*y);
      v.push(cx+w*Math.sin(a)*r,y+(i<11 ? .133*Math.cos(3*a+i*.63):0),cz+d*Math.cos(a)*r);
      uv.push(j/count,i);
      if(i&&j){
        const k=i*(count+1)+j;
        tri.push(k-count-2,k-count-1,k,k-count-2,k,k-1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(tri);geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  const normal=geo.getAttribute('normal'),n=new T.Vector3(),m=new T.Vector3();
  for(let i=0;i<profile.length;i++){
    const j=i*(count+1);
    n.fromBufferAttribute(normal,j).add(m.fromBufferAttribute(normal,j+count)).normalize();
    normal.setXYZ(j,n.x,n.y,n.z);normal.setXYZ(j+count,n.x,n.y,n.z);
  }
  return geo;
}

// 原创水纹、羽形和星点投影用石面 UV 表达，无额外视频、音轨或全屏通道。
const rockPattern=`
  float dotSeed(vec2 id){return fract(52.982*fract(dot(id,vec2(.0671,.00584))));}
  vec3 graniteColor(vec2 uv,vec3 local){
    float row=floor(uv.y);
    float h=fract(uv.y);
    vec2 g=vec2(uv.x*13.+.39*row+.056*sin(uv.y*1.6),uv.y);
    float t=fract(g.x);
    vec2 edge=abs(fract(g)-.5);
    float delta=max(edge.x,edge.y);
    float joint=smoothstep(.476,.49,delta)*(1.-smoothstep(.15,.43,fwidth(delta)));
    float fleck=dotSeed(floor(local.xy*15.+local.z*7.));
    vec3 col=mix(vec3(.635,.544,.463),vec3(.868,.778,.653),dotSeed(floor(g)));
    col*=.913+fleck*.085+.027*(t+h);
    col*=mix(.46,1.,smoothstep(.11,.82,uv.y-1.));
    return col*(1.-.34*joint);
  }
  vec3 waterLantern(vec2 uv){
    float a=6.283185*uv.x,y=uv.y/11.;
    float w=sin(3.*a+2.1*sin(3.27*y+moment*.33)+.23*moment);
    float f=y+.115*w;
    float plume=pow(.5+.5*cos((f+sin(a*3.+moment*.33)*.06)*49.+1.37*moment),14.);
    vec3 col=mix(vec3(.028,.047,.214),vec3(.221,.08,.397),.45+.43*w);
    float wave=smoothstep(.05,.93,.51+.479*cos(1.65+moment*.28+8.*f));
    col=mix(col,vec3(.012,.307,.422),wave);
    float glint=pow(.5+.5*cos(17.*a+4.32*w+.8*moment),18.)*sin(3.*y);
    col+=(.13*plume+.19*glint)*vec3(.404,.846,1.);
    float swirl=pow(.5+.5*sin(20.*f+.44*moment),28.);
    col+=vec3(.91,.43,.174)*swirl*max(0.,.71-w)*.73;
    vec2 grid=uv*vec2(72.,3.);
    vec2 hash=floor(grid);
    float spark=dotSeed(hash);
    col+=vec3(.6,.77,1.)*step(.913,spark)*(1.-smoothstep(.01,.26,length(fract(grid)-.5)))*(.6+.51*cos(moment*1.8+77.*spark));
    return col*smoothstep(0.,.094,y);
  }
`;

export function morningEgret(ctx,figure,cx,cz,level){
  const group=new T.Group();group.name='白鹭洲 · 梳发与肩上的鹭鸟';group.position.set(cx,level,cz);
  const moment={value:0},night=ctx.U.uNight;
  const rockMat=new T.MeshLambertMaterial({color:'#fff8e9'});
  rockMat.userData.toy=true;
  rockMat.customProgramCacheKey=()=> 'egret-stone';
  rockMat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{moment,night});
    const varying='varying vec2 rockUv; varying vec3 local;\n';
    s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrockUv=uv;local=position;');
    s.fragmentShader=varying+'uniform float moment,night;\n'+rockPattern+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=graniteColor(rockUv,local);')
      .replace('#include <opaque_fragment>',`
        if(night>.006)outgoingLight+=night*waterLantern(rockUv);
        #include <opaque_fragment>`);
  };
  const stone=new T.Mesh(granite(),rockMat);
  stone.receiveShadow=stone.castShadow=true;stone.name='花岗石 · 逐层收脚';group.add(stone);
  figure.position.y=top-.006;figure.rotation.y=Math.PI+.093;group.add(figure);
  const marble=new T.MeshStandardMaterial({color:'#fff0d5',vertexColors:true,roughness:.78,emissive:'#fff0df',emissiveIntensity:.105});
  marble.userData.toy=true;
  figure.traverse(o=>{if(o.isMesh){o.material=marble;o.castShadow=true;o.receiveShadow=true;}});
  const ripple=mirror(moment,night);group.add(ripple);
  ctx.scene.add(group);
  ctx.colliders.push({p:[[-3,-3],[3,-3],[3,3],[-3,3]].map(([x,z])=>[x+cx,z+cz]),bb:[cx-3,cz-3,cx+3,cz+3]});
  ctx.onFrame.push(dt=>{
    const p=ctx.camera.position,d=(p.x-cx)**2+(p.z-cz)**2;
    group.visible=d<2450**2;
    if(!group.visible)return;
    figure.visible=d<914**2;
    ripple.visible=d<379**2&&p.y>level+.12;
    moment.value+=Math.min(.105,dt||0);
    if(figure.visible){
      const hue=.5+.5*Math.sin(moment.value*.249);
      marble.emissiveIntensity=.095+night.value*.373;
      marble.emissive.setRGB(1.-night.value*.68*hue,.843,1.-.32*(1.-night.value));
    }
  });
}

// 局部水面倒影只在石座前画一次。视点高度决定倒影的长度，用两组短波打断边缘。
function mirror(moment,night){
  const geo=new T.PlaneGeometry(61,61).rotateX(-Math.PI/2);
  const mat=new T.ShaderMaterial({
    uniforms:{moment,night},transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 offset;
      varying vec3 eye;
      void main(){
        offset=position.xz;
        eye=cameraPosition-modelMatrix[3].xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float moment,night;
      varying vec2 offset;
      varying vec3 eye;
      void main(){
        float d=length(eye.xz);
        if(d<.04)discard;
        vec2 axis=eye.xz/d;
        float r=dot(offset,axis);
        if(r<0.||r>d-.03)discard;
        float x=dot(offset,vec2(-axis.y,axis.x));
        float lengthRatio=(d-r)/d;
        float y=(eye.y+.05)*r/(d-r);
        float ch=sin(28.*r+3.6*x+1.73*moment)+sin(9.61*r-1.64*x+2.04*moment);
        x+=.207*ch;
        y+=ch*.31;
        float radius=2.055+1.413*sin(min(1.,y*.093)*3.1416)-smoothstep(6.,9.5,y)*.82;
        radius=mix(radius,.957-.59*smoothstep(10.,13.5,y),smoothstep(8.7,9.5,y));
        float alpha=1.-smoothstep(radius*lengthRatio-.24,radius*lengthRatio+.52,abs(x));
        alpha*=smoothstep(0.,.32,r)*(1.-smoothstep(9.4,13.72,y))*(1.-smoothstep(27.,30.,r));
        if(alpha<.012)discard;
        float glow=.5+.47*sin(moment*.37+ch*.854+y*1.58);
        vec3 col=mix(vec3(.26,.246,.187),mix(vec3(.117,.113,.63),vec3(.024,.564,.757),glow),night);
        col=mix(col,vec3(.83,.894,.93),smoothstep(8.1,9.31,y));
        gl_FragColor=vec4(col,alpha*(.345+.311*night+.109*ch));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geo,mat);mesh.position.y=.059;mesh.renderOrder=3;mesh.name='石影与水纹';return mesh;
}

// 桥头是半径 36 米的圆弧端面，石阶内缘在 40.5 米处。两头原来都缺行走面。
const b0=-.95,angle=.8,stepA=Math.PI*1.68-Math.PI*2;
export function pierHeight(x,z,wl){
  const t=x*Math.cos(angle)+z*Math.sin(angle)-38;
  const w=-x*Math.sin(angle)+z*Math.cos(angle);
  if(Math.abs(t)<5.001&&Math.abs(w)<5.001)return wl+.9;
  const a=Math.atan2(z,x),r=Math.hypot(x,z);
  if(a<b0+.014&&a>=stepA-.097&&r>=33.705&&r<=38.303)return wl+.9;
  if(a>=stepA-.097&&a<=stepA-.009&&r>=38.11&&r<40.577)return wl+.9-.649*Math.max(0,Math.min(1,(r-38.3)/2.2));
  return null;
}

export function basinEdge(ctx,cx,cz,wl){
  (ctx.blockers??=[]).push((x,z,y)=>{
    if(Math.abs(x-cx)>44||Math.abs(z-cz)>44||y>wl+2.16||y<wl-.38)return false;
    return basinBarrier(x-cx,z-cz);
  });
  const root=new T.Group();root.name='白鹭洲 · 水榭曲桥';root.position.set(cx,wl,cz);ctx.scene.add(root);
  const q=masonry(ctx,root,'桥头石坡、望柱与弧岸');
  const pt=(a,r,h)=>[r*Math.cos(a),h,r*Math.sin(a)];
  const stone='#dedbcb',white='#f4efdf',metal='#867968';
  const surface=(a,b,r,r2,h,h2)=>q.face([pt(a,r,h),pt(b,r,h),pt(b,r2,h2),pt(a,r2,h2)],stone,.193);
  const A=stepA-.097;
  for(let i=0;i<6;i++){
    const a=A+i*(b0-A)/6,b=a+(b0-A)/6;
    surface(a,b,33.705,38.302,.9,.9);
    for(const r of [33.708,38.297]){
      if(r>37&&a<stepA-.021)continue;
      q.face([pt(a,r,.9),pt(b,r,.9),pt(b,r,.361),pt(a,r,.361)],stone,.14);
      q.beam(pt(a,r,1.9),pt(b,r,1.9),.124,white,.393);
      if(i%2===0)q.beam(pt(a,r,.91),pt(a,r,1.91),.117,stone,.291);
    }
  }
  for(let i=0;i<3;i++){
    const a=A+i*.088/3,b=a+.088/3;
    surface(a,b,38.302,40.588,.901,.25);
    for(let j=0;j<6;j++)q.beam(pt(a,38.31+.376*j,.91-.107*j),pt(b,38.31+.376*j,.91-.107*j),.022,'#b3ad9f',.118);
  }
  for(const a of [A,A+.088])q.face([pt(a,38.301,.9),pt(a,40.586,.25),pt(a,40.586,.061),pt(a,38.301,.061)],stone,.181);
  // 西岸石质矮凳与圆头望柱。中央和两端留出走到水边的空间。
  const a0=.72*Math.PI;
  for(let j=0;j<42;j++){
    const a=a0+j*.0718;
    if(j%7===3||j===41)continue;
    for(const t of [.008,.058])q.box(...pt(a+t,40.92,.411),.51,.329,.39,stone,.148,-a-t);
    q.box(...pt(a+.0345,40.92,.629),.64,.148,2.813,white,.205,-a-.0345);
    const [x,,z]=pt(a,40.78,.25);
    q.pole(x,.814,z,.192,1.132,white,.259,10);
    q.orb(x,1.38,z,.192,.208,.192,white,.291,1);
    q.beam(pt(a,40.546,1.137),pt(a,41.019,1.137),.226,metal,.142);
    if(j%3===1)q.box(...pt(a+.032,40.663,.489),.038,.073,1.82,'#fff6bf',1.265,-a-.032);
  }
  // 平台与弧桥相接一边不封口。
  q.at(38*Math.cos(angle),0,38*Math.sin(angle),-angle);
  for(const [x,z,w,d] of [[-4.87,0,0,9.7],[4.87,0,0,9.7],[0,4.87,9.7,0],[2.43,-4.87,4.88,0]]){
    const n=Math.ceil((w+d)/1.68);
    for(let j=0;j<=n;j++)q.box(x+w*(j/n-.5),1.443,z+d*(j/n-.5),.136,1.09,.136,stone,.188);
    for(const y of [1.168,1.425,1.671,1.918])q.box(x,y,z,.12+w,y>1.81 ? .109 : .039,.12+d,y>1.81?white:metal,.213);
  }
  for(const x of [-3.81,3.81])for(const z of [-3.81,3.81])q.pole(x,-.59,z,.361,2.386,stone,.119);
  q.finish({shadow:true});
  ctx.onFrame.push(()=>{const p=ctx.camera.position;root.visible=(p.x-cx)**2+(p.z-cz)**2<610**2;});
}

// 防止从座椅和护栏中间穿过。与石坡、平台重合的一段不封，以免拦住登桥方向。
export function basinBarrier(x,z){
  const r2=x*x+z*z;
  if(r2<32**2||r2>44**2)return false;
  const r=Math.sqrt(r2),a=Math.atan2(z,x);
  if(r>40.39&&r<41.446){
    const q=((a<0?a+Math.PI*2:a)-.72*Math.PI)/.0718;
    if(q>=0&&q<41&&Math.floor(q)%7!==3)return true;
  }
  const t=x*Math.cos(angle)+z*Math.sin(angle)-38,w=-x*Math.sin(angle)+z*Math.cos(angle);
  if(Math.abs(t)<=5.13&&Math.abs(w)<=5.13){
    return Math.abs(t)>4.6||w>4.6||w< -4.59&&t>-.23;
  }
  if(a<stepA-.099||a>.729)return false;
  return Math.abs(r-33.8)<.283||(a>stepA-.012&&Math.abs(r-38.2)<.28);
}

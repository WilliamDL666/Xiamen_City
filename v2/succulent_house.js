// 仙人掌科的海螺馆与多肉的扇贝馆。屋顶拱脚、窗框、入口和挡土墙共用轮廓。
import {masonry} from './coast_batch.js?v=1012';

const {sin,cos,PI,abs,hypot}=Math;
const white='#eff8ec',steel='#bcd4d3';
export function glazing(k){
  const glass=masonry(k.ctx,k.root,'云光 · 温室双曲面');
  return {glass,finish(){
    const o=glass.finish({transparent:true,opacity:.24,receive:false}),m=o.material;
    m.forceSinglePass=true;
    const edit=m.onBeforeCompile;
    m.customProgramCacheKey=()=> 'conservatory-day-v2';
    m.onBeforeCompile=s=>{
      edit(s);
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
        float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
        float glint=smoothstep(.93,1.,abs(dot(normal, normalize(vec3(.47,.78,.4)))));
        outgoingLight=mix(outgoingLight,vec3(.52,.85,1.),.29*rim);
        outgoingLight+=glint*.14;
        diffuseColor.a+=rim*.39+glint*.10;
        #include <opaque_fragment>`);
    };
  }};
}

export function shell(k,glass,X,Y,Z,rx,rz,fan=false){
  const {q,fine,sign,floors,ctx,local}=k,n=fan?24:32,rows=fan?6:8,V=Z+rz*cos(2*PI/n);
  const pt=(i,t,h=0)=>{
    const a=i*PI*2/n,s=sin(a),c=cos(a),u=t*PI*.5;
    const p=cos(u)*(fan?1+.027*cos(a*8)*sin(t*PI):1),r=sin(u);
    const eave=fan?3.42+.19*cos(8*a):5.28+1.05*cos(a+1.38);
    const y=eave*(1-r)+(fan?7.65:13.6)*r+(fan?.37*cos(a*8):.52*sin(a+5*t))*sin(PI*t);
    return [X+rx*s*p+(fan?0:-2.3*r),Y+y+h,Z+rz*c*p-(fan?3:1.2)*r];
  };
  const P=(i,h)=>[X+rx*sin(i*PI*2/n),Y+h,Z+rz*cos(i*PI*2/n)];
  // 入口让开两跨。左右两端扇形馆各保留折扇的八道隆起。
  for(let i=0;i<n;i++){
    const door=i===0||i===n-1,a=P(i,0),b=P(i+1,0);
    const fill=fan?'#d4bd99':'#d8bd95';
    q.face([[X,Y,Z],a,b],fill,.21);
    q.face([P(i,0),P(i,-5.4),P(i+1,-5.4),P(i+1,0)],i%3?'#98836b':'#a28c72',.07);
    for(let j=1;j<6;j++)q.beam(P(i,-j*.58),P(i+1,-j*.58),.033,'#816f5b',.04);
    if(!door){
      q.face([a,b,P(i+1,.53),P(i,.53)],'#a3b7ab',.18);
      glass.face([P(i,.54),P(i+1,.54),pt(i+1,0),pt(i,0)],i%3?'#7cc6dd':'#a1e4e4',.18);
      for(const h of [.56,2.17])q.beam(P(i,h),P(i+1,h),.078,white,.25);
      const mid=(a,b)=>a.map((v,i)=>(v+b[i])*.5);
      fine.beam(mid(P(i,.55),P(i+1,.55)),mid(pt(i,0),pt(i+1,0)),.048,steel,.26);
      if(!fan)q.beam(pt(i,0,-.62),pt(i+1,0,-.62),.096,white,.27);
    }
    if(i)q.beam(a,pt(i,0),i%2?.128:.191,white,.29);
    q.beam(pt(i,0),pt(i+1,0),.205,white,.33);
    for(let j=0;j<rows;j++){
      const A=pt(i,j/rows),B=pt(i+1,j/rows),C=pt(i+1,(j+1)/rows),D=pt(i,(j+1)/rows);
      const col=(i+j*2)%6===1?'#abdfed':i%4?'#92d1e4':'#7ebace';
      glass.face(j===rows-1?[A,B,D]:[A,B,C,D],col,.20);
      q.beam(A,D,i%2?.087:.155,white,.27);
      if(j)q.beam(A,B,j%2?.066:.094,steel,.21);
      if(!(i%4)){
        const h=-.33-.16*sin(PI*j/rows);
        q.beam(pt(i,j/rows,h),pt(i,(j+1)/rows,h),.079,steel,.31);
        fine.beam(pt(i,j/rows,h),D,.048,white,.34);
      }
    }
    if(!(i%4)){
      q.beam(pt(i,0,-.43),pt(i+1,0,-.43),.093,'#fff2c1',1.3);
      if(!i)continue;
      const x=X+(a[0]-X)*.941,z=Z+(a[2]-Z)*.941;
      q.pole(x,Y+.92,z,.13,1.84,'#e7edda',.21);
      q.pole(x,Y+1.98,z,.177,.28,'#fcffda',1.1,12);
    }
  }
  const crown=pt(0,1);
  q.pole(...crown,.79,.26,white,.38,20,.58);
  q.pole(crown[0],crown[1]+.184,crown[2],.36,.135,steel,.24,16);
  const w=rx*sin(2*PI/n);
  for(const a of [-1,1]){
    const x=X+w*a;
    q.box(x,Y+1.36,V+.05,.28,2.72,.4,white,.3);
    q.box(x,Y+.21,V+.06,.43,.42,.48,steel,.24);
    q.box(x,Y+2.68,V+.96,.127,.204,2.36,steel,.18);
    q.beam([x,Y+1.76,V+.12],[x,Y+2.68,V+1.6],.083,steel,.12);
    q.box(x,Y+2.68,V+1.0,.052,.085,1.89,'#fdf4c6',1.1);
  }
  glass.face([P(-1,2.78),P(1,2.78),pt(1,0),pt(-1,0)],'#95c6d5',.31);
  q.box(X,Y+2.78,V+.77,2*w+.93,.18,2.67,'#aad4cf',.28);
  q.box(X,Y+2.79,V+2.08,2*w+1,.212,.1,white,.37);
  q.box(X,Y+3.21,V+1.97,2*w-.16,.78,.22,fan?'#326467':'#863d2d',.23);
  sign(X,Y+3.22,V+2.092,2*w-.24,.726,fan?'多肉植物展馆':'仙人掌科植物展馆',fan?'SUCCULENTS':'CACTACEAE',fan?'#14665a':'#803529','#fff4dd',0);
  // 两馆从坡上坡下都能接近。圆弧墙以归一化半径检测，门外可直接走入。
  floors.push((x,z)=>((x-X)/rx)**2+((z-Z)/rz)**2<=1?Y:null);
  (ctx.blockers??=[]).push((x,z,y)=>{
    if(y>Y+4||y<Y-6)return false;
    const [u,v]=local(x,z),dx=u-X,dz=v-Z;
    if(abs(dx)>rx+.37||abs(dz)>rz+.37||(dz>0&&abs(dx)<w-.32))return false;
    return abs(hypot(dx/rx,dz/rz)-1)<.34/Math.min(rx,rz);
  });
  for(const j of [0,1,2]){
    const c=j===1?'#dfb374':'#9d7755';
    q.box(X+(2.26+.092*j),Y+.012,V-2.78,.082,.012,6.65,c,.18);
    q.box(X-(2.26+.092*j),Y+.012,V-2.78,.082,.012,6.65,c,.18);
  }
}

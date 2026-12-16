// 三园共用浪形。用同一相位控制表面、浮圈与玩家，不增加水面反射渲染通道。
// 参考 https://xm.bendibao.com/tour/2022630/73681.shtm 和方特水上乐园项目介绍。
export const refreshed=!new URLSearchParams(globalThis.location?.search).has('oldpark971');
const {sin,cos,PI,exp}=Math;
export function swell(u,x,z){
  const f=u*6%1,crest=24*f-9.6+.48*sin(x*.77+f*6),dz=z-crest;
  const height=(u>.68?1.65:1.12)*Math.min(1,f*7,(1-f)*10);
  return {crest,height,dz,y:height*exp(-dz*dz*.28)};
}
const vert=`
varying vec3 local;varying float depth;
varying float crest;
uniform float tick,front,power,tide;
void main(){
  vec3 p=position;
  float k=p.z-front-.48*sin(.77*p.x+tide);
  crest=power*exp(-.28*k*k);
  p.y+=crest+.016*sin(p.x*1.8+p.z*.9+tick*2.)+.013*cos(p.z*2.6-tick*2.3);
  local=p;depth=length((modelViewMatrix*vec4(p,1.)).xyz);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const frag=`
varying vec3 local;varying float depth;
varying float crest;
uniform float tick,night,front,tide,power,canal;
uniform vec2 size;
void main(){
  vec2 p=local.xz;
  float rim=canal>0.?abs(p.x)/size.x:length(p/size);
  if(rim>1.) discard;
  float d=depth;
  vec2 q=p*2.4;
  q+=.27*sin(q.yx*2.1+tick)+.13*sin(q.yx*3.7-tick*1.34);
  float a=sin(q.x+tick*.75)+sin(q.y*.77-tick*.87)+.54*sin(dot(q,vec2(.43,1.42))+tick*.46);
  float b=cos(q.y*2.24+tick*1.6)+.77*cos(q.x*1.8-tick*1.29);
  float caustic=1.-smoothstep(.03,.23,abs(a+b*.42));
  float glint=smoothstep(1.37,1.76,b)*smoothstep(-.12,.74,a);
  float atten=1.-smoothstep(18.,54.,d);
  vec3 blue=mix(vec3(.014,.235,.48),vec3(.055,.65,.67),.27+.51*rim+.105*a+.15*sin(.6*p.y+tick));
  blue+=vec3(.17,.37,.23)*caustic*atten*.61;
  vec3 gold=vec3(1.,.54,.15);
  float lantern=pow(.5+.5*cos(p.x*1.9+a*.47),5.)*smoothstep(.2,1.,rim);
  blue=mix(blue,mix(vec3(.013,.053,.146),gold,lantern*.7)+blue*.15,max(canal,.74*night));
  float foam=smoothstep(.54,.94,crest+.091*b+.09*a);
  foam=max(foam,smoothstep(.959,1.,rim+.016*b+.008*a));
  blue=mix(blue,vec3(.78,.96,1.),foam*(.77+.09*b)+glint*atten*.62);
  blue+=vec3(.054,.112,.105)*smoothstep(6.,24.,d);
  gl_FragColor=vec4(blue,1.);
  #include <colorspace_fragment>
}`;
// 水池、园湖与水巷复用水纹。近景只给造浪池分配高密度顶点。
export function poolSheet(T,parent,x,y,z,w,h,kind='pond'){
  const wave=kind==='wave',canal=kind==='canal';
  const geo=new T.PlaneGeometry(2*w,2*h,wave?56:12,wave?92:12);
  geo.rotateX(-PI/2);
  const uniform=value=>({value});
  const u={size:uniform(new T.Vector2(w,h)),power:uniform(0),tide:uniform(0),front:uniform(-10),
    tick:uniform(0),night:uniform(0),canal:uniform(canal?1:0)};
  const mat=new T.ShaderMaterial({uniforms:u,vertexShader:vert,fragmentShader:frag,toneMapped:false});
  mat.userData.noToy=true;
  const mesh=new T.Mesh(geo,mat);
  mesh.name=wave?'飓风湾 · 浪峰与泡沫':'园水 · 折光';mesh.position.set(x,y,z);parent.add(mesh);
  return (t,n=0,v=0)=>{
    u.tick.value=t;u.night.value=n;
    if(wave){
      const f=v*6%1;u.tide.value=f*6;u.front.value=24*f-9.6;u.power.value=swell(v,0,0).height;
    }
  };
}
// 水槽沿实际弧长铺设连续的流动水纹，保留原有槽壁与支架。
export function flume(T,q,sections){
  if(!sections.length)return;
  const g=new T.BufferGeometry(),xyz=[],uv=[],index=[];
  for(const {a,b,s,len} of sections){
    const k=xyz.length/3;
    for(const v of [a,b])for(const side of [-1,1])xyz.push(...v(side*1.31,.042));
    uv.push(-1,s,1,s,-1,s+len,1,s+len);
    index.push(k,k+1,k+3,k,k+3,k+2);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  const u={tick:{value:0}};
  const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,toneMapped:false,vertexShader:`
    varying vec2 flow;
    void main(){ flow=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`
    varying vec2 flow;
    uniform float tick;
    void main(){
      vec2 p=vec2(flow.x*8.,flow.y-2.54*tick);
      float s=sin(4.1*p.x+.68*sin(2.7*p.y)+.4*tick)+.71*cos(1.9*p.x-2.77*p.y);
      float v=cos(p.x*2.15+1.15*sin(s)+2.12*p.y);
      float edge=smoothstep(.78,1.,abs(flow.x)+s*.065);
      vec3 blue=mix(vec3(.027,.38,.59),vec3(.08,.76,.83),.56+.22*s);
      gl_FragColor=vec4(mix(blue,vec3(.86,.99,1.),.82*edge+.43*smoothstep(.78,1.,v)),1.);
      #include <colorspace_fragment>
    }`});
  mat.userData.noToy=true;
  q.root.add(new T.Mesh(g,mat));q.tick((dt,t)=>u.tick.value=t);
}

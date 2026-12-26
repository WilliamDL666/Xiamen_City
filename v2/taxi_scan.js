// 司机常从百米外接单。等候条直接使用扫描体的几何、车漆与同一时刻的进度。
// 两秒内最多绘制约 36 帧，实体车只增加一次绘制，不为零件单独编译材质。
import * as T from 'three';
const width=400,height=182;

export function paintSample(mesh,out,from){
  const m=mesh.material||{},g=mesh.geometry,col=m.vertexColors&&g.attributes.color;
  const c=m.color||{r:.18,g:.25,b:.31},n=m.name||'';
  const coat=/^c_(body|roof)/.test(n)?1:/glass/.test(n)?.75:/metal|chrome|handle|rim|headlight/.test(n)?.5:.09;
  for(let j=0;j<g.attributes.position.count;j++){
    const t=(from+j)*4;
    out[t]=c.r*(col?col.getX(j):1);
    out[t+1]=c.g*(col?col.getY(j):1);
    out[t+2]=c.b*(col?col.getZ(j):1);
    out[t+3]=coat;
  }
}

const vehicleVert=`
 attribute vec4 swatch;
 varying vec3 normalV,eyeV;
 varying vec4 shade;
 varying vec2 sideY;
 void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   normalV=normalMatrix*normal;
   eyeV=-p.xyz;shade=swatch;sideY=position.yz;
   gl_Position=projectionMatrix*p;
 }`;
const vehicleFrag=`
 uniform float twin;
 varying vec3 normalV,eyeV;
 varying vec4 shade;
 varying vec2 sideY;
 void main(){
   vec3 n=normalize(normalV),v=normalize(eyeV),r=reflect(-v,n);
   float edge=pow(1.-abs(clamp(dot(v,n),-1.,1.)),3.);
   float sky=smoothstep(-.35,.55,r.y);
   vec3 key=vec3(.57,.76,1.);
   float gloss=shade.a;
   vec3 base=shade.rgb;
   if(gloss>.97&&twin>.5){
     float z=max(sideY.y,0.);
     float belt=sideY.x-.933+.027*sideY.y+.012*z*z;
     base=mix(base,vec3(.594,.646,.721),smoothstep(-.009,.009,belt));
   }
   vec3 paint=base*(.58+.71*max(0.,dot(n,normalize(vec3(-.5,.74,.62))))+.18*sky);
   float strip=1.-smoothstep(.018,.078,abs(r.y+.19-r.x*.16));
   float trace=1.-smoothstep(.015,.041,abs(r.y-.56-r.x*.08));
   float line=smoothstep(.42,.78,abs(r.x))*(1.-smoothstep(.63,.98,abs(r.x)));
   float sheen=.037*sky+.17*strip+.22*trace+.077*line+.18*edge;
   if(gloss>.6&&gloss<.86)paint=mix(vec3(.009,.022,.065),vec3(.094,.29,.44),sky);
   paint+=key*gloss*sheen+vec3(.28,.23,.13)*smoothstep(.84,.98,r.y)*gloss;
   gl_FragColor=vec4(paint,1.);
   #include <colorspace_fragment>
 }`;

export function cabDisplay(ctx,frame,car,scan){
  const R=ctx.renderer,canvas=frame.querySelector('canvas'),draw=canvas.getContext('2d');
  if(!R||!draw||!scan?.group||R.getContext().isContextLost())return;
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(28,width/height,.1,28);
  const {m,root}=car,distance=Math.max(6.27,m.hl*2.74);
  const card=new T.Group();
  for(const src of scan.group.children){
    const item=src.clone(false);
    card.add(item);
  }
  const coat=new T.ShaderMaterial({uniforms:{twin:{value:m.vehicleId==='benz_s'?1:0}},vertexShader:vehicleVert,fragmentShader:vehicleFrag,toneMapped:false});
  const solid=new T.Mesh(card.children[1].geometry,coat);
  scene.add(card,solid);
  const dst=new T.WebGLRenderTarget(width,height,{colorSpace:T.SRGBColorSpace,
    samples:R.capabilities.isWebGL2?2:0,generateMipmaps:false});
  const temp=new T.Color(),paint=draw.createImageData(width,height);
  const pixels=new Uint8Array(paint.data.buffer);
  canvas.width=width;canvas.height=height;
  const state=frame.querySelector('span'),rule=frame.querySelector('i');
  state.textContent='接驾中';rule.style.transform='scaleX(0)';
  draw.clearRect(0,0,width,height);
  let last=-1,done=false;
  function finish(){
    if(done)return;
    done=true;coat.dispose();dst.dispose();scene.clear();
  }
  function tick(u){
    if(done||((u-last)<.028&&u<1))return;
    last=u;
    solid.visible=root.visible;
    card.visible=u<.96;
    const yaw=.58+.57*Math.sin(1.33*u);
    eye.position.set(Math.sin(yaw)*distance,2.54+.63*(1-u),Math.cos(yaw)*distance);
    eye.lookAt(0,m.h*.54,0);
    const rt=R.getRenderTarget(),alpha=R.getClearAlpha(),auto=R.autoClear,shadow=R.shadowMap.autoUpdate;
    R.getClearColor(temp);
    try{
      R.autoClear=true;R.shadowMap.autoUpdate=false;R.setRenderTarget(dst);R.setClearColor(0x11344e,1);
      R.render(scene,eye);
      R.readRenderTargetPixels(dst,0,0,width,height,pixels);
      draw.putImageData(paint,0,0);
      rule.style.transform='scaleX('+u+')';frame.hidden=false;
    }finally{
      R.setRenderTarget(rt);R.setClearColor(temp,alpha);
      R.shadowMap.autoUpdate=shadow;R.autoClear=auto;
    }
    if(u>=1){state.textContent='正在驶来';finish()}
  }
  return {tick,finish};
}

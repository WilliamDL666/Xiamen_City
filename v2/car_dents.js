import {panels} from './car_wear.js?v=1012';

// 以车身局部坐标记录受力。变形和漆面遮罩随车门一起动，永远保留原始 GLB 网格。
const patches=new WeakMap();
const SURFACE=/^(?:i_(?:door\w*|dash|trim|metal)|c_(body2?|roof|black|grille|frame|chrome|lamphouse|headlight|taillight|tailframe|lens|trim2?|glass|lightbar|jamb|plate|liner))$/;
const shader=`
  for(int i=0;i<6;i++){
    vec4 s=uScar[i];
    if (s.w==0.) break;
    vec3 v=vBefore-s.xyz;
    bool side=abs(s.w)>1.;
    float hit=abs(s.w)-(side?1.:0.);
    float depth=abs(side?v.x:v.z);
    if(depth>.53) continue;
    vec2 p=vec2(side?v.z:v.x,v.y);
    float r0=.16+.37*hit;
    float t=length(p*vec2(.77,1.22))/r0;
    if(uPanel==2.){
      if(hit<.32||uBroken<.5)continue;
      vec2 q=p-vec2(0.,uPane);
      float l=length(q);
      if(l>.43*hit)continue;
      float a=atan(q.y,q.x)+.05*sin(l*64.)+.067*sin(l*96.);
      float j=abs(sin(4.5*a+.25*cos(3.*a)));
      float line=1.-smoothstep(.0015,.014,j*l);
      float ring=abs(l-(.15+.024*cos(a*9.))*hit);
      line=max(line,(1.-smoothstep(.0005,.004,ring))*step(.04,cos(3.*a)));
      outgoingLight=mix(outgoingLight,vec3(1.,1.17,1.38),line*(1.-smoothstep(.11,.38,l/hit)));
    }else if(t<1.42&&uPanel!=3.){
      vec2 q=p/r0;
      float f=fract(sin(dot(floor(q*vec2(17.,84.)),vec2(31.1,73.7)))*1872.4);
      float cut=q.y+q.x*.23+.037*sin(5.*q.x)+.034*f;
      float a=abs(cut),b=abs(cut-.22+.05*q.x),c=abs(cut+.18-.07*q.x);
      float w=(.051+hit*.12)*max(0.,1.-t*.75)*(.7+.5*f);
      float mark=1.-smoothstep(w,w+.024,min(a,min(b*1.5,c*2.)));
      vec3 steel=mix(vec3(.03,.047,.067),vec3(.51,.57,.63),smoothstep(.12,.8,f)*.8+step(.043,cut)*.2);
      float edge=smoothstep(.18,.95,t);
      outgoingLight*=1.-(.2+.36*hit)*(1.-edge);
      outgoingLight+=vec3(.13,.14,.17)*exp(-125.*(t-.75)*(t-.75))*hit*max(0.,q.y);
      outgoingLight=mix(outgoingLight,steel,mark*(1.-smoothstep(.86,1.25,t)));
      if(uPanel==1.&&hit>.26)outgoingLight*=mix(.075,1.,smoothstep(.67,1.08,t));
    }
  }
`;
export function restoreCar(model) {
  const change=patches.get(model);
  if(!change)return;
  for(const [mesh,g,m] of change){
    mesh.geometry.dispose();mesh.material.dispose();mesh.geometry=g;mesh.material=m;
  }
  patches.delete(model);
}
export function syncTint(model,on){
  for(const [mesh,,m] of patches.get(model)||[])if(m.name==='c_glass')mesh.material.opacity=on?.073:.5;
}
export function dentCar(T,model,wear){
  restoreCar(model);
  const L=model.hl,W=model.hw,H=model.h;
  if(!(L>0&&H>0&&W>0))return;
  const marks=[];
  for(const part in panels){
    const a=wear[part];if(!a)continue;
    const side=part!=='nose'&&part!=='tail';
    const n=a.n*.01;
    const x=side?W*.86*a.r:W*.68*a.r,z=side?L*Math.max(-.64,Math.min(.33,a.f)):a.f*L;
    marks.push(new T.Vector4(x,H*(side?.45:.406),z,n+(side?1:0)));
  }
  if(!marks.length)return;
  while(marks.length<6)marks.push(new T.Vector4(0,0,0,0));
  const invRoot=model.group.matrixWorld.clone(),at=new T.Vector3(),local=new T.Vector3();
  // 递乘局部矩阵，避开厦门世界坐标上千米带来的浮点误差。
  const changes=[];patches.set(model,changes);
  function visit(o,parent) {
    if(o.matrixAutoUpdate)o.updateMatrix();
    const frame=parent.clone().multiply(o.matrix);
    if(o.isMesh&&o.geometry?.attributes.position&&SURFACE.test(o.material?.name))fold(o,frame);
    for(const child of o.children)visit(child,frame);
  }
  function fold(o,frame) {
    const g=o.geometry,m=o.material,orig=g.attributes.position,inv=frame.clone().invert();
    const box=g.boundingBox|| (g.computeBoundingBox(),g.boundingBox);
    const bounds=box.clone().applyMatrix4(frame);
    if(!marks.some(s=>s.w&&bounds.distanceToPoint(at.set(s.x,s.y,s.z))<1.1))return;
    const data=g.clone(),p=data.attributes.position,uv=new T.BufferAttribute(new Float32Array(p.count*3),3);
    const pane=m.name==='c_glass',lamp=/headlight|taillight|lamp|lens|lightbar/.test(m.name);
    for(let i=0;i<p.count;i++){
      at.fromBufferAttribute(orig,i).applyMatrix4(frame);
      uv.setXYZ(i,at.x,at.y,at.z);local.copy(at);
      for(const s of marks){
        if(!s.w)break;
        const side=s.w>1,force=side?s.w-1:s.w;
        if(force<.125)continue;
        const dx=at.x-s.x,dy=(at.y-s.y)*1.08,dz=at.z-s.z;
        // 同一车门的外板、内衬、把手沿厚度等量内收，避免内饰从凹痕中露出。
        const gap=side?Math.max(0,Math.abs(dx)-.45):Math.max(0,Math.abs(dz)-.38);
        const r2=dy*dy+gap*gap+(side?dz*dz:dx*dx),rad=.38+force*.54;
        if(r2>rad*rad)continue;
        const q=1-Math.sqrt(r2)/rad;
        const punch=q*q*(3-2*q)*force*(side?.139:.235);
        if(side)local.x-=Math.sign(s.x)*punch;else local.z-=Math.sign(s.z)*punch;
        local.y+=punch*(.14+.18*Math.sin((side?dz:dx)*19+dy*13));
      }
      local.applyMatrix4(inv);p.setXYZ(i,local.x,local.y,local.z);
    }
    data.computeVertexNormals();data.computeBoundingBox();data.computeBoundingSphere();
    data.setAttribute('aBefore',uv);
    const mat=m.clone(),key=m.customProgramCacheKey();
    mat.onBeforeCompile=function(s,r){
      m.onBeforeCompile.call(this,s,r);
      s.uniforms.uScar={value:marks};s.uniforms.uPane={value:H*.27};
      s.uniforms.uPanel={value:pane?2:lamp?1:/^i_|^c_liner/.test(m.name)?3:0};
      s.uniforms.uBroken={value:wear.glass?1:0};
      s.vertexShader='attribute vec3 aBefore;varying vec3 vBefore;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vBefore=aBefore;');
      s.fragmentShader='varying vec3 vBefore;uniform vec4 uScar[6];uniform float uPanel,uPane,uBroken;\n'+
        s.fragmentShader.replace('#include <opaque_fragment>',shader+'\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey=()=>key+'-local-impact-1';
    changes.push([o,g,m]);o.material=mat;o.geometry=data;
  }
  visit(model.group,invRoot.identity());
}

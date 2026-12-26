import {TAU,cos,sin,hash,gold,ice} from './wonder_kit.js?v=1012';

function particleBatch(kit,title,pts,values,col,vert,frag,index){
  const {T,root,uniforms}=kit,g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('speed',new T.Float32BufferAttribute(values,3));
  if(index)g.setIndex(index);
  const shade=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,vertexColors:true,
    transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending});
  shade.userData.noToy=true;shade.forceSinglePass=true;
  const item=index?new T.Mesh(g,shade):new T.Points(g,shade);
  item.name=title;item.renderOrder=index?2:3;root.add(item);
  g.computeBoundingSphere();g.boundingSphere.radius+=3.1;
  return item;
}
// 半透明地灯按真实地面高度落在铺装上，中心的软光不会把人物轮廓覆盖掉。
export function lightPools(kit,lights){
  const pts=[],col=[],values=[],idx=[],rgb=new kit.T.Color();
  for(const [x,z,r,h,k=0] of lights){
    const base=pts.length/3;
    rgb.set([gold,'#ff8563','#5bb9eb'][k%3]);
    for(let i=0;i<4;i++){
      const u=i<2?-1:1,w=i%3===0?1:-1;
      pts.push(x+r*u,h,z+r*w);values.push(u,w,r);col.push(rgb.r,rgb.g,rgb.b)
    }
    idx.push(base,base+1,base+2,base,base+2,base+3)
  }
  const m=particleBatch(kit,'铺地灯晕',pts,values,col,`
    attribute vec3 speed;varying vec2 uvLight;varying vec3 tint;
    void main(){
      uvLight=speed.xy;tint=color;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,`
    uniform float uNight;varying vec2 uvLight;varying vec3 tint;
    void main(){
      float d=dot(uvLight,uvLight);
      float a=max(0.,1.-d);
      gl_FragColor=vec4(tint,.29*a*a*smoothstep(.14,.94,uNight));
      #include <colorspace_fragment>
    }`,idx);
  kit.animate((t,night)=>{m.visible=night>.13})
}
export function drift(kit,areas){
  const pos=[],col=[],speed=[],tint=new kit.T.Color();
  for(let j=0;j<areas.length;j++){
    const [x,z,w,d]=areas[j];
    for(let i=0;i<69;i++){
      const a=hash(i*7.2+j*3.7)*TAU,r=Math.sqrt(hash(i+6.273+j));
      pos.push(x+w*sin(a)*r,.69+hash(i+42)*5.28,z+d*cos(a)*r);
      speed.push(a,.41+.518*hash(6*i+.57),.124+.063*hash(i+12.479));
      tint.set(i%5===0?ice:i%3?'#ffc862':'#ff96a7');col.push(tint.r,tint.g,tint.b)
    }
  }
  particleBatch(kit,'花丛流萤',pos,speed,col,`
    attribute vec3 speed;
    uniform float uTime,uScreen,uNight;varying vec4 tint;
    void main(){
      float a=uTime*speed.y+speed.x*9.;
      vec3 p=position+vec3(1.36*cos(a),.46*sin(a)+.19*cos(3.*a),1.11*sin(a));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      float w=uScreen*projectionMatrix[1][1]*speed.z/max(1.,-mv.z);
      gl_PointSize=clamp(w,1.,19.);
      tint=vec4(color,(.58+.42*sin(a*3.11))*(.24+.74*uNight)*smoothstep(.65,2.1,w));
    }`,`
    varying vec4 tint;
    void main(){
      vec2 p=abs(gl_PointCoord*2.-1.);
      float a=1.-smoothstep(.087,.61,p.x+p.y);
      gl_FragColor=vec4(tint.rgb,tint.a*(a+max(0.,1.-dot(p,p))*.27));
      #include <colorspace_fragment>
    }`)
}

// 两次绘制。林冠水影只在椭圆水面片元中运算，雾在一批小面片上随风起伏。
import * as T from 'three';
export function rainforestAir({detail,ctx,update},y,rx,rz){
  const clock={value:0},uniforms={clock,night:ctx.U.uNight};
  const water=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec2 pool;
      varying float graze;
      void main(){
        pool=position.xy;
        vec4 w=modelMatrix*vec4(position,1.);
        graze=1.-abs(normalize(cameraPosition-w.xyz).y);
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:`
      varying vec2 pool;
      varying float graze;
      uniform float night,clock;
      float crown(vec2 p) {
        vec2 i=floor(p),f=fract(p);
        vec4 a=fract(sin(dot(i,vec2(24.51,63.27))+vec4(0.,24.51,63.27,87.78))*1507.93);
        f=f*f*(3.-2.*f);
        return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);
      }
      void main(){
        vec2 p=pool;
        float edge=length(p);
        float sheen=sin(p.x*32.+clock*.73)*.009+sin(p.y*99.+clock*.82)*.015;
        float leaves=crown(6.*p+sheen)+.48*crown(18.*p+sheen*4.);
        float sky=smoothstep(.74,1.19,leaves+sheen*3.)*graze;
        vec3 base=mix(vec3(.014,.136,.119),vec3(.092,.246,.16),edge);
        base=mix(base,vec3(.012,.064,.036),smoothstep(.3,.74,leaves)*.74);
        vec3 color=mix(base,vec3(.44,.76,.61),sky*.63);
        color+=smoothstep(.019,.024,sheen)*.173*(.19+sky);
        color+=smoothstep(.88,1.,edge+sheen)*vec3(.053,.12,.055);
        gl_FragColor=vec4(mix(color,color*vec3(.22,.33,.53),night),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const pool=new T.Mesh(new T.CircleGeometry(1,56),water);pool.name='雾池 · 叶影与波光';
  pool.rotation.x=-Math.PI/2;pool.position.y=y;pool.scale.set(rx,rz,1);detail.add(pool);
  const plane=new T.PlaneGeometry();
  const mist=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock;
      varying vec2 vUv;
      varying float opacity,seed;
      void main(){
        vUv=uv;
        float n=instanceMatrix[0].x;
        seed=n;
        float w=instanceMatrix[1].y,h=instanceMatrix[2].z;
        vec3 a=instanceMatrix[3].xyz;
        a.x+=.83*sin(clock*.27+n);
        a.y+=.205*sin(clock*.58+n*1.77);
        a.z+=.72*cos(clock*.36+n*2.);
        vec4 eye=modelViewMatrix*vec4(a,1.);
        opacity=smoothstep(.66,3.1,-eye.z)*(.044+.016*sin(clock*.89+n*1.96)+.014*sin(clock*.41));
        eye.xy+=position.xy*vec2(w,h);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform float night,clock;
      varying vec2 vUv;
      varying float opacity,seed;
      void main(){
        vec2 p=vUv*2.-1.;
        float t=clock*.48+seed;
        float a=clamp(1.-dot(p,p)+.088*sin(7.*p.y+3.*p.x+t)+.069*cos(12.*p.x+1.3*t),0.,1.);
        float fog=smoothstep(.071,.966,a)*opacity;
        gl_FragColor=vec4(mix(vec3(.671,.907,.816),vec3(.166,.334,.47),night),fog);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const clouds=new T.InstancedMesh(plane,mist,73),m=new T.Matrix4();
  for(let i=0;i<73;i++){
    const a=i*2.4,R=i<48?5.45+.62*Math.cos(3*i):3.12+1.47*Math.cos(2.3*i);
    const h=i<48?.19+.45*Math.sin(i)**2:.74+1.86*Math.sin(i)**2;
    m.makeScale(.1+i,5.34+1.58*Math.sin(i),1.41+h*.96).setPosition(R*Math.sin(a)*1.11,y+h,R*Math.cos(a));
    clouds.setMatrixAt(i,m);
  }
  clouds.name='林间喷雾';clouds.frustumCulled=false;clouds.renderOrder=2;detail.add(clouds);
  update.push((dt,t)=>{clock.value=t;});
}

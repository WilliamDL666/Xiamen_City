// 只反射首层几组实体陈设。反射层与物件共享几何，在店外或切到楼上时跳过。
// 平面坐标计算水磨石嵌条、勾缝及软斑。窄的环境贴图单独模糊，不对场景做屏幕空间反射。
export function polish(T,parent,base,display,y,goods,proxy){
  const room=new T.Scene(),inverse=base.clone().invert(),eye=new T.Vector3();
  room.background=new T.Color('#dcc6af');
  const flip=new T.Group();
  flip.matrixAutoUpdate=false;
  flip.matrix.copy(base).multiply(new T.Matrix4().makeTranslation(0,2*y,0)).multiply(new T.Matrix4().makeScale(1,-1,1));
  for (const o of display.children) {
    if(o.material?.transparent)continue;
    if(!goods.has(o))flip.add(o.clone());
  }
  flip.add(proxy);room.add(flip);
  const low=matchMedia('(pointer:coarse)').matches,dim=low?296:600;
  const rt=new T.WebGLRenderTarget(dim,Math.floor(dim*.59),{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  const m=new T.MeshBasicMaterial({toneMapped:false}),amount={value:0};
  m.userData.noToy=true;
  m.onBeforeCompile=shader=>{
    shader.uniforms.stoneReflection={value:rt.texture};
    shader.uniforms.glaze=amount;
    const decl='varying vec4 vClip; varying vec2 vTile;\n';
    shader.vertexShader=decl+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vClip=gl_Position; vTile=position.xz;`);
    shader.fragmentShader=decl+`
      uniform sampler2D stoneReflection;
      uniform float glaze;
      float speck(vec2 u){
        vec3 p=fract(vec3(u.xyx)*vec3(.1031,.1030,.0973));
        p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 v=vTile;
      vec2 px=max(vec2(.001),fwidth(v));
      vec2 f=abs(fract(v*.5)-.5);
      vec2 seam=1.-smoothstep(vec2(.001),.001+px*.4,f);
      float g=.5*(speck(floor(v*34.))+speck(floor(v*68.)))-.5;
      float dots=g*(1.-smoothstep(.009,.09,length(px)));
      vec2 d1=max(vec2(0.),vec2(25.-v.x,v.y));
      float d=length(d1);
      float accent=1.-smoothstep(.27,.29,abs(d-14.));
      float arc=1.-smoothstep(.016,.044,abs(d-14.31));
      float spine=length((v-vec2(22.,30.))*vec2(.87,1.));
      float halo=1.-smoothstep(.024,.051,abs(spine-5.78));
      float fill=1.-smoothstep(.39,.43,abs(spine-6.24));
      float walk=smoothstep(7.,8.,d)*smoothstep(-15.,-13.,v.y)*(1.-smoothstep(32.,35.,v.x));
      float stone=max(fill,walk*accent);
      vec3 terrazzo=mix(vec3(.78,.716,.637),vec3(.207,.146,.103),stone);
      terrazzo-=max(walk*arc,halo)*vec3(.28,.34,.35);
      terrazzo+=dots*(.064+stone*.49)-.042*max(seam.x,seam.y);
      terrazzo+=.074*cos(v.x*.21-.8)*sin(v.y*.31);
      terrazzo-=.157*(1.-smoothstep(.0,1.4,abs(d-10.)))*walk;
      terrazzo-=.26*(1.-smoothstep(1.89,2.98,length((v-vec2(22.,30.))*vec2(.74,1.))));
      vec2 uv=vClip.xy/vClip.w*.5+.5+vec2(g*.00054,dots*.002);
      vec2 delta=vec2(.0011,.0024+.00065*g);
      vec3 bounce=texture2D(stoneReflection,uv).rgb*.5;
      bounce+=(texture2D(stoneReflection,uv+delta).rgb+texture2D(stoneReflection,uv-delta).rgb)*.25;
      float amt=glaze*(1.-.57*stone)*.59;
      outgoingLight=mix(terrazzo,1.13*bounce,amt)+vec3(.025,.025,.031);
      #include <opaque_fragment>`);
  };
  const geo=new T.PlaneGeometry(92,74);geo.rotateX(-Math.PI/2);geo.translate(3,y+.007,8);
  const pad=new T.Mesh(geo,m);
  pad.name='万象城 · 首层水磨石';pad.matrixAutoUpdate=false;pad.matrix.copy(base);parent.add(pad);
  const last=new T.Matrix4(),lastProj=new T.Matrix4();
  let active=false;
  pad.onBeforeRender=(r,scene,camera)=>{
    eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
    const dist=Math.max(0,Math.abs(eye.x-3)-42,Math.abs(eye.z-8)-36,2.9*(eye.y-y-4.3));
    amount.value=eye.y>y && camera.isPerspectiveCamera ? Math.min(1,Math.max(0,1-dist/16)) : 0;
    if(active||amount.value<=0||last.equals(camera.matrixWorld)&&lastProj.equals(camera.projectionMatrix))return;
    const old=r.getRenderTarget(),shadow=r.shadowMap.autoUpdate;
    try{
      active=true;r.shadowMap.autoUpdate=false;
      r.setRenderTarget(rt);r.clear();r.render(room,camera);
      last.copy(camera.matrixWorld);lastProj.copy(camera.projectionMatrix);
    }finally{
      r.setRenderTarget(old);r.shadowMap.autoUpdate=shadow;active=false;
    }
  };
  geo.addEventListener('dispose',()=>{rt.dispose();proxy.geometry.dispose();});
}

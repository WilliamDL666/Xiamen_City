// 商场细部。玻璃在厅内合一批，标牌与海报独立于楼体，地坪亮带在本地坐标计算。
export function glazing(T,root,tint='#b1e3eb',opacity=.19){
  const pos=[],uv=[],idx=[];
  function panel(a,b,c,d){
    const n=pos.length/3;
    pos.push(...a,...b,...c,...d);uv.push(0,0,1,0,1,1,0,1);
    idx.push(n,n+1,n+2,n,n+2,n+3);
  }
  function flush(){
    if(!idx.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
    const m=new T.MeshBasicMaterial({color:tint,side:T.DoubleSide,transparent:true,opacity,depthWrite:false,toneMapped:false});
    m.userData.noToy=true;m.forceSinglePass=true;
    m.onBeforeCompile=s=>{
      s.vertexShader='varying vec2 vPane;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPane=uv;');
      s.fragmentShader='varying vec2 vPane;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        float u=vPane.x-.3*vPane.y;
        float f=1.-smoothstep(0.,.14,abs(u-.58));
        float rim=1.-smoothstep(.0,.022,min(vPane.x,1.-vPane.x));
        outgoingLight=mix(outgoingLight,vec3(1.),f*.56+.32*vPane.y);
        diffuseColor.a*=.46+.46*(1.-vPane.y)+1.18*f+.66*rim;
        #include <opaque_fragment>`);
    };
    const o=new T.Mesh(g,m);o.renderOrder=2;o.name='夹层玻璃';root.add(o);
  }
  return {panel,flush};
}
export function cards(T,root,canvas,planes){
  const p=[],uv=[],idx=[];
  for(const {x,y,z,a=0,w,h,U=0,V=0,W=1,H=1} of planes){
    const n=p.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const d=(u-.5)*w;
      p.push(x+d*Math.cos(a),y+v*h,z-d*Math.sin(a));
      uv.push(U+u*W,1-(V+(1-v)*H));
    }
    idx.push(n,n+1,n+2,n,n+2,n+3);
  }
  const g=new T.BufferGeometry(),t=new T.CanvasTexture(canvas);
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  const m=new T.MeshBasicMaterial({map:t,toneMapped:false,alphaTest:.35});
  m.userData.noToy=true;root.add(new T.Mesh(g,m));
}
// 倒影中的灯槽按真实层高与栏边位置投影。只在可见的石材地面执行，不开镜像相机。
export function tileFloor(T,root,rects,ivory,sm=false){
  const g=new T.BufferGeometry(),p=[],idx=[];
  for(const [x0,x1,z0,z1,y] of rects){
    const n=p.length/3;
    p.push(x0,y,z0,x0,y,z1,x1,y,z1,x1,y,z0);idx.push(n,n+1,n+2,n,n+2,n+3);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);
  const m=new T.MeshBasicMaterial({color:ivory,toneMapped:false});
  m.userData.noToy=true;
  m.customProgramCacheKey=()=>sm?'ruby-terrazzo':'gallery-terrazzo';
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 vStone;varying vec3 vEyeRay;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vStone=position;vEyeRay=(cameraPosition-(modelMatrix*vec4(position,1.)).xyz)*mat3(modelMatrix);`);
    s.fragmentShader='varying vec3 vStone;varying vec3 vEyeRay;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=vStone.xz;
      vec2 a=floor(p/.96);
      float n=fract(sin(dot(a,vec2(142.39,47.189)))*341.17);
      vec2 grid=abs(fract(p/.96)-.5);
      float fade=1.-smoothstep(15.,48.,length(vEyeRay));
      outgoingLight*=1.-.041*n-.099*fade*smoothstep(.489,.5,max(grid.x,grid.y));
      vec2 b=p-vEyeRay.xz*min(6.,3.96/max(.1,vEyeRay.y));
      float shine=exp(-9.*abs(abs(mod(b.x+1.5,3.)-1.5)-1.36));
      shine*=.3+.7*smoothstep(.12,.46,abs(fract(b.y/6.)-.5));
      float dark=0.;
      ${sm?`
        float u=abs(p.x+71.8);
        if(u<7.5&&abs(p.y-41.)<29.&&vStone.y<1.){
          vec2 t=abs(fract((p-vec2(.0,floor(p.x/1.92)*.96))/vec2(1.92,2.88))-.5);
          if(t.x<.071&&t.y<.168)outgoingLight*=vec3(.35,.37,.39);
          shine=.88*exp(-1.6*abs(abs(b.x+71.8)-6.25));
          dark=.15*exp(-.7*abs(u-5.85));
          dark+=.115*smoothstep(4.,8.,u);
        }else dark=.22*exp(-2.25*abs(u-5.37));
        dark+=.17*exp(-.36*abs(p.y-53.9));
      `:`
        float r=length(b*vec2(.72,1.));
        shine+=.75*exp(-1.6*abs(r-9.7))+.39*exp(-2.9*abs(r-13.9));
      `}
      outgoingLight=outgoingLight*(1.-dark)+vec3(.25,.21,.18)*shine*fade;
      #include <opaque_fragment>`);
  };
  const floor=new T.Mesh(g,m);floor.name='抛光石材 · 灯槽倒影';root.add(floor);
}

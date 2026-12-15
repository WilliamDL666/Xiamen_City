// SM 厦门嘉禾路立面。改变外壳独立材质，不改门洞、通行几何、室内及商场共用贴图。
// 蓝玻璃按视线计算天光与城市轮廓，石材、釉面砖及折板按米排缝。夜景只用商场局部着色。
const skin = `
varying vec3 smP;
varying vec3 smN;
uniform float smNight;
uniform float smKind;
uniform vec3 smAnchor;
uniform vec2 smAxis;
float smRnd(vec2 s){return fract(sin(dot(mod(s,71.),vec2(17.184,47.36)))*3251.739);}
float smLine(float x,float w){
  float a=max(.001,fwidth(x));
  return (1.-smoothstep(w-a*.6,w+a*.6,abs(fract(x+.5)-.5)))*(1.-smoothstep(.18,.65,a));
}
vec3 smSurface(){
  vec3 result=vec3(0.);
  vec3 q=smP-smAnchor;
  vec3 p=vec3(dot(q.xz,smAxis),q.y,dot(q.xz,vec2(-smAxis.y,smAxis.x)));
  vec3 eye=normalize(smP-cameraPosition);
  vec3 n=normalize(smN);
  if(dot(eye,n)>0.)n=-n;
  vec3 r=reflect(eye,n);
  float u=abs(dot(n.xz,smAxis))>.65?p.z:p.x;
  float y=p.y;
  float k=smKind;
  float night=smNight;
  float sun=.59+.41*max(dot(n,normalize(vec3(-.62,.74,.44))),0.);
  if(k==1.||k==2.||k==5.){
    // 玻璃分格，窗框凹槽、顶板倒影、远处楼宇和天色。
    if(k==5.)u=38.*atan(p.x,p.z);
    vec2 st=vec2(u/(k==2.?2.45:1.9),y/(k==2.?5.8:2.64));
    float rnd=smRnd(floor(st));
    float sky=smoothstep(-.09,.60,r.y+.08*rnd);
    float h=atan(r.x,r.z)*10.+rnd*.05;
    float roof=.12*smRnd(vec2(floor(h),5.))+.19*smRnd(vec2(floor(h*.33),0.))-.06;
    float silhouette=smoothstep(roof-.003,roof+.003,r.y+.016*rnd);
    float reflection=.56+.44*silhouette;
    vec3 daylight=mix(vec3(.020,.11,.23),vec3(.32,.61,.79),sky);
    daylight+=vec3(.1,.12,.125)*smoothstep(.27,.38,r.y+.09*sin(5.*r.x)+.06*sin(14.*r.z));
    daylight*=reflection*(.86+.19*rnd);
    vec3 evening=mix(vec3(.008,.025,.06),vec3(.022,.10,.20),sky);
    vec2 a=fract(st);
    float shop=step(.52,rnd)*smoothstep(.1,.13,a.y)*(1.-smoothstep(.76,.79,a.y));
    float floorGlow=(.09+.47*shop)*(.26+.74*a.y);
    float bulbs=smLine(u*1.2,.055)*smLine(st.y-.74,.025);
    if(k==2.||k==5.){
      daylight=daylight*.69+vec3(.26,.15,.065)*floorGlow;
      evening+=vec3(.96,.56,.24)*(floorGlow+.6*bulbs);
    }else{
      evening+=mix(vec3(.033,.06,.1),vec3(.69,.34,.13),step(.81,rnd))*floorGlow;
    }
    float seams=max(smLine(st.x,.018),smLine(st.y,.012));
    vec3 glass=mix(daylight,evening,night);
    glass*=.78+.22*smoothstep(.01,.09,min(a.x,1.-a.y));
    result=mix(glass,mix(vec3(.22,.28,.30),vec3(.046,.064,.09),night),seams*.87);
  } else {
  bool shell=k==4.;
  if(shell)u=39.*atan(p.x,p.z);
  vec2 uv=shell?vec2(u/4.084,(y-6.)/3.35):vec2(u/1.4,y/.65);
  vec2 tile=shell?vec2(uv.x+uv.y,uv.x-uv.y):uv;
  float grain=smRnd(floor(tile));
  vec2 a=fract(tile);
  float seam=max(smLine(tile.x,.012),smLine(tile.y,.012));
  float edge=max(smLine(tile.x-.02,.012),smLine(tile.y-.02,.012));
  float facet=shell?(.68+.15*grain+.18*step(a.x,a.y)+.09*a.x):(.87+.13*grain);
  float beam=pow(max(0.,cos(u*1.54)),4.)*exp(-abs(y-7.)*.16);
  vec3 stone=vec3(.94,.887,.768)*facet;
  vec3 wall=mix(stone*sun,stone*vec3(.17,.18,.22)+vec3(.62,.34,.13)*beam,night);
  if(shell)wall+=vec3(.31,.23,.15)*exp(-.64*abs(y-32.))*(.16+night);
  result=wall*(1.-seam*.56)+edge*mix(vec3(.13),vec3(.034),night);
  }
  return result;
}`;

// 每个商场创建一套材质，沿用原 LOD；原商场区外不改用其它楼的材质。
export function smExterior(ctx,m,name,campaign){
  const T=ctx.THREE, one=name==='sm_in', key=one?'sm1':'sm2';
  const root=new T.Group(), [x,z]=m.toW(0,0), [u,w]=m.toW(0,1);
  root.name=name+'_facade';
  root.position.set(x,m.Y0,z); root.rotation.y=Math.atan2(u-x,w-z);
  const night={value:0};
  const axis=new T.Vector2(Math.cos(root.rotation.y),-Math.sin(root.rotation.y));
  const solid=[],lit=[], lamps=[]; let changed=0;
  const tag=mat=>{mat.userData.toy=true;return mat;};
  const ceramic=k=>{
    const mat=tag(new T.MeshBasicMaterial());
    mat.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{smKind:{value:k},smNight:night,smAnchor:{value:root.position},smAxis:{value:axis}});
      s.vertexShader='varying vec3 smP; varying vec3 smN;\n'+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      smP=(modelMatrix*vec4(transformed,1.)).xyz;
      smN=mat3(modelMatrix)*normal;`);
      s.fragmentShader=s.fragmentShader.replace('void main() {',skin+'\nvoid main() {').replace('#include <opaque_fragment>','outgoingLight=smSurface();\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey=()=> 'smJiaheSurface1';
    return mat;
  };
  const glass=ceramic(1),shop=ceramic(2),tile=ceramic(3),facets=ceramic(4),arcGlass=ceramic(5);
  const ivory='#f7f2e7',deep='#274358',steel='#8496a3',brass='#c5a171',blue='#1c4d8e';
  const matte=(color,metalness=.18)=>tag(new T.MeshStandardMaterial({color,roughness:.48,metalness}));
  const alloy=matte(steel,.52), blueM=matte(blue);
  const paneling={sm_atrium:glass,sm_wall:tile,sm_band:glass,glass_shop:shop,metal:alloy,
    sm2_blue:glass,sm2_white:tile,sm2_red:tile,sm2_gold:arcGlass,br_glass:glass};
  function replace(id){
    const lod=ctx.scene.getObjectByName('tripo:'+id);
    if(!lod)return;
    lod.traverse(o=>{
      if(!o.isMesh||!o.material?.name)return;
      const old=o.material,n=old.name.replace(/(\.\d+)?(_lo)?$/,'');
      // 原红底招牌和悬在屋顶的白牌一起收掉，保留店铺及玻璃门。
      if(/^sign_(red|w|gold)$/.test(n) && !(id==='sm_bridge' && n==='sign_red')){
        changed++;o.visible=false;
      }else{
        const mat=id==='sm_bridge' && n==='sign_red'?blueM:paneling[n];
        if(mat){changed++;o.material=mat;}
      }
    });
  }
  replace(key); if(one)replace('sm_bridge');
  const mesh=(geo,mat,a,b,c,ry=0)=>{
    const o=new T.Mesh(geo,mat);o.position.set(a,b,c);o.rotation.y=ry;root.add(o);return o;
  };
  const box=(a,b,c,W,H,D,col,ry=0,on=false,rz=0)=>(on?lit:solid).push([a,b,c,W,H,D,col,ry,rz]);
  const strip=(a,b,c,W,H,D,col='#fff0c9',ry=0)=>box(a,b,c,W,H,D,col,ry,true);
  const curve=(rad,y,h,left,right,mat)=>mesh(new T.CylinderGeometry(rad,rad,h,Math.ceil((right-left)*28),1,true,left,right-left),mat,0,y,0);
  const ring=(rad,b,h,d,col,on,start=-Math.PI,end=Math.PI)=>{
    const n=Math.ceil((end-start)*14);
    for(let j=0;j<n;j++){
      const ang=start+(end-start)*(j+.5)/n;
      box(Math.sin(ang)*rad,b,Math.cos(ang)*rad,(end-start)*rad/n+.055,h,d,col,ang,on);
    }
  };
  // 双层立体字。透明区域丢弃像素，正面和离墙的投影分别落在两张面上。
  function logo(x,y,z,b,h,kind,ang=0){
    const [canvas,g]=ctx.cv(1024,Math.ceil(1024*h/b));
    g.scale(1024/b,1024/b);
    const txt=(s,c,size,l,top,font='Arial')=>{
      g.textBaseline='middle';g.fillStyle=c;g.font='bold '+size+'px '+font+', "Microsoft YaHei"';
      g.fillText(s,l,top,b-l-.15);
    };
    if(kind==='main'){
      const R=h*.48;
      g.fillStyle='#fafcfa';g.beginPath();g.arc(R+.15,h/2,R,0,Math.PI*2);g.fill();
      g.fillStyle='#1550a9';g.beginPath();g.arc(R+.15,h/2,R*.922,0,Math.PI*2);g.fill();
      g.save();g.translate(h*.5,h*.52);g.transform(.84,0,-.1,1,0,0);
      txt('SM','#fff',h*.56,-h*.46,0,'Arial');g.restore();
      txt(one?'城市广场':'lifestyle',one?'#f9fcff':'#18488b',h*.62,h*1.11,h*.40);
      txt(one?'C I T Y    X I A M E N':'C  E  N  T  E  R',one?'#e0f7ff':'#295591',h*.225,h*1.16,h*.836);
    }else{
      g.textAlign='center';g.fillStyle='#fffaf0';g.textBaseline='middle';
      g.font='bold '+h*.7+'px "Microsoft YaHei",Arial';g.fillText(kind,b/2,h/2,b-.18);
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    for(const d of [0,.19]){
      const mat=tag(new T.MeshBasicMaterial({map,alphaTest:.34,color:d?'#ffffff':'#252f38',toneMapped:false}));
      mesh(new T.PlaneGeometry(b,h),mat,x+d*Math.sin(ang),y+(d?.1:-.07),z+d*Math.cos(ang),ang);
    }
  }
  // 嘉禾路一侧和圆楼各留一面滚动屏。弧屏按幕墙分格连续包覆，同个视角不再重复三次。
  const ad=campaign(ctx,one?0:1);
  const ledMat=tag(new T.MeshBasicMaterial({map:ad.tex,toneMapped:false}));
  const display=one?mesh(new T.PlaneGeometry(27,13.5),ledMat,39.5,17.13,41.66)
    :curve(39.85,17.2,10,-.99,-.49,ledMat);
  display.name='mall_led';display.onBeforeRender=ad.refresh;
  if(one){
    box(39.5,17.13,40.62,27.82,14.32,1.91,deep);
    // 长街面陶砖幕墙，保留通向二楼天桥的四米通道。
    for(const s of [-1,1]){
      const mid=s*62;
      for(const y of [10.16,15.36,20.56,25.76]){
        box(mid,y,40.35,75,.29,.95,ivory);
        box(mid,y-.22,40.29,75,.11,.69,deep);
        strip(mid,y-.1,40.8,75,.065,.09);
      }
      for(const px of [25,54,75,95]){
        const width=px===95?9:2.45;
        mesh(new T.BoxGeometry(width,20.21,1.63),tile,px*s,16.75,40.06);
        strip((px-1)*s,16.6,40.95,.075,19.8,.11);
      }
      for(const px of [8.92,14.82,20.73,23.93]){
        box(px*s,16.74,45.18,.36,32.6,.78,steel);
        box(px*s,16.74,45.65,.145,32.6,.24,ivory);
      }
      box(23.7*s,16.6,42.24,.78,33,6.8,ivory);
      strip(23.7*s,16.59,45.72,.105,32.9,.11);
    }
    // 中庭下部保留通高蓝玻窗，冠顶收成两叠铝板檐口。
    for(const y of [9.15,14.48,19.74,25.08,30.36]){
      box(0,y,45.12,47.58,.17,.67,deep);
      box(0,y+.13,45.35,47.58,.09,.38,steel);
    }
    box(0,33.56,45.39,50.1,1.15,1.45,ivory);
    strip(0,32.98,45.95,49.6,.09,.23);
    box(0,32.58,45.33,48.12,.12,1.65,steel);
    logo(0,24.35,46.02,29,7.35,'main');
    // 西翼内收大字和竖向装饰片。
    box(-39.5,18.12,40.95,25.8,8.42,1.37,blue);
    logo(-39.5,18.17,41.77,19,4,'SM  百 货');
    for(const a of [-1,1])for(let j=0;j<10;j++)
      box(-51.6+j*2.69,18.1+a*5.9,40.5,.29,3.1,.91,ivory,-.35);
    for(const j of [-85,85]){
      box(j,14.9,42.66,13,3.3,1.22,blue);
      logo(j,14.9,43.42,10,2.22,'SM CITY');
    }
  }else{
    // 白色菱形折板筒体，吊顶内缩，上下收边。分段开口让出玻璃门厅及背面的连廊。
    curve(39.14,23.3,18.6,-Math.PI,Math.PI,facets);
    for(const s of [-1,1]){
      // 西北侧弧面让出首层大门和三层红楼天桥，北面留蓝楼出入口。
      if(s===1){
        curve(39.14,9.95,8.19,.312,2.937,facets);
        curve(38.5,3.06,5.68,.321,2.91,arcGlass);
      }else{
        const a=-Math.PI*2/3;
        curve(39.14,9.95,8.19,-2.99,a-.077,facets);
        curve(39.14,9.95,8.19,a+.077,-.312,facets);
        curve(39.14,8.09,4.47,a-.077,a+.077,facets);
        curve(38.5,3.06,5.68,-2.91,a-.065,arcGlass);
        curve(38.5,3.06,5.68,a+.065,-.321,arcGlass);
        curve(38.5,4.93,1.96,a-.065,a+.065,arcGlass);
      }
    }
    ring(39.27,32.76,.72,.61,ivory);
    ring(39.27,32.28,.17,.59,'#fff0cf',true);
    ring(39.3,6.07,.64,.84,deep,false,-2.92,2.92);
    ring(39.5,6.38,.13,.57,'#ffe9be',true,-2.92,2.92);
    for(let j=0;j<40;j++){
      const a=.345+j*(Math.PI-.61)/39;
      for(const s of [-1,1])if(!(s<0&&Math.abs(a-2*Math.PI/3)<.08))box(38.68*Math.sin(a)*s,2.96,38.68*Math.cos(a),.17,5.8,.39,steel,a*s);
    }
    for(const s of [-1,1])ring(39.55,17.2+5.11*s,.38,.79,deep,false,-1.003,-.477);
    for(const a of [-.995,-.485])box(39.5*Math.sin(a),17.2,39.5*Math.cos(a),.44,10.42,.81,deep,a);
    // 圆墙前的招牌由背部铝轨承托，不再立在屋顶。
    for(const px of [-9.42,-4.85,.2,4.45,8.15]){
      const dz=40.18-Math.sqrt(39.1**2-px**2);
      box(px,24.6,40.03-dz/2,.13,.16,dz,deep);
    }
    logo(0,24,40.04,25.6,6.35,'main');
    for(const s of [-1,1]){
      box(s*11.86,7.06,42.5,.43,14,.62,steel);
      for(let j=0;j<8;j++)box((7.93+j*.5)*s,10.88,42.88,.125,5.5,.32,brass);
    }
    box(0,14.03,40.65,24.6,.44,4.52,ivory);
    for(const a of [.72,1.16,1.6]){
      const cx=39.35*Math.sin(a), cz=39.35*Math.cos(a);
      box(cx,14.9,cz,11.3,3.47,.69,deep,a);
      logo(cx+.39*Math.sin(a),14.9,cz+.39*Math.cos(a),10,2.11,a<1?'SM  BEAUTY':a<1.5?'CITY  CAFE':'LIFESTYLE',a);
    }
    strip(0,13.79,42.75,24.1,.12,.26);
    // 临街蓝宝石与红宝石斜切装饰檐，保留连廊窗。
    for(const yy of [6.28,24.25,34.9]){
      box(40.57,yy,-73.8,.91,.42,58.45,ivory);
      strip(40.94,yy-.28,-73.8,.26,.092,58.25);
    }
    box(40.73,29.53,-68,1.3,6,21,deep);
    logo(41.47,29.44,-68,17.52,3.9,'万 达 影 城',Math.PI/2);
    box(-54.5,16,40.5,1.84,5.96,26,deep);
    logo(-53.43,16,40.5,22,3.85,'红宝石  ·  运动潮流',Math.PI/2);
  }
  const depth=one?50.68:45.1, clear=one?8:7, face=one?44.8:42.61;
  const span=one?32.5:30.55;
  box(0,7.67,depth,span,1.11,1.24,deep);
  box(0,8.29,depth,span+.42,.21,1.53,ivory);
  strip(0,8.13,depth+.67,span,.076,.09);
  strip(0,7.14,depth+.5,span,.1,.36);
  logo(0,7.63,depth+.7,11.2,1,one?'SM城市广场    |    01':'SM新生活广场    |    黄宝石');
  for(let j=-13;j<=13;j++){
    box(j*1.1,7.02,depth-2.43,.145,.24,5.55,brass);
    if(!(j%2))strip(j*1.1,6.86,depth-2.43,.091,.057,4.94);
  }
  for(const s of [-1,1]){
    const a=s*(clear+.69);
    box(a,3.55,face,1.32,7.1,1.19,steel);
    box(a,3.57,face+.55,1.05,7.02,.36,ivory);
    strip(a,3.55,face+.74,.086,6.98,.056);
    for(let j=0;j<6;j++)box(a,(j+1)*.99,face+.76,1.07,.028,.047,deep);
    // 门厅内壁铝合金分格，门洞净空保持原值。
    for(let j=0;j<8;j++){
      box(s*(clear-.02),3.23,face-1-j*1.85,.16,6.51,.18,steel);
      strip(s*(clear-.06),5.96,face-1.96-j*1.85,.17,.08,1.8);
    }
  }
  const lamp=tag(new T.MeshBasicMaterial({color:'#ffefdd',toneMapped:false}));
  const structure=matte('#ffffff');
  function batch(parent,list,mat){
    const inst=new T.InstancedMesh(new T.BoxGeometry(),mat,list.length),aux=new T.Object3D();
    list.forEach(([x,y,z,W,H,D,c,a,rz],i)=>{
      aux.position.set(x,y,z);aux.scale.set(W,H,D);aux.rotation.set(0,a||0,rz||0);
      aux.updateMatrix();inst.setMatrixAt(i,aux.matrix);inst.setColorAt(i,new T.Color(c));
    });
    inst.receiveShadow=true;parent.add(inst);
  }
  batch(root,solid,structure);batch(root,lit,lamp);
  if(one){
    const bridge=ctx.scene.getObjectByName('tripo:sm_bridge');
    if(bridge){
      const frame=new T.Group(), bars=[],glow=[];
      frame.position.copy(bridge.position);frame.quaternion.copy(bridge.quaternion);
      frame.name='sm_bridge_frame';ctx.scene.add(frame);
      // 桥梁本地坐标转换到商场坐标，标识贴住两侧箱梁。
      for(const side of [-1,1]){
        const pos=new T.Vector3(0,9.99,side*3.99).applyQuaternion(bridge.quaternion).add(bridge.position);
        pos.sub(root.position).applyAxisAngle(new T.Vector3(0,1,0),-root.rotation.y);
        logo(pos.x,pos.y,pos.z,9.35,1.65,'SM   厦 门',bridge.rotation.y-root.rotation.y+(side===1?0:Math.PI));
      }
      for(const s of [-1,1]){
        for(let j=0;j<20;j++){
          const d=s*3.16;
          bars.push([-34.39+j*3.62,7.59,d,.18,4.83,.32,ivory,0,(j%2?1:-1)*.87]);
          bars.push([-36.20+j*3.62,7.6,d,.165,3.32,.23,ivory]);
        }
        for(const y of [5.38,9.14]){
          bars.push([0,y,s*3.38,72.8,.51,.83,ivory]);
          glow.push([0,y-.19,s*3.81,72.52,.105,.087,'#ffedca']);
        }
      }
      batch(frame,bars,structure);batch(frame,glow,lamp);
      root.userData.bridgeFrame=frame.uuid;
      lamps.push(frame);
    }
  }
  const relight=t=>{
    night.value=t.night;
    lamp.color.setScalar(.64+t.night*.51);
    ledMat.color.setScalar(.93-t.night*.38);
  };
  relight(ctx.look?.TOD?.[ctx.getTod?.()] || {night:0});
  ctx.onTod.push(relight);
  ctx.scene.add(root);
  const cull=()=>{root.visible=root.position.distanceToSquared(ctx.camera.position)<550*550;for(const obj of lamps)obj.visible=root.visible;};
  cull();ctx.onFrame.push(cull);
  return {screens:1,parts:solid.length+lit.length,surfaces:changed,draws:root.children.length};
}

// 海底装饰只在近岸和游泳时启用，以世界坐标布置，不跟随镜头滑动。
const {PI,sin,cos,hypot,max,min}=Math;
const hash=x=>{const y=sin(x*15.313)*10463.114;return y-Math.floor(y)};
export function tidalLife(ctx,pier){
  const {THREE:T,scene,ground,U}=ctx, root=new T.Group();
  root.name='浅湾生态';root.userData.noFarCull=true;scene.add(root);
  const obj=new T.Object3D(),c=new T.Color();
  function batch(g,n,m=new T.MeshStandardMaterial({roughness:.7})){
    const o=new T.InstancedMesh(g,m,n);
    o.frustumCulled=false;
    o.count=0;root.add(o);return o;
  }
  function put(o,tint,x,y,z,w,h,l,yaw=0,roll=0,pitch=0){
    obj.position.set(x,y,z);obj.scale.set(w,h,l);obj.rotation.set(pitch,yaw,roll,'YXZ');obj.updateMatrix();
    o.setMatrixAt(o.count,obj.matrix);
    o.setColorAt(o.count++,c.set(tint));
  }
  const changed=o=>{o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true};
  const rock=batch(new T.DodecahedronGeometry(1,0),510);
  const weed=batch(new T.SphereGeometry(1,5,5),1240);
  for(const mesh of [weed,rock])mesh.material.userData.noToy=true;
  weed.material.onBeforeCompile=s=>{
    s.uniforms.uOceanTime=U.uTime;
    s.vertexShader='uniform float uOceanTime;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.x+=.53*pow(1.+position.y,2.)*sin(instanceMatrix[3].x+uOceanTime*1.45+position.y);');
  };
  const fins=batch(new T.ConeGeometry(1,1,4).rotateZ(-PI/2),68);
  const fish=batch(new T.SphereGeometry(1,10,7),290);
  fish.material.userData.noToy=true;fins.material.userData.noToy=true;
  const bubbles=batch(new T.IcosahedronGeometry(1,0),196,new T.MeshBasicMaterial({transparent:true,opacity:.78,depthWrite:false}));
  bubbles.renderOrder=2;
  const pebbles=['#355558','#274548','#507843','#ad7450','#24645d'];
  const floor=new T.Mesh(new T.PlaneGeometry(56,56,64,64).rotateX(-PI/2),new T.ShaderMaterial({
    uniforms:{time:U.uTime,night:U.uNight,beach:{value:0}},
    vertexShader:`
      varying vec3 pos;
      void main(){
        pos=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`
      varying vec3 pos;uniform float time,night,beach;
      vec2 noise2(vec2 p){return fract(sin(vec2(dot(p,vec2(17.3,72.1)),dot(p,vec2(42.1,29.7))))*7053.9);}
      float lightPool(vec2 p){
        vec2 k=floor(p), f=fract(p);
        float a=4.,b=4.;
        for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
          vec2 off=vec2(float(x),float(y));
          vec2 wob=sin(time*.75+noise2(k+off)*6.28)*.32;
          vec2 d=off+.5+wob-f;
          float l=dot(d,d);b=min(b,max(l,a));a=min(a,l);
        }
        return 1.-smoothstep(.0,.093,b-a);
      }
      void main(){
        if(pos.y>mix(-.12,1.26,beach))discard;
        vec2 p=pos.xz;
        vec2 q=p*1.05+.153*sin(p.yx*4.+time*.65)+.117*cos(p.xy*1.88-time*.37);
        float ray=lightPool(q)*(.66+.34*sin(q.x+time*.6))+.26*lightPool(q*.74-time*.15);
        float grain=noise2(floor(p*48.)).x;
        float d=distance(pos,cameraPosition);
        vec3 sand=mix(vec3(.73,.57,.38),vec3(.076,.426,.349),smoothstep(.6,5.5,-pos.y));
        vec3 lit=sand*(.77+.13*grain+.16*sin(8.*q.y))+ray*vec3(.69,.83,.46);
        vec3 color=mix(lit,vec3(.02,.25,.35),smoothstep(3.,18.,d));
        vec3 beachSand=mix(vec3(.52,.32,.143),vec3(.91,.703,.407),smoothstep(.0,.68,pos.y));
        color=mix(color,beachSand*(.85+grain*.19),smoothstep(-.52,.17,pos.y));
        gl_FragColor=vec4(color*(1.-night*.81),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  floor.frustumCulled=false;root.add(floor);
  let tile='';
  function bed(x,z){
    const cx=Math.round(x/8)*8,cz=Math.round(z/8)*8,key=cx+','+cz;
    if(key===tile)return;
    tile=key;
    floor.position.set(cx,0,cz);
    const beach=floor.material.uniforms.beach.value=(hypot(cx-pier.x,cz-pier.z)<82||hypot(cx-875,cz-1045)<214)?1:0;
    const pos=floor.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=cx+pos.getX(i),z=cz+pos.getZ(i);
      const g=ground(x,z);
      pos.setY(i,beach&&g>-.4?g+.021:g+.096+.047*sin(x*3.2+z));
    }
    pos.needsUpdate=true;
    rock.count=weed.count=0;
    for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
      const seed=(cx+i*4)*3.1341+(cz+j*4)*7.81;
      const x=cx+i*4+hash(seed+2)*3,z=cz+j*4+hash(seed+5)*3,g=ground(x,z);
      if(g>-.92||hash(seed)<.42)continue;
      for(let n=0;n<4;n++){
        const a=n*1.537,h=.18+.58*hash(seed+n*441);
        put(rock,pebbles[(hash(seed+n)*5)|0],x+n*.29*cos(a),g+.048,z+n*.29*sin(a),
          h*1.38,h*.86,h*1.17,a,.5*hash(seed*4+n));
      }
      for(let n=0;n<10;n++){
        const a=hash(seed+72*n)*2*PI,h=.23+.49*hash(seed+n+7);
        put(weed,n%3?'#287a56':'#96b243',x+cos(a)*.88,g+h*.69,z+sin(a)*.88,.064,h,.024,a,.3*sin(a));
      }
    }
    changed(rock);changed(weed);
  }
  // 木栈桥末端留出攀爬通道，扶手顺着甲板外缘。
  const ladder=new T.Group(),steel=new T.MeshStandardMaterial({color:'#e6e8dd',metalness:.4,roughness:.33});
  ladder.position.set(pier.x,0,pier.z);ladder.rotation.y=.802;root.add(ladder);
  for(const s of [-1,1]){
    const rail=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([
      new T.Vector3(-1.17,1.04,s*.36),new T.Vector3(-1.22,1.66,s*.36),
      new T.Vector3(-1.86,1.63,s*.36),new T.Vector3(-1.94,.95,s*.36),new T.Vector3(-1.94,-1.1,s*.36)
    ]),18,.049,9,false),steel);
    ladder.add(rail);
  }
  for(let i=0;i<7;i++){
    const rung=new T.Mesh(new T.BoxGeometry(.16,.068,.76),steel);
    rung.position.set(-1.94,.9-i*.307,0);ladder.add(rung);
  }
  const dome=new T.Mesh(new T.SphereGeometry(18,28,16),new T.ShaderMaterial({
    side:T.BackSide,uniforms:{night:U.uNight},
    vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;uniform float night;void main(){
      vec3 color=mix(vec3(.012,.175,.26),vec3(.095,.58,.72),smoothstep(-.24,.4,normalize(v).y));
      gl_FragColor=vec4(color*(1.-night*.75),1.);
      #include <colorspace_fragment>
    }`
  }));
  root.add(dome);
  let prevFog;
  const underwaterFog=new T.Fog('#247d92',2,17);
  function under(on){
    dome.visible=on;
    if(on){
      dome.position.copy(ctx.camera.position);
      if(scene.fog!==underwaterFog){prevFog=scene.fog;scene.fog=underwaterFog}
      underwaterFog.color.set('#247d92');underwaterFog.near=2;underwaterFog.far=17;
    }else if(scene.fog===underwaterFog)scene.fog=prevFog;
  }
  // 普通城市场景的雾接近天色。海底统一使用青色深度衰减。
  for(const o of [fins,fish,weed,rock]){
    o.material.fog=false;
    const orig=o.material.onBeforeCompile;
    o.material.onBeforeCompile=(s,r)=>{
      orig.call(o.material,s,r);
      s.uniforms.uTidalNight=U.uNight;
      s.fragmentShader='uniform float uTidalNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        float distanceFalloff=smoothstep(3.,17.,length(vViewPosition));
        outgoingLight=mix(outgoingLight,vec3(.023,.227,.319)*(1.-.78*uTidalNight),distanceFalloff);
        #include <opaque_fragment>`);
    };
    o.material.customProgramCacheKey=()=>o===weed?'ocean-kelp':'ocean-tint';
  }
  function schools(p,t){
    fish.count=fins.count=0;
    const cx=Math.round(p.x/8)*8,cz=Math.round(p.z/8)*8;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const x0=cx+8*i,z0=cz+8*j,seed=hash(x0+z0*37);
      const a=t*.35+seed*17;
      const yaw=-a-PI/2, c=cos(yaw),s=sin(yaw);
      for(let k=0;k<5;k++){
        const x=x0+2.1*cos(a)+sin(k*4.3)*1.24,z=z0+2.1*sin(a)+.41*k-1;
        const y=-.96-seed*2.65+.34*sin(3*a+k+.14*t),l=.163+hash(seed+k)*.145;
        if(ground(x,z)>y-.38||hypot(x-p.x,z-p.z)>.5+14)continue;
        put(fish,k%2?'#67d5ca':'#ffc339',x,y,z,l,.51*l,.25*l,yaw,.05*sin(t*3+k));
        put(fins,'#ffb934',x-c*l*1.14,y,z+s*l*1.14,l*.48,l*.54,l*.08,yaw+.35*sin(t*9+k));
        for(const dir of [-1,1]){
          put(fish,'#204659',x+c*l*.61+s*l*.21*dir,y+.08*l,z-s*l*.61+c*l*.21*dir,.08*l,.08*l,.06*l,yaw);
          put(fish,'#12626a',x+c*l*.32*dir,y+.04*l,z-s*l*.32*dir,.085*l,.49*l,.245*l,yaw);
        }
      }
    }
    changed(fish);changed(fins);
  }
  function splashes(p,state,t,age){
    bubbles.count=0;
    if(state.active){
      const a=state.heading, dive=state.depth>.35, speed=state.speed;
      const total=dive?54:age<1?118:speed>.3?72:16;
      for(let i=0;i<total;i++){
        const u=(hash(i*42)+t*(dive?.48:1.62))%1;
        const side=i%2?1:-1, phase=state.phase-u*2+(side>0?PI:0);
        const w=side*(.22+hash(i+15)*(.29+u*.53)),l=cos(phase)*.52-u*speed*.45;
        const x=p.x+w*cos(a)+l*sin(a),z=p.z-w*sin(a)+l*cos(a);
        const radius=(.007+.027*hash(i*13))*(1-u*.71);
        const y=dive?p.y+1.12+u*1.33:.034+sin(u*PI)*hash(i*52)*(age<1?.91*(1-age):.09+.096*speed);
        put(bubbles,i%4?'#e7ffff':'#85e6f2',x,y,z,radius,radius*1.18,radius);
      }
      changed(bubbles);
    }
  }
  return {
    update(p,state,dt,age){
      root.visible=true;
      ladder.visible=hypot(p.x-pier.x,p.z-pier.z)<55;
      under(ctx.camera.position.y<-.1);
      bed(p.x,p.z);schools(p,U.uTime.value);splashes(p,state,U.uTime.value,age);
    },
    hide(){root.visible=false;under(false)}
  };
}

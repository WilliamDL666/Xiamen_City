// 高集海堤专用材质与近景。局部坐标沿用 crosssea.js 的 OSM 桥线和岸线。
// 参考厦门日报 2024-12-17 海上地铁随车报道、新华网高集海堤开口航拍。
// https://news.xmnn.cn/xmxw/202412/t20241217_287910.html
// https://www.xinhuanet.com/20240223/8aa5b086923247038aecb20e18e739ad/c.html
export const bayFinish = !new URLSearchParams(location.search).has('oldpv976');

export function inlet(ctx, LST) {
  const T=ctx.THREE;
  const dusk={value:0};
  const mat=new T.ShaderMaterial({
    uniforms:{clock:ctx.U.uTime,night:ctx.U.uNight,dusk,origin:{value:LST/2}},
    vertexShader:`
      varying vec3 ray;
      varying vec2 local;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        ray=w.xyz-cameraPosition;
        local=position.xz;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:`
      varying vec2 local;
      varying vec3 ray;
      uniform float night,clock,dusk,origin;
      float hash(vec2 p){
        vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float seaNoise(vec2 p){
        vec2 a=floor(p),b=fract(p);
        b=b*b*(3.-2.*b);
        return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),
                   mix(hash(a+vec2(0,1)),hash(a+vec2(1)),b.x),b.y);
      }
      void main(){
        vec2 p=local;
        float farD=length(ray);
        float t=clock*.62;
        float a=seaNoise(p*vec2(.132,.045)+vec2(t*.39,0.));
        float b=seaNoise(p*vec2(.59,.12)+vec2(-t*.73,a*1.7));
        float c=seaNoise(p*vec2(2.5,.42)+vec2(.91*t,b*2.));
        float ripple=(a-.5)*.24+(b-.5)*.51+(c-.5)*.32;
        float offshore=smoothstep(38.,860.,abs(p.x)+a*80.);
        vec3 col=mix(vec3(.008,.485,.56),vec3(.005,.19,.48),offshore);
        vec3 violet=mix(vec3(.29,.19,.34),vec3(.15,.116,.29),offshore);
        col=mix(col,violet,dusk);
        col=mix(col,vec3(.004,.045,.135),night);
        col*=1.+ripple*.65;
        col+=vec3(.07,.12,.19)*smoothstep(.10,.28,ripple)*(1.-night*.6);
        float z=p.y+origin;
        float dx=p.x<0.?(-p.x-(225.-z*.036)):(p.x-max(65.,36.+z*.384));
        float bridge=(1.-smoothstep(8.,24.,abs(dx+ripple*21.)));
        col*=1.-bridge*.40;
        float haze=smoothstep(500.,2500.,farD);
        vec3 gleam=mix(vec3(1.5,1.56,1.58),vec3(1.9,.74,.21),dusk);
        float sun=pow(max(0.,dot(normalize(ray.xz),vec2(-.87,.493))),12.);
        float sparkle=smoothstep(.266-sun*.131,.36-sun*.14,ripple);
        col+=gleam*(sparkle+.26*sun*b*sqrt(c))*(1.-haze)*(1.-night*.84);
        float lamps=smoothstep(.57,.87,seaNoise(vec2((p.y+.8*b)*.27,p.x*.032+t*.11)));
        col+=vec3(1.,.48,.082)*lamps*night*(bridge+.23);
        vec3 hazecol=mix(mix(vec3(.26,.618,.88),vec3(.95,.52,.39),dusk),vec3(.041,.104,.28),night);
        gl_FragColor=vec4(mix(col,hazecol,haze*.78),1.);
        #include <colorspace_fragment>
      }`
  });
  mat.userData.noToy=true;
  mat.onBeforeRender=()=>{dusk.value=ctx.getTod?.()==='dusk'?1:0;};
  return mat;
}

// 在楼群的合批几何上按米分层开窗，跟随楼的边方向，不拆分材质。
export function campusWalls(ctx, base, YS){
  const mat=base.clone();
  mat.customProgramCacheKey=()=> 'metro-jimei-windows-1';
  mat.onBeforeCompile=sh=>{
    sh.uniforms.railNight=ctx.U.uNight;
    sh.uniforms.railBase={value:YS+2.6};
    sh.vertexShader='varying vec3 building;\nuniform float railBase;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      building=vec3(dot(position.xz,vec2(normal.z,-normal.x)),position.y-railBase,abs(normal.y));
    `);
    sh.fragmentShader='varying vec3 building;\nuniform float railNight;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 pattern=building.xy/vec2(3.55,3.45);
      vec2 cellSize=min(vec2(.48),fwidth(pattern)*.55);
      vec2 pane=1.-smoothstep(vec2(.29,.31)-cellSize,vec2(.29,.31)+cellSize,abs(fract(pattern)-.5));
      float windowF=pane.x*pane.y*float(building.z<.05&&building.y>.45);
      float lit=step(.58,fract(sin(dot(floor(pattern),vec2(13.56,77.69)))*4319.3));
      vec3 glass=mix(vec3(.035,.10,.17),vec3(.16,.34,.52),smoothstep(6.,54.,building.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,glass,windowF*.87);
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*.14+windowF*railNight*lit*vec3(1.,.53,.19);
    `);
  };
  return mat;
}

export function bayLife(ctx,root,YS,GB,mat) {
  const T=ctx.THREE,b=GB(),lights=GB();
  // 客船与帆船的纵向剖面，弧形船头、深色水线、观光甲板、两层舷窗、驾驶台及航灯。
  function boat(x,z,s,sign,sail,hue){
    const p=(u,y,v)=>[x+s*u,YS+s*y,z+s*v*sign];
    const box=(u,y,v,w,h,l,c,geo=b)=>geo.box(x+s*(u-w/2),x+s*(u+w/2),YS+s*y,YS+s*(y+h),z+s*(v*sign-l/2),z+s*(v*sign+l/2),c);
    const hull=[[-10,1.8],[-8,2.54],[2,2.65],[6,2.33],[8.3,1.69],[10.9,0]];
    for(let i=1;i<hull.length;i++){
      const [v,w]=hull[i-1],[vv,ww]=hull[i];
      for(const side of [-1,1]){
        for(const [y,h,col] of [[-.32,.44,'#173454'],[.44,.85,hue],[.85,1.54,'#fff5df']]){
          const f=(r,k,q)=>p(q*side*(.9+.06*r),r+Math.max(0,k-6)*.057,k+.14*r);
          b.quad(f(y,v,w),f(y,vv,ww),f(h,vv,ww),f(h,v,w),col);
        }
      }
      b.quad(p(-w,1.54,v),p(w,1.54,v),p(ww,1.54+Math.max(0,vv-6)*.057,vv),p(-ww,1.54+Math.max(0,vv-6)*.057,vv),'#ebddc2');
    }
    box(0,0,-10,3.65,1.54,.09,'#ebe5d6');
    box(0,1.5,-1,4.32,1.96,13,'#f9f6e8');
    box(0,3.46,-1,4.78,.17,13.7,hue);
    for(let j=0;j<10;j++)box(0,2.09,-6.7+j*1.26,4.38,1,1.13,'#19416b');
    box(0,2.12,5.56,3.94,.99,.15,'#113e69');
    if(sail){
      box(0,1.5,1,.14,15.55,.14,'#f3edcf');
      b.tri(p(0,17.15,1),p(.17,4.1,-8.34),p(.3,4.36,1),'#fff6d7');
      b.tri(p(.1,16.35,1.4),p(.32,3.84,1.6),p(.45,3.7,8.95),hue);
      b.tri(p(-.09,13.3,1),p(-.08,14.4,1),p(.08,12.5,-2.17),hue);
    }else{
      box(0,3.63,.33,3.98,1.93,9.6,'#fff9ea');
      box(0,5.56,.31,4.29,.17,10.1,'#f2f0ec');
      for(let j=0;j<7;j++)box(0,4.33,-3.7+j*1.23,4.02,.92,1.1,'#193c61');
      box(0,4.37,5.19,3.86,.88,.15,'#183e68');
      for(const side of [-1,1]){
        for(let i=-9;i<9;i++)box(side*2.39,1.55,i*.85,.047,.78,.047,'#fff4d1');
        box(side*2.39,2.3,0,.071,.07,15.4,'#fff4d1');
        box(side*1.08,5.72,-1.2,.78,.64,2.4,'#ced9db');
      }
      box(0,5.73,1.3,.12,2.65,.13,'#fff5d7');
      box(0,7.42,1.3,1.63,.13,.13,'#ffeadb');
      box(0,8.19,1.3,.27,.31,.22,'#fff5ca',lights);
      b.tri(p(0,8.15,1.2),p(0,7.48,1.2),p(.2,7.53,-.31),'#ed4633');
    }
    for(const side of [-1,1])for(let j=0;j<9;j++){
      let v=-4-j*2.5,u=side*(2.28+j*.61);
      b.tri(p(u,.12,v),p(u+side*(.6+j*.082),.12,v-1.7),p(u+side*.41,.08,v-3.7),'#abedf2');
    }
  }
  // 航道布置在高集海堤、厦门大桥与杏林大桥之间的开阔水域，避开桥墩与岸线。
  boat(76,360,.71,1,true,'#ee5831');
  boat(-116,450,1.35,-1,false,'#2686bf');
  boat(141,636,1.8,1,false,'#ec5143');
  boat(-77,814,.93,1,true,'#fcc030');
  boat(92,977,.85,-1,true,'#f64c28');
  boat(136,1055,1.02,-1,true,'#2869b9');
  boat(-98,1160,1.26,1,false,'#f6762c');
  boat(201,1286,1.6,-1,false,'#16a2b2');
  boat(-100,1490,.79,-1,true,'#e4452b');
  boat(98,1611,.82,1,true,'#fc9636');
  const hulls=new T.Mesh(b.geo(),mat.lit),lamps=new T.Mesh(lights.geo(),mat.glow);
  hulls.name='高集海峡 · 客轮和帆船';
  root.add(hulls,lamps);
  const buoys=GB();
  for(let i=0;i<11;i++){
    const x=(i%2?-1:1)*(57+i%4*5),z=297+i*117.2;
    buoys.box(x-.8,x+.8,YS-.14,YS+.77,z-.8,z+.8,i%2?'#d04335':'#0f9887');
    buoys.box(x-.21,x+.21,YS+.68,YS+2.18,z-.19,z+.19,'#ededd7');
    buoys.box(x-.26,x+.26,YS+2.18,YS+2.66,z-.26,z+.26,i%2?'#ff6146':'#88ffcf');
  }
  root.add(new T.Mesh(buoys.geo(),mat.glow));
  const wings=GB();
  for(let j=0;j<9;j++)for(let i=0;i<5;i++){
    const x=(j%2?1:-1)*(28+6*i),y=YS+21+i*.8+Math.sin(j*3+i)*2.8,z=345+j*156+i*5;
    const p=(u,v,w)=>[x+u,y+v,z+w];
    for(const dir of [-1,1]){
      const h=dir*.55;
      wings.quad(p(0,.01,-.1),p(.27,.18,h),p(.06,.19,h),p(-.31,-.04,0),'#fff8ec');
      wings.tri(p(.27,.18,h),p(-.15,.12,h*1.97),p(.06,.19,h),'#cee9f8');
    }
  }
  const birds=new T.Mesh(wings.geo(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  birds.name='海堤白鹭';root.add(birds);
  return ()=>{
    const t=ctx.U.uTime.value;
    hulls.position.z=lamps.position.z=Math.sin(t*.075)*35;
    hulls.position.y=lamps.position.y=Math.sin(t*1.38)*.08;
    birds.position.set(Math.sin(t*.25)*11,1.5*Math.sin(t*.85),Math.sin(t*.17)*18);
  };
}

// 城市室内裁剪会隐藏 500 个以上的低面实例。沿线按岸段组织林带，
// 控制在列车两侧 650 米内，锚点取自已有陆地掩膜和楼基间距。
export function groves(T,root,mat,free,landAt,DYKE,GY,DY,LST) {
  let seed=4317;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const leaves=[],colours=[];
  function component(geo,x,y,z,col){
    const g=geo.index?geo.toNonIndexed():geo;
    const a=g.attributes.position,c=new T.Color(col);
    for(let i=0;i<a.count;i++){
      const k=.75+.25*Math.min(1,Math.max(0,.44+a.getY(i)*.23));
      leaves.push(x+a.getX(i),y+a.getY(i),z+a.getZ(i));
      colours.push(c.r*k,c.g*k,c.b*k);
    }
    g.dispose();if(geo!==g)geo.dispose();
  }
  component(new T.CylinderGeometry(.20,.35,5.4,5,1,true),0,2.7,0,'#625544');
  component(new T.IcosahedronGeometry(2.9,0).scale(1.12,1,1.05),0,5.7,0,'#438451');
  component(new T.IcosahedronGeometry(2.14,0),1.78,5.51,.91,'#578e45');
  component(new T.IcosahedronGeometry(2.32,0),-.91,6.94,-.53,'#7bb549');
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(leaves,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));geo.computeVertexNormals();
  const strips=new Map();
  function add(x,y,z,s,pink=false){
    const band=Math.floor(z/475)*2+Number(x>0);
    if(!strips.has(band))strips.set(band,[]);
    strips.get(band).push([x,y,z,s,pink]);
  }
  for(const [a,c] of DYKE)for(let z=a+5;z<c-4;z+=8+random()*3){
    if(Math.abs(LST-z)<75)continue;
    add(8.5,DY+.2,z,.72+random()*.39);
    add(-30.4,DY+.2,z+2.5,.72+random()*.37);
  }
  for(const [start,end] of [[-520,190],[1510,LST+570]]){
    for(let z=start;z<end;z+=7.9)for(const sign of [-1,1]){
      for(let j=0;j<8;j++){
        const x=sign*(sign>0?19:41)+sign*random()**1.8*610,w=z+random()*6;
        if(!landAt(x,w)||!free(x,w)||x<0&&x>-71&&Math.abs(w-LST)<40)continue;
        add(x,GY,w,.81+random()*.92,random()>.955);
      }
    }
  }
  const a=new T.Matrix4(),c=new T.Color();
  for(const group of strips.values()){
    const layer=new T.InstancedMesh(geo,mat,group.length);
    layer.name='海堤行道树 · 集美林荫带';
    group.forEach(([x,y,z,s,pink],i)=>{
      a.makeRotationY(random()*Math.PI*2).scale(new T.Vector3(s,s*(.95+random()*.28),s)).setPosition(x,y,z);
      layer.setMatrixAt(i,a);
      if(pink)c.setRGB(2.8,.46,1.45);else c.setRGB(.65+random()*.54,.77+random()*.31,.91+random()*.67);
      layer.setColorAt(i,c);
    });
    layer.computeBoundingSphere();root.add(layer);
  }
}

export function bridgeLines(b,z,y0,y1){
  for(const x of [-25.6,-21,-11,-6.4]){
    const dash=x===-21||x===-11,h=dash?.52:1;
    const end=y0+(y1-y0)*h;
    b.quad([x-.086,y0+.045,z],[x+.086,y0+.045,z],[x+.086,end+.045,z+10*h],[x-.086,end+.045,z+10*h],'#f0efde');
  }
  for(const x of [-26,-6]){
    for(const y of [1.04,-.21]){
      const left=x+(x===-6?.018:-.018);
      b.quad([left,y0+y,z],[left,y0+y+.115,z],[left,y1+y+.115,z+10],[left,y1+y,z+10],y>0?'#84b7be':'#878887');
    }
    if((z-245)%40)continue;
    const s=x===-26?1:-1;
    b.box(x-.08,x+.08,y0,y0+8.1,z-.08,z+.08,'#abb6bc');
    b.box(Math.min(x,x+s*2),Math.max(x,x+s*2),y0+7.98,y0+8.1,z-.08,z+.08,'#abb6bc');
    b.box(x+s*1.92-.64,x+s*1.92+.64,y0+7.82,y0+8.09,z-.2,z+.2,'#f7f0df');
  }
}

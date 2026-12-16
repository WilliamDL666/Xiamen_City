// 烧烤台。正交相机中一单位 = 一个串位的插画边长，屏幕中心逐一取自原来的命中框。
// 炉具、炭床各合成一个网格。每种食材只建模一次，多个串位可独立翻面、烤制、调味。
const {sin,cos,PI,abs,max,min,pow}=Math,TAU=PI*2;
const sat=x=>max(0,min(1,x)),smooth=x=>sat(x)**2*(3-2*sat(x));
const hash=i=>{const s=sin(i*119.63+17.35)*42351.138;return s-Math.floor(s)};
const slope=.756,front=Math.sqrt(1-slope*slope);
export function grillStage(T,kinds){
  if(!T)return null;
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
  if(!gl)return null;
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-4,4,1,-1,.1,80);
  cam.position.set(0,slope*30,front*30);
  cam.lookAt(0,0,0);
  scene.add(new T.HemisphereLight(0xfff5ec,0xff7947,1.53));
  for(const [x,y,z,color,intensity] of [[-3,6,3,0xffedcd,2.08],[2,3,-5,0xffe2c0,1.8],[0,-3,-1,0xff6321,2.2]]){
    const sun=new T.DirectionalLight(color,intensity);
    sun.position.set(x,y,z);scene.add(sun);
  }
  const vector=(...p)=>new T.Vector3(...p), axis=vector(0,1,0);
  const mats=new Set(),geos=new Set(),cache=new Map(),foods=new Map();
  const keep=(set,o)=>{set.add(o);return o};
  const phong=(options={})=>keep(mats,new T.MeshPhongMaterial({vertexColors:true,specular:0x534333,shininess:34,...options}));
  const mesh=(geo,material,parent=scene)=>{
    const item=new T.Mesh(geo,material);parent.add(item);return item;
  };
  function unit(key,produce){
    if(!cache.has(key))cache.set(key,produce());
    return cache.get(key);
  }
  const cylinder=unit('rod',()=>new T.CylinderGeometry(1,1,1,10));
  const cube=unit('block',()=>new T.BoxGeometry());
  // 超椭球留出肉块和肥肉的圆角，球、圆角薄片均使用解析法线。
  function puff(shape,n){
    return unit(shape+'-'+n,()=>{
      const g=new T.SphereGeometry(1,n,max(4,Math.floor(n*.62)));
      if(shape===1)return g;
      const vertex=vector(),p=g.attributes.position,normal=g.attributes.normal;
      for(let i=0;i<p.count;i++){
        vertex.fromBufferAttribute(p,i);
        const f=(v,e)=>abs(v)<1e-6?0:Math.sign(v)*pow(abs(v),e);
        p.setXYZ(i,f(vertex.x,shape),f(vertex.y,shape),f(vertex.z,shape));
        normal.setXYZ(i,f(vertex.x,2-shape),f(vertex.y,2-shape),f(vertex.z,2-shape));
      }
      g.normalizeNormals();return g;
    });
  }
  function batch(edible=false){
    const vertices=[],normals=[],colors=[],roast=[],indices=[];
    const p=vector(),n=vector(),m=new T.Matrix4(),nm=new T.Matrix3(),q=new T.Quaternion(),v=vector(),k=vector();
    const raw=new T.Color(),done=new T.Color();
    function add(geo,tone,x,y,z,w=1,h=1,d=1,rot=null){
      const attr=geo.attributes,offset=vertices.length/3;
      if(rot?.isQuaternion)q.copy(rot);
      else if(rot)q.setFromEuler(new T.Euler(...rot));
      else q.identity();
      m.compose(v.set(x,y,z),q,k.set(w,h,d));nm.getNormalMatrix(m);
      const cook=Array.isArray(tone);
      raw.set(cook?tone[0]:tone);done.set(cook?tone[1]:tone);
      for(let i=0;i<attr.position.count;i++){
        p.fromBufferAttribute(attr.position,i).applyMatrix4(m);
        n.fromBufferAttribute(attr.normal,i).applyNormalMatrix(nm);
        vertices.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);
        const tint=cook?.95+.09*hash(i+offset):1;
        colors.push(raw.r*tint,raw.g*tint,raw.b*tint);
        if(edible)roast.push(done.r*tint,done.g*tint,done.b*tint,cook?1:0);
      }
      if(geo.index)for(const i of geo.index.array)indices.push(offset+i);
      else for(let i=0;i<attr.position.count;i++)indices.push(offset+i);
    }
    function oval(c,x,y,z,w,h,d,r=null,shape=1,n=12){add(puff(shape,n),c,x,y,z,w,h,d,r)}
    function box(c,x,y,z,w,h,d,r=null){add(cube,c,x,y,z,w,h,d,r)}
    function rod(c,a,b,r,r2=r){
      const dir=vector(...b).sub(vector(...a)),len=dir.length();
      const g=r===r2?cylinder:new T.CylinderGeometry(r2/r,1,1,10);
      add(g,c,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,r,len,r,new T.Quaternion().setFromUnitVectors(axis,dir.normalize()));
      if(g!==cylinder)g.dispose();
    }
    function tube(c,path,r,steps=10){
      const g=new T.TubeGeometry(new T.CatmullRomCurve3(path.map(a=>vector(...a))),steps,r,6,false);
      add(g,c,0,0,0);g.dispose();
    }
    function build(){
      const g=keep(geos,new T.BufferGeometry());
      for(const [name,values,size] of [['position',vertices,3],['normal',normals,3],['color',colors,3],['roast',roast,4]]){
        if(values.length)g.setAttribute(name,new T.Float32BufferAttribute(values,size));
      }
      g.setIndex(indices);return g;
    }
    return {oval,box,rod,tube,add,build};
  }
  const iron=0x34333a,trim=0x938178,steel=0xc1b8a8,copper=0xb46538;
  const stoveMetal=phong({specular:0x80736b,shininess:48});
  const coals=keep(mats,new T.MeshBasicMaterial({vertexColors:true}));
  const clock={value:0};
  coals.onBeforeCompile=shader=>{
    shader.uniforms.age=clock;
    shader.vertexShader='varying vec3 ember;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nember=position;');
    shader.fragmentShader='varying vec3 ember;uniform float age;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(ember.z<.41){
        float heat=sin(ember.x*11.+age*1.65+sin(ember.z*19.))+cos(ember.z*13.-age*2.);
        float ash=sin(dot(ember.xz,vec2(117.,65.)))*cos(dot(ember.xz,vec2(65.,-111.)));
        float crust=smoothstep(-.196,-.116,ember.y+ash*.012+heat*.01);
        vec3 orange=vec3(.86+.24*heat,.14+.083*heat,.019);
        vec3 dark=vec3(.027,.009,.011)+vec3(.046)*max(0.,ash);
        diffuseColor.rgb=mix(mix(orange,diffuseColor.rgb,.36),dark,crust);
      }`);
  };
  let stove,heat;
  function rack(W){
    for(const o of [stove,heat])if(o){scene.remove(o);o.geometry.dispose();geos.delete(o.geometry)}
    const b=batch(),a=batch(),h=W*.457;
    // 搪瓷槽体、折边、两侧木把手和正面通风口。
    b.box(iron,0,-.35,-.11,2*h,.153,1.041);
    for(const z of [-.618,.399])b.box(iron,0,-.276,z,2*h,.264,.033);
    for(const s of [-1,1])b.box(iron,h*s,-.276,-.11,.041,.264,1.039);
    b.box(0x221c21,0,-.353,.414,2*h,.048,.039);
    for(const s of [-1,1]){
      b.box(0x212029,s*(h-.168),-.49,.296,.19,.15,.15);
      b.box(copper,s*(h-.168),-.546,.296,.192,.019,.152);
      b.box(iron,h*s,-.143,-.109,.083,.085,1.075);
      b.rod(trim,[h*s,-.104,-.634],[h*s,-.104,.417],.018);
      b.rod(copper,[(h+.123)*s,-.19,-.47],[(h+.123)*s,-.19,.243],.035);
      b.rod(0xad5126,[(h+.123)*s,-.19,-.404],[(h+.123)*s,-.19,.179],.071);
      for(const z of [-.466,.24]){
        b.rod(0x635852,[s*h,-.183,z],[s*(h+.125),-.183,z],.035);
        b.rod(0xe4aa5d,[s*(h+.123),-.19,z-.024],[s*(h+.123),-.19,z+.024],.061);
      }
      for(const z of [-.639,.419]){
        b.box(iron,0,-.135,z,h*2+.02,.106,.059);
        b.rod(trim,[-h,-.08,z],[h,-.08,z],.016);
      }
      for(const y of [-.227,-.358])b.oval(steel,s*(h-.09),y,.436,.023,.023,.014);
    }
    const ports=Math.floor(W*1.68);
    for(let i=0;i<ports;i++){
      const x=(i-(ports-1)*.5)*(2*h-.53)/max(1,ports-1);
      b.oval(0x16131b,x,-.259,.418,.132,.051,.013,null,.55);
      a.oval(0xa2341b,x,-.268,.43,.118,.029,.008,null,.65);
      a.oval(0xff842a,x,-.278,.438,.081,.008,.004);
    }
    b.rod(0x64413c,[-h,-.402,.424],[h,-.402,.424],.011);
    a.box(0xb63a0c,0,-.229,-.108,2*h-.08,.038,.958);
    const rock=unit('char',()=>new T.DodecahedronGeometry(1,0));
    // 立体木炭间留下火缝。冷灰外壳遮住部分炙红的芯。
    const count=Math.ceil(2*h/.168);
    for(let i=0;i<count;i++)for(let j=0;j<6;j++){
      const r=i*6+j,x=(i+.5)*(2*h-.138)/count-h+.069+.063*(hash(r)-.5),z=-.515+j*.154+.056*hash(r+13);
      const rotation=[hash(r+3)*4,hash(r+4)*5,hash(r+2)*3],rad=.072+.058*hash(r+19);
      a.add(rock,[0x92250e,0xf85511,0xffbd49,0xff9320,0xaf2a0c][r%5],x,-.19,z,rad,.063,rad*.84,rotation);
      a.add(rock,[0x5e2e29,0x402320,0x371c20,0x72312a,0x342228,0x842212,0x2c1e22][r%7],x,-.166,z,rad*.78,.044,rad*.63,rotation);
    }
    for(let j=0;j<=6;j++){
      const z=-.579+j*.156;
      b.rod(0x78605b,[-h,-.096,z],[h,-.096,z],.009);
    }
    const bars=Math.ceil(2*h/.105);
    for(let i=1;i<bars;i++){
      const x=h*(i*2/bars-1);
      b.rod(i%3===0?0x988982:0x806e65,[x,-.078,-.61],[x,-.078,.406],.009);
    }
    stove=mesh(b.build(),stoveMetal);heat=mesh(a.build(),coals);
  }

  const pale=[0xfff0df,0xffb554], squid=[0xf4dbca,0xd66b32], oil=[0xfff8ac,0xd37a17];
  const green=[0x85c439,0x669125],pink=[0xd95d52,0xb74619],red=[0xfe5a31,0xc23111];
  function skewer(key){
    const b=batch(true),{oval,rod,tube,box}=b;
    if(key!=='oyster'){
      rod(0xffc678,[0,0,-.505],[0,0,.571],.016);
      rod(0xf7d292,[0,0,-.505],[0,0,-.576],.016,.0005);
      rod(0x995438,[0,0,.508],[0,0,.521],.018);
    }
    if(key==='pork'){
      // 三层五花，分开的肥瘦条沿切面弯折。
      for(let i=0;i<4;i++){
        const z=-.365+i*.218,ang=.13*sin(i*8+1),x=.013*cos(i*9);
        for(let j=0;j<4;j++){
          const lean=j%2===0,offset=-.079+j*.048;
          oval(lean?pink:[0xffdcb9,0xfbaf49],x+.007*j-.01,0,z+offset,.148+.016*sin(i+j),lean?.091:.086,lean?.037:.031,[0,ang,.08*cos(j+i)],.4);
        }
        for(const s of [-1,1])tube([0xffceaf,0xe47728],[[-.113+x,s*.081,z-.077+.11*ang],[.012+x,s*.093,z-.057],[.105+x,s*.08,z-.065-.1*ang]],.008,5);
      }
    }else if(key==='squid'){
      oval(pale,0,0,-.213,.139,.089,.265,null,.77,20);
      for(const s of [-1,1]){
        oval(squid,s*.099,0,-.34,.068,.044,.166,[0,-s*.52,0],.86);
        oval(squid,s*.077,0,.075,.044,.055,.061);
        oval(0x482321,s*.089,.048,.069,.016,.013,.021);
      }
      for(const s of [-1,1])for(let j=0;j<5;j++){
        const z=-.353+j*.072;
        tube([0xecc0a7,0x984717],[[-.085,s*.058,z],[0,s*(.089-.018*abs(j-2)),z+.019],[.085,s*.056,z+.027]],.008,7);
      }
    }
    if(key==='squid'||key==='tentacle'){
      const thick=key==='tentacle';
      oval(squid,0,0,thick?-.29:.087,.114,.084,thick?.201:.092);
      for(let j=0;j<6;j++){
        const t=(j-2.5)/2.5,z=thick?-.32:.114,s=thick?.035:.021;
        const arm=[[t*.056,0,z],[t*.122,.037*sin(j*4),z+(thick?.32:.084)],[t*.14+.024*cos(2*j),.048*sin(j*3),.304],[t*.145+.035*cos(j),.043,.409-abs(t)*.084],[t*.14+.05*sin(j),.076,.39-abs(t)*.103]];
        tube(j%2?squid:pale,arm,s,13);
        for(let k=1;k<=3;k++){
          const [x,y,u]=arm[k];
          oval(pale,x,y+s*.88,u,.012,.008,.015,null,1,7);
        }
      }
    }else if(key==='shrimp'){
      for(let j=0;j<3;j++){
        const z=-.341+j*.306;
        const shell=[0xe6a07a,0xff6427];
        for(let i=0;i<8;i++){
          const a=-2.35+i*.61,r=.059-i*.003;
          oval(i%3===1?[0xffd0a9,0xff9a45]:shell,.117*cos(a),0,z+.095*sin(a),r,.069,r,[0,-a,0],.82,10);
        }
        oval(shell,-.079,0,z-.058,.091,.077,.058,[0,.33,0]);
        for(const s of [-1,1]){
          oval(0x30151b,-.118,s*.059,z-.04,.018,.013,.016);
          oval(shell,-.116,0,z+.058+.018*s,.057,.027,.035,[0,-.44*s,0]);
        }
        tube([0xda8163,0xd3521d],[[-.135,.008,z-.055],[-.178,0,z-.106],[-.125,0,z-.132]],.006);
      }
    }else if(key==='wing'){
      for(const z of [-.27,.138]){
        const flesh=[0xf6c195,0xe67923];
        oval(flesh,-.045,0,z,.109,.091,.197,[0,-.47,0],.79,16);
        oval(flesh,.066,0,z-.013,.087,.076,.17,[0,-.53,.23],.86,16);
        for(const s of [-1,1])for(let i=-1;i<2;i++){
          const a=z+i*.075;
          tube([0xd18464,0x9d3b13],[[-.11,s*.064,a-.046],[-.028,s*.09,a-.003],[.093,s*.074,a+.023]],.008,5);
        }
      }
    }else if(key==='oyster'){
      for(const s of [-1,1]){
        oval([0x6d6259,0x49372c],0,-s*.017,-.061,.194,.067,.372,[0,.047,0],.87,18);
        for(let j=-4;j<=4;j++)oval([0xbab3a1,0x98806a],j*.037,0,-.056,.043,.08,.326-.011*abs(j),[0,j*.044,0],.92,10);
        oval(0xffebd5,0,s*.056,-.068,.17,.048,.321);
        oval([0x998276,0xcb743c],-.007,s*.086,-.026,.135,.05,.227,[0,.12,0]);
        oval([0xead7b3,0xf0b55b],.018,s*.114,-.063,.102,.036,.178,[0,-.21,0]);
        for(let j=0;j<16;j++)oval(j%4===0?green:oil,.146*(hash(j+7)-.5),s*.149,-.21+hash(j)*.272,.021,.012,.017,[0,j,0],.56,7);
      }
    }else if(key==='corn'){
      oval(oil,0,0,-.05,.126,.126,.421,null,.59);
      for(let i=0;i<11;i++)for(let j=0;j<11;j++){
        const a=i*TAU/11+.013*j,z=-.428+j*.073;
        const r=.114-.011*(abs(j-5)/5)**3;
        oval((i+j)%3?oil:[0xffcc2f,0xe98015],r*sin(a),r*cos(a),z,.039,.042,.038,[0,0,-a],.58,8);
      }
    }else if(key==='eggplant'){
      oval([0x572458,0x3b1832],0,0,-.02,.172,.104,.427,null,.82,20);
      for(const s of [-1,1]){
        oval([0xe0d493,0xd4892a],0,s*.067,-.005,.133,.051,.359,null,.78,18);
        for(let i=-3;i<=3;i++){
          const z=i*.079;
          tube([0xb89c5c,0x994215],[[-.088,s*.091,z-.05],[0,s*(.122-.003*i*i),z],[.088,s*.091,z+.05]],.008,5);
        }
        for(let j=0;j<19;j++)oval(j%3?oil:green,.138*(hash(j)-.5),s*.123,hash(j+5)*.421-.21,.016,.013,.026,[0,j,0],.6,7);
      }
      oval(green,0,0,-.416,.096,.064,.079);
    }else if(key==='chive'){
      for(let i=0;i<20;i++){
        const x=.248*(hash(i)-.5),y=.101*(hash(i+30)-.5);
        box(i%2?green:[0x48a143,0x506324],x,y,-.061,.035,.02,.708+.158*hash(26+i),[.032*sin(i),x*.68,.51*cos(i)]);
      }
      for(const z of [-.197,.097])oval([0xffd25a,0xd38029],0,0,z,.153,.067,.026,null,.6);
    }
    return b.build();
  }
  // 正反面按顶点位置独立受热。竹签、外壳等未标为食材的部分保留自己的颜色。
  function glaze(){
    const state=new T.Vector4();
    const m=phong({shininess:37,specular:0x5f4635});
    m.onBeforeCompile=shader=>{
      shader.uniforms.sear={value:state};
      shader.vertexShader='attribute vec4 roast; uniform vec4 sear;\n'+shader.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      if(roast.a>.5){
        float side = smoothstep(-.05,.05,position.y);
        float q=mix(sear.x,sear.y,mix(.18,.82,side));
        float grill=.76+.24*smoothstep(.05,.45,abs(sin((position.z+position.x*.23)*26.)));
        vec3 cooked = mix(vColor.rgb,roast.rgb*grill,smoothstep(.04,1.,q));
        cooked*=1.-.32*smoothstep(1.,1.48,q);
        float sauce = sear.z*smoothstep(position.z*.59+.15,position.z*.59+.72,sear.w);
        cooked=mix(cooked,cooked*vec3(.81,.31,.13)+vec3(.12,.014,.002),sauce);
        float dark = smoothstep(1.48,1.84,max(q,max(sear.x,sear.y)));
        vColor.rgb=mix(cooked,vec3(.048,.015,.009)*grill,dark);
      }`);
    };
    m.userData.sear=state;
    return m;
  }

  const brushGeo=(()=>{
    const b=batch();
    b.rod(0xa54c21,[0,0,0],[.237,.49,-.278],.025,.043);
    b.oval(0xd47732,.237,.49,-.278,.044,.046,.046);
    b.box(steel,0,.076,0,.154,.094,.063,[.23,0,-.1]);
    for(let i=0;i<9;i++)b.rod(i%2?0x8b3213:0xa64319,[(i-4)*.018,.043,0],[(i-4)*.021,-.042,.047],.013);
    return b.build();
  })();
  const brushMat=phong(),speckMat=phong({vertexColors:false,shininess:18});
  // 为每种食材在两个实际表面各求一次落点。翻动后调料仍粘在原来那一面。
  const ray=new T.Raycaster(), down=vector(0,-1,0),probe=new T.Mesh(undefined,brushMat);
  probe.geometry.dispose();
  function contact(food,side){
    const key=side>0?'up':'down';
    if(food[key])return food[key];
    probe.geometry=food.geo;
    down.y=-side;
    const list=[];
    for(let i=0;i<86 && list.length<32;i++){
      ray.set(vector(hash(i+1)*.25-.125,side,hash(i+7)*.66-.374),down);
      const hit=ray.intersectObject(probe,false)[0];
      if(hit && abs(hit.point.y)>.025)list.push(hit.point);
    }
    return food[key]=list;
  }
  const specks=new T.InstancedMesh(puff(.87,6),speckMat,8*32);
  specks.frustumCulled=false;specks.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(specks);
  const particle=new T.Object3D(),color=new T.Color();
  const sparks=new T.InstancedMesh(puff(1,6),keep(mats,new T.MeshBasicMaterial({blending:T.AdditiveBlending,
    depthWrite:false,transparent:true})),32);
  sparks.frustumCulled=false;sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(sparks);
  // 窜火从烤网后排升起。深度测试让食材挡住火舌，仍可辨认哪一面已经烤好。
  const flameMat=keep(mats,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{age:clock},
    vertexShader:`varying float h;
      uniform float age;
      void main(){
        vec3 p=position;h=p.y+.5;p.y=h;
        p.x+=h*.43*sin(age*14.+instanceMatrix[3].x*26.+h*5.);
        p.z-=h*.47;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying float h;
      void main(){
        vec3 fire=mix(vec3(1.,.72,.08),vec3(1.,.06,.002),smoothstep(.04,.83,h));
        gl_FragColor=vec4(fire,.96*(1.-smoothstep(.23,1.,h)));
        #include <colorspace_fragment>
      }`
  }));
  const flame=new T.InstancedMesh(keep(geos,new T.ConeGeometry(1,1,10,8,true)),flameMat,9);
  flame.frustumCulled=false;scene.add(flame);
  function ember(S,L,s,x){
    const i=S.flare?.slot,focus=i!=null?(L.slots[i].cx-x)/s:0;
    clock.value=S.t;
    flame.visible=!!S.flare;
    if(flame.visible){
      const left=S.flare.until-S.t,fade=smooth((2.4-left)/.18)*smooth(left/.4);
      for(let j=0;j<9;j++){
        const phase=j*7.262+S.t*9;
        particle.position.set(focus+(j-4)*.065,-.15,-.166-.21*hash(j+5));
        particle.scale.set(.085+.012*sin(phase),(.59+.28*sin(phase)+.13*hash(j))*fade,.119);
        particle.rotation.set(0,0,.064*sin(phase));
        particle.updateMatrix();flame.setMatrixAt(j,particle.matrix);
      }
      flame.instanceMatrix.needsUpdate=true;
    }
    sparks.count=i==null?10:32;
    for(let j=0;j<sparks.count;j++){
      const a=(S.t*(1.3+hash(j+31))+hash(j))%1,flare=j>=10;
      const offset=flare?focus+(hash(j)-.5)*.71:(hash(j)-.5)*width*.87;
      const radius=(flare?.012:.008)*sin(a*PI);
      particle.position.set(offset+a*.11*sin(j*4.2+a*5),a*(flare?.92:.51)-.05,hash(j+32)*.85-.52);
      particle.scale.set(radius,radius*2.7,radius);particle.rotation.set(0,0,sin(j*12.5+a*6)*.36);
      particle.updateMatrix();sparks.setMatrixAt(j,particle.matrix);
      sparks.setColorAt(j,color.set(j%3?0xff9e32:0xffdf84));
    }
    sparks.instanceMatrix.needsUpdate=true;sparks.instanceColor.needsUpdate=true;
  }
  function scatter(o,slot,k,progress,side){
    const spots=contact(slot.food,side);
    for(let i=k;i<spots.length;i+=2){
      const fall=sat(progress*1.65-.65*hash(i+34)),p=spots[i];
      particle.position.copy(p);particle.position.y+=side*.006;
      particle.position.applyQuaternion(o.quaternion).add(o.position);
      particle.position.x+=.107*(1-fall);
      particle.position.y+=.75*(1-fall*fall);
      particle.scale.set(k?.019:.016,k?.009:.011,k?.008:.015);
      particle.rotation.set(1-fall,i*2.9,4*fall);particle.updateMatrix();
      specks.setMatrixAt(specks.count,particle.matrix);
      color.set(k?(i%3?0xfbc862:0x8f561c):(i%3?0xdb190d:0xff763a));
      specks.setColorAt(specks.count++,color);
    }
  }
  const slots=[],shadowMat=keep(mats,new T.MeshBasicMaterial({transparent:true,opacity:.33,depthWrite:false,color:0x250b06}));
  function slotAt(i){
    if(slots[i])return slots[i];
    const o=mesh(cube,glaze()),brush=mesh(brushGeo,brushMat),shadow=mesh(puff(.7,12),shadowMat);
    shadow.scale.set(.174,.004,.444);
    return slots[i]={o,brush,shadow};
  }
  // 托盘中的静物沿用炉上的几何、灯光和酱色。只在开摊时投影一次，
  // 与炉面共用 WebGL 上下文，出餐和夹取可直接复用，避免每帧绘制几万个三角面。
  let kitchenSheet=null;
  function portions(count) {
    if(kitchenSheet)return kitchenSheet;
    if(dead||gl.isContextLost())return null;
    const group=new T.Scene(),rows=4,px=116,py=202,n=count;
    for(const child of scene.children)if(child.isLight)group.add(child.clone());
    const pitch=.57,height=1.02;
    const eye=cam.clone();
    Object.assign(eye,{left:-pitch*n/2,right:pitch*n/2,top:height*rows/2,bottom:-height*rows/2});
    eye.updateProjectionMatrix();
    const skin=Array.from({length:rows},(_,i)=>{
      const mat=glaze();
      const q=[0,.46,1.08,1.08][i];
      mat.userData.sear.set(q,q,i===3?1:0,1);
      return mat;
    });
    for(let i=0;i<count;i++){
      const key=kinds[i].key;
      if(!foods.has(key))foods.set(key,{geo:skewer(key)});
      for(let j=0;j<rows;j++){
        const o=mesh(foods.get(key).geo,skin[j],group);
        o.position.set((i-(n-1)*.5)*pitch,0,(j-(rows-1)*.5)*height/slope);
      }
    }
    renderer.setSize(px*n,py*rows,false);
    renderer.render(group,eye);
    const sheet=document.createElement('canvas');
    sheet.width=px*n;sheet.height=py*rows;
    sheet.getContext('2d').drawImage(canvas,0,0);
    group.clear();
    kitchenSheet={sheet,px,py};
    return kitchenSheet;
  }
  let width=0,lastSize=0,next=0,dead=false;
  function draw(ctx,S,L,dpr){
    if(dead||gl.isContextLost())return false;
    const g=L.grillBox,x=g.x+g.w/2,y=L.slotCy,s=L.slotSide,W=g.w/s;
    const height=1.94,span=W+.34,zoom=min(1.75,max(1.22,dpr),1480/(s*span));
    const px=Math.round(s*span*zoom),py=Math.round(s*height*zoom);
    const now=performance.now();
    if(W!==width||s!==lastSize||canvas.width!==px||canvas.height!==py){
      if(W!==width)rack(W);
      width=W;lastSize=s;
      renderer.setSize(px,py,false);
      Object.assign(cam,{left:-span/2,right:span/2,top:1.12,bottom:1.12-height});
      cam.updateProjectionMatrix();next=0;
    }
    let moving=!!S.flare,n=0;
    for(let i=0;i<S.slots.length;i++){
      const slot=slotAt(i),sk=S.drag?.kind==='move'&&S.drag.i===i?null:S.slots[i];
      if(slot.sk!==sk){slot.sk=sk;next=0}
      if(!sk)continue;
      n++;
      if(sk.inT>0||sk.flipT>0||sk.sauceT>0||sk.chiliT>0||sk.cuminT>0)moving=true;
    }
    if(now>=next||(moving&&next-now>28)){
      coals.color.setRGB(.94+.06*cos(S.t*5.4),.84+.15*sin(3.3*S.t),.79+.11*sin(2.8*S.t));
      ember(S,L,s,x);
      specks.count=0;
      for(let i=0;i<S.slots.length;i++){
        const slot=slots[i],{o,brush,sk,shadow}=slot;
        shadow.visible=o.visible=!!sk;brush.visible=false;
        if(!sk)continue;
        const recipe=kinds[sk.kind],key=recipe.key;
        if(!foods.has(key))foods.set(key,{geo:skewer(key)});
        slot.food=foods.get(key);o.geometry=slot.food.geo;
        const flip=1-(sk.flipT||0)/.32,lift=.218*sin(flip*PI)+.26*((sk.inT||0)/.22)**2;
        const r=L.slots[i],sauce=sk.sauce?1-(sk.sauceT||0)/.8:0;
        const y0=key==='corn'||key==='oyster'?.083:.021;
        o.position.set((r.cx-x)/s,lift+y0,.022+y0*front/slope);
        shadow.position.set(o.position.x+.017,-.054,-.049);
        o.rotation.z=PI*(sk.side-(1-smooth(flip)));
        o.material.userData.sear.set(sk.p[0]/recipe.t,sk.p[1]/recipe.t,sk.sauce2?1.22:sk.sauce?1:0,sk.sauce2?1:sauce);
        o.material.specular.set(sk.sauce?0xa88564:0x645041);
        o.material.shininess=sk.sauce?56:32;
        if(sk.sauceT>0){
          const sweep=sin(sauce*PI*4-PI*.5);
          brush.visible=true;
          brush.position.copy(o.position);brush.position.y+=.154+.059*abs(sweep);brush.position.z+=sweep*.322-.058;
          brush.rotation.y=.32*sweep;
        }
        if(sk.chili)scatter(o,slot,0,1-(sk.chiliT||0)/.7,sk.chiliSide?-1:1);
        if(sk.cumin)scatter(o,slot,1,1-(sk.cuminT||0)/.59,sk.cuminSide?-1:1);
      }
      specks.visible=specks.count>0;
      if(specks.visible){specks.instanceMatrix.needsUpdate=true;specks.instanceColor.needsUpdate=true}
      renderer.render(scene,cam);
      next=now+(moving?27:n?61:136);
    }
    ctx.save();
    ctx.translate(x,y+s*.48);ctx.scale(g.w*.573,s*.306);
    const shadow=ctx.createRadialGradient(0,0,.05,0,0,1);
    shadow.addColorStop(0,'#29100ccb');shadow.addColorStop(.68,'#3a100b84');shadow.addColorStop(1,'#31090100');
    ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
    ctx.drawImage(canvas,x-span*s/2,y-s*1.12,span*s,s*height);
    return true;
  }
  function dispose(){
    if(dead)return;
    dead=true;if(kitchenSheet)kitchenSheet.sheet.width=kitchenSheet.sheet.height=1;kitchenSheet=null;
    for(const g of geos)g.dispose();
    for(const g of cache.values())g.dispose();
    for(const m of mats)m.dispose();
    specks.dispose();sparks.dispose();scene.clear();foods.clear();cache.clear();slots.length=0;
    renderer.dispose();renderer.forceContextLoss();canvas.width=canvas.height=1;
  }
  return {draw,dispose,portions,stats:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
    geometries:renderer.info.memory.geometries,models:foods.size,width:canvas.width,height:canvas.height,dead})};
}

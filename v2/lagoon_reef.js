// 观察舱以水线为界。近处有真实的礁盘和海草，远处隔着水雾；两舷用同一批次。
// 水下戏景只在下楼与住舱内显示，跟船的局部坐标变化。与城市海面不额外叠加反射相机。
export function makeReef(T,{reef,sea,put,oval,pipe,quad,stat}){
  const time={value:0}, dark={value:0};
  const water=`
    uniform float lagoonTime;
    uniform float lagoonDark;
    varying vec3 lagoonPos;
    vec3 waterTint(vec3 p){
      float light=clamp(.46+.074*p.y+.18*sin(.34*p.z+.17*p.x+lagoonTime*.23),0.,1.);
      return mix(vec3(.007,.04,.121),vec3(.01,.52,.551),light);
    }
    float lattice(vec2 p){
      float t=lagoonTime*.48;
      p+=.32*vec2(sin(.91*p.y+t),cos(p.x*.64+t));
      vec3 q=sin(vec3(1.2*p.x+t,1.4*p.y-.65*t,p.x+p.y+t*.73));
      float s=abs(q.x+q.y+q.z);
      return 1.-smoothstep(.0,.52,s);
    }
    float rays(vec3 p){
      float u=p.z*.84-p.y*.40+p.x*.11+lagoonTime*.13;
      return pow(max(0.,.5+.25*sin(u*3.3)+.25*cos(u*5.1)),4.);
    }
    vec3 dayNight(vec3 c){return c*mix(vec3(1.),vec3(.39,.56,.78),lagoonDark);}
  `;
  const vertex=`
    varying vec3 lagoonPos;
    void main(){lagoonPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `;
  const finish=`
      #include <colorspace_fragment>
    }`;
  function material(fragment){
    const m=new T.ShaderMaterial({uniforms:{lagoonTime:time,lagoonDark:dark},side:T.DoubleSide,toneMapped:false,
      vertexShader:vertex,fragmentShader:water+fragment+finish});
    m.userData.noToy=true;return m;
  }
  const veil=material(`
    void main(){
      vec3 p=lagoonPos;
      float glint=lattice(p.xz*2.52);
      float farFog=smoothstep(3.,17.,abs(p.x));
      float surface=step(-.061,p.y);
      vec3 col=waterTint(p)*(.48+.57*farFog);
      col+=vec3(.03,.23,.22)*rays(p);
      col+=surface*vec3(.015,.23,.26)*(.4+glint);
      gl_FragColor=vec4(dayNight(col),1.);
  `);
  const glassSea=new T.Mesh(new T.BoxGeometry(36,20,58).translate(0,-10.055,.7),veil);
  // 观察者不在水里，盒顶在船舷处断开，避免挡住房间。
  const back=[];
  for(const s of [-1,1]){
    const a=2.44*s,b=18*s;
    for(const z of [-28.3,29.7]){
      back.push(a,-.055,z,b,-.055,z,b,-12,z,a,-.055,z,b,-12,z,a,-12,z);
    }
    back.push(a,-.055,-28.3,b,-.055,-28.3,b,-.055,29.7,a,-.055,-28.3,b,-.055,29.7,a,-.055,29.7,
      b,-.055,-28.3,b,-.055,29.7,b,-12,29.7,b,-.055,-28.3,b,-12,29.7,b,-12,-28.3);
  }
  glassSea.geometry.dispose();glassSea.geometry=new T.BufferGeometry();
  glassSea.geometry.setAttribute('position',new T.Float32BufferAttribute(back,3));
  reef.add(glassSea);stat.draws++;stat.tris+=back.length/9;
  // 焦散用局部坐标连续扫过礁石及沙床，不随相机转动。
  sea.userData.noToy=true;
  sea.onBeforeCompile=sh=>{
    sh.uniforms.lagoonTime=time;sh.uniforms.lagoonDark=dark;
    sh.vertexShader='varying vec3 lagoonPos;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n lagoonPos=position;');
    sh.fragmentShader=water+sh.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 p=lagoonPos;
      float d=length(p.xz-vec2(0.,.7));
      float haze=smoothstep(3.,16.,d);
      float caustic=lattice(vec2(p.x+p.y*.8,p.z)*5.);
      vec3 light=outgoingLight*(.83+.60*caustic+max(-.33,.2*(p.y+1.5)));
      light+=vec3(.05,.34,.39)*(.08+.33*rays(p)+caustic*.23);
      outgoingLight=dayNight(mix(light,waterTint(p),haze));
      #include <opaque_fragment>
    `);
  };
  sea.customProgramCacheKey=()=> 'lagoon-reef-1';
  let seed=785;
  function rand(){seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296;}
  function rock(x,y,z,r,c){
    const g=new T.DodecahedronGeometry(1).scale(r*.89,r*.72,r*1.28).rotateY(rand()*3);
    put(g.translate(x,y,z),c,sea);
  }
  function fern(x,y,z,r,c){
    for(let i=0;i<6;i++){
      const a=i*2.4,h=r*(.5+rand()*.7),w=.04+r*.045;
      const dx=Math.sin(a)*h*.32,dz=Math.cos(a)*h*.49;
      const p=[x+.81*dx,y+.76*h,z+.7*dz];
      quad([x,y,z-w],[p[0],p[1],p[2]-w],[p[0],p[1],p[2]+w],[x,y,z+w],c,sea);
      quad([p[0],p[1],p[2]-w],[x+dx,y+h,z+dz],[x+dx,y+h,z+dz+.004],[p[0],p[1],p[2]+w],c,sea);
    }
  }
  function coral(x,y,z,r,c){
    for(let i=0;i<6;i++){
      const a=i*2.39,dx=Math.sin(a)*r,dz=Math.cos(a)*r,h=r*(.42+rand()*.45);
      const mid=[x+dx*.4,y+h*.72,z+dz*.42];
      pipe([x,y,z],mid,.062*r,c,sea);
      for(let k=-1;k<=1;k++){
        const tip=[mid[0]+.16*dx+k*dz*.31,y+h*(1.15+.22*rand()),mid[2]+k*dx*.31];
        pipe(mid,tip,r*.04,c,sea);
        pipe(tip,[tip[0]+r*.03,tip[1]+r*.1,tip[2]],r*.033,'#ffc393',sea);
      }
    }
  }
  for(const s of [-1,1]){
    quad([2.43*s,-2.31,-29],[2.43*s,-2.31,30],[18*s,-5.8,30],[18*s,-5.8,-29],'#83c8bb',sea);
    for(let i=0;i<53;i++){
      const z=rand()*27-13,x=7+rand()*8;
      const y=-2.3-(x-2.43)*.22,h=(.7+rand()*1.7)*(.81+.25*Math.sin(z*.98+s));
      rock(x*s,y,z,h*1.24,i%2?'#104f68':'#145d69');
      if(i%3===0)fern(x*s,y+h*.68,z,h*.53,'#138e7f');
    }
    for(let i=0;i<23;i++){
      const z=i*.72-7+rand()*.5,x=3.5+rand()*2.1;
      const h=.53+.35*Math.sin(.84*z+2*s)+.58*rand(),y=-2.25-.21*(x-2.43);
      rock(s*x,y,z,h,i%2?'#1c6671':'#125965');
      const top=y+.62*h;
      if(i%4===2)coral(s*x,top,z,.48+rand()*.58,i%3?'#e37663':'#f2a246');
      else if(i%3===0)for(let j=0;j<4;j++){
        const m=j*.074;
        oval(s*(x-.18+m),top+m,z+.12*Math.cos(j*2),.41-m,.075,.39-m,'#62c9b0',sea);
      }
      else fern(s*x,top,z,.36+rand()*.72,i%2?'#50b477':'#28896d');
    }
    for(let i=0;i<47;i++){
      const x=2.56+rand()*5;
      rock(s*x,-2.3-.22*(x-2.43),rand()*15-7,.05+rand()*.17,'#659898');
    }
  }
  // 浮游颗粒和气泡在顶点着色器中上浮，两舷共享一次绘制。
  const dots=new T.BufferGeometry(),points=[];
  for(let i=0;i<750;i++)points.push((i%2?1:-1)*(2.82+rand()*5),rand()*3,rand()*16-7);
  dots.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const motes=new T.ShaderMaterial({uniforms:{t:time},transparent:true,depthWrite:false,vertexShader:`
    uniform float t;
    void main(){
      vec3 p=position;
      p.y=-.085-mod(p.y-t*(.08+.07*sin(position.x*82.)),3.);
      p.z+=.12*sin(t+p.x*26.);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_PointSize=clamp(6./-mv.z,1.,5.);
      gl_Position=projectionMatrix*mv;
    }`,fragmentShader:`
    void main(){float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(.62,1.,1.,.56*(1.-smoothstep(.13,.51,r)));
    }`});
  motes.userData.noToy=true;
  const flecks=new T.Points(dots,motes);flecks.frustumCulled=false;reef.add(flecks);stat.draws++;
  return (t,night)=>{time.value=t;dark.value=night||0;};
}

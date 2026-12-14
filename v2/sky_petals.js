// 每个游戏日一张确定的短场节目单。重进城市、查看手机、跳时，始终看到同一张。
export const petalStyles=['orchid','lagoon','cascade','orbit'];
const sets=[
  ['三角梅花雨','orchid','orbit','cascade'],
  ['南风星河','orbit','lagoon','orchid'],
  ['海上莲灯','lagoon','orchid','cascade'],
  ['白鹭流金','cascade','orbit','lagoon']
];
export function nightExtras(day,main){
  let seed=(Math.imul(day+241,0x9e3779b1)^0xad631)>>>0;
  const draw=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
  const list=[],first=draw(2);
  let k=draw(4);
  for(const [base,window] of [[1142,7],[1182,16],[1285,18],[1337,16],[1389,13]]){
    const start=base+draw(window);
    // 保留主场前后的完整观演窗口，尤其跨年和节日的两场连演。
    if(main.some(e=>start+21>=e.start-5&&start<e.start+(e.p.mins||5)+6))continue;
    const i=list.length,where=(i+first)%2?'lujiang':'seaworld', [n,...sequence]=sets[k];
    k=(k+1+draw(3))%4;
    const acts=sequence.map(style=>({style,secs:3+draw(2)}));
    list.push({d:day,where,start,ambient:true,kind:'fireworks',
      p:{n,id:'night_coast_'+i,ambient:true,mins:2,acts}});
  }
  return list;
}

// 一次绘制所有弯曲流苏。轨迹和点粒子按同一个时钟与阻力求值，移动镜头也不会断尾。
export function makeStreamers(T,parent,clock){
  const count=512,segments=18,shape=new T.InstancedBufferGeometry(),p=[];
  for(let i=0;i<segments;i++)p.push(i/segments,0,0,(i+1)/segments,0,0);
  shape.setAttribute('position',new T.Float32BufferAttribute(p,3));
  const attr=(key,n)=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(count*n),n);a.setUsage(T.DynamicDrawUsage);
    shape.setAttribute(key,a);return a;
  };
  const start=attr('aStart',4),vel=attr('aSpeed',4),color=attr('aTint',3),curve=attr('aCurve',3);
  const mat=new T.ShaderMaterial({
    uniforms:{t:clock},blending:T.AdditiveBlending,transparent:true,depthWrite:false,depthTest:true,
    vertexShader:`
      uniform float t;
      attribute vec4 aStart,aSpeed;
      attribute vec3 aTint,aCurve;
      varying vec3 light;
      varying float progress;
      void main(){
        float age=t-aStart.w;
        progress=position.x;
        if(age<0.||age>=aSpeed.w){
          gl_Position=vec4(2.,2.,2.,1.);light=vec3(0.);return;
        }
        float u=age-progress*min(age, aCurve.z);
        float k=max(aCurve.x,0.001);
        float e=exp(-k*u);
        vec3 d=aSpeed.xyz*(1.-e)/k;
        d.y-=1.35*aCurve.y*u*u*(1.+e);
        vec4 mv=modelViewMatrix*vec4(aStart.xyz+d,1.);
        gl_Position=projectionMatrix*mv;
        float fade=smoothstep(.04,.48,age)*(1.-smoothstep(.45,1.,age/aSpeed.w));
        float glint=.84+.16*sin(t*14.+u*20.+aSpeed.x);
        light=aTint*glint*fade*pow(1.-progress,1.38)*.54;
      }`,
    fragmentShader:`
      varying vec3 light;
      varying float progress;
      void main(){ gl_FragColor=vec4(light*(1.-.12*progress),1.); }`
  });
  const mesh=new T.LineSegments(shape,mat);
  mesh.name='海风 · 流苏';mesh.frustumCulled=false;mesh.renderOrder=19;
  shape.instanceCount=0;parent.add(mesh);
  let head=0,dirty=false;
  return {
    add(x,y,z,vx,vy,vz,r,g,b,life,drag,gravity,tail){
      const i=head++%count;
      start.setXYZW(i,x,y,z,clock.value);vel.setXYZW(i,vx,vy,vz,life);
      color.setXYZ(i,r,g,b);curve.setXYZ(i,drag,gravity,tail);
      shape.instanceCount=Math.min(head,count);dirty=true;
    },
    sync(){
      if(!dirty)return;
      for(const a of [start,vel,color,curve])a.needsUpdate=true;
      dirty=false;
    }
  };
}

export const colors={
  orchid:[[1.48,.19,.54],[1.28,.56,.9],[1.29,.96,.38]],
  lagoon:[[.13,1.17,1.4],[.33,.56,1.54],[1.36,1.17,.88]],
  cascade:[[1.55,1.05,.37],[1.28,.61,.23],[1.49,1.34,.84]],
  orbit:[[.55,.32,1.44],[.2,1.01,1.32],[1.2,.68,1.06]]
};

// 面向原有观赏席构图。两圈花瓣错开，内圈先亮，外圈延后绽开。
export function petals(style,x,y,z,power,face,emit,after){
  const palette=colors[style],cx=Math.cos(face),cz=-Math.sin(face),tau=2*Math.PI;
  const phase=Math.random()*tau,n=style==='orchid'?5:style==='lagoon'?8:6;
  function layer(i){
    const m=Math.round((i===0?56:i===1?112:155)*power);
    for(let j=0;j<m;j++){
      const a=j/m*tau,depth=Math.sin(a*3+phase),c=palette[i===0?2:2-i];
      let v=(i===0?29:i===1?61:94),right,up,back,life=2.9,gravity=.67,drag=.79;
      if(style==='cascade'){
        v*=.81+.24*Math.random();
        right=v*Math.cos(a);back=v*Math.sin(a);
        up=(.42+.37*Math.sin(a*6+phase))*v;
        drag=.72;gravity=2.15;life=3.85+Math.random()*.85;
      }else if(style==='orbit'&&i>0){
        const tilt=i===1?.55:-.47;
        right=Math.cos(a)*v;
        up=(.35*Math.sin(a)+tilt*Math.cos(a))*v;
        back=.72*Math.sin(a)*v;
      }else{
        const flower=.76+.25*Math.sin(a*n+phase+(i-1)*Math.PI);
        const radial=v*(i===0?.64+.54*Math.random():flower);
        right=Math.cos(a)*radial;up=Math.sin(a)*radial;
        back=v*(.12*depth+.17*(Math.random()-.5));
      }
      const k=.83+.31*Math.random();
      emit(x,y,z,cx*right-cz*back,up,cz*right+cx*back,c[0]*k,c[1]*k,c[2]*k,
        i===0?3.1:3.8,life+.36*Math.random(),j%(style==='cascade'?4:6)===0?1.2:.13,.21,drag,gravity);
    }
  }
  layer(0);after(.11,()=>layer(1));after(.27,()=>layer(2));
}

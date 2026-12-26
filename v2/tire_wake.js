// 与 wet_street.js 的格点、单位和阈值一致。世界坐标记录轮迹，掉头、传送不会拉出一条跨城线。
function hash(x,z){
  x=(x%127+127)%127;z=(z%127+127)%127;
  const s=(37*x+73*z+3*x*z)%251;
  return s*(s+17)%251/251;
}
const hermite=x=>x*x*(3-2*x), smooth=x=>hermite(Math.min(1,Math.max(0,x)));
function field(x,z){
  const a=Math.floor(x),b=Math.floor(z),p=hermite(x-a),q=hermite(z-b);
  return (1-q)*((1-p)*hash(a,b)+p*hash(a+1,b))+q*((1-p)*hash(a,b+1)+p*hash(a+1,b+1));
}
export function pool(x,z,wet){
  return smooth((field(x/3.9,z/3.9)*.72+field(x*1.18,z*1.18)*.28-.505)/.153)*smooth((wet-.23)/.62);
}
export function makeTireWake(ctx,sheltered){
  const T=ctx.THREE,tracks=1024,cap=880,stats={spray:0,marks:0,hits:0,trafficHits:0};
  const attr=(n,k)=>new T.BufferAttribute(new Float32Array(n*k),k).setUsage(T.DynamicDrawUsage);
  function batch(n,isPoint){
    const geo=new T.BufferGeometry(),pos=attr(n,3),opacity=attr(n,1);
    geo.setAttribute('position',pos);geo.setAttribute('fade',opacity);
    const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
      polygonOffset:!isPoint,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
      vertexShader:`attribute float fade;varying float a;
        void main(){vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;
          a=fade;gl_PointSize=clamp(31./max(1.,-q.z),1.,13.);}`,
      fragmentShader:`varying float a;void main(){if(a<.003)discard;
        ${isPoint?'gl_FragColor=vec4(.71,.91,1.,a*(1.-smoothstep(.06,.5,length(gl_PointCoord-.5))));':'gl_FragColor=vec4(.012,.025,.04,a);'}
        #include <colorspace_fragment>
      }`});
    const obj=isPoint?new T.Points(geo,mat):new T.Mesh(geo,mat);
    obj.name=isPoint?'轮下飞沫':'湿轮印';obj.visible=false;obj.frustumCulled=false;obj.renderOrder=3;
    ctx.scene.add(obj);
    return {obj,pos,opacity};
  }
  const ink=batch(tracks*6,false),drops=batch(cap,true),life=new Float32Array(tracks);
  const particles=Array.from({length:cap},()=>({ttl:0}));
  let mi=0,di=0;
  function mark(p,q,wet){
    const h=mi++%tracks;life[h]=1.9+wet*3.8;
    for(let j=0;j<6;j++){
      const v=j===0||j===1||j===4?p:q,k=j===1||j===4||j===5?1:-1;
      ink.pos.setXYZ(h*6+j,v.x+k*v.dx,v.y,v.z+k*v.dz);
    }
    ink.pos.needsUpdate=true;
  }
  const cars=new WeakMap();
  function stamp(s,wet,player=false){
    let state=cars.get(s);
    if(!state){state={prev:[null,null],damp:[0,0]};cars.set(s,state)}
    const {prev,damp}=state;
    const bike=player&&ctx.drive.vehicle==='bike',len=player?4.46:(ctx.traffic.CLEN[s.t]||3.7);
    const u=Math.sin(s.yaw),v=Math.cos(s.yaw),d=bike?-.75:-len*.285,w=bike?.062:.115;
      for(let i=0;i<(bike?1:2);i++){
        const side=i?1:-1,b=bike?0:side*Math.min(.96,.52+len*.062),x=s.x+u*d+v*b,z=s.z+v*d-u*b,y=s.y+.038-Math.sin(s.pitch||0)*d;
        const q={x,y,z,dx:v*w,dz:-u*w},p=prev[i],distance=p?Math.hypot(p.x-x,p.z-z):0;
        if(p&&distance<.105)continue;
        prev[i]=q;
        if(!p||distance>3.8||Math.abs(y-p.y)>.62){damp[i]=0;continue}
        const strength=pool(x,z,wet),speed=Math.min(1.22,Math.abs(s.v)/13);
        damp[i]=Math.max(damp[i]-distance*.085,strength);
        if(damp[i]>.02)mark(p,q,damp[i]);
        if(strength<.07||speed<.14)continue;
        if(player)stats.hits++;else stats.trafficHits++;
        for(let j=0;j<Math.min(38,Math.round(distance*(player?52:32)*strength*speed));j++){
          const f=Math.random(),a=(bike&&Math.random()<.5?-1:side)*(.45+Math.random()*3.6)*speed,r=s.v*(.03+Math.random()*.16);
          Object.assign(particles[di++%cap],{x:x-f*(x-p.x),y,z:z-f*(z-p.z),vx:v*a+u*r,vz:-u*a+v*r,vy:(.68+Math.random()*3.3)*speed*strength,ttl:.63,base:y});
        }
      }
  }
  function tick(dt,allowed){
    const s=ctx.drive?.S,wet=ctx.weather?.wet||0;
    const rolling=allowed&&s?.on&&ctx.getMode()==='drive'&&wet>.08&&Math.abs(s.v)>.7&&!s.air&&!ctx.cutscene&&!sheltered(s.x,s.y,s.z);
    if(rolling)stamp(s,wet,true);else if(s)cars.delete(s);
    let near=0;
    if(allowed&&wet>.08&&!ctx.cutscene){
      const C=ctx.camera.position;
      for(const car of ctx.traffic?.cars||[]){
        if(!(Math.abs(car.v)>1.2)||!(Math.abs(car.y-C.y)<12)||(car.x-C.x)**2+(car.z-C.z)**2>30**2||car.l?.tunnel||ctx.cityRace?.closed(car.x,car.z))continue;
        if(sheltered(car.x,car.y,car.z))continue;
        stamp(car,wet);if(++near>=6)break;
      }
    }
    if(!near&&!rolling&&!ink.obj.visible&&!drops.obj.visible)return;
    let m=0,n=0;
    for(let i=0;i<tracks;i++)if(life[i]>0){
      life[i]-=dt;const a=.47*smooth(life[i]/4);
      ink.opacity.array.fill(a,6*i,6*i+6);m++;
    }
    for(const p of particles)if(p.ttl>0){
      p.ttl-=dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt-4.9*dt*dt;p.vy-=9.8*dt;
      if(p.y<p.base){p.ttl=0;continue}
      drops.pos.setXYZ(n,p.x,p.y,p.z);drops.opacity.setX(n++,smooth(p.ttl/.63)*.88);
    }
    ink.obj.visible=m>0;drops.obj.visible=n>0;drops.obj.geometry.setDrawRange(0,n);
    ink.opacity.needsUpdate=drops.pos.needsUpdate=drops.opacity.needsUpdate=true;
    stats.marks=m;stats.spray=n;
  }
  return ctx.tireWake={tick,stats};
}

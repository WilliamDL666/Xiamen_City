import {clamp} from './bay_art.js?v=1012';
// 高集海堤的高光带与 metro_bay.js 对齐，海上落日从云隙降到岸线。
export function enter(a){
 const {ctx,T,keys}=a,C=ctx.camera;
 a.tod('dusk',1075);
 const ride=ctx.metroRide.coast(),sky=ride.sky,old=sky.material,orb={value:.14};
 const dome=new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,fog:false,uniforms:{alt:orb,age:ctx.U.uTime},
   vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 v;
   uniform float alt,age;
   float h(vec2 v){return fract(sin(dot(v,vec2(41.11,32.75)))*775.87);}
   float n(vec2 p){vec2 f=fract(p);f=f*f*(3.-2.*f);vec2 i=floor(p);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
   void main(){
     vec3 d=normalize(v),s=normalize(vec3(-.87,alt,.493));
     float r=length(d-s),a=smoothstep(-.055,.057,alt);
     vec3 col=mix(vec3(.96,.39,.17),vec3(.54,.21,.48),smoothstep(.0,.25,d.y));
     col=mix(col,vec3(.049,.095,.34),smoothstep(.11,.67,d.y));
     col*=.52+.56*a;
     col+=vec3(1.,.51,.15)*exp(-5.*r)*(.44+.53*a);
     col+=vec3(1.7,1.5,.87)*(1.-smoothstep(.036,.039,r));
     vec2 p=d.xz/max(.014,d.y)*vec2(2.7,.95);p.x+=age*.021;
     float b=n(p)*.59+n(p*2.12)*.26+n(p*5.)*.1+n(p*11.)*.05;
     vec3 tint=mix(vec3(1.,.49,.26),vec3(.29,.11,.27),smoothstep(.54,.7,b));
     col=mix(col,tint,smoothstep(.48,.6,b)*smoothstep(.045,.14,d.y)*(.64+.3*a));
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
   }`
 });
 sky.material=dome;
 const env=[ctx.look.toySky,ctx.look.clouds,ctx.look.nightSky].filter(Boolean),vis=env.map(o=>o.visible);
 a.cleanup=()=>{ride.leave();sky.material=old;dome.dispose();env.forEach((o,i)=>o.visible=vis[i])};
 let time=0,side=1,zoom=0,yaw=0,pitch=0,pace=1;
 const flip=a.bind('KeyV','换窗 V',()=>{side=-side;yaw=pitch=0});
 const lens=a.bind('KeyZ','靠窗 Z',()=>{zoom=1-zoom;lens.textContent=zoom?'退回座位 Z':'靠窗 Z'});
 const speed=a.bind('Space','加速 ×2',()=>{pace=pace===1?2:pace===2?0:1;speed.textContent=pace===2?'暂停行程':pace?'加速 ×2':'继续行程'});
 a.bind('KeyR','重乘',()=>{time=yaw=pitch=0;pace=1;a.hint('拖动看海　·　C 留影　·　空格切换速度');speed.textContent='加速 ×2'});
 a.drag=(x,y)=>{yaw=clamp(yaw-x*.004,-1.36,1.36);pitch=clamp(pitch-y*.004,-.8,.8)};
 a.hint('拖动看海　·　C 留影　·　空格切换速度');
 let mag=0;
 a.step=dt=>{
   time=Math.min(64,time+dt*pace);
   const u=time/64,o=ride.locate(u);
   a.minutes=1075+u*47;orb.value=.16-u*.178;
   env.forEach(q=>q.visible=false);
   const west=o.c*(-.87)-o.sn*.493>0?1:-1,s=west*side;
   mag+=(zoom-mag)*(1-Math.exp(-7*dt));
   a.drag(((keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0))*300*dt,((keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0))*180*dt);
   const x=s*(.24+.61*mag),z=.48+mag*.079;
   C.position.set(o.x+o.c*x+o.sn*z,o.y+1.56+Math.sin(time*2.6)*.008,o.z-o.sn*x+o.c*z);
   C.rotation.set(.021+pitch,o.h-s*Math.PI/2+yaw,.003*Math.sin(time*1.3),'YXZ');
   C.fov=66-mag*23;C.updateProjectionMatrix();C.updateMatrixWorld();ride.draw();
   a.stats('地铁 1 号线　·　高崎 → 集美学村',u===1?'抵达集美学村':(side===1?'日落侧':'对岸侧')+'　'+(pace===0?'暂停':Math.round(100*u)+'%'),u);
   if(u===1)a.hint('海上旅程已结束　·　可重乘，也可以返回相册');
 };
}

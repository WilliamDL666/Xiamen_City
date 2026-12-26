import {inlandSurface,lakeRipples} from './lake_swim.js?v=1012';
import {swimDocks,coastPad} from './ocean_docks.js?v=1012';
import {tidalLife} from './ocean_life.js?v=1012';
const {sin,cos,hypot,max,min,PI}=Math;
const clamp=(v,a,b)=>max(a,min(b,v));
const angle=a=>Math.atan2(sin(a),cos(a));
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const at=(s,t)=>({x:7460+s*cos(.802)+t*sin(.802),z:-832-s*sin(.802)+t*cos(.802)});
const pier=at(20,132.1);
const wave=(x,z,t)=>.081*sin(.87*x+1.49*z-1.73*t)+.036*sin(2.4*x-.97*z+t*2.22)+.023*sin(3.73*x+2.1*z-3.9*t);

// 全城水面保留原材质。近岸才切换出有顶点起伏、透出浅滩的局部水面。
export function surfaceShader(shader,patch,stroke){
  Object.assign(shader.uniforms,{uSwimPatch:patch,uStroke:stroke});
  shader.vertexShader='uniform vec3 uSwimPatch; uniform float uTime; varying float swimLocal;\n'+
    shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    swimLocal=length(position.xz)<50.?1.:0.;
    if(swimLocal>.5){
      vec2 p=(modelMatrix*vec4(position,1.)).xz;
      float sw=.081*sin(dot(p,vec2(.87,1.49))-1.73*uTime)+.036*sin(dot(p,vec2(2.4,-.97))+uTime*2.22)
        +.023*sin(dot(p,vec2(3.73,2.1))-3.9*uTime);
      transformed.y+=sw*(1.-smoothstep(1.3,6.5,distance(p,cameraPosition.xz)))*(1.-smoothstep(16.,22.,distance(p,uSwimPatch.xy)));
    }`);
  shader.fragmentShader='uniform vec3 uSwimPatch;uniform vec4 uStroke;varying float swimLocal;\n'+
    shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    float swD=length(vW.xz-uSwimPatch.xy);
    if(swimLocal>.5?swD>22.:swD<=22.&&uSwimPatch.z>.5)discard;`)
    .replace('#include <opaque_fragment>',`#include <opaque_fragment>
    if(swimLocal>.5){
      vec2 a=vW.xz;
      float fade=1.-smoothstep(12.,22.,swD);
      vec2 uv=a-uStroke.xy;
      float hand=length(uv);
      vec3 wv=wSmp(a,3.8,vec2(.034,-.085),2.);
      vec3 splash=wSmp(a,1.12,vec2(.09,-.11),1.42);
      float ring=sin(hand*12.-uTime*6.+wv.z*5.+splash.z*2.2);
      float wakes=(.52*pow(max(0.,ring),8.)+.26*max(splash.x,0.))*
        smoothstep(.1,.62,splash.z)*(1.-smoothstep(.35,2.02,hand))*uStroke.z;
      float glint=smoothstep(.7,.97,wv.z+wv.y*.32+splash.y*.21)*smoothstep(.015,.105,vW.y);
      glint+=smoothstep(.65,.95,splash.x)*.47;
      vec3 tint=mix(vec3(.008,.16,.28),vec3(.035,.61,.54),clamp(.42+vW.y*2.+wv.x*.46+splash.x*.29,0.,1.));
      vec3 surface=mix(gl_FragColor.rgb,tint,.57*(1.-uNight));
      surface+=vec3(.72,.96,1.)*(glint*1.46+wakes*.84)*(1.-uNight*.79);
      float glancing=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),3.);
      float op=clamp(.43+glancing*.65+glint+wakes+wFoam*.15,.4,1.);
      op=mix(op,1.,smoothstep(5.,12.,swD));
      if(cameraPosition.y<-.09){
        surface=mix(vec3(.03,.26,.42),vec3(.32,.91,.92),wv.z);op=1.;
      }
      gl_FragColor=mix(gl_FragColor,vec4(surface,op),fade);
    }`);
}

export function makeOceanSwim(ctx,{floorAt,inHole,blocked,lakeAt,keys,sea,stroke,surfCenter,SHORE,SHC}){
  const {THREE:T,ground,scene}=ctx;
  const lake=inlandSurface(ctx,SHORE,SHC),ripples=lakeRipples(ctx);
  const state={active:false,wl:0,inland:false,depth:0,breath:1,phase:0,stroke:0,speed:0,heading:0,returning:false,wade:false};
  const trail=[],access=swimDocks(ctx,floorAt,blocked),pad=coastPad(keys);
  let fromBoat=false;
  const occupied=()=>ctx.phoneUI?.open||ctx.ticketUI?.isOpen||ctx.express?.modal?.()||ctx.islandBeach?.seat?.();
  function enterFromBoat(p,x,z,yaw){
    if(ground(x,z)>-1.3||!isSea(x,z)||!clear(x,z,-1)||hidden())return false;
    reset();
    fromBoat=true;
    lastDry={...pier,y:1.05,yaw:PI+.802};
    Object.assign(p,{x,z,yaw,pitch:-.1});
    return splash(p);
  }
  function climb(p,dock){
    if(dock.boat){
      if(!ctx.lagoonTrip?.reboard?.())return false;
      reset();return true;
    }
    const q=dock.land;
    if(!clear(q.x,q.z,q.y)||Math.abs(floorAt(q.x,q.z,q.y)-q.y)>.22)return false;
    shore(p,q,'已爬上'+dock.name);
    return true;
  }
  let lastDry=null, previous=null,patch,life,panel,text,details,gauge,age=0,stall=0,autoUp=false;
  const hidden=()=>ctx.getMode?.()!=='walk'||ctx._ferry?.ride||ctx.cutscene||ctx.sharedBike?.active||ctx.lagoonTrip?.active?.()||ctx.myboat?.busy?.()||ctx.sea?.busy?.()||ctx.flight?.busy?.()||ctx.cruiseRide?.state?.()?.onboard;
  const isSea=(x,z)=>ground(x,z)<=.45&&!inHole(x,z)&&!lakeAt(x,z);
  const clear=(x,z,y)=>!blocked(x,z,y)&&!inHole(x,z);
  // 平地、桥面、地下与水体分开。内湖按渲染高度判定，包括山里的独立水库。
  function detect(p,x=p.x,z=p.z,f){
    if(state.active||p.y< -1.55||p.y>230||hidden())return false;
    const wl=lake(x,z),next=f!=null;
    if(wl===null){
      if(next||p.air||p.y>.08||!isSea(x,z)||floorAt(x,z,p.y)>-1e8)return false;
      return splash(p);
    }
    if(p.y>wl+2.5||(p.air&&(p.vy>0||p.y>wl+.08)))return false;
    const h=next?f:floorAt(x,z,Math.max(wl,p.y));
    if(h>=wl-.09||ground(x,z)>=wl-.09||inHole(x,z))return false;
    // 地下车道或隧道在湖下时保留其自身楼板。
    if(p.y<wl-1.92&&(h>ground(x,z)+.05||p.y<ground(x,z)-.75))return false;
    if(next){
      remember(p);
      p.x=x;p.z=z;
      if(p.y>wl+.68){p.air=true;p.vy=0;p.jT=0;return true}
    }
    return splash(p,wl);
  }
  function canEnter(p,x,z){
    // 只在没有桥面或其他可走面的海边接管，地下楼层、地铁、乘船与高架均不接管。
    if(hidden()||inHole(p.x,p.z))return false;
    const wl=lake(x,z);
    if(wl!==null)return p.y>=wl-.45&&p.y<wl+3.25;
    return p.y>=-.45&&(p.air||p.y<3.25)&&isSea(x,z);
  }
  function remember(p){
    if(p.y<.45||p.y>230||p.air)return;
    const wl=lake(p.x,p.z);
    if((wl==null||p.y>wl+.08)&&clear(p.x,p.z,p.y))lastDry={x:p.x,z:p.z,y:p.y};
  }
  function emergency(p){
    if(lastDry&&dist(p,lastDry)<12&&Math.abs(lastDry.y-state.wl)<6)return lastDry;
    // 直接从地图落在水里，没有上一次的岸边位置。按半径找最近的干燥落脚点。
    for(let r=1;r<1600;r+=max(1,r*.09))for(let i=0;i<32;i++){
      const x=p.x+r*cos(i*.19635),z=p.z+r*sin(i*.19635),y=ground(x,z);
      if(y>.6&&y<state.wl+8&&lake(x,z)===null&&clear(x,z,y))return {x,y,z};
    }
    return lastDry||{...pier,y:1.05};
  }
  function reset(){
    fromBoat=state.active=state.returning=state.wade=autoUp=false;
    state.inland=false;state.wl=state.depth=state.speed=state.stroke=age=stall=0;
    state.breath=1;
    previous=lastDry=null;
    trail.length=0;
    if(panel)panel.hidden=true;
    document.body.classList.remove('xmSwimming');
    stroke.value.z=0;
  }
  function shore(p,point,message){
    Object.assign(p,point,{air:false,jT:0,vy:0,land:.14,pitch:-.15});
    reset();
    if(message)ctx.toast?.(message);
  }
  function splash(p,wl=lake(p.x,p.z)){
    if(hidden()||state.active||(wl===null&&!isSea(p.x,p.z)))return false;
    state.inland=wl!==null;state.wl=wl??0;
    lastDry=emergency(p);
    state.active=true;
    document.body.classList.add('xmSwimming');
    state.heading=p.yaw;
    state.wade=!state.inland&&ground(p.x,p.z)>-1.04;
    p.air=false;p.jT=p.vy=p.land=0;
    p.y=state.inland?state.wl-1.16:max(ground(p.x,p.z),-1.16);
    previous={x:p.x,z:p.z};
    trail.push(previous);
    return true;
  }
  function enter(p,x,z){
    remember(p);
    p.x=x;p.z=z;
    if(p.y>.76){p.air=true;p.vy=0;p.jT=0}
    else splash(p);
  }

  function panelAt(p,st,{meters:dock,best}){
    if(!panel){
      const style=document.createElement('style');
      style.textContent='@media(pointer:coarse),(max-width:760px){body.xmSwimming #seaSwimInfo{bottom:auto!important;top:8px;left:50%!important;transform:translateX(-50%);font-size:13px!important;padding:8px 12px!important}body.xmSwimming #where{visibility:hidden}}body.xmSwimming #qarrow,body.xmSwimming #hudR{visibility:hidden!important} @media(min-width:920px){body.xmSwimming #bar{transform:translateX(-50%) scale(.74);transform-origin:bottom center}body.xmSwimming #seaSwimInfo{bottom:14%!important;left:5%!important}}';
      document.head.append(style);
      panel=document.createElement('div');panel.id='seaSwimInfo';
      panel.style.cssText='position:fixed;z-index:711;left:3%;bottom:clamp(94px,16%,162px);color:#fff9df;font:700 15px "Microsoft YaHei",sans-serif;border:1px solid #d3fbfc87;box-shadow:0 3px 10px #04263731;background:#082b46d9;padding:12px 16px;border-radius:16px;max-width:78vw;pointer-events:none';
      panel.innerHTML='<div></div><div style="border-radius:4px;background:#ffffff40;margin:8px 0;height:5px;overflow:hidden"><div style="height:100%"></div></div><small style="font-size:12px;color:#d3f5ff"></small>';
      document.body.append(panel);text=panel.firstChild;details=panel.lastChild;gauge=text.nextSibling.firstChild;
    }
    panel.hidden=false;
    const dive=state.depth>.21, climbable=dock<3.5&&!dive;
    const touch=matchMedia('(pointer:coarse),(max-width:760px)').matches;
    const title=state.returning?'正在返岸':state.wade?'浅滩涉水':autoUp?'正在上浮':dive?'潜水 '+state.depth.toFixed(1)+' m':'自由泳';
    const label=title+'　·　'+(dive?'氧气 '+Math.round(state.breath*100)+'%':'体力 '+Math.round(st));
    const tip=state.returning?'正在沿原路返回':climbable?(touch?'点攀梯登上':'空格 · 爬上')+best.name:
      (touch?'左侧移动　拖动画面转向':dive?'X 下潜　空格 上浮　R 返岸':state.inland?'Shift 加速　靠岸爬出　R 返岸':'Shift 加速　X 下潜　R 返岸')+
      (dock<55?'　'+best.name+' '+Math.ceil(dock)+' m':'');
    if(text.textContent!==label)text.textContent=label;
    if(details.textContent!==tip)details.textContent=tip;
    gauge.style.background=(dive?state.breath<.24:st<18)?'#ffb455':'#47e4da';
    gauge.style.width=clamp(dive?state.breath*100:st,0,100)+'%';
  }
  function update(p,dt,fx,fz){
    if(hidden()||!previous||dist(p,previous)>6){reset();return}
    const game=ctx.game?.S, unlimited=ctx.infStamina?.on?.(),st=game?.st??100;
    const depth=state.inland?.38:max(0,-ground(p.x,p.z)-.93);
    const wade=state.wade=depth<.12;
    const storm=!state.inland&&ctx.weather?.closed?.('sea');
    if((!unlimited&&st<=7)||storm||keys.KeyR)state.returning=true;
    const auto=state.returning;
    age+=dt;
    const dock=state.inland?{meters:Infinity}:access.nearest(p);
    if(!auto&&keys.Space&&dock.meters<3.5&&state.depth<.3&&climb(p,dock.best))return;
    if(state.breath<.13)autoUp=true;
    if(state.breath>.44&&state.depth<.02)autoUp=false;
    const down=keys.KeyX&&!autoUp&&!auto;
    const dy=keys.Space||auto||autoUp?-2.55:down?1.82:state.depth<.26?-.72:0;
    state.depth=clamp(state.depth+dt*dy,0,min(3.62,max(0,depth-.42)));
    state.breath=clamp(state.breath+dt*(state.depth>.35?-.062:.32),0,1);
    let vx=fz*sin(p.yaw)+fx*cos(p.yaw),vz=fz*cos(p.yaw)-fx*sin(p.yaw);
    if(auto){
      while(trail.length&&dist(p,trail.at(-1))<.6)trail.pop();
      if(!trail.length||stall>1.15){
        if(fromBoat&&!storm&&ctx.lagoonTrip?.reboard?.()){reset();return}
        shore(p,lastDry,'已回到岸上');return;
      }
      const next=trail.at(-1);
      vx=next.x-p.x;vz=next.z-p.z;
      p.yaw+=angle(Math.atan2(vx,vz)-p.yaw)*min(1,dt*4);
    }
    const dir=hypot(vx,vz);
    const fast=dir>0&&!wade&&!auto&&(keys.ShiftLeft||keys.ShiftRight)&&st>12;
    const power=dir>0?(auto?3.85:fast?3.58:wade?1.68:2.08):0;
    state.speed+=(power-state.speed)*min(1,dt*6);
    if(dir>0)state.heading+=angle(Math.atan2(vx,vz)-state.heading)*min(1,dt*12);
    if(game&&!unlimited&&!auto)game.st=max(0,st-dt*(fast?3.45:dir?1.14:.41));
    const speed=dir?state.speed:0;
    state.stroke=clamp(state.speed/1.72,0,1);
    state.phase+=dt*(2.45+speed*1.48);
    function move(x,z){
      if(state.inland){
        const h=floorAt(x,z,state.wl+1.68),wl=lake(x,z);
        if(wl===null||Math.abs(wl-state.wl)>.25||ground(x,z)>state.wl-.09||h>=state.wl-.09){
          if(h>=state.wl-.22&&h<state.wl+2.35&&clear(x,z,h)){
            shore(p,{x,z,y:h});return true;
          }
          if(wl===null||Math.abs(wl-state.wl)>.25||ground(x,z)>state.wl-.09)return false;
        }
        if(!clear(x,z,p.y))return false;
        p.x=x;p.z=z;return true;
      }
      const level=floorAt(x,z,1.65);
      if(level>.45&&ground(x,z)<-.4&&state.depth>.3)return false;
      if(!isSea(x,z)||level>.45){
        if(level>=.45&&level<2.36&&clear(x,z,level)){
          shore(p,{x,z,y:level});return true;
        }
        return false;
      }
      // 阻止穿过停泊游艇的船身。
      const hull=ctx.lagoonHull;
      if(hull&&state.depth<1.5){
        const a=hull.rotation.y,dx=x-hull.position.x,dz=z-hull.position.z;
        if(Math.abs(dx*cos(a)-dz*sin(a))<2.57&&Math.abs(dx*sin(a)+dz*cos(a))<8.4)return false;
      }
      if(!clear(x,z,p.y))return false;
      p.x=x;p.z=z;
      return true;
    }
    if(speed){
      const step=speed*dt/dir,dx=vx*step,dz=vz*step;
      if(!move(p.x+dx,p.z+dz)&&!move(p.x+dx,p.z))move(p.x,p.z+dz);
      if(!state.active)return;
    }
    if(auto&&dist(p,previous)<dt*.06)stall+=dt;else stall=0;
    previous={x:p.x,z:p.z};
    if(!auto&&dist(p,trail.at(-1))>.85)trail.push(previous);
    const surface=.75*wave(p.x,p.z,ctx.U.uTime.value);
    p.y=state.inland?state.wl-1.16+.024*sin(2.22*age):max(ground(p.x,p.z),surface-1.16-state.depth);
    panelAt(p,game?.st??100,dock);
  }
  function pose(body,holder,p,liquid=state){
    if(liquid.wade){body.rotation.set(0,0,0);body.position.set(0,0,0);return false}
    const u=body.userData,r=u.rig,t=liquid.phase;
    const swim=liquid.stroke, dive=liquid.depth>.4;
    holder.rotation.y=liquid.heading;
    const pitch=.22+swim*(liquid.pool?1.205:1.10)+(dive?.18:0);
    body.rotation.set(pitch,0,.21*sin(t)*swim,'ZXY');
    const h=1.28*body.scale.y;
    body.position.set(0,(liquid.pool?1.16-.021*swim:dive?1.125:1.244)-h*cos(pitch)+.035*sin(t),-h*sin(pitch)*.72);
    if(!r)return true;
    u.pose('idle',t);
    r.head.rotation.x=-min(1.06,pitch*(dive?.55:.83));
    r.head.rotation.y=sin(t)*swim*.33;
    r.spine.rotation.y=.25*sin(t)*swim;
    for(const i of [0,1]){
      const d=i?1:-1,a=t+PI*i;
      r.arms[i].rotation.set(swim*angle(-a)+(.5-swim)*.5-.4,d*.23*cos(a),d*(.78-.24*swim+.24*sin(a)));
      r.elbows[i].rotation.x=-.46-.83*max(0,cos(a));
      r.legs[i].rotation.x=liquid.pool?-.17+d*.212*sin(2*t):-.14+d*.32*sin(2*t);
      r.knees[i].rotation.x=liquid.pool?.135+.296*max(0,d*cos(2*t)):.24+.45*max(0,d*cos(2*t));
      r.feet[i].rotation.x=.63;
    }
    return true;
  }
  ctx.onFrame.push(dt=>{
    const p=ctx.__P;
    const on=!hidden();
    if(state.active&&!on&&(!ctx.cutscene||ctx.getMode?.()!=='walk'))reset();
    if(on&&!state.active&&p&&!p.air&&(!lastDry||dist(p,lastDry)>1.32))remember(p);
    const dock=p?access.nearest(p):null;
    const near=on&&p&&(state.active||(p.y<3.5&&p.y>=0&&
      (dock.meters<68||dist(p,pier)<74||access.beach(p))));
    pad(!occupied()&&(near||ctx.lagoonTrip?.active?.()),state.active,dock?.meters<3.5&&state.depth<.3);
    ripples(p,state,age);
    if(!near||state.inland){
      if(patch?.visible){patch.visible=false;surfCenter.value.z=0;life.hide()}
      return;
    }
    if(!patch){
      const mat=sea.material.clone();
      mat.transparent=true;mat.side=T.DoubleSide;mat.forceSinglePass=true;
      mat.onBeforeCompile=(s,r)=>sea.material.onBeforeCompile(s,r);
      mat.customProgramCacheKey=()=> 'swimming-cove';
      patch=new T.Mesh(new T.PlaneGeometry(48,48,128,128).rotateX(-PI/2),mat);
      patch.renderOrder=-2;patch.name='海湾近景';patch.userData.noFarCull=true;
      scene.add(patch);
      life=tidalLife(ctx,pier,access.beach);
    }
    patch.visible=true;
    const x=Math.round(p.x),z=Math.round(p.z);
    patch.position.set(x,0,z);surfCenter.value.set(x,z,1);
    stroke.value.set(p.x,p.z,state.active&&state.depth<.35?.46+.54*state.stroke:0,age);
    life.update(p,state,dt,age);
  });
  return {state,detect,lake,get active(){return state.active},update,enter,splash,reset,canEnter,pose,enterFromBoat,access};
}

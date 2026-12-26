// 当晚有两次随机光潮，同一局的游戏日内保持稳定，存读档和时间跳转无须重新掷骰。
export function blueHours(day){
  const hash=n=>((Math.imul(1664525,Math.imul(day+57,19777)+n*1249)+1013904223)>>>0)/4294967296;
  return [1146+Math.floor(46*hash(1)),1300+Math.floor(47*hash(4))];
}
export function luminescence(ctx){
  const T=ctx.THREE,point={value:new T.Vector4(0,0,0,0)};
  const time={value:0},activity={value:0};
  let day=-1,times=[],prevX=0,prevZ=0;
  const surf=ctx.coast={times,value:0};
  ctx.onFrame.push(dt=>{
    const clock=ctx.game?.clock?.()||0,d=Math.floor(clock/1440);
    if(d!==day){day=d;times=surf.times=blueHours(day)}
    const m=clock%1440;
    // 手动选夜景也会显示潮光，正常时间则按当晚排期渐起渐落。
    const frame=ctx.getTod()==='night'&&m>=330&&m<1140?times[0]+28:m;
    const wave=Math.max(...times.map(start=>Math.max(0,Math.min(1,(frame-start)/9,(start+93-frame)/14))));
    const gain=ctx.U.uNight.value*(1-.65*(ctx.weather?.rain||0));
    surf.value=activity.value=wave*gain;
    time.value+=Math.min(dt,.1);
    const p=ctx.__P;
    if(!p)return;
    const speed=Math.hypot(p.x-prevX,p.z-prevZ)/Math.max(dt,.005);prevX=p.x;prevZ=p.z;
    const active=ctx.getMode()==='walk'&&Math.abs(p.y)<1.65&&speed<12;
    const v=point.value;
    v.set(p.x,p.z,active?1:0,v.w+(Math.min(1,speed*.46)-v.w)*Math.min(1,dt*4));
  });
  return {uSurfTime:time,uSeaFire:activity,uSeaWalker:point};
}
export const coastalHead=`
uniform float uSeaFire,uSurfTime;
uniform vec4 uSeaWalker;
vec3 tideGlow=vec3(0.);
`;
export const coastalBody=`
 if(uLake<.5&&wLand<.95&&dp<115.){
   float d=max(0.,dp+2.1*(n-.5)+.51*(cs-.5));
   float surfArea=1.-smoothstep(14.,50.,d);
   float crest=.5+.5*cos(.73*d+uSurfTime*1.26+2.85*n+cs*.81+sin(dot(vW.xz,vec2(.115,.164))+.32*uSurfTime));
   float crest2=.5+.5*sin(1.82*d+uSurfTime*1.91+n*4.+cs*1.8);
   float foamNoise=smoothstep(.2,.7,cs*.65+n*.35);
   float lace=smoothstep(.82,.99,crest)*(.32+.68*foamNoise)+smoothstep(.93,.99,crest2)*.24;
   float shoal=smoothstep(0.,1.,d)*(1.-smoothstep(7.,36.,d));
   wFoam=clamp(wFoam*.78+.58*lace*shoal*uFoam,0.,.93);
   vec3 floorTone=mix(vec3(.443,.8,.618),vec3(.016,.576,.599),smoothstep(.3,13.,d));
   floorTone*=.85+.135*cs+.113*crest2;
   wc=mix(wc,floorTone,surfArea*.67*(1.-uWGrey*.83)*(1.-uNight*.81));
   if(uSeaFire>.01){
     vec2 speck=vW.xz*3.17+vec2(.046,-.083)*uSurfTime;
     float flash=smoothstep(.93,1.,wHs(floor(speck)))*(1.-smoothstep(.084,.28,length(fract(speck)-.5)));
     float silk=.22+.78*smoothstep(.24,.75,wSmp(vW.xz,1.77,vec2(.052,.065),.23).z);
     float ribbon=(.036+lace*(.45+.69*silk)+flash*1.27)*surfArea*smoothstep(.21,.71,n*.55+cs*.45);
     float reach=length(vW.xz-uSeaWalker.xy);
     float wake=exp(-reach*.68)*uSeaWalker.z*(.3+uSeaWalker.w)*(.16+.84*pow(.5+.5*cos(8.*reach-4.7*uSurfTime+cs*2.),3.));
     tideGlow+=vec3(.004,.86,1.65)*(ribbon+wake)*uSeaFire*(1.-wLand);
   }
 }`;
export const coastalLight=`
 if(uLake<.5&&uGlint>.02){
   vec3 eye=normalize(vW-cameraPosition);
   vec2 az=normalize(uSunD.xz+vec2(.00001)),ey=normalize(eye.xz+vec2(.00001));
   float halo=pow(max(0.,dot(ey,az)),12.)*pow(1.-clamp(abs(uSunD.y),0.,1.),3.);
   float dust=wSmp(vW.xz,3.6,vec2(.056,-.024),.76).z;
   float flakes=smoothstep(.48,.78,dust+.18*sin(vW.z*1.63+vW.x*.56+uTime));
   totalEmissiveRadiance+=vec3(1.,.461,.102)*uGlint*halo*(.26+.66*flakes)*(1.-wLand)*(1.-wFoam);
 }
 totalEmissiveRadiance+=tideGlow;`;

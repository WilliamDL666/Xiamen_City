// 按游戏时钟为厦门海岸设计的光轨。太阳东升西落，晚间用原有月光给地景补光。
// 不改日历与天气排期；手动天色、邮轮选景不与当前时段一致时，保留所选光景。
const unit=x=>Math.max(0,Math.min(1,x));
function fade(a,b,x){
  const t=unit((x-a)/(b-a));
  return t*t*(3-2*t);
}
const hours={dawn:379,day:735,dusk:1095,night:1260};
export function skyAt(minutes,phase,out={}){
  let m=(minutes%1440+1440)%1440;
  const auto=m<330||m>=1140?'night':m<420?'dawn':m<1020?'day':'dusk';
  if(auto!==phase)m=hours[phase]??735;
  // 05:50 出海，18:38 没入西侧天际。透过晨昏的蓝调区间渐显第一颗星。
  const arc=(m-350)/768,t=unit(arc);
  out.altitude=58*Math.sin(Math.PI*arc);
  out.azimuth=105+150*(t*t*(3-2*t));
  out.evening=m>=734;
  out.gold=1-fade(4,23,out.altitude);
  out.moon=out.evening?fade(1113,1140,m):1-fade(330,355,m);
  out.night=out.moon+(1-out.moon)*out.gold*(out.evening?.45:.30);
  return out;
}

export function solarCycle(ctx,sky,sea,look,weather){
  if(new URLSearchParams(location.search).has('oldorbit'))return;
  const {THREE:T,look:L}=ctx;
  const col=c=>new T.Color(c),data={};
  for(const k of Object.keys(hours)){
    const t=L.TOD[k];
    data[k]={...t,sky:t.sky.map(col),cloud:col(t.cloud),sunC:col(t.sunC),hemiC:col(t.hemiC),
      hemiG:col(t.hemiG),fog:col(look[k].fog),glint:col(look[k].glintC||'#ffeabf')};
  }
  const day=data.day,night=data.night,moonlight=new T.Vector3().setFromSphericalCoords(1,40*Math.PI/180,200*Math.PI/180);
  const pos=new T.Vector3(),grey=col('#909bae'),ember=col('#ff9960');
  const q=ctx.solar={wind:0},keys=[sky.top,sky.mid,sky.hor];
  sky.uSun.value=pos;
  const shade=(dst,a,b,c)=>dst.copy(a).lerp(b,q.gold).lerp(c,q.moon);
  // 同一组 uniform 驱动天空、窗户反射、海面、近处车漆和原有平行光。
  ctx.onFrame.push(dt=>{
    const key=ctx.getTod(),m=ctx.bay?.lightMinutes??ctx.cityRace?.lightMinutes??ctx.game?.clock?.();
    if(!hours[key]||!Number.isFinite(m))return;
    const w=weather(),cover=sky.uCover.value,fire=sky.uFire.value,clear=1-fade(.29,.86,cover);
    skyAt(m,key,q);
    const scale=ctx.timeScale?.()??1;
    if(scale>0)q.wind+=Math.min(.1,dt)*(.91+cover*.9)*Math.min(2,Math.max(1,Math.sqrt(scale)));
    const glow=q.evening?data.dusk:data.dawn;
    const {altitude:h,gold:g,moon:n}=q;
    pos.setFromSphericalCoords(1,(90-h)*Math.PI/180,q.azimuth*Math.PI/180);
    L.sunDir.copy(pos).lerp(moonlight,n).normalize();
    ctx.U.uNight.value=q.night;
    sky.uRise.value=q.evening?0:g;
    sky.uNightK.value=q.night;
    sky.uHalo.value=clear*fade(-4,.8,h)*(1+g*.32);
    for(let i=0;i<3;i++)shade(keys[i].value,day.sky[i],glow.sky[i],night.sky[i]);
    shade(sky.uSunC.value,day.sunC,glow.sunC,night.sunC);
    shade(sky.uCloudC.value,day.cloud,glow.cloud,night.cloud);
    shade(sky.uFogC.value,day.fog,glow.fog,night.fog).lerp(grey,cover*.53).multiplyScalar(w?.fl??1).lerp(ember,.22*fire);
    sea.uGlint.value=clear*fade(-2,1,h)*(.09+1.16*g);
    sea.uGlintC.value.copy(glow.glint).lerp(ember,fire*.69);
    sea.uWSat.value=1-g*(q.evening?.74:.54)*(1-n)-.4*n;
    if(ctx.shadowIn||ctx.indoor?.state()?.on)return;
    // 只改现有灯光，不在每帧重烘环境图。
    const fadeLight=fade(-2,14,h);
    L.sun.intensity=(.6*n+(1-n)*(.84+1.86*fadeLight))*(w?.sun??1);
    L.sun.color.copy(sky.uSunC.value).lerp(grey,.38*cover).lerp(ember,fire*.45);
    L.hemi.intensity=(day.hemi+(glow.hemi-day.hemi)*g*(1-n)+(night.hemi-day.hemi)*n)*(w?.hemi??1);
    shade(L.hemi.color,day.hemiC,glow.hemiC,night.hemiC).lerp(grey,.32*cover);
    shade(L.hemi.groundColor,day.hemiG,glow.hemiG,night.hemiG);
    if(ctx.scene.fog?.color)ctx.scene.fog.color.copy(sky.uFogC.value);
  });
}

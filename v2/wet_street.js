// 屏幕外的楼也会出现在积水中。复用屋顶图，在反射射线上找最近的建筑轮廓，
// 灯色取自道路光照图。只在近处积水采样，不重绘另一遍场景。
export const stormSky = `
 if(uRainSky>.001 && h>0.){
   vec2 layer=d.xz/(h+.22);
   float deep=smoothstep(.22,.98,uRainSky);
   float low=texture2D(tCl,layer*.157+uT*vec2(.0022,.00079)).r;
   float curl=texture2D(tCl,layer*.39+uT*vec2(.00278,.00056)).b;
   float high=texture2D(tCl,layer*.098+vec2(.47,.39)-uT*.00075).r;
   float mask=low*.53+curl*.23+high*.24;
   vec3 light=mix(vec3(.53,.74,.96),vec3(.33,.49,.74),deep);
   vec3 dark=mix(vec3(.114,.245,.408),vec3(.032,.069,.174),deep);
   vec3 bank=mix(light,mix(light,dark,.41),smoothstep(.344,.372,mask));
   bank=mix(bank,mix(light,dark,.71),smoothstep(.425,.449,mask));
   bank=mix(bank,dark,smoothstep(.526,.563,mask));
   bank*=.84+.26*high;
   bank+=vec3(.32,.245,.124)*(1.-smoothstep(.0,.022,abs(mask-.349)))*(.45+.55*sd);
   // 雨云间透出的暖光与远山之间留一层青蓝色薄雾。
   float veil=(1.-smoothstep(.035,.34,h))*(1.-deep*.65);
   bank+=mix(vec3(.075,.12,.152),vec3(.36,.205,.094),sd*sd)*veil;
   bank*=mix(1.,.113,uNightK);
   bank=mix(uFogC,bank,smoothstep(.012,.136,h));
   c=mix(c,bank,(.69+.24*deep)*smoothstep(.04,.32,uRainSky));
 }`;

export const wetHeader=`
uniform float uRainGauge;
// 相同的整数格哈希在车轮物理里也使用，车轮只会在确有积水处溅起大水花。
float rainHash(vec2 key){
  vec2 q=mod(key,127.);float s=mod(dot(q,vec2(37.,73.))+q.x*q.y*3.,251.);
  return mod(s*(s+17.),251.)/251.;
}
float rainField(vec2 p){
  vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
  return mix(mix(rainHash(i),rainHash(i+vec2(1.,0.)),u.x),mix(rainHash(i+vec2(0.,1.)),rainHash(i+vec2(1.)),u.x),u.y);
}
float wetStone=1.;
float wetLens=0.;
float wetPool=0.;
vec3 wetLight=vec3(0.);
vec3 pavementMirror(vec3 P,float ring){
 vec3 sight=P-cameraPosition;
 float dist=length(sight);
 vec3 ray=sight/max(.001,dist);
 ray.y=abs(ray.y);
 vec2 uv=(P.xz-uRoofC)/uRoofS;
 float phase=sin(dot(P.xz,vec2(4.,16.))+sin(P.x*8.)+uWT*.26);
 vec2 shine=vec2(phase,cos(P.x*7.8+P.z*8.2+uWT*.61))*.004;
 vec3 day=vec3(.231,.352,.477);
 vec3 shade=vec3(.052,.079,.14);
 float dusk=1.-smoothstep(.24,.88,uWL);
 vec3 sky=mix(day,shade,dusk);
 vec3 lit=sky;
 vec2 stride=ray.xz/uRoofS;
 float footprint=0.,height=0.;
 float fresnel=pow(1.-clamp(ray.y,.0,1.),2.);
 if(uRoofOn>.5 && max(abs(uv.x),abs(uv.y))<.45){
   for(int j=1;j<=4;j++){
     float s=float(j)*4.;
     vec2 at=uv+stride*s+shine*(.38+ring);
     vec2 tc=at*vec2(1.,-1.)+.5;
     if(max(abs(at.x),abs(at.y))>=.498)break;
     float roof=texture2D(uRoof,tc).r;
     float elev=P.y+s*ray.y;
     float cover=smoothstep(.86,3.8,roof-elev);
     if(cover>.0){
       footprint=cover;
       height=s*ray.y;
       break;
     }
   }
 }
 float lamp=dot(wetLight,vec3(.68,.26,.06));
 float stripe=sin(dot(P.xz+ray.xz*6.,vec2(2.57,1.64))+phase*.52);
 float windows=(.47+.53*stripe)*(.35+.65*abs(sin(height*1.66)));
 vec3 city=mix(vec3(.034,.067,.15),vec3(.007,.013,.041),dusk);
 city+=vec3(.75,.34,.115)*windows*(.10+.62*dusk);
 lit=mix(lit,city,footprint);
 lit+=vec3(1.,.48,.12)*smoothstep(.05,.63,lamp)*(.32+dusk)*(.53+.29*phase+.18*stripe);
 return lit*(.68+.49*fresnel);
}
`;

export const wetReflection=P=>`
  if(wetLens>.001){
    float range=1.-smoothstep(18.,48.,length(${P}-cameraPosition));
    if(range>.01){
      vec3 glint=pavementMirror(${P},wRing);
      float edge=1.-abs(2.*wetPool-1.);
      outgoingLight=mix(outgoingLight,glint,wetLens*range*(.115+wetPool*.39));
      outgoingLight+=vec3(.083,.129,.185)*edge*range*.092*wetLens;
      outgoingLight+=vec3(.53,.755,.916)*wRing*(.23+.24*uWL);
    }
  }
`;

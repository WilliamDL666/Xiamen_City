// 重用主相机的 HDR 颜色与深度。只在水和受雨的铺装写覆盖率，保留画面外已有的天空和建筑轮廓反光。
export const tideShader=`
uniform vec4 tideView;
uniform vec4 tideSun;
uniform vec3 tideUp;
vec3 harbourReflection(vec3 col,vec2 at,float z,float mask){
  if(mask>.989||mask<.06||z>570.)return col;
  float ocean=1.-smoothstep(.24,.32,mask),wet=clamp((.942-mask)*1.74,0.,1.);
  if(ocean<.01&&tideView.w<.01)return col;
  vec3 sight=vec3((at*2.-1.)*tideView.xy,-1.);
  vec3 dir=normalize(sight);
  float incident=-dot(tideUp,dir);
  if(incident<.005)return col;
  vec3 ray=reflect(dir,tideUp);
  vec3 origin=sight*z;
  float ripple=sin(at.y*537.+tideView.z*2.21+sin(at.x*42.+at.y*66.+tideView.z)*2.9);
  float chop=sin(at.x*213.+at.y*72.+sin(at.y*478.+tideView.z*1.28)*1.37);
  vec2 offset=vec2(ripple*.63+chop*.37,sin(at.y*383.+chop+tideView.z*1.74))*(.00135+.0048*ocean);
  float strength=mix(.13+.57*wet,.46+.32*(1.-incident),ocean);
  float maxD=mix(59.,535.,ocean);
  float scale=clamp(z*.066,.18,14.);
  float last=0.;float limit=0.;
  // 反射射线沿可见深度寻找第一次交点，短距离细采样、远处指数增加步长。
  for(int j=0;j<13;j++){
    limit+=scale;scale*=1.48;
    vec3 q=origin+ray*limit;
    if(limit>maxD||q.z>-.09)break;
    vec2 st=.5-.5*q.xy/(q.z*tideView.xy)+offset;
    if(any(lessThan(st,vec2(.002)))||any(greaterThan(st,vec2(.998))))break;
    float sampleZ=lin(texture2D(tDep,st).r),delta=-q.z-sampleZ;
    if(delta>=0.&&sampleZ>z*.9){
      float lo=last,hi=limit;
      for(int k=0;k<3;k++){
        float d=(lo+hi)*.5;vec3 a=origin+ray*d;
        vec2 p=.5-.5*a.xy/(a.z*tideView.xy)+offset;
        float depth=lin(texture2D(tDep,p).r);
        if(-a.z>depth){hi=d;st=p;delta=-a.z-depth;}else lo=d;
      }
      vec2 border=min(st,1.-st);
      float fade=smoothstep(.003,.071,min(border.x,border.y))*(1.-smoothstep(.035,.14,delta/(.7+hi)));
      vec4 ref=texture2D(tCol,st);
      // 不再从另一片水面（或积水）取样，避免接缝和自反射。
      fade*=smoothstep(.88,.98,ref.a)*smoothstep(.008,.046,hi/max(z,.1));
      vec3 tint=mix(vec3(.82,.87,.99),vec3(.57,.83,.94),ocean);
      float shine=smoothstep(.19,1.1,max(ref.r,max(ref.g,ref.b)));
      float a=clamp(strength*fade*(.79+.57*shine),0.,.87);
      return mix(col,ref.rgb*tint+col*.22,a);
    }
    last=limit;
  }
  return col;
}
vec3 sunShafts(vec3 col,vec2 uv,float depth){
  if(tideSun.z<.005)return col;
  vec2 off=tideSun.xy-uv;
  float len=length(off*vec2(tideView.x/tideView.y,1.));
  if(len>.74)return col;
  float light=0.;
  for(int j=0;j<9;j++){
    vec2 pt=uv+off*(.057+.099*float(j));
    float sky=smoothstep(860.,4100.,lin(texture2D(tDep,pt).r));
    float source=dot(texture2D(tCol,pt).rgb,vec3(.46,.42,.12));
    light+=sky*smoothstep(.13,1.21,source);
  }
  float ang=atan(off.y,off.x+.00001);
  float veil=.68+.24*sin(ang*32.+tideView.z*.19)+.08*sin(ang*71.-tideView.z*.13);
  float beam=tideSun.z*light*.028*veil*(1.-smoothstep(.028,.71,len))*smoothstep(1.,23.,depth);
  return col+vec3(1.08,.58,.21)*beam;
}`;

export function tideLens(T,ctx,camera){
  const view=new T.Vector4(),up=new T.Vector3(),sun=new T.Vector4(),s=new T.Vector3();
  const uniforms={tideView:{value:view},tideUp:{value:up},tideSun:{value:sun}};
  function update(){
    camera.updateMatrixWorld();
    const sky=ctx.scenery?.uni;
    const t=Math.tan(camera.fov*Math.PI/360)/camera.zoom;
    view.set(t*camera.aspect,t,ctx.U.uTime.value,ctx.weather?.wet||0);
    up.set(0,1,0).transformDirection(camera.matrixWorldInverse);
    sun.z=0;
    if(!sky||ctx.U.uSand.value>.2||ctx.indoor?.state()?.on)return;
    s.copy(sky.uSun.value);
    const height=s.y;
    if(height<-.04||height>.4||ctx.U.uNight.value>.75)return;
    s.transformDirection(camera.matrixWorldInverse);
    if(s.z>-.45)return;
    const u=.5-s.x/(s.z*view.x*2),v=.5-s.y/(s.z*view.y*2);
    const visible=Math.min(1,Math.max(0,8*Math.min(u+.07,1.07-u,v+.07,1.07-v)));
    sun.set(u,v,visible*Math.min(1,(.4-height)*4)*(1-sky.uCover.value)*(1-sky.uRainSky.value),0);
  }
  return {uniforms,update};
}

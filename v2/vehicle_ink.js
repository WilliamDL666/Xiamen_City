// 车漆、水晶玻璃与车轮共用这一套色阶，车流沿用原有实例批次。
// ?oldfleet 仅还原这一轮外观与悬挂，?oldcarlook 仍可回到最初材质。
export const illustrated=!/(?:^|[?&])(?:oldfleet|oldcarlook)\b/.test(globalThis.location?.search||'');

// light = 刹车强度，转向流水灯的有符号相位，车漆变化量，公交车标记。
const touring=!new URLSearchParams(globalThis.location?.search||'').has('oldtouring');
export const ink=`
vec3 seasideCoat(vec3 base, vec3 paint, vec3 n, vec3 eye, vec3 coach, float part, float night, vec4 light) {
  vec3 ray=inverseTransformDirection(reflect(-eye,n),viewMatrix);
  float up=inverseTransformDirection(n,viewMatrix).y;
  float face=abs(dot(n,eye)),rim=1.-smoothstep(.025,.34,face);
  float h=ray.y;
  float u=ray.x*.81+ray.z*.54;
  float sky=smoothstep(-.105,.07,h);
  float dusk=clamp(night,0.,1.);
  vec3 ice=mix(vec3(.76,.93,1.),vec3(.21,.53,1.),dusk);
  vec3 peach=mix(vec3(1.,.80,.53),vec3(1.,.51,.21),dusk);
  // 天际线反射有三层，低楼、远楼和高处的斜向天光。
  float cell=floor((u+.00125*cameraPosition.x+.00164*cameraPosition.z)*22.);
  float roof=.07+.16*fract(cell*.3521)+.084*fract(cell*.731);
  float skyline=smoothstep(roof-.009,roof+.006,h);
  float edge=1.-smoothstep(.012,.028,abs(h-.064-.036*u));
  float band=1.-smoothstep(.021,.058,abs(h-.49-u*.25));
  float ribbon=1.-smoothstep(.005,.018,abs(h-.61-u*.25));
  float flare=1.-smoothstep(.04,.086,abs(u-.34+.26*h));
  float flash=band*.63+ribbon*.36+flare*.25;
  vec3 result=base;
  if(part<1.5){
    // 基色和改漆保持主导，暗面偏冷，亮面有暖边。侧面折角给车门划出腰线。
    vec3 coat=mix(paint,paint*paint,vec3(.24));
    vec3 tint=vec3(1.+light.z*.14,1.+light.z*.032,1.-light.z*.16);
    float waist=coach.y-.776+.042*coach.z+.014*coach.z*coach.z;
    float crease=(1.-smoothstep(.004,.016,abs(waist)))*smoothstep(.63,.81,abs(coach.x))*(1.-smoothstep(1.,1.83,abs(coach.z)));
    float low=1.-smoothstep(.23,.57,coach.y);
    float split=smoothstep(-.16,-.07,h);
    float value=.32+.28*split+.12*sky+.21*skyline+.18*smoothstep(-.12,.34,up);
    vec3 tintBase=coat*value*mix(1.,.48,dusk)*tint;
    vec3 sheen=ice*(.008+.045*skyline+.125*flash+.24*rim)+peach*(edge*.102+.042*flare);
    // 高光在肩线聚集，车门中段保留路面暗反射，深色车不压成一块黑。
    float shoulder=smoothstep(.03,.15,up)*(1.-smoothstep(.3,.63,up));
    float gloss=.43+.38*rim+.23*shoulder;
    vec3 outCol=mix(base,tintBase,.52)+sheen*gloss+coat*flash*.18;
    outCol+=ice*(.077*shoulder+.010)*(1.-.32*dusk);
    outCol+=peach*(.05+.06*dusk)*(1.-smoothstep(.01,.049,abs(h+.176)));
    outCol*=.92+.08*split;
    outCol=mix(outCol,outCol*vec3(.39,.48,.66),low*.88);
    outCol*=.85+.15*smoothstep(.0,.07,waist);
    outCol+=crease*(coat*.11+ice*.063);
${touring?`
    // 连续的大面高光与细窄白边，反射角随车身和镜头共同变化。
    float arc=h+.13*ray.z-.09*ray.x;
    float ribbonTop=smoothstep(.16,.48,arc)*(1.-smoothstep(.48,.75,arc));
    float silk=1.-smoothstep(.01,.056,abs(arc-.47));
    float broad=smoothstep(.12,.70,up);
    float belt=1.-smoothstep(.013,.069,abs(arc+.078));
    vec3 pearl=vec3(.84,.92,1.)*(.68+.32*skyline);
    float falloff=1.-.55*dusk;
    outCol*=.9+.075*broad+.055*skyline;
    outCol+=pearl*(ribbonTop*.143+silk*.13+rim*.065+belt*.066)*falloff;
    outCol+=ice*smoothstep(.64,.98,broad)*(.04+.10*rim)*falloff;
    // 转弯或经过沿街橱窗时，漆面映出长短不一的暖灯带。
    float faceLights=(1.-smoothstep(.013,.072,abs(h-.09)))*step(.54,fract(cell*.287));
    outCol+=peach*(.14*faceLights+.04*edge)*dusk;
`:''}
    // 厦门公交两侧用海浪带连接前后门。门所在的局部坐标不绘制。
    if(light.w>.5 && abs(coach.x)>1.09 && coach.y<1.20){
      float w=coach.y-.80-.09*sin(coach.z*1.17)-.038*sin(coach.z*2.);
      float line=1.-smoothstep(.047,.056,abs(w));
      outCol=mix(outCol,vec3(.024,.45,.59)*(.78-.31*dusk),line);
      outCol=mix(outCol,peach,1.-smoothstep(.010,.016,abs(w-.095)));
    }
    result=mix(outCol,vec3(.018,.034,.082),.52*(1.-smoothstep(.015,.075,face)));
  }else if(part<2.5){
    float cut=smoothstep(-.6,-.55,h)+smoothstep(.13,.19,h);
    result=base*.37+paint*(.09+.12*cut)+ice*(.043+.11*cut+.24*flash)+peach*edge*.21;
  }else if(part<3.5){
    vec3 sea=mix(vec3(.004,.009,.016),vec3(.011,.039,.062),sky);
    sea=mix(sea,vec3(.032,.078,.132),skyline)*mix(1.,.34,dusk);
    float tower=(sky-skyline)*(.62+.35*step(.45,fract(1.7*cell)));
    float dash=step(.57,fract(43.*h))*step(.4,fract(133.*u));
    vec3 lights=peach*tower*dash*dusk*.31;
    float slope=coach.x+.55*coach.z+coach.y*.83+.085*u;
    float shine=.064*(1.-smoothstep(.095,.11,abs(slope-2.05)))+.083*(1.-smoothstep(.022,.037,abs(slope-2.239)));
    float top=smoothstep(.83,1.45,coach.y);
    result=sea*(.72+.32*top)+base*.078+ice*(.093*rim+.15*flash+.043*edge+shine*.66)+lights;
  }else if(part<5.5){
    float side=light.y*coach.x;
    float phase=abs(light.y);
    float arc=smoothstep(.21,.55,abs(coach.x));
    float blink=step(.001,side)*arc*(1.-smoothstep(phase,phase+.11,abs(coach.x)*.68));
    vec3 col=part>4.5?vec3(.48,.003,.008)*(.56+.41*dusk+1.95*light.x):vec3(.59,.84,1.)*(.42+.92*dusk);
    float lens=.35+.65*smoothstep(.09,.21,abs(fract(abs(coach.x)*23.)-.5));
    result=mix(base*.56+col*lens,vec3(2.6,.49,.017),blink);
  }else if(part<7.5)result=base*.67+ice*(.016+.039*sky+.076*flash);
  else if(part<8.5){
    result=base*.30+vec3(.014,.016,.023)*(.25+.51*sky+.33*rim+.14*edge);
  }else if(part>9.5){
    float width=abs(coach.x);
    float strip=1.-smoothstep(.062,.11,abs(coach.y-.785));
    float lower=(1.-smoothstep(.02,.06,abs(coach.y-.18)))*smoothstep(.56,.70,width);
    float blade=strip+lower*.5;
    float cellGlow=.85+.15*smoothstep(.10,.25,abs(fract(width*27.)-.5));
    vec3 led=coach.z>0.?vec3(.48,.84,1.):vec3(1.,.023,.003);
    float blink=step(.001,light.y*coach.x)*smoothstep(.23,.46,width)*(1.-smoothstep(abs(light.y),abs(light.y)+.1,width*.68));
    led=mix(led,vec3(2.5,.39,.018),blink);
    result=base*.43+ice*.018+led*cellGlow*blade*(.91+1.27*dusk+light.x*step(coach.z,0.));
  }else{
  // 中控铝饰和座舱软包
  float st=step(.36,fract((coach.z+coach.x)*94.));
  float piping=1.-smoothstep(.002,.006,abs(fract(coach.y*9.)-.5));
    result=base*(.88+.065*st)+ice*(.018+.066*rim+.093*piping)+paint*.112;
  }
  return result;
}
`;

// 轮胎被车身遮挡的位置不能透光。车体底部共用一次生成的圆角落影。
const pads=new WeakMap();
export function shadowMaterial(T){
  if(pads.has(T))return pads.get(T);
  const canvas=document.createElement('canvas');canvas.width=96;canvas.height=128;
  const c=canvas.getContext('2d'),data=c.createImageData(96,128);
  for(let j=0;j<128;j++)for(let i=0;i<96;i++){
    const x=Math.abs((i-47.5)/47.5),z=Math.abs((j-63.5)/63.5);
    const r=Math.pow(x**5+z**5,.2),a=Math.max(0,Math.min(1,(1-r)*2.06));
    data.data[(j*96+i)*4+3]=Math.round(a*a*(3-2*a)*157);
  }
  c.putImageData(data,0,0);
  const tex=new T.CanvasTexture(canvas);
  const m=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  m.userData.noToy=true;pads.set(T,m);return m;
}
export function chassisShade(T,group,w,d){
  const shade=new T.Mesh(new T.PlaneGeometry(w*1.44,d*1.25).rotateX(-Math.PI/2),shadowMaterial(T));
  shade.position.y=.044;shade.name='底盘接地影';shade.renderOrder=-1;group.add(shade);return shade;
}

// 独立公交模型沿用原有车门和车内视野，只有玻璃朝外一面增加反射。
export function coachFinish(m,part,night){
  if(!illustrated||!part)return;
  const old=m.onBeforeCompile, key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'|公交海风'+part;
  m.onBeforeCompile=function(s,r){
    old.call(this,s,r);
    s.uniforms.uCoachNight=night;
    s.vertexShader='varying vec3 localBus;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localBus=position;');
    s.fragmentShader='uniform float uCoachNight;varying vec3 localBus;\n'+s.fragmentShader.replace('void main() {',ink+'\nvoid main() {').replace('#include <opaque_fragment>',`
      if(gl_FrontFacing){
        outgoingLight=seasideCoat(outgoingLight,diffuseColor.rgb,normal,normalize(vViewPosition),localBus,${part}.,uCoachNight,vec4(0.,0.,0.,1.));
        ${part===3?'diffuseColor.a=.64;':''}
      }
      #include <opaque_fragment>`);
  };
}

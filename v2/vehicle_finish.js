// 车漆沿车身法线采样风格化的天光带。仅作用在现有车身与灯具，不向全城添加光源或额外绘制。
const classic = new URLSearchParams(location.search).has('oldcarlook');
const profiles = new Map([
  ['c_body',1], ['c_body2',1], ['c_roof',1], ['c_chrome',2], ['c_rim',2],
  ['c_glass',3], ['c_headlight',4], ['c_taillight',5], ['c_lightbar',6], ['c_tailframe',6], ['c_black',6], ['c_trim',6], ['c_trim2',6],
  ['c_frame',6], ['c_grille',7], ['c_lamphouse',6]
]);
// 规定物理网格的灯罩局部轴，适配圆尾灯、分体式灯组和横贯式细灯带。
// 无需改变原模型的 UV，左右两侧按灯罩宽度各自分段。
function lensCoordinates(T,g) {
  if (g.getAttribute('aLens')) return;
  const pos=g.attributes.position;
  if(!g.boundingBox)g.computeBoundingBox();
  const {min,max}=g.boundingBox,both=min.x<-.015&&max.x>.015;
  let l=Infinity,r=-Infinity;
  for(let i=0;i<pos.count;i++){
    const a=both?Math.abs(pos.getX(i)):pos.getX(i);
    l=Math.min(l,a);r=Math.max(r,a);
  }
  const buf=new T.BufferAttribute(new Float32Array(pos.count*2),2);
  for(let i=0;i<pos.count;i++){
    const a=both?Math.abs(pos.getX(i)):pos.getX(i);
    buf.setXY(i,(a-l)/Math.max(.001,r-l),(pos.getY(i)-min.y)/Math.max(.001,max.y-min.y));
  }
  g.setAttribute('aLens',buf);
}

const COAT=`
  vec3 cEye=normalize(vViewPosition);
  vec3 cSky=inverseTransformDirection(reflect(-cEye,normal),viewMatrix);
  float cF=1.0-abs(dot(cEye,normal));cF*=cF;
  float cH=cSky.y;
  float cAbove=smoothstep(-.16,.66,cH);
  float cHaze=1.-smoothstep(.02,.145,abs(cH-.145));
  float cStripe=1.-smoothstep(.007,.077,abs(cH-.55-.15*cSky.x));
  float cEdge=(1.-smoothstep(.03,.16,abs(cSky.x+.52*cSky.z)))*cAbove;
  float cN=uCarNight;
  vec3 cCool=mix(vec3(.37,.57,.89),vec3(.087,.229,.553),cN);
  vec3 cWarm=mix(vec3(1.,.856,.57),vec3(.77,.444,.20),cN);
  vec3 cGlint=cCool*(.31*cAbove+.14*cF+.68*cStripe)+cWarm*(.24*cHaze+.46*cEdge);
  // 用游戏本身的天空纹理作低成本环境反射。路侧明暗带随车移动，不需要再渲染一遍场景。
  float ca=atan(cSky.x,cSky.z);
  float cu=.041-ca*.63661977+.083*sin(2.*ca+1.52)+uRoadTime*.00238;
  vec3 cloud=texture2D(uRoadSky,vec2(cu,clamp(cH*1.87+.04,0.,1.))).rgb;
  float band=smoothstep(-.09,.04,cH)*(1.-smoothstep(.21,.37,cH));
  vec2 line=(cSky.xz+.007*cameraPosition.xz)*17.;
  float skyLine=smoothstep(.0,.12,abs(fract(line.x*.32+line.y*.21)-.5));
  vec3 trim=mix(vec3(.04,.09,.13),vec3(.73,.82,.9),skyLine);
  vec3 env=mix(mix(cCool,cloud,.67)*(1.-cN*.73),trim*(1.-cN*.7),band);
  float sheen=pow(max(0.,dot(cSky,uCarSun)),96.);
  cGlint+=env*(.78*cAbove+.15*cF)+cWarm*(sheen*2.9+band*skyLine*cN*.42);
  if(uCarPart<1.5){
    // 直接取当前改装漆，避免换漆后残留旧色。夜间蓝调天空不盖掉原色。
    vec3 cTint=diffuseColor.rgb;
    outgoingLight=outgoingLight*mix(.91,.82,cN)
      + cTint*(.036+.276*cN+.089*cAbove)
      + (.05+.38*cF+.055*cN+.05*uCarWet)*cGlint
      + vec3(.014,.028,.054)*cN*(.37+cAbove);
    outgoingLight*=.79+.21*smoothstep(-.45,.12,cH);
  } else if(uCarPart<2.5){
    outgoingLight=outgoingLight*.86+cGlint*.43+vec3(.027,.051,.096)*cN;
  } else if(uCarPart<3.5){
    if(gl_FrontFacing) outgoingLight=outgoingLight*.69+cGlint*(.5+cF*.45)+vec3(.014,.043,.085)*cN;
  } else {
    float cBevel=.24+.35*cF+.3*cHaze;
    outgoingLight=outgoingLight*.62+cGlint*.099+vec3(.033,.051,.085)*cBevel;
    if(uCarPart>6.5) {
      float slats=smoothstep(.33,.47,abs(fract(vAutoXZ.y*31.)-.5));
      outgoingLight+=vec3(.055,.076,.095)*slats;
    }
  }
`;
const LAMP=`
  vec2 cUV=clamp(vLens,vec2(0.),vec2(1.));
  float cN=uCarNight;
  float cSpan=abs(2.*cUV.y-1.);
  float cMold=1.-smoothstep(.64,1.,cSpan);
  float cGuide=1.-smoothstep(.075,.242,abs(cUV.y-.64));
  float cFlutes=.48+.52*smoothstep(.03,.18,abs(fract(8.*cUV.x)-.5));
  float cLens=abs(dot(normalize(vViewPosition),normal));
  float cFace=.4+.6*cLens;
  if (uCarPart>4.5) {
    float signalGain=.19+.68*cN+1.01*uCarBrake+.46*uCarFlash;
    vec3 housing=vec3(.095,.002,.003)*(.66+.45*cMold);
    float cTrack=abs(cUV.y-.51-.19*cUV.x);
    float cLine=1.-smoothstep(.032,.095,cTrack);
    float cSplit=1.-smoothstep(.017,.056,abs(cUV.y-.3-.18*cUV.x));
    vec3 leds=vec3(1.,.012,.003)*(.012+.094*cMold+.64*cGuide+.33*cSplit)*cFlutes;
    outgoingLight=cFace*(housing+leds*signalGain)
      + vec3(.521,.128,.043)*cLine*(.21+cN*.55+uCarBrake*1.28);
  } else {
    outgoingLight=vec3(.21,.29,.37)*(.53+.32*cMold)
      + vec3(1.,.97,.849)*(.15+.67*cN+uCarFlash)*(.24+cGuide+.31*cMold)*cFace*cFlutes;
  }
`;

export function vehicleFinish(ctx) {
  const installed=new WeakSet();
  const state={uCarSun:{value:new ctx.THREE.Vector3(0,1,0)},uRoadSky:{value:null},uRoadTime:{value:0},uCarNight:ctx.U.uNight,uCarBrake:{value:0},uCarFlash:{value:0},uCarWet:{value:0}};
  function setup(m) {
    state.uCarBrake.value=state.uCarFlash.value=0;
    if(classic || !m)return;
    m.group.traverse(o=>{
      const mat=o.isMesh&&o.material;
      if(!mat?.isMeshStandardMaterial)return;
      const type=profiles.get(mat.name);if(!type)return;
      const lamp=type===4||type===5;
      if(lamp)lensCoordinates(ctx.THREE,o.geometry);
      if(installed.has(mat))return;
      installed.add(mat);
      const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey();
      mat.onBeforeCompile=function(s,r) {
        prev.call(this,s,r);
        Object.assign(s.uniforms,state,{uCarPart:{value:type}});
        if(!lamp)s.vertexShader='varying vec2 vAutoXZ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vAutoXZ=position.xy;');
        if(lamp)s.vertexShader='attribute vec2 aLens; varying vec2 vLens;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vLens=aLens;');
        s.fragmentShader='uniform sampler2D uRoadSky;uniform vec3 uCarSun;uniform float uRoadTime,uCarNight,uCarPart,uCarBrake,uCarFlash,uCarWet;\n'+
          (lamp?'varying vec2 vLens;\n':'varying vec2 vAutoXZ;\n')+
          s.fragmentShader.replace('#include <opaque_fragment>',(lamp?LAMP:COAT)+'\n#include <opaque_fragment>');
      };
      mat.customProgramCacheKey=()=>key+(lamp?'|车灯1':'|车漆1');
      mat.needsUpdate=true;
    });
  }
  function update(dt,on){
    if(classic)return;
    state.uCarBrake.value+=((on?1:0)-state.uCarBrake.value)*Math.min(1,dt*22);
    state.uCarWet.value=ctx.weather?.wet||0;
    if(ctx.look)state.uCarSun.value.copy(ctx.look.sunDir);
    state.uRoadSky.value=ctx.paintedSky?.value||null;
    state.uRoadTime.value=ctx.paintedWind?.value??ctx.U.uTime.value;
  }
  return {setup,update,flash:on=>state.uCarFlash.value=on?1:0};
}

// 道路车辆继续使用原来的实例化批次，复用 aLit 的负值区分车漆、玻璃与尾灯。
// 警示灯、公交文字、单车及工程车滚筒仍走原逻辑。
export function streetFinish(mat) {
  if(classic)return;
  const hook=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'|车流1';
  mat.onBeforeCompile=function(s,r) {
    hook.call(this,s,r);
    s.fragmentShader=s.fragmentShader.replace('vLit * uLit','max(0.0,vLit) * uLit')
      .replace('#include <opaque_fragment>',`
        if(vLit<-.5) {
          float cN=clamp((uLit-.2)/3.4,0.,1.);
          float cY=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix).y;
          float cSky=smoothstep(-.16,.74,cY);
          float cBand=1.-smoothstep(.018,.16,abs(cY-.28));
          if(vLit< -2.5)outgoingLight=vec3(.68,.019,.015)*(.39+.58*cN)+vec3(.09,.014,.009)*cBand;
          else if(vLit< -1.5)outgoingLight=outgoingLight*.78+vec3(.16,.338,.61)*(.52*cSky+.32*cBand)*mix(1.,.54,cN);
          else outgoingLight+=diffuseColor.rgb*(.033+.16*cN)+vec3(.08,.15,.26)*(.21*cSky+.28*cBand);
        }
        #include <opaque_fragment>
      `);
  };
}
export function streetPart(m) {
  if(classic)return 0;
  if(m.name==='c_taillight')return -3;
  if(m.userData.glass)return -2;
  return profiles.get(m.name)===1?-1:0;
}

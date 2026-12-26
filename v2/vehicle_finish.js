// 车漆沿车身法线采样风格化的天光带。仅作用在现有车身与灯具，不向全城添加光源或额外绘制。
import {illustrated,ink} from './vehicle_ink.js?v=1012';
const classic = new URLSearchParams(location.search).has('oldcarlook');
const profiles = new Map([
  ['c_body',1], ['c_body2',1], ['c_roof',1], ['c_chrome',2], ['c_rim',2],
  ['c_glass',3], ['c_headlight',4], ['c_taillight',5], ['c_lightbar',6], ['c_tailframe',6], ['c_black',6], ['c_trim',6], ['c_trim2',6],
  ['c_frame',6], ['c_grille',7], ['c_lamphouse',6]
]);
if(illustrated)for(const [n,k] of Object.entries({c_lightbar:10,c_tire:8,c_lens:4,c_wheelin:6,c_caliper:6,i_door:9,i_trim:9,i_seat:9,i_dash:9,i_seat2:9,i_metal:2}))profiles.set(n,k);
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

// 在门板扇动前记录车体坐标，花纹跟随车门，车身转向时也保持连续。
function bodyCoordinates(T,root,o){
  let g=o.geometry;
  if(g.getAttribute('aCoach'))return;
  const pos=g.attributes.position,mat=root.matrixWorld.clone().invert().multiply(o.matrixWorld);
  const a=new T.BufferAttribute(new Float32Array(pos.count*3),3),v=new T.Vector3();
  for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(mat);a.setXYZ(i,v.x,v.y,v.z)}
  g.setAttribute('aCoach',a);
}
const touring=!new URLSearchParams(location.search).has('oldtouring');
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
    if(uFinish.x>.5){
      vec3 sunset=mix(vec3(.091,.021,.45),vec3(.90,.028,.142),smoothstep(-1.84,.32,vCoach.z));
      sunset=mix(sunset,vec3(1.,.21,.018),smoothstep(-.26,1.46,vCoach.z));
      outgoingLight*=clamp((sunset+.018)/(cTint+.018),.03,3.);
      outgoingLight+=sunset*(.36+.18*cAbove);cTint=sunset;
    }
    if(uFinish.w>.5&&uRoof>.5){
      float weave=step(.5,fract((vCoach.z+vCoach.x)*47.));
      outgoingLight=vec3(.022,.030,.045)+(.033+.029*weave)*cGlint;cTint=vec3(.02);
    }
    if(uFinish.y>.5){
      float hip=abs(vCoach.y-.53+.12*vCoach.z+.065*sin(vCoach.z*3.));
      float lineDist=mix(abs(abs(vCoach.x)-.202),hip,step(.58,abs(vCoach.x)));
      float mark=max(1.-smoothstep(.044,.057,lineDist),1.-smoothstep(.007,.013,abs(lineDist-.085)));
      outgoingLight=mix(outgoingLight,vec3(1.,.89,.68)*(.54+.46*cAbove),mark*.92);
    }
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
    if(uCarPart>6.5 && uCarPart<7.5) {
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
    float signalGain=.51+1.2*cN+2.7*uCarBrake+.68*uCarFlash;
    vec3 housing=vec3(.095,.002,.003)*(.66+.45*cMold);
    float cTrack=abs(cUV.y-.51-.19*cUV.x);
    float cLine=1.-smoothstep(.032,.095,cTrack);
    float cSplit=1.-smoothstep(.017,.056,abs(cUV.y-.3-.18*cUV.x));
    vec3 leds=vec3(1.,.012,.003)*(.012+.094*cMold+.64*cGuide+.33*cSplit)*cFlutes;
    outgoingLight=cFace*(housing+leds*signalGain)
      + vec3(1.,.096,.024)*cLine*(.38+cN*1.35+uCarBrake*1.58);
    outgoingLight+=vec3(1.,.038,.013)*(.22+cN*.39+uCarBrake)*cMold;
  } else {
    outgoingLight=vec3(.21,.29,.37)*(.53+.32*cMold)
      + vec3(1.,.97,.849)*(.33+.95*cN+uCarFlash)*(.24+cGuide+.31*cMold)*cFace*cFlutes;
    float dl=1.-smoothstep(.046,.124,abs(cUV.y-.68-.12*cUV.x));
    float cells=step(.18,fract(4.*cUV.x-cUV.y*.35))*smoothstep(.09,.21,cUV.y)*(1.-smoothstep(.42,.53,cUV.y));
    if(uFinish.z>.5)outgoingLight=vec3(.042,.46,.91)+vec3(.52,2.4,3.4)*(.18+dl+cells)*(.91+cN+uCarFlash);
    else outgoingLight+=vec3(.69,.91,1.)*dl*(.54+cN);
  }
`;

// 玻璃外可见原有座舱的椅背。车内视角仍切到完整内饰，避免重复渲染。
const seatBatches=new WeakMap();
function seatInset(T,m){
  if(!m.interior||seatBatches.has(m))return;
  seatBatches.set(m,true);
  const points=[],normals=[],colors=[],inv=m.group.matrixWorld.clone().invert();
  m.interior.traverse(o=>{
    if(!o.isMesh||!/^i_(?:seat2?|head)$/.test(o.material.name))return;
    const g=o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld));
    const v=new T.Vector3(),color=o.material.color;
    for(let i=0;i<(g.index?.count||g.attributes.position.count);i++){
      const j=g.index?g.index.getX(i):i;
      v.fromBufferAttribute(g.attributes.position,j);points.push(v.x,v.y,v.z);
      v.fromBufferAttribute(g.attributes.normal,j);normals.push(v.x,v.y,v.z);
      colors.push(.038+.56*color.r,.046+.56*color.g,.076+.56*color.b);
    }
    g.dispose();
  });
  if(!points.length)return;
  const geo=new T.BufferGeometry();
  for(const [key,data]of [['position',points],['normal',normals],['color',colors]])geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
  const seat=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  seat.name='外景座椅';m.group.add(seat);m.exteriorSeats=seat;
}
// 各车型灯罩的上、下边沿按同一纵截面配对。门板受损时灯眉随灯罩变形。
function brow(g){
  const p=g.attributes.aCoach,levels=new Map();
  const key=i=>Math.round(500*p.getX(i))+','+Math.round(500*p.getZ(i));
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),k=key(i),a=levels.get(k);
    if(a){a[0]=Math.min(a[0],y);a[1]=Math.max(a[1],y);}
    else levels.set(k,[y,y]);
  }
  for(let i=0;i<p.count;i++){
    const [lo,hi]=levels.get(key(i));
    p.setY(i,hi-lo>.012?(p.getY(i)-lo)/(hi-lo):.5);
  }
}
export function vehicleFinish(ctx) {
  let root=null,phase=0,hold=0,side=0;
  const installed=new WeakSet();
  const state={uFlow:{value:0},uFinish:{value:new ctx.THREE.Vector4()},uCarSun:{value:new ctx.THREE.Vector3(0,1,0)},uRoadSky:{value:null},uRoadTime:{value:0},uCarNight:ctx.U.uNight,uCarBrake:{value:0},uCarFlash:{value:0},uCarWet:{value:0}};
  function setup(m) {
    state.uCarBrake.value=state.uCarFlash.value=0;
    root=m?.group;phase=hold=side=state.uFlow.value=0;
    if(classic || !m)return;
    root.updateWorldMatrix(true,true);
    if(illustrated)seatInset(ctx.THREE,m);
    m.group.traverse(o=>{
      const mat=o.isMesh&&o.material;
      if(!mat?.isMeshStandardMaterial)return;
      const type=profiles.get(mat.name);if(!type)return;
      const lamp=type===4||type===5,anchored=type===1||illustrated&&(type===3||type===10);
      const hub=illustrated&&(mat.name==='c_rim'||mat.name==='c_tire');
      const radius=hub?Math.max(.1,(o.geometry.boundingBox??(o.geometry.computeBoundingBox(),o.geometry.boundingBox)).max.y):0;
      if(lamp)lensCoordinates(ctx.THREE,o.geometry);
      if(anchored||illustrated&&lamp){
        const first=!o.geometry.attributes.aCoach;
        bodyCoordinates(ctx.THREE,root,o);
        if(first&&type===10)brow(o.geometry);
      }
      if(installed.has(mat))return;
      installed.add(mat);
      const prev=mat.onBeforeCompile,key=mat.customProgramCacheKey();
      mat.onBeforeCompile=function(s,r) {
        prev.call(this,s,r);
        Object.assign(s.uniforms,state,{uBicolour:{value:+!!m.bicolour},uHub:{value:radius},uCarPart:{value:type},uRoof:{value:+(mat.name==='c_roof')}});
        if(!lamp)s.vertexShader=(anchored?'attribute vec3 aCoach;':'')+'varying vec3 vCoach;varying vec2 vAutoXZ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vAutoXZ=position.xy;vCoach='+(anchored?'aCoach':'position')+';');
        if(lamp)s.vertexShader='attribute vec2 aLens; varying vec2 vLens;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vLens=aLens;');
        s.fragmentShader='uniform vec4 uFinish; uniform float uRoof; uniform sampler2D uRoadSky;uniform vec3 uCarSun;uniform float uRoadTime,uCarNight,uCarPart,uCarBrake,uCarFlash,uCarWet;\n'+
          (lamp?'varying vec2 vLens;\n':'varying vec3 vCoach;varying vec2 vAutoXZ;\n')+
          s.fragmentShader.replace('#include <opaque_fragment>',(lamp?LAMP:COAT)+'\n#include <opaque_fragment>');
        if(!illustrated)return;
        if(lamp)s.vertexShader='attribute vec3 aCoach; varying vec3 vCoach;\n'+s.vertexShader.replace('vLens=aLens;', 'vLens=aLens;vCoach=aCoach;');
        s.fragmentShader='uniform float uBicolour,uHub,uFlow;\n'+(lamp?'varying vec3 vCoach;\n':'')+s.fragmentShader.replace('void main() {',ink+'\nvoid main() {').replace('#include <opaque_fragment>',`
          // 长轴轿车的分色沿肩线穿过四扇门。车门打开、车辆转向时仍和原钣金对齐。
          vec3 finishPaint=diffuseColor.rgb;
          if(uBicolour>.5 && uCarPart==1. && uFinish.x<.5 && uFinish.y<.5 && uFinish.w<.5){
            float sill=vCoach.y-.933+.027*vCoach.z+.012*max(vCoach.z,0.)*max(vCoach.z,0.);
            float edge=max(.001,fwidth(sill));
            float upper=smoothstep(-edge,edge,sill);
            float pin=1.-smoothstep(.0025,.0025+edge,abs(sill+.014));
            vec3 silver=vec3(.52,.55,.59);
            float lightness=clamp((outgoingLight.g+.003)/(finishPaint.g+.003),.42,1.48);
            finishPaint=mix(finishPaint,silver,upper);
            outgoingLight=mix(outgoingLight,silver*lightness,upper);
            outgoingLight+=pin*vec3(.59,.49,.34);
          }
          vec3 colour=seasideCoat(outgoingLight,finishPaint,normal,normalize(vViewPosition),vCoach,uCarPart,uCarNight,vec4(uCarBrake,uFlow,0.,0.));
          if(uHub>.01){
            // 轮心局部坐标跟随滚动。抛光外圈、深色轴帽、拉丝轮胎边缘。
            float r=length(vCoach.yz)/uHub;
            if(uCarPart<2.5){
              float rim=1.-smoothstep(.012,.027,abs(r-.953));
              float line=1.-smoothstep(.009,.025,abs(r-.871));
              colour=colour*vec3(.78,.85,.93)+rim*vec3(.42,.48,.55);
              colour=mix(colour,vec3(.022,.037,.083),line*.86);
              colour=mix(vec3(.014,.032,.064),colour,smoothstep(.133,.161,r));
              colour+=vec3(.81,.57,.26)*(1.-smoothstep(.006,.022,abs(r-.122)));
              if(uHub<.217){
                float slot=abs(fract(atan(vCoach.z,vCoach.y+.00001)*1.909859)-.5);
                colour=mix(colour,vec3(.055,.079,.12),(1.-smoothstep(.04,.073,abs(r-.736)))*(1.-smoothstep(.17,.29,slot))*.81);
              }
            }else{
              float mould=1.-smoothstep(.004,.016,abs(r-.885));
              colour=colour*.71+vec3(.019,.024,.035)*mould;
            }
          }
          if(uCarPart==3.){
            if(gl_FrontFacing && opacity>.18){outgoingLight=colour;diffuseColor.a=max(.67,diffuseColor.a);}
${touring?`
            // 局部坐标生成固定在车窗上的雨珠，车外看得到透光点，驾驶时降低强度。
            if(uCarWet>.04){
              vec2 uv=vec2(vCoach.x+vCoach.z,vCoach.y*1.24)*55.;
              vec2 cell=floor(uv);
              float r=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
              vec2 delta=fract(uv)-.24-.53*vec2(r,fract(r*93.7));
              float sphere=length(delta);
              float radius=.08+.13*r;
              float rain=(1.-smoothstep(radius*.4,radius,sphere))*step(.61,r)
                *(1.-smoothstep(.18,.72,length(fwidth(uv))))*uCarWet;
              outgoingLight+=vec3(.43,.56,.63)*rain*(.5+.4*sign(delta.y));
              diffuseColor.a+=rain*(opacity>.18?.25:.045);
            }
`:''}
          }else if(uCarPart==1. && (uFinish.x>.5||uFinish.y>.5 || (uRoof>.5&&uFinish.w>.5))) outgoingLight=mix(outgoingLight,colour,.34);
          else outgoingLight=colour;
          #include <opaque_fragment>`);
      };
      mat.customProgramCacheKey=()=>key+(illustrated?'|海风':'')+(lamp?'|车灯2':anchored?'|车漆2':'|饰面2');
      mat.needsUpdate=true;
    });
  }
  function update(dt,on,steer=0){
    if(classic)return;
    if(Math.abs(steer)>.095){if(side!==Math.sign(steer))phase=0;side=Math.sign(steer);hold=.52;}
    else hold=Math.max(0,hold-dt);
    phase=(phase+dt*1.48)%1;
    state.uFlow.value=hold>0&&phase<.64?side*Math.min(1,phase*2.96):0;
    const k=root?.userData.kit;state.uFinish.value.set(+!!k?.gradient,+!!k?.stripe,+!!k?.ice,+!!k?.carbon);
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
  if(illustrated){
    mat.customProgramCacheKey=()=>key+'|海风车流';
    mat.onBeforeCompile=function(s,r){
      hook.call(this,s,r);
      s.vertexShader='varying vec3 vCar; varying vec4 vDrive;\n#ifdef USE_INSTANCING\n attribute vec4 aDrive;\n#endif\n'+s.vertexShader.replace('vLit = aLit;',`
        vLit=aLit; vCar=position;
        #ifdef USE_INSTANCING
          vDrive=aDrive;
        #else
          vDrive=vec4(0.);
        #endif
      `);
      s.fragmentShader='varying vec3 vCar; varying vec4 vDrive;\n'+s.fragmentShader
        .replace('vLit * uLit','max(0.,vLit) * uLit')
        .replace('void main() {',ink+'\nvoid main() {')
        .replace('#include <opaque_fragment>',`
          if(vLit<-.5)outgoingLight=seasideCoat(outgoingLight,diffuseColor.rgb,normal,normalize(vViewPosition),vCar,-vLit,clamp((uLit-.2)/3.4,0.,1.),vDrive);
          #include <opaque_fragment>`);
    };
    return;
  }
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
  if(illustrated)return -(profiles.get(m.name)||0);
  if(m.name==='c_taillight')return -3;
  if(m.userData.glass)return -2;
  return profiles.get(m.name)===1?-1:0;
}

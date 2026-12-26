import {summerFestival} from './summer_festival.js?v=1012';
import {cityGroves} from './anime_foliage.js?v=1012';
import {dressArcades} from './anime_arcades.js?v=1012';

// 在树本身的坐标中采样叶簇。两层叶片共用一张瓦片，无逐叶物体，镜头旋转时纹理跟随树冠。
function leafStamps(ctx) {
  const [c,g]=ctx.cv(512,512);
  g.fillStyle='#49320b';g.fillRect(0,0,512,512);
  let state=5321;
  function r() {state=(state*16807)%2147483647;return state/2147483647;}
  function petal(x,y,a,w,h,col) {
    g.fillStyle=col;
    for(let p=-1;p<=1;p++) {
      const u=x+p*512;
      if(u < -w || u>512+w) continue;
      for(let q=-1;q<=1;q++) {
        const v=y+q*512;
        if(v < -w || v>512+w) continue;
        g.beginPath();g.ellipse(u,v,w,h,a,0,Math.PI*2);g.fill();
      }
    }
  }
  for(let i=0;i<340;i++) {
    const x=r()*512,y=r()*512,s=8+r()*24;
    petal(x,y+.16*s,0,1.3*s,.94*s,'#351707');
    petal(x,y-.08*s,0,1.24*s,.89*s,'#603c09');
    for(let j=0;j<20;j++) {
      const t=r()*6.283, d=Math.sqrt(r())*s, size=2+r()*.26*s;
      const px=x+1.13*d*Math.cos(t), py=y+d*Math.sin(t)*.87;
      const val=.50+(y-py)/s*.33+(r()-.5)*.44;
      petal(px,py,t*.3-.85,size,size*.58,val>.77?'#f7f795':val>.58?'#c7c654':val>.42?'#909531':'#66541a');
    }
  }
  const tex=new ctx.THREE.CanvasTexture(c);
  tex.wrapS=tex.wrapT=ctx.THREE.RepeatWrapping;
  return tex;
}

// 晴空动画。建筑共享材质在这里登记一次，沿用城市原有的分块、实例和阴影。
// 只有第一次启用时才改编译钩子、请求贴图。切回 hd/像素/沙盘后权重归零。
import {setJianye} from './jianyelu.js?v=1012';
import {moonSky,afterDark} from './anime_night.js?v=1012';
const legacyNight=new URLSearchParams(location.search).has('oldnight');
const painters = new WeakMap();
function painter(scene) {
  if (!painters.has(scene)) painters.set(scene, {surfaces: new Map()});
  return painters.get(scene);
}
export function paintSurface(ctx, material, kind) {
  if (!material) return;
  const p = painter(ctx.scene);
  if (p.surfaces.has(material)) return;
  p.surfaces.set(material, kind);
  if (p.started) p.install(material, kind);
}
// 地形材质随分块反复创建和释放。它们只引用这个向量，避免由登记表持有整块地形。
export function paintLevel(ctx) {
  const p=painter(ctx.scene);
  return p.ink ||= {value:new ctx.THREE.Vector4()};
}
export function cityPaint(scene) {
  return painters.get(scene);
}

// 晴天和霞光共用一个纹理槽。范围外的天顶收成纯色，水平用镜像采样环绕，跨经线连续。
const skySample = `
uniform sampler2D tPaintSky;
uniform float uPaintTime;
#ifdef IS_SKY_DOME
uniform sampler2D tDawn;
#endif
vec3 paintSky(vec3 d, float h) {
  float az = atan(d.x,d.z);
  float v = clamp(h*2.48+.020,0.,1.);
  float u = .041-az*.63661977 + .083*sin(az*2.+1.52) + uPaintTime*.00238;
  vec3 cloud = texture2D(tPaintSky,vec2(u,v)).rgb;
  #ifdef IS_SKY_DOME
  if(uInk.z>.001) cloud=mix(cloud,texture2D(tDawn,vec2(u,v)).rgb,uInk.z);
  #endif
  vec3 zenith=mix(vec3(.006,.094,.51),vec3(.098,.049,.245),uInk.z);
  cloud=mix(cloud,zenith,smoothstep(.34,.54,h));
  float light=smoothstep(.38,.90,cloud.r);
  return cloud*mix(mix(vec3(.38,.58,.86),vec3(1.05,.85,.92),uInk.z),vec3(1.76,1.9,2.35),light);
}`;

// 保留乌云、低空雾带、闪电、星空和夜里的大屏。晴朗时跳过旧天空的多层噪声。
import {summerTrails} from './summer_ink.js?v=1012';
const clearSky = `
    // 远处积云随风移动，高层的卷云有独立速度，越接近地平线越细。
    vec3 psky=paintSky(d,h);
    vec2 drift=d.xz/max(.15,h+.17);
    float fine=texture2D(tCl,drift*vec2(.21,.55)+vec2(.0039,.0011)*uPaintTime).g;
    float veil=smoothstep(.585,.858,fine)*smoothstep(.06,.38,h)*.38;
    psky=mix(psky,uCloudC,veil);
    float gold=uInk.z;
    // 清晨海面到天顶是偏冷的浅蓝，低处留一层杏色透光。
    vec3 east=mix(vec3(1.26,.62,.28),vec3(.085,.35,.92),smoothstep(.01,.38,h));
    psky=mix(psky,east,uRise*.46*(1.-smoothstep(.65,1.2,psky.r)));
    float glint=pow(sd,11.)*.47+pow(sd,96.)*.76;
    psky+=vec3(1.,.49,.12)*glint*gold*uHalo;
    psky=mix(psky,psky*vec3(.54,.42,.77),gold*smoothstep(.21,.66,h)*.65);
    psky=mix(psky,psky*vec3(1.38,.70,.56)+vec3(.17,.025,0.),uFire*.48);
    psky+=uSunC*(.15*pow(sd,20.)+.39*pow(sd,260.)+3.18*smoothstep(.99946-gold*.0005,.99977-gold*.00047,sd)*smoothstep(-.003,.002,h))*uHalo;
    psky=mix(uFogC,psky,smoothstep(-.032,.007,h));
    ${summerTrails}
    c=mix(c,psky,uInk.y);
`;

// 三档明暗中留一部分原来的连续光照。用直射光和漫反射的比值判断遮阴，
// 白色墙与红瓦用相同的光照界线。逆光面偏蓝紫，向阳面偏暖，保留烘焙纹理。
const lightBands = `
    vec3 base=diffuseColor.rgb;
    vec3 N=normalize((vec4(normal,0.)*viewMatrix).xyz);
    vec3 V=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz);
    float sunlit=dot(reflectedLight.directDiffuse,vec3(.30,.57,.13))/(dot(base,vec3(.30,.57,.13))+.028);
    float direct=smoothstep(.038,.112,sunlit);
    float high=smoothstep(.33,.52,sunlit);
    float evening=uInk.z;
    vec3 cool=mix(vec3(.228,.31,.53),vec3(.223,.207,.402),evening);
    vec3 warm=mix(vec3(1.36,1.18,.98),vec3(3.15,1.63,.65),evening);
    vec3 paint=base*mix(cool,warm*(.84+.24*high),direct);
    paint+=vec3(.008,.013,.031)*(1.-direct)+totalEmissiveRadiance;
    paint+=base*max(0.,N.y)*vec3(.21,.19,.17);
    if(uSummerStyle>.5){
      // 手绘玻璃与墙的阴影保留固有色，朝阳墙面留一条淡金色轮廓光。
      paint+=vec3(.015,.031,.088)*(1.-direct)+base*vec3(.047,.039,.045);
      paint+=vec3(.30,.227,.104)*pow(1.-clamp(dot(N,V),0.,1.),5.)*direct;
    }
    vec3 ink=mix(outgoingLight,paint,uSummerStyle>.5?.695:.57);
    // 海面一侧的冷反光与斜向暖光，保留相邻立面之间的明暗差。
    float az=smoothstep(-.18,.68,dot(N.xz,vec2(-.41,-.912)));
    vec3 wash=mix(vec3(.57,.65,.92),vec3(1.21,1.17,1.16),az);
    ink*=mix(vec3(1.),wash,(1.-abs(N.y))*direct*(1.-evening)*.89);
`;
const panes = `
    vec3 R=reflect(-V,N);
    float pane=clamp(R.y*.75+.285,.025,.69);
    vec3 reflection=paintSky(R,pane*.52);
    vec3 tint=mix(vec3(.024,.063,.108),vec3(.047,.033,.132),evening);
    vec3 glass=tint+reflection*vec3(.215,.246,.234);
    glass+=vec3(.16,.20,.29)*smoothstep(.78,.96,1.-abs(dot(N,V)));
`;
const paintKinds = {
  wall: lightBands + panes + `
    float ht=clamp((vWY-vBH.x)/max(1.,vBH.y),0.,1.);
    // 有遮罩的窗户独立画天光、玻璃斜亮带和上沿投影。远处按屏幕足迹淡出小线条。
    vec2 p=vUv2*CELLS;
    float fade=1.-smoothstep(.06,.47,fwidth(p.y));
    vec2 a=fract(p);
    float refl=(1.-smoothstep(.027,.072,abs(a.x-.40*a.y-.26)))*fade;
    float shade=hi(floor(p),SD);
    glass*=.32+.31*a.y*fade+.38*shade;
    // 同行窗楣有窄阴影。拉帘的窗格与迎光窗格错开，远景退回大色块。
    float curtain=smoothstep(.61,.66,a.x)*step(.79,shade)*fade;
    glass=mix(glass,vec3(.46,.37,.29),curtain*.59);
    float frame=(1.-smoothstep(.014,.028,abs(a.x-.5)))*fade;
    glass=mix(glass,vec3(.37,.39,.43),frame*.54);
    glass=mix(glass,base,.119);
    glass+=vec3(.19,.22,.27)*refl;
    glass+=totalEmissiveRadiance*.59;
    ink*=mix(vec3(.72,.80,.96),vec3(1.1,1.065,1.),smoothstep(.03,.91,ht));
    ink*=1.-.18*gM.r*fade*smoothstep(.875,.97,a.y);
    float sill=(1.-smoothstep(.01,.045,abs(a.y-.09)))*fade;
    ink+=vec3(.106,.091,.08)*sill*gM.r;
    ink=mix(ink,glass,.974*gM.g);
  `,
  tower: lightBands + `
    // 曲面幕墙反射有意压缩角度，保留云的形状。顶端银亮，根部颜色更深。
    vec3 R=reflect(-V,N);
    float top=smoothstep(6.,295.,vTW.y);
    float angle=atan(R.x,R.z);
    // 以两座塔各自的中心偏移取样，避免相邻幕墙映出重叠的云团。
    float sideB=step(-640.,vTW.x);
    float cu=.228+.061*sideB+.024*sin(angle+.25)+.00078*(vTW.x+vTW.z+180.)+.00051*(vTW.y-128.)+uPaintTime*.00072;
    float cv=clamp(.091-.122*sideB+vTW.y*.00270+R.y*.19,.04,.92);
    vec3 cloud=texture2D(tPaintSky,vec2(cu,cv)).rgb;
    vec3 dark=mix(vec3(.003,.052,.121),vec3(.066,.046,.205),evening);
    vec3 stripe=vec3(.005,.032,.062)*smoothstep(.21,.84,abs(N.x));
    float shine=smoothstep(.70,.95,1.-abs(dot(N,V)));
    vec3 blue=dark+stripe+cloud*vec3(.62,.92,1.26)*(.091+.094*top+.195*smoothstep(.42,.92,cloud.r));
    blue+=vec3(.22,.41,.53)*shine;
    float gleam=smoothstep(.978,1.,dot(R.xz,vec2(.882,.471)));
    blue+=vec3(.22,.29,.325)*gleam;
    blue*=mix(.74,1.12,smoothstep(25.,266.,vTW.y));
    float rib=abs(fract(vTW.y/3.3)-.5),aa=fwidth(vTW.y/3.3);
    blue+=vec3(.37,.52,.67)*(1.-smoothstep(.012,.02+aa,rib))*(1.-smoothstep(.10,.35,aa))*.37;
    float grid=dot(vTW.xz,vec2(.7071,.7071))/3.9;
    float edge=abs(fract(grid)-.5);
    blue+=vec3(.032,.065,.104)*(1.-smoothstep(.01,.022+fwidth(grid),edge))*(1.-smoothstep(.12,.39,fwidth(grid)));
    ink=mix(outgoingLight,blue,.962);
  `,
  glass: lightBands + panes + `ink=mix(ink,glass+totalEmissiveRadiance,.69);`,
  terrace: lightBands + `
    // 以整座楼为单位分配瓦面与浅色防水层，不改变建筑的高度、轮廓与碰撞。
    vec2 tc=vMapUv*8.;
    float rib=fract(tc.x*2.74);
    float ribFade=1.-smoothstep(.24,.83,fwidth(tc.x)*2.74);
    float lap=fract(tc.y*3.08);
    float rows=1.-smoothstep(.15,.75,fwidth(tc.y)*3.08);
    float tiles=1.+(.17-.43*abs(rib-.3))*ribFade-.21*(1.-smoothstep(.06,.16,lap))*rows;
    vec3 clay=mix(vec3(.55,.069,.029),vec3(.887,.123,.039),vTerra);
    float tile=step(.571,vTerra);
    vec3 roofInk=mix(mix(vec3(.42,.415,.47),vec3(.99,.82,.68),vTerra*1.72),clay,tile);
    ink=mix(ink,roofInk*mix(cool,warm,direct)*tiles,.908);
  `,
  roof: lightBands + `
    ink*=vec3(1.045,1.005,1.02);
    ink=mix(ink,ink*vec3(1.17,.96,.86),smoothstep(.04,.29,base.r-base.b));
  `,
  block: lightBands + `
    // 简模用 vLit=1/3 表示窗户；门廊暖灯并不参与。
    float paneMask=1.-smoothstep(.012,.08,abs(vLit-.333333));
    ink=mix(ink,mix(vec3(.018,.062,.123),vec3(.054,.11,.187),N.z*.5+.5)+totalEmissiveRadiance,paneMask*.92);
  `,
  stone: lightBands,
  casement: lightBands + panes + `
    ink=mix(outgoingLight,glass*.68+totalEmissiveRadiance*.196,.94);
  `,
  shop: lightBands + `
    vec3 inside=base*vec3(2.45,1.58,.98)+vec3(.09,.038,.011);
    ink=mix(outgoingLight,inside,.29+.46*evening);
  `,
  pavement: lightBands + `
    // 骑楼的冷投影与低角度斜晖。采用街道本身的 UV，过路口时仍留出行车道。
    vec2 uvp=vMapUv;
    float t=uvp.y+uvp.x*1.42;
    float stripe=abs(fract(t*.56)-.5);
    float opening=smoothstep(.10,.118,stripe);
    float end=.46+.21*sin(floor(t*.56)*7.17);
    float hit=smoothstep(end,end+.018,uvp.x)*opening;
    vec2 fs=vec2(uvp.x*79.,uvp.y*19.);
    float speck=sin(fs.x+.7*sin(fs.y*2.))+sin(fs.y)+cos((fs.x+fs.y)*2.37);
    hit*=1.-.62*smoothstep(end,end+.039,uvp.x)*smoothstep(1.22,1.58,speck)*(1.-smoothstep(end+.02,end+.19,uvp.x));
    float line=1.-smoothstep(.004,.014,abs(fract(t*1.12)-.55));
    vec3 shade=base*vec3(.266,.272,.48)+vec3(.026,.021,.044);
    vec3 glow=base*vec3(2.15,1.04,.55);
    vec3 street=mix(shade,glow,clamp(hit-.4*line,.0,1.));
    ink=mix(ink,street,evening*.81);
    // 街面贴近脚底的柔影。实际太阳和楼体的阴影依旧由城市的阴影贴图提供。
    float shadeHero=groundShade(vLW-uPedestrian,1.);
    float shadePet=groundShade(vLW-uCompanion,.47);
    ink=mix(ink,ink*vec3(.31,.39,.67),max(shadeHero,shadePet));
  `,
  arcade: lightBands + `
    ink=mix(ink,paint,.26);
    ink+=vec3(.075,.023,.004)*evening*smoothstep(.20,.59,base.r);
    ink+=base*vec3(.102,.082,.061);
    #ifdef TOY_WIN
      #ifdef USE_MAP
      vec3 front=mix(vec3(.075,.26,.44),vec3(.22,.155,.26),evening);
      ink=mix(ink,front+totalEmissiveRadiance*.65,toyWinK*.7);
      #endif
    #endif
  `,
  canopy: lightBands + `
    vec3 stamp=leafColor();
    float stipple=stamp.r;
    float light=sunlit+.105*N.y+.35*(stipple-.503);
    float stepLeaf=smoothstep(.148,.207,light);
    vec3 jade=mix(vec3(.009,.078,.049),vec3(.071,.292,.046),stepLeaf);
    jade=mix(jade,vec3(.307,.542,.074),smoothstep(.373,.574,light+.05*N.y));
    jade*=.33+.93*stipple;
    jade+=vec3(.282,.321,.05)*smoothstep(.71,.96,stamp.g)*smoothstep(.26,.66,light);
    if(uSummerStyle>.5){
      vec3 lapis=mix(vec3(.012,.105,.129),vec3(.017,.316,.163),stepLeaf);
      lapis=mix(lapis,vec3(.38,.638,.103),smoothstep(.355,.446,light+.056*N.y));
      float tip=smoothstep(.672,.91,stamp.g)*smoothstep(.218,.57,light);
      lapis=lapis*(.56+.87*stipple)+vec3(.53,.479,.099)*tip;
      jade=mix(jade,lapis,.81);
    }
    #ifdef ISLAND_BLOSSOMS
      jade=inBloom(jade,stamp,smoothstep(-.33,.76,light),0.);
    #endif
    ink=mix(outgoingLight,jade*(.86+base.g*1.04),.94*smoothstep(.0,.035,base.g-base.r));
  `,
  water: `
    // 将短波亮脊画成留白。距离越远，碎光越细，在像素不足时淡出。
    vec3 ray=normalize(vW-cameraPosition);
    float height=clamp(-ray.y,0.,1.);
    float shallow=clamp(diffuseColor.g*3.8-.22,0.,1.);
    float span=length(vW-cameraPosition);
    vec2 q=vW.xz;
    float tide=wSmp(q*vec2(.52,1.07),297.,vec2(-.006,.009),.37).z;
    float swell=wSmp(q,371.,vec2(.004,.01),1.61).z;
    float band=smoothstep(.52,.59,.54*swell+.46*tide);
    vec3 blue=mix(vec3(.001,.118,.334),vec3(.004,.56,.59),shallow+.134*band+.08*tide);
    blue=mix(blue,vec3(.004,.225,.60),1.-smoothstep(.012,.083,height));
    // 亮点在世界空间中取样，沿波峰稍稍移动；相邻行错开，避免远处排成网格。
    vec2 q2=mat2(.76,-.65,.65,.76)*q/vec2(52.,17.);
    q2.x+=19.*wHs(vec2(floor(q2.y),8.));
    vec2 id=floor(q2);
    float rnd=wHs(id);
    vec2 local=fract(q2)-.5;
    float sparkle=smoothstep(.52,.82,rnd)*(.60+.40*sin(uTime*1.48+rnd*63.));
    float ridge=abs(local.y+.48*(rnd-.5)+.09*sin(local.x*7.+uTime*.87)+.04*cos(local.x*38.+rnd*55.));
    float glitter=(1.-smoothstep(.016,.082,ridge))*(1.-smoothstep(.1,.43,abs(local.x)))*sparkle;
    blue+=glitter*vec3(1.04,1.32,1.34)*(1.-smoothstep(1420.,3500.,span));
    vec3 ink=mix(outgoingLight,blue,(1.-wFoam)*(1.-wLand)*(1.-uLake)*(.932-.672*uInk.z));
    if(uSummerStyle>.5){
      // 海与湖保持不同水色，十字光点只出现在波纹上。
      vec3 wash=mix(vec3(.006,.23,.39),vec3(.006,.61,.554),.18+.62*band+.2*shallow);
      wash=mix(wash,vec3(1.6,.823,.33),.58*uInk.z);
      ink=mix(ink,wash,(1.-wFoam)*(1.-wLand)*(.092+.32*uLake));
      vec2 star=abs(local*vec2(2.63,1.));
      float light=1.-smoothstep(.057,.113,sqrt(star.x)+sqrt(star.y)*.75-.143);
      ink+=vec3(2.34,2.02,1.23)*light*smoothstep(.54,.89,sparkle)*(1.-wLand)*(1.-smoothstep(448.,880.,span));
    }
  `,
};

function extend(material, kind, u) {
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + ':ink:' + kind;
  material.onBeforeCompile = function(s, r) {
    before.call(this,s,r);
    Object.assign(s.uniforms,u);
    const sky = ['sky','tower','wall','glass','casement'].includes(kind);
    if (kind === 'pavement') {
      // vLW 来自中山路铺装的世界坐标，方向取自当天的太阳方位。
      s.fragmentShader=`
        uniform vec3 uPedestrian,uCompanion,uStreetSun;
        float groundShade(vec3 d,float size) {
          vec2 axis=normalize(uStreetSun.xz);
          float s=-dot(axis,d.xz)/size;
          float w=dot(vec2(axis.y,-axis.x),d.xz)/size;
          float reach=.24+2.4*uInk.z;
          vec2 q=vec2((s-reach*.46)/(reach*.57+.25),w/(.29+.077*uInk.z));
          float soft=1.-smoothstep(.50,1.18,dot(q,q));
          float foot=1.-smoothstep(.0,.265,dot(d.xz,d.xz)/size);
          return max(.86*foot,soft*(.44+.28*uInk.z))*(1.-smoothstep(.11,.4,abs(d.y)));
        }
      `+s.fragmentShader;
    }
    s.fragmentShader = (kind==='sky'?'#define IS_SKY_DOME\n':'') + 'uniform vec4 uInk;uniform float uSummerStyle;\n' + (sky ? skySample + '\n' : '') + s.fragmentShader;
    if (kind === 'terrace') {
      // 顶点色在同一栋楼的平屋面上相同，随机值不会随着相机移动。
      s.vertexShader='varying float vTerra;\n'+s.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vTerra=fract(dot(color.rgb,vec3(17.39,13.81,71.6)));
      `);
      s.fragmentShader='varying float vTerra;\n'+s.fragmentShader;
    }
    if (kind === 'canopy') {
      s.fragmentShader=`
      uniform sampler2D tBower;uniform float uRainLeaves;
      varying vec3 vLeafPos,vBranchNormal;
      vec3 leafColor() {
        vec3 weights=abs(normalize(vBranchNormal));
        weights*=weights;weights*=weights;
        weights/=max(dot(weights,vec3(1.)),.001);
        vec3 s=vLeafPos*.166;
        vec3 stamp=weights.x*texture2D(tBower,s.zy).rgb+
          weights.y*texture2D(tBower,s.xz+.39).rgb+weights.z*texture2D(tBower,s.xy+.63).rgb;
        return stamp;
      }
      `+s.fragmentShader;
      // 拉开远处树冠的层次，不改行人的视线、树干、碰撞和近景的投影。
      s.vertexShader='uniform vec4 uInk;uniform float uRainLeaves,uPaintTime;varying vec3 vLeafPos,vBranchNormal;\n'+s.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vLeafPos=position;vBranchNormal=normal;
      #ifdef USE_INSTANCING
        vLeafPos.xz+=fract(instanceMatrix[3].xz*.137)*5.;
        float distTree=length((modelMatrix*instanceMatrix[3]).xyz-cameraPosition);
        float crown=smoothstep(22.,166.,distTree)*smoothstep(2.95,4.55,position.y)*max(uInk.y,uInk.w*.87);
        float shape=fract(dot(instanceMatrix[3].xz,vec2(.178,.475)));
        float lobe=sin(2.6*position.x+shape)*sin(2.15*position.z);
        transformed.xz*=1.+(.37+.493*shape+.12*lobe)*crown;
        transformed.y+=lobe*.27*crown;
        if(uRainLeaves>.001){
          float gust=sin(uPaintTime*2.9+shape*14.)+.36*sin(uPaintTime*6.8+position.z);
          transformed.xz+=vec2(.14,.069)*gust*uRainLeaves*smoothstep(2.8,7.8,position.y);
        }
      #endif
      `);
    }
    if (kind === 'sky') {
      s.fragmentShader = s.fragmentShader
        .replace('step(.983,seed)', 'step(.983-uInk.w*.038,seed)')
        .replace('disk*nk);','disk*nk*mix(1.,smoothstep(.98,1.04,length(mp+vec2(.35,-.18))),uInk.w));')
        .replace('c=skyNight(d,c);','if(uInk.y < .9999 && uInk.w*(1.-smoothstep(.14,.72,max(uGrey,uCover))) < .9999){ c=skyNight(d,c);')
        .replace('gl_FragColor=vec4(c,1.);', ' } if(uInk.y>.0001){' + clearSky + '}' + moonSky + ' gl_FragColor=vec4(c,1.);');
    } else {
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
  if(uInk.y>.0001){
    ${paintKinds[kind]}
    outgoingLight=mix(outgoingLight,max(ink,vec3(0.)),uInk.y);
  }
  ${afterDark(kind)}
  ${kind==='canopy'?'outgoingLight=mix(outgoingLight,outgoingLight*vec3(.63,.83,.89)+vec3(.032,.061,.086)*smoothstep(.52,1.,normal.y),uRainLeaves);':''}
  #include <opaque_fragment>`);
    }
  };
  material.needsUpdate=true;
}

export function setupPaint(ctx,sky) {
  const {THREE:T,scene,U}=ctx;
  const p=painter(scene), tex=[];
  const u=p.uniforms={uSummerStyle:{value:0},uRainLeaves:ctx.scenery?.uni?.uRainSky||{value:0},uInk:paintLevel(ctx),uPaintTime:{value:0},tPaintSky:{value:null},tDawn:{value:null}};
  const hidden=new T.Vector3(0,-9999,0);
  u.uPedestrian={value:hidden};
  u.uCompanion={value:hidden};
  ctx.paintedSky=u.tPaintSky;
  ctx.paintedWind=u.uPaintTime;
  u.uStreetSun={value:ctx.look.sunDir};
  paintSurface(ctx,ctx.look.toySky.material,'sky');
  paintSurface(ctx,ctx.look.seaMat,'water');
  p.install=(m,kind)=>extend(m,kind,u);
  p.set=on=>{
    p.enabled=on;
    if(on && !p.started) {
      // 商场切口和步道会克隆塔楼材质，在这些操作结束之后拿最终网格。
      scene.traverse(o=>{
        const m=o.material;
        if (!o.isMesh || !m?.isMeshStandardMaterial || m.transparent || p.surfaces.has(m)) return;
        const n=m.name || '';
        if (/^tw_[ab]_glass/.test(o.name)) paintSurface(ctx,m,'tower');
        else if (/^qilou_body/.test(n)) paintSurface(ctx,m,'arcade');
        else if (/^(?:glass_(?:coast|mixc|gq|jz|fortune|cterm|hz|dy|tw)|(?:dj|lvfa|ccb|sail|mall|jg)(?:_pod|_ph)?_glass)/.test(n)) paintSurface(ctx,m,'glass');
        else if (/^roof_|^(?:lvfa|dj|ccb)_roof/.test(n)) paintSurface(ctx,m,'roof');
        else if (/^(?:dj_|ccb_podium_wall|cruise_wall|qilou_)/.test(n)) paintSurface(ctx,m,'stone');
      });
      if(!new URLSearchParams(location.search).has('oldarcade')) p.arcades=dressArcades(ctx);
      u.tBower={value:leafStamps(ctx)};
      p.groves=cityGroves(ctx,u.tBower);
      p.started=true;
      const loader=new T.TextureLoader();
      for (const [index,name] of ['summer','sunset'].entries()) {
        loader.load('../assets/textures/anime/'+name+'.webp?v=1012', t=>{
          t.colorSpace=T.SRGBColorSpace;
          t.wrapS=T.MirroredRepeatWrapping;
          tex[index]=t;
        },undefined,()=>console.warn('晴空动画贴图缺失，使用原有天空',name));
      }
      for (const [m,k] of p.surfaces) p.install(m,k);
    }
    p.update();
  };
  p.update=()=>{
    const night=U.uNight.value, warm=night>0 && night<1;
    const motion=ctx.solar,twilight=motion?.moon??(night>=1?1:0);
    const t=tex[0]||tex[1];
    u.tPaintSky.value=t||null;
    u.tDawn.value=tex[1]||t||null;
    u.uPaintTime.value=motion?.wind??U.uTime.value;
    const cloud=Math.max(sky.uCover.value,sky.uGrey.value);
    const active=p.enabled && !U.uSand.value ? 1 : 0;
    u.uSummerStyle.value=active&&ctx.summer?.active?1:0;
    const day=active && night<1 && t ? Math.min(1,Math.max(0,(.81-cloud)/.65)) : 0;
    const player=ctx.avatar?.mesh, pet=ctx.pets?._OUT?.c?.root;
    u.uPedestrian.value=player?.visible ? player.position : hidden;
    u.uCompanion.value=pet?.visible ? pet.position : hidden;
    ctx._jianyeOn=!!active && !legacyNight;
    setJianye(ctx,ctx._jianyeOn);
    p.groves?.(!!active,day);
    p.arcades?.(!!active,night);
    if(u.uSummerStyle.value&&!p.bells)p.bells=summerFestival(ctx);
    p.bells?.(u.uSummerStyle.value,night);
    const warmth=motion?.gold??(warm?Math.min(1,night/.45):0);
    u.uInk.value.set(active,day*(1-twilight),warmth*(1-twilight),
      active && !legacyNight && t ? twilight*(1-.28*cloud) : 0);
  };
}

// 复用原本的深度贴图和颜色输出。在同一道后处理里画近景轮廓，不开第二个场景通道。
export const inkGrade=`
vec3 inkGrade(vec3 d,float l,float z,float edge,vec4 phase) {
  float lit=phase.y, warm=phase.z, night=phase.w;
  float lev=floor(l*6.)+smoothstep(.29,.71,fract(l*6.));
  vec3 c=d*(1.+(.22+.21*lit)*(lev/6.-l)/max(l,.17));
  c=mix(vec3(l),c,1.11+lit*.096);
  float sky=step(far*.91,z);
  float dim=1.-smoothstep(.28,.71,l);
  vec3 shade=mix(vec3(-.035,-.008,.047),vec3(-.017,-.016,.083),warm);
  c+=lit*dim*shade*(.64+.36*smoothstep(.02,.25,l));
  c+=vec3(.050,.039,.014)*lit*smoothstep(.26,.69,l);
  c+=vec3(.017,.009,.002)*lit*(1.-sky);
  c=mix(c,(c-.5)*1.115+.48,lit);
  c+=lit*vec3(-.028,-.036,-.015)*smoothstep(.10,.45,d.b-d.r);
  c+=vec3(-.018,.008,.018)*lit*smoothstep(.04,.2,d.g-d.r);
  c+=vec3(.003,.017,.038)*lit*smoothstep(.65,.83,min(d.g,d.r))*sky;
  c=mix(c,vec3(.43,.72,.97),.112*lit*smoothstep(300.,2750.,z)*(1.-sky));
  c=mix(c,c*vec3(.35,.74,.91)+vec3(.0,.093,.16),.8*lit*(1.-warm)*smoothstep(2050.,7400.,z)*(1.-sky));
  // 低亮度保持冷蓝，强化琥珀色灯具。避免逐栋叠点光源。
  if(night>.001) {
    float fire=smoothstep(.096,.47,d.r-d.b);
    vec3 noon=c*vec3(.991,1.027,1.045)+dim*vec3(.018,.027,.055);
    noon+=vec3(.057,.023,-.011)*fire;
    c=mix(c,noon,night);
  }
  // 海滨色阶，树影偏青，白墙受光偏象牙。中远景空气色压低细碎窗洞的反差。
  float city=(1.-sky)*phase.x;
  float leaf=smoothstep(.025,.225,d.g-max(d.b,d.r)*.86);
  vec3 tint=vec3(-.019,.014,.036)*leaf+dim*vec3(.014,.028,.056)*(.74+.26*night);
  tint+=vec3(.031,.012,-.016)*smoothstep(.38,.77,l)*(1.-leaf)*(1.-night);
  c+=city*tint;
  c=mix(c,mix(vec3(.53,.73,.88),vec3(.19,.31,.51),night),.157*city*smoothstep(96.,1350.,z));
  vec3 pen=mix(vec3(.045,.10,.24),vec3(.142,.074,.21),warm);
  float weight=mix(.73,.24,smoothstep(34.,430.,z))*(1.-night*.47);
  c=mix(c,min(c,pen+.17*c),weight*edge);
  return clamp(c,0.,1.);
}`;

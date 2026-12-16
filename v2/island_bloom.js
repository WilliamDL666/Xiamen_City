// 与天气和节日日历共用游戏日期。树种随路段固定，读档、跨年、换远近模型都不重摇。
// 参考：厦门晚报 2025-02-19「早春花路」、海西晨报 2026-09-21「台湾栾树花开」。
export function flowerCalendar(minutes,date){
  const days=minutes/1440,whole=Math.floor(days);
  if(!date){
    const t=new Date(Date.UTC(2026,11,4)+whole*864e5);
    date={y:t.getUTCFullYear(),m:t.getUTCMonth()+1,d:t.getUTCDate()};
  }
  const length=new Date(Date.UTC(date.y,date.m,0)).getUTCDate();
  const month=date.m-1+(date.d-1+(days-whole))/length;
  const bell=(peak,width)=>{
    const t=Math.abs(month-peak),r=Math.min(1,Math.min(t,12-t)/width);
    return 1-r*r*(3-2*r);
  };
  // 紫花/黄花风铃木、凤凰木、台湾栾树、洋紫荆和异木棉。秋末栾果由金黄转橙红。
  return [Math.min(1,bell(2.18,2.45)*1.17),Math.min(1,bell(5.47,2.98)*1.14),
    Math.min(1,bell(8.91,1.83)*1.3),Math.min(1,bell(11.3,2.78)*1.14),bell(9.65,1.19)];
}

// 四条分枝按原位置和高度从树干长入冠内，近景合成同一批次。
export function crownForks(T,merge){
  const pieces=[];
  function limb(x,y,z,X,Y,Z,r0,r1,n){
    const dir=new T.Vector3(X-x,Y-y,Z-z);
    const g=new T.CylinderGeometry(r1,r0,dir.length(),n,1,true);
    g.deleteAttribute('uv');
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
    g.translate((x+X)*.5,(y+Y)*.5,(z+Z)*.5);
    pieces.push(g);
  }
  limb(0,0,0,.044,2.68,-.026,.302,.204,8);
  limb(.04,2.54,-.023,-.021,4.73,.073,.222,.102,6);
  for(const [x,z,k] of [[1.47,.25,2.6],[-1.46,.83,2.91],[.14,-1.27,2.81]]){
    limb(.01,k,0,x,4.07,z,.152,.068,5);
  }
  const g=merge(pieces);
  for(const p of pieces)p.dispose();
  return g;
}

export function flowerStreets(names){
  const streets=new Set(['莲前西路','莲前东路','金尚路','仙岳路','禾祥东路','湖滨西路','和宁路']);
  // 只在加载地图时生成约 30 米宽的路缘索引；不在帧循环中遍历道路。
  const grid=new Set(), key=(i,j)=>i*2048+j;
  for(const [name,p] of names||[]){
    if(!streets.has(name))continue;
    for(let k=1;k<p.length;k++){
      const [x,z]=p[k-1],u=p[k][0]-x,v=p[k][1]-z,n=Math.ceil(Math.hypot(u,v)/13);
      for(let i=0;i<n;i++){
        const a=Math.floor((x+i*u/n)/24),b=Math.floor((z+i*v/n)/24);
        for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)grid.add(key(a+dx,b+dz));
      }
    }
  }
  // 0 常绿，1 紫花，2 黄花，3 凤凰，4 栾树，5 粉紫。行道树按同一路段成组。
  return ([x,z,ty],seed)=>{
    if(ty!==1&&ty!==2)return 0;
    const cell=Math.imul(Math.floor(x/123),73856093)^Math.imul(Math.floor(z/126),19349663);
    const s=(((cell>>>4)^cell)>>>0)%100;
    const autumn=grid.has(key(Math.floor(x/24),Math.floor(z/24)));
    const campus=x>-428&&x<1170&&z>140&&z<1100;
    const park=(x<-2240&&z>-835)||(x>-780&&x<720&&z<-3140&&z>-4450);
    if(seed<.262||ty===2&&seed<.383)return 0;
    if(autumn&&seed>.45)return s>81?5:4;
    if(campus&&seed>.32&&seed<.51)return 5;
    if((campus||park)&&seed>.53)return 3;
    if(seed<.45)return seed<.337?5:0;
    return s<19?1:s<34?2:s<59?3:s<76?4:5;
  };
}

export function installFlowerStreets(ctx,materials){
  const species=flowerStreets(ctx.W.names);
  const T=ctx.THREE,phase={value:new T.Vector4()},fruit={value:0};
  let last;
  function tick(){
    const time=Math.floor(ctx.game?.clock?.()??720);
    if(last===time)return;
    last=time;
    const m=flowerCalendar(time,ctx.calendar?.date(Math.floor(time/1440)));
    phase.value.fromArray(m);fruit.value=m[4];
  }
  tick();
  (ctx.onFrame??=[]).push(tick);
  ctx.islandSeason={phase,fruit};
  for(const mat of materials){
    mat.defines={...mat.defines,ISLAND_BLOSSOMS:1};
    const prev=mat.onBeforeCompile, pkey=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>pkey+'|blooms';
    mat.onBeforeCompile=function(sh,r){
      prev.call(this,sh,r);
      sh.uniforms.uFlowerWeights=phase;
      sh.uniforms.uFruit=fruit;
      sh.vertexShader='varying vec4 vFlower; uniform vec4 uFlowerWeights; uniform float uFruit;\n'+sh.vertexShader.replace('#include <color_vertex>',`
        #include <color_vertex>
        vFlower=vec4(0.);
        #if defined(USE_INSTANCING_COLOR) && defined(USE_COLOR)
          // 将种类放在原有的实例颜色蓝分量高位；在光照和雾之前恢复原色。
          float species=floor(instanceColor.b*.5);
          vColor.b=color.b*(instanceColor.b-species*2.);
          if(species>.5) {
            if(species<1.5)vFlower=vec4(.90,.286,.80,uFlowerWeights.x);
            else if(species<2.5)vFlower=vec4(1.,.69,.049,uFlowerWeights.x);
            else if(species<3.5)vFlower=vec4(1.,.032,.017,uFlowerWeights.y);
            else if(species<4.5)vFlower=vec4(mix(vec3(.959,.63,.071),vec3(.986,.16,.051),uFruit),uFlowerWeights.z);
            else vFlower=vec4(1.,.229,.437,uFlowerWeights.w);
            vFlower.a*=smoothstep(3.09,5.73,position.y);
          }
        #endif`);
      // 凤凰木铺开成伞形树冠，枝下净空与树干沿用原模型。远近实例共用变形。
      sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        #if defined(USE_INSTANCING_COLOR) && defined(USE_COLOR)
          if(instanceColor.b>=6.&&instanceColor.b<8.){
            float crown=smoothstep(2.66,4.45,position.y);
            transformed.xz*=1.+crown*.264;
            transformed.y+=crown*(5.47-position.y)*.33;
          }
        #endif
      `);
      sh.fragmentShader=`
        varying vec4 vFlower;
        vec3 inBloom(vec3 canopy, vec3 imprint,float lum,float moon) {
          float bunch=imprint.r*.58+imprint.g*.42;
          float mask=smoothstep(.324,.573,bunch+.102*vFlower.a);
          vec3 tint=vFlower.rgb*(.64+.61*lum)*(.52+.91*imprint.r);
          tint+=vec3(.35,.231,.151)*smoothstep(.74,.91,imprint.g);
          // 凤凰花橘红的簇心、花梢金黄的反光，沿用树叶纹理。
          if(vFlower.g<.049&&vFlower.a>.02){
            tint=mix(vec3(.57,.016,.009),vec3(1.43,.101,.035),smoothstep(.28,.76,bunch))*(.68+.51*lum);
            tint+=vec3(.63,.44,.086)*smoothstep(.71,.88,imprint.g);
            mask=smoothstep(.316,.543,bunch+.091*vFlower.a);
          }
          tint*=mix(vec3(1.),vec3(.307,.337,.419),moon);
          return mix(canopy,tint,mask*vFlower.a);
        }
      `+sh.fragmentShader;
    };
  }
  return species;
}

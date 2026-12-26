import {airfieldSurface,airfieldMarkings} from './airport_paving.js?v=1012';
import {wings} from './airport_wings.js?v=1012';
// 厦门高崎飞行区。官方口径为 3400 米跑道、两条平行滑行道。
// https://www.xiamenairport.com.cn/gywm/gywm.aspx
// OSM 跑道中心线比公布长度多约 58 米，完整保留轴线两端铺面，白色门槛线之间用公布长度。
import {airportPlaza} from './airport_plaza.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
import {aprons,taxiways,hangars} from './airport_layout.js?v=1012';

export function makeAirfield(ctx,AR,y0,hub){
  const T=ctx.THREE,{O,n}=AR.frame,root=new T.Group(),RW={r0:-1700,r1:1700,w:45};
  root.position.set(O[0],y0,O[1]);root.rotation.y=Math.atan2(...n);
  root.name='高崎 · 05/23';ctx.scene.add(root);
  const layer=name=>fitout(T,root,'高崎 · '+name);
  const pad=layer('机坪'),road=layer('跑滑系统'),paint=layer('标线'),q=layer('指廊与机库'),glow=layer('助航灯');
  const {box:b,sign,tube,beam}=q,white='#f7f6e9',blue='#275987',glass='#4687a3',slate='#25445b',steel='#94afbe',yellow='#f7c555';
  const TX=184,LINK=-1549,DROP=[],PARKS=[],TOWER=[-403,539],blocks=[];
  function area(batch,y,x1,x2,z1,z2,color){
    batch.panel([[x1,y,z1],[x1,y,z2],[x2,y,z2],[x2,y,z1]],color);
  }
  function strip(batch,pts,width,y,col){
    let prev=null;
    for(let i=0;i<pts.length;i++){
      const [x,z]=pts[i],a=pts[i-1]||pts[i],d=pts[i+1]||pts[i],
        len=Math.hypot(d[0]-a[0],d[1]-a[1])||1,
        ox=(d[1]-a[1])*width/(2*len),oz=(d[0]-a[0])*width/(2*len);
      const line=[[x-ox,y,z+oz],[x+ox,y,z-oz]];
      if(prev)batch.panel([...prev,line[1],line[0]],col);
      prev=line;
    }
  }
  // 原始机坪多边形与滑行道折线。场内只铺飞行区路面，北岛陆地统一由地形负责。
  for(const ring of aprons){
    const outline=ring.slice(0,-1).map(([x,z])=>new T.Vector2(x,z));
    for(const tri of T.ShapeUtils.triangulateShape(outline,[])){
      pad.panel([...tri,tri[2]].map(i=>[outline[i].x,.021,outline[i].y]),'#a2a8ab');
    }
  }
  for(const [x1,x2,z1,z2] of [[-990,-150,413,488],[1289,1616,592,644],[-685,-390,484,584]]){
    area(pad,.022,x1,x2,z1,z2,'#a2a8ab');
  }
  for(const line of taxiways){
    strip(road,line,23,.037,'#606873');
    strip(paint,line,.43,.065,yellow);
  }
  area(pad,.028,-AR.length/2,AR.length/2,-30,30,'#9c9a94');
  area(road,.053,RW.r0,RW.r1,-22.5,22.5,'#434958');
  const mark=(x1,x2,z1,z2)=>area(paint,.071,x1,x2,z1,z2,white);
  for(let r=-1600;r<=1600;r+=50)mark(r-15,r+15,-.45,.45);
  for(const side of [-1,1]){
    const end=side*1700;
    mark(-1700,1700,side*21.5,side*22);
    for(let k=-6;k<=6;k++)if(k)mark(end-side*6,end-side*36,2.85*k-.92,2.85*k+.92);
    for(const s of [-1,1]){
      mark(end-side*278,end-side*331,s*6,s*12);
      for(const offset of [159,445,595,745])for(let j=0;j<(offset<450?3:offset<600?2:1);j++)
        mark(end-side*offset,end-side*(offset+23),s*(7+j*2.2),s*(8+j*2.2));
    }
    for(let k=-8;k<=8;k++)glow.box(end+side*2,.08,2.52*k,.58,.38,.58,side>0?'#ff705c':'#6ff6a3');
  }
  for(let r=-1680;r<=1680;r+=60){
    if(Math.abs(r)<1550)for(const z of [TX-13,TX+13])glow.box(r,.064,z,.48,.35,.48,'#48c9ff');
  }
  const base=(x1,x2,z1,z2,h)=>blocks.push([x1,x2,z1,z2,y0+h]);
  // 远端维修区沿真实机库外轮廓，向机坪的一侧开大门、补上天窗与檐带。
  for(const [a,bx,f,r] of hangars){
    const x=(a+bx)/2,z=(f+r)/2,w=bx-a,d=r-f,h=w>130?25:17;
    base(a,bx,f,r,h);
    b(x,0,z,w,h,d,'#cfd7dc');b(x,h-.32,z,w+2,.94,d+2,steel);
    b(x,h-3.78,z,w+1,2.15,d+.86,blue);
    b(x,.12,f-.25,w*.86,h*.7,.65,'#6591ac');
    for(let u=a+12;u<bx-5;u+=15){
      b(u,.13,f-.66,.7,h*.71,.9,white);
      b(u,h+.61,z,3,.42,d*.85,glass);
    }
  }
  function concourse(a,bx,f,r,h,lateral=false){
    const x=(a+bx)/2,z=(f+r)/2,w=bx-a,d=r-f;
    base(a,bx,f,r,h);
    b(x,0,z,w,h,d,glass);
    for(const y of [0,h*.45,h-.9])b(x,y,z,w+.78,.92,d+.78,white);
    b(x,h,z,w+1,.63,d+1,'#c6d6da');
    b(x,h+.6,z,w*.62,.56,d*.6,steel);
    if(lateral){
      for(let u=f+1;u<r;u+=7){
        b(x,.02,u,w+.45,h,.21,steel);b(x,h+.6,u,w+.75,.43,.28,white);
      }
    }else{
      for(let u=a+1;u<bx;u+=7){
        b(u,.02,z,.25,h,d+.46,steel);b(u,h+.6,z,.29,.44,d+.7,white);
      }
    }
  }
  const footprints=[];
  if(hub){
    // 步行区的碰撞由 airport_gaoqi 统一管理，地图仅取轮廓。
    for(const id of ['T3','T4']){
      const {dr,dn}=AR[id];
      for(const [a,e,f,r,h] of wings[id])footprints.push([a+dr,e+dr,f+dn,r+dn,h+y0]);
    }
    concourse(-208,-161,512,540,14);
    concourse(-695,-681,512,593,14,true);
    concourse(-497,-441,512,593,14,true);
    // 长指廊两侧地面支承的固定廊桥，五个可用机位另由 jetbridge 生成。
    function bridge(x,z,sx,sz){
      b(x,3,z,3+Math.abs(sx),3,3+Math.abs(sz),white);
      b(x,4,z,3.11+Math.abs(sx),1.14,3.11+Math.abs(sz),glass);
      tube(x+sx*.48,0,z+sz*.48,.69,3,steel,8);
      b(x+sx*.48,3,z+sz*.48,4.34,3.11,4.34,slate);
    }
    for(const x of [-930,-877,-815,-764,-708,-442,-386,-331,-271,-217,-168])bridge(x,468,0,-37);
    for(const z of [346,413,486,540,591])bridge(1195,z,-30,0);
    for(const z of [368,410,452,494,536,578,620])bridge(1282,z,35,0);
  }
  // 机位引导线，接平行滑行道。T4 指廊东侧走 T15 / T16 所在的机坪。
  for(const x of hub?[-615,-567,-519,1345,1393]:[-615,-567,-519]){
    const f=hub?(x>0?AR.T4.front:AR.T3.front):555;
    const z=f-13;
    strip(road,[[x,TX],[x,x>0?276:250]],23,.037,'#606873');
    strip(paint,[[x,TX],[x,z+3.6]],.37,.066,yellow);
    area(paint,.067,x-2,x+2,z+3.6,z+4.1,yellow);
    for(const k of [-1,1])mark(x+21*k-.08,x+21*k+.08,z-40,z+6);
    mark(x-21,x+21,z-40,z-39.84);
  }
  airfieldMarkings({ctx,root,area,paint,glow,q,taxiways,hub});
  // 塔台与风向袋。
  const [u,v]=TOWER;
  base(u-4,u+4,v-4,v+4,55);
  tube(u,0,v,4.2,43,white);tube(u,40,v,6.8,4,steel);
  tube(u,44,v,8.4,5,slate);tube(u,48.5,v,9.4,1.1,white);
  tube(u,49,v,3.8,2,steel);tube(u,51,v,.23,7,white);
  glow.tube(u,58,v,.35,.63,'#ff544e');
  tube(-1458,0,-64,.13,6,steel);
  for(let k=0;k<5;k++)beam(-1458+k*.81,5.9-k*.13,-64,-1457.19+k*.81,5.77-k*.13,-64,.64-.08*k,k%2?white:'#f35e3b');

  // 门前车流由城市路网运行。只补全场地一侧的停车带、候车站、盲道和地面标识。
  const point=(r,z,s=-1)=>{
    const [x,w]=AR.W(r,z);
    return {x,z:w,y:y0,yaw:Math.atan2(s*AR.frame.r[0],s*AR.frame.r[1])};
  };
  for(const [id,c,left,right,z] of [['T3',-567,-695,-441,593],['T4',1370,1196,1594,752]]){
    if(id==='T4'&&!hub)continue;
    area(pad,.039,left,right,z,z+8,'#d5d4c9');
    area(road,.066,left,right,z+8,z+15,'#626975');
    area(paint,.081,left,right,z+5.32,z+5.61,'#eaa555');
    for(const x of [c-34,c,c+34]){
      area(paint,.081,x-.15,x+.15,z+.42,z+5.34,'#eaa555');
      for(let i=-3;i<=3;i++)mark(x+i*.6-.18,x+i*.6+.18,z+8,z+12);
    }
    for(let x=left+4;x+7<right;x+=7.5){
      if([c,c-34,c+34].some(v=>Math.abs(x+3.4-v)<6))continue;
      mark(x,x+.14,z+8.1,z+11.5);mark(x+6.66,x+6.8,z+8.1,z+11.5);
      mark(x,x+6.8,z+8.1,z+8.25);
      const p=point(x+3.4,z+9.8);DROP.push(p);
      if(Math.abs(x-c)>71)PARKS.push(p);
    }
    for(let x=left+4;x<right;x+=6){
      if(Math.abs(x-c)<4||Math.abs(Math.abs(x-c)-34)<4)continue;
      ctx.addObs?.(...AR.W(x,z+7.61),.13,.97);
      tube(x,.04,z+7.61,.118,.91,steel,8);tube(x,.62,z+7.61,.122,.2,yellow,8);
    }
    const stop=c+18;
    for(const x of [stop-3.4,stop+3.4])tube(x,0,z+4,.109,3.1,steel,8);
    b(stop,2.92,z+4,7.64,.15,2.32,slate);
    sign(stop,2.01,z+4.2,6.56,.93,id+'  →  '+(id==='T3'?'T4':'T3')+'   免费摆渡车',blue,white,0,'TERMINAL  SHUTTLE');
    sign(stop,2.01,z+3.83,6.56,.93,id+'  →  '+(id==='T3'?'T4':'T3')+'   免费摆渡车',blue,white,Math.PI,'TERMINAL  SHUTTLE');
    q.bench(stop,0,z+4,5.4,0,blue);base(stop-3,stop+3,z+3.62,z+4.38,1);
    for(const s of [-1,1]){
      const x=c+s*48;
      tube(x,0,z+6.62,.12,5.24,steel,8);b(x,4.9,z+6.62,4.35,.2,.83,slate);
      glow.box(x,4.77,z+6.62,4.28,.18,.76,white);
      sign(x,3.1,z+6.83,5.52,.94,id+'   出发落客',blue,white,0,'DEPARTURES');
      sign(x,3.1,z+6.43,5.52,.94,id+'   出发落客',blue,white,Math.PI,'DEPARTURES');
    }
  }
  (ctx.blockers=ctx.blockers||[]).push((x,z,y)=>{
    if(x<2000||x>6100||z< -12800||z> -8800)return false;
    const [r,d]=AR.L(x,z);
    for(const [a,c,p,t,h] of blocks)if(r>a&&r<c&&d>p&&d<t&&y<h-.25)return true;
    return false;
  });
  // 低精度屋面一直可见，完整内装由各航站楼独立裁剪。波浪屋面沿出发层展开。
  if(hub)for(const [a,d,f,r,theme] of [[-681,-497,486,593,blue],[1316,1428,639,752,'#008aa2']]){
    const w=d-a,mid=(d+a)/2,len=r-38-f;
    b(mid,13.5,f+len/2,w,.45,len+1,'#abbecb');
    for(let x=a+3;x<d;x+=8)b(x,13.95,f+len/2,2,.23,len,glass);
    const top=x=>16.25+Math.sin(Math.PI*(x-a)/w)*2.4;
    for(let x=a;x<d;x+=8){
      const next=Math.min(d,x+8),y=top(x),h=top(next);
      for(const [lo,hi,col] of [[r-38,r-24,white],[r-24,r-18,glass],[r-18,r+2,white]])
        q.panel([[x,y,lo],[x,y,hi],[next,h,hi],[next,h,lo]],col);
      q.panel([[x,y,r+2],[x,15.3,r+2],[next,15.3,r+2],[next,h,r+2]],theme);
      q.panel([[x,y,r-38],[x,15.3,r-38],[next,15.3,r-38],[next,h,r-38]],steel);
      b(x,y,r-18,.17,.21,40,steel);
    }
    for(const x of [a,d])b(x,15.3,r-18,.25,1,40,white);
  }
  const layers=[pad,road,paint,q,glow];
  // 分层深度偏移，保证与海拔 2 米的连续地面以及远距离航拍不闪烁。
  for(const [i,k] of layers.entries()){
    const mat=k.flush().children[0].material;
    if(i<2)airfieldSurface(ctx,mat,i===0);
    if(i<3){mat.polygonOffset=true;mat.polygonOffsetFactor=-1;mat.polygonOffsetUnits=-2-i;}
  }
  const lighting=({night=0})=>{
    for(const k of [pad,road,paint,q])k.root.children[0].material.color.setRGB(1-night*.86,1-night*.81,1-night*.71);
  };
  (ctx.onTod=ctx.onTod||[]).push(lighting);
  lighting({night:ctx.U?.uNight?.value||0});
  // 大地图和驾驶小地图沿用同一套轮廓，避免在可行驶道路上混入滑行道。
  AR.chart={blocks:blocks.concat(footprints),aprons,taxiways,RW};
  if(hub)airportPlaza(ctx,AR,root,PARKS);
  return {RW,TX,LINK,DROP,PARKS,TOWER};
}

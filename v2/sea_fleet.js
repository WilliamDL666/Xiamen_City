// 海上世界 · 船艏朝局部 +Z，水线 y=0。泊位、购船和体验共享几何。
import {fitout} from './arcade_kit.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';
import {teak,hull,fittings,cabinObstacles} from './wuyuan_yacht.js?v=1012';
const white='#fff9ec',dark='#14334b',steel='#9ebcce',teal='#00a9ad',wood='#cb8953',gold='#ffb247',red='#ff5538';
const cache=new WeakMap();
const sides=[-1,1];

// 过龙骨、折角、水线、舷缘的连续放样，首部上扬。后艉封口。
function chine(k,x,L,W,H,paint,line){
  const rows=[[-.5,.77,1],[-.47,.92,1],[-.38,.99,1],[-.23,1,1],[0,1,1],[.14,.97,1.015],[.27,.86,1.042],[.38,.65,1.09],[.46,.35,1.15],[.5,.018,1.2]];
  const profile=[[0,-.42],[.72,-.08,dark],[.9,.34,paint,.65],[.94,.43,line],[1,.86,paint],[1.02,.92,dark],[.985,1,white],[.87,1,white],[.84,.91,white],[0,.91,wood]];
  for(const s of sides){
    let prev;
    for(const [z,w,h] of rows){
      const cur=profile.map(([u,y])=>[x+s*.5*W*w*u,y*H*h,L*z]);
      for(let i=1;i<profile.length;i++){
        const [,,c,f=1]=profile[i];
        if(prev)k.panel([prev[i-1],prev[i],cur[i],cur[i-1]],c,(s>0?1:.93)*f);
        else k.panel([cur[i-1],cur[i],[x,cur[i][1],L*z],[x,cur[i-1][1],L*z]],c,.75);
      }
      prev=cur;
    }
  }
}
function sport(k){
  const {beam,oval:o,box:b}=k;
  chine(k,0,3.2,1.22,.35,'#00599b','#88ef50');
  o(0,.47,.56,.53,.35,.83,teal,15);o(0,.58,.57,.39,.33,.63,dark,15);
  o(0,.51,-.59,.275,.186,.74,dark,14);o(0,.546,-.65,.267,.153,.68,'#454f69',14);
  o(0,.617,-.96,.224,.106,.335,'#90d947',12);b(0,.33,-1.41,.76,.046,.3,dark);
  beam(0,.65,.51,0,1.044,.12,.101,dark);beam(-.36,1.035,.12,.36,1.035,.12,.033,steel);
  b(0,.975,.12,.236,.152,.116,dark);b(0,1.01,.056,.161,.08,.012,'#88ffff');
  for(const s of sides){
    beam(s*.245,1.035,.12,s*.451,1.036,.03,.045,dark);
    beam(s*.239,.905,.43,s*.41,1.024,.47,.022,steel);
    o(s*.414,1.022,.47,.093,.05,.046,dark);o(s*.407,1.023,.44,.077,.033,.025,steel);
    o(s*.266,.656,1.045,.118,.045,.118,white);
    b(s*.369,.328,-.597,.218,.032,1.24,dark);
    for(let j=0;j<8;j++)b(s*.369,.36,-1.09+.13*j,.205,.016,.032,steel);
    beam(s*.48,.361,.12,s*.212,.515,1.41,.049,'#9dec41');
  }
}
function cat(T,g,k){
  const {beam,box:b,tube:t}=k;
  for(const s of sides){
    chine(k,s*.883,6,.53,.55,white,teal);
    beam(0,7.08,.64,s*.965,.56,-.48,.01,steel);
    beam(s*.89,.55,-2.66,s*.89,-.32,-3.01,.052,dark);
    b(s*.875,.565,-1.045,.392,.095,2.34,teal);
  }
  for(const z of [-2.46,.61,1.74])beam(-1,.563,z,1,.563,z,.056,steel);
  for(let j=0;j<16;j++)b(0,.555,-2.3+.239*j,1.446,.044,.226,j%2?'#334861':'#425775');
  b(0,.601,-1.86,1.7,.102,.42,white);t(0,.46,.64,.049,6.86,steel);
  beam(0,7.207,.64,0,.516,2.826,.012,steel);
  for(let i=0;i<7;i++){
    const v=i/7,w=(i+1)/7;
    const p=(u,a)=>[.18*Math.sin(a*Math.PI)*(1-u),.81+u*6.139,.746+(1-u)*1.93*a];
    for(let j=0;j<5;j++)k.panel([p(v,j/5),p(w,j/5),p(w,(j+1)/5),p(v,(j+1)/5)],i<2?teal:i===2?gold:white,.84+j*.052);
  }
  const cloth=kitchen(T);
  const p=(u,a)=>[(1-u)*2.985*a,2.307+u*4.817+.123*a,.441*Math.sin(a*Math.PI)*(1-u)];
  for(let i=0;i<12;i++)for(let j=0;j<10;j++){
    const v=i/12,w=(i+1)/12;
    cloth.panel([p(v,j/10),p(w,j/10),p(w,(j+1)/10),p(v,(j+1)/10)],i===0||j===0?dark:i===5||i===6?teal:i>8?gold:i===8?red:white,.85+.16*Math.sin(.334*j));
  }
  const sail=cloth.mesh(true);sail.name='sail';sail.position.z=.64;sail.rotation.y=Math.PI/2;g.add(sail);
}
function launch(T,g,k,rental){
  const {beam,box:b,oval:o,tube:t,sign}=k;
  chine(k,0,12,3.67,1.304,rental?teal:dark,rental?dark:gold);
  for(let i=-8;i<=8;i++)b(i*.166,1.19,-.743,.16,.023,9.36,i%2?wood:'#e1a574');
  for(const s of sides){
    for(let j=0;j<5;j++){
      const z=-3.9+1.251*j;
      b(s*1.33,1.21,z,.597,.304,1.215,dark);
      b(s*1.33,1.51,z,.596,.135,1.205,white);b(s*1.591,1.605,z,.132,.591,1.205,white);
      b(s*1.519,1.933,z,.017,.079,1.199,teal);
    }
    // 弧形扶手、防滑踏步、双舷外机
    for(let j=0;j<=8;j++){
      const z=-5+j*1.306,edge=u=>[s*(1.744-.122*Math.max(0,u-2)**2),1.88+Math.max(0,u-2)*.053,u];
      const [x,y]=edge(z);
      if(j)beam(...edge(z-1.306),...edge(z),.027,steel);
      beam(x,1.28,z,x,y,z,.022,steel);
    }
    o(.63*s,.708,-6.229,.389,.556,.356,dark,14);b(.63*s,.81,-6.552,.48,.083,.047,red);
    b(s*1.52,.807,-6.16,.52,.09,.95,wood);
  }
  b(.542,1.214,2.487,1.16,1.048,.664,white);b(.542,1.944,2.124,.941,.198,.09,dark);
  sign(.542,2.045,2.073,.68,.131,'LUJIANG    •    08',dark,'#bfeaff',Math.PI);
  const glass=kitchen(T);
  for(let j=-4;j<4;j++){
    const p=(i,h)=>[i*(.32-h*.039),1.974+h*.71,3.149-i*i*.025-h*.413];
    glass.panel([p(j,0),p(j,1),p(j+1,1),p(j+1,0)],'#6898b4');
    beam(...p(j,1),...p(j+1,1),.018,steel);
    if(j%4===0)beam(...p(j,0),...p(j,1),.021,steel);
  }
  const pane=glass.mesh(true);Object.assign(pane.material,{transparent:true,opacity:.36,depthWrite:false});g.add(pane);
  if(rental){
    for(const s of sides)beam(s*1.69,1.261,-1.51,s*1.084,3.298,-2.49,.098,white);
    beam(-1.084,3.298,-2.49,1.084,3.298,-2.49,.093,white);
    o(0,3.357,-2.49,.301,.131,.238,white);
  }else{
    // 暖灯挂在两列顶棚外侧，中央保持通透
    for(const s of sides){
      for(const z of [-4.616,-1.11,2.391])beam(s*1.721,1.23,z,s*1.593,3.225,z,.035,steel);
      for(let i=0;i<13;i++){
        const z=-4.54+i*.572,y=3.18-.201*Math.abs(Math.sin(i*Math.PI/6));
        if(i)beam(s*1.642,3.18-.201*Math.abs(Math.sin((i-1)*Math.PI/6)),z-.572,s*1.642,y,z,.012,dark);
        t(s*1.642,y-.13,z,.03,.138,gold);
        o(s*1.642,y-.146,z,.076,.112,.076,i%3?'#fff394':red,10);
      }
    }
    for(let i=-6;i<=6;i++)b(.265*i,3.213-.0035*i*i,-1.11,.268,.12,7.42,i%2?white:'#71b2c6');
  }
}

function yacht(T,g,k){
  const room=new T.Group(),fit=fittings(T,teak(T),true);
  room.name='海景套舱';room.add(hull(T,1,true),...fit.detail,fit.glass,fit.deck,fit.lamps);
  room.scale.set(.75,.84,.75);g.add(room);
  // 飞桥围栏、浅色软包和收边、雷达天线，艉部扶梯与救生圈
  const {beam,box:b,oval:o,sign}=k;
  for(const s of sides){
    for(const z of [-4.64,-3.44,-2.24,-1.04,.16,1.36])beam(s*1.568,3.914,z,s*1.56,4.532,z,.014,steel);
    beam(s*1.56,4.532,-4.65,s*1.56,4.532,1.36,.026,steel);
    beam(s*1.56,4.532,1.36,s*.99,4.246,2.41,.026,steel);
    beam(s*.98,4.239,2.41,s*.98,3.90,2.41,.027,steel);
    b(s*.567,3.929,1.713,1.091,.239,1.672,white);
    o(s*.567,4.179,1.216,.453,.111,.297,teal);
    o(s*.589,5.275,-2.71,.184,.078,.304,white);
    beam(s*1.266,.656,-7.855,s*1.266,1.725,-7.112,.035,steel);
  }
  for(let i=0;i<4;i++)b(1.292,.589+i*.265,-7.646+i*.197,.713,.074,.229,wood);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,p=t=>[-1.094+.307*Math.cos(t),1.195+.307*Math.sin(t),-7.22];
    beam(...p(a),...p(a+Math.PI/8),.065,i%4?red:white);
  }
  sign(0,1.29,-7.204,1.16,.21,'EGRET   •   53',dark,white,Math.PI);
}
function spray(T,kind){
  const k=kitchen(T),w={yacht:1.82,night:1.55,jet:.514,sail:1}[kind];
  for(const s of sides)for(let i=0;i<45;i++){
    const u=i/45,r=Math.sin(i*13.324+s);
    k.oval(s*(w+u*(1.35+w*.561)+r*u*.489),.045,-u*8,.081+.089*r*r,.035+.14*r*r*(1-u),.203,r>0?white:'#90fafc',6);
  }
  const m=k.mesh(true);m.name='艉浪';m.visible=false;
  Object.assign(m.material,{transparent:true,opacity:.77,depthWrite:false});return m;
}
export function fleetBoat(ctx,kind,rental=false,moored=false){
  const T=ctx.THREE;
  if(!cache.has(ctx))cache.set(ctx,new Map());
  const all=cache.get(ctx),id=kind==='night'&&rental?'speed':kind;
  if(!all.has(id)){
    const g=new T.Group(),k=fitout(T,g,'舷装');
    if(kind==='yacht')yacht(T,g,k);
    else if(kind==='jet')sport(k);
    else if(kind==='sail')cat(T,g,k);
    else launch(T,g,k,rental);
    k.flush();g.name=({yacht:'白鹭号',night:'鹭江夜游',jet:'逐浪',sail:'双体风帆',speed:'翡翠号'})[id];
    g.userData.salon=kind==='yacht';
    all.set(id,g);
  }
  const g=all.get(id).clone(true);
  if(!moored){
    if(!all.has(kind+'wake'))all.set(kind+'wake',spray(T,kind));
    g.add(all.get(kind+'wake').clone());g.userData.noFarCull=true;
  }
  return g;
}
export function swell(R,hud){
  const b=R.boat,m=R.wake??=b.getObjectByName('艉浪');
  if(m){
    m.visible=R.v>.61;
    if(m.visible){
      const f=Math.min(1,R.v/12);
      m.position.set(0,-R.bob,0);m.rotation.set(-b.rotation.x,0,-b.rotation.z,'ZXY');
      m.scale.set(1+.039*Math.cos(9*R.t),f+.443,(.117+f)*(1+.067*Math.sin(7*R.t)));
    }
  }
  if(b.userData.salon)hud.textContent+=R.view==='cabin'?' · WASD 走动 · E 回到船头':' · E 参观客舱';
}
export function cabinKey(e,R,keys){
  if(e.code!=='KeyE'||!R.boat.userData.salon)return false;
  e.preventDefault();e.stopImmediatePropagation();
  if(!e.repeat){
    for(const k in keys)keys[k]=false;
    R.view=R.view==='cabin'?'seat':'cabin';R.lastY=null;R.offY=R.offP=0;
    if(!R.path)R.v=0;
    R.lx=.323;R.lz=-6.95;
  }
  return true;
}
function roomFree(x,z){
  if(Math.abs(x)>2.365||z< -8.43||z>4.47||(z> -5.84&&Math.abs(x)>2.045))return false;
  return !cabinObstacles.some(([a,b,c,d])=>x>a-.07&&x<b+.07&&z>c-.07&&z<d+.07);
}
export function walkCabin(R,keys,p,dt){
  const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),
        r=(keys.KeyA||keys.ArrowLeft?1:0)-(keys.KeyD||keys.ArrowRight?1:0);
  const step=dt*2.28/Math.max(1,Math.hypot(f,r)),a=R.offY;
  const x=R.lx+step*(Math.sin(a)*f+Math.cos(a)*r),z=R.lz+step*(Math.cos(a)*f-Math.sin(a)*r);
  if(roomFree(x,R.lz))R.lx=x;
  if(roomFree(R.lx,z))R.lz=z;
  const b=R.boat,q=R.local??=b.position.clone();
  q.set(R.lx*.75,3.52*.84,R.lz*.75).applyQuaternion(b.quaternion).add(b.position);
  p.x=q.x;p.z=q.z;p.y=q.y-1.62;p.yaw=R.yaw+a;p.pitch=R.offP-.105;
  R.lastY=p.yaw;R.lastP=p.pitch;
}

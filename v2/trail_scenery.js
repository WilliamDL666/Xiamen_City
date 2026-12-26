// 山海步道专用造型。每个可见分块合批，近景换木板、细栏、花箱与导向灯。
// 索塔的主缆挂在实际桥面边缘，扶手和行走检测使用同一截面。
import {kitchen} from './retail_food.js?v=1012';
import {groves} from './trail_groves.js?v=1012';
const cream='#fff2d6',pearl='#e4ecea',steel='#5c8290',ink='#244558',wood='#ad6341',brass='#dc9853';
const stripe=['','#198db7','#16866d','#bb7b44'];
const tau=2*Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
const V=(p,w,h=0)=>[p.x+p.nx*w,p.y+h,p.z+p.nz*w];
const at=(a,b,t)=>({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t),nx:mix(a.nx,b.nx,t),nz:mix(a.nz,b.nz,t),w:mix(a.w,b.w,t)});
function beam(k,a,b,w,c){
  const [x,y,z]=a,[u,v,r]=b,L=Math.hypot(u-x,r-z)||1,dx=(r-z)/L*w,dz=(x-u)/L*w;
  k.panel([[x-dx,y,z-dz],[x+dx,y,z+dz],[u+dx,v,r+dz],[u-dx,v,r-dz]],c);
  k.panel([[x,y-w,z],[x,y+w,z],[u,v+w,r],[u,v-w,r]],c,.87);
}
function span(k,a,b,w,c){
  if(Math.abs(a[1]-b[1])<.5){beam(k,a,b,w,c);return;}
  if(b[1]<a[1])[a,b]=[b,a];
  k.turn(...a,[[w,0,c,.8],[w,b[1]-a[1],c,1,b[0]-a[0],b[2]-a[2]]],7);
}
function girder(k,a,b,h,v,c,lo=0,hi=1){
  const p=lo?at(a,b,lo):a,q=hi===1?b:at(a,b,hi);
  k.panel([V(p,-p.w,h),V(q,-q.w,h),V(q,q.w,v),V(p,p.w,v)],c);
}
function edge(k,a,b,side,x,y,h,c){
  k.panel([V(a,side*(a.w+x),y),V(b,side*(b.w+x),y),V(b,side*(b.w+x),y+h),V(a,side*(a.w+x),y+h)],c);
}
function support(ctx,k,p,near){
  const {x,y,z}=p,g=ctx.ground(x,z),h=y-g;
  if(h<.55||Math.hypot(x-4248,z-1851)<14||Math.hypot(x-3862,z-148)<14)return;
  const r=Math.min(.84,.23+h*.011),neck=Math.min(2.3,h*.26);
  k.turn(x,g-.48,z,[[r*1.3,0,steel],[r,.76,pearl,.7],[r*.78,h-neck,pearl],[r*.78,h+.14,steel]],near?9:5);
  if(!near)return;
  for(const d of [-1,1])span(k,V(p,0,-neck-.36),V(p,d*p.w*.77,-.3),.14,cream);
  k.box(x,y-.53,z,p.w*1.8,.22,.64,steel,-Math.atan2(p.nz,p.nx));
}
// 补植点避让建筑、道路、桥、湖与步道，直接并入原有远近桥面网格。
// 同一坐标决定树种、树高及分枝方向。两档共用树干、主冠与颜色，不因切档重新抽样。
const leaves=[
  ['#125453','#218064','#70b943'],['#18544b','#41914a','#9bce4f'],
  ['#164856','#146b61','#50aa62'],['#245950','#5a9b42','#c0d458'],
  ['#144958','#187657','#67b565'],['#2b6152','#468c54','#7dc758']
];
function grove(ctx,k,tile,near){
  const a=tile.grove;
  if(!a)return;
  for(let i=1;i<a.length;i+=2){
    const x=tile.x-64+a[i],z=tile.z-64+a[i+1],g=ctx.ground(x,z);
    if(g<.48||ctx.noTree?.(x,z,1.23)||ctx.blockedB?.(x,z,g+.35))continue;
    const s=Math.imul(x*17351+z*32779,0x9e3779b1)>>>0;
    const [dark,green,sun]=leaves[(s>>>8)%leaves.length],a0=(s&255)*tau/256;
    const bay=(x-4249)**2+(z-1851)**2<95**2;
    const r=2.21+((s>>>16)&31)*.072;
    const h=r*(bay?2.78:1.57)+1.1+((s>>>21)&15)*.272;
    const ox=.26*r*Math.cos(a0),oz=.26*r*Math.sin(a0),stem='#734432',bark='#4a3231';
    k.turn(x,g-.88,z,[[r*.096,0,bark],[r*.049,h+.86,stem,1,ox,oz]],near?5:3);
    k.turn(x+ox,g+h,z+oz,[[0,-.76*r,dark],[r,-.1*r,green,.84],[r*.73,.48*r,green,1.25],[0,.81*r,sun]],near?7:4,.95,.118);
    if(!near)continue;
    // 侧枝从主干的实际插值点长出，高低冠分别向光面和背光面展开。
    const stemY=1-1.27*r/(h+.88);
    for(let j=0;j<2;j++){
      const ang=a0+j*2.73,dx=.635*r*Math.cos(ang),dz=.635*r*Math.sin(ang);
      const v=g+h+(.23-j*.67)*r,col=j?dark:green;
      if(j)k.turn(x+ox*stemY,g+h-r*1.27,z+oz*stemY,
        [[.148,0,bark],[.082,r*.85,stem,1,dx+ox*(1-stemY),dz+oz*(1-stemY)]],3);
      k.turn(x+ox+dx,v,z+oz+dz,[[0,-r*.46,dark],[r*.553,0,col],[r*.401,.28*r,green,1.12],[0,r*.47,sun]],5,.951,.108);
    }
    if(s%3===1)k.turn(x,g+.16,z,[[r*.32,-.62,dark],[r*.53,.1,dark],[r*.33,.87,green],[0,1.29,sun]],5,.81,.15);
  }
}
// 托架从栏杆外侧伸出，花盆、叶丛、垂枝都在步道净空之外。
function planter(k,p,d,seed){
  const angle=-Math.atan2(p.nz,p.nx);
  const pt=(u,h,b)=>[p.x-p.nz*u+p.nx*d*(p.w+b),p.y+h,p.z+p.nx*u+p.nz*d*(p.w+b)];
  const box=(u,h,b,w,y,l,c)=>k.box(...pt(u,h,b),w,y,l,c,angle);
  box(0,.515,.226,.394,.29,1.69,'#0e5161');
  box(0,.756,.226,.427,.055,1.75,brass);
  for(const u of [-.57,.57]){
    box(u,.475,.201,.51,.061,.085,ink);
    box(u,.493,.014,.089,.433,.081,steel);
  }
  const dark=seed%7===1?'#dd424f':'#b62269',pink=seed%7===1?'#ff8a64':'#fc3986';
  for(let j=0;j<5;j++){
    const u=.337*(j-2),h=.968+.088*Math.sin(j*1.51+seed),b=.24+.049*Math.sin(j*5.3);
    k.turn(...pt(u,h-.1,b),[[0,-.18,'#155941'],[.277,.019,'#217051'],[.217,.16,'#4c9a45'],[0,.249,'#a1c548']],4);
    for(let n=0;n<4;n++){
      const a=(j*2+n)*2.4+seed,c=Math.cos(a),t=Math.sin(a),r=n===3 ? .086 : .148;
      const y=h+(n===3 ? .143 : .075+.05*c),v=u+r*t,w=b+r*c;
      k.turn(...pt(v,y,w),[[0,-.093,dark],[.135,0,n%2?dark:pink,1.26],[0,.107,n%2?pink:'#ffb1b2',1.11,.048*t,.055*c]],3);
    }
    if((j+seed)%3===0){
      k.turn(...pt(u,h,.41),[[0,-.52,'#28763d'],[.155,-.204,'#338550'],[0,.095,'#abc648']],4);
      for(let n=0;n<2;n++)k.turn(...pt(u+.076*Math.cos(n*4),h-.255+.144*n,.51),[[0,-.12,dark],[.126,0,pink],[0,.116,'#ff9494']],3);
    }
  }
}
function deck(ctx,tile,near){
  const T=ctx.THREE,k=kitchen(T),lit=near?kitchen(T):null;
  grove(ctx,k,tile,near);
  for(const s of tile.list){
    const {a,b,kind,l,open,i}=s;
    const tower=Math.hypot(a.x-3862,a.z-148)<15;
    const loop=s.line===12;
    const approach=s.line===1&&(a.x+263)**2+(a.z+5527)**2<98**2||
        s.line===9&&(a.x-3862)**2+(a.z-148)**2<82**2||
        s.line===0&&(a.x+1600)**2+(a.z+4506)**2<68**2;
    const outside=loop?Math.sign((a.x-4249)*a.nx+(a.z-1851)*a.nz):Math.sign((a.x-3862)*a.nx+(a.z-148)*a.nz);
    const rail=tower?'#d6934c':pearl;
    if(a.pier)support(ctx,k,a,near);
    if(a.hub)k.tube(a.x,a.y-.38,a.z,a.w+.04,.37,'#cb926d',12);
    if(!near)girder(k,a,b,0,0,'#d6ae85');
    if(near){
      const n=Math.ceil(l/.49);
      // 横坡和转弯处的四角非共面。板与缝按同一条横截线拼接，避免整块深色底板穿过木板。
      for(let j=0;j<n;j++){
        const seam=(j+.973)/n;
        girder(k,a,b,0,0,['#d69a67','#deaa73','#dca06a','#d39b68','#e6ad77'][(i+j)%5],j/n,seam);
        girder(k,a,b,0,0,'#975838',seam,(j+1)/n);
      }
      girder(k,a,b,-.34,-.34,steel);
    }
    for(const d of [-1,1]){
      edge(k,a,b,d,0,-.36,.37,rail);
      if(!near){if(!open)edge(k,a,b,d,0,.92,.15,cream);continue;}
      edge(k,a,b,d,.006,-.23,.073,stripe[kind]);
      if(open)continue;
      const w=d*a.w,v=d*b.w;
      const n=Math.max(1,Math.ceil(l/1.81));
      for(let j=0;j<n;j++){
        const p=at(a,b,j/n);
        k.box(...V(p,d*(p.w-.025),0),.065,1.09,.059,rail);
      }
      for(const h of [.18,.43,.68,.9])edge(k,a,b,d,-.02,h,.029,tower?brass:steel);
      edge(k,a,b,d,0,.995,.115,rail);
      edge(lit,a,b,d,-.044,.97,.03,'#ffdc8c');
      k.panel([V(a,w-.063,1.108),V(a,w+.063,1.108),V(b,v+.063,1.108),V(b,v-.063,1.108)],tower?brass:wood);
      k.panel([V(a,w,.018),V(a,w-d*.11,.018),V(b,v-d*.11,.018),V(b,v,.018)],stripe[kind]);
      // 观景环只在外侧挂花，主线在休息点与塔桥附近交错加密，岔路不种。
      const flower=loop?d===outside:tower?d===outside&&i%4===1:
        (approach||a.w>1.95)?i%4===(d>0?1:3):i%12===(d>0?1:7);
      if(flower&&l>1.92)planter(k,at(a,b,.5),d,i);
      if(!tower&&l>1.75&&i%10===2&&d===1){
        k.box(...V(a,w+.03,-.17),.27,.21,.196,steel,-Math.atan2(a.nz,a.nx));
        k.tube(...V(a,w+.08,0),.055,2.28,ink,6);
        k.tube(...V(a,w+.08,2.23),.125,.085,brass,6);
        lit.tube(...V(a,w+.08,2.31),.118,.3,'#ffe29b',8);
        k.turn(...V(a,w+.08,2.61),[[.164,0,ink],[.052,.09,steel],[0,.092,ink]],7);
      }
    }
  }
  return group(T,k,lit);
}
function group(T,k,lit){
  const g=new T.Group();g.name='山海步道';
  const m=k.mesh(true);g.add(m);g.userData.color=m.material.color;
  if(lit){
    const b=lit.mesh(true);
    if(b.geometry.index.count)g.add(b);else{b.geometry.dispose();b.material.dispose();}
  }
  return g;
}
function landmark(ctx,chains,code){
  const T=ctx.THREE,k=kitchen(T),lit=kitchen(T),{turn,tube}=k;
  if(code==='pangui'){
    // 白色中置斜桅，十余组放射索落在环桥内缘，塔尖朝海。
    const x=4248.9,z=1851.45,y=chains[12].pts[0].y,base=ctx.ground(x,z),h=y-base;
    tube(x,base-.55,z,2.14,2.24,steel,16);
    turn(x,base,z,[[1.43,1,ink],[1.12,h*.63,cream],[1.02,h,pearl],[.69,h+9,cream,1,1,3],[.36,h+19,pearl,1,2,7],[.09,h+27,cream,1,2.5,10]],12);
    for(const p of chains[12].pts.slice(1)){
      const d=Math.hypot(p.x-x,p.z-z),u=(p.x-x)/d,v=(p.z-z)/d;
      const anchor=[p.x-1.38*u,y-.09,p.z-1.38*v];
      span(k,[x+1.86,y+17.2,z+6.33],anchor,.037,cream);
      span(k,[x,y-5.4,z],anchor,.13,pearl);
      lit.oval(...anchor,.075,.074,.075,'#ffda86',5);
    }
    lit.oval(x+2.5,y+27.1,z+10,.16,.2,.16,'#ff9063');
  }else if(code==='wanghu'){
    const x=3862.1,z=148.4,base=ctx.ground(x,z);
    const points=chains[9].pts.filter(p=>Math.hypot(p.x-x,p.z-z)<11.54);
    const top=Math.max(...points.map(p=>p.y));
    tube(x,base-.75,z,2.24,top-base+3.52,steel,20);
    for(let j=0;j<16;j++){
      const a=j*tau/16,u=Math.cos(a),v=Math.sin(a);
      tube(x+2.22*u,base,z+2.22*v,.09,top-base+2.83,cream,5);
      for(let q=j;q<points.length;q+=32){
        const p=points[q],d=Math.hypot(p.x-x,p.z-z),r=(d+1.1)/d;
        span(k,[x,p.y-3.6,z],[x+(p.x-x)*r,p.y-.37,z+(p.z-z)*r],.133,pearl);
      }
    }
    turn(x,top+2.73,z,[[2.45,0,ink],[3.16,.15,cream],[2.13,.42,brass],[0,.52,cream]],24);
    lit.tube(x,top+2.54,z,2.38,.18,'#ffda87',24);
    for(let j=1;j<points.length;j++){
      const p=points[j-1],b=points[j];
      edge(k,p,b,1,0,-.71,.41,brass);
      edge(k,p,b,-1,0,-.71,.41,brass);
    }
  }else if(code==='heme'){
    const points=chains[1].pts;
    const mid=points.find(p=>Math.hypot(p.x+263.3,p.z+5527.1)<1);
    if(mid){
      const anchor=V(mid,3.9,0),g=ctx.ground(anchor[0],anchor[2]);
      tube(anchor[0],g-.45,anchor[2],1.29,mid.y-g+.25,steel,10);
      for(const d of [-1,1]){
        const top=V(mid,5.6,31);top[0]-=mid.nz*13*d;top[2]+=mid.nx*13*d;
        span(k,V(mid,3.9,-5),top,1.06,pearl);
        lit.oval(...top,.38,.25,.38,'#ffd082');
        for(const p of points)if((p.d-mid.d)*d>15&&(p.d-mid.d)*d<81){
          span(k,top,V(p,p.w,-.13),.053,cream);
        }
      }
    }
  }else if(code==='dongdu'){
    // 东渡码头一侧的回旋楼梯井，保留坡道内净空。
    const x=-1600,z=-4506,g=ctx.ground(x,z);
    tube(x,g-.45,z,3,33,steel,12);
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      tube(x+3*Math.cos(a),g,z+3*Math.sin(a),.155,32.8,pearl,6);
    }
    for(const p of chains[0].pts)if(Math.hypot(p.x-x,p.z-z)<13)span(k,[x,p.y-3,z],[p.x,p.y-.36,p.z],.149,pearl);
    turn(x,g+32.6,z,[[3.47,0,cream],[3.25,.32,brass],[0,1,cream]],14);
    lit.tube(x,g+32.4,z,3.22,.17,'#ffdc91',12);
  }
  return group(T,k,lit);
}
function station(ctx,s){
  const T=ctx.THREE,k=kitchen(T),lit=kitchen(T),p=s.p;
  const angle=-Math.atan2(p.nz,p.nx);
  const side=s.code==='pangui'?-1:1;
  const mount=side*(p.w+.28);
  k.box(...V(p,side*(p.w+.08),-.19),.674,.196,.506,steel,angle);
  k.box(...V(p,mount,.007),.19,.179,.193,brass,angle);
  for(const shift of [-.84,.84]){
    k.tube(...V(p,mount+shift,1.49),.05,.99,ink,6);
  }
  k.tube(...V(p,mount,0),.079,1.516,ink,8);
  for(const d of [-1,1]){
    span(k,V(p,mount,1.16),V(p,mount+.842*d,1.532),.035,brass);
    k.box(...V(p,mount+d*.944,1.466),.13,.071,.169,brass,angle);
  }
  k.box(...V(p,mount,1.51),2.07,1,.11,ink,angle);
  k.box(...V(p,mount,2.51),2.32,.088,.42,brass,angle);
  lit.box(...V(p,mount,2.485),2,.028,.16,'#ffe5aa',angle);
  if(s.code!=='pangui'){
    const off=-p.w+.258;
    for(let i=0;i<3;i++)k.box(...V(p,off-.156+i*.156,.46),.14,.07,1.89,i===1?'#cc7d44':wood,angle);
    for(let i=0;i<3;i++)k.box(...V(p,-p.w+.045,.61+i*.14),.08,.116,1.89,wood,angle);
    for(const t of [-.65,.65])k.box(...V({...p,x:p.x-p.nz*t,z:p.z+p.nx*t},off,0),.45,.46,.08,ink,angle);
  }
  const g=group(T,k,lit);
  const [canvas,c]=ctx.cv(512,240);
  c.fillStyle=stripe[s.kinds[0]];c.fillRect(0,0,512,240);
  c.fillStyle=cream;c.fillRect(15,12,482,4);c.fillRect(15,226,482,4);
  c.textAlign='center';c.textBaseline='middle';
  c.font='600 33px system-ui';c.fillText('厦门山海健康步道',254,53);
  c.fillStyle='#ffe3a6';
  for(const d of [-1,1]){
    const x=248+d*189;
    for(let i=0;i<3;i++)c.fillRect(x-15+i*10,65-[17,32,23][i],7,[17,32,23][i]);
  }
  c.fillStyle=cream;
  c.font='bold 67px system-ui';c.fillText(s.name,256,127,476);
  c.font='600 31px system-ui';
  c.fillText(s.kinds.length===2?'云海线　•　林海线':s.kinds[0]===1?'云海线　YUNHAI':'林海线　LINHAI',256,194);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const material=new T.MeshBasicMaterial({map,toneMapped:false});material.userData.noToy=true;
  const plane=new T.PlaneGeometry(2.02,.953);
  for(const d of [-1,1]){
    const m=new T.Mesh(plane,material),[x,y,z]=V(p,mount,2.01);
    m.position.set(x-p.nz*d*.061,y,z+p.nx*d*.061);m.rotation.y=angle+(d>0?0:Math.PI);g.add(m);
  }
  return g;
}
export function trailScenery(ctx,net){
  const T=ctx.THREE,{segments,chains,stops}=net;
  const cells=new Map(),cache=new Set(),features=[];
  const hubs=new Map();
  for(const c of chains)for(const p of [c.pts[0],c.pts[c.pts.length-1]]){
    const k=p.x+','+p.z;
    if(hubs.has(k))hubs.get(k).hub=true;else hubs.set(k,p);
  }
  // 从关联的第一条有向边画分岔平台，避免多块面在相同高度重叠。
  for(const c of chains){
    const p=c.pts[0],a=hubs.get(p.x+','+p.z);
    if(a.hub&&!a.drawn){a.hub=false;a.drawn=true;p.hub=true;}
  }
  for(const s of segments){
    const i=Math.floor(s.a.x/128),j=Math.floor(s.a.z/128),key=i+j*256;
    if(!cells.has(key))cells.set(key,{x:i*128+64,z:j*128+64,list:[]});
    cells.get(key).list.push(s);
  }
  for(const row of groves){const t=cells.get(row[0]);if(t)t.grove=row;}
  const towers=['pangui','wanghu','heme','dongdu'];
  for(const s of stops){
    features.push({x:s.x,z:s.z,r:158,make:()=>station(ctx,s)});
    if(towers.includes(s.code))features.push({x:s.x,z:s.z,r:920,make:()=>landmark(ctx,chains,s.code)});
  }
  const root=new T.Group();root.name='厦门山海健康步道';ctx.scene.add(root);
  function shade(g,night,rain){
    const dim=.115*rain;
    g.userData.color.setRGB(1-.55*night-dim,.99-.52*night-dim,.98-.36*night-dim);
  }
  function release(g){
    root.remove(g);for(const m of g.children){m.geometry.dispose();m.material.dispose();}
  }
  let now=0,wait=0,cx=1e8,cz=1e8,pending=false;
  (ctx.onFrame??=[]).push(dt=>{
    now+=dt;wait-=dt;
    const c=ctx.camera.position;
    if(wait>0&&!pending&&(c.x-cx)**2+(c.z-cz)**2<64)return;
    wait=.22;cx=c.x;cz=c.z;
    const n=ctx.U.uNight.value,r=ctx.weather?.rain||0;
    for(const f of features){
      const show=(f.x-cx)**2+(f.z-cz)**2<f.r*f.r&&c.y<f.r+250;
      if(show&&!f.g){f.g=f.make();root.add(f.g);}
      if(f.g){f.g.visible=show;if(show)shade(f.g,n,r);}
    }
    const builds=[];
    for(const tile of cells.values()){
      const d=(cx-tile.x)**2+(cz-tile.z)**2;
      const show=d<685*685&&c.y<970;
      const near=show&&d<184**2&&c.y<360;
      if(tile.near)tile.near.visible=near;
      if(tile.far)tile.far.visible=show&&(!near||!tile.near);
      if(!show)continue;
      tile.last=now;
      const g=near?tile.near:tile.far;
      if(g)shade(g,n,r);else builds.push({d,tile,near});
    }
    // 传送时先铺脚下的桥，再分帧补齐周围分块。画外的细节会回收。
    builds.sort((a,b)=>a.d-b.d);
    let budget=88;
    for(const {d,tile,near} of builds){
      if(budget<=0&&d>87**2)break;
      const g=deck(ctx,tile,near);shade(g,n,r);
      if(near){tile.near=g;if(tile.far)tile.far.visible=false;}else tile.far=g;
      root.add(g);cache.add(tile);budget-=tile.list.length*(near?1:.15)+(tile.grove?.length||0)*(near ? .17 : .047);
    }
    pending=budget<=0;
    if(cache.size>72)for(const tile of cache){
      if(now-tile.last<2)continue;
      for(const k of ['near','far'])if(tile[k]){release(tile[k]);tile[k]=null;}
      cache.delete(tile);
    }
  });
}

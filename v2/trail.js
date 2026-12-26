// 真实步行路径。共线地段只保留一份桥面和碰撞，接驳道在主路的同高节点处开口。
// 线位及来源见 trail_data.js。?olddeck、?oldtrail 可与通用桥对照。
import {decks,lines} from './trail_data.js?v=1012';
import {trailScenery} from './trail_scenery.js?v=1012';

const names=['','云海线','林海线','支线'];
const colors=['','#197cad','#148260','#96623d'];
const stops=[
  ['dongdu',0,-1743,-4544,'东渡邮轮广场','从港口转上螺旋坡道，看邮轮与海沧大桥。'],
  ['hws',1,-824,-4546,'狐尾山','在树梢上看筼筜湖。向北接和美桥。'],
  ['heme',1,-312,-5455,'和美桥','抬头看白色 V 形索塔，经过仙岳路上方。'],
  ['xy',1,520,-6000,'仙岳山','沿着山脊散步，回望鹭岛西岸。东侧的林间小径可以绕回蓝线。'],
  ['ys',1,1910,-6770,'园山','穿过密林，去看东侧的螺旋连桥。'],
  ['xl',1,3400,-7480,'薛岭山','向东沿高架步道前往虎头山。'],
  ['ht',1,4140,-7880,'虎头山','在北侧山坡收集城市天际线。'],
  ['js',1,5210,-7256,'金山','两侧有林间小环路。走蓝线向东到两线会合处，继续往南到湖边水库。'],
  ['bay',4,7165,-7922,'五缘湾南入口','循绿线向西南走，接湖边水库。'],
  ['fork',2,6609,-7373,'金山交会口','向西走云海线，东北去五缘湾，向南两线共用一段步道。'],
  ['hubian',3,6694,-6543,'湖边水库','向南走绿线去东坪山。向东走蓝线可在北岸岔口转上棕色环湖小径，沿水岸绕回蓝线。'],
  ['hz',3,9070,-5900,'虎仔山','过山顶，下坡往东可达观音山沙滩。'],
  ['gy',3,10564,-6610,'观音山梦幻沙滩','从海边回看山脊，沿蓝线向西返回湖边水库。'],
  ['zl',5,5890,-4670,'忠仑公园','步道南边有一段环山支路，山林与城区在此交汇。'],
  ['dps',9,4300,-1500,'东坪山','高处可见远山与山谷，沿绿线下行看湖。'],
  ['dss',9,4200,-1080,'东山水库','沿绿线往南可走两段林间支路，穿过林荫再回到步道。'],
  ['sl',9,4010,-220,'上李水库','继续向南，走进万石苍海的五层螺旋观景塔。'],
  ['wanghu',9,3906,140,'万石苍海 · 望湖塔','绕过五层外扩的螺旋坡道，山湖就在脚下。'],
  ['pangui',12,4241,1859,'盼归塔','沿环桥走一圈，看斜桅与海面。原路返回岔口，向西去天泉。'],
  ['tq',10,3621,1769,'天泉步道广场','穿出林荫便是环岛路。向东沿绿线走到海边的盼归塔。']
];
// 主线标距按游戏的平面路程计算。林海线和云海线共享第 2 段。
const paths=[[],[0,1,2,3],[4,2,5,6,7,8,9,10]];
const key=(x,z)=>Math.floor(x/32)+Math.floor(z/32)*1024;
const dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
export function buildTrails(){
  const grid=new Map(), map=[],segments=[];
  const chains=lines.map(([kind,data],line)=>{
    const pts=[];let x=0,y=0,z=0,d=0;
    for(let i=0;i<data.length;i+=3){
      x+=data[i];z+=data[i+1];y+=data[i+2]>>1;
      const p={x:x/10,z:z/10,y:y/100,pier:data[i+2]&1,w:1.46};
      if(pts.length)d+=dist(p,pts[pts.length-1]);
      p.d=d;pts.push(p);
    }
    for(let j=0;j<pts.length;j++){
      const a=pts[Math.max(0,j-1)],b=pts[Math.min(pts.length-1,j+1)],p=pts[j];
      const l=dist(a,b)||1;
      p.nx=(b.z-a.z)/l;p.nz=(a.x-b.x)/l;
      if(d>300&&p.d>20&&d-p.d>20)p.w+=.47*Math.max(0,1-Math.abs(p.d%240-120)/13);
    }
    for(let j=0;j<pts.length-1;j+=40)map.push({p:pts.slice(j,j+41).map(p=>[p.x,p.z]),col:colors[kind],branch:kind===3});
    return {pts,kind,d,line};
  });
  const tours=paths.map(indices=>{
    let length=0;const offsets={};
    for(const i of indices){offsets[i]=length;length+=chains[i].d;}
    return {length,indices,offsets};
  });
  const stations=stops.map(([id,line,x,z,name,note])=>{
    const c=chains[line];
    const p=c.pts.reduce((a,b)=>dist(a,{x,z})<dist(b,{x,z})?a:b);
    const kinds=[1,2].filter(k=>line in tours[k].offsets);
    if(id==='hubian')kinds.push(2);
    if(id==='pangui')kinds.push(2);
    const title='山海步道 · '+(kinds.length>1?'两线':names[kinds[0]])+' · '+name;
    const dir=p.d>c.d-6?-1:1;
    const land={x:p.x,z:p.z,yaw:Math.atan2(-dir*p.nz,dir*p.nx)};
    const inTower=id==='pangui';
    if(inTower)land.yaw=Math.atan2(4250-p.x,1851-p.z);
    if(!inTower)for(const a of c.pts){
      const r=Math.abs(a.d-p.d);
      if(r<11)a.w+=Math.min(1,(11-r)/6)*1.13;
    }
    return {id:'trail_'+id,code:id,tag:kinds.length>1?'汇':names[kinds[0]][0],name,title,line,kinds,p,desc:note,land,markerOnly:true,x:p.x,z:p.z,y:p.y};
  });
  // 接驳道首尾可能落在主路中段。只为与端点三维坐标完全相同的路段让出护栏，
  // 不把俯视图上重叠的立交、五层螺旋当成路口。
  const jointKey=p=>p.x+','+p.z+','+p.y;
  const ends=new Set();
  for(const {pts} of chains){
    ends.add(jointKey(pts[0]));ends.add(jointKey(pts[pts.length-1]));
  }
  for(const {pts,kind,line,d} of chains){
    for(let i=1;i<pts.length-1;i++)if(ends.has(jointKey(pts[i]))){
      const p=pts[i];p.hub=true;
      // 仙岳山林间环线以锐角并入主路，留足两倍路面半宽的缓冲。
      for(let j=i;j>=0&&p.d-pts[j].d<3.9;j--)pts[j].junction=true;
      for(let j=i+1;j<pts.length&&pts[j].d-p.d<3.9;j++)pts[j].junction=true;
    }
    const opening=kind===3?3.9:2.7;
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],dx=b.x-a.x,dz=b.z-a.z;
      const s={a,b,dx,dz,l:b.d-a.d,inv:1/(dx*dx+dz*dz),kind,line,i,open:a.d<opening||d-b.d<opening||!!(a.junction||b.junction)};
      segments.push(s);
      for(let u=Math.floor((Math.min(a.x,b.x)-9)/32);u<=Math.floor((Math.max(a.x,b.x)+9)/32);u++)
        for(let v=Math.floor((Math.min(a.z,b.z)-9)/32);v<=Math.floor((Math.max(a.z,b.z)+9)/32);v++){
          const k=u+v*1024;let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(s);
        }
    }
  }
  // 同一平面位置有时有五层桥。优先返回脚下的最高可达桥面，决不跨层吸附。
  function query(x,z,y,mode,r=0){
    const a=grid.get(key(x,z));if(!a)return mode==='floor'?null:false;
    let floor=null,best=Infinity,rail=false;
    for(const s of a){
      const {a,b,dx,dz}=s;
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)*s.inv));
      const d=(a.x+dx*t-x)**2+(a.z+dz*t-z)**2,w=a.w+(b.w-a.w)*t;
      if(mode==='tree'){if(d<(w+r)**2)return true;continue;}
      const h=a.y+(b.y-a.y)*t;
      if(mode==='floor'){
        // 只在同一层比较距离，螺旋重叠处仍按脚高选层。避免缓坡上先踩到前一跨的高端。
        if(d<(w+.035)**2&&h<=y+.7&&(floor==null||h>floor+1||h>floor-1&&d<best)){
          floor=h;best=d;
        }
      }else if(mode==='free'){
        if(d<(w+.2)**2&&y>h-.5&&y<h+2.1)return true;
      }else{
        if(y<h-.48||y>h+1.08)continue;
        if(d<(w-.035)**2)return false;
        if(!s.open&&d<(w+.35)**2)rail=true;
      }
    }
    return mode==='floor'?floor:rail;
  }
  return {chains,tours,segments,map,stops:stations,query};
}

export function installTrails(ctx){
  if(/[?&](olddeck|oldtrail|oldridge)\b/.test(location.search))return;
  const A=ctx.atlas,net=buildTrails(),{query,stops,chains,tours}=net;
  for(const i of decks)if(ctx.W.decks[i]?.k==='foot')ctx.W.decks[i].trail=true;
  const prevTree=ctx.noTree,prevProp=ctx.noProp,prevY=A.landingY;
  const spot=(x,z)=>stops.find(s=>s.x===x&&s.z===z);
  A.sites.push(...stops);
  A.landingY=(x,z)=>spot(x,z)?.y??prevY(x,z);
  ctx.noTree=(x,z,r=1)=>query(x,z,0,'tree',Math.min(6,1.8+r*2.8))||!!prevTree?.(x,z,r);
  ctx.noProp=(x,z)=>query(x,z,0,'tree',1)||!!prevProp?.(x,z);
  ctx.surfaces.push((x,z,y)=>{
    const h=query(x,z,y,'floor');
    if(h!=null)return h;
    // 传送时主程序从地面向上搜第一层。精确落点可在高桥，不把桥下的道路吸上来。
    return spot(x,z)?.y??null;
  });
  (ctx.freeZones??=[]).push((x,z,y)=>query(x,z,y,'free'));
  (ctx.blockers??=[]).push((x,z,y)=>query(x,z,y,'rail'));
  const visit=s=>{
    const {x,z,yaw}=s.land;
    (ctx.outings?.walkAt||ctx.teleport)(x,z,yaw);
    const p=ctx.__P;
    if(ctx.getMode?.()==='walk'&&p&&p.x===x&&p.z===z)p.y=s.y;
    ctx.toast?.(s.name,s.desc);
  };
  const show=s=>{
    const k=s.kinds[0],at=tours[k].offsets[s.line];
    const position=at==null?'观海支线':names[k]+'　'+((at+s.p.d)/1000).toFixed(1)+' / '+(tours[k].length/1000).toFixed(1)+' 公里';
    const book=()=>A.menu('山海步道　'+stops.filter(a=>A.state[a.id]).length+' / '+stops.length,
      '蓝色为云海线，绿色为林海线，棕色虚线为支路。主线里程按游戏路线计算，不含环湖及林间接驳道。\n\n'+
      stops.map(a=>(A.state[a.id]?'✓ ':'○ ')+a.name).join('　'),[['查看线路',()=>show(s)]]);
    const route=k=>A.menu(names[k]+'　'+(tours[k].length/1000).toFixed(1)+' 公里',
      '跟随护栏色带步行，在大地图查看两条线的交会处。也可以直接选站。',stops.filter(a=>a.kinds.includes(k)&&a!==s).map(a=>['前往 '+a.name,()=>visit(a)]));
    A.menu(s.name,position+'\n'+s.desc,[['云海线 · 东渡至观音山',()=>route(1)],['林海线 · 五缘湾至天泉',()=>route(2)],['翻看山海手记',book]]);
  };
  const target=p=>{
    for(const s of stops){
      if(Math.abs(s.x-p.x)>5||Math.abs(s.y-p.y)>1.8||dist(s,p)>4.5)continue;
      if(!A.state[s.id])A.save(s.id);
      return {label:s.name+' · 步道导览',f:()=>show(s)};
    }
  };
  ctx.trail={...net,target,visit};
  trailScenery(ctx,net);
}

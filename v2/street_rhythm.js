// 人车的活动范围由玩家位置决定，出生与离场还要同时避开镜头。?oldflow 恢复旧策略。
import {block,gates,offset} from './school.js?v=1012';
const {min,max,abs,hypot,cos,sin}=Math;
function pulse(hour,start,end){
  return max(0,min(1,(hour-start+.55)/.55,(end-hour+.55)/.55));
}
export function streetHours(minute,x,z){
  const h=((minute/60)%24+24)%24;
  const work=max(pulse(h,7.2,9),pulse(h,17,19.1)),after=pulse(h,16.3,18.25);
  const evening=pulse(h,18.5,22.55),awake=pulse(h,6.5,22.65);
  const school=hypot(x-318,z+2000)<330||hypot(x-353,z-437)<540;
  const market=hypot(x-3020,z-1550)<300||hypot(x+1630,z+1460)<620||hypot(x+210,z-100)<430||hypot(x-7503,z+796)<350||
    hypot(x-3080,z+6530)<385||hypot(x-1580,z+3597)<350;
  const release=school?max(after,pulse(h,7.1,8.25)):0,stroll=market?evening:0;
  return {hour:h,work,release,stroll,school,market,awake,
    foot:min(1,.16+.56*awake+.15*work+.33*release+.31*stroll),
    vehicles:min(1,.28+.47*awake+.25*work+.1*stroll)};
}

export function streetRhythm(ctx,ST,ground){
  const {camera,THREE:T}=ctx,old=new URLSearchParams(location.search).has('oldflow');
  const frustum=new T.Frustum(),matrix=new T.Matrix4(),sphere=new T.Sphere();
  const crossings=[],seen=new Set(),stops=ST.bus||[];
  let now=0,cycle=streetHours(720,0,0),first=true,fx=Infinity,fz=0,clock=0,nearCross=[],nearStops=[],search=0;
  // 专用行走段只覆盖已有的校门、公交亭和夜市巷道。和普通行人共用选择、骨骼、雨伞、互动及碰撞。
  function route(role,id,p,w,limit){
    const L=[0];for(let i=1;i<p.length;i++)L.push(L[i-1]+hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
    const [x,z]=p[p.length>>1];return {p,L,len:L.at(-1),w,n:1,x,z,role,limit,streetId:300000+id};
  }
  const places=gates.map(({x,z,a},i)=>route('school',i,[-4,0,6,11].map(v=>block.world(...offset(x,z,a,0,v))),1.16,6));
  // 夜市转角有摊架，巷子两端存在老街沿街建筑。两段折返路线留出净宽。
  places.push(route('market',4,[[3035.8,1449.6],[3022.5,1541.3]],.74,15),
    route('market',5,[[3024.6,1576.5],[3013.1,1637.5]],.49,9));
  const stopRoutes=new Map();
  let close=[];
  // 景区步行线复用城市行人池，路面采样高度避免人物在高架栈道下行走。
  function promenade(id,points,width,count,start=6,end=22.35){
    if(old||points.length<2||places.some(p=>p.promenade===id))return;
    const path=route('stroll',30000+id,points.map(p=>p.slice(0,2)),width,count);
    path.promenade=id;path.ys=points.map(p=>p[2]);path.start=start;path.end=end;
    places.push(path);search=0;
  }
  function stopPath(st){
    if(!stopRoutes.has(st)){
      const [x,z,a]=st;
      stopRoutes.set(st,route('bus',10+stopRoutes.size,[-6,0,6].map(u=>offset(x,z,a+Math.PI,u,1.52)),.18,3));
    }
    return stopRoutes.get(st);
  }
  const stats={born:0,left:0,waits:0,passes:0};
  function begin(dt,p){
    if(old)return;
    now+=dt;clock=ctx.U.uTime.value;
    const d=hypot(fx-p.x,fz-p.z);
    first=d>350;fx=p.x;fz=p.z;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    if(now>=search||first){
      cycle=streetHours(ctx.game?.clock?.()??720,fx,fz);
      nearCross=crossings.filter(k=>abs(k.x-fx)<195&&abs(k.z-fz)<195);
      nearStops=stops.filter(k=>abs(k[0]-fx)<250&&abs(k[1]-fz)<250);
      close=places.filter(k=>abs(k.x-fx)<200&&abs(k.z-fz)<220&&
        (k.role==='stroll'?cycle.hour>=k.start&&cycle.hour<k.end:k.role==='school'?cycle.release>.25:ctx.workShops?.nightmarket?.open?.()));
      if(cycle.awake>.3)close.push(...nearStops.slice(0,12).map(stopPath));
      search=now+.92;
    }
  }
  function visible(x,z,r=6,y){
    sphere.center.set(x,(y??ground(x,z))+1.15,z);sphere.radius=r;
    return frustum.intersectsSphere(sphere);
  }
  function allow(x,z,car=false,y){
    if(old||first)return true;
    if((x-fx)**2+(z-fz)**2<(car?48:19)**2)return false;
    const near=(x-camera.position.x)**2+(z-camera.position.z)**2;
    if(near<(car?42:18)**2)return false;
    if(visible(x,z,car?15:7,y))return false;
    stats.born++;return true;
  }
  // 只给有回收意向的实例做视锥测试。回头或变焦时重新计时，远处车辆同样受保护。
  function mayRetire(o,wants,car=false){
    if(old)return wants;
    if(o.p?.role==='school'&&cycle.release<.1||o.p?.role==='market'&&!ctx.workShops?.nightmarket?.open?.())wants=true;
    if(o.p?.role==='stroll'&&(cycle.hour<o.p.start||cycle.hour>=o.p.end))wants=true;
    if(!wants||o.impact||ctx.streetPeople?.chat?.talking===o){o.outAt=0;return false}
    const dx=o.x-fx,dz=o.z-fz;
    if(first&&dx*dx+dz*dz>800**2)return true;
    if(dx*dx+dz*dz<(car?54:26)**2||visible(o.x,o.z,car?15:6,o.y)){
      o.outAt=0;return false;
    }
    if(first)return true;
    if(!o.outAt)o.outAt=now;
    if(now-o.outAt<1.35)return false;
    stats.left++;return true;
  }
  // 只在现有地面短斑马线上补通行人。两端先落在人行道上，和路口信号灯共用时钟。
  function register([x,z,a,w,l,signal]){
    if(old||!signal||!(w>=4&&w<=13.4))return;
    const id=Math.round(x*2)+':'+Math.round(z*2);
    if(seen.has(id))return;
    seen.add(id);
    const u=cos(a)*(w*.5+.82),v=-sin(a)*(w*.5+.82),len=w+1.64;
    if(abs(ground(x+u,z+v)-ground(x-u,z-v))>.65)return;
    const path={p:[[x-u,z-v],[x+u,z+v]],len,L:[0,len],streetId:100000+crossings.length,
      n:1,w:.54,cross:true,grp:abs(Math.round(a/(Math.PI/2)))%2,x,z};
    crossings.push(path);
  }
  function crossCandidate(){
    if(close.length&&Math.random()<(first?.62:.14)){
      const path=close[Math.floor(Math.random()*close.length)];
      if((path.occupied?.size||0)<path.limit)return path;
    }
    if(!nearCross.length||Math.random()>.09)return;
    const path=nearCross[Math.floor(Math.random()*nearCross.length)];
    if((path.occupied?.size||0)>=2)return;
    return path;
  }
  function assign(o){
    if(old)return;
    if(o.p.cross){
      o.dir=1;
      o.s=0;o.v=max(1.43,o.p.len/9);o.atCurb=true;
      return;
    }
    if(o.p.role==='school'){
      o.dir=cycle.hour<12?1:-1;o.bag=true;
      o.v=1.18+(o.slot%3)*.13;o.off=(o.slot%3-1)*.77;
    }
    if(o.p.role==='stroll'){o.rest=now+4+o.person%11;o.v=.96+o.person%7*.077;return}
    if(o.p.role==='bus'){o.stopAt=o.s;o.rest=now+.25;return}
    let best=1e9;
    for(const [x,z] of nearStops){
      const d=(o.x-x)**2+(o.z-z)**2;
      if(d<best)best=d;
    }
    if(best<56&&o.person%3!==0)o.stopAt=o.s;
    o.rest=now+1+(o.person%73)*.18;
  }
  function pace(o,speed){
    if(old||speed===0)return speed;
    if(o.p.cross){
      if(now<(o.pauseUntil||0))return 0;
      if(o.atCurb){
        const t=(clock+(o.p.grp===1?0:12))%24;
        if(t>1.35){stats.waits++;o.action='idle';return 0}
        o.atCurb=false;stats.passes++;
      }
      return 1;
    }
    if(o.p.role==='bus'&&abs(o.s-o.p.len*.5)<2.3&&now>=o.rest){
      o.pauseKind=o.slot%2?'phone':'idle';o.pauseUntil=now+(cycle.work>.5?11:6);o.rest=o.pauseUntil+5;
    }
    if(now>o.rest&&speed===1){
      const wait=o.stopAt!=null&&abs(o.s-o.stopAt)<22;
      const pair=o.person%6===1;
      if(wait||o.p.role==='stroll'||cycle.stroll>.3||pair&&cycle.release>.42){
        o.pauseKind=wait||!pair?'phone':'idle';
        o.pauseUntil=now+(wait?9:2.2+o.person%4);
        o.stopAt=null;
      }
      o.rest=now+19+o.person%19;
    }
    if(now<(o.pauseUntil||0))return 0;
    return speed*(1+.16*cycle.work+.1*cycle.release-.13*cycle.stroll);
  }
  function curb(o){if(o.p?.role==='bus')o.rest=now+.25;if(o.p.cross){o.atCurb=true;o.pauseUntil=now+.9;o.pauseKind='idle'}}
  return ctx.streetRhythm={old,begin,visible,allow,mayRetire,register,promenade,crossCandidate,assign,pace,curb,stats,
    get cycle(){return cycle},get first(){return first},get crossings(){return crossings}};
}

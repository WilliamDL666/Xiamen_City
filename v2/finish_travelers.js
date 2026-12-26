// 厦门站的到发客流。坐标始终以站台为准，行走相位由每帧位移推进，避免滑步。
import {makeFolk} from './toyfolk.js?v=1012';
import {carve,crafted} from './finish_carve.js?v=1012';
import {red,shell,blue,oil,amber} from './finish_objects.js?v=1012';

const {min,max,sin,cos,hypot,atan2,PI}=Math;
const metal='#b5c5ce',navy='#17438a',ice='#e6faff',black='#131e32';
const smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
const palette=['#ab6650','#4895a7','#dd9951','#46857a','#bfa1a4','#384d72'];

function carryOn(k,c){
  k.box(c,0,.30,0,.331,.482,.216,.046);
  k.box(oil,0,.30,.018,.336,.481,.025,.04);
  k.box(c,0,.315,.031,.323,.443,.01,.04);
  for(const s of [-1,1]){
    for(let j=-2;j<3;j++)k.box(c,j*.052,.296,s*.108,.021,.374,.013,.008);
    for(const t of [-1,1]){
      k.box(oil,.119*s,.059,.064*t,.047,.043,.04,.013);
      k.ball(black,.119*s,.031,.064*t,.022,.031,.03,6);
    }
    k.box(metal,s*.083,.723,.073,.015,.39,.014,.005);
    k.box(oil,s*.083,.551,.073,.026,.037,.022,.004);
  }
  k.box(black,0,.923,.073,.194,.029,.026,.01);
  k.box(shell,.084,.484,.118,.067,.117,.009,.007,-.10);
  k.box(red,.084,.518,.124,.064,.021,.007);
  k.box(blue,.084,.467,.124,.033,.007,.007);
  k.shade(0,.003,0,.45,.29,.24);
}

// 门框和开门后伸出的踏步跟随同一列车，不影响到站检票和车门的交互范围。
// 客用门处把整块封闭车身分成两段。车门上方沿用车顶截面，门后留下真正的过道。
export function coachBody(T,add,shape,x0,x1,yb,zt,ranges) {
  const gaps=ranges.filter(x=>x>=x0&&x+1<=x1);
  const extrude=(s,x,depth)=>{
    const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:4});
    g.deleteAttribute('uv');g.rotateY(Math.PI/2);g.translate(x,yb,zt);add.tw.push(g);
  };
  const roof=new T.Shape();
  roof.moveTo(-1.65,2.55);roof.lineTo(1.65,2.55);roof.lineTo(1.65,2.85);
  roof.quadraticCurveTo(1.65,3.6,.9,3.6);roof.lineTo(-.9,3.6);
  roof.quadraticCurveTo(-1.65,3.6,-1.65,2.85);roof.closePath();
  let left=x0;
  for(const a of [...gaps,x1]){
    const w=a-left;
    if(w>.001){
      extrude(shape,left,w);
      add.tb.push(new T.BoxGeometry(w,.25,3.34).translate(left+w*.5,yb+1.325,zt));
    }
    if(a!==x1){
      extrude(roof,a,1);
      add.grey.push(new T.BoxGeometry(1,.30,3.30).translate(a+.5,yb+.15,zt));
      left=a+1;
    }
  }
}

function vestibules(T,train){
  const {g,zt,PM:q,psd:sd}=train;
  const list=train.doors.filter(d=>d.sd===sd);
  const lift=list[0].y-1.125-q.top;
  carve(g,'动车 · 风挡密封、车厢号、开门灯',k=>{
    for(const [i,d] of list.entries()){
      const face=i!==0&&i!==list.length-1;
      if(!face)continue;
      k.at(d.x,q.top+lift,zt+1.65*sd,sd===1?0:PI,1,()=>{
        for(const s of [-1,1]){
          k.box(metal,s*.524,1.12,.04,.044,2.33,.022,.01);
          k.box(oil,s*.495,1.13,.047,.017,2.287,.015,.006);
          k.box(ice,s*.471,1.12,.021,.018,2.153,.02,.006,0,.21);
        }
        // 向内可看见的车厢端墙、玻璃、扶手与灯带。
        k.box('#677b8c',0,1.13,-1.69,1.02,2.26,.115);
        k.box('#cfdbd7',0,1.139,-1.616,.798,2.178,.054,.019);
        k.box(oil,0,1.489,-1.571,.608,.892,.045,.021);
        k.box('#528491',0,1.495,-1.542,.539,.807,.03);
        k.box('#8bb7be',0,1.766,-1.521,.53,.073,.012);
        k.box(ice,0,2.201,-.77,.797,.026,1.209,.009,0,.61);
        k.box('#5f747d',0,.011,-.766,.998,.022,1.567);
        for(const s of [-1,1]){
          k.box('#a9bbbd',.496*s,1.12,-.798,.018,2.232,1.6);
          k.box(oil,.472*s,.104,-.819,.032,.191,1.601);
          k.line(amber,[[s*.48,.71,-.211],[s*.426,.79,-.214],[s*.426,1.63,-.214],[s*.48,1.717,-.214]],.016);
        }
        k.box(metal,0,2.27,.046,1.065,.043,.026,.01);
        k.box(oil,0,2.232,.043,.985,.021,.027,.01);
        k.box(ice,0,2.201,.04,.878,.022,.018,.006,0,.52);
        const side=d.dirS*sd;
        k.box(black,0,2.444,.046,.513,.107,.034,.018);
        for(const j of [-1,0,1])k.box('#8bdbc7',.151*j,2.444,.068,.132,.032,.014,.006,0,.52);
        k.sign(-side*.769,1.508,.056,.34,.308,'0'+(1+Math.floor(i/2)),'二等座',navy,ice);
        k.box(black,-side*.65,1.012,.063,.109,.186,.016,.014);
        k.ball('#75f7b8',-side*.65,1.034,.076,.032,.032,.01,8,0,.46);
        k.box(navy,0,.022,.039,.995,.056,.073,.012);
        k.box(amber,0,.046,.067,.976,.021,.027);
      });
    }
  });
  const ramp=new T.Group();
  ramp.position.set(0,q.top,zt+1.66*sd);g.add(ramp);
  carve(ramp,'列车 · 登车防滑踏步',k=>{
    for(const d of list.slice(1,-1)){
      for(let u=0;u<3;u++){
        const z=.134+u*.217,y=lift*(3-u)/3;
        for(const s of [-1,1])k.box('#3e4e5c',d.x+.38*s,y-.161,sd*(z-.071),.044,.211,.307,.014);
        k.box('#65747c',d.x,y-.059,sd*z,.931,.113,.242,.015);
        k.box(metal,d.x,y-.007,sd*z,.905,.019,.221);
        for(const t of [-.051,0])k.box(oil,d.x,y+.004,sd*(z+t),.854,.009,.026);
        k.box('#f4cf57',d.x,y-.013,sd*(z+.101),.921,.041,.035);
      }
    }
  });
  return {ramp,lift};
}

// 以门口向外为正，先走出门，再转向站厅。两趟车之间保持出站客流。
function movement(o,d,train){
  const sd=train.psd,q=train.PM,dx=o.door,doorZ=train.zt+sd*1.65;
  const dz=1.65-.6,dir=o.k?-1:1,side=o.side;
  const ahead=q.zc-sd*(2.56+o.rank*.43),depth=(ahead-doorZ)*sd;
  const waitDepth=2.03+o.rank*.77,dist=o.k?waitDepth:depth;
  const xGap=o.k?side*(1.044+o.rank*.195):o.b[0]-dx;
  const lead=o.k?1.013:3.02, len=hypot(dist-lead,xGap),L=dz+lead+len;
  let pos=o.k?min(L,L-d):d;
  const a=smooth((pos-(dz+lead))/len);
  const u=max(0,min(1,(pos-(dz+lead))/len));
  let z=pos-dz,x=dx,y=q.top,yaw=atan2(0,sd*dir);
  if(u>0){
    z=lead+(dist-lead)*u;
    x+=a*xGap;
    const turn=o.k?smooth(d/.35):1;
    yaw=atan2(6*u*(1-u)*xGap*turn*dir,(dist-lead)*sd*dir);
  }
  if(!o.k&&pos>L){
    // 大部分时间沿站台长边走。楼梯入口在正 X 端，避开扶梯、立柱和候车座。
    const entry=9.8,du=pos-L,end=dx+xGap,sign=Math.sign(entry-end)||1;
    const along=Math.abs(entry-end);
    x=end+sign*min(along,du);
    yaw=atan2(sign*smooth(du/.48),sd*(1-smooth(du/.48)));
    let world=doorZ+sd*dist;
    if(du>along){
      const lane=q.zc-.49-o.rank*.64,corner=hypot(lane-world,1.8);
      const f=min(1,(du-along)/corner);
      yaw=atan2(-1.8,lane-world);
      world+=(lane-world)*f;
      x=entry-1.8*f;
      const stairs=du-along-corner;
      if(stairs>0){yaw=-PI/2;x=8-stairs*.86;y+=min(1,stairs*.86/16)*(10-q.top)}
    }
    return {x,y,z:world,yaw,visible:du<along+3||x> -15};
  }
  return {x,y,z:doorZ+sd*z,yaw,dz:z,visible:pos>0};
}


export function stationFlow(T,parent,train,capacity){
  if(!crafted||!train.PM||!train.doors?.length)return null;
  const {ramp,lift}=vestibules(T,train);
  const group=new T.Group();group.name='厦门站 · 出发与到达';parent.add(group);
  const items=Array.from({length:capacity},(_,i)=>({
    x:0,y:train.PM.top-4,z:train.PM.zc,s:.001,ry:0,v:(i*7+3)%12
  }));
  const folk=makeFolk(T).crowd(group,items,'walk');
  // 行李箱只给部分旅客。箱体、滑轮、拉杆和吊签使用相同几何，靠近门内再一起隐藏。
  const cases=palette.map(c=>carve(group,'旅客 · 拉杆箱',k=>carryOn(k,c)));
  const place=(o,i,t)=>{
    const distance=(t-o.t0)*o.sp;
    if(!o.k&&distance<=0)return false;
    const p=movement(o,distance,train);
    if(!p.visible)return false;
    if(p.dz!=null)p.y+=lift*(1-smooth((p.dz+.035)/.947));
    if(o.last==null||Math.abs(o.last-t)>.5)o.angle=p.yaw;
    const da=p.yaw-o.angle;
    o.angle+=atan2(sin(da),cos(da))*min(1,max(.03,t-(o.last??t))*10);
    const s=.93+.017*(i%6);
    folk.set(i,p.x,p.y,p.z,o.angle,s);
    if(o.caseId!=null){
      const bag=cases[o.caseId];
      bag.visible=true;
      const side=o.k?-o.side:1;
      const atGate=p.dz==null?0:1-smooth((p.dz-.39)/.72);
      const x=side*s*(.339-.123*atGate),z=distance<=0?.052:-.227-.122*atGate;
      bag.position.set(p.x+x*cos(o.angle)+z*sin(o.angle),p.dz==null?p.y:train.PM.top+lift*(1-smooth((p.dz+.035-z)/.947)),p.z-x*sin(o.angle)+z*cos(o.angle));
      bag.rotation.set(distance<=0?0:.19,o.angle,0,'YXZ');
      bag.scale.setScalar(s*.92);
    }
    o.last=t;return true;
  };
  const actors=Array(capacity).fill(null);
  let tick=-1,batch;
  return {
    update(t,pax){
      const op=train.op;
      ramp.visible=op>.09;ramp.scale.z=.025+.975*smooth((op-.1)/.87);
      if(tick-t>56)for(const o of actors)if(o)o.t0-=113;
      tick=t;
      if(pax.length&&batch!==pax[0]){
        batch=pax[0];
        for(let i=0;i<capacity;i++)if(actors[i]?.k)actors[i]=null;
        let b=0;
        for(const o of pax){
          if(Math.abs(o.door)>97)continue; // 两端车头为司机门
          const free=actors.indexOf(null);
          if(free<0)break;
          // 第一排等候者携带随身箱。先下后上，同侧第二排始终停在后面。
          if(o.k&&!o.rank&&o.side===-1&&b<cases.length) o.caseId=b++;
          actors[free]={...o};
        }
      }
      group.visible=!!batch;
      if(!batch)return;
      for(const a of cases)a.visible=false;
      for(let i=0;i<capacity;i++){
        const o=actors[i];
        if(o&&place(o,i,t))continue;
        if(o&&t>o.t0)actors[i]=null;
        folk.set(i,0,train.PM.top-4,train.PM.zc,0,.001);
      }
    }
  };
}

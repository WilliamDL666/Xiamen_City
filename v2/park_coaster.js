// 参考厦门方特极地快车、暴风眼、时空穿梭、丛林飞龙的乘坐过程。
// https://k.sina.com.cn/article_5741955896_1563f4b3800100tojs.html
// 近景与现有园景共用距离开关。所有散件在进园时一次合批，轨道和视角使用同一套标架。
import {fitout} from './arcade_kit.js?v=1012';

const navy='#183951',ocean='#266879',white='#fff5dc',gold='#ffa32f',steel='#b0ced2',
  wood='#995639',tan='#e9ad63',dark='#412938';
const {sin,cos,PI:pi}=Math;

// 以轨道弧长等距计算各段通过时间，山顶爬升变慢，回谷加速。
// 封闭线路只做一次积分。两条往返发射轨道另走起步和倒车时间表。
export function gravity(pts){
  const peak=Math.max(...pts.map(p=>p.y)),times=[0],n=pts.length-1;
  for(let j=0;j<n;j++){
    const a=pts[j],b=pts[j+1];
    const v=Math.sqrt(8+14*(peak-(a.y+b.y)*.5));
    const uphill=Math.max(0,(b.y-a.y)/a.distanceTo(b));
    times.push(times[j]+(1+uphill*1.84)/v);
  }
  return t=>{
    const x=times[n]*t;
    let lo=0,hi=n;
    while(hi>lo+1){
      const m=(lo+hi)>>1;
      if(x<times[m])hi=m;else lo=m;
    }
    return (lo+(x-times[lo])/(times[hi]-times[lo]))/n;
  };
}

// 车头、车轮、踏板和安全把手。悬挂式面前保留看向地面的视野。
export function leadCar(m,c,hang,timber){
  const {box:b,beam,oval:o}=m;
  const shell=timber?wood:c,trim=timber?tan:gold,lining=timber?dark:navy;
  if(!hang){
    for(const s of [-1,1]){
      for(const z of [-.74,.74]){
        beam(.74*s,.108,z,1.03*s,.108,z,.117,lining,10);
        beam(.85*s,-.01,z,.85*s,.22,z,.061,steel,7);
      }
      b(.82*s,.41,-.05,.19,.29,2.28,shell);
      b(.82*s,.704,-.05,.195,.055,2.31,trim);
      // 折面保险杠和左右嵌灯。
      beam(.81*s,.728,.89,.62*s,.754,1.33,.096,shell);
      beam(.62*s,.75,1.33,.22*s,.755,1.47,.103,shell);
      b(.56*s,.778,1.26,.246,.028,.08,white);
      for(let k=0;k<4;k++)b(.64*s,.76,.95+k*.068,.089,.016,.029,lining,.38*s);
    }
    b(0,.52,1.14,1.57,.2,.67,shell);b(0,.726,1.124,1.43,.028,.47,lining);
    for(let j=-4;j<=4;j++)b(j*.146,.755,1.18,.092,.012,.274,Math.abs(j)===4?trim:timber?wood:ocean);
    b(0,.747,.9,1.45,.032,.053,white);
  }
  for(const s of [-1,1]){
    const x=.337*s;
    // 软包护肩、侧护板、固定销和横向握把。
    b(x,.55,-.344,.55,1.175,.169,lining);b(x,1.34,-.285,.48,.294,.121,trim);
    beam(.7*s,.5,-.26,.546*s,.784,.425,.057,steel);
    beam(.546*s,.784,.425,.43*s,.874,.882,.052,lining);
    beam(.43*s,.874,.882,.244*s,.872,.914,.044,trim);
    o(.43*s,.875,.882,.06,.06,.061,steel,7);
    if(!hang)beam(.48*s,.411,.758,.43*s,.851,.893,.051,steel);
    else{
      beam(.342*s,.62,.079,.281*s,.272,.461,.108,'#365b84',7);
      beam(.281*s,.272,.461,.284*s,-.153,.767,.108,'#335174',7);
      o(.285*s,-.14,.868,.119,.093,.217,white,7);
      b(.284*s,-.194,.89,.221,.056,.379,navy);
      beam(.7*s,1.62,0,.8*s,2.29,0,.118,trim);
    }
  }
  beam(-.245,.871,.914,.245,.871,.914,.039,lining,9);
  for(let s of [-1,1])beam(.158*s,.873,.914,.229*s,.873,.914,.046,steel);
}

// 隧道是轨道横截面上的半拱，随弯道倾角旋转，保证净空及接缝。
function arch(k,f,g,snow,band){
  const arc=(frame,i,r)=>frame.at(-r*cos(pi*i/10),.01+r*sin(pi*i/10));
  const col=snow?'#6f8495':'#244459',light=snow?'#ff963d':'#82f0db';
  for(let i=0;i<10;i++){
    k.panel([arc(f,i,3.23),arc(f,i+1,3.23),arc(g,i+1,3.23),arc(g,i,3.23)],i%2?navy:col);
    if(band)k.beam(...arc(f,i,3.17),...arc(f,i+1,3.17),.083,light,5);
  }
  for(const s of [-1,1])k.beam(...f.at(s*2.96,.64),...g.at(s*2.96,.64),.084,light,5);
}

export function coasterDetail(q,d,frames,pts,mode){
  const k=fitout(q.ctx.THREE,q.root,d.name+' · 轨旁设备');
  const {race,polar,wood:timber,hang,snow}=mode;
  const {tube,box,beam}=k,rr=hang?2.42:0;
  const n=frames.length-1;
  const bar=(a,b,r,c)=>beam(...a,...b,r,c,5);
  const edge=timber?tan:polar?'#e5f8fc':hang?'#eb5e35':d.c;
  for(let j=0;j<n;j++){
    const f=frames[j],g=frames[j+1],p=pts[j];
    const under=rr+(hang?.4:-.4);
    if(!timber)bar(f.at(0,under),g.at(0,under),.147,polar?'#397ab5':navy);
    if(j%2===0)for(const s of [-1,1]){
      bar(f.at(.84*s,rr),f.at(0,under),.059,edge);
      bar(f.at(.86*s,rr+.093),g.at(.86*s,rr+.093),.04,steel);
    }else for(const s of [-1,1]){
      bar(f.at(.86*s,rr+.093),g.at(.86*s,rr+.093),.04,steel);
    }
    if(timber||snow){
      // 单侧检修步道、枕木、护栏、缆绳和伸入木架的斜撑。
      bar(f.at(-1.68,.87),g.at(-1.68,.87),.057,wood);
      bar(f.at(-1.68,.47),g.at(-1.68,.47),.035,white);
      k.panel([f.at(-1.71,0),f.at(-1.1,0),g.at(-1.1,0),g.at(-1.71,0)],j%2?tan:'#cb8e5b');
      if(j%2===0){
        bar(f.at(-1.68,-.14),f.at(-1.68,.92),.074,wood);
        bar(f.at(-1.71,-.11),f.at(1.18,-.11),.158,'#bb7e4b');
      }
      if(timber&&j%4===0){
        for(const s of [-1,1]){
          const a=f.at(s*.99,-.13),b=frames[j+4].at(s*.99,-.13);
          const A=[a[0],.13,a[2]],B=[b[0],.13,b[2]];
          bar(A,b,.106,tan);bar(B,a,.111,wood);
          tube(A[0],.12,A[2],.38,.48,'#a9a29b',7);
          const levels=Math.floor(Math.min(a[1],b[1])/2.65);
          for(let l=1;l<=levels;l++)bar([A[0],l*2.65,A[2]],[B[0],l*2.65,B[2]],.1,wood);
        }
      }
    }
    if((race||polar)&&p.z<-.77&&p.x<-9&&p.y<3){
      for(let s of [-1,1]){
        k.panel([f.at(1.19*s,.27),f.at(3*s,.27),g.at(3*s,.27),g.at(1.19*s,.27)],j%2?ocean:navy);
        bar(f.at(1.22*s,.31),g.at(1.22*s,.31),.058,gold);
        if(j%3===0){
          bar(f.at(2.72*s,.27),f.at(2.72*s,3.23),.117,steel);
          bar(f.at(2.72*s,3.19),f.at(0,3.96),.122,edge);
          bar(f.at(1.02*s,3.65),f.at(.16*s,3.87),.067,white);
        }
      }
    }
    if(snow&&j>n*.75&&j<n*.889)arch(k,f,g,true,j%3===0);
    if((polar||race)&&p.x>7.1&&p.y>2&&p.z>3.7&&p.z<11)arch(k,f,g,false,j%3===0);
    if(j%8===0&&!timber&&!hang&&p.y<6){
      const [x,,z]=f.at(0,0);
      tube(x,.12,z,.455,.446,'#b3a78d',8);
    }
  }
  // 门形桁架在垂直环左右立柱上方跨过。杆件在轨道后侧，保留环内通道。
  if(race||polar){
    for(let s of [-1,1]){
      const x=s<0?-14.3:-3.37;
      for(const z of [-4.53,4.53]){
        tube(x,.12,z,.65,.74,steel,9);
        bar([x,.37,z],[x,18.09,0],.23,edge);
        bar([x,.52,z],[x,4.85,-z*.726],.111,navy);
      }
      bar([x,18,0],[-8.84,17.11,0],.214,edge);
      bar([x,18,0],[x,19.29,0],.107,white);
    }
    bar([-14.35,18.16,0],[-3.4,18.16,0],.176,navy);
  }
  if(hang||timber){
    for(let i=0;i<9;i++){
      const x=5.84*sin(i*2.4),z=6.16*cos(i*2.4),h=hang?5.37:3.72;
      k.turn(x,.1,z,[[2.5,0,'#997457'],[2.05,.29*h,'#726354'],[1.58,h*.67,'#9d8761'],[0,h,'#54814a']],8);
    }
  }
  if(hang){
    tube(0,.12,0,15,.08,'#39bdb9',35);
    for(let i=0;i<36;i++)box(11.4*sin(i*1.45),.2,11.6*cos(i*.56),1.03,.013,.18,'#82dcce',i*.061);
  }
  return k.flush();
}

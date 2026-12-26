import {grips} from './park_passenger.js?v=1012';
import {refreshed,poolSheet,swell,flume} from './park_tide.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
import {fairOpen} from './park_fair.js?v=1012';
import {leadCar,coasterDetail,gravity} from './park_coaster.js?v=1012';
// 设备按本地 +Z 行进。车、轨枕、排水槽和乘员共用一列连续的轨道标架。
// 尺度与速度适配园区用地，不把公开资料没有提供的轨道数据当作测量结果。
const {sin,cos,PI:pi}=Math,tau=2*pi,ink='#214053',cream='#fff3d7',gold='#f9b94d',oak='#906240';
const clamp=x=>Math.min(1,Math.max(0,x));
export const ease=x=>(x=clamp(x),x*x*(3-2*x));
export function chute(i,u){
  return [.91+13.85*((1-u)**2.4)+sin(3*pi*u)**2*(i===6?1.58:.74),u*27-13.5];
}

// 站台、提升、俯冲和制动分开。倒车时车头仍朝同一端。
function timeline(keys){
  return u=>{
    let i=1;while(i<keys.length-1&&u>keys[i][0])i++;
    const [t,x,v=0]=keys[i-1],[T,X,V=0]=keys[i],h=T-t,p=clamp((u-t)/h);
    return clamp(x+(X-x)*ease(p)+h*p*(1-p)*((1-p)*v-p*V));
  };
}
function layout(d){
  const {name:n,k,i}=d,nodes=[];
  const add=(x,y,z)=>nodes.push([x,y,z]);
  const race=n==='暴风眼',polar=n==='极地快车',snow=n==='唐古拉雪山',wood=n==='丛林飞龙',
    hang=n==='时空穿梭',raft=k==='raft',slide=k==='slide',surf=k==='surf',river=n==='逃出恐龙岛'||n==='飞跃河谷';
  let loop=true,roll=()=>0,progress=timeline([[0,0],[.16,.1,.94],[.79,.86,1.17],[1,1]]);
  if(race||polar){
    // 垂直环在西侧，两条返程线错位，顶部区段穿过倒悬相位。
    loop=false;
    if(polar){add(-10,24,-14);add(-10,16,-12);add(-10,4,-8);}
    else {add(-10,2,-14);add(-10,2,-10);}
    add(-10,2,-5);
    for(let j=0;j<=20;j++){
      const a=tau*j/20;
      add(-10+j*.222,2+7.4*(1-cos(a)),7.4*sin(a));
    }
    add(-5.5,2.6,6);add(-3,5.2,11.5);add(2.8,9.3,13.4);add(9.6,11.2,10.8);
    add(12.6,6,4);add(12.7,2,-2);add(12.7,4,-9);add(12.7,16,-13);add(12.7,24,-14);
    progress=polar?timeline([[0,.204],[.208,0],[.5,.63,1.87],[.627,1],[.926,.28,-2],[1,.204]]):
      timeline([[0,0],[.11,.103,1.95],[.31,.418,1.24],[.55,.846,1.96],[.632,1],[.93,.074,-1.92],[1,0]]);
    roll=u=>race?tau*ease((u-.475)/.32):-.58*sin(pi*clamp((u-.63)/.171));
    if(fairOpen){
      // 进圈前直线加速，翻到环顶放慢。极地快车先倒退爬升，再冲出发射段。
      progress=polar?timeline([[0,.222],[.201,0],[.336,.229,2.44],[.464,.412,1.12],
        [.558,.618,2.62],[.676,.903,1.43],[.72,1],[.796,.835,-3],[.932,.31,-2.15],[1,.222]]):
        timeline([[0,0],[.042,.009,.35],[.104,.121,2.75],[.205,.327,1.02],[.294,.474,2.37],
          [.465,.778,1.7],[.52,.898,2.44],[.609,1],[.662,.917,-2.67],[.912,.088,-2.74],[1,0]]);
      roll=race?u=>tau*(ease((u-.487)/.22)+ease((u-.71)/.186)):
        u=>-.78*sin(pi*clamp((u-.56)/.17))-tau*ease((u-.73)/.158);
      // 环线双轨错开。内环轨顶留出返程车辆的高度。
      for(const p of nodes)if(p[0]<-5.47)p[0]=-11.66+1.19*(p[0]+10);
    }
  }else if(slide){
    loop=false;
    progress=timeline([[0,0],[.15,.063,.89],[.88,.93,1.25],[1,1]]);
    if(i===1){
      // 入碗前封闭一段，沿内沿减速，再从碗底排出口滑下。
      add(-13,15,-13);add(-14,14,-7);add(-13,11,2);add(-9.3,8,6);
      for(let j=0;j<=45;j++){
        const f=j/45,a=-.53+(tau*1.75+.53)*f,r=9.5-7.74*f;
        add(r*sin(a),3.46+3.36*(1-f)**1.3,r*cos(a));
      }
      add(-1.34,2.29,1.25);add(-.29,1.18,3.71);add(.04,.73,9);add(0,.67,14);
    }else if(i===2){
      // 大喇叭内穿梭，横向摆幅随截面收窄。
      add(-12,15,-13);add(-10,14,-11);
      for(let j=0;j<=50;j++){
        const f=j/50,a=(1-f)*1.45*cos(f*pi*4.5),r=8-6.8*f;
        add(-r*sin(a),.86+r*(1-cos(a))+3*(1-f),-9+21*f);
      }
      add(0,.73,14);
    }else for(let j=0;j<=40;j++){
      const f=j/40;
      if(i===0)add(0,...chute(i,f));
      else if(i===6)add(-3.67+sin(f*tau*1.21)*4.9,.95+13*(1-f)**1.37,27*f-13.5);
      else if(i===5){
        if(d.channel===1)add(-5.41,.69+20*(1-f)**2.5+sin(2*pi*f)**2*1.68,28*f-14);
        else if(d.channel===2){
          const a=f*tau*1.38;
          add(6.7+6.25*sin(a),.69+20*(1-f)**1.35,-5.2*cos(a)+16*f-8);
        }else add(-11.57,.69+20*(1-ease((f-.035)/.77)),28*f-14);
      }
      else {
        const a=tau*1.44*f,r=13-f*4;
        add(r*sin(a),.73+20*(1-f)**1.46,r*cos(a));
      }
    }
  }else if(surf){
    for(let j=0;j<32;j++){const a=j*tau/32;add(10*sin(a),.43,10*cos(a));}
  }else if(river){
    const h=n==='飞跃河谷'?18:13;
    for(const v of [[0,1,-14],[8,1,-13],[12,1,-10],[13,2,-6],[13,h*.7,6],[12,h,10],[7,h,13],[0,h,13],[-8,h,13],[-12,h,10],[-13,h,6],[-13,h*.92,3],[-13,2,-7],[-12,1,-10],[-7,1,-13]])add(...v);
    progress=timeline([[0,0],[.24,.231,.6],[.44,.397,.6],[.69,.649,.73],[.865,.864,2.3],[1,1]]);
  }else for(let j=0;j<50;j++){
    const f=j/50,a=f*tau,p=i%3;
    const r=raft?11.8+1.42*sin((p+2)*a):13+.83*cos((p+2)*a);
    const h=wood?3.65+13.3*Math.pow(.5-.5*cos(a*2),1.39)+1.48*sin(4*a)**2:
      snow?2.3+10*(.5-.5*cos(a))+2.2*sin(4*a)**2:
      hang?8+14*sin(a)**4+2.2*sin(3*a)**2:
      raft?.59+.16*sin(a*3):1.3+(.6+i%4)*sin(a*2)**2;
    add(sin(a)*r,h,cos(a)*r);
    roll=u=>hang?.64*sin(u*tau*3):wood?.43*sin(u*tau*4):0;
  }
  if(wood||hang)progress=timeline([[0,0],[.31,.25,.45],[.49,.5,1.95],[.705,.75,.54],[.925,.947,1.55],[1,1]]);
  return {nodes,loop,roll,progress,hang,wood,snow,river,polar,race,raft,surf,slide};
}

export function trackMotion(q,d,m){
  const {x,z,i,c,name}=d,T=q.ctx.THREE;
  const {nodes,loop,progress,roll,hang,wood,snow,river,polar,race,raft,surf,slide}=layout(d);
  const water=raft||slide||surf,tube=q.tube,box=q.box;
  const path=new T.CatmullRomCurve3(nodes.map(a=>new T.Vector3(...a)),loop);
  const premium=fairOpen&&!water;
  if(premium)path.arcLengthDivisions=720;
  const count=premium?(polar||race?200:144):race||polar||river||slide?136:80,pts=path.getSpacedPoints(count);
  const travel=premium&&(wood||hang||snow)?gravity(pts):progress;
  const launch=premium&&(race||polar);
  const matrix=new T.Matrix4(),axis=new T.Vector3(0,1,0);
  const frames=pts.map((p,j)=>{
    const u=j/count,dir=path.getTangentAt(u);
    // 环内轨道接近垂直时，始终以环的侧轴构架，避免车厢和人眼翻转。
    const side=(race||polar)&&p.x<-5.41?new T.Vector3(1,0,0).addScaledVector(dir,-dir.x).normalize():
      new T.Vector3().crossVectors(axis,dir).normalize();
    // 环后直线段平滑衔接水平标架。垂直冲顶时保留车头朝向，避免突然翻身。
    if(launch&&p.x>=-6.4&&p.x<-5.41&&dir.z>.4){
      side.lerp(new T.Vector3().crossVectors(axis,dir).normalize(),ease((p.x+6.4)/.99)).normalize();
    }
    side.applyAxisAngle(dir,roll(u));
    const up=new T.Vector3().crossVectors(dir,side);
    return {rot:new T.Quaternion().setFromRotationMatrix(matrix.makeBasis(side,up,dir)),
      at:(a,h)=>[x+p.x+a*side.x+h*up.x,p.y+a*side.y+h*up.y,z+p.z+a*side.z+h*up.z]};
  });
  if(premium){
    leadCar(m,c,hang,wood);
    const mesh=coasterDetail(q,d,frames,pts,{race,polar,wood,hang,snow});
    // 放进该项目原有的近景批次，远景不单独绘制近景细件。
    d.railTrim=mesh;
  }
  if(water&&!d.channel)tube(x,.06,z,16.46,.33,'#42c6ce',42);
  const tide=refreshed&&water&&!d.channel?poolSheet(T,q.root,x,.435,z,16.39,16.39,surf&&i===3?'wave':'pond'):null;
  if(tide&&!surf)q.tick((dt,t,n)=>tide(t,n));
  const sections=[],length=path.getLength();
  if(!surf)for(let j=0;j<count;j++){
    const f=frames[j],g=frames[j+1],p=pts[j],u=j/count;
    const bar=(a,b,r,col)=>q.beam(...a,...b,r,col,5),rr=hang?2.42:0;
    if(!water){
      for(const s of [-1,1]){
        bar(f.at(s*.86,rr),g.at(s*.86,rr),.124,wood?oak:c);
        if(j%2===0&&s===1)bar(f.at(s*1.1,rr),f.at(-s*1.1,rr),.097,wood?'#be8c5a':ink);
      }
      if(j%(wood?2:6)===0){
        if(polar||race){
          if(launch?p.y>10&&p.x>0||p.y<2.44||p.y>=5&&p.x<-10&&p.z<-8:(p.y>12&&p.x>0)||p.y<3.4){
            const side=p.x<0?-1:1;
            bar([x+p.x+side*2.62,0,z+p.z],f.at(side*.9,0),.156,ink);
          }
        }else if(wood){
          for(const s of [-1,1]){
            const tip=f.at(s*.99,-.09),foot=[tip[0],.1,tip[2]];
            bar(foot,tip,.181,oak);bar(foot,frames[j+2].at(s*.99,-.18),.121,'#be915c');
          }
        }else if(hang){
          const a=f.at(2.1,rr+.43);bar(f.at(-.1,rr+.23),a,.18,ink);bar([a[0],0,a[2]],a,.21,ink);
        }else tube(x+p.x,0,z+p.z,.19,p.y,ink,6);
      }
    }else{
      const pair=slide&&i===6,bowl=slide&&i===1&&p.y<=7.1&&p.y>=3.33,cone=slide&&i===2&&p.z>=-9&&p.z<=12;
      const closed=slide&&((i===5&&d.channel===2&&j<91)||i===4||(i===1&&!bowl&&Math.abs(p.z)<10.5)||(i===2&&p.z<-9.3));
      for(let lane=0;lane<=(pair?1:0);lane++){
        const a=(r,h)=>{const v=f.at(r,h);v[0]+=7.34*lane;return v;},b=(r,h)=>{const v=g.at(r,h);v[0]+=7.34*lane;return v;};
        if(!bowl&&!cone){
          if(refreshed)sections.push({a,b,s:u*length,len:length/count});
          q.panel([a(-1.33,0),a(1.33,0),b(1.33,0),b(-1.33,0)],j%9===0?'#99edf1':'#4bc9dd');
          for(const sd of [-1,1]){
            q.panel([a(sd*1.28,0),a(sd*1.46,.7),b(sd*1.46,.7),b(sd*1.28,0)],lane?'#f7704f':c);
            bar(a(sd*1.46,.7),b(sd*1.46,.7),.073,cream);
          }
          if(closed)for(let k=0;k<10;k++){
            const r=k*pi/10,s=r+pi/10;
            q.panel([a(1.46*cos(r),.69+1.67*sin(r)),a(1.46*cos(s),.69+1.67*sin(s)),b(1.46*cos(s),.69+1.67*sin(s)),b(1.46*cos(r),.69+1.67*sin(r))],j%8===0?'#c9fbff':k%2?'#3666a8':'#534087');
          }
          if(j%9===0&&p.y>1.2&&d.channel!==2)tube(x+p.x+lane*7.34,0,z+p.z,.146,p.y,ink,6);
        }
      }
    }
  }
  if(slide&&i===1){
    q.turn(x,0,z,[[2.39,3.34,'#132557'],[3.2,3.44,'#205d9a'],[6,3.97,'#1e96c7'],[8,4.93,'#ed6d34'],[10,5.77,'#ffb42d'],[11.31,6.94,cream],[11.5,7.32,'#278aca']],46);
  }else if(slide&&i===2){
    for(let j=0;j<30;j++){
      const a=j*tau/30,b=a+tau/30,pt=(a,f)=>[x+(8-6.8*f)*sin(a),.62+3*(1-f)+(8-6.8*f)*(1-cos(a)),z-9+21*f];
      const hole=j>=20&&j<=26,start=hole?.12:0;
      q.panel([pt(a,start),pt(b,start),pt(b,1),pt(a,1)],j%2?'#fa9146':'#ffd441');
      q.beam(...pt(a,start),...pt(b,start),.16,cream,5);
      // 收口方向的涌浪及环形接缝，给大喇叭内部提供尺度与前进参照。
      const inside=(a,f)=>{const v=pt(a,f);v[0]-=.04*sin(a);v[1]+=.04*cos(a);return v;};
      for(const r of [.19,.44,.67,.85,.987]){
        q.beam(...inside(a,r),...inside(b,r),.052,cream,5);
      }
      if(j<=2||j>=27){
        for(let k=0;k<24;k++){
          const f=k/24,g=(k+1)/24;
          q.panel([inside(a,f),inside(b,f),inside(b,g),inside(a,g)],(j+k*3)%7===0?'#c3f5ff':'#3cc6dd');
        }
      }
    }
  }else if(slide&&i===5&&!d.channel){
    for(const u of [-11.57,-5.41,6.7]){
      box(x+u,20.26,z-15.93,5.64,.44,3.93,'#164981');
      for(const sd of [-1,1])tube(x+u+sd*2.61,0,z-16,.155,22.23,ink,6);
      box(x+u,21.96,z-16,5.71,.21,3.71,u>0?'#2e699d':u<-10?'#f65749':gold);
    }
  }else if(slide&&i===6){
    box(x,13.47,z-15,13.73,.47,3.2,'#1eafc2');
    for(let l=-6;l<=6;l+=3)tube(x+l,0,z-16,.19,16.88,ink,6);
    box(x,17.22,z-15,13.73,.27,3.68,'#e65252');
  }else if(river||snow||wood||raft){
    for(let j=0;j<14;j++){
      const a=j*2.41,u=x+sin(a)*5.8,v=z+cos(a)*5.8,h=snow?11+sin(a*1.4)*5:river?8+3*cos(2.4*a):3;
      if(wood||name==='雨林漂流'){
        const clear=Math.min(...pts.map(p=>Math.hypot(p.x-(u-x),p.z-(v-z))))-2.24;
        if(clear>1.43)q.tree(u,v,Math.min(6+2*sin(4*a),clear*1.98));
      }
      else q.turn(u,0,v,[[2,0,oak],[2.15,.45*h,'#967768'],[1.57,.73*h,snow?'#c7d9e4':'#916043'],[0,h,snow?cream:'#5c9c65']],7);
    }
    if(river){
      // 从坡顶能看见谷中地标。两座激流项目分别使用旧城门和河谷栈道。
      if(name==='逃出恐龙岛'){
        for(const s of [-1,1]){
          box(x+s*10.6,0,z+5,2.26,6.11,2.7,oak);
          box(x+s*10.6,6.05,z+5,2.79,.56,3.1,gold);
        }
        const green='#4a9369';
        q.oval(x-6,10.3,z,3.4,2.26,4.77,green,10);
        q.beam(x-6,10,z,x-7,15.8,z+4.5,1.29,green,8);
        q.beam(x-7,15.8,z+4.5,x-8,17.57,z+7,.94,green,8);
        q.oval(x-8,17.72,z+7.63,1.25,1.12,1.78,green,12);
        for(const s of [-1,1]){
          q.oval(x-8+s*.91,18.05,z+8.21,.32,.33,.46,cream,8);
          q.oval(x-8+s*.96,18.04,z+8.51,.21,.22,.2,ink,7);
        }
        for(let k=0;k<6;k++)q.oval(x-6.06-k*.225,11.45+k*.83,z+k*.68,.51,.96,.72,'#e8a34b',6);
      }else{
        for(let j=-4;j<=4;j++){
          const h=6+2.63*sin(j*.66);
          q.turn(x-7,0,z+j*2.11,[[3.66,0,oak],[3.2,h,'#bc895e'],[2.51,h+.41,'#eeab62'],[2.52,h+2.91,'#bb7754'],[0,h+3.4,'#cfb589']],7);
          for(const s of [-1,1])tube(x-13+s*2.61,0,z+j*2.36,.16,3.08,oak,6);
        }
      }
      // 逆光洞口、山谷连桥和侧壁。
      for(let j=-5;j<=6;j++){
        for(const s of [-1,1])box(x+13+s*2.8,0,z+j,1.6,14+j*.79,1.2,j%3?'#84624e':'#af8755');
        box(x+13,13.9+j*.79,z+j,7,1.7,1.24,'#725140');
      }
    }
  }
  if(refreshed)flume(T,q,sections);
  let crest=null,drum=null,falls=null;
  if(surf){
    // 在池中保留开阔视野。独立浪峰沿泳道推进，翻斗到达倾点后洒水。
    if(i===3&&!refreshed){
      const wave=fitout(T,q.root,'飓风湾 · 浪头');
      for(let j=0;j<42;j++){
        const a=j*.56-11.48,r=.72+.112*sin(j*1.6);
        wave.oval(a,0,0,r,.71,1.17,'#31accd',7);
        wave.oval(a,.46,.39,r,.31+.091*cos(2.3*j),.51,'#dafefe',6);
      }
      crest=wave.flush();
    }else if(i!==3){
      const bucket=fitout(T,q.root,'翻斗台'),curtain=fitout(T,q.root,'落水');
      const r=i===7?2.3:1.28;
      for(const s of [-1,1])tube(x+(r+.21)*s,.35,z,r*.093,5.94,c,8);
      bucket.turn(0,-1,0,[[r*.67,0,ink],[r,.69*r,gold],[r,1.14*r,c],[r*1.03,1.19*r,cream],[r*.95,1.19*r,cream],[r*.74,.31*r,'#36aacc']],16);
      for(let j=-14;j<=14;j++)curtain.tube(j*r*.068,0,.29*Math.cos(j*3),.119,4.95+.56*sin(j),j%3?'#51dceb':cream,5);
      drum=bucket.flush();falls=curtain.flush();
    }
    // 造浪池从水面看出去。横向控制游动方向，浪头经过时镜头同步升降。
    if(!refreshed)for(let j=0;j<12;j++){
      box(x-11+j*2,.36,z-11,1.77,1.3,1.4,j%2?cream:c);
      tube(x-11+j*2,1.66,z-11,.079,2.25,ink);
      box(x-10.6+j*2,3.12,z-11,.79,.68,.14,gold);
    }
  }else if(slide&&i===5){
    if(!d.channel)for(const s of [-1,1]){
      m.beam(.15*s,.37,.27,.18*s,.25,1.2,.103,'#e6a477',8);
      m.oval(.18*s,.29,1.23,.11,.17,.12,'#f6b789',8);
    }
  }else if(water){
    m.turn(0,.06,0,[[.56,0,ink],[.85,.065,gold],[1.03,.36,gold],[.92,.51,cream],[.72,.5,c],[.61,.26,ink]],20,1.24);
    for(const s of [-1,1])m.beam(.61*s,.39,.3,.56*s,.61,.7,.053,ink);
  }else if(premium&&hang){
    m.box(0,.351,-.18,1.5,.19,.63,ink);
    m.box(0,1.55,-.39,1.4,.23,.31,c);
    for(const s of [-1,1])m.beam(.63*s,.41,-.42,.69*s,1.73,-.39,.117,c);
  }else{
    m.box(0,.12,0,1.72,.28,2.28,c);
    for(const s of [-1,1]){
      m.box(s*.81,.31,0,.13,.37,2.3,c);m.box(s*.36,.42,-.54,.62,.94,.23,ink);
      m.box(s*.36,1.32,-.54,.65,.12,.27,cream);
      if(hang)m.beam(s*.69,.21,0,s*.69,2.34,0,.09,ink);
    }
  }
  if(premium||(water&&!surf&& !d.channel))grips(m,d);
  const fwd=new T.Vector3();
  function pose(root,u,lean,game){
    if(surf){
      const a=u*tau*(i===3?6:4.5);
      const f=a/tau%1;
      const wave=ease((f-.07)/.16)*(1-ease((f-.81)/.17));
      const align=24*f-13.4-4.52*cos(u*tau);
      const foamy=swell(u,game?.swim||0,3.8+4.52*cos(u*tau));
      if(tide)tide(u*42,q.ctx.U.uNight.value,u);
      if(game&&tide&&i===3){
        if(game.swells!==Math.floor(u*6)){game.swells=Math.floor(u*6);game.cleared=false}
        if(!game.cleared&&lean>.32&&Math.abs(foamy.dz)<.83){game.cleared=true;game.score++}
        game.caption=game.cleared?'越浪成功 · '+game.score+'/6':foamy.dz<2.1&&foamy.dz>-.4?'现在跃浪！':'第 '+Math.min(6,game.swells+1)+' 道浪 · 成功 '+game.score;
      }
      const buoy=i===3&&tide?foamy.y*(game?.comfort?.64:1):i===3?(u>.68?1.35:.94)*Math.exp(-(align**2)/3.8):.13*sin(a);
      if(crest){
        crest.position.set(x,.35,z-9.6+24*f);crest.scale.y=.04+wave*(u>.68?1.51:1.04);
      }
      if(drum){
        const spill=ease((f-.28)/.17)*(1-ease((f-.61)/.18));
        drum.position.set(x,5.86,z);drum.rotation.x=1.83*spill;
        falls.position.set(x,.3,z+1.19);
        falls.scale.y=.05+spill;falls.visible=spill>.18;
      }
      root.position.set(x+(game?.swim||0),.62+buoy+.42*lean,z+(i===3?3.8+4.52*cos(u*tau):4.91+2.23*cos(u*tau)));
      root.rotation.set(game?.comfort?0:i===3&&tide?-.106*buoy:0,pi+.18*sin(a*.19),.034*sin(a));return;
    }
    const f=travel(u)*count,j=Math.min(count-1,Math.floor(f));
    const v=path.getPointAt(f/count);
    root.position.set(x+v.x,v.y,z+v.z);
    root.quaternion.copy(frames[j].rot).slerp(frames[j+1].rot,f-j);
    if(slide&&i===2){
      // 浮圈横向来回荡，乘客朝向窄口。沿瞬时速度看会在摆幅两侧反复把视线甩向筒壁。
      const zAhead=13.4-v.z,heading=Math.atan2(-v.x,Math.max(2,zAhead));
      const slope=Math.atan2(v.y-1.6,Math.max(2,Math.hypot(v.x,zAhead)));
      root.rotation.set(slope-.083,heading,.21*v.x/8,'YXZ');
    }
    if(hang)root.position.y-=.04;
    fwd.set(0,0,1).applyQuaternion(root.quaternion);
    if(!water&&!polar&&!race&&!wood&&!hang)root.rotateZ(.12*sin(u*4*pi));
    if(water)root.rotateZ(.062*sin(21*u)+.054*lean);
    if(raft)root.rotateY(.17*sin(19*u));
    if(game){
      if(premium){
        // 根据弧长实际改变量改变声响和视角，倒退时减速、过顶和反转都能被感知。
        const from=travel(Math.max(u-.003,0)),to=travel(Math.min(u+.003,1));
        const rush=game.rush=clamp(Math.abs(to-from)/.015);
        game.reversing=to<from;
        game.slope=fwd.y*(game.reversing?1:-1);
        game.speed=Math.abs(to-from)*length*d.s/((Math.min(u+.003,1)-Math.max(u-.003,0))*game.duration)*3.6;
        if(!game.comfort){
          root.translateY(.006*rush*sin(2*pi*count*travel(u)));
        }
      }else {
        game.slope=-fwd.y;
        if(refreshed&&slide){
          const k1=Math.max(0,u-.005),k2=Math.min(1,u+.005);
          game.speed=Math.abs(travel(k2)-travel(k1))*length*d.s/((k2-k1)*game.duration)*3.6;
          game.rush=clamp(game.speed/23);
        }
      }
    }
  }
  return pose;
}

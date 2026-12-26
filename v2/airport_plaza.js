// 本岛高崎 · 花园广场、地面停车区、空港快线。T4 地面车道位置取自 OSM 的
// parking_aisle (856666414–856666446 等)，城市车道由 gaoqi_roads 提供。
// 车位、树阵、车棚按游戏车辆转弯空间调整。机场外圈道路与步行入口均不截断。
import {fitout} from './arcade_kit.js?v=1012';

const white='#f1f5ee',cream='#fceccd',steel='#9bb5c1',blue='#22669a',ink='#203952',sea='#0f8992',
  glass='#4588ad',metal='#627b8b',gold='#ffcc63',asphalt='#647283',leaf='#468555',lamp='#ffedbf';
const paint=['#e0e5db','#bec8d1','#486684','#ecf1f5','#be5847','#edeeeb','#3c4657','#c6dde0','#e6b453'];
const seed=(x,z)=>{const a=Math.sin(x*345.23+z*226.947)*36942;return a-Math.floor(a);};

export function airportPlaza(ctx,AR,parent,parks){
  const T=ctx.THREE;
  for(const west of [true,false]){
    const id=west?'T3':'T4',c=west?-567:1370,z0=west?593:752,tint=west?blue:sea;
    const root=new T.Group();parent.add(root);root.name=id+' · 交通广场';
    const k=fitout(T,root,id+' · 停车与集散'),light=fitout(T,root,id+' · 泛光照明'),
      cars=fitout(T,root,id+' · 停车区车辆'),{box:b,beam,tube:t,oval,sign}=k;
    const shapes=new Map();
    const qkey=(x,z)=>Math.floor(x/10)*4096+Math.floor(z/10);
    function stop(x,z,w,d,h){
      const shape=[x-w/2,x+w/2,z-d/2,z+d/2,h+2];
      for(let a=Math.floor(shape[0]/10);a<=Math.floor(shape[1]/10);a++)
        for(let l=Math.floor(shape[2]/10);l<=Math.floor(shape[3]/10);l++){
          const key=a*4096+l;if(!shapes.has(key))shapes.set(key,[]);
          shapes.get(key).push(shape);
        }
    }
    const [ox,oz]=AR.W(c,z0+116);
    ctx.blockers.push((x,z,y)=>{
      if(Math.abs(x-ox)>385||Math.abs(z-oz)>385)return false;
      const [r,n]=AR.L(x,z),parts=shapes.get(qkey(r,n));
      return !!parts&&parts.some(p=>r>p[0]&&r<p[1]&&n>p[2]&&n<p[3]&&y<p[4]);
    });
    function rect(l,r,f,d,col,y=.024){
      k.panel([[l,y,f],[l,y,d],[r,y,d],[r,y,f]],col);
    }
    function plate(x,z,h,w,txt,sub,col=tint){
      b(x,h,z,w,1.22,.23,col);sign(x,h+.02,z+.124,w-.04,1.18,txt,col,white,0,sub);
      sign(x,h+.02,z-.124,w-.04,1.18,txt,col,white,Math.PI,sub);
      for(const s of [-1,1]){
        const a=x+s*(w/2-.31);t(a,0,z,.081,h,metal,6);stop(a,z,.24,.24,h);
      }
      light.box(x,h+1.19,z,w,.089,.245,cream);
    }
    // 每座航站楼把全部灯池合并成一次透明绘制，无动态点光源。
    const pos=[],shade=[],indices=[];
    function glow(x,z,rx=10,rz=8,y=.122){
      const j=pos.length/3;
      pos.push(x,y,z);shade.push(.46,.27,.105);
      for(let i=0;i<14;i++){
        const a=i*Math.PI/7,dx=rx*Math.cos(a),dz=rz*Math.sin(a);
        pos.push(x+dx*.54,y,z+dz*.54,x+dx*1.45,y,z+dz*1.45);
        shade.push(.123,.069,.024,0,0,0);
        const l=j+i*2+1,r=j+(i+1)%14*2+1;
        indices.push(j,l,r,l,l+1,r+1,l,r+1,r);
      }
    }
    function lantern(x,z){
      glow(x,z);
      t(x,0,z,.105,7.12,metal,6);t(x,0,z,.23,.76,steel,6);stop(x,z,.45,.45,7);
      for(const s of [-1,1]){
        beam(x,6.45,z,x+s*1.57,7.58,z,.074,white,4);
        b(x+s*1.72,7.48,z,1.15,.18,.51,steel);
        light.box(x+s*1.72,7.39,z,1.12,.09,.47,lamp);
      }
    }
    function tree(x,z,h=0,palm=false){
      const scale=.78+seed(x,z)*.4,y=h+(palm?5.4:3.1)*scale;
      t(x,h,z,.174,y-h,'#855f40',6);
      if(!h)stop(x,z,.57,.57,y+1);
      if(!palm){
        oval(x,y,z,2.3*scale,2.2*scale,2.24*scale,seed(z,x)>.3?'#4d9857':'#427d5e',6);
        oval(x+.72,y+.36,z+.68,1.72*scale,1.77*scale,1.44*scale,'#74ae51',5);
      }else for(let i=0;i<9;i++){
        const a=i*2.4,p=Math.sin(a)*scale,u=Math.cos(a)*scale;
        const m=[x+p*1.66,y+1.23,z+1.66*u],end=[x+p*3.38,y-.22,z+3.38*u];
        k.panel([[x,y,z],[m[0]+.53*u,y+.89,m[2]-.53*p],end,m],i%2?'#4e9c55':'#83ac50');
        k.panel([[x,y,z],m,end,[m[0]-.53*u,y+.89,m[2]+.53*p]],'#438849');
      }
    }
    function island(x,z,w,d,h=0){
      b(x,h,z,w,.32,d,'#d4d0c3');b(x,h+.32,z,w-.28,.14,d-.28,leaf);
      if(!h)stop(x,z,w,d,.45);
      const n=Math.max(1,Math.floor(Math.max(w,d)/9));
      for(let j=0;j<n;j++){
        const a=(j+.5)/n-.5,u=x+(w>d?w*a:0),v=z+(d>=w?d*a:0);
        tree(u,v,h+.43,j%4===0);
        oval(u+.6,h+.55,v+.39,1.12,.6,1.06,j%3?'#9bbc55':'#e6758e',5);
      }
    }
    function hub(kit,x,y,z,r,col,n=8){
      const p=i=>[x+Math.cos(i*2*Math.PI/n)*r,y+Math.sin(i*2*Math.PI/n)*r,z];
      for(let i=1;i<n-1;i+=2)kit.panel([p(0),p(i),p(i+1),p(i+2)],col);
    }
    // 整片停车场合并，远处只保留车位线和大巴。
    function sedan(x,z,flip){
      const color=paint[Math.floor(seed(x,z)*paint.length)],s=flip?-1:1;
      const body=(u,y,w,h,d,col)=>cars.box(x+s*u,y,z,w,h,d,col);
      body(0,.18,4.48,.59,1.87,color);body(-.11,.745,3.91,.19,1.84,color);
      body(-.21,.93,2.59,.44,1.68,'#274859');body(-.21,1.35,2.29,.105,1.68,color);
      cars.panel([[x+s*1.08,1.37,z-.825],[x+s*1.59,.92,z-.825],[x+s*1.59,.92,z+.825],[x+s*1.08,1.37,z+.825]],glass,.74);
      cars.panel([[x-s*1.41,1.36,z-.825],[x-s*1.86,.92,z-.825],[x-s*1.86,.92,z+.825],[x-s*1.41,1.36,z+.825]],glass,.71);
      for(const u of [-1.35,1.32]){
        body(u,.06,.4,.29,1.92,ink);
        for(const a of [-1,1]){
          hub(cars,x+s*u,.354,z+a*.967,.318,'#202e3c');
          hub(cars,x+s*u,.354,z+a*.975,.176,steel);
        }
      }
      body(2.24,.47,.043,.173,1.58,cream);body(-2.24,.51,.05,.16,1.62,'#ed5a41');
      stop(x,z,4.56,1.96,1.5);
    }
    function row(x,f,d,both=true,covered=false){
      const slots=Math.floor((d-f)/3.05);
      for(const s of both?[-1,1]:[-1]){
        const left=x+s*3.25,right=x+s*8.45,z=f+slots*3.05;
        rect(right-.06,right+.06,f,z,white,.055);
        for(let i=0;i<=slots;i++){
          const a=f+i*3.05;
          rect(left,right,a,a+.13,white,.055);
          if(i===slots)continue;
          const u=(left+right)/2,v=a+1.53;
          if(seed(i+x,v+s)>(covered?.68:.76))sedan(u,v,s>0);
          else if(i===1||i===slots-2){
            const [X,Z]=AR.W(u,v);
            parks.push({x:X,y:2,z:Z,yaw:Math.atan2(-s*AR.frame.r[0],-s*AR.frame.r[1])});
          }
        }
      }
      for(const a of [f+6,d-7]){
        const dx=1.13;
        rect(x-.13,x+.13,a-1.2,a+1.3,white,.055);
        k.panel([[x-dx,.055,a],[x,.055,a-1.63],[x+dx,.055,a],[x,.055,a-.37]],white);
      }
    }
    function bus(x,z,tone){
      const frame='#213951';
      rect(x-5.69,x+5.69,z-1.18,z+1.18,'#364753',.058);
      b(x,.41,z,11.9,2.86,2.48,white);b(x,1.49,z,11.97,1.55,2.548,frame);
      b(x,3.26,z,11.72,.15,2.49,tone);b(x+.51,3.41,z,4.65,.22,1.48,steel);
      b(x,.53,z,11.96,.48,2.52,tone);
      for(const s of [-1,1]){
        for(let i=0;i<8;i++)b(x-4.98+i*1.37,1.68,z+s*1.28,1.28,1.19,.025,glass);
        for(const u of [-3.58,3.62]){
          beam(x+u,.55,z+s*1.09,x+u,.55,z+s*1.32,.505,ink,10);
          hub(k,x+u,.55,z+s*1.322,.505,'#172b3b',10);
          hub(k,x+u,.55,z+s*1.337,.281,steel);
          hub(k,x+u,.55,z+s*1.341,.135,metal);
        }
        for(const u of [-4.95,1.45])b(x+u,.54,z+s*1.305,1.08,2.44,.038,frame);
        sign(x-.92,.91,z+s*1.278,2.97,.48,'空港快线',white,tone,s>0?0:Math.PI);
        light.box(x-6,.82,z+s*.83,.078,.26,.52,lamp);
      }
      b(x-6,1.42,z,.075,1.29,2.27,glass);
      sign(x-6.055,2.75,z,2.09,.31,'厦门高崎机场',frame,gold,-Math.PI/2);
      stop(x,z,12.05,2.63,3.32);
    }
    function station(x,z,txt){
      glow(x,z+2,14,8,.154);
      b(x,0,z,23.8,.14,4.6,'#e0dccc');b(x,3.6,z,24,.24,5.1,white);
      b(x,3.58,z,24,.51,.24,tint);
      for(let i=-2;i<=2;i++){
        const u=x+i*5.26;
        b(u,0,z,.23,3.61,.23,metal);stop(u,z,.34,.34,4);
        for(const s of [-1,1])beam(u,2.51,z,u,3.62,z+s*1.84,.093,steel,5);
        light.box(u,3.54,z+1.28,4.88,.084,.25,lamp);
      }
      for(const s of [-1,1])sign(x,2.49,z+s*2.46,7.65,1.01,txt,tint,cream,s>0?0:Math.PI,'XIAMEN   AIRPORT   EXPRESS');
      for(const a of [-7.9,-2.63,2.63,7.9]){
        k.bench(x+a,.14,z,3.95,0,metal);stop(x+a,z,3.96,.7,.58);
      }
      for(const s of [-1,1]){
        b(x+s*10.3,.14,z+1,.79,1.41,.55,tint);
        b(x+s*10.3,.83,z+1.28,.71,.57,.06,ink);
      }
    }
    function garden(){
      // T3 花园广场，露天步道围绕中央采光井。车道从四面均可驶入下部车场。
      rect(-711,-444,615,758,'#9ba9a2');
      rect(-709,-446,635,756,asphalt,.035);
      rect(-717,-706,676,687,asphalt,.04);rect(-447,-437,665,677,asphalt,.04);
      rect(-660,-646,753,805,asphalt,.04);rect(-478,-466,752,793,asphalt,.04);
      for(const a of [-690,-669,-648,-627,-606,-534,-513,-492,-471])row(a,657,739,true,a<-600);
      for(const x of [-700,-679,-658,-637,-616,-595]){
        for(const z of [652,677,702,727,744]){
          b(x,0,z,.65,4.97,.65,white);b(x,.37,z,.79,.58,.79,gold);stop(x,z,.79,.79,5);
        }
        b(x,4.65,698,1.08,.52,101,metal);
      }
      for(const [x,z,w,d] of [[-681,698,45,100],[-615,698,42,100],[-647,658,24,20],[-647,735,24,26]]){
        b(x,5.03,z,w,.52,d,white);b(x,5.55,z,w-.31,.16,d-.31,'#92bc69');
        rect(x-w*.5,x+w*.5,z-d*.5,z+d*.5,'#a1aab1',5.03);
        for(let i=0;i<Math.floor(w/12);i++){
          const u=x-w*.5+7.2+i*12;
          light.panel([[u,4.97,z-d*.48],[u+.29,4.97,z-d*.48],[u+.29,4.97,z+d*.48],[u,4.97,z+d*.48]],cream);
        }
      }
      b(-647,5.15,695,23.6,.42,54,glass);
      for(let i=-3;i<=3;i++)b(-647+i*3.6,5.55,695,.18,.29,54.2,steel);
      for(let i=-5;i<=5;i++)b(-647,5.55,695+i*5.2,23,.27,.22,white);
      for(const x of [-696,-674,-619,-600]){
        island(x,697,5.2,84,5.72);b(x+4,5.7,697,2.93,.14,98,'#d7c7aa');
      }
      for(const z of [652,742])b(-647,5.7,z,104,.18,3.64,'#e3d2b6');
      plate(-647,648,3.21,24,'P   花园广场停车场','GARDEN   PLAZA   PARKING');
      plate(-508,651,2.95,16,'P   东停车区','EAST   PARKING');
      for(const x of [-698,-626,-537,-463]){
        rect(x-6,x+6,609,646,asphalt,.041);
        for(const u of [-1,1])lantern(x+u*7.81,641);
      }
      for(const [x,name] of [[-662,'空港快线   ·   1 号站台'],[-583,'到达接客区'],[-492,'机场巴士   ·   2 号站台']])station(x,620,name);
      for(const [a,d] of [[-680,-636],[-597,-569],[-516,-474]]){
        const count=Math.round((d-a)/14);
        rect(a,d,622.82,627.47,asphalt,.035);
        for(let i=0;i<=count;i++){const u=a+(d-a)*i/count;rect(u,u+.13,622.82,627.47,white,.049);}
        rect(a,d,627.33,627.47,gold,.049);
      }
      bus(-662,625,tint);bus(-644,625,sea);bus(-496,625,blue);
      for(const [x,w] of [[-688,9],[-646,15],[-609,15],[-551,18],[-520,14],[-450,14]])island(x,618,w,4.2);
      for(const [x,w] of [[-681,14],[-645,19],[-609,15],[-527,11],[-501,17],[-457,12]])island(x,640,w,4.35);
      for(const z of [659,684,709,734]){island(-588,z,5.1,17);island(-546,z,4.3,17);}
      for(const z of [661,685,709,733])for(const x of [-578,-556])lantern(x,z);
      for(const x of [-579,-556])rect(x-2,x+2,649,744,'#d2cbbc',.041);
      for(const z of [662,695,728]){station(-567,z,'T3   ·   到达接客');bus(-567,z+5,sea);}
      for(const x of [-700,-626,-540,-451])lantern(x,750);
      for(const [x,w] of [[-688,30],[-618,38],[-565,48],[-509,32],[-457,14]])island(x,755,w,3.55);
      for(const x of [-605,-567,-537])for(let i=-5;i<6;i++)rect(x-2.2,x+2.2,610+i*.78,610+i*.78+.35,white,.119);
    }
    function east(){
      // 东侧巴士集散区与西侧停车区间保留两条现有南北车道。
      rect(1151,1404,814,1005,asphalt);
      rect(1433,1616,805,998,asphalt);
      rect(1142,1155,883,897,asphalt,.038);
      rect(1403,1445,885,897,asphalt,.038);
      rect(1596,1631,884,899,asphalt,.038);
      for(const x of [1161,1182,1203,1223,1245,1265,1296,1315,1335,1359,1379,1398]){
        if(x!==1161)rect(x-3.7,x+3.7,811,825,asphalt,.034);
        row(x,828,878,x!==1398);row(x,903,955,x!==1398);
        for(const z of [821,898,960])lantern(x-7,z);
      }
      for(const x of [1172,1213,1255,1281,1325,1347,1369,1389]){
        for(const z of [852,929])island(x,z,x===1281?7.2:2.5,45);
        if(x!==1281)island(x,802,14,4.9);
      }
      for(const x of [1170,1211,1247,1277,1302,1334,1370])island(x,984,10,4.9);
      for(const x of [1192,1229,1265,1290,1315,1351,1388]){
        rect(x-3.8,x+3.8,967,1014,asphalt,.038);
        for(let i=0;i<2;i++)for(const s of [-1,1])rect(x+s*(1.2+i*1.5),x+s*(1.4+i*1.5),970,975,white,.057);
      }
      for(const x of [1223,1335])plate(x,821,3.1,13,'P    T4 地面停车场','SURFACE   PARKING');
      for(const x of [1203,1296,1379])plate(x,887,3.2,10.5,'↑   航站楼   ·   出发','TERMINAL   4');
      for(const x of [1458,1513,1586]){
        rect(x-6,x+6,792,817,asphalt,.041);rect(x-6,x+6,988,1009,asphalt,.041);
      }
      for(const [j,z] of [825,851,874,916,944,971].entries()){
        const name=j<3?'空港快线':'旅游大巴';
        for(const x of [1485,1555]){
          station(x,z,name+'   ·   0'+(j+1)+' 站台');
          for(const s of [-1,1])if(seed(x+s,z)>.18)bus(x+s*8,z+5,s>0?blue:sea);
          for(let i=-2;i<=2;i++)rect(x+i*8.5,x+i*8.5+.15,z+2.5,z+7.84,white,.053);
        }
        for(const x of [1443,1520,1602]){island(x,z,5.2,13.5);lantern(x,z+8.2);}
      }
      for(const x of [1192,1246,1303,1387,1470,1528,1590]){
        island(x,777,26,2.9);lantern(x-14.4,777);
      }
      for(const x of [1340,1370,1404])for(let i=0;i<27;i++)rect(x-2,x+2,764+i*1.16,764.56+i*1.16,white,.105);
    }
    if(west)garden();else east();
    // T3 斜拉式挑檐，T4 两翼连片玻璃天窗、金属分缝与起伏的银白屋脊。
    const ends=west?[[-497,-441,512,593,14]]:[[1196,1316,644,752,16],[1428,1594,640,752,16]];
    for(const [a,d,f,z,h] of ends){
      const w=d-a,x=(d+a)*.5,depth=z-f,zc=(f+z)*.5;
      const top=u=>h+1.4+3.55*Math.sin(Math.PI*(u-a)/w);
      for(let u=a;u<d;u+=8){
        const next=Math.min(u+8,d),y=top(u),y1=top(next);
        let last=f-1;
        for(const [p,col] of [[zc-depth*.29,white],[zc-depth*.11,glass],[zc+depth*.11,'#cbd9df'],[zc+depth*.29,glass],[z+3,white]]){
          k.panel([[u,y,last],[u,y,p],[next,y1,p],[next,y1,last]],col);
          last=p;
        }
        beam(u,y+.11,f-1,u,y+.11,z+3,.14,steel,4);
        k.panel([[u,h,z+3],[u,y,z+3],[next,y1,z+3],[next,h,z+3]],steel);
        k.panel([[u,h,f-1],[u,y,f-1],[next,y1,f-1],[next,h,f-1]],steel);
        light.beam(u,y,z+3.05,next,y1,z+3.05,.23,lamp,4);
        b(u,0,z+.64,.27,h,.56,white);
        for(let j=0;j<3;j++)b(u+.65+j*.56,1.01,z+.89,.106,h-2,.46,steel);
        if(u+6<d){
          glow(u+4.6,z+3,7.4,5);
          for(const h0 of [5.55,h-3.67])if(seed(u,h0)>.18)light.box(u+4.6,h0,z+.74,3.55,1.05,.069,h0<9?lamp:'#adf2f2');
          b(u+4.6,.24,z+.62,4.38,3.42,.67,ink);
          b(u+4.6,3.66,z+1.46,5.14,.32,2.3,white);
          light.box(u+4.6,3.56,z+2.4,4.85,.16,.36,cream);
        }
      }
      for(const u of [a,d])b(u,h,zc,.28,1.46,depth+1,white);
      for(const h0 of [4.4,h-1])light.box(x,h0,z+.93,w,.31,.38,cream);
      sign(x,8.68,z+.98,Math.min(w*.78,54),3.25,id+'   厦门高崎国际机场',tint,white,0,'XIAMEN   GAOQI   INTERNATIONAL   AIRPORT');
    }
    const a=west?-681:1316,d=west?-497:1428,w=d-a;
    b((a+d)/2,5.05,z0+8.12,w,.36,1.65,white);
    light.box((a+d)/2,4.97,z0+8.8,w,.21,.33,lamp);
    for(let u=a+5;u<d;u+=12){
      glow(u,z0+5.8,10,7);
      const y=16.44+2.4*Math.sin(Math.PI*(u-a)/w);
      beam(u,y,z0+1.95,u,5.31,z0+8.72,.099,white,5);
      beam(u,y,z0+1.95,u+4.73,5.31,z0+8.72,.067,steel,4);
      light.beam(u,y-.25,z0+2.08,u+11.91,16.19+2.4*Math.sin(Math.PI*(u+11.91-a)/w),z0+2.08,.176,cream,5);
      b(u,13.56,z0-75,3.5,.72,11.4,white);
      for(let j=-1;j<=1;j++)t(u,14.28,z0-75+j*3.5,1.31,.24,metal,8);
    }
    for(const x of [c-34,c,c+34]){
      b(x,5.42,z0+8.31,7.22,1.42,.25,tint);
      sign(x,5.49,z0+8.46,7.16,1.27,x===c?'↑  出发  DEPARTURES':'到达出口  ARRIVALS',tint,white);
    }
    k.flush();cars.flush();light.flush();
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(shade,3));geo.setIndex(indices);
    const pools=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,
      blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}));
    pools.material.userData.noToy=true;pools.material.forceSinglePass=true;root.add(pools);
    const base=k.root.children[0].material,cm=cars.root.children[0].material;
    base.polygonOffset=cm.polygonOffset=true;base.polygonOffsetFactor=-1;base.polygonOffsetUnits=-2;
    const set=({night=0})=>{
      pools.visible=night>.02;pools.material.opacity=night*.69;
      for(const m of [base,cm])m.color.setRGB(1-night*.76,1-night*.72,1-night*.62);
      light.root.children[0].material.color.setRGB(1,1,1-night*.1);
    };
    set({night:ctx.U?.uNight?.value||0});(ctx.onTod??=[]).push(set);
    let timer=0;
    ctx.onFrame.push(dt=>{
      if((timer-=dt)>0)return;timer=.34;
      const p=ctx.camera.position,dist=(p.x-ox)**2+(p.z-oz)**2+p.y*p.y;
      root.visible=dist<2600**2;cars.root.visible=dist<1120**2;
    });
  }
}

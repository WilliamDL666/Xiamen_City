// 中山医院新门急诊综合楼。开放窗、智慧终端和综合服务中心参考
// https://xm.fjsen.com/2025-02/19/content_31844746.htm 及院方就医指南。
// 门诊层将多个楼层的诊间和采血压缩进同层，尺寸、分区供游戏步行，不作线下导览。
import {slidingDoor} from './zs_site.js?v=1012';
import {makeToy} from './toy.js?v=1012';
import {compactFigure} from './street_twin.js?v=1012';
import {bounce} from './arcade_kit.js?v=1012';

export function buildHall(ctx, I, room) {
  const clinic=room==='clinic',T=ctx.THREE,points=[],pi=Math.PI;
  const {box:b,panel,tube:t,turn,beam,oval,sign,stop,person,plant}=I;
  const w=clinic?18:20,d=clinic?12:15,H=clinic?3.65:4.3;
  const stone='#faf5eb',pearl='#e7eff2',pale='#d5e3e4',steel='#9cafb8',coal='#273e4e',
    blue='#145672',cyan='#138a99',teal='#248779',aqua='#8bd5d0',cream='#fff5db',
    oak='#e7bb8a',walnut='#b58156',light='#fffdf3',amber='#eea042',ink='#112f49';
  const point=(id,x,z,label,r=1.65)=>points.push({id,x,z,label,r});
  const flat=(x,y,z,W,D,c,k=1)=>panel([[x-W/2,y,z-D/2],[x+W/2,y,z-D/2],[x+W/2,y,z+D/2],[x-W/2,y,z+D/2]],c,k);
  const stops=(x,z,W,D)=>stop(x,z,W,D,H);
  const place=(x,z,v,a=0,s=false)=>{
    person(x,z,v,a,s,0);shadow(x,z,.7,.52);
    if(!s)stop(x,z,.38,.35,1.75);
  };
  // 共享地坪材质：砖缝、日光投影、灯池、墙角和家具的接触阴影，均在建场时绘制一次。
  function art(W,H,draw,geo,x,y,z,rx=0,ry=0){
    const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
    draw(canvas.getContext('2d'));
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const m=new T.MeshBasicMaterial({map,toneMapped:false});m.userData.noToy=true;
    const mesh=new T.Mesh(geo,m);mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,0);
    I.root.add(mesh);
    return mesh;
  }
  let floor;
  function paving(g) {
    floor=g;
    g.scale(48,48);g.translate(w,d);
    g.fillStyle='#c4cecc';g.fillRect(-w,-d,2*w,2*d);
    for(let x=-w;x<w;x++)for(let z=-d;z<d;z++){
      const a=(x+2*w+z*z)%5;
      g.fillStyle=['#e1e4e3','#e4e6e6','#e2e5e5','#e8eae8','#e3e8e6'][a];
      g.fillRect(x,z,.986,.986);
    }
    for(const s of [-1,1]){
      g.fillStyle='#779fa9';g.fillRect(-w,s*(d-1),2*w,.13);g.fillRect(s*(w-1),-d,.13,2*d);
      g.fillStyle='#abc5c5';g.fillRect(-w,s*(d-1.2),2*w,.05);g.fillRect(s*(w-1.2),-d,.05,2*d);
      for(const [l,a] of [[d,false],[w,true]]){
        g.save();if(a)g.rotate(pi/2);
        const ramp=g.createLinearGradient(0,s*l,0,s*(l-1.6));
        ramp.addColorStop(0,'#39526065');ramp.addColorStop(1,'#39526000');
        g.fillStyle=ramp;g.fillRect(-w,-w,2*w,2*w);g.restore();
      }
    }
    for(let x=-w+2;x<w;x+=4)for(let z=-d+2;z<d;z+=4){
      const l=g.createRadialGradient(x,z,0,x,z,2.9);
      l.addColorStop(0,'#fffcec93');l.addColorStop(1,'#fffcec00');
      g.fillStyle=l;g.fillRect(x-3,z-3,6,6);
    }
    // 石材嵌线和沿主通道的导向色带。
    for(const s of [-1,1]){
      const x=clinic?4.15:3.1,top=clinic?.4:-6.1;
      g.beginPath();g.moveTo(x*s,d);g.lineTo(x*s,top+1);
      g.quadraticCurveTo(x*s,top,(x+1)*s,top);g.lineTo(s*(w-2),top);
      g.strokeStyle='#83bbb9';g.lineWidth=.13;g.stroke();
      g.strokeStyle='#d7eeed';g.lineWidth=.056;g.stroke();
    }
    if(!clinic){
      for(const x of [-12,12])for(let i=0;i<3;i++){
        g.fillStyle='#e3b771';g.fillRect(x-5+i*3.55,-8.27,3.1,.11);
      }
      g.beginPath();g.ellipse(0,1.4,4.5,2.7,0,0,2*pi);
      g.fillStyle='#c1dcde';g.fill();g.strokeStyle=teal;g.lineWidth=.07;g.stroke();
    }
  }
  art(w*96,d*96,paving,new T.PlaneGeometry(2*w,2*d),0,.007,0,-pi/2);
  function shadow(x,z,W,D) {
    const g=floor;g.save();g.translate(x,z);g.scale(W*.88+.16,D*.88+.16);
    const l=g.createRadialGradient(0,0,0,0,0,1);
    l.addColorStop(0,'#1e394a73');l.addColorStop(.55,'#253c4a39');l.addColorStop(1,'#465f6800');
    g.fillStyle=l;g.fillRect(-1,-1,2,2);g.restore();
  }
  const pots=(x,z,size=1)=>{plant(x,0,z,size);shadow(x,z,size,size);stop(x,z,.8*size,.8*size);};
  function wall(x,z,W,D,h=H,block=true){
    b(x,0,z,W,h,D,stone);
    if(block)stops(x,z,W,D);
    for(const [y,h,c] of [[0,.14,'#78929d'],[.14,.77,'#d1e4e3'],[.91,.03,pearl],[.94,.07,'#589ca1'],[1.01,.015,steel]]){
      b(x,y,z,W+.02,h,D+.02,c);
    }
    const along=W>D,N=along?W:D;
    for(let i=1.2;i<N-.12;i+=1.2)b(x+(along?i-N/2:0),.15,z+(along?0:i-N/2),along?.012:W+.025,h-.15,along?D+.025:.012,'#d5d7cf');
    shadow(x,z,W+.11,D+.11);
  }
  function ceiling(x,z,W,D,y=H){
    flat(x,y,z,W,D,'#ececec');
    for(let u=x-W/2+.75;u<x+W/2;u+=.75)flat(u,y-.003,z,.011,D,'#c3c9ca');
    for(let v=z-D/2+.75;v<z+D/2;v+=.75)flat(x,y-.004,v,W,.011,'#c3c9ca');
    for(let u=x-W/2+1.5;u<x+W/2-.5;u+=3)for(let v=z-D/2+1.5;v<z+D/2-.5;v+=3){
      flat(u,y-.018,v,.7,1.38,'#bcc9cc');flat(u,y-.022,v,.63,1.3,light,1.6);
      if((u+v)%2===0)for(let i=0;i<5;i++)flat(u+.52,y-.009,v+i*.05,.17,.02,'#81959d');
    }
  }
  wall(0,d+.1,w*2,.2,H,false);wall(0,-d-.1,w*2,.2,H,false);
  for(const s of [-1,1])wall(s*(w+.1),0,.2,d*2,H,false);
  // 医护与玩家使用同一款骨骼和服饰，三套诊区服装按岗位合批。
  const staffJobs=[[],[],[]];
  function staff(x,z,v=0,yaw=0){
    staffJobs[v].push([x,z,yaw]);shadow(x,z,.78,.52);
  }
  function seats(x,z,n,people=[],a=-1){
    const W=n*.645;
    shadow(x,z,W,.87);stop(x,z,W,.73,1.15);
    b(x,.295,z,W-.18,.09,.12,'#6c8995');
    for(const s of [-1,1]){
      const u=x+s*(W*.5-.25);
      b(u,.035,z,.06,.29,.075,steel);b(u,.017,z,.11,.05,.59,steel);
    }
    for(let j=0;j<n;j++){
      const u=x+(j-(n-1)*.5)*.645,shade=(j%5===0?'#73b7b6':'#4a8ea9');
      b(u,.39,z,.59,.076,.56,shade);
      b(u,.46,z-a*.24,.58,.386,.08,shade);
      b(u,.82,z-a*.24,.56,.05,.081,shade);
      for(const s of [-1,1]){
        b(u+s*.295,.415,z-.16*a,.026,.178,.038,steel);
        b(u+s*.295,.585,z,.027,.033,.377,'#c4ced0');
      }
      if(people[j]!=null) place(u,z-.04*a,people[j],a>0?0:pi,true);
    }
  }
  function lifts(z,a){
    b(0,0,z,8.7,H,.3,pale);stops(0,z,8.7,.36);
    const theta=a===1?0:pi;
    for(let j=-1;j<=1;j++){
      const x=2.72*j;
      b(x,0,z+.16*a,2.07,2.58,.1,steel);b(x,0,z+.23*a,1.87,2.47,.091,coal);
      for(const s of [-1,1]){
        b(x+s*.446,0,z+.281*a,.874,2.39,.044,'#b9c9d1');
        b(x+s*.446,.07,z+.305*a,.843,2.3,.014,'#cdd8dc');
        b(x+s*.842,.07,z+.318*a,.025,2.3,.018,pearl);
      }
      sign(x,2.72,z+.17*a,.69,.21,(j?'▼  01':'▲  01'),ink,'#9eecda',theta);
      b(x+1.178*a,.98,z+.17*a,.16,.44,.04,steel);
      sign(x+1.178*a,1.055,z+.2*a,.12,.24,'▲',coal,light,theta);
    }
    sign(0,H-.7,z+.17*a,5.1,.57,clinic?'直达电梯    门诊大厅':'直达电梯    诊区 · 检验',blue,light,theta,'ELEVATORS');
    point('lift',0,z+1.65*a,'乘坐电梯',2.55);
  }
  function pc(x,y,z) {
    b(x,y,z,.25,.015,.144,coal);b(x,y,z,.039,.22,.039,coal);
    b(x,y+.125,z,.48,.295,.045,coal);b(x,y+.146,z-.026,.447,.25,.006,'#bfebfa');
    for(let j=0;j<4;j++)b(x-.04,y+.18+j*.05,z-.031,.28,.014,.004,'#69bdd2');
    b(x,y+.23,z+.024,.115,.038,.01,'#86adb9');b(x,y,z-.16,.36,.019,.104,steel);
    b(x+.265,y,z+.132,.114,.191,.076,ink);
    sign(x+.265,y+.062,z+.173,.104,.098,'刷脸',blue,light);
    oval(x+.266,y+.171,z+.173,.011,.011,.008,aqua);
  }
  function kiosk(x,z) {
    shadow(x,z,1.25,.9);stop(x,z,.83,.59);
    b(x,0,z,.836,.071,.62,steel);b(x,.07,z,.781,1.689,.51,pearl);
    b(x,.75,z+.26,.7,1.01,.045,'#246877');
    sign(x,1.56,z+.29,.62,.106,'自助服务',teal,light);
    b(x,.959,z+.29,.618,.53,.015,light);
    for(let i=0;i<4;i++)sign(x+(i%2?1:-1)*.142,1.02+Math.floor(i/2)*.212,z+.303,.27,.184,
      ['缴费','报告','挂号','签到'][i],[cyan,amber,teal,blue][i],light);
    b(x,.83,z+.304,.64,.04,.242,stone);
    for(const [u,y,W] of [[0,.04,.15],[-.15,.16,.22],[.201,.24,.102]])b(x+u,y+.45,z+.27,W,.063,.06,coal);
    b(x,.098,z+.269,.434,.148,.053,steel);b(x,.112,z+.3,.404,.113,.012,ink);
    oval(x,1.7,z+.288,.036,.036,.018,coal);oval(x,1.7,z+.301,.015,.015,.011,aqua);
  }
  function medicalRack(x,z,lab){
    b(x,0,z,2.46,2.19,.37,'#d3e1e1');
    for(let i=0;i<5;i++){
      const y=.34+i*.36;
      b(x,y,z+.2,2.45,.052,.45,stone);
      for(let j=0;j<12;j++){
        const u=x+(j-5.5)*.189,color=[cyan,amber,'#d6755b',blue,'#75b26d'][(i*4+j*3)%5];
        if(lab&&j%3===1){
          t(u,y+.05,z+.28,.076,.207,pearl,8);t(u,y+.25,z+.28,.067,.043,color,8);
        }else{
          b(u,y+.057,z+.28,.143,.145+.034*((i+j*2)%4),.177,light);
          b(u,y+.1,z+.372,.145,.07,.008,color);
        }
      }
    }
  }
  // 所有窗口均为开放式，诊间终端另带刷脸模块。采血窗用分隔翼、软托和带帽试管。
  function counter(x,z,type){
    const lab=type==='lab',rx=type==='rx',W=11.85,s=lab?cyan:rx?teal:blue;
    const names=lab?['采血  01','采血  02','采血  03','标本接收']:rx?['取药  01','取药  02','取药  03','药学咨询']:['挂号  01','挂号  02','缴费  03','医保咨询'];
    b(x,0,z,W,.839,.683,pale);b(x,.01,z,W+.017,.16,.693,steel);
    b(x,.738,z,W+.014,.088,.7,s);b(x,.835,z,W+.17,.075,.859,stone);
    b(x,2.14,z,W+.16,H-2.14,.87,stone);flat(x,2.135,z,W+.16,.88,light);
    b(x,2.21,z,W+.18,.497,.924,s);
    stops(x,(z-d)*.5+.19,W+.19,z+d+.66);shadow(x,z,W,.95);
    for(const a of [-1,1])wall(x+a*(W/2+.06),(-d+z)*.5,.16,z+d+.56);
    for(let i=0;i<4;i++){
      const u=x+(i-1.5)*2.876;
      sign(u,2.226,z+.473,2.69,.445,names[i],s,light);
      b(u,1.92,z-.12,1.64,.22,.076,coal);
      sign(u,1.933,z-.075,1.61,.18,'正在服务   '+(lab?'C':rx?'B':'A')+(25+i),ink,'#9ef4d8');
      pc(u+.63,.912,z);
      if(i!==3||lab)staff(u,z-.72,(lab||i===2)?0:1);
      b(u-1.43,.91,z,.055,1.228,.58,pale);
      if(lab){
        b(u,.91,z,.51,.086,.294,'#74acbe');
        b(u-.546,.918,z,.368,.11,.17,'#a6d2d1');
        for(let j=0;j<6;j++)t(u-.68+j*.054,1.01,z,.023,.073,[teal,'#b36f93',amber][j%3],8);
        if(i!==3){
          t(u,.015,z+.76,.192,.075,coal);
          t(u,.052,z+.76,.045,.361,steel);t(u,.415,z+.76,.217,.075,'#6297a4',18);
          stop(u,z+.76,.405,.405,.5);
        }
      }else{
        b(u-.36,.915,z,.35,.031,.253,rx?aqua:pearl);
        if(rx)for(let j=0;j<2;j++)b(u-.396,.952+j*.059,z,.18,.053,.113,j?light:'#6ab19a',j*.18);
        else b(u-.51,.935,z,.023,.019,.172,ink,.63);
      }
      if(rx||lab) medicalRack(u,-d+.24,lab);
      else{
        b(u,0,-d+.42,2.75,1.03,.69,'#b8cfd1');
        for(let j=-1;j<=1;j++)b(u+.9*j,.07,-d+.778,.88,.93,.04,stone);
        for(let j=0;j<9;j++)b(u-.947+j*.13,1.03,-d+.45,.099,.36,.29,[blue,aqua,'#88adbd'][j%3]);
      }
    }
    sign(x,2.83,z+.444,6.5,.69,lab?'采血中心':' '+(rx?'门诊药房':'挂号收费'),stone,s,0,lab?'BLOOD COLLECTION':rx?'OUTPATIENT PHARMACY':'REGISTRATION & PAYMENT');
  }
  // 室内装饰画延用厦门的水色、白鹭、桥与城市山形；楼层大厅共用一幅画。
  function mural(x,y,z,W,h,a=0,display=false){
    art(1024,256,g=>{
      const l=g.createLinearGradient(0,0,0,256);
      l.addColorStop(0,'#73bfd8');l.addColorStop(.6,'#fff6db');l.addColorStop(1,'#70c1ca');
      g.fillStyle=l;g.fillRect(0,0,1024,256);
      g.fillStyle='#ffdc93';g.beginPath();g.arc(720,91,40,0,pi*2);g.fill();
      for(let i=0;i<3;i++){
        g.fillStyle=['#98c5c9','#70adbb','#428293'][i];g.beginPath();
        for(let j=0;j<=1024;j+=7)g.lineTo(j,131+i*15+Math.sin(j*.014+i)*17+8*Math.sin(j*.038+i*4));
        g.lineTo(1024,176);g.lineTo(0,176);g.fill();
      }
      g.strokeStyle='#fffcef';g.lineWidth=5;
      g.beginPath();g.moveTo(0,196);g.quadraticCurveTo(300,138,550,185);g.lineTo(1024,182);g.stroke();
      g.lineWidth=2;
      for(let i=0;i<35;i++){const u=i*31;g.fillStyle='#fffee991';g.fillRect(u,189+i%4*14,18+Math.sin(i)*10,3);}
      for(const x of [236,324]){
        g.fillStyle='#247394';g.beginPath();g.moveTo(x,175);g.lineTo(x+8,56);
        g.quadraticCurveTo(x+53,68,x+54,175);g.fill();g.stroke();
        for(let j=0;j<11;j++)g.fillRect(x+75,130+j*4,j*2,3);
      }
      for(let i=0;i<7;i++){
        const u=483+46*i,v=58+13*Math.sin(i*1.9);
        g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+7,v-1,u+12,v+6);
        g.quadraticCurveTo(u+14,v-1,u+25,v-6);g.stroke();
      }
      if(display){
        g.fillStyle=ink;g.font='bold 42px Microsoft YaHei';g.fillText('厦门大学附属中山医院',386,122);
        g.font='bold 18px Microsoft YaHei';g.fillText('Z H O N G S H A N   H O S P I T A L',386,150);
      }
    },new T.PlaneGeometry(W,h),x,y,z,0,a);
  }
  // 扶梯从一层净空上升至环廊，玻璃扶手和踏板沿同一条斜线。
  function escalator() {
    const x=5.85,z=2.4,n=34,run=10.4,rise=4.68;
    stops(x,z-run/2,2.31,run+.5);shadow(x,z-run/2,2.42,run);
    for(let j=0;j<n;j++){
      const y=(j+1)*rise/n,v=z-(j+.5)*run/n;
      b(x,y-.23,v,1.93,.23,run/n+.014,'#778f9a');
      b(x,y-.011,v+run/n*.45,1.94,.017,.026,'#ffdb65');
      for(let k=-3;k<=3;k++)b(x+.21*k,y,v,.021,.001,run/n,'#627782');
    }
    for(const s of [-1,1]){
      const u=x+s*1.022;
      panel([[u,-.13,z],[u,rise-.13,z-run],[u,rise+.857,z-run],[u,.857,z]],'#b3d5de');
      for(const [y,r,c] of [[.88,.059,coal],[.78,.017,pearl],[.025,.095,steel],[-.157,.12,'#cedad9']])
        beam(u,y,z,u,y+rise,z-run,r,c,8);
      for(let j=0;j<=8;j++)b(u,j*rise/8,z-j*run/8,.057,.84,.041,steel);
      b(u,0,z+.25,.177,.876,.55,pale);
      sign(u,.41,z+.53,.17,.23,'↑',teal,light);
    }
    panel([[x-1,-.25,z],[x+1,-.25,z],[x+1,rise-.25,z-run],[x-1,rise-.25,z-run]],'#afbec0');
    point('escalator',x,z+1.43,'乘扶梯前往诊区',1.5);
  }
  function atrium(){
    // 两层通高门厅，两侧靠窗回廊。
    ceiling(-14,0,12,30);ceiling(14,0,12,30);ceiling(0,-11.5,16,7);ceiling(0,12.5,16,5);
    for(const [x,z,W,D] of [[-14,0,12,30],[14,0,12,30],[0,-11.5,16,7],[0,12.5,16,5]]){
      b(x,H,z,W,.38,D,pale);b(x,H+.034,z,W+.03,.055,D+.03,cream);
      b(x,H+.29,z,W+.03,.085,D+.03,light);
    }
    function rail(x,z,len,along){
      const L=along?len:.09,D=along?.09:len;
      b(x,5.64,z,L,.072,D,steel);
      b(x,4.686,z,L,.08,D,pearl);
      for(let i=0;i<=len;i+=1)b(x+(along?i-len/2:0),4.68,z+(along?0:i-len/2),.043,1,.048,steel);
    }
    rail(-8,1,18,false);rail(8,1,18,false);rail(0,10,16,true);rail(-1.75,-8,12.5,true);
    for(const s of [-1,1]){
      for(let i=-1;i<=1;i++){
        const x=s*8.4,z=1+8*i;
        b(x,0,z,1.03,8.83,1.03,'#c3b5a2');
        for(const [y,h,r,c] of [[0,.16,.556,steel],[.16,.18,.52,pale],[3.97,.22,.55,pearl],[4.15,.134,.65,light],[8.52,.27,.57,light]])
          b(x,y,z,r*2,h,r*2,c);
        shadow(x,z,1.62,1.62);stops(x,z,1.08,1.08);
        sign(x,1.74,z+.512,.63,.71,'1F',blue,light);
      }
      b(s*16,4.62,1,.25,4.4,28,pearl);
      for(let i=-3;i<4;i++){
        b(s*15.81,5.24,i*3.9, .23,2.36,3.63,'#8ec5d7');
        for(let j=-1;j<2;j++)b(s*15.68,5.24,i*3.9+j*1.08,.071,2.36,.04,stone);
      }
      b(0,4.62,s*12.92,33,4.6,.4,stone);
    }
    for(const s of [-1,1]){
      b(s*3.89,0,-7.98,1.14,8.73,1.21,'#c4b5a0');stops(s*3.89,-7.98,1.14,1.21);
      shadow(s*3.89,-7.98,1.56,1.71);
      b(s*3.89,.36,-7.361,.35,.163,.035,light);
      sign(s*3.89,.37,-7.333,.31,.122,'↑',teal,light);
    }
    b(0,4.82,-7.78,6.72,2.97,.243,coal);
    mural(0,6.31,-7.64,6.55,2.84,0,true);
    flat(0,8.91,0,40,30,stone);
    flat(0,8.85,1,14,17,'#dddcd2');
    for(let x=-7;x<=7;x+=2){
      flat(x,8.82,1,.236,17,cream,1.25);
      for(let z=-7;z<=9;z+=2)flat(x+.93,8.81,z,.228,.228,light,1.5);
    }
    for(const s of [-1,1])for(let i=0;i<14;i++)b(s*(7.25+.152*i),8.61,1,.082,.27,17,oak);
    for(let i=-3;i<=3;i++){
      b(i*1.7,4.68,-10.34,1.55,3.57,.32,'#a8d3da');
      if(i%2===0)person(i*1.7,-9.3,3+i,.1*i,false,4.68);
    }
    escalator();
  }
  function front(){
    const slide=slidingDoor(T,I.root,0,14.49,1.57,cyan,true);
    I.tick(dt=>{const p=ctx.__P;slide(p.x-I.s.X,p.z-I.s.Z,p.y-I.s.Y,dt);});
    // 通高门头、双扇自动门、安全贴、侧窗遮阳格栅。
    for(let i=-9;i<=9;i++){
      const x=i*2.05;
      b(x,.36,14.887,1.984,3.554,.095,'#abd3dd');
      b(x,.36,14.818,1.976,1.15,.045,'#bcd5d0');
      b(x,.36,14.785,1.96,.08,.091,steel);
      b(x,.36,14.79,.027,3.55,.052,stone);
    }
    for(const s of [-1,1]){
      b(s*2.348,0,14.69,1.57,2.86,.113,coal);
      b(s*2.348,.068,14.6,1.49,2.71,.041,'#d9eced');
      b(s*2.348,1.17,14.55,1.53,.18,.034,cyan);
      sign(s*2.348,1.18,14.524,1.28,.16,'自动门   请留意',cyan,light,pi);
      b(s*1.621,0,14.64,.052,2.84,.148,steel);
      b(s*1.175,.021,13.6,.062,.009,2.31,aqua);
      b(s*.181,.023,13.72,.48,.009,.094,light,s*.61);
      pots(s*3.86,13.94,1.28);
    }
    b(0,2.78,14.66,6.36,.73,.35,teal);
    sign(0,2.88,14.451,6.3,.566,'出 口    ↑    湖滨南路',teal,light,pi,'EXIT    HUBIN SOUTH ROAD');
    flat(0,.014,13.65,6.31,2.5,'#6f8c95');
    point('exit',0,13.63,'返回街道',2.04);
  }
  function reception(){
    // 两端圆弧形导诊台，木格栅、双工位与醒目的环形顶灯。
    const z=1.44;
    shadow(0,z,6.9,2.9);stops(0,z,5.91,2.13);
    for(const [y,h,W,D,c] of [[0,.15,4,1.938,coal],[.13,.715,4,2,oak],[.85,.045,4,2.05,cyan],[.896,.083,4,2.14,light]]){
      b(0,y,z,W,h,D,c);
      for(const s of [-1,1])t(s*W*.5,y,z,D*.5,h,c,28);
    }
    for(let j=-20;j<=20;j++) b(j*.1,.16,z+1.004,.038,.69,.015,walnut);
    sign(0,.309,z+1.027,2.99,.426,'综合服务中心',teal,light,0,'INFORMATION');
    for(const s of [-1,1]){
      pc(s*.776,.983,z+.645);staff(s*1.17,z,0);
      t(s*1.86,5.21,z,.019,3.64,steel);
      pots(s*3.31,z+.08,1.15);
    }
    // 顶部导视照明。
    turn(0,4.79,z,[[0,0,cream],[3.09,0,cream],[3.17,.078,teal],[3.17,.41,cyan],[3.13,.46,pearl],[0,.46,light]],50,.47);
    for(const s of [-1,1]){
      sign(0,4.83,z+s*1.51,4.67,.365,'综合服务中心   INFORMATION',teal,light,s===1?0:pi);
      sign(s*4.65,3.075,4.12,3.53,.528,s<0?'↖  挂号 · 收费':'取药 · 扶梯  ↗',blue,light,0,s<0?'REGISTRATION & PAYMENT':'PHARMACY & ESCALATOR');
      for(const v of [-1,1]) t(s*4.65+v*1.352,3.603,4.12,.016,5.24,steel);
    }
    // 玻璃咨询台、导诊手册和自助分诊屏，导向带连接入口与柜台。
    for(const s of [-1,1]){
      for(let j=0;j<3;j++)flat(s*(1.03+j*.082),.015,8.068,.037,8.56,amber);
      for(let j=0;j<=5;j++)for(let k=0;k<=3;k++)t(s*(.948+j*.08),.015,3.82+k*.08,.023,.014,amber,7);
      b(s*1.583,1.01,z+.51,.59,.48,.04,'#95c9d7');
      for(let j=0;j<3;j++){
        const x=s*(1.388+.188*j);
        b(x,.981,z+.727,.158,.206+.048*j,.035,[cyan,blue,teal][j]);
        b(x,1.058,z+.754,.128,.051,.011,cream);
      }
      b(s*1.58,.98,z+.793,.596,.074,.06,steel);
      b(s*1.58,1.039,z+.807,.596,.043,.037,light);
    }
    b(0,.984,z+.624,.23,.122,.19,steel);
    b(0,1.062,z+.668,.592,.373,.06,ink);
    sign(0,1.098,z+.702,.548,.303,'门诊导览',blue,light,0,'DIRECTORY');
    point('help',0,3.72,'询问导诊台',1.65);
  }
  function hall(){
    atrium();front();lifts(-14.72,1);reception();
    counter(-12.34,-10.65,'cash');counter(12.34,-10.65,'rx');
    point('register',-15.15,-9.21,'挂号',2.82);
    point('pay',-9.48,-9.21,'缴费',2.78);
    point('pharmacy',12.1,-9.21,'药房取药',4.42);
    for(const s of [-1,1]){
      for(const x of [11.49,16.27]){
        seats(s*x,-3.09,5,x<13?[s>0?3:6,null,7]:[2,null,null,4]);
        seats(s*x,-1.41,5,x<13?[null,8,null,null,2]:[1,null,null,15]);
      }
      pots(s*18.819,-2.168,1.44);pots(s*5.5,-11.485,1.42);
      seats(s*14.64,10.87,7,[2,null,6,null,null,12]);
      for(let j=-2;j<=2;j++)kiosk(s*13.91+j*1.087,5.03);
      sign(s*13.91,2.53,5.043,5.62,.687,'自助服务区',cyan,light,0,'SELF SERVICE');
      for(const j of [-1,1])t(s*13.91+j*2.55,3.183,5.043,.024,1.12,steel);
      place(s*12.8,6.113,s>0?8:3,pi);
      pots(s*17.43,5.057,1.2);
      for(const z of [-4,3,10]) {
        b(s*19.749,.235,z,.4,3.899,5.45,'#eed5b4');
        for(let j=-11;j<=11;j++)b(s*19.52,.294,z+j*.226,.078,3.8,.057,oak);
        stops(s*19.743,z,.6,5.45);
      }
      for(const x of [17.11,8.05])place(s*x,-9.273,s===1?4:6,pi);
    }
    mural(-19.452,2.34,3,5.26,1.7,pi/2);mural(19.452,2.34,-4,5.26,1.7,-pi/2);
    for(const s of [-1,1])point('kiosk',s*13.91,6.27,'自助挂号',2.83);
  }
  function consultation(x,num){
    // 诊室净开口 2.1 米，转身有余量。门套与科室牌锚定同一门洞。
    const z=-3,door=x;
    for(const s of [-1,1]){
      wall(x+s*2.23,z,2.33,.18);
      b(door+s*1.063,0,z,.101,2.48,.222,oak);
    }
    b(door,2.45,z,2.12,H-2.45,.184,stone);
    b(door,2.41,z,2.2,.074,.232,oak);
    b(door-1.821,0,z+.117,1.451,2.436,.054,'#dbb88e');
    b(door-1.323,1.215,z+.156,.26,.712,.024,'#a3c2c4');
    b(door-1.206,.942,z+.18,.042,.312,.05,steel);
    sign(door,2.614,z+.101,2.89,.516,num===1?'01  骨科诊室':'02  内科诊室',blue,light,0,num===1?'ORTHOPAEDICS':'INTERNAL MEDICINE');
    sign(door+1.832,1.576,z+.1,1.055,.412,'请在门外候诊',cyan,light);
    // 诊察床、可伸缩床帘折缝
    const bx=x-2.34;
    b(bx,.48,-8.739,.879,.122,2.18,steel);b(bx,.595,-8.739,.85,.13,2.163,'#8dc1c6');
    b(bx,.721,-8.739,.849,.081,2.148,light);b(bx,.795,-9.442,.69,.112,.348,pale);
    for(const s of [-1,1])for(const a of [-1,1]) t(bx+s*.343,.02,-8.74+a*.928,.039,.467,steel);
    t(bx+.629,H-.06,-8.77,.059,.04,steel);
    beam(bx+.625,H-.11,-10.243,bx+.625,H-.11,-7.31,.025,steel);
    for(let j=0;j<14;j++)b(bx+.631+.045*(j%2),.26,-10.227+j*.068,.109,H-.394,.087,j%2?'#7ab7bb':'#a5d9d8');
    shadow(bx,-8.73,1.137,2.78);stops(bx,-8.93,1.5,2.732);
    // 医生桌、键盘、读卡器、血压计、病例架、带洗手池的收纳柜
    const u=x+1.036;
    b(u,.751,-8,2.584,.069,.832,oak);b(u,.135,-8,2.37,.606,.16,'#c3dadc');
    for(const s of [-1,1])b(u+s*1.18,0,-8,.116,.77,.778,pearl);
    pc(u+.535,.82,-8);
    b(u-.576,.819,-8,.39,.104,.288,pearl);
    sign(u-.576,.852,-7.852,.26,.056,'118    79',ink,aqua);
    t(u+.027,.821,-7.854,.068,.125,cyan);
    for(let i=0;i<3;i++)t(u+.01*i,.928,-7.843,.007,.09+.021*i,i?blue:amber);
    staff(u,-8.921,num===1?2:1);
    shadow(u,-8.497,2.7,1.592);stops(u,-8.465,2.619,1.92);
    seats(u+1.404,-6.825,1);
    b(x+.3,0,-11.436,5.211,.872,.811,'#7dabad');b(x+.3,.87,-11.436,5.35,.062,.863,light);
    for(let j=-3;j<=3;j++){
      b(x+.3+j*.736,.096,-11.024,.71,.679,.037,'#cae6e6');b(x+.3+j*.736,.679,-10.994,.24,.027,.038,steel);
    }
    t(x,.932,-11.456,.32,.087,steel,21,.72);t(x,1.02,-11.456,.29,.01,pale,21,.72);
    t(x,.937,-11.789,.026,.342,steel);beam(x,1.272,-11.79,x,1.272,-11.53,.025,steel);
    medicalRack(x+1.7,-11.721,false);stops(x+.3,-11.439,5.43,.869);
    sign(x-1.165,1.6,-11.975,1.856,.72,'请保持手卫生',pale,blue,0,'HAND HYGIENE');
    point(num===1?'bone':'doctor',x+.458,-6.601,num===1?'01 骨科 · 就诊':'02 内科 · 就诊',1.612);
  }
  function diagnostics(){
    ceiling(0,0,36,24);lifts(11.746,-1);
    for(const x of [-11.2,-4.4])wall(x,-7.5,.18,9);
    consultation(-14.6,2);consultation(-7.8,1);
    counter(11,-7.42,'lab');
    point('lab',10.93,-5.671,'采血检验',3.61);
    // 候诊报到与呼叫屏。
    b(.07,0,-5.618,5.19,.921,.855,pale);b(.07,.915,-5.618,5.39,.068,.929,stone);
    stops(.07,-6.093,5.39,1.969);
    sign(.07,.235,-5.182,3.557,.501,'门诊分诊台',blue,light,0,'RECEPTION');
    pc(-1.116,.985,-5.611);staff(-.548,-6.456);
    pc(.993,.985,-5.611);staff(1.61,-6.456,1);
    point('help',0,-3.992,'询问分诊台',1.61);
    b(.071,1.993,-6.19,5.4,1.365,.134,coal);
    for(const s of [-1,1])t(s*2,3.25,-6.19,.023,.392,steel);
    sign(.07,2.972,-6.104,5.277,.32,'诊间动态     OUTPATIENT',cyan,light);
    for(let i=0;i<3;i++){
      sign(.071,2.067+i*.298,-6.101,5.281,.29,['采血中心       C025      C026','内科  02        A018      A019','骨科  01        A023      A024'][i],i%2?ink:blue,light);
    }
    mural(0,1.955,-11.977,7.652,2.487);
    for(const s of [-1,1]){
      for(let i=0;i<3;i++){
        seats(8.157*s,2.01+i*1.52,5,i===1?[3,null,null,7]:[null,9,null,2]);
        seats(13.7*s,2.01+i*1.52,5,i===2?[8,null,5]:[null,10]);
      }
      pots(16.546*s,4.51,1.33);pots(s*4.966,10.274,1.384);
      for(let i=0;i<3;i++)kiosk(s*11+(i-1)*1.1,8.691);
      point('kiosk',s*11,9.912,'自助挂号',1.66);
      sign(11*s,2.257,8.691,3.57,.464,'自助服务区',cyan,light);
      for(const j of [-1,1])t(s*11+j*1.31,2.721,8.691,.022,H-2.721,steel);
      for(let j=-1;j<=1;j++){
        const z=1.726+4.386*j;
        b(s*17.892,1.32,z,.153,1.878,4.12,oak);
        b(s*17.8,1.39,z,.066,1.728,3.991,'#c1dfe8');
        for(let k=-1;k<=1;k++)b(s*17.743,1.39,z+1.024*k,.053,1.728,.05,stone);
      }
      sign(s*2.69,2.689,4.499,4.56,.51,s===1?'采血中心   ↗':'↖   门诊诊室',blue,light,0,s===1?'BLOOD COLLECTION':'CONSULTATION');
      for(const j of [-1,1])t(s*2.69+j*1.73,3.199,4.499,.024,H-3.199,steel);
    }
  }
  if(clinic)diagnostics();else hall();
  medicalStaff(T,I.root,staffJobs);
  return {spawn:[0,clinic?8:10,pi],bounds:[-w+.5,-d+.5,w-.5,d-.5],points};
}

// 分院共用医护造型，不复用候诊乘客的随机外套。
export function medicalStaff(T,root,staffJobs){
  const toy=makeToy(T,{lo:true});
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.79});bounce(mat,.86);
  staffJobs.forEach((list,i)=>{
    if(!list.length)return;
    const a=toy.chibi({av:1,face:['heart','oval','long'][i],eyes:i===2?'calm':'lash',
      hairStyle:['bun','bob','side'][i],hairColor:['#36232a','#51332f','#272229'][i],
      skin:'#f6d5c0',glasses:i===2?'gold':null,top:i===2?'blazer':'shirt',topColor:['#8fdadc','#f2f8f9','#ffffff'][i],
      bottom:'pants',bottomColor:['#cde6ed','#48778e','#324556'][i],shoeColor:'#fbfbfb'});
    a.userData.pose('idle',0);a.updateMatrixWorld(true);
    const geo=compactFigure(T,a.userData.inner,true);
    const m=new T.InstancedMesh(geo,mat,list.length),o=new T.Object3D();root.add(m);
    list.forEach(([x,z,yaw],j)=>{o.position.set(x,.01,z);o.rotation.y=yaw;o.updateMatrix();m.setMatrixAt(j,o.matrix);});
    a.userData.disposeRig?.();
  });
}

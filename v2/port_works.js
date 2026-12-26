import * as T from 'three';
import {banyan} from './native_grove.js?v=1012';
// 沙坡尾艺术西区。保留原四幅互动海报和民宿，西区手作市集沿旧厂房展开。
// 场地主题参考福建地方志《沙坡尾》、厦门文旅的彩虹墙和复古路牌。画作、店名为游戏原创。
import {streetscape,bench} from './foreshore.js?v=1012';
import {shed,bulbs} from './dock_shed.js?v=1012';

const iron=0x243d42,coral=0xc34132,chalk=0xffebbe,teal=0x297375,wood=0x9c623c,pi=Math.PI;
const stripe=[0xe64741,0xf0882f,0xfbc648,0x71ac43,0x2ca7a5,0x345fb2,0x81539f];
function lanes(k){
  const {q,fine:f,floors}=k;
  q.box(141.868,1.974,49.413,95.73,.121,43.155,0xc9a476,.174);
  q.box(143.2,1.975,73.35,12,.114,5,0xc5a275,.155);
  q.box(143.8,1.971,26.04,14.1,.134,4.63,0xd3ae7a,.175);
  floors.push((x,z)=>x>=94&&x<189.73&&z>=27.83&&z<71?2.035:
    z>71&&z<75.8&&x>137.2&&x<149.2?2.032:
    z<=27.83&&z>23.71&&x>136.75&&x<150.85?2.038:null);
  for(let z=28;z<71;z+=1.33)f.panel(141.868,2.039,z,95.231,.023,0x9a794f,.155,0,-pi/2);
  for(let x=95;x<189;x+=2.92)f.panel(x,2.04,49.413,.024,42.413,0x9a794f,.155,0,-pi/2);
  for(let x of [140.2,145.6]){
    q.box(x,2.046,51.949,.074,.023,47.99,0x624633,.18);
    for(let t=0;t<32;t++)q.box(x-.523,2.047,28.72+t*1.33,.428,.026,.342,t<6?stripe[t]:chalk,.245);
  }
  for(let j=0;j<7;j++){
    const x=141.28+.468*j;
    q.box(x,2.046,27.585,.449,.017,6.9,stripe[j],.249);
  }
}

function screen(k){
  const {q,fine:f,root,stop}=k,z=31.31;
  // 夜市照片里是可以透过的黑色钢网。两边空隙可穿行，挂字不做实体招牌。
  const steel=0x223237,x0=136,x1=149.7,x2=156.411,top=8.308;
  for(const x of [x0,x1,x2]){
    stop(x,z,.468,.662,1.96,8.58);
    q.box(x,2.401,z,.61,.718,.718,steel,.193);
    for(const t of [-1,1])q.box(x+t*.118,5.27,z,.078,6.661,.155,steel,.17);
    for(let i=0;i<12;i++)q.box(x,2.667+i*.482,z,.288,.061,.124,steel,.183);
  }
  for(const [x,y,X,Y] of [[x0,top,x2,top],[x0,6.21,x1,6.21],[x1,7.386,x2,7.386],[x1,5.348,x2,5.348],[x1,2.231,x2,2.231],[x1-1.987,5.597,x1,5.597]]){
    q.beam([x,y,z],[X,Y,z],.109,steel,.18,.134);
  }
  for(let y of [6.283,7.256,8.242])q.box(142.83,y,z+.06,13.8,.047,.056,0x42575b,.205);
  for(let x of [138.41,140.6,142.79,144.98,147.17])f.box(x,7.26,z,.052,1.99,.059,steel,.207);
  for(let j=0;j<7;j++){
    const x=150.236+j*.899;
    f.pole(x,7.761,z-.111,.03,.384,steel,.217,6);
    q.orb(x,7.963,z-.112,.105,.154,.106,chalk,1.72,1);
  }
  q.box(148.328,4.379,z-.183,2.339,4.565,.196,steel,.213);
  stop(148.33,z,2.41,.365);
  // 一个图集画钢网、灯管字和小号夜市牌，不做逐字灯光计算。
  const cv=document.createElement('canvas');cv.width=2048;cv.height=648;
  const g=cv.getContext('2d'),u=2048/(x2-x0);
  const X=x=>(x2-x)*u,Y=y=>(8.5-y)*u;
  function mesh(a,b,c,d){
    g.save();g.beginPath();g.rect(X(c),Y(d),u*(c-a),u*(d-b));g.clip();
    g.strokeStyle='rgba(25,38,44,.82)';g.lineWidth=1.55;
    for(let j=-680;j<2752;j+=14.5){
      g.beginPath();g.moveTo(j,0);g.lineTo(j+648,648);g.stroke();
      g.beginPath();g.moveTo(j,0);g.lineTo(j-648,648);g.stroke();
    }
    g.restore();
  }
  mesh(x0,6.216,x1,top);mesh(x1,2.26,x2,7.374);
  g.fillStyle='#1c353f';g.fillRect(7,Y(7.282),X(x1)-15,181);
  g.fillStyle='#203645';g.fillRect(X(149.509),Y(6.629),238,459);
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  function tube(s,x,y,size,tint,max,glow){
    g.font='400 '+size+'px "Microsoft YaHei",sans-serif';
    g.shadowColor=glow;g.shadowBlur=size>80?6:11;g.fillStyle=tint;
    g.fillText(s,X(x),Y(y),max);g.shadowBlur=0;g.fillText(s,X(x),Y(y),max);
    g.shadowBlur=0;
  }
  for(let i=0;i<4;i++)tube('艺术西区'[i],146.317-i*2.371,7.297,94,'#ffffef',151,'#ffffcf');
  tube('艺  术  西  区',153.036,6.661,72,'#fff8e4',510,'#fff4bd');
  tube('SHAPOWEI ART ZONE',153.036,6.025,36,'#ecf7ea',534,'#cdf6ff');
  tube('文  艺   |   生  活   |   街  区',153.049,5.608,23,'#ffe9bd',524,'#f4c773');
  for(let j=0;j<3;j++)tube(['SPW','ART','ZONE'][j],148.807,6.211-.538*j,39,'#adfaff',112,'#25bcff');
  for(let j=0;j<2;j++)tube('夜市'[j],147.804,6.083-j*.866,74,'#ffe2f4',84,'#f78cdc');
  g.strokeStyle='#cdffff';g.lineCap='round';g.lineWidth=9;g.shadowBlur=23;g.shadowColor='#08a8ff';
  for(const s of [-1,1]){
    g.beginPath();g.moveTo(X(148.334-s*.753),Y(2.753));g.lineTo(X(148.334+s*.495),Y(4.313));g.stroke();
    g.beginPath();g.arc(X(148.334+s*.516),Y(4.113),.336*u,0,2*pi);g.stroke();
  }
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
  const plate=new T.Mesh(new T.PlaneGeometry(x2-x0,648/u),mat);
  plate.position.set((x2+x0)/2,8.5-324/u,z-.289);
  plate.rotation.y=pi;plate.name='艺术西区 · 夜市门牌';root.add(plate);
}
function entrance(k){
  const {q,sign,stop}=k;
  screen(k);
  // 港口路牌，使用实际游览方向
  q.pole(147.377,3.866,36.436,.083,3.687,iron,.239,8);
  stop(147.377,36.436,.179);
  ['←  手作市集','音乐现场  →','画展  ↑'].forEach((name,i)=>{
    const y=5.47-i*.524,col=['#296661','#953928','#244066'][i];
    q.box(147.377,y,36.321,2.398,.487,.084,col,.24,0,0,0);
    sign(147.377,y,36.26,2.34,.425,name,'',col,'#ffe5b6',pi);
  });
}

function mural(g,w,h){
  g.fillStyle='#efbd56';g.fillRect(0,0,w,h);
  g.fillStyle='#ffecba';g.beginPath();g.arc(w*.81,h*.41,h*.301,0,2*pi);g.fill();
  for(let i=0;i<3;i++){
    g.fillStyle=['#16899d','#146477','#194764'][i];g.beginPath();
    for(let j=0;j<=56;j++){const x=w*j/56;g.lineTo(x,h*(.638+i*.124+.092*Math.sin(x*.049+i*1.53)));}
    g.lineTo(w,h);g.lineTo(0,h);g.fill();
  }
  g.save();g.translate(w*.495,h*.56);g.rotate(-.084);
  g.fillStyle='#fff2c9';g.beginPath();g.ellipse(0,0,w*.2,h*.256,0,0,2*pi);g.fill();
  g.beginPath();g.moveTo(-w*.158,-h*.018);g.lineTo(-w*.276,-h*.258);g.lineTo(-w*.245,0);g.lineTo(-w*.276,h*.276);g.closePath();g.fill();
  g.fillStyle='#204261';g.beginPath();g.arc(w*.138,-h*.062,h*.048,0,2*pi);g.fill();
  g.fillStyle='#e36c42';for(let i=0;i<4;i++)g.fillRect(-w*.12+i*w*.046,-h*.179,w*.02,h*.36);
  g.restore();
}
function halfPipe(k){
  const {q,fine:f,stop,floors}=k,x=120,z=60,h=2.066;
  const profile=t=>h+2.026*Math.min(1,Math.pow(Math.max(0,Math.abs(t)-5)/3.5,2));
  q.box(x,h-.067,z,8.178,.072,20.786,0x64726e,.147);
  for(let j=-26;j<26;j++){
    const t=.4*j,y=profile(t),p=profile(t+.4);
    q.face([[x-4,y,z+t],[x+4,y,z+t],[x+4,p,z+t+.4],[x-4,p,z+t+.4]],j%4===0?0xc17544:0xc9874e,.196);
    if(Math.abs(t)>4.534)for(let s of [-4,4])q.face([[x+s,2,z+t],[x+s,2,z+t+.4],[x+s,p,z+t+.4],[x+s,y,z+t]],teal,.18);
    if(j%3===0)q.beam([x-4,y+.004,z+t],[x+4,y+.004,z+t],.024,0x995639,.182);
  }
  floors.push((u,v)=>Math.abs(u-x)<4&&Math.abs(v-z)<10.391?profile(v-z):null);
  for(let s of [-1,1]){
    const v=z+s*10.395;
    q.box(x,3.05,v,8.1,2.09,.119,teal,.171);
    stop(x,v,8.1,.127,1.97,5.4);
    q.box(x,5.069,v,8.235,.079,.086,iron,.203);
    q.box(x,4.093,z+s*8.5,8.027,.092,.107,iron,.208);
    for(let j=0;j<=8;j++)f.box(x-4+j,4.594,v,.07,1.054,.076,iron,.212);
    for(let b of [-1,1]){
      stop(x+4*b,z+s*8.256,.091,4.346,1.95,5.309);
      q.box(x+4*b,5.042,z+s*9.418,.078,.078,2.13,iron,.223);
      f.box(x+4*b,4.502,z+s*8.365,.078,1.145,.075,iron,.23);
    }
  }
}

function booth(k,x,z,i){
  const {q,fine:f,stop,sign}=k;
  const col=[0xbf4a31,0x327d73,0xcb8339,0x316485,0x87639b,0xc2433a][i];
  const head=['海玻璃','手作陶','古着店','港湾艺术','黑胶摊','银饰铺'][i];
  const ticket=['海边小挂件','南洋日用','帆布背袋','今日画报','现场试听','手工银饰'][i];
  for(let dx of [-1.683,1.683]){
    q.pole(x+dx,3.486,z,.056,2.971,iron,.215,6);
    f.beam([x+dx,4.236,z],[x+dx,4.617,z+.977],.052,wood,.197);
  }
  q.box(x,2.528,z,3.375,1,.841,col,.221);
  q.box(x,3.068,z,3.567,.132,.984,chalk,.175);
  q.box(x,4.329,z-.113,3.437,.121,.088,iron,.136);
  q.box(x,4.58,z+1.295,2.241,.562,.089,iron,.18);
  sign(x,4.58,z+1.345,2.20,.522,head,ticket,'#2b4342','#fff2bd',0);
  for(let s of [-1,1]){
    for(let j=0;j<10;j++)q.box(x+(j-4.5)*.387,4.781,z+s*.547,.389,.074,1.159,j%2?col:chalk,.246,0,s*.31);
    f.box(x,4.371,z+s*.913,3.437,.034,.101,0xffc264,.874);
  }
  for(let j=0;j<=6;j++){
    const u=x+(j-3)*.441,c=stripe[j];
    if(i===1){
      f.pole(u,3.327,z,.104,.383,c,.177,9,.196);
      f.pole(u,3.631,z,.196,.226,c,.23,9,.073);
      f.pole(u,3.802,z,.073,.121,chalk,.238,9);
    }else if(i===2){
      f.box(u,3.741,z-.08,.368,.412,.117,c,.326);
      for(let s of [-1,1])f.box(u+s*.118,4.018,z-.08,.028,.227,.031,chalk,.24);
      f.box(u,4.132,z-.08,.271,.027,.036,chalk,.276);
      f.box(u,3.245,z,.351,.239,.47,j%2?0x55646a:0xd99986,.198);
    }else if(i===3||i===4){
      f.box(u,3.584,z,.389,.881,.073,wood,.239);
      f.box(u,3.584,z+.051,.337,.824,.043,i===3?c:chalk,.253);
      f.pole(u,3.731,z+.08,.137,.031,i===3?chalk:iron,.202,11,.137,pi/2);
      f.box(u,3.372,z+.083,.249,.054,.032,i===3?teal:c,.278);
    }else{
      f.pole(u,3.991,z,.012,.626,chalk,.186,5);
      f.orb(u,3.678,z,.074,.149,.079,i===0?c:0xb4d5cf,.398,1);
      f.box(u,3.302,z,.361,.315,.673,0xbc813e,.258);
      f.orb(u,3.509,z+.079,.153,.059,.125,i===0?c:chalk,.276);
    }
  }
  stop(x,z,3.652,1.008,1.97,4.931);
}

function yard(k){
  const {q,fine:f,stop,sign}=k;
  // 船厂锯齿天窗下的鱼群涂鸦与滑板坡道共用一块山墙。
  q.box(113.756,4.47,56.727,.238,3.349,13.542,iron,.18);
  sign(113.901,4.481,56.714,13.291,3.14,'鱼汛','','#264450','#efc165',pi/2,mural);
  for(const t of [-1,1]){
    q.box(120,3.009,60+10.46*t,7.986,1.541,.076,iron,.242);
    for(let i=0;i<11;i++)q.box(120+.685*(i-5),3.012,60+10.528*t,.623,1.197,.031,stripe[i%7],.253,0,0,-.277);
  }
  // 从架空轨道两旁经过，榕树下的座沿避开走路的中轴。
  for(const [x,z,h] of [[131.7,60.2,7.1],[150.26,39.48,6.66],[151.86,67.257,5.8],[146.8,56.47,5.83],[156.52,53.07,5.94],[181.737,53.057,6.473]]){
    q.pole(x,2.264,z,1.293,.444,0xa76436,.265,12);
    q.pole(x,2.471,z,1.518,.104,0xedc178,.259,12);
    q.pole(x,2.543,z,1.024,.075,teal,.218,12);
    stop(x,z,2.884);
    banyan(q,x,2.427,z,h,x);
    for(let j=0;j<12;j++){
      const a=j*pi/6,r=.846;
      q.orb(x+Math.cos(a)*r,2.653,z+Math.sin(a)*r,.31,.28,.253,j%3?0x39854c:0x9caf4b,.14);
      f.orb(x+Math.cos(a)*r,2.893,z+Math.sin(a)*r,.129,.125,.134,j%2?0xeb7462:0xffebad,.415);
    }
  }
  // 旧缆盘桌，桌面有明信片、搪瓷杯和瓶花。
  for(const [x,z,col] of [[162.595,53.231,teal],[169.04,53.16,coral],[175.12,53.14,0xe39934]]){
    q.pole(x,2.471,z,.258,.887,wood,.124,12);
    for(let y of [2.117,2.926])q.pole(x,y,z,.799,.116,0xd59857,.213,14);
    for(let s of [-1,1]){
      q.pole(x+s*1.18,2.31,z,.219,.557,col,.217,8,.252);
      q.pole(x+s*1.18,2.586,z,.276,.082,chalk,.273,10);
      f.pole(x+s*.47,3.071,z,.067,.167,0xfadca2,.268,8,.093);
      f.pole(x+s*.47,3.156,z,.073,.022,wood,.278,8);
    }
    f.box(x,3.002,z+.436,.394,.014,.247,chalk,.224,.427);
    f.box(x,3.012,z+.449,.232,.013,.206,col,.206,.427);
    f.pole(x,3.092,z,.089,.264,teal,.238,8,.112);
    for(let i=-1;i<2;i++)f.orb(x+.124*i,3.35+.056*i,z-.085,.11,.126,.104,stripe[i+1],.361);
    q.pole(x,3.773,z-.512,.058,3.434,iron,.213,8);
    for(let j=0;j<12;j++){
      const p=t=>[x+1.996*Math.sin(pi*t/6),4.666,z-.512+1.996*Math.cos(pi*t/6)];
      const [X,Y,Z]=p(j),[u,v,w]=p(j+1),color=j%2?col:chalk;
      q.face([[x,5.504,z-.512],[X,Y,Z],[u,v,w]],color,.296);
      f.face([[X,Y,Z],[u,v,w],[u,v-.163,w],[X,Y-.163,Z]],color,.233);
      f.beam([x,5.479,z-.512],[X,Y-.029,Z],.041,iron,.184);
    }
    stop(x,z,2.97,1.579,1.904,5.476);
  }
  // 连向原来的海报收藏点，压低地灯保留看海和看展的视线。
  for(let u of [138.207,148.255])for(const z of [45.22,53.88,63.06,71.236]){
    q.pole(u,2.444,z,.092,.828,iron,.221,8);
    q.pole(u,2.907,z,.133,.227,chalk,1.633,8);
    q.pole(u,3.036,z,.174,.066,iron,.227,8);
    stop(u,z,.255);
  }
}

export function artWorks(ctx){
  streetscape(ctx,{id:'warehouse',title:'沙坡尾 · 旧厂房',at:[-797,142.4,-.868],radius:207,near:104,horizon:2550,labels:18,build(k){
    const {q,fine:f,sign,stop,world}=k;
    lanes(k);
    shed(k,{x:111.35,z:34.72,w:30.1,d:10.405,h:8.59,n:5,saw:true,title:'厦 港　冷 冻 厂',sub:'音乐现场   /   01',style:0});
    shed(k,{x:104.674,z:56.92,w:17.703,d:22.77,h:7.381,n:3,style:2,clay:0xce7854,trim:0x37536d,title:'旧 物 百 货',sub:'艺术工作室'});
    shed(k,{x:171.842,z:35.625,w:28.812,d:10.892,h:6.216,n:5,style:3,clay:0xdb9e64,trim:0x275968,saw:true,title:'手 作 市 集',sub:'旧仓库   /   03'});
    shed(k,{x:176.544,z:66.23,w:20.74,d:8.411,h:7.632,n:3,title:'潮 生　画 坊',sub:'展览空间',style:1});
    entrance(k);halfPipe(k);yard(k);
    // 彩虹拼墙与原创的港湾鱼画，画框两面都可以绕到。
    for(let i=0;i<7;i++){
      const x=156.785+i*1.12;
      q.box(x,4.214,67.94,1.119,4.42,.308,stripe[i],.223);
      f.box(x,6.451,67.94,1.125,.064,.391,chalk,.277);
    }
    q.box(160.14,4.752,67.765,6.451,1.327,.091,iron,.192);
    sign(160.14,4.75,67.707,6.319,1.224,'沙坡尾','SHAPOWEI','#883729','#ffefbe',pi);
    sign(160.14,4.213,68.115,7.62,4.32,'潮鱼','', '#178387','#fff6dd',0,mural);
    stop(160.14,67.94,7.86,.324);
    // 市集与舞台用可穿行的灯串相连。
    for(let j=0;j<6;j++)booth(k,158+j*5.112,45.408,j);
    for(let u of [154,169.903,185.884]){
      for(const z of [43.24,60.115]){
        q.pole(u,4.88,z,.085,5.734,iron,.2,8);stop(u,z,.18);
        q.orb(u,7.844,z,.163,.163,.163,chalk,1.25,1);
      }
      bulbs(q,f,[u,7.743,43.24],[u,7.743,60.115],18,1.493);
    }
    for(const z of [43.24,60.115]){
      bulbs(q,f,[154,7.743,z],[169.903,7.743,z],15,1.17);
      bulbs(q,f,[169.903,7.743,z],[185.884,7.743,z],15,1.17);
    }
    for(let x of [158.44,163.02,174.13,179])bench(k,x,2.039,58.743,-1);
    // 装卸栈台改成小舞台，保留后墙上的高窗和吊钩。
    q.box(131.294,2.46,34.735,7.82,.864,9.17,0x713e34,.155);
    q.box(131.294,2.914,34.735,7.923,.092,9.283,wood,.224);
    stop(131.294,34.735,7.96,9.345);
    q.box(131.297,5.294,31.583,7.825,4.671,.271,iron,.173);
    sign(131.295,5.387,31.761,7.661,4.423,'银鳞','','#ebaa44','#ffebba',0,mural);
    for(let dx of [-3.072,3.072]){
      const u=131.291+dx;
      q.box(u,3.793,37.47,1.184,1.682,.841,iron,.21);
      for(let y of [3.453,4.194])f.pole(u,y,37.908,.324,.082,0x17293b,.212,12,.299,pi/2);
      q.pole(u,5.27,33,.058,4.662,iron,.22,8);
      q.pole(u,7.621,33,.236,.28,chalk,1.311,8,.125);
    }
    for(let u of [130.03,131.29,132.55]){
      f.pole(u,3.002,36.175,.287,.097,iron,.18,10);
      f.pole(u,3.821,36.175,.032,1.648,iron,.174,7);
      f.pole(u,4.64,36.178,.076,.262,0x537175,.318,7,.101,pi/2);
    }
    // 装卸冷库留下的压力罐和通风管
    for(let i=0;i<2;i++){
      const x=99.81+i*4.21;
      q.pole(x,12.284,35.306,1.739,3.37,0x9bafaf,.184,14);
      for(const y of [11.087,13.407])q.pole(x,y,35.306,1.824,.167,iron,.146,14);
      q.pole(x,14.233,35.306,1.761,.554,chalk,.171,14,.538);
      q.beam([x,14.491,35.306],[x,15.056,35.306],.16,coral,.173);
    }
    q.beam([99.81,14.84,35.306],[104.02,14.84,35.306],.174,coral,.174);
    // 合影区、展墙和主出入口留净空，折线路径不会穿过摊位。
    const paths=[[[143,26],[143,47],[143,71]],[[126,50],[150,50],[171,50],[185,50]],[[128,42],[111,42],[97,42]]];
    paths.forEach((p,i)=>ctx.streetRhythm?.promenade(33+i,p.map(([u,v])=>[...world(u,v),2.046]),.617,i===2?4:9,9.11,22.271));
  }});
}

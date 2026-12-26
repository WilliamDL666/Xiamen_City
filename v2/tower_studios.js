// 保留双子塔原有动线、标高和交互点。局部造型按玻璃观光厅和爱情天台的公开资料风格化。
import * as T from 'three';
import {studio} from './room_studio.js?v=1012';
import {prints} from './local_prints.js?v=1012';
const pi=Math.PI,sky='#9de8f0',sea='#1b6879',blue='#133752',oak='#a9633d',coffee='#522f2c',wood='#dda068',
  cream='#fff2d4',red='#c64f37',pink='#ff8790',gold='#d7a76b',light='#ffe0a1',black='#232539',steel='#8da8b3';

import {summit} from './finish_tower.js?v=1012';
import {crafted} from './finish_carve.js?v=1012';
export function upperStudio(ctx,f,world,theta){
  const [x,z]=world(...f.c), obs=f.k==='obs';
  const kit=studio(ctx.scene,x,f.y,z,theta), {root,box:b,put,cyl,orb}=kit;
  root.name=obs?'云上厦门 · 海景文创和咖啡':'海天漫步 · 天台装备厅';
  const art=prints(root,2,obs?8:10),p=art.plaque;
  function tube(points,r,c){
    put(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),Math.max(4,points.length*2),r,6),c,0,0,0);
  }
  function sail(x,y,z,h,col) {
    const range=[];
    for(let i=0;i<=7;i++){
      const t=i/7;
      range.push(new T.Vector2(h*(.028+.108*(1-t*t)+.027*Math.sin(t*pi)),h*t));
    }
    put(new T.LatheGeometry(range,12),col,x,y,z,0,0,.09);
    tube([[x+.128*h,y,z],[x+.085*h,y+h*.63,z],[x-.06*h,y+h,z]],.008,cream);
    for(let j=1;j<7;j++){
      const v=j/7;
      cyl(x-.09*h*v,y+v*h,z,range[j].x+.004,.008,gold,0,10);
    }
  }
  function twins(x,y,z,h){
    cyl(x,y+.025,z,h*.53,.05,blue,0,16,h*.49);
    cyl(x,y+.055,z,h*.48,.014,light);
    sail(x-.17*h,y+.062,z,.77*h,sea);sail(x+.17*h,y+.062,z,h,'#3e8fc4');
  }
  function cup(x,y,z,clr){
    cyl(x,y+.011,z,.094,.014,cream);
    cyl(x,y+.068,z,.046,.1,clr,0,12,.073);
    cyl(x,y+.119,z,.067,.009,coffee,0,12);
    orb(x,y+.124,z,.041,.003,.037,'#fff8d7');
    tube([[x+.058,y+.1,z],[x+.104,y+.09,z],[x+.09,y+.044,z],[x+.055,y+.04,z]],.009,clr);
  }
  function card(x,y,z,i){
    b(x,y+.145,z,.4,.284,.032,cream);
    b(x,y+.16,z-.019,.354,.218,.01,i%2?'#157598':'#ffa769');
    b(x,y+.108,z-.026,.352,.092,.011,i%2?'#59c5dd':'#3d93be');
    orb(x+.104,y+.214,z-.028,.031,.031,.008,light);
    for(const j of [-1,1])put(new T.ConeGeometry(.05,j<0?.09:.16,6),blue,x-.04+j*.039,y+(j<0?.16:.194),z-.033,0,0,.12);
    b(x,y+.035,z-.04,.15,.01,.01,coffee);
  }
  function sweets(x,y,z,i){
    cyl(x,y+.009,z,.111,.016,cream);
    cyl(x,y+.041,z,.078,.05,i%2?oak:'#d79052',0,12,.089);
    cyl(x,y+.073,z,.084,.021,cream);
    for(let j=0;j<3;j++)orb(x+Math.cos(j*2.1)*.034,y+.107,z+Math.sin(j*2.1)*.034,.027,.035,.027,i%2?red:'#4d366d');
  }
  function bottle(x,y,z,c,h){
    cyl(x,y+h*.4,z,.047,h*.79,c,0,10);
    cyl(x,y+h*.84,z,.046,h*.09,c,0,10,.018);
    cyl(x,y+h*.944,z,.019,h*.125,gold,0,10);
    cyl(x,y+h*.39,z,.049,h*.36,cream,0,10);
  }
  function railings(){
    // 波浪形吊顶沿海景侧收边，标线藏进木格栅里，沿窗一侧保持视线。
    for(let s of [-1,1]){
      for(let i=0;i<20;i++){
        const u=6.35+i*.49,h=obs?5.76:3.92,len=7.6+1.1*Math.sin(i*.37);
        b(s*u,h+.18*Math.sin(i*.37),.02,.168,.22,len,i%4===0?gold:oak);
        if(i%4===0)b(s*u,h-.118+.18*Math.sin(i*.37),.02,.05,.018,len,light);
      }
      if(!obs)for(let i=0;i<16;i++){
        const u=s*(5.75+i*.43),h=4.03+.18*Math.sin(i*.37);
        b(u,h,7,.21,.2,5.5,wood);
        if(!(i%3))b(u,h-.11,7,.061,.03,5.48,light);
      }
    }
  }
  function barBase(cx,c,clr){
    b(cx,.118,1,4.46,.22,.89,coffee,.046);
    b(cx,.529,1,4.72,.816,.986,c,.096);
    for(let j=-19;j<=19;j++)b(cx+j*.116,.554,.5,.057,.75,.048,clr);
    b(cx,.161,.485,4.55,.028,.062,light);
    b(cx,.96,1,4.81,.079,1.1,gold,.035);b(cx,1.023,1,4.83,.086,1.13,cream,.041);
    for(let side of [-1,1]){
      b(cx+side*2.331,1.73,2.14,.11,3.46,.36,clr);
      b(cx+side*2.331,1.73,1.949,.036,3.4,.025,light);
    }
    b(cx,3.42,1.17,4.95,.2,2.48,c,.068);
    b(cx,3.34,-.072,4.84,.039,.054,light);
    b(cx,3.47,-.074,4.84,.039,.054,gold);
    for(let i=-2;i<=2;i++)cyl(cx+i,3.311,1,.092,.027,light);
  }
  function coffeeShop(){
    barBase(9,coffee,oak);
    p(9,.56,.459,1.62,.423,'云上咖啡','SKY CAFÉ    /   55F',coffee,light);
    // 玻璃冷柜、双层小挞和莓果蛋糕。
    for(let k=0;k<2;k++){
      b(10.43,1.088+k*.256,.91,1.49,.028,.684,steel,.009);
      if(!crafted)for(let j=0;j<5;j++)sweets(9.86+j*.285,1.105+k*.256,.822,j+k);
    }
    for(let dx of [-.743,.743])for(let dz of [-.342,.342])b(10.43+dx,1.34,.91+dz,.023,.56,.023,gold);
    b(10.43,1.63,.91,1.54,.051,.721,blue,.012);b(10.43,1.598,.569,1.48,.018,.039,light);
    const pane=new T.Mesh(new T.BoxGeometry(1.484,.5,.672),new T.MeshStandardMaterial({color:'#9ddeff',opacity:.15,transparent:true,roughness:.13,depthWrite:false}));
    pane.position.set(10.43,1.35,.91);pane.renderOrder=2;root.add(pane);
    b(7.77,1.11,.98,1.19,.07,.57,steel,.032);
    b(7.77,1.368,1.16,1.12,.51,.221,blue,.053);
    b(7.77,1.54,.957,1.18,.19,.53,sea,.07);
    for(let i=0;i<3;i++){
      let x=7.39+i*.38;
      cyl(x,1.426,.841,.051,.098,black);
      b(x,1.41,.763,.028,.032,.181,coffee,.012);
      cyl(x,1.55,.678,.056,.036,cream,pi/2);
      cyl(x,1.55,.65,.042,.021,gold,pi/2);
      cup(x,1.153,.837,cream);cup(x,1.642,1,red);
    }
    b(8.62,1.13,.97,.301,.131,.28,black,.033);
    b(8.62,1.312,.965,.372,.257,.046,blue,.028,0,-.19);
    b(8.62,1.312,.936,.346,.208,.01,'#87dce3',0,0,-.19);
    for(let j=0;j<4;j++)cup(8.859+.22*j,1.071,.86,j%2?red:sea);
    for(let j=0;j<15;j++)bottle(6.98+j*.288,1.953,2.628,[blue,coffee,sea,red][j%4],.223+j%3*.056);
    for(let s of [-1,1]){
      p(9+s*1.11,2.826,2.548,1.98,.545,s>0?'拿铁 32    /    美式 28':'茉莉茶   /   椰子冰','COFFEE     ·     XIAMEN',blue,light);
    }
    for(const [x,z] of [[6,-3.5],[10,-4],[13.5,-2.5]]){
      for(let s of [-1,1]){
        const a=x+s*.75;
        b(a,.468,z,.446,.08,.474,oak,.038);
        for(let t of [-1,1])b(a+s*.17,.69,z+t*.15,.03,.48,.025,gold);
        b(a+s*.19,.904,z,.075,.196,.44,sea,.038);
        cup(x+s*.266,.757,z,cream);
      }
      sweets(x,.755,z-.253,1);
    }
  }

  function giftShop(){
    barBase(-9,blue,sea);
    p(-9,.54,.46,1.78,.464,'云上好礼','XIAMEN    /    SOUVENIRS',blue,cream);
    p(-9,2.906,1.904,3.4,.797,'把厦门带回家','城市文创    ·    云上厦门',sea,cream);
    for(let j=0;j<3;j++){
      const h=1.039+j*.492;
      b(-9,h,2.094,4.62,.047,.43,wood);
      b(-9,h-.029,1.91,4.5,.022,.048,light);
      for(let i=0;i<9;i++){
        const x=-11.008+i*.504;
        if((j===2 && i%3!==0) || (j===1&&i%2===0))card(x,h+.027,2.026,i+j);
        else if(j===2||i%2===1) twins(x,h+.025,2.066,.316);
        else {
          b(x,h+.172,2.039,.33,.29,.244,i%4?red:sea,.012);
          b(x,h+.191,1.912,.241,.147,.009,light);
          b(x,h+.175,2.036,.034,.31,.258,gold);
          b(x,h+.099,1.909,.325,.021,.023,gold);
        }
      }
    }
    for(let i=0;i<3;i++){
      const x=-10.935+.42*i;
      for(let j=0;j<i+1;j++){
        b(x,1.14+.132*j,.906,.388,.13,.49,[red,blue,sea][(i+j)%3],.024);
        b(x,1.148+.132*j,.906,.408,.038,.506,gold);
        b(x+.046,1.143+.132*j,.906,.046,.142,.509,light);
      }
    }
    for(let j=0;j<3;j++)card(-8.02+j*.464,1.078,.833,j);
    cyl(-9,1.136,1,.52,.13,wood);twins(-9,1.21,1,.81);
    for(let i of [-1,1]){cyl(-9+i*.692,1.095,1,.141,.058,cream);twins(-9+i*.692,1.126,1,.206);}
    // 展柜背面也有陈列面和方向指引。
    for(let s of [-1,1]){
      const x=s*9,d=s>0?2.989:2.481;
      b(x,1.746,d,4.883,3.382,.052,s>0?coffee:blue);
      for(let i=0;i<19;i++)b(x+(i-9)*.254,1.746,d+.037,.043,3.364,.049,oak);
      p(x,2.072,d+.08,3.844,.962,s>0?'观景廊  ›  云上咖啡':'城市文创  ‹  云上邮局','55F    /    SKY GALLERY',s>0?coffee:blue,light,0);
      b(x,.454,d+.08,4.672,.318,.302,sea,.061);
    }
  }
  function market(){
    // 包装丝带、分层纸盒、城市小景、挂衣杆和独立的衣架。
    if(f.giftPod){
      const [u,v]=f.giftPod;
      b(u,.35,v,1.43,.68,.925,blue,.067);b(u,.7,v,1.48,.06,.968,wood,.022);
      for(const k of [-1,0,1]){
        const x=u+.425*k;
        card(x,.731,v+.31,k);
        twins(x,.737,v-.14,.292+k*.076);
      }
      p(u,.415,v-.467,1.23,.333,'鹭岛留影','ISLAND POST',blue,cream);
    }
    if(f.giftAisle){
      const [u,v]=f.giftAisle;
      for(const sd of [-1,1])for(let row=0;row<3;row++)for(let i=0;i<6;i++){
        const x=u-.8+i*.314,z=v+sd*.161,y=[.235,.655,1.035][row];
        const c=[red,blue,wood,sea,cream][(i+row*2)%5];
        if(row===2){cyl(x,y+.133,z,.103,.253,c,0,10);cyl(x,y+.266,z,.111,.034,gold,0,10);cyl(x,y+.124,z,.106,.044,cream,0,10);}
        else {
          b(x,y+.118,z,.244,.234,.224,c);
          b(x,y+.196,z,.258,.042,.233,gold);
          b(x-.044,y+.117,z,.029,.242,.244,light);
          b(x+.038,y+.135,z+.118*sd,.087,.054,.01,blue);
        }
      }
    }
    if(f.giftShirts){
      const [u,v]=f.giftShirts;
      for(let j=0;j<7;j++){
        const x=u-.564+j*.185,c=[cream,sea,red,blue,wood,sea,sky][j];
        tube([[x,1.47,v+.038],[x,1.525,v],[x,1.48,v-.024],[x,1.394,v]],.009,gold);
        b(x,1.36,v,.028,.047,.345,oak,.01);
        b(x,1.084,v,.083,.57,.392,c,.03);
        for(let sd of [-1,1]){
          b(x,1.24,v+sd*.219,.091,.227,.141,c,.024,0,sd*-.69);
          b(x+.014,1.071,v+.108*sd,.021,.496,.031,cream);
        }
        cyl(x,1.359,v,.069,.039,gold,0,8);
      }
    }
  }
  function equipment(){
    if(f.caps){
      const [u,v]=f.caps;
      b(u-.19,1.073,v,.115,2.146,2.15,blue);
      for(const t of [-1,1])b(u,1.073,v+t*1.024,.54,2.146,.064,wood);
      for(let j=0;j<4;j++){
        const y=.178+j*.542;
        b(u,y,v,.54,.048,2,oak);b(u+.27,y-.04,v,.028,.033,2,light);
        if(j<3)for(let i=-1;i<=1;i++){
          const z=v+i*.599,clr=[red,gold,sea,cream][(i+j+1)%4];
          cyl(u,y+.094,z,.117,.146,black,0,16);
          put(new T.SphereGeometry(.216,14,8,0,pi*2,0,1.71).scale(1,.853,1),clr,u,y+.135,z);
          cyl(u,y+.116,z,.223,.031,blue,0,14);
          for(const side of [-1,1]){
            b(u+.193,y+.136,z+side*.069,.108,.02,.122,clr,.009);
            orb(u,y+.256,z+side*.101,.062,.028,.016,blue);
          }
        }
      }
      p(u+.276,1.966,v,1.968,.388,'装备领取','SKY WALK',sea,light,pi/2);
    }
    if(f.host){
      const [x,z]=f.host;
      b(x,.474,z,.792,.956,1.96,blue,.092);b(x,.98,z,.846,.073,2.04,wood,.029);
      b(x-.386,.166,z,.024,.045,1.84,gold);
      b(x,1.146,z-.43,.059,.295,.469,black,.027,0,0,-.157);
      b(x-.039,1.154,z-.43,.011,.228,.404,sky,0,0,0,-.157);
      p(x-.407,.581,z,1.61,.455,'天台服务处','58 F  /  INFORMATION',sea,cream,-pi/2);
      for(let i=0;i<5;i++)b(x,1.032+i*.028,z+.476,.256,.027,.249,i%2?blue:cream);
    }
    for(let s of [-1,1]){
      b(s*5.007,.034,10.042,.089,.015,6.056,gold);
      for(let k=0;k<6;k++){
        const z=7.06+k*.84;
        for(let i of [-1,1])b(s*4.509+i*.132,.035,z,.331,.015,.054,light,0,i*.59);
      }
      for(let k=0;k<8;k++){
        const u=6.768+k*.757;
        b(s*u,.017,-4.956,.632,.013,.029,gold);
      }
    }
    for(let s of [-1,1]){
      const x=s*4.938,z=-6.95;
      for(let i of [-1,1])b(x+i*.944,.194,z,.124,.379,.482,blue);
      for(let j=-2;j<=2;j++)b(x,.442,z+.103*j,2.42,.12,.089,wood,.021);
    }
  }
  function lockerRoom(){
    // 16 个独立柜门、编号、读卡器、通风百叶。
    const dark='#13465a';
    b(-1.66,1.267,-4.311,6.637,2.534,.609,dark,.029);
    for(let i=0;i<8;i++){
      let x=-4.482+.808*i;
      for(let j=0;j<2;j++){
        const y=.668+j*1.204;
        b(x,y,-4.638,.768,1.161,.087,i%4===2?oak:sea,.021);
        b(x,y+.19,-4.701,.54,.164,.041,blue);
        p(x,y+.19,-4.725,.53,.15,'A '+String(i+1+(1-j)*8).padStart(2,'0'),'',blue,light);
        b(x-.247,y-.036,-4.734,.092,.142,.105,black,.014);
        b(x-.247,y-.021,-4.788,.029,.024,.011,sky);
        for(let n=0;n<4;n++)b(x,y-.424+.055*n,-4.689,.368,.017,.018,blue);
      }
    }
    // 装备厅标志直接在柜顶，以免浮在走廊中央。
    b(-1.649,2.905,-4.406,6.72,.74,.48,dark,.064);
    // 和楼层编号分开用纯字形标示。
    b(-1.649,2.514,-4.642,6.663,.049,.07,light);
    p(-1.649,2.916,-4.654,3.32,.65,'自助储物 · 装备领取','LOCKERS     /     58 F',dark,light);
    for(let i of [-1,1]){
      const u=i*5.732;
      b(u,1.774,-4.127,.26,3.55,.254,oak);
      b(u,1.713,-4.266,.052,3.4,.025,light);
    }
  }
  function terrace(){
    // 木格栅、品牌橙及海蓝导览，中央走道与环廊完全留空。
    for(let s of [-1,1]){
      for(let k=0;k<11;k++){
        const x=s*(5.611+k*.41);
        b(x,.016,7.807,.391,.039,5.48,k%3===0?'#a8714f':'#c08458');
      }
      for(let i=0;i<2;i++){
        const u=s*(7.5+i*4.11),z=8-i*.82;
        b(u,.165,z,2.598,.294,.942,oak,.083);
        b(u,.347,z,2.46,.094,.96,gold,.04);
        b(u,.467,z,2.452,.19,.961,sea,.085);
        b(u,.852,z-.38,2.493,.768,.188,blue,.081);
        for(let w of [-.786,0,.786])b(u+w,.871,z-.245,.752,.659,.211,sea,.068,0,-.117);
        for(let w of [-.878,.878])b(u+w,.816,z+.022,.453,.48,.19,s*w<0?cream:wood,.083,0,-.176,w*.2);
        const t=u+s*1.521;
        cyl(t,.35,z,.272,.647,oak,0,16,.185);cyl(t,.704,z,.368,.068,cream,0,22);
        cyl(t,.817,z,.078,.165,sea,0,12,.112);
        for(let k=0;k<7;k++)put(new T.SphereGeometry(1,6,5).scale(.042,.19,.052),'#459165',t+.063*Math.sin(k),1,z+.063*Math.cos(k),k*.9,.72,.2);
      }
    }
    for(let s of [-1,1]){
      for(let i=0;i<8;i++){
        const z=-8+i*2.5;
        b(s*10.8,.001,z,.019,.016,2.46,gold);
        b(s*12,.001,z,4,.016,.023,gold);
      }
    }
    // 侧边靠窗的桅杆灯。
    for(let s of [-1,1])for(let i of [0,1]) {
      const x=s*(7.5+i*4.11),z=8-i*.82;
      cyl(x,2.54,z,.651,.125,wood,0,32,.582);cyl(x,2.475,z,.56,.026,light,0,28);
      cyl(x,3.34,z,.021,1.6,gold);
    }
  }
  railings();
  if(obs){coffeeShop();giftShop();market();}
  else{lockerRoom();terrace();equipment();}
  art.finish();kit.finish();summit(root,f);
  const update=()=>{
    const a=ctx.camera.position;
    root.visible=Math.abs(a.y-f.y)<11&&Math.abs(a.x-x)<60&&Math.abs(a.z-z)<60;
  };
  ctx.onFrame.push(update); update();
}

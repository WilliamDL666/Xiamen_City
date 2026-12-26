// 共享长短两种车厢模版，按真实开门带和折棚范围留出连续的过道。
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeFolk} from './toyfolk.js?v=1012';
import {carve} from './finish_carve.js?v=1012';

const sides=[-1,1],dark='#223547',steel='#a4bfcc',ink='#163f67',light='#f7fbff',yellow='#ffbf3c',seat='#2176ae',red='#b8413c',blue='#145b87';
function joint(k){
  const {box:B,line:L}=k;
  // 铰接段。只把两侧、地面和顶部做成褶皱，留出通道。
  const z=-2.05;
  for(const side of sides){
    B('#657080',1.157*side,1.667,z,.129,2.22,1.089);
    B(steel,1.086*side,1.445,z,.049,1.473,1.065);
    L(yellow,[[.769*side,1.42,z-.513],[.729*side,1.42,z-.48],[.729*side,1.42,z+.48],[.769*side,1.42,z+.513]],.022,7);
    L(steel,[[.74*side,.61,z-.531],[.74*side,2.462,z-.531],[.6*side,2.537,z-.531],[0,2.537,z-.531]],.049,8);
    L(steel,[[.74*side,.61,z+.531],[.74*side,2.462,z+.531],[.6*side,2.537,z+.531],[0,2.537,z+.531]],.049,8);
  }
  B(dark,0,2.773,z,2.441,.18,1.013);
  B(steel,0,.612,z,2.367,.039,1.075);
  k.disk(dark,0,.642,z,.721,.033,32);
  k.disk(steel,0,.668,z,.661,.024,28);
  k.ring(yellow,0,.683,z,.519,.519,.016,0,28);
  for(let j=-5;j<=5;j++){
    const t=z+j*.092;
    for(const a of sides)B(j%2?dark:'#667588',a*1.008,1.639,t,.327,2.157,.064,.012);
    B(j%2?dark:'#667588',0,2.615,t,1.957,.139,.064,.013);
    B('#78929e',0,.687,t,.659,.011,.018);
  }
}
function chairs(k,off,spots){
  const {box:B,line:L}=k;
  for(const [a,z,warm] of spots){
    const x=a*.787,c=warm?'#e8943c':seat,trim=warm?'#ffd97c':'#69bcd6';
    B(dark,x,.732,z-.053,.226,.272,.286,.032);
    B(steel,x,.838,z-.055,.565,.051,.421);
    B(ink,x,.923,z,.677,.143,.61,.021);
    B(c,x,.982,z+.031,.651,.092,.587,.04);
    B(dark,x,1.274,z-.261,.637,.643,.126,.041);
    B(c,x,1.288,z-.208,.604,.512,.081,.028);
    B(ink,x,1.283,z-.337,.57,.469,.024,.012);
    B(trim,x,1.544,z-.271,.647,.112,.184,.031);
    B('#f5f2dc',x,1.451,z-.356,.377,.042,.013);
    B(dark,x,1.211,z-.359,.466,.135,.027,.019);
    for(const t of sides){
      L(steel,[[x+t*.271,.863,z],[x+t*.311,.974,z-.077],[x+t*.311,1.117,z-.098],[x+t*.311,1.15,z+.138]],.013,5);
      B(dark,x+t*.311,1.149,z+.081,.049,.049,.282,.011);
      L(yellow,[[x+t*.228,1.592,z-.269],[x+t*.228,1.639,z-.281],[x+t*.197,1.674,z-.295],[x+t*.139,1.674,z-.295]],.016,6);
    }
    L(yellow,[[x-.139,1.674,z-.295],[x+.139,1.674,z-.295]],.016,6);
  }
  for(const side of sides){
    const from=-5.857-off,to=side===1?5.766+off:4.741+off;
    B(ink,side*1.175,.934,(from+to)/2,.047,.686,to-from);
    B(steel,side*1.17,1.271,(from+to)/2,.057,.042,to-from);
    B(dark,side*1.172,.69,(from+to)/2,.052,.052,to-from);
  }
  B(ink,0,1.245,-5.815-off,2.357,1.28,.08);
  B(steel,0,1.887,-5.784-off,2.343,.054,.047);
  B(ink,.243,.874,5.794+off,1.819,.533,.085);
  B(ink,0,.607,0,2.398,.034,11.74+off*2);
  B('#718892',0,.632,0,.878,.019,11.64+off*2);
  for(const a of sides){
    B('#fbd067',a*.421,.644,0,.021,.012,11.622+2*off);
    for(let j=0;j<3;j++)B(steel,a*(.337-j*.064),.643,0,.007,.008,11.61+2*off);
  }
}
function ceiling(k,off){
  const {box:B,sign:S,line:L}=k;
  const len=11.52+2*off;
  for(const a of sides){
    const x=a*.55;
    B('#eef2ed',a*.938,2.701,0,.537,.069,len-.088);
    B(steel,a*.719,2.637,0,.213,.126,len-.163);
    B('#fbf8df',a*.719,2.565,0,.128,.023,len-.201,0,0,1.04);
    B(dark,a*1.184,2.411,0,.059,.063,len-.014);
    L(yellow,[[x,2.424,-5.04-off],[x,2.424,4.272+off]],.024,7);
    for(let z=-4.61-off;z<4.23+off;z+=1.25){
      if(off&&Math.abs(z+2.05)<.713)continue;
      L(steel,[[x,2.416,z],[x,2.625,z]],.018,6);
      B(dark,x,2.394,z,.064,.073,.071,.008);
      B('#254960',x,2.307,z,.037,.158,.023);
      L(yellow,[[x+.003,2.231,z],[x-.072,2.114,z],[x-.061,2.1,z],[x+.064,2.1,z],[x+.072,2.114,z],[x+.003,2.231,z]],.0145,7);
    }
    for(let z=-4.937-off;z<4.44+off;z+=1.86){
      if(off&&Math.abs(z+2.05)<.741)continue;
      B(steel,a*.919,2.638,z,.252,.054,.536);
      for(let j=-2;j<=2;j++)B(dark,a*.929,2.609,z+j*.085,.186,.021,.031);
    }
    for(const z of [-4.418-off,off?-.65:-.894,4.183+off]){
      L(yellow,[[x,.62,z],[x,2.422,z]],.024,7);
      for(const y of [.678,2.383])B(ink,x,y,z,.064,.092,.064,.009);
      B(red,x,1.644,z,.096,.164,.075,.011);
      B(light,x,1.639,z-.043,.052,.041,.019,.004);
    }
    B('#77bbd6',a*1.173,1.28,-.66,.063,.061,len-1.45);
  }
  B('#e7efef',0,2.711,0,1.343,.046,len);
  const z=4.8+off;
  B(dark,0,2.516,z+.039,1.731,.309,.051,.016);
  for(const side of sides)B(steel,side*.548,2.665,z+.042,.043,.16,.065);
  S(1.182,2.366,z-.806,.874,.219,'爱心专座','PRIORITY',red,light,-Math.PI/2);
}

function fareBox(k,off){
  const {box:B,sign:S,line:L}=k,z=5.324+off;
  B('#364a55',-.885,.653,z,.619,.029,1.116);
  B(yellow,-1.192,.682,z,.059,.017,1.113);
  B(dark,-.682,.853,z-.719,.243,.447,.232,.026);
  B(ink,-.682,1.223,z-.719,.219,.397,.206,.019);
  B(dark,-.682,1.486,z-.719,.261,.254,.247,.031);
  B('#5de8d2',-.813,1.522,z-.719,.024,.067,.199,0,0,.52);
  S(-.828,1.408,z-.719,.202,.122,'¥ 2','',ink,light,-Math.PI/2);
  B(light,-.692,1.621,z-.713,.187,.019,.19);
  B(dark,-.692,1.638,z-.713,.162,.015,.147);
  for(const a of sides){
    L(yellow,[[-1.065,.64,z+a*.579],[-1.065,2.172,z+a*.579],[-1.002,2.269,z+a*.579],[-.861,2.394,z+a*.579]],.023,6);
    B(ink,-1.083,1.75,z+a*.582,.064,.103,.074);
  }
  B(blue,.476,1.065,z+.02,.736,.829,.171,.041);
  B(dark,.477,1.756,z+.021,.063,.654,.054);
  B(steel,.483,2.145,z+.012,.622,.079,.084);
  B(steel,.77,1.585,z+.072,.044,1.201,.066);
  B(steel,.165,1.585,z+.072,.044,1.201,.066);
  S(.469,1.216,z-.079,.561,.223,'文明乘车','厦门公交',ink,light,Math.PI);
  S(-.491,2.334,z+.42,.611,.138,'请刷卡上车','',ink,light,Math.PI);
}
export function coachInside(root,off){
  const spots=[],riders=[];
  for(const a of sides){
    for(let z=-4.7-off;z<3.8+off;z+=.95){
      if(off && Math.abs(z+2.05)<.976)continue;
      if(a<0&&z>3.31+off)continue;
      spots.push([a,z,z>2.43+off]);
      if(a===1&&(z<-3.47-off||Math.abs(z-3.12)<.433||Math.abs(z-.6)<.4)||a===-1&&(z<-3.85-off||Math.abs(z+1.78)<.426||Math.abs(z-5.34)<.35))
        riders.push([a*.772,z]);
    }
  }
  // 保持原刷卡入口、第一人称机位和动态报站屏，移动时同车身共用一个变换。
  carve(root,'鹭岛公交 · 车厢',k=>{
    if(off)joint(k);
    chairs(k,off,spots);
    ceiling(k,off);
    fareBox(k,off);
  });
  const folk=makeFolk(T),figures=[];
  for(const [j,[x,z]] of riders.entries()){
    const i=(j*3+off+2)%16;
    const geo=folk.custom(i,true,r=>{
      if(!r)return;
      r.head.rotation.set(.11+.06*(i%3),((i%3)-1)*.424,.053*(i%2));
      r.spine.rotation.x+=.04;
    });
    geo.scale(.91,.91,.91).rotateY(x*.036).translate(x,.636,z+.078);
    figures.push(geo);
  }
  if(figures.length){
    const mesh=new T.Mesh(mergeGeometries(figures),folk.mat);
    mesh.name='公交乘客';root.add(mesh);
    for(const g of figures)g.dispose();
  }
}

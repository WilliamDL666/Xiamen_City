// 依托乐园原有中轴和环路的侧向小花园。三个主景分别用金色车轮、流苏和珍珠表现主题。
import {PI,TAU,sin,cos,hash,pearl,ice,mint,gold,arc} from './wonder_kit.js?v=1012';
import {badge,lamp,petals,light,lotus,leaf,clouds} from './wonder_trim.js?v=1012';
import {pinwheel} from './wonder_ornaments.js?v=1012';
import {rabbit} from './wonder_landmarks.js?v=1012';
import {skyFish} from './wonder_sky.js?v=1012';

function bed(b,p,k){
  b.lod(49);
  const flower=[p[0],p[2],gold,p[3],pearl];
  b.disk(0,.046,0,6.881,'#86bd63',23,.914);
  b.turn(0,0,0,[[5.366,.049,'#b06c4d'],[5.523,.121,pearl],[5.504,.237,'#f9a16c'],
    [5.53,.486,'#df7356'],[5.609,.51,pearl],[5.568,.682,gold],[5.414,.682,leaf],[0,.71,leaf]],28,.908,.124);
  for(let i=0;i<24;i++){
    const a=i*PI/12,u=sin(a),v=cos(a)*.91;
    b.orb(u*4.724,.894,v*4.724,1.161,.749,.974,i%2?'#42a479':'#167c67',8,.034);
    b.ball(u*5.077,1.413,v*5.077,.349,flower[(i+k)%5],7,.25);
    if(i%3===0){
      b.ball(u*5.621,.42,v*5.621,.154,light,6,1.29);
      b.glow(u*5.688,.48,v*5.688,1.566,gold,.91)
    }
    if(b.far)continue;
    b.at(5.401*u,1.027,5.446*v,a,1,()=>{
      petals(b,0,0,.247,.308,i%3===2?pearl:p[k?3:0]);
      for(let j of [-1,1]){
        b.orb(.336*j,.037,.132,.145,.272,.123,'#7cd260',6,.043,j*.141);
        b.ball(.541*j,.254,.026,.189,flower[(i+2)%5],6,.32)
      }
    })
  }
  b.tube(0,.609,0,3.768,.375,pearl,24,.828,.112);
  b.tube(0,.973,0,3.675,.124,p[k],24,.793,.176)
}

function festival(b,p){
  b.lod(73);
  for(const s of [-1,1]){
    b.tube(s*3,1.072,0,.225,6.993,p[0],10);
    b.tube(s*3,1.071,0,.482,.792,p[1],12);
    for(const h of [1.86,6.845,7.942])b.tube(s*3,h,0,.367,.168,gold,9,1,.67);
    b.path([[0,8.124,0],[3.332*s,8.436,0],[4.211*s,9.021,0]],.247,p[1],8,.16);
    b.path([[0,7.902,0],[3.569*s,8.219,0],[4.171*s,8.793,0]],.072,gold,5,.716);
    for(let i=0;i<3;i++){
      const x=s*(3.883-.774*i),y=7.303-i*1.088;
      b.bar([x,y,.057],[x,8.603-i*.176,.044],.029,gold,5,.567);
      lamp(b,x,y,.057,.522,i%2?p[3]:p[0])
    }
    b.at(1.21*s,1.049,1.215*s,.041,1.2,()=>lotus(b,p[3],false));
    clouds(b,s*3.714,2.536,0,1.861);
  }
  b.orb(0,5.421,-.766,2.916,2.916,.287,'#ffde7d',26,.546);
  b.path(arc(0,5.421,-.632,2.898,2.898,0,TAU,44),.164,p[0],6,.28);
  b.path(arc(0,5.421,-.512,2.758,2.758,0,TAU,40),.066,light,6,.814);
  clouds(b,-.673,2.748,.327,2.481);
  b.at(0,8.118,.04,0,1.283,()=>lotus(b,p[3],false));
  b.glow(.21,5.171,-.197,11.221,gold,.506)
}
function oyster(b,p){
  b.lod(76);
  b.turn(0,1.07,0,[[2.969,0,p[1]],[2.46,.514,p[2]],[2.778,.72,ice],[2.7,.959,pearl],[0,1.172,mint]],18,.827,.27);
  for(const s of [-1,1]){
    b.path([[s*3.212,1.413,-.87],[s*3.466,3.139,-.915],[s*3.871,4.921,-1.226]], [.18,.097,.064],p[0],7,.363);
    for(let j=0;j<4;j++){
      b.bar([s*(3.251+.114*j),1.924+.618*j,-.913],[s*(3.996+hash(j)*.47),2.664+.64*j,-.885],.092,p[0],6,.272);
      b.ball(s*(3.996+hash(j)*.47),2.664+.64*j,-.885,.144,gold,7,.68)
    }
    badge(b,s*2.571,2.016,1.477,1.127,p[0],5)
  }
  for(let i=-5;i<=5;i++){
    const a=i*.194,r=5.748-.621*Math.abs(i)/5,x=sin(a)*r*.519,y=2.471+cos(a)*r*.501,z=-.916-.124*Math.abs(i);
    b.orb(x,y,z,.771,r*.517*cos(a),.41,i%2?'#e493b1':'#ffc7bb',12,.294,x*.961,-.41);
    b.path([[0,2.427,-.591],[x,y,z+.428],[x*1.98,2.546+cos(a)*r,z-.296]],.067,pearl,7,.656);
    b.ball(x*1.98,2.546+cos(a)*r,z-.314,.186,light,8,1.152);
    b.orb(.73*i,1.74+.051*Math.abs(i),.369+2.134*cos(.3*i),.649,.329,.656,i%2?'#f79b99':pearl,10,.263)
  }
  for(let i=0;i<12;i++)b.ball(3.863*cos(i*.942),4+hash(9*i)*3.658,.782*sin(i*2.41),.127+hash(i)*.187,ice,9,1.084);
}
function pearlStar(b){
  b.orb(0,0,0,1.595,1.584,1.55,'#e4eeff',24,.831);
  b.orb(-.561,.751,1.254,.34,.261,.099,pearl,10,1.293);
  b.orb(.384,-.751,1.193,.546,.199,.146,'#f2cbf8',12,.771);
  b.glow(.161,.311,1.541,8.806,ice,.804);
  badge(b,-1.481,.724,.161,.716,gold,4);
  badge(b,1.891,1.577,-.217,.538,pearl,4)
}

function trellis(b,p,n,k){
  b.lod(55);
  const hue=p[k===1?3:0];
  for(let s of [-1,1]){
    b.tube(s*3.246,1.062,0,.143,2.874,p[1],8);
    b.tube(s*3.246,1.071,0,.246,.856,gold,9);
    b.path(arc(0,3.852,.042*s,3.237,3.773,0,PI,24),.173,hue,6,.49);
    b.path(arc(0,3.852,.15*s,3.236,3.73,0,PI,24),.058,gold,5,.741);
  }
  for(let j=0;j<13;j++){
    const a=PI*j/12,x=3.26*cos(a),y=3.851+3.758*sin(a);
    if(j%3===0){
      b.orb(x,y,0,.718,.57,.611,leaf,9);
      petals(b,x,y,.523,.521,j%2?hue:pearl)
    }else b.ball(x,y,.22,.161,light,8,1.131)
  }
  for(let s of [-1,1]){
    clouds(b,2.38*s,2.527,0,1.22);
    b.tube(1.893*s,4.768,0,.034,2.048,gold,5,1,.274);
    if(n===1)lamp(b,1.893*s,4.46,0,.465);
    else badge(b,1.893*s,4.471,0,.535,k===1?hue:gold,4);
  }
  if(k===1){
    b.at(0,1.112,0,0,2.461,()=>rabbit(b));
    b.tube(0,6.264,0,.064,1.216,gold,6);
    badge(b,0,6.286,.11,1.067,hue,n===1?5:0)
  }else{
    b.tube(0,1.101,0,.221,3.711,p[1],10);
    b.tube(0,1.11,0,.661,.617,gold,10);
    b.bar([0,4.558,0],[0,4.558,.549],.136,gold,8)
  }
}

export function showGardens(kit,q,gardens,lights){
  const {p,n,stamp}=kit;
  for(const [j,[x,z,a]] of gardens.entries()){
    const k=j===0?0:(j%2)+1;
    stamp('庭园花阶 '+k,b=>bed(b,p,k),x,0,z,a);
    const X=d=>x+d*sin(a),Z=d=>z+d*cos(a);
    if(k){
      stamp('玫瑰拱架 '+k,b=>trellis(b,p,n,k),x,0,z,a);
      if(k===2)pinwheel(kit,X(.594),4.558,Z(.594),2.216,a,j%3?1:0)
    }else if(n===0)kit.coachPier={x,z,a};
    else if(n===1){
      stamp('绮梦灯架',b=>festival(b,p),x,0,z,a);
      stamp('灯下锦鲤',b=>skyFish(b,true),X(.89),5.192,Z(.89),a,.886,(o,t)=>{
        o.position.y+=.259*sin(t*1.665);
        o.rotation.y+=.23*cos(t*.864);
        o.rotation.z=-.064+.176*sin(t*1.819);
      })
    }else{
      stamp('珊瑚宝藏',b=>oyster(b,p),x,0,z,a);
      stamp('月光珍珠',pearlStar,X(.633),4.611,Z(.633),a,1,(o,t)=>{
        o.position.y+=.434*sin(t*1.516);o.rotation.y+=.27*sin(t*.973)
      })
    }
    (kit.gardenPlots??=[]).push({x,z,a,k});
    // 圆形基座用三条互相交叠的短碰撞带，贴弧线行走时不会被方形边角绊住。
    q.stop(x,z,10.51,6.08,5);
    q.stop(x,z,8.54,8.24,5);
    q.stop(x,z,5.78,9.79,5);
    lights.push([X(5.812),Z(5.812),5.64,.089,j%3]);
    if(j%3===0)q.person(X(6.631),Z(6.631),6+j,a+PI+.177);
  }
}

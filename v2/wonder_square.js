import {PI,TAU,sin,cos,gold,pearl,navy,mint,ice,range,star,loop,arc,wonderKit} from './wonder_kit.js?v=1012';
import {gilt,light,badge,lotus,clouds,shell,festoon,lamp,bunting,inlay} from './wonder_trim.js?v=1012';
import {balloonStand,pinwheel,pot,streetLamp,borderFlowers} from './wonder_ornaments.js?v=1012';
import {clock,moon,rabbit} from './wonder_landmarks.js?v=1012';
import {ponyPose} from './wonder_motion.js?v=1012';
import {nightShow} from './wonder_fireworks.js?v=1012';
import {skyParade} from './wonder_sky.js?v=1012';
import {strollers} from './wonder_visitors.js?v=1012';
import {wishTree,butterflies} from './wonder_grove.js?v=1012';
import {lightPools,drift} from './wonder_sparkle.js?v=1012';
import {poolSheet} from './park_tide.js?v=1012';

function pony(b,hue){
  b.orb(0,0,0,.827,.425,.346,pearl,12,.17);
  b.orb(-.531,.364,0,.288,.518,.256,pearl,11,.17,-.201);
  b.orb(-.592,.48,0,.252,.52,.284,hue,11,.12,-.157);
  b.orb(-.841,.827,0,.371,.321,.271,pearl,12,.18);
  b.orb(-1.135,.733,0,.263,.192,.205,'#f6b682',10,.19);
  b.orb(-.718,1.144,0,.095,.211,.084,pearl,8,.211,.067);
  b.path([[-.997,1.014,0],[-1.14,1.524,0]],[.097,.008],gold,8,.8);
  for(let s of [-1,1]){
    b.orb(-.959,.863,.241*s,.043,.061,.034,navy,8);
    b.path([[-.921,.502,.12*s],[-.574,.09,.406*s],[.05,-.053,.41*s]],.026,hue,4);
    b.path([[-.451,-.031,.157*s],[-.854,-.321,.18*s],[-.822,-.75+.13*s,.178*s]],[.15,.104,.088],pearl,7,.17);
    b.path([[.445,-.039,.16*s],[.727,-.386,.166*s],[.618+.115*s,-.844,.192*s]],[.174,.116,.088],pearl,7,.17);
    b.tube(.618+.115*s,-.947,.19*s,.123,.154,gilt,7);b.tube(-.822,-.791+.13*s,.178*s,.127,.14,gilt,7);
    b.path([[.093,.322,.281*s],[.095,.152,.349*s],[.02,-.015,.367*s]],.022,gilt,5,.24);
    b.orb(.032,.193,.22*s,.437,.176,.156,hue,10,.33);
    b.relief(.041,.169,.39*s,star(.146),.037,gold,.72);
  }
  b.orb(.092,.404,0,.319,.064,.26,hue,11,.32);
  b.bar([-.235,.626,-.225],[-.235,.626,.225],.034,gold,7,.67);
  for(const u of [-1,1]){
    b.bar([-.438,.358,u*.164],[-.235,.626,u*.154],.026,gilt,6,.48);
    b.ball(-.235,.626,u*.225,.042,gold,7,.79)
  }
  b.path([[.621,.041,0],[.914,.162,0],[1.217,.077,0],[1.31,-.366,0],[1.566,-.667,0]],[.07,.153,.167,.124,.009],hue,8,.25)
}
function roundabout(kit,x,z,v){
  (kit.turntables??=[]).push({x,z,v});
  const {stamp,p}=kit,hue=v?p[0]:p[2];
  stamp('旋木花亭 '+v,b=>{
    b.turn(0,0,0,[[8.36,0,navy],[8.818,.31,p[1]],[8.9,.69,gold],[8.831,.741,pearl],[8.677,.92,pearl],[0,.92,pearl]],40,1,.16);
    b.turn(0,0,0,[[1.49,.91,p[0]],[1.68,1.37,gold],[1.44,1.66,navy],[1.377,6.25,hue],[2.38,6.66,pearl],[3.459,7.78,navy]],20,1,.13);
    for(let i=0;i<12;i++)b.at(0,0,0,i*TAU/12,1,()=>{
      b.box(0,1.81,1.41,.474,4.1,.13,light,0,.87);
      b.path([[0,5.33,1.81],[0,6.356,4.76],[0,6.76,7.98]],.134,gold,6,.38);
      b.glow(0,4.06,1.662,2.41,gold,.716)
    });
    const pt=(a,r,y)=>[r*sin(a),y,r*cos(a)];
    for(let i=0;i<24;i++){
      const a=i*PI/12,u=a+PI/12,c=i%2?pearl:hue;
      for(const [r,y,R,Y] of [[9.36,7.6,6.681,8.47],[6.681,8.47,3.421,9.932],[3.421,9.932,.226,12.83]]){
        b.panel([pt(a,r,y),pt(u,r,y),pt(u,R,Y),pt(a,R,Y)],c,.922+.144*cos(a),.34);
        b.bar(pt(a,r,y),pt(a,R,Y),.042,gold,4,.76)
      }
      b.at(0,0,0,a+PI/24,1,()=>{
        b.box(0,6.462,9.127,2.424,1.154,.23,p[1]);
        b.path(arc(0,6.899,9.324,1.238,.737,PI,TAU,11),.084,gold,6,.93);
        for(let j=0;j<=4;j++)b.ball(cos(j*.785)*1.12,6.886-.588*sin(j*.785),9.383,.072,light,6,1.22);
        if(i%3===0)badge(b,0,7.191,9.443,.654,gold,5);
        else b.orb(0,7.028,9.273,.61,.278,.168,c,9,.77)
      })
    }
    for(let h of [6.872,7.62])b.path(loop(0,h,0,9.343,9.343,48),.102,gold,7,.57);
    b.tube(0,12.51,0,.171,1.77,gold,8);badge(b,0,14.61,0,1.211,gold);
  },x,0,z);
  stamp('旋木转盘',b=>{
    b.tube(0,0,0,8.209,.269,p[0],36,1,.37);
    b.tube(0,.27,0,8.082,.054,'#eaa55f',36);
    for(let i=0;i<28;i++)b.ball(8.17*sin(i*PI/14),.141,8.17*cos(i*PI/14),.104,light,6,1)
  },x,.929,z,0,1,(o,t)=>{o.rotation.y=t*.355});
  for(let j=0;j<10;j++){
    const a=j*PI/5;
    stamp('小马铜杆',b=>b.tube(0,0,0,.054,5.951,gold,8,1,.59),x,1.24,z,a,1,(o,t)=>{
      const p=ponyPose(j,t);
      o.position.x+=p.x+.806*cos(p.yaw);o.position.z+=p.z-.806*sin(p.yaw)
    });
    stamp('独角小马 '+j%3,b=>pony(b,p[j%3]),x,3.374,z,a,1.333,(o,t)=>{
      const p=ponyPose(j,t);
      o.position.set(x+p.x,p.y,z+p.z);o.rotation.y=p.yaw;o.rotation.z=p.tilt
    })
  }
}

// 水花绕天球升落，倾斜星轨与行星采用同一转角。
function orrery(kit){
  const {draw,stamp,p,T,root}=kit;
  const ripple=poolSheet(T,root,0,.69,0,13.53,13.53);
  kit.animate((t,n)=>ripple(t,n));
  draw('迎宾星盘喷泉',b=>{
    b.turn(0,0,0,[[14.22,.09,navy],[14.24,.286,navy],[14.28,.316,gold],[14.26,.511,pearl],[14.427,.664,gold],[14.411,.749,pearl],[13.54,.781,pearl],[13.374,.28,mint]],64,1,.14);
    b.turn(0,0,0,[[5.32,.574,p[1]],[5.46,.791,gold],[4.664,1.33,p[2]],[3.447,2.442,p[1]],[3.741,2.871,gold],[4.118,3.017,pearl],[3.128,3.45,p[2]]],36);
    b.orb(0,7.499,0,4.98,4.98,4.98,'#297cc6',40,.29);
    for(let i=-4;i<=4;i++){
      const y=7.5+i,d=Math.sqrt(25-i*i);
      b.path(loop(0,y,0,d,d,48),i?.057:.12,i?ice:gold,6,i?.37:.82)
    }
    for(let i=0;i<12;i++)b.at(0,7.5,0,i*PI/6,1,()=>{
      b.path(range(33,j=>[0,-5.03*cos(j*PI/32),5.03*sin(j*PI/32)]),.056,gold,5,.62);
      badge(b,0,.264,5.031,.68,gold,4);
    });
    for(let i=0;i<32;i++){
      const a=TAU*i/32;
      b.at(0,0,0,a,1,()=>{
        b.orb(0,.805,13.992,.217,.113,.216,i%2?ice:light,7,1.68);
        b.glow(0,.971,13.881,2.102,i%2?ice:gold,.89);
        if(i%2){
          b.tube(0,.671,9.48,.326,.341,p[1],9);
          b.tube(0,.994,9.48,.364,.146,gold,9);
          b.path(range(20,j=>[0,1.06+sin(PI*j/19)*2.03-.23*j/19,9.48+j*.171]),.068,ice,6,.47)
        }
      });
    }
    for(let s of [-1,1]){
      clouds(b,s*5.486,5.546,4.467,1.974);
      b.path([[s*4.526,5.718,5.125],[s*6.946,6.58,4.604],[s*8.466,8.208,4.62]],.177,gold,8,.48);
      badge(b,s*8.491,8.226,4.646,.823,gold);
      b.path([[s*4.658,5.79,5.291],[s*4.938,7.316,5.291],[s*4.541,8.671,5.291]],.112,gold,6,.51);
      for(let j=0;j<8;j++)b.ball(s*(j+.5)*.604,8.677,5.291,.088,light,6,1.41);
    }
    b.box(0,5.332,5.005,9.326,3.514,.143,p[1]);
    for(let y of [5.48,8.573])b.box(0,y,5.113,9.374,.136,.183,gold,0,.57);
    for(let i=0;i<10;i++){
      const a=i*PI/5;
      const pt=(j,h)=>[3.524*sin(a+j*PI/5),h,3.524*cos(a+j*PI/5)];
      b.panel([pt(0,11.11),pt(.5,13.801),pt(1,11.11)],gold,.96,.79);
      b.ball(...pt(.5,13.858),.181,light,8,1.48)
    }
    b.path(loop(0,11.111,0,3.739),.231,gold,7,.61);
    b.tube(0,12.195,0,.133,2.313,gold,8);
    badge(b,0,15.393,0,2.202,gold);b.glow(0,15.52,.15,9.11,gold,.57);
  });
  stamp('天球行星环',b=>{
    for(let s of [-1,1]){
      const point=t=>[7.28*sin(t),s*3.021*sin(t)+1.218,7.152*cos(t)];
      b.path(range(61,j=>point(j*PI/30)),.072,gold,6,.77);
      for(let j=0;j<20;j++){
        const t=(j+.044*s)*PI/10;
        b.ball(...point(t),j===2||j===14?.461:.111,j%2?light:s>0?p[3]:ice,9,.92)
      }
    }
  },0,11.23,0,0,1,(o,t)=>{o.rotation.y=.248*t});
  stamp('流光水柱',b=>{
    for(let i=0;i<24;i++)b.at(0,0,0,i*PI/12,1,()=>{
      b.path(range(23,j=>[0,.325+(i%2?4.251:5.761)*sin(j/22*PI*.581),9.42-.237*j]),.088,i%2?ice:'#8cd4ff',6,.49);
    })
  },0,.719,0,0,1,(o,t)=>{o.scale.y=.927+.135*sin(t*1.926)});
  for(let j=0;j<5;j++)stamp('水花缎带',b=>{
    for(let i=0;i<24;i++)b.at(0,0,0,i*PI/12,1,()=>b.orb(0,i%2?4.251:5.761,9.42,.134,.207,.126,i%2?pearl:ice,6,.612))
  },0,1.045,0,0,1,(o,t)=>{
    const u=(j*.2+t*.573)%1;o.scale.y=(.931+.13*sin(1.926*t))*sin(u*PI*.581);
    o.scale.x=o.scale.z=1-.5535*u
  });
}

function gates(kit){
  const {draw,p}=kit;
  draw('三色迎宾牌楼',b=>{
    for(let n=0;n<3;n++){
      const X=(n-1)*73,Z=n===1?-47:-18;
      b.at(X,0,Z,0,1,()=>{
        b.box(0,5.78,1.186,24.86,.171,.314,gold,0,.57);
        for(let i=-19;i<=19;i++){
          b.ball(i*.587,5.936,1.346,.091,light,6,1.14);
          if(i%4===0)b.glow(i*.587,5.938,1.526,1.466,gold,.93)
        }
        for(let side of [-1,1]){
          festoon(b,side*6.542,9.982,1.763,6.311,.573,gold,12);
          const x=side*(n===1?13:12);
          if(n===1){
            for(let j=0;j<4;j++)lamp(b,side*9.29,4.866+j*1.493,2.313,.491);
            b.at(side*5.267,9.623,0,0,1.567,()=>lotus(b,p[3],false))
          }else{
            for(const h of [1,1.636,5.326,11.061])b.path(loop(x,h,0,n?2.236:3.756),.127,gold,6,.56);
            for(let j=0;j<6;j++)badge(b,x,2.314+j*1.396,n?2.22:3.709,.443,gold,j%2?4:5);
          }
          clouds(b,side*5.916,9.946,0,2.591);
        }
        if(n===0){b.at(0,12.012,.84,0,2.33,()=>clock(b,p));badge(b,0,15.163,1.251,1.019,gold)}
        if(n===1){
          b.at(0,12.409,.894,0,3.41,()=>moon(b));
          b.at(.447,9.463,1.572,0,2.306,()=>rabbit(b))
        }
        if(n===2)b.at(0,10.084,.697,0,3.051,()=>shell(b,p));
      })
    }
    for(let s of [-1,1])for(let i=0;i<6;i++){
      const x=s*(27+i*15.4);
      for(let j=-1;j<=1;j++)festoon(b,x+j*4.728,3.621,-39.455,4.742,.339,gold,12);
      for(let j=-3;j<=3;j++){
        b.box(x+j*2.03,5.814,-40.521,1.041,2.018,.066,i%2?'#ffb66d':'#72c6cf',0,.825);
        b.box(x+j*2.03,5.799,-40.463,.086,2.072,.068,pearl);
        if(j%3===0)b.glow(x+j*2.03,6.436,-40.199,2.669,gold,.62)
      }
      for(let j=-1;j<=1;j++)b.ball(x+j*6.381,9.343,-40.537,.201,light,7,1.03);
    }
  })
}
export function fairSquare(q){
  const kit=wonderKit(q.ctx,q.root,3),{p,draw,stamp}=kit,lights=[];
  orrery(kit);gates(kit);nightShow(kit);skyParade(kit);
  for(const s of [-1,1])strollers(kit,range(16,i=>[s*(11+i*3.858),-4]),9,5);
  draw('迎宾大道与星光地毯',b=>{
    inlay(b,0,.082,0,21.621,p,16);
    inlay(b,0,.086,39,9.913,p,8);
    inlay(b,0,.088,-29,6.21,p,6);
    for(let s of [-1,1]){
      for(let j=0;j<3;j++){
        const x=s*(10.261+j*.463);
        b.box(x,.073,49,.231,.009,56,[gold,pearl,p[1]][j],0,.261);
      }
      for(let j=0;j<35;j++){
        b.box(9.418*s,.086,21+j*1.61,.426,.007,.426,j%2?gold:p[0],PI*.25,.31);
      }
      for(let j=0;j<6;j++){
        const x=s*(19+8.12*j);
        b.box(x,.072,.89,8.167,.009,.236,p[1],0,.21);b.box(x,.073,-8.63,8.164,.009,.226,p[1],0,.21);
        for(let k=0;k<4;k++)for(const z of [-7.963,.223]){
          b.box(x-3.033+k*2.021,.082,z,.436,.009,.436,k%2?gold:pearl,PI*.25,.3)
        }
      }
      inlay(b,s*73,.074,-3.261,9.41,p,8);
      inlay(b,s*34,.072,24,12.882,p,10);
      inlay(b,s*85,.071,24,13.453,p,12);
      // 两条灯带从车站牵向星盘，主视线中央留空。
      for(let j=0;j<6;j++){
        const z=15+j*8.5;
        bunting(b,[s*16,z],[s*16,z+8.5],5.265,.759,3,p,j%2,.88);
        b.glow(s*16,5.721,z,3.124,gold,.876)
      }
      for(let j=0;j<8;j++){
        const x=s*(25.331+j*11.73);
        b.tube(x,0,44.34,.123,5.738,p[1],7);
        b.ball(x,5.764,44.34,.173,light,7,1.47);
        if(j!==7)bunting(b,[x,44.34],[x+s*11.73,44.34],5.483,.941,3,p,j%2,1.21);
        q.stop(x,44.34,.283,.283)
      }
    }
  });
  for(let s of [-1,1]){
    roundabout(kit,s*85,24,s===1?1:0);
    // 星月与风车花园，驻足拍照的主题在两翼错开。
    for(let j=0;j<10;j++){
      const a=j*PI/5;
      stamp('喷泉花阶 '+j%2,b=>borderFlowers(b,p,j%2),s*34+sin(a)*8.547,1.019,24+cos(a)*8.547,a,.936);
    }
    stamp('音乐花台',b=>{
      b.turn(0,0,0,[[4.99,.66,p[1]],[4.92,1.336,gold],[4.21,1.539,pearl],[3.992,2.22,p[0]],[3.549,2.359,gold],[0,2.359,pearl]],28);
      clouds(b,0,3.18,0,4.31);
    },s*34,0,24);
    if(s<0){
      stamp('月兔许愿台',b=>{moon(b);b.at(.176,-.948,.31,0,.786,()=>rabbit(b))},s*34,7.08,24,.57,4.65)
    }else{
      stamp('繁花风车座',b=>b.turn(0,0,0,[[1.36,1,gold],[1.421,3.5,pearl],[.986,5.4,p[2]],[.74,8.13,p[1]],[0,9.6,gold]],12),s*34,0,24);
      pinwheel(kit,s*34-.81,7.55,25.219,4.81,-.61,1)
    }
    for(let j=0;j<4;j++){
      const x=s*(21+j*24);
      wishTree(kit,x,48,.24*s,.971+.11*(j%2),j%2?0:1);
      q.stop(x,48,1.36,1.36,5);
    }
    for(const [x,z] of [[s*105,21],[s*56.4,24],[s*97,-18.5]]){
      wishTree(kit,x,z,-.24*s,1.16,x<0?0:2);
      q.stop(x,z,1.46,1.46,5);
      lights.push([x,z,4.61,.109,0])
    }
    butterflies(kit,s*31,29.759,0,s*3+6);
    for(let j=0;j<5;j++){
      const x=s*11.968,z=25.4+j*8.42;
      pot(kit,x,.076,z,1.063,j%2);q.stop(x,z,1.867,1.867);
      if(j%2===0)balloonStand(kit,x,1.19,z,.34*s,1.255,j%2);
      else streetLamp(kit,x,.214,z,0,1.186,1);
      lights.push([x,z,6.82,.118,j%2])
    }
    for(let j=0;j<10;j++){
      const x=s*(21+j*9.239);
      stamp('路边花丛 '+j%2,b=>borderFlowers(b,p,j%2),x,.029,-34.382,0,1.05);
      if(j%2===0){streetLamp(kit,x,0,-34.49,0,1.16,1);q.stop(x,-34.49,.46,.46)}
      else balloonStand(kit,x,.584,-34.42,.24,1.024,j%2);
      lights.push([x,-35.6,6.41,.104,j%3])
    }
    for(let j=0;j<4;j++){
      const x=s*(23.9+j*10.816);
      for(const z of [-9.94,2.45]){
        pot(kit,x,.034,z,1.226,j%2);q.stop(x,z,2.21,2.21);
        if(j%2)streetLamp(kit,x,.726,z,0,1.139);
        else balloonStand(kit,x,1.09,z,0,1.143,j%2);
        lights.push([x,z,4.56,.112,j%3])
      }
    }
    for(const i of [-1,1]){
      const x=73*s+i*10,z=-8.74;
      streetLamp(kit,x,.08,z,0,1.143,1);q.stop(x,z,.64,.64);
      pot(kit,x,.094,z,1.112);lights.push([x,z,6.492,.103,0])
    }
    for(let j=0;j<4;j++){
      const x=s*(33+19.246*j);
      for(const z of [12,36.75]){q.person(x,z,j+6,s*.467);q.person(x-1.38,z+.473,j+3,-s*.61)}
    }
  }
  for(let i=0;i<14;i++)lights.push([sin(i*PI/7)*14.1,cos(i*PI/7)*14.1,5.41,.118,i%2?0:2]);
  lightPools(kit,lights);drift(kit,[[0,0,16,16],[34,24,9,9],[-34,24,9,9],[0,45,14,19]]);
  q.ctx.fairRide?.setup(kit,q);
  const run=kit.finish();
  q.tick((dt,t,n)=>{q.s.paint.material.color.setRGB(1-n*.77,1-n*.712,1-n*.531);run(t)})
}

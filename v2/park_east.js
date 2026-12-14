// 传统题材由原创灯谜、剪影和场景构件表现，独立保存每馆记录。
import {parkLand} from './park_rides.js?v=905';
import {pagoda} from './park.js?v=905';
const list=[
  ['丛林飞龙','rail'],['穿越火焰山','rail'],['女娲补天','stage','石虹云'],['神州塔','tower'],
  ['九州神韵','stage','河山海'],['梁山伯与祝英台','stage','书花蝶'],['梨园游记','stage','锣鼓笛'],['缤纷华夏','stage','衣舞歌'],
  ['哪吒闹海','raft'],['牛郎织女','stage','星桥月'],['时空穿梭','rail'],['飞跃河谷','raft'],
  ['高空飞翔','spin'],['疯狂马戏团','spin'],['双层转马','spin'],['飓风飞椅','spin'],
  ['情侣飞车','rail'],['波浪小火车','rail'],['方特小镇','stage','茶灯扇'],['节庆广场','stage','狮鼓龙']
];
const ink='#213a47',red='#ab3f2e',gold='#f3ae4a',cream='#ffe1a5';
export function oriental(ctx){
  parkLand(ctx,1,list,(q,d)=>{
    const {x,z,i,k}=d,{box:b,oval:o,tube:t,beam}=q;
    // 瓦檐、门钉、灯笼与攒尖顶。
    for(let j=-5;j<=5;j++){
      const u=x+j*1.07,h=4.81+.55*(Math.abs(j)/5)**4;
      b(u,h,z+17,1.17,.25,2.45,ink);b(u,h+.25,z+17,1.18,.14,.77,'#467071');
      b(u,h+.39,z+17,1.1,.07,.17,gold);
    }
    for(const sd of [-1,1]){
      for(let a=0;a<6;a++){
        const u=x+sd*(4.87+a*2.6);
        if(!a||a===5)t(u,.06,z+17,.12,3.2,red);
        const h=3.2-.47*Math.sin(a*Math.PI/5);
        o(u,h,z+17,.37,.47,.37,'#fa5831',8);t(u,h-.56,z+17,.16,.16,gold);
        if(a<5)beam(u,h+.5,z+17,u+sd*2.6,3.7-.47*Math.sin((a+1)*Math.PI/5),z+17,.037,ink,4);
      }
      if(k==='stage'){
        const u=x+sd*11.63;
        b(u,0,z-1,4.46,8.2,16,cream);
        for(let j=0;j<5;j++)b(u,8.1+j*.5,z-1,6.07-j*.97,.51,17.83-j*.91,ink);
        for(let j=0;j<4;j++){
          b(u,.55+j*1.84,z+7.21,3.14,1.5,.28,red);
          for(let f=-2;f<=2;f++)b(u+f*.54,.64+j*1.84,z+7.42,.41,1.27,.22,gold);
        }
        t(u,0,z+8,.42,8.3,red);
      }
      if(k==='rail'){
        for(let j=0;j<12;j++){
          const a=j*2.37,u=x+sd*(7+Math.sin(a)*2.3),v=z+Math.cos(a)*3;
          if(i===1)q.turn(u,0,v,[[2.4,0,red],[2.01,j*.4,'#ef5a23'],[.96,3+j*.49,gold],[0,4+j*.54,'#f89836']],6);
          else if(i===0)q.tree(u,v,6+j*.91);
        }
      }
    }
    if(k==='tower'){
      for(let j=1;j<=4;j++)q.turn(x,j*4,z,[[0,0,red],[1.6,0,cream],[1.88,.4,ink],[1.54,.77,ink]],8);
    }
    if(!i){
      for(const sd of [-1,1])for(let j=0;j<5;j++)pagoda(q,sd*106,-108+j*49,3,3.32);
    }
  });
}

// 原模型在红楼横廊和一期前厅外侧只建了外立面。把门、通道和碰撞放在同一个地坪上。
import {fitout} from './arcade_kit.js?v=886';
const shops=['山海咖啡','屿上女装','南风花房','鹭岛小食','光影书舍','童年玩具','香氛实验室','海风烘焙'];
const tones=['#20615c','#ae4b47','#293d54','#ba6537','#50604d','#4078a0'];
export function galleria(T,parent,base,red){
  const q=fitout(T,parent,red?'红宝石南廊':'一期西廊',base),{box:b,sign,plant,bench}=q;
  const [x0,x1,z0,z1]=red?[-88,-56,3,82]:[-96,-8,9.6,36.2];
  const X=(x0+x1)/2,Z=(z0+z1)/2,W=x1-x0,D=z1-z0,y=.05,obs=[];
  b(X,-.17,Z,W,.22,D,'#ecdecc');
  // 盒体底面不生成，吊顶单独封底。
  q.panel([[x0,4.37,z0],[x1,4.37,z0],[x1,4.37,z1],[x0,4.37,z1]],'#fff0db');
  for(let x=x0+1;x<x1;x+=2)b(x,y+.001,Z,.012,.002,D,'#c3b8ac');
  for(let z=z0+1;z<z1;z+=2)b(X,y+.001,z,W,.002,.012,'#c3b8ac');
  const wall=(x,z,w,d)=>b(x,y,z,w,4.35,d,'#eed9bd');
  wall(x0,Z,.12,D);wall(X,z1,W,.13);
  if(red){wall(x1,Z,.12,D);wall(x0+5,z0,10,.1);wall(x1-5,z0,10,.1);}
  else {wall(X,z0,W,.12);wall(x1,18.55,.12,17.9);wall(x1,35.55,.12,1.3);}
  const along=red?D:W,N=Math.floor(along/9),stride=along/N;
  const local=(u,v)=>red?[X+v,z0+u]:[x0+u,Z+v];
  function block(u,v,w,d){const [x,z]=local(u,v);obs.push([x,z,(red?d:w)/2+.23,(red?w:d)/2+.23]);}
  function box(u,v,h,w,d,H,c){const [x,z]=local(u,v);b(x,y+h,z,red?d:w,H,red?w:d,c);}
  for(const sd of [-1,1]){
    for(const offset of [3.8,4.1,6.6]){
      box(along/2,sd*offset,.006,along,.12,.007,offset===4.1?'#bd9565':'#526471');
      box(along/2,sd*offset,4.12,along,.16,.22,offset===4.1?'#684536':'#fffbdf');
    }
    const end=red?12.2:10.6;
    for(let j=0;j<N;j++){
      if(!red&&j===N-1&&sd===1)continue;
      const u=(j+.5)*stride,i=j+(sd+1)*2,c=tones[i%6],w=stride-.32;
      const slot=(v,h,width,d,H,color,du=0)=>box(u+du,sd*v,h,width,d,H,color);
      slot(end+.7,0,w,1,3.75,'#ad8b74');slot(end+.17,.05,w,.08,3.1,'#ffdda2');
      slot(end-1,3.08,w,3.75,1.21,c);slot(end-1,3,w,3.74,.075,'#ffefb4');
      const [x,z]=local(u,sd*(end-2.89));
      sign(x,3.27,z,w-.15,.84,shops[i%8],c,'#fff9e4',red?-sd*Math.PI/2:sd===1?Math.PI:0);
      for(const dir of [-1,1]){
        slot(end-1.1,0,.38,3.8,4.28,'#bda282',dir*w/2);
        slot(end-2.96,0,.12,.14,3.1,'#634643',dir*(w/2-.3));
        slot(end-1.6,.02,2.17,1.1,.58,'#f3cca0',dir*2.42);
        const [px,pz]=local(u+dir*2.42,sd*(end-1.6));
        if(i%3===0)plant(px,.65,pz,1.18);
        else for(let f=0;f<4;f++)slot(end-1.58,.61,.36,.52,.42+(f*5+i)%7*.117,tones[(i+f)%6],dir*(1.7+f*.48));
        block(u+dir*2.42,sd*(end-1.6),2.2,1.15);
      }
      block(u-w/2,sd*(end-1),.38,3.85);block(u,sd*(end+1.6),w,2.87);
      for(let a=0;a<4;a++){
        slot(end-.09,.47+a*.58,w-.78,.55,.087,'#805849');
        for(let f=-5;f<=5;f++)slot(end-.1,.56+a*.58,.39,.34,.33,tones[(a+f+6+i)%6],f*.63);
      }
    }
  }
  for(let j=0;j<N;j++){
    const u=(j+.5)*stride;
    if(j%2===1){
      const [x,z]=local(u,0);bench(x,y,z,3,red?Math.PI/2:0);block(u,0,3.2,.7);
      for(const s of [-1,1]){plant(...[local(u+s*2,0)[0],y,local(u+s*2,0)[1]],1.18);block(u+s*2,0,1,1);}
    }
    box(u,0,4.09,.32,16,.26,'#795648');
    for(const v of [-2.3,2.3]){
      const [x,z]=local(u,v);
      q.tube(x,3.64,z,.033,.57,'#815139',7);q.oval(x,3.57,z,.42,.23,.42,'#fff8d6',10);
    }
  }
  q.flush();
  return {inHall:(x,z)=>x>x0+.22&&x<x1-.22&&z>z0+.2&&z<z1-.24||
    (red?x>-77.7&&x<-66.3&&z>2.35&&z<4:x>-9&&x<-7.6&&z>27.85&&z<34.65),
    blocked:(x,z)=>obs.some(([a,d,w,h])=>Math.abs(a-x)<w&&Math.abs(d-z)<h)};
}

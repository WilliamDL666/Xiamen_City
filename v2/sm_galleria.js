import {ruby} from './ruby_hall.js?v=1012';
// 原模型在红楼横廊和一期前厅外侧只建了外立面。把门、通道和碰撞放在同一个地坪上。
import {fitout} from './arcade_kit.js?v=1012';
import {kiosk} from './sm_kiosk.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';
const tones=['#246960','#ab4649','#293d54','#ad592c','#50604d','#4078a0'];
export function galleria(T,parent,base,red,east=false){
  const q=fitout(T,parent,red?'红宝石南廊':east?'一期东廊':'一期西廊',base),{box:b,sign,plant,bench}=q;
  const spots=[],people=[],side=east?-1:1;
  const [x0,x1,z0,z1]=red?[-88,-56,3,82]:east?[8,96,9.6,36.2]:[-96,-8,9.6,36.2];
  const X=(x0+x1)/2,Z=(z0+z1)/2,W=x1-x0,D=z1-z0,y=.05,obs=[];
  const hall=red&&ruby;
  if(!hall){
  b(X,-.17,Z,W,.22,D,'#ecdecc');
  // 盒体底面不生成，吊顶单独封底。
  q.panel([[x0,4.37,z0],[x1,4.37,z0],[x1,4.37,z1],[x0,4.37,z1]],'#fff0db');
  for(let x=x0+1;x<x1;x+=2)b(x,y+.001,Z,.012,.002,D,'#c3b8ac');
  for(let z=z0+1;z<z1;z+=2)b(X,y+.001,z,W,.002,.012,'#c3b8ac');
  }
  const wall=(x,z,w,d)=>b(x,y,z,w,4.35,d,'#eed9bd');
  wall(east?x1:x0,Z,.12,D);wall(X,z1,W,.13);
  if(red){wall(x1,Z,.12,D);wall(x0+5,z0,10,.1);wall(x1-5,z0,10,.1);}
  else {wall(X,z0,W,.12);wall(-8*side,18.55,.12,17.9);wall(-8*side,35.55,.12,1.3);}
  const along=red?D:W,N=Math.floor(along/9),stride=along/N;
  const local=(u,v)=>red?[X+v,z0+u]:[side*(u-96),Z+v];
  function block(u,v,w,d){const [x,z]=local(u,v);obs.push([x,z,(red?d:w)/2+.23,(red?w:d)/2+.23]);}
  function box(u,v,h,w,d,H,c){const [x,z]=local(u,v);b(x,y+h,z,red?d:w,H,red?w:d,c);}
  for(const sd of [-1,1]){
    if(!hall)for(const offset of [3.8,4.1,6.6]){
      box(along/2,sd*offset,.006,along,.12,.007,offset===4.1?'#bd9565':'#526471');
      box(along/2,sd*offset,4.12,along,.16,.22,offset===4.1?'#684536':'#fffbdf');
    }
    const end=red?hall?14.78:12.2:10.6;
    for(let j=0;j<N;j++){
      if(!red&&j===N-1&&sd===1)continue;
      const n=j+(sd>0?N:0),u=(j+.5)*stride,c=hall?['#543e32','#22202a','#863631','#f5e5d2','#336858','#be7044'][n%6]:tones[(n+2*Number(east))%6],w=stride-.34;
      const slot=(v,h,width,d,H,color,du=0)=>box(u+du,sd*v,h,width,d,H,color);
      const [ox,oz]=local(u,sd*(end-4.6)),a=red?-sd*Math.PI/2:sd===1?Math.PI:0;
      const F={ox,oz,nx:red?sd:0,nz:red?0:sd,tx:red?0:side,tz:red?1:0};
      const series=red?2:east?1:0;
      kiosk(q,spots,people,'bay'+series+'_'+n,(n+series*2)%17,series,F,y,w,4.3);
      slot(end+.37,0,w,1,3.75,'#ad8b74');
      slot(end-2.38,3.08,w,4.78,1.21,c);slot(end-2.38,3,w,4.79,.075,'#ffefb4');
      const [x,z]=local(u,sd*(end-4.79)),shop=spots.at(-1).shop;
      sign(x,3.28,z,w-.22,.84,shop.name,c,'#fff9e4',a,'L1    /    '+(red?'RUBY':east?'EAST':'WEST')+'    '+String(n+1).padStart(2,'0'));
      slot(end-4.79,3.09,w,.05,.043,'#f1b558');
      if((n+series)%3===0){
        for(let d=-6;d<=6;d++)slot(end-5.08,2.845,w/13,.81,.194,d%2===0?c:'#fff0c4',w*d/13);
      }
      for(const dir of [-1,1]){
        slot(end-2.21,0,.34,4.86,4.28,'#be9468',dir*w/2);
        slot(end-4.71,0,.12,.14,3.1,'#634643',dir*(w/2-.3));
        block(u+dir*2.45,sd*(end-3.11),2.75,1.21);
        block(u+dir*(w/2-.13),sd*(end-2.24),.47,4.72);
      }
      if(hall){
        const [fx,fz]=local(u,sd*(end-4.94));
        sign(fx,3.13,fz,Math.min(8.65,w),.928,shop.name,c,n%6===3?'#543e31':'#fff9eb',a);
        for(let t=-8;t<=8;t++)slot(end-4.85,2.96,.095,.21,.087,t%2?'#ffefcc':'#bc9567',.51*t);
      }
      const depth=(red?16:13.3)-end+.98;
      block(u,sd*(end-.98+depth/2),w,depth);
    }
  }
  if(!hall)for(let j=0;j<N;j++){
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
  makeFolk(T).crowd(q.root,people);
  return {spots,root:q.root,inHall:(x,z)=>x>x0+.22&&x<x1-.22&&z>z0+.2&&z<z1-.24||
    (red?x>-77.7&&x<-66.3&&z>2.35&&z<4:x*side>-9&&x*side<-7.6&&z>27.85&&z<34.65),
    blocked:(x,z)=>obs.some(([a,d,w,h])=>Math.abs(a-x)<w&&Math.abs(d-z)<h)};
}

// 依照厦门市园林植物园「雨林世界」溪潭、雾森、踏石及悬挂蕨类的实拍。
// 接到原来贯通景区的步行路。实景范围更大，这里是可连续行走的一段。
import {streetscape,bollard} from './foreshore.js?v=1012';
import {winding} from './garden_trail.js?v=1012';
import {grove} from './rain_grove.js?v=1012';
import {rainforestAir} from './rain_haze.js?v=1012';

const {sin,cos,abs,min,max}=Math;
const Y=105.47,rx=7.63,rz=6.34;
const center=x=>.35-.272*x+.856*sin(x*.56)+.444*sin(.23+x*.91);
const test=(x,z)=>(x/rx)**2+(z/rz)**2;
const stone=['#aeaa93','#b4ad96','#959684','#bcb699','#939486'];
const wood='#886045',light='#d8ac6a';
export const rainGarden={
  dx:-8.91,dz:3.26,w:20,d:15,yaw:1.982,
  garden:{
    y:Y,spot:[-9.18,.15],
    clear:(x,z)=>(x>-21&&x<22&&z>-20&&z<23)||(x>10&&x<20&&z<-16&&z>-27),
    install(ctx,s){
      streetscape(ctx,{id:'mist',title:'雨林世界 · 踏石听泉',at:[s.x,s.z,0],radius:34,horizon:1210,near:175,labels:4,build});
    }
  }
};
function stepping(k){
  const {q,fine,floors,land}=k;
  // 水下铺浅滩，边缘踏空后可以直接走回卵石上。
  floors.push((x,z)=>test(x,z)<1?Y-.134:null);
  const sockets=[];
  for(let j=-9;j<=9;j++){
    const x=j*.846,z=center(x),h=Y+.103+.041*sin(j);
    const r=.81+.083*sin(j*2.42);
    q.pole(x,h-.224,z,r,.448,stone[(j+9)%5],.21,9,r*.96);
    q.pole(x,h-.026,z,r*.961,.054,stone[(j+11)%5],.28,9,r*.9);
    for(let l=0;l<5;l++){
      const t=2.41*l+j;
      fine.orb(x+.453*sin(t),h+.006,z+.48*cos(t),.12,.006,.036,l%2?'#827f63':'#cfccad',.18,0,t);
    }
    sockets.push([x,z,h,r]);
  }
  floors.push((x,z)=>{
    if(abs(x)>8.62||abs(z)>4.23)return null;
    const i=Math.round(x/.846)+9;
    let h=null;
    for(let j=max(i-1,0);j<=min(i+1,18);j++){
      const [u,v,y,r]=sockets[j];
      if((u-x)**2+(v-z)**2<(r*.945)**2)h=max(h||0,y);
    }
    return h;
  });
  for(let i=0;i<49;i++){
    const a=i*Math.PI*2/49,x=rx*cos(a),z=rz*sin(a);
    if(abs(z-center(x))<2.37)continue;
    const h=.62+.337*cos(i*2.13),b=land(x,z);
    q.orb(x,Y-.23,z,1.22,h,.94,stone[i%5],.164,1,a);
    if(b<Y-.62)q.pole(x,(Y+b)*.5-.18,z,1.6,Y-b+.42,'#595d47',.109,8,.89);
    if(i%4)q.orb(x,Y+h*.62-.17,z,.83,.17,.66,i%2?'#738640':'#537538',.172,0,a);
    k.stop(x,z,1.25,1,b-.5,Y+h);
  }
  for(const [x,z,r] of [[-2.1,-2.86,.815],[3.12,-3.24,.55],[-3.8,3.75,.37],[1.05,4,.91]]){
    q.orb(x,Y-.195,z,r*1.31,r*.83,r,'#a5a397',.177,1,x*.96);
    k.stop(x,z,r*1.814,r*1.24,Y-1,Y+.512);
    for(let j=0;j<9;j++){
      const a=j*2.4;
      fine.orb(x+1.23*r*cos(a),Y+.014,z+r*1.09*sin(a),.074,.004,.031,'#aab960',.173,0,a);
    }
  }
}
function walkway(k){
  const {floors,q,fine,land,sign,stop}=k,Y1=Y+.217;
  const apron=(xs,w)=>winding(k,xs,w,{colors:['#aaa890','#b6ac9b','#9d9d8f','#d1cbb4'],edge:.061,
    design:x=>Y+.13-max(0,-10.6-x)*.348-max(0,x-11.5)*.25});
  apron([[-26,7.64],[-23,6.89],[-20,5.9],[-17,5.29],[-15,4.36],[-13,4.01],[-11,3.5],[-9,3.11],[-7.48,center(-7.48)]],3.25);
  apron([[7.51,center(7.51)],[9,-2.11],[11.4,-2.41],[13,-3.21],[15,-4.065]],3.166);
  const road=winding(k,[[-26.6,15.21],[-23,15.35],[-20,15.44],[-17,15.74],[-14,16.08],[-11,16.24],[-8,15.46],[-5,14.85],[-2,14.04],[2,12.82],[6,11.84],[9,10.96],[12,10.1],[16,8.93],[19,8.15],[22,7.35]],2.64,
    {swap:true,colors:['#9b907c','#a09582','#978d7a','#bfb491']});
  // 木栈道从西岸折向北岸，再从东岸回到原步道。
  function deck(x,z,w,d){
    const along=w>d;
    const n=Math.ceil(max(w,d)/.256),s=max(w,d)/n;
    floors.push((u,v)=>abs(u-x)<=w*.5&&abs(v-z)<=d*.5?Y1:null);
    q.box(x,Y1-.123,z,w,.186,d,'#624937',.145);
    for(let i=0;i<n;i++){
      const a=(i+.5-n/2)*s;
      q.box(x+(along?a:0),Y1-.026,z+(along?0:a),along?s-.012:w,.052,along?d:s-.012,i%2?'#b17d4e':'#b28358',.217);
    }
  }
  const X=9.03,D=8.69;
  deck(0,-D,2*X+2.4,2.4);deck(-X,-2.579,2.39,9.82);deck(X,-4.944,2.39,5.09);
  function rail(a,b){
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.36);
    let prev;
    for(let i=0;i<=n;i++){
      const f=i/n,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;
      const h=land(x,z)-.215;
      q.pole(x,(Y1+h+.935)*.5,z,.087,Y1-h+.962,wood,.186,7);
      q.pole(x,Y1+1,z,.11,.087,light,.45,7);
      if(i%3===0)q.pole(x,Y1+.855,z,.108,.14,'#ffda83',1.026,7);
      if(prev)for(const v of [.35,.893])q.beam([x,Y1+v,z],[prev[0],Y1+v,prev[1]],.083,light,.252);
      prev=[x,z];
    }
    stop((a[0]+b[0])/2,(a[1]+b[1])/2,abs(a[0]-b[0])+.09,abs(a[1]-b[1])+.09,Y1-1,Y1+1);
  }
  rail([-10.12,-9.8],[10.12,-9.8]);
  for(let a of [-1,1]){
    rail([10.12*a,-9.8],[10.12*a,a>0?-4.24:1.354]);
    rail([7.97*a,-7.54],[7.97*a,a>0?-4.24:1.354]);
    rail([7.97*a,-7.54],[1.03*a,-7.54]);
  }
  for(const d of [-.64,.64])fine.pole(-10.17,Y1+.59,d-.28,.048,1.225,wood,.21,6);
  fine.box(-10.17,Y1+1.056,-.28,.105,.565,1.84,wood,.16);
  sign(-10.11,Y1+1.056,-.28,1.79,.526,'桫椤 · 观察点','ALSOPHILA','#20503d','#edeabc',Math.PI/2);
  const h=land(12.16,-12.2);
  q.orb(12.16,h+.752,-12.2,1.95,1.412,1.48,'#8f8571',.18,1);
  q.box(12.13,h+1.138,-13.198,2.27,.806,.961,'#857c68',.18);
  sign(12.13,h+1.14,-13.692,2.16,.714,'雨林世界','',null,'#fff',Math.PI,(g,w,H)=>{
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#683b20';g.font='bold 106px KaiTi,serif';g.fillText('雨林世界',w*.5,H*.535);
    g.fillStyle='#f9e7b6';g.fillText('雨林世界',w*.5,H*.5);
  });
  stop(12.16,-12.2,2.2,2,h-.61,h+2);
  for(const z of [-21,-8,3,11,17]){
    const x=road.center(z)+1.19;
    bollard(k,x,road.high(x,z),z);
  }
  const path=[-24,-21,-17,-14,-10,-7,-4,-1,2,6,10,14,18,22].map(z=>{
    const x=road.center(z);return [...k.world(x,z),road.high(x,z)];
  });
  k.ctx.streetRhythm?.promenade(39,path,.418,5,7,19);
}
function build(k){
  // 远处仍有水面和遮挡，靠近后才计算涟漪和雾。
  const pool=[];
  for(let j=0;j<48;j++)pool.push([rx*cos(j*Math.PI/24),Y-.052,rz*sin(j*Math.PI/24)]);
  k.q.face(pool,'#2e7466',.13);
  stepping(k);walkway(k);grove(k,Y);rainforestAir(k,Y,rx,rz);
}

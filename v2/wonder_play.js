import {dishTargets,pointToOrder} from './sample_aim.js?v=1012';
import {PI,TAU,sin,cos,gold,star,heart,pearl} from './wonder_kit.js?v=1012';

const cone=[['草莓双球',13,11],['牛乳甜筒',9,7],['花生冰淇淋',12,9]];
const pop=[['焦糖爆米花（大）',15,13],['可乐（大）',6,6]];
const ice=[['海盐拿铁',15,10],['西瓜汁',12,10],['酸梅汤',8,7],...cone];
const local=[['沙茶面',22,23],['鸡肉串',10,9],['手作鱼丸',12,11],['鲜椰青',12,10]];
const tea=[['虾饺皇',16,16],['功夫茶',8,7],['蛋挞',9,8]];
const shops=[['风铃茶屋',tea],['甜心冰站',ice],['海风小食',local]];

// 传入建模时的局部锚点。餐车前沿、每个圆凳与亭内靠背都是各自实物的位置。
function food(p,x,z,a,name,rows,seat=null,r=2.14,shows){
 const {c}=p.kit;
 const cb=()=>c.tablePlay.menu(name,rows,{id:'fair_'+name,angle:a,seat,aim:cb.aim?.(),keep:()=>p.root.visible});
 pointToOrder(c,cb,rows,shows);
 p.act(x,z,name+(seat?' · 坐下点单':' · 点单'),cb,r);
 if(!p.counters.some(v=>v.name===name)&&!seat)p.counters.push({name,x,z,a})
}
function point(p,x,z,a,h,top,reach,side){
 return {x:p.root.position.x+x,z:p.root.position.z+z,a,y:p.root.position.y+h,top,reach,side}
}
function shaded(p,x,z,a,k=1){
 for(const i of [1,2,4,5]){
   const u=a+i*PI/3;
   p.rest({title:'花园凉亭',a:u+PI,x:x+1.94*k*sin(u),z:z+1.94*k*cos(u),h:.766*k},1.65)
 }
}
function cabin(p,x,z,a,k,u=false){
 const [name,rows]=shops[k],r=u?3.37:2.891;
 for(const s of [-1,1])food(p,x+r*sin(a)*s,z+r*cos(a)*s,a+(s>0?PI:0),name,rows,null,2.868)
}
function wishing(p){
 const {kit}=p,{stamp}=kit;
 let at=-30,source=null;
 const pieces=[];
 for(let i=0;i<27;i++){
   const row=stamp('心愿花雨 '+i%3,b=>{
     b.relief(0,0,0,i%3===0?heart(.262):star(.162,4),.026,[kit.p[0],gold,pearl][i%3],.93)
   },0,0,0,0,1,(o,t)=>{
     if(!source)return;
     const u=(t-at-(i%7)*.19)/4.99;
     if(u<0||u>=1){o.scale.setScalar(.001);return}
     const w=i*2.393+u*3.87,r=(.23+.56*sin(PI*u))*source.r;
     o.position.set(source.x+r*sin(w),source.h+9.19*u+.143*cos(i+u*12.7),source.z+r*cos(w));
     o.rotation.y=source.a+.54*cos(7*u+i);o.rotation.z=.52*sin(u*8+i);
     o.scale.setScalar(Math.pow(sin(PI*u),.44)*(1.244+.348*cos(i)))
   });
   row.hidden=true;pieces.push(row)
 }
 kit.animate(t=>{
   if(source&&t-at>6.37){source=null;for(const row of pieces)row.hidden=true}
 });
 function cast(x,z,r,h,a,title){
   source={x,z,r,h,a};at=p.time;for(const row of pieces)row.hidden=false;
   kit.windUntil=at+6.27;
   kit.c.toast?.(title,'心愿花雨 · 看星光升起来');kit.c.fieldAudio?.shot('click',.264)
 }
 p.cast=cast;
 function make(x,z,r,h,a,name,count=1){
   for(let j=0;j<count;j++){
     const u=a+j*TAU/count,X=x+r*sin(u),Z=z+r*cos(u);
     p.act(X,Z,name+' · 许愿',()=>cast(x,z,r,h,u,name),2.99)
   }
 }
 if(p.n===3){
   make(0,0,15.47,1.241,0,'星盘喷泉',22);
   make(-34,24,9.487,2,0,'月兔花台',12);
   make(34,24,9.487,2,0,'风车花台',12)
 }
 for(const g of kit.gardenPlots||[]){
   if(g.k===0&&p.n===0)continue;
   const name=g.k===0?p.n===1?'锦鲤灯笼':'月光珍珠':g.k===2?'旋转风车':'玫瑰拱门';
   make(g.x,g.z,6.25,1.64,g.a,name,g.k===0?8:4)
 }
}
export function openPromenade(p){
 const {kit,n,site}=p;
 p.counters=[];wishing(p);
 if(n===3){
   for(const s of [-1,1]){
     for(let i=0;i<12;i++)p.rest({title:'林荫长椅',x:s*(21+i*8),z:44,h:.46,a:PI},1.496);
     for(let i=0;i<=6;i+=2)p.rest({title:'大道长椅',x:14*s,z:15+i*8.5+.943,h:.46,a:-s*PI/2},1.32);
     for(const [idx,name,rows] of [[3,'海风冰室',ice],[4,'闽南好食',local]]){
       const x=s*(27+idx*15.4);
       for(const f of [0,-4.75,4.75])food(p,x+f,-39.127,PI,name,rows,null,3.06)
     }
   }
 }else if(n===4){
   const pos=p.root.position;
   for(const [i,x,z,a] of kit.islandCarts){
     const items=i?cone:pop,points=[];
     for(let j=0;j<5;j++){
       points.push([j*.473-.931,i?1.562:1.495,.562,i?j%3:0,.202]);
       points.push([j*.473-.931,1.506,-.24,i?j%3:1,.159])
     }
     food(p,x+2.096*sin(a),z+2.096*cos(a),a+PI,i?'云朵甜筒':'焦糖爆米花',items,null,2.319,
       dishTargets(pos.x+x,pos.y,pos.z+z,a,points));
   }
   const cones=Array.from({length:18},(_,j)=>[2.281*sin(j*PI/9),1.837,2.281*cos(j*PI/9),3+j%3,.241]);
   const showcase=dishTargets(pos.x-1,pos.y,pos.z+27,0,cones);
   for(let j=0;j<10;j++){
     const a=j*PI/5;
     food(p,-1+3.686*sin(a),27+3.686*cos(a),a+PI,'海盐冰室',ice,null,1.71,showcase);
   }
   for(let j=0;j<6;j++){
     if(j===3)continue;
     const a=j*PI/3+(j<3?-.125:.125);
     const tx=-1+6.038*sin(a),tz=27+6.038*cos(a);
     for(const side of [-1,1]){
       const x=tx+.915*side*cos(a),z=tz-.915*side*sin(a),u=a-side*PI/2;
       food(p,x,z,u,'海盐冰室',ice,point(p,x,z,u,.64,.401,.562,side),1.51)
     }
   }
   for(const x of [-81,-47,-30,49,78]){
     const z=x===78?6:31;
     for(const s of [-1,1]){
       p.rest({title:'沙滩伞座',x:x+2*s,z,a:-s*PI/2,h:.48})
     }
   }
   for(const [,x,z,a] of kit.islandShades)shaded(p,x,z,a,.947);
   for(const [j,[x,z,a]] of kit.islandCabins.entries())cabin(p,x,z,a,j%3,true)
 }else{
   for(const u of site.restSpots||[])p.rest(u,1.48);
    for(const [x,z,a,v] of site.plan.boulevard.stations){
     if(v===0)shaded(p,x,z,a);
     else cabin(p,x,z,a,(v-1+n)%3)
   }
   for(const {name,entry:[x,z,a]} of site.foodStops||[]){
     if(!p.counters.some(v=>v.name===name))p.counters.push({name,x,z,a})
   }
 }
}

// 四座商场都沿用本来的空间和行走网格。吊装跟着中庭一起装卸，每座只加一批顶点色。
import {MeshBasicMaterial} from 'three';
import {carve} from './finish_carve.js?v=1012';
const {cos,sin,PI}=Math,TAU=2*PI;
const gold='#ca8337',ivory='#fff1cc',beam='#ffeaa1',teal='#167682',deep='#144562',red='#be3432';
const path=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
function wire(k,x,y,z,roof){k.box('#9f7851',x,(y+roof)/2,z,.018,roof-y,.018)}
// 一条手作小鲸。头背、腹部、分叉尾鳍、侧鳍和背上的喷泉分别塑形。
function whale(k,x,y,z,s,yaw,color){
 k.at(x,y,z,yaw,s,()=>{
   k.ball(color,.12,0,0,1.47,.814,.83,18,.24,.18);
   k.ball('#ffefce',.22,-.321,.014,1.259,.532,.788,16,.02,.21);
   k.ball(color,-1.35,.29,0,.942,.345,.384,12,-.57);
   for(const side of [-1,1]){
     k.at(-2.12,.795,0,side*1.16,.95,()=>k.ball(color,.405,.06,0,.564,.159,.339,10,.206));
     k.at(-.15,-.261,side*.687,side*.571,.93,()=>k.ball(teal,-.367,.033,0,.65,.156,.249,11,-.253));
     k.ball('#19354d',.911,.066,side*.685,.092,.103,.052,9);
     k.ball(ivory,.951,.099,side*.733,.031,.034,.014,7,0,.7);
     k.ball('#ef8b85',.776,-.071,side*.741,.124,.046,.034,8);
     k.line(teal,path(7,t=>[.14+side*.339*t,.737+1.045*t-.607*t*t,side*.218*t]),.034,6,.23);
     k.ball('#6bcfdb',.14+side*.416,1.1,side*.27,.081,.116,.093,7,0,.35);
   }
   k.line(deep,path(14,t=>{const a=(t-.5)*1.65;return [.213+1.39*cos(a),-.194+.093*a*a,.829*sin(a)]}),.014,5);
 });
}
function sea(k,h){
 // 宝龙长圆形天窗，鲸群沿着两道浪向南门游来
 for(let j=0;j<3;j++){
   const r=11-j*.86,zr=5.97-j*.68;
   const loop=Array.from({length:84},(_,i)=>{const a=i*TAU/84;return [r*cos(a),10.8+j*.318+1.29*sin(3*a+.22*j),4+zr*sin(a)]});
   k.line(j===0?gold:j===1?ivory:teal,loop,j===1?.079:.14,7,j===1?.98:.32,true);
   if(j===0)for(let i=0;i<84;i+=7){wire(k,...loop[i],h);k.ball(beam,...loop[i],.164,.186,.164,8,0,.95)}
 }
 for(const [x,y,z,s,a,col] of [[-.84,7.7,4,1.85,-.97,'#229dbd'],[5.7,5.67,2.1,.92,-1.4,'#74bfd1'],[-6.85,6.25,5.2,.813,-.32,'#1a738c']]){
   whale(k,x,y,z,s,a,col);
   for(const t of [-.91,.71])wire(k,x+t*s*cos(a),y+.26*s,z-t*s*sin(a),h);
 }
 for(let i=0;i<23;i++){
   const a=TAU*i/23,x=8.9*cos(a),z=4+5.63*sin(a),y=6.9+1.6*sin(a*3+.46);
   wire(k,x,y,z,h);
   const r=.174+(i%3)*.045;
   k.ball(i%4===0?beam:'#6fdae2',x,y,z,r,r,r,9,0,.55);k.ring(gold,x,y,z,r*1.04,r*1.04,.014,.16,12);
   if(i%2)k.ball(ivory,x,y+.64,z,.09,.09,.09,7,0,.9);
 }
}
function silk(k,x,y,z,s,c){
 k.at(x,y,z,0,s,()=>{
   k.pot(c,0,0,0,[[-.742,.32],[-.61,.552],[-.38,.759],[0,.83],[.38,.759],[.61,.552],[.742,.32]],16,1,.32);
   for(const dy of [-.74,.74]){
     k.disk(gold,0,dy,0,.366,.098,14,.31);
     k.ring(beam,0,dy*.723,0,.655,.655,.019,.82,16);
   }
   for(let i=0;i<8;i++){
     const a=i*PI/4;
     k.line(gold,path(8,t=>{const v=(t-.5)*2.29;return [.84*cos(v)*cos(a),.78*sin(v),.84*cos(v)*sin(a)]}),.013,4,.18);
   }
   k.ball(gold,0,-.834,0,.108,.126,.108,8);
   for(let j=-2;j<=2;j++)k.box(j%2?gold:'#df4d29',j*.036,-1.219,0,.029,.621-.043*Math.abs(j),.034);
 })
}
function spring(k,h){
 // 中华城东西两组，错开扶梯井。串灯中央挂六瓣金线花窗。
 for(const [x0,z0,s] of [[-69.5,-15,.74],[-2.7,-7,1]]){
   const y=8.76*s;
   for(const [r,c] of [[1,gold],[.959,red],[.917,beam]]){
     const curve=Array.from({length:96},(_,i)=>{const a=TAU*i/96,q=(1+.109*cos(6*a))*s*r;return [x0+q*8.8*cos(a),y+2+r*2.1+.51*cos(6*a),z0+q*4.58*sin(a)]});
     k.line(c,curve,.097,6,c===beam?1:.24,true);
   }
   for(let i=0;i<16;i++){
     const a=TAU*i/16,x=x0+s*7.87*cos(a),z=z0+s*3.814*sin(a),b=y+1.18*cos(a*4)-.88*sin(a);
     wire(k,x,b,z,h);silk(k,x,b,z,i%2?.571:.895,i%2?'#e48131':red);
     if(i%2===0)k.ball(ivory,x,b+1.53,z,.133,.218,.133,8,0,1.06);
   }
   silk(k,x0,y-.492,z0,1.824*s,red);wire(k,x0,y,z0,h);
   for(let i=0;i<6;i++){
     const a=TAU*i/6;
     k.line(gold,path(22,t=>{const b=TAU*t,rx=(1-cos(b))*1.48*s,rz=sin(b)*.814*s;return [x0+rx*cos(a)-rz*sin(a),y+2.119+.35*sin(b),z0+rz*cos(a)+rx*sin(a)]}),.068,6,.52);
   }
 }
}
function pearldrops(k,h){
 // 磐基弧线中庭，三股珍珠吊灯沿下沉花园一侧逐级降低
 for(const [x,y,z,r] of [[0,8.07,-3.29,4.56],[10.76,10.91,-3.918,2.519],[-10.76,10.91,-3.918,2.519]]){
   for(let j=0;j<3;j++){
     const d=(1-j*.244)*r,b=y-j*1.32;
     k.ring(gold,x,b,z,d,d,.09,.24,48);k.ring(beam,x,b-.105,z,d-.034,d-.034,.041,1.08,48);
     const n=22-4*j;
     for(let i=0;i<n;i++){
       const a=i*TAU/n+j*.483,u=x+cos(a)*d,v=z+sin(a)*d,dy=.829+.446*cos(a*4+.26*j);
       if(i%3===0)wire(k,u,b,v,h);
       k.box(gold,u,b-.5*dy,v,.022,dy,.022);
       k.pot(i%3===0?'#ffc677':ivory,u,b-dy,v,[[-.47,.014],[-.11,.136],[.065,.108],[.25,.016]],7,1,.91);
       k.ball(beam,u,b-dy+.307,v,.063,.069,.063,6,0,1.17);
     }
   }
 }
}
// 室内的暖光和侧光直接烘入本次新建的顶点色。只处理 carve 的不透明部分，
// 避免日夜变换、进门时换灯引起全店材质重新编译，玻璃、招牌和共享模型单独处理。
export function shopLight(group,ambient=.78){
 group?.traverse(q=>{
   if(!q.isMesh||!q.material.isMeshStandardMaterial)return;
   const {lamp,normal,color}=q.geometry.attributes;
   if(!lamp||!normal||!color)return;
   const c=color.array,n=normal.array;
   for(let i=0,j=0;i<lamp.count;++i,j+=3){
     const key=.39*n[j]+.76*n[j+1]+.51*n[j+2];
     const f=ambient+.31*Math.max(0,key)+.1*n[j+1]+.77*lamp.array[i];
     c[j]*=f;c[j+1]*=f*.992;c[j+2]*=f*.967;
   }
   q.geometry.deleteAttribute('lamp');
   q.material.dispose();
   q.material=new MeshBasicMaterial({vertexColors:true});
   q.material.userData.toy=true;q.receiveShadow=false;
 });
}
export function installAtrium(M,B){
 const fn=({powerlong:sea,zhonghua:spring,paji:pearldrops})[M.id];
 if(!fn||B.artGallery)return;
 const group=carve(B.root,M.D.name+' · 中庭吊饰',k=>fn(k,M.D.top-.46));
 if(!group)return;
 shopLight(group,.89);
 B.artGallery=group;group.userData.lv=M.D.ground;group.userData.ring=true;B.lvMesh.push(group);
 group.traverse(q=>{if(q.isMesh){B.own.geo.push(q.geometry);B.own.mat.push(q.material);M.calls++;M.tris+=q.geometry.index.count/3;}});
}

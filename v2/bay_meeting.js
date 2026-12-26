import {fitout} from './arcade_kit.js?v=1012';
// 高崎站南侧出入口，OSM node 8410990908。集合点留在雨棚前的开放区。
export const southExit={x:2199.10,z:-10712.59};
export function railMeeting(ctx){
 const {x,z}=southExit,T=ctx.THREE;
 const kit=fitout(T,ctx.scene,'高崎 · 海上地铁集合处');
 const {box:b,beam,sign,plant,bench,root}=kit;
 root.position.set(x,ctx.ground(x,z),z);
 const ivory='#f7f1d9',ink='#163154',steel='#577186',ochre='#db7842',blue='#199089';
 b(0,.008,0,10.8,.048,12,'#b1bfc1');
 for(let i=-6;i<=6;i++)b(i*.82,.058,0,.017,.005,12,'#919fa4');
 for(let i=-7;i<=7;i++)b(0,.058,i*.81,10.8,.005,.018,'#919fa4');
 b(0,.065,3.12,.52,.018,5.68,'#ffcd63');
 b(0,.061,-2.85,6.35,.09,6.25,'#dfddd0');
 b(0,.1,-5.82,6.31,3.69,.18,'#7e9db1');
 for(let i=-6;i<=6;i++)b(i*.48,0,-5.71,.05,3.7,.04,'#e4f7ec');
 for(const d of [-1,1]){
   b(3.11*d,.1,-2.94,.16,.94,5.88,steel);
   b(3.11*d,1.04,-2.94,.24,.12,5.88,ivory);
   b(3.11*d,1.17,-2.94,.08,1.91,5.88,'#8bb6c9');
   for(const v of [-5.74,-3.1,-.18])b(3.11*d,0,v,.21,3.9,.21,steel);
   plant(d*3.57,.05,.29,.98);plant(d*3.71,.05,-1.06,1.28);
   for(const v of [0,1,2,3,4])b(d*2.12,3.57,-v*1.17,.13,.05,.96,'#fff4bf');
   for(let i=0;i<10;i++)b(d*1.25,.16+i*.038,-1.1-i*.427,2.36,.056,.445,i%2?'#465569':steel);
   for(const j of [0,2.49])beam(d*j,1.12,-.51,d*j,1.57,-5,.064,ivory);
 }
 b(0,3.65,-2.7,7.15,.24,7.15,ivory);b(0,3.72,-2.69,7.32,.086,7.32,ochre);
 for(let i=-7;i<=7;i++)b(i*.47,3.9,-2.7,.048,.066,7.1,steel);
 b(0,3.06,.37,6.5,.77,.28,ink);b(0,3.04,.37,6.51,.066,.3,ochre);
 sign(0,3.16,.518,5.94,.55,'1 号线     高 崎 站     GAOQI',ink,ivory);
 b(0,.56,-5.57,5.19,2.6,.12,ink);
 sign(0,2.42,-5.481,4.97,.55,'日落专列    ·    集美学村方向',blue,ivory);
 for(let i=-3;i<=3;i++){
   const r=i*.711;b(r,1.89,-5.46,.75,.066,.042,ochre);b(r,1.808,-5.43,.204,.204,.046,ivory);
   b(r,.72,-5.423,.54,.45+Math.cos(i*3.8)*.21,.013,steel);
 }
 bench(-4.29,.05,2.4,2.53,Math.PI/2);bench(4.29,.05,2.4,2.53,-Math.PI/2);
 kit.flush();
 (ctx.blockers??=[]).push((u,v,h)=>Math.abs(h-root.position.y)<4&&Math.abs(x-u)<4.99&&(
   (v>z-6&&v<z+.23&&(Math.abs(u-x)>2.8&&Math.abs(u-x)<3.97||v<z-.89&&Math.abs(u-x)<3.24))||
   (Math.abs(Math.abs(u-x)-4.29)<.53&&Math.abs(v-z-2.4)<1.54)));
}

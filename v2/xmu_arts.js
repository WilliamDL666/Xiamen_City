// 厦大科学艺术中心（恩明楼）。位置按 OSM 科学与艺术中心轮廓，曲面用所给图 18 估算。
// https://iaec.xmu.edu.cn/index/ywjs.htm   https://jjc.xmu.edu.cn/info/1021/1559.htm
import * as T from 'three';
import {masonry} from './coast_batch.js?v=1012';
import {prints} from './local_prints.js?v=1012';
import {banyan,palm} from './native_grove.js?v=1012';
const pi=Math.PI,green='#136058',black='#214348',ivory='#fff0d6',pink='#d5ad9c',stone='#bba691',clay='#99462e',warm='#ffca6f';
const center=[311.8,523.5],rot=-.4185,c=Math.cos(rot),s=Math.sin(rot);
function world([x,z]){return [center[0]+x*c+z*s,center[1]-x*s+z*c];}
function roof(q){
  const {beam,face,box:b}=q;
  // 折角四坡双曲面，脊朝海。鼓面和屋脊之间留通透的采光口。
  const point=(side,t,k,dy=0)=>{
    const r=Math.pow(t,1.32),a=side===0||side===3?1:-1;
    const u=side%2 ? k*a : a, v=side%2 ? -a : k*a;
    const x=-5.7+(u<0?35:54)*u*r+3.8*t;
    const z=-8.3+v*(9.33+15.32*r)+1.5*t;
    return [x,39.7-27*(1-Math.pow(1-t,2.19))+.9*t+Math.pow(k,6)*(1.35+t)+dy,z];
  };
  // 双曲外轮廓和深色筒瓦，在桁架下面切掉一块实体瓦。
  for(let w=0;w<4;w++){
    const p=(...a)=>point(w,...a),n=18,m=24;
    for(let i=0;i<n;i++){
      const t=i/n,u=(i+1)/n;
      for(let j=0;j<m;j++){
        const k=-1+2*j/m,d=k+2/m;
        if(w===0&&j>=4&&j<20&&i<14)continue;
        const a=p(t,k),b=p(t,d),c=p(u,d),e=p(u,k);
        face([a,e,c,b],(j+i)%4===2?'#196b60':j%3?'#14655c':'#146159',.156);
        if(j&&i>6&&j%2===0)beam(a,e,.094,'#338071',.195);
        if(i===n-1){
          face([e,c,p(1,d,-.62),p(1,k,-.62)],green,.21);
          beam(e,c,.317,ivory,w===0?'#f4bf74':.28,.23);
          beam(p(1,k,-.61),p(1,d,-.61),.196,pink,.29);
        }
      }
      for(const k of [-1,1])beam(p(t,k,.139),p(u,k,.139),.39,ivory,.31);
      if(w===0&&i<14)for(const k of [-2/3,2/3])beam(p(t,k),p(u,k),.421,ivory,.3);
    }
    if(w===2)for(let j=-5;j<=5;j++){
      const k=j*.144;
      for(let i=0;i<9;i++)beam(p(i/14,k,.31),p((i+1)/14,k,.31),.214,ivory,.29,.265);
    }
    if(w%2===0)for(let j=-12;j<12;j++)beam(p(0,j/12,.19),p(0,(j+1)/12,.19),.312,ivory,.41);
  }
  // 通高报告厅采光坡面、三角网架、竖向支承。
  const pt=(x,k,d=0)=>[x,21.36-.263*(x-9)+d,-7.39+k*(10.4+(x-9)*.242)];
  for(let j=0;j<16;j++){
    const k=j/8-1,l=k+.125,a=pt(9,k),d=pt(35,k);
    face([a,d,pt(35,l),pt(9,l)],j%2?'#437588':'#4b8095',j%3?'#22577c':'#94643f');
    beam(a,d,.309,ivory,.319);
    for(let i=0;i<5;i++){
      const x=9+5.2*i;
      beam(pt(x,k),pt(x+5.2,k,1.71),.147,pink,.233);
      beam(pt(x,k,1.71),pt(x+5.2,k,1.71),.205,ivory,.29);
      beam(pt(x,k),pt(x,l),.24,ivory,.311);
    }
  }
  beam(pt(9,1),pt(35,1),.42,ivory,.32);
  for(const k of [-1,0,1]){
    const a=-7.47+k*7.3;
    beam([7.1,12.3,a],[7.1,29,a],.78,ivory,.29);
    beam([-5.72,38.37,a],[7.1,29,a],.728,ivory,.31);
    beam([-10,22,a],[7.1,27.9,a],.47,ivory,.26);
    beam([7.1,29,a],[17.2,19,a],.438,ivory,.32);
    for(let i=0;i<=4;i++)beam([-7.85,22+i*3.18,a],[-5.7+(4-i)*2.81,29+i*2.22,a],.36,pink,.278);
  }
  b(7.13,28.73,-7.47,1.36,.906,18.42,ivory,.356);
  b(-4,21,-7.47,14,.72,18,black,.221);
  for(const j of [-1,1])b(-12.49,13.45,-7.45+j*17.32,14.27,.78,4.38,green,.11);
}
function shell(ctx,root,q){
  const {beam,face,box:b,panel,pole}=q;
  const a=prints(root,1,3),glass=['#2e5568','#4a7a88','#578998','#346079','#487185'];
  let seed=431;
  function window(j){return [glass[(j+184)%5],(seed=seed*2861%65521)/65521<.465?'#f9bd78':j%3?'#294f71':'#82583d'];}
  const edge=([x,z],[u,v],stories)=>{
    const y0=1.49,d=Math.hypot(u-x,v-z),rot=Math.atan2(z-v,u-x);
    q.at((x+u)*.5,0,(v+z)*.5,rot);
    const n=Math.ceil(d/3.74),s=d/n,h=(stories===2?4.32:3.31);
    const high=y0+h*stories;
    b(0,high*.5-.55,0,d+.015,high+1.1,.47,stories===3?clay:stone,.163);
    b(0,.4,0,d+.082,2.12,.733,'#937965',.19);
    for(let k=0;k<stories;k++){
      const y=y0+h*k;
      b(0,y+h-.32,0,d+.094,.822,.717,k===0?pink:ivory,.246);
      b(0,y+h+.21,.09,d+.14,.261,.853,pink,.205);
      for(let j=0;j<n;j++){
        const a=j*s-d*.5+s*.5;
        panel(a,y+h*.459,.263,s-.19,h-.6,...window(k*7+j));
        b(a-.5*s,y+h*.475,.438,.26,h,.45,ivory,.197);
        b(a,y+h*.48,.352,.068,h-.71,.128,black,.19);
        b(a,y+h*.741,.351,s,.085,.141,black,.22);
      }
    }
    b(0,high+.441,.062,d+.521,.39,1.234,ivory,.28);
    b(0,high+.678,.092,d+.472,.103,1.211,stone,'#ed9b50');
    q.at();
    return high;
  };
  // 近湖的是长排红砖窗，海侧用扇形两层玻璃大厅。
  const p=[[-49,-29],[38,-29]];
  for(let j=0;j<=14;j++){
    const t=(j/14-.5)*pi*.788;
    p.push([36+15.96*Math.cos(t),-10.4+20.63*Math.sin(t)]);
  }
  p.push([23,9.4],[19,15.6],[-7,19],[-18,23],[-35,29],[-44,28],[-50,23]);
  // 从顶面看顺时针，横截面朝外。
  for(let j=0;j<p.length;j++){
    const a=p[j],d=p[(j+1)%p.length],h=edge(d,a,j>=1&&j<=16?2:3);
    face([[a[0],h,a[1]],[d[0],h,d[1]],[2,h,-7]],'#949391',.159);
  }
  // 屋顶外围的低矮女儿墙和有序百叶。
  for(let i=-1;i<2;i+=2)b(-32.2,12.83,27.4*i,19.49,.391,.28,stone,.209);
  for(let j=0;j<12;j++){
    const t=1.61*j;
    b(-46.2,13.12,1+t,1.67,.375,1.28,'#8b9089',.114);
    b(-46.2,13.34,1+t,1.535,.074,1.16,'#64767b',.117);
  }
  b(-39,12.16,-.32,23.5,.76,56.55,'#9dacad',.143);
  for(const i of [-1,1])b(-39.1,12.66,27.96*i-.31,23.64,.3,.3,ivory,.246);
  for(let i=0;i<11;i++)b(-39.8+i*1.147,12.71,-16.5,.876,.531,5.5,black,.113);
  for(let j=0;j<14;j++){
    const t=(j/14-.5)*pi*.788,t1=((j+1)/14-.5)*pi*.788;
    const r=(t,y,d=0)=>[36+(16+d)*Math.cos(t),y,-10.4+(20.63+d)*Math.sin(t)];
    for(const [h,s] of [[5.38,1.221],[10.99,1.9]]){
      face([r(t,h),r(t,h,s),r(t1,h,s),r(t1,h)],stone,.231);
      beam(r(t,h,s),r(t1,h,s),.258,ivory,.35);
      beam(r(t,h-.227,s),r(t1,h-.227,s),.148,clay,'#f0aa62');
    }
    if(j%2)beam(r(t,.1,.901),r(t,11,.901),.331,ivory,.18);
  }
  b(12.8,6.62,-31.088,29.4,.541,5.36,ivory,.32);
  b(12.8,6.921,-33.77,29.6,.68,.327,clay,.267);
  b(12.8,6.299,-33.84,29.6,.138,.36,ivory,warm);
  for(let j=-2;j<=2;j++){
    const x=12.8+j*6.7;
    if(j)pole(x,3.12,-32.8,.311,6.53,'#ca9f84',.246,12);
    b(x,6.3,-31.62,.575,.24,3.5,black,.16);
    b(x,6.164,-31.62,.317,.04,3,ivory,'#fff4d8');
    b(x,2.07,-29.372,5.25,4.2,.243,'#184354','#ce8e54');
    for(let k=-2;k<=2;k++)b(x+1.27*k,2.04,-29.555,.108,4.08,.172,black,.228);
  }
  a.plaque(12.8,8.728,-29.767,17.3,2.48,'厦门大学 · 科学艺术中心','SCIENCE  AND  ART  CENTER     /     恩明楼','#833d2f','#fff0cb');
  a.plaque(52.47,8.019,-10.35,6.61,1.476,'恩 明 楼','XIAMEN UNIVERSITY','#85462a','#fff1dc',pi/2);
  a.finish();
  // 低密度榕荫和棕榈，正门雨棚下净空。
  for(let [x,z,h] of [[-49,-33,10],[-38,-35,8],[-23,-34,11],[-14,-34,12],[-7,-33,8],[34,-35,9],[55,-22,8],[52,8,7],[3,25,9],[-28,34,9]]){
    const [a,d]=world([x,z]),g=ctx.ground(a,d);
    if(g<.8||ctx.blockedB?.(a,d,g))continue;
    if(x>-15&&z<0)palm(q,x,g-2,z,h,x*2,true);else banyan(q,x,g-2,z,h,x);
    ctx.addObs?.(a,d,.38,h);
  }
  for(const x of [-.6,6.1,19.5,26.2])ctx.addObs?.(...world([x,-32.8]),.335,6.3);
  return p.map(world);
}
export function scienceArts(ctx,addColl,nt){
  if(new URLSearchParams(location.search).has('oldxmu'))return;
  const root=new T.Group();root.name='厦大 · 科学艺术中心（恩明楼）';
  root.position.set(center[0],2,center[1]);root.rotation.y=rot;
  const q=masonry(ctx,root,'弧面绿瓦 · 中庭网架 · 临湖报告厅');
  roof(q);
  const p=shell(ctx,root,q);
  q.finish({shadow:true});ctx.scene.add(root);
  for(const [x,z] of [[258.05,521.825],[269.52,515.52],[325.655,518.095]]){
    if(ctx.city?.hideAt)ctx.city.hideAt(x,z,2);
    else (ctx.cityHide??=[]).push({x,z,r:2});
  }
  nt.push(p);addColl(p);
  ctx.onFrame.push(()=>{const {x,z}=ctx.camera.position;root.visible=(x-312)**2+(z-524)**2<1780**2;});
}

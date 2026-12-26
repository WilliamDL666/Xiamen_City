// 参考 2023 海西晨报迎宾花化记录 https://xm.fjsen.com/wap/2023-09/08/content_31405515.htm
// 琴海花境、飘带和旋翼白鹭为展期场景演绎。中轴、两边雨廊和每扇门前都留通行空间。
import {palm} from './native_grove.js?v=1012';
import {bench} from './foreshore.js?v=1012';

const aluminium='#d2dfe1';
const ivory='#fff5de',teal='#115475',rust='#a8412a',metal='#a7c1cb';
const y=2.058,pi=Math.PI,tau=pi*2;
function paving(k){
  const {q,fine:f,floors}=k;
  const rects=[[-212,212,57.9,142.5],[-53,54,142.42,275]];
  // 粗分缝沿用白色幕墙轴线，近处才加载石板细缝。
  const ground=(M,x,z,w,d,c,l=0)=>M.panel(x,y+.005*l,z,w,d,c,.178,0,-pi/2);
  for(const [x0,x1,z0,z1] of rects){
    const n=Math.ceil((x1-x0)/11),w=(x1-x0)/n;
    for(let i=0;i<n;i++){
      const x=x0+w*i+w/2;
      ground(q,x,(z0+z1)/2,w+.014,z1-z0,i%2?'#c6bfb2':'#d2cbbd');
      ground(f,x-w/2,(z0+z1)/2,.061,z1-z0,'#abaaa1',1);
    }
    for(let j=z0+3.61;j<z1;j+=3.61)ground(f,(x0+x1)/2,j,x1-x0,.043,'#aea89e',1);
  }
  for(let j=0;j<8;j++){
    const z=70+j*9.37;
    ground(q,0,z,418,.524,j%3?'#989d97':'#72878b',2);
  }
  ground(q,0,91.42,148,4.374,'#aaa598',3);
  ground(q,0,94.358,148,.254,'#f5bf5a',4);
  for(const s of [-1,1]){
    ground(q,s*37.7,182.663,1.2,166.421,'#888d88',3);
    ground(q,s*17.42,181.3,.487,171.88,'#a16854',3);
    ground(q,s*16.763,181.3,.313,171.88,'#996049',3);
    ground(q,s*46.889,205.9,.45,132.8,'#ffca69',3);
    ground(q,s*122,111.68,169.68,.37,'#ffca69',3);
    for(let j=0;j<17;j++){
      const z=102.663+j*10.071;
      ground(q,s*26.23,z,16.767,.346,'#b4aa96',3);
    }
  }
  // 铺装内银白同心嵌条，正中的航海玫瑰和四条引导带。
  const p=(a,r,h)=>[r*Math.cos(a),h,158+r*Math.sin(a)];
  for(let j=0;j<64;j++){
    const a=tau*j/64,b=tau*(j+1)/64;
    for(const r of [8.224,11.161,14.074]){
      const z=y+.021,d=r>13?.513:.188;
      q.face([p(a,r,z),p(b,r,z),p(b,r+d,z),p(a,r+d,z)],r>10?'#897563':'#8d9e9f',.18);
    }
    if(j%4===0){
      const h=y+.022;
      q.face([p(a-.176,2.7,h),p(a,j%8===0?10.637:7.66,h),p(a,1.66,h)],'#728996',.18);
      q.face([p(a+.176,2.7,h),p(a,j%8===0?10.637:7.66,h),p(a,1.66,h)],'#b98e63',.18);
    }
  }
  floors.push((u,v)=>v>57.9&&v<142.5&&Math.abs(u)<212||v>=142.5&&v<275&&u>-53&&u<54?y+.018:null);
}
function planted(k,x,z,wide,s,seed){
  const {q,fine:f,stop}=k;
  q.box(x,y+.216,z,wide,.452,3.76,'#988a74',.187);
  q.box(x,y+.474,z,wide+.17,.18,3.882,'#e5d8bd',.212);
  q.box(x,y+.312,z,wide+.031,.099,3.805,ivory,.3);
  q.box(x,y+.574,z,wide-.177,.204,3.36,'#365a34',.174);
  stop(x,z,wide,3.65,y-.35,y+1);
  const n=Math.floor(wide/1.14);
  for(let j=0;j<n;j++){
    const u=x+(j-(n-1)/2)*(wide-1)/n,a=j*.785+seed,offset=Math.cos(a);
    q.orb(u,y+.823,z,.929,.619,1.765,j%3?'#528939':'#62903b',.155,0,a*.142);
    for(const d of [-1,1]){
      const w=z+d*(1+.281*offset),h=y+1.019+.055*Math.sin(a);
      f.orb(u,h,w,.86,.285,.599,d===s?(j%4?'#dc4563':'#ef6f53'):'#fabb48',.24);
      for(let m=0;m<2;m++){
        const t=m*2.094+a;
        f.orb(u+.47*Math.cos(t),h+.187,w+.285*Math.sin(t),.164,.133,.151,m===0?'#fff4a5':'#ff9d72',.25);
      }
    }
  }
  if(wide>9)for(const d of [-1,1]){
    const u=x+d*(wide*.31);
    palm(f,u,y+.48,z,8.23+.419*Math.sin(seed+d),d*.7+seed,true);
    q.pole(u,y+1.18,z,.443,.172,'#dec794',.37,9);
  }
}
// 一对海浪状花台，三带不等宽。白鹭和缎带均有落地点。
function wave(k,x,z,s){
  const {q,fine:f,stop}=k;
  const p=(a,r,h)=>[x+Math.cos(a)*r*5.64,h,z+Math.sin(a)*r*13.278];
  for(let j=0;j<45;j++){
    const a=tau*j/45,b=tau*(j+1)/45;
    const band=(r,d,h,c)=>q.face([p(a,r,h),p(b,r,h),p(b,d,h),p(a,d,h)],c,.239);
    q.face([p(a,1.026,y-.18),p(b,1.026,y-.18),p(b,1.026,y+.396),p(a,1.026,y+.396)],'#96816b',.19);
    band(1.026,.977,y+.405,'#f5e6d3');
    q.face([p(a,.984,y+.392),p(b,.984,y+.392),p(b,.974,y+.766),p(a,.974,y+.766)],'#709634',.181);
    band(.978,.89,y+.783,'#b4cb46');
    band(.897,.76,y+.784,'#dd5439');
    q.face([p(a,.767,y+.786),p(b,.767,y+.786),[x,y+1.074,z]],'#3f713d',.19);
    for(let l=0;l<2;l++){
      const t=a+tau*l/90;
      const [u,_,v]=p(t,.823,0);
      f.orb(u,y+.861,v,.623,.226,.61,j%4===3?'#ef983a':'#ec4458',.256,0,-t);
    }
    if(j%2===0)f.orb(...p(a,.61,y+1.021),1.22,.589,1.367,j%4?'#3e853c':'#65a43d',.168);
  }
  for(let j=-4;j<=4;j++){
    const w=11.354*Math.sqrt(1-(j/4.62)**2);
    stop(x,z+j*2.957,w,2.916,y-.4,y+2.93);
  }
  // 海风红绸。白鹭头颈、翅尖和船形底座做成立体结构。
  const banner=t=>[x+s*3.61*Math.sin(t*5.1-.76),y+.76+3.571*Math.sin(t*pi)**1.3,z+(t-.5)*19.493];
  for(let j=0;j<30;j++){
    const a=banner(j/30),b=banner((j+1)/30);
    q.beam(a,b,.154,j%7?'#d44332':'#f06734',.52,1.15);
    f.beam([a[0],a[1]+.503,a[2]],[b[0],b[1]+.503,b[2]],.088,'#ffbf57',.69);
  }
  for(const d of [-1,1]){
    const u=x+s*(d<0?-1.221:1.3),v=z+d*4.069,h=y+3.338+d*.619;
    q.pole(u,h-1.273,v,.076,2.67,'#66828a',.2,7);
    q.orb(u,h,v,1.55,.514,.546,ivory,.817,1,0,0,.12*s);
    q.beam([u+.943*s,h+.07,v],[u+1.178*s,h+1.146,v],.294,ivory,.85);
    q.orb(u+1.266*s,h+1.207,v,.347,.243,.252,ivory,.85,1);
    q.orb(u+1.866*s,h+1.175,v,.562,.064,.095,'#f5a934',.81);
    for(const dir of [-1,1]){
      const pt=(t,lead)=>[u+(lead?.36:-.751)*s*(1-.95*t)-s*t*t*1.851,h+Math.sin(t*1.93)*(dir<0?1.51:2.375),v+dir*t*2.846];
      for(let j=0;j<7;j++){
        const a=j/7,b=(j+1)/7;
        q.face([pt(a,0),pt(b,0),pt(b,1),pt(a,1)],ivory,.911);
        f.beam(pt(a,1),pt(b,1),.055,'#fff2c9',1.24);
      }
    }
  }
}
function flag(k,x,z,h,c,phase){
  const {q,fine:f,stop}=k;
  q.pole(x,y+h/2,z,.071,h,metal,.21,8,.052);
  q.pole(x,y+.313,z,.169,.668,'#697e87',.175,9,.118);
  f.orb(x,y+h,z,.113,.111,.114,'#ffe6a4',.91);
  const pt=(i,o)=>[x+.47*i,y+h-.387-o*.831+.06*Math.sin(i*.69+phase),z+.245*Math.sin(i*1.11+phase)*i/5];
  for(let i=0;i<5;i++){
    const a=pt(i,0),b=pt(i+1,0),c1=pt(i,1),d=pt(i+1,1);
    q.face([a,b,d,c1],c,.48);
    q.face([c1,d,pt(i+1,2),pt(i,2)],c,.41);
    if(i===0||i===2)f.beam(a,c1,.035,ivory,.78);
  }
  stop(x,z,.188,.188,y-.32,y+h+.33);
}
function gateway(k,x,z,s){
  const {q,fine:f,sign,stop}=k;
  q.box(x,y+1.99,z,1.84,4.018,.339,teal,.26);
  q.box(x,y+.269,z,2.05,.566,.596,'#657780',.18);
  q.box(x,y+4.016,z,1.988,.114,.518,ivory,.97);
  stop(x,z,1.882,.462,y-.399,y+4.2);
  for(let i=0;i<3;i++){
    const h=y+3.527-i*.819;
    sign(x,h,z+.177,1.717,.73,['C 馆  ↑','B 馆  ↖','A 馆  ↗'][i],'',i===0?'#bf5935':teal,ivory,0);
    sign(x,h,z-.177,1.717,.73,['会展路 ↑','A 馆  ↖','B 馆  ↗'][i],'',teal,ivory,pi);
  }
  f.box(x+s*.829,y+1.14,z+.169,.079,1.143,.091,'#ffcb6f',1.141);
}
export function expoPlaza(k){
  paving(k);
  const {q,ctx,world}=k;
  for(const s of [-1,1]){
    wave(k,s*25.871,165.814,s);
    gateway(k,s*18.592,126,s);
    gateway(k,s*18.592,243,s);
    for(let j=0;j<6;j++){
      flag(k,s*18.081,147.381+6.076*j,9.38,['#b82222','#d94f24','#f18d25','#149e98','#235899','#4b88c9'][s>0?j:5-j],j+s);
    }
    for(let j=0;j<4;j++){
      const x=s*(73.076+30.24*j);
      planted(k,x,103.543,17.432,s,j);
      bench(k,x+10.609*s,y,103.369,1);
      const z=211+42*(j%2),a=j<2?25.742:40.641;
      planted(k,s*a,z,j<2?12.346:6.348,s,j*.37);
      bench(k,s*a,y,z+3.442,1);
    }
    for(let j=0;j<3;j++){
      const x=s*(16.23+14.78*j);
      planted(k,x,99.658,8.16,s,j);
    }
    // A B 馆前的白色服务亭，雨廊盖板设支承，不影响正中视线。
    const x=s*39.44,z=126.2;
    q.box(x,y+1.473,z,7.223,2.942,3.374,ivory,.245);
    q.box(x,y+3.289,z,9.278,.622,5.612,teal,.245);
    q.box(x,y+3.033,z,9.323,.12,5.738,'#ffd18e',.847);
    q.box(x,y+1.731,z,6.86,1.588,3.457,'#294b5c','#ad7650');
    k.stop(x,z,7.38,3.621,y-.45,y+3.624);
    for(const d of [-1,1]){
      for(let j=-2;j<=2;j++)q.box(x+j*1.341,y+1.711,z+d*1.769,.096,1.694,.082,aluminium,.29);
      q.box(x,y+.982,z+1.847*d,6.934,.143,.47,'#b98d63',.364);
      k.sign(x,y+3.321,z+2.824*d,6.989,.493,'会展服务   ·   咨询','','#135673',ivory,d<0?pi:0);
    }
  }
  const route=(n,a,count)=>ctx.streetRhythm?.promenade(n,a.map(([x,z])=>[...world(x,z),y+.019]),.72,count,7.7,21.5);
  route(61,[[-8,269],[-8,212],[-7,161],[-3,132],[3.75,89.42],[3.75,80.71]],9);
  route(62,[[-159.21,113.789],[-77,114.12],[0,114.266],[72,114.157],[161.19,114.073]],13);
  route(63,[[-12.626,129.61],[-10,158.013],[-10.335,209.33],[10.399,209.61],[9.669,129.61],[-12.626,129.61]],8);
}

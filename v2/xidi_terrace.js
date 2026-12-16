// 筼筜路北侧，靠湖一面保留店前外摆黄线。仅做可走通的沿街露台与橱窗。
const {PI,sin,cos}=Math;
const cream='#ffedd1', gold='#ecc174', wood='#986344',iron='#31414c',paper='#fff9ed';
function umbrella(q,x,y,z,h,trim,out=1.41){
  q.pole(x,y+.041,z,.323,.078,iron,.12,10);
  q.pole(x,y+h*.494,z,.031,h,wood,.2,8);
  q.pole(x,y+h+.033,z,.053,.152,gold,.21,7);
  for(let j=0;j<10;j++){
    const point=(l,o,d)=>[x+sin(l*PI/5)*o,y+h+d,z+cos(l*PI/5)*o];
    const a=point(j,out,-.469),b=point(j+1,out,-.469);
    q.face([[x,y+h,z],a,b],j%2===0?'#f3d4a2':trim,.19);
    q.face([a,b,point(j+1,out,-.575),point(j+.5,out*.953,-.617),point(j,out,-.575)],trim,.24);
    q.beam([x,y+h-.028,z],a,.023,wood,.24);
  }
}
function chair(q,x,y,z,a,seat){
  q.at(x,y,z,a);
  q.box(0,.447,0,.477,.069,.451,seat,.18);
  q.box(0,.489,.014,.447,.048,.402,'#efc184',.2);
  for(const s of [-1,1]){
    q.beam([.196*s,.436,.18],[s*.221,.012,.222],.036,iron,.18);
    q.beam([.21*s,.012,-.224],[s*.193,.966,-.276],.037,iron,.19);
    q.beam([s*.207,.621,-.261],[s*.219,.623,.166],.031,seat,.21);
    q.beam([s*.219,.624,.166],[s*.214,.42,.132],.029,iron,.19);
  }
  q.box(0,.792,-.253,.432,.28,.032,seat,.22,0,-.165);
  q.box(0,.952,-.289,.464,.05,.051,seat,.23);
  for(let i=-2;i<=2;i++)q.box(i*.08,.784,-.223,.021,.243,.011,wood,.17,0,-.152);
  q.at();
}
function setting(q,x,y,z,c){
  q.pole(x,y+.007,z,.114,.014,cream,.26,12);
  q.pole(x,y+.068,z,.048,.106,c,.21,10,.077);
  q.pole(x,y+.123,z,.064,.006,'#6f3926',.15,12);
  q.pole(x,y+.127,z,.036,.004,'#dfae70',.16,10);
  q.orb(x+.035,y+.133,z,.018,.006,.022,paper,.24);
  q.beam([x+.052,y+.1,z],[x+.093,y+.092,z],.013,c,.18);
  q.beam([x+.093,y+.092,z],[x+.089,y+.055,z],.012,c,.18);
  q.beam([x+.089,y+.055,z],[x+.044,y+.043,z],.01,c,.19);
}
export function cafeTable(k,u,z,y,n,tint,shade){
  const {fine:f,stop}=k;
  if(shade)umbrella(f,u,y,z,2.74,n%3===1?tint:'#f4dfb8');
  f.pole(u,y+.366,z,.061,.748,iron,.13,7);
  f.pole(u,y+.74,z,.488,.059,n%3===1?wood:paper,.18,14);
  f.pole(u,y+.7,z,.436,.047,gold,.22,14);
  f.pole(u,y+.044,z,.256,.071,iron,.1,10);
  for(const s of [-1,1]){
    chair(f,u+.794*s,y,z+.043*s,-s*1.514,n%2?cream:tint);
    setting(f,u+.216*s,y+.772,z+.111*s,n%2?paper:tint);
  }
  f.pole(u-.04,y+.782,z+.277,.125,.018,paper,.19,12);
  for(let i=0;i<4;i++)f.orb(u-.114+.048*i,y+.821,z+.267+sin(i)*.029,.044,.054,.042,i%2?'#c67d37':'#e8a94e',.19,0,i);
  stop(u,z,1.986,.618,y-.6,y+.88);
}
export function planter(k,x,z,y,w,n){
  const {fine:f,stop}=k;
  const c=n%2===1?'#9f6a4e':'#e9d5b9';
  f.box(x,y+.258,z,w,.473,.441,c,.17);
  f.box(x,y+.486,z,w+.053,.072,.493,n%2===1?'#c3895e':cream,.17);
  f.box(x,y+.525,z,w-.064,.029,.365,'#835539',.14);
  const m=Math.ceil(w/.317);
  for(let i=0;i<m;i++){
    const u=x-w*.473+w*(i+.45)/m,h=y+.633+.085*sin(n+i*2.02);
    f.orb(u,h,z,.256,.246,.273,i%2?'#52833d':'#39754a',.2);
    f.orb(u-.116,h+.059,z+.11,.152,.132,.133,'#86ab45',.19);
    for(let j=0;j<3;j++)f.orb(u+.109*sin(j*2+n),h+.171*cos(1.26*j)+.086,z+.158+.066*sin(i+j),.083,.072,.078,['#ef4680','#e83a55','#ff8690','#ffc6ce'][(i+j+n)%4],.31);
    if(i%4===2){
      const t=h+.472;
      for(const s of [-1,1]){
        f.beam([u,h,z],[u+.14*s,t,z-.04],.019,'#446736',.22);
        f.orb(u+.147*s,t-.022,z-.035,.069,.237,.053,s>0?'#799846':'#3b7e34',.29,0,0,-s*.513);
      }
      if(n%3===0)f.orb(u,t+.035,z,.063,.146,.043,'#f68038',.46,0,0,-.532);
    }
  }
  stop(x,z,w,.446,y-.31,y+.78);
}
export function cafeMonument(k,x,z,y){
  // 绿雕咖啡杯与三角梅花箱。圆柱截面和弧柄同一圆心。
  const {q,fine:f,stop,sign}=k;
  q.pole(x,y+.162,z,1.134,.318,'#acbe81',.17,24,1.22);
  q.pole(x,y+.367,z,1.286,.137,'#336c47',.23,24);
  q.pole(x,y+.473,z,1.211,.136,'#93b438',.3,24);
  q.pole(x,y+1.162,z,.467,1.317,'#448049',.24,24,.942);
  q.pole(x,y+1.79,z,.974,.144,'#bdd654',.28,24);
  q.pole(x,y+1.875,z,.866,.049,'#573628',.14,24);
  for(let i=0;i<12;i++){
    const p=a=>[x+1.018+.501*cos(a),y+1.196+.421*sin(a),z];
    q.beam(p(i*.341-2),p((i+1)*.341-2),.148,'#6d983d',.27);
  }
  for(let i=0;i<68;i++){
    const a=i*2.3768,t=i/68,r=.497+t*.384;
    f.orb(x+r*sin(a),y+.631+t*1.11,z+r*cos(a),.151,.117,.154,i%3===0?'#90b54d':'#528034',.22);
  }
  for(let i=0;i<29;i++){
    const a=.262*i,d=.079+.0272*i;
    f.orb(x+d*sin(a),y+1.897,z+d*cos(a),.085,.024,.081,'#f3d699',.29);
  }
  for(let j=0;j<3;j++){
    const p=a=>[x+(j-1)*.326+sin(a*.69)*.095,y+2.006+.089*a,z+.08*cos(a*.593)];
    for(let i=0;i<9-(j%2)*2;i++)f.beam(p(i),p(i+1),.044,gold,'#ffca77');
  }
  sign(x,y+.986,z-.756,1.063,.271,'西堤咖啡街','','#185d43',paper,PI);
  stop(x,z,2.603,2.161,y-.24,y+2.27);
}

// 立面单独分级，不改变原室内及门槛。檐口、架空层、塔冠都避开已有客房的可视窗。
import {fitout} from './arcade_kit.js?v=1012';
const ivory='#f5e3c6',sand='#d2ad86',copper='#a5683f',gold='#e7b864',navy='#223d59',
  blue='#5687a9',cool='#9ddce7',pale='#cae3ea',cream='#ffefbf',wine='#632d41',
  green='#246853',jade='#384f42',red='#a1392b',dark='#4b2221',tau=2*Math.PI;
const frost=['#33759c','#356e94','#407e9c','#4a88ae','#4683a9','#5186aa','#397694'];
const glass=['#344c62','#426782','#5f849a','#334f6a','#627e92','#53758b'];
function batches(ctx,root,label,at=0){
  const T=ctx.THREE,near=fitout(T,root,label+' · 门廊雕饰'),body=fitout(T,root,label+' · 幕墙构架'),
    lights=fitout(T,root,label+' · 节点灯光'),crown=fitout(T,root,label+' · 天际线');
  const finish=()=>{
    const batches=[near,body,lights,crown].map(k=>{k.root.position.z=at;return k.flush();});
    const p=new T.Vector3();
    ctx.onFrame.push(()=>{
      p.copy(ctx.camera.position);
      const d=label==='kempinski'&&ctx.kempinski?.rooms?.[3]?.room.visible?Infinity:
        Math.hypot(p.x-root.position.x,p.z-root.position.z),night=ctx.U.uNight.value;
      batches[0].visible=d<208;batches[1].visible=d<565;batches[2].visible=night>.15&&d<698;batches[3].visible=d<1500;
      for(const i of [0,1,3])if(batches[i].visible)batches[i].children[0].material.color.setRGB(1-.74*night,1-.68*night,1-.59*night);
    });
  };
  return {near,body,lights,crown,finish};
}
// 在任意朝向的立面上生成局部构件，正 z 朝外。
function face(k,x,z,a=0){
  const c=Math.cos(a),s=Math.sin(a);
  const pt=(u,y,v)=>[x+u*c+v*s,y,z-u*s+v*c];
  const box=(u,y,v,w,h,d,col)=>k.box(...pt(u,y,v),w,h,d,col,a);
  const panel=(u,y,v,w,h,col,l=1)=>k.panel([pt(u-w/2,y,v),pt(u+w/2,y,v),pt(u+w/2,y+h,v),pt(u-w/2,y+h,v)],col,l);
  const line=(u,y,v,p,q,r,R,col,n=5)=>k.beam(...pt(u,y,v),...pt(p,q,r),R,col,n);
  return {pt,box,panel,line};
}
function balconette(k,x,y,z,w,shade,foliage=false){
  const {box:b,oval:o}=k;
  b(x,y,z,w,.19,.94,shade);b(x,y+.17,z+.31,w,.087,.41,ivory);
  b(x,y+.29,z+.39,w-.13,.62,.086,'#517886');
  b(x,y+.91,z+.41,w,.078,.081,shade);
  for(const q of [-1,0,1])b(x+q*(w*.48),y+.22,z+.47,.06,.73,.059,ivory);
  if(foliage){
    b(x,y+.54,z+.62,w*.81,.36,.32,jade);
    for(let i=0;i<7;i++){
      const u=x+w*.31*(i-3)/3;
      o(u,y+.9+.09*Math.cos(i*3),z+.65,.25,.21,.18,['#568945','#397966','#688341'][i%3],5);
    }
  }
}
function arrival(B,id){
  const {near:k,lights:l}=B,royal=id==='kempinski',sky=id==='westin',garden=id==='sheraton',old=id==='lujianghotel',
    color=royal?navy:sky?'#255075':garden?green:old?dark:wine,metal=sky?pale:gold;
  const {box:b,beam,oval:o,tube:t}=k;
  const L=old?.72:royal?39.065:sky||garden?5.12:4.92,y=old||!royal?3.14:5.25,w=royal?8.6:3.11;
  for(const q of [-1,1]){
    const x=q*(w+.31);
    if(q===1)for(const h of [y+.02,y+(royal?1.6:1.04)]){
      b(0,h,L+.167,2*w+.43,.05,.063,metal);
      l.box(0,h,L+.205,2*w+.36,.028,.037,sky?cool:cream);
    }
    b(x,y-.042,L,royal?.82:.64,royal?1.78:1.16,.27,color);
    b(x,y-.01,L+.14,.063,royal?1.69:1.08,.039,metal);
    const mid=y+(royal?.81:.531);
    for(let j=0;j<4;j++){
      const a=tau*j/4;
      beam(x+.211*Math.sin(a),mid+.31*Math.cos(a),L+.182,
        x+.211*Math.sin(a+tau/4),mid+.31*Math.cos(a+tau/4),L+.182,.028,metal);
    }
    o(x,mid,L+.191,.059,.087,.035,ivory);
    if(old)continue;
    const end=royal?10.13:3.29,z=royal?37.83:L-.938;
    const rad=royal?.514:.283;
    for(let j=0;j<12;j++){
      const a=tau*j/12;
      t(q*end+rad*Math.sin(a),.38,z+rad*Math.cos(a),.025,royal?4.24:3.04,metal,5);
    }
    for(const h of [.35,royal?4.62:3.34])t(q*end,h,z,rad+.064,.07,color,14);
    for(const h of [.58,royal?4.41:3.13])l.tube(q*end,h,z,rad+.044,.055,sky?cool:cream,14);
    if(!royal){
      // 侧翼香槟色立柱、导视，避开两扇自动门的滑动范围
      const u=5.18*q;
      b(u,.08,.157,.596,4.85,.39,color);
      for(const j of [-1,1])b(u+j*.231,.19,.37,.044,4.61,.061,metal);
      l.box(u,2.58,.389,.174,1.5,.069,sky?cool:cream);
      b(u,2.58,.366,.177,1.5,.047,ivory);
      for(const h of [2.51,4.04])b(u,h,.378,.293,.099,.15,metal);
      const h=1.66;
      b(u,h-.35,.41,1.32,.75,.151,metal);
      k.sign(u,h-.28,.501,1.19,.61,q===1?'礼宾服务':'酒店大堂',color,ivory,0,q===1?'CONCIERGE':'LOBBY');
    }
  }
  if(old||royal)return;
  // 副翼檐口
  for(const q of [-1,1]){
    const u=q*7.2;
    for(const a of [.35,4.82,8.94]){
      b(u,a,.31,4.84,.136,.76,metal);
      b(u,a+.136,.29,4.91,.16,.72,color);
    }
    for(let j=-3;j<=3;j++)b(u+.634*j,5.03,.36,.08,3.81,.22,sky?cool:metal);
    if(garden){
      for(let j=0;j<14;j++)b(q*(3.63+j*.21),3.74,L/2,.118,.35,L+.26,j%2?copper:sand);
      for(let j=0;j<3;j++)balconette(k,q*(3.33+j*2.41),4.77,.63,2.27,ivory,true);
    }else if(sky)for(let i=0;i<6;i++){
      const u=q*(5.61+i*.614);
      beam(u,4.82,.52,u+q*.316,6.26,.52,.058,pale);
      beam(u+q*.316,6.26,.52,u+.613*q,4.82,.52,.061,pale);
    }
  }
}
// 裙房屋顶按露台布置。只用低面数树群与实体藤架，在高空镜头保持轮廓。
function roofGarden(B,x,y,z,a,scale,style){
  const M=face(B.body,x,z,a),L=face(B.lights,x,z,a);
  const b=(u,h,v,w,H,d,col)=>M.box(u*scale,y+h*scale,v*scale,w*scale,H*scale,d*scale,col);
  b(0,.04,0,25.44,.251,19.41,style);
  for(let j=-4;j<=4;j++)b(j*2.57,.275,0,.11,.062,18.49,sand);
  for(const q of [-1,1]){
    b(q*11.7,.29,0,1.41,.63,18.24,ivory);
    b(q*11.7,.92,0,1.21,.24,17.97,green);
    b(0,.29,q*9.08,23.31,.34,.754,ivory);
    for(let i=-3;i<=3;i++){
      const X=11.69*q,Z=i*2.38;
      const p=(u,h,v)=>M.pt(u*scale,y+h*scale,v*scale);
      B.body.oval(...p(X,1.32,Z),.86*scale,.71*scale,1.37*scale,i%2?'#337257':'#6a9543',6);
      if(i%3===0){
        b(X,1.21,Z,.192,1.98,.21,'#694632');
        B.body.oval(...p(X,3.5,Z),1.52*scale,1.13*scale,1.44*scale,i===0?'#5fa65f':'#447947',8);
      }
    }
    for(const X of [-8.94,8.94]){
      b(X,.32,2.5*q-4.23,.36,3.5,.36,copper);
      b(X,.32,2*q+4.31,.63,.81,.54,copper);
      L.box(X*scale,y+1.08*scale,(2*q+4.31)*scale,.52*scale,.54*scale,.53*scale,cream);
    }
    b(0,3.82,-4.21+q*2.52,18.71,.44,.344,style===navy?ivory:copper);
  }
  for(let i=-7;i<=7;i++)b(i*1.19,4.26,-4.18,.496,.162,6.62,style===navy?pale:sand);
  b(0,.27,3.32,12.84,.315,7.45,ivory);
  b(0,.59,3.32,12.07,.132,6.59,'#329092');
  b(0,.73,3.32,11.46,.092,6.08,'#5cc3c2');
  b(0,.83,3.32,5.39,.24,2.11,style);
  for(const i of [-1,0,1])b(i*1.39,1.02,3.32,1.06,1.58-.91*Math.abs(i),1.2,sand);
}
function panji(B){
  const {near:k,body:m,lights:l,crown:c}=B;
  // 侧塔与裙翼交界由有进深的窗洞和高低错落的竖向肋收边。
  for(const q of [-1,1]){
    const x=q*15.11;
    m.box(x,0,.39,8.63,9.23,.91,'#926549');
    for(let j=0;j<3;j++){
      const u=q*(12.11+j*2.91);
      m.box(u,.55,.94,2.48,8.31,.22,navy);
      for(let f=0;f<2;f++){
        k.box(u,.68+f*4.24,1.093,2.16,3.63,.05,glass[f+2*j]);
        k.box(u,.68+f*4.24,1.149,.082,3.63,.067,ivory);
        k.box(u,3.24+f*4.24,1.16,2.24,.087,.07,ivory);
      }
    }
    for(let j=0;j<4;j++){
      const u=q*(10.65+j*2.92);
      c.box(u,.08,.54,.53,52.47,1.23,ivory);
      m.box(u,.82,1.19,.214,51.38,.084,copper);
      l.box(u,9.69,1.24,.089,42.33,.03,'#ffd486');
    }
    for(const [i,y] of [9.23,23.36,37.47,51.59].entries()){
      m.box(x,y,.8,9.73,.66,1.63,wine);m.box(x,y+.66,.91,9.86,.178,1.68,gold);
      l.box(x,y+.51,1.641,9.73,.084,.026,'#ffcd79');
      for(let n=0;n<6;n++)m.box(x+(n-2.5)*1.55,y-.47,1.31,.241,.5,.454,sand);
    }
  }
  for(let f=0;f<12;f++)for(let j=-5;j<=5;j++){
    const x=j*3.25,y=9.3+f*3.52;
    const de=Math.abs(j)>3?1.25:.54;
    const w=Math.abs(j)>3?2.36:2.85;
    m.box(x,y+.57,de-.14,w,2.73,.266,navy);
    const lit=(j*j*3+f*17+j*f)%9<4;
    m.box(x,y+.69,de+.012,w-.18,2.44,.043,glass[(f*7+j+6)%6]);
    if(lit)l.box(x,y+.71,de+.041,w-.21,2.37,.026,f%3?'#ffce88':'#fbe8c5');
    m.box(x,y+.6,de+.081,.094,2.68,.139,ivory);
    m.box(x,y+2.57,de+.073,w,.088,.092,copper);
    if(Math.abs(j)<=3&&f%3===1)balconette(m,x,y+.07,de+.482,w,ivory);
  }
  c.box(0,54.95,-7.84,41.53,.61,17.6,sand);
  for(const q of [-1,1]){
    for(let i=0;i<4;i++){
      const w=8.58-1.21*i,y=55.59+1.27*i,x=q*14.86;
      c.box(x,y,-8.03,w,1.27,14.6-1.38*i,i%2?copper:sand);
      c.box(x,y+1.16,-8.03,w+.44,.15,15.03-1.39*i,ivory);
      l.box(x,y+1.09,-.63-.69*i,w,.071,.045,'#ffe2b2');
    }
    c.box(q*14.86,60.67,-8.03,3.23,.86,6.25,wine);
  }
  roofGarden(B,30.73,42.76,-30.89,.78,1.12,wine);
  // 裙翼折线按地图原楼座走，前后檐用同一侧向参数。
  for(const [x,z,u,v] of [[25.2,0,64.3,-38.9],[64.3,-38.9,39.1,-64.3],[-25.2,0,-19.5,0]]){
    const a=Math.atan2(z-v,u-x),len=Math.hypot(x-u,z-v),wall=face(m,x,z,a),light=face(l,x,z,a);
    const bays=Math.round(len/4.31),bw=len/bays;
    for(let j=0;j<bays;j++){
      const p=(j+.5)*bw;
      wall.box(j*bw,0,.38,.31,42.7,.68,sand);
      for(let i=0;i<10;i++)wall.panel(p,1.39+i*3.84,.22,bw-.61,2.22,glass[(i+j*7)%6],.86+.04*(i%3));
    }
    for(const y of [8.12,23.44,38.86,42.28]){
      wall.box(len/2,y,.51,len,.31,1.02,ivory);
      light.panel(len/2,y+.131,1.053,len,.087,'#ffd594');
    }
  }
  // 中央金属拱门
  for(let i=0;i<3;i++){
    const r=5.27-i*.25;
    for(let j=0;j<20;j++){
      const p=n=>[r*Math.cos(Math.PI*n/20),3.89+(.59*r)*Math.sin(Math.PI*n/20),4.639-i*1.44];
      k.beam(...p(j),...p(j+1),.083,i===0?gold:copper);
      if(i===0&&j%2===0)k.beam(...p(j),...p(j).map((a,n)=>n===1?3.95:a),.029,ivory);
    }
  }
}
function sheraton(B){
  const {near:k,body:m,lights:l,crown:c}=B;
  // 弧面阳台上下穿插，从主面过渡至两翼。
  for(let f=0;f<19;f++){
    const y=9.31+3.52*f,shift=f%6<3?1:-1;
    for(let j=-3;j<=3;j++){
      const x=3.04*j,u=(x+shift*1.29)/12.4,d=.74+.53*Math.cos(u*2.13);
      const planted=Math.abs(j)>1&&f%4===0;
      const box=(v,z,w,h,t,col)=>m.box(x,y+v,d+z,w,h,t,col);
      box(.3,-d*.5,2.98,3.41,d,green);
      box(.59,.016,2.87,2.78,.041,frost[(f+j+7)%7]);
      if((f*3+j*j*7)%11<5)l.box(x,y+.63,d+.046,2.78,2.67,.031,f%2?cream:'#c5e9ff');
      box(.6,.086,.097,2.77,.09,ivory);box(2.62,.094,2.9,.094,.083,ivory);
      if(j===3*shift||f%3===1||planted)balconette(m,x,y+.27,d+.47,3.06,ivory,planted);
      else box(.05,.166,3.15,.35,.68,ivory);
    }
    for(const s of [-1,1]){
      const band=face(m,s*10.8,-13,s*Math.PI/2),light=face(l,s*10.8,-13,s*Math.PI/2);
      if(!(f%3))band.box(0,y,.12,26.89,.59,.91,sand);
      for(let i=0;i<4;i++){
        const x=-9.66+i*6.43;
        band.box(x,y+.64,.21,5.84,2.68,.45,navy);
        band.panel(x,y+.83,.44,5.59,2.34,glass[(i+f)%6]);
        if((i*37+f*5)%7===1)light.panel(x,y+.83,.47,5.59,2.34,'#ffdf91');
        for(const q of [-1,0,1])band.box(x+q*1.55,y+.62,.54,.084,2.74,.124,ivory);
      }
    }
  }
  for(const s of [-1,1]){
    c.box(s*10.61,8.68,.54,.77,70.94,1.83,ivory);
    c.box(s*10.61,8.68,1.47,.46,70.94,.084,sand);
    l.box(s*10.61,9,1.543,.15,70,.068,'#f8cf85');
    for(let j=0;j<5;j++)c.box(s*(7.62+.271*j),76.44,.82,.18,4.12+.39*j,.92,gold);
  }
  const h=79.71;
  for(let i=0;i<4;i++){
    const w=21.55-3.23*i;
    c.box(0,h+1.29*i,-13,w,1.29,24.88-i*3.84,i%2?jade:green);
    c.box(0,h+1.29*i+1.04,-13,w+1.46,.24,26.24-i*3.84,ivory);
    l.box(0,h+1.29*i+.92,-.53-i*1.92,w,.11,.09,'#ffe4b8');
  }
  for(const d of [-1,1]){
    c.box(d*6.23,h+5.23,-13,.55,1.92,13,ivory);
    for(let i=0;i<5;i++)c.box(d*(1+i*1.16),h+7.04,-13,.34,.26,14,green);
  }
  c.box(0,h+7.09,-13,13.47,.28,.41,ivory);
  for(const j of [-1,1]){
    for(let i=0;i<8;i++){
      const x=j*(3.46+i*.464),y=4.3+.59*Math.sin(i*.4);
      k.box(x,y-1.04,2.13,.17,1.12,4.13,copper);
      k.box(x,y-.07,2.16,.22,.13,4.35,gold);
    }
    k.beam(j*4.62,3.62,4.16,j*6.37,3.36,.33,.11,ivory);
  }
  for(let j=0;j<16;j++){
    const a=tau*j/16;
    k.oval(0.61*Math.sin(a),5.46+.61*Math.cos(a),.37,.152,.14,.104,ivory);
  }
}
function kemp(B){
  const {near:k,body:m,lights:l,crown:c}=B;
  c.box(0,30.07,0,126.89,.31,61.87,sand);
  for(const q of [-1,1]){
    roofGarden(B,q*45.11,30.32,12.43,0,1.14,'#d6bd91');
    c.box(q*45.11,30.29,-15.59,27.92,.44,21.39,ivory);
    for(const j of [-1,1]){
      c.box(q*45.11+j*5.87,30.65,-15.63,9.6,.66,16.28,navy);
      for(let i=-3;i<=3;i++)m.box(q*45.11+j*5.87,31.29,-15.63+i*2.19,9.2,.12,1.96,blue);
    }
    c.box(62.9*q,30.22,0,.41,.91,61.94,ivory);
    c.box(0,30.24,q*30.64,126.77,.93,.53,ivory);
  }
  // 椭圆塔楼逐段依原有弧线收分，纵向金属翼片托起斜向塔冠。
  function vertex(i,h,f=1){
    const t=(h-29)/169,a=tau*i/48;
    return [5*t*t+Math.sin(a)*(28.9-7.3*t*t)*f,h,1+Math.cos(a)*(20-5.1*t*t)*f];
  }
  for(let i=0;i<48;i++){
    const top=j=>193.8+3.14*Math.sin(j*tau/48);
    const wall=(kit,y,u,v,r,col)=>kit.panel([vertex(i,y,r),vertex(i+1,y,r),vertex(i+1,u,r),vertex(i,v,r)],col);
    wall(c,189,top(i+1),top(i),1.016,i%3?navy:blue);
    wall(c,190,190.54,190.54,1.024,gold);
    wall(l,189.74,190,190,1.026,cream);
    if(i%3===0){
      for(let j=0;j<10;j++){
        const y=29.98+j*15.9,Y=y+15.9;
        c.panel([vertex(i,y,1.004),vertex(i,y,1.062),vertex(i,Y,1.062),vertex(i,Y,1.004)],sand);
        c.panel([vertex(i,y,1.062),vertex(i+.16,y,1.062),vertex(i+.16,Y,1.062),vertex(i,Y,1.062)],ivory);
        l.panel([vertex(i,y,1.069),vertex(i+.042,y,1.069),vertex(i+.042,Y,1.069),vertex(i,Y,1.069)],'#c8eff7');
      }
      c.beam(...vertex(i,188,1.041),...vertex(i,top(i)+.23,1.04),.231,ivory);
    }
    for(const y of [33,69,109,149,185]){
      wall(m,y,y+.43,y+.43,1.023,navy);
      wall(m,y+.43,y+.57,y+.57,1.025,cool);
    }
    for(let j=0;j<4;j++){
      const y=29.9+j*39.9,Y=y+39.9;
      m.panel([vertex(i+.49,y,1.006),vertex(i+.515,y,1.006),vertex(i+.515,Y,1.006),vertex(i+.49,Y,1.006)],'#b8cdcf');
    }
  }
  for(const side of [-1,1]){
    for(let j=0;j<10;j++){
      const x=side*(22.11+j*4.15);
      m.box(x,0,30.54,.16,26.86,.14,gold);
      for(const d of [-1,1])m.box(x+1.52*d,.11,30.45,.18,27.15,.48,ivory);
      for(let f=0;f<5;f++){
        const y=1.37+f*5.4;
        if((f+j)%3===1)l.box(x,y+.28,30.38,2.23,3.11,.067,'#ffd288');
        m.box(x,y-.14,30.73,3.29,.27,.94,sand);m.box(x,y+.08,31.18,3.31,.081,.19,gold);
        if(f===1||f===3)balconette(m,x,y-.09,31.26,3.08,ivory,true);
      }
    }
    for(const y of [28.71,29.82]){
      l.box(side*32,y,30.991,62.73,.104,.22,cream);
      c.box(side*32,y+.14,30.56,62.77,.22,1.47,ivory);
    }
    for(const z of [31.21,37.83]){
      const x=side*10.13;
      for(let j=0;j<3;j++)k.tube(x,4.38+j*.17,z,.59+.084*j,.11,[sand,gold,ivory][j],16);
    }
    // 虹吸雨棚的两侧斜撑与檐灯
    for(let j=0;j<9;j++)k.box(10.78*side,4.77,31.07+j*.88,.33,.41,.24,gold);
    k.beam(side*10.67,4.11,31.37,side*10.67,5.09,35.96,.073,copper);
    k.beam(side*10.67,4.11,37.69,side*10.67,5.09,34.23,.073,copper);
    for(let j=0;j<4;j++){
      const x=side*(4.01+j*1.31);
      k.box(x,6.09,38.62,1.13,.41,.97,gold);
      k.box(x,6.19,38.61,.83,.81,.82,navy);
    }
  }
  c.box(0,22.58,31.28,18.91,3.87,.62,navy);
  c.sign(0,22.72,31.61,18.52,3.58,'厦门源昌凯宾斯基大酒店',navy,cream,0,'K E M P I N S K I     /     X I A M E N');
  for(const y of [22.48,26.43])m.box(0,y,31.56,19.11,.141,.36,gold);
}
function lujiang(B){
  const {near:k,body:m,lights:l,crown:c}=B;
  // 鼓楼为七开间，外圆半径30米，临街方向的圆心在门槛后方28米。
  const arc=(kit,a,r)=>face(kit,r*Math.sin(a),-28+r*Math.cos(a),a);
  for(let i=0;i<7;i++){
    const a=(i-3)*1.04/7,F=arc(m,a,30.32),N=arc(l,a,30.33);
    for(let j=0;j<6;j++){
      const y=5.14+j*3.4;
      if(y<10.25&&Math.abs(i-3)<3)continue;
      F.box(0,y+.48,.18,2.48,2.41,.27,ivory);
      F.panel(0,y+.60,.34,2.26,2.14,glass[(i+j*7)%6]);
      F.box(0,y+.43,.34,2.74,.183,.56,sand);
      if((i*j+i)%5===1||i===2&&j%2)N.panel(0,y+.62,.36,2.17,2.08,'#ffd187');
      F.box(0,y+.61,.401,.072,2.14,.081,ivory);
      F.box(0,y+2.18,.411,2.21,.079,.073,ivory);
      if(j===4||j===2){
        F.box(0,y+.12,.64,3.02,.21,.97,ivory);
        F.box(0,y+1.01,1.08,3.09,.101,.13,ivory);
        for(let v=-4;v<=4;v++)F.box(v*.34,y+.31,1.08,.074,.721,.089,ivory);
      }
    }
    const up=arc(c,a,29.43);
    for(let j=0;j<12;j++){
      const p=n=>[1.24*Math.cos(Math.PI*n/12),29.02+1.24*Math.sin(Math.PI*n/12),.12];
      up.line(...p(j),...p(j+1),.107,ivory);
      if(!(j%3))up.line(0,29.02,.11,...p(j),.04,sand);
    }
    up.box(0,26.81,.087,.086,3.32,.083,ivory);
    for(const q of [-1,1])up.box(q*1.23,26.56,.13,.173,2.51,.21,ivory);
  }
  for(let i=0;i<30;i++){
    const a=(i-14.5)*1.07/30,F=arc(c,a,30.87),N=arc(l,a,30.88);
    F.box(0,30.57,-.61,1.19,.26,2.83,'#126e63');
    F.box(0,30.84,-.74,1.17,.27,2.57,'#318576');
    N.box(0,30.39,.64,1.16,.073,.21,'#ffb354');
    if(!(i%2))F.box(0,30.36,.061,.189,.51,1.11,red);
  }
  // 雕花石柱脚、红木横梁，匾额沿用旧字牌所在的上方位置。
  for(const q of [-1,1])for(const s of [2.6,7]){
    const x=s*q;
    for(const y of [.41,6.57,6.93]){
      k.box(x,y,6,1.51,.166,1.54,sand);k.box(x,y+.16,6,1.43,.112,1.46,ivory);
    }
    k.box(x,.88,6.616,.794,5.23,.11,copper);
    k.box(x,.98,6.688,.634,5.04,.052,dark);
    for(let i=0;i<5;i++){
      const y=1.56+i*.96;
      for(let j=0;j<4;j++){
        const p=n=>[x+.227*Math.sin(n*tau/4),y+.386*Math.cos(n*tau/4),6.753];
        k.beam(...p(j),...p(j+1),.027,gold,5);
      }
      k.oval(x,y,6.757,.071,.091,.044,ivory,6);
    }
  }
  // 老门廊内侧的石挑头原来直接悬在入口上。用贯通枋和藻井托底，门下留足净空。
  k.box(0,5.32,1.67,16.22,.32,3.12,dark);
  k.box(0,5.24,3.23,16.38,.112,.224,gold);
  k.box(0,5.046,3.15,16.26,.194,.253,red);
  for(const q of [-1,1])for(const a of [2.25,6.69]){
    const u=q*a;
    k.box(u,5.654,2.829,1.26,1.611,.14,sand);
    k.box(u,5.789,2.921,.945,1.312,.059,red);
    k.box(u,5.87,2.966,.771,1.157,.051,dark);
    for(let j=0;j<4;j++){
      const p=n=>[u+.334*Math.sin(n*tau/4),6.453+.531*Math.cos(n*tau/4),3.028];
      k.beam(...p(j),...p(j+1),.03,gold);
    }
    k.box(u,5.136,2.05,1.43,.24,2.79,red);
    k.box(u,5.052,2.05,1.193,.084,2.428,gold);
  }
  for(let j=-7;j<=7;j++){
    const x=j*1.041;
    k.box(x,5.183,1.568,.104,.164,3.07,copper);
    if(!(j%2)){
      k.tube(x,5.132,1.41,.182,.191,gold,10);
      k.oval(x,5.062,1.41,.156,.236,.149,cream,10);
      l.oval(x,5.062,1.41,.161,.241,.155,'#ffefae',10);
    }
  }
  for(let i=-8;i<=8;i++){
    k.box(i*.929,6.94,5.75,.224,.18,3.24,red);
    k.box(i*.929,7.13,5.75,.38,.153,3.41,gold);
  }
  k.box(0,7.22,6.94,16.41,.27,.338,dark);
  k.box(0,7.46,7.09,16.41,.087,.197,gold);
  for(const q of [-1,1]){
    const x=q*4.84;
    k.box(x,7.61,6.93,4.72,1.39,.21,red);
    for(let i=-2;i<=2;i++){
      const u=x+i*.89;k.box(u,7.67,7.07,.78,1.22,.134,dark);
      k.box(u,7.85,7.149,.53,.86,.079,copper);
      k.box(u,7.94,7.208,.41,.69,.061,red);
    }
    for(let j=0;j<3;j++){
      const u=x+(j-1)*1.12,z=6.81,y=6.21-.13*(j%2);
      k.tube(u,y+.14,z,.031,.93,gold,6);
      k.oval(u,y,z,.408,.52,.396,'#dc4224',12);l.oval(u,y,z,.412,.52,.401,'#ff6535',12);
      for(const dy of [-.41,.39])k.tube(u,y+dy,z,.262,.101,gold,9);
      k.tube(u,y-.901,z,.061,.51,red,7);
    }
  }
  for(const y of [7.72,9.49])k.box(0,y,6.94,5.36,.143,.221,gold);
}
function westin(B){
  const {near:k,body:m,crown:c,lights:l}=B;
  for(const q of [-1,1])roofGarden(B,q*29.65,17.08,-13.33,0,.71,navy);
  // 原模型裙楼宽80、深60，门槛距裙楼正面1米。
  for(let j=0;j<4;j++){
    const x=[0,40,0,-40][j],z=[-1,-31,-61,-31][j],a=j*Math.PI/2,n=j%2?15:20,w=n*4;
    const F=face(m,x,z,a),N=face(l,x,z,a);
    for(let i=0;i<n;i++){
      const u=(i+.5)*4-w/2;
      for(let f=0;f<4;f++){
        const y=f*4;
        if(j===0&&Math.abs(u)<11&&f<3)continue;
        F.box(u,y+.19,.34,3.93,3.69,.27,navy);
        F.panel(u,y+.4,.51,3.53,3.12,frost[(f+i*3)%7]);
        if((i+f*7+j)%9<3)N.panel(u,y+.45,.532,3.49,3.05,(i+j)%2?cream:cool);
        F.box(u,y+.27,.62,.109,3.41,.211,pale);
        F.box(u,y+2.69,.58,3.77,.13,.14,pale);
        F.box(u,y+.02,.49,4,.21,.73,navy);
      }
      if(j===0&&Math.abs(u)<11)continue;
      F.box(u-1.936,0,.64,.19,15.99,.86,pale);
      F.box(u-1.936,.13,1.12,.07,15.82,.098,blue);
    }
    F.box(0,15.88,.82,w+1.99,.334,1.33,navy);
    N.box(0,16.89,1.071,w+2,.078,.32,cool);
  }
  for(const q of [-1,1]){
    for(let i=0;i<12;i++){
      const x=q*(9.79+i*.438),h=11.55-i*.398;
      k.box(x,0,.398,.23,h,.65,i%3?cool:pale);
      k.box(x,h-.62,.63,.25,.64,.39,navy);
      l.box(x,.12,.789,.084,h-.99,.13,'#a5edff');
    }
    for(let i=0;i<6;i++){
      const x=q*(5.23+.71*i),z=5.01-.49*i;
      k.panel([[x,4.23,0],[x,4.04+.276*(i%2),z],[x+q*.696,4.04+.276*((i+1)%2),z-.49],[x+q*.696,4.23,0]],i%2?pale:blue);
      k.beam(x,4.04+.276*(i%2),z,x+q*.696,4.04+.276*((i+1)%2),z-.49,.088,pale);
    }
  }
  c.box(0,9.28,.196,19.83,2.81,.72,navy);
  c.sign(0,9.46,.589,18.2,2.51,'佰 翔 澜 悦 酒 店',navy,ivory,0,'X I A M E N     /     F L I P O R T');
  l.box(0,12.08,.511,19.73,.059,.14,cool);
}
// 佰翔主楼的横截面会随标高扭转。读取原有 GLB 在各楼层的截面，按相邻环
// 最近的顶点配对；灯带和格栅因此能跟随旧模型的真实轮廓。
export function traceWestin(ctx,root,obj){
  const T=ctx.THREE,rows=Array.from({length:30},()=>new Map()),p=new T.Vector3();
  obj.updateWorldMatrix(true,true);
  root.updateWorldMatrix(true,false);
  const inv=root.matrixWorld.clone().invert();
  obj.traverse(m=>{
    if(!m.isMesh)return;
    const attr=m.geometry.getAttribute('position'),mat=inv.clone().multiply(m.matrixWorld);
    for(let i=0;i<attr.count;i++){
      p.fromBufferAttribute(attr,i);
      const index=Math.round((p.y-17.2)/5);
      if(!rows[index]||Math.abs(index*5+17.2-p.y)>.02||Math.abs(p.x)>25||Math.abs(p.z)>22)continue;
      p.applyMatrix4(mat);
      rows[index].set(Math.round(p.x*1000)+','+Math.round(p.z*1000),p.clone());
    }
  });
  if(rows.some(r=>r.size!==30))return;
  const rings=[];
  for(const r of rows){
    const angle=p=>Math.atan2(p.x,p.z+31);
    const points=[...r.values()].sort((a,b)=>angle(a)-angle(b)),prev=rings.at(-1);
    if(prev){
      let idx=0;
      for(let j=1;j<points.length;j++)if(points[j].distanceToSquared(prev[0])<points[idx].distanceToSquared(prev[0]))idx=j;
      points.push(...points.splice(0,idx));
    }
    rings.push(points);
  }
  const B=batches(ctx,root,'翔业 · 折面幕墙'),{near:k,body:m,crown:c,lights:l}=B;
  for(let i=0;i<30;i++)for(let j=0;j<29;j++){
    const pt=(u,v,r)=>{
      const a=rings[j][i].clone().lerp(rings[j][(i+1)%30],u),b=rings[j+1][i].clone().lerp(rings[j+1][(i+1)%30],u);
      const p=a.lerp(b,v),q=1+r/Math.hypot(p.x,p.z+31);
      return [p.x*q,p.y,(p.z+31)*q-31];
    };
    const area=(kit,u0,u1,v0,v1,r,col,shade=1)=>kit.panel([pt(u0,v0,r),pt(u1,v0,r),pt(u1,v1,r),pt(u0,v1,r)],col,shade);
    area(m,0,1,0,1,.109,frost[(i*11+Math.floor(j/4))%7],.84+.143*Math.sin(i*.73));
    area(m,0,1,0,.106,.163,navy);
    area(m,0,1,.099,.129,.171,pale);
    area(m,0,.036,0,1,.181,'#83b0c9');
    area(m,.49,.507,.139,1,.17,navy);
    area(k,0,1,.782,.801,.203,cool);
    if((i*11+j*33+i*j)%53<15)area(l,.051,.463,.16,.759,.218,(i+j)%4?cream:cool);
    if((i*7+j*31)%41<11)area(l,.54,.939,.16,.759,.224,(j+i)%3?cool:'#ffe6be');
    if(i%5===0){
      c.panel([pt(0,0,.172),pt(0,0,.788),pt(0,1,.788),pt(0,1,.172)],navy);
      area(c,0,.113,0,1,.79,pale);
      area(l,0,.043,0,1,.84,cool);
    }
    if(j===28)area(c,0,1,.88,1,.22,ivory);
  }
  B.finish();
}

// 旧城地标在独立队列中异步载入。按 lujiang_fp 的临街轮廓先托住檐口和门厅，
// 原楼一到即撤去，不让传送、初次读图时留下悬空窗格。
function lujiangBase(ctx,root){
  const T=ctx.THREE,k=fitout(T,root,'鹭江 · 远景楼体');
  const ring=[[-37.14,-59.3],[-48.47,-7.12],[-27.78,-3.32],[-9.67,-.19],[9.86,-.17],
    [21.28,-4.43],[32.43,-11.89],[42.17,-22.87],[48.61,-35.77],[45.97,-41.05],
    [30.56,-46.37],[25.11,-35.44],[18.06,-28.16],[7.4,-22.09],[-3.23,-21.49],
    [-10.69,-21.62],[-24.38,-24.19],[-17.7,-55.42]];
  for(let j=0;j<ring.length;j++){
    const [x,z]=ring[j],[u,v]=ring[(j+1)%ring.length],a=Math.atan2(z-v,u-x),w=Math.hypot(u-x,v-z);
    const F=face(k,x,z,a),side=j!==3;
    F.box(w/2,side?-.25:9.29,0,w+.09,side?25.95:16.41,.19,red);
    if(side){
      const bays=Math.floor(w/3.41);
      for(let i=0;i<bays;i++){
        F.box(i*w/bays,.11,.18,.28,25.64,.39,ivory);
        for(let f=0;f<7;f++)F.panel((i+.5)*w/bays,.94+f*3.52,.231,w/bays-.89,2.18,glass[(f+i)%6]);
      }
      F.box(w/2,4.45,.28,w,.44,.52,ivory);
    }
    F.box(w/2,25.54,.14,w+.25,.37,.55,pale);
    F.box(w/2,25.93,.14,w+.87,.42,.986,green);
  }
  for(const tri of T.ShapeUtils.triangulateShape(ring.map(v=>new T.Vector2(...v)),[])){
    const p=tri.map(i=>[ring[i][0],26.17,ring[i][1]]);k.panel([...p,p[2]],'#307f73');
  }
  for(let i=0;i<14;i++){
    const a=(i-6.5)*1.057/14,F=face(k,29.2*Math.sin(a),-28+29.2*Math.cos(a),a);
    F.box(0,i<2||i>11?.01:9.29,0,2.28,i<2||i>11?26.03:16.75,.221,red);
    F.box(0,25.82,0,2.4,4.92,.185,pale);
    F.box(0,26.97,.125,2.07,2.56,.171,navy);
  }
  k.box(0,25.83,-8.76,29.22,4.49,15.04,pale);
  k.box(0,30.3,-8.51,31.42,.89,17.4,green);
  for(const q of [-1,1])for(const x of [2.6,7])k.box(q*x,-.1,6,1.14,7.92,1.18,pale);
  k.box(0,7.18,3.74,16.42,2.21,6.48,red);
  k.box(0,9.39,3.74,18.62,.36,7.52,green);
  const proxy=k.flush();
  root.removePendingFacade=()=>{
    proxy.removeFromParent();
    proxy.children[0].geometry.dispose();
    proxy.children[0].material.dispose();
    delete root.removePendingFacade;
  };
}

export function facadeAt(ctx,root,id){
  const B=batches(ctx,root,id);
  arrival(B,id);
  if(id==='kempinski')kemp(B);
  else if(id==='westin')westin(B);
  else if(id==='lujianghotel'){lujiangBase(ctx,root);lujiang(B);}
  else if(id==='panji')panji(B);
  else if(id==='sheraton')sheraton(B);
  B.finish();
}

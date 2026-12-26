// 低面数街景饰件随所处街区合批。主通道和各场馆的出入口保持畅通。
import {refreshed} from './park_tide.js?v=1012';
const {sin,cos,PI}=Math,TAU=2*PI;
const navy='#183a59',sky='#3bb6d5',jade='#1c6e73',ivory='#fff0ca',red='#c5392e',orange='#ed7634',gold='#ffbc4d',rose='#cb4580';
function palm(q,x,z,H=8){
  const X=x+sin(z)*.74,Z=z+.53;
  q.beam(x,.12,z,X,H,Z,.25,'#8c5638',8);
  for(let k=0;k<10;k++){
    const a=k*2.41,s=sin(a),c=cos(a),r=H*(.34+.08*sin(k*3)),tip=.25+1.06*sin(k*5);
    const p=(j,w)=>[X+s*r*j+w*c,H+j*(tip+3.9-4.73*j),Z+c*r*j-w*s];
    for(let j=0;j<6;j++){
      const u=j/6,v=(j+1)/6;
      for(const side of [-1,1]){
        q.panel([p(u,0),p(v,0),p(v,.15*side*(1-v)),p(u,.52*side*(.43+.57*sin(PI*u)))],side>0?'#62ad38':'#20824a');
      }
    }
  }
  for(let k=0;k<5;k++)q.oval(X+sin(k*2.4)*.3,H-.28,Z+.31*cos(k*2.4),.23,.31,.22,'#b5b335',6);
}
function lamp(q,x,y,z,r){
  q.tube(x,y+r,z,.035,1.4,navy,5);
  q.turn(x,y,z,[[.14*r,-2*r,gold],[.15*r,-1.34*r,red],[.55*r,-1.22*r,gold],[.96*r,-.7*r,red],[r,.38*r,'#ff4923'],[.7*r,.96*r,'#f57333'],[.46*r,1.06*r,gold]],9);
  q.tube(x,y-.26*r,z,r*1.01,.09,gold,9);
}
export function avenue(q,n,{D,ring}){
  if(!refreshed)return;
  const {box:b,oval:o,tube:t,beam}=q,z=D-36,col=[navy,jade,sky][n];
  // 迎宾街。扇形铺花、路缘花台和一个三米宽的中央疏散口。
  for(let r=0;r<4;r++)for(let j=0;j<36;j++){
    const a=j*PI/18,R=2.55+.51*r;
    b(R*sin(a),.108,z+6.7+R*cos(a),R*.17,.008,.491,j%3===1?ivory:r===1?gold:col,a);
  }
  for(let side of [-1,1]){
    for(let j=0;j<6;j++){
      const x=side*(8.18+1.19*sin(j*2)),v=z-6-j*5;
      if(n===2)palm(q,x,v,6+j%2*2);
      else {q.tree(x,v,6.6+j%3,n===1);q.lamp(x-side*1.03,v+1.34,4.3);}
      t(x,.063,v,1.54,.39,'#b57e59',10);
      for(let k=0;k<7;k++){
        const u=x+1.19*sin(k*2.23),w=v+1.19*cos(k*2.23);
        o(u,.47,w,.49,.38,.56,'#32844f',6);o(u,.733,w,.34,.26,.39,[gold,'#fb6683',ivory][k%3],5);
      }
    }
    for(let j=0;j<9;j++){
      const x=side*(1.71+4.44*(.51+.47*cos(7.9*j))),v=z+10-j*3.44+side*2;
      q.person(x,v,4+j,-side*.22+(j%3===0?PI:0));
      if(j%3===0){
        q.person(x+side*.86,v+.6,j+9,PI-side*.4);
        if(n!==1)for(let k=-1;k<=1;k++){
          const u=x+.31*k,y=2.36+.51*cos(k*2.45);
          beam(x+.21,1,v,u,y,v,.009,navy,4);
          o(u,y,v,.21,.26,.21,[rose,sky,gold][k+1],8);
        }
      }
    }
    // 入口门楼各有不同的轮廓。
    const X=side*9.26;
    if(n===0){
      q.turn(X,6.28,z,[[2.21,0,ivory],[2.27,.35,gold],[1.91,.52,ivory],[1.91,4.29,ivory],[2.25,4.48,red],[2.26,4.84,gold],[2.51,4.98,navy],[.36,10.43,sky],[0,11,gold]],16);
      for(let k=0;k<12;k++){
        const a=k*PI/6;
        b(X+1.92*sin(a),7.64,z+1.92*cos(a),.56,2.23,.1,navy,a);
        b(X+1.98*sin(a),8.12,z+1.98*cos(a),.37,1.55,.08,'#f8bd72',a);
      }
      t(X,16.79,z,.075,2.65,gold,6);b(X+.93,18.17,z,1.85,1.21,.071,red);
    }else if(n===1){
      if(side===1)for(let k=-23;k<=23;k++){
        const x=k*.55,s=Math.pow(Math.abs(k/23),4),y=7.17+1.37*s;
        b(x,y,z,.564,.31,5.27,jade);b(x,y-.19,z+2.56,.554,.22,.31,gold);
        beam(x,y+.14,z+2.6,x,y+1.87,z,.085,'#408789',6);
        if(k%5===0)lamp(q,x,y-1.32,z+2,.38);
      }
      b(X,3.68,z,1.39,7.06,1.42,red);
      for(let j=0;j<4;j++)lamp(q,X-side*1.04,2.27+j*1.25,z+1.22,.37);
    }else{
      palm(q,side*11.63,z+2.8,10.45);
      q.turn(X,5.64,z,[[2.41,0,navy],[2.29,.6,ivory],[1.91,2.56,sky],[2.63,2.92,ivory],[2.55,5.61,orange],[2.42,6.21,ivory],[0,8.63,sky]],12);
      for(let j=0;j<3;j++)o(X+side*1.11*j,13.68+.69*sin(j*4),z,.41,.41,.41,ivory,7);
    }
  }
  for(let j=-20;j<=20;j++){
    const x=j*.439;
    b(x,5.56,z+1.18,.43,.145,.25,gold);
    if(n!==1)o(x,5.61,z+1.37,.087,.088,.083,ivory,5);
    if(n===2)o(x,7.67+1.46*Math.sin(x*.31)**2,z,.94,.59,.84,j%3?sky:ivory,8);
  }
  for(let k=2;k<ring.length-1;k+=7){
    const [x,z]=ring[k],[u,v]=ring[k+1],a=Math.atan2(v-z,u-x);
    for(let j=-1;j<=1;j++)q.person(x+2.8*sin(a)+j,z-2.8*cos(a)+j*.49,k+j,PI/2-a);
  }
}

// 造浪舞台、水寨塔楼、漂流缓冲带，和静态园景共用批次。
export function bay(q,d){
  if(!refreshed)return;
  const {box:b,tube:t,beam,oval:o}=q,{i,k,c}=d;
  for(const side of [-1,1]){
    palm(q,side*16,-10,8);
    if(k==='surf'){
      for(const h of [1,4.6,6.2]){
        b(side*8,h,-8,5,.2,5,orange);
        for(let j=-2;j<=2;j++)t(side*8+j,h,-5.54,.061,1.08,ivory,5);
        b(side*8,h+1,-5.54,5,.098,.112,ivory);
      }
      for(const r of [-1,1])t(side*8+2.22*r,0,-5.76,.22,7,navy,7);
      q.turn(side*8,6.66,-8,[[3.95,0,gold],[3.76,.32,ivory],[0,2.69,c]],8);
      for(let j=0;j<14;j++){
        const a=j*.21,offset=sin(a)*2.32;
        o(side*(10+offset),.39+5.4*(1-j/14)**2,-6+j*.76,1.03,.58,1,side<0?sky:gold,7);
      }
    }
  }
  if(k==='surf'){
    b(0,3.45,-12.9,17,5.4,.9,navy);
    for(let j=-20;j<=20;j++){
      const h=1.72+1.32*sin(j*.51);
      b(j*.36,3.66,-12.31,.263,h,.36,j%2?sky:gold);
      o(j*.37,8.61,-12.17,.107,.113,.107,ivory,5);
    }
    q.sign(0,6.72,-12.13,14,1.29,d.name,navy,ivory);
    for(let s of [-1,1])for(let j=0;j<4;j++){
      const x=s*(6.17+1.77*j),z=4+j*.67;
      q.turn(x,.42,z,[[.35,0,navy],[.77,.1,orange],[.77,.38,gold],[.37,.45,ivory]],14);
    }
  }
}
export function portal(q,d){
  if(!refreshed)return;
  const {box:b,tube:t,beam,oval:o}=q,{park:n,k,i}=d;
  const theme=n===1||d.name==='秦陵历险'?jade:n===2?sky:navy;
  for(const s of [-1,1]){
    const x=s*4.24;
    for(const h of [.23,.66,2.62,4.96])t(x,h,17,.49,.21,gold,8);
    t(x,.11,17,.36,4.95,theme,8);
    b(x,.94,17.36,.39,1.46,.06,ivory);
    if(theme===jade)lamp(q,x+s,3.02,17.6,.48);
    else for(let j=0;j<3;j++)o(x+s*.03,1.13+j*.49,17.44,.124,.124,.071,j%2?red:sky,6);
    b(s*3.44,.09,19.7,.94,1.28,.59,theme);
    b(s*3.44,1.36,19.7,1.04,.12,.72,gold);
    b(s*3.44,.71,20,.53,.42,.043,'#6ef8bb');
    if(k==='rail'||k==='tower'){
      for(let j=0;j<10;j++){
        const a=j*.16,h=4.95+3.5*sin(a);
        beam(4.42*s*cos(a),h,17,4.42*s*cos(a+.16),4.95+3.5*sin(a+.16),17,.225,theme);
        o(4.42*s*cos(a),h,17.19,.085,.085,.085,ivory,6);
      }
    }
    if(n===0&&d.name==='魔法城堡'){
      q.turn(9*s,0,4,[[3,0,ivory],[3,10,ivory],[3.27,10.68,gold],[2.81,11,navy],[0,21,'#684dae']],12);
      for(let j=0;j<9;j++)b(9*s+3*sin(j*.698),6,4+3*cos(j*.698),.7,3,.15,navy,j*.698);
    }
  }
  for(let j=-9;j<=9;j++)b(j*.514,5.11+.43*(j/9)**4,17,.535,.31,1.72,theme);
  for(let j=0;j<5;j++)for(const s of [-1,1])b(s*.34,.16,18.66+j*1.38,.81,.012,.11,ivory,s*.51);
}

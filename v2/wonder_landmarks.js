import {PI,TAU,sin,cos,gold,pearl,navy,coral,ice,star,loop,arc} from './wonder_kit.js?v=1012';
import {gilt,light,pine,badge,shell,lamp,clouds,festoon} from './wonder_trim.js?v=1012';

// 拱窗、铜钟和攒尖屋顶都从步道视角建厚度，远景仍然有明暗分层。
const blue='#4272ce',purple='#62489d',rose='#c94872',chalk='#ffe4c5';
function windowArch(b,x,y,z,w,h,trim,glass=light){
  const r=w*.5,H=h-r;
  const pane=(u,v,rr,col,e)=>{
    b.box(x,y,v,rr*2,H,.073,col,0,e);
    const line=arc(x,y+H,v+.037,rr,rr,0,PI,9);
    b.panel([[x,y+H,v+.037],...line],col,1,e)
  };
  pane(x,z,r,trim,.11);pane(x,z+.076,r*.706,glass,.91);
  b.path(arc(x,y+H,z+.131,r,r,0,PI,9),.047*w,gold,5,.43);
  b.box(x,y+H-.061*w,z+.14,.85*w,.079*w,.074,trim);
  b.box(x,y,z+.139,.065*w,H,.072,trim);
  b.box(x,y-.09*w,z+.07,1.26*w,.143*w,.341*w,gold,0,.28);
  b.glow(x,y+H*.54,z+.23,w*3.29,gold,.48)
}

export function clock(b,p){
  for(const [r,z,c,e] of [[1.18,0,p[1],.11],[1.104,.058,gold,.44],[1,.092,p[4],.24],[.927,.118,light,.87]]){
    b.orb(0,0,z,r,r,.103,c,32,e);
  }
  for(let j=0;j<12;j++){
    const pt=r=>[sin(j*PI/6)*r,cos(j*PI/6)*r,.227];
    b.bar(pt(j%3?.717:.606),pt(.83),j%3?.028:.04,p[1],6,.08);
    if(j%3===0)b.ball(...pt(.843),.043,p[0],7);
  }
  for(const [a,r] of [[-.96,.47],[.9,.65]]){
    b.bar([0,0,.246],[sin(a)*r,cos(a)*r,.246],.049,p[1],7);
    b.relief(sin(a)*r,cos(a)*r,.251,star(.084,4,.58),.034,p[1])
  }
  b.ball(0,0,.281,.101,p[0],9,.23);
  b.path(arc(0,0,.144,1.147,1.147,0,TAU,40),.036,pearl,6,.63);
  for(let j=0;j<20;j++)b.ball(sin(j*PI/10)*1.133,cos(j*PI/10)*1.133,.18,.041,light,6,1.36);
  b.glow(0,0,.262,4.9,gold,.39);
}
function turret(b,x,y,z,r,h,cap,wall,level){
  b.at(x,y,z,0,r,()=>{
    const m=h/r,N=level>1?16:12;
    b.turn(0,0,0,[[1.121,0,gilt],[1.13,.246,pearl],[1.04,.334,wall],[1.01,m*.57,wall],
      [1.073,m*.59,pearl],[1.072,m*.621,gold],[.953,m*.632,wall],[.96,m-.32,wall],[1.105,m-.23,gilt],[1.229,m-.063,pearl],[1.216,m+.116,gold]],N,1,.115);
    for(let i=0;i<8;i++)b.at(0,0,0,PI*i/4,1,()=>{
      windowArch(b,0,m-1.826,.916,.44,1.24,cap,cap===rose?light:'#fff4b7');
      if(level>1){
        b.box(0,m*.63,.995,.097,m*.37-.3,.084,pearl);
        windowArch(b,0,m*.21,.963,.476,1.331,cap);
      }
    });
    const H=level>1?3.9:3.03;
    const rows=[[1.344,0,navy],[1.36,.103,gold],[1.28,.241,cap],[1.02,.428,cap],[.716,H*.357,cap],
      [.74,H*.367,gold],[.731,H*.399,cap],[.445,H*.596,cap],[.478,H*.598,gold],[.445,H*.636,cap],[.153,H*.893,cap],[.123,H*.932,gold],[0,H,gold]];
    b.turn(0,m,0,rows,N,1,.27);
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      b.path(rows.filter((_,j)=>[1,3,5,8,10].includes(j)).map(([rr,Y])=>[rr*sin(a),m+Y,rr*cos(a)]),.019,pearl,4,.47);
      b.ball(1.28*sin(a),m+.135,1.28*cos(a),.066,light,6,1.43);
    }
    b.tube(0,m+H-.163,0,.033,1.39,gold,7,1,.54);
    b.ball(0,m+H,0,.101,gold,8,.61);
    if(level!==1){
      b.panel([[0,m+H+.31,0],[.51,m+H+.51,.063],[1.03,m+H+.5,.12],[1.34,m+H+.783,0],
        [.822,m+H+.871,.051],[.489,m+H+1,.11],[0,m+H+.915,0]],cap===rose?blue:coral,1,.26);
      b.ball(0,m+H+1.24,0,.081,light,8,1.04)
    }else badge(b,0,m+H+.874,0,.487,gold,4);
  })
}

export function palace(b,p){
  b.turn(0,0,0,[[12.5,0,'#b47374'],[12.4,1.52,chalk],[12.6,1.67,gold],[12.44,2.03,pearl],[0,2.03,pearl]],32,.731);
  b.box(0,1,0,16.4,10.1,9.32,chalk);
  for(const side of [-1,1]){
    b.box(0,10.82,side*4.78,17.1,.4,.47,gold,0,.44);
    for(let i=-7;i<=7;i++)b.box(i,11.19,side*4.64,.541,.818,.69,pearl);
    b.at(0,0,0,side<0?PI:0,1,()=>{
      for(let s of [-1,1]){
        windowArch(b,5.58*s,4.66,4.72,1.292,3.72,rose);
        b.box(s*4.26,2.08,4.76,.37,8.8,.41,pearl);
      }
    });
    turret(b,side*8.68,1.68,4.12,2.04,11.38,blue,pearl,1);
    turret(b,side*7.9,1.69,-4.1,2.63,14.56,rose,chalk,2);
    turret(b,side*4.23,10.84,-.67,1.74,13.67,purple,pearl,1)
  }
  b.box(0,1.9,3.74,7.998,12.7,5.05,pearl);
  for(let i=0;i<24;i++){
    const r=i/24;
    b.box(0,14.45+i*.243,3.81,9.16*(1-r)+.12,.265,5.92-.45*r,i%8?rose:gold,0,.25)
  }
  for(const s of [-1,1]){
    b.bar([4.62*s,14.48,6.87],[0,20.53,6.61],.16,gold,8,.59);
    turret(b,s*3.59,2.03,6.17,.991,10.12,rose,chalk,1)
  }
  windowArch(b,0,2.043,6.37,4.87,7.66,'#844673','#5a4275');
  b.path(arc(0,7.265,6.65,2.54,2.51,0,PI,18),.141,gold,7,.45);
  b.at(0,13.18,6.931,0,2.17,()=>clock(b,p));
  for(let s of [-1,1]){
    b.at(0,0,0,s*PI/2,1,()=>windowArch(b,0,3.64,8.23,1.536,4.27,blue));
    b.at(s*6,0,0,0,1,()=>festoon(b,0,10.41,5.06,4.43,.716,gold,11))
  }
  turret(b,0,10.92,-1.1,3.431,16.24,blue,pearl,2);
  for(let i=0;i<5;i++)b.box(0,1.99-i*.21,8.19+i*.58,4.92+i*.35,.234,.75,i%2?chalk:pearl);
  b.path(arc(0,17.54,-6.86,15.66,15.66,0,PI,44),.126,gold,6,1);
  for(let j=0;j<17;j++){
    const a=PI*j/16;
    if(j%4===0)badge(b,15.66*cos(a),17.54+15.66*sin(a),-6.86,1.03,gold,4);
    else b.ball(15.66*cos(a),17.54+15.66*sin(a),-6.86,.177,light,7,1.21)
  }
}

// 以八角楼每间的真实开间布置门窗、檐铃与重檐。翘角连续收进下一层栏板。
export function pagoda(b,p){
  const [red,jade]=p;
  b.turn(0,0,0,[[11.35,0,gilt],[11.37,.71,chalk],[10.97,1.04,pearl],[10.84,1.46,chalk],[10.97,1.59,gold],[0,1.59,pearl]],24);
  for(let j=0;j<6;j++){
    const R=10.5-j*1.019,y=1.59+4.629*j,r=R*.64;
    b.turn(0,y,0,[[r+.45,0,gilt],[r+.31,.29,pearl],[r,.42,red],[r,3.83,red],[r+.25,3.97,gold]],8,1,.13,PI/8);
    for(let i=0;i<8;i++)b.at(0,y,0,i*PI/4,1,()=>{
      const w=r*sin(PI/8),d=r*cos(PI/8);
      b.box(0,.522,d+.017,w*1.74,2.712,.089,navy);
      b.box(0,.712,d+.088,w*1.59,2.382,.086,'#ffac59',0,.89);
      for(let l=-2;l<=2;l++)b.box(l*w*.265,.701,d+.157,.066,2.46,.074,red);
      for(const h of [1.15,2.716])b.box(0,h,d+.152,w*1.625,.078,.092,red);
      b.tube(w,0,d,.216,3.84,red,9);
      b.tube(w,.14,d,.263,.27,gold,9,1,.51);
      b.tube(w,2.94,d,.327,.218,gold,9,1,.54);
      b.box(0,3.26,d+.048,w*2,.38,.76,jade);
      b.ball(0,3.44,d+.442,.176,gold,7,.83);
      const hip=PI/8,pt=(t,f)=>{
        const radius=R*(1-f*.69);
        return [radius*sin(hip)*t,3.5+Math.abs(t)**3*(1-f)*1.12+f*(.8+f*1.03),radius*cos(hip)]
      };
      for(let k=0;k<8;k++){
        const u=k*.25-1,v=u+.25;
        b.panel([pt(u,0),pt(v,0),pt(v,.48),pt(u,.48)],k%2?'#29958e':jade,.91,.21);
        b.panel([pt(u,.48),pt(v,.48),pt(v,1),pt(u,1)],k%2?jade:'#237d8e',1,.23);
        b.bar(pt(u,0),pt(v,0),.116,gold,6,.88);
        b.path([pt(u,0),pt(u,.48),pt(u,1)],.063,k===0?gold:'#43b3a6',5,.33);
      }
      const [u,h,v]=pt(1,0);
      b.path([[u*.88,h-.238,v*.88],[u,h,v],[u*1.06,h+.41,v*1.06],[u*1.077,h+.79,v*1.077]],[.18,.21,.14,.038],gold,7,.45);
      b.bar([u,h,v],[u,h-1.09,v],.032,gold,5,.56);
      lamp(b,u,h-1.53,v,j<3?.423:.34,j%2?'#fe7c47':'#ff4537');
      b.glow(0,1.9,d+.282,2*w,gold,.51)
    })
  }
  b.turn(0,29.77,0,[[3.66,0,pine],[3.67,.23,gold],[2.79,.42,jade],[1.57,1.48,jade],[1.18,1.69,gold],[.72,2.067,pine],[.38,3.2,gold],[0,7.76,gold]],16,1,.39);
  for(let i=0;i<5;i++)b.ball(0,32.67+i*.72,0,.662-.082*i,gold,10,.67);
  b.ball(0,37.27,0,.275,light,8,1.28);b.glow(0,37.29,0,5,gold,1.06);
  for(let s of [-1,1])clouds(b,s*8.837,16.1+s*3,-5.8,4.54);
}
export function moon(b){
  const shape=[];
  for(let i=0;i<=32;i++){
    const a=.315*PI+i*1.37*PI/32;shape.push([cos(a),sin(a)]);
  }
  for(let i=1;i<28;i++){
    const a=-.43*PI-i*1.14*PI/28;
    shape.push([.36+.86*cos(a),.86*sin(a)])
  }
  b.relief(0,0,0,shape,.227,gold,.97,gilt);
  b.path(shape.slice(0,33).map(([x,y])=>[x,y,.133]),.022,light,6,1.03);
  badge(b,.55,.17,0,.226,gold,4);
  b.glow(-.641,.2,.191,2.26,gold,.86);
}
export function rabbit(b){
  for(const s of [-1,1]){
    b.orb(.19*s,1.13,0,.131,.369,.109,pearl,11,.26,.106*s);
    b.orb(.196*s,1.15,.052,.072,.29,.071,'#ff9a9f',10,.4,.076*s);
    b.orb(.22*s,.082,.123,.146,.107,.166,pearl,9,.29)
  }
  b.orb(0,.311,0,.323,.34,.29,pearl,12,.31);
  b.orb(0,.701,0,.396,.34,.354,pearl,14,.26);
  for(const s of [-1,1]){
    b.orb(.126*s,.731,.332,.034,.055,.026,navy,8);
    b.orb(.216*s,.658,.292,.065,.036,.026,'#fa9183',8,.37);
    b.orb(.219*s,.341,.212,.086,.136,.107,pearl,8,.24,-.064*s)
  }
  b.ball(0,.673,.354,.027,rose,7);b.relief(0,.325,.289,star(.206),.06,gold,.88);
}

export function beacon(b,p){
  const [aqua,deep,,pink]=p;
  b.turn(0,0,0,[[8.12,0,deep],[8.06,1.67,aqua],[7.51,1.89,pearl],[7.13,2.26,pearl],[0,2.26,pearl]],24);
  b.turn(0,2.26,0,[[5.12,0,gilt],[5.22,.78,pearl],[4.49,1.04,deep],[4.28,1.04,deep],[2.92,18.41,deep],[3.11,18.41,deep],
    [4.27,18.77,gold],[4.46,19.17,pearl],[4.35,19.64,deep],[0,19.69,deep]],32,1,.16);
  for(let i=0;i<5;i++)for(let k=0;k<32;k++){
    const pt=(j,t)=>{const a=j*TAU/32+t*.231,r=4.523-.0794*t;return [r*sin(a),3.31+t,r*cos(a)]};
    const a=i*3.458,u=k%2?1:.985;
    for(let j=0;j<5;j++){
      const h=a+j*.695;
      b.panel([pt(k,h),pt(k+1,h),pt(k+1,h+.699),pt(k,h+.699)],Math.floor(k/8)%2?pearl:'#fa6051',u*(.89+.11*cos(k*.18)),.21)
    }
  }
  for(let s=0;s<4;s++)b.at(0,0,0,PI*.5*s,1,()=>{
    windowArch(b,0,4.04,4.46,1.52,2.736,deep);
    for(const j of [0,1]){
      const r=3.94-.52*j;
      b.path(arc(0,11+5.61*j,r,.763,.763,0,TAU,19),.186,gold,7,.43);
      b.orb(0,11+5.61*j,r,.718,.709,.23,ice,12,.77)
    }
  });
  for(let i=0;i<20;i++){
    const a=i*PI/10;
    b.tube(4.19*sin(a),21.66,4.19*cos(a),.061,1.31,pearl,6);
    b.ball(4.19*sin(a),22.967,4.19*cos(a),.096,light,6,1.211);
    if(i%2===0)b.tube(2.833*sin(a),21.863,2.833*cos(a),.166,4.68,deep,8)
  }
  b.path(loop(0,22.916,0,4.2),.091,gold,6,.59);
  b.turn(0,21.84,0,[[2.95,0,deep],[2.94,.53,gold],[2.67,.62,light],[2.67,4.12,light],[3.38,4.33,deep],[3.534,4.58,gold],
    [3.17,4.813,aqua],[2.87,5.71,pink],[1.79,6.701,'#fa6051'],[.528,7.271,gold],[0,8.18,gold]],24,1,.51);
  for(let i=0;i<8;i++)b.glow(2.93*sin(i*PI/4),24.2,2.93*cos(i*PI/4),10,gold,.98);
  b.tube(0,29.56,0,.106,2.71,gold,8);badge(b,0,32.14,0,1.17,gold);
  for(const s of [-1,1])b.at(7.32*s,1.74,2.7,.63*s,1.94,()=>shell(b,p))
}

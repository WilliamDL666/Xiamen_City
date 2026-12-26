import {fitout} from './arcade_kit.js?v=1012';
import {glazing,tileFloor} from './atrium_finish.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';
const TAU=Math.PI*2,half=Math.PI*.5,brass='#bf985c',slate='#30383f',pearl='#f7f1df',milk='#fff5d2';
function hoop(q,x,y,z,r,col,w=.063,n=48){
  for(let i=0;i<n;i++){
    const a=(i+.5)*TAU/n;
    q.box(x+r*Math.sin(a),y,z+r*Math.cos(a),2*r*Math.tan(Math.PI/n)+.01,w,w,col,a);
  }
}
function rubyWindow(T,parent,base){
  // 实景 02 的竖向玻璃、侧墙、叠层灯箱与采光桁架。只从红楼外墙挑出，广场中央保持露天。
  const q=fitout(T,parent,'红宝石 · 橱窗与采光挑檐',base);
  const {box:b,sign,beam}=q,g=glazing(T,q.root,'#8db3c2',.43);
  const x=-53.12,z=4.6,left=z-18,right=z+18;
  const panel='#e4e4df',rib='#607e8a',back='#315362';
  const wall=(a,h,v,d,H,W,c)=>b(x+a,h,v,d,H,W,c);
  wall(-.84,4.82,z,.196,18.28,36.3,'#344450');
  for(let i=0;i<4;i++){
    const y=5+i*4.19;
    wall(-.33,y,z,1.15,.31,35.84,slate);
    for(let j=0;j<21;j++){
      const u=left+2.64+(j+.5)*1.48;
      const c=['#416272','#2e535d','#385b65','#537383','#435f65'][(i*2+j)%5];
      wall(-.62,y+.32,u,.13,3.89,1.485,c);
      wall(-.34,y+.58,u,.44,1.22,1.44,['#41555a','#355566','#466267'][j%3]);
      wall(.09,y,u-.73,.091,4.2,.05,'#364957');
      wall(.092,y+.99,u,.112,.035,1.48,rib);
      wall(.092,y+3.22,u,.112,.056,1.48,rib);
      for(const du of [-.35,.35]){
        wall(-.47,y+2.96,u+du,.17,.032,.24,j%8?'#ffedbd':'#ffb850');
        wall(-.47,y+.88,u+du,.14,.81,.05,'#879995');
      }
      g.panel([x+.08,y+.18,u-.732],[x+.08,y+.18,u+.732],[x+.08,y+4.16,u+.732],[x+.08,y+4.16,u-.732]);
    }
    wall(.073,y+.02,z+.02,.17,.18,33.32,slate);
    const brands=[['红 宝 石','运动生活','R U B Y'],['山海料理','陶陶居','新陶乡'],['FILA','KOI Thé','运动馆'],['NIKE','COFFEE','SM']];
    for(let j=0;j<3;j++){
      const v=z-9.7+10.24*j;
      sign(x+.163,y+1.78,v,5.64,.88,brands[i][j],'#2e5259',[milk,'#fff8f5','#ffe59e'][j],half);
      for(let k=0;k<5;k++)wall(-.27,y+1.14,v-2.3+1.15*k,.06,.46,.53,['#92533b','#8b655b','#c68240','#efc28c'][(k+j)%4]);
    }
  }
  for(const [v,w] of [[left+.88,3.87],[right-.36,2.35]]){
    wall(-.44,.12,v,1.46,22.98,w,panel);
    for(let i=0;i<14;i++)wall(.312,i*1.65,v,.035,.018,w+.013,'#a7b1b1');
    wall(.31,0,v,.016,22.98,.019,'#a6a6a6');
  }
  sign(x+.433,21.935,z,14.31,1.098,'红 宝 石    |    R U B Y','#792333','#fffaf2',half);
  for(let j=0;j<22;j++)wall(.012,21.82,left+.8+j*1.654,.75,1.37,1.635,panel);
  for(let j=0;j<22;j++)wall(-.56,3.51,left+.8+j*1.654,2.32,1.46,1.635,panel);
  for(let j=0;j<7;j++){
    const v=z-13.62+j*4.52;
    wall(-1.5,0,v,.165,3.51,4.58,'#494b4e');wall(-1.07,0,v,.75,.43,4.51,'#9b9289');
    for(let k=-2;k<=2;k++){
      wall(-1.02,.43,v+k*.81,.28,.45,.6,['#c79165','#677885','#d1755b','#ca976a','#959b9f'][k+2]);
      wall(-1.26,1.47,v+k*.81,.11,.61,.64,['#dc9275','#e5b992','#91a5bb'][(k+3)%3]);
    }
    wall(-1,2.48,v,.62,.076,4.5,'#ffdf9f');
    sign(x-.706,2.62,v,4.45,.73,['运动生活','花园食集','R U B Y','SM  新生活广场','潮流馆','花园食集','R U B Y'][j],slate,pearl,half);
    for(const u of [v-2.2,v,v+2.2])wall(-.65,.04,u,.1,2.56,.075,slate);
    g.panel([x-.68,.05,v-2.25],[x-.68,.05,v+2.25],[x-.68,2.55,v+2.25],[x-.68,2.55,v-2.25]);
  }
  for(let j=0;j<=12;j++){
    const v=left+j*3;
    wall(4.46,23.32,v,10.9,.12,.109,pearl);
    wall(4.46,22.33,v,10.9,.09,.092,rib);
    for(let i=0;i<10;i++)beam(x-.93+i*1.07,i%2?22.38:23.35,v,x-.93+(i+1)*1.07,i%2?23.35:22.38,v,.037,rib,5);
    if(j<12)g.panel([x-.92,23.43,v],[x+9.85,23.43,v],[x+9.85,23.43,v+3],[x-.92,23.43,v+3]);
    if(j%3===0)beam(x+.32,19.86,v,x+6.52,22.45,v,.117,panel,6);
  }
  for(let i=0;i<=10;i++)wall(-.9+i*1.07,23.42,z,.086,.083,36.18,rib);
  wall(9.94,22.31,z,.131,1.16,36.19,'#aab6bc');
  const root=q.flush();g.flush();
  return {root,block:(a,v,y)=>y<3.51&&y>-1&&v>left-1.33&&v<right+1.1&&a>=-55.1&&a<x+(v<=left+2.96||v>=right-1.71?.56:-.34)};
}
function topaz(T,parent,base,L,DEC){
  const q=fitout(T,parent,'黄宝石 · 白金精品回廊',base);
  const {box:b,sign,tube,oval}=q;
  // 保留圆形挑空、旋转展台和珠宝柜。角部橱窗沿曲面切线展开。
  for(let k=0;k<4;k++){
    const y=L[k];
    for(let j=0;j<12;j++){
      const a=j*TAU/12+Math.PI/12,x=15.77*Math.cos(a),z=15.77*Math.sin(a);
      if(z<-10||x<-15||k===0&&z>13.8)continue;
      const r=half-a;
      for(const d of [-1,1]){
        b(x+d*.18*Math.sin(a),y+.05,z-d*.18*Math.cos(a),.21,4.15,.26,d>0?brass:'#e7c69d',r);
        b(x+d*.18*Math.sin(a)-.16*Math.cos(a),y+.12,z-d*.18*Math.cos(a)-.16*Math.sin(a),.04,3.91,.045,'#fff2c3',r);
      }
      b(x,y+.028,z,.77,.192,.51,'#483635',r);
      b(x,y+3.92,z,.77,.282,.51,brass,r);
    }
    for(let j=0;j<30;j++){
      const a=j*TAU/30,x=13.69*Math.cos(a),z=13.69*Math.sin(a);
      if(z<-10)continue;
      const v=k<3?4.412:4.16;
      tube(x,y+v-.38,z,.015,.54,brass,4);oval(x,y+v-.396,z,.116,.144,.116,'#fff9d3',9);
    }
  }
  for(const [x,z,a,col] of [[-8.1,6.9,-.92,'#ac8660'],[9.17,-5.85,2.1,'#a77958']]){
    const y=L[0];
    q.turn(x,y,z,[[.88,0,slate],[.78,.09,brass],[.73,.65,col],[.81,.67,pearl],[.77,.69,brass],[0,.7,pearl]],20);
    for(const j of [-1,0,1]){
      const u=x+.397*j*Math.cos(a),v=z-.397*j*Math.sin(a),h=j?.162:.41;
      b(u,y+.705,v,.318,h,.31,j?slate:'#755645',a);
      b(u,y+.705+h,v,.282,.024,.245,brass,a);
      oval(u,y+.78+h,v,.097,.082,.092,j?'#71ad9f':'#fde1a1',8);
    }
    for(const j of [-1,1])tube(x+j*.728*Math.cos(a),y+.73,z-j*.728*Math.sin(a),.025,1.42,brass,6);
    b(x,y+2.14,z,1.58,.089,.18,brass,a);
    sign(x,y+1.77,z,1.36,.33,'TOPAZ',slate,pearl,a);
    sign(x,y+1.77,z,1.36,.33,'TOPAZ',slate,pearl,a+Math.PI);DEC.push({x,z,r:1.06,k:0});
  }
  // 门厅楼层引导只标本馆，换馆箭头在分岔口给出。
  for(const [z,txt,sub] of [[24,'黄 宝 石','TOPAZ   /   精品 · 珠宝'],[18.3,'←  红宝石         蓝宝石  ↑','运动潮流   /   影城 · 玩乐']]){
    for(const x of [-2,2])tube(x,3.17,z,.018,1.29,brass,5);
    b(0,2.55,z,5.37,.73,.08,brass);
    sign(0,2.578,z+.046,5.29,.657,txt,'#4f392e',milk,0,sub);
    sign(0,2.578,z-.046,5.29,.657,'黄宝石    /    出口','#4f392e',milk,Math.PI,'TOPAZ   /   EXIT');
  }
  return q.flush();
}
// 方形蓝馆。蓝楼影院和潮玩区在原门位与原互动区里重新布置。
function sapphire(T,parent,base,L,DEC){
  const blue='#1c4268',navy='#142338',teal='#1ba1ae',cyan='#92edf4',violet='#7d60cf';
  const q=fitout(T,parent,'蓝宝石 · 海岸食集与潮玩',base),{box:b,sign,tube,oval,beam}=q;
  function fish(x,y,z,s,h){
    const col=[cyan,'#3386b3','#5fb8c5','#f1c77f'][h%4];
    oval(x,y,z,.43*s,.142*s,.122*s,col,7);
    for(const i of [-1,1]){
      q.panel([[x-.26*s,y,z],[x-.51*s,y+i*.176*s,z],[x-.443*s,y+.002,z],[x-.256*s,y,z]],col);
      oval(x+.214*s,y+.037*s,z+i*.102*s,.031,.03,.027,navy,5);
    }
  }
  for(const [k,x,z,r] of [[0,15,-57,3.44],[0,11,-79,2.87],[1,11.5,-77,3.92]]){
    const y=L[k];
    for(let j=0;j<3;j++)hoop(q,x,y+3.71+j*.111,z,r+j*.48,[teal,cyan,blue][j],.1,40);
    for(let j=0;j<21;j++){
      const a=j*2.4,u=x+Math.cos(a)*(r+.18*Math.sin(a*2)),v=z+Math.sin(a)*r,h=2.32+.94*(j%7)/7;
      tube(u,y+h,v,.009,4-h,'#99adaf',4);
      fish(u,y+h,v,.67+(j%4)*.089,j);
    }
  }
  for(let k=0;k<2;k++){
    const y=L[k],z=k?-67.1:-59.11;
    for(let j=0;j<20;j++){
      const X=-14+j*2.77;
      for(const i of [-1,1]){
        const h=3.3+.34*Math.sin(j*.7+i);
        b(X,y+h,z+i*6.33,2.94,.29,.12,j%3?teal:blue,0);
        b(X,y+h-.029,z+i*6.33,2.91,.044,.145,cyan,0);
        tube(X,y+h,z+i*6.33,.023,.84,'#8694ac',4);
      }
    }
    for(const [x0,z0] of k?[[6,-50],[5,-73]]:[[5,-53],[5,-68.5]]){
      b(x0,y+2.72,z0,5.41,.634,.149,navy);
      for(const S of [-1,1]){
        tube(x0+S*2,y+3.31,z0,.02,.72,blue,5);
        sign(x0,y+2.778,z0+.084*S,5.36,.531,k?'蓝宝石  /  潮玩生活':'蓝宝石  /  海岸食集',blue,pearl,S<0?Math.PI:0,'SAPPHIRE     ·     L'+(k+1));
      }
    }
  }
  // 影城方向的金属相片框画廊和排队区。入口 x=2.6—7.4 通行。
  for(let side=0;side<2;side++){
    const x0=side?9.71:-14.1,count=side?7:4;
    for(let j=0;j<count;j++){
      const x=x0+j*4.33,y=.05,z=-46;
      b(x,y,z,4.175,4.03,.553,j%2?navy:blue);
      for(const dx of [-1.96,1.96])b(x+dx,y+.27,z-.31,.058,3.4,.067,cyan);
      b(x,3.64,z-.29,4.18,.072,.18,milk);
      b(x,1.02,z-.363,3.27,1.94,.26,'#43879e');
      sign(x,2.45,z-.52,3.12,.466,['海湾咖啡','海岛冰室','上影时光','鹭岛食集'][j%4],blue,milk,Math.PI);
      for(let p=0;p<6;p++){
        const dx=x-1.275+p*.5;
        tube(dx,1.33,z-.605,.146,.38,[teal,pearl,'#de7454'][p%3],8);
        tube(dx,1.712,z-.605,.15,.032,pearl,8);
        tube(dx,1.731,z-.605,.034,.194,milk,6);
      }
      b(x,1.23,z-.62,3.33,.11,.49,brass);
      b(x,.05,z-.44,3.86,.261,.39,navy);
    }
  }
  for(let i=0;i<12;i++){
    const x=-12+i*4.2;
    b(x,.033,-59.2,3.95,.029,.081,teal);
  }
  const root=q.flush();
  const f=fitout(T,parent,'蓝宝石 · 星光影城',base),P=L[2],B=(x,y,z,w,h,d,c,a)=>f.box(x,y+P,z,w,h,d,c,a);
  const S=(x,y,z,w,h,t,bg,fg,a,sub)=>f.sign(x,y+P,z,w,h,t,bg,fg,a,sub);
  const LIT='#88e7f3',plum='#18233d',velvet='#aa253d';
  tileFloor(T,f.root,[[-17.78,8.94,-71.785,-45.84,P+.012]],'#8597a7');
  f.panel([[-17.73,P+5.09,-71.78],[8.98,P+5.09,-71.78],[8.98,P+5.09,-45.81],[-17.73,P+5.09,-45.81]],plum);
  for(const x of [-12,-10.7,-9.5,-5,5,6.2])B(x,5.006,-58.8,.101,.112,25.88,LIT);
  for(let i=0;i<3;i++)hoop(f,-1.1,P+4.558+i*.15,-57,5.3+.52*i,[LIT,teal,'#faa5ac'][i],.11,60);
  for(let j=0;j<112;j++){
    const x=-16+(j*17%111)*.209,z=-71+(j*33%73)*.336;
    f.oval(x,P+5.049,z,.051,.056,.051,j%5?LIT:milk,5);
  }
  // 老板面上的场次数据与爆米花价目表继续使用。
  for(const [z,w,title] of [[-52.8,10.94,'取票  /  TICKETS'],[-63.1,7.9,'卖品  /  SNACKS']]){
    const snack=z<-60;
    B(-17.782,0,z,.045,5.02,w,navy);
    for(const i of [-1,1]){
      for(let j=0;j<7;j++)B(-17.53,.063,z+i*(w*.5-.166-j*.236),.31,4.7,.096,j%3?blue:teal);
      B(-17.32,.06,z+i*(w*.5-.09),.092,4.66,.059,LIT);
    }
    B(-16.26,3.41,z,2.93,.57,w,plum);
    B(-14.72,3.37,z,.17,.103,w,cyan);
    B(-14.72,3.95,z,.147,.1,w,velvet);
    S(-14.71,3.538,z,w-.3,.33,title,plum,pearl,half);
    for(let i=0;i<w*3-1;i++)f.oval(-14.593,P+4.008,z-w*.5+.25+i/3,.043,.057,.057,milk,6);
    B(-15.602,.014,z,.054,1.038,w-.81,snack?blue:velvet);
    for(let i=-1;i<=1;i++)B(-15.566,.46+i*.32,z,.044,.036,w-.82,i?brass:pearl);
    for(const j of snack?[-2.4,-.9,2.4]:[-3.82,0,3.82]){
      B(-15.84,1.11,z+j,.23,.31,.49,navy);
      S(-15.715,1.14,z+j,.413,.223,snack?'套餐':'取票',teal,pearl,half);
    }
    if(snack)for(let j=0;j<6;j++){
      const z1=z-2.8+j*.305;
      f.turn(-15.91,P+1.128,z1,[[.13,0,velvet],[.147,.235,velvet],[.154,.26,pearl],[.159,.314,velvet],[0,.311,pearl]],10);
      for(let k=0;k<11;k++)f.oval(-15.91+Math.cos(k*5.35)*.092,P+1.466+(k%3)*.043,z1+Math.sin(k*5.35)*.092,.056,.051,.063,k%3?'#fbd683':pearl,5);
    }
  }
  // 售票角和灯光墙。立面用独立灯带和分格，不遮挡原片名屏与入场检票口。
  for(let j=0;j<15;j++){
    const x=-16.6+1.26*j;
    B(x,.06,-45.936,1.246,5.017,.208,j%4?navy:blue);
    B(x,0,-46.09,.022,5.05,.047,j%3===0?LIT:teal);
  }
  S(-7.15,2.21,-46.106,10.4,1.124,'万 达 影 城',navy,pearl,Math.PI,'WANDA   CINEMAS   /   SM XIAMEN');
  for(const x of [-9,-2])for(const z of [-61.8,-66.8]){
    for(let j=-1;j<=1;j++){
      B(x+.751*j,.43,z,.715,.17,.81,j?blue:teal);
      B(x+.751*j,.42,z-.347,.727,.615,.16,j?blue:teal);
      B(x+.751*j,.83,z-.24,.44,.041,.07,LIT);
    }
    for(const d of [-1,1])B(x+d*1.127,.39,z,.14,.33,.75,navy);
  }
  for(let j=0;j<3;j++){
    const x=-8+j*5.04;
    B(x,2.98,-70.81,5.22,.62,.36,plum);
    S(x,3.01,-70.611,4.994,.52,['卡通尼乐园','潮玩街机','赛车体验'][j],plum,j===1?'#ffaec4':cyan,0);
    for(const i of [-1,1])f.tube(x+1.98*i,P+3.58,-70.82,.02,1.5,teal,6);
  }
  for(let j=0;j<7;j++)for(let i=0;i<2;i++){
    const x=-14+j*3.3,z=-78-i*14,h=3.23;
    hoop(f,x,P+h,z,1.41,j%2?'#fa87c6':'#8bd5ed',.065,12);
    f.tube(x+1.4,P+h,z,.027,.57,teal,4);
  }
  const crowd=[];
  for(let i=0;i<7;i++)crowd.push({x:-14+(i%3)*1.31,y:P+.022,z:-49.22-2.2*i,ry:-half,v:i+5});
  // 篮球机、街机和娃娃机，沿用原机位和互动区。
  for(let j=0;j<10;j++){
    const x=-16.8,z=-77.4-j*2.2,cage=j%2?'#3dcae2':'#ff8d52';
    for(const dz of [-.92,.92]){
      B(x,1.03,z+dz,1.57,.051,.043,plum);
      B(x-.06,1.32,z+dz,1.53,.044,.046,cage);
      B(x+.742,1.02,z+dz,.037,1.74,.041,cyan);
      for(let i=0;i<9;i++)B(x-.51+i*.142,1.32,z+dz,.016,1.42,.016,'#73809d');
      f.beam(x+.742,P+2.74,z+dz,x-.33,P+3.09,z+dz,.041,cage,5);
    }
    B(x-.405,1.774,z,.054,.607,1.05,'#d6e9fa');
    B(x-.362,1.875,z,.022,.377,.608,velvet);
    B(x-.347,1.896,z,.022,.3,.534,'#feb975');
    S(x-.33,2.44,z,1.387,.408,String(78+j*3)+'    /    60',plum,'#ffab36',half);
    hoop(f,x-.29,P+2.124,z,.223,'#ff8451',.029,12);
    for(let i=0;i<8;i++){
      const a=i*TAU/8,b=a+.32;
      f.beam(x-.29+.2*Math.cos(a),P+2.1,z+.2*Math.sin(a),x-.29+.156*Math.cos(b),P+1.79,z+.156*Math.sin(b),.013,'#f2f3f9',4);
    }
    B(x+.821,.12,z,.092,.741,1.81,plum);
    S(x+.878,.3,z,1.39,.35,'BASKETBALL',navy,cage,half);
    for(let h=-1;h<=1;h+=2)f.oval(x+.39,P+1.18,z+.396*h,.16,.16,.16,'#e9742a',7);
  }
  for(let j=0;j<7;j++){
    const x=j*1.5-15.5,z=-74.6;
    for(let t of [-1,1])B(x+t*.549,.9,z-.49,.047,1.15,.038,t<0?'#ffbeeb':cyan);
    B(x,.71,z-.59,1.072,.139,.258,'#eceaff');
    S(x,.24,z-.565,.932,.328,'LUCKY','#7458b6',milk,Math.PI);
    for(const t of [-1,1])f.oval(x+t*.21,P+.884,z-.646,.066,.063,.066,t<0?'#f16782':teal,6);
    f.tube(x,P+1.549,z,.018,.44,'#495f79',6);
    for(const dir of [-1,1])f.beam(x,P+1.56,z,x+dir*.104,P+1.331,z,.021,slate,5);
  }
  for(let j=0;j<6;j++){
    const x=-15.5+j*1.6,z=-101.3;
    B(x,.881,z+.487,.944,.15,.38,teal);
    for(const t of [-1,1])f.oval(x+.232*t,P+1.034,z+.547,.052,.049,.05,'#ff977d',6);
    B(x,1.66,z+.48,1.025,.271,.18,navy);
    S(x,1.713,z+.581,.96,.17,'PLAY '+(j+1),navy,cyan,0);
  }
  for(let j=0;j<8;j++)for(let i=0;i<5;i++)B(-13.45+j*2.8,.019,-78.4-i*4.36,1.8,.009,.067,j%2?teal:violet);
  for(let i=0;i<5;i++)crowd.push({x:-12.3+i*3.73,z:-78-i*3.76,ry:i%2?1.15:-1.17,y:P+.012,v:i+15});
  makeFolk(T).crowd(f.root,crowd);
  return [root,f.flush()];
}
export function threeGems(ctx,inner,base,LV,Y0,toL,DEC){
  const T=ctx.THREE,e=rubyWindow(T,inner,base),yellow=topaz(T,inner,base,LV,DEC);
  const [sea,film]=sapphire(T,inner,base,LV,DEC);
  return {
    block(x,z,h){
      if(e.block(x,z,h))return true;
      if(h<2.8&&h>-.6&&z< -45.64&&z> -47.39&&(x<1.1||x>7.54)&&x<37.87&&x>-16.4)return true;
      if(h>-.5&&h<2.51&&Math.abs(Math.hypot(x,z)-10.66)<1.72&&(Math.hypot(x+8.1,z-6.9)<1.02||Math.hypot(x-9.17,z+5.85)<1.02))return true;
      return false;
    },update(){
      const c=ctx.camera.position,[x,z]=toL(c.x,c.z),h=c.y-Y0;
      e.root.visible=x>-86&&x<97&&z>=-87&&z<132;
      yellow.visible=x>-48&&x<48&&z>-51&&z<51&&h<35;
      const near=x>-41&&x<70&&z<-30&&z>-119;
      sea.visible=near&&h<11;film.visible=near&&h>8;
    }
  };
}

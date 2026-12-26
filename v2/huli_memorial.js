// 兴隆路 23 号。按湖里区公开旧照复建临街外观，院落尺度按原有街坊收放。
// https://www.thepaper.cn/newsDetail_forward_8872140
import {streetscape,bench,bollard} from './foreshore.js?v=1012';
import {palm} from './native_grove.js?v=1012';

const cream='#f6f2df',slate='#365565',zinc='#adbab9',base='#c6bfad',green='#527241';
const half=Math.PI/2,sides=[-1,1];

export function huliMemorial(ctx){
  return streetscape(ctx,{id:'hulimemory',title:'兴隆路 · 特区旧址与鹭江号',at:[240,-7592,0],radius:64,horizon:2700,labels:8,build(k){
    const {q,fine,world,land,floors}=k,y=land(0,17)+.09;
    q.at(0,y,0);fine.at(0,y,0);
    q.box(0,-.24,-2.6,76,.48,60.8,'#cbb797',.141);
    floors.push((u,v)=>Math.abs(u)<=38&&v>=-33&&v<=27.8?y+.012:null);
    building(k,y);
    gardenWall(k,y);
    ship(k,y);
    const path=pts=>pts.map(([u,v])=>[...world(u,v),y+.012]);
    ctx.streetRhythm?.promenade(36,path([[.4,26],[.4,12],[-20.8,12],[-20.8,-15]]),.49,6,7,18);
  }});
}

function building({q,fine,stop,sign},y){
  // 办公楼的挑廊、女儿墙和抹灰竖肋。每层窗的分格与扶手相互错开。
  function wing(x,z,w,d,front,count){
    q.box(x,10.63,z,w,21.5,d,'#e5dfc9',.156);
    q.box(x,21.41,z,w+.56,.35,d+.55,cream,.21);
    q.box(x,21.66,z,w-.47,.18,d-.47,'#959e99',.104);
    stop(x,z,w,d);
    for(let j=0;j<6;j++){
      const h=3.5*j;
      q.box(x,h+.09,front+.71,w+.22,.24,1.62,base,.129);
      q.box(x,h+.48,front+1.51,w+.23,.93,.16,cream,.247);
      fine.box(x,h+1.04,front+1.51,w+.23,.063,.064,slate,.163);
      for(let i=0;i<count;i++){
        const a=w/count,xx=x+(i+.5)*a-w*.5,open=(i*7+j*2)%5;
        for(const s of sides){
          const lit=open===0||open===2&&s>0;
          q.panel(xx+s*a*.205,h+1.81,front+.022,a*.394,2.28,s<0?'#7397ab':'#87b1be',lit?'#fbb466':.091);
          fine.panel(xx+s*a*.205,h+2.63,front+.036,a*.394,.36,'#496573',lit?'#ac6847':.085);
        }
        fine.box(xx,h+2.421,front+.05,a*.83,.06,.08,zinc,.12);
        fine.box(xx,h+1.69,front+.05,.05,2.52,.08,zinc,.12);
        if(i%2===0)q.box(xx-a*.462,h+1.75,front+.7,.21,3.54,1.55,cream,.16);
        fine.box(xx-a*.45,h+.935,front+1.51,.055,.24,.063,slate,.15);
        q.panel(xx,h+1.74,z-d*.5-.04,a*.75,1.96,'#607f92',open===1?'#ffcd90':.078,Math.PI);
      }
      for(const s of sides)for(let i=0;i<3;i++){
        const zz=z+(i-1)*d/4;
        q.panel(x+s*(w*.5+.02),h+1.89,zz,d*.173,1.95,'#668497',(i+j*3)%4===2?'#c79970':.093,s*half);
        fine.box(x+s*(w*.5+.04),h+1.89,zz,.12,2,.064,zinc,.12);
      }
    }
    q.box(x,21.18,front+.91,w+.46,.33,2.23,cream,.19);
    stop(x,front+.84,w,1.6);
  }
  wing(1,-19,34,14,-12,10);
  wing(21,-8.35,14,18.7,1,4);
  q.box(11.13,11.95,-3.5,5.82,24.1,13.2,'#a6a565',.168);stop(11.13,-3.5,5.82,13.2);
  q.box(11.13,24, -3.5,5.94,.22,13.49,cream,.19);
  for(const s of sides){
    q.box(11.13+s*.78,12.07,3.221,.41,24,.31,'#838b50',.13);
    q.box(11.13+s*2.83,12.07,3.221,.17,24,.32,'#887d55',.12);
  }
  q.box(11.13,21.81,3.32,1.17,.93,.44,cream,.31);
  for(let i=0;i<5;i++)fine.box(11.13,21.6+i*.112,3.56,.86,.04,.051,zinc,.15);
  for(let j=0;j<6;j++){
    for(let i=0;i<2;i++){
      const xx=11.13-(i?2.08:-2.08);
      fine.panel(xx,1.671+3.5*j,3.113,1.42,.704,'#989952',.138);
      for(let m=0;m<4;m++)fine.panel(xx,1.367+m*.181+3.5*j,3.133,1.37,.061,'#c1bf91',.145);
    }
    fine.panel(11.13,.22+3.5*j,3.105,5.78,.038,'#827249',.147);
  }
  q.box(20.84,22.21,-12.36,6.494,1.45,7.46,cream,.123);
  q.box(20.84,22.987,-12.36,6.826,.19,7.85,base,.147);
  for(let i=0;i<3;i++){
    const x=20.84+(i-1)*1.881;
    q.box(x,21.98,-4.72,1.323,1.06,1.51,cream,.181);
    q.pole(x,22.57,-4.72,.55,.126,slate,.134,10);
  }
  q.box(1.44,21.991,-21.22,9.253,1.186,5.71,base,.153);
  q.box(1.44,22.663,-21.22,9.61,.267,6.12,cream,.145);
  for(const s of sides)for(let j=0;j<4;j++){
    const x=1.46+s*(6.36+j*1.573);
    q.box(x,21.973,-15.271,1.396,.77,1.013,zinc,.115);
    q.box(x,22.372,-15.271,.914,.063,.898,slate,.11);
  }
  // 门厅的长悬挑与金色题字。只做外景，廊下可以走至玻璃门。
  q.box(-11.26,3.84,-4.28,12.96,7.9,17.08,cream,.226);stop(-11.26,-4.28,12.96,17.08);
  q.box(-11.26,5.3,5.18,13.45,5.04,2.28,'#fff7e5',.27);
  q.box(-11.26,2.76,5.18,13.42,.12,2.31,base,.19);
  q.box(1.55,3.04,-6,13.27,6.25,12.5,cream,.17);stop(1.55,-6,13.27,12.5);
  q.box(1.7,3.86,2.94,13.43,.88,5.67,'#ecdfc2',.25);
  q.box(1.7,3.35,2.91,13.5,.158,5.65,base,.21);
  for(let i=0;i<7;i++){
    const x=1.7+(i-3)*1.75;
    q.box(x,1.578,.338,1.715,3.153,.19,slate,i===3?'#d19456':'#614835');
    fine.panel(x,1.677,.439,1.642,2.27,i%2?'#456777':'#537e89',i>1&&i<5?'#dfa064':'#784f34');
    fine.box(x,1.342,.462,1.76,.099,.036,'#e3cfaa',.26);
    q.pole(x,3.245,4.77,.18,.065,'#fff8ce',1.3);
    if(i===0||i===6){q.pole(x,1.69,4.47,.349,3.51,cream,.32,14);stop(x,4.47,.65);}
  }
  stop(1.7,.369,12.3,.165);
  for(const s of sides){
    fine.pole(1.7+.154*s,1.306,.55,.033,.742,'#c39960',.32,8);
    for(let j=0;j<3;j++)fine.box(1.7,4.682+j*.209,4.337,11.86,.045,.044,zinc,.193);
    for(let i=0;i<5;i++)fine.box(1.7+(i+.5)*1.245*s,4.703,4.337,.037,.893,.047,slate,.136);
  }
  q.box(-11.35,.332,4.293,12.69,.676,.241,base,.133);
  for(const x of [-15.4,-12.93,-10.46,-7.99]){
    fine.panel(x,1.645,4.28,.025,2.37,base,.141);
    fine.box(x,2.71,5.29,.247,.037,.213,'#ffe7b1',1.12);
  }
  q.box(-17.789,.327,-4.46,.165,.697,18.065,base,.172);
  for(let j=0;j<4;j++){
    const z=2.87-j*4.28;
    fine.panel(-17.774,4.21,z,3.56,3.76,'#e7e3d0',.224,-half);
    fine.box(-17.856,4.21,z,.182,.074,3.555,base,.156);
    fine.box(-17.84,6.313,z,.39,.1,3.775,cream,.24);
  }
  sign(-10.98,y+5.53,6.354,10.96,2.25,'厦门经济特区纪念馆','',null,'#9b6c38',0,(g,w,h)=>{
    g.fillStyle='#80562e';g.font='bold 56px KaiTi,serif';g.textAlign='center';g.fillText('厦门经济特区纪念馆',w*.5,67,w*.959);
    g.font='bold 19px Georgia';g.fillText('XIAMEN SPECIAL ECONOMIC ZONE MEMORIAL',w*.5,99,w*.91);
  });
  sign(1.7,y+2.86,.51,4.74,.52,'兴隆路 23 号','','#2d4958','#fff7d0',0);
}

function gardenWall(k,y){
  const {q,fine,stop,sign}=k;
  q.box(0,-.031,16.55,18,.099,22.32,'#c0795a',.184);
  for(let i=0;i<18;i++)fine.panel(0,.021,6.23+1.243*i,17.97,i%4?.024:.084,i%4?'#995942':'#efbf94',.135,0,-half);
  for(let i=-7;i<=7;i++)fine.panel(i*1.13,.023,16.55,i%5?.024:.072,22.31,i%5?'#a8674c':'#f2bf96',.14,0,-half);
  for(const s of sides){
    q.box(s*37.55,1,-2.65,.38,2.2,60.27,cream,.16);
    stop(s*37.55,-2.65,.4,60.27);
    q.box(s*28.57,1,24.85,18.19,2.12,.34,cream,.18);
    stop(s*28.57,24.85,18.19,.34);
    // 围墙由入口向两侧退低，常绿灌木在路沿内侧接成整片。
    for(let i=0;i<=16;i++){
      const t=i/16,x=s*(5.88+13.61*t),z=21.78+3.08*t*(2-t),h=2.075+(s>0?2.95:1.28)*(1-t)**2;
      const edge=a=>{
        const m=Math.max(0,Math.min(1,a));
        return [s*(5.88+13.61*a),2.075+(s>0?2.95:1.28)*(1-m)**2,21.78+3.08*m*(2-m)];
      };
      const A=edge(t-.03125),B=edge(t+.03125),point=([x,h,z],d,H=h)=>[x,H,z+d];
      for(const d of [-.255,.255]){
        q.face([point(A,d,-.12),point(A,d),point(B,d),point(B,d,-.12)],cream,.216);
        if(i===0||i===16){
          const P=i===0?A:B;
          if(d>0)q.face([point(P,-d,-.12),point(P,d,-.12),point(P,d),point(P,-d)],cream,.202);
        }
      }
      q.face([point(A,-.26),point(A,.26),point(B,.26),point(B,-.26)],'#ddd9ce',.19);
      q.beam(A,B,.585,'#ebe7d9',.197,.112);
      stop(x,z,1.01,.54);
      q.box(x,.128,z+1.07,.99,.24,1.84,base,.17,-s*.43*(1-t));
      q.orb(x,.624,z+1.01,.812,.635,.85,i%2?'#42773d':green,.119,1,i);
      stop(x,z+1.02,.98,1.53);
      if(i>2&&i<15)for(let j=0;j<(i*11)%6+2;j++){
        fine.orb(x+.12*Math.sin(i+j),h-.13-j*.211,z+.34,.581-j*.052,.318,.263,['#486d32','#3b7751','#75a54c'][j%3],.107,0,j);
        const a=x+.166*Math.sin(i+j*4);
        for(const m of [-1,1])fine.orb(a+.179*m,h-.16-j*.241,z+.602,.171,.12,.063,m>0?'#719c4d':'#246241',.11,0,.13*i,0,m*.611);
      }
    }
    for(let j=0;j<5;j++){
      const x=s*(j>1?34:14.3+j*9.6),z=[14.14,18,8.9,-3.9,-16.8][j];
      palm(q,x,0,z,[12.6,10.3,11.9,14.7,10.3][j],s*j*.319,j>2);stop(x,z,.653);
      q.box(x,.158,z,2.43,.33,2.05,base,.171);
      for(let i=0;i<7;i++)q.orb(x+Math.sin(i*6.28/7)*.69,.36,z+.619*Math.cos(i*6.28/7),.53,.387,.43,i%2?'#77a949':green,.12,0,i);
      stop(x,z,2.22,1.94);
    }
    for(let i=0;i<3;i++)bollard(k,s*5.17,0,9.29+i*7.87);
  }
  q.box(0,1,-32.62,75.2,2.18,.414,cream,.13);stop(0,-32.62,75.2,.41);
  sign(5.86,y+2.02,22.098,.875,.589,'23','','#822822','#fff7d0',0);
  for(let i=0;i<14;i++){
    const z=-20.3+i*2.12;
    fine.panel(-26.48,.007,z,18.27,.027,'#a0917f',.108,0,-half);
  }
  for(const x of [-35.6,-33.5,-31.4,-21.7,-19.6])fine.panel(x,.008,-6.36,.025,28.69,'#a18e78',.112,0,-half);
  bench(k,16,0,9.25);
  bench(k,24.1,0,9.25);
  stop(-4.31,22.21,2.28,.54);
  for(let i=0;i<9;i++){
    const x=-5.29+i*.234;
    for(const s of sides){
      fine.box(x,.997,22.21+s*.211,.061,1.6,.055,slate,.188);
      fine.beam([x,.28,22.21+s*.221],[x+.206,1.644,22.21+s*.221],.044,zinc,.131);
    }
    fine.box(x,1.791,22.21,.061,.062,.552,slate,.165);
    if(i%2===0)q.pole(x,.184,22.49,.132,.142,'#3f3432',.146,9,.132,half);
  }
  q.box(-3.196,.861,22.2,.238,1.49,.615,'#773f30',.198);
}

// 固定在基座上的展船。截面由船尾排至艏柱，各层单独收束，便于近看水线。
function ship({q,fine,stop,sign},y){
  const X=-26.4,red='#a82e28',rust='#913920',gold='#e0a041',teal='#233c4b',white='#fffae9';
  q.at(X,y,0);fine.at(X,y,0);
  q.box(0,.126,-8,6.3,.312,22.55,'#b69779',.17);
  stop(X,-8,6.34,22.55);stop(X,4.24,2.15,1.99);
  for(const z of [-17,-11,-5,1.4]){
    q.box(0,.51,z,5.93,.478,.36,rust,.17);
    for(const s of sides){
      q.beam([s*2.37,.644,z],[s*(z>0?1.15:1.7),2.39,z],.22,rust,.165,.24);
      fine.beam([s*1.02,.514,z],[s*1.7,1.42,z],.12,'#a14d2e',.174);
    }
  }
  for(const s of sides)q.box(s*2.48,.417,-8,.26,.376,21.69,rust,.15);
  const stations=[[-19.36,2.325,0],[-17,2.896,0],[-11,3,0],[-5,3,0],[-2.1,2.95,.058],[.1,2.75,.24],[1.91,2.13,.47],[3.62,1.18,.78],[5,0,1.14]];
  for(const s of sides){
    let prev;
    for(const [z,w,r] of stations){
      const points=[[0,.856,.79],[.55,1.18,.76],[.913,2.128,.91],[.996,4.101,1],[1,4.295,1],[1,4.785,1]].map(([a,h,m])=>[s*a*w,h+r*m,z+r*(h-4.78)*.221]);
      if(prev){
        for(let i=0;i<5;i++)q.face([prev[i],prev[i+1],points[i+1],points[i]],[red,'#c63b2b',white,gold,white][i],[.13,.18,.263,.227,.29][i]);
        const rail=([x,h,v],dy)=>[x,h+dy,v];
        const A=prev[5],B=points[5];
        q.face([A,B,[0,B[1],B[2]],[0,A[1],A[2]]],'#cdc3a9',.171);
        for(const h of [.38,.763])fine.beam(rail(A,h),rail(B,h),.044,zinc,.29);
        const m=Math.ceil((B[2]-A[2])/1.7);
        for(let i=0;i<m;i++){
          const p=A.map((v,j)=>v+i*(B[j]-v)/m);
          fine.beam(p,rail(p,.777),.039,zinc,.266);
        }
      }else q.face([...points,[0,4.785,z]],cream,.178);
      prev=points;
    }
    // 斜艏题字，随侧板朝向。采用手写体与浅米底。
    sign(X+s*1.814,y+3.989,2.95,1.681,.818,'鹭江','',null,'#b02223',s*1.061,(g,w,h)=>{
      g.textAlign='center';g.fillStyle='#ae2b1b';g.font='italic bold 115px KaiTi,serif';g.fillText('鹭 江',w*.5,h*.816);
    });
    for(const z of [-16.31,-12.79,-7.06,-3.16]){
      fine.beam([s*2.975,5.518,z],[s*3.149,4.283,z],.038,'#bd985d',.193);
      for(let i=0;i<12;i++){
        const p=a=>[s*3.072,4.029+Math.cos(a*Math.PI/6)*.449,z+.433*Math.sin(a*Math.PI/6)];
        fine.beam(p(i),p(i+1),.212,'#1e2730',.12);
      }
    }
    if(s>0)fine.beam([0,.929,4.197],[0,5.914,5],.055,'#744338',.213);
    for(let j=0;j<5;j++)fine.box(.084*s,1.613+j*.248,4.336+j*.042,.112,.047,.063,'#522020',.15);
    fine.box(s*2.413,4.841,1.175,.073,.149,.553,teal,.129,s*.446);
    q.pole(s*2.686,4.735,-.45,.14,.167,teal,.12,12,.14,0,half);
  }
  q.pole(0,6.65,4.967,.045,1.83,zinc,.21);
  q.face([[0,7.487,4.963],[1.097,7.15,4.71],[.028,6.929,4.937]],'#da241e',.315);
  function cabin(x,z,w,d,h,H,count){
    q.box(x,h+H*.5,z,w,H,d,white,.247);
    q.box(x,h+H+.13,z,w+.67,.237,d+.81,white,.285);
    q.box(x,h+H+.232,z,w+.691,.054,d+.84,gold,.258);
    for(const s of sides){
      for(let i=0;i<count;i++){
        const a=(d-.587)/count,zz=z+(i+.5-count*.5)*a,X=x+s*(w*.5+.021);
        q.panel(X,h+H*.561,zz,a-.13,H*.597,teal,.124,s*half);
        fine.panel(X+s*.012,h+H*.637,zz,a-.206,H*.397,i%2?'#638798':'#406379',i%3===2?'#c79b51':.18,s*half);
      }
      for(let j=-1;j<=1;j++){
        q.box(x+j*w*.29,h+H*.576,z+s*(d*.5+.096),w*.263,H*.579,.12,teal,.155,0,-s*.15);
        fine.box(x+j*w*.29,h+H*.623,z+s*(d*.5+.139),w*.227,H*.448,.074,'#597b8a',j===0?'#d6a36e':.21,0,-s*.15);
      }
    }
  }
  cabin(0,-9.82,4.67,16,4.735,2.33,9);
  cabin(0,-5.29,4.21,5.785,7.255,1.948,4);
  for(const s of sides){
    for(let i=0;i<7;i++)fine.pole(s*2.103,7.76,-9-i*1.4,.028,.908,zinc,.25,6);
    for(const h of [7.733,8.185])fine.box(s*2.098,h,-13.265,.039,.043,9.13,zinc,.235);
    q.pole(s*1.687,9.618,-6.774,.142,.321,teal,.14);
    q.pole(s*1.687,9.827,-6.774,.114,.195,s>0?'#309773':'#cc4430',.79);
  }
  q.pole(0,10.87,-5.54,.091,2.815,cream,.237,10,.048);
  q.box(0,11.405,-5.54,2.14,.122,.127,cream,.249);
  q.box(0,12.221,-5.54,1.277,.266,.307,cream,.267);
  for(const s of sides)fine.beam([s*1.424,9.427,-4.871],[0,11.359,-5.544],.036,zinc,.219);
  // 侧舷检修廊与梯架。廊底留够行人通过的净高。
  q.box(5.85,4.555,-14.17,6.28,.376,2.7,rust,.216);
  for(const s of sides){
    const z=-14.17+s*1.27;
    q.box(7.68,2.37,z,.197,4.51,.171,rust,.197);stop(X+7.68,z,.18);
    for(let i=0;i<7;i++)fine.box(3.07+i*.949,5.155,z,.061,1.165,.055,zinc,.21);
    for(let i=0;i<2;i++)fine.box(5.8,5.251+i*.49,z,5.85,.052,.055,zinc,.23);
    fine.beam([7.66,3.24,z],[5.92,4.443,z],.147,rust,.16);
  }
  q.box(0,.847,4.23,2.06,1.02,.142,teal,.234);
  sign(X,y+.852,4.318,1.94,.83,'鹭江号','LUJIANG','#234454','#ffe4ab',0);
}

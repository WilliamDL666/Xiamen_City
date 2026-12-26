// 酒店各自的门厅结构、窗边画屏和套房家具。原地标的外墙不可透景处用内嵌壁画。
const pi=Math.PI, tau=2*pi, ivory='#fff2d4',gold='#e7ae58',bright='#fff0ad',jade='#36695a',bronze='#9a562e',steel='#95c6de';
export function hotelStyle(k,th,id,suite,H,block){
  const {box:b,beam:bar,oval:o,tube:t,turn,panel}=k,{wood,dark,wall,accent,pale}=th;
  const sky=id==='westin',old=id==='lujianghotel',garden=id==='sheraton',books=id==='panji';
  const paving=sky?['#cadde3','#e4eff7','#c3d8e3']:old?['#cf9878','#d9a58b','#ffe3be']:garden?['#e8cfad','#ecd7b6','#cfb090']:['#e4d5b9','#c1a885','#f5e5cd'];
  const floor=(i,j)=>suite?(sky?['#8e9da9','#b5bfc5']:old?['#955237','#90452e']:garden?['#c49157','#d5ad75']:['#864738','#995637'])[(j+i*2)%2]:paving[sky?(i+j)%2:old?(j%3===0||i===2||i===9?0:2):garden?(i*19+j*5)%3:(i+j)%2?1:2];
  function arch(x,y,z,r,h,w,col,a=0,e=pi){
    const v=(f,d)=>[x+(r+d)*Math.cos(f),y+(h+d)*Math.sin(f),z];
    for(let i=0;i<24;i++){
      const u=a+(e-a)*i/24,q=u+(e-a)/24;
      panel([v(u,-w),v(q,-w),v(q,0),v(u,0)],col,.88+.17*Math.sin(u));
    }
  }
  function halo(x,y,z,r,w,col,j=1){
    const v=(a,R,Y)=>[x+Math.cos(a)*R,Y,z+Math.sin(a)*R*j];
    for(let i=0;i<32;i++){
      const a=tau*i/32,e=a+tau/32;
      panel([v(a,r-w,y),v(e,r-w,y),v(e,r,y),v(a,r,y)],col,1.14);
      panel([v(a,r,y),v(e,r,y),v(e,r,y+w*.56),v(a,r,y+w*.56)],col,.65+.28*Math.cos(a));
    }
  }
  function palm(x,z,s){
    const leaves=['#33634a','#4d8554','#5a9d66','#398167','#76aa5d'];
    turn(x,.043,z,[[.36,0,dark],[.58,.53,wood],[.56,.68,gold],[.56,.72,ivory],[.52,.72,wood],[0,.72,dark]],16);
    for(let i=0;i<10;i++)t(x+.09*Math.sin(i*.45),.74+i*.19*s,z,.11+.014*Math.sin(i),.21*s,i%2?bronze:wood,8);
    for(let n=0;n<17;n++){
      const a=n*2.4,dx=Math.sin(a),dz=Math.cos(a),r=(1.07+.22*(n%4))*s;
      const point=(u,v)=>[x-.08+dx*u*r-dz*v,.71+1.86*s+.66*Math.sin(pi*.93*u)+(.43*(n%3)-.52)*u-.16*Math.abs(v),z+dz*u*r+dx*v];
      for(let j=0;j<7;j++)for(const d of [-1,1]){
        const p=j/7,q=(j+1)/7;
        panel([point(p,0),point(q,0),point(q,.24*d*Math.sin(q*pi)),point(p,.18*d*Math.sin(p*pi))],leaves[(n+j%2+(d===1?1:0))%5]);
      }
    }
    block(x,z,1.14,1.14);
  }
  function lantern(x,y,z,r){
    t(x,y,z,.013,H-y,dark,5);
    turn(x,y,z,[[0,-r,gold],[.54*r,-r,gold],[.62*r,-r*.86,dark],[.92*r,-.63*r,'#af2319'],[r,0,'#ff612d'],[.92*r,.63*r,'#ffaf51'],[.62*r,.84*r,dark],[.57*r,r,gold],[0,r,gold]],10);
    for(let n=0;n<10;n++){
      const u=Math.cos(tau*n/10),v=Math.sin(tau*n/10);
      bar(x+u*r*.94,y-r*.61,z+v*r*.94,x+u*r*.94,y+r*.61,z+v*r*.94,.014,'#ffbc65',4);
    }
    t(x,y-r*1.79,z,.049,.78*r,accent,8);t(x,y-r*1.24,z,.068,.12*r,gold,8);
  }
  function basket(x,y,z,r){
    t(x,y,z,.012,H-y,bronze,6);o(x,y,z,r*.72,r*.77,r*.72,bright,12);
    for(let j=0;j<13;j++){
      const a=tau*j/13,u=r*Math.cos(a),v=r*Math.sin(a);
      bar(x+u*.38,y+r*.84,z+v*.38,x+u,y,z+v,.021,bronze,5);
      bar(x+u,y,z+v,x+u*.76,y-r*.58,z+v*.76,.02,gold,5);
    }
    for(let j=0;j<3;j++)halo(x,y-r*.28*j,z,r*(1-j*.11),.034,j===1?bronze:gold);
  }
  function library(x,z,w,rows,y=0){
    const N=Math.floor(w/.125);
    b(x,y,z,w,rows*.48,.28,dark);
    for(let i=0;i<rows;i++){
      const Y=y+i*.48;
      b(x,Y,z+.11,w+.08,.058,.43,wood);
      for(let j=0;j<N;j++){
        const u=x+(j+.5-N*.5)*w/N;
        if(j%10===0){b(u,Y,z+.16,.05,.49,.38,gold);continue;}
        const v=(i*11+j*7+i*j)%29,h=.247+.03*(v%5);
        b(u,Y+.06,z+.18,.109,h,.26,[jade,'#97512e','#bf8561','#383c67','#a74442','#eed5a1'][v%6]);
        if(v%3)b(u,Y+.097,z+.313,.095,.025,.01,gold);
      }
    }
    b(x,y+rows*.48,z+.11,w+.17,.11,.47,bronze);
  }
  function lamp(x,z){
    t(x,.071,z,.27,.07,dark,12);
    if(sky){
      bar(x,.12,z,x+.33,1.91,z,.047,steel);bar(x+.33,1.91,z,x-.38,1.72,z,.071,'#b7fafb');
      t(x-.38,1.21,z,.044,.54,ivory);
    }else if(books){
      t(x,.14,z,.05,1.61,gold);
      for(let i=0;i<6;i++)t(x,1.55+i*.08,z,.39-.028*i,.079,i%2?'#f4b46a':ivory,12);
    }else if(garden){
      for(let i=-1;i<=1;i++)bar(x+i*.21,.14,z,x,1.83,z,.033,wood);
      basket(x,1.64,z,.38);
    }else{
      t(x,.14,z,.064,1.74,dark);
      b(x,1.05,z,.39,.78,.39,bright);
      for(const d of [-1,1])for(const q of [-1,1])b(x+.19*d,1.05,z+.19*q,.039,.8,.039,wood);
      for(const y of [1.03,1.83])b(x,y,z,.53,.078,.53,dark);
    }
    block(x,z,.55,.55);
  }
  function skyRibbon(x,z,width,span,y,n){
    for(let i=0;i<n;i++){
      const u=x+(i/(n-1)-.5)*width,h=y+.48*Math.sin(i*.36);
      b(u,h,z,.14,H-h,span,i%3?'#c7e2ea':'#a2bacb');
      b(u,h-.036,z,.145,.047,span,i%4?'#f1f8ff':'#9ef0ff');
    }
  }
  function soffit(){
    if(sky){
      skyRibbon(suite?5.66:0,suite?-11.49:-7.41,suite?6.6:11.33,suite?6.23:13.81,H-.63,suite?24:39);
      for(const [x,z,r,y] of (suite?[[5.39,-11.22,1.76,2.96],[6.32,-10.01,1.04,2.88]]:[[-1.68,-6.2,2.04,3.87],[1.06,-7.42,2.13,3.44],[.16,-9.29,1.62,3.12]])){
        halo(x,y,z,r,.111,'#c6f9ff',.72);
        for(const d of [-1,1])t(x+d*(r-.05),y,z,.012,H-y,steel,4);
      }
    }else if(old){
      for(let i=-4;i<=4;i++)b(i*2,H-.23,-7.46,.14,.27,14.91,dark);
      for(let q=0;q<7;q++){
        const z=-1-q*2.04;
        b(0,H-.25,z,18.91,.24,.19,wood);
        b(0,H-.29,z,18.92,.04,.195,gold);
        if(!suite||q<3)for(const d of [-1,1])lantern(d*(suite?3.26:2.16),H-.96,z,suite?.2:.34);
      }
      if(!suite)for(const z of [-6.95,-9.46]){
        arch(0,1.14,z,3.25,3.72,.29,dark,-.29,pi+.29);
        arch(0,1.14,z+.016,3.03,3.51,.046,gold,-.29,pi+.29);
        for(const d of [-1,1]){
          b(d*3.13,.05,z,.36,1.89,.41,dark);block(d*3.13,z,.54,.43);
          for(const y of [.13,1.51])b(d*3.13,y,z,.43,.086,.45,gold);
        }
      }
    }else if(garden){
      const cx=suite?5.65:0;
      for(const d of [-1,1])b(cx+d*2.76,H-.46,-7.45,.21,.43,14.87,wood);
      for(let i=0;i<19;i++){
        const z=-.41-i*.793;
        b(cx,H-.33,z,6.27,.18,.18,wood);
        if(i%2===0)for(const side of [-1,1])for(let j=0;j<7+(i%3);j++){
          o(cx+side*(2.65+.17*Math.sin(j*5)),H-.42-.093*j,z+.07*Math.cos(j*3),.128,.112,.17,j%2?'#5d9335':jade,5);
        }
      }
      if(!suite)for(const [x,y,z,r] of [[0,3.38,-6.44,.74],[-1.24,3.91,-7.82,.58],[1.4,3.61,-7.88,.57],[.27,3.34,-9.62,.48]])basket(x,y,z,r);
    }else{
      const cx=suite?5.67:0,cz=suite?-10.47:-6.84;
      for(let j=0;j<4;j++){
        const w=6.64-j*.43,d=(suite?6.85:11.76)-j*.6,y=H-.19-.08*j;
        for(const side of [-1,1]){
          b(cx+side*w/2,y,cz,.132,.19,d,j%2?gold:dark);
          b(cx,y,cz+side*d*.5,w,.19,.132,j%2?gold:dark);
        }
      }
      if(!suite)for(let i=0;i<5;i++){
        const y=3.98-.22*i,r=1.76-.27*i;
        halo(0,y,cz,r,.091,gold);
        for(let n=0;n<30-i*3;n++){
          const a=tau*n/(30-i*3),x=r*Math.sin(a),z=cz+r*Math.cos(a);
          t(x,y-.39,z,.046,.48,n%2?bright:ivory,6);
          if(n%5===0)t(x,y,z,.011,H-y,gold,4);
        }
      }
    }
  }
  function lobby(){
    if(old){
      b(0,.045,-6.89,4.39,.016,13.77,accent);
      for(const d of [-1,1])for(let j=0;j<19;j++){
        const z=-.38-j*.72;
        b(d*2.08,.067,z,.048,.012,.711,bright);
        b(d*1.83,.067,z,.39,.012,.39,bronze,pi/4);
        b(d*1.83,.081,z,.29,.007,.29,gold,pi/4);
        b(d*1.83,.09,z,.158,.005,.158,dark,pi/4);
      }
      for(const j of [-1,1]){
        const x=j*5.81;
        for(let i=0;i<5;i++)b(x,3.73+i*.09,-12.27-i*.39,6.59-i*.14,.13,.55,i%2?'#16544b':'#447974');
        b(x,3.46,-12.22,6.71,.22,.37,dark);
        b(x,3.62,-12.09,6.77,.046,.34,gold);
        for(let i=-3;i<=3;i++)b(x+i*.89,3.3,-12.24,.26,.16,.24,wood);
        for(const d of [-1,1]){
          t(x+d*2.93,.04,-12.21,.16,3.66,accent);
          lantern(x+d*2.45,2.96,-12.07,.29);
          block(x+d*2.93,-12.21,.37,.37);
        }
      }
      for(let n=0;n<3;n++){
        const z=-3.03-n*3.47;
        t(0,.061,z,.96,.011,bronze,24);halo(0,.075,z,.84,.042,gold);
        for(let d=0;d<8;d++)b(.42*Math.cos(pi*d/4),.08,z+.42*Math.sin(pi*d/4),.36,.008,.14,'#f5c580',-pi*d/4);
      }
    }else if(garden){
      for(const j of [-1,1]){
        palm(j*3.17,-7.66,1.22);
        palm(j*7.97,-2.31,.96);
        for(let q=0;q<7;q++){
          const x=j*(3.57+.735*q);
          b(x,.05,-14.32,.72,4.8,.27,q%2?'#285d40':'#367852');
          for(let r=0;r<9;r++)o(x+.19*Math.sin(q*r),.25+r*.522,-14.22,.38,.45,.17,['#73a153','#427943','#286747'][(q+r)%3],6);
        }
      }
      t(0,.046,-6.17,2.76,.016,'#615639',36);
      t(0,.061,-6.17,2.6,.016,'#a9c3a0',36);
      for(let i=0;i<24;i++){
        const a=tau*i/24;
        b(1.46*Math.cos(a),.079,-6.17+1.46*Math.sin(a),1.54,.009,.117,ivory,-a);
      }
      halo(0,.083,-6.17,2.43,.055,bright);halo(0,.083,-6.17,.57,.061,jade);
      for(let i=0;i<6;i++)b(0,.046,-.34-i*.58,3.77,.009,.53,wood);
    }else if(books){
      for(const side of [-1,1]){
        const x=side*3.32;
        library(x,-8.11,1.45,8,.1);
        block(x,-8.04,1.47,.57);
        for(const d of [-1,1]){
          b(x+d*.77,.06,-8.01,.11,H-.16,.54,dark);
          b(x+d*.77,.11,-7.73,.062,H-.34,.04,gold);
        }
        for(const y of [.11,3.97,4.26])b(x,y,-7.99,1.82,.14,.61,bronze);
        arch(x,4.11,-7.83,.76,.77,.16,dark);
      }
      b(0,.044,-7.11,4.21,.011,14.2,dark);
      for(let i=0;i<13;i++)for(const d of [-1,1]){
        b(d*1.8,.057,-.59-1.05*i,.085,.012,1.04,gold);
        b(d*.81,.059,-.59-1.05*i,1.81,.009,.09,bronze,d*.4);
      }
      const z=-5.56;
      t(0,.072,z,2.27,.012,bronze,32);t(0,.084,z,2.21,.006,'#623542',32);
      for(let j=0;j<16;j++){
        const u=tau*j/16,r=j%2?1.29:2.01;
        const point=(a,l)=>[l*Math.cos(a),.097,z+l*Math.sin(a)];
        panel([point(u,r),point(u+.56,.33),point(u+pi,.19),point(u-.56,.33)],j%2?'#ecb354':ivory);
      }
    }else{
      for(let j=0;j<12;j++){
        const z=-.57-1.18*j;
        b(.52*Math.sin(j*.72),.047,z,3.65,.011,1.14,j%3?'#87b7c8':'#619bb3');
        for(const d of [-1,1])b(d*2.36+.52*Math.sin(j*.72),.051,z,.17,.011,.99,'#e2f9ff');
      }
      for(const d of [-1,1])for(let i=0;i<16;i++){
        const x=d*(2.51+i*.406),z=-14.12-.17*Math.sin(i*1.32);
        b(x,.04,z,.33,4.86,.32,i%3?'#29658c':'#6196ab',i%2?.54:-.54);
        b(x,1.16+.54*Math.sin(i*.69),z+.26,.031,2.4,.046,'#b5faff');
      }
      for(const d of [-1,1]){
        const x=d*3.47,z=-7.85;
        turn(x,.06,z,[[.49,0,dark],[.54,.21,steel],[.22,.24,ivory],[.26,2.75,'#478db0'],[.91,4.2,steel],[.94,4.31,ivory]],7);
        block(x,z,.95,.95);
        for(let i=0;i<5;i++)halo(x,.32+.112*i,z,.287,.036,'#b5faff');
      }
    }
    for(const d of [-1,1])lamp(d*3.37,-3.08);
  }
  function counter(x){
    if(garden){
      for(let j=-3;j<=3;j++){
        const u=x+j*.82;
        t(u,.06,-10.91,.55,.89,j%2?wood:bronze,12,1.13);
        t(u,.93,-10.91,.57,.059,gold,12,1.12);
      }
      b(x,.995,-11.02,5.93,.122,1.47,ivory);
      for(const d of [-1,1]){
        b(x+d*2.13,.13,-10.39,1.16,.3,.39,dark);
        for(let i=0;i<6;i++)o(x+d*(1.68+.18*i),.55+(i%2)*.08,-10.41,.13,.29,.12,i%2?jade:'#83b859');
      }
    }else if(sky){
      b(x,.12,-11.07,5.91,.86,1.19,dark);
      for(let j=0;j<9;j++){
        const X=x-2.91+j*.65;
        panel([[X,.14,-10.41],[X+.64,.14,-10.41],[X+.53,.93,-10.36],[X+.14,.83,-10.36]],j%2?'#9ccfdf':ivory);
      }
      for(const y of [.09,.93])b(x,y,-11,5.96,.063,1.32,'#b5faff');
      b(x,.99,-11,6.1,.13,1.46,'#deedf1');
    }else if(old){
      b(x,.06,-11.03,5.91,.92,1.21,'#751b13');
      b(x,.99,-11,6.05,.13,1.41,wood);
      for(let j=-3;j<=3;j++){
        const u=x+j*.811;
        b(u,.16,-10.38,.737,.74,.074,bronze);
        b(u,.19,-10.34,.672,.67,.045,dark);
        arch(u,.551,-10.31,.255,.256,.038,gold,0,tau);
      }
    }else{
      b(x,.05,-11.05,5.91,.89,1.17,dark);
      for(let i=-15;i<=15;i++)b(x+i*.18,.15,-10.42,.099,.79,.08,i%3?bronze:gold);
      b(x,.96,-11,6.13,.155,1.44,ivory);
      b(x,.91,-11.04,6.01,.054,1.33,bright);
      for(let j=-5;j<=5;j++)b(x+.46*j,.25,-10.37,.33,.49,.053,wood);
    }
    b(x,.22,-10.258,2.65,.64,.088,gold);
  }
  function seat(x,z,w,side){
    if(books)return false;
    if(sky||garden){
      const n=w>2?3:1,r=w/(n*2);
      for(let i=0;i<n;i++){
        const u=x+(i-(n-1)/2)*2*r;
        t(u,.086,z,r,.19,sky?steel:wood,14,.81);
        t(u,.26,z,r+.02,.265,sky?'#b8deeb':'#f8d79a',14,.91);
        o(u,.54,z,r*.99,.142,.45,ivory,12);
        for(let q=0;q<10;q++){
          const a=(q-4.5)*.303;
          b(u+Math.sin(a)*r*.89,.33,z-Math.cos(a)*side*.48,.198,.49+.29*Math.cos(a),.12,sky?accent:wood,-side*a);
        }
        o(u,.814,z-.27*side,.298,.262,.149,sky?(i%2?steel:dark):i%2?'#9ab85d':jade,10);
      }
    }else{
      for(const d of [-1,1]){
        b(x+d*(w*.5-.11),.097,z,.172,.62,.83,dark);
        b(x+d*(w*.5-.11),.716,z,.185,.08,1.03,wood);
      }
      b(x,.31,z,w,.131,.99,wood);b(x,.453,z,w-.35,.119,.77,accent);
      for(let i=0;i<Math.ceil(w/.145);i++)b(x-w*.5+i*.145,.411,z-.44*side,.045,.66,.082,dark);
      b(x,1.068,z-.44*side,w+.22,.091,.117,wood);
      for(const d of [-1,1])o(x+d*w*.22,.76,z-.24*side,.24,.249,.148,gold);
    }
    block(x,z,w,1.09);return true;
  }
  // 侧墙实木画框、瓷片港湾图、金属窗棂和高低不同的山线。
  function bay(){
    const z=-9.11,x=9.06,L=7.39;
    const strip=(u,y,w,h,c,dx=0)=>b(x-dx,y,z+u,.043,h,w,c);
    strip(0,.29,L+.28,3.36,dark);
    strip(0,.36,L+.14,3.22,books?gold:wood,.07);
    strip(0,.46,L,3.02,sky?'#84cfed':old?'#ffcf91':garden?'#bde2d4':'#44364f',.12);
    const sun=sky?2.6:old?-1.97:.3;
    o(x-.174,2.66,z+sun,.032,.52,.52,books?gold:'#fff1b7',18);
    const hill=(u,layer)=>[x-.18-layer*.026,1.38+(.4+.27*layer)*Math.sin(u*2.93+.6*layer)+.57*Math.cos(u*.94-.61*layer)+layer*.16,z+u];
    for(let layer=0;layer<3;layer++)for(let i=0;i<30;i++){
      const a=hill(-L/2+L*i/30,layer),c=hill(-L/2+L*(i+1)/30,layer);
      a[1]=Math.max(1.45,Math.min(2.63,a[1]));c[1]=Math.max(1.45,Math.min(2.63,c[1]));
      panel([a,c,[c[0],1.34,c[2]],[a[0],1.34,a[2]]],(garden?['#82b779','#537e50','#356257']:sky?['#7dbcd7','#6288aa','#477295']:old?['#ce8354','#905941','#683f3b']:['#bd8a58','#875137','#592f30'])[layer]);
    }
    strip(0,.48,L,.89,sky?'#3d89b3':old?'#d77e4a':garden?'#58978e':'#926144',.25);
    for(let j=0;j<34;j++)strip(2.95*Math.cos(j*2.13),.52+.067*(j%12),.25+.73*(j%4)/4,.026,j%2?ivory:pale,.28);
    if(sky||books)for(let j=-12;j<=12;j++){
      const h=.29+.09*((67+j*j)%9),u=.27*j;
      strip(u,1.32,.23,h,dark,.28);
      for(let i=0;i<h/.16-1;i++)strip(u,1.39+i*.16,.16,.046,j%2?steel:bright,.33);
    }
    if(old||garden)for(const d of [-1,1]){
      const u=d*1.39;
      strip(u,1.03,.84,.1,dark,.33);strip(u,1.13,.037,.71,dark,.33);
      panel([[x-.387,1.19,z+u-.4],[x-.387,1.19,z+u-.041],[x-.387,1.81,z+u-.041],[x-.387,1.64,z+u-.16]],ivory);
    }
    for(const y of [.39,3.43])strip(0,y,L+.08,.083,gold,.411);
    const n=old?12:books?4:3;
    for(let i=0;i<=n;i++){
      const u=(i/n-.5)*L;
      strip(u,.45,.052,3.02,sky?steel:dark,.407);
      if(old)for(const d of [0,1])strip(u,d?2.93:.57,.053,.32,gold,.417);
    }
    if(old)for(const y of [.74,.99,2.93,3.15])strip(0,y,L,.046,dark,.408);
    if(books)for(let i=0;i<4;i++){
      const u=(i-1.5)*L/4;
      for(let q=0;q<16;q++){
        const point=j=>[x-.42,2.62+.773*Math.sin(j*pi/16),z+u+.92*Math.cos(j*pi/16)];
        bar(...point(q),...point(q+1),.051,gold,5);
      }
    }
    if(sky||garden)for(const d of [-1,1])for(let j=0;j<6;j++)t(x-.477,.23,z+d*(3.45-j*.114),.112,3.48,j%2?pale:ivory,8);
    block(x-.25,z,.76,L+.1);
  }
  function suiteDecor(cx){
    bay();lamp(8.16,-6.14);lamp(-3.63,-2.89);
    b(cx,.08,-14.57,6.97,3.9,.29,dark);
    const z=-14.17;
    if(old){
      // 花窗围合的架子床
      for(let j=-11;j<=11;j++)b(cx+j*.288,.24,z-.049,.063,3.53,.061,wood);
      for(let i=0;i<8;i++)b(cx,.42+.453*i,z,6.46,.061,.06,wood);
      o(cx,2.37,z+.12,1.66,1.36,.07,ivory,24);
      arch(cx,2.37,z+.21,1.72,1.42,.096,gold,0,tau);
      o(cx+.22,2.78,z+.24,.36,.36,.064,'#ea5a32',18);
      for(let j=0;j<3;j++)for(let i=0;i<6;i++){
        const X=cx-1.03+i*.409;
        o(X,2.11+j*.134,z+.29-j*.014,.41,.19+.163*Math.sin(5*i+j),.036,[dark,bronze,wood][j],8);
      }
      for(const d of [-1,1]){
        const u=cx+d*1.99;
        for(const v of [-13.15,-9.66]){
          b(u,.13,v,.122,2.99,.132,dark);
          for(const y of [.39,2.89])b(u,y,v,.168,.061,.177,gold);
        }
        b(u,2.99,-11.41,.16,.22,3.81,dark);
        b(u,2.53,-11.55,.078,.47,3.14,accent);
        for(let i=0;i<5;i++)t(u,.53,-12.65+i*.131,.097,2.55,i%2?accent:'#d34b39',8);
        lantern(cx+d*2.69,2.31,-12.81,.323);
      }
      b(cx,2.99,-9.66,4.19,.21,.19,wood);
      b(cx,3.14,-9.66,4.21,.047,.22,gold);
      for(let j=-6;j<=6;j++)b(cx+j*.297,2.81,-9.63,.21,.21,.045,gold,.786);
    }else if(garden){
      b(cx,.2,z-.11,6.7,3.62,.2,'#638c61');
      for(let i=-12;i<=12;i++){
        const u=cx+i*.261,y=1.14+.38*Math.sin(i*.78);
        t(u,.11,z,.115,3.77,i%2?'#c39057':'#dea971',8);
        for(let j=0;j<3;j++)t(u,y+.79*j,z,.124,.06,bronze,8);
      }
      for(let i=0;i<7;i++)arch(cx,1.12,z+.19,2.38-.115*i,2.38-.12*i,.093,i%2?dark:ivory);
      for(const d of [-1,1]){
        basket(cx+d*2.51,2.05,-12.74,.417);
        for(let j=0;j<6;j++)o(cx+d*(2.66+.12*j),3.2-.094*j,z+.18,.282,.59-.038*j,.184,j%2?jade:'#739f46');
      }
      palm(3.23,-6.64,.81);
      halo(cx,.1,-10.79,3.01,.24,wood,1.13);halo(cx,.115,-10.79,2.71,.075,ivory,1.13);
    }else if(books){
      for(const d of [-1,1])library(cx+d*2.76,-14.42,1.19,8,.06);
      for(let i=-9;i<=9;i++){
        const angle=i*pi/19;
        bar(cx,1.69,z,cx+2.08*Math.sin(angle),1.69+2.01*Math.cos(angle),z,.026,gold,5);
      }
      for(let j=0;j<4;j++)arch(cx,1.47,z+.04,2.11-.123*j,2.27-.119*j,.059,j%2?bronze:gold);
      for(let j=-6;j<=6;j++)b(cx+j*.312,.42,-13.39,.298,1.81-.021*j*j,.28,j%2?accent:'#7c3648');
      for(const d of [-1,1]){
        const x=cx+d*2.53;
        for(let j=0;j<4;j++)b(x,.87+j*.058,-12.73,.55,.049,.349,[wood,jade,dark,ivory][j],j*.1);
        t(x,1.08,-12.74,.14,.06,gold);t(x,1.12,-12.74,.022,.47,gold);
        o(x,1.59,-12.74,.32,.149,.17,jade,12);
        b(x,1.52,-12.74,.51,.052,.27,bright);
      }
    }else{
      for(let j=0;j<16;j++){
        const u=cx-3.27+j*.412,y=2.24+.46*Math.sin(j*.34)+.32*Math.cos(j*.73);
        panel([[u,.03,z],[u+.404,.03,z],[u+.404,y+.14,z],[u,y,z]],j%2?steel:'#457595');
        panel([[u,y+.05,z],[u+.404,y+.19,z],[u+.404,y+.27,z],[u,y+.13,z]],'#c2ffff');
        panel([[u,y+.173,z],[u+.404,y+.309,z],[u+.404,3.86,z],[u,3.89,z]],j%2?'#276789':'#347b9c');
      }
      for(const d of [-1,1])for(let i=-1;i<=1;i++){
        const u=cx+d*2.62+.17*i;
        t(u,2.09+.19*i,-12.77,.057,1.96-.19*i,steel,7);
        t(u,1.43+.19*i,-12.77,.062,.68,'#eaffff',7);
      }
      b(cx,.27,-9.362,3.91,.086,.11,'#a9faff');
      b(cx,.13,-11.39,4.26,.131,4.11,steel);
    }
    // 靠垫与床旗刺绣
    for(const d of [-1,1]){
      b(cx+d*1.957,.46,-10.11,.036,.541,.82,accent);
      b(cx+d*1.96,.55,-10.11,.043,.049,.819,sky?steel:gold);
    }
    for(let j=-7;j<=7;j++){
      const x=cx+j*.237;
      if(garden)for(const d of [-1,1])b(x+.05*d,1.007,-10.12,.041,.016,.287,ivory,d*.43);
      else if(sky)b(x,1.002,-10.12,.088,.015,.593,j%2?dark:steel,.322);
      else{
        b(x,1.006,-10.12,.138,.01,.138,gold,pi*.25);
        b(x,1.017,-10.12,.079,.01,.079,accent,pi*.25);
      }
    }
    if(old){
      for(const d of [-1,1])b(cx+d*1.24,.08,-8.75,.14,.41,.64,dark);
      b(cx,.44,-8.75,2.97,.12,.79,wood);
      b(cx,.54,-8.75,2.69,.09,.66,accent);
    }else if(garden||sky){
      for(const d of [-1,1]){
        t(cx+d*.85,.084,-8.73,.59,.4,sky?steel:wood,14,.689);
        o(cx+d*.85,.47,-8.73,.61,.19,.411,sky?accent:pale,12);
      }
    }else{
      b(cx,.09,-8.75,2.85,.36,.71,wood);
      b(cx,.45,-8.75,2.94,.16,.78,accent);
      for(let j=-5;j<=5;j++)o(cx+j*.251,.478,-8.351,.03,.031,.022,gold);
    }
  }
  soffit();
  return {floor,lobby,counter,seat,suiteDecor};
}

// 高崎站区按游戏 r/n 比例扩建。两条步行连廊分别接既有候机区和出发大厅。
// T4 共享观光航班状态、安检和 T3 廊桥。行李体验不影响原航班。
import {fitout} from './arcade_kit.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';
export function eastTerminal(ctx,A,P,L,pt,y,solid,staff){
  const T=ctx.THREE,q=fitout(T,ctx.scene,'高崎机场 · T4 与转机廊'),{box:b,sign,tube:t,beam,plant}=q;
  const ink='#112f4e',navy='#175890',ice='#f9f6ef',gold='#f6bd55',steel='#98b1ba',wood='#b7804a',mint='#277c7e';
  const [x,z]=P(0,0);
  q.root.position.set(x,y+.066,z);q.root.rotation.y=Math.atan2(...A.frame.n);
  const seated=[],shelter=(r,n,w,d,h=4)=>solid(r-w/2,r+w/2,n-d/2,n+d/2,y+h);
  const desk=(r,n,w,d,h,col)=>{b(r,0,n,w,h,d,col);b(r,h,n,w+.12,.067,d+.13,ice);shelter(r,n,w,d,h+.17);};
  const action=(r,n,label,fn,radius=2.5)=>ctx.grounds?.gate(...P(r,n),label,fn,radius,y);
  const bag=(r,h,n,i=0)=>{
    const c=['#af4733',navy,mint,'#cc8b32','#997990'][i%5];
    b(r,h,n,.43,.61,.26,c);
    for(let j=-2;j<=2;j++)b(r+j*.07,h+.05,n+.14,.03,.48,.03,c);
    for(const a of [-1,1]){
      t(r+a*.14,h+.6,n,.015,.34,steel,5);
      b(r+a*.16,h-.04,n,.073,.088,.22,ink);
    }
    b(r,h+.93,n,.32,.05,.06,ink);b(r+.06,h+.46,n+.162,.16,.09,.02,ice);
  };
  function wall(r,a,d,H=12){
    b(r,0,(a+d)/2,.23,H,d-a,ice);shelter(r,(a+d)/2,.24,d-a,H);
  }
  function board(r,n,text,sub,rot=0,H=3.14,w=8){
    b(r,H,n,w,1.22,.24,ink,rot);
    sign(r+.13*Math.sin(rot),H+.02,n+.13*Math.cos(rot),w-.14,1.18,text,ink,gold,rot,sub);
    for(const a of [-1,1])t(r+a*w*.36*Math.cos(rot),H+1.2,n-a*w*.36*Math.sin(rot),.045,10.67-H,steel,6);
  }
  // T3 临街识别面及原餐厅内的餐具和出餐台。
  b(0,7,340.36,67,4,.49,navy);
  sign(0,7.31,340.64,65,3.52,'厦门高崎国际机场    T3',navy,ice,0,'XIAMEN GAOQI INTERNATIONAL AIRPORT');
  for(const r of [-65,-61,-55,-51])for(const n of [329.32,333.55]){
    const prepare=q.setting(()=>{
      q.noodles(r,.963,n);q.dim(r,.84,n+.41);
      for(const sd of [-1,1])q.tea(r-.35,.844,n+sd*.31,sd+1);
    });
    for(const sd of [-1,1]){
      const u=r+sd*1.18,[x,z]=P(u,n);
      action(u,n,'闽南面馆 · 入座点餐',()=>ctx.tablePlay.menu('高崎 T3 · 闽南面馆',
        [['沙茶面',25,35],['虾饺烧卖',18,21],['奶茶',15,12]],
        {seat:{x,z,y:y+.468,a:q.root.rotation.y-sd*Math.PI/2,top:.382,reach:.639,side:sd,prepare}}),1.86)
    }
  }
  for(let j=0;j<6;j++){q.latte(56.9+j,1.12,306.74);q.pastry(57.28+j,1.12,306.86,j%2);}
  for(let j=0;j<10;j++)q.noodles(-64.7+j*1.4,1.13,324.07);
  // 新航站区由两条有顶连廊相连，中间是室外庭院。
  for(const N of [310,333]){
    b(77,-.2,N,14,.2,6.6,'#ddcfbc');b(77,4.81,N,14.4,.39,7.4,steel);
    q.panel([[70,4.81,N-3.3],[84,4.81,N-3.3],[84,4.81,N+3.3],[70,4.81,N+3.3]],ice);
    for(const sd of [-1,1]){
      b(77,0,N+sd*3.28,14,1.2,.12,steel);
      shelter(77,N+sd*3.28,14,.18,5);
      for(let i=0;i<=6;i++)b(70.1+i*2.25,0,N+sd*3.28,.14,4.81,.14,navy);
      for(let j=0;j<3;j++)b(77,1.25+j*.76,N+sd*3.28,14,.06,.08,ink);
      b(77,4.66,N+sd*2.1,14,.13,.11,'#ffdfaa');
    }
    for(const [r,a,label] of [[70,-Math.PI/2,'T4 →  国内航站楼'],[84,Math.PI/2,'← T3   观光航班']]){
      const u=r+Math.sin(a)*.55;
      b(u,3,N,6.22,1.31,.21,ink,a);
      sign(u+Math.sin(a)*.12,3.1,N,6.08,1.11,label,ink,gold,a,N===310?'候机区':'出发大厅');
    }
  }
  for(let j=0;j<4;j++){plant(76,0,317+j*3,2.6);}
  b(138,-.22,321,108,.22,38,'#e7e4df');b(138,-.12,344.91,108,.11,10,'#c2baa8');
  for(let i=0;i<27;i++)b(85+i*4,.003,321,.02,.003,38,'#ae9d8a');
  for(let i=1;i<10;i++)b(138,.003,301+i*4,108,.003,.02,'#b9b1a5');
  for(const [a,d] of [[302,307],[313,330],[336,340]])wall(84,a,d);
  wall(192,302,340);
  for(const N of [302,340]){
    for(let j=0;j<27;j++){
      const r=86+j*4;
      if(N===340&&(r===110||r===162))continue;
      b(r,0,N,4,.88,.26,steel);shelter(r,N,4,.22,12);
      b(r,0,N,.17,12.5,.3,ink);
      for(let l=1;l<=4;l++)b(r,l*2.82,N,4,.14,.26,steel);
    }
  }
  // 屋面由白色弧形肋梁支承。
  for(let j=0;j<22;j++){
    const r=83+j*5.23,H=12.1+1.24*Math.cos(j*.57);
    b(r,H,321,5.45,1.23,46,ice);
    q.panel([[r-2.65,H,298],[r+2.65,H,298],[r+2.65,H,344],[r-2.65,H,344]],'#f6f4e8');
    for(const n of [307,319,334]){
      if(j%3===0&&j>0){
        t(r,0,n,.34,9.4,steel);
        for(const sd of [-1,1])beam(r,7.8,n,r+sd*4.74,H+.16,n,.22,ice);
        shelter(r,n,.52,.52,12);
      }
      b(r,H-.36,n,4.98,.13,.44,'#fff3c2');
    }
    b(r,H-.35,321,.22,.38,45,steel);
    b(r,6.44,344,5.4,.48,7,ice);
    if(j%3===0)t(r,0,346,.3,6.6,steel);
  }
  b(138,7.25,340.24,42,3.2,.6,ink);
  sign(138,7.35,340.57,41.75,3,'T4  国内出发',ink,ice,0,'DOMESTIC DEPARTURES');
  for(const n of [308,332])for(let j=0;j<7;j++){
    const r=101+j*13;plant(r,0,n,1.48);shelter(r,n,.9,.89);
  }
  // 八个柜台，两处办理通道，共用游戏原有登机牌。
  for(const [idx,r] of [101,134,167].entries()){
    if(idx<2){
      board(r,329,'值机岛 '+(idx?'D':'C')+'　 ·　 观光航班','CHECK IN    /    XIAMEN',0,3.5,12.35);
      for(let i=0;i<4;i++){
        const u=r-5.4+i*3.6;
        desk(u,326.5,2.14,1.36,1.04,navy);
        b(u,1.12,326.59,.77,.59,.14,ink);
        sign(u,1.18,326.68,.72,.42,(idx?'D':'C')+'0'+(i+1),navy);
        b(u+1.66,.04,326.32,1.02,.22,2.44,ink);shelter(u+1.66,326.32,1.03,2.44);
        for(let j=0;j<8;j++)b(u+1.66,.26,325.2+j*.32,.94,.036,.08,steel);
        bag(u+1.64,.36,326.59,i);
        staff(u,325.48,i);A.checkin.push(pt(u,328.18));
      }
    }
    for(const sd of [-1,1])for(let j=0;j<3;j++){
      const u=r+sd*4.2;
      t(u,.01,329+j*1.8,.079,1,steel,8);
      if(j<2)b(u,.84,329.9+j*1.8,.063,.14,1.82,navy);
    }
  }
  for(const [r,w] of [[93.5,19],[120,26],[164.5,55]]){b(r,0,316,w,2.86,.26,'#cfcec6');shelter(r,316,w,.26);}
  for(const r of [105,135]){
    b(r,2.48,316,4.4,.32,1.54,steel);
    for(const a of [-1,1])b(r+a*1.75,0,316,.33,2.68,1.54,steel);
    board(r,316.9,'国内安检　↑','登机请前往 T3 连廊');
    A.security.push(pt(r,317.86));staff(r-2.54,317.6,1);
    desk(r-4.1,318.06,2,3,.83,steel);bag(r-4.16,1.02,318,4);
  }
  board(118,313,'← T3   01 – 03 登机口','BOARDING GATES',Math.PI);
  for(let i=0;i<8;i++){
    for(const n of [305,310]){
      const r=93+12.2*i;
      b(r,.29,n,7.86,.16,.44,ink);shelter(r,n,7.94,.78);
      for(let j=0;j<7;j++){
        const u=r+(j-3)*1.09;
        b(u,.34,n,1.04,.13,.66,navy);b(u,.48,n-.3,1.04,.84,.13,navy);
        b(u+.5,.69,n,.07,.08,.64,steel);
        if((j+i)%4===0)seated.push({x:u,y:0,z:n,v:(i+j)%7});
        if(j%3===1)b(u,0,n,.19,.32,.6,steel);
      }
    }
  }
  // 餐饮、行李提取、自助台
  desk(152,323,11,.93,1.02,wood);board(152,323,'闽南小馆　·　茶点','NOODLES    /    COFFEE');
  staff(153,322,4);
  for(let i=0;i<6;i++){q.noodles(148+i*1.42,1.09,323);q.tea(148.48+i*1.42,1.09,323);}
  const terminalMenu=(seat)=>ctx.tablePlay.menu('候机餐厅',
    [['沙茶面',25,35],['花生汤',8,14],['手冲咖啡',16,10]].map(([n,p,st],i)=>({n,p,st,id:'gaoqi4_'+i,kind:'food',where:'高崎 T4',mins:10,cd:0})),
    {seat,desc:'高崎 T4 · 闽南小馆'});
  for(const r of [148,152,156])action(r,324.61,'候机餐厅 · 柜台选餐',()=>terminalMenu(),2.58);
  for(let j=0;j<3;j++){
    const r=148+j*4;t(r,0,329,.13,.78,steel);t(r,.77,329,1,.09,wood,16);const prepare=q.setting(()=>{q.noodles(r,.86,329);
    q.latte(r+.48,.86,329);q.pastry(r-.43,.86,329)});shelter(r,329,2,2);
    for(const sd of [-1,1]){
      const n=329+sd*1.33,[x,z]=P(r,n),yaw=sd>0?Math.PI:0;
      q.bench(r,0,n,1.5,yaw);
      action(r,n,'候机餐厅 · 入座用餐',()=>terminalMenu({x,z,a:q.root.rotation.y+yaw,y:q.root.position.y+.469,top:.405,reach:.634,prepare}),1.97)
    }
  }
  for(const r of [178,186]){
    board(r,327,'行李提取  '+(r===178?'01':'02'),'BAGGAGE CLAIM',0,3.37,6.1);
    b(r,0,324,4,.56,11,steel);b(r,.56,324,4.15,.08,11.13,ink);shelter(r,324,4.2,11);
    for(let j=0;j<30;j++)b(r,.64,319+j*.35,4.12,.008,.034,steel);
    for(let j=0;j<5;j++)bag(r+Math.sin(j*2),.73,320+j*1.95,j);
    action(r,330.74,'查找行李',()=>ctx.atlas.menu('高崎 · 行李提取','找出行李牌上的颜色　'+(r===178?'蓝色':'绿色'),
      ['黄色','绿色','蓝色'].map((n,j)=>[n,()=>{const ok=j===(r===178?2:1);
        if(ok)ctx.atlas.save('baggage'+r);ctx.toast(ok?'行李已领回':'再核对一次',ok?'欢迎来到厦门':'看一下行李牌');}])));
  }
  // 登机区面向跑道。墙面以海岸剪影和航线主题灯箱分段。
  for(const [rx,end] of [[85,101],[108,132],[139,191]]){
    for(let r=rx+4;r<=end-4;r+=8){
      for(const s of [-1,1]){
        const n=316+s*.18;
        b(r,.04,n,7.89,2.82,.08,navy);
        for(let j=0;j<13;j++){
          const u=r-3.63+j*.604,H=.29+Math.abs(Math.cos(j*r*.6))*1.17;
          b(u,.12,n+s*.08,.58,H,.08,j%2?'#3b8ead':'#62b2bc');
          for(let h=0;h<3;h++)b(u,.23+h*.21*H,n+s*.14,.39,.069,.07,j%2?gold:ice);
        }
        sign(r,1.69,n+s*.16,7.62,1,['鹭岛云端   ·   XIAMEN','山海相逢   ·   AMOY','从厦门出发   ·   XMN'][r%3],navy,ice,s<0?Math.PI:0);
      }
    }
  }
  for(let j=0;j<4;j++){
    const n=305.61+j*8.56;
    b(191.7,0,n,.37,7.6,8.55,'#266998');
    sign(191.45,2.49,n,8.12,3.65,['厦门旅行','海风茶点','行李服务','欢迎抵达'][j],j%2?mint:ink,ice,-Math.PI/2,'XIAMEN    /    T4');
    plant(190.34,0,n-3.75,1.53);
  }
  for(let j=0;j<14;j++){
    const u=91+6.68*j;
    staff(u,312.46+(j%2)*.85,(j*3)%16);
    if(j%2)bag(u+.65,.14,312.5,j);
    if(j%3)staff(u-1,336.48,j%16);
  }
  for(const r of [117,130,145]){
    desk(r,333.06,1.57,1,.93,ice);
    b(r,1,333,.96,1.25,.49,navy);
    sign(r,1.27,333.27,.82,.73,'值机',ink,ice);
    A.checkin.push(pt(r,334.34));
  }
  for(const [r,n,w,title] of [[0,352,97,'T3　厦门高崎国际机场'],[138,347.42,109,'T4　国内出发']]){
    b(r,6.24,n,w,.81,.32,navy);
    b(r,6.13,n,w,.11,.36,gold);
    b(r,6.28,n+.21,31,2.47,.39,ink);
    sign(r,6.34,n+.41,30.8,2.34,title,ink,ice);
    for(let j=0;j<7;j++)b(r-39+13*j,5.86,n-2.2,8.6,.12,.28,'#ffe3a4');
  }
  for(let j=0;j<9;j++){
    const r=84+j*12;t(r,.06,348,.61,.47,steel,9);q.plant(r,.54,348,1.55);
    if(j%2)q.bench(r+3,.03,346,3);
  }
  const group=new T.Group();q.root.add(group);makeFolk(T).crowd(group,seated,'sit');
  q.flush();
  A.t4={check:pt(95.6,328.18),food:pt(152,324.61),claim:pt(178,330.74)};
  ctx.onFrame.push(()=>{const cam=ctx.camera.position;group.visible=Math.hypot(cam.x-x,cam.z-z)<570;});
}

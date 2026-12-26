// 湖滨南路院区。急诊科官网可核对分区，室内按病床通行宽度重建，非测绘图。
// 墙、器材、灯带、织物与地坪均进入 fitout 的顶点色合批，只有监护点及角色需要更新。
import {bounce} from './arcade_kit.js?v=1012';
import {makeToy} from './toy.js?v=1012';

// 各院共用 CT 状态环。非检查时显示顶部待机灯，检查时沿内孔旋转。
export function scanIndicator(I,x,y,z,r){
  const T=I.ctx.THREE;
  const mark=new T.Mesh(new T.RingGeometry(r-.031,r+.031,12,1,1.32,.5),new T.MeshBasicMaterial({color:'#ecfbff'}));
  mark.position.set(x,y,z);mark.name='CT · 运行指示';I.root.add(mark);
  I.tick((dt,time)=>{
    const active=performance.now()<(I.ctx.hospital.scanUntil||0);
    mark.rotation.z=active?-time*2.873:0;
    mark.material.color.set(active?'#fff6bd':'#ecfbff');
  });
}

export function buildEmergency(ctx,I,room,customLayout){
  const ward=room==='ward'||room==='medical',points=[],H=3.6,pi=Math.PI,T=ctx.THREE;
  const {box:b,oval:o,tube:t,beam,turn,panel,sign,stop,person,plant}=I;
  const white='#fffdf7',pearl='#e6ecee',steel='#a1b8c4',dark='#243e52',teal='#087d84',
    mint='#8ad5cd',red='#c73a44',amber='#f6af53',wood='#dda873',tile=ward?'#ede4d5':'#e0e9e9';
  const accent=ward?teal:red,side=[-1,1];
  const monitors=[],pulse=[0,.009,.01,0,.016,-.035,.061,-.015,0,.015,0,0,0];
  // 其它院区复用床、检查设备和医用家具。只请求组件时不创建总院的墙体和门。
  if(room==='equipment')return {flat,shade,picture,computer,bottle,curtain,iv,monitor,bed,cart,seats,basin,finish};
  const point=(id,x,z,label,r=1.5)=>points.push({id,x,z,label,r});
  function flat(x,h,z,w,d,c,gain=1){
    panel([[x-w/2,h,z-d/2],[x+w/2,h,z-d/2],[x+w/2,h,z+d/2],[x-w/2,h,z+d/2]],c,gain);
  }
  function shade(x,z,w,d){
    turn(x,.006,z,[[w*.61,0,tile,.98],[w*.43,.0005,tile,.69],[0,.001,tile,.46]],16,d/w);
  }
  function wall(x,z,w,d,band=ward?'#dbbc99':'#c3dedf'){
    b(x,0,z,w,H,d,'#fffdf4');stop(x,z,w,d,H);
    for(const [h,v,c] of [[0,.13,'#6f8b97'],[.13,.85,band],[.98,.027,white],[1.02,.066,ward?wood:teal],[3.48,.12,'#d1d8d3']]){
      b(x,h,z,w+.025,v,d+.025,c);
    }
    const X=w>d;
    for(let i=1;i<Math.max(w,d);i+=1.1)b(x+(X?i-w/2:0),.13,z+(X?0:i-d/2),X?.009:w+.03,.85,X?d+.03:.009,ward?'#bd9875':'#a6c5cc');
    // 靠墙防撞扶手、金属托架
    if(w>2.4)for(const a of side){
      for(let u=-w/2+.2;u<w/2;u+=1.5)b(x+u,.8,z+a*(d/2+.06),.05,.084,.1,steel);
      b(x,.82,z+a*(d/2+.109),w-.14,.075,.07,ward?'#bf8c61':'#739da6');
    }
  }
  // 不占额外纹理。墙上是厦门山海剪影，小幅画通过侧墙法向贴合。
  function picture(x,z,a,seed=0){
    const u=Math.cos(a),v=Math.sin(a);
    const p=(dx,h,t)=>[x+dx*u+t*v,h,z-dx*v+t*u];
    b(...p(0,1.432,0),2.296,1.218,.092,wood,a);
    b(...p(0,1.473,.049),2.195,1.127,.015,'#fffdf5',a);
    b(...p(0,1.529,.06),2.039,1.021,.014,'#a6d8e2',a);
    for(let i=0;i<18;i++){
      const sun=k=>p(.578+.118*Math.cos(k*pi/9),2.334+.118*Math.sin(k*pi/9),.072);
      panel([p(.578,2.334,.072),sun(i),sun(i+1),sun(i+1)],'#ffe4ae');
    }
    for(let i=0;i<3;i++){
      const t=.076+i*.005,h=k=>2.168-.124*i+.098*Math.cos(k*.577+i*16+seed)+.053*Math.sin(k*1.139+seed);
      for(let j=0;j<27;j++){
        const u=j*.075-1.013;
        panel([p(u,h(j),t),p(u+.075,h(j+1),t),p(u+.075,1.535,t),p(u,1.535,t)],['#83b9b8','#539594','#356c77'][i]);
      }
    }
    b(...p(0,1.529,.092),2.032,.245,.008,'#76b7c5',a);
    for(const s of [-1,1]){
      const k=s*.516;
      panel([p(k,1.695,.106),p(k+.118,1.695,.106),p(k+.118,1.911,.106),p(k+.118,1.911,.106)],white);
      b(...p(k+.074,1.658,.108),.214,.024,.01,s>0?amber:red,a);
    }
    b(...p(0,2.698,.041),1.215,.053,.155,steel,a);
    b(...p(0,2.678,.101),1.103,.029,.077,'#ffefbd',a);
  }
  for(const s of side){
    picture(14.841*s,0,-s*pi/2,s);
    picture(14.841*s,7.95,-s*pi/2,s*3);
    if(!ward)picture(14.841*s,-5.477,-s*pi/2,s*4);
  }
  function header(x,z,w,text,sub,c=teal){
    for(const s of side)b(x+s*w*.33,2.88,z,.029,H-2.88,.029,steel);
    b(x,2.38,z,w,.54,.104,c);
    sign(x,2.403,z+.054,w-.046,.495,text,c,white,0,sub);
    sign(x,2.403,z-.054,w-.046,.495,'电梯厅   ·   出口',dark,white,pi,'LIFTS    /    EXIT');
    flat(x,2.377,z,w-.065,.079,'#fff9eb');
  }
  function entry(x,z,w,text,sub,c=teal){
    b(x,2.45,z,w+.22,H-2.45,.19,'#eeeae3');
    b(x,2.4,z,w+.22,.17,.27,c);
    sign(x,2.59,z+.115,w+.15,.46,text,c,white,0,sub);
    sign(x,2.58,z-.11,w+.14,.42,'出  口  ↑',teal,white,pi,'EXIT');
    for(const s of side){
      const u=x+s*(w/2+.04);
      b(u,0,z,.09,2.46,.28,c);b(u,0,z+.143,.016,2.4,.012,steel);
      b(u+s*.19,0,z+.2,.34,2.34,.05,wood);
      b(u+s*.19,1.22,z+.231,.18,.78,.02,'#89b2bd');
      b(u+s*.11,.81,z+.258,.027,.37,.034,dark);
    }
    flat(x,.005,z,w,.09,steel);
  }
  function outsideDoor(x,lift){
    const w=lift?2.1:3,z=10.82;
    b(x,0,z,w+.54,2.95,.19,lift?'#6d8390':'#286279');
    for(const s of side){
      const u=x+s*(w/4+.01);
      b(u,0,z-.106,w*.5-.03,2.45,.055,lift?'#bcccd1':'#87b7bc');
      if(lift){
        b(u+.28,.01,z-.137,.09,2.39,.009,'#cad8da');
        b(u-.36,.01,z-.137,.018,2.39,.01,steel);
      }else{
        b(u,.89,z-.15,w*.5-.03,.21,.04,'#e7f6f5');
        b(x+s*.125,.76,z-.18,.038,.59,.065,steel);
        b(u,.04,z-.16,w*.5-.03,.17,.04,dark);
      }
    }
    sign(x,2.49,z-.113,w,.38,lift?'↑   电 梯   ↓':ward?'住 院 出 口':'急 诊 出 口',lift?dark:teal,white,pi,lift?'LIFTS':'EXIT');
    if(lift){
      b(x-1.5,.97,z-.02,.18,.43,.05,dark);
      for(const h of [1.09,1.24])o(x-1.5,h,z-.054,.043,.043,.012,h>1.2?amber:white);
    }
  }
  flat(0,0,0,30,22,tile);
  flat(0,H,0,30,22,'#ecebe4');
  for(let j=-15;j<=15;j++){
    flat(j,.001,0,.008,22,'#c7cdca');
    if(j%2===0)flat(j,H-.001,0,.014,22,'#c9cccb');
  }
  for(let j=-11;j<=11;j++){
    flat(0,.0011,j,30,.008,'#c7cdca');
    flat(0,H-.0011,j,30,.014,'#c9cccb');
  }
  for(let u=-14;u<=14;u+=4)for(const v of [-9,-5,0,5,9]){
    flat(u,H-.014,v,1.57,.59,'#adbdc2');flat(u,H-.018,v,1.49,.52,'#ffffff',1.15);
    if(v===0||v===5||v===-5){
      flat(u+1.24,H-.015,v,.45,.54,'#adbdc2');
      for(let i=-3;i<=3;i++)flat(u+1.24,H-.017,v+.068*i,.42,.025,'#768a92');
    }
  }
  for(const s of side){
    wall(s*15,0,.17,22);
    wall(0,s*11,30,.16);
    flat(0,.002,s*1.18,29.8,.09,ward?'#ad8658':teal);
    flat(0,.003,s*1.3,29.8,.025,ward?'#caa16f':teal);
    flat(3.65*s,.002,6,.12,9.43,accent);
    flat(3.47*s,.002,6,.033,9.43,accent);
    flat(0,H-.035,s*1.21,29.8,.18,'#c3cbcc');
    flat(0,H-.04,s*1.21,29.8,.099,'#fffbdc',1.4);
  }
  outsideDoor(0,false);outsideDoor(5,true);
  point('exit',0,10,'返回街道');point('lift',5,10,'乘电梯');
  const toy=makeToy(T);
  function staff(x,z,yaw=0,doctor=false){
    const a=toy.chibi({av:1,face:doctor?'long':'oval',eyes:doctor?'calm':'lash',
      hairStyle:doctor?'side':'bun',hairColor:'#392d29',top:'shirt',topColor:doctor?'#f5faf9':'#81d9dc',
      bottom:'pants',bottomColor:doctor?'#435872':'#d1efee',shoeColor:'#f3f5f4',glasses:doctor?'gold':false});
    a.position.set(x,0,z);a.rotation.y=yaw;
    a.traverse(m=>{if(m.isMesh){m.castShadow=false;bounce(m.material,.84);}});
    I.root.add(a);shade(x,z,.64,.55);stop(x,z,.37,.34);
    let time=0;
    I.tick((dt,now)=>{
      if(now-time<.067)return;
      time=now;
      a.userData.pose?.('idle',now+.37*x);
    });
  }
  function computer(x,h,z,back=false){
    const s=back?-1:1;
    b(x,h,z,.29,.024,.21,dark);b(x,h,z,.054,.33,.05,steel);
    b(x,h+.155,z,.49,.304,.048,'#314b56');
    b(x,h+.171,z+.025*s,.453,.27,.005,'#c7ebed');
    b(x,h+.419,z+.029*s,.45,.019,.004,teal);
    b(x-.173,h+.187,z+.029*s,.079,.23,.004,'#6599ac');
    for(let i=0;i<5;i++){
      b(x+.034,h+.394-.04*i,z+.029*s,.294,.018,.004,i===2?mint:white);
      b(x-.057,h+.394-.04*i,z+.034*s,.073,.011,.002,'#668790');
    }
    b(x,h+.28,z-.028*s,.078,.025,.009,steel);
    b(x,h+.006,z+.238*s,.33,.014,.109,dark);o(x+.218,h+.022,z+.24*s,.028,.021,.046,dark);
  }
  function bottle(x,y,z,c=mint){
    t(x,y,z,.043,.126,c,8);t(x,y+.033,z,.044,.058,white,8);t(x,y+.126,z,.022,.043,teal,8);b(x+.02,y+.168,z,.073,.013,.024,teal);
  }
  function counter(){
    const z=3.8;
    shade(0,z,5.1,1.39);stop(0,z,4.8,.76);
    for(const [h,w,d,v,c] of [[0,4.5,.57,.11,dark],[.11,4.75,.68,.74,'#eed5b6'],[.85,4.85,.81,.075,white],[.11,4.78,.72,.06,accent],[.764,4.78,.72,.052,white]]){
      b(0,h,z,w,v,d,c);
      for(const s of side)t(s*w*.5,h,z,d*.5,v,c,18);
    }
    stop(0,z,5.46,.73);
    for(const s of side){
      for(let i=0;i<12;i++)b(s*(1.24+.091*i),.176,z+.35,.046,.558,.029,'#c49168');
      computer(s*1.47,.93,z,true);bottle(s*.8,.93,z);
      for(let i=0;i<5;i++)b(s*(2.2-.055*i),.93,z,.05,.21+.028*(i%3),.15,[teal,amber,pearl][i%3]);
      b(s*1.54,.924,z+.33,.63,.23,.045,teal);
      sign(s*1.54,.938,z+.355,.608,.207,s<0?'01  咨询':'02  登记',teal,white);
    }
    b(0,.223,z+.36,2.24,.46,.025,accent);
    sign(0,.237,z+.374,2.19,.43,ward?'护  士  站':'预 检 分 诊',accent,white,0,ward?'NURSE STATION':'EMERGENCY TRIAGE');
    header(0,z,4.62,ward?'住院病区  ·  护士站':'急诊医学科  ·  预检分诊',ward?'INPATIENT WARD     /     ADMISSION':'EMERGENCY      /      TRIAGE',accent);
    for(const s of side){
      plant(3.05*s,0,z-.45,.68);stop(3.05*s,z-.45,.51,.51);shade(3.05*s,z-.45,.81,.79);
    }
    staff(-.87,3.02,.1);staff(1.25,2.9,-.13,true);
    point(ward?'nurse':'triage',0,5.16,ward?'办理入院':'预检分诊 · 移交伤者',1.98);
  }
  if(!customLayout)counter();

  function curtain(x,z,length){
    b(x,3.39,z,.044,.16,length+.16,steel);
    const n=Math.ceil(length/.05),step=length/n;
    for(let i=0;i<n;i++){
      const a=z-length/2+i*step,u=x+Math.sin(i*1.35)*.062,v=x+Math.sin((i+1)*1.35)*.062;
      if(i%4===0)t(u,2.66,a,.014,.76,white,6);
      for(const [y,h,c] of [[.24,.11,'#56a7aa'],[.35,1.96,'#b3e4dc'],[2.31,.057,'#7bbcbf'],[2.367,.38,'#e8f7f1']]){
        panel([[u,y,a],[v,y,a+step],[v,y+h,a+step],[u,y+h,a]],c,.86+.198*Math.sin(i*1.35));
      }
    }
    stop(x,z,.077,length);
  }
  function iv(x,z){
    t(x,.074,z,.014,1.94,steel);t(x,.1,z,.026,.94,'#a8bccc');
    for(let i=0;i<4;i++){
      const u=x+.18*Math.sin(i*pi/2),v=z+.18*Math.cos(i*pi/2);
      beam(x,.15,z,u,.062,v,.018,steel);o(u,.036,v,.031,.036,.031,dark);
    }
    b(x,2,z,.34,.024,.027,steel);
    for(const s of side){
      const u=x+.13*s;
      t(u,1.91,z,.006,.094,dark,6);
      b(u,1.711,z,.112,.217,.056,'#d1edf0');b(u,1.74,z+.031,.092,.11,.008,white);
      b(u,1.86,z+.031,.09,.021,.008,s>0?amber:teal);
      t(u,1.663,z,.014,.054,teal,6);beam(u,1.665,z,x,1.15,z,.005,steel);
    }
    b(x,1.03,z,.17,.18,.132,white);b(x,1.107,z+.068,.147,.086,.008,dark);
    b(x,1.124,z+.074,.089,.042,.007,mint);
    for(let i=-1;i<=1;i++)b(x+.044*i,1.054,z+.07,.028,.027,.007,i?teal:amber);
    stop(x,z,.16,.16);
  }
  function monitor(x,y,z){
    b(x,y,z,.58,.39,.15,pearl);b(x,y+.019,z+.08,.55,.35,.026,'#12283a');

    for(let r=0;r<3;r++){
      const color=['#58ff9c','#63dfff','#ffd45f'][r];
      const value=i=>y+.293-r*.097+(r?Math.sin(i*.73)*.021:pulse[i%pulse.length]);
      for(let i=0;i<26;i++){
        const u=x-.251+i*.0131,v=value(i),w=value(i+1);
        panel([[u,v,z+.095],[u+.0131,w,z+.095],[u+.0131,w+.009,z+.095],[u,v+.009,z+.095]],color);
      }
      sign(x+.18,y+.26-.097*r,z+.097,.146,.079,['78','98','120/78'][r],'#12283a',color);
    }
    monitors.push([x-.251,y+.298,z+.097]);
  }
  function headwall(x,z,num,emergency){
    b(x,1.07,z-.12,2.47,.34,.237,steel);
    b(x,1.861,z-.124,1.3,.099,.22,steel);
    b(x,1.46,z-.088,.7,.34,.202,ward?wood:teal);
    b(x,1.1,z,2.44,.28,.14,pearl);b(x,1.16,z+.074,2.4,.046,.013,emergency?teal:wood);
    for(const s of side){
      for(let i=0;i<3;i++){
        const u=x+s*(.28+i*.14);
        b(u,1.24,z+.074,.089,.098,.018,white);
        o(u,1.283,z+.089,.031,.032,.02,[red,teal,amber][i]);
      }
      b(x+s*.89,1.23,z+.076,.139,.123,.022,white);
      for(let i=-1;i<=1;i++)b(x+s*.89+i*.03,1.275,z+.088,.012,.034,.01,dark);
    }
    b(x,1.86,z,1.3,.093,.218,'#f2e3d0');
    flat(x,1.855,z,1.21,.18,'#fff6cf',1.42);
    sign(x,1.492,z+.019,.64,.276,num+' 床',emergency?red:teal,white);
    if(emergency){
      b(x-.85,1.26,z+.2,.07,.44,.07,steel);
      monitor(x-.85,1.54,z+.19);
    }
  }
  // 带刹车脚轮、升降连杆、折叠栏杆、软包床头与压边被褥。
  function bed(x,z,num,emergency=false){
    const c=emergency?'#60bfca':'#b4d9e5',frame=emergency?teal:wood;
    shade(x,z,1.67,2.67);stop(x,z,1.14,2.27);
    for(const s of side){
      for(const k of side){
        const u=x+s*.403,v=z+k*.81;
        o(u,.074,v,.055,.082,.076,dark,10);o(u+s*.043,.075,v,.022,.047,.044,steel);
        b(u,.121,v,.066,.089,.118,steel);
        b(u,.187,v+.08,.061,.027,.082,k<0?teal:red);
      }
      b(x+s*.38,.18,z,.08,.058,1.79,steel);
      beam(x+s*.36,.21,z-.6,x+s*.36,.5,z+.56,.032,steel);
      beam(x+s*.36,.21,z+.6,x+s*.36,.5,z-.56,.032,steel);
      b(x,.48,z+1.086*s,1.066,s>0?.39:.5,.067,white);
      b(x,.56,z+1.126*s,.889,s>0?.23:.32,.019,frame);
      b(x,.77+(s<0?.1:0),z+1.127*s,.32,.044,.021,dark);
      for(const k of side){
        const u=x+s*.535,v=z+k*.51;
        b(u,.55,v,.064,.088,.85,white);
        for(let i=-2;i<=2;i++)beam(u,.574,v+.162*i,u,.839,v+.162*i+.089,.016,steel,6);
        b(u,.819,v+.064,.069,.059,.815,white);
        b(u,.876,v+.064,.064,.014,.775,frame);
      }
    }
    b(x,.44,z,1.1,.073,2.17,steel);b(x,.517,z,.978,.119,2.078,white);
    b(x,.64,z+.264,.965,.068,1.51,c);
    for(const s of side)b(x+s*.473,.578,z+.26,.037,.127,1.509,c);
    for(let i=0;i<4;i++)b(x,.71,z+.639+i*.049,.927,.008,.029,i%2?white:'#7bb7bc');
    o(x,.704,z-.761,.45,.109,.253,white,14);
    o(x,.697,z-.39,.507,.067,.142,pearl,14);
    sign(x,.571,z+1.14,.326,.178,num,white,teal);
    headwall(x,z-1.296,num,emergency);
    const u=x+.94;
    shade(u,z-.76,.74,.67);stop(u,z-.76,.52,.49);
    b(u,.056,z-.76,.506,.764,.49,pearl);
    for(let i=0;i<3;i++){
      b(u,.102+.235*i,z-.51,.459,.207,.035,i===2?frame:white);
      b(u,.217+.235*i,z-.485,.173,.026,.028,steel);
    }
    b(u,.816,z-.76,.56,.051,.546,white);
    bottle(u-.1,.87,z-.76);t(u+.08,.87,z-.81,.053,.205,'#628da8');t(u+.08,1.075,z-.81,.055,.043,white);
    iv(x-.881,z-.378);
  }
  function cart(x,z,urgent=false){
    const c=urgent?red:teal;
    shade(x,z,.96,.72);stop(x,z,.78,.54);
    for(const s of side)for(const k of side)o(x+.318*s,.062,z+.179*k,.05,.064,.059,dark);
    b(x,.12,z,.75,.73,.48,white);
    for(let i=0;i<4;i++){
      b(x,.14+i*.173,z+.24,.704,.157,.027,c);
      b(x,.231+i*.173,z+.26,.391,.03,.021,steel);
      b(x-.253,.192+i*.173,z+.26,.111,.069,.015,white);
    }
    b(x,.85,z,.816,.048,.54,steel);
    for(let i=0;i<4;i++)bottle(x-.28+i*.112,.9,z-.093,i%2?pearl:mint);
    t(x+.242,.898,z-.087,.075,.174,amber);t(x+.242,1.07,z-.087,.083,.03,red);
    for(const s of side)t(x+s*.367,.892,z-.211,.014,.182,steel);
    b(x,1.063,z-.211,.759,.023,.023,steel);
  }
  function seats(x,z,num=4,infusion=false,occupied=-1){
    const stride=infusion?1.29:.746;
    shade(x,z,num*stride,.97);stop(x,z,num*stride,.82);
    for(let j=0;j<num;j++){
      const u=x+stride*(j-(num-1)*.5),c=infusion?'#44899e':'#5f979d';
      b(u,.385,z,.602,.094,.557,c);b(u,.333,z,.586,.049,.521,steel);
      b(u,.47,z-.229,.586,infusion?.73:.429,.106,c);
      b(u,.515,z-.166,.491,infusion?.643:.336,.036,'#7cb2bf');
      if(infusion){
        b(u,1.035,z-.139,.456,.161,.052,white);
        iv(u+.467,z-.318);
      }
      for(const s of side){
        for(const k of side)t(u+s*.219,.01,z+.2*k,.026,.329,steel,6);
        b(u+.296*s,.41,z+.11,.034,.21,.046,steel);
        b(u+.296*s,.605,z,.091,.054,.443,infusion?'#dfb692':dark);
      }
      if(j===occupied)person(u,z,(Math.floor(Math.abs(x*5))+j)%15,0,true,0);
    }
  }

  function scanner(){
    // CT 环形扫描架有贯通的内孔，前、后壳弧面与内壁使用同一截面。
    const z=-8.44,cy=1.364;
    function ring(profile){
      for(let i=0;i<48;i++){
        const pos=(j,[r,h])=>[r*Math.sin(j*pi/24),cy+r*Math.cos(j*pi/24),z+h];
        for(let k=1;k<profile.length;k++){
          const a=profile[k-1],d=profile[k];
          panel([pos(i,a),pos(i+1,a),pos(i+1,d),pos(i,d)],d[2],.91+.135*Math.cos(i*pi/24));
        }
      }
    }
    ring([[.592,.346],[.592,-.43,'#6598a5'],[1.22,-.43,pearl],[1.28,-.3,steel],[1.29,.249,pearl],
      [1.2,.384,white],[.807,.439,white],[.772,.432,teal],[.661,.418,mint],[.592,.346,white]]);
    b(0,0,z,2.13,.49,.817,steel);b(0,.128,z,2.29,.46,.77,pearl);
    b(0,.033,z+1.9,.583,.804,2.54,pearl);b(0,.238,z+1.92,.598,.247,2.47,steel);
    b(0,.804,z+1.18,.747,.118,4.06,white);b(0,.922,z+1.18,.588,.049,4.05,'#578794');
    o(0,.979,z-.36,.214,.069,.186,pearl);shade(0,z,3.04,1.31);shade(0,z+1.9,1.05,3.06);
    stop(0,z,2.64,.91);stop(0,z+1.7,.79,3.25);
    for(const s of side){
      b(s*.975,1.202,z+.418,.28,.297,.06,dark);b(s*.975,1.301,z+.453,.233,.161,.01,'#81c8ce');
      for(let i=-1;i<=1;i++)o(s*.97+i*.075,1.251,z+.46,.022,.022,.019,i?mint:red);
    }
    scanIndicator(I,0,cy,z+.453,.71);
    sign(0,2.25,z+.438,.813,.177,'CT  ·  01',white,teal);
    b(-2.82,.748,-8.82,1.26,.077,.6,wood);
    for(const s of side)b(-2.82+s*.59,0,-8.82,.08,.75,.59,pearl);
    computer(-2.82,.825,-8.82);stop(-2.82,-8.82,1.32,.58);
    cart(2.79,-9.68);
    // 侧壁阅片灯箱、双联检查屏和报告架。
    b(2.49,1.38,-10.77,2.21,1.23,.214,dark);
    for(const side of [-1,1]){
      const x=2.49+side*.521;
      b(x,1.435,-10.653,.976,1.127,.036,'#87bcd2');
      for(let k=0;k<7;k++)for(const a of [-1,1]){
        const y=1.79+k*.083;
        beam(x,y,-10.608,x+a*(.242-.008*k),y+.073,-10.608,.013,'#e0f3ff',5);
      }
      b(x,1.733,-10.6,.056,.684,.037,white);b(x,1.515,-10.6,.841,.124,.028,teal);
    }
    sign(2.49,2.652,-10.7,2.37,.292,'影像阅片   /   01',teal,white);
    for(const s of [-1,1]){
      t(s*1.884,.064,-8.45,.057,2.34,steel,9);
      b(s*1.884,1.48,-8.45,.28,.829,.24,pearl);b(s*1.884,1.59,-8.31,.231,.458,.044,teal);
    }
    point('scan',0,-4.26,'影像检查');
  }
  function basin(x,z){
    stop(x,z,1.02,.55);b(x,.12,z,1.034,.677,.527,'#d9b998');
    b(x,.749,z,1.104,.073,.59,pearl);
    turn(x,.821,z,[[.336,0,white],[.355,.115,white],[.303,.116,white],[.247,.044,'#becfd1'],[0,.031,steel]],18,.68);
    t(x,.807,z-.24,.019,.283,steel);b(x,1.073,z-.157,.043,.031,.187,steel);
    t(x,1.023,z-.07,.019,.052,steel);
    b(x,1.181,z-.251,.974,.902,.034,steel);b(x,1.211,z-.224,.91,.834,.033,'#b2d4e2');
    for(const s of side)b(x+.438*s,1.212,z-.201,.027,.823,.011,white);
    bottle(x+.422,.826,z-.073);
  }
  function emergency(){
    for(const s of side){wall(s*4,-6.36,.153,9.24);picture(s*3.861,-5.423,-s*pi/2,s);}
    for(const [x,m,w,name,sub,c] of [[-9.5,5.5,3.9,'抢 救  ·  处 置','RESUSCITATION',red],[0,4,3.2,'急诊影像  ·  CT','EMERGENCY IMAGING',teal],[9.5,5.5,3.9,'输液  ·  留观','OBSERVATION',teal]]){
      for(const s of side)wall(x+s*(m/2+w/4),-1.8,m-w/2,.15);
      entry(x,-1.8,w,name,sub,c);
    }
    for(let i=0;i<3;i++){
      const x=-13+3.5*i;
      // 床头设备固定在分区墙上，导轨从墙边伸到床尾
      bed(x,-9.444,'0'+(i+1),true);
      if(i<2)curtain(x+1.75,-9.18,3.41);
    }
    cart(-12.81,-6.74,true);cart(-5.37,-6.74,true);
    staff(-8.3,-6.982,-.83,true);
    wall(-5.93,-3.84,1.31,.13);
    basin(-5.93,-3.478);
    point('treat',-9.51,-7.22,'急诊处置',1.77);
    scanner();
    for(let j=0;j<2;j++)bed(6.05+j*3.57,-9.444,'0'+(4+j));
    curtain(7.83,-9.19,3.36);curtain(11.25,-9.6,2.56);
    seats(13.06,-9.18,2,true,0);
    for(const s of side)seats(9.5+3.02*s,-5.11,3,true,s>0?2:0);
    cart(5.19,-7.39);point('observe',6.46,-4,'输液留观',1.6);
    // 急诊等候座椅、推床停放区、自助终端
    for(let j=0;j<2;j++)seats(10.19,3.43+j*2.57,8,false,j?5:2);
    header(10.21,3.5,3.72,'急诊候诊区','WAITING AREA');
    for(const x of [-12.23,-9.2,-6.19]){
      b(x,0,3.61,.606,1.51,.49,pearl);b(x,1.01,3.87,.521,.427,.035,dark);
      b(x,1.037,3.89,.469,.37,.017,'#b5eced');
      for(const s of side)for(const q of side)b(x+s*.098,1.17+.084*q,3.906,.15,.116,.019,q>0?teal:white);
      b(x,.647,3.865,.41,.082,.042,dark);b(x,.941,3.99,.621,.061,.312,steel);
      sign(x,1.501,3.89,.623,.154,'自助服务',teal,white);
      stop(x,3.61,.61,.82);shade(x,3.61,.97,.94);
    }
    header(-9.21,3.57,4.47,'自助挂号   ·   缴费   ·   查报告','SELF-SERVICE');
    for(const x of [-12,-10.25,-8.5]){
      stop(x,9.29,.89,2.39);shade(x,9.29,1.46,2.74);
      for(const s of side){
        for(const k of side){
          o(x+s*.33,.08,9.29+.76*k,.064,.085,.09,dark);
          beam(x+s*.33,.158,9.29+.76*k,x+s*.33,.649,9.29-.76*k,.029,steel);
        }
        b(x+s*.39,.59,9.29,.063,.08,2.12,steel);
        for(const k of side)t(x+s*.391,.609,9.29+.61*k,.018,.39,steel,6);
        b(x+s*.391,.951,9.29,.049,.054,1.41,amber);
      }
      b(x,.66,9.29,.734,.096,2.077,teal);o(x,.789,10.02,.33,.084,.155,white,11);
    }
    sign(-10.3,2.18,10.857,3.88,.43,'急救推床停放区',dark,white,pi,'STRETCHERS');
    sign(10.4,2.18,10.857,4.34,.43,'急诊医学科    ·    24 小时',teal,white,pi,'EMERGENCY DEPARTMENT');
    for(const s of side)plant(s*13.94,0,10,.86);
  }
  function washroom(x){
    // 卫浴朝向病房内，过道连续且担架可以进入病房。
    wall(x-1.28,-3.46,.13,2.94);wall(x+.67,-4.92,1.26,.13);
    b(x-.6,2.26,-4.92,1.32,H-2.26,.157,wood);
    sign(x-.6,2.32,-5.003,1.31,.3,'卫生间',teal,white,pi);
    const u=x-.591;
    turn(u,0,-2.693,[[.19,0,pearl],[.162,.18,pearl],[.26,.35,white],[.275,.399,white],
      [.194,.411,steel],[.157,.258,pearl],[0,.232,'#7fa5b9']],16,1.29);
    b(u,.25,-2.298,.544,.511,.183,white);b(u,.745,-2.32,.118,.021,.066,steel);
    stop(u,-2.588,.57,.827);
    for(const k of side)b(u+k*.348,.695,-2.74,.047,.053,.788,amber);
    basin(x+.64,-4.538);
    flat(x,.002,-3.5,2.41,2.64,'#d1e2df');
  }
  function windowBay(x){
    // 内嵌窗景浅景深层叠，无外部贴图，保留不透光的外墙。
    const z=-10.588;
    b(x,.91,z-.12,1.9,2.12,.05,steel);
    b(x,1,z-.086,1.74,1.963,.03,'#abdeeb');
    for(let i=0;i<9;i++){
      const u=x+(i-4)*.192,h=.56+Math.sin(i*8.42+x)*.327;
      b(u,1,z-.059,.172,h,.031,i%2?'#92b8c8':'#dbd0bd');
      for(let j=1;j<h/.117;j++)b(u,1+.114*j,z-.037,.129,.041,.026,'#7b9ab0');
    }
    b(x,1,z,.039,2,.04,white);b(x,.88,z,2.07,.072,.43,white);
    for(const s of side){
      for(let i=0;i<5;i++)t(x+s*(.89+i*.061),.69,z+.186+.051*(i%2),.054,2.534,i%2?'#96c8c8':'#90b6bc',7);
      b(x+s*.967,1.51,z+.238,.42,.154,.089,wood);
    }
    b(x,3.19,z+.193,2.53,.089,.1,wood);
  }
  function inpatient(){
    for(const x of [-7.5,0,7.5])wall(x,-6.5,.149,9);
    for(let i=0;i<4;i++){
      const x=-11.25+i*7.5;
      wall(x-2.865,-2,1.77,.14);wall(x+1.94,-2,3.62,.14);
      entry(x-.925,-2,2.11,'0'+(i+1)+'  病房','WARD    /    0'+(2*i+1)+' – 0'+(2*i+2));
      washroom(x+2.39);
      picture(x-3.606,-7.581,pi/2,i);
      bed(x-2.06,-9.444,'0'+(i*2+1));bed(x+.929,-9.444,'0'+(i*2+2));
      curtain(x-.518,-9.192,3.48);
      windowBay(x+2.514);
      // 衣柜与患者物品
      b(x-3.19,0,-3,.868,2.39,1.69,wood);
      stop(x-3.19,-3,.868,1.69);
      for(let j=0;j<2;j++){
        b(x-2.743,.087,-3.398+j*.79,.036,2.23,.758,'#efd4b9');
        b(x-2.705,.94,-3.107+j*.18,.037,.36,.027,steel);
      }
      if(i%2===0)cart(x-3.05,-5.49);
      // 病房门旁床位卡，通道两端标示楼层
      b(x+.987,1.36,-1.894,1.16,.532,.07,teal);
      for(let k=0;k<2;k++)sign(x+.987,1.395+.24*k,-1.856,1.109,.218,'0'+(i*2+2-k)+'床   住院病区',white,teal);
      sign(x+2.173,2.089,-1.882,.895,.367,'0'+(i+1),teal,white);
    }
    point('rest',2.03,-7.46,'病房休息',1.94);
    point('wash',6.51,-3.64,'洗手整理',1.16);
    // 南侧家属等候区与配液工作间
    for(const x of [-5,7])wall(x,6.5,.168,8.94);
    header(-9.8,2.54,3.79,'家属休息区','FAMILY LOUNGE');
    seats(-9.94,3.77,6,false,3);seats(-9.94,7.06,6,false,5);
    for(const x of [-13.77,-6.22])plant(x,0,3.62,.96);
    for(const x of [-12,-9.91,-7.82]){
      t(x,.003,5.36,.261,.04,steel);t(x,0,5.36,.061,.456,dark);t(x,.459,5.36,.506,.063,wood);
      stop(x,5.36,.92,.92);plant(x,.522,5.36,.236);
    }
    wall(8.02,2,2.04,.131);wall(13.23,2,3.54,.131);
    entry(10.25,2,2.42,'治疗室','TREATMENT');
    sign(10.25,2.585,1.863,2.6,.45,'治疗室',teal,white,pi,'TREATMENT');
    cart(8.156,4.2);cart(13.13,5.83);
    for(const u of [8.93,11.03,13.13]){
      b(u,0,9.66,1.97,2.53,.67,pearl);stop(u,9.66,1.97,.67);
      for(let i=0;i<5;i++){
        b(u,.861+.337*i,9.31,1.91,.296,.071,steel);
        for(let j=0;j<9;j++)b(u+(j-4)*.191,.873+.337*i,9.287,.146,.141+.072*(j%2),.127,[mint,white,amber][(i+j)%3]);
        b(u,.867+.337*i,9.198,1.92,.049,.055,white);
      }
      b(u,.726,9.209,1.964,.089,.379,wood);
    }
    staff(12.7,8.24,pi,true);
  }
  if(customLayout)customLayout({flat,wall,shade,entry,header,staff,computer,bed,curtain,cart,windowBay,seats,point,basin});
  else if(ward)inpatient();else emergency();
  finish();
  function finish(){
    if(!monitors.length)return;
    const marker=new T.InstancedMesh(new T.SphereGeometry(.011,5,4),new T.MeshBasicMaterial({color:0x99ffbd}),monitors.length);
    marker.frustumCulled=false;I.root.add(marker);
    const matrix=new T.Matrix4();
    I.tick((dt,time)=>{
      monitors.forEach(([x,y,z],i)=>{
        const a=26*((time+i*.22)%1),k=Math.floor(a),t=a-k;
        const h=pulse[k%pulse.length]*(1-t)+pulse[(k+1)%pulse.length]*t;
        marker.setMatrixAt(i,matrix.makeTranslation(x+.0131*a,y+h,z));
      });
      marker.instanceMatrix.needsUpdate=true;
    });
  }
  return {spawn:[0,8,pi],bounds:[-14.7,-10.7,14.7,10.7],points};
}

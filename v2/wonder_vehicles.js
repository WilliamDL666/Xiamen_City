// 真正载人的吊篮和马车。原点设在地板下缘，局部 +Z 为乘客前方。
import {PI,TAU,sin,cos,range,gold,pearl,coral,navy,star,loop,arc,wonderKit} from './wonder_kit.js?v=1012';
import {aerostat} from './wonder_sky.js?v=1012';
import {badge,light,gilt} from './wonder_trim.js?v=1012';
import {rabbit} from './wonder_landmarks.js?v=1012';

const rose='#b9345b',honey='#e99143',chestnut='#733334';
function stitchedSeat(b,x,y,z,w,d,c){
  b.box(x,y-.39,z,w-.06,.33,d,navy);
  b.box(x,y-.186,z,w,.09,d+.021,gold,0,.28);
  b.orb(x,y-.102,z,w*.587,.129,d*.63,c,20,.17);
  b.orb(x,y+.135,z-.223,w*.584,.276,.112,gold,20,.28);
  b.orb(x,y+.137,z-.202,w*.571,.25,.118,c,20,.24);
  for(let i=-3;i<=3;i++)b.ball(x+i*w*.125,y+.22,z-.094,.018,gold,6,.41);
  for(let i of [-1,1]){
    b.orb(x+i*w*.51,y-.052,z,.091,.155,d*.59,c,11,.18);
    b.bar([x+i*w*.48,y+.161,z-.18],[x+i*w*.48,y+.161,z+.191],.035,gold,7,.45);
    b.tube(x+i*w*.48,y-.15,z+.191,.032,.32,gilt,7);
    b.ball(x+i*w*.48,y+.16,z+.191,.048,gold,8,.51);
  }
}
function lantern(b,x,y,z,s){
  b.at(x,y,z,0,s,()=>{
    b.turn(0,0,0,[[0,0,navy],[.086,0,gold],[.113,.04,navy],[.093,.065,gilt],[.12,.221,pearl],[.092,.253,light],[.136,.259,navy],[.073,.303,gold],[.049,.351,gilt],[0,.375,gold]],10,1,.56);
    for(let j=0;j<4;j++){
      const a=j*PI/2;
      b.bar([.091*sin(a),.061,.091*cos(a)],[.117*sin(a),.254,.117*cos(a)],.012,navy,4)
    }
    b.glow(0,.145,0,.839,gold,.697);
  })
}
function gondola(b,colors){
  const [hue,trim]=colors;
  // 织条沿八边形逐排交错，四个角给吊索留出圆弧。
  b.lod(39);
  const foot=[[.78,.934],[1.044,.68],[1.044,-.68],[.78,-.934],[-.78,-.934],[-1.044,-.68],[-1.044,.68],[-.78,.934]];
  const v=(i,h,s=1)=>[foot[i%8][0]*s,h,foot[i%8][1]*s];
  const rim=(h,s,r,c,e=0)=>b.path(range(9,i=>v(i,h,s)),r,c,7,e);
  b.panel(foot.map(([x,z])=>[x,.155,z]),'#93512e');
  b.panel(foot.map(([x,z])=>[x,.014,z]),chestnut);
  rim(.079,.934,.094,navy);
  rim(.082,1,.065,gilt,.39);
  for(let j=0;j<8;j++){
    b.panel([v(j,.065,.981),v(j+1,.065,.981),v(j+1,.826),v(j,.826)],j%2?chestnut:'#a95d2d',.88,.16);
    if(!b.far){
      const steps=j%2?4:16;
      for(let h=0;h<10;h++){
        const y=.149+h*.061;
        const l=1-.019*(1-y);
        const row=range(steps+1,i=>v(j,y,l).map((u,k)=>u+(v(j+1,y,l)[k]-u)*i/steps+(k===1?0:.018*Math.sign(u)*cos((i+h)*PI))));
        b.path(row,.032,h%2?'#ca7030':'#e99b45',5,.18);
      }
    }
    b.bar(v(j,.061),v(j,.813,1.023),.051,chestnut,6,.1)
  }
  if(!b.far){
    for(let i=-7;i<=7;i++)b.box(i*.128,.154,0,.122,.018,Math.abs(i)<7?1.82:1.57,i%2?'#b76b3e':'#cc8050');
    b.disk(0,.177,0,.546,trim,18);
    b.path(loop(0,.182,0,.494),.015,gold,5,.53)
  }
  rim(.745,1.006,.062,hue,.36);
  rim(.819,1.013,.044,gold,.77);
  rim(.874,1.011,.061,chestnut,.16);
  for(let j=0;j<4;j++){
    const a=PI/4+j*PI/2,u=sin(a),w=cos(a),x=u*1.311,z=w*1.155;
    b.tube(x,.034,z,.071,2.323,navy,8);
    for(const y of [.74,.898,1.059,2.211])b.tube(x,y,z,.084,.054,gold,9,1,.61);
    b.ball(x,2.368,z,.093,gold,9,.46);
    for(const h of [-.25,.25]){
      const end=[1.023*sin(a+h),3.558,1.023*cos(a+h)];
      b.bar([x,2.348,z],end,.022,navy,6,.18);
      b.bar([x,2.336,z],end.map((p,i)=>i===1?p:p*.958),.012,gold,5,.58);
    }
    b.at(x,0,z,a,1,()=>{
      b.orb(0,.381,.176,.156,.213,.129,pearl,9,.21);
      b.box(0,.527,.171,.119,.058,.126,hue);
      b.path([[-.067,.582,.171],[0,.835,.125],[.067,.582,.171]],.018,gilt);
      if(j===0||j===3)lantern(b,0,1.116,.056,.942)
    });
    b.at(0,0,0,j*PI/2,1,()=>{
      const d=j%2?1.043:.935;
      b.orb(0,.469,d+.02,.276,.274,.057,gold,14,.51);
      b.orb(0,.469,d+.067,.234,.232,.038,trim,14,.38);
      b.relief(0,.477,d+.113,star(.179),.029,pearl,1.2);
      if(!b.far)for(let s of [-1,1]){
        const x=s*.458;
        b.box(x,.127,d+.014,.069,.613,.033,chestnut);
        for(let h of [.206,.609])b.ball(x,h,d+.046,.028,gold,7,.76);
      }
      const edges=j%2?.821:.921;
      b.bar([-edges,2.336,j%2?.928:.817],[edges,2.336,j%2?.928:.817],.036,gilt,6,.44);
    })
  }
  // 顶架、铜管、阀、燃烧筒。
  for(const i of [-1,1])for(const j of [-1,1])b.bar([i*.93,2.345,j*.813],[i*.194,2.412,j*.184],.031,navy,6);
  b.tube(0,2.366,0,.32,.152,navy,16);
  b.tube(0,2.506,0,.304,.07,gold,16,1,.55);
  b.tube(0,2.576,0,.23,.085,coral,16,1,.96);
  b.path([[.953,.318,-.78],[.97,2.09,-.775],[.867,2.31,-.742],[.19,2.394,-.14]],.021,honey,6,.42);
  b.tube(0,2.334,0,.147,.032,gilt,14);
  b.orb(0,2.33,0,.127,.024,.127,light,12,.78);
  stitchedSeat(b,0,.606,-.367,1.126,.489,hue);
  if(!b.far){
    // 篮沿的铜质罗盘，在第一人称下可见。
    b.tube(-.471,.22,.787,.045,.654,navy,7);
    b.tube(-.471,.886,.787,.156,.069,gilt,20);
    b.disk(-.471,.958,.787,.134,pearl,16,1,.43);
    for(let j=0;j<12;j++)b.ball(-.471+.111*sin(j*PI/6),.964,.787+.111*cos(j*PI/6),.009,navy,5);
    b.panel([[-.503,.967,.773],[-.413,.967,.876],[-.443,.967,.774]],rose);
    b.panel([[-.503,.967,.773],[-.537,.967,.698],[-.443,.967,.774]],navy);
    b.ball(-.471,.975,.787,.022,gold,7,.67);
  }
}

export function balloonPier(kit,x,z){
  const {p,stamp}=kit;
  stamp('云端码头 · 系留环',b=>{
    b.tube(0,.043,0,3.54,.086,navy,48);
    b.tube(0,.13,0,3.467,.038,gold,48,1,.44);
    b.tube(0,.168,0,3.348,.041,p[1],48,1,.21);
    b.tube(0,.209,0,3.166,.022,'#d08548',48);
    for(let i=-12;i<=12;i++)b.box(i*.244,.23,0,.234,.014,2*Math.sqrt(9.676-(i*.244)**2),i%2?'#e4a05e':'#eeb577');
    for(let i=0;i<24;i++)b.at(0,0,0,i*PI/12,1,()=>{
      b.ball(0,.203,3.397,.069,pearl,7,1.232);
      if(i%3===0){
        b.tube(0,.245,2.707,.15,.038,p[1],10);
        b.disk(0,.284,2.707,.113,gold,10,1,.82);
      }
      if(i%6===3){
        b.tube(0,.19,3.01,.157,.217,navy,10);b.tube(0,.38,3.01,.081,.522,p[0],10);
        b.tube(0,.852,3.01,.144,.083,gold,9,1,.58);lantern(b,0,.928,3.01,1.412)
      }
    });
    b.path(loop(0,.267,0,1.645),.038,pearl,7,.47)
  },x,0,z)
}
export function flyingBasket(kit,colors){
  const {stamp}=kit;
  stamp('星帆 · 球囊',b=>aerostat(b,...colors,true),0,9.678,0,.064,5.19);
  stamp('星帆 · 编织吊篮',b=>gondola(b,colors));
  stamp('星帆 · 点火',b=>{
    b.orb(0,.334,0,.151,.382,.152,'#ff803a',12,1.78);
    b.orb(.077,.216,.074,.104,.292,.123,pearl,10,2.15);
    b.orb(-.091,.17,-.076,.105,.198,.123,gold,10,2.15)
  },0,2.611,0,0,1,(o,t)=>{o.scale.y=.897+.23*sin(12.71*t)+.11*cos(t*19.64)});
}

// 南瓜瓣在窗台与窗楣之间断开，第一人称能从车厢里看到前路。
function coach(b){
  b.lod(54);
  const {at,path,bar,tube,turn,orb,ball,box,panel}=b;
  box(0,0,0,2.073,.163,3.78,navy);
  box(0,.147,0,2.162,.096,3.88,gold,0,.45);
  b.tube(0,.242,0,1.29,.069,rose,32,1.264,.29);
  b.path(loop(0,.323,0,1.036,1.334),.033,gold,6,.31);
  for(const s of [-1,1]){
    bar([-1.298,-.196,1.364*s],[1.298,-.196,1.364*s],.097,navy,9);
    bar([0,.069,1.364*s],[0,-.194,1.364*s],.139,gilt,10);
    box(1.54*s,.137,0,.565,.098,1.015,gilt,0,.25);
    box(1.59*s,.223,0,.467,.056,.917,rose);
    box(1.802*s,-.099,0,.369,.091,.891,navy);
    for(const u of [-1,1]){
      bar([1.79*s,-.109,u*.34],[1.523*s,.176,u*.34],.038,gold,6,.27);
      lantern(b,s*.956,.858,1.642*u,1.271)
    }
  }
  const v=(r,a,h)=>[r*1.463*sin(a),h,r*1.874*cos(a)];
  const shell=(a,center)=>{
    const rows=[[.51,.148],[.819,.253],[.929,.457],[.978,.741],[1,.869],[1,1.975],[.981,2.162],[.903,2.466],[.771,2.73],[.493,2.944],[.243,3.038],[0,3.054]];
    const pt=(i,j)=>v(rows[i][0]*(1+.136*sin(j*PI/4)),a+PI*j/32,rows[i][1]);
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<4;j++){
      // 两侧的踏脚位置留出登车缺口。
      if(i===4||center&&i<4)continue;
      panel([pt(i,j),pt(i,j+1),pt(i+1,j+1),pt(i+1,j)],i>4?'#ff9442':'#ea6927',.88+.244*sin(j*PI/3)+i*.009,.275)
    }
    for(const [i,j] of [[0,4],[5,11]]){
      if(!i&&center)continue;
      path(range(j-i+1,k=>pt(i+k,0)),.031,gold,6,.821)
    }
    if(!center)path(range(5,k=>pt(4,k)),.054,gold,7,.592);
    path(range(5,k=>pt(5,k)),.061,gold,7,.86)
  };
  for(let i=0;i<16;i++){
    const a=i*PI/8;
    shell(a,[3,4,11,12].includes(i));
    if(i%2){
      const cloth=i%4===3?rose:coral;
      at(...v(.976,a,0),a,1,()=>{
        tube(0,.284,0,.047,1.764,gold,9,1,.68);
        orb(0,1.651,0,.148,.382,.139,cloth,10,.228,-.039);
        orb(0,1.074,0,.128,.293,.116,cloth,10,.16,.059);
        tube(0,1.311,0,.117,.088,gold,9,1,.41);
        b.relief(0,1.363,.129,star(.103),.047,pearl,.548);
        b.relief(0,1.363,-.129,star(.094),.047,light,.548)
      })
    }
    const j=a+.196;
    ball(...v(1.044,j,1.993),.072,light,7,1.06);
    if(i%2===0&&!b.far){
      path(range(11,k=>v(.999,a+(k/10-.5)*PI/4,2.033-.138*sin(k*PI/10))),.029,rose,6,.28);
      for(let k=1;k<10;k+=2)ball(...v(.978,a+(k/10-.5)*PI/4,1.975-.151*sin(k*PI/10)),.037,pearl,7,1)
    }
  }
  stitchedSeat(b,0,.744,-.274,1.383,.581,rose);
  for(let i of [-1,1]){
    at(i*.859,.871,1.159,i*.497+PI,.328,()=>rabbit(b));
    tube(i*.859,.321,1.159,.229,.537,navy,12);
    tube(i*.859,.846,1.159,.255,.036,pearl,16,1,.38)
  }
  for(const a of [0,PI])at(0,0,0,a,1,()=>{
    b.box(0,.213,1.919,1.046,.472,.148,rose,0,.47);
    badge(b,0,.546,2.062,.268,gold)
  });
  turn(0,2.876,0,[[1.006,0,gold],[.77,.181,pearl],[.451,.333,coral],[.631,.659,gold],[.661,.741,gold],[0,.741,gilt]],16,1,.41);
  for(let j=0;j<8;j++){
    const pt=(k,h,r)=>[r*sin(k*PI/4),h,r*cos(k*PI/4)];
    panel([pt(j,3.569,.645),pt(j+.5,4.161,.741),pt(j+1,3.569,.645)],gold,1,.752);
    ball(...pt(j+.5,4.176,.745),.085,light,8,1.21)
  }
  tube(0,3.514,0,.051,1.103,pearl,6);
  for(const a of [0,PI/2])at(0,4.624,0,a,1,()=>badge(b,0,0,0,.433,gold,5));
  b.glow(0,4.589,0,1.751,gold,.62);
}
function spoke(b){
  b.path(arc(0,0,0,1,1,0,TAU,28),.107,navy,8);
  b.path(arc(0,0,0,.898,.898,0,TAU,28),.062,gold,7,.732);
  for(let j=0;j<10;j++){
    const a=j*PI/5;
    b.path([[0,0,0],[.51*sin(a+.16),.51*cos(a+.16),0],[.93*sin(a),.93*cos(a),0]],.038,pearl,5,.58);
    b.ball(.791*sin(a),.791*cos(a),0,.073,gold,7,.576)
  }
  b.ball(0,0,0,.269,gold,10,.58);
  b.relief(0,0,.234,star(.206),.056,pearl,.88)
}
export function pumpkin(kit,state){
  kit.draw('午夜的南瓜马车 · 开窗车厢',coach);
  for(let s of [-1,1])for(let j of [-1,1]){
    const r=j===1?.657:.815;
    kit.stamp('鎏金车轮',spoke,s*1.383,-.196-(.815-r)*1.09,j*1.364,s*PI/2,r,
      o=>{o.rotation.z=-s*state.travel/r})
  }
}

export function skyBalcony(kit){
  const group=new kit.T.Group(),p=kit.p;
  group.name='巡游花车 · 观景座';
  const model=wonderKit(kit.c,group,kit.n);
  model.draw('云上观景座',b=>{
    b.tube(0,-.49,0,.94,.531,p[1],20);
    b.tube(0,.041,0,.968,.064,gold,20,1,.39);
    b.tube(0,.108,0,.924,.028,pearl,20);
    stitchedSeat(b,0,.546,-.166,1.001,.406,p[0]);
    for(let j=0;j<10;j++){
      const a=j*PI/5;
      b.tube(.913*sin(a),.11,.913*cos(a),.029,.684,gilt,8);
      b.ball(.913*sin(a),.795,.913*cos(a),.061,pearl,8,1)
    }
    b.path(loop(0,.752,0,.913),.042,gold,7,.62)
  });
  kit.root.add(group);group.visible=false;
  kit.animate(model.finish());
  return group
}
export function conveyance(outer,style,x,y,z,yaw,colors){
  const group=new outer.T.Group();
  group.position.set(x,y,z);group.rotation.order='YXZ';group.rotation.y=yaw;
  const state={group,x,y,z,yaw,travel:0,colors};
  group.name=style==='coach'?'童话巡游 · 南瓜马车':'云端巡游 · 载人热气球';
  outer.root.add(group);
  const kit=wonderKit(outer.c,group,outer.n);
  if(style==='coach')pumpkin(kit,state);else flyingBasket(kit,colors);
  outer.animate(kit.finish());
  return state
}

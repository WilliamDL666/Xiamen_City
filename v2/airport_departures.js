// 高崎出发层和到达层。参考两座候机楼的公共饮水点、朝向机坪的休息躺椅和闽南特色候机区。
// https://www.xiamenairport.com.cn/lkzn/fwss-yys.aspx
// https://news.xmnn.cn/xmxw/202509/t20250906_364021.html
// https://www.investxiamen.org.cn/detail/9856.html
import {departuresDetail,concourseSeats} from './finish_transit.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
export const boardY=5.2;
const H=boardY,roof=13.05,pi=Math.PI,white='#f6f3e9',gold='#ffca58',sun='#fff1b5',silver='#a2baca',
  navy='#102942',sea='#177979',azure='#275e90',grey='#667f94',walnut='#985939',maple='#d69b61';
export function returnRamp(d,x,z){
  if(z<252||z>266)return null;
  return d.stairs.find(s=>Math.abs(x-s.x)<2.25);
}
// 地坪和结构板使用相同的分段，不跨过到达梯。
export function deck(d,emit){
  const {start,end}=d.stairs[0];
  emit(d.min,d.max,d.airside,start);emit(d.min,d.max,end,315);
  let left=d.min;
  for(const {x} of d.stairs){
    emit(left,x-2.25,start,end);left=x+2.25;
  }
  emit(left,d.max,start,end);
}
export function departures({T,d,q,clear,person,bag,shop,service,blk,plaque,tree,soffit,standAt,pos}){
  const {gates,min,max,airside:f,id,c}=d;
  const west=id==='T3',tint=west?azure:sea,span=max-min,mid=(max+min)/2,depth=302-f,cz=(302+f)/2;
  const k=fitout(T,q.root,id+' · 二层登机口'),{box:b,tube:t,beam,sign,panel}=k;
  const lower=fitout(T,q.root,id+' · 一层抵厦通道'),a=lower.box;
  const flat=(x,y,z,w,l,col)=>panel([[x-w/2,y,z-l/2],[x+w/2,y,z-l/2],[x+w/2,y,z+l/2],[x-w/2,y,z+l/2]],col);
  const floor=(x,y,z,w,h,col)=>b(x,y+.011,z,w,.014,h,col);
  // 玻璃幕墙与廊桥仅在二层开洞，底下是连续的到达廊道。
  q.box(mid,0,f,span,H-.21,.34,grey);blk(mid,f,span,.34,0,H-.25);
  let lo=min;
  for(const x of [...gates.map(g=>standAt[g.stand]),max+2]){
    const hi=x-2,w=hi-lo;
    if(w>0){
      q.box((hi+lo)/2,H,f,w,.53,.33,grey);
      clear.box((hi+lo)/2,H+.53,f,w,roof-H-.53,.044,'#a2d9ec');
      blk((hi+lo)/2,f,w,.33,H,9);
      for(let u=lo;u<hi;u+=3.14)b(u,H,f,.12,roof-H,.3,silver);
    }
    lo=x+2;
  }
  q.box(mid,roof,cz,span,.37,depth,white);soffit(mid,roof,cz,span,depth,'#cad9e2');
  for(let x=min+1;x<max;x+=1.12){
    const u=Math.sin((x-min)*.28);
    b(x,12.7+.2*u,cz,.105,.55-.2*u,depth,'#acb9c2');
  }
  for(let z=f+3;z<302;z+=7){
    b(mid,12.58,z,span,.23,.3,white);
    if(z>=251.85&&z<=266.15)continue;
    a(mid,4.68,z,span,.14,.3,silver);
    for(let x=min+3;x<max-3;x+=7.8)a(x,4.57,z,4.12,.11,.31,sun);
  }
  // 每个登机岛上方两片上扬的木色肋板。分岔柱连接光槽，门牌不会漂浮。
  function canopy(x){
    for(const s of [-1,1]){
      const edge=x+s*4.39;
      for(let j=0;j<10;j++){
        const y=10.54+j*j*.017;
        b(edge+s*(j*.47-.2),y,cz,.31,12.85-y,depth,j%3?maple:walnut);
        flat(edge+s*(j*.47-.2),y-.006,cz,.305,depth,j%3?'#dda765':'#bc7842');
      }
      b(edge-s*.54,10.32,cz,.37,.53,depth,white);
      flat(edge-s*.54,10.317,cz,.31,depth,sun);
      b(edge,10.32,cz,.55,.53,depth,tint);
      for(let z=244;z<302;z+=18){
        t(edge,H,z,.246,4.45,white,14);t(edge,H,z,.32,.77,grey,12);
        t(edge,H+.77,z,.324,.072,gold);blk(edge,z,.63,.63,H,6);
        for(const j of [-1,1])beam(edge,8.24,z,edge+j*1.38,10.87,z,.15,white,6);
        t(edge,9.26,z,.31,.32,grey);
      }
      floor(x+s*3.32,H,cz,.35,depth,'#466e86');floor(x+s*3.63,H,cz,.075,depth,'#daac64');
    }
  }
  function overhead(x,z,text,sub,w,color=navy,front=gold,h=3.42){
    b(x,H+h,z,w,1.12,.23,color);
    sign(x,H+h+.017,z+.13,w-.06,1.08,text,color,front,0,sub);
    sign(x,H+h+.017,z-.13,w-.06,1.08,'↑   国内到达  ·  扶梯',sea,white,pi,'ARRIVALS   /   DOWN TO 1F');
    for(const s of [-1,1])t(x+s*w*.37,H+h+1.09,z,.038,roof-H-h-1.09,silver,5);
    b(x,H+h-.055,z,w,.065,.246,front);
  }
  function station(g,idx){
    const x=standAt[g.stand],no=String(g.stand+1).padStart(2,'0');
    const step=d.stairs[idx],sx=step.x;
    g.arrivals=pos(sx,step.start-.75,H,1);g.landing=pos(sx,step.end+1,0,1);
    canopy(x);
    departuresDetail(k.root,x,f,H,no);
    // 门楣、验证闸机与轮椅宽通道。保留中间直通活动廊桥的行走净宽。
    b(x,H+2.76,f,4.26,roof-H-2.76,.32,white);
    for(const s of [-1,1]){
      b(x+s*1.77,H,f,.51,3.9,.55,navy);blk(x+s*1.77,f,.51,.55,H,4);
      b(x+s*1.49,H,f+.11,.064,2.71,.14,sun);
      const gate=x+s*1.29;
      b(gate,H,f+2.4,.39,.93,1.59,silver);b(gate,H+.94,f+2.4,.4,.1,1.61,navy);
      b(gate,H+.96,f+3.21,.32,.063,.053,'#66ffd0');b(gate,H+1.05,f+2.93,.31,.04,.33,'#68cae2');
      blk(gate,f+2.4,.39,1.59,H);
      for(let i=0;i<4;i++){
        const u=x+s*1.93,z=f+3.73+i*1.68;
        t(u,H+.014,z,.18,.048,grey,7);t(u,H+.06,z,.036,.87,silver,7);
        t(u,H+.895,z,.071,.124,tint,7);
        if(i)b(u,H+.89,z-.84,.028,.089,1.68,tint);
      }
      blk(x+s*1.93,f+6.25,.16,5.15,H);
    }
    plaque(x,H+2.82,f+.21,6.43,1.21,no+'    登机口','BOARDING   /   GATE  '+no,0,navy,gold);
    const u=x-7.98;
    b(u,H,f+4.21,5.28,1.09,1.12,tint);b(u,H+1.09,f+4.21,5.38,.11,1.24,white);
    blk(u,f+4.21,5.38,1.22,H);
    plaque(u,H+.21,f+4.78,4.94,.7,'厦门环岛观光  ·  XM '+no,'',0,tint);
    for(const s of [-1,1]){
      const v=u+s*1.42;
      b(v,H+1.2,f+4.19,.12,.29,.082,grey);b(v,H+1.46,f+4.19,.79,.49,.126,navy);
      b(v,H+1.58,f+4.26,.22,.12,.016,silver);person(v,f+3.05,H);
      t(u+s*2.32,H+1.2,f+4.09,.068,2.81,grey,8);
    }
    plaque(u,H+2.46,f+4.17,5.21,1.56,no+'    厦门   →   厦门','XM'+no+'   /   XIAMEN   SCENIC   FLIGHT',0,navy);
    b(u,H+3.97,f+4.1,5.37,.086,.25,gold);
    service('depart',u,f+5.79,H,'查看 '+no+' 号登机口航班','二层候机服务',2.23);
    // 广播牌、行李和等候队列。
    overhead(x,287,'↑   '+no+'     登机口','BOARDING   GATE     /    2F',7.2);
    overhead(x,254,'↑   '+no+'     厦门环岛','SCENIC FLIGHT    /    GATE '+no,6.65,tint,white);
    for(const [j,v] of [[0,-.81],[1,.64],[2,-.71],[3,.82]]){
      person(x+v,f+5.15+j*1.25,H,pi);
      if(j%2===0)bag(k,x+v-.68,f+5.31+j*1.25,H,j+idx);
    }
    // 绿色标识为到达通道。楼板真实留洞，两侧实体栏板防止从楼上踩空。
    const {start,end}=step,len=end-start;
    for(let j=0;j<32;j++){
      const y=(32-j)/32*H,z=start+(j+.5)*len/32;
      b(sx,0,z,4.49,y,len/32+.005,'#63788b');
      b(sx,y,z+.18,4.48,.013,.056,'#d9c08b');
    }
    for(const s of [-1,1]){
      const u=sx+s*2.24;
      b(u,0,(start+end)/2,.16,H+1.04,len,white);
      b(u,H+.96,(start+end)/2,.19,.105,len,navy);
      beam(u-s*.17,H+.83,start,u-s*.17,.83,end,.064,sea);
      blk(u,(start+end)/2,.18,len,0,H+1.2);
    }
    b(sx,H,end,4.42,1,.16,white);b(sx,H+1,end,4.56,.088,.18,navy);blk(sx,end,4.5,.18,H);
    b(sx,H+3.05,start,5.51,1.02,.21,sea);
    sign(sx,H+3.07,start-.117,5.46,.98,'↘   国内到达   1F',sea,white,pi,'ARRIVALS   /   BAGGAGE');
    sign(sx,H+3.07,start+.117,5.46,.98,'↑   行李提取   1F',sea,white,0,'BAGGAGE   CLAIM');
    for(const s of [-1,1])t(sx+s*2.16,H+4.06,start,.04,roof-H-4.06,grey);
    for(const z of [272,293,301]){
      a(x,3.03,z,6.8,1.02,.18,sea);lower.sign(x,3.05,z-.109,6.75,.97,'↑    行李提取   ·   到达',sea,white,pi,'BAGGAGE CLAIM    /    EXIT');
      for(const s of [-1,1])lower.tube(x+s*2.1,4.05,z,.04,.74,grey,5);
    }
    a(x,.01,cz,5.55,.006,depth,'#65968e');
    for(const s of [-1,1])a(x+s*2.51,.018,cz,.057,.011,depth,'#cce3ca');
    for(let z=270;z<=298;z+=6)for(const s of [-1,1])
      a(x+s*.34,.024,z,.88,.01,.142,'#e2ecda',s*.59);
    for(const s of [-1,1]){
      const side=x+s*3.54;
      for(let z=238;z<302;z+=15){
        lower.tube(side,0,z,.27,4.83,white);lower.tube(side,0,z,.32,.69,grey);blk(side,z,.55,.55,0,4.6);
      }
      for(let j=0;j<6;j++){
        person(x+s*(2.12+j%2*.39),273+j*4.41+s,0,0);bag(lower,x+s*1.48,273+j*4.41+s,0,j);
      }
    }
  }

  // 朝向机坪的成组座椅，板凳下共用钢梁和电源盒，边桌放随身小件。
  function seats(x,z,n,j,k,h){
    concourseSeats(k.root,x,z,n,h,j);
    const w=.81*n,B=k.box,base=j%2?'#205579':'#256964';
    B(x,h+.018,z,w,.012,.9,'#989895');B(x,h+.28,z,w,.132,.22,grey);
    for(const s of [-1,1])B(x+s*w*.34,h,z,.13,.335,.58,navy);
    for(let i=0;i<n;i++){
      const u=x+.81*(i-(n-1)*.5),cl=i===0&&j%3===0?'#c8853a':base;
      B(u,h+.408,z,.752,.134,.63,cl);B(u,h+.52,z+.273,.746,.61,.127,cl);
      B(u,h+1.08,z+.219,.742,.124,.158,'#507d96');
      B(u-.394,h+.44,z,.048,.207,.073,grey);B(u-.394,h+.65,z,.071,.061,.59,navy);
    }
    B(x+w*.5,h+.36,z,.21,.46,.56,white);B(x+w*.5,h+.82,z,.214,.03,.64,navy);
    for(const s of [-1,1])B(x+w*.5,h+.854,z+s*.099,.057,.012,.083,'#82d7ea');
    blk(x,z,w+.28,.78,h);
    if(j%4!==0)person(x-.405,z,h,pi,true);
    if(j%2===0)person(x+1.215,z,h,pi,true);
    if(j%3===0)bag(k,x+1.91,z-.84,h,j);
  }
  function amenity(x,z,j){
    b(x,H,z,5.48,2.96,1.23,j%2?walnut:tint);blk(x,z,5.49,1.31,H);
    plaque(x,H+2.54,z+.627,5.54,.78,'饮用水   /   充电站','WATER    /    POWER',0,navy);
    plaque(x,H+.59,z-.64,4.95,1.84,j%2?'海上花园  ·  厦门':'厦门高崎国际机场','XIAMEN    /    '+id,pi,tint);
    for(const side of [-1,1]){
      const u=x+side*1.18;
      b(u,H+.17,z+.65,1.74,2.12,.37,silver);
      b(u,H+1,z+.85,1.56,.89,.08,navy);
      b(u,H+.97,z+.92,1.55,.069,.37,white);
      for(const s of [-1,1]){
        b(u+s*.36,H+1.65,z+.97,.14,.21,.23,grey);
        b(u+s*.36,H+1.96,z+.86,.27,.18,.067,s>0?'#f76050':'#419bd3');
      }
    }
    service('water',x,z+2.12,H,'接一杯饮用水','免费自助饮水',2);
  }
  for(const [i,g] of gates.entries()){
    station(g,i);
    const x=standAt[g.stand];
    for(const side of [-1,1]){
      const u=x+side*8.32;
      for(let j=0;j<8;j++){
        const z=274+j*3.28;
        seats(u,z,7,i+j+(side>0?1:2),k,H);
        if(j===1||j===5){
          tree(x+side*4.91,z+1.62,H,1.08,k);
          blk(x+side*4.91,z+1.62,.79,.79,H);
        }
      }
      for(let j=0;j<4;j++)seats(u,274+j*5.4,6,j,lower,0);
      if(side<0)for(let j=0;j<5;j++)seats(u,251+j*3.67,6,i+j,k,H);
      if(side>0){
        for(let j=0;j<4;j++){
          const v=u+(j-1.5)*1.45,color=['#2f7781','#b7684f','#cf8f3c','#536e9f'][j];
          b(v,H+.14,f+4,1.28,.38,1.89,color);
          b(v,H+.49,f+4.72,1.28,.59,.46,color);
          b(v,H+.92,f+4.58,1.06,.25,.33,white);
        }
        blk(u,f+4,5.91,1.96,H);
        service('rest',u,f+5.98,H,'看飞机 · 躺椅休息','免费休息 15 分钟',2.85);
      }
    }
    const u=x+16.4;
    amenity(u,278,i);
    for(const z of [249,262,287]){
      seats(u,z,8,i+2,k,H);seats(u,z+3,8,i,k,H);
      if(z>260)seats(u,z+7,8,i+1,k,H);
    }
    shop(x+21.5,301,H,west?'闽南食集':'海风咖啡',west?'scm':'tea',-1,k);
    for(const s of [-1,1]){
      tree(x+21.5+s*5.94,298.3,H,1.32,k);
      blk(x+21.5+s*5.94,298.3,1,1,H);
    }
    // 视平线高度的木纹候机屏风、立式航显和安检后分流指引。
    for(const side of [-1,1]){
      const cx=x+side*5.9;
      b(cx,H,301,2.48,3.35,.48,navy);blk(cx,301,2.48,.49,H);
      b(cx,H+3.34,301,2.54,.104,.56,gold);
      const no=String(g.stand+1).padStart(2,'0');
      sign(cx,H+1.46,301.255,2.42,1.79,no,navy,gold);
      sign(cx,H+.59,301.26,2.41,.77,'登机口',tint,white,0,'BOARDING GATE');
      sign(cx,H+1.4,300.743,2.41,1.59,no,navy,gold,pi);
      for(let j=-3;j<=3;j++)b(cx+j*.31,H+.1,301.26,.104,.37,.07,maple);
    }
    for(const z of [273,286.5,295.8]){
      tree(x+11.98,z,0,1.1,lower);tree(x-7.76,z,0,1.2,lower);
    }
    overhead(x,303,'↑   '+String(g.stand+1).padStart(2,'0')+'  登机口','BOARDING  GATE    /    2F',6.71);
  }
  if(west){
    for(const z of [240,251,262,273,284,295]){
      for(let x=min+7;x<-80;x+=9)seats(x,z,8,Math.floor(z),k,H);
    }
    shop(-95,302,H,'鹭岛茶室','tea',-1,k);
  }
  overhead(c,313,west?'←   01    02     ·    03  →':'←   04    ·    05  →','二层出发   /   DEPARTURES',10);
  k.flush();lower.flush();
  d.showDeck=(x,z,y)=>{
    const inside=x>min&&x<max&&z>f&&z<341;
    // 楼板挡住整层时不画另一层的陈设。靠近到达梯仍保留两层，避免穿过楼梯时突然空白。
    const opening=z>=246&&z<=271&&d.stairs.some(s=>Math.abs(x-s.x)<7);
    k.root.visible=!inside||opening||y>3.65;
    lower.root.visible=!inside||opening||y<7.05;
  };
}

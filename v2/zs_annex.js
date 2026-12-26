// 湖滨南路总院附楼，游戏分区适配 30×22 米。展览年份据医院简介及院史。
// https://www.xmuzsh.cn/yygk/zsjj.htm   https://www.xmuzsh.cn/yygk/yyls/yyls.htm
import {chair as diningChair,nearestSeat,seatAt} from './meal_seats.js?v=1012';
import {dishTargets,pointToOrder} from './sample_aim.js?v=1012';

// 桌面、座垫位置取自下方餐桌模型，保留两位原有食客及他们的餐盘。
export const serviceLunch=[['香菇鸡肉饭',12,22],['青菜瘦肉粥',8,16],['海鲜面线',10,18]];
export function lunchSeats(x,z){
 const seats=[];
 for(const u of [-1,1])for(const side of [-1,1]){
   if(z<1&&u<0&&side>0)continue;
   seats.push(diningChair(x+u*.58,z+side*.94,side===1?Math.PI:0,.506,.827,.692,side*u))
 }
 return seats
}
function lunchRoom(ctx,I,points,seats){
 const {X,Y,Z}=I.s;
 const options=serviceLunch.map(([n,p,st])=>({n,p,st,id:n,kind:'food',key:'zsMeal',cd:90}));
 const world=(x,z)=>[x+X,z+Z];
 const menu=(seat,aim)=>ctx.tablePlay.menu('中山食坊',options,{seat:seatAt(seat,world,Y),aim});
 const samples=[];
 for(const i of [0,1,2]){
   const x=9.42+(i-1)*2.78;
   for(const dx of [-.8,0,.8])samples.push([x+dx,2.04,-6.27,i,.56]);
   samples.push([x,1.684,-5.557,i,.369])
 }
 for(let j=0;j<10;j++)samples.push([5.42+j*.89,1.201,-6.15,j<3?0:j<7?1:2,.585]);
 const target=dishTargets(X,Y,Z,0,samples);
 for(const i of [0,1,2]){
   const x=9.42+(i-1)*2.78;
   const take=()=>{
     const seat=nearestSeat(seats,ctx.__P.x-X,ctx.__P.z-Z);
     const pick=take.aim();
     menu(seat,pick<0?i:pick)
   };
   pointToOrder(ctx,take,options,target);
   points.push({id:'food',x,z:-4.47,r:2.22,label:options[i].n+' · 选餐入座',take})
 }
 for(const seat of seats)I.act(seat.x,seat.z,'中山食坊 · 坐下点餐',()=>menu(seat,-1),1.415)
}

export function buildAnnex(ctx,I,room){
  const history=room==='history',P=Math.PI,H=history?4.7:4.26,points=[];
  const {box:b,tube:t,turn,oval:o,beam,panel,sign,stop,plant,person}=I;
  const milk='#fff9ec',steel='#a4b7c1',ink='#203947',gold='#e9b66f',pine='#166361',ice='#dce7e7';
  const trim=history?'#764132':'#177b80',oak=history?'#b8744e':'#e7bb89',walnut='#61392f',deep=history?'#49302f':'#14445d';
  const point=(id,x,z,label,r=1.68)=>points.push({id,x,z,label,r});
  const flat=(x,y,z,w,d,c)=>panel([[x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2]],c);
  const shade=(x,z,w,d)=>turn(x,.007,z,[[w*.6,0,'#dacbbb',1.03],[w*.43,.001,'#af9e8f'],[0,.002,'#665947']],12,d/w);
  const visitor=(x,z,v,ry=0,sit=false)=>{
    person(x,z,v,ry,sit,0);
    if(!sit){shade(x,z,.8,.55);stop(x,z,.34,.36,1.75);}
  };
  const pot=(x,z,k=1.4)=>{shade(x,z,k,k);plant(x,.014,z,k);stop(x,z,k*.62,k*.62,k);};
  function board(x,z,w,cn,en,col=trim,y=2.54){
    b(x,y,z,w,.69,.16,col);sign(x,y+.018,z+.092,w-.05,.646,cn,col,milk,0,en);
    sign(x,y+.018,z-.092,w-.05,.646,cn,col,milk,P,en);
    for(const s of [-1,1])t(x+s*w*.39,y+.68,z,.021,H-y-.68,steel,7);
    b(x,y,z,w,.033,.18,gold);
  }
  // 两组走道嵌条分别引向办事窗口和用餐区。
  if(!history){
    for(const [x,len,c]of [[-3.39,11,trim],[9.36,9.9,'#b27d46']]){
      const h=x<0?-1:.88;
      flat(x,.008,8-len/2,.129,len,c);
      flat(x/2,.008,8+h*.108,Math.abs(x)+.07,.128,c);
      for(const sign of [-1,1])b(x+sign*.19,.01,8-len+.19,.102,.011,.58,c,-sign*.74);
    }
  }else{
    for(const s of [-1,1]){
      flat(4.89*s,.01,.1,.069,17.67,'#ab744c');
      flat(5.08*s,.01,.1,.032,17.67,'#ab744c');
    }
    flat(0,.01,8.92,10.21,.066,'#ab744c');
    for(const r of [1.19,1.08])turn(0,.017,4.58,[[r,0,gold],[r-.054,.001,'#a16742']],32);
    for(let i=0;i<8;i++)b(.54*Math.cos(i*P/4),.021,4.58+.54*Math.sin(i*P/4),.61,.01,.069,oak,-i*P/4);
  }
  // 石材拼花与木饰面的分缝、墙脚阴影、隐藏式灯槽。
  flat(0,0,0,30,22,history?'#ead6b9':'#eae7df');
  flat(0,H,0,30.4,22.4,history?'#d5b99b':'#e6e5df');
  for(let j=-14;j<=14;j+=1.25)flat(j,.001,0,.012,22,history?'#d2b698':'#cdcfc9');
  for(let j=-10;j<11;j+=1.25)flat(0,.002,j,30,.011,history?'#d2b698':'#cdcfc9');
  for(const s of [-1,1]){
    b(s*15,0,0,.26,H,22.4,milk);b(0,0,s*11,30.2,H,.27,milk);
    b(s*14.83,.04,0,.127,.93,22,oak);b(0,.04,s*10.84,30,.93,.124,oak);
    for(const [y,h,c]of [[.01,.14,deep],[.94,.041,gold],[1,.091,trim],[H-.26,.27,deep]]){
      b(s*14.78,y,0,.2,h,22,c);b(0,y,s*10.77,30,h,.2,c);
    }
    for(let j=0;j<4;j++){
      flat((14.61-j*.11)*s,.004,0,.11,21.6,['#aa947f','#baa992','#cfbfa9','#ddd0b8'][j]);
      flat(0,.005,(10.66-j*.11)*s,29.4,.11,['#aa947f','#baa992','#cfbfa9','#ddd0b8'][j]);
    }
    flat(13.86*s,.006,0,.062,20,trim);flat(0,.006,s*9.97,27.75,.066,trim);
    for(let k=-4;k<=4;k++){
      const x=k*3.1;
      b(x,1.1,s*10.81,.044,H-1.39,.11,history?oak:ice);
      b(s*14.81,1.1,k*2.22,.11,H-1.39,.043,history?oak:ice);
    }
    for(let k=0;k<2;k++)flat(s*(13.97-.19*k),H-.076,0,.119,21.4,'#fffbd3');
    flat(0,H-.085,s*10.25,27.84,.12,'#fffbd3');
    if(s<0)continue;
    // 木格侧窗保留窗框厚度与两层内侧挑台。
    for(const z of [-7.63,-3.7,.23,4.16,8.09]){
      b(14.764,1.11,z,.15,2.32,3.58,deep);
      b(14.67,1.19,z,.064,2.16,3.41,'#b0dde9');
      b(14.618,1.18,z,.07,.99,3.42,'#5d9da8');
      for(let k=0;k<8;k++){
        const h=.37+.85*Math.abs(Math.cos(k*3.8+z));
        b(14.574,1.19,z-1.47+k*.423,.032,h,.417,k%3?'#87acb7':'#ebddc0');
      }
      for(const d of [-.89,.89])b(14.527,1.12,z+d,.122,2.27,.054,milk);
      b(14.484,2.72,z,.18,.07,3.44,milk);b(14.49,1.072,z,.56,.082,3.77,oak);
      for(let k=0;k<4;k++)b(14.46,3.42-k*.086,z,.19,.059,3.68,milk);
      b(-14.72,1.32,z,.17,1.94,2.83,oak);b(-14.565,1.4,z,.15,1.77,2.67,history?'#8c4637':ice);
      sign(-14.46,1.78,z,2.52,.89,history?'仁心 · 仁术':'便民服务',history?'#8c4637':ice,history?gold:trim,P/2,history?'ZHONGSHAN':'PATIENT SERVICES');
    }
  }
  for(let i=-4;i<=4;i++){
    const x=i*3.06;
    b(x,H-.087,0,.091,.087,21.71,history?oak:steel);
    for(let z=-8;z<=8;z+=4){
      if(history&&Math.abs(i)<2&&Math.abs(z)<6)continue;
      flat(x+.34,H-.061,z,.39,1.49,history?'#fff1c9':'#fffffb');
      flat(x-.34,H-.061,z,.39,1.49,history?'#fff1c9':'#fffffb');
    }
  }
  // 出口设在出生点身后。电梯与院内楼层面板共用交互。
  b(0,0,10.56,5.3,3.35,.22,deep);
  for(const x of [-1.84,-.62,.62,1.84]){
    b(x,.04,10.391,1.15,2.58,.14,'#99c5d3');b(x,1.15,10.293,1.17,.22,.08,trim);
    b(x,2.34,10.29,1.15,.04,.09,ice);
  }
  sign(0,2.73,10.42,4.97,.56,'出 口    EXIT',pine,milk,P);
  point('exit',0,9.78,'返回医院广场',1.43);
  b(-11.8,.02,-10.1,5.34,H-.03,1.21,history?walnut:'#c3c7c5');stop(-11.8,-10.04,5.48,1.63,H);
  for(const x of [-12.95,-10.68]){
    b(x,.04,-9.426,2.12,2.85,.16,deep);
    for(const j of [-1,1]){
      b(x+j*.475,.06,-9.31,.936,2.61,.135,steel);
      b(x+j*.47,2.49,-9.235,.91,.049,.019,ice);
    }
    sign(x,2.89,-9.457,1.23,.379,'▲   1F',ink,gold);
  }
  b(-11.82,.85,-9.222,.128,.49,.107,deep);b(-11.82,1.2,-9.159,.081,.063,.044,gold);
  sign(-11.8,3.39,-9.45,4.88,.647,'院内电梯   ELEVATOR',deep,milk);
  point('lift',-11.8,-7.65,'乘电梯 · 选择楼层',2.32);
  board(-11.8,-3.82,3.2,'↑   院内电梯','ELEVATOR',deep);
  function chair(x,z,a=0,c=trim){
    const s=Math.abs(Math.sin(a))>.5;
    shade(x,z,.91,.84);stop(x,z,.64,.64,1);
    for(const u of [-.236,.236])for(const v of [-.223,.223])t(x+u,0,z+v,.028,.42,steel,6);
    b(x,.413,z,.632,.093,.62,c,a);
    b(x-.298*Math.sin(a),.49,z-.298*Math.cos(a),.613,.452,.085,c,a);
    if(s)b(x-.336*Math.sin(a),.92,z,.062,.063,.611,oak);
  }
  function sofa(x,z,w,a,c){
    const dir=Math.cos(a);
    shade(x,z,w+1,1.82);stop(x,z,w,1.1,1.02);
    b(x,.126,z,w,.245,1.09,walnut);
    b(x,.362,z,w-.21,.125,.94,c);b(x,.468,z-dir*.461,w-.16,.61,.244,c);
    for(const s of [-1,1])b(x+s*(w-.162)/2,.33,z,.166,.413,1.07,c);
    for(let j=1;j<4;j++)b(x+(j/4-.5)*(w-.23),.494,z-dir*.345,.01,.55,.058,walnut);
  }
  function windowDesk(x,z){
    b(x,.007,z,2.59,.944,.75,milk);b(x,.928,z,2.67,.084,.89,trim);
    b(x,.1,z+.385,2.39,.647,.034,oak);b(x,.03,z+.398,2.58,.086,.046,deep);
    b(x+.54,1.02,z,.37,.024,.18,steel);b(x+.54,1.027,z,.079,.194,.07,steel);
    b(x+.54,1.16,z,.698,.429,.085,ink);b(x+.54,1.174,z+.047,.656,.39,.008,'#1c5875');
    b(x+.54,1.42,z+.058,.61,.039,.018,'#93efd2');
    for(let j=0;j<4;j++)b(x+.54,1.377-j*.049,z+.057,.56,.016,.016,ice);
    b(x-.51,1.022,z+.19,.273,.12,.404,ink);b(x-.51,1.14,z+.26,.225,.022,.187,'#6ebfc2');
    b(x-.72,1.019,z-.118,.392,.047,.183,milk);b(x-.611,1.068,z-.145,.149,.015,.08,gold);
  }
  function service(){
    // 三联窗口、半高隔板、叫号屏、文书及自助区。
    const x=-3.39;
    b(x,.015,-10.54,10.78,H-.16,.53,oak);
    for(let i=0;i<49;i++)b(x-5.28+i*.22,.13,-10.244,.034,3.91,.093,'#c69162');
    for(const dx of [-2.72,0,2.72]){b(x+dx,1.15,-10.14,2.45,.92,.17,milk);b(x+dx,1.98,-10.021,2.37,.068,.072,trim);}
    b(x,2.79,-6.27,9.91,1.47,1.96,milk);
    flat(x,2.739,-6.28,9.76,1.97,'#ffedc9');b(x,2.79,-5.24,9.91,.092,.11,trim);
    sign(x,3.092,-5.23,9.43,.873,'医保与便民服务    04',trim,milk,0,'INSURANCE   /   ASSISTANCE');
    stop(x,-6.49,8.35,1.11,2.8);
    for(const [i,name]of ['咨询','医保','便民'].entries()){
      const u=x+(i-1)*2.72;
      windowDesk(u,-6.49);chair(u,-7.56,0,ink);
      if(i!==2)visitor(u,-7.57,i?4:1,0,true);
      b(u,2.167,-5.977,2.07,.562,.163,ink);
      sign(u,2.184,-5.878,2.04,.53,'0'+(i+1)+'  '+name+'   A0'+(13+i*2),ink,'#b9fff2');
      for(const j of [-1,1])t(u+.78*j,2.72,-5.976,.026,.24,steel,6);
      b(u-1.34,1,-6.52,.047,.74,.832,'#a4ced2');
      b(u-1.34,1.72,-6.52,.068,.066,.838,trim);
      shade(u,-6.48,3.1,1.54);
    }
    b(x+4.08,1,-6.52,.047,.74,.832,'#a4ced2');
    point('insurance',x,-4.96,'医保与便民服务',2.33);
    for(let j=0;j<4;j++){
      const u=x+(j-1.5)*2.72;
      for(const z of [-5.67,-3.39]){
        t(u,.02,z,.21,.066,steel,9);t(u,.09,z,.043,.803,steel,7);t(u,.86,z,.078,.14,deep,8);
      }
      b(u,.88,-4.53,.028,.077,2.33,trim);stop(u,-4.53,.156,2.42,1);
    }
    for(const sx of [-2,1])visitor(x+sx*2.33,-2.94,sx<0?9:3,P);
    for(const z of [-1.45,.67,2.79]){
      for(const i of [-2,-1,0,1,2])chair(-8.53+i*.86,z,P,i===0?'#e59c56':'#488f9a');
      visitor(-8.53+(z<0?1:-1)*.86,z,z<0?3:11,P,true);
    }
    for(let i=0;i<3;i++){
      const u=-12.74+i*1.03;
      b(u,.03,6.14,.823,1.78,.61,milk);b(u,.044,6.14,.867,.17,.673,deep);
      b(u,.93,6.522,.716,.768,.163,deep);b(u,1.081,6.617,.59,.478,.031,ice);
      for(let j=0;j<4;j++)b(u+(j%2-.5)*.283,1.114+(j>>1)*.182,6.64,.24,.144,.016,[trim,skyBlue,oak,'#77a7af'][j]);
      b(u,.827,6.52,.577,.054,.166,deep);b(u,.691,6.486,.37,.24,.037,white);
      sign(u,1.764,6.4,.827,.243,'自助打印',trim,milk);
    }
    stop(-11.72,6.14,3.1,1,2);board(-11.72,5.93,3.48,'自助服务区','SELF SERVICE');
    board(-6.8,2.18,3.91,'↑  便民服务','PATIENT SERVICES');
    for(const u of [2.71,3.17,3.63])b(u,.02,-7.39,.186,H,6.41,oak);
    b(3.1,0,-7.3,.96,1.09,6.41,trim);stop(3.1,-7.3,1.07,6.59,H);
    pot(3.17,-3.13,1.64);pot(-8.69,-6.41);pot(-13.31,4.1);pot(-6.63,8);
    canteen();
  }
  function canteen(){
    const u=9.42,seats=[];
    b(u,.045,-9.77,9.18,2.17,.96,steel);b(u,1.13,-9.12,9,.142,.52,white);
    for(let j=0;j<9;j++){
      b(5.47+j,.17,-9.16,.912,.831,.24,milk);
      b(5.47+j,.84,-9.023,.427,.046,.036,steel);
    }
    for(let j=0;j<6;j++)I.bowl(6.42+j*.51,1.227,-9.09,.18,trim);
    b(u,3.22,-7.18,10,1.02,2.49,walnut);
    b(u,3.17,-5.955,10,.089,.162,gold);
    sign(u,3.279,-5.887,8.6,.914,'中山食坊  ·  便民餐厅',walnut,milk,0,'CAFETERIA');
    for(const [i,[item,price]] of serviceLunch.entries()){
      const x=u+(i-1)*2.78;
      b(x,2.021,-6.37,2.64,.83,.142,deep);
      sign(x,2.046,-6.285,2.56,.79,item,deep,ivory,0,['SET MEAL','CONGEE','NOODLES'][i]);
      sign(x,1.674,-5.575,1.13,.217,item+'   ¥'+price,trim,milk);
      t(x,2.85,-6.37,.043,.42,steel,8);
    }
    b(u,.026,-6.18,9.37,.96,1.131,oak);b(u,.965,-6.18,9.59,.096,1.28,milk);
    for(let i=-22;i<=22;i++)b(u+i*.2,.13,-5.603,.072,.78,.055,'#ae7147');
    for(const a of [-4.62,-2.31,0,2.31,4.62])t(u+a,1.06,-5.66,.028,.603,steel,7);
    b(u,1.65,-6.09,9.43,.072,.99,steel);b(u,1.614,-5.815,9.23,.045,.147,'#ffe3a2');
    for(let i=0;i<10;i++){
      const x=5.42+i*.89;
      b(x,1.077,-6.15,.786,.066,.76,steel);
      b(x,1.142,-6.15,.70,.024,.68,'#715136');
      for(let j=0;j<9;j++){
        const u=x+(j%3-1)*.209,v=-6.15+(Math.floor(j/3)-1)*.217;
        if(i%5===0){
          o(u,1.211,v,.089,.053,.123,j%2?'#589244':'#84a33e',6);
          if(j%3===1)b(u,1.248,v,.033,.046,.112,'#efa340',.38);
        }else if(i%5===1){
          t(u,1.186,v,.089,.059,'#ead8a8',9);
          o(u,1.263,v,.048,.018,.043,'#efa934',7);
        }else if(i%5===2){
          b(u,1.171,v,.182,.132,.176,j%2?'#a14b32':'#c1673b',.23);
          b(u,1.302,v,.13,.012,.034,'#ecc38d',.23);
        }else if(i%5===3){
          o(u,1.214,v,.097,.087,.092,'#fff0d2',7);
          t(u,1.297,v,.018,.017,'#efe2ba',5);
        }else{
          o(u,1.219,v,.074,.053,.098,j%2?'#e89f42':'#f6c050',6);
          b(u,1.273,v,.062,.015,.039,'#799443');
        }
      }
    }
    stop(u,-6.2,9.55,1.29,1.73);stop(u,-9.74,9.2,1.5,2.1);
    visitor(8.01,-7.47,1);visitor(11.82,-7.37,7);
    for(const x of [6.89,11.37])for(const z of [.31,4.53,8.22]){
      seats.push(...lunchSeats(x,z));
      cafeTable(x,z);if(z<1)visitor(x-.58,z+.94,x<9?3:11,P,true);
    }
    lunchRoom(ctx,I,points,seats);
    board(u,-1.73,3.7,'↑   取餐窗口','MEAL COUNTER',walnut);
  }
  function cafeTable(x,z){
    shade(x,z,2.86,1.96);
    b(x,.743,z,2.49,.084,1.04,oak);b(x,.677,z,2.33,.083,.95,deep);
    stop(x,z,2.5,1.04,.83);
    for(const a of [-1,1]){
      b(x+a*.91,.02,z,.116,.728,.74,steel);
      for(const i of [-1,1])chair(x+a*.58,z+i*.94,i===1?P:0,history?pine:'#427d83');
    }
    b(x,.828,z,.204,.133,.153,ivory);b(x,.961,z,.15,.05,.019,milk);
    if(!history&&z<1){
      I.bowl(x-.57,.832,z+.14,.193,trim);t(x-.935,.83,z+.18,.084,.18,trim,10);t(x-.935,1.012,z+.18,.09,.013,ivory,10);
      for(const i of [-1,1])b(x-.25+i*.027,.844,z+.14,.012,.014,.37,walnut);
    }
  }
  // 院史年份与服务楼的办事窗口区分，用深木、黄铜、暖光和实体建筑剖影。
  function gallery(){
    b(0,.02,-10.41,16.53,H-.05,.649,walnut);
    for(let i=-38;i<=38;i++)b(i*.211,.069,-10.029,.122,4.52,.12,'#825241');
    b(0,2.938,-9.92,13.3,1.473,.114,deep);
    sign(0,3,-9.836,13,1.37,'中 山 印 记    ·    1928',deep,ivory,0,'XIAMEN   /   ZHONGSHAN   HOSPITAL');
    b(0,2.75,-9.794,15.48,.041,.036,gold);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*3.8;
      t(x,2.441,-9.806,.073,.331,gold,8);
      b(x,.314,-9.912,3.42,2.26,.204,gold);
      b(x,.366,-9.781,3.32,2.16,.086,ivory);
      const year=['1928','1981','1988','2005'][i];
      const title=['侨贤捐建','迁址重建','复办开诊','附属厦大'][i];
      sign(x,1.838,-9.726,3.29,.62,year,ivory,trim);
      sign(x,.459,-9.726,3.29,.553,title,ivory,walnut);
      for(let j=-4;j<=4;j++){
        const h=.288+((j*i+13)%5)*.062+(j===0?.192:0);
        b(x+j*.289,1.026,-9.722,.274,h,.04,'#aa7957');
        for(let k=0;k<h/.16-1;k++)b(x+j*.289,1.091+k*.16,-9.686,.137,.07,.038,ivory);
      }
    }
    // 立体沿湖院区沙盘，以裙楼、塔楼和连廊的层次辨认新旧院区。
    const table=(x,z,w,d)=>{
      shade(x,z,w*1.18,d*1.36);stop(x,z,w,d,1.7);
      b(x,.078,z,w-.36,.73,d-.33,walnut);
      b(x,.709,z,w-.14,.073,d-.12,gold);
      b(x,.776,z,w,.137,d,ivory);
    };
    table(0,-4.66,7.52,3.51);
    b(0,.919,-4.66,7.23,.038,3.28,'#85b19a');
    b(0,.96,-5.98,7.12,.021,.488,'#659eb1');
    b(0,.967,-3.38,7.036,.031,.239,'#817c75');
    for(const [u,v,w,d,h] of [[-1.55,-4.34,2.33,1.16,.58],[-1.55,-4.56,1.79,.53,1.34],[.74,-4.55,1.37,.58,.96],[.77,-5.35,1.79,.41,.71],[-.95,-5.35,1.21,.44,.68],[2.63,-5.05,.68,1.24,.56],[1.26,-3.82,1.13,.3,.33]]){
      b(u,.977,v,w,h,d,ivory);
      for(let y=.055;y<h-.083;y+=.109)b(u,.977+y,v,w+.016,.046,d+.013,'#7293a1');
      b(u,.978+h,v,w*.52,.067,d*.4,oak);
      const count=Math.floor(w/.147);
      for(let j=1;j<count;j++)b(u-w/2+j*w/count,.989,v,.016,h-.015,d+.04,ivory);
      if(h>1){
        b(u,.911+h,v+d/2+.019,w*.77,.099,.04,milk);
        sign(u,.911+h,v+d/2+.043,w*.773,.097,'厦门大学附属中山医院',milk,'#962628');
      }
    }
    for(let i=-16;i<=16;i++)o(i*.203,1.01,-3.633,.082,.108,.099,i%2?pine:'#65a468',5);
    for(const a of [-1,1])for(const v of [-1,1])t(a*3.62,.92,-4.66+v*1.609,.026,.57,gold,7);
    for(const a of [-1,1]){
      b(0,1.49,-4.66+a*1.609,7.28,.034,.035,gold);
      b(a*3.62,1.49,-4.66,.035,.034,3.24,gold);
    }
    sign(0,.187,-3.043,4.62,.422,'湖滨南路   ·   院区沙盘',walnut,ivory);
    point('history',0,-1.84,'参观院史展 · 湖滨南路院区',2.6);
    for(let i=-1;i<=1;i++){
      const u=i*2.55;
      for(const a of [-1,1])t(u+a*.484,3.947,-4.68,.018,.75,walnut,6);
      turn(u,3.7,-4.68,[[.639,.04,walnut],[.613,.069,gold],[.602,.218,'#fff0ce'],[.606,.276,gold],[.488,.315,walnut],[0,.32,walnut]],24);
      turn(u,3.72,-4.68,[[.625,0,'#fff6d8'],[0,.031,'#fff0cb']],24);
    }
    visitor(-4.84,-3.21,3,1.93);visitor(-5.7,-6.97,9,P);
    // 阅览架与旧刊、展柜、休息沙发，右侧保留靠窗就坐的过道。
    for(const [x,z,w]of [[-10.69,-.9,5.64],[-10.69,5.82,5.64],[11.02,-8.81,5.72]]){
      b(x,.026,z,w,2.44,.63,walnut);stop(x,z,w,.76,2.67);
      for(let row=0;row<4;row++){
        b(x,.195+row*.553,z,w+.052,.055,.794,oak);
        for(let j=0;j<29;j++)b(x+(j-14)*.18,.257+row*.553,z+.226,.156,.355+(j%3)*.044,.306,[pine,'#bf6d46',gold,ivory,'#883b33'][((row+2)*j+1)%5]);
      }
      b(x,2.406,z,w+.21,.112,.87,gold);
      for(let i=-2;i<=2;i++)b(x+i*1.351,.155,z+.348,.055,2.32,.131,oak);
    }
    for(const z of [-5.78,3.78])cafeTable(-10.07,z);
    for(const [x,z]of [[8.96,1.94],[8.96,7.31]]){
      sofa(x,z-1.41,4.11,0,'#327169');sofa(x,z+1.41,4.11,P,'#aa6c46');
      shade(x,z,3.42,1.28);stop(x,z,2.788,.941,.52);
      b(x,.062,z,2.38,.37,.8,walnut);b(x,.419,z,2.74,.073,.962,ivory);
      b(x-.853,.494,z,.526,.067,.396,'#e2bb84');b(x-.853,.569,z,.526,.019,.396,milk);
      t(x+.8,.493,z,.106,.183,oak,9);t(x+.8,.677,z,.112,.016,gold,9);
      visitor(x-.846,z-1.4,z>4?11:4,0,true);
      for(const s of [-1,1]){
        const u=x+s*2.51;
        t(u,.057,z-1.41,.237,.075,deep,9);t(u,.13,z-1.41,.029,1.57,gold,9);
        turn(u,1.433,z-1.41,[[.317,0,gold],[.315,.05,'#fff1c4'],[.223,.434,'#fff4d7'],[0,.456,gold]],14);
        stop(u,z-1.41,.42,.42,1.82);
      }
    }
    point('lounge',6.36,1.93,'坐下休息',1.99);
    board(8.73,-3.57,4.43,'休息区   ·   阅览角','LOUNGE   /   READING',deep);
    board(0,4.18,4.32,'振河楼    ·    院史展','ZHENHE   /   HERITAGE',walnut,3.28);
    for(const [x,z] of [[-7.37,-8.91],[7.4,-8.83],[6.31,-4.19],[12.96,-1.52],[12.79,5.46],[-6.84,.88],[-6.83,6.26]])pot(x,z,1.64);
  }
  const ivory='#fff3d9',white='#fdfdfb',skyBlue='#4889b1';
  if(history)gallery();else service();
  return {spawn:[0,8,P],bounds:[-14.5,-10.5,14.5,10.5],points};
}

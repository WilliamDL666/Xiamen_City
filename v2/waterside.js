// 白鹭洲与西海岸。沿喷泉已有看台外围种植，步道留开四个入口。
// 不往岛上另放水面，继续使用原湖岸、桥廊、雕塑、喷泉与演出的声场。
const routes=[
 ['pool','泉','白鹭洲 · 水舞花廊',-451,-3551,'沿花架走到水池，夜里看水舞。'],
 ['egret','鹭','筼筜湖 · 观鹭平台',-128,-3679,'沿湖边观察白鹭，向南走到女神像。'],
 ['bay','湾','海湾公园 · 落日剧场',-1994,-3600,'在海边小舞台看一场灯光演出。']
];
export const waterside=routes.map(([id,tag,title,x,z,desc],i)=>({id,tag,title,x,z,desc,
 tile:['#ddccb2','#dbcbb7','#d4c3aa','#e7d3b5'],build(q){
  const {ctx,s,b,o,t,turn,lit,lamp,bench,tree,rail,act,stop,go,menu,state,save,board,sign,trim,green,wood,white,ink,T,g}=q;
  const pool=i===0,bay=i===2;
  function garden(x,z,a=0){
    b(x,0,z,4,.34,1.13,'#915444',a);
    b(x,.34,z,4.1,.12,1.22,white,a);
    for(let j=0;j<17;j++){
      const u=(j-8)*.217,v=.29*Math.sin(j*5.34);
      const X=x+u*Math.cos(a)+v*Math.sin(a),Z=z-u*Math.sin(a)+v*Math.cos(a);
      o(X,.59,Z,.34,.29,.34,j%2?green:'#70ae52',5);
      o(X,.82,Z,.16,.13,.17,['#ff5588','#e52471','#ffb6c7','#f18849'][j%4],5);
    }
    stop(x,z,a?1.16:4,a?4:1.16);
  }
  for(const a of [-1,1]){
    tree(8.8*a,5.4,6.4,'#1c7055',true);garden(a*9.52,.2,Math.PI/2);
    bench(a*5,3.9);lamp(6.88*a,4.13,3.42);lamp(a*7.1,-6.8,3.52);
    if(!bay)garden(a*5.1,-6.91);
  }
  board(['水舞花廊','观鹭小站','落日剧场'][i],-1.97,4.57,3.3,'#16566a');
  function visit(){
    const next=routes[(i+1)%3],F=ctx.fountain,opts=[];
    if(pool&&F)opts.push(['到水池东岸看演出',()=>{
      ctx.teleport(...F.view,-Math.PI/2);if(!F.F.show)F.start();
    }]);
    if(!bay&&!pool)opts.push(['记录白鹭',()=>{save('bird');menu('观鸟手记','长腿、细颈、白色羽毛。保持距离，在岸边安静观察。');}]);
    if(bay)opts.push(['点亮舞台 · 30 秒',()=>{s.live=30;ctx.toast?.('落日剧场','台前的灯柱会随节奏起伏。');}]);
    menu(title,desc+(pool?'\n游戏时间 20:00 开演，可在声音面板调节演出音量。':(i===1&&state.bird?'\n✓ 已记录白鹭':'')),[...opts,['前往'+next[2],()=>go(next[0])]]);
  }
  act(-1.45,5,['查看水舞场次','观察白鹭','灯光演出'][i],visit,3.4);
  if(pool){
    for(const a of [-1,1]){
      for(let j=0;j<5;j++){
        const z=2-j*2;
        b(a*3.22,0,z,.24,3.81,.27,'#925237');b(a*3.22,0,z,.4,.38,.4,ink);stop(a*3.22,z,.24,.28);
        b(a*3.22,3.23,z,.36,.18,.36,trim);
      }
      b(a*3.22,3.67,-2,.29,.25,10,wood);
      for(let j=0;j<65;j++){
        const z=2.65-j*.15,h=3.58+Math.sin(j*1.45)*.34,x=a*(3.25+.25*Math.sin(j*.7));
        o(x,h,z,.51,.55,.44,j%3?green:'#58ad45',5);
        o(x-a*.33,h-.39,z,.24,.29,.22,j%2?'#fc4a89':'#df3277',5);
      }
    }
    for(let j=0;j<23;j++){
      b(0,3.94,2.97-j*.45,7.45,.19,.18,'#cf7e4b');
      if(j%5===0)lit.box(0,3.88,2.97-j*.45,5.65,.073,.08,'#ffe398');
    }
    sign('白鹭洲 · 水舞花廊',0,3.45,2.7,3.96,.79,'#954444');
    // 花廊接南侧步道，沿钥匙孔形水池围合。池沿及原有座位保持净空。
    for(let j=0;j<13;j++)b(0,-.145,-8.5-j,4.9,.091,.971,j%2?'#ebcba6':'#d6beab');
    for(const a of [-1,1]){
      for(let j=0;j<9;j++){
        const u=-33+j*8.1,v=a*(34+Math.cos(j)*1.5);
        const [X,Z]=ctx.fountain.L2W(u,v),x=X-s.x,z=Z-s.z;
        if(Math.abs(x)<12&&v>0)continue;
        // 高度由原场地标高决定
        const y=ctx.ground(X,Z)-s.y;
        for(let m=0;m<7;m++){
          o(x+m*.75-2.3,y+.48,z,.71,.69,.87,m%2?green:'#509455');
          for(let l=0;l<4;l++)o(x+m*.75-2.4+.33*Math.sin(l*6.7),y+.98,z+.42*Math.cos(l*3.4),.19,.16,.21,(l+m)%2?'#ea3f73':'#ff916c',5);
        }
        t(x,y,z,.13,3.39,'#32585c');lit.oval(x,3.42+y,z,.29,.29,.29,'#ffdda0');
      }
    }
  }else if(bay){
    b(0,.01,-3.76,13,.23,5.8,wood);
    for(let j=0;j<3;j++){
      b(0,.25,-6.5+j*.53,12-j*1.55,.28*(3-j),.51,'#be7850');
      lit.box(0,.22+.28*(3-j),-6.23+j*.53,12-j*1.55,.04,.035,'#ffdb87');
    }
    stop(0,-5.9,12,1.77);
    for(const a of [-1,1]){
      b(a*6,0,-4.36,.33,5.34,.34,ink);stop(a*6,-4.36,.39,.38);
      for(let j=0;j<6;j++)lit.oval(a*(1+j*.77),4.9,-4.3,.153,.151,.18,j%2?'#ff8c51':'#70e7eb');
    }
    b(0,5.23,-4.36,12.5,.24,.54,ink);sign('日 落 海 湾',0,4.25,-4.04,4.36,.84,'#9a493e');
    const mats=new T.MeshBasicMaterial({toneMapped:false});
    const sticks=new T.InstancedMesh(new T.BoxGeometry(.25,1,.25),mats,27),m=new T.Matrix4();
    for(let j=0;j<27;j++)sticks.setColorAt(j,new T.Color(['#fc8662','#80deed','#ffc570'][j%3]));
    g.add(sticks);sticks.frustumCulled=false;s.live=0;
    s.update.push((dt,u)=>{
      s.live=Math.max(0,s.live-dt);
      for(let j=0;j<27;j++){
        const h=.29+Math.abs(Math.sin(j*.51+u*(s.live?4:1)))*(s.live?2.89:.38);
        sticks.setMatrixAt(j,m.makeScale(1,h,1).setPosition((j-13)*.395,1.09+h/2,-6.44));
      }
      sticks.instanceMatrix.needsUpdate=true;
    });
    act(0,-2,'灯光演出',visit);
  }else{
    rail(0,-7.86,21.6);
    for(let j=0;j<7;j++){
      const x=-7+j*2.14,z=-2.55+1.34*Math.sin(j*2.3);
      o(x,.1,z,.44,.105,.47,'#928577');
      for(const a of [-1,1])t(x+a*.088,.14,z,.021,.49,ink,5);
      o(x,.66,z,.205,.18,.39,'#fffdf0',9);
      turn(x,.68,z,[[.085,0,white,1,0,.18],[.056,.17,white,1,0,.33],[.051,.39,white,1,0,.23],[.065,.54,white,1,0,.35]],8);
      o(x,1.23,z+.35,.093,.092,.153,white);
      for(const a of [-1,1])o(x+a*.076,1.25,z+.401,.022,.022,.022,ink,5);
      o(x,1.218,z+.584,.032,.029,.18,'#f4af45');stop(x,z,.44,.42);
    }
    act(0,-.74,'观察白鹭',visit);
  }
}}));

import {chair,nearestSeat} from './meal_seats.js?v=1012';
// 厦门凯宾斯基二楼咖啡厅。开放式厨房、闽南热档、黑森林蛋糕和粉彩甜品架参考酒店公开资料。
// https://www.kempinski.com/en/hotel-xiamen/restaurants-bars/kaffee-on-2
// 各餐台的可用范围与台面、软阴影共用一张表。烹调时间使用游戏时钟。
import {lakeMise} from './finish_stay.js?v=1012';
import {plate,serveDish,brothPot,steam} from './dining_dishes.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';
const cream='#ffefd0',gold='#dfa552',coal='#242433',teal='#175056',steel='#aac2c9',ruby='#9d3b38',oak='#8b462b',mint='#9fc3aa',rose='#df929a',white='#fff8e5',tau=Math.PI*2;
const seatingByRoom=new WeakMap();
export const bars=[
  [-13.5,.2,7.4,'闽南汤档','NOODLES  /  SOUPS',teal,4,[['海鲜沙茶面',19,'noodle'],['手打鱼丸汤',13,'soup']]],
  [-5.48,1.2,6.4,'铁板烧','TEPPANYAKI',coal,5,[['香煎牛排',23,'steak'],['香煎三文鱼',17,'salmon']]],
  [6.23,.13,6.44,'中式热厨','CHINESE KITCHEN',ruby,0,[['姜母鸭',18,'duck'],['手作点心',14,'dim']]],
  [14.52,1.1,6.87,'西式烤坊','CARVERY  /  PIZZA',oak,0,[['窑烤披萨',15,'pizza'],['烤牛排',19,'steak']]],
  [-10.38,8.42,8.6,'海鲜冰台','SEAFOOD  /  SASHIMI','#1a6476',0,[['海鲜冷盘',20,'sea'],['三文鱼刺身',14,'sashimi']]],
  [8.86,8.12,7.48,'甜品工坊','PATISSERIE',ruby,0,[['黑森林蛋糕',12,'cake'],['莓果芝士塔',11,'pie']]],
  [-14.51,14.3,6.24,'现榨果汁','JUICE  /  COFFEE',teal,0,[['鲜榨柳橙汁',7,'juice'],['拿铁咖啡',8,'latte']]],
  [13.6,15.1,7.8,'鲜果沙拉','GARDEN  /  FRUIT',teal,0,[['鲜切水果',8,'fruit'],['田园沙拉',9,'salad']]]
];
export const seats=[[-14.3,21.1,4],[-7.7,19.52,2],[-2.79,21.6,2],[4.48,19.2,4],[10.12,21.8,2],[16.08,21.47,2],
  [-15.93,26.64,2],[-10.88,26.11,2],[-5.34,26.54,2],[1.24,26.36,4],[7.71,26.35,2],[13.8,26.87,4]];
export function buffetRoom({T,room,k,bright,glass,stand,seated,walkers,wall,table,seat,light,flowers,rug}){
  const {box:b,tube:t,turn,sign,beam,oval:o,plant}=k,clouds=[];
  const dish=(id,x,y,z)=>serveDish(k,id,x,y,z);
  function shade(x,y,z,r=.43){
    t(x,y+.26,z,.014,6-y-.26,gold,5);
    turn(x,y,z,[[r,0,gold],[r,.05,'#ddb56c'],[r*.64,.39,'#b48443'],[.042,.48,gold]],12);
    bright.tube(x,y-.01,z,r*.9,.023,'#ffedb4',12);
    bright.oval(x,y-.011,z,r*.42,.13,r*.42,'#fff7db');
  }
  // 入场迎宾桌和开放厨房的餐具墙
  for(const s of [-1,1]){
    b(s*10.95,.32,-4.18,16.74,3.49,.38,'#2c2d30');
    for(let j=0;j<4;j++){
      b(s*10.95,1+j*.674,-3.89,16.74,.065,.52,oak);
      bright.box(s*10.95,1.07+j*.674,-3.89,16.72,.028,.49,gold);
      for(let i=0;i<18;i++){
        const x=s*(3.15+i*.928),y=1.1+j*.674;
        if((i+j)%2)t(x,y,-3.87,.198,.223,cream,8);
        else for(let r=-1;r<=1;r++)turn(x+r*.204,y,-3.81,[[.081,0,teal],[.081,.238,'#427269'],[.034,.291,teal],[.031,.381,gold],[0,.386,coal]],6);
      }
    }
    sign(s*10.98,4.02,-4.5,10.1,.824,'二楼咖啡厅  ·  KAFFEE ON 2',oak,cream);
    for(const x of [s*2.48,s*18.91]){b(x,0,-2,.42,5.91,4.69,oak);b(x,.12,.365,.449,5.75,.085,gold);wall(x,-2,.48,4.79);}
  }
  for(let i=0;i<bars.length;i++){
    const [x,z,w,name,subtitle,col,,options]=bars[i],hot=i<4;
    const d=hot?1.55:2.23,edge=d*.5;
    // 深色条木基座，铜嵌线、台下灯、石材工作面、两端碟盘。
    b(x,.04,z,w-.4,.206,d-.35,coal);b(x,.18,z,w,.808,d,i===5?rose:col);
    wall(x,z,w+.42,d+.34);
    for(const s of [-1,1]){
      bright.box(x,.147,z+s*(edge-.064),w-.18,.044,.023,'#ffcb73');
      for(let j=-Math.floor(w*2.4);j<=Math.floor(w*2.4);j++)b(x+j*.199,.191,z+s*edge,.037,.763,.034,j%4?i===5?'#f7c7bd':oak:gold);
      const u=x+s*(w*.5-.29);
      for(let j=0;j<7;j++)t(u,1.071+j*.028,z,.193,.027,j%2?white:cream,10);
      t(u,1.071,z+.42,.087,.168,coal,9);
      for(let j=-2;j<=2;j++)beam(u,1.16,z+.42,u+j*.043,1.414,z+.42+j%2*.032,.009,gold,4);
    }
    b(x,.935,z,w+.07,.054,d+.08,gold);b(x,.99,z,w+.19,.081,d+.19,i===4?'#cbe3e4':white);
    if(hot){
      b(x,2.77,z,w+.08,.44,d+.42,col);b(x,3.21,z,w+.12,.077,d+.45,gold);
      b(x,3.29,z,w-.62,2.73,d-.05,i===1?steel:oak);
      for(let j=-7;j<=7;j++)b(x+j*.34,3.41,z+edge,.055,2.54,.053,gold);
      for(const s of [-1,1])t(x+s*(w*.5-.14),1.074,z-edge+.04,.049,1.75,gold,7);
      for(let j=-2;j<=2;j++)bright.tube(x+j*1.06,2.718,z,.169,.055,'#fff4d1',9);
      const cx=x-.48,cz=z-1.63;
      stand.push({x:cx,y:.04,z:cz,v:[2,4,6,1][i]});
      // 铜热灯、保温餐罩及配菜盆
      for(const s of [-1,1]){
        t(x+s*1.42,1.074,z-.624,.03,.93,gold,6);beam(x+s*1.42,2,z-.624,x+s*1.42,2,z,.029,gold);
        turn(x+s*1.42,1.78,z,[[.252,0,gold],[.149,.174,'#bb6248'],[.055,.22,gold]],9);
        bright.tube(x+s*1.42,1.776,z,.234,.02,'#fff4b5',9);
      }
    }else{
      const top=i===4?3.43:i===5?3.08:3.36;
      for(const s of [-1,1])t(x+s*(w*.5-.14),1.075,z,.037,top-1.032,gold,8);
      b(x,top,z,w+.12,.088,.89,gold);
      for(let j=-1;j<=1;j++)shade(x+j*w*.32,top+.18,z,.33);
      for(let j=-2;j<=2;j++)bright.tube(x+j*w*.156,top-.06,z,.142,.074,'#ffedbd',9);
    }
    for(const s of hot?[1]:[-1,1]){
      const height=hot?2.728:i===4?2.866:i===5?2.545:2.8,v=z+s*(hot?edge+.21:.39);
      b(x,height,v,3.41,.621,.114,gold);
      sign(x,height+.027,v+s*.061,3.33,.558,name,col,cream,s===1?0:Math.PI,subtitle);
      for(let j=0;j<2;j++){
        const u=x+(j?1:-1)*1.013;
        b(u,1.076,z+s*(edge+.019),.763,.159,.032,gold);
        sign(u,1.086,z+s*(edge+.038),.73,.137,options[j][0],coal,white,s===1?0:Math.PI);
      }
    }
    if(i===0){
      for(let n=-1;n<=1;n++){
        const u=x+n*1.32;
        b(u,1.074,z-.19,1.12,.078,.954,coal);brothPot(k,u,1.153,z-.176,.363,n+1);
        clouds.push([u,1.57,z-.18]);dish(n?'noodle':'soup',u,1.076,z+.506);
      }
    }else if(i===1){
      b(x,1.075,z,4.63,.124,1.1,steel);b(x,1.201,z,4.49,.027,.966,'#433532');
      for(let j=-6;j<=6;j++){
        const u=x+j*.317,c=j>0?'#ee8966':'#b05633';
        o(u,1.263,z,.143,.049,.249,c,8);
        for(let p=-2;p<=2;p++)b(u,1.307,z+p*.071,.144,.006,.016,j>0?cream:'#562421',.26);
        o(u,1.257,z+.342,.074,.063,.07,j%2?'#ea5541':'#79b642',5);
      }
      for(let v of [-1,.6])clouds.push([x+v,1.35,z]);
      b(x+2.13,1.24,z,.234,.027,.242,steel);beam(x+2.13,1.24,z,x+2.38,1.52,z-.29,.03,coal);
    }else if(i===2||i===3){
      for(let j=-2;j<=2;j++){
        const u=x+j*1.03;
        if(i===3&&j<1){
          t(u,1.08,z,.452,.063,oak);for(let l=-1;l<=1;l++)dish('pizza',u+l*.31,1.15,z+l*.095);
        }else{
          t(u,1.074,z,.423,.245,steel,16);t(u,1.319,z,.431,.024,gold,16);
          t(u,1.346,z,.401,.01,coal,16);
          for(let l=0;l<3;l++)dish(i===3?'steak':j%2?'duck':'dim',u+.205*Math.sin(l*tau/3),1.36,z+.216*Math.cos(l*tau/3));
          if(j%2)clouds.push([u,1.49,z+.04]);
        }
      }
    }else if(i===4){
      b(x,1.077,z,6.98,.128,1.837,'#99cdd5');
      for(let j=0;j<80;j++)o(x+3.29*Math.cos(j*1.795),1.224,z+.73*Math.sin(j*3.231),.165,.077,.147,j%2?white:'#b0e9f4',5);
      for(const s of [-1,1])for(let j=-5;j<=5;j++){
        const u=x+.57*j;
        dish(j>0?'sashimi':'sea',u,1.303,z+s*.606);
      }
      for(let n=-1;n<=1;n++){const u=x+n*1.82;t(u,1.232,z,.362,.196,steel,11);dish('sea',u,1.431,z);}
      for(const s of [-1,1]){
        glass.box(x,1.424,z+s*.887,6.94,.433,.019,'#91cbe6');
        b(x,1.858,z+s*.887,6.94,.022,.022,gold);
        for(const j of [-1,1])t(x+j*3.45,1.076,z+s*.887,.022,.81,gold,6);
      }
    }else if(i===5){
      for(let j=-3;j<=3;j++){
        const u=x+j*.84;
        for(let n=0;n<3;n++){
          const y=1.073+.24*n;
          t(u,y,z,.359-.058*n,.034,n%2?rose:white,14);
          if(n<2)t(u,y+.035,z,.042,.209,gold,7);
          if(n===2)dish(j%2?'cake':'pie',u,y+.04,z);
          else for(const s of [-1,1])o(u+s*(.19-.04*n),y+.089,z,.079,.064,.079,s===1?rose:'#bc5946',7);
        }
        for(const s of [-1,1])dish((s*j)%2?'pie':'cake',u,1.087,z+s*.689);
      }
    }else if(i===6){
      for(let l=-2;l<=0;l++){
        const u=x+l*.847;
        t(u,1.076,z,.32,.075,coal);t(u,1.141,z,.061,.295,steel);
        t(u,1.417,z,.283,.515,['#fdaf28','#e75446','#b6c856'][l+2],14);
        t(u,1.932,z,.307,.086,steel);b(u,1.433,z+.274,.069,.072,.145,coal);
        dish('juice',u,1.155,z+.205);
      }
      b(x+1.25,1.078,z,1.471,.666,.767,coal);b(x+1.25,1.441,z,1.539,.308,.917,steel);
      for(let l=0;l<3;l++){const u=x+.78+l*.46;t(u,1.384,z+.419,.047,.146,coal);dish('latte',u,1.08,z+.54);}
      for(let l=-4;l<5;l++)dish(l>0?'latte':'juice',x+l*.49,1.076,z-.752);
    }else{
      for(let n=-5;n<=5;n++){
        const u=x+n*.568;
        t(u,1.078,z,.265,.13,oak,10);
        for(let m=0;m<5;m++)o(u+.167*Math.cos(m*2.4),1.251,z+.159*Math.sin(m*2.4),.089,.098,.091,['#d84637','#ee922e','#8bb442'][Math.floor(Math.abs(n%3))],6);
        for(const s of [-1,1])dish(n<0?'salad':'fruit',u,1.077,z+s*.729);
      }
    }
  }
  // 花艺分界、餐具位、落地花器和带铜框的卡座。
  for(const s of [-1,1]){
    const x=s*4.24;
    b(x,.04,13.92,3.2,.932,1.07,teal);b(x,.966,13.92,3.34,.092,1.14,cream);wall(x,13.92,3.47,1.2);
    for(let n=-2;n<=2;n++)for(let i=0;i<8;i++)t(x+n*.484,1.06+.031*i,13.98,.209,.028,white,11);
    sign(x,.42,14.464,2.735,.41,'取餐盘  ·  ¥118 / 人',teal,cream);
    for(let n=-2;n<=2;n++)flowers(x+n*.61,.86,16.54,.88);
    b(x,.04,16.54,3.58,.81,.72,oak);wall(x,16.54,3.62,.82);
    for(let j=0;j<12;j++)t(x-1.61+j*.291,.06,16.56,.035,2.15+Math.sin(j*.51)*.38,gold,6);
    for(const z of [4.5,10.97,18.28,24,28.48]){plant(s*18.46,.042,z,1.39);wall(s*18.46,z,1.11,1.11);}
  }
  const tables=[];seatingByRoom.set(room,tables);
  for(const [i,[x,z,n]]of seats.entries()){
    const free=[];tables.push({x,z,free});
    const r=n>2?1.073:.756;
    if(n>2)rug(x,z,4.58,4.62,i?teal:ruby);
    table(x,z,r,.82);shade(x,2.65,z,n>2?.52:.35);flowers(x,.858,z,.54);
    for(let j=0;j<n;j++){
      const a=j*tau/n,s=Math.cos(a),c=Math.sin(a),u=x+s*(r+.445),v=z+c*(r+.445);
      seat(u,v,-a-Math.PI/2,1.095,i%3===0?'#703621':i%3===1?'#776044':'#995c37');
      const X=x+s*(r-.25),Z=z+c*(r-.25);
      const prepare=k.setting(()=>{
        if(j===0&&i%3){
          seated.push({x:u,z:v,y:.103,ry:-a-Math.PI/2,v:i%8});
          dish(i%2?'salmon':'steak',X,.856,Z);
        }else plate(k,X,.856,Z);
        for(const d of [-1,1])b(X+c*d*.229,.861,Z-s*d*.229,.289,.014,.021,gold,-a);
        t(X+c*.318,.859,Z-s*.318,.069,.143,teal,8);
      });
      if(j!==0||!(i%3))free.push({...chair(u,v,-a-Math.PI/2,.504,.901,.714,j%2?-1:1),prepare});
    }
  }
  lakeMise(room,bars,seats);
  // 服务带直通客梯，沿线不布置障碍。
  walkers.push({x:-.87,z:5,v:5},{x:1.11,z:9,v:3});
  stand.push({x:10.1,z:6.11,y:.04,v:2},{x:-11.83,z:10.37,y:.04,v:3},{x:11.7,z:17.15,y:.04,v:6});
  return steam(T,room,clouds);
}

// 餐盘只在玩家位于餐厅时绘制。菜品变化重建一次，离场隐藏。
export function buffetService(ctx,room,menu,serve,toast){
  const A=ctx.atlas,G=()=>ctx.game,now=()=>G().clock(),valid=()=>A.state.kempMeal>now();
  const meal=()=>valid()?A.state.kempTray||[]:[];
  const tables=seatingByRoom.get(room)||[];
  let tray=null,prev=null;
  function tick(active){
    if(!active||!A||!valid()){if(tray)tray.visible=false;return;}
    const data=meal();
    if(prev!==data){
      if(tray){room.remove(tray);tray.geometry.dispose();tray.material.dispose();}
      const k=kitchen(ctx.THREE);
      k.box(0,0,0,.87,.043,.556,oak);k.box(0,.043,0,.85,.012,.53,cream);
      if(!data.length)plate(k,0,.055,0);
      data.forEach((f,i)=>serveDish(k,f[2],(i%2-.5)*.424,.055,(Math.floor(i/2)-.5)*.275));
      tray=k.mesh(true);tray.scale.set(.73,.75,.71);room.add(tray);prev=data;
    }
    const p=ctx.__P,f=ctx.avatar?.third?.(),a=f?ctx.avatar.mesh.rotation.y:p.yaw;
    const pos=room.worldToLocal(new ctx.THREE.Vector3(p.x,p.y,p.z));
    const d=a-room.parent.rotation.y;
    tray.visible=true;tray.position.set(pos.x+Math.sin(d)*.51,pos.y+(f?.951:1.24),pos.z+Math.cos(d)*.51);tray.rotation.y=d;
  }
  function pick(f){
    if(!valid()||meal().length>=4)return;
    A.save('kempTray',[...meal(),f]);toast('已取  '+f[0],'餐盘 '+meal().length+' / 4 · 到窗边餐桌用餐');
  }
  function order(bar){
    if(!valid()){
      menu('二楼咖啡厅 · 自助餐','每人用餐 120 分钟，八个档口自由取餐。现煮和铁板菜凭号取餐，每盘最多四道。',[
        ['取餐盘   ¥118',()=>{
          if(!serve('二楼自助餐',118,0,0,0))return;
          A.save('kempMeal',now()+120);A.save('kempTray',[]);A.save('kempQueue',{});order(bar);
        },{n:'二楼自助餐'}]]);return;
    }
    const data=meal(),pending=A.state.kempQueue||{},opts=[];
    if(bar){
      const name=bar[3],delay=bar[6],ticket=pending[name];
      if(data.length<4){
        if(ticket){
          if(ticket.finish<=now())opts.push(['领取  '+ticket.food[0],()=>{pick(ticket.food);delete pending[name];A.save('kempQueue',pending); },{n:ticket.food[0]}]);
          else opts.push([ticket.food[0]+'  ·  等候 '+Math.ceil(ticket.finish-now())+' 分钟',()=>{G().advance(Math.max(0,Math.ceil(ticket.finish-now())));order(bar);},{n:ticket.food[0]}]);
        }else for(const f of bar[7])opts.push([(delay?'请厨师制作  ':'自取  ')+f[0],()=>{
          if(!delay)return pick(f);
          A.save('kempQueue',{...pending,[name]:{finish:now()+delay,food:f}});
          toast('已下单',f[0]+' · 可先去其他档口');order(bar);
        },{n:f[0],note:delay?'现点现做，约 '+delay+' 分钟':'可直接放入餐盘'}]);
      }
    }
    data.forEach((f,i)=>opts.push(['放回  '+f[0],()=>A.save('kempTray',data.filter((_,j)=>i!==j)),{n:f[0]}]));
    menu(bar?.[3]||'取餐盘', '剩余 '+Math.ceil(A.state.kempMeal-now())+' 分钟　 ·　餐盘 '+data.length+' / 4\n'+(data.map(v=>v[0]).join('、')||'现煮与铁板在客梯两侧，海鲜和甜品在中央。')+'\n'+(data.length===4?'餐盘已满，请到餐桌享用。':'可多次取餐。'),opts);
  }
  function local(x,z,eat){
    const hit=(label,f)=>({label,f});
    if(Math.abs(Math.abs(x)-4.24)<2.75&&Math.abs(z-13.92)<1.82)return hit('自助餐 · 取餐盘',()=>order());
    for(const a of bars)if(Math.abs(a[0]-x)<a[2]/2+.86&&Math.abs(z-a[1])<2.64)return hit(a[3]+' · '+(valid()?'取餐':'自助餐'),()=>order(a));
    const table=nearestSeat(tables,x,z,2.97);
    if(table)return hit(meal().length?'餐位 · 入座用餐':'餐位 · 选档口',()=>{
      if(meal().length)return eat(nearestSeat(table.free,x,z));
      menu('自助餐厅 · 桌边服务','也可直接走到餐台取餐，现做菜稍后凭号领取。',bars.map(b=>[b[3],()=>order(b),{n:b[7][0][0],note:b[7].map(f=>f[0]).join(' · ')}]))
    });
  }
  return {tick,local};
}

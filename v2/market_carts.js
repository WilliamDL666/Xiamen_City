import {finishStalls} from './finish_bazaar.js?v=1012';
import {dine,diningOn} from './dining.js?v=1012';
import {itemArt} from './item_art.js?v=1012';
// 曾厝垵 · 巷口餐车。参考 docs/外包/夜市导游实景 和 https://you.ctrip.com/sight/xiamen21/109999.html
import {mealStats} from './living_core.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
import {serveDish,brothPot,steam} from './dining_dishes.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const gold='#f2b554',wood='#87442b',paper='#fff3ce',ink='#282433',red='#bc3527',teal='#185357',iron='#8098a4',steel='#cad9dc';
export const nightOffers=[
  ['沙茶面','noodle',18,'海鲜浇头',red],['海蛎煎','oyster',15,'现煎土鸡蛋',teal],
  ['炭火肉串','skewer',12,'沙茶里脊',ink],['土笋冻','ice',12,'冰镇鲜食','#2d626f'],
  ['四果汤','fruit',9,'蜜豆芋圆','#953455'],['花生汤','peanut',8,'慢火熬煮',wood],
  ['手摇奶茶','tea',14,'鲜奶乌龙','#217156'],['鱼丸汤','soup',12,'手打包心',teal],
  ['五香卷','roll',14,'炸至金黄',red],['蒜蓉烤生蚝','sea',22,'海鲜大排档','#153766'],
  ['芒果冰','juice',13,'鲜切果肉','#c86714'],['姜母鸭','duck',29,'砂锅焖香','#7a2d27'],
  ['烧仙草','jelly',10,'古早甜汤','#682e49'],['满煎糕','pancake',8,'现烙花生馅',wood],
];
// 本地 +z 指向食客。实体烘入世界坐标，同街段合批，招牌也共享一张图集。
export function marketCarts(ctx,G,stalls){
  const T=ctx.THREE,signs=fitout(T,G,'曾厝垵 · 灯箱'),base=new T.Group(),groups=[],mist=[];
  let pending=[],geos=[];
  for(const [i,st] of stalls.entries()){
    const [food,id,price,sub,col]=nightOffers[i%nightOffers.length];
    Object.assign(st,{food,id,price});
    const k=fitout(T,base,'临时餐车'),{box:b,tube:t,oval:o,beam,turn}=k;
    const {x,y,z,yaw}=st,S=Math.sin(yaw),C=Math.cos(yaw);
    const pt=(a,h,v)=>[x+a*C+v*S,y+h,z-a*S+v*C];
    const front=(a,h,v,w,d,str,c=col,angle=0)=>signs.sign(...pt(a,h,v),w,d,str,c,paper,yaw+angle);
    const hot=['noodle','soup','peanut','duck'].includes(id),grill=['skewer','sea','oyster','pancake','roll'].includes(id);
    const w=hot?2.82:grill?3.08:2.54;
    const H=.975;
    const dish=(x,z,kind=id,h=H)=>serveDish(k,kind,x,h,z);
    const type=(i*7+Math.floor(i/3))%3;
    // 木轮和镶边柜、竹编百叶、定制店招。
    for(const d of [-1,1]){
      const u=d*(w*.5-.29);
      if(type===0)for(let j=0;j<12;j++){
        const a=j*Math.PI/6,offset=(j+1)*Math.PI/6;
        beam(u+.243*Math.cos(a),.257+.243*Math.sin(a),.393,u+.243*Math.cos(offset),.257+.243*Math.sin(offset),.393,.033,ink,5);
        if(j%2===0)beam(u,.253,.393,u+.233*Math.cos(a),.257+.233*Math.sin(a),.393,.01,gold,4);
      }else for(const v of [-.32,.32])b(u,0,v,.12,.315,.12,wood);
      for(const v of [-.378,.378])t(d*(w*.5-.089),.241,v,.038,2.06,type===2?iron:wood,6);
    }
    b(0,.218,0,w-.32,.686,.794,col);b(0,.246,0,w-.23,.039,.815,gold);
    for(let j=-6;j<=6;j++)b(j*(w-.57)/12,.289,.411,.086,.528,.028,type?wood:'#a0593a');
    b(0,.822,0,w-.15,.059,.856,gold);b(0,.879,0,w,.096,.986,hot?steel:paper);
    front(0,.403,.445,1.58,.31,sub+'   ¥'+price,ink);
    // 三种雨棚，弧垂旗、灯箱、圆灯笼和横向挑招。
    for(let j=-5;j<=5;j++){
      const X=j*(w+.206)/11,D=(w+.206)/22,c=j%2&&type!==1?paper:col;
      const h=type===1?2.79:type===2?2.57:2.49;
      k.panel([[X-D,h,-.68],[X+D,h,-.68],[X+D,2.32,.77],[X-D,2.32,.77]],c);
      b(X,2.175,.761,2*D,.156,.029,c);
      if(type===0)o(X,2.179,.761,D,.087,.025,c,6);
    }
    b(0,2.358,.71,w+.23,.121,.121,gold);b(0,2.432,.71,w-.23,.51,.095,wood);
    front(0,2.456,.769,w-.29,.461,food);
    b(-w/2,2.283,.825,.079,.067,.849,wood);
    for(const j of [-1,1])front(-w*.5+j*.047,2.094,1.03,.79,.349,food,col,j*Math.PI/2);
    b(0,2.141,.4,1.817,.074,.091,'#fff7b1');
    for(const side of [-1,1]){
      const X=side*(w*.5-.127);
      t(X,2.03,.68,.014,.21,ink,5);
      turn(X,1.649,.68,[[.073,0,gold],[.138,.06,red],[.166,.239,'#ff7231'],[.132,.369,red],[.071,.402,gold]],8);
      t(X,1.612,.68,.069,.066,gold);t(X,1.511,.68,.026,.115,red,6);
    }
    // 摊主侧备料架，低台保留点餐视野。
    b(0,.99,-.462,w-.247,.177,.161,wood);
    for(let j=-4;j<=4;j++){
      const X=.231*j;
      t(X,1.17,-.46,.072,.18+j%2*.041,[red,teal,gold][(j+4)%3],6);
      t(X,1.344+j%2*.041,-.46,.046,.042,paper,6);
    }
    if(hot){
      for(const j of [-1,1]){
        brothPot(k,j*.424,H,-.089,.29,id==='duck'?2:id==='noodle'?0:1);
        mist.push(pt(j*.424,1.31,-.09));
      }
      for(let j=-1;j<=1;j++)dish(.53*j,.316);
      for(let j=0;j<6;j++)t(-.994,H+j*.034,0,.168,.031,paper,10);
      t(.997,H,0,.085,.178,wood);
      for(let j=-2;j<=2;j++)beam(.997,H+.118,0,.997+j*.054,1.328,0,.009,gold,4);
    }else if(grill){
      if(id==='oyster'||id==='pancake'){
        for(const j of [-1,1]){
          t(j*.459,H,-.026,.371,.088,ink,16);
          for(let l=-1;l<=1;l++)dish(j*.459+l*.177,l%2?.159:-.138,id,H+.089);
          b(j*.459,H+.093,-.212,.113,.019,.173,iron);
          beam(j*.459,1.075,-.214,j*.459,1.297,-.414,.027,wood,6);
        }
      }else{
        b(0,H,0,1.836,.123,.831,ink);
        for(let l=-12;l<=12;l++){
          b(l*.07,1.104,0,.054,.038,.691,l%3?'#dc4821':'#ffaf34');
          b(l*.07,1.147,0,.018,.029,.797,iron);
        }
        if(id==='skewer'){
          for(let j=-5;j<=5;j++){
            const X=j*.146;
            b(X,1.19,.048,.022,.022,.801,gold);
            for(let n=-2;n<=2;n++)o(X,1.209,n*.117,.073,.059,.064,n===0?'#76ac47':n%2?'#cc5b28':'#773117',6);
          }
        }else for(let j=-1;j<=1;j++)for(let s of [-1,1])dish(j*.58,s*.174,id,1.177);
      }
      mist.push(pt(.04,1.224,0));
      for(const s of [-1,1])dish(s*1.11,.06);
    }else{
      if(id==='tea'||id==='juice'){
        for(let l=-1;l<=1;l++){
          t(l*.466,H,-.119,.186,.11,ink);
          t(l*.466,H+.11,-.119,.165,.397,['#eda339','#ac7259','#beda68'][l+1],9);
          t(l*.466,H+.518,-.119,.187,.042,steel);b(l*.466,H+.15,.061,.056,.061,.097,ink);
        }
      }else{
        b(0,H,-.132,1.933,.135,.409,steel);
        for(let l=-3;l<=3;l++)dish(l*.265,-.129,id,H+.144);
        for(let l of [-1,1])t(l*.934,H,0,.024,.441,steel,6);
        b(0,H+.443,-.071,1.964,.035,.536,'#bce7ee');
      }
      for(let j=-3;j<=3;j++)dish(.302*j,.303);
    }
    // 大排档沿墙加海水缸，配小金鱼与增氧气泡；小吃车让出座位区。
    if(id==='sea'&&st.side){
      b(1.966,0,-.019,.659,.65,.718,wood);
      b(1.966,.65,-.019,.659,.54,.718,'#3fa9cc');
      for(let j=0;j<3;j++){
        o(1.79+j*.168,.81+j%2*.184,.341,.106,.062,.024,j?'#ff9955':'#eece67',6);
        for(let l=0;l<3;l++)o(1.699+j*.17,.92+l*.072,.342,.012,.012,.009,paper,5);
      }
      b(1.966,1.19,-.019,.71,.063,.769,iron);
    }
    if(st.side&&id!=='sea'){
      const u=2.317;
      t(u,0,-.01,.143,.684,ink);t(u,.684,-.01,.52,.054,wood,12);
      for(const j of [-1,1]){t(u,.013,j*.787,.178,.387,col,8);t(u,.39,j*.787,.203,.045,col,8);}
      dish(u-.167,0,id,.741);dish(u+.234,.08,'tea',.741);
    }
    const m=k.mesh(true);m.geometry.rotateY(yaw);m.geometry.translate(x,y,z);geos.push(m.geometry);
    m.material.dispose();pending.push(st);
    if(pending.length===6||i===stalls.length-1){
      const g=mergeGeometries(geos),me=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide}));
      me.material.userData.noToy=true;
      g.computeBoundingSphere();G.add(me);groups.push(me);pending=[];geos=[];
    }
  }
  const labels=signs.flush();labels.children[0].visible=false;
  finishStalls(G,stalls);
  const rise=steam(T,G,mist);
  let elapsed=0;
  ctx.onFrame.push(dt=>{
    if(!G.visible||!ctx.camera)return;
    elapsed+=dt;
    let any=false;
    for(const group of groups){
      const bs=group.geometry.boundingSphere;
      group.visible=ctx.camera.position.distanceTo(bs.center)<bs.radius+107;
      if(group.visible)any=true;
    }
    labels.visible=any;if(any)rise(elapsed);
  });
}

export function streetOrders(ctx,stalls,open){
  // 初始化顺序可能早于图鉴，在第一次可用时接入其 F 键与统一记账。
  let hooked=false;
  function attach(){
    const A=ctx.atlas;
    if(!A||hooked)return;
    const prev=A.local;
    hooked=true;
    function nearby(){
      const p=ctx.__P;
      if(!p||!open()||p.z<1422||p.z>1692||p.x<2980||p.x>3057)return;
      let hit,limit=2.675;
      for(const st of stalls){
        const d=Math.hypot(p.x-st.x,p.z-st.z);
        if(d<limit&&Math.abs(p.y-st.y)<1.8){hit=st;limit=d;}
      }
      if(!hit)return;
      return {label:hit.food+' · ¥'+hit.price,f:()=>nightMenu(ctx,hit)};
    }
    A.local=()=>nearby()||prev?.();
  }
  attach();if(!hooked)ctx.onFrame.push(()=>{if(!hooked)attach()});
}

// 每次打开菜单产生一张独立订单。打包时只扣款并入包，体力与心情留到实际食用时计算。
export function nightMenu(ctx,{food,price,id}){
  const row=nightOffers.find(r=>r[1]===id);
  if(!row||row[0]!==food||row[2]!==price)return;
  const [st,full,mood]=mealStats({n:food,st:price>16?16:10,where:'曾厝垵夜市'});
  const flavors=['tea','juice','jelly','peanut','fruit'].includes(id)?['正常糖','半糖']:['ice','pancake'].includes(id)?['原味']:['原味','微辣'];
  const code='zeng_'+id;
  let ordered=false;
  const once=cb=>()=>{if(!ordered){ordered=true;cb();}};
  const options=flavors.map(flavor=>[flavor+'　·　现做堂食',once(()=>{
    const item={n:food,p:price,kind:'food',id:code,where:'曾厝垵夜市',st,mins:5,d:flavor+' · '+row[3]};
    const pay=()=>ctx.game.consume(item);
    if(diningOn){
      if((ctx.wallet?.money??Infinity)<price){ctx.toast?.('余额不足','需要 ¥'+price);return;}
      if(!dine(ctx,{name:'曾厝垵 · '+flavor},'cart',item,pay))ctx.toast?.('请稍候','当前互动结束后再来');
      return;
    }
    const r=pay();
    ctx.toast?.(food,r.ok?flavor+' · 已享用，体力 +'+r.gain:r.msg);
  })]);
  if(ctx.living?.pack)options.push(['打包带走　·　¥'+price,once(()=>{
    const W=ctx.wallet;
    if(!W?.spend(price,'曾厝垵 · 打包'+food)){ctx.toast?.('余额不足','打包'+food+'需要 ¥'+price);return;}
    let packed;
    try{packed=ctx.living.pack({name:food,price,pic:itemArt(code,food),stamina:st});}
    catch(error){console.warn('打包失败',error);packed=false;}
    if(packed!==true&&!packed?.ok){
      if(!W.infinite)W.add(price,'曾厝垵 · 打包退款');
      ctx.toast?.('未能打包',packed?.msg||'已取消本次交易');return;
    }
    ctx.game.advance?.(5);
    ctx.toast?.(food+' · 已打包','已放入背包，想吃时再打开。');
  })]);
  const item={n:food,st,mins:5,id:code,where:'曾厝垵夜市'};
  if(ctx.living?.outing?.()){
    const treat={...item,kind:'food',treat:true,p:price*2};
    options.push(['请客 · 一人一份　¥'+treat.p+'　'+ctx.living.mealHint(treat),once(()=>{
      if(!ctx.living.outing())return ctx.toast?.('同行已结束','没有扣款');
      if(diningOn&&ctx.tablePlay)return ctx.tablePlay.eat(treat,{valid:()=>!!ctx.living.outing()});
      const r=ctx.game.consume(treat);
      ctx.toast?.(food,r.ok?'一人一份 · 体力 +'+r.gain:r.msg);
    })]);
  }
  const hint=ctx.living?.mealHint?.(item)||'基础体力 +'+st+'　饱腹 +'+full+'　心情 +'+mood;
  const desc=row[3]+'　·　约 5 分钟\n'+hint;
  ctx.atlas.menu('曾厝垵 · '+food,desc,options,{id:code,n:food,p:price});
}

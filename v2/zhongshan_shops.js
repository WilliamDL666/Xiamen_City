// 前四间沿用现有招牌，后八间是游戏街坊。所有落点从对应那栋骑楼的本地矩阵取。
import {welcomingHosts} from './finish_hosts.js?v=1012';
import {shopHouse} from './finish_arcade.js?v=1012';
import {crafted} from './finish_carve.js?v=1012';
export const streetStores=[
  ['黄则和花生汤','花生汤','韭菜盒','海蛎煎',0],['叶氏麻糍','芝麻麻糍','花生麻糍','乌龙茶',1],
  ['赵小姐的店','凤梨酥','红茶馅饼','茶点礼盒',2],['傅陈月华沙茶面','沙茶面','海鲜面','鱼丸汤',3],
  ['南洋咖啡','手冲咖啡','海盐拿铁','奶油卷',4,-1880,-1455,-1],
  ['鹭岛鱼丸铺','鱼丸汤','虾面','鱼丸面',3,-1817,-1465,1],
  ['骑楼茶行','铁观音','白毫银针','大红袍',5,-1752,-1475,1],
  ['花砖印记','花砖磁贴','海风明信片','骑楼手账',6,-1610,-1492,1],
  ['榕树下书房','厦门手绘地图','岛屿诗集','口袋笔记本',7,-1492,-1504,-1],
  ['南音饼铺','椰子饼','绿豆馅饼','香芋酥',2,-1430,-1510,1],
  ['沙坡尾甜铺','烧仙草','芋圆冰','红豆双皮奶',0,-1346,-1530,-1],
  ['海街小馆','清蒸鱼','蚝仔煎','虾仁炒饭',8,-1261,-1561,1]
];
const palette=['#a72d23','#272e3a','#7b3b45','#b74b22','#2c605a','#266d60','#275483','#713f33','#24536a'];
const wood='#9d5936',dark='#543225',cream='#ffedca',gold='#ffbd67';
export function extraSigns(){
  return streetStores.slice(4).map(([n,a,b,c,k,x,z,side])=>({n,sub:a+' · '+b,at:[x,z],side,bg:palette[k],fg:cream}));
}
function item(q,k,x,h,z,j=0){
  const {box:b,oval:o,tube:t}=q;
  if(k===0){
    const y=q.bowl(x,h,z,.164,j?'#deaa86':'#edca91');
    for(let i=0;i<24;i++){
      const v=Math.sin(i*2.4)*Math.sqrt(i)*.024,u=Math.cos(i*2.4)*Math.sqrt(i)*.024;
      o(x+u,y+.007,z+v,.017,.011,.024,j?'#8d4b3a':i%3?'#ffeda9':'#d19256',6);
    }
    b(x+.13,y+.019,z,.023,.014,.26,cream,.41);
  }else if(k===1){
    t(x,h,z,.18,.027,cream,12);
    for(let a=0;a<5;a++)o(x+Math.sin(a*1.26)*.09,h+.069,z+Math.cos(a*1.26)*.09,.056,.049,.052,a%2?'#ac8654':'#42332d',9);
  }else if(k===2)q.pastry(x,h,z,j%2);
  else if(k===3)q.noodles(x,h,z);
  else if(k===4)q.latte(x,h,z);
  else if(k===5){
    q.turn(x,h,z,[[.069,0,dark],[.091,.093,wood],[.06,.132,dark],[.066,.147,wood],[.019,.155,wood],[.01,.179,wood]],12);
    q.beam(x,h+.08,z,x+.13,h+.14,z,.021,wood);
    t(x-.142,h,z,.05,.07,cream);t(x-.142,h+.07,z,.045,.002,wood);
  }else if(k===6){
    b(x,h,z,.26,.25,.08,'#fff4df');
    for(let a=-1;a<=1;a++)for(let f=-1;f<=1;f++)b(x+a*.075,h+.114+f*.074,z+.041,.054,.054,.005,(a+f)%2?'#30989a':'#164688',0);
  }else if(k===7){
    for(let i=0;i<4;i++){
      b(x,h+.04*i,z,.17,.038,.25,palette[(j+i+3)%8],i*.06);
      b(x,h+.04*i+.005,z,.162,.027,.258,cream,i*.06);
    }
  }else q.seafood(x,h,z);
}
export function connectStore(ctx,S,mat,u){
  if(!ctx.grounds)return;
  const ix=streetStores.findIndex(r=>r[0]===S.n);
  if(ix<0)return;
  const [name,a,b,c,k]=streetStores[ix],theme=palette[k],retail=[2,6,7].includes(k);
  const m=mat.elements,at=v=>[m[12]+u*m[0]+v*m[8],m[14]+u*m[2]+v*m[10]];
  const [X,Z]=at(2.11);
  const s=ctx.grounds.site('zs'+ix,name,X,Z,6.1,8.4,q=>{
    const {box:b,act,sign,stop,person,tube:t,plant}=q;
    const order=(seat=null)=>ctx.atlas.menu(name,retail?'挑一件带回家，收在背包里。':'选好后在店里吃，价格用游戏币结算。',
      streetStores[ix].slice(1,4).map((n,j)=>{
        const p=[6,12,18][j];
        return [n+'　¥'+p,()=>{
        const item={id:'zs_'+ix+'_'+j,n,p,st:retail?0:8+4*j,kind:retail?'bag':'food',where:name,mins:retail?3:10,cd:0};
        if(!retail)return ctx.tablePlay.eat(item,{seat});
        const res=ctx.game?.consume(item);
        ctx.toast(res?.ok?n:'暂时无法购买',res?.ok?'已放入背包':res?.msg||'请稍后再来');
      },{n,id:'zs_'+ix+'_'+j}];
      }));
    s.order=()=>order();
    for(let j=0;j<17;j++){
      b(0,.01,j-8,12.31,.04,.99,j%2?'#eacfb1':'#f6dcba');
      for(let d of [-1,1])b(d*1.14,.05,j-8,.39,.01,.4,j%2?theme:'#d09354',Math.PI/4);
    }
    q.panel([[-6.2,4.6,-8.42],[6.2,4.6,-8.42],[6.2,4.6,8.42],[-6.2,4.6,8.42]],cream);
    for(const d of [-1,1]){
      b(d*6.05,0,0,.24,4.66,16.91,cream);b(0,0,d*8.37,12.32,4.66,.2,theme);
      for(let j=-3;j<=3;j++){
        b(0,4.24,j*2.36,12.1,.35,.22,dark);
        b(d*5.83,0,j*2.36,.28,4.58,.26,wood);
        b(d*5.88,.08,j*2.36+1.16,.12,1.23,2.13,theme);
        if(!crafted||k===4||k===5||Math.abs(j)%2===1||Math.abs(j)===3)sign(d*5.76,1.63,j*2.36+1.12,1.78,1.52,[a,streetStores[ix][2],c][(j+3)%3],j%2?theme:dark,cream,-d*Math.PI/2,name);
      }
      for(const z of [-5.7,-1.21,3.62,6.79]){
        t(d*2.8,3.51,z,.026,1.06,dark,6);
        q.turn(d*2.8,3.1,z,[[.47,0,gold],[.4,.28,cream],[.16,.54,theme]],12);
        q.oval(d*2.8,3.1,z,.28,.18,.28,'#fffae2');
      }
      plant(d*4.7,.07,6.86,1.32);
      b(d*.83,.07,8.19,1.64,3.03,.16,wood);
      b(d*.83,.42,8.08,1.44,2.45,.1,'#688998');
    }
    sign(0,3.18,8.17,4.42,.71,'出口   ·   中山路',dark,cream,Math.PI);
    act(0,7.54,'出店  ·  回中山路',s.leave,1.86);
    sign(0,3.17,-8.16,9.6,1.13,name,theme,cream,0,S.sub);
    for(let i=0;i<3;i++){
      const x=(i-1)*3.47;
      sign(x,2.19,-8.13,3.27,.78,streetStores[ix][i+1]+'　¥'+[6,12,18][i],cream,theme);
      b(x,0,-7.7,3.36,1,.92,wood);
      b(x,1,-7.7,3.44,.1,1.02,cream);
      if(!crafted||retail||k===4||k===5||x>0)for(let j=0;j<6;j++){
        t(x-1.28+j*.46,1.1,-7.59,.154,.62,j%2?theme:gold);
        t(x-1.28+j*.46,1.71,-7.59,.163,.08,dark);
      }
    }
    b(0,0,-5.42,8.92,1.03,.92,wood);b(0,1,-5.42,9.08,.12,1.02,cream);stop(0,-5.42,9,.95);
    sign(0,.31,-4.93,3.9,.53,retail?'收银  ·  手信':'自助点餐   ·   取餐',theme);
    shopHouse(q,streetStores[ix],theme);
    if(!crafted)for(let i=0;i<10;i++)item(q,k,-3.9+i*.82,1.12,-5.33,ix===0?0:i%3);
    q.machine(3.86,1.12,-5.53);
    if(!retail&&k!==4&&k!==5)for(let j=0;j<4;j++){
      const x=-3.55+j*1.01;
      t(x,1.1,-7.52,.38,.38,'#bfc3c1');t(x,1.47,-7.52,.41,.06,'#e2e4e2');
      t(x,1.53,-7.52,.07,.06,dark);
    }
    if(k===4||k===5){
      for(const sd of [-1,1]){
        b(sd*4.91,0,-.37,.64,3.47,8.7,dark);
        for(let l=0;l<4;l++)for(let m=0;m<8;m++){
          const z=m-3.9;
          b(sd*4.59,.6+l*.71,z,.54,.057,1,wood);
          t(sd*4.54,.66+l*.71,z,.215,.46,l%2?theme:gold);
          t(sd*4.54,1.12+l*.71,z,.22,.076,cream);
        }
        stop(sd*4.91,-.37,.72,8.72);
      }
    }
    if(k===1||k===3||k===8){
      for(const sd of [-1,1])for(let j=0;j<5;j++){
        const z=j*2.8-5.41;t(sd*4.03,3.34,z,.022,1.2,wood);
        q.oval(sd*4.03,3.08,z,.39,.47,.39,k===1?cream:'#f45b30',12);
        t(sd*4.03,2.47,z,.071,.21,gold);
      }
    }
    if(crafted)welcomingHosts(q,ix,theme,retail);
    else{person(.42,-6.43,4);person(-2.73,-6.36,1)}
    act(0,-4,'点单或选购  ·  '+name,()=>order(),3.09);
    for(const sd of [-1,1])for(let j=0;j<3;j++){
      const x=sd*3.02,z=-2.49+j*3.42;
      if(retail){
        b(x,0,z,1.8,.13,1.12,wood);b(x,.12,z,.21,1.64,.17,theme);
        for(let l=0;l<3;l++){
          b(x,.31+l*.59,z,2.07,.081,1.3,wood);
          if(!crafted)for(let u=-2;u<=2;u++)item(q,k,x+u*.36,.391+l*.59,z+.37,j);
          for(let u=0;u<5;u++){
            b(x+u*.37-.74,.391+l*.59,z-.27,.31,.4,.39,palette[(u+l+j)%9]);
            b(x+u*.37-.74,.55+l*.59,z-.07,.28,.09,.015,gold);
          }
        }
        stop(x,z,2.1,1.34);act(x-sd*1.43,z,'挑选  ·  '+name,order,1.39);
      }else{
        b(x,.08,z,.35,.68,.36,dark);
        if(k===4||k===5)t(x,.72,z,.91,.09,k===5?dark:wood,18,.74);
        else b(x,.72,z,1.89,.09,1.08,wood);
        stop(x,z,1.9,1.09);
        for(const d of [-1,1]){
          q.bench(x,.05,z+d*.93,1.81,0,theme);
          b(x,.47,z+d*1.23,1.81,.47,.086,dark);stop(x,z+d*.97,1.84,.61);
          if(j!==1||d<0)person(x-.31,z+d*.97,(ix+3*j+d+16)%16,d>0?Math.PI:0,true,.06);
          if(!crafted){item(q,k,x+.37*d,.81,z+d*.21,ix===0?0:j);q.tea(x+.68*d,.81,z+.28*d,j);}
          if(!crafted)for(const a of [0,.027])b(x+.11*d+a,.818,z+.19*d,.013,.014,.39,dark,.19);
        }
        act(x-sd*1.39,z,'桌边点餐  ·  '+name,()=>{
          const d=ctx.__P.z-s.Z>z?1:-1;
          order({x:s.X+x+.408,z:s.Z+z+d*.93,y:s.Y+.518,a:d>0?Math.PI:0,top:.327,reach:.564,side:sd*d})
        },1.75);
      }
    }
  },925);
  s.front={x:X,z:Z,a:Math.atan2(m[8],m[10])};
  (ctx.oldTown??=[]).push(s);
  ctx.grounds.gate(X,Z,'进店　'+name,()=>s.open(0,5.29),3.7);
}

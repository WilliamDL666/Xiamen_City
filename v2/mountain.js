import {rainGarden} from './rain_garden.js?v=1012';
import {desertGarden} from './succulent.js?v=1012';
// 万石山到东坪山。点位是游戏游览节点，切换地点不会改城市道路及存档位置。
export {installTrails} from './trail.js?v=1012';
const list=[
 ['wan','湖','植物园 · 万石湖',121,-1431,'水边观察','睡莲','浮叶平铺在水面上，叶柄一直连到水底的根茎。'],
 ['rain','雾','植物园 · 雨林世界',314,-1000,'雾森步道','桫椤','高大的树蕨。看看树冠中心，幼叶卷曲得像一把小提琴。'],
 ['succ','仙','植物园 · 多肉植物区',597.4,-933.2,'旱生花园','金琥','一列列棱上长满金黄色硬刺，肥厚的茎可以储存水。'],
 ['reservoir','库','上李水库 · 湖畔',3404,-441,'湖畔木台','芦苇','细长的叶片随风摆动，雨水沿着叶面流下。'],
 ['view','望','山海步道 · 山海望台',3809,82,'观景廊','马尾松','松针两针一束，在岩石山坡上也能生长。'],
 ['village','村','东坪山社 · 茶亭',4036,-1165,'村口茶亭','茶树','新梢顶端嫩绿，叶缘有细细的锯齿。']
];
export const mountain=list.map(([id,tag,title,x,z,place,plant,note])=>({id,tag,title,x,z,...(id==='succ'?desertGarden:id==='rain'?rainGarden:{}),desc:'走近'+place+'的木牌，观察'+plant+'，收进山海手记。',build(q){
  const {T,g,s,k,b,o,t,turn,sign,lamp,bench,tree,board,rail,ink,trim,white,green,wood,stop,act,menu,go,state,save}=q;
  const lake=id==='wan'||id==='reservoir',village=id==='village';
  const idx=list.findIndex(a=>a[0]===id),next=list[(idx+1)%list.length];
  function book(){
    const found=list.filter(a=>state['bot.'+a[0]]).length;
    menu('山海手记　'+found+' / '+list.length,list.map(a=>(state['bot.'+a[0]]?'✓　'+a[6]:'○　未观察')+'　'+a[2]).join('\n'),[['下一站 · '+next[2],()=>go(next[0])]]);
  }
  function visit(){
    save('bot.'+id);
    menu(plant+'　·　'+place,note+'\n已记入山海手记。',[['翻看手记',book],['下一站 · '+next[2],()=>go(next[0])]]);
  }
  if(s.garden){
    act(...s.garden.spot,'观察'+plant+' · 山海手记',visit,3.1);
    return;
  }
  board(plant+' · 观察点',-1.85,4.45,2.6);
  act(-1.55,5,'观察'+plant+' · 山海手记',visit,3.3);
  for(const a of [-1,1]){
    rail(a*10.8,0,15.75,Math.PI/2);rail(a*6.5,7.86,8.65);
    lamp(a*3.9,6.94);lamp(a*8,-6.7);
  }
  rail(0,-7.8,21.6);
  const soil='#48724a';
  const bed=(x,z,w,d)=>{
    b(x,.01,z,w,.44,d,'#7e6256');b(x,.44,z,w+.14,.12,d+.14,'#e6c093');b(x,.56,z,w-.13,.028,d-.14,soil);stop(x,z,w,d);
  };
  function pavilion(){
    for(const x of [-4,4])for(const z of [-6,-1]){
      t(x,0,z,.235,.48,ink);t(x,.42,z,.161,3.56,'#a23526');t(x,3.36,z,.24,.17,trim);
      stop(x,z,.36,.36);
    }
    b(0,3.56,-3.5,9,.4,6,wood);
    for(let i=0;i<11;i++)b(0,3.94+i*.18,-3.5,11-i*.53,.214,7.87-i*.72,i%2?'#a63e2e':'#cc5833');
    for(const a of [-1,1])for(let i=0;i<6;i++)b(a*(2.7+i*.15),5.86+i*i*.017,-3.5,.18,.19,.26,trim);
    sign(place,0,3.31,-.425,3.18,.77);
    bench(-2,-5);bench(2,-5);
    for(const x of [-2,2]){
      t(x,0,-3.55,.21,.73,wood);t(x,.72,-3.55,.72,.093,'#db9463',22);
      stop(x,-3.55,1.33,1.33);
      if(village){t(x,.82,-3.55,.11,.18,white);o(x+.29,.94,-3.55,.14,.13,.14,green);act(x,-2.4,'茶亭歇脚',()=>menu('东坪山社','一壶热茶，听一会儿山风。',[['翻看手记',book]]),2.15);}
    }
  }
  if(id==='view'){
    for(let i=0;i<2;i++){
      const x=i?2:-2;t(x,0,-6.58,.21,.13,ink);t(x,.13,-6.58,.09,1.1,wood);
      b(x,1.14,-6.62,.67,.23,.58,green);stop(x,-6.61,.62,.46);
      for(const u of [-.17,.17]){o(x+u,1.27,-6.65,.17,.15,.43,ink);o(x+u,1.28,-6.25,.11,.11,.07,'#6baeda');}
    }
  }
  if(lake){
    for(const a of [-1,1]){
      tree(8.52*a,4.5,6,green,true);bench(a*6,1.32);
      bed(7*a,-3.28,5.3,4.92);
      for(let i=0;i<93;i++){
        const x=7*a+(i*17%41-20)*.11,z=-3.28+(i*53%67-33)*.064;
        turn(x,.57,z,[[.051,0,green],[.046,.72,green,1,.18],[0,.91+i%7*.11,'#d1db62',1,.32]],4);
      }
    }
    if(id==='reservoir'){
      for(let i=0;i<12;i++){
        const u=(i-5.5)*.46;t(u,0,-5,.075,3.75,wood,7);b(u,3.74,-4,.11,.09,2.6,trim);
      }
      b(0,3.55,-3.95,5.63,.19,.18,wood);
      sign('上李水库',0,3.16,-3.83,3.15,.85);bench(0,-4.48);
    }
    if(id==='wan'){
      t(0,.02,-2.6,2.62,.42,'#a78e72',36);t(0,.44,-2.6,2.51,.026,'#429eaa',36);stop(0,-2.6,4.8,4.8);
      for(let i=0;i<24;i++){
        const a=i*2.4,r=Math.sqrt(i)*.456,x=Math.sin(a)*r,z=-2.6+Math.cos(a)*r;
        t(x,.47,z,.27,.023,'#6ab656',9);if(i%3===0)for(let j=0;j<7;j++)o(x+.093*Math.sin(j),.56,z+.093*Math.cos(j),.057,.12,.065,j%2?'#ff8cb1':white);
      }
    }
  }else{
    pavilion();
    for(const a of [-1,1]){tree(a*7.5,-3.7,6);tree(a*8,3,4.5,green,true);bench(a*5,2.7);}
  }
}}));

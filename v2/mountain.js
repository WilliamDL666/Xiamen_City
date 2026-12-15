// 万石山到东坪山。点位是游戏游览节点，切换地点不会改城市道路及存档位置。
export {installTrails} from './trail.js?v=920';
const list=[
 ['wan','湖','植物园 · 万石湖',121,-1431,'水边观察','睡莲','浮叶平铺在水面上，叶柄一直连到水底的根茎。'],
 ['rain','雾','植物园 · 雨林世界',314,-1000,'雾森步道','桫椤','高大的树蕨。看看树冠中心，幼叶卷曲得像一把小提琴。'],
 ['succ','仙','植物园 · 多肉植物区',616,-1024,'旱生花园','金琥','一列列棱上长满金黄色硬刺，肥厚的茎可以储存水。'],
 ['reservoir','库','上李水库 · 湖畔',3404,-441,'湖畔木台','芦苇','细长的叶片随风摆动，雨水沿着叶面流下。'],
 ['view','望','山海步道 · 山海望台',3809,82,'观景廊','马尾松','松针两针一束，在岩石山坡上也能生长。'],
 ['village','村','东坪山社 · 茶亭',4036,-1165,'村口茶亭','茶树','新梢顶端嫩绿，叶缘有细细的锯齿。']
];
export const mountain=list.map(([id,tag,title,x,z,place,plant,note])=>({id,tag,title,x,z,desc:'走近'+place+'的木牌，观察'+plant+'，收进山海手记。',build(q){
  const {T,g,s,k,b,o,t,turn,sign,lamp,bench,tree,board,rail,ink,trim,white,green,wood,stop,act,menu,go,state,save}=q;
  const rain=id==='rain',dry=id==='succ',lake=id==='wan'||id==='reservoir',village=id==='village';
  const idx=list.findIndex(a=>a[0]===id),next=list[(idx+1)%list.length];
  function book(){
    const found=list.filter(a=>state['bot.'+a[0]]).length;
    menu('山海手记　'+found+' / '+list.length,list.map(a=>(state['bot.'+a[0]]?'✓　'+a[6]:'○　未观察')+'　'+a[2]).join('\n'),[['下一站 · '+next[2],()=>go(next[0])]]);
  }
  function visit(){
    save('bot.'+id);
    menu(plant+'　·　'+place,note+'\n已记入山海手记。',[['翻看手记',book],['下一站 · '+next[2],()=>go(next[0])]]);
  }
  board(plant+' · 观察点',-1.85,4.45,2.6);
  act(-1.55,5,'观察'+plant+' · 山海手记',visit,3.3);
  for(const a of [-1,1]){
    rail(a*10.8,0,15.75,Math.PI/2);rail(a*6.5,7.86,8.65);
    lamp(a*3.9,6.94);lamp(a*8,-6.7);
  }
  rail(0,-7.8,21.6);
  const soil=dry?'#de9f66':'#48724a';
  const bed=(x,z,w,d)=>{
    b(x,.01,z,w,.44,d,dry?'#b46541':'#7e6256');b(x,.44,z,w+.14,.12,d+.14,'#e6c093');b(x,.56,z,w-.13,.028,d-.14,soil);stop(x,z,w,d);
  };
  function fern(x,z,h){
    turn(x,.58,z,[[.26,0,wood],[.15,h*.48,'#684935'],[.23,h,'#644326']],7);
    for(let j=0;j<12;j++){
      const a=j*2.4,u=Math.cos(a),v=Math.sin(a),r=h*(.41+.17*Math.sin(j)),y=h+.57,c=['#128363','#56b750','#94ce49','#1e914e'][j%4];
      turn(x,y,z,[[0,0,c],[.17,r*.36,c,1,r*.3*u,r*.3*v],[.18,r*.31,c,1.1,r*.73*u,r*.73*v],[0,-.35,c,1,r*u,r*v]],5);
      for(let l=1;l<=6;l++)b(x+r*u*l/8,y+Math.sin(l*.425)*r*.32,z+r*v*l/8,.14,.068,.54-l*.035,c,-a);
    }
  }
  function cactus(x,z,h){
    const c='#3f9561',l='#9ac65b';
    turn(x,.57,z,[[.24,0,c],[.27,h-.24,c],[.18,h-.045,l],[0,h,l]],12,1,.055);
    for(let j=0;j<6;j++){const a=j*Math.PI/3;t(x+.267*Math.cos(a),.61,z+.267*Math.sin(a),.021,h-.32,l,4);}
    for(const a of [-1,1]){
      const y=h*(a>0?.34:.58);
      turn(x,.57+y,z,[[.14,0,c],[.18,.03,c,.75,.39*a],[.17,.27,c,1,.57*a],[.15,h*.31,c,1,.57*a],[0,h*.31+.12,l,1,.57*a]],8);
      o(x+.57*a,.71+y+h*.31,z,.088,.115,.084,'#ff6449');
    }
  }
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
  if(rain||dry){
    for(const a of [-1,1]){
      bed(6.86*a,-.23,6.76,10.56);
      for(let i=0;i<6;i++){
        const x=(5.03+3.17*(i%2))*a,z=-3.77+3.49*Math.floor(i/2)+.34*Math.sin(i),h=2.37+(i*7%5)*.71;
        if(rain)fern(x,z,h);else cactus(x,z,h);
      }
      for(let i=0;i<36;i++){
        const x=a*(4.03+(i*13%29)*.2),z=-5.08+(i*23%37)*.267;
        if(dry){
          const r=.17+.26*(i%3)/2;
          turn(x,.59,z,[[r*.71,0,green],[r,r,green],[r*.65,r*1.7,'#b1c55b'],[0,r*1.88,trim]],10,1,.14);
          for(let j=0;j<6;j++)t(x+r*.6*Math.sin(j),.6+r*1.52,z+r*.6*Math.cos(j),.038,.107,'#ffd37c',4);
        }else{
          o(x,.75,z,.56,.36,.43,i%2?'#24844d':'#86bc42');
          if(i%4===0)o(x,.99,z,.19,.24,.13,'#f84f62');
        }
      }
    }
    if(rain){
      for(const a of [-1,1]){tree(a*6,-6.31,9);tree(a*9,5.98,6);}
      const [cv,c]=q.ctx.cv(64,64),r=c.createRadialGradient(32,32,1,32,32,32);
      r.addColorStop(0,'rgba(232,255,248,.84)');r.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=r;c.fillRect(0,0,64,64);
      const geo=new T.BufferGeometry(),p=new Float32Array(3*124);
      for(let i=0;i<124;i++){p[i*3]=(i*11%47-23)*.405;p[i*3+1]=.48+(i*13%29)*.1;p[i*3+2]=(i*17%37-18)*.28;}
      geo.setAttribute('position',new T.BufferAttribute(p,3));
      const mist=new T.Points(geo,new T.PointsMaterial({map:new T.CanvasTexture(cv),transparent:true,opacity:.145,size:5.1,depthWrite:false}));
      g.add(mist);s.update.push((dt,u)=>{mist.position.x=Math.sin(u*.27)*1.46;mist.position.y=.28*Math.sin(u*.55);});
    }else{
      for(let i=0;i<5;i++){
        for(const a of [-1,1])t(a*10.3,.02,-6+i*3,.075,5.8,green,7);
        for(let j=0;j<15;j++){
          const x=(j-7)*1.44;
          for(let l=0;l<8;l++){
            const u=x+(l-3.5)*.18;
            b(u,5.71+2.64*(1-u*u/115),-6+i*3,.19,.17,.14,green);
          }
        }
      }
      for(let i=-7;i<=7;i++)b(i*1.44,5.82+2.64*(1-i*i/55.46),0,.093,.085,12.06,'#c6e0d8');
    }
    b(0,0,-5.36,6,.48,1.62,wood);stop(0,-5.36,6,1.62);
    for(let i=0;i<12;i++)o((i-5.5)*.46,.69,-5.35,.57,.48,.61,i%2?green:'#82b942');
    board(place,0,-4.32,3.27);bench(1.59,4.33);
  }else if(lake){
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

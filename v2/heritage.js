import {trim} from './sound_desk.js?v=1012';
// 只在主动点播时读取已有曲目，随主音量和距离自动淡出。
function recital(ctx,s){
  const audio=ctx.fieldAudio,ac=audio?.context();
  if(!ac){ctx.toast?.('琴台','先打开声音再点播。');return;}
  if(!s.track){
    const el=new Audio('../assets/media/km-there-is-romance.mp3'),gain=ac.createGain();
    gain.gain.value=0;ac.createMediaElementSource(el).connect(gain).connect(audio.bus('music'));s.track=el;
    (ctx.onFrame??=[]).push(()=>{
      if(el.paused)return;
      const p=ctx.__P,d=Math.hypot(p.x-s.x,p.z-s.z);
      if(!audio.live()||d>34||ctx.getMode()!=='walk'){gain.gain.value=0;el.pause();return;}
      gain.gain.setTargetAtTime(trim('lujiang')*.72*Math.max(0,1-d/29)**2,ac.currentTime,.19);
    });
  }
  if(!s.track.paused){s.track.pause();return;}
  s.track.play().then(()=>ctx.toast?.('鹭江夜色','Kevin MacLeod · There is Romance · CC BY 4.0')).catch(()=>ctx.toast?.('琴台','请再按一次播放'));
}
// 鼓浪屿、沙坡尾和铁路旧线的户外小景。节点之间提供导览，不开设新店室内。
const tour=[
 ['art','艺','沙坡尾 · 艺术西区',-763,311,'看街边小展，挑一幅喜欢的海报。'],
 ['railway','铁','铁路文化公园',-93,-1511,'沿枕木找月台钟，了解旧铁路的记忆。'],
 ['music','琴','鼓浪屿 · 琴声花园',-2355,-604,'在露天琴台听一段钢琴。']
];
export const heritage=tour.map(([id,tag,title,x,z,desc],i)=>({id,tag,title,x,z,desc,w:i===1?7:10,d:6,cat:i===2?'鼓浪屿':'老城 · 鹭江',
 build(q){
  const {k,lit,b,t,turn,o,stop,board,sign,tree,lamp,bench,rail,act,go,menu,ctx,s,save,state,trim,wood,ink,white,green}=q;
  if(!i){
    // 锯齿檐、桁架、老厂房红砖展墙，海报在世界坐标生成。
    b(0,0,-3.9,19,4.61,.58,'#a74632');stop(0,-3.9,19,.6);
    for(let j=0;j<17;j++)for(let l=0;l<22;l++)b(-8.97+l*.824+j%2*.26,.26*j,-3.595,.795,.239,.064,['#c06140','#cf7b54','#ae513c'][(j*l+j)%3]);
    for(let j=0;j<4;j++){
      const x=j*4.58-6.87;
      for(let a=0;a<10;a++)b(x-2.06+a*.457,4.57+a*.148,-2.64,.48,.176+a*.148,2.85,'#4f7372');
      b(x,0,-3.41,.19,4.64,.22,ink);
      b(x,1,-3.3,3.62,2.61,.22,white);
      const col=['#118996','#eb7335','#284783','#bf463b'][j];
      b(x,1.14,-3.16,3.33,2.34,.066,col);
      o(x+.54,2.73,-3.08,.52,.52,.026,j%2?'#ffce60':'#ffe7bf',18);
      for(let l=0;l<25;l++){
        const u=x+(l-12)*.13;
        b(u,1.15,-3.03,.135,.74+.32*Math.sin(l*.34+j),.041,j%2?'#2e787e':'#2974aa');
        b(u,1.15,-2.99,.135,.45+.29*Math.cos(l*.27+j),.04,j%2?'#229aa1':'#56bcc1');
      }
      const n=['避风坞','红砖厝','海上月','山海城'][j];
      sign(n,x,.68,-3.19,2.68,.51,ink);
      act(x,-1.75,'看展 · '+n,()=>{save('art',n);menu('沙坡尾 · '+n,'已把《'+n+'》选作最喜欢的作品。',[['前往铁路文化公园',()=>go('railway')]]);});
    }
    sign('沙 坡 尾　艺 术 西 区',0,4.12,-3.08,7.78,.69,ink);
    for(const a of [-1,1]){
      tree(a*8,3.16,4.94,green,true);lamp(a*5.94,3.44);
      for(let j=0;j<3;j++){
        const x=a*(4.88-j*.61),z=2.9+j%2*.45;
        t(x,.01,z,.31,.81,['#e86036',green,trim][j]);stop(x,z,.56,.56);
        for(const h of [.15,.64,.8])t(x,h,z,.325,.04,ink);
        if(j!==1)o(x,.97,z,.52,.31,.51,green);
      }
    }
    act(0,4,'沙坡尾 · 街头展览',()=>menu('街头展览',state.art?'最喜欢的作品　'+state.art:'沿展墙走近四张画作，按 F 收藏。',[['去铁路文化公园',()=>go('railway')]]),3.4);
  }else if(i===1){
    for(let j=0;j<19;j++){
      b(0,.018,-5.8+j*.636,2.32,.09,.24,'#79503a');
      for(const a of [-1,1])b(a*.715,.117,-5.8+j*.636,.37,.035,.13,ink);
    }
    for(const a of [-1,1]){
      b(a*.717,.105,0,.085,.091,12,ink);b(a*.717,.196,0,.13,.037,12,'#aa9785');
      tree(a*5.8,3.89,5.7,green,true);tree(a*5.72,-4.28,5.4,green,true);
      for(let j=0;j<24;j++){
        const z=(j-12)*.45;
        o(a*6.39,.33,z,.48,.47,.62,green);
        for(let l=0;l<3;l++)o(a*(6.19+.14*Math.sin(l)),.76+.22*Math.sin(j),z+l*.161,.173,.16,.147,['#f5668f','#c6316b','#ff88bc'][l]);
      }
    }
    bench(-3.6,-2.32);lamp(-4.94,-2);board('铁路文化公园',-3.36,.92,3.45,'#274958');
    b(3,0,-1.5,.19,3.6,.19,ink);stop(3,-1.5,.31,.31);
    o(3,3.09,-1.5,.81,.81,.14,ink,24);o(3,3.09,-1.38,.73,.73,.06,white,24);
    for(let j=0;j<12;j++)b(3+.6*Math.sin(j*.5236),3.04+.6*Math.cos(j*.5236),-1.295,.05,.09,.024,ink);
    b(3,3.06,-1.253,.043,.48,.035,ink);b(3.14,3.05,-1.25,.29,.038,.039,ink);
    act(0,3.25,'查看旧铁路记忆',()=>menu('旧线上的绿道','钢轨之间横放的是枕木。沿线的花木和老铁路如今成了一条可以慢慢走的绿道。',[['去鼓浪屿琴台',()=>go('music')]]),3.4);
  }else{
    for(const a of [-1,1]){
      tree(a*7.6,-2,6.75,green,true);tree(a*8.5,3.5,5);bench(a*4.55,2);
      lamp(a*5.88,1.96,3.3);rail(a*6.2,-5.8,7.23);
    }
    // 三角钢琴的弧形音板、琴键、踏板和琴凳
    for(let j=0;j<21;j++)b(0,.76,-.68-j*.096,1.83-.95*(j/20)**2,.28,.103,'#17263b');
    for(const x of [-.78,.78])b(x,.01,-.79,.115,.86,.115,ink);
    b(0,.01,-2.47,.095,.8,.11,ink);b(0,.71,-.44,1.82,.075,.39,ink);
    for(let j=0;j<35;j++){
      b((j-17)*.046,.78,-.43,.044,.028,.33,white);
      if(![2,6].includes(j%7))b((j-16.5)*.046,.81,-.5,.026,.036,.18,ink);
    }
    for(let i=-1;i<2;i++)b(i*.086,.089,-.47,.046,.038,.21,trim);
    b(0,.11,-.55,.37,.61,.09,wood);b(0,1.06,-.87,.64,.39,.047,white);
    for(let j=0;j<9;j++)b(0,1.13+.029*j,-.839,.57,.004,.018,ink);
    b(0,.39,.31,.89,.095,.39,ink);
    for(const a of [-1,1])b(a*.34,.01,.31,.09,.39,.24,ink);
    stop(0,-1.19,1.77,2.97);
    for(let j=0;j<13;j++){const x=(j-6)*.74,h=1.7+1.44*Math.cos(j*.93);
      t(x,.01,-4.87,.24,h,'#b48a53');t(x,h,-4.87,.263,.11,trim);}
    act(0,2.39,'琴台 · 岛上小曲',()=>menu('鼓浪屿琴台','听一段钢琴录音。离开琴台会自动淡出。',[['播放或停止',()=>recital(ctx,s)],['去沙坡尾看展',()=>go('art')]]),3.48);
  }
}}));

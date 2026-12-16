// 交易行数值模拟（总策划 12-17）：node tools/v2/sim_trade.mjs
// 价格 = 基准价 × 地点系数 × 每日波动 × 新闻系数 × 玩家影响；买价加 2%，卖价减 4%
// 一趟 = 两个地点之间开车加装卸，按现实 7 分钟算；一天 = 现实 24 分钟，约 3 趟
const PLACES=['八市','鼓浪屿','SM','机场','曾厝垵'];
const GOODS={ // 基准价、各地点系数、一件占几格
  海鲜干货:[30,[.84,1.10,1.06,1.18,1.00],1], 鲜鱼:[40,[.82,1.12,1.10,1.04,1.14],1], 铁观音:[60,[.94,1.10,.98,1.16,.86],1],
  馅饼:[30,[.96,.84,1.06,1.18,1.04],1], 牛轧糖:[35,[1.04,1.08,.94,1.18,.84],1], 明信片:[15,[1.0,.82,1.10,1.16,1.06],1],
  数码配件:[120,[1.06,1.10,.88,1.02,1.12],2], 童装潮玩:[80,[1.04,1.12,.86,1.08,1.10],2], 水果:[20,[.84,1.16,1.04,1.10,1.12],1], 黑胶旧物:[150,[.88,1.08,1.10,1.0,1.04],2]};
const N=Object.keys(GOODS),BUY=1.02,SELL=.96,IMP=+process.env.IMP||.02,REC=+process.env.REC||.5,SP=+process.env.SP||1.8,STOCK=+process.env.STOCK||8,CLAMP=.25;
function run(cap,mode,days=400){
  let r=7;const R=()=>(r=(r*16807)%2147483647)/2147483647,g=()=>(R()+R()+R()-1.5)/1.5;
  const noise=N.map(()=>PLACES.map(()=>0)),push=N.map(()=>PLACES.map(()=>0));let at=0,money=0,best=0,bad=0,trips=0,news=[];
  const px=(i,p)=>{let k=1;for(const n of news)if(n.i===i&&(n.p<0||n.p===p))k*=n.k;return Math.max(.5,Math.min(1.8,(1+(GOODS[N[i]][1][p]-1)*SP)*(1+noise[i][p])*k))*GOODS[N[i]][0]*(1+Math.max(-CLAMP,Math.min(CLAMP,push[i][p])))};
  for(let d=0;d<days;d++){
    for(let i=0;i<N.length;i++)for(let p=0;p<5;p++){noise[i][p]=noise[i][p]*.6+g()*.10;push[i][p]*=1-REC}
    news=news.filter(n=>n.d>d);if(R()<.6)news.push({i:Math.floor(R()*N.length),p:R()<.6?Math.floor(R()*5):-1,k:R()<.6?1.3:.75,d:d+1+Math.floor(R()*2)});
    for(let t=0;t<3;t++){
      // 会看行情：每个目的地都试装一车，挑最赚的；乱买：随便挑一个地方、一种货装满
      const fill=(p,only)=>{let left=cap,v=0;const load={},ups={};while(left>0){let b=null;for(let i=0;i<N.length;i++){if(only!=null&&i!==only)continue;const s=GOODS[N[i]][2];const n=load[i]||0;if(s>left||n>=STOCK)continue;const gain=px(i,p)*(1-IMP*n)*SELL-px(i,at)*(1+IMP*n)*BUY;if((only!=null||gain>0)&&(!b||gain/s>b.r))b={i,r:gain/s,s,gain}}if(!b)break;load[b.i]=(load[b.i]||0)+1;left-=b.s;v+=b.gain}return{p,load,v}};
      const to=PLACES.map((_,p)=>p).filter(p=>p!==at),pick=mode==='random'?fill(to[Math.floor(R()*4)],Math.floor(R()*N.length)):to.map(p=>fill(p)).sort((a,b)=>b.v-a.v)[0];
      const p=pick.p,load=pick.load;let cost=0;for(const [i,n] of Object.entries(load))for(let k=0;k<n;k++){cost+=px(+i,at)*BUY;push[i][at]+=IMP}
      let inc=0;for(const [i,n] of Object.entries(load))for(let k=0;k<n;k++){inc+=px(+i,p)*SELL;push[i][p]-=IMP}
      const pr=inc-cost;money+=pr;best=Math.max(best,pr);if(pr<0)bad++;trips++;at=p}}
  return {每分钟:+(money/trips/7).toFixed(1),每趟:Math.round(money/trips),最好一趟:Math.round(best),亏本率:Math.round(bad/trips*100)+'%'}}
for(const [n,c] of [['步行 8 格',8],['小车 16 格',16],['皮卡 24 格',24],['货车 36 格',36]])console.log(n,'会看行情',JSON.stringify(run(c,'smart')),'乱买',JSON.stringify(run(c,'random')));
// 防刷：同一地点买了马上卖、两地来回刷同一种货
console.log('原地买卖 1 件亏',Math.round((1-SELL/BUY)*100)+'%');

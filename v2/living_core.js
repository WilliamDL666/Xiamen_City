// 厦门 · 山海之间　生活档规则。纯数据，独立于渲染与存档，金额均为游戏币。
export const clamp = (n, max=100) => Math.min(max, Math.max(0,n));
export const moodName = n => n>=90?'心花怒放':n>=70?'开心':n>=40?'平常':n>=20?'低落':'沮丧';
export const bonus = n => n>=90?30:n>=70?15:0;
export const recipes = [
  ['egg','番茄炒蛋',{fanqie:1,jidan:2},'fanqie'],
  ['greens','炒地瓜叶',{diguaye:1,youcong:1},'diguaye'],
  ['soup','紫菜蛋花汤',{zicai:1,jidan:1},'zicai'],
  ['squid','酱油水小管',{xiaoguan:1,jiangyou:1},'xiaoguan'],
  ['shrimp','白灼虾',{xia:1,jiang:1},'xia'],
  ['clam','炒花蛤',{huage:1,jiucengta:1},'huage'],
  ['fish','清蒸鱼',{changyu:1,cong:1},'changyu'],
  ['noodle','沙茶面',{youmian:1,shacha:1,yuwan:1},'yuwan'],
  ['fry','空气炸锅鸡翅',{chicken_wing:1,salt:1},'chicken_wing','airfryer'],
  ['rice','番茄焖饭',{rice:1,fanqie:1},'rice','ricecooker']
].map(([id,n,needs,pic,tool])=>({id,n,needs,pic,tool,plate:'../assets/ui/'+(id==='fry'?'minigame/bbq/sk_wing_done.webp':id==='rice'?'menu/local/fried.webp':'minigame/home/dish_'+id+'.webp')}));
const servings=[
 [/矿泉水|纯净水|^水$/,5,2,1],[/奶茶|波霸|珍珠鲜奶/,15,10,12],[/沙茶面/,35,45,8],
 [/海蛎煎/,25,30,10],[/烧烤拼盘|烤串套餐/,30,35,15],[/火锅套餐|火锅大餐/,50,65,20],[/自助餐/,70,85,30]
];
export const isSeasoning=o=>o.dept==='spice'||o.dept==='staple'&&/油$/.test(o.n);
export function mealStats(o) {
 if(o.id==='bun')return [18,20,2];
 if(o.id==='scm')return [35,48,7];
 if(o.id==='dish_egg'&&o.stars===3)return [30,44,8];
 if(String(o.where||'').includes('夜市')){
   if(o.n==='沙茶面')return [16,34,6];
   if(o.n==='花生汤')return [10,12,5];
 }
 const found=servings.find(r=>r[0].test(o.n));
 if(found&&!o.cooked)return found.slice(1);
 const st=Math.max(0,Math.round(o.st||0));
 return [st,o.full??Math.min(60,Math.max(4,Math.round(st*1.2))),o.mood??Math.min(12,Math.max(2,Math.round(st*.3)))];
}
export function eat(s,o,time) {
 const [base,full,mood]=mealStats(o), pct=bonus(s.mood), id=o.n||o.id;
 // 同款堂食和打包共用口味。只保留最近两次，按滚动三小时计算。
 const last=s.tastes[id]||s.tastes[o.id];
 const recent=(last?.times||(last?.n>1?[last.time,last.time]:[last?.time])).filter(t=>t<=time&&time-t<180);
 const repeat=recent.length;
 s.tastes[id]={time,times:[...recent,time].slice(-2)};
 const like=s.favorite&&o.n?.includes(s.favorite)?3:0;
 const add=Math.min(100-s.mood,Math.round((mood+like)*(repeat>1?0:repeat?.5:1)));
 const prev=s.full;
 s.mood=clamp(s.mood+add); s.full=clamp(s.full+full);
 if(prev<70&&s.full>=70)s.fed=true;
 if(s.full>=30)s.hungry=false;
 return {st:Math.round(base*(1+pct/100)),mood:add,full:s.full-prev,pct};
}
export function elapse(s,now,sleep=false){
 const mins=Math.max(0,now-s.last);
 s.last=now;
 s.full=clamp(s.full-(sleep?Math.min(12,mins/10):mins/10));
 if(s.full<=20){s.hungry=true;s.fed=false;}
 if(sleep)s.mood+=Math.sign(50-s.mood)*Math.min(10,Math.abs(50-s.mood));
 s.lots=s.lots.filter(l=>l.qty>0&&(!l.end||l.end>now));
 for(const [id,t] of Object.entries(s.tastes))if(now-t.time>=180)delete s.tastes[id];
}
export function initial(time=0){
 return {v:1,last:time,full:65,mood:50,favorite:'',hungry:false,fed:false,seq:1,lots:[],orders:[],tastes:{},friends:{},done:{},visits:{},gear:{},runs:[],scores:{},ledger:[],cool:{},task:null,chain:0,awards:[],badges:[],jobs:{},cart:{},service:'door'};
}
// 按剩余保鲜时间拆包。验证整张单再写入，避免配方缺一味时吞掉已扣的材料。
export function count(s,id){return s.lots.reduce((n,o)=>o.id===id?n+o.qty:n,0)}
export function add(s,id,qty,days=0,props={}){
 const end=days?s.last+Math.round(days*1440):0;
 const same=!props.dish&&s.lots.find(l=>l.id===id&&l.end===end&&!l.dish&&l.cold===props.cold&&!!l.cut===!!props.cut);
 if(same)same.qty+=qty;
 else s.lots.push({uid:s.seq++,id,qty,end,...props});
}
export function take(s,needs){
 if(!Object.entries(needs).every(([id,n])=>Number.isInteger(n)&&n>0&&count(s,id)>=n))return false;
 for(const [id,n] of Object.entries(needs)){
   let left=n;
   for(const o of s.lots.filter(l=>l.id===id).sort((a,b)=>(a.end||Infinity)-(b.end||Infinity))){
     const m=Math.min(left,o.qty);o.qty-=m;left-=m;if(!left)break;
   }
 }
 s.lots=s.lots.filter(l=>l.qty>0);return true;
}
const sports={football:'足球联赛',hoop:'篮球对决',badminton:'羽毛球赛',swim:'游泳',run:'跑步',dance:'广场舞',pk:'点球'};
const leisure={kite:'湖畔风筝',pond:'锦鲤喂食',picnic:'野餐',paint:'渔港写生',sing:'街头演唱',volley:'沙滩排球',florist:'花艺',garden:'园艺'};
export function award(ev,v={}){
 if(!v||v.quit||v.training||v.practice||v.win===false||v.win===null)return;
 const id=v.id, score=Number(v.score||v.sc)||0;
 function win(name,cash,level=1,points=score,key=id){
   if(![cash,level,points].every(Number.isFinite)||cash<=0)return;
   return {key:ev+'/'+key,name,cash:Math.round(cash),points:Math.round(points),level:clamp(level,3)};
 }
 if(ev==='sport'){
  if(Array.isArray(v.scores)){
   const [a,b]=v.scores;
   if(!v.win||!(a>b)||!Number.isInteger(a)||!Number.isInteger(b)||b<0||!['football','hoop','badminton'].includes(id))return;
   const d=a-b;return win(sports[id],(id==='badminton'?40:80)+Math.min(6,d-1)*(id==='badminton'?10:20),d>=3?3:d===2?2:1,a);
  }
  if(id==='pk'&&v.goals>0)return win('点球挑战',10+v.goals*10,Math.ceil(v.goals/2),v.goals);
  if(id==='hoop'&&v.makes>0&&!/free|feed/.test(v.kind))return win('投篮挑战',Math.min(60,16+4*v.makes),Math.ceil(v.makes/3),v.makes,'hoops');
  if(id==='swim'&&v.dist>0&&v.time>0)return win('泳池挑战',50+100*clamp(v.acc||0,1),Math.max(1,Math.round(v.acc*3)||1),v.dist);
  if(id==='run'&&v.dist>0&&v.time>0)return win('跑步挑战',30+clamp(v.dist/20,70),Math.ceil(v.dist/500),v.dist);
  if(id==='dance'&&v.acc>=.4)return win('广场舞',v.acc*60,Math.round(v.acc*3));
 }
 if(ev==='city_race'&&v.place===1)return win('城市赛车冠军',200+clamp((v.drift||0)*4,800),3,v.drift||0);
 if(ev==='city_activity'&&leisure[id]&&score>0)return win(leisure[id],id==='kite'?clamp(score/2,80):10+clamp(score/5,60),score>=120?3:score>=70?2:1);
 if(ev==='pcscore'){
  const goal=Number.isFinite(v.goal)&&v.goal>0?v.goal:({racer:2000,piano:6000,rider:900,egret:200}[id]||100);
  if(score>=goal)return win('电脑挑战',20+clamp((score/goal-1)*20,60),Math.floor(score/goal));
 }
 if(ev==='cruise_game'&&score>0&&v.win!==false)return win('邮轮俱乐部',15+clamp(score*.4,65),score>=100?3:1);
 if(ev==='play_result'&&(id==='shuffle'?v.win:score>=70&&['tea','ktv','piano'].includes(id)))return win(({shuffle:'沙狐球',tea:'功夫茶',ktv:'欢唱',piano:'琴房'})[id],id==='shuffle'?40:score>=90?45:20,score>=90?3:2);
 if(ev==='claw_result'&&v.win)return win('抓娃娃',18,2,1,'claw');
 if(ev==='home_cook'&&v.stars>=3)return win('三星料理',25,3,score,'cook');
 if(ev==='job_shift'&&v.served>0&&v.stars===3)return win('三星服务奖',15,3,v.served);
 if(ev==='beach_pick')return win('赶海观察',10,1,1,'shore');
}
export function settle(s,entry,day,run){
 if(!entry||s.runs.includes(run))return;
 s.runs.push(run);if(s.runs.length>100)s.runs.shift();
 const k=entry.key,r=s.scores[k]??={best:entry.points,wins:0};
 if(r.d!==day){r.d=day;r.n=0;}
 const paid=Math.round(entry.cash*(r.n<3?1:r.n<6?.3:0));
 r.n++;r.wins++;r.best=Math.max(r.best,entry.points);r.name=entry.name;
 if(/^(sport|play_result|pcscore|city_race|cruise_game|claw_result|city_activity)\//.test(k))s.chain=1+(s.chain||0);
 if(r.wins===3||r.wins===10)s.badges.unshift(entry.name+(r.wins===3?' · 新星':' · 金杯'));
 const out={...entry,day,paid,n:r.n,record:entry.points===r.best,best:r.best};
 s.awards.unshift(out); s.awards.length=Math.min(30,s.awards.length);return out;
}

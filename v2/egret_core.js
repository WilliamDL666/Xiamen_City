// 小鹭一期：本地持久记忆、可执行建议和邀约。模型只说话，不控制状态或行动。
import {recipes,moodName} from './living_core.js?v=1012';

export const neighbors={
 lu:['小鹭','你的鹭岛向导','想找份工、做顿饭，还是约人看海？我可以帮你安排。','查一下周边有什么好去处'],
 cai:['阿财伯','八市干货摊','刚晒好的虾皮，凑近闻闻，全是海风的味道。','买花蛤挑壳合得紧的。想下厨？我帮你看看手头的食材。'],
 lin:['林阿姨','轮渡售票员','刚送走一船人，正好能陪你聊一会儿。','我爱看船靠岸。隔着老远，就能看见岸上有人在挥手。'],
 min:['阿敏','鹭岛早报记者','今天在街上碰见什么有意思的事啦？','我最想拍演武大桥下的浪，等一个人走过画面就好。'],
 zhou:['周姐','SM 采购员','我刚盘完一批货。今天想逛逛还是赚点钱？','买菜先看看家里有什么，少买一份重复的，就省一顿早餐。'],
 chen:['老陈','出租车司机','坐稳咯。你想去哪里？','我喜欢傍晚的环岛路。开到海边，后座再爱说话的客人也会安静一会儿。'],
 qin:['阿琴','鼓浪屿导游','刚带完团，巷子里有人练琴。要不要一起来听？','从三丘田上岸，找找八卦楼的红屋顶，再从龙头路慢慢走到钢琴码头。'],
 hai:['海生伯','沙坡尾老船长','这阵风刚好，过来坐坐，听我讲两句船上的事。','我年轻时认船，先看船头的漆，再听马达声。现在光听声音也认得几条。'],
 shen:['沈先生','旧物收藏家','我在修一台老相机。你也喜欢收藏吗？','一张旧船票，能把人送回好多年前。你最舍不得丢的是什么？']
};
export const ids=Object.keys(neighbors);
export const clockText=t=>[Math.floor(t/60)%24,Math.floor(t)%60].map(n=>String(n).padStart(2,'0')).join(':');
const valid=w=>ids.includes(w);
const arr=(a,n)=>Array.isArray(a)?a.slice(-n):[];
const short=(s,n=90)=>typeof s==='string'?s.trim().slice(0,n):'';
const alias=w=>neighbors[w]?.[0];
const action=(label,kind,id='')=>({label,kind,id});
const page=(label,id)=>action(label,'page',id);
const local=(text,...buttons)=>({text,buttons:buttons.filter(Boolean)});
const STORE='xm.egret.v1', DAY=1440;
const dates={
 meal:['一起吃饭','同行时吃一份餐食','肚子饿了没？找个小店一起吃一口吧。'],
 photo:['街头合影','同行时按 K 拍一张照片','带上相机吗？今天的光适合我们留张合影。'],
 walk:['沿街散心','步行同行累计 120 米','陪我走一小段吧。慢慢来，走到下个路口再说。'],
 cook:['来家里做客','同行时亲手做完一道家常菜','今天让我尝尝你的手艺？我来帮忙洗菜。']
};
export const dateName=k=>dates[k]?.[0]||'';
const emptyThread=()=>({msgs:[],facts:[],name:'',like:'',read:0});
function resume(o){
 const s={threads:{},stories:[],lastCall:-1,lastDone:-1,count:0,date:null,events:{}};
 if(o?.v!==1)o={};
 s.count=Number.isSafeInteger(o.count)?o.count:0;
 for(const id of ids){
  const t=o.threads?.[id]||{};
  s.threads[id]={...emptyThread(),name:short(t.name,12),like:short(t.like,22),read:Number(t.read)||0,
   facts:arr(t.facts,8).map(v=>short(v)).filter(Boolean),
   msgs:arr(t.msgs,26).filter(m=>typeof m?.text==='string'&&Number.isFinite(m.at)&&Number.isInteger(m.i))};
 }
 s.stories=arr(o.stories,18).filter(v=>v&&typeof v.title==='string'&&Number.isFinite(v.at)&&valid(v.w));
 for(const k of ['lastCall','lastDone'])if(Number.isInteger(o[k]))s[k]=o[k];
 const a=o.date;
 if(a&&valid(a.w)&&a.w!=='lu'&&Object.hasOwn(dates,a.kind)&&Number.isFinite(a.end))
  s.date={w:a.w,kind:a.kind,end:a.end,accepted:a.accepted===true,m:Math.max(0,Number(a.m)||0)};
 s.v=1;return s;
}
const nearby=(p,b)=>p&&b?Math.hypot(p.x-b.x,p.z-b.z):Infinity;
const isSecret=s=>/sk-[a-zA-Z0-9_-]{12,}/.test(s);
export function makeEgretLife(ctx,{storage,changed=()=>{},isPlaying=()=>true,guide=()=>[],bridge}={}){
 let previous;try{previous=JSON.parse(storage?.getItem(STORE))}catch{}
 const s=resume(previous);
 const now=()=>Math.floor(ctx.game.clock()),day=()=>Math.floor(now()/DAY);
 const core=()=>ctx.contacts?.core,life=()=>ctx.living,ls=()=>life()?.S;
 const mood=()=>Math.round(ls()?.mood??50);
 const loc=()=>{const p=ctx.__P;return p&&ctx.whereAmI?.(p.x,p.z)||'厦门岛'};
 const state={connected:false,busy:null,available:typeof bridge==='function',status:'',left:null,amount:null,storageOK:true};
 const save=()=>{try{storage.setItem(STORE,JSON.stringify(s))}catch{
   if(state.storageOK)ctx.toast?.('小鹭暂时无法存档','请检查浏览器存储空间');
   state.storageOK=false;
 }};
 const notify=()=>{save();changed()};
 const thread=w=>s.threads[w];
 const unread=w=>thread(w).msgs.filter(m=>!m.me&&m.i>thread(w).read).length;
 function seen(w){if(unread(w)){thread(w).read=s.count;save()}}
 function log(w,text,me=false,source='',buttons=[]){
  const t=thread(w);
  t.msgs.push({i:++s.count,at:now(),text:short(text,290),me,source,buttons});
  t.msgs=t.msgs.slice(-26);
 }
 function note(w,text){
  const t=thread(w);
  t.facts=[...t.facts.filter(x=>x!==text),text].slice(-8);
 }
 function bulletin(w,title,body){
  if(s.stories.some(x=>x.title===title&&Math.floor(x.at/DAY)===day()))return;
  s.stories.push({w,at:now(),title,body});s.stories=s.stories.slice(-18);
 }
 function facts(w){
  const t=thread(w),C=core(),p=ls(),n=alias(w),r=[];
  if(t.name)r.push('你让我叫你'+t.name);
  if(t.like)r.push('你喜欢'+t.like);
  if(w!=='lu'){
   const cnt=(C?.S?.step[w]||0)+(C?.S?.reps[w]||0);
   if(cnt)r.push('你帮我做过'+cnt+'件事');
   const m=p?.memories?.find(m=>m.who===n);
   if(m?.what&&!Object.values(dates).some(d=>d[0]===m.what))r.push(m.what);
  }
  return [...new Set([...r,...t.facts.slice(-3).reverse()])];
 }
 function report(w,title,body,msg){
  if(s.events[title]>now()-20)return;
  s.events[title]=now();
  bulletin(w,title,body);note(w,msg);note('lu',title);
  log(w,msg,false,'街坊来信');notify();
 }
 const on=(e,f)=>ctx.on(e,v=>{try{f(v)}catch(err){console.warn('小鹭事件',e,err.message)}});
 on('contact_done',q=>{if(q&&valid(q.who))report(q.who,'街坊互助 · '+q.n,
    '你替'+alias(q.who)+'办妥了这件事，拿到 ¥'+q.money+'，信用分 +'+q.credit+'。','上回那件「'+q.n+'」多亏了你，改天见面再好好谢你。')});
 on('gift',q=>{if(q&&valid(q.npc)){
   const gift=ctx.game.itemName?.(q.id)||'手信';report(q.npc,'一份来自你的手信','你把'+gift+'送给了'+alias(q.npc)+'。','你送我的'+gift+'我一直记得，下次换我带点好吃的。')
 }});
 on('city_race',q=>{if(q?.place>0)report('chen',q.place===1?'城市赛冠军诞生':'城市赛冲线 · 第'+q.place+'名',
  '你在城市赛中拿到第'+q.place+'名。'+(q.place===1?'终点线边的观众都在为你欢呼。':''),'那次城市赛你拿了第'+q.place+'名！你最喜欢哪一段弯道？')});
 on('sport',q=>{if(q?.win)report('min','球场捷报'+(Array.isArray(q.scores)?' · '+q.scores.join(' 比 '):''),'你赢下了一场比赛。','听说你赢球了！下回比赛前告诉我，我去拍你。')});
 on('job_shift',q=>{if(q?.total>0){
   const j=ctx.work?.jobs?.().find(j=>j.id===(q.site||q.id)),n=j?.shop||'今天的兼职';
   report('zhou','打工手记 · '+n,'你下班了，这一班挣到 ¥'+q.total+'。','上回你打工赚的 ¥'+q.total+'，打算存着还是犒劳自己？')
 }});
 on('photo',q=>{if(q?.accepted===false)return;
   const spot=short(q?.where,25)||loc();
   report('min','镜头里的'+spot,'一张新照片留在你的厦门相册里。','记得你在'+spot+'拍过照，最喜欢那里的哪一处？');
   complete('photo');
 });
 on('home_cook',q=>{
   const dish=recipes.find(r=>r.id===q?.dish)?.n||'家常菜';
   report('cai','家里开灶 · '+dish,'今天你的厨房端出了一道'+dish+'。','那盘'+dish+'做得如何？下回到八市挑点新鲜食材。');
   complete('cook');
 });
 on('egret_meal',q=>{if(q?.pal===s.date?.w)complete('meal')});
 on('stamp',p=>{if(typeof p==='string'){note('lu','你去过'+p);save()}});
 function proposal(w,kind){
  if(s.date||s.lastDone===day())return false;
  const [title,,line]=dates[kind];
  s.date={w,kind,accepted:false,end:now()+360,m:0};s.lastCall=day();
  log(w,line,false,'邀约 · '+title);notify();return true;
 }
 function validPal(a){const p=life()?.outing?.();return p?.id===a.w&&p.egret&&p.end===a.end}
 function accept(){
  const a=s.date;
  if(!a||a.accepted||a.end<=now())return false;
  const until=now()+180;
  if(!life()?.invitePal(a.w,alias(a.w),until))return false;
  a.accepted=true;a.end=until;lastPos=null;
  log(a.w,'约好啦，'+dates[a.kind][1]+'。我陪你到 '+clockText(a.end)+'。',false,'同行中');
  notify();return true;
 }
 function endDate(msg){
  const a=s.date;if(!a)return;
  s.date=null;
  if(a.accepted&&validPal(a))life()?.finishPal(a.w);
  log(a.w,msg,false,'邀约结束');notify();
 }
 function complete(k){
  const a=s.date;if(!a?.accepted||a.kind!==k||now()>=a.end||!validPal(a)||s.lastDone===day())return;
  const [title]=dates[k],w=a.w;
  s.date=null;s.lastDone=day();
  const memory={meal:'一起吃过饭',cook:'在家做过饭',photo:'一起拍过照',walk:'结伴走过了 120 米'}[k];
  note(w,'我们'+memory);log(w,{meal:'刚才那顿饭吃得真香！下次换我挑店。',cook:'这顿饭太香了。下次我来洗碗！',photo:'照片记得留给我呀，我们下回再约。',walk:'走完这段路，心里都亮堂了。下次再约！'}[k],false,'同行完成');
  bulletin(w,'今日同游 · '+alias(w),'你和'+alias(w)+memory+'。'+(k==='meal'?'从找店到落座，这顿饭有了伴。':'今天又多了一段共同回忆。'));
  save();life().finishPal(w,title);
  ctx.toast?.(title+' · 已完成',alias(w)+'好感 +5 · 心情 +6');changed();
 }
 function chooseDate(w){
   if(mood()<35)return 'walk';
   if((ls()?.full??65)<42)return 'meal';
   if(w==='cai'&&life()?.home?.())return 'cook';
   if(mood()>=80||w==='min'||w==='qin')return 'photo';
   return ['meal','walk','photo'][(Math.max(day(),0)+ids.indexOf(w))%3];
 }
 let lastPos=null,delay=0,elapsed=0;
 function tick(dt){
  const a=s.date;
  if(a?.accepted&&a.kind==='walk'){
   const p=ctx.getMode?.()==='walk'?ctx.__P:null;
   const step=nearby(p,lastPos);lastPos=p?{x:p.x,z:p.z}:null;
   if(step>0&&step<=Math.min(4,dt*12+.3)&&validPal(a)){a.m+=step;if(a.m>=120)complete('walk')}
  }
  delay+=dt;elapsed+=dt;if(delay<1)return;delay=0;
  if(!life()||!core()||!isPlaying())return;
  if(s.date){
    if(now()>=s.date.end||s.date.accepted&&!validPal(s.date)){endDate('今天先到这里吧，下次再约。');return}
    if(s.date.accepted&&s.date.kind==='walk')save();
    return;
  }
  if(elapsed<30||s.lastCall===day()||s.lastDone===day()||ctx.phoneUI.open||ctx.cutscene||life().outing?.())return;
  const recent=[...s.stories].reverse().find(v=>v.w!=='lu'&&now()-v.at<DAY);
  const w=recent?.w||core().WHO.find(core().met)||['lin','qin','min','cai','chen','zhou','shen','hai'][day()%8];
  if(proposal(w,chooseDate(w)))ctx.toast?.(alias(w)+'约你'+dateName(s.date.kind),'手机 → 小鹭 → 邀约');
 }
 function dateInfo(){
  const a=s.date;if(!a)return null;
  return {...a,title:dateName(a.kind),how:dates[a.kind][1],remaining:Math.max(0,a.end-now())};
 }
 function contactJob(w){
  const C=core(),p=C?.D.people[w];if(!p)return null;
  const find=action('去找'+p.n,'find',w);
  if(!C.met(w))return local('我在'+p.where+'。咱们还没当面认识，先来打个招呼吧。',find,page('看主线','task'));
  const mine=C.mine(w),offer=C.offer(w),j=C.by.get(mine?.id||offer?.id)||C.plan(w,C.S,day(),true);
  if(mine)return local('「'+j.t+'」还在做呢。'+(ctx.taskpoints?.ext?.text?.('ct:'+j.id)||''),action('追踪这件事','track',j.id));
  const why=C.why(w,day(),ctx.taskpoints?.credit?.()||0,true);
  if(!j||C.S.hand.length>=3)return local('先把手上的事办完，咱们再聊下一件。',page('看委托','links'));
  if(!offer&&(why||C.S.asked[w]===day()&&!j.perk))
   return local(why==='credit'?'这件事需要信用分达到 '+j.need+'。先从别的工作开始吧。':'今天没新活啦，过些时候再联系。',page('找兼职','work'));
  return local(j.say+' 报酬 ¥'+j.r.money+'，限时 '+(j.days||1)+' 天。',action('接下 · '+j.t,'take',j.id),page('看详情','links'));
 }
 function work(q){
  const p=ctx.__P,st=ctx.game.S?.st??100;
  const options=(ctx.work?.jobs?.()||[]).filter(j=>!j.locked&&j.open&&!j.park&&j.st<=st&&Number.isFinite(j.at?.x));
  options.sort((a,b)=>Number(!!a.cut)-Number(!!b.cut)||nearby(a.at,p)-nearby(b.at,p));
  const j=options[0];
  const goal=Number(q.match(/(?:攒到|赚到|存到|目标)\s*[￥¥]?(\d{1,8})/)?.[1]);
  const gap=goal-Math.floor(ctx.wallet?.money||0);
  const intro=goal&&!ctx.wallet?.infinite?(gap>0?'还差 ¥'+gap+'。':'你已经攒够了！'):'';
  return j?local(intro+j.shop+'在招'+j.title+'，现在营业。'+(j.cut?'今天同岗工资有折扣。':'底薪 ¥'+j.pay.base+'。')+'到员工位按 F 打卡。',action('导航去上班','work',j.id),page('更多岗位','work')):
    local('暂时没找到体力够、正在营业的岗位。先看看打工平台的班次吧。',page('打开打工平台','work'));
 }
 function places(){
   return [...guide().map(p=>({name:p.n,x:p.x,z:p.z})),...(ctx.spots||[])]
    .filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.name&&p.name.length>=2);
 }
 function sight(q){
   const dest=places(),alias=q.replace(/厦大/g,'厦门大学').replace(/双子塔/g,'世茂海峡大厦');
   const tidy=s=>s.replace(/[\s·。！？，]/g,'');
   const part=tidy(alias.replace(/我想去|带我去|我要去|想去|去|导航到|带路|导航|怎么走|在哪里|在哪|请问/g,''));
   const place=dest.filter(p=>tidy(alias).includes(tidy(p.name))).sort((a,b)=>b.name.length-a.name.length)[0]||
    (part.length>=2&&dest.find(p=>tidy(p.name).includes(part)))||
    (/日落|海边|散心|约会|晚霞|海风/.test(q)?dest.find(p=>/演武大桥观景|白城沙滩|黄厝海滩/.test(p.name)):null);
   if(!place)return local('我可以帮你找游戏里的地点。试试输入“去中山路”或“去白城沙滩”。',page('打开地图','map'));
   return local('你在'+loc()+'，可以去'+place.name+'。'+(ctx.weather?.rain>.25?'正在下雨，记得带伞。':'到了按 K，可以留张照片。'),action('导航 · '+place.name,'spot',place.name));
 }
 function kitchen(){
  const ok=recipes.filter(r=>!r.tool&&life()?.missing(r.needs)?.length===0);
  return local(ok.length?'现有食材能做'+ok.map(r=>r.n).join('、')+'。回家到厨房开灶吧。':'手头还凑不齐基础菜。试试番茄炒蛋，准备番茄 1 份和鸡蛋 2 个。',action('看看食材','life','bag'),action('去买菜','life','shop'));
 }
 function reply(w,q){
  const t=thread(w),isLu=w==='lu',f=facts(w),C=core();
  if(/记得|记住了吗|我叫什|我是谁|我喜欢什|我最喜欢什么|以前|上次|我的名字是什么/.test(q))
   return local(f.length?'我记得，'+f.slice(0,4).map(x=>/[。！？]$/.test(x)?x:x+'。').join(''):'我们才刚聊起来。告诉我“叫我阿南”或者“我喜欢海风”，我就能记住。');
  let m=q.match(/(?:叫我|我叫|我的名字是|我的昵称是)([\u4e00-\u9fff\w·]{1,12})/);
  if(m){t.name=m[1];return local('记住了，以后我就叫你'+t.name+'。')}
  m=q.match(/(?:我最喜欢|我喜欢|我爱吃|我最爱|我的喜好是)([^，。！？,!?]{1,22})/);
  if(m){t.like=m[1];return local('好呀，我记得你喜欢'+t.like+'。下次聊起来就知道啦。')}
  if(/一起|约我|约你|出来玩|请你吃|想见|邀请|聚一聚/.test(q)){
   if(s.date)return local('你已经有一个和'+alias(s.date.w)+'的约啦。',action('查看邀约','dates'));
   if(s.lastDone===day())return local('今天的约已经圆满完成了，明天再约吧。');
   const pal=isLu?(mood()<35?'lin':'qin'):w;
   const kind=/下厨|做菜|做客|做饭|炒菜/.test(q)?'cook':/吃|饭|餐/.test(q)?'meal':/拍照|合影/.test(q)?'photo':/散步|走走/.test(q)?'walk':chooseDate(pal);
   proposal(pal,kind);return local((isLu?alias(pal)+'已经回你啦。':'等你确认啦。')+'点开邀约，我们就能出发。',action('查看邀约','dates'));
  }
  if(/赚钱|挣[钱到点\d]|赚\s*\d|有活|接活|找活|打工|工作|委托|缺钱|没钱|兼职|赚点|赚到|攒到|存到|接单|有钱|找钱/.test(q))return !isLu&&C?contactJob(w):work(q);
  if(/心情|难过|不开心|好烦|低落|伤心|开心|体力|好累|无聊/.test(q)){
   const task=ls()?.task;
   const info='心情 '+mood()+' · '+moodName(mood())+'，体力 '+Math.round(ctx.game.S?.st??100)+'。';
   return task?local(info+task.who+'约你「'+task.n+'」：'+task.desc+'。',action('看心情任务','life','today')):local(info+'要不要找人陪你走走？',action('找个伴','list'));
  }
  if(/冰箱|做饭|做菜|食材|下厨|菜谱|能做什么菜/.test(q))return kitchen();
  if(/买菜|超市|商超/.test(q))return local('打开大商超就能选菜，也可以看看家里还缺什么。',action('大商超','life','shop'),action('看背包','life','bag'));
  if(/新闻|大事|早报|报纸/.test(q))return local(s.stories.at(-1)?.body||'看看今天的鹭岛早报，现场的事也能去帮忙。',page('鹭岛早报','news'));
  if(/余额|多少钱|存款|钱包/.test(q))return local('你现在'+(ctx.wallet?.infinite?'开着无限金钱。':'有 ¥'+Math.round(ctx.wallet?.money||0)+'。')+'收支可以在钱包查。',page('查账','wallet'));
  if(!isLu&&/找你|你在哪|见面|位置/.test(q)&&C){
   const p=C.D.people[w],time=p.hours?'通常 '+p.hours[0]+' 点到 '+p.hours[1]+' 点能找到我。':'';
   return local('我在'+p.where+'。'+time,action('带我去','find',w));
  }
  if(/去|导航|哪[里儿]|在哪|怎么走|日落|晚霞|散心|想看海|海边|好玩|好看/.test(q))return sight(q);
  if(/吃|饿|美食|餐厅/.test(q))return local('你现在的饱腹度是 '+Math.round(ls()?.full??65)+'。想吃点厦门味道，试试沙茶面或海蛎煎。',page('附近美食','food'));
  if(/你好|在吗|哈喽|嗨|早上好|晚上好/.test(q))return local((t.name?t.name+'，':'')+neighbors[w][2]);
  if(/天气|下雨|气候/.test(q)){
   const weather=ctx.weather?.get?.();
   return local('现在是 '+clockText(now())+'，'+(weather?.name||'可以看看手机首页的天气预报')+'。'+(ctx.weather?.rain>.25?'下雨啦，沿中山路的骑楼逛逛吧。':'想去海边走走吗？'),action('查好去处','ask',ctx.weather?.rain>.25?'去中山路':'去看日落'));
  }
  if(isLu)return local('我能帮你找活、查食材、看邀约，也能查地点。说说你想先做哪一件？',page('找份兼职','work'),action('约个朋友','list'));
  const idle=C?.D.people[w]?.idle||[];
  return local([neighbors[w][3],...idle,neighbors[w][2]][(day()+t.msgs.filter(x=>x.me).length)%(idle.length+2)],action('想找你','find',w));
 }
 function setOnline(on){state.connected=!!on&&state.available;state.status='';changed()}
 async function send(w,value){
  const question=short(value,180);
  if(!valid(w)||!question||state.busy)return false;
  if(isSecret(question)){ctx.toast?.('请勿发送密钥','聊天框里不用填密钥');return false}
  const t=thread(w),recent=t.msgs.slice(-4).map(m=>(m.me?'我':'对方')+'：'+m.text.slice(0,75));
  log(w,question,true);const draft=reply(w,question);let source='本地',text=draft.text;
  if(state.connected){
   state.busy=w;state.status='';notify();
   try{
    const context=JSON.stringify({地点:loc(),游戏时间:clockText(now()),心情:mood(),记忆:facts(w).slice(0,5),最近对话:recent,游戏建议:draft.text,可用按钮:draft.buttons.map(b=>b.label)}).slice(0,1250);
    const result=await bridge({who:w,question,context});
    if(state.connected&&typeof result?.text==='string'&&result.text.trim()){
      text=result.text;source='在线';state.left=result.left;state.amount=result.held;
    }else if(state.connected){state.status=short(result?.reason,40)||'服务不可用';state.connected=false}
   }catch{state.status='网络未响应';state.connected=false}
   finally{state.busy=null}
  }
  log(w,text,false,source,draft.buttons);notify();return true;
 }
 return {s,state,send,seen,unread,setOnline,dateInfo,accept,cancel:()=>endDate('好呀，那就改天再聚。'),facts,tick,now,loc,mood,places};
}

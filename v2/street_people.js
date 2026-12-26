import {DUTY, RIG_GAIT} from './street_walk.js?v=1012';
import {streetDuet} from './street_duet.js?v=1012';
import {cast} from './island_cast.js?v=1012';
// 路人沿用原来的行走路径与远景实例。近景独立骨骼，衣服、脸型和头发取自玩家捏脸目录。
import {beginContact,impactPose,landContact} from './street_impacts.js';
import {figureMaterial,sharedFaces,streetTwin} from './street_twin.js?v=1012';
import {makeAvatarParts,randomLook} from './avatar_parts.js?v=1012';
import {pose,oldAvatar} from './avatar_rig.js?v=1012';
import {handProp,placeProp,holdUmbrella,textTarget,button,installPanelStyles,unlocked} from './people_props.js?v=1012';
import {outdoorShopEntries} from './nearby_shops.js?v=1012';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const STORE='xm.streetFriends.1';
const MAX_RIGS=9;
const jobs=['花店店员','咖啡师','摄影师','插画师','茶艺师','设计师','园艺师','书店店员','糕点师','民宿管家','旅行者','学生'];
const stories=['我今天去挑了几枝三角梅，放在窗台正合适。','刚磨了一批豆子，闻着像烤榛子。','落日快贴到海面时，记得回头看看街上的倒影。','我在给这条街画明信片。','我家喝茶习惯配两块馅饼，你呢？','最喜欢看老房子窗户上的花砖。','今天沿路找到了三种颜色的三角梅。','这两天在读一本厦门老照片集。','刚出炉的馅饼要放凉一点再咬。','今天又有新朋友来厦门了。','我爱走小路，转过弯经常会遇见惊喜。','下课了，我想去海边吹吹风。'];
function hash(x) {
  x=Math.imul(x^(x>>>16),0x7feb352d);
  x=Math.imul(x^(x>>>15),0x846ca68b);
  return (x^(x>>>16))>>>0;
}
// 风格固定在这位街坊的编号上，近远景切换与重新进街都保持一致。
const moods=[
  ['爽朗',1.09,.25,.072,'走呀，前面有场球赛，一起去加油？'],
  ['沉稳',1.02,-.09,.017,'我喜欢沿着老街散步，听骑楼下的人聊家常。'],
  ['好奇',.95,.09,.19,'刚才那个路口有家新店，你也发现了吗？'],
  ['悠闲',.88,-.17,.098,'慢慢走吧，等会儿海边的光会很好看。'],
  ['利落',1.16,.29,.032,'我正赶去码头，来得及一起坐下一班船！']
];
function manner(p){return moods[(p.person>>>5)%moods.length]}
function profile(p,look) {
  const n=p.person, id=look.age==='kid'?11:n%(jobs.length-1);
  const family='陈林黄张王李吴蔡郑杨洪许苏周郭曾叶钟庄彭方江赵沈';
  const given=['颂','小雨','知秋','明旭','阿青','海风','辰宇','安琪','嘉乐','一凡','小溪','云帆','宜宁','子扬','晓岚','小海','佳琪','可心','文静','语晴','念南','清和','又安','清源','梓涵'];
  const name=family[hash(n)%family.length]+(look.age==='elder'?'师傅':given[hash(n+2)%given.length]);
  return {name,temper:manner(p)[0],job:look.role||(look.age==='elder'?'退休':'')+jobs[id],story:look.role?('我是'+look.role+'，'+stories[id]):stories[id]};
}

// 共享每款衣服的顶点与材质；每次只克隆一副关节。离开近景即归还池中。
function actors(ctx,looks,batches) {
  // 远景的调色板在首次绘制前生成，不能依赖后台逐个预热的骨骼。
  if(sharedFaces)looks.forEach((o,i)=>{let seed=hash(i+7);o.distantBottom=randomLook(()=>{seed=hash(seed);return seed/4294967296}).bottom;});
  const T=ctx.THREE, group=new T.Group();
  group.name='街坊 · 近景';ctx.scene.add(group);
  const L={...T,SphereGeometry:class extends T.SphereGeometry {
    constructor(r,w=18,h=12,...rest){super(r,Math.max(6,Math.ceil(w*.46)),Math.max(4,Math.ceil(h*.52)),...rest)}
  }};
  const maker=makeAvatarParts(L);
  let slot=0;
  for(const c of looks)if(c.age==='adult'){
    const {job,look}=cast[slot++%cast.length];
    Object.assign(c,{role:job,outfit:look,distantBottom:look.bottom,hairStyle:look.hairStyle,hair:look.hairColor,skin:look.skin,shirt:look.topColor,pants:look.bottomColor,shoes:look.shoeColor,k:look.k,w:look.w,cap:look.hatColor});
  }
  const models=new Map(), idle=new Map(), live=new Map(), pending=new Set();
  const grounded=!new URLSearchParams(globalThis.location?.search).has('oldpv976');
  let shadowGeo,shadowMat;
  function contactShadow(a,p){
    if(!shadowGeo){
      const [cv,c]=ctx.cv(64,64),gradient=c.createRadialGradient(32,32,1,32,32,32);
      gradient.addColorStop(0,'rgba(31,27,38,.52)');gradient.addColorStop(1,'rgba(31,27,38,0)');
      c.fillStyle=gradient;c.fillRect(0,0,64,64);
      shadowGeo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
      shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false,toneMapped:false});
      shadowMat.userData.noToy=true;
    }
    if(!a.shadow){a.shadow=new T.Mesh(shadowGeo,shadowMat);a.root.add(a.shadow);}
    if(!p.impact){
      a.shadow.visible=true;a.shadow.position.set(0,.018,.035);
      a.shadow.scale.set(.71,1,.86);a.shadow.rotation.y=0;return;
    }
    const d=p.impact.down;
    a.shadow.visible=true;
    const body=p.impact.response;
    a.shadow.position.set(0,.013,body.f*.112*d);a.shadow.scale.set(.83+.46*d,1,.54+1.66*d);
    a.shadow.rotation.y=-body.f*body.roll*d;
  }
  const down=(fn)=>globalThis.requestIdleCallback?requestIdleCallback(fn,{timeout:650}):setTimeout(fn,50);
  let building=false;
  function build(index) {
    pending.delete(index);
    const clothes=looks[index];
    let s=hash(index+7);
    const lk=randomLook(()=>{s=hash(s);return s/4294967296});
    const src=maker.build(clothes.outfit||{...lk,hairStyle:clothes.hairStyle==='elder'?'side':clothes.hairStyle,
      hairColor:clothes.hair,skin:clothes.skin,hat:clothes.cap?'cap':null,hatColor:clothes.cap,
      topColor:clothes.shirt,bottomColor:clothes.pants,shoeColor:clothes.shoes,glasses:clothes.glasses?'gold':null});
    streetTwin(T,src,batches?.[index]);
    models.set(index,src);idle.set(index,[]);
  }
  function next() {
    const index=pending.values().next().value;
    if(index===undefined){building=false;return}
    build(index);
    down(next);
  }
  function warm(m,urgent=false){
    if(models.has(m))return;
    if(urgent){build(m);return}
    pending.add(m);if(!building){building=true;down(next)}
  }
  function take(m) {
    if(!models.has(m)){warm(m);return null;}
    if(idle.get(m).length)return idle.get(m).pop();
    const root=new T.Group(), original=models.get(m).userData.inner;
    const mesh=new T.SkinnedMesh(original.geometry,figureMaterial(ctx,original.material));
    const hips=original.skeleton.bones[0].clone(true);
    mesh.add(hips);root.add(mesh);
    const bones=original.skeleton.bones.map(b=>hips.getObjectByName(b.name));
    mesh.bind(new T.Skeleton(bones,original.skeleton.boneInverses),original.bindMatrix);
    mesh.frustumCulled=false;mesh.castShadow=false;
    const pair=n=>['L','R'].map(side=>hips.getObjectByName(n+'.'+side));
    const hands=pair('hand'),phone=hands[1].children[0];
    const rig={style:looks[m].outfit?.top,eyelids:hips.getObjectByName('blink'),fringe:hips.getObjectByName('fringe'),hips,spine:hips.getObjectByName('spine'),head:hips.getObjectByName('head'),
      arms:pair('arm'),legs:pair('thigh'),elbows:pair('elbow'),knees:pair('knee'),feet:pair('ankle'),hands,phone};
    root.userData.arms=rig.arms;
    const umbrella=handProp(T,m%2?'sun':'sea'), bag=handProp(T,'bag');
    root.add(umbrella,bag);
    return {root,mesh,rig,umbrella,bag,m};
  }
  function release(p,a){
    live.delete(p);group.remove(a.root);p.noWeatherUmbrella=false;
    const pool=idle.get(a.m);
    if(pool.length<2) pool.push(a); else a.mesh.skeleton.dispose();
  }
  function draw(p,time,talk){
    let a=live.get(p);
    const retained=!!a;
    if(!a){
      // 第一次出场恰好发生碰撞时立即建好同款骨架，避免先倒下实例、再切回站立的人。
      if(p.impact&&!models.has(p.m))build(p.m);
      a=take(p.m);if(!a)return false;
      group.add(a.root);live.set(p,a);
    }
    const {root,rig,umbrella,bag}=a, age=looks[p.m].age;
    root.visible=!p.socialHidden;if(!root.visible)return true;
    const factor=age==='kid'?.81:age==='elder'?.95:1;
    root.scale.set(p.sc*looks[p.m].w,p.sc*looks[p.m].k,p.sc*looks[p.m].w).multiplyScalar(factor);
    root.position.set(p.x,p.y,p.z);
    if(p.impact&&!p.impact.response.joints){
      if(!retained)pose(rig,'walk',p.s*p.dir*6.2);
      beginContact(p,rig,retained?root.rotation.y:p.bearing);
    }
    root.rotation.y=talk?Math.atan2(ctx.__P.x-p.x,ctx.__P.z-p.z):p.bearing;
    rig.hips.rotation.set(0,0,0);
    if(a.shadow)a.shadow.visible=false;
    if(p.impact){
      umbrella.visible=bag.visible=false;p.noWeatherUmbrella=true;
      a.action=null;a.then=0;
      contactShadow(a,p);
      pose(rig,p.impact.t<p.impact.stand-.25?'idle':'walk',p.s*p.dir*6.2);
      root.rotation.y=impactPose(p,rig,p.bearing);
      landContact(p,a);
      return true;
    }
    if(grounded&&p.distance<10)contactShadow(a,p);
    umbrella.visible=p.noWeatherUmbrella=!!p.raining;
    bag.visible=!p.raining&&!['dance','snap','stretch'].includes(p.action)&&(p.bag||p.person%5===2)&&age!=='kid';
    const period=p.distance<6||talk?0:1/24;
    if(!a.then||time-a.then>=period||p.action!==a.action||a.wet!==!!p.raining){
      a.then=time;a.action=p.action;a.wet=!!p.raining;
      const onFoot=p.action==='walk'||p.action==='run';
      const gait=grounded&&onFoot?(p.action==='walk'?RIG_GAIT:.292):0;
      // 实例从脚跟落地开始计步，骨骼从支撑脚位于胯部正下方开始。
      const phase=Number.isFinite(p.ph)?p.ph-Math.PI*DUTY:p.s*p.dir*(gait?1/(gait*root.scale.z):6.2);
      pose(rig,p.action,onFoot?phase:time,0,gait);
      if(p.action==='walk'&&!p.raining){
        const [, ,swing,gaze]=manner(p),bias=Math.sin(phase);
        rig.head.rotation.y+=gaze*Math.sin(time*1.07+p.person%9);
        rig.spine.rotation.x+=swing*.19;
        rig.spine.rotation.z+=gaze*.25*bias;
        for(let j=0;j<2;j++){
          rig.arms[j].rotation.x+=(j?-1:1)*swing*bias;
          rig.elbows[j].rotation.x-=Math.max(0,swing)*.7;
        }
      }
      if(p.st>0){   // 样子（street_crowd.js）：老人驼背，看手机
        if(p.sty===1){rig.spine.rotation.x+=.3*p.st;rig.head.rotation.x-=.22*p.st;for(const arm of rig.arms)arm.rotation.x-=.26*p.st;}
        if(p.sty===3&&p.action==='walk'&&!p.raining){rig.phone.visible=true;rig.arms[1].rotation.set(-.62,-.16,.03);rig.elbows[1].rotation.set(-1.75,0,0);rig.head.rotation.x=.34;}
      }
      if(!p.raining)gesture(rig,p.action,time);
      if(umbrella.visible)holdUmbrella(root,umbrella);
      if(bag.visible){
        rig.arms[0].rotation.set(.1*Math.sin(phase),0,-.29);
        placeProp(root,bag,rig.arms[0]);
      }
    }
    return true;
  }
  return {group,live,draw,release,models,warm};
}



const anecdotes={
  企业负责人:'刚开完会，来街上走两步。傍晚看看鹭江，今天的烦恼就忘了一半。',舞者:'我在练一支新舞，下一拍跟着我试试？',港区工人:'今天码头可热闹了，靠岸的时候海鸥都跟过来了。',画廊主理人:'我在收集厦门街角的颜色，你喜欢红砖还是琉璃瓦？',
  客轮船长:'航线天天走，海上的晚霞却没有两天一样。',园艺师:stories[6],篮球教练:'突破前先看对手的重心。想去体育中心跟我过两招吗？',文创店员:'新到了一批手绘明信片，我们一起去逛逛吧。',赛车手:'海风很大，今天绕岛兜风一定很舒服。',咖啡师:stories[1],摄影师:stories[2],运动教练:'运动前先活动手腕和肩膀，今天想挑战哪一项？'
};
const actionLines={
  hold:['牵手散步','风很舒服，下次再一起走走。'],shake:['握手','很高兴认识你，常来这条街走走。'],five:['击掌','配合得真好！'],hug:['拥抱','谢谢你，今天的心情好多啦。'],
  dance:['一起跳舞','再练两次，咱们就能一起上台了！'],photo:['合影','这张合影有风吹过的感觉。'],gift:['送礼','谢谢你的馅饼！下回我带花生汤来。'],
  coffee:['喝咖啡','海风配咖啡，这一刻真舒服。'],shop:['一起逛街','这里好多有趣的小玩意儿。']
};

function dialogue(ctx,looks) {
  installPanelStyles();
  const sheet=document.createElement('style');
  sheet.textContent=`
    #xmPasser .x-rel {display:flex;margin:5px 0 10px;align-items:center;gap:5px;font-size:12px;color:#805337}
    #xmPasser .x-rel i{font:900 18px/1 system-ui;color:#e7d5c1;letter-spacing:2px;font-style:normal}
    #xmPasser .x-rel b{color:#ef7144}
    #xmPasser nav{display:flex;gap:4px;background:#f9e6cb;padding:4px;border-radius:15px;margin-bottom:8px}
    #xmPasser nav button{flex:1;border:0;box-shadow:none;border-radius:11px;min-height:34px;background:transparent;padding:3px}
    #xmPasser nav button[aria-pressed=true]{background:#fff;color:#b2430a;box-shadow:0 2px #dfb788}
    #xmPasser .choices button{border-radius:12px;min-height:40px;padding:5px}
    #xmPasser .choices button:only-child,#xmPasser .choices .wide{grid-column:1/-1}
    #xmPasser .board p{min-height:44px}
    #xmPasser .x-cancel{background:#2a2736da;border-color:#fac488;color:white;font-weight:500}
    body.xstreetPair :is(#hudR,#bar,#qarrow,#where,#help,#xent,#cross,#credit,.xprompt){visibility:hidden!important;pointer-events:none!important}
    body.xstreetPair #xmPasser{bottom:max(22px,env(safe-area-inset-bottom))}
    body.xstreetPair #toast{top:max(16px,env(safe-area-inset-top))!important;width:90%}
    body.xstreetPair #toast .a{font-size:19px;line-height:1.25}
    @media(min-width:900px){#xmPasser.chatting{left:18px;transform:none}}
    @media(max-width:620px){#xmPasser.chatting{bottom:105px}#xmPasser .board{max-height:58dvh}}
    @media(max-height:560px){#xmPasser.chatting{left:10px;bottom:65px;transform:none}#xmPasser .board{width:min(330px,68vw);max-height:79dvh;padding:9px}#xmPasser .board p{font-size:13px;min-height:0;padding:7px}}
  `;document.head.append(sheet);
  const el=document.createElement('section');
  el.id='xmPasser';el.className='xneigh';el.hidden=true;
  el.setAttribute('aria-label','街坊闲聊');document.body.append(el);
  let people={},task=null,memory={};
  try{const data=JSON.parse(localStorage.getItem(STORE));people=data?.people||{};task=data?.task||null;memory=data?.memory||{}}catch{}
  function save(){try{localStorage.setItem(STORE,JSON.stringify({people,task,memory}))}catch{}}
  let near=null,talk=null,info,score,msg,options,ask,now=0,lastCheck=-1,cancel=null;
  const liked=()=>people[talk.person]||0;
  const day=()=>Math.floor((ctx.game?.clock?.()??720)/1440);
  function remember(id,what,amount=1){
    const item=memory[id]??={};
    if(what)item.last=what;
    item.day=day();
    people[id]=Math.min(5,(people[id]||0)+amount);save();
  }
  function credit(amount,what){
    remember(talk.person,what,amount);paint();
  }
  function paint(){
    const heart=document.createElement('i'),full=document.createElement('b');
    full.textContent='♥'.repeat(liked());heart.append(full,'♥'.repeat(5-liked()));
    score.replaceChildren(info.job,' · '+info.temper+' · ',['初识','街坊','熟人','朋友','好友','挚友'][liked()],heart);
  }
  function close(){
    cancel?.();
    if(talk)talk.pauseUntil=0;
    el.classList.remove('chatting');
    el.hidden=true;el.replaceChildren();talk=near=null;
  }
  function tell(s){msg.textContent=s}
  function directions(s){
    const p=ctx.__P, angle=Math.atan2(s.x-p.x,s.z-p.z)-p.yaw;
    const d=['前面','右前方','右边','右后方','后面','左后方','左边','左前方'];
    return s.name+'在你'+d[(Math.round(angle*4/Math.PI)%8+8)%8]+'，直线约 '+Math.ceil(distance(s,p))+' 米。';
  }
  function start(){
    if(!near||!unlocked(ctx)||distance(near,ctx.__P)>3.8)return;
    talk=near;const look=looks[talk.m];
    info=profile(talk,look);
    const record=memory[talk.person]??={};
    const friend={...info,id:talk.person,
      size:talk.sc*(look.age==='kid'?.81:look.age==='elder'?.95:1),
      look:look.outfit||ctx.streetPeople.pool.models.get(talk.m)?.userData.look||{hairColor:look.hair,skin:look.skin,topColor:look.shirt,bottomColor:look.pants}};
    ctx.moves?.close?.();document.exitPointerLock?.();
    const board=document.createElement('div');
    board.className='board';el.classList.add('chatting');
    const header=document.createElement('header');
    const quit=button('×',close);quit.setAttribute('aria-label','结束闲聊');
    header.append(info.name,quit);
    score=document.createElement('div');score.className='x-rel';
    msg=document.createElement('p');msg.setAttribute('aria-live','polite');
    const tabs=document.createElement('nav');
    options=document.createElement('div');options.className='choices';
    board.append(header,score,msg,tabs,options);el.replaceChildren(board);el.hidden=false;
    const p=ctx.__P, targets=[...(ctx.spots||[]),...(ctx.metroEnts?.all||[]).map(a=>({name:a.st.name+'站 '+a.E.ref+' 口',x:a.E.x,z:a.E.z}))].filter(s=>s.name&&Number.isFinite(s.x+s.z)&&distance(s,p)>8);
    targets.sort((a,b)=>distance(a,p)-distance(b,p));
    const shops=outdoorShopEntries(ctx,p).sort((a,b)=>distance(a,p)-distance(b,p));
    const places=shops.filter(s=>s.type==='吃'&&distance(s,p)>5);
    // 双人镜头需宽敞的步行区。商铺门位只是收银交互点，直接站过去容易被柜台挡住。
    const mall={name:'中山路步行街',x:-1518,z:-1501.8,yaw:1.68};
    let route=0,meal=0;
    const minute=(ctx.game?.clock?.()??720)%1440;
    const time=minute>=1080||minute<300?'晚上好':minute<720?'早上好':'下午好';
    function greet(){
      tell(time+'，'+(liked()?'又见面了！':'我是'+info.name+'。')+(talk.raining?'路面有点滑，慢慢走。':minute<660?'早起最适合沿海边散步。':minute>1100?'一起看看今晚的灯光吧。':'今天逛得怎么样？'));
      if(record.greeted!==day()){record.greeted=day();credit(1);}
      ctx.avatar?.wave?.();talk.wave=now+1.9;
    }
    function chatter(){
      options.append(button('打个招呼',greet,true),button('聊聊天',()=>tell((talk.chats=(talk.chats||0)+1)%2?manner(talk)[4]:(anecdotes[info.job]||info.story))),
        button('问个路',()=>tell(targets.length?directions(targets[route++%targets.length]):'手机地图里可以查到最近的景点。')),
        button('附近美食',()=>tell(places.length?directions(places[meal++%places.length]):'去八市逛一圈吧，记得尝尝沙茶面！')));
      const stop=targets.find(q=>distance(q,p)>32&&distance(q,p)<650);
      if(task)options.append(button('查看委托',()=>tell(task.who+'托你去看看。'+directions(task)),true),
        button('放弃委托',()=>{task=null;save();show(0)}));
      else if(stop&&talk.person%3===0){
        const take=button('接下委托',()=>{
          task={name:stop.name,x:stop.x,z:stop.z,from:talk.person,who:info.name};
          save();tell('帮我看看'+stop.name+'附近的情况，走到目的地就好。'+directions(stop));
          take.disabled=true;
        },true);
        options.append(take);
      }
    }
    function together(kind,place){
      if(cancel||!talk||!unlocked(ctx))return;
      const [label,line]=actionLines[kind],isGift=kind==='gift',cost=isGift?12:kind==='coffee'?16:0;
      if(isGift&&record.gift===day())return tell('今天已经收过你的馅饼啦，明天再见！');
      if(cost&&!ctx.wallet?.spend(cost,'街坊 · '+label))return tell('还差一点零钱，先一起去散步吧。');
      const local=talk;
      if(isGift){record.gift=day();credit(1,'你送我的馅饼特别香。');}
      if(place)ctx.teleport(place.x,place.z,place.yaw);
      ctx.avatar?.moves?.stop();
      board.hidden=true;el.classList.remove('chatting');
      const stop=button(label+'　·　结束',()=>cancel?.());
      stop.className='x-cancel';el.append(stop);
      cancel=streetDuet(ctx,local,friend,kind,complete=>{
        cancel=null;stop.remove();
        if(complete&&!isGift){
          const first=record[kind]!==day();
          record[kind]=day();
          credit(first?1:0,place?'上次一起去的'+place.name+'，还记得吗？':'上次和你'+label+'很开心。');
        }
        if(place){
          close();
          ctx.toast?.(friend.name+' · '+place.name,complete?line:'下次再约！');
        }else {
          board.hidden=false;el.classList.add('chatting');
          if(isGift)show(1);
          if(complete||isGift)tell(line);
        }
      });
    }
    function acts(){
      for(const action of ['shake','five','hug','hold','dance','photo'])options.append(button(actionLines[action][0],()=>together(action),action==='five'));
      const b=button(record.gift===day()?'今日已送礼':'送馅饼 ¥12',()=>together('gift'));b.disabled=record.gift===day();options.append(b);
    }
    function dates(){
      const duel=button('去体育中心单挑',()=>{
        if(!ctx.sport?.invite?.(friend))return tell('球场暂时没开放，等一会儿再约吧。');
        close();
      },true);
      duel.className+=' wide';
      options.append(duel,button('请喝咖啡 ¥16',()=>together('coffee')),button('一起逛街',()=>together('shop',mall)));
      tell('咖啡就在这里喝。约球会直接去体育中心，逛街会一起前往中山路步行街。');
    }
    function show(i){
      [...tabs.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      options.replaceChildren();
      if(i<2)tell(i===1?'动作结束后可以继续聊天，合影会存入手机相册。':anecdotes[info.job]||info.story);
      [chatter,acts,dates][i]();
    }
    ['闲聊','互动','邀约'].forEach((label,i)=>tabs.append(button(label,()=>show(i))));
    show(0);paint();
    tell(talk.raining?'这阵雨来得真快，还好带了伞。':record.last|| (liked()?'又见面啦，今天想去哪儿？':time+'，我叫'+info.name+'。有什么能帮你的吗？'));
    talk.wave=now+1.4;quit.focus({preventScroll:true});
  }
  function reply(a,kind){
    a.pauseKind=kind==='dance'?'dance':'wave';
    a.wave=a.pauseUntil=now+(kind==='dance'?4:1.85);
    a.replyAfter=now+12;
  }
  addEventListener('keydown',e=>{
    if(e.repeat||textTarget(e))return;
    if(e.code==='Escape'&&talk){e.preventDefault();e.stopImmediatePropagation();cancel?cancel():close()}
    else if(e.code==='KeyR'&&near&&unlocked(ctx)){
      e.preventDefault();e.stopImmediatePropagation();talk?close():start();
    }else if(e.code==='KeyU'&&near&&!talk&&unlocked(ctx))reply(near,'wave');
  },true);
  function update(time,list) {
    now=time;
    if(cancel){if(ctx.cutscene?.streetPair!==true)cancel();return;}
    if(now-lastCheck<.13)return;
    lastCheck=now;
    if(!ctx.__P||!unlocked(ctx)||ctx.moves?.open){if(!el.hidden)close();return}
    const p=ctx.__P;
    if(task && distance(task,p)<11 && Math.abs(p.y-ctx.ground(p.x,p.z))<3){
      remember(task.from,'谢谢你上次帮我去看了'+task.name+'。',2);
      ctx.toast?.('已到达'+task.name,task.who+'向你道谢，好感提升');task=null;save();
    }
    if(talk){if(!list.includes(talk)||distance(talk,p)>4.8||Math.abs(talk.y-p.y)>1.6)close();return}
    let pick=null,best=4;
    for(const a of list) {
      if(Math.abs(p.y-a.y)>1.55)continue;
      const d=distance(a,p);if(d>3.7)continue;
      const dot=((a.x-p.x)*Math.sin(p.yaw)+(a.z-p.z)*Math.cos(p.yaw))/Math.max(d,.01);
      if(dot<.35&&d>1.35)continue;
      const weight=d+(1-dot)*1.3-(a===near?.3:0);
      if(weight<best&&!ctx.blocked?.((a.x+p.x)/2,(a.z+p.z)/2,p.y,true)){best=weight;pick=a}
    }
    const active=ctx.avatar?.moves?.active?.();
    if(pick&&now>(pick.replyAfter||0)&&['wave','dance','cheer','bow'].includes(active))reply(pick,active);
    if(pick===near)return;
    if(!pick){close();return}
    near=pick;
    const greeter=profile(near,looks[near.m]), known=!!people[near.person];
    const friendly=now>(pick.replyAfter||0)&&(known||near.person%4===0);
    if(friendly)reply(pick,'wave');
    ask=button('R　'+(friendly?greeter.name+(known?'又向你挥手':'向你打招呼'):'和'+greeter.name+'聊聊'),start);
    el.replaceChildren(ask);el.hidden=false;
  }
  function played(friend,score){
    remember(friend.id,'还记得上次单挑 '+score.join(' 比 ')+' 吗？再来一局吧。');
  }
  function dined(friend,dish){
    if(friend.id==null)return;
    remember(friend.id,'还记得一起吃的'+dish+'吗？下次再去吧。',0)
  }
  return {update,close,start,played,dined,get near(){return near},get talking(){return talk},get task(){return task},people};
}

function streetBreak(ctx,p,look){
  const minute=(ctx.game?.clock?.()??720)%1440;
  if(minute<540||/教练|舞者/.test(look.role))return 'stretch';
  if(minute>=1020&&minute<1170||look.role==='摄影师')return 'snap';
  if(minute>=1170||look.role==='企业负责人')return 'phone';
  return ['idle','stretch','phone','snap'][p.person%4];
}

function gesture(rig,name,time){
  if(name==='snap'){
    if(rig.phone)rig.phone.visible=true;
    for(let i=0;i<2;i++){
      rig.arms[i].rotation.set(-.98,0,(i?-1:1)*.42);
      rig.elbows[i].rotation.set(-1.68,0,0);
    }
    rig.head.rotation.x=-.13;
  }else if(name==='stretch'||name==='dance'){
    const dance=name==='dance',sway=Math.sin(time*(dance?8:2));
    rig.spine.rotation.z=.14*sway;
    for(let i=0;i<2;i++){
      const s=i?1:-1;
      rig.arms[i].rotation.set(-.3,0,s*(dance?1.17:.95*2.5)+sway*(dance?.9:.09));
      rig.elbows[i].rotation.x=dance?-.72:-.44;
    }
  }
}

export function streetPeople(ctx,looks,peds,posAt,batches){
  if(oldAvatar||new URLSearchParams(location.search).has('oldpeople'))return;
  const pool=actors(ctx,looks,batches), chat=dialogue(ctx,looks);
  let clock=0, nextSelect=0;
  const active=new Set();
  function assign(p) {
    const path=p.p, occupied=path.occupied??=new Set();
    let slot=0;
    while(occupied.has(slot))slot++;
    occupied.add(slot);p.slot=slot;
    p.person=hash(Math.imul(path.streetId+7,65537)+slot);
    p.m=p.person%looks.length;
  }
  function remove(p){
    p.p.occupied?.delete(p.slot);
    active.delete(p);
    if(pool.live.has(p))pool.release(p,pool.live.get(p));
  }
  function begin(dt,cam,show){
    clock+=dt;
    pool.group.visible=show;
    if(!show){if(chat.near&&!ctx.cutscene?.streetPair)chat.close();return}
    if(clock<nextSelect)return;
    active.clear();nextSelect=clock+.15;
    const list=[],car=ctx.drive?.S;
    // 进城和切车时，优先预热车头最近的一位。每次筛选至多立即创建一款，其他服装仍分帧生成。
    const nearCar=car?.on,si=nearCar?Math.sin(car.yaw):0,co=nearCar?Math.cos(car.yaw):0;
    let first=null,closest=7;
    for(const p of peds){
      let crossing=false;
      if(nearCar&&Math.abs((p.y??p.p.y??car.y)-car.y)<1.38){
        const x=p.x-car.x,z=p.z-car.z,along=(x*si+z*co)*(car.v<0?-1:1);
        crossing=along>0&&along<7&&Math.abs(x*co-z*si)<2.2;
        if(crossing&&along<closest){first=p;closest=along}
      }
      const d=Math.hypot(p.x-cam.x,p.z-cam.z,(p.y??cam.y)-cam.y);
      if(sharedFaces&&d<58)pool.warm(p.m);
      if(!crossing&&!p.impact&&d>(pool.live.has(p)?17:15)&&p!==chat.talking)continue;
      p.distance=d;list.push(p);
    }
    if(first)pool.warm(first.m,true);
    chat.update(clock,list.filter(p=>!p.impact));
    const priority=p=>p.impact?-4:p===first?-3:p===chat.talking?-2:p===chat.near?-1:p.distance-(pool.live.has(p)?1:0);
    list.sort((a,b)=>priority(a)-priority(b));
    const pr=ctx.fx?.autoRes?.pr??1;
    const limit=pr<=.65?4:pr<.84?6:MAX_RIGS;
    for(let i=0;i<list.length&&(i<limit||list[i].impact);i++)active.add(list[i]);
    for(const [p,a] of pool.live)if(!active.has(p))pool.release(p,a);
  }
  function speed(p) {
    if(!active.has(p)){
      // 简化行人恢复正常步速，同步清掉近景躲雨的跑步姿态。
      if(p.hurry||p.foundCover){p.hurry=p.foundCover=false;p.weatherNext=0;}
      return manner(p)[1];
    }
    if(p===chat.talking) return 0;
    if(clock<(p.pauseUntil||0))return 0;
    return p.hurry?1.75:manner(p)[1];
  }
  function draw(p,y,bearing) {
    p.y=y;
    if(p.impact)active.add(p);
    if(!active.has(p))return false;
    p.bearing=bearing;
    if(p.impact){p.action=p.impact.phase;return pool.draw(p,clock,false);}
    if(!(clock<p.weatherNext)){
      p.weatherNext=clock+.42;
      p.raining=ctx.weather?.rain>.12&&!ctx.weather?.sheltered?.(p.x,y,p.z);
      p.hurry=false;
      if(p.raining&&p.person%3===1){
        // 只沿已有步行线寻找近处的避雨点，楼板高度来自该路段。
        for(const dir of [p.dir,-p.dir]){
          const s=p.s+dir*4;if(s<0||s>p.p.len)continue;
          const [x,z]=posAt(p.p,s);
          if(ctx.weather?.sheltered?.(x,y,z)){p.dir=dir;p.hurry=true;p.foundCover=true;break}
        }
      }else if(p.foundCover){
        if(ctx.weather?.rain>.12)p.pauseUntil=clock+4;
        p.foundCover=false;
      }
    }
    if(p!==chat.talking&&!p.raining && (clock+p.person%31)%32<.22 && clock>(p.pauseUntil||0)) {
      p.pauseUntil=clock+2.5;p.pauseKind=streetBreak(ctx,p,looks[p.m]);
    }
    p.action=p.sit?.down>0&&p!==chat.talking?(p.sit.down>.5?'sit':'idle'):p===chat.talking?(p.wave>clock?'wave':'idle'):p.atCurb?'idle':
      clock<p.pauseUntil?p.pauseKind||'idle':p.hurry?'run':'walk';
    return pool.draw(p,clock,p===chat.talking||clock<p.wave);
  }
  function tablemates(){
    const result=[];
    for(const p of peds){
      if(!(chat.people[p.person]>0))continue;
      const look=looks[p.m],idx=cast.findIndex(c=>c.job===look.role);
      result.push({...profile(p,look),id:p.person,role:idx>=0?idx:Math.abs(p.m)%cast.length,stars:chat.people[p.person]})
    }
    return result.sort((a,b)=>b.stars-a.stars)
  }
  return ctx.streetPeople={begin,assign,speed,draw,remove,pool,chat,tablemates};
}

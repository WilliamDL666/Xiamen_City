import {cast} from './island_cast.js?v=969';
// 路人沿用原来的行走路径与远景实例。近景独立骨骼，衣服、脸型和头发取自玩家捏脸目录。
import {impactPose} from './pedestrian_impact.js?v=969';
import {figureMaterial,sharedFaces,streetTwin} from './street_twin.js?v=969';
import {makeAvatarParts,randomLook} from './avatar_parts.js?v=969';
import {pose,oldAvatar} from './avatar_rig.js?v=969';
import {handProp,placeProp,holdUmbrella,textTarget,button,installPanelStyles,unlocked} from './people_props.js?v=969';
import {outdoorShopEntries} from './nearby_shops.js?v=969';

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
function profile(p,look) {
  const n=p.person, id=look.age==='kid'?11:n%jobs.length;
  const family='陈林黄张王李吴蔡郑杨洪许苏周郭曾叶钟庄彭方江赵沈';
  const given=['颂','小雨','知秋','明旭','阿青','海风','辰宇','安琪','嘉乐','一凡','小溪','云帆','宜宁','子扬','晓岚','小海','佳琪','可心','文静','语晴','念南','清和','又安','清源','梓涵'];
  const name=family[hash(n)%family.length]+(look.age==='elder'?'师傅':given[hash(n+2)%given.length]);
  return {name,job:look.role||(look.age==='elder'?'退休':'')+jobs[id],story:look.role?('我是'+look.role+'，'+stories[id]):stories[id]};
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
    const d=p.impact.down;
    a.shadow.visible=true;
    a.shadow.position.set(0,.013,0);a.shadow.scale.set(.83+.46*d,1,.54+1.66*d);
  }
  const down=(fn)=>globalThis.requestIdleCallback?requestIdleCallback(fn,{timeout:650}):setTimeout(fn,50);
  let building=false;
  function next() {
    const index=pending.values().next().value;
    if(index===undefined){building=false;return}
    pending.delete(index);
    const clothes=looks[index];
    let s=hash(index+7);
    const lk=randomLook(()=>{s=hash(s);return s/4294967296});
    const src=maker.build(clothes.outfit||{...lk,hairStyle:clothes.hairStyle==='elder'?'side':clothes.hairStyle,
      hairColor:clothes.hair,skin:clothes.skin,hat:clothes.cap?'cap':null,hatColor:clothes.cap,
      topColor:clothes.shirt,bottomColor:clothes.pants,shoeColor:clothes.shoes,glasses:clothes.glasses?'gold':null});
    streetTwin(T,src,batches?.[index]);
    models.set(index,src);idle.set(index,[]);
    down(next);
  }
  function warm(m){
    if(models.has(m))return;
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
    if(!a){
      a=take(p.m);if(!a)return false;
      group.add(a.root);live.set(p,a);
    }
    const {root,rig,umbrella,bag}=a, age=looks[p.m].age;
    const factor=age==='kid'?.81:age==='elder'?.95:1;
    root.scale.set(p.sc*looks[p.m].w,p.sc*looks[p.m].k,p.sc*looks[p.m].w).multiplyScalar(factor);
    root.position.set(p.x,p.y,p.z);
    root.rotation.y=talk?Math.atan2(ctx.__P.x-p.x,ctx.__P.z-p.z):p.bearing;
    rig.hips.rotation.x=0;
    if(a.shadow)a.shadow.visible=false;
    if(p.impact){
      umbrella.visible=bag.visible=false;p.noWeatherUmbrella=true;
      a.action=null;a.then=0;
      contactShadow(a,p);
      pose(rig,p.impact.t<p.impact.stand?'idle':'walk',p.s*p.dir*6.2);
      root.rotation.y=impactPose(p,rig,p.bearing);
      return true;
    }
    umbrella.visible=p.noWeatherUmbrella=!!p.raining;
    bag.visible=!p.raining&&(p.bag||p.person%5===2)&&age!=='kid';
    const period=p.distance<6||talk?0:1/24;
    if(!a.then||time-a.then>=period||p.action!==a.action||a.wet!==!!p.raining){
      a.then=time;a.action=p.action;a.wet=!!p.raining;
      pose(rig,p.action,p.action==='walk'||p.action==='run'?p.s*p.dir*6.2:time);
      if(umbrella.visible)holdUmbrella(root,umbrella);
      if(bag.visible){
        rig.arms[0].rotation.set(.1*Math.sin(p.s*6),0,-.29);
        placeProp(root,bag,rig.arms[0]);
      }
    }
    return true;
  }
  return {group,live,draw,release,models,warm};
}

function dialogue(ctx,looks) {
  installPanelStyles();
  const el=document.createElement('section');
  el.id='xmPasser';el.className='xneigh';el.hidden=true;
  el.setAttribute('aria-label','街坊闲聊');document.body.append(el);
  let people={},task=null;
  try{const data=JSON.parse(localStorage.getItem(STORE));people=data?.people||{};task=data?.task||null}catch{}
  function save(){try{localStorage.setItem(STORE,JSON.stringify({people,task}))}catch{}}
  let near=null,talk=null,info,score,msg,options,ask,now=0,lastCheck=-1;
  const liked=()=>people[talk.person]||0;
  function credit(amount){
    people[talk.person]=Math.min(5,liked()+amount);save();
    score.textContent=info.job+'　·　好感 '+liked()+' / 5';
  }
  function close(){
    if(talk)talk.pauseUntil=0;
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
    talk=near;info=profile(talk,looks[talk.m]);
    ctx.moves?.close?.();document.exitPointerLock?.();
    const board=document.createElement('div');
    board.className='board';
    const header=document.createElement('header');
    const quit=button('×',close);quit.setAttribute('aria-label','结束闲聊');
    header.append(info.name,quit);
    score=document.createElement('span');score.className='hint';
    msg=document.createElement('p');msg.setAttribute('aria-live','polite');
    options=document.createElement('div');options.className='choices';
    board.append(header,score,msg,options);el.replaceChildren(board);el.hidden=false;
    const p=ctx.__P, targets=[...(ctx.spots||[]),...(ctx.metroEnts?.all||[]).map(a=>({name:a.st.name+'站 '+a.E.ref+' 口',x:a.E.x,z:a.E.z}))].filter(s=>s.name&&Number.isFinite(s.x+s.z)&&distance(s,p)>8);
    targets.sort((a,b)=>distance(a,p)-distance(b,p));
    const places=outdoorShopEntries(ctx,p).filter(s=>s.type==='吃'&&distance(s,p)>5).sort((a,b)=>distance(a,p)-distance(b,p));
    let route=0,meal=0;
    function greet(){
      const minute=ctx.game?.clock?.()||0;
      const time=minute>=1080||minute<300?'晚上好':minute<720?'早上好':'下午好';
      tell(time+'，'+(liked()?'又见面了！':'我是'+info.name+'。')+(talk.raining?'路面有点滑，慢慢走。':'今天逛得怎么样？'));
      if(!greeted){credit(1);greeted=true;}
      ctx.avatar?.wave?.();talk.wave=now+1.9;
    }
    let greeted=false;
    options.append(button('打个招呼',greet,true),button('聊聊天',()=>tell(info.story)),
      button('问个路',()=>tell(targets.length?directions(targets[route++%targets.length]):'手机地图里可以查到最近的景点。')),
      button('附近美食',()=>tell(places.length?directions(places[meal++%places.length]):'去八市逛一圈吧，记得尝尝沙茶面！')));
    const stop=targets.find(q=>distance(q,p)>32&&distance(q,p)<650);
    if(task)options.append(button('查看委托',()=>tell(task.who+'托你去看看。'+directions(task)),true),
      button('放弃委托',()=>{task=null;save();start()}));
    else if(stop&&talk.person%3===0){
      const take=button('接下委托',()=>{
        task={name:stop.name,x:stop.x,z:stop.z,from:talk.person,who:info.name};
        save();tell('帮我看看'+stop.name+'附近的情况，走到目的地就好。'+directions(stop));
        take.disabled=true;
      },true);
      options.append(take);
    }
    score.textContent=info.job+'　·　好感 '+liked()+' / 5';
    tell(talk.raining?'这阵雨来得真快，还好带了伞。':liked()?'又见面啦，今天想去哪儿？':'你好呀，我叫'+info.name+'。有什么能帮你的吗？');
    talk.wave=now+1.4;quit.focus({preventScroll:true});
  }
  addEventListener('keydown',e=>{
    if(e.repeat||textTarget(e))return;
    if(e.code==='Escape'&&talk){e.preventDefault();e.stopImmediatePropagation();close()}
    else if(e.code==='KeyR'&&near&&unlocked(ctx)){
      e.preventDefault();e.stopImmediatePropagation();talk?close():start();
    }
  },true);
  function update(time,list) {
    now=time;
    if(now-lastCheck<.13)return;
    lastCheck=now;
    if(!ctx.__P||!unlocked(ctx)||ctx.moves?.open){if(!el.hidden)close();return}
    const p=ctx.__P;
    if(task && distance(task,p)<11 && Math.abs(p.y-ctx.ground(p.x,p.z))<3){
      people[task.from]=Math.min(5,(people[task.from]||0)+2);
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
    if(pick===near)return;
    if(!pick){close();return}
    near=pick;
    ask=button('R　和'+profile(near,looks[near.m]).name+'聊聊',start);
    el.replaceChildren(ask);el.hidden=false;
  }
  return {update,close,start,get near(){return near},get talking(){return talk},get task(){return task},people};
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
    if(!show){if(chat.near)chat.close();return}
    if(clock<nextSelect)return;
    active.clear();nextSelect=clock+.15;
    const list=[];
    for(const p of peds){
      const d=Math.hypot(p.x-cam.x,p.z-cam.z,(p.y??cam.y)-cam.y);
      if(sharedFaces&&d<58)pool.warm(p.m);
      if(d>(p.impact?40:pool.live.has(p)?17:15)&&p!==chat.talking)continue;
      p.distance=d;list.push(p);
    }
    chat.update(clock,list.filter(p=>!p.impact));
    const priority=p=>p.impact?-3:p===chat.talking?-2:p===chat.near?-1:p.distance-(pool.live.has(p)?1:0);
    list.sort((a,b)=>priority(a)-priority(b));
    const pr=ctx.fx?.autoRes?.pr??1;
    const limit=pr<=.65?4:pr<.84?6:MAX_RIGS;
    for(let i=0;i<Math.min(limit,list.length);i++)active.add(list[i]);
    for(const [p,a] of pool.live)if(!active.has(p))pool.release(p,a);
  }
  function speed(p) {
    if(!active.has(p))return 1;
    if(p===chat.talking) return 0;
    if(clock<(p.pauseUntil||0))return 0;
    return p.hurry?1.75:1;
  }
  function draw(p,y,bearing) {
    p.y=y;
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
      p.pauseUntil=clock+2.5;p.pauseKind=p.person%2?'phone':'idle';
    }
    p.action=p===chat.talking?(p.wave>clock?'wave':'idle'):p.atCurb?'idle':
      clock<p.pauseUntil?p.pauseKind||'idle':p.hurry?'run':'walk';
    return pool.draw(p,clock,p===chat.talking);
  }
  return ctx.streetPeople={begin,assign,speed,draw,remove,pool,chat};
}

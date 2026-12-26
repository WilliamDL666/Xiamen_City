import {itemArt} from './item_art.js?v=1012';
import {makeBeachCamp} from './island_camp.js?v=1012';
import {makeToy} from './toy.js?v=1012';
// 椰风寨。沿岸坐标 s、离岸坐标 t，与游艇模型、海边骑行和导览共用。
import {makeIslandCafe} from './island_cafe.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';
import {makeIslandRental} from './island_rental.js?v=1012';
import {makeLagoonTrip} from './lagoon_trip.js?v=1012';

export function makeIslandBeach(ctx){
  if(ctx.islandBeach)return ctx.islandBeach;
  const T=ctx.THREE, root=new T.Group(), a=.802, C=Math.cos(a), S=Math.sin(a);
  root.name='椰风寨 · 海边假日';root.position.set(7460,0,-832);root.rotation.y=a;
  root.userData.noFarCull=true;ctx.scene.add(root);
  const world=(s,t)=>[7460+s*C+t*S,-832-s*S+t*C];
  const local=(x,z)=>[(x-7460)*C-(z+832)*S,(x-7460)*S+(z+832)*C];
  const ground=(s,t)=>ctx.ground(...world(s,t));
  const coffee=makeIslandCafe(T),floor=ground(4,43)+.06;
  coffee.position.set(4,floor,43);root.add(coffee);
  const camp=makeBeachCamp(ctx,root,ground,world);
  const rental=makeIslandRental(ctx,root,camp),trip=makeLagoonTrip(ctx);
  trip.root.userData.noFarCull=true;
  const K=kitchen(T),{box,tube,turn}=K, wood='#a46137',gold='#efa23f',milk='#fff5d6',sea='#116469';
  const pier=t=>1.05+Math.max(0,Math.min(1,(111-t)/41))*1.27;
  // 桥面高度与可行走面共用同一条曲线，末端对齐登艇平台。
  for(let i=0;i<212;i++){
    const t=70+.3*i;
    box(20,pier(t)-.145,t+.15,3.16,.142,.294,['#d6975a','#c8804d','#d18b53','#deb073'][i%4]);
  }
  for(let i=0;i<=24;i++){
    const t=70+i*2.64,y=pier(t);
    for(const j of [-1,1]){
      const x=20+j*1.46;
      tube(x,y-1.27,t,.092,2.32,wood,8);
      tube(x,y+1.01,t,.114,.062,milk,8);
      if(i%4===0){
        tube(x,y+1.08,t,.074,.147,'#ffe6a0',8);
        tube(x,y+1.23,t,.106,.055,sea,8);
      }
      if(i%3===0)tube(x,-.68,t,.167,y+.57,'#70452a',8);
      if(i!==24){
        for(let k=0;k<3;k++){
          const q=t+.44+.88*k,v=pier(q);
          box(x,v+.95,q,.124,.079,.923,wood);
          for(let l=1;l<4;l++)box(x,v+.23*l,q,.028,.036,.909,milk);
          box(x,v-.27,q,.177,.155,.91,wood);
        }
      }
    }
  }
  for(let i=0;i<30;i++){
    const t=53.77+i*.55;
    box(20,ground(20,t)-.1+Math.max(0,(t-66)*.066),t,2.78,.149,.525,'#dcac6e');
  }
  // 两排帆布遮阳伞与日光椅。沙滩摩托的行车区在另一侧。
  for(let i=0;i<5;i++){
    const s=31+i*7.5,t=74+(i%2)*2,y=ground(s,t),stripe=i%2?sea:'#cc532f';
    tube(s,y-.07,t,.048,2.46,wood,8);
    turn(s,y+2.14,t,[[1.72,0,stripe],[1.59,.12,milk],[1.15,.26,milk],[1.12,.27,stripe],[.52,.39,stripe],[.49,.4,milk],[.06,.49,milk],[0,.58,wood]],16);
    for(const u of [s-1.02,s+1.02]){
      for(const d of [-.58,.67])box(u,y-.15,t+d,.71,.48,.09,wood);
      box(u,y+.3,t,.78,.11,2.05,wood);
      box(u,y+.41,t,.73,.086,2.01,milk);
      for(const h of [-1,1])box(u+h*.245,y+.499,t,.069,.007,2.01,stripe);
      box(u,y+.5,t-.738,.672,.134,.39,stripe);
    }
  }
  const signPosts=[];
  function sign(x,t,h,title,caption,angle=Math.PI){
    signPosts.push([x,t]);
    const y=ground(x,t);
    for(const dx of [-.93,.93])tube(x+dx,y-.17,t,.073,h+.56,wood,9);
    const [c,g]=ctx.cv(768,256);
    g.fillStyle=sea;g.fillRect(0,0,768,256);g.strokeStyle='#f3ce8a';g.lineWidth=4;g.strokeRect(10,10,748,236);
    g.fillStyle=milk;g.font='bold 75px Microsoft YaHei';g.textAlign='center';g.fillText(title,384,114,694);
    g.fillStyle='#ffd693';g.font='bold 39px Microsoft YaHei';g.fillText(caption,384,197,701);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    const m=new T.MeshBasicMaterial({map:tex,side:T.FrontSide,toneMapped:false});m.userData.noToy=true;
    const p=new T.Mesh(new T.PlaneGeometry(2.94,.98),m);p.position.set(x,y+h,t+.095*Math.cos(angle));p.rotation.y=angle;root.add(p);
    // 反面再布一张朝外读的牌面，两根立柱藏在夹层里。
    const back=p.clone();back.position.z=t-.095*Math.cos(angle);back.rotation.y+=Math.PI;root.add(back);
    box(x,y+h-.49,t,2.94,.98,.171,sea);
  }
  sign(17.47,52.89,1.68,'椰 风 寨','沿栈桥登艇  ·  露台可点餐');
  sign(7.91,52.82,1.41,'椰风寨 · 海滩','租车约 20 米   ·   栈桥约 25 米',0);
  sign(-9,35.86,1.46,'海 风 电 动 车','靠近按 F 骑行 · 停稳后归还',0);
  sign(-16,62.51,1.46,'四 轮 沙 滩 摩 托','靠近按 F 骑行 · 停稳后归还');
  sign(4,36.3,1.75,'潮 汐 咖 啡','沿两侧到海景露台点餐');
  sign(22.93,69,1.53,'海 上 假 日','到栈桥尽头按 F 登艇',Math.PI);
  // 露台到码头的步道在骑行区内与草坪齐平。椰树逐片收尖，和桥面合批。
  for(let i=0;i<9;i++)box(4,ground(4,52.2+i*.43)-.079,52.2+i*.43,2.48,.112,.418,'#dba66b');
  for(let i=0;i<31;i++)box(5.47+i*.43,ground(5.47+i*.43,54.86)-.079,54.86,.418,.112,2.63,i%2?'#dba66b':'#e1b777');
  const palms=[[-3,43,6.5],[11,42,7.2],[-3,50,5.4],[11,50,6.2],[15,70,6.1],[25.6,71,6.6],[66,73,5.8]];
  if(camp){
    sign(25.2,47.01,3.23,'椰 林 冰 饮','冰椰青   ·   ¥ 12',0);
    for(const [s,t] of [[15,40],[33,39],[43,49],[47,40],[58,46],[75,47],[-19,42],[-34,40],[-53,43],[-72,47]]){
      palms.push([s,t,6.03+.9*Math.sin(s)]);
    }
  }
  for(const [s,t,h] of palms){
    const y=ground(s,t),tilt=s<4?-.7:.67;
    for(let i=0;i<14;i++){
      const r=.23-i*.006,u=i/14,d=h/14;
      turn(s,y,t,[[r,u*h-.04,wood,1,tilt*u*u],[r*.88,u*h+d-.065,'#bd8553',1,tilt*(u+1/14)**2],
        [r,u*h+d,'#75432d',1,tilt*(u+1/14)**2]],8);
    }
    for(let j=0;j<12;j++){
      const a=j*2.4+s,dx=Math.sin(a),dz=Math.cos(a),d=2.95-.102*j,rise=(j-5)*.19;
      const c=['#237951','#4e9939','#88b53e','#389264'][j%4];
      turn(s+tilt,y+h-.13,t,Array.from({length:8},(_,k)=>{
        const u=k/7;
        return [k===7?0:.045+.22*Math.sin(Math.PI*u),rise*u+3.68*u*(.77-u),c,1.11-.34*u,d*dx*u,d*dz*u];
      }),5);
    }
    for(let i=0;i<4;i++)tube(s+tilt+.16*Math.sin(i*1.57),y+h-.34,t+.16*Math.cos(i*1.57),.146,.24,'#a89336',7);
  }
  const host=makeToy(T).chibi({av:1,face:'oval',top:'shirt',hairStyle:'bob',hairColor:'#3b2830',topColor:'#14716f',bottomColor:'#223134'});
  host.position.set(4,floor+.12,43.12);root.add(host);
  const staticMesh=K.mesh();root.add(staticMesh);
  const close=(x,z)=>Math.abs(x-7460)<170&&Math.abs(z+832)<170;
  ctx.surfaces.push((x,z)=>{
    if(!close(x,z))return null;
    const [s,t]=local(x,z);
    if(Math.abs(s-4)<6&&t>39.51&&t<52.01)return floor+.12;
    if(Math.abs(s-20)<1.55&&t>=69.95&&t<=133.63)return pier(t);
    if(Math.abs(s-20)<1.38&&t>=53.55&&t<69.95)return ctx.ground(x,z)+.05+Math.max(0,(t-66)*.066);
    return null;
  });
  ctx.blockers.push((x,z,y)=>{
    if(!close(x,z)||y>6||y<-.6||trip.active())return false;
    const [s,t]=local(x,z),d=Math.abs(s-20);
    if((t<51||t>69)&&palms.some(([u,w])=>(u-s)**2+(w-t)**2<.21))return true;
    if(camp?.blocked(s,t))return true;
    if(t>42.65&&t<43.59&&Math.abs(s-4)<.4)return true;
    for(const [u,w] of signPosts)if(Math.abs(t-w)<.28&&Math.abs(Math.abs(s-u)-.93)<.28)return true;
    if(t>=70&&t<133.95&&d>1.26&&d<1.72)return true;
    if(d<1.68&&t>133.22&&t<134)return true;
    if(s>-2.3&&s<10.3&&t>39&&t<53)
      for(const [l,r,b,f] of coffee.userData.blocks)if(s>l+4&&s<r+4&&t>b+43&&t<f+43)return true;
    if(s>29&&s<64&&t>72&&t<78){
      const i=Math.round((s-31)/7.5),ds=Math.abs(s-31-i*7.5),dt=Math.abs(t-74-(i%2)*2);
      return dt<1.07&&(Math.abs(ds-1.02)<.43||ds<.12&&dt<.12);
    }
    return false;
  });
  const menu=[['椰香拿铁',18,16],['海盐可颂',12,20],['鲜果挞',16,22]];
  const prompt=document.createElement('div');
  prompt.className='panel xprompt';prompt.style.cssText='display:none;pointer-events:auto;cursor:pointer;max-width:90vw';
  document.body.appendChild(prompt);
  let mode='',selection=0,last='',sit=null;
  const get=()=>{
    const p=ctx.__P;
    if(!p||ctx.getMode()!=='walk'||ctx.phoneUI?.open||ctx.avatar?.busy?.()||ctx.sharedBike?.active||trip.active()||ctx.cutscene||!close(p.x,p.z)||Math.abs(p.y-floor)>1)return '';
    const [s,t]=local(p.x,p.z);
    if(camp&&Math.abs(s-camp.cart[0])<2.1&&t>48.21&&t<50.75)return 'drink';
    if(sit&&Math.hypot(s-sit[0],t-sit[1])<1.45)return 'sit';
    if(Math.abs(Math.abs(s-4)-3.969)<1.315&&Math.abs(t-49.231)<2.07)return 'terrace';
   if(Math.abs(s-4)<2.93&&t>44.75&&t<47.6)return 'bar';
    if(Math.abs(s-4)<1.92&&Math.abs(t-50.24)<1.55)return 'chair';
    return '';
  };
  function display(){
    const cur=get();
    if(!cur){mode='';sit=null;}
    if(cur!=='bar')mode='';
    const id=mode?mode+selection:cur;
    if(last===id)return;last=id;
    prompt.style.display=id?'flex':'none';
    prompt.style.flexWrap=mode==='order'?'wrap':'';
    if(mode==='order'){
      prompt.innerHTML='<div><span>潮汐咖啡</span><small>← → 选择　F 点餐　Esc 关闭</small></div>';
      for(let i=0;i<menu.length;i++){
        const b=document.createElement('button');
        b.style.cssText='background:#fff4dc;border:1px solid #f0be88;color:#643c23;border-radius:10px;padding:9px;cursor:pointer';
        if(selection===i){b.style.background='#fa812e';b.style.color='white';}
        b.textContent=menu[i][0]+' ¥'+menu[i][1];
        const pic=new Image();pic.src=itemArt('',menu[i][0]);pic.alt='';
        pic.style.cssText='display:block;margin:auto;width:clamp(42px,9vw,75px);height:clamp(42px,9vw,75px);object-fit:contain';
        b.prepend(pic);
        b.onclick=e=>{e.stopPropagation();buy(i)};prompt.appendChild(b);
      }
    }else if(id)prompt.innerHTML='<kbd>F</kbd><div><span>'+({terrace:'伞座 · 坐下点餐',drink:'椰林冰饮 · 冰椰青 ¥12',bar:'潮汐咖啡 · 看菜单',chair:'坐下看海',sit:'从观海座起身'})[id]+'</span><small>椰风寨 · 海景露台</small></div>';
  }
  function buy(i){
    if(mode!=='order'||get()!=='bar')return;
    const [n,p,st]=menu[i];
    mode='';display();
    ctx.tablePlay.eat({n,p,st,id:'tide_'+i,cd:2,kind:'food',where:'椰风寨 · 潮汐咖啡'});
  }
  function act(){
    const p=ctx.__P,cur=get();
    if(cur==='drink'){
      ctx.tablePlay.eat({n:'冰椰青',p:12,st:16,id:'island_coconut',cd:2,kind:'food',where:'椰风寨 · 椰林冰饮'});return;
    }
    if(cur==='terrace'){
      const [s,t]=local(p.x,p.z),side=t>49.231?1:-1;
      const [x,z]=world(4+(s<4?-3.969:3.969),49.231+.995*side);
      ctx.tablePlay.menu('椰风寨 · 潮汐咖啡',menu,{id:'tide',seat:{
        x,z,y:floor+.712,a:a+(side>0?Math.PI:0),top:.241,reach:.583,side
      }});return
    }
    if(cur==='bar'){if(mode){buy(selection);return;}selection=0;mode='order';}
    if(cur==='chair'){
      const [s]=local(p.x,p.z),x=s>4?4.64:3.36;
      sit=[x,50.24,p.x,p.z,p.yaw,p.pitch];
      const [u,w]=world(x,50.24);Object.assign(p,{x:u,z:w,yaw:a,pitch:-.09});
    }else if(cur==='sit'){
      const [,,x,z,yaw,pitch]=sit;Object.assign(p,{x,z,yaw,pitch});sit=null;
    }
    display();
  }
  prompt.onclick=act;
  (ctx.fTake??=[]).push(()=>!!get());
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.target?.closest?.('input,textarea,[contenteditable]')||!get())return;
    if(e.code==='KeyF'){if(!e.repeat)act();}
    else if(mode==='order'&&['ArrowLeft','ArrowRight'].includes(e.code)){if(!e.repeat){selection=(selection+(e.code==='ArrowRight'?1:2))%3;display();}}
    else if(mode==='order'&&e.code==='Enter'){if(!e.repeat)buy(selection);}
    else if(e.code==='Escape'&&mode){mode='';display();}
    else if(sit&&(e.code==='Escape'||/^(Key[WASD]|Arrow)/.test(e.code)))act();
    else return;
    e.preventDefault();e.stopImmediatePropagation();
  },true);
  ctx.onFrame.push(()=>{
    const pos=ctx.camera.position;
    root.visible=rental.active()||Math.abs(pos.x-7460)+Math.abs(pos.z+832)<750;
    host.visible=root.visible&&Math.abs(pos.x-7494)+Math.abs(pos.z+805)<115;
    trip.root.visible=trip.active()||root.visible;
    if(!root.visible&&!last)return;
    display();
    if(sit&&get()==='sit'){
      const [x,z]=world(sit[0],sit[1]+.04);
      ctx.camera.position.set(x,floor+1.43,z);
      ctx.camera.rotation.set(ctx.__P.pitch,ctx.__P.yaw+Math.PI,0,'YXZ');
      if(ctx.avatar?.mesh)ctx.avatar.mesh.visible=false;
    }
  });
  return ctx.islandBeach={root,camp,rental,trip,local,world,coffee,get,seat:()=>!!sit};
}

import {sprint} from './park_sprint.js?v=1012';
import {refreshed} from './park_tide.js?v=1012';
// 模型与乘员共享轨迹。只驱动玩家所在设备，不创建第二个渲染循环。
import {backstage} from './park_details.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
import {spire,pagoda} from './park.js?v=1012';
import {parkLand} from './park_land.js?v=1012';
import {ease,trackMotion} from './park_motion.js?v=1012';
import {storyOf,performance as indoorRide} from './park_stories.js?v=1012';
export {parkLand};
export {chute} from './park_motion.js?v=1012';
const pi=Math.PI,TAU=pi*2,{sin,cos}=Math;
const ink='#254258',ivory='#fff6dc',gold='#ffb837',red='#d44640',aqua='#1eafc2';
const colors=[red,'#278aca',gold,'#913d75','#29826e','#ee7237'];
const duration={
  '暴风眼':22,'极地快车':25,'唐古拉雪山':24,'果虫滑车':18,'大摆锤':35,'太空飞梭':21,
  '海盗船':32,'逃出恐龙岛':35,'飞跃河谷':32,'丛林飞龙':28,'时空穿梭':23,
  '彩虹滑道':8,'超级碗':17,'旋风迷洞':15,'比翼双飞':13,'风驰极限':8,'天旋地转':14,
  '双层转马':33,'飓风湾':42,'水上梦工厂':37,'萌熊乐园':30,'疯狂马戏团':24
};
export function attraction(q,d){
  const {x,z,k,i,c,name,park}=d,T=q.ctx.THREE,{tube:t,box:b,beam}=q;
  const show=storyOf(d);
  const mobile=fitout(T,q.root,name+' · 乘坐');
  const h=6+i%5*1.47;
  function frame(x1,y1,z1,x2,y2,z2,r,color){beam(x+x1,y1,z+z1,x+x2,y2,z+z2,r,color,5);}
  const seats=mobile.box,track=!show&&['rail','raft','slide','surf'].includes(k);
  const horse=name==='双层转马',cup=name==='转转杯',disc=name==='大摆锤',ufo=name==='UFO',wave=name==='波浪翻滚';
  const fly=/飞椅|飞翔|飞舞/.test(name);
  let move=null,pivot=null;
  if(show){
    // 主题场馆的外立面和室内布景分离，不在园路上重复搭建三块答题板。
    const gate=show[0]==='qin'?'#574133':park?'#843d3a':c;
    b(x,0,z-4,23,10,12,gate);b(x,.6,z+2.19,19.84,7.98,.26,ink);
    b(x,.05,z+5,24,.55,8,'#b9754c');b(x,9.44,z-1,24,1.16,19,ivory);
    if(park===1||show[0]==='qin')pagoda(q,x,z-4,3,6.17);
    else spire(q,x,z-5,13,4,ivory,c);
    for(const a of [-1,1]){
      t(x+a*10.91,.6,z+6.18,.61,9,c);
      for(let j=0;j<7;j++)t(x+a*(9-j*.28),.63,z+2.63,.39,8.87-j*.26,red);
      b(x+a*3.22,.6,z+2.56,.25,6.3,.46,gold);
      for(let j=0;j<7;j++)b(x+a*(3.6+j*.47),.6,z+2.58,.41,6.3,.23,j%2?gate:'#48253f');
    }
    q.sign(x,7.12,z+2.45,13.57,1.36,name,gate,ivory);
    for(let j=-3;j<=3;j++)mobile.oval(j*1.21,8.89,6.33,.17,.19,.18,honeyColor(j),8);
    function honeyColor(j){return j%2?gold:ivory;}
  }else if(track){
    if(k==='slide'&&i===5){
      const paths=[c,'#ec5d39','#2489d2'].map((shade,channel)=>trackMotion(q,{...d,c:shade,channel},mobile));
      move=(root,u,lean,game)=>paths[game?.lane||0](root,u,lean,game);
    }else move=trackMotion(q,d,mobile);
  }else if(disc||wave){
    for(const s of [-1,1])for(const j of [-1,1])frame(s*5.4,0,j*8.6,s*4.3,15,0,.44,c);
    frame(-5,15,0,5,15,0,.59,ink);
    const car=fitout(T,mobile.root,name+' · 座圈');
    if(disc){
      mobile.tube(0,-10,0,.55,10,gold);
      for(let j=0;j<8;j++){
        const a=j*pi/4;mobile.beam(0,-7.5,0,2.7*sin(a),-10,2.7*cos(a),.146,ink);
      }
      car.tube(0,-.44,0,3.97,.45,c,32);
      for(let j=0;j<18;j++){
        const a=j*pi/9,b=sin(a),f=cos(a);
        car.box(b*3.21,.06,f*3.21,1.05,1.28,.31,gold,a);
        car.box(b*3.57,.07,f*3.57,1.05,.27,.79,ink,a);
        car.beam(b*4,.71,f*4,b*4+.45*f,.71,f*4-.45*b,.055,ink);
      }
    }else{
      for(const side of [-1,1])mobile.beam(side*3.81,0,0,side*3.81,-9,0,.37,gold);
      car.box(0,-.41,0,7.76,.41,3.37,c);
      for(let a=-3;a<=3;a++)for(const b of [-1,1])car.box(a,0,b*.49,.92,1.27,.19,ink);
    }
    pivot=car.flush();
  }else if(ufo){
    for(let j=0;j<27;j++){
      for(const s of [-1,1]){
        const z=j-13.5,y=1+.056*z*z;
        frame(1.32*s,y,z,1.32*s,1+.056*(z+1)**2,z+1,.19,ink);
        if(!(j%4))t(x+1.32*s,0,d.z+z,.177,y,c,6);
      }
    }
    mobile.tube(0,.03,0,4.09,.52,c,24);
    for(let j=0;j<14;j++){
      const a=j*pi/7;
      seats(3.19*sin(a),.49,3.19*cos(a),1.04,1.03,.38,ink,a);
    }
  }else if(k==='tower'){
    for(const j of [-1,1])for(const f of [-1,1])t(x+j,0,z+f,.28,h*2.42,c);
    for(let j=0;j<h*2.34;j+=2)b(x,j,z,2.62,.17,2.61,ink);
    t(x,h*2.38,z,2.84,1.41,gold,16);t(x,3.6,z,2.48,.52,'#fff39d',20);
    mobile.tube(0,0,0,3.2,.41,c,18);
    for(let i=0;i<12;i++)mobile.box(sin(i*pi/6)*2.3,.41,cos(i*pi/6)*2.3,.88,1.32,.56,gold,i*pi/6);
  }else if(k==='swing'){
    for(const sd of [-1,1])for(const j of [-1,1])frame(sd*4,0,j*9,sd*3,14,0,.46,c);
    frame(-4,14,0,4,14,0,.55,ink);
    for(const sd of [-1,1])mobile.beam(sd*2.6,0,0,sd*2.6,-10,0,.32,gold);
    seats(0,-11,0,5.5,1.19,7,c);seats(0,-9.81,0,5.6,.24,7.1,gold);
    for(let a=-2;a<=2;a++)seats(0,-9.56,a*1.36,4.96,.92,.35,ink);
  }else if(k==='spin'){
    t(x,0,z,.7,9.7,ivory,10);t(x,0,z,10.3,.32,c,28);
    const high=/飞椅|飞翔|飞舞/.test(name);
    mobile.turn(0,7.22,0,[[0,0,ivory],[9.65,0,c],[9.7,.63,gold],[5.6,2.53,c],[0,4.7,gold]],20);
    for(let j=0;j<12;j++){
      const a=TAU*j/12,u=sin(a)*7.7,v=cos(a)*7.7;
      if(!cup)mobile.tube(u,.33,v-.56,.074,6.93,ivory,6);
      mobile.tube(u,.83+(j%2)*.33,v,.93,.82,colors[(j+i)%6],10);
      if(!high&&/转马/.test(name)){
        mobile.oval(u,1.79,v,1.04,.54,.38,ivory,7);
        mobile.oval(u+.7,2.45,v,.37,.56,.32,ivory,7);
      }
      mobile.oval(u,7.37,v,.33,.31,.33,ivory,7);
    }
  }else{
    throw Error('未知游乐设备 '+name);
  }
  const proxy=show?{...d,k:'stage'}:disc||wave||ufo?{...d,k:'bench'}:d;
  const detail=backstage(q,proxy,mobile);
  const root=mobile.flush();
  const eye=new T.Vector3(),head=new T.Quaternion(),forward=new T.Vector3();
  const pose=(u,lean=0,camera=false)=>{
    const game=camera?q.ctx.parks.game:null,cam=q.ctx.camera;
    const t=ease(u),a=t*TAU*(horse?1.67:fly?4.4:cup?3.8:2.75),damp=sin(pi*u),small=game?.comfort;
    let seat=root,heading=0,pitch=.11;
    root.rotation.set(0,0,0);
    if(show){
      root.position.set(x,.059*sin(u*24),z);
      if(game?.inside)game.caption=game.inside.update(game);
      return;
    }
    if(track){
      move(root,u,lean,game);
      if(k==='slide'&&game){
        if(i===0)root.position.x+=3.74*(game.lane||0);
        if(i===6)root.position.x+=7.34*(game.lane||0);
      }
      const water=k==='raft'||k==='slide';
      if(k==='slide'&&i===5){eye.set(0,.71,.13);pitch=.18;}
      else if(k==='surf'){eye.set(0,.58,.13);pitch=i===3?-.068:-.31;}
      else {eye.set(0,water?1.029:1.37,water?.13:.05);pitch=water?.17:.123;}
      if(d.railTrim){
        const rush=small?0:game?.rush||0;
        eye.set(0,1.368-.028*rush,.02);
        pitch=(name==='时空穿梭'?.29:.168)+.043*rush;
      }
      if(name==='情侣飞车')root.rotateZ(.38*sin(u*TAU*3));
    }else if(k==='tower'){
      const lift=ease(u/.16)-.73*ease((u-.24)/.155)+.55*ease((u-.407)/.155)-.72*ease((u-.65)/.129)+.22*ease((u-.8)/.079)-.32*ease((u-.89)/.105);
      root.position.set(x,.74+lift*h*2,z);root.rotation.y=.24*sin(t*TAU);
      eye.set(0,1.66,2.83);pitch=.17+lift*.26;
    }else if(k==='spin'){
      if(ufo){
        const sweep=11.68*sin(32*u)*damp;
        root.position.set(x,1.21+.056*sweep*sweep,z+sweep);root.rotation.set(-Math.atan(.112*sweep),a,0,'XYZ');
        eye.set(0,1.68,3.66);pitch=.18;
      }else{
        const rise=name==='高空飞翔'?16.5:name==='飓风飞椅'?5.8:fly?3.6:0;
        root.position.set(x,damp*(rise+(fly?1.28*sin(4*TAU*u):0)),z);
        root.rotation.set(0,a,fly?.099*sin(36*u)*damp:0,'YXZ');
        eye.set(0,horse?3.16:2.53+(horse||cup?0:.12*sin(u*31)),7.87);
        if(horse)heading=pi*.5;
        if(cup)heading=a*.83;
        if(name==='疯狂马戏团')heading=sin(a*2)*1.12;
        if(name==='旋转小蜜蜂')root.position.y+=1.34*damp*(1+sin(12*pi*u));
        pitch=fly?.35:.165;
      }
    }else if(k==='swing'){
      root.position.set(x,pivot?15:14,z);
      root.rotation.x=sin(2*pi*(disc?5:4)*u)*damp*(disc?1.78:1.24);
      if(disc){
        pivot.position.set(0,-10,0);pivot.rotation.y=3.66*t*TAU;seat=pivot;eye.set(0,1.37,3.64);
      }else if(wave){
        pivot.position.set(0,-9,0);pivot.rotation.x=3*t*TAU;seat=pivot;eye.set(0,1.29,.92);
      }else eye.set(0,-8.19,-1.98);
    }
    if(camera){
      seat.updateWorldMatrix(true,false);
      cam.position.copy(eye).applyMatrix4(seat.matrixWorld);
      seat.getWorldQuaternion(head);
      cam.quaternion.copy(head);cam.rotateY(pi+heading);
      if(small){
        // 舒缓模式固定地平线。翻转区间放慢朝向变化，减少突跳。
        cam.getWorldDirection(forward);forward.y=0;
        if(forward.lengthSq()>.018){
          const yaw=Math.atan2(-forward.x,-forward.z);
          const last=game.levelYaw??yaw;
          game.levelYaw=last+Math.atan2(sin(yaw-last),cos(yaw-last))*.101;
        }
        cam.rotation.set(0,game.levelYaw??pi,0,'YXZ');
      }
      cam.rotateX(-pitch);
    }
  };
  pose(0);
  return {root,pose,detail,opponent:move};
}
// 仅播放现有实录，音量经过游戏原有混音总线。离开时取消待播放的资源。
const recordings=new Map();
function ambience(ctx,g){
  const ac=ctx.fieldAudio?.context();
  if(!ac||g.pending||g.source||g.audioFailed)return;
  const type=storyOf(g.d)?.[0];
  const water=['raft','slide','surf'].includes(g.d.k)||type==='temple'||type==='canal';
  const name=water?'surf':type==='qin'||type==='tower'||(!type&&g.d.k==='rail')?'rail':
    type==='town'||type==='festival'||type==='parade'?'market':null;
  if(!name)return;
  g.pending=true;
  if(!recordings.has(name))recordings.set(name,fetch('../assets/media/field/'+name+'.ogg').then(r=>r.arrayBuffer()).then(a=>ac.decodeAudioData(a)));
  recordings.get(name).then(buf=>{
    if(ctx.parks.game!==g||g.done||!ctx.fieldAudio.live())return;
    const src=ac.createBufferSource(),gain=ac.createGain();src.buffer=buf;src.loop=true;
    gain.gain.value=0;src.connect(gain).connect(ctx.fieldAudio.bus(name==='rail'?'ride':'env'));
    src.start();g.source=src;g.gain=gain;g.ac=ac;
  }).catch(()=>{g.audioFailed=true;recordings.delete(name);}).finally(()=>{g.pending=false;});
}
function quiet(g){
  if(!g.source)return;
  g.source.stop();g.source.disconnect();g.gain.disconnect();g.source=null;
}

export function activities(ctx){
  const p=ctx.parks,A=ctx.atlas;
  const overlay=document.createElement('div');
  overlay.className='park-game';
  const style=document.createElement('style');
  style.textContent=`
  .park-game{position:fixed;inset:0;pointer-events:none;z-index:95;font:700 15px/1.38 system-ui;color:#45322f;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:clamp(8px,3vh,32px) 6px;box-sizing:border-box}
  .park-game[hidden]{display:none}
  body:has(.park-game:not([hidden])) :is(#bar,#where,#hudR,#help,#cross,#toast,#qarrow){display:none!important}
  .park-game section,.park-game footer{max-width:94vw;box-sizing:border-box;pointer-events:auto;background:#fff9edf8;border:2px solid #ffe0b2;box-shadow:0 5px 28px #23170240;border-radius:22px;padding:9px 15px;text-align:center}
  .park-game section{width:min(440px,94vw)}
  .park-game header{display:flex;align-items:center;gap:12px;justify-content:space-between}
  .park-game strong{font-size:17px}.park-game output{color:#a44514}
  .park-game button{touch-action:manipulation;background:#f77732;color:#fff;font:inherit;border:none;box-shadow:inset 0 -3px #96350b36;min-width:48px;min-height:44px;border-radius:14px;padding:7px 16px;cursor:pointer}
  .park-game button:active{transform:translateY(2px)}
  .park-game header button{background:#f7ebd8;color:#724123}
  .park-game footer{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:7px;margin-bottom:1vh}
  .park-game em{display:block;margin-top:5px;min-height:1.4em;font-style:normal}
  .park-game i{height:6px;display:block;background:#f9e2c7;overflow:hidden;border-radius:6px;margin:6px 0}
  .park-game i b{background:#e88427;height:100%;display:block;transform-origin:left}
  @media(max-height:520px){.park-game section{padding:3px 9px}.park-game footer{margin-bottom:1px}.park-game em{margin:0}.park-game button{padding:3px 10px}}
  .park-game{pointer-events:auto;touch-action:none;cursor:grab;user-select:none}
  .park-game section{width:min(454px,94vw);padding:6px 13px}
  .park-game footer{background:#192337d9;border-color:#ffd3956b;color:#fff;align-items:center;gap:12px;padding:5px 10px}
  .park-game footer:empty,.park-game em:empty{display:none}
  .park-game [aria-pressed=true]{background:#246759;color:white}
  .park-game output{font-size:13px}
  @media(max-width:560px){.park-game header{gap:6px}.park-game strong{font-size:14px}.park-game button{font-size:13px;padding:6px 9px;min-height:36px}.park-game output{font-size:12px}.park-game footer{gap:4px;font-size:13px}.park-game footer button{min-width:31px;padding:4px 7px}}
  `;
  document.head.append(style);document.body.append(overlay);
  overlay.hidden=true;
  overlay.innerHTML='<section><header><strong></strong><output></output><button class="gentle" aria-pressed="false">舒缓</button><button class="exit">离开</button></header><i><b></b></i><em></em></section><footer></footer>';
  const $=k=>overlay.querySelector(k);
  let comfort=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches||false;
  const keys=new Set();
  const go=k=>keys.has(k)?1:0;
  const clamp=(v,r)=>Math.max(-r,Math.min(v,r));
  const button=(text,cb)=>{
    const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=cb;$('footer').append(b);return b;
  };
  function press(n){
    const g=p.game;if(!g)return;
    if(g.done){finish();return;}
    if(g.race&&n===0)g.race.pushOff();
    else if(g.d.k==='surf'&&n===0)g.jump=1;
    else if(n===0)g.yaw=g.pitch=0;
    else g.yaw=clamp(g.yaw-.24*n,1.51);
  }
  function toggleComfort(){
    comfort=!comfort;
    if(p.game){p.game.comfort=comfort;p.game.levelYaw=null;if(comfort){p.game.pace=1;if(p.game.paceButton)p.game.paceButton.textContent='常速';}}
    $('.gentle').setAttribute('aria-pressed',String(comfort));
  }
  function play(d){
    if(!d.model||p.game)return;
    if(document.pointerLockElement)document.exitPointerLock();
    A.close();p.keep();keys.clear();
    const spec=storyOf(d);
    const g=p.game={d,t:0,u:0,yaw:0,pitch:0,swim:0,jump:0,lean:0,roll:0,comfort,score:0,
      duration:spec?.[1]??duration[d.name]??(d.k==='raft'?35:24),caption:'',fov:ctx.camera.fov};
    g.pace=refreshed&&!spec&&d.k!=='surf'&&!comfort?1.26:1;
    if(spec)g.inside=indoorRide(ctx,d);
    if(d.k==='surf'||d.k==='slide'||d.k==='raft')g.splash=spray(ctx,d.model.root);
    overlay.hidden=false;$('strong').textContent=d.name;$('footer').replaceChildren();
    $('.gentle').setAttribute('aria-pressed',String(comfort));
    $('footer').append('拖动环视');
    if(d.k==='surf'){
      button('向左',()=>g.swim=clamp(g.swim-1.41,4));button('跃浪',()=>press(0));
      button('向右',()=>g.swim=clamp(g.swim+1.41,4));
    }else if(d.k==='slide'&&[0,5,6].includes(d.i)){
      const choices=d.i===5?['高度','变坡','螺旋']:d.i===6?['左道','右道']:['红','橙','黄','绿','蓝','紫'];
      const first=d.i===0?3:0;
      $('footer').textContent='换道重滑';
      if(refreshed&&d.i!==5)g.race=sprint(ctx.THREE,g);
      const buttons=choices.map((name,id)=>button(name,()=>{
        g.t=0;g.race?.reset();g.yaw=g.pitch=0;g.lane=id-first;g.levelYaw=null;
        buttons.forEach((el,j)=>el.setAttribute('aria-pressed',String(j===id)));
      }));
      buttons[first].setAttribute('aria-pressed','true');
      if(g.race)button('压水',g.race.pushOff);
    }else button('回正',()=>press(0));
    if(refreshed&&!spec&&d.k!=='surf'){
      const label=()=>g.pace===1?'常速':g.pace<1.5?'疾速':'极限';
      const fast=button(label(),()=>{
        if(g.comfort)toggleComfort();
        g.pace=g.pace===1?1.26:g.pace===1.26?1.56:1;fast.textContent=label();
      });
      g.paceButton=fast;
    }
    if(ctx.bay){
      g.moments=new Set();
      g.shutter=button('抓拍 · C',()=>shoot(g));
    }
    $('em').textContent='';$('output').textContent='';$('i b').style.transform='scaleX(0)';
    ctx.fieldAudio?.shot('click',.17);
    update(g,0);
  }
  const photoWindow=u=>[.21,.49,.77].findIndex(w=>Math.abs(w-u)<.061);
  function shoot(g){
    const i=photoWindow(g.u);
    if(g.done||i<0||g.moments.has(i))return;
    g.moments.add(i);
    ctx.bay.snap(g.d.name+' · 第 '+(i+1)+' 帧');
    ctx.fieldAudio?.shot('click',.22);
  }
  function result(g){
    g.done=true;quiet(g);
    A.save(g.d.key+'_played');
    $('output').textContent=g.race?g.race.result():refreshed&&g.d.name==='飓风湾'?'跃浪 '+g.score+'/6':'体验完成';$('em').textContent='';
    if(g.moments){
      ctx.bay.park(g.d,g.moments.size);
      $('output').textContent+='　抓拍 '+g.moments.size+'/3';
    }
    $('footer').replaceChildren();button('返回入口',finish);
    if(ctx.bay)button('下一站',()=>{finish();ctx.bay.open('park')});button('再来一次',()=>{finish();play(g.d);});
  }
  let drag=null;
  function finish(){
    const g=p.game;if(!g)return;
    quiet(g);g.race?.destroy();g.inside?.destroy();g.splash?.destroy();keys.clear();drag=null;
    g.d.model.root.visible=true;g.d.model.pose(0);p.game=null;overlay.hidden=true;
    if(g.d.site.active){
      g.d.site.goto(...g.d.entry);
      ctx.camera.fov=g.fov;ctx.camera.updateProjectionMatrix();
    }
  }
  $('.exit').onclick=finish;$('.gentle').onclick=toggleComfort;
  overlay.addEventListener('pointerdown',e=>{
    if(!p.game||e.target.closest('button')||drag)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    overlay.setPointerCapture(e.pointerId);e.preventDefault();e.stopPropagation();
  });
  overlay.addEventListener('pointermove',e=>{
    const g=p.game;if(!g||drag?.id!==e.pointerId)return;
    g.yaw=clamp(g.yaw-(e.clientX-drag.x)*.005,1.52);
    g.pitch=clamp(g.pitch-(e.clientY-drag.y)*.005,1.09);
    drag.x=e.clientX;drag.y=e.clientY;e.stopPropagation();
  });
  overlay.addEventListener('lostpointercapture',()=>{drag=null;});
  window.addEventListener('blur',()=>{keys.clear();drag=null;});
  window.addEventListener('keyup',e=>keys.delete(e.code),true);
  window.addEventListener('keydown',e=>{
    const g=p.game;if(!g||e.ctrlKey||e.metaKey||e.altKey)return;
    const k=e.code;
    if(['Escape','KeyF'].includes(k)){if(!e.repeat)finish();}
    else if(k==='KeyC'&&g.moments){if(!e.repeat)shoot(g);}
    else if(k==='Space'){if(!e.repeat)press(0);}
    else if(k==='KeyV'){if(!e.repeat)toggleComfort();}
    else if(k==='KeyR'){g.pitch=g.yaw=0;}
    else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS','KeyM','KeyG','Tab','Digit1','Digit2','Digit3','Digit4'].includes(k))keys.add(k);
    else return;
    e.preventDefault();e.stopImmediatePropagation();
  },true);
  function update(g,dt){
    const {d}=g,cam=ctx.camera;
    const t=g.t=Math.min(g.duration,g.t+(g.race&&!g.done?g.race.advance(dt):dt*g.pace)),u=g.u=t/g.duration;
    const axis=go('KeyA')-go('KeyD'),surf=d.k==='surf';
    g.yaw=clamp(g.yaw+dt*1.65*(go('ArrowLeft')-go('ArrowRight')+(surf?0:axis)),1.52);
    g.pitch=clamp(g.pitch+dt*1.32*(go('ArrowUp')-go('ArrowDown')+go('KeyW')-go('KeyS')),1.09);
    if(surf)g.swim=clamp(g.swim+dt*axis*2.69,4);
    g.jump=Math.max(0,g.jump-dt*1.2);
    g.roll=surf?sin(pi*g.jump):0;
    d.model.pose(u,g.roll,true);
    cam.rotateY(g.yaw);cam.rotateX(g.pitch);
    const speed=g.rush??Math.max(0,g.slope||0);
    const fov=g.comfort?68:g.rush==null?72+speed*5:68+speed*15;
    if(g.rush!=null){
      const stage=g.reversing?'倒行':g.slope>.6?'俯冲':g.slope<-.55?'爬升':speed>.74?'加速':'沿轨滑行';
      g.caption=stage+' · '+Math.ceil(g.duration-t)+' 秒';
    }
    if(refreshed&&g.speed!=null)g.caption=(d.k==='slide'?(u>.86?'冲入水池':'水上滑行'):g.caption.split(' · ')[0])+' · '+Math.round(g.speed*g.pace)+' km/h';
    g.race?.draw();
    if(Math.abs(cam.fov-fov)>.08){cam.fov=fov;cam.updateProjectionMatrix();}
    cam.updateMatrixWorld();
    g.splash?.animate(g);
    if(g.done)return; // 拍照时保持最后一帧。
    if(g.shutter){
      const i=photoWindow(u),ok=i>=0&&!g.moments.has(i);
      const next=[.149,.429,.709].find(t=>t>u);
      const hint=ok?'现在抓拍 · C':(next?'抓拍倒计时 '+Math.ceil((next-u)*g.duration/g.pace)+'s':'已拍 '+g.moments.size+'/3');
      if(g.shutter.textContent!==hint){
        g.shutter.textContent=hint;g.shutter.disabled=!ok;
        g.shutter.style.background=ok?'#00897c':'#415672';
      }
    }
    ambience(ctx,g);
    if(g.source){
      g.gain.gain.setTargetAtTime(ctx.fieldAudio.live()?.066+.056*speed:0,g.ac.currentTime,.075);
      g.source.playbackRate.setTargetAtTime(.82+.48*speed,g.ac.currentTime,.12);
    }
    $('i b').style.transform='scaleX('+u+')';
    const time=g.caption||Math.ceil(g.duration-t)+' 秒';
    if($('output').textContent!==time)$('output').textContent=time;
    if(u>=1)result(g);
  }
  ctx.onFrame.push(dt=>{
    const g=p.game;if(!g)return;
    if(!g.d.site.active){finish();return;}
    update(g,dt);
  });
  Object.assign(p,{play,press,finish});
}

// 两侧的水雾、船头飞溅和滑道入池浪花。循环改写同一个顶点缓冲。
function spray(ctx,parent){
  const T=ctx.THREE,geo=new T.BufferGeometry(),xyz=new T.Float32BufferAttribute(new Float32Array(192*3),3);
  geo.setAttribute('position',xyz);
  const mat=new T.PointsMaterial({color:'#dbffff',transparent:true,opacity:.76,size:.046,depthWrite:false});
  if(refreshed)mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace("void main() {","void main() {if(length(gl_PointCoord-.5)>.5)discard;")};
  const drops=new T.Points(geo,mat);drops.frustumCulled=false;parent.add(drops);
  return {
    animate(g){
      const u=g.u,impact=g.d.k==='slide'?ease((u-.82)/.1):g.d.k==='raft'&&g.d.park!==2?ease((u-.79)/.04)*(1-ease((u-.865)/.09)):0;
      const amp=.24+.37*Math.max(g.slope||0,0)+1.81*impact+(g.d.k==='surf'?.46:0);
      for(let j=0;j<192;j++){
        const f=(g.t*1.87+j*.1371)%1,r=sin(j*1.68);
        xyz.setXYZ(j,(j%2?1:-1)*(.81+.24*r+.58*f-impact*.63),.23+amp*4*f*(1-f)*(.78+.21*r),1.5-f*2.48+r*.64);
      }
      xyz.needsUpdate=true;mat.size=.023+.038*amp;
    },
    destroy(){drops.removeFromParent();geo.dispose();mat.dispose();}
  };
}

export function dreamland(ctx){
  activities(ctx);
  // 项目顺序维持历史存档编号。各馆内容由 park_stories 中的行程独立选择。
  parkLand(ctx,0,[["暴风眼","rail"],["极地快车","rail"],["魔法城堡","stage","星月匙"],["唐古拉雪山","rail"],["飞越极限","fly"],["大摆锤","swing"],["逃出恐龙岛","raft"],["太空飞梭","tower"],["海盗船","swing"],["空中飞舞","spin"],["双层转马","spin"],["转转杯","spin"],["果虫滑车","rail"],["旋转小蜜蜂","spin"],["波浪翻滚","swing"],["UFO","spin"],["丛林的故事","stage","树花鸟"],["生命之光","stage","水芽叶"],["秦陵历险","stage","玉印简"],["聊斋","stage","灯书影"],["决战金山寺","stage","塔伞舟"],["宇宙博览会","fly"],["宇宙小勇士","fly"],["童梦天地","spin"],["熊熊乐园","rail"],["花车巡游","rail"],["星空之旅","fly"]]);
}

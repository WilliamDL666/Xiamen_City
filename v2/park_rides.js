// 游乐园的可乘设施。模型与轨迹共用坐标，乘坐时只驱动所在的那一台。
export function chute(i,u){
  return [.91+13.85*((1-u)**2.4)+Math.sin(3*Math.PI*u)**2*(i===6?1.58:.74),u*27-13.5];
}
import {backstage} from './park_details.js?v=903';
import {makeAvatarParts} from './avatar_parts.js?v=903';
import {fitout} from './arcade_kit.js?v=903';
import {spire,pagoda} from './park.js?v=903';
const pi=Math.PI,TAU=pi*2,{sin,cos}=Math;
const ink='#254258',ivory='#fff6dc',gold='#ffb837',red='#d44640',aqua='#1eafc2';
const colors=[red,'#278aca',gold,'#913d75','#29826e','#ee7237'];
const kinds={
  rail:'过弯时按左右键调整重心',raft:'左右划桨，穿过水门',fly:'左右倾斜，穿过云环',
  tower:'落到亮环时按空格拍照',spin:'经过灯塔时按空格拍照',swing:'到达高点时按空格拍照',
  stage:'依次记住舞台灯光，再按亮灯顺序点选',slide:'左右调整滑行方向',surf:'跟着波峰点按空格起跳'
};
export function attraction(q,d){
  const {x,z,k,i,c,name,park}=d,T=q.ctx.THREE,{tube:t,box:b,beam,oval:o}=q;
  const mobile=fitout(T,q.root,name+' · 乘坐');
  const h=6+i%5*1.47;
  function frame(x1,y1,z1,x2,y2,z2,r,color){beam(x+x1,y1,z+z1,x+x2,y2,z+z2,r,color,5);}
  const lane=['rail','fly','raft','slide'].includes(k);
  const water=['raft','slide','surf'].includes(k);
  const track=lane||k==='surf';
  const seats=mobile.box;
  let path;
  if(track){
    const flat=k==='surf',river=k==='raft',high=k==='fly';
    const r=14.1;
    const nodes=[];
    const straight=k==='slide'&&i===0,pair=k==='slide'&&i===6,spiral=k==='slide'&&!straight&&!pair;
    for(let j=0;j<36;j++){
      const a=j*TAU/36,p=i%3;
      const x1=sin(a)*r*(.88+.11*cos((p+1)*a)),z1=cos(a)*(12.4-2.8*sin((p+2)*a));
      const y=flat?1.54+.7*sin(a*5):river?1.25+(i%3+1)*Math.pow(sin(a),6):high?10+h*(.51-.5*cos(a*2)):
        1.39+h*Math.pow(.5-.5*cos(a*(p+1)),2)+1.5*Math.sin(a*2)**2;
      if(straight){
        const [height,along]=chute(i,j/35);
        nodes.push(new T.Vector3(0,height,along));
      }else if(pair){
        const f=j/35;
        nodes.push(new T.Vector3(-3.67+sin(f*TAU*1.21)*4.9,.95+13*(1-f)**1.37,27*f-13.5));
      }else if(spiral){
        const f=j/35,r=14.42-f*8.4,ang=f*TAU*(i===1?1.42:i===2?1.93:2.41);
        nodes.push(new T.Vector3(sin(ang)*r,.72+14.2*(1-f)**1.71,cos(ang)*r));
      }else nodes.push(new T.Vector3(x1,y,z1));
    }
    path=new T.CatmullRomCurve3(nodes,k!=='slide');
    const pts=path.getSpacedPoints(70);
    if(water)q.tube(x,.06,z,16.1,.33,'#4ecbd5',40);
    for(let j=0;j<70;j++){
      const u=pts[j],v=pts[j+1],dir=Math.atan2(v.x-u.x,v.z-u.z),dx=cos(dir),dz=-sin(dir);
      if(!flat&&!high){
        for(const sd of [-1,1]){
          const a=dx*sd*1.24,f=dz*sd*1.24;
          frame(u.x+a,u.y,u.z+f,v.x+a,v.y,v.z+f,water?.32:.19,c);
          if(water)frame(u.x+a,u.y+.49,u.z+f,v.x+a,v.y+.49,v.z+f,.28,ivory);
        }
        if(water)q.panel([[x+u.x-dx*1.28,u.y,z+u.z-dz*1.28],[x+v.x-dx*1.28,v.y,z+v.z-dz*1.28],[x+v.x+dx*1.28,v.y,z+v.z+dz*1.28],[x+u.x+dx*1.28,u.y,z+u.z+dz*1.28]],'#74ebef');
        else b(x+u.x,u.y-.12,z+u.z,2.84,.17,.25,gold,dir);
        if(pair){
          const a=u.x+7.34,f=v.x+7.34;
          for(const sd of [-1,1]){
            const off=sd*dx*1.21,w=sd*dz*1.21;
            frame(a+off,u.y,u.z+w,f+off,v.y,v.z+w,.33,'#fa623a');
            frame(a+off,u.y+.49,u.z+w,f+off,v.y+.49,v.z+w,.28,ivory);
          }
          q.panel([[x+a-dx*1.28,u.y,z+u.z-dz*1.28],[x+f-dx*1.28,v.y,z+v.z-dz*1.28],[x+f+dx*1.28,v.y,z+v.z+dz*1.28],[x+a+dx*1.28,u.y,z+u.z+dz*1.28]],'#49ccea');
          if(j%4===0)t(x+a,0,z+u.z,.18,u.y,ink,6);
        }
        if(j%4===0)t(x+u.x,0,z+u.z,.18,u.y,ink,6);
      }
      if(j%10===4&&lane)for(let a=0;a<10;a++){
        const v1=pi*a/10,v2=pi*(a+1)/10;
        frame(u.x+3*dx*cos(v1),u.y+3.5*sin(v1),u.z+3*dz*cos(v1),u.x+3*dx*cos(v2),u.y+3.5*sin(v2),u.z+3*dz*cos(v2),.124,high?gold:ivory);
      }
    }
    if(flat||river){
      q.turn(x,0,z,[[7,0,'#b57a4f'],[5,2.6,'#b28259'],[4,3.1,'#6ab058'],[0,3.3,'#3a9b58']],9);
      q.tree(x,z,8);
    }else if(high){
      for(let j=0;j<6;j++)o(x+sin(j*1.4)*6,5+j%3*2,z+cos(j*1.4)*6,4,2.2,4,ivory,9);
      spire(q,x,z,9,2.5,ivory,c);
    }else if(pair){
      b(x,13.47,z-15,13.73,.47,3.2,aqua);
      for(let l=-6;l<=6;l+=3){
        t(x+l,0,z-16,.19,16.88,ink,6);
        o(x+l,17,z-16,.46,.46,.46,gold,7);
      }
      b(x,17.22,z-15,13.73,.27,3.68,red);
    }else if(straight){
      for(const s of [-1,1])for(let l=0;l<4;l++)t(x+13.5*s,.17,z-10+l*6,.173,12-l*3,aqua,6);
    }else if(spiral&&i===1){
      q.turn(x,0,z,[[1.32,.32,ink],[2.65,.47,aqua],[4.61,1.97,gold],[5.1,3.09,red],[5.14,3.54,ivory],[5.34,3.59,ivory],[5.23,2.91,aqua],[2.72,.29,ink]],28);
    }else if(spiral){
      for(let j=0;j<9;j++)t(x,j*1.1,z,4.2-j*.28,1.21,j%2?gold:c,18);
      o(x,11,z,3.2,3.2,3.2,ivory,10);
    }else{
      for(let j=0;j<5;j++){
        const H=(.55+.24*cos(j*1.37))*h+2,u=x+sin(j*1.27)*3.4,v=z+cos(j*1.27)*3.4;
        q.turn(u,0,v,[[4,0,ink],[3.3,H*.43,'#936754'],[1.62,H*.79,'#bd8f6a'],[0,H,ivory]],7);
      }
    }
    seats(0,.08,0,1.64,.37,2.43,c);
    if(water)mobile.turn(0,.21,0,[[.74,0,gold],[1.04,.17,gold],[.86,.41,ivory],[.67,.31,c]],14,1.43);
    if(high){seats(0,.17,0,5.6,.12,.92,c);seats(0,.43,-1,.13,.87,.47,gold);}
    for(const sd of [-1,1]){
      seats(sd*.73,.37,0,.2,.47,2.25,c);seats(sd*.36,.42,-.61,.62,.85,.31,ink);
      seats(sd*.36,1.23,-.61,.65,.16,.27,ivory);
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
      mobile.tube(u,.33,v-.56,.074,6.93,ivory,6);
      mobile.tube(u,.83+(j%2)*.33,v,.93,.82,colors[(j+i)%6],10);
      if(!high&&/转马/.test(name)){
        mobile.oval(u,1.79,v,1.04,.54,.38,ivory,7);
        mobile.oval(u+.7,2.45,v,.37,.56,.32,ivory,7);
      }
      mobile.oval(u,7.37,v,.33,.31,.33,ivory,7);
    }
  }else{
    // 原创互动光影剧场。以三组可点选的舞台灯阵演绎该馆的主题。
    b(x,0,z-4,23,10,12,c);b(x,.6,z+2.19,19.84,7.98,.26,ink);
    b(x,.05,z+5,24,.55,8,'#b9754c');b(x,9.44,z-1,24,1.16,19,ivory);
    if(park===1)pagoda(q,x,z-4,3,6.17);
    else spire(q,x,z-5,13,4,ivory,c);
    for(const a of [-1,1]){
      t(x+a*10.91,.6,z+6.18,.61,9,c);
      for(let j=0;j<7;j++)t(x+a*(9-j*.28),.63,z+2.63,.39,8.87-j*.26,red);
    }
    q.sign(x,7.12,z+2.45,13.57,1.36,name,c,ivory);
    for(let a=0;a<3;a++){
      const u=x+(a-1)*4.87;
      q.tube(u,.62,z+4.53,1.77,1.04,colors[a],14);
      q.sign(u,2.27,z+2.54,3.88,3.89,d.motifs[a],colors[a],ivory);
    }
    mobile.oval(0,0,0,1.08,1.08,1.08,'#ffef80',13);
    mobile.tube(0,-1.53,0,.67,.13,ivory,14);
  }
  const detail=backstage(q,d,mobile);
  const root=mobile.flush();
  const pose=(u,l=0,camera=false)=>{
    const cam=q.ctx.camera,at=(a,b,c)=>new T.Vector3(q.s.X+x+a,q.s.Y+b,q.s.Z+z+c);
    const a=u*TAU*3.5,damp=sin(Math.PI*u),lift=Math.abs(sin(u*pi*7));
    let p,look;
    if(track){
      const progress=k==='slide'?Math.min(1,u**1.32):u%1;
      const v=path.getPointAt(progress),dir=path.getTangentAt(progress),side=new T.Vector3(dir.z,0,-dir.x).normalize();
      v.addScaledVector(side,l*.68);
      if(k==='surf')v.y+=l*1.74;
      root.position.set(x+v.x,v.y,z+v.z);
      root.rotation.set(-Math.asin(dir.y),Math.atan2(dir.x,dir.z),l*.16,'YXZ');
      p=at(v.x-dir.x*4.48,v.y+3.07+Math.max(0,-dir.y)*4.4,v.z-dir.z*4.48);
      if(k==='slide'&&(i===0||i===6)){
        const side=i===0?3.25:-3.56;
        p=at(v.x+side,v.y+6.82,v.z-(i===6?1.28:2.34));
      }
      look=at(v.x+dir.x*3,v.y+1.24,v.z+dir.z*3);
    }else if(k==='tower'){
      root.position.set(x,.74+lift**.6*h*2,z);root.rotation.y=a;
      p=at(13,root.position.y+6,15);look=at(0,root.position.y-1,0);
    }else if(k==='spin'){
      const fly=/飞椅|飞翔|飞舞/.test(name);
      root.position.set(x,fly?damp*(2.2+sin(a)):0,z);root.rotation.y=a;root.rotation.z=fly?.103*sin(a)*damp:0;
      p=at(17*cos(a*.23),5+3*lift,17*sin(a*.23));look=at(0,3.82,0);
    }else if(k==='swing'){
      root.position.set(x,14,z);root.rotation.x=sin(a*2)*1.34;
      p=at(16,7+4*lift,8);look=at(0,10-5*cos(root.rotation.x),-6*sin(root.rotation.x));
    }else{
      root.position.set(x+l*4.87,3.39+.52*sin(31*u),z+5);
      p=at(0,4.12,16.68);look=at(0,4.33,2);
    }
    if(camera){cam.position.copy(p);cam.lookAt(look);cam.updateMatrixWorld();}
  };
  pose(0);
  return {root,pose,detail};
}
// 不另启循环。触屏和按键调用同一输入方法，离场、切视角和放弃都归还控制权。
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
  .park-game footer{display:flex;gap:8px;padding:7px;margin-bottom:1vh}
  .park-game em{display:block;margin-top:5px;min-height:1.4em;font-style:normal}
  .park-game i{height:6px;display:block;background:#f9e2c7;overflow:hidden;border-radius:6px;margin:6px 0}
  .park-game i b{background:#e88427;height:100%;display:block;transform-origin:left}
  @media(max-height:520px){.park-game section{padding:3px 9px}.park-game footer{margin-bottom:1px}.park-game em{margin:0}.park-game button{padding:3px 10px}}
  `;
  document.head.append(style);document.body.append(overlay);
  overlay.hidden=true;
  overlay.innerHTML='<section><header><strong></strong><output></output><button>离开</button></header><i><b></b></i><em></em></section><footer></footer>';
  const $=k=>overlay.querySelector(k);
  function button(label,n,color){
    const el=document.createElement('button');el.textContent=label;el.onclick=()=>press(n);el.style.background=color;
    $('footer').append(el);
  }
  function press(n){
    const g=p.game;if(!g)return;
    const {d}=g;
    if(g.done)return finish(true);
    if(d.k==='stage'){
      if(g.watch)return;
      const good=g.sequence[g.note]===n+1;
      g.hit=good;g.note++;g.l=n;
      if(good)g.score++;
      g.msg=good?(d.park===1?'点亮「'+d.motifs[n+1]+'」':'接对了！'):'刚才是「'+d.motifs[g.sequence[g.note-1]]+'」';
      if(g.note===g.sequence.length)result(g);return;
    }
    if(g.lane){g.l=n;return;}
    if(d.k==='surf')g.jump=1;
    if(g.ready&&g.hits!==g.step){
      g.hits=g.step;g.score++;g.msg='漂亮！';g.flash=.44;
    }else if(g.hits!==g.step){g.msg='再等一下';g.flash=.21;}
  }
  function play(d){
    if(!d.model||p.game)return;
    if(document.pointerLockElement)document.exitPointerLock();
    A.close();p.keep();
    const lane=['rail','raft','fly','slide'].includes(d.k);
    const sequence=Array.from({length:4+d.i%3},(_,i)=>(i*i+2*d.i+Math.floor(Math.random()*3))%3);
    p.game={d,t:0,l:0,roll:0,jump:0,score:0,lane,step:0,max:d.k==='stage'?sequence.length:7,
      sequence,note:0,watch:true,msg:'',flash:0,duration:d.k==='stage'?24:16+d.i%4};
    if(d.k!=='stage'){
      const guest=makeAvatarParts(ctx.THREE).build({...ctx.avatar.get(),sit:true});
      guest.position.set(0,.4,-.23);
      if(d.k==='spin')guest.position.set(0,/转马/.test(d.name)?2.37:1.65,7.7);
      if(d.k==='swing')guest.position.set(0,-9.51,.44);
      if(d.k==='tower')guest.position.set(0,.43,2.82);
      d.model.root.add(guest);p.game.guest=guest;
    }
    overlay.hidden=false;$('strong').textContent=d.name;$('footer').replaceChildren();
    if(d.k==='stage')d.motifs.forEach((x,i)=>button((i+1)+' '+x,i-1,colors[i]));
    else if(lane){button('◀ 左',-1,ink);button('居中',0,'#167764');button('右 ▶',1,ink);}
    else button(d.k==='surf'?'起跳　空格':'拍照　空格',0,'#cc591e');
    $('em').textContent=kinds[d.k];$('output').textContent='';$('i b').style.transform='scaleX(0)';
  }
  function result(g){
    g.done=true;g.d.model.root.visible=true;
    const key=g.d.key,record=Math.max(g.score,Number(A.state[key]||0));
    A.save(key,record);A.save(key+'_played');
    $('output').textContent=g.score+' / '+g.max;
    $('em').textContent='体验完成　·　最佳 '+record+'　·　'+(g.score===g.max?'完美通关':'再来挑战满分吧');
    $('footer').replaceChildren();button('返回入口',0,ink);
    const again=document.createElement('button');again.textContent='再来一次';again.onclick=()=>{finish();play(g.d);};$('footer').append(again);
  }
  function finish(){
    const g=p.game;if(!g)return;
    if(g.guest){g.guest.removeFromParent();g.guest.userData.disposeRig?.();}
    g.d.model.root.visible=true;g.d.model.pose(0);p.game=null;overlay.hidden=true;
    if(g.d.site.active)g.d.site.goto(g.d.x,g.d.z+19.2);
  }
  $('header button').onclick=finish;
  window.addEventListener('keydown',e=>{
    if(!p.game)return;
    const k=e.code;
    if(k==='Escape'||k==='KeyF'){finish();}
    else if(['Space','ArrowLeft','ArrowRight','KeyA','KeyD','Digit1','Digit2','Digit3','ArrowDown','KeyS'].includes(k)){
      if(!e.repeat)press(['KeyA','ArrowLeft','Digit1'].includes(k)?-1:['KeyD','ArrowRight','Digit3'].includes(k)?1:0);
    }else return;
    e.preventDefault();e.stopImmediatePropagation();
  },true);
  ctx.onFrame.push(dt=>{
    const g=p.game;if(!g)return;
    const d=g.d;if(!d.site.active){finish();return;}
    if(g.done){d.model.pose(g.u,g.roll,true);return;}
    const t=g.t+=dt,u=g.u=Math.min(1,t/g.duration);
    let hint='';
    if(d.k==='stage'){
      const j=Math.floor(t/1.04);
      g.watch=j<g.max;
      if(g.watch){
        g.l=g.sequence[j]-1;hint='记住灯光　'+(j+1)+' / '+g.max+'　'+d.motifs[g.l+1];
        d.model.root.visible=t%1.04<.86;
      }else{
        d.model.root.visible=true;
        hint=(g.msg?g.msg+'　':'')+'依次点选　'+(g.note+1)+' / '+g.max;
      }
      g.roll=g.l;
    }else{
      const phase=u*7,step=Math.floor(phase),f=phase-step;
      const want=((step*2+d.i+Math.floor(step/3))%3)-1;
      g.step=step;g.ready=d.k==='tower'?f>.68&&f<.985:d.k==='surf'?f>.24&&f<.68:f>.32&&f<.74;g.flash-=dt;
      g.jump=Math.max(0,g.jump-dt*1.36);
      g.roll+=(g.l-g.roll)*Math.min(1,dt*8);
      if(d.k==='surf')g.roll=sin(pi*g.jump);
      if(g.lane){
        if(f>.68&&g.hits!==step&&Math.abs(g.roll-want)<.45){
          g.hits=step;g.score++;g.msg='通过！';g.flash=.48;
        }
        hint=(step+1)+' 号门　'+['向左 ◀','保持居中','向右 ▶'][want+1]+'　'+(f<.65?'准备':'通过');
      }else hint=g.ready?(d.k==='surf'?'浪来了，起跳！':'现在拍照！'):'等候亮灯　'+(step+1)+' / 7';
      if(g.flash>0)hint=g.msg;
      if(t<.72)hint=kinds[d.k];
    }
    d.model.pose(u,g.roll,true);
    $('i b').style.transform='scaleX('+u+')';
    if($('em').textContent!==hint)$('em').textContent=hint;
    const score=g.score+' / '+g.max;if($('output').textContent!==score)$('output').textContent=score;
    if(u>=1)result(g);
  });
  Object.assign(p,{play,press,finish});
}

export function parkLand(ctx,n,entries,decor){
  const p=ctx.parks,A=ctx.atlas,G=ctx.grounds,name=p.names[n],cols=entries.length>20?5:4,rows=Math.ceil(entries.length/cols),D=rows*25+30,W=cols*25+10;
  const list=p.catalog[n];
  const site=G.site('ft'+n,name,2760,-6510,W,D,q=>{
    const {box:b,sign,tree,stop,person,act,lamp}=q;
    const color=[red,'#743344',aqua][n],d0=D-24;
    b(0,0,0,W*2,.04,D*2,n===2?'#f9dea4':'#9fc775');
    for(let j=0;j<rows;j++)b(0,.054,d0-j*50,W*2-6,.022,10,'#efd2a6');
    for(let i=0;i<=cols;i++)b((i-cols/2)*50,.04,0,8,.014,2*D,'#f4d9ae');
    b(0,.034,D-17,2*W,.04,32,'#ecd09d');
    b(0,.091,D-25,2*W-4,.013,.21,ivory);
    for(let i=-1;i<=1;i+=2){
      const x=i*10;
      if(n===1)pagoda(q,x,D-6,3);else spire(q,x,D-6,9,2.65,ivory,color);
      stop(x,D-6,6,6);
      for(let j=0;j<cols*2;j++){
        const x=i*(18+j*10);if(x>W-1||x<1-W)break;
        tree(x,D-8,7.25,j%4===0);lamp(x,D-14);
      }
    }
    b(0,5.42,D-6,21,2.71,2.24,color);
    sign(0,5.54,D-7.15,17,2.33,'方特'+name,color,ivory,pi);
    act(0,D-10,'回三园广场',()=>p.go(-1),4.6);
    for(const d of list){
      const {x,z,c,k,i}=d;
      b(x,.05,z,40,.06,38,n===2?'#74d9e2':i%2?'#eac288':'#f9dfa9');
      for(const sd of [-1,1]){
        b(x+sd*11.8,.12,z+17,13.6,.18,.46,c);
        for(let j=0;j<8;j++)b(x+sd*(5+j*1.93),.3,z+17,.12,1.03,.14,ink);
        b(x+sd*11.8,1.29,z+17,13.6,.09,.13,ink);
        b(x+sd*4,.07,z+17,.42,4.52,.42,c);
        tree(x+sd*18.28,z+13,6.78,i%6===1);
        tree(x+sd*18.33,z-13,8.11);
        lamp(x+sd*9.9,z+18);
        q.bench(x+sd*14,.12,z+19.4,3.25);
      }
      b(x,3.02,z+17,9,1.54,.66,c);b(x,4.56,z+17,9.56,.25,.89,gold);
      sign(x,3.13,z+17.35,8.8,1.35,d.name,c,ivory,0,(i+1)+'  /  '+name);
      stop(x,z,38.2,34.72);
      act(x,z+19.49,d.name+'　·　开始体验',()=>p.play(d),4.42);
      person(x-4.68,z+18.1,i%6,.2);person(x+5.73,z+18,4+i%9,-.35);
      d.model=attraction(q,d);
      decor?.(q,d);
    }
    let j=0;
    q.tick((dt,time)=>{
      for(const d of list)d.model.detail.visible=Math.hypot(ctx.__P.x-site.X-d.x,ctx.__P.z-site.Z-d.z)<74;
      if(p.game)return;
      // 仅更新身边的设施，远处只保留静态轮廓。
      for(const d of list)if((d.i%2)===(j%2)&&Math.hypot(ctx.__P.x-site.X-d.x,ctx.__P.z-site.Z-d.z)<81)d.model.pose((time*.038+d.i*.18)%1);
      j++;
    });
  },560+n*120);
  p.sites[n]=site;
  for(const [i,[title,k,m='星月云']] of entries.entries()){
    const col=i%cols,row=Math.floor(i/cols),x=((row%2?cols-1-col:col)-(cols-1)*.5)*50,z=D-46-row*50;
    list.push({i,x,z,k,site,name:title,motifs:Array.from(m),key:'ft_'+n+'_'+i,park:n,c:colors[(i+n)%6]});
  }
  site.directory=()=>{
    p.keep();
    const visited=list.filter(d=>A.state[d.key+'_played']).length;
    A.menu(name+'　'+visited+' / '+list.length,'点选项目到入口，按 F 或点屏幕提示开始。',[
      ['回三园广场',()=>p.go(-1)],...list.map(d=>[(A.state[d.key+'_played']?'✓ ':'')+d.name+(A.state[d.key]?'　最佳 '+A.state[d.key]:''),
      ()=>site.goto(d.x,d.z+20,pi)])]);
  };
}

export function dreamland(ctx){
  activities(ctx);
  // 以公开导览为参考，舞台内容与场景均为原创，保留老项目，不作为实时开放表。
  parkLand(ctx,0,[["暴风眼","rail"],["极地快车","rail"],["魔法城堡","stage","星月匙"],["唐古拉雪山","rail"],["飞越极限","fly"],["大摆锤","swing"],["逃出恐龙岛","raft"],["太空飞梭","tower"],["海盗船","swing"],["空中飞舞","spin"],["双层转马","spin"],["转转杯","spin"],["果虫滑车","rail"],["旋转小蜜蜂","spin"],["波浪翻滚","swing"],["UFO","spin"],["丛林的故事","stage","树花鸟"],["生命之光","stage","水芽叶"],["秦陵历险","stage","玉印简"],["聊斋","stage","灯书影"],["决战金山寺","stage","塔伞舟"],["宇宙博览会","fly"],["宇宙小勇士","fly"],["童梦天地","spin"],["熊熊乐园","rail"],["花车巡游","rail"],["星空之旅","fly"]]);
}

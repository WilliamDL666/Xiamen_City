import {pianoNote} from './pccommon.js';
const red='#ef533c',gold='#ffbd39',leaf='#4f9958',cream='#fff3d1',teal='#147777',ink='#223852',wood='#965936';
const clip=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const xs=[-1,0,1];
function nearest(p,list,r){
  let best;
  for(const item of list){const d=distance(item.position,p);if(d<r){r=d;best=item;}}
  return best;
}
function picnic(a){
  const {group,shape:s,disc}=a;
  a.anchor(9.6);a.view(0,2.86,2.86,0,.06,0);
  // 边角放饮品壶和杯子，避开食物拖动区域。
  for(const x of [-1.46,1.46]){
    s('tube',cream,x,.206,-.024,.221,.306,.221);
    s('tube',teal,x,.355,-.024,.224,.045,.224);
    s('tube',gold,x,.442,-.024,.031,.207,.032).rotation.z=.24;
  }
  s('box',red,0,0,0,3.48,.06,2.44);
  for(let k=-5;k<=5;k++)s('box','#ff9d76',k*.325,.033,0,.153,.006,2.426);
  for(let k=-3;k<=3;k++)s('box','#ffc688',0,.039,k*.323,3.464,.006,.15);
  const basket=group(-2.24,.01,-.61);basket.rotation.y=.24;
  s('pot','#b16f3a',0,.224,0,.778,.446,.678,basket);
  for(let k=0;k<4;k++)s('ring','#e9b56b',0,.105+k*.099,0,.31+k*.025,.27+k*.021,.35,basket).rotation.x=Math.PI/2;
  s('ring',wood,0,.45,0,.353,.39,.33,basket);
  for(const x of [-.18,.02,.15])s('ball',x>0?gold:red,x,.473,x*.32,.141,.134,.15,basket);
  const names=['芒果','草莓','三明治'],items=[],plates=[];
  xs.forEach((x,i)=>{
    const plate=s('tube',cream,x,.092,-.52,.803,.08,.803);
    s('ring',teal,x,.138,-.52,.333,.333,.306).rotation.x=Math.PI/2;
    disc(names[i],x,.37,-.89,.8,.235);
    plates.push(plate);
    const j=(i+1)%3,p=group(x,.09,.615);
    p.index=j;p.home=p.position.clone();items.push(p);
    if(j===0){
      s('ball',gold,0,.178,0,.256,.171,.21,p).rotation.z=.26;
      s('ball',leaf,-.163,.34,0,.16,.033,.061,p).rotation.z=.38;
    }else if(j===1){
      s('pot',red,0,.177,0,.354,.301,.353,p);
      for(let k=0;k<5;k++){const t=k*Math.PI*.4;
        s('ball',leaf,.09*Math.sin(t),.348,.09*Math.cos(t),.11,.04,.06,p).rotation.y=t;
        s('ball',cream,.16*Math.sin(t),.22,.16*Math.cos(t),.021,.03,.021,p);}
    }else [gold,leaf,red,cream].forEach((c,k)=>s('box',c,0,.051+k*.071,0,.457,.068,.398,p).rotation.y=.22);
  });
  let drag,count=0;
  const update=()=>a.info('按餐牌摆好食物　'+count+' / 3');
  update();a.help('按住食物拖到对应餐盘，松开摆放');
  function move(){
    if(!drag)return;
    const p=a.cross(.25);drag.position.set(clip(p.x,-1.55,1.55),.25,clip(p.z,-1,1));
  }
  const cancel=()=>{if(drag)drag.position.copy(drag.home);drag=null;};
  return {move,cancel,
    down(){drag=nearest(a.cross(.24),items.filter(o=>!o.done),.46);move();},
    up(){
      if(!drag)return;
      const plate=plates[drag.index];
      if(distance(drag.position,plate.position)>.46){a.note('再看看餐牌');cancel();return;}
      drag.done=true;drag.position.copy(plate.position);drag.position.y=.14;
      drag=null;count++;a.sound(470+count*92);update();
      if(count===3){a.ctx.game?.rest?.(2,1);a.finish('开饭啦 · 野餐摆好了',Math.max(30,100-Math.floor(a.time)));}
    }};
}
function pond(a){
  const {group,shape:s}=a;
  a.anchor(8.62,1.45);a.view(.08,3.98,2.51,0,.02,-.12);
  // 使用中山公园现有湖面，喂食的位置从相机反投影到水面。
  const fishes=[],rings=[];
  for(let i=0;i<6;i++){
    const fish=group(),c=[red,cream,gold,'#fff2e1',red,'#ecb45c'][i],mark=i%2?red:cream;
    s('ball',c,0,0,0,.13,.091,.298,fish);
    s('ball',mark,0,.057,.071,.108,.044,.105,fish);
    for(const j of [-1,1]){
      s('ball',mark,j*.079,0,-.317,.069,.038,.116,fish).rotation.y=-j*.52;
      s('ball',ink,j*.071,.042,.192,.024,.023,.026,fish);
      s('ball',c,j*.134,-.017,0,.062,.03,.105,fish).rotation.y=-j*.47;
    }
    const sign=s('ring',gold,0,.102,0,.399,.399,.25,fish);sign.rotation.x=Math.PI/2;
    fishes.push({fish,sign,t:i*1.046,ang:i*.27+.21,done:false});
    const wave=s('ring','#9ff2d3',0,.042,0,.1,.1,.1);wave.rotation.x=Math.PI/2;wave.visible=false;rings.push(wave);
  }
  let n=0,bait=null,age=0;
  const grain=s('ball',gold,0,0,0,.063,.063,.063);grain.visible=false;
  a.info('喂饱锦鲤　0 / 6');a.help('点击金圈里的水面投食，鱼游到饵料旁就会吃掉');
  return {
    down(){
      const p=a.cross(.05);
      if(Math.hypot(p.x/2.54,p.z/2.08)>1)return;
      bait=p;age=0;grain.visible=true;grain.position.copy(p);a.sound(608);
    },
    step(dt){
      age+=dt;
      if(age>2.65){bait=null;grain.visible=false;}
      for(const f of fishes){
        f.t+=dt*f.ang;
        const o=f.fish,goal=bait&&!f.done&&distance(o.position,bait)<1.18?bait:
          {x:Math.cos(f.t)*1.445,z:Math.sin(f.t)*1.132-.156};
        if(!f.started){o.position.set(goal.x,.053,goal.z);f.started=true;}
        const d=distance(o.position,goal),k=Math.min(1,dt*(goal===bait?1.46:1.58)/Math.max(.001,d));
        const heading=Math.atan2(goal.x-o.position.x,goal.z-o.position.z);
        o.rotation.y+=Math.sin(heading-o.rotation.y)*Math.min(1,dt*11);
        o.position.x+=(goal.x-o.position.x)*k;o.position.z+=(goal.z-o.position.z)*k;
        o.position.y=.041+.012*Math.sin(f.t*9);
        if(goal===bait&&d<.23){
          const ring=rings[n++];ring.position.set(goal.x,.09,goal.z);ring.visible=true;
          f.done=true;f.sign.visible=false;bait=null;grain.visible=false;a.sound(761);
          a.info('喂饱锦鲤　'+n+' / 6');
          if(n===6){a.ctx.emit?.('fish');a.finish('六条锦鲤都吃饱了',Math.max(30,120-Math.round(a.time)));}
        }
      }
      for(const ring of rings)if(ring.visible){const k=ring.scale.x+dt*.62;ring.scale.set(k,k,.04);ring.visible=k<.75;}
    }};
}
function kite(a){
  const {group,shape:s}=a;
  a.anchor(18);a.view(0,4.1,10,0,6,0);
  const kite=group(0,3,0),ring=s('ring',gold,0,5,0,1,1,1);
  s('box',red,0,0,0,1.03,1.03,.05,kite).rotation.z=Math.PI/4;
  s('box',gold,0,0,.04,.65,.65,.05,kite).rotation.z=Math.PI/4;
  s('box',teal,0,0,.086,.13,1.43,.05,kite);
  const tail=Array.from({length:9},(_,i)=>s('ball',i%2?teal:gold,0,-.8-i*.142,0,.087,.11,.047,kite));
  const rope=s('tube',cream,0,0,0,.02,1,.02),w=new a.T.Vector3(),yAxis=new a.T.Vector3(0,1,0);
  let vy=0,n=0;
  const goals=[[-2.1,5.3],[1.9,7.4],[3,4.5],[.7,6.4],[-2.8,7.2]];
  const goal=()=>{const [x,y]=goals[n];ring.position.set(x,y,0);a.info('穿越金环　'+n+' / 5');};
  goal();a.help('左右移动鼠标控制方向，按住左键上升，松开下降');
  return {step(dt){
    const p=kite.position;
    vy=clip(vy+dt*((a.held?7.6:-5.9)-vy*.83),-2.9,3.1);
    p.x+=dt*(a.mouse.x*5-p.x+Math.sin(a.time*1.27)*.39)*3;
    p.y=clip(p.y+dt*vy,2.48,9.19);
    if(p.y<=2.48||p.y>=9.19)vy=0;
    kite.rotation.z=-.107*Math.sin(a.time*2.3)-.105*(a.mouse.x*5-p.x);
    tail.forEach((o,i)=>{o.position.x=.041*i*Math.sin(a.time*5-i*.61);});
    w.set(p.x,p.y-.52,p.z-8.4);rope.scale.y=w.length();
    rope.position.set(p.x/2,(p.y+.52)/2,4.2);rope.quaternion.setFromUnitVectors(yAxis,w.normalize());
    if(p.distanceTo(ring.position)<.755){
      a.sound(630+65*n);
      if(++n===goals.length)a.finish('风筝穿过了全部金环',Math.max(50,160-Math.round(a.time)));
      else goal();
    }
  }};
}
export const games={picnic,pond,kite};

function sing(a){
  const {shape:s,disc}=a;
  a.anchor(6.52);a.view(0,2.65,3.74,0,.89,0);
  const keys=['A','S','D','F'],notes=[392,440,523,587],colors=[red,gold,teal,'#ac57bc'];
  const melody=[0,1,2,1,0,1,0,2,2,3,2,1,2,1,0,0,1,3,2,1,0,1,2,0];
  const words=['海风轻轻　吹过骑楼','街角花开　窗前日落','一弯渔火　照亮归舟'];
  const lanes=[],pads=[];
  s('box',wood,0,.036,0,4.46,.378,2.34);
  s('box',gold,0,.174,1.172,4.46,.026,.019);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.76;
    s('box',ink,x,.255,-.082,.712,.062,1.86);
    s('box',colors[i],x,.298,-.74,.58,.03,.088);
    pads.push(s('tube',colors[i],x,.341,.65,.52,.154,.52));
    disc(keys[i],x,.54,.891,.48,.23);
  }
  for(const x of [-1.91,1.91]){
    s('box',ink,x,.69,-.46,.563,.922,.654);
    for(let i=0;i<2;i++)s('ring',gold,x,.488+i*.421,-.102,.176,.176,.12);
  }
  s('tube',ink,0,.982,-.95,.052,1.54,.052);
  s('ball','#b9bec9',0,1.754,-.95,.119,.165,.119);
  let score=0,hit=0,chain=0,start=null,beat=-1;
  a.info('海岛小调 · 点击开始');a.help('音符落到彩色圆台时按 A S D F，也可以点击对应圆台');
  for(let i=0;i<8;i++){
    const o=s('ball',gold,0,0,0,.185,.162,.185);o.visible=false;lanes.push(o);
  }
  const period=.515;
  function press(j){
    if(start===null){start=a.time+1.67;return;}
    const t=(a.time-start)/period,i=Math.round(t),d=Math.abs(i-t)*period;
    const o=lanes[(i+8)%8];
    if(i<0||i>=melody.length||o.last===i)return;
    if(j!==melody[i]||d>.192){chain=0;a.note('等音符落到圆台');return;}
    pianoNote(notes[j],.103,.62);
    score+=d<.096?100:60;hit++;chain++;o.last=i;o.visible=false;
    pads[j].scale.y=.272;a.note((d<.096?'正好':'跟上啦')+' · 连击 '+chain);
  }
  return {
    key(code){const k=keys.indexOf(code.slice(3));if(k>=0)press(k);},
    down(){
      const p=a.cross(.4);press(clip(Math.round(p.x/.76+1.5),0,3));
    },
    step(dt){
      if(start===null)return;
      const t=(a.time-start)/period;
      const bar=Math.floor(t);
      if(bar>=0&&bar<24&&bar!==beat){
        beat=bar;
        if(bar%2===0)pianoNote(notes[[0,1,0,2,2,1][Math.floor(bar/4)]]*.5,.046,.88);
        a.sound(bar%4===0?294:209);
      }
      a.info(words[clip(Math.floor((t+.2)/8),0,2)]);a.score('命中 '+hit+' / 24　'+score+' 分');
      for(const p of pads)p.scale.y=Math.max(.154,p.scale.y-dt*.57);
      for(const o of lanes)o.visible=false;
      for(let i=Math.max(0,Math.floor(t));i<Math.min(melody.length,t+3.25);i++){
        const j=melody[i],d=(i-t)*period,o=lanes[i%8];
        if(o.last===i)continue;
        if(d<-.195){chain=0;o.last=i;continue;}
        o.visible=true;o.material=pads[j].material;
        o.position.set((j-1.5)*.76,.571+d*.91,.65-d*.61);
      }
      if(t>=melody.length+.34)a.finish('演唱结束 · 命中 '+hit+' 个音符',score);
    }};
}
function paint(a){
  const pane=document.createElement('section');
  pane.className='paintBox';
  pane.innerHTML='<canvas width="760" height="570"></canvas><div class="palette"></div>';
  a.ui.appendChild(pane);
  const cv=pane.querySelector('canvas'),g=cv.getContext('2d'),palette=pane.querySelector('.palette');
  let drawing=false,color,stack=[],strokes=0,awarded=false,painted=false;
  a.anchor(3);a.view(0,1.82,3,-1.11,1.8,-3);
  const choose=(title,fn)=>{
    const b=document.createElement('button');b.type='button';b.textContent=title;b.onclick=fn;
    palette.appendChild(b);return b;
  };
  const colors=[ink,teal,leaf,'#4da5d7',red,gold,'#fff9e8'];
  for(const c of colors){
    const b=choose('',()=>{
      color=c;
      for(const btn of palette.querySelectorAll('[data-c]'))btn.setAttribute('aria-pressed',String(btn===b));
    });
    b.dataset.c=c;b.style.background=c;b.title=c==='#fff9e8'?'橡皮':'换色';
  }
  palette.firstChild.click();
  choose('撤销',()=>{if(stack.length){g.putImageData(stack.pop(),0,0);strokes--;}});
  choose('保存',()=>{
    if(!strokes){a.note('先在画布上画几笔');return;}
    try{
      const snapshot=cv.toDataURL('image/png');
      localStorage.setItem('xm.days.art',snapshot);
      a.note('已保存在本机，下次可继续画');
      if(painted&&!awarded){awarded=true;a.ctx.emit?.('city_activity',{id:'paint',score:strokes});}
    }catch{a.note('本机存储空间不足');}
  });
  choose('摄影',()=>{a.close();a.ctx.photo?.open();});
  const blank=()=>{g.fillStyle='#fff9e8';g.fillRect(0,0,760,570);};
  blank();
  const remember=()=>{if(stack.length>=8)stack.shift();stack.push(g.getImageData(0,0,760,570));};
  try{
    const saved=localStorage.getItem('xm.days.art');
    if(saved){
      const img=new Image();
      img.onload=()=>{if(!strokes&&pane.isConnected){g.drawImage(img,0,0);strokes=1;}};
      img.src=saved;
      choose('新画',()=>{remember();blank();strokes++;});
    }
  }catch{}
  g.lineJoin='round';g.lineCap='round';
  function draw(e,start=false){
    const b=cv.getBoundingClientRect(),x=(e.clientX-b.left)*760/b.width,y=(e.clientY-b.top)*570/b.height;
    if(start){g.beginPath();g.moveTo(x-.01,y);}
    g.lineWidth=color==='#fff9e8'?36:8;g.strokeStyle=color;g.lineTo(x,y);g.stroke();g.beginPath();g.moveTo(x,y);
  }
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);remember();drawing=true;painted=true;strokes++;draw(e,true);};
  cv.onpointermove=e=>{if(drawing)draw(e);};
  cv.onpointercancel=cv.onpointerup=()=>{drawing=false;};
  a.info('沙坡尾 · 海边写生');a.help('选颜色，按住画笔拖动。白色是橡皮，摄影会打开手机相机');
  return {dispose(){pane.remove();}};
}
function volley(a){
  const {shape:s}=a;
  a.anchor(6);a.view(0,2.73,5.3,0,1.96,-1.68);
  const ball=s('ball','#ffe68b',0,1,-3,.244,.244,.244);
  for(let i=0;i<2;i++)s('ring',i?red:teal,0,0,0,1.02,1.02,1,ball).rotation.y=i*1.57;
  const halo=s('ring',gold,0,.455,1.4,.435,.435,.46);halo.rotation.x=Math.PI/2;
  const arms=a.group(0,.83,1.86);
  for(const side of [-1,1]){
    s('ball','#ffc796',.13*side,.06,0,.141,.161,.38,arms);
    s('ball',teal,side*.17,-.03,.35,.183,.186,.21,arms);
  }
  let t=0,run=false,received=false,x=0,dest=0,hits=0,tries=0;
  function start(){
    t=0;run=true;received=false;x=ball.position.x;dest=(Math.random()-.5)*3.11;
    halo.position.x=dest;halo.visible=true;a.sound(482);
  }
  function hit(){
    if(!run){start();return;}
    if(!received&&t>.78&&t<=1.075&&Math.abs(dest-arms.position.x)<.57){
      hits++;received=true;t=0;x=ball.position.x;dest=(Math.random()-.5)*3.66;
      a.sound(815);a.note('成功垫回！');halo.visible=false;
    }
  }
  a.info('点击发球');a.help('左右移动对准金圈，球落近双手时单击或按空格垫球');
  return {down:hit,key:k=>{if(k==='Space')hit();},step(dt){
    arms.position.x=a.mouse.x*2.09;arms.position.y=.89+(received?.36*Math.max(0,1-t*3):0);
    if(!run)return;
    t+=dt/1.69;
    ball.rotation.z+=dt*3.64;ball.rotation.y+=dt*3;
    ball.position.set(x+(dest-x)*t,1.41+Math.sin(t*Math.PI)*(received?2.97:2.61),
      received?1.86-6.12*t:-4.26+6.12*t);
    a.info(t>.78&&!received?'现在垫球！':'接住来球');a.score('回球 '+hits+'　·　第 '+(tries+1)+' / 6 球');
    if(t>(received?1:1.075)){
      if(!received)a.note('差一点，再接下一球');
      if(++tries===6)a.finish('垫回 '+hits+' 次',hits*100);else start();
    }
  }};
}
function flower(a,x,y,z,c,parent){
  const g=a.group(x,y,z,parent);
  a.shape('tube',leaf,0,.267,0,.034,.52,.034,g);
  a.shape('ball',leaf,.091,.245,0,.114,.039,.045,g).rotation.z=.42;
  for(let j=0;j<5;j++){
    const t=j*1.2566;
    a.shape('ball',c,.108*Math.sin(t),.52+.108*Math.cos(t),0,.092,.102,.067,g).rotation.z=-t;
  }
  a.shape('ball',gold,0,.52,.064,.091,.089,.068,g);
  return g;
}
function blooms(a,shop){
  const {shape:s,disc}=a,colors=[red,'#f5eaff','#af64d8'],names=['红','白','紫'];
  a.view(0,2.33,3.36,0,.84,0);
  for(const x of [-1.59,1.59])for(const z of [-.44,.44])s('box',wood,x,.017,z,.115,.42,.116);
  s('box',wood,0,.272,0,3.61,.25,1.2);
  s('box','#cb9b5a',0,.415,0,3.79,.09,1.24);
  const plants=xs.map((x,i)=>{
    s('pot',i===0?teal:i===1?'#d97b42':'#267ab0',x,.663,0,.58,.424,.58);
    s('tube','#673c23',x,.882,0,.518,.023,.518);
    s('ring',cream,x,.819,0,.28,.28,.3).rotation.x=Math.PI/2;
    s('ring',gold,x,.78,0,.272,.272,.31).rotation.x=Math.PI/2;
    const f=flower(a,x,.88,0,colors[i]);
    if(!shop)f.scale.setScalar(.2);
    return f;
  });
  let score=0,n=0;
  const update=()=>a.score('已完成 '+n+' / 3');
  update();
  if(shop){
    names.forEach((txt,i)=>disc((i+1)+' '+txt,xs[i],.65,.341,.59,.207));
    let request=[],picked=0;
    const bunches=[];
    const order=()=>{
      picked=0;request=Array.from({length:3+n},()=>Math.floor(Math.random()*3));
      while(bunches.length)bunches.pop().visible=false;
      a.info('订单　'+request.map(k=>names[k]).join('  ·  '));
    };
    order();a.help('按订单从左到右点击花朵，或使用数字键 1 / 2 / 3');
    function pick(i){
      if(i!==request[picked]){a.note('下一枝要选'+names[request[picked]]+'花');return;}
      const f=flower(a,(picked-(request.length-1)/2)*.31,1.71,-.32,colors[i]);
      f.scale.setScalar(.71);f.rotation.z=(request.length/2-picked)*.099;bunches.push(f);
      a.sound(581+picked*72);score+=10;picked++;
      a.info('订单　'+request.map((k,j)=>j<picked?'✓':names[k]).join('  ·  '));
      if(picked===request.length){
        n++;update();a.note('花束扎好了');if(n>=3)a.finish('三份花束已送出',score);else order();
      }
    }
    return {down(){
      const p=a.cross(1.24);if(Math.abs(p.x)<=1.55)pick(clip(Math.round(p.x)+1,0,2));
    },key:k=>{if(/^Digit[1-3]$/.test(k))pick(+k[5]-1);}};
  }
  const water=[0,0,0],can=a.group();
  s('tube',teal,0,.13,0,.36,.37,.36,can);
  s('ring',cream,.179,.178,0,.165,.165,.112,can);
  s('tube',teal,-.225,.144,0,.06,.274,.06,can).rotation.z=.976;
  const drops=Array.from({length:6},()=>s('ball','#7adffa',0,0,0,.033,.055,.033));
  a.info('按住浇水，让每盆花都开起来');a.help('对准花盆，按住左键浇水。水滴落在土壤上时花苗会长高');
  return {step(dt){
    const p=a.cross(.93),x=clip(p.x,-1.54,1.54),i=clip(Math.round(x)+1,0,2);
    can.position.set(x+.348,1.83,.05);can.rotation.z=a.held?.68:0;
    drops.forEach((o,j)=>{
      o.visible=a.held;
      o.position.set(x+.025*Math.sin(j*1.504),1.66-.71*((a.time*1.93+j/6)%1),.076);
    });
    if(a.held&&Math.abs(x-xs[i])<.333&&water[i]<1){
      water[i]=Math.min(1,water[i]+dt*.69);plants[i].scale.setScalar(.2+.86*water[i]);
      a.info('浇水　'+water.map(q=>Math.floor(100*q)+'%').join('　'));
      if(water[i]===1){n++;a.sound(591+65*n);update();}
      if(n===3)a.finish('三盆花都开啦',100);
    }
  }};
}
Object.assign(games,{sing,paint,volley,florist:a=>blooms(a,true),garden:a=>blooms(a,false)});

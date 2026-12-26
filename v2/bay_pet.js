import {petLook} from './pet_dresser.js?v=1012';
import {makeCat} from './cat.js?v=1012';
import {dogUrl,dressCat,BREED} from './pet_breeds.js?v=1012';
import {clamp,random} from './bay_art.js?v=1012';
// 体验犬进度单独记，领养后接入玩家原来的家和宠物用品。
export async function enter(a){
 const {ctx,T,art,cam,keys}=a,{G,mesh,box,puff,disc,rod,ring,label,batch,shade}=art;
 const P=ctx.pets;if(!P)throw Error('宠物系统还未就绪');
 const sunny=art.light(1.86,2.12),rand=random(360);
 sunny.sun.position.set(3,6,4);
 a.place(-2048,9,-5402,-1.85);a.tod('day',941);
 const turf=G(),pi=Math.PI,teal=0x038887,peach=0xf57242,cream=0xffebc1;
 disc(turf,0x78b857,0,-.16,0,27,.3,20);
 for(let i=0;i<7;i++)box(turf,i%2?0x9fcd68:0x95c85e,0,-.024,4-i*1.72,13,.05,1.72);
 for(const i of [-1,1]){
   for(const x of [-4.6,4.6])box(turf,cream,x,.008,-.94,.046,.009,10);
   for(const z of [-5.92,4])box(turf,cream,0,.009,z,9.2,.009,.05);
   for(let j=0;j<6;j++)box(turf,0xce8148,5.53*i,.02,j*.74-1.66,1.39,.042,.695);
   const x=4.49*i,z=-4.9;
   box(turf,i===1?teal:peach,x,.72,z,2.4,1.47,1.58);
   for(const f of [-1,1])box(turf,cream,x+.68*f,1.65,z,1.56,.18,1.97).rotation.z=-f*.49;
   box(turf,0x402b38,x,.43,z+.801,.92,.91,.04);
   disc(turf,0x402b38,x,.88,z+.8,.92,.06).rotation.x=pi/2;
   label(turf,i===1?'汪汪屋':'猫咪屋',x,1.52,z+.828,1.33,.32);
 }
 for(let i=0;i<35;i++){
   const x=-8.5+i*.5;
   box(turf,cream,x,.57,-6.84,.23,1.18,.11);puff(turf,cream,x,1.15,-6.84,.23,.23,.112);
   if(i%2===0){
     puff(turf,0x288657,x,.38,-6.35,1.3,.87,.6);
     for(let j=0;j<6;j++)puff(turf,[0xff8da4,0xffcf41,cream][j%3],x+rand()-.5,.4+rand()*.44,-6.065,.18,.21,.18);
   }
 }
 for(let j=0;j<2;j++)box(turf,0xf3c48a,0,.25+j*.62,-6.88,17,.13,.16);
 for(const x of [-7,6.9,3.46,-3.3]){
   const z=Math.abs(x)>6?-1:-8.2;
   rod(turf,0xaf703a,x,0,z,x+.04,3.37,z,.2,.72);
   shade(turf,x,.019,z,4.5,3.7,.42);
   for(let i=0;i<14;i++){
     const h=rand()*1.3;
     puff(turf,[0x449e59,0x568e50,0x7ab861,0x98c761][i%4],x+Math.cos(i*2.4)*(1.34-h*.56),2.99+h,z+Math.sin(i*2.4),2,1.7,1.92);
   }
 }
 for(const x of [-1.9,1.9]){
   rod(turf,teal,x,0,-6,x,2.7,-6,.065);
   puff(turf,peach,x,2.75,-6,.23,.24,.23);
 }
 label(turf,'毛 球 海 岸　·　飞 盘 俱 乐 部',0,2.21,-6,3.83,.73);
 for(let i=0;i<17;i++)puff(turf,i%2?peach:cream,-1.72+i*.214,1.7+.061*Math.cos(i),-6,.14,.17,.14);
 for(const x of [-2.9,2.9]){
   const z=-1.62;
   ring(turf,peach,x,.98,z,.69,.088);
   for(const d of [-1,1]){
     box(turf,teal,x+d*.68,.51,z,.13,1.03,.13);
     box(turf,cream,x+d*.68,.07,z,.39,.14,.66);
   }
   for(let j=0;j<4;j++){
     const v=x*1.34;
     disc(turf,0xec8841,v,.075,j*.81-.64,.29,.15);
     disc(turf,j%2?cream:teal,v,.51,j*.81-.64,.099,.9);
   }
 }
 for(let i=-9;i<=9;i++){
   const Y=1.1-.087*Math.abs(i);
   box(turf,Math.abs(i)>6?0xffc857:teal,i*.124,Y,-4.47,.185,.084,.825).rotation.z=i>0?-.61:.61;
 }
 batch(turf);
 const food=G(a.scene,-.83,.01,2.03);
 disc(food,peach,0,.12,0,.51,.2);ring(food,cream,0,.22,0,.24,.023).rotation.x=pi/2;
 for(let j=0;j<22;j++)puff(food,0x9e642a,rand()*.26-.13,.246,rand()*.26-.13,.061,.076,.061);
 batch(food);
 const plate=G();
 disc(plate,0xff542e,0,0,0,.42,.042);
 ring(plate,0xffe588,0,.026,0,.147,.017).rotation.x=pi/2;
 const ground=shade(a.scene,0,.03,0,1.33,.79,.69);
 const prize=G();for(let j=0;j<7;j++)puff(prize,j%2?peach:0xffdf45,Math.sin(j)*.55,.18*Math.cos(j*4),Math.cos(j)*.51,.08,.08,.08);
 let dog,pet,index=0,group=P.list().slice(),busy=false,action='idle',timer=0,throwX=0,hit=false,streak=0,heading=0;
 if(!group.length)group.push(a.state.pup??={kind:'dog',breed:'corgi',name:'奶盖',mood:70,full:68,clean:81,love:5});
 const owned=()=>!!pet.id;
 const feed=a.bind('KeyF','喂食 F',()=>{
   if(action!=='idle'||busy)return;
   if(pet.full>=95)return a.note('吃饱了，来玩飞盘吧');
   if(owned()&&!P.eatKibble(pet.kind)&&!ctx.wallet.spend(6,'宠物乐园 · 一份加餐'))return a.note('零钱不足，家里也没余粮了');
   change({full:22,love:2,mood:5});act('eat');a.note('加餐　·　饱腹 +22');
 });
 function act(k){action=k;timer=0;dog.play(k==='throw'?'run':k==='groom'?'sit':k)}
 function change(data){
   for(const k in data)pet[k]=clamp(Math.round(pet[k]+data[k]),0,100);
   if(owned()){P.save();ctx.emit?.('pet_love',{id:pet.id,love:pet.love})}
   a.save();
 }
 a.bind('KeyG','梳毛 G',()=>{if(!busy&&action==='idle'){
   if(pet.clean>=100)return a.note('已经梳理干净了');
   change({clean:25,love:2,mood:4});act('groom');a.note('毛发整洁　·　亲密 +2')
 }});
 const adopt=a.bind('KeyH','领养回家 H',()=>{
   if(owned()||busy||action!=='idle')return;
   if(pet.love<15)return a.note('先玩到 15 亲密度再领养');
   const p=P.add({...pet,from:'park'});if(!p)return a.note('需要先拥有一处还有宠物位置的住宅');
   Object.assign(p,{full:pet.full,mood:pet.mood,clean:pet.clean});
   pet=group[0]=p;dog?.wear(petLook(P._S,p));adopt.hidden=true;delete a.state.pup;P.save();a.save();a.note('奶盖已入住 '+P.homeName(pet.home));
 });
 async function choose(i){
   if(busy)return;
   busy=true;
   const next=group[i],doggo=next.kind==='dog';
   try{
     const d=await makeCat(ctx,{look:petLook(P._S,next),parent:a.scene,auto:false,scale:doggo?1.56:1.83,url:doggo?dogUrl(next.breed):undefined,
       dress:doggo?null:m=>dressCat(m,BREED[next.breed],T)});
     if(a.abort.signal.aborted){d.dispose();return}
     dog?.dispose();dog=d;pet=next;index=i;act('idle');adopt.hidden=owned();
     feed.textContent=owned()?'喂食 F · '+(P.kibble(pet.kind)?'用余粮':'¥6'):'喂食 F';
   }finally{busy=false}
 }
 if(group.length>1)a.bind('KeyN','换伙伴 N',()=>{if(action==='idle')choose((index+1)%group.length).catch(()=>a.note('伙伴还没准备好'))});
 const meter=a.extra.appendChild(document.createElement('div'));
 meter.style.cssText='position:absolute;width:min(310px,75vw);bottom:130px;left:50%;transform:translate(-50%);height:14px;border-radius:16px;background:#112733ca;border:2px solid white;pointer-events:none';
 meter.innerHTML='<div style="position:absolute;top:0;width:22%;background:#11ddac;height:100%"></div><i style="position:absolute;top:-6px;height:22px;background:#ffdf72;width:6px;box-shadow:0 1px 4px #702c12"></i>';
 let aim=.5,goal=.6;
 const toss=a.bind('Space','掷盘 · 空格',()=>{
   if(busy||action!=='idle')return;
   if(pet.full<9)return a.note('先吃点东西补充能量');
   hit=Math.abs(aim-goal)<.11;
   throwX=(aim-.5)*6;act('throw');
 });
 a.bind('KeyV','看台 V',()=>{heading=heading?0:.67});
 a.drag=(dx)=>{heading=clamp(heading-dx*.005,-1.22,1.22)};
 a.cleanup=()=>dog?.dispose();
 await choose(0);
 a.step=dt=>{
   if(!dog)return;
   timer+=dt;const t=a.t;
   const playing=action==='throw';
   let x=0,y=.035,z=1.69,yaw=-.12,focus=0;
   prize.visible=false;
   if(playing){
     const u=clamp(timer/1.28,0,1),v=clamp((timer-1.28)/1.32,0,1);
     const height=Math.max(0,1-((timer-1.27)/.31)**2);
     x=(hit?throwX:throwX*.5)*(u-v);z-=4.38*(u-v);
     // 转身先迎盘，再送回主人手里。
     const turn=clamp((timer-1.21)/.32,0,1);
     yaw=(Math.PI-throwX*.19)*(1-turn*turn*(3-2*turn))-throwX*v*(1-v)*.64;
     y+=height*.61;focus=u-v;
     if(timer-dt<1.02&&timer>=1.02)dog.play('jump');
     if(timer-dt<1.56&&timer>=1.56)dog.play('run');
     plate.position.set(throwX*u,1.1+3.45*u*(1-u),3.4-6.4*u);
     if(v>0){
       if(hit)plate.position.set(x+.45*Math.sin(yaw),y+.39,z+.45*Math.cos(yaw));
       else plate.position.set(throwX,Math.max(.07,1.1-4*v),-3-1.6*v);
     }
     if(hit&&height>.35){prize.visible=true;prize.position.set(x,y+.86,z);prize.rotation.y=t*5}
     plate.rotation.y=t*12;
     if(v>=1){
       if(hit){
         streak++;a.state.catches++;change({love:4,mood:9,clean:-6,full:-5});
         a.note('接住了！　连续 '+streak+' 次　·　亲密 +4');ctx.fieldAudio?.shot('bell',.18);
         if(a.state.catches>=3)a.stamp('pet');
       }else{streak=0;a.note('偏了一点　·　等游标进入绿区再投')}
       act('idle');
     }
   }else{
     plate.position.set(.79,.1,2.02);
     if(action==='eat'){x=-.54;yaw=-.8}
     if(action==='groom'){prize.visible=true;prize.position.set(0,.91+.15*Math.sin(4*t),z);prize.rotation.y=t*3}
     if(timer>=2&&action!=='idle')act('idle');
   }
   dog.place(x,y,z,yaw);dog.update(dt);
   ground.position.set(x,.038,z);ground.material.opacity=.7-y*.64;
   const dist=2.97-.58*focus,dir=heading*(1-.82*focus)+.95*focus*(throwX<0?1:-1);
   cam.position.set(x*.7+Math.sin(dir)*dist,1.05+.57*focus,z-.04+Math.cos(dir)*dist);
   cam.lookAt(x*.87,.66+.15*focus+y*.31,z*.92);cam.fov=46+4*focus;cam.updateProjectionMatrix();
   aim=.5+.47*Math.sin(t*2.39);goal=.5+.345*Math.cos(t*.79);
   meter.firstChild.style.left=100*(goal-.11)+'%';meter.lastChild.style.left=100*aim+'%';meter.hidden=action!=='idle';
   toss.classList.toggle('gold',Math.abs(aim-goal)<.11&&action==='idle');
   a.stats(pet.name+'　·　'+(owned()?'我的伙伴':'乐园伙伴')+'　亲密 '+Math.round(pet.love),'心情 '+Math.round(pet.mood)+'　饱腹 '+Math.round(pet.full)+'　洁净 '+Math.round(pet.clean),pet.love/100);
   a.hint((action==='idle'?'绿区掷盘':'陪伴中')+'　·　接住 '+a.state.catches+' 次　·　连击 '+streak);
   if(owned())feed.textContent=P.kibble(pet.kind)?'喂食 F · 用余粮':'喂食 F · ¥6';
 };
}

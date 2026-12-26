import {makeSkyShow} from './skyshow.js?v=1012';
import {audioOut} from './sound_desk.js?v=1012';
import {random} from './bay_art.js?v=1012';
// 120 BPM，96 拍原创合成器舞曲。每半拍触发音符，独立音轨跟随城市总音量。
function band(){
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC)return {close(){},play(){}};
 const ac=new AC(),bus=audioOut(ac,'music');ac.resume().catch(()=>{});
 const tone=(from,to,duration,volume,wave)=>{
   const now=ac.currentTime,o=ac.createOscillator(),v=ac.createGain();
   o.type=wave;o.frequency.setValueAtTime(from,now);o.frequency.exponentialRampToValueAtTime(to,now+duration*.72);
   v.gain.setValueAtTime(.0001,now);v.gain.linearRampToValueAtTime(volume,now+.008);
   v.gain.exponentialRampToValueAtTime(.0001,now+duration);o.connect(v);v.connect(bus);o.start();o.stop(now+duration+.01);
 };
 let last=-1;
 return {close(){ac.close().catch(()=>{})},play(t,cheer=false){
   if(cheer){tone(780,1320,.18,.082,'sine');return}
   const i=Math.floor(t*4);if(last===i||ac.state!=='running')return;last=i;
   const base=[146.83,116.54,174.61,130.81][(i>>3)%4],lead=[2,3,4,3,5,4,3,6][i%8];
   if(i%2===0){
     tone(163,39,.295,.43,'sine');tone(base*.5,base*.5,.36,.125,'triangle');
     if(i%4===2)tone(365,126,.154,.067,'sawtooth');
   }else tone(5288,2933,.071,.023,'square');
   if(i%8===0)for(const k of [1,1.5,2])tone(base*k,base*k,1.74,.045,'triangle');
   if(i%2||i>47)tone(base*lead,base*lead,.32,.072,'triangle');
 }};
}
export function enter(a){
 const {ctx,T,art}=a,{G,mesh,box,rod,puff,disc,ring,batch,map}=art,rand=random(812);
 const V=ctx.showtime?.venue('seaworld'),st=V?.stand||{x:-2005,z:-5305,y:6},sh=V?.show||{x:-2335,z:-5358};
 const angle=Math.atan2(st.x-sh.x,st.z-sh.z);
 a.place(st.x,Math.max(9,st.y||0)+3,st.z,angle);a.tod('night',1400);
 const root=G(),black=0x152442,steel=0x536886;
 const cyan=new T.MeshBasicMaterial({color:0x61f9f0}),rose=new T.MeshBasicMaterial({color:0xff6389}),gold=new T.MeshBasicMaterial({color:0xffd573});
 const white=new T.MeshBasicMaterial({color:0xfffaff}),neon=[rose,cyan,gold];
 art.light(1.24,.95);
 box(root,black,0,-.14,2,23,.32,18);
 for(let i=-20;i<=20;i++)box(root,i%2?0x322c52:0x383659,i*.54,.026,2,.527,.026,17.8);
 box(root,black,0,.42,-4,14,.77,4.5);
 for(let j=0;j<3;j++)box(root,neon[j],0,.22+.185*j,-1.717,13.9,.055,.08);
 const eq=[],beams=[];
 for(const side of [-1,1]){
   for(const i of [3.97,6.62,8.25]){
     const x=side*i,z=-4,h=i>7?5.3:4.5;
     for(const d of [-1,1])rod(root,steel,x+d*.18,.12,z,x+d*.18,h,z,.04);
     for(let l=1;l<10;l++)rod(root,steel,x-.18,.48*l,z,x+.18,.48*l+.37,z,.027);
     rod(root,cyan,x,1,z+.1,x,h,z+.1,.037);
     const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
       side:T.DoubleSide,uniforms:{col:{value:neon[beams.length%3].color}},
       vertexShader:'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
       fragmentShader:'uniform vec3 col;varying float h;void main(){gl_FragColor=vec4(col,.19*pow(1.-h,2.));}'});
     const b=G(a.scene,x,h,z);mesh(b,new T.CylinderGeometry(.91,.04,11,18,1,true),mat,0,5.5,0);
     beams.push(b);puff(root,white,x,h,z,.29,.19,.26);
   }
   for(let j=0;j<3;j++){
     box(root,black,side*5.3,1.39+j*.99,-2.9,1.48,1,1.26);
     disc(root,0x0a1326,side*5.3,1.39+j*.99,-2.25,.79,.18).rotation.x=Math.PI/2;
     ring(root,neon[j],side*5.3,1.39+j*.99,-2.13,.36,.033);
   }
 }
 for(let i=-18;i<=18;i++)eq.push(box(a.scene,neon[Math.abs(i)%3],i*.193,1.2,-2.5,.132,1,.1));
 const text=map(1024,288,()=>{}),brush=text.image.getContext('2d');
 mesh(root,new T.PlaneGeometry(7.12,2.0),new T.MeshBasicMaterial({map:text}),0,3.1,-3.79);
 for(const side of [-1,1])box(root,side<0?rose:cyan,0,3.1+side*1.032,-3.79,7.15,.035,.06);
 const audience=[];
 for(let i=0;i<42;i++){
   const x=rand()*16-8,z=rand()*5.3-.45;
   if(Math.abs(x)<1.7)continue;
   const g=G(a.scene,x,0,z),h=1.08+.32*rand(),v=i%2?1:-1;
   puff(g,0x131932,0,h,0,.52,.6,.47);puff(g,0x171c3c,0,h-.65,0,.79,1.28,.56);
   const hand=G(g,v*.23,h-.36,0);rod(hand,0x111731,0,0,0,.3,.61,0,.08);
   rod(hand,neon[i%3],.3,.57,0,.44,1.02,0,.042);audience.push({g,hand,h});
 }
 batch(root);
 const music=band(),sky=ctx.bay.concertSky??=makeSkyShow({THREE:T,scene:ctx.scene,camera:ctx.camera});
 let hit=0,chain=0,last=-1,mode=0,live=false,done=false,prev='',pulse=0;
 const hand=a.bind('Space','打拍子 · 空格',()=>{
   if(done){a.t=0;live=done=a.midnight=false;last=-1;a.hint('金环收拢时打拍子　·　跟随舞台倒数　·　C 留影');prev='';hit=chain=0;sky.stop();hand.textContent='打拍子 · 空格';return}
   const beat=Math.round(a.t*2);if(last===beat)return;last=beat;
   if(Math.abs(a.t*2-beat)<.32){hit++;chain++;pulse=1;music.play(a.t,true)}
   else{chain=0;a.note('等金色圆环缩小再按')}
 });
 a.bind('KeyV','换机位 V',()=>{mode=(mode+1)%3});
 const beat=a.extra.appendChild(document.createElement('div'));
 beat.style.cssText='position:absolute;left:50%;bottom:133px;width:32px;height:32px;pointer-events:none;box-shadow:0 0 12px #ffed79;border:3px solid #ffdc74;border-radius:50%';
 a.hint('金环收拢时打拍子　·　跟随舞台倒数　·　C 留影');
 a.cleanup=()=>{sky.stop();music.close()};
 a.step=dt=>{
   const t=a.t,phase=t*2%1,bounce=(1-phase)**3;
   if(!done)music.play(t);
   if(!live&&t>=13.9){
     live=true;
     sky.playFireworks({n:'海上零点',acts:['fan','orbit','heart_pink','lagoon','willow_gold','finale'].map((style,i)=>({style,name:style,secs:i===5?3:4}))},
      {x:sh.x,y:0,z:sh.z,water:316,face:angle});
   }
   sky.update(dt);
   if(t>=16&&!a.midnight){a.midnight=true;a.stamp('show')}
   if(t>=48&&!done){done=true;a.state.rhythm=Math.max(a.state.rhythm||0,hit);a.save();hand.textContent='再来一场';a.hint('演出结束　·　最佳 '+a.state.rhythm+' 拍')}
   const words=t<6?'厦门 · 海风音乐节':t<16?String(Math.ceil(16-t)):t<23?'新年快乐':t<48?'你好，厦门':'海岸再见';
   if(prev!==words){
     prev=words;const bg=brush.createLinearGradient(0,0,1024,240);bg.addColorStop(0,'#e73779');bg.addColorStop(.57,'#6a28b9');bg.addColorStop(1,'#0088bf');
     brush.fillStyle=bg;brush.fillRect(0,0,1024,288);brush.textAlign='center';
     brush.fillStyle='#fff2d7';brush.font='bold 30px system-ui';brush.fillText('X I A M E N     /     M I D N I G H T     L I V E',512,60);
     brush.font='900 145px "Microsoft YaHei",system-ui';brush.fillStyle='#fff';brush.fillText(words,512,223,960);text.needsUpdate=true;
   }
   beat.hidden=done;beat.style.transform='translateX(-50%) scale('+(1+(1-phase)*.84)+')';beat.style.background=pulse>.35?'#62fff3':'#553b7155';
   pulse=Math.max(0,pulse-3*dt);
   audience.forEach(({g,hand},i)=>{g.position.y=(bounce+.065*Math.sin(i+t))*((i%4)*.031+.02);hand.rotation.z=.65*Math.sin(t*3+i)});
   beams.forEach((b,i)=>{b.rotation.z=.6*Math.sin(t*.95+i*1.85);b.rotation.x=-.34-.24*Math.sin(.71*t+i)});
   eq.forEach((m,i)=>{m.scale.y=.19+(bounce*.55+.39+.41*pulse)*(.5+.5*Math.sin(5*t+i*.51));m.position.y=.82+m.scale.y*.5});
   const C=a.cam;
   C.position.set(mode===1?4.8:mode===2?0:Math.sin(t*.28)*.97,mode===2?6.5:mode?2.12:2.48,mode===2?-1:mode?5.7:8.65);
   C.lookAt(0,mode===2?12:4.45+Math.min(1,Math.max(0,(t-13)*.56))*1.1,-4);
   C.fov=mode===2?53:59;C.updateProjectionMatrix();
   a.stats(t<16?'跨年倒数　·　'+Math.ceil(16-t)+' 秒':'海上世界　·　零点音乐节','合拍 '+hit+'　连击 '+chain,done?1:t/48);
 };
}

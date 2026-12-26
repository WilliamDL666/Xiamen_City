// 同一套石材、地毯、壁画和格栅按区域合批。小图周围各留 4px，避免 mip 采样相邻色块。
import {freePix} from './freepix.js?v=1012';
const pi=Math.PI;
export function inlay(T,more){
  const size=512,canvas=document.createElement('canvas');
  canvas.width=canvas.height=size*4;
  const q=canvas.getContext('2d');
  let seed=51291;
  function rand(){ seed=(seed*16807)%2147483647;return seed/2147483647 }
  function tile(i,fn){
    q.save();q.translate(i%4*size,Math.floor(i/4)*size);
    q.beginPath();q.rect(0,0,size,size);q.clip();fn(q);q.restore();
  }
  function fill(col,x=0,y=0,w=512,h=512){q.fillStyle=col;q.fillRect(x,y,w,h)}
  function grad(...colors){
    let g=q.createLinearGradient(0,0,0,512);
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));fill(g);
  }
  function goldline(x,y,w,h,c='#f5c88d',s=2){
    q.strokeStyle=c;q.lineWidth=s;q.strokeRect(x,y,w,h);
  }
  function grain(n){
    for(let i=0;i<n;i++)fill(rand()<.5?'#ffffff1a':'#3c211b18',rand()*512,rand()*512,rand()*3,rand()*2);
  }
  function circle(x,y,r,c){q.fillStyle=c;q.beginPath();q.arc(x,y,r,0,pi*2);q.fill()}
  // 霞光、海岛与归帆，和窗外海天线呼应。
  for(const i of [0,1]) tile(i,()=>{
    grad(...(i?['#1d3e62','#33899b','#dce5d2','#d3a165']:['#e3bc88','#fff0cb','#fbdfa1','#649692']));
    let x=i?138:357;
    circle(x,170,63,i?'#f9edcb':'#db8240');
    for(let j=0;j<65;j++)fill('#ffefd45e',rand()*512,rand()*181+60,110*rand(),2);
    for(let j=0;j<5;j++){
      q.beginPath();q.moveTo(0,512);
      for(let a=0;a<=512;a+=2){
        const u=a*.018+j*2.1+i;
        q.lineTo(a,236+j*49+(64-5*j)*Math.cos(u)+12*Math.sin(3*u)+5*Math.sin(u*8)+rand()*5);
      }
      q.lineTo(512,512);q.fillStyle=['#cc9e72','#a7b6a5','#779392','#426675','#1b4152'][j];q.fill();
      q.strokeStyle='#ffda8f';q.lineWidth=2.4;q.stroke();
    }
    for(let j=0;j<100;j++)fill('#f7d59796',rand()*512,428+rand()*75,rand()*41,1.4);
    for(let j=0;j<6;j++){let u=210+rand()*85,v=100+rand()*90;
      q.beginPath();q.moveTo(u-8,v-5);q.lineTo(u,v);q.lineTo(u+5,v-8);
      q.strokeStyle='#243544';q.stroke();
    }
    grain(24000);goldline(13,13,486,486);
  });
  for(let i=2;i<5;i++)tile(i,()=>{
    let [base,a,b]=[['#24515a','#4e7976','#d9b787'],['#ad8061','#d7b596','#fff0cd'],['#202f47','#465572','#b89868']][i-2];
    fill(base);
    q.lineWidth=2;
    for(let j=-9;j<=12;j++){
      q.beginPath();q.arc(375,90,240+j*23,0,pi*2);q.strokeStyle=j%5===0?b:a;q.stroke();
    }
    for(let x=0;x<512;x+=4)fill('#18131f20',x,0,1,512);
    grain(41000);
    for(let j of [12,29,35])goldline(j,j,512-2*j,512-2*j,b,j===12?6:1.8);
    for(let u of [44,468])for(let v of [44,468]){circle(u,v,9,b);circle(u,v,5,base)}
  });
  // 石材细脉
  for (let i of [5,6])tile(i,()=>{
    grad(...(i===5?['#e7c38f','#fff3d5','#dbcbb9','#fae6cc']:['#9a7955','#3f5a61','#102e3c','#284855']));
    for(let j=0;j<21;j++){
      let a=rand()*810-310;
      q.beginPath();q.moveTo(a,0);
      for(let y=0;y<540;y+=4){a+=2+8*(rand()-.5);q.lineTo(a+5*Math.sin(y/25),y)}
      q.strokeStyle=j%2?'#f8d09868':'#54413238';q.lineWidth=.5+rand()*2;q.stroke();
    }grain(16000);
  });
  for(let i=7;i<10;i++)tile(i,()=>{
    grad(...[['#eeb873','#9c5c39','#633529','#78432b'],['#67839c','#2d5361','#194457','#132d3d'],['#fd9764','#482565','#252351','#0f193b']][i-7]);
    for(let x=0;x<512;x+=16){
      fill('#140b126b',x,0,5,512);fill('#ffefb838',x+5,0,2,512);
    }
    grain(22000);
  });
  tile(10,()=>{
    grad('#111a37','#154074','#80437e','#18102b');
    for(let j=0;j<100;j++)circle(rand()*512,rand()*270,rand()*1.6,'#a1ffff');
    circle(267,231,102,'#ffa870');
    for(let j=0;j<15;j++)fill('#be526a',155,219+j*8,220,j*.5);
    for(let j=0;j<40;j++){
      let x=j*14,y=255+rand()*90;
      fill('#151e3c',x,y,14,190);
      for(let yy=y+6;yy<415;yy+=9)fill(rand()<.5?'#5789a5':'#e391a7',x+2,yy,6,3);
    }
    fill('#101837',0,400,512,112);
    for(let j=-9;j<=9;j++){q.beginPath();q.moveTo(256+j*26,400);q.lineTo(256+j*91,520);q.strokeStyle='#5794cd';q.stroke()}
    for(let y=400;y<520;y+=8+(y-398)*.4)fill('#6f79bc',0,y,512,2);
    goldline(10,10,492,492,'#abdbff');
  });
  tile(11,()=>{
    grad('#171d2b','#1a3b47','#214856');
    for(let i=0;i<7;i++){
      fill(i%2?'#dc7854':'#dfa962',45+i*59,152-i*15,37,145+i*15);
    }
    q.textAlign='center';q.font='bold 62px Arial';q.fillStyle='#ffe1b3';q.fillText('M O V E',256,387);
    q.font='24px Arial';q.fillText('S T R E N G T H     /     0 2',256,442);
  });
  more?.({tile,grad,fill,circle,goldline,grain});
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;freePix(tex,'石材图集');
  const mat=new T.MeshBasicMaterial({map:tex,toneMapped:false,side:T.DoubleSide});
  mat.userData.noToy=true;
  const pos=[],uv=[],idx=[];
  // 默认朝 +z，正角绕 y，水平面朝上。只画附着面。
  function panel(id,x,y,z,w,h,a=0,flat=false){
    const u=(id%4+.013)*.25,v=1-(Math.floor(id/4)+.013)*.25;
    const n=pos.length/3,cs=Math.cos(a),sn=Math.sin(a);
    for(const [j,k] of [[0,0],[1,0],[1,1],[0,1]]){
      let t=(j-.5)*w,r=(k-.5)*h;
      pos.push(x+t*cs-(flat?r*sn:0),y+(flat?0:r),z-t*sn-(flat?r*cs:0));
      uv.push(u+j*.2435,v-(1-k)*.2435);
    }
    idx.push(n,n+1,n+2,n,n+2,n+3);
  }
  function flush(group){
    if(!idx.length)return;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
    group.add(new T.Mesh(g,mat));
    pos.length=uv.length=idx.length=0;
  }
  return {panel,flush};
}

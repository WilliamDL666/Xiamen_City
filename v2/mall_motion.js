import {smExterior} from './sm_exterior.js?v=1012';
// 各馆共用一张动态画布，只有广告实际进入镜头才刷新，不需要视频或外部图片。
function campaign(ctx, offset) {
  const T=ctx.THREE, [canvas,g]=ctx.cv(768,384), tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  tex.generateMipmaps=false;
  tex.minFilter=T.LinearFilter;
  const disc=(x,y,r,c)=>{
    g.fillStyle=c; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill();
  };
  const label=(s,x,y,n,c)=>{
    g.fillStyle=c; g.font='bold '+n+'px "Microsoft YaHei", sans-serif'; g.fillText(s,x,y);
  };
  const slides=[
    ['#ff6236','#ffc744','鲜橙气泡','C I T R U S   S O D A','鲜榨果汁  ·  冰爽一夏'],
    ['#095fbe','#0fd9c5','逐浪鹭岛','S A I L   X I A M E N','海上帆船季  /  五缘湾'],
    ['#311f41','#aa5574','暮色花园','F L O R A   N ° 5 2','限定香氛  ·  新品首发']
  ];
  function draw(i,t) {
    const [a,b,title,en,tag]=slides[i], h=g.createLinearGradient(0,0,738,384);
    h.addColorStop(0,a); h.addColorStop(1,b);
    g.fillStyle=h; g.fillRect(0,0,768,384);
    for(let k=0;k<19;k++) disc((k*183)%769,420-(k*89+t*32)%475,5+k%6*4,'#ffffff24');
    g.save(); g.translate(564,192+9*Math.sin(t*2));
    if(i===0){
      g.rotate(.24*t);
      disc(0,0,141,'#ff7620'); disc(0,0,129,'#fffbde');
      for(let j=0;j<9;j++){
        g.rotate(2*Math.PI/9); g.fillStyle=j%2?'#ff9322':'#ffb11f';
        g.beginPath(); g.moveTo(11,4); g.arc(0,0,119,.035,.66); g.fill();
      }
      disc(-53,-36,10,'#ffdd95');
    } else if(i===1){
      disc(40,-44,86,'#ffe77c'); g.rotate(.07*Math.sin(t*2));
      g.fillStyle='#fffdf4'; g.beginPath();
      g.moveTo(-12,-146); g.lineTo(-12,44); g.lineTo(-143,44); g.quadraticCurveTo(-38,-61,-12,-146); g.fill();
      g.fillStyle='#ff6041'; g.beginPath(); g.moveTo(0,-130); g.lineTo(109,44); g.lineTo(0,44); g.fill();
      g.fillStyle='#073b78'; g.beginPath(); g.moveTo(-148,56); g.lineTo(135,56); g.lineTo(83,103); g.lineTo(-104,103); g.fill();
    } else {
      for(let k=0;k<12;k++){
        g.rotate(Math.PI/6); g.fillStyle='#ffc3c34a'; g.beginPath();
        g.ellipse(88,0,76,21+6*Math.sin(t*1.5),0,0,Math.PI*2); g.fill();
      }
      g.fillStyle='#ffda99'; g.fillRect(-41,-127,82,55); g.fillRect(-83,-72,166,192);
      g.fillStyle='#73384e'; g.fillRect(-74,-64,148,175);
      g.fillStyle='#ffdfa3'; g.fillRect(-62,-17,124,78);
      label('FLORA',-48,32,28,'#511d42');
      g.fillStyle='#fff9'; g.fillRect(-34,-125,10,47);
    }
    g.restore();
    if(i===1) for(let j=0;j<2;j++){
      g.beginPath(); g.moveTo(0,384);
      for(let x=0;x<=768;x+=8) g.lineTo(x,317+j*28+14*Math.sin(x/46-t*2+j));
      g.lineTo(768,384); g.fillStyle=j?'#0e59b6':'#98f9f3'; g.fill();
    }
    label(en,49,102,23,'#fffbe8');
    label(title,43+5*Math.sin(t*1.2),212,80,'#ffffff');
    g.fillStyle='#fff'; g.fillRect(49,236,96+64*Math.sin(t),4);
    label(tag,49,286,29,'#fffde8');
  }
  let frame=-1;
  function refresh(){
    const n=Math.floor(performance.now()*.012);
    if(frame===n) return;
    frame=n;
    const t=n/12, i=(Math.floor(t/6)+offset)%3, wipe=(t%6-5.25)/.75;
    draw(i,t);
    if(wipe>0){
      g.save(); g.beginPath(); g.rect(0,0,768*wipe,384); g.clip(); draw((i+1)%3,t); g.restore();
    }
    tex.needsUpdate=true;
  }
  refresh();
  return {tex,refresh};
}

// 室内组会远距休眠，外立面单独挂在场景中。保留原门洞宽度和天桥净空。
export function makeMallMotion(ctx,m,name){
  if((name==='sm_in'||name==='sm2_in') && !new URLSearchParams(location.search).has('oldsmlook'))return smExterior(ctx,m,name,campaign);
  const T=ctx.THREE, root=new T.Group(), [x,z]=m.toW(0,0), [u,w]=m.toW(0,1);
  root.name=name+'_facade';
  root.position.set(x,m.Y0,z); root.rotation.y=Math.atan2(u-x,w-z);
  const sm=name==='sm_in', gold=name==='sm2_in', mix=name==='mixc_in';
  const {tex,refresh}=campaign(ctx,sm?0:gold?1:2);
  const basic=map=>new T.MeshBasicMaterial({map,toneMapped:false});
  const led=basic(tex), screens=[], parts=[], lights=[];
  const trim=mix?'#d5ac76':gold?'#ffbe42':'#ebf4ff', ink=mix?'#55402e':gold?'#623323':'#15366c';
  const box=(x,y,z,b,h,d,c,a=0,lit=false)=>(lit?lights:parts).push([x,y,z,b,h,d,c,a]);
  function panel(x,y,z,b,h,r=0,a=0){
    const geo=r?new T.CylinderGeometry(r,r,h,24,1,true,a-b/(2*r),b/r):new T.PlaneGeometry(b,h);
    const mesh=new T.Mesh(geo,led); mesh.position.set(x,y,z); mesh.name='mall_led';
    mesh.onBeforeRender=refresh; root.add(mesh); screens.push(mesh);
    const n=r?24:1;
    for(let j=0;j<n;j++){
      const angle=a+(r?((j+.5)/n-.5)*b/r:0);
      const cx=x+(r-.45)*Math.sin(angle), cz=z+(r-.45)*Math.cos(angle);
      box(cx,y,cz,b/n+.12,h+.7,.8,'#182336',angle);
      // 背箱和外壳相接，斜看侧边时也有进深。
      box(cx-.97*Math.sin(angle),y,cz-.97*Math.cos(angle),r?b/n:b-.74,h-.48,1.68,ink,angle);
      for(const s of [-1,1]) box(cx,y+s*(h/2+.38),cz,b/n+.13,.16,1,trim,angle,true);
    }
  }
  // 雨棚压边、檐下灯排和发光门楣。
  const X=mix?22:0, Y=mix?11.5:7.65, Z=sm?50.65:gold?45:68.95, W=sm?32:30;
  box(X,Y,Z,W+.8,1.11,1.2,ink);
  for(const s of [-1,1]) box(X,Y+s*.56,Z+.07,W+1,.13,1.29,trim,0,true);
  for(let j=-6;j<=6;j++){
    box(X+j*2.2,Y-.56,Z-2.32,.24,.21,4.6,ink);
    box(X+j*2.2,Y-.68,Z-2.32,.12,.06,4.5,'#fff5d5',0,true);
  }
  const [c,g]=ctx.cv(1024,96);
  g.fillStyle=ink; g.fillRect(0,0,1024,96); g.fillStyle='#fff6df';
  g.textAlign='center'; g.textBaseline='middle'; g.font='bold 63px "Microsoft YaHei",sans-serif';
  g.fillText(sm?'SM 城市广场   /   一期   01':gold?'SM 新生活广场   /   黄宝石':'主入口   /   MAIN ENTRANCE',512,48);
  const titleTex=new T.CanvasTexture(c); titleTex.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(14,1.32),basic(titleTex));
  sign.position.set(X,Y,Z+.64); root.add(sign);
  for(const s of [-1,1]){
    const px=X+s*(sm?8.72:7.67), pz=sm?45.05:gold?42.95:65.3;
    box(px,Y/2,pz,1.24,Y,1.1,ink);
    box(px,Y/2,pz+.62,.75,Y,.18,trim);
    box(px,Y/2,pz+.73,.14,Y,.08,'#fff1c4',0,true);
  }
  if(sm){
    panel(0,14.9,46.05,21,10.5);
    for(const s of [-1,1]){
      box(s*23.7,16.55,44.95,1.2,33,1.6,ink);
      box(s*23.7,16.55,45.86,.4,33,.25,'#bdecff',0,true);
      for(let j=0;j<6;j++){
        const px=s*(29+j*2.1);
        box(px,16.7,40.78,.67,19.6,2.6,j%2?'#eb553a':'#ffc14e',s*.33);
      }
      for(const y of [10.4,15.6,20.8,26]){
        box(58*s,y,40,68,.56,1.9,ink);
        box(58*s,y+.22,41,68,.21,.22,'#c0e8ff',0,true);
      }
    }
    box(0,33.2,45.45,50.4,.28,.67,'#bdecff',0,true);
  }else if(gold){
    // 原模型招牌底座位于圆弧外侧，铝梁从冠顶挑出，立柱支承背板。
    box(0,33.47,40.75,32.45,.36,.86,ink);
    box(0,33.33,41.2,32.5,.12,.12,'#ffe4a0',0,true);
    for(let i=-3;i<=3;i++){
      box(5*i,33.05,37.35,.43,.54,7.35,ink);
      box(5*i,35.29,40.5,.42,4.9,.44,ink);
      box(5*i,33.08,34.3,.81,.55,1,trim);
    }
    box(0,24.35,38.35,12.4,8.9,2.7,ink);
    panel(0,13.68,43.48,18,9);
    box(0,15.9,40.16,16.6,5.1,5.3,ink);
    for(const s of [-1,1]) panel(0,18,0,23,11.5,40,s*.82);
    for(let j=0;j<72;j++){
      const a=(j+.5)*Math.PI/36;
      const ring=(r,y,b,h,d,c,lit=false)=>box(Math.sin(a)*r,y,Math.cos(a)*r,b,h,d,c,a,lit);
      ring(39,31.2,3.49,.7,1.25,ink);
      ring(39.5,31.65,3.5,.25,.5,'#ffe49b',true);
      if(Math.cos(a)<.93){
        ring(38.65,18.6,.45,24.6,1.07,j%2?trim:'#ffe4a0');
        for(const y of [6.4,11.8,22.6,28]) ring(39,y,3.46,.19,.58,'#ffe8aa',true);
      }
    }
  }else{
    panel(-18,17.53,63.52,36,18);
    for(const s of [-1,1]){
      box(22+17.1*s,20.3,62.95,.95,40.3,1.6,ink);
      box(22+17.1*s,20.3,63.8,.44,40.3,.22,trim,0,true);
    }
    for(const [mid,len] of [[-31,70],[62,44]]){
      for(const y of [6.55,28.3,32.85]){
        box(mid,y,61.53,len,.62,1.8,ink);
        box(mid,y+.26,62.52,len,.18,.24,'#ffdda2',0,true);
      }
      for(let j=0;j<len;j+=1.5){
        const px=mid-len/2+j+.5;
        if(px>-37&&px<1)continue;
        const h=16+4.5*Math.sin(j*.16);
        box(px,28-h/2,61.86,.39,h,1.35,trim,.47);
      }
    }
    box(22,40.37,62.78,35.25,.78,1.84,trim);
  }
  for(const [list,mat] of [[parts,new T.MeshStandardMaterial({roughness:.39,metalness:.27})],[lights,basic(null)]]){
    const inst=new T.InstancedMesh(new T.BoxGeometry(),mat,list.length), tmp=new T.Object3D();
    list.forEach(([x,y,z,b,h,d,c,a],i)=>{
      tmp.position.set(x,y,z); tmp.rotation.y=a; tmp.scale.set(b,h,d); tmp.updateMatrix();
      inst.setMatrixAt(i,tmp.matrix); inst.setColorAt(i,new T.Color(c));
    });
    root.add(inst);
  }
  root.traverse(o=>{if(o.material)o.material.userData.toy=true;});
  ctx.scene.add(root);
  const cull=()=>{root.visible=root.position.distanceToSquared(ctx.camera.position)<420*420;};
  cull(); ctx.onFrame.push(cull);
  return {screens:screens.length,parts:parts.length+lights.length};
}

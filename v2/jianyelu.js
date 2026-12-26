import {freePix} from './freepix.js?v=1012';
// 建业路临街两座楼的替换模型。原地块仍管理碰撞、导航和分块装卸。
// 仅近景建模，每栋一批图元。按轮廓和地图种子选楼，避免删楼后索引移动。
const suites = new WeakMap();
export function jianyeLot(b) {
  return (b.k===.624 && b.p[0][0]===-1154.8 && b.p[0][1]===-4094.1)
    || (b.k===.432 && b.p[0][0]===-1197.5 && b.p[0][1]===-4102.2);
}
export function setJianye(ctx,on) {
  const s=suites.get(ctx);
  if(!s || s.on===on) return;
  s.on=on;
  for(const pair of s.pairs) {
    pair.mesh.visible=on;
    for(const old of pair.old) old.visible=!on;
  }
}

// 每格为一个独立的窗景。半掩纱帘、书架、盆景和吊灯绘在玻璃后方。
// 16 格共用一张图集，亮度变化由全城同一个时间参数驱动。
function atlas(ctx) {
  const [canvas,g]=ctx.cv(1536,1536), size=384;
  let seed=853;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function oval(x,y,a,b,c,r=0){
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,0,Math.PI*2);g.fill();
  }
  const shade=(a,b)=>{
    const gr=g.createLinearGradient(0,12,0,362);
    gr.addColorStop(0,a);gr.addColorStop(1,b);return gr;
  };
  const glow=(x,y,r,c)=>{
    const a=g.createRadialGradient(x,y,1,x,y,r);
    a.addColorStop(0,c);a.addColorStop(1,'rgba(255,213,124,0)');box(x-r,y-r,r*2,r*2,a);
  };
  for(let slot=0;slot<12;slot++) {
    g.save();g.translate(slot%4*size,Math.floor(slot/4)*size);
    g.beginPath();g.rect(0,0,size,size);g.clip();
    const shop=slot>=8,lit=slot>=3, warm=slot>4;
    const dark=lit?'#382746':'#0c1f41';
    box(0,0,size,size,lit?shade(warm?'#a55736':'#234b7e',warm?'#ffdf96':'#8fcedc'):shade('#061233','#3667a1'));
    box(20,52,344,274,lit?shade(warm?'#fbaf54':'#4c8cad',warm?'#fff2c2':'#bae8ff'):shade('#123056','#184788'));
    box(12,338,360,42,dark);
    if(shop || slot%2) {
      const x=slot%2?51:222;
      box(x,107,109,204,dark);
      for(let j=0;j<4;j++) {
        const y=144+48*j;
        for(let i=0;i<8;i++){
          const h=9+random()*26;
          box(x+4+i*13,y-h,10,h,lit?['#f09952','#b44544','#e0c899','#9d6931','#74a1a1'][Math.floor(random()*5)]:'#36577c');
        }
        box(x-2,y,113,5,lit?'#d68d49':'#1c395b');
      }
    }
    if(lit) {
      for(let i=0;i<(shop?3:1);i++){
        const x=shop?71+i*121:185+random()*48,y=94+random()*25;
        box(x-2,6,4,y,'#7d5046');glow(x,y,104,'#fff2a9');
        oval(x,y,24,14,'#8d5929');oval(x,y+7,24,8,'#fffaca');
      }
      box(37,279,306,24,'#7a4942');box(42,277,296,6,'#fff5bf');
      for(let x of [64,301]) box(x,303,8,41,'#643e44');
      if(shop) for(let x of [96,185,257]){
        box(x,290,9,65,'#583446');box(x-20,302,51,10,'#6f493b');box(x-23,250,58,43,'#a35a36');
      }
      const x=slot%2?287:81;
      for(let i=0;i<12;i++)oval(x+random()*54-28,213+random()*36,6,27,'#32624d',random()*3);
      box(x-20,248,40,32,'#ae5f3f');
    }
    if(!shop)for(let side of [-1,1]){
      const width=20+random()*73;
      for(let i=0;i<width;i+=7) box(side===1?368-i:9+i,14,9,328,lit?(i%2?'#ffe3aeaa':'#e1aa8688'):'#7499bc4d');
    }
    // 玻璃反光和深色金属窗框。
    g.fillStyle=lit?'#fff2cb33':'#9ce2ff42';g.beginPath();g.moveTo(21,290);g.lineTo(280,15);g.lineTo(358,15);g.lineTo(36,356);g.fill();
    for(const x of [4,124,256,372]) {
      box(x,0,9,384,'#112840');box(x+7,0,2,384,'#78a2c1');
    }
    for(const y of [4,71,353]) box(0,y,384,10,'#172a48');
    g.restore();
  }
  // 一跨橱窗的落光烘在铺石上，玻璃分格与影子对齐。右侧留一条纯白用于无纹理构件。
  box(1,1153,380,382,'#ffffff');
  g.save();g.translate(5,1157);g.beginPath();g.rect(0,0,326,372);g.clip();
  const spill=g.createLinearGradient(0,0,0,372);
  for(const [p,c] of [[0,'#ffe0a0'],[.22,'#fdbc81'],[.6,'#986c73'],[.96,'#39446a'],[1,'#364266']])spill.addColorStop(p,c);
  box(0,0,326,372,spill);
  for(let i=0;i<10;i++)for(let j=-1;j<6;j++){
    const x=65.2*j+i%2*32.6;
    box(x,37.2*i,65.2,37.2,'#251a432e');
    box(x+.95,37.2*i+1,64,36,random()<.4?'#eee6ff23':'#c7cdff12');
  }
  for(const x of [0,105,221,326]){
    const w=x===0||x===326?14:4;
    g.fillStyle='#21234a69';g.beginPath();g.moveTo(x-w,0);g.lineTo(x+w,0);
    g.lineTo(x+w*1.5,208);g.lineTo(x-w*1.5,208);g.fill();
  }
  for(let i=0;i<290;i++){
    const x=random()*326,y=70+random()*250;
    if(Math.cos(y*.034)+Math.sin(x*.05)>.2)oval(x,y,3+random()*8,2+random()*4,'#251e533e',random()*3);
  }
  g.restore();
  // 釉蓝栏板带半透明的上沿，暗缝处留出内室暖光。
  box(390,1154,370,377,'#3c7bbc9d');
  for(let x=400;x<758;x+=48) box(x,1165,3,366,'#a7dfff86');
  for(const x of [800,1165]) box(x,1155,341,379,'#fff9eb');
  const tex=ctx.ctex(canvas,false);tex.anisotropy=4;
  const flower=new Image();
  flower.onload=()=>{
    g.clearRect(771,1153,764,382);g.drawImage(flower,772,1157,762,366);freePix(tex,'建业路窗景');tex.needsUpdate=true;
  };
  g.clearRect(771,1153,764,382);
  flower.src='../assets/textures/anime/bougainvillea.webp?v=1012';
  return tex;
}

function facadeMaterial(ctx) {
  const T=ctx.THREE;
  const mat=new T.MeshBasicMaterial({map:atlas(ctx),vertexColors:true,side:T.DoubleSide,alphaTest:.32,toneMapped:false});
  mat.userData.noToy=true;mat.userData.sand=true;
  mat.onBeforeCompile=s=>{
    s.uniforms.uFacadeNight=ctx.U.uNight;
    s.vertexShader='attribute vec3 eveningColor;uniform float uFacadeNight;\n'+s.vertexShader.replace('#include <color_vertex>',
      '#include <color_vertex>\nvColor.rgb=mix(vColor.rgb,eveningColor,uFacadeNight);');
    // 图集最左下角是沿街铺石。白天使用灰色铺装，入夜再显出橱窗落光。
    s.fragmentShader='uniform float uFacadeNight;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      if(vMapUv.y<.25 && vMapUv.x<.221) {
        vec2 tile=fract(vMapUv*vec2(23.72,41.74));
        float joint=(1.-smoothstep(.01,.041,min(tile.x,tile.y)))*(1.-smoothstep(.04,.44,fwidth(vMapUv.y)*41.74));
        diffuseColor.rgb=mix(vec3(.393,.391,.456)*(1.-.28*joint),diffuseColor.rgb,uFacadeNight);
      }
    `);
  };
  mat.customProgramCacheKey=()=> 'jianye-stone';
  return mat;
}

export function addJianye(ctx,bd,old) {
  const T=ctx.THREE;
  if(!suites.has(ctx)) suites.set(ctx,{on:!!ctx._jianyeOn,mat:facadeMaterial(ctx),pairs:new Set()});
  const suite=suites.get(ctx), pts=[], uv=[], colors=[], colorsN=[], ix=[];
  const P=bd.p,g=bd.g, top=g+bd.h, corner=bd.k===.432, cache=new Map();
  const stone=corner?['#f9eccd','#f1c8ae']:['#fff1d5','#ebd1bc'];
  const shade=['#b1b7be','#80718d'], bronze=['#885134','#5b3f4a'];
  const gold=['#e1b15f','#ffbe57'], lamp=['#f6dd9e','#fff2a0'];
  const ink=['#1c4d78','#08234c'], glass=['#63afdb','#2370a6'];
  const plant=['#fff9eb','#ffc1ca'], room=['#759cc7','#ffffff'];
  const color=(name)=>{
    if(!cache.has(name))cache.set(name,new T.Color(name).toArray());
    return cache.get(name);
  };
  let tint=1;
  function quad(a,b,c,d,swatch,slot=12) {
    const start=pts.length/3, left=slot===12?.231:slot===15?.004:(slot%4*384+8)/1536;
    const right=slot===14?.995:slot===12?.24:slot===15?.215:left+368/1536;
    const hi=1-(Math.floor(slot/4)*384+8)/1536, lo=hi-368/1536;
    const day=color(swatch[0]),night=color(swatch[1]);
    const k=swatch===lamp||swatch===gold||slot===15||slot<12?1:tint;
    for(const p of [a,b,c,d]){
      pts.push(...p);
      colors.push(day[0]*k,day[1]*k,day[2]*k);
      colorsN.push(night[0]*k,night[1]*k,night[2]*k);
    }
    uv.push(left,lo,right,lo,right,hi,left,hi);
    ix.push(start,start+1,start+2,start,start+2,start+3);
  }
  const count=Math.round((bd.h-5.4)/3.42);
  const dy=(bd.h-5.4)/count;
  const path=P.map(([x,z])=>new T.Vector2(x,z));
  const sign=T.ShapeUtils.area(path)>0?1:-1;
  for(let j=0;j<P.length;j++) {
    const [x,z]=P[j],next=P[(j+1)%P.length];
    const dx=next[0]-x,dz=next[1]-z,len=Math.hypot(dx,dz);
    if(len<.04)continue;
    const l=dx/len,r=dz/len;
    const pt=(u,y,t)=>[x+l*u+sign*r*t,y,z+r*u-sign*l*t];
    const panel=(u,v,y,h,t,c,slot=12)=>quad(pt(u,y,t),pt(v,y,t),pt(v,y+h,t),pt(u,y+h,t),c,slot);
    const ledge=(u,v,y,h,t,c)=>{
      panel(u,v,y,h,t,c);
      quad(pt(u,y,0),pt(v,y,0),pt(v,y,t),pt(u,y,t),shade);
      quad(pt(u,y+h,0),pt(v,y+h,0),pt(v,y+h,t),pt(u,y+h,t),stone);
      for(const s of [u,v])quad(pt(s,y,0),pt(s,y,t),pt(s,y+h,t),pt(s,y+h,0),shade);
    };
    const n=Math.max(1,Math.round(len/(corner?4.3:4.7))),w=len/n;
    tint=.60+.38*Math.max(0,sign*(r*.61+l*.79));
    const front=(corner ? j===2||j===3 : j===8||j===9);
    const inset=front?.68:0;
    panel(0,len,g-.21,bd.h+.21,-inset,corner?shade:stone);
    if(front)panel(0,len,g+4,bd.h-4,0,corner?shade:stone);
    // 斜挑店面雨棚，石柱下的橱窗、黄铜包边和立面壁灯。
    ledge(0,len,g+4.12,.25,.87,bronze);
    panel(0,len,g+4.21,.098,.881,lamp);
    ledge(0,len,g+4.83,.31,.39,stone);
    for(let i=0;i<n;i++){
      const a=i*w,b=a+w,m=a+w*.5;
      panel(a+.16,b-.16,g+.20,3.82,.05-inset,room,8+(i+j)%4);
      if(front) {
        // 临街店铺退进石柱之后。灯箱与咖啡桌均收在橱窗内，行走空间不变。
        const stoneTile=['#c9d0e9','#fff9ed'],walnut=['#794631','#864735'];
        const slab=(l,r,y,t,s,col,slot)=>quad(pt(l,y,t),pt(r,y,t),pt(r,y,s),pt(l,y,s),col,slot);
        const reveal=(x,h,y,c)=>quad(pt(x,y,-inset),pt(x,y,.22),pt(x,y+h,.22),pt(x,y+h,-inset),c);
        slab(a,b,g+.027,5.12,0,stoneTile,15);
        slab(a,b,g+.19,0,-inset,bronze);
        slab(a,b,g+4.02,-inset,.39,shade);
        reveal(a+.31,4,g,shade);reveal(b-.06,4,g,stone);
        ledge(a-.048,a+.37,g+3.64,.19,.46,stone);
        ledge(a-.026,a+.35,g+3.49,.16,.365,bronze);
        ledge(a+.065,a+.254,g+2.47,.66,.536,lamp);
        for(const y of [g+2.45,g+3.12])ledge(a+.017,a+.303,y,.066,.59,ink);
        for(const t of [a+.32*w,a+.68*w])panel(t-.035,t+.032,g+.19,3.83,-.11,ink);
        panel(a+.23,b-.04,g+3.19,.074,-.09,ink);
        for(let k=0;k<10;k++){
          const u=a+.27+(w-.32)*k/10,v=u+(w-.32)/10;
          const c=k%2?stone:(i%2?['#237b75','#1d645e']:['#ad5932','#ac5536']);
          quad(pt(u,g+3.78,.23),pt(v,g+3.78,.23),pt(v,g+3.34,1.26),pt(u,g+3.34,1.26),c);
          panel(u,v,g+3.18,.16,1.26,c);
        }
        const step=.25;
        for(const f of [m-.79,m+.79]){
          slab(f-.54,f+.54,g+.96,-.015,-.57,stone);
          panel(f-.54,f+.54,g+.872,.088,-.014,walnut);
          for(const d of [-1,1])panel(f+d*.43-.035,f+d*.43+.035,g+.19,.69,-.08,bronze);
          panel(f-.1,f+.1,g+.96,.18,-step,bronze);
          panel(f-.28,f+.28,g+1.07,.46,-step+.012,plant,14);
        }
        ledge(a+.23,b-.06,g+.032,.161,.19,stone);
        ledge(a+.21,b-.05,g+.20,.055,.23,bronze);
      }
      ledge(a,a+.32,g,.38,.38,shade);
      ledge(a+.01,a+.31,g+.38,3.74,.30,stone);
      panel(a+.08,a+.24,g+2.55,.63,.338,lamp);
      panel(a+.04,a+.28,g+3.18,.065,.35,bronze);
      const spine=corner ? i%3===1 : i===0||i===n-1;
      ledge(a,a+.245,g+5.15,bd.h-5.16,.27,stone);
      if(spine)panel(a+.072,a+.133,g+5.24,bd.h-5.37,.285,gold);
      for(let f=0;f<count;f++){
        const y=g+5.17+f*dy;
        const seed=((f+1)*2543+(j*183+i*217)*1187+i*f*937)%101;
        const slot=seed<28?seed%3:3+seed%5;
        const bay=w>.95 && (corner?(i+1)%3!==0:i===0||i===n-1||f%4===0);
        panel(a+.215,b-.04,y+.165,dy-.40,.054,ink);
        panel(a+.37,b-.17,y+.30,dy-.69,.071,room,slot);
        if(!bay)continue;
        // 沿楼板实际出挑的弧形阳台，底板、外檐、栏杆、压顶和花槽。
        const radius=w*.45, segments=front?6:3;
        let prev;
        for(let b=0;b<=segments;b++){
          const s=b*2/segments-1, u=m+.088+radius*s;
          const h=.19+(1-s*s)*(corner?1.23:.93);
          const q=(H,T=0)=>pt(u,y+H,h+T);
          if(prev) {
            quad(prev.base,pt(u,y,.08),q(0),prev.lo,shade);
            quad(prev.inset,pt(u,y+.18,.08),q(.18),prev.hi,stone);
            quad(prev.lo,q(0),q(.17),prev.hi,stone);
            quad(prev.lower,q(-.04),q(0),prev.lo,(corner||f%2===0)?lamp:gold);
            quad(prev.hi,q(.18),q(1.04),prev.rim,glass,13);
            quad(prev.rim,q(1.04),q(1.11),prev.rail,bronze);
            quad(prev.rail,q(1.11),q(1.15),prev.tip,stone);
          }
          prev={lo:q(0),hi:q(.17),rim:q(1.04),rail:q(1.11),tip:q(1.15),lower:q(-.04),base:pt(u,y,.08),inset:pt(u,y+.18,.08)};
        }
        if(seed%4===0 || f===0 || (f===1 && i%2===1)) {
          const off=corner?1.48:1.18;
          panel(m-.86,m+1.03,y+.53,.33,off,bronze);
          panel(m-1.14,m+1.25,y+.30,1.21,off+.05,plant,14);
        }
      }
    }
    for(let f=1;f<count;f+=corner?5:4){
      const y=g+5.17+f*dy;
      ledge(-.04,len+.04,y-.19,.24,.405,stone);
      panel(-.04,len+.04,y-.167,.065,.42,lamp);
    }
    ledge(-.07,len+.07,top-.43,.42,.47,stone);
    panel(-.07,len+.07,top-.45,.13,.48,lamp);
    panel(0,len,top-.97,.29,.18,glass);
  }
  tint=.78;
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(path,[])){
    const vertex=i=>[P[i][0],top,P[i][1]];
    quad(vertex(a),vertex(b),vertex(c),vertex(c),stone);
    ix.length-=3;
  }
  const geo=new T.BufferGeometry();
  for(const [name,data,size] of [['position',pts,3],['color',colors,3],['eveningColor',colorsN,3],['uv',uv,2]]){
    geo.setAttribute(name,new T.Float32BufferAttribute(data,size));
  }
  geo.setIndex(ix);geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,suite.mat);
  mesh.castShadow=true;
  mesh.name='建业路·'+(corner?'弧湾公寓':'花廊公馆');
  const pair={mesh,old};suite.pairs.add(pair);
  mesh.visible=suite.on;
  for(const o of old)o.visible=!suite.on;
  geo.addEventListener('dispose',()=>suite.pairs.delete(pair));
  return [...old,mesh];
}

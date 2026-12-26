// 东渡邮轮中心陆侧。参考 docs/外包/邮轮中心实景 的 04 临街照。
// 坐标沿用 cruise.js，s 正向朝南、t 正向朝海。落客路服从现有路网 897 / 80 / 1986。
import {fitout} from './arcade_kit.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';

export function makeCruisePlaza(ctx,C){
  const T=ctx.THREE,{toW,tR,smid,g,DOORS}=C,[cx,cz]=toW(0,0),[ux,uz]=toW(1,0);
  const root=new T.Group();root.name='东渡 · 陆侧落客与候车广场';root.position.set(cx,g,cz);
  root.rotation.y=Math.atan2(cz-uz,ux-cx);ctx.scene.add(root);
  const deck=fitout(T,root,'石材步道与滨海绿化'),q=fitout(T,root,'候车区细节'),led=kitchen(T);
  const {box:b,tube:t,oval:o,sign,beam}=q,st=deck.box,pi=Math.PI;
  const deep='#173858',sky='#227899',mist='#b7d1df',silver='#dfe8ec',warm='#f6c16e',ivory='#fff9e5',oak='#b97b4b';
  const wall=s=>tR(s)[0],exit=(s,r=0)=>DOORS.some(([a,b])=>s>=a-r&&s<=b+r);
  const stop=(s,u,w,d,h)=>{
    const p=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>toW(s+x*w/2,u+z*d/2));
    const xs=p.map(v=>v[0]),zs=p.map(v=>v[1]);
    const col={p,y0:g-.15,y1:g+h,bb:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]};
    ctx.colliders.push(col);ctx.addColl?.(col);
  };
  // 三处入口的正轴保持净空。北端斜面尽头与老路相切，先收窄，再接入人行道。
  const strip=(s,r,lo,hi,y,c)=>{
    for(let i=s;i<r;i+=3){
      const j=Math.min(i+3,r);
      deck.panel([[i,y,wall(i)-lo],[j,y,wall(j)-lo],[j,y,wall(j)-hi],[i,y,wall(i)-hi]],c);
    }
  };
  strip(-171,-145,.28,13.1,.047,'#c1c8c4');
  strip(-145,-136,.28,9.6,.047,'#c1c8c4');
  strip(-136,-116,.28,5.7,.047,'#c1c8c4');
  strip(-116,-108,.28,9.6,.047,'#c1c8c4');
  strip(-108,141,.28,13.7,.047,'#d0d5d3');
  strip(-60,101,13.7,25.1,.049,'#5a6977');
  strip(-60,101,25.1,32,.048,'#c0c9cb');
  strip(-30,9,32,36,.048,'#c0c9cb');
  strip(-108,102,12.18,12.75,.052,'#cfa669');
  strip(-108,102,10.91,11.13,.053,'#8fa5ad');
  strip(-60,100,14.02,14.17,.057,ivory);
  strip(-60,100,24.59,24.75,.057,ivory);
  for(let s=-107;s<139;s+=2.5){
    b(s,.049,wall(s)-7.09,.024,.013,12.91,'#a4b2b6');
    if(exit(s,5)||s>99)continue;
    const v=wall(s)-13.36;
    t(s,.05,v,.147,.118,deep,10);t(s,.163,v,.09,.72,silver,10);
    t(s,.706,v,.103,.136,sky,10);led.tube(s,.85,v,.108,.056,'#ffebba',10);
    stop(s,v,.28,.28,.87);
  }
  for(let s=-56;s<98;s+=7.6){
    if(exit(s,3)||s>62&&s<77)continue;
    strip(s,s+3.4,19.29,19.43,.065,ivory);
  }
  for(const s of [smid,69]){
    for(let i=0;i<=10;i++)b(s,.07,wall(s)-14.3-i,6.22,.013,.46,ivory,-.052);
    for(const a of [-1,1])b(s+3.61*a,.065,wall(s)-19.35,.24,.013,10.8,ivory);
  }
  for(const s of [-43,12,51,88]){
    for(const a of [-1,1]){
      const u=wall(s)-19.4-2.43*a;
      b(s,.069,u,2.23,.011,.23,ivory);
      for(const d of [-1,1])b(s+a*.74,.071,u+.318*d,1.12,.011,.19,ivory,a*d*.67);
    }
  }
  function light(x,z){
    deck.tube(x,.06,z,.184,.66,deep,8);deck.tube(x,.65,z,.101,6.56,silver,8);
    beam(x,6.71,z,x,7.54,z-1.24,.073,silver);
    st(x,7.49,z-.79,.116,.13,1.91,silver);
    st(x,7.41,z-1.86,.46,.18,.98,deep);
    led.box(x,7.375,z-1.86,.403,.066,.9,'#ffe29d');
    t(x,.64,z,.201,.074,sky);t(x,5.81,z,.12,.31,sky);
    for(const y of [3.69,5.64])b(x+.42,y,z,.94,.041,.048,silver);
    b(x+.51,3.71,z,.74,1.91,.061,sky);
    sign(x+.51,4.22,z-.044,.72,.78,'鹭',sky,ivory,pi);
    led.box(x+.51,3.75,z-.04,.74,.06,.041,warm);
    stop(x,z,.41,.41,7.1);
  }
  for(const s of [-93,-60,-31,6,34,62,92])light(s,wall(s)-13.01);
  function landscape(x,z,w,trees){
    st(x,.056,z,w,.37,1.67,'#b1b9b7');st(x,.42,z,w+.14,.11,1.78,'#ede9da');
    st(x,.53,z,w-.26,.06,1.5,'#734633');stop(x,z,w,1.79,.94);
    for(let i=0;i<w-.1;i+=.97){
      const a=x-w*.5+.48+i;
      deck.oval(a,.75,z,.63,.37,.72,i%2>.95?'#2b7756':'#518646',5);
      o(a,.81,z-.39,.56,.29,.35,i%3>1.9?'#e85673':'#efa76d',5);
    }
    for(const delta of trees){
      const a=x+delta,h=3.46+.4*Math.cos(a);
      deck.tube(a,.55,z,.21,h,'#79553c',6);stop(a,z,.4,.4,h+.55);
      for(let j=0;j<7;j++){
        const u=a+1.54*Math.cos(j*2.4),v=z+1.56*Math.sin(j*2.4);
        if(!(j%2))beam(a,2.48,z,u,h+.36,v,.104,'#70523c',5);
        deck.oval(u,h+j*.27,v,1.96,1.4,1.79,['#1d7050','#387e4e','#599b48','#81b94c'][j%4],6);
        o(u,h+j*.27+.87,v,1.32,.67,1.37,j%2?'#669f53':'#86b34d',5);
      }
    }
  }
  for(const [x,w,trees] of [[-90,9,[-2,2]],[-49,8,[0]],[-35,8,[-2]], [12,7,[.5]],[47,12,[-3,3]],[84,10,[-2,3]],[131,12,[-3,3]]])landscape(x,wall(x)-10.2,w,trees);
  for(const [x,w] of [[-43,12],[12,9],[48,15],[85,18]])landscape(x,wall(x)-29.95,w,[-w*.28,w*.28]);
  // 蓝白导视牌面对落客方向，保持游戏现有正门落点到门洞的视线。
  for(const [s,cn,en] of [[smid-10.5,'出发大厅','DEPARTURES'],[smid+11,'航线服务','CRUISE SERVICE'],[62,'邮轮候船厅','WAITING HALL'],[97,'南入口','SOUTH ENTRANCE']]){
    const v=wall(s)-10.7;
    b(s,.07,v,2.36,3.77,.48,deep);b(s,.12,v,2.58,.25,.65,'#aebdc9');
    b(s,3.82,v,2.4,.13,.51,silver);led.box(s,3.66,v-.242,2.34,.073,.056,'#71f2f5');
    sign(s,2.38,v-.25,2.31,1.09,cn,sky,ivory,pi,en);
    sign(s,1.66,v-.25,2.24,.61,'↑  值船办理',deep,ivory,pi);
    sign(s,1.05,v-.25,2.24,.61,'↑  安检通道',deep,ivory,pi);
    sign(s,.43,v-.25,2.24,.61,'←  地铁 2 号线',deep,'#8ce6cb',pi);
    stop(s,v,2.43,.64,3.9);
  }
  // 行李推车含前后万向轮、把手、托架、网篮，错放带伸缩拉杆的旅行箱。
  function cart(x,z,c){
    for(const a of [-1,1]){
      b(x+.315*a,.246,z,.05,.051,.98,silver);
      beam(x+.31*a,.25,z+.33,x+.31*a,1.12,z+.54,.027,silver);
      for(const r of [-.37,.36]){
        const u=x+a*.25,v=z+r;
        t(u,.114,v,.034,.148,silver,6);o(u,.131,v,.058,.105,.108,deep,7);
      }
    }
    for(let i=0;i<8;i++)b(x,.26,z-.42+i*.122,.61,.04,.046,mist);
    b(x,1.1,z+.54,.746,.075,.09,sky);b(x,.76,z+.36,.66,.052,.36,deep);
    for(let i=0;i<9;i++)b(x-.297+i*.074,.79,z+.205,.017,.21,.013,silver);
    b(x,1,z+.205,.628,.021,.015,silver);b(x,.824,z+.519,.61,.172,.036,sky);
    if(c){
      b(x,.313,z-.118,.535,.661,.293,c);
      for(const a of [-.21,-.11,0,.11,.21])b(x+a,.36,z-.27,.021,.563,.021,'#eacead');
      for(const a of [-1,1])b(x+a*.102,.96,z-.07,.021,.274,.026,silver);
      b(x,1.21,z-.07,.245,.05,.058,deep);
      b(x+.11,.801,z-.28,.117,.086,.016,ivory);
    }
  }
  for(const s of [-64,3,34,91]){
    const v=wall(s)-10.38;
    for(let j=0;j<5;j++)cart(s+j*.795,v,['#d27642',null,null,'#207e98',null][j]);
    stop(s+1.59,v,4,1.25,1.2);
  }
  // 两组候车遮阳亭，面向出租车落客道。
  for(const s of [-30,33,58]){
    const v=wall(s)-28;
    st(s,3.14,v,7.5,.24,2.95,silver);st(s,3.35,v,7.64,.076,3.04,deep);
    led.box(s,3.09,v+.79,6.8,.064,.088,'#fff6ce');
    for(let i=0;i<18;i++)b(s-3.48+i*.409,3.045,v,.109,.105,2.93,oak);
    for(const d of [-1,1]){
      t(s+3.33*d,.05,v-.69,.12,3.1,deep,8);
      beam(s+3.33*d,2.16,v-.69,s+3.33*d,3.17,v+.66,.067,deep);
      stop(s+3.33*d,v-.67,.3,.3,3.12);
    }
    q.bench(s,.05,v-.54,5.34);b(s,.67,v-.83,5.34,.346,.075,oak);
    b(s,2.04,v-.62,5.7,.72,.124,deep);
    sign(s,2.08,v-.545,5.6,.64,'出租车   ·   TAXI',deep,warm);
    sign(s,2.08,v-.697,5.6,.64,'出租车   ·   TAXI',deep,warm,pi);
    stop(s,v-.65,5.38,.64,1.08);
  }
  const flagS=smid+37.5,flagT=wall(flagS)-27.63;
  st(flagS,.057,flagT,10,.34,2.17,'#a1acb0');st(flagS,.37,flagT,9.5,.23,1.89,silver);
  stop(flagS,flagT,10,2.17,.61);
  for(let j=-1;j<=1;j++){
    const s=flagS+j*3.65;
    deck.tube(s,.6,flagT,.15,1.17,deep,9);deck.tube(s,1.77,flagT,.067,j?9.8:11.56,silver,9);
    deck.oval(s,j?11.62:13.38,flagT,.145,.17,.145,warm,8);stop(s,flagT,.29,.29,12);
  }
  const clock=harbourFlags(T,root,flagS,flagT);
  deck.flush();q.flush();
  root.add(led.mesh(true));
  // 候车旅客朝向车道；步行旅客沿雨棚边往返，不穿过候车亭或机动车道。
  const crowd=new T.Group();root.add(crowd);
  let walkers;
  function passengers(near){
    crowd.visible=near;if(!near)return;
    if(!walkers){
      const folk=makeFolk(T);
      folk.crowd(crowd,[[-30,1.6,3],[-30,.25,4],[33,-1,4],[58,1.5,3]].map(([s,dx,v])=>({x:s+dx,y:.06,z:wall(s)-28.45,v})),'sit');
      folk.crowd(crowd,[[2,11.19,1.8,8],[6.94,10.77,-1.7,1],[-28.5,11.4,2.53,4],[-27.81,11.92,-.51,1],[31.8,10.41,1.82,4],[73,10.66,.58,8]]
        .map(([x,d,ry,v])=>({x,y:.061,z:wall(x)-d,ry,v})));
      walkers=folk.crowd(crowd,[{x:-37,y:.05,z:wall(-37)-7,v:9},{x:17,y:.05,z:wall(17)-7,v:10}],'walk');
    }
    for(let i=0;i<2;i++){
      const a=clock.value*.14+2*i,u=Math.cos(a),x=(i?22:-40)+9*Math.sin(a);
      walkers.set(i,x,.058,wall(x)-7.48+.78*u,Math.atan2(9*u,-.78*Math.sin(a)),1,Math.sin(clock.value*6.6)*Math.abs(u));
    }
  }
  const frame=dt=>{
    const eye=ctx.camera.position,d=(eye.x-cx)**2+(eye.z-cz)**2+eye.y**2;
    root.visible=d<900**2;
    if(!root.visible)return;
    q.root.visible=d<355**2;
    clock.value+=Math.min(.1,dt||0);
    passengers(d<245**2);
    const a=ctx.U?.uNight?.value??0;
    for(const section of [deck,q])section.root.children[0].material.color.setRGB(1-.69*a,1-.62*a,1-.41*a);
  };
  (ctx.onFrame??=[]).push(frame);frame(0);
  return root;
}

// 经纬方向离散成网格，风压由旗杆到自由边逐渐增强。三面旗使用同一图集、同一批次。
function harbourFlags(T,root,x,z){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=192;
  const c=canvas.getContext('2d'),p=[],uv=[],index=[],clock={value:0};
  function star(x,y,r,a){
    c.beginPath();
    for(let i=0;i<10;i++){
      const t=a+i*Math.PI/5,d=i%2?r*.382:r;
      c.lineTo(x+Math.cos(t)*d,y+Math.sin(t)*d);
    }
    c.closePath();c.fill();
  }
  for(let j=0;j<3;j++){
    c.save();c.translate(j*256,0);c.fillStyle=['#1887ab','#df202b','#134b7a'][j];c.fillRect(0,0,256,192);
    if(j===1){
      c.scale(256/30,192/20);c.fillStyle='#ffdc26';star(5,5,3,-Math.PI/2);
      for(const [u,v]of [[10,2],[12,4],[12,7],[10,9]])star(u,v,1,Math.atan2(5-v,5-u));
    }else{
      c.fillStyle='#fff9de';c.beginPath();c.moveTo(122,24);c.lineTo(122,117);c.lineTo(63,117);c.fill();
      c.fillStyle='#ffbf52';c.beginPath();c.moveTo(132,44);c.lineTo(178,117);c.lineTo(132,117);c.fill();
      c.fillStyle='#d5fcf7';c.beginPath();c.moveTo(53,125);c.lineTo(195,125);c.lineTo(170,145);c.lineTo(78,145);c.fill();
    }
    c.restore();
    const top=j===1?13.11:11.42;
    for(let k=0;k<=6;k++)for(let i=0;i<=16;i++){
      const n=p.length/3,u=i/16,v=k/6;
      p.push(x+(j-1)*3.65-u*2.94,top-v*1.96,z);uv.push((j+.006+.988*u)/3,1-v);
      if(k&&i)index.push(n-18,n-1,n,n-18,n,n-17);
    }
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false});
  mat.userData.noToy=true;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.pierTime=clock;
    shader.vertexShader='uniform float pierTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float edge=fract(uv.x*3.);
      float wave=position.x*2.3+uv.y*1.6+pierTime*3.8;
      transformed.z+=edge*(.26*sin(wave)+.13*sin(wave*1.69)+.32);
      transformed.y+=edge*(.105*cos(wave)-.14);
    `);
  };
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);
  const mesh=new T.Mesh(geo,mat);mesh.name='港口旗组';root.add(mesh);
  return clock;
}

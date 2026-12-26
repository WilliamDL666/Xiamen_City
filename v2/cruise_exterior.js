// 鼓浪屿号外装。沿原船体剖面布置，所有局部坐标随航线一起移动。
// 参考鼓浪屿号的海天蓝白涂装和柚木分层鸭尾。保留可游玩舱室的真实开口。
import {fittings,TAU} from './bay_fittings.js?v=1012';
import {bays} from './liner_studio.js?v=1012';
const white='#fffaf0',ivory='#ddd9cb',navy='#153556',azure='#387db0',steel='#85aabd',ice='#91ecfd',gold='#e9a450',lamp='#ffd58b',orange='#ff7722';
const {sin,cos,PI}=Math;
const aft=[-120,-115,-110,-105,-100,-94,-88,-82,-76,-70],fore=[102,102,101,101,100,99,97,94,90,86];
const width=[14,14,13.9,13.8,13.7,13.6,13.4,13.2,13,12.8];
function openings(k,s){
  if(k===0)return [...bays.lobby,...(s<0?[-9]:[])];
  if(k===2&&s>0)return [19.5];
  if(k===4)return [...bays.dining,0,12,44];
  return [];
}
function windows(q,s){
  const {box:b,lit:L}=q;
  for(let k=0;k<10;k++){
    const x0=aft[k]+5,x1=fore[k]-5,y=14+3*k,z=width[k];
    const cut= openings(k,s);
    const side=(x,h,o,w,t,d,col)=>b(x,y+h,s*(z+o),w,t,d,col);
    const n=Math.round((x1-x0)/3.73),w=(x1-x0)/n;
    const mid=(x0+x1)/2;
    // 全宽腰线、外挑观景阳台和分舱隔板。
    side(mid,.03,.12,x1-x0,.29,.26,white);
    side(mid,2.87,.21,x1-x0,.1,.31,navy);
    const balcony=k>4&&k<9;
    if(balcony){
      side(mid,.09,.48,x1-x0,.21,1.04,white);
      side(mid,.32,.96,x1-x0,.56,.06,azure);
      side(mid,.92,.98,x1-x0,.09,.07,gold);
      L.box(mid,y+.24,s*(z+1.01),x1-x0,.076,.08,lamp);
    }else if(k===3||k===9)L.box(mid,y+2.85,s*(z+.39),x1-x0,.083,.044,k===9?lamp:ice);
    for(let j=0;j<n;j++){
      const x=x0+(j+.5)*w;
      if(cut.some(a=>Math.abs(a-x)<2+w/2))continue;
      if(k===8&&x>89)continue;
      const lit=(j*13+7*k+(j%3)*3)%17<9;
      // 单面舷窗没有背面和侧面，沿用光线下的竖向明暗。
      const pane=(batch,width,bottom,height,off,col,shade=1)=>{
        const x0=x-width*.5,x1=x+width*.5,D=s*(z+off),Y=y+bottom;
        batch.panel([[x0,Y,D],[x1,Y,D],[x1,Y+height,D],[x0,Y+height,D]],col,shade);
      };
      pane(q,w-.04,.38,2.46,.16,white,.85);
      pane(q,w-.5,balcony ? .43 : .69,balcony?2.07:1.67,.235,navy);
      const m=lit?L:q;
      pane(m,w-.74,balcony ? .54 : .8,balcony?1.85:1.45,.269,
        lit?[lamp,'#ffba79','#fff0cb'][(j+k)%3]:[azure,steel,'#225187'][(j+k)%3],.88);
      if(balcony){
        side(x,.32,.277,.08,2.16,.08,white);
        side(x-w*.5,.32,.6,.07,1.83,.87,ivory);
        side(x,.37,.976,.057,.61,.086,ivory);
      }
    }
    if(s===1)for(const u of [-1,1]){
      const x=u===-1?aft[k]:fore[k],w=z-5;
      if(k===8&&u>0)continue;
      for(let j=-3;j<=3;j++){
        const v=.21*w*j;
        b(x+u*.15,y+.85,v,.13,1.4,w*.188,navy);
        if((j+k)%3)L.box(x+u*.22,y+.94,v,.06,1.22,w*.146,lamp);
      }
      if(u===-1&&k!==9) L.box(x-.2,y+2.88,0,.18,.15,w*2,warm(k));
    }
  }
  function warm(k){return k%2?ice:lamp}
}
function lifeboats(q,s){
  const {lit:L,box:b,beam}=q;
  for(let i=0;i<10;i++){
    const x=-58+i*13.2,z=s*15.67;
    // 吊艇龙骨至少高于散步甲板 2.37 米，进出舱门和沿舷行走不穿艇底。
    q.turn(x,16.48,z,[[0,0,navy],[2.9,.05,orange],[4.6,.64,orange],[5.12,1.22,orange],[5.12,1.32,navy],
      [4.93,1.38,white],[4.23,1.72,white],[3.67,2.24,orange],[3.1,2.38,white],[0,2.38,white]],16,.297);
    b(x,16.87,z,8.83,.84,2.19,orange);
    b(x,17.7,z,7.02,1.05,2.69,orange);
    b(x,18.74,z,6.84,.1,2.75,white);
    for(let j=-3;j<=3;j++)b(x+.81*j,17.91,z+s*1.36,.68,.54,.09,navy);
    for(const a of [-1,1]){
      const u=x+a*3.8;
      beam(u,17,s*13.78,u,20.1,s*15.48,.13,white);
      beam(u,20.1,s*15.48,u,20.1,s*16.1,.13,steel);
      beam(u,20.07,s*15.93,u,18.35,z,.051,ink);
      L.box(u,17.34,z+s*1.105,.36,.28,.09,lamp);
    }
  }
}
const ink='#28384d';
function hull(q,s){
  const xs=[-116,-100,-60,0,50,75,95,110,120],ws=[1,1,1,1,1,.96,.85,.65,.45];
  const {lit:L}=q;
  for(let j=0;j<xs.length-1;j++){
    const a=xs[j],b=xs[j+1],n=Math.ceil((b-a)/3.4);
    function at(u,y,offset=.12){
      return [a+u*(b-a),y,s*(16.1*(.96+.04*y/14)*(ws[j]+u*(ws[j+1]-ws[j]))+offset)];
    }
    const panel=(batch,u,v,y,h,c,t)=>batch.panel([at(u,y,t),at(v,y,t),at(v,y+h,t),at(u,y+h,t)],c);
    panel(q,0,1,1.04,2.26,navy,.17);
    panel(L,0,1,3.23,.12,ice,.2);
    panel(q,0,1,3.39,9.93,white,.204);
    panel(L,0,1,13.63,.19,lamp,.23);
    for(let i=0;i<n;i++){
      for(let k=0;k<4;k++){
        const y=4.07+k*2.4,lit=(j*7+k*5+i*11)%15<5;
        panel(q,(i+.2)/n,(i+.82)/n,y,1.12,navy,.255);
        panel(lit?L:q,(i+.25)/n,(i+.77)/n,y+.13,.85,lit?lamp:azure,.291);
      }
    }
  }
  // 船首收尖处随水线后退，封口连续，不用平面窗列硬截到船头。
  const end=(j,h)=>[j===0?120:j===1?125+3*h/14:129.4+3*h/14,h,
      s*([.45,.2,0][j]*16.1*(.96+.04*h/14)+(j===2?0:.22))];
  for(let j=0;j<2;j++){
    for(const [y,h,c]of [[1,3.4,navy],[3.4,13.82,white],[13.82,13.98,gold]])
      q.panel([end(j,y),end(j+1,y),end(j+1,h),end(j,h)],c);
    q.beam(...end(j,13.8),...end(j+1,13.8),.086,gold,6);
  }
  for(let j=0;j<3;j++){
    const x=120.97+1.77*j,z=s*(7.27-.561*(x-120));
    q.beam(x,10.8,z,x,10.8,z+s*.37,.56,navy,12);
  }
  // 船腰两道不同振幅的蓝色海浪，曲线跟着船体收向船首。
  for(let j=0;j<62;j++){
    const pos=(i,f)=>{const x=-115+190*i/62;return [x,6+.043*i+1.75*sin(.167*i+f*.49),s*(16.58-Math.max(0,x-50)*.025)]};
    q.panel([pos(j,0),pos(j+1,0),pos(j+1,1),pos(j,1)],azure);
    q.panel([pos(j,1),pos(j+1,1),pos(j+1,2),pos(j,2)],'#5ce0dc');
  }
  q.box(2,6.42,s*16.62,30,4.28,.12,navy);
  q.sign(2,6.54,s*16.698,29,4,'鼓浪屿号  PIANO LAND',navy,white,s>0?0:PI);
}
function funnel(q){
  const {lit:L,beam}=q;
  q.turn(-49.8,64.58,0,[[6.12,0,ink],[6.1,1.54,ink],[5.93,1.81,white],[5.54,2.08,ink],[0,2.1,ink]],28,.61);
  for(let j=-2;j<=2;j++)q.tube(-50+j*1.76,66.45,0,.68,1.08,ink,10);
  for(const s of [-1,1]){
    const z=4.35*s;
    q.beam(-51,56,3.4*s,-51,56,z,3.87,navy,28);
    q.ring(L,-51,56,z,3.76,3.76,.122,lamp,32);
    q.panel([[-53.89,54.28,z+s*.06],[-50.76,59.19,z+s*.06],[-50.76,54.28,z+s*.06],[-53.89,54.28,z+s*.06]],white);
    L.panel([[-50.48,54.28,z+s*.06],[-50.48,58.48,z+s*.06],[-48.06,54.28,z+s*.06],[-50.48,54.28,z+s*.06]],ice);
    q.oval(-41.12,51.5,s*8.34,2.01,2.12,2.01,white,14);
    q.tube(-41.12,44.08,s*8.34,.53,6.4,ivory,10);
    L.tube(-41.12,49.95,s*8.34,1.1,.23,lamp);
    // 沿驾驶台外挑翼排列的斜窗和航行灯。
    if(s===1){
      q.box(95.88,40.61,0,11.12,.48,33.47,white);
      q.box(95.88,38.06,0,11.19,.66,33.2,white);
      q.box(95.88,38.72,0,10.86,1.92,32.92,navy);
      q.box(90.1,38.05,0,7.61,3.18,24.21,ivory);
      q.box(96,35.95,0,7.83,2.26,19.35,ivory);
      for(const u of [-1,1]){
        q.panel([[93.1,35.3,u*10.13],[93.1,35.3,u*11.02],[93.1,38.15,u*16.23],[93.1,38.15,u*10.13]],ivory);
        for(let i=0;i<5;i++)q.box(91.41+2.21*i,38.62,u*16.52,.143,2.14,.16,ivory);
      }
      for(let i=-6;i<=6;i++)q.box(101.37,38.62,i*2.68,.18,2.14,.18,ivory);
    }
    if(s===1)for(let j=0;j<12;j++)q.box(101.12,38.94,-14.8+2.68*j,.19,1.51,2.42,navy);
    for(let j=0;j<4;j++)q.box(92.1+2.54*j,38.94,s*16.4,2.26,1.53,.26,navy);
    const lampC=s<0?'#61ff91':'#ff5750';
    L.box(100.48,40.91,s*16.72,.63,.75,.43,lampC);q.dot(100.48,41.24,s*16.72,lampC);
  }
  for(const [x,h,r]of [[-51,68,54],[76,60,16]]){
    if(x>0){
      q.tube(x,47,0,.16,13.07,white,8);
      for(let j=0;j<3;j++)beam(x,53+j*2,-4+j,x,53+j*2,4-j,.11,white,7);
      L.oval(x,h,0,.26,.33,.26,lamp);
    }
    for(const side of [-1,1]){
      const dist=x<0&&side>0?77:r, count=Math.floor(dist/1.32),curve=u=>[x+side*u*dist,h-(h-(x<0&&side<0?27:49))*u-2.72*sin(u*PI),0];
      beam(...curve(1),x+side*dist,x<0&&side<0?22:x>0&&side===1?38.4:x<0?47.25:44,0,.108,white,7);
      for(let j=0;j<count;j++){
        const p=curve(j/count),next=curve((j+1)/count);
        beam(...p,...next,.04,ink,4);
        L.oval(...p,.116,.127,.116,warmColour(j),5);
        if(j%2===0)q.dot(...p,lamp);
        if(j%3===0)q.panel([p,next,[p[0]+side*.52,p[1]-.94,0],p],[azure,orange,white][j%5%3]);
      }
    }
  }
  function warmColour(j){return j%2?lamp:ice}
}
function lido(q){
  const {box:b,lit:L,dot,beam}=q;
  for(const s of [-1,1]){
    b(-2,44.55,s*6.28,19.54,.07,.27,navy);
    L.box(-2,44.58,s*6.14,19.38,.064,.102,ice);
    for(let j=-2;j<=2;j++)dot(-2+4.14*j,44.69,s*6.14,ice);
    for(const x of [-15.9,-4.8,6.55]){
      b(x,47.11,s*7.57,4.56,.31,.17,navy);
      L.box(x,47.12,s*7.46,4.54,.083,.054,lamp);
      for(let j=-2;j<=2;j++){
        const u=x+j*.87;
        L.tube(u,46.89,s*7.73,.097,.27,lamp,7);
        dot(u,46.92,s*7.73,lamp);
      }
    }
    // 甲板护舷的灯绳，线缆垂度跟着吊点走。
    for(let i=-5;i<=6;i++){
      const x=i*10,z=12.43*s;
      q.tube(x,44.07,z,.074,4.06,navy,7);
      L.oval(x,48.2,z,.14,.26,.14,lamp);
      if(i===6)break;
      const p=j=>[x+j,48.15-.68*sin(j*PI/10),z];
      for(let j=0;j<10;j++){
        beam(...p(j),...p(j+1),.026,steel,4);
        L.oval(...p(j),.093,.131,.093,j%3?lamp:ice,5);
        if(!(j%2))dot(...p(j),lamp);
      }
    }
  }
  // 梯架与防滑踏板末端弯回水面，救生圈固定在护栏上。
  for(const s of [-1,1]){
    let last=[-12.6,45.32,.5*s];
    for(let i=1;i<=8;i++){
      const p=[-12.3-.3*cos(PI*i/8),45.32+.29*sin(PI*i/8),.5*s];
      beam(...last,...p,.058,white,7);last=p;
    }
    beam(...last,-12,44.49,.5*s,.058,white,7);
    for(const x of [-10,3,16]){
      const z=s*12.08;
      q.tube(x,44.04,z,.36,.63,white,10);
      q.tube(x,44.64,z,.38,.08,gold,10);
      for(let j=0;j<11;j++){
        const a=TAU*j/11;
        beam(x,44.67,z,x+.48*cos(a),45.31+.24*sin(3*a),z+.48*sin(a),.111,j%2?'#7ccc76':'#49aa86',5);
      }
      q.ring(q,x+1,44.78,z,.4,.4,.1,'#f55a27',20);
      for(const dx of [-.4,.4])b(x+1+dx,44.71,z,.195,.147,.222,white);
    }

  }
  // 池畔吧台与自助餐棚。
  for(const [x,w,d,label]of [[26,9.66,10.14,'海风酒吧'],[40,13.15,19.14,'丽都餐厅']]){
    b(x,46.86,0,w,.53,d,navy);
    b(x,47.39,0,w*.98,.08,d*.98,white);
    for(const s of [-1,1]){
      L.box(x,46.87,s*d*.5,w,.082,.064,lamp);
      L.box(x+s*w*.5,46.87,0,.074,.082,d,lamp);
      q.sign(x+s*(w*.5+.04),46.96,0,4.09,.4,label,navy,white,PI/2*s);
      for(let i=-3;i<=3;i++){
        const z=i*d*.128;
        q.tube(x+s*(w*.5-.24),46.49,z,.046,.37,gold,6);
        L.oval(x+s*(w*.5-.24),46.49,z,.18,.16,.18,lamp);
      }
    }
  }
}
export function trimShip(ctx,model){
  const shell=fittings(ctx,model,'鼓浪屿号 · 海天蓝白外装');
  const tender=model.getObjectByName('ship_boat');
  if(tender)tender.visible=false;
  for(const s of [-1,1]){
    hull(shell,s);windows(shell,s);lifeboats(shell,s);
  }
  funnel(shell);const {bulbs}=shell.done(.66,1.98);
  // 日间沿天海反色，夜里才显现暖窗。单批窗户无需逐层亮灯。
  bulbs.material.onBeforeCompile=shader=>{
    shader.uniforms.skyMix=ctx.U.uNight;
    shader.vertexShader='uniform float skyMix;\n'+shader.vertexShader.replace('#include <color_vertex>',
      '#include <color_vertex>\nif(position.y<43.86){float u=fract(position.x*.14+position.y*.21); vColor.rgb=mix(vec3(.018,.118,.253)+vec3(.07,.194,.26)*u,vColor.rgb,skyMix);}');
  };
  const deck=fittings(ctx,model,'丽都甲板 · 星光酒吧');
  lido(deck);deck.done(.93,1.04);
  ctx.onFrame.push(()=>{
    const d=model.position.distanceToSquared(ctx.camera.position);
    shell.root.visible=d<1450**2;
    if(tender)tender.visible=!shell.root.visible;
    deck.root.visible=d<295**2;
  });
}

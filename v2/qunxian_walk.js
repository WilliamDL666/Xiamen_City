// 实景 13、14、16。群贤楼沿用测绘基座、屋顶、廊桥和花坛位置，南侧校道取地块铺装边线中点。
// 校史参考 https://news.xmu.edu.cn/info/1811/481711.htm
import {masonry} from './coast_batch.js?v=1012';
import {palm} from './native_grove.js?v=1012';
import {prints} from './local_prints.js?v=1012';
import {palmDrive,driveLine} from './xmu_grounds.js?v=1012';
const pi=Math.PI,C=Math.cos,S=Math.sin;
const cream='#f7e8cc',sand='#d7bea0',stone='#c7b196',ivory='#fff0d1',wine='#69312b',rail='#803529',tile='#387269',bronze='#817762';
export function finishQunxian(ctx,bld){
  if(!palmDrive||!bld.qx_center)return;
  const T=ctx.THREE,base=bld.qx_center,root=new T.Group();
  root.name='厦大 · 群贤南院';root.position.copy(base.root.position);root.rotation.copy(base.root.rotation);
  ctx.scene.add(root);
  const q=masonry(ctx,root,'花岗石拱券与海棠窗'),a=prints(root,2,5);
  const {box:b,beam,face,orb,pole}=q;
  // 整栋旧红漆的高饱和度会盖过石材。克隆再调，避免把其他嘉庚楼的砖也改色。
  for(const group of [bld.qx_center,bld.qx_east,bld.qx_west])group?.root.traverse(o=>{
    const m=o.material;
    if(!m?.color)return;
    if(m.name==='jg_bronze'){o.material=m.clone();o.material.color.set('#817762');o.material.emissive.set('#302c25');}
    const c={jg_red:'#793329',jg_brick:'#b36a56',jg_granite:'#f5e3c8',jg_stone:'#ffedcf',jg_void:'#423634',jg_hedge:'#476a2f',jg_flower:'#983536'}[m.name];
    if(c){o.material=m.clone();o.material.color.set(c);}
  });
  function grid(x,y,z,w,h,dark){
    b(x,y,z,w,h,.062,dark?'#88403a':'#71615a',dark?.134:'#ae7846');
    for(const s of [-1,1]){
      b(x+s*(w/2-.049),y,z+.046,.105,h,.087,wine,.19);
      b(x,y+s*(h/2-.046),z+.046,w,.101,.094,rail,.19);
    }
    for(const yy of [.18,.298])b(x,y+yy*h,z+.084,w,.042,.055,rail,.134);
    for(let j=-1;j<=1;j++)b(x+j*w*.247,y,z+.061,.047,h,.067,wine,.11);
    if(dark)for(let i=0;i<4;i++)b(x,y-h*.39+i*h*.139,z+.08,w,.033,.04,wine,.21);
  }
  function arch(x,y,z,r,high,k,large=false){
    const h=high-r,cy=h+y;
    // 两圈石拱、铜色扇窗和深色洞口分开，转角可读出墙厚。
    b(x,y+h*.5,z+.042,r*1.998,h,.037,'#54453d','#77522b');
    for(let j=0;j<11;j++){
      const t=j*pi/11,w=t+pi/11;
      const p=(u,d,l)=>[x+d*C(u),cy+d*S(u),z+l];
      face([[x,cy,z+.067],p(t,r,.067),p(w,r,.067)],'#554239','#885029');
      face([p(t,r-.041,.228),p(w,r-.041,.228),p(w,r+.16,.228),p(t,r+.16,.228)],j%2?sand:cream,.225);
      face([p(t,r-.041,.228),p(t,r-.041,.086),p(w,r-.041,.086),p(w,r-.041,.228)],stone,.17);
      if(j%2===1)beam([x,cy,z+.12],p(t,r-.06,.111),.038,wine,.16);
    }
    for(const d of [-1,1]){
      b(x+(r+.059)*d,y+h*.5,z+.154,.196,h,.211,cream,.227);
      b(x+(r+.059)*d,cy,z+.173,.316,.147,.322,ivory,.19);
      b(x+(r+.059)*d,y+.15,z+.15,.33,.39,.352,stone,.18);
    }
    b(x,cy,z+.122,r*2,.085,.111,rail,.235);
    b(x,y+high,z+.231,.27,.379,.19,cream,.31);
    if(large){
      grid(x,y+h*.5,z+.101,r*1.63,h-.044,false);
      for(const u of [-.13,.13])b(x+u,y+.96,z+.216,.025,.42,.049,'#d5a064',.62);
    }else{
      grid(x,y+h*.43,z+.091,r*1.58,h*.93,(k&3)===0);
      b(x,cy-.112,z+.147,.386,.139,.14,'#ffe5ad',.89);
    }
  }
  for(const [l,r,z,n] of [[-39.3,-11.5,12.6,8],[11.3,37.2,12.6,7],[-107.6,-53.6,15.5,15],[54.5,107.7,14.5,15]]){
    const width=(r-l)/n;
    for(let i=0;i<n;i++){
      if(Math.abs(l)>43&&(i<3||i>n-4))continue;
      for(const y of [.95,5.15])arch(l+(i+.5)*width,y,z,1.2,3.4,i);
      b(l+i*width,5.17,z+.24,.223,8.14,.15,sand,.163);
    }
    for(const y of [4.91,9.14])b((l+r)/2,y,z+.203,r-l,.17,.46,cream,.19);
  }
  for(const u of [-4.5,-.1,4.3])arch(u,.95,16.5,1.5,3.7,1,true);
  for(let j=0;j<5;j++){
    const x=-9.22+j*4.56;
    if(!j||j===4)grid(x,2.897,16.743,1.58,2.42,true);
    grid(x,7.065,16.776,1.745,2.59,true);
    for(const d of [-1,1])b(x+d*.872,7.055,16.934,.123,2.665,.13,cream,.247);
    b(x,5.72,16.949,2.044,.16,.34,stone,.21);
    b(x,8.473,16.99,2.03,.147,.363,cream,.265);
    const X=-6.9+j*3.4;
    grid(X,12.465,13.861,2.94,2.66,true);
    b(X,13.986,13.992,3.45,.237,.201,rail,.162);
  }
  for(let j=0;j<6;j++){
    const x=-11.13+4.411*j;
    b(x,5.16,16.771,.7,8.19,.436,sand,.23);
    b(x,5.27,17.004,.403,7.76,.191,cream,.246);
    for(const [y,w,h] of [[1.23,.807,.68],[4.88,.826,.329],[8.595,.799,.233],[8.887,1.021,.261]])b(x,y,17.003,w,h,.33,cream,.26);
  }
  for(const y of [5.045,8.96,9.119])b(-.1,y,16.931,23.47,.144,.54,cream,.245);
  for(let i=-17;i<=17;i++)b(i*.648-.1,8.806,17.083,.209,.258,.284,ivory,.317);
  for(let j=-1;j<=1;j++)for(const d of [-1,1]){
    const x=d*(7.825+.021*j);
    if(j<0)pole(x,7.18,17.041,.518,.059,cream,.231,24,.518,pi/2);
    if(!j)pole(x,7.18,17.082,.413,.063,wine,.181,24,.413,pi/2);
    if(j>0){
      pole(x,7.18,17.115,.29,.081,'#395063','#efa356',22,.29,pi/2);
      for(let y=-.16;y<.2;y+=.16)b(x,7.18+y,17.171,.46,.034,.052,wine,.183);
    }
  }
  // 青瓦檐和连排石挑檐。主楼窗扇和门洞有不同深浅，日间也读得出木作。
  for(const u of [-4.51,-.10,4.31]){
    pole(u,4.005,16.975,.043,.534,wine,.28,7);
    orb(u,3.68,16.975,.193,.237,.175,'#f6c783',.91,1);
  }
  // 廊下牌匾、花砖和重檐下的吊灯。
  for(const [x,z,title] of [[-.1,17.82,'群 贤 楼'],[-25.4,13.06,'同 安 楼'],[24.25,13.06,'集 美 楼'],[-80.71,15.99,'囊 萤 楼'],[81.15,14.99,'映 雪 楼']]){
    b(x,4.94,z,3.38,.76,.139,wine,.246);
    a.plaque(x,4.94,z+.086,3.261,.665,title,'','#713627','#ffe1a0',0);
  }
  for(const [u,y,z,width] of [[-.1,9.225,18.26,26.28],[-.1,15.067,15.34,20.64]]){
    for(let j=0;j<2;j++)b(u,y+j*.073,z+j*.033,width,.085,.113,j?cream:tile,.253);
    for(let i=-25;i<=25;i++)beam([u+i*width/51,y+.065,z+.044],[u+i*width/51,y+.537,z-2.22],.053,i%2?'#407c6d':'#669381',.198);
  }
  for(const d of [-1,1])for(const e of [0,1]){
    const y=9.275+e*5.85,x=d*(e?10.33:13.12)-.1,z=e?15.34:18.24;
    for(let k=1;k<=8;k++){
      const p=t=>[x-d*(2.95-3.04*t),y+.667*t*t,z+.029];
      beam(p((k-1)/8),p(k/8),.107,cream,.49);
    }
  }
  q.finish({shadow:false});a.finish();
  const detail=new T.Group();root.add(detail);
  garden(ctx,detail);
  avenue(ctx);
  (ctx.onFrame??=[]).push(()=>{
    const p=ctx.camera.position,d=(p.x-root.position.x)**2+(p.z-root.position.z)**2+p.y**2;
    root.visible=d<730**2;detail.visible=d<242**2;
  });
}

function garden(ctx,parent){
  const q=masonry(ctx,parent,'群贤楼 · 石座和环形花坛'),{box:b,pole,orb,beam}=q;
  const a=prints(parent,1,2);
  for(const s of [-1,1]){
    palm(q,s*8.98,-.31,21.82,6.73,s*2.7);
    pole(s*8.98,.086,21.82,1.29,.38,stone,.19,20);
    for(let i=0;i<18;i++)orb(s*8.98+C(i*.35),.54,21.82+S(i*.35),.48,.427,.436,i%2?'#527c38':'#669643',.19);
  }
  // 历史铜像沿用原静态模型。增加铜色衣褶、持书姿势、花岗岩勒脚及刻字。
  b(0,2.731,35,2.455,3.48,2.46,'#877464',.205);
  b(0,1.26,35,2.95,.302,2.95,'#a48f79',.227);
  b(0,4.566,35,2.833,.338,2.832,'#76645a',.197);
  a.plaque(0,3.142,36.238,1.874,.634,'陈 嘉 庚','1874 — 1961','#897667','#f2cc83',0);
  a.plaque(0,2.106,36.238,1.55,.476,'厦门大学校主','','#897667','#edca8e',0);
  for(const s of [-1,1]){
    b(.267*s,4.831,35.117,.419,.192,.722,bronze,.26);
    pole(.293*s,5.397,35,.262,1.231,bronze,.19,8,.339);
    orb(.474*s,6.948,35,.249,.262,.299,bronze,.224);
    beam([.562*s,6.912,35.021],[.679*s,6.276,35.214],.343,bronze,.192);
    beam([.507*s,7.034,35.129],[.189*s,7.311,35.22],.265,bronze,.173);
    beam([.284*s,7.191,35.292],[.043*s,6.683,35.536],.116,'#71634e',.203);
  }
  beam([-.694,6.324,35.26],[-.528,5.934,35.56],.235,bronze,.194);
  orb(-.554,5.932,35.596,.138,.146,.166,bronze,.23);
  pole(-.554,5.297,35.666,.038,1.192,'#625541',.251,8);
  beam([.662,6.274,35.283],[.458,6.617,35.574],.224,bronze,.217);
  b(.377,6.822,35.53,.621,.779,.134,'#77654a',.195,0,-.093,.155);
  orb(.443,6.67,35.617,.177,.128,.11,bronze,.246);
  orb(0,7.706,35.038,.286,.379,.276,bronze,.236,1);
  for(let j=0;j<8;j++){
    const angle=j*pi/4;
    pole(5.8*C(angle),1.04,35+5.8*S(angle),.206,.057,'#95703d',.41,10);
  }
  let seed=802;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let j=0;j<138;j++){
    const t=j*2*pi/138,r=7.003+rnd()*.27;
    orb(r*C(t),.916+.078*rnd(),35+r*S(t),.61,.351,.541,['#587c32','#789535','#40672e'][j%3],.138);
  }
  for(let i=0;i<355;i++){
    const a=i*2.399949,l=Math.sqrt((i+.4)/355*33.75+7.69);
    orb(l*C(a),.97+rnd()*.098,35+l*S(a),.457,.27,.434,['#b51d4f','#a53142','#d94974','#e96069','#ac1238'][i%5],.217);
    if(i%2)orb((l+.18)*C(a),1.23,(l+.271)*S(a)+35,.151,.109,.128,i%7?'#ff7399':'#ffaf77',.244);
  }
  const flowers=q.finish();
  const shader=flowers.material, prev=shader.onBeforeCompile;
  shader.customProgramCacheKey=()=> 'qx-tinted-v1';
  shader.onBeforeCompile=function(s,r){
    prev.call(this,s,r);
    s.fragmentShader=s.fragmentShader.replace('outgoingLight=outgoingLight*.89','outgoingLight=outgoingLight*.92+diffuseColor.rgb*.265');
  };
  a.finish();
}
function avenue(ctx){
  const g=new ctx.THREE.Group();ctx.scene.add(g);g.name='群贤南路 · 大王椰子校道';
  const q=masonry(ctx,g,'沿道路中心线铺色花岗岩板'),{face,beam}=q;
  // 分两段取原路中心和微弯。相邻切片共享横断面，坡上没有平板悬空。
  const x0=-64,x1=120,rows=262,dx=(x1-x0)/rows;
  const P=(i,d,h=0)=>{
    const a=x0+i*dx,x=a-.4472*d,z=driveLine(a)+.8944*d;
    return [x,ctx.ground(x,z)+.118+h,z];
  };
  for(let i=0;i<rows;i++){
    const paving=(u,v,c,h=0,shrink=0)=>face([P(i,u,h),P(i,v,h),P(i+1-shrink,v,h),P(i+1-shrink,u,h)],c,.136);
    // 石缝直接露出下层路面。整幅底色板在横坡两端高差大时会穿过铺面。
    for(let j=-5;j<5;j++)paving(.674*j+.011,.674*(j+1)-.009,['#cec2ab','#bfb9a7','#d2c6b4','#d8ccba','#bbafa0','#cec6b8','#c7beb0'][(j*11+i*29+i*j*j+417)%7],0,.024);
    if(i%9<5&&i>6&&i<rows-7&&Math.abs(x0+i*dx-23.09)>7.7)paving(-.039,.039,'#eeca58',.018);
    if(i%58===41||i%58===42)paving(-3.201,3.201,'#eee8d9',.014);
    for(const sd of [-1,1]){
      paving(3.42*sd,6.478*sd,'#789c49',-.028);
      paving(3.33*sd,3.484*sd,'#d6bd83',.021);
      if(i%2===0)beam(P(i,3.505*sd),P(i+2,3.505*sd),.106,'#ad9b80',.11);
    }
  }
  const trunks=[];
  for(const sd of [-1,1]){
    for(let i=3,k=0;i<rows-3;i+=11,k++){
      const [x,y,z]=P(i,5.16*sd,-.21);
      if(Math.hypot(x-29.37,z-431.5)<11.36||Math.abs(x-22)<5.35||ctx.blockedB?.(x,z,y))continue;
      palm(q,x,y,z,10.76+1.3*S(i*8.733+sd*.1),i*3.131+sd*.44,k%3===2);
      trunks.push([x,z]);
      for(let j=0;j<5;j++)q.orb(x+.53*C(j*1.26),y+.195,z+.53*S(j*1.26),.416,.234,.432,j%2?'#688634':'#819f42',.12);
    }
  }
  const mesh=q.finish({receive:true});
  const inside=(x,z)=>x>-66&&x<122&&Math.abs(z-driveLine(x))<3.89;
  ctx.surfaces.push((x,z)=>inside(x,z)?ctx.ground(x,z)+.115:null);
  ctx.blockers.push((x,z,h)=>x>-70&&x<126&&z>385&&z<498&&h<9&&trunks.some(([a,b])=>(a-x)**2+(b-z)**2<.29**2));
  (ctx.onFrame??=[]).push(()=>{const p=ctx.camera.position;mesh.visible=p.y<309&&(p.x-28)**2+(p.z-443)**2<519**2;});
}

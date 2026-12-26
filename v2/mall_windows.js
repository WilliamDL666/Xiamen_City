// 门厅、橱窗与中庭共用店铺局部坐标。沿门面为 x，进店为 z，中央步行带保持开放。
// 门位和柜台取自游戏原有商铺。SM 以蓝橙、木格和花瓣形吊饰区分两期，万象城用香槟金。
import {kitchen} from './retail_food.js?v=1012';
import {catalogOn} from './mall_catalog.js?v=1012';

const gold='#d9ac6a',ivory='#fff4d8',walnut='#794834',blue='#203c56',light='#fff5b9';
const dishes=new Set(['food','burger','tea','nw','hotpot','noodle','cafe','drink','cake','bbq','seafood','hotpot2']);
const locations={
  sm1:{x:0,z:43,half:7.7,ceil:6.5,first:.05,accent:'#db743f',core:[0,8],rise:13},
  sm2:{x:0,z:41,half:6.8,ceil:6.7,first:.05,accent:'#257499',core:[0,0],rise:19.1},
  mixc:{x:22,z:57.4,half:6.2,ceil:4.5,first:.7,accent:'#987552',core:[-15,-4],rise:25}
};
function flowers(k,x,y,z,r){
  k.turn(x,y,z,[[r*.72,0,walnut],[r*.85,r*.13,gold],[r,r*1.2,ivory],[r,r*1.29,gold],[0,r*1.3,walnut]],10);
  for(let i=0;i<11;i++){
    const a=i*2.4,dx=Math.cos(a)*r,dz=Math.sin(a)*r,h=r*(2.4+.5*Math.sin(i*6.8));
    k.turn(x,y+r,z,[[0,0,'#42643c'],[.43*r,h*.52,i%2?'#7ea556':'#357765',1,.53*dx,.55*dz],[0,h,'#c3dc71',1,dx,dz]],5,.7);
    if(i%2)k.oval(x+dx*.79,y+r+h*.85,z+dz*.78,r*.35,r*.34,r*.36,i%3?'#dc4781':'#ff927a');
  }
}
function lamp(k,x,y,z,h,r,tone){
  k.tube(x,y+r,z,.016,h-r,tone,6);
  k.turn(x,y,z,[[0,0,light],[r,.03,ivory],[r,r*.8,tone],[r*.43,r*1.22,gold],[0,r*1.3,gold]],12);
}
// 交叠的立领、带袖口的衣袖、衣襟和口袋。
function apparel(k,x,y,z,color,i){
  const hem=i%3===0?.32:.24;
  k.turn(x,y,z,[[hem,.02,color,.7],[hem,.045,color],[.21,.38,color],[.244,.64,color],[.087,.715,ivory],[.085,.74,color],[0,.735,walnut]],12,.48);
  for(const s of [-1,1]){
    k.turn(x,y,z,[[.06,.24,ivory,1,s*.317],[.069,.27,color,1,s*.317],[.095,.61,color,1,s*.206],[0,.665,color,1,s*.18]],8);
    k.panel([[x+.09*s,y+.72,z-.04],[x+.15*s,y+.65,z-.106],[x+.07*s,y+.54,z-.115],[x,y+.618,z-.124]],ivory);
  }
  k.box(x,y+.05,z-.119,.01,.56,.01,ivory);
  for(let n=0;n<5;n++)k.tube(x+.017,y+.15+.096*n,z-.127,.011,.015,gold,6);
  k.box(x+.119,y+.377,z-.103,.106,.095,.017,color);
  k.box(x+.119,y+.472,z-.103,.108,.011,.019,ivory);
}
function stock(k,kind,x,y,z,i){
  const tone=['#cf664d','#49918c','#eea84b','#8da1cd'][i%4];
  if(dishes.has(kind)){
    if(['cafe','drink','cake'].includes(kind)){if(i===0)k.latte(x,y,z);else k.pastry(x,y,z,i===1);}
    else if(kind==='burger')k.burger(x,y,z);
    else if(kind==='seafood')k.seafood(x,y,z);
    else if(kind==='noodle'||i===1)k.noodles(x,y,z);
    else k.dim(x,y,z);
  }else if(kind==='digital'){
    const w=i===1?.49:.23,h=i===1?.296:.389;
    k.box(x,y,z,w*.8,.035,.26,'#92a3b5');k.box(x,y,z,.108,.22,.08,blue);
    k.box(x,y+.1,z,w,h,.044,blue);k.box(x,y+.115,z-.025,w-.022,h-.04,.008,tone);
    for(let j=0;j<6;j++)k.box(x+w*((j%3)-1)*.24,y+.138+Math.floor(j/3)*.064,z-.031,.043,.04,.006,j%2?ivory:'#405074');
    k.box(x,y+h+.075,z-.034,.072,.009,.007,blue);
  }else if(kind==='beauty'){
    for(let j=-1;j<=1;j++){
      const h=.18+.07*((j+4+i)%3);
      k.turn(x+j*.163,y,z,[[.064,0,walnut],[.067,.022,gold],[.071,h,tone],[.046,h+.029,ivory],[.046,h+.08,gold],[0,h+.08,ivory]],10);
      k.box(x+j*.163,y+h*.3,z-.069,.086,.085,.008,ivory);
      k.box(x+j*.163,y+h*.3+.041,z-.076,.053,.014,.009,gold);
    }
  }else if(kind==='jewelry'||kind==='jewel'){
    k.turn(x,y,z,[[.13,0,blue],[.165,.232,blue],[.062,.32,'#495462'],[.065,.38,blue],[0,.38,blue]],12,.63);
    for(let j=-8;j<=8;j++)k.oval(x+.016*j,y+.135+.00194*j*j,z-.099*(1-j*j/128),.013,.012,.013,gold,6);
    k.oval(x,y+.105,z-.1,.041,.054,.019,i%2?'#9deada':ivory);
  }else if(kind==='book'){
    for(let j=-3;j<=3;j++){
      const h=.25+.04*((j+i+6)%4);
      k.box(x+j*.059,y,z,.055,h,.21,[tone,blue,ivory,walnut][(j+4)%4]);
      for(let r=0;r<2;r++)k.box(x+j*.059,y+h-.036-r*.03,z-.108,.046,.01,.007,gold);
    }
  }else if(kind==='toy'||kind==='kids'){
    k.oval(x,y+.126,z,.129,.147,.128,tone);k.oval(x,y+.336,z,.168,.154,.146,tone,11);
    for(const s of [-1,1]){
      k.oval(x+.121*s,y+.45,z,.064,.076,.064,tone);
      k.oval(x+.057*s,y+.349,z-.135,.019,.026,.019,blue);
      k.oval(x+.117*s,y+.066,z-.082,.065,.066,.093,ivory);
    }
    k.oval(x,y+.292,z-.139,.075,.054,.045,ivory);k.oval(x,y+.32,z-.186,.03,.023,.019,walnut);
  }else if(kind==='market'){
    k.box(x,y,z,.46,.11,.326,walnut);
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)k.oval(x+.13*a,y+.123,z+.103*b,.062,.079,.059,['#ed6748','#a8be37','#f3ac38'][i]);
  }else if(/^sport/.test(kind)){
    k.oval(x,y+.194,z,.187,.194,.187,tone,14);k.tube(x,y+.187,z,.19,.013,ivory,14);
  }else flowers(k,x,y,z,.138);
}
function windowBay(k,s,tone){
  const hw=Math.min(s.u1,-s.u0),kind=s.shop.kind,D=s.v1;
  if(hw<2.25||D<2.5)return;
  const wide=hw>3.7;
  const clothing=kind==='cloth'||kind==='kidswear';
  for(const sign of [-1,1]){
    const mid=sign*(hw-(wide?1.46:.76)),width=wide?2.16:.96;
    const wood=dishes.has(kind)?walnut:kind==='digital'?blue:tone;
    k.box(mid,.021,.71,width,.09,.87,wood);
    k.box(mid,.112,.71,width-.06,.36,.81,ivory);
    k.box(mid,.474,.71,width,.044,.88,gold);
    for(let j=-1;j<=1;j+=2)k.box(mid+j*(width/2-.036),.517,.895,.048,2.35,.048,gold);
    k.box(mid,2.84,.895,width,.085,.093,wood);
    k.box(mid,2.828,.845,width-.16,.024,.063,light);
    if(clothing){
      k.box(mid,2.077,.683,width,.039,.044,wood);
      const colors=sign<0?['#bb5644','#e3bc9b','#395876']:['#36848b','#d38f45','#975651'];
      for(let i=0;i<(wide?3:1);i++){
        const x=mid+(wide?i-1:0)*.687;
        apparel(k,x,1.208,.683,colors[i],i);k.tube(x,1.93,.683,.013,.165,gold,6);
        for(let j=0;j<4;j++)k.box(x,.522+j*.059,.69,.39,.055,.34,colors[(j+i)%3]);
      }
    }else{
      for(let j=0;j<2;j++){
        k.box(mid,.518+j*.68,.71,width-.1,.075,.51,wood);
        for(let i=0;i<(wide?3:1);i++)stock(k,kind,mid+(wide?i-1:0)*.649,.593+j*.68,.678,(i+j)%3);
      }
      if(dishes.has(kind))lamp(k,mid,2.12,.746, .735,.205,'#a73922');
      else for(const side of [-1,1])lamp(k,mid+side*width*.244,2.27,.788,.585,.115,gold);
    }
  }
  if(D>7){
    const skin=dishes.has(kind)?walnut:kind==='digital'?blue:'#a87852';
    for(const side of [-1,1]){
      const x=side*hw*.66;
      for(let i=-8;i<=8;i++)k.box(x+i*hw*.028,1.95,D-.15,hw*.021,1.95,.1,skin);
      k.box(x,3.88,D-.19,.52*hw,.054,.1,gold);
      k.box(x,1.94,D-.19,.52*hw,.04,.1,light);
    }
    for(let i=-2;i<=2;i++)lamp(k,i*hw*.33,2.94+.14*(i%2),D-1.72,1.68-.14*(i%2),.21,skin);
  }
}

function gate(k,o){
  const {x,z,half,ceil,first,accent}=locations[o.id],sm=o.id!=='mixc';
  const wall=sm?blue:walnut;
  for(const sign of [-1,1]){
    const xx=x+sign*(half-1.36);
    for(let j=-5;j<6;j++)k.box(xx+.195*j,first,z,.118,ceil-first,.19,j%3===0?gold:wall);
    k.box(xx,first+.44,z+.104,2.23,.09,.062,light);
    k.box(xx,ceil-.61,z+.104,2.23,.09,.062,light);
    k.box(xx,first+1.17,z+.118,1.78,2.15,.091,accent);
    for(let i=0;i<16;i++){
      const v=Math.sin(i*.58)*.31+.61;
      k.box(xx+.099*(i-7.5),first+1.37,z+.173,.067,v,.024,i%4===0?gold:ivory);
    }
    const rx=x+sign*(half-2.51);
    k.box(rx,first,z,.125,ceil-first,.27,wall);
    k.box(rx,first+.07,z+.14,.042,ceil-first-.16,.036,light);
    for(const t of [0,4.5,8.5])flowers(k,xx,first,z-.94-t,.552);
    for(let j=0;j<3;j++){
      const tx=x+sign*(half-3.08);
      lamp(k,tx,3.11+.17*j,z-1.8-j*3,ceil-3.11-.17*j,.292,accent);
    }
  }
  k.box(x,ceil-.39,z,half*2,.42,.335,wall);
  k.box(x,ceil-.425,z+.152,half*2,.061,.09,light);
}
function atrium(k,id){
  const {core:[cx,cz],rise,accent}=locations[id],count=id==='sm1'?10:18;
  for(let i=0;i<count;i++){
    const a=i*Math.PI*2/count,r=id==='sm1'?2.8:id==='sm2'?6.3:5.2;
    const x=cx+r*Math.cos(a),z=cz+r*Math.sin(a),h=rise*(.53+.131*Math.cos(3*a));
    k.tube(x,h,z,.016,rise-h,gold,5);
    const c=i%3===0?accent:i%3===1?gold:ivory;
    k.turn(x,h,z,[[0,-.89,c],[.235,-.36,c],[.319,.15,c],[.181,.49,light],[0,.92,light]],8,.71);
    k.tube(x,h-.947,z,.09,.138,gold,8);
  }
}
export function finishWindows(ctx,o){
  const a=locations[o.id];
  if(!catalogOn||!a||!o.host)return;
  const items=[],T=ctx.THREE;
  function mount(m,key,x,y,z,X,Z,U,V,range,dy){
    m.name='商场精陈 · '+key;
    m.matrixAutoUpdate=false;
    m.matrix.set(X-x,0,U-x,x, 0,1,0,y, Z-z,0,V-z,z, 0,0,0,1);
    m.visible=false;
    items.push({m,x,y,z,r2:range*range,dy});
    o.host.add(m);
  }
  const common=kitchen(T);
  gate(common,o);atrium(common,o.id);
  const [x,z]=o.toW(0,0);
  mount(common.mesh(true),o.id,x,o.Y0,z,...o.toW(1,0),...o.toW(0,1),132,39);
  // 同类别、同尺寸店铺共用几何和材质，每个门面只保留自己的世界矩阵。
  const seen=new Set(),stockrooms=new Map();
  for(const s of o.spots){
    if(!s.F||s.v0!==-1.2||seen.has(s.shop.id))continue;
    seen.add(s.shop.id);
    const {ox,oz,tx,tz,nx,nz}=s.F,[X,Z]=o.toW(ox,oz);
    const half=Math.min(s.u1,-s.u0);
    if(half<2.25||s.v1<2.5)continue;
    const key=[s.shop.kind,half,s.v1].join('/');
    let m=stockrooms.get(key);
    if(m)m=m.clone();
    else{
      const k=kitchen(T);
      windowBay(k,s,a.accent);
      m=k.mesh(true);
      stockrooms.set(key,m);
    }
    mount(m,s.shop.id,X,o.Y0+s.y,Z,...o.toW(ox+tx,oz+tz),...o.toW(ox+nx,oz+nz),32,4.3);
  }
  let next=0;
  ctx.onFrame.push(dt=>{
    next-=dt||.016;
    if(next>0||!o.host.visible)return;
    next=.18;
    const p=ctx.camera.position;
    for(const it of items)it.m.visible=Math.abs(p.y-it.y)<it.dy&&(it.x-p.x)**2+(it.z-p.z)**2<it.r2;
  });
}

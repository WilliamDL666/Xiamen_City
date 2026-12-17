import {avenue,portal} from './park_avenue.js?v=973';
import {fairOpen,streetFood,shadeLine} from './park_fair.js?v=973';
import {attraction} from './park_rides.js?v=973';
import {spire,pagoda} from './park.js?v=973';
import {fitout} from './arcade_kit.js?v=973';
import {groundsPlan,landscape,highStreet,installBanks} from './park_garden.js?v=973';
const pi=Math.PI,TAU=pi*2,{sin,cos}=Math;
const ink='#254258',ivory='#fff6dc',gold='#ffb837',red='#d44640',aqua='#1eafc2';
const colors=[red,'#278aca',gold,'#913d75','#29826e','#ee7237'];
function promenade(q,n,plan){
  const {box:b,person,stop}=q,{D}=plan;
  landscape(q,n,plan);
  highStreet(q,n,plan);
  streetFood(q,n,plan);avenue(q,n,plan);
  lakeLandmark(q,n);
  for(let i=-7;i<=7;i++){
    if(!i)continue;
    const x=i*1.03; b(x,.07,D-13,.35,1.04,1.6,ink);b(x,1.11,D-13,.37,.05,1.6,i%2?gold:aqua);
    stop(x,D-13,.33,1.6);
  }
  for(let j=0;j<10;j++){
    const x=(j%2?1:-1)*(3+j*1.26);
    person(x,D-19-j%3*3.87,j+1,j*.9);
  }
}
// 从环路就能认出园心方向。小岛只占水面，不切过步道。
function lakeLandmark(q,n){
  const {tube:t,oval:o,box:b}=q;
  const [x,z]=[[-38,-11],[28,-14],[-50,29]][n];
  t(x,.063,z,14.2,.68,'#ae8568',24,.81);
  t(x,.743,z,13.84,.15,'#6ba843',24,.81);
  for(let j=0;j<34;j++){
    const a=j*TAU/34,u=x+sin(a)*14,v=z+cos(a)*11;
    o(u,.77,v,1.7,.77,1.62,j%3?'#38734a':'#75a048',6);
    if(j%3)o(u,1.46,v,.98,.49,.76,j%2?'#f78771':'#f6cd6c',6);
    if(j%5===0)q.tree(u,v,4+j%4);
  }
  if(n===0){
    b(x,0,z,18,12,10,'#ecb982');
    for(let i=0;i<6;i++)b(x,12+i*.71,z,18.5-i*.75,.72,11-i*1.8,red);
    for(const s of [-1,1]){
      for(const u of [-1,1])spire(q,x+s*8,z+u*4,14+2*s,2.72,ivory,u>0?red:'#38719a');
      for(let i=-2;i<=2;i++){
        b(x+i*2,5,z+5*s,.97,4,.19,ink);
        b(x+i*2,5,z+5.13*s,.14,4,.11,gold);
      }
    }
    spire(q,x,z,23,3.84,ivory,red);
  }else if(n===1){
    pagoda(q,x,z,8,8.9);
  }else{
    q.turn(x,0,z,[[5,0,ivory],[4,5,ivory],[3.5,6,red],[3.2,11,red],[3,11.1,ivory],[2.7,16,ivory],[2.67,16.1,red],[2.3,20,red],[3.7,20.3,ivory],[3.7,21,ink],[2.33,21,ink],[2.33,24,gold],[3.18,24,red],[0,27,red]],16);
    for(let j=0;j<8;j++)t(x+sin(j*pi/4)*2.36,21,z+cos(j*pi/4)*2.36,.1,3,ink,6);
  }
}
function garden(q,d){
  const {x,z,i,park:n,c,k}=d,{box:b,tube:t,oval:o,beam,turn}=q;
  const orient=n===1,water=n===2,temple=orient||d.name==='秦陵历险';
  const petals=['#fa6274','#fff2b3','#f98ab9','#f87649'],leaves=['#2c8052','#35764c','#459945','#5eaa55'];
  // 把主题馆侧立面和相邻游线接起来，退开轨道、检票口和人行线。
  const hall=['stage','fly'].includes(k)||/童梦|熊熊|巡游|火焰山|神州塔|哪吒/.test(d.name);
  for(const s of [-1,1]){
    // 每个主题馆过渡到连续林缘。不要用两道平行花槽把所有项目框成同一种地块。
    for(let j=0;j<9;j++){
      const a=(j+1)*.266+.22,v=z-19*Math.cos(a),u=x+s*(18.82+1.9*Math.sin(j+i))*Math.sin(a);
      if(Math.abs(v-z)<14&&Math.abs(u-x)<16)continue;
      o(u,.58,v,1.72,.94,1.94,leaves[(i+j)%4],6);
      if(j%3===0)for(let l=-1;l<=1;l++)o(u+.39*s,1.22,v+l*.71,.46,.37,.58,petals[(i+j+l+4)%4],5);
    }
    if(hall){
      const wall=x+s*11.59;
      for(let j=0;j<5;j++){
        const v=z-8.6+j*2.31;
        b(wall,.28,v,.22,9.07,2.16,temple?'#6a312c':ink);
        b(wall+.18*s,1.09,v,.23,6.86,1.89,temple?'#c79850':'#53adbe');
        for(const h of [2.34,4.47,6.59])b(wall+.29*s,h,v,.17,.11,2.18,ivory);
        t(wall+.31*s,.12,v-1.1,.17,9.4,temple?red:ivory,6);
      }
      b(wall,8.63,z-4,1.18,.3,12.78,gold);
      for(let j=0;j<4;j++){
        const u=x+s*(1.61+2.88*j);
        b(u,.21,z-10.15,2.68,8.91,.41,temple?'#9f4436':'#2b7291');
        b(u,1.51,z-10.44,2.42,5.91,.17,temple?'#d59c53':'#a3d9dc');
      }
      // 两侧檐廊。额枋带瓦当，柱网后面保留窗格。
      for(let j=0;j<5;j++){
        const u=x+s*(4.63+j*1.5),v=z+5.92;
        b(u,.61,v,1.42,5.68,.28,ink);
        for(let l=0;l<7;l++)b(u,.87+l*.746,v+.166,1.38,.09,.09,'#b68b51');
        t(u,.5,v+.46,.147,6.14,temple?'#9b312b':'#efb95e',7);
        b(u,6.31,v,1.69,.42,3.36,temple?'#245562':c);
        t(u,5.73,v+1.41,.19,.62,'#ffc56b',6);
      }
    }
    for(let j=0;j<8;j++){
      const a=x+s*(4.16+j*1.98),v=z+24.6;
      b(a,.06,v,1.95,.026,.64,j%2?ivory:c);
    }
    if(fairOpen&&s<0)continue;
    const u=x+s*9.63;
    b(u,.12,z+17.86,.14,4.89,.14,ink);
    b(u,2.32,z+17.86,1.12,2.63,.13,temple?'#822423':c);
    b(u,2.39,z+17.94,1.12,.12,.07,gold);
    b(u,3.7,z+17.94,.53,.53,.07,ivory);
    o(u,5.18,z+17.86,.165,.185,.165,gold,6);
  }
  if(hall&&temple){
    for(let j=-10;j<=10;j++){
      const h=10.44+.95*(Math.abs(j)/10)**4;
      b(x+j*1.24,h,z-1,1.29,.38,18.87,'#264650');
      b(x+j*1.24,h+.38,z-1,1.29,.15,18.91,'#4e8680');
      b(x+j*1.24,h-.22,z+8.25,1.29,.21,.5,gold);
    }
  }
  if(water||k==='spin'||k==='swing'){
    for(let j=0;j<12;j++){
      const a=j*2.92-16;
      b(x+a,.06,z-18.14,2.86,1.32,.38,j%2?ivory:c);
      t(x+a,.04,z-18.14,.062,4.74,ink,5);
      b(x+a+.54,3.49,z-18.14,1.07,1.14,.073,j%2?c:gold);
    }
  }
}

function queue(q,d){
  const {box:b,person,stop,sign}=q,{x,z,c}=d;
  // 排队区与出口分列两边。中间保留双向动线，地图与游玩结束都落在净空位置。
  for(const side of [-1,1]){
    const u=x+side*3.42;
    for(let i=0;i<4;i++){
      const v=z+18.1+i*1.63;b(u,.06,v,.12,1.06,.12,ink);
      b(u,1.12,v,.155,.1,.155,gold);
    }
    b(u,1.05,z+20.56,.118,.09,5.01,c);stop(u,z+20.56,.13,5);
    b(u,.1,z+23.14,.63,1.17,.98,ink);b(u,1.27,z+23.14,.66,.09,1,gold);
  }
  for(let j=0;j<3;j++){
    const u=x-6.32-j*2.69;
    b(u,.082,z+21.8,2.7,.08,1.36,j%2?ivory:c);
    if(j<2)person(u,z+21.9,2+j+d.i%4,1.51);
  }
  sign(x,2.28,z+17.35,5.9,.64,'入口     /     出口',ink,ivory);
}

// 静态馆体、乘坐轨迹都放入旋转后的子组，摄像机仍从座椅世界矩阵读取。
// 人物沿用园区统一身高，碰撞逆变换到各自的馆内坐标。
function venue(q,d,n,decor){
  const {x:X,z:Z,a,s,c,i,k,name}=d,ca=cos(a),sa=sin(a);
  const toSite=(u,v)=>[X+s*(u*ca+v*sa),Z+s*(v*ca-u*sa)];
  const blocks=[];
  const stop=(u,v,w,h)=>blocks.push([u,v,w*.5+.19,h*.5+.19]);
  const person=(u,v,id,angle=0,...args)=>q.person(...toSite(u,v),id,a+angle,...args);
  const tree=(u,v,...args)=>q.tree(...toSite(u,v),...args);
  const kit=Object.assign(fitout(q.ctx.THREE,q.root,name),{ctx:q.ctx,s:q.s,stop,person,tree,tick:q.tick});
  kit.root.position.set(X,0,Z);kit.root.rotation.y=a;kit.root.scale.setScalar(s);
  const {box:b,sign,tube:t}=kit,x=0,z=0;
  const local={...d,x,z};
  const cover=k==='stage'||k==='fly',water=n===2||k==='raft';
  // 圆形旋转场、扇形候车区和厅前平台各有不同边界，草坡可延伸至设施脚下。
  if(cover){
    b(0,.054,-3,28,.048,25,n===1?'#c79162':'#d99363');
    t(0,.059,9.4,14.3,.045,'#edc08a',24,.74);
  }else{
    t(0,.058,0,k==='spin'?14.8:18.2,.043,water?'#62c1ce':i%2?'#edb067':'#c88559',34);
    t(0,.101,0,k==='spin'?13.6:17.2,.01,water?'#70d4d9':'#f1d195',34);
  }
  t(0,.063,16.9,11,.044,water?'#f6cf96':'#efd4a9',24,.64);
  for(const sd of [-1,1]){
    b(sd*4,.07,17,.42,4.52,.42,c);
    tree(sd*18.18,11+i%4,6.14+i%3,i%6===1);
    if(i%2)tree(sd*17.3,-13,8.11);
    q.lamp(...toSite(sd*9.9,18));
    kit.bench(sd*13.4,.12,18.6,3.25);
  }
      b(x,3.02,z+17,9,1.54,.66,c);
      if(n===0&&i===18)for(const sd of [-1,1])for(let a=0;a<3;a++){
        const u=x+sd*(4+a*.48);
        b(u,.07,z+17,.44,4.68,.7,'#48362a');b(u,3.7,z+17,.54,.24,.82,gold);
        b(u,4.79,z+17,1.28,.29,1.87,ink);
      }b(x,4.56,z+17,9.56,.25,.89,gold);
  sign(0,3.13,17.35,8.8,1.35,name,c,ivory,0,(i+1)+'  /  '+q.s.title);
  stop(0,0,cover?29:k==='spin'?26:35.8,34.72);
  const [ex,ez,yaw]=d.entry;
  q.act(ex,ez,name+'　·　开始体验',()=>q.ctx.parks.play(d),4.42);
  q.s.actions.at(-1).yaw=yaw;
  person(-4.68,18.1,i%6,.2);person(5.73,18,4+i%9,-.35);
  portal(kit,local);shadeLine(kit,local);queue(kit,local);garden(kit,local);
  local.model=d.model=attraction(kit,local);decor?.(kit,local);
  const first=kit.root.children.length;
  kit.flush();d.shell=kit.root.children[first];d.group=kit.root;
  d.block=(x,z)=>{
    const u=((x-X)*ca-(z-Z)*sa)/s,v=((x-X)*sa+(z-Z)*ca)/s;
    return blocks.some(([a,b,w,h])=>Math.abs(u-a)<w&&Math.abs(v-b)<h);
  };
}
export function parkLand(ctx,n,entries,decor){
  const p=ctx.parks,A=ctx.atlas,G=ctx.grounds,name=p.names[n],plan=groundsPlan(ctx.THREE,n),{W,D}=plan;
  const list=p.catalog[n];
  const site=G.site('ft'+n,name,2760,-6510,W,D,q=>{
    const {box:b,sign,stop,act}=q;
    const color=[red,'#743344',aqua][n];
    b(0,0,0,W*2,.04,D*2,n===2?'#f9dea4':'#9fc775');
    promenade(q,n,plan);
    for(const i of [-1,1]){
      const x=i*10;
      if(n===1)pagoda(q,x,D-6,3);else spire(q,x,D-6,9,2.65,ivory,color);
      stop(x,D-6,6,6);
    }
    b(0,5.42,D-6,21,2.71,2.24,color);
    sign(0,5.54,D-7.15,17,2.33,'方特'+name,color,ivory,pi);
    act(0,D-10,'回三园广场',()=>p.go(-1),4.6);
    for(const d of list)venue(q,d,n,decor);
    let j=0;
    q.tick((dt,time,night)=>{
      for(const d of list){
        const r=Math.hypot(ctx.__P.x-site.X-d.x,ctx.__P.z-site.Z-d.z);
        d.shell.material.color.setRGB(1-night*.49,.995-night*.45,1-night*.32);
        d.model.detail.visible=r<74||p.game?.d===d;
        if(!p.game&&d.i%2===j%2&&r<81)d.model.pose((time*.038+d.i*.18)%1);
      }
      j++;
    });
  },560+n*120);
  site.plan=plan;p.sites[n]=site;
  installBanks(ctx,site,plan);
  ctx.blockers.push((x,z,y)=>{
    if(!site.active||Math.abs(y-site.Y)>6)return false;
    x-=site.X;z-=site.Z;
    return site.cartWalls?.some(f=>f(x,z))||list.some(d=>Math.abs(x-d.x)<40&&Math.abs(z-d.z)<40&&d.block(x,z));
  });
  for(const [i,[title,k,m='星月云']] of entries.entries()){
    list.push({i,...plan.points[i],k,site,name:title,motifs:Array.from(m),key:'ft_'+n+'_'+i,park:n,c:colors[(i+n)%6]});
  }
  site.directory=()=>{
    p.keep();
    const visited=list.filter(d=>A.state[d.key+'_played']).length;
    A.menu(name+'　'+visited+' / '+list.length,'点选项目到入口，按 F 或点屏幕提示开始。',[
      ['回三园广场',()=>p.go(-1)],
      ...(site.foodStops||[]).slice(0,2).map(f=>['餐饮 · '+f.name,()=>site.goto(...f.entry)]),
      ...list.map(d=>[(A.state[d.key+'_played']?'✓ ':'')+d.name+(A.state[d.key]?'　最佳 '+A.state[d.key]:''),
      ()=>site.goto(...d.entry)])]);
  };
}

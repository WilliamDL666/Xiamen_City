import {terminalShop,terminalCounters} from './finish_transit.js?v=1012';
import {crafted} from './finish_carve.js?v=1012';
import {lounges,wings} from './airport_wings.js?v=1012';
import {departures,deck,boardY as H,returnRamp} from './airport_departures.js?v=1012';
// 高崎机场。二楼值机、安检、候机并登机，回程从机位旁的到达梯下一层取行李。
// T3 西指廊参考 2024 新候机区的老机身展陈和古厝，T4 用海洋蓝与波浪顶。
// https://www.investxiamen.org.cn/detail/9856.html  https://xiamenairport.com.cn/lkzn/hjldt.aspx
import {fitout} from './arcade_kit.js?v=1012';

const ink='#192f4a',blue='#1e6099',sea='#157d8b',ivory='#fcf5e8',brass='#efb853',silver='#a0b5c4',
  steel='#557488',light='#fff1c2',wood='#b67b52',brick='#a7513c',night='#183244',glass='#92ccdc',
  PI=Math.PI;
const num=i=>('0'+i).slice(-2);
export function buildGaoqi(ctx,A,{AR,y0,GATES,FK}){
  const T=ctx.THREE,points=[],sections=[];
  const hubs=A.hubs={};
  function floorHeight(d,x,z,h=H){
    if(x<d.min||x>d.max||z>340)return 0;
    if(Math.abs(x-d.c)<2.5&&z>=326&&z<=338)return H*(338-z)/12;
    const stair=returnRamp(d,x,z);
    if(stair)return H*(stair.end-z)/(stair.end-stair.start);
    return h+.7>=H?H:0;
  }
  // 各楼有各自的局部坐标。先用世界坐标粗筛，绝不在两座航站楼之间造一条虚拟地板。
  const local=(x,z)=>{
    for(const {d} of sections){
      if(Math.abs(x-d.door.x)>525||Math.abs(z-d.door.z)>525)continue;
      const [u,v]=AR[d.id].L(x,z);
      if(u>=d.min-.5&&u<=d.max+.5&&v>=d.airside-.3&&v<=340.6)return [u,v,d];
      for(const [a,e,p,r] of wings[d.id])if(u>=a-.5&&u<=e+.5&&v>=p-.5&&v<=r+.5)return [u,v,d];
    }
    return null;
  };
  A.terminal.contains=(x,z)=>!!local(x,z);
  ctx.surfaces.push((x,z,y)=>{
    const p=local(x,z);if(!p)return null;
    return y0+floorHeight(p[2],p[0],p[1],y==null?H:y-y0);
  });
  ctx.freeZones.push((x,z)=>!!local(x,z));
  ctx.blockers.push((x,z,y)=>{
    const p=local(x,z);if(!p)return false;
    const [u,v,d]=p,h=(y??y0)-y0;
    // 扶梯带的两边始终不可跨越，其余障碍只限本层，楼下不会撞上楼上柜台。
    if(Math.abs(Math.abs(u-d.c)-2.5)<.31&&v>326&&v<338)return true;
    if(Math.abs(u-d.c)<2.5&&v>326&&v<338)return h+.7<floorHeight(d,u,v);
    if(returnRamp(d,u,v))return h+.7<floorHeight(d,u,v);
    for(const b of d.bins.get(Math.floor(u/12)*128+Math.floor(v/12))||[])if(h>=b[4]&&h<b[5]&&u>b[0]&&u<b[1]&&v>b[2]&&v<b[3])return true;
    return false;
  });

  // 只在本楼附近刷新航显、滚动行李和旅客。每楼一个字牌图集，一个静态陈设网格。
  const frustum=new T.Frustum(),vp=new T.Matrix4(),oldCam=new T.Vector3(1e6,0,0),oldQ=new T.Quaternion();
  // 只在转头或跨格时更新。先合批，再剔除各批里视锥以外和隔层的乘客，保留原人物比例与姿态。
  function visibleFolk(group,pos){
    const batches=group.children.map(im=>{
      const all=im.instanceMatrix.array.slice(),items=[];
      for(let i=0;i<all.length;i+=16){
        const x=all[i+12],z=all[i+14],h=all[i+13],p=pos(x,z,h);
        items.push({x,z,h,i,bounds:new T.Sphere(new T.Vector3(p.x,p.y+.86,p.z),2.75)});
      }
      im.computeBoundingSphere();
      return {im,all,items};
    });
    return (x,h,z)=>{
      for(const {im,all,items} of batches){
        let count=0;
        for(const f of items){
          if((x-f.x)**2+(z-f.z)**2>36**2||!frustum.intersectsSphere(f.bounds))continue;
          if(Math.abs(f.h+1.6-h)>4.48)continue;
          const base=count++*16;
          for(let k=0;k<16;k++)im.instanceMatrix.array[base+k]=all[f.i+k];
        }
        im.count=count;im.visible=count>0;im.instanceMatrix.needsUpdate=true;
      }
    };
  }
  const standAt=GATES.map(g=>g.r);
  for(const [id,c,min,max] of [['T3',0,-114,70],['T4',138,84,196]]){
    const frame=AR[id],airside=frame.front-frame.dn,root=new T.Group(),[ox,oz]=frame.W(0,0);
    root.name='高崎 · '+id;root.position.set(ox,y0+.065,oz);
    root.rotation.y=Math.atan2(...A.frame.n);ctx.scene.add(root);
    const pos=(r,n,h=0,f=-1)=>{
      const [x,z]=frame.W(r,n);
      return {x,z,y:y0+h,yaw:Math.atan2(A.frame.n[0]*f,A.frame.n[1]*f)};
    };
    const west=id==='T3',tint=west?blue:sea,span=max-min,mid=(min+max)/2,
      q=fitout(T,root,id+' · 航站楼'),{box:b,tube:t,beam,sign,oval}=q,walkers=[],rest=[],walls=[],
      gates=A.gates.filter(g=>west?g.stand<3:g.stand>=3);
    for(const g of gates){g.hub=id;g.y=y0+H;}
    const d=hubs[id]={id,c,min,max,airside,walls,gates,door:pos(c,342),exit:pos(c-34,342,0,1),
      entry:pos(c,338.6),top:pos(c,325,H),down:pos(c,315.6,H),bottom:pos(c,303.6,H),gate:gates[0],
      stairs:gates.map(g=>({x:standAt[g.stand]+9,start:252,end:266}))};
    const blk=(x,z,w,l,y=0,h=2)=>walls.push([x-w/2-.23,x+w/2+.23,z-l/2-.23,z+l/2+.23,y-.6,y+h]);
    const service=(key,x,z,h,action,detail='',radius=1.9,extra={})=>{
      const s={key,hub:id,...pos(x,z,h),action,detail,radius,...extra};points.push(s);return s;
    };
    // 两侧圆凳各自登记，柜台、上层候机桌和指廊餐桌使用同一个航站区坐标系。
    const diningSeat=(r,n,h,a,level,top,reach,side,prepare)=>{
      const point=pos(r,n,h);
      const seat={x:point.x,z:point.z,y:point.y+.065+level,a:root.rotation.y+a,top:top-level,reach,side,prepare};
      service('dining',r,n,h,'候机餐桌 · 入座点餐','厦门小吃和咖啡茶饮',1.94,{seat})
    };
    d.shuttle=service('shuttle',c+18,345.6,0,'免费摆渡车 → '+(west?'T4':'T3'),'换乘另一座航站楼',2.9);
    const person=(x,z,h=0,a=0,seated=false)=>{
      const v=(walkers.length*3+rest.length*5+7)%16;
      t(x,h+.024,z,.36,.002,'#a5a398',8,.65);
      (seated?rest:walkers).push({x,y:h,z,ry:a,v});
    };
    const soffit=(x,y,z,w,l,col)=>q.panel([[x-w/2,y,z-l/2],[x+w/2,y,z-l/2],[x+w/2,y,z+l/2],[x-w/2,y,z+l/2]],col);
    const plaque=(x,y,z,w,h,txt,sub,angle=0,col=ink,fg=ivory)=>{
      b(x,y,z,w,h,.16,col,angle);
      sign(x+Math.sin(angle)*.087,y+.01,z+Math.cos(angle)*.087,w-.036,h-.02,txt,col,fg,angle,sub);
    };
    const bag=(k,x,z,h,i)=>{
      const col=['#d27d44',tint,'#9d4b42',sea,'#9a709d'][i%5];
      k.box(x,h+.055,z,.49,.59,.3,col);
      for(const j of [-1,1]){
        k.box(x+j*.16,h,z,.068,.085,.23,ink);
        k.box(x+j*.105,h+.635,z,.023,.34,.023,silver);
        k.box(x+j*.138,h+.1,z+.151,.026,.47,.016,ivory);
      }
      k.box(x,h+.967,z,.25,.04,.055,night);k.box(x+.075,h+.43,z+.167,.127,.09,.02,ivory);
    };
    const tree=(x,z,h=0,s=1,k=q)=>{
      const {tube:t,oval}=k;
      k.plant(x,h,z,s); t(x,h+.5*s,z,.08*s,1.52*s,wood,7);
      for(let j=0;j<6;j++)oval(x+Math.cos(j*2.5)*.41*s,h+s*(1.9+.13*j),z+Math.sin(j*2.5)*.41*s,.54*s,.44*s,.57*s,['#34755a','#5a9354','#759d41'][j%3],6);
      for(let j=0;j<9;j++)oval(x+.47*s*Math.cos(j*2.4),h+s*(.89+j*.06),z+.47*s*Math.sin(j*2.4),.12*s,.15*s,.13*s,j%2?'#c94980':'#fd7d91',5);
    };
    const rail=(x,y,z,w)=>{
      b(x,y+1.12,z,w,.085,.09,ink); b(x,y+.1,z,w,.09,.06,silver);
      const n=Math.ceil(w/2.2);for(let j=0;j<=n;j++)b(x-w/2+j*w/n,y,z,.055,1.15,.055,steel);
      b(x,y+.57,z,w,.042,.042,silver);
      blk(x,z,w,.05,y);
    };
    // 两层地板。挑空区、楼梯及扶手与行走的高度函数使用相同边界。
    b(mid,-.206,321,span,.206,38,'#d3d7d5');
    function slab(l,r,z0,z1){
      const x=(l+r)*.5,z=(z0+z1)*.5;
      b(x,H-.38,z,r-l,.38,z1-z0,'#ede4d5');soffit(x,H-.38,z,r-l,z1-z0,'#c4bcb2');
    }
    slab(min,c-2.5,315,340);slab(c+2.5,max,315,340);slab(c-2.5,c+2.5,315,326);
    slab(c-2.5,c+2.5,338,340);rail(c,H,338,5);
    deck(d,slab);
    for(const h of [0,H]){
      for(const side of [-1,1]){
        const l=side<0?min:c+2.55,r=side<0?c-2.55:max;
        for(const z of h?[321,335]:[308,311,335])b((l+r)/2,h+.009,z,r-l,.006,.085,steel);
      }
    }
    for(const [low,high] of [[338,326]]){
      for(let j=0;j<32;j++){
        const z=low+(high-low)*(j+.5)/32,y=(j+1)*H/32;
        b(c,0,z,4.93,y,Math.abs(high-low)/32+.005,'#687e91');
        b(c,y,z,4.89,.01,.052,'#e4c585');
      }
      for(const side of [-1,1]){
        const x=c+side*2.45;
        for(let j=0;j<3;j++)beam(x,.15+j*.47,low,x,H+.15+j*.47,high,j===2?.087:.057,j===2?ink:silver);
        for(let j=0;j<=10;j++)b(x,j*H/10,low+(high-low)*j/10,.079,1.11,.081,steel);
      }
    }
    // 门洞与玻璃格栅。外墙不创建额外实时光源。
    const clear=fitout(T,q.root,id+' · 幕墙');
    for(const z of [302,340]){
      const entry=z===340,doors=entry?[c-34,c,c+34]:gates.map(g=>standAt[g.stand]);
      let a=min;
      for(const target of [...doors,max+3]){
        const radius=entry?3.3:2,bnd=Math.min(max,target-radius);
        if(bnd>a){
          const x=(a+bnd)/2,w=bnd-a;
          b(x,0,z,w,.46,.24,steel);blk(x,z,w,.22,0,entry?18:4.6);
          clear.box(x,.46,z,w,entry?15:4.3,.035,glass);
          for(let j=a;j<bnd;j+=3.86)b(j,0,z,.092,entry?15.5:4.76,.16,steel);
        }
        if(target<max){
          b(target,3.8,z,radius*2,.36,.36,silver);clear.box(target,4.16,z,2*radius,entry?11.34:.6,.031,glass);
          for(const side of [-1,1])b(target+radius*side,0,z,.19,entry?15.5:4.75,.22,silver);
          if(entry){
            blk(target,z,radius*2,.22,H,11);
            plaque(target,2.9,z+.26,6.4,.95,target===c?'↑ 二层出发':'一层到达',target===c?'DEPARTURES  2F':'ARRIVALS  1F',0,tint);
            plaque(target,2.9,z-.26,6.4,.92,'出口  ·  机场巴士','EXIT   /   TRANSPORT',PI);
          }
        }
        a=target+radius;
      }
      for(let y=4.25;y<(entry?15.5:4.7);y+=2.8)b(mid,y,z,span,.098,.12,silver);
    }
    // 补出值机楼后至机坪的完整进深。两侧长窗、肋拱、导视与朝向机坪的候机廊。
    const length=302-airside,zc=302-length/2;
    b(mid,-.206,zc,span,.206,length,'#e5e1d7');
    lounges({T,d,q,clear,person,bag,shop,service,blk,plaque,tree,soffit,diningSeat});
    departures({T,d,q,clear,person,bag,shop,service,blk,plaque,tree,soffit,standAt,pos});
    clear.flush();const glazing=clear.root.children[0].material;
    glazing.opacity=.125;glazing.transparent=true;glazing.depthWrite=false;glazing.forceSinglePass=true;
    // 屋顶两道天窗、Y 字柱与跨越候机廊的肋拱。
    for(const [lo,hi] of [[302,309],[313,326],[330,340]]){
      b(mid,15.48,(lo+hi)/2,span,.42,hi-lo,ivory);soffit(mid,15.48,(lo+hi)/2,span,hi-lo,'#e2ddcc');
      for(let z=lo+.36;z<hi;z+=.58)b(mid,15.34,z,span,.145,.117,'#b8bac0');
    }
    for(let x=min+4;x<max;x+=4)for(const z of [311,328])b(x,15.46,z,.15,.22,4.2,ivory);
    for(let x=min+6;x<max-1;x+=12){
      for(const z of [306,336]){
        if(Math.abs(x-c)>4&&standAt.every(r=>Math.abs(x-r)>2.2)){
          const h=z===336?H:0;
          t(x,h,z,.37,11.6-h,ivory);t(x,h,z,.47,.43,steel);blk(x,z,.67,.67,h,14);
          for(const sd of [-1,1])beam(x,10,z,x+sd*3.98,15.53,z,.23,ivory);
        }
      }
      for(let j=0;j<9;j++){
        const z=302+j*38/9,h=11.17+4.32*Math.sin(PI*j/9);
        beam(x,h,z,x,11.17+4.32*Math.sin(PI*(j+1)/9),z+38/9,.236,ivory,7);
      }
      for(const z of [310,319,326,333])b(x,14.98,z,9.1,.13,.23,light);
      for(const z of [319,325,335])b(x,4.62,z,9.15,.14,.31,light);
    }
    b(mid,4.74,344,span,.42,8.3,ivory);soffit(mid,4.735,344,span,8.3,'#cbd7db');
    for(let x=min+3;x<max;x+=12){t(x,0,347,.18,4.75,silver);b(x,4.65,345,9,.09,.2,light);}

    plaque(c,8.5,340.32,49,3.4,'厦门高崎国际机场   '+id,'XIAMEN   GAOQI   INTERNATIONAL   AIRPORT',0,tint);
    plaque(c,3.6,339.2,7.6,1.04,'↑ 二层出发  ·  值机','DEPARTURES    CHECK-IN',0,ink,brass);
    for(const s of [-1,1]){
      const x=c+s*5.61;
      tree(x,336,0,1.23);tree(x,319,0,1.18);
      plaque(c+s*9,3.01,334,6.13,.94,s<0?'←  行李提取':'旅客服务  →',s<0?'BAGGAGE CLAIM':'INFORMATION');
    }

    // 托运手推车与街侧候客区。保持登机口和楼梯的通行宽度。
    for(const [x,z,h] of [[c-17,336.55,H],[c+13,336.55,H],[c-24,330,0],[c+26,334,0]]){
      for(let i=0;i<4;i++){
        const a=x+i*.81;
        b(a,h+.19,z,.67,.082,.89,silver);
        for(const side of [-1,1]){
          b(a+side*.23,h,z,.092,.2,.12,ink);
          b(a+side*.23,h+.22,z+.38,.052,.92,.057,steel);
        }
        b(a,h+1.1,z+.38,.63,.06,.078,tint);
        b(a,h+.74,z+.25,.63,.16,.28,silver);
      }
      blk(x+1.21,z,3.11,.95,h);
    }
    for(const [x,z,ang] of [[-52,309,1.5],[-31,311,-1.5],[21,310,-1.5],[25,309,1.5]]){
      if(c+x<min+3)continue;
      person(c+x,z,0,ang);bag(q,c+x-Math.sign(ang)*.69,z+.46,0,2);
    }
    // 二层人工值机岛。人、行李、隔离带均在本层，柜号与办理位置来自同一组数据。
    const checks=[],security=[];
    for(const sd of [-1,1]){
      const x=c+sd*26,letter=west?(sd<0?'A':'B'):(sd<0?'K':'L');
      b(x,H+3.69,328,20.4,.32,2.79,ivory);soffit(x,H+3.68,328,20.4,2.79,light);
      plaque(x,H+3.25,329.43,20.42,1.25,letter+'   国内值机    ·    行李托运','CHECK-IN    /    BAG DROP',0,tint);
      for(const a of [-1,1]){
        b(x+a*9.93,H,328,.22,4.24,.74,silver);
        b(x+a*7.7,H+4.08,328,.095,6.12,.095,steel);
      }
      for(let j=0;j<6;j++){
        const u=x-8+j*3.2;
        b(u,H,329,1.87,1.08,1.13,ivory);b(u,H+.073,329.582,1.65,.74,.033,tint);
        b(u,H+1.072,329,1.98,.073,1.24,silver);
        b(u,H+1.14,329,.07,.22,.096,steel);b(u,H+1.31,329,.71,.42,.09,night);
        plaque(u,H+2.27,329.14,1.76,.91,letter+num(j+1),'厦门环岛',0,blue);
        t(u,H+3.16,329,.048,.56,steel,5);
        b(u+1.57,H,328,1.2,.42,3.66,night);
        for(let i=0;i<7;i++)b(u+1.57,H+.41,326.52+i*.45,1.19,.016,.033,steel);
        if(j%2===0)bag(q,u+1.54,328.87,H+.43,j);
        person(u,327.78,H);if(j!==1&&j!==4)person(u-.3,331.5,H,PI);
        if(j%2){person(u+.32,333.69,H,PI);bag(q,u-.31,333.65,H,j);}
        const desk={...pos(u,330.81,H),hub:id};checks.push(desk);
        if(j===1&&sd<0)d.check=desk;
      }
      blk(x,328.36,20.2,2.86,H);
      for(let j=-3;j<=3;j++){
        const r=x+j*3.2;
        for(const z of [330.3,334.85]){
          t(r,H,z,.154,.047,steel,7);t(r,H,z,.035,.92,silver,6);
        }
        b(r,H+.83,332.59,.051,.112,4.55,tint);
      }
      for(let j=0;j<3;j++){
        const u=c+sd*(7+j*1.85);
        b(u,H,329,.97,1.19,.65,ivory);b(u,H+.35,329.33,.81,.69,.04,tint);
        plaque(u,H+1.16,329.13,1.06,.74,'自助值机','CHECK-IN',0,tint);
        b(u,H+.89,329.389,.51,.052,.09,night);blk(u,329,1,.73,H);
        service('self',u,330.56,H,'自助值机','环岛观光 · ¥480',1.48);
      }
      const bx=x+sd*13.35;
      plaque(bx,H+2.43,328,5.16,1.04,'行李托运','BAG DROP',0,sea);
      b(bx,H,327.67,4.92,.63,1.49,steel);b(bx,H+.63,327.67,4.84,.045,1.43,ink);
      for(let j=0;j<17;j++)b(bx-2.26+j*.28,H+.676,327.67,.03,.023,1.38,silver);
      for(const j of [-1,1])t(bx+j*2.2,H+.68,327.38,.052,1.85,steel,7);
      bag(q,bx+.45,327.69,H+.68,2);blk(bx,327.67,5,1.5,H);
      const drop=service('drop',bx,329.66,H,'托运行李','凭登机牌免费托运一件行李',2.38);
      if(sd<0)d.drop=drop;
      tree(x+sd*9.98,335.96,H,1.13);
    }
    A.checkin.push(...checks);
    const xs=[c-7,c,c+7];
    for(const [j,x] of xs.entries()){
      for(const a of [-1,1])b(x+a*1.19,H,319,.2,2.81,.49,steel);
      plaque(x,H+2.7,319.2,2.67,.57,'安检  '+num(j+1),'',0,sea);
      const u=x-2.49;
      b(u,H,320.78,1.51,.66,3.79,steel);b(u,H+.661,320.78,1.51,.05,3.77,night);
      b(u,H+.71,320.12,1.63,1.03,1.71,'#a4b6bc');b(u,H+.71,320.99,1.13,.76,.04,ink);
      for(let i=0;i<4;i++)b(u,H+.725,321.32+i*.37,1.45,.04,.08,silver);
      blk(u,320.78,1.5,3.78,H);person(x+.95,320.58,H,-PI/2);
      security.push({...pos(x,321.62,H),hub:id});
    }
    A.security.push(...security);d.security=security[1];
    for(const [l,r] of [[min,xs[0]-1.2],[xs[0]+1.2,c-1.2],[c+1.2,xs[2]-1.2],[xs[2]+1.2,max]]){
      b((l+r)/2,H,319,r-l,.87,.17,steel);b((l+r)/2,H+1.81,319,r-l,.051,.17,silver);
      for(let i=l;i<r;i+=2.56)b(i,H,319,.06,1.85,.09,silver);
      blk((l+r)/2,319,r-l,.17,H);
    }
    plaque(c,H+3.44,319,21,1.17,'↑  国内安检     •    '+(west?'01 — 03':'04 — 05')+'  登机口','SECURITY     /     BOARDING GATES',0,ink,brass);
    for(const sd of [-1,1])t(c+sd*9.85,H+4.6,319,.052,5.32,steel,5);
    // 航显仅在游戏分钟、托运和票态改变时重绘。
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=352;
    const g=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const screen=new T.Mesh(new T.PlaneGeometry(7.62,3.46),new T.MeshBasicMaterial({map,toneMapped:false}));
    screen.position.set(c,H+5.69,326.61);q.root.add(screen);
    b(c,H+3.87,326.46,7.97,3.69,.26,night);
    for(const m of [-1,1])b(c+m*3,H+7.51,326.47,.08,2.81,.08,steel);
    service('depart',c,324.52,H,'查看航班与登机牌','按当前阶段指引',1.4);
    let key='';
    function refresh(){
      const s=ctx.flight?.state(),time=Math.floor(ctx.game?.clock?.()??720)%1440;
      const stat=s?.phase?'登机中':s?.hub===id&&s?.sec?'请登机':s?.hub===id&&s?.ticket?(s.bag?'已托运':'请安检'):time>=360&&time<1320?'值机中':'已停办';
      if(key===time+stat)return;key=time+stat;
      g.fillStyle='#0c315b';g.fillRect(0,0,768,352);
      const text=(x,y,size,v,col='white')=>{g.fillStyle=col;g.font='bold '+size+'px "Microsoft YaHei",sans-serif';g.fillText(v,x,y);};
      text(21,54,37,id+'   出发航班    DEPARTURES',brass);text(641,54,33,num(Math.floor(time/60))+':'+num(time%60));
      ['航班','目的地','登机口','状态'].forEach((s,j)=>text(24+j*186,111,27,s));
      gates.forEach((e,i)=>{
        g.fillStyle=i%2?'#143f71':'#18528d';g.fillRect(0,121+i*53,768,50);
        const r=162+i*53;
        text(24,r,30,'XM '+num(e.stand+1));text(210,r,30,'环岛观光');text(396,r,31,num(e.stand+1));text(582,r,30,i?'备用':stat,i?'#afc9e3':'#8fffd4');
      });
      text(22,329,25,'营运 06:00 – 22:00     •     环岛飞行  ¥480     •     2F 候机',brass);map.needsUpdate=true;
    }
    refresh();

    // 一层为到达通道与转机休息区。
    for(const gate of gates){
      const r=standAt[gate.stand];
      plaque(r,3.35,302.37,6.1,1.32,'抵厦旅客  ·  '+num(gate.stand+1),'ARRIVALS',0,sea,brass);
      for(const side of [-1,1]){
        b(r+side*1.45,0,304,.26,.98,1.46,steel);b(r+side*1.45,.98,304,.26,.09,1.45,'#69dfab');
      }
      const a=r-3.63;
      b(a,0,304,2.7,1.02,.91,tint);b(a,1,304,2.79,.083,1.09,ivory);
      plaque(a,.36,304.57,2.39,.5,'问询  '+num(gate.stand+1),'',0,tint);
      b(a,1.08,304,.85,.5,.18,ink);person(a,303);blk(a,304,2.72,1);
      tree(r+2.63,303.31,0,1.21);
    }
    for(let x=min+4.5;x<max-2.5;x+=8.3){
      if(Math.abs(x-c)<6||gates.some(g=>Math.abs(standAt[g.stand]-x)<5.6))continue;
      for(let j=0;j<6;j++){
        const u=x+(j-2.5)*.99;
        b(u,.4,306.98,.87,.14,.73,'#344d68');b(u,.46,307.41,.88,.65,.13,'#486177');
        b(u-.48,.1,307,.055,.64,.52,silver);b(u-.48,.74,307,.079,.046,.64,ink);
        if(j===2||j===4)person(u,306.98,0,PI,true);
      }
      b(x,.26,307,5.85,.11,.18,steel);
      if(x<min+20||x>max-20)for(let j=-1;j<=1;j++){
        const u=x+j*1.72,cl=[brick,sea,'#c48246'][j+1];
        b(u,.16,304.12,1.24,.34,1.68,cl);b(u,.48,304.82,1.24,.33,.41,cl);
        b(u,.78,304.83,.92,.14,.4,ivory);
      }
    }
    for(const side of [-1,1]){
      plaque(c+side*5.18,3,305,4.37,.92,side<0?'←  行李提取':'出口  →','ARRIVALS',0,ink,brass);
      for(const a of [-1,1])t(c+side*5.18+a*1.91,3.91,305,.034,.91,steel,5);
    }
    const claimX=c-34;
    for(const [lo,hi] of [[min,claimX-3.6],[claimX+3.6,c-2.5],[c+2.5,c+30.4],[c+37.6,max]]){
      b((hi+lo)/2,0,315.99,hi-lo,4.82,.31,'#c6c5bc');blk((hi+lo)/2,316,hi-lo,.31,0,4.29);
      b((hi+lo)/2,3.82,315.76,hi-lo,.16,.24,light);
      for(let j=lo+.34;j<hi;j+=1.29)b(j,0,315.75,.081,3.82,.2,wood);
    }
    for(const x of [claimX,c+34]){
      const msg=x===claimX?'↓  国内到达  ·  行李提取':west?'↓  国际到达  ·  问询':'↓  出口  ·  交通';
      plaque(x,3.39,315.77,7.3,1.1,msg,'ARRIVALS   /   EXIT',PI,ink,brass);
      plaque(x,3.39,316.27,7.21,1.1,'出发请上二层  ↑','DEPARTURES  2F',0,tint);
    }
    d.arrive=pos(claimX,315,0,1);
    // 指廊端头双面吊牌和花槽，沿走廊纵向也能读到登机口。
    for(const gate of gates){
      const x=standAt[gate.stand];
      for(const s of [-1,1]){
        plaque(x+s*.122,3.36,309.6,4.22,1.08,'行李提取  ·  1F','BAGGAGE CLAIM',s*PI/2,ink,brass);
      }
      for(const z of [308.03,311.17])t(x,4.436,z,.039,.4,silver,6);
    }
    for(const off of (west?[-55,-44,-27,-8,9,25,38,52,64]:[-44,-27,-8,9,25,38,52])){
      const x=c+off;
      if(Math.abs(x-c-44)<5)continue;
      tree(x,314.55,0,1.23);
      b(x,.037,314.52,2.85,.39,1.2,wood);
      for(const j of [-1,1])q.plant(x+1.01*j,.33,314.55,.77);
      blk(x,314.55,2.75,1.12,0,1.81);
    }
    {
      const x=c-50;
      for(const side of [-1,1]){
        const xx=x+side*2;
        t(xx,0,332,.32,4.81,ivory);t(xx,0,332,.39,.38,steel);
        blk(xx,332,.62,.62,0,4.8);
      }
      for(const j of [-1,1])plaque(x+j*.11,2.88,332,3.03,.99,'接机厅','ARRIVALS',j*PI/2,tint);
    }
    // 转盘回转的两端，玩家托运行李附带同一张行李标签，未托运不生成。
    const belt=claimX-9;
    b(belt,0,325,9.25,.48,3.76,steel);b(belt,.48,325,9.25,.11,3.55,night);
    for(const side of [-1,1]){
      t(belt+side*4.6,0,325,1.88,.48,steel,16);t(belt+side*4.6,.48,325,1.78,.11,night,16);
      for(let j=0;j<=32;j++)b(belt-4.59+j*.2875,.59,325+side*1.21,.041,.013,1.08,steel);
    }
    b(belt,.59,325,9.53,.22,1.21,silver);
    for(const side of [-1,1])t(belt+side*2.16,.79,325,.06,3.98,steel,8);
    for(const angle of [0,PI])plaque(belt,2.54,325+Math.cos(angle)*.18,6.21,1.33,'行李提取   '+(west?'01':'02'),'BAGGAGE CLAIM',angle,ink,brass);
    blk(belt,325,12.93,3.76);
    const moving=fitout(T,q.root,id+' · 托运行李'); bag(moving,0,0,.01,2);
    moving.sign(0,.329,.165,.39,.21,id+' · 环岛',ivory,ink); moving.flush();moving.root.visible=false;
    d.claim=service('claim',belt,327.85,0,'领取托运行李','核对本次航班的行李牌',3.7);
    for(let j=0;j<4;j++)bag(q,belt-3.6+j*2.31,323.79,.61,j);
    person(belt+6.86,325,0,-PI/2);person(belt-1.7,322,0);
    const serviceX=c+20;
    b(serviceX,0,326,11.23,1.12,1.53,wood);b(serviceX,1.09,326,11.4,.09,1.54,ivory);
    plaque(serviceX,2.63,326,11.3,1.03,'旅客服务   /   机场交通','INFORMATION   •   AIRPORT COACH',0,sea);
    for(let i=-1;i<=1;i++){person(serviceX+i*3,324.79);b(serviceX+i*3,1.17,326,.92,.63,.16,night);}
    for(const j of [-1,1])t(serviceX+j*5.37,1.15,326,.064,3.68,silver,6);
    blk(serviceX,326,11.3,1.5);service('ground',serviceX,328,0,'问询接机与机场交通','到达出口 · 停车场 · 航站楼',3.8);
    for(const x of [c-19,c+14,c+42]){
      q.bench(x,0,333,5,0,tint);person(x-1,333,0,0,true);person(x+1.23,333,0,0,true);
      tree(x-3.72,333);tree(x+3.73,333);
    }
    // 候机廊、出发层商旅服务，复用游戏里商店的实物道具、用餐和钱包。
    function shop(x,z,h,title,kind,face=1,k=q){
      terminalShop(k.root,x,h,z,kind,face);
      const col=kind==='scm'?brick:kind==='tea'?sea:'#7e5034',a=face>0?0:PI;
      b(x,h,z,9.63,4.32,.3,col);blk(x,z,9.66,.33,h,4);
      plaque(x,h+3.04,z+face*2.34,9.88,1.06,title,kind==='scm'?'MINNAN  KITCHEN':kind==='tea'?'TEA   /   COFFEE':'XIAMEN   GIFTS',a,col);
      b(x,h+4.12,z+face*1.18,10,.16,2.56,wood);soffit(x,h+4.11,z+face*1.18,10,2.56,light);
      for(const sd of [-1,1]){
        b(x+sd*4.88,h,z+face*1.17,.28,4.25,2.58,wood);
        b(x+sd*4.71,h,z+face*2.48,.075,4.1,.06,light);
      }
      for(let j=0;j<3;j++){
        b(x,h+.81+j*.65,z+face*.47,8.99,.088,.59,'#e6be83');
        for(let i=0;i<15;i++){
          const u=x-4.07+i*.578,y=h+.898+j*.65,v=z+face*.48,tone=[ivory,brass,sea,brick][(i+j)%4];
          if(kind==='tea'&&j===1){
            k.tube(u,y,v,.157,.39,tone,8);k.tube(u,y+.39,v,.167,.062,brass,8);
          }else{
            const ht=.31+(i%4)*.05;
            k.box(u,y,v,.44,ht,.32,tone);
            k.box(u,y+.05,v+face*.167,.36,.17,.023,tone===ivory?wood:ivory);
            k.box(u,y+.13,v+face*.182,.21,.025,.016,tone===ivory?ivory:ink);
          }
        }
      }
      b(x,h,z+face*2,8.44,1.03,1.06,wood);b(x,h+1.03,z+face*2,8.52,.08,1.15,ivory);blk(x,z+face*2,8.54,1.09,h);
      for(let j=0;j<6;j++){
        const u=x-3.35+j*1.23;
        if(crafted&&kind!=='gift')continue;
        if(kind==='scm')k.noodles(u,h+1.11,z+face*2);
        else if(kind==='tea')j%2?k.tea(u,h+1.11,z+face*2,j):k.latte(u,h+1.11,z+face*2);
        else b(u,h+1.125,z+face*2,.67,.51,.53,[sea,ivory,brass][j%3]);
      }
      person(x-.56,z+face*1.11,h,a);person(x+2.1,z+face*3.41,h,a+PI);
      const svc=service(kind,x,z+face*3.66,h,title,kind==='scm'?'沙茶面  ¥25':kind==='tea'?'奶茶  ¥15':'查看厦门旅行纪念品',3.07);
      if(k===q&&kind==='scm'&&!d.food)d.food=svc;
    }
    shop(c-18,315.46,0,'闽南小馆','scm',-1);
    shop(c+17,315.46,0,'海风茶点','tea',-1);
    shop(c+44,315.46,0,'鹭岛伴手礼','gift',-1);
    shop(c-18,316.52,0,'接机咖啡','tea');

    if(west){
      // 西侧候机区，古厝屋檐、燕尾脊和老客机机身展陈。
      for(const [x,title,key] of [[-77,'厦门茶铺','tea'],[-90,'闽南食集','scm'],[-103,'鹭岛好礼','gift']]){
        shop(x,319.45,H,title,key);
        for(const z of [328,334])for(const u of [x-2.1,x+2.1]){
          t(u,H,z,.11,.78,steel);t(u,H+.78,z,.83,.085,wood,12);
          const prepare=q.setting(()=>q.latte(u,H+.865,z));
          for(const side of [-1,1]){
            t(u+side*1.06,H,z,.33,.46,tint,8);
            diningSeat(u+side*1.06,z,H,-side*PI/2,.46,.883,.596,side,prepare)
          }
          blk(u,z,1.49,1.49,H);
        }
        tree(x-5,335,H,1.42);
        b(x,0,317,11.78,3.47,.29,brick);
        for(let i=0;i<6;i++)b(x,3.44+i*.139,315.6+i*.19,11.93,.16,.32,i%2?brick:'#d26d43');
        for(let s of [-1,1])beam(x+s*4.14,4.19,316.69,x+s*6.34,4.76,316.69,.19,ivory);
        for(let j=-1;j<=1;j++){b(x+3.6*j,0,315.16,.36,3.4,.42,ivory);oval(x+3.6*j+.69,2.83,314.92,.28,.37,.26,'#d14430',8);}
      }
      // 展品采用简化舷窗、弧形铆接机身，避免再装载一套客机内饰。
      beam(-98,1.93,312.9,-80,1.93,312.9,1.47,ivory,16);
      for(const x of [-98,-80])oval(x,1.98,312.9,1.61,1.48,1.46,ivory,12);
      for(const side of [-1,1]){
        b(-89,1.37,312.9+side*1.416,18.61,.38,.14,tint);
        for(let j=0;j<14;j++){
          const u=-97.2+1.25*j;
          b(u,1.94,312.9+side*1.445,.61,.71,.1,silver);b(u,2,312.9+side*1.501,.48,.58,.06,ink);
        }
      }
      b(-89,0,312.9,18.6,.6,2.31,steel);blk(-89,312.9,20.5,3.09,0,4);
      plaque(-89,.26,311.41,7.48,.76,'旧时光  ·  民航机身展','',PI);
      service('exhibit',-89,310.03,0,'看看老机身','高崎西指廊',3.8);
      // 国际区独立问询，观光航班走国内线。
      for(const [x,h,txt,key] of [[54,H,'国际出发  ·  海关申报','declare'],[55,0,'国际到达  ·  旅客问询','info']]){
        b(x,h,327,13,1.12,1.67,sea);b(x,h+1.12,327,13.09,.08,1.73,ivory);
        plaque(x,h+2.83,327,13.18,1.02,txt,'INTERNATIONAL   /   CUSTOMS',0,sea);
        for(let j=-2;j<=2;j++){person(x+2.46*j,325.76,h);b(x+2.46*j,h+1.2,327,.86,.55,.15,night);}
        for(const a of [-1,1])t(x+a*6.39,h+1.14,327,.05,2.09,silver);
        blk(x,327,13,1.72,h);service(key,x,329,h,txt,'环岛航班请走国内通道',4.25);
      }
      for(const x of [-105,-88,-70]){
        shop(x,316.45,0,x===-88?'到达餐厅':'旅行手信',x===-88?'scm':'gift');
        for(const z of [325,332]){q.bench(x,0,z,9.22);tree(x-5.65,z,0,1.13);person(x+.78,z,0,0,true);}
      }
    }else{
      for(let j=0;j<3;j++){
        const x=c+43;
        q.bench(x,0,320+j*3.33,8,PI,tint);person(x-j,320+j*3.33,0,PI,true);
        tree(x+5.91,320+j*3.33);
      }
      for(let j=0;j<7;j++){
        const x=min+7+j*16;beam(x-7,6.78,302.24,x,7.94,302.24,.18,sea);beam(x,7.94,302.24,x+7,6.78,302.24,.18,blue);
      }
    }
    // 远处只保留静态建筑，旅客和转盘行李按所在楼层、机位剔除。
    const passengers=new T.Group();q.root.add(passengers);
    FK.crowd(passengers,walkers,'stand');FK.crowd(passengers,rest,'sit');
    // 每条登机指廊两名候机旅客、楼下一名到达旅客，沿中心通道两侧绕行。
    // 动态批次独立于静态座席的压缩索引。只更新身边一段指廊和当前楼层。
    const streams=[];
    for(const g of gates)for(const h of [0,H]){
      const x=standAt[g.stand],z0=h?airside+8:269,z1=301,r=.89;
      const len=z1-z0,arc=PI*r,perimeter=2*(len+arc);
      const group=new T.Group();q.root.add(group);
      const items=(h?[0,1]:[0]).map((j)=>({
        x:x+r,y:h,z:z0,v:(g.stand*3+j+(h?1:4))%16,offset:(.18*(g.stand+1)+j*.47+(h?0:.32))%1
      }));
      const travelers=FK.crowd(group,items,'walk');
      group.name=id+' · '+(h?'出发':'到达')+'旅客';
      streams.push((cx,cy,cz,clock)=>{
        group.visible=Math.abs(cx-x)<39&&cz>z0-31&&cz<z1+31&&Math.abs(cy-h-1.65)<4.54;
        if(!group.visible)return;
        for(let i=0;i<items.length;i++){
          const d=(clock*(1.21+.09*g.stand)+perimeter*items[i].offset)%perimeter;
          const side=d<len+arc?1:-1,u=d%(len+arc),a=Math.max(0,u-len)/r;
          const z=u<=len?(side>0?z0+u:z1-u):(side>0?z1:z0)+side*r*Math.sin(a);
          travelers.set(i,x+side*r*Math.cos(a),h,z,(side>0?0:PI)-a);
        }
      });
    }
    q.flush();terminalCounters(q.root,d,H);q.root.userData.noFarCull=true;
    // 航拍或从另一座楼眺望时用外轮廓，避免同时绘制两座候机楼的内装。
    const far=fitout(T,ctx.scene,id+' · 远景幕墙');
    far.root.position.copy(root.position);far.root.rotation.copy(root.rotation);
    far.box(mid,0,321,span,15.32,38,'#5d91a7');
    far.box(mid,0,zc,span,13.14,length,'#55879c');
    for(const h of [.18,4.8,10])far.box(mid,h,321,span+.25,.54,38.57,ivory);
    far.box(mid,4.61,344,span,.54,8.3,ivory);
    far.sign(c,8.5,340.42,49,3.4,'厦门高崎国际机场   '+id,tint,ivory,0,'XIAMEN   GAOQI   INTERNATIONAL   AIRPORT');
    for(const [a,e,p,r,h] of wings[id]){
      far.box((a+e)/2,0,(p+r)/2,e-a,h,r-p,'#43849b');
      far.box((a+e)/2,h,(p+r)/2,e-a+.38,.71,r-p+.38,ivory);
      for(let y=1;y<h;y+=3.2)far.box((a+e)/2,y,(p+r)/2,e-a+.31,.3,r-p+.3,silver);
    }
    // 机场步行碰撞按本楼 12 米方格索引，查询仅检查邻近陈设。
    d.bins=new Map();
    for(const wall of walls)for(let i=Math.floor(wall[0]/12);i<=Math.floor(wall[1]/12);i++)
      for(let j=Math.floor(wall[2]/12);j<=Math.floor(wall[3]/12);j++){
        const key=i*128+j;
        if(!d.bins.has(key))d.bins.set(key,[]);
        d.bins.get(key).push(wall);
      }
    far.flush();far.root.visible=false;
    sections.push({root,facade:far.root,d,passengers,streams,moving:moving.root,belt,refresh,cull:visibleFolk(passengers,pos)});
  }
  A.terminal.box.r0=hubs.T3.min;A.terminal.box.H=15.9;A.t4=hubs.T4;
  A.services={points,near(p){
    let nearest=null,dist=1e6;
    for(const s of points){
      if(Math.abs(p.y-s.y)>1.86)continue;
      const dd=(p.x-s.x)**2+(p.z-s.z)**2;
      if(dd<s.radius*s.radius&&dd<dist){nearest=s;dist=dd;}
    }
    return nearest;
  }};
  let elapsed=0;
  ctx.onFrame.push(dt=>{
    const cam=ctx.camera.position;
    let any=false;
    for(const {root,d,facade} of sections){
      root.visible=(cam.x-d.door.x)**2+(cam.z-d.door.z)**2<640**2;
      facade.visible=!root.visible;
      any=any||root.visible;
    }
    if(!any)return;
    elapsed+=Math.min(dt||0,.1);
    const update=cam.distanceToSquared(oldCam)>.36||oldQ.angleTo(ctx.camera.quaternion)>.02;
    if(update){
      oldCam.copy(cam);oldQ.copy(ctx.camera.quaternion);ctx.camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(vp.multiplyMatrices(ctx.camera.projectionMatrix,ctx.camera.matrixWorldInverse));
    }
    for(const {root,d,passengers,streams,moving,belt,refresh,cull} of sections){
      if(!root.visible)continue;
      const [x,z]=AR[d.id].L(cam.x,cam.z);
      const near=x>d.min-45&&x<d.max+45&&z>d.airside-48&&z<402||wings[d.id].some(([a,e,p,r])=>x>a-36&&x<e+36&&z>p-36&&z<r+36);
      d.trim(x,z);d.showDeck(x,z,cam.y-y0);
      passengers.visible=near;
      for(const updateStream of streams)updateStream(x,cam.y-y0,z,elapsed);
      if(!near){moving.visible=false;continue;}
      if(update)cull(x,cam.y-y0,z);
      refresh();
      moving.visible=!!ctx.flight?.state()?.['has'+d.id];
      if(moving.visible){
        const u=(elapsed*.17%1)*2*PI;
        moving.position.set(belt+5.75*Math.cos(u),.615,325+1.22*Math.sin(u));
        moving.rotation.y=PI/2-u;
      }
    }
  });
}

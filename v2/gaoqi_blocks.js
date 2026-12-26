// 厦门岛北部。真实楼基及高度见 tools/v2/gaoqi_blocks.py。
// 主墙复用全城窗图集、楼顶、夜灯与沙盘着色。工业房、近景构件及植被在靠近后按块合并。
import {kitchen} from './retail_food.js?v=1012';
import {northCourts} from './north_courts.js?v=1012';
import {northPaths} from './gaoqi_paths.js?v=1012';
import {yardKit} from './gaoqi_yards.js?v=1012';
import {streetKit} from './gaoqi_blocks_street.js?v=1012';
const size=672, tau=Math.PI*2;
const seed=(x,z)=>{const a=Math.sin(x*97.12+z*8.93)*41278.37;return a-Math.floor(a);};

export async function makeGaoqiBlocks(ctx){
  const res=await fetch('data/gaoqi_blocks.json?v=1012');
  if(!res.ok)throw new Error('岛北楼基读取失败 '+res.status);
  const {b,t:source,cranes,cargo,street:props=[]}=await res.json();
  const [plots]=await Promise.all([fetch('data/gaoqi_paths.json?v=1012').then(r=>r.ok?r.json():null).catch(()=>null),ctx.streetData]);
  const {t,street,counts}=northCourts(ctx.gaoqiRoads.roads,plots?.entries||[],source,props);
  ctx.northClearance=counts;
  const T=ctx.THREE,scene=ctx.scene;
  const chunks=new Map(),local=new Map(),rings=ctx.northBuildings=[];
  const district=(x,z)=>{
    const a=Math.floor(x/size),c=Math.floor(z/size),key=a*500+c;
    if(!chunks.has(key))chunks.set(key,{x:(a+.5)*size,z:(c+.5)*size,blocks:[],sheds:[],trees:[],d:Infinity});
    return chunks.get(key);
  };
  function stop(p,y1){
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for(const [x,z]of p){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
    const col={p,bb:[x0,z0,x1,z1],y0:1.74,y1};
    if(ctx.addColl)ctx.addColl(col);else ctx.colliders.push(col);
  }
  const marked=[];
  for(const row of b){
    const [s,h,xy]=row;
    const p=[];
    for(let j=0;j<xy.length;j+=2)p.push([xy[j],xy[j+1]]);
    if(ctx.wetland?.removeBlock(p))continue;marked.push(row);
    const [x,z]=p[0],k=seed(x,z),cell=district(x,z);
    const bd={p,s,h,k,g:2,f:[]};
    (s===8?cell.sheds:cell.blocks).push(bd);
    // 在高崎老街，单个 672 米街区可能超过 800 栋。窗台门廊改用 168 米小格。
    const step=size/4,a=Math.floor(x/step),c=Math.floor(z/step),key=a*500+c;
    if(!local.has(key))local.set(key,{x:(a+.5)*step,z:(c+.5)*step,list:[],cell});
    local.get(key).list.push(bd);
    rings.push([...p,p[0]]);stop(p,2+h);
  }
  if(ctx.waterfront)rings.push(...ctx.waterfront.rings);
  for(const v of t)if(!ctx.wetland?.keepClear(v[0],v[1])&&!ctx.waterfront?.clear(v[0],v[1]))district(v[0],v[1]).trees.push(v);
  ctx.north.stamp?.(marked,t);
  const dress=streetKit(ctx,stop,district,street);
  const cells=[...chunks.values()],night=ctx.U.uNight;
  const port=quay(ctx,cranes,cargo,stop),greens=foliage(T);
  let oldX=Infinity,oldZ=Infinity,oldH=Infinity,obs=false;
  const pending=[],nearby=[],curbs=[],paint=[],active=new Set();
  function populate(c){
    // 高楼首先使用远景批次，低层商住的沿街细节由独立近景层接管。
    const group=c.body=new T.Group();
    group.name='高崎 · 街坊';scene.add(group);
    if(c.blocks.length){
      for(const mesh of ctx.city.buildBuildings(c.blocks,true)){
        mesh.castShadow=false;group.add(mesh);
      }
    }
    if(c.sheds.length||c.shops){
      const k=kitchen(T);
      for(const v of c.sheds)warehouse(T,k,v);
      if(c.shops)dress.shell(c,k);
      c.factory=k.mesh(true);group.add(c.factory);paint.push(c.factory.material.color);
    }
    if(c.trees.length){
      c.leaves=greens(c.trees);c.leaves.view(c.d,oldH);group.add(c.leaves);
    }
  }
  function update(){
    if(!obs&&ctx.addObs){obs=true;oldX=Infinity;}
    const {x,z,y}=ctx.camera.position;
    const n=night.value;
    port(x,z,y,n);
    const moved=Math.abs(x-oldX)+Math.abs(z-oldZ)+Math.abs(y-oldH)>49;
    if(moved){
      oldX=x;oldZ=z;oldH=y;
      const radius=Math.min(5280,2490+Math.max(y-120,0)*1.22);
      pending.length=nearby.length=curbs.length=0;
      for(const c of cells){
        const d=c.d=Math.hypot(c.x-x,c.z-z);
        const visible=d<radius;
        if(c.body)c.body.visible=visible;
        c.leaves?.view(d,y);
        if(c.streetBody)c.streetBody.visible=d<1170;
        else if(c.street&&d<1170)curbs.push(c);
        if(obs&&!c.obstacles&&d<910){
          for(const [u,v,h,k] of c.trees)if(k!==3)ctx.addObs(u,v,.164,h);
          if(c.street)for(const [u,v,a,k] of c.street)if(!k)ctx.addObs(u,v,.163,8.65);
          c.obstacles=true;
        }
        if(visible&&!c.body)pending.push(c);
      }
      for(const a of active)a.mesh.visible=false;
      active.clear();
      if(z<-7480&&y<315){
        const step=size/4;
        for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
          const a=local.get((Math.floor(x/step)+i)*500+Math.floor(z/step)+j);
          if(!a)continue;
          a.d=Math.hypot(a.x-x,a.z-z);
          if(a.d>427)continue;
          if(a.mesh){active.add(a);a.mesh.visible=true;}
          else nearby.push(a);
        }
        nearby.sort((a,b)=>b.d-a.d);
      }
      pending.sort((a,b)=>b.d-a.d);
      curbs.sort((a,b)=>b.d-a.d);
    }
    // 每帧限制构建次数；进出高速路或在地图跳转时优先补镜头最近的块。
    const oldLength=paint.length;
    if(curbs.length&&curbs[curbs.length-1].body){
      dress(curbs.pop(),paint);
    }else if(pending.length&&ctx.city){
      const start=performance.now();
      do populate(pending.pop());while(pending.length&&performance.now()-start<2.2);
    }else if(nearby.length&&ctx.city){
      const a=nearby.pop(),kit=kitchen(T);
      for(const bd of a.list){
        if(!/oldnorthfloor/.test(location.search))foundation(kit,bd);
        if(bd.s===8)warehouse(T,kit,bd,true);else front(kit,bd);
      }
      a.mesh=kit.mesh(true);a.mesh.name='近看 · 檐口及门厅';a.cell.body.add(a.mesh);
      active.add(a);paint.push(a.mesh.material.color);
    }
    if(n!==update.night||oldLength!==paint.length){
      for(let j=update.night===n?oldLength:0;j<paint.length;j++)paint[j].setRGB(1-.78*n,1-.68*n,1-.54*n);
      for(const c of cells)if(c.pools)c.pools.visible=n>.02;
      greens.night(n);update.night=n;
    }
  }
  (ctx.onFrame??=[]).push(update);
  ctx.northBlocks={buildings:b.length,trees:t.length,cranes:cranes.length,street:street.length,groups:cells,update};
  update();
  if(!/oldnorthfloor/.test(location.search))await Promise.all([yardKit(ctx,{b,t,cranes,cargo,street}),northPaths(ctx,plots)]).catch(e=>console.warn('岛北铺装',e));
  return ctx.northBlocks;
}

function edges(p){
  let best;
  for(let j=0;j<p.length;j++){
    const [x,z]=p[j],[u,v]=p[(j+1)%p.length],dx=u-x,dz=v-z,L=Math.hypot(dx,dz);
    if(L<1||best&&L<=best.L)continue;
    best={x:(x+u)/2,z:(z+v)/2,L,a:Math.atan2(dz,-dx),s:dz/L,c:-dx/L};
  }
  return best;
}
// 按原楼基向外伸出窄石材散水和深色踢脚。位于路面下，拐角共顶点。
function foundation(q,{p,k,s,h}){
  const light=s===8?'#b3b8bb':k<.52?'#d9cbb8':'#ccc9c0';
  const corner=p.map(([x,z],j)=>{
    const [u,v]=p[(j+1)%p.length],[a,b]=p[(j+p.length-1)%p.length];
    const L=Math.hypot(u-x,v-z)||1,D=Math.hypot(x-a,z-b)||1;
    const scale=1/Math.max(.79,1+((x-a)*(u-x)+(z-b)*(v-z))/(L*D));
    const nx=((z-b)/D+(v-z)/L)*scale,nz=((a-x)/D+(x-u)/L)*scale;
    const d=s===8?2.27:1.52;
    return [[x,2.019,z],[x+nx*d,2.019,z+nz*d],[x+nx*.085,2.021,z+nz*.085],[x+nx*.085,2+Math.min(.34,h*.035),z+nz*.085]];
  });
  for(let j=0;j<p.length;j++){
    const a=corner[j],b=corner[(j+1)%p.length];
    q.panel([a[0],b[0],b[1],a[1]],light);
    if(s!==8)q.panel([a[2],b[2],b[3],a[3]],'#817e78');
  }
}
function front(q,bd){
  const f=edges(bd.p);
  if(!f||f.L<6||bd.h<5)return;
  const {x,z,L,a,s,c}=f,b=q.box,light='#f0e6d3';
  function box(u,y,v,w,h,d,col){
    b(x+u*c+v*s,2+y,z-u*s+v*c,w,h,d,col,a);
  }
  const canopy=bd.s===3||bd.s===2,wood=bd.k<.48?'#a86c46':'#325769';
  const w=Math.min(L*.65,canopy?7.2:4.28),h=canopy?3.74:3.26;
  box(0,0,.074,w,h,.15,wood);
  box(0,.078,.154,w*.78,h*.83,.09,'#38748c');
  const panes=canopy?4:2;
  for(let i=0;i<=panes;i++)box((i/panes-.5)*w*.78,.04,.234,.074,h*.86,.11,light);
  box(0,h*.675,.251,w*.807,.09,.12,light);
  box(0,h-.22,.763,w+.76,.19,1.64,light);
  box(0,h-.36,1.52,w+.74,.17,.19,wood);
  if(bd.h<14||L<13||bd.s===3)return;
  // 阳台嵌在长墙两侧，以上约束避免小楼转角悬挑。
  for(const u of [-L*.29,L*.29]){
    for(let y=5.3;y<Math.min(22,bd.h-2.65);y+=3.24){
      box(u,y,.38,2.99,.171,.88,light);box(u,y+.51,.82,2.94,.59,.08,'#6f9eac');
      box(u,y+.87,.82,3.04,.082,.09,wood);
      for(const d of [-1,1])box(u+d*1.46,y+.16,.406,.1,.789,.808,light);
    }
  }
}

function warehouse(T,q,{p,h,k},near=false){
  const roof=['#779ab1','#8eabba','#697d92','#bd7554'][Math.floor(k*4)];
  const b=q.box,top=2+h;
  if(!near)for(const [a,d,e] of T.ShapeUtils.triangulateShape(p.map(([x,z])=>new T.Vector2(x,z)),[])){
    const tri=[a,d,e,e].map(i=>[p[i][0],top,p[i][1]]);q.panel(tri,roof);
  }
  for(let j=0;j<p.length;j++){
    const [x,z]=p[j],[u,v]=p[(j+1)%p.length],l=Math.hypot(x-u,z-v);
    if(l<.01)continue;
    const a=Math.atan2(v-z,x-u),s=Math.sin(a),c=Math.cos(a);
    const box=(dx,y,off,w,H,d,col)=>b((x+u)/2+dx*c+s*off,y,(z+v)/2-dx*s+c*off,w,H,d,col,a);
    if(!near){
      q.panel([[x,1.9,z],[u,1.9,v],[u,top,v],[x,top,z]],'#dfe5df',.8-.17*s);
      box(0,2,.052,l,.67,.127,'#5f7483');box(0,top-.29,.036,l,.37,.26,roof);
    }
    if(l<5)continue;
    const m=Math.max(1,Math.floor(l/6));
    for(let i=0;i<m;i++){
      const dx=((i+.5)/m-.5)*l;
      if(!near){box(dx,top-1.94,.074,l/m*.79,1.16,.141,'#4c748c');continue;}
      box(dx,top-1.91,.163,.077,1.13,.089,'#bfcfd4');
      box(dx-l/m/2,2,.083,.18,h,.18,'#b4bbc0');
      if(l<15||h<7.1||i%3!==1)continue;
      box(dx,2,.092,4.83,4.1,.16,'#465767');
      for(let r=0;r<9;r++)box(dx,2.32+.375*r,.19,4.34,.339,.096,'#889bab');
      box(dx,6.15,.721,5.24,.205,1.44,roof);
    }
  }
}

// 榕树、棕榈、花树与水岸芦苇共享一份顶点色几何，用每棵树的实例矩阵写入高度及朝向。
function foliage(T){
  const geos=[],mats=[],small=[];
  for(let j=0;j<4;j++){
    const q=kitchen(T);
    if(j===3){
      for(let i=0;i<6;i++){
        const x=.46*Math.cos(i*2.4),z=.46*Math.sin(i*2.4),h=.73+(i%3)*.12;
        q.panel([[0,0,0],[.17,0,.13],[x+.08,h*.75,z],[x,h,z]],'#83a354');
        q.oval(x,h,z,.053,.16,.06,'#edcc8b',4);
      }
    }else{
      q.tube(0,0,0,.034,j===1?.83:.6,'#74533e',5);
      if(j===1){
        for(let i=0;i<9;i++){
          const a=tau*i/9,u=Math.cos(a),v=Math.sin(a),p=(d,h,w)=>[u*d+v*w,h,v*d-u*w];
          const c=i%2?'#498841':'#70ac3f',h=i%3*.081;
          q.panel([p(0,.791,0),p(.243,.87+h,.115),p(.482,.62+h,0),p(.24,.955+h,0)],c);
          q.panel([p(0,.791,0),p(.24,.955+h,0),p(.482,.62+h,0),p(.243,.87+h,-.115)],c,.79);
        }
      }else for(let i=0;i<3;i++){
        q.oval(.197*Math.sin(i*2.1),.541+i*.107,.197*Math.cos(i*2.1),.324,.29,.32,
          (j===2?['#983855','#e36369','#ee908d']:['#235e44','#418742','#78a954'])[i],5);
      }
    }
    const m=q.mesh(true);geos.push(m.geometry);mats.push(m.material);
    if(j===3)continue;
    // 中远景保留树冠轮廓和颜色，合并为每株一个低面数圆顶。
    const distant=kitchen(T);
    distant.oval(0,j===1?.81:.65,0,.46,j===1?.16:.36,.46,['#488042','#529346','#dc6e7c'][j],4);
    small.push(distant.mesh(true).geometry);
  }
  const mat=new T.Matrix4(),axis=new T.Vector3(0,1,0),pos=new T.Vector3(),rot=new T.Quaternion(),scale=new T.Vector3();
  const make=items=>{
    const out=new T.Group();out.name='行道树与湿地';
    for(let k=0;k<4;k++){
      const list=items.filter(v=>v[3]===k);if(!list.length)continue;
      const mesh=new T.InstancedMesh(geos[k],mats[k],list.length);
      list.forEach(([x,z,h],i)=>{
        const r=seed(x,z);
        mesh.setMatrixAt(i,mat.compose(pos.set(x,2.01,z),rot.setFromAxisAngle(axis,tau*r),scale.set(h*1.09,h,h*1.09)));
      });mesh.userData.species=k;out.add(mesh);
    }
    out.view=(d,y)=>{
      out.visible=d<Math.min(2820,1710+Math.max(y-90,0)*.74);
      if(!out.visible)return;
      for(const tree of out.children){
        const k=tree.userData.species;
        if(k===3)tree.visible=d<869;
        else tree.geometry=d<869?geos[k]:small[k];
      }
    };
    return out;
  };
  make.night=n=>{for(const m of mats)m.color.setRGB(1-.856*n,1-.773*n,1-.628*n);};
  return make;
}

// 海天码头集装箱岸桥。基座在陆地，前伸臂越过岸线，地面只碰撞车轮组与箱垛。
function quay(ctx,cranes,cargo,stop){
  const T=ctx.THREE,port=new T.Group(),steel='#2c607a',sand='#ffe8ae',red='#d45434',blue='#347397';
  const ca=.96245,sa=.27145,a=-Math.atan2(sa,ca),mat=new T.Matrix4();
  port.name='东渡港区 · 海天码头';ctx.scene.add(port);
  const point=(x,z,u,v)=>[x+u*ca-v*sa,z+u*sa+v*ca];
  function solid(x,z,w,d,h){
    stop([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>point(x,z,u*w/2,v*d/2)),h+2);
  }
  const q=kitchen(T),b=q.box,leg=(x,y,z,X,Y,Z,r,c)=>{
    const dx=X-x,dy=Y-y,dz=Z-z,len=Math.hypot(dx,dy,dz);
    if(len<.01)return;
    const u=new T.Vector3(dx,dy,dz).normalize(),v=new T.Vector3(0,0,1).cross(u).normalize(),w=new T.Vector3().crossVectors(u,v);
    const ring=(p,t)=>p.map((f,i)=>f+r*(v.getComponent(i)*Math.cos(t)+w.getComponent(i)*Math.sin(t)));
    for(let j=0;j<5;j++){
      const a=j*tau/5,b=a+tau/5;
      q.panel([ring([x,y,z],a),ring([X,Y,Z],a),ring([X,Y,Z],b),ring([x,y,z],b)],c,.759+.23*Math.sin(a));
    }
  };
  for(const s of [-1,1]){
    for(const dx of [-13,13]){
      b(dx,1.7,10*s,5,1.6,3,steel);b(dx,3,10*s,2.35,32,2.52,red);
      for(let i=-1;i<=1;i++)b(dx+i*1.55,0,10*s,1.23,1.69,2.68,'#243946');
    }
    b(0,16,10*s,30,1.52,1.96,red);
    leg(13,16,10*s,-12,37,10*s,1.05,red);
    leg(-13,16,10*s,12,37,10*s,1.05,red);
    b(-11,33,10*s,2.65,31,2.3,red);
    for(const x of [-79,-51,32])leg(-11,63,10*s,x,40,10*s,.21,'#758e9a');
    b(-23,37,10*s,120,1.37,1.58,red);b(-23,40,10*s,120,.89,1.13,sand);
    for(let i=0;i<24;i++)leg(-82+5*i,i%2?40:38,10*s,-77+5*i,i%2?38:40,10*s,.37,red);
    for(const x of [-56,-51])leg(x,37,s*2,x,18,s*2,.112,steel);
  }
  b(-11,62,0,3.18,2.77,23,red);b(-11,64.8,0,4,.87,23.21,sand);
  for(const x of [-81,-51,-11,13,34])b(x,37.2,0,3.1,2.69,19.77,steel);
  b(-53.5,17,0,8,1.45,5,sand);b(23,40.82,0,18,5.1,15.1,'#e9eeeb');
  b(23,42.5,0,18.3,1.68,15.3,blue);b(23,45.92,0,18.52,.55,15.5,red);

  const model=q.mesh(true),im=new T.InstancedMesh(model.geometry,model.material,cranes.length);port.add(im);
  cranes.forEach(([x,z],i)=>{
    im.setMatrixAt(i,mat.makeRotationY(a).setPosition(x,2,z));
    for(const u of [-13,13])for(const v of [-10,10])solid(...point(x,z,u,v),5.4,3.4,35);
  });
  const apron=kitchen(T);
  // 按岸线排布两道大车轨与条状作业标识。
  for(const dx of [15,41,52]){
    const [x,z]=point(-1024,-8128,dx,-639);
    apron.box(x,2.039,z,dx===52?.34:.47,.051,1268,dx===52?'#f8cb61':'#65808c',a);
  }
  const surface=apron.mesh(true);port.add(surface);
  const box=new T.BoxGeometry(12.05,2.57,2.42);
  const unit=new T.MeshStandardMaterial({roughness:.68,metalness:.14,vertexColors:false});
  unit.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec2 rib;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      rib=uv;
    `);
    sh.fragmentShader='varying vec2 rib;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 hem=min(rib,1.-rib);
      float profile=smoothstep(.005,.06,hem.x)*smoothstep(.02,.08,hem.y);
      float ribs=step(.3,fract(rib.x*28.));
      diffuseColor.rgb*=mix(.55,mix(.77,1.,ribs),profile);
    `);
  };
  const tones=['#cf4b35','#e09d33','#15688a','#287664','#e5e4d9','#8e3d37','#226798'];
  const crates=new T.InstancedMesh(box,unit,cargo.reduce((n,p)=>n+9*p[2],0));
  let k=0;
  for(const [x,z,h] of cargo){
    for(let i=0;i<h;i++)for(let j=-4;j<=4;j++){
      const [u,v]=point(x,z,0,2.84*j);
      crates.setMatrixAt(k,mat.makeRotationY(a).setPosition(u,3.295+i*2.63,v));
      crates.setColorAt(k,new T.Color(tones[Math.floor(seed(u+i*7,v)*tones.length)]));k++;
    }
    solid(x,z,12.15,25.38,h*2.63);
  }
  port.add(crates);
  return(x,z,y,n)=>{
    const d=Math.hypot(x+650,z+8730);
    port.visible=d<4200;crates.visible=d<2350+Math.min(y,900);
    im.material.color.setRGB(1-.68*n,1-.62*n,1-.44*n);
  };
}

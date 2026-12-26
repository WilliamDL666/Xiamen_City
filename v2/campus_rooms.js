import {crafted} from './finish_carve.js?v=1012';
import {classFurnish} from './finish_academy.js?v=1012';
import {carve} from './campus_cut.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';

// 正向轴朝楼外，入口中心为 0。走廊、地面、座位和交互用同一套楼栋坐标。
export function campusRooms(ctx,B,rooms,study){
  const T=ctx.THREE,doors=[],{meal,read,lec,dorm}=study;
  const toWorld=(X,Z,a,u,v)=>[X+u*Math.cos(a)+v*Math.sin(a),Z-u*Math.sin(a)+v*Math.cos(a)];
  function attach(R,title,x,z,a,start,depth,Y,building,scaleX=1,scaleZ=1){
    const bed=R===dorm,lecture=R===lec;
    const dx=R.W*.5,side=bed?-1:1;
    const used=R.placements??=[];
    const width=R.W*scaleX,deep=R.D*scaleZ;
    const cos=Math.cos(a),sin=Math.sin(a);
    const out=(u,t)=>toWorld(x,z,a,u,-t);
    const local=(X,Z)=>[(X-x)*cos-(Z-z)*sin,-(X-x)*sin-(Z-z)*cos];
    const toL=(X,Z)=>{const [u,t]=local(X,Z);return [dx+side*u/scaleX,(bed?0:R.D)-side*(t-depth)/scaleZ]};
    const toW=(u,v)=>out(side*(u-dx)*scaleX,depth-side*(v-(bed?0:R.D))*scaleZ);
    const top=Y+(lecture?3.6:0),rise=top-start;
    const h0=lecture?1.42:bed?1.12:1.6;
    const mat=new T.Matrix4().makeRotationY(a).setPosition(x,0,z);
    const info={x,z,a,title,local,out,toL,toW,Y,depth,R};
    used.push(info);doors.push(info);
    const slope=depth>.3&&Math.abs(rise)>.08,n=slope?Math.max(1,Math.ceil(Math.abs(rise)/.18)):1;
    const floor=t=>start+rise*Math.min(n,Math.max(0,Math.ceil((t-.13)*n/Math.max(.2,depth-.74))))/n;
    if(building){
      const voids=[[-width*.5-.03-(R.lightWell||0),Y-.12,-depth-deep-.01,width*.5+.03,Y+R.H+.03,-depth+.04],
        [-h0,Math.min(start,Y)-.15,-depth-.32,h0,top+2.83,1.2]];
      if(lecture&&crafted){
        // 教室的完成面位于 -0.2、18.2 和 20.2，洞口到内墙背面止，不留红瓦剖面。
        voids[0]=[-width/2-.267,Y-.145,-depth-deep-.318,width/2+.267,Y+R.H+.122,-depth+.309];
      }
      carve(T,building.root,mat,voids);
      // 颂恩楼模型包含跨楼连廊。两间不同朝向的阶梯教室分别裁切相交的片面。
      if(crafted&&lecture){
        const volume=new T.Box3(new T.Vector3(...voids[0].slice(0,3)),new T.Vector3(...voids[0].slice(3))).applyMatrix4(mat);
        for(const [key,b] of Object.entries(B)){
          if(!key.startsWith('jg_')||b===building||!b.root)continue;
          if(new T.Box3().setFromObject(b.root).intersectsBox(volume))carve(T,b.root,mat,[voids[0]]);
        }
      }
    }
    function construct(){
      const q=fitout(T,ctx.scene,title+' · 门厅',mat);
      const {box:b,sign}=q;
      if(depth>.3){
        const cream='#efdfbf',wood='#774731',green='#245953';
        const lo=Math.min(start,top);
        for(let j=0;j<n;j++){
          const t=depth*(j+.5)/n,y=floor(t);
          b(0,lo-1,-t,h0*2,y-lo+1,depth/n+.012,j%2?'#d8c5ac':'#caba9f');
          b(0,y+.003,-depth*j/n-.06,h0*2,.012,.049,'#b39b70');
        }
        for(const d of [-1,1]){
          const X=d*h0;
          b(X,lo-.4,-depth/2,.124,top-lo+3.23,depth+.1,cream);
          for(let j=0;j<n;j++){
            const t=depth*(j+.5)/n;
            b(X-d*.065,lo-.3,-t,.064,floor(t)-lo+1.19,depth/n,green);
          }
          q.beam(X-d*.14,start+.91,-.16,X-d*.14,top+.94,-depth,.049,wood,7);
          b(X,start-.28,0,.23,top-start+3.26,.28,wood);
          b(d*(h0+.17),start+.32,.1,.13,1.79,.2,'#ffe4ad');
        }
        b(0,top+2.72,-depth/2,h0*2,.18,depth,cream);
        for(let j=1;j<depth;j+=1.9)b(0,top+2.61,-j,1.18,.12,.27,'#fff9dd');
        b(0,start+2.44,.24,h0*2+.81,.67,.93,wood);
        sign(0,start+2.5,.716,2*h0+.6,.57,title,green);
        b(0,start+3.13,.22,h0*2+1.1,.13,1.22,cream);
      }
      q.flush();info.root=q.root;
      const g=new T.Group();q.root.add(g);
      g.position.set(-side*dx*scaleX,Y,-depth-(bed?0:deep));
      g.rotation.y=bed?Math.PI:0;g.scale.set(scaleX,1,scaleZ);
      if(!R.prototype){
        const proto=new T.Group();R.build(proto,R);
        const drop=[];
        proto.traverse(m=>{
          if(m.isLight)drop.push(m);
          if(!m.isMesh||m.isInstancedMesh||!m.material?.isMeshStandardMaterial)return;
          const {color,map,vertexColors,side}=m.material;
          m.material=new T.MeshBasicMaterial({color,map,vertexColors,side,toneMapped:false});
        });
        for(const l of drop)l.removeFromParent();
        classFurnish(proto,R.id);
        R.prototype=proto;
        g.add(proto);
      }else g.add(R.prototype.clone(true));
      info.g=g;
    }
    info.construct=construct;
    const at=(X,Z,h)=>{
      if(Math.abs(X-x)>38||Math.abs(Z-z)>38||h<Math.min(Y,start)-2||h>Y+R.H+1)return null;
      const [u,t]=local(X,Z);
      if(t<-.46||t>depth+deep+.18)return null;
      if(t<depth)return Math.abs(u)<=h0+.15?{u,t,h:floor(t),hall:true}:null;
      if(Math.abs(u)>width*.5+.05)return null;
      const [U,V]=toL(X,Z);
      return {u,t,h:Y+(R.floor(U,V,h-Y)??0),U,V};
    };
    info.at=at;
    info.block=(o,h)=>{
      if(R.seat)return false;
      const {u,t,U,V}=o;
      if(o.hall)return Math.abs(u)>h0-.24&&t>-.12;
      if(t<depth+.38&&Math.abs(u)<(bed?.61:lecture?.92:1.06))return false;
      if(U<R.pad||U>R.W-R.pad||V<R.pad||V>R.D-R.pad)return true;
      if(R.guard)return R.guard(U,V,h-Y);
      return R.solids.some(([l,f,r,b,y])=>U>l&&U<r&&V>f&&V<b&&(y===undefined||h<Y+y));
    };
  }
  for(const [key,R,title,depth] of [['lib_main',read,'厦大图书馆',4.1],['ng_canteen',meal,'南光餐厅',5.96],...['一','二','三','四'].map((n,i)=>['fr_'+(i+1),dorm,'芙蓉'+n+' · 宿舍',6.26])]){
    const b=B[key];if(!b?.door)continue;
    const [x,z]=key==='lib_main'?[190,231.25]:b.door,h=ctx.ground(x,z)+.12;
    attach(R,title,x,z,b.face,h,depth,h+(R===dorm?3.12:R===meal?.26:.14),b);
  }
  if(B.jg_c)for(const d of [-1,1]){
    const b=B.jg_c,a=b.face+d*Math.PI/2,[x,z]=toWorld(...b.c,a,0,31.5);
    const h=ctx.ground(x,z)+.14;
    attach(lec,'嘉庚三 · 阶梯教室',x,z,a,h,9.2,Math.max(4.25,h-.16),b,.85,1);
  }
  ctx.placeSchoolRoom=(id,name,u,v,angle=0)=>{
    const s=ctx.firstSchool,[x,z]=s.world(u,v);
    attach(study.school[id],name,x,z,s.yaw+angle,s.Y+.035,0,s.Y+.035,null,s.sx,s.sz);
  };
  const find=(x,z,y)=>{
    for(const d of doors){const o=d.at(x,z,y);if(o)return {d,o};}
  };
  // 自动铺设校道时让开各处门厅，不把路树种到上课座位上。
  ctx.keepCampusClear=(x,z)=>doors.some(d=>{
    if(Math.abs(x-d.x)>37||Math.abs(z-d.z)>37)return false;
    const [u,t]=d.local(x,z);
    return t>=-6&&t<d.depth+d.R.D+3&&Math.abs(u)<(t<=0?3.6:d.R.W*.52+2);
  });
  ctx.onCampusThreshold=(x,z,h)=>!!find(x,z,h);
  ctx.surfaces.push((x,z,y)=>find(x,z,y)?.o.h??null);
  ctx.blockers.push((x,z,y)=>{const r=find(x,z,y);return r&&r.d.block(r.o,y)});
  ctx.freeZones.push((x,z,y)=>!!find(x,z,y));
  function update(P){
    for(const d of doors){
      const show=Math.abs(P.x-d.x)<55&&Math.abs(P.z-d.z)<55&&Math.abs(P.y-d.Y)<33;
      if(!d.root&&show)d.construct();
      if(d.root)d.root.visible=show;
    }
    const here=find(P.x,P.z,P.y);
    for(const R of rooms){
      const d=here?.d,on=d?.R===R&&!here.o.hall;
      if(on){
        Object.assign(R,{grp:d.g,Y0:d.Y,toL:d.toL,toW:d.toW,yaw:d.a,bname:d.title});
        if(!R.inside)R.onEnter?.(R);
      }else if(R.seat)R.seat=null;
      R.inside=on;
    }
  }
  return {update,doors};
}

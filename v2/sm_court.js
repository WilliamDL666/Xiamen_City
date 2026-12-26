// SM 二期花园广场。以圆楼中心为原点，y 为楼面相对标高。
import {fitout} from './arcade_kit.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';

// 外壳的两档 GLB 都按材质合批过。加载后只剔除两座首层玻璃盒及屋面，保留门厅和上层天桥。
function removeLinks(lod,ox,oz){
  lod?.traverse(o=>{
    if(!o.isMesh||!/^(sm2_clear|roof)(?:\.|_|$)/.test(o.material?.name))return;
    const g=o.geometry,p=g.getAttribute('position'),index=g.index;
    if(!index)return;
    const link=i=>{
      if(p.getY(i)>4.63)return 0;
      const x=p.getX(i)-ox,z=p.getZ(i)-oz;
      if(x>=-55.55&&x<=-31.95&&z>=-24.05&&z<=-16.95)return 1;
      if(x>=1.75&&x<=8.25&&z>=-45.35&&z<=-36.95)return 2;
      return 0;
    };
    const keep=[];
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2),id=link(a);
      if(!id||link(b)!==id||link(c)!==id)keep.push(a,b,c);
    }
    if(keep.length!==index.count)g.setIndex(keep);
  });
}

const navy='#203447',cream='#fff9d8',gold='#dfae6e',stone='#e1d7c8';
const red='#a13736',blue='#19558c',honey='#996124';
const rad=Math.PI/180;
const westAngle=-120*rad;
const entrances=[
  [-55,-20.5,90*rad,red,'红宝石　｜　运动潮流','出门  ·  黄宝石中庭'],
  [38.49*Math.sin(westAngle),38.49*Math.cos(westAngle),westAngle,honey,'黄宝石　｜　精品中庭','出门  ·  红宝石美食'],
  [5,-44.8,0,blue,'蓝宝石　｜　影城潮玩','出门  ·  黄宝石中庭'],
  [5,-37.78,Math.PI,honey,'黄宝石　｜　中央大厅','出门  ·  蓝宝石影城']
];
export function courtyard(ctx,inner,base,toL,Y0,ox,oz){
  removeLinks(ctx.scene.getObjectByName('tripo:sm2'),ox,oz);
  const T=ctx.THREE,q=fitout(T,inner,'二期 · 花园广场',base);
  // 门轴正向朝室外，门楣与侧窗固定，自动门沿立面收进两边。
  const doors=entrances.map(([x,z,a,col,title,back])=>{
    const nx=Math.sin(a),nz=Math.cos(a);
    const pos=(u,d)=>[x+u*nz+d*nx,z-u*nx+d*nz];
    const box=(u,y,d,w,h,t,c)=>{
      const [X,Z]=pos(u,d);
      q.box(X,y,Z,w,h,t,c,a);
    };
    const mark=(d,h,w,s,rev=false)=>{
      const [X,Z]=pos(0,d);
      q.sign(X,h,Z,w,.63,s,rev?navy:col,'#fffcec',rev?a+Math.PI:a);
    };
    for(const s of [-1,1]){
      box(2.56*s,.03,-.22,.72,3.94,1.42,navy);
      box(2.56*s,.09,.5,.61,3.8,.049,stone);
      box(2.56*s,.09,.532,.09,3.71,.027,gold);
      box(2.56*s,.48,.56,.133,2.34,.047,cream);
      box(1.81*s,.07,-.05,.83,2.98,.114,'#526f7e');
      for(const k of [1.43,2.19])box(k*s,.06,.018,.054,2.98,.067,gold);
      box(1.81*s,.49,.038,.715,1.79,.023,'#648490');
      box(1.81*s,1.08,.067,.717,.091,.028,cream);
      box(2.61*s,.049,.62,.72,.27,.22,navy);
    }
    box(0,.018,-.1,4.57,.051,2.86,'#61717e');
    box(0,2.94,-.17,6.09,1.12,1.59,navy);
    box(0,3.14,.619,5.89,.68,.04,col);
    box(0,3.91,.54,7.19,.23,2.34,stone);
    box(0,3.884,1.64,7.21,.16,.17,gold);
    box(0,3.87,1.52,6.97,.05,.12,cream);
    for(let i=-5;i<=5;i++)box(i*.603,3.83,1.08,.081,.09,.86,navy);
    box(0,2.94,.665,5.78,.063,.066,cream);
    mark(.648,3.15,5.37,title);mark(-.981,3.07,4.56,back,true);
    for(let j=0;j<9;j++)box(0,.068,.16+j*.128,3.66,.007,.027,'#3e4e5b');
    return {x,z,a,nx,nz,pos,t:0};
  });

  // 把旧玻璃盒下面露出的草皮做成齐平的广场石材。保留横穿广场的步行路线。
  function paving(x,z,n,m){
    q.box(x,.012,z,n,.011,m,'#958e84');
    const pavers=['#d8d4cb','#d5cfc4','#e2dacf','#d9d7d2'];
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const edge=(n>m?j===0||j===m-1:i===0||i===n-1);
      q.box(x+(i+.5-n/2),.022,z+(j+.5-m/2),.983,.017,.983,edge?'#8b989f':pavers[(i*17+j*7+i*j)%4]);
    }
    for(const s of [-1,1]){
      if(n>m)q.box(x,.04,z+s*(m*.5-1.08),n,.004,.116,gold);
      else q.box(x+s*(n*.5-1.08),.04,z,.116,.004,m,gold);
    }
  }
  paving(-43.56,-20.5,23,8);paving(5,-41.24,7,8);
  // 中轴地面嵌饰，避免在树池和门口叠放大型家具。
  for(let j=0;j<24;j++){
    const a=j*Math.PI/12;
    q.box(-44+1.82*Math.sin(a),.043,-20.5+1.82*Math.cos(a),.49,.003,.12,navy,a);
  }
  for(let j=0;j<8;j++){
    const a=j*Math.PI*.25;
    q.box(-44+.89*Math.sin(a),.044,-20.5+.89*Math.cos(a),.23,.003,1.23,j%2?gold:'#537789',a);
  }
  const root=q.flush();
  const leaf=kitchen(T);
  for(const s of [-1,1]){
    leaf.box(s*.692,.069,0,.061,2.905,.067,navy);
    leaf.box(s*.36,1.02,.039,.12,.086,.019,cream);
  }
  for(const h of [.079,2.898])leaf.box(0,h,0,1.439,.087,.08,navy);
  leaf.box(0,1.09,0,1.421,.072,.077,gold);
  const frame=leaf.mesh(true);
  const rails=new T.InstancedMesh(frame.geometry,frame.material,8);
  const panes=new T.InstancedMesh(new T.PlaneGeometry(1.42,2.84).translate(0,1.49,0),
    new T.MeshBasicMaterial({color:0x93d4f4,transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide}));
  panes.renderOrder=4;root.add(rails,panes);
  const M=new T.Matrix4();
  const set=(door,j)=>{
    for(const s of [-1,1]){
      const [x,z]=door.pos(s*(.714+door.t*1.44),.163);
      M.makeRotationY(door.a).setPosition(x,0,z);
      for(const m of [rails,panes])m.setMatrixAt(2*j+(s>0?1:0),M);
    }
  };
  doors.forEach(set);
  function update(dt){
    const P=ctx.__P;if(!P)return;
    const [x,z]=toL(P.x,P.z);
    let dirty=false;
    for(let j=0;j<doors.length;j++){
      const d=doors[j],r=Math.hypot(d.x-x,d.z-z);
      const on=Math.abs(P.y-Y0)<2.2 && r<4.15;
      const next=on?Math.min(1,d.t+dt*3.7):Math.max(0,d.t-dt*2.9);
      if(next!==d.t){d.t=next;set(d,j);dirty=true;}
    }
    if(dirty)rails.instanceMatrix.needsUpdate=panes.instanceMatrix.needsUpdate=true;
  }
  // 楼上有桥，桥下是室外。门架外固定玻璃不能穿过，中央留出双向通行宽度。
  function block(x,z,yr){
    if(yr< -1.1||yr>2.65||x< -57||x>10||z< -46.4||z> -15)return null;
    for(const d of doors){
      const dx=x-d.x,dz=z-d.z,v=dx*d.nx+dz*d.nz,u=dx*d.nz-dz*d.nx;
      if(Math.abs(v)<1.36&&Math.abs(u)<2.94)return Math.abs(u)>1.37;
    }
    if(x> -54.98&&z> -44.78&&Math.hypot(x,z)>38.65)return false;
    return null;
  }
  return {update,block};
}

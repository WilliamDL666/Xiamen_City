import {plazaTree} from './xmu_grounds.js?v=1012';
import {furongGarden} from './furong_garden.js?v=1012';
// 思明校区。建南楼群与上弦场实景 https://news.xmu.edu.cn/info/1811/481661.htm
// 原模型的窗洞、梁柱和台基为基准。新增饰面、红木窗棂和石檐，不重叠原来的碰撞墙。
const legacy=new URLSearchParams(location.search).has('oldxmudetail');
const ivory='#e8dbc3', stone='#c7b59a', red='#943c2c', wood='#642c24', green='#2f665b', brass='#d79b4e';
function details(ctx,parent,name,range) {
  const T=ctx.THREE, obj=new T.Object3D(), buckets=new Map();
  function put(key,x,y,z,w,h,d,color,ry=0,rz=0,rx=0){
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz,'YXZ');obj.updateMatrix();
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push([obj.matrix.clone(),color]);
  }
  const box=(...a)=>put('box',...a), leaf=(...a)=>put('leaf',...a);
  const glow=(...a)=>put('lit',...a);
  const group=new T.Group();group.name=name;parent.add(group);
  function finish(){
    const night=[];
    for(const [k,batch] of buckets){
      const geom=k==='leaf'?new T.IcosahedronGeometry(.5,0):new T.BoxGeometry();
      const mat=k==='lit'?new T.MeshBasicMaterial():new T.MeshStandardMaterial({roughness:.85});
      mat.userData.toy=true;
      if(k!=='lit')night.push(mat);
      const mesh=new T.InstancedMesh(geom,mat,batch.length);
      batch.forEach(([matrix,hex],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(hex));});
      mesh.computeBoundingSphere();mesh.receiveShadow=true;group.add(mesh);
    }
    ctx.onTod.push(t=>{for(const m of night)m.emissive.set('#d19765').multiplyScalar(.09*t.night);});
    const center=new T.Vector3();
    group.getWorldPosition(center);
    ctx.onFrame.push(()=>{if(ctx.camera)group.visible=ctx.camera.position.distanceToSquared(center)<range*range;});
  }
  function label(x,y,z,w,h,title){
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=160;
    const p=canvas.getContext('2d');
    p.fillStyle='#6d3027';p.fillRect(0,0,1024,160);p.strokeStyle='#dda657';p.lineWidth=4;
    p.strokeRect(9,9,1006,142);p.strokeRect(17,17,990,126);
    p.textAlign='center';p.textBaseline='middle';p.font='bold 102px KaiTi,STKaiti,serif';
    p.fillStyle='#ffe3a2';p.fillText(title,512,82,946);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const plaque=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
    plaque.position.set(x,y,z);group.add(plaque);
  }
  function planter(x,y,z,width){
    box(x,y+.31,z,width,.62,1.1,stone);box(x,y+.59,z,width+.11,.11,1.18,ivory);
    for(let i=0;i<width*2;i++){
      const u=x-width/2+.26+.5*i;
      leaf(u,y+.82,z,.95,.72,1.11,i%2?'#427a36':'#407346',i*2.1);
      for(let j=0;j<6;j++){
        const a=j*2.4+i;
        leaf(u+.31*Math.cos(a),y+1.05+.08*Math.sin(3*a),z+.45*Math.sin(a),.24,.2,.28,
          ['#e94f74','#ff8597','#dd3681'][j%3],a);
      }
    }
  }
  return {box,leaf,glow,label,planter,finish};
}

function facade(ctx,building,id) {
  const {box,glow,label,planter,finish}=details(ctx,building.root,id,305);
  function windows(x0,x1,cols,y,n,floorZ,width,height,spacing,arch){
    for(let col=0;col<cols;col++){
      const x=x0+(x1-x0)*(col+.5)/cols;
      for(let j=0;j<n;j++){
        const b=y+spacing*j, z=floorZ+.089, arched=arch&&j===n-1;
        const top=height-(arched?width*.5:0);
        box(x,b-.06,z+.08,width+.45,.14,.34,ivory);
        box(x,b-.18,z-.02,width+.24,.08,.18,stone);
        box(x,b+top*.68+.05,z,width,.085,.081,red);
        for(const side of [-1,1]){
          box(x+side*width*.49,b+top/2,z,.092,top,.094,wood);
          box(x+side*width*.24,b+top/2,z,.038,top,.06,red);
        }
        box(x,b+height*.5,z,.103,height,.084,red);
        if(arched){
          for(let a=0;a<9;a++){
            const ang=Math.PI*(a+.5)/9;
            box(x+.5*width*Math.cos(ang),b+top+.5*width*Math.sin(ang),z,
              .10,.19*width,.08,red,0,ang);
          }
          box(x,b+height+.16,z,.22,.32,.29,ivory);
        }else box(x,b+height,z,width+.08,.115,.12,wood);
      }
    }
  }
  if(id==='jn_hall'){
    windows(-8,8,5,9.6,5,33.8,1.3,2,3.15,true);
    for(const side of [-1,1]){
      windows(side*8,side*20.6,4,9.5,2,33.8,1.25,1.9,2.9,false);
      windows(side*11,side*20.6,3,2.3,2,33.8,1.2,2,3.2,false);
      windows(side*20.6,side*25.8,2,2.3,2,29.4,1.2,2,3.4,false);
      for(const x of [7.93,20.47]){
        const h=x<8?15.7:13.25,b=x<8?9:1.54;
        box(side*x,b+h/2,33.99,.37,h,.39,ivory);
        for(let i=0;i<h/.64;i++)box(side*x,b+i*.64,34.03,.49,.13,.44,stone);
      }
      planter(side*16,.03,34.82,6);
      for(const x of [9,3]){
        box(side*x,6.92,32.14,.12,2,.12,wood);
        glow(side*x,5.83,32.14,.5,.73,.5,'#ffdf99');
        for(const y of [5.46,6.2])box(side*x,y,32.14,.62,.11,.62,brass);
      }
      for(const x of [1.63,4.92,7.08])box(side*x,3.23,30.72,.125,3.46,.115,red);
    }
    for(let i=0;i<8;i++){
      const x=-10.5+i*3;
      for(const y of [1.8,2.04,7.26,7.63])box(x,y,33.3,1.22,.14,1.22,stone);
      for(const s of [-1,1])box(x+s*.59,7.49,33.45,.95,.19,.85,ivory,0,s*.67);
    }
    for(const [width,h,z] of [[22.9,8.1,33.99],[18.5,17.46,35.56],[16.2,24.77,34.23]]){
      box(0,h,z,width,.14,.2,green);
      for(let x=.28-width/2;x<width/2;x+=.49)box(x,h-.16,z-.08,.16,.22,.34,stone);
    }
    box(0,8.42,34.22,8.4,1.36,.32,wood);
    label(0,8.42,34.39,8.26,1.27,'建 南 大 会 堂');
    for(let i=-14;i<=14;i++)box(i*.61,18,34.72,.084,.094,2.09,green,0,0,.55);
  }else{
    // 与 b_jnwing.py 中三段正立面的外缘一致。
    const [half,l,r,z,c0,c1,mid]={
      jn_nanan:[35.7,-25,24,13.9,-6.1,5.6,14.1],
      jn_nanguang:[35.6,-23.6,25.6,13.6,-4.9,7.3,14.5],
      jn_chengzhi:[35.1,-20.6,20.8,14.2,-7,5.6,15.4]
    }[id];
    for(const [a,b] of [[-half,l],[r,half]]){
      windows(a,b,Math.round((b-a)/3.3),1.5,3,z,1.25,2,3.8,true);
      for(const edge of [a+.18,b-.18])box(edge,6.32,z+.1,.38,12,.23,ivory);
    }
    const x=(c0+c1)/2;
    for(let i=-1;i<=1;i++)box(x+i*.86,2.39,mid+.14,.075,3.45,.06,brass);
    box(x,4.98,mid+1.9,5.67,.1,.12,red);
    for(const d of [-1,1])planter(x+d*4.2,0,mid+1.38,2);
  }
  finish();
}

function lakeGarden(ctx){
  const lake=ctx.xmuSwans;if(!lake)return;
  const {lake:ring,center:[cx,cz],level}=lake;
  furongGarden(ctx,ring);
  const parent=new ctx.THREE.Group();parent.position.set(cx,0,cz);ctx.scene.add(parent);
  const {box,leaf,finish}=details(ctx,parent,'芙蓉湖 · 水岸花木',330);
  let walked=0,next=0;
  for(let i=0;i<ring.length;i++){
    const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length],dx=bx-ax,dz=bz-az;
    const len=Math.hypot(dx,dz);if(len<.16)continue;
    const ang=Math.atan2(-dz,dx),xm=(ax+bx)/2-cx,zm=(az+bz)/2-cz;
    box(xm,level+.11,zm,len+.015,.48,.26,'#b0a394',ang);
    box(xm,level+.37,zm,len+.018,.11,.42,ivory,ang);
    while(next<walked+len){
      const t=(next-walked)/len,x=ax+t*dx-cx,z=az+t*dz-cz;
      const d=Math.hypot(x,z)||1,ox=x/d,oz=z/d;
      const u=x+ox*1.45,v=z+oz*1.45,ground=ctx.ground(cx+u,cz+v);
      if(!plazaTree(cx+u,cz+v)&&ground>level+.2&&ground<level+2.2){
        if(Math.floor(next/11)%3===0){
          // 柳条落在树冠边沿，离开天鹅及投喂点。
          box(u,ground+2.1,v,.31,4.3,.34,'#775642',ang);
          for(let j=0;j<9;j++){
            const a=j*2.4+next,r=1.38+.5*Math.cos(j);
            leaf(u+Math.cos(a)*r,ground+4.4+.52*Math.cos(j*1.2),v+Math.sin(a)*r,3.24,2.32,3.2,
              ['#518245','#8da83d','#5c923d'][j%3],a);
          }
          for(let j=0;j<48;j++){
            const a=j*2.4+next,r=2.15+.45*Math.cos(j),h=1.6+.75*Math.cos(j*1.43);
            leaf(u+Math.cos(a)*r,ground+4.05-h*.41,v+Math.sin(a)*r,.25,h,.3,
              j%2?'#70a541':'#9dbd44',a,.21);
          }
        }else{
          for(let j=0;j<15;j++){
            const x1=u+Math.cos(ang)*(j-7)*.25,z1=v-Math.sin(ang)*(j-7)*.25;
            leaf(x1,ground+.28,z1,.94,.8,.91,j%2?'#69883a':'#3b7343',j);
            leaf(x1,ground+.61,z1,.32,.29,.42,j%2?'#ee6b68':'#f4acc2',j);
          }
        }
      }
      next+=11.21;
    }
    walked+=len;
  }
  finish();
}
export function finishCampus(ctx,bld){
  if(legacy)return;
  for(const key of ['jn_hall','jn_nanan','jn_nanguang','jn_chengzhi'])if(bld[key])facade(ctx,bld[key],key);
  lakeGarden(ctx);
  if(ctx.xianchang)grandstand(ctx,ctx.xianchang);
}
function grandstand(ctx,field){
  const {T:crest,aisles}=field.stand;
  // 找中央楼梯右边的连续顶平台。用本局实际标高，避免占住后方下楼梯。
  const i=crest.findIndex(([x])=>x>=286);
  if(i<1||i+1>=crest.length||Math.abs(i-aisles[0])<2)return;
  const [x,z]=crest[i],[nx,nz]=crest[i+1],rot=Math.atan2(z-nz,nx-x);
  const u=x+Math.sin(rot)*2.25,v=z+Math.cos(rot)*2.25,h=field.standAt(u,v);
  if(h==null)return;
  const parent=new ctx.THREE.Group();parent.position.set(u,h,v);parent.rotation.y=rot;ctx.scene.add(parent);
  const {box,label,finish}=details(ctx,parent,'上弦场 · 题字石栏',280);
  box(0,.43,0,10.8,1.42,.48,stone);
  box(0,1.17,0,11.08,.16,.7,ivory);
  box(0,.08,0,11,.2,.58,ivory);
  label(0,.68,.247,5.33,.88,'上 弦 场');
  for(const sign of [-1,1]){
    for(const ix of [2.85,5.18]){
      box(sign*ix,.62,0,.31,1.54,.67,ivory);
      box(sign*ix,1.44,0,.46,.16,.77,stone);
    }
    for(let m=0;m<6;m++)box(sign*(3.19+.33*m),.59,.27,.125,.61,.09,ivory);
  }
  ctx.blockers.push((px,pz,y)=>{
    const dx=px-u,dz=pz-v;
    return Math.abs(dx)<6&&Math.abs(dz)<3&&y<h+1.26&&y>h-1.27&&
      Math.abs(dx*Math.cos(rot)-dz*Math.sin(rot))<5.62&&Math.abs(dx*Math.sin(rot)+dz*Math.cos(rot))<.49;
  });
  finish();
}

export function dressLobby(bx){
  if(legacy)return;
  const gold='#d9ad68',timber='#774232',panel='#965644';
  // 正厅节目单两边的木质墙裙、细格栅和壁灯，原三扇大门及侧走道保持畅通。
  bx(-11.6,11.6,1.58,2.47,16.76,16.87,timber);
  bx(-11.6,11.6,2.4,2.47,16.87,16.98,gold);
  for(let i=-20;i<=20;i++)bx(i*.56-.026,i*.56+.026,1.61,2.4,16.87,16.93,panel);
  for(const s of [-1,1]){
    const a=s*3.29;
    bx(a-.074,a+.074,2.51,6.28,16.77,16.985,timber);
    bx(a-.025,a+.025,2.51,6.28,16.97,17.01,gold);
    for(let j=0;j<10;j++){
      const x=s*(3.7+j*.269);
      bx(x-.055,x+.055,2.48,6.53,16.77,16.93,timber);
    }
    for(const x of [s*4.93,s*10.55]){
      bx(x-.22,x+.22,3.44,4.93,16.89,17.07,timber);
      bx(x-.16,x+.16,3.6,4.8,17.06,17.36,'#ffdb8c','lit');
      for(const y of [3.56,4.78])bx(x-.22,x+.22,y,y+.063,17.05,17.4,gold);
    }
    // 从两侧走道都能看到对应门框。红漆格扇折到墙边，保留原走道净宽。
    for(const x of [11.63,14.37]){
      const p=s*x;
      bx(p-.12,p+.12,1.56,4.81,16.77,16.99,timber);
      for(const y of [1.75,3.9,4.44])bx(p-.15,p+.15,y,y+.064,16.93,17.04,gold);
    }
    const center=s*13;
    bx(center-1.72,center+1.72,4.63,4.97,16.77,17.04,timber);
    bx(center-1.75,center+1.75,4.98,5.06,16.77,17.09,gold);
    for(let k=0;k<5;k++){
      const x=s*(6.67+.65*k);
      bx(x-.29,x+.29,2.9,5.93,16.77,16.9,k%2?panel:timber);
      bx(x-.025,x+.025,3.15,5.65,16.9,16.98,gold);
    }
    const edge=s*1.42;
    bx(edge-.03,edge+.03,1.561,1.569,18.6,29.9,gold);
    for(const z of [20.5,26]){
      const x=s*7;
      bx(x-.61,x+.61,1.54,2.5,z-.61,z+.61,timber);
      bx(x-.64,x+.64,2.44,2.52,z-.64,z+.64,gold);
    }
    // 观众厅侧墙朱红窗棂和原舞台镜框的金色压线。
    for(let j=0;j<8;j++){
      const z=16.3-4.225*(j+.5),x=s*20.48;
      for(const off of [-.74,0,.74])bx(x-.046,x+.046,3.55,5.7,z+off-.04,z+off+.04,red);
      bx(x-.05,x+.05,4.96,5.05,z-.8,z+.8,wood);
      for(const off of [-.85,0,.85])bx(x-.046,x+.046,8.1,12.7,z+off-.04,z+off+.04,red);
      for(const y of [8.1,9.56,11.08,12.6])bx(x-.05,x+.05,y,y+.09,z-.9,z+.9,wood);
    }
    const x=s*10.34;
    bx(x-.16,x+.16,1.33,10.85,-17.22,-17.11,timber);
    for(const dx of [-.19,.19])bx(x+dx-.036,x+dx+.036,1.33,10.85,-17.19,-17.08,gold);
  }
  bx(-10.42,10.42,10.68,10.88,-17.24,-17.06,timber);
  for(const y of [2.52,6.22])bx(-3.35,3.35,y,y+.1,16.76,17,timber);
  bx(-6.25,6.25,6.45,6.62,16.76,17.13,timber);
  bx(-6.27,6.27,6.41,6.46,16.9,17.11,gold);
}

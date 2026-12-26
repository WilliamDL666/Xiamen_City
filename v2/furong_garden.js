// 依据厦大建筑学院的船形湖心岛与后勤集团的风铃木补植资料设计，保留原湖岸和桥头。
// https://archt.xmu.edu.cn/info/1161/11813.htm  https://hqjt.xmu.edu.cn/info/3171/278212.htm
import {masonry} from './coast_batch.js?v=1012';
import {newFurong} from './xmu_grounds.js?v=1012';

const {PI,cos,sin,hypot}=Math;
function polygonAt(x,z,ring){
  let ok=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j];
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)ok=!ok;
  }
  return ok;
}
function stone(T){
  const cv=document.createElement('canvas');cv.width=cv.height=512;
  const g=cv.getContext('2d');
  g.fillStyle='#a08c82';g.fillRect(0,0,512,512);
  for(let i=0;i<8;i++)for(let j=-1;j<4;j++){
    const x=(i%2)*64+j*128,y=i*64;
    g.fillStyle=['#dcc4ae','#ead5bc','#e2cdb6','#e5d0be'][(31+i*7+j*j+i*j)%4];
    g.fillRect(x+1,y+1,127,63);g.fillStyle='#fff5d687';g.fillRect(x+1,y+1,127,1);
  }
  for(let i=0;i<6500;i++){
    g.fillStyle=i%3?'#68554222':'#fffaf940';g.fillRect(256+256*sin(i*19),256+256*cos(i*11.28),1.43,1.43);
  }
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
  const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide});mat.userData.toy=true;return mat;
}
export function furongGarden(ctx,shore){
  if(!newFurong||!shore?.length)return;
  const nearest=(a,b)=>shore.reduce((k,[x,z],i)=>hypot(x-a,z-b)<hypot(shore[k][0]-a,shore[k][1]-b)?i:k,0);
  const from=nearest(395.5,358.6),to=nearest(392.1,357.2);
  const rim=shore.slice(from,to+1);
  if(rim.length<19||!polygonAt(389,370,rim))return;
  const T=ctx.THREE,root=new T.Group(),y=2.093;
  root.name='芙蓉湖 · 湖心岛';ctx.scene.add(root);
  // 城市岸线默认12米统一铺装。沿原岸线裁一张带收边的步道，花池均在步道上另起石沿。
  ctx.plazas.push({ch:'side',clear:true,rings:[rim],bb:[355,346,428,401]});
  const q=masonry(ctx,root,'芙蓉湖 · 风铃花园与树池'),{beam,face,pole,orb,box}=q;
  const tri=p=>T.ShapeUtils.triangulateShape(p.map(([x,z])=>new T.Vector2(x,z)),[]);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(rim.flatMap(([x,z])=>[x,y,z]),3));
  g.setAttribute('uv',new T.Float32BufferAttribute(rim.flatMap(([x,z])=>[(x*.91+z*.414)/5.6,(z*.91-x*.414)/5.6]),2));
  g.setIndex(tri(rim).flatMap(([i,j,k])=>[k,j,i]));g.computeVertexNormals();
  const walk=new T.Mesh(g,stone(T));walk.name='芙蓉桥头 · 花岗石步道';walk.receiveShadow=true;root.add(walk);
  for(let i=1;i<rim.length;i++){
    const [x,z]=rim[i-1],[a,b]=rim[i];
    beam([x,y-.068,z],[a,y-.068,b],.44,'#ebd9bb',.11,.19);
    beam([x,y-.275,z],[a,y-.275,b],.33,'#ac8a70',.08,.35);
  }
  const beds=[];
  function garden(points){
    const outline=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),true);
    const ring=outline.getPoints(55).slice(0,-1).map(p=>[p.x,p.z]);
    beds.push(ring);
    const pt=(i,h)=>[ring[i][0],y+h,ring[i][1]];
    for(const [a,b,c] of tri(ring))face([pt(c,.135),pt(b,.135),pt(a,.135)],'#78a849',.14);
    for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length;
      beam(pt(i,.078),pt(j,.078),.205,'#a17056',.08,.16);
      beam(pt(i,.189),pt(j,.189),.248,'#f0dcb9',.16,.069);
      if(i%11<5){
        const [x,z]=ring[i],dx=ring[j][0]-x,dz=ring[j][1]-z;
        const n=hypot(dx,dz)||1,u=x-.53*dz/n,v=z+.53*dx/n;
        if(!polygonAt(u,v,ring))continue;
        orb(u,y+.33,v,.66,.335,.59,i%2?'#489345':'#367542',.17);
        orb(u,y+.54,v,.345,.21,.327,i%3?'#f89583':'#ffce60',.31);
      }
    }
  }
  garden([[362,358],[367,353],[374,354],[385,362],[384,366],[377,373],[368,372],[363,368]]);
  garden([[378,380],[387,375.6],[392,379.5],[398,389.5],[395,391.6],[385,389.4]]);
  garden([[395,369],[402,365],[415,370],[421,375],[416,380],[405,384],[398,380]]);
  // 岛上12棵高低各异的风铃木，避开入岛桥、观湖入口与环湖步行带。
  const trees=[[366,361],[372,357],[379,363],[372,369],[383,382],[388,386],[393,388.4],[400,371],[406,369],[415,374],[410,378],[402,378.7]];
  for(const [i,[x,z]] of trees.entries()){
    const h=3.5+1.3*cos(i*1.34)+.58,r=.79+h*.116;
    pole(x,y+.177,z,.716,.084,'#826344',.09,16);
    pole(x,y+.238,z,.54,.052,'#684734',.06,14);
    pole(x,y+h*.324,z,.167,h*.593,'#694634',.11,8,.109);
    for(let j=0;j<5;j++){
      const a=i+j*2.399,d=j===4?.13:r*.74,u=x+cos(a)*d,v=z+sin(a)*d;
      const w=y+h*(j===4?1.115:.86+.1*sin(i+j*7));
      beam([x,y+h*.46,z],[u,w,v],.134,'#875939',.13);
      orb(u,w,v,r*.83,r*.658,r*.842,j%2?'#378651':'#559b46',.153,1,a);
      for(let k=0;k<3;k++){
        const t=a+k*2.18;
        orb(u+r*.467*cos(t),w+r*(k===0?.45:.31),v+r*.49*sin(t),r*.495,r*.372,r*.472,
          i%3===1?['#e76890','#ed96af','#f5c1c8'][k]:['#4d8943','#98be4a','#72b64c'][k],.196,0,t);
      }
    }
    ctx.addObs?.(x,z,.29,h);
  }
  // 桥头至观湖台的小广场，中间的嵌铜花纹与同心圆都贴地，不阻挡步行。
  const X=390,Z=371;
  function p(a,r,h=.015){return [X+cos(a)*r,y+h,Z+sin(a)*r];}
  for(let i=0;i<72;i++){
    const a=i*PI/36,b=a+PI/36;
    for(const r of [2.22,2.44,3.33])face([p(a,r),p(b,r),p(b,r+.105),p(a,r+.105)],r===2.44?'#b58546':'#985e48',.26);
    const L=t=>1.12+.69*cos(t*6);
    face([p(a,.19),p(b,.19),p(b,L(b)),p(a,L(a))],i%12<6?'#c58349':'#b46a46',.23);
  }
  for(const [x,z,a] of [[368,374.12,-.27],[385,374.18,.52],[410.3,383.95,.33],[401.9,386,-.36],[382,390.44,-.5]]){
    const at=(dx,dz)=>[x+dx*cos(a)+dz*sin(a),z-dx*sin(a)+dz*cos(a)];
    for(const f of [-1,1]){
      const [u,v]=at(f*.92,0);
      box(u,y+.211,v,.131,.427,.59,'#685850',.12,a);
      const [m,n]=at(f*.92,-.28);box(m,y+.65,n,.094,.58,.097,'#794731',.11,a);
    }
    for(let i=-2;i<=2;i++){
      const [u,v]=at(0,.13*i);box(u,y+.435,v,2.63,.087,.116,'#b56035',.15,a);
    }
    const [u,v]=at(0,-.32);for(let j=0;j<3;j++)box(u,y+.646+j*.13,v,2.57,.11,.068,'#9c5938',.15,a);
    for(const t of [-.9,0,.9])ctx.addObs?.(...at(t,0),.44,.98);
  }
  q.finish({shadow:true});
  ctx.surfaces.push((x,z)=>{
    if(x<356||x>427||z<346||z>401||!polygonAt(x,z,rim))return null;
    return y+(beds.some(p=>polygonAt(x,z,p))?.135:0);
  });
  ctx.onFrame.push(()=>{const p=ctx.camera.position;root.visible=(p.x-390)**2+(p.z-370)**2<910**2;});
}

// 五缘湾湿地公园。岸线、园路与水上迷宫共用原始折线，避免小地图、树、人物脚下三套位置。
import {swanLake,lilyPond,paths} from './wuyuan_wetland_data.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';

const TAU=2*Math.PI, deck=2.1, lakeY=.25;
const {sin,cos,hypot}=Math;
const inPark=(x,z)=>x>7770&&x<8780&&z< -7958&&z> -8840;
const eye=[8402.15,-8249.02], enter=[7873.59,-8092.21];
// 与岛北岸线一起裁出水面，先于真实海岸高度和岸线纹理构建。
export function prepareWetland(data){
  for(const ring of [swanLake,lilyPond])if(!data.water.includes(ring))data.water.push(ring);
}

function routeIndex(){
  const cells=new Map(), segments=[], nodes=new Map();
  const key=(x,z)=>Math.floor(x/12)*2048+Math.floor(z/12);
  for(const [id,style,way] of paths)for(let i=1;i<way.length;i++){
    const [x,z]=way[i-1],[u,v]=way[i],len=hypot(u-x,v-z);
    if(len<.03)continue;
    const kind=id===270297782?1:style;
    const a=(u-x)/len,b=(v-z)/len,r=kind===2?.95:kind?1.72:1.92;
    const e={x,z,u,v,a,b,r,len,yaw:Math.atan2(a,b),kind,id};
    segments.push(e);
    for(const [X,Z] of [[x,z],[u,v]]){
      const hash=X+','+Z;
      if(!nodes.has(hash))nodes.set(hash,{x:X,z:Z,r,kind,degree:0});
      const n=nodes.get(hash);n.r=Math.max(n.r,r);n.degree++;
    }
    for(let X=Math.floor((Math.min(x,u)-6)/12);X<=Math.floor((Math.max(x,u)+6)/12);X++)
      for(let Z=Math.floor((Math.min(z,v)-6)/12);Z<=Math.floor((Math.max(z,v)+6)/12);Z++){
        const k=X*2048+Z;if(!cells.has(k))cells.set(k,[]);
        cells.get(k).push(e);
      }
  }
  function covers(x,z,pad=0){
    if(!inPark(x,z))return false;
    if((x-eye[0])**2+(z-eye[1])**2<(6.8+pad)**2||
       (x-enter[0])**2+(z-enter[1])**2<(3.6+pad)**2)return true;
    const near=cells.get(key(x,z));
    if(near)for(const e of near){
      const t=Math.max(0,Math.min(e.len,(x-e.x)*e.a+(z-e.z)*e.b));
      if((x-e.x-e.a*t)**2+(z-e.z-e.b*t)**2<=(e.r+pad)**2)return true;
    }
    return false;
  }
  return {segments,nodes,covers};
}

function drawWater(ctx,root){
  const T=ctx.THREE,p=[],idx=[];
  for(const ring of [swanLake,lilyPond]){
    const base=p.length/3;
    for(const [x,z] of ring)p.push(x,lakeY,z);
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(ring.map(([x,z])=>new T.Vector2(x,z)),[]))
      idx.push(base+a,base+c,base+b);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();
  const m=ctx.waterMat({lake:true,deep:[.018,.149,.157],shallow:[.068,.325,.205],amp:.063,foam:0,graze:.43});
  m.side=T.DoubleSide;
  const water=new T.Mesh(g,m);water.name='天鹅湖与睡莲池';root.add(water);
}

// 一张重复木纹，沿每条桥的法向铺板。窄边压暗、螺帽、钉眼、细木纹和拼缝共用 mipmap。
function timber(T){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const g=canvas.getContext('2d');let seed=202;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  g.fillStyle='#523326';g.fillRect(0,0,512,512);
  for(let i=0;i<8;i++){
    const y=i*64;
    g.fillStyle=['#c08354','#c88b5a','#cb925e','#ba7f52','#be8151'][Math.floor(rand()*5)];
    g.fillRect(0,y+1,512,61);
    g.fillStyle='#ffe296b0';g.fillRect(0,y+1,512,2);
    g.save();g.beginPath();g.rect(0,y+3,512,58);g.clip();
    for(let j=0;j<75;j++){
      const a=rand()*590-80,b=y+rand()*64;
      g.strokeStyle=rand()<.55?'#762c0c22':'#ffe5a22a';g.lineWidth=.5+rand()*1.7;
      g.beginPath();g.moveTo(a,b);g.bezierCurveTo(a+45,b+5,a+120,b-6,a+rand()*430,b+2);g.stroke();
    }
    g.restore();
    for(const x of [17,495])for(const h of [16,47]){
      g.fillStyle='#523120';g.beginPath();g.arc(x,y+h,2.7,0,TAU);g.fill();
      g.fillStyle='#ffd596';g.fillRect(x-1,y+h-1,2,1.5);
    }
  }
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.wrapT=T.RepeatWrapping;t.anisotropy=4;
  return t;
}

function boardwalk(ctx,root,index,lights,lod,tints){
  const T=ctx.THREE, p=[],uv=[],idx=[],chunks=new Map();
  function kit(x,z){
    const key=Math.floor((x-7870)/80)*2048+Math.floor((z+8169)/80);
    if(!chunks.has(key))chunks.set(key,kitchen(T));
    return chunks.get(key);
  }
  for(const {x,z,u,v,a,b,len,r,yaw,kind} of index.segments){
    const w=2*r,X=(x+u)/2,Z=(z+v)/2,t=kind ? .22 : .065,k=kit(X,Z);
    if(kind)k.box(X,deck-.24,Z,w,.21,len+.06,'#704536',yaw);
    const j=p.length/3;
    for(const [d,h] of [[-r,-t],[r,-t],[r,len+t],[-r,len+t]]){
      p.push(x+a*h+b*d,deck,z+b*h-a*d);
      uv.push((d/r+1)/2,h/1.53);
    }
    idx.push(j,j+2,j+1,j,j+3,j+2);

    for(const s of [-1,1]){
      const edge=(r-.04)*s;
      k.box(X+b*edge,deck-.056,Z-a*edge,.13,.12,len+.04,kind?'#855238':'#b59f78',yaw);
      if(!kind)continue;
      // 每段栏杆在端头回缩，给真实十字路口、丁字口和拐角留出位置。
      const first=Math.max(r+.08,6.8-hypot(x-eye[0],z-eye[1]),3.6-hypot(x-enter[0],z-enter[1]));
      const last=Math.max(r+.08,6.8-hypot(u-eye[0],v-eye[1]),3.6-hypot(u-enter[0],v-enter[1]));
      const left=len-first-last,shift=(first-last)/2;
      if(left>.1){
        const cnt=Math.ceil(left/3.3);
        k.box(X+b*edge+a*shift,deck+.81,Z-a*edge+b*shift,.115,.083,left,'#a76438',yaw);
        k.box(X+b*edge+a*shift,deck+.41,Z-a*edge+b*shift,.045,.048,left,'#534138',yaw);
        for(let i=0;i<=cnt;i++){
          const d=first+left*i/cnt;
          const ex=x+a*d+b*edge,ez=z+b*d-a*edge;
          k.box(ex,.13,ez,.142,2.92,.142,'#66432f',yaw);
          if(i===0||i===cnt)k.box(ex,3.045,ez,.17,.045,.17,'#bb8a56',yaw);
          if(!i&&s===1)lights.box(ex,2.99,ez,.156,.056,.156,'#ffe5a1',yaw);
        }
      }
    }
  }
  for(const {x,z,r,kind} of index.nodes.values()){
    kit(x,z).tube(x,deck-(kind ? .25 : .065),z,r,kind ? .244 : .059,kind?'#b37b4d':'#c9895b',8);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const m=new T.MeshLambertMaterial({map:timber(T),side:T.DoubleSide});
  m.userData.noToy=true;
  m.emissiveMap=m.map;m.emissive.setRGB(.18,.14,.105);
  const walk=new T.Mesh(g,m);walk.name='园路 · 木栈迷宫 · 观鸟桥';walk.receiveShadow=true;
  root.add(walk);
  // 远景只留木栈道主面，桥柱与栏杆分格剔除。
  for(const part of chunks.values()){
    const m=part.mesh(true),s=m.geometry.boundingSphere;
    root.add(m);lod.push([m,s.center,180+s.radius]);tints.push(m.material);
  }
}

// 观鸟台上留出完整临水视线，亭顶屋脊微翘，坐凳沿南侧布置。
function buildings(k,lamp){
  function deckBase(x,z,r){
    k.tube(x,deck-.28,z,r,.293,'#c58a56',32);
    k.tube(x,deck-.255,z,r+.04,.094,'#633d32',32);
    for(let i=0;i<16;i++){
      const a=i*TAU/16;
      k.tube(x+cos(a)*(r-.25),0,z+sin(a)*(r-.25),.138,deck-.2,'#654233',8);
    }
    for(let d=.08;d<r-.06;d+=.24)for(const s of [1,-1])
      k.box(x,deck+.013,z+s*d,2*Math.sqrt(r*r-d*d),.003,.015,'#77412a');
  }
  deckBase(...eye,6.8);deckBase(...enter,3.6);
  function pavilion(x,z,r){
    const at=(a,d,h)=>[x+cos(a)*r*d,deck+h,z+sin(a)*r*d];
    for(let i=0;i<6;i++){
      const a=i*TAU/6,b=(i+1)*TAU/6;
      const [X,,Z]=at(a,.69,0);
      k.tube(X,deck,Z,.155,3.13,'#92492f');
      k.turn(X,deck,Z,[[.265,0,'#a28871'],[.265,.2,'#cebe9d'],[.19,.34,'#c6b393'],[.162,.39,'#665648']]);
      k.beam(...at(a,.69,2.91),...at(b,.69,2.91),.127,'#76362a');
      k.beam(...at(a,.69,2.32),...at(a+.26,.63,2.91),.066,'#ab5c37');
      k.beam(...at(a,.69,2.32),...at(a-.26,.63,2.91),.066,'#ab5c37');
      k.tube(X,deck+2.5,Z,.174,.074,'#d7a05b');
      const [lx,,lz]=at(a,1,0);
      lamp.oval(lx,deck+2.87,lz,.165,.236,.165,'#ffd392',8);
      k.tube(lx,deck+2.58,lz,.101,.09,'#964428');
      k.tube(lx,deck+3.055,lz,.108,.29,'#964428');
      k.beam(...at(a,1,3.35),...at(a,.69,3.01),.084,'#8d402c');
      for(let j=0;j<8;j++){
        const c=a+(b-a)*j/8,d=a+(b-a)*(j+1)/8;
        const h=q=>3.14+.29*Math.cos(3*q)**6;
        k.panel([at(c,1,h(c)),at(d,1,h(d)),at(d,.71,3.29),at(c,.71,3.29)],j%2?'#235457':'#2d6264');
        k.panel([at(c,.71,3.29),at(d,.71,3.29),at(d,.19,4.37),at(c,.19,4.37)],j%2?'#23565c':'#317076');
        k.beam(...at(c,1,h(c)),...at(d,1,h(d)),.068,'#ce8c48',5);
        if(j===0)k.beam(...at(c,.71,3.32),...at(c,.19,4.41),.071,'#84a99b');
      }
    }
    k.turn(x,deck,z,[[r*.21,4.33,'#183c48'],[r*.21,4.45,'#407475'],[.1,4.84,'#305257'],[.12,4.92,'#ffb956'],[0,5.35,'#f6b95e']],6);
    for(let i=0;i<3;i++){
      const a=TAU*(i+.5)/6;
      k.bench(x+cos(a)*r*.53,deck+.02,z+sin(a)*r*.53,r*.5,Math.PI*.5-a);
    }
  }
  pavilion(eye[0],eye[1],5.2);
  const [x,z]=enter;
  const yaw=-.647;
  // 西入口楣架
  for(const side of [-1,1]){
    const x0=x+side*cos(yaw)*2.05,z0=z-side*sin(yaw)*2.05;
    k.box(x0,deck,z0,.26,3.61,.26,'#734532',yaw);
    k.box(x0,deck,z0,.47,.55,.47,'#b9a789',yaw);
    k.tube(x0,5.62,z0,.21,.068,'#e9b659',8);
    lamp.oval(x0+sin(yaw)*.35,4.81,z0+cos(yaw)*.35,.17,.28,.17,'#ffe1a5',8);
    k.beam(x0,5.35,z0,x0+sin(yaw)*.35,5,z0+cos(yaw)*.35,.035,'#85482f');
  }
  // 雕木花箱与带状花境衔接。
  for(const s of [1,-1]){
    const X=x+cos(yaw)*2.66*s+sin(yaw)*.32,Z=z-sin(yaw)*2.66*s+cos(yaw)*.32;
    k.box(X,deck,Z,.76,.53,1.42,'#995932',yaw);
    for(const h of [.08,.45])k.box(X,deck+h,Z,.79,.04,1.45,'#c98e58',yaw);
    k.box(X,deck+.52,Z,.67,.07,1.32,'#64372a',yaw);
    for(let i=0;i<7;i++){
      const A=X+sin(yaw)*(.18*i-.54),B=Z+cos(yaw)*(.18*i-.54);
      k.oval(A,deck+.71,B,.31,.24,.25,'#4b9046',6);
      k.oval(A+.16*cos(i*4),deck+.91+.08*sin(i*3),B,.14,.121,.14,i%2?'#f58e92':'#d13966',6);
    }
  }
  k.box(x,5.34,z,5.54,.195,.31,'#643927',yaw);
  k.box(x,5.53,z,5.67,.074,.37,'#ce9d5d',yaw);
  k.box(x,4.54,z,3.42,.805,.21,'#ab8855',yaw);
  for(const a of [yaw,yaw+Math.PI])
    k.sign(x+sin(a)*.116,4.613,z+cos(a)*.116,3.26,.65,'五缘湾 · 水上迷宫','#145656','#fff6cb',a,'WUYUAN BAY    /    WATER MAZE');
  k.box(8402.15,4.32,-8252.15,3.13,.64,.14,'#a8673e');
  for(const X of [8401,8403.3])k.box(X,4.95,-8252.15,.036,.29,.034,'#764326');
  for(const s of [-1,1])k.sign(8402.15,4.41,-8252.15+s*.08,2.92,.48,'天鹅湖 · 观鸟亭','#244b49','#ffedba',s>0?0:Math.PI,'SWAN LAKE    /    BIRD WATCHING');
  for(let i=0;i<32;i++){
    const a=i*TAU/32,b=(i+1)*TAU/32;
    if(Math.abs(cos((a+b)*.5-.21))>.93||Math.abs(cos((a+b)*.5+.22))>.93)continue;
    const [X,Z]=eye,post=t=>[X+6.58*cos(t),Z+6.58*sin(t)];
    const [x0,z0]=post(a),[x1,z1]=post(b);
    for(const [x,z] of [[x0,z0],[x1,z1]])k.tube(x,deck,z,.072,1,'#664332',6);
    for(const y of [deck+.45,deck+.98])k.beam(x0,y,z0,x1,y,z1,.049,'#a76739',6);
  }
}

function populate(ctx,root,index,rand){
  const T=ctx.THREE, tints=[], lod=[], {covers}=index;
  const matrix=new T.Object3D();
  function clusters(build,points,range){
    const kit=kitchen(T);build(kit);const base=kit.mesh(true),buckets=new Map();
    for(const v of points){
      const cell=range<180?62:range>470?340:225;
      const key=Math.floor(v[0]/cell)*1024+Math.floor(v[2]/cell);
      if(!buckets.has(key))buckets.set(key,[]);
      buckets.get(key).push(v);
    }
    tints.push(base.material);
    for(const list of buckets.values()){
      const m=new T.InstancedMesh(base.geometry,base.material,list.length);
      list.forEach(([x,y,z,s,a],i)=>{
        matrix.position.set(x,y,z);matrix.rotation.y=a;matrix.scale.setScalar(s);matrix.updateMatrix();m.setMatrixAt(i,matrix.matrix);
      });
      m.computeBoundingSphere();root.add(m);
      lod.push([m,m.boundingSphere.center,range+m.boundingSphere.radius,m.count]);
    }
  }
  const reeds=[],lotus=[],trees=[],shrub=[],grove=[],marsh=[],flower=[];
  // 岛北路网比园林稍后载入。保留贴着水岸的六段车道净空，坐标来自 gaoqi_roads.json。
  const lanes=[
    [[7862,-8106],[7868,-8114],[7877,-8134]],
    [[8357,-8664],[8367,-8649],[8368,-8632],[8336,-8610]],
    [[8330,-8662],[8364,-8675],[8387,-8685],[8458,-8711],[8491,-8728],[8507,-8741]],
    [[8507,-8741],[8521,-8753],[8535,-8762],[8548,-8766],[8574,-8766]],
    [[8572,-8769],[8546,-8768],[8529,-8761],[8508,-8747],[8497,-8751]],
    [[8486,-8746],[8466,-8726],[8443,-8716],[8387,-8700]]
  ];
  function nearRoad(x,z){
    if(z> -8100||(x>7885&&z> -8600))return false;
    for(const q of lanes)for(let i=1;i<q.length;i++){
      const [u,v]=q[i-1],dx=q[i][0]-u,dz=q[i][1]-v;
      const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)));
      if((x-u-t*dx)**2+(z-v-t*dz)**2<30)return true;
    }
    return false;
  }
  function plant(set,x,y,z,s){
    const a=rand()*TAU;
    if(y===2&&nearRoad(x,z))return;
    set.push([x,y,z,s,a]);
  }
  for(const ring of [swanLake,lilyPond]){
    for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],len=hypot(x-u,z-v);
      if(Math.max(z,v)>-7961)continue;
      for(let d=0;d<len;d+=3.9){
        const X=x+(u-x)*d/len,Z=z+(v-z)*d/len;
        for(let j=0;j<4;j++){
          const a=rand()*TAU,r=rand()*5+.22,b=X+cos(a)*r,c=Z+sin(a)*r;
          if(covers(b,c,1))continue;
          if(ctx.north.height(b,c)<0){
            if(j===0)plant(lotus,b,lakeY,c,.72+rand()*.77);
            else plant(reeds,b,lakeY,c,.74+rand()*.76);
          }else if(j===1)plant(shrub,b,2,c,1+rand());
          else if(j===3&&rand()<.4&& !covers(b,c,3))plant(trees,b,2,c,.54+rand()*.75);
        }
      }
    }
  }
  // 多层水岸。沿岸线法线择陆地侧种乔木、水面侧长芦苇，小径与旧路交叉处让开。
  for(const ring of [swanLake,lilyPond])for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],len=hypot(x-u,z-v);
    if(Math.max(z,v)>-7961||len<.2)continue;
    for(let d=0;d<len;d+=4.65){
      const X=x+(u-x)*d/len,Z=z+(v-z)*d/len;
      const a=(v-z)/len,b=(x-u)/len;
      const side=ctx.north.height(X+a,Z+b)>0?1:-1;
      const place=(set,depth,s)=>{
        const ex=X+a*side*depth,ez=Z+b*side*depth;
        if(!inPark(ex,ez)||covers(ex,ez,depth>0?3:1.1))return;
        if((ctx.north.height(ex,ez)>0)!==(depth>0))return;
        if(depth>0&&((ex<.408*(-ez-8300)+8138&&ez< -8220)||ex>8690))return;
        plant(set,ex,depth>0?2:lakeY,ez,s);
      };
      if(ring===swanLake){
        place(marsh,-2.2-rand()*2,1.1+rand()*.7);
        if(rand()<.5)place(marsh,-5-rand()*2,.89+rand()*.73);
      }
      if(rand()<.75)place(flower,ring===lilyPond?5.1+rand()*1.8:1.1+rand()*1.7,1.45+rand()*.9);
      if(rand()<.86)place(grove,5+rand()*3,.72+rand()*.6);
      if(rand()<.56)place(grove,10+rand()*6,.88+rand()*.63);
    }
  }
  for(const [x,z] of [[7868,-8103],[7877,-8080],[7868,-8086],[7883,-8126]]){
    for(let i=0;i<11;i++){
      const X=x+rand()*6-3,Z=z+rand()*6-3;
      if(covers(X,Z,1.7)||ctx.north.height(X,Z)<0)continue;
      plant(i%3?flower:shrub,X,2,Z,1.07+rand()*.61);
    }
  }
  for(const [x,z] of [[8041,-8146],[8083,-8155],[8107,-8158],[8163,-8230],[8142,-8243],[8163,-8354]]){
    for(let i=0;i<34;i++){
      const X=x+rand()*39-20,Z=z+rand()*47-25;
      if(covers(X,Z,3.2)||ctx.north.height(X,Z)<0)continue;
      plant(i%3?grove:flower,X,2,Z,i%3?.75+rand()*.61:1.35+rand()*1.04);
    }
  }
  // 迷宫格内用低矮睡莲和苇丛，保留步行找路时的通透视线。
  for(let i=0;i<2250;i++){
    const x=7872+rand()*170,z=-8162+rand()*144;
    if(covers(x,z,1.05)||ctx.north.height(x,z)>0)continue;
    if(i%9===0)plant(marsh,x,lakeY,z,.61);
    else plant(i%3?lotus:reeds,x,lakeY,z,.64+rand()*.62);
  }
  for(const [x,z] of [[8392,-8257],[8408,-8259],[8386,-8272],[8411,-8274],[8391,-8255]]){
    for(let i=0;i<22;i++){
      const X=x+rand()*5-2.5,Z=z+rand()*5-2.5;
      if(!covers(X,Z,1))plant(i%4?lotus:reeds,X,lakeY,Z,.67+rand()*.65);
    }
  }
  clusters(k=>{
    k.tube(0,0,0,.33,5.95,'#705342',4);
    k.turn(0,3.15,0,[[1.64,0,'#204c3d'],[4.45,1.94,'#276b50'],[3.53,4.25,'#3c9053'],[0,5.58,'#8bb74e']],7);
    k.turn(-1.85,6.6,.65,[[0,-1.7,'#326c46'],[2.9,0,'#579946'],[1.3,1.76,'#8fb84c'],[0,2.15,'#9cc45b']],5);
    k.turn(2.41,5.96,-.54,[[0,-1.8,'#165c53'],[2.54,0,'#378259'],[0,2.69,'#67a153']],5);
    k.turn(.44,7.85,-.55,[[0,-.98,'#569846'],[2.7,0,'#7caf4e'],[0,1.94,'#b7cc5c']],6);
  },grove,890);
  clusters(k=>{
    k.turn(0,0,0,[[2.26,0,'#315f48'],[1.64,.78,'#5c984d'],[0,1.35,'#9fb839']],8);
    for(let i=0;i<9;i++){
      const a=i*2.4,r=i%2?1.5:.79,h=i%2?1.68:2.41;
      const v=(d,y)=>[sin(a)*d,y,cos(a)*d];
      k.panel([v(r-.24,.12),v(r+.24,.12),v(r+.49,h),v(r+.5,h)],i%2?'#95b751':'#90a445');
      if(i%2)k.turn(...v(r+.47,h),[[0,-.33,'#bb9867'],[.13,0,'#edc8a0'],[0,.36,'#fff2d2']],3);
    }
  },marsh,321);
  clusters(k=>{
    k.oval(0,.15,0,1.6,.86,1.26,'#347956',6);
    for(let i=0;i<8;i++){
      const a=i*2.4,r=i%2?.83:.43;
      const petal=['#ce436b','#ec709b','#f99882','#ffbc78'][i%4];
      k.turn(sin(a)*r,.79+(i%3)*.066,cos(a)*r,[[0,-.23,petal],[.37,0,petal],[0,.258,petal]],4);
    }
  },flower,265);
  clusters(k=>{
    k.oval(0,.34,0,1.28,.8,1.22,'#46854a',7);
    k.oval(.56,.67,.25,.74,.68,.79,'#76ac37',6);
    k.oval(-.52,.7,-.35,.8,.84,.75,'#549944',6);
    for(let i=0;i<5;i++)k.oval(rand()*1.5-.75,1+rand()*.32,rand()*1.24-.65,.18,.13,.15,i%2?'#ee748a':'#fac076',5);
  },shrub,195);
  clusters(k=>{
    k.turn(0,0,0,[[.46,0,'#574635'],[.23,.9,'#81503a'],[.1,5.92,'#95573d']],7);
    for(let i=0;i<5;i++){
      const r=1.82-.26*i;
      k.oval(.12*sin(i),3.7+i*1.06,.14*cos(i),r,1.8,r*.93,['#195342','#276f4d','#38934d','#72aa46','#9eb74d'][i],8);
    }
  },trees,555);
  clusters(k=>{
    for(let i=0;i<11;i++){
      const a=i*2.4,h=.9+rand()*1.75,r=rand()*.83;
      const p=(s,y)=>[sin(a)*s,h*y,cos(a)*s];
      k.panel([p(r-.12,0),p(r+.12,0),p(r+.55,.97),p(r+.54,1)],['#679834','#a0ba48','#618d43','#77a64a'][i%4]);
      if(i%4===0){
        const x=sin(a)*r,z=cos(a)*r;
        k.tube(x,0,z,.022,h,'#879845',4);
        k.oval(x,h,z,.066,.246,.066,'#aa6e3d',5);
      }
    }
  },reeds,136);
  clusters(k=>{
    for(let i=0;i<5;i++){
      const x=i?.64*cos(i*2.4):0,z=i?.64*sin(i*2.4):0;
      k.turn(x,.018+i*.003,z,[[.36,0,i%2?'#61aa51':'#387954'],[0,.011,'#75a34e']],7,.85);
    }
    k.oval(0,.123,0,.216,.095,.174,'#e26591',7);
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      k.turn(.14*cos(a),.155,.14*sin(a),[[.079,0,'#ff96ac'],[0,.118,'#ffdfd8',1,.06*cos(a),.06*sin(a)]],4);
    }
    k.oval(0,.204,0,.083,.08,.084,'#fcb747',6);
  },lotus,73);
  return {lod,tints};
}

function wildlife(ctx,root,tints){
  const T=ctx.THREE,k=fitout(T,root,'黑天鹅');
  const dark='#1b2132';
  k.oval(0,.23,0,.335,.28,.57,dark,12);
  for(const s of [1,-1]){
    k.oval(s*.24,.325,-.088,.157,.163,.52,'#343342',9);
    for(let j=0;j<4;j++)k.oval(s*(.26-.02*j),.377+.045*j,-.42+.084*j,.089,.08,.228,j?'#333347':'#d5dded',7);
  }
  k.turn(0,.31,.28,[[.145,0,dark],[.095,.22,dark,1,0,.085],[.087,.49,dark,1,0,.026],[.078,.71,dark,1,0,.06],[.074,.86,dark,1,0,.19]],9);
  k.oval(0,1.17,.514,.108,.106,.153,dark,10);
  k.oval(0,1.133,.704,.067,.055,.143,'#dd3c33',9);
  k.oval(0,1.121,.803,.049,.038,.031,'#ffdb9d');
  for(const s of [1,-1])k.oval(s*.104,1.184,.554,.014,.014,.014,'#ffbb62');
  k.oval(0,.014,-.06,.525,.012,.75,'#1c655c',14);
  const base=k.mesh(true),m=new T.InstancedMesh(base.geometry,base.material,11);
  tints.push(base.material);root.add(m);m.frustumCulled=false;
  const o=new T.Object3D();
  // 白鹭在湖湾盘旋。躯干和双翼分成三个实例批次，让上下扑翼与滑翔交替。
  const body=kitchen(T),wing=kitchen(T);
  body.oval(0,0,0,.118,.12,.354,'#f8f7ee',8);
  body.oval(0,.11,.295,.06,.067,.103,'#fff6e8',7);
  body.oval(0,.1,.43,.03,.031,.103,'#f9ab49',6);
  for(const side of [-1,1])body.oval(side*.04,-.043,-.35,.018,.019,.267,'#313039',5);
  wing.panel([[0,.01,-.14],[0,.02,.17],[.53,.18,.12],[.48,.19,-.23]],'#fff8ed');
  wing.panel([[.48,.19,-.23],[.53,.18,.12],[.91,.06,-.04],[.74,.1,-.29]],'#e5eef9');
  const flock=[body.mesh(true),wing.mesh(true)];
  const birds=[0,1,1].map(j=>{
    const f=flock[j],m=new T.InstancedMesh(f.geometry,f.material,12);
    root.add(m);m.frustumCulled=false;tints.push(m.material);return m;
  });
  const R=new T.Matrix4(),flip=new T.Matrix4().makeScale(-1,1,1);

  return (t,p)=>{
    m.visible=(p.x-8400)**2+(p.z+8260)**2<240**2;
    for(const bird of birds)bird.visible=(p.x-8360)**2+(p.z+8320)**2<460**2;
    if(birds[0].visible){
      for(let i=0;i<12;i++){
        const a=t*.103+i*.064+Math.sin(i*2.17)*.04,r=64+(i%3)*7;
        o.position.set(8362+r*sin(a),11+2.56*sin(a*2+i),-8337+r*cos(a));
        o.rotation.y=a+Math.PI/2;o.scale.setScalar(1.29);o.updateMatrix();birds[0].setMatrixAt(i,o.matrix);
        R.makeRotationZ(.47*sin(t*6+i*.84)*Math.max(0,sin(i+t*.49))).premultiply(o.matrix);
        birds[1].setMatrixAt(i,R);birds[2].setMatrixAt(i,R.multiply(flip));
      }
      for(const b of birds)b.instanceMatrix.needsUpdate=true;
    }
    if(!m.visible)return;
    for(let i=0;i<m.count;i++){
      const a=t*(.091+.013*sin(i))+TAU*i/m.count,r=3.3+i%4*1.55;
      o.position.set(8397.6+sin(a)*r+i%3*.69,lakeY+.011*sin(t*2+i),-8266.8+cos(a)*r*.81);
      o.rotation.y=a+Math.PI/2;o.scale.setScalar(i%4?1.05:.72);o.updateMatrix();m.setMatrixAt(i,o.matrix);
    }
    m.instanceMatrix.needsUpdate=true;
  };
}

export function buildWetland(ctx){
  const T=ctx.THREE,root=new T.Group(),index=routeIndex(),k=fitout(T,root,'湿地木作'),lights=kitchen(T);
  root.name='五缘湾湿地公园';ctx.scene.add(root);
  drawWater(ctx,root);
  let seed=1095;
  const {lod,tints}=populate(ctx,root,index,()=>((seed=seed*16807%2147483647)/2147483647));
  boardwalk(ctx,root,index,lights,lod,tints);
  buildings(k,lights);
  const decor=k.flush(),lamps=lights.mesh(true);root.add(lamps);
  tints.push(decor.children[0].material);
  const birds=wildlife(ctx,root,tints);
  ctx.north.labels.push([...enter,'五缘湾湿地公园 · 水上迷宫',162],[...eye,'五缘湾 · 天鹅湖',435]);
  for(const [,,q] of paths)(ctx.mapRoads??=[]).push([7,q]);
  ctx.surfaces.push((x,z)=>index.covers(x,z)?deck:null);
  const keepClear=(x,z)=>inPark(x,z)&&(ctx.north.height(x,z)<0||index.covers(x,z,3.2)||(x>7866&&x<8056&&z> -8170&&z< -7995));
  // OSM 上的滨水服务楼仅有轮廓，北岸自动推算的高层住宅不适用于这段公园岸线。
  function removeBlock(p){
    if(!inPark(...p[0]))return false;
    const [x,z]=p.reduce(([a,b],[u,v])=>[a+u/p.length,b+v/p.length],[0,0]);
    return (x>8010&&x<8200&&z> -8440&&z< -8090)||p.some(([u,v])=>ctx.north.height(u,v)<0||index.covers(u,v));
  }
  ctx.wetland={root,keepClear,removeBlock,entrance:enter,lookout:eye};
  let time=0;
  function update(dt){
    const p=ctx.camera.position,n=ctx.U.uNight.value;
    root.visible=(p.x-8275)**2+(p.z+8310)**2<3400**2;
    if(!root.visible)return;
    time+=dt;
    const d2=(p.x-8275)**2+(p.z+8310)**2+p.y*p.y;
    lamps.visible=decor.visible=d2<1100**2;
    for(const [m,c,r,total] of lod){
      const q=p.distanceToSquared(c)/(r*r);
      m.visible=q<1;
      if(total&&m.visible)m.count=Math.ceil(total*Math.min(1,(1-q)*1.55));
    }
    for(const mat of tints)mat.color.setRGB(1-.72*n,1-.64*n,1-.44*n);
    birds(time,p);
  }
  (ctx.onFrame??=[]).push(update);update(0);
}

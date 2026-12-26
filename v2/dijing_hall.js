// 帝景苑首层。入口沿用原地图门点，局部负 z 通往电梯，正 z 返回小区。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeToy} from './toy.js?v=1012';

// 裙房原有玻璃和发光内衬分别在门后 1.6 米和 3.2 米。只在这一栋塔的门厅范围开口。
function openWall(ctx,anchor,angle) {
  const seen=new Set();
  const inv=new ctx.THREE.Matrix4().makeRotationY(angle).setPosition(anchor).invert();
  ctx.scene.traverse(o=>{
    const mat=o.material;
    if(!o.isMesh||!/^dj_(stone|lit|pod_glass|cap)$/.test(mat?.name)||seen.has(mat))return;
    seen.add(mat);
    const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>key+'-hall';
    mat.onBeforeCompile=function(s,r){
      compile.call(this,s,r);
      s.uniforms.hallAxis={value:inv};
      s.vertexShader='varying vec3 vHall;uniform mat4 hallAxis;\n'+s.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nvHall=(hallAxis*modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader='varying vec3 vHall;uniform mat4 hallAxis;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        if(length((hallAxis*vec4(cameraPosition,1.)).xyz)<155. && vHall.y<7.34 && vHall.y>-.4 && vHall.z> -12.66 &&
          ((vHall.z< -1.5 && abs(vHall.x)<9.08)||(vHall.z<.5&&vHall.y<3.92&&abs(vHall.x)<2.95)))discard;
      `);
    };
    mat.needsUpdate=true;
  });
}

function lobbyArt(ctx,floor){
  const W=floor?1024:1536,H=floor?1024:512,[canvas,g]=ctx.cv(W,H);
  let s=777;
  const rand=()=>((s=s*16807%2147483647)/2147483647);
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const gr=g.createLinearGradient(0,0,0,H);
  if(floor){
    gr.addColorStop(0,'#bfa383');gr.addColorStop(.5,'#fff3d7');gr.addColorStop(1,'#ceb391');
    box(0,0,W,H,gr);
    for(let i=0;i<225;i++){
      const y=rand()*H;
      g.strokeStyle=i%4?'#8b715515':'#fff9d754';g.lineWidth=rand()*3;
      g.beginPath();g.moveTo(0,y);
      let py=y;
      for(let j=0;j<50;j++){py+=(rand()-.55)*11;g.lineTo(j*23,py-100*Math.sin(j*.085+i));}
      g.stroke();
    }
    for(let j=0;j<16;j++){
      box(j*64,0,1,H,'#76655558');box(0,j*64,W,1,'#76655558');
    }
    for(let j=0;j<3;j++){
      const d=32+j*7;g.lineWidth=j===0?9:2;g.strokeStyle='#664528';g.strokeRect(d,d,W-d*2,H-d*2);
    }
    g.translate(W*.5,H*.5);g.strokeStyle='#84633a';
    for(const r of [120,126,151,162,165]){g.lineWidth=r===151?9:2;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()}
    for(let k=0;k<16;k++){
      g.rotate(Math.PI/8);
      g.fillStyle=k%2?'#a37c48':'#675246';g.beginPath();g.moveTo(9,0);g.lineTo(46,17);g.lineTo(k%2?102:147,0);g.lineTo(46,-17);g.fill();
    }
  }else{
    gr.addColorStop(0,'#173851');gr.addColorStop(.63,'#648792');gr.addColorStop(1,'#f0be7e');
    box(0,0,W,H,gr);
    g.fillStyle='#ffe2a0';g.beginPath();g.arc(1118,141,69,0,Math.PI*2);g.fill();
    for(let j=0;j<4;j++)for(let i=0;i<W;i+=2){
      const y=249+j*53+Math.sin(i*.017+j)*18+Math.sin(i*.005+j*2)*54+Math.cos(i*.053+j)*3;
      box(i,y,2,H-y,['#60818b','#3c6275','#25445c','#1a3048'][j]);box(i,y,2,2,'#e4be83');
    }
    for(let i=0;i<620;i++)box(rand()*W,400+110*rand(),4+rand()*46,rand()*2,'#ffe8af89');
    g.textAlign='center';g.fillStyle='#fff1b8';g.font='bold 87px KaiTi, STKaiti, serif';g.fillText('帝 景 苑',W/2,186);
    g.font='30px Microsoft YaHei';g.fillText('鹭 岛   ·   湖 滨 南 路',W/2,244);
  }
  const t=ctx.ctex(canvas,false);t.anisotropy=4;return t;
}

import {concierge} from './finish_tower.js?v=1012';
import {crafted} from './finish_carve.js?v=1012';
export function makeDijingHall(ctx,{L2W,W2L,dX,dZ,gy,TH,NF}){
  const {THREE:T,scene}=ctx,group=new T.Group();
  const [x0,z0]=L2W(dX,dZ);
  group.position.set(x0,gy,z0);group.rotation.y=TH;scene.add(group);
  group.name='帝景苑 · 首层迎宾厅';group.userData.noFarCull=true;
  openWall(ctx,group.position,TH);
  const batches=new Map(),P=Math.PI;
  const pearl='#f7e1c0',bronze='#b6854a',wood='#6d4334',stone='#dbc5aa',walnut='#392534',
    dark='#172e42',gold='#ffe3a0',velvet='#285463',sand='#b7a391';
  function solid(geom,tint,parent=group){
    if(geom.index)geom=geom.toNonIndexed();
    geom.deleteAttribute('uv');
    const n=geom.attributes.normal,v=new Float32Array(n.count*3),c=new T.Color(tint);
    for(let i=0;i<n.count;i++){
      const lum=tint===gold?1.22:.79+.17*n.getY(i)+.1*n.getZ(i)-.12*n.getX(i);
      v[3*i]=c.r*lum;v[3*i+1]=c.g*lum;v[3*i+2]=c.b*lum;
    }
    geom.setAttribute('color',new T.BufferAttribute(v,3));
    if(!batches.has(parent))batches.set(parent,[]);
    batches.get(parent).push(geom);
  }
  const box=(x,y,z,w,h,d,c,par)=>solid(new T.BoxGeometry(w,h,d).translate(x,y,z),c,par);
  const round=(x,y,z,r,h,c,b=r)=>solid(new T.CylinderGeometry(r,b,h,24).translate(x,y,z),c);
  const lamp=(y,r,d,c)=>solid(new T.TorusGeometry(r,d,6,48).rotateX(-P/2).translate(0,y,-7.69),c);
  const add=(geo,mat,parent=group)=>{
    mat.userData.noToy=true;
    const o=new T.Mesh(geo,mat);parent.add(o);return o;
  };
  const plaque=(txt,x,y,z,w,h)=>{
    const [canvas,q]=ctx.cv(768,144);q.fillStyle=dark;q.fillRect(0,0,768,144);
    q.strokeStyle=bronze;q.lineWidth=5;q.strokeRect(5,5,758,134);
    q.font='bold 74px Microsoft YaHei';q.textAlign='center';q.textBaseline='middle';q.fillStyle=gold;
    q.fillText(txt,384,72,719);
    return add(new T.PlaneGeometry(w,h).translate(x,y,z),new T.MeshBasicMaterial({map:ctx.ctex(canvas,false),toneMapped:false}));
  };
  add(new T.PlaneGeometry(18.12,9.58).rotateX(-P/2).translate(0,.095,-7.76),new T.MeshBasicMaterial({map:lobbyArt(ctx,true),toneMapped:false}));
  box(0,0,-.5,5.95,.18,6.2,stone);
  box(0,.096,-.45,3.64,.014,5.18,velvet);
  for(const x of [-1.74,1.74])box(x,.106,-.45,.041,.012,5.15,bronze);
  box(0,3.92,-1.44,6.22,.21,3.2,wood);
  const glass=new T.MeshBasicMaterial({color:'#72b8c9',transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide});
  const slides=[];
  for(const s of [-1,1]){
    box(s*2.97,1.98,-1.42,.2,4,3.16,stone);
    box(s*2.81,1.98,.12,.19,4.03,.4,bronze);
    box(s*2.14,1.94,.03,1.36,3.82,.09,dark);
    for(let j=0;j<8;j++)box(s*(1.56+j*.155),1.92,.098,.032,3.7,.057,bronze);
    const panel=new T.Group();group.add(panel);slides.push({s,panel});
    add(new T.BoxGeometry(1.42,3.74,.03),glass,panel);
    for(const dx of [-.725,.725])box(dx,0,0,.064,3.77,.076,bronze,panel);
    for(const dy of [-1.83,-.35,1.83])box(0,dy,0,1.47,.088,.06,bronze,panel);
    box(-s*.56,-.31,.102,.068,1.24,.09,gold,panel);
    box(s*9.09,3.66,-7.76,.22,7.45,9.74,stone);
    box(s*6,3.68,-3,6.12,7.42,.22,wood);
    box(s*1.48,5.58,-3,3,3.44,.2,wood);
    for(let i=0;i<4;i++){
      let z=-3.91-i*2.24;
      box(s*8.95,3.75,z,.14,7.17,2.21,i%2?pearl:stone);
      box(s*8.83,3.7,z-1.09,.25,7.4,.09,bronze);
      if(i%2===0){
        box(s*8.79,2.81,z,.21,1.98,.49,wood);
        box(s*8.64,2.81,z,.19,1.54,.24,gold);
      }
    }
    for(let z of [-4.06,-10.8]){
      round(s*(z<-9?7.95:5.6),3.6,z,.42,7.2,pearl);
      for(let y of [.31,.62,6.57,6.97])round(s*(z<-9?7.95:5.6),y,z,.49,.11,bronze);
    }
    box(s*5.6,2,-12.24,3.22,4.02,.47,walnut);
    box(s*5.6,1.87,-11.98,2.8,3.55,.1,bronze);
    for(const k of [-1,1]){
      const x=s*5.6+k*.614;
      box(x,1.74,-11.89,1.2,3.22,.12,stone);
      box(x-k*.53,1.74,-11.81,.04,3.2,.05,bronze);
    }
    box(s*7.41,1.36,-12.06,.23,.62,.4,dark);
    box(s*7.41,1.36,-11.86,.096,.096,.042,gold);
    plaque('1F  ·  观光梯',s*5.6,3.78,-11.95,2.83,.45);
  }
  box(0,3.61,-12.55,18.2,7.42,.26,wood);
  for(let i=-50;i<=50;i++)box(i*.177,3.62,-12.34,.067,7.31,.19,i%2?wood:walnut);
  box(0,3.25,-12.15,7.57,2.83,.21,bronze);
  add(new T.PlaneGeometry(7.38,2.66).translate(0,3.25,-12.03),new T.MeshBasicMaterial({map:lobbyArt(ctx,false),toneMapped:false}));
  box(0,7.43,-7.76,18.29,.25,9.72,stone);
  for(let s of [-1,1]){
    box(0,7.06,-7.76+s*4.16,18.18,.53,1.42,pearl);
    box(s*8.35,7.06,-7.76,1.42,.53,6.97,pearl);
    box(s*7.53,6.89,-7.76,.057,.07,6.96,gold);
    box(0,6.89,-7.76+s*3.42,15.2,.074,.07,gold);
  }
  for(const [r,y] of [[3.24,7.17],[2.82,7.17],[2.36,5.75],[1.65,5.32],[1.03,5.02]]){
    lamp(y,r,.073,bronze);lamp(y-.085,r,.051,gold);
    if(r<2.6)for(let j=0;j<30;j++){
      const a=j*.20944,x=Math.sin(a)*r,z=-7.69+Math.cos(a)*r;
      box(x,y-.22,z,.048,.19+.45*Math.cos(a*4)**2,.05,j%3===0?gold:pearl);
      if(j%6===0)box(x,(y+7.33)/2,z,.023,7.33-y,.023,bronze);
    }
  }
  // 物业台、等候区和靠墙盆景。
  box(0,.65,-9.86,5.9,1.04,1.02,wood);
  box(0,1.16,-9.86,6.14,.14,1.22,pearl);
  for(let j=-23;j<=23;j++)box(j*.122,.66,-9.33,.052,.91,.071,bronze);
  box(0,.21,-9.26,5.86,.06,.08,gold);
  plaque('礼宾服务',0,.74,-9.23,1.82,.38);
  box(1.5,1.47,-9.92,.78,.44,.1,dark);box(1.5,1.25,-9.92,.95,.08,.35,walnut);
  for(const s of [-1,1]){
    for(const z of [-4.30,-9.96]){
      const x=s*7.61;
      round(x,.47,z,.44,.72,pearl,.32);round(x,.83,z,.449,.09,bronze);
      round(x,1.43,z,.045,1.23,wood);
      for(let i=0;i<15;i++){
        const a=i*2.4,r=i%3*.17+.08;
        solid(new T.SphereGeometry(.25,7,5).scale(.89,1.78,.46).rotateZ(-.92).rotateY(a).translate(x+r*Math.cos(a),1.73+.69*i/15,z-r*Math.sin(a)),['#366449','#6f9355','#2e5b4a'][i%3]);
      }
    }
    const x=s*6.95;
    box(x,.122,-7.18,3.81,.032,4.97,velvet);
    box(x,.287,-7.18,1.12,.29,4.02,walnut);
    for(let i=-1;i<=1;i++) {
      box(x,.542,-7.18+i*1.22,1.22,.26,1.18,sand);
      box(x+s*.57,.89,-7.18+i*1.22,.27,.89,1.18,stone);
      if(i&&!crafted)solid(new T.BoxGeometry(.39,.61,.59).rotateZ(s*.22).translate(x+s*.22,.94,-7.18+i*1.42),velvet);
    }
    for(const z of [-5.26,-9.17])box(x,.66,z,1.29,.68,.31,sand);
    round(x-s*1.59,.38,-7.18,.36,.45,bronze);round(x-s*1.59,.64,-7.18,.73,.095,pearl);
    if(!crafted)round(x-s*1.59,.87,-7.18,.141,.41,velvet,.23);
    if(!crafted)for(let j=0;j<7;j++)solid(new T.IcosahedronGeometry(.104,1).translate(x-s*1.59+.14*Math.cos(j),1.16+.05*Math.cos(j*2),-7.18+.14*Math.sin(j)),j%2?'#e37874':gold);
  }
  const staff=makeToy(T).chibi({av:1,face:'oval',hairStyle:'bob',top:'shirt',bottom:'pants',topColor:'#324559',bottomColor:'#152135',hairColor:'#352328'});
  staff.position.set(0,.1,-10.82);group.add(staff);
  const material=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  for(const [parent,geos] of batches){
    add(mergeGeometries(geos),material,parent);
    for(const g of geos)g.dispose();
  }
  batches.clear();
  concierge(group);
  let open=0,clock=0;
  const local=(x,z)=>{
    const [a,b]=W2L(x,z);return [a-dX,b-dZ];
  };
  const near=(x,z,y)=>Math.abs(x-x0)<25&&Math.abs(z-z0)<25&&y>gy-1.2&&y<gy+7.37;
  function inside(x,z,y){
    if(!near(x,z,y))return false;
    const [a,b]=local(x,z);
    return Math.abs(a)<(b> -3?2.94:9)&&b<.19&&b> -12.52;
  }
  ctx.freeZones.push((x,z,y)=>inside(x,z,y));
  ctx.surfaces.push((x,z,y)=>inside(x,z,y)?gy+.105:null);
  ctx.blockers.push((x,z,y)=>{
    if(!near(x,z,y))return false;
    const [u,b]=local(x,z),a=Math.abs(u);
    if(b< -12.7||b>.42||a>9.35)return false;
    if(b> -3.28){
      if(b>-.38&&a>Math.max(0,open*1.45-.22))return true;
      return a>2.62;
    }
    if(a>8.49||b< -11.49)return true;
    if(a<3.26&&b< -8.98)return true;
    if((a-5.6)**2+(b+4.06)**2<.52||(a-7.95)**2+(b+10.8)**2<.52)return true;
    if(a>6.07&&b> -9.52&&b< -4.78)return true;
    if(a>6.87&&(Math.abs(b+4.3)<.77||Math.abs(b+9.96)<.77))return true;
    return (a-5.36)**2+(b+7.18)**2<.92;
  });
  function update(dt){
    const p=ctx.__P;
    group.visible=ctx.camera.position.distanceToSquared(group.position)<155**2;
    if(!group.visible)return;
    clock+=dt;
    const [x,z]=p?local(p.x,p.z):[100,100];
    const walk=ctx.getMode()==='walk'&&near(p.x,p.z,p.y);
    const target=walk&&Math.abs(x)<2.85&&Math.abs(z)<3.54?1:0;
    open=Math.max(0,Math.min(1,open+(target?1:-1)*dt*3.45));
    for(const {s,panel} of slides)panel.position.set(s*(.733+open*1.437),1.99,-.054);
    staff.visible=walk&&z<4.5;
    if(staff.visible)staff.rotation.y=Math.max(-.7,Math.min(.7,Math.atan2(x,Math.max(.1,z+10.8))))+.05*Math.sin(clock*2);
  }
  ctx.onFrame.push(update);update(0);
  const area=p=>{
    if(!near(p.x,p.z,p.y))return '';
    let [x,z]=local(p.x,p.z);x=Math.abs(x);
    if(z< -9.14&&z> -11.78&&Math.abs(x-5.6)<2.04)return 'lift';
    if(z< -7.33&&z> -9.55&&x<3.34)return 'desk';
    if(x<3.2&&z>=-5&&z<5.84)return 'door';
    return '';
  };
  return ctx.dijingHall={inside,area,local,get opening(){return open;},exit:L2W(dX,dZ+3.2),landing:L2W(dX+5.6,dZ-10.33),
    greet:()=>ctx.toast('礼宾管家 · 欢迎回家','两侧电梯厅按 F 去 '+NF+' 楼住宅，按 P 去 69 楼车库')};
}

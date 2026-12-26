import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {cards} from './atrium_finish.js?v=1012';

export function landings(q,x,y,z){
  q.box(x,y+.012,z,.57,.39,1.54,'#c8bcb0');
  q.box(x,y+.071,z,.62,.35,1.59,'#f1ede6');
  q.box(x,y+.427,z,.5,.025,1.46,'#604334');
  for(let i=0;i<12;i++){
    const a=i*2.37,h=.26+.23*(i%4),u=z-.61+(i%6)*.237;
    q.beam(x,y+.4,u,x+.224*Math.cos(a),y+.41+h*.58,u+.12*Math.sin(a),.018,'#45662c',4);
    q.oval(x+.18*Math.cos(a),y+.46+h*.52,u+.092*Math.sin(a),.148,.16+h*.2,.21,['#73a53a','#2c6537','#447b42','#9fbd4f'][i%4],5);
  }
}
// 展车只读本地车库 GLB，不碰玩家当前车辆。按静态车漆、玻璃、轮毂合成一个顶点色网格。
function displayCar(T,source,white) {
  const pts=[],rgb=[],indices=[],v=new T.Vector3(),normal=new T.Vector3(),nmat=new T.Matrix3(),body=new T.Color(white?'#e1e6ec':'#292e39');
  source.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(source),sz=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
  const scale=4.96/sz.z;
  const palette={c_body:body,c_liner:new T.Color('#283044'),c_black:new T.Color('#151821'),c_glass:new T.Color('#234253'),c_tire:new T.Color('#232126'),c_taillight:new T.Color('#cd1d33'),c_headlight:new T.Color('#f7ffff'),c_rim:new T.Color('#9ca2af')};
  source.traverse(o=>{
    if(!o.isMesh)return;
    const m=o.material,g=o.geometry,n=m.name;
    if(/^i_|^interior/.test(n))return;
    const c=(n==='c_glass'||m.userData.glass)?palette.c_glass:palette[n]||m.color,base=pts.length/3;
    nmat.getNormalMatrix(o.matrixWorld);
    for(let i=0;i<g.attributes.position.count;i++){
      v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(o.matrixWorld);
      normal.fromBufferAttribute(g.attributes.normal,i).applyMatrix3(nmat).normalize();
      pts.push((v.x-center.x)*scale,(v.y-bounds.min.y)*scale,(v.z-center.z)*scale);
      const f=normal.y,light=.52+.36*f+.1*normal.x+.11*normal.z;
      const hi=n==='c_glass'?.26*(f+.46):n==='c_body'?.25*Math.exp(-Math.pow(8*(f-.36),2)):0;
      rgb.push(c.r*light+hi,c.g*light+hi,c.b*light+hi*1.07);
    }
    if(g.index)for(const j of g.index.array)indices.push(base+j);else for(let i=0;i<g.attributes.position.count;i++)indices.push(base+i);
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(indices);
  const mat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});mat.userData.noToy=true;
  return new T.Mesh(geo,mat);
}
export function runway(T,q,y,block){
  const {root,box,sign,tube,oval}=q;
  let begun=false;
  const cars=[[-74.37,29.7,.12,true],[-69.41,30.14,-.09,false],[-72.07,42.08,-1.43,false]];
  for(const [x,z,a,white] of cars){
    const len=x< -71&&x> -73;
    box(x,y+.012,z,3.45,.033,6.04,white?'#d5d7d9':'#aba7a4',a);
    box(x,y+.045,z,3.41,.015,6,white?'#efefea':'#78777a',a);
    box(x,y+.06,z,2.03,.006,4.9,'#555358',a);
    box(x,y+.068,z,1.76,.004,4.74,'#39393c',a);
    block(x,z,len?5.25:2.6,len?2.95:5.49);
    const X=x+(len?1.9:1.29),Z=z-(len?1.59:2.16);
    box(X,y+.045,Z,.52,1.09,.29,'#faf9f5');
    sign(X,y+.64,Z-.151,.5,.31,white?'E  5':'S  9','#ecebea','#423e43',Math.PI,'预约试驾');
    sign(X,y+.64,Z+.151,.5,.31,white?'E  5':'S  9','#ecebea','#423e43',0,'预约试驾');
    block(X,Z,.51,.28);
  }
  for(const x of [-75.7,-67.9]){
    const z=34.6;
    tube(x,y+.022,z,.41,.094,'#87303a',10);box(x,y+.08,z,.093,3.22,.087,'#e3ddd7');
    box(x,y+.7,z,1.06,2.6,.07,'#c52435');
    sign(x,y+2.07,z-.045,1.04,.89,'车展','#c52435','#fff7e8',Math.PI,'SM    AUTO');
    sign(x,y+2.07,z+.045,1.04,.89,'车展','#c52435','#fff7e8',0,'SM    AUTO');
    block(x,z,1.2,.43);
  }
  for(const z of [24.3,37.48]){
    const x=-72;
    tube(x,y+.014,z,.4,.048,'#aba59f',12);tube(x,y+.03,z,.081,.71,'#c3b8ac',8);tube(x,y+.75,z,.67,.061,'#fffaf1',18);
    for(let i=0;i<3;i++){
      const a=i*2.094+.52,u=x+Math.cos(a),v=z+Math.sin(a);
      oval(u,y+.476,v,.39,.094,.39,'#d6b495',9);
      for(const s of [-1,1])for(const t of [-1,1])tube(u+s*.166,y+.04,v+t*.166,.02,.44,'#86756b',5);
      tube(x+.22*Math.sin(a),y+.81,z+.23*Math.cos(a),.065,.157,'#fdf9f3',7);
    }
    block(x,z,2.5,2.5);
  }
  return ()=>{
    if(begun)return;
    begun=true;
    const loader=new GLTFLoader();
    for(const [x,z,a,white] of cars){
      const name=white?'car_sedan':z>36?'car_suv':'car_benz_s';
      loader.load('../assets/cars/'+name+'.glb?'+'v=22',g=>{
        const obj=displayCar(T,g.scene,white);
        obj.name='展车 · '+name;obj.position.set(x,y+.074,z);obj.rotation.y=Math.PI+a;root.add(obj);
      },undefined,err=>console.warn('车展模型',err));
    }
  };
}
// 把参考中的展会布幔、手持相机样机图和楼层活动旗放进同一图集。
export function posters(T,q,glass,LV){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=1536;
  const g=cv.getContext('2d'),planes=[];
  const rect=(x,y,w,h,c,r=0)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
  const words=(t,x,y,n,c,style='bold')=>{g.fillStyle=c;g.font=style+' '+n+'px "Microsoft YaHei", sans-serif';g.textAlign='center';g.fillText(t,x,y)};
  const grad=g.createLinearGradient(0,210,330,1150);
  grad.addColorStop(0,'#64819f');grad.addColorStop(.4,'#b3c9d9');grad.addColorStop(1,'#f9f7eb');
  rect(0,0,320,1536,'#f5f2ee');rect(1,176,317,1008,grad);
  words('dji',99,112,77,'#111828','italic 900');words('大疆',224,109,38,'#181e27');
  words('OSMO',160,267,41,'white','500');words('POCKET 3',160,323,51,'white','500');words('把风景，装进口袋',160,379,24,'white');
  g.save();g.translate(151,745);g.rotate(.182);
  const c=g.createLinearGradient(-80,0,72,0);c.addColorStop(0,'#11181d');c.addColorStop(.45,'#3e4854');c.addColorStop(.84,'#25282f');c.addColorStop(1,'#12131b');
  rect(-54,-146,108,457,c,18);rect(17,-251,43,139,c,16);rect(-14,-161,67,60,c,10);rect(-82,-281,142,134,c,33);
  const circle=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,6.29);g.fill()};
  for(const [r,clr] of [[51,'#87949e'],[47,'#0d1014'],[31,'#31374b'],[28,'#17192b'],[16,'#34596a']])circle(-14,-211,r,clr);
  circle(-25,-225,7,'#809fdf');
  rect(-91,-86,184,116,'#181b23',11);rect(-82,-78,166,95,'#77949b',7);
  circle(14,-56,15,'#fcdf90');
  rect(-82,-39,166,55,'#546575');rect(-82,-27,166,44,'#385263');
  for(let j=0;j<14;j++)rect(-30+j*2,-36+4*j,60-j*2,1.9,'#f9c182');
  circle(-22,87,18,'#10141c');circle(22,87,17,'#a3313a');circle(22,87,13,'#311918');
  words('dji',0,239,28,'#c4ced1','italic 900');g.restore();
  for(let i=0;i<4;i++)words('随手出片'[i],215,1255+i*67,51,'#1d2630','500');
  for(let i=0;i<4;i++)words('记录山海'[i],119,1255+i*67,51,'#1d2630','500');
  for(let j=0;j<5;j++){
    const y=j*240;
    rect(331,y,685,235,['#fff2a4','#f6d5d3','#ecdd66','#faad32','#e65a37'][j]);
    words(['夏日购物节','好物集市','亲子时光','美食周','新店开幕'][j],675,y+83,59,'#8f2a31');
    words(['6.18','满 300 减 50','L4 · 玩趣','双人套餐 88 元','会员礼遇'][j],675,y+191,76,'#d32831');
  }
  for(let j=0;j<8;j++){
    const x=48+121*j,y=1380+66*Math.sin(j*25);
    const col=['#f18687','#56b0a4','#f5d750','#9f98eb'][j%4];
    for(let i=0;i<6;i++)circle(x+Math.cos(i*1.047)*42,y+Math.sin(i*1.047)*42,31,col);
    circle(x,y,34,'#fff5e2');circle(x-12,y-5,4,'#333840');circle(x+12,y-5,4,'#333840');
  }
  for(const [x,z,a] of [[-69.57,21.51,.12],[-74.18,64.5,-.13]]){
    for(let j=0;j<2;j++)planes.push({x,y:4.38,z,a:a+Math.PI*j,w:2.94,h:13.76,W:319/1024});
    q.box(x,18.14,z,3,.065,.08,'#a8a9a4',a);
    for(const d of [-1,1])q.tube(x+d*1.21*Math.cos(a),18.17,z-d*1.21*Math.sin(a),.02,3.61,'#716c6a',4);
  }
  for(let i=0;i<5;i++){
    const h=8.8+1.34*i;
    for(let j=0;j<2;j++)planes.push({x:-73.8,y:h,z:47.3,a:Math.PI*j,w:3.08,h:1.082,U:.324,V:(i*240+2)/1536,W:.666,H:229/1536});
  }
  for(const x of [-75.25,-72.35])q.tube(x,8.8,47.3,.019,13,'#99908a',5);
  for(const x of [-76.92,-66.7])for(let i=0;i<5;i++){
    for(let j=0;j<2;j++)planes.push({x,y:LV[2]+.035,z:16+i*6.7,a:(j-.5)*Math.PI,w:6.69,h:.988,U:0,V:.813,W:.972,H:.185});
  }
  cards(T,q.root,cv,planes);
}

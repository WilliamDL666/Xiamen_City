// 舱内饰件以实际车身的局部坐标构造。门饰跟随真实门轴，后排屏幕跟随椅背。
// 每个组件按材质合批，街车实例和两轮车不构造全套座舱。
import * as T from 'three';
import {instruments} from './cabin_controls.js?v=1012';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const executiveFinish=!new URLSearchParams(location.search).has('oldtouring');

function batch(parent){
  const entries=new Map();
  function place(mat,g,x,y,z,rx=0,ry=0,rz=0){
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
    if(!entries.has(mat))entries.set(mat,[]);
    const mesh=g.index?g.toNonIndexed():g;if(g!==mesh)g.dispose();
    mesh.deleteAttribute('uv');
    entries.get(mat).push(mesh);
  }
  function block(mat,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0){
    place(mat,r?new RoundedBoxGeometry(w,h,d,1,Math.min(r,w*.49,d*.49,h*.49)):new T.BoxGeometry(w,h,d),x,y,z,rx,ry,rz);
  }
  function done(){
    for(const [mat,parts] of entries){
      const obj=new T.Mesh(mergeGeometries(parts),mat);
      obj.name='细饰 · '+mat.name;parent.add(obj);for(const p of parts)p.dispose();
    }
  }
  return {place,block,done};
}
function material(name,color,metalness=.05,roughness=.65,lit=.22){
  const mat=new T.MeshStandardMaterial({color,metalness,roughness,emissive:color,emissiveIntensity:lit});
  mat.name=name;mat.userData.toy=true;mat.userData.lit=true;return mat;
}
function grain(mat,pattern){
  const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.onBeforeCompile=function(s,r){
    previous.call(this,s,r);
    s.vertexShader='varying vec3 loftSpace;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nloftSpace=position;');
    s.fragmentShader='varying vec3 loftSpace;\n'+s.fragmentShader.replace('#include <opaque_fragment>',pattern+'\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey=()=>key+'|loft-'+mat.name;
}
const diamond=`
  vec2 stitchUV=vec2(loftSpace.x+loftSpace.z*.27,loftSpace.y+loftSpace.z*.75);
  vec2 dim=vec2(stitchUV.x*17.+stitchUV.y*9.5,stitchUV.x*17.-stitchUV.y*9.5);
  vec2 fold=abs(fract(dim)-.5);
  float pin=min(fold.x,fold.y), edge=max(.012,length(fwidth(dim)));
  float cord=1.-smoothstep(.017,.018+edge,pin);
  float visible=1.-smoothstep(.12,.6,edge);
  float cushion=smoothstep(.016,.246,pin);
  outgoingLight*=1.+visible*(.045*cushion-.155*(1.-cushion));
  outgoingLight+=vec3(.106,.082,.064)*cord*visible*(.18+.82*step(.48,fract((dim.x+dim.y)*8.)));
`;
const wood=`
  float ring=loftSpace.y*260.+3.2*sin(loftSpace.z*3.6+loftSpace.x*4.3+loftSpace.y*19.);
  float woodLight=.5+.5*sin(ring+sin(ring*.65)+.7*cos(ring*.33));
  outgoingLight*=.82+.34*woodLight;
  outgoingLight+=vec3(.021,.009,.004)*step(.82,fract(ring*.9));
`;
const carbon=`
  vec2 c=loftSpace.xz*140.+loftSpace.y*112.;
  float g=.5+.5*sin((c.x+c.y)*2.)*sin((c.x-c.y)*1.2);
  outgoingLight+=vec3(.026,.033,.043)*g*(1.-smoothstep(.4,1.4,length(fwidth(c))));
`;
function localBounds(root,model,rule){
  const box=new T.Box3(),inv=root.matrixWorld.clone().invert();
  model.traverse(o=>{
    if(!o.isMesh||!rule.test(o.material.name||''))return;
    const g=o.geometry;g.computeBoundingBox();
    box.union(g.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)));
  });
  return box;
}

export function fitSaloon(m,c){
  if(!executiveFinish||c.moto||c.bike||!m.interior||!m.eye||m.saloon)return;
  const root=m.group;
  root.updateWorldMatrix(true,true);
  const gt=/^(?:sport|hothatch|wedge|lambo|convert)$/.test(c.id);
  const luxe=/^(?:exec|benz_s|benz_g|bigsuv|mpv)$/.test(c.id);
  const ev=/^ev/.test(c.id),two=gt||/van|evmini/.test(c.id);
  const trim=gt?'#41495c':luxe?'#66371e':ev?'#835c41':'#634a37';
  const hide=({sport:'#ab352e',lambo:'#e88a20',wedge:'#a94c33',benz_g:'#ad5734',benz_s:'#efd0a6',mint:'#63a99d',taxi:'#556c89',retro:'#b56035',evsedan:'#d6e6df',exec:'#aa6541',convert:'#d0986b',offroad:'#a48c68',mpv:'#bda88f'})[c.id]||(gt?'#a82d32':luxe?'#dfb691':ev?'#a9caca':'#55788a');
  const accent=gt?'#ff572e':luxe?'#ffc576':ev?'#5bebd6':'#79dfff';
  const dark=material('岩墨软包','#1c2636',.03,.68,.43),leather=material('菱格缝线',hide,.04,.7,.42),
    line=material('氛围灯',accent,.01,.45,1.3),alloy=material('拉丝金属',luxe?'#dbb688':'#aab9cb',.55,.3,.23),
    veneer=material('饰板',trim,.13,.35,.42);
  grain(leather,diamond);grain(veneer,gt?carbon:wood);
  const seen=new Set();
  root.traverse(o=>{
    const mat=o.material;if(!o.isMesh||!mat||seen.has(mat))return;
    seen.add(mat);
    if(/^i_(seat2?|head|door_soft)$/.test(mat.name)){
      mat.color.set(hide);mat.roughness=.67;
      mat.emissive?.copy(mat.color);mat.emissiveIntensity=.26;grain(mat,diamond);
    }else if(/^i_(door|trim)$/.test(mat.name)){
      mat.color.set(trim);mat.emissive?.copy(mat.color);mat.emissiveIntensity=.22;
      grain(mat,gt?carbon:wood);
    }else if(/^i_(headliner|floor|dash)$/.test(mat.name)){
      mat.color.set(mat.name==='i_headliner'&&luxe?'#ac907f':'#222b39');
      mat.emissive?.copy(mat.color);mat.emissiveIntensity=.25;
    }else if(/^c_(body2?|roof)$/.test(mat.name)){mat.metalness=.38;mat.roughness=.244;}
    else if(mat.name==='c_caliper'&&gt)mat.color.set('#bf281d');
  });
  const eye=root.worldToLocal(m.eye.getWorldPosition(new T.Vector3()));
  const steer=m.steer?root.worldToLocal(m.steer.getWorldPosition(new T.Vector3())):new T.Vector3(.36,eye.y-.16,eye.z+.33);
  // 短轴敞篷车的旧方向柱紧贴靠背，沿车身前移到仪表台，保留转向轴。
  if(c.id==='convert'&&m.steer){
    for(const mesh of m.interior.children){
      if(/^i_(?:dash|trim|headliner|metal)$/.test(mesh.material?.name))mesh.visible=false;
    }
    steer.z+=.236;
    m.steer.position.copy(m.steer.parent.worldToLocal(root.localToWorld(steer.clone())));
    m.steer.updateWorldMatrix(false,true);
  }
  const front=localBounds(root,m.interior,/^i_seat$/),back=localBounds(root,m.interior,/^i_seat2$/);
  const backZ=front.isEmpty()?eye.z-.15:front.min.z,chairX=front.isEmpty()?.38:Math.max(.34,front.max.x-.235);
  const cabin=new T.Group();cabin.name='鹭岛 · 旅行座舱';m.interior.add(cabin);
  const local=m.interior.matrixWorld.clone().invert().multiply(root.matrixWorld);
  local.decompose(cabin.position,cabin.quaternion,cabin.scale);
  const width=Math.min(.91,Math.max(.67,m.hw*.82));
  const {place,block,done}=batch(cabin);
  // 仪表台镶边、出风器、隐藏氛围灯，低于驾驶员视窗和既有导航屏。
  const y=Math.min(steer.y+.009,eye.y-.159),z=steer.z+.165;
  const cy=y-.248,cz=steer.z-.25;
  if(c.id==='convert'){
    // 敞篷旧车的遮阳板、后视镜与仪表台为单个封闭块。重建低位仪表台及左右脚舱。
    block(dark,0,y-.101,z+.054,1.536,.237,.258,.046);
    block(veneer,0,y+.009,z+.027,1.493,.028,.181,.013);
    for(const k of [-1,1]){
      block(dark,k*.742,cy-.033,cz+.14,.066,.374,.372,.032);
      block(veneer,k*.746,cy+.147,cz+.15,.048,.031,.367,.011);
      block(leather,k*.379,cy-.203,cz+.195,.424,.018,.362,.007);
    }
    for(const k of [-1,1])block(alloy,steer.x+k*.106,cy-.16,cz+.32,.066,.135,.02,.008,-.41);
  }
  block(veneer,0,y-.033,z,width*1.87,.071,.081,.02);
  block(alloy,0,y+.002,z-.038,width*1.85,.004,.008);
  block(line,0,y-.066,z-.039,width*1.85,.005,.008);
  for(const k of [-1,1]){
    const x=k*(width-.155);
    block(dark,x,y-.03,z-.048,.164,.053,.018,.007);
    for(let i=-2;i<=2;i++)block(alloy,x,y-.028+i*.008,z-.057,.153,.002,.005);
    block(alloy,x,y-.034,z-.06,.024,.011,.006,.002);
    if(luxe||gt){
      block(dark,x,y-.098,z-.014,.114,.022,.015,.003);
      for(const j of [-1,0,1])block(alloy,x+j*.036,y-.098,z-.025,.024,.006,.009,.002);
    }
  }
  // 中央通道、旋钮、杯架、缝线扶手。实物保留在俯看及车门打开时。
  block(dark,0,cy-.084,cz,.273,.155,.61,.034);
  block(veneer,0,cy,cz,.249,.023,.596,.012);
  for(const side of [-1,1]){
    block(alloy,side*.122,cy+.014,cz,.006,.006,.574);
    place(alloy,new T.TorusGeometry(.043,.005,5,24),side*.058,cy+.018,cz+.021,Math.PI/2);
    place(dark,new T.CylinderGeometry(.04,.04,.012,20),side*.058,cy+.013,cz+.021);
  }
  block(leather,0,cy+.043,cz-.16,.243,.085,.25,.031);
  place(alloy,new T.CylinderGeometry(.037,.041,.026,24),0,cy+.031,cz+.151);
  place(dark,new T.CylinderGeometry(.031,.031,.004,24),0,cy+.046,cz+.151);
  for(const s of [-1,1])for(let i=0;i<3;i++)block(dark,s*.078,cy+.02,cz+.13+i*.04,.049,.012,.025,.003);
  // 不同批次的方向盘轴向不同，本地 Y 或 Z 由实际轮缘包围盒确定。
  if(m.steer){
    const wheel=localBounds(m.steer,m.steer,/^c_black$/);
    if(!wheel.isEmpty()){
      const dim=wheel.getSize(new T.Vector3()),radius=Math.max(dim.y,dim.z)*.5-.018;
      m.handwheelAxis=dim.y<dim.z?new T.Vector3(0,1,0):new T.Vector3(0,0,1);
      if(radius>.10&&radius<.28){
        const group=new T.Group();group.name='多功能方向盘 · 镶边与换挡拨片';m.steer.add(group);
        if(m.handwheelAxis.y)group.rotation.set(-Math.PI/2,0,Math.PI);
        else group.rotation.y=Math.PI;
        // 以真实轮轴替换旧方向盘的整块横杆，拨片在轮缘后方。
        for(const part of m.steer.children)if(part!==group&&part.isMesh&&/^(?:c_black|c_trim|i_dash)$/.test(part.material.name))part.visible=false;
        const {place,block,done}=batch(group);
        place(veneer,new T.TorusGeometry(radius,.02,12,64),0,0,0);
        for(const j of [0,1])place(dark,new T.TorusGeometry(radius,.021,10,28,-.56+j*Math.PI,1.12),0,0,0);
        block(dark,0,-.047,.006,.05,.17,.03,.012);
        block(alloy,0,-.101,.022,.026,.076,.008,.004);
        block(veneer,0,-.098,.027,.016,.058,.004,.002);
        place(dark,new T.CylinderGeometry(.063,.049,.049,32),0,0,.006,Math.PI/2);
        place(alloy,new T.TorusGeometry(radius-.012,.0023,6,42),0,0,.015);
        place(dark,new T.CylinderGeometry(.056,.063,.029,28),0,0,.041,Math.PI/2);
        place(alloy,new T.TorusGeometry(.034,.0035,6,22),0,0,.056);
        for(const k of [-1,1]){
          block(alloy,k*radius*.622,.006,.012,radius*.814,.044,.021,.005,0,0,.1*k);
          block(dark,k*.101,.006,.031,.083,.036,.013,.004,0,0,.1*k);
          for(const i of [-1,0,1]){
            block(alloy,k*(.102+i*.022),.008,.039,.014,.011,.005,.001);
            block(line,k*(.102+i*.022),-.003,.039,.009,.001,.002);
          }
          block(alloy,k*.012,.001,.058,.031,.004,.003,0,0,0,k*.65);
          if(gt||luxe)block(alloy,k*.122,.031,-.036,.035,.129,.018,.008,0,0,k*.28);
        }
        if(gt)block(line,0,radius,.017,.018,.036,.012,.003);
        done();
      }
    }
  }
  // 旧仪表层在同一面内，与新屏幕重叠。
  m.interior.traverse(o=>{if(/^i_(?:screen|gauge)$/.test(o.material?.name))o.visible=false});
  const controls=instruments({cabin,place,block,line,dark,alloy,leather,veneer,steer,eye,gt,luxe,ev,accent,cy,cz,y,z});
  // 自适应真座椅宽度，避免旧外壳座椅挡住所选内饰。
  const screenPlaces=[];
  if(!front.isEmpty()){
    const base=front.min.y,top=front.max.y,seatWidth=Math.min(.245,(front.max.x-chairX)),depth=front.max.z-backZ;
    for(const side of [-1,1]){
      const sx=side*chairX;
      for(const k of [-1,1]){
        const bx=sx+k*(seatWidth-.021);
        block(leather,bx,base+.128,backZ+depth*.545,.066,.109,depth*.77,.032);
        block(dark,bx,base+.17,backZ+depth*.545,.044,.029,depth*.675,.014);
        const h=Math.min(.468,(top-base)*.63);
        block(leather,bx,base+.175+h*.46,backZ+.128,.067,h,.16,.032,-.16);
        block(alloy,bx-k*.014,base+.175+h*.46,backZ+.205,.003,h*.84,.004,0,-.16);
        block(dark,sx+k*.093,base+.133,backZ+depth*.58,.004,.019,depth*.65);
      }
      // 立体滚边与肩部支撑
      block(leather,sx,base+.334,backZ+.163,.324,.32,.086,.035,-.16);
      for(let j=0;j<4;j++)block(leather,sx,base+.25+j*.058,backZ+.224-j*.0093,.303,.056,.028,.013,-.16);
      for(const k of [-1,1])block(veneer,sx+k*.15,base+.335,backZ+.206,.004,.28,.004,0,-.16,0);
    }
  }
  const isRear=!two&&!front.isEmpty()&&!back.isEmpty()&&back.min.z<front.min.z-.43;
  if(isRear){
    // 两张椅背独立装饰。后排屏低于挡风玻璃下沿，带铝制细框和弧面托架。
    const top=front.max.y,bottom=front.min.y,level=top-.167;
    for(const k of [-1,1]){
      const x=k*chairX;
      block(leather,x,top-.308,backZ-.006,.446,.559,.061,.029,-.035);
      for(const s of [-1,1]){
        block(dark,x+s*.212,top-.295,backZ-.018,.035,.507,.059,.017);
        block(alloy,x+s*.192,top-.281,backZ-.046,.003,.48,.005);
        block(alloy,x+s*.057,top+.069,backZ+.05,.012,.15,.016);
      }
      block(leather,x,top+.111,backZ+.028,.29,.162,.11,.044);
      block(alloy,x,top+.058,backZ-.032,.205,.004,.013);
      block(veneer,x,level-.15,backZ-.047,.389,.056,.026,.009);
      block(line,x,level-.121,backZ-.061,.371,.005,.008);
      block(dark,x,bottom+.141,backZ-.05,.36,.123,.027,.012);
      block(alloy,x,bottom+.194,backZ-.067,.323,.008,.008);
      if(luxe||ev||c.id==='taxi'&&k===-1){
        block(alloy,x,level,backZ-.057,.35,.194,.02,.009);
        block(dark,x,level,backZ-.068,.344,.186,.012,.006);
        screenPlaces.push([x,level,backZ-.075]);
      }
    }
    const consoleZ=backZ-.115;
    block(dark,0,bottom+.18,consoleZ+.1,.243,.342,.202,.035);
    block(veneer,0,bottom+.32,consoleZ,.222,.072,.014,.006);
    for(let i=0;i<5;i++)block(alloy,0,bottom+.291+i*.012,consoleZ-.009,.185,.002,.009);
    if(luxe){
      block(leather,0,back.min.y+.147,back.min.z+.298,.274,.223,.449,.044);
      block(veneer,0,back.min.y+.259,back.min.z+.394,.24,.019,.214,.009);
      for(const sign of [-1,1]){
        place(alloy,new T.TorusGeometry(.042,.004,5,24),sign*.055,back.min.y+.274,back.min.z+.424,Math.PI/2);
        place(dark,new T.CylinderGeometry(.039,.039,.008,20),sign*.055,back.min.y+.272,back.min.z+.424);
      }
    }
  }
  done();
  const appliques=[];
  for(const [key,door] of Object.entries(m.doors||{})){
    const s=key.endsWith('l')?1:-1,b=localBounds(door,door,/^i_door_soft$/);
    if(b.isEmpty()||b.max.z-b.min.z<.22)continue;
    const inlay=new T.Group();inlay.name='贴门 · 装饰带';inlay.visible=false;door.add(inlay);appliques.push(inlay);
    const edge=(s===1?b.min.x:b.max.x)-s*.011,top=b.max.y+.085,length=(b.max.z-b.min.z)*1.36,center=(b.max.z+b.min.z)/2;
    const {block,place,done}=batch(inlay);
    block(veneer,edge,top,center,.035,.084,length,.014);
    block(alloy,edge-s*.02,top+.039,center,.008,.006,length-.026);
    block(line,edge-s*.02,top-.036,center,.008,.005,length-.023);
    block(dark,edge-s*.02,top-.003,center+.12*length,.027,.045,.166,.013);
    block(alloy,edge-s*.035,top+.002,center+.12*length,.015,.016,.128,.007);
    for(let i=0;i<3;i++)place(alloy,new T.TorusGeometry(.017+.009*i,.0026,5,19),edge-s*.019,top,center+.34*length,0,Math.PI/2);
    // 悬浮扶手、车门缝线、同轴音响及防护网
    const gx=edge-s*.049,gy=top-.206,gz=center+.335*length;
    block(leather,edge,top-.18,center,.063,.27,length*.93,.029);
    block(alloy,edge-s*.034,top-.288,center,.006,.004,length*.87);
    place(dark,new T.CylinderGeometry(.078,.078,.023,40),gx,gy,gz,0,0,Math.PI*.5);
    for(let j=-6;j<=6;j++)block(alloy,gx-s*.013,gy+j*.01,gz,.004,.002,2*Math.sqrt(.0049-.0001*j*j));
    for(let j=0;j<2;j++)place(alloy,new T.TorusGeometry(.074-j*.041,.0035,6,40),gx-s*.016,gy,gz,0,Math.PI/2);
    for(let j=0;j<3;j++)block(alloy,edge-s*.038,top-.079,center-.15*length+j*.036,.011,.014,.026,.004);
    block(leather,edge-s*.05,top-.157,center,.123,.062,length*.51,.021);
    block(dark,edge-s*.069,top-.123,center+.107,.041,.012,.071,.005);
    block(alloy,edge-s*.069,top-.115,center+.118,.031,.006,.019,.002);
    done();
  }
  // 透过后窗内的座椅遮挡来显示屏，普通驾驶和远处车流不创建动态屏幕纹理。
  let screen;
  function cabinText(title,price,remaining){
    if(!screenPlaces.length)return;
    if(!screen){
      const cv=document.createElement('canvas');cv.width=512;cv.height=256;
      screen=new T.CanvasTexture(cv);screen.colorSpace=T.SRGBColorSpace;screen.anisotropy=4;
      const material=new T.MeshBasicMaterial({map:screen,toneMapped:false});material.userData.noToy=true;
      const geo=new T.PlaneGeometry(.324,.166).rotateY(Math.PI);
      for(const [x,y,z] of screenPlaces){const panel=new T.Mesh(geo,material);panel.name='后排 · 行程屏';panel.position.set(x,y,z-.002);cabin.add(panel);}
    }
    const q=screen.image.getContext('2d');
    const gradient=q.createLinearGradient(0,0,512,256);
    gradient.addColorStop(0,'#102032');gradient.addColorStop(1,'#133f5c');q.fillStyle=gradient;q.fillRect(0,0,512,256);
    if(title==null){
      const dusk=q.createLinearGradient(0,0,0,256);
      dusk.addColorStop(0,'#133257');dusk.addColorStop(.65,'#c48072');dusk.addColorStop(1,'#184765');
      q.fillStyle=dusk;q.fillRect(0,0,512,256);q.fillStyle='#fff0bf';
      q.beginPath();q.arc(369,114,48,0,6.29);q.fill();
      for(let j=0;j<36;j++){const h=12+Math.abs(Math.sin(j*j*.42))*42;q.fillStyle='#243644';q.fillRect(15*j,203-h,16,h);}
      for(let j=0;j<2;j++){
        q.fillStyle='#172d46';q.beginPath();q.moveTo(417-j*56,190);q.lineTo(417-j*56,48+j*27);
        q.quadraticCurveTo(477-j*56,94,468-j*56,190);q.fill();
      }
      q.fillStyle='#fff7e1';q.font='bold 39px Microsoft YaHei';q.fillText('厦门 · 山海之间',27,72);
      q.font='bold 17px Arial';q.fillText('XIAMEN   /   COASTAL DRIVE',29,111);
      screen.needsUpdate=true;return;
    }
    q.fillStyle='#81f3d8';q.font='bold 31px Microsoft YaHei';q.fillText('鹭约车   /   在途',29,51);
    if(Number.isFinite(remaining)){
      q.textAlign='right';q.font='bold 28px Microsoft YaHei';
      q.fillText('还剩 '+(remaining<1000?Math.ceil(remaining/10)*10+' 米':(remaining*.001).toFixed(1)+' 公里'),482,51,240);
      q.textAlign='left';
    }
    q.fillStyle='#ffffff';q.font='bold 49px Microsoft YaHei';q.fillText(title.slice(0,10),28,119,460);
    q.fillStyle='#ffd394';q.font='bold 37px Microsoft YaHei';q.fillText('¥ '+price,30,210);
    q.strokeStyle='#71d2be';q.lineWidth=8;q.beginPath();q.moveTo(164,206);q.lineTo(240,206);q.lineTo(286,165);q.lineTo(466,165);q.stroke();
    q.fillStyle='#fdb677';q.beginPath();q.arc(466,165,14,0,2*Math.PI);q.fill();screen.needsUpdate=true;
  }
  const tones=[accent,'#76f2ff','#b3a0ff','#ff8f79','#ffdb97'];
  function light(i){line.color.set(tones[i]);line.emissive.copy(line.color);line.emissiveIntensity=i===0?1.3:1.7;}
  if(screenPlaces.length)cabinText();
  const spec={eye,steer,front,back,chairX,backZ,width,cy,cz,y,z,isRear,hide,gt,luxe,ev,accent};
  m.saloon={spec,speed:controls.speed,cabinText,light,setInside(on){if(!on)controls.speed(0);for(const g of appliques)g.visible=!!on;},tones};
}

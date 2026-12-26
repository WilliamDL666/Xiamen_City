// 将骑楼原始开间投到同一张图集。拱窗、釉面花砖、阳台花箱按街区合成，
// 不复制楼体、遮挡体或碰撞。沿用每栋的真实变换，包含路口窄面和缩放。
function balconyAtlas(ctx) {
  const T=ctx.THREE, [atlas,g]=ctx.cv(1024,1024);
  const tex=new T.CanvasTexture(atlas);
  tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(c,w)=>{g.lineWidth=w;g.strokeStyle=c;g.stroke();};
  const grad=(...colors)=>{
    const v=g.createLinearGradient(0,24,0,480);
    colors.forEach((c,i)=>v.addColorStop(i/(colors.length-1),c));
    return v;
  };
  for(let j=0;j<2;j++) {
    g.save();
    g.translate(j*384,0);
    // 外层白石券拱、金色包边和内层胡桃木窗框。
    g.beginPath(); g.moveTo(33,474); g.lineTo(33,193);
    g.arc(192,193,159,Math.PI,Math.PI*2);g.lineTo(351,474);g.closePath();
    g.fillStyle=j?grad('#303256','#6a577b','#ffba62','#fff0ad'):grad('#122f59','#3266a1','#80bfdb','#e8c699');
    g.fill();
    for (const [c,w] of [['#846255',50],['#fff1d4',44],['#e4c4a4',32],['#522b28',22],['#ac582f',10]]) line(c,w);
    g.save();g.clip();
    g.beginPath();g.moveTo(5,181);g.lineTo(315,15);g.lineTo(340,140);g.lineTo(5,320);
    g.fillStyle='rgba(255,255,246,.22)';g.fill();
    for(let i=1;i<=3;i++) {
      const a=i*Math.PI/4;
      g.beginPath();g.moveTo(192,191);g.lineTo(192+156*Math.cos(a),191-156*Math.sin(a));line('#562c21',10);
    }
    for(const x of [134,250]) {
      fill('#572d26',x-8,191,16,282);
      fill('#ffc079',x+4,191,4,282);
    }
    fill('#582e1e',30,183,330,21); fill('#efac65',30,201,330,4);
    fill('#582e1e',30,325,330,9);g.restore();
    fill('#a48577',8,464,368,30);fill('#ffefd1',6,465,372,16);g.restore();
  }
  // 釉面花砖和花槽色块，邻格留一圈空白以免缩小时串色。
  fill('#cbad87',776,10,240,240);
  fill('#fff5d9',782,16,228,228);
  g.save();g.translate(896,130);
  for(let i=0;i<8;i++) {
    g.rotate(Math.PI/4);
    g.fillStyle=i%2?'#17647c':'#20539a';
    g.beginPath(); g.ellipse(0,64,16,33,0,0,2*Math.PI);g.fill();
    fill('#e49332',-7,23,14,14);
  }
  g.restore();
  fill('#af562e',780,280,230,210);
  fill('#693023',780,295,230,25);
  fill('#ed9b53',780,282,230,12);
  fill('#793521',780,460,230,30);
  // 同图集里留出一块给石柱浅浮雕。先画背光线，再沿受光边描金。
  fill('#bd9276',779,269,177,233);
  fill('#fff0ce',785,274,165,223);
  fill('#d6af92',793,278,149,215);
  fill('#f5dfbe',798,281,139,210);
  g.save();g.translate(868,387);g.scale(.94,.54);
  for(const sign of [1,-1]) {
    g.save();g.scale(1,sign);
    for(const rot of [-1,1]) {
      g.save();g.scale(rot,1);
      for(const [d,c,width] of [[5,'#925d47',8],[-2,'#fff9e4',9],[0,'#d3ab75',3]]) {
        g.beginPath();g.moveTo(2,0);
        g.bezierCurveTo(54,52+d,49,108+d,21,103+d);
        g.bezierCurveTo(3,100+d,8,70+d,24,72+d);
        g.bezierCurveTo(39,74+d,33,90+d,25,88+d);
        line(c,width);
        g.beginPath();g.moveTo(5,41+d);
        g.quadraticCurveTo(-4,137+d,54,128+d);
        g.quadraticCurveTo(0,139+d,1,178+d);
        line(c,width);
      }
      g.restore();
    }
    g.restore();
  }
  g.restore();
  const flowers=new Image();
  flowers.onload=()=>{
    g.drawImage(flowers,4,519,1016,497);
    tex.needsUpdate=true;
  };
  flowers.src='../assets/textures/anime/bougainvillea.webp?v=1012';
  return tex;
}

export function dressArcades(ctx) {
  const {THREE:T,scene,camera}=ctx;
  const chunks=new Map(), mat=new T.Matrix4();
  for(const mesh of scene.children) {
    const k=mesh.userData.arcadeKit;
    if(!k && !mesh.userData.flowerBox) continue;
    for(let j=0;j<mesh.count;j++) {
      mesh.getMatrixAt(j,mat);
      const e=mat.elements, x=e[12], z=e[14];
      const key=Math.floor(x/128)+','+Math.floor(z/128);
      if(!chunks.has(key)) chunks.set(key,{pos:[],uv:[],index:[]});
      const {pos,uv,index}=chunks.get(key);
      function point(x,y,z) {
        pos.push(e[12]+e[0]*x+e[8]*z,e[13]+e[5]*y,e[14]+e[2]*x+e[10]*z);
      }
      function panel(x,y,w,h,z,u,v,a,b,zt=z) {
        const i=pos.length/3;
        point(x-w/2,y,z); point(x+w/2,y,z);
        point(x+w/2,y+h,zt); point(x-w/2,y+h,zt);
        uv.push(u/1024,1-b/1024,a/1024,1-b/1024,a/1024,1-v/1024,u/1024,1-v/1024);
        index.push(i,i+1,i+2,i,i+2,i+3);
      }
      // 步行街木花箱沿用原有位置和坐凳的朝向。两侧花枝略向外垂。
      if(mesh.userData.flowerBox) {
        for(const side of [-1,1]) {
          const s=side===1?.94:1;
          panel(side*.065,.716,2.67,s,.49*side,side===1?4:1020,518,side===1?1020:4,1019,.16*side);
          for(let a=-2;a<=2;a++) panel(a*.49,.12,.47,.47,side*.553,778,13,1014,247);
        }
        continue;
      }
      const origin=k.x0 || 0;
      // 转角楼按原来的 6 米圆弧来排窗，每隔一段是实墙，保留原有窗台。
      if(k.corner && k.cr) {
        const sign=k.corner==='R'?1:-1, cx=sign>0?k.w-k.cr:k.cr;
        for(let j=0;j<4;j++) {
          const a=sign*(1.5+2*j)*Math.PI/16, co=Math.cos(a),si=Math.sin(a);
          const centerX=cx+(k.cr+.088)*si, centerZ=(k.cr+.088)*co-k.cr;
          for(let f=0;f<k.floors;f++) {
            const i=pos.length/3, y=6.053+f*3.6, u=(j+f)%3===2?384:0;
            for(const [d,h] of [[-.68,0],[.68,0],[.68,2.31],[-.68,2.31]]) {
              point(centerX+d*co,y+h,centerZ-d*si);
              uv.push((u+(d<0?0:384))/1024,h?1:520/1024);
            }
            index.push(i,i+1,i+2,i,i+2,i+3);
          }
        }
      }
      for(let i=0;i<k.bays;i++) {
        const seed=Math.abs(Math.floor(x*7+z*5)+i*17);
        const mid=origin+(i+.5)*k.bay;
        for(let f=0;f<k.floors;f++) {
          const u=(seed+f*19)%5<2 ? 384 : 0;
          panel(mid,5.975+f*3.6,1.99,2.505,.168,u,0,u+384,504);
        }
        for(const side of [-1,1]) {
          const column=mid+side*(k.bay/2-.49);
          panel(column,.064,.56,.59,.165,778,13,1014,247);
          panel(column,.78,.56,3.02,.063,780,270,954,501);
        }
        if(seed%5<2 || seed%11===4) {
          const s=seed%2 ? 1.09 : .91, flip=seed%3===0;
          panel(mid,5.59,2.12*s,.35,.82,973,283,1008,488);
          panel(mid,5.21,3.46*s,1.86*s,1.125,flip?1020:4,518,flip?4:1020,1019,.79);
        }
      }
    }
  }
  if(!chunks.size) return;
  const map=balconyAtlas(ctx);
  const material=new T.MeshStandardMaterial({
    map,alphaTest:.45,roughness:.8,metalness:0,emissiveMap:map,emissive:0xffedd3,
    emissiveIntensity:.21,side:T.DoubleSide
  });
  const objects=[];
  for (const {pos,uv,index} of chunks.values()) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();
    const o=new T.Mesh(g,material);
    o.name='qilou_blossoms';o.receiveShadow=true;
    scene.add(o);objects.push(o);
  }
  return (on,night)=>{
    material.emissiveIntensity=.21+night*.22;
    const eye=camera.position;
    for(const o of objects) {
      const bounds=o.geometry.boundingSphere;
      o.visible=on && eye.distanceToSquared(bounds.center)<(185+bounds.radius)**2;
    }
  };
}

import * as T from 'three';

// 建业路 1 口的近景附层，沿用原模型的局部坐标和可见距离。原站牌、楼梯和碰撞保持不变。
export function addJianyeGate(ctx, root, {HW, cant}) {
  const w = HW + .25, front = -cant - .26, end = 8.78, cz = (end + front) / 2, length = end - front;
  const ink = '#172e51', blue = '#274871', brass = '#efae55', warm = '#ffe3a0', red = '#a53d2c';
  const paint = new T.Color(), pos = [], rgb = [], tint = [], light = [];
  // 屋面、瓦楞、灯具、包边共用一次绘制，暗面在建模时着色。
  function tri(a, b, c, color, lum = 1) {
    paint.set(color).multiplyScalar(lum);
    pos.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) rgb.push(paint.r, paint.g, paint.b);
  }
  function face(a,b,c,d,color,lum) {
    tri(a,b,c,color,lum); tri(a,c,d,color,lum);
  }
  function box(x,y,z,W,H,D,color,lum = 1) {
    const corners = [];
    for (const u of [-1,1]) for (const v of [-1,1]) for (const t of [-1,1])
      corners.push([x+u*W/2, y+v*H/2, z+t*D/2]);
    const side = (a,b,c,d,k) => face(corners[a],corners[b],corners[c],corners[d],color,lum*k);
    side(0,1,3,2,.69);side(4,5,7,6,.94);side(0,1,5,4,.62);
    side(2,3,7,6,1.24);side(0,2,6,4,1);side(1,3,7,5,.85);
  }
  function rod(a, b, r, color, lum = 1, n = 6) {
    const dir = new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize();
    const u = new T.Vector3().crossVectors(dir, Math.abs(dir.y)>.98 ? new T.Vector3(1,0,0) : new T.Vector3(0,1,0)).normalize();
    const v = new T.Vector3().crossVectors(dir,u);
    const edge = (p,i) => new T.Vector3().fromArray(p)
      .addScaledVector(u,r*Math.cos(i*2*Math.PI/n)).addScaledVector(v,r*Math.sin(i*2*Math.PI/n)).toArray();
    for (let i=0;i<n;i++) {
      const p=edge(a,i), q=edge(a,i+1);
      face(p,q,edge(b,i+1),edge(b,i),color,lum*(.85+.3*(p[1]-a[1])/r));
      tri(a,p,q,color,lum);
    }
  }

  // 四坡红瓦。四角向上翘，灰白脊瓦沿着斜脊延伸到翘头。
  const eave = 4.29, ridge = 5.96, ridgeHalf = length/2-w;
  const point = (side, s, t) => {
    const across = side % 2 === 0, sign = side < 2 ? -1 : 1;
    const y = eave + (ridge-eave)*Math.pow(t,1.19) + .235*Math.pow(s,6)*(1-t);
    return across ? [s*w*(1-t), y, cz+sign*(length/2-w*t)] :
      [sign*w*(1-t), y, cz+s*(length/2-w*t)];
  };
  const tiles = ['#c14a36','#b73928','#bb432c','#ce5138'];
  for (let f=0;f<4;f++) {
    const count = Math.ceil((f%2 ? length : 2*w)/.31);
    for (let i=0;i<count;i++) {
      const s = i/count*2-1, next=(i+1)/count*2-1;
      for (let j=0;j<9;j++) {
        const t=j/9, h=(j+1)/9, a=point(f,s,t), b=point(f,next,t), c=point(f,next,h), d=point(f,s,h);
        face(a,b,c,d,tiles[(i*5+j)%4],.88);
        const lower = p => [p[0],p[1]-.043,p[2]];
        face(a,b,lower(b),lower(a),'#79302a');
        if (j===0) face(a,b,[b[0],3.96,b[2]],[a[0],3.96,a[2]],red);
      }
      for (let j=0;j<4;j++) rod(point(f,s,j/4),point(f,s,(j+1)/4),.057,'#ef7852',1.08,5);
    }
  }
  rod([0,ridge,cz-ridgeHalf],[0,ridge,cz+ridgeHalf],.108,'#eee0c5');
  box(0,3.692,cz,w*2-.04,.64,length-.04,'#8e3028');
  // 檐口及顶板仅包住雨棚高度，不进入楼梯。
  for (const s of [-1,1]) {
    for (const t of [-1,1]) {
      const x=s*w, z=cz+t*length/2;
      rod([x*1.045,4.76,z+t*.16],[x,4.54,z],.096,'#fff0d5');
      for (let j=0;j<6;j++) rod(point(t<0?0:2,s,j/6),point(t<0?0:2,s,(j+1)/6),.096,'#eee2d0');
      box(x*.997,3.66,z-t*.085,.16,.59,.17,red);
    }
    for (const [y,size,col,k] of [[4,.085,'#f99963',.9],[3.914,.065,'#702634',1],[3.48,.093,'#d36a40',1],[3.386,.065,brass,1.3],[3.326,.035,warm,2]]) {
      box(0,y,cz+s*length/2,w*2,size,.079,col,k);
      box(s*w,y,cz,.079,size,length,col,k);
    }
    for (let i=0;i<30;i++) box(s*w,3.69,front+(i+.5)*length/30,.079,.36,.041,'#cb5d3d');
    for (let i=0;i<20;i++) box((i-9.5)*w/10,3.69,cz+s*length/2,.04,.36,.079,'#cb5d3d');
    box(s*1.68,3.312,cz,.091,.029,length-.35,warm,2);
    box(s*2.364,1.41,-.137,.24,2.81,.105,ink);
    box(s*2.37,1.33,-.196,.041,2.37,.025,brass);
    box(s*2.413,.61,4.16,.164,.081,7.88,'#f1dbbb');
    for(let j=0;j<8;j++) for(let k=0;k<2;k++)
      box(s*2.415,.15+.29*k,.79+j*.981,.151,.281,.969,['#ac9689','#c8b5a6','#bca99e'][(j+2*k)%3]);
    for (let i=0;i<=6;i++) {
      const z=.35+i*7.65/6;
      box(s*2.394,1.926,z,.184,2.75,.126,ink);
      box(s*2.492,1.924,z-.047,.018,2.69,.016,'#7396bf');
      if(i===6) continue;
      const pane=(y1,y2,z1,z2,col,a,b,skew=0) => {
        const x=s*2.393;
        paint.set(col);
        for (const k of [0,1,2,2,3,0]) {
          tint.push(x,k>1?y2:y1,(k===1||k===2?z2:z1)+(k>1?skew:0));
          light.push(paint.r,paint.g,paint.b,k>1?b:a);
        }
      };
      pane(.65,2.87,z+.068,z+1.21,'#68caff',.42,.075);
      pane(.65,2.87,z+.072,z+1.205,'#ffdc95',.035,.38);
      pane(.67,2.86,z+.18,z+.37,'#e7faff',.03,.25,.52);
      pane(.67,2.86,z+.41,z+.441,'#fff2da',.08,.3,.52);
      box(s*2.403,2.856,z+.63,.109,.088,1.29,ink);
      box(s*2.415,2.782,z+.63,.08,.032,1.14,warm,1.42);
    }
    box(s*2.369,3.087,4.12,.173,.394,7.97,blue);
    box(s*2.474,3.026,4.12,.045,.031,7.97,brass);
    for(let j=0;j<4;j++) {
      const z=.25+j*1.88;
      box(s*.84,3.125,z,.049,.34,.049,ink);
      box(s*.84,2.944,z,.72,.093,.39,brass);
      box(s*.84,2.897,z,.67,.045,.34,'#fff3c2',1.9);
    }
    for(let j=0;j<7;j++) box(s*1.99,-.02-j*.24,.26+j*.76,.063,.05,.676,'#ffce88',2);
  }
  // 楼梯尽头的海港剪影饰墙，遮住原模型后墙的空白面。
  box(0,1.625,7.952,4.57,3.22,.07,'#325577');
  for (let j=0;j<21;j++) {
    const h=.6+Math.pow(Math.sin(j*.94),2)*.46+(j===7||j===9 ? .81 : 0);
    const x=(j-10)*.214;
    box(x,h/2+.35,7.902,.21,h,.06,j%2 ? '#5487a9':'#8ab7c8');
    for (let k=0;k<Math.floor(h/.22);k++)
      box(x,.42+k*.22,7.862,.121,.044,.025,(j+k)%3?'#bfe5e7':'#fbcc7d');
  }
  for(const y of [.34,2.65]) box(0,y,7.84,4.43,.046,.039,warm,1.75);
  // 立柱沿用原圆灯箱，补上石座和细金色收边。
  for(let j=0;j<3;j++) box(HW+.55,.102+j*.208,-cant+.5,.656,.2,.656,j%2?'#a49c92':'#c4b6aa');
  for(const h of [.652,3.89]) box(HW+.55,h,-cant+.5,.305,.044,.305,brass);
  // M 悬牌位于门楣外侧，字牌与站口号前方保留视线。
  const sx=1.72, sy=3.725, sz=front-.11;
  box(sx,sy,sz,1.12,.884,.18,ink);
  box(sx,sy,sz-.102,1.052,.803,.065,'#fa610c',1.18);
  const letter=[[-.354,-.291],[-.354,.289],[0,-.021],[.354,.289],[.354,-.291]];
  const at=([x,y])=>[x+sx,y+sy,sz-.166];
  for(let i=1;i<letter.length;i++) rod(at(letter[i-1]),at(letter[i]),.068,'#fff3b3',2);
  const solid = new T.BufferGeometry(), glass = new T.BufferGeometry();
  solid.setAttribute('position', new T.Float32BufferAttribute(pos,3));
  solid.setAttribute('color', new T.Float32BufferAttribute(rgb,3));
  glass.setAttribute('position', new T.Float32BufferAttribute(tint,3));
  glass.setAttribute('color', new T.Float32BufferAttribute(light,4));
  for (const g of [solid,glass]) {
    const m = new T.MeshBasicMaterial({vertexColors:true, side:T.DoubleSide, transparent:g===glass, depthWrite:g!==glass});
    m.userData.noToy=true; m.forceSinglePass=true;
    const mesh = new T.Mesh(g,m);
    mesh.renderOrder = g===glass ? 3 : 0;
    root.add(mesh);
  }
  // 地面软光与檐下斑影共用一张贴图，不添加实时点光。
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=384;
  const g=canvas.getContext('2d');
  function pool(x,y,r,opacity) {
    const grad=g.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,'rgba(255,185,85,'+opacity+')');
    grad.addColorStop(.68,'rgba(255,145,55,'+opacity*.33+')');
    grad.addColorStop(1,'rgba(255,130,25,0)');
    g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r);
  }
  pool(192,157,180,.33);
  for (let i=0;i<68;i++) pool(190+Math.sin(i*13.7)*132,198+Math.cos(i*4.01)*132,4+i%13,.27);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  const glow = new T.MeshBasicMaterial({map:tex, blending:T.AdditiveBlending, transparent:true,depthWrite:false});
  glow.userData.noToy = true;
  const planes=[];
  for(const [x,y,z,width,depth] of [[0,.075,-3.06,5.61,5.96],[0,.027,-8,12,11],[4.55,.027,3.25,4.1,9]]) {
    const p=new T.PlaneGeometry(width,depth); p.rotateX(-Math.PI/2);p.translate(x,y,z);
    planes.push(p);
  }
  const floor=new T.BufferGeometry();
  for (const attr of ['position','uv']) floor.setAttribute(attr,new T.Float32BufferAttribute(planes.flatMap(o=>Array.from(o.toNonIndexed().attributes[attr].array)),attr==='position'?3:2));
  const patch=new T.Mesh(floor,glow);patch.renderOrder=1;root.add(patch);
  glow.opacity=ctx.U?.uNight?.value??0;
  ctx.onTod.push(t=>{glow.opacity=t.night||0;});
  return true;
}

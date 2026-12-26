// 一主四从，四坡锥顶、四角楼和柱架。依据厦大建院嘉庚楼群记录及用户 09 / 10 / 12 / 15 / 18 图。
// https://archt.xmu.edu.cn/info/1013/12943.htm
import {masonry} from './coast_batch.js?v=1012';
const pi=Math.PI,granite='#e5dacf',white='#fff4df',frame='#f9ecda',seam='#ad9387',gray='#928984',
  brick='#963e35',dark='#462e2a',tile='#be4836',ridge='#e46543',jade='#3a858c',shadow='#466784',
  cap='#efc692',lit='#ffda8f',stone='#cbb7a8';

function truncate(root,top=13.85){
  // 只替换旧塔身，保留有实际碰撞的拱廊基座和原位连廊。
  root.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry,idx=g.index?.array,pos=g.attributes.position,keep=[];
    for(let k=0;k<(idx?idx.length:pos.count);k+=3){
      const a=idx?idx[k]:k,b=idx?idx[k+1]:k+1,c=idx?idx[k+2]:k+2;
      if(Math.max(pos.getY(a),pos.getY(b),pos.getY(c))<=top)keep.push(a,b,c);
    }
    if(keep.length)g.setIndex(keep);else o.visible=false;
  });
}

// 在局部 +Z 立面上画实体半拱。外圈用浅花岗石、内圈做进深，窗洞随弧面收口。
function portal(q,x,y,z,r,high,litWindow){
  const {beam,box,face,panel}=q;
  panel(x,y+high/2,z,r*2,high,jade,litWindow);
  for(let i=0;i<16;i++){
    const v=a=>[x+r*Math.cos(a),y+high+r*Math.sin(a),z];
    const a=v(i*pi/16),b=v((i+1)*pi/16);
    face([[x,y+high,z],a,b],jade,litWindow);
    beam(a,b,.28,frame,.23,.32);
    if(i&&i%2===0)beam([x,y+high,z+.04],[a[0],a[1],z+.04],.079,granite,.18);
  }
  for(let s of [-1,1]){
    box(x+s*r,y+high/2,z, .36,high,.34,frame,.21);
    box(x+s*r,y+high,z,.64,.28,.51,white,.41);
    box(x+s*r,y+.176,z,.68,.35,.64,frame,.32);
  }
  for(let k=-3;k<=3;k++)box(x+r*k/4,y+high/2,z+.05,.074,high,.09,frame,.1);
  for(let k=0;k<4;k++)box(x,y+high*k/3,z+.07,r*2,.091,.09,white,.21);
  box(x,y+high+r,z,.49,.53,.57,white,.6);
}
function tiledCrown(q,x,y,z,r,h,n=17){
  const {face,beam}=q;
  const crown=(u,v,a)=>{
    const rad=r*(1-.824*v),b=rad*u;
    return [x+Math.cos(a)*b+Math.sin(a)*rad,
      y+h*(.84*v+.16*v*v)+h*.102*u*u*(1-v)**3,
      z-Math.sin(a)*b+Math.cos(a)*rad];
  };
  for(let j=0;j<4;j++){
    const a=j*pi/2,p=(u,v)=>crown(u,v,a);
    const steps=n>6?5:2;
    for(let i=0;i<n;i++){
      const u=-1+i*2/n,t=u+2/n;
      for(let k=0;k<steps;k++){
        const y0=k/steps,y1=(k+1)/steps;
        face([p(u,y0),p(t,y0),p(t,y1),p(u,y1)],i%3?tile:'#bc4033','#7f3528');
        if(i===0)beam(p(u,y0),p(u,y1),r*.052,frame,'#ffae5c');
        else if(n>6)beam(p(u,y0),p(u,y1),r*.009,ridge,'#893822');
      }
      const edge=p(u,0),next=p(t,0);
      beam(edge,next,r*.053,dark,'#f49146',r*.031);
      if(n>6)face([edge,next,[x,y-.3,z]],dark,.08);
    }
    beam(p(-1,1),p(1,1),r*.045,cap,lit);
  }
}
function songen(ctx,building){
  truncate(building.root);
  const q=masonry(ctx,building.root,'颂恩楼 · 拱窗、白石角楼和四坡冠'),{box:b,panel,beam,at,orb,pole}=q;
  const H=3.92,N=16,base=11.4,top=base+N*H;
  b(0,(top+base)/2,0,30.3,top-base,30.3,granite,.115);
  for(let side=0;side<4;side++){
    at(0,0,0,side*pi/2);
    // 四组竖向绿玻窗以跨层白石拱眉收口，边翼细长的条形窗改成内凹洞口。
    b(0,base+H*8,15.31,18.5,H*16,.36,stone,.086);
    b(0,base+H*7.29,15.56,15.42,H*14.56,.168,shadow,.06);
    for(let k=0;k<N;k++){
      const y=base+k*H;
      b(0,y+.172,15.48,25.86,.346,.762,white,k<2 ? .21:.14);
      b(0,y+.397,15.489,24.35,.106,.718,seam,.26);
      if(k<14)for(let j=0;j<8;j++){
        const x=(j-3.5)*1.912;
        const sunny=(k*7+Math.floor(j/3)*3+side*11+((j+k)%3===1?2:0))%29;
        const lamp=sunny>25?'#bfa075':sunny>16?'#587282':sunny<3?'#667984':'#253856';
        panel(x,y+2.137,15.736,1.82,3.28,(k+j)%4?'#75acad':'#76a3a1',lamp);
        panel(x,y+3.576,15.765,1.816,.42,'#416579',sunny>18?'#b5946d':'#213653');
        b(x,y+2.782,15.804,1.82,.088,.087,granite,.1);
      }
      for(const s of [-1,1])for(const d of [9.02,11.18,13.37]){
        panel(s*d,y+2.041,15.764,1.36,2.447,shadow,(k+side+Math.floor(d))%4?'#293e5a':'#e9b878');
        b(s*d,y+.81,15.78,1.62,.137,.354,frame,.185);
        panel(s*d,y+1.668,15.807,1.35,.106,white,.1);
      }
    }
    for(let j=-4;j<=4;j++)b(j*1.912,base+7*H,15.73,j%2 ? .112:.207,H*14,.288,white,.15);
    for(let i=0;i<4;i++)portal(q,(i-1.5)*3.825,base+H*14+.391,15.978,1.815,4.809,'#5c9d9f');
    for(const s of [-1,1]){
      const x=s*13.79;
      b(x,base+(top-base)*.5,14.2,4.082,top-base,4.08,frame,.172);
      for(let k=0;k<14;k++){
        const y=base+k*H;
        b(x,y+.524,16.279,4.218,.145,.204,stone,.12);
        panel(x,y+2.22,16.266,.933,1.546,shadow,k%5?'#2c4158':'#e1aa72');
        b(x,y+1.425,16.316,1.153,.136,.192,white,.29);
      }
      for(const dx of [-1.741,1.741]){
        b(x+dx,base+H*7.68,16.376,.218,H*15.39,.395,white,'#f6c884');
        b(x+dx*.772,base+H*7.71,16.294,.164,H*15.46,.154,stone,.205);
      }
      for(const yy of [top-6.33,top-5.82,top-1.926]){
        b(x,yy,16.597,4.614,.284,.756,white,.551);
        b(x,yy-.273,16.473,4.482,.186,.63,stone,.28);
      }
      portal(q,x,top-5.583,16.427,1.005,2.004,'#58797c');
    }
    // 上部平台、挑檐、拱门与透空栏杆。
    b(0,top+.12,14.881,26.39,.472,3.497,white,.561);
    b(0,top+.587,14.8,26.35,.324,3.796,brick,'#efa45e');
    b(0,top+4.89,12.014,23.545,8.633,2.223,granite,.246);
    portal(q,0,top+.837,13.24,4.164,4.48,'#4b969f');
    for(let s of [-1,1]){
      b(s*9,top+4.516,13.413,1.239,7.5,1.785,white,.53);
      b(s*5.127,top+4.516,13.545,.563,7.5,.965,white,.33);
      for(let j of [6.362,7.667,10.606])panel(s*j,top+4.205,13.24,.928,4.99,shadow,'#fdd590');
      b(s*8.95,top+8.54,13.408,7.976,.539,1.28,frame,.45);
    }
    b(0,top+1.795,15.437,24.23,.155,.348,white,.46);
    for(let j=-16;j<=16;j++)b(.73*j,top+1.294,15.393,.142,1.004,.154,frame,.188);
    b(0,top+9.071,13.02,27.5,.381,1.639,brick,.32);
    b(0,top+9.539,13.02,27.886,.391,2.181,white,.54);
    for(let j=-5;j<=5;j++)b(2.411*j,top+10.87,12.355,.422,2.72,.533,granite,.52);
    b(0,top+11.68,12.65,26.362,.44,.794,dark,.37);
  }
  at();
  b(0,top+5,0,23.445,10,23.445,'#32535b',.17);
  b(0,top+10.83,0,20.364,2.576,20.364,'#233949',.08);
  for(const i of [-1,1])for(const j of [-1,1]){
    b(i*13.912,top-.546,j*13.912,4.71,2.615,4.668,granite,.287);
    tiledCrown(q,i*13.912,top+.737,j*13.912,2.777,2.61,5);
    pole(i*13.912,top+3.632,j*13.912,.112,1.18,cap,.591,6,.032);
  }
  tiledCrown(q,0,top+11.778,0,15.52,10.12,21);
  b(0,top+21.84,0,5.5,.459,5.5,brick,.23);
  for(let j=0;j<4;j++){
    at(0,0,0,j*pi/2);
    const line=[[.21,top+25.253,.21],[1.35,top+23.72,1.35],[2.811,top+22.588,2.811],[4.373,top+22.517,4.373],[5.88,top+23.438,5.88]];
    for(let i=1;i<line.length;i++)beam(line[i-1],line[i],.31,white,lit);
  }
  at();pole(0,top+25.34,0,.143,7.068,frame,.71,8,.042);orb(0,top+25.5,0,.497,.497,.497,cap,lit);
  const mesh=q.finish({shadow:true});
  // 真实的灯集中在四角和拱廊之下，办公层只留成组小窗。
  const p=mesh.geometry.attributes.position,lamps=mesh.geometry.attributes.nightLamps;
  for(let j=0;j<p.count;j++){
    const y=p.getY(j),x=Math.min(Math.abs(p.getX(j)),Math.abs(p.getZ(j)));
    const wash=x>11.65?(.175+.62*Math.pow(Math.abs(Math.cos((y-11.4)*.148)),4)):0;
    if(y>top+11||y<base||!wash)continue;
    lamps.setXYZ(j,lamps.getX(j)+wash,lamps.getY(j)+wash*.63,lamps.getZ(j)+wash*.307);
  }
}

function wing(ctx,building){
  // 原翼楼的四坡檐口比端墙挑出 1.5 米。端头收至新山墙背面，避免红瓦穿过拱窗。
  building.root.traverse(o=>{
    if(!o.isMesh||!/^jg_(tile2?|soffit)$/.test(o.material?.name||''))return;
    const g=o.geometry,p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i);
      if(Math.abs(x)>28.2&&y>21.5&&y<22.6)p.setX(i,Math.sign(x)*28.15);
    }
    p.needsUpdate=true;g.computeBoundingSphere();
  });
  const q=masonry(ctx,building.root,'嘉庚楼群 · 红砖山墙与拱窗'),{box:b,panel,at,face}=q;
  for(const side of [-1,1]){
    at(0,0,0,side*pi/2);
    // 中央阶梯式山墙留出原门廊和两侧通行空间。
    b(0,14.893,28.373,9.712,21.641,.626,granite,.142);
    for(const s of [-1,1]){
      for(let j=0;j<5;j++){
        const y=4.72+3.591*j;
        panel(s*4.109,y+1.73,28.713,.836,2.07,shadow,j%3?'#394865':'#f0c887');
        b(s*4.109,y+.66,28.786,1.12,.148,.264,frame,.22);
      }
      b(s*3.371,14.732,28.869,.421,21.08,.535,white,.28);
      b(s*4.99,13.87,28.423,.26,19.66,.464,white,.33);
      face([[s*8.91,22.2,28.673],[s*4.1,22.2,28.673],[s*4.1,25.422,28.673]],brick,.21);
      face([[s*8.91,22.2,28.673],[s*4.1,25.422,28.673],[s*4.1,25.422,26.175],[s*8.91,22.2,26.175]],tile,.12);
      q.beam([s*9.018,22.47,28.715],[s*3.955,25.636,28.715],.263,frame,.36);
    }
    b(0,15.31,28.814,6.322,22.86,.234,brick,.16);
    b(0,26.475,28.213,4.92,2.796,1.508,brick,.158);
    b(0,27.795,28.347,3.433,2.34,1.384,brick,.191);
    for(const [w,h] of [[9.682,25.603],[5.116,27.874],[3.739,29.049]])b(0,h,28.914,w,.211,.734,frame,.397);
    portal(q,0,6.162,29.004,2.052,15.724,'#416977');
    for(let j=1;j<5;j++)b(0,6.203+j*3.184,29.142,4.027,.189,.13,frame,.12);
    b(0,5.97,28.973,6.038,.446,.958,frame,.461);
    b(0,4.789,29.072,4.254,1.522,.146,brick,.21);
    for(let k=-3;k<=3;k++)b(k*.568,4.806,29.147,.244,1.372,.092,dark,.1);
    b(0,4.052,29.254,6.371,.263,2.925,white,.314);
    b(0,3.928,30.493,6.43,.167,.497,brick,'#f4b46b');
  }
  q.finish({shadow:true});
}

export function rebuildSongen(ctx,buildings){
  if(new URLSearchParams(location.search).has('oldjiageng'))return;
  if(buildings.jg_songen)songen(ctx,buildings.jg_songen);
  for(const k of ['jg_a','jg_b','jg_c','jg_d'])if(buildings[k])wing(ctx,buildings[k]);
}

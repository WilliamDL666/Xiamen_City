// 室内细作。用带圆角的小截面扫掠，灯芯和金属嵌条与家具共用顶点色批次。
// 以父物件原点为基准，+Z 为正面。只装饰已有桌面、墙和天花，不添加穿过通道的碰撞体。
import * as T from 'three';

export const crafted=!new URLSearchParams(globalThis.location?.search).has('oldmodel1010');
const {sin,cos,PI,min,max}=Math;
const cache=new Map();
function rgb(c){
  if(c?.isColor)return c;
  if(!cache.has(c))cache.set(c,new T.Color(c));
  return cache.get(c);
}
const ivory='#fff0cf',dark='#243a44';
const style=m=>{m.userData.toy=true;return m};
const pattern=(x,y)=>.5+.5*sin(2.17*x+5.462*y);

export function carve(parent,name,draw,opt={}){
  if(!crafted||!parent)return;
  const p=[],c=[],idx=[],lit=[],sh=[],sidx=[],a=[],labels=[];
  let M=[1,0,0,1,0,0,0,1];
  function apply(q,x,y,z) {
    q.push(M[0]*x+M[1]*z+M[4],y*M[7]+M[5],M[2]*x+M[3]*z+M[6]);
  }
  function at(x,y,z,yaw,s,fn){
    const old=M,t=cos(yaw)*s,q=sin(yaw)*s,[u,v,r,w]=old;
    M=[u*t-v*q,u*q+v*t,r*t-w*q,r*q+w*t,x*u+z*v+old[4],y*old[7]+old[5],x*r+z*w+old[6],old[7]*s];
    fn();M=old;
  }
  function point(x,y,z,color,shade,light=0) {
    const v=rgb(color);
    c.push(v.r*shade,v.g*shade,v.b*shade);lit.push(light);
    apply(p,x,y,z);
  }
  // 每圈从 +Z 朝 +X 排列。profile 为从下到上 [高度、半径、衬色、可选颜色]。
  function stitch(start,n,count,cover=true){
    for(let k=start;k<start+n*(count-1);k+=n){
      for(let j=0;j<n;j++){
        const e=k+(j+1)%n,d=k+j;
        idx.push(d,e,e+n,d,e+n,d+n);
      }
    }
    if(cover){
      const k=start+n*(count-1);
      for(let j=1;j<n-1;j++)idx.push(start,start+j+1,start+j,k,k+j,k+j+1);
    }
  }
  function pot(col,x,y,z,profile,n=12,aspect=1,light=0,shift=0,cap=true){
    const start=p.length/3;
    for(const [h,r,k=1,tone=col] of profile){
      for(let j=0;j<n;j++){
        const a=j*PI*2/n;
        point(x+r*sin(a)+h*shift,y+h,z+r*cos(a)*aspect,tone,k*(1+.07*cos(a*2+.33)),light);
      }
    }
    stitch(start,n,profile.length,cap);
  }
  function ball(col,x,y,z,rx,ry,rz,n=10,lean=0,light=0){
    pot(col,x,y,z,[[-ry,rx*.07,.59],[-ry*.72,rx*.72,.77],[0,rx,.97],[ry*.68,rx*.734,1.09],[ry,rx*.06,1.12]],n,rz/rx,light,lean);
  }
  function disk(col,x,y,z,r,h,n=14,light=0,aspect=1){
    pot(col,x,y,z,[[-.5*h,r,.67],[.5*h,r,1.11]],n,aspect,light);
  }
  function box(col,x,y,z,w,h,d,r=0,yaw=0,light=0){
    const start=p.length/3,cs=cos(yaw),sn=sin(yaw),b=min(h*.26,r*.47);
    const rx=min(r,w*.49,d*.49),half=w*.5-rx,depth=d*.5-rx;
    const n=rx>0?3:1;
    const rings=rx?[[0,-h*.5,.66],[1,-h*.5+b,.8],[1,h*.5-b,1],[0,h*.5,1.08]]:[[1,-h*.5,.72],[1,h*.5,1]];
    for(const [full,yy,k] of rings) {
      const radius=full?rx:max(.00005,rx-b);
      for(let i=0;i<4;i++)for(let j=0;j<n;j++){
        const a=(i+j*.5)*PI*.5;
        const xx=(i<2?half:-half)+sin(a)*radius, zz=(i==0||i==3?depth:-depth)+cos(a)*radius;
        point(x+xx*cs+zz*sn,y+yy,z-xx*sn+zz*cs,col,k*(1+.049*cos(a-.33)),light);
      }
    }
    stitch(start,4*n,rings.length);
  }
  // 沿任意走向并行移动截面。轮廓可用于软管、把手、枝条和座椅滚边。
  function line(col,pts,r=.012,n=5,light=0,closed=false){
    let u=new T.Vector3(1,0,0);
    const t=new T.Vector3(),v=new T.Vector3();
    const start=p.length/3,ct=pts.length;
    for(let i=0;i<ct;i++){
      const [x,y,z,k=1]=pts[i],l=pts[closed?(i-1+ct)%ct:max(0,i-1)],b=pts[closed?(i+1)%ct:min(ct-1,i+1)];
      t.set(b[0]-l[0],b[1]-l[1],b[2]-l[2]).normalize();
      if(Math.abs(u.dot(t))>.985)u.set(0,0,1);
      v.crossVectors(u,t).normalize();u.crossVectors(t,v).normalize();
      for(let j=0;j<n;j++){
        const a=j*PI*2/n,R=sin(a)*r*k,L=cos(a)*r*k;
        point(x+R*u.x+L*v.x,y+R*u.y+L*v.y,z+R*u.z+L*v.z,col,.94+.17*cos(a),light);
      }
    }
    // 起点法向使索引方向与竖直拉伸相同。
    if(closed){
      const e=start+(ct-1)*n;
      for(let i=0;i<n;i++){const j=(i+1)%n;idx.push(e+i,e+j,start+j,e+i,start+j,start+i)}
    }
    stitch(start,n,ct,!closed);
  }
  function ring(col,x,y,z,rx,rz,r=.009,light=0,n=22){
    const q=Array.from({length:n},(_,i)=>[x+sin(i*2*PI/n)*rx,y,z+cos(i*2*PI/n)*rz]);
    line(col,q,r,5,light,true);
  }
  function shade(x,y,z,w,d,strength=.27,n=14){
    const start=sh.length/3;
    apply(sh,x,y,z);a.push(.061,.035,.019,strength);
    for(let i=0;i<n;i++){
      const t=i*PI*2/n;
      apply(sh,x+sin(t)*w,y,z+cos(t)*d);a.push(.061,.035,.019,0);
      sidx.push(start,start+1+i,start+1+(i+1)%n);
    }
  }
  function sign(x,y,z,w,h,title,sub='',bg=dark,ink=ivory,yaw=0,flat=false,kind=''){
    const coords=[],u=cos(yaw),v=sin(yaw);
    for(const [a,b] of [[-1,1],[-1,-1],[1,-1],[1,1]]){
      const q=w*.5*a,r=h*.5*b;
      apply(coords,x+u*q-(flat?v*r:0),y+(flat?0:r),z-v*q-(flat?u*r:0));
    }
    labels.push({coords,title,sub,bg,ink,kind,ratio:w/h});
  }
  // 两片曲面沿滚边缝合。四角稍微上翘，中缝压扁，适合靠枕、沙发和床头。
  function pillow(col,x,y,z,w,h,d,rim,tilt=0,roll=0,quilt=0,n=10) {
    const cs=cos(roll),sn=sin(roll),rr=cos(tilt),ss=sin(tilt);
    const warp=(u,v,s)=>{
      const a=u*w*.5*(.966+.096*v*v-.115*Math.abs(v*u)**8);
      const b=v*h*.5*(.964+.096*u*u-.115*Math.abs(v*u)**8)+.012*(1-v*v)*sin(u*6)*Math.abs(u)**2;
      const k=(1-u*u)*(1-v*v);
      const r=quilt?.86+.13*Math.cos(u*PI*quilt)**2*Math.cos(v*PI*2)**2:1;
      const e=s*d*.5*Math.pow(max(0,k),.349)*r;
      const X=a*cs-b*sn,Y=b*cs+a*sn;
      return [x+X,y+Y*rr-e*ss,z+Y*ss+e*rr+.035*Math.abs(u*v)];
    };
    const hem=[];
    for(const side of [-1,1]){
      const start=p.length/3;
      for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
        const u=2*i/n-1,v=side*(2*j/n-1);
        const [xx,yy,zz]=warp(u,v,side);
        const contrast=.978+.151*v-.135*Math.abs(v*u)-.064*cos(u*21+v*1.58)*Math.pow(v,4);
        const stitch=quilt&&i>0&&i<n&&j>0&&j<n&&((2*j+i)%n===0||(2*j+n-i)%n===0);
        point(xx,yy,zz,col,stitch?contrast*.81:contrast);
        if(i===n||j===n)continue;
        const a=start+j*(n+1)+i,b=a+n+1;
        idx.push(a,a+1,b,b,a+1,b+1);
      }
    }
    for(let j=0;j<n;j++)hem.push(warp(-1+j*2/n,-1,0));
    for(let j=0;j<n;j++)hem.push(warp(1,-1+j*2/n,0));
    for(let j=0;j<n;j++)hem.push(warp(1-j*2/n,1,0));
    for(let j=0;j<n;j++)hem.push(warp(-1,1-j*2/n,0));
    line(rim,hem,min(.0084,d*.037),4,0,true);
  }
  // 披毯、桌旗和帆布共用截面。profile 按从后到前、从上到下的路径依次给出 y,z。
  function drape(tone,rim,x,w,profile,n=22,fringe=true,swell=.013){
    const start=p.length/3,sections=profile.length;
    const pos=(j,u)=>{
      const [y,z]=profile[j],t=j/(sections-1);
      const wave=sin(u*17+1+t)*.66+sin(u*34-t*2)*.26+cos(u*7)*.77;
      return [x+u*w+.018*sin(t*3+u),y+swell*(1.28+wave)+.025*t*t*sin(u*7),z+swell*wave*t+.018*t];
    };
    for(let j=0;j<sections;j++)for(let i=0;i<=n;i++){
      const u=i/n-.5;
      const sel=i===2||i===n-2||j===sections-2;
      point(...pos(j,u),sel?rim:tone,.99+.087*cos(i*3.3)+.031*sin(i*j));
      if(i===n||j===sections-1)continue;
      const s=start+j*(n+1)+i,t=s+n+1;idx.push(s,t,s+1,t,t+1,s+1);
    }
    for(const u of [-.5,.5])line(rim,profile.map((q,j)=>pos(j,u)),.0042,4);
    if(fringe)for(let i=0;i<=n;i++){
      const [x,y,z]=pos(sections-1,i/n-.5);
      line(i%3===0?rim:tone,[[x,y,z],[x+.009*sin(i),y-.045-.011*cos(i*3.7),z+.006,.58]],.006,4);
    }
  }
  const api={drape,pillow,box,disk,pot,line,ring,ball,shade,at,sign};
  draw(api);
  if(!p.length&&!labels.length)return;
  const root=new T.Group();root.name=name;let triangles=0;
  function add(vertices,indices,material,extras){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setIndex(indices);
    for(const [key,values,n] of extras)g.setAttribute(key,new T.Float32BufferAttribute(values,n));
    g.computeBoundingSphere();triangles+=indices.length/3;
    const mesh=new T.Mesh(g,style(material));
    mesh.name=name;mesh.userData.detail1010=true;root.add(mesh);
    return mesh;
  }
  if(p.length){
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.66,metalness:.068});
    mat.onBeforeCompile=s=>{
      s.vertexShader='attribute float lamp;varying float glow;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n glow=lamp;');
      s.fragmentShader='varying float glow;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*(.19+glow);');
    };
    mat.customProgramCacheKey=()=>'carve1010';
    const mesh=add(p,idx,mat,[['color',c,3],['lamp',lit,1]]);
    mesh.geometry.computeVertexNormals();mesh.receiveShadow=true;
  }
  if(sh.length){
    const m=new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-1});
    add(sh,sidx,m,[['color',a,4]]);
  }
  if(labels.length&&typeof document!=='undefined')paintLabels(labels,add);
  root.position.set(opt.x??0,opt.y??0,opt.z??0);root.rotation.y=opt.yaw||0;root.scale.setScalar(opt.scale??1);
  root.userData.triangles=triangles;root.userData.detail1010=true;
  if(opt.range){
    const lod=new T.LOD();
    lod.name=name;lod.position.copy(root.position);root.position.set(0,0,0);
    lod.addLevel(root,0);lod.addLevel(new T.Group(),opt.range,.07);
    parent.add(lod);
  }else parent.add(root);
  return root;
}

// 文字、软装织物、海报一并排入楼层的图集。保留边距，重复图案只绘制一次。
function paintLabels(labels,add){
  const tiles=new Map();
  for(const o of labels){
    const k=JSON.stringify([o.title,o.sub,o.bg,o.ink,o.kind,Math.round(o.ratio*10)]);
    if(!tiles.has(k))tiles.set(k,{o,uses:[]});tiles.get(k).uses.push(o);
  }
  const list=[...tiles.values()];
  for(let offset=0;offset<list.length;offset+=32){
    const page=list.slice(offset,offset+32),n=page.length;
    const size=n<=4?512:n<=16?384:256,cols=min(n,4),rows=Math.ceil(n/cols);
    const w=size*cols,rh=page.some(v=>v.o.ratio<1.15)?size:size*.5,h=rh*rows;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const g=canvas.getContext('2d'),p=[],idx=[],uv=[];
    for(let i=0;i<n;i++){
      const {o,uses}=page[i],x=i%cols*size,y=Math.floor(i/cols)*rh;
      const {title,sub,bg,ink,kind,ratio}=o;
      g.save();g.translate(x,y);g.beginPath();g.rect(0,0,size,rh);g.clip();
      g.fillStyle=bg;g.fillRect(0,0,size,rh);g.fillStyle=ink;g.strokeStyle=ink;
      g.scale(size/512,rh/512*ratio);
      const d=512/ratio;
      if(kind==='rug'&&['#266f64','#872b37','#392737','#663931','#a35758','#6c4434'].includes(bg))linenPattern(g,d,bg,ink);
      else if(kind==='chart')bayChart(g,d,ink);
      else if(kind==='rug')weave(g,d,bg,ink);
      else if(kind==='print')wallPrint(g,d,bg,ink,title);
      else if(kind==='note')notebook(g,d,bg,ink,title);
      else{
        const font=min(402/max(1,[...title].length)*1.22,d*(sub?.42:.61));
        g.textAlign='center';g.textBaseline='middle';
        g.lineWidth=2;g.globalAlpha=.65;g.strokeRect(12,10,488,d-20);
        g.globalAlpha=1;g.font='bold '+font+'px "Microsoft YaHei",sans-serif';
        g.fillText(title,256,sub?.393*d:.51*d,460);
        if(sub){g.font='600 '+min(font*.58,d*.165)+'px Arial, "Microsoft YaHei"';g.fillText(sub,256,d*.756,446)}
      }
      g.restore();
      const u=(x+4)/w,v=1-(y+4)/h,r=(x+size-4)/w,b=1-(y+rh-4)/h;
      for(const item of uses){
        const m=p.length/3;p.push(...item.coords);idx.push(m,m+1,m+2,m,m+2,m+3);
        uv.push(u,v,u,b,r,b,r,v);
      }
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const m=new T.MeshBasicMaterial({map,side:T.DoubleSide,polygonOffset:true,polygonOffsetUnits:-1,polygonOffsetFactor:-1});
    add(p,idx,m,[['uv',uv,2]]);
  }
}
function weave(g,d,bg,ink){
  g.globalAlpha=.23;g.lineWidth=1.25;
  const r=min(29,d/9);
  for(let j=-1;j<d/r+2;j++)for(let i=-1;i<510/(2*r)+1;i++){
    for(let k=1;k<=3;k++){
      g.beginPath();g.arc(i*2*r+(j&1)*r,j*r,r*k/3,PI,2*PI);
      g.stroke();
    }
  }
  for(let i=0;i<18000;i++){
    g.globalAlpha=.05+pattern(i,17)*.16;
    g.fillStyle=(i&1)?'#fff2cd':'#160d22';
    g.fillRect(pattern(i,31)*512,pattern(i,1)*d,2,1);
  }
  g.globalAlpha=.88;g.strokeStyle=ink;
  for(const t of [7,11,21,25]){g.lineWidth=t===11?6:1.85;g.strokeRect(t,t,512-t*2,d-2*t)}
  for(let t=29;t<489;t+=11){g.fillStyle=ink;g.fillRect(t,14,6,3);g.fillRect(t,d-17,6,3)}
}
function wallPrint(g,d,bg,ink,seed){
  seed=Number(seed)||0;
  const warm=seed%2===1;
  const x=warm?139+sin(seed*.72)*83:346+sin(seed*.76)*91;
  if(seed>=3){
    g.strokeStyle=ink;g.lineWidth=6;
    g.beginPath();g.moveTo(86,d*.72);g.bezierCurveTo(358,d*.592,124,d*.319,386,d*.163);g.stroke();
    for(let j=1;j<11;j++){
      g.fillStyle=j%2?ink:'#faf0ca';g.globalAlpha=.46+.44*pattern(j,23);
      const a=j%2?1:-1;
      g.beginPath();g.ellipse(335-j*17+a*(49+21*sin(j)),d*(.174+j*.041),74,22,a*-.434,0,2*PI);g.fill();
    }
    g.globalAlpha=1;
  }
  g.fillStyle=warm?'#ffc975':'#ffe4ae';g.beginPath();g.arc(x,d*.319,min(83,.19*d),0,2*PI);g.fill();
  for(let i=0;i<5;i++){
    g.globalAlpha=i===4?.98:.28+.13*i;
    g.fillStyle=i===3?'#faab6e':ink;g.beginPath();g.moveTo(0,d);
    for(let k=0;k<540;k+=5){
      const y=d*(.37+i*.127+sin(k*.011+i*3+seed)*.09+cos(k*.037+i)*.036+cos(k*.101)*.007);
      g.lineTo(k,y);
    }
    g.lineTo(512,d);g.fill();
  }
  g.globalAlpha=1;g.fillStyle=ivory;
  for(let i=0;i<6;i++){
    const a=83+pattern(i,13)*353,b=(.24+.22*pattern(i,51))*d,s=6+pattern(i,5)*15;
    g.beginPath();g.moveTo(a-s,b-9);g.quadraticCurveTo(a-s*.48,b-9,a,b-4);g.quadraticCurveTo(a+s*.4,b-11,a+s,b-9);g.quadraticCurveTo(a+s*.42,b-7,a,b+2);g.fill();
  }
}
function notebook(g,d,bg,ink,title){
  g.fillStyle=ink;g.font='bold 50px "Microsoft YaHei",Arial';g.fillText(title,28,74,440);
  for(let i=110;i<d-35;i+=29){
    g.globalAlpha=.4;g.fillRect(30,i,206+pattern(i,7)*225,8);
    g.globalAlpha=.12;g.fillRect(28,i+15,450,2);
  }
  g.globalAlpha=1;g.fillStyle='#d85c3b';g.fillRect(407,d-65,74,33);
}
function linenPattern(g,d,bg,ink){
  // 海棠窗、绗缝菱格和南洋瓷砖。
  const tile=bg==='#266f64'||bg==='#247a80';
  const r=min(d/4,42);
  for(let j=0;j<d/r+1;j++)for(let i=0;i<512/r+1;i++){
    const x=i*r,y=j*r;
    g.globalAlpha=tile?.37:.235;g.lineWidth=1.5;
    g.beginPath();g.moveTo(x,y+r*.5);g.lineTo(x+r*.5,y);g.lineTo(x+r,y+r*.5);g.lineTo(x+r*.5,y+r);g.closePath();g.stroke();
    if(tile||bg==='#872b37'){
      for(let k=0;k<4;k++){
        const a=k*PI*.5;
        g.beginPath();g.ellipse(x+cos(a)*r*.245,y+sin(a)*r*.245,r*.165,r*.061,a,0,2*PI);
        if(tile&&((i+j)%2===0))g.fill();else g.stroke();
      }
    }else{
      g.beginPath();g.arc(x,y,r*.056,0,2*PI);g.fill();
    }
  }
  g.globalAlpha=.95;g.strokeStyle=ink;
  for(const t of [7,12,20,24]){g.lineWidth=t===12?4:1.5;g.strokeRect(t,t,512-2*t,d-2*t)}
}

function bayChart(g,d,ink){
  g.fillStyle='#68b1c5';
  g.fillRect(0,0,512,d);
  for(let i=0;i<11;i++){
    g.strokeStyle='#a7d4d5';g.lineWidth=1.2;
    g.beginPath();g.moveTo(i*50,0);g.lineTo(i*50,d);g.stroke();
    g.beginPath();g.moveTo(0,i*52);g.lineTo(512,i*52);g.stroke();
  }
  g.save();g.scale(1,d/608);
  function land(pts,tone){
    g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);
    g.closePath();g.lineWidth=7;g.strokeStyle='#fff0cc';g.stroke();g.fillStyle=tone;g.fill();
  }
  land([[-10,-10],[344,-10],[261,58],[238,122],[159,143],[98,232],[77,214],[39,238],[68,334],[16,419],[-10,432]],'#7eae80');
  land([[126,356],[174,321],[178,272],[158,199],[209,163],[345,119],[376,165],[417,266],[379,344],[408,444],[281,502],[184,482],[146,453],[172,415]],'#a1c481');
  land([[87,438],[114,411],[143,426],[119,461]],'#b8c978');
  g.fillStyle='#deb16a';
  for(let i=0;i<6;i++)for(let j=0;j<5;j++)if(i<4||j>=2){
    const x=196+31*i,y=226+49*j;
    g.fillRect(x,y,26,40);g.fillStyle=(i+j)%2?'#f3c788':'#f2d898';
  }
  g.restore();g.fillStyle=ink;g.textAlign='center';g.font='bold 42px "Microsoft YaHei"';
  g.fillText('厦 门 岛',278,d*.589);g.font='bold 21px "Microsoft YaHei"';
  g.fillText('鼓浪屿',113,d*.811);g.fillText('海 岸 示 意',380,d*.937);
  g.beginPath();g.moveTo(459,17);g.lineTo(440,84);g.lineTo(459,67);g.lineTo(478,84);g.closePath();g.fill();
}


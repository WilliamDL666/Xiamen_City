// 钟鼓山隧道，© OpenStreetMap contributors (ODbL). 两洞并不平行。
// 虎园路往南 127162368，往北 478032891 + 478032890（无名连接段）+ 127162355。
// 平面走向取自路网，纵坡为游戏地形拟合。道路、车流和碰撞共用断面。
const axes = [[[-78.55,-1283.38],[-81.19,-1262.54],[-84.28,-1248.93],[-91.06,-1227.73],[-101.89,-1189.01],[-109.4,-1158.95],[-113.81,-1126.07],[-115.88,-1080.36],[-110.84,-1026.88],[-57.98,-757.75],[-45.69,-691.24],[-39.5,-651.71],[21.96,-171.83],[22.58,-145.24],[19.16,-91.42],[16.61,-71.59]],[[25.08,-70.58],[28.14,-93.73],[30.54,-122.77],[30.33,-166.55],[14.83,-385.7],[17.39,-458.86],[20.35,-477.06],[27.25,-490.09],[41.4,-516.81],[98.12,-643.18],[101.77,-658.41],[102.29,-675.18],[101.67,-691.29],[98.4,-714.53],[88.71,-744.69],[31.07,-872.29],[18.28,-906.71],[0.05,-941.59],[-18.91,-973.54],[-36.44,-999.67],[-44.52,-1011.32],[-60.59,-1034.53],[-74.87,-1059.53],[-82.63,-1079.72],[-90.83,-1114.15],[-92.4,-1142.85],[-90.45,-1167.87],[-85.61,-1193.55],[-77.53,-1218.75],[-69.84,-1246.22],[-66.69,-1262.67],[-65.31,-1278.91]]];

export function makeZhongguTunnel(ctx) {
  const {THREE:T,scene,ground,terrainHoles:holes} = ctx;
  const lengths = [], cells = new Map(), lanes = [];
  const mix = (a,b,t)=>a+(b-a)*t;
  const key = (x,z)=>Math.floor(x/24)*1024+Math.floor(z/24);
  function register(a,b) {
    const dx=b.x-a.x,dz=b.z-a.z, len=Math.hypot(dx,dz);
    const seg={a,b,dx:dx/len,dz:dz/len,len};
    for(let ix=Math.floor((Math.min(a.x,b.x)-6)/24);ix<=Math.floor((Math.max(a.x,b.x)+6)/24);ix++)
      for(let iz=Math.floor((Math.min(a.z,b.z)-6)/24);iz<=Math.floor((Math.max(a.z,b.z)+6)/24);iz++){
        const k=ix*1024+iz;
        if(!cells.has(k))cells.set(k,[]);
        cells.get(k).push(seg);
      }
  }
  function locate(x,z) {
    if(x< -124||x>111||z< -1285||z> -69)return null;
    const local=cells.get(key(x,z));
    if(!local)return null;
    let best=30, match=null;
    for(const {a,b,dx,dz,len} of local) {
      const u=x-a.x,v=z-a.z, t=dx*u+dz*v;

      const d=u*dz-v*dx,k=Math.max(0,Math.min(len,t)),r=d*d+(t-k)**2;
      if(r<best){best=r;match=(t<0&&a.first||t>len&&b.last)?null:{d:Math.sign(d)*Math.sqrt(r),y:mix(a.y,b.y,k/len),bore:a.bore};}
    }
    return match;
  }
  const floor=(x,z,y)=>{
    const q=locate(x,z);
    return q&&Math.abs(q.d)<3.83&&Math.abs(y-q.y)<1.55?q.y:null;
  };
  (ctx.freeZones??=[]).push((x,z,y)=>{
    const q=locate(x,z);
    return !!q&&Math.abs(q.d)<3.68&&y>q.y-1.2&&y<q.y+4.8;
  });
  (ctx.blockers??=[]).push((x,z,y)=>{
    const q=locate(x,z);
    return !!q&&Math.abs(q.d)>=3.68&&Math.abs(q.d)<4.23&&y>q.y-1.25&&y<q.y+4.6;
  });

  // 静态断面分段合批。颜色烘入顶点，不沿路创建数百盏实时光源。
  const palette=new Map(), pos=[],rgb=[],indices=[];
  function vertex(p,c,f=1){
    if(!palette.has(c))palette.set(c,new T.Color(c));
    const v=palette.get(c);
    pos.push(...p);rgb.push(v.r*f,v.g*f,v.b*f);
  }
  function quad(a,b,c,d,col,l=1,h=1) {
    const i=pos.length/3;
    vertex(a,col,l);vertex(b,col,h);vertex(c,col,h);vertex(d,col,l);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function flush() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(indices.slice());
    const m=new T.Mesh(g,finish);m.name='钟鼓山 · 隧道衬砌';
    // 短分段不能在快速切换机位后的首帧被远景优化隐藏。
    m.userData.noFarCull=true;scene.add(m);
    pos.length=rgb.length=indices.length=0;
  }
  const finish=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const at=(a,r,h,s=0)=>[a.x+r*a.dz+s*a.dx,a.y+h,a.z-r*a.dx+s*a.dz];

  function portal(a,out,inbound) {
    const point=(r,h,s=0)=>at(a,r,h,out*s);
    const front=(x,y,u,v,s,c)=>quad(point(x,y,s),point(u,y,s),point(u,v,s),point(x,v,s),c);
    const cap=(x,y,u,v,s,c)=>quad(point(x,y,s),point(u,v,s),point(u,v,-1),point(x,y,-1),c);
    // 洞口盖过裁切边缘，按两条路缘分别采高程，避免坡面接缝透光。
    const lip=r=>{const p=point(r,.012,1.28);p[1]=ground(p[0],p[2])+.04;return p;};
    for(const side of [-1,1]){
      const r=side*3.85;
      quad(lip(0),lip(r),point(r,.008),point(0,.008),'#515762');
      quad(lip(side*3.18),lip(side*3.32),point(side*3.32,.04),point(side*3.18,.04),'#fefae1');
      front(3.8*side,-.4,4.27*side,6.4,.08,'#b6b8b5');
      cap(3.8*side,-.4,3.8*side,4.4,.08,'#73818b');
      for(let j=0;j<6;j++){
        const y=j*.37;
        quad(point(3.82*side,y,.1),point(4.22*side,y+.22,.1),point(4.22*side,y+.59,.1),point(3.82*side,y+.37,.1),j%2?'#ffba38':'#303845');
      }
      quad(point(3.8*side,4.35),point(3.8*side,6.35),point(0,6.35),point(2.5*side,5.49),'#bec5c6');
      quad(point(0,5.96),point(2.5*side,5.49),point(0,6.35),point(0,6.35),'#bec5c6');
      for(const [x,y,u,v] of [[3.8,4.35,2.5,5.49],[2.5,5.49,0,5.96]]){
        quad(point(x*side,y,.13),point(u*side,v,.13),point(u*side,v+.24,.13),point(x*side,y+.24,.13),'#f9eed4');
      }
    }
    front(-4.27,6.34,4.27,7.94,.09,'#d8d2bc');
    front(-4.28,7.84,4.28,8.06,.17,'#939797');
    cap(-4.28,8.06,4.28,8.06,.17,'#939797');
    const m=new T.Mesh(labelPlane,inbound?enter:exit);
    m.position.set(...point(0,6.98,.2));m.rotation.y=Math.atan2(a.dx*out,a.dz*out);
    m.userData.noFarCull=true;scene.add(m);
  }
  const labelPlane=new T.PlaneGeometry(7.1,1.37);
  function board(inbound){
    const el=document.createElement('canvas');el.width=1024;el.height=196;
    const g=el.getContext('2d');
    g.fillStyle='#223d48';g.fillRect(0,0,1024,196);g.strokeStyle='#c9b889';g.lineWidth=5;g.strokeRect(8,8,1008,180);
    g.textAlign='center';g.fillStyle='#ffe9bc';g.font='bold 84px Microsoft YaHei, sans-serif';g.fillText('钟 鼓 山 隧 道',512,103);
    g.font='bold 33px sans-serif';g.fillText('ZHONGGUSHAN  TUNNEL',512,158);
    g.fillStyle=inbound?'#5dffb1':'#ff7062';g.font='bold 112px sans-serif';
    for(const x of [97,927])g.fillText(inbound?'↓':'×',x,136);
    const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;
    return new T.MeshBasicMaterial({map});
  }
  const enter=board(true),exit=board(false);
  for(const [bore,path] of axes.entries()){
    // 长直段加控制点，防止曲线插值在急弯前抄近道。
    const knots=[];
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i],n=Math.ceil(Math.hypot(u-x,v-z)/22);
      for(let j=0;j<n;j++)knots.push(new T.Vector3(mix(x,u,j/n),0,mix(z,v,j/n)));
    }
    knots.push(new T.Vector3(path.at(-1)[0],0,path.at(-1)[1]));
    const curve=new T.CatmullRomCurve3(knots);
    curve.arcLengthDivisions=1200;
    const len=curve.getLength(),n=Math.ceil(len/4),rows=[];
    lengths.push(len);
    const y0=ground(...path[0])+.055, y1=ground(...path.at(-1))+.055;
    // 坡顶与谷底都平顺过渡。
    function grade(s,h){
      const L=(h+6.1)/.078+12;
      if(s>=L)return -6.1;
      if(s<12)return h-.078*s*s/24;
      if(s>L-12)return -6.1+.078*(L-s)**2/24;
      return h-.078*(s-6);
    }
    for(let i=0;i<=n;i++){
      const {x,z}=curve.getPointAt(i/n),dir=curve.getTangentAt(i/n),s=i/n*len;
      const y=Math.max(grade(s,y0),grade(len-s,y1));
      rows.push({x,y,z,dx:dir.x,dz:dir.z,bore,first:i===0,last:i===n});
    }
    for(const r of [-1.76,1.76])lanes.push({p:rows.map(a=>[a.x+r*a.dz,a.z-r*a.dx]),v:14,tunnel:'zhonggu'});
    portal(rows[0],-1,true);
    // 仅对浅埋的洞门切地表，按高程保留上方山坡。
    for(let i=0;i<n;i+=5){
      const a=rows[i],b=rows[Math.min(i+5,n)],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);
      const top=Math.max(a.y,b.y)+6.24;
      if(top<1.7||holes.n.value>=holes.A.value.length)continue;
      const k=holes.n.value++;
      holes.A.value[k].set((a.x+b.x)/2,(a.z+b.z)/2,dx/L,dz/L);
      holes.B.value[k].set(4.06,L/2+.38,top,0);
    }
    for(let i=0;i<n;i++) {
      const a=rows[i],b=rows[i+1];register(a,b);
      const strip=(r,y,u,v,c,l,h)=>quad(at(a,r,y),at(a,u,v),at(b,u,v),at(b,r,y),c,l,h);
      // 车道、沟槽、检修道、陶板腰线与拱顶灯槽
      const fade=(1-.23*Math.min(1,i/14,(n-i)/14))*(i%2?.975:1);
      strip(-3.8,0,3.8,0,'#515762',fade,fade);
      if(i%3===0)strip(-.075,.016,.075,.016,'#f2ecd8');
      for(const d of [-1,1]){
        const s=(r,y,u,v,c,l,h)=>strip(d*r,y,d*u,v,c,l,h);
        s(3.19,.018,3.3,.018,'#fefae1');
        s(3.43,0,3.43,.2,'#767e87');
        s(3.43,.2,3.8,.2,'#b0b3ad');
        s(3.8,-.24,3.8,.69,'#454e5c');
        s(3.8,.69,3.8,.81,'#ffe3a5');
        s(3.8,.81,3.8,1.45,'#277886',.68,1);
        s(3.8,1.45,3.8,1.55,'#88dacf');
        s(3.8,1.55,3.8,4.35,'#dce2db',.6,1.06);
        for(const h of [2.48,3.42])s(3.792,h,3.792,h+.022,'#a1aeab');
        s(3.8,4.35,2.5,5.49,'#546777',1,.54);
        s(2.5,5.49,0,5.96,'#353f4b',.9,.51);
        s(3.37,4.63,3.11,4.87,'#2b3441');
        if(i%2===0){
          s(3.33,4.62,3.14,4.795,'#fff5c7');
          s(3.435,.203,3.55,.203,'#ffb137');
        }
        if(i%9===0){
          for(const [r,y,u,v] of [[3.77,.7,3.77,4.33],[3.77,4.33,2.48,5.45],[2.48,5.45,0,5.92]]){
            quad(at(a,r*d,y),at(a,u*d,v),at(a,u*d,v,.13),at(a,r*d,y,.13),'#4a5562');
          }
        }
        if(i%24===15&&d>0){
          quad(at(a,3.76,.83),at(a,3.76,2.2),at(a,3.76,2.2,1),at(a,3.76,.83,1),'#bb453d');
          quad(at(a,3.75,1.55,.15),at(a,3.75,2,.15),at(a,3.75,2,.85),at(a,3.75,1.55,.85),'#f6e9c9');
        }
        // 外壳包住挖方，路上方不露空隙。
        if(Math.max(a.y,b.y)>-5){
          const outer=a.z> -240?3.84:4.22;
          s(3.8,-.5,outer,-.5,'#707579');
          s(outer,-8,outer,6.33,'#acaea8');
          s(outer,6.33,0,6.33,'#8e9889');
        }
      }
      if(i===n-1)portal(rows[n],1,false);
      if(i%60===59||i===n-1)flush();
    }
  }
  return {floor,locate,lengths,
    mouth:(x,z)=>axes.some(p=>[p[0],p.at(-1)].some(([u,v])=>Math.hypot(x-u,z-v)<1)),
    connect(list){
      if(list.some(l=>l.tunnel==='zhonggu'))return;
      let r=list.reduce((m,l)=>Math.max(m,l.r||0),0);
      for(const l of lanes)list.push({...l,r:++r});
    }};
}

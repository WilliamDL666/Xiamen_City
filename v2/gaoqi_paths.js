// 岛北地面补层。道路比院落高，路肩与出入口交叠时仍是原车道路面。
// 厂区车道只补外观，不纳入公交线路或导航；门前铺地为依照楼基设计的场景。
import {kitchen} from './retail_food.js?v=1012';

export async function northPaths(ctx,data){
  if(!data)throw Error('岛北次路数据读取失败');
  const {entries,paths,aisles}=data,T=ctx.THREE;
  const groups=new Map();
  function district(x,z){
    const u=Math.floor(x/620),v=Math.floor(z/620),key=u*128+v;
    if(!groups.has(key))groups.set(key,{x:(u+.5)*620,z:(v+.5)*620,plots:[],strips:[]});
    return groups.get(key);
  }
  for(const a of entries)district(a[0],a[1]).plots.push(a);
  for(const a of paths)district(a[1][0],a[1][1]).strips.push(a);
  for(const a of aisles)district(a[0],a[1]).strips.push([2,a]);
  function build(o){
    const kit=kitchen(T);
    const grey='#aaa99f',cream='#ebe5d6',grass='#7aab68',line='#f7eacb';
    for(const [x,z,yaw,w,deep]of o.plots){
      const s=Math.sin(yaw),c=Math.cos(yaw);
      const at=(u,v,h)=>[x+u*c+v*s,h,z-u*s+v*c];
      const rect=(l,r,a,b,y,color)=>kit.panel([at(l,a,y),at(l,b,y),at(r,b,y),at(r,a,y)],color);
      const L=w-.12,D=deep?10.45:6.4;
      const paved=deep&&(w>12||Math.sin(x+z)>.37);
      rect(-L,L,.32,D,2.013,paved?'#92989b':'#caba9f');
      rect(-L,L,D-.34,D,2.016,cream);
      // 居中留入户开口。两侧沿真实楼房朝向收边。
      for(const sign of [-1,1]){
        const row=(l,r,a,b,h,col)=>rect(sign*l,sign*r,a,b,h,col);
        row(L-.21,L,.33,D-.36,2.018,grey);
        if(paved){
          const n=Math.floor((L-2.45)/2.56);
          for(let i=0;i<=n;i++){
            const d=2.36+i*2.56;
            row(d,d+.099,2.15,7.12,2.022,line);
            if(i<n){
              row(d,d+2.56,2.15,2.26,2.024,line);
              row(d+.34,d+2.22,2.81,2.98,2.024,'#e9b855');
            }
          }
          row(1.7,L-.76,D-1.22,D-1.11,2.02,'#e9b855');
        }else{
          const wide=D-1.28;
          row(1.84,L-.41,2.03,wide,2.02,cream);
          row(2.05,L-.63,2.24,wide-.21,2.022,grass);
          // 矮花带与沿街小院共用本批次，中央与两端留出步行口。
          const [px,py,pz]=at(sign*(L+1.36)*.5,2.65,2.028);
          // 石砌矮花槽，侧面退台，植物分成大小不同的叶团。
          const span=L-2.83;
          kit.box(px,py,pz,span,.22,.71,'#c8ac93',yaw);
          const parts=Math.max(2,Math.ceil(span/1.44));
          for(let i=0;i<parts;i++){
            const d=((i+.5)/parts-.5)*span,off=.085*Math.sin(i*10+x);
            const a=px+d*c+off*s,b=pz-d*s+off*c;
            kit.oval(a,py+.265,b,.5+.14*Math.cos(i+z),.19+.067*Math.sin(i+x),.42,i%2?'#337c51':'#679646',4);
            if(i%3===1)kit.oval(a,py+.44,b,.22,.102,.18,sign>0?'#efa873':'#f67e90',4);
          }
          if(L>9){
            const [u,h,v]=at(sign*(L-.98),.5*(wide+2.4),2.03);
            kit.box(u,h,v,.54,.28,wide-2.7,'#387c60',yaw);
          }
          if(w>8){
            for(let m=0;m<3;m++)row(2.65+m*1.17,3.55+m*1.17,wide-.07,wide+.99,2.026,'#ddd4bb');
          }
        }
      }
      rect(-1.52,1.52,.33,D-.32,2.024,'#d6d1c5');
      for(let i=1.82;i<D-.4;i+=1.21)rect(-1.52,1.52,i,i+.046,2.028,'#ada89e');
    }
    for(const [kind,p]of o.strips){
      const w=kind===2?3.46:kind?2.16:1.12,y=kind===2?2.029:kind?2.032:2.027;
      let prev;
      for(let i=0;i<p.length;i+=2){
        const x=p[i],z=p[i+1],j=i?i-2:i,k=i+2<p.length?i+2:i;
        const u=x-p[j],v=z-p[j+1],a=p[k]-x,b=p[k+1]-z;
        const l=Math.hypot(u,v)||1,r=Math.hypot(a,b)||1,m=1/Math.max(.87,1+(u*a+v*b)/(l*r));
        const nx=(v/l+b/r)*m,nz=-(u/l+a/r)*m;
        const inset=kind===2?.74:.145;
        const row=[-w,-w+inset,w-inset,w].map(t=>[x+nx*t,y,z+nz*t]);
        if(prev)for(let e=0;e<3;e++)
          kit.panel([prev[e],prev[e+1],row[e+1],row[e]],e===1?kind===2?'#888e8f':kind?'#797f83':'#ceb598':kind===2?'#b8b5a7':cream);
        prev=row;
      }
    }
    const mesh=o.mesh=kit.mesh(true);
    mesh.name='岛北 · 支路与街坊铺装';ctx.scene.add(mesh);
  }
  const all=[...groups.values()],pending=[];
  let oldX=Infinity,oldZ=Infinity;
  function show(){
    const {x,z}=ctx.camera.position;
    if(Math.abs(oldX-x)+Math.abs(oldZ-z)>45){
      oldX=x;oldZ=z;pending.length=0;
      for(const o of all){
        o.d=(o.x-x)**2+(o.z-z)**2;
        if(o.mesh)o.mesh.visible=o.d<1120**2;
        else if(o.d<1120**2)pending.push(o);
      }
      pending.sort((a,b)=>b.d-a.d);
    }
    if(pending.length)build(pending.pop());
    const n=ctx.U.uNight.value;
    for(const o of all)if(o.mesh?.visible)o.mesh.material.color.setRGB(1-n*.68,1-n*.65,1-n*.54);
  }
  ctx.onFrame.push(show);show();
}

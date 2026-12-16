// 菽庄花园 · 坐标 [园东、园南、标高]，显示、桥面和扶手碰撞取同一组折点。
export const stone='#eee7d7', chalk='#ffeecf', ash='#b4a494', red='#a12d26', jade='#34887f';
const {sin,cos,atan2,hypot,ceil,abs,max,min}=Math;
export const xyz=([x,z,h],off=0)=>[x,h+off,z];
export function distance(a,b){return hypot(a[0]-b[0],a[1]-b[1]);}
export function at(a,b,t){return a.map((x,i)=>x+(b[i]-x)*t);}
export function floorRect(k,x,z,y,w,d,ry=0,col=stone,thick=.29){
  k.q.box(x,y-thick*.5,z,w,thick,d,col,.185,ry);
  const c=cos(ry),s=sin(ry);
  k.floors.push((u,v)=>abs((u-x)*c-(v-z)*s)<w*.5+.028&&abs((u-x)*s+(v-z)*c)<d*.5+.028?y:null);
}
export function wall(k,a,b,r=.16,h=1){
  const dx=b[0]-a[0],dz=b[1]-a[1],dy=b[2]-a[2],l=dx*dx+dz*dz;
  if(l<.0001)return;
  k.site.walls.push([a[0],a[1],a[2],dx,dz,dy,l,(r*.5+.176)**2,h]);
}
export function registerWalls({ctx,site}){
  const list=site.walls=[];
  (ctx.blockers??=[]).push((x,z,y)=>{
    const u=x+2580,v=z-170;
    if(u< -54||u>91||v< -93||v>88)return false;
    for(let i=0;i<list.length;i++){
      const a=list[i],dx=u-a[0],dz=v-a[1];
      const t=max(0,min(1,(dx*a[3]+dz*a[4])/a[6]));
      if((dx-t*a[3])**2+(dz-t*a[4])**2>a[7])continue;
      const d=y-a[2]-t*a[5];
      if(d< a[8]+.04&&d> -1.2)return true;
    }
    return false;
  });
}
export function rail(k,a,b,style='cross',hi=.873){
  const {q,fine}=k,l=distance(a,b);
  if(l<.051)return;
  const yaw=atan2(b[0]-a[0],b[1]-a[1]);
  if(style!=='top')wall(k,a,b,.174,hi);
  const panel=style==='panel',bal=style==='bal'||style==='top';
  const col=style==='timber'?'#b83c2a':stone;
  const n=ceil(l/(panel?2.08:2.48));
  q.beam(xyz(a,hi),xyz(b,hi),.17,col,.211,.113);
  q.beam(xyz(a,.086),xyz(b,.086),.196,col,.159,.165);
  if(panel)q.beam(xyz(a,hi*.52),xyz(b,hi*.52),.132,'#dfd8cc',.188,hi-.137);
  for(let i=0;i<=n;i++){
    const p=at(a,b,i/n),[x,z,h]=p;
    q.box(x,h+hi*.51,z,.203,hi*1.11,.203,col,.15,yaw);
    fine.box(x,h+hi+.078,z,.219,.064,.219,'#f6efdf',.26,yaw);
    if(!i||panel)continue;
    const prev=at(a,b,(i-1)/n);
    if(bal){
      const count=ceil(l/n/.296);
      for(let j=1;j<count;j++){
        const [u,v,w]=at(prev,p,j/count);
        // 柱两端都插入压顶和地脚，省去遮住的端面。
        const post=(i,h,r)=>[u+r*cos(i*PI2-yaw),w+h,v+r*sin(i*PI2-yaw)];
        const PI2=Math.PI*.5;
        for(let m=0;m<4;m++){
          q.face([post(m,.107,.092),post(m+1,.107,.092),post(m+1,hi-.026,.068),post(m,hi-.026,.068)],'#ebe0ce',.19);
          fine.face([post(m,hi*.313,.104),post(m+1,hi*.313,.104),post(m+1,hi*.431,.071),post(m,hi*.431,.071)],stone,.21);
        }
      }
    }else{
      const mid=xyz(at(prev,p,.5),hi-.039);
      q.beam(xyz(prev,.104),mid,.106,col,.226,.113);
      q.beam(mid,xyz(p,.104),.106,col,.205,.113);
    }
  }
}
function joint(path,i,r){
  const p=path[max(0,i-1)],m=path[i],n=path[min(path.length-1,i+1)];
  const a=i===0?m:p,b=i===0?n:m,c=i===path.length-1?p:m,d=i===path.length-1?m:n;
  const x=(b[1]-a[1])/distance(a,b),z=(a[0]-b[0])/distance(a,b),u=(d[1]-c[1])/distance(c,d),v=(c[0]-d[0])/distance(c,d);
  const f=r/max(.55,1+x*u+z*v);
  return [m[0]+f*(x+u),m[1]+f*(z+v),m[2]];
}
// 桥板在弯角处共用内外顶点，以免海面从接头漏出。桥墩和花岗岩踏步只按对应设置生成。
export function lane(k,path,w=2.55,{rails=true,span=0,bank=false,tile=true,stairs=false,col='#d4c5ac',step=.146}={}){
  const {q,fine}=k,side=[-1,1],edges=side.map(s=>path.map((p,i)=>joint(path,i,w*s*.5)));
  const runs=[];
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],l=distance(a,b);
    if(l<.1)continue;
    const [ax,az,ah]=a,[bx,bz,bh]=b;
    const rise=bh-ah,dx=bx-ax,dz=bz-az,yaw=atan2(dx,dz),th=span?.398:.278;
    const A=edges[0][i-1],B=edges[0][i],D=edges[1][i-1],C=edges[1][i];
    const n=stairs&&abs(rise)/l>.095?ceil(abs(rise)/step):1;
    runs.push({ax,az,ah,dx,dz,rise,l,n});
    if(n>1){
      for(let j=0;j<n;j++){
        const a0=at(A,B,j/n),a1=at(A,B,(j+1)/n),b0=at(D,C,j/n),b1=at(D,C,(j+1)/n);
        const h=ah+rise*(j+(rise>0?1:0))/n;
        for(const t of [a0,a1,b0,b1])t[2]=h;
        q.face([xyz(a0),xyz(a1),xyz(b1),xyz(b0)],j%2?col:'#e3d3b9',.171);
        const left=rise>0?a0:a1,right=rise>0?b0:b1;
        q.face([xyz(left),xyz(right),xyz(right,-.19),xyz(left,-.19)],ash,.175);
        const f=rise>0?.186:.814;
        fine.face([xyz(left,.005),xyz(right,.005),xyz(at(b0,b1,f),.005),xyz(at(a0,a1,f),.005)],stone,.189);
      }
    }else{
      q.face([xyz(A),xyz(B),xyz(C),xyz(D)],col,.163);
      if(tile){
        const n0=ceil(l/1.15);
        for(let j=1;j<n0;j++){
          const v=j/n0,w=v+.016/l;
          fine.face([xyz(at(A,B,v),.004),xyz(at(D,C,v),.004),xyz(at(D,C,w),.004),xyz(at(A,B,w),.004)],'#a99d8e',.21);
        }
      }
    }
    q.face([xyz(A,-th),xyz(D,-th),xyz(C,-th),xyz(B,-th)],ash,.116);
    for(let j=0;j<2;j++){
      const p=edges[j][i-1],r=edges[j][i];
      const dp=bank?max(th,p[2]-k.land(p[0],p[1])+1):th,dr=bank?max(th,r[2]-k.land(r[0],r[1])+1):th;
      q.face([xyz(p,n>1?.119:0),xyz(r,n>1?.119:0),xyz(r,-dr),xyz(p,-dp)],bank?'#ac9983':'#dfd3b9',.157);
      const kind=typeof rails==='function'?rails(i-1,j):rails;
      if(kind)rail(k,p,r,kind===true?'cross':kind);
      else if(tile)q.beam(xyz(p,.026),xyz(r,.026),.118,stone,.164,.061);
    }
    if(span){
      const count=ceil(l/span);
      for(let j=1;j<=count;j++){
        const [x,z,y]=at(a,b,j/count);
        if(k.land(x,z)>y-.32)continue;
        const h=y-th;
        q.box(x,h*.5-.684,z,w*.76,h+1.4,.747,'#958273',.125,yaw);
        q.box(x,h-.113,z,w*.955,.282,.931,'#b4a08a',.154,yaw);
        q.box(x,.151,z,w*.8,.45,.8,'#756d62',.096,yaw);
        for(let v=.493;v<h-.25;v+=.322)fine.box(x,v,z,w*.76+.024,.028,.771,'#756755',.096,yaw);
      }
    }
  }
  const minx=min(...path.map(p=>p[0]))-w,maxx=max(...path.map(p=>p[0]))+w;
  const minz=min(...path.map(p=>p[1]))-w,maxz=max(...path.map(p=>p[1]))+w;
  k.floors.push((x,z)=>{
    if(x<minx||x>maxx||z<minz||z>maxz)return null;
    let d=w*w*.25+.056,h=null;
    for(const s of runs){
      const u=x-s.ax,v=z-s.az,t=max(0,min(1,(u*s.dx+v*s.dz)/(s.l*s.l)));
      const e=(u-t*s.dx)**2+(v-t*s.dz)**2;
      if(e>d)continue;
      d=e;
      const f=s.n===1?t:(s.rise>0?ceil(t*s.n):Math.floor(t*s.n))/s.n;
      h=s.ah+f*s.rise;
    }
    return h;
  });
  return path;
}
// 陆上园路按现有地形取样。两遍限坡只补高局部低点，避免斜地穿出台阶。
export function hillside(k,pts,width=2.85,slope=.43){
  const list=[];
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],n=ceil(distance(a,b)/1.696);
    const dx=b[0]-a[0],dz=b[1]-a[1],f=width*.496/distance(a,b);
    for(let j=i===1?0:1;j<=n;j++){
      const [u,v]=at(a,b,j/n);
      let y=k.land(u,v)+.148;
      for(const t of [-f,f])y=max(y,k.land(u+t*dz,v-t*dx)+.116);
      if(j===0||j===n)y=max(y,(j===0?a[2]:b[2])??0);
      list.push([u,v,y]);
    }
  }
  for(let i=0;i<2;i++){
    list.reverse();
    for(let j=1;j<list.length;j++){
      const a=list[j-1],b=list[j];
      b[2]=max(b[2],a[2]-slope*distance(a,b));
    }
  }
  return list;
}

// 近看为不同朝向的三瓣花，远看只保留整丛灌木。每朵只用六个三角面。
export function bloom(q,x,y,z,r,col,a=0){
  const core=[x,y-.15*r,z];
  for(let j=0;j<3;j++){
    const t=a+j*2.0943951,v=sin(t),u=cos(t);
    const tip=(i,l,h)=>[x+r*(u*l-v*i),y+r*h,z+r*(v*l+u*i)];
    q.face([core,tip(-.533,.48,.224),tip(.056,1,.592),tip(.511,.49,.208)],col,.34);
  }
}

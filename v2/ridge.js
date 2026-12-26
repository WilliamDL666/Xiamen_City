// 由 tools/v2/atlas_surface.py 生成。只叠加山地，不改道路、地块和高架的序号。
export async function applyRidge(W,G,heights,shore){
  if(new URLSearchParams(location.search).has('oldridge'))return null;
  const [meta,buf]=await Promise.all([fetch('data/ridge.json?v=1012').then(r=>r.json()),fetch('data/ridge.bin?v=1012').then(r=>r.arrayBuffer())]);
  const {x,z,nx,nz,lakes}=meta,delta=new Int16Array(buf);
  if(delta.length!==nx*nz)return null;
  const offset=(x-G.x0+(z-G.z0)*G.nx)/G.cell;
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)heights[offset+j*G.nx+i]+=delta[j*nx+i]*.1;
  const shift=(u,v)=>{
    const a=(u-x)/G.cell,b=(v-z)/G.cell,i=Math.floor(a),j=Math.floor(b),q=a-i,p=b-j,k=j*nx+i;
    if(i<0||j<0||i>=nx-1||j>=nz-1)return 0;
    return ((delta[k]*(1-q)+delta[k+1]*q)*(1-p)+(delta[k+nx]*(1-q)+delta[k+nx+1]*q)*p)*.1;
  };
  for(const n of [292,293,299,300,301,302,315,333])for(const p of W.decks[n].p)p[2]+=shift(p[0],p[1]);
  shore.lakes.forEach((lake,i)=>{if(lakes[i]!=null)lake[0]=lakes[i]});
  return (d,i,j)=>{
    if(i<0||i>21||j<-10||j>3)return;
    d.water.forEach((a,n)=>{const h=lakes[i+'_'+j+'_'+n];if(h!=null)a[0]=h});
    for(const b of d.b){
      let u=0,v=0;
      for(const [x,z] of b.p){u+=x;v+=z}
      b.g+=shift(u/b.p.length,v/b.p.length);
    }
    // 原林地在图上是平原，水面、运动场不补树，乡道与房屋留出空间。
    if(i<9||i>19||j<-9||j>2)return;
    const hit=(ring,u,v)=>{
      let inside=false;
      for(let l=0,r=ring.length-1;l<ring.length;r=l++){
        const [x,z]=ring[l],[X,Z]=ring[r];
        if((z>v)!==(Z>v)&&u<(X-x)*(v-z)/(Z-z)+x)inside=!inside;
      }return inside;
    };
    const water=d.water.map(w=>w[1][0]);
    if(water.length)d.t=d.t.filter(([x,z])=>!water.some(r=>hit(r,x,z)));
    const avoid=[...d.b.map(b=>b.p),...water,...[d.car,d.foot,d.side,d.green.track||[],d.green.pitch||[]].flat().map(r=>r[0])];
    let seed=(i*39277+j*11213+992)>>>0;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let k=0;k<115;k++){
      const x=(i+rand())*256,z=(j+rand())*256;
      if(shift(x,z)<30+rand()*54||avoid.some(r=>hit(r,x,z)||hit(r,x+3,z)||hit(r,x-3,z)||hit(r,x,z-3)||hit(r,x,z+3)))continue;
      if(!d.t.some(t=>(t[0]-x)**2+(t[1]-z)**2<60))d.t.push([x,z,0,.85+rand()*.56]);
    }
  };
}

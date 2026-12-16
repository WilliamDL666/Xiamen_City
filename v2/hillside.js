// 贴坡铺地。顶点同时供绘制和行走使用。额外的高差只在山脊穿过三角片时使用。
// 任意地块都用自己的局部坐标。高程来自已经生成的原地形。
export function terrace(X,Z,ground,design=ground,offset=.066){
  const nx=X.length-1,nz=Z.length-1;
  const node=Z.map(z=>X.map(x=>[x,Math.max(design(x,z),ground(x,z)+offset),z]));
  const bump=Z.map(()=>X.map(()=>0));
  const mix=(i,j,s,t)=>{
    const a=node[j][i][1],b=node[j+1][i][1],c=node[j+1][i+1][1],d=node[j][i+1][1];
    return a+(c-a)*Math.min(s,t)+(s>t?(s-t)*(d-a):(t-s)*(b-a));
  };
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    for(const [s,t] of [[.5,0],[1,.5],[.5,1],[0,.5],[.5,.5],[.3,.7],[.7,.3]]){
      const x=X[i]+s*(X[i+1]-X[i]),z=Z[j]+t*(Z[j+1]-Z[j]);
      const diff=ground(x,z)+offset-mix(i,j,s,t);
      if(diff>0)for(let m=j;m<=j+1;m++)for(let n=i;n<=i+1;n++)bump[m][n]=Math.max(bump[m][n],diff);
    }
  }
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++)node[j][i][1]+=bump[j][i];
  function index(a,x){
    let l=0,h=a.length-1;
    while(h-l>1){const mid=(l+h)>>1;if(x<a[mid])h=mid;else l=mid;}
    return l;
  }
  function height(x,z){
    if(x<X[0]||x>X[nx]||z<Z[0]||z>Z[nz])return null;
    const i=index(X,x),j=index(Z,z);
    return mix(i,j,(x-X[i])/(X[i+1]-X[i]),(z-Z[j])/(Z[j+1]-Z[j]));
  }
  function faces(draw){
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)draw([node[j][i],node[j+1][i],node[j+1][i+1],node[j][i+1]],i,j);
  }
  return {height,faces,node};
}

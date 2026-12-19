// 直接从 glTF 三角网格生成同角度日照样片，不需要启动游戏、WebGL 或安装包。
// 切换 --back 可检查背面。输出为 RGB 原始像素，由 t_catalog.py 统一排版。
import fs from 'node:fs';
const [file,n,m]=process.argv.slice(2), W=+n, H=+m;
const data=fs.readFileSync(file);
const size=data.readUInt32LE(12), j=JSON.parse(data.toString('utf8',20,20+size));
const base=data.byteOffset+28+size;
function stream(k){
  const a=j.accessors[k],v=j.bufferViews[a.bufferView];
  const Type=({5126:Float32Array,5121:Uint8Array,5123:Uint16Array,5125:Uint32Array})[a.componentType];
  if(v.byteStride||a.sparse) throw Error('Expected separate packed attributes');
  return new Type(data.buffer,base+(a.byteOffset||0)+(v.byteOffset||0),a.count*(a.type==='VEC3'?3:1));
}
const parts=[];
for(const mesh of j.meshes)for(const p of mesh.primitives){
  const mat=j.materials[p.material], col=mat.pbrMetallicRoughness.baseColorFactor||[1,1,1,1];
  parts.push({pos:stream(p.attributes.POSITION),ix:stream(p.indices),rgb:col.slice(0,3).map(k=>Math.pow(k,1/2.2)*255),
     glass:mat.extras?.glass||0});
}
function camera(u,v,az,el){
  const a=az*Math.PI/180,b=el*Math.PI/180, ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  const X=[ca,0,-sa],Y=[sa*sb,-cb,ca*sb],Z=[sa*cb,sb,ca*cb];
  let xl=Infinity,xh=-Infinity,yl=Infinity,yh=-Infinity;
  for(const {pos:p} of parts)for(let i=0;i<p.length;i+=3){
    const x=p[i]*ca-p[i+2]*sa,y=p[i]*Y[0]+p[i+1]*Y[1]+p[i+2]*Y[2];
    xl=Math.min(xl,x);xh=Math.max(xh,x);yl=Math.min(yl,y);yh=Math.max(yh,y);
  }
  const s=.88*Math.min((u-4)/(xh-xl),(v-4)/(yh-yl)),x0=(u-(xh+xl)*s)/2,y0=(v-(yh+yl)*s)/2;
  return {X,Y,Z,s,x0,y0,u,v,depth:new Float32Array(u*v).fill(-1e8)};
}
const cam=camera(W,H,process.argv.includes('--back')?212:32,21), sun=camera(1610,1610,-34,52);
const color=new Uint8ClampedArray(W*H*3),norm=new Int8Array(W*H*3);
function raster(view,light){
  const {X,Y,Z,s,x0,y0,u,v,depth}=view;
  for(const {pos:p,ix,rgb,glass} of parts){
    const q=new Float32Array(p.length);
    for(let i=0;i<q.length;i+=3){
      const x=p[i],y=p[i+1],z=p[i+2];
      q[i]=x0+s*(x*X[0]+z*X[2]);q[i+1]=y0+s*(x*Y[0]+y*Y[1]+z*Y[2]);q[i+2]=s*(x*Z[0]+y*Z[1]+z*Z[2]);
    }
    for(let t=0;t<ix.length;t+=3){
      const a=3*ix[t],b=3*ix[t+1],c=3*ix[t+2];
      const x=q[a],y=q[a+1],z=q[a+2],bx=q[b]-x,by=q[b+1]-y,bz=q[b+2]-z,cx=q[c]-x,cy=q[c+1]-y,cz=q[c+2]-z;
      const det=bx*cy-by*cx;
      if(Math.abs(det)<.00001)continue;
      const xmin=Math.max(0,Math.ceil(x+Math.min(0,bx,cx))), xmax=Math.min(u-1,Math.floor(x+Math.max(0,bx,cx)));
      const ymin=Math.max(0,Math.ceil(y+Math.min(0,by,cy))), ymax=Math.min(v-1,Math.floor(y+Math.max(0,by,cy)));
      const gx=by*cz-bz*cy,gy=bz*cx-bx*cz,r=127*Math.sign(det)/Math.sqrt(det*det+gx*gx+gy*gy);
      for(let j=ymin;j<=ymax;j++)for(let i=xmin;i<=xmax;i++){
        const k=((i-x)*cy-(j-y)*cx)/det,h=((j-y)*bx-(i-x)*by)/det;
        if(k<0||h<0||k+h>1)continue;
        const l=j*u+i,d=z+k*bz+h*cz;
        if(d<=depth[l])continue;
        depth[l]=d;
        if(light)continue;
        const f=glass?.95+.19*(1-j/v):1;
        norm[3*l]=r*gx;norm[3*l+1]=r*gy;norm[3*l+2]=r*det;
        color[3*l]=rgb[0]*f;color[3*l+1]=rgb[1]*f;color[3*l+2]=rgb[2]*f;
      }
    }
  }
}
raster(sun,true);raster(cam,false);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const proj=t=>[dot(cam.X,t),dot(cam.Y,t),dot(cam.Z,t)];
const U=proj(sun.X),V=proj(sun.Y),D=proj(sun.Z),s=sun.s/cam.s;
const taps=[];
for(const r of [4,10,23])for(let i=0;i<6;i++){
  const dx=Math.round(Math.cos(i*Math.PI/3+r)*r),dy=Math.round(Math.sin(i*Math.PI/3+r)*r);
  taps.push([dx+W*dy,dx,dy,r]);
}
for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const a=i+W*j,k=3*a;
  let x=i-cam.x0,y=j-cam.y0,z=cam.depth[a],floor=z< -1e7;
  if(floor)z=-y*cam.Y[1]/cam.Z[1];
  const u=Math.round(sun.x0+(x*U[0]+y*U[1]+z*U[2])*s),v=Math.round(sun.y0+(x*V[0]+y*V[1]+z*V[2])*s),w=(x*D[0]+y*D[1]+z*D[2])*s;
  let blocked=0;
  if(u>1&&u<sun.u-2&&v>1&&v<sun.v-2)for(let l=-1;l<=1;l++)for(let g=-1;g<=1;g++)if(sun.depth[u+l+sun.u*(v+g)]>w+3.2)blocked++;
  if(floor){
    const fade=Math.min(1,i/90,(W-1-i)/90,j/90,(H-1-j)/90);
    const f=1-fade*(.013*Math.exp(-Math.pow(x/W*3,2)-Math.pow(z/W*3,2))+.014*blocked);
    color[k]=244*f;color[k+1]=246*f;color[k+2]=247*f;
    continue;
  }
  const nx=norm[k]/127,ny=norm[k+1]/127,nz=norm[k+2]/127;
  const up=cam.Y[1]*ny+cam.Z[1]*nz, diffuse=Math.max(0,nx*D[0]+ny*D[1]+nz*D[2]);
  let ao=0;
  for(const [o,dx,dy,r] of taps){
    const dz=cam.depth[a+o]-z;
    if(Math.abs(dz)<r*4)ao+=Math.max(0,(dx*nx+dy*ny+dz*nz-.2)/Math.sqrt(r*r+dz*dz));
  }
  const ambient=.805+.107*up+.035*nz,lit=.275*diffuse*(1-.093*blocked);
  const f=(ambient+lit)*(1-.032*ao);
  color[k]*=f*(.974+.12*lit);color[k+1]*=f;color[k+2]*=f*(1.047-.27*lit);
}
process.stdout.write(color);

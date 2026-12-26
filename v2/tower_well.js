// 世茂 A 塔。商场平面、裙楼屋盖和观光轿厢共用同一套坐标，防止下降时穿越楼板。
// 轿厢外缘为 1.9 × 1.65 的半宽，层间保留玻璃安装缝。
import {fitout} from './arcade_kit.js?v=1012';
import {glazing} from './atrium_finish.js?v=1012';
export const well={x:-45,z:29,angle:-1.05,rx:2.14,rz:1.93};
const {x,z,angle,rx,rz}=well,co=Math.cos(angle),si=Math.sin(angle);
export function landing(u,d){
  return [x+u*co+d*si,z-u*si+d*co];
}
export function inWell(lx,lz,pad=0){
  const u=lx-x,d=lz-z;
  return Math.abs(u*co-d*si)<rx+pad && Math.abs(u*si+d*co)<rz+pad;
}
export function shaftPath(T){
  const path=new T.Path();
  for(const [i,[u,d]] of [[-rx,-rz],[-rx,rz],[rx,rz],[rx,-rz],[-rx,-rz]].entries()){
    const [a,b]=landing(u,d);
    if(!i)path.moveTo(a,-b);else path.lineTo(a,-b);
  }
  return path;
}
// 合并后的裙楼包含几块跨越井道的大三角形，仅裁切这些面。
// 每个平面分成留在外侧的多边形和继续裁切的一段，插值保留法线、颜色、自发光和竖鳍标记。
export function cutRoof(T,geometry,TW){
  const p=geometry.attributes.position,attrs=Object.entries(geometry.attributes);
  const originX=TW.x+x*Math.cos(TW.th)+z*Math.sin(TW.th);
  const originZ=TW.z-x*Math.sin(TW.th)+z*Math.cos(TW.th);
  const a=TW.th+angle,c=Math.cos(a),s=Math.sin(a);
  const additions=[],removed=[];
  function vert(i){
    const dx=p.getX(i)-originX,dz=p.getZ(i)-originZ;
    return [dx*c-dz*s,dx*s+dz*c,i];
  }
  function read(v){
    const list=v.slice(0,2);
    for(const [,b] of attrs){
      const start=v[2]*b.itemSize;
      for(let j=0;j<b.itemSize;j++)list.push(b.array[start+j]);
    }
    return list;
  }
  for(let i=0;i<p.count;i+=3){
    if(p.getY(i)<6||p.getY(i)>38)continue;
    const tri=[vert(i),vert(i+1),vert(i+2)];
    if(tri.every(v=>v[0]<=-rx)||tri.every(v=>v[0]>=rx)||tri.every(v=>v[1]<=-rz)||tri.every(v=>v[1]>=rz))continue;
    let poly=tri.map(read);
    const scraps=[];
    for(const [k,sign,r] of [[0,1,rx],[0,-1,rx],[1,1,rz],[1,-1,rz]]){
      const inside=[],outside=[];
      for(let j=0;j<poly.length;j++){
        const A=poly[j],B=poly[(j+1)%poly.length],da=A[k]*sign-r,db=B[k]*sign-r;
        (da<=0?inside:outside).push(A);
        if(da*db<0){
          const t=da/(da-db),v=A.map((a,q)=>a+t*(B[q]-a));
          inside.push(v);outside.push(v);
        }else if(da===0)outside.push(A);
      }
      for(let j=2;j<outside.length;j++)scraps.push(outside[0],outside[j-1],outside[j]);
      poly=inside;
    }
    if(poly.length>=3){removed.push(i);additions.push(...scraps);}
  }
  if(!removed.length)return geometry;
  let offset=2;
  const out=new T.BufferGeometry();
  for(const [key,b] of attrs){
    const n=b.itemSize,buf=new b.array.constructor((p.count-3*removed.length+additions.length)*n);
    let start=0,j=0;
    for(const i of removed){
      buf.set(b.array.subarray(start,i*n),j);j+=i*n-start;start=(i+3)*n;
    }
    buf.set(b.array.subarray(start),j);j+=b.array.length-start;
    for(const q of additions)for(let i=0;i<n;i++)buf[j++]=q[offset+i];
    out.setAttribute(key,new T.BufferAttribute(buf,n,b.normalized));offset+=n;
  }
  geometry.dispose();out.computeBoundingSphere();return out;
}
export function buildWell(T,parent,base,levels){
  const M=base.clone().multiply(new T.Matrix4().makeTranslation(x,0,z)).multiply(new T.Matrix4().makeRotationY(angle));
  const q=fitout(T,parent,'世茂 · 裙楼观光井',M),{box,sign,beam,root}=q;
  const glass=glazing(T,root,'#81c8d5',.125);
  const blue='#19384e',bronze='#ad8156',warm='#fff3d3',stone='#b5a194',low=levels[0],top=32.35;
  // 井内保持净空，脚线与圆角包边都在轿厢外侧。
  for (const d of [-1,1]){
    for(const u of [-1,1]){
      box(rx*u,low,rz*d,.207,top-low,.19,blue);
      box((rx+.104)*u,low,rz*d,.021,top-low,.12,bronze);
      box(rx*u,low,(rz+.104)*d,.11,top-low,.018,warm);
    }
    box(d*(rx+.013),low,-.94,.095,top-low,.16,blue);
    box(d*(rx+.093),low,-.94,.064,top-low,.093,bronze);
    for(let j=0;j<levels.length;j++){
      const h=levels[j],end=levels[j+1]??top,H=end-h;
      box(0,h,d*rz,rx*2,.21,.15,blue);
      box(0,end-.53,d*rz,rx*2,.55,.16,blue);
      box(0,end-.438,d*(rz+.008),rx*2,.043,.187,'#69c4cd');
      box(d*rx,h,0,.17,.17,rz*2,blue);
      box(d*rx,end-.51,0,.17,.52,rz*2,blue);
      box(d*rx,end-.4,0,.189,.05,rz*2,bronze);
      for (const sign of [-1,1]){
        const x0=rx*d,v0=rz*sign;
        glass.panel([x0,h+.13,0],[x0,h+.13,v0],[x0,end-.46,v0],[x0,end-.46,0]);
        glass.panel([0,h+.13,v0],[x0,h+.13,v0],[x0,end-.46,v0],[0,end-.46,v0]);
      }
      if(j<3)box(d*rx,h+.93,0,.185,.066,rz*2,bronze);
      if(j>0&&j<5)box(0,end-.25,rz-.09,2.7,.038,.031,warm);
      if(j===4)for(let z0 of [-rz,rz])beam(-rx,h+2,z0,rx,h+H-.46,z0,.052,bronze);
    }
  }
  // 一楼另设可召梯的海景侧门。旧核心筒入口继续使用。
  const leaves=[];
  for(const d of [-1,1]){
    box(1.371*d,low,rz+.132,1.31,3.17,.26,blue);
    box(.74*d,low,rz+.263,.06,3.11,.04,bronze);
    const door=fitout(T,root,'观光梯门');
    door.box(.35*d,low+.02,rz+.137,.68,2.84,.03,'#ab9f8d');
    door.box(.078*d,low+.75,rz+.164,.032,1.41,.034,bronze);
    door.box(.105*d,low+.75,rz+.165,.015,1.41,.038,warm);
    leaves.push(door.flush());
    box(1.13*d,low+1.16,rz+.284,.19,.34,.045,bronze);
    box(1.13*d,low+1.28,rz+.312,.114,.087,.025,warm);
    box(d*1.92,low+.28,rz+.28,.037,2.62,.027,warm);
  }
  box(0,low+2.82,rz+.17,4.22,.67,.21,blue);
  sign(0,low+2.86,rz+.29,3.79,.57,'云上厦门   ·   观光电梯',blue,warm,0,'37F     45F     55F     58F');
  for(let k=1;k<5;k++)sign(0,levels[k]-.48,rz-.113,1.83,.38,'EMALL     '+(k+1)+'F',blue,warm,Math.PI);
  q.flush();glass.flush();
  return openness=>{leaves[0].position.x=-.733*openness;leaves[1].position.x=.733*openness;};
}

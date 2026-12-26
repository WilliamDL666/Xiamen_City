// 湖里万达。仅对原外壳的三个门厅、四个两头通的沿街店开洞，远景仍由旧门窗贴图接管。
import {mountMall} from './mall_core.js?v=1012';
import {DEF,STREET} from './mall_wanda.js?v=1012';
import {makeShell} from './mall_shell.js?v=1012';
import {vkit} from './mall_kit2.js?v=1012';
import {dressWanda,HALL_FURN} from './mall_wanda_hall.js?v=1012';
import {setupWanda} from './mall_wanda_play.js?v=1012';
import {shopLight} from './mall_showcase_atrium.js?v=1012';
import {carve} from './finish_carve.js?v=1012';

const slots=DEF.doors.map(({seg:[a,b]},i)=>{
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const tx=(b[0]-a[0])/len,tz=(b[1]-a[1])/len,nx=-tz,nz=tx;
  const shop=i>=3,w=shop?len-.06:Math.min(len-.34,i?16.16:24.28),depth=[5.09,4.69,3.89][i]||1.9,h=shop?4.16:4.39;
  const at=(u,v)=>[x+tx*u+nx*v,z+tz*u+nz*v];
  return {x,z,w,nx,nz,h,at,depth,shop,uv:(a,b)=>[(a-x)*tx+(b-z)*tz,(a-x)*nx+(b-z)*nz]};
});

// 把跨越门框的三角形沿门框切开，内插贴图坐标和顶点法线。只处理近景，保留整个屋檐和门柱。
function openings(T,lod){
 const model=lod.levels?.[0]?.object||lod;
 model.traverse(mesh=>{
  if(!mesh.isMesh||!/^wf_(stone|pal|glass|gold|lat|deep|ink|cream)$/.test(mesh.material.name))return;
  const g=mesh.geometry,A=g.attributes,p=A.position;
  if(!g.index||!p)return;
  if(!g.boundingBox)g.computeBoundingBox();
  if(g.boundingBox.min.y>4.4)return;
  const read=(a,i,j)=>a[['getX','getY','getZ','getW'][j]](i);
  const attrs=[['position',p],...Object.entries(A).filter(([k])=>k!=='position')],out=attrs.map(()=>[]),idx=[],I=g.index.array;
  let m=p.count;
  const points=[];
  function vert(i){return points[i]||(points[i]=attrs.flatMap(([,a])=>Array.from({length:a.itemSize},(_,j)=>read(a,i,j))))}
  function add(pt){if(pt.idx!==undefined)return pt.idx;
    let n=0;attrs.forEach(([,a],k)=>{for(let j=0;j<a.itemSize;j++)out[k].push(pt[n++])});return pt.idx=m++}
  const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
  function clip(poly,d){
    let a=poly.at(-1),da=d(a);const inside=[],outside=[];
    for(const b of poly){const db=d(b);if((da>=0)!==(db>=0)){const q=mix(a,b,da/(da-db));inside.push(q);outside.push(q)}
      (db>=0?inside:outside).push(b);a=b;da=db}
    return [inside,outside];
  }
  const planes=slots.map(({uv,h,w,depth})=>[
    a=>h-a[1],a=>a[1]+.2,a=>w/2-uv(a[0],a[2])[0],a=>w/2+uv(a[0],a[2])[0],
    a=>uv(a[0],a[2])[1]+1.65,a=>depth+.13-uv(a[0],a[2])[1]]);
  let changed=false;
  for(let i=0;i<I.length;i+=3){
    const a=I[i],b=I[i+1],c=I[i+2];
    if(Math.min(p.getY(a),p.getY(b),p.getY(c))>4.4){idx.push(a,b,c);continue}
    const tri=[a,b,c].map(j=>{const q=vert(j);q.idx=j;return q});
    let polys=[tri];
    for(const ds of planes){
      if(ds.some(d=>tri.every(pt=>d(pt)<0)))continue;
      const keep=[];
      for(let poly of polys){
        for(const d of ds){const [next,rest]=clip(poly,d);if(rest.length>=3)keep.push(rest);poly=next;if(poly.length<3)break}
      }
      polys=keep;changed=true;
    }
    for(const poly of polys)for(let j=2;j<poly.length;j++)idx.push(add(poly[0]),add(poly[j-1]),add(poly[j]));
  }
  if(!changed)return;
  const ng=new T.BufferGeometry();
  attrs.forEach(([key,att],i)=>{const a=new T.BufferAttribute(new att.array.constructor(m*att.itemSize),att.itemSize,att.normalized);
    for(let v=0;v<m;v++)for(let k=0;k<a.itemSize;k++)a.setComponent(v,k,v<p.count?read(att,v,k):out[i][(v-p.count)*a.itemSize+k]);ng.setAttribute(key,a)});
  ng.setIndex(idx);ng.computeBoundingSphere();mesh.geometry=ng;g.dispose();
 });
}
function foyer(parent,s,i){
 const {at,x,z,nx,nz,w,depth,h,shop}=s;
 const gold='#e2aa56',ivory='#fff1d6',red='#a12325',light='#fff1b9',wood='#713726';
 const porch=carve(parent,'门廊 '+i,k=>{
   k.box('#efddbb',0,-.022,depth/2,w,.072,depth+.3);
   k.box(wood,0,h+.04,depth/2,w+.12,.12,depth+.3);
   for(const t of [-1,1]){
     const u=t*(w/2-.035);
     k.box(ivory,u,h/2,depth/2,.095,h,depth+.06);
     for(const y of [.29,h-.16])k.box(gold,u-t*.055,y,depth/2,.035,.055,depth);
     for(let v=.24;v<depth;v+=.38)k.box(wood,u-t*.05,1.45,v,.036,2.18,.053);
   }
   for(let x=-w/2+1;x<w/2;x+=1.8) k.disk(light,x,h-.045,depth*.55,.118,.036,12,1.25);
   if(shop)return;
   for(let j=0;j<=w/2;j++)k.box('#dbbf9a',-w/2+j*2,.015,depth*.5,.016,.004,depth);
   for(let j=0;j<3;j++){
     const v=(j+.4)*depth/3;k.box(red,0,h-.1,v,w,.18,.26,.04);k.box(light,0,h-.194,v,w-.14,.018,.065,0,0,1.2);
   }
   const t=['一号中庭','西门步行街','金街入口'][i];
   k.sign(0,3.39,depth*.7,4.6,.74,t,'1F     /     湖 里 万 达 广 场',red,ivory);
   for(const s of [-1,1])for(let v=1;v<depth;v+=1.9){
     const u=s*(w/2-.72);k.box(gold,u,h-.44,v,.026,.85,.026);
     k.pot('#df3829',u,h-1.08,v,[[0,.104],[.06,.22],[.25,.31],[.43,.25],[.52,.11]],12,1,.36);
     for(const y of [h-1.09,h-.56])k.disk(gold,u,y,v,.117,.047,12);
     k.box(gold,u,h-1.22,v,.04,.25,.04);
   }
 },{x,z,y:0,yaw:Math.atan2(nx,nz)});
 shopLight(porch,.88);
}
export async function mountWanda(ctx,lod){
 if(ctx.malls4?.wanda||/[?&]oldmalls4\b/.test(location.search))return;
 const T=ctx.THREE,face=DEF.frame.face,C0=[lod.position.x,lod.position.z],Y0=lod.position.y;
 const M=await mountMall(ctx,'wanda',{x:C0[0],z:C0[1],face,y:Y0,shell:lod});
 if(!M)return;
 const doors=slots.slice(0,3).map(({at,w,nx,nz},i)=>{const n=i?8:12;return {P:Array.from({length:n+1},(_,j)=>at((j/n-.5)*w,0)),nx,nz,wide:i===0,deep:true,far:36}});
 const wins=slots.slice(3).map(({x,z,w,nx,nz},i)=>({x,z,w,nx,nz,lk:'L1:'+STREET[i]}));
 const inside=(x,z)=>{const P=DEF.shell.poly;let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>z)!==(P[j][1]>z)&&x<(P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c};
 const inGate=(x,z,pad=0)=>slots.some(s=>{const [u,v]=s.uv(x,z);return Math.abs(u)<s.w/2-.15+pad&&v>-.58&&v<s.depth+.85});
 openings(T,lod);
 const shell=makeShell(ctx,{id:'wanda',M,lod,C0,face,Y0,doors,wins,inside,top:DEF.top,bbox:DEF.bbox,frame:'#8a2420',roof:false,
   fade:/^wf_(door|wind[123])$/,open:c=>inGate(c[0],c[1],.4)&&c[2]<4.7,
   first:(R,furn)=>furn(R,HALL_FURN,.1),built:B=>dressWanda(ctx,M,B,vkit,0)});
 slots.forEach((s,i)=>foyer(shell.group,s,i));
 ctx.freeZones.push((x,z,y)=>M.state==='built'&&y>Y0-.95&&y<Y0+4.1&&inGate(...M.toL(x,z)));
 ctx.surfaces.push((x,z,y)=>M.state==='built'&&Math.abs(y-Y0)<1.5&&inGate(...M.toL(x,z))?Y0+.014:null);
 if(M.spotBy)setupWanda(ctx,M);
 return shell;
}

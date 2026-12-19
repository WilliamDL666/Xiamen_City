// 地面图块里测量高架落地点。运行 node tools/v2/ramp_profiles.mjs 重建表。© OpenStreetMap contributors (ODbL)
import fs from 'fs';
import {viaductCore} from '../../v2/viaduct_core.js';
const R = p => JSON.parse(fs.readFileSync(new URL('../../v2/data/' + p, import.meta.url)));
const W = R('world.json'), META = R('deck_meta.json'), DES = R('viaduct_design.json'), NOISE = R('deck_noise.json');
const G = W.grid, GI = new Int16Array(fs.readFileSync(new URL('../../v2/data/' + G.bin, import.meta.url)).buffer.slice(0)), GH = Float32Array.from(GI, v => v / 10);
const ground = (x, z) => {const i = (x - G.x0) / G.cell, j = (z - G.z0) / G.cell, i0 = Math.max(0, Math.min(G.nx - 2, Math.floor(i))), j0 = Math.max(0, Math.min(G.nz - 2, Math.floor(j))), a = Math.min(1, Math.max(0, i - i0)), b = Math.min(1, Math.max(0, j - j0)), k = j0 * G.nx + i0;
  return GH[k] * (1 - a) * (1 - b) + GH[k + 1] * a * (1 - b) + GH[k + G.nx] * (1 - a) * b + GH[k + G.nx + 1] * a * b;};
const t0 = Date.now();
const r = viaductCore({W, SMOOTH: R('deck_smooth.json'), META, DESIGN: new Map((DES.roads || []).map(q => [q.id, q])), NOISE, ground, Q: '?oldapron'});

const nw=[];
for(const w of r.car)for(const p of w.pts)nw[p.n]=(nw[p.n]||0)+1;
const ends=r.car.flatMap(w=>[0,1].map(end=>{
 const e=w.pts.at(-end);
 if(nw[e.n]>1||e.y-ground(e.x,e.z)>.45||w.busDeck||!w.stdLanes||!w.m.id)return null;
 return {...e,end,id:w.m.id,m:w.m};
})).filter(Boolean);
// 与 city.js 地面白虚线同步。反向绘制时交换三米实段两端。
function phase({l,start},end){
 const a=l[0],b=l.at(-1),on=p=>p.some(x=>Math.abs(x-Math.round(x/W.chunk)*W.chunk)<.03);
 let L=0;for(let i=1;i<l.length;i++)L+=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);
 let h;
 if(on(a))h=a[0]+a[1];
 else if(on(b))h=b[0]+b[1]-L;
 else{
   let i=1;while(i<l.length-1&&Math.hypot(l[i][0]-a[0],l[i][1]-a[1])<.5)i++;
   const x=l[i][0]-a[0],z=l[i][1]-a[1];h=(x*a[0]+z*a[1])/(Math.hypot(x,z)||1);
 }
 if(start)h=on(a)&&on(b)&&L>30?b[0]+b[1]:h+L;
 return +((((start===end?3-h:h)%9+9)%9).toFixed(2));
}
const data={};
let cache = {};
function load(i,j){
 const key=i+'_'+j; if(cache[key])return cache[key];
 const f=new URL('../../v2/data/c/'+key+'.json',import.meta.url);
 return cache[key]=fs.existsSync(f)?JSON.parse(fs.readFileSync(f)).mk:{};
}
let count=0,di=0,lines=0;
for(const e of ends){
  if(e.m.hw==='service') continue;
  const D=[];
  for(let i=Math.floor((e.x-14)/256);i<=Math.floor((e.x+14)/256);i++)for(let j=Math.floor((e.z-14)/256);j<=Math.floor((e.z+14)/256);j++){
   let d=load(i,j);
   // 用去重前的原始标线测断面，以免相邻车幅把共用边线裁掉后误估半宽。
   for(let typ of ['e','d'])for(let l of d[typ]||[])for(let start of [0,1]){
     let [x,z]=l.at(-start), [xx,zz]=l.at(start?-2:1);
     let a=(x-e.x)*e.nx+(z-e.z)*e.nz;
     let b=((x-e.x)*e.nz-(z-e.z)*e.nx)*(e.end?1:-1);
     let len=Math.hypot(xx-x,zz-z);
     let dot=((xx-x)*e.nz-(zz-z)*e.nx)*(e.end?1:-1)/len;
     if(Math.abs(b)<4 && Math.abs(a)<e.hw+3.1 && dot>.86)D.push({typ,x,z,a,b,dot,l,start});
   }
  }
  let best=null;
  for(let l of D)for(let r of D){
   if(l.typ!=='e'||r.typ!=='e'||l.a<2||r.a>-2)continue;
   const wd=Math.hypot(l.x-r.x,l.z-r.z)+1;
   let err=Math.hypot(l.a+r.a,l.b+r.b);
   if(err>1||wd<5.5||Math.abs(wd-2*e.hw)>5.5)continue;
   const q=err+Math.abs(wd-2*e.hw)*.1;
   if(!best || best.q>q)best={l,r,q,wd};
  }

  // 单侧端点可用时以中轴镜像，路口没有可信端点时交给运行时按道路等级收口。
  const solo=D.filter(q=>q.typ==='e' && Math.abs(q.a)>=2.69 && Math.abs(q.b)<1.35 && Math.abs(Math.hypot(q.a,q.b)+.5-e.hw)<2.6)
    .sort((a,b)=>Math.abs(a.b)-Math.abs(b.b))[0];
  let l,r;
  if(best){({l,r}=best); count++;}
  else if(solo){
    const other={x:2*e.x-solo.x,z:2*e.z-solo.z};
    [l,r]=solo.a>0?[solo,other]:[other,solo];di++;
  }else continue;
  const x=(l.x+r.x)/2,z=(l.z+r.z)/2,length=Math.hypot(l.x-r.x,l.z-r.z);
  const nx=(l.x-r.x)/length,nz=(l.z-r.z)/length;
  const f=q=>+q.toFixed(4);
  const lanes=D.filter(q=>q.typ==='d'&&Math.abs((q.x-x)*nz-(q.z-z)*nx)<.6)
   .map(q=>[f((q.x-x)*nx+(q.z-z)*nz),phase(q,e.end)])
   .filter(([u])=>Math.abs(u)<length*.5-.9).sort((a,b)=>a[0]-b[0]);
  lines+=lanes.length;
  data[e.end?-e.id:e.id]=[f(x),f(z),f(nx),f(nz),f(.5+length/2),lanes];
}
const rows=Object.entries(data).map(([k,d])=>'  "'+k+'":'+JSON.stringify(d));
const js='// © OpenStreetMap contributors. tools/v2/ramp_profiles.mjs 生成。正负键为桥头和桥尾，值为中心、截面法线、半宽、白虚线偏移和相位。\nexport const rampProfiles={\n'+rows.join(',\n')+'\n};\n';
const output=new URL('../../v2/ramp_profiles.js',import.meta.url);
if(process.argv.includes('--check')){
  if(fs.readFileSync(output,'utf8').replaceAll('\r\n','\n')!==js)throw Error('地面标线有更新，请重新生成断面表');
} else fs.writeFileSync(output,js);
console.log({ends:ends.length,paired:count,single:di,dashes:lines,ms:Date.now()-t0});

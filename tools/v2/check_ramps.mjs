// 核对高架入匝截面，附带 --report 可列出并线避让与横坡候选点。地面高度按原始地形网格采样。
import fs from 'fs';
import {viaductCore} from '../../v2/viaduct_core.js';
const R = p => JSON.parse(fs.readFileSync(new URL('../../v2/data/' + p, import.meta.url)));
const W = R('world.json'), META = R('deck_meta.json'), DES = R('viaduct_design.json'), NOISE = R('deck_noise.json');
const G = W.grid, GI = new Int16Array(fs.readFileSync(new URL('../../v2/data/' + G.bin, import.meta.url)).buffer.slice(0)), GH = Float32Array.from(GI, v => v / 10);
const ground = (x, z) => {const i = (x - G.x0) / G.cell, j = (z - G.z0) / G.cell, i0 = Math.max(0, Math.min(G.nx - 2, Math.floor(i))), j0 = Math.max(0, Math.min(G.nz - 2, Math.floor(j))), a = Math.min(1, Math.max(0, i - i0)), b = Math.min(1, Math.max(0, j - j0)), k = j0 * G.nx + i0;
  return GH[k] * (1 - a) * (1 - b) + GH[k + 1] * a * (1 - b) + GH[k + G.nx] * (1 - a) * b + GH[k + G.nx + 1] * a * b;};
const t0 = Date.now();
const r = viaductCore({W, SMOOTH: R('deck_smooth.json'), META, DESIGN: new Map((DES.roads || []).map(q => [q.id, q])), NOISE, ground, Q: '?auditEdges'});

import {rampProfiles as profiles} from '../../v2/ramp_profiles.js';
const pending=[];
for(const a of [r.top,r.side,r.hatch,...Array.from(r.marks.values()).flatMap(q=>[q.pos,q.col])])if(!a.every(Number.isFinite))throw Error('nan');
let n=0, within=0,worst=0,exist=0;
for(const w of r.car)for(const end of [0,1]){
 const p=w.pts.at(-end), pr=profiles[end?-w.m.id:w.m.id]; if(!pr)continue;
 const [x,z,nx,nz,hw,lanes]=pr;
 const err=Math.abs(hw-p.hw);worst=Math.max(worst,err);
 
 for(const sign of [1,-1]){
   const ex=x+nx*(hw-.5)*sign,ez=z+nz*(hw-.5)*sign;
   const ck=(x,z)=>Math.floor(x/300)+','+Math.floor(z/300);
   // 横坡侧缘相对中线有高差，标线顶点取桥面、地形两者的较高者。
   const y=Math.max(p.y+.04+(sign>0?p.eL:p.eR)*(hw-.5)/hw,ground(ex,ez)+.05);
   let best=99,flat=99;
   for(let ix=-1;ix<=1;ix++)for(let iz=-1;iz<=1;iz++){
    const a=r.marks.get(ck(ex+ix*300,ez+iz*300))?.pos||[];
    for(let j=0;j<a.length;j+=18)for(const k of [j,j+3]){
     const t=k===j?j+12:j+6;
     let d=Math.hypot((a[k]+a[t])*.5-ex,(a[k+2]+a[t+2])*.5-ez);
     if(Math.abs(a[k+1]-p.y)<.4)flat=Math.min(flat,d);
     if(Math.abs(a[k+1]-y)<.12)best=Math.min(best,d);
    }
   }
   if(flat>=.03||best>=.03)pending.push([w.m.id,w.di,w.m.hw,w.m.nm||"",end,sign,+ex.toFixed(2),+ez.toFixed(2),+best.toFixed(3),best<.03?"横坡复核通过":r.ST.edgeSkips[[w.m.id,end,sign]]||"待核查"]);if(best<.03)within++;if(best<2)exist++;
 }
 n++;
}
if(process.argv.includes('--report'))console.log(JSON.stringify(pending));
if(worst>.01||pending.some(x=>x.at(-1)==='待核查'))throw Error('出现待核查端点');
console.log('checked',n,'worst hw error',worst,'line ends within .03m',within,'within 2m',exist,'ms',Date.now()-t0);

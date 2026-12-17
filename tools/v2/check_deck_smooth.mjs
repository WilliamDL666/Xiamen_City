// 高架顺滑普查（总策划 2026-12-18）：离线跑一遍 viaduct_core，量旧灯带伸进车道多少、相邻两段坡度突变几处
// 用法：node tools/v2/check_deck_smooth.mjs   地面只用地形网格，和游戏里差一点，用来比改前改后
import {terrain} from './terrain_node.mjs';
import fs from 'fs';
import {viaductCore} from '../../v2/viaduct_core.js';
const R = p => JSON.parse(fs.readFileSync(new URL('../../v2/data/' + p, import.meta.url)));
const W = R('world.json'), META = R('deck_meta.json'), DES = R('viaduct_design.json'), NOISE = R('deck_noise.json');
const G = W.grid, GI = new Int16Array(fs.readFileSync(new URL('../../v2/data/' + G.bin, import.meta.url)).buffer.slice(0));
await terrain(W, GI); const GH = Float32Array.from(GI, v => v / 10);
const ground = (x, z) => {const i = (x - G.x0) / G.cell, j = (z - G.z0) / G.cell, i0 = Math.max(0, Math.min(G.nx - 2, Math.floor(i))), j0 = Math.max(0, Math.min(G.nz - 2, Math.floor(j))), a = Math.min(1, Math.max(0, i - i0)), b = Math.min(1, Math.max(0, j - j0)), k = j0 * G.nx + i0;
  return GH[k] * (1 - a) * (1 - b) + GH[k + 1] * a * (1 - b) + GH[k + G.nx] * (1 - a) * b + GH[k + G.nx + 1] * a * b;};
const t0 = Date.now();
const r = viaductCore({W, SMOOTH: R('deck_smooth.json'), META, DESIGN: new Map((DES.roads || []).map(q => [q.id, q])), NOISE, ground, Q: process.argv[2] || ''});
const segs=r.segs.filter(s=>s.wi==null||!r.ways[s.wi].foot);
const grid=new Map();for(const s of segs){const h=s.hw+1;for(let a=Math.floor((Math.min(s.ax,s.bx)-h)/20);a<=Math.floor((Math.max(s.ax,s.bx)+h)/20);a++)for(let b=Math.floor((Math.min(s.az,s.bz)-h)/20);b<=Math.floor((Math.max(s.az,s.bz)+h)/20);b++){const k=a+','+b;(grid.get(k)||grid.set(k,[]).get(k)).push(s);}}
const at=(x,z)=>grid.get(Math.floor(x/20)+','+Math.floor(z/20))||[];
const hit=(s,x,z)=>{const dx=s.bx-s.ax,dz=s.bz-s.az,t=Math.max(0,Math.min(1,((x-s.ax)*dx+(z-s.az)*dz)/(dx*dx+dz*dz||1)));return[Math.hypot(s.ax+dx*t-x,s.az+dz*t-z),s.ay+(s.by-s.ay)*t]};
const N=R('night_outline.json');let tot=0,ins=0,far=0;const where=new Map();
for(const[f,w]of N.d)for(let i=0;i+5<f.length;i+=3){const[x1,z1,y1,x2,z2,y2]=f.slice(i,i+6),L=Math.hypot(x2-x1,z2-z1)||1,nx=-(z2-z1)/L,nz=(x2-x1)/L;
 for(let t=1;t<L;t+=2)for(const sd of[-1,1]){const k=t/L,o=(w/2+.15)*sd,x=x1+(x2-x1)*k+nx*o,z=z1+(z2-z1)*k+nz*o,y=y1+(y2-y1)*k;tot++;let best=1e9,inn=false;
  for(const s of at(x,z)){const[d,sy]=hit(s,x,z);if(Math.abs(sy-y)>4)continue;best=Math.min(best,d-s.hw);if(d<s.hw-1.2)inn=true;}
  if(inn){ins++;const K=Math.round(x/200)*200+','+Math.round(z/200)*200;where.set(K,(where.get(K)||0)+2);}else if(best>1.5)far++;}}
console.log('灯带总长',(tot*2/1000).toFixed(1),'km 伸进车道 1.2 米以上',(ins*2/1000).toFixed(1),'km',(100*ins/tot).toFixed(0)+'% 离桥边 1.5 米外',(100*far/tot).toFixed(0)+'%');
console.log('最多的地方',[...where].sort((a,b)=>b[1]-a[1]).slice(0,10).map(q=>q.join(' ')+'m').join(' | '));
// 顺着每条路看坡度突变、台阶
const ways=r.ways;let kinks=0,kl=[],n=0;
for(let wi=0;wi<ways.length;wi++){if(ways[wi].foot)continue;const c=r.segs.filter(s=>s.wi===wi&&!s.aux&&!s.gore&&!s.fill);for(let i=0;i+1<c.length;i++){const a=c[i],b=c[i+1];if(Math.hypot(a.bx-b.ax,a.bz-b.az)>.05)continue;const la=Math.hypot(a.bx-a.ax,a.bz-a.az),lb=Math.hypot(b.bx-b.ax,b.bz-b.az);if(la<1||lb<1)continue;n++;const g=(b.by-b.ay)/lb-(a.by-a.ay)/la;if(Math.abs(g)>.03){kinks++;kl.push([Math.round(a.bx),Math.round(a.bz),+(g*100).toFixed(1),ways[wi].m.nm||ways[wi].m.hw])}}}
console.log('接点',n,'坡度一下变 3% 以上',kinks,'处');const sn=new Set();console.log(kl.sort((a,b)=>Math.abs(b[2])-Math.abs(a[2])).filter(q=>{const k=Math.round(q[0]/60)+','+Math.round(q[1]/60);return!sn.has(k)&&sn.add(k)}).slice(0,16).map(q=>q.join(' ')).join(' | '),'合并后',sn.size);

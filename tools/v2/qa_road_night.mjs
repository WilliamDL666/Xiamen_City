// 夜里路面颜色逐项算：照 city.js terrainMat 的 gGlow 和 buildLightmap 的画法
import fs from 'fs';
const S=JSON.parse(fs.readFileSync('v2/data/street.json')),lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const near=S.lamps.filter(([x,z])=>Math.hypot(x+1078,z+805)<70).map(([x,z,r])=>[x+Math.sin(r)*2,z+Math.cos(r)*2]);
const C=[.112,.121,.134],col=[255,176,88].map(v=>v/255),blue=[.091,.127,.297],add=[.53,.236,.047],pl=[.09,.038,.013];   // 沥青的线性底色、老城灯色
const at=(x,z)=>{const s=col.map(k=>Math.min(1,near.reduce((a,[u,v])=>a+k*.55*Math.max(0,1-Math.hypot(u-x,v-z)/15),0)));return s.map(lin)};
const rows=[];for(let t=0;t<=30;t+=5){const x=-1082+ t*.42,z=-830+t*.9+5,L=at(x,z),p=ss(.01,.205,L[0]);
 const a=C.map((c,i)=>c*(.08+L[i]*2.2)),b=C.map((c,i)=>blue[i]*.6*c),o=add.map((k,i)=>k*L[i]),q=pl.map(k=>k*p),sum=a.map((v,i)=>v+b[i]+o[i]+q[i]);
 rows.push([t+'米','灯图',L.map(v=>v.toFixed(2)).join(','),'按路面颜色照亮',a.map(v=>v.toFixed(3)).join(','),'直接加的橙',o.map((v,i)=>(v+q[i]).toFixed(3)).join(','),'橙占',Math.round((o[0]+q[0])/sum[0]*100)+'%'].join(' '))}
console.log('附近灯',near.length);console.log(rows.join('\n'));

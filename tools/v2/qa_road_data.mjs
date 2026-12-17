// 街道样板段的数据：思明南路（用户第二张截图），车道线两侧的路缘、人行道、空地、步道各在多远。写进 qa_path_data.json 的 road
import fs from 'fs';
const S=JSON.parse(fs.readFileSync('v2/data/street.json')),W=JSON.parse(fs.readFileSync('v2/data/world.json')),CH=W.chunk,C=new Map();
const ch=(i,j)=>{const k=i+'_'+j;if(!C.has(k)){let d=null;try{d=JSON.parse(fs.readFileSync(`v2/data/c/${k}.json`))}catch{}C.set(k,d)}return C.get(k)};
const inR=(rs,x,z)=>{let c=false;for(const r of rs)for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[d,e]=r[j];if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c},hit=(l,x,z)=>(l||[]).some(p=>inR(p,x,z));
const cls=(x,z)=>{const d=ch(Math.floor(x/CH),Math.floor(z/CH));return !d?' ':d.b.some(b=>b.p&&inR([b.p],x,z))?'B':hit(d.car,x,z)?'C':hit(d.side,x,z)?'s':hit(d.foot,x,z)?'f':['park','grass','wood','open'].some(k=>hit(d.green?.[k],x,z))?'g':'.'};
const inb=([x,z])=>z>-884&&z<-772&&x>-1120&&x<-1040;
const edge=(i,sd)=>{const p=S.lanes[i].p.filter(inb),out=[];for(let k=0;k<p.length;k++){const a=p[Math.max(0,k-1)],b=p[Math.min(p.length-1,k+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/L*sd,nz=(b[0]-a[0])/L*sd;let s='';for(let d=0;d<32;d+=.1)s+=cls(p[k][0]+nx*d,p[k][1]+nz*d);
 const c=s.search(/[^C]/),r=s.slice(c),m=/^(s*)(\.*)(.)/.exec(r);out.push({x:+(p[k][0]+nx*c/10).toFixed(2),z:+(p[k][1]+nz*c/10).toFixed(2),c:c/10,s:m[1].length/10,e:m[2].length/10,n:m[3],f:((/^s*\.*(f+)/.exec(r)||[,''])[1].length)/10});}return out};
const road={east:edge(2229,1),eastIn:edge(2228,-1),west:edge(3524,1),westIn:edge(3523,-1),lanes:[2228,2229,3523,3524].map(i=>S.lanes[i].p.filter(inb)),foot:S.peds[22033].p.filter(inb),lamps:S.lamps.filter(inb)};
for(const k of['east','eastIn','west','westIn'])console.log(k,road[k].filter((_,i)=>i%4==0).map(q=>[q.c,q.s,q.e,q.n,q.f].join('/')).join('  '));
const D=JSON.parse(fs.readFileSync('tools/v2/qa_path_data.json'));D.road=road;fs.writeFileSync('tools/v2/qa_path_data.json',JSON.stringify(D));console.log(fs.statSync('tools/v2/qa_path_data.json').size);

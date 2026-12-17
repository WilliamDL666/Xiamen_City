// 找第二张截图的位置：路灯、行道树贴着车行道，人行道外侧还有一条十几米宽、什么都没画的空地，再外面是步道和草地
import fs from 'fs';
const W=JSON.parse(fs.readFileSync('v2/data/world.json')),S=JSON.parse(fs.readFileSync('v2/data/street.json')),CH=W.chunk,C=new Map();
const ch=(i,j)=>{const k=i+'_'+j;if(!C.has(k)){let d=null;try{d=JSON.parse(fs.readFileSync(`v2/data/c/${k}.json`));const bb=l=>(l||[]).map(p=>{let a=1e9,b=1e9,c=-1e9,e=-1e9;for(const[x,z]of p[0]){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);e=Math.max(e,z)}return{p,bb:[a,b,c,e]}});d={car:bb(d.car),side:bb(d.side),foot:bb(d.foot),b:bb(d.b.filter(b=>b.p).map(b=>[b.p])),g:bb(['park','grass','wood','open'].flatMap(k=>d.green?.[k]||[])),o:bb(['sand','track','pitch'].flatMap(k=>d.green?.[k]||[]))}}catch{}C.set(k,d)}return C.get(k)};
const inR=(rs,x,z)=>{let c=false;for(const r of rs)for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[d,e]=r[j];if((b>z)!==(e>z)&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c};
const hit=(l,x,z)=>l.some(({p,bb})=>x>=bb[0]&&x<=bb[2]&&z>=bb[1]&&z<=bb[3]&&inR(p,x,z));
const cls=(x,z)=>{const d=ch(Math.floor(x/CH),Math.floor(z/CH));return !d?' ':hit(d.b,x,z)?'B':hit(d.car,x,z)?'C':hit(d.side,x,z)?'s':hit(d.foot,x,z)?'f':hit(d.g,x,z)?'g':hit(d.o,x,z)?'o':'.'};
if(process.argv[2]){const[x0,z0,w,h,s]=process.argv.slice(2).map(Number);for(let z=z0;z<z0+h;z+=s){let l='';for(let x=x0;x<x0+w;x+=s/2)l+=cls(x,z);console.log(String(Math.round(z)).padStart(6),l)}process.exit()}
// 统计：全岛车道边往外 25 米的断面
const key={},hits=[];let n=0,wide=0;
for(const l of S.lanes){const p=l.p||l;if(!Array.isArray(p?.[0]))continue;for(let k=2;k+2<p.length;k+=6){const[ax,az]=p[k],[bx,bz]=p[k+1],L=Math.hypot(bx-ax,bz-az)||1;if(ax<-2500||ax>1500||az<-2500||az>1500)continue;
 for(const sd of[-1,1]){const nx=-(bz-az)/L*sd,nz=(bx-ax)/L*sd;let s='';for(let d=0;d<34;d+=.5)s+=cls(ax+nx*d,az+nz*d);const m=/^C{2,12}(s{4,12})(\.{18,40})(f{3,12})\.{0,9}(g{6,})/.exec(s);n++;if(/^C+s+\.{18,}/.test(s))wide++;if(m)hits.push([Math.round(ax),Math.round(az),+(Math.atan2(bx-ax,bz-az)*57.3).toFixed(0),sd,m.slice(1).map(q=>q.length/2).join('/')]);}}}
console.log('断面',n,'人行道外还有 9 米以上空地',wide,'和截图一致',hits.length);hits.slice(0,40).forEach(h=>console.log(h.join(' ')));

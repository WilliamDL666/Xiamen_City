// 从 street.json、world.json 抽出截图那一段的步道中线和海岸线（样板页 qa_path.html 用，免得载 25 MB 的整份数据）
import fs from 'fs';
const S=JSON.parse(fs.readFileSync('v2/data/street.json')),W=JSON.parse(fs.readFileSync('v2/data/world.json'));
const x0=-1040,x1=-850,z0=160,z1=372,inb=([x,z])=>x>x0&&x<x1&&z>z0&&z<z1;
const way=S.peds.find(o=>(o.p||o).some(inb)),p=(way.p||way);let a=p.findIndex(inb),b=p.length-1-[...p].reverse().findIndex(inb);
const out={path:p.slice(a,b+1),coast:W.coast[4].slice(284,294),lamps:S.lamps.filter(inb),shops:S.shops.filter(inb)};
let old={};try{old=JSON.parse(fs.readFileSync("tools/v2/qa_path_data.json"))}catch{}
fs.writeFileSync("tools/v2/qa_path_data.json",JSON.stringify({...old,...out}));
console.log(Object.keys(way),a,b,p.length,'lamps',out.lamps.length,'shops',out.shops.length,JSON.stringify(out.path.filter((_,i)=>i%4==0)));

// 在仓库根目录运行 node tools/v2/road_survey.mjs。复用游戏的路面净空检查，覆盖整个数据集。
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {keepRoadClear,surfacePlatforms,onXianchang} from '../../v2/curb_clear.js';
const json=p=>JSON.parse(fs.readFileSync('v2/data/'+p+'.json','utf8'));
const W=json('world'),moves=json('refine/moves'),packs=new Map(),stats=()=>({checked:{t:0,l:0,fu:0},blocked:{t:0,l:0,fu:0}});
const before=stats(),after=stats(),counts={tiles:0,affected:0,ground:0,tracks:0,platforms:W.platforms.length,surface:surfacePlatforms(W).length};
function move(rows,changes){
  for(const [x,z,a,b] of changes||[])for(const row of rows||[])if(Math.abs(row[0]-x)<.06&&Math.abs(row[1]-z)<.06){row[0]=a;row[1]=b;break;}
}
for(const [i,j] of W.chunks){
  const id=i+'_'+j,tile=json('c/'+id),pack='g/'+Math.floor(i/4)+'_'+Math.floor(j/4);
  if(!packs.has(pack))packs.set(pack,fs.existsSync('v2/data/'+pack+'.json')?json(pack):{});
  const q=packs.get(pack)[id];
  if(q)for(let k=0;k<q.t.length;k+=4)(tile.t??=[]).push([i*256+q.t[k]/10,j*256+q.t[k+1]/10,q.t[k+2],q.t[k+3]/100]);
  move(tile.t,moves[id]?.t);move(tile.fu,moves[id]?.fu);
  const beforeN=Object.values(before.blocked).reduce((a,b)=>a+b);
  keepRoadClear(tile,before);keepRoadClear(tile,after);
  counts.tiles++;counts.ground+=tile.car?.length||0;counts.tracks+=tile.green?.track?.length||0;
  if(Object.values(before.blocked).reduce((a,b)=>a+b)>beforeN)counts.affected++;
}
assert.deepEqual(after.blocked,{t:0,l:0,fu:0});
assert(onXianchang(220,720)&&!onXianchang(155,736));
const island={t:[[1,4],[6,6],[13,2]],car:[[[[0,0],[12,0],[12,12],[0,12]],[[4,4],[8,4],[8,8],[4,8]]]]};
keepRoadClear(island);assert.deepEqual(island.t,[[6,6],[13,2]]);
assert(surfacePlatforms(W).every(p=>p.every(([x,z])=>Math.hypot(x+1805,z+4935)>75)));
import {northCourts} from '../../v2/north_courts.js';
const {roads}=json('gaoqi_roads'),{entries}=json('gaoqi_paths'),{t,street}=json('gaoqi_blocks');
const cleaned=northCourts(roads,entries,t,street);
assert.deepEqual(northCourts(roads,[],cleaned.t,cleaned.street).counts,{trees:0,street:0,added:0});
const north={roads:roads.length,trees:t.length,street:street.length,filtered:cleaned.counts};
console.log(JSON.stringify({counts,before,after,north},null,2));

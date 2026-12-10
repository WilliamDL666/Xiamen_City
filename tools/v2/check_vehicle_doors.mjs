import assert from 'node:assert/strict';
import {splitDoorTriangle,polygonTriangles,surfaceBoundary} from '../../v2/door_geometry.js';
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],area=t=>Math.hypot(...cross(t[1].map((v,k)=>v-t[0][k]),t[2].map((v,k)=>v-t[0][k])))/2;
const bay={back:-.7,front:.6,bottom:.35};let count=0;
for(let i=0;i<500;i++){
 const tri=Array.from({length:3},(_,k)=>[.8+.2*Math.sin(i+k),.1+1.2*((i*7+k*13)%37)/37,-1.5+3*((i*11+k*17)%47)/47]),q=splitDoorTriangle(tri,bay),inside=polygonTriangles(q.inside),outside=q.outside.flatMap(polygonTriangles);
 assert(Math.abs(area(tri)-[...inside,...outside].reduce((a,t)=>a+area(t),0))<1e-7,'门洞裁切不能丢面或重叠');
 for(const p of q.inside){assert(p[2]>=bay.back-1e-7&&p[2]<=bay.front+1e-7&&p[1]>=bay.bottom-1e-7);}
 count++;
}
const square=[[[1,0,0],[1,1,0],[1,1,1]],[[1,0,0],[1,1,1],[1,0,1]]];assert.equal(surfaceBoundary(square).length,4,'共享对角线不应生成厚边/密封条');
const inside=splitDoorTriangle([[1,.4,-.3],[1,.8,0],[1,.4,.3]],bay);assert.equal(inside.outside.length,0);assert.equal(inside.inside.length,3);
const outside=splitDoorTriangle([[1,.1,-.3],[1,.2,0],[1,.1,.3]],bay);assert.equal(outside.inside.length,0);
console.log(JSON.stringify({裁切三角形:count,门边去除内部对角线:true,洞内洞外边界:true}));

// 两张地图使用同一批公交站/车辆与线路数据，无额外DOM叠层。
export function drawBusMap(ctx,g,{proj,dpr,w,h,big}){
 const bus=ctx.cityBus;if(!bus?.active)return [];const hits=[],occupied=new Set();g.save();
 if(bus.selected){const r=bus.routes.find(r=>r.id===bus.selected);if(r){g.strokeStyle='#25847b';g.lineWidth=3*dpr;g.beginPath();r.points.forEach((p,i)=>{const[x,y]=proj(p[0],p[1]);i?g.lineTo(x,y):g.moveTo(x,y);});g.stroke();}}
 for(const s of bus.stations){const[x,y]=proj(s.x,s.z);if(x<0||y<0||x>w||y>h)continue;const k=Math.floor(x/(24*dpr))+','+Math.floor(y/(24*dpr));if(occupied.has(k))continue;occupied.add(k);const r=8*dpr;g.fillStyle='#287a80';g.strokeStyle='#fff8ec';g.lineWidth=2*dpr;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.stroke();g.fillStyle='#fff';g.font=`bold ${10*dpr}px Microsoft YaHei`;g.textAlign='center';g.fillText('公',x,y+3*dpr);hits.push({x0:x-r,y0:y-r,x1:x+r,y1:y+r,it:{id:s.id,x:s.x,z:s.z,n:s.name,cat:'bus'}});}
 for(const b of bus.fleet){if(b.phase==='terminal')continue;const q=b.view&&!ctx._old4?b.view.group.position:bus.position(b),[x,y]=proj(q.x,q.z);if(x<0||y<0||x>w||y>h)continue;g.fillStyle=bus.riding===b?'#f5823d':'#188c73';g.fillRect(x-3*dpr,y-3*dpr,6*dpr,6*dpr);}
 g.restore();return hits;
}

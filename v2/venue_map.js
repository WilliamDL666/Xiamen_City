// 独立步行层与主城共用平面坐标。单独画园区平面，标点直接取实际的交互位置。
export function here(ctx){
  if(ctx.getMode?.()!=='walk')return null;
  const p=ctx.parks;
  if(ctx.firstSchool?.active)return ctx.firstSchool;
  if(!p||p.riding)return null;
  return p.plaza.active?p.plaza:p.sites.find(s=>s.active)||null;
}

export function stops(site){
  if(!site)return [];
  return (site.points?[...site.points,...site.actions]:site.actions).map(a=>({
    cat:'inside',n:a.label==='开始校园跑'?'田径场 · 校园跑':a.label.split('　')[0],x:a.x,z:a.z,
    go:()=>site.goto(a.u??a.x-site.X,a.v??a.z-site.Z,a.z-site.Z>site.d-13?0:Math.PI)
  }));
}

export function localPlan(ctx,s,g,W,H,v,dpr,proj,big){
  const scale=v.mpp*dpr,school=s===ctx.firstSchool,park=ctx.parks;
  const index=park?.sites.indexOf(s)??-1;
  const ink='#264159',sand='#ffedba',accent=school?'#217765':['#d25236','#935385','#077fa6'][index]||'#75439f';
  const hits=[];
  g.save();
  g.fillStyle=school?'#95c98b':'#80cbe1';g.fillRect(0,0,W,H);
  g.translate(v.ox,v.oy);g.rotate(v.rot);
  g.scale(1/v.mpp,1/v.mpp);g.translate(s.X-v.cx,s.Z-v.cz);
  if(s.world){g.rotate(-s.yaw);g.scale(s.sx,s.sz);}
  function rect(x,z,w,d,col,r=0){
    g.fillStyle=col;
    g.beginPath();g.roundRect(x-w/2,z-d/2,w,d,r);g.fill();
  }
  rect(0,0,s.w*2+6,s.d*2+6,'#fff8da',8);
  rect(0,0,s.w*2,s.d*2,school?'#b6dc99':'#b9e3ae',7);
  if(school){
    for(const x of [-161,-85,-4,82,161])rect(x,0,9,284,sand);
    for(const z of [-58,14,85,121])rect(0,z,348,9,sand);
    rect(0,114,82,60,sand);
    for(const {x,z,w,d} of s.mapBuildings){
      rect(x,z+3,w,d,'#c27a5d',2);rect(x,z,w,d,'#f3a371',2);
      rect(x,z-1,w-1,1.7,'#ffdbad');
      rect(x,z+d/2+4,w+4,7,sand);
      rect(x,z+d/2,4,4,accent);
    }
    rect(53,-100,129,71,'#d26448',35);rect(53,-100,114,56,'#f6ffd9',28);
    rect(53,-100,111,53,'#73b97c',26);rect(53,-100,1.4,52,'#fff9de');
    for(const x of [68,109,146,-58,-114]){
      rect(x,104,23,13,'#fcfff4');rect(x,104,22,12,'#639bb1');
      rect(x,104,1,12,'#fff');
    }
  }else if(index<0){
    rect(0,0,237,148,sand,22);
    rect(0,51,48,117,sand);
    for(const [i,a] of s.actions.filter(a=>a.label.startsWith('进入')).entries()){
      rect(a.x-s.X,a.z-s.Z-5,30,12,['#e1764c','#9c4672','#0697c5'][i],3);
    }
    rect(0,0,28,28,'#54bad2',14);
    rect(0,88,21,29,ink,3);
    for(const sign of [-1,1])for(let k=0;k<6;k++)rect(sign*(27+k*15.4),-46,15,10,'#e8a474',2);
  }else{
    for(const [x,z,w,d] of s.plan.lanes)rect(x,z,w,d,sand,1);
    for(const [x,z,rx,rz] of s.plan.water){
      g.fillStyle='#37afbc';g.beginPath();g.ellipse(x,z,rx,rz,0,0,Math.PI*2);g.fill();
      rect(x,z,11,11,'#ffe994',5.5);
    }
    for(const d of park.catalog[index]){
      rect(d.x,d.z,41,38,index===2?'#83d8ef':'#b1d793',4);
      rect(d.x,d.z,22,22,d.c,11);
      rect(d.x,d.z,13,13,'#fff0d0',6.5);
    }
    rect(0,s.d-6,24,6,accent,2);
  }
  g.restore();
  g.save();g.textAlign='center';g.textBaseline='middle';
  const fs=(big?Math.min(14,Math.max(10,11/scale)):10)*dpr;
  g.font='bold '+fs+'px "Microsoft YaHei", sans-serif';
  for(const it of stops(s)){
    const [x,y]=proj(it.x,it.z);
    if(x<0||x>W||y<0||y>H)continue;
    g.fillStyle=accent;
    g.beginPath();g.arc(x,y,4*dpr,0,Math.PI*2);g.fill();
    g.lineWidth=1.6*dpr;g.strokeStyle='white';g.stroke();
    const text=it.n.replace('部 · 教学楼','部').replace('田径场 · 校园跑','田径场').replace(/^进入/,'').replace('乘直达地铁回城','返程地铁').replace('查看三园导览','导览').replace('回三园广场','三园广场');
    const tw=g.measureText(text).width;
    let w=tw+12*dpr,h=fs+9*dpr;
    const y0=y-h-5*dpr,x0=x-w/2;
    if((big||scale<.83)&&!hits.some(r=>r.x0<x0+w&&x0<r.x1&&r.y0<y&&y0<r.y1)){
      g.fillStyle='#fffdf6';g.strokeStyle=accent;
      g.beginPath();g.roundRect(x0,y0,w,h,h/2);g.fill();g.stroke();
      g.fillStyle=ink;g.fillText(text,x,y0+h*.54);
      hits.push({it,x0,x1:x0+w,y0,y1:y+5*dpr});
    }else hits.push({it,x0:x-4*dpr,x1:x+4*dpr,y0:y-4*dpr,y1:y+4*dpr});
  }
  g.restore();return hits;
}

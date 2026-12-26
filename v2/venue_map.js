import {outline,gates,tracks} from './school.js?v=1012';
import {courts} from './school_campus.js?v=1012';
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
    go:()=>site.goto(a.u??a.x-site.X,a.v??a.z-site.Z,a.yaw??(a.z-site.Z>site.d-13?0:Math.PI))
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
  function line(points,width,col,area=false){
    g.beginPath();for(const [x,z] of points)g.lineTo(x,z);
    if(area){g.closePath();g.fillStyle=area;g.fill();}
    g.lineWidth=width;g.strokeStyle=col;g.lineCap='round';g.lineJoin='round';g.stroke();
  }
  if(!school){
    rect(0,0,s.w*2+6,s.d*2+6,'#fff8da',8);
    rect(0,0,s.w*2,s.d*2,'#b9e3ae',7);
  }
  if(school){
    line([[51,-141],[20,-120],[-91,-59],[-221,-6],[-274,28],[-313,71],[-334,128]],13,'#e2e3ce');
    line(outline,3.2,'#fff8da','#b6dc99');
    for(const {w,points,roof} of s.paths)line(points,w,roof?'#b88053':sand);
    for(const {x,z,a,w,d} of s.mapBuildings){
      g.save();g.translate(x,z);g.rotate(-a);
      rect(0,3,w,d,'#c27a5d',2);rect(0,0,w,d,'#f3a371',2);
      rect(0,-1,w-1,1.7,'#ffdbad');rect(0,d/2,4,4,accent);
      g.restore();
    }
    for(const {x,z,a,half,r,lanes} of tracks){
      g.save();g.translate(x,z);g.rotate(-a);
      for(const [radius,c] of [[r+lanes*1.15,'#d26448'],[r,'#f6ffd9'],[r-1,'#73b97c']])
        rect(0,0,2*half+radius*2,radius*2,c,radius);
      rect(0,0,1.4,r*2,'#fff9de');g.restore();
    }
    for(const [x,z,a] of courts){
      g.save();g.translate(x,z);g.rotate(-a);
      rect(0,0,25,14,'#fcfff4');rect(0,0,24,13,'#639bb1');rect(0,0,1,12,'#fff');
      g.restore();
    }
    for(const {x,z,a} of gates){
      g.save();g.translate(x,z);g.rotate(-a);rect(0,0,17,6,accent,1);g.restore();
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
    for(const [x,z,rx,rz] of s.plan.water){
      g.fillStyle='#37afbc';g.beginPath();g.ellipse(x,z,rx,rz,0,0,Math.PI*2);g.fill();
    }
    for(const {points,w} of s.plan.lanes)line(points,w,sand);
    for(const d of park.catalog[index]){
      g.save();g.translate(d.x,d.z);g.rotate(-d.a);g.scale(d.s,d.s);
      if(d.k==='stage'||d.k==='fly'){
        rect(0,-2,29,25,d.c,3);rect(0,-2,22,17,'#ffe7b8',2);
      }else{
        rect(0,0,32,32,d.c,16);rect(0,0,19,19,index===2?'#74d9de':'#ffe7bd',9.5);
      }
      rect(0,17,10,3.4,accent,1);g.restore();
    }
    for(const side of [-1,1])rect(side*34,s.d-10,42,10,'#e8a268',2);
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

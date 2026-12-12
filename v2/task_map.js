// 地图与任务规则分开：两张地图共用标记数据、命中框和图标；不为每个任务建DOM或贴图。
const symbols = {food:'poi_food',shop:'poi_shop',hotel:'poi_hotel',sight:'poi_scenic',edu:'poi_school',med:'poi_hospital',bank:'poi_bank',trans:'poi_transit',gov:'poi_gov',fuel:'poi_fuel',charge:'poi_charge',door:'ent_door',ferry:'ent_boat',cable:'ent_cable'};
const images=new Map();
// 图集按可见类别取图。首次解码前保留原有符号和点击范围。
export function mapArt(g,key,x,y,r){
 if(!Object.hasOwn(symbols,key))return false;
 let pic=images.get(key);
 if(!pic){pic=new Image();pic.src='../assets/ui/map/'+symbols[key]+'.png';images.set(key,pic)}
 if(!pic.naturalWidth)return false;
 g.drawImage(pic,x-r,y-r,2*r,2*r);return true
}
export const TASK_STYLES={money:{color:'#bb6a21',label:'金钱'},item:{color:'#287b68',label:'道具'},clue:{color:'#7551a1',label:'线索'}};
export function mapTasks(ctx){return [...(ctx.taskpoints?.mapEntries?.()||[]),...(ctx.daily?.mapEntries?.()||[])];}
export function taskGlyph(g,kind,x,y,r){
  g.save();g.translate(x,y);g.strokeStyle='#fff';g.fillStyle='#fff';g.lineWidth=Math.max(1.5,r*.16);g.lineJoin='round';
  if(kind==='clue'){g.beginPath();g.arc(-r*.12,-r*.12,r*.36,0,7);g.stroke();g.beginPath();g.moveTo(r*.14,r*.14);g.lineTo(r*.52,r*.52);g.stroke();}
  else if(kind==='item'){g.strokeRect(-r*.5,-r*.24,r,r*.76);g.strokeRect(-r*.58,-r*.42,r*1.16,r*.22);g.beginPath();g.moveTo(0,-r*.65);g.lineTo(0,r*.52);g.moveTo(-r*.35,-r*.65);g.quadraticCurveTo(-r*.7,-r*1.05,0,-r*.45);g.quadraticCurveTo(r*.7,-r*1.05,r*.35,-r*.65);g.stroke();}
  else {g.font=`900 ${r*1.5}px Arial,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('¥',0,r*.08);}
  g.restore();
}
export function drawTaskMarks(g,view,entries){
  const {proj,dpr,w,h}=view,hits=[],occupied=[];const r=10*dpr;
  for(const entry of entries){
    const [ax,ay]=proj(entry.x,entry.z);if(ax<-r||ay<-r||ax>w+r||ay>h+r)continue;
    let x=ax,y=ay;if(view.me&&Math.hypot(x-view.me[0],y-view.me[1])<r*2.6)x+=r*2.8;for(let n=0;n<20&&occupied.some(p=>Math.hypot(x-p[0],y-p[1])<r*2.2);n++){const a=n*2.4,d=r*(2.4+Math.floor(n/6));x=ax+Math.cos(a)*d;y=ay+Math.sin(a)*d;}
    occupied.push([x,y]);g.save();g.strokeStyle='#fff8ec';g.lineWidth=2*dpr;
    if(Math.hypot(x-ax,y-ay)>1){g.beginPath();g.moveTo(ax,ay);g.lineTo(x,y);g.stroke();}
    g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=(TASK_STYLES[entry.kind]||TASK_STYLES.money).color;g.fill();g.stroke();taskGlyph(g,entry.kind,x,y,r);g.restore();
    hits.push({x0:x-r,y0:y-r,x1:x+r,y1:y+r,it:{...entry,cat:'task'}});
  }
  return hits;
}

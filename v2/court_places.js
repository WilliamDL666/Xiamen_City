// 场地坐标来自 data/field_lines.json（© OpenStreetMap contributors，ODbL）。
// 按类型和二维中心匹配原始边界。地名含「片区」只描述位置，不假定经营者或现实开放时段。
export const sportsNames=['篮球','足球','羽毛球'];
export const sportsColors=['#d45527','#177960','#2869b0'];
const types=['basketball','soccer','badminton'];
export const neighborhood=[
 ['hubin-b',0,'湖滨南路篮球场',-1075.67,-2868.41,'白鹭洲 十一中'],
 ['qianpu-b',0,'石村篮球场',7537.25,-3977.32,'前埔 侨福城'],
 ['college-b',0,'城职院北区篮球场',7134.98,-2330.46,'厦门城市职业学院 前埔'],
 ['huli-b',0,'湖里三中篮球场',2666.42,-7920.16,'厦门市第三中学 湖里区'],
 ['island-f',1,'鼓浪屿人民体育场',-2516.31,-149.74,'马约翰 足球场'],
 ['college-f',1,'城职院北区足球场',7199.49,-2283.16,'厦门城市职业学院 前埔'],
 ['huli-f',1,'湖里三中足球场',2737.66,-7908.78,'厦门市第三中学 湖里区'],
 ['yunding-s',2,'东芳山庄羽毛球场',5803.96,-3377.89,'云顶 东芳山庄 莲前',1,2],
 ['parkW-s',2,'软件园二期羽毛球场 · 西区',9000.65,-4672.55,'厦门软件园 观音山 西区',3,3],
 ['parkN-s',2,'软件园二期羽毛球场 · 北区',9019.90,-4710.59,'厦门软件园 观音山 北区',2,3],
 ['parkE-s',2,'软件园二期羽毛球场 · 东区',9052.69,-4698.26,'厦门软件园 观音山 东区',2,2],
 ['hubin-s',2,'湖滨南路羽毛球场',-1011.54,-2825.19,'白鹭洲 十一中'],
 ['xiagang-s',2,'厦港羽毛球场',-757.21,-231.61,'思明小学 青少年宫'],
 ['qianpu-s',2,'石村羽毛球场',7536.38,-3994.51,'前埔 侨福城'],
 ['college-s',2,'城职院南区羽毛球场',6817.83,-2109.74,'厦门城市职业学院 前埔'],
 ['expo-s',2,'会展南羽毛球场',8622.30,-2416,'会展中心 会展南小学'],
 ['xiangshan-s',2,'香山片区羽毛球场',9185.59,-4101.34,'双十中学思明分校 会展北']
];

export function resolveFields(fields){
 const byKey=new Map(fields.map(f=>[f.slice(0,3).join('/'),f]));
 const rows=[];
 for(const [id,kind,n,x,z,tags,lanes,across] of neighborhood){
   const f=byKey.get([types[kind],x,z].join('/'));
   if(!f)continue;
   const [,,,angle,length,width]=f;
   const practice=kind===2&&!lanes;
   rows.push({id,kind,n:practice?n.replace('羽毛球场','羽球练习场'):n,tags,cx:x,cz:z,ax:Math.cos(angle),az:Math.sin(angle),length,width,practice,lanes,across});
 }
 return rows;
}
// 在地块生成树木和障碍物之前留出边线缓冲。
export function protectCourts(ctx,rows){
 const prev=ctx.noTree;
 ctx.noTree=(x,z,r=0)=>{
   for(const a of rows){
     const dx=x-a.cx,dz=z-a.cz;
     if(Math.abs(dx)>74||Math.abs(dz)>74)continue;
     if(Math.abs(dx*a.ax+dz*a.az)<a.length/2+2+r && Math.abs(dx*a.az-dz*a.ax)<a.width/2+1.5+r)return true;
   }
   return !!prev?.(x,z,r);
 };
}
const at=(a,u)=>({x:a.cx+a.ax*u,z:a.cz+a.az*u});
export function basketEnds(a){
 return [1,-1].map((side,index)=>({
   ...at(a,-12.425*side),id:a.id+(index?'-far':''),n:a.n,y:a.y+3.05,kind:0,
   yaw:Math.atan2(a.ax*side,a.az*side),ft:at(a,-8.2*side),tp:at(a,-5.675*side)
 }));
}
// 地图给出的是整组场地的外轮廓。每块分场保留独立的网和开赛范围。
export function splitShuttles(a){
 if(!a.lanes)return [a];
 const L=a.length/a.lanes,W=a.width/a.across;
 const courts=[];
 for(let j=0;j<a.lanes;j++)for(let i=0;i<a.across;i++){
   const u=L*(j-(a.lanes-1)/2),v=W*(i-(a.across-1)/2);
   courts.push({...a,cx:a.cx+u*a.ax+v*a.az,cz:a.cz+u*a.az-v*a.ax,length:L,width:W,
     number:courts.length+1,count:a.lanes*a.across,outer:i===a.across-1});
 }
 return courts;
}
export function communityPlace(a){
 const yaw=Math.atan2(a.ax,a.az);
 if(a.kind===1)return {...a,x:a.cx,z:a.cz,yaw};
 if(a.kind===0){
   const [h,opposite]=basketEnds(a);
   return {...a,...h.tp,yaw:h.yaw+Math.PI,h,opposite};
 }
 const h={id:a.id,n:a.n+(a.number?' · '+a.number+' 号':'') ,kind:2,x:a.cx,z:a.cz,y:a.y+3.05,shuttleMenu:true,netCenter:true,yaw};
 return {...a,...at(a,4.8),h,yaw:yaw+Math.PI};
}
export function stadiumPlaces(S){
 const first=[];
 for(const [id,n,tags] of [['tyzx_out1a','市体育中心室外篮球场','厦门市体育中心 体育路'],['xmu_yw_0s','厦大演武篮球场','厦门大学 思明校区']]){
   const h=S?.hoops?.find(a=>a.id===id);if(!h)continue;
   first.push({kind:0,id,n,tags,h:{...h,n,kind:0},...h.tp,y:h.y-3.05,yaw:h.yaw+Math.PI});
 }
 for(const [id,n] of [['tyzx','市体育中心足球场'],['xsc','厦大上弦场'],['xmu_yw','厦大演武足球场']]){
   const t=S?.tracks?.find(a=>a.id===id);if(!t)continue;
   // 上弦场的草坪相对于田径跑道偏西 4 米。两座校园球场是 100 × 64 米。
   const {x,z}=at(t,id==='xsc'?-4:0),campus=id!=='tyzx';
   first.push({...t,id,kind:1,n,x,z,cx:x,cz:z,yaw:Math.atan2(t.ax,t.az),tags:campus?'厦门大学 思明校区 足球场':'厦门市体育中心 体育路',length:campus?100:105,width:campus?64:68});
 }
 return first;
}
export const playHint=a=>a.practice?'运动场加设球网 · 羽毛球练习与对战':['三分、扣篮、单挑或 3 对 3','中圈开赛 · 11 对 11','单打、双打或多球训练'][a.kind];
export function inShuttle(a,P){
 if(a.kind!==2||Math.abs(a.y-P.y)>1.45)return false;
 const x=P.x-a.cx,z=P.z-a.cz;
 return Math.abs(x*a.ax+z*a.az)<=7.4&&Math.abs(x*a.az-z*a.ax)<=3.94;
}
export function courtMatch(a,q){
 const compact=s=>s.replace(/[\s·／/]/g,'').replace(/厦门大学/g,'厦大').replace(/羽球/g,'羽毛球').replace(/足球赛/g,'足球').replace(/篮球赛/g,'篮球');
 const v=compact(q);if(a.practice&&compact(a.n.replace('羽球练习场','羽毛球场')).includes(v)&&v)return true;
 return !!v&&(compact(a.n+' '+a.tags).includes(v)||[sportsNames[a.kind],sportsNames[a.kind]+'场','球场','运动场','体育场','运动'].includes(v));
}

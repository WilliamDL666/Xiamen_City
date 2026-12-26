import {fitout} from './arcade_kit.js?v=1012';
import {offset} from './shift_sites.js?v=1012';

// 摊位坐标以打卡点为原点，正 z 朝通道。实体和招牌分别合批。
const ivory='#fff0cd',gold='#e6ac53',ink='#26394a',oak='#ba734a',ash='#765049',steel='#a2bdc7',teal='#1b7e79',red='#d95440';
const colors={milktea:['#199486','#ca6746','#326c95','#c27185'],cook:['#a73730','#147771','#c45d31'],waiter:['#703448','#255e7a','#15766d'],stall:['#b33332','#1b566d'],brew:['#51847a','#704b3a'],live:['#8b3e3a','#405c91'],care:['#498453','#359898'],lens:['#246c9d','#953934','#298474'],ground:['#164a84'],bell:['#702b34'],sail:['#265b8a'],catch:['#206586'],stock:['#29668c'],courier:['#296da6','#287f72'],haul:['#b85a2c'],tour:['#237865','#c0572e','#554b95','#246ba8']};
export function colorFor(j){
 const a=colors[j.role]||[teal];return a[(j.style||0)%a.length];
}
export function crate(q,x,y,z,w=.4,d=.35,h=.32,tint='#cf9459'){
 q.box(x,y,z,w,h,d,tint);
 q.box(x,y+h,z,w*.23,.005,d,ivory);
 q.box(x,y,z+d/2+.002,w*.23,h,.006,'#edb06e');
 q.box(x+w*.22,y+h*.42,z+d/2+.004,w*.25,h*.36,.006,'#fffaf1');
 for(let i=0;i<6;i++)q.box(x+w*(.134+.032*i),y+h*.48,z+d/2+.009,w*(i%3?.014:.022),h*.17,.006,ink);
}
export function caseBag(q,x,y,z,w=.47,h=.56,c=red){
 const {box:b,tube:t,beam:l}=q;
 for(const d of [-1,1]){
  for(const e of [-1,1])l(x+w*.36*d,y+.05,z+.095*e,x+w*.36*d,y+.05,z+.095*e+.04,.048,ink,9);
  t(x+d*.095,y+h+.07,z,.011,.19,steel);
 }
 b(x,y+.08,z,w,h,.28,c);
 for(let i=-2;i<=2;i++)b(x+w*i*.15,y+.12,z+.14,.016,h-.08,.013,i%2?gold:c);
 b(x,y+.08,z,w+.014,h,.014,gold);b(x,y+h+.25,z,.22,.026,.042,ink);
 b(x+w*.18,y+h-.035,z+.157,.102,.07,.014,ivory,.13);
}
function cart(q,x,z,hotel){
 const {box:b,tube:t,beam:l}=q;
 const trim=hotel?gold:steel;
 for(const d of [-1,1])for(const e of [-1,1]){
  l(x+.48*d,.085,z+.22*e,x+.48*d,.085,z+.22*e+.06,.08,ink,12);
  t(x+.51*d,.18,z+.248*e,.024,hotel?1.18:.76,trim);
 }
 b(x,.157,z,1.14,.06,.64,trim);b(x,.218,z,1.04,.02,.57,hotel?'#9a2131':teal);
 if(hotel){
  for(const e of [-1,1])for(let i=0;i<14;i++){
   const a=i*Math.PI/14,d=(i+1)*Math.PI/14;
   l(x+.51*Math.cos(a),1.36+.38*Math.sin(a),z+e*.248,x+.51*Math.cos(d),1.36+.38*Math.sin(d),z+e*.248,.024,gold);
  }
  l(x,1.74,z-.25,x,1.74,z+.25,.024,gold);q.oval(x,1.81,z,.072,.09,.072,gold);
  caseBag(q,x-.23,.24,z,.46,.79,'#873742');caseBag(q,x+.22,.24,z,.34,.51,'#bb6336');
 }else{
  for(let i=0;i<5;i++)for(const d of [-1,1])b(x,.36+.14*i,z+.25*d,1.04,.021,.02,steel);
  for(let i=-5;i<=5;i++)for(const d of [-1,1])b(x+.094*i,.24,z+.25*d,.015,.68,.013,steel);
  b(x,.918,z+.25,1.09,.053,.048,teal);
  for(let i=-1;i<=1;i++){crate(q,x+.31*i,.24,z,.29,.38,.31);for(let k=-1;k<=1;k++)
   q.oval(x+.32*i+.038*k,.6+.07*(i+1),z+.083*k,.085,.115,.086,[red,'#82b644',gold][i+1],9);}
 }
}
function canopy(q,name,col,win,role){
 const {box:b,tube:t,sign,oval:o,beam:l}=q;
 if(win){
  b(0,.01,-1.15,3.16,.13,1.34,ash);b(0,.13,-1.72,3,1.97,.08,col);
  for(let i=-13;i<=13;i++)b(i*.107,.16,-1.66,.079,1.88,.038,i%3?'#dfab76':'#cb9058');
  for(const side of [-1,1]){b(side*1.48,.08,-1.06,.087,2.11,1.26,col);
   if(side===1)for(let i=0;i<3;i++)b(0,1.05+.33*i,-1.52,2.98,.042,.23,ash);
  }
  const bottles=role==='brew'?['#644238','#bd8353','#f9df95']:['#aa3522','#78a653','#edaf35','#247c85'];
  for(let i=-6;i<=6;i++)for(let k=0;k<2;k++){
   const x=i*.202,h=1.09+k*.33,c=bottles[(i+6+k)%bottles.length];
   t(x,h,-1.47,.062,.19,c);t(x,h+.06,-1.47,.064,.07,ivory);t(x,h+.19,-1.47,.045,.049,gold);
  }
 }
 for(const s of [-1,1]){
  b(s*1.46,0,-.52,.065,2.49,.065,ash);
  b(s*1.46,0,-1.64,.065,2.49,.065,ash);
  l(1.46*s,1.77,-.52,1.46*s,2.39,.12,.027,gold);
 }
 b(0,2.3,-.97,3.32,.124,1.98,col);
 for(let k=-7;k<=7;k++){
  const c=role==='brew'?k%5===0?gold:col:role==='cook'||role==='waiter'?k%3?col:ash:role==='haul'||role==='courier'?k%7?ink:gold:k%2?ivory:col;
  b(k*.22,2.388,-.91,.219,.068,1.88,c);b(k*.22,2.182,.023,.219,.237,.046,c);
  o(k*.22,2.172,.024,.108,.074,.024,c,8);
  if(k%3===0){t(k*.22,2.017,-.12,.014,.31,ash);o(k*.22,2.044,-.12,.068,.093,.068,'#ffe497',10);}
 }
 b(0,2.4,-.38,2.91,.57,.11,ash);b(0,2.44,-.309,2.81,.49,.038,gold);
 sign(0,2.467,-.284,2.741,.431,name,col);
 b(0,.06,-.87,2.94,.814,.65,col);b(0,.868,-.86,3.06,.103,.79,'#ffddb1');
 b(0,.14,-.533,2.94,.047,.02,gold);b(0,.776,-.533,2.94,.043,.024,gold);
 for(const s of [-1,1])for(let i=0;i<6;i++)b(s*(.87+i*.099),.19,-.531,.041,.58,.019,oak);
 sign(0,.325,-.514,1.58,.32,'鹭 岛  ·  '+({brew:'手冲',waiter:'出餐',cook:'沙茶面',milktea:'鲜萃',stall:'炭火',catch:'鲜鱼',courier:'寄递',haul:'货运'}[role]||'生活'),col,ivory);
 b(1.11,.973,-.79,.32,.055,.27,ink);b(1.11,1,-.8,.053,.21,.063,steel);b(1.11,1.106,-.78,.36,.226,.043,ink);
 sign(1.11,1.135,-.751,.32,.16,'收银',teal);
 q.plant(-1.52,.01,-.22,.58);
}
// 食品车的后柜、手写水牌和备料台，寄件点独立的台秤、包材架和待发笼车。
function gear(q,r,col){
 const {box:b,tube:t,oval:o,sign,beam:l}=q;
 const freight=r==='courier'||r==='haul';
 // 窄木台材质过渡，给草地与滩面的活动摊留出清楚的边界
 for(let k=-10;k<=10;k++)b(k*.175,-.05,-.84,.173,.066,2.16,freight?'#7e8993':k%3?'#ab7048':'#b98159');
 if(freight){
  b(-.975,.973,-.81,.674,.1,.52,steel);
  b(-.975,1.07,-.81,.624,.045,.49,ink);
  b(-.975,1.115,-.81,.605,.019,.482,'#dbdedb');crate(q,-.975,1.134,-.81,.37,.33,.26);
  sign(-.96,.999,-.544,.51,.072,'2.48 kg','#152a34','#81efbb');
  b(.619,.976,-.8,.38,.18,.334,ink);b(.619,1.157,-.79,.347,.056,.286,steel);
  b(.619,1.159,-.643,.205,.03,.024,ivory);b(.619,1.075,-.614,.203,.107,.013,ivory);
  for(let k=0;k<12;k++)b(.542+k*.013,1.12,-.604,.004*(k%2+1),.044,.003,ink);
  for(let i=0;i<4;i++){
   const x=-1.2+i*.799;
   sign(x,1.879,-1.212,.696,.145,(r==='haul'?['家居','生鲜','纸品','易碎']:['思明','湖里','集美','同安'])[i],ink,ivory);
  }
  return;
 }
 if(r==='stall'||r==='catch'){
  for(let d of [-1,1]){
   l(d*1.22,1.95,-.319,d*1.22,2.41,-.319,.017,ash);
   o(d*1.22,1.804,-.319,.151,.216,.151,r==='stall'?'#ff6844':'#daf8ff',14);
   for(let k=-2;k<=2;k++)t(d*1.22,1.801+.073*k,-.319,.155-.012*k*k,.012,ivory,16);
   for(let k of [1.568,2.007])t(d*1.22,k,-.319,.089,.038,gold);
  }
  if(r==='catch'){
   t(-1.204,.98,-.89,.184,.35,'#3c7da4',18);
   t(-1.204,1.328,-.89,.192,.023,steel,18);
   t(-1.204,1.352,-.89,.169,.009,'#83e7f2',18);
   for(let k=0;k<7;k++)o(-1+k*.259,1.116,-.614,.066,.043,.08,'#cfeeed');
  }else{
   b(-.06,1.658,-1.41,1.94,.317,.07,ash);
   sign(-.06,1.68,-1.363,1.89,.267,'盐烤大虾   ·   鲜鱿鱼   ·   烤玉米','#6d211f',ivory);
   for(let i=-3;i<=3;i++)l(-1.196+.018*i,1.078,-.79,-1.19+.024*i,1.438,-.79,.0085,oak);
   t(-1.2,.97,-.8,.109,.254,ash);
  }
  return;
 }
 const cafe=r==='brew',tea=r==='milktea';
 const foods=tea?['茉莉鲜茶','珍珠奶茶','杨枝甘露']:cafe?['海盐拿铁','桂花澳白','冷萃特调']:r==='cook'?['经典沙茶','海鲜面','面线糊']:['今日鲜汤','招牌小食','手工面'];
 b(.46,1.434,-1.267,1.67,.593,.065,ash);
 b(.46,1.459,-1.22,1.62,.542,.02,'#173f40');
 for(let i=0;i<3;i++){
  sign(.391,1.493+.157*(2-i),-1.191,1.29,.137,foods[i],'#173f40',i?'#feecd0':'#ffc87a');
  o(1.08,1.562+.157*(2-i),-1.181,.025,.024,.019,gold,8);
 }
 if(cafe||tea){
  for(const s of [-1,1]){t(-.98+.12*s,1.52,-.906,.075,.195,cafe?'#67402c':'#b6d671',14);t(-.98+.12*s,1.71,-.906,.084,.028,ink,14);}
  for(let i=0;i<6;i++)t(.858,.971+i*.025,-.78,.071,.132,ivory,14);
  t(.86,1.226,-.78,.075,.017,col);
  for(let i=0;i<4;i++)l(.83+i*.017,1.23,-.781,.816+i*.025,1.441,-.78,.006,red);
 }else{
  for(let i=0;i<3;i++){
   t(.869,.978+i*.122,-.942,.174,.104,'#d2a36c',20);
   t(.869,1.063+i*.122,-.942,.181,.033,'#9d5c36',20);
  }
  t(.869,1.345,-.942,.178,.019,oak,20);
  l(.825,1.366,-.942,.915,1.366,-.942,.023,ash);
 }
}
function booth(q,j){
 const {box:b,tube:t,oval:o,beam:l,sign}=q,col=colorFor(j),r=j.role;
 if(r==='stock'||r==='bell'||r==='ground'){
  if(r==='ground'){
   b(0,0,-1.07,1.85,.86,.64,'#183c66');b(0,.84,-1.07,1.94,.09,.73,steel);
   b(-.48,.93,-1.09,.36,.28,.07,ink);b(-.48,1.224,-1.1,.036,.68,.036,steel);
   sign(-.48,1.83,-1.05,.87,.32,j.hub+' · 行李','#174882','#ffcf67');
   caseBag(q,.35,.93,-1.08,.43,.54,'#377990');sign(0,.265,-.741,1.52,.31,'地勤服务台','#174882');
  }else cart(q,0,-1.21,r==='bell');
  return;
 }
 if(['brew','milktea','waiter','cook','stall','catch','courier','haul'].includes(r)){
  canopy(q,j.shop,col,!['courier','haul','stall','catch'].includes(r),r);
  gear(q,r,col);
  if(r==='brew'||r==='milktea'){
   q.machine(-.97,.975,-.86);
   for(let i=0;i<5;i++){
    if(r==='brew'){if(i<2)q.latte(-.44+i*.28,.977,-.71);else q.pastry(-.44+i*.28,.977,-.71,i%2);}
    else q.tea(-.45+i*.266,.976,-.694,i);
   }
   for(let k=0;k<4;k++){let x=-.41+.35*k;t(x,.973,-1.04,.09,.23,['#6e4531','#d6a22d','#578955','#fcdf90'][k]);t(x,1.197,-1.04,.099,.03,steel);}
  }else if(r==='cook'||r==='waiter'){
   t(-1,.97,-.87,.243,.27,steel,20);t(-1,1.236,-.87,.23,.014,'#aa5424',20);
   for(let i=-1;i<=1;i++){let x=.115+.435*i;q.noodles(x,.975,-.785,i===1);l(x+.05,1.05,-.8,x+.19,1.34,-.87,.009,oak);}
  }else if(r==='stall'){
   b(-.26,.98,-.87,1.66,.133,.63,ink);
   for(let i=0;i<16;i++){b(-1+.1*i,1.1,-.86,.074,.02,.54,i%3?'#d64a20':'#fdae39');b(-1+.1*i,1.13,-.86,.012,.017,.64,steel);}
   for(let i=0;i<3;i++)q.skewers(-.78+.51*i,1.147,-.84);
   for(let i=-1;i<=1;i++){t(.741,.98,-.85+i*.172,.068,.166,[red,gold,teal][i+1]);t(.741,1.146,-.85+i*.172,.044,.06,ink);}
  }else if(r==='catch'){
   b(-.15,.97,-.91,2.04,.11,.52,steel);
   for(let i=0;i<4;i++){let x=-.89+i*.47;o(x,1.148,-.83,.084,.079,.213,i%2?'#6698a7':'#f4ac86');o(x,1.175,-.686,.065,.045,.033,ivory);o(x,1.192,-.653,.018,.018,.012,ink);b(x,1.12,-1.065,.16,.047,.084,teal);}
   for(let s of [-1,1])l(s*1.31,.68,-1.26,s*1.6,2.84,-1.19,.023,ink);
  }else{
   for(let i=-1;i<=0;i++)crate(q,i*.406+.105,.973,-.872,.37,.352,.24+((i+4)%3)*.084);
   for(let s of [-1,1]){b(.79*s,.37,-1.64,1.34,1.74,.126,teal);for(let i=-1;i<=1;i++)for(let k=0;k<3;k++)crate(q,s*.79+.415*i,1.05+k*.34,-1.43,.393,.32,.31,['#c47642','#cc965c','#c9b48c'][(k+i+1)%3]);}
  }
  return;
 }
 if(r==='live'){
  b(0,0,-1.055,3.28,.12,1.52,ash);for(let i=-7;i<=7;i++)b(i*.215,.122,-1.04,.207,.025,1.48,oak);
  for(const d of [-1,1]){
   b(d*1.23,.14,-.92,.47,.86,.49,ink);
   for(const y of [.395,.8]){l(d*1.23,y,-.7,d*1.23,y,-.652,.171,ash,14);l(d*1.23,y,-.65,d*1.23,y,-.64,.121,'#191e30',16);l(d*1.23,y,-.633,d*1.23,y,-.62,.045,gold,10);}
   t(d*1.49,.15,-1.62,.035,2.07,ink);
  }
  for(let i=-8;i<=8;i++){let u=i*.18,y=1.841+.005*i*i;l(u,y,-1.62,u+.18,1.841+.005*(i+1)**2,-1.62,.011,ink);o(u,y-.07,-1.62,.047,.081,.047,i%2?'#ffc457':'#fff8b5');}
  o(-.56,.47,-.862,.242,.28,.099,'#b7642a');o(-.56,.711,-.862,.18,.181,.082,'#d48339');l(-.56,.607,-.807,-.56,.607,-.753,.08,ink,16);
  b(-.56,.744,-.861,.077,.66,.071,ash);b(-.56,1.381,-.86,.12,.174,.077,oak);
  for(let i=-2;i<=2;i++)l(-.56+i*.009,.408,-.751,-.56+i*.009,1.47,-.814,.0026,ivory,4);
  t(.23,.15,-.82,.188,.05,ink);t(.23,.18,-.82,.023,1.16,steel);l(.23,1.35,-.86,.145,1.51,-.65,.046,ink);o(.145,1.51,-.65,.063,.071,.063,steel,9);
  sign(0,1.21,-1.604,1.94,.391,j.shop,col);return;
 }
 b(0,.018,-1.205,2.17,.864,.65,col);
 b(0,.862,-1.205,2.29,.074,.73,oak);
 for(const i of [-1,1]){t(i*.96,0,-1.46,.032,2.13,gold);b(i*.96,.196,-.879,.05,.612,.015,gold);}
 sign(0,1.772,-1.435,2.16,.392,j.shop,col);
 q.plant(.74,.946,-1.19,.47);
 if(r==='lens'){
  for(const i of [-1,0,1])l(-.36,1.41,-1.154,-.36+.32*i,.944,-1.128+(i?.205:-.217),.022,ink);
  b(-.36,1.406,-1.13,.39,.243,.17,ink);b(-.36,1.619,-1.13,.17,.118,.12,steel);
  for(let i=0;i<4;i++)l(-.36,1.532,-1.05+.065*i,-.36,1.532,-.985+.065*i,[.108,.095,.113,.082][i],[steel,ink,'#424e54','#236385'][i],16);
  sign(0,.277,-.871,1.72,.304,'海岸 · 旅拍预约',col);
 }else if(r==='care'){
  q.bowl(-.53,.937,-1.19,.17,'#935335');for(let i=0;i<8;i++)o(-.53+.09*Math.sin(i),1.047,-1.19+.09*Math.cos(i),.033,.034,.032,gold);
  for(let i=-1;i<=1;i++){t(.08+i*.18,.939,-1.154,.072,.209,i?gold:red);t(.08+i*.18,1.148,-1.15,.046,.062,ivory);}
  sign(0,.277,-.871,1.72,.304,'寄养 · 散步 · 洗护',col);
 }else{
  for(let i=-3;i<=2;i++){b(i*.19-.11,.943,-1.21,.156,.229,.093,i%2?gold:ivory);b(i*.19-.11,1.083,-1.159,.132,.068,.01,i%2?teal:red);}
  t(-.93,.947,-1.15,.011,.73,steel);b(-.732,1.44,-1.15,.39,.21,.014,red);
  sign(0,.277,-.871,1.72,.304,r==='tour'?'游 客 集 合 处':'游 艇 · 值 船 室',col);
 }
}

function makeTables(q,j,p){
 const tables=[],a=p.yaw,col=colorFor(j),obs=[];
 for(const s of [-2.51,2.51])for(let k=0;k<3;k++){
  const f=2.33+3.01*k,t=offset(p,s,f),seats=[];
  q.tube(s,.004,f,.336,.065,ink);q.tube(s,.062,f,.093,.67,steel);
  q.tube(s,.706,f,.626,.09,oak,20);q.tube(s,.79,f,.574,.022,ivory,20);
  q.tube(s-.29,.81,f,.045,.192,red);q.tube(s-.29,1,f,.026,.057,gold);
  for(const side of [-1,1]){
   const z=f+.941*side,u=offset(p,s,z);
   for(let n of [-1,1])for(let m of [-1,1])q.box(s+n*.172,.01,z+m*.158,.047,.404,.042,ash);
   q.box(s,.387,z,.469,.079,.461,col);q.box(s,.46,z+side*.197,.456,.393,.052,oak);
   seats.push({...u,y:p.y+.46,yaw:a+(side>0?Math.PI:0)});
  }
  obs.push([s,f,.71,1.141]);
  tables.push({...t,id:tables.length+1,y:p.y+.82,seats});
 }
 return {tables,pass:{...p,y:p.y+1.01},y:p.y,door:offset(p,0,9.19),obs};
}
export function disposeSet(root){
 root.removeFromParent();
 root.traverse(m=>{if(!m.isMesh)return;m.geometry.dispose();m.material.map?.dispose();m.material.dispose();});
}
export function makeShiftDistrict(c,all){
 const live=new Map(),counts={};
 for(const j of all)if(j.role){j.style=counts[j.role]||0;counts[j.role]=j.style+1;}
 function load(j){
  const p=j.st0,q=fitout(c.THREE,c.scene,'兼职 · '+j.shop);
  q.root.position.set(p.x,p.y,p.z);q.root.rotation.y=p.yaw;q.root.userData.metroKeep=true;
  booth(q,j);
  const info=j.role==='waiter'?makeTables(q,j,p):{};
  const small=['bell','stock','ground'].includes(j.role);
  const back=small?1.15:1.1;
  const obs=[[0,-back,small?(j.hub?1.07:.73):1.64,small?.46:.78],...(info.obs||[])];
  const root=q.flush();root.updateMatrixWorld(true);
  live.set(j.id,{p,root,obs,s:Math.sin(p.yaw),c:Math.cos(p.yaw),info});
 }
 c.blockers.push((x,z,y)=>{
  for(const a of live.values()){
   if(Math.abs(a.p.y-y)>1.47||Math.abs(x-a.p.x)>11||Math.abs(z-a.p.z)>11)continue;
   const dx=x-a.p.x,dz=z-a.p.z,u=dx*a.c-dz*a.s,v=dx*a.s+dz*a.c;
   if(a.obs.some(([s,t,w,h])=>Math.abs(u-s)<w&&Math.abs(v-t)<h))return true;
  }return false;
 });
 function update(cur){
  const P=c.__P;
  if(!P)return;
  for(const j of all)if(j.role){
   const p=j.st0,d=Math.hypot(p.x-P.x,p.z-P.z),a=live.get(j.id);
   const on=(!j.market||c.hypermarket?.active?.id===j.market)&&(!j.park||c.parks?.plaza.active)&&Math.abs(p.y-P.y)<(j.market?3:32);
   if(a&&(!on||d>124)&&cur!==j){disposeSet(a.root);live.delete(j.id);}
   else if(!a&&on&&d<90)load(j);
   else if(a&&!a.root.parent)c.scene.add(a.root);
  }
 }
 return {update,room:id=>live.get(id)?.info};
}

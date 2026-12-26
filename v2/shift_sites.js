// 各分店共用工种经验和当日班次。坐标指向员工站位，柜台在站位后方。
export const newRoles={
 stock:['商超理货员','分拣补货，帮客人找货，回收银台核对商品','项',8,5,11,'理货学徒 货架专员 生鲜能手 值班领班 卖场主管',1],
 bell:['酒店礼宾','核对房卡、接行李，送到客梯，再完成客人的送餐委托','项',9,5,10,'门童 行李员 礼宾员 大堂领班 金钥匙',2],
 lens:['旅行摄影师','用游戏相机给客人拍三张不同景别的照片，构图合格才交片','张',7,6,8,'跟拍助理 旅行摄影师 街拍达人 签约摄影师 首席摄影师',3],
 care:['宠物托管','带柴犬散步，沿途喂食、梳毛、清洁，再送回主人身边','项',6,4,9,'宠物助理 遛狗师 护理员 训练员 金牌托管师',4],
 catch:['渔获供货员','钓到两条鱼并卖出，卖鱼款即时到账，收竿再结供货补贴','尾',5,3,8,'新手钓客 矶钓手 老渔民 供货能手 渔获行家',5],
 ground:['机场地勤','按航班核对行李，处理易碎品与超重件，把行李送到对应柜台','项',8,5,10,'地勤实习生 值机员 行李专员 地服领班 值班经理',6],
 sail:['游艇船长','码头提供工作艇，依次穿过海面航标，减速后回港靠岸','标',12,6,13,'水手 舵手 领航员 大副 船长',7],
 brew:['咖啡师','读配方选咖啡豆，掌握萃取时机，按客人要求调配饮品','杯',6,5,9,'咖啡学徒 咖啡师 拉花能手 烘焙师 首席咖啡师',8],
 haul:['搬家师傅','装好家具，开厢式货车或皮卡送到收件地址，下车卸货交接','件',13,6,14,'搬运工 配送员 搬家师傅 车队组长 调度主管',9],
 live:['街头艺人','跟着节拍弹奏一段现场旋律，连击越长，观众给的小费越多','拍',5,1,7,'街头新人 吉他手 驻唱歌手 音乐人 人气主唱',10],
};
export const roleOf=j=>j.role||j.id;
export function offset(p,s,t){
 const a=p.yaw||0;
 return {x:p.x+Math.cos(a)*s+Math.sin(a)*t,z:p.z-Math.sin(a)*s+Math.cos(a)*t,y:p.y,yaw:a};
}
export function marketSpot(s){
 const [x,z]=s.world(-6,-7.15);
 return {x,z,y:s.level,yaw:s.yaw};
}
export function expandJobs(ctx,original){
 const jobs=original.slice();
 const add=(id,role,shop,where,start,end,at,props={})=>{
  const [x,z,yaw,y]=at,old=original.find(o=>o.id===role);
  let data=old;
  if(!old){
   const [title,ad,unit,base,per,st,ranks,art]=newRoles[role];
   data={mode:'field',title,ad,unit,base,per,st,ranks:ranks.split(' '),art};
  }
  const host={milktea:'调饮师',cook:'主厨',stall:'摊主',waiter:'领班',tour:'带队老师',courier:'站长',sail:'港务员',lens:'摄影总监',ground:'地勤主管',live:'演出经理',bell:'大堂经理',care:'托管店长',catch:'鱼行老板'}[role]||'值班经理';
  jobs.push({...data,id,role,shop,where,boss:{n:host,k:role},hours:[start*60,end*60],st0:{x,z,yaw,y},...props});
 };
 add('tea_sm','milktea','柚见茶社','SM 城市广场',10,22,[3175,-6694,3.142,2]);
 add('tea_china','milktea','红砖茉莉','中华城',9,22,[-1248.084,-1304.984,5.141,2]);
 add('tea_xmu','milktea','南风茶铺','厦大西门',8,21,[-163,348.5,3.142,2]);
 add('tea_zc','milktea','椰岛冰室','曾厝垵',12,24,[3074,1665,-2.7,2]);
 add('waiter_k','waiter','凯宾斯基花园餐吧','湖滨中路',7,21,[554,-3520,2.55,2.042]);
 add('waiter_sw','waiter','海风露台','海上世界',11,23,[-1978,-5153,3.142,2]);
 add('waiter_m','waiter','里巷小馆','万象城',10,22,[1550,-3657,3.142,2]);
 add('cook_lj','cook','鹭江早市面档','鹭江宾馆旁',6,15,[-2075,-1450,-0.9627,2]);
 add('cook_port','cook','渔港沙茶面','鹭江道',10,23,[-2240,-1641,3.142,2]);
 add('cook_ba','cook','老街沙茶面','第八市场',6,20,[-2006,-1895,3.142,2]);
 add('stall_ba','stall','八市烤鲜','第八市场',16,24,[-1993,-1865,1.95,2]);
 add('stall_beach','stall','落日炭火','白城沙滩',16,1,[957,1070,3.142,1.05]);
 add('courier_h','courier','湖里分拣站','虎屿北路',7,21,[-376,-7445,2.55,2]);
 add('courier_w','courier','鲜港驿站','五缘湾',8,22,[6728,-7721,3.142,2]);
 add('tour_g','tour','山谷讲解站','园林植物园',7,18,[-98.155,-1488.122,4.207,25.899],{title:'园林植物园导游',ad:'跟随本地路线讲解，照顾团员，回答沿途提问'});
 add('tour_x','tour','鹭岛研学社','厦门大学',8,19,[383,805,2.82,2],{title:'厦门大学导游',ad:'跟随本地路线讲解，照顾团员，回答沿途提问'});
 add('tour_t','tour','云海线向导站','山海步道',6,19,[-1743,-4538,3.142,2],{title:'山海步道导游',ad:'跟随本地路线讲解，照顾团员，回答沿途提问'});
 add('pet_p','care','湖畔爪印','白鹭洲公园',6,22,[-154,-3621,3.142,3.45]);
 add('pet_z','care','树下小爪','中山公园',7,21,[-604,-1777,4.712,5.602]);
 add('music_s','live','渔火乐社','沙坡尾',14,1,[-712,257,3.142,2]);
 add('music_z','live','骑楼不插电','中山路',10,24,[-1770,-1467,3.142,2]);
 add('coffee_s','brew','避风坞咖啡','沙坡尾',7,23,[-685.887,249.196,3.427,2.05]);
 add('coffee_w','brew','船舷咖啡','五缘湾',7,21,[6689,-7717,3.142,2]);
 add('photo_y','lens','跨海桥旅拍','演武观景台',6,22,[-555,905,1.6,1.65]);
 add('photo_h','lens','海湾留影','海上世界',9,23,[-2002.378,-5302.476,2.933,2]);
 add('photo_b','lens','海岸写真社','白城沙滩',6,19,[992,1077,3.142,1.624]);
 add('move_l','haul','悦邻搬家','莲坂',7,21,[2660,-3945,3.142,2]);
 add('move_h','haul','湖里搬家站','湖里',8,20,[-236,-7410,1.54,2]);
 add('skipper','sail','海湾游艇会','海上世界码头',8,20,[-2009,-5337,3.142,2]);
 add('fish_l','catch','鹭江鲜行','鹭江道',5,22,[-2238.378,-1627.476,2.933,2],{fish:'lujiang'});
 add('fish_s','catch','港畔鱼市','海上世界',5,22,[-1996,-5401,3.142,2],{fish:'seaworld'});
 add('fish_y','catch','白帆鱼铺','演武观景台',5,22,[-323.271,838.246,5.064,0.788],{fish:'yanwu'});
 add('tour_f','tour','三园迎宾团','方特广场',8,21,[2771,-6455,0,444.06],{park:true,title:'方特导游',ad:'带游客认识三园，讲解游玩特色，照顾掉队的团员'});
 // 商超在商场加载完成后校准入口，不能把 B1 的坐标放到街上。
 for(const [id,name,where] of [['huli','山姆会员商店','湖里'],['wuyuan','鲜港超市','五缘湾'],['lianban','悦邻大超市','莲坂'],['sm','沃尔玛','SM 一期 B1'],['mixc',"Ole' 精品超市",'万象城 1F']]){
  const store=ctx.hypermarket?.stores.find(t=>t.id===id);
  if(!store)continue;
  const p=marketSpot(store);
  add('stock_'+id,'stock',name,where,8,22,[p.x,p.z,p.yaw,p.y],{market:id});
 }
 for(const [id,name,where,x,z] of [['k','凯宾斯基','大堂',-4.2,14],['panji','磐基希尔顿','大堂',-5,-2],['westin','佰翔澜悦','大堂',-5,-2],['sheraton','喜来登','大堂',5,-2]]){
  const h=id==='k'?ctx.kempinski:ctx.kempinski?.inns?.byId(id);
  if(!h)continue;
  const [u,v]=h.world(x,z),[a,b]=h.world(x,z+1);
  add('bell_'+id,'bell',name,where,0,24,[u,v,Math.atan2(a-u,b-v),h.Y],{hotel:id});
 }
 for(const hub of ['T3','T4']){
  const ref=ctx.places?.airport?.checkin?.filter(s=>s.hub===hub)[4];
  if(!ref)continue;
  const p=offset(ref,-7,-1.8);
  add('air_'+hub,'ground','高崎机场 '+hub,'二层出发厅',0,24,[p.x,p.z,ref.yaw+Math.PI,ref.y],{hub});
 }
 return jobs;
}

// 夜班与高峰的补贴在打卡时锁定，避免下班时天气或钟点变化。
export function extraPay(j,minutes,rain){
 const h=minutes/60, r=roleOf(j);
 if(['haul','courier'].includes(r)&&rain>.15)return [8,'雨天配送'];
 if(['brew','milktea','ground'].includes(r)&&(h>=7&&h<10||h>=14&&h<16))return [5,'忙时补贴'];
 if(['cook','waiter','stock','bell'].includes(r)&&(h>=11&&h<14||h>=17&&h<20))return [6,'客流高峰'];
 if(['lens','tour','sail','catch','care'].includes(r)&&h>=16&&h<19)return [5,'落日专场'];
 if(h>=20||h<6)return [6,'夜班补贴'];
 return [0,''];
}

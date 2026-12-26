import {around,nearestSeat,seatAt} from './meal_seats.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';
// 盘子放在现有餐桌、瓷盘上方。试菜只更换陈列，入账由游戏本身的餐饮接口完成。
const dishes={
 kempinski:['筼筜湖畔 · 鲜菌汤锅','pot',68,46],
 conrad:['海峡暮光 · 焗龙虾','fish',88,54],
 panji:['琥珀书廊 · 黄油牛排','meat',78,48],
 westin:['云翼长廊 · 海鲜焖饭','rice',56,43],
 lujianghotel:['鹭江茶寮 · 闽南沙茶面','soup',32,32],
 sheraton:['花园茶点 · 黄金蒸笼','dimsum',38,35]
};
export function privateTable(ctx,h){
 const T=ctx.THREE,choices=[dishes[h.id],['手工鲜虾面','soup',26,28],['下午茶 · 海盐芝士蛋糕','cake',18,16]];
 const art=choices.map(([name])=>name.split(' · ').pop());
 let active=-1;
 const dishes3d=[];
 function display(i){
   for(const g of dishes3d)if(g)g.visible=false;
   active=i;
   if(i<0)return;
   if(!dishes3d[i]){
     const row=choices[i],items=new T.Group();
     items.name=h.title+' · '+row[0];h.root.add(items);
     for(let j=0;j<4;j++){
       const a=(j+.5)*Math.PI*.5,k=kitchen(T);
       k.order(j===0?row[1]:['','dimsum','fish','cake'][j],row[0]);
       const m=k.mesh(true);m.scale.setScalar(j===0?1.63:1.26);
       m.position.set(-9.8+Math.sin(a)*.71,1.009,-15.58+Math.cos(a)*.71);
       m.rotation.y=a;items.add(m);
     }
     dishes3d[i]=items;items.updateMatrixWorld(true);
   }
   dishes3d[i].visible=true;
 }
 const places=around(-9.8,-15.58,2.62,8,.636,.965,.813);
 const seating=()=>{
   const {x,z}=h.local(ctx.__P.x,ctx.__P.z);
   return seatAt(nearestSeat(places,x,z),h.world,h.Y,h.root.rotation.y)
 };
 const tea=()=>ctx.hotelClub.drinks(h.id,seating());
 function pick(){
   ctx.atlas.menu(h.title+' · 私宴茶室','选择主菜后可在桌边看摆盘，再按 F 确认用餐。价格为一人份。',[
     ...choices.map(([n,,p,st],i)=>[n+'　¥'+p,()=>{
       display(i);ctx.toast?.(n,'已摆盘 · 再按 F 决定是否用餐');
     },{n:art[i],note:'体力 +'+st+' · 试摆免费'}]),['客房茶饮与工坊',tea]
   ]);
 }
 function order(){
   if(active<0)return pick();
   const index=active,[n,,p,st]=choices[index];
   ctx.atlas.menu(n,'用餐 18 分钟，基础体力 +'+st+'。换菜或撤盘不收费用。',[
     ['用餐　¥'+p,()=>{
       if(active!==index||!h.inside(ctx.__P))return;
       const dish={n,p,st,mins:18,cd:20,where:h.hotel,id:'private_dining_'+(index?'side_'+index:h.id),kind:'food'};
       if(ctx.tablePlay){
          ctx.tablePlay.eat(dish,{seat:seating(),names:[art[index]],valid:()=>active===index&&h.inside(ctx.__P),after:()=>display(-1)});
       }else if(ctx.game.consume(dish).ok)display(-1);
     },{n:art[active],note:'最后一口结账'}],['换一道',pick],['撤盘',()=>display(-1)],['饮品',tea]
   ]);
 }
 return {get label(){return active<0?'私宴茶室 · 选菜与饮品':'私宴茶室 · 确认用餐或换菜'},f:order,reset:()=>display(-1)};
}

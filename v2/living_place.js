// 家中缩放、摆放的是商品预览使用的同一个模型。坐标按住宅保存，离家卸载，收回不删除库存。
import {productModel} from './goods_models.js?v=1012';
import {BY_ID} from './life_catalog.js?v=1012';
const sizes={lamp_floor:1.64,lamp_desk:.48,mattress:1.86,rug_round:1.52,mirror:1.13,fan:1.06,
 speaker:.42,monitor:.64,turntable:.42,quilt:.84,linen_set:.67,pillow:.59,slippers:.28,candle:.18,
 camera:.19,phonecase:.17,earbuds:.085,watch:.09,plant_succulent:.25,tablet:.26,mouse:.12,charger:.12,keyboard:.45,
 toothbrush:.22,toothpaste:.17,soap:.122,tissue:.235,wipes:.19,cream:.105,razor:.18,bodywash:.254,shampoo:.244,
 conditioner:.225,cleanser:.182,handsoap:.18,sunscreen:.15,handcream:.135,sponge:.128,detergent:.31,dishsoap:.232,
 kitchen_towel:.265,toiletpaper:.241,broom:1.25,mop:1.35,spray:.254,stain_remover:.225,glass_cleaner:.235};
const onFloor=new Set(['lamp_floor','mattress','rug_round','mirror','fan','slippers','basket','broom','mop']);
const surfaceUses=new Set(['wash','laundry','clean']);
const canPlace=o=>!!o&&(['tool','decor','sleep','music'].includes(o.use)||surfaceUses.has(o.use));
const lights={lamp_floor:[1.33,2.8],lamp_desk:[1.14,1.1],candle:[.94,.38]};
const strength=[0,.34,1,1.75];
export function installGoods(ctx,A){
 const T=ctx.THREE,S=A.S,P=ctx.__P,placed=S.placed??={},world=new Map();
 const illuminated=S.lights??={};
 let active,wait=0;
 function clear(id){
  const g=world.get(id);if(!g)return;
  g.removeFromParent();g.traverse(m=>{if(m.isMesh){m.geometry.dispose();for(const t of [m.material].flat()){t.map?.dispose();t.dispose()}}});
  world.delete(id);
 }
 function remove(id){clear(id);delete placed[id];delete S.gear[id];A.save()}
 function level(id){
   const n=illuminated[id];
   // 旧档的布尔开关仍按原亮度载入。
   return n===false?0:Number.isInteger(n)&&n>=0&&n<strength.length?n:2;
 }
 function lightLabel(id){
   if(!lights[id])return '';
   if(id==='candle')return level(id)?'熄灭':'点亮';
   return ['开微光','调至柔光','调至明亮','关灯'][level(id)];
 }
 function intensity(id){
   const g=world.get(id),lamp=g?.getObjectByName('roomLamp');
   if(!lamp)return;
   const scale=strength[level(id)];
   lamp.intensity=lights[id][1]*scale;
   lamp.visible=scale>0;
   g.traverse(m=>{
     if(!m.isMesh||!m.material?.emissive)return;
     if(m.userData.flame)m.visible=scale>0;
     if(m.userData.bulb)m.material.emissive.setHex(0xffcc75).multiplyScalar(scale);
     else if(m.userData.shade)m.material.emissive.setHex(0x693e16).multiplyScalar(scale);
   });
 }
 function vanity(g,id){
   // 釉面托盘，牙刷配带金色圈口的漱口杯。
   function accent(geo,y,color){
     const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.22}));
     m.position.y=y;m.receiveShadow=m.castShadow=true;g.add(m);return m;
   }
   const r=Math.max(.146,(sizes[id]||.39)*.59);
   accent(new T.CylinderGeometry(r,r*.96,.018,36),.772,0xe1f4f2);
   accent(new T.TorusGeometry(r-.004,.006,8,36),.781,0x2b8a8d).rotation.x=Math.PI/2;
   if(id==='toothbrush'){
     const cup=accent(new T.CylinderGeometry(.056,.048,.104,32,1,true),.833,0x118284);
     cup.material.side=T.DoubleSide;
     accent(new T.CylinderGeometry(.048,.048,.006,32),.784,0x074f50);
     accent(new T.TorusGeometry(.056,.004,8,32),.885,0xe4b671).rotation.x=Math.PI/2;
   }
 }
 function show(id){
   const spot=placed[id],o=BY_ID.get(id);if(!o||!spot||world.has(id))return;
   const g=new T.Group(),{model}=productModel(o);
   const b=new T.Box3().setFromObject(model),size=b.getSize(new T.Vector3()),p=b.getCenter(new T.Vector3());
   const scale=(sizes[id]||.39)/Math.max(size.x,size.y,size.z,.001);
   const tray=!onFloor.has(id)&&surfaceUses.has(o.use);
   model.scale.setScalar(scale);model.position.set(-p.x*scale,(onFloor.has(id)?0:tray?.782:.765)-b.min.y*scale,-p.z*scale);g.add(model);
   if(!onFloor.has(id)){
    const radius=Math.max(.32,(sizes[id]||.39)*.66);
     for(const [r,y,h,c] of [[radius,.732,.06,tray?0xf5ead8:0xa96339],[radius-.013,.685,.045,tray?0x297076:0x654434],[.061,.36,.65,0x384459],[.071,.612,.05,0xf3c76c],[.226,.035,.058,0x384459],[.19,.071,.02,0xebc083]]){
     const m=new T.Mesh(new T.CylinderGeometry(r,r,h,32),new T.MeshStandardMaterial({color:c,roughness:.44}));
     m.position.y=y;m.receiveShadow=m.castShadow=true;g.add(m);
    }
     if(tray)vanity(g,id);
   }
   if(lights[id]){
    const lamp=new T.PointLight(0xffcb82,0,3.8,1.6);
    lamp.name='roomLamp';lamp.position.y=lights[id][0];g.add(lamp);
    model.traverse(m=>{
      if(!m.isMesh)return;
      if(m.geometry.type==='SphereGeometry'){
        m.userData.bulb=true;m.userData.flame=id==='candle';
        lamp.position.copy(m.position).multiplyScalar(scale).add(model.position);
      }else if(m.geometry.type==='CylinderGeometry'&&m.position.y>0)m.userData.shade=true;
    });
   }
   g.name='living_'+id;g.rotation.y=spot.yaw;g.position.set(spot.x,spot.y+.009,spot.z);ctx.scene.add(g);world.set(id,g);
   if(lights[id])intensity(id);
 }
 function toggle(id){
   if(!placed[id]||!lights[id])return;
   const n=level(id);
   illuminated[id]=id==='candle'?(n?0:2):(n+1)%strength.length;
   intensity(id);A.save();
 }
 function place(uid){
   const h=A.home(),id=S.lots.find(i=>i.uid===uid)?.id,o=BY_ID.get(id);
   if(!h)return '回到自己的住处，朝向想摆放的位置再试';
   if(!canPlace(o))return '可摆放家居、厨具、电器和洗护清洁用品';
   const grid=ctx.homeGrid?.[h]||ctx.pets?.grid?.(h);
   if(!grid)return '地面还在准备，请往房间里走几步';
   const a=ctx.__P||P,rad=id==='lamp_floor'?.25:onFloor.has(id)?(sizes[id]||.55)*.48:Math.max(.32,(sizes[id]||.39)*.64);
   const cand=[];
   for(let dist=1.1;dist<3.4;dist+=.35)for(const d of [0,.35,-.35,.7,-.7,1,-1]){
    const x=a.x+dist*Math.sin(a.yaw+d),z=a.z+dist*Math.cos(a.yaw+d),{c,r}=grid.cell(x,z);
    if(grid.get(c,r)!==0)continue;
    const pos=grid.at(c,r);
    if(Math.hypot(a.x-pos.x,a.z-pos.z)<rad+.44)continue;
    if(Object.entries(placed).some(([key,v])=>key!==id&&v.h===h&&Math.hypot(v.x-pos.x,v.z-pos.z)<rad+v.rad+.06))continue;
    if([0,.785,1.57,2.36,3.14,3.927,4.71,5.5].some(q=>{
      const x=pos.x+rad*Math.sin(q),z=pos.z+rad*Math.cos(q),cr=grid.cell(x,z);
      return grid.get(cr.c,cr.r)!==0;
    }))continue;
    cand.push({...pos,h,y:grid.y,yaw:Math.PI+a.yaw,rad,cost:Math.abs(d)+Math.abs(dist-1.45)});
   }
   if(!cand.length)return '这里没有足够空位，换个方向试试';
   const {cost,...pos}=cand.sort((a,b)=>a.cost-b.cost)[0];clear(id);placed[id]=pos;
   S.gear[id]=true;show(id);A.save();
   return o.n+'已摆好 · 在背包里可移动或收回';
 }
 (ctx.blockers??=[]).push((x,z,y)=>{
   if(!world.size)return false;
   for(const id of world.keys()){
    const u=placed[id];if(u&&id!=='rug_round'&&Math.abs(y-u.y)<1.4&&Math.hypot(x-u.x,z-u.z)<u.rad)return true;
   }return false;
 });
 ctx.onFrame.push(dt=>{
   wait-=dt;if(wait>0)return;wait=.45;
   const h=A.home();if(active===h)return;active=h;
   for(const id of world.keys())if(placed[id]?.h!==h)clear(id);
   if(h)for(const id of Object.keys(placed))if(placed[id].h===h&&A.equip(id))show(id);
 });
 return {place,remove,toggle,world,lights,lightLabel,canPlace};
}

// 统一从街道一侧面向酒店。door 是大堂门槛，x/z 是人行落点。
// 翔业和鹭江沿用原地标坐标，磐基和喜来登取地图楼座边线中点。
function site(id,name,short,aliases,info,X,Z,a,dist,front=0){
  const door=[X+Math.sin(a)*front,Z+Math.cos(a)*front];
  return {id,name,short,aliases,info,door,a,x:door[0]+Math.sin(a)*dist,z:door[1]+Math.cos(a)*dist,yaw:Math.atan2(-Math.sin(a),-Math.cos(a))};
}
export const HOTEL_SITES=[
  site('kempinski','凯宾斯基大酒店','凯宾斯基',['源昌','湖滨中路','Kempinski'],'步入大堂，前台办理入住。客梯可去自助餐厅、泳池和湖景套房。',574.9,-3561.1,-1.0237,12,30),
  site('westin','佰翔澜悦酒店','佰翔澜悦',['威斯汀','翔业大厦','仙岳路','Westin'],'沿折纸雨棚走入大堂，可前往知味餐厅、云端客房和城景泳池。',1722.4,-5688.7,1.8614,6,31),
  site('lujianghotel','鹭江宾馆','鹭江宾馆',['鹭江道','老城','Lujiang'],'穿过海边门廊，客梯上楼吃早茶、到七楼露台看海。',-2076.841,-1458.631,-.962704,9),
  site('panji','厦门磐基希尔顿酒店','磐基希尔顿',['厦门磐基酒店','磐基酒店','希尔顿','磐基','嘉禾路','莲坂'],'从木格栅茶廊到前台，客梯通往雅博西餐厅和露天花园泳池。',2617.25,-4576.15,-1.071,5.5),
  site('sheraton','厦门喜来登酒店','喜来登',['喜来登','Sheraton','嘉禾路'],'沿门廊走进度假风大堂，到海浪泛亚餐厅用餐，采光顶下为恒温泳池。',3504.5,-6080,-2.81984,5.5)
];

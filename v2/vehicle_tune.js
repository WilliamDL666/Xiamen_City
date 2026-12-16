// 车型适配、库存槽与试车数据。加成在原车参数之上计算，维修前仍叠加车损影响。
export const parts = [
  ['paint','车漆','车身'],['sticker','贴花','车身'],['aero','宽体包围','车身'],['spoiler','尾翼','车身'],['carbon','碳纤套件','车身'],
  ['wheel','轮毂','轮组'],['tyre','轮胎','轮组'],['brake','卡钳','轮组'],
  ['lamp','日行灯','灯光'],['glow','底盘灯','灯光'],
  ['seat','座椅','座舱'],['helm','方向盘','座舱'],['cabin','氛围灯','座舱'],
  ['motor','动力','性能'],['stop','制动','性能'],['grip','抓地','性能']
];
export const stock = Object.fromEntries(parts.map(([k])=>[k,null]));
export function fit(c,slot){
  if(!c||c.bike)return '外卖电动车不支持汽车配件';
  if(['police','taxi'].includes(c.id))return '工作用车保留原厂配置';
  if((c.moto||c.st?.moto)&&!['wheel','paint'].includes(slot))return '摩托车只支持车漆与轮毂';
  if(['offroad','benz_g','pickup','van'].includes(c.id)&&['spoiler','aero'].includes(slot))return '与这款车的底盘或尾门冲突';
  if(c.id==='convert'&&['carbon'].includes(slot))return '敞篷车型没有固定车顶';
  if(slot==='brake'&&['evmini'].includes(c.id))return '原厂制动器不适用';
  return '';
}
export function stats(c,k={}){
  const s=c?.st||{};
  const acc=k.motor==='power_sport'?1.26:k.motor?1.14:1;
  const speed=k.motor==='power_sport'?1.13:k.motor?1.06:1;
  const grip=(k.grip?1.12:1)*(k.tyre==='tyre_semi'?1.09:k.tyre?1.04:1);
  return {MAX:(s.MAX||25)*speed,ACC:(s.ACC||7.5)*acc,BRK:(s.BRK||16)*(k.stop?1.25:1)*(k.brake?1.04:1),
    steer:(s.steer||1)*grip,grip,wetGrip:k.tyre==='tyre_rain'?1:k.tyre==='tyre_semi'?.77:.87};
}


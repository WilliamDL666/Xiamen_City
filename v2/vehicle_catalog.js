// 新车型沿用车库价格/性能的游戏示意口径，不代表实车参数。
export const MORE_CARS = [
  {id:'lambo',n:'兰博基尼',sub:'Aventador LP 700-4 · V12 · 剪刀门',color:'#f06d13',price:12800,len:4.78,glb:'car_lambo',body:'lambo',files:[],st:{MAX:44,ACC:14,BRK:23,steer:1.05}},
  {id: 'wedge', n: '楔形剪刀门超跑', sub: '兰博基尼风格 · 低趴楔形车身 · 真剪刀门', color: '#edbc32', price: 6800, len: 4.5, glb: 'car_wedge', body: 'wedge', files: [], st: {MAX: 40, ACC: 13, BRK: 22, steer: 1.08}},
  {id: 'evsuv', n: '纯电城市 SUV', sub: '五座纯电SUV · 绿色牌照 · 独立电量', color: '#e3e5df', price: 3600, len: 4.65, glb: 'car_evsuv', body: 'evsuv', energy: 'electric', files: [], st: {MAX: 32, ACC: 11, BRK: 19, steer: .95}},
  {id: 'evmini', n: '纯电小方盒', sub: '双门小电车 · 绿色牌照 · 适合逛城', color: '#a5cdb9', price: 1600, len: 3.05, glb: 'car_evmini', body: 'evmini', energy: 'electric', files: [], st: {MAX: 24, ACC: 8.5, BRK: 17, steer: 1.12}},
  {id: 'mpv', n: '七座 MPV', sub: '宽敞三排座 · 旅行与商务用车', color: '#d8d5cf', price: 2900, len: 5.1, glb: 'car_mpv', glbV: 15, files: ['van'], st: {MAX: 28, ACC: 7.3, BRK: 16, steer: .88}},
];
export function energyProfile(c = {}) {
  const electric = c.energy === 'electric' || c.id === 'evsedan' || c.bike;
  const capacity = electric ? (c.bike ? 2 : c.id === 'evmini' ? 28 : c.id === 'evsuv' ? 75 : 60) : c.moto ? 12 : /suv|van|mpv|pickup|benz_g/.test(c.id || '') ? 65 : c.id === 'lambo' ? 80 : c.id === 'wedge' ? 70 : 48;
  const perKm = electric ? (c.bike ? .035 : c.id === 'evmini' ? .115 : c.id === 'evsuv' ? .19 : .155) : c.moto ? .035 : c.id === 'lambo' ? .18 : c.id === 'wedge' ? .14 : capacity === 65 ? .105 : .075;
  return {type: electric ? 'electric' : 'fuel', capacity, perKm, unit: electric ? '度' : '升', price: electric ? 1.5 : 8};
}
export function drivenEnergyCar(garage, drive) {
  // 4键可直接换外卖电动车，不会改车库cur；以正在显示的真实车身为准。
  if (drive.vehicle === 'bike') return garage?.byId('bike') || {id:'bike',bike:true};
  const c=garage?.byId(drive.carModelId || garage?.G.cur || 'mint');
  return c && !c.bike ? c : garage?.byId('mint') || {id:'mint'};
}

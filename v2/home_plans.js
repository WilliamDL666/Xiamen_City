// ---------- 房地产户型数据（生图建模 · 房地产一期，2026-12-10）----------
// 「房产」App 里的户型图（homes.js planURL 画）和 home_<id>.js 建模共用这一份：房间矩形 (u, v)，u 往右、v 往里（北），米
// 资料来源见 docs/会话笔记/房地产-一期方案.md
export const PLANS = {
  lianban: {W: 7.8, D: 8, real: '莲坂新村 · 2 室 1 厅 1 卫', area: '建面约 62 ㎡', sub: '1990 年代 6 层楼梯房 · 4 楼 · 南北通透',
    rooms: [
      ['主卧', 0, 0, 3.6, 3.6], ['客厅', 3.6, 0, 7.8, 3.6], ['过道', 0, 3.6, 7.8, 4.8],
      ['次卧', 0, 4.8, 2.9, 8], ['厨房', 2.9, 4.8, 5.1, 8], ['卫生间', 5.1, 4.8, 6.8, 8], ['储物', 6.8, 4.8, 7.8, 8],
      ['阳台', .3, -1.2, 3.3, 0]],
    door: [7.8, 4.2, 'E']},   // 入户门：东墙，对着楼梯间
  shangcheng: {W: 11.6, D: 11.2, real: '中海·国贸上城 · 3 室 2 厅 2 卫', area: '建面约 110 ㎡', sub: '30 层电梯高层 · 18 楼 · 精装 · 南北通透',
    rooms: [
      ['主卧', 0, 0, 3.8, 4.4], ['客厅', 3.8, 0, 8.6, 4.4], ['书房', 8.6, 0, 11.6, 4.4], ['主卫', 0, 4.4, 2.4, 7.4], ['餐厅', 2.4, 4.4, 8.6, 7.4], ['玄关', 8.6, 4.4, 11.6, 7.4],
      ['儿童房', 0, 7.4, 3.4, 11.2], ['公卫', 3.4, 7.4, 5.4, 11.2], ['厨房', 5.4, 7.4, 8.6, 11.2], ['生活阳台', 8.6, 7.4, 11.6, 11.2], ['南阳台', 3.8, -1.6, 9.8, 0]],
    door: [11.6, 5.9, 'E']},   // 入户门：东墙，对着电梯厅
  hupan: {W: 16, D: 12.6, real: '湖畔润璟 · 4 室 2 厅 3 卫', area: '建面约 170 ㎡', sub: '32 层电梯高层 · 25 楼 · 西面湖景横厅 · 双套房',
    rooms: [
      ['客厅', 0, 4.4, 5.4, 12.6], ['餐厅·西厨', 5.4, 4.4, 10, 12.6], ['主卧', 0, 0, 4.6, 4.4], ['衣帽间', 4.6, 2.2, 7.6, 4.4], ['主卫', 4.6, 0, 7.6, 2.2],
      ['次卧', 7.6, 0, 10.8, 4.4], ['儿童房', 10.8, 0, 14, 4.4], ['储藏', 14, 0, 16, 4.4], ['公卫', 10, 5.8, 12.6, 8.4], ['中厨', 10, 8.4, 12.6, 12.6],
      ['前厅', 12.6, 4.4, 16, 8.4], ['书房·茶室', 12.6, 8.4, 16, 12.6], ['湖景阳台', -1.8, 5.2, 0, 11.8]],
    door: [16, 6.5, 'E']},   // 入户门：东墙，对着电梯厅
};

// 画一张简化户型图：房间块 + 名字 + 面积、北向箭头、入户门、比例尺。返回 dataURL（缓存）
const CACHE = {};
export function planURL(id, title = '') {
  if (CACHE[id]) return CACHE[id];
  const P = PLANS[id]; if (!P) return '';
  const u0 = Math.min(0, ...P.rooms.map(r => r[1])), v0 = Math.min(0, ...P.rooms.map(r => r[2])), u1 = Math.max(P.W, ...P.rooms.map(r => r[3])), v1 = Math.max(P.D, ...P.rooms.map(r => r[4]));
  const Wc = 520, Hc = 400, pad = 34, k = Math.min((Wc - pad * 2) / (u1 - u0), (Hc - pad * 2 - 36) / (v1 - v0));
  const c = document.createElement('canvas'); c.width = Wc; c.height = Hc; const q = c.getContext('2d');
  const X = u => pad + (u - u0) * k + ((Wc - pad * 2) - (u1 - u0) * k) / 2, Yv = v => Hc - pad - 26 - (v - v0) * k;   // 北在上
  q.fillStyle = '#fbf8f1'; q.fillRect(0, 0, Wc, Hc);
  const COL = {主卧: '#f3dcc4', 次卧: '#f3e6cf', 书房: '#e6e0cf', 儿童房: '#f1e3c9', 客厅: '#e9e3d3', 客餐厅: '#e9e3d3', 餐厅: '#ece2cc', 过道: '#efece4', 玄关: '#efece4', 厨房: '#dfe8e4', 西厨: '#dfe8e4', 卫生间: '#dbe6ec', 主卫: '#dbe6ec', 客卫: '#dbe6ec', 阳台: '#e4ecd9', 储物: '#e2ddd3', 衣帽间: '#eadfcd'};
  for (const [n, a, b, cc, d] of P.rooms) {q.fillStyle = COL[n] || '#ece6da'; q.fillRect(X(a), Yv(d), (cc - a) * k, (d - b) * k);}
  q.strokeStyle = '#4a4038'; q.lineWidth = 3; for (const [, a, b, cc, d] of P.rooms) q.strokeRect(X(a), Yv(d), (cc - a) * k, (d - b) * k);
  q.textAlign = 'center'; q.textBaseline = 'middle';
  for (const [n, a, b, cc, d] of P.rooms) {const cx = X((a + cc) / 2), cy = Yv((b + d) / 2), ar = (cc - a) * (d - b), small = (cc - a) * k < 60;
    q.fillStyle = '#3a3028'; q.font = `700 ${small ? 12 : 15}px "PingFang SC","Microsoft YaHei",sans-serif`; q.fillText(n, cx, cy - 8);
    q.fillStyle = '#7a6a58'; q.font = `${small ? 10 : 12}px "PingFang SC","Microsoft YaHei",sans-serif`; q.fillText(ar.toFixed(1) + '㎡', cx, cy + 10);}
  if (P.door) {const [du, dv, side] = P.door, x = X(du), y = Yv(dv); q.fillStyle = '#d0582e'; q.beginPath();
    if (side === 'E') {q.moveTo(x + 22, y); q.lineTo(x + 6, y - 8); q.lineTo(x + 6, y + 8);} else if (side === 'W') {q.moveTo(x - 22, y); q.lineTo(x - 6, y - 8); q.lineTo(x - 6, y + 8);}
    else if (side === 'S') {q.moveTo(x, y + 22); q.lineTo(x - 8, y + 6); q.lineTo(x + 8, y + 6);} else {q.moveTo(x, y - 22); q.lineTo(x - 8, y - 6); q.lineTo(x + 8, y - 6);} q.fill();
    q.font = '700 11px "PingFang SC","Microsoft YaHei",sans-serif'; q.fillText('入户', side === 'E' ? x + 26 : side === 'W' ? x - 26 : x, side === 'S' ? y + 30 : side === 'N' ? y - 30 : y - 16);}
  // 北向箭头、比例尺、标题
  q.fillStyle = '#4a4038'; q.beginPath(); q.moveTo(Wc - 26, 14); q.lineTo(Wc - 33, 32); q.lineTo(Wc - 19, 32); q.fill(); q.font = '700 12px sans-serif'; q.fillText('N', Wc - 26, 42);
  q.fillRect(pad, Hc - 22, k * 2, 3); q.font = '11px "PingFang SC","Microsoft YaHei",sans-serif'; q.textAlign = 'left'; q.fillText('2 米', pad + k * 2 + 6, Hc - 21);
  q.textAlign = 'right'; q.fillStyle = '#3a3028'; q.font = '700 13px "PingFang SC","Microsoft YaHei",sans-serif'; q.fillText(`${title || P.real} · ${P.area}`, Wc - 12, Hc - 20);
  return CACHE[id] = c.toDataURL('image/png');
}

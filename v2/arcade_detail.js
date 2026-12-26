import { finishKit } from './finish_kit.js?v=1012';
import {oldStreet} from './zsl_garden.js?v=1012';
export const arcadeOn = !new URLSearchParams(location.search).has('oldarcade');
// 以现有街面 UV 烘焙花岗石拼花，横街沿用原来的断口。
export function paving(ctx, tile) {
  const [atlas, q] = ctx.cv(2048, 512);
  for (let j = 0; j < 5; j++) q.drawImage(tile, 0, 0, 512, 512, 488 * j, 0, 488, 512);
  const line = (x, w, col) => {
    q.fillStyle = col;
    q.fillRect(x, 0, w, 512);
  };
  const lozenge = (x, y, r, col) => {
    q.fillStyle = col;
    q.beginPath();
    q.moveTo(x, y - r);
    q.lineTo(x + r, y);
    q.lineTo(x, y + r);
    q.lineTo(x - r, y);
    q.closePath();
    q.fill();
  };
  for (let side of [-1, 1]) {
    const x = 1024 + side * 654;
    line(x - 25, 50, '#827e76');
    line(x - 19, 38, '#c1b09a');
    line(x - 15, 30, '#695f56');
    for (let i = 0; i < 8; i++) {
      const y = i * 64 + 32;
      lozenge(x, y, 15, '#eddec5');
      lozenge(x, y, 9, i % 2 ? '#7f4c3b' : '#566763');
    }
    line(x - 53, 4, '#6b6259');
    line(x + 49, 4, '#6b6259');
    line(x - side * 186, 9, '#988d7f');
  }
  for (let y of [128, 384])
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      lozenge(1024 + Math.cos(a) * 40, y + Math.sin(a) * 40, 17, j % 2 ? '#a39380' : '#918979');
    }
  return atlas;
}
// 街道名和开口取自本地地图 world.names、zsx，只选能确认的横街。
const crossings = [
  [-1877, 1, '水仙路'],
  [-1879, -1, '镇邦路'],
  [-1821, -1, '和凤街'],
  [-1662, -1, '大中路'],
  [-1396, -1, '思明南路'],
  [-1394, 1, '思明南路'],
  [-1161, 1, '台光街'],
  [-1107, -1, '霞溪路'],
  [-1057, -1, '古城西路'],
  [-1038, 1, '古城东路'],
  [-1027, -1, '城隍庙巷'],
  [-1024, 1, '南寿巷'],
];
export function historicArcades(ctx, W, PL) {
  if (!arcadeOn) return null;
  const T = ctx.THREE,
    kits = new Map(),
    panels = finishKit(T, ctx.scene, '中山路街巷牌'),
    corners = [];
  const cream = '#f7ead0',
    gold = '#c79a59',
    ink = '#3c4847',
    light = '#ffdc94',
    pal = ['#3b645b', '#8a483b', '#365771', '#8d6c45', '#326d6b', '#713735'];
  let awnings = 0,
    bays = 0;
  for (const p of PL) {
    const { mat, v, x, z } = p;
    const chunk = Math.floor(x / 180);
    if (!kits.has(chunk)) kits.set(chunk, finishKit(T, ctx.scene, '骑楼街坊' + chunk));
    const kit = kits.get(chunk),
      { box, face, beam } = kit;
    const m = mat.elements,
      a = Math.atan2(m[8], m[10]),
      point = (u, h, w) => [x + m[0] * u + m[8] * w, m[13] + h, z + m[2] * u + m[10] * w],
      b = (col, u, h, w, W, H, D, k) => box(col, ...point(u, h, w), W, H, D, a, k);
    const n = v.bays,
      L = v.bay * n,
      ox = v.x0 || 0,
      mid = ox + L * 0.5,
      f = v.fascia?.[0] ?? 4.4,
      seed = Math.abs(Math.round(x * 2 + z)),
      color = pal[seed % 6],
      top = v.top || v.h - 3;
    for (let i of [ox + 0.48, ox + L - 0.48]) corners.push({ p: point(i, 2.72, 0.21), a });
    b('#a98359', mid, f + 0.86, 0.2, L - 0.12, 0.12, 0.24);
    b(cream, mid, f + 0.98, 0.12, L - 0.07, 0.13, 0.37);
    b('#fff0cf', mid, f - 0.27, -2.34, L - 0.2, 0.07, 0.195, 'lit');
    if (p.shop) {
      const { n: name, sub, bg, fg } = p.shop;
      const width = Math.min(L - 0.69, 10.2);
      b('#533725', mid, 4.86, 0.43, width + 0.13, 1.32, 0.45);
      panels.sign(name, sub, ...point(mid, 4.86, 0.68), width, 1.21, a, bg, fg);
      for (const d of [-1, 1]) {
        b(gold, mid, 4.86 + d * 0.68, 0.47, width + 0.35, 0.073, 0.53, 'metal');
        for (let j = 0; j <= 22; j++)
          b(
            light,
            mid - width * 0.49 + (width * 0.98 * j) / 22,
            4.86 + d * 0.68,
            0.76,
            0.071,
            0.065,
            0.09,
            'lit',
          );
      }
      for (let i = 0; i < n; i++) {
        const u = ox + (i + 0.5) * v.bay;
        b(bg, u, 3.33, -3.78, v.bay - 0.72, 0.64, 0.18);
        for (let j = -7; j <= 7; j++) b(gold, u + j * 0.21, 3.31, -3.656, 0.051, 0.56, 0.11, 'metal');
        for (let d of [-1, 1]) {
          let x = u + d * 1.1;
          b('#52301b', x, 3.69, -1.48, 0.034, 0.79, 0.037);
          const pt = point(x, 3.11, -1.48);
          kit.ring('#c0311c', ...pt, 0.27, 0.27, 0, 0.48, 'stone', 12);
          kit.disk('#ffd892', ...pt, 0.25, 0.017, 'lit', 12);
          b(gold, x, 3.38, -1.48, 0.34, 0.12, 0.36);
          b('#b22410', x, 2.97, -1.48, 0.063, 0.31, 0.063);
        }
      }
    }
    // 老街山花，分层线脚、窗楣和小阳台。转角沿用原模型的侧面。
    if (!v.corner && seed % 3 !== 0) {
      const peak = top + 2 + (seed % 4) * 0.37,
        width = Math.min(L * 0.36, 5.2);
      face(
        cream,
        point(mid - width, top - 0.06, 0.22),
        point(mid + width, top - 0.06, 0.22),
        point(mid, peak, 0.22),
      );
      for (let d of [-1, 1])
        beam('#fff8e7', point(mid, peak, 0.34), point(mid + d * width, top, 0.34), 0.129, 'stone', 6);
      for (let j = -2; j <= 2; j++)
        b(color, mid + j * 0.43, top + 0.58, 0.343, 0.24, 0.4 + 0.25 * (2 - Math.abs(j)), 0.155);
    }
    for (let i = 0; i < n; i++) {
      bays++;
      const u = ox + (i + 0.5) * v.bay,
        k = (seed + i) % 5,
        w = v.bay - 0.86;
      // 原木窗套和门楣。陈列空间全部压在橱窗边界内。
      for (let d of [-1, 1]) {
        b(color, u + d * (w * 0.5 + 0.05), 2.1, -3.89, 0.13, 3.68, 0.17);
        b('#e7d7be', u + d * (w * 0.5 - 0.16), f + 2.22, 0.096, 0.13, 2.22, 0.18);
      }
      b(color, u, 3.8, -3.85, w + 0.21, 0.28, 0.18);
      b(light, u, 3.61, -3.8, w - 0.06, 0.047, 0.079, 'lit');
      b(cream, u, f + 3.39, 0.24, w + 0.26, 0.12, 0.25);
      b(gold, u, f - 0.07, 0.17, w + 0.11, 0.06, 0.175, 'metal');
      // 让花藤顺着窗台下垂，檐下见光，柱脚接地。复用街区合批。
      if((seed+i)%3!==1){
        b('#956145',u,f+.83,.49,w*.83,.33,.62);
        b(cream,u,f+1.03,.52,w*.89,.113,.67);
        if(oldStreet)for(let j=0;j<12;j++){
          const q=u+w*(j-5.5)*.067,h=f+.99+.23*Math.sin(seed+j*2.21),len=.28+.59*(.5+.5*Math.cos(j*1.73));
          const green=j%2?'#3a7944':'#2a6353';
          face(green,point(q-.32,h+.31,.81),point(q+.28,h+.36,.835),point(q+.14,h-len,.98));
          face(j%3?'#e63873':'#ff90ab',point(q-.17,h+.19,.935),point(q+.19,h+.23,.93),point(q+.08,h-.21,.99),point(q-.15,h-.12,.995));
          if(j%3===0)b('#ff5082',q+.08,h-len*.43,.989,.17,.18,.1);
        }
      }
      for(const d of [-1,1]){
        const x=u+d*(w*.5+.02);
        b('#e8d4b8',x,.39,.17,.53,.78,.5);
        b(cream,x,.87,.17,.58,.15,.57);
        b(gold,x,3.26,.19,.49,.078,.48,'metal');
        b(cream,x,3.34,.19,.58,.12,.5);
      }
      if (k === 1 || k === 3) {
        // 交替出挑的布篷，净高超过三米，保留招牌和旗杆位置。
        awnings++;
        for (let j = 0; j < 9; j++) {
          const l = u + w * (j / 9 - 0.5),
            r = l + w / 9,
            col = j % 2 ? '#efe5cb' : color;
          face(col, point(l, 4.12, 0.16), point(r, 4.12, 0.16), point(r, 3.72, 1.48), point(l, 3.72, 1.48));
          face(col, point(l, 3.72, 1.48), point(r, 3.72, 1.48), point(r, 3.54, 1.48), point(l, 3.54, 1.48));
        }
        for (let d of [-1, 1])
          beam(ink, point(u + d * (w / 2 - 0.09), 3.37, 0.13), point(u + d * (w / 2 - 0.09), 3.73, 1.48), 0.032);
      } else {
        b(cream, u, f + 1.06, 0.32, w - 0.14, 0.15, 0.83);
        b(color, u, f + 1.74, 0.68, w - 0.25, 0.082, 0.083, 'metal');
        for (let j = -4; j <= 4; j++) b(ink, u + (j * (w - 0.34)) / 8, f + 1.38, 0.68, 0.039, 0.66, 0.048);
        if (!k) {
          b('#945334', u, f + 1.32, 0.54, 1.58, 0.28, 0.35);
          if(oldStreet) for (let j = -4; j <= 4; j++) {
            let up = f + 1.44 + 0.11 * Math.cos(j * 5);
            face(
              '#3e7550',
              point(u + j * 0.18 - 0.18, up, 0.62),
              point(u + j * 0.18 + 0.25, up, 0.62),
              point(u + j * 0.18, up + 0.48, 0.88),
            );
            b(j % 3 ? '#ce4f73' : '#ffe3ba', u + j * 0.18, up + 0.27, 0.8, 0.155, 0.162, 0.13);
          }
        }
      }
    }
  }
  const used = new Set();
  for (let [X, side, title] of crossings) {
    const pos = W.zsx.find(([x, z, d]) => Math.abs(X - x) < 0.6 && d === side);
    if (!pos) continue;
    let d = 27,
      found;
    for (const item of corners) {
      const [x, y, z] = item.p,
        dist = Math.hypot(x - pos[0], z - pos[1]);
      if (dist < d && !used.has(item) && Math.sin(item.a) * (pos[0] - x) + Math.cos(item.a) * (pos[1] - z) > -4) {
        d = dist;
        found = item;
      }
    }
    if (!found) continue;
    used.add(found);
    const {
      p: [x, y, z],
      a,
    } = found;
    const off = (t) => [x + Math.sin(a) * t, y, z + Math.cos(a) * t];
    panels.box('#493726', ...off(0.26), 0.09, 0.086, 0.83, a);
    panels.box(ink, ...off(0.58), 0.1, 0.58, 1.89, a);
    for (let side of [-1, 1]) {
      const [u, h, v] = off(0.58);
      panels.sign(
        title,
        '中 山 路   /   厦 门',
        u + side * 0.056 * Math.cos(a),
        h,
        v - side * 0.056 * Math.sin(a),
        1.85,
        0.536,
        a + (side * Math.PI) / 2,
        '#214940',
      );
    }
  }
  const blocks = [...kits].map(([index, kit]) => ({ index, ...kit.finish() })),
    signs = panels.finish();
  function update() {
    const p = ctx.camera.position;
    let any = false;
    for (const b of blocks) {
      b.group.visible = Math.abs(p.x - (b.index + 0.5) * 180) < 348 && Math.abs(p.z + 1540) < 403 && p.y < 185;
      any ||= b.group.visible;
    }
    signs.group.visible = any;
  }
  update();
  ctx.onFrame.push(update);
  return {
    bays,
    awnings,
    signs: used.size,
    blocks: blocks.length,
    tris: blocks.reduce((a, b) => a + b.tris, signs.tris),
  };
}

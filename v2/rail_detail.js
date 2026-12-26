import { finishKit } from './finish_kit.js?v=1012';
export const renovated = !new URLSearchParams(location.search).has('oldconcourse');
import {railWait} from './finish_transit.js?v=1012';
export function railDetail(ctx, root, holes, bands, roof, rect, train) {
  if (!renovated) return null;
  const T = ctx.THREE,
    kit = finishKit(T, root, '高架候车厅'),
    { box: b, beam, plant, disk, sign } = kit;
  const white = '#f6f8f3',
    ink = '#1a303c',
    navy = '#123967',
    green = '#086454',
    yellow = '#ffcf64',
    sun = '#fff0c4',
    steel = '#91a1ad',
    grey = '#595d64',
    oak = '#965e37',
    pi = Math.PI,
    met = 'metal',
    glow = 'lit';
  const active = holes.findIndex((h) => h.p === train.PM) + 1;
  function hanging(x, h, z, w, d, a, title, sub = '', bg = navy, color = white) {
    b(ink, x, h, z, w + 0.13, d + 0.12, 0.19, a, met);
    for (let f of [-1, 1]) {
      sign(
        title,
        sub,
        x + Math.sin(a) * f * 0.1,
        h,
        z + Math.cos(a) * f * 0.1,
        w,
        d,
        a + (f < 0 ? pi : 0),
        bg,
        color,
      );
    }
  }
  // 南北进站雨棚。中间留出自动门、上下行扶梯和进站人流。
  for (let s of [-1, 1]) {
    let a = s === 1 ? 0 : pi;
    // 站前广场在原有南北入口两侧各设树池、木座、导向塔，正对门的 23 米留给客流。
    for(const side of [-1,1]){
      const u=side*16.8,v=s*112;
      b(navy,u,1.98,v,1.62,3.96,.52);
      b(yellow,u,3.99,v,1.72,.14,.61,0,glow);
      sign('进站 ↑',s>0?'南 广 场':'北 广 场',u,2.65,v+s*.28,1.53,1.32,a,navy,white);
      for(let y=0;y<5;y++)b(steel,u,.46+y*.12,v+.272*s,1.38,.051,.023,0,met);
      rect(u-.91,u+.91,v-.36,v+.36,0,4.3);
      for(let i=0;i<3;i++){
        const x=side*(23.6+12.1*i),z=s*(113+2*i);
        b(steel,x,.29,z,8.4,.57,2.63);b(white,x,.57,z,8.6,.14,2.83);
        b(green,x,.65,z,8.29,.13,2.47);
        for(let j=-6;j<=6;j++)plant(x+j*.592,.69,z+(j%2)*.21,.87,1.12);
        plant(x,.71,z,2.73,5.48,true);
        for(let j=0;j<4;j++)b('#bd7951',x,.51,z+s*(1.47+j*.148),7.95,.111,.129);
        for(const l of [-1,1])b(ink,x+l*2.87,.26,z+s*1.63,.115,.49,.67,0,met);
        b(sun,x,.37,z+s*1.34,8.18,.046,.075,0,glow);
        rect(x-4.31,x+4.31,z-1.82,z+1.82,0,1.3);
      }
      for(let j=0;j<45;j++){
        const x=side*11.89,z=(103.51+j*.81)*s;
        b('#d7b376',x,.083,z,.664,.018,.77);
        for(let i=-1;i<2;i++)b('#fcd079',x+i*.17,.099,z,.061,.017,.59);
      }
    }
    b(steel, 0, 5.06, s * 98.28, 51.2, 0.25, 8.61, 0, met);
    b(white, 0, 4.88, s * 102.57, 51.57, 0.64, 0.34);
    b(sun, 0, 4.57, s * 102.74, 51.43, 0.056, 0.09, 0, glow);
    for (let i = -8; i <= 8; i++) {
      b(white, i * 3, 4.8, s * 98.22, 0.17, 0.29, 8.51);
      b(sun, i * 3, 4.635, s * 98.2, 0.13, 0.046, 6.74, 0, glow);
      if (i % 2 === 0) beam(steel, [i * 3, 5.21, 101.35 * s], [i * 3, 8.73, 94.06 * s], 0.055);
    }
    sign(
      s > 0 ? '南进站口' : '北进站口',
      'ENTRANCE   /   XIAMEN',
      0,
      4.84,
      s * 102.83,
      9.84,
      1.63,
      a,
      green,
      white,
    );
    for (let t of [-1, 1]) {
      const x = t * 19;
      for (let j of [-1, 1]) {
        const q = x + 3.4 * j;
        disk(steel, q, 0, s * 101, 0.24, 4.68, met, 10);
        rect(q - 0.3, q + 0.3, s * 101 - 0.3, s * 101 + 0.3, -0.5, 4.72);
      }
      b(navy, x, 2.15, 94.77 * s, 6.08, 4.2, 0.61);
      sign('自助售票', 'TICKETS', x, 3.37, 95.1 * s, 5.81, 1.21, a, navy, white);
      for (let i = -2; i <= 2; i++) {
        let q = x + i * 1.12;
        b(steel, q, 1.19, 95.27 * s, 1.02, 2.3, 0.68, 0, met);
        b(ink, q, 1.38, 95.64 * s, 0.87, 0.8, 0.07);
        b('#89c4dd', q, 1.38, 95.69 * s, 0.75, 0.58, 0.026, 0, glow);
        b(navy, q, 0.77, 95.76 * s, 0.84, 0.19, 0.38);
        b(sun, q, 0.82, 95.963 * s, 0.33, 0.033, 0.033, 0, glow);
      }
      rect(x - 3.11, x + 3.11, s * 95.15 - 0.87, s * 95.15 + 0.87, -0.5, 4.26);
      for (let u of [27.7, 34, 40.3]) {
        const q = t * u;
        disk(grey, q, 0, s * 102, 1.25, 0.44, met);
        disk(white, q, 0.43, s * 102, 1.33, 0.17);
        plant(q, 0.56, s * 102, 2.32, 6.34, true);
        for (let j = 0; j < 5; j++)
          plant(q + 0.74 * Math.sin(j * 1.26), 0.6, s * 102 + 0.74 * Math.cos(j * 1.26), 0.57, 0.74);
        rect(q - 1.3, q + 1.3, 102 * s - 1.3, 102 * s + 1.3, -0.5, 1.6);
      }
      for (let j = 0; j < 4; j++)
        b(j % 2 ? steel : white, t * (26.5 + j * 0.3), 2.46, s * 94.44, 0.2, 4.84, 0.32);
      for (let j = 0; j < 11; j++) {
        const q = t * (14 + j * 1.85);
        disk(steel, q, 0, s * 106, 0.144, 0.76, met, 9);
        disk('#ffc744', q, 0.59, s * 106, 0.148, 0.072, glow, 9);
        rect(q - 0.18, q + 0.18, s * 106 - 0.18, s * 106 + 0.18, -0.6, 0.8);
      }
      b(steel, 10.6 * t, 3.99, s * 87, 0.056, 2.58, 0.08, 0, met);
      hanging(t * 10.6, 3.06, s * 87, 5.23, 1.06, 0, '↑  二层候车', 'WAITING HALL', green);
      for (let q of [-2, -1, 1, 2]) b(steel, t * 10.6 + q * 0.082, 0.083, s * 91, 0.046, 0.012, 4.94);
    }
    for (let j = -5; j <= 5; j++) b('#9b958c', j * 4, 0.074, s * 78.7, 0.043, 0.009, 33.5);
    for (let x of [-6, -2, 2, 6]) {
      b(green, x, 2.28, 94.17 * s, 3.58, 0.144, 0.084);
      for (let dx of [-1.8, 1.8]) b(steel, x + dx, 1.77, 94.21 * s, 0.101, 3.46, 0.09, 0, met);
    }
  }
  // 拱形屋架下弦随主屋顶升高，支点落在两侧夹层。
  for (let z = -54; z <= 54; z += 12) {
    const p = (x, h) => [x, roof(x) - 2.22 - h, z];
    for (let i = -16; i < 16; i++) {
      let x = i * 3;
      for (let h of [0, 1.42]) beam(white, p(x, h), p(x + 3, h), 0.114, 'stone');
      beam(steel, p(x, i % 2 ? 0 : 1.42), p(x + 3, i % 2 ? 1.42 : 0), 0.075);
      if (z % 24 === 6 || z % 24 === -18) beam(sun, p(x, 1.59), p(x + 3, 1.59), 0.09, glow);
    }
  }
  for (let x of [-34, -22, -9, 9, 22, 34]) {
    b(steel, x, roof(x) - 4.28, 0, 0.33, 0.17, 120, 0, met);
    b(sun, x, roof(x) - 4.395, 0, 0.16, 0.065, 120, 0, glow);
    for (let z = -54; z <= 54; z += 12) b(steel, x, roof(x) - 3.91, z, 0.077, 0.63, 0.09, 0, met);
  }
  // 发车引导、服务台，净空避让楼板开口。
  for (let s of [-1, 1]) {
    const z = s * 24;
    b(ink, 0, 16.18, z, 13.22, 4.23, 0.33);
    for (let d of [-1, 1]) {
      const a = d > 0 ? 0 : pi;
      sign('厦门站    XIAMEN', '二 层   /   候 车 大 厅', 0, 17.34, z + 0.18 * d, 12.98, 1.63, a, navy, white);
      sign(
        '厦门北站     ' + active + ' 检票口',
        'XIAMEN NORTH   /   GATE  ' + active,
        0,
        15.41,
        z + 0.18 * d,
        12.98,
        1.93,
        a,
        '#10242e',
        yellow,
      );
      b(steel, d * 5.54, 19.96, z, 0.078, 4.29, 0.078, 0, met);
    }
  }
  for (let t of [-1, 1]) {
    const z = t * 47.23;
    b(green, 0, 10.53, z, 7.4, 1.06, 1.54);
    b(white, 0, 11.11, z, 7.72, 0.128, 1.73);
    rect(-3.88, 3.88, z - 0.9, z + 0.9, 10, 11.18);
    for (let d of [-1, 1]) {
      b(steel, d * 3.44, 12.38, z, 0.1, 2.58, 0.1);
      b(ink, 1.25 * d, 11.42, z, 0.86, 0.45, 0.09);
      disk(steel, 4.66 * d, 10, z, 0.52, 0.82, met, 12);
      plant(4.66 * d, 10.82, z, 0.79, 1.86);
    }
    hanging(0, 13.49, z, 7.64, 1.33, 0, '小白鹭服务台', 'INFORMATION', green);
  }
  // 座椅端板、分座扶手、各色行李及地板拼缝。
  for (let [f, g] of bands) {
    for (let i = f; i <= g; i += 2.4) b('#929d9d', 0, 10.008, i, 101, 0.01, 0.031);
    for (let z = f + 1.2; z < g - 1.4; z += 3.6) {
      for (let start of [-48.5, 12]) {
        for (let x = start; x < (start < 0 ? -14 : 46.5); x += 8.4) {
          let end = Math.min(x + 7.6, start < 0 ? -12 : 48.5);
          for (let p = x; p < end; p += 1.24) {
            b(steel, p, 10.61, z + 0.45, 0.052, 0.077, 1.69, 0, met);
            b(ink, p, 10.37, z + 0.45, 0.046, 0.47, 0.12);
          }
          if (Math.abs(Math.round(x * 4 + z)) % 3 !== 0) continue;
          const u = x + 0.53,
            v = z - 0.82;
          b([navy, '#a54937', '#777453', '#c1a586'][Math.abs(Math.floor(z)) % 4], u, 10.39, v, 0.43, 0.71, 0.255);
          for (let d of [-1, 1]) {
            b(steel, u + d * 0.126, 10.87, v, 0.021, 0.38, 0.03, 0, met);
            b(ink, u + d * 0.153, 10.054, v, 0.072, 0.1, 0.11);
          }
          b(ink, u, 11.08, v, 0.28, 0.055, 0.045);
        }
      }
    }
  }
  for (let x of [-10, 10])
    for (let d of [-1, 1]) b(d < 0 ? steel : '#c3ac77', x + d * 0.24, 10.013, 0, 0.072, 0.014, 121);
  for (let [j, h] of holes.entries()) {
    const z = h.p.zc,
      y = h.p.top,
      id = j + 1;
    for (let d of [-1, 1]) {
      b(steel, -11.25, 11.96, z + d * 2.07, 0.116, 3.94, 0.126, 0, met);
      b(steel, 0.06, 11.125, z + d * 2.071, 16.3, 0.07, 0.079, 0, met);
    }
    hanging(
      -11.25,
      13.58,
      z,
      4.38,
      1.18,
      -pi / 2,
      '检票口   ' + id,
      'GATE     ' + id,
      h.p === train.PM ? green : navy,
    );
    for (let x of [-60, -21, 21, 60]) {
      hanging(x, y + 4.28, z, 4.21, 0.95, pi / 2, id + '  站台   厦门', 'PLATFORM   /   XIAMEN');
      for (let d of [-1, 1]) b(steel, x, y + 5.12, z + d * 1.66, 0.066, 0.76, 0.069, 0, met);
    }
    for (let x = -72; x <= 72; x += 12) {
      for (let d of [-1, 1]) {
        beam(steel, [x, y + 5.1, z], [x, y + 4.84, z + d * h.p.hw], 0.092);
        beam(white, [x, y + 5.52, z], [x, y + 4.84, z + d * h.p.hw], 0.087);
      }
    }
    for (let d of [-1, 1]) {
      b(white, 0, y + 4.793, z + 2.91 * d, 150, 0.099, 0.214);
      b(sun, 0, y + 4.716, z + 2.91 * d, 150, 0.056, 0.149, 0, glow);
    }
    for (let x = -80; x < 81; x += 3) b('#8c969d', x, y + 0.012, z, 0.035, 0.008, 2 * h.p.hw - 0.8);
    for (let t of [-1, 1]) {
      const v = h.p === train.PM && t === -train.psd ? train.zt + train.psd * 3.38 : z + t * (h.p.hw - 1.64);
      for (let k = -1; k <= 1; k++) b('#c79d50', 0, y + 0.022, v + k * 0.079, 159, 0.014, 0.048);
      for (let x = -75; x <= 75; x += 25) {
        for (let d of [-1, 1]) b('#e9eadf', x + 1.2 * d, y + 0.024, v - 1.1 * t, 0.088, 0.015, 1.24);
        b(t === 1 ? navy : green, x, y + 0.019, v - 1.38 * t, 1.45, 0.017, 0.62);
        for (let d of [-1, 1]) b(white, x + d * 0.153, y + 0.032, v - 1.38 * t, 0.48, 0.014, 0.08, d * t * 0.58);
      }
    }
  }
  let stat = kit.finish();
  railWait(root,bands);
  // 为移动编组加连续深色窗带、窗孔、裙边和车门框。所有附件随列车位移。
  if (train.g) {
    let rail = finishKit(T, train.g, '动车车窗'),
      h = train.doors[0].y - 1.425;
    for (let i = 0; i < 8; i++)
      for (let d of [-1, 1]) {
        let x = -102 + 25.5 * (i + 0.5),
          z = train.zt + 1.692 * d,
          w = i === 0 || i === 7 ? 13.3 : 19.45;
        const mid = x + (i === 0 ? 3.26 : i === 7 ? -3.26 : 0);
        rail.box('#142939', mid, h + 2.31, z, w, 0.953, 0.052);
        for (let j = 0; j < Math.floor(w / 2); j++) {
          let u = mid - w / 2 + 1.19 + j * 2;
          rail.box('#568494', u, h + 2.31, z + 0.032 * d, 1.31, 0.748, 0.026, 0, met);
          rail.box('#91bdc7', u, h + 2.59, z + 0.054 * d, 1.26, 0.079, 0.018);
        }
        rail.box(steel, mid, h + 0.19, z, w + 0.14, 0.32, 0.04, 0, met);
      }
    for (let i = 1; i < 8; i++) {
      const x = -102 + 25.5 * i;
      for (let d of [-1, 1]) {
        const z = train.zt + d * 1.723;
        for (let side of [-1, 1]) {
          const u = x + side * 2.97;
          rail.box(ink, u, h + 2.3, z, 0.84, 0.77, 0.052);
          rail.sign(
            String(i + (side > 0 ? 1 : 0)).padStart(2, '0') + ' 车厢',
            '',
            u,
            h + 2.33,
            z + d * 0.04,
            0.79,
            0.36,
            d > 0 ? 0 : pi,
            ink,
            yellow,
          );
          for (let edge of [-1, 1])
            rail.box(steel, x + 1.8 * side + edge * 0.528, h + 1.38, z, 0.042, 2.34, 0.066, 0, met);
        }
        rail.box(ink, x, h + 1.6, z - 0.15 * d, 0.87, 2.98, 0.11);
      }
    }
    stat.train = rail.finish();
  }
  return stat;
}

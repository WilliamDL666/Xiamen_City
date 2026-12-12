// 住宅的表面细节。只在建房 / 换装时生成，所有图案使用独立随机序列。
export const refinedHome = !/[?&]oldresfinish\b/.test(location.search);
function random(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
export function weave(q, w, h, seed = 11) {
  const r = random(seed);
  q.save();
  for (let x = 0; x < w; x += 2) {
    q.fillStyle = 'rgba(45,32,27,' + (0.025 + r() * 0.07) + ')';
    q.fillRect(x, 0, 1, h);
  }
  for (let y = 0; y < h; y += 2) {
    q.fillStyle = 'rgba(255,245,212,' + (0.03 + r() * 0.11) + ')';
    q.fillRect(0, y, w, 1);
  }
  for (let i = 0; i < 1700; i++) {
    q.fillStyle = r() < 0.52 ? '#3b2e2112' : '#fffcef29';
    q.fillRect(w * r(), h * r(), r() * 4 + 0.7, 1);
  }
  q.restore();
}
export function rugPattern(q, w, h, base, trim) {
  q.save();
  q.fillStyle = base;
  q.fillRect(0, 0, w, h);
  q.strokeStyle = trim;
  for (const [offset, weight] of [
    [0.025, 0.004],
    [0.04, 0.012],
    [0.077, 0.003],
    [0.096, 0.006],
  ]) {
    q.lineWidth = weight * w;
    q.strokeRect(offset * w, offset * h, w * (1 - 2 * offset), h * (1 - 2 * offset));
  }
  q.beginPath();
  for (let k = 0; k < 27; k++)
    for (let side of [0.058, 0.942]) {
      q.moveTo((0.052 + k * 0.033) * w, side * h);
      q.lineTo((0.064 + k * 0.033) * w, (side - 0.01) * h);
      q.lineTo((0.076 + k * 0.033) * w, side * h);
    }
  q.lineWidth = 0.004 * w;
  q.stroke();
  q.translate(w * 0.5, h * 0.5);
  for (let i = 0; i < 4; i++) {
    q.globalAlpha = 0.38;
    q.beginPath();
    q.moveTo(0, -h * (0.32 - i * 0.02));
    q.lineTo(w * (0.32 - i * 0.02), 0);
    q.lineTo(0, h * (0.32 - i * 0.02));
    q.lineTo(-w * (0.32 - i * 0.02), 0);
    q.closePath();
    q.stroke();
  }
  q.restore();
  weave(q, w, h);
}
export function stone(q, w, h, warm = true) {
  q.save();
  q.fillStyle = warm ? '#ebe3d4' : '#e2e1de';
  q.fillRect(0, 0, w, h);
  const r = random(warm ? 896 : 838),
    a = w / 2,
    b = h / 2;
  // 同一块石材镜像开板，矿脉在拼缝两边连续。
  const pieces = [];
  for (let j = 0; j < 10; j++) {
    let y = b * (r() * 1.55 - 0.26);
    const pts = [];
    for (let x = 0; x <= a + 4; x += 3) {
      y += (r() - 0.5) * 4.7;
      pts.push([x, y - x * 0.43 + 6 * Math.sin(x * 0.043 + j)]);
    }
    pieces.push(pts);
  }
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2; j++) {
      q.save();
      q.translate(i * w, j * h);
      q.scale(1 - i * 2, 1 - j * 2);
      q.beginPath();
      q.rect(0, 0, a, b);
      q.clip();
      for (const pts of pieces) {
        q.beginPath();
        for (const [x, y] of pts) q.lineTo(x, y);
        for (const [weight, c] of [
          [17, '#54443206'],
          [6, '#795c4008'],
          [1, '#73594221'],
        ]) {
          q.lineWidth = weight;
          q.strokeStyle = c;
          q.stroke();
        }
        q.translate(0, 1.3);
        q.strokeStyle = '#ffffff60';
        q.stroke();
        q.translate(0, -1.3);
      }
      q.strokeStyle = '#79634b59';
      q.lineWidth = 1.4;
      q.strokeRect(0, 0, a, b);
      q.restore();
    }
  q.restore();
}
// 鹭岛小景。分层山岚、红瓦、渔帆与海面碎金，一次画入既有画框。
export function coast(q, w, h, style = 0) {
  const p = [
      ['#e3d5bf', '#fae5b7', '#93785f', '#885336', '#4c4540', '#e99d58'],
      ['#b0cdd2', '#f8ebce', '#709da4', '#466d78', '#173646', '#e5ac66'],
      ['#e7e5da', '#faf8ee', '#aab6a6', '#637771', '#243a36', '#bc5044'],
      ['#cfb7af', '#f2dbc5', '#928c9e', '#78647b', '#354155', '#f8cc8c'],
    ][style % 4],
    r = random(3157 + style * 789);
  q.save();
  q.scale(w / 640, h / 300);
  const g = q.createLinearGradient(0, 0, 0, 300);
  g.addColorStop(0, p[0]);
  g.addColorStop(0.55, p[1]);
  g.addColorStop(0.57, p[2]);
  g.addColorStop(1, p[3]);
  q.fillStyle = g;
  q.fillRect(0, 0, 640, 300);
  const sun = style % 2 ? 441 : 181;
  q.fillStyle = p[5];
  q.beginPath();
  q.arc(sun, 88, 28, 0, 7);
  q.fill();
  for (let layer = 0; layer < 3; layer++) {
    q.fillStyle = p[2 + layer];
    q.globalAlpha = [0.36, 0.52, 0.75][layer];
    const coastY = 164 + layer * 9;
    q.beginPath();
    q.moveTo(0, coastY);
    for (let x = 0; x < 650; x += 3) {
      const y =
        coastY -
        17 -
        (0.3 + (0.7 * Math.abs(x - sun)) / 400) *
          (27 + 24 * Math.sin(x * 0.021 + layer * 7 + style) + 10 * Math.sin(x * 0.057) + r() * 6);
      q.lineTo(x, y);
    }
    q.lineTo(650, coastY);
    q.fill();
  }
  q.globalAlpha = 1;
  const origin = style % 2 ? 60 : 395;
  for (let i = 0; i < 28; i++) {
    const x = origin + r() * 180,
      y = 162 + r() * 27,
      w = 12 + r() * 22,
      h = 9 + r() * 24;
    q.fillStyle = i % 3 ? p[1] : p[0];
    q.fillRect(x, y - h, w, h);
    q.fillStyle = '#a25637';
    q.beginPath();
    q.moveTo(x - 3, y - h);
    q.lineTo(x + w * 0.45, y - h - 8);
    q.lineTo(x + w + 3, y - h);
    q.fill();
    q.fillStyle = p[4];
    for (let j = 3; j < w - 2; j += 6) q.fillRect(x + j, y - h + 3, 2, 6);
  }
  for (let i = 0; i < 480; i++) {
    const x = r() * 640,
      y = 185 + r() * 115;
    q.fillStyle = Math.abs(x - sun) < r() * 47 ? p[1] : r() < 0.48 ? p[0] : p[4];
    q.globalAlpha = 0.1 + r() * 0.4;
    q.fillRect(x, y, 2 + r() * 15, 0.4 + r() * 1.4);
  }
  q.globalAlpha = 1;
  for (let i = 0; i < 3; i++) {
    const x = sun - 75 + i * 55,
      y = 235 - i * 15,
      s = 1 - i * 0.25;
    q.save();
    q.translate(x, y);
    q.scale(s, s);
    q.fillStyle = p[1];
    q.beginPath();
    q.moveTo(0, -45);
    q.quadraticCurveTo(-19, -17, -19, -5);
    q.lineTo(0, -5);
    q.fill();
    q.fillStyle = p[5];
    q.beginPath();
    q.moveTo(3, -32);
    q.lineTo(15, -5);
    q.lineTo(3, -5);
    q.fill();
    q.fillStyle = p[4];
    q.fillRect(-17, -2, 35, 3);
    q.fillRect(0, -47, 1.3, 46);
    q.restore();
  }
  q.strokeStyle = p[4];
  q.lineWidth = 1.6;
  for (let i = 0; i < 7; i++) {
    const x = origin + r() * 150,
      y = 40 + r() * 38;
    q.beginPath();
    q.moveTo(x - 8, y);
    q.quadraticCurveTo(x - 3, y - 1, x, y + 4);
    q.quadraticCurveTo(x + 3, y - 2, x + 9, y - 3);
    q.stroke();
  }
  q.lineWidth = 18;
  q.strokeStyle = '#f3ede1';
  q.strokeRect(0, 0, 640, 300);
  q.lineWidth = 6;
  q.strokeStyle = '#604833';
  q.strokeRect(0, 0, 640, 300);
  q.restore();
}
export function doorFinish(ctx, g, yaw) {
  const T = ctx.THREE;
  g.rotation.y = yaw;
  const [el, q] = ctx.cv(384, 640),
    r = random(91);
  q.fillStyle = '#663627';
  q.fillRect(0, 0, 384, 640);
  for (let i = 0; i < 850; i++) {
    q.strokeStyle = r() < 0.5 ? '#ddb67427' : '#2515113b';
    const x = r() * 384,
      y = r() * 640;
    q.beginPath();
    q.moveTo(x, y);
    q.quadraticCurveTo(x + 6 * r() - 3, y + 70, x, y + 150);
    q.stroke();
  }
  for (let x of [22, 202])
    for (let [y, h] of [
      [22, 225],
      [273, 336],
    ]) {
      for (let [d, c] of [
        [0, '#301e18'],
        [6, '#ad7050'],
        [12, '#553326'],
      ]) {
        q.strokeStyle = c;
        q.lineWidth = 5;
        q.strokeRect(x + d, y + d, 158 - d * 2, h - d * 2);
      }
    }
  q.fillStyle = '#271914';
  q.fillRect(190, 0, 4, 640);
  for (let x of [166, 218]) {
    q.fillStyle = '#352a21';
    q.fillRect(x - 14, 283, 28, 72);
    q.strokeStyle = '#e1bc71';
    q.lineWidth = 5;
    q.beginPath();
    q.arc(x, 322, 17, 0, 7);
    q.stroke();
    q.fillStyle = '#e3c287';
    q.beginPath();
    q.arc(x, 305, 6, 0, 7);
    q.fill();
  }
  const door = g.children[0];
  door.material.map = ctx.ctex(el, false);
  door.material.color.set('#ffffff');
  door.material.roughness = 0.48;
  const pos = [],
    rgb = [];
  function box(x, y, z, w, h, d, c) {
    const b = new T.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed(),
      t = new T.Color(c);
    pos.push(...b.attributes.position.array);
    for (let i = 0; i < b.attributes.position.count; i++) rgb.push(t.r, t.g, t.b);
  }
  for (const s of [-1, 1]) {
    box(s * 0.73, 1.18, 0.064, 0.105, 2.36, 0.15, '#544031');
    box(s * 0.73, 0.15, 0.068, 0.175, 0.3, 0.2, '#a19a8d');
    box(s * 0.31, 2.98, 0.15, 0.1, 0.24, 0.37, '#614032');
    box(s * 0.088, 1.15, 0.082, 0.023, 0.14, 0.046, '#ccac67');
  }
  box(0, 2.41, 0.08, 1.73, 0.12, 0.21, '#523426');
  box(0, 3.17, 0.12, 2.42, 0.09, 0.63, '#77503b');
  for (let i = -11; i <= 11; i++) box(i * 0.105, 3.24, 0.14, 0.089, 0.065, 0.69, i % 3 ? '#a25136' : '#97482c');
  box(0, 3.11, 0.34, 2.38, 0.037, 0.045, '#ba9757');
  box(0.86, 2.75, 0.2, 0.32, 0.044, 0.38, '#664736');
  box(1, 2.68, 0.35, 0.035, 0.16, 0.035, '#583929');
  box(1, 2.14, 0.35, 0.13, 0.06, 0.13, '#b08a46');
  box(1, 2.02, 0.35, 0.035, 0.2, 0.035, '#a63321');
  const b = new T.BufferGeometry();
  b.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  b.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  b.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 });
  mat.userData.toy = true;
  g.add(new T.Mesh(b, mat));
}

// 共用一片带折脊的叶子实例，正反面各用四个三角形，避免新增透明通道。
export function leafBlade(T) {
  const geo = new T.BufferGeometry(),
    pts = [
      [0, 0, 0],
      [-0.45, 0.4, 0.1],
      [0, 0.5, 0.22],
      [0.45, 0.4, 0.1],
      [0, 1, 0.14],
    ];
  const pos = [];
  for (const [a, b, c] of [
    [0, 1, 2],
    [0, 2, 3],
    [1, 4, 2],
    [2, 4, 3],
  ])
    for (const i of [a, b, c, a, c, b]) pos.push(...pts[i]);
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}
export function accent(f, w, h, oak, main) {
  const d = w / 2;
  f.B(-d, d, 0.1, h, 0, 0.009, main);
  for (const sign of [-1, 1]) {
    const edge = sign * d;
    for (let i = 0; i < 6; i++) {
      const x = edge - sign * (0.02 + i * 0.045);
      f.B(x - 0.015, x + 0.015, 0.1, h, 0.009, 0.032, oak);
    }
    const x = edge - sign * 0.293;
    f.B(x - 0.006, x + 0.006, 0.1, h, 0.01, 0.023, '#c39e64');
  }
  f.B(-d, d, 0.09, 0.13, 0.01, 0.031, oak);
  f.B(-d, d, h - 0.05, h, 0.009, 0.043, oak);
  f.B(-d + 0.3, d - 0.3, h - 0.065, h - 0.05, 0.009, 0.041, '#f7dca4');
}

export function linen(q, w, h) {
  q.fillStyle = '#fffdf8';
  q.fillRect(0, 0, w, h);
  weave(q, w, h);
}
export function oak(q, w, h, base = '#82604a', panels = 4) {
  const r = random(3002);
  q.save();
  q.fillStyle = base;
  q.fillRect(0, 0, w, h);
  for (let n = 0; n < panels; n++) {
    const l = (w * n) / panels;
    q.fillStyle = n % 2 ? '#25140b12' : '#ffe1b310';
    q.fillRect(l, 0, w / panels, h);
    for (let i = 0; i < 78; i++) {
      const x = l + (r() * w) / panels,
        y = r() * h * 1.5 - h * 0.5;
      q.strokeStyle = i % 3 ? '#381f141c' : '#ebc69036';
      q.lineWidth = r() + 0.34;
      q.beginPath();
      q.moveTo(x, y);
      q.bezierCurveTo(x + 4, y + h * 0.2, x - 3, y + h * 0.37, x + 2, y + h * 0.72);
      q.stroke();
    }
    q.fillStyle = '#48281970';
    q.fillRect(l, 0, 1, h);
    q.fillStyle = '#eed5ac66';
    q.fillRect(l + 1, 0, 1, h);
  }
  q.restore();
}
export function crown(T, x, y, z, s) {
  const pos = [],
    uv = [];
  for (let k = 0; k < 33; k++) {
    const t = k / 33,
      a = k * 2.4,
      r = 0.68 - 0.38 * t,
      dy = 0.45 + 1.26 * t;
    function pt(u, v) {
      const width = 0.14 * u * Math.sin(v * Math.PI),
        length = r * v,
        Y = dy * v + (0.85 - t * 0.57) * Math.sin(v * Math.PI) - Math.abs(width) * 0.52;
      pos.push(
        x + s * (Math.cos(a) * length - Math.sin(a) * width),
        y + s * Y,
        z + s * (Math.sin(a) * length + Math.cos(a) * width),
      );
      uv.push(u * 0.5 + 0.5, v);
    }
    for (let j = 0; j < 4; j++) {
      const l = j / 4,
        h = (j + 1) / 4;
      for (const u of [-1, 1]) {
        if (j) {
          pt(0, l);
          pt(u, l);
          pt(0, h);
          pt(0, l);
          pt(0, h);
          pt(u, l);
        }
        if (j < 3) {
          pt(u, l);
          pt(u, h);
          pt(0, h);
          pt(0, h);
          pt(u, h);
          pt(u, l);
        }
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

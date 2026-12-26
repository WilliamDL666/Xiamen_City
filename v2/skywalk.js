import * as T from 'three';
import { studio } from './room_studio.js?v=1012';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const pi = Math.PI,
  outer = 5.34,
  inner = 2.26,
  tangent = 1.6,
  N = 24,
  steel = '#b4c8cc',
  marine = '#244867',
  red = '#c03740',
  teal = '#6ce1df',
  gold = '#d4ab68';
export const skyDepth = tangent + outer;
// 护栏、分格、可走面取同一个半圆及两段切线。玻璃内侧是挑空区。
export function overDeck(sky, x, z) {
  const a = Math.abs(x - (sky.x0 + sky.x1) / 2),
    u = z - sky.skin;
  if (z < sky.z0) return false;
  if (u < 0) return a < outer - 0.2;
  const r = Math.hypot(a, Math.max(0, u - tangent));
  return r < outer - 0.22 && r > inner + 0.22;
}
export function makeSkywalk(ctx, f, S, L2W, angle, IA, say) {
  const [cx] = f.c,
    [X, Z] = L2W(cx, S.skin),
    { root, box: b, cyl, orb, put, finish } = studio(ctx.scene, X, f.y, Z, angle);
  root.name = '云上厦门 · 海天漫步';
  const panes = [],
    walls = [];
  function panel(arr, q) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([q[0], q[1], q[2], q[0], q[2], q[3]].flat(), 3));
    g.computeVertexNormals();
    arr.push(g);
  }
  function rail([x, y, z], [a, h, d], r, c, n = 8) {
    const path = new T.LineCurve3(new T.Vector3(x, y, z), new T.Vector3(a, h, d));
    put(new T.TubeGeometry(path, 1, r, n), c, 0, 0, 0);
  }
  const xy = (i, r, y = 0) => {
    if (i < 0) return [-r, y, 0];
    if (i > N) return [r, y, 0];
    return [-Math.cos((i * pi) / N) * r, y, tangent + Math.sin((i * pi) / N) * r];
  };
  const middle = (inner + outer) / 2;
  for (let i = -1; i <= N + 1; i++) {
    const left = xy(i, inner, -0.15),
      right = xy(i, outer, -0.15);
    rail(left, right, i % 3 === 0 ? 0.088 : 0.043, marine);
    rail(xy(i, inner, -0.027), xy(i, outer, -0.027), 0.021, steel);
    if (i <= N && i >= 0 && i % 4 === 0) {
      rail(xy(i, inner, -0.6), xy(i, outer, -0.15), 0.063, steel);
      rail(xy(i, inner, -0.6), xy(i, inner, -0.083), 0.053, marine);
    }
    for (const r of [inner, outer]) {
      if(r===outer && i===N/2) continue; // 中间的固定栏改成联动门
      const [x, , z] = xy(i, r);
      cyl(x, 0.684, z, 0.036, 1.364, steel, 0, 10);
      cyl(x, 0.12, z, 0.077, 0.244, marine, 0, 10);
      cyl(x, 1.286, z, 0.05, 0.048, gold, 0, 10);
      for (const h of [0.22, 1.16]) cyl(x, h, z, 0.048, 0.07, marine, 0, 8);
      if (i <= N && !(r===outer && i===N/2-1)) {
        for (const [y, d, c] of [
          [-0.195, 0.163, marine],
          [-0.03, 0.055, steel],
          [0.043, 0.03, teal],
          [0.15, 0.026, steel],
          [1.325, 0.046, steel],
        ])
          rail(xy(i, r, y), xy(i + 1, r, y), d, c);
        panel(walls, [xy(i, r, 0.16), xy(i + 1, r, 0.16), xy(i + 1, r, 1.295), xy(i, r, 1.295)]);
      }
    }
    if (i > N) continue;
    for (const r of [inner, middle]) {
      const R = r + (outer - inner) / 2;
      panel(panes, [xy(i, r), xy(i + 1, r), xy(i + 1, R), xy(i, R)]);
    }
    rail(xy(i, middle, -0.044), xy(i + 1, middle, -0.044), 0.029, steel);
    for (const r of [inner + 0.28, outer - 0.28]) {
      rail(xy(i, r, 0.009), xy(i + 1, r, 0.009), 0.009, '#e5fff9');
      for (const u of [0, 0.15]) {
        const [x, , z] = xy(i, r + u);
        cyl(x, 0.01, z, 0.028, 0.014, steel, 0, 8);
      }
    }
    if (i % 2 === 0 && i!==N/2) {
      // 沿外侧的连续顶索和三角挑梁，内侧保持视野通透。
      rail(xy(i, outer, 1.29), xy(i, outer, 3.27), 0.039, steel);
      rail(xy(i, outer, 2.71), xy(i, middle, 3.24), 0.046, steel);
      rail(xy(i, outer, 3.21), xy(i, middle, 3.21), 0.054, marine);
      orb(...xy(i, outer, 3.29), 0.064, 0.064, 0.064, teal);
    }
    for (const [r, y, d, c] of [
      [middle, 3.18, 0.062, marine],
      [middle, 3.097, 0.021, teal],
      [outer, 3.25, 0.021, steel],
    ])
      rail(xy(i, r, y), xy(i + 1, r, y), d, c);
  }
  // 海上跳台。与弧线的第 11 和 13 根栏柱共用端点，门随准备动画升起。
  const lip = xy(13,outer)[2], half=xy(13,outer)[0], orange='#f38136';
  b(0,-.135,lip+.36,half*2,.255,1.05,marine);
  for(let i=-4;i<=4;i++) b(i*.15,.004,lip+.34,.146,.026,1,i===0?gold:'#af6940');
  for(let s of [-1,1]){
    const x=s*half;
    b(x,1.61,lip,.154,3.22,.17,marine);
    b(x,1.61,lip-.093,.044,3.05,.028,orange);
    b(x,.59,lip+.49,.067,1.18,.069,steel);
    b(x,1.17,lip+.22,.071,.075,.58,orange);
    rail([s*1.38,2.28,lip-.14],[x,3.18,lip],.049,steel);
    rail([x,-.23,lip+.8],[x,-.98,lip-2.5],.057,steel);
    b(x,3.09,lip+.55,.14,.205,1.37,marine);
    b(x,3.14,lip+.55,.152,.035,1.37,teal);
  }
  b(0,3.08,lip+1.19,1.48,.19,.16,marine);
  for(const s of [-1,1])b(s*.18,2.96,lip+1.19,.12,.28,.24,orange);
  b(0,2.72,lip,1.93,.68,.205,marine);
  const tab=document.createElement('canvas');tab.width=768;tab.height=256;
  const t=tab.getContext('2d');t.fillStyle='#0e3856';t.fillRect(0,0,768,256);
  t.textAlign='center';t.fillStyle='#ffca79';t.font='bold 46px Arial';t.fillText('58 F    /    S K Y   J U M P',384,66);
  t.fillStyle='#fffbf2';t.font='bold 114px "Microsoft YaHei"';t.fillText('蹦极 · 速降',384,201);
  const print=new T.CanvasTexture(tab);print.colorSpace=T.SRGBColorSpace;
  const placard=new T.Mesh(new T.PlaneGeometry(1.9,.633),new T.MeshBasicMaterial({map:print,toneMapped:false}));
  placard.rotation.y=pi;placard.position.set(0,2.72,lip-.106);root.add(placard);
  const gate=new T.Group(),gateMat=new T.MeshStandardMaterial({color:orange,emissive:'#942a0c',emissiveIntensity:.34});
  gate.position.z=lip;root.add(gate);
  for(let i=0;i<3;i++){
    const bar=new T.Mesh(new T.BoxGeometry(half*2,.068,.065),gateMat);
    bar.position.y=.34+i*.39;gate.add(bar);
  }
  S.openGate = t=>{gate.position.y=Math.max(0,Math.min(1,t))*2.25;};
  // 从站内走到两侧切线的连接板，正中不通行一侧也装玻璃栏。
  const len = S.skin - S.z0;
  b(0, -0.153, -len / 2, 10.7, 0.27, len + 0.04, marine);
  for (let i = 0; i < 7; i++) {
    const x = inner * (i / 3.5 - 1),
      w = (inner * 2) / 7;
    panel(walls, [
      [x, 0.12, 0],
      [x + w, 0.12, 0],
      [x + w, 1.32, 0],
      [x, 1.32, 0],
    ]);
    cyl(x, 0.664, 0, 0.029, 1.33, steel);
  }
  b(0, 1.33, 0, inner * 2, 0.081, 0.087, steel);
  b(0, 0.114, 0, inner * 2, 0.14, 0.105, marine);
  for (const [arr, op, col] of [
    [panes, 0.247, '#9ed8e5'],
    [walls, 0.135, '#bbe8eb'],
  ]) {
    const m = new T.Mesh(
      mergeGeometries(arr),
      new T.MeshStandardMaterial({
        side: T.DoubleSide,
        transparent: true,
        opacity: op,
        depthWrite: false,
        metalness: 0.19,
        roughness: 0.105,
        color: col,
        emissive: '#478394',
        emissiveIntensity: 0.27,
      }),
    );
    m.material.userData.toy = true;
    m.renderOrder = 2;
    root.add(m);
  }
  // 连接回塔身的斜撑与铰座。
  for (const s of [-1, 1]) {
    for (const k of [0, 3, 6, 9]) {
      const i = s < 0 ? k : N - k,
        p = xy(i, outer, -0.32);
      const foot = [s * (4.92 - k * 0.27), -2.52, -0.88];
      rail(foot, p, 0.11, steel, 10);
      rail(foot, xy(i, inner, -0.14), 0.067, marine);
      orb(...p, 0.134, 0.134, 0.134, marine);
    }
  }
  const front = S.zm - S.skin;
  // 大堂到露台的木甲板，楼外不再有深色地面盖住玻璃。
  for (let i = 0; i < 39; i++)
    b(
      (i - 19) * 0.281,
      0.004,
      front - 3.5,
      0.274,
      0.023,
      7.0,
      i % 4 === 0 ? '#ae805e' : i % 4 === 1 ? '#bf9570' : '#b58963',
    );
  for (let i = 0; i < 23; i++) {
    const x = (i - 11) * 0.467;
    b(x, 4.24, front - 3.72, 0.14, 0.25, 7.45, i % 4 === 0 ? '#ecbe7c' : '#75472e');
    if (i % 4 === 0) b(x, 4.085, front - 3.72, 0.07, 0.054, 7.45, '#fff7d7');
  }
  const cv = document.createElement('canvas');
  cv.width = 1536;
  cv.height = 192;
  const g = cv.getContext('2d');
  g.fillStyle = '#163b56';
  g.fillRect(0, 0, 1536, 192);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fff9ed';
  g.font = 'bold 81px "Microsoft YaHei"';
  g.fillText('云上厦门    ·    海天漫步', 768, 70);
  g.font = 'bold 38px Arial';
  g.fillStyle = '#9ce4e8';
  g.fillText('蹦极  ·  速降     /     沿步道至前方跳台', 768, 147);
  g.font = 'bold 59px "Microsoft YaHei"';
  g.fillStyle = '#f4c873';
  g.fillText('↑  入口', 153, 98);
  g.fillText('出口  ↓', 1383, 98);
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  const header = new T.Mesh(
    new T.PlaneGeometry(9.52, 1.19),
    new T.MeshBasicMaterial({ map: tex, toneMapped: false }),
  );
  header.position.set(0, 3.125, front - 2.614);
  header.rotation.y = pi;
  root.add(header);
  b(0, 3.13, front - 2.46, 10.41, 1.27, 0.27, marine);
  b(0, 2.447, front - 2.48, 10.41, 0.059, 0.272, teal);
  for (const s of [-1, 1]) {
    b(s * 5.17, 1.97, front - 2.416, 0.24, 3.94, 0.325, marine);
    b(s * 5.17, 1.97, front - 2.589, 0.055, 3.94, 0.032, teal);
    b(s * 5.3, 0.2, front - 1.16, 0.113, 0.41, 2.4, marine);
    for (let j = 0; j < 5; j++)
      for (const k of [-1, 1])
        b(
          s * middle + 0.116 * k,
          0.021,
          front - 1.24 * j - 0.8,
          0.083,
          0.012,
          0.365,
          '#fff3bc',
          0,
          -s * k * 0.79,
        );
  }
  // 爱情天台观景相框。弧形空心红心与海景形成取景框。
  const sample = (u) => [
    0.083 * Math.sin(u) ** 3 * 16,
    1.737 + 0.082 * (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)),
    front - 1.28,
  ];
  for (let i = 0; i < 64; i++) {
    const a = sample((i * pi) / 32),
      b = sample(((i + 1) * pi) / 32);
    rail(a, b, 0.087, red, 10);
    if (i % 4 === 0) orb(a[0], a[1], a[2] - 0.083, 0.031, 0.031, 0.031, '#ffe599');
  }
  b(0, 0.25, front - 1.28, 2.87, 0.42, 0.51, marine, 0.083);
  b(0, 0.468, front - 1.28, 2.86, 0.038, 0.48, gold);
  const frame = () => (ctx.photo?.open ? ctx.photo.open() : say('海天漫步', '在手机相机里留下一张高空纪念照'));
  IA.push({ f, x: cx, z: S.zm - 3.41, r: 1.22, label: () => ['天台合影', '云上厦门 · 58F'], act: frame });
  // 只挡相框的底座，不堵住左右入口。
  S.frame = { x: cx, z: S.zm - 1.28 };
  finish();
  return root;
}

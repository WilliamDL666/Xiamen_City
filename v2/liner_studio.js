import * as T from 'three';
import { studio, bedroom } from './room_studio.js?v=1012';
import {crafted} from './finish_carve.js?v=1012';
export const retrofit = !new URLSearchParams(location.search).has('oldrooms');
const gold = '#d7a76b',
  ivory = '#f7ebd6',
  oak = '#744127',
  ink = '#172f44',
  wine = '#801f36',
  light = '#ffe0a1',
  blue = '#207982',
  pi = Math.PI;
// 与船体切孔共用一张清单，空出登船口、服务台和收藏画墙。
export const bays = { lobby: [-15, -2, 9, 15, 26, 39, 47], dining: [-12, -5, 0, 12, 17, 26, 36, 44, 51] };
export function windows(kind, h) {
  return bays[kind].flatMap((x) =>
    [-1, 1].map((s) => [x - 2, h + 0.9, s < 0 ? -15 : 12.3, x + 2, h + 2.87, s < 0 ? -12.3 : 15]),
  );
}
function ring(k, x, y, z, r, t, c) {
  k.put(new T.TorusGeometry(r, t, 6, 48), c, x, y, z, 0, pi / 2);
}
function flowers(k, x, y, z, n) {
  k.cyl(x, y + 0.178, z, 0.165, 0.351, ivory, 0, 14, 0.106);
  k.cyl(x, y + 0.356, z, 0.117, 0.04, gold);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      r = 0.19 * Math.sqrt(i / n),
      d = 0.574 + 0.068 * Math.sin(i);
    k.orb(x + Math.cos(a) * r, y + d, z + Math.sin(a) * r, 0.093, 0.085, 0.087, [wine, '#e78862', ivory][i % 3]);
    k.box(
      x + (Math.cos(a) * r) / 2,
      y + 0.429,
      z + (Math.sin(a) * r) / 2,
      0.022,
      0.29,
      0.022,
      '#426b4a',
      -0,
      -a,
      0,
      -r * 3.1,
    );
  }
}
function publicRoom(k, kind) {
  const b = k.box;
  for (let s of [-1, 1]) {
    for (let x of bays[kind]) {
      // 舷窗内外都有窗套和窗台，保持真实透视。
      for (const d of [-1, 1]) {
        b(x + d * 1.995, 1.9, s * 13.27, 0.117, 2.14, 1.56, ink);
        b(x + d * 2.073, 1.905, s * 12.445, 0.093, 2.23, 0.17, gold);
      }
      for (let h of [0.89, 2.88]) b(x, h, s * 13.27, 4.16, 0.104, 1.56, ivory);
      b(x, 1.9, s * 12.621, 0.061, 1.93, 0.11, gold);
    }
    b(15, 5.38, s * 5.92, 78.5, 0.48, 1.53, oak);
    b(15, 5.12, s * 5.92, 78.5, 0.061, 1.58, gold);
    b(15, 5.08, s * 5.89, 78.5, 0.045, 0.86, light);
    for (let x = -12; x < 54; x += 6) {
      b(x, 5.43, s * 8.95, 0.26, 0.437, 6.57, ivory);
      k.cyl(x, 5.12, s * 8.95, 0.325, 0.206, gold);
      k.cyl(x, 5.006, s * 8.95, 0.264, 0.055, light);
    }
  }
}
function atrium(k, block) {
  publicRoom(k, 'lobby');
  const b = k.box;
  for (let s of [-1, 1]) {
    for (let x of [-3, 3.5, 10, 16.5, 23, 29.5]) {
      const Z = 7.15 * s;
      k.cyl(x, 1.57, Z, 0.274, 3.14, ivory, 0, 18, 0.214);
      for (let h of [0.21, 2.79, 3.02]) k.cyl(x, h, Z, 0.389, 0.184, gold);
      for (let i = 0; i < 9; i++) {
        const a = (i * pi * 2) / 9;
        k.cyl(x + Math.cos(a) * 0.257, 1.53, Z + Math.sin(a) * 0.257, 0.032, 2.34, oak, 0, 6);
      }
      block(x - 0.33, x + 0.33, -Z - 0.33, -Z + 0.33, 14.08, 17.3);
      if (x < 29) {
        for (let i = 0; i < 13; i++) {
          const a = (pi * (i + 0.5)) / 13;
          b(
            x + 3.25 + 3.19 * Math.cos(a),
            2.08 + 0.924 * Math.sin(a),
            Z,
            0.83,
            0.138,
            0.235,
            gold,
            0,
            0,
            0,
            -Math.atan2(0.924 * Math.cos(a), 3.19 * Math.sin(a)),
          );
        }
        for (let i = 0; i < 17; i++) b(x + 0.16 + i * 0.38, 3.63, Z, 0.048, 1.022, 0.048, ivory);
        b(x + 3.25, 4.16, Z, 6.5, 0.142, 0.21, oak);
      }
    }
    for (let x of [3.5, 16.5]) {
      const a = 4.84 * s;
      k.cyl(x, 0.349, a, 0.539, 0.695, ink, 0, 16, 0.72);
      k.cyl(x, 0.676, a, 0.724, 0.071, gold);
      block(x - 0.62, x + 0.62, -a - 0.62, -a + 0.62, 14.08, 15.7);
      for (let i = 0; i < 16; i++) {
        const u = i * 2.4,
          r = 0.51 * Math.sin(i);
        k.put(
          new T.SphereGeometry(1, 8, 6).scale(0.187, 0.672, 0.096),
          i % 2 ? '#457e57' : '#75904c',
          x + r * Math.cos(u),
          1.165 + 0.22 * Math.cos(i),
          a + r * Math.sin(u),
          u,
          0,
          Math.sin(i) * 1.12,
        );
      }
    }
    for (let z of [2.1, 2.32]) b(11, 0.045, s * z, 70, 0.023, 0.06, gold);
  }
  // 中庭罗盘镶花，中线不放实体陈设
  for (const r of [2.31, 2.54, 3.97, 4.1, 5.23]) ring(k, 10, 0.095, 0, r, 0.032, gold);
  for (let i = 0; i < 16; i++) {
    const a = (i * pi) / 8;
    b(
      10 + Math.sin(a) * 1.29,
      0.096,
      Math.cos(a) * 1.29,
      0.126,
      0.016,
      i % 2 ? 1.54 : 2.35,
      i % 2 ? ivory : gold,
      0,
      a,
    );
  }
  for (const x of [-5, 25, 38])
    for (let i = 0; i < 3; i++) ring(k, x, 5.09 - i * 0.146, 0, 2.24 - i * 0.47, 0.082, i === 1 ? light : gold);
}
function suite(k) {
  const b = k.box;
  bedroom(k.root, 18.15, 0.041, 9.94, pi, { w: 2.34, l: 2.68, h: 0.63, turn: '#176178', head: '#715341' });
  b(18.15, 0.059, 8.41, 5.45, 0.04, 5.88, '#284859');
  for (let s of [-1, 1]) {
    for (let x of [2.43, 2.54]) b(18.15 + s * x, 0.084, 8.41, 0.03, 0.008, 5.62, gold);
    for (let z of [2.67, 2.78]) b(18.15, 0.084, 8.41 + s * z, 5.1, 0.008, 0.028, gold);
    const x = 18.15 + s * 2.35;
    b(x, 0.373, 9.175, 1.09, 0.695, 0.936, oak, 0.056);
    b(x, 0.737, 9.175, 1.141, 0.065, 0.976, ivory, 0.022);
    for (let y of [0.232, 0.534]) {
      b(x, y, 8.68, 0.994, 0.268, 0.05, '#50342a');
      b(x, y, 8.637, 0.367, 0.037, 0.055, gold);
    }
    k.cyl(x, 2.294, 9.28, 0.018, 1.11, gold);
    k.orb(x, 1.716, 9.28, 0.158, 0.211, 0.158, light);
    ring(k, x, 1.716, 9.28, 0.177, 0.017, gold);
    for (let i = 0; i < 8; i++)
      k.cyl(19.52 + s * (1.85 + i * 0.105), 1.426, 12.068, 0.089, 2.728, i % 2 ? blue : ink);
    b(19.23, 2.686, 7.38 + 4.4 * s, 10, 0.162, 0.54, oak);
    b(19.23, 2.598, 7.38 + 4.4 * s, 9.91, 0.028, 0.102, light);
    b(19.23 + 4.55 * s, 2.734, 7.36, 0.365, 0.2, 8.35, ivory);
    b(19.23 + 4.55 * s, 2.619, 7.36, 0.084, 0.046, 8.35, light);
  }
  flowers(k, 20.56, 0.79, 8.91, 10);
  for (let i = 0; i < 3; i++)
    ring(k, 18.15, 2.708 - i * 0.092, 7.78, 1.035 - 0.214 * i, 0.045, i === 1 ? light : gold);
}
function dining(k) {
  publicRoom(k, 'dining');
  const b = k.box;
  for (let s of [-1, 1]) {
    for (const x of [-8, 4, 16]) {
      const z = s * 3.5;
      k.cyl(x, 0.424, z, 0.187, 0.788, oak);
      k.cyl(x, 0.694, z, 1.072, 0.256, ivory, 0, 32);
      k.cyl(x, 0.575, z, 1.078, 0.027, gold, 0, 32);
      k.cyl(x, 0.018, z, 2.01, 0.021, ink, 0, 36);
      ring(k, x, 0.036, z, 1.894, 0.033, gold);
      flowers(k, x, 0.83, z, 8);
      for (const u of [-1, 1]) {
        const a = z + 1.45 * u;
        b(x, 0.476, a, 0.759, 0.223, 0.77, blue, 0.098);
        b(x, 0.882, a + 0.323 * u, 0.798, 0.784, 0.186, blue, 0.093);
        b(x, 1.166, a + 0.425 * u, 0.682, 0.023, 0.02, gold);
        b(x, 0.831, z + 0.61 * u, 0.789, 0.014, 0.557, ink);
        k.cyl(x, 0.864, z + 0.58 * u, 0.239, 0.028, ivory);
        k.cyl(x, 0.882, z + 0.58 * u, 0.194, 0.018, gold);
        k.cyl(x, 0.898, z + 0.58 * u, 0.18, 0.014, ivory);
        b(x, 0.929, z + 0.58 * u, 0.199, 0.041, 0.109, wine, 0.02, 0.47);
        for (const a of [-1, 1]) b(x + a * 0.295, 0.859, z + 0.58 * u, 0.031, 0.025, 0.366, gold);
      }
    }
    for (let x of [-7, 5, 17, 43]) {
      const z = s * 7.5;
      // 下垂桌裙、桌旗及两侧席位
      k.cyl(x, 0.54, z, 1.544, 0.539, ivory, 0, 36, 1.515);
      k.cyl(x, 0.299, z, 1.553, 0.034, gold, 0, 36);
      for (let u of [-1, 1]) {
        const px = x + u;
        b(px, 0.868, z, 0.639, 0.012, 0.87, blue);
        k.cyl(px, 0.894, z, 0.261, 0.035, ivory);
        k.cyl(px, 0.917, z, 0.199, 0.012, '#e6d6b5');
        b(px, 0.936, z, 0.247, 0.041, 0.127, wine, 0.015, 0.3);
        k.cyl(px, 0.974, z + 0.329, 0.058, 0.189, light);
        b(px, 0.889, z - 0.336, 0.336, 0.02, 0.032, gold);
      }
    }
    for (let x of [-8, 4, 16, 38, 49]) {
      let z = s * 3.51;
      k.cyl(x, 4.694, z, 0.026, 1.856, ink);
      k.cyl(x, 3.711, z, 0.582, 0.514, ivory, 0, 22, 0.345);
      k.cyl(x, 3.452, z, 0.592, 0.052, gold);
      k.cyl(x, 3.421, z, 0.538, 0.032, light);
      for (let h of [4.974, 5.086]) ring(k, x, h, z, 1.462, 0.048, gold);
    }
    b(6, 0.032, 1.369 * s, 44, 0.025, 0.074, gold);
  }
  b(28, 3.575, 0, 2.04, 0.516, 20.68, ink, 0.128);
  b(28, 3.274, 0, 2.16, 0.094, 20.74, gold);
  for (let i = 0; i < 8; i++) {
    const z = 8.6 - i * 2.45;
    b(27.87, 1.95, z, 1.464, 0.098, 2.294, oak);
    k.cyl(28, 2.669, z, 0.046, 1.391, gold);
    b(27.82, 1.886, z, 1.255, 0.024, 2.11, light);
    for (let u of [-1, 1]) k.cyl(28, 0.99 + 0.469, z + u * 1.06, 0.039, 0.957, gold);
    b(27.955, 0.513, z, 0.13, 0.832, 2.362, oak);
    for (let j = 0; j < 8; j++) b(27.86, 0.524, z - 0.985 + 0.282 * j, 0.068, 0.78, 0.067, gold);
    if (!crafted) for (let j = 0; j < 12; j++)
      k.orb(
        28.61 + 0.31 * (j % 3),
        1.288,
        z - 0.46 + Math.floor(j / 3) * 0.293,
        0.157,
        0.096,
        0.132,
        ['#ad4524', '#eda642', '#66913c', '#d8b074'][i % 4],
      );
  }
}
function theatre(k) {
  const b = k.box;
  for (let s of [-1, 1]) {
    for (let x = -5; x <= 37; x += 6) {
      const z = s * 12.24;
      b(x, 2.82, z, 5.94, 5.559, 0.318, ink, 0.09);
      for (let i = -2; i <= 2; i++) {
        b(x + i * 1.067, 2.6, z - s * 0.253, 0.913, 3.961, 0.219, wine, 0.09);
      }
      for (let i = -1; i < 2; i++)
        k.cyl(x + 0.192 * i, 2.71, z - s * 0.456, 0.064, 2.78 - 0.76 * Math.abs(i), light);
      for (let h of [0.36, 4.93]) b(x, h, z - s * 0.32, 6, 0.1, 0.16, gold);
      b(x, 5.34, s * 7.14, 0.772, 0.48, 10.28, ink);
      b(x, 5.075, s * 7.14, 0.126, 0.053, 10.26, light);
    }
    for (let z of [1.79, 1.958]) b(15.45, 0.04, s * z, 46.9, 0.037, 0.069, gold);
    for (let i = 0; i < 11; i++)
      k.cyl(40 + 0.103 * i, 2.99, s * (10.48 - i * 0.246), 0.234, 5.15, i % 2 ? wine : '#b52737');
    for (let r = 0; r < 8; r++)
      for (let j = 0; j < 5; j++) {
        const x = 4 + r * 3.3,
          z = s * (3 + j * 1.3);
        b(x - 0.397, 0.893, z, 0.251, 1.033, 0.942, wine, 0.114, 0, 0, 0.079);
        b(x - 0.53, 0.936, z, 0.057, 0.629, 0.812, '#aa3c46', 0.027);
        b(x - 0.572, 1.032, z, 0.031, 0.056, 0.233, gold);
        for (let u of [-1, 1]) b(x, 0.68, z + 0.453 * u, 0.933, 0.148, 0.154, oak, 0.066);
      }
  }
  b(40.2, 5.01, 0, 1.153, 1.144, 21.9, wine, 0.154);
  for (let h of [4.54, 4.64, 5.422]) b(39.599, h, 0, 0.065, 0.052, 21.83, gold);
  for (let h of [0.114, 0.59]) b(39.952, h, 0, 0.069, 0.06, 20.94, light);
  for (let x of [2, 13, 24, 35]) {
    for (let i = 0; i < 3; i++) ring(k, x, 5.199 - 0.122 * i, 0, 2.72 - 0.358 * i, 0.071, i === 1 ? light : gold);
  }
}
function deck(k, block) {
  const b = k.box;
  for (let s of [-1, 1]) {
    for (let i = 0; i < 12; i++)
      b(-2, 0.003, s * (6.731 + i * 0.165), 20, 0.021, 0.157, i % 2 ? '#b68355' : '#ce9e6a');
    for (let i = 0; i < 42; i++) {
      b(-12.985, 0.214, s * (i + 0.5) * 0.132, 0.055, 0.386, 0.125, i % 4 ? blue : ink);
    }
    for (let i = 0; i < 29; i++) {
      b(-16.99 + i * 0.271, 0.011, s * 5.76, 0.259, 0.018, 11.35, i % 3 ? '#bc8457' : '#d09b6a');
    }
    for (let x of [-15.9, -4.8, 6.55]) {
      const z = s * 11.65;
      for (let a of [-1, 1]) {
        b(x + a * 1.717, 3.376, z - s * 1.949, 0.16, 0.16, 4.18, oak);
        b(x + a * 1.717, 2.962, z - s * 0.612, 0.126, 0.138, 1.46, oak, 0, 0, s * 0.669);
        k.cyl(x + a * 1.717, 1.69, z, 0.086, 3.38, ivory);
        k.cyl(x + a * 1.717, 0.36, z, 0.113, 0.712, gold);
        block(x + a * 1.717 - 0.09, x + a * 1.717 + 0.09, -z - 0.09, -z + 0.09, 44.06, 47.48);
      }
      b(x, 3.38, z, 4.55, 0.194, 0.242, oak);
      b(x, 3.38, z - s * 3.98, 4.55, 0.176, 0.215, oak);
      for (let i = -7; i <= 7; i++) b(x + 0.29 * i, 3.52, z - s * 1.98, 0.27, 0.084, 4.44, i % 3 ? ivory : blue);
    }
    b(-2, 0.519, s * 5.932, 18, 0.043, 0.082, blue);
  }
  // 池面连续波纹，随玩家视角可看到水线和白色反光
  const geo = new T.PlaneGeometry(19.68, 11.61, 96, 56);
  geo.rotateX(-pi / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    if (Math.abs(x) > 8.74 && Math.abs(z) > 4.72)
      pos.setX(i, Math.sign(x) * Math.min(Math.abs(x), 8.74 + Math.sqrt(1.27 - (Math.abs(z) - 4.72) ** 2)));
    pos.setY(i, 0.507 + 0.019 * Math.cos(x * 4 + z * 7) + 0.014 * Math.sin(x * 9 - z * 5));
  }
  geo.computeVertexNormals();
  const water = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    vertexShader: `varying vec2 point;
   void main(){point=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 point;
   uniform float clock;
   void main(){
    vec2 p=point;
    float u=sin(5.*p.y+1.5*sin(p.x*2.+clock*.9)+clock);
    float v=sin(9.*p.x+u+clock*.62)+sin(13.*p.y-clock*1.2+2.*u);
    float glint=pow(max(0.,.5*v),6.);
    float edge=smoothstep(4.5,5.9,abs(p.y));
    gl_FragColor=vec4(mix(vec3(.024,.386,.486),vec3(.107,.695,.751),.5+.28*u+.24*edge)+vec3(.38*glint),1.);
    #include <colorspace_fragment>
   }`,
  });
  water.userData.toy = true;
  const surface = new T.Mesh(geo, water);
  surface.position.x = -2;
  surface.name = '池面';
  k.root.add(surface);
}
export function fitLiner(groups, block) {
  for (const [key, build] of [
    ['中庭大堂', atrium],
    ['客房走廊与705海景房', suite],
    ['海景自助餐厅', dining],
    ['星海剧场', theatre],
    ['甲板伞具与游客', deck],
  ]) {
    const parent = groups.get(key),
      k = studio(parent, 0, parent.userData.deckHeight);
    build(k, block);
    k.finish().name = '海上沙龙 · ' + key;
  }
}

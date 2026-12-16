import { collectible } from './figure_portrait.js?v=969';
// 绑定时统一变换身体、衣物和骨骼。脚踝以下保留原鞋底，头部以颈骨为支点。
export const softFigure = !new URLSearchParams(globalThis.location?.search).has('figure803');
export const stretch = softFigure ? 1.128 : 1;
export const bodyHeight = (y) => (y <= 0.106 ? y : 0.106 + (y - 0.106) * stretch);
export const shoulder = softFigure ? 0.178 : 0.196;

// 沿弧线放样饱满的发束，截面向梢部渐收。和脸、服饰放入同一个蒙皮网格。
export function locks(T, head, style, hair, cy, cap, add, oval, tint) {
  const bob = style === 'bob' || style === 'long',
    long = style === 'long';
  const curl = (pts, r, depth, tone = 1) => {
    const colors = [],
      shade = tint(hair, tone);
    const path = new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x, y + cy, z)));
    const geo = new T.TubeGeometry(path, 9, 1, 8, false),
      p = geo.attributes.position;
    for (let j = 0; j <= 9; j++) {
      const t = j / 9,
        c = path.getPointAt(t);
      const f = Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.51) * (1.13 - 0.25 * t);
      for (let k = 0; k <= 8; k++) {
        const i = j * 9 + k;
        if (collectible) {
          const light =
            0.8 +
            0.35 * Math.sin(t * Math.PI) +
            0.24 * Math.cos((k * Math.PI) / 2 + t) +
            0.32 * Math.exp(-(((t - 0.43) / 0.125) ** 2));
          colors.push(shade.r * light + 0.008, shade.g * light + 0.006, shade.b * light + 0.005);
        }
        p.setXYZ(
          i,
          c.x + (p.getX(i) - c.x) * r * f,
          c.y + (p.getY(i) - c.y) * r * f,
          c.z + (p.getZ(i) - c.z) * depth * f,
        );
      }
    }
    if (collectible) geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    if (collectible) {
      const n = geo.attributes.normal;
      for (let j = 0; j <= 9; j++) {
        const k = j * 9;
        const a = new T.Vector3()
          .fromBufferAttribute(n, k)
          .add(new T.Vector3().fromBufferAttribute(n, k + 8))
          .normalize();
        n.setXYZ(k, a.x, a.y, a.z);
        n.setXYZ(k + 8, a.x, a.y, a.z);
      }
    }
    add(geo, tint(hair, tone), head);
  };
  if (!cap && style === 'twinbun') {
    for (const sign of [-1, 1]) {
      oval(head, hair, sign * 0.188, cy + 0.189, -0.055, 0.09, 0.095, 0.085);
      oval(head, tint(hair, 1.12), sign * 0.195, cy + 0.206, -0.015, 0.074, 0.065, 0.064);
    }
  }
  if (bob) {
    const low = long ? -0.41 : -0.284;
    oval(head, hair, 0, cy + (long ? -0.101 : -0.039), -0.119, 0.219, long ? 0.308 : 0.211, 0.129);
    for (let j = -3; j <= 3; j++) {
      const x = j * 0.057;
      curl(
        [
          [x * 0.52, 0.174, -0.112],
          [x, 0.03, -0.176 + 0.003 * j * j],
          [x * 1.11, low * 0.67, -0.184 + 0.003 * j * j],
          [x * 0.93, low, -0.139],
        ],
        0.073,
        0.084,
        1.01 + 0.038 * Math.cos(j * 2),
      );
    }
    for (const s of [-1, 1]) {
      curl(
        [
          [s * 0.117, 0.158, -0.06],
          [s * 0.197, 0.031, -0.052],
          [s * 0.227, low * 0.62, -0.069],
          [s * 0.151, low, -0.087],
        ],
        0.075,
        0.131,
        0.96,
      );
      curl(
        [
          [s * 0.128, 0.123, 0.082],
          [s * 0.184, 0.04, 0.04],
          [s * 0.228, low * 0.53, -0.058],
          [s * 0.167, low, -0.035],
        ],
        0.047,
        0.063,
        1.11,
      );
    }
  }
  if(cap||style==='buzz'||style==='elder'){
    for(const s of [-1,1])curl([[.13*s,.107,.077],[.179*s,.058,.051],[.193*s,.014,.044],[.18*s,-.061,.062]],.03,.038,1.2);
    return;
  }
  if(style==='spiky'){
    for(let j=0;j<13;j++){
      const a=j*Math.PI*2/13, x=Math.cos(a),z=Math.sin(a);
      curl([[.121*x,.032,.115*z],[.156*x,.094,.163*z],[.135*x,.19,.143*z],[.116*x+.058,.236+.051*Math.abs(x),.125*z-.07]],.064,.067,1.34+.29*Math.cos(a*5));
    }
    return;
  }
  if (style==='slick'){
    for (let i=-5;i<=5;i++) {
      const x=i*.036, w=Math.abs(i/5);
      curl([[x,.112-.154*Math.pow(w,2),.165-.094*w*w],[x*.84-.016,.183-.075*w,.15-w*.064],[x*.82+.045,.23-.09*w,-.006],[x*.78+.03,.089-w*.06,-.187]],.046,.048,1.33+.38*Math.cos(i*2.1));
    }
    curl([[-.015,.208,.11],[-.061,.185,.166],[-.16,.098,.134],[-.167,.008,.112]],.019,.019,1.41);
    return;
  }
  if (style==='wave'){
    for(let j=0;j<14;j++){
      const a=j*.45,u=Math.cos(a),v=Math.sin(a);
      curl([[.005,.192,.022],[.117*u,.246,.112*v],[.194*u+.017,.144,.195*v],[.241*u-.021,.036+.06*Math.sin(j*2.12),.21*v]],.065,.057,1.35+.28*Math.sin(j*3));
    }
  }
  if (collectible && style!=='bald') {
    // 顺发旋铺前额发梢和鬓角，保留眼睛与眉毛的空间。
    const d=bob?1:-1;
    for(let i=-3;i<=3;i++){
      const u=i/3, a=.18*u, h=Math.abs(u);
      curl([[.024*d,.211,.044],[a*.65+.026*d,.194,.139-h*.056],[a*.93,.139-h*.041,.191-h*h*.066],
        [a-.036*d*(1-h),.047+.043*Math.abs(Math.sin(i*2.1))-.069*Math.pow(h,6),.191-.10*h*h]],.04+.008*h,.038,1.27+.24*Math.sin(i*4));
    }
    for(const s of [-1,1]) {
      curl([[s*.132,.153,.086],[s*.184,.092,.099],[s*.201,.016,.088],[s*.181,-.077,.084]],.033,.035,1.2);
      if (!bob) curl([[.02,.187,-.09],[s*.069,.24,-.047],[s*.121,.243,-.041],[s*.163,.22,-.07]],.026,.033,1.24);
    }
  }
  if (bob || style === 'mid') {
    const part = bob ? (collectible ? 0.078 : 0.052) : 0;
    if (collectible && bob) {
      oval(head, tint(hair, 1.2), -0.028, cy + 0.157, -0.004, 0.163, 0.087, 0.148, 0.11);
      curl(
        [
          [0.061, 0.204, 0.015],
          [-0.063, 0.176, 0.141],
          [-0.136, 0.085, 0.142],
          [-0.201, 0.03, 0.082],
        ],
        0.047,
        0.042,
        1.26,
      );
      for (const s of [-1, 1]) {
        oval(
          head,
          tint(hair, 0.97),
          s * 0.188,
          cy - (long ? 0.161 : 0.157),
          -0.076,
          0.077,
          long ? 0.199 : 0.11,
          0.106,
          s * 0.08,
        );
        curl(
          [
            [s * 0.14, 0.136, 0.06],
            [s * 0.202, 0.043, 0.022],
            [s * 0.257, -0.144, 0.003],
            [s * 0.174, long ? -0.35 : -0.25, -0.017],
          ],
          0.032,
          0.051,
          1.19,
        );
      }
      curl(
        [
          [0.075, 0.173, 0.1],
          [0.013, 0.191, 0.142],
          [-0.09, 0.126, 0.165],
          [-0.194, 0.05, 0.084],
        ],
        0.051,
        0.047,
        1.12,
      );
      curl(
        [
          [0.07, 0.167, 0.105],
          [0.106, 0.161, 0.149],
          [0.161, 0.079, 0.132],
          [0.21, -0.05, 0.021],
        ],
        0.048,
        0.051,
        1.09,
      );
    }
    for (const s of [-1, 1]) {
      const end = bob ? -0.085 : -0.01;
      curl(
        [
          [part, 0.166, 0.085],
          [s * 0.078, 0.173, 0.128],
          [s * 0.166, 0.098, 0.122],
          [s * 0.204, end, 0.028],
        ],
        0.055,
        0.061,
        1.07,
      );
      curl(
        [
          [part, 0.159, 0.108],
          [s * 0.056, 0.151, 0.155],
          [s * 0.134, 0.098, 0.154],
          [s * 0.192, 0.049, 0.083],
        ],
        0.037,
        0.046,
        1.15,
      );
    }
  } else if (style !== 'curly') {
    const side = style === 'side';
    if (collectible) {
      oval(head, tint(hair, 1.15), -0.012, cy + 0.159, -0.005, 0.172, 0.096, 0.158, 0.085);
      curl(
        [
          [0.13, 0.198, 0.044],
          [0.065, 0.19, 0.135],
          [-0.009, 0.143, 0.184],
          [-0.078, 0.078, 0.167],
        ],
        0.047,
        0.044,
        1.19,
      );
      curl(
        [
          [0.07, 0.21, 0.06],
          [-0.025, 0.197, 0.132],
          [-0.082, 0.158, 0.164],
          [-0.143, 0.075, 0.125],
        ],
        0.037,
        0.042,
        1.48,
      );
      curl(
        [
          [0.125, 0.158, 0.012],
          [0.079, 0.188, 0.133],
          [0.034, 0.145, 0.187],
          [-0.006, 0.08, 0.17],
        ],
        0.04,
        0.038,
        1.34,
      );
      curl(
        [
          [-0.08, 0.16, 0.07],
          [-0.015, 0.207, 0.078],
          [0.063, 0.209, 0.081],
          [0.13, 0.139, 0.042],
        ],
        0.046,
        0.043,
        1.22,
      );
      curl(
        [
          [0.055, 0.208, 0.067],
          [-0.043, 0.184, 0.126],
          [-0.12, 0.135, 0.163],
          [-0.175, 0.036, 0.113],
        ],
        0.051,
        0.044,
        1.08,
      );
      curl(
        [
          [0.023, 0.199, 0.09],
          [0.091, 0.164, 0.139],
          [0.14, 0.122, 0.143],
          [0.173, 0.058, 0.105],
        ],
        0.047,
        0.052,
        1.25,
      );
    }
    for (let i = 0; i < (collectible && !side ? 2 : 4); i++) {
      const x = 0.159 - i * 0.067;
      curl(
        [
          [x * 0.57, 0.181, -0.109],
          [x * 0.68, (collectible ? 0.192 : 0.217) - i * 0.002, 0.027],
          [x - 0.039, 0.17, 0.123],
          [
            x - (side ? 0.149 : 0.094),
            (collectible ? 0.115 : 0.095) + 0.025 * Math.sin(i * 4),
            0.168 - 0.029 * Math.abs(i - 1),
          ],
        ],
        0.058,
        0.06,
        1.05 + 0.07 * (i % 2),
      );
    }
    for (const s of [-1, 1]) {
      curl(
        [
          [s * 0.05, 0.209, 0.024],
          [s * 0.142, 0.152, 0.078],
          [s * 0.181, 0.103, 0.074],
          [s * 0.191, -0.006, 0.071],
        ],
        0.045,
        0.064,
        1.02,
      );
      curl(
        [
          [s * 0.066, 0.2, -0.019],
          [s * 0.153, 0.137, -0.107],
          [s * 0.18, 0.06, -0.114],
          [s * 0.182, -0.04, -0.089],
        ],
        0.049,
        0.056,
        1.09,
      );
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.069;
      curl(
        [
          [x * 0.55, 0.197, 0],
          [x * 0.83, 0.156, -0.119],
          [x, 0.058, -0.182 + i * i * 0.012],
          [x * 0.78, -0.104, -0.153 + i * i * 0.01],
        ],
        0.059,
        0.047,
        1.06 + 0.036 * Math.sin(i * 3.8),
      );
    }
  }
}

export function mitten(hand, x, s, skin, form, oval, tint) {
  form(hand, skin, x, 0, [
    [0.590, 0, 0.001, 0.013],
    [0.596, 0.023, 0.045, 0.012],
    [0.61, 0.035, 0.054, 0.008],
    [0.641, 0.038, 0.056, 0.006],
    [0.666, 0.039, 0.05, 0.003],
    [0.687, 0.034, 0.039],
    [0.714, 0.039, 0.04],
    [0.72, 0],
  ]);
  // 四指分节收尖，食指靠拇指，指尖微微向掌心收。
  for (let i = 0; i < 4; i++) {
    const len = [.037, .042, .039, .032][i], z = .05 - i * .026;
    oval(hand, skin, x - s*.003, .611 - len*.67, z, .020, len, .014, -s*.13, 0, (i-1.6)*.07);
    oval(hand, tint(skin,.96), x - s*.014, .621 - len*1.64, z, .015, len*.54, .012, -s*.54);
  }
  oval(hand, skin, x - s * 0.025, 0.637, 0.048, 0.024, 0.05, 0.023, -s * 0.36, 0, -0.48);
  oval(hand, skin, x - s * 0.038, 0.609, 0.065, 0.018, 0.023, 0.018, 0, 0, -0.3);
  form(hand, tint(skin, 0.86), x, 0, [
    [0.682, 0.034, 0.041],
    [0.685, 0.036, 0.042],
    [0.689, 0.035, 0.041],
  ]);
}

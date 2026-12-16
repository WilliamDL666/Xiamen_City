// 食材模型在本次开灶内按品种复用。小件合并成一个带顶点色的几何体，入锅和出锅都移动同一份食材。
const tau = Math.PI * 2;
const { cos, sin } = Math;
export function kitchenFood(kit) {
  const { T, V, mats, geos, mesh, group, ball, block, ring, stick, lathe, mat } = kit;
  const models = new Map();
  const glaze = new T.MeshPhongMaterial({
    vertexColors: true,
    specular: 0x3d2819,
    shininess: 44,
    side: T.DoubleSide,
  });
  mats.set('glaze', glaze);
  function bake(root) {
    root.updateMatrixWorld(true);
    const pos = [],
      color = [],
      normal = [],
      ix = [],
      v = V(),
      n = V();
    root.traverse((o) => {
      if (!o.isMesh) return;
      const geo = o.geometry,
        attr = geo.attributes,
        base = pos.length / 3;
      const nm = new T.Matrix3().getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < attr.position.count; i++) {
        v.fromBufferAttribute(attr.position, i).applyMatrix4(o.matrixWorld);
        n.fromBufferAttribute(attr.normal, i).applyMatrix3(nm).normalize();
        const col = o.material.color;
        const shadow = 0.81 + 0.19 * Math.max(0, n.y) + 0.044 * sin(v.x * 114 + v.z * 56);
        pos.push(v.x, v.y, v.z);
        normal.push(n.x, n.y, n.z);
        color.push(col.r * shadow, col.g * shadow, col.b * shadow);
      }
      if (geo.index) for (const i of geo.index.array) ix.push(i + base);
      else for (let i = 0; i < attr.position.count; i++) ix.push(i + base);
    });
    const g = new T.BufferGeometry();
    for (const [key, arr] of [
      ['position', pos],
      ['normal', normal],
      ['color', color],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(arr, 3));
    g.setIndex(ix);
    geos.add(g);
    return g;
  }
  function curve(p, c, points, w, segments = 20) {
    const path = new T.CatmullRomCurve3(points.map((pt) => V(...pt)));
    return mesh(p, new T.TubeGeometry(path, segments, w, 6, false), c);
  }
  function food(name) {
    const p = new T.Group();
    if (name.startsWith('noodle')) {
      const type = +name.slice(-1),
        shade = [
          [0xf3ba38, 0xffde70],
          [0xfff7df, 0xffe4ac],
          [0xe9c397, 0xffe8c1],
        ][type];
      const count = type ? 13 : 10;
      ball(p, shade[0], 0, -0.047, 0, 0.72, 0.253, 0.68);
      for (let j = 0; j < count; j++) {
        const a = j * 2.392;
        const points = Array.from({ length: 28 }, (_, i) => {
          const t = i * 0.555 + a,
            r = 0.633 - (0.394 * i) / 27 + 0.116 * cos(2 * t + a);
          return [
            r * cos(t) + 0.13 * sin(a),
            0.038 + (0.166 * i) / 27 + 0.057 * sin(t * 3 + a) + 0.038 * cos(t * 2.3 + j),
            r * sin(t) + 0.143 * cos(a),
          ];
        });
        curve(p, shade[j % 2], points, [0.044, 0.027, 0.017][type], 52);
      }
      for (let j = 0; j < 5; j++) {
        const a = j * 2.399;
        curve(
          p,
          shade[(j + 1) % 2],
          Array.from({ length: 15 }, (_, i) => {
            const t = (i / 14) * 6.28,
              r = 0.132 + 0.112 * sin(a + t * 2);
            return [r * cos(t) + 0.118 * sin(a), 0.182 + 0.063 * sin(t * 2 + a), r * sin(t) + 0.118 * cos(a)];
          }),
          [0.041, 0.026, 0.016][type],
          22,
        );
      }
    } else if (name === 'shrimp') {
      const shell = 0xf56629,
        apricot = 0xffac65;
      for (let i = 0; i <= 8; i++) {
        const t = i * 0.433 - 0.51,
          d = 0.193 - i * 0.009;
        const o = ball(p, i % 2 ? apricot : shell, 0.53 * cos(t), 0.043, 0.53 * sin(t), d, 0.97 * d, d * 1.25);
        o.rotation.y = -t;
        if (i < 7) {
          const band = group(p, 0.53 * cos(t + 0.197), 0.04, 0.53 * sin(t + 0.197));
          band.rotation.y = -t - 0.197;
          ball(band, 0xffdbac, 0, 0, 0, d * 0.915, d * 0.918, 0.069);
        }
      }
      for (const sign of [-1, 1]) {
        ball(p, shell, -0.53 + sign * 0.082, 0.034, -0.041, 0.096, 0.07, 0.17).rotation.y = -sign * 0.65;
        ball(p, 0x3f1b14, 0.407 + sign * 0.079, 0.217, -0.344, 0.035, 0.041, 0.036);
        curve(
          p,
          apricot,
          [
            [0.44, 0.072, -0.362],
            [0.25, 0.048, -0.576],
            [0, 0.062, -0.57 + sign * 0.12],
            [-0.211, 0.032, -0.51 + sign * 0.15],
          ],
          0.015,
          10,
        );
      }
    } else if (name === 'squid' || name === 'intestine') {
      const squid = name === 'squid';
      const cream = squid ? 0xffecd8 : 0xffc57e;
      lathe(
        p,
        cream,
        [
          [0.391, -0.158],
          [0.556, -0.171],
          [0.635, -0.109],
          [0.66, 0.126],
          [0.57, 0.197],
          [0.418, 0.194],
          [0.362, 0.138],
          [0.354, -0.105],
          [0.391, -0.158],
        ],
        28,
      );
      ring(p, squid ? 0xdd977f : 0x9d5d32, 0.044, 0.646, 0.036);
      if (!squid)
        for (let i = 0; i < 11; i++) {
          const a = (i * tau) / 11;
          ball(p, 0xc7773b, 0.378 * sin(a), 0.106, 0.378 * cos(a), 0.134, 0.08, 0.124);
        }
    } else if (name === 'blood' || name === 'tofu') {
      const tofu = name === 'tofu';
      const c = tofu ? 0xffda86 : 0x8e3425,
        d = tofu ? 0xc57626 : 0x68211d;
      block(p, c, 0, 0.037, 0, 1.08, 0.568, 0.956);
      block(p, d, 0, -0.228, 0, 1.093, 0.084, 0.964);
      if (tofu)
        for (let i = 0; i < 25; i++)
          ball(p, 0xda8b30, 0.483 * sin(i * 7.26), 0.323, 0.423 * cos(i * 4.1), 0.03, 0.01, 0.026);
    } else if (name === 'fishball') {
      ball(p, 0xffefcc, 0, 0.094, 0, 0.658, 0.627, 0.633);
      for (let i = 0; i < 4; i++) {
        const x = 0.336 * sin(i * 5),
          z = 0.314 * cos(i * 2.4);
        ball(p, 0x719a48, x, 0.088 + Math.sqrt(0.395 - x * x - z * z), z, 0.052, 0.025, 0.052);
      }
    } else if (name === 'liver' || name === 'pork') {
      const pork = name === 'pork';
      const c = pork ? 0xed8e76 : 0x923735;
      ball(p, c, 0, 0, 0, 0.825, 0.127, 0.446);
      for (const k of [-1, 1])
        curve(
          p,
          pork ? 0xffdec8 : 0xbc5644,
          [
            [-0.71, 0.057, 0.105 * k],
            [-0.332, 0.094, 0.133 * k],
            [0.052, 0.111, 0.087 * k],
            [0.5, 0.076, 0.212 * k],
            [0.68, 0.069, 0.084 * k],
          ],
          pork ? 0.045 : 0.019,
          10,
        );
    } else if (name === 'greens' || name === 'seaweed') {
      const green = name === 'greens';
      for (let i = 0; i < 3; i++) {
        const l = group(p);
        l.rotation.y = 0.7 * (i - 1);
        ball(
          l,
          green ? [0x729f25, 0x45832f, 0x8ab238][i] : 0x293923,
          0,
          0.06 * i,
          -0.151,
          0.304,
          0.095,
          0.57,
        ).rotation.x = 0.21;
        if (green) stick(l, 0xc3d754, [0, 0.04 + 0.06 * i, 0.548], [0, 0.18 + 0.06 * i, -0.466], 0.039, 0.022);
      }
    } else if (name === 'clam') {
      for (const sign of [-1, 1]) {
        const shell = group(p, 0, 0.017, 0);
        shell.rotation.x = sign * 0.391;
        ball(shell, 0x744532, 0, 0.02, sign * 0.372, 0.59, 0.133, 0.462);
        ball(shell, 0xffead2, 0, 0.092, sign * 0.366, 0.536, 0.099, 0.39);
      }
      ball(p, 0xf6b261, 0, 0.158, 0.18, 0.34, 0.138, 0.254);
    } else if (name === 'tomato') {
      ball(p, 0xc72a0d, 0, 0.032, 0, 0.799, 0.327, 0.496);
      ball(p, 0xf85a26, 0, 0.163, 0, 0.702, 0.261, 0.382);
      for (const d of [-1, 1]) {
        ball(p, 0xe23816, 0.23 * d, 0.312, 0, 0.24, 0.115, 0.209);
        for (let i = 0; i < 5; i++)
          ball(p, 0xffc869, d * (0.25 + 0.119 * sin(i * 1.26)), 0.427, 0.125 * cos(i * 1.26), 0.042, 0.019, 0.046);
      }
    } else if (name === 'egg') {
      for (let i = 0; i < 8; i++) {
        const a = i * 2.39,
          r = 0.47 * Math.sqrt(i / 8);
        ball(
          p,
          [0xf2af24, 0xffdf6e, 0xffca37][i % 3],
          r * sin(a),
          0.129 * cos(a),
          r * cos(a),
          0.39,
          0.228,
          0.311,
        ).rotation.z = 0.18 * sin(i);
      }
    } else if (name === 'onion') {
      for (let i = 0; i < 33; i++) {
        const a = i * 2.39,
          r = 0.693 * Math.sqrt(i / 33);
        block(
          p,
          [0x74af36, 0x238631, 0x96da57][i % 3],
          r * sin(a),
          0.141 * (1 - r) + 0.05 * cos(a),
          r * cos(a),
          0.15,
          0.13,
          0.171,
        ).rotation.set(a * 0.77, a, 0.3);
      }
    }
    return bake(p);
  }
  function serving(parent, name, x = 0, y = 0, z = 0, scale = 1) {
    if (!models.has(name)) models.set(name, food(name));
    const node = mesh(parent, models.get(name), glaze, x, y, z);
    node.scale.setScalar(scale);
    return node;
  }
  function liquid(parent, r, y) {
    const uniforms = {
      time: { value: 0 },
      base: { value: new T.Color(0xa1340c) },
      oil: { value: new T.Color(0xff9f27) },
    };
    const shader = new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec2 p;
      void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p; uniform float time; uniform vec3 base,oil;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54);}
      float noise(vec2 p){
        vec2 q=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        return mix(mix(hash(q),hash(q+vec2(1.,0.)),u.x),mix(hash(q+vec2(0.,1.)),hash(q+1.),u.x),u.y);
      }
      void main(){
        vec2 uv=p*6.; vec2 swirl=vec2(sin(uv.y*.9+time*.68),cos(uv.x*.9-time*.69));
        float f=noise(uv+swirl)+.32*noise(uv*3.7+swirl*.8)+.07*noise(uv*13.);
        float edge=length(p);
        vec3 c=mix(base,oil,.04+.54*smoothstep(.59,1.21,f)+.25*smoothstep(.874,.98,edge));
        c+=vec3(.29,.154,.049)*pow(max(0.,1.-abs(f-.91)*7.),4.);
        c*=1.-.38*smoothstep(.918,1.,edge);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    });
    mats.set(shader.uuid, shader);
    const node = mesh(parent, new T.CircleGeometry(r, 72), shader, 0, y);
    node.rotation.x = -Math.PI / 2;
    return { node, uniforms };
  }
  return { serving, curve, bake, liquid };
}

// 蒸鱼在长盘上侧卧。不同鱼种沿用各自的体型、背色、鳍色和斑纹。
export function steamedFish(kit, tools, parent, id) {
  const { T, group, mesh, ball, mat, mats } = kit;
  const { curve } = tools;
  const styles = {
    pomfret: [0.366, 0x738494, 0x89919e],
    huangqi: [0.287, 0x668289, 0xdfac3b],
    heidiao: [0.314, 0x434852, 0x626674],
    luyu: [0.209, 0x637579, 0x686f63],
    xiaohuangyu: [0.227, 0xb38a42, 0xe6b751],
    majiao: [0.199, 0x325a72, 0x5e8097],
    shiban: [0.289, 0x876d48, 0x885c44],
    daiyu: [0.119, 0x6b92a9, 0x8098ac],
    huyu: [0.304, 0x734832, 0xba6430],
    zhendiao: [0.296, 0xcb6553, 0xfb876a],
    jingu: [0.352, 0xa88736, 0xe4a948],
  };
  const [wide, backColor, fin] = styles[id] || styles.pomfret;
  const fish = group(parent, -0.064, 0.241, 0),
    garnish = group(fish);
  const grey = new T.Color(backColor),
    belly = new T.Color(0xf4e0c3),
    pos = [],
    idx = [],
    colors = [];
  const around = 24;
  for (let j = 0; j <= 34; j++) {
    const t = j / 34,
      x = -0.709 + t * 1.31,
      q = Math.sqrt(Math.max(0, Math.sin(t * Math.PI))) * (1.13 - t * 0.34);
    for (let k = 0; k <= around; k++) {
      const a = (k * tau) / around,
        z = Math.cos(a);
      pos.push(x, 0.134 * Math.sin(a) * q, (0.037 + wide * q) * z);
      const stripe =
        (id === 'jingu' || id === 'shiban' || id === 'huyu' || id === 'luyu') &&
        j > 8 &&
        k % 2 &&
        j % 3 === 1 &&
        z < 0.45;
      const col = grey
        .clone()
        .lerp(belly, Math.max(0, z + 0.416))
        .multiplyScalar(stripe ? 0.48 : 0.96 - 0.078 * Math.cos(3 * j + k));
      colors.push(col.r, col.g, col.b);
      if (j && k) {
        const i = j * (around + 1) + k;
        idx.push(i - around - 2, i - 1, i, i - around - 2, i, i - around - 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const skin = new T.MeshPhongMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    shininess: 33,
    specular: 0x473d33,
  });
  mats.set('fish-skin', skin);
  mesh(fish, geo, skin);
  for (const sign of [-1, 1]) {
    ball(fish, fin, 0.727, 0, sign * wide * 0.274, 0.208, 0.039, wide * 0.237).rotation.y = -sign * 0.527;
    ball(fish, fin, 0.015, 0, sign * wide * 0.871, 0.29, 0.037, wide * 0.304).rotation.y = -sign * 0.224;
    for (let i = 0; i < 4; i++)
      curve(
        fish,
        0xffe0ac,
        [
          [0.594, 0.028, 0],
          [0.711, 0.039, sign * wide * (0.117 + i * 0.069)],
          [0.831, 0.032, sign * wide * (0.222 + i * 0.112)],
        ],
        0.004,
        6,
      );
  }
  const eye = mat(0x24313a, 63).clone();
  mats.set(eye.uuid, eye);
  // 鳃盖、唇线和鳍条贴着鱼身，眼色随火候改变。
  curve(
    fish,
    0x696058,
    [
      [-0.668, 0.072, -0.019],
      [-0.642, 0.082, 0.027],
      [-0.6, 0.093, 0.043],
    ],
    0.008,
    9,
  );
  curve(
    fish,
    fin,
    [
      [-0.446, 0.104, -wide * 0.452],
      [-0.381, 0.125, 0.026],
      [-0.46, 0.111, wide * 0.487],
    ],
    0.008,
    11,
  );
  ball(fish, fin, -0.522, 0.116, -wide * 0.209, 0.055, 0.031, 0.053);
  ball(fish, eye, -0.522, 0.133, -wide * 0.209, 0.032, 0.021, 0.034);
  ball(fish, 0xffffff, -0.535, 0.154, -wide * 0.226, 0.009, 0.005, 0.009);
  for (const x of [-0.184, 0.027, 0.244]) {
    curve(
      fish,
      0xbb8864,
      [
        [x - 0.076, 0.124, -wide * 0.52],
        [x, 0.138, 0.01],
        [x + 0.067, 0.11, wide * 0.49],
      ],
      0.012,
      11,
    );
    curve(
      fish,
      0xffefcc,
      [
        [x - 0.068, 0.123, -wide * 0.52],
        [x + 0.017, 0.138, 0.01],
        [x + 0.08, 0.11, wide * 0.49],
      ],
      0.009,
      11,
    );
  }
  for (let j = 0; j < 9; j++) {
    const z = 0.081 * cos(j * 2.45);
    curve(
      garnish,
      [0x58a331, 0xf8c857, 0x357c39, 0xd84921][j % 4],
      [
        [-0.266 + 0.129 * sin(j), 0.157, z + 0.058 * sin(j * 3)],
        [0.044, 0.203 + 0.034 * sin(j * 4), z],
        [0.239 + 0.094 * cos(j * 1.3), 0.124, z + 0.128 * sin(j)],
      ],
      0.011,
      10,
    );
  }
  const sauce = ball(parent, 0x8f5223, 0.016, 0.13, 0, 0.731, 0.019, 0.409);
  return (state, q) => {
    eye.color.setHex(q < 0.79 ? 0x24313a : 0xe9ede8);
    skin.color.setScalar(Math.max(0.39, Math.min(1, 0.748 + 0.33 * q, 1.91 - q * 0.703)));
    garnish.visible = state.act.k === 'season' || q > 0.74;
    sauce.visible = true;
    const seasoned = state.act.k === 'season' && !!(state.se.cnt.oil || state.se.cnt.soy);
    sauce.material.color.setHex(seasoned ? 0x8f5223 : 0xf2cd89);
  };
}

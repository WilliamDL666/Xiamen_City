// 搪胶头像。把肤色渐变、眼睛反光和发束的颜色烘入顶点，无独立透明贴片。
import {faceProfile} from './figure_profiles.js?v=969';
export const collectible = !/[?&](figure803|figure812)\b/.test(globalThis.location?.search || '');
const { sin, cos, PI, exp, sqrt, abs } = Math;
export function portrait(T, head, L, skin, hair, cy, fw, add, oval, tube, tint, eyeBand = () => {}) {
  const ink = '#30212a',
    lip = '#963c36',
    black = '#231821',
    blush = new T.Color('#ff7d75');
  const {radii,height,spacing,width}=faceProfile(L.face);
  fw=width;
  const lobes = (x, y) => exp(-((abs(x) - .111*width) ** 2 / 0.0018 + (y + 0.077) ** 2 / 0.00032));
  function front(x, y) {
    const [rx, rz, offset] = radii(Math.asin(T.MathUtils.clamp(y / (y<0?height:.197), -1, 1)));
    return offset + rz * sqrt(Math.max(0.01, 1 - (x / rx) ** 2));
  }
  // 纬线在脸颊加密，鼻尖和眉弓保留柔和过渡。
  const geo = new T.BufferGeometry(),
    xyz = [],
    rgb = [],
    idx = [],
    N = 36,
    rows = 24;
  const color = new T.Color(), whiskers=new T.Color(hair);
  for (let i = 0; i <= rows; i++) {
    const r = i / rows - 0.5,
      v = PI * (0.68 * r + 1.28 * r * r * r),
      y = (v<0?height:.197) * sin(v),
      [rx, rz, off] = radii(v);
    for (let j = 0; j < N; j++) {
      const u = (j / N) * PI * 2,
        x = rx * sin(u),
        z = off + rz * cos(u);
      xyz.push(x, cy + y, z);
      const cheek = cos(u) > 0 ? lobes(x, y) : 0;
      color.copy(skin).multiplyScalar(0.938 + 0.063 * cos(u) + 0.041 * sin(v));
      color.lerp(blush, L.blush ? 0.74 * cheek : 0);
      if(L.stubble&&z>-.035){
        const boundary=.123-.091*Math.pow(Math.min(1,Math.abs(x)/.195),2)+.012*Math.cos(28*x);
        const beard=T.MathUtils.smoothstep(-y-boundary,-.013,.015);
        color.lerp(whiskers,beard*(.32+.25*Math.abs(x)/.2));
      }
      if (z > 0)
        color.multiplyScalar(1 - 0.085 * exp(-((abs(x) - 0.073) ** 2 / 0.00077 + (y + 0.024) ** 2 / 0.00081)));
      rgb.push(color.r, color.g, color.b);
      const a = i * N + j,
        b = i * N + ((j + 1) % N);
      if (i < rows) idx.push(a, b, a + N, b, b + N, a + N);
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  add(geo, skin, head);
  // 弧形笔触两端收尖，顺着脸部曲率贴合。眼角、眉峰分别使用独立斜率。
  const line = (c, path, r) => {
    const pts = path.map(([x, y, z = 0]) => new T.Vector3(x, cy + y, front(x, y) + 0.0026 + z));
    const arc = new T.CatmullRomCurve3(pts),
      g = new T.TubeGeometry(arc, 10, r, 6, false),
      p = g.attributes.position;
    for (let i = 0; i <= 10; i++) {
      const pt = arc.getPointAt(i / 10),
        f = Math.min(1, sqrt(Math.max(0, sin((i * PI) / 10))) * 1.25);
      for (let j = 0; j <= 6; j++) {
        const k = i * 7 + j;
        p.setXYZ(k, pt.x + (p.getX(k) - pt.x) * f, pt.y + (p.getY(k) - pt.y) * f, pt.z + (p.getZ(k) - pt.z) * f);
      }
    }
    g.computeVertexNormals();
    add(g, c, head);
  };
  const eye = L.eyes,
    br = L.brows;
  for (const s of [-1, 1]) {
    const x = s * 0.075 * spacing,
      y = -0.024,
      z = front(x, y),
      yaw = s * 0.375;
    const ear = s * radii(Math.asin(-.043/height))[0] * .985;
    oval(head, skin, ear, cy - 0.043, 0.056, 0.035, 0.047, 0.036, -s * 0.12);
    oval(
      head,
      new T.Color(skin).lerp(blush, 0.34),
      ear + s * 0.009,
      cy - 0.045,
      0.084,
      0.016,
      0.025,
      0.009,
      0,
      s * 0.26,
    );
    const curve = (v, w, h, slant = 0, dz = 0) =>
      [-1, -0.5, 0, 0.5, 1].map((t) => [x + s * w * t, v + h * (1 - t * t) + slant * t, dz]);
    eyeBand(true);
    if (eye === 'smile' || eye === 'sleepy') {
      line(black, curve(y - 0.004, 0.03, eye === 'smile' ? 0.017 : -0.007, -0.002), 0.0054);
    } else {
      const big = ['round', 'big'].includes(eye),
        lash = eye === 'lash',
        rx = eye==='calm'?.035:big ? 0.034 : lash ? 0.031 : 0.029,
        ry = eye==='calm'?.019:big ? 0.037 : lash ? 0.033 : eye==='cat'?.026:.031;
      const roll = eye==='calm'?.03*s:eye === 'cat' ? 0.18 * s : eye === 'droop' ? -0.27 * s : 0;
      // 虹膜分层贴在弧形眼白上，外眼角和发梢一样收尖，避开突出的球状眼球。
      const shape = new T.BufferGeometry(), pos=[], rgb=[], faces=[];
      const bands=[[.0,'#261627'],[.50,'#231729'],[.55,'#4d2630'],[.79,'#83452a'],[.87,'#37212d'],[.92,'#30202b'],[.94,'#fff0da'],[1,'#fffaf4']];
      const rimTone=new T.Color(eye==='calm'?'#ce755e':'#f49b4c');
      for (let row=0;row<bands.length;row++){
        const [r,hex]=bands[row];
        for(let j=0;j<24;j++){
          const a=j*PI/12, u=cos(a)*r, v=sin(a)*r;
          const px=x+u*rx*1.14, py=y+v*ry+roll*u*.028+0.004*u*s;
          const cl=new T.Color(hex);
          if(row===2||row===3)cl.lerp(rimTone,Math.max(0,-v)*.82);
          pos.push(px,cy+py,front(px,py)+.005+.007*(1-r*r));rgb.push(cl.r,cl.g,cl.b);
          if(row){const k=row*24+j,b=row*24+(j+1)%24;faces.push(k-24,k,b,b,b-24,k-24)}
        }
      }
      shape.setAttribute('position',new T.Float32BufferAttribute(pos,3));shape.setAttribute('color',new T.Float32BufferAttribute(rgb,3));shape.setIndex(faces);shape.computeVertexNormals();add(shape,ink,head);
      for(const [u,h,r] of [[-.012,.014,.008],[.012,-.012,.0035],[.002,.02,.003]]){
        oval(head,'#fffef5',x+u,cy+y+h*.81,front(x+u,y+h*.81)+.013,r*.83,r*.79,.003,0,yaw);
      }
      line(ink,[-1,-.82,-.52,0,.5,.86,1.19].map(t=>[x+rx*t*s*1.12,y+ry*sqrt(Math.max(0,1-.91*t*t))+.004*t+roll*t*s*.026+(t>1?.016:0),.005]),lash?.006:.0045);
      if (lash || eye === 'cat') {
        line(ink, curve(y + 0.014, rx + 0.006, 0.013, 0.004, 0.006), 0.0047);
        line(
          ink,
          [
            [x + s * 0.017, y + 0.024, 0.006],
            [x + s * 0.028, y + 0.021, 0.004],
            [x + s * 0.038, y + 0.028, 0],
          ],
          0.004,
        );
      }
    }
    eyeBand(false);
    if (br !== 'none') {
      const tone = new T.Color(hair).lerp(new T.Color('#3d2520'), 0.52);
      line(
        tone,
        curve(
          0.032,
          br === 'short' ? 0.027 : 0.035,
          br === 'arch' ? 0.012 : 0.007,
          br === 'sharp' ? 0.012 : br === 'worried' ? -0.011 : -0.003,
        ),
        br === 'thick' ? 0.0103 : br === 'arch' ? 0.0052 : 0.0078,
      );
    }
    if (L.freckles)
      for (const [u, v] of [
        [0.099, -0.06],
        [0.121, -0.054],
        [0.115, -0.073],
        [0.134, -0.067],
      ]) {
        const px = s * u * fw;
        oval(head, '#b96e51', px, cy + v, front(px, v) + 0.001, 0.0036, 0.0036, 0.0036);
      }
  }
  oval(
    head,
    new T.Color(skin).lerp(blush, 0.13),
    0,
    cy - 0.059,
    front(0, -0.059) - 0.001,
    0.012,
    0.009,
    0.007,
  );
  const m = L.mouth;
  if (['grin', 'tongue', 'o'].includes(m)) {
    const z = front(0, -0.096);
    oval(head, '#84352f', 0, cy - 0.096, z + 0.001, m === 'o' ? 0.014 : 0.031, 0.019, 0.007, 0, 0, 0.43);
    if (m === 'tongue') oval(head, '#f58081', 0, cy - 0.105, z + 0.005, 0.019, 0.011, 0.004, 0, 0, 0.48);
    if (m === 'grin') oval(head, '#fff9ea', 0, cy - 0.09, z + 0.008, 0.027, 0.009, 0.004, 0, 0, 0.45);
  } else {
    line(
      lip,
      [-1, -0.5, 0, 0.5, 1].map((t) => [
        t * 0.036,
        -0.097 + (m === 'flat' ? 0 : m === 'cat' ? -sin(PI * abs(t)) * 0.009 : 0.013 * t * t),
      ]),
      0.0042,
    );
  }
}

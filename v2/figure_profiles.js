// 脸颊、下颌、下巴轮廓共用同一条曲线，供角色网格、五官定位和捏脸缩略图取样。
// 保留发际线的尺寸。下半张脸的高度可以独立变化。
const forms = {
  isle: ['海岛少女', .985, .212, .018, -.125, .014, .028, 1.16],
  sculpt: ['棱角脸', 0.911, 0.22, 0.022, -0.122, 0.087, 0.036, 0.99],
  round: ['圆脸', 1, 0.197, 0.061, -0.032, 0, 0.013, 1],
  oval: ['鹅蛋脸', 0.93, 0.212, 0.024, -0.131, 0.017, 0.029, 0.96],
  square: ['方脸', 1.002, 0.209, 0.018, -0.021, 0.157, 0.024, 1.02],
  heart: ['瓜子脸', 0.958, 0.212, 0.029, -0.191, -0.027, 0.033, 0.98],
  bun: ['团子脸', 1.016, 0.169, 0.099, 0.04, 0.08, 0.009, 1.055],
  pear: ['梨形脸', 0.94, 0.197, 0.045, 0.212, 0.045, 0.018, 1.008],
  kite: ['菱形脸', 0.963, 0.206, 0.143, -0.196, -0.095, 0.024, 0.96],
  long: ['长圆脸', 0.901, 0.229, 0.031, 0.006, 0.021, 0.022, 0.94],
  soft: ['短方脸', 0.987, 0.178, 0.012, 0.184, 0.204, 0.012, 1.015],
};
export const faceNames = Object.fromEntries(Object.entries(forms).map(([id, f]) => [id, f[0]]));
export function faceProfile(id) {
  const [, width, height, cheek, jaw, corner, chin, spacing] = forms[id] || forms.round;
  function radii(v) {
    const t = Math.sin(v),
      w = Math.cos(v),
      q = Math.max(-t, 0);
    const fullness = Math.exp(-(((t + (id === 'kite' ? 0.19 : 0.37)) / (id === 'kite' ? 0.19 : 0.32)) ** 2));
    const edge = corner * Math.exp(-(((q - 0.78) / 0.212) ** 2));
    const base = 0.198 * width * w * (1 + cheek * fullness + jaw * q + edge);
    return [base, 0.189 * w * (1 + 0.029 * fullness + 0.035 * edge), chin * q];
  }
  return { width, height, spacing, radii };
}
export function faceStamp(id) {
  const f = faceProfile(id),
    xy = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2,
      t = Math.sin(a);
    const x = 30 + Math.sign(Math.cos(a)) * f.radii(Math.asin(t))[0] * 114;
    const y = 30 - t * (t > 0 ? 0.197 : f.height) * 114;
    xy.push(x.toFixed(1) + ',' + y.toFixed(1));
  }
  return `<svg width="38" height="38" viewBox="0 0 60 60" aria-hidden="true"><polygon points="${xy.join(' ')}" fill="#ffdeb2" stroke="#8b5439" stroke-width="2.25" stroke-linejoin="round"/><g fill="#623e38"><ellipse cx="21" cy="32" rx="2.6" ry="3.4"/><ellipse cx="39" cy="32" rx="2.6" ry="3.4"/></g><path d="M26 39q4 4 8 0" fill="none" stroke="#994d3f" stroke-width="2.4" stroke-linecap="round"/></svg>`;
}

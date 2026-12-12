// 检票队和进出车门的旅客共用低面数轮廓。身体与固定配件分开，以实例色区分外套。
export function traveler(T, merge) {
  const sphere = (w, h, d, x, y, z, cap = Math.PI, n = 7) =>
    new T.SphereGeometry(1, n, 4, 0, Math.PI * 2, 0, cap).scale(w, h, d).translate(x, y, z).toNonIndexed();
  const body = sphere(0.227, 0.331, 0.153, 0, 1.006, 0);
  const parts = [];
  function add(geo, c) {
    const col = new T.Color(c),
      arr = new Float32Array(geo.attributes.position.count * 3);
    for (let k = 0; k < arr.length; k += 3) col.toArray(arr, k);
    geo.setAttribute('color', new T.BufferAttribute(arr, 3));
    geo.deleteAttribute('uv');
    parts.push(geo);
  }
  add(sphere(0.252, 0.231, 0.223, 0, 1.503, 0), '#efbd95');
  add(sphere(0.269, 0.23, 0.244, 0, 1.55, -0.026, 1.533), '#40312a');
  add(sphere(0.245, 0.176, 0.136, 0, 1.487, -0.113), '#40312a');
  for (let d of [-1, 1]) {
    add(sphere(0.077, 0.367, 0.098, d * 0.105, 0.406, 0, Math.PI, 6), '#27354b');
    add(sphere(0.091, 0.091, 0.136, d * 0.105, 0.095, 0.047, Math.PI, 6), '#47463f');
    add(sphere(0.065, 0.228, 0.09, d * 0.226, 1.001, 0, Math.PI, 6), '#d4d7d0');
    add(sphere(0.056, 0.064, 0.057, d * 0.225, 0.782, 0.016, Math.PI, 6), '#e8b48d');
    add(sphere(0.027, 0.041, 0.021, d * 0.097, 1.491, 0.206, Math.PI, 6), '#2e2018');
  }
  add(sphere(0.043, 0.017, 0.019, 0, 1.427, 0.211, Math.PI, 6), '#a64f47');
  add(sphere(0.174, 0.229, 0.092, 0, 1.007, -0.139), '#674434');
  return { body, rest: merge(parts) };
}

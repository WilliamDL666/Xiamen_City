// 邮轮原创艺术与近景陈设。与原船共用坐标、楼层显隐，静态物件按区域和材质合批。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function makeCruiseDecor(ctx, groups, obstacles) {
  if (/[?&]oldcruisedecor(?:&|$)/.test(location.search)) return {ready: Promise.resolve(), pictures: [], batches: 0};
  const T = ctx.THREE, buckets = new Map(), pictures = [], textures = {}, loader = new T.TextureLoader();
  const material = (color, glow = 0) => {const m = new T.MeshStandardMaterial({color, roughness: .7, envMapIntensity: .15, emissive: color, emissiveIntensity: glow}); m.userData.toy = true; return m;};
  const brass = material('#b8995d', .1), walnut = material('#654632', .08), ivory = material('#e6dcc6', .12), navy = material('#233f50', .1), leaf = material('#426c53', .1), terracotta = material('#ae7557', .1), lamp = material('#ffe4b0', .85);
  const ready = Promise.all(['gulangyu_coast', 'seaside_botanical'].map(async key => {const texture = await loader.loadAsync('../assets/textures/cruise/' + key + '.jpg?v=1012'); texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = Math.min(4, ctx.renderer?.capabilities.getMaxAnisotropy() || 1); textures[key] = texture;}));
  const arts = Object.fromEntries(['gulangyu_coast', 'seaside_botanical'].map(key => [key, material('#ffffff', .3)]));
  ready.then(() => {for (const [key, m] of Object.entries(arts)) {m.map = m.emissiveMap = textures[key]; m.needsUpdate = true;}});
  let parent, matrix = new T.Matrix4();
  const place = (name, X, Y, z, angle = 0) => {parent = groups.get(name); matrix.compose(new T.Vector3(X, z, -Y), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), angle), new T.Vector3(1, 1, 1));};
  const put = (m, geo) => {let by = buckets.get(parent); if (!by) buckets.set(parent, by = new Map()); let a = by.get(m); if (!a) by.set(m, a = []); if (!geo.attributes.uv) geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); geo.applyMatrix4(matrix); const g = geo.index ? geo.toNonIndexed() : geo; if (g !== geo) geo.dispose(); a.push(g);};
  const box = (m, x, y, z, w, h, d) => put(m, new T.BoxGeometry(w, h, d).translate(x, y, z));
  const cylinder = (m, x, y, z, r, h) => put(m, new T.CylinderGeometry(r, r * .85, h, 12).translate(x, y + h / 2, z));
  // 层叠衬纸、窄铜框、悬挑画灯都有真实厚度；画面不加玻璃，避免反光遮挡。
  const picture = (name, X, Y, z, w, art, angle = 0) => {const h = w / 1.5; place(name, X, Y, z, angle);
    box(walnut, 0, 0, -.045, w + .24, h + .24, .1); box(ivory, 0, 0, .014, w + .13, h + .13, .035);
    for (const s of [-1, 1]) {box(brass, s * (w / 2 + .1), 0, .04, .04, h + .24, .065); box(brass, 0, s * (h / 2 + .1), .04, w + .24, .04, .065);}
    put(arts[art], new T.PlaneGeometry(w, h).translate(0, 0, .04));
    for (const s of [-1, 1]) box(brass, s * w * .28, h / 2 + .19, .15, .035, .035, .27);
    box(brass, 0, h / 2 + .19, .28, w * .68, .075, .11); box(lamp, 0, h / 2 + .145, .28, w * .64, .02, .075);
    pictures.push({name, X, Y, z, w, h, art, angle});
  };
  picture('中庭大堂', 40.76, -6.3, 17.04, 6.6, 'gulangyu_coast', -Math.PI / 2);
  for (const x of [4, 20, 33]) picture('中庭大堂', x, -12.40, 16.12, 2.7, x === 20 ? 'gulangyu_coast' : 'seaside_botanical', Math.PI);
  for (const [i, x] of [0, 12, 24, 36, 48].entries()) picture('客房走廊与705海景房', x, 1.73, 21.65, 1.5, i % 2 ? 'seaside_botanical' : 'gulangyu_coast');
  // 走廊矮护墙及铜色分格逐段避开舱门，705入口继续完全敞开。
  for (const s of [-1, 1]) {const gaps = [-6, 6, 18, 30, 42].filter(x => s > 0 || x !== 6).map(x => [x - .9, x + .9]); if (s < 0) gaps.push([9.4, 12.6]); gaps.sort((a, b) => a[0] - b[0]);
    let start = -13; for (const [a, b] of [...gaps, [55.6, 55.6]]) {const w = a - start; if (w > .1) {place('客房走廊与705海景房', (start + a) / 2, s * 1.885, 20.08, s > 0 ? 0 : Math.PI); box(walnut, 0, .4, 0, w, .7, .025); for (const h of [.08, .76, 2.7]) box(brass, 0, h, .018, w, .025, .035); for (let dx = -w / 2 + 1.2; dx < w / 2; dx += 1.5) box(brass, dx, .4, .018, .016, .65, .035);} start = b;}
  }
  picture('客房走廊与705海景房', 14.20, -8.9, 21.72, 2.1, 'seaside_botanical', Math.PI / 2);
  picture('客房走廊与705海景房', 24.30, -8.9, 21.72, 2.1, 'gulangyu_coast', -Math.PI / 2);
  for (const y of [-12.38, 12.38]) for (const x of [6, 21]) picture('海景自助餐厅', x, y, 28.05, 2.4, x === 6 ? 'seaside_botanical' : 'gulangyu_coast', y < 0 ? Math.PI : 0);
  // 剧场入口两侧陈列原创海岸画，灯具和画框延续大堂的铜色。
  for (const y of [-6.3, 6.3]) picture('星海剧场', -8.26, y, 34.35, 2.7, y < 0 ? 'gulangyu_coast' : 'seaside_botanical', -Math.PI / 2);
  // 贴墙的薄陈列柜：杂志、陶器与船模。柜体有碰撞，中央通道保持原宽。
  for (const X of [4, 33]) {place('中庭大堂', X, -12.0, 14.08, Math.PI);
    box(walnut, 0, .49, 0, 3.1, .82, .65); box(ivory, 0, .94, 0, 3.24, .1, .73);
    for (const s of [-1, 1]) {box(brass, s * .8, .45, .337, .018, .42, .02); box(walnut, s * 1.25, .1, 0, .12, .2, .5);}
    for (let i = 0; i < 4; i++) box(i % 2 ? ivory : navy, -.85 + i * .01, 1.02 + i * .045, 0, .56, .04, .36);
    cylinder(terracotta, .95, .99, 0, .16, .36); for (const s of [-1, 1]) box(leaf, .95 + s * .1, 1.46, 0, .25, .10, .1);
    // 袖珍帆船：船身、桅杆及两片船帆。
    box(navy, .1, 1.04, 0, .75, .1, .22); box(brass, .1, 1.32, 0, .018, .52, .018);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([.07,1.58,.012,-.22,1.14,.012,.07,1.14,.012,.13,1.53,.012,.13,1.14,.012,.39,1.14,.012],3)); g.computeVertexNormals(); put(ivory,g);
    obstacles.push({x0:X-1.62,x1:X+1.62,y0:-12.37,y1:-11.63,z0:14.08,z1:15.08});
  }
  // 餐位增加可辨认的餐垫、折巾和咖啡杯，而非把花瓶放大填空。
  for (const X of [-7, 5, 17]) for (const Y of [-7.5, 7.5]) {place('海景自助餐厅', X, Y, 26.08);
    for (const s of [-1, 1]) {box(navy, 0, .855, s * .8, .82, .015, .58); box(ivory, -.38, .91, s * .8, .11, .11, .23); cylinder(ivory, .63, .86, s * .68, .085, .16); cylinder(terracotta, .63, 1.015, s * .68, .065, .005);}
  }
  let batches = 0;
  for (const [p, by] of buckets) {const decor = new T.Group(); decor.name = '原创壁画与近景陈设'; p.add(decor); for (const [m, a] of by) {const mesh = new T.Mesh(mergeGeometries(a), m); mesh.receiveShadow = true; decor.add(mesh); batches++; for (const g of a) g.dispose();}}
  return {ready, pictures, textures, batches};
}

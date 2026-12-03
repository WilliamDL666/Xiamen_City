// 玩具风（照宣传图）：圆滚滚的 Q 版小人、薄荷绿小圆车、橙色踏板车 + 黄色外卖箱。全部用圆角体块拼，哑光软塑料质感
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export function makeToy(THREE0, {lo = false} = {}) {
  // lo：街上成百辆的车用低模（圆角只切 1 段、圆柱球体面数减半），一辆从 1.2 万面降到一两千面；玩家自己的车还是高模
  const THREE = lo ? {...THREE0,
    CylinderGeometry: class extends THREE0.CylinderGeometry {constructor(a, b, h, n = 32, ...r) {super(a, b, h, Math.max(6, Math.round(n / 2)), ...r);}},
    SphereGeometry: class extends THREE0.SphereGeometry {constructor(r, w = 32, h = 16, ...o) {super(r, Math.max(6, Math.round(w / 2)), Math.max(4, Math.round(h / 2)), ...o);}}} : THREE0;
  const mats = new Map();
  const M = (c, o = {}) => {const k = c + JSON.stringify(o); if (!mats.has(k)) {const m = new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .62, metalness: 0}, o)); m.userData.toy = true; mats.set(k, m);} return mats.get(k);};
  const RB = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, lo ? 1 : 4, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001));
  const put = (grp, g, m, x, y, z, rx = 0, ry = 0, rz = 0) => {const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); me.castShadow = true; me.receiveShadow = true; grp.add(me); return me;};

  // ---- Q 版小人：大头（半径 0.3），短身子；朝 +z。opts: shirt 衣服色, pants, shoes, hair, helmet(颜色), stripe(反光条), sit(坐着), skin
  function chibi(o = {}) {
    const g = new THREE.Group(), skin = M(o.skin || '#f6d2b8', {roughness: .7});
    const shirt = M(o.shirt || '#4f86e0'), pants = M(o.pants || '#3a3f47'), shoes = M(o.shoes || '#f4f4f2'), hair = M(o.hair || '#4a3428', {roughness: .8});
    const sit = !!o.sit;
    // 腿 + 鞋
    const legs = [];
    for (const sd of [-1, 1]) {
      const leg = new THREE.Group(); leg.position.set(sd * .11, .56, 0); g.add(leg);
      put(leg, new THREE.CapsuleGeometry(.095, .3, 4, 10), pants, 0, -.22, 0);
      put(leg, RB(.17, .12, .28, .06), shoes, 0, -.47, .05);
      if (sit) leg.rotation.x = -1.35;
      legs.push(leg);
    }
    // 身子
    put(g, RB(.46, .46, .3, .13), shirt, 0, .8, 0);
    if (o.stripe) {put(g, RB(.47, .05, .31, .02), M('#f4f4f2', {roughness: .4}), 0, .8, 0); put(g, new THREE.CylinderGeometry(.018, .018, .44, 6), M('#2b2d31'), 0, .8, .155);}
    if (o.collar) put(g, RB(.26, .06, .08, .03), shirt, 0, 1.02, .1);
    // 胳膊（右胳膊单独一组，招手 / 竖大拇指）
    const arms = [];
    for (const sd of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(sd * .27, .97, 0); g.add(arm);
      put(arm, new THREE.CapsuleGeometry(.072, .22, 4, 8), shirt, 0, -.15, 0);
      put(arm, new THREE.SphereGeometry(.075, 10, 8), skin, 0, -.32, 0);
      arm.rotation.z = sd * .18;
      arms.push(arm);
    }
    // 头：大圆脑袋 + 头发（盖住头顶和后脑勺）+ 黑豆眼 + 腮红 + 小嘴
    const head = new THREE.Group(); head.position.set(0, 1.32, 0); g.add(head);
    put(head, new THREE.SphereGeometry(.3, 22, 16), skin, 0, 0, 0).scale.set(1, .96, .95);
    // 发型（生图建模 12-04，总策划：小人重复感重）：hairStyle = short 短发（默认，原来的样子）/ pony 马尾 / bun 丸子头 / buzz 寸头 / cap 戴帽子 / bob 齐耳短发 / elder 老人短发
    const hs = o.hairStyle || 'short';
    if (!o.helmet && hs === 'cap') {
      const cm = M(o.cap || '#2b3a55', {roughness: .7});
      put(head, new THREE.SphereGeometry(.315, 22, 14, Math.PI + .2, Math.PI - .4, Math.PI * .45, Math.PI * .35), hair, 0, .02, -.03).rotation.x = -.35;   // 帽子下面露出后脑勺头发（只在后半圈，不绕到脸上）
      put(head, new THREE.SphereGeometry(.33, 22, 12, 0, Math.PI * 2, 0, Math.PI * .42), cm, 0, .03, -.01).rotation.x = -.18;              // 棒球帽帽顶
      put(head, RB(.34, .035, .2, .015), cm, 0, .13, .27).rotation.x = .12;                                                                // 帽檐
    } else if (!o.helmet && (hs === 'buzz' || hs === 'elder')) {
      put(head, new THREE.SphereGeometry(.307, 22, 14, 0, Math.PI * 2, 0, Math.PI * (hs === 'buzz' ? .47 : .5)), hair, 0, .015, -.02).rotation.x = -.38;   // 贴着头皮，没有刘海
      if (hs === 'elder') for (const sd of [-1, 1]) put(head, new THREE.SphereGeometry(.07, 8, 6), hair, sd * .27, -.02, -.06);                   // 老人：两鬓一点白发
    } else if (!o.helmet) {
      put(head, new THREE.SphereGeometry(.315, 22, 14, 0, Math.PI * 2, 0, Math.PI * .52), hair, 0, .02, -.02).rotation.x = -.35;
      if (hs === 'bob') put(head, new THREE.SphereGeometry(.33, 22, 14, Math.PI / 2 + .95, Math.PI * 2 - 1.9, 0, Math.PI * .66), hair, 0, -.01, -.05).rotation.x = -.12;   // 齐耳：两边和后面垂下来（前面脸那一块空出来）
      put(head, new THREE.SphereGeometry(.12, 10, 8), hair, .1, .2, .14);
      put(head, new THREE.SphereGeometry(.11, 10, 8), hair, -.12, .21, .12);
      if (hs === 'pony') {put(head, new THREE.CapsuleGeometry(.075, .2, 4, 8), hair, 0, -.06, -.33).rotation.x = .45; put(head, new THREE.SphereGeometry(.055, 8, 6), M(o.band || '#c0503f'), 0, .08, -.3);}   // 马尾 + 发圈
      if (hs === 'bun') put(head, new THREE.SphereGeometry(.13, 12, 10), hair, 0, .29, -.1);                                                   // 丸子头
    } else {
      const hm = M(o.helmet, {roughness: .35});
      put(head, new THREE.SphereGeometry(.345, 22, 14, 0, Math.PI * 2, 0, Math.PI * .55), hm, 0, .02, -.01).rotation.x = -.25;
      put(head, new THREE.TorusGeometry(.33, .035, 8, 24, Math.PI), M('#f4f4f2', {roughness: .3}), 0, .02, .03).rotation.set(0, 0, 0);
      put(head, RB(.5, .05, .06, .02), hm, 0, -.07, .27);
    }
    const eye = M('#1d1a18', {roughness: .3});
    for (const sd of [-1, 1]) {
      put(head, new THREE.SphereGeometry(.042, 10, 8), eye, sd * .1, .0, .275).scale.set(1, 1.25, .5);
      put(head, new THREE.SphereGeometry(.012, 6, 5), M('#ffffff'), sd * .1 + .012, .02, .292);
      put(head, new THREE.CircleGeometry(.04, 12), M('#ff9a9a', {transparent: true, opacity: .55}), sd * .17, -.08, .262).rotation.y = sd * .5;
    }
    put(head, new THREE.SphereGeometry(.04, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M('#c8463a'), 0, -.1, .27).rotation.x = -.3;
    if (o.glasses) {const gm = M('#2b2d31', {roughness: .4}); for (const sd of [-1, 1]) put(head, new THREE.TorusGeometry(.058, .009, 5, 12), gm, sd * .1, .0, .29); put(head, RB(.06, .012, .012, .005), gm, 0, .01, .295);}   // 老人眼镜
    // 年龄：kid 小孩整体缩到 0.7、头相对大一点；elder 老人矮一点（0.95）。身材高矮胖瘦由摆放的人按实例缩放（looks.js 给 k / w）
    if (o.age === 'kid') {g.scale.setScalar(.7); head.scale.setScalar(1.12); head.position.y = 1.34;}
    else if (o.age === 'elder') g.scale.setScalar(.95);
    g.userData = {arms, legs, head};
    return g;
  }

  // ---- 薄荷绿小圆车：长 3.3 宽 1.65 高 1.55，大圆灯，白轮毂；朝 +z。返回 {group, wheels}
  function cuteCar(color = '#5fd3c8') {
    const g = new THREE.Group(), body = M(color, {roughness: .45}), glass = M('#3d4f5c', {roughness: .15, metalness: .2}), black = M('#2a2c30', {roughness: .7}), white = M('#f6f4ee', {roughness: .35});
    put(g, RB(1.66, .72, 3.3, .32), body, 0, .62, 0);                          // 下车身
    put(g, RB(1.44, .52, 1.78, .22), glass, 0, 1.18, -.18);                     // 车窗一圈
    put(g, RB(1.52, .16, 1.86, .08), body, 0, 1.47, -.2);                        // 车顶
    for (const [x, z] of [[-.7, .66], [.7, .66], [-.7, -1.05], [.7, -1.05]]) put(g, RB(.1, .52, .1, .04), body, x, 1.2, z);   // 立柱
    put(g, RB(1.2, .4, .04, .1), M('#e9e1cf', {roughness: .8}), 0, 1.1, -.4);    // 座椅靠背（透过车窗能看到一点米色）
    for (const sd of [-1, 1]) {
      put(g, new THREE.CylinderGeometry(.19, .19, .08, 22), white, sd * .52, .78, 1.63, Math.PI / 2, 0, 0);       // 大圆前灯
      put(g, new THREE.CylinderGeometry(.13, .13, .09, 18), M('#fffbe8', {emissive: '#fff6dc', emissiveIntensity: .25, roughness: .2}), sd * .52, .78, 1.66, Math.PI / 2, 0, 0);
      put(g, new THREE.CylinderGeometry(.06, .06, .06, 12), white, sd * .55, .42, 1.64, Math.PI / 2, 0, 0);      // 雾灯
      put(g, RB(.26, .14, .05, .05), M('#e2453a', {roughness: .3}), sd * .58, .82, -1.64);                      // 尾灯
      put(g, RB(.08, .12, .2, .04), body, sd * .86, 1.02, .55);                                                  // 后视镜
    }
    put(g, RB(.86, .2, .06, .08), black, 0, .45, 1.63);                           // 进气格栅
    put(g, RB(1.5, .14, .08, .06), black, 0, .26, 1.62);                          // 前保险杠下沿
    put(g, RB(1.5, .14, .08, .06), black, 0, .26, -1.62);
    const wheels = [];
    for (const [x, z, f] of [[-.74, 1.05, 1], [.74, 1.05, 1], [-.74, -1.05, 0], [.74, -1.05, 0]]) {
      const w = new THREE.Group(); w.position.set(x, .31, z); w.rotation.order = 'YXZ'; w.userData.front = !!f; g.add(w);
      put(w, new THREE.CylinderGeometry(.31, .31, .24, 20).rotateZ(Math.PI / 2), black, 0, 0, 0);
      put(w, new THREE.CylinderGeometry(.17, .17, .25, 16).rotateZ(Math.PI / 2), white, 0, 0, 0);
      wheels.push(w);
    }
    return {group: g, wheels};
  }

  // ---- 橙色踏板车 + 黄色外卖箱 + 骑手（黄夹克、黄头盔）；朝 +z
  function scooter() {
    const g = new THREE.Group(), body = M('#f28a2e', {roughness: .4}), dark = M('#3a3c40'), black = M('#26282b', {roughness: .8}), white = M('#f6f4ee', {roughness: .3});
    const wheels = [];
    for (const z of [.62, -.6]) {const w = new THREE.Group(); w.position.set(0, .27, z); g.add(w); put(w, new THREE.CylinderGeometry(.27, .27, .16, 18).rotateZ(Math.PI / 2), black, 0, 0, 0); put(w, new THREE.CylinderGeometry(.12, .12, .17, 12).rotateZ(Math.PI / 2), M('#9aa0a6', {metalness: .5, roughness: .35}), 0, 0, 0); wheels.push(w);}
    put(g, RB(.36, .16, 1.0, .07), body, 0, .4, 0);                             // 踏板
    put(g, RB(.44, .42, .7, .18), body, 0, .62, -.36);                          // 后车身（圆屁股）
    put(g, RB(.36, .12, .56, .06), dark, 0, .87, -.34);                         // 坐垫
    put(g, RB(.34, .72, .22, .12), body, 0, .74, .52).rotation.x = -.22;        // 前护板
    put(g, RB(.3, .2, .3, .1), body, 0, .5, .64);                               // 前挡泥
    put(g, new THREE.CylinderGeometry(.028, .028, .66, 8).rotateZ(Math.PI / 2), dark, 0, 1.14, .6);   // 车把
    for (const sd of [-1, 1]) put(g, new THREE.CylinderGeometry(.045, .045, .14, 8).rotateZ(Math.PI / 2), black, sd * .3, 1.14, .6);
    put(g, RB(.26, .2, .1, .08), white, 0, 1.0, .68);                           // 圆前灯底座
    put(g, new THREE.CylinderGeometry(.08, .08, .05, 16), M('#fffbe8', {emissive: '#fff6dc', emissiveIntensity: .3}), 0, 1.0, .74, Math.PI / 2, 0, 0);
    const boxM = M('#f5c518', {roughness: .45});
    put(g, RB(.56, .5, .5, .1), boxM, 0, 1.2, -.68);                            // 黄色外卖箱
    put(g, RB(.58, .06, .52, .03), M('#3a3c40'), 0, 1.3, -.68);                 // 箱子上的深色绑带
    put(g, RB(.06, .52, .52, .03), M('#3a3c40'), 0, 1.2, -.68);
    // 骑手
    const rider = chibi({shirt: '#f5c518', pants: '#3a3f47', shoes: '#f5c518', helmet: '#f5c518', stripe: true, sit: true});
    rider.position.set(0, .28, -.28); g.add(rider);
    for (const a of rider.userData.arms) {a.rotation.x = -1.15; a.rotation.z = 0;}
    rider.userData.arms[0].position.x = -.25; rider.userData.arms[1].position.x = .25;
    return {group: g, wheels, rider};
  }

  // ---- 路上的车：几种玩具车型。kind: car 小圆车 / suv 高一点 / taxi 车顶灯牌 / van 面包车 / truck 厢式货车
  function vehicle(kind, color) {
    if (kind === 'car' || kind === 'suv' || kind === 'taxi') {
      const c = cuteCar(color), g = c.group;
      if (kind === 'suv') g.scale.set(1.08, 1.16, 1.18);
      if (kind === 'taxi') {put(g, RB(.62, .2, .3, .08), M('#ffffff', {roughness: .4}), 0, 1.64, -.2); put(g, RB(.5, .1, .32, .04), M('#2b6fd6'), 0, 1.66, -.2);}
      return g;
    }
    const g = new THREE.Group(), body = M(color, {roughness: .45}), glass = M('#3d4f5c', {roughness: .15, metalness: .2}), black = M('#2a2c30', {roughness: .7}), white = M('#f6f4ee', {roughness: .35});
    const wheel = (x, z, r = .34) => {put(g, new THREE.CylinderGeometry(r, r, .26, 18).rotateZ(Math.PI / 2), black, x, r, z); put(g, new THREE.CylinderGeometry(r * .55, r * .55, .27, 14).rotateZ(Math.PI / 2), white, x, r, z);};
    if (kind === 'van') {
      put(g, RB(1.76, 1.5, 4.1, .38), body, 0, 1.05, 0);
      put(g, RB(1.8, .55, 3.2, .2), glass, 0, 1.38, -.25);
      put(g, RB(1.6, .5, .3, .15), glass, 0, 1.28, 1.95).rotation.x = -.35;
      for (const sd of [-1, 1]) {put(g, new THREE.CylinderGeometry(.16, .16, .08, 18), white, sd * .58, .7, 2.06, Math.PI / 2, 0, 0); put(g, RB(.22, .14, .05, .05), M('#e2453a'), sd * .64, .82, -2.06);}
      for (const [x, z] of [[-.8, 1.35], [.8, 1.35], [-.8, -1.35], [.8, -1.35]]) wheel(x, z);
      return g;
    }
    // truck：前面一个圆头小驾驶室，后面一个大货箱
    const box = M(kind === 'truck2' ? '#f4f2ea' : '#fff6e6', {roughness: .55});
    put(g, RB(1.9, 1.55, 1.7, .4), body, 0, 1.12, 2.2);
    put(g, RB(1.92, .6, 1.2, .2), glass, 0, 1.45, 2.35);
    put(g, RB(2.0, 2.2, 4.4, .25), box, 0, 1.55, -.9);
    put(g, RB(2.02, .35, 4.42, .1), body, 0, 2.1, -.9);
    for (const sd of [-1, 1]) {put(g, new THREE.CylinderGeometry(.17, .17, .08, 18), white, sd * .62, .82, 3.06, Math.PI / 2, 0, 0); put(g, RB(.24, .16, .05, .05), M('#e2453a'), sd * .78, .7, -3.12);}
    for (const [x, z] of [[-.86, 2.25], [.86, 2.25], [-.86, -1.9], [.86, -1.9]]) wheel(x, z, .4);
    return g;
  }
  // ---- 把一组网格合成一个几何体：顶点色取各自材质的颜色；mark(mesh) 可以给每个顶点额外塞属性（行人的部位、关节高度）
  function bake(group, extra) {
    group.updateMatrixWorld(true);
    const geos = [];
    group.traverse(o => {
      if (!o.isMesh) return;
      let g = o.geometry.clone().applyMatrix4(o.matrixWorld); g = g.index ? g.toNonIndexed() : g;
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
      const n = g.attributes.position.count, col = new Float32Array(n * 3), c = o.material.color, op = o.material.transparent ? o.material.opacity : 1;
      for (let i = 0; i < n; i++) {col[i * 3] = c.r * op + (1 - op) * .95; col[i * 3 + 1] = c.g * op + (1 - op) * .8; col[i * 3 + 2] = c.b * op + (1 - op) * .72;}
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      if (extra) {const [a, b] = extra(o); const arr = new Float32Array(n * 2); for (let i = 0; i < n; i++) {arr[i * 2] = a; arr[i * 2 + 1] = b;} g.setAttribute('aPart', new THREE.BufferAttribute(arr, 2));}
      geos.push(g);
    });
    return geos;
  }
  // 走路的行人：Q 版小人合成一个几何体，腿、胳膊带上部位编号和关节高度（街上行人的着色器拿来摆腿摆手）
  function walkerGeo(opts) {
    const ch = chibi(opts), {legs, arms} = ch.userData, sc = ch.scale.y;   // 小孩、老人整体缩放过：关节高度（摆腿摆手的支点）也要跟着缩
    const partOf = o => {for (let p = o; p; p = p.parent) {const i = legs.indexOf(p); if (i >= 0) return [(1 + i) / 10, p.position.y * sc]; const j = arms.indexOf(p); if (j >= 0) return [(3 + j) / 10, p.position.y * sc];} return [0, 0];};
    return bake(ch, partOf);
  }

  return {chibi, cuteCar, scooter, vehicle, bake, walkerGeo, M};
}

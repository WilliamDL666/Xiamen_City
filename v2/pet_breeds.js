import {productArt} from './life_catalog.js?v=1012';
// ---------- 宠物品种和性格（地编 12-11，宠物系统第一批：猫）----------
// 猫的模型都用 assets/bld/cat.glb（生图建模的橘白猫，带骨骼和动作），按品种在读进来以后改：
//   · 毛色：原模型按材质分三块（橘色身子 cat_orange、深橘条纹 cat_stripe、奶白肚子 cat_cream），这里换成顶点色：三块各给一个颜色，
//     再按部位叠「重点色」（脸、耳朵、尾巴、脚变深，布偶、暹罗）；眼睛按品种换色（英短铜色、布偶蓝色……）
//   · 长相：改绑定姿势下的顶点（每个顶点只跟一根骨头，按骨头分部位）：头大小、脸扁 / 尖、耳朵大小、身子胖瘦、腿粗细、尾巴蓬不蓬；
//     再给整只猫一个不等比缩放（高腿、矮胖）。动作里有缩放轨道，所以不改骨头缩放，只改顶点。
// 坐标（three 里）：x 左右、y 高、z 朝前（猫头朝 +z）；头心约 (0, .29, .155)，耳根约 (±.062, .36, .14)，尾巴在 z < -.15。
// 价格按游戏里的物价（帝景苑 ¥6000、猫粮 ¥88）：橘猫、狸花便宜，布偶最贵；鼓浪屿的小橘领养免费（pet.js）。

export const CAT_BREEDS = [
  {id: 'orange', n: '橘猫', d: '中华田园猫里的橘色虎斑，能吃、亲人', price: 200,
    c: {main: '#e8913a', stripe: '#c4612a', belly: '#f3e7d3'}, eye: null, sc: [1.05, 1.05, 1.05], body: [1.06, 1.02], head: 1, face: 1, ear: 1, tail: 1.05, leg: 1.05},
  {id: 'lihua', n: '狸花猫', d: '本土狸花，灰褐色虎斑，机灵胆大', price: 200,
    c: {main: '#8a7a60', stripe: '#3a3128', belly: '#d8cbb2'}, eye: '#5a7a2a', sc: [.97, 1.03, 1.02], body: [.95, .98], head: .97, face: 1.05, ear: 1.08, tail: .95, leg: .95},
  {id: 'black', n: '黑猫', d: '一身乌黑，金黄色眼睛', price: 300,
    c: {main: '#262220', stripe: '#262220', belly: '#2f2a27'}, eye: '#d6a51c', sc: [.95, .98, .98], body: [.95, .97], head: .96, face: 1.06, ear: 1.1, tail: .9, leg: .92},
  {id: 'bsh', n: '英短蓝猫', d: '英国短毛猫，蓝灰色圆脸、矮胖，性子稳', price: 900,
    c: {main: '#7d8896', stripe: '#7d8896', belly: '#8e98a5'}, eye: '#c8782a', sc: [1.06, .95, 1.0], body: [1.2, 1.08], head: 1.14, face: .88, ear: .78, tail: 1.3, leg: 1.22},
  {id: 'siamese', n: '暹罗猫', d: '奶白身子、脸耳尾脚深褐，蓝眼睛，细长爱说话', price: 1000,
    c: {main: '#eadcc5', stripe: '#eadcc5', belly: '#f4ebdb'}, point: '#4a382c', pointLegs: true, eye: '#3a7ad8', sc: [.95, 1.1, 1.06], body: [.85, .92], head: .92, face: 1.2, ear: 1.38, tail: .7, leg: .8},
  {id: 'exotic', n: '加菲猫', d: '异国短毛猫，奶油色，扁脸短鼻子、大圆眼，毛蓬蓬的', price: 1200,
    c: {main: '#f1dbb2', stripe: '#e3c08a', belly: '#fbf2e0'}, eye: '#c8781a', eyeS: 1.5, fluff: .013, sc: [1.0, .9, .92], body: [1.3, 1.1], head: 1.24, face: .42, ear: .52, tail: 1.55, leg: 1.3},
  {id: 'ragdoll', n: '布偶猫', d: '大个子长毛，重点色加白手套，蓝眼睛，黏人', price: 1800,
    c: {main: '#f1e8da', stripe: '#f1e8da', belly: '#fbf8f2'}, point: '#8a6c55', mitts: true, eye: '#3b6fc4', sc: [1.2, 1.16, 1.2], body: [1.16, 1.06], head: 1.08, face: .95, ear: .95, tail: 1.65, leg: 1.12, fluff: .009},
];
// 狗（第二批；第三批按真实肩高）：sh = 成年肩高（米），sz = sh ÷ 模型肩高（b_dog.py 打印的 withers）；每个品种一个模型 assets/bld/dog_<id>.glb（tools/v2/bld/b_dog.py，骨骼、动作名字跟猫一样，另多一个 bark）
export const DOG_BREEDS = [
  {id: 'tianyuan', kind: 'dog', sz: 1.126, sh: 0.45, n: '中华田园犬', d: '本地土狗，黑背黄脸的「四眼」铁包金，长嘴半立耳，聪明看家', price: 200},
  {id: 'teddy', kind: 'dog', sz: 0.859, sh: 0.28, n: '泰迪', d: '小个子卷毛，垂耳，爱撒娇', price: 800},
  {id: 'husky', kind: 'dog', sz: 1.271, sh: 0.56, n: '哈士奇', d: '灰白面具、蓝眼睛，精力旺盛爱拆家', price: 1200},
  {id: 'shiba', kind: 'dog', sz: 1.017, sh: 0.38, n: '柴犬', d: '赤色短毛、白脸颊、卷尾巴，有点小脾气', price: 1500},
  {id: 'corgi', kind: 'dog', sz: 0.995, sh: 0.28, n: '柯基', d: '小短腿、大耳朵、没尾巴，跑起来屁股一扭一扭', price: 1500},
  {id: 'golden', kind: 'dog', sz: 1.201, sh: 0.58, n: '金毛', d: '金色长毛、垂耳，脾气最好', price: 1600},
  {id: 'collie', kind: 'dog', sz: 1.235, sh: 0.52, n: '边牧', d: '黑白长毛、半立耳，最聪明，要多遛', price: 2000},
];
for (const b of CAT_BREEDS) b.kind = 'cat';
export const BREED = Object.fromEntries([...CAT_BREEDS, ...DOG_BREEDS].map(b => [b.id, b]));
const MODV = (() => {try {return new URL(import.meta.url).searchParams.get('v') || '0';} catch (e) {return '0';}})();   // 跟着本文件的 ?v= 走，升版本模型也刷新
export const dogUrl = (id, v = MODV) => `../assets/bld/dog_${id}.glb?v=${v}`;
// 地编 12-13：GPT A 批图——品种头像 assets/ui/pet/breed_<id>.webp（14 张）、宠物用品 assets/ui/life/items/<名>.webp（8 张）
export const breedImg = (id, px = 40, r = 10) => `<img src="../assets/ui/pet/breed_${id}.webp?v=1012" alt="" style="width:${px}px;height:${px}px;border-radius:${r}px;object-fit:cover;vertical-align:middle;background:#f6efe6" onerror="this.remove()">`;
export const ITEM_IMG = {cat_kibble: 'cat_kibble', 'g:cat_bed': 'cat_bed', 'g:cat_tree': 'cat_tree', cat_wand: 'cat_wand', dog_food: 'dogfood', 'g:dog_bed': 'dogbed', 'g:litter': 'litterbox', 'g:toys': 'toybasket', pet_comb: 'petcomb', dog_ball: 'tennisball', dog_leash: 'leash', cat_carrier: 'catbag'};   // 商品 id（PET_ITEMS 的 what / 宠物店 GOODS 的 id）→ 图名
export const itemImgUrl = id => Object.hasOwn(ITEM_IMG,id) ? productArt(ITEM_IMG[id]) : null;
export const itemImg = (id, px = 28) => {const u = itemImgUrl(id); return u ? `<img src="${u}" alt="" style="width:${px}px;height:${px}px;object-fit:contain;vertical-align:middle" onerror="this.remove()">` : '';};

// 性格：五项 0～1，领回来时定；tags 给界面显示（每项到了两头才显示）
export const TRAITS = [
  ['cling', '黏人', '独立'], ['greedy', '贪吃', '挑食'], ['naughty', '调皮', '文静'], ['vocal', '爱叫', '安静'], ['brave', '胆大', '胆小'],
];
export function rollTraits(breed, rnd = Math.random) {
  const t = {}; for (const [k] of TRAITS) t[k] = Math.round(rnd() * 100) / 100;
  const bias = {orange: {greedy: .25, cling: .1}, lihua: {brave: .25, naughty: .1}, siamese: {vocal: .35, cling: .15}, ragdoll: {cling: .3, naughty: -.2}, bsh: {naughty: -.2, vocal: -.2}, tianyuan: {brave: .2, cling: .1}, teddy: {cling: .3, vocal: .2}, husky: {naughty: .35, vocal: .3}, shiba: {cling: -.25, brave: .1}, corgi: {greedy: .25, naughty: .1}, golden: {cling: .3, brave: .2, naughty: -.1}, collie: {naughty: .2, brave: .2}, exotic: {naughty: -.15, greedy: .15}, black: {brave: .1}}[breed] || {};
  for (const k in bias) t[k] = Math.max(0, Math.min(1, t[k] + bias[k]));
  return t;
}
export const traitTags = t => TRAITS.map(([k, hi, lo]) => t[k] >= .66 ? hi : t[k] <= .33 ? lo : null).filter(Boolean);
export const DOG_NAMES = ['旺财', '豆豆', '球球', '大黄', '可可', '毛毛', '阿福', '来福', '小白', '黑豆', '奥利奥', '饺子', '包子', '米饭', '栗子', '肉松', '跳跳', '闪电', '元宝', '妞妞'];
export const CAT_NAMES = ['咪咪', '团子', '芝麻', '奶茶', '可乐', '年糕', '布丁', '豆花', '花卷', '麻薯', '馒头', '土豆', '橙子', '咖啡', '煤球', '雪球', '汤圆', '饭团', '沙茶', '花生'];

// ---- 换装：model 是 cat.glb 的场景（每只猫自己读一份，几何可以直接改）----
export function dressCat(model, b, THREE) {
  if (!b) return;
  const col = hex => new THREE.Color(hex);
  const C = {orange: col(b.c.main), stripe: col(b.c.stripe), cream: col(b.c.belly)}, PT = b.point ? col(b.point) : null, WH = col('#fbf8f2');
  const mat = new THREE.MeshStandardMaterial({color: '#ffffff', vertexColors: true, roughness: .8}); mat.userData.toy = true;
  const sm = (a, e0, e1) => {const t = Math.max(0, Math.min(1, (a - e0) / (e1 - e0))); return t * t * (3 - 2 * t);};
  const EAR = [[.062, .36, .14], [-.062, .36, .14]];
  model.traverse(o => {
    if (!o.isSkinnedMesh) return;
    const m0 = o.material, kind = (m0.name || '').replace(/^cat_/, ''), g = o.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, bones = o.skeleton.bones;
    const colors = new Float32Array(P.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const bn = bones[SI.getX(i)].name;
      const isHead = bn === 'head' || bn === 'eyes' || bn === 'neck', isTail = /^tail/.test(bn), isLeg = /_(up|lo)$/.test(bn), isBody = bn === 'body' || bn === 'chest' || bn === 'hips';
      // 部位颜色（先算，用原位置）
      let c = C[kind] || null;
      if (c) {
        let w = 0;   // 重点色的浓度：鼻头一圈最深、往后脑勺淡下去；耳朵、尾巴（越往尖越深）
        if (PT) {
          if (isHead) w = (v.y > .352 && Math.abs(v.x) > .03) ? 1 : 1 - sm(Math.hypot(v.x * .8, v.y - .28, v.z - .25), .045, .11);
          else if (isTail) w = .55 + .45 * sm(-v.z, .17, .26);
          else if (b.pointLegs && /_lo$/.test(bn)) w = .9;
          else if (bn === 'chest' && kind !== 'cream') w = .12;
        }
        const cc = w ? c.clone().lerp(PT, w) : c;
        const out = b.mitts && /_lo$/.test(bn) && v.y < .05 ? WH : cc;
        colors[i * 3] = out.r; colors[i * 3 + 1] = out.g; colors[i * 3 + 2] = out.b;
      }
      // 长相
      const o0 = v.clone();
      if (b.eyeS && (kind === 'eye' || kind === 'white')) {const ex = v.x > 0 ? .046 : -.046; v.x = ex + (v.x - ex) * b.eyeS; v.y = .305 + (v.y - .305) * b.eyeS; v.z = .237 + (v.z - .237) * 1.1;}   // 大圆眼
      if (isHead) {
        if (v.y > .35 && Math.abs(v.x) > .03) {const e = EAR[v.x > 0 ? 0 : 1], w = sm(v.y, .352, .385); for (let k = 0; k < 3; k++) v.setComponent(k, e[k] + (v.getComponent(k) - e[k]) * (1 + (b.ear - 1) * w));}
        if (v.z > .155) v.z = .155 + (v.z - .155) * b.face;
        v.set(v.x * b.head, .29 + (v.y - .29) * b.head, .155 + (v.z - .155) * b.head);
      } else if (isBody) {v.x *= b.body[0]; v.y = .155 + (v.y - .155) * b.body[1];}
      else if (isTail) {const cz = -.2; v.x *= b.tail; v.z = cz + (v.z - cz) * (1 + (b.tail - 1) * .35);}
      else if (isLeg) {v.x = Math.sign(v.x) * (.065 + (Math.abs(v.x) - .065) * b.leg) * Math.max(1, b.body[0] * .9);}
      if (b.fluff && (kind === 'orange' || kind === 'stripe' || kind === 'cream') && (isHead || isBody)) {   // 长毛：往外鼓一圈，按原位置取个噪声（接缝两边一样，不裂）
        const c0 = isHead ? [0, .29 * b.head + .29 * (1 - b.head), .155] : [0, .155, v.z], n = Math.abs(Math.sin(o0.x * 91.7 + o0.y * 57.3 + o0.z * 33.1) * 43758.5) % 1;
        const dx = v.x - c0[0], dy = v.y - c0[1], dz = v.z - c0[2], L = Math.hypot(dx, dy, dz) || 1, f = b.fluff * (.55 + .9 * n);
        if (!(isHead && v.z > .2)) {v.x += dx / L * f; v.y += dy / L * f; v.z += dz / L * f;}}   // 脸前面不鼓，保持扁脸
      P.setXYZ(i, v.x, v.y, v.z);
    }
    P.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
    if (C[kind]) {g.setAttribute('color', new THREE.BufferAttribute(colors, 3)); o.material = mat;}
    else if (kind === 'eye' && b.eye) {o.material = m0.clone(); o.material.color.set(b.eye);}
  });
  model.scale.set(b.sc[0], b.sc[1], b.sc[2]);
}

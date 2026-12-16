// node tools/v2/check_images.mjs [--update]
// 对照源码、各界面的可选项及版本库中的图片清单。--update 只补录新图，绝不自动删除旧条目。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url));
const here = path.join(root, 'v2'),
  catalog = path.join(root, 'tools/v2/image_catalog.txt');
const read = (f) => fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '');
const paths = new Map(),
  bad = new Set(),
  issues = [];
const suffix = /\.(?:jpe?g|png|gif|webp|svg|avif|bmp|ico)$/i;
function expect(p, from) {
  const key = p.replace(/^(\.\.\/|\/)?assets\//, '');
  if (!paths.has(key)) paths.set(key, new Set());
  paths.get(key).add(from);
}
function ui(p, from) {
  expect('ui/' + p, from);
}
function series(pattern, items, from) {
  for (const k of items) ui(pattern.replace('*', k), from);
}
const js = (name) => read(path.join(here, name + '.js'));
const quoted = (str) => Array.from(str.matchAll(/['"]([^'"]+)['"]/g), (m) => m[1]);
function block(name, re) {
  const body = js(name).match(re);
  if (!body) throw Error(name + ' 未找到图片清单 ' + re);
  return body[1];
}
function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const f = path.join(dir, e.name);
    return e.isDirectory() ? files(f) : [f];
  });
}
const assetDir = path.join(root, 'assets');
const names = new Set(
  files(assetDir)
    .filter((x) => suffix.test(x))
    .map((f) => path.relative(assetDir, f).split(path.sep).join('/')),
);
for (const f of files(here)) {
  if (!/\.(?:m?js|css|html|json)$/i.test(f) || /^test_/.test(path.basename(f))) continue;
  const t = read(f),
    where = path.relative(root, f);
  // 只取完整路径，忽略缓存参数、文档中的通配符及打包的 data: URL。
  for (const m of t.matchAll(
    /(?:\.\.\/|\/)?assets\/[\w./\-\u4e00-\u9fff]+\.(?:jpe?g|png|gif|webp|svg|avif|bmp|ico)\b/gi,
  ))
    expect(m[0], where);
}
// 动态拼接的 ID 直接取自各模块的注册表，缺一项就会指向出错的模块。
const art = {};
for (const [, k, v] of js('ui_art').matchAll(/export const (\w+) = (.*?);/g))
  art[k] = JSON.parse(v.replace(/^new Set\((.*)\)$/, '$1'));
for (const [name, pattern] of Object.entries({
  FOOD_HD: 'food_hd/*.webp',
  NPC_ART: 'npc/*.webp',
  SPOT_ART: 'spot/*.jpg',
  STAMP_ART: 'stamp/*.png',
  HOME_ART: 'home/home_*.jpg',
  CRUISE_ART: 'cruise/*.jpg',
  SONG_ART: 'media/song_*.webp',
  METRO_AD: 'metro/*.jpg',
  PHONE_ART: 'phone/*.webp',
  SHOP_ART: 'shop/*.webp',
  LOAD_BG: 'img/*.jpg',
}))
  series(pattern, Object.values(art[name]), 'ui_art.' + name);
for (const [k, a] of Object.entries(art.MINIGAME)) series('minigame/' + k + '/*.webp', a, 'MINIGAME.' + k);
for (const [k, a] of Object.entries(art.LIFE_ART))
  series(k === 'app' ? 'icons/*.png' : 'life/' + k + '/*.webp', a, 'LIFE_ART.' + k);
for (const k of art.JOB_ART) ui(k === 'app_job' ? 'icons/' + k + '.png' : 'job/' + k + '.webp', 'JOB_ART');
series('play/play_*.webp', quoted(block('play', /const PLAY_ART\s*=\s*new Set\(\[([\s\S]*?)\]\)/)), 'play');
series('minigame/home/*.webp', quoted(block('homecook', /const ART_NAMES\s*=\s*\[([\s\S]*?)\];/)), 'homecook');
series(
  'life/items/*.webp',
  quoted(block('item_art', /const life\s*=\s*new Set\(\[([\s\S]*?)\]\)/)),
  'item_art.life',
);
const objectValues = (n, re) => Array.from(block(n, re).matchAll(/:\s*['"]([^'"]+)['"]/g), (m) => m[1]);
series('menu/seat/*.webp', ['burger','cake','cup','dimsum','grill','pot','soup','steak','sushi'], 'dining');
series('menu/*', objectValues('item_art', /const dishes\s*=\s*\{([\s\S]*?)\};/), 'item_art.dishes');
series('fish/fish_*.webp', objectValues('item_art', /const fish\s*=\s*\{([\s\S]*?)\};/), 'item_art.fish');
series('food_hd/*.webp', objectValues('item_art', /const foodNames\s*=\s*\{([\s\S]*?)\};/), 'item_art.foodNames');
for (const file of ['item_art', 'market_art', 'wardrobe_art']) {
  if (!fs.existsSync(path.join(here, file + '.js'))) continue;
  for (const [, img] of js(file).matchAll(/['"]((?:\w+\/)+[\w-]+\.(?:png|jpg|webp))['"]/g)) ui(img, file);
}
series('achv/achv_*.webp', objectValues('phone_ui', /const ACHV_BADGE\s*=\s*\{([^}]+)\}/), 'phone_ui');
series('achv/a_*.webp', objectValues('achv', /const BADGES\s*=\s*\{([^}]+)\}/), 'achv');
for (const [file, re, pattern] of [
  ['lifeui', /const TABS\s*=\s*\[([\s\S]*?)\];/, 'life/tab_*.png'],
  ['charcreate', /const CATS\s*=\s*\{([\s\S]*?)\};/, 'cc/*.png'],
])
  series(
    pattern,
    Array.from(block(file, re).matchAll(/\[\s*['"](\w+)['"]/g), (m) => m[1]),
    file,
  );
series(
  'icons/*.png',
  Array.from(
    block('phone_ui', /const APPS\s*=\s*\[([\s\S]*?)\];/).matchAll(/\[\s*'[^']+',\s*'([\w]+)'/g),
    (m) => m[1],
  ),
  'phone_ui.APPS',
);
series('map/*.png', objectValues('task_map', /const symbols\s*=\s*\{([^}]+)\}/), 'task_map');
series('find/*.png', objectValues('scene_icons', /const findArt\s*=\s*\{([^}]+)\}/), 'scene_icons');
series('decor/room_*.png', objectValues('scene_icons', /const rooms\s*=\s*\{([^}]+)\}/), 'scene_icons');
series(
  'cruise/deck_*.png',
  quoted(block('scene_icons', /const decks\s*=\s*new Set\(\[([\s\S]*?)\]\)/)),
  'scene_icons',
);
series(
  'shop/k_*.png',
  block('scene_icons', /const shopKeys\s*=\s*new Set\(\s*'([^']+)'/).split(' '),
  'scene_icons',
);
series(
  'decor/style_*.webp',
  quoted(block('decor_data', /const STYLE_ORDER\s*=\s*\[([^\]]*)\]/)).map((k) => (k === 'luxe' ? 'luxury' : k)),
  'decor_data',
);
series('media/film_*.webp', objectValues('mediaui', /const id\s*=\s*\{([^}]+)\}\[it\.id\]/), 'mediaui');
series('npc/staff_*.webp', [1, 2, 3], 'lifeui');
series(
  'home/home_*.jpg',
  Array.from(js('homes').matchAll(/\bid:\s*['"](\w+)['"],\s*tier:/g), (m) => m[1]),
  'homes',
);
// 校对目录键，避免“文件在磁盘，但新增选项没登记”的情况。
const wearIds = new Set(
  Array.from(block('wardrobe_art', /const WEAR_ART\s*=\s*\{([^}]+)\}/).matchAll(/(\w+):\s*'/g), (m) => m[1]),
);
let category;
for (const line of block('avatar_parts', /const WEAR\s*=\s*\{([\s\S]*?)\};/).split(/\r?\n/)) {
  const next = line.match(/^\s{2}(\w+): \{/);
  if (next) category = next[1];
  for (const [, name] of line.matchAll(/(\w+): \{n: '/g)) {
    if (name !== 'none' && !wearIds.has(category + '_' + name))
      issues.push('服装未配图 ' + category + '_' + name);
  }
}
const finds = block('scene_icons', /const findArt\s*=\s*\{([^}]+)\}/);
const tasks = JSON.parse(read(path.join(here, 'data/content/taskpoints.json')));
for (const p of tasks.points)
  for (const s of p.steps)
    if (s.k === 'find')
      for (const it of s.items) {
        if (!finds.includes(it.n + ':') && !finds.includes("'" + it.n + "':")) issues.push('找物未配图 ' + it.n);
      }
const badges = block('achv', /const BADGES\s*=\s*\{([^}]+)\}/);
for (const [, id, ic] of js('achv').matchAll(/\{id:\s*'(\w+)'[^\n]+?\bic:\s*'([^']+)'/g)) {
  if (!badges.includes("'" + ic + "':")) issues.push('成就未配图 ' + id);
}
const live = paths.size;
// 其余由场景、动画帧和游戏状态决定的路径，与独立保留的文件名表比对。
// 不从现有文件反推是否缺失，删除一张动态贴图仍应在离线验收里报错。
const pending = new Set();
for (const row of read(catalog).split(/\r?\n/)) {
  if (!row.trim() || row.startsWith('#')) continue;
  const [pattern, ...ids] = row.trim().split(/\s+/);
  for (const id of ids) expect(pattern.replace('*', id), '图片清单 ' + pattern);
}
for (const name of names)
  if (/^(ui|textures\/cruise|tex|shops)\//.test(name) && !paths.has(name)) pending.add(name);
for (const [key, why] of paths) {
  if (!names.has(key)) {
    bad.add(key);
    console.error('缺少', key, '←', [...why].join(', '));
    continue;
  }
  const f = path.join(assetDir, key),
    fd = fs.openSync(f, 'r'),
    buf = Buffer.alloc(16);
  try {
    fs.readSync(fd, buf);
  } finally {
    fs.closeSync(fd);
  }
  if (
    (/\.png$/i.test(key) && buf.toString('hex', 0, 8) !== '89504e470d0a1a0a') ||
    (/\.webp$/i.test(key) &&
      (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP')) ||
    (/\.jpe?g$/i.test(key) && buf.toString('hex', 0, 3) !== 'ffd8ff')
  )
    issues.push(key);
}
if (issues.length) console.error('图片或映射异常', issues);
console.log('源码引用去重', live, '连同动态清单', paths.size, '缺失', bad.size, '其他异常', issues.length);
if (bad.size || issues.length) process.exitCode = 1;
else if (pending.size && process.argv.includes('--update')) {
  const grouped = new Map();
  for (const key of [...pending].sort()) {
    const p = path.parse(key),
      k = p.dir + '/*' + p.ext;
    if (!grouped.has(k)) grouped.set(k, []);
    grouped.get(k).push(p.name);
  }
  fs.appendFileSync(catalog, [...grouped].map(([key, ids]) => key + ' ' + ids.join(' ')).join('\n') + '\n');
  console.log('已登记', pending.size, '张新图');
} else if (pending.size) console.log('未登记的额外文件', pending.size, '确认属于游戏后可用 --update 补录。');

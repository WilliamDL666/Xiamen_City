// 食材图集保持透明，画布直接使用分格坐标。每次进厨房只加载用到的鱼种。
import { menu, prepared } from './kitchen_steps.js?v=1012';
const cache = new Map();
const prep = [
  'wedges',
  'cracked',
  'beaten',
  'strips',
  'cloves',
  'garlic',
  'minced',
  'ginger',
  'seaweed',
  'scallion',
  'basil',
  'oil',
];
let foodLayer;
// 食材图集的空白格有半透明底雾。像 3D 材质的 alphaTest 一样，只在首次绘制时作透明度测试。
function foodTexture(image) {
  if (!image.naturalWidth) return null;
  if (foodLayer) return foodLayer;
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const c = canvas.getContext('2d');
  c.drawImage(image, 0, 0);
  const pixels = c.getImageData(0, 0, image.width, image.height);
  for (let i = 3; i < pixels.data.length; i += 4) pixels.data[i] = (pixels.data[i] - 156) * 3;
  c.putImageData(pixels, 0, 0);
  return (foodLayer = canvas);
}
const raw = ['squid', 'shrimp', 'clam', 'tomato', 'egg', 'greens', 'aromatics', 'noodle', 'pork'];
function picture(url) {
  if (!cache.has(url)) {
    const im = new Image();
    im.src = new URL('../assets/ui/' + url + '.webp', import.meta.url).href;
    cache.set(url, im);
  }
  return cache.get(url);
}

export function freshKitchen(fishId, id, loadFallback) {
  const dishes = picture('minigame/home/home_dishes'),
    cut = picture('minigame/home/home_prep');
  const pans = picture('minigame/home/home_pots');
  if (pans.complete) {
    if (!pans.naturalWidth) loadFallback();
  } else pans.addEventListener('error', loadFallback, { once: true });
  const pom = fishId === 'pomfret' && picture('minigame/home/pomfret_stages');
  const ingredients = picture('minigame/home/fresh_ingredients');
  const bass = fishId === 'luyu' && picture('minigame/home/bass_stages');
  const catchArt = fishId && !bass && !pom && picture('fish/fish_' + fishId);
  const steamer = fishId && picture('minigame/home/steamer_open');
  function sprite(g, im, x, y, width, idx = 0, cols = 1, rows = 1, angle = 0, lift = false) {
    if (!im?.width) return false;
    const w = im.width / cols,
      h = im.height / rows,
      height = (width * h) / w;
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.shadowColor = lift ? '#3519075c' : '#421c0d70';
    g.shadowBlur = width * (lift ? 0.08 : 0.022);
    g.shadowOffsetY = width * (lift ? 0.08 : 0.016);
    g.drawImage(im, (idx % cols) * w, Math.floor(idx / cols) * h, w, h, -width / 2, -height / 2, width, height);
    g.restore();
    return true;
  }
  function draw(g, id, x, y, w, stage = 0, lift = false, angle = 0) {
    if (id === 'fish') {
      if (bass) return sprite(g, bass, x, y, w, stage, 1, 4, angle, lift);
      if (pom) return sprite(g, pom, x, y, w, stage, 2, 2, angle, lift);
      if (catchArt) return sprite(g, catchArt, x, y, w, 0, 1, 1, angle, lift);
    }
    const slot = prep.indexOf(id);
    if (slot >= 0 && cut.naturalWidth) {
      const sw = cut.width / 4,
        sh = cut.height * 0.25,
        row = Math.floor(slot / 4);
      g.save();
      g.translate(x, y);
      g.rotate(angle);
      g.shadowColor = '#3b200951';
      g.shadowOffsetY = w * (lift ? 0.09 : 0.021);
      g.shadowBlur = w * 0.035;
      g.drawImage(cut, (slot % 4) * sw, cut.height * [0.077, 0.366, 0.662][row], sw, sh, -w / 2, -w / 2, w, w);
      g.restore();
      return true;
    }
    const idx = raw.indexOf(id);
    return idx >= 0 && sprite(g, foodTexture(ingredients), x, y, w, idx, 3, 3, angle, lift);
  }
  function board(g, b, cuts) {
    if (!(bass || pom || catchArt)?.naturalWidth) return false;
    const x = b.cx,
      y = b.cy + b.h * 0.07,
      w = bass ? b.w * 0.89 : Math.min(b.w * 0.71, b.h * 0.85);
    draw(g, 'fish', x, y, w);
    // 三次落刀依次露出真实鱼身上的切口和姜丝。
    if (cuts > 0) {
      g.save();
      g.beginPath();
      g.rect(x - w / 2, y - w * 0.5, w * [0, 0.454, 0.59, 1][Math.min(cuts, 3)], w);
      g.clip();
      draw(g, 'fish', x, y, w, 1);
      g.restore();
    }
    draw(g, 'aromatics', b.x + b.w * 0.19, b.y + b.h * 0.23, b.w * 0.185);
    return true;
  }
  function steam(g, r, S) {
    if (!(bass || pom || catchArt)?.naturalWidth || !steamer?.naturalWidth) return false;
    const x = r.cx,
      y = r.cy - r.h * 0.05,
      w = r.w * (bass ? 0.8 : 0.62),
      st = S.act;
    sprite(g, steamer, x, r.cy, r.w);
    if (!st || S.plateFood || S.drag?.plate) return true;
    if (st.k === 'order' && S.ord.got) draw(g, 'aromatics', x, y, w * 0.32);
    if (!['heat', 'season', 'plate'].includes(st.k)) return true;
    const heat = st.k === 'heat' ? S.h.cook / st.secs : S.pan.cook;
    g.save();
    if (catchArt && heat > 0.45) g.filter = 'saturate(.62) brightness(1.12)';
    if (heat > 1.2) g.filter = 'brightness(' + Math.max(0.46, 1 - (heat - 1.2) * 0.62) + ') saturate(.76)';
    if (heat < 0.87) draw(g, 'fish', x, y, w, 1);
    if (heat > 0.45) {
      g.globalAlpha = Math.min(1, (heat - 0.45) / 0.42);
      draw(g, 'fish', x, y, w, 2);
    }
    g.restore();
    if (st.k === 'season' || st.k === 'plate') {
      const oil = st.k === 'plate' ? 1 : S.se.cnt.oil || 0,
        soy = st.k === 'plate' ? 2 : S.se.cnt.soy || 0;
      if (oil || soy) {
        g.save();
        g.translate(x, y);
        g.scale(w, w);
        g.fillStyle = soy ? 'rgba(117,47,9,.39)' : 'rgba(255,188,42,.27)';
        g.beginPath();
        g.ellipse(0, 0.04, 0.37 + 0.03 * soy, 0.085 + 0.024 * soy, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
        draw(g, 'fish', x, y, w, 2);
      }
    }
    return true;
  }
  function plate(g, x, y, width, empty = false) {
    if (!empty && catchArt?.naturalWidth && dishes.naturalWidth) {
      sprite(g, dishes, x, y, width, 8, 3, 3);
      g.save();
      g.filter = 'saturate(.68) brightness(1.08)';
      draw(g, 'fish', x, y, width * 0.77, 2);
      g.restore();
      draw(g, 'minced', x, y, width * 0.29);
      return true;
    }
    if (!empty && bass?.naturalWidth) return draw(g, 'fish', x, y, width, 3);
    if (!dishes.naturalWidth) return false;
    const slot = empty ? 8 : menu.indexOf(id);
    return sprite(g, dishes, x, y, width, slot, 3, 3);
  }
  const slot = { squid: 1, clam: 2, egg: 3, greens: 4, shrimp: 6, noodle: 7, soup: 8 };
  function pot(g, r, pot, which) {
    const i = which ?? (pot ? 5 : 0);
    const w = pans.width / 3,
      h = pans.height / 3;
    // 手柄刚好贴着分格边缘，缩进几个像素取样以免相邻锅具串色。
    g.drawImage(pans, (i % 3) * w + 5, Math.floor(i / 3) * h + 1, w - 10, h - 2, r.x, r.y, r.w, r.h);
  }
  function cook(g, r, S, isPot) {
    if (id === 'fish' || !pans.naturalWidth) return false;
    const st = S.act,
      k = st.k;
    if (!['season', 'order', 'heat', 'fold', 'plate'].includes(k) || S.plateFood || S.drag?.plate) return true;
    const x = r.cx,
      y = r.y + r.h * (isPot ? 0.384 : 0.54),
      w = r.w * (isPot ? 0.72 : 0.69),
      h = r.h * (isPot ? 0.49 : 0.52);
    const liquid = st.liquid || (id === 'noodle' && k === 'season');
    const cr = k === 'heat' ? S.h.cook / st.secs : k === 'order' || liquid ? 0 : S.pan.cook || 1;
    const fire = k === 'heat' && S.h.fire >= 0;
    if (!liquid && cr > 0.26) {
      g.save();
      g.globalAlpha = Math.min(1, (cr - 0.26) / 0.65);
      if (cr > 1.17) g.filter = 'brightness(' + Math.max(0.26, 1 - (cr - 1.17) * 0.85) + ') saturate(.72)';
      if (k === 'fold' && id !== 'shrimp') {
        g.translate(x, y);
        g.rotate(S.motion.rotation * 0.12);
        g.translate(-x, -y);
      }
      pot(g, r, isPot, slot[id]);
      g.restore();
    }
    g.save();
    g.translate(x, y);
    g.beginPath();
    g.ellipse(0, 0, w * 0.51, h * 0.5, 0, 0, 2 * Math.PI);
    g.clip();
    if (cr < 0.91) {
      g.save();
      g.globalAlpha = Math.min(1, (0.91 - cr) / 0.65);
      if (isPot || S.pan.items.includes('oil')) {
        const broth = id === 'noodle' && (S.se.cnt.shacha || k !== 'season');
        const liquidFill = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.49);
        liquidFill.addColorStop(0, broth ? '#d77431' : isPot ? '#dcf1f699' : '#f2bd464a');
        liquidFill.addColorStop(1, broth ? '#753013' : isPot ? '#8dacab88' : '#c5802035');
        g.fillStyle = liquidFill;
        g.fillRect(-w, -h, w * 2, h * 2);
      }
      if (!liquid) {
        const items = S.pan.items.filter((i) => i !== 'oil');
        items.forEach((item, i) => {
          const ox = (i - (items.length - 1) / 2) * w * 0.28;
          if (item === 'egg') {
            g.fillStyle = '#f5b629';
            g.beginPath();
            g.ellipse(ox, 0, w * 0.38, h * 0.47, 0, 0, Math.PI * 2);
            g.fill();
          } else draw(g, prepared(id, item), ox, 0, w * (item === 'aromatics' ? 0.32 : 0.66));
        });
      }
      g.restore();
    }
    if (fire)
      for (let i = 0; i < 18; i++) {
        const t = (S.t * 1.7 + i * 0.37) % 1;
        g.strokeStyle = 'rgba(255,250,200,' + (1 - t) * Math.min(1, cr * 1.4) + ')';
        g.beginPath();
        g.arc(
          Math.sin(i * 7) * w * 0.42,
          Math.cos(i * 5) * h * 0.4 - t * h * 0.11,
          (0.01 + 0.022 * t) * w,
          0,
          Math.PI * 2,
        );
        g.stroke();
      }
    g.restore();
    return true;
  }
  return {
    draw,
    board,
    steam,
    plate,
    cook,
    pot,
    get hasPans() {
      return !!pans.naturalWidth;
    },
    get ready() {
      return !!dishes.naturalWidth;
    },
    get plated() {
      return !!bass?.naturalWidth && !!steamer?.naturalWidth;
    },
  };
}

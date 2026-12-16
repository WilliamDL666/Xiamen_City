import {grip} from './kitchen_touch.js';
// 家常菜中的手上动作。坐标使用画布 CSS 像素，进度来自指针移动，不依赖帧率。
export const menu = ['squid', 'shrimp', 'clam', 'egg', 'greens', 'soup', 'noodle', 'fish'];
const sides = {
  squid: ['切段的葱姜蒜', 'aromatics', 'minced'],
  fish: ['姜片和葱丝', 'aromatics', 'minced'],
  shrimp: ['姜片', 'aromatics', 'ginger'],
  clam: ['蒜末和姜丝', 'cloves', 'minced'],
  egg: ['番茄块', 'tomato', 'wedges'],
  greens: ['蒜末', 'cloves', 'garlic'],
  soup: ['葱花', 'aromatics', 'scallion'],
  noodle: ['肉丝', 'pork', 'strips'],
};
export function prepared(id, item) {
  if (item === 'aromatics') return sides[id][2];
  return { tomato: 'wedges', egg: 'beaten', pork: 'strips' }[item] || item;
}

export function withActions(id, dish) {
  const steps = dish.steps.map((s) => ({ ...s }));
  const add = (after, action) => {
    const i = steps.findIndex((s) => s.k === after);
    const w = Math.min(8, Math.floor(steps[i].w / 2));
    steps[i].w -= w;
    steps.splice(i + 1, 0, { ...action, w });
  };
  if (id === 'egg' || id === 'soup') {
    const s = steps.find((s) => s.k === 'chop');
    Object.assign(
      s,
      id === 'egg'
        ? { t: '番茄切成小块', short: '切番茄', cuts: 4 }
        : { t: '切葱花，备好撕碎的紫菜', short: '切葱花', cuts: 3, item: 'aromatics' },
    );
    add('chop', { k: 'mix', short: '打蛋', t: '敲开鸡蛋，绕圈搅成蛋液' });
  }
  const turns = {
    squid: '翻匀酱汁，让小管均匀入味',
    egg: '轻推蛋块，裹上番茄汁',
    greens: '从锅底翻起，拌匀蒜末',
    clam: '放九层塔，快速翻两下',
    noodle: '挑散面条，让面裹上沙茶汤',
    soup: '轻轻划开蛋花和紫菜',
    shrimp: '调匀蘸碟里的酱油和香油',
  };
  if (turns[id])
    add(id === 'noodle' ? 'order' : 'season', {
      k: 'fold',
      short: id === 'shrimp' ? '调蘸碟' : dish.vessel === 'pot' ? '搅匀' : '翻炒',
      t: turns[id],
    });
  return { ...dish, steps };
}

export function handWork(id, S, L, fresh, done, note) {
  function area() {
    const m = S.act?.k === 'mix';
    const r = m
      ? L.board
      : id === 'shrimp'
        ? L.bowl
        : L[S.act?.to || (['soup', 'noodle'].includes(id) ? 'pot' : 'wok')];
    if(L.hero)return {...L.hero};
    const cx = r.cx;
    const cy = m ? r.cy : r.y + r.h * (id === 'shrimp' ? 0.43 : r === L.wok ? 0.54 : 0.38);
    const w = m ? Math.min(r.w * 0.61, r.h * 0.91) : r.w * (id === 'shrimp' ? 0.7 : r === L.wok ? 0.53 : 0.61);
    return { x: cx - w / 2, y: cy - w * 0.4, w, h: w * 0.8, cx, cy };
  }
  const active = () => ['mix', 'fold'].includes(S.act?.k);
  function start() {
    S.motion = { cracked: false, down: false, last: null, progress: 0, rotation: 0, wait: 0, side: 0 };
  }
  function hint() {
    const m = S.motion;
    if (S.act.k === 'mix') return m.cracked ? '按住蛋碗，沿碗边画圈打散蛋液' : '点砧板上的鸡蛋，把蛋打进碗里';
    const target = id === 'shrimp' ? '蘸碟' : id === 'noodle' ? '面锅' : id === 'soup' ? '汤锅' : '锅内';
    return '按住' + target + '，左右来回划动 · ' + S.act.t;
  }
  function down(p) {
    const a = area(),
      m = S.motion;
    if (Math.abs(p.x - a.cx) > a.w * 0.65 || Math.abs(p.y - a.cy) > a.h * 0.7) {
      note(hint(), true);
      return;
    }
    if (S.act.k === 'mix' && !m.cracked) {
      m.cracked = true;
      note(hint());
      return;
    }
    m.down = true;
    move(p);
  }
  function move(p) {
    const m = S.motion;
    if (!m?.down || m.wait || !active()) return;
    const a = area(),
      x = (p.x - a.cx) / a.w,
      y = (p.y - a.cy) / a.h;
    if (Math.hypot(x, y) > 0.74) {
      m.last = null;
      return;
    }
    if (S.act.k === 'mix') {
      if (Math.hypot(x, y) < 0.09) {
        m.last = null;
        return;
      }
      const theta = Math.atan2(y, x);
      if (m.last !== null) {
        const delta = Math.atan2(Math.sin(theta - m.last), Math.cos(theta - m.last));
        if (Math.abs(delta) < 1.3) {
          m.progress += Math.abs(delta) / (3 * Math.PI);
          m.rotation += delta;
        }
      }
      m.last = theta;
    } else {
      const edge = Math.abs(x) > 0.21 ? Math.sign(x) : 0;
      if (edge && edge !== m.side) {
        if (m.side) { m.progress += 0.25; m.toss=S.t; }
        m.side = edge;
      }
      m.rotation = Math.max(-0.42, Math.min(0.42, x));
    }
    if (m.progress >= 1) {
      m.progress = 1;
      m.wait = 0.45;
      m.down = false;
      note(S.act.k === 'mix' ? '蛋液打匀了' : '拌匀了，准备装盘');
    }
  }
  function up() {
    if (S.motion) {
      S.motion.down = false;
      S.motion.last = null;
    }
  }
  function tick(dt) {
    if (active() && S.motion.wait > 0 && (S.motion.wait -= dt) <= 0) done(1);
  }
  function cut(g) {
    const b = L.board,
      [, raw, cut] = sides[id],
      n = S.ch.cuts / S.act.cuts;
    const w = Math.min(b.w * 0.43, b.h * 0.62);
    fresh.draw(g, raw, b.cx + b.w * 0.135, b.cy + b.h * 0.07, w * (1 - n * 0.55));
    if (n) fresh.draw(g, cut, b.cx - b.w * 0.21, b.cy + b.h * 0.09, w * (0.44 + n * 0.48));
    if (id === 'clam') fresh.draw(g, 'basil', b.x + b.w * 0.15, b.y + b.h * 0.22, w * 0.49);
    if (id === 'soup') fresh.draw(g, 'seaweed', b.x + b.w * 0.15, b.y + b.h * 0.22, w * 0.49);
  }
  // 酱油的深浅、香油珠和反光随加料次序和筷尖位置变化，碗沿遮住下半部。
  function sauce(g) {
    const { soy, oil } = S.dip;
    if (!soy && !oil) return;
    const a = area(),
      m = S.motion,
      t = S.pour ? (S.t - S.pour.start) / 0.56 : 1;
    const swirl = m.progress * 4.6 + m.rotation * 0.65;
    const level = Math.min(1, ((soy || 0) + (oil || 0) - Math.max(0, 1 - t * 2.7)) * 0.5);
    const w = Math.min(a.w, L.bowl.h * 0.84) * (0.435 + 0.122 * level);
    if (w <= 0) return;
    g.save();
    g.translate(a.cx, a.cy + (1 - level) * a.h * 0.044);
    g.scale(w, w * 0.57);
    g.beginPath();
    g.arc(0, 0, 1, 0, Math.PI * 2);
    g.clip();
    const field = g.createRadialGradient(-0.19, -0.24, 0, 0, 0, 1);
    const tones = soy
      ? ['#452513', '#210804', '#4a1405', '#ae5720']
      : ['#ffe795', '#ebb534', '#d97f08', '#fbce41'];
    [0, 0.71, 0.965, 1].forEach((k, i) => field.addColorStop(k, tones[i]));
    g.fillStyle = field;
    g.fillRect(-1, -1, 2, 2);
    const ring = (x, y, r, from, to, col, stroke) => {
      g.strokeStyle = col;
      g.lineWidth = stroke;
      g.beginPath();
      g.arc(x, y, r, from, to);
      g.stroke();
    };
    if (oil) {
      for (let i = 0; i < 94; i++) {
        const r = 0.95 * Math.sqrt(((i * 47) % 97) / 97),
          angle = i * 2.4 + swirl * (1 - r * 0.5);
        const x = r * Math.cos(angle),
          y = r * Math.sin(angle),
          z = 0.007 + (i % 7 === 0 ? 0.052 : 0.019) * (0.5 + 0.5 * Math.sin(i * 8));
        g.fillStyle = soy ? '#b3500b8a' : '#fef19baa';
        g.beginPath();
        g.arc(x, y, z, 0, Math.PI * 2);
        g.fill();
        ring(x, y, z, 3.4, 5.5, '#ffd983c7', 0.008);
      }
    }
    const wake = m.down ? m.rotation * 1.4 : 0;
    if (m.down || t < 1)
      for (let j = 0; j < 3; j++) {
        const r = (S.t * 1.8 + j * 0.25) % 1;
        ring(wake, 0.12, r, 0.5, 2.7, 'rgba(255,204,139,' + 0.48 * (1 - r) + ')', 0.014);
        ring(wake, 0.12, r, 3.55, 5.25, 'rgba(255,232,205,' + 0.36 * (1 - r) + ')', 0.011);
      }
    ring(0, 0, 0.969, 3.23, 4.73, '#fff3d4c4', 0.019);
    ring(0, 0, 0.924, 0.29, 1.23, '#e1b3856e', 0.014);
    ring(0.06, 0.05, 0.83, 3.6, 4.32, '#fff1cc59', 0.032);
    g.restore();
  }
  function paint(g, spatula) {
    const a = area(),
      m = S.motion,
      mix = S.act.k === 'mix';
    if (mix) {
      if (!m.cracked) fresh.draw(g, 'egg', a.cx, a.cy, a.w * 0.92);
      else {
        fresh.draw(g, 'cracked', a.cx, a.cy, a.w);
        g.save();
        g.globalAlpha = m.progress;
        fresh.draw(g, 'beaten', a.cx, a.cy, a.w);
        g.restore();
      }
    }
    if (!mix && id === 'clam') fresh.draw(g, 'basil', a.cx, a.cy, a.w * 0.32, 0, false, m.rotation);
    if (mix && !m.cracked) return;
    const x = a.cx + a.w * (mix ? 0.23 * Math.cos(m.rotation) : m.rotation * 0.75),
      y = a.cy + a.h * (mix ? 0.21 * Math.sin(m.rotation) : 0.08);
    g.save();
    g.translate(x, y);
    const angle=mix ? 0.44 : 0.68 + m.rotation * 0.33;
    g.rotate(angle);
    const w = a.w;
    g.shadowColor = 'rgba(34,13,0,.37)';
    g.shadowBlur = w * 0.031;
    g.shadowOffsetY = w * 0.022;
    if (!mix && ['greens', 'clam', 'squid', 'egg'].includes(id) && spatula?.naturalWidth) {
      g.rotate(Math.PI);
      g.drawImage(spatula, -w * 0.252, -w * 0.12, w * 0.504, w * 1.31);
    } else {
      for (const sign of [-1, 1]) {
        g.save();
        g.translate(sign * w * 0.023, 0);
        g.rotate(sign * 0.052);
        const wood = g.createLinearGradient(-w * 0.02, 0, w * 0.02, 0);
        for (const [pos, c] of [
          [0, '#3e1709'],
          [0.21, '#964a19'],
          [0.42, '#e4a557'],
          [0.62, '#a4551e'],
          [1, '#371907'],
        ])
          wood.addColorStop(pos, c);
        g.fillStyle = wood;
        g.beginPath();
        g.moveTo(-w * 0.01, 0);
        g.lineTo(-w * 0.021, -w * 1.03);
        g.quadraticCurveTo(0, -w * 1.05, w * 0.021, -w * 1.03);
        g.lineTo(w * 0.01, 0);
        g.quadraticCurveTo(0, w * 0.016, -w * 0.01, 0);
        g.fill();
        g.shadowColor = 'transparent';
        for (const stripe of [0.88, 0.91, 0.95]) {
          g.fillStyle = '#431708';
          g.fillRect(-w * 0.019, -w * stripe, w * 0.038, w * 0.016);
          g.fillStyle = '#f2bb68';
          g.fillRect(-w * 0.019, -w * stripe, w * 0.038, w * 0.005);
        }
        g.restore();
      }
    }
    g.restore();
    const size=Math.min(70, Math.max(38,w*.47)), arm=w*.77;
    grip(g,x+Math.sin(angle)*arm,y-Math.cos(angle)*arm,size,-.05+angle*.15);
    const reach=mix?.51:id==='shrimp'?.53:.72;
    grip(g,a.cx-w*reach, a.cy+w*(mix||id==='shrimp'?.12:-.08),size*.94,-.25,true);
  }
  return { start, active, hint, area, down, move, up, tick, paint, sauce, cut };
}

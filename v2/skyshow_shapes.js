// v2/skyshow_shapes.js · 夜空表演：无人机图案点阵
// 做法：用 Canvas 2D 把每种图案画出来，再读像素、随机采样成 N 个点（每个点 = 一架无人机）。
// 颜色只当遮罩用（真正的显示颜色由节目单 color 决定）：
//   - 纯白 #ffffff：静止的点
//   - 纯绿 #00ff00：会动的点（白鹭翅膀、摩天轮轮盘）
//   - 纯蓝 #0000ff：特效点（沙茶面的热气）
// 采样后：图案中心在原点，x 向右、y 向上，单位米；最大边尺寸 = size。
// 本文件只给 v2/skyshow.js 用，不依赖 three。

import {ANIMAL_SHAPES} from './skyshow_animals.js?v=1012';
const WHITE = '#ffffff', GREEN = '#00ff00', BLUE = '#0000ff';

function canvas2d(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', {willReadFrequently: true});
  g.lineJoin = 'round'; g.lineCap = 'round';
  return g;
}
function circle(g, x, y, r, color) {
  g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}
function ell(g, x, y, rx, ry, color) {
  g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
}
function poly(g, pts, color) {
  g.fillStyle = color; g.beginPath();
  pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
  g.closePath(); g.fill();
}
function rect(g, x, y, w, h, color) { g.fillStyle = color; g.fillRect(x, y, w, h); }
function rr(g, x, y, w, h, r, color) {
  g.fillStyle = color; g.beginPath();
  if (g.roundRect) { g.roundRect(x, y, w, h, r); g.fill(); return; }
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill();
}
function line(g, pts, width, color) {
  g.strokeStyle = color; g.lineWidth = width; g.beginPath();
  pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
  g.stroke();
}
// 用「挖洞」方式给实心块做细节（窗格、琴键、鱼眼）
function punch(g, fn) {
  g.save(); g.globalCompositeOperation = 'destination-out';
  g.fillStyle = '#000'; g.strokeStyle = '#000';
  fn(); g.restore();
}
function centeredText(g, str, W, H, maxW, maxH, color) {
  let size = maxH;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 40; i++) {
    g.font = '300 ' + size.toFixed(1) + 'px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif';
    if (g.measureText(str).width <= maxW) break;
    size *= 0.94;
  }
  g.fillStyle = color;
  g.fillText(str, W / 2, H / 2 + size * 0.03);
  // 玩法设计 12-05：字用细体（300）再描一点点边：笔画面积小，按笔画均匀铺点时点距跟着变小，「厦」里面的横也分得开（粗体会糊成一块）；画布放大一倍保细节
  g.strokeStyle = color; g.lineJoin = 'round'; g.lineWidth = size * 0.012;
  g.strokeText(str, W / 2, H / 2 + size * 0.03);
}
// 竖向波浪线（热气、面条）
function wiggleV(g, x, y0, y1, amp, width, color) {
  g.strokeStyle = color; g.lineWidth = width; g.beginPath();
  const n = 6; g.moveTo(x, y0);
  for (let i = 1; i <= n; i++) {
    const py = y0 + (y1 - y0) * (i / n);
    const mx = x + (i % 2 ? amp : -amp);
    g.quadraticCurveTo(mx, y0 + (y1 - y0) * ((i - 0.5) / n), x, py);
  }
  g.stroke();
}
function starPts(cx, cy, R, r, n) {
  const out = [];
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + i * Math.PI / n;
    const rad = i % 2 ? r : R;
    out.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
  }
  return out;
}
function heartPath(g, cx, cy, s) {
  g.beginPath();
  g.moveTo(cx, cy + 0.45 * s);
  g.bezierCurveTo(cx - 0.10 * s, cy + 0.30 * s, cx - 0.50 * s, cy + 0.16 * s, cx - 0.50 * s, cy - 0.10 * s);
  g.bezierCurveTo(cx - 0.50 * s, cy - 0.36 * s, cx - 0.20 * s, cy - 0.52 * s, cx, cy - 0.32 * s);
  g.bezierCurveTo(cx + 0.20 * s, cy - 0.52 * s, cx + 0.50 * s, cy - 0.36 * s, cx + 0.50 * s, cy - 0.10 * s);
  g.bezierCurveTo(cx + 0.50 * s, cy + 0.16 * s, cx + 0.10 * s, cy + 0.30 * s, cx, cy + 0.45 * s);
  g.closePath();
}

// 图案表：w/h 画布尺寸、size 世界最大边（米）、anim 动画类型、metaPx 动画中心（像素坐标）
export const SHAPES = {
  ...ANIMAL_SHAPES,
  // 白鹭展翅：绿翅膀（会扇）、白身体、长颈前伸、细长喙、后拖的腿
  egret: {
    name: '白鹭展翅', w: 380, h: 220, size: 380, anim: 'flap',
    draw(g, W, H) {
      const cx = W * 0.47, cy = H * 0.55;
      const wing = () => {
        g.beginPath();
        g.moveTo(cx - W * 0.02, cy - H * 0.02);
        g.quadraticCurveTo(cx - W * 0.13, cy - H * 0.30, cx - W * 0.33, cy - H * 0.33);
        g.quadraticCurveTo(cx - W * 0.43, cy - H * 0.34, cx - W * 0.46, cy - H * 0.21);
        g.lineTo(cx - W * 0.36, cy - H * 0.12);
        g.lineTo(cx - W * 0.32, cy - H * 0.17);
        g.lineTo(cx - W * 0.29, cy - H * 0.04);
        g.lineTo(cx - W * 0.24, cy - H * 0.09);
        g.lineTo(cx - W * 0.20, cy + H * 0.03);
        g.lineTo(cx - W * 0.15, cy - H * 0.02);
        g.lineTo(cx - W * 0.11, cy + H * 0.09);
        g.quadraticCurveTo(cx - W * 0.06, cy + H * 0.06, cx - W * 0.03, cy + H * 0.10);
        g.closePath(); g.fill();
      };
      g.fillStyle = GREEN;
      wing();
      g.save(); g.translate(cx * 2, 0); g.scale(-1, 1); wing(); g.restore();
      // 身体 + 尾羽
      ell(g, cx, cy + H * 0.10, W * 0.062, H * 0.16, WHITE);
      poly(g, [[cx - W * 0.05, cy + H * 0.16], [cx - W * 0.10, cy + H * 0.33], [cx, cy + H * 0.26],
        [cx + W * 0.10, cy + H * 0.33], [cx + W * 0.05, cy + H * 0.16]], WHITE);
      // 长颈：从翅膀中间伸出来、向上探（白鹭的招牌），头 + 长喙
      line(g, [[cx + W * 0.03, cy - H * 0.02], [cx + W * 0.14, cy - H * 0.22], [cx + W * 0.20, cy - H * 0.40]], H * 0.05, WHITE);
      circle(g, cx + W * 0.205, cy - H * 0.44, H * 0.042, WHITE);
      line(g, [[cx + W * 0.24, cy - H * 0.45], [cx + W * 0.32, cy - H * 0.41]], H * 0.026, WHITE);
    },
  },

  // 双子塔：两片船帆，右侧那座更高；窗格用挖洞做出「楼」的质感
  twin_towers: {
    name: '双子塔', w: 280, h: 360, size: 300, anim: 'none',
    draw(g, W, H) {
      rect(g, W * 0.10, H * 0.845, W * 0.80, H * 0.045, WHITE);   // 底座平台
      rect(g, W * 0.46, H * 0.82, W * 0.08, H * 0.03, WHITE);     // 中间连廊
      const sail = (x0, yb, w, h) => {
        g.beginPath();
        g.moveTo(x0, yb);
        g.quadraticCurveTo(x0 - w * 0.26, yb - h * 0.42, x0 + w * 0.14, yb - h * 0.80);
        g.quadraticCurveTo(x0 + w * 0.40, yb - h * 0.94, x0 + w * 0.64, yb - h);
        g.lineTo(x0 + w * 0.98, yb - h * 0.55);
        g.quadraticCurveTo(x0 + w * 1.03, yb - h * 0.26, x0 + w * 1.08, yb);
        g.closePath(); g.fill();
      };
      g.fillStyle = WHITE;
      sail(W * 0.12, H * 0.85, W * 0.27, H * 0.50);
      sail(W * 0.54, H * 0.85, W * 0.28, H * 0.73);
      // 窗格
      punch(g, () => {
        for (let t = 0; t < 2; t++) {
          const x0 = W * (t ? 0.555 : 0.14), y0 = H * (t ? 0.245 : 0.47);
          for (let r = 0; r < 11; r++) for (let c = 0; c < 4; c++) {
            g.fillRect(x0 + c * W * 0.045 + W * 0.012, y0 + r * H * 0.038, W * 0.020, H * 0.014);
          }
        }
      });
    },
  },

  // 日光岩：一块不规则的大岩石，山顶小亭子，山下树木
  rock: {
    name: '日光岩', w: 360, h: 250, size: 330, anim: 'none',
    draw(g, W, H) {
      const pts = [[0.04, 0.95], [0.09, 0.76], [0.16, 0.68], [0.22, 0.75], [0.29, 0.48], [0.35, 0.57],
        [0.42, 0.38], [0.48, 0.47], [0.55, 0.33], [0.62, 0.28], [0.68, 0.41], [0.75, 0.55],
        [0.82, 0.62], [0.88, 0.80], [0.94, 0.95], [0.5, 0.98]];
      poly(g, pts.map(p => [W * p[0], H * p[1]]), WHITE);
      // 山顶亭子：尖顶 + 亭身 + 柱子
      poly(g, [[W * 0.545, H * 0.315], [W * 0.615, H * 0.13], [W * 0.685, H * 0.315]], WHITE);
      rect(g, W * 0.565, H * 0.30, W * 0.10, H * 0.045, WHITE);
      rect(g, W * 0.575, H * 0.335, W * 0.016, H * 0.045, WHITE);
      rect(g, W * 0.635, H * 0.335, W * 0.016, H * 0.045, WHITE);
      // 树（左下、右下）
      ell(g, W * 0.21, H * 0.80, W * 0.045, H * 0.055, WHITE);
      rect(g, W * 0.205, H * 0.82, W * 0.012, H * 0.10, WHITE);
      ell(g, W * 0.79, H * 0.74, W * 0.04, H * 0.045, WHITE);
      rect(g, W * 0.786, H * 0.76, W * 0.012, H * 0.09, WHITE);
      // 登山小径：挖出一串小台阶
      punch(g, () => {
        for (let i = 0; i < 9; i++) {
          g.fillRect(W * (0.44 + i * 0.028), H * (0.90 - i * 0.038), W * 0.030, H * 0.010);
        }
      });
    },
  },

  text_xiamen: {
    name: '「厦门」二字', w: 900, h: 460, size: 290, anim: 'shimmer', grid: true,
    draw(g, W, H) { centeredText(g, '厦门', W, H, W * 0.90, H * 0.72, WHITE); },
  },

  text_welcome: {
    name: '「欢迎你」', w: 1160, h: 460, size: 340, anim: 'shimmer', grid: true,
    draw(g, W, H) { centeredText(g, '欢迎你', W, H, W * 0.92, H * 0.70, WHITE); },
  },

  heart: {
    name: '心形', w: 300, h: 270, size: 270, anim: 'beat',
    draw(g, W, H) {
      g.fillStyle = WHITE;
      heartPath(g, W * 0.5, H * 0.5, Math.min(W, H) * 0.88);
      g.fill();
      // 里面挖一个小一点的桃心，显得有层次
      punch(g, () => {
        g.save();
        g.translate(W * 0.5, H * 0.5);
        g.scale(0.36, 0.36);
        heartPath(g, 0, 0, Math.min(W, H) * 0.88);
        g.fill();
        g.restore();
      });
    },
  },

  // 一碗沙茶面：碗 + 面条 + 筷子 + 热气（蓝色＝会动的热气）
  bowl: {
    name: '一碗沙茶面', w: 360, h: 280, size: 320, anim: 'steam',
    draw(g, W, H) {
      // 碗身
      g.fillStyle = WHITE; g.beginPath();
      g.moveTo(W * 0.15, H * 0.53);
      g.quadraticCurveTo(W * 0.22, H * 0.93, W * 0.50, H * 0.95);
      g.quadraticCurveTo(W * 0.78, H * 0.93, W * 0.85, H * 0.53);
      g.closePath(); g.fill();
      // 碗沿
      ell(g, W * 0.5, H * 0.53, W * 0.355, H * 0.05, WHITE);
      ell(g, W * 0.5, H * 0.53, W * 0.29, H * 0.032, WHITE);
      // 碗底
      rect(g, W * 0.40, H * 0.94, W * 0.20, H * 0.025, WHITE);
      // 面条（从碗里挑起来）
      wiggleV(g, W * 0.38, H * 0.50, H * 0.34, W * 0.035, H * 0.018, WHITE);
      wiggleV(g, W * 0.45, H * 0.50, H * 0.33, W * 0.030, H * 0.016, WHITE);
      wiggleV(g, W * 0.53, H * 0.50, H * 0.35, W * 0.030, H * 0.016, WHITE);
      // 筷子
      line(g, [[W * 0.56, H * 0.44], [W * 0.92, H * 0.14]], H * 0.022, WHITE);
      line(g, [[W * 0.62, H * 0.47], [W * 0.95, H * 0.20]], H * 0.020, WHITE);
      // 热气（蓝）
      wiggleV(g, W * 0.36, H * 0.30, H * 0.08, W * 0.030, H * 0.016, BLUE);
      wiggleV(g, W * 0.50, H * 0.28, H * 0.05, W * 0.034, H * 0.018, BLUE);
      wiggleV(g, W * 0.63, H * 0.30, H * 0.10, W * 0.028, H * 0.015, BLUE);
      // 葱花 / 虾：挖几个小点
      punch(g, () => {
        for (let i = 0; i < 7; i++) g.fillRect(W * (0.34 + i * 0.045), H * (0.47 + (i % 2) * 0.015), W * 0.018, H * 0.012);
      });
    },
  },

  // 立式钢琴：琴身 + 键盘（黑键挖洞）+ 琴腿 + 踏板
  piano: {
    name: '钢琴', w: 340, h: 280, size: 300, anim: 'none',
    draw(g, W, H) {
      rr(g, W * 0.16, H * 0.08, W * 0.68, H * 0.54, W * 0.02, WHITE);   // 琴身
      rect(g, W * 0.10, H * 0.60, W * 0.80, H * 0.105, WHITE);          // 键盘
      rect(g, W * 0.12, H * 0.575, W * 0.76, H * 0.03, WHITE);          // 琴盖前缘
      // 琴腿
      rect(g, W * 0.17, H * 0.70, W * 0.055, H * 0.22, WHITE);
      rect(g, W * 0.775, H * 0.70, W * 0.055, H * 0.22, WHITE);
      // 踏板
      rect(g, W * 0.40, H * 0.86, W * 0.12, H * 0.02, WHITE);
      rect(g, W * 0.56, H * 0.86, W * 0.10, H * 0.02, WHITE);
      // 琴键：黑键挖洞，白键缝挖细线
      punch(g, () => {
        for (let i = 0; i < 15; i++) g.fillRect(W * (0.115 + i * 0.052), H * 0.605, W * 0.004, H * 0.095);
        for (let i = 0; i < 5; i++) {
          const bx = W * (0.145 + i * 0.105);
          g.fillRect(bx, H * 0.605, W * 0.030, H * 0.055);
          g.fillRect(bx + W * 0.052, H * 0.605, W * 0.030, H * 0.055);
        }
        // 琴身上的装饰缝
        g.fillRect(W * 0.20, H * 0.16, W * 0.60, H * 0.008);
      });
    },
  },

  // 摩天轮：绿色＝转动的轮盘 + 吊舱，白色＝支架和底座
  ferris: {
    name: '摩天轮', w: 320, h: 340, size: 280, anim: 'spin', metaPx: [0.5, 0.37],
    draw(g, W, H) {
      const cx = W * 0.5, cy = H * 0.37, R = W * 0.345;
      // 支架
      line(g, [[cx - R * 0.62, H * 0.93], [cx, cy]], H * 0.016, WHITE);
      line(g, [[cx + R * 0.62, H * 0.93], [cx, cy]], H * 0.016, WHITE);
      rect(g, W * 0.22, H * 0.925, W * 0.56, H * 0.016, WHITE);
      // 轮盘（绿）
      g.strokeStyle = GREEN; g.lineWidth = W * 0.012;
      g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = GREEN; g.lineWidth = W * 0.007;
      g.beginPath(); g.arc(cx, cy, R * 0.93, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        line(g, [[cx, cy], [cx + Math.cos(a) * R, cy + Math.sin(a) * R]], W * 0.006, GREEN);
        // 吊舱
        const bx = cx + Math.cos(a) * R, by = cy + Math.sin(a) * R;
        rr(g, bx - W * 0.028, by - H * 0.014, W * 0.056, H * 0.030, W * 0.008, GREEN);
      }
      circle(g, cx, cy, W * 0.030, GREEN);
    },
    pivotPx: true,
  },

  // 海浪：三道卷起的浪头，浪花点点
  wave: {
    name: '海浪', w: 460, h: 210, size: 400, anim: 'wave',
    draw(g, W, H) {
      const crest = (x0, baseY, w, h) => {
        g.beginPath();
        g.moveTo(x0, baseY);
        g.quadraticCurveTo(x0 + w * 0.05, baseY - h * 0.80, x0 + w * 0.42, baseY - h * 0.94);
        g.quadraticCurveTo(x0 + w * 0.80, baseY - h * 1.02, x0 + w * 0.86, baseY - h * 0.52);
        g.quadraticCurveTo(x0 + w * 0.76, baseY - h * 0.76, x0 + w * 0.62, baseY - h * 0.58);
        g.quadraticCurveTo(x0 + w * 0.48, baseY - h * 0.36, x0 + w * 0.40, baseY - h * 0.02);
        g.closePath(); g.fill();
      };
      g.fillStyle = WHITE;
      crest(W * 0.04, H * 0.92, W * 0.30, H * 0.55);
      crest(W * 0.34, H * 0.94, W * 0.32, H * 0.72);
      crest(W * 0.64, H * 0.92, W * 0.31, H * 0.52);
      // 浪花
      for (let i = 0; i < 16; i++) {
        const x = W * (0.08 + i * 0.055), y = H * (0.36 + Math.sin(i * 1.7) * 0.07);
        circle(g, x, y, W * 0.007, WHITE);
      }
      // 水面细线
      for (let i = 0; i < 6; i++) rect(g, W * (0.06 + i * 0.15), H * (0.92 + (i % 2) * 0.025), W * 0.10, H * 0.012, WHITE);
    },
  },

  star: {
    name: '五角星', w: 290, h: 270, size: 250, anim: 'shimmer',
    draw(g, W, H) {
      poly(g, starPts(W * 0.5, H * 0.47, W * 0.42, W * 0.17, 5), WHITE);
      punch(g, () => circle(g, W * 0.5, H * 0.47, W * 0.055, '#000'));
    },
  },

  // 三角梅：三片三角苞片 + 花心 + 枝叶
  flower: {
    name: '三角梅', w: 330, h: 300, size: 280, anim: 'none',
    draw(g, W, H) {
      const cx = W * 0.5, cy = H * 0.42, R = W * 0.30;
      g.fillStyle = WHITE;
      for (let k = 0; k < 3; k++) {
        g.save(); g.translate(cx, cy); g.rotate(k * Math.PI * 2 / 3);
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(-R * 0.55, -R * 0.30, -R * 0.34, -R * 1.02);
        g.quadraticCurveTo(0, -R * 1.34, R * 0.34, -R * 1.02);
        g.quadraticCurveTo(R * 0.55, -R * 0.30, 0, 0);
        g.closePath(); g.fill();
        g.restore();
      }
      circle(g, cx, cy, W * 0.045, WHITE);
      punch(g, () => {
        circle(g, cx, cy, W * 0.032, '#000');
        circle(g, cx - W * 0.012, cy - W * 0.010, W * 0.012, '#000');
        circle(g, cx + W * 0.014, cy + W * 0.008, W * 0.010, '#000');
      });
      // 花枝 + 两片叶子
      line(g, [[cx, cy + R * 0.35], [W * 0.44, H * 0.88]], H * 0.016, WHITE);
      ell(g, W * 0.33, H * 0.76, W * 0.055, H * 0.028, WHITE);
      ell(g, W * 0.60, H * 0.83, W * 0.050, H * 0.026, WHITE);
    },
  },

  // 飞机：俯视客机，机身 + 后掠翼 + 尾翼 + 发动机
  plane: {
    name: '飞机', w: 420, h: 200, size: 400, anim: 'bob',
    draw(g, W, H) {
      // 机身
      g.fillStyle = WHITE; g.beginPath();
      g.moveTo(W * 0.06, H * 0.50);
      g.quadraticCurveTo(W * 0.20, H * 0.415, W * 0.74, H * 0.415);
      g.quadraticCurveTo(W * 0.92, H * 0.43, W * 0.95, H * 0.50);
      g.quadraticCurveTo(W * 0.92, H * 0.57, W * 0.74, H * 0.585);
      g.quadraticCurveTo(W * 0.20, H * 0.585, W * 0.06, H * 0.50);
      g.closePath(); g.fill();
      // 主翼（后掠）
      poly(g, [[W * 0.47, H * 0.455], [W * 0.27, H * 0.10], [W * 0.34, H * 0.10], [W * 0.60, H * 0.455]], WHITE);
      poly(g, [[W * 0.47, H * 0.545], [W * 0.27, H * 0.90], [W * 0.34, H * 0.90], [W * 0.60, H * 0.545]], WHITE);
      // 尾翼
      poly(g, [[W * 0.185, H * 0.47], [W * 0.105, H * 0.27], [W * 0.155, H * 0.27], [W * 0.245, H * 0.47]], WHITE);
      poly(g, [[W * 0.185, H * 0.53], [W * 0.105, H * 0.73], [W * 0.155, H * 0.73], [W * 0.245, H * 0.53]], WHITE);
      // 发动机
      ell(g, W * 0.40, H * 0.28, W * 0.035, H * 0.032, WHITE);
      ell(g, W * 0.40, H * 0.72, W * 0.035, H * 0.032, WHITE);
      // 舷窗（挖一排小点）
      punch(g, () => {
        for (let i = 0; i < 18; i++) circle(g, W * (0.245 + i * 0.030), H * 0.50, W * 0.004, '#000');
      });
    },
  },

  // 鱼：侧身鱼，尾巴会摆，整条鱼会来回游
  fish: {
    name: '鱼', w: 400, h: 220, size: 380, anim: 'swim',
    draw(g, W, H) {
      // 身体
      g.fillStyle = WHITE; g.beginPath();
      g.moveTo(W * 0.87, H * 0.50);
      g.quadraticCurveTo(W * 0.74, H * 0.27, W * 0.44, H * 0.31);
      g.quadraticCurveTo(W * 0.28, H * 0.34, W * 0.20, H * 0.43);
      g.lineTo(W * 0.20, H * 0.57);
      g.quadraticCurveTo(W * 0.28, H * 0.66, W * 0.44, H * 0.69);
      g.quadraticCurveTo(W * 0.74, H * 0.73, W * 0.87, H * 0.50);
      g.closePath(); g.fill();
      // 尾巴
      poly(g, [[W * 0.22, H * 0.50], [W * 0.04, H * 0.27], [W * 0.09, H * 0.50], [W * 0.04, H * 0.73]], WHITE);
      // 背鳍 / 腹鳍 / 胸鳍
      poly(g, [[W * 0.46, H * 0.315], [W * 0.53, H * 0.17], [W * 0.61, H * 0.30]], WHITE);
      poly(g, [[W * 0.46, H * 0.685], [W * 0.54, H * 0.83], [W * 0.61, H * 0.70]], WHITE);
      ell(g, W * 0.60, H * 0.64, W * 0.055, H * 0.035, WHITE);
      // 眼睛（挖洞）+ 鳃线
      punch(g, () => {
        circle(g, W * 0.795, H * 0.44, W * 0.018, '#000');
        g.strokeStyle = '#000'; g.lineWidth = W * 0.008;
        g.beginPath(); g.arc(W * 0.76, H * 0.50, H * 0.16, -0.9, 0.9); g.stroke();
      });
    },
  },
};

export const SHAPE_IDS = Object.keys(SHAPES);

// 随机打乱（采样前用，保证点和点分布均匀）
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

const cache = new Map();

// 把一个图案采样成 count 个点（世界坐标，米）。
// 返回：{pts: Float32Array(count*2), kind: Uint8Array(count), size, anim, pivot:[x,y], halfW, halfH}
export function sampleShape(id, count) {
  const def = SHAPES[id] || SHAPES.egret;
  count = Math.max(16, count | 0);
  const key = id + '_' + count;
  let hit = cache.get(key);
  if (hit) return hit;

  const W = def.w, H = def.h;
  const g = canvas2d(W, H);
  g.clearRect(0, 0, W, H);
  def.draw(g, W, H);

  const data = g.getImageData(0, 0, W, H).data;
  const cand = [];            // 候选像素：{x, y, k}
  let minX = W, maxX = -1, minY = H, maxY = -1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (data[i + 3] < 110) continue;
      const r = data[i], gg = data[i + 1], b = data[i + 2];
      let k = 0;
      if (gg > 110 && r < 70 && b < 70) k = 1;        // 绿：会动
      else if (b > 110 && r < 70 && gg < 70) k = 2;   // 蓝：特效
      cand.push(x, y, k);
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
  }
  if (!cand.length || maxX < 0) { minX = 0; maxX = W; minY = 0; maxY = H; }

  // 打乱后取前 count 个（点会落在图形上；特别小的图允许重复补足）
  let n = cand.length / 3;
  let order = new Uint32Array(n);
  for (let i = 0; i < n; i++) order[i] = i;
  shuffle(order);
  // 玩法设计 12-05：字（def.grid）按笔画均匀铺点：在笔画像素上按方格取点，间距按「笔画面积 / 点数」算，点不扎堆、笔画不留洞
  if (def.grid && n > count) {
    const has = new Uint8Array(W * H); for (let i = 0; i < n; i++) has[cand[i * 3 + 1] * W + cand[i * 3]] = 1;
    let step = Math.sqrt(n / count), pick = [];
    for (let tries = 0; tries < 12; tries++) {pick = [];
      for (let y = step / 2; y < H; y += step) for (let x = ((Math.floor(y / step) % 2) ? step : step / 2); x < W; x += step) {const xi = Math.round(x), yi = Math.round(y); if (xi < W && has[yi * W + xi]) pick.push(xi, yi);}
      const m = pick.length / 2; if (m >= count && m < count * 1.12) break; step *= Math.sqrt(m / count);}
    const idx = new Map(); for (let i = 0; i < n; i++) idx.set(cand[i * 3 + 1] * W + cand[i * 3], i);
    const sel = []; for (let i = 0; i < pick.length; i += 2) sel.push(idx.get(pick[i + 1] * W + pick[i]));
    const keep = new Uint32Array(sel.length); sel.forEach((v, i) => {keep[i] = v;}); shuffle(keep);   // 多出来的随机去掉几颗
    if (keep.length >= count) {order = keep; n = keep.length;}
  }

  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const span = Math.max(maxX - minX, maxY - minY) || 1;
  const scale = def.size / span;          // 米 / 像素
  const pts = new Float32Array(count * 2);
  const kind = new Uint8Array(count);
  const depth = new Float32Array(count);
  const jitter = 0.45;                    // 像素抖动，避免看出方格
  for (let i = 0; i < count; i++) {
    const j = order[i % n] * 3;
    const px = cand[j] + (Math.random() - 0.5) * jitter;
    const py = cand[j + 1] + (Math.random() - 0.5) * jitter;
    pts[i * 2] = (px - cx) * scale;
    pts[i * 2 + 1] = (cy - py) * scale;
    kind[i] = cand[j + 2];
    if (def.animal) {const nx = (px-cx)/Math.max(1,(maxX-minX)/2), ny = (cy-py)/Math.max(1,(maxY-minY)/2); depth[i] = Math.sqrt(Math.max(0,1-nx*nx)) * Math.cos(ny*1.1) * def.depth;}
  }
  const pivot = def.metaPx
    ? [(def.metaPx[0] * W - cx) * scale, (cy - def.metaPx[1] * H) * scale]
    : [0, 0];
  hit = {
    pts, kind, depth, animal: !!def.animal, size: def.size, anim: def.anim || 'none', pivot,
    halfW: (maxX - minX) / 2 * scale, halfH: (maxY - minY) / 2 * scale,
    name: def.name, shape: id,
  };
  cache.set(key, hit);
  return hit;
}

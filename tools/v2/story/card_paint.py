# 把游戏实景截图画成阿嬷的淡彩明信片（960×640）：铅笔线 + 分层淡彩 + 纸纹 + 四边留白
# 用法：python tools/v2/story/card_paint.py 截图.png assets/ui/story/card_c1.webp [x0 y0 x1 y1 裁哪一块，按比例 0～1]
import sys
import numpy as np
from PIL import Image, ImageFilter

W, H = 960, 640
def box(a, r):
    k = 2 * r + 1; p = np.pad(a, [(r + 1, r), (r + 1, r)] + [(0, 0)] * (a.ndim - 2), mode='edge').cumsum(0).cumsum(1)
    return (p[k:, k:] - p[:-k, k:] - p[k:, :-k] + p[:-k, :-k]) / (k * k)
def kuwahara(a, r):
    """四个角的小窗各算平均和方差，取最平的那个：色块干净、边缘还在，像一笔一笔铺的色"""
    h = r // 2 or 1; m = box(a, h); v = box(a * a, h).sum(2) - (m * m).sum(2); best = None
    for dy in (-h, h):
        for dx in (-h, h):
            mm = np.roll(m, (dy, dx), (0, 1)); vv = np.roll(v, (dy, dx), (0, 1))
            if best is None: best, bv = mm.copy(), vv.copy()
            else: k = vv < bv; best[k] = mm[k]; bv[k] = vv[k]
    return best
def noise(rs, s, seed=0):
    g = np.random.default_rng(rs + seed).random((H // s + 2, W // s + 2)).astype('f4')
    return np.asarray(Image.fromarray(g).resize((W, H), Image.BICUBIC))
def paint(src, out, crop=None):
    im = Image.open(src).convert('RGB')
    if crop: im = im.crop([int(crop[0] * im.width), int(crop[1] * im.height), int(crop[2] * im.width), int(crop[3] * im.height)])
    s = max(W / im.width, H / im.height); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    l, t = (im.width - W) // 2, (im.height - H) // 2; im = im.crop((l, t, l + W, t + H)); a = np.asarray(im).astype('f4') / 255
    gray = a @ np.array([.3, .59, .11], 'f4')
    c = kuwahara(kuwahara(a, 8), 6)
    # 手抖：色块边缘和线稍微错开一点
    yy, xx = np.mgrid[0:H, 0:W]; dx, dy = (noise(7, 40) - .5) * 9, (noise(8, 40) - .5) * 9
    c = c[np.clip(yy + dy, 0, H - 1).astype(int), np.clip(xx + dx, 0, W - 1).astype(int)]
    # 淡彩：压暗部、提亮、收饱和、偏暖
    lum = (c @ np.array([.3, .59, .11], 'f4'))[..., None]; c = lum + (c - lum) * 1.05; c = .36 + c * .62; c = c * np.array([1.015, 1, .965], 'f4')
    # 颜料沉在色块边上、一片深一片浅
    e = np.abs(c - box(c, 3)).sum(2); c -= np.clip(e * .55, 0, .12)[..., None]; c += ((noise(1, 90) - .5) * .09 + (noise(2, 24) - .5) * .05)[..., None]
    # 铅笔线
    g1 = np.asarray(Image.fromarray((gray * 255).astype('u1')).filter(ImageFilter.GaussianBlur(1.1))).astype('f4') / 255
    g2 = np.asarray(Image.fromarray((gray * 255).astype('u1')).filter(ImageFilter.GaussianBlur(3.2))).astype('f4') / 255
    ln = np.clip((g2 - g1 - .012) * 9, 0, 1) * (.55 + .45 * (noise(3, 3) > .28)); ln = ln[..., None] * .58
    c = c * (1 - ln) + np.array([.31, .28, .27], 'f4') * ln
    # 纸：颗粒 + 四边不齐的留白
    paper = np.array([.985, .962, .91], 'f4') + ((noise(4, 2) - .5) * .035)[..., None]
    edge = np.minimum.reduce([xx, W - 1 - xx, yy, H - 1 - yy]).astype('f4') - 26 - (noise(5, 50) - .5) * 30 - (noise(6, 9) - .5) * 8
    k = np.clip(edge / 7, 0, 1)[..., None]; c = np.clip(c, 0, 1) * (1 + ((noise(4, 2) - .5) * .06)[..., None])
    o = paper * (1 - k) + np.minimum(c, paper) * k
    Image.fromarray((np.clip(o, 0, 1) * 255).astype('u1')).save(out, quality=86, method=6)
if __name__ == '__main__':
    paint(sys.argv[1], sys.argv[2], [float(x) for x in sys.argv[3:7]] if len(sys.argv) >= 7 else None)

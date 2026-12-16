# 生图建模 12-17：交易行货物图标里能沿用的 9 种——从现有成品图取，统一成 256×256 透明 webp
# 茶叶、馅饼、牛轧糖的原图是米色底，这里按底色抠掉，影子转成半透明黑；鲜鱼用两条现有的鱼拼一张
# 用法（项目根目录）：python tools/v2/bld/trade/reuse_icons.py
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from collections import deque
A = 'assets/ui/'; OUT = A + 'trade/'


def fit(im, size=256, pad=10):
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox()); k = (size - 2 * pad) / max(im.size)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    o = Image.new('RGBA', (size, size), (0, 0, 0, 0)); o.alpha_composite(im, ((size - im.width) // 2, (size - im.height) // 2)); return o


# 白瓷、奶白糖块和米色底太像，淹不准：手描轮廓（坐标是 640 大小的图）。E = 椭圆（中心 x、y、半径 x、y），P = 多边形
HAND = {
    'tea': [('E', 421, 370, 101, 52), ('P', [(320, 372), (335, 425), (352, 460), (374, 485), (376, 503), (395, 512), (420, 515), (445, 512), (465, 501), (467, 487), (492, 460), (508, 425), (522, 372)])],
    'nzt': [('E', 267, 305, 221, 147), ('P', [(165, 240), (167, 163), (174, 151), (333, 104), (350, 106), (388, 147), (387, 240)]),
            ('P', [(279, 456), (318, 452), (345, 450), (362, 415), (488, 364), (508, 368), (522, 380), (534, 360), (547, 336), (562, 340), (578, 350), (585, 406), (545, 404), (528, 408), (524, 432), (538, 442), (552, 436), (566, 418), (584, 436), (598, 465),
                   (596, 498), (562, 496), (538, 498), (530, 514), (420, 562), (402, 562), (390, 546), (368, 558), (347, 582), (331, 570), (314, 520), (345, 514), (368, 506), (376, 490), (345, 486), (320, 498), (300, 523), (284, 490)])],
}


def hand(key, w, h, S=4):
    m = Image.new('L', (w * S, h * S), 0); d = ImageDraw.Draw(m); k = w * S / 640
    for t in HAND[key]:
        if t[0] == 'E': _, x, y, rx, ry = t; d.ellipse([(x - rx) * k, (y - ry) * k, (x + rx) * k, (y + ry) * k], fill=255)
        else: d.polygon([(x * k, y * k) for x, y in t[1]], fill=255)
    return np.asarray(m.resize((w, h), Image.LANCZOS)).astype(float) / 255


def cut(path, tol=20, shadow=.8, key=None):
    """从四边往里淹：颜色和底色同一色调（只是更暗）的都算底；暗多少就是影子多深"""
    im = Image.open(path).convert('RGB'); a = np.asarray(im).astype(float); h, w, _ = a.shape
    # 底色：四边取一圈，横竖插值出一张平滑的底
    L, R, T, B = a[:, :4].mean(1), a[:, -4:].mean(1), a[:4].mean(0), a[-4:].mean(0)
    u = np.linspace(0, 1, w)[None, :, None]; v = np.linspace(0, 1, h)[:, None, None]
    bg = (L[:, None] * (1 - u) + R[:, None] * u + T[None] * (1 - v) + B[None] * v) / 2
    lum = (a * bg).sum(2) / (bg * bg).sum(2)                 # 和底色同色调时的明暗比
    off = np.abs(a - bg * lum[..., None]).max(2)             # 偏离底色色调多少
    gx = np.abs(np.diff(a.mean(2), axis=1, prepend=a.mean(2)[:, :1])); gy = np.abs(np.diff(a.mean(2), axis=0, prepend=a.mean(2)[:1])); grad = np.maximum(gx, gy)
    ok = (off < tol) & (lum > .5) & (lum < 1.035) & (grad < 16)
    seen = np.zeros((h, w), bool); dq = deque()
    for x in range(w): dq.extend([(0, x), (h - 1, x)])
    for y in range(h): dq.extend([(y, 0), (y, w - 1)])
    while dq:
        y, x = dq.popleft()
        if y < 0 or x < 0 or y >= h or x >= w or seen[y, x] or not ok[y, x]: continue
        seen[y, x] = True; dq.extend([(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)])
    solid = Image.fromarray((~seen * 255).astype('uint8')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
    s = np.asarray(solid).astype(float) / 255
    if key == 'nzt': s = hand(key, w, h)
    elif key in HAND: s = np.maximum(s, hand(key, w, h))
    sh = np.clip((1 - lum) * shadow, 0, .45) * (1 - s)
    sh[sh < .03] = 0
    al = s + sh; rgb = (a * s[..., None] + np.array([70, 45, 25]) * sh[..., None]) / np.maximum(al, 1e-4)[..., None]
    return Image.fromarray(np.dstack([rgb, al * 255]).clip(0, 255).astype('uint8'), 'RGBA')


def save(im, k): im.save(OUT + k + '.webp', quality=90, method=6); print(k, im.size)


if __name__ == '__main__':
    for k, p in dict(shuiguo='food_hd/home_fruit', shuma='life/items/sm_earbuds', chaowan='life/items/sm_kid_plush', mingxinpian='life/items/postcard_set', heijiao='life/items/deco_gramophone').items():
        save(fit(Image.open(A + p + '.webp').convert('RGBA')), k)
    for k, p in dict(tieguanyin='tea', xianbing='xb', niuzhatang='nzt').items(): save(fit(cut(A + f'food_hd/{p}.webp', key=p)), k)
    f1, f2 = (Image.open(A + f'fish/fish_{n}.webp').convert('RGBA') for n in ('zhendiao', 'huangqi')); f1, f2 = (f.crop(f.getchannel('A').getbbox()) for f in (f1, f2))
    f1 = f1.rotate(10, Image.BICUBIC, expand=True); f2 = f2.rotate(10, Image.BICUBIC, expand=True); o = Image.new('RGBA', (440, 440), (0, 0, 0, 0)); o.alpha_composite(f1, (70, 20)); o.alpha_composite(f2, (20, 150)); save(fit(o), 'xianyu')

# 开始界面背景：把 UI_13 里画死的旧 Logo 和三个按钮抹掉（拉普拉斯扩散补全 + 一点颗粒），
# 输出 assets/ui/img/bg_title_clean.jpg；新的小 Logo 和按钮由网页自己画。
# 用法：python -I tools/ui/clean_title_bg.py
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

im = Image.open('参考图/UI/UI_13_开始.png').convert('RGB')
W, H = im.size
mask = Image.new('L', (W, H), 0); d = ImageDraw.Draw(mask)
d.rounded_rectangle((26, 36, 660, 362), 60, 255)      # 旧 Logo（含花、闪光、「1:1 玩具城市」）
d.rounded_rectangle((52, 392, 532, 846), 70, 255)     # 三个按钮
d.polygon([(560, 40), (650, 40), (650, 140), (560, 140)], 255)   # Logo 右上的闪光线
d.polygon([(455, 362), (540, 362), (540, 432), (455, 432)], 255) # 「开始游戏」上方的闪光线
mask = mask.filter(ImageFilter.MaxFilter(9))
M = np.asarray(mask) > 0
A = np.asarray(im).astype(np.float32)

def inpaint(img, m, iters):
    out = img.copy()
    # 先用缩小图得到粗解，再放大当初值
    if min(img.shape[:2]) > 64:
        small = np.asarray(Image.fromarray(img.astype(np.uint8)).resize((img.shape[1] // 2, img.shape[0] // 2), Image.BILINEAR)).astype(np.float32)
        ms = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((img.shape[1] // 2, img.shape[0] // 2), Image.NEAREST)) > 0
        cs = inpaint(small, ms, iters)
        up = np.asarray(Image.fromarray(cs.astype(np.uint8)).resize((img.shape[1], img.shape[0]), Image.BILINEAR)).astype(np.float32)
        out[m] = up[m]
    for _ in range(iters):
        avg = (np.roll(out, 1, 0) + np.roll(out, -1, 0) + np.roll(out, 1, 1) + np.roll(out, -1, 1)) / 4
        out[m] = avg[m]
    return out

R = inpaint(A, M, 120)
# 天空、海面基本是横向渐变：按行在洞的左右两边取色做线性插值，比纯扩散干净；再竖向轻糊一下去条纹
L = A.copy()
for y in range(H):
    xs = np.where(M[y])[0]
    if not len(xs): continue
    a0, b0 = xs[0], xs[-1]
    cl = A[y, max(0, a0 - 7):max(1, a0 - 2)].mean(0) if a0 > 3 else None
    cr = A[y, b0 + 2:b0 + 7].mean(0)
    if cl is None: cl = cr
    t = np.linspace(0, 1, b0 - a0 + 1)[:, None]
    L[y, a0:b0 + 1] = cl * (1 - t) + cr * t
# 680 行往下原来是花丛和栏杆，左右插值会拉出彩条：直接让海面往下延伸（花丛在洞外面，会自然盖在海上）
Y0 = 672
for y in range(Y0, H):
    k = min(1, (y - Y0) / 24)
    L[y][M[y]] = L[Y0][M[y]] * k + L[y][M[y]] * (1 - k)
Lb = np.asarray(Image.fromarray(np.clip(L, 0, 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(10))).astype(np.float32)
w = np.where(np.arange(H)[:, None, None] >= Y0, 1.0, .75)
R = np.where(M[..., None], Lb * w + R * (1 - w), R)
rng = np.random.default_rng(7)
R[M] += rng.normal(0, 2.2, R[M].shape)                 # 一点颗粒，别太“塑料”
out = Image.fromarray(np.clip(R, 0, 255).astype(np.uint8))
# 边缘柔一下
soft = mask.filter(ImageFilter.GaussianBlur(16))
out = Image.composite(out, im, soft)
out.save('assets/ui/img/bg_title_clean.jpg', quality=88, optimize=True)
print('ok', out.size)

# 顺便把旧 Logo 单独抠出来（原图减去补好的背景，差得多的就是 Logo），给网页按小尺寸用
clean = np.asarray(Image.open('assets/ui/img/bg_title_clean.jpg').convert('RGB')).astype(np.float32)
box = (20, 30, 668, 368)
o = A[box[1]:box[3], box[0]:box[2]]; c = clean[box[1]:box[3], box[0]:box[2]]
diff = np.abs(o - c).max(2)
al = np.clip((diff - 18) / 30, 0, 1)
am = Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
# 底板颜色和天空接近，差值小会变半透明：把前景（差值够大的）连同它围住的洞一起填实
from PIL import ImageDraw as _D
fg = Image.fromarray(((al > .5) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))
ext = fg.copy(); _D.floodfill(ext, (0, 0), 128); _D.floodfill(ext, (ext.width - 1, ext.height - 1), 128)
solid = Image.fromarray(((np.asarray(ext) != 128) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1))
am = Image.fromarray(np.maximum(np.asarray(am), np.asarray(solid)).astype(np.uint8))
am = Image.fromarray((np.asarray(am) * (np.asarray(solid) > 8)).astype(np.uint8))    # 不在实心区域里的零碎（光晕）去掉
logo = Image.fromarray(o.astype(np.uint8)).convert('RGBA'); logo.putalpha(am)
logo = logo.crop(logo.getbbox()); logo.save('assets/ui/img/logo.png', optimize=True); print('logo', logo.size)

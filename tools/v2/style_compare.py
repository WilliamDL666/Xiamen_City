# 商场风格对比（总策划 12-23）：新截图和 SM / 万象城样板并排，量饱和度、明度，差太多就报不过
# python -X utf8 tools/v2/style_compare.py 输出.jpg 样板名=新截图.jpg [样板名=新截图.jpg …]
# 样板名是 docs/img/codex/detail1010/img/after-<名>.jpg，例如 mixcIn2（咖啡）mixcIn3（中餐）mixcIn8（珠宝）mixcIn1in（时装）
#   smIn3（运动鞋）smIn4（快餐）smIn5（快时尚）smIn6（书店）sm2In0（火锅）sm2In10（茶餐）mxp-bench（万象城走廊）smp-bench（SM 走廊）mxp-gate（导览牌）
# 新截图要求：主相机、画风全开、关掉界面，单张原图，不要拼图、不要加字
import sys
from PIL import Image, ImageDraw, ImageFont
import numpy as np
REF = 'docs/img/codex/detail1010/img/after-%s.jpg'
def stat(im):
    a = np.asarray(im.resize((320, max(1, 320 * im.height // im.width))).convert('HSV')).astype(float) / 255
    return a[..., 1].mean(), a[..., 2].mean()
def main():
    if len(sys.argv) < 3: print(__doc__ or '用法见文件开头'); return 2
    F = ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', 18); rows = []; bad = 0
    for p in sys.argv[2:]:
        name, new = p.split('=', 1)
        a, b = Image.open(REF % name).convert('RGB'), Image.open(new).convert('RGB'); (s0, v0), (s1, v1) = stat(a), stat(b)
        ok = s1 >= s0 * .8 and v1 >= v0 * .9; bad += not ok
        print(f'{"过  " if ok else "不过"} {name}: 饱和度 {s1:.2f}（样板 {s0:.2f}） 明度 {v1:.2f}（样板 {v0:.2f}） {new}')
        ims = [i.resize((800, i.height * 800 // i.width)) for i in (a, b)]
        for i, t in zip(ims, (f'样板 {name}', f'新的 饱和 {s1:.2f} 明度 {v1:.2f}')):
            ImageDraw.Draw(i).text((8, 6), t, font=F, fill=(255, 255, 0), stroke_width=2, stroke_fill=(0, 0, 0))
        rows.append(ims)
    W = Image.new('RGB', (1605, sum(max(i.height for i in r) + 5 for r in rows))); y = 0
    for r in rows:
        W.paste(r[0], (0, y)); W.paste(r[1], (805, y)); y += max(i.height for i in r) + 5
    W.save(sys.argv[1], quality=86); print('并排图', sys.argv[1]); return 1 if bad else 0
if __name__ == '__main__': sys.exit(main())

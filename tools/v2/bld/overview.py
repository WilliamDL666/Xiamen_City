# 12 栋楼渲染总览：每格左正面、右背面 → docs/img/bld/总览_12栋.jpg
# 用法（系统 Python）：python tools/v2/bld/overview.py [res]   （加 res 出普通居民楼的总览 总览_居民楼.jpg）
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
D = os.path.join(ROOT, 'docs', 'img', 'bld')
ITEMS = [('towers', '世茂双子塔'), ('dijing', '帝景苑'), ('lvfa', '绿发新时代广场'), ('ccb', '建设银行大厦'), ('fortune', '财富中心'), ('coast', '海岸国际酒店'),
         ('cterm', '邮轮中心'), ('huizhan', '会展中心'), ('gangqin', '钢琴码头'), ('dyterm', '第一码头客运站'), ('lujiang', '鹭江宾馆'), ('laiya', '莱雅百货')]
import sys
RES = [('res_r01', 'R01 老城多层'), ('res_r02', 'R02 外廊宿舍'), ('res_r03', 'R03 街边商住'), ('res_r04', 'R04 小区小高层'), ('res_r05', 'R05 新高层'), ('res_r06', 'R06 城中村握手楼'),
       ('res_r07', 'R07 闽南红砖古厝'), ('res_r08', 'R08 番仔楼'), ('res_r09', 'R09 鼓浪屿别墅'), ('res_r10', 'R10 楼顶立面小件')]
NAME = '总览_12栋.jpg'
if len(sys.argv) > 1 and sys.argv[1] == 'res': ITEMS, NAME = RES, '总览_居民楼.jpg'
font = ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', 30)

def load(p, box):
    im = Image.open(p).convert('RGBA'); bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im); im = bg.convert('RGB')
    bb = Image.eval(im.convert('L'), lambda v: 255 if v < 250 else 0).getbbox()
    if bb: im = im.crop(bb)
    im.thumbnail(box); return im

CW, CH, COLS = 600, 640, 4
out = Image.new('RGB', (CW * COLS, CH * ((len(ITEMS) + COLS - 1) // COLS)), 'white'); d = ImageDraw.Draw(out)
for i, (k, n) in enumerate(ITEMS):
    x0, y0 = (i % COLS) * CW, (i // COLS) * CH
    for j, v in enumerate(('front', 'back')):
        p = os.path.join(D, f'{k}_{v}.png')
        if not os.path.exists(p): continue
        im = load(p, (CW // 2 - 10, CH - 70))
        out.paste(im, (x0 + j * CW // 2 + (CW // 2 - im.width) // 2, y0 + 50 + (CH - 70 - im.height) // 2))
    d.text((x0 + 16, y0 + 8), n, fill=(40, 40, 40), font=font)
    d.rectangle([x0, y0, x0 + CW - 1, y0 + CH - 1], outline=(225, 225, 225))
fp = os.path.join(D, NAME); out.save(fp, quality=88); print(fp)

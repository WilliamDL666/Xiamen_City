# 中华城外壳的店招图集（地编 12-23）：廊下挂的店名直接取室内数据（v2/mall_zhonghua.js 的 L1 铺位），外面招牌和里面的店是同一家。
# 用法：python tools/v2/mall_zhonghua_signs.py   （要 node、Pillow）→ raw/mall_build/zh_signs.npy + zh_signs.json，然后跑 mall_zhonghua_shell.py
import json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont
ROOT = 'F:/ZUOPINJI/XiamenToyCity/'; OUT = ROOT + 'raw/mall_build/'
JS = '''const R='file:///%sv2/';const C=await import(R+'mall_core.js'),Z=await import(R+'mall_zhonghua.js');
const L=C.layout(Z.DEF,{raster:false});process.stdout.write(JSON.stringify(L.levels[1].plots.filter(o=>o.kind!=='svc'&&o.kind!=='stair').map(o=>({id:o.id,name:o.name,cat:o.cat,parts:o.parts.map(p=>p.poly)}))));''' % ROOT
with tempfile.TemporaryDirectory() as td:
    f = os.path.join(td, 'd.mjs'); open(f, 'w', encoding='utf-8').write(JS)
    plots = json.loads(subprocess.run(['node', f], capture_output=True, check=True).stdout.decode('utf-8'))
plots = [o for o in plots if o['id'][0] in 'FS' or o['id'] == 'WB']          # 沿街和内院一圈的铺；岛铺、后排朝不到外面
sys.path.insert(0, ROOT + 'tools/v2'); sys.dont_write_bytecode = True
from mall_front_tex import CREAM, GOLD, INK
W, H, COLS, CW, CH, VW, VH = 1024, 1280, 3, 341, 75, 78, 300                 # 上半：横店招 341 × 75；下半（675 起）：竖挂的老式招牌 78 × 300，一行 13 块
# 业态 → 橱窗种类（mall_zhonghua_shell.py 的 zh_w_*）、英文小字。不用真品牌的配色
ST = {'jewel': ('gem', 'JEWELLERY'), 'glasses': ('optic', 'OPTICAL'), 'beauty': ('gem', 'BEAUTY'), 'wear': ('wear', 'FASHION'), 'bag': ('bag', 'SHOES'), 'cake': ('sweet', 'BAKERY'), 'home': ('toy', 'GIFTS'), 'tech': ('tech', 'DIGITAL'),
      'drink': ('cafe', 'COFFEE'), 'flower': ('flower', 'FLOWERS')}
COL = [('#2f6b58', CREAM), ('#a8432c', '#ffe2a6'), (CREAM, '#a8432c'), ('#2f6f98', CREAM), ('#e08a35', '#fff8e4'), ('#1f4d40', '#ffd98a')]     # 墨绿、红砖、奶白、花砖蓝、橙、深绿轮换
im = Image.new('RGB', (W, H), INK); d = ImageDraw.Draw(im); EN = {'腕表': 'WATCHES', '免税店': 'DUTY FREE'}; KD = {'免税店': 'market', '腕表': 'gem', '面包店': 'sweet'}
fnt = lambda s, b='msyhbd.ttc': ImageFont.truetype('C:/Windows/Fonts/' + b, s)
def frame(x, y, w, h, bg):
    d.rectangle([x, y, x + w - 1, y + h - 1], fill=INK); d.rectangle([x + 3, y + 3, x + w - 4, y + h - 4], fill=bg); d.rectangle([x + 8, y + 8, x + w - 9, y + h - 9], outline=GOLD, width=3)
def cell(k, name, en):
    bg, fg = COL[k % 6] if k else ('#a8432c', '#ffe2a6'); x, y = k % COLS * CW, k // COLS * CH; frame(x, y, CW, CH, bg)
    d.text((x + CW / 2, y + CH * .43), name, font=fnt(min(39, int(280 / len(name)))), fill=fg, anchor='mm'); d.text((x + CW / 2, y + CH * .8), ' '.join(en), font=fnt(10, 'arialbd.ttf'), fill=fg, anchor='mm')
    vx, vy = k % 13 * VW, 675 + k // 13 * VH; frame(vx, vy, VW, VH, bg); n = len(name); s = min(50, int(250 / n)); st = min(62, 262 / n)
    for i, ch in enumerate(name): d.text((vx + VW / 2, vy + VH / 2 + (i - (n - 1) / 2) * st), ch, font=fnt(s), fill=fg, anchor='mm')
    return {'uv': [x / W, y / H, (x + CW) / W, (y + CH) / H], 'vuv': [vx / W, vy / H, (vx + VW) / W, (vy + VH) / H]}
out = [{'id': '', 'name': '中华城', 'win': 'book', 'poly': [], **cell(0, '中华城', 'C-CITY')}]
for k, o in enumerate(plots): w, en = ST.get(o['cat'], ST['wear']); out.append({'id': o['id'], 'name': o['name'], 'win': KD.get(o['name'], w), 'poly': o['parts'], **cell(k + 1, o['name'], EN.get(o['name'], en))})
assert len(out) <= 26, len(out)
# 门头和山花的字：一张小图集（立体字太费面）
nm = Image.new('RGB', (1024, 448), '#1f4d40'); q = ImageDraw.Draw(nm); NM = {}
def name(key, txt, x, y, w, h, bg='#1f4d40', fg='#ffd76a', s=.62):
    q.rectangle([x, y, x + w - 1, y + h - 1], fill=bg); q.rectangle([x + 5, y + 5, x + w - 6, y + h - 6], outline=GOLD, width=3 if h < 120 else 5); q.text((x + w / 2, y + h / 2 - 1), txt, font=fnt(int(h * s)), fill=fg, anchor='mm'); NM[key] = [x / 1024, 1 - (y + h) / 448, (x + w) / 1024, 1 - y / 448]
name('title', '中 华 城', 0, 0, 600, 200, s=.68)
for i, (k, t) in enumerate((('正门', '中 华 城'), ('西门', '中华城 · 西门'), ('南区正门', '中华城 · 南区正门'), ('东南门', '中华城 · 东南门'), ('后门', '中华城 · 石顶街'), ('盒马', '盒马鲜生  B1'))): name(k, t, i % 2 * 512, 204 + i // 2 * 81, 512, 80, *(('#2f6f98', '#fff6da') if k == '盒马' else ()))
np.save(OUT + 'zh_names.npy', np.asarray(nm, np.uint8)); json.dump(NM, open(OUT + 'zh_names.json', 'w', encoding='utf-8'), ensure_ascii=False); im = im.resize((768, 960), Image.LANCZOS).quantize(24, dither=0).convert('RGB'); nm = nm.quantize(12, dither=0).convert('RGB')
np.save(OUT + 'zh_signs.npy', np.asarray(im, np.uint8)); json.dump(out, open(OUT + 'zh_signs.json', 'w', encoding='utf-8'), ensure_ascii=False)
im.save(OUT + 'zh_signs_preview.png'); print('店招', len(out), '家')

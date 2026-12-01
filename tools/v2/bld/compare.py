# 渲染图和参考图并排拼成对照图：上排参考图（正面 | 背面），下排 Blender 渲染（正面 | 背面），白底
# 用法（系统 Python）：python tools/v2/bld/compare.py <key> <参考图编号前缀，如 05_财富中心> [参考图文件夹名，缺省 生成参考_24张]
import sys, os, glob
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
key, pre = sys.argv[1], sys.argv[2]
REF = os.path.join(ROOT, '参考图', sys.argv[3] if len(sys.argv) > 3 else '生成参考_24张'); IMG = os.path.join(ROOT, 'docs', 'img', 'bld')
refs = [next(iter(sorted(glob.glob(os.path.join(REF, f'{pre}_{v}*.png')))), None) for v in ('正面', '背面')]
rens = [os.path.join(IMG, f'{key}_{v}.png') for v in ('front', 'back')]
H = 700
def load(p):
    if not p or not os.path.exists(p): return Image.new('RGB', (580, H), 'white')
    im = Image.open(p).convert('RGBA'); bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im); im = bg.convert('RGB')
    bb = Image.eval(im.convert('L'), lambda v: 255 if v < 250 else 0).getbbox()
    if bb: im = im.crop(bb)
    im.thumbnail((900, H - 20)); c = Image.new('RGB', (max(580, im.width + 20), H), 'white'); c.paste(im, ((c.width - im.width) // 2, (H - im.height) // 2)); return c
tiles = [load(p) for p in refs + rens]
w = max(tiles[0].width + tiles[1].width, tiles[2].width + tiles[3].width)
out = Image.new('RGB', (w, H * 2), 'white')
out.paste(tiles[0], (0, 0)); out.paste(tiles[1], (tiles[0].width, 0)); out.paste(tiles[2], (0, H)); out.paste(tiles[3], (tiles[2].width, H))
fp = os.path.join(IMG, f'{key}_对照.jpg'); out.save(fp, quality=88); print(fp)

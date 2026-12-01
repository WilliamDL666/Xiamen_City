# 把 glb 里嵌的大贴图缩小（默认最长边 > 2048 的缩到 2048），网格、材质、节点一律不动，只换图片数据、重排二进制块
# 用法：python tools/v2/shrink_glb_tex.py [--max 2048] [--q 88] [--backup 目录] 文件.glb ...
# 为什么：Tripo 出的地标模型每个嵌一张 4096×4096 的 JPG，37 张进显卡（带 mipmap）约 3GB，加载慢、显存吃紧；
#        游戏里 toyfy 本来就按模糊一档的 mip 取样，2048 和 4096 看不出差别（生图建模 · 加载提速，2026-11-30）
import sys, os, json, struct, io, shutil
from PIL import Image

args = sys.argv[1:]; MAX, Q, BAK = 2048, 88, None
while args and args[0].startswith('--'):
    k = args.pop(0)
    if k == '--max': MAX = int(args.pop(0))
    elif k == '--q': Q = int(args.pop(0))
    elif k == '--backup': BAK = args.pop(0)

def pad4(b, fill=b'\0'): return b + fill * ((4 - len(b) % 4) % 4)

def shrink(path):
    raw = open(path, 'rb').read()
    magic, ver, total = struct.unpack('<III', raw[:12]); assert magic == 0x46546C67
    jl, jt = struct.unpack('<II', raw[12:20]); J = json.loads(raw[20:20 + jl]); off = 20 + jl
    bl, bt = struct.unpack('<II', raw[off:off + 8]); BIN = raw[off + 8:off + 8 + bl]
    views = J['bufferViews']; repl = {}; changed = []
    for im in J.get('images', []):
        if 'bufferView' not in im: continue
        v = views[im['bufferView']]; o = v.get('byteOffset', 0); data = BIN[o:o + v['byteLength']]
        img = Image.open(io.BytesIO(data)); w, h = img.size
        if max(w, h) <= MAX: continue
        s = MAX / max(w, h); img = img.convert('RGBA' if im.get('mimeType') == 'image/png' and img.mode in ('RGBA', 'LA', 'P') else 'RGB').resize((round(w * s), round(h * s)), Image.LANCZOS)
        out = io.BytesIO()
        if im.get('mimeType') == 'image/png': img.save(out, 'PNG', optimize=True)
        else: img.save(out, 'JPEG', quality=Q, optimize=True, progressive=False)
        repl[im['bufferView']] = out.getvalue(); changed.append((w, h, img.size[0], len(data), len(repl[im['bufferView']])))
    if not repl: return None
    nb = bytearray()
    for i, v in enumerate(views):
        o = v.get('byteOffset', 0); data = repl.get(i, BIN[o:o + v['byteLength']])
        while len(nb) % 4: nb.append(0)
        v['byteOffset'] = len(nb); v['byteLength'] = len(data); nb += data
    J['buffers'][0]['byteLength'] = len(nb)
    js = pad4(json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode('utf-8'), b' '); bb = pad4(bytes(nb))
    outb = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bb)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bb), 0x004E4942) + bb
    if BAK:
        dst = os.path.join(BAK, path.replace(':', '').replace('\\', '/').lstrip('/')); os.makedirs(os.path.dirname(dst), exist_ok=True)
        if not os.path.exists(dst): shutil.copy2(path, dst)
    open(path, 'wb').write(outb)
    return len(raw), len(outb), changed

tot0 = tot1 = 0
for p in args:
    r = shrink(p)
    if not r: continue
    a, b, ch = r; tot0 += a; tot1 += b
    print('%-40s %6.2f MB -> %6.2f MB  %s' % (p, a / 1048576, b / 1048576, ', '.join('%dx%d->%d' % (c[0], c[1], c[2]) for c in ch)))
print('total %.1f MB -> %.1f MB' % (tot0 / 1048576, tot1 / 1048576))

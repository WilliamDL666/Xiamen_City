# 统计 assets 里的图和模型解开后有多大（只读文件头，不占内存）。用法：python -I tools/v2/asset_weight.py [前几名，默认 20]
# 显存按 RGBA 每像素 4 字节、带多级缩小图再乘 4/3 估；压缩贴图（ktx2）不在内。模型：各网格顶点数相加（同一份网格只算一次），内嵌的图另外算。
import io, json, os, struct, sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
N = int(sys.argv[1]) if len(sys.argv) > 1 else 20
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
mb = lambda w, h: w * h * 4 * 4 / 3 / 1e6
def glb(path):
    with open(path, 'rb') as f:
        if f.read(4) != b'glTF': return None
        f.read(8); n, _ = struct.unpack('<II', f.read(8)); j = json.loads(f.read(n)); base = f.tell() + 8
        verts = sum({p['attributes']['POSITION']: j['accessors'][p['attributes']['POSITION']]['count'] for m in j.get('meshes', []) for p in m['primitives'] if 'POSITION' in p['attributes']}.values())
        tris = sum(j['accessors'][p['indices']]['count'] if 'indices' in p else j['accessors'][p['attributes']['POSITION']]['count'] for m in j.get('meshes', []) for p in m['primitives'] if 'POSITION' in p['attributes']) // 3
        imgs = []
        for i in j.get('images', []):
            if 'bufferView' not in i: continue
            b = j['bufferViews'][i['bufferView']]; f.seek(base + b.get('byteOffset', 0))
            try: imgs.append(Image.open(io.BytesIO(f.read(b['byteLength']))).size)
            except Exception: imgs.append((0, 0))
        return verts, tris, imgs
def scan():
    I, M = {}, {}
    for r, _, fs in os.walk(os.path.join(ROOT, 'assets')):
        for n in fs:
            p = os.path.join(r, n); k = os.path.relpath(p, ROOT).replace('\\', '/'); e = n.lower().rsplit('.', 1)[-1]
            try:
                if e in ('jpg', 'jpeg', 'png', 'webp'): I[k] = Image.open(p).size
                elif e == 'glb':
                    g = glb(p)
                    if g: M[k] = g
            except Exception as x: print('读不了', k, x, file=sys.stderr)
    return I, M
if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8'); I, M = scan()
    print(f'图 {len(I)} 张，模型 {len(M)} 个')
    print('== 图（解开后 MB，宽x高）'); [print(f'{mb(*s):7.1f} {s[0]}x{s[1]} {k}') for k, s in sorted(I.items(), key=lambda q: -mb(*q[1]))[:N]]
    print('== 模型（万顶点，万三角，内嵌图张数和 MB）'); [print(f'{v / 1e4:6.1f} {t / 1e4:6.1f} {len(i)}张 {sum(mb(*s) for s in i):6.1f} {k}') for k, (v, t, i) in sorted(M.items(), key=lambda q: -q[1][0])[:N]]
    print('== 内嵌图最重的模型（MB）'); [print(f'{sum(mb(*s) for s in i):7.1f} {len(i)}张 最大{max(i)} {k}') for k, (v, t, i) in sorted(M.items(), key=lambda q: -sum(mb(*s) for s in q[1][2]))[:N] if i]

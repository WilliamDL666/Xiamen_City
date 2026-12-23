# 老楼地标细模的包围盒（地编 12-24）→ v2/data/tripo_box.json，给 v2/tripo_lazy.js 晚载细模用。
# 重新导入这些模型后要再跑一次；忘了跑也不会错：版本对不上时游戏照旧开机载细模。用法：python -X utf8 tools/v2/tripo_box.py
import json, struct, os
import numpy as np
D = 'assets/tripo/out/'; idx = json.load(open(D + 'index.json', encoding='utf8')); cfg = json.load(open('v2/data/tripo_landmarks.json', encoding='utf8'))['items']
SKIP = {'songen'}          # night_lights.js 直接用它的细模
SC = {5120: 127, 5121: 255, 5122: 32767, 5123: 65535}
def mat(n):
    if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
    x, y, z, w = n.get('rotation', [0, 0, 0, 1]); R = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
    M = np.eye(4); M[:3, :3] = R * np.array(n.get('scale', [1, 1, 1])); M[:3, 3] = n.get('translation', [0, 0, 0]); return M
out = {}
for it in idx:
    e = cfg.get(it['id'])
    if it.get('prop') or not it.get('lo') or not e or e.get('类') == '道具' or e.get('x') is None or e.get('inside') or it['id'] in SKIP: continue
    b = open(D + it['id'] + '.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n])
    import io; from PIL import Image
    px = 0
    for im in j.get('images', []):
        v = j['bufferViews'][im['bufferView']]; s = 28 + n + v.get('byteOffset', 0); w, h = Image.open(io.BytesIO(b[s:s + v['byteLength']])).size; px += w * h
    if px < 4e6: continue      # 贴图小的（商场外壳、写字楼）不值得晚载
    lo, hi = np.full(3, 1e9), np.full(3, -1e9)
    def walk(i, P):
        global lo, hi
        nd = j['nodes'][i]; M = P @ mat(nd)
        if 'mesh' in nd:
            for p in j['meshes'][nd['mesh']]['primitives']:
                a = j['accessors'][p['attributes']['POSITION']]; k = 1 / SC[a['componentType']] if a.get('normalized') else 1
                for c in np.ndindex(2, 2, 2):
                    q = (M @ np.array([(a['max'] if c[t] else a['min'])[t] * k for t in range(3)] + [1]))[:3]; lo = np.minimum(lo, q); hi = np.maximum(hi, q)
        for c in nd.get('children', []): walk(c, M)
    for r in j['scenes'][j.get('scene', 0)]['nodes']: walk(r, np.eye(4))
    out[it['id']] = {'v': it['v'], 'box': [[round(float(x), 4) for x in lo], [round(float(x), 4) for x in hi]]}
json.dump(out, open('v2/data/tripo_box.json', 'w', encoding='utf8'), ensure_ascii=False); print(len(out), '座', ' '.join(out))

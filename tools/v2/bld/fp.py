# 从 v2/data/world.json 的 W.lmk 取各栋楼的真实占地，换算到模型自己的坐标（Blender：原点占地中心、正面朝 -Y），写 tools/v2/bld/fp.json
# 用法（系统 Python）：python tools/v2/bld/fp.py
# 每栋楼输出：c 世界中心 [x, z]、face 朝向角（游戏里 rotation.y；正面朝世界 (sin f, cos f)）、g 地面高、h 高度、poly Blender 局部轮廓 [[bx, by], ...]
# 朝向规则 FRONT：'sea' = 朝最近的海岸线点；数字 = 直接给世界方向角；('vec', fx, fz) = 给世界方向向量；缺省 = 有 face 的沿用
import json, math, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
W = json.load(open(os.path.join(ROOT, 'v2', 'data', 'world.json'), encoding='utf-8'))
L = W['lmk']
COAST = [p for line in W.get('coast', []) for p in line]

FRONT = {
    'fortune': 'sea', 'ccb': 'sea', 'coast': 'sea', 'lvfa': 'sea', 'dyterm': 'land',
}

def centroid(p):
    A = X = Z = 0.0
    for i in range(len(p)):
        x1, z1 = p[i]; x2, z2 = p[(i + 1) % len(p)]; c = x1 * z2 - x2 * z1; A += c; X += (x1 + x2) * c; Z += (z1 + z2) * c
    return (X / (3 * A), Z / (3 * A)) if abs(A) > 1e-9 else (sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p))

def to_local(p, c, face):
    cs, sn = math.cos(face), math.sin(face); out = []
    for X, Z in p:
        dx, dz = X - c[0], Z - c[1]
        lx = dx * cs - dz * sn; lz = dx * sn + dz * cs
        out.append([round(lx, 2), round(-lz, 2)])        # Blender: by = -lz（正面 +Z → -Y）
    return out

def face_of(key, c):
    mode = FRONT.get(key)
    if mode in ('sea', 'land'):
        bx, bz = min(COAST, key=lambda q: (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2)
        fx, fz = bx - c[0], bz - c[1]
        if mode == 'land': fx, fz = -fx, -fz
        return math.atan2(fx, fz)
    if isinstance(mode, (int, float)): return float(mode)
    if isinstance(mode, tuple) and mode[0] == 'vec': return math.atan2(mode[1], mode[2])
    return 0.0

out = {}
for key, g in L.items():
    if not isinstance(g, dict): continue
    if 'p' in g and isinstance(g['p'], list) and g['p'] and isinstance(g['p'][0], list):
        c = g.get('c') or centroid(g['p']); face = g['face'] if 'face' in g and key not in FRONT else face_of(key, c)
        out[key] = {'c': [round(c[0], 2), round(c[1], 2)], 'face': round(face, 4), 'g': g.get('g', 0), 'h': g.get('h'), 'poly': to_local(g['p'], c, face)}
    elif 'c' in g and 'face' in g:
        out[key] = {'c': g['c'], 'face': g['face'], 'g': g.get('g', 0), 'h': g.get('h'), 'len': g.get('len'), 'wid': g.get('wid')}
if 'towers' in W: out['towers'] = {'c': [W['towers']['x'], W['towers']['z']], 'th': W['towers']['th']}
json.dump(out, open(os.path.join(os.path.dirname(__file__), 'fp.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for k in ('fortune', 'ccb', 'coast', 'lvfa', 'dyterm', 'cterm', 'laiya', 'lujiang', 'gangqin', 'huizhan'):
    if k in out: print(k, {a: b for a, b in out[k].items() if a != 'poly'}, 'poly' in out[k] and len(out[k]['poly']))

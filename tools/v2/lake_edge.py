# 湖岸护岸数据（地编 12-13，总策划转用户：城里的水和陆地界限要明显——护岸、栏杆、岸线一圈浅色边）
# 用法：python tools/v2/lake_edge.py   → v2/data/lake_edge.json，v2/lake_edge.js 按它沿岸砌石护岸、压顶、步道、栏杆、水线
# 每个湖（data/shore.json 的 lakes，和 main.js 水边修正、city.js 湖面同一份）每条岸线（含湖心岛）按 4 米一小段：
#   s：陆地在岸线前进方向的哪一侧（+1 = 左手 (−dz, dx)，−1 = 右手）
#   w：每小段一个字符——岸上步道能铺多宽：'4'=3 米 '3'=2 米 '2'=1.2 米 '1'=0.6 米 '0'=不铺（马路、楼紧贴湖边，只砌护岸和栏杆）
#      '-'=这一段两边都是水（湖口通海、水闸），或者马路从这里过湖（桥头、堤上路），不砌
import json, glob, math, os
import numpy as np
from shapely.geometry import Polygon, Point
from shapely.strtree import STRtree

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
D = os.path.join(ROOT, 'v2', 'data')
J = lambda p: json.load(open(p, encoding='utf-8'))
W = J(os.path.join(D, 'world.json')); S = J(os.path.join(D, 'shore.json'))
G = W['grid']; X0, Z0, CELL, NX, NZ = G['x0'], G['z0'], G['cell'], G['nx'], G['nz']
H = np.fromfile(os.path.join(D, G['bin']), dtype='<i2').astype(np.float64).reshape(NZ, NX) / 10
def raw(x, z):
    fi, fj = (x - X0) / CELL, (z - Z0) / CELL
    i0 = min(max(int(math.floor(fi)), 0), NX - 2); j0 = min(max(int(math.floor(fj)), 0), NZ - 2)
    a = min(max(fi - i0, 0), 1); b = min(max(fj - j0, 0), 1)
    return H[j0, i0] * (1 - a) * (1 - b) + H[j0, i0 + 1] * a * (1 - b) + H[j0 + 1, i0] * (1 - a) * b + H[j0 + 1, i0 + 1] * a * b

blk, car = [], []
for f in glob.glob(os.path.join(D, 'c', '*.json')):
    d = J(f)
    for rg in d.get('car') or []:
        g = Polygon(rg[0], rg[1:]); g = g if g.is_valid else g.buffer(0); car.append(g); blk.append(g.buffer(.3))
    for b in d.get('b') or []:
        if len(b['p']) >= 3:
            g = Polygon(b['p']); blk.append((g if g.is_valid else g.buffer(0)).buffer(.3))
tree = STRtree(blk); ctree = STRtree(car)
def onroad(x, z):
    pt = Point(x, z)
    return any(car[k].contains(pt) for k in ctree.query(pt))
def free(poly):
    for k in tree.query(poly):
        if blk[k].intersects(poly): return False
    return True

WIDTHS = [(3.0, '4'), (2.0, '3'), (1.2, '2'), (.6, '1')]
out = {'note': '湖岸护岸：tools/v2/lake_edge.py 生成（地编 12-13）。w 每 4 米一小段：4=3m 3=2m 2=1.2m 1=0.6m 0=不铺步道 -=两边都是水不砌', 'lakes': []}
stat = {'seg': 0, 'skip': 0, 'w0': 0, 'road': 0}
for li, (wl, rings) in enumerate(S['lakes']):
    P = Polygon(rings[0], rings[1:]).buffer(0)
    lk = {'i': li, 'wl': wl, 'r': []}
    for ring in rings:
        n = len(ring)
        if n < 3: continue
        # 陆地在哪侧：看第一段足够长的边，中点往左 1.5 米在不在湖里
        side = 1
        for k in range(n):
            (ax, az), (bx, bz) = ring[k], ring[(k + 1) % n]; L = math.hypot(bx - ax, bz - az)
            if L > 2:
                lx, lz = -(bz - az) / L, (bx - ax) / L
                side = -1 if P.contains(Point((ax + bx) / 2 + lx * 1.5, (az + bz) / 2 + lz * 1.5)) else 1
                break
        ws = []
        for k in range(n):
            (ax, az), (bx, bz) = ring[k], ring[(k + 1) % n]; L = math.hypot(bx - ax, bz - az)
            m = max(1, math.ceil(L / 4)) if L > 1e-6 else 0
            if not m: continue
            nx, nz = -(bz - az) / L * side, (bx - ax) / L * side
            for s in range(m):
                x0, z0 = ax + (bx - ax) * s / m, az + (bz - az) * s / m
                x1, z1 = ax + (bx - ax) * (s + 1) / m, az + (bz - az) * (s + 1) / m
                mx, mz = (x0 + x1) / 2, (z0 + z1) / 2
                stat['seg'] += 1
                if raw(mx + nx * 6, mz + nz * 6) < .3 and raw(mx + nx * 12, mz + nz * 12) < .3:
                    ws.append('-'); stat['skip'] += 1; continue
                if onroad(mx + nx * .5, mz + nz * .5) and onroad(mx - nx * 2, mz - nz * 2):
                    ws.append('-'); stat['road'] += 1; continue   # 马路从这里过湖（桥头、堤上路），不砌、不拦栏杆
                c = '0'
                for w, ch in WIDTHS:
                    q = Polygon([(x0, z0), (x1, z1), (x1 + nx * w, z1 + nz * w), (x0 + nx * w, z0 + nz * w)])
                    if free(q): c = ch; break
                if c == '0': stat['w0'] += 1
                ws.append(c)
        lk['r'].append({'p': [[round(x, 1), round(z, 1)] for x, z in ring], 's': side, 'w': ''.join(ws)})
    out['lakes'].append(lk)
# 沙坡尾避风坞（W.lmk.shapowei，驳岸由 xmmarks.js 砌）：路灯、系船柱放在哪——驳岸算法照 xmmarks.js，楼压在驳岸上的地方不放
# spw.l：[边号, 沿边距离] 路灯（离边 1.3 米，16 米一盏）；spw.b：系船柱（离边 0.12 米，8.8 米一根，在栏杆柱之间）
SPW = (W.get('lmk') or {}).get('shapowei')
if SPW:
    ring = SPW['ring']; n = len(ring); area = sum(ring[i][0] * ring[(i + 1) % n][1] - ring[(i + 1) % n][0] * ring[i][1] for i in range(n)); sg = 1 if area >= 0 else -1
    bl = [g for g in blk]  # 楼 + 车行道（已外扩 0.3 米）
    def clear(x, z, r):
        pt = Point(x, z).buffer(r)
        return free(pt)
    sl, sb, acc = [], [], 0.0
    for i in range(n):
        (x0, z0), (x1, z1) = ring[i], ring[(i + 1) % n]; L = math.hypot(x1 - x0, z1 - z0)
        if L < .5: continue
        ux, uz = (x1 - x0) / L, (z1 - z0) / L; ox, oz = uz * sg, -ux * sg
        d = (16 - acc % 16) % 16
        while d < L:
            if clear(x0 + ux * d + ox * 1.3, z0 + uz * d + oz * 1.3, .6): sl.append([i, round(d, 2)])
            d += 16
        d = 1.1
        while d < L - .5:
            if clear(x0 + ux * d + ox * .12, z0 + uz * d + oz * .12, .3): sb.append([i, round(d, 2)])
            d += 8.8
        acc += L
    out['spw'] = {'l': sl, 'b': sb}
    print('沙坡尾 路灯', len(sl), '系船柱', len(sb))
json.dump(out, open(os.path.join(D, 'lake_edge.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('湖', len(out['lakes']), '小段', stat['seg'], '两边是水不砌', stat['skip'], '马路过湖不砌', stat['road'], '马路楼紧贴不铺步道', stat['w0'])
print('文件', os.path.getsize(os.path.join(D, 'lake_edge.json')) // 1024, 'KB')

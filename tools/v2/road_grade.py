# 路面贴地返修（地编 12-13，总策划转用户：路面悬空、陷地、地形穿出路面、水边路被抬成一堵墙）
# 不重建整城，只后处理 v2/data/grid.bin（地形 10 米一格）里车行道、人行道压到的格点：
#   1. 压尖、去坎：路面格点和它四周四格里路面采样点的中位数差 0.3～4 米，就改成中位数（迭代 4 次）；更大的是山路、跨谷桥，不动
#   2. 水边：路面格点低于岸高 2 米、附近 30 米内有足够陆地（不是跨海的桥）→ 抬到 2 米
#      （沙坡尾避风坞这种地方：DEM 里坞是 −2 米，10 米一格插值把岸边的路拉成斜坡）
#   3. 地下通道（W.trenches）两侧 25 米内不动
#   4. 楼：门前路面被抬高的楼，首层 g 跟着抬（只抬不降）
# 用法：python tools/v2/road_grade.py [--dry]   先在 scratchpad 备份 grid.bin；改完跑 node tools/v2/road_scan.mjs 对比
import json, glob, os, sys, math
import numpy as np, shapely
from shapely.geometry import Polygon, LineString
from shapely.ops import unary_union

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
D = os.path.join(ROOT, 'v2', 'data')
DRY = '--dry' in sys.argv
W = json.load(open(os.path.join(D, 'world.json'), encoding='utf-8'))
G = W['grid']; X0, Z0, CELL, NX, NZ = G['x0'], G['z0'], G['cell'], G['nx'], G['nz']
H0 = np.fromfile(os.path.join(D, G['bin']), dtype='<i2').astype(np.float64).reshape(NZ, NX) / 10
H = H0.copy()
SHB = 2.0

def bil(Hm, X, Z):
    fi, fj = (X - X0) / CELL, (Z - Z0) / CELL
    i0 = np.clip(np.floor(fi).astype(int), 0, NX - 2); j0 = np.clip(np.floor(fj).astype(int), 0, NZ - 2)
    a = np.clip(fi - i0, 0, 1); b = np.clip(fj - j0, 0, 1)
    return Hm[j0, i0] * (1 - a) * (1 - b) + Hm[j0, i0 + 1] * a * (1 - b) + Hm[j0 + 1, i0] * (1 - a) * b + Hm[j0 + 1, i0 + 1] * a * b

# ---------- 路面多边形、2 米采样点 ----------
files = sorted(glob.glob(os.path.join(D, 'c', '*.json')))
polys = []
for f in files:
    d = json.load(open(f, encoding='utf-8'))
    for key in ('car', 'side'):
        for rg in d.get(key) or []:
            try:
                p = Polygon(rg[0], rg[1:]).buffer(0)
                if not p.is_empty: polys.append(p)
            except Exception: pass
SX, SZ = [], []
for p in polys:
    x0, z0, x1, z1 = p.bounds
    xs = np.arange(math.ceil(x0 / 2) * 2, x1 + 1e-6, 2.0); zs = np.arange(math.ceil(z0 / 2) * 2, z1 + 1e-6, 2.0)
    if not len(xs) or not len(zs): continue
    XX, ZZ = np.meshgrid(xs, zs); m = shapely.contains_xy(p, XX, ZZ)
    SX.append(XX[m]); SZ.append(ZZ[m])
SX = np.concatenate(SX); SZ = np.concatenate(SZ)
print('路面采样点', len(SX))
ci = np.clip(np.floor((SX - X0) / CELL).astype(int), 0, NX - 2); cj = np.clip(np.floor((SZ - Z0) / CELL).astype(int), 0, NZ - 2)
cid = cj * NX + ci
order = np.argsort(cid, kind='stable'); cid_s = cid[order]
ucell, start, cnt = np.unique(cid_s, return_index=True, return_counts=True)
cell_rng = {int(c): (int(s), int(s + n)) for c, s, n in zip(ucell, start, cnt)}

# 路面格点 = 有路面采样点的格子的四个角
road = np.zeros((NZ, NX), bool)
for c in ucell:
    j, i = divmod(int(c), NX); road[j:j + 2, i:i + 2] = True

# 地下通道两侧 25 米不动
keep = np.zeros((NZ, NX), bool)
for t in W.get('trenches') or []:
    pts = [(q[0], q[1]) for q in t['p']]
    if len(pts) < 2: continue
    ln = LineString(pts).buffer(25); x0, z0, x1, z1 = ln.bounds
    i0, i1 = max(0, int((x0 - X0) // CELL)), min(NX - 1, int((x1 - X0) // CELL) + 1)
    j0, j1 = max(0, int((z0 - Z0) // CELL)), min(NZ - 1, int((z1 - Z0) // CELL) + 1)
    II, JJ = np.meshgrid(np.arange(i0, i1 + 1), np.arange(j0, j1 + 1))
    m = shapely.contains_xy(ln, X0 + II * CELL, Z0 + JJ * CELL); keep[JJ[m], II[m]] = True
road &= ~keep
road[:3, :] = road[-3:, :] = False; road[:, :3] = road[:, -3:] = False   # 地图边界 3 格内不动
RJ, RI = np.nonzero(road)
print('路面格点', len(RJ), '（地下通道旁不动的', int(keep.sum()), '）')

# ---------- 1. 压尖、去坎 ----------
nfix_total = set()
for it in range(4):
    hs = bil(H, SX, SZ)[order]
    newH = H.copy(); nfix = 0
    for j, i in zip(RJ, RI):
        vals = []
        for jj in (j - 1, j):
            for ii in (i - 1, i):
                r = cell_rng.get(jj * NX + ii)
                if r: vals.append(hs[r[0]:r[1]])
        if not vals: continue
        med = float(np.median(np.concatenate(vals)))
        if .3 < abs(H[j, i] - med) <= 4:   # 超过 4 米的是山路、跨谷的桥：10 米一格描不准，硬压会在山上削缺口、谷里堆坝，不动
            newH[j, i] = med; nfix += 1; nfix_total.add((j, i))
    H = newH
    print('压尖第', it + 1, '轮：改了', nfix, '个格点')

H = H0 + np.clip(H - H0, -4, 4)   # 几轮压下来累计也不超过 4 米
# ---------- 2. 水边路面抬到岸高 ----------
land = (H0 >= 1.5).astype(np.float64)
# 30 米（3 格）内陆地格点占比
k = 3; pad = np.pad(land, k, mode='edge'); acc = np.zeros_like(land)
for dj in range(-k, k + 1):
    for di in range(-k, k + 1):
        acc += pad[k + dj:k + dj + NZ, k + di:k + di + NX]
frac = acc / (2 * k + 1) ** 2
low = road & (H < SHB - .05) & (frac >= .35)
nraise = int(low.sum()); maxraise = float((SHB - H[low]).max()) if nraise else 0
H[low] = SHB
print('水边路面抬到岸高：', nraise, '个格点，最多抬', round(maxraise, 2), '米；跨海（30 米内陆地 < 35%）不抬的', int((road & (H0 < SHB - .05) & (frac < .35)).sum()))

dH = H - H0
np.save(os.path.join(os.environ.get("TEMP", "."), "_dH.npy"), dH)
print('改动格点合计', int((np.abs(dH) > .01).sum()), '；抬高最多', round(float(dH.max()), 2), '压低最多', round(float(-dH.min()), 2))

# ---------- 3. 楼：门前路面被抬高的，首层跟着抬 ----------
streetU = unary_union(polys); streetP = shapely.prepared.prep(streetU)
nb = 0; changed_files = {}
for f in files:
    d = json.load(open(f, encoding='utf-8')); ch = False
    for b in d.get('b') or []:
        pp = b['p']
        if len(pp) < 3: continue
        poly = Polygon(pp)
        if not poly.is_valid: poly = poly.buffer(0)
        if poly.is_empty: continue
        cx, cz = poly.centroid.x, poly.centroid.y; fh = []
        for q in range(len(pp)):
            (ax, az), (bx, bz) = pp[q], pp[(q + 1) % len(pp)]
            mx, mz = (ax + bx) / 2, (az + bz) / 2; L = math.hypot(bx - ax, bz - az) or 1
            nx, nz = (bz - az) / L, -(bx - ax) / L
            if (mx - cx) * nx + (mz - cz) * nz < 0: nx, nz = -nx, -nz
            for dd in (3, 6, 10):
                px, pz = mx + nx * dd, mz + nz * dd
                if streetP.contains(shapely.geometry.Point(px, pz)):
                    fh.append((float(bil(H, np.array([px]), np.array([pz]))[0]), float(bil(H0, np.array([px]), np.array([pz]))[0]))); break
        if not fh: continue
        new = float(np.median([a for a, _ in fh])); old = float(np.median([o for _, o in fh]))
        g = b.get('g', 2)
        if new - old > .3 and new > g + .3:
            b['g'] = round(new, 2); ch = True; nb += 1
    if ch: changed_files[f] = d
print('首层跟着抬的楼', nb, '栋，涉及', len(changed_files), '块')

if DRY:
    print('--dry：不写文件'); sys.exit()
np.clip(np.round(H * 10), -32000, 32000).astype('<i2').tofile(os.path.join(D, G['bin']))
for f, d in changed_files.items():
    json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('已写', G['bin'], '和', len(changed_files), '个块文件')

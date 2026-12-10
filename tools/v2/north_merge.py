"""地图北扩拼接（地编 2026-12-10）：旧范围的数据原样留着、序号不动，北边新增的接上。

为什么要拼：build_world.py 整个重跑以后，旧范围里绝大多数东西没变，但全城列表（高架 decks、车道 lanes、绿化带 med……）
的顺序被北边新增的插乱了；而 deck_noise / deck_meta / med_fix / metro_pads 这些附带数据是按序号对的。另外全城路网一起合并，
远处的树、面片的顶点顺序也会跟着变一点。所以只取新建图里北边那一截。

用法：python tools/v2/north_merge.py 旧数据目录 新建图输出目录 输出目录 [ZC]
  ZC：切线（z，默认 −6144 = 块行 −24/−25 的分界）。块：行 ≥ −24 用旧的，行 ≤ −25 用新的。
  列表（world / street / poi 里的）：整条在切线以南（最小 z > ZC）的旧条目原样留在原序号；
    压过切线的旧条目换成新建图里最像的那条（同样的点最多）；新建图里压过切线、没对上的接在后面；
    新建图里整条在切线以南、旧数据里没有一模一样的，不要（那是旧条目换了顶点顺序的重复）。
  地形网格：用新的，切线以南那部分用旧的值。map.json（小地图，只是画）用新的。
"""
import json, os, sys, glob, shutil, math
from shapely.geometry import Polygon, LineString, box
from shapely.validation import make_valid
import numpy as np

OLD, NEW, OUT = sys.argv[1:4]
ZC = float(sys.argv[4]) if len(sys.argv) > 4 else -6144.0
# FULL=1（地编 2026-12-10 路面返修，整城按新路宽重建以后用）：全城都用新建图（块、地形、车道……），只有被别的数据按序号引用的
#   高架（deck_noise / deck_meta）、绿化带（med_fix / metro_pads）按「最像的那条」对回旧序号；北缘护岸、机场岛的裁法照旧。OLD 用当前 v2/data
FULL = os.environ.get('FULL') == '1'
if FULL:
    ZC = 1e9
CH = 256
os.makedirs(os.path.join(OUT, 'c'), exist_ok=True)
J = lambda p: json.load(open(p, encoding='utf-8'))
dump = lambda o, p: json.dump(o, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
key = lambda d: json.dumps(d, sort_keys=True, ensure_ascii=False)


def pts(o, acc=None):
    acc = [] if acc is None else acc
    if isinstance(o, dict):
        for v in o.values():
            pts(v, acc)
    elif isinstance(o, list):
        if len(o) >= 2 and all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in o[:2]):
            acc.append((o[0], o[1]))
        else:
            for v in o:
                pts(v, acc)
    return acc


def minz(o):
    p = pts(o)
    return min(z for _, z in p) if p else 1e9


def pset(o):
    """点所在的 1 米格子（含周围 8 格），用来算「旧条目的点有多少落在新条目 1 米内」"""
    g = set()
    for x, z in pts(o):
        i, j = int(x // 1), int(z // 1)
        for a in (-1, 0, 1):
            for b in (-1, 0, 1):
                g.add((i + a, j + b))
    return g


def maxz(o):
    p = pts(o)
    return max(z for _, z in p) if p else -1e9


def pcells(o):
    return [(int(x // 1), int(z // 1)) for x, z in pts(o)]


# 按序号被别的数据引用的列表（deck_noise / deck_meta 按 decks 序号，med_fix / metro_pads 按 med 序号，车道按序号建图）：序号不动
STABLE = {'world.decks', 'street.med'} if FULL else {'world.decks', 'street.lanes', 'street.med'}
OLD_N = -6302.7   # 旧地图北界（world.json bounds）
_D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'v2', 'data')
REFS = {'street.med': set(json.load(open(os.path.join(_D, 'med_fix.json'), encoding='utf-8')).keys()) | set(json.load(open(os.path.join(_D, 'metro_pads.json'), encoding='utf-8'))['medCut'].keys()),
        'world.decks': set(json.load(open(os.path.join(_D, 'deck_noise.json'), encoding='utf-8')).keys())}


LOG = []


def merge_list(name, old, new):
    if name not in STABLE:
        a = [d for d in old if minz(d) > ZC]
        b = [d for d in new if minz(d) <= ZC]
        LOG.append(f'{name}: 切线以南旧 {len(a)} / {len(old)} + 以北新 {len(b)} / {len(new)}')
        return a + b if name in ('world.names', 'world.coast') else clip_new(name, a + b, len(a))
    nk = {}
    for i, d in enumerate(new):
        nk.setdefault(key(d), []).append(i)
    nk0 = list(nk)
    used = set()
    out = list(old)
    north_old = []
    for i, d in enumerate(old):
        ids = nk.get(key(d))
        if ids:
            used.add(ids.pop(0))
            continue
        if minz(d) <= ZC:
            north_old.append(i)
    cand = [i for i, d in enumerate(new) if i not in used and minz(d) <= ZC]
    cs = {i: pset(new[i]) for i in cand}
    replaced, kept, orphan = 0, 0, []
    for i in north_old:
        po = pcells(old[i])
        best, bs = None, 0
        for j in cand:
            if j in used:
                continue
            s = sum(1 for c in po if c in cs[j])
            if s > bs:
                best, bs = j, s
        if best is not None:
            out[i] = new[best]
            used.add(best)
            replaced += 1
        else:
            kept += 1
            orphan.append(i)
    app = [new[i] for i in range(len(new)) if i not in used and minz(new[i]) <= ZC]
    # 没对上的旧条目整条在旧地图北界以外、也没被别的数据按序号引用：新建图里已经没有它了（路改了），留着会压在新路上 → 这个序号让给一条北边新增的
    filled = 0
    for i in orphan:
        if maxz(old[i]) < OLD_N and str(i) not in REFS.get(name, set()) and app:
            out[i] = app.pop(); filled += 1
    if filled:
        LOG.append(f'  {name}: 旧地图北界外、新建图里没有了的 {filled} 条，序号让给北边新增的')
    drop = sum(1 for i in range(len(new)) if i not in used and minz(new[i]) > ZC)
    newkeys = set(nk0)
    lost_south = sum(1 for d in old if minz(d) > ZC and key(d) not in newkeys)
    if lost_south:
        LOG.append(f'  {name}: 南边旧条目在新建图里变了样的 {lost_south}（照旧留着）')
    LOG.append(f'{name}: 旧 {len(old)}（压切线换新 {replaced}，没对上留旧 {kept}）+ 北边新增 {len(app)}；丢掉南边重复 {drop}')
    res = out + app
    # 压切线换新的那几条也要裁（序号不动）
    for i in range(len(old)):
        if res[i] is not old[i]:
            FAR[0] = minz(old[i]) < ZS
            e = clip_item(res[i])
            FAR[0] = False
            if e is not None:
                res[i] = e
            else:
                CLIPPED.setdefault(name, []).append(i)
    return clip_new(name, res, len(out))


def merge_obj(name, old, new):
    """world.json / street.json 这种 dict：列表逐个拼，其余照新的（只记一下差别）。"""
    out = {}
    for k in new:
        if k not in old:
            out[k] = new[k]
            LOG.append(f'{name}.{k}: 新加的键')
        elif isinstance(old[k], list) and isinstance(new[k], list) and k not in ('bounds', 'chunks', 'origin', 'styles'):
            out[k] = merge_list(f'{name}.{k}', old[k], new[k])
        elif isinstance(old[k], dict) and isinstance(new[k], dict) and k not in ('grid',):
            # 字典（spots 这类「名字 → 位置」）：旧键用旧值，新键补上
            out[k] = dict(new[k]); out[k].update(old[k])
            ch = [x for x in old[k] if new[k].get(x) != old[k][x]]
            if ch or len(new[k]) != len(old[k]):
                LOG.append(f'{name}.{k}: 字典，旧键留旧值（新建图里变了的 {len(ch)}），新增键 {len(set(new[k]) - set(old[k]))}')
        else:
            out[k] = new[k]
            if old[k] != new[k] and k not in ('bounds', 'chunks', 'grid'):
                LOG.append(f'{name}.{k}: 不是列表、照新的（有变化）')
    for k in old:
        if k not in new:
            out[k] = old[k]
            LOG.append(f'{name}.{k}: 新的里没有，留旧的')
    return out


# ---- 北边新增的东西：越过北缘护岸、压进机场岛的部分裁掉 ----
# 2026-12-10 北扩返修（总策划验收：北界外一大片米色空地压着机场岛）：北界外按真实情况是海。
#   城区北缘护岸线 z = ZN（−7960，地形网格正好一排）：以北的地形压到海底，块里的路面、绿地、树、灯……都裁到 ZN 为止。
#   机场岛（airport.js 机场坐标系，原点 (2755.9, −8812.4)，12-10 顺海堤往外挪了 75 米）：r −640…640、n −120…470。
#   连城海堤（airport_road.js 的 CAUSEWAY）：中线 (−149.3, 470) → (−297.1, 902.7)、半宽 24；进岛主路（OSM 2781 往北两条、2782 往南两条）
#   在海堤上一直伸到 z = ZS 为止，airport_road.js 从那儿接着画进岛路。
ZN = -7960.0
ZS = -8247.0
AO, ARD = (2755.9, -8812.4), (.766, -.643)   # 12-10 岛顺海堤往外挪 75 米（原来 (2783, −8742.4)）
_l = (ARD[0] ** 2 + ARD[1] ** 2) ** .5
_rx, _rz = ARD[0] / _l, ARD[1] / _l
MAIN_R = {2781, 2782}


def _rn(x, z):
    dx, dz = x - AO[0], z - AO[1]
    return dx * _rx + dz * _rz, dx * -_rz + dz * _rx


def _air(x, z):
    r, n = _rn(x, z)
    return -640 < r < 640 and -120 < n < 470


CW_A, CW_B, CW_HW = (-149.3, 470.0), (-297.1, 902.7), 24.0


def _cw(x, z):
    r, n = _rn(x, z)
    er, en = CW_B[0] - CW_A[0], CW_B[1] - CW_A[1]
    t = ((r - CW_A[0]) * er + (n - CW_A[1]) * en) / (er * er + en * en)
    return -.05 < t < 1.0 and math.hypot(r - CW_A[0] - er * t, n - CW_A[1] - en * t) <= CW_HW


FAR = [False]   # 正在裁的是「旧数据里本来就越过北缘」的条目（比如通到北岸的跨海桥 decks[147]）：只裁压进机场岛的


def bad(x, z, main=False):
    if FAR[0]:
        return not main and _air(x, z)
    return z < ZS or (z < ZN and not (main and _cw(x, z))) or (not main and _air(x, z))


def _cut(g, b, main):
    """好点 g、坏点 b 之间二分找界上的点（各个坐标一起插值）"""
    lo, hi = 0.0, 1.0
    for _ in range(24):
        m = (lo + hi) / 2
        if bad(g[0] + (b[0] - g[0]) * m, g[1] + (b[1] - g[1]) * m, main):
            hi = m
        else:
            lo = m
    return [round(u + (v - u) * lo, 2) if isinstance(u, (int, float)) and isinstance(v, (int, float)) and not isinstance(u, bool) else u for u, v in zip(g, b)] + list(g[len(b):])


def clip_line(d, k):
    """折线（lanes / peds / rails / decks 的 p）：留下连着城里那头最长的一段好点；剩不到 2 个点返回 None"""
    p = d[k]
    main = d.get('r') in MAIN_R
    ok = [not bad(q[0], q[1], main) for q in p]
    if all(ok):
        return d
    best, cur = (0, 0), None
    for i, o in enumerate(ok + [False]):
        if o and cur is None:
            cur = i
        elif not o and cur is not None:
            if i - cur > best[1] - best[0]:
                best = (cur, i)
            cur = None
    if best[1] - best[0] < 2:
        return None
    e = dict(d)
    q = list(p[best[0]:best[1]])
    if best[0] > 0:   # 界上补一个点，裁得齐
        q.insert(0, _cut(p[best[0]], p[best[0] - 1], main))
    if best[1] < len(p):
        q.append(_cut(p[best[1] - 1], p[best[1]], main))
    e[k] = q
    return e


def clip_item(d):
    if isinstance(d, dict):
        for k in ('p', 'o'):
            if k in d and isinstance(d[k], list) and d[k] and isinstance(d[k][0], list):
                if k == 'o':   # 绿化带面：有一个点越界就整块不要
                    return None if any(bad(q[0], q[1]) for q in d[k]) else d
                return clip_line(d, k)
    pp = pts(d)
    if pp and any(bad(x, z) for x, z in pp):
        return None
    return d


CLIPPED = {}


def clip_new(name, items, start):
    """只裁 start 以后（北边新增、或者压切线换新的）"""
    out, n0, nd = list(items[:start]), 0, 0
    for d in items[start:]:
        e = clip_item(d)
        if e is None:
            nd += 1   # start 以后都是接在后面的，删掉不影响旧序号
            continue
        if e is not d:
            n0 += 1
        out.append(e)
    if n0 or nd:
        LOG.append(f'  {name}: 越过北缘 / 压进机场岛的裁短 {n0}、去掉 {nd}')
    return out


# ---- 块 ----
rows_old, rows_new = 0, 0
for f in glob.glob(os.path.join(OUT, 'c', '*.json')):
    os.remove(f)
for f in glob.glob(os.path.join(OLD, 'c', '*.json')):
    j = int(os.path.basename(f)[:-5].split('_')[1])
    if j * CH >= ZC:
        shutil.copyfile(f, os.path.join(OUT, 'c', os.path.basename(f)))
        rows_old += 1
HALF = box(-1e6, ZN, 1e6, 1e6)   # 北缘护岸线以南


def _polys(geom):
    gs = geom.geoms if hasattr(geom, 'geoms') else [geom]
    for g in gs:
        if isinstance(g, Polygon):
            yield g
        elif hasattr(g, 'geoms'):
            yield from _polys(g)


def clip_rings(R, tol, nd=2, closed=False):
    """rings() 格式的面（[[外圈], [洞]…]）裁到 ZN 以南；整个在南边的原样不动"""
    out, n = [], 0
    for rg in R:
        if min(q[1] for q in rg[0]) >= ZN:
            out.append(rg)
            continue
        n += 1
        g = Polygon(rg[0], rg[1:])
        if not g.is_valid:
            g = make_valid(g)
        for h in _polys(g.intersection(HALF)):
            if h.area <= 1:
                continue
            h = h.simplify(tol)
            if h.is_empty or not isinstance(h, Polygon):
                continue
            c = lambda cs: [[round(x, nd) if nd else round(x), round(z, nd) if nd else round(z)] for x, z in (list(cs) if closed else list(cs)[:-1])]
            out.append([c(h.exterior.coords)] + [c(i.coords) for i in h.interiors])
    return out, n


def clip_lines(Ls):
    out = []
    for l in Ls:
        if min(q[1] for q in l) >= ZN:
            out.append(l)
            continue
        g = LineString(l).intersection(HALF)
        for h in (g.geoms if hasattr(g, 'geoms') else [g]):
            if isinstance(h, LineString) and h.length > .5:
                out.append([[round(x, 2), round(z, 2)] for x, z in h.coords])
    return out


nchk = 0
for f in glob.glob(os.path.join(NEW, 'c', '*.json')):
    j = int(os.path.basename(f)[:-5].split('_')[1])
    if j * CH < ZC:
        dst = os.path.join(OUT, 'c', os.path.basename(f))
        if j * CH < ZN:   # 压着北缘护岸线的那排块：裁
            c = J(f)
            for k in ('t', 'l', 'z', 'fu', 'pk', 'ar'):
                c[k] = [q for q in c.get(k, []) if q[1] >= ZN + 3]
            c['b'] = [b for b in c.get('b', []) if min(q[1] for q in b['p']) >= ZN + 1]
            for k in ('car', 'side', 'foot'):
                c[k] = clip_rings(c.get(k, []), .15)[0]
            c['water'] = [[lv, rg] for lv, R in c.get('water', []) for rg in clip_rings([R], .5)[0]]
            c['green'] = {k: clip_rings(v, .6)[0] for k, v in c.get('green', {}).items()}
            c['mk'] = {k: clip_lines(v) for k, v in c.get('mk', {}).items()}
            dump(c, dst)
            nchk += 1
        else:
            shutil.copyfile(f, dst)
        rows_new += 1
LOG.append(f'块：旧 {rows_old} + 新 {rows_new}（压北缘护岸线裁了 {nchk} 块）')

# ---- world.json ----
wo, wn = J(os.path.join(OLD, 'world.json')), J(os.path.join(NEW, 'world.json'))
w = merge_obj('world', wo, wn)
w['chunks'] = [c for c in wo['chunks'] if c[1] * CH >= ZC] + [c for c in wn['chunks'] if c[1] * CH < ZC]
w['chunks'].sort(key=lambda c: (c[0], c[1]))
# 地形网格：新的，切线以南用旧值
go, gn = wo['grid'], wn['grid']
Ho = np.fromfile(os.path.join(OLD, 'grid.bin'), dtype='<i2').reshape(go['nz'], go['nx'])
Hn = np.fromfile(os.path.join(NEW, 'grid.bin'), dtype='<i2').reshape(gn['nz'], gn['nx'])
assert go['x0'] == gn['x0'] and go['nx'] == gn['nx'] and go['cell'] == gn['cell']
off = int(round((go['z0'] - gn['z0']) / gn['cell']))
k0 = int(np.ceil((ZC - go['z0']) / go['cell']))
d = Hn[off + k0:off + go['nz']] != Ho[k0:]
LOG.append(f'地形网格：切线以南 {d.size} 格里新旧不同 {int(d.sum())}，用旧值')
Hn[off + k0:off + go['nz']] = Ho[k0:]
# 北缘护岸线以北压到海底：紧挨护岸那排 −12 米（插值到护岸边上就已经在水下，盖在护岸斜坡底下），再往北 −5 米（和建图的海一样）
nsea = 0
for jj in range(gn['nz']):
    zr = gn['z0'] + jj * gn['cell']
    if zr < ZN:
        lim = -120 if zr > ZN - gn['cell'] - 1 else -50
        nsea += int((Hn[jj] > lim).sum())
        Hn[jj] = np.minimum(Hn[jj], lim)
LOG.append(f'地形网格：北缘护岸线以北压到海底 {nsea} 格')
Hn.astype('<i2').tofile(os.path.join(OUT, 'grid.bin'))
w['grid'] = gn
# 路名折线（小地图标签、「我在哪」用）：北缘护岸外是海，伸出去的部分裁掉（12-10：嘉禾路、成功大道……的标签飘在海上、压着机场岛）
_nm = []
for nm, pl in w['names']:
    for q in clip_lines([pl]) if len(pl) > 1 else ([pl] if pl and pl[0][1] >= ZN else []):
        if len(q) >= 1:
            _nm.append([nm, q])
LOG.append(f"world.names：裁到北缘护岸 {len(w['names'])} → {len(_nm)} 条")
w['names'] = _nm
dump(w, os.path.join(OUT, 'world.json'))

# ---- street.json、poi.json ----
dump(merge_obj('street', J(os.path.join(OLD, 'street.json')), J(os.path.join(NEW, 'street.json'))), os.path.join(OUT, 'street.json'))
dump(merge_list('poi', J(os.path.join(OLD, 'poi.json')), J(os.path.join(NEW, 'poi.json'))), os.path.join(OUT, 'poi.json'))
# 小地图：用新的；路线越过陆地北缘、压进机场岛的部分裁掉（建图会画出北界外几百米的路）
mp = J(os.path.join(NEW, 'map.json'))
for k in ('land', 'water', 'green'):
    mp[k], nc = clip_rings(mp[k], 3, nd=0, closed=True)
    LOG.append(f'小地图 {k}：裁 {nc}')
mp['bld'] = [b for b in mp['bld'] if min(q[1] for q in b) >= ZN]
mp['labels'] = [q for q in mp.get('labels', []) if q[1] >= ZN]
roads, ncut = [], 0
for c, p in mp['roads']:
    e = clip_line({'p': p, 'r': 2781}, 'p')   # 小地图路线不分车道：海堤里那段当进岛主路留着
    if e is None:
        ncut += 1
        continue
    if e['p'] is not p:
        ncut += 1
    roads.append([c, [q[:2] for q in e['p']]])
mp['roads'] = roads
LOG.append(f'小地图路线：裁短或去掉 {ncut}')
dump(mp, os.path.join(OUT, 'map.json'))
print('\n'.join(LOG))

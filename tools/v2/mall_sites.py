# -*- coding: utf-8 -*-
"""新增四座商场 · 摆位核对（地编 12-23，任务书 docs/任务书_1223_新增四座商场.md 第 1 步）。只读，不改游戏文件。

读：v2/data/tripo_landmarks.json（磐基、宝龙一城的摆法）、assets/tripo/out/*.glb（外壳占地）、world.json 的 lmk.zhonghua 和
    assets/xmmarks/zhonghua_fp.json（中华城）、v2/data/c/*.json（城市楼块、车道、人行道、停车位）、raw/osm_north/osm.json（地块、楼、路名、公交站）、
    v2/entrances.js（门）。
出：docs/img/四座商场/摆位_*.png 平面图，docs/img/四座商场/摆位核对.json 数字（压路面积、压到的楼、宝龙挪位方案、万达外壳方案）。
用法：python tools/v2/mall_sites.py
"""
import json, math, os, re, struct, glob
import numpy as np
from shapely.geometry import Polygon, Point, LineString, MultiPoint, box
from shapely.ops import unary_union
from shapely import affinity

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
J = lambda *p: os.path.join(ROOT, *p)
LAT0, LON0 = 24.443, 118.090
KX, KY = math.cos(math.radians(LAT0)) * 111320, 110574
P = lambda lon, lat: ((lon - LON0) * KX, -(lat - LAT0) * KY)
OUT = J('docs', 'img', '四座商场'); os.makedirs(OUT, exist_ok=True)

# ---------- GLB：所有顶点（套节点变换） ----------
def glb_verts(fn):
    b = open(fn, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]
    js = json.loads(b[20:20 + n]); o = 20 + n; bl = struct.unpack_from('<I', b, o)[0]; bin_ = b[o + 8:o + 8 + bl]
    def mat(nd):
        if 'matrix' in nd: return np.array(nd['matrix']).reshape(4, 4).T
        t = nd.get('translation', [0, 0, 0]); r = nd.get('rotation', [0, 0, 0, 1]); s = nd.get('scale', [1, 1, 1])
        x, y, z, w = r
        R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
        M = np.eye(4); M[:3, :3] = R * np.array(s); M[:3, 3] = t; return M
    out = []
    def walk(i, M):
        nd = js['nodes'][i]; M = M @ mat(nd)
        if 'mesh' in nd:
            for pr in js['meshes'][nd['mesh']]['primitives']:
                a = js['accessors'][pr['attributes']['POSITION']]; bv = js['bufferViews'][a['bufferView']]
                st = bv.get('byteOffset', 0) + a.get('byteOffset', 0); stride = bv.get('byteStride', 12)
                raw = np.frombuffer(bin_, dtype=np.uint8, count=stride * (a['count'] - 1) + 12, offset=st)
                v = np.lib.stride_tricks.as_strided(raw.view(np.float32), shape=(a['count'], 3), strides=(stride, 4)).astype(float) if stride != 12 else np.frombuffer(bin_, dtype=np.float32, count=a['count'] * 3, offset=st).reshape(-1, 3).astype(float)
                out.append((np.c_[v, np.ones(len(v))] @ M.T)[:, :3])
        for c in nd.get('children', []): walk(c, M)
    for i in js['scenes'][js.get('scene', 0)]['nodes']: walk(i, np.eye(4))
    return np.vstack(out)

def tower_centers(V, top_frac=.55):
    """模型里高过 top_frac×总高的顶点按 xz 分成两团 → 两座塔楼的中心（局部坐标）"""
    y0, y1 = V[:, 1].min(), V[:, 1].max(); T = V[V[:, 1] > y0 + (y1 - y0) * top_frac][:, [0, 2]]
    if len(T) < 4: return []
    a = T[np.argmax(((T - T.mean(0)) ** 2).sum(1))]; b = T[np.argmax(((T - a) ** 2).sum(1))]
    for _ in range(20):
        da, db = ((T - a) ** 2).sum(1), ((T - b) ** 2).sum(1); A, Bm = T[da <= db], T[da > db]
        if len(A) and len(Bm): a, b = A.mean(0), Bm.mean(0)
    hs = [V[(V[:, 0] - c[0]) ** 2 + (V[:, 2] - c[1]) ** 2 < 15 ** 2][:, 1].max() - y0 for c in (a, b)]
    return [(float(a[0]), float(a[1]), float(hs[0])), (float(b[0]), float(b[1]), float(hs[1]))]

def place(x, z, f):          # 局部 (lx, lz) → 世界：和 tripo_lm.js / xmmarks.js 一样（rotation.y = face，模型正面 +Z）
    c, s = math.cos(f), math.sin(f); return lambda lx, lz: (x + lx * c + lz * s, z - lx * s + lz * c)

# ---------- 城市数据 ----------
CH = 256
def chunks_in(bb):
    out = []
    for i in range(int(bb[0] // CH), int(bb[2] // CH) + 1):
        for j in range(int(bb[1] // CH), int(bb[3] // CH) + 1):
            f = J('v2', 'data', 'c', f'{i}_{j}.json')
            if os.path.exists(f): out.append(((i, j), json.load(open(f, encoding='utf-8'))))
    return out
def polys(lst):
    o = []
    for r in lst:
        rings = r if isinstance(r[0][0], (list, tuple)) else [r]
        try:
            g = Polygon(rings[0], [h for h in rings[1:] if len(h) > 2]).buffer(0)
            if not g.is_empty: o.append(g)
        except Exception: pass
    return o
def city(bb):
    B, car, side, foot, pk = [], [], [], [], []
    for (i, j), d in chunks_in(bb):
        for k, b in enumerate(d.get('b', [])):
            try: g = Polygon(b['p']).buffer(0)
            except Exception: continue
            cx = sum(q[0] for q in b['p']) / len(b['p']); cz = sum(q[1] for q in b['p']) / len(b['p'])
            B.append({'id': f'{i}_{j}#{k}', 'g': g, 'h': b['h'], 'c': (cx, cz), 'n': b.get('n', '')})
        car += polys(d.get('car', [])); side += polys(d.get('side', [])); foot += polys(d.get('foot', [])); pk += [tuple(p[:3]) for p in d.get('pk', [])]
    return B, unary_union(car), unary_union(side), unary_union(foot), pk

ELS = json.load(open(J('raw', 'osm_north', 'osm.json'), encoding='utf-8'))['elements']
def osm_near(bb, pad=0):
    R = box(bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad); polys_, roads, stops = [], [], []
    for e in ELS:
        t = e.get('tags', {}); g = e.get('geometry')
        if e['type'] == 'node':
            if t.get('highway') == 'bus_stop' or t.get('public_transport') or t.get('railway') in ('subway_entrance', 'station') or t.get('entrance'):
                p = Point(*P(e['lon'], e['lat']))
                if R.contains(p): stops.append((p.x, p.y, t.get('name', '') or t.get('ref', '') or t.get('entrance', '')))
            continue
        if not g or len(g) < 2: continue
        pts = [P(q['lon'], q['lat']) for q in g]
        if 'highway' in t and t['highway'] not in ('footway', 'steps', 'path', 'service', 'cycleway', 'corridor'):
            ln = LineString(pts)
            if ln.intersects(R): roads.append((ln, t.get('name', ''), t['highway']))
        elif len(pts) > 3 and ('building' in t or t.get('landuse') in ('commercial', 'retail', 'residential') or t.get('amenity') == 'parking'):
            try: pg = Polygon(pts).buffer(0)
            except Exception: continue
            if pg.intersects(R) and t.get('name'): polys_.append((pg, t.get('name', ''), t.get('building') or t.get('landuse') or t.get('amenity')))
    return polys_, roads, stops

ENT = open(J('v2', 'entrances.js'), encoding='utf-8').read()
def doors_near(bb, pad=60):
    out = []
    for m in re.finditer(r"\{id: '([^']+)', name: '([^']+)'[^\n]*?door: \[([-\d.]+), ([-\d.]+)\]", ENT):
        x, z = float(m.group(3)), float(m.group(4))
        if bb[0] - pad < x < bb[2] + pad and bb[1] - pad < z < bb[3] + pad: out.append((x, z, m.group(2)))
    return out

CFG = json.load(open(J('v2', 'data', 'tripo_landmarks.json'), encoding='utf-8'))['items']
WLD = json.load(open(J('v2', 'data', 'world.json'), encoding='utf-8'))

# ---------- 外壳：占地（贴地 8 米以下的顶点外包）、整体外包、塔楼 ----------
def shell_tripo(key, x=None, z=None, f=None):
    e = CFG[key]; x = e['x'] if x is None else x; z = e['z'] if z is None else z; f = e.get('face', 0) if f is None else f
    V = glb_verts(J('assets', 'tripo', 'out', key + '.glb')); y0 = V[:, 1].min()
    W = place(x, z, f)
    low = V[V[:, 1] < y0 + 8][:, [0, 2]]
    fp = MultiPoint([W(a, b) for a, b in low]).convex_hull
    allp = MultiPoint([W(a, b) for a, b in V[::3][:, [0, 2]]]).convex_hull
    tw = [(W(a, b), h) for a, b, h in tower_centers(V)]
    return {'fp': fp, 'all': allp, 'towers': tw, 'x': x, 'z': z, 'f': f, 'W': W, 'local_towers': tower_centers(V), 'H': float(V[:, 1].max() - y0)}

def shell_zhonghua():
    g = WLD['lmk']['zhonghua']; fp = json.load(open(J('assets', 'xmmarks', 'zhonghua_fp.json'), encoding='utf-8'))
    W = place(g['c'][0], g['c'][1], g['face']); WW = lambda q: W(q[0], -q[1])
    o = Polygon([WW(q) for q in fp['outer']]).buffer(0); i = Polygon([WW(q) for q in fp['inner']]).buffer(0)
    return {'fp': i, 'all': o, 'towers': [], 'x': g['c'][0], 'z': g['c'][1], 'f': g['face'], 'W': W}

# ---------- 核对 ----------
def check(name, sh, hide, bb):
    B, car, side, foot, pk = city(bb)
    hid = [b for b in B if any(math.hypot(b['c'][0] - h['x'], b['c'][1] - h['z']) < h['r'] for h in hide)]
    under = [b for b in B if b not in hid and b['g'].intersection(sh['all']).area > 4]
    pkin = [p for p in pk if sh['all'].buffer(1).contains(Point(p[0], p[1]))]
    r = {'名称': name, '中心': [round(sh['x'], 1), round(sh['z'], 1)], 'face': round(sh['f'], 4),
         '正面朝向': f"({math.sin(sh['f']):.2f}, {math.cos(sh['f']):.2f})",
         '占地㎡': round(sh['fp'].area), '外包㎡': round(sh['all'].area),
         '压车道㎡': round(sh['all'].intersection(car).area, 1), '压人行道㎡': round(sh['all'].intersection(side).area, 1), '压步道㎡': round(sh['all'].intersection(foot).area, 1),
         '藏掉的楼': [[b['id'], round(b['h'], 1)] for b in hid],
         '没藏、被外壳压到的楼': [[b['id'], round(b['h'], 1), round(b['g'].intersection(sh['all']).area)] for b in under],
         '外壳里的停车位': len(pkin), '塔楼': [[round(p[0], 1), round(p[1], 1), round(h)] for p, h in sh['towers']]}
    return r, (B, car, side, foot, pk, hid, under)

# ---------- 画 ----------
from PIL import Image, ImageDraw, ImageFont
def font(sz):
    for f in ('C:/Windows/Fonts/msyh.ttc', 'C:/Windows/Fonts/simhei.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, sz)
    return ImageFont.load_default()
F, FS = font(18), font(13)
def draw(fn, bb, title, layers, sh=None, extra=None, notes=()):
    SC = 1100 / max(bb[2] - bb[0], bb[3] - bb[1]); Wd, Hd = int((bb[2] - bb[0]) * SC), int((bb[3] - bb[1]) * SC)
    im = Image.new('RGB', (Wd, Hd + 40 + 20 * len(notes)), (96, 104, 92)); d = ImageDraw.Draw(im, 'RGBA')
    T = lambda pts: [((x - bb[0]) * SC, (z - bb[1]) * SC) for x, z in pts]
    def pg(g, **kw):
        for q in (g.geoms if hasattr(g, 'geoms') else [g]):
            if q.geom_type == 'Polygon' and not q.is_empty: d.polygon(T(q.exterior.coords), **kw)
    B, car, side, foot, pk, hid, under = layers['city']
    pg(car, fill=(58, 60, 64)); pg(side, fill=(178, 172, 160)); pg(foot, fill=(150, 140, 120))
    for x, z, a in pk:
        c, s = math.cos(a), math.sin(a); q = [(x + u * c - v * s, z + u * s + v * c) for u, v in ((-2.5, -1.2), (2.5, -1.2), (2.5, 1.2), (-2.5, 1.2))]; d.polygon(T(q), outline=(255, 255, 255))
    for g, n, k in layers['osm']:
        pg(g, outline=(255, 140, 0, 255))
        c = g.representative_point(); d.text(((c.x - bb[0]) * SC, (c.y - bb[1]) * SC), f'OSM {n}', fill=(255, 170, 60), font=FS)
    for b in B:
        col = (230, 80, 80, 140) if b in hid else (120, 140, 200, 200) if b in under else (205, 200, 190, 220)
        pg(b['g'], fill=col, outline=(60, 60, 60));
        if b['h'] >= 40: d.text(((b['c'][0] - bb[0]) * SC - 10, (b['c'][1] - bb[1]) * SC - 6), f"{b['h']:.0f}", fill=(0, 0, 0), font=FS)
    for ln, n, k in layers['roads']:
        if n:
            m = ln.interpolate(.5, normalized=True)
            if box(*bb).contains(m): d.text(((m.x - bb[0]) * SC, (m.y - bb[1]) * SC), n, fill=(255, 255, 255), font=F, stroke_width=2, stroke_fill=(0, 0, 0))
    for x, z, n in layers['stops']:
        d.ellipse([(x - bb[0]) * SC - 5, (z - bb[1]) * SC - 5, (x - bb[0]) * SC + 5, (z - bb[1]) * SC + 5], fill=(0, 160, 255)); d.text(((x - bb[0]) * SC + 6, (z - bb[1]) * SC - 6), n, fill=(180, 230, 255), font=FS)
    for x, z, n in layers.get('doors', []):
        d.rectangle([(x - bb[0]) * SC - 5, (z - bb[1]) * SC - 5, (x - bb[0]) * SC + 5, (z - bb[1]) * SC + 5], fill=(255, 230, 0)); d.text(((x - bb[0]) * SC + 7, (z - bb[1]) * SC + 2), n, fill=(255, 240, 120), font=FS)
    for s_, col in ([(sh, (0, 255, 120))] if sh else []) + (extra or []):
        pg(s_['all'], outline=col + (255,)); pg(s_['fp'], fill=col + (60,))
        cx, cz = s_['x'], s_['z']; fx, fz = math.sin(s_['f']), math.cos(s_['f'])
        d.line([((cx - bb[0]) * SC, (cz - bb[1]) * SC), ((cx + fx * 45 - bb[0]) * SC, (cz + fz * 45 - bb[1]) * SC)], fill=col + (255,), width=4)
        d.text(((cx + fx * 50 - bb[0]) * SC, (cz + fz * 50 - bb[1]) * SC), '正面', fill=col, font=F, stroke_width=2, stroke_fill=(0, 0, 0))
        for (p, h) in s_['towers']:
            d.ellipse([(p[0] - bb[0]) * SC - 7, (p[1] - bb[1]) * SC - 7, (p[0] - bb[0]) * SC + 7, (p[1] - bb[1]) * SC + 7], outline=col, width=3)
    # 比例尺、标题、图例
    d.line([(20, Hd - 20), (20 + 50 * SC, Hd - 20)], fill=(255, 255, 255), width=4); d.text((24, Hd - 44), '50 米', fill=(255, 255, 255), font=F)
    d.text((10, Hd + 8), title + '　灰白=城市楼（数字=40 米以上高度）  红=已藏  蓝=没藏但被外壳压到  绿框=外壳外包、绿底=贴地占地  黄=门  蓝点=公交/地铁  橙框=OSM', fill=(255, 255, 255), font=FS)
    for k, n in enumerate(notes): d.text((10, Hd + 30 + 20 * k), n, fill=(255, 255, 200), font=FS)
    im.save(os.path.join(OUT, fn)); return fn

RES = {}
def site(key, name, sh, hide, bb, fn, extra=None, notes=()):
    r, L = check(name, sh, hide, bb)
    o, rd, st = osm_near(bb, 40)
    draw(fn, bb, name, {'city': L, 'osm': o, 'roads': rd, 'stops': st, 'doors': doors_near(bb)}, sh, extra, notes)
    r['图'] = 'docs/img/四座商场/' + fn; r['附近的门'] = [[round(x, 1), round(z, 1), n] for x, z, n in doors_near(bb)]
    r['附近的路'] = sorted({n for _, n, _ in rd if n}); r['公交地铁'] = sorted({n for *_, n in st if n})
    RES[key] = r; return r, L

def bbx(g, pad): b = g.bounds; return [b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad]

# 1 磐基
sh = shell_tripo('paji'); site('paji', '磐基中心', sh, CFG['paji']['cityHide'], bbx(sh['all'], 150), '摆位_磐基.png')
# 2 中华城
sh = shell_zhonghua(); site('zhonghua', '中华城', sh, [], bbx(sh['all'], 140), '摆位_中华城.png')
# 3 宝龙一城：现在的位置
sh = shell_tripo('powerlong'); r_old, Lold = site('powerlong_now', '宝龙一城（现在的位置，错）', sh, CFG['powerlong']['cityHide'], bbx(sh['all'], 120), '摆位_宝龙一城_现在.png')

# 3b 宝龙一城：真址。OSM「宝龙一城」地块里：外壳贴地占地尽量压在原来的裙楼（地块里最大的矮楼）上、两座模型塔尽量落在城市数据的高塔上、
#    正面朝吕岭路和金山路口（东南），不压车道、人行道，不出地块。3 米、3 度一格搜。
SITE = next(g for g, n, k in osm_near([7700, -5250, 8150, -4850], 0)[0] if n == '宝龙一城')
Bn, car_n, side_n, foot_n, pk_n = city(bbx(SITE, 120))
ins = [b for b in Bn if SITE.contains(Point(*b['c']))]
POD = max([b for b in ins if b['h'] < 25], key=lambda b: b['g'].area); TW = [b for b in ins if b['h'] > 45]
base = shell_tripo('powerlong', 0, 0, 0); LT = base['local_towers']; best = None
for fd in range(0, 360, 3):
    f = math.radians(fd); c, s = math.cos(f), math.sin(f); fpR = affinity.affine_transform(base['fp'], [c, s, -s, c, 0, 0])
    for x in range(7890, 8020, 3):
        for z in range(-5100, -4950, 3):
            q = affinity.translate(fpR, x, z); ov = q.intersection(POD['g']).area / q.area
            road = q.intersection(car_n).area + q.intersection(side_n).area; out = q.difference(SITE).area
            td = sum(min(math.hypot(x + a * c + b_ * s - t['c'][0], z - a * s + b_ * c - t['c'][1]) for t in TW) for a, b_, h in LT)
            sc = ov - road / 500 - out / 2000 - td / 150 + .15 * (math.sin(f) * .62 + math.cos(f) * .78)
            if best is None or sc > best[0]: best = (sc, f, x, z)
_, f, x, z = best
nsh = shell_tripo('powerlong', x, z, f)
pair = [(min(TW, key=lambda t: math.hypot(p[0] - t['c'][0], p[1] - t['c'][1])), p, h) for p, h in nsh['towers']]
hide_new = [b for b in Bn if nsh['all'].contains(Point(*b['c'])) or b['g'].intersection(nsh['all']).area > 10 or any(b is t for t, *_ in pair if math.hypot(_[0][0] - t['c'][0], _[0][1] - t['c'][1]) < 20)]
hide_spec = [{'x': round(b['c'][0], 1), 'z': round(b['c'][1], 1), 'r': 3} for b in hide_new]
tn = [(f"模型 {h:.0f} 米塔 → {t['id']}（{t['h']:.0f} 米，差 {math.hypot(p[0] - t['c'][0], p[1] - t['c'][1]):.0f} 米）" if math.hypot(p[0] - t['c'][0], p[1] - t['c'][1]) < 20 else f"模型 {h:.0f} 米塔落在 ({p[0]:.0f}, {p[1]:.0f})，那里原来没有高塔") for t, p, h in pair]
r_new, _ = site('powerlong_new', '宝龙一城（挪到真址的方案）', nsh, hide_spec, bbx(SITE.union(nsh['all']), 90), '摆位_宝龙一城_真址.png', notes=['；'.join(tn) + f"；原裙楼 {POD['id']}（{POD['h']:.0f} 米，{POD['g'].area:.0f}㎡）压住 {nsh['fp'].intersection(POD['g']).area / POD['g'].area:.0%}，整栋藏掉、南边空出来做水幕广场"])
RES['powerlong_new']['方案'] = {'x': round(x, 1), 'z': round(z, 1), 'face': round(math.atan2(math.sin(f), math.cos(f)), 4), 'cityHide': hide_spec,
                                '两座塔': tn, '原裙楼': [POD['id'], round(POD['h'], 1), round(POD['g'].area)], 'OSM 地块': [round(v, 1) for v in SITE.bounds],
                                '原处放回': '删掉现在的 6 个 cityHide 圈（%s）就放回' % ', '.join(b[0] for b in RES['powerlong_now']['藏掉的楼'])}

# 4 湖里万达：OSM 商场楼 + 地块；正门朝最近的主路（仙岳路），金街沿商场和地块边之间最宽的那一侧
WB = next(g for g, n, k in osm_near([8150, -7350, 8550, -6880], 0)[0] if n == '厦门湖里万达广场')
WL = next(g for g, n, k in osm_near([8150, -7350, 8550, -6880], 0)[0] if n == '万达广场')
Bw, car_w, side_w, foot_w, pk_w = city(bbx(WL, 120))
mr = WB.minimum_rotated_rectangle; rc = list(mr.exterior.coords)
e1 = (rc[1][0] - rc[0][0], rc[1][1] - rc[0][1]); e2 = (rc[2][0] - rc[1][0], rc[2][1] - rc[1][1])
Lx, Lz = math.hypot(*e1), math.hypot(*e2)
o, rd, st = osm_near(bbx(WL, 120), 0)
xy = [(ln, n) for ln, n, k in rd if '仙岳' in n]; jsn = [(ln, n) for ln, n, k in rd if '金山' in n]
cen = WB.centroid
def face_to(lines):
    if not lines: return None
    U = unary_union([l for l, _ in lines]); q = U.interpolate(U.project(cen))
    return math.atan2(q.x - cen.x, q.y - cen.y), q
f_main, q_main = face_to(xy) or (0, cen)
gap = WL.difference(WB.buffer(2))
sides = []
for k in range(4):
    a, b = rc[k], rc[k + 1]; mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; L_ = math.hypot(b[0] - a[0], b[1] - a[1])
    nx, nz = (b[1] - a[1]) / L_, -(b[0] - a[0]) / L_
    if Point(mx + nx * 5, mz + nz * 5).within(WB): nx, nz = -nx, -nz
    strip = Polygon([a, b, (b[0] + nx * 60, b[1] + nz * 60), (a[0] + nx * 60, a[1] + nz * 60)]).intersection(WL).difference(WB.buffer(1))
    road_hit = strip.intersection(car_w).area
    sides.append({'边': k, '中点': [round(mx, 1), round(mz, 1)], '朝外': [round(nx, 2), round(nz, 2)], '长': round(L_, 1), '外面地块里空地㎡': round(strip.area), '压车道㎡': round(road_hit)})
main_side = max(sides, key=lambda s: s['朝外'][0] * math.sin(f_main) + s['朝外'][1] * math.cos(f_main))
gold = max([s for s in sides if s is not main_side], key=lambda s: s['外面地块里空地㎡'])
under = [b for b in Bw if b['g'].intersection(WB).area > 30]
wsh = {'fp': WB, 'all': WB, 'towers': [], 'x': cen.x, 'z': cen.y, 'f': f_main, 'W': None}
r_w, _ = site('wanda', '湖里万达广场（外壳方案）', wsh, [], bbx(WL, 90), '摆位_湖里万达.png',
              notes=[f"正门朝仙岳路（边 {main_side['边']}，中点 {main_side['中点']}）；金街放边 {gold['边']}（中点 {gold['中点']}，外面地块里空地 {gold['外面地块里空地㎡']}㎡）"])
RES['wanda']['方案'] = {'占地轮廓': [[round(x, 1), round(z, 1)] for x, z in list(WB.exterior.coords)[:-1]], '外接矩形长宽': [round(max(Lx, Lz), 1), round(min(Lx, Lz), 1)],
                        '外接矩形长边方向角': round(math.atan2(*(e1 if Lx >= Lz else e2)), 4), '整块地': [[round(x, 1), round(z, 1)] for x, z in list(WL.exterior.coords)[:-1]],
                        '层数': 5, '正门': {'朝': '仙岳路', 'face': round(f_main, 4), '门在边': main_side}, '金街': gold, '四条边': sides,
                        '现在占着的城市楼（要藏）': [[b['id'], round(b['h'], 1), [round(v, 1) for v in b['c']]] for b in under]}

def clean(o):
    if isinstance(o, dict): return {k: clean(v) for k, v in o.items() if k not in ('W',)}
    if isinstance(o, (list, tuple)): return [clean(v) for v in o]
    if isinstance(o, float): return round(o, 2)
    return o
json.dump(clean(RES), open(os.path.join(OUT, '摆位核对.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for k, r in RES.items():
    print(k, {kk: (v if not isinstance(v, list) or len(v) < 6 else f'{len(v)} 项') for kk, v in r.items() if kk not in ('方案',)})
print('宝龙方案', json.dumps(clean(RES['powerlong_new']['方案']), ensure_ascii=False)[:900])
print('万达方案', json.dumps(clean({k: v for k, v in RES['wanda']['方案'].items() if k not in ('占地轮廓', '整块地', '四条边')}), ensure_ascii=False)[:900])

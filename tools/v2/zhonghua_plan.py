# 中华城室内平面图（地编 12-23）：python -X utf8 tools/v2/zhonghua_plan.py
# 读 v2/mall_zhonghua.js 的 DEF（node 导出），每层一张俯视图：铺位（大店 / 能进的店 / 只做橱窗 / 业态名）、公共走道、中庭、内院、扶梯、直梯、门
# 同时自查：铺位互相压、铺位压走道、铺位出了外墙、盒马面积
# 输出 docs/img/四座商场/中华城平面/中华城_<层>.png
import json, math, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
from shapely.geometry import Polygon, box
from shapely.ops import unary_union

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'docs', 'img', '四座商场', '中华城平面'); os.makedirs(OUT, exist_ok=True)
js = ("Promise.all([import('./v2/mall_zhonghua.js'),import('./v2/mall_names.js')]).then(([m,n])=>"
      "console.log(JSON.stringify({D:m.DEF,N:n.NAMES.zhonghua})))")
J = json.loads(subprocess.run(['node', '-e', js], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', check=True).stdout)
D, N = J['D'], J['N']
fp = json.load(open(os.path.join(ROOT, 'assets', 'xmmarks', 'zhonghua_fp.json'), encoding='utf-8'))
al = math.radians(D['frame']['alpha']); ca, sa = math.cos(al), math.sin(al)
uv = lambda p: (p[0] * ca + (-p[1]) * sa, -p[0] * sa + (-p[1]) * ca)          # Blender 局部 (x, y) → 本地 (x, z)
OUTER = Polygon([uv(p) for p in fp['outer']])
SH = Polygon(D['shell']['poly'])
ALL = list(range(len(D['levels'])))

def shape(s):
    if 'rect' in s: x0, x1, z0, z1 = s['rect']; return box(x0, z0, x1, z1)
    return Polygon(s['poly'])
def on(s, k): return k in s.get('k', ALL)

S, X0, Z0, X1, Z1 = 6, -126, -42, 121, 46
W, H = int((X1 - X0) * S), int((Z1 - Z0) * S) + 70
P = lambda x, z: ((x - X0) * S, (z - Z0) * S + 40)
FT = lambda n: ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', n)
FB = lambda n: ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc', n)
def poly(dr, g, **kw):
    if g.is_empty: return
    for q in (g.geoms if hasattr(g, 'geoms') else [g]):
        if q.geom_type == 'Polygon': dr.polygon([P(*c) for c in q.exterior.coords], **kw)

COL = {'big': (240, 160, 70), 'in': (120, 190, 120), 'shop': (215, 210, 200), 'fill': (232, 228, 220), 'svc': (130, 170, 215), 'stair': (120, 120, 120)}
report = []
for k, lv in enumerate(D['levels']):
    im = Image.new('RGB', (W, H), (250, 249, 246)); dr = ImageDraw.Draw(im)
    poly(dr, OUTER, fill=(236, 230, 214), outline=(170, 160, 140))                     # 骑楼（室外）
    poly(dr, SH, fill=(255, 255, 255), outline=(60, 60, 60), width=3)
    pubs = [shape(p) for p in D['public'] if on(p, k)]
    PUB = unary_union(pubs).intersection(SH)
    poly(dr, PUB, fill=(250, 240, 222))
    holes = [shape(v) for v in D['voids'] if k in v['k']]
    if k in D['court']['k']: holes.append(Polygon(D['court']['poly']))
    for h in holes: poly(dr, h, fill=(205, 225, 240), outline=(90, 130, 170), width=2)
    if k == D['court']['floor']: poly(dr, Polygon(D['court']['poly']), fill=(214, 236, 205), outline=(110, 150, 90), width=2)
    # 铺位
    plots = [p for p in D['plots'] if on(p, k)]
    merged = {m for key, v in D['shops'].items() if key.startswith(lv['n'] + ':') for m in v.get('merge', [])}
    fi = 0; geo = {}
    for p in plots:
        g = shape(p).intersection(SH); geo[p['id']] = g
    for p in plots:
        if p['id'] in merged: continue
        key = lv['n'] + ':' + p['id']; sh = D['shops'].get(key, {})
        g = unary_union([geo[p['id']]] + [geo[m] for m in sh.get('merge', []) if m in geo])
        if p.get('kind') in ('svc', 'stair'): c, name = COL[p['kind']], p.get('label', '')
        elif sh: c = COL['big'] if sh.get('big') else COL['in'] if sh.get('in') else COL['shop']; name = N[sh['key']][0]
        elif key in D.get('own', {}): c = COL['fill']; nm, t = D['own'][key]; name = f'{nm}\n（{t}）' if g.area > 70 else nm
        else: c = (255, 120, 120); name = '没起名'; report.append(f'{key} 没起名')
        poly(dr, g, fill=c, outline=(90, 90, 90), width=2)
        f = p.get('front', {})
        if 'z' in f or 'x' in f:                                                           # 店门那条边画粗
            b = g.bounds
            seg = [(b[0], f['z']), (b[2], f['z'])] if 'z' in f else [(f['x'], b[1]), (f['x'], b[3])]
        else: seg = f['seg']
        dr.line([P(*seg[0]), P(*seg[1])], fill=(200, 60, 40), width=4)
        if 'back' in p: b = g.bounds; dr.line([P(b[0], p['back']['z']), P(b[2], p['back']['z'])], fill=(60, 120, 200), width=4)   # 背面橱窗
        cx, cz = g.representative_point().coords[0]
        a = round(g.area)
        txt = f'{name}\n{a}㎡' if sh.get('big') or a > 250 else name
        fnt = FB(15) if sh.get('big') else FT(12)
        dr.multiline_text(P(cx, cz), txt, fill=(30, 30, 30), font=fnt, anchor='mm', align='center')
        if sh.get('big'): report.append(f"{lv['n']} {name} {a}㎡")
    # 自查
    nms = [D['own'][lv['n'] + ':' + p['id']][0] for p in plots if lv['n'] + ':' + p['id'] in D.get('own', {})]
    if len(nms) != len(set(nms)): report.append(f"{lv['n']} 店名重复")
    ids = [p['id'] for p in plots]
    for i in range(len(ids)):
        for j in range(i + 1, len(ids)):
            o = geo[ids[i]].intersection(geo[ids[j]]).area
            if o > 1: report.append(f"{lv['n']} 铺位互压 {ids[i]}/{ids[j]} {o:.0f}㎡")
        o = geo[ids[i]].intersection(PUB).area
        if o > 1: report.append(f"{lv['n']} 铺位压走道 {ids[i]} {o:.0f}㎡")
        out = shape(plots[i]).difference(SH).area
        if out > 30 and 'rect' not in plots[i]: report.append(f"{lv['n']} 铺位出墙 {ids[i]} {out:.0f}㎡")
    # 扶梯
    for e in D['esc']:
        if e['k'] != k and e['k'] + 1 != k: continue
        d = e['dir']; d = {'x+': (1, 0), 'x-': (-1, 0), 'z+': (0, 1), 'z-': (0, -1)}.get(d, d) if isinstance(d, str) else d
        L = math.hypot(*d); d = (d[0] / L, d[1] / L); n = (-d[1], d[0]); p0 = e['p']; p1 = (p0[0] + d[0] * e['len'], p0[1] + d[1] * e['len'])
        q = Polygon([(p0[0] + n[0] * 1.6, p0[1] + n[1] * 1.6), (p1[0] + n[0] * 1.6, p1[1] + n[1] * 1.6), (p1[0] - n[0] * 1.6, p1[1] - n[1] * 1.6), (p0[0] - n[0] * 1.6, p0[1] - n[1] * 1.6)])
        up = e['k'] == k
        poly(dr, q, fill=(120, 120, 130) if up else (175, 175, 185), outline=(40, 40, 50))
        dr.line([P(*p0), P(*p1)], fill=(255, 255, 255), width=2)
        dr.text(P(*p1) if up else P(*p0), '↑' + D['levels'][e['k'] + 1]['n'] if up else '↓' + D['levels'][e['k']]['n'], fill=(20, 20, 120), font=FB(13), anchor='mm')
    for l in D['lifts']:
        x, z = l['at']; dr.rectangle([P(x - 2, z - 2), P(x + 2, z + 2)], outline=(20, 60, 140), width=3)
    for d in D['doors']:
        if d['k'] == k:
            dr.line([P(*d['seg'][0]), P(*d['seg'][1])], fill=(20, 150, 60), width=8)
            m = ((d['seg'][0][0] + d['seg'][1][0]) / 2, (d['seg'][0][1] + d['seg'][1][1]) / 2)
            dr.text((P(*m)[0], P(*m)[1] + 18), d['name'], fill=(20, 110, 40), font=FB(14), anchor='mm')
    for c in D.get('cols', []):                                                           # 柱子：骑楼街一排拱券柱、中庭圆柱
        if k not in c['k']: continue
        if 'line' in c:
            (ax, az), (bx, bz) = c['line']; L = math.hypot(bx - ax, bz - az); n = int(L // c['step'])
            for i in range(n + 1):
                x, z = ax + (bx - ax) * i / n, az + (bz - az) * i / n
                if any(s0 < x < s1 for s0, s1 in c.get('skip', [])): continue
                dr.rectangle([P(x - .45, z - .45), P(x + .45, z + .45)], fill=(150, 120, 90))
            dr.line([P(ax, az), P(bx, bz)], fill=(190, 160, 120), width=1)
        else:
            g = Polygon(D['court']['poly']) if c['around'] == 'court' else Polygon(next(v['poly'] for v in D['voids'] if v['name'].startswith('西' if c['around'] == 'V1' else '东')))
            ring = g.buffer(c['off'], join_style=2).exterior; n = max(4, int(ring.length // c['step']))
            for i in range(n):
                x, z = ring.interpolate(i / n, normalized=True).coords[0]
                col = (150, 120, 90) if c['kind'] != 'baluster' else (200, 170, 120)
                dr.ellipse([P(x - .5, z - .5), P(x + .5, z + .5)], fill=col)
    for gd in D.get('guide', []):
        if k in gd['k']: x, z = gd['at']; dr.polygon([P(x, z - 1.3), P(x + 1.1, z + .8), P(x - 1.1, z + .8)], fill=(200, 40, 120))
    dr.text((10, 8), f"中华城 {lv['n']}（{lv['y']} 米）· {lv['sub']}", fill=(20, 20, 20), font=FB(22))
    dr.text((W - 10, 12), '上：后墙 · 石顶街　下：前墙 · 骑楼（思明南路）', fill=(90, 90, 90), font=FT(15), anchor='ra')
    lg = [('大店', COL['big']), ('真名店', COL['in']), ('自起店名（业态）', COL['fill']), ('疏散楼梯', COL['stair']), ('直梯 · 洗手间', COL['svc']), ('中庭 / 内院洞口', (205, 225, 240)), ('露天内院', (214, 236, 205)), ('公共走道', (250, 240, 222)), ('导览屏', (200, 40, 120))]
    x = 10
    for t, c in lg:
        dr.rectangle([x, H - 26, x + 18, H - 10], fill=c, outline=(90, 90, 90)); dr.text((x + 24, H - 18), t, fill=(30, 30, 30), font=FT(14), anchor='lm'); x += 34 + len(t) * 14
    dr.text((x + 10, H - 18), '红=店门 蓝=背面橱窗 绿=大门 深灰=上行扶梯 浅灰=下来的', fill=(60, 60, 60), font=FT(14), anchor='lm')
    im.save(os.path.join(OUT, f"中华城_{lv['n']}.png"))
ims = [Image.open(os.path.join(OUT, f"中华城_{lv['n']}.png")) for lv in D['levels']]
ov = Image.new('RGB', (ims[0].width // 2, sum(i.height // 2 for i in ims)), (255, 255, 255)); y = 0
for i in reversed(ims): ov.paste(i.resize((i.width // 2, i.height // 2)), (0, y)); y += i.height // 2
ov.save(os.path.join(OUT, '中华城_五层总图.png'))
print('\n'.join(report))
print('写出', OUT)

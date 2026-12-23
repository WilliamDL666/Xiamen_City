# 挡路检查（地编 2026-12-02，用户反馈「路上会有这样的东西挡住」）：中央绿化带、花坛、护栏压没压在人行道、斑马线、车道上
# 输入：v2/data/street.json（med 中央绿化带 / 花坛、rails 护栏）、v2/data/c/*.json（side 人行道、car 车道、z 斑马线 [x, z, 角度, 宽]）、v2/data/metro_pads.json（地铁口挖过的绿化带）、v2/data/med_fix.json（本工具挖过的）
# 规则：
#   绿化带 / 花坛 ∩ 斑马线 > 0.3 平方米 → 挡人过马路
#   绿化带 / 花坛 ∩ 人行步道（street.json peds：行人走的中线 + 宽度，路人 NPC 也走这个）> 0.5 平方米 → 压人行道
#   护栏和斑马线相交 → 挡人过马路；护栏和人行步道中线相交 → 横在人行道上
#   （chunk 的 side 是人行道铺装那层贴图，中央绿化带底下也铺了，不能拿来判断）
# 用法：python tools/v2/check_blockers.py [--fix]   --fix：把绿化带压斑马线、人行道的部分挖掉，写 v2/data/med_fix.json（street.js 读）
import json, math, os, sys, glob
from shapely.geometry import Polygon, LineString, box
from shapely.ops import unary_union
from shapely.strtree import STRtree
from shapely import affinity
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
V2 = os.environ.get('V2DIR') or os.path.join(ROOT, 'v2')   # V2DIR：拿别处的一份数据来量（比如 git 里改前的）
ST = json.load(open(os.path.join(V2, 'data', 'street.json'), encoding='utf-8'))
side, car, zeb = [], [], []
for f in glob.glob(os.path.join(V2, 'data', 'c', '*.json')):
    d = json.load(open(f, encoding='utf-8'))
    for key, arr in (('side', side), ('car', car)):
        for r in d.get(key, []):
            try:
                p = Polygon(r[0], r[1:]).buffer(0)
                if not p.is_empty: arr.append(p)
            except Exception: pass
    for zz in d.get('z', []):
        x, z, a, w = zz[:4]; hl = (zz[4] if len(zz) > 4 else 4) / 2
        ux, uz, vx, vz = math.sin(a), math.cos(a), math.cos(a), -math.sin(a)
        zeb.append(Polygon([(x + ux * su + vx * sv, z + uz * su + vz * sv) for su, sv in ((-hl, -w / 2), (hl, -w / 2), (hl, w / 2), (-hl, w / 2))]))
PED = [LineString(q['p']).buffer(q.get('w', 1.4) / 2, cap_style=2) for q in ST['peds'] if len(q['p']) > 1]
PEDL = [LineString(q['p']) for q in ST['peds'] if len(q['p']) > 1]
TS, TZ, TL = STRtree(PED), STRtree(zeb), STRtree(PEDL)
side = PED
def hits(tree, arr, g, thr):
    return sum(1 for i in tree.query(g) if g.intersection(arr[i]).area > thr)
# 中央绿化带：先套上地铁口挖过的、本工具挖过的
MP = json.load(open(os.path.join(V2, 'data', 'metro_pads.json'), encoding='utf-8')).get('medCut', {})
fp = os.path.join(V2, 'data', 'med_fix.json'); FX = json.load(open(fp, encoding='utf-8')) if os.path.exists(fp) and '--fix' not in sys.argv else {}
MED = []
for k, m in enumerate(ST['med']):
    for q in (FX.get(str(k)) or MP.get(str(k)) or [m]): MED.append((k, q))
bad_z, bad_s = [], []
for k, q in MED:
    try: g = Polygon(q['o']).buffer(0)
    except Exception: continue
    if g.is_empty: continue
    if hits(TZ, zeb, g, .3): bad_z.append(k)
    if hits(TS, side, g, .5): bad_s.append(k)
# 护栏
rz = rs = 0; badR = []; SKIP = {tuple(x) for x in FX.get('rails', [])}
for ri, r in enumerate(ST['rails']):
    for si, (a, b) in enumerate(zip(r['p'], r['p'][1:])):
        if (ri, si) in SKIP: continue
        L = LineString([a, b])
        if any(L.intersects(zeb[i]) for i in TZ.query(L)): rz += 1; badR.append([ri, si]); continue
        if any(L.intersects(PEDL[i]) for i in TL.query(L)): rs += 1; badR.append([ri, si])
print(f'绿化带/花坛 {len(MED)} 块：压斑马线 {len(set(bad_z))}、压人行步道 {len(set(bad_s))}；护栏小段：压斑马线 {rz}、横穿人行步道 {rs}')
if '--fix' in sys.argv:
    cut = {}
    for k in sorted(set(bad_z) | set(bad_s)):
        pieces = [q for kk, q in MED if kk == k]; out = []
        for q in pieces:
            g = Polygon(q['o']).buffer(0)
            near = [zeb[i].buffer(.6) for i in TZ.query(g)] + [side[i].buffer(.3) for i in TS.query(g)]
            NU = unary_union(near) if near else None
            rest = g.difference(NU) if NU else g
            inner = []
            for ring in q.get('i', []):
                try:
                    ip = Polygon(ring).buffer(0); ip = ip.difference(NU) if NU else ip
                    inner += [x for x in (list(ip.geoms) if hasattr(ip, 'geoms') else [ip]) if x.geom_type == 'Polygon' and x.area > .5]
                except Exception: pass
            for p in (list(rest.geoms) if hasattr(rest, 'geoms') else [rest]):
                if p.geom_type == 'Polygon' and p.area > 2:
                    ii = [[[round(x, 2), round(z, 2)] for x, z in t.exterior.coords[:-1]] for t in inner if p.contains(t.representative_point())]
                    out.append({'o': [[round(x, 2), round(z, 2)] for x, z in p.exterior.coords[:-1]], 'i': ii, 'k': q.get('k')})
        cut[str(k)] = out
    cut['rails'] = [list(x) for x in sorted({tuple(x) for x in badR} | SKIP)]   # 护栏小段 [第几条, 第几段]：street.js 不画、不挡（12-23：原来的也留着，mall_parking.py 加的商场进出车道那些不丢）
    json.dump(cut, open(fp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('写出', fp, '：改了', len(cut), '块')

# ---------- 地面道路标准化（地编 2026-12-03，用户截图 docs/img/用户反馈/1203_斑马线和路面标线乱.webp）----------
#   g1 杆子在车道上：路灯 / 庭院灯 / 红绿灯杆 / 路牌等街具，落在车行道里（离车行道边 > 0.2 米）
#   g2 路口里有标线：标线（双黄、白虚、白实边线；停止线不算）上每 1 米取一点，落在一条横过来的车道里（车道中线 1.6 米内、方向夹角 > 25°）——按 20 米格子并成一处
#   g3 斑马线不垂直：斑马线条纹方向和脚下车道方向差 > 5°；g3b 斑马线一成以上铺出车行道
import collections
POLES, ZZ, MK = [], [], []
for f in glob.glob(os.path.join(V2, 'data', 'c', '*.json')):
    d = json.load(open(f, encoding='utf-8'))
    for q in d.get('l', []): POLES.append(('路灯', q[0], q[1]))
    for q in d.get('fu', []): POLES.append(('街具·' + q[2], q[0], q[1]))
    for zz in d.get('z', []):
        ZZ.append(zz)
        if len(zz) > 4:     # 新格式：有灯才有杆（[5] 有灯，[6][7] 杆的位置）
            if zz[5] and len(zz) > 7: POLES.append(('红绿灯', zz[6], zz[7]))
        else:   # 老格式：street.js 按 [x, z, a, w] 自己算灯杆位置
            x, z, a, w = zz[:4]; ux, uz = math.sin(a), math.cos(a); rx, rz = uz, -ux
            POLES.append(('红绿灯', x + rx * (w / 2 + 1.1) + ux * 2.5, z + rz * (w / 2 + 1.1) + uz * 2.5))
    for tp, arr in d.get('mk', {}).items():
        for l in arr: MK.append((tp, l))
for q in ST.get('glamps', []): POLES.append(('庭院灯', q[0], q[1]))
CARU = unary_union(car); CARI = CARU.buffer(-.2)
from shapely.geometry import Point
from shapely.prepared import prep
CIP = prep(CARI)
g1 = collections.Counter(); g1at = []
for k, x, z in POLES:
    if CIP.contains(Point(x, z)): g1[k.split('·')[0]] += 1; g1at.append((k, round(x), round(z)))
# 车道段
LS, LD, LR = [], [], []
for li, l in enumerate(ST['lanes']):
    p = l['p']
    for a, b in zip(p, p[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < .1: continue
        LS.append(LineString([a, b])); LD.append(((b[0] - a[0]) / L, (b[1] - a[1]) / L)); LR.append(l.get('r', -1 - li))
LT = STRtree(LS)
def lanes_near(x, z, r):
    pt = Point(x, z)
    return [(LD[i], LS[i].distance(pt), LR[i]) for i in LT.query(pt.buffer(r)) if LS[i].distance(pt) <= r]
g2 = set(); g2n = 0
for tp, l in MK:
    if tp == 's': continue          # 停止线本来就横过车道
    for a, b in zip(l, l[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < .05: continue
        tx, tz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        n = max(1, int(L))
        for k in range(n):
            x, z = a[0] + (b[0] - a[0]) * (k + .5) / n, a[1] + (b[1] - a[1]) * (k + .5) / n
            nb = lanes_near(x, z, 4.5); own = {r for (dx, dz), dd, r in nb if abs(dx * tx + dz * tz) > .97}   # 标线自己那条路的车道（急弯处车道偏移线会横过自己的中线，不算）
            if any(abs(dx * tx + dz * tz) < math.cos(math.radians(25)) and r not in own for (dx, dz), dd, r in nb if dd <= 1.6):
                g2.add((int(x // 20), int(z // 20))); g2n += 1
g3, g3b, g3at = 0, 0, []
for zz in ZZ:
    x, z, a, w = zz[:4]; ux, uz = math.sin(a), math.cos(a)
    nb = lanes_near(x, z, 3.5)
    if nb:
        (dx, dz), _, _ = min(nb, key=lambda t: t[1])
        if abs(dx * ux + dz * uz) < math.cos(math.radians(5)): g3 += 1; g3at.append((round(x), round(z)))
    hl = (zz[4] if len(zz) > 4 else 4) / 2; vx, vz = uz, -ux
    q = Polygon([(x + ux * su + vx * sv, z + uz * su + vz * sv) for su, sv in ((-hl, -w / 2), (hl, -w / 2), (hl, w / 2), (-hl, w / 2))])
    if q.intersection(CARU).area < .9 * q.area: g3b += 1
print(f'g1 杆子在车道上 {sum(g1.values())}：' + '、'.join(f'{k} {v}' for k, v in g1.most_common()))
print(f'g2 路口里有标线 {len(g2)} 处（{g2n} 米）')
print(f'g3 斑马线不垂直 {g3} / {len(ZZ)} 道；g3b 斑马线铺出车行道 {g3b}')
if '--where' in sys.argv:
    print('g1 前 30：', g1at[:30]); print('g2 前 30：', sorted(g2)[:30]); print('g3 前 30：', g3at[:30])

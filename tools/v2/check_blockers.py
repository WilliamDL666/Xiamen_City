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
V2 = os.path.join(ROOT, 'v2')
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
    for x, z, a, w in d.get('z', []):
        ux, uz, vx, vz = math.sin(a), math.cos(a), math.cos(a), -math.sin(a)
        zeb.append(Polygon([(x + ux * su + vx * sv, z + uz * su + vz * sv) for su, sv in ((-2, -w / 2), (2, -w / 2), (2, w / 2), (-2, w / 2))]))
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
    cut['rails'] = badR   # 护栏小段 [第几条, 第几段]：street.js 不画、不挡
    json.dump(cut, open(fp, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('写出', fp, '：改了', len(cut), '块')

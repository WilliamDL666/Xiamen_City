# 厦门地铁 1 号线岛内段（地编 地铁第一部分，2026-11-30）→ v2/data/metro.json
# 依据：
#   线路走向、站位、出入口：OSM（raw/osm3/osm.json：厦门地铁一号线 way 456279578/627497905、railway=stop/station、railway=subway_entrance），WGS-84，和游戏坐标同一套，不用 GCJ 换算
#   站序、编组：维基百科 Line 1 (Xiamen Metro)：岛内段 镇海路—中山公园—将军祠—文灶—湖滨东路—莲坂—莲花路口—吕厝—乌石浦—塘边—火炬园—殿前—高崎，高崎之后跨海到集美学村；
#              6 节编组铝合金车，全长 118.7 米、宽 2.8 米；线路色 #FF7300（维基线路标）
#   地图北边界 z ≈ −6300（北纬 24.50°）：乌石浦往北都在图外，图内是镇海路—吕厝 8 站
# 出入口：OSM 有的照 OSM（check=true）；莲花路口、吕厝照维基出口表 + OSM（raw/osm5）核实过（见 MANUAL，2026-11-30）
import json, math, os
LAT0, LON0 = 24.443, 118.090; KX, KY = math.cos(math.radians(LAT0)) * 111320, 110574
P = lambda lon, lat: [round((lon - LON0) * KX, 1), round(-(lat - LAT0) * KY, 1)]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
els = json.load(open(os.path.join(ROOT, 'raw', 'osm3', 'osm.json'), encoding='utf8'))['elements']
ORDER = [('镇海路', 'Zhenhai Road'), ('中山公园', 'Zhongshan Park'), ('将军祠', 'Jiangjunci'), ('文灶', 'Wenzao'), ('湖滨东路', 'Hubin East Road'),
         ('莲坂', 'Lianban'), ('莲花路口', 'Lianhua Intersection'), ('吕厝', 'Lücuo')]
line = next(e for e in els if e['type'] == 'way' and e['id'] == 456279578)
LP = [P(q['lon'], q['lat']) for q in line['geometry']]
LP = [p for p in LP if p[1] > -6300]
def near_line(x, z):   # 线上最近点 + 走向
    best = None
    for k in range(len(LP) - 1):
        (ax, az), (bx, bz) = LP[k], LP[k + 1]; dx, dz = bx - ax, bz - az; L2 = dx * dx + dz * dz or 1
        t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / L2)); px, pz = ax + dx * t, az + dz * t; d = math.hypot(px - x, pz - z)
        if not best or d < best[0]: best = (d, px, pz, math.atan2(dx, dz))
    return best
stops = {}
for e in els:
    t = e.get('tags', {})
    if e['type'] == 'node' and t.get('railway') == 'stop' and t.get('name') in dict(ORDER):
        x, z = P(e['lon'], e['lat']); d = near_line(x, z)
        if d[0] < 10: stops.setdefault(t['name'], []).append((x, z))     # 只要压在 1 号线上的停车点（吕厝那里 2 号线的停车点离 1 号线才 20 米，不要）
ents = [e for e in els if e.get('tags', {}).get('railway') == 'subway_entrance']
# ---- 核实过的出入口（地编 2026-11-30）----
# 维基百科「莲花路口站」「吕厝站」出入口表（2026-11-30 查）：莲花路口 5 个口 1A/1B/2/3/4（1B 有无障碍电梯）；吕厝 10 个口 1/2/3/4A/4B/5/6/8/10/12（1、2 号线共用，8 号有电梯）
# OSM（raw/osm5，Overpass 2026-11-30）：吕厝附近 4 个 railway=subway_entrance 点（没写编号），莲花路口一个也没有
def _lianhua(px, pz, yaw):   # 没有 OSM 点：编号照维基；哪一侧照维基「通往」的地标在 OSM 里的位置（东方明珠广场、磐基在嘉禾路西北侧）；沿站前后的位置推定
    sa, ca = math.sin(yaw), math.cos(yaw); L2W = lambda u, v: (round(px + u * sa + v * ca, 1), round(pz + u * ca - v * sa, 1))
    lx, lz = 2722.3, -4811.8; sA = 1 if ((lx - px) * ca - (lz - pz) * sa) > 0 else -1          # 东方明珠广场（OSM way 502350125）在哪一侧
    ix, iz = 2763.6, -4672.9; sU = 1 if ((ix - px) * sa + (iz - pz) * ca) > 0 else -1          # 嘉禾路—莲岳路—莲花南路路口（OSM）在站的哪一头
    B = '维基出口表：{d}；OSM 没有莲花路口站的出入口点，{w}（高德、百度地图在内置浏览器打不开，位置待核）'
    out = []
    for ref, u, v, d, w in [('1A', 40, 24, '1A 通往莲岳路、东方明珠广场、新港龙花园、磐基名品中心', '放嘉禾路西北侧（东方明珠广场、磐基在这一侧）、靠莲岳路口那头'),
                            ('1B', 28, 24, '1B 有无障碍电梯', '和 1A 同一侧、紧挨着'),
                            ('2', 40, -41, '2 通往嘉禾路、庐山大酒店、东区开发公司、北方大厦', '放嘉禾路东南侧、靠路口那头（那几座楼 OSM 没有，按排除法；放在路边护栏外的人行道上）'),
                            ('3', -40, 36, '3 通往东方明珠广场、华天花园、巴黎春天', '放嘉禾路西北侧、站的另一头（往外挪到楼梯不压楼的地方）'),
                            ('4', -40, -41, '4 通往阜康大厦、凯裕美爵酒店、御园、香江花园', '放嘉禾路东南侧、站的另一头（按排除法；路边护栏外的人行道上）')]:
        x, z = L2W(sU * u, sA * v); out.append({'ref': ref, 'x': x, 'z': z, 'src': '维基+推定', 'check': False, 'basis': B.format(d=d, w=w)})
    return out
def _lvcuo(px, pz, yaw):     # 位置照 OSM 的 4 个点；编号按维基「通往」的地标：1 号口紧挨汇腾天虹（OSM 天虹商场）能确定，其余按所在路口方位推定
    W = '维基出口表：{d}；位置是 OSM railway=subway_entrance 点 {n}（没写编号）；{w}'
    return [{'ref': '1', 'x': 3306.3, 'z': -5679.1, 'src': 'OSM', 'check': True, 'basis': W.format(d='1 号口通往太平洋广场、牡丹园、汇腾大厦（厦门汇腾天虹）', n='7149187492', w='点就在 OSM 天虹商场门口（32 米），编号能确定')},
            {'ref': '3', 'x': 3326.6, 'z': -5453.9, 'src': 'OSM', 'check': False, 'basis': W.format(d='3 号口通往宏益大厦、锦绣广场、湖滨北路', n='7149187500', w='在嘉禾路—湖滨北路路口西北角，编号按方位推定')},
            {'ref': '4A', 'x': 3411.3, 'z': -5533.2, 'src': 'OSM', 'check': False, 'basis': W.format(d='4A 通往吕岭路、福隆国际', n='7149187502', w='在嘉禾路东侧、吕岭路北边，编号按方位推定；OSM 点（3401.3, −5533.2）压在一个小楼块里走不进去，往东挪 10 米到空地')},
            {'ref': '5', 'x': 3228.0, 'z': -5424.2, 'src': 'OSM', 'check': False, 'basis': W.format(d='5 号口通往锦绣广场', n='7149187499', w='湖滨北路北侧、离 OSM 锦绣广场最近（107 米），编号按方位推定')}]
MANUAL = {'莲花路口': _lianhua, '吕厝': _lvcuo}
# 换乘厅 / 换乘通道（站厅层、站的局部坐标 u 沿线、v 横向；metro.js 照这个建）：
# 吕厝的 1 号线站台在嘉禾路下、路口以北（OSM 1 号线停车点 + 1 号口在天虹门口都对得上）；维基坐标在路口以北约 40 米、还偏东 31 米，是两线换乘的中心
# 2 号线在湖滨北路下面：换乘厅沿湖滨北路（u −185 ~ −171，横跨 v −12 ~ 190），3、5 号口从这里下；换乘通道（自动人行道）接到 1 号线站厅南头
HALLS = {'吕厝': [{'name': '2 号线换乘厅', 'u0': -185, 'u1': -171, 'v0': -12, 'v1': 190},
                  {'name': '换乘通道', 'u0': -171, 'u1': -31.6, 'v0': -3.5, 'v1': 3.5, 'walkway': True}]}
stations = []
for name, en in ORDER:
    ps = stops[name]; x = sum(p[0] for p in ps) / len(ps); z = sum(p[1] for p in ps) / len(ps)
    d, px, pz, yaw = near_line(x, z)
    E = []
    for e in ents:
        t = e['tags']; nm = t.get('name', '')
        if name in nm or (not nm):
            ex, ez = P(e['lon'], e['lat'])
            if math.hypot(ex - px, ez - pz) < 260 and name in nm:
                ref = t.get('ref') or ''.join(ch for ch in nm.replace(name, '') if ch.isalnum() and (ch.isdigit() or ch in 'ABCD')) or str(len(E) + 1)
                E.append({'ref': ref, 'x': ex, 'z': ez, 'src': 'OSM', 'check': True})
    if name in MANUAL: E = MANUAL[name](px, pz, yaw)   # 核实过的（2026-11-30）：OSM 没写编号 / 没有点的站，照维基出口表 + OSM 地标
    if not E:   # 推定：站两头各 45 米、路两侧各 14 米
        tx, tz, nx, nz = math.sin(yaw), math.cos(yaw), math.cos(yaw), -math.sin(yaw)
        for i, (f, s) in enumerate([(-45, 1), (-45, -1), (45, 1), (45, -1)]):
            E.append({'ref': str(i + 1), 'x': round(px + tx * f + nx * s * 14, 1), 'z': round(pz + tz * f + nz * s * 14, 1), 'src': '推定', 'check': False})
    # 雨棚压在车道上的口挪到最近的人行道 / 步道上（tools/v2/metro_pads.py 算的，data/metro_moved.json）
    MVP = os.path.join(ROOT, 'v2', 'data', 'metro_moved.json'); MV = json.load(open(MVP, encoding='utf8')) if os.path.exists(MVP) else {}
    for q in E:
        k = 'metro_m1_' + str(len(stations) + 1) + '_' + q['ref']
        if k in MV:
            ox, oz = q['x'], q['z']; q['x'], q['z'] = MV[k]
            q['basis'] = (q.get('basis') or ('OSM railway=subway_entrance「' + name + ' ' + q['ref'] + '」')) + f'；原位置（{ox}, {oz}）雨棚压在车道或楼里，挪 {round(math.hypot(q["x"] - ox, q["z"] - oz), 1)} 米到最近不压车道、不压楼的地方（tools/v2/metro_pads.py）'
    E.sort(key=lambda q: q['ref'])
    stations.append({'id': 'm1_' + str(len(stations) + 1), 'name': name, 'en': en, 'x': round(px, 1), 'z': round(pz, 1), 'yaw': round(yaw, 4), 'ents': E, **({'halls': HALLS[name]} if name in HALLS else {}),
                     'basis': 'OSM 1 号线停车点 + 线路走向' + ('；出入口照维基出口表 + OSM（见各口 basis）' if name in MANUAL else '；出入口照 OSM' if E[0]['src'] == 'OSM' else '；OSM 没有出入口，按站两头路两侧推定，待高德核实')})
out = {'note': '厦门地铁 1 号线岛内段（图内 8 站），tools/v2/metro.py 生成；坐标游戏坐标（x 东、z 南），yaw = 线路走向 atan2(dx, dz)（从镇海路往吕厝）',
       'line': {'name': '厦门地铁1号线', 'color': '#FF7300', 'p': LP, 'north': {'next': '乌石浦', 'cross': '高崎 → 跨海 → 集美学村'}},
       'train': {'cars': 6, 'len': 118.7, 'width': 2.8, 'carLen': 19.78, 'doorsPerSide': 4, 'platformLen': 120},
       'stations': stations}
json.dump(out, open(os.path.join(ROOT, 'v2', 'data', 'metro.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
for s in stations: print(s['name'], s['x'], s['z'], round(math.degrees(s['yaw'])), [(q['ref'], q['src']) for q in s['ents']])

# ---- 出入口写进 v2/entrances.js（kind=door、scene=metro）：门口站位 = 往外 2.5 米、面朝楼梯；和 metro.js 的算法一样（楼梯朝站厅离它近的那一头下去）----
CU = 32
E_LINES = []
for s in stations:
    a = s['yaw']; sa, ca = math.sin(a), math.cos(a)
    for E in s['ents']:
        dx, dz = E['x'] - s['x'], E['z'] - s['z']; eu, ev = dx * sa + dz * ca, dx * ca - dz * sa
        tu = math.copysign(CU - .2, eu or 1); tv = max(-7, min(7, ev)); bd = math.hypot(tu - eu, tv - ev)
        for h in s.get('halls', []):   # 和 metro.js 一样：换乘厅更近就接换乘厅
            if h.get('walkway'): continue
            cl = lambda x, a, b: max(a, min(b, x))
            for hu, hv in [(h['u0'] + .2, cl(ev, h['v0'] + 2.5, h['v1'] - 2.5)), (h['u1'] - .2, cl(ev, h['v0'] + 2.5, h['v1'] - 2.5)), (cl(eu, h['u0'] + 2.5, h['u1'] - 2.5), h['v0'] + .2), (cl(eu, h['u0'] + 2.5, h['u1'] - 2.5), h['v1'] - .2)]:
                d = math.hypot(hu - eu, hv - ev)
                if d < bd: bd, tu, tv = d, hu, hv
        du, dv = tu - eu, tv - ev; L = math.hypot(du, dv) or 1; du /= L; dv /= L
        wx, wz = du * sa + dv * ca, du * ca - dv * sa                     # 楼梯往下的方向（世界）
        stand = [round(E['x'] - wx * 2.5, 1), round(E['z'] - wz * 2.5, 1)]; yaw = round(math.atan2(wx, wz), 3)
        nm = s['name']
        basis = E.get('basis') or (('OSM railway=subway_entrance「' + nm + ' ' + E['ref'] + '」') if E['src'] == 'OSM' else ('OSM 没有' + nm + '站出入口，按站两头、路两侧推定（待高德核实）'))
        E_LINES.append(f"  {{id: 'metro_{s['id']}_{E['ref']}', name: '地铁 1 号线 · {nm}站 {E['ref']} 号口', kind: 'door', scene: 'metro', door: [{E['x']}, {E['z']}], stand: {stand}, yaw: {yaw}, width: 4.4,\n"
                       f"    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: '{basis}', check: {'true' if E['check'] else 'false'}}},")
p = os.path.join(ROOT, 'v2', 'entrances.js'); src = open(p, encoding='utf8').read()
A, B = '  // ---- 地铁 1 号线出入口（tools/v2/metro.py 生成，别手改）----\n', '  // ---- 地铁 1 号线出入口 完 ----\n'
block = A + '\n'.join(E_LINES) + '\n' + B
if A in src: src = src[:src.index(A)] + block + src[src.index(B) + len(B):]
else: src = src.replace('];\nexport const entranceById', block + '];\nexport const entranceById', 1)
open(p, 'w', encoding='utf8').write(src); print('entrances.js：地铁出入口', len(E_LINES), '个')

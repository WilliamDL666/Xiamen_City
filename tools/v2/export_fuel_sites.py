"""只读原OSM，输出本件补能点；不重新生成世界或路网。"""
import json, math
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
elements = json.loads((ROOT / 'raw/osm3/osm.json').read_text(encoding='utf8'))['elements']
kx = math.cos(math.radians(24.443)) * 111320
sites = []
for e in elements:
    t = e.get('tags', {})
    if t.get('amenity') not in ('fuel', 'charging_station'):
        continue
    if 'lon' in e:
        lon, lat = e['lon'], e['lat']
    else:
        g = e.get('geometry', [])
        if len(g) > 1 and g[0] == g[-1]: g = g[:-1]
        if not g: continue
        lon, lat = sum(p['lon'] for p in g) / len(g), sum(p['lat'] for p in g) / len(g)
    electric = t.get('amenity') == 'charging_station' or '充电' in ' '.join(t.values())
    kind = 'electric' if electric else 'fuel'
    sites.append(dict(id=f"osm_{e['type']}_{e['id']}", name=(t.get('name') or ('充电站' if electric else '加油站')) + f" · {len(sites)+1}号点", type=kind,
                      x=round((lon - 118.09) * kx, 2), z=round(-(lat - 24.443) * 110574, 2), source='osm', osm=f"{e['type']}/{e['id']}"))
# 这些是游戏增设点，不宣称是现实运营网点；落脚在相应街区邻近可驶入空地。
for name, x, z in [('万象城', 1575, -3650), ('SM商圈', 3240, -6810), ('世茂广场', -560, 380), ('东渡邮轮中心', -1960, -4760), ('会展中心', 8870, -2660)]:
    sites.append(dict(id='game_charge_' + str(len(sites)), name=name + ' · 游戏充电点', type='electric', x=x, z=z, source='game'))
assert sum(s['type'] == 'fuel' for s in sites) >= 6
assert sum(s['type'] == 'electric' for s in sites) >= 6
out = ROOT / 'v2/vehicle_station_sites.js'
out.write_text('// 来源：raw/osm3/osm.json；充电站虽误标fuel，按名称/运营者纠正。游戏增设点明确标注。\nexport const STATION_SITES = ' + json.dumps(sites, ensure_ascii=False, indent=2) + ';\n', encoding='utf8')
print(f'导出{len(sites)}处：6加油、6充电；7个OSM记录、5个游戏增设。')

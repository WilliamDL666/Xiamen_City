"""从 Geofabrik 的 .osm.pbf 裁一块，按 raw/osm3/query.txt 同样的条件，输出成 Overpass「out geom」一样的 JSON（地编 2026-12-10，地图北扩）。

用法：python tools/v2/osm_pbf_strip.py 输入.pbf 输出.json S W N E
  例：python tools/v2/osm_pbf_strip.py raw/osm4/fujian-latest.osm.pbf raw/osm4/north.json 24.500 118.050 24.515 118.200
条件（同 query.txt）：way 带 highway/building/landuse/natural/leisure/waterway/amenity/man_made/railway；
  relation building、natural=water；node 有 name 且带 amenity/shop/tourism/railway/public_transport/historic/leisure；node highway=bus_stop。
way 只要有一段和框相交就要（几何给全，跟 Overpass 一样）；relation 只要有成员 way 和框相交就要，成员带几何。
"""
import json, sys
import osmium
from shapely.geometry import LineString, Point, box

src, dst = sys.argv[1], sys.argv[2]
S, W, N, E = map(float, sys.argv[3:7])
BB = box(W, S, E, N)
WAY_KEYS = ('highway', 'building', 'landuse', 'natural', 'leisure', 'waterway', 'amenity', 'man_made', 'railway')
NODE_KEYS = ('amenity', 'shop', 'tourism', 'railway', 'public_transport', 'historic', 'leisure')


def hits(coords):
    if len(coords) == 1:
        return BB.intersects(Point(coords[0]))
    return BB.intersects(LineString(coords))


# 第一遍：要的 relation 和它们的成员 way
rels, need_ways = {}, set()
for o in osmium.FileProcessor(src, osmium.osm.RELATION):
    t = dict(o.tags)
    if 'building' in t or t.get('natural') == 'water':
        mem = [(m.type, m.ref, m.role) for m in o.members]
        rels[o.id] = (t, mem)
        need_ways.update(r for ty, r, _ in mem if ty == 'w')
print('候选 relation', len(rels))

ways, nodes, geo = [], [], {}
fp = osmium.FileProcessor(src, osmium.osm.NODE | osmium.osm.WAY).with_locations()
for o in fp:
    if o.is_node():
        t = dict(o.tags)
        if not t or not o.location.valid():
            continue
        lon, lat = o.location.lon, o.location.lat
        if not (S <= lat <= N and W <= lon <= E):
            continue
        if ('name' in t and any(k in t for k in NODE_KEYS)) or t.get('highway') == 'bus_stop':
            nodes.append({'type': 'node', 'id': o.id, 'lat': lat, 'lon': lon, 'tags': t})
    elif o.is_way():
        try:
            c = [(n.location.lon, n.location.lat) for n in o.nodes]
        except osmium.InvalidLocationError:
            continue
        if not c:
            continue
        if o.id in need_ways:
            geo[o.id] = c
        t = dict(o.tags)
        if not any(k in t for k in WAY_KEYS) or not hits(c):
            continue
        xs, ys = [p[0] for p in c], [p[1] for p in c]
        ways.append({'type': 'way', 'id': o.id, 'bounds': {'minlat': min(ys), 'minlon': min(xs), 'maxlat': max(ys), 'maxlon': max(xs)},
                     'nodes': [n.ref for n in o.nodes], 'geometry': [{'lat': y, 'lon': x} for x, y in c], 'tags': t})

relo = []
for rid, (t, mem) in rels.items():
    ms, inside, allc = [], False, []
    for ty, ref, role in mem:
        m = {'type': {'w': 'way', 'n': 'node', 'r': 'relation'}[ty], 'ref': ref, 'role': role}
        if ty == 'w' and ref in geo:
            c = geo[ref]
            m['geometry'] = [{'lat': y, 'lon': x} for x, y in c]
            allc += c
            inside = inside or hits(c)
        ms.append(m)
    if inside:
        xs, ys = [p[0] for p in allc], [p[1] for p in allc]
        relo.append({'type': 'relation', 'id': rid, 'bounds': {'minlat': min(ys), 'minlon': min(xs), 'maxlat': max(ys), 'maxlon': max(xs)}, 'members': ms, 'tags': t})

els = ways + relo + nodes
json.dump({'version': 0.6, 'generator': 'osm_pbf_strip.py (Geofabrik pbf)', 'elements': els}, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('way', len(ways), 'relation', len(relo), 'node', len(nodes))

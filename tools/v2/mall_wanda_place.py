# -*- coding: utf-8 -*-
"""湖里万达外壳导出后的摆位（地编 12-23）：
tools/v2/mall_wanda_shell.py 导出时把外框中心和碰撞多边形（Blender 坐标）写到 raw/mall_build/lm_wanda_coll.json。
外框会随加细变大（金街、雨棚），tripo_import 又把原点放在外框底面中心，所以每次导出后要重算配置里的 x, z，
让楼身（Blender 原点）钉在原地；同时把碰撞多边形换成模型局部坐标写进配置 coll（tripo_lm.js 用它代替外框方盒）。
Blender 原点的世界位置：第一版 x 8363.9、z -7118.9、外框中心 (1.0, -2.8) 时定下，face -2.77。
用法：python tools/v2/mall_wanda_place.py   （改 v2/data/tripo_landmarks.json 的 wanda 一项）
"""
import json, math, os, collections
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
F = -2.77; C, S = math.cos(F), math.sin(F)
def place(x, z, a, d): return (x + a * C + d * S, z - a * S + d * C)          # 模型局部 (a, d) → 世界
O0 = place(8363.9, -7118.9, -1.0, -2.8)                                          # Blender 原点的世界位置（定死）
cj = json.load(open(os.path.join(ROOT, 'raw', 'mall_build', 'lm_wanda_coll.json'), encoding='utf-8'))
cx, cy = cj['center']
# 新配置 (x, z)：place(x, z, -cx, cy) = O0
x = O0[0] - (-cx * C + cy * S); z = O0[1] - (cx * S + cy * C)
coll = [[[round(bx - cx, 2), round(-(by - cy), 2)] for bx, by in p] for p in cj['coll']]
p = os.path.join(ROOT, 'v2', 'data', 'tripo_landmarks.json'); raw = open(p, encoding='utf-8').read()
d = json.loads(raw, object_pairs_hook=collections.OrderedDict); it = d['items']['wanda']
it['x'], it['z'], it['h'] = round(x, 2), round(z, 2), round(cj['height'], 2)
it['coll'] = coll; own = [q for q in d['items'].values() if 'coll' in q]; CO = [q['coll'] for q in own]
for n, q in enumerate(own): q['coll'] = f'@@COLL{n}@@'       # 每座的碰撞多边形都是一个一行，别把配置撑成几百行
out = json.dumps(d, ensure_ascii=False, indent=1)
for n, c in enumerate(CO): out = out.replace(f'"@@COLL{n}@@"', '[\n  ' + ',\n  '.join(json.dumps(q, separators=(',', ':')) for q in c) + '\n ]')
open(p, 'w', encoding='utf-8', newline='\n').write(out + ('\n' if raw.endswith('\n') else ''))
print('wanda', it['x'], it['z'], 'h', it['h'], '碰撞多边形', len(coll))
# 大屏（第三轮）：换成模型局部坐标写进 v2/data/mall_screens.json（mall_screens.js 挂广告轮播）
sp = os.path.join(ROOT, 'v2', 'data', 'mall_screens.json'); sd = json.load(open(sp, encoding='utf-8')) if os.path.exists(sp) else {}
sd['wanda'] = [[round(x - cx, 3), round(-(y - cy), 3), z, w, h, nx, round(-ny, 4)] for x, y, z, w, h, nx, ny in cj.get('screens', [])]
open(sp, 'w', encoding='utf-8').write(json.dumps(sd, ensure_ascii=False, separators=(',', ':')))
print('大屏', len(sd['wanda']))

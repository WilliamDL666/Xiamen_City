# 高架按走廊手工设计（地编 2026-12-03，用户：「按照真实地图，真实高架情况」）
# 读 v2/data/world.json 的桥面线 + v2/data/deck_meta.json 的 OSM id，按下面 CORRIDORS 的设定改线，写 v2/data/viaduct_design.json：
#   ① 加密到 3 米一点、Chaikin 磨顺（端点不动）
#   ② 双幅主线（pair）：两幅中线间距不到「两幅宽度一半之和 + 中央隔离带」的地方，各往外挪一半，拉开到留出隔离带；
#      两头接别的桥面的地方 40 米内渐变回原位，不断开
#   ③ 匝道（ramp）：从接口节点（attach = start / end）沿匝道量 s 米，离母线中线至少 min(满分开距离, 满分开距离 × s / 50)，
#      满分开距离 = (母线宽 + 匝道宽) / 2 + 2 米——从母线外侧边缘按 50 米渐变段分出去（OSM 匝道只有 150 米左右长，渐变段太长匝道来不及爬坡），分开后两幅之间留 2 米（缝宽 1.6 米处出分流鼻）
#   ④ 改完再磨一遍
# 高度不改（跟着点走），landmarks.js 里的求解器照常定高；车道数写进 lanes（landmarks.js 标准断面按它定宽）
# 依据：百度地图卫星图、3D 图（用户截的思明小学段：两幅主线中间绿化带隔开，匝道从外侧分出）、全景（厦港公交场站桥下：单柱 + 盖梁、整幅宽桥面）
import json, math, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
W = json.load(open(os.path.join(ROOT, 'v2/data/world.json'), encoding='utf-8'))
M = json.load(open(os.path.join(ROOT, 'v2/data/deck_meta.json'), encoding='utf-8'))

CORRIDORS = [
  {'name': '成功大道·思明小学段（厦港公交场站 — 鸿山隧道口）',
   'pair': [[127162482], [179613788]], 'median': 3.0,          # 上行 / 下行两幅，中间 3 米绿化隔离带（百度 3D 图）
   'lanes': {127162482: 3, 179613788: 3, 127162514: 1, 179613785: 1},
   'ramps': [{'id': 127162514, 'parent': 127162482, 'attach': 'start', 'ground': True},    # 上行出口：从上行外侧（远离下行那边）分出去，落到地面
             {'id': 179613785, 'parent': 179613788, 'attach': 'end', 'ground': True}]},   # 下行入口：地面上来，从下行外侧并进去
  {'name': '演武大桥靠岸段 + 厦港互通（海军码头 — 演武路）',
   # 演武大桥实景一整幅 26 米（维基）：OSM 是东向、西向两条单向线，各 3 车道 12.5 米，边挨边并成一整幅（中央隔离带 0）
   'pair': [[1551188279, 1551188282], [127162259, 1551188287, 1551188284]], 'median': 0.0, 'pull': True,   # OSM 两条隔 14~23 米，往中间拉拢成一整幅
   'lanes': {1551188279: 3, 1551188282: 3, 127162259: 3, 1551188287: 3, 1551188284: 3,
             106281064: 1, 177861912: 1, 127162577: 1, 127162544: 1, 127162285: 2, 177861904: 2},
   # 互通的四条匝道都从演武大桥外侧按渐变段分出 / 并入；两头都接着别的桥面，端点不动
   'ramps': [{'id': 106281064, 'parent': 1551188287, 'attach': 'start'},   # 演武大桥西向 → 成功大道上行
             {'id': 177861912, 'parent': 1551188279, 'attach': 'end'},     # 成功大道下行（跨线桥下来）→ 演武大桥东向
             {'id': 127162577, 'parent': 1551188287, 'attach': 'end'},     # 成功大道下行 → 演武大桥西向（去鹭江道）
             {'id': 127162544, 'parent': 1551188279, 'attach': 'start'}],   # 鹭江道 → 演武大桥东向起点分出 → 成功大道上行
   # 成功大道口那束：去鹭江道的匝道（127162577）、跨线桥起点（127162285，往白城，一出来就爬坡）、从鹭江道来接成功大道上行的连接道（177861904）
   #   OSM 三条中线挤在 13 米里（三条桥面要 19 米），叠着走、高度又不一样 → 跨线桥起点照 OSM 线不动，两边那两条各往外让开到留 0.8 米缝，20 米渐变，两头端点不动
   'extra': [127162285, 177861904],
   'seps': [{'id': 127162577, 'from': 127162285, 'gap': .8, 'taper': 20},
            {'id': 177861904, 'from': 127162285, 'gap': .8, 'taper': 20}]},
]
LANE_W = 3.5
def width(ln): return 8.5 if ln == 1 else ln * LANE_W + 2   # 和 landmarks.js 标准断面一致：单车道匝道带 3 米应急车道

idx = {m.get('id'): i for i, m in enumerate(M) if m}
def deck(id_): return W['decks'][idx[id_]]

def densify(p, step=3.0):
  out = []
  for k in range(len(p) - 1):
    a, b = p[k], p[k + 1]; L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, math.ceil(L / step))
    for j in range(n): f = j / n; out.append([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f])
  out.append(list(p[-1])); return out

def chaikin(p, it=2):
  for _ in range(it):
    q = [p[0]]
    for k in range(len(p) - 1):
      a, b = p[k], p[k + 1]
      q.append([a[i] * .75 + b[i] * .25 for i in range(3)]); q.append([a[i] * .25 + b[i] * .75 for i in range(3)])
    q.append(p[-1]); p = q
  return densify(resample(p, 3.0), 3.0)

def resample(p, step):
  out = [p[0]]; acc = 0
  for k in range(1, len(p)):
    acc += math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1])
    if acc >= step or k == len(p) - 1: out.append(p[k]); acc = 0
  return out

def proj(poly, x, z):
  best = None
  for k in range(len(poly) - 1):
    a, b = poly[k], poly[k + 1]; dx, dz = b[0] - a[0], b[1] - a[1]; L2 = dx * dx + dz * dz or 1
    t0 = ((x - a[0]) * dx + (z - a[1]) * dz) / L2; t = max(0, min(1, t0)); px, pz = a[0] + dx * t, a[1] + dz * t
    d = math.hypot(x - px, z - pz); inside = not ((k == 0 and t0 < 0) or (k == len(poly) - 2 and t0 > 1))
    if best is None or d < best[0]: L = math.sqrt(L2); best = (d, px, pz, inside, -dz / L, dx / L)
  return best

def cum(p):
  s = [0]
  for k in range(1, len(p)): s.append(s[-1] + math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]))
  return s

out = {'note': '高架按走廊手工设计（tools/v2/viaduct_design.py 生成）：这些 OSM 桥面在 landmarks.js 里用这里的线代替，车道数照 lanes', 'roads': []}
for C in CORRIDORS:
  P = {}
  ids = [i for g in C['pair'] for i in g] + [r['id'] for r in C['ramps']] + C.get('extra', [])
  for i in ids: P[i] = chaikin(densify(deck(i)['p']))
  ln = C['lanes']
  # ② 双幅拉开
  g1, g2 = C['pair']; NP = {}
  def joined(i, end, group):   # 这条的 start / end 和同组别的路首尾相接
    q = deck(i)['p'][0 if end == 0 else -1]
    return any(math.hypot(q[0] - e[0], q[1] - e[1]) < 1 for j in group if j != i for e in (deck(j)['p'][0], deck(j)['p'][-1]))
  cont = {i: (joined(i, 0, g), joined(i, 1, g)) for g in (g1, g2) for i in g}
  for mine, other in ((g1, g2), (g2, g1)):
    for i in mine:
      p = P[i]; s = cum(p); L = s[-1]; q = []
      for k, pt in enumerate(p):
        best = None
        for j in other:
          r = proj(P[j], pt[0], pt[1])
          if best is None or r[0] < best[0]: best = r + (j,)
        d, px, pz, inside = best[:4]; j = best[-1]
        target = (width(ln[i]) + width(ln[j])) / 2 + C['median']
        w = min(1, s[k] / 40 if not cont[i][0] else 1, (L - s[k]) / 40 if not cont[i][1] else 1)   # 接别的路的那头 40 米渐变回原位；和同一幅下一段相接的那头不渐变
        if inside and d > .01 and (d < target or (C.get('pull') and d < target + 15)):   # 太近往外推；pull 的走廊太远也往里拉
          m = (target - d) / 2 * w; ux, uz = (pt[0] - px) / d, (pt[1] - pz) / d
          q.append([pt[0] + ux * m, pt[1] + uz * m, pt[2]])
        else: q.append(pt)
      NP[i] = q
  P.update(NP)
  # ③ 匝道从母线外侧分出
  for R in C['ramps']:
    p = P[R['id']]; par = P[R['parent']]
    if R['attach'] == 'end': p = p[::-1]
    s = cum(p); full = (width(ln[R['parent']]) + width(ln[R['id']])) / 2 + 2.0
    side = None   # 匝道在母线哪一侧：取最远（偏得最开）那点的方向
    far = max(range(len(p)), key=lambda k: proj(par, p[k][0], p[k][1])[0] if proj(par, p[k][0], p[k][1])[3] else -1)
    r = proj(par, p[far][0], p[far][1]); side = 1 if (p[far][0] - r[1]) * r[4] + (p[far][1] - r[2]) * r[5] > 0 else -1
    q = []
    for k, pt in enumerate(p):
      d, px, pz, inside, nx, nz = proj(par, pt[0], pt[1]); req = min(full, full * s[k] / R.get('taper', 50))
      if inside and d < req:
        q.append([px + nx * side * req, pz + nz * side * req, pt[2]])
      else: q.append(pt)
    q = chaikin(q, 1)
    q[0] = p[0][:]   # 接口节点不动
    P[R['id']] = q[::-1] if R['attach'] == 'end' else q
  # ⑤ 并排挤着的几条：id 那条从 from 那条旁边往外让开，中线间距 ≥ 两条半宽之和 + gap；两头 taper 米内渐变回原位（端点接着别的路，不动）
  for S_ in C.get('seps', []):
    p = P[S_['id']]; o = P[S_['from']]; s_ = cum(p); L = s_[-1]; need = (width(ln[S_['id']]) + width(ln[S_['from']])) / 2 + S_['gap']; q = []
    for k, pt in enumerate(p):
      d, px, pz, inside, nx, nz = proj(o, pt[0], pt[1]); w = min(1, s_[k] / S_['taper'], (L - s_[k]) / S_['taper'])
      if d < need and d > .01: m = (need - d) * w; q.append([pt[0] + (pt[0] - px) / d * m, pt[1] + (pt[1] - pz) / d * m, pt[2]])
      else: q.append(pt)
    P[S_['id']] = chaikin(q, 1)
  rampEnd = {R['id']: R['attach'] for R in C['ramps'] if R.get('ground')}   # 只有落地的匝道，落地那头跟着挪；两头都接桥面的不动
  for i in ids:
    p = P[i]; o = deck(i)['p']
    # 接别的桥面的那头节点和原来一模一样（求解器靠坐标认共用节点）；匝道落地那头跟着往外挪（OSM 里它从主线正下方起坡，不挪就钻在主线底下）
    if rampEnd.get(i) != 'end': p[0] = list(o[0])
    if rampEnd.get(i) != 'start': p[-1] = list(o[-1])
    par = next((R['parent'] for R in C['ramps'] if R['id'] == i), None)
    flatLen = next((R.get('flatLen', 50) for R in C['ramps'] if R['id'] == i), 50)
    out['roads'].append({'id': i, 'corridor': C['name'], 'lanes': ln[i], 'parent': par, 'flatLen': flatLen, 'p': [[round(v, 2) for v in pt] for pt in p]})
json.dump(out, open(os.path.join(ROOT, 'v2/data/viaduct_design.json'), 'w', encoding='utf-8'), ensure_ascii=False)
for r in out['roads']: print(r['id'], len(r['p']), 'lanes', r['lanes'])

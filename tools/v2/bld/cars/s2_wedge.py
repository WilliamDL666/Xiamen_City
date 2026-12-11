# 楔形剪刀门超跑 car_wedge 的车身笼子（生图建模 2026-12-11）：照兰博基尼 Huracán 这一级的 V10 中置超跑，
# 比 Aventador 短一圈、窄一点、略高——直接拿 s2_lambo 的笼子按比例缩：纵向 4.72 → 4.5（游戏目录车长）、横向 ×0.95、车顶抬到 1.165
# 区别放在细节里（c2_wedge.py）：六边形侧进气、细灯、后机盖百叶、鸭尾扰流、尾部中间两根高排气；不贴官方车标
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import s2_lambo as base
from cage import Row

SX, SL = 4.5 / base.L, .95
L = 4.5; W = round(base.W * SL, 3)
AXF, WB, WR, WW, TRACK = round(base.AXF * SX, 3), round(base.WB * SX, 3), .34, .28, 1.66   # 轴距跟着缩，前后轮拱鼓包才对得上
AXR = AXF + WB
X = {k: round(v * SX, 3) for k, v in base.X.items()}
def xm(x): return x * SX                                 # sedan_parts.build 里换算默认内饰位置用


def SZ(z): return z if z < .6 else z + (z - .6) * .03     # 腰线以上整体抬一点（Huracán 座舱更高、更圆）


def _wrap(r):
    n = Row(r.name, r.xs * SX, r.xe * SX, 0, [(0, 0), (1, 0)], rf=r.rf * SX, rb=r.rb * SX, p=r.p, center=r.center)
    lat0, z0 = r.lat, r.z
    n.lat = lambda x, f=lat0: f(x / SX) * SL
    n.z = lambda x, f=z0: SZ(f(x / SX))
    return n


def rows(): return [_wrap(r) for r in base.rows()]


ST = sorted(set(round(t * SX, 4) for t in base.ST) | set(X.values()) | {L})


def spec(): return dict(L=L, W=W, rows=rows(), st=ST, F=.55 * SX, R=.45 * SX)


RI = base.RI


def face_mat(i, j, x, lat, z):
    r = RI
    xb = x / SX
    m = base.face_mat(i, j, xb, lat / SL, z)
    if m == 'win' and i in (r['g1b'], r['g2']) and xb > base.X['roof_end']: return 'roof'   # Huracán 后面是百叶机盖，不是发动机舱玻璃
    return m


CREASES = [('cr', .3 * SX, 4.4 * SX, 1.0), ('g0', .2 * SX, X['cowl'], .9), ('sh', .2 * SX, 1.5 * SX, .5),
           ('@st', ST.index(X['cowl']), RI['g1'], RI['top'], 1.0), ('@st', ST.index(X['deck']), RI['g1b'], RI['top'], .7)]
WELLS = [(AXF, WR, WR + .04, TRACK / 2 - WW / 2 - .06, 1.4), (AXR, WR, WR + .04, TRACK / 2 - WW / 2 - .06, 1.4)]

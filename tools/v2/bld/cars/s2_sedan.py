# 三厢车模板（第二版笼子）：出租车 / 家用轿车 / 警车共用。紧凑型纯电三厢（参考比亚迪秦 EV 这一级：4.7 米 × 1.8 × 1.49，轴距 2.72）
# 特征线从车底中线到车顶中线：bc 车底中线、ub 车底边、sill 门槛下沿、rock 门槛 / 下唇、low 最宽处（保险杠面）、lampb 灯下沿 / 门中、
# cr 腰线折痕、sh 肩线（引擎盖边 / 车门上沿）、g0 窗沿（引擎盖内侧）、g1 窗顶 / A 柱外沿、g1b 车顶边 / A 柱内沿、g2 车顶半宽、top 车顶中线
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cage import Row, pchip

# 下面的 x 都按「原始」4.7 米车写（前轴 .95、后轴 3.67），再按参考图的比例分段线性映射到新车长（参考图前后悬都短一截）
L0, AXF0, AXR0 = 4.7, .95, 3.67
AXF, WB, WR, WW, TRACK = .9, 2.72, .33, .21, 1.54
L = AXF + WB + .88; W = 1.8
DZ = dict(roof=.09, belt=.02, hood=.04)       # 参考图比实车高一点：车顶、窗沿、引擎盖抬高
def xm(x):
    if x <= AXF0: return x * AXF / AXF0
    if x <= AXR0: return AXF + (x - AXF0) * WB / (AXR0 - AXF0)
    return AXF + WB + (x - AXR0) * (L - AXF - WB) / (L0 - AXR0)
X0 = dict(nose_end=.12, cowl=1.62, sail=1.85, a_top=2.35, b0=2.72, b1=2.80, roof_end=3.5, c_glass=3.78, deck=4.1)
X = {k: xm(v) for k, v in X0.items()}

hw = pchip([(xm(a), b) for a, b in [(0, .86), (.6, .89), (1.2, .898), (2.4, .9), (3.6, .896), (4.2, .876), (4.7, .81)]])
def off(d): return lambda x: hw(x) - d

def Rw(name, xs, xe, lat, z, dz=0.0, **kw):
    mp = lambda v: [(xm(a), b) for a, b in v] if isinstance(v, list) else v
    zz = mp(z)
    if isinstance(zz, list) and dz: zz = [(a, b + (dz(a) if callable(dz) else dz)) for a, b in zz]
    return Row(name, xm(xs), xm(xe), mp(lat), zz, **kw)

def dz_top(x):   # 车顶 / 窗顶：舱段抬 roof，引擎盖 / 尾箱段抬 hood
    c0, c1, c2, c3 = X['cowl'], X['a_top'], X['roof_end'], X['deck']
    if c1 <= x <= c2: return DZ['roof']
    if c0 < x < c1: return DZ['hood'] + (DZ['roof'] - DZ['hood']) * (x - c0) / (c1 - c0)
    if c2 < x < c3: return DZ['roof'] + (DZ['hood'] - DZ['roof']) * (x - c2) / (c3 - c2)
    return DZ['hood']

def rows():
    P = 3.0   # 低处几条线俯视圆角更方一点（参考图车头正面比较平）
    return [
        Rw('bc', .12, 4.54, 0, [(.12, .3), (.5, .22), (1, .19), (4, .19), (4.54, .32)], center=True),
        Rw('ub', .08, 4.58, off(.2), [(.08, .29), (.6, .21), (1, .19), (4, .19), (4.58, .31)], rf=.22, rb=.17, p=P),
        Rw('sill', .04, 4.64, off(.05), [(.04, .3), (.7, .26), (1.2, .25), (3.8, .25), (4.64, .33)], rf=.22, rb=.17, p=P),
        Rw('rock', .015, 4.675, off(.012), [(.015, .37), (1, .335), (3.8, .335), (4.675, .39)], rf=.22, rb=.17, p=P),
        Rw('low', 0, 4.70, hw, [(0, .5), (1, .49), (3.8, .49), (4.7, .52)], rf=.22, rb=.17, p=P),
        Rw('lampb', .015, 4.695, off(.014), [(.015, .71), (.5, .7), (1.2, .67), (3.8, .68), (4.695, .72)], rf=.24, rb=.18, p=P),
        Rw('cr', .05, 4.68, off(-.002), [(.05, .805), (.6, .83), (1.5, .87), (3, .9), (4.68, .93)], rf=.28, rb=.2, p=2.6),
        Rw('sh', .10, 4.64, off(.06), [(.10, .855), (.6, .895), (1.55, .955), (3, 1.0), (4.64, 1.02)], rf=.42, rb=.25),
        Rw('g0', .13, 4.62, [(.2, .7), (1.5, .76), (1.8, .79), (3.6, .79), (4.6, .74)],
            [(.13, .86), (.6, .92), (1.55, .99), (1.8, .995), (3.6, 1.04), (4.0, 1.035), (4.62, 1.025)], rf=.42, rb=.25),
        Rw('g1', .15, 4.62, [(.2, .6), (1.5, .64), (1.62, .77), (2.35, .66), (3.35, .66), (3.78, .77), (4.02, .66), (4.6, .62)],
            [(.15, .83), (.6, .88), (1.5, .95), (1.62, .995), (2.35, 1.41), (2.8, 1.445), (3.4, 1.42), (3.78, 1.02), (4.02, .995), (4.62, .98)], dz=dz_top, rf=.42, rb=.25),
        Rw('g1b', .17, 4.62, [(.2, .55), (1.5, .6), (1.62, .72), (2.35, .6), (3.35, .6), (4.1, .62), (4.6, .55)],
            [(.17, .835), (.6, .885), (1.5, .955), (1.62, 1.0), (2.35, 1.44), (2.8, 1.47), (3.4, 1.445), (4.1, 1.0), (4.62, .99)], dz=dz_top, rf=.4, rb=.24),
        Rw('g2', .18, 4.62, [(.2, .3), (1.5, .32), (2.35, .32), (3.35, .32), (4.6, .3)],
            [(.18, .852), (.6, .905), (1.55, .972), (2.38, 1.465), (2.8, 1.49), (3.4, 1.47), (4.12, 1.005), (4.62, .992)], dz=dz_top, rf=.3, rb=.2),
        Rw('top', .19, 4.62, 0, [(.19, .845), (.6, .895), (1.55, .965), (2.4, 1.47), (2.8, 1.495), (3.4, 1.475), (4.13, 1.01), (4.62, .995)], dz=dz_top, center=True),
    ]

ST = sorted(set([xm(v) for v in [0, .02, .06, .12, .2, .3, .42, .56, .72, .9, 1.1, 1.3, 1.5, 2.1, 2.55, 3.0, 3.45, 3.8, 4.1, 4.25, 4.38, 4.48, 4.56, 4.62, 4.66, 4.69, 4.7]] +
                [X[k] for k in ('cowl', 'sail', 'a_top', 'b0', 'b1', 'roof_end', 'c_glass', 'deck')]))

def spec():
    return dict(L=L, W=W, rows=rows(), st=ST, F=.6, R=.45)

FRONT = 'closed'   # 'grille'：两灯之间是大格栅（轿车 / 警车）；出租车是封闭前脸
RI = {n: i for i, n in enumerate(['bc', 'ub', 'sill', 'rock', 'low', 'lampb', 'cr', 'sh', 'g0', 'g1', 'g1b', 'g2', 'top'])}

def face_mat(i, j, x, lat, z):
    r = RI
    if i <= r['ub']: return 'under'
    if i == r['g0'] and X['cowl'] <= x <= X['c_glass']:
        if x < X['sail'] or X['b0'] <= x <= X['b1']: return 'frame'
        return 'win'
    if i in (r['g1b'], r['g2']) and (X['cowl'] <= x <= X['a_top'] or X['roof_end'] <= x <= X['deck']): return 'win'
    if i >= r['g1'] and X['a_top'] <= x <= X['roof_end']: return 'roof'
    if i == r['g1'] and (X['cowl'] <= x <= X['a_top'] or X['roof_end'] <= x <= X['deck']): return 'roof'
    if i == r['lampb'] and x < xm(.55) and lat > .36: return 'lamp'
    if FRONT == 'grille' and i == r['lampb'] and x < xm(.12) and lat < .42: return 'grille'     # 轿车 / 警车：扁宽上格栅，两侧直接连到大灯
    if i == r['rock'] and x < xm(.2) and lat < .55 and FRONT != 'grille': return 'grille'
    if i == r['rock'] and x < xm(.35) and .6 < lat < .84: return 'black'
    if i == r['cr'] and x > xm(4.28) and lat > .3: return 'tail'
    if i == r['rock'] and x > xm(4.5): return 'black'
    return 'body'

CREASES = [('cr', xm(.6), xm(4.5), 1.0), ('g2', 0, X['cowl'], .75), ('@st', ST.index(X['cowl']), RI['g1'], RI['top'], 1.0), ('@st', ST.index(X['deck']), RI['g1b'], RI['top'], .8)]
WELLS = [(AXF, WR, WR + .04, TRACK / 2 - WW / 2 - .06, 1.3), (AXF + WB, WR, WR + .04, TRACK / 2 - WW / 2 - .06, 1.3)]

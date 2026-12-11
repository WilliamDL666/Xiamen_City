# 建南楼群四栋配楼（生图建模 2026-12-11，厦大精修第 ① 批）
# 依据：维基共享资源实景照片（上弦场对面看南光楼 / 南安楼：三层米黄花岗岩、橙红瓦四坡顶，两头和正中凸出一块、
#   顶上荷兰式曲线山墙带小圆窗，顶层拱窗）+ OSM 占地（560033572 南安、560033574 南光、560033570 成智、152570691 成义）
#   成义楼的占地和另外三栋不一样（斜边 + 东南角一个圆楼），照卫星图 / OSM 原样挤出
# 用法：blender -b -P tools/v2/bld/xmu/b_jnwing.py [-- norender] → assets/xmu/jn_<key>.glb
import os, sys, json, math
sys.path.insert(0, os.path.dirname(__file__))
import jg
from jg import m, wall, windows, band, pilasters, balustrade, roof_hip, roof_gable, dutch_gable, lib
from lib import box, cyl, prism, mat, ccw

FP = json.load(open(os.path.join(os.path.dirname(__file__), 'fp_jn.json'), encoding='utf-8'))
# 三凸楼：hx 半长；body 主楼前后墙 y；ends 两头凸楼内侧 x（左、右）和前后 y；mid 正中凸出的 x 范围和前沿 y（照 OSM 量的）
SPEC = {
    'nanan':    dict(hx=35.7, body=(-8.6, 10.1), ends=(-25.0, 24.0, -13.9, 14.1), mid=(-6.1, 5.6, -14.1)),
    'nanguang': dict(hx=35.6, body=(-9.3, 10.0), ends=(-23.6, 25.6, -13.6, 14.0), mid=(-4.9, 7.3, -14.5)),
    'chengzhi': dict(hx=35.1, body=(-9.5, 10.0), ends=(-20.6, 20.8, -14.2, 15.0), mid=(-7.0, 5.6, -15.4)),
}
FH, PL, NF = 3.8, .6, 3            # 层高、勒脚、层数
EV = PL + FH * NF                  # 主楼檐口 12.0

def setup():
    lib.reset()
    lib.OUT_GLB = os.path.join(lib.ROOT, 'assets', 'xmu'); lib.OUT_IMG = os.path.join(lib.ROOT, 'docs', 'img', 'xmu')
    jg.M.clear()
    for k in ('stone', 'glass', 'tile2', 'brick'): lib.bevel(m(k), 0)
    return mat('jg_soffit', '#8f8676', .9)

def side_windows(a, b, cols, arch=True, frame=True):
    windows(a, b, PL, FH, NF, cols, ww=1.25, wh=2.0, arch_top=arch, sill=.9, frame=frame)
    band(a, b, PL, m('granite2'), h=.35, out=.22); band(a, b, EV - .4, m('stone'), h=.4, out=.3)
    for k in range(1, NF): band(a, b, PL + FH * k - .05, m('brick'), h=.32, out=.12)      # 每层一道红砖腰线

def block(x0, x1, y0, y1, z1, front=True, back=True, left=True, right=True, colw=3.3):
    """一个体块：四面墙 + 窗（哪面露在外面才贴窗）"""
    G = m('granite'); box((x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, z1, G)
    if front: side_windows((x0, y0), (x1, y0), max(1, round((x1 - x0) / colw)))
    if back: side_windows((x1, y1), (x0, y1), max(1, round((x1 - x0) / colw)), arch=False, frame=False)
    if right: side_windows((x1, y0), (x1, y1), max(1, round((y1 - y0) / colw)), arch=False, frame=False)
    if left: side_windows((x0, y1), (x0, y0), max(1, round((y1 - y0) / colw)), arch=False, frame=False)

def three_wing(key):
    SOF = setup(); S = SPEC[key]; hx = S['hx']; yf, yb = S['body']; el, er, ef, eb = S['ends']; c0, c1, cf = S['mid']
    G, ST, TI, TI2 = m('granite'), m('stone'), m('tile'), m('tile2')
    # 主楼（两头凸楼之间）
    block(el, er, yf, yb, EV, left=False, right=False)
    roof_hip((el + er) / 2, (yf + yb) / 2, er - el, yb - yf, EV, 4.6, TI, TI2, ov=.8, soffit=SOF)
    # 两头凸楼：高一点（四层的山墙），前后两头各一片曲线山墙，两坡顶正脊前后向
    EZ = EV + .8
    for x0, x1 in ((-hx, el), (er, hx)):
        block(x0, x1, ef, eb, EZ)
        roof_gable((x0 + x1) / 2, (ef + eb) / 2, x1 - x0, eb - ef - 1.2, EZ, 4.2, TI, G, TI2, ov=.6, axis='y', soffit=SOF)
        w = x1 - x0
        dutch_gable((x0 + x1) / 2, ef - .15, w * .96, EZ - .3, 5.2, G, ST, rz=0)
        dutch_gable((x0 + x1) / 2, eb + .15, w * .96, EZ - .3, 5.2, G, ST, rz=math.pi)
        band((x0, ef), (x1, ef), EZ - .4, ST, h=.4, out=.3)
    # 正中凸出：门廊 + 山墙
    block(c0, c1, cf, yf + .3, EV, back=False)
    roof_gable((c0 + c1) / 2, (cf + yf) / 2 + .6, c1 - c0, yf - cf - .6, EV, 4.0, TI, G, TI2, ov=.5, axis='y', soffit=SOF)
    dutch_gable((c0 + c1) / 2, cf - .15, (c1 - c0) * .95, EV - .3, 4.6, G, ST)
    # 正门：两根柱子 + 门洞（深色木门）
    cx = (c0 + c1) / 2
    box(cx, cf - .05, PL, 3.0, .12, 3.6, m('wood'))
    for sx in (-1, 1): jg.column(cx + sx * 2.3, cf - .9, PL, 4.2, r=.32)
    box(cx, cf - .9, PL + 4.2, 5.6, 1.9, .4, ST)
    balustrade((cx - 2.8, cf - 1.75), (cx + 2.8, cf - 1.75), PL + 4.6, h=.9)
    for i in range(3): box(cx, cf - 2.0 - i * .45, 0, 5.0, .45, PL * (3 - i) / 3, m('granite2'))
    n = jg.finish('jn_' + key)
    json.dump({'c': FP[key]['c'], 'face': FP[key]['face']}, open(os.path.join(lib.OUT_GLB, 'jn_' + key + '.json'), 'w'), indent=1)
    return n

def chengyi():
    SOF = setup(); G, ST, TI, TI2 = m('granite'), m('stone'), m('tile'), m('tile2')
    poly = ccw(FP['chengyi']['poly'])
    prism(poly, 0, EV, G)
    n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]; L = math.dist(a, b)
        if L > 3.5: side_windows(tuple(a), tuple(b), max(1, round(L / 3.4)), arch=L > 12, frame=a[1] < 0 or b[1] < 0)
    # 主体（矩形部分）四坡顶，斜边那块平顶 + 栏杆，东南角圆楼尖顶
    roof_hip(-3.5, 9.6, 43.6, 21.6, EV, 4.6, TI, TI2, ov=.8, soffit=SOF)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        if a[1] < -1 and b[1] < -1: balustrade(tuple(a), tuple(b), EV, h=.9)
    cyl(19.6, -13.2, EV, 6.3, .5, ST, seg=16)
    cyl(19.6, -13.2, EV + .5, 6.6, 4.8, TI, seg=16, r2=.3)
    nn = jg.finish('jn_chengyi')
    json.dump({'c': FP['chengyi']['c'], 'face': FP['chengyi']['face']}, open(os.path.join(lib.OUT_GLB, 'jn_chengyi.json'), 'w'), indent=1)
    return nn

if __name__ == '__main__':
    keys = [a for a in lib.ARGS if a in SPEC or a == 'chengyi'] or list(SPEC) + ['chengyi']
    for k in keys: print('TRIS', k, chengyi() if k == 'chengyi' else three_wing(k), flush=True)

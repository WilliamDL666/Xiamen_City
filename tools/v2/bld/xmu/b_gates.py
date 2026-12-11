# 厦大校门（生图建模 2026-12-11，厦大精修第 ④ 批）
# 群贤校门：OSM gatehouse 1362798450（长 26 米、深 4.5 米，斜着沿演武路），嘉庚风格三开间门楼：花岗岩门墩、中间车行大门洞、
#   两边人行小门洞，正中一座红瓦歇山，两边四坡顶；门额「厦门大学」牌匾在游戏里画（xmu_gates.js）
# 白城校门：校区东南角（OSM 校区边界和两条进校小路交点之间，卫星图上是一片停车广场的南沿），朝南对着演武路、白城沙滩；
#   两根花岗岩大门柱 + 两翼矮墙 + 门卫亭，墙上牌匾也在游戏里画
# 用法：blender -b -P tools/v2/bld/xmu/b_gates.py [-- norender]
import os, sys, json, math
sys.path.insert(0, os.path.dirname(__file__))
import jg
from jg import m, windows, band, pilasters, balustrade, roof_xieshan, roof_hip, lib
from lib import box, mat
from b_furong import frame

PL = .4
COLL, SIGN = [], []

def setup():
    lib.reset()
    lib.OUT_GLB = os.path.join(lib.ROOT, 'assets', 'xmu'); lib.OUT_IMG = os.path.join(lib.ROOT, 'docs', 'img', 'xmu')
    jg.M.clear(); COLL.clear(); SIGN.clear()
    for k in ('stone', 'glass', 'tile2', 'brick'): lib.bevel(m(k), 0)
    return mat('jg_soffit', '#8f8676', .9)

def arch_face(x0, x1, y, z0, h, mt):
    """门洞上方贴一圈白石拱券（正反两面），x0～x1 是门洞宽，h 是起拱高度"""
    hw = (x1 - x0) / 2; cx = (x0 + x1) / 2
    for sy, nrm in ((-1, (0, -1, 0)), (1, (0, 1, 0))):
        for k in range(8):
            t0, t1 = math.pi * k / 8, math.pi * (k + 1) / 8; r = hw + .2
            jg._strip(mt, (cx + math.cos(t0) * r, y + sy * .03, z0 + h + math.sin(t0) * r), (cx + math.cos(t1) * r, y + sy * .03, z0 + h + math.sin(t1) * r), .38, nrm)

def qunxian_gate(SOF):
    G, G2, ST, BR, TI, TI2 = m('granite'), m('granite2'), m('stone'), m('brick'), m('tile'), m('tile2')
    D = 4.6; Y = D / 2
    box(0, 0, 0, 27, D + 2, PL, G2)
    # 门墩：x 方向从左到右：边墩、人行门洞（2.6）、中墩、车行门洞（8）、中墩、人行门洞、边墩
    piers = [(-13, -9.2), (-6.6, -4.0), (4.0, 6.6), (9.2, 13)]
    for x0, x1 in piers:
        box((x0 + x1) / 2, 0, PL, x1 - x0, D, 7.2, G)
        COLL.append([[x0, -Y], [x1, -Y], [x1, Y], [x0, Y]])
        for sy in (-1, 1): band((x0, sy * Y) if sy < 0 else (x1, Y), (x1, -Y) if sy < 0 else (x0, Y), PL + 1.2, BR, h=.35, out=.1)
    # 门洞上方的门楣墙（人行门洞上 3.6 起，车行门洞上 5.2 起），半圆拱
    for (x0, x1, zs) in ((-9.2, -6.6, 3.0), (6.6, 9.2, 3.0), (-4.0, 4.0, 4.0)):
        hw = (x1 - x0) / 2; cx = (x0 + x1) / 2; zt = PL + 7.2
        box(cx, 0, PL + zs + hw, x1 - x0, D, zt - (PL + zs + hw), G)
        # 拱肩：用几块台阶状的小块把半圆外面填上
        for k in range(4):
            t = (k + .5) / 4; xo = hw * math.cos(math.asin(t)) if t < 1 else 0
            zk = PL + zs + hw * t
            for sx in (-1, 1): box(cx + sx * (xo + (hw - xo) / 2), 0, zk - hw / 8, max(.05, hw - xo), D, hw / 4 + .02, G)
        arch_face(x0, x1, -Y, PL, zs, ST)
        arch_face(x0, x1, Y, PL, zs, ST)
    # 檐口、女儿墙、红砖壁柱
    box(0, 0, PL + 7.2, 27, D + .6, .35, ST)
    for x in (-13, -9.2, -6.6, -4.0, 4.0, 6.6, 9.2, 13):
        for sy in (-1, 1): box(x, sy * (Y + .08), PL + .1, .7, .16, 7.1, BR)
    # 正中门楼（高一截）+ 红瓦歇山，两边四坡顶
    box(0, 0, PL + 7.55, 10.0, D + .2, 2.8, G)
    SIGN.append({'x': 0, 'y': -(Y + .12), 'z': PL + 8.95, 'w': 7.0, 'h': 1.7})            # 门额牌匾（正面）
    SIGN.append({'x': 0, 'y': (Y + .12), 'z': PL + 8.95, 'w': 7.0, 'h': 1.7, 'back': 1})   # 背面
    roof_xieshan(0, 0, 10.6, D + 1.2, PL + 10.35, 4.2, TI, TI2, BR, ov=1.1, lift=.8, axis='x', soffit=SOF)
    for sx in (-1, 1): roof_hip(sx * 8.8, 0, 8.6, D + 1.0, PL + 7.55, 1.8, TI, TI2, ov=.8, soffit=SOF)
    # 门洞里的铁栅门（推开靠在墩子边）
    for sx in (-1, 1): box(sx * 3.85, -Y + 1.4, PL, .08, 2.6, 2.2, m('void'))
    return {'gate': [0, -(Y + 3)]}

def baicheng_gate(SOF):
    G, G2, ST, BR, TI, TI2 = m('granite'), m('granite2'), m('stone'), m('brick'), m('tile'), m('tile2')
    box(0, 0, 0, 34, 6, PL, G2)
    for sx in (-1, 1):
        x = sx * 6.0
        box(x, 0, PL, 2.4, 2.4, 6.4, G); box(x, 0, PL + 6.4, 2.9, 2.9, .4, ST); box(x, 0, PL + 6.8, 2.2, 2.2, .8, G)   # 大门柱
        roof_hip(x, 0, 2.6, 2.6, PL + 7.6, 1.0, TI, TI2, ov=.3)
        jg.column(x, 0, PL + 8.6, .5, r=.12, seg=8); box(x, 0, PL + 9.1, .5, .5, .5, mat('jg_lamp', '#fff4d6', .3))       # 柱顶灯
        for sy in (-1, 1): band((x - 1.2, sy * 1.2) if sy < 0 else (x + 1.2, 1.2), (x + 1.2, -1.2) if sy < 0 else (x - 1.2, 1.2), PL + 1.0, BR, h=.3, out=.08)
        COLL.append([[x - 1.2, -1.2], [x + 1.2, -1.2], [x + 1.2, 1.2], [x - 1.2, 1.2]])
        # 两翼矮墙（花岗岩墙身 + 红砖压顶），外头接一段铁栏杆
        x0, x1 = sx * 7.2, sx * 16.5
        box((x0 + x1) / 2, 0, PL, abs(x1 - x0), .8, 2.4, G); box((x0 + x1) / 2, 0, PL + 2.4, abs(x1 - x0) + .2, 1.0, .3, BR)
        COLL.append([[min(x0, x1), -.4], [max(x0, x1), -.4], [max(x0, x1), .4], [min(x0, x1), .4]])
    SIGN.append({'x': -11.8, 'y': -.42, 'z': PL + 1.5, 'w': 6.4, 'h': 1.3})     # 西翼墙上「厦门大学」
    # 门卫亭（东边墙后面）
    box(11.5, 3.0, PL, 3.2, 2.6, 2.8, mat('jg_white', '#ece8df', .6)); roof_hip(11.5, 3.0, 3.2, 2.6, PL + 2.8, 1.0, TI, TI2, ov=.4)
    windows((10.0, 1.7), (13.0, 1.7), PL, 2.8, 1, 2, ww=1.0, wh=1.2, sill=.9, frame=False)
    COLL.append([[9.9, 1.7], [13.1, 1.7], [13.1, 4.3], [9.9, 4.3]])
    # 车道中间的伸缩门轨道
    box(0, -.2, PL, 9.6, .25, .06, m('void'))
    return {'gate': [0, -4.0]}

GATES = {
    'gate_qunxian': ([[-143.4, 343.2], [-154.8, 366.4], [-150.9, 368.2], [-138.8, 345.1]], (-300.0, 330.0), qunxian_gate),
    'gate_baicheng': (None, None, baicheng_gate),
}
for key, (pts, ref, fn) in GATES.items():
    SOF = setup()
    if pts: c, L, D, face = frame(pts, ref)
    else: c, face = (776.0, 808.0), 0.0                     # 白城校门：朝南（face 0 = 正面朝 +z）
    info = fn(SOF)
    n = jg.finish(key)
    json.dump({'c': [round(c[0], 2), round(c[1], 2)], 'face': round(face, 4), 'coll': [[[round(x, 2), round(-y, 2)] for x, y in q] for q in COLL],
               'sign': [{**s, 'lx': s['x'], 'lz': -s['y']} for s in SIGN], 'gate': [info['gate'][0], -info['gate'][1]]},
              open(os.path.join(lib.OUT_GLB, key + '.json'), 'w'), indent=1)
    print('TRIS', key, n, 'c', [round(v, 1) for v in c], 'face', round(face, 3), flush=True)

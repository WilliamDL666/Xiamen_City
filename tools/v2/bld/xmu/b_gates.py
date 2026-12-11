# 厦大校门（生图建模 2026-12-11，厦大精修第 ④ 批）
# 群贤校门：OSM gatehouse 1362798450（长 26 米、深 4.5 米，斜着沿演武路），嘉庚风格三开间门楼：花岗岩门墩、中间车行大门洞、
#   两边人行小门洞，正中一座红瓦歇山，两边四坡顶；门额「厦门大学」牌匾在游戏里画（xmu_gates.js）
# 白城校门（v753 重做）：游戏路网里从环岛南路往北、钻到演武路高架底下的进校小路（street r735/736）尽头 (731, 806)，朝南对着高架和白城沙滩；
#   16 米高的歇山门楼 + 两翼耳房，门额「厦门大学」在游戏里画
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
    """白城校门 v753：一座醒目的门楼——中间高 16 米的歇山门楼（车行大拱 + 两边人行小拱），门额「厦门大学」在 8.5～10.7 米高，
    正好从南边地面的环岛南路透过两层高架底下看得到、在演武路高架上开车也是平视；两翼矮一截的四坡顶耳房。
    正面朝南（Blender −y = 游戏 +lz），整座往南最多伸 4.9 米（飞檐），离高架北沿 5 米以上"""
    G, G2, ST, BR, TI, TI2 = m('granite'), m('granite2'), m('stone'), m('brick'), m('tile'), m('tile2')
    D = 7.0; Y = D / 2; TW = 7.5; WT = 11.2                     # 门楼进深、半宽、墙顶高
    box(0, 0, 0, 30, D + 3, PL, G2)
    # 门墩：外墩、人行门洞（2.4）、中墩、车行门洞（6）、中墩、人行门洞、外墩
    piers = [(-TW, -6.5), (-4.1, -3.0), (3.0, 4.1), (6.5, TW)]
    for x0, x1 in piers:
        box((x0 + x1) / 2, 0, PL, x1 - x0, D, WT, G)
        COLL.append([[x0, -Y], [x1, -Y], [x1, Y], [x0, Y]])
    for (x0, x1, zs) in ((-6.5, -4.1, 2.6), (4.1, 6.5, 2.6), (-3.0, 3.0, 4.4)):
        hw = (x1 - x0) / 2; cx = (x0 + x1) / 2
        box(cx, 0, PL + zs + hw, x1 - x0, D, WT - (zs + hw), G)
        for k in range(4):
            t = (k + .5) / 4; xo = hw * math.cos(math.asin(t))
            zk = PL + zs + hw * t
            for sx in (-1, 1): box(cx + sx * (xo + (hw - xo) / 2), 0, zk - hw / 8, max(.05, hw - xo), D, hw / 4 + .02, G)
        arch_face(x0, x1, -Y, PL, zs, ST); arch_face(x0, x1, Y, PL, zs, ST)
    # 勒脚、红砖壁柱、腰线
    for sy in (-1, 1):
        band((-TW, sy * Y) if sy < 0 else (TW, Y), (TW, -Y) if sy < 0 else (-TW, Y), PL + 1.1, ST, h=.3, out=.08)
        for x in (-TW, -6.5, -4.1, -3.0, 3.0, 4.1, 6.5, TW):
            box(x + (.3 if x == -TW else -.3 if x == TW else 0), sy * (Y + .08), PL + 1.4, .6, .16, 6.6, BR)
        band((-TW, sy * Y) if sy < 0 else (TW, Y), (TW, -Y) if sy < 0 else (-TW, Y), PL + 8.0, ST, h=.35, out=.15)
    # 门额：白石框 + 牌匾（游戏里画字），正反两面
    for sy in (-1, 1): box(0, sy * (Y + .06), PL + 8.4, 12.2, .12, 2.5, ST)
    SIGN.append({'x': 0, 'y': -(Y + .14), 'z': PL + 9.65, 'w': 11.0, 'h': 2.1})
    SIGN.append({'x': 0, 'y': (Y + .14), 'z': PL + 9.65, 'w': 11.0, 'h': 2.1, 'back': 1})
    box(0, 0, PL + WT, 2 * TW + .6, D + .6, .4, ST)                                       # 檐口
    roof_xieshan(0, 0, 2 * TW + 1.0, D + .4, PL + WT + .4, 4.4, TI, TI2, BR, ov=1.1, lift=.9, axis='x', soffit=SOF)
    # 两翼耳房：四坡顶，正面一个拱窗
    for sx in (-1, 1):
        x0, x1 = sx * TW, sx * 14.0; cx = (x0 + x1) / 2; w = abs(x1 - x0)
        box(cx, 0, PL, w, 5.0, 6.2, G)
        for sy in (-1, 1):
            band((min(x0, x1), sy * 2.5) if sy < 0 else (max(x0, x1), 2.5), (max(x0, x1), -2.5) if sy < 0 else (min(x0, x1), 2.5), PL + 1.1, ST, h=.3, out=.08)
            box(x1 - sx * .3, sy * 2.58, PL + 1.4, .6, .16, 4.6, BR)
        windows((cx - 1.2, -2.5), (cx + 1.2, -2.5), PL, 6.2, 1, 1, ww=1.6, wh=2.6, arch_top=True, arch_floors=(0,), sill=1.6, frame=False)
        box(cx, 0, PL + 6.2, w + .4, 5.6, .3, ST)
        roof_hip(cx, 0, w + .2, 5.4, PL + 6.5, 2.0, TI, TI2, ov=.7, soffit=SOF)
        COLL.append([[min(x0, x1), -2.5], [max(x0, x1), -2.5], [max(x0, x1), 2.5], [min(x0, x1), 2.5]])
        # 门前一对灯柱
        lx = sx * 9.5; box(lx, -6.0, PL, .9, .9, 1.2, G); jg.column(lx, -6.0, PL + 1.2, 3.4, r=.16, seg=8)
        box(lx, -6.0, PL + 4.6, .7, .7, .7, mat('jg_lamp', '#fff4d6', .3))
        COLL.append([[lx - .45, -6.45], [lx + .45, -6.45], [lx + .45, -5.55], [lx - .45, -5.55]])
    box(0, -.2, PL, 5.6, .25, .06, m('void'))                                           # 伸缩门轨道
    return {'gate': [0, -(Y + 4)]}

GATES = {
    'gate_qunxian': ([[-143.4, 343.2], [-154.8, 366.4], [-150.9, 368.2], [-138.8, 345.1]], (-300.0, 330.0), qunxian_gate),
    'gate_baicheng': (None, None, baicheng_gate),
}
ONLY = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for key, (pts, ref, fn) in GATES.items():
    if ONLY and key not in ONLY and 'norender' not in ONLY: continue
    SOF = setup()
    if pts: c, L, D, face = frame(pts, ref)
    else: c, face = (731.0, 806.0), 0.0                     # 白城校门：进校小路（环岛南路往北钻到高架下）的尽头，朝南（face 0 = 正面朝 +z）
    info = fn(SOF)
    n = jg.finish(key)
    json.dump({'c': [round(c[0], 2), round(c[1], 2)], 'face': round(face, 4), 'coll': [[[round(x, 2), round(-y, 2)] for x, y in q] for q in COLL],
               'sign': [{**s, 'lx': s['x'], 'lz': -s['y']} for s in SIGN], 'gate': [info['gate'][0], -info['gate'][1]]},
              open(os.path.join(lib.OUT_GLB, key + '.json'), 'w'), indent=1)
    print('TRIS', key, n, 'c', [round(v, 1) for v in c], 'face', round(face, 3), flush=True)

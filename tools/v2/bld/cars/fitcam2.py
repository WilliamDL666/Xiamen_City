# 用法：python fitcam2.py  —— 各车的轮子量点写在 DATA 里，结果写进 cams.json
import math, json, numpy as np, camfit
from camfit import fit
def run(key, view, L, AXF, WB, R, rimr, lat, pts, roof=None, W=1536, H=1024, azr=None, az0=None, el=None, f=None):
    yf = -L / 2 + AXF; yr = yf + WB; Y = {'f': yf, 'r': yr}
    P = []
    for wh, hub, bot, top, btm in pts:
        y = Y[wh]
        P += [((lat, y, R), hub), ((lat * .97, y, 0), bot), ((lat, y, R + rimr), top), ((lat, y, R - rimr), btm)]
    if roof: P += [roof] * 2
    camfit.AZR = [math.radians(a) for a in azr]
    best = None
    for f0 in ((f,) if f else (60, 90, 120)):
        for el0 in ((el,) if el else (10, 18, 26)):
            p, r = fit(P, W, H, [math.radians(az0), math.radians(el0), f0 / 50 * 9, 0, 0, .6, f0], fixed=(6,) + ((1,) if el else ()))
            e = np.sqrt((r ** 2).mean())
            if best is None or e < best[0]: best = (e, p)
    e, p = best
    print(key, view, 'az %.1f el %.1f d %.2f f %.0f rms %.1f' % (math.degrees(p[0]) % 360, math.degrees(p[1]), p[2], p[6], e))
    c = json.load(open('cams.json')); c[f'{key}_{view}'] = dict(p=[float(v) for v in p], W=W, H=H); json.dump(c, open('cams.json', 'w'), indent=1)
import sys
if 'mint' in sys.argv:
    L, AXF, WB, R, rr = 3.4, .6, 2.3, .25, .16
    run('car_mint', '前', L, AXF, WB, R, rr, .72, [('f', (800, 853), (787, 993), (800, 766), (800, 940)), ('r', (1283, 753), (1280, 860), (1283, 683), (1283, 823))],
        roof=None, azr=(270, 350), az0=310, el=18, f=90)
    run('car_mint', '后', L, AXF, WB, R, rr, -.72, [('r', (853, 836), (840, 983), (853, 749), (853, 923)), ('f', (1313, 669), (1300, 803), (1313, 596), (1313, 742))],
        roof=None, azr=(90, 180), az0=125, el=18, f=90)
if 'van' in sys.argv:
    L, AXF, WB, R, rr = 4.62, .66, 2.86, .25, .165
    for el in (None,):
        run('car_van', '前', L, AXF, WB, R, rr, .83, [('f', (629, 873), (627, 989), (629, 797), (629, 949)), ('r', (1283, 773), (1273, 880), (1283, 709), (1283, 837))],
            roof=None, azr=(270, 350), az0=310, el=10, f=90)
        run('car_van', '后', L, AXF, WB, R, rr, -.83, [('r', (707, 863), (700, 989), (707, 790), (707, 936)), ('f', (1327, 696), (1320, 796), (1327, 636), (1327, 756))],
            roof=None, azr=(90, 180), az0=125, el=10, f=90)
if 'convert' in sys.argv:
    L, AXF, WB, R, rr = 4.0, .9, 2.21, .415, .31
    run('car_convert', '前', L, AXF, WB, R, rr, .9, [('f', (787, 813), (787, 953), (787, 713), (787, 913)), ('r', (1367, 620), (1353, 767), (1367, 527), (1367, 713))], azr=(270, 350), az0=310)
    run('car_convert', '后', L, AXF, WB, R, rr, -.9, [('r', (840, 789), (827, 936), (840, 676), (840, 902)), ('f', (1340, 536), (1327, 676), (1340, 436), (1340, 636))], azr=(90, 180), az0=125)

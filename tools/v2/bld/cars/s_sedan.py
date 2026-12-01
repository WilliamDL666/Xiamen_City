# 三厢轿车公共车身（出租车 / 家用轿车 / 警车共用）：紧凑型纯电三厢（类似比亚迪秦 EV 的比例），车长 4.7 米
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carlib as C
import lib
from lib import box, cyl, sph, bar, mat
from mathutils import Vector

L = 4.7
def spec(col, split=None, wheel=None):
    return dict(
        L=L, W=1.8, H=1.49, wb=2.72, wr=.33, ww=.21, track=1.54, plan=7.0, sec=3.0, e_top=7.0, zc_k=.62, ax_f=.95,
        bot=[(0, .3), (.3, .2), (L - .3, .2), (L, .34)],
        top=[(0, .68), (.05, .73), (.3, .8), (.9, .85), (1.6, .91), (3.0, .97), (3.95, 1.0), (L - .2, 1.0), (L - .05, .93), (L, .76)],
        cab=dict(ws=1.62, rf=2.38, rr=3.2, rw=3.98, roof=1.49, tumble=.78, b=2.78, bw=.06, c=3.5, frame=.05, rc=.11, rr_round=.16),
        col=col, split=split, wheel=wheel or dict(style='multi', spokes=5, rim=.64),
        inner=dict(seat_x=2.5, hip=.5, floor=.28, rear_x=3.38, lat=.38, dash_x=1.75, steer_r=.18, rear_end=3.95),
    )

def details(car, M, sign=False, police=False):
    Y = car.Y
    # 前大灯：细长斜灯（外圈深色灯罩 + 发光灯带 + 三颗透镜）
    car.end_box(.56, .6, .3, .09, M['frame'], True, out=.012)
    car.end_box(.57, .625, .26, .025, M['head'], True, out=.02)
    for k in range(3): car.end_box(.47 + k * .07, .585, .05, .04, M['lens'], True, out=.022)
    # 前格栅：宽梯形深灰 + 横格；两侧雾灯凹槽；前保险杠下唇
    car.end_box(0, .44, 1.0, .2, M['grille'], True, out=.01)
    for k in range(4): car.end_box(0, .37 + k * .045, .92, .012, M['black'], True, out=.02)
    car.end_box(.66, .4, .18, .1, M['black'], True, out=.008)
    car.end_box(0, .55, .5, .03, M['trim'], True, out=.012)
    # 尾灯：车尾两角横条红灯 + 中间一条连接的红灯带；后保险杠下面一条深色
    car.end_box(.56, .9, .28, .1, M['tail'], False, out=.014)
    car.end_box(0, .9, .9, .03, M['tail'], False, out=.01)
    car.end_box(0, .38, 1.3, .1, M['black'], False, out=.008)
    car.end_box(0, .64, .42, .14, M['frame'], False, out=.004)     # 车牌位（不写字）
    # 尾箱缝
    x = car.end_x(.95, False, 0)
    box(0, Y(x) + .004, .98, 1.3, .012, .012, M['black'])
    # 门缝、门把手
    for xx in (1.66, 2.76, 3.78): car.seam(xx, .3, .99, M['black'])
    for xx in (2.5, 3.5): car.side_box(xx, .88, .16, .035, M['trim'], out=.012, th=.025)
    # 雨刮
    for lat in (-.1, .45): bar((lat - .02, Y(car.cab['ws'] + .06), car.zt(car.cab['ws']) + .02), (lat - .55, Y(car.cab['ws'] + .2), car.zt(car.cab['ws']) + .1), .03, .015, M['black'])
    # 外后视镜：壳 + 镜面
    for sd in (1, -1):
        x = car.cab['ws'] + .22; z = car.zt(x) + .1; w = car.surf_y(x, car.zt(x) - .02)
        bar((sd * (w - .02), Y(x), z - .08), (sd * (w + .1), Y(x + .02), z - .02), .03, .025, M['frame'])
        box(sd * (w + .15), Y(x + .03), z - .04, .2, .1, .12, M['body2'] if car.sp.get('split') else M['body'])
        box(sd * (w + .15), Y(x + .03) + .052, z - .03, .17, .01, .09, M['glass'])
    if sign:   # 出租车顶灯盒（空白不写字，夜里亮）
        xs = (car.cab['rf'] + car.cab['rr']) / 2; z = car.cab['roof'] + .028
        for dy in (-.2, .2): box(0, Y(xs + dy), z, .44, .05, .05, M['frame'])
        box(0, Y(xs), z + .05, .76, .3, .2, M['sign'])
    if police:  # 车顶红蓝警灯排
        xs = car.cab['rf'] + .28; z = car.cab['roof'] + .028
        box(0, Y(xs), z, 1.12, .3, .05, M['frame'])
        box(.3, Y(xs), z + .05, .5, .26, .1, M['siren_r']); box(-.3, Y(xs), z + .05, .5, .26, .1, M['siren_b'])
        box(0, Y(xs), z + .05, .1, .26, .1, M['frame'])

def inner_extra(car, M, info, taxi=False, police=False):
    lat, sy, sz = info['steer']
    dz = car.zt(car.cab['ws']) + .02
    if taxi:   # 计价器：仪表台中间偏右一个小盒子，红色数字（发光）
        box(-.12, car.Y(car.inner_dash_x + .14), dz - .02, .2, .09, .07, M['dash']); box(-.12, car.Y(car.inner_dash_x + .14) + .046, dz, .16, .005, .035, M['tail'])
    if police: # 对讲机 + 警灯控制面板（中控台上）
        box(0, car.Y(car.inner_dash_x + .55), .62, .2, .14, .06, M['dash']); 
        for k in range(4): box(-.06 + k * .04, car.Y(car.inner_dash_x + .55) + .02, .68, .025, .025, .012, (M['siren_r'], M['siren_b'], M['gauge'], M['gauge'])[k])
        box(-.22, car.Y(car.inner_dash_x + .4), .66, .08, .05, .12, M['black'])

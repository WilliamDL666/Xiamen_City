# 红色跑车：两门低趴，长车头短车尾，宽体轮拱，亮红车身 + 黑车顶，大尺寸低扁平轮胎和多辐轮毂；车长 4.4 米
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carlib as C
from lib import box, cyl, bar
L = 4.4
sp = dict(
    L=L, W=1.95, H=1.24, wb=2.58, wr=.34, ww=.27, track=1.64, plan=6.0, sec=2.8, e_top=5.0, zc_k=.55, ax_f=.86, arch_gap=.03, rim=.7,
    bot=[(0, .26), (.3, .14), (L - .3, .14), (L, .3)],
    top=[(0, .52), (.06, .6), (.4, .68), (1.5, .76), (1.95, .8), (3.4, .86), (L - .25, .88), (L - .05, .82), (L, .62)],
    cab=dict(ws=1.9, rf=2.5, rr=3.0, rw=3.85, roof=1.26, tumble=.8, c=3.25, frame=.05, rc=.12, rr_round=.18, shoulder=.9),
    col=dict(body='#e8382f', roof='#1f2124', frame='#26282b', rim='#2a2c30', hub='#34373b', seat='#2a2c30', seat2='#2a2c30', dash='#26282c', itrim='#3a3d42', ihead='#c8382f', headliner='#3a3c40', trim='#3a3d42'),
    wheel=dict(style='multi', spokes=7, rim=.72),
    inner=dict(seat_x=2.6, hip=.36, floor=.2, rear=False, lat=.4, dash_x=2.05, steer_r=.17, rear_end=3.3, doors=[(2.1, 3.25)]),
)
def details(car, M):
    Y = car.Y
    car.end_box(.62, .56, .32, .06, M['frame'], True, out=.012); car.end_box(.63, .575, .28, .02, M['head'], True, out=.02)   # 细长大灯
    car.end_box(0, .34, 1.0, .16, M['grille'], True, out=.012)                       # 宽进气口
    for k in range(3): car.end_box(0, .29 + k * .05, .92, .012, M['black'], True, out=.02)
    for sd in (1, -1): car.end_box(sd * .72, .32, .18, .14, M['black'], True, out=.01)
    car.end_box(0, .2, 1.5, .05, M['black'], True, out=.02)                           # 前铲
    car.end_box(.6, .74, .36, .06, M['tail'], False, out=.014)                        # 横条尾灯
    car.end_box(0, .3, 1.2, .14, M['black'], False, out=.012)                         # 扩散器
    for sd in (1, -1): cyl(sd * .5, Y(car.end_x(.3, False, .5)) - .05, .3, .05, .1, M['trim'], 16, axis='Y')   # 排气
    x = car.end_x(.86, False, 0); box(0, Y(x) - .02, .88, 1.5, .1, .03, M['frame'])   # 鸭尾小扰流
    car.seam(1.98, .2, .84, M['black']); car.seam(3.2, .2, .86, M['black'])
    car.side_box(3.0, .76, .14, .03, M['frame'], out=.012, th=.025)
    car.side_band(car.ax_f + car.ra, car.ax_r - car.ra, .15, .22, M['black'], step=.08, out=.012)   # 侧裙
    for sd in (1, -1):
        x = car.cab['ws'] + .2; z = car.belt_z(x) + .1; w = car.surf_y(x, car.belt_z(x))
        bar((sd * (w - .02), Y(x), z - .07), (sd * (w + .08), Y(x + .02), z - .02), .03, .025, M['frame'])
        box(sd * (w + .14), Y(x + .03), z - .05, .2, .1, .1, M['body'])
    for lat in (-.1, .45): bar((lat - .02, Y(car.cab['ws'] + .06), car.belt_z(car.cab['ws']) + .04), (lat - .5, Y(car.cab['ws'] + .2), car.belt_z(car.cab['ws']) + .12), .03, .015, M['black'])
C.build_car('car_sport', sp, details)

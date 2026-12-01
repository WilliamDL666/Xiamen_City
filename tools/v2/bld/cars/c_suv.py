# 越野 SUV：紧凑型城市 SUV，车身方正、轮拱黑塑料护板、车顶行李架，森林绿，大尺寸多辐轮毂；车长 4.5 米
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carlib as C
from lib import box, cyl, bar
L = 4.5
sp = dict(
    L=L, W=1.86, H=1.7, wb=2.68, wr=.36, ww=.23, track=1.58, plan=7.5, sec=3.4, e_top=8.0, zc_k=.6, ax_f=.88, arch_gap=.06,
    bot=[(0, .4), (.3, .25), (L - .3, .25), (L, .42)],
    top=[(0, .8), (.05, .88), (.3, .94), (1.4, 1.02), (3.5, 1.07), (L - .08, 1.08), (L - .01, 1.0), (L, .92)],
    cab=dict(ws=1.42, rf=2.05, rr=4.12, rw=4.42, roof=1.66, tumble=.86, b=2.72, bw=.07, pillars=[3.68], frame=.06, rc=.1, rr_round=.1, c_off=.16, shoulder=.92),
    col=dict(body='#3f7a46', roof='#3f7a46', frame='#2d3033', rim='#9aa0a6', hub='#8a9096', seat='#4a4d52', seat2='#4a4d52', dash='#2f3236', itrim='#5a5e64', ihead='#3d4045', headliner='#c8c4bc'),
    lip='cladding', lip_w=.09, wheel=dict(style='multi', spokes=6, rim=.62),
    inner=dict(seat_x=2.42, hip=.68, floor=.42, rear_x=3.32, lat=.4, dash_x=1.56, steer_r=.19, rear_end=4.3),
)
def details(car, M):
    Y = car.Y
    car.end_box(0, .62, 1.1, .26, M['grille'], True, out=.012)                       # 大格栅
    for k in range(4): car.end_box(0, .52 + k * .06, 1.0, .015, M['black'], True, out=.02)
    car.end_box(.62, .76, .3, .08, M['frame'], True, out=.012); car.end_box(.63, .78, .26, .025, M['head'], True, out=.02)   # 细长大灯
    car.end_box(0, .34, 1.4, .16, M['cladding'], True, out=.012)                      # 黑塑料下护板 + 银色护板
    car.end_box(0, .3, .7, .06, M['trim'], True, out=.02)
    car.end_box(.6, .42, .14, .08, M['head'], True, out=.016)                         # 雾灯
    car.end_box(.62, .9, .22, .14, M['tail'], False, out=.014)                        # 尾灯
    car.end_box(0, .36, 1.4, .16, M['cladding'], False, out=.012); car.end_box(0, .33, .6, .05, M['trim'], False, out=.02)
    car.end_box(0, .7, .42, .14, M['frame'], False, out=.004)
    car.side_band(car.ax_f + car.ra, car.ax_r - car.ra, .26, .38, M['cladding'], step=.08, out=.012)   # 侧裙黑护板
    for xx in (1.5, 2.74, 3.7): car.seam(xx, .4, 1.06, M['black'])
    for xx in (2.55, 3.5): car.side_box(xx, .98, .16, .035, M['trim'], out=.012, th=.025)
    # 车顶行李架：两根纵梁 + 前后支脚
    rz = car.cab['roof'] + .03
    for sd in (1, -1):
        lat = car.surf_y(3, car.belt_z(3)) * .86 * .78
        bar((sd * lat, Y(2.2), rz + .07), (sd * lat, Y(4.0), rz + .07), .04, .035, M['trim'])
        for xx in (2.25, 3.95): box(sd * lat, Y(xx), rz - .01, .05, .08, .08, M['black'])
    for sd in (1, -1):   # 后视镜
        x = car.cab['ws'] + .22; z = car.belt_z(x) + .12; w = car.surf_y(x, car.belt_z(x))
        bar((sd * (w - .02), Y(x), z - .08), (sd * (w + .1), Y(x + .02), z - .02), .03, .025, M['frame'])
        box(sd * (w + .16), Y(x + .03), z - .05, .22, .1, .14, M['body'])
    for lat in (-.1, .48): bar((lat - .02, Y(car.cab['ws'] + .06), car.belt_z(car.cab['ws']) + .04), (lat - .55, Y(car.cab['ws'] + .16), car.belt_z(car.cab['ws']) + .14), .03, .015, M['black'])
    # 后挡雨刮、备胎罩不做（参考图没有）
C.build_car('car_suv', sp, details)

# 厢式货车：城市轻型厢式货车（平头小卡 + 封闭货厢），车头短、货厢高而方，侧面有门；靛蓝车头 + 白色货厢；车长 4.8 米
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carlib as C, lib
from lib import box, cyl, bar, prism, rrect
L = 4.8
def colfn(M, car):
    def f(x, lat, z, t):
        if z < car.zb(x) + .035 and t < .2: return M['under']
        return M['body'] if x < 1.9 else M['under']
    return f
sp = dict(
    L=L, W=1.74, H=2.26, wb=2.86, wr=.3, ww=.2, track=1.46, plan=8.0, sec=3.2, e_top=8.0, zc_k=.6, ax_f=.66,
    bot=[(0, .42), (.18, .32), (L - .2, .34), (L, .42)],
    top=[(0, .66), (.04, .8), (.2, .92), (.36, 1.0), (1.7, 1.06), (1.84, 1.0), (1.9, .74), (L, .74)], round_top=.05,
    cab=dict(ws=.36, rf=.8, rr=1.6, rw=1.84, roof=1.98, tumble=.92, b=1.5, bw=.06, frame=.06, rc=.1, rr_round=.06, shoulder=.92, c_off=.1),
    col=dict(body='#3c4fb8', roof='#3c4fb8', frame='#2a2d31', rim='#b5bbc1', hub='#9aa1a8', seat='#4a4e55', seat2='#4a4e55', dash='#2c2f33', itrim='#5c6168', headliner='#cfd2d6'),
    col_fn=colfn, wheel=dict(style='disc', spokes=6, rim=.6),
    inner=dict(seat_x=1.2, hip=.8, floor=.58, rear=False, lat=.42, dash_x=.5, dash_z=1.12, steer_r=.2, steer_tilt=40, rear_end=1.8, doors=[(.55, 1.75)]),
)
def details(car, M):
    Y = car.Y
    white = lib.mat('c_box', '#eeeeea', .6); rib = lib.mat('c_box_rib', '#dcdcd6', .6); refl_r = lib.mat('c_refl_r', '#d8382e', .5); refl_w = lib.mat('c_refl_w', '#f4f4f0', .5)
    # 货厢：圆角方盒（竖边圆角）+ 顶盖，侧面竖肋、侧门门缝 + 把手，后门两扇，底边红白反光条
    x0, x1, z0, z1, hw = 1.94, L - .02, .76, 2.26, .95
    prism(rrect(0, Y((x0 + x1) / 2), hw, (x1 - x0) / 2, .08, 6), z0, z1 - .05, white, cap_top=True, cap_bot=True)
    prism(rrect(0, Y((x0 + x1) / 2), hw - .03, (x1 - x0) / 2 - .03, .06, 6), z1 - .05, z1, rib, cap_top=True)
    k = 0; x = x0 + .25
    while x < x1 - .15:
        for sd in (1, -1): box(sd * (hw + .008), Y(x), z0 + .08, .016, .05, z1 - z0 - .2, rib)
        x += .42; k += 1
    for sd in (1, -1):
        for xx in (2.6, 3.55):
            box(sd * (hw + .012), Y(xx), z0 + .12, .012, .014, 1.2, M['black'])
        box(sd * (hw + .012), Y(2.6), z0 + 1.32, .012, .95, .014, M['black']); box(sd * (hw + .012), Y(2.6), z0 + .12, .012, .95, .014, M['black'])
        box(sd * (hw + .02), Y(3.4), z0 + .62, .02, .1, .2, M['trim'])
        for j in range(12):
            xx = x0 + .12 + j * (x1 - x0 - .24) / 12
            box(sd * (hw + .014), Y(xx), z0 + .02, .012, (x1 - x0 - .24) / 12 - .01, .07, refl_r if j % 2 else refl_w)
    yb = Y(x1) + .002
    box(0, yb, z0 + .1, .012, .014, z1 - z0 - .25, M['black'])
    for sd in (1, -1):
        box(sd * .45, yb + .01, z0 + .5, .05, .02, .45, M['trim'])
        for zz in (z0 + .3, z0 + 1.1): box(sd * .88, yb + .01, zz, .06, .02, .12, M['black'])
    # 车头：方大灯、黑格栅、深色保险杠、上面一条亮条
    car.end_box(.6, .62, .26, .16, M['head'], True, out=.016)
    car.end_box(0, .62, .7, .14, M['grille'], True, out=.012)
    for kk in range(3): car.end_box(0, .58 + kk * .04, .64, .012, M['black'], True, out=.02)
    car.end_box(0, .42, 1.6, .16, M['black'], True, out=.016)
    # 后面：大梁后横杠 + 尾灯
    box(0, Y(L - .05), .5, 1.6, .1, .12, M['black'])
    for sd in (1, -1): box(sd * .66, Y(L - .02), .52, .2, .04, .1, M['tail'])
    # 门缝、把手、上车踏板
    car.seam(.52, .45, 1.05, M['black']); car.seam(1.7, .45, 1.05, M['black'])
    car.side_box(1.45, .98, .14, .035, M['black'], out=.012, th=.025)
    for sd in (1, -1): box(sd * (car.surf_y(1.1, .45) + .03), Y(1.1), .38, .06, .5, .04, M['black'])
    # 大后视镜：两根细杆 + 竖长镜壳
    for sd in (1, -1):
        x = car.cab['ws'] + .2; z = car.belt_z(x) + .2; w = car.surf_y(x, car.belt_z(x))
        bar((sd * (w - .01), Y(x), z - .1), (sd * (w + .16), Y(x), z), .025, .025, M['black'])
        box(sd * (w + .2), Y(x), z - .15, .08, .1, .3, M['black'])
    for lat in (-.15, .45): bar((lat - .02, Y(car.cab['ws'] + .05), car.belt_z(car.cab['ws']) + .04), (lat - .5, Y(car.cab['ws'] + .1), car.belt_z(car.cab['ws']) + .3), .03, .015, M['black'])
C.build_car('car_van', sp, details)

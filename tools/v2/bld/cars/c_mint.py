# 薄荷小圆车（新手车）：中国常见的小型纯电两门微型车，车长 3.6 米，薄荷绿车身 + 奶白车顶，大圆灯，黑色小轮毂
# 参考：参考图/汽车/car_mint_前.png、car_mint_后.png（AI 生成的视觉参考；字、车标、车牌不建）
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carlib as C
from lib import box, cyl, sph, bar
from mathutils import Vector

L = 3.6
sp = dict(
    L=L, W=1.6, H=1.6, wb=2.42, wr=.31, ww=.19, track=1.36, plan=5.0, sec=3.2,
    bot=[(0, .36), (.14, .26), (L - .14, .26), (L, .38)],
    top=[(0, .72), (.06, .84), (.25, .91), (.72, .96), (2.6, 1.0), (L - .12, 1.0), (L - .02, .9), (L, .8)],
    cab=dict(ws=.74, rf=1.28, rr=3.32, rw=3.52, roof=1.57, tumble=.84, b=2.12, bw=.07, frame=.07, rr_round=.14, rc=.16),
    col=dict(body='#a9dcc1', roof='#efe6d6', frame='#3c4145', rim='#2f3236', seat='#dcd3c4', dash='#4a4f54', itrim='#d6cdbf'),
    wheel=dict(style='disc', spokes=5, rim=.6),
    inner=dict(seat_x=1.78, hip=.56, floor=.3, rear_x=2.62, lat=.36, dash_x=.92, steer_r=.17),
)

def details(car, M):
    Y = car.Y
    # 大圆车灯：深灰灯圈 + 奶白发光圈 + 里面两条横的灯片
    for sd in (1, -1):
        z = .7; lat = .47; x = min(car.end_x(z + dz, True, lat) for dz in (-.1, 0, .1))
        cyl(sd * lat, Y(x) + .12, z, .17, .14, M['frame'], 28, axis='Y')
        cyl(sd * lat, Y(x) - .0, z, .15, .02, M['head'], 28, axis='Y')
        cyl(sd * lat, Y(x) - .018, z, .12, .02, M['frame'], 24, axis='Y')
        for dz in (-.04, .04): box(sd * lat, Y(x) - .036, z + dz - .022, .17, .02, .044, M['lens'])
        # 下面竖着的小日行灯
    car.end_box(.56, .42, .07, .14, M['head'], True, out=.008)
    # 前格栅（深灰圆角长条，三道横格）
    car.end_box(0, .33, .72, .16, M['grille'], True, out=.01)
    for dz in (-.035, .0, .035): car.end_box(0, .33 + dz, .66, .01, M['black'], True, out=.02)
    # 尾灯：车尾两角红色圆角竖灯，里面两条亮片；下面两个小反光灯 + 后格栅
    car.end_box(.5, .76, .14, .26, M['tail'], False, out=.014)
    for dz in (-.05, .05): car.end_box(.5, .76 + dz, .09, .035, M['lens'], False, out=.024)
    car.end_box(.56, .45, .07, .14, M['head'], False, out=.008)
    car.end_box(0, .34, .74, .15, M['grille'], False, out=.01)
    # 尾门缝 + 高位刹车灯 + 后雨刮
    x = car.end_x(.75, False, 0)
    for sd in (1, -1): box(sd * .48, Y(x) + .006, .52, .012, .012, .42, M['black'])
    box(0, Y(x) + .006, .52, .96, .012, .012, M['black'])
    xb = car.cab['rr'] + .05; box(0, Y(xb), car.roof_z(xb) - .02, .36, .05, .045, M['tail'])
    bar((-.02, Y(car.cab['rw'] - .02), 1.1), (-.32, Y(car.cab['rw'] - .06), 1.2), .03, .015, M['black'])
    # 雨刮
    for lat in (-.1, .35): bar((lat - .02, Y(car.cab['ws'] + .05), car.zt(car.cab['ws']) + .02), (lat - .45, Y(car.cab['ws'] + .17), car.zt(car.cab['ws']) + .1), .03, .015, M['black'])
    # 门缝、门把手
    for xx in (1.3, 2.4): car.seam(xx, .3, .97, M['black'])
    car.side_box(2.15, .86, .14, .035, M['body'], out=.012, th=.025)
    # 外后视镜：A 柱根部一根黑杆 + 奶白圆壳
    for sd in (1, -1):
        x = car.cab['ws'] + .2; z = car.zt(x) + .12; w = car.surf_y(x, car.zt(x) - .02)
        bar((sd * (w - .02), Y(x), z - .08), (sd * (w + .12), Y(x + .02), z), .025, .02, M['frame'])
        sph(sd * (w + .16), Y(x + .02), z + .03, .1, M['roof'], 16, sz=.8)
        cyl(sd * (w + .16), Y(x + .02) + .07, z + .03, .08, .01, M['glass'], 16, axis='Y')

C.build_car('car_mint', sp, details)

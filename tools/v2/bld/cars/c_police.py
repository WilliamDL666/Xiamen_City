# 警车：紧凑型三厢，白车身，侧面一条宽蓝腰线（不写字），车顶红蓝警灯排；车长 4.7 米
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carlib as C, s_sedan as S
sp = S.spec(dict(body='#f2f3f4', roof='#f2f3f4', frame='#2c2f33', rim='#3a3d41', hub='#9aa2a8', accent='#2357c9', seat='#3a3d42', seat2='#3a3d42', dash='#2c2f33', itrim='#4a4e54', ihead='#34373b'),
            wheel=dict(style='disc', spokes=6, rim=.62))
sp['inner_extra'] = lambda car, M, info: S.inner_extra(car, M, info, police=True)
def det(car, M):
    S.details(car, M, police=True)
    import math
    def lift(x):   # 过轮拱时往上抬，门那段低一点：像参考图那条起伏的蓝腰线
        k = max(math.exp(-((x - car.ax_f) / .55) ** 2), math.exp(-((x - car.ax_r) / .55) ** 2)); return k
    car.side_band(car.ax_f - .25, S.L - .45, lambda x: .55 + .26 * lift(x), lambda x: .7 + .2 * lift(x), M['accent'], step=.06)
    car.side_band(car.ax_f + car.ra + .05, car.ax_r - car.ra - .05, .24, .33, M['accent'], step=.08)   # 下面一条蓝裙边
C.build_car('car_police', sp, det)

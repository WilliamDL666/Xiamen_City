# 家用轿车：中型三厢，线条流畅，珊瑚红车身，五辐轮毂，镀铬改浅灰哑光；车长 4.7 米
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carlib as C, s_sedan as S
sp = S.spec(dict(body='#e8604f', roof='#e8604f', frame='#2f3236', rim='#c5cacf', hub='#b9bfc5', trim='#c9ced2', seat='#e3dccf', dash='#3a3d42', itrim='#d8d0c2'), wheel=dict(style='spoke', spokes=5, rim=.66))
sp['top'] = [(0, .66), (.05, .71), (.32, .78), (.9, .83), (1.6, .9), (3.0, .96), (3.95, 1.0), (S.L - .2, 1.0), (S.L - .05, .93), (S.L, .74)]
C.build_car('car_sedan', sp, lambda car, M: S.details(car, M))

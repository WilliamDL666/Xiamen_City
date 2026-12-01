# 鹭岛出租车（第二版外壳，2026-11-30）：紧凑型纯电三厢，上半银白、下半翠绿，车顶空白顶灯盒
# 参考：参考图/汽车/car_taxi_前.png、_后.png（机位见 cams.json，叠图 docs/img/cars/car_taxi_叠图_前/后.jpg）
# blender -b -P c2_taxi.py [-- norender]
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy
import lib
from lib import mat
import cage as K
import s2_sedan as S
import sedan_parts as P

REF = 'car_taxi'
KEY = 'car_taxi'
COL = dict(body='#2d724f', body2='#b9bdc1', roof='#b9bdc1', frame='#2c2f33', rim='#a9afb5', hub='#a9b0b6',
           seat='#5a5f66', seat2='#5a5f66', dash='#33363a', itrim='#6a6f76', ihead='#4f545a', headliner='#c9ccd0')
SPLIT = K.pchip([(0, .705), (S.xm(.45), .7), (S.xm(1.75), .755), (S.L, .8)])

def build_shell():
    return P.shell(S, COL, split=SPLIT, spokes=10, style='spoke', rim=.7)

if __name__ == '__main__' and 'p_overlay' not in ' '.join(sys.argv):
    P.build(KEY, S, COL, split=SPLIT, spokes=10, style='spoke', rim=.7, sign=True, taxi=True)

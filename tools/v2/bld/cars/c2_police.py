# 警车（第二版外壳，2026-11-30）：三厢模板，白车身 + 蓝色波浪腰线 + 蓝裙边，深色横条格栅，车顶蓝白红警灯排
# 参考：参考图/汽车/car_police_前.png、_后.png
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import s2_sedan as S
import sedan_parts as P
S.FRONT = 'grille'; S.UPPER_CHROME = False
REF = KEY = 'car_police'
COL = dict(body='#d3d6d9', body2='#d3d6d9', roof='#d3d6d9', frame='#2c2f33', rim='#a9afb5', hub='#a9b0b6', accent='#2b3d96', grille_bar='#3a3e44',
           seat='#3a3e44', seat2='#3a3e44', dash='#2c2f33', itrim='#4f545a', ihead='#3a3e44', headliner='#c9ccd0', sign='#f2f2f0')
def ss(a, b, x): t = min(max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t)
L = S.L
def lo(x): return .58 + .14 * ss(S.xm(1.4), S.xm(2.9), x)
def hi(x): return lo(x) + .07 + .1 * ss(S.xm(1.2), S.xm(2.7), x)
BANDS = [(lo, hi, 'accent'), (None, lambda x: .36, 'accent')]
def build_shell(): return P.shell(S, COL, spokes=10, style='spoke', rim=.7, bands=BANDS)
if __name__ == '__main__' and 'p_overlay' not in ' '.join(sys.argv):
    P.build(KEY, S, COL, spokes=10, style='spoke', rim=.7, police=True, bands=BANDS)

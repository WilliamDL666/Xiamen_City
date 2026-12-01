# 家用轿车（第二版外壳，2026-11-30）：三厢模板 + 镀铬横条大上格栅，番茄红单色车身
# 参考：参考图/汽车/car_sedan_前.png、_后.png
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import s2_sedan as S
import sedan_parts as P
S.FRONT = 'grille'
REF = KEY = 'car_sedan'
COL = dict(body='#b83a36', body2='#b83a36', roof='#b83a36', frame='#2c2f33', rim='#a9afb5', hub='#a9b0b6', trim='#cfd4d8',
           seat='#3e4248', seat2='#3e4248', dash='#2f3236', itrim='#55595f', ihead='#3a3e44', headliner='#c9ccd0')
def build_shell(): return P.shell(S, COL, spokes=10, style='spoke', rim=.7)
if __name__ == '__main__' and 'p_overlay' not in ' '.join(sys.argv):
    P.build(KEY, S, COL, spokes=10, style='spoke', rim=.7)

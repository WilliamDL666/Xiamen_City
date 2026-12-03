# 中山路步行街铸铁路灯（低模，< 500 三角面，给玩法设计 zsl_refine.js 实例化摆）—— 生图建模 2026-12-03
# 依据：玩法设计《中山路中华城片区实景对照》第五节（实景 02、10）：黑色铸铁，单杆双臂，约 4.5 米高，杆底有装饰座
# 单位米，原点 = 杆底中心、地面；Z 朝上；两条灯臂沿 ±X（导出 glTF 后也是 ±X），正面无所谓（左右对称）
# 输出 assets/bld/zsl_lamp.glb；材质：铸铁黑（toy）、灯罩暖白（lit=1，游戏里夜里亮）
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from lib import *
import lib

reset()
iron = bevel(mat('lamp_iron', '#22252a', .45, .35), 0)
glow = bevel(mat('lamp_glass', '#fff2d6', .3, lit=True), 0)
# 底座：八角三级台座
cyl(0, 0, 0, .26, .18, iron, seg=8)
cyl(0, 0, .18, .2, .32, iron, seg=8, r2=.14)
cyl(0, 0, .5, .15, .1, iron, seg=8)
# 杆身：细杆，中段一道箍
cyl(0, 0, .6, .085, 3.25, iron, seg=8, r2=.065)
cyl(0, 0, 2.2, .1, .1, iron, seg=8)
# 顶部：横担 + 两条下弯的灯臂（每条两段）
cyl(0, 0, 3.85, .11, .16, iron, seg=8)
for s in (-1, 1):
    bar((0, 0, 3.95), (s * .38, 0, 4.12), .05, .05, iron)
    bar((s * .38, 0, 4.12), (s * .62, 0, 4.05), .05, .05, iron)
    # 灯笼：六角，上下铁帽、中间暖白灯罩
    x = s * .62
    cyl(x, 0, 3.86, .04, .2, iron, seg=6)
    cyl(x, 0, 3.6, .1, .06, iron, seg=6, r2=.13)
    cyl(x, 0, 3.66, .13, .32, glow, seg=6, r2=.15)
    cyl(x, 0, 3.98, .17, .07, iron, seg=6, r2=.05)
# 尖顶
cyl(0, 0, 4.01, .06, .3, iron, seg=6, r2=.0)
n = finish('zsl_lamp', bevel=0.0, render_views='norender' not in ARGS, elev=12)
print('LAMP tris', n, flush=True)

# 财富中心（鹭江道，192.45 米）：圆角长条平面，深灰蓝玻璃幕墙每层一道浅色横带，平顶收一圈压顶，底下两层高的玻璃大堂
# 依据：维基共享资源 2018 年海上拍的鹭江道天际线（参考图/08）+ 生成参考图 05（概念）；占地来自 OSM（tools/v2/bld/fp.json）
# 第二轮精修：玻璃压深一档、塔身上浅下深分三段；顶部两层做成往里收的玻璃冠 + 银色框；屋顶一圈百叶围挡挡住机房；
#   大堂加花岗岩勒脚、密竖框、正门旋转门 + 雨棚；横带改成银白细带
import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, cyl, prism, ring, offset, rrect, floor_bands, mullions, resample, mat, glass, P

lib.reset()
FP = json.load(open(os.path.join(os.path.dirname(__file__), 'fp.json'), encoding='utf-8'))['fortune']
xs = [p[0] for p in FP['poly']]; ys = [p[1] for p in FP['poly']]
HX, HY = (max(xs) - min(xs)) / 2 - .6, (max(ys) - min(ys)) / 2 - .6     # 占地外框往里收一点，别压到人行道
H = FP['h']; FH = 4.2; PODIUM = 9.6; CROWN = H - 9.0
R = min(HX, HY) * .38

gls = [glass('glass_fortune_lo', '#405a70', rough=.18, metal=.15),        # 深灰蓝玻璃，下深上浅三段（玩具风：不用死黑）
       glass('glass_fortune_mid', '#486379', rough=.16, metal=.15),
       glass('glass_fortune_hi', '#506d88', rough=.14, metal=.18)]
crown_gl = glass('glass_fortune_crown', '#6a8aa6', rough=.1, metal=.2)
band = bevel(mat('band_fortune', '#dfe5e9', .45, .1), 0)
mull = bevel(mat('mull_fortune', '#8f9ca6', .45, .2), 0)
lobby = glass('glass_lobby', '#9cc7e2', rough=.08, metal=.15)
lit = mat('lobby_lit', '#f6dfb4', .7, lit=True)                          # 大堂里面的暖色墙（玻璃后面），夜里亮
roofm = mat('roof_fortune', '#c9ccc8', .8)
cap = mat('cap_fortune', '#d9dee1', .5, .15)
silver = mat('silver_fortune', P['silver'], .35, .45)
granite = mat('granite_fortune', '#8d9196', .75)
dark = mat('dark_fortune', '#4a525a', .7)
louver = bevel(mat('louver_fortune', '#aab3ba', .5, .2), 0)

body = rrect(0, 0, HX, HY, R, seg=6)

# ---- 大堂（两层通高）：花岗岩勒脚 + 往外挑 0.8 米的一圈玻璃，竖框密，顶上一道厚压檐
lob = offset(body, .8)
ring(offset(body, 1.1), offset(body, -.5), 0, .9, granite)
prism(offset(body, -1.5), .9, PODIUM - .6, lit)
prism(lob, .9, PODIUM - .6, lobby, cap_top=False)
mullions(lob, .9, PODIUM - .6, 1.8, mull, w=.2, d=.35)
ring(offset(body, 1.0), offset(body, -.5), 4.9, 5.2, mull)                # 夹层一道横框
ring(offset(body, 1.3), offset(body, -.5), PODIUM - .6, PODIUM + .4, cap)
# 正门：正面（-Y）中间一块雨棚 + 两根柱子 + 旋转门 + 三级台阶
box(0, -HY - 3.2, 5.4, 12, 5.2, .5, cap)
box(0, -HY - 3.2, 5.9, 12.4, 5.6, .18, silver)
for sx in (-1, 1): box(sx * 5.4, -HY - 5.4, 0, .5, .5, 5.4, silver)
box(0, -HY - 1.0, .9, 7, .3, 3.4, dark)
for sx in (-2.2, 2.2): cyl(sx, -HY - 1.4, .9, 1.1, 2.8, glass('glass_door', '#b9d6e8', rough=.06, metal=.1), seg=16)
for k in range(3): box(0, -HY - 2.0 - k * .45, 0, 10 - k * .6, .45, .9 - k * .3, granite)

# ---- 塔身：玻璃三段 + 每层一道横带 + 竖框
nf = int((CROWN - PODIUM) / FH)                                                    # 分段线对齐到横带高度，接缝藏在横带里
zs = [PODIUM, PODIUM + FH * round(nf / 3), PODIUM + FH * round(nf * 2 / 3), CROWN]
for g, z0, z1 in zip(gls, zs, zs[1:]): prism(body, z0, z1, g, cap_top=False)
floor_bands(body, PODIUM, CROWN, FH, band, out=.3, th=.42)
mullions(body, PODIUM, CROWN, 1.6, mull, w=.12, d=.22)
ring(offset(body, .55), offset(body, -.4), CROWN - .6, CROWN + .6, silver)          # 冠下一道粗银环

# ---- 顶：两层往里收 0.6 米的浅色玻璃冠 + 银框 + 实心压顶 + 屋顶百叶围挡
crown = offset(body, -.6)
prism(crown, CROWN + .6, H - 1.8, crown_gl, cap_top=False)
mullions(crown, CROWN + .6, H - 1.8, 3.2, silver, w=.22, d=.3)
ring(offset(body, .45), offset(body, -.7), H - 1.8, H, cap)
prism(offset(body, -.7), H - 1.8, H - 1.2, roofm)
scr = rrect(0, HY * .08, HX * .62, HY * .5, R * .5)
prism(offset(scr, -.4), H - 1.2, H + 2.6, roofm)                                    # 机房（被百叶挡住）
for p, t, nrm, s in resample(scr, .55): box(p.x, p.y, H - 1.2, .12, .45, 4.4, louver, rz=math.atan2(t.y, t.x))
ring(offset(scr, .2), offset(scr, -.2), H + 3.1, H + 3.4, louver)
for k in range(3): box(-HX * .45 + k * HX * .45, -HY * .62, H - 1.2, 2.4, 2.4, 1.6, dark)   # 围挡外几台空调机组
for sx in (-1, 1): cyl(sx * HX * .5, HY * .55, H - 1.2, .2, 7.0, silver, seg=8, r2=.08)    # 两根细天线

lib.finish('fortune', bevel=.12)
json.dump({'c': FP['c'], 'face': FP['face'], 'g': FP['g'], '备注': '按 fp.json（正面朝海）。'},
          open(os.path.join(lib.OUT_GLB, 'fortune.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

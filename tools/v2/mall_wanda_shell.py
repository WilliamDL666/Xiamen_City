# 湖里万达广场外壳（地编 12-23，任务书 docs/任务书_1223_新增四座商场.md 第 2 步；摆位见 docs/四座商场_摆位方案.md）
# 用 raw/mall_build/mk.py + detail.py 的体块工具，导出 raw/mall_build/lm_wanda.glb，再拷到 assets/tripo/ 给 tools/v2/tripo_import.py 处理。
# 坐标：Blender x 右、y 进深、z 上；正面朝 -y（= 北，对仙岳路）。+x 是西（对万达西站），+y 是南（金街，位置是估的）。
# 占地照 OSM「厦门湖里万达广场」楼轮廓，转到局部、以外框中心为原点（tripo_import 会把原点放在外框底面中心，所以游戏里 x, z 填外框中心）。
#   游戏摆法：x 8365.8, z -7116.7, face -2.77, h = 导出时打印的高度。
# 5 层（1 楼 6 米，2～5 楼各 5.5 米，屋面 28 米），屋顶影城盒子到 37 米。
# 用法：blender -b -P tools/v2/mall_wanda_shell.py
exec(open('F:/ZUOPINJI/XiamenToyCity/raw/mall_build/mk.py', encoding='utf-8').read())
reset()
# ---- 材质：万达式香槟银铝板 + 竖向灯槽、一楼通透店面、玻璃中庭 ----
T_glass('wd_panel', base='#d8d3c8', frame='#f1eee8', cw=1.2, fh=5.5, spandrel=1.2)       # 铝板（浅香槟）+ 竖缝
T_glass('wd_glass', base='#4d6680', frame='#cfd6dd', cw=1.5, fh=5.5, spandrel=.6)
T_glass('glass_shop', base='#4a5f73', frame='#e6e0d4', cw=3, fh=6, spandrel=0)
T_glass('glass_light', base='#9cc0d4', frame='#eef2f5', cw=2, fh=2, spandrel=0)
T_stone('wd_stone', base='#cfcac0', joint='#b8b2a7', pw=1.2, ph=1.2)
T_flat('roof', '#a9a59e'); T_flat('screen', '#20324a'); T_flat('gold', '#d4a640'); T_flat('equip', '#8f8f8d'); T_flat('frame', '#e3e0da')
FP = [(-54.6, -124.9), (43.6, -119.6), (75.4, -72.6), (53.4, 92.0), (40.0, 124.2), (-51.7, 124.9), (-69.5, 105.2), (-75.4, -105.4)]
H1, H = 6.0, 28.0
prism('podium', FP, 0, H, side='wd_panel', top='roof', bevel=.4)
def grow(pts, d):     # 逆时针多边形每条边往外平移 d 米，相邻两边求交（斜接）
    n = len(pts); L = []
    for i in range(n):
        (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % n]; l = math.hypot(x1 - x0, y1 - y0); nx, ny = (y1 - y0) / l, -(x1 - x0) / l
        L.append(((x0 + nx * d, y0 + ny * d), (x1 - x0, y1 - y0)))
    out = []
    for i in range(n):
        (p, u), (q, v) = L[i - 1], L[i]; den = u[0] * v[1] - u[1] * v[0]
        t = ((q[0] - p[0]) * v[1] - (q[1] - p[1]) * v[0]) / den if abs(den) > 1e-9 else 1
        out.append((p[0] + u[0] * t, p[1] + u[1] * t))
    return out
SHOP = grow(FP, .6)
prism('shop', SHOP, 0, H1, side='glass_shop', top='roof', bevel=0)
# ---- 细节 ----
exec(open(OUT + 'detail.py', encoding='utf-8').read()); kit_mats()
ledges_poly('frame', FP, [H1 + .1, 11.6, 17.1, 22.6], d=.35, h=.25)        # 楼层线
ledges_poly('wd_stone', FP, [H - .2], d=.8, h=1.4)                         # 屋面檐口
N0, N1 = FP[0], FP[1]                                                       # 北边（正面）
E0, E1 = FP[2], FP[3]                                                       # +x 边（西，对万达西站）
S0, S1 = FP[4], FP[5]                                                       # 南边（金街一侧）
def on(p0, p1, u):
    L, t, n, a = edge(p0, p1); return (p0[0] + t[0] * u, p0[1] + t[1] * u), n, a, L
# 正门：北边正中，玻璃门厅凸出墙面 4 米、22 米高，上面金字「万达广场」，门口大雨棚
(px, py), n, a, L = on(N0, N1, 49)
qbox('wd_glass', px + n[0] * 2, py + n[1] * 2, 0, 34, 4.2, 22, a)
qbox('frame', px + n[0] * 4.3, py + n[1] * 4.3, 0, 36, .6, 23, a)
qbox('wd_glass', px + n[0] * 4.4, py + n[1] * 4.4, 0, 32, .5, 21.6, a)
sign('万达广场', N0, N1, 49, 25.6, 4.2, mt='gold', mp=None, off=4.6)
canopy(N0, N1, 49, 6.2, 30, 7, glass='glass_light')
# 正门两边：大屏（西边）、竖向灯槽
(qx, qy), n, a, _ = on(N0, N1, 16)
qbox('screen', qx + n[0] * .5, qy + n[1] * .5, 9, 22, .6, 13, a)
fins('metal', N0, N1, H1 + .5, H - 1.5, step=2.4, d=.45, w=.3, skip=lambda v: 4 < v < 28 or 30 < v < 68)
# 次门：西边（+x）对着万达西站
(wx, wy), n, a, L = on(E0, E1, 22)
qbox('wd_glass', wx + n[0] * 1.6, wy + n[1] * 1.6, 0, 18, 3.4, 15, a)
sign('万达广场', E0, E1, 22, 17.6, 2.6, mt='gold', mp=None, off=3.6)
canopy(E0, E1, 22, 6.0, 16, 5, glass='glass_light')
# 南门：金街一侧（金街本身以后在外面做，位置是估的）
(sx, sy), n, a, L = on(S0, S1, 46)
qbox('wd_glass', sx + n[0] * 1.6, sy + n[1] * 1.6, 0, 22, 3.4, 13, a)
sign('金街', S0, S1, 46, 15.2, 2.8, mt='gold', mp='sign_red', off=3.4)
canopy(S0, S1, 46, 6.0, 20, 5, glass='glass_light')
# 一楼店招：长边两侧
shop_signs(E0, E1, 6.7, SHOPC, w=6.5, skip=lambda u: 10 < u < 34, off=.9)
shop_signs(FP[6], FP[7], 6.7, SHOPC[3:] + SHOPC[:3], w=6.5, off=.9)
# 屋顶：中间一条步行街采光带、三个圆中庭穹顶、影城盒子、设备
qbox('glass_light', -8, -20, H, 12, 150, .8)
for k, y in enumerate((-78, -12, 52)): dome(f'atr{k}', -8, y, H + .6, 11, 11, 5, 'glass_light'); qcyl('frame', -8, y, H, 11.6, .9, 32)
box('cinema', 50, 34, 9, x=-10, y=100 - 17 - 4, z=H, side='wd_panel', top='roof', bevel=.3)
sign('万达影城', (-35, 62), (15, 62), 25, H + 5.2, 3.0, mt='sign_w', mp=None, off=0.0)
for x, y in ((40, -60), (40, 20), (40, 60), (-50, 30), (-50, -40)): hvac(x, y, H, 7, 4)
# 门前一排树（北边）
trees_line(N0, N1, 9, 9, 1.1, skip=lambda u: 26 < u < 72)
flush()
do_export('lm_wanda.glb')

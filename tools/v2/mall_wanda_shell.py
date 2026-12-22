# 湖里万达广场外壳（地编 12-23，任务书 docs/任务书_1223_新增四座商场.md 第 2 步；摆位见 docs/四座商场_摆位方案.md）
# 用 raw/mall_build/mk.py + detail.py 的体块工具，导出 raw/mall_build/lm_wanda.glb，再拷到 assets/tripo/ 给 tools/v2/tripo_import.py 处理。
# 坐标：Blender x 右、y 进深、z 上；正面朝 -y（= 北，对仙岳路）。+x 是西（对万达西站），+y 是南（金街，位置是估的）。
# 占地照 OSM「厦门湖里万达广场」楼轮廓。tripo_import 会把原点放在外框底面中心，所以导出后要按打印的「中心」重算游戏里的 x, z（见 tools/v2/mall_wanda_place.py）。
# 5 层（1 楼 6 米，2～5 楼各 5.5 米，屋面 28 米），屋顶影城盒子到 37 米。
# 12-23 第二轮（总策划）：长边分段（石材壁柱、凸出玻璃窗、竖向广告位、一楼通长雨棚）、西门加大，屋面设备间、冷却塔、检修道、女儿墙，
#   影城加字和灯带，南门外金街（两排小店、遮阳棚、外摆、灯串、牌坊），门口雨棚净高 ≥ 4.5 米、不落柱（拉杆吊着）。
#   碰撞按楼身轮廓 + 门厅 + 壁柱 + 金街小店，写到 raw/mall_build/lm_wanda_coll.json（Blender 坐标），总面数控制在 1.5 万以内。
# 用法：blender -b -P tools/v2/mall_wanda_shell.py
exec(open('F:/ZUOPINJI/XiamenToyCity/raw/mall_build/mk.py', encoding='utf-8').read())
import json
reset()
# ---- 材质：万达式香槟银铝板 + 竖向灯槽、一楼通透店面、玻璃中庭 ----
T_glass('wd_panel', base='#d8d3c8', frame='#f1eee8', cw=1.2, fh=5.5, spandrel=1.2)       # 铝板（浅香槟）+ 竖缝
T_glass('wd_glass', base='#4d6680', frame='#cfd6dd', cw=1.5, fh=5.5, spandrel=.6)
T_glass('glass_shop', base='#4a5f73', frame='#e6e0d4', cw=3, fh=6, spandrel=0)
T_glass('glass_light', base='#9cc0d4', frame='#eef2f5', cw=2, fh=2, spandrel=0)
T_glass('gj_shop', base='#5a6b78', frame='#7a4b2e', cw=2.2, fh=4, spandrel=0)             # 金街小店：木框玻璃
T_stone('wd_stone', base='#cfcac0', joint='#b8b2a7', pw=1.2, ph=1.2)
T_stone('gj_wall', base='#d9c7a8', joint='#bfa985', pw=.6, ph=.3)                          # 金街：暖色面砖
T_flat('roof', '#a9a59e'); T_flat('screen', '#20324a'); T_flat('gold', '#d4a640'); T_flat('equip', '#8f8f8d'); T_flat('frame', '#e3e0da')
T_flat('walk', '#6f7377'); T_flat('cool', '#b9c3c9'); T_flat('led', '#ffd27a'); T_flat('led_b', '#7fc4ff')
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
COLL = [[list(p) for p in SHOP]]                                            # 碰撞多边形（Blender 坐标）
def rect_at(cx, cy, w, d, a):                                               # 以 (cx, cy) 为中心、沿 a 方向长 w、法向深 d 的矩形（逆时针）
    c, s = math.cos(a), math.sin(a)
    return [[cx + u * c - v * s, cy + u * s + v * c] for u, v in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))]
def solid(m, cx, cy, z, w, d, h, a, coll=True):
    qbox(m, cx, cy, z, w, d, h, a)
    if coll: COLL.append(rect_at(cx, cy, w, d, a))
def rod(m, p, q, r=.07):                                                    # 两点之间一根细杆（雨棚拉杆、灯串线）
    from mathutils import Vector
    P, Q = Vector(p), Vector(q); D = Q - P; bm = _bm(m)
    vs = bmesh.ops.create_cone(bm, cap_ends=False, segments=5, radius1=r, radius2=r, depth=D.length)['verts']
    bmesh.ops.rotate(bm, verts=vs, cent=(0, 0, 0), matrix=Vector((0, 0, 1)).rotation_difference(D.normalized()).to_matrix())
    bmesh.ops.translate(bm, vec=(P + Q) / 2, verts=vs)
def on(p0, p1, u):
    L, t, n, a = edge(p0, p1); return (p0[0] + t[0] * u, p0[1] + t[1] * u), n, a, L
def hung_canopy(p0, p1, u, z, w, d, glass='glass_light'):
    # 悬挑雨棚：底面高 z（≥ 4.5 米净高），不落柱，墙上两对拉杆吊着
    canopy(p0, p1, u, z, w, d, cols=False, glass=glass)
    L, t, n, a = edge(p0, p1)
    for sd in (-1, -.35, .35, 1):
        uu = u + sd * (w / 2 - 1.0); bx, by = p0[0] + t[0] * uu, p0[1] + t[1] * uu
        rod('metal', (bx + n[0] * .3, by + n[1] * .3, z + 6.5), (bx + n[0] * (d - .5), by + n[1] * (d - .5), z + .45))
ledges_poly('frame', FP, [H1 + .1, 11.6, 17.1, 22.6], d=.35, h=.25)        # 楼层线
ledges_poly('wd_stone', FP, [H - .2], d=.8, h=1.4)                         # 屋面檐口（外）
ledges_poly('wd_stone', grow(FP, -1.1), [H], d=.4, h=1.3)                  # 女儿墙（内圈）
ledges_poly('metal', FP, [H + 1.2], d=1.3, h=.12, off=-.5)                 # 女儿墙压顶
N0, N1 = FP[0], FP[1]                                                       # 北边（正面）
E0, E1 = FP[2], FP[3]                                                       # +x 边（西，对万达西站）
S0, S1 = FP[4], FP[5]                                                       # 南边（金街一侧）
W0, W1 = FP[6], FP[7]                                                       # -x 边（东）
# ---- 正门：北边正中，玻璃门厅凸出墙面 4 米、22 米高，上面金字「万达广场」，门口大雨棚（悬挑，底面 6.2 米） ----
(px, py), n, a, L = on(N0, N1, 49)
solid('wd_glass', px + n[0] * 2, py + n[1] * 2, 0, 34, 4.2, 22, a)
qbox('frame', px + n[0] * 4.3, py + n[1] * 4.3, 0, 36, .6, 23, a); COLL.append(rect_at(px + n[0] * 2.3, py + n[1] * 2.3, 36, 4.6, a))
qbox('wd_glass', px + n[0] * 4.4, py + n[1] * 4.4, 0, 32, .5, 21.6, a)
sign('万达广场', N0, N1, 49, 25.6, 4.2, mt='gold', mp=None, off=4.6)
hung_canopy(N0, N1, 49, 6.2, 30, 7)
(qx, qy), n, a, _ = on(N0, N1, 16)
qbox('screen', qx + n[0] * .5, qy + n[1] * .5, 9, 22, .6, 13, a); qbox('frame', qx + n[0] * .3, qy + n[1] * .3, 8.4, 23.4, .4, 14.2, a)
fins('metal', N0, N1, H1 + .5, H - 1.5, step=2.4, d=.45, w=.3, skip=lambda v: 4 < v < 28 or 30 < v < 68)
# ---- 长边分段：石材壁柱（高出屋面 2.5 米）、相间的凸出玻璃窗和竖向灯槽、竖向广告位、一楼通长雨棚 ----
ADS = ['sp2', 'sp6', 'sp1', 'sign_red', 'sp4', 'sign_blue']
BLADE = [('美食', 'sign_red'), ('影城', 'sign_blue'), ('亲子', 'sp3'), ('潮牌', 'sign_dark')]
def facade(p0, p1, doors, step, lo=0.0, hi=None, k0=0):
    L, t, n, a = edge(p0, p1); hi = L if hi is None else hi
    near_door = lambda u, m: any(abs(u - du) < dw / 2 + m for du, dw in doors)
    us = [u for u in [lo + step * (i + .5) for i in range(int((hi - lo) / step))] if not near_door(u, 3)]
    for i, u in enumerate(us):                                              # 壁柱
        x, y = p0[0] + t[0] * u, p0[1] + t[1] * u
        solid('wd_stone', x + n[0] * 1.0, y + n[1] * 1.0, 0, 3.2, 2.0, H + 2.5, a)
        if (i + k0) % 2 == 0:                                               # 竖向广告位（灯箱，夜里透光）
            qbox(ADS[(i + k0) % len(ADS)], x + n[0] * 2.15, y + n[1] * 2.15, 9, 2.4, .3, 15, a)
        if (i + k0) % 3 == 1:
            s, m = BLADE[(i + k0) // 3 % len(BLADE)]                       # 竖招牌只做灯箱不做字（字太费面）
            qbox(m, x + n[0] * 3.1, y + n[1] * 3.1, 15.5, .5, 1.8, 9, a); qbox('sign_w', x + n[0] * 3.1, y + n[1] * 3.1, 16.2, .56, 1.2, 7.6, a)
    edges = [lo] + us + [hi]
    for i in range(len(edges) - 1):                                         # 柱间：一格凸出玻璃窗、一格竖向灯槽
        u0, u1 = edges[i] + 1.8, edges[i + 1] - 1.8; w = u1 - u0; um = (u0 + u1) / 2
        if w < 6 or near_door(um, -2): continue
        x, y = p0[0] + t[0] * um, p0[1] + t[1] * um
        if (i + k0) % 2 == 0: qbox('wd_glass', x + n[0] * .9, y + n[1] * .9, H1 + 1.2, w - 3, 1.8, H - H1 - 3.6, a); qbox('frame', x + n[0] * .9, y + n[1] * .9, H - 2.4, w - 2.4, 2.2, .35, a)
        else: fins('metal', (p0[0] + t[0] * u0, p0[1] + t[1] * u0), (p0[0] + t[0] * u1, p0[1] + t[1] * u1), H1 + .5, H - 1.5, step=3.0, d=.5, w=.35)
        if not near_door(um, 0):                                            # 一楼雨棚：悬挑 2.8 米，底面 4.8 米，不落柱
            cw = w if not any(u0 - 2 < du + dw / 2 and u1 + 2 > du - dw / 2 for du, dw in doors) else 0
            if cw: qbox('metal', x + n[0] * 2.0, y + n[1] * 2.0, 4.8, cw, 2.8, .3, a); qbox('glass_light', x + n[0] * 2.0, y + n[1] * 2.0, 5.1, cw - .4, 2.4, .06, a)
# 西门（次门）：加大——22 米宽玻璃门厅凸出 4 米、19 米高，两侧石材门塔高出屋面 5 米，门塔上竖排金字，金字横招牌，大雨棚
WD = 22
(wx, wy), n, a, L = on(E0, E1, WD)
solid('wd_glass', wx + n[0] * 2, wy + n[1] * 2, 0, 22, 4.0, 19, a)
qbox('frame', wx + n[0] * 4.1, wy + n[1] * 4.1, 0, 23, .5, 19.6, a)
for sd in (-1, 1):
    tx, ty = wx + (E1[0] - E0[0]) / L * sd * 14.5, wy + (E1[1] - E0[1]) / L * sd * 14.5
    solid('wd_stone', tx + n[0] * 2.2, ty + n[1] * 2.2, 0, 5, 4.4, H + 5, a)
    qbox('gold', tx + n[0] * 4.45, ty + n[1] * 4.45, 14, 1.2, .2, 15, a)        # 门塔上一道金色竖灯槽
qbox('sign_dark', wx + n[0] * 4.4, wy + n[1] * 4.4, 20.2, 24, .4, 4.0, a)
sign('万达广场', E0, E1, WD, 22.2, 2.8, mt='gold', mp=None, off=4.7)
hung_canopy(E0, E1, WD, 5.4, 24, 8.5)
facade(E0, E1, [(WD, 34)], 30.0, lo=0, k0=0)
shop_signs(E0, E1, 6.7, SHOPC, w=6.5, skip=lambda u: WD - 18 < u < WD + 18, off=.9)
# 东边长边
facade(W0, W1, [], 30.0, lo=38, k0=1)                                       # u < 38 那段离东南角那栋 93 米楼太近，不放壁柱
shop_signs(W0, W1, 6.7, SHOPC[3:] + SHOPC[:3], w=6.5, off=.9)
# 两个斜角：大屏 + 壁柱
(cx_, cy_), n, a, L = on(FP[1], FP[2], 28)
qbox('screen', cx_ + n[0] * .5, cy_ + n[1] * .5, 8, 26, .6, 15, a); qbox('frame', cx_ + n[0] * .3, cy_ + n[1] * .3, 7.4, 27.4, .4, 16.2, a)
(cx_, cy_), n, a, L = on(FP[7], FP[0], 14)
qbox('sp2', cx_ + n[0] * .5, cy_ + n[1] * .5, 8, 3, .5, 17, a); qbox('sp6', cx_ + n[0] * .5 + (FP[0][0] - FP[7][0]) / L * 6, cy_ + n[1] * .5 + (FP[0][1] - FP[7][1]) / L * 6, 8, 3, .5, 17, a)
# ---- 南门：金街一侧（门挪到 u = 62，对着金街中线 x = -22） ----
SD = 62
(sx, sy), n, a, L = on(S0, S1, SD)
solid('wd_glass', sx + n[0] * 1.6, sy + n[1] * 1.6, 0, 22, 3.4, 13, a)
sign('金街', S0, S1, SD, 15.2, 2.8, mt='gold', mp='sign_red', off=3.4)
hung_canopy(S0, S1, SD, 5.2, 20, 5)
shop_signs(S0, S1, 6.7, SHOPC, w=6.5, skip=lambda u: SD - 14 < u < SD + 14, off=.9)
# ---- 屋顶：步行街采光带、三个圆中庭穹顶、影城、设备间、冷却塔、检修道 ----
qbox('glass_light', -8, -20, H, 12, 150, .8)
for k, y in enumerate((-78, -12, 52)): dome(f'atr{k}', -8, y, H + .6, 11, 11, 5, 'glass_light'); qcyl('frame', -8, y, H, 11.6, .9, 24)
box('cinema', 50, 34, 9, x=-10, y=100 - 17 - 4, z=H, side='wd_panel', top='roof', bevel=.3)
CX0, CX1, CY0, CY1 = -35, 15, 62, 96                                         # 影城盒子四边
sign('万达影城', (CX1, CY1), (CX0, CY1), 25, H + 5.2, 3.0, mt='sign_w', mp=None, off=0.0)       # 南面（对金街）
sign('巨幕', (CX1, CY0), (CX1, CY1), 17, H + 5.0, 2.6, mt='led_b', mp='sign_dark', off=0.0)     # 西面
for z in (H + 1.0, H + 8.2):                                                # 上下两道灯带
    ledges_poly('led', [(CX0, CY0), (CX1, CY0), (CX1, CY1), (CX0, CY1)], [z], d=.25, h=.35)
for k in range(9):                                                          # 北面胶片格子灯
    qbox('led_b' if k % 2 else 'led', CX0 + 6 + k * 4.75, CY0 - .2, H + 2.4, 3.2, .3, 1.4)
# 设备间（带百叶）
for x, y, w, d in ((38, -95, 16, 10), (40, 30, 14, 9), (-52, -60, 14, 10), (-52, 40, 12, 9)):
    qbox('wd_panel', x, y, H, w, d, 4.6); qbox('roof', x, y, H + 4.6, w + .6, d + .6, .3)
    for k in range(3): qbox('dark', x, y - d / 2 - .05, H + 1.2 + k * 1.1, w - 3, .12, .55)
# 冷却塔：两组 2 × 3
for gx, gy in ((32, -40), (-50, -5)):
    qbox('equip', gx, gy, H, 10.5, 15.5, .8)
    for i in range(2):
        for j in range(3):
            x, y = gx - 2.6 + i * 5.2, gy - 5.2 + j * 5.2
            qcyl('cool', x, y, H + .8, 2.2, 3.6, 12, r2=1.9); qcyl('dark', x, y, H + 4.4, 1.7, .35, 12)
# 其余小设备
for x, y in ((40, 60), (-50, 75), (30, 85), (-40, -100)): hvac(x, y, H, 7, 4)
# 检修道：两条纵向、四条横向（深灰钢格板 + 单边扶手）
def walk(p, q):
    L, t, n, a = edge(p, q); qbox('walk', (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, H, L, 1.2, .14, a)
    qbox('metal', (p[0] + q[0]) / 2 + n[0] * .6, (p[1] + q[1]) / 2 + n[1] * .6, H + 1.05, L, .06, .06, a)
    for k in range(int(L / 10) + 1): qbox('metal', p[0] + t[0] * k * 10 + n[0] * .6, p[1] + t[1] * k * 10 + n[1] * .6, H, .07, .07, 1.1)
walk((26, -108), (34, 88)); walk((-44, -95), (-44, 85))
for y in (-95, -40, 30): walk((-44, y), (26 + 8 * (y + 108) / 196, y))
walk((-44, 60), (-35, 60))
# ---- 门前一排树（北边） ----
trees_line(N0, N1, 9, 9, 1.1, skip=lambda u: 26 < u < 72)
# ---- 金街（南门外，位置是估的）：x -46～-4、y 128～171；东边让开南边 59 米那栋（x ≥ -1），南边不压人行道（y ≥ 176） ----
GX = -22                                                                    # 街中线
ROWS = ((-46.0, -35.0, 1), (-12.0, -4.0, -1))                               # (x0, x1, 店面朝向：+1 朝 +x，-1 朝 -x)
GJC = ['sp1', 'sp3', 'sp6', 'sp2', 'sp4']
for x0, x1, fs in ROWS:
    COLL.append([[x0, 130], [x1, 130], [x1, 168], [x0, 168]])
    for k in range(5):
        y0, y1 = 130 + k * 7.6, 130 + (k + 1) * 7.6; ym = (y0 + y1) / 2; hh = (7.2, 8.6, 6.8, 8.2, 7.6)[(k + (fs < 0)) % 5]
        qbox('gj_wall' if k % 2 else 'frame', (x0 + x1) / 2, ym, 0, x1 - x0, 7.4, hh, 0)
        qbox('roof', (x0 + x1) / 2, ym, hh, x1 - x0 + .5, 7.9, .35, 0)                          # 檐口
        fx = x1 if fs > 0 else x0                                                                # 店面那一侧
        qbox('gj_shop', fx + fs * .15, ym, 0, .3, 6.2, 3.8, 0)
        col = GJC[(k * 2 + (fs < 0)) % len(GJC)]
        qbox(col, fx + fs * 1.3, ym, 3.9, 2.6, 6.6, .18, 0); qbox('sign_w', fx + fs * 1.3, ym, 3.75, 2.6, .35, .3, 0)   # 遮阳棚（条纹）
        qbox(GJC[(k + 2) % len(GJC)], fx + fs * .35, ym, 4.6, .3, 5.2, 1.1, 0)                   # 店招灯箱
# 外摆：桌子、伞、椅子（街中间一排）
for k in range(6):
    y = 133 + k * 6.2
    for dx in (-5.0, 5.0):
        x = GX + dx + (1.2 if k % 2 else -1.2)
        qcyl('frame', x, y, 0, .5, .75, 8); qcyl('metal', x, y, .75, .04, 1.6, 4)
        qcyl(GJC[(k + (dx > 0)) % len(GJC)], x, y, 2.2, 1.5, .5, 8, r2=.08)
        for sx_ in (-.9, .9): qbox('dark', x + sx_, y, 0, .45, .45, .9, 0)
# 灯串：两排店之间每 6.3 米拉一根，挂暖色灯泡
for k in range(7):
    y = 131 + k * 6.3; za, zb = 5.6, 5.0
    rod('dark', (-35.0, y, za), (GX, y + .3, zb), .025); rod('dark', (GX, y + .3, zb), (-12.0, y, za), .025)
    for i in range(1, 6):
        f = i / 6; x = -35 + 23 * f; z = za + (zb - za) * (1 - abs(2 * f - 1)) - .25
        qbox('led', x, y + .3 * (1 - abs(2 * f - 1)), z, .22, .22, .22, 0)
# 牌坊式入口（y = 170，正面朝南、对着路）：四根红柱、两道横梁、黑瓦顶、金字「金街」两面都有
AY = 170.0
for x, hh in ((GX - 11.5, 6.6), (GX - 4.8, 8.2), (GX + 4.8, 8.2), (GX + 11.5, 6.6)):
    qbox('sign_red', x, AY, 0, .9, .9, hh); qbox('wd_stone', x, AY, 0, 1.5, 1.5, .8); COLL.append(rect_at(x, AY, 1.5, 1.5, 0))
qbox('sign_red', GX, AY, 7.4, 10.8, .7, .8); qbox('dark', GX, AY, 8.2, 13.0, 2.4, .45); qbox('dark', GX, AY, 8.65, 9.0, 1.4, .5)
for sd in (-1, 1):
    qbox('sign_red', GX + sd * 8.15, AY, 5.6, 7.6, .6, .7); qbox('dark', GX + sd * 8.15, AY, 6.3, 8.6, 2.0, .4)
qbox('sign_dark', GX, AY, 5.4, 6.4, .5, 1.9)
text('gold', '金街', GX, AY + .32, 6.35, 1.4, rot=math.pi, depth=.15)
text('gold', '金街', GX, AY - .32, 6.35, 1.4, rot=0.0, depth=.15)
flush()
do_export('lm_wanda.glb')
# 碰撞（Blender 坐标），和导出时的外框中心一起写出，摆位脚本据此换成游戏坐标
sel = [o for o in bpy.context.scene.objects if o.type == 'MESH']
vs = [o.matrix_world @ v.co for o in sel for v in o.data.vertices]
cx = (min(v[0] for v in vs) + max(v[0] for v in vs)) / 2; cy = (min(v[1] for v in vs) + max(v[1] for v in vs)) / 2
json.dump({'center': [round(cx, 3), round(cy, 3)], 'height': round(max(v[2] for v in vs), 2), 'coll': [[[round(x, 2), round(y, 2)] for x, y in p] for p in COLL]},
          open(OUT + 'lm_wanda_coll.json', 'w', encoding='utf-8'))
print('碰撞多边形', len(COLL))
TR = {}
for o in sel: o.data.calc_loop_triangles(); TR[o.name] = len(o.data.loop_triangles)
print('面数大头', sorted(TR.items(), key=lambda kv: -kv[1])[:8])

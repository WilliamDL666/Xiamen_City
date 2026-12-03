# 东渡邮轮中心停靠的邮轮「鼓浪屿号」（生图建模 2026-12-03，用户反馈「邮轮中心空」）
# 依据：鼓浪屿号（星旅远洋，厦门母港）= 前 P&O「奥丽安娜号」Oriana，1995 年德国迈尔船厂建造，长 260 米、宽 32.2 米、13 层甲板，69153 总吨；
#   外形照维基共享资源 Oriana 的实景照片：全白船身和上层建筑、船中偏后一根高大的赭黄色烟囱、散步甲板两舷一排橙色救生艇、
#   船首外飘、驾驶台两翼伸出、船尾一层层往下退的阶梯甲板（「鸭尾」）。改名后的涂装没找到公开照片，船体颜色照 Oriana。
# 坐标：单位米，X = 船长方向（船首 +X），Y = 船宽，Z 朝上；原点 = 船中、水线（导出 glTF 后船首仍是 +X，和旧 assets/xmmarks/cruise.glb 一样）
# 甲板（离水线）：散步甲板 14 米（两舷 + 船首 + 船尾）；上层建筑 10 层、每层 3 米，船尾一层层退台；顶上丽都甲板 44 米（和 cruise.js 原来的
#   顶层甲板 DECK=44 同高：登船、下船、汽笛、泳池那些现成玩法的位置照样对得上；泳池、按摩池、躺椅、吧台）、船首观景台 47 米；烟囱顶 66 米。人能走：登船坡道（游戏里按码头位置现搭）→ 散步甲板 → 船尾阶梯甲板一层层上 → 丽都甲板 → 观景台
# 输出：assets/bld/cruise_ship.glb + assets/bld/cruise_ship.json（能走的甲板面、楼梯、可交互物件位置，都在船的本地坐标里，游戏 cruise_ship.js 用）
# 用法：blender -b -P tools/v2/bld/b_cruise_ship.py [-- norender]
import os, sys, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import lib

reset()
white = mat('ship_white', '#f6f6f2', .55)
hullw = mat('ship_hull', '#f2f2ee', .6)
boot = bevel(mat('ship_boot', '#1f3552', .6), 0)          # 水线带：深蓝
red = mat('ship_bottom', '#9c3a2e', .7)
win = bevel(mat('ship_win', '#2d4a66', .3, glass=True), 0)
lwin = bevel(mat('ship_lit', '#f3d6a0', .6, lit=True), 0)  # 夜里亮的窗带
teak = bevel(mat('ship_teak', '#b98a5a', .75), 0)
deckg = bevel(mat('ship_deck', '#d8dbd6', .7), 0)
rail = bevel(mat('ship_rail', '#fafafa', .5), 0)
funnel = mat('ship_funnel', '#d9a441', .5)                  # Oriana 的赭黄烟囱
black = mat('ship_black', '#26282b', .6)
boat = mat('ship_boat', '#f07a2a', .55)                     # 救生艇橙
pool = bevel(mat('ship_pool', '#3fb4d8', .15, glass=True), 0)
tile = bevel(mat('ship_tile', '#eef3f5', .5), 0)
wood = mat('ship_wood', '#8a5a36', .6)
cush = mat('ship_cushion', '#2f6fb0', .7)
glassm = glass('ship_glass', '#9cc8e2')
steel = bevel(mat('ship_steel', '#b8bec4', .4, .4), 0)
bev_all = .0

L = []    # 能走的面：{z, poly, holes}
STAIRS = []
IA = {}   # 可交互物件：名字 → [x, y, z, 朝向]


# ---------------- 船体 ----------------
def plan(s=1.0, bow=130.0, stern=-128.0, hw=16.1):
    """船体平面（船首尖、船尾圆钝）"""
    pts = []
    xs = [stern, stern + 2, stern + 6, stern + 12, -100, -60, 0, 50, 75, 95, 110, 120, bow - 4, bow]
    ws = [hw * .72, hw * .86, hw * .95, hw, hw, hw, hw, hw, hw * .96, hw * .85, hw * .65, hw * .45, hw * .2, 0]
    for x, w in zip(xs, ws): pts.append((x, -w * s))
    for x, w in reversed(list(zip(xs, ws))[:-1]): pts.append((x, w * s))
    return ccw(pts)

HULL_TOP = plan(1.0, 132, -128)
loft([(plan(.78, 124, -122), -8), (plan(.96, 129, -127), 0), (HULL_TOP, 14.0)], hullw, cap_top=True)
ring(offset(plan(.965, 129.1, -127.1), .06), plan(.96, 129, -127), -.4, 1.2, boot)          # 水线深蓝带
loft([(plan(.74, 122, -120), -8.3), (plan(.79, 124.2, -122.2), -7.9)], red, cap_top=False)
for z0 in (4.2, 7.2, 10.0, 12.4):                                                                   # 船身舷窗带
    ring(offset(plan(.99, 130, -127.6), .05), plan(.985, 129.9, -127.5), z0, z0 + .9, win)
prism(offset(HULL_TOP, -.6), 14.0, 14.08, teak)                                                # 散步甲板柚木
railing(offset(HULL_TOP, -.35), 14.08, 1.1, rail, post=2.6)

# ---------------- 上层建筑：8 层，船尾一层层退台 ----------------
XA = [-120, -115, -110, -105, -100, -94, -88, -82, -76, -70, -70]   # 第 k 层（k=1..10）的船尾端（一层层往前退，鸭尾）
XF = [102, 102, 101, 101, 100, 99, 97, 94, 90, 86]                  # 船首端
HW = [14.0, 14.0, 13.9, 13.8, 13.7, 13.6, 13.4, 13.2, 13.0, 12.8]
NL = 10
blocks = []
for k in range(NL):
    z0, z1 = 14 + 3 * k, 17 + 3 * k
    cx, hx = (XA[k] + XF[k]) / 2, (XF[k] - XA[k]) / 2
    p = rrect(cx, 0, hx, HW[k], 5, seg=4); blocks.append((p, z0, z1, k))
    prism(p, z0, z1, white)
    ring(offset(p, .05), offset(p, -.05), z0 + .9, z0 + 2.1, lwin if k % 2 else win)             # 每层一条窗带
    if k < NL - 1:                                                                              # 露出来的退台：铺柚木、外沿栏杆
        nx = XA[k + 1]
        if nx - XA[k] > 3:
            t = rrect((XA[k] + nx) / 2 + 1.5, 0, (nx - XA[k]) / 2 + 1.5, HW[k] - .4, 4, seg=3)
            prism([(max(x, XA[k] + .4), y) for x, y in t], z1, z1 + .05, teak)
            L.append({'z': z1 + .05, 'poly': [[XA[k] + .9, -HW[k] + 1.0], [nx + .3, -HW[k] + 1.0], [nx + .3, HW[k] - 1.0], [XA[k] + .9, HW[k] - 1.0]], 'name': f'退台{k + 1}'})
            railing([(XA[k] + .5, -HW[k] + .6), (XA[k] + .5, HW[k] - .6)], z1, 1.1, rail, post=2.2, closed=False)
# 驾驶台：第 6～7 层船首，两翼伸出船宽
box(96, 0, 38, 10, 32.6, 3, white); ring(offset(rrect(96, 0, 5, 16.3, 1, 2), .05), offset(rrect(96, 0, 5, 16.3, 1, 2), -.05), 39, 40.4, win)

# 散步甲板能走：船体顶减掉第一层上层建筑
L.append({'z': 14.08, 'poly': [list(p) for p in offset(HULL_TOP, -.9)], 'holes': [[list(p) for p in offset(blocks[0][0], .3)]], 'name': '散步甲板'})

# ---------------- 救生艇：两舷一排，挂在散步甲板外上方 ----------------
for s in (-1, 1):
    for i in range(10):
        x = -58 + i * 13.2
        y = s * 15.4
        cyl(x - 4.8, y, 15.6, 1.5, 9.6, boat, seg=12, axis='X'); box(x, y, 17.0, 8.6, 2.6, .5, white)
        for dx in (-3.6, 3.6): bar((x + dx, s * 13.9, 17.0), (x + dx, s * 15.6, 19.4), .25, .25, steel)

# ---------------- 丽都甲板（36 米）：泳池、按摩池、躺椅、吧台 ----------------
TZ = 44.0
topP = blocks[NL - 1][0]
prism(offset(topP, -.3), TZ, TZ + .06, deckg)
railing(offset(topP, -.35), TZ + .06, 1.1, rail, post=2.4)
# 互动点：glb 里放空节点（名字照玩法设计 docs/会话笔记/玩法设计-邮轮玩法方案.md 第六节），节点位置 = 人站的地方，
#   节点的 glTF +Z 朝玩家要看的方向；同一份也写进 cruise_ship.json 的 ia：[X, Y, Z, 看的方向角 φ]（φ 在船的 XY 平面里，0 = 朝船首 +X、π/2 = 朝左舷 +Y）
def iap(name, x, y, z, phi):
    IA[name] = [round(x, 2), round(y, 2), round(z, 2), round(phi, 4)]
    e = bpy.data.objects.new(name, None); e.empty_display_type = 'ARROWS'; e.empty_display_size = .6
    e.location = (x, y, z); e.rotation_euler = (0, 0, phi + math.pi / 2)   # Blender 的 -Y 导出后是 glTF 的 +Z：转 φ+90° 让 -Y 指向 φ
    bpy.context.scene.collection.objects.link(e)
HOLES = []
# 泳池（x -12..8、y -6..6）：白色池沿 + 蓝色水面；扶梯在船尾那头
prism(rrect(-2, 0, 11, 7, 1.5), TZ + .06, TZ + .5, tile)
prism(rrect(-2, 0, 10, 6, 1.2), TZ + .5, TZ + .52, pool)
for y in (-.5, .5): bar((-12.6, y, TZ + .06), (-12.6, y, TZ + 1.3), .06, .06, steel)
HOLES.append([[-13.2, -7.2], [9.2, -7.2], [9.2, 7.2], [-13.2, 7.2]])
iap('ia_pool', -13.9, 0, TZ + .06, 0)
for k, y in enumerate((-4.5, 4.5)):                                                            # 两个圆形按摩池
    cyl(14, y, TZ + .06, 2.2, .55, tile, seg=20); cyl(14, y, TZ + .61, 1.9, .03, pool, seg=20)
    HOLES.append([[11.6, y - 2.5], [16.4, y - 2.5], [16.4, y + 2.5], [11.6, y + 2.5]])
    iap(f'ia_hottub_{k + 1}', 14, y + (2.9 if y > 0 else -2.9), TZ + .06, -math.pi / 2 if y > 0 else math.pi / 2)
# 躺椅：泳池两侧各一排 8 张（白架 + 蓝垫，靠背朝外、脚朝泳池）
li = 0
for s_ in (-1, 1):
    for i in range(8):
        x = -15 + i * 3.4; y = s_ * 9.2; li += 1
        box(x, y, TZ + .06, .7, 1.9, .35, white); box(x, y + s_ * .55, TZ + .4, .66, .8, .12, cush); box(x, y - s_ * .35, TZ + .41, .66, 1.0, .1, cush)
        bar((x, y + s_ * .9, TZ + .4), (x, y + s_ * .75, TZ + 1.1), .66, .1, cush)
        iap(f'ia_lounger_{li}', x + .9, y, TZ + .06, -s_ * math.pi / 2)                          # 站在躺椅旁边，朝泳池看
# 吧台（x 22..30）：弧形木吧台 + 白台面 + 帆布遮阳棚 + 一排吧凳
for i in range(9):
    a_ = -math.pi / 2 + math.pi * i / 8; x, y = 26 + math.cos(a_) * 3.5, math.sin(a_) * 4.5
    box(x, y, TZ + .06, 1.6, 1.0, 1.1, wood, rz=a_ + math.pi / 2); box(x, y, TZ + 1.16, 1.8, 1.2, .08, white, rz=a_ + math.pi / 2)
    ox, oy = 26 + math.cos(a_) * 4.6, math.sin(a_) * 5.8
    if i % 2 == 0:
        cyl(ox, oy, TZ + .06, .22, .75, steel, seg=10); cyl(ox, oy, TZ + .81, .28, .08, cush, seg=12); iap(f'ia_barstool_{i // 2 + 1}', ox, oy, TZ + .06, a_ + math.pi)
box(24.5, 0, TZ + .06, 1.2, 6.0, 1.8, wood)                                                    # 吧台后面的酒柜
for x in (22, 30):
    for y in (-4, 4): cyl(x, y, TZ + .06, .1, 2.9, steel, seg=8)
box(26, 0, TZ + 2.95, 9.5, 10, .12, white)
HOLES.append([[21.6, -5.4], [30.4, -5.4], [30.4, 5.4], [21.6, 5.4]])
iap('ia_bar', 31.4, 0, TZ + .06, math.pi)
for y in (-8, 8): box(-2, y, TZ + 3.2, 20, 1.2, .06, cush)                                      # 两条遮阳帆布（泳池上方）
# 自助餐（x 34..46）：白色遮阳顶棚 + 一条取餐台（不锈钢台面、几盘菜）+ 四张圆桌和椅子
for x in (34, 46):
    for y in (-9, 9): cyl(x, y, TZ + .06, .12, 2.8, steel, seg=8)
box(40, 0, TZ + 2.86, 13, 19, .15, white)
box(44.6, 0, TZ + .06, 1.2, 12, .9, wood); box(44.6, 0, TZ + .96, 1.4, 12.2, .06, steel)
for k, c in enumerate(('#e8a33d', '#c8452c', '#7cbc52', '#f2e2c4', '#e8803a', '#b5532a')):
    box(44.6, -5 + k * 2, TZ + 1.02, .9, 1.4, .1, mat(f'ship_food{k}', c, .6))
HOLES.append([[43.8, -6.3], [45.4, -6.3], [45.4, 6.3], [43.8, 6.3]])
iap('ia_buffet', 43.1, 0, TZ + .06, 0)
ti = 0
for x in (37.2, 40.6):
    for y in (-4.2, 4.2):
        ti += 1; cyl(x, y, TZ + .06, .07, .72, steel, seg=8); cyl(x, y, TZ + .78, .6, .05, white, seg=16)
        for a_ in (0, math.pi): box(x + math.cos(a_) * .95, y, TZ + .06, .45, .45, .46, cush)
        HOLES.append([[x - .7, y - .7], [x + .7, y - .7], [x + .7, y + .7], [x - .7, y + .7]])
        iap(f'ia_table_{ti}', x, y + (1.2 if y > 0 else -1.2), TZ + .06, -math.pi / 2 if y > 0 else math.pi / 2)
# 汽笛台（cruise.js 原来的汽笛在 a = 47）
box(48.4, 0, TZ + .06, 1.0, 1.0, 1.1, mat('ship_red', '#d2382f', .5)); cyl(48.4, 0, TZ + 1.16, .18, .35, steel, seg=10)
HOLES.append([[47.8, -.6], [49, -.6], [49, .6], [47.8, .6]])
iap('ia_horn', 47.2, 0, TZ + .06, 0)
# 船尾那头：沙狐球场（右舷 −Y 侧，地上画的长条球道）+ 纪念品亭（左舷 +Y 侧）
box(-64.5, -8.6, TZ + .06, 9.0, 1.8, .02, mat('ship_court', '#2f6fb0', .7)); box(-64.5, -8.6, TZ + .08, 8.6, 1.4, .01, mat('ship_court2', '#e9edf0', .7))
iap('ia_shuffle', -69.0, -8.6, TZ + .06, 0)
box(-65.5, 8.4, TZ + .06, 3.2, 2.0, 1.05, wood); box(-65.5, 8.4, TZ + 1.11, 3.4, 2.2, .06, white)
for x in (-67, -64): cyl(x, 9.3, TZ + .06, .07, 2.6, steel, seg=8)
box(-65.5, 8.9, TZ + 2.66, 3.6, 3.0, .1, mat('ship_red', '#d2382f', .5))
HOLES.append([[-67.2, 7.3], [-63.8, 7.3], [-63.8, 9.5], [-67.2, 9.5]])
iap('ia_shop', -65.5, 6.4, TZ + .06, math.pi / 2)

# ---------------- 烟囱（x -52）+ 船首桅杆、雷达球 ----------------
FX = -52
loft([(ellipse(FX, 0, 7, 4.4, 24), TZ), (ellipse(FX + 1.5, 0, 6.2, 3.8, 24), TZ + 17), (ellipse(FX + 2.2, 0, 6.0, 3.6, 24), TZ + 22)], funnel)
loft([(ellipse(FX + 2.2, 0, 6.05, 3.65, 24), TZ + 20.5), (ellipse(FX + 2.2, 0, 6.05, 3.65, 24), TZ + 22.1)], black)
HOLES.append([[FX - 7.4, -4.8], [FX + 8.6, -4.8], [FX + 8.6, 4.8], [FX - 7.4, 4.8]])
# 观景台（船首，47 米）：丽都甲板前面加高一块；前沿两架望远镜、两张休息沙发；后墙上一块船名牌（拍照点）
OBX0, OBX1 = 62, 82
prism(rrect((OBX0 + OBX1) / 2, 0, (OBX1 - OBX0) / 2, 11.5, 4, seg=3), TZ, TZ + 3, white)
prism(rrect((OBX0 + OBX1) / 2, 0, (OBX1 - OBX0) / 2 - .3, 11.2, 4, seg=3), TZ + 3, TZ + 3.05, teak)
railing(rrect((OBX0 + OBX1) / 2, 0, (OBX1 - OBX0) / 2 - .4, 11.1, 4, seg=3), TZ + 3.05, 1.1, rail, post=2.0)
for y, nm in ((4, 'ia_scope_l'), (-4, 'ia_scope_r')):                                         # 左舷 +Y、右舷 −Y
    cyl(OBX1 - 1.4, y, TZ + 3.05, .08, 1.1, steel, seg=8); cyl(OBX1 - 1.6, y, TZ + 4.15, .14, .5, black, seg=10, axis='X')
    iap(nm, OBX1 - 2.3, y, TZ + 3.05, 0)
for k, y in enumerate((-7, 7)):                                                                 # 休息沙发（朝船首看海）
    box(70, y, TZ + 3.05, 1.0, 3.2, .45, cush); box(69.6, y, TZ + 3.5, .3, 3.2, .7, cush)
    iap(f'ia_lounge_{k + 1}', 71.0, y, TZ + 3.05, 0)
cyl(76, 0, TZ + 3.05, .35, 12, white, seg=10); sph(76, 0, TZ + 15.6, 1.4, white, seg=14); bar((76, -3, TZ + 11), (76, 3, TZ + 11), .3, .3, white)
box(61.85, -6, TZ + .8, .12, 5.0, 1.6, mat('ship_navy', '#1f3552', .5)); box(61.78, -6, TZ + 1.15, .06, 4.4, .25, mat('ship_gold', '#e3c27a', .4))   # 船名牌（字由游戏里贴：鼓浪屿号 GULANGYU）
iap('ia_photo_name', 56.5, -6, TZ + .06, 0)
L.append({'z': TZ + 3.05, 'poly': [[OBX0 + .8, -10.4], [OBX1 - 1, -10.4], [OBX1 - 1, 10.4], [OBX0 + .8, 10.4]],
          'holes': [[[68.9, -8.7], [70.6, -8.7], [70.6, -5.3], [68.9, -5.3]], [[68.9, 5.3], [70.6, 5.3], [70.6, 8.7], [68.9, 8.7]], [[75.5, -.5], [76.5, -.5], [76.5, .5], [75.5, .5]]], 'name': '观景台'})
L.append({'z': TZ + .06, 'poly': [[XA[NL - 1] + .9, -HW[NL - 1] + 1.0], [OBX0 + .2, -HW[NL - 1] + 1.0], [OBX0 + .2, HW[NL - 1] - 1.0], [XA[NL - 1] + .9, HW[NL - 1] - 1.0]], 'holes': HOLES, 'name': '丽都甲板'})

# ---------------- 楼梯：船尾一层层往上；丽都甲板 → 观景台（左舷那边）----------------
def stair(x0, x1, z0, z1, y, w=1.6, name=''):
    n = max(4, round((z1 - z0) / .25))
    for i in range(n):
        xa = x0 + (x1 - x0) * i / n; box(xa + (x1 - x0) / n / 2, y, z0, abs(x1 - x0) / n + .02, w, (z1 - z0) * (i + 1) / n, teak)
    for s2 in (-1, 1): bar((x0, y + s2 * w / 2, z0 + 1.0), (x1, y + s2 * w / 2, z1 + 1.0), .07, .07, rail)
    STAIRS.append({'a': [x0, y, z0], 'b': [x1, y, z1], 'w': w, 'name': name})
stair(-127.4, -121.0, 14.08, 17.05, 7.5, name='散步甲板→退台1')
for k in range(NL - 2):
    xa = XA[k + 1]; y = 7.5 if k % 2 else -7.5
    stair(xa - 4.6, xa + .4, 17.05 + 3 * k, 20.05 + 3 * k, y, name=f'退台{k + 1}→退台{k + 2}')
stair(XA[NL - 1] - 4.6, XA[NL - 1] + .4, 41.05, TZ + .06, 7.5 if (NL - 2) % 2 else -7.5, name=f'退台{NL - 1}→丽都甲板')
stair(OBX0 - 6.2, OBX0 + .6, TZ + .06, TZ + 3.05, 7.0, w=2.2, name='丽都甲板→观景台')
# 散步甲板：船首拍照点、船尾救生圈墙（第一层上层建筑的后墙，朝船尾）、舷梯口（左舷 +Y = 靠码头那侧，cruise.js 的廊桥也在这侧）
iap('ia_photo_bow', 124.0, 0, 14.08, 0)
for y in (-5.5, -2.5, .5, 3.5):
    cyl(-120.08, y, 15.2, .45, .1, boat, seg=16, axis='X'); cyl(-120.1, y, 15.2, .3, .12, white, seg=12, axis='X')
iap('ia_photo_ring', -125.0, -1.0, 14.08, 0)
box(-104, 16.3, 13.2, 6.0, .9, .12, steel); railing([(-107, 16.75), (-101, 16.75)], 13.32, 1.0, rail, post=1.5, closed=False)
iap('ia_gangway', -104, 14.6, 14.08, math.pi / 2)

n = finish('cruise_ship', bevel=0.0, render_views='norender' not in ARGS, elev=22)
json.dump({'说明': '鼓浪屿号（Oriana 级）甲板数据：船的本地坐标（米，X 船首、Y 船宽、Z 离水线），游戏里 x_w = c + R(face)·(X, -Y)（同 glTF）；'
                   'decks = 能走的面（poly 外框 + holes 洞，z 高度）；stairs = 楼梯（a→b 两端，w 宽）；ia = 互动点 [X, Y, Z, φ]（人站的地方 + 看的方向角，0 = 朝船首）；glb 里同名空节点，节点 glTF +Z = 看的方向',
           'len': 260, 'beam': 32.2, 'tris': n, 'decks': L, 'stairs': STAIRS, 'ia': IA},
          open(os.path.join(lib.OUT_GLB, 'cruise_ship.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('SHIP_JSON ok', len(L), 'decks', len(STAIRS), 'stairs', len(IA), 'ia', flush=True)

# 康莱德酒店（双子塔 A 塔 37F 空中大堂 / 45F 套房）家具大件套件 —— 生图建模 2026-11-30
# 一个 glb 里放好多件，每件一个空物体（名字 = 件名），子网格按材质分；游戏里 tower.js 按名字取出来摆、按材质合并
# 依据：康莱德厦门官网 / 国泰 Discovery / 福布斯旅游指南（37F 大堂弧形前台、浅木饰面、米色石材、落地窗）；
#       宝格丽上海（深色石材 + 皮革前台 + 青铜网格墙）、丽思卡尔顿芝加哥（灰色大理石柱 + 金属屏风夹着前台）、
#       安缦（独立浴缸对窗、双台盆、步入式衣帽间）—— 链接见 docs/生图建模.md 三点十六
# 用法：blender -b -P tools/v2/bld/b_conrad_kit.py [-- norender]
# 坐标：每件原点 = 占地中心、地面；正面朝 -Y（导出后朝 +Z）；单位米
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import bpy, bmesh
from mathutils import Vector, Matrix
import lib
from lib import box, cyl, sph, bar, prism, loft, mat, ellipse, rrect

lib.reset()
random.seed(7)
FONT = None
for fp in ('C:/Windows/Fonts/simhei.ttf', 'C:/Windows/Fonts/msyh.ttc'):
    if os.path.exists(fp):
        try: FONT = bpy.data.fonts.load(fp); break
        except Exception: pass

# ---------------- 材质（名字是游戏里合并的键，别随便改）----------------
STONE = mat('k_stone', '#e6dccb', .45)
MARB = mat('k_marble', '#f3efe8', .25)
OAK = mat('k_oak', '#d8b48a', .55)
WAL = mat('k_walnut', '#7a5236', .45)
BRASS = mat('k_brass', '#c9a35a', .3, .85)
DSTONE = mat('k_dstone', '#3a3330', .3)
BRONZE = mat('k_bronze', '#33281f', .45, .2)
FCREAM = mat('k_fab_cream', '#e7dccb', .95)
FNAVY = mat('k_fab_navy', '#2f4a5e', .9)
FCAMEL = mat('k_fab_camel', '#b88f5f', .9)
FWHITE = mat('k_fab_white', '#f6f3ee', .9)
BLACK = mat('k_black', '#141416', .15, .2)
PORC = mat('k_porcelain', '#f7f5f0', .2)
GLASS = lib.glass('k_glass', '#cfe6f0', .05, .3)
MIRROR = mat('k_mirror', '#c9d6dc', .05, .9)
LIT = mat('k_lit', '#fff1d6', .5, 0, 2.0, lit=True)
LETTER = mat('k_letter', '#fff3d6', .4, 0, 3.0, lit=True)
RED = mat('k_red', '#b83a32', .6)
BLUE = mat('k_blue', '#2f6fc0', .5)
LEAF = mat('k_leaf', '#4f8f45', .9)
PINK = mat('k_pink', '#e07aa0', .6)
WFLOW = mat('k_wflower', '#fbf7f2', .7)
CORAL = mat('k_coral', '#f08a6a', .6)
YEL = mat('k_yellow', '#f2c14e', .6)
WATER = mat('k_water', '#bfeaf2', .05, 0, .3)
for m, w in ((FCREAM, .035), (FNAVY, .035), (FCAMEL, .035), (FWHITE, .035), (STONE, .012), (MARB, .01), (OAK, .006), (WAL, .01), (BRASS, 0), (DSTONE, .01),
             (BRONZE, .006), (BLACK, .012), (PORC, .01), (MIRROR, 0), (LIT, 0), (LETTER, 0), (RED, .02), (BLUE, .02), (LEAF, 0), (PINK, 0), (WFLOW, 0), (CORAL, 0), (YEL, 0), (WATER, 0)):
    lib.bevel(m, w)

PIECES = []
def piece(name, at):
    def deco(fn):
        PIECES.append((name, at, fn)); return fn
    return deco

def arc(cx, cy, r, t0, t1, n):
    """圆弧点列（角度从 -Y 方向起算，t>0 往 +X）"""
    return [(cx + r * math.sin(t0 + (t1 - t0) * k / n), cy - r * math.cos(t0 + (t1 - t0) * k / n)) for k in range(n + 1)]

def prism_m(pts, z0, z1, m, M):
    """挤出多边形再整体变换（斜放的琴盖之类）"""
    bm = lib.bm_of(m); pts = lib.ccw(pts)
    lo = [bm.verts.new(M @ Vector((x, y, z0))) for x, y in pts]; hi = [bm.verts.new(M @ Vector((x, y, z1))) for x, y in pts]
    n = len(pts)
    for i in range(n): j = (i + 1) % n; bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    bm.faces.new(hi); bm.faces.new(list(reversed(lo)))

def text(s, x, y, z, size, m, depth=.02, align='CENTER'):
    """立体字（正面朝 -Y）：x 居中、z 是字的底边"""
    if not FONT: return
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.font = FONT; cu.size = size; cu.extrude = depth; cu.align_x = align; cu.resolution_u = 2
    ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); me = bpy.data.meshes.new_from_object(ev)
    me.transform(Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    bm = lib.bm_of(m); bm.from_mesh(me)
    bpy.data.objects.remove(ob); bpy.data.curves.remove(cu); bpy.data.meshes.remove(me)

def blossoms(cx, cy, z, r, n, cols, s=.07, seg=8, squash=.8):
    for k in range(n):
        a = random.random() * math.tau; u = random.random() ** .6; h = random.random()
        sph(cx + math.cos(a) * r * u, cy + math.sin(a) * r * u, z + (1 - u) * r * .7 + h * .05, s * (.75 + random.random() * .5), cols[k % len(cols)], seg=seg, sz=squash)


# =============================== 37F 空中大堂 ===============================
@piece('desk', (0, 0))
def _desk():
    """弧形接待台：弦长 8 米、深 0.8 米、高 1.12 米；正面（客人那面）凸向 -Y。米色石材台身 + 竖向橡木格栅 + 铜腰线 + 白云石台面；里面一圈 0.75 米高工作台、三台电脑"""
    R0, R1, CY, T = 9.0, 8.2, 8.6, math.asin(4 / 9)
    o = arc(0, CY, R0, -T, T, 40); i = arc(0, CY, R1, -T, T, 40)
    prism([(x, y) for x, y in arc(0, CY, R0 - .06, -T, T, 40)] + list(reversed(i)), 0, .1, DSTONE)
    prism(o + list(reversed(i)), .1, 1.0, STONE)
    oo = arc(0, CY, R0 + .03, -T, T, 40); prism(oo + list(reversed(arc(0, CY, R0 - .02, -T, T, 40))), .97, 1.03, BRASS)
    prism(arc(0, CY, R0 + .07, -T - .006, T + .006, 40) + list(reversed(arc(0, CY, R1 - .05, -T - .006, T + .006, 40))), 1.03, 1.12, MARB)
    n = 46
    for k in range(n + 1):
        t = -T + 2 * T * k / n; px, py = math.sin(t) * (R0 + .025), CY - math.cos(t) * (R0 + .025)
        box(px, py, .14, .055, .05, .8, OAK, rz=t)
    w0 = arc(0, CY, R1, -T + .02, T - .02, 30); w1 = arc(0, CY, R1 - .5, -T + .02, T - .02, 30)
    prism(w0 + list(reversed(w1)), .72, .76, WAL)
    for t in (-.28, 0, .28):
        px, py = math.sin(t) * (R1 - .25), CY - math.cos(t) * (R1 - .25)
        box(px, py, .76, .5, .03, .34, BLACK, rz=t); box(px, py + .06, .76, .08, .08, .12, BLACK, rz=t)
        box(px + math.sin(t) * 0, py - .2, .76, .4, .14, .02, BLACK, rz=t)
    for s in (-1, 1):                                        # 两头竖着的铜收口
        t = s * T; px, py = math.sin(t) * (R0 + R1) / 2, CY - math.cos(t) * (R0 + R1) / 2
        box(px, py, .1, .06, .86, 1.0, BRASS, rz=t)

@piece('backdrop', (0, 6))
def _backdrop():
    """前台背景墙：10 米宽、4.6 米高的米色洞石墙（浅竖缝），中间一块深青铜面板 + 铜框，上面「CONRAD」「康莱德酒店」发光字；顶上一道灯槽"""
    W, H, D = 10, 4.6, .3
    box(0, 0, 0, W, D, H, STONE)
    for k in range(1, 20):
        x = -W / 2 + k * W / 20
        if abs(x) < 3.3: continue
        box(x, -D / 2 - .004, .05, .02, .01, H - .1, OAK)
    box(0, -D / 2 - .03, 1.7, 6.6, .06, 2.3, BRASS)
    box(0, -D / 2 - .05, 1.75, 6.5, .06, 2.2, BRONZE)
    text('CONRAD', 0, -D / 2 - .09, 2.85, .62, LETTER, .025)
    text('康莱德酒店', 0, -D / 2 - .09, 2.12, .4, LETTER, .02)
    box(0, -D / 2 - .09, 2.68, 2.4, .02, .015, BRASS)
    box(0, -D / 2 - .06, H - .2, W - .2, .12, .06, LIT)
    box(0, -D / 2 - .08, H - .26, W - .1, .16, .06, STONE)
    box(0, -D / 2 - .02, 0, W, .04, .12, DSTONE)
    for s in (-1, 1):                                        # 两侧铜竖线
        box(s * 3.55, -D / 2 - .01, .12, .04, .03, H - .4, BRASS)

@piece('podium', (12, 0))
def _podium():
    """礼宾台：1.6 米宽、圆头胡桃木台身 + 铜腰线 + 石材台面，台上一盏小台灯，正面「礼宾部」铜字"""
    pts = rrect(0, 0, .8, .32, .3, 6)
    prism(lib.offset(pts, -.05), 0, .08, DSTONE); prism(pts, .08, 1.02, WAL)
    prism(lib.offset(pts, .015), .94, .98, BRASS); prism(lib.offset(pts, .05), 1.02, 1.08, MARB)
    text('礼宾部', 0, -.335, .55, .17, BRASS, .012)
    cyl(.5, .05, 1.08, .07, .03, BRASS, 16); cyl(.5, .05, 1.08, .012, .35, BRASS, 8); cyl(.5, .05, 1.36, .1, .16, FCREAM, 16, r2=.07)
    box(-.35, .05, 1.08, .3, .22, .02, WAL); box(-.35, .05, 1.1, .24, .16, .005, FWHITE)

@piece('cart', (14.5, 0))
def _cart():
    """黄铜「鸟笼」行李车：红地毯底盘、四个万向轮、两侧拱形铜框 + 顶上挂衣杆，车上两个箱子一个帽盒一个挂衣袋"""
    box(0, 0, .14, 1.12, .62, .08, BRASS); box(0, 0, .22, 1.04, .54, .02, RED)
    for x in (-.46, .46):
        for y in (-.22, .22):
            cyl(x, y, .02, .015, .12, BRASS, 6); cyl(x, y, 0, .065, .05, BLACK, 12, axis='X')
    for x in (-.54, .54):                                    # 两侧拱框：两根竖杆 + 顶上圆拱
        pts = [(x, -.26, .22), (x, -.26, 1.55)] + [(x, -.26 * math.cos(a), 1.55 + .26 * math.sin(a)) for a in [k / 6 * math.pi for k in range(1, 6)]] + [(x, .26, 1.55), (x, .26, .22)]
        for p, q in zip(pts, pts[1:]): bar(p, q, .03, .03, BRASS)
        bar((x, -.26, .7), (x, .26, .7), .025, .025, BRASS)
    bar((-.54, 0, 1.81), (.54, 0, 1.81), .035, .035, BRASS)
    box(-.18, -.04, .24, .62, .26, .44, BLUE); box(.26, .02, .24, .44, .24, .36, RED); box(-.12, -.02, .68, .46, .22, .3, BLACK)
    cyl(.28, 0, .6, .15, .2, FCAMEL, 16)
    box(.1, 0, 1.0, .5, .08, .78, FNAVY); bar((.1, 0, 1.78), (.1, 0, 1.81), .01, .01, BRASS)

@piece('flowers', (17.5, 0))
def _flowers():
    """大堂中心花艺：直径 1.8 米白云石圆桌（青铜鼓形底座）+ 白瓷大花瓶 + 一大团粉白珊瑚色花 + 几枝高高的白兰"""
    cyl(0, 0, 0, .55, .05, DSTONE, 32); cyl(0, 0, .05, .42, .68, BRONZE, 32, r2=.36); cyl(0, 0, .73, .92, .06, MARB, 48)
    cyl(0, 0, .79, .2, .5, PORC, 24, r2=.3); cyl(0, 0, 1.29, .3, .04, PORC, 24, r2=.27)
    sph(0, 0, 1.45, .55, LEAF, seg=12, sz=.55)
    blossoms(0, 0, 1.45, .62, 46, [PINK, WFLOW, CORAL, PINK, WFLOW], s=.085)
    for k in range(7):
        a = k / 7 * math.tau + .3; r = .18 + .1 * (k % 2); h = 2.0 + .25 * (k % 3)
        top = (math.cos(a) * r * 1.6, math.sin(a) * r * 1.6, h); bar((math.cos(a) * .1, math.sin(a) * .1, 1.35), top, .014, .014, LEAF)
        for j in range(3): sph(top[0] * (1 - j * .06), top[1] * (1 - j * .06), h - j * .12, .045, WFLOW, seg=8)
    for k in range(10):                                       # 桌上散几片花瓣、两个小烛台
        a = random.random() * math.tau; sph(math.cos(a) * .7, math.sin(a) * .7, .795, .03, PINK, seg=6, sz=.3)
    for a in (.8, 3.9): cyl(math.cos(a) * .55, math.sin(a) * .55, .79, .05, .14, BRASS, 12); cyl(math.cos(a) * .55, math.sin(a) * .55, .93, .03, .05, LIT, 10)

@piece('urn', (20, 0))
def _urn():
    """落地花缸：前台两头、电梯厅用"""
    cyl(0, 0, 0, .26, .06, DSTONE, 24); loft([(ellipse(0, 0, .26, .26, 24), .06), (ellipse(0, 0, .4, .4, 24), .45), (ellipse(0, 0, .36, .36, 24), .85), (ellipse(0, 0, .32, .32, 24), .9)], STONE, cap_top=True)
    box(0, 0, .85, .02, .02, .02, STONE)
    sph(0, 0, .98, .3, LEAF, seg=10, sz=.5)                  # 叶子压在缸口，上面是花（远看别像一团绿球）
    blossoms(0, 0, 1.02, .4, 30, [WFLOW, PINK, WFLOW, CORAL], s=.085, squash=.9)
    for k in range(9):                                        # 高低错落的白兰 / 蝴蝶兰枝
        a = k / 9 * math.tau + .2; r = .22 + .12 * (k % 3); h = 1.6 + .22 * (k % 4)
        bar((math.cos(a) * .05, math.sin(a) * .05, 1.0), (math.cos(a) * r, math.sin(a) * r, h), .012, .012, LEAF)
        for j in range(3): sph(math.cos(a) * r * (1 - j * .1), math.sin(a) * r * (1 - j * .1), h - j * .11, .045, (WFLOW, PINK)[k % 2], seg=8)

@piece('sofa3', (0, -5))
def _sofa3():
    """三人沙发：2.4 米宽，胡桃木低底座、米白坐垫、圆润扶手、背上三个靠垫（藏蓝 / 驼色）"""
    box(0, 0, 0, 2.3, .86, .1, WAL)
    for k in range(3): box(-.76 + k * .76, -.05, .1, .74, .74, .26, FCREAM)
    box(0, .32, .1, 2.3, .24, .76, FCREAM)
    for s in (-1, 1): box(s * 1.08, 0, .1, .2, .86, .56, FCREAM)
    for k, m in enumerate((FNAVY, FCAMEL, FNAVY)): box(-.72 + k * .72, .14, .36, .46, .14, .4, m, rz=(k - 1) * .06)
    for s in (-1, 1): cyl(s * .95, -.18, .36, .09, .55, FCAMEL, 16, axis='Y', rot=0)

@piece('arm', (3.2, -5))
def _arm():
    """扶手椅：驼色皮面、铜脚、圆背"""
    for x in (-.32, .32):
        for y in (-.3, .3): cyl(x, y, 0, .022, .14, BRASS, 8, r2=.016)
    box(0, 0, .14, .8, .76, .3, FCAMEL); box(0, .28, .14, .8, .2, .66, FCAMEL)
    for s in (-1, 1): box(s * .36, 0, .14, .14, .76, .44, FCAMEL)
    box(0, .14, .44, .44, .12, .3, FCREAM)

@piece('ctable', (5.2, -5))
def _ctable():
    """椭圆茶几：白云石面 + 铜圈底座，上面两本书一个小果盘"""
    cyl(0, 0, 0, .5, .03, BRASS, 32); loft([(ellipse(0, 0, .5, .3, 32), .03), (ellipse(0, 0, .44, .26, 32), .36)], BRASS, cap_top=True)
    prism(ellipse(0, 0, .7, .4, 40), .36, .41, MARB)
    box(-.25, .05, .41, .3, .22, .04, FNAVY); box(-.24, .05, .45, .26, .2, .035, RED)
    cyl(.28, -.02, .41, .12, .05, PORC, 20, r2=.14); [sph(.28 + math.cos(a) * .05, -.02 + math.sin(a) * .05, .48, .04, (YEL, CORAL)[k % 2], seg=8) for k, a in enumerate((0, 2.1, 4.2))]


# =============================== 45F 套房 ===============================
@piece('bed', (0, -10))
def _bed():
    """特大床：2 米宽，整面竖格软包床头（2.8 米宽、1.4 米高，胡桃木外框），白床品 + 米色被子 + 藏蓝床旗，四个枕头"""
    box(0, 1.12, 0, 2.8, .14, 1.42, WAL)
    for k in range(6): box(-1.15 + k * .46, 1.03, .12, .42, .1, 1.2, FCREAM)
    box(0, 0, 0, 2.06, 2.16, .32, WAL); box(0, -.02, .32, 2.0, 2.06, .24, FWHITE)
    box(0, -.32, .5, 2.08, 1.5, .1, FCREAM); box(0, -.82, .58, 2.1, .42, .035, FNAVY)
    for x in (-.5, .5): box(x, .78, .56, .82, .3, .22, FWHITE, rz=0)
    for x in (-.45, .45): box(x, .6, .58, .6, .16, .32, FNAVY)
    box(0, .5, .6, .5, .14, .24, FCAMEL)

@piece('bench', (3.2, -10))
def _bench():
    """床尾凳：藏蓝软包 + 细铜脚"""
    for x in (-.72, .72):
        for y in (-.17, .17): cyl(x, y, 0, .02, .3, BRASS, 8)
    box(0, 0, .3, 1.6, .42, .15, FNAVY); box(0, 0, .29, 1.62, .44, .015, BRASS)

@piece('nstand', (4.8, -10))
def _nstand():
    """床头柜 + 台灯"""
    box(0, 0, 0, .56, .46, .56, WAL); box(0, -.231, .3, .4, .01, .015, BRASS); box(0, 0, .56, .58, .48, .03, MARB)
    cyl(.08, .05, .59, .09, .04, BRASS, 16); cyl(.08, .05, .59, .015, .36, BRASS, 8); cyl(.08, .05, .9, .16, .2, FCREAM, 20, r2=.11)
    box(-.14, -.04, .59, .2, .14, .04, FCAMEL)

@piece('chaise', (6.6, -10))
def _chaise():
    """贵妃椅：米白软垫、一头翘起靠背、胡桃木脚、一个圆枕"""
    for x in (-.28, .28):
        for y in (-.75, .75): cyl(x, y, 0, .025, .12, WAL, 8)
    box(0, 0, .12, .72, 1.75, .26, FCREAM)
    loft([([(-.36, .55), (.36, .55), (.36, .9), (-.36, .9)], .38), ([(-.36, .65), (.36, .65), (.36, .9), (-.36, .9)], .62), ([(-.36, .78), (.36, .78), (.36, .9), (-.36, .9)], .8)], FCREAM)
    cyl(0, .5, .48, .1, .6, FNAVY, 16, axis='X')
    for x in (-.3, .3): cyl(x - .0, .5, .48, .1, .02, BRASS, 16, axis='X')

@piece('tub', (9.5, -10))
def _tub():
    """独立浴缸：椭圆白瓷缸（1.8 米长），缸里放好水，后头一根落地铜龙头，边上一个木凳放毛巾和蜡烛"""
    E = lambda a, b, z: (ellipse(0, 0, a, b, 40), z)
    loft([E(.34, .76, 0), E(.42, .86, .28), E(.45, .9, .56), E(.45, .9, .6), E(.38, .83, .6), E(.36, .8, .4), E(.3, .68, .12)], PORC, cap_top=True)
    prism(ellipse(0, 0, .355, .79, 40), .44, .445, WATER)
    cyl(0, 1.08, 0, .1, .03, BRASS, 16); cyl(0, 1.08, .03, .025, .95, BRASS, 10)
    bar((0, 1.08, .98), (0, .9, .98), .03, .03, BRASS); bar((0, .9, .98), (0, .86, .9), .025, .025, BRASS)
    for x in (-.06, .06): cyl(x, 1.08, .78, .025, .05, BRASS, 8, axis='X')
    cyl(.75, .3, 0, .2, .45, OAK, 20); cyl(.75, .3, .45, .2, .03, WAL, 20)
    for k in range(3): cyl(.7 + (k % 2) * .1, .24 + k * .06, .48 + (k // 2) * .1, .05, .2, FWHITE, 12, axis='X')
    cyl(.82, .38, .48, .035, .08, PORC, 12); cyl(.82, .38, .56, .012, .02, LIT, 6)

@piece('vanity', (13, -10))
def _vanity():
    """双台盆：2.4 米宽悬挂胡桃木柜 + 白云石台面 + 两个白瓷碗盆 + 墙出水铜龙头；后面两面圆镜（铜框、背后一圈暖光），台上几瓶洗漱用品"""
    box(0, 0, .18, 2.4, .56, .64, WAL)
    for x in (-.6, .6): box(x, -.282, .5, .9, .01, .012, BRASS)
    box(0, 0, .82, 2.46, .6, .05, MARB); box(0, .29, .87, 2.46, .03, .25, MARB)
    for x in (-.6, .6):
        cyl(x, -.04, .87, .15, .13, PORC, 24, r2=.21); cyl(x, -.04, 1.0, .19, .006, WATER, 24)
        bar((x, .3, 1.18), (x, .14, 1.18), .025, .025, BRASS); cyl(x - .12, .3, 1.12, .025, .03, BRASS, 8, axis='Y')
        cyl(x, .33, 1.6, .45, .02, LIT, 32, axis='Y'); cyl(x, .31, 1.6, .41, .03, BRASS, 32, axis='Y'); cyl(x, .275, 1.6, .38, .012, MIRROR, 32, axis='Y')   # axis='Y' 的圆柱是从 y 往 -y（朝前）长的：镜面要比铜框更靠前
    for k, (x, m) in enumerate(((-.05, PORC), (.05, FCAMEL), (.12, PORC))): cyl(x, .1, .87, .03, .12 + k * .03, m, 10)
    box(0, -.1, .87, .26, .18, .03, FWHITE); box(0, -.1, .9, .22, .14, .03, FWHITE)

@piece('wardrobe', (0, -14))
def _wardrobe():
    """开放式衣柜（衣帽间墙面柜）：3 米宽、2.6 米高胡桃木框、浅橡木背板，左边挂衬衫、中间叠放衣服的层板、右边挂长外套，底下一排鞋，顶上一道灯带"""
    W, D, H = 3.0, .6, 2.6
    box(0, D / 2 - .02, 0, W, .04, H, OAK)
    for x in (-W / 2, -.5, .5, W / 2): box(x, 0, 0, .05, D, H, WAL)
    box(0, 0, H - .05, W + .05, D, .05, WAL); box(0, 0, 0, W + .05, D, .08, WAL); box(0, 0, .42, W, D, .03, WAL)
    box(0, -.2, H - .14, W - .1, .04, .03, LIT)
    cols = [FWHITE, BLUE, FCREAM, FNAVY, RED, FWHITE, FCAMEL, BLUE]
    for k in range(8):                                        # 左格：衬衫
        x = -1.42 + k * .11; bar((-1.45, 0, 2.2), (-.55, 0, 2.2), .02, .02, BRASS) if k == 0 else None
        box(x + .04, 0, 1.45, .035, .42, .72, cols[k])
    for r in range(4):                                        # 中格：层板 + 叠好的衣服
        z = .45 + r * .5; box(0, 0, z, .95, D - .04, .025, WAL)
        for j in range(3): box(-.3 + j * .3, -.02, z + .025, .26, .32, .08 + .04 * ((r + j) % 2), [FCREAM, FNAVY, RED, FCAMEL, FWHITE][(r * 3 + j) % 5])
    bar((.55, 0, 2.2), (1.45, 0, 2.2), .02, .02, BRASS)
    for k in range(5): box(.65 + k * .17, 0, .95, .06, .46, 1.2, [FCAMEL, FNAVY, BLACK, FCREAM, FCAMEL][k])
    for k in range(9):                                        # 底下一排鞋
        x = -1.35 + k * .32
        if abs(x) < .55: continue
        for d in (-.05, .05): box(x + d, -.05, .1, .08, .26, .09, [BLACK, FCAMEL, RED, WAL][k % 4])
    box(0, -.02, .1, .9, .5, .3, WAL); box(0, -.27, .23, .8, .01, .012, BRASS)

@piece('island', (4, -14))
def _island():
    """衣帽间中岛：胡桃木抽屉柜 + 玻璃顶展示格（里面手表、首饰盒、墨镜），石材收边"""
    box(0, 0, 0, 1.6, .8, .1, DSTONE); box(0, 0, .1, 1.6, .8, .66, WAL)
    for z in (.32, .54):
        for s in (-1, 1): box(0, s * .401, z, 1.2, .01, .012, BRASS)
    box(0, 0, .76, 1.66, .86, .04, MARB); box(0, 0, .8, 1.46, .66, .02, FNAVY)
    for k in range(5):
        x = -.55 + k * .27; cyl(x, -.1, .82, .04, .015, BRASS, 16); box(x, .15, .82, .14, .1, .05, [RED, BLACK, FCAMEL, BRASS, FWHITE][k])
    box(0, 0, .9, 1.5, .7, .01, GLASS)
    for x in (-.75, .75):
        for y in (-.35, .35): box(x, y, .8, .02, .02, .1, BRASS)

@piece('piano', (8, -14))
def _piano():
    """三角钢琴（亮黑）：琴身曲线、斜撑起来的琴盖、白键黑键、三条腿、琴凳"""
    sh = [(-.74, -.75), (.74, -.75), (.74, .1)]
    for k in range(1, 13):
        t = k / 12; sh.append((.74 - t * .55 - math.sin(t * math.pi) * .12, .1 + t * 1.0))
    sh += [(-.24, 1.15), (-.58, 1.0), (-.74, .6)]
    prism(sh, .62, .94, BLACK)
    hx = .74; M = Matrix.Translation((-hx, 0, .95)) @ Matrix.Rotation(-.55, 4, 'Y') @ Matrix.Translation((hx, 0, 0))
    prism_m([(x, y) for x, y in sh if True], 0, .02, BLACK, M)
    bar((.55, .2, .95), (.6, .2, 1.68), .02, .02, BLACK)
    box(0, -.9, .68, 1.48, .3, .08, BLACK); box(0, -.92, .76, 1.4, .24, .02, PORC)
    for k in range(36):
        if k % 7 in (2, 6): continue
        box(-.68 + k * .038 + .019, -.87, .78, .02, .14, .02, BLACK)
    for x, y in ((-.6, -.6), (.6, -.6), (-.1, .95)): cyl(x, y, 0, .06, .62, BLACK, 12, r2=.045)
    box(0, -1.45, 0, .8, .34, .48, BLACK); box(0, -1.45, .48, .8, .34, .05, FCAMEL)

@piece('winecab', (11, -14))
def _winecab():
    """玻璃门酒柜：胡桃木框、背后暖光，里面一格格横放的酒瓶"""
    W, D, H = 1.6, .45, 2.2
    box(0, .2, 0, W, .04, H, LIT)
    for x in (-W / 2, 0, W / 2): box(x, 0, 0, .05, D, H, WAL)
    box(0, 0, 0, W, D, .1, WAL); box(0, 0, H - .06, W + .04, D + .02, .06, WAL)
    for r in range(9):
        z = .2 + r * .21
        for c in range(7):
            x = -.72 + c * .21 + (.0 if c < 3.5 else .0)
            if abs(x) < .06: continue
            cyl(x, -.15, z, .04, .34, (RED, BLACK, LEAF)[(r + c) % 3], 8, axis='Y')
    for s in (-1, 1): box(s * W / 4, -D / 2, .1, W / 2 - .06, .015, H - .17, GLASS); box(s * .06, -D / 2 - .03, 1.0, .02, .03, .3, BRASS)


# =============================== 生成 ===============================
for name, (ax, ay), fn in PIECES:
    fn()
    objs = lib.build(.015, 40)
    emp = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(emp); emp.location = (ax, ay, 0)
    for o in objs: o.name = f'{name}__{o.data.materials[0].name}'; o.parent = emp

n = lib.tri_count(); fp = lib.export('conrad_kit')
print(f'EXPORTED conrad_kit tris={n} -> {fp}', flush=True)
dg = bpy.context.evaluated_depsgraph_get()
for name, _, _ in PIECES:
    t = 0
    for ob in bpy.data.objects[name].children:
        e = ob.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); t += len(me.loop_triangles); e.to_mesh_clear()
    print(f'PIECE {name} tris={t}', flush=True)
if 'norender' not in lib.ARGS:
    for o in lib.render('conrad_kit', views=('front',), elev=32, res=(1600, 1100)): print('RENDERED', o, flush=True)

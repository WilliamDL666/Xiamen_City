# 居民楼 R10 · 楼顶和立面小件合集（12 个独立小件，随机撒到 R01–R06 的屋顶和立面上）
# 依据：
#   1. README_居民楼.md「R10 小件的特殊要求」：每个小件一个独立物体，名字 p_英文名，每个 300–1500 三角面
#   2. 提示词（居民楼生图提示词.md R10）+ 生成参考图 R10_楼顶立面小件.png（3 行 × 4 个）
# 原点约定（游戏里直接摆）：
#   · 贴墙的小件（p_cage 防盗网、p_ac 空调外机、p_ac_grille 空调格栅、p_shutter 卷帘门）：原点在贴墙那一面的中心，
#     （指主体——笼子、机身、格栅罩、帘面——贴墙面的中心，下面的支架角码往下伸出）；贴墙面就是 y = 0 平面，小件往 -Y（正面）伸出；导出 glTF 后贴墙面朝 -Z、正面朝 +Z
#   · 其余（水箱、水塔、太阳能、铁皮棚、晾衣竿、楼梯间、两种栏杆）：原点在底面中心，z = 0 是底面
#   · 两种栏杆的长度方向是 X，正面朝 -Y
# 导出时 12 个小件沿 X 排成一排（assets/bld/res_r10.glb，物体 location 就是摆放位置，网格本身以原点为中心）；
#   渲染对照图时临时摆成和参考图一样的 3 × 4
# 刻意不同：参考图每个小件下面那块砖墙 / 瓷砖底座是展示台，不做（小件要贴到别的楼上）；
#   防盗网窗笼里那扇窗不做（窗是楼自己的）
# 用法：blender -b -P tools/v2/bld/b_res_r10.py      （建模、导出、渲染 res_r10_front.png）
#       python tools/v2/bld/b_res_r10.py              （系统 Python：拼「参考图 | 渲染」对照图 docs/img/bld/res_r10_对照.jpg）
import sys, os, math

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))

try:
    import bpy
except ImportError:                                   # ---------------- 系统 Python：拼对照图
    from PIL import Image
    ref = Image.open(os.path.join(ROOT, '参考图', '生成参考_居民楼', 'R10_楼顶立面小件.png')).convert('RGB')
    im = Image.open(os.path.join(ROOT, 'docs', 'img', 'bld', 'res_r10_front.png')).convert('RGBA')
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im); im = bg.convert('RGB')
    bb = Image.eval(im.convert('L'), lambda v: 255 if v < 250 else 0).getbbox()
    if bb: im = im.crop(bb)
    H = 820
    ref.thumbnail((1400, H)); im.thumbnail((1400, H - 40))
    out = Image.new('RGB', (ref.width + im.width + 60, H), 'white')
    out.paste(ref, (20, (H - ref.height) // 2)); out.paste(im, (ref.width + 40, (H - im.height) // 2))
    fp = os.path.join(ROOT, 'docs', 'img', 'bld', 'res_r10_对照.jpg'); out.save(fp, quality=88); print(fp)
    sys.exit(0)

import bmesh
sys.path.insert(0, HERE)
import lib
from lib import bevel, box, bar, cyl, sph, mat, glass, P
from mathutils import Vector, Matrix

lib.reset()

steel = bevel(mat('steel_r10', '#c3cbd1', .35, .55), 0)            # 不锈钢（防盗网、水塔、支架）
steel_dk = bevel(mat('steeldk_r10', '#8e979f', .45, .4), 0)        # 深一点的钢（角码、底座）
whiteb = bevel(mat('white_r10', '#f4f2ec', .5), .03)               # 白色大件（空调、水箱外壳），小倒角
white0 = bevel(mat('white0_r10', '#f4f2ec', .5), 0)                # 白色小件（管子、宝瓶）
dark = bevel(mat('dark_r10', '#454c54', .6), 0)                    # 风扇格栅、缝
alu = bevel(mat('alu_r10', '#c9ced3', .45, .3), 0)                 # 铝百叶
concrete = bevel(mat('concrete_r10', '#bdb9b1', .9), .04)          # 水泥水箱
solar_b = bevel(mat('solarblue_r10', '#2f62b5', .3, .2), 0)        # 太阳能集热管
blue = bevel(mat('blue_r10', '#4a8bd4', .6, .1), .02)              # 铁皮棚墙
blue_l = bevel(mat('bluel_r10', '#6aa7e6', .55, .1), 0)            # 铁皮棚顶、瓦楞
blue_r = bevel(mat('bluer_r10', '#4a8bd4', .6, .1), 0)             # 棚顶瓦楞筋（和墙同色，不倒角）
grey = bevel(mat('grey_r10', '#c7cacd', .6), 0)                    # 门、卷帘
grey_dk = bevel(mat('greydk_r10', '#8f959a', .6), 0)
cream = bevel(mat('cream_r10', P['cream'], .75), .03)              # 楼梯间墙
roof_p = bevel(mat('roofp_r10', '#d9826a', .8), .03)               # 楼梯间顶（砖红压顶）
iron = bevel(mat('iron_r10', '#4a525c', .5, .3), 0)                # 铁艺栏杆
glassm = bevel(glass('glass_r10', '#8ec5ea'), 0)
CLOTH = [bevel(mat(f'cloth{i}_r10', c, .8), 0) for i, c in enumerate(('#f6f6f2', '#f4cf3c', '#f29bb5', '#8fb8ec', '#5cbf6c', '#ee6a52'))]


def tube(p, q, r, m, seg=8):
    """任意方向的圆管（p → q）"""
    p, q = Vector(p), Vector(q); d = q - p; L = d.length
    rot = d.normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
    bmesh.ops.create_cone(lib.bm_of(m), cap_ends=True, segments=seg, radius1=r, radius2=r, depth=L, matrix=Matrix.Translation((p + q) / 2) @ rot)


def ring_bars(c, r, axis_u, axis_v, n, w, m):
    """竖直平面里的一圈多边形杆（铁艺圈）：c 圆心，axis_u / axis_v 平面内两个方向"""
    pts = [c + axis_u * math.cos(k / n * math.tau) * r + axis_v * math.sin(k / n * math.tau) * r for k in range(n + 1)]
    for a, b in zip(pts, pts[1:]): bar(a, b, w, w, m)


def baluster(x, y, z, h, m, seg=8):
    """宝瓶（车削）：底座方块由调用方做"""
    bm = lib.bm_of(m); prof = ((.07, 0), (.11, .12), (.13, .32), (.09, .5), (.055, .66), (.075, .8), (.08, 1.0)); rings = []
    for r, f in prof:
        rings.append([bm.verts.new((x + math.cos(k / seg * math.tau) * r, y + math.sin(k / seg * math.tau) * r, z + f * h)) for k in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg):
            k2 = (k + 1) % seg; bm.faces.new((a[k], a[k2], b[k2], b[k]))


# ---------------------------------------------------------------- 12 个小件（各自以原点为中心建）
def p_cage():
    """不锈钢防盗网窗笼：1.5 宽 × 1.4 高 × 0.45 外挑，下面两根斜撑"""
    W, H, D = 1.5, 1.4, .45; hw, hh = W / 2, H / 2; t = .035
    for x in (-hw, hw):                                                      # 四根角柱
        for y in (-D, -.02): bar((x, y, -hh), (x, y, hh), t * 1.3, t * 1.3, steel)
    for z in (-hh, hh):                                                      # 前框上下
        bar((-hw, -D, z), (hw, -D, z), t * 1.3, t * 1.3, steel)
    for k in range(1, 7):                                                    # 前面竖杆
        x = -hw + W * k / 7; bar((x, -D, -hh), (x, -D, hh), t, t, steel)
    for z in (-.15, .3):                                                     # 前面横杆
        bar((-hw, -D, z), (hw, -D, z), t, t, steel)
    for x in (-hw, hw):                                                      # 两侧：上下 + 中间横杆
        for z in (-hh, -.15, .3, hh): bar((x, -D, z), (x, -.02, z), t, t, steel)
    for x in (-.45, 0, .45):                                                 # 顶上往回的杆
        bar((x, -D, hh), (x, -.02, hh), t, t, steel)
        bar((x, -D, -hh), (x, -.02, -hh), t, t, steel)
    for x in (-hw + .15, hw - .15):                                          # 下面两根斜撑 + 贴墙角码
        bar((x, -D + .03, -hh), (x, -.02, -hh - .32), .05, .05, steel_dk)
        box(x, -.015, -hh - .42, .14, .03, .2, steel_dk)
    for x in (-hw, hw):
        for z in (-hh, hh): box(x, -.015, z - .07, .12, .03, .14, steel_dk)


def p_ac():
    """白色空调外机 + 角码支架 + 侧面一根白管"""
    box(0, -.27, -.28, .82, .3, .56, whiteb)
    cyl(-.12, -.42, 0, .23, .012, white0, seg=20, axis='Y')                  # 风扇圈
    cyl(-.12, -.432, 0, .2, .01, dark, seg=20, axis='Y')                     # 风扇黑格栅
    for a in (0, math.pi / 2, math.pi / 4, -math.pi / 4):                     # 格栅十字筋
        dx, dz = math.cos(a) * .2, math.sin(a) * .2
        bar((-.12 - dx, -.445, -dz), (-.12 + dx, -.445, dz), .025, .015, white0)
    cyl(-.12, -.45, 0, .05, .02, white0, seg=10, axis='Y')
    for z in (-.18, -.13, -.08):                                             # 右边一小块百叶
        box(.27, -.425, z, .2, .01, .025, dark)
    for x in (-.32, .32):                                                    # 支架：横杆 + 斜撑 + 贴墙板
        bar((x, -.02, -.31), (x, -.45, -.31), .05, .05, steel_dk)
        bar((x, -.4, -.31), (x, -.02, -.62), .045, .045, steel_dk)
        box(x, -.015, -.68, .1, .03, .42, steel_dk)
    tube((.41, -.22, .12), (.47, -.22, .12), .035, white0)                   # 管：出机身 → 往上 → 拐进墙
    tube((.47, -.22, .12), (.47, -.22, .45), .035, white0)
    tube((.47, -.22, .45), (.47, 0, .45), .035, white0)
    sph(.47, -.22, .12, .036, white0, seg=6); sph(.47, -.22, .45, .036, white0, seg=6)


def p_ac_grille():
    """空调机位：铝合金百叶格栅罩（前面 7 片、两侧各 5 片斜百叶），里面露一点空调"""
    W, H, D = 1.0, .85, .55; hw, hh = W / 2, H / 2
    box(0, -.3, -.25, .74, .28, .5, white0)                                  # 里面的空调
    cyl(-.1, -.44, 0, .17, .01, dark, seg=12, axis='Y')
    for x in (-hw, hw):                                                      # 四根角框
        for y in (-D, -.03): box(x, y, -hh, .05, .05, H, alu)
    box(0, -D / 2 - .015, hh, W + .05, D + .02, .04, alu)                    # 顶板
    box(0, -D / 2 - .015, -hh - .04, W + .05, D + .02, .04, alu)             # 底板
    s, c = math.sin(.6), math.cos(.6)
    for k in range(7):                                                       # 前面斜百叶
        z = -hh + .08 + k * (H - .16) / 6
        bar((-hw, -D, z), (hw, -D, z), .13, .015, alu, up=(0, -s, c))
    for x in (-hw, hw):
        for k in range(5):                                                   # 两侧斜百叶
            z = -hh + .1 + k * (H - .2) / 4
            bar((x, -D, z), (x, -.03, z), .12, .015, alu, up=(-s if x < 0 else s, 0, c))
    for x in (-.35, .35):                                                    # 下面的支架
        bar((x, -.02, -hh - .06), (x, -D + .05, -hh - .06), .05, .05, steel_dk)
        bar((x, -D + .08, -hh - .06), (x, -.02, -hh - .38), .045, .045, steel_dk)
        box(x, -.015, -hh - .42, .1, .03, .38, steel_dk)


def p_tank():
    """方形水泥水箱：两根水泥垫梁上一个 2 × 1.4 × 1 的箱子，顶上检修口，侧面一根下水管"""
    for y in (-.45, .45): box(0, y, 0, 1.8, .25, .25, concrete)
    box(0, 0, .25, 2.0, 1.4, 1.0, concrete)
    box(0, 0, 1.25, 1.9, 1.3, .06, concrete)                                 # 顶面收一圈
    cyl(.45, .15, 1.31, .28, .08, concrete, seg=16)                          # 检修口
    cyl(.45, .15, 1.39, .3, .04, concrete, seg=16)
    bar((.33, .15, 1.48), (.57, .15, 1.48), .04, .04, steel_dk)              # 把手
    for x in (.33, .57): bar((x, .15, 1.43), (x, .15, 1.5), .03, .03, steel_dk)
    tube((1.0, -.3, 1.05), (1.12, -.3, 1.05), .05, white0)                   # 侧面管：出来 → 往下到地
    tube((1.12, -.3, 1.05), (1.12, -.3, .0), .05, white0)
    sph(1.12, -.3, 1.05, .05, white0, seg=6)


def p_watertower():
    """圆筒不锈钢水塔：四脚钢架 + 交叉撑 + 圆筒（三道箍）+ 浅穹顶盖"""
    a = .42; zt = .72
    for x in (-a, a):
        for y in (-a, a):
            box(x, y, 0, .16, .16, .03, steel_dk)
            bar((x, y, 0), (x, y, zt), .06, .06, steel_dk)
    for (x0, y0), (x1, y1) in (((-a, -a), (a, -a)), ((a, -a), (a, a)), ((a, a), (-a, a)), ((-a, a), (-a, -a))):
        bar((x0, y0, zt), (x1, y1, zt), .06, .06, steel_dk)                  # 顶框
        bar((x0, y0, .08), (x1, y1, zt - .05), .03, .03, steel_dk)           # 交叉撑
        bar((x1, y1, .08), (x0, y0, zt - .05), .03, .03, steel_dk)
    cyl(0, 0, zt + .03, .6, 1.25, steel, seg=24)
    for z in (zt + .2, zt + .65, zt + 1.1): cyl(0, 0, z, .615, .05, steel, seg=24)
    sph(0, 0, zt + 1.28, .6, steel, seg=24, sz=.28, half=True)
    cyl(0, 0, zt + 1.42, .14, .08, steel, seg=12)
    tube((.45, -.35, zt + .25), (.75, -.35, zt + .25), .045, white0)         # 出水管：出来 → 往下
    tube((.75, -.35, zt + .25), (.75, -.35, 0), .045, white0)
    sph(.75, -.35, zt + .25, .045, white0, seg=6)


def p_solar():
    """太阳能热水器：斜放的蓝色真空管集热板 + 顶上白色横水箱（两头蓝盖）+ 钢支架"""
    yb, yf, zb, zt = .55, -.75, .1, 1.25
    for x in (-.85, .85):
        bar((x, yf, 0), (x, yb, zt), .05, .05, steel_dk)                     # 斜梁
        bar((x, yb, 0), (x, yb, zt + .05), .05, .05, steel_dk)               # 后立柱
        bar((x, yf, .02), (x, yb, .02), .05, .05, steel_dk)                  # 底梁
        box(x, yf, 0, .14, .14, .03, steel_dk); box(x, yb, 0, .14, .14, .03, steel_dk)
    bar((-.85, yf + .05, zb), (.85, yf + .05, zb), .06, .06, steel_dk)       # 集热管下托
    bar((-.85, yb, zt + .05), (.85, yb, zt + .05), .06, .06, steel_dk)
    d = Vector((0, yb - yf, zt - zb)).normalized(); nrm = Vector((0, -d.z, d.y))
    for k in range(9):                                                       # 9 根真空管
        x = -.72 + k * .18
        tube(Vector((x, yf + .05, zb + .03)) + nrm * .05, Vector((x, yb - .2, zt - .2)) + nrm * .05, .06, solar_b, seg=6)
    cyl(-.95, yb - .05, zt + .32, .28, 1.9, white0, seg=16, axis='X')         # 横水箱
    for x in (-1.0, .95): cyl(x, yb - .05, zt + .32, .29, .06, solar_b, seg=16, axis='X')   # 两头蓝盖
    for x in (-.6, .6):                                                      # 水箱托架
        bar((x, yb - .05, zt + .03), (x, yb - .05, zt + .1), .2, .06, steel_dk)


def p_shed():
    """蓝色铁皮加建小棚：瓦楞墙（竖筋）+ 浅双坡瓦楞顶 + 一扇窗一扇门"""
    W, D, H = 2.4, 1.8, 2.0; hw, hd = W / 2, D / 2; rise = .35
    box(0, 0, 0, W, D, H, blue)
    for sx in (-1, 1):                                                       # 两头山墙三角
        bm = lib.bm_of(blue)
        v = [bm.verts.new(p) for p in ((sx * hw, -hd, H), (sx * hw, hd, H), (sx * hw, 0, H + rise))]
        v2 = [bm.verts.new((p.co.x - sx * .02, p.co.y, p.co.z)) for p in v]
        bm.faces.new(v); bm.faces.new(v2[::-1])
        for i in range(3): bm.faces.new((v[i], v[(i + 1) % 3], v2[(i + 1) % 3], v2[i]))
    for y, sy in ((-hd, -1), (hd, 1)):                                       # 前后墙竖筋
        for k in range(1, 12):
            x = -hw + W * k / 12; box(x, y + sy * .015, 0, .04, .03, H, blue_l)
    for x, sx in ((-hw, -1), (hw, 1)):                                       # 侧墙竖筋
        for k in range(1, 9):
            y = -hd + D * k / 9; box(x + sx * .015, y, 0, .03, .04, H, blue_l)
    for sy in (-1, 1):                                                       # 两坡顶 + 瓦楞
        a = Vector((0, sy * (hd + .18), H - .06)); b = Vector((0, 0, H + rise))
        mid = (a + b) / 2; L = (b - a).length; sd = (b - a) / L
        n = Vector((0, -sd.z, sd.y))
        if n.z < 0: n = -n                                                   # 坡面朝上的法线
        bar((-hw - .15, mid.y, mid.z), (hw + .15, mid.y, mid.z), L, .05, blue_l, up=tuple(n))   # 坡面板（宽 = 坡长）
        for k in range(14):
            x = -hw - .1 + (W + .2) * (k + .5) / 14
            bar(Vector((x, a.y, a.z)) + n * .045, Vector((x, b.y, b.z)) + n * .045, .05, .04, blue_r)
    bar((-hw - .15, 0, H + rise + .03), (hw + .15, 0, H + rise + .03), .12, .06, blue_l)     # 屋脊
    # 窗（前墙左）、门（前墙右）
    box(-.55, -hd - .02, .95, .78, .04, .62, white0)
    box(-.55, -hd - .04, 1.0, .68, .02, .52, glassm)
    box(-.55, -hd - .05, 1.0, .03, .02, .52, white0)
    box(.6, -hd - .02, 0, .72, .04, 1.75, white0)
    box(.6, -hd - .04, .03, .64, .03, 1.68, grey)
    box(.82, -hd - .07, .9, .08, .03, .12, steel_dk)                         # 门把手


def p_laundry():
    """晾衣竿：两根立柱 + 一根横竿，挂六件彩色衣服（白 T、黄 T、粉浴巾、蓝衬衫、绿 T、红白条纹 T）"""
    for x in (-1.3, 1.3):
        box(x, 0, 0, .26, .26, .04, steel_dk)
        cyl(x, 0, .04, .045, 1.82, steel, seg=8)
        sph(x, 0, 1.88, .06, steel, seg=8)
    cyl(-1.36, 0, 1.8, .03, 2.72, steel, seg=8, axis='X')
    for k, x in enumerate((-.95, -.57, -.19, .19, .57, .95)):
        m = CLOTH[k]
        bar((x - .1, 0, 1.66), (x, 0, 1.78), .015, .015, dark); bar((x, 0, 1.78), (x + .1, 0, 1.66), .015, .015, dark)   # 衣架
        bar((x, 0, 1.78), (x, 0, 1.83), .012, .012, dark)
        if k == 2:                                                           # 粉浴巾：长条
            box(x, 0, .85, .3, .03, .8, m); continue
        top = 1.66
        box(x, 0, top - .55, .3, .035, .55, m)                               # 身
        box(x, 0, top - .16, .5, .035, .16, m)                               # 袖
        if k == 5:                                                           # 条纹：白条压在红身上
            for j in range(3): box(x, 0, top - .5 + j * .15, .31, .04, .05, CLOTH[0])
        if k == 3:                                                           # 衬衫：前襟一道白线
            box(x, -.02, top - .55, .03, .01, .55, CLOTH[0])


def p_stairhouse():
    """屋顶楼梯间小屋：奶白墙、砖红压顶，正面右边开门洞（里面看得见楼梯），左侧开窗，正面左上一个百叶通风口"""
    W, D, H, t = 2.6, 3.0, 2.45, .2; hw, hd = W / 2, D / 2
    box(0, 0, 0, W + .16, D + .16, .15, roof_p)                              # 底座压边
    dx0, dx1, dh = .05, 1.0, 2.15                                            # 门洞（x 范围、高）
    box(-hw + (dx0 + hw) / 2, -hd + t / 2, .15, dx0 + hw, t, H - .15, cream)  # 正面左段
    box((dx1 + hw) / 2, -hd + t / 2, .15, hw - dx1, t, H - .15, cream)       # 正面右段
    box((dx0 + dx1) / 2, -hd + t / 2, dh, dx1 - dx0, t, H - dh, cream)       # 门楣上
    box(0, hd - t / 2, .15, W, t, H - .15, cream)                            # 后墙
    for sx in (-1, 1): box(sx * (hw - t / 2), 0, .15, t, D - 2 * t, H - .15, cream)
    box(0, 0, H, W + .3, D + .3, .2, roof_p)                                 # 顶板
    box(0, 0, H + .2, W + .1, D + .1, .06, roof_p)
    box((dx0 + dx1) / 2, -hd - .02, dh - .02, dx1 - dx0 + .2, .06, .12, roof_p)   # 门楣线
    for k in range(6):                                                       # 楼梯：从门口往后一级级上去
        box((dx0 + dx1) / 2, -hd + .45 + k * .3, .15, dx1 - dx0 - .1, .3, .2 * (k + 1), cream)
    bar(((dx0 + dx1) / 2 + .35, -hd + .4, 1.05), ((dx0 + dx1) / 2 + .35, -hd + .45 + 6 * .3, 2.05), .04, .04, steel_dk)   # 扶手
    for k in (0, 3, 6):
        y = -hd + .4 + k * .3; z = .15 + .2 * k
        bar(((dx0 + dx1) / 2 + .35, y, z + .2), ((dx0 + dx1) / 2 + .35, y, 1.05 + k * .17), .03, .03, steel_dk)
    box(-hw - .02, -.2, 1.0, .04, .9, .85, white0)                           # 左侧窗：白框 + 玻璃 + 中梃
    box(-hw - .04, -.2, 1.05, .02, .8, .75, glassm)
    box(-hw - .05, -.2, 1.05, .02, .03, .75, white0)
    box(-.6, -hd - .02, 1.55, .6, .04, .5, white0)                           # 正面百叶通风口
    for k in range(4): box(-.6, -hd - .04, 1.6 + k * .11, .5, .03, .04, grey_dk)


def p_shutter():
    """小店灰色卷帘门：3 米宽、2.6 米高的帘片 + 两侧导轨 + 顶上卷帘箱；贴墙面在 y = 0，竖向中心在 z = 0"""
    W, H = 2.9, 2.6; z0 = -1.55
    box(0, -.04, z0, W, .04, H, grey)                                        # 帘面
    for k in range(18):                                                      # 横向帘片筋
        box(0, -.07, z0 + .08 + k * (H - .1) / 18, W - .02, .03, .045, grey_dk)
    box(0, -.08, z0, W, .08, .12, grey_dk)                                   # 底梁
    box(0, -.11, z0 + .45, .3, .04, .06, steel_dk)                           # 拉手
    for sx in (-1, 1): box(sx * (W / 2 + .06), -.07, z0, .14, .14, H + .1, grey_dk)   # 导轨
    box(0, -.2, z0 + H, W + .3, .4, .45, grey)                               # 卷帘箱
    box(0, -.41, z0 + H + .05, W + .2, .02, .35, grey_dk)


def p_rail_iron():
    """铁艺阳台栏杆：前面 2.4 米 + 两侧各 0.7 米回到墙（三面围合），竖杆 + 三个铁艺圈；原点在底面中心"""
    L, D, H = 2.4, .7, 1.05; hl = L / 2; y0, y1 = -D / 2, D / 2              # y1 那边贴墙
    for z, w in ((H, .06), (.05, .05)):
        bar((-hl, y0, z), (hl, y0, z), w, w, iron)
        for x in (-hl, hl): bar((x, y0, z), (x, y1, z), w, w, iron)
    for x in (-hl, hl):
        for y in (y0, y1): bar((x, y, 0), (x, y, H + .03), .06, .06, iron)
    for k in range(1, 16):                                                   # 前面竖杆
        x = -hl + L * k / 16; bar((x, y0, .05), (x, y0, H), .022, .022, iron)
    bar((-hl, y0, .32), (hl, y0, .32), .025, .025, iron)
    for x in (-.75, 0, .75):                                                 # 铁艺圈
        ring_bars(Vector((x, y0 - .015, .66)), .17, Vector((1, 0, 0)), Vector((0, 0, 1)), 10, .025, iron)
        ring_bars(Vector((x, y0 - .015, .66)), .07, Vector((1, 0, 0)), Vector((0, 0, 1)), 6, .02, iron)
    for x in (-hl, hl):                                                      # 两侧竖杆
        for k in range(1, 4):
            y = y0 + D * k / 4; bar((x, y, .05), (x, y, H), .022, .022, iron)


def p_rail_baluster():
    """白色宝瓶栏杆一段：两头方墩 + 底座 + 扶手 + 七个宝瓶；原点在底面中心"""
    L, H = 2.4, 1.0; hl = L / 2
    for x in (-hl + .2, hl - .2):
        box(x, 0, 0, .4, .4, H + .08, whiteb)
        box(x, 0, H + .08, .48, .48, .08, whiteb)
    box(0, 0, 0, L - .8, .3, .14, whiteb)                                    # 底座
    box(0, 0, H - .12, L - .8, .32, .14, whiteb)                             # 扶手
    for k in range(7):
        baluster(-hl + .4 + (L - .8) * (k + .5) / 7, 0, .14, H - .26, white0)


PARTS = [p_cage, p_ac, p_ac_grille, p_tank, p_watertower, p_solar, p_shed, p_laundry, p_stairhouse, p_shutter, p_rail_iron, p_rail_baluster]


# ---------------------------------------------------------------- 逐个 build → 应用倒角 → 合成一个物体、改名
def make(fn):
    fn()
    objs = lib.build(.04)
    for ob in objs:
        for md in list(ob.modifiers):
            with bpy.context.temp_override(object=ob, active_object=ob, selected_objects=[ob], selected_editable_objects=[ob]):
                bpy.ops.object.modifier_apply(modifier=md.name)
    ob = objs[0]
    if len(objs) > 1:
        with bpy.context.temp_override(object=ob, active_object=ob, selected_objects=objs, selected_editable_objects=objs):
            bpy.ops.object.join()
    ob.name = fn.__name__; ob.data.name = fn.__name__
    me = ob.data; me.calc_loop_triangles()
    return ob, len(me.loop_triangles)


made = []
for fn in PARTS:
    made.append(make(fn))

# 沿 X 排成一排（相邻间隔 1 米）
x = 0.0
for ob, n in made:
    xs = [v.co.x for v in ob.data.vertices]; w0, w1 = min(xs), max(xs)
    x += -w0; ob.location = (x, 0, 0); x += w1 + 1.0
    print(f'PART {ob.name} tris={n}', flush=True)
print(f'TOTAL tris={sum(n for _, n in made)}', flush=True)
fp = lib.export('res_r10')
print('EXPORTED', fp, flush=True)

# ---------------------------------------------------------------- 渲染：临时摆成参考图那样 3 行 × 4 个（离相机越远的行在画面越上面）
if 'norender' not in lib.ARGS:
    R = Vector((1, -1, 0)).normalized(); F = Vector((1, 1, 0)).normalized()
    for i, (ob, n) in enumerate(made):
        row, col = divmod(i, 4)
        p = R * (col * 4.2) + F * ((2 - row) * 7.5)
        wall = ob.name in ('p_cage', 'p_ac', 'p_ac_grille', 'p_shutter')
        ob.location = (p.x, p.y, (1.6 if ob.name != 'p_shutter' else 1.6) if wall else 0)
    for o in lib.render('res_r10', views=('front',), res=(2600, 1700)): print('RENDERED', o, flush=True)

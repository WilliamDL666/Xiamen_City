# 厦门国际会展中心主楼（约 426×171 米）：白色长楼，两翼一层通高玻璃展厅 + 上面三级往里退的台阶（每级一道横向长条玻璃窗），
# 顶上浅拱的展厅屋面；正中门厅往前凸，上面一只巨大的白色「飞碟」——倒圆台形的盘子，下面一圈玻璃鼓座，盘腰一道玻璃带。
# 依据：
#   1. 实景照片 参考图/12、13（2020 前后，维基共享资源）：长立面一层是蓝玻璃 + 白色圆柱，柱头高度一条棕红色雨棚、钢挑架；
#      远处楼顶是一级级往里退的白色台阶；14（夜景）：飞碟是上大下小的倒圆台，盘腰一圈窗；两翼四道横向灯带 = 一级级台阶
#   2. v2/xmmarks.js 约 132 行（put('huizhan', …, 210, 82)、碰撞 (-210..210, -82..58) 和门厅凸出 (-62..62, 58..74)）
#      和旧模型 assets/xmmarks/huizhan.glb（x ±211，Blender y -90..82，飞碟最高 48 米）→ 尺寸、朝向照旧
#   3. 生成参考图 10：两翼画成平顶一层、飞碟画在圆柱上（和夜景照片的倒圆台、台阶式两翼不符，听照片）
# 占地：fp.json huizhan 的 c / face / len 426.2 / wid 171.4，沿用旧模型的 face。正面（-Y）朝西边广场。
import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, cyl, prism, ring, offset, mullions, mat, glass, P, bm_of
from mathutils import Vector

lib.reset()
FP = json.load(open(os.path.join(os.path.dirname(__file__), 'fp.json'), encoding='utf-8'))['huizhan']
HX = 211.0; YF, YB = -58.0, 82.0          # 两翼：前墙 y=-58，后墙 y=82
CX, CYF = 62.0, -74.0                      # 门厅：x ±62，往前凸到 y=-74

whiteM = mat('white_hz', '#f3f2ec', .55)
trimM = bevel(mat('trim_hz', '#e6e6e0', .5), 0)
glM = glass('glass_hz', '#5f93c4', rough=.12, metal=.2)            # 照片上偏蓝的玻璃，玩具风调亮
gl2 = glass('glass2_hz', '#7fb1d8', rough=.1, metal=.2)            # 台阶上的长条窗
mullM = bevel(mat('mull_hz', '#d9dee2', .4, .3), 0)
colM = bevel(mat('col_hz', '#f6f5f0', .5), 0)
canM = mat('canopy_hz', '#a9584a', .6)                              # 棕红色雨棚
steelM = bevel(mat('steel_hz', '#b8c0c6', .35, .5), 0)
roofM = bevel(mat('roof_hz', '#d6dadc', .7), 0)
discM = bevel(mat('disc_hz', '#f7f6f2', .45), 0)
litM = mat('lit_hz', '#f6dfb2', .7, lit=True)                       # 门厅、鼓座里面的暖色墙，夜里亮
darkM = mat('dark_hz', '#5a6670', .7)
copeM = bevel(mat('cope_hz', '#fbfaf6', .45), 0)                    # 退台檐口压顶：亮白
finM = bevel(mat('fin_hz', '#eef0f0', .45, .1), 0)                  # 门厅竖鳍、门套
ribM = bevel(mat('rib_hz', '#dfe2e2', .5, .1), 0)                   # 飞碟底面放射肋
doorM = glass('door_hz', '#3f6f96', rough=.1, metal=.25)            # 高门洞里的深色玻璃（灰蓝，不用死黑）

def rect(x0, x1, y0, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]

def revolve(prof, m, seg=64, cx=0, cy=0):
    """一条 (r, z) 轮廓绕 Z 轴转一圈；首尾点 r=0 时自动收成尖（闭合实体）"""
    bm = bm_of(m); rings = []
    for r, z in prof:
        if r < 1e-6: rings.append([bm.verts.new((cx, cy, z))])
        else: rings.append([bm.verts.new((cx + math.cos(k / seg * lib.TAU) * r, cy + math.sin(k / seg * lib.TAU) * r, z)) for k in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg):
            k2 = (k + 1) % seg
            if len(a) == 1: bm.faces.new((a[0], b[k], b[k2]))
            elif len(b) == 1: bm.faces.new((a[k], b[0], a[k2]))
            else: bm.faces.new((a[k], b[k], b[k2], a[k2]))

def extrude_x(prof, x0, x1, m):
    """YZ 平面里的一个闭合轮廓，沿 X 从 x0 挤到 x1（两头封面）"""
    bm = bm_of(m); A = [bm.verts.new((x0, y, z)) for y, z in prof]; Bv = [bm.verts.new((x1, y, z)) for y, z in prof]; n = len(prof)
    for i in range(n):
        j = (i + 1) % n; bm.faces.new((A[i], A[j], Bv[j], Bv[i]))
    bm.faces.new(A); bm.faces.new(list(reversed(Bv)))

# ================================================================ 两翼
H0 = 14.0                                        # 一层通高展厅
TIERS = [(14.0, 19.0, 6.0), (19.0, 24.0, 12.5), (24.0, 29.0, 19.0)]   # (z0, z1, 往里退多少)
for sx in (-1, 1):
    xa, xb = sorted((sx * CX, sx * HX))
    xo = xb if sx > 0 else xa                     # 外端
    def wr(d, d_end=None):
        de = d if d_end is None else d_end
        return rect(xa + (de if sx < 0 else 0), xb - (de if sx > 0 else 0), YF + d, YB - d)
    base = wr(0)
    # 一层：玻璃 + 里面暖色墙 + 白色圆柱 + 竖框
    prism(wr(1.2), 0, H0, litM)
    prism(wr(.3), .4, H0 - .6, glM, cap_top=False)
    prism(wr(.1), 0, .4, darkM, cap_top=False)
    mullions(wr(.3), .4, H0 - .6, 4.0, mullM, w=.16, d=.25)
    for y in (YF - 1.4, YB + 1.4):
        x = xa + 6
        while x < xb - 3:
            cyl(x, y, 0, .75, H0 - .4, colM, seg=12); x += 12
    for x in (xo + sx * 1.4,):
        y = YF + 10
        while y < YB - 6:
            cyl(x, y, 0, .75, H0 - .4, colM, seg=12); y += 12
    ring(offset(base, 2.2), offset(base, -.5), H0 - .6, H0 + .6, whiteM)              # 一层顶上一圈白檐
    # 棕红雨棚 + 斜拉钢挑架（照片 12）：墙上一根短钢桅杆，斜拉杆拉住挑梁外端，挑梁上铺棕红檐板，外沿一道钢封边
    for y0, sgn in ((YF, -1), (YB, 1)):
        zc = H0 - 2.6
        box((xa + xb) / 2, y0 + sgn * 5.0, zc, xb - xa - 2, 7.6, .35, canM)                      # 棕红檐板
        box((xa + xb) / 2, y0 + sgn * 8.85, zc - .25, xb - xa - 2, .3, .9, steelM)               # 外沿钢封边
        x = xa + 3
        while x < xb - 1:
            bar((x, y0 + sgn * .9, zc - .35), (x, y0 + sgn * 8.7, zc - .1), .2, .35, steelM)     # 挑梁（檐板下）
            bar((x, y0 + sgn * .7, H0 + .6), (x, y0 + sgn * .7, H0 + 3.6), .3, .3, steelM)       # 墙上短桅杆（白檐之上）
            bar((x, y0 + sgn * .8, H0 + 3.4), (x, y0 + sgn * 8.6, zc + .35), .12, .12, steelM)   # 斜拉杆
            bar((x, y0 + sgn * .8, H0 + 2.0), (x, y0 + sgn * 4.6, zc + .35), .1, .1, steelM)     # 第二根短拉杆
            x += 6
    # 三级台阶：白墙 + 一道长条玻璃窗 + 顶上白压檐
    for z0, z1, d in TIERS:
        r_ = wr(d, d * .6)
        prism(r_, z0, z1, whiteM)
        prism(offset(r_, .15), z0 + 1.0, z1 - 1.5, gl2, cap_top=False)
        mullions(offset(r_, .15), z0 + 1.0, z1 - 1.5, 7.5, mullM, w=.2, d=.3)
        ring(offset(r_, 1.1), offset(r_, -.4), z1 - .3, z1 + .35, copeM)                   # 白色檐口压顶（挑出 1.1 米）
        ring(offset(r_, 1.25), offset(r_, .95), z1 - .75, z1 - .3, copeM)                   # 檐口下沿滴水线
    # 顶：浅拱展厅屋面（沿长边），两头封山
    d = TIERS[-1][2] + 4; r_ = wr(d, d * .6); x0, x1 = r_[0][0], r_[1][0]; y0, y1 = r_[0][1], r_[2][1]
    prof = [(y0 + (y1 - y0) * k / 16, 29.0 + 5.5 * math.sin(math.pi * k / 16)) for k in range(17)] + [(y1, 28.6), (y0, 28.6)]
    extrude_x(prof, x0, x1, roofM)
    for k in range(1, 8):                                                             # 拱上几道采光带
        x = x0 + (x1 - x0) * k / 8
        for j in range(0, 16, 2):
            ya, yb = y0 + (y1 - y0) * j / 16, y0 + (y1 - y0) * (j + 2) / 16
            bar((x, ya, 29.0 + 5.5 * math.sin(math.pi * j / 16) + .08), (x, yb, 29.0 + 5.5 * math.sin(math.pi * (j + 2) / 16) + .08), .9, .12, gl2)
    for k in range(4):                                                                # 屋顶空调机组
        box(x0 + (x1 - x0) * (k + .5) / 4, y1 - 3, 28.6, 6, 3, 2.2, darkM)

# ================================================================ 门厅（往前凸）
cb = rect(-CX, CX, CYF, YB)
prism(offset(cb, -1.2), 0, 22, litM)
prism(offset(cb, -.3), .4, 21.4, glM, cap_top=False)
mullions(offset(cb, -.3), .4, 21.4, 4.0, mullM, w=.18, d=.28, skip=lambda s_, p: p.y < CYF + 1)
for k in (2, 3, 4): ring(offset(cb, .2), offset(cb, -.4), 4.4 * k - .2, 4.4 * k + .2, mullM)
# 门厅正面：竖向玻璃分格（2 米一根竖鳍，通高）+ 五个高门洞
x = -CX + 1
while x < CX - .5:
    box(x, CYF - .35, .4, .22, .7, 21.0, finM); x += 2.0
for x in [-CX + 4 + 9.5 * k for k in range(13)]:
    cyl(x, CYF - 1.4, 0, .95, 21.4, colM, seg=12)
ring(offset(cb, 1.5), offset(cb, -.5), 21.4, 23.2, whiteM)
prism(offset(cb, -.5), 21.4, 22.8, roofM)
# 正门大雨棚 + 细柱
box(0, CYF - 7.5, 12.4, 96, 14, .7, whiteM)
box(0, CYF - 14.3, 12.0, 96, .6, 1.6, trimM)
for x in range(-44, 45, 11):
    cyl(x, CYF - 13.4, 0, .32, 12.4, steelM, seg=10)
for k in range(-2, 3):                                                            # 五个高门洞：白门套 + 退进去的深色玻璃门
    x = -CX + 4 + 9.5 * (k + 6) + 4.75
    box(x, CYF - .6, 0, 6.6, .9, .5, finM)
    for sx_ in (-1, 1): box(x + sx_ * 3.1, CYF - .6, 0, .5, .9, 9.6, finM)
    box(x, CYF - .6, 9.2, 6.6, .9, .6, finM)
    box(x, CYF + .25, 0, 5.8, .2, 9.2, doorM)
    for j in (-1, 0, 1): box(x + j * 1.45, CYF + .1, 0, .12, .2, 9.2, mullM)
    box(x, CYF + .1, 3.4, 5.8, .2, .14, mullM)

# ================================================================ 飞碟：玻璃鼓座 + 倒圆台盘子 + 盘腰玻璃带 + 顶面
DY = -4.0                                       # 飞碟中心稍靠前（旧模型也是）
cyl(0, DY, 22.8, 36, 8.0, litM, seg=48)
cyl(0, DY, 22.8, 36.6, 8.0, glM, seg=48)
for k in range(32):
    a = k / 32 * lib.TAU; box(math.cos(a) * 36.8, DY + math.sin(a) * 36.8, 22.8, .35, .35, 8, mullM, rz=a)
SEG = 72
revolve([(0, 30.4), (37.5, 30.4), (52, 35.6), (60, 38.8), (76, 43.6), (77.2, 44.4), (77.2, 46.6), (70, 47.4), (40, 48.2), (0, 48.4)], discM, seg=SEG, cy=DY)
# 盘腰一道玻璃带（夜里亮的那圈窗）：贴在盘子斜面外侧
k_ = (60 - 52) / (38.8 - 35.6); nz = 1 / math.hypot(1, k_); nr = -k_ * nz          # 斜面外法线（r, z）
revolve([(52 + .25 * -nr, 35.6 + .25 * nz), (60 + .25 * -nr, 38.8 + .25 * nz), (60 + .05, 38.8 - .3), (52 + .05, 35.6 - .3)], gl2, seg=SEG, cy=DY)
for k in range(SEG // 2):                                                         # 玻璃带上的竖框
    a = k / (SEG // 2) * lib.TAU; c, s = math.cos(a), math.sin(a)
    bar((c * 52.4, DY + s * 52.4, 35.3), (c * 60.4, DY + s * 60.4, 38.6), .3, .3, mullM)
# 盘子底面（倒圆台斜面）一圈放射状的肋：贴在斜面外下侧，玻璃带上下各一段
for r0, z0, r1, z1 in ((37.8, 30.5, 51.8, 35.5), (60.2, 38.9, 76.6, 43.8)):
    dr, dz = r1 - r0, z1 - z0; ln = math.hypot(dr, dz); nr_, nz_ = dz / ln * .3, -dr / ln * .3
    for k in range(60):
        a = k / 60 * lib.TAU; c, s = math.cos(a), math.sin(a)
        bar((c * (r0 + nr_), DY + s * (r0 + nr_), z0 + nz_), (c * (r1 + nr_), DY + s * (r1 + nr_), z1 + nz_), .4, .4, ribM)
for k in range(48):                                                               # 盘顶放射状压条
    a = k / 48 * lib.TAU; c, s = math.cos(a), math.sin(a)
    bar((c * 42, DY + s * 42, 48.2), (c * 70, DY + s * 70, 47.45), .35, .14, trimM)

lib.finish('huizhan', bevel=.12, res=(1800, 700), elev=10)
json.dump({'c': FP['c'], 'face': FP['face'], 'g': FP['g'], '备注': '沿用旧 huizhan.glb 的 face 和摆放（xmmarks.js put(..., 210, 82)），尺寸同旧模型：x ±211，前沿 y=-88（雨棚）'},
          open(os.path.join(lib.OUT_GLB, 'huizhan.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

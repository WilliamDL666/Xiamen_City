# 建南大会堂外观（生图建模 2026-12-11，厦大精修第 ① 批）
# 依据：维基共享资源实景照片（正面：中间五层塔楼 + 三重绿琉璃歇山顶、两翼横脊歇山顶、底层八根白石柱的柱廊、
#   门前一段台阶；侧面：塔楼后面是橙红瓦两坡顶的大礼堂、一排两层高的拱窗）+ OSM 560033573 占地（和 Esri 卫星图对过，差 2 米内）
# 用法：blender -b -P tools/v2/bld/xmu/b_jiannan.py [-- norender]  → assets/xmu/jn_hall.glb、docs/img/xmu/jn_hall_front.png
# 坐标：原点 = 占地外框中心、地面；正面（朝上弦场）朝 -Y。室内（门厅、观众厅、舞台）在 v2/xmu_jiannan.js 里按同一套尺寸搭
#   门厅：地坪 1.5，x ±20.6、y −30.4（柱廊后墙）～ −16.3；观众厅：x ±21.2、y −16.3～17.5；舞台口在 y = 17.5（x ±10、高到 10.5）
import os, sys, json, math
sys.path.insert(0, os.path.dirname(__file__))
import jg
from jg import m, C, wall, windows, band, pilasters, column, balustrade, steps, roof_xieshan, roof_gable, lib
from lib import box, bar, cyl, prism, mat

lib.reset()
lib.OUT_GLB = os.path.join(lib.ROOT, 'assets', 'xmu'); lib.OUT_IMG = os.path.join(lib.ROOT, 'docs', 'img', 'xmu')
G, G2, ST, GL = m('granite'), m('granite2'), m('stone'), m('glass')
GR, GR2, TI, TI2, BR = m('green', .55), m('green2', .55), m('tile'), m('tile2'), m('brick')
SOF = mat('jg_soffit', '#8f8676', .9)
for k in (ST, GL, GR2, TI2, SOF, BR): lib.bevel(k, 0)

PZ = 1.5                       # 台基 / 门厅地坪
Y0, Y1 = -33.8, -16.3          # 前楼（塔楼 + 翼楼）
AX, AY1 = 21.2, 17.5           # 观众厅半宽、舞台口
SX, SY1 = 24.8, 27.1           # 舞台楼
TW, TY1 = 8.0, -21.5           # 塔楼半宽、进深
MX = 20.6                      # 翼楼外侧
OX, OY0 = 25.8, -29.4          # 两头矮楼
PX, PY = 11.0, -30.4           # 柱廊半宽、门厅前墙

# ---------------- 台基（前楼底下实心；观众厅、舞台楼的地坪在室内另做，墙身直接落地）
prism([(-MX, Y0), (MX, Y0), (MX, OY0), (OX, OY0), (OX, Y1), (-OX, Y1), (-OX, OY0), (-MX, OY0)], 0, PZ, G2)
steps(0, Y0, PX * 2 + 1.0, 6, PZ / 6, .5, 0, G2)                      # 门前六级台阶（往上弦场那边下去）
for sx in (-1, 1): box(sx * (PX + .9), Y0 - 1.5, 0, .9, 3.0, PZ + .5, G2)   # 台阶两边的垂带石

# ---------------- 一层（门厅，空心）z PZ..8
Z1 = 8.0
segs = []
def W(p0, p1, z0=PZ, z1=Z1, t=.5, gaps=()):
    """带门洞的墙：gaps = [(沿墙位置中心, 宽, 高)]"""
    import mathutils
    a, b = mathutils.Vector(p0), mathutils.Vector(p1); L = (b - a).length; u = (b - a) / L
    cuts = sorted(gaps); s = 0
    for c, w, h in cuts:
        if c - w / 2 > s: wall(tuple(a + u * s), tuple(a + u * (c - w / 2)), z0, z1, G, t)
        wall(tuple(a + u * (c - w / 2)), tuple(a + u * (c + w / 2)), z0 + h, z1, G, t)     # 门楣以上
        q = a + u * c; nrm = mathutils.Vector((u.y, -u.x))
        for sx in (-1, 1):            # 白石门套
            e = q + u * (sx * (w / 2 + .15)) + nrm * .05
            box(e.x, e.y, z0, .3, t + .2, h + .3, ST, rz=math.atan2(u.y, u.x))
        e = q + nrm * .05; box(e.x, e.y, z0 + h, w + .6, t + .2, .35, ST, rz=math.atan2(u.y, u.x))
        s = c + w / 2
    if s < L: wall(tuple(a + u * s), tuple(b), z0, z1, G, t)
# 柱廊后墙（三樘门）
W((-PX, PY), (PX, PY), gaps=[(PX - 6, 2.2, 3.4), (PX, 3.2, 4.2), (PX + 6, 2.2, 3.4)])
for sx in (-1, 1):
    W((sx * PX, Y0), (sx * PX, PY)) if sx < 0 else W((sx * PX, PY), (sx * PX, Y0))      # 柱廊两头的短墙（朝里）
    # 柱廊两边一层的正面墙（窗两排）
    a, b = ((-MX, Y0), (-PX, Y0)) if sx < 0 else ((PX, Y0), (MX, Y0))
    W(a, b); windows(a, b, PZ, 3.2, 2, 3, ww=1.2, wh=2.0, sill=.8)
W((MX, Y0), (MX, Y1)); W((-MX, Y1), (-MX, Y0))
# 门厅后墙 = 观众厅前墙（两樘门对着两条纵走道），一直砌到观众厅屋檐
W((AX, Y1), (-AX, Y1), z1=15.5, gaps=[(AX - 13, 2.4, 3.0), (AX + 13, 2.4, 3.0)])
# 柱廊：八根白石柱 + 额枋
for i in range(8): column(-10.5 + 3 * i, Y0 + .5, PZ, Z1 - PZ, r=.45)
box(0, Y0 + .5, Z1 - .1, PX * 2 + 1.2, 1.3, 1.0, ST)
band((-MX, Y0), (MX, Y0), Z1 + .9, ST, h=.35, out=.3)
band((-MX, Y0), (MX, Y0), Z1 + .9 + 2.9 - .05, BR, h=.3, out=.14)                 # 楼上两层之间的红砖腰线

# ---------------- 楼上（实心体块）
UP = 15.0                    # 翼楼檐口
TZ = 25.0                    # 塔楼檐口（五层，照片里明显高出两翼）
box(0, (Y0 + Y1) / 2, Z1, MX * 2, Y1 - Y0, UP - Z1, G)               # 两翼 + 塔楼后半截到 15 米
box(0, (Y0 + TY1) / 2, UP, TW * 2, TY1 - Y0, TZ - UP, G)             # 塔楼 15～25
for sx in (-1, 1):
    box(sx * (MX + OX) / 2, (OY0 + Y1) / 2, 0, OX - MX, Y1 - OY0, 9.0, G)   # 两头矮楼
# 正面窗：塔楼四层（顶层拱窗），翼楼两层
windows((-TW, Y0), (TW, Y0), Z1 + .9, 3.15, 5, 5, ww=1.3, wh=2.0, arch_top=True, sill=.7)
for sx in (-1, 1):
    a, b = ((-MX, Y0), (-TW, Y0)) if sx < 0 else ((TW, Y0), (MX, Y0))
    windows(a, b, Z1 + .9, 2.9, 2, 4, ww=1.25, wh=1.9, sill=.6)
    pilasters(a, b, Z1 + .9, UP - .3, 1, ST, w=.7, out=.25)
    # 矮楼正面、侧面
    a, b = ((-OX, OY0), (-MX, OY0)) if sx < 0 else ((MX, OY0), (OX, OY0))
    windows(a, b, PZ, 3.4, 2, 2, ww=1.2, wh=2.0, sill=.8)
    a, b = ((-OX, Y1), (-OX, OY0)) if sx < 0 else ((OX, OY0), (OX, Y1))
    windows(a, b, PZ, 3.4, 2, 4, ww=1.2, wh=2.0, sill=.8)
    band(a, b, 9.0, ST, h=.35, out=.25)
    # 矮楼平顶栏杆
    balustrade((sx * MX, OY0 + .3), (sx * (OX - .3), OY0 + .3), 9.0)
    balustrade((sx * (OX - .3), OY0 + .3), (sx * (OX - .3), Y1), 9.0)
    # 塔楼侧面窗、翼楼侧面窗
    a, b = ((-TW, TY1), (-TW, Y0)) if sx < 0 else ((TW, Y0), (TW, TY1))
    windows(a, b, 18.7, 2.9, 2, 3, ww=1.2, wh=1.8, arch_top=True, sill=.6)
    a, b = ((-MX, Y1), (-MX, Y0)) if sx < 0 else ((MX, Y0), (MX, Y1))
    windows(a, b, Z1 + .9, 2.9, 2, 5, ww=1.2, wh=1.9, sill=.6)
    a2 = (a[0], Y0) if sx < 0 else (b[0], Y0)            # 一层侧面只有矮楼前面露出的 4.4 米
    windows((sx * MX, OY0), (sx * MX, Y0), PZ, 3.2, 2, 1, ww=1.1, wh=1.9, sill=.8) if sx < 0 else windows((MX, Y0), (MX, OY0), PZ, 3.2, 2, 1, ww=1.1, wh=1.9, sill=.8)
band((-TW, Y0), (TW, Y0), UP, ST, h=.3, out=.25)
# 腰檐：塔楼正面、两侧一圈绿琉璃单坡檐（照片：塔楼中段一道出挑的檐）
def pent(p0, p1, z, out=1.6, drop=1.0, mt=GR):
    import mathutils
    a, b = mathutils.Vector((*p0, 0)), mathutils.Vector((*p1, 0)); u = (b - a).normalized(); n = mathutils.Vector((u.y, -u.x, 0))
    bm = lib.bm_of(mt)
    q = [a + mathutils.Vector((0, 0, z)), b + mathutils.Vector((0, 0, z)), b + n * out + mathutils.Vector((0, 0, z - drop)), a + n * out + mathutils.Vector((0, 0, z - drop))]
    vs = [bm.verts.new(tuple(p)) for p in q]; bm.faces.new(vs)
    bar(tuple(q[3]), tuple(q[2]), .3, .3, GR2)
pent((-TW - 1.2, Y0), (TW + 1.2, Y0), 18.6, out=1.8, drop=1.1)
for sx in (-1, 1):
    a, b = ((-TW, TY1), (-TW, Y0 - .1)) if sx < 0 else ((TW, Y0 - .1), (TW, TY1))
    pent(a, b, 18.6, out=1.6, drop=1.0)

# ---------------- 建南主楼：正脊平行于上弦场，山花从侧面可见。
# 对照厦大建南楼群 https://news.xmu.edu.cn/info/1047/41864.htm 和航拍、场边两张参考。
# 前檐略深，侧殿进深较长，歇山收山量按正面宽度单独定。坡面和滴水线共用一组边界。
JAD = mat('jian_jade', '#378780', .56)
VER = mat('jian_lacquer', '#9a3430', .7)
TAN = mat('jian_ridge', '#efcb95', .72)
for k in (JAD, VER, TAN): lib.bevel(k, 0)

def palace(x, y, w, d, e, h, front):
    W, D = w / 2 + 1.72, d / 2 + 1.82
    a, b = .395 * w, d * .26
    def surface(points, material):
        bm = lib.bm_of(material)
        bm.faces.new([bm.verts.new(p) for p in points])
    def shell(u, v, side, s):
        # u 顺檐，v 是檐至山花，s 选哪一面。尖端加宽、抬高并翘起。
        k = abs(u)**6 * (1 - v)**2
        i, j = (u, s) if not side else (s, u)
        return (x+i*(W + (a-W)*v + .46*k), y+j*(D + (b-D)*v + .38*k),
                e + .43*h*(.46*v+.54*v*v) + k*(1.78 if front else 1.38))
    def strip(p, q, t, mat):
        # 筒瓦高光和椽侧只看见正面，不给每条瓦缝额外挤出六面体。
        l, r = t/2, -t/2
        surface([(u[0]+k,u[1],u[2]+.05) for u,k in ((p,l),(p,r),(q,r),(q,l))], mat)
    def raise_z(p, dz):
        return p[0],p[1],p[2]+dz
    def line(p, q, t, mat, dz=0):
        if mat == JAD and t < .07:
            strip(p,q,t,mat)
        else:
            bar(raise_z(p, dz), raise_z(q, dz), t, t, mat)
    for s in (-1, 1):
        for side in (True, False):
            n = 12
            for i in range(n):
                u, u1 = (i-n/2)*2/n, (i+1-n/2)*2/n
                for j in range(4):
                    p,q,r,t = [shell(l, m/4, side, s) for l,m in ((u,j),(u1,j),(u1,j+1),(u,j+1))]
                    surface([p,q,r,t], GR)
                    if j == 0:
                        surface([raise_z(t,-.28),raise_z(r,-.28),raise_z(q,-.28),raise_z(p,-.28)], SOF)
                        line(p,q,.26,GR2,-.15)
                        line(p,q,.105,TAN,.035)
                        line(p,q,.085,VER,-.29)
                    if not side:
                        line(p,t,.062,JAD,.03)
                        if i==n-1: line(q,r,.062,JAD,.03)
                    if side and not i:
                        for l in (-1, 1):
                            f,g = shell(l,j/4,side,s), shell(l,(j+1)/4,side,s)
                            line(f,g,.28,GR2,.1)
                            line(f,g,.125,ST,.26)
                            if not j:
                                t1=(f[0]+s*.38,f[1]+l*.42,f[2]+.94)
                                line(raise_z(f,.14),t1,.19,TAN)
                                line(t1,(t1[0]+s*.13,t1[1]+l*.08,t1[2]+.42),.1,ST)
        z = e + h * .43
        def upper(t, v):
            return (x + a*t, y + s*b*(1-v), z + .57*h*(.74*v+.26*v*v)+.51*v*abs(t)**6)
        for i in range(16):
            u, u1 = (i-8)/8, (i-7)/8
            for j in range(3):
                p,q,r,t = [upper(l,m/3) for l,m in ((u,j),(u1,j),(u1,j+1),(u,j+1))]
                surface([p,q,r,t],GR)
                line(p,t,.062,JAD,.03)
                if not j: line(p,q,.145,JAD,.04)
                if i in (0,15):
                    a1,b1 = (p,t) if not i else (q,r)
                    line(a1,b1,.33,GR2)
                    line(a1,b1,.13,ST,.19)
                    surface([a1,b1,(b1[0],y,z)],BR)
            if s==1:
                line(t,r,.4,GR2,.16)
                line(t,r,.172,TAN,.43)
        p = upper(s,1)
        t = (p[0]+s*.82,y,p[2]+1.06)
        line(raise_z(p,.19), t,.29,TAN)
        for k in (-1,1): line(t,(t[0]+s*.35,y+k*.3,t[2]+.48),.115,ST)
        # 窗上的红额枋、木斗拱、垂珠
        for l in (-1,1):
            box(x,y+l*(d/2+.13),e-.54,w+.37,.48,.4,VER)
            box(x,y+l*(d/2+.13),e-.18,w+.58,.77,.18,TAN)
        for i in range(2 if front else 1):
            box(x+s*w/2,y,e-.5+i*.25,.31,d,.19,VER)
    for j in range(-7,8):
        off = j * w / 15
        box(x+off,y-d/2-.37,e-.48,.22,.82,.32,VER)
        box(x+off,y-d/2-.51,e-.265,.56,.71,.14,ST)
        cyl(x+off,y-d/2-.68,e-.71,.09,.28,TAN,seg=6)

palace(0,(Y0+TY1)/2,TW*2,TY1-Y0,TZ,6.7,True)
for sx in (-1,1):
    palace(sx*(MX+TW)/2,(Y0+Y1)/2,MX-TW,Y1-Y0,UP,5.2,False)
# 塔楼后半截（y TY1..Y1）的平顶 + 栏杆
balustrade((-TW, TY1 + .2), (TW, TY1 + .2), UP)

# ---------------- 观众厅（橙红瓦两坡顶，一排两层高的拱窗）
AZ = 15.5
for sx in (-1, 1):
    a, b = ((-AX, AY1), (-AX, Y1)) if sx < 0 else ((AX, Y1), (AX, AY1))
    wall(a, b, 0, AZ, G, t=.6)
    windows(a, b, PZ, 4.6, 1, 8, ww=1.6, wh=3.0, sill=1.2)                       # 下排方窗
    windows(a, b, PZ + 6.2, 1, 1, 8, ww=1.8, wh=4.6, arch_top=True, sill=.4)     # 上排高拱窗
    pilasters(a, b, PZ, AZ - .4, 8, G2, w=.8, out=.3)
    band(a, b, PZ, G2, h=.4, out=.3); band(a, b, AZ - .5, ST, h=.5, out=.35)
    band(a, b, PZ + 5.75, BR, h=.4, out=.14)                                    # 红砖腰线（上下两排窗中间）
    box(sx * AX, Y1 + 4.2 * 4, 0, .8, 2.6, PZ, G2)       # 侧门台阶（安全出口）
roof_gable(0, (Y1 + AY1) / 2, AX * 2, AY1 - Y1, AZ, 6.5, TI, G, TI2, ov=.9, axis='y', soffit=SOF)

# ---------------- 舞台楼（更高，两坡顶正脊横向）+ 后面的矮附楼
SZ = 19.0
wall((SX, AY1), (SX, SY1), 0, SZ, G, t=.6); wall((SX, SY1), (-SX, SY1), 0, SZ, G, t=.6); wall((-SX, SY1), (-SX, AY1), 0, SZ, G, t=.6)
# 舞台口那堵墙（朝观众厅那面开大口）
wall((-SX, AY1), (-10, AY1), 0, SZ, G, t=.6); wall((10, AY1), (SX, AY1), 0, SZ, G, t=.6); wall((-10, AY1), (10, AY1), 10.5, SZ, G, t=.6)
for a, b in (((SX, AY1), (SX, SY1)), ((-SX, SY1), (-SX, AY1))):
    windows(a, b, PZ, 4.0, 3, 3, ww=1.2, wh=2.0, sill=1.0)
    band(a, b, SZ - .5, ST, h=.5, out=.35); band(a, b, PZ, G2, h=.4, out=.3)
windows((SX, SY1), (-SX, SY1), PZ, 4.0, 3, 7, ww=1.2, wh=2.0, sill=1.0)
for sx in (-1, 1):       # 舞台楼朝前露出来的两小段
    a, b = ((-SX, AY1), (-AX, AY1)) if sx < 0 else ((AX, AY1), (SX, AY1))
    windows(a, b, PZ, 4.0, 3, 1, ww=1.2, wh=2.0, sill=1.0)
roof_gable(0, (AY1 + SY1) / 2, SX * 2, SY1 - AY1, SZ, 5.0, TI, G, TI2, ov=.9, axis='x', soffit=SOF)
box(0, (SY1 + 33.8) / 2, 0, 13.0, 33.8 - SY1, 9.0, G)
windows((6.5, 33.8), (-6.5, 33.8), PZ, 3.5, 2, 4, ww=1.2, wh=2.0, sill=.8)
balustrade((-6.3, 33.5), (6.3, 33.5), 9.0)

# 观众厅屋面通风天窗，两脊间一道连续的暖白色百叶
cy = (AY1+Y1)/2
box(0,cy,21.38,4.18,28,1.02,TI2)
for sx in (-1,1):
    for i in range(-9,10):
        box(sx*2.12,cy+i*1.42,21.63,.12,1.24,.42,ST)
        box(sx*2.19,cy+i*1.42,21.8,.13,1.35,.085,TI2)
    bm = lib.bm_of(TI2)
    def rib(p, q, dx, dy):
        bm.faces.new([bm.verts.new((v[0]+s*dx,v[1]+s*dy,v[2])) for s,v in ((1,p),(1,q),(-1,q),(-1,p))])
    for i in range(-33,34):
        rib((sx*2,cy+i*.5,21.48),(sx*22.09,cy+i*.5,15.57),0,.045)
    for i in range(-50,51):
        rib((i*.5,(SY1+AY1)/2,24.06),(i*.5,(SY1+AY1)/2+sx*5.68,19.06),.043,0)
roof_gable(0,cy,4.26,28.08,21.98,1.0,TI,BR,TI2,ov=.26,axis='y',soffit=SOF)

n = jg.finish('jn_hall', elev=22)
json.dump({'c': [292.11, 656.26], 'face': -0.192, 'pz': PZ, '备注': 'OSM 560033573 外框中心；正面朝上弦场'},
          open(os.path.join(lib.OUT_GLB, 'jn_hall.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

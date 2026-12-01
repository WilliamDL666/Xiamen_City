# 厦门地铁 1 号线列车（中车唐山 B 型车，6 节 118.7 米、车宽 2.8 米）——生图建模 2026-11-30
# 照 Wikimedia Commons 实拍：1 号线车厢内景（不锈钢长条座椅、座椅两头橙色端板 + 玻璃挡板、两条纵向扶手杆挂橙色吊环、车顶两排圆角灯板 + 中间空调出风条、
#   门上宽屏线路图、门边黄色「小心夹手」、门槛蓝色灯带）、集美学村站的车头（黑色盾形挡风玻璃 + 银边、顶上红字目的地屏、V 尖上的 M 标、下沿白色灯带、黑色下裙）、
#   侧面（珍珠白车身、通长黑色窗带、窗下一道橙红细线）
# 输出 assets/bld/metro_car.glb，节点（游戏里各自做成 InstancedMesh）：
#   car_ext    车体外壳（每节一份）            car_glass  车窗玻璃（每节一份）
#   car_int    车厢内饰简版：墙、地板、顶、座椅、立杆（每节一份，站台上隔着窗也看得见）
#   car_int_hi 车厢内饰细节：吊环、灯板、出风条、玻璃挡板、门边贴纸、门槛灯带、灭火器……（只画玩家所在那节）
#   door_leaf  一扇车门（中心在原点：x 朝外是 +X，宽 0.65、高 1.95）
#   cab        车头（接在头尾两节车的 +Z 端）
# 车厢局部坐标（和 metro_ride.js 一致）：X 横向、Y 从地板往上、Z 沿车长（车头朝 +Z）。Blender 里：X = X，Blender Y = −Z_游戏，Blender Z = Y_游戏
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
import lib
from lib import mat, box, cyl, sph, bar

HB, HW = 9.75, 1.4                              # 车体半长、半宽
DOOR_Z = [-6.9, -2.3, 2.3, 6.9]; DH = .65         # 门中心、门洞半宽
WIN0, WIN1 = .95, 1.92                            # 窗带上下
INW = 1.32                                        # 内墙面
def G(x, y, z): return (x, -z, y)                 # 游戏局部坐标 → Blender

lib.reset()
C = dict(body='#e6e7e5', band='#1e2226', stripe='#e8551c', roof='#c9ccce', under='#34383c', bogie='#24272a', inwall='#eceeee', inwall2='#dfe2e3',
         floor='#8b9196', ceil='#f1f2f2', seat='#c3c8cc', seatEnd='#e8611e', pole='#d7dcdf', strap='#ef6a1f', frame='#3a3f44', door='#e9ebec', yellow='#f2c21b')
M = {k: mat('m_' + k, v, .5) for k, v in C.items()}
M['pole'] = mat('m_pole', C['pole'], .25, .6); M['seat'] = mat('m_seat', C['seat'], .3, .55)
M['glass'] = mat('m_glass', '#86a3b2', .05, .1, alpha=.3, glass=True)
M['panel'] = mat('m_lightpanel', '#fffaf0', .3, 0, 1.4, lit=True); M['led'] = mat('m_ledstrip', '#3f7bff', .3, 0, 1.4, lit=True)
M['head'] = mat('m_headlight', '#fff6dc', .3, 0, 1.6, lit=True); M['dest'] = mat('m_destination', '#ff3a1e', .3, 0, 1.2, lit=True)
M['shield'] = mat('m_shield', '#15181b', .12, .2); M['red'] = mat('m_red', '#d23a2c', .5); M['silver'] = mat('m_silver', '#b9bec2', .3, .5)

def B(m, x0, x1, y0, y1, z0, z1):
    """游戏坐标里的盒子"""
    box((x0 + x1) / 2, -(z0 + z1) / 2, y0, abs(x1 - x0), abs(z1 - z0), abs(y1 - y0), m)

SPANS = (lambda e: [(e[i], e[i + 1]) for i in range(0, len(e), 2)])([-HB] + [v for d in DOOR_Z for v in (d - DH, d + DH)] + [HB])

# ---------------- 车体外壳 ----------------
# 断面（半边，游戏 x,y）：下裙 → 腰 → 鼓形侧墙 → 车顶圆弧
LOWER = [(1.28, -.62), (1.36, -.42), (1.395, -.1), (1.405, .4), (1.405, WIN0)]
UPPER = [(1.398, 1.95), (1.385, 2.2), (1.34, 2.38), (1.22, 2.55), (.98, 2.66), (.6, 2.72), (0, 2.74)]
def extrude(prof, z0, z1, m, sides=(1, -1), cap=False):
    bm = lib.bm_of(m)
    for sx in sides:
        A = [bm.verts.new(G(sx * x, y, z0)) for x, y in prof]; Bv = [bm.verts.new(G(sx * x, y, z1)) for x, y in prof]
        for i in range(len(prof) - 1):
            f = (A[i], A[i + 1], Bv[i + 1], Bv[i]) if sx > 0 else (A[i], Bv[i], Bv[i + 1], A[i + 1]); bm.faces.new(f)
for z0, z1 in SPANS:
    extrude(LOWER, z0, z1, M['body'])
    for sx in (1, -1): B(M['stripe'], sx * 1.405, sx * 1.415, .76, .82, z0, z1)              # 窗下橙红细线
    # 窗带：每个区间 1~2 扇窗，窗间黑色立柱（窗洞里是玻璃）
    n = 2 if z1 - z0 > 3 else 1; wl = (z1 - z0 - .3 * (n + 1)) / n
    for sx in (1, -1):
        x0, x1 = sx * 1.385, sx * 1.405
        z = z0
        for k in range(n + 1):
            B(M['band'], x0, x1, WIN0, WIN1, z, z + .3); z += .3
            if k < n: B(M['band'], x0, x1, WIN0, WIN0 + .06, z, z + wl); B(M['band'], x0, x1, WIN1 - .07, WIN1, z, z + wl); z += wl
        B(M['band'], x0, x1, WIN1, 1.95, z0, z1)
extrude(UPPER, -HB, HB, M['body']); extrude([(0, 2.74), (0, 2.74)], -HB, HB, M['body'])
for d in DOOR_Z:   # 门洞两边的门框 + 门洞下沿（车门打开时看得见）
    for sx in (1, -1):
        for e in (-1, 1): B(M['frame'], sx * 1.32, sx * 1.405, 0, 1.97, d + e * DH - .03, d + e * DH + .03)
        B(M['body'], sx * 1.32, sx * 1.405, 1.95, 2.0, d - DH, d + DH)
        B(M['body'], sx * 1.3, sx * 1.405, -.42, -.02, d - DH, d + DH); B(M['under'], sx * 1.26, sx * 1.36, -.62, -.42, d - DH, d + DH)
        B(M['silver'], sx * 1.3, sx * 1.4, -.02, 0, d - DH, d + DH)                        # 门槛
# 车顶：空调机组 2 个、车顶中间一条深色线（车头那条延伸过来）
for zc in (-5.2, 5.2): B(M['roof'], -.95, .95, 2.68, 2.92, zc - 1.6, zc + 1.6); B(M['under'], -.85, .85, 2.92, 2.94, zc - 1.4, zc + 1.4)
B(M['roof'], -.6, .6, 2.73, 2.745, -HB, HB)
# 车底设备 + 转向架
B(M['under'], -1.22, 1.22, -.95, -.62, -HB + .5, HB - .5)
for z in (-6.3, 6.3):
    B(M['bogie'], -1.15, 1.15, -1.0, -.66, z - 1.3, z + 1.3)
    for dz in (-1.05, 1.05):
        for sx in (1, -1): cyl(sx * .78, -(z + dz), -.66 - .42, .42, .12, M['bogie'], 14, axis='X') if False else None
        bm = lib.bm_of(M['bogie'])
        for sx in (1, -1):
            r = .42; c = Vector(G(sx * .76, -1.08 + r, z + dz)); seg = 14
            ring = [bm.verts.new(c + Vector((sx * .06 * s, 0, 0)) + Vector((0, math.cos(2 * math.pi * k / seg) * r, math.sin(2 * math.pi * k / seg) * r))) for s in (-1, 1) for k in range(seg)]
            for k in range(seg):
                a, b2, c2, d2 = ring[k], ring[(k + 1) % seg], ring[seg + (k + 1) % seg], ring[seg + k]; bm.faces.new((a, b2, c2, d2))
            bm.faces.new(ring[:seg]); bm.faces.new(ring[seg:][::-1])
# 车端：贯通道外圈折棚（黑）
for sz in (-1, 1):
    zb0, zb1 = sz * HB, sz * (HB + .14)
    B(M['bogie'], -.95, -.78, -.1, 2.2, min(zb0, zb1), max(zb0, zb1)); B(M['bogie'], .78, .95, -.1, 2.2, min(zb0, zb1), max(zb0, zb1)); B(M['bogie'], -.95, .95, 2.08, 2.26, min(zb0, zb1), max(zb0, zb1))
ext, ext_o = lib.build(0, 40), None
ext_objs = ext

# ---------------- 车窗玻璃 ----------------
lib.BMS.clear()
for z0, z1 in SPANS:
    n = 2 if z1 - z0 > 3 else 1; wl = (z1 - z0 - .3 * (n + 1)) / n; z = z0 + .3
    for k in range(n):
        for sx in (1, -1): B(M['glass'], sx * 1.388, sx * 1.394, WIN0 + .06, WIN1 - .07, z, z + wl)
        z += wl + .3
glass_objs = lib.build(0, 40)

# ---------------- 内饰简版 ----------------
lib.BMS.clear()
B(M['floor'], -INW, INW, -.06, 0, -HB, HB)
for z0, z1 in SPANS:
    n = 2 if z1 - z0 > 3 else 1; wl = (z1 - z0 - .3 * (n + 1)) / n
    for sx in (1, -1):
        x0, x1 = sx * INW, sx * (INW + .02)
        B(M['inwall'], x0, x1, 0, WIN0, z0, z1)                                                  # 窗下墙
        z = z0
        for k in range(n + 1):
            B(M['inwall2'], x0, x1, WIN0, WIN1, z, z + .3); z += .3
            if k < n: z += wl
        B(M['inwall'], x0, x1, WIN1, 2.18, z0, z1)
        # 窗洞内侧的窗框（窗台）
        z = z0 + .3
        for k in range(n):
            B(M['inwall2'], sx * (INW - .06), sx * 1.39, WIN0, WIN0 + .02, z, z + wl); B(M['inwall2'], sx * (INW - .02), sx * 1.39, WIN1 - .02, WIN1, z, z + wl); z += wl + .3
        # 不锈钢长条座椅：坐面 + 靠背（带横筋）+ 下面的不锈钢裙板
        e0 = z0 + (.32 if abs(z0) > HB - .01 else .2); e1 = z1 - (.32 if abs(z1) > HB - .01 else .2)
        B(M['seat'], sx * .88, sx * 1.3, .41, .46, e0, e1)
        B(M['seat'], sx * 1.25, sx * 1.3, .46, .95, e0, e1)
        for yy in (.56, .68, .8): B(M['seat'], sx * 1.235, sx * 1.25, yy, yy + .03, e0 + .05, e1 - .05)
        B(M['seat'], sx * 1.02, sx * 1.04, .05, .41, e0 + .08, e1 - .08)
        for ze in (e0, e1): B(M['seatEnd'], sx * .86, sx * 1.3, .08, .5, ze - .03, ze + .03)        # 座椅两头的橙色端板
# 车顶板：两边斜板 + 中间平板
B(M['ceil'], -1.32, -.55, 2.15, 2.18, -HB, HB); B(M['ceil'], .55, 1.32, 2.15, 2.18, -HB, HB); B(M['ceil'], -.55, .55, 2.22, 2.25, -HB, HB)
for sx in (1, -1): B(M['ceil'], sx * .53, sx * .56, 2.15, 2.25, -HB, HB)
# 门洞内侧门框 + 门楣（报站屏的底座，屏幕由游戏代码画）
for d in DOOR_Z:
    for sx in (1, -1):
        for e in (-1, 1): B(M['inwall2'], sx * (INW - .04), sx * INW, 0, 1.97, d + e * DH - .02, d + e * (DH + .14))
        B(M['inwall2'], sx * (INW - .06), sx * INW, 1.95, 2.18, d - DH - .14, d + DH + .14)
        B(M['frame'], sx * (INW - .065), sx * (INW - .055), 1.9, 2.17, d - .72, d + .72)           # 线路图屏框（屏本身：游戏代码的画布）
# 扶手：两条纵向横杆（座位上方）+ 门区立杆（过道中间）+ 座椅端头的弯杆
for sx in (1, -1): bar(G(sx * .62, 1.92, -HB + .3), G(sx * .62, 1.92, HB - .3), .032, .032, M['pole'])
for d in DOOR_Z: cyl(0, -d, 0, .019, 2.2, M['pole'], 10)
for z0, z1 in SPANS:
    for ze, sz in ((z0, 1), (z1, -1)):
        if abs(ze) > HB - .01: continue
        for sx in (1, -1):
            p0, p1, p2 = G(sx * .86, .5, ze + sz * .17), G(sx * .86, 1.75, ze + sz * .17), G(sx * .62, 1.92, ze + sz * .17)
            bar(p0, p1, .03, .03, M['pole']); bar(p1, p2, .03, .03, M['pole'])
# 车端墙：贯通道门洞 1.4 米宽
for sz in (-1, 1):
    z = sz * (HB - .03)
    B(M['inwall'], -INW, -.72, 0, 2.18, z - .03, z + .03); B(M['inwall'], .72, INW, 0, 2.18, z - .03, z + .03); B(M['inwall'], -.72, .72, 1.98, 2.18, z - .03, z + .03)
    B(M['frame'], -.75, -.7, 0, 2.0, z - .05, z + .05); B(M['frame'], .7, .75, 0, 2.0, z - .05, z + .05)
    B(M['floor'], -.72, .72, -.06, -.01, sz * HB, sz * (HB + .14))                              # 贯通道渡板
int_objs = lib.build(0, 40)

# ---------------- 内饰细节（只画玩家那节） ----------------
lib.BMS.clear()
# 吊环：横杆上每 0.3 米一个（橙色三角环 + 白色吊带）
for sx in (1, -1):
    for z0, z1 in SPANS:
        z = z0 + .3
        while z < z1 - .25:
            B(M['strap'], sx * .615, sx * .625, 1.7, 1.9, z - .01, z + .01)
            bm = lib.bm_of(M['strap']); r = .045; c = Vector(G(sx * .62, 1.655, z)); seg = 8
            pts = [c + Vector((0, math.cos(2 * math.pi * k / seg) * r, math.sin(2 * math.pi * k / seg) * r)) for k in range(seg)]
            ins = [c + (p - c) * .72 for p in pts]
            A = [bm.verts.new(p + Vector((.01, 0, 0))) for p in pts]; Bv = [bm.verts.new(p + Vector((.01, 0, 0))) for p in ins]
            A2 = [bm.verts.new(p - Vector((.01, 0, 0))) for p in pts]; B2 = [bm.verts.new(p - Vector((.01, 0, 0))) for p in ins]
            for k in range(seg):
                k2 = (k + 1) % seg
                for X1, X2 in ((A, Bv), (A2, B2), (A, A2), (Bv, B2)): bm.faces.new((X1[k], X1[k2], X2[k2], X2[k]))
            z += .3
# 车顶灯板（两排圆角灯板）+ 中间空调出风条
z = -HB + .7
while z < HB - .6:
    for sx in (1, -1):
        B(M['panel'], sx * .62, sx * 1.22, 2.145, 2.15, z, z + 1.0)
        B(M['inwall2'], sx * .6, sx * 1.24, 2.143, 2.146, z - .02, z + 1.02)
    z += 1.25
M['vent'] = mat('m_vent', '#aeb4b9', .5)
for sx in (1, -1): B(M['vent'], sx * .2, sx * .24, 2.215, 2.22, -HB + .5, HB - .5)          # 出风条（两道格栅缝）
for zc in (-7.5, -2.5, 2.5, 7.5): B(M['vent'], -.12, .12, 2.215, 2.22, zc - .3, zc + .3)        # 回风口
# 座椅端头的玻璃挡板 + 不锈钢框
for z0, z1 in SPANS:
    for ze, sz in ((z0, 1), (z1, -1)):
        if abs(ze) > HB - .01: continue
        for sx in (1, -1):
            zz = ze + sz * .19
            B(M['glass'], sx * .9, sx * 1.3, .55, 1.65, zz - .006, zz + .006)
            B(M['pole'], sx * .88, sx * 1.3, 1.64, 1.67, zz - .012, zz + .012)
# 门边黄色「小心夹手」贴条、门槛蓝色灯带、门区地板黄线
for d in DOOR_Z:
    for sx in (1, -1):
        for e in (-1, 1): B(M['yellow'], sx * (INW - .045), sx * (INW - .04), .9, 1.75, d + e * (DH + .03), d + e * (DH + .11))
        B(M['led'], sx * (INW - .05), sx * INW, .002, .012, d - DH, d + DH)
        B(M['yellow'], sx * (INW - .45), sx * (INW - .4), 0, .004, d - DH - .1, d + DH + .1)
# 车端：灭火器箱（红）、紧急对讲（黄）、端墙上沿空调出风口
for sz in (-1, 1):
    z = sz * (HB - .07)
    B(M['red'], -1.18, -.92, .25, .8, z - sz * .02, z)
    B(M['frame'], -.6, .6, 2.05, 2.12, z - sz * .02, z)
# 窗边的乘客须知小牌、扶手托架
for z0, z1 in SPANS:
    for sx in (1, -1): B(M['frame'], sx * (INW - .01), sx * INW, 1.6, 1.85, (z0 + z1) / 2 - .15, (z0 + z1) / 2 + .15)
inthi_objs = lib.build(0, 40)

# ---------------- 车门（一扇，中心在原点） ----------------
lib.BMS.clear()
B(M['door'], -.02, .02, -.975, .975, -.325, .325)
B(M['band'], .019, .025, .05, .78, -.2, .2)                     # 门窗（外侧深色框）
B(M['glass'], -.018, .018, .1, .72, -.16, .16)
B(M['stripe'], .02, .026, -.215, -.155, -.325, .325)            # 门上的橙红线（接腰线高度 .76~.82）
B(M['frame'], -.022, .022, -.975, .975, .31, .325)              # 门缝胶条
door_objs = lib.build(0, 40)
# 车门玻璃要挖空：门窗处 door 白板挖洞——简化：门板分上下两块 + 两侧
for o in door_objs: pass

# ---------------- 车头（返修 2026-11-30：照 Commons 实拍 01013/01053 号车（集美学村站）做成圆鼓鼓的流线前脸）----------------
# 实拍要点：大圆角车头（四边都是大圆角往后收）、前脸略往前鼓；深灰顶罩从前脸顶一直盖到车顶；黑色大面罩（顶接顶罩、两边竖直、下沿收成浅 V），
#   外面一圈香槟银勾边；面罩里大挡风玻璃，上方红字目的地屏；V 边上白色 LED 灯带，V 尖橙色 M 标；面罩下面白色前脸，左右各一道黑色灯槽，中间凹进去放车钩；
#   侧面窗下橙红线顺着车头圆角往前，收在银边上
lib.BMS.clear()
M['cap'] = mat('m_cabcap', '#2c3035', .35, .1); M['trim'] = mat('m_cabtrim', '#d8d0bf', .3, .45)
M['wind'] = mat('m_windshield', '#2d3a46', .08, .3); M['led2'] = mat('m_cabled', '#f4f8ff', .3, 0, 1.6, lit=True)
Z0, R, BUL = HB - .25, .34, .13                # 车头从车体端头前 0.25 米起；圆角半径 R；前脸中间往前鼓 BUL
ZF0 = HB + .36; Z1 = ZF0 + R                   # 直段到 ZF0，之后是 R 的圆角，前脸平面在 Z1（中间再鼓 BUL）
PROF = [(1.28, -.62), (1.36, -.42), (1.395, -.1), (1.405, .4), (1.405, .76), (1.405, .82), (1.405, .95), (1.405, 1.2), (1.4, 1.92), (1.398, 1.95),
        (1.385, 2.2), (1.34, 2.38), (1.22, 2.55), (.98, 2.66), (.6, 2.72), (0, 2.74)]
def nrm(i):   # 半边断面在第 i 点的朝里法线（断面从下往上、再越过车顶到中线）
    a, b = PROF[max(i - 1, 0)], PROF[min(i + 1, len(PROF) - 1)]; dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy) or 1
    return -dy / l, dx / l
NR = [nrm(i) for i in range(len(PROF))]; NR[-1] = (0.0, -1.0)   # 中线那点只往下缩
secs = []                                                     # [(t 圆角进度，-1 = 直段), [(x, y, z)]]
for k in range(4):                                            # 直段：略收窄、顶略压低
    t = k / 3; z = Z0 + (ZF0 - Z0) * t
    secs.append((-1, [(x * (1 - .03 * t), y if y < 1.2 else 1.2 + (y - 1.2) * (1 - .03 * t), z) for x, y in PROF]))
x_s, y_s = [p[0] for p in secs[-1][1]], [p[1] for p in secs[-1][1]]
NSF = 8
for k in range(1, NSF + 1):                                   # 圆角：断面往里缩 R(1-cosθ)、往前 R sinθ
    th = math.pi / 2 * k / NSF; d = R * (1 - math.cos(th)); z = ZF0 + R * math.sin(th)
    secs.append((k / NSF, [(x_s[i] + NR[i][0] * d, y_s[i] + NR[i][1] * d, z) for i in range(len(PROF))]))
def seg_mat(i, t):
    ym = (PROF[i][1] + PROF[i + 1][1]) / 2
    if ym > 2.25 and (t < 0 or ym > 2.45 or t > .3): return M['cap']                                               # 顶罩（一直盖到车顶）
    if .76 <= ym <= .82 and t < .75: return M['stripe']                         # 侧面橙红线顺圆角往前
    if .95 <= ym <= 1.92 and t < 0: return M['band']                            # 侧窗带（直段）
    return M['body']
for sx in (1, -1):
    for k in range(len(secs) - 1):
        A, Bs = secs[k][1], secs[k + 1][1]; t = secs[k + 1][0]
        for i in range(len(PROF) - 1):
            bm = lib.bm_of(seg_mat(i, t))
            va = [bm.verts.new(G(sx * x, y, z)) for x, y, z in (A[i], A[i + 1], Bs[i + 1], Bs[i])]
            bm.faces.new(va if sx > 0 else va[::-1])
# 前脸：最后一圈断面围成的面，按「离中心的比例 s」往前鼓（z = Z1 + BUL (1 - s²)）
last = secs[-1][1]
RING = [(x, y) for x, y, z in last] + [(-x, y) for x, y, z in reversed(last)][1:-1]          # 一整圈（右半从下往上 → 左半从上往下）
CX, CY = 0.0, sum(p[1] for p in RING) / len(RING)
def rb(ang):   # 中心往 ang 方向到前脸边的距离
    dx, dy = math.cos(ang), math.sin(ang); best = None
    for (x1, y1), (x2, y2) in zip(RING, RING[1:] + RING[:1]):
        ex, ey = x2 - x1, y2 - y1; den = dx * ey - dy * ex
        if abs(den) < 1e-9: continue
        tt = ((x1 - CX) * ey - (y1 - CY) * ex) / den; u = ((x1 - CX) * dy - (y1 - CY) * dx) / den
        if tt > 0 and -1e-6 <= u <= 1 + 1e-6: best = tt if best is None else min(best, tt)
    return best or 1.0
def zf(x, y):
    r = math.hypot(x - CX, y - CY); s = min(1.0, r / rb(math.atan2(y - CY, x - CX))) if r > 1e-6 else 0
    return Z1 + BUL * (1 - s * s)
def fan(outline, m, off, rings=5, step=.08):
    """贴着前脸曲面的一块（outline 是 (x, y) 一圈，逆时针、绕自己的中心是星形）：边先加密，再一圈圈往中心收"""
    pts = []
    for (x1, y1), (x2, y2) in zip(outline, outline[1:] + outline[:1]):
        n = max(1, int(math.hypot(x2 - x1, y2 - y1) / step))
        pts += [(x1 + (x2 - x1) * j / n, y1 + (y2 - y1) * j / n) for j in range(n)]
    cx, cy = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
    bm = lib.bm_of(m); L = []
    for r in range(rings, 0, -1):
        s = r / rings; L.append([bm.verts.new(G(cx + (x - cx) * s, cy + (y - cy) * s, zf(cx + (x - cx) * s, cy + (y - cy) * s) + off)) for x, y in pts])
    c = bm.verts.new(G(cx, cy, zf(cx, cy) + off)); n = len(pts)
    for A, Bv in zip(L, L[1:]):
        for j in range(n): bm.faces.new((A[j], A[(j + 1) % n], Bv[(j + 1) % n], Bv[j]))
    for j in range(n): bm.faces.new((L[-1][j], L[-1][(j + 1) % n], c))
fan(RING, M['body'], 0, rings=10)
def rrect(x0, x1, y0, y1, r, n=4):   # 圆角矩形（逆时针）
    out = []
    for cx_, cy_, a0 in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
        out += [(cx_ + r * math.cos(math.radians(a0 + 90 * j / n)), cy_ + r * math.sin(math.radians(a0 + 90 * j / n))) for j in range(n + 1)]
    return out
def shield(sc, k):   # 面罩外形（逆时针）：两边竖直、下沿浅 V（V 尖圆一点）；顶边顺着前脸边缘（往里缩一点点，不伸出曲面），上面接深色顶罩
    w = .98 * sc; yb = 1.02 - (sc - 1) * .6; yv = .64 - (sc - 1) * .9
    top = [(CX + (x - CX) * k, CY + (y - CY) * k) for x, y in RING if y > 1.75 and abs(x) < w]   # RING 右半在前、从下往上，左半从上往下：正好逆时针
    return [(0, yv), (.22 * sc, yv + .06), (w * .72, yb - .1), (w, yb), (w + .02 * sc, 1.6)] + top + [(-w - .02 * sc, 1.6), (-w, yb), (-w * .72, yb - .1), (-.22 * sc, yv + .06)]
fan(shield(1.05, .997), M['trim'], .006, rings=10)
fan(shield(1.0, .99), M['shield'], .012, rings=10)
fan(rrect(-.66, .66, 1.16, 2.06, .12), M['wind'], .02, rings=8)                           # 大挡风玻璃
fan(rrect(-.48, .48, 2.15, 2.3, .03), M['dest'], .024, rings=3)                    # 目的地屏（红字）
for sx in (1, -1):                                                                  # V 边上的白色 LED 灯带（一节节小灯）
    for j in range(5):
        u = .12 + j * .15; xa = sx * (.98 - u * .95); y0 = 1.0 - u * .5
        fan(rrect(min(xa, xa + sx * .1), max(xa, xa + sx * .1), y0 - .022, y0 + .022, .015, 2), M['led2'], .016, rings=1)
fan(rrect(-.1, .1, .64, .84, .025, 2), M['trim'], .018, rings=2)                    # M 标：白底
fan([(0, .66), (.075, .77), (.075, .815), (0, .705)], M['stripe'], .021, rings=1); fan([(-.075, .77), (0, .66), (0, .705), (-.075, .815)], M['stripe'], .021, rings=1)   # M 标：橙色 V
for sx in (1, -1):                                                                  # 左右黑色灯槽 + 里面的头灯
    fan(rrect(min(sx * .42, sx * .86), max(sx * .42, sx * .86), .38, .5, .05, 3), M['band'], .008, rings=2)
    fan(rrect(min(sx * .6, sx * .82), max(sx * .6, sx * .82), .41, .47, .025, 2), M['head'], .012, rings=1)
fan(rrect(-.4, .4, -.44, .16, .08, 3), M['under'], .006, rings=3)                  # 车钩凹位
B(M['bogie'], -.16, .16, -.4, -.14, zf(0, -.27) - .05, zf(0, -.27) + .3)           # 车钩
B(M['bogie'], -1.05, 1.05, -.8, -.6, HB - .2, ZF0 + .1)                            # 车头下面深色裙板（缩在里面）
B(M['under'], -.7, .7, 0, 2.0, HB - .07, HB - .03)                                 # 车厢里看：司机室隔墙（封住贯通道门洞）
B(M['frame'], -.3, .3, .2, 1.95, HB - .08, HB - .07)                               # 司机室门
cab_objs = lib.build(0, 40)

# ---------------- 乘客小人（Q 版：大头、圆身子；每节一份，实例化）----------------
lib.BMS.clear()
SKIN = mat('p_skin', '#f2c9a6', .7); HAIR = mat('p_hair', '#2b2420', .8); PANTS = mat('p_pants', '#3a4250', .8); SHOE = mat('p_shoe', '#25272a', .8)
SHIRTS = [mat('p_shirt1', '#3f7fc4', .8), mat('p_shirt2', '#e8a33a', .8), mat('p_shirt3', '#d9dcdf', .8), mat('p_shirt4', '#c45a6a', .8), mat('p_shirt5', '#5aa36a', .8)]
def person(x, z, face, sitting, shirt, bag=False):
    # face：+1 面朝 +X、-1 面朝 -X（坐在两侧长椅上）、0 面朝 +Z（站着）
    fx, fz = (face, 0) if face else (0, 1)
    hip = .46 if sitting else .82; torso = .5
    sph(*G(x, hip + torso * .5 + .02, z), .2, shirt, 10, 1.25)                              # 身子
    sph(*G(x, hip + torso + .22, z), .2, SKIN, 12)                                         # 头（Q 版大头）
    sph(*G(x - fx * .02, hip + torso + .27, z - fz * .02), .205, HAIR, 12, .8)               # 头发
    for s2 in (-1, 1):                                                                     # 两条腿
        ox, oz = (0, s2 * .09) if face else (s2 * .09, 0)
        if sitting:
            bar(G(x + ox, hip, z + oz), G(x + ox + fx * .38, hip, z + oz + fz * .38), .11, .11, PANTS)
            bar(G(x + ox + fx * .4, hip, z + oz + fz * .4), G(x + ox + fx * .42, .05, z + oz + fz * .42), .1, .1, PANTS)
            box(*G(x + ox + fx * .46, 0, z + oz + fz * .46), .14 if face else .1, .1 if face else .14, .06, SHOE)
        else:
            bar(G(x + ox, hip, z + oz), G(x + ox, .06, z + oz), .12, .12, PANTS); box(*G(x + ox + fx * .04, 0, z + oz + fz * .04), .1, .14, .06, SHOE)
    for s2 in (-1, 1):                                                                     # 胳膊
        ox, oz = (0, s2 * .23) if face else (s2 * .23, 0)
        if sitting: bar(G(x + ox, hip + torso * .85, z + oz), G(x + ox + fx * .2, hip + .12, z + oz + fz * .2), .08, .08, shirt)
        else: bar(G(x + ox, hip + torso * .85, z + oz), G(x + ox * 1.1, hip + torso + .55 if s2 > 0 else hip + .15, z + oz), .08, .08, shirt)
    if bag: box(*G(x - fx * .12 - (0 if face else 0), hip + .1, z - fz * .12), .25, .12, .3, PANTS)
# 坐着的（两侧长椅），站着的（拉吊环 / 门边）
person(-1.05, -4.6, 1, True, SHIRTS[0]); person(-1.05, -3.6, 1, True, SHIRTS[1], True); person(1.05, -0.6, -1, True, SHIRTS[2]); person(1.05, .9, -1, True, SHIRTS[3])
person(-1.05, 4.9, 1, True, SHIRTS[4]); person(1.05, 4.2, -1, True, SHIRTS[0], True); person(-1.05, 8.6, 1, True, SHIRTS[2])
person(.45, -1.4, 0, False, SHIRTS[1]); person(-.4, 3.3, 0, False, SHIRTS[3], True)
pass_objs = lib.build(0, 40)

# ---------------- 分组 + 导出 ----------------
def group(name, objs):
    e = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(e)
    for o in objs: o.name = name + '__' + o.data.materials[0].name; o.parent = e
    return e
for nm, ob in (('car_ext', ext_objs), ('car_glass', glass_objs), ('car_int', int_objs), ('car_int_hi', inthi_objs), ('door_leaf', door_objs), ('cab', cab_objs), ('passengers', pass_objs)):
    group(nm, ob)
def tris(objs):
    n = 0
    for o in objs: o.data.calc_loop_triangles(); n += len(o.data.loop_triangles)
    return n
for nm, ob in (('car_ext', ext_objs), ('car_glass', glass_objs), ('car_int', int_objs), ('car_int_hi', inthi_objs), ('door_leaf', door_objs), ('cab', cab_objs), ('passengers', pass_objs)):
    print('PART', nm, 'tris', tris(ob), 'meshes', len(ob), flush=True)
fp = os.path.join(lib.ROOT, 'assets', 'bld', 'metro_car.glb')
bpy.ops.export_scene.gltf(filepath=fp, export_format='GLB', export_apply=True, export_extras=True, export_yup=True, export_texcoords=False, export_normals=True, use_selection=False, export_cameras=False, export_lights=False)
print('EXPORTED', fp, os.path.getsize(fp) / 1e6, 'MB', flush=True)
if 'render' in lib.ARGS:
    # 预览：车头 3/4 外观 + 车厢里
    sc = bpy.context.scene
    try: sc.render.engine = 'BLENDER_EEVEE'
    except Exception: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x, sc.render.resolution_y = 1000, 640
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.85, .88, .92, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9
    sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 2.5; so = bpy.data.objects.new('s', sun); so.rotation_euler = (.7, 0, -.6); sc.collection.objects.link(so)
    cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
    cab = bpy.data.objects['cab']
    out = lib.ARGS[lib.ARGS.index('render') + 1]
    def shot(name, loc, tgt, lens):
        cam.location = loc; cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); cd.lens = lens
        sc.render.filepath = os.path.join(out, name + '.png'); bpy.ops.render.render(write_still=True)
    shot('ext_front', G(4.5, 2.2, HB + 6.5), G(0, 1.0, HB - 1.5), 35)
    shot('ext_head', G(0, 1.5, HB + 9), G(0, 1.1, HB), 50)          # 正面（对照实拍）
    shot('ext_side', G(7.5, 1.2, 0), G(0, 1.0, 0), 28)
    shot('int', G(0, 1.55, -HB + .6), G(0, 1.3, 3), 18)

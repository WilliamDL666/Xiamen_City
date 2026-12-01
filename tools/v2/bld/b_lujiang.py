# 鹭江宾馆（鹭江道 54 号）：七层红砖楼、米白窗套和窗下米白饰板、一列列白栏杆阳台、檐口一圈绿色琉璃瓦坡檐；
#   C 形平面 = 临海直墙 + 大圆弧，转角处一段石壁柱的圆鼓楼（高一层，顶层拱窗）+ 石柱瓦顶门廊
# 依据（按优先级）：
#   1. 实景照片 参考图/10_鹭江宾馆_白天.jpg、11_鹭江宾馆_夜景.jpg（维基共享资源）：红砖墙、成对的窗、窗下米白饰板，
#      圆鼓楼两侧各一道宽石材「塔」，首层花岗岩基座，阳台是米白中式回纹栏板，檐下一排小灯笼，翘角绿琉璃瓦
#   2. v2/xmmarks.js 鹭江宾馆段 + v2/guide.js：七层红砖、白栏杆阳台、琉璃瓦坡檐、石柱瓦顶门廊、C 形平面
#   3. 生成参考图 08（非概念，和照片一致）
# 占地 / 坐标：沿用 assets/xmmarks/lujiang_fp.json（outer 是 Blender 局部坐标，正面 -Y；porch = [x, y, 外法线角]），
#   和旧的 assets/xmmarks/lujiang.glb 同一套 c / face（fp.json 的 lujiang），可以直接替换
# 刻意简化：窗按「一开间一条竖窗带 + 每层一块米白饰板」做，不逐扇开洞（开间 ~70 个，逐扇开洞面数超标）；回纹栏板做成实心白栏板
import sys, os, json, math, bmesh
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, cyl, prism, ring, loft, offset, resample, railing, mat, glass, P
from mathutils import Vector

lib.reset()
HERE = os.path.dirname(__file__)
FPJ = json.load(open(os.path.join(HERE, '..', '..', '..', 'assets', 'xmmarks', 'lujiang_fp.json'), encoding='utf-8'))
O = [tuple(p) for p in FPJ['outer']]           # 逆时针（面积为正），外法线 = 边方向的右手
STREET = FPJ['street']
MX, MY, SA = FPJ['porch']

G1 = 5.2                 # 首层花岗岩基座
FH = 3.4                 # 二到七层层高
NF = 6
EAVE = G1 + FH * NF      # 25.6 檐口
BAY = 4.3                # 开间

brick = mat('brick_lj', '#c65a42', .85)                                   # 偏暖砖红
granite = mat('granite_lj', '#d9cdb4', .8)                                # 首层花岗岩、石壁柱
stone = mat('stone_lj', '#e8dfc8', .7)                                    # 米黄石材（鼓楼、塔）
trim = bevel(mat('trim_lj', '#f3ecdb', .6), 0)                            # 米白窗套、饰板、栏板（多，不倒角）
win = bevel(glass('win_lj', '#58798f', rough=.15, metal=.15), 0)          # 老楼的窗偏深灰蓝，压得住红砖
lit = bevel(mat('lantern_lj', '#ffcf7a', .5, emit=.0, lit=True), 0)       # 檐下小灯笼（夜里亮）
tile = bevel(mat('tile_lj', P['green_tile'], .55), 0)                               # 绿琉璃瓦
fascia = bevel(mat('fascia_lj', '#a8473a', .7), 0)                         # 檐口下红色封檐板
roofm = mat('roof_lj', P['roof'], .85)
lobby = mat('lobby_lj', '#f1d7a6', .7, lit=True)                          # 门廊里的暖光墙


def frame_at(p, t):
    nrm = Vector((t.y, -t.x)); return nrm, math.atan2(t.y, t.x)


# ---------------------------------------------------------------- 圆鼓楼：以门廊为中心的一段圆弧，比墙面鼓出 2 米
NP = Vector((math.cos(SA), math.sin(SA)))
RD, SPAN = 30.0, .52
FRONT = Vector((MX, MY)) + NP * 2.0
CD = FRONT - NP * RD
def dpt(a, r=RD): return CD + Vector((math.cos(SA + a), math.sin(SA + a))) * r
def in_drum(p):
    d = Vector(p) - CD; a = math.atan2(d.y, d.x) - SA; a = (a + math.pi) % (2 * math.pi) - math.pi
    return RD - 4 < d.length < RD + 1.2 and abs(a) < SPAN + .1          # 只认鼓楼外墙那一圈（内院那几段墙离圆心近，不算）

NA = 14; DT = EAVE + 5.4                                                                 # 鼓楼多一层（八层拱窗）
outer_arc = [dpt(-SPAN + 2 * SPAN * k / NA) for k in range(NA + 1)]
COURT = [Vector(O[i]) for i in range(10, 17)]                                         # 内院一侧的折线（OSM 边 10–16）
def r_in(a):
    """从鼓楼圆心沿 SA+a 方向的射线，碰到内院墙的距离（鼓楼八层的内墙就贴在这条线上）"""
    d = Vector((math.cos(SA + a), math.sin(SA + a))); best = RD - 21
    for q0, q1 in zip(COURT, COURT[1:]):
        e = q1 - q0; den = d.x * e.y - d.y * e.x
        if abs(den) < 1e-9: continue
        w = q0 - CD; r = (w.x * e.y - w.y * e.x) / den; u = (w.x * d.y - w.y * d.x) / den
        if 0 <= u <= 1 and r > 0: best = r if best == RD - 21 else min(best, r)
    return best
inner_arc = [dpt(SPAN - 2 * SPAN * k / NA, r_in(SPAN - 2 * SPAN * k / NA)) for k in range(NA + 1)]   # 鼓楼八层一直做到内院墙
drum = [tuple(v) for v in outer_arc + inner_arc]
top = [tuple(dpt(-SPAN + 2 * SPAN * k / NA, RD - .9)) for k in range(NA + 1)] + [tuple(v) for v in inner_arc]
# 外轮廓并上鼓楼：落在鼓楼里的 OSM 顶点换成鼓楼圆弧
O2, ISARC = [], []
for q in O:
    if in_drum(q):
        if not any(ISARC): O2 += [tuple(v) for v in outer_arc]; ISARC += [True] * len(outer_arc)
        continue
    O2.append(q); ISARC.append(False)


ridge_m = bevel(mat('ridge_lj', '#2c6a4c', .55), 0)                                  # 深绿屋脊
ridge_red = bevel(mat('ridge_red_lj', '#b04a3a', .6), 0)                    # 脊上一道红线


def hip_roof(pts, prof, keep=lambda i: True, d_override=None, collapse=(), ridge_h=.3, target=None, skip=lambda p: False):
    """绿琉璃瓦坡屋面：沿轮廓一圈圈往里收、往上抬（prof = [(偏移, 高), ...]，第一圈是檐口外沿，最后一圈是屋脊）。
    下凹的曲线（檐口平、近脊陡）= 中式屋面；最后一圈是一条细长的环，做成深绿屋脊 + 红脊线。
    d_override(i) 给某些顶点换外沿偏移（鼓楼那段把檐口缩进墙里藏起来）；collapse = 要并成一个点的屋脊顶点组（翼端的歇山/四坡收头）"""
    m = len(pts); rings = []
    for k, (d, z) in enumerate(prof):
        r = offset(pts, d)
        if k == 0 and d_override:
            alt = {}
            for i in range(m):
                dd = d_override(i)
                if dd is not None: alt.setdefault(dd, offset(pts, dd)); r[i] = alt[dd][i]
        rings.append([list(q) for q in r])
    for grp in collapse:                                                       # 翼端几个屋脊点并成一点
        for k in range(1, len(prof)):
            f = (len(prof) - 1 - k) / (len(prof) - 1)                          # 越靠屋脊并得越彻底
            cx = sum(rings[k][i][0] for i in grp) / len(grp); cy = sum(rings[k][i][1] for i in grp) / len(grp)
            for i in grp: rings[k][i] = [cx + (rings[k][i][0] - cx) * f, cy + (rings[k][i][1] - cy) * f]
    bm = target if target is not None else lib.bm_of(tile)
    vs = [[bm.verts.new((q[0], q[1], z)) for q in r] for r, (d, z) in zip(rings, prof)]
    for a, b in zip(vs, vs[1:]):
        for i in range(m):
            j = (i + 1) % m
            if a[i] is a[j] or b[i] is b[j]: continue
            try: bm.faces.new((a[i], a[j], b[j], b[i]))
            except ValueError: pass
    zt = prof[-1][1]; top_r = rings[-1]
    # 屋脊：最后一圈是一条 1–2 米宽的细环（盝顶式的窄平顶），顶面盖瓦，两条长边各压一道深绿屋脊 + 红脊线
    try: bm.faces.new([bm.verts.new((q[0], q[1], zt)) for q in top_r])        # 窄平顶盖瓦（n 边形，导出时自己三角化）
    except ValueError: pass
    for i in range(m):
        j = (i + 1) % m
        if (Vector(top_r[j]) - Vector(top_r[i])).length > .3 and not skip((Vector(top_r[i]) + Vector(top_r[j])) / 2):
            bar((top_r[i][0], top_r[i][1], zt + ridge_h / 2), (top_r[j][0], top_r[j][1], zt + ridge_h / 2), .6, ridge_h + .1, ridge_m)
            bar((top_r[i][0], top_r[i][1], zt + ridge_h + .1), (top_r[j][0], top_r[j][1], zt + ridge_h + .1), .22, .14, ridge_red)
    po = offset(pts, prof[0][0] + .05)                                         # 檐口外沿红封檐板
    for i in range(m):
        j = (i + 1) % m
        if keep(i) and not skip((Vector(po[i]) + Vector(po[j])) / 2): bar((po[i][0], po[i][1], prof[0][1] - .2), (po[j][0], po[j][1], prof[0][1] - .2), .3, .45, fascia)


def eave_band(pts, keep, d0, d1, z0, z1, fz=None):
    """一圈坡檐，但只做 keep(i) 为真的边（鼓楼那段不做坡檐，做栏杆）：外沿 d0、内沿 d1，从 z0 斜到 z1；外沿下面一根红封檐板"""
    po, pi = offset(pts, d0), offset(pts, d1); pf = offset(pts, d0 + .05); bm = lib.bm_of(tile); m = len(pts)
    for i in range(m):
        if not keep(i): continue
        j = (i + 1) % m
        v = [bm.verts.new((po[i][0], po[i][1], z0)), bm.verts.new((po[j][0], po[j][1], z0)), bm.verts.new((pi[j][0], pi[j][1], z1)), bm.verts.new((pi[i][0], pi[i][1], z1))]
        bm.faces.new(v)
        bar((pf[i][0], pf[i][1], z0 - .2), (pf[j][0], pf[j][1], z0 - .2), .3, .45, fascia)


# ---------------------------------------------------------------- 主体：砖墙芯 + 首层花岗岩基座
prism(O2, 0, EAVE + .2, brick)
ring(offset(O2, .35), offset(O2, -.3), 0, G1, granite)
ring(offset(O2, .5), offset(O2, -.3), G1 - .1, G1 + .5, trim)               # 基座上沿一道白线脚
ring(offset(O2, .3), offset(O2, -.3), EAVE - .6, EAVE - .1, trim)          # 檐下白线脚

# 开间：每层一扇窗（深灰蓝玻璃）+ 两侧通高的细白窗套 + 层间窗下米白饰板；首层一扇大窗；街面加阳台、檐下小灯笼
def bay(p, t, ww, panels=True):
    nrm = Vector((t.y, -t.x)); rz = math.atan2(t.y, t.x)
    for r in range(NF):
        z = G1 + r * FH
        c = p + nrm * .03; box(c.x, c.y, z + .8, ww, .1, 2.1, win, rz)                       # 窗
        if panels and r > 0:
            f = p + nrm * .08; box(f.x, f.y, z - .25, ww * .72, .16, .62, trim, rz)           # 窗下米白饰板
    for s in (-1, 1):
        f = p + t * (s * (ww / 2 + .08)) + nrm * .07
        box(f.x, f.y, G1 + .6, .16, .14, EAVE - G1 - 1.1, trim, rz)                          # 两侧白窗套
    g = p + nrm * .38; box(g.x, g.y, .6, ww + .2, .1, 3.6, win, rz)                          # 首层大窗


n = len(O); bal_k = 0
for i in range(n):
    a, b = Vector(O[i]), Vector(O[(i + 1) % n]); L = (b - a).length
    t = (b - a) / L; nrm, rz = frame_at(a, t); street = STREET[i]
    nb = max(1, round(L / BAY)); bw = L / nb
    for k in range(nb):
        p = a + t * (bw * (k + .5))
        if in_drum(p): continue
        ww = min(2.3, bw * .54)
        bay(p, t, ww)
        if True:
            if bw > 3 and (bal_k % 2 == 1) and i != 17:
                for r in range(1, NF):                                                 # 三到七层阳台
                    z = G1 + r * FH; d = 1.3; bwid = ww + 1.0
                    s0 = p + nrm * (d / 2 + .1)
                    box(s0.x, s0.y, z - .15, bwid, d, .25, trim, rz)                   # 阳台板
                    s1 = p + nrm * (d + .05)
                    box(s1.x, s1.y, z + .1, bwid, .16, 1.0, trim, rz)                  # 前栏板（回纹栏板简化成实心）
            bal_k += 1
            if not street: continue
            lp = p + t * (bw / 2) + nrm * .25
            box(lp.x, lp.y, EAVE - 2.9, .4, .35, .65, lit, rz)                         # 檐下一排小灯笼（在窗间墙上）
            box(lp.x, lp.y, G1 - 1.6, .35, .3, .55, lit, rz)                           # 首层上沿的壁灯

# 转角石材竖条（几个凸角：左翼两角、弧翼尽头）
for i in (0, 1, 8, 9, 17):
    p = Vector(O[i]); a = Vector(O[i - 1]); b = Vector(O[(i + 1) % n])
    bis = ((p - a).normalized() - (b - p).normalized())
    if bis.length < 1e-6: continue
    rz = math.atan2((b - p).y, (b - p).x)
    box(p.x, p.y, G1, 2.2, 2.2, EAVE - G1 - .4, granite, rz)

# ---------------------------------------------------------------- 坡檐：一圈绿琉璃瓦斜坡 + 红封檐板 + 平屋面
# 两翼 + 圆弧段整个盖绿琉璃瓦坡屋面，往里收到各翼中线成屋脊；左翼尽头、弧翼尽头收成四坡头
def idx(q): return min(range(len(O2)), key=lambda i: (O2[i][0] - q[0]) ** 2 + (O2[i][1] - q[1]) ** 2)
ENDS = [(idx((45.03, 19.66)), idx((41.45, 24.35)), idx((25.31, 26.68))), (idx((-43.61, 26.68)), idx((-23.79, 26.51)))]
def in_wedge(p, pad=0.0):
    d = Vector((p[0], p[1])) - CD; a = math.atan2(d.y, d.x) - SA; a = (a + math.pi) % (2 * math.pi) - math.pi
    return d.length > 2 and abs(a) < SPAN + pad
TB = bmesh.new()
hip_roof(O2, [(1.7, EAVE + .3), (-2.4, EAVE + 1.3), (-6.4, EAVE + 2.9), (-9.95, EAVE + 4.7)], target=TB, skip=lambda q: in_wedge(q, .02),
         keep=lambda i: not (ISARC[i] and ISARC[(i + 1) % len(O2)]),
         collapse=ENDS)
SEAM = {}
for sg in (-1, 1):                                                                       # 两翼主屋面在鼓楼两条径向线上切断
    a = SA + sg * SPAN; nn = Vector((-math.sin(a), math.cos(a), 0))
    bmesh.ops.bisect_plane(TB, geom=TB.verts[:] + TB.edges[:] + TB.faces[:], dist=1e-4, plane_co=(CD.x, CD.y, 0), plane_no=nn)
    dirv = Vector((math.cos(a), math.sin(a)))
    SEAM[sg] = sorted([v.co.copy() for v in TB.verts if abs((Vector((v.co.x, v.co.y)) - CD).dot(nn.xy)) < 2e-3
                       and (Vector((v.co.x, v.co.y)) - CD).dot(dirv) > 3], key=lambda c: (Vector((c.x, c.y)) - CD).length)
bmesh.ops.delete(TB, geom=[f for f in TB.faces if in_wedge(f.calc_center_median(), -1e-3)], context='FACES')
bmesh.ops.delete(TB, geom=[v for v in TB.verts if not v.link_faces], context='VERTS')
_bm = lib.bm_of(tile); _map = {v: _bm.verts.new(v.co) for v in TB.verts}                 # 搬回瓦面那份网格
for f in TB.faces:
    try: _bm.faces.new([_map[v] for v in f.verts])
    except ValueError: pass
TB.free()
for sg, pts_ in SEAM.items():                                                            # 接缝：贴着鼓楼侧墙一道深绿屋脊（从檐口爬到屋脊再下到内院檐口）
    pts_ = [c for k, c in enumerate(pts_) if k == 0 or (c - pts_[k - 1]).length > .05]
    for c0, c1 in zip(pts_, pts_[1:]):
        bar((c0.x, c0.y, c0.z + .2), (c1.x, c1.y, c1.z + .2), .7, .45, ridge_m)
# 翘角：几个凸角上一根往上翘的瓦脊
for i in (0, 1, 8, 9, 17):
    p = Vector(O[i]); a = Vector(O[i - 1]); b = Vector(O[(i + 1) % n])
    out = ((Vector(((p - a).y, -(p - a).x)).normalized() + Vector(((b - p).y, -(b - p).x)).normalized())).normalized()
    q0 = p - out * 1.2; q1 = p + out * 2.8
    bar((q0.x, q0.y, EAVE + 2.2), (q1.x, q1.y, EAVE + 1.0), .5, .5, tile)
    bar((q1.x, q1.y, EAVE + .95), (q1.x + out.x * .9, q1.y + out.y * .9, EAVE + 1.7), .45, .45, tile)

# ---------------------------------------------------------------- 圆鼓楼
prism(top, EAVE, DT, stone)                                                              # 八层：往里退一点的石材圈
for k in range(NA):                                                                      # 七层顶石檐（只沿鼓楼外弧）
    q0, q1 = dpt(-SPAN + 2 * SPAN * k / NA, RD + .1), dpt(-SPAN + 2 * SPAN * (k + 1) / NA, RD + .1)
    bar((q0.x, q0.y, EAVE - .5), (q1.x, q1.y, EAVE - .5), 1.0, 1.4, stone)
railing([tuple(dpt(-SPAN + 2 * SPAN * k / NA, RD - .45)) for k in range(NA + 1)], EAVE + .2, 1.0, trim, post=.6, w=.12, closed=False)
# 鼓楼开间：石壁柱 + 砖窗带 + 白饰板；八层拱窗
NBD = 7
for k in range(NBD + 1):                                                                 # 石壁柱
    a = -SPAN + 2 * SPAN * k / NBD; p = dpt(a, RD + .3); t = Vector((-math.sin(SA + a), math.cos(SA + a)))
    box(p.x, p.y, G1 + .5, 1.0, 1.0, EAVE - G1 - 1.7, stone, math.atan2(t.y, t.x))
for k in range(NBD):
    a = -SPAN + 2 * SPAN * (k + .5) / NBD; t = Vector((-math.sin(SA + a), math.cos(SA + a))); rz = math.atan2(t.y, t.x)
    p = dpt(a); nrm = Vector((t.y, -t.x)); ww = 2.2
    bay(p, t, ww)
    q = dpt(a, RD - .9) + nrm * .03                                                       # 八层拱窗：方窗 + 上面半圆
    box(q.x, q.y, EAVE + 1.4, ww, .1, 2.2, win, rz)
    cyl(q.x - nrm.x * .05, q.y - nrm.y * .05, EAVE + 3.6, ww / 2, .12, win, seg=12, axis='Y', rot=rz)
    for s in (-1, 1):
        f = dpt(a, RD - .9) + t * (s * (ww / 2 + .7)) + nrm * .15; box(f.x, f.y, EAVE + .2, .6, .3, DT - EAVE - .4, trim, rz)
# 鼓楼八层朝内院那面也开拱窗（不然从内院看是一整块米色墙）
for k in range(6):
    a = -SPAN + 2 * SPAN * (k + .5) / 6; u = Vector((math.cos(SA + a), math.sin(SA + a))); t = Vector((u.y, -u.x)); nrm = -u
    rz = math.atan2(t.y, t.x); q = dpt(a, r_in(a)) + nrm * .03; ww = 2.0
    box(q.x, q.y, EAVE + 1.4, ww, .1, 2.2, win, rz)
    cyl(q.x - nrm.x * .05, q.y - nrm.y * .05, EAVE + 3.6, ww / 2, .12, win, seg=12, axis='Y', rot=rz)
    for s_ in (-1, 1):
        f = dpt(a, r_in(a)) + t * (s_ * (ww / 2 + .7)) + nrm * .15; box(f.x, f.y, EAVE + .2, .6, .3, DT - EAVE - .4, trim, rz)
# 鼓楼八层两头的径向山墙：主屋面低的两端各开一扇小拱窗（中段被两翼屋脊挡住，不开）
for sg in (-1, 1):
    a = sg * SPAN; u = Vector((math.cos(SA + a), math.sin(SA + a))); nrm = Vector((-u.y, u.x)) * sg; t = Vector((-nrm.y, nrm.x))
    rz = math.atan2(t.y, t.x); r0, r1 = RD - .9, r_in(a)
    for f in (.14, .86):
        q = dpt(a, r0 + (r1 - r0) * f) + nrm * .03; ww = 1.4
        box(q.x, q.y, EAVE + 2.3, ww, .1, 1.6, win, rz)
        cyl(q.x - nrm.x * .05, q.y - nrm.y * .05, EAVE + 3.9, ww / 2, .12, win, seg=10, axis='Y', rot=rz)
        c = dpt(a, r0 + (r1 - r0) * f) + nrm * .06; box(c.x, c.y, EAVE + 2.1, ww + .4, .12, .2, trim, rz)
# 鼓楼两侧的宽石材「塔」（照片里鼓楼左右两道米黄石条，比两翼高出一截）
for s in (-1, 1):
    a = s * (SPAN + .05); p = dpt(a, RD - .6); t = Vector((-math.sin(SA + a), math.cos(SA + a)))
    box(p.x, p.y, 0, 6.0, 4.4, EAVE - .7, granite, math.atan2(t.y, t.x))                    # 顶在檐下，坡檐盖住
# 鼓楼顶：一圈翘檐绿瓦
# 鼓楼顶：顺着圆弧扫出来的弧形绿瓦屋面（前后两坡下凹，两头收成四坡），屋脊深绿 + 红脊线
FR = [(0.0, 0.0, SPAN + .07), (.142, 1.3, SPAN + .03), (.292, 3.4, SPAN - .06), (.5, 5.4, SPAN - .2),
      (.708, 3.4, SPAN - .06), (.858, 1.3, SPAN + .03), (1.0, 0.0, SPAN + .07)]     # (外檐→内檐的比例, 高, 半角)：两头四坡
def rpt(f, a):
    r0, r1 = RD + 1.6, r_in(max(-SPAN, min(SPAN, a))) - 1.4                              # 外檐挑出 1.6，内院一侧挑出 1.4
    return dpt(a, r0 + (r1 - r0) * f)
NJ = 18; zb = DT + .2; bm = lib.bm_of(tile); grid = []
for f_, h_, A_ in FR:
    grid.append([bm.verts.new((*rpt(f_, -A_ + 2 * A_ * j / NJ), zb + h_)) for j in range(NJ + 1)])
for i in range(len(FR) - 1):
    for j in range(NJ):
        bm.faces.new((grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]))
bm.faces.new([grid[i][0] for i in range(len(FR))][::-1]); bm.faces.new([grid[i][NJ] for i in range(len(FR))])   # 两头四坡收头
ff, hh, AA = FR[3]
rid = [rpt(ff, -AA + 2 * AA * j / NJ) for j in range(NJ + 1)]
for j in range(NJ):
    bar((rid[j].x, rid[j].y, zb + hh + .15), (rid[j + 1].x, rid[j + 1].y, zb + hh + .15), .7, .4, ridge_m)
    bar((rid[j].x, rid[j].y, zb + hh + .4), (rid[j + 1].x, rid[j + 1].y, zb + hh + .4), .25, .14, ridge_red)
for s_ in (-1, 1):                                                           # 斜脊（四个角往檐口）
    for i0 in (0, len(FR) - 1):
        q0 = rpt(FR[i0][0], s_ * FR[i0][2]); q1 = rpt(ff, s_ * AA)
        bar((q0.x, q0.y, zb + .05), (q1.x, q1.y, zb + hh + .1), .45, .35, ridge_m)
for j in range(NJ):                                                          # 前檐红封檐板
    a0 = dpt(-FR[0][2] + 2 * FR[0][2] * j / NJ, RD + 1.65); a1 = dpt(-FR[0][2] + 2 * FR[0][2] * (j + 1) / NJ, RD + 1.65)
    bar((a0.x, a0.y, zb - .2), (a1.x, a1.y, zb - .2), .3, .45, fascia)
# ---------------------------------------------------------------- 门廊：四根方石柱 + 额枋 + 翘角绿瓦歇山顶（游戏里匾额在 v=6.9、高 8.9）
T = Vector((-NP.y, NP.x)); RZ = math.atan2(T.y, T.x)
M0 = Vector((MX, MY)) + NP * 2.0                                                         # 鼓楼墙面
def pv(u, v): return M0 + T * u + NP * (v - 2.0)
for u in (-7.0, -2.6, 2.6, 7.0):
    c = pv(u, 6.0)
    box(c.x, c.y, 0, 1.5, 1.5, .6, granite, RZ)                                          # 柱础
    box(c.x, c.y, .6, 1.15, 1.15, 6.7, stone, RZ)                                        # 方石柱
    box(c.x, c.y, 7.2, 1.5, 1.5, .35, granite, RZ)                                       # 柱头
c = pv(0, 2.7); box(c.x, c.y, 7.4, 16.2, 8.2, 2.2, stone, RZ)                            # 额枋（前面在 v=6.8）
c = pv(0, 2.7); box(c.x, c.y, 9.6, 17.0, 8.8, .35, fascia, RZ)
c = pv(0, 2.4); box(c.x, c.y, 0, 12.5, 3.0, 4.2, lobby, RZ)                              # 门里的暖光
c = pv(0, 2.0); box(c.x, c.y, -.05, 18.5, 9.8, .15, granite, RZ)                         # 台阶平台
rr = [tuple(pv(u, v)) for u, v in ((-9.8, -1.3), (9.8, -1.3), (9.8, 8.4), (-9.8, 8.4))]
rt = [tuple(pv(u, v)) for u, v in ((-6.0, 2.6), (6.0, 2.6), (6.0, 4.2), (-6.0, 4.2))]
loft([(rr, 9.9), (rt, 12.6)], tile)
c = pv(0, 3.4); box(c.x, c.y, 12.5, 12.6, .5, .5, tile, RZ)                              # 正脊
for su in (-1, 1):                                                                        # 前两角翘起
    p = pv(su * 9.8, 8.4); dd = (T * su + NP).normalized()
    bar((p.x - dd.x * 1.2, p.y - dd.y * 1.2, 10.4), (p.x + dd.x * 1.0, p.y + dd.y * 1.0, 10.0), .45, .45, tile)
    bar((p.x + dd.x * 1.0, p.y + dd.y * 1.0, 9.95), (p.x + dd.x * 1.7, p.y + dd.y * 1.7, 10.8), .4, .4, tile)

lib.finish('lujiang', bevel=.08, res=(1500, 1000))

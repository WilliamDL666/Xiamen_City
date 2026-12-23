# 磐基中心外壳（地编 12-24，方案见 docs/会话笔记/地编-交接.md「磐基中心：酒红加金」）。形体和 12-08 的旧模型一样：弧面裙楼 20 米、宽板写字楼 58 米、塔楼 104 米。旧模型留给 ?oldmalls4（assets/tripo/out/paji_old.glb）
# 坐标 = 室内本地坐标（v2/mall_paji.js）：Blender x = 本地 x，y = −本地 z；弧墙圆心本地 (0, −95.3)、外皮半径 129.4。门的位置和朝向照 mall_paji.js 的 doors，一处不动
# 外框两边对称（x ±60.35，z ±40.35），导入时按外框取中心，正好还是本地原点
# 用法：python -X utf8 -B tools/v2/mall_tex_paji.py signs；blender -b -P tools/v2/mall_paji_shell.py → raw/mall_build/lm_paji2.glb；拷成 assets/tripo/lm_paji.glb 后跑 tripo_import.py -- --only paji --force --png
ROOT = 'F:/ZUOPINJI/XiamenToyCity/'
exec(open(ROOT + 'raw/mall_build/mk.py', encoding='utf-8').read())
import sys, json, math; sys.path.insert(0, ROOT + 'tools/v2'); sys.dont_write_bytecode = True
import mall_front_tex as FT, mall_tex_shop as ST, mall_tex_paji as PT
reset()
exec(open(OUT + 'detail.py', encoding='utf-8').read()); kit_mats()
KINDS = ('jewel', 'bag', 'wear', 'watch')
for k in KINDS: tex('pj_w_' + k, 640, 364, PT.f_grand(k))
SM = {'wear': FT.f_win(0, PT.WINE), 'bags': FT.f_win(1, PT.WINE), 'cafe': FT.f_win(2, PT.WINE), 'gem': FT.f_win(3, PT.WINE), **{k: f(PT.WINE) for k, f in ST.KINDS.items()}}
for k, f in SM.items(): tex('pj_s_' + k, 288, 190, f)
for n, w, h, f, m in (('pj_dia', 96, 96, PT.f_dia, (1.6, 1.6)), ('pj_tall', 112, 276, PT.f_tall, (3, 7.4)), ('pj_office', 112, 134, PT.f_office, (3.2, 3.8)), ('pj_tower', 112, 128, PT.f_tower, (3.5, 4)), ('pj_lens', 64, 64, PT.f_lens, (2.5, 2.5)),
                      ('pj_door', 128, 296, lambda a: FT.f_door(a, PT.WINE2, PT.WINE), (1.7, 4.6)), ('pj_stone', 128, 64, FT.f_stone(PT.CREAM, '#ecd09e'), (3, 1.5))): tex(n, w, h, f); TEXM[n] = m
SUV = json.load(open(OUT + 'paji_signs.json', encoding='utf-8')); _sg = np.load(OUT + 'paji_signs.npy'); tex('pj_sign', _sg.shape[1], _sg.shape[0], lambda a: a.__setitem__((Ellipsis, slice(0, 3)), _sg / 255.0))
FLAT = dict(cream=PT.CREAM, cream2=PT.CREAM2, wine=PT.WINE, wine2=PT.WINE2, deep=PT.DEEP, roof='#e9cfa2', ink=PT.INK, ceil='#fff6e2'); PAL = list(FLAT)
def _pal(a):
    for i, k in enumerate(PAL): a[:, i * 8:i * 8 + 8, :3] = FT.Cl(FLAT[k])
tex('pj_pal', 64, 8, _pal); PUV = {'pj_' + k: ('pj_pal', ((i + .5) / 8, .5)) for i, k in enumerate(PAL)}
for k, c in (('pj_gold', PT.GOLD), ('pj_hi', '#ffd98a'), ('pj_lamp', '#ffedb8')): tex(k, 8, 8, lambda a, c=c: a.__setitem__((Ellipsis, slice(0, 3)), FT.Cl(c)))
EB = {}
for k in ('door', *['w_' + k for k in KINDS]): mat('pf_' + k, bpy.data.images['pj_' + k]); TEXM['pf_' + k] = TEXM.get('pj_' + k, (4, 4))     # 洞口上的远处贴图，和 pj_* 同一张图
def face(m, pts, uvs=None, both=False):
    if m in PUV: m, q = PUV[m]; uvs = [q] * len(pts)
    uvs = uvs or [(.5, .5)] * len(pts)
    if m not in EB: bm = bmesh.new(); EB[m] = (bm, bm.loops.layers.uv.new('UVMap'))
    bm, uv = EB[m]
    for P, U in ((pts, uvs),) + (((pts[::-1], uvs[::-1]),) if both else ()):
        f = bm.faces.new([bm.verts.new(p) for p in P])
        for l, q in zip(f.loops, U): l[uv].uv = q
def eflush():
    for m, (bm, uv) in EB.items():
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.0005); me = bpy.data.meshes.new('e_' + m); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('e_' + m, me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(mat(m))
    EB.clear()
# ---- 直墙：u 沿墙、d 往外 ----
def at(p0, p1, u, d): L_, t, n, a = edge(p0, p1); return (p0[0] + t[0] * u + n[0] * d, p0[1] + t[1] * u + n[1] * d)
def quad(m, p0, p1, u0, u1, z0, z1, d, uv=(0, 0, 1, 1)):
    a, b = at(p0, p1, u0, d), at(p0, p1, u1, d); face(m, [(*a, z0), (*b, z0), (*b, z1), (*a, z1)], [(uv[0], uv[1]), (uv[2], uv[1]), (uv[2], uv[3]), (uv[0], uv[3])])
def tile(m, p0, p1, u0, u1, z0, z1, d, z00=0):              # 平铺：整数格
    c, h = TEXM[m]; n = max(1, round((u1 - u0) / c)); quad(m, p0, p1, u0, u1, z0, z1, d, (0, (z0 - z00) / h, n, (z1 - z00) / h))
def bar(m, p0, p1, u0, u1, d0, d1, z0, z1, F='flrtb'):
    c, h = TEXM.get(m, (4, 4)); a, b, A, B = at(p0, p1, u0, d1), at(p0, p1, u1, d1), at(p0, p1, u0, d0), at(p0, p1, u1, d0); L, w, H = (u1 - u0) / c, (d1 - d0) / c, (z1 - z0) / h; U = lambda q: [(0, 0), (q, 0), (q, H), (0, H)]
    if 'f' in F: face(m, [(*a, z0), (*b, z0), (*b, z1), (*a, z1)], U(L))
    if 'l' in F: face(m, [(*A, z0), (*a, z0), (*a, z1), (*A, z1)], U(w))
    if 'r' in F: face(m, [(*b, z0), (*B, z0), (*B, z1), (*b, z1)], U(w))
    if 't' in F: face(m, [(*a, z1), (*b, z1), (*B, z1), (*A, z1)], [(0, 0), (L, 0), (L, w), (0, w)])
    if 'b' in F: face(m, [(*A, z0), (*B, z0), (*b, z0), (*a, z0)], [(0, 0), (L, 0), (L, w), (0, w)])
# ---- 弧墙：角度从正面中线往 +x 量（度），半径 ----
CY, R = 95.3, 129.4; A9 = math.degrees(math.asin(60 / R))
def P(r, a): a = math.radians(a); return (r * math.sin(a), CY - r * math.cos(a))
def cyl_face(m, r, a0, a1, z0, z1, uv=None, step=1.4):
    n = max(1, math.ceil((a1 - a0) / step - .01)); c, h = TEXM.get(m, (4, 4)); w = math.radians(a1 - a0) * r / c; uv = uv or (0, z0 / h, max(1, round(w)) if m in ('pj_dia', 'pj_tall') else w, z1 / h)
    for i in range(n):
        s, t = i / n, (i + 1) / n; a, b = P(r, a0 + (a1 - a0) * s), P(r, a0 + (a1 - a0) * t); u, v = uv[0] + (uv[2] - uv[0]) * s, uv[0] + (uv[2] - uv[0]) * t
        face(m, [(*a, z0), (*b, z0), (*b, z1), (*a, z1)], [(u, uv[1]), (v, uv[1]), (v, uv[3]), (u, uv[3])])
def ring(m, r0, r1, a0, a1, z, down=False, step=1.4):
    n = max(1, math.ceil((a1 - a0) / step - .01)); c, h = TEXM.get(m, (4, 4))
    for i in range(n):
        s, t = a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n; q = [(*P(r1, s), z), (*P(r1, t), z), (*P(r0, t), z), (*P(r0, s), z)]; q = q[::-1] if down else q; face(m, q, [(p[0] / c, p[1] / h) for p in q])
def band(m, r0, r1, a0, a1, z0, z1, F='ftb', step=1.4):   # 弧形的一条：f 前 t 上 b 下 e 两头
    if 'f' in F: cyl_face(m, r1, a0, a1, z0, z1, step=step)
    if 't' in F: ring(m, r0, r1, a0, a1, z1, step=step)
    if 'b' in F: ring(m, r0, r1, a0, a1, z0, True, step)
    if 'e' in F:
        for a, s in ((a0, 0), (a1, 1)): q = [(*P(r0, a), z0), (*P(r1, a), z0), (*P(r1, a), z1), (*P(r0, a), z1)]; face(m, q[::-1] if s else q)
def fin(m, r, a, w, d, z0, z1): h = math.degrees(w / 2 / r); band(m, r, r + d, a - h, a + h, z0, z1, 'ftbe', 9)
def plate(name, r, a, z, w, h):                                   # 店招牌：酒红底托 + 金边 + 字
    p0, p1 = P(r, a - math.degrees(w / 2 / r)), P(r, a + math.degrees(w / 2 / r)); L = edge(p0, p1)[0]
    bar('pj_gold', p0, p1, -.1, L + .1, -.1, .22, z - .1, z + h + .1); quad('pj_sign', p0, p1, 0, L, z, z + h, .24, SUV[name])
# ---- 裙楼正面（弧墙）：留三个门洞；一楼四间两层高的名品橱窗 ----
DOORS = [(-22.75, -19.75), (-3.2, 3.2), (19.75, 22.75)]; H0, HB, HU, HT = 9.0, 9.3, 11.1, 20.0
# 一楼每间店都和室内 L1 前排的铺位对上（mall_paji.js 的 F0、F2～F7、F9）：洞口 0～OH 敞开（pf_* 是盖在上面的远处贴图，走近由 mall_shell.js 化开），上半截到二层高是灯箱画面
OH = 3.42; BAYS = [(-18.75, -12.95), (-12.75, -4.95), (4.95, 12.75), (12.95, 18.75), (-27.3, -23.95), (23.95, 27.3)]      # 两层高的大框
WINS = [(-18.4, -13.25, 'jewel', '星河生活馆'), (-12.45, -8.25, 'bag', 'COACH'), (-7.75, -5.25, 'wear', '银杏服饰'), (5.25, 7.75, 'bag', 'MICHAEL KORS'), (8.25, 12.45, 'wear', 'TORY BURCH'), (13.25, 18.4, 'jewel', '沙坡珠宝'), (-27.05, -24.2, 'watch', '松风美妆'), (24.2, 27.05, 'watch', '海风护肤')]
E9 = sorted([(a, b, OH) for a, b, k, nm in WINS] + [(a, b, 7.2) for a, b in DOORS]); _a = -A9
for a, b, zt in E9 + [(A9, A9, 0)]:                                  # 首层石墙：门洞、店面洞口留空，洞口里侧做出墙厚
    if a - _a > .02: cyl_face('pj_stone', R, _a, a, 0, HB)
    if b > a: cyl_face('pj_stone', R, a, b, zt, HB)
    if zt == OH: band('pj_cream', R - .4, R, a, b, OH, OH + .1, 'b'); [face('pj_cream', [(*P(R - .4, q), 0), (*P(R, q), 0), (*P(R, q), OH), (*P(R - .4, q), OH)], both=True) for q in (a, b)]; ring('pj_deep', R - .5, R + .34, a, b, .04)
    _a = b
for a, b in DOORS: ring('pj_ceil', R - .4, R, a, b, 4.62, True); cyl_face('pj_lens', R + .02, a, b, 4.62, 7.2, (0, 0, max(1, round(math.radians(b - a) * R / 1.7)), 1)); band('pj_gold', R - .3, R + .1, a, b, 4.56, 4.7)
r = R + .34
for a, b, k, nm in WINS:
    f = min(1, math.radians(b - a) * R / 11.6); U = lambda v0, v1: (.5 - f / 2, v0, .5 + f / 2, v1); v = OH / H0
    cyl_face('pf_w_' + k, R + .12, a, b, 0, OH, U(0, v), 1.3); cyl_face('pj_w_' + k, r, a, b, 4.9, H0, U(.45, 1), 1.3); n = max(2, round((b - a) / 1.68))      # 上半截灯箱画面
    for i in range(1, n): fin('pj_gold', R, a + (b - a) * i / n, .14, .44, 4.9, H0)
    for q in (a, b): fin('pj_gold', R, q, .2, .5, 0, H0)
    band('pj_wine', R, r + .1, a, b, OH + .12, 4.8, 'fb'); band('pj_gold', R, r + .16, a, b, OH, OH + .12, 'fb'); band('pj_gold', R, r + .16, a, b, 4.8, 4.92, 'ft'); plate(nm, r - .08, (a + b) / 2, OH + .22, min(5.0, math.radians(b - a) * R - .7), 1.02)       # 店名横在门楣上
for a, b in BAYS: band('pj_gold', R, r + .16, a, b, H0, H0 + .16, 'fbe'); a_ = (a + b) / 2
for a in (-8, 8): fin('pj_cream', R, a, .7, .5, .55, H0); fin('pj_wine', R, a, .8, .56, 0, .55)
for a in (-18.75, -12.85, 12.85, 18.75, -23.95, 23.95, -27.45, 27.45): fin('pj_cream', R, a, .8, .3, .55, HB); fin('pj_wine', R, a, .9, .4, 0, .55)
cyl_face('pj_dia', R + .3, -A9, A9, HB, HU); band('pj_gold', R, R + .46, -A9, A9, HB - .1, HB + .04); band('pj_gold', R, R + .46, -A9, A9, HU - .04, HU + .1); band('pj_cream', R, R + .7, -A9, A9, HU + .1, HU + .34)
# 楼身：一格 1.33 度（3 米）竖长窗，每道一根细金线从腰线到檐口
N = 40; cyl_face('pj_stone', R, -A9, A9, HU, 11.7); cyl_face('pj_tall', R, -A9, A9, 11.7, 18.6, (0, 0, N, 1), A9 * 2 / N); cyl_face('pj_stone', R, -A9, A9, 18.6, HT)
for i in range(N + 1): a = -A9 + 2 * A9 * i / N; abs(a) > 4.6 and fin('pj_gold', R, a, .13, .34, HU + .34, 18.7)
band('pj_cream', R, R + .55, -A9, A9, 18.7, 19.0); band('pj_gold', R, R + .62, -A9, A9, 19.0, 19.1); cyl_face('pj_wine', R + .35, -A9, A9, 19.1, 20.2); band('pj_gold', R - .5, R + .7, -A9, A9, 20.2, 20.36); band('pj_cream', R - .5, R + .5, -A9, A9, 20.36, 21.1)
# ---- 正门：两根弧面酒红菱格大柱、金字横匾、弧形大雨棚（前沿本地 z 40.35）----
for s in (-1, 1):
    a = s * 3.95; band('pj_dia', R, R + 1.5, a - .52, a + .52, .7, 17.6, 'f', .6); band('pj_wine', R, R + 1.5, a - .52, a + .52, .7, 17.6, 'e'); band('pj_deep', R, R + 1.7, a - .62, a + .62, 0, .7, 'fte', .6); band('pj_gold', R, R + 1.62, a - .58, a + .58, .7, .84, 'fte'); band('pj_gold', R, R + 1.7, a - .6, a + .6, 17.6, 17.95, 'ftbe', .6)
    for q in (-.52, .52): fin('pj_gold', R + 1.46, a + q, .16, .12, .84, 17.6)
band('pj_wine', R, R + .9, -3.45, 3.45, 8.3, 16.6, 'ftb', .9); cyl_face('pj_dia', R + .95, -3.3, 3.3, 8.5, 16.4, step=.9); band('pj_gold', R, R + 1.05, -3.43, 3.43, 16.4, 16.7, step=.9); band('pj_gold', R, R + 1.05, -3.43, 3.43, 8.2, 8.5, step=.9)
band('pj_gold', R, R + 1.12, -2.98, 2.98, 10.1, 13.9, 'ftbe', .9); band('pj_deep', R, R + 1.2, -2.92, 2.92, 10.25, 13.75, 'fe', .9)
for i, ch in enumerate('磐基名品中心'): a = (i - 2.5) * .86; q = P(R + 1.3, a); text('pj_hi', ch, q[0], q[1], 12.0, 1.62, math.radians(a), .22)
FR_ = CY + 40.35
band('pj_wine2', R, FR_ - .06, -4.55, 4.55, 6.5, 6.9, 'fe', .7); band('pj_gold', R, FR_, -4.6, 4.6, 6.9, 7.04, 'fte', .7); band('pj_gold', R, FR_, -4.6, 4.6, 6.4, 6.5, 'fe', .7); ring('pj_ceil', R, FR_, -4.6, 4.6, 6.4, True, .7); ring('pj_roof', R, FR_, -4.6, 4.6, 7.045, step=.7)
for a in (-3.6, -2.16, -.72, .72, 2.16, 3.6):
    for r in (R + 1.7, R + 4.3): q = P(r, a); qcyl('pj_lamp', q[0], q[1], 6.32, .34, .1, 10)
for s in (-1, 1): q = P(FR_ - .7, s * 4.1); qcyl('pj_gold', q[0], q[1], 0, .2, 6.4, 10); qcyl('pj_wine', q[0], q[1], 0, .36, .6, 10)
# ---- 两个侧门：小一号的雨棚、门头牌 ----
for s in (-1, 1):
    c = s * 21.25
    for q in (-1.72, 1.72): band('pj_dia', R, R + .8, c + q - .16, c + q + .16, .6, 8.2, 'f'); band('pj_wine', R, R + .8, c + q - .16, c + q + .16, .6, 8.2, 'e'); band('pj_gold', R, R + .9, c + q - .2, c + q + .2, 8.2, 8.4, 'ftbe'); band('pj_deep', R, R + .9, c + q - .2, c + q + .2, 0, .6, 'fte')
    band('pj_wine2', R, R + 2.4, c - 1.95, c + 1.95, 5.0, 5.3, 'fe'); band('pj_gold', R, R + 2.46, c - 1.98, c + 1.98, 5.3, 5.4, 'fte'); band('pj_gold', R, R + 2.46, c - 1.98, c + 1.98, 4.92, 5.0, 'fe'); ring('pj_ceil', R, R + 2.46, c - 1.98, c + 1.98, 4.92, True)
    for q in (-.9, .9): p = P(R + 1.4, c + q); qcyl('pj_lamp', p[0], p[1], 4.85, .28, .09, 10)
    band('pj_gold', R, R + .5, c - 1.4, c + 1.4, 6.0, 7.75, 'ftbe'); band('pj_deep', R, R + .56, c - 1.36, c + 1.36, 6.1, 7.65, 'fe')
    for i, ch in enumerate('磐基中心'): a = c + (i - 1.5) * .6; p = P(R + .64, a); text('pj_hi', ch, p[0], p[1], 6.875, .92, math.radians(a), .14)
# 门洞上的远处贴图（正门整个敞开，侧门的透明自动门由 v2/mall_shell.js 摆）
for a, b in DOORS:
    n = 8 if b - a > 4 else 4
    for i in range(n): u, v = a + (b - a) * i / n, a + (b - a) * (i + 1) / n; cyl_face('pf_door', R + .4, u, v, .02, 4.58, (0, 0, 1, 1), 9)
# ---- 东、北、西三面：一格 7.4 米一间小店，上面同一条菱格带、竖长窗 ----
B0 = -(CY - R * math.cos(math.radians(A9))); Y0, Y1 = -B0, 40.0
SIDES = [((60, Y0), (60, Y1)), ((60, Y1), (-60, Y1)), ((-60, Y1), (-60, Y0))]; SK = list(SM); NM = PT.NAMES[8:]; K9 = {'沙坡咖啡': 'cafe', '筼筜书房': 'book', '花时间': 'flower', '白鹭眼镜': 'optic', '茶叙': 'tea', '甜点铺子': 'sweet', '小小积木': 'toy', '鹭江琴行': 'bags', '丝巾与帽': 'wear', '香氛实验室': 'gem'}; cnt = 0
for si, (p0, p1) in enumerate(SIDES):
    L = edge(p0, p1)[0]; nb = round(L / 7.4); bw = L / nb; quad('pj_stone', p0, p1, 0, L, 0, HB, 0, (0, 0, round(L / 3), HB / 1.5))
    for i in range(nb):
        c = (i + .5) * bw; y = at(p0, p1, c, 0)[1]
        if si == 2 and abs(-y - 3.7) < 7.2: continue                # 西面地库口（v2/mall_park.js），这两格不开店
        nm = NM[cnt % len(NM)]; cnt += 1; w = bw - 1.5; quad('pj_s_' + K9[nm], p0, p1, c - w / 2, c + w / 2, .3, 4.4, .2); bar('pj_wine', p0, p1, c - w / 2 - .1, c + w / 2 + .1, 0, .3, 0, .3, 'flrt'); bar('pj_gold', p0, p1, c - w / 2 - .1, c + w / 2 + .1, 0, .3, 4.4, 4.52)
        for s in (-1, 1): bar('pj_gold', p0, p1, c + s * (w / 2 + .05) - .08, c + s * (w / 2 + .05) + .08, 0, .3, .3, 4.4, 'flr')
        bar('pj_gold', p0, p1, c - 2.6, c + 2.6, 0, .22, 5.0, 6.36); quad('pj_sign', p0, p1, c - 2.5, c + 2.5, 5.1, 6.26, .24, SUV[nm]); bar('pj_wine2', p0, p1, c - w / 2 - .1, c + w / 2 + .1, 0, .9, 4.56, 4.7); bar('pj_gold', p0, p1, c - w / 2 - .12, c + w / 2 + .12, 0, .95, 4.7, 4.76)
    for i in range(nb + 1): u = min(L - .4, max(.4, i * bw)); bar('pj_cream', p0, p1, u - .4, u + .4, 0, .3, .55, HB, 'flr'); bar('pj_wine', p0, p1, u - .45, u + .45, 0, .34, 0, .55, 'flrt')
    tile('pj_dia', p0, p1, 0, L, HB, HU, .25, HB); n = round(L / 3); quad('pj_tall', p0, p1, 0, L, 11.7, 18.6, 0, (0, 0, n, 1)); quad('pj_stone', p0, p1, 0, L, HU, 11.7, 0, (0, 0, n, .4)); quad('pj_stone', p0, p1, 0, L, 18.6, HT, 0, (0, 0, n, .9))
    for i in range(0, n + 1): u = min(L - .1, max(.1, L * i / n)); bar('pj_gold', p0, p1, u - .065, u + .065, 0, .3, HU + .34, 18.7, 'flr')
    e = .35                                                         # 外框：x ±60.35、z −40.35
    for m, d, a, b in (('pj_gold', .33, HB - .1, HB + .04), ('pj_gold', .33, HU - .04, HU + .1), ('pj_cream', e, HU + .1, HU + .34), ('pj_cream', e, 18.7, 19.0), ('pj_gold', e, 19.0, 19.1), ('pj_wine', .3, 19.1, 20.2), ('pj_gold', e, 20.2, 20.36), ('pj_cream', e, 20.36, 21.1)): bar(m, p0, p1, 0 if si == 0 else -e, L if si == 2 else L + e, -.5 if a > 20 else 0, d, a, b)
# ---- 屋顶 ----
F = [P(R, -A9 + 2 * A9 * i / 20) for i in range(21)]
face('pj_roof', [(x, y, HT) for x, y in F] + [(60, 40, HT), (-60, 40, HT)])
for i in range(4): x = -34 + i * 13; qbox('pj_wine2', x, 12, HT, 10.4, 6.4, .7); qbox('pj_lens', x, 12, HT + .7, 9.6, 5.6, .5)      # 中庭采光顶
for x, y in ((-45, 30), (-18, 32), (6, 31)): qbox('pj_cream2', x, y, HT, 7, 5, 2.4); qbox('pj_gold', x, y, HT + 2.4, 7.3, 5.3, .15); qcyl('pj_ink', x - 1.6, y, HT + 2.55, 1, .3, 12); qcyl('pj_ink', x + 1.6, y, HT + 2.55, 1, .3, 12)
# ---- 宽板写字楼：弧形，本地半径 98～114，正面和裙楼同一个圆心 ----
R0, R1, AH, Z0, Z1 = 98, 114, 22, HT, 58
nu, nz = round(math.radians(2 * AH) * R1 / 3.2), 10
cyl_face('pj_office', R1, -AH, AH, Z0, Z1, (0, 0, nu, nz), 2 * AH / nu)
E = [P(R0, AH - 2 * AH * i / 20) for i in range(21)]
for i in range(20): a, b = E[i], E[i + 1]; face('pj_office', [(*a, Z0), (*b, Z0), (*b, Z1), (*a, Z1)], [(i * 1.2, 0), ((i + 1) * 1.2, 0), ((i + 1) * 1.2, nz), (i * 1.2, nz)])
for s in (-1, 1): a, b = (P(R1, AH), P(R0, AH)) if s > 0 else (P(R0, -AH), P(R1, -AH)); face('pj_office', [(*a, Z0), (*b, Z0), (*b, Z1), (*a, Z1)], [(0, 0), (5, 0), (5, nz), (0, nz)])
ring('pj_roof', R0, R1, -AH, AH, Z1 + .02, step=3)
for i in range(0, nu + 1, 2): fin('pj_gold', R1, -AH + 2 * AH * i / nu, .16, .4, Z0 + .8, Z1)
for a, b, m, d in ((Z0, Z0 + .8, 'pj_wine', .5), (Z1 - .1, Z1 + .15, 'pj_gold', .75), (Z1 + .15, Z1 + 1.5, 'pj_wine', .6), (Z1 + 1.5, Z1 + 1.7, 'pj_gold', .8), (Z1 + 1.7, Z1 + 2.3, 'pj_cream', .5)): band(m, R1 - .6, R1 + d, -AH - .2, AH + .2, a, b, 'ftbe', 2.2); a > Z0 + 1 and band(m, R0 - d + .3, R0 + .3, -AH - .2, AH + .2, a, b, 'te', 2.2)
# ---- 塔楼：28 × 28，中心本地 (44, −23.3)；高 100，加顶 104 ----
TX, TY, TW_ = 44, 23.3, 28; TP = rect(TW_, TW_, TX, TY); TH = 100
for i in range(4):
    p0, p1 = TP[i], TP[(i + 1) % 4]; L = edge(p0, p1)[0]; quad('pj_tower', p0, p1, 0, L, HT, TH, 0, (0, 0, 8, 20))
    for q in range(9): bar('pj_gold' if q % 2 else 'pj_cream', p0, p1, L * q / 8 - (.1 if q % 2 else .32), L * q / 8 + (.1 if q % 2 else .32), 0, .35 if q % 2 else .6, HT, TH + .4, 'flr')
    for z in (40, 60, 80): bar('pj_wine', p0, p1, -.4, L + .4, 0, .5, z, z + .9); bar('pj_gold', p0, p1, -.45, L + .45, 0, .62, z + .9, z + 1.05)
    bar('pj_gold', p0, p1, -.7, L + .7, -.6, .75, TH + .4, TH + .7); bar('pj_wine', p0, p1, -.6, L + .6, -.6, .62, TH + .7, TH + 3.1); bar('pj_gold', p0, p1, -.75, L + .75, -.6, .78, TH + 3.1, TH + 3.4); bar('pj_cream', p0, p1, -.5, L + .5, -.6, .5, TH + 3.4, TH + 4)
    if i in (0, 2): sign('磐基中心', p0, p1, L / 2, 94, 4.2, mt='pj_hi', mp='pj_deep', pad=1.0, off=.5)
face('pj_roof', [(x, y, TH + .5) for x, y in TP])
NOUV = [m for m in list(K) if m in PUV]                             # detail.py 里的盒子按平铺算 UV，调色板材质要改成取色点
for m in NOUV: K['@' + m] = K.pop(m)
for m in NOUV:
    bm = K.pop('@' + m); g, q = PUV[m]
    if g not in EB: b2 = bmesh.new(); EB[g] = (b2, b2.loops.layers.uv.new('UVMap'))
    for f in bm.faces: face(m, [tuple(v.co) for v in f.verts])
    bm.free()
flush(); eflush(); do_export('lm_paji2.glb')

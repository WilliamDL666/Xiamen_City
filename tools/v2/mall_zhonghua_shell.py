# 中华城外壳（地编 12-24 风格统一，第四轮）：老厦门骑楼。红砖席纹墙、奶白窗套、墨绿木窗、花砖腰线、弧形山花、宝瓶栏杆；廊下圆拱、吊灯、横店招和竖挂的老招牌
# 轮廓、骑楼、两片橄榄形玻璃顶、内院开口、位置朝向都照 tools/blender/zhonghua_fp.json（Blender 坐标：x 右、y 进深、正面朝 -y 对思明南路），和以前一样，室内按它接的，不能动
# 贴图在 tools/v2/mall_tex_zhonghua.py（墙、砖、栏杆）、mall_tex_shop.py 和 mall_front_tex.py（橱窗）、mall_zhonghua_signs.py（店招，店名取室内 L1 铺位）
# 材质名：zh_* 一直显示；zy_* 是内院的楼板、回廊、平面店面，室内搭好后 v2/mall_zhonghua_mount.js 按名字藏掉；zh_door 室内搭好后换成自动门。夜里 mall_night.js 按材质名亮
# 门口和内院的摆件（喷泉、树、灯、灯串、花盆、长椅）在 v2/mall_zhonghua_front.js，不在这里
# 限制：≤ 3 万面、glb ≤ 1.5 MB。盒子不画背面，纯色合成一张色板
# 用法：python tools/v2/mall_zhonghua_signs.py → blender -b -P tools/v2/mall_zhonghua_shell.py（导出 raw/mall_build/lm_zhonghua.glb，并改 v2/data/tripo_landmarks.json 的 zhonghua 一项）→ 拷到 assets/tripo/ → tripo_import.py -- --only zhonghua --force
ROOT = 'F:/ZUOPINJI/XiamenToyCity/'
exec(open(ROOT + 'raw/mall_build/mk.py', encoding='utf-8').read())
import sys, json, math, collections; sys.path.insert(0, ROOT + 'tools/v2'); sys.dont_write_bytecode = True
from mathutils import geometry as _geo
import mall_front_tex as FT, mall_tex_shop as ST, mall_tex_zhonghua as ZT
fp = json.load(open(ROOT + 'tools/blender/zhonghua_fp.json', encoding='utf-8'))
reset()
exec(open(OUT + 'detail.py', encoding='utf-8').read()); kit_mats()
G = ZT.GREEN
WIN = {'wear': FT.f_win(0, G), 'bag': FT.f_win(1, G), 'cafe': FT.f_win(2, G), 'gem': FT.f_win(3, G), 'market': FT.f_win(5, G), 'tech': ZT.f_tech(G), **{k: f(G) for k, f in ST.KINDS.items()}}
for k, f in WIN.items(): tex('zh_w_' + k, 304, 200, f)
for n, w, h, f, m in (('zh_win2', 160, 184, ZT.f_win2, (3.2, 3.7)), ('zh_win3', 160, 424, ZT.f_win3, (3.2, 8.5)), ('zh_tiles', 256, 64, ZT.f_tiles, (3, .75)), ('zh_tile', 64, 64, ZT.f_tile, (.6, .6)), ('zh_balu', 64, 68, ZT.f_balu, (.9, .95)),
                      ('zh_pave', 128, 128, ZT.f_pave, (1.7, 1.7)), ('zy_brick', 144, 144, ZT.f_brick, (2.4, 2.4)), ('zh_yard', 384, 384, ZT.f_yard, (1, 1)), ('zh_lens', 64, 64, ZT.f_lens, (1, 1)), ('zh_gable', 160, 160, ZT.f_gable, (1, 1)),
                      ('zh_door', 128, 296, lambda a: FT.f_door(a, '#4f9a80', ZT.BR), (1.6, 4.6)), ('zh_stripe', 32, 32, FT.f_stripe(G), (1.2, 1)), ('zh_stripr', 32, 32, FT.f_stripe(ZT.BR), (1.2, 1))):
    tex(n, w, h, f); TEXM[n] = m
SG = json.load(open(OUT + 'zh_signs.json', encoding='utf-8')); _sg = np.load(OUT + 'zh_signs.npy'); tex('zh_sign', _sg.shape[1], _sg.shape[0], lambda a: a.__setitem__((Ellipsis, slice(0, 3)), _sg / 255.0))
NM = json.load(open(OUT + 'zh_names.json', encoding='utf-8')); _nm = np.load(OUT + 'zh_names.npy'); tex('zh_name', _nm.shape[1], _nm.shape[0], lambda a: a.__setitem__((Ellipsis, slice(0, 3)), _nm / 255.0))
FLAT = dict(cream=FT.CREAM, cream2='#f6dfb2', green=G, dgreen=ZT.DG, brick=ZT.BR, roof='#e8c79a', ink=FT.INK, ceil='#fff6e2', wood='#8c5230', leaf='#5fa357', gold=FT.GOLD, hi='#ffd257', lamp='#ffe9a8')
def flat_tex(n, c): tex(n, 8, 8, lambda a: a.__setitem__((Ellipsis, slice(0, 3)), FT.Cl(c))); TEXM[n] = (4, 4)
for k in ('gold', 'lamp'): flat_tex('zh_' + k, FLAT[k])
PAL = ['cream', 'cream2', 'green', 'dgreen', 'brick', 'roof', 'ink', 'ceil', 'wood', 'leaf']
def _pal(a):
    for i, k in enumerate(PAL): a[:, i * 8:i * 8 + 8, :3] = FT.Cl(FLAT[k])
tex('zh_pal', 80, 8, _pal); PUV = {}
for i, k in enumerate(PAL): PUV['zh_' + k] = ('zh_pal', ((i + .5) / 10, .5)); PUV['zy_' + k] = ('zy_pal', ((i + .5) / 10, .5))
def share(z, h): mat(z, bpy.data.images[h]); TEXM[z] = TEXM.get(h, (4, 4))
for k in ('pal', 'balu', 'pave', 'tiles', 'gold', 'sign', *['w_' + w for w in WIN]): share('zy_' + k, 'zh_' + k)
for k in ('door', *['w_' + w for w in WIN]): share('zf_' + k, 'zh_' + k)     # zf_* = 盖在敞开的门洞、店面上的远处贴图，走近由 v2/mall_shell.js 化开
# ---- 显式 UV 的面、贴墙的盒子 ----（bar：默认不画背面；F 里 f 前 k 后 l 左 r 右 t 上 b 下）
EB = {}
def face(m, pts, uvs, both=False):
    if m in PUV: m, q = PUV[m]; uvs = [q] * len(pts)
    if m not in EB: bm = bmesh.new(); EB[m] = (bm, bm.loops.layers.uv.new('UVMap'))
    bm, uv = EB[m]
    for P, U in ((pts, uvs),) + (((pts[::-1], uvs[::-1]),) if both else ()):
        f = bm.faces.new([bm.verts.new(p) for p in P])
        for l, q in zip(f.loops, U): l[uv].uv = q
def at(p0, p1, u, d): L_, t, n, a = edge(p0, p1); return (p0[0] + t[0] * u + n[0] * d, p0[1] + t[1] * u + n[1] * d)
def quad(m, p0, p1, u0, u1, z0, z1, d, uv=(0, 0, 1, 1), both=False):
    a, b = at(p0, p1, u0, d), at(p0, p1, u1, d); face(m, [(*a, z0), (*b, z0), (*b, z1), (*a, z1)], [(uv[0], uv[1]), (uv[2], uv[1]), (uv[2], uv[3]), (uv[0], uv[3])], both)
def bar(m, p0, p1, u0, u1, d0, d1, z0, z1, F='flrtb'):
    c, h = TEXM.get(m, (4, 4)); a, b, A, B = at(p0, p1, u0, d1), at(p0, p1, u1, d1), at(p0, p1, u0, d0), at(p0, p1, u1, d0); w, L = (d1 - d0) / c, (u1 - u0) / c; H = (z1 - z0) / h
    if 'f' in F: face(m, [(*a, z0), (*b, z0), (*b, z1), (*a, z1)], [(0, 0), (L, 0), (L, H), (0, H)])
    if 'k' in F: face(m, [(*B, z0), (*A, z0), (*A, z1), (*B, z1)], [(0, 0), (L, 0), (L, H), (0, H)])
    if 'l' in F: face(m, [(*A, z0), (*a, z0), (*a, z1), (*A, z1)], [(0, 0), (w, 0), (w, H), (0, H)])
    if 'r' in F: face(m, [(*b, z0), (*B, z0), (*B, z1), (*b, z1)], [(0, 0), (w, 0), (w, H), (0, H)])
    if 't' in F: face(m, [(*a, z1), (*b, z1), (*B, z1), (*A, z1)], [(0, 0), (L, 0), (L, w), (0, w)])
    if 'b' in F: face(m, [(*A, z0), (*B, z0), (*b, z0), (*a, z0)], [(0, 0), (L, 0), (L, w), (0, w)])
def slab(m, p0, p1, P, d0, d1, side=None):                  # (u, z) 多边形往外挤出：山花（P 从左下起逆时针）
    F = [(*at(p0, p1, u, d1), z) for u, z in P]; B = [(*at(p0, p1, u, d0), z) for u, z in P]; n = len(P); face(m, F, [(0, 0)] * n); face(m, B[::-1], [(0, 0)] * n)
    for i in range(n): j = (i + 1) % n; face(side or m, [B[i], B[j], F[j], F[i]], [(0, 0)] * 4)
def flat(m, pts, z, down=False):
    c, h = TEXM.get(m, (4, 4)); q = [(x, y, z) for x, y in pts]; q = q[::-1] if down else q; face(m, q, [(p[0] / c, p[1] / h) for p in q])
def eflush():
    for m, (bm, uv) in EB.items():
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.0005); me = bpy.data.meshes.new('e_' + m); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('e_' + m, me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(mat(m))
    EB.clear()
def _inset(poly, d):
    n_, out = len(poly), []
    for i in range(n_):
        (ax, ay), (bx, by), (cx, cy) = poly[i - 1], poly[i], poly[(i + 1) % n_]
        def nrm(px, py, qx, qy):
            L = math.hypot(qx - px, qy - py); return (-(qy - py) / L, (qx - px) / L)
        n1, n2 = nrm(ax, ay, bx, by), nrm(bx, by, cx, cy)
        p1 = (ax + n1[0] * d, ay + n1[1] * d); d1 = (bx - ax, by - ay); p2 = (bx + n2[0] * d, by + n2[1] * d); d2 = (cx - bx, cy - by)
        den = d1[0] * d2[1] - d1[1] * d2[0]
        if abs(den) < 1e-6: out.append((bx + n1[0] * d, by + n1[1] * d)); continue
        t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den; out.append((p1[0] + d1[0] * t, p1[1] + d1[1] * t))
    return out
# ---------------- 尺寸 ----------------
O = [tuple(p) for p in fp['outer']]; N = len(O); ARC = fp['arc']
H0, H1, HT = 6.0, 10.6, 20.4
CT, BEAM, AD = 5.1, 6.4, 4.2                 # 骑楼廊顶（拱券顶）、廊上横梁顶、廊深
SPR, RISE = 3.55, 1.3                        # 拱脚高度、拱高
I = _inset(O, AD)
DB = 8.0                                     # 门所在那一跨的宽度（门在跨的正中，柱子不挡门）
DOORS = []                                   # (边号, 沿外墙 u, 门宽, 名字)
for ax, ay, bx, by, nm in fp['doors']:
    mx, my = (ax + bx) / 2, (ay + by) / 2; best = None
    for i in range(N):
        L, t, n, a = edge(O[i], O[(i + 1) % N]); u = (mx - O[i][0]) * t[0] + (my - O[i][1]) * t[1]; d = (mx - O[i][0]) * n[0] + (my - O[i][1]) * n[1]
        if -1 < u < L + 1 and (best is None or abs(d + (AD if ARC[i] else 0)) < best[0]): best = (abs(d + (AD if ARC[i] else 0)), i, u)
    DOORS.append((best[1], best[2], math.hypot(bx - ax, by - ay), nm))
def columns(L, doors):                       # 柱子位置：门那一跨宽 DB、门在正中，其余均分约 6.4 米一跨
    cuts = [0.0]
    for du in sorted(doors): cuts += [max(0.0, du - DB / 2), min(L, du + DB / 2)]
    cuts.append(L); cols = set(); dbays = []
    for k in range(0, len(cuts) - 1):
        a, b = cuts[k], cuts[k + 1]
        if k % 2 == 1: dbays.append((a, b)); cols.update((a, b)); continue
        m = max(1, round((b - a) / 6.4)) if b - a > 2.5 else 0
        if m == 0: cols.update((a, b)); continue
        cols.update(a + (b - a) * j / m for j in range(m + 1))
    cs = sorted(cols); out = [cs[0]]
    for c in cs[1:]:
        if c - out[-1] > 1.6: out.append(c)
    return out, dbays
COLL = [[list(p) for p in fp['inner']]]
AL = math.radians(-6.0275)                     # 室内本地坐标相对模型转的角（mall_zhonghua.js 的 frame.alpha）
def inl(x, y): return (x * math.cos(AL) - y * math.sin(AL), -x * math.sin(AL) - y * math.cos(AL))
def pinp(q, x, z):
    c = False
    for i in range(len(q)):
        (xi, zi), (xj, zj) = q[i], q[i - 1]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi) + xi: c = not c
    return c
def shop_at(p):                                # 这个点（店面线往里 2 米）属于室内哪家店；不在店里（楼梯、机房）写最近的店
    x, z = inl(*p)
    k = next((k for k, o in enumerate(SG) if k and any(pinp(q, x, z) for q in o['poly'])), 0)
    if not k:                                  # 楼梯、机房外面那几跨：写最近的店，和旁边几块不重
        near = sorted(range(1, len(SG)), key=lambda i: min([math.hypot(a - x, b - z) for q in SG[i]['poly'] for a, b in q] or [999])); k = next(i for i in near if i not in shop_at.last)
    shop_at.last = (shop_at.last + [k])[-3:]; return k
shop_at.last = []
import subprocess                              # 朝街敞开的店（v2/mall_zhonghua.js 的 STREET）：室内本地坐标的门头线段
_js = "import('file:///" + ROOT + "v2/mall_zhonghua.js').then(m => process.stdout.write(JSON.stringify(m.STREET_SEG)))"
STREET = json.loads(subprocess.run(['node', '--input-type=module', '-e', _js], capture_output=True, check=True).stdout.decode('utf-8'))
def outl(x, z): return (x * math.cos(AL) - z * math.sin(AL), -(x * math.sin(AL) + z * math.cos(AL)))      # inl 的反算
def spans(p0, p1):                             # 这条边上敞开的店：[(u0, u1, 店招号)]
    L, t, n, a = edge(p0, p1); R = []
    for id_, (A, B) in STREET.items():
        q = [outl(*A), outl(*B)]; U = [(x - p0[0]) * t[0] + (y - p0[1]) * t[1] for x, y in q]; D = [(x - p0[0]) * n[0] + (y - p0[1]) * n[1] for x, y in q]
        if all(abs(d + AD) < .7 for d in D) and -1 < min(U) and max(U) < L + 1: R.append((min(U), max(U), next(k for k, o in enumerate(SG) if o['id'] == id_)))
    return sorted(R)
def minus(a, b, S):                            # 一跨里去掉敞开的店，剩下的几段
    P = [(a, b)]
    for u0, u1, _ in S: P = [q for x, y in P for q in ((x, min(y, u0)), (max(x, u1), y)) if q[1] - q[0] > .06]
    return P
OH = 3.42                                      # 敞开的店面洞口高（室内门头上面的墙从 3.4 米起）
def openshop(p0, p1, u0, u1, k):               # 一间敞开的店：洞口、金边、横店招、远处贴图、门槛地面
    a, b, d = u0 + .42, u1 - .42, -AD; quad('zh_cream', p0, p1, u0, u1, OH, CT, d); quad('zh_cream', p0, p1, u0, a, 0, OH, d); quad('zh_cream', p0, p1, b, u1, 0, OH, d)
    bar('zh_cream2', p0, p1, u0, a, d - .34, d, 0, OH, 'r'); bar('zh_cream2', p0, p1, b, u1, d - .34, d, 0, OH, 'l'); bar('zh_cream2', p0, p1, a, b, d - .34, d, OH, OH + .1, 'b')
    bar('zh_gold', p0, p1, a - .08, b + .08, d, d + .1, OH, OH + .1, 'fb'); bar('zh_gold', p0, p1, a - .08, a, d, d + .1, 0, OH, 'flr'); bar('zh_gold', p0, p1, b, b + .08, d, d + .1, 0, OH, 'flr')
    hsign('zh_sign', p0, p1, (u0 + u1) / 2, 5.0, d + .04, 3.78, k); w = SG[k]['win']; m = (a + b) / 2; quad('zf_w_' + w, p0, p1, a, m, 0, OH, d + .06, (.1, 0, .9, 1)); quad('zf_w_' + w, p0, p1, m, b, 0, OH, d + .06, (.1, 0, .9, 1))
    flat('zh_pave', [at(p0, p1, u0, d - .5), at(p0, p1, u1, d - .5), at(p0, p1, u1, d), at(p0, p1, u0, d)], .04)
def vsign(p0, p1, u, d0, d1, z0, z1, k):                    # 竖挂的老招牌：两面都是店名，外边一条金边
    b = SG[k]['vuv']; e = .002; U = (b[0] + e, 1 - b[3] + e, b[2] - e, 1 - b[1] - e); y = .09
    a0, a1, c0, c1 = at(p0, p1, u - y, d0), at(p0, p1, u - y, d1), at(p0, p1, u + y, d0), at(p0, p1, u + y, d1); Q = [(U[0], U[1]), (U[2], U[1]), (U[2], U[3]), (U[0], U[3])]
    face('zh_sign', [(*a0, z0), (*a1, z0), (*a1, z1), (*a0, z1)], Q); face('zh_sign', [(*c1, z0), (*c0, z0), (*c0, z1), (*c1, z1)], Q)
    bar('zh_gold', p0, p1, u - y - .02, u + y + .02, d1, d1 + .05, z0 - .05, z1 + .05, 'flr'); bar('zh_gold', p0, p1, u - y, u + y, d0, d1, z0, z1, 'tb')
SW = .3                             # 橱窗离店面线多远：室内搭起来以后，外墙面比店面线最多凸出 .25 米，贴墙放会被盖住（12-24 实测）
def shopwin(k, p0, p1, c, w, d, z1):
    quad('zh_w_' + shop_kind(k), p0, p1, c - w / 2, c + w / 2, 0, z1, d + SW, (0, 0, 1, 1) if w > 4 else (.32, 0, .68, 1)); bar('zh_dgreen', p0, p1, c - w / 2, c + w / 2, d, d + SW, 0, z1, 'lrt')
def hsign(m, p0, p1, c, w, d, z0, k):                        # 横店招：底板、金边、图集
    h = w * 75 / 341; b = SG[k]['uv']; bar('zh_ink', p0, p1, c - w / 2 - .06, c + w / 2 + .06, d, d + .2, z0 - .06, z0 + h + .06, 'fb'); quad(m, p0, p1, c - w / 2, c + w / 2, z0, z0 + h, d + .22, (b[0] + .002, 1 - b[3] + .002, b[2] - .002, 1 - b[1] - .002)); return h
_n = [0]
def shop_kind(k):                                           # 橱窗跟着业态走；同一家连着几跨的，隔一跨换一种陈列
    w = SG[k]['win']; _n[0] += 1; alt = {'wear': 'bag', 'bag': 'wear', 'gem': 'optic', 'optic': 'gem', 'market': 'gem', 'cafe': 'sweet', 'sweet': 'cafe', 'flower': 'tea', 'tech': 'toy', 'toy': 'flower', 'book': 'tea'}
    if w == shop_kind.last: w = alt.get(w, 'book')
    shop_kind.last = w; return w
shop_kind.last = ''
def arch(m, p0, p1, ua, ub, off, top, spr, rise, n=10, deep=.5):       # 半圆拱券：外面、里面、拱底三层
    um, hw = (ua + ub) / 2, (ub - ua) / 2; V = [(um - hw * math.cos(math.pi * k / n), spr + rise * math.sin(math.pi * k / n)) for k in range(n + 1)]; P = lambda u, d, z: (*at(p0, p1, u, d), z); Z = [(0, 0)] * 4; g = 'zh_gold' if m[:2] == 'zh' else 'zy_gold'
    for (u0, z0), (u1, z1) in zip(V, V[1:]):
        face(m, [P(u0, off, z0), P(u1, off, z1), P(u1, off, top), P(u0, off, top)], Z); face(m, [P(u1, off - deep, z1), P(u0, off - deep, z0), P(u0, off - deep, top), P(u1, off - deep, top)], Z); face(m.replace('cream', 'cream2'), [P(u0, off - deep, z0), P(u1, off - deep, z1), P(u1, off, z1), P(u0, off, z0)], Z)
    E = [(um + (u - um) * 1.045, spr + (z - spr) * 1.085) for u, z in V]                      # 拱边一圈金线
    for a, b, c, d in zip(V, V[1:], E[1:], E): face(g, [P(*(a[0], off + .03, a[1])), P(b[0], off + .03, b[1]), P(c[0], off + .03, c[1]), P(d[0], off + .03, d[1])], Z)
def pillar(q, p0, p1, c, w, d0, d1, z1, F='fklr', tile=True):   # 骑楼柱：奶白柱身，柱脚一圈花砖，柱头金线
    P = lambda m: q + m; bar(P('green'), p0, p1, c - w / 2 - .1, c + w / 2 + .1, d0 - .1, d1 + .1, 0, .22, F)
    if tile: k = 'zh_tile'; n = max(1, round((w + .08) / .6)); TEXM[k] = ((w + .08) / n, .6); bar(k, p0, p1, c - w / 2 - .04, c + w / 2 + .04, d0 - .04, d1 + .04, .22, .82, F); bar(P('gold'), p0, p1, c - w / 2 - .06, c + w / 2 + .06, d0 - .06, d1 + .06, .82, .9, F)
    bar(P('cream'), p0, p1, c - w / 2, c + w / 2, d0, d1, .22 if not tile else .9, z1 - .3, F); bar(P('gold'), p0, p1, c - w / 2 - .05, c + w / 2 + .05, d0 - .05, d1 + .05, z1 - .4, z1 - .3, F); bar(P('cream'), p0, p1, c - w / 2 - .12, c + w / 2 + .12, d0 - .12, d1 + .12, z1 - .3, z1, F + 'b')
def cone(m, x, y, z0, r0, z1, r1, bot=False, n=5):
    P = lambda r, k, z: (x + r * math.cos(k * 2 * math.pi / n), y + r * math.sin(k * 2 * math.pi / n), z); [face(m, [P(r0, k, z0), P(r0, k + 1, z0), P(r1, k + 1, z1), P(r1, k, z1)], [(0, 0)] * 4) for k in range(n)]
    if bot: face(m, [P(r0, k, z0) for k in range(n)][::-1], [(0, 0)] * n)
def lantern(p0, p1, u, d, z):                                # 廊下吊灯
    x, y = at(p0, p1, u, d); quad('zh_dgreen', p0, p1, u - .025, u + .025, z - .6, z, d, both=True); cone('zh_dgreen', x, y, z - .76, .36, z - .56, .05); cone('zh_lamp', x, y, z - 1.08, .14, z - .74, .24, True)
for k in ('green', 'cream'): flat_tex('zh_' + k + '_', FLAT[k])
def door(p0, p1, du, dw, d, nm, arc):                        # 门：奶白门套、花砖门楣、墨绿牌金字
    d0, d1 = du - dw / 2, du + dw / 2; quad('zf_door', p0, p1, d0, d1, 0, 4.6, d + .34, (0, 0, round(dw / 1.6), 1))
    for x in (d0 - .34, d1 + .34): pillar('zh_', p0, p1, x, .66, d - .05, d + .42, 4.9, 'flr')
    bar('zh_cream', p0, p1, d0 - .8, d1 + .8, d - .05, d + .5, 4.6, 5.1, 'flrb'); bar('zh_brick', p0, p1, d0 + .1, d1 - .1, d + .1, d + 2.1, .05, .08, 'flrt')
def hole(p0, p1, ua, ub, du, dw, top, d):                   # 门那一跨的墙：中间留门洞（室内搭好后假门藏掉，人从洞里走进去）
    quad('zh_cream', p0, p1, ua, du - dw / 2, 0, top, d); quad('zh_cream', p0, p1, du + dw / 2, ub, 0, top, d); quad('zh_cream', p0, p1, du - dw / 2, du + dw / 2, 4.6, top, d)
# ---------------- 外墙 ----------------
for i in range(N):
    p0, p1 = O[i], O[(i + 1) % N]; L, t, n, a = edge(p0, p1); dl = [(u, w, nm) for e, u, w, nm in DOORS if e == i]; cols, dbays = columns(L, [u for u, w, nm in dl])
    isd = lambda ua, ub: any(abs((ua + ub) / 2 - (a_ + b_) / 2) < .1 for a_, b_ in dbays); dr = lambda ua, ub: next((u, w, nm) for u, w, nm in dl if ua - .1 <= u <= ub + .1)
    if ARC[i]:
        for c in cols: pillar('zh_', p0, p1, c, 1.0, -1.0, 0, SPR)
        for ua, ub in zip(cols, cols[1:]): arch('zh_cream', p0, p1, ua + .5, ub - .5, -.12, CT + .02, SPR, RISE)
        bar('zh_cream', p0, p1, -.3, L + .3, -.75, 0, CT, BEAM, 'fkb'); nt = round(L / 3); quad('zh_tiles', p0, p1, 0, L, 5.36, 6.11, .03, (0, 0, nt, 1)); bar('zh_cream', p0, p1, -.4, L + .4, -.2, .34, BEAM, BEAM + .3, 'ftb')      # 廊上横梁：一条花砖腰线
        (ix, iy), (jx, jy) = I[i], I[(i + 1) % N]; flat('zh_ceil', [p0, p1, (jx, jy), (ix, iy)], CT, down=True); flat('zh_pave', [p0, p1, (jx, jy), (ix, iy)], .04)
        ui0 = (ix - p0[0]) * t[0] + (iy - p0[1]) * t[1]; ui1 = (jx - p0[0]) * t[0] + (jy - p0[1]) * t[1]
        OS = spans(p0, p1); E_ = []; k = 1
        for a_, b_, k_ in OS:
            openshop(p0, p1, a_, b_, k_)
            for c_ in (a_, b_):
                if all(abs(c_ - e_) > .3 for e_ in E_): E_.append(c_); pillar('zh_', p0, p1, c_, .7, -AD - .02, -AD + .18, CT, 'flr')
        if OS: print('敞开的店', [(round(a_, 1), round(b_, 1), SG[k_]['name']) for a_, b_, k_ in OS])
        for q, (ua, ub) in enumerate(zip(cols, cols[1:])):
            sa, sb = max(ua, ui0), min(ub, ui1)
            if sb - sa < .5: continue
            if isd(ua, ub):
                du, dw, dn = dr(ua, ub); dw = min(dw, DB - 1.6); door(p0, p1, du, dw, -AD, dn, True); hole(p0, p1, sa, sb, du, dw, CT, -AD); w_ = 6.6; z_ = 5.22
                bar('zh_gold', p0, p1, du - w_ / 2 - .08, du + w_ / 2 + .08, 0, .14, z_ - .08, 6.34, 'flrtb'); quad('zh_name', p0, p1, du - w_ / 2, du + w_ / 2, z_, 6.26, .16, NM[dn.split(' ')[0]])
            else:
                c = (sa + sb) / 2; on = lambda u: next((k_ for a_, b_, k_ in OS if a_ - .1 <= u <= b_ + .1), None)
                for ga, gb in minus(sa, sb, OS):
                    k = shop_at(at(p0, p1, (ga + gb) / 2, -AD - 2)); quad('zh_cream', p0, p1, ga, gb, 0, CT, -AD); g_ = (ga + gb) / 2; w = min(gb - ga - .5, 6.0)
                    if w > 1.2:
                        shopwin(k, p0, p1, g_, w, -AD, 3.75); hsign('zh_sign', p0, p1, g_, min(4.4, w - .3), -AD + SW, 3.95, k)
                        if gb - ga > 4: bar('zh_gold', p0, p1, g_ - w / 2 - .08, g_ + w / 2 + .08, -AD, -AD + .1, 3.75, 3.84, 'fb')
                k = on(ua) or k
                if q % 2 == 0 and ub - ua > 4 and c > 2: vsign(p0, p1, ua, 1.0, 1.84, 6.95, 6.95 + .84 * 300 / 78, k)      # 街上看到的竖招牌：隔一跨一块，伸出阳台外
                if q % 2 == 1 and not isd(cols[max(0, q - 1)], ua): vsign(p0, p1, ua, -2.42, -1.82, 2.74, 5.05, k)         # 廊下的竖招牌
            if ub - ua > 3: lantern(p0, p1, (ua + ub) / 2, -2.1, CT)
    else:                            # 石顶街几面：红砖底、奶白壁柱，一跨一间店，条纹雨棚
        for q, (ua, ub) in enumerate(zip(cols, cols[1:])):
            c, w = (ua + ub) / 2, ub - ua - 1.2
            if not isd(ua, ub): quad('zh_cream', p0, p1, ua, ub, 0, H0 + .7, 0)
            else:
                du, dw, dn = dr(ua, ub); hole(p0, p1, ua, ub, du, dw, H0 + .7, 0); door(p0, p1, du, dw, 0, dn, False); bar('zh_green', p0, p1, du - dw / 2 - 1.1, du + dw / 2 + 1.1, 0, 2.6, 5.1, 5.34); bar('zh_gold', p0, p1, du - dw / 2 - 1.16, du + dw / 2 + 1.16, 0, 2.66, 5.34, 5.42)
                bar('zh_dgreen', p0, p1, du - 3.3, du + 3.3, 2.3, 2.5, 5.42, 6.45); quad('zh_name', p0, p1, du - 3.3, du + 3.3, 5.42, 6.45, 2.52, NM['后门'])
            if not isd(ua, ub) and w > 1.5:
                k = shop_at(at(p0, p1, c, -2)); shopwin(k, p0, p1, c, w, 0, 3.95); hsign('zh_sign', p0, p1, c, min(4.4, w - .2), SW, 4.42, k)
                m_ = 'zh_stripe' if q % 2 else 'zh_stripr'; r = round(w / 1.2); A_, B_ = c - w / 2, c + w / 2; face(m_, [(*at(p0, p1, A_, 1.4), 3.6), (*at(p0, p1, B_, 1.4), 3.6), (*at(p0, p1, B_, .1), 4.22), (*at(p0, p1, A_, .1), 4.22)], [(0, .3), (r, .3), (r, 1), (0, 1)], True); quad(m_, p0, p1, A_, B_, 3.3, 3.6, 1.4, (0, 0, r, .5), True)
        for c in cols: pillar('zh_', p0, p1, c, .9, 0, .3, 5.7, 'flr')
        quad('zh_tiles', p0, p1, 0, L, 5.78, 6.53, .1, (0, 0, round(L / 3), 1)); bar('zh_cream', p0, p1, -.2, L + .2, 0, .42, 6.53, 6.75, 'ftb')
    # 二楼以上：一跨两扇窗；骑楼几面二楼挑出宝瓶栏杆阳台
    for ua, ub in zip(cols, cols[1:]):
        m_ = max(1, round((ub - ua) / 3.2)); quad('zh_win2', p0, p1, ua, ub, H0 + .7, H1 - .2, 0, (0, 0, m_, 1)); quad('zh_win3', p0, p1, ua, ub, H1 + .3, HT - 1.0, 0, (0, 0, m_, 1))
    if ARC[i]:
        bar('zh_cream', p0, p1, -.2, L + .2, 0, .95, H0 + .7, H0 + .95, 'ftb'); quad('zh_balu', p0, p1, 0, L, H0 + .95, H0 + 1.85, .8, (0, 0, round(L / .9), 1), True); bar('zh_cream', p0, p1, -.1, L + .1, .68, .92, H0 + 1.85, H0 + 2.0, 'fktb')
        for c in cols: bar('zh_cream', p0, p1, c - .22, c + .22, .6, .98, H0 + .95, H0 + 2.12, 'flr')
    bar('zh_cream', p0, p1, -.12, L + .12, 0, .32, H1 - .32, H1 + .4, 'ftb'); quad('zh_tiles', p0, p1, 0, L, H1 - .2, H1 + .28, .35, (0, 0, round(L / 1.92), 1))      # 二三楼之间一道花砖
    for c in cols: bar('zh_cream', p0, p1, c - .42, c + .42, 0, .34, H1 + .4, HT - 1.5, 'flr'); bar('zh_gold', p0, p1, c - .5, c + .5, 0, .42, HT - 1.62, HT - 1.5, 'f'); bar('zh_cream', p0, p1, c - .56, c + .56, 0, .5, HT - 1.5, HT - 1.0, 'flrb')
    bar('zh_cream', p0, p1, -.3, L + .3, 0, .85, HT - 1.0, HT - .25, 'fb'); bar('zh_gold', p0, p1, -.34, L + .34, 0, .92, HT - .36, HT - .25, 'fb'); bar('zh_cream', p0, p1, -.4, L + .4, -.6, 1.05, HT - .25, HT, 'ftb')
    quad('zh_balu', p0, p1, 0, L, HT, HT + .95, -.25, (0, 0, round(L / .9), 1), True); bar('zh_cream', p0, p1, -.1, L + .1, -.42, -.1, HT + .95, HT + 1.12, 'fktb')
    for c in cols[::2]: bar('zh_cream', p0, p1, c - .3, c + .3, -.55, .02, HT, HT + 1.3, 'fklrt'); x_, y_ = at(p0, p1, c, -.26); cone('zh_gold', x_, y_, HT + 1.3, .24, HT + 1.72, .02, n=4)
for i in range(N):                   # 骑楼两头的端墙
    j = (i + 1) % N
    if ARC[i] != ARC[j]: P = O[j]; Q = I[j]; face('zh_cream', [(P[0], P[1], 0), (Q[0], Q[1], 0), (Q[0], Q[1], CT), (P[0], P[1], CT)], [(0, 0)] * 4, both=True)
# ---------------- 弧形山花 ----------------
def gable(p0, p1, c, w, h, title=None):
    def prof(k, g): hw, hh = w / 2 * k, h * k; arc_ = [(math.cos(math.pi * q / 12) * hw * .52, hh * .46 + math.sin(math.pi * q / 12) * hh * .54) for q in range(13)]; sh = [(hw, 0), (hw, hh * .2), (hw * .9, hh * .3), (hw * .74, hh * .34), (hw * .62, hh * .42)]; return [(c - hw, HT - .1 - g)] and [(c - x, HT - .1 + z) for x, z in sh][:1] + [(c + x, HT - .1 + z) for x, z in sh] + [(c + x, HT - .1 + z) for x, z in arc_] + [(c - x, HT - .1 + z) for x, z in sh[::-1][:-1]]
    slab('zh_gold', p0, p1, prof(1.05, 0), -.3, .5); slab('zh_cream', p0, p1, prof(1, 0), -.45, .62)
    r = h * .3; z = HT + h * (.62 if not title else .73); r = r if not title else h * .2; quad('zh_gable', p0, p1, c - r, c + r, z - r, z + r, .66); bar('zh_gold', p0, p1, c - r - .1, c + r + .1, .6, .64, z - r - .1, z + r + .1, 'f')
    for s in (-1, 1): x, y = at(p0, p1, c + s * w * .46, .1); cone('zh_gold', x, y, HT + h * .2, .34, HT + h * .2 + .8, .04)
    x, y = at(p0, p1, c, .08); cone('zh_gold', x, y, HT + h - .1, .44, HT + h + .95, .04)
    if title: bh = h * .33; bw = bh * 3; zz = HT + h * .3; bar('zh_gold', p0, p1, c - bw / 2 - .15, c + bw / 2 + .15, .6, .9, zz - bh / 2 - .15, zz + bh / 2 + .15); quad('zh_name', p0, p1, c - bw / 2, c + bw / 2, zz - bh / 2, zz + bh / 2, .92, NM['title'])
for e, du, dw, dn in DOORS:
    p0, p1 = O[e], O[(e + 1) % N]
    if dn == '正门': gable(p0, p1, du, 23, 9.6, '中华城'); [gable(p0, p1, du + s, 12, 5.4) for s in (-51.2, 51.2)]
    elif dn in ('南区正门', '后门 · 石顶街'): gable(p0, p1, du, 15, 6.6, '中华城')
sx, sy, sa, stxt = fp['signs'][0]                              # 盒马：骑楼横梁正面，花砖蓝底白字
best = min(range(N), key=lambda i: abs((sx - O[i][0]) * edge(O[i], O[(i + 1) % N])[2][0] + (sy - O[i][1]) * edge(O[i], O[(i + 1) % N])[2][1]) if ARC[i] else 1e9)
p0, p1 = O[best], O[(best + 1) % N]; L, t, n, a = edge(p0, p1); u = (sx - p0[0]) * t[0] + (sy - p0[1]) * t[1]; 
bar('zh_gold', p0, p1, u - 3.4, u + 3.4, 0, .14, 5.14, 6.34); quad('zh_name', p0, p1, u - 3.32, u + 3.32, 5.22, 6.26, .16, NM['盒马'])
# ---------------- 屋面（内院开洞）、采光带、两片橄榄形玻璃顶、空调机组 ----------------
YB = [tuple(p) for p in fp['yard']]
def tess(outer, holes, z, m, uvf, down=False):
    rings = [[Vector((x, y, z)) for x, y in outer]] + [[Vector((x, y, z)) for x, y in h] for h in holes]
    pts = [p for r in rings for p in r]
    for tri in _geo.tessellate_polygon(rings):
        q = [pts[k] for k in tri]
        nz = (q[1] - q[0]).cross(q[2] - q[0]).z
        if (nz < 0) != down: q = q[::-1]
        face(m, [tuple(p) for p in q], [uvf(p.x, p.y) for p in q])
tess(O, [YB], HT, 'zh_roof', lambda x, y: (0, 0))
sx, sy, sL, sW, sa = fp['skylit']; ux, uy = math.cos(sa), math.sin(sa); flat_tex('zh_sky', '#9fd9e4')
for k in range(9): v = -sW / 2 + (k + .5) * sW / 9; qbox('zh_sky', sx - uy * v, sy + ux * v, HT, sL, .9, .45, sa)
def lens(cx, cy, Lh, Wh, a, z0, hr, NT=14, NS=6):
    ux, uy = math.cos(a), math.sin(a); nx, ny = -uy, ux
    def P(t, s):
        w = Wh / 2 * math.sin(math.pi * t) ** .55
        return (cx + ux * (t - .5) * Lh + nx * s * w, cy + uy * (t - .5) * Lh + ny * s * w, z0 + hr * (1 - s * s) * math.sin(math.pi * t) ** .5)
    for i in range(NT):
        for j in range(NS):
            s0, s1 = -1 + 2 * j / NS, -1 + 2 * (j + 1) / NS
            q = [P(i / NT, s0), P((i + 1) / NT, s0), P((i + 1) / NT, s1), P(i / NT, s1)]
            nz = (Vector(q[1]) - Vector(q[0])).cross(Vector(q[3]) - Vector(q[0])).z
            uv = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            if nz < 0: q, uv = q[::-1], uv[::-1]
            face('zh_lens', q, uv)
    for s in (-1, 1):
        for i in range(NT):
            p0_, p1_ = P(i / NT, s), P((i + 1) / NT, s)
            face('zh_cream', [(p0_[0], p0_[1], HT), (p1_[0], p1_[1], HT), (p1_[0], p1_[1], p1_[2]), (p0_[0], p0_[1], p0_[2])], [(0, 0), (1, 0), (1, 1), (0, 1)])
for cx, cy, Lh, Wh, a in fp['glass']: lens(cx, cy, Lh, Wh, a, HT + 1.2, 4.5)
for (i, u) in ((7, 14), (7, 44), (5, 22), (6, 30)):                                              # 靠石顶街一侧，离边 9 米
    p0, p1 = O[i], O[(i + 1) % N]; c_ = at(p0, p1, u, -9); L, t, n, a = edge(p0, p1); qbox('zh_cream_', c_[0], c_[1], HT, 6, 3.6, 2.0, a)
    for k in (-1.6, 1.6): qcyl('zh_green_', c_[0] + t[0] * k, c_[1] + t[1] * k, HT + 2.0, .8, .2, 8)
# ---------------- 北角圆塔、南头小圆塔 ----------------
ox, oy, Rt = fp['tower']; NS_ = 24
rp = lambda r, k, z: (ox + r * math.cos(2 * math.pi * k / NS_), oy + r * math.sin(2 * math.pi * k / NS_), z)
seg = 2 * math.pi * Rt / NS_
def ring(m, r, z0, z1, u_per, v0=0., v1=1., both=False, r1=None):
    for k in range(NS_):
        a_, b_, c_, d_ = rp(r, k, z0), rp(r, k + 1, z0), rp(r1 or r, k + 1, z1), rp(r1 or r, k, z1); face(m, [a_, b_, c_, d_], [(k * u_per, v0), ((k + 1) * u_per, v0), ((k + 1) * u_per, v1), (k * u_per, v1)], both)
def ledge_(z0, z1, d, m='zh_cream'):
    ring(m, Rt + d, z0, z1, 1)
    for k in range(NS_): face(m, [rp(Rt + d, k, z1), rp(Rt + d, k + 1, z1), rp(Rt, k + 1, z1), rp(Rt, k, z1)], [(0, 0)] * 4); face(m, [rp(Rt, k, z0), rp(Rt, k + 1, z0), rp(Rt + d, k + 1, z0), rp(Rt + d, k, z0)], [(0, 0)] * 4)
for k in range(0, NS_, 3): x_, y_, _ = rp(Rt - .5, k + 1.5, 0); r_ = 2 * math.pi * (k + 1.5) / NS_; qbox('zh_cream_', x_, y_, 0, 1.0, 1.0, CT, r_); qbox('zh_green_', x_, y_, 0, 1.2, 1.2, .3, r_)
KT = ['cafe', 'book', 'toy', 'flower', 'gem', 'tea']
for q in range(8):                   # 塔底一圈店面：三段墙一间
    for k in range(q * 3, q * 3 + 3): a_, b_ = rp(Rt - 2.6, k, 0), rp(Rt - 2.6, k + 1, 0); u0, u1 = (k % 3) / 3, (k % 3 + 1) / 3; face('zh_w_' + KT[q % 6], [a_, b_, (b_[0], b_[1], 3.75), (a_[0], a_[1], 3.75)], [(u0, 0), (u1, 0), (u1, 1), (u0, 1)])
ring('zh_cream', Rt - 2.6, 3.75, CT, 1); ring('zh_gold', Rt - 2.5, 3.75, 3.86, 1)
for k in range(NS_): face('zh_ceil', [rp(Rt, k + 1, CT), rp(Rt, k, CT), rp(Rt - 2.6, k, CT), rp(Rt - 2.6, k + 1, CT)], [(0, 0)] * 4); face('zh_pave', [rp(Rt, k, .05), rp(Rt, k + 1, .05), rp(Rt - 2.6, k + 1, .05), rp(Rt - 2.6, k, .05)], [(p[0] / 1.7, p[1] / 1.7) for p in (rp(Rt, k, 0), rp(Rt, k + 1, 0), rp(Rt - 2.6, k + 1, 0), rp(Rt - 2.6, k, 0))])
ring('zh_cream', Rt, CT, H0 + .7, 1); ring('zh_tiles', Rt + .03, 5.36, 6.11, 18 / NS_); ring('zh_win2', Rt, H0 + .7, H1 - .2, 16 / NS_); ring('zh_win3', Rt, H1 + .3, HT - 1.0, 16 / NS_)
ledge_(H0 + .45, H0 + .75, .3); ledge_(H1 - .32, H1 + .4, .32); ring('zh_tiles', Rt + .35, H1 - .2, H1 + .28, 28 / NS_); ledge_(HT - 1.0, HT, .7); ring('zh_gold', Rt + .74, HT - .36, HT - .25, 1)
ring('zh_lens', Rt - .4, HT, HT + 3.6, 1); ledge_(HT + 3.6, HT + 4.1, .3); ring('zh_gold', Rt + .34, HT + 3.75, HT + 3.88, 1)
for k in range(NS_): face('zh_green', [rp(Rt + .2, k, HT + 4.1), rp(Rt + .2, k + 1, HT + 4.1), rp(Rt * .62, k + 1, HT + 6.3), rp(Rt * .62, k, HT + 6.3)], [(0, 0)] * 4); face('zh_green', [rp(Rt * .62, k, HT + 6.3), rp(Rt * .62, k + 1, HT + 6.3), rp(.5, k + 1, HT + 7.4), rp(.5, k, HT + 7.4)], [(0, 0)] * 4)
qcyl('zh_gold', ox, oy, HT + 7.3, .7, 1.8, 8, r2=.1)
q = [[round(c, 2) for c in rp(Rt - 2.6, k * 2, 0)[:2]] for k in range(12)]; COLL.append(q)
tx, ty = fp['turret']; ox, oy, Rt, NS_ = tx, ty, 4.6, 16
ring('zh_win2', Rt, H0 + .7, H1 - .2, .5); ring('zh_win3', Rt, H1 + .3, HT - 1.0, .5); ledge_(H0 + .45, H0 + .75, .3); ledge_(H1 - .32, H1 + .4, .3); ledge_(HT - 1.0, HT, .5); ring('zh_cream', Rt, HT, HT + 2.6, 1); ring('zh_tiles', Rt + .03, HT + .9, HT + 1.65, .5); ledge_(HT + 2.6, HT + 3.0, .4)
for k in range(5):
    z0, z1 = HT + 3.0 + 3.0 * math.sin(math.pi / 2 * k / 5), HT + 3.0 + 3.0 * math.sin(math.pi / 2 * (k + 1) / 5); ring('zh_green', 4.6 * math.cos(math.pi / 2 * k / 5), z0, z1, 1, r1=max(.25, 4.6 * math.cos(math.pi / 2 * (k + 1) / 5)))
qcyl('zh_gold', tx, ty, HT + 5.9, .4, 1.5, 8, r2=.08)
# ---------------- 南区内院：L1 拱廊、楼上回廊（楼板边、宝瓶栏杆）、后面一圈店面、红砖花砖地面 ----------------
GB = [tuple(p) for p in fp['gal']]
ycx, ycy = sum(p[0] for p in YB) / 4, sum(p[1] for p in YB) / 4
LV = [0.0, 6.0, 10.6, 15.5]; TOPS = [CT, 10.1, 15.0, HT - .5]
e0 = Vector((YB[1][0] - YB[0][0], YB[1][1] - YB[0][1], 0)).normalized(); e1 = Vector((-e0.y, e0.x, 0))
tess(YB, [], .03, 'zy_brick', lambda x, y: (((x - ycx) * e0.x + (y - ycy) * e0.y) / 2.4, ((x - ycx) * e1.x + (y - ycy) * e1.y) / 2.4))
YR = 5.8; face('zh_yard', [(ycx + YR * math.cos(math.pi * k / 16), ycy + YR * math.sin(math.pi * k / 16), .05) for k in range(32)], [(.5 + .5 * math.cos(math.pi * k / 16), .5 + .5 * math.sin(math.pi * k / 16)) for k in range(32)])
KY = ['book', 'flower', 'cafe', 'wear', 'toy', 'gem', 'tea', 'sweet', 'bag', 'optic']
for i in range(4):
    A, B = YB[i], YB[(i + 1) % 4]; GA, GBp = GB[i], GB[(i + 1) % 4]; L, t, n, a = edge(A, B)
    if (ycx - (A[0] + B[0]) / 2) * n[0] + (ycy - (A[1] + B[1]) / 2) * n[1] <= 0: A, B, GA, GBp = B, A, GBp, GA; L, t, n, a = edge(A, B)
    nb = max(3, round(L / 4.8)); cs = [L * k / nb for k in range(nb + 1)]
    for c in cs: pillar('zy_', A, B, c, .8, -.8, 0, SPR, tile=False)
    for ua, ub in zip(cs, cs[1:]): arch('zy_cream', A, B, ua + .4, ub - .4, -.1, 5.5, SPR, 1.2, n=8)
    face('zy_pave', [(*A, .05), (*B, .05), (*GBp, .05), (*GA, .05)], [(p[0] / 1.7, p[1] / 1.7) for p in (A, B, GBp, GA)])
    for lv, (z0, zt) in enumerate(zip(LV, TOPS)):
        face('zy_ceil', [(*GA, zt), (*GBp, zt), (*B, zt), (*A, zt)], [(0, 0)] * 4); Lg = math.hypot(GBp[0] - GA[0], GBp[1] - GA[1]); m_ = max(1, round(Lg / 6.0)); quad('zy_cream', GA, GBp, 0, Lg, z0, zt, 0)
        for k in range(m_):
            c, w = Lg * (k + .5) / m_, Lg / m_ - .8; w = min(w, 6); quad('zy_w_' + KY[(k + lv * 3 + i * 2) % 10], GA, GBp, c - w / 2, c + w / 2, z0, z0 + 3.6, .05); sk = 1 + (k * 5 + lv * 7 + i * 11) % (len(SG) - 1); b = SG[sk]['uv']; h_ = .82; w_ = h_ * 341 / 75; quad('zy_sign', GA, GBp, c - w_ / 2, c + w_ / 2, z0 + 3.68, z0 + 3.68 + h_, .12, (b[0] + .002, 1 - b[3] + .002, b[2] - .002, 1 - b[1] - .002))
        if lv:
            bar('zy_cream', A, B, -.2, L + .2, -.6, .15, z0 - .5, z0, 'fktb'); quad('zy_tiles', A, B, 0, L, z0 - .48, z0 - .04, .17, (0, 0, round(L / 1.76), 1)); quad('zy_balu', A, B, 0, L, z0, z0 + .95, -.25, (0, 0, round(L / .9), 1), True); bar('zy_cream', A, B, -.1, L + .1, -.38, -.1, z0 + .95, z0 + 1.08, 'fktb')
            for c in cs: bar('zy_cream', A, B, c - .24, c + .24, -.58, -.08, z0, zt, 'fklr')
for i in range(4): quad('zh_balu', YB[(i + 1) % 4], YB[i], 0, math.dist(YB[i], YB[(i + 1) % 4]), HT, HT + 1.0, 0, (0, 0, round(math.dist(YB[i], YB[(i + 1) % 4]) / .9), 1), True)
# ---------------- 导出 ----------------
flush('dt_'); eflush(); do_export('lm_zhonghua.glb')
sel = [o for o in bpy.context.scene.objects if o.type == 'MESH']
vsw = [o.matrix_world @ v.co for o in sel for v in o.data.vertices]
cx = (min(v[0] for v in vsw) + max(v[0] for v in vsw)) / 2; cy = (min(v[1] for v in vsw) + max(v[1] for v in vsw)) / 2; hz = max(v[2] for v in vsw)
json.dump({'center': [round(cx, 3), round(cy, 3)], 'height': round(hz, 2), 'coll': COLL}, open(OUT + 'lm_zhonghua_coll.json', 'w', encoding='utf-8'))
TR = {}
for o in sel: o.data.calc_loop_triangles(); TR[o.name] = len(o.data.loop_triangles)
print('面数大头', sorted(TR.items(), key=lambda kv: -kv[1])[:10])
# 摆位：Blender 原点钉在旧模型的位置（-1195.6, -1310.3），朝向 face -0.8488；tripo_import 把原点放到外框底面中心，所以重算 x, z
F = fp['face']; Cc, Ss = math.cos(F), math.sin(F); X0, Z0 = fp['c']
x = X0 - (-cx * Cc + cy * Ss); z = Z0 - (cx * Ss + cy * Cc)
coll = [[[round(bx - cx, 2), round(-(by - cy), 2)] for bx, by in p] for p in COLL]
p = ROOT + 'v2/data/tripo_landmarks.json'; raw = open(p, encoding='utf-8').read()
d = json.loads(raw, object_pairs_hook=collections.OrderedDict); it = d['items']['zhonghua']
it['x'], it['z'], it['face'], it['h'], it['replace'] = round(x, 2), round(z, 2), F, round(hz, 2), None
it['来源'] = '地编 12-24 用 tools/v2/mall_zhonghua_shell.py 重做（老厦门骑楼，红砖席纹加花砖）：轮廓、骑楼、两片橄榄形玻璃顶、内院开口照 tools/blender/zhonghua_fp.json；旧的 xmmarks 烘焙模型只在 ?oldmalls4 时用'
it.pop('len', None); it.pop('wid', None)
it['coll'] = coll
keep = {}                                                                                           # 各项的碰撞多边形一个一行（别的项也照原样，别把配置撑成几百行）
for k, v in d['items'].items():
    if isinstance(v, dict) and isinstance(v.get('coll'), list): keep[k] = v['coll']; v['coll'] = '@@C_%s@@' % k
out = json.dumps(d, ensure_ascii=False, indent=1)
for k, c in keep.items(): out = out.replace('"@@C_%s@@"' % k, '[\n  ' + ',\n  '.join(json.dumps(q, separators=(',', ':')) for q in c) + '\n ]')
open(p, 'w', encoding='utf-8', newline='\n').write(out + ('\n' if raw.endswith('\n') else ''))
print('zhonghua 摆位', it['x'], it['z'], 'h', it['h'], '碰撞多边形', len(coll))

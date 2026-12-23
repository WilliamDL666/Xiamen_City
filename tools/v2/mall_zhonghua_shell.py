# 中华城外壳（地编 12-23，总策划第二轮：照万达的办法新做，不烘焙贴图，走 tripo 地标那条路摆放；旧的 xmmarks 烘焙模型只在 ?oldmalls4 时用）
# 轮廓、骑楼、两片橄榄形玻璃顶、内院开口、位置朝向都照 tools/blender/zhonghua_fp.json（和旧模型同一套 Blender 坐标：x 右、y 进深、正面朝 -y 对思明南路）。
# 干净材质：每种材质一张小贴图（窗、店面、玻璃门、宝瓶栏杆、花砖都画在贴图里），墙面按开间铺 UV，柱子、拱券、线脚、招牌才做体块。
# 面数：tripo_import 普通地标上限 3 万面（超了会减面），文件 ≤ 1.5 MB 约合 2 万面，这里控制在 1.6 万以内。
# 夜里：mall_night.js 按材质名给夜光（zh_shop / zh_win / zh_door 贴图反相、按格随机亮暗；led、sp*、sign_* 按自己的颜色亮）。
# 用法：blender -b -P tools/v2/mall_zhonghua_shell.py
#   导出 raw/mall_build/lm_zhonghua.glb + lm_zhonghua_coll.json，并改 v2/data/tripo_landmarks.json 的 zhonghua 一项（x、z、h、coll）；
#   然后拷到 assets/tripo/lm_zhonghua.glb，跑 tools/v2/tripo_import.py -- --only zhonghua
exec(open('F:/ZUOPINJI/XiamenToyCity/raw/mall_build/mk.py', encoding='utf-8').read())
import json, random, collections
from mathutils import geometry as _geo
ROOT = 'F:/ZUOPINJI/XiamenToyCity/'
fp = json.load(open(ROOT + 'tools/blender/zhonghua_fp.json', encoding='utf-8'))
reset()
exec(open(OUT + 'detail.py', encoding='utf-8').read()); kit_mats()
rng = np.random.default_rng(11)
def Cl(h): return np.array(col(h), np.float32) ** 1.25   # 自己画的贴图：mk.tex 存进去当 sRGB 用，lin() 会把深色压成黑（玻璃一片黑）；这里只压一点
def grad(a, y0, y1, x0, x1, top, bot):
    n = max(1, y1 - y0); g = np.linspace(0, 1, n)[:, None, None]
    a[y0:y1, x0:x1, :3] = Cl(top) * (1 - g) + Cl(bot) * g
def sheen(a, y0, y1, x0, x1, k=.18, w=.18, s=.7):          # 玻璃上的一道斜反光
    H, W = y1 - y0, x1 - x0
    yy, xx = np.mgrid[0:H, 0:W]; d = (xx / max(1, W) + yy / max(1, H) * s) % 1.0
    m = np.clip(1 - np.abs(d - .45) / w, 0, 1)[..., None] * k
    a[y0:y1, x0:x1, :3] = a[y0:y1, x0:x1, :3] * (1 - m) + m
def stone_bg(a, base, noise=.05):
    H, W = a.shape[:2]; a[..., :3] = Cl(base) * (1 - noise + noise * rng.random((H, W, 1)))
# ---------------- 贴图（row 0 在上） ----------------
def f_win2(a):                       # 二楼：一格 = 半个开间（约 3.2 米）× 3.7 米；石墙、窗楣（带拱心石）、窗台、十字窗框
    H, W = a.shape[:2]; stone_bg(a, '#e6dece')
    x0, x1, y0, y1 = int(W * .2), int(W * .8), int(H * .3), int(H * .84)
    a[y0 - 17:y0 - 7, x0 - 9:x1 + 9, :3] = Cl('#f3eee3'); a[y0 - 7:y0 - 4, x0 - 9:x1 + 9, :3] = Cl('#9b9080')
    a[y0 - 20:y0 - 2, W // 2 - 6:W // 2 + 6, :3] = Cl('#f6f2ea'); a[y0 - 2:y0, W // 2 - 6:W // 2 + 6, :3] = Cl('#a0968a')
    a[y0:y1, x0:x1, :3] = Cl('#b1a590')
    grad(a, y0 + 3, y1 - 2, x0 + 4, x1 - 2, '#a5bcc8', '#33464f'); sheen(a, y0 + 3, y1 - 2, x0 + 4, x1 - 2)
    fr = Cl('#f4f2ec'); a[y0 + 3:y1 - 2, W // 2 - 2:W // 2 + 2, :3] = fr; t = y0 + int((y1 - y0) * .3); a[t - 2:t + 2, x0 + 4:x1 - 2, :3] = fr
    a[y0 + 3:y1 - 2, x0 + 4:x0 + 7, :3] = fr; a[y0 + 3:y1 - 2, x1 - 5:x1 - 2, :3] = fr; a[y0 + 3:y0 + 6, x0 + 4:x1 - 2, :3] = fr; a[y1 - 5:y1 - 2, x0 + 4:x1 - 2, :3] = fr
    a[y1:y1 + 6, x0 - 7:x1 + 7, :3] = Cl('#f0e9db'); a[y1 + 6:y1 + 9, x0 - 7:x1 + 7, :3] = Cl('#a39885')
def f_win3(a):                       # 三、四楼：一格 = 半个开间 × 8.5 米，上下两扇高窗，中间一块凹进去的窗间板，上面一扇拱顶
    H, W = a.shape[:2]; stone_bg(a, '#e6dece')
    x0, x1 = int(W * .17), int(W * .83)
    for (y0, y1, arch) in ((int(H * .08), int(H * .45), False), (int(H * .58), int(H * .94), True)):
        a[y0:y1, x0:x1, :3] = Cl('#b1a590')
        grad(a, y0 + 3, y1 - 2, x0 + 4, x1 - 2, '#a9c0cb', '#30434c'); sheen(a, y0 + 3, y1 - 2, x0 + 4, x1 - 2, s=.35)
        fr = Cl('#f4f2ec')
        for xx in (x0 + 4, (x0 + x1) // 2 - 1, x1 - 5): a[y0 + 3:y1 - 2, xx:xx + 3, :3] = fr
        for yy in (y0 + 3, y0 + int((y1 - y0) * .25), y1 - 5): a[yy:yy + 3, x0 + 4:x1 - 2, :3] = fr
        if arch:                     # 拱顶：上面一段画成半圆，外面一圈石券
            r = (x1 - x0) / 2; cx = (x0 + x1) / 2; yy, xx = np.mgrid[y0 - int(r):y0, x0 - 6:x1 + 6]
            d = np.hypot(xx - cx, yy - y0)
            band = (d > r + 1) & (d < r + 7); inner = d <= r - 3
            sl = a[y0 - int(r):y0, x0 - 6:x1 + 6, :3]; sl[band] = Cl('#f3eee3'); sl[inner] = Cl('#8aa4b1'); sl[(d > r - 3) & (d <= r + 1)] = Cl('#f4f2ec')
        a[y1:y1 + 5, x0 - 6:x1 + 6, :3] = Cl('#efe8da'); a[y1 + 5:y1 + 8, x0 - 6:x1 + 6, :3] = Cl('#a39885')
    p0, p1 = int(H * .47), int(H * .55)
    a[p0:p1, x0:x1, :3] = Cl('#d3c9b5'); a[p0:p0 + 2, x0:x1, :3] = Cl('#a79c88')
def mk_shop(seed):
    def f(a):                        # 店面橱窗：一格 = 半个开间 × 3.7 米；浅色铝框、石材勒脚、上面一道横档、玻璃里看得到陈列
        H, W = a.shape[:2]; r = np.random.default_rng(seed); a[..., :3] = Cl('#dcd8cf')
        a[int(H * .9):, :, :3] = Cl('#cfc6b4'); a[int(H * .9):int(H * .9) + 2, :, :3] = Cl('#a99f8b')
        gx0, gx1, gy0, gy1 = 4, W - 4, 5, int(H * .9) - 3
        grad(a, gy0, gy1, gx0, gx1, '#a7a397', '#6c675d')                                      # 店里亮着灯：暖灰的墙面
        fl = int(H * .78); a[fl:gy1, gx0:gx1, :3] = Cl('#b9ab95')                        # 店里的地面
        pal = ['#c98b5a', '#e8d9b8', '#7b9cb0', '#b75b52', '#8fae7c', '#e6c36a', '#f2efe8', '#5d6f8f']
        for k in range(r.integers(3, 6)):                                                     # 陈列：台子、衣架、货品
            w = r.integers(8, 26); h = r.integers(10, 40); x = r.integers(gx0 + 2, gx1 - w - 2); y = fl - h
            a[y:fl, x:x + w, :3] = Cl(pal[r.integers(len(pal))]); a[y:y + 2, x:x + w, :3] *= 1.15
        for k in range(r.integers(2, 4)):                                                     # 吊灯点
            x = r.integers(gx0 + 6, gx1 - 6); a[gy0 + 30:gy0 + 34, x - 3:x + 3, :3] = Cl('#f6e6c4')
        a[gy0:gy1, gx0:gx1, :3] *= .82; sheen(a, gy0, gy1, gx0, gx1, k=.28, w=.12, s=.9)   # 玻璃压一点暗、一道斜反光
        t = int(H * .26); a[t - 2:t + 2, :, :3] = Cl('#dcd8cf'); a[:, W // 2 - 2:W // 2 + 2, :3] = Cl('#dcd8cf')
    return f
def f_door(a):                       # 玻璃门：一格 = 一扇门 1.6 × 4.6 米；不锈钢框、推杆、上亮子
    H, W = a.shape[:2]; a[..., :3] = Cl('#d9d6d0')
    grad(a, 4, H - 4, 4, W - 4, '#536873', '#26323a'); sheen(a, 4, H - 4, 4, W - 4, k=.22, w=.15)
    t = int(H * .2); a[t - 3:t + 3, :, :3] = Cl('#d9d6d0')
    b = int(H * .58); a[b - 2:b + 2, 10:W - 10, :3] = Cl('#efece6'); a[int(H * .97):, :, :3] = Cl('#b9b4aa')
def f_back(a):                       # 石顶街一面的一楼：一格 = 半个开间 × 6.7 米；石墙分缝、一扇店窗、窗上一道小雨棚影子
    H, W = a.shape[:2]; stone_bg(a, '#dccdb2')
    for y in range(0, int(H * .42), 12): a[y:y + 2, :, :3] = Cl('#c2b293')
    x0, x1, y0, y1 = int(W * .12), int(W * .88), int(H * .45), int(H * .95)
    a[y0 - 8:y0 - 2, x0 - 6:x1 + 6, :3] = Cl('#6b6157'); a[y0 - 2:y0, x0 - 6:x1 + 6, :3] = Cl('#4c443c')
    a[y0:y1, x0:x1, :3] = Cl('#d9d6d0'); mk_shop(7)(a[y0 + 3:y1, x0 + 3:x1 - 3])
def f_balu(a):                       # 宝瓶栏杆：一格 0.9 米宽 × 0.95 米高，两只瓶柱
    H, W = a.shape[:2]; a[..., :3] = Cl('#5c554b')
    a[:int(H * .12), :, :3] = Cl('#ece5d6'); a[int(H * .12):int(H * .15), :, :3] = Cl('#a49a88')
    a[int(H * .88):, :, :3] = Cl('#e2dac9')
    for c in (W * .25, W * .75):
        for y in range(int(H * .15), int(H * .88)):
            t = (y - H * .15) / (H * .73); r = W * (.07 + .09 * abs(np.sin(np.pi * min(1, t * 1.25))) ** 1.5 if t < .8 else .07 + .02)
            x0, x1 = int(c - r), int(c + r) + 1; xs = np.linspace(0, 1, max(1, x1 - x0))[:, None]
            a[y, x0:x1, :3] = Cl('#efe9dc') * (1.05 - .3 * xs)
def f_lens(a):                       # 采光顶的一块玻璃（一格一块）：白框、偏青的玻璃、上亮下暗
    H, W = a.shape[:2]; a[..., :3] = Cl('#eef0ef'); grad(a, 3, H - 3, 3, W - 3, '#a9c7d3', '#6f93a5'); sheen(a, 3, H - 3, 3, W - 3, k=.25, w=.2)
def f_yard(a):                       # 内院地面一整张：红砖错缝铺满，一圈花砖镶边，中间一圈八角星花砖拼花（喷泉在正中）
    H, W = a.shape[:2]; a[..., :3] = Cl('#d9cbb2')
    bc = [Cl('#a5473a'), Cl('#b4553f'), Cl('#963f30'), Cl('#ad4e3c')]
    bh, bw = 6, 13
    for r_ in range(0, H, bh):
        off = (r_ // bh) % 2 * (bw // 2)
        for c_ in range(-bw, W, bw):
            x0, x1 = max(0, c_ + off), min(W, c_ + off + bw - 1)
            if x1 > x0: a[r_:r_ + bh - 1, x0:x1, :3] = bc[(r_ * 7 + c_ * 3) // 13 % 4]
    yy, xx = np.mgrid[0:H, 0:W]; u = xx / W - .5; v = yy / H - .5
    B = .07; edge = (np.abs(u) > .5 - B) | (np.abs(v) > .5 - B)                              # 花砖镶边：米白底、蓝色菱形、赭色小方
    a[edge, :3] = Cl('#efe3c8'); k = 18
    dm = edge & ((np.abs((xx % k) - k / 2) + np.abs((yy % k) - k / 2)) < k * .32); a[dm, :3] = Cl('#3f6f99')
    a[edge & ((np.abs((xx % k) - k / 2) + np.abs((yy % k) - k / 2)) < k * .12), :3] = Cl('#c46a3c')
    R = np.hypot(u, v); ang = np.arctan2(v, u)
    star = .17 + .06 * np.abs(np.cos(4 * ang))                                                  # 八角星
    a[(R < .3) & (R > .28), :3] = Cl('#efe3c8')
    a[(R < .28) & (R > star), :3] = Cl('#efe3c8')
    a[(R < .28) & (R > star) & ((np.floor(ang / (np.pi / 8)) % 2) == 0), :3] = Cl('#5a8a63')
    a[(R <= star) & (R > .13), :3] = Cl('#3f6f99'); a[(R <= .13), :3] = Cl('#efe3c8')
    a[(np.abs(R - .3) < .004) | (np.abs(R - star) < .004), :3] = Cl('#8a5a3a')
    for qx, qy in ((-.3, -.3), (.3, -.3), (.3, .3), (-.3, .3)):                                 # 四角各一块小菱形花砖
        d = np.abs(u - qx) + np.abs(v - qy); a[d < .07, :3] = Cl('#efe3c8'); a[d < .045, :3] = Cl('#c46a3c'); a[d < .02, :3] = Cl('#3f6f99')
TEXW = {'zh_win2': (128, 148, f_win2), 'zh_win3': (128, 340, f_win3), 'zh_shop': (128, 148, mk_shop(1)), 'zh_shop2': (128, 148, mk_shop(2)),
        'zh_shop3': (128, 148, mk_shop(3)), 'zh_door': (64, 184, f_door), 'zh_back': (128, 268, f_back), 'zh_balu': (64, 68, f_balu),
        'zh_lens': (64, 64, f_lens), 'zh_yard': (512, 512, f_yard)}
for k, (w, h, f) in TEXW.items(): tex(k, w, h, f)
T_stone('zh_stone', base='#e4dccb', joint='#cdc2ac', pw=1.6, ph=.8)
T_stone('zh_stone2', base='#d8cfbb', joint='#c1b59d', pw=1.2, ph=.6)
T_stone('zh_pave', base='#d2c4aa', joint='#a99a7f', pw=.6, ph=.6)
T_stone('zh_roof', base='#c9c5bd', joint='#b2ada3', pw=3, ph=3)
T_glass('zh_sky', base='#4c6370', frame='#d3d8da', cw=1.2, fh=1.2, spandrel=0)
for k, c in (('gold', '#d4a640'), ('led', '#ffd78f'), ('zh_hema', '#0c5aa6'), ('zh_water', '#4f93b8'), ('zh_jet', '#e6f4fa'), ('zh_ceil', '#ebe4d5'), ('zh_mat', '#4a3c32')):
    T_flat(k, c)
# ---------------- 显式 UV 的面（墙、店面、门、栏杆、玻璃顶、地面） ----------------
EB = {}
def _eb(m):
    if m not in EB: bm = bmesh.new(); EB[m] = (bm, bm.loops.layers.uv.new('UVMap'))
    return EB[m]
def face(m, pts, uvs, both=False):
    bm, uv = _eb(m)
    for P, U in ((pts, uvs),) + (((pts[::-1], uvs[::-1]),) if both else ()):
        f = bm.faces.new([bm.verts.new(p) for p in P])
        for l, (u, v) in zip(f.loops, U): l[uv].uv = (u, v)
def wall(m, p0, p1, z0, z1, u0, u1, v0=0., v1=1., off=0., both=False):
    # 竖直面：p0→p1 沿墙，朝外法线 n（逆时针多边形的边：n = (t.y, -t.x)），往外挪 off 米；从外面看 u 从左往右
    L, t, n, a = edge(p0, p1); ox, oy = n[0] * off, n[1] * off
    face(m, [(p0[0] + ox, p0[1] + oy, z0), (p1[0] + ox, p1[1] + oy, z0), (p1[0] + ox, p1[1] + oy, z1), (p0[0] + ox, p0[1] + oy, z1)],
         [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], both)
def flat(m, pts, z, uvf, down=False):
    q = [(x, y, z) for x, y in pts]
    if down: q = q[::-1]
    face(m, q, [uvf(p[0], p[1]) for p in q])
def eflush():
    for m, (bm, uv) in EB.items():
        me = bpy.data.meshes.new('e_' + m); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('e_' + m, me)
        bpy.context.scene.collection.objects.link(o); o.data.materials.append(mat(m))
    EB.clear()
def ftext(m, s, cx, cy, cz, hgt, rot=0.0):
    # 平面字（不挤出，省面）：rot=0 朝 -y；rot = 墙的方向角时朝墙外
    ft = bpy.data.fonts.load(FONT, check_existing=True)
    cu = bpy.data.curves.new('tx', 'FONT'); cu.font = ft; cu.body = s; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    cu.extrude = 0; cu.resolution_u = 1; cu.fill_mode = 'FRONT'
    ob = bpy.data.objects.new('tx', cu); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); me = ev.to_mesh()
    bm = bmesh.new(); bm.from_mesh(me); vs = list(bm.verts); ev.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)
    ys = [v.co.y for v in vs]; xs = [v.co.x for v in vs]
    sc = hgt / max(.01, max(ys) - min(ys)); cx0 = (max(xs) + min(xs)) / 2; cy0 = (max(ys) + min(ys)) / 2
    bmesh.ops.translate(bm, vec=(-cx0, -cy0, 0), verts=vs); bmesh.ops.scale(bm, vec=(sc, sc, 1), verts=vs)
    bmesh.ops.rotate(bm, verts=vs, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))
    if rot: bmesh.ops.rotate(bm, verts=vs, cent=(0, 0, 0), matrix=Matrix.Rotation(rot, 3, 'Z'))
    bmesh.ops.translate(bm, vec=(cx, cy, cz), verts=vs)
    tm = bpy.data.meshes.new('tmp'); bm.to_mesh(tm); bm.free(); _bm(m).from_mesh(tm); bpy.data.meshes.remove(tm)
    return (max(xs) - min(xs)) * sc
def at(p0, p1, u, d):                # 沿墙 u 米、往外 d 米的点
    L, t, n, a = edge(p0, p1); return (p0[0] + t[0] * u + n[0] * d, p0[1] + t[1] * u + n[1] * d)
def box_on(m, p0, p1, u0, u1, d0, d1, z0, z1):     # 贴墙的方块：沿墙 u0..u1，离墙 d0..d1（往外为正）
    L, t, n, a = edge(p0, p1); c = at(p0, p1, (u0 + u1) / 2, (d0 + d1) / 2); qbox(m, c[0], c[1], z0, u1 - u0, d1 - d0, z1 - z0, a)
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
SH = ['zh_shop', 'zh_shop2', 'zh_shop3']; SP = ['sp1', 'sp5', 'sp2', 'sp3', 'sp6', 'sp4']
COLL = [[list(p) for p in fp['inner']]]
def arch(m, p0, p1, ua, ub, off, top=CT, spr=SPR, rise=RISE, n=7):   # 一跨拱券（两面），ua..ub 是两根柱子之间的净跨
    L, t, nn, a = edge(p0, p1); um, hw = (ua + ub) / 2, (ub - ua) / 2
    zs = [spr + rise * math.sqrt(max(0, 1 - ((ua + (ub - ua) * k / n - um) / hw) ** 2)) for k in range(n + 1)]
    for k in range(n):
        u0, u1 = ua + (ub - ua) * k / n, ua + (ub - ua) * (k + 1) / n; q0, q1 = at(p0, p1, u0, off), at(p0, p1, u1, off)
        face(m, [(q0[0], q0[1], zs[k]), (q1[0], q1[1], zs[k + 1]), (q1[0], q1[1], top), (q0[0], q0[1], top)],
             [(u0 / 1.6, zs[k] / .8), (u1 / 1.6, zs[k + 1] / .8), (u1 / 1.6, top / .8), (u0 / 1.6, top / .8)], both=True)
# ---------------- 外墙 ----------------
for i in range(N):
    p0, p1 = O[i], O[(i + 1) % N]; L, t, n, a = edge(p0, p1)
    dl = [(u, w, nm) for e, u, w, nm in DOORS if e == i]
    cols, dbays = columns(L, [u for u, w, nm in dl])
    isd = lambda ua, ub: any(abs((ua + ub) / 2 - (a_ + b_) / 2) < .1 for a_, b_ in dbays)
    if ARC[i]:
        # 骑楼：方石柱（柱础、柱头）、拱券、廊顶、廊上横梁和挑檐
        for c in cols:
            box_on('zh_stone', p0, p1, c - .5, c + .5, -1.0, 0, 0, SPR - .25)
            box_on('zh_stone2', p0, p1, c - .62, c + .62, -1.12, .12, 0, .45)
            box_on('zh_stone2', p0, p1, c - .66, c + .66, -1.16, .16, SPR - .3, SPR)
        for ua, ub in zip(cols, cols[1:]): arch('zh_stone', p0, p1, ua + .5, ub - .5, -.35)
        box_on('zh_stone', p0, p1, -.3, L + .3, -.7, 0, CT, BEAM)
        box_on('zh_stone2', p0, p1, -.4, L + .4, -.9, .3, BEAM, BEAM + .3)
        (ix, iy), (jx, jy) = I[i], I[(i + 1) % N]
        flat('zh_ceil', [p0, p1, (jx, jy), (ix, iy)], CT, lambda x, y: (x / 4, y / 4), down=True)
        flat('zh_pave', [p0, p1, (jx, jy), (ix, iy)], .04, lambda x, y: (x / .6, y / .6))
        # 廊里：店面（每跨两格橱窗）、店招灯箱、店面上一段石墙、廊顶吸顶灯；门那一跨是玻璃门 + 石门套
        ui0 = (ix - p0[0]) * t[0] + (iy - p0[1]) * t[1]; ui1 = (jx - p0[0]) * t[0] + (jy - p0[1]) * t[1]
        for k, (ua, ub) in enumerate(zip(cols, cols[1:])):
            sa, sb = max(ua, ui0), min(ub, ui1)
            if sb - sa < .5: continue
            q0, q1 = at(p0, p1, sa, -AD), at(p0, p1, sb, -AD)
            if isd(ua, ub):
                du, dw, dn = next((u, w, nm) for u, w, nm in dl if ua - .1 <= u <= ub + .1); dw = min(dw, DB - 1.6)
                d0, d1 = du - dw / 2, du + dw / 2
                wall('zh_door', at(p0, p1, d0, -AD), at(p0, p1, d1, -AD), 0, 4.6, 0, round(dw / 1.6), off=.02)
                for x0_, x1_ in ((sa, d0 - .6), (d1 + .6, sb)):
                    if x1_ - x0_ > .3: wall('zh_shop', at(p0, p1, x0_, -AD), at(p0, p1, x1_, -AD), 0, 3.7, 0, (x1_ - x0_) / 3.2)
                for x_ in (d0 - .3, d1 + .3): box_on('zh_stone2', p0, p1, x_ - .3, x_ + .3, -AD - .1, -AD + .45, 0, 4.9)
                box_on('zh_stone2', p0, p1, d0 - .6, d1 + .6, -AD - .1, -AD + .5, 4.6, 5.1)
                box_on('zh_mat', p0, p1, d0, d1, -AD + .05, -AD + 2.2, .04, .07)
                wall('zh_stone', at(p0, p1, sa, -AD), at(p0, p1, sb, -AD), 4.6, CT, sa / 1.6, sb / 1.6, 4.6 / .8, CT / .8)
                # 门头牌：廊上横梁正面一块深色牌、金字门名（正门那块写中华城）
                box_on('sign_dark', p0, p1, du - 3.6, du + 3.6, 0, .12, CT + .2, BEAM - .2)
                c_ = at(p0, p1, du, .14); ftext('gold', '中华城 · ' + dn.split(' ')[0] if dn != '正门' else 'C-CITY 中华城', c_[0], c_[1], (CT + BEAM) / 2, .72, a)
            else:
                wall(SH[k % 3], q0, q1, 0, 3.7, 0, round((sb - sa) / 3.2) or 1)
                wall('zh_stone', q0, q1, 3.7, CT, sa / 1.6, sb / 1.6, 3.7 / .8, CT / .8)
                box_on(SP[(k + i) % len(SP)], p0, p1, sa + .5, sb - .5, -AD, -AD + .28, 3.85, 4.5)
            c_ = at(p0, p1, (ua + ub) / 2, -2.1); qbox('led', c_[0], c_[1], CT - .07, .7, .7, .06, a)
    else:
        # 石顶街那几面：一楼石墙开店窗，门是石门套 + 雨棚 + 玻璃门
        for k, (ua, ub) in enumerate(zip(cols, cols[1:])):
            if isd(ua, ub):
                du, dw, dn = next((u, w, nm) for u, w, nm in dl if ua - .1 <= u <= ub + .1); d0, d1 = du - dw / 2, du + dw / 2
                wall('zh_door', at(p0, p1, d0, 0), at(p0, p1, d1, 0), 0, 4.6, 0, round(dw / 1.6), off=.03)
                for x0_, x1_ in ((ua, d0), (d1, ub)): wall('zh_stone', at(p0, p1, x0_, 0), at(p0, p1, x1_, 0), 0, 4.6, x0_ / 1.6, x1_ / 1.6, 0, 4.6 / .8)
                wall('zh_stone', at(p0, p1, ua, 0), at(p0, p1, ub, 0), 4.6, H0 + .7, ua / 1.6, ub / 1.6, 4.6 / .8, (H0 + .7) / .8)
                for x_ in (d0 - .35, d1 + .35): box_on('zh_stone2', p0, p1, x_ - .35, x_ + .35, 0, .5, 0, 5.0)
                box_on('zh_stone2', p0, p1, d0 - .7, d1 + .7, 0, .55, 4.6, 5.0)
                box_on('dark', p0, p1, d0 - 1.2, d1 + 1.2, 0, 2.6, 5.0, 5.3); box_on('sign_dark', p0, p1, d0 - .4, d1 + .4, 2.5, 2.65, 5.0, 5.75)
                c_ = at(p0, p1, du, 2.67); ftext('gold', '中华城 · 石顶街', c_[0], c_[1], 5.37, .5, a)
                box_on('zh_mat', p0, p1, d0, d1, 0, 2.0, .02, .06)
            else:
                wall('zh_back', at(p0, p1, ua, 0), at(p0, p1, ub, 0), 0, H0 + .7, 0, round((ub - ua) / 3.2) or 1)
    # 二楼：每跨两扇窗（窗楣、窗台画在贴图里）；骑楼几面前面一道挑出的宝瓶栏杆阳台
    for ua, ub in zip(cols, cols[1:]):
        m_ = max(1, round((ub - ua) / 3.2))
        wall('zh_win2', at(p0, p1, ua, 0), at(p0, p1, ub, 0), H0 + .7, H1 - .2, 0, m_)
        wall('zh_win3', at(p0, p1, ua, 0), at(p0, p1, ub, 0), H1 + .3, HT - 1.0, 0, m_)
    if ARC[i]:
        box_on('zh_stone2', p0, p1, -.2, L + .2, -.2, .9, H0 + .7, H0 + .95)
        wall('zh_balu', at(p0, p1, 0, .78), at(p0, p1, L, .78), H0 + .95, H0 + 1.85, 0, L / .9, both=True)
        box_on('zh_stone', p0, p1, -.2, L + .2, .66, .92, H0 + 1.85, H0 + 2.0)
        for c in cols: box_on('zh_stone', p0, p1, c - .22, c + .22, .56, 1.0, H0 + .95, H0 + 2.05)
    box_on('zh_stone2', p0, p1, -.15, L + .15, -.1, .35, H1 - .2, H1 + .3)                     # 二三楼之间一道线脚
    for c in cols:                                                                                 # 三四楼巨柱和柱头
        box_on('zh_stone', p0, p1, c - .7, c + .7, -.05, .45, H1 + .3, HT - 1.6)
        box_on('zh_stone2', p0, p1, c - .85, c + .85, -.05, .62, HT - 1.6, HT - 1.0)
    box_on('zh_stone', p0, p1, -.3, L + .3, -.1, .85, HT - 1.0, HT - .25)                         # 檐口两道
    box_on('zh_stone2', p0, p1, -.4, L + .4, -.1, 1.05, HT - .25, HT)
    wall('zh_balu', at(p0, p1, 0, -.3), at(p0, p1, L, -.3), HT, HT + .9, 0, L / .9, both=True)    # 女儿墙：宝瓶栏杆
    box_on('zh_stone', p0, p1, -.1, L + .1, -.45, -.12, HT + .9, HT + 1.05)
    for c in cols[::2]: box_on('zh_stone', p0, p1, c - .3, c + .3, -.6, 0, HT, HT + 1.15)
# 骑楼两头的端墙（骑楼几面和石顶街几面接头的地方）
for i in range(N):
    j = (i + 1) % N
    if ARC[i] != ARC[j]:
        P = O[j]; Q = I[j]
        face('zh_stone', [(P[0], P[1], 0), (Q[0], Q[1], 0), (Q[0], Q[1], CT), (P[0], P[1], CT)], [(0, 0), (AD / 1.6, 0), (AD / 1.6, CT / .8), (0, CT / .8)], both=True)
# ---------------- 正门上方：檐口上一块石头山花，红底白字「中华城」；盒马招牌 ----------------
e, du, dw, dn = next(d for d in DOORS if d[3] == '正门'); p0, p1 = O[e], O[(e + 1) % N]; L, t, n, a = edge(p0, p1)
box_on('zh_stone', p0, p1, du - 9, du + 9, -.6, .9, HT - 1.0, HT + 3.6)
box_on('zh_stone2', p0, p1, du - 9.3, du + 9.3, -.6, 1.05, HT + 3.6, HT + 3.95)
box_on('sign_red', p0, p1, du - 6.5, du + 6.5, .9, 1.1, HT - .2, HT + 3.0)
c_ = at(p0, p1, du, 1.12); ftext('sign_w', '中华城', c_[0], c_[1], HT + 1.55, 2.0, a)
c_ = at(p0, p1, du, 1.07); ftext('gold', 'C-CITY', c_[0], c_[1], HT - .62, .5, a)
sx, sy, sa, stxt = fp['signs'][0]                                                                  # 盒马：骑楼横梁正面，深蓝底白字
best = min(range(N), key=lambda i: abs((sx - O[i][0]) * edge(O[i], O[(i + 1) % N])[2][0] + (sy - O[i][1]) * edge(O[i], O[(i + 1) % N])[2][1]) if ARC[i] else 1e9)
p0, p1 = O[best], O[(best + 1) % N]; L, t, n, a = edge(p0, p1); u = (sx - p0[0]) * t[0] + (sy - p0[1]) * t[1]
box_on('zh_hema', p0, p1, u - 6.5, u + 6.5, 0, .14, CT + .15, BEAM - .15)
c_ = at(p0, p1, u, .16); ftext('sign_w', '盒马鲜生  B1', c_[0], c_[1], (CT + BEAM) / 2, .78, a)
# ---------------- 屋面（内院开洞）、采光带、两片橄榄形玻璃顶、几台空调机组 ----------------
YB = [tuple(p) for p in fp['yard']]
def tess(outer, holes, z, m, uvf, down=False):
    rings = [[Vector((x, y, z)) for x, y in outer]] + [[Vector((x, y, z)) for x, y in h] for h in holes]
    pts = [p for r in rings for p in r]
    for tri in _geo.tessellate_polygon(rings):
        q = [pts[k] for k in tri]
        nz = (q[1] - q[0]).cross(q[2] - q[0]).z
        if (nz < 0) != down: q = q[::-1]
        face(m, [tuple(p) for p in q], [uvf(p.x, p.y) for p in q])
tess(O, [YB], HT, 'zh_roof', lambda x, y: (x / 3, y / 3))
sx, sy, sL, sW, sa = fp['skylit']; ux, uy = math.cos(sa), math.sin(sa)
for k in range(9):
    v = -sW / 2 + (k + .5) * sW / 9; qbox('zh_sky', sx - uy * v, sy + ux * v, HT, sL, .9, .45, sa)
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
            face('zh_stone', [(p0_[0], p0_[1], HT), (p1_[0], p1_[1], HT), (p1_[0], p1_[1], p1_[2]), (p0_[0], p0_[1], p0_[2])], [(0, 0), (1, 0), (1, 1), (0, 1)], both=True)
for cx, cy, Lh, Wh, a in fp['glass']: lens(cx, cy, Lh, Wh, a, HT + 1.2, 4.5)
for (i, u) in ((7, 14), (7, 44), (5, 22), (6, 30)):                                              # 空调机组：靠石顶街一侧，离边 9 米
    p0, p1 = O[i], O[(i + 1) % N]; c_ = at(p0, p1, u, -9); L, t, n, a = edge(p0, p1)
    qbox('equip', c_[0], c_[1], HT, 6, 3.6, 2.0, a)
    for k in (-1.6, 1.6): qcyl('dark', c_[0] + t[0] * k, c_[1] + t[1] * k, HT + 2.0, .8, .2, 8)
# ---------------- 北角圆塔、南头小圆塔 ----------------
ox, oy, Rt = fp['tower']; NS_ = 24
rp = lambda r, k, z: (ox + r * math.cos(2 * math.pi * k / NS_), oy + r * math.sin(2 * math.pi * k / NS_), z)
seg = 2 * math.pi * Rt / NS_
def ring(m, r, z0, z1, u_per, v0=0., v1=1., both=False):
    for k in range(NS_):
        a_, b_ = rp(r, k, z0), rp(r, k + 1, z0)
        face(m, [a_, b_, (b_[0], b_[1], z1), (a_[0], a_[1], z0 + (z1 - z0))], [(k * u_per, v0), ((k + 1) * u_per, v0), ((k + 1) * u_per, v1), (k * u_per, v1)], both)
for k in range(0, NS_, 3):
    x_, y_, _ = rp(Rt - .5, k + 1.5, 0); qbox('zh_stone', x_, y_, 0, 1.0, 1.0, SPR, 2 * math.pi * (k + 1.5) / NS_)
ring(SH[0], Rt - 2.6, 0, 3.7, seg * (Rt - 2.6) / Rt / 3.2); ring('zh_stone', Rt - 2.6, 3.7, CT, seg / 1.6, 3.7 / .8, CT / .8)
for k in range(NS_):
    face('zh_ceil', [rp(Rt, k + 1, CT), rp(Rt, k, CT), rp(Rt - 2.6, k, CT), rp(Rt - 2.6, k + 1, CT)], [(0, 0), (1, 0), (1, 1), (0, 1)])
ring('zh_stone', Rt, CT, H0 + .7, seg / 1.6, 0, 1.6 / .8)
ring('zh_win2', Rt, H0 + .7, H1 - .2, seg / 3.2); ring('zh_win3', Rt, H1 + .3, HT - 1.0, seg / 3.2)
for z0, z1 in ((H1 - .2, H1 + .3), (HT - 1.0, HT)): ring('zh_stone2', Rt + .25, z0, z1, seg / 1.2, 0, (z1 - z0) / .6)
ring('zh_lens', Rt - .4, HT, HT + 4.0, 1)
ring('zh_stone2', Rt + .2, HT + 4.0, HT + 4.6, seg / 1.2)
for k in range(NS_):
    face('zh_lens', [rp(Rt + .2, k, HT + 4.6), rp(Rt + .2, k + 1, HT + 4.6), rp(Rt * .55, k + 1, HT + 6.2), rp(Rt * .55, k, HT + 6.2)], [(0, 0), (1, 0), (1, 1), (0, 1)])
face('zh_lens', [rp(Rt * .55, k, HT + 6.2) for k in range(NS_)], [(.5 + .5 * math.cos(2 * math.pi * k / NS_), .5 + .5 * math.sin(2 * math.pi * k / NS_)) for k in range(NS_)])
q = [[round(c, 2) for c in rp(Rt - 2.6, k * 2, 0)[:2]] for k in range(12)]; COLL.append(q)
tx, ty = fp['turret']
qcyl('zh_stone', tx, ty, H0 + .7, 4.6, HT + 3.0 - H0 - .7, 16)
for zz in (H1, HT - 1.0, HT + 2.4): qcyl('zh_stone2', tx, ty, zz - .3, 4.9, .6, 16)
for k in range(5):
    z0, z1 = HT + 3.0 + 2.6 * math.sin(math.pi / 2 * k / 5), HT + 3.0 + 2.6 * math.sin(math.pi / 2 * (k + 1) / 5)
    r0, r1 = 4.6 * math.cos(math.pi / 2 * k / 5), max(.25, 4.6 * math.cos(math.pi / 2 * (k + 1) / 5)); qcyl('zh_stone', tx, ty, z0, r0, z1 - z0, 16, r1)
# ---------------- 南区内院：L1 拱廊、楼上回廊（楼板边、宝瓶栏杆、回廊顶、后面一圈店面）、红砖花砖地面、喷泉、树、花坛、长椅 ----------------
GB = [tuple(p) for p in fp['gal']]
ycx, ycy = sum(p[0] for p in YB) / 4, sum(p[1] for p in YB) / 4
LV = [0.0, 6.0, 10.6, 15.5]; TOPS = [CT, 10.1, 15.0, HT - .5]
e0 = Vector((YB[1][0] - YB[0][0], YB[1][1] - YB[0][1], 0)).normalized(); e1 = Vector((-e0.y, e0.x, 0))
us = [(Vector((x - YB[0][0], y - YB[0][1], 0))).dot(e0) for x, y in YB]; vs_ = [(Vector((x - YB[0][0], y - YB[0][1], 0))).dot(e1) for x, y in YB]
yuv = lambda x, y: ((Vector((x - YB[0][0], y - YB[0][1], 0)).dot(e0) - min(us)) / (max(us) - min(us)), (Vector((x - YB[0][0], y - YB[0][1], 0)).dot(e1) - min(vs_)) / (max(vs_) - min(vs_)))
tess(YB, [], .06, 'zh_yard', yuv)
for i in range(4):
    # 院子的一条边：面朝院子（edge() 的 n 朝外，院子在左手边时要反过来走）
    A, B = YB[i], YB[(i + 1) % 4]; GA, GBp = GB[i], GB[(i + 1) % 4]
    L, t, n, a = edge(A, B)
    inward = (ycx - (A[0] + B[0]) / 2) * n[0] + (ycy - (A[1] + B[1]) / 2) * n[1] > 0
    if not inward: A, B, GA, GBp = B, A, GBp, GA; L, t, n, a = edge(A, B)
    dep = abs((GA[0] - A[0]) * n[0] + (GA[1] - A[1]) * n[1])
    nb = max(3, round(L / 4.8)); cs = [L * k / nb for k in range(nb + 1)]
    for c in cs:
        box_on('zh_stone', A, B, c - .4, c + .4, -.8, 0, 0, SPR - .25); box_on('zh_stone2', A, B, c - .52, c + .52, -.92, .12, 0, .4)
        box_on('zh_stone2', A, B, c - .55, c + .55, -.95, .15, SPR - .3, SPR)
    for ua, ub in zip(cs, cs[1:]): arch('zh_stone', A, B, ua + .4, ub - .4, -.3, rise=1.1)
    flat('zh_pave', [A, B, GBp, GA], .05, lambda x, y: (x / .6, y / .6))
    for lv, (z0, zt) in enumerate(zip(LV, TOPS)):
        face('zh_ceil', [(GA[0], GA[1], zt), (GBp[0], GBp[1], zt), (B[0], B[1], zt), (A[0], A[1], zt)], [(0, 0), (1, 0), (1, 1), (0, 1)])
        Lg = math.hypot(GBp[0] - GA[0], GBp[1] - GA[1]); m_ = max(1, round(Lg / 3.2))
        for k in range(m_):
            q0 = (GA[0] + (GBp[0] - GA[0]) * k / m_, GA[1] + (GBp[1] - GA[1]) * k / m_); q1 = (GA[0] + (GBp[0] - GA[0]) * (k + 1) / m_, GA[1] + (GBp[1] - GA[1]) * (k + 1) / m_)
            wall(SH[(k + lv + i) % 3], q0, q1, z0, z0 + 3.6, 0, 1)
            if k % 2 == 0: box_on(SP[(k + lv * 2 + i) % len(SP)], q0, q1, .3, Lg / m_ - .3, 0, .25, z0 + 3.75, z0 + 4.3)
        wall('zh_stone', GA, GBp, z0 + 3.6, zt, 0, Lg / 1.6, 0, (zt - z0 - 3.6) / .8)
        if lv:
            box_on('zh_stone2', A, B, -.2, L + .2, -.6, .15, z0 - .5, z0)                              # 楼板边
            wall('zh_balu', at(A, B, 0, -.25), at(A, B, L, -.25), z0, z0 + .95, 0, L / .9, both=True)  # 宝瓶栏杆
            box_on('zh_stone', A, B, -.1, L + .1, -.38, -.1, z0 + .95, z0 + 1.08)
            for c in cs: box_on('zh_stone', A, B, c - .26, c + .26, -.6, -.08, z0, zt)                 # 回廊细柱
    c_ = at(A, B, L / 2, 1.6)                                                                           # 每边院里一个花坛 + 一张长椅
    box_on('planter', A, B, L / 2 - 3.6, L / 2 - 1.2, 1.0, 2.2, 0, .55); box_on('leaf', A, B, L / 2 - 3.45, L / 2 - 1.35, 1.15, 2.05, .55, .85)
    box_on('bark', A, B, L / 2 + 1.0, L / 2 + 3.0, 1.2, 1.7, .4, .48); box_on('bark', A, B, L / 2 + 1.0, L / 2 + 3.0, 1.15, 1.25, .48, .95)
    for x_ in (L / 2 + 1.2, L / 2 + 2.8): box_on('zh_stone2', A, B, x_ - .08, x_ + .08, 1.25, 1.65, 0, .4)
for i in range(4): wall('zh_balu', YB[(i + 1) % 4], YB[i], HT, HT + 1.0, 0, math.hypot(YB[i][0] - YB[(i + 1) % 4][0], YB[i][1] - YB[(i + 1) % 4][1]) / .9, both=True)
# 喷泉：一圈石池（水面）、中间石柱托一只水盘、盘里冒三股水柱，水从盘边落下一圈水帘
qcyl('zh_stone2', ycx, ycy, 0, 3.3, .6, 20); qcyl('zh_water', ycx, ycy, .6, 3.0, .02, 20)
qcyl('zh_stone', ycx, ycy, .6, .38, 1.3, 8); qcyl('zh_stone2', ycx, ycy, 1.9, .5, .3, 12, 1.45); qcyl('zh_water', ycx, ycy, 2.2, 1.3, .02, 12)
for k in range(3):
    ang = 2 * math.pi * k / 3; qcyl('zh_jet', ycx + .35 * math.cos(ang), ycy + .35 * math.sin(ang), 2.2, .1, 1.6 + .4 * k, 6, .03)
qcyl('zh_jet', ycx, ycy, 2.6, .14, 1.8, 6, .04)
for k in range(10):                                                                                   # 水从盘边落进池子：十股细水
    ang = 2 * math.pi * k / 10; ca, sa_ = math.cos(ang), math.sin(ang); tx_, ty_ = -sa_ * .09, ca * .09
    top = (ycx + 1.42 * ca, ycy + 1.42 * sa_, 2.18); bot = (ycx + 1.85 * ca, ycy + 1.85 * sa_, .62)
    face('zh_jet', [(bot[0] - tx_, bot[1] - ty_, bot[2]), (bot[0] + tx_, bot[1] + ty_, bot[2]), (top[0] + tx_, top[1] + ty_, top[2]), (top[0] - tx_, top[1] - ty_, top[2])], [(0, 0), (1, 0), (1, 1), (0, 1)], both=True)
for t_ in (.25, .75):                                                                                  # 四棵树（和城里商场门口同一种：圆树冠 + 树干），树池
    for q in (0, 2):
        (xa, ya), (xb, yb) = YB[q], YB[(q + 1) % 4]; px, py = xa + (xb - xa) * t_, ya + (yb - ya) * t_
        x_, y_ = ycx + (px - ycx) * .6, ycy + (py - ycy) * .6
        qbox('planter', x_, y_, 0, 1.8, 1.8, .45); tree(x_, y_, .45, 1.15)
# ---------------- 导出 ----------------
flush('dt_'); eflush()
do_export('lm_zhonghua.glb')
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
it['来源'] = '地编 12-23 用 tools/v2/mall_zhonghua_shell.py（raw/mall_build 体块工具，干净材质、不烘焙）重做：轮廓、骑楼、两片橄榄形玻璃顶、内院开口照 tools/blender/zhonghua_fp.json；旧的 xmmarks 烘焙模型只在 ?oldmalls4 时用'
it.pop('len', None); it.pop('wid', None)
it['coll'] = coll
keep = {}                                                                                           # 各项的碰撞多边形一个一行（别的项也照原样，别把配置撑成几百行）
for k, v in d['items'].items():
    if isinstance(v, dict) and isinstance(v.get('coll'), list): keep[k] = v['coll']; v['coll'] = '@@C_%s@@' % k
out = json.dumps(d, ensure_ascii=False, indent=1)
for k, c in keep.items(): out = out.replace('"@@C_%s@@"' % k, '[\n  ' + ',\n  '.join(json.dumps(q, separators=(',', ':')) for q in c) + '\n ]')
open(p, 'w', encoding='utf-8', newline='\n').write(out + ('\n' if raw.endswith('\n') else ''))
print('zhonghua 摆位', it['x'], it['z'], 'h', it['h'], '碰撞多边形', len(coll))

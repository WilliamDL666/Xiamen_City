# 宝龙一城外壳（地编 12-23 第五轮：风格统一到 SM、万象城；任务书 docs/任务书_1223_商场风格统一.md）
# 形体不变（112 × 82 × 24 米圆角裙楼 + 136、94 米两座塔）；主色从红改成湖蓝加金（和水幕呼应），石材改暖奶油色。
# 一楼：整排黑玻璃换成一间一间的店面（橱窗贴图里有陈列、店招加底板描边金线、隔间条纹雨棚）；南门两侧六间往外凸 1.6 米，里面的立体陈列由 v2/mall_front.js 摆（和室内配色照 SM、万象城店里）。
# 南门挪到正中（x = 0，正对游戏里的门口点和广场直路；原来在 x = -10，对不上）。原来的红板成对放在 x = ±26。
# 贴图都在 tools/v2/mall_front_tex.py（几座商场共用）。套件树去掉，广场上种城里的树。
# 用法：先 python tools/v2/mall_front_tex.py signs powerlong（店招图集，Blender 里没有 Pillow），再 blender -b -P tools/v2/mall_powerlong_shell.py → raw/mall_build/lm_powerlong.glb（并写 tripo_landmarks.json 的 coll），拷到 assets/tripo/ 后跑 tripo_import.py -- --only powerlong --force
ROOT = 'F:/ZUOPINJI/XiamenToyCity/'
exec(open(ROOT + 'raw/mall_build/mk.py', encoding='utf-8').read())
import sys, json, re; sys.path.insert(0, ROOT + 'tools/v2'); sys.dont_write_bytecode = True
import mall_front_tex as FT, mall_tex_wanda as WT, mall_tex_shop as ST
reset()
exec(open(OUT + 'detail.py', encoding='utf-8').read()); kit_mats()
for k in range(6): tex(f'bl_win{k}', 384, 252, FT.f_win(k))
tex('bl_win6', 384, 252, lambda a: WT.f_hall(a, '#1f6f8b'))      # 酒楼
for k in (0, 2, 3, 4, 5): tex(f'bl_wind{k}', 320, 210, FT.f_win(k, deep=True))
_ps = np.load(OUT + 'mall_posters.npy'); tex('bl_poster', _ps.shape[1], _ps.shape[0], lambda a: a.__setitem__((Ellipsis, slice(0, 3)), _ps / 255.0))
tex('bl_door', 128, 296, FT.f_door); tex('bl_wave', 384, 128, FT.f_wave); tex('bl_stripe', 32, 32, FT.f_stripe()); tex('bl_glass', 64, 140, FT.f_glass())
tex('bl_scale', 128, 128, FT.f_scale()); TEXM['bl_scale'] = (3, 3)
tex('bl_tower', 64, 80, FT.f_glass('#8fcfe2', '#4c9dc0', band='#2c7f9f')); TEXM['bl_tower'] = (3.25, 4)
tex('bl_stone', 128, 64, FT.f_stone()); TEXM['bl_stone'] = (3, 1.5)
tex('bl_floor', 256, 256, FT.f_floor)
for k, c in (('bl_blue', '#1f7f9e'), ('bl_deep', '#1c4d66'), ('bl_gold', FT.GOLD), ('bl_cream', FT.CREAM), ('bl_ink', FT.INK), ('bl_roof', '#e8d6b4'), ('bl_lit', '#fff3c4')): T_flat(k, c)
def _flat_fix():                     # T_flat 会把颜色压深（lin），这几种要原色
    for k, c in (('bl_blue', '#1f7f9e'), ('bl_deep', '#1c4d66'), ('bl_gold', FT.GOLD), ('bl_cream', FT.CREAM), ('bl_ink', FT.INK), ('bl_roof', '#e8d6b4'), ('bl_lit', '#fff3c4')):
        im = bpy.data.images[k]; r, g, b = FT.Cl(c); im.pixels = [float(r), float(g), float(b), 1.0] * (im.size[0] * im.size[1]); im.pack()
_flat_fix()
for k, f in ST.KINDS.items(): tex(f'bl_win_{k}', 384, 252, f('#1f6f8b'))      # 书店、花店、玩具、茶庄、甜品、眼镜
NAMES = FT.MALLS['powerlong'][0]
KIND = {'优衣库': 0, '宝龙艺术中心': 4, '精品超市': 5, '周大福': 3, '六福珠宝': 3, '莲香楼': 6, '七欣天': 6, '煲仔皇': 6, '陶乡涮涮锅': 6, '海边书屋': '_book', '城市书店': '_book', '花间小铺': '_flower', '绿植花房': '_flower', '童乐玩具': '_toy', '积木乐园': '_toy', '闽南茶庄': '_tea', '冰淇淋小站': '_sweet', '甜品时光': '_sweet',
        '明视眼镜': '_optic', '运动户外': 0, '鞋包工坊': 1, '亲子画室': 4, '美妆集合': 3, '鲜果超市': 5}      # 其余都是吃喝（2）
_sg = np.load(OUT + 'powerlong_signs.npy'); SUV = json.load(open(OUT + 'powerlong_signs.json', encoding='utf-8')); tex('bl_sign', _sg.shape[1], _sg.shape[0], lambda a: a.__setitem__((Ellipsis, slice(0, 3)), _sg / 255.0))
# ---- 显式 UV 的面 ----
EB = {}
def face(m, pts, uvs, both=False):
    if m not in EB: bm = bmesh.new(); EB[m] = (bm, bm.loops.layers.uv.new('UVMap'))
    bm, uv = EB[m]
    for P, U in ((pts, uvs),) + (((pts[::-1], uvs[::-1]),) if both else ()):
        f = bm.faces.new([bm.verts.new(p) for p in P])
        for l, q in zip(f.loops, U): l[uv].uv = q
def at(p0, p1, u, d): L_, t, n, a = edge(p0, p1); return (p0[0] + t[0] * u + n[0] * d, p0[1] + t[1] * u + n[1] * d)
def quad(m, p0, p1, u0, u1, z0, z1, d, uv=(0, 0, 1, 1)):
    a, b = at(p0, p1, u0, d), at(p0, p1, u1, d); face(m, [(*a, z0), (*b, z0), (*b, z1), (*a, z1)], [(uv[0], uv[1]), (uv[2], uv[1]), (uv[2], uv[3]), (uv[0], uv[3])])
def bar(m, p0, p1, u0, u1, d0, d1, z0, z1): a = edge(p0, p1)[3]; c = at(p0, p1, (u0 + u1) / 2, (d0 + d1) / 2); qbox(m, c[0], c[1], z0, u1 - u0, d1 - d0, z1 - z0, a)
def eflush():
    for m, (bm, uv) in EB.items():
        me = bpy.data.meshes.new('e_' + m); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('e_' + m, me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(mat(m))
    EB.clear()
L, W, H = 112, 82, 24
PO = round_rect(L, W, 26); FRONT = [i for i in range(len(PO)) if abs(PO[i][1] + W / 2) < .01 and abs(PO[(i + 1) % len(PO)][1] + W / 2) < .01 and abs(PO[i][0] - PO[(i + 1) % len(PO)][0]) > 40][0]
prism('podium', PO, 0, H, side='bl_stone', top='bl_roof', bevel=.4)
_n = [0]
def shop(p0, p1, c, w, off, name, deep=False, awn=False):
    # 一间店：off = 店面离墙多远；deep：南门两侧，开口留空给立体陈列（后墙贴图远看用）
    k = KIND.get(name, 2)
    if deep: quad(f'bl_wind{k}', p0, p1, c - w / 2, c + w / 2, .35, 4.2, .06); bar('bl_ink', p0, p1, c - w / 2, c + w / 2, 0, off, 0, .35)
    else: quad(f'bl_win{k}', p0, p1, c - w / 2, c + w / 2, 0, 4.2, off)
    sw = min(w - .5, 5.4); bar('bl_ink', p0, p1, c - sw / 2 - .1, c + sw / 2 + .1, off, off + .3, 4.5, 5.86); bar('bl_gold', p0, p1, c - sw / 2 - .16, c + sw / 2 + .16, off, off + .2, 4.43, 5.93)   # 底板 + 金边
    quad('bl_sign', p0, p1, c - sw / 2, c + sw / 2, 4.58, 5.78, off + .32, SUV[name])
    if awn:
        a, b = c - w / 2 + .1, c + w / 2 - .1; r = round(w / 1.2); z0, z1, d = 4.3, 3.72, off + 1.35
        P = [(*at(p0, p1, a, d), z1), (*at(p0, p1, b, d), z1), (*at(p0, p1, b, off), z0), (*at(p0, p1, a, off), z0)]; face('bl_stripe', P, [(0, .3), (r, .3), (r, 1), (0, 1)], True)
        face('bl_stripe', [(*at(p0, p1, a, d), z1 - .32), (*at(p0, p1, b, d), z1 - .32), (*at(p0, p1, b, d), z1), (*at(p0, p1, a, d), z1)], [(0, 0), (r, 0), (r, .5), (0, .5)], True)
GATES = []
def side_gate(p0, p1, c, bw):
    # 东、西、北门：两根海浪柱、深蓝门头、金字、小雨棚，上面一块海浪竖板一直到屋顶；比南门小一号。最多凸 1.7 米（北面外框不能超过 42.8）
    h = bw / 2 - .25; g = h - 1.05; n = max(2, round(2 * g / 1.75)); w = 2 * g / n
    for s in (-1, 1): bar('bl_deep', p0, p1, c + s * (h - .5) - .56, c + s * (h - .5) + .56, 0, 1.5, 0, .7); bar('bl_scale', p0, p1, c + s * (h - .5) - .5, c + s * (h - .5) + .5, 0, 1.4, .7, 8.6); bar('bl_gold', p0, p1, c + s * (h - .5) - .58, c + s * (h - .5) + .58, 0, 1.52, 8.6, 8.85); bar('bl_gold', p0, p1, c + s * (h - .5) - .54, c + s * (h - .5) + .54, 0, 1.46, .7, .8)
    for k in range(n): quad('bl_door', p0, p1, c - g + k * w, c - g + (k + 1) * w - .02, .02, 4.3, .5)
    bar('bl_gold', p0, p1, c - g, c + g, .4, .7, 4.3, 4.44); quad('bl_glass', p0, p1, c - g, c + g, 4.44, 5.3, .5, (0, .3, n, .9)); bar('bl_blue', p0, p1, c - h - .2, c + h + .2, 0, 1.6, 5.3, 5.54); bar('bl_gold', p0, p1, c - h - .26, c + h + .26, 0, 1.68, 5.54, 5.62)
    bar('bl_gold', p0, p1, c - g - .1, c + g + .1, 0, 1.18, 5.9, 8.3); bar('bl_deep', p0, p1, c - g + .05, c + g - .05, 0, 1.24, 6.05, 8.15); sign('宝龙一城', p0, p1, c, 7.1, min(1.05, 2 * g / 4.5), mt='bl_lit', off=1.22)
    bar('bl_scale', p0, p1, c - 1.5, c + 1.5, 0, 1.0, 8.85, H + 2.2); bar('bl_gold', p0, p1, c - 1.66, c + 1.66, 0, 1.14, H + 2.2, H + 2.45)
    for s in (-1, 1): bar('bl_gold', p0, p1, c + s * 1.5 - .1, c + s * 1.5 + .1, 0, 1.12, 8.85, H + 2.2)
    GATES.append([at(p0, p1, c + a, d) for a, d in ((-h, 0), (-h, 1.5), (h, 1.5), (h, 0))][::-1])
for i in range(len(PO)):
    p0, p1 = PO[i], PO[(i + 1) % len(PO)]; Ln = edge(p0, p1)[0]
    if Ln < 1: continue
    fr = i == FRONT; off = 1.6 if fr else .45; nb = max(1, round(Ln / 7.5)); mid = None
    if not fr and Ln > 25: nb = 5 if Ln < 45 else 9; mid = 1 if nb == 5 else nb // 2          # 东、西、北三面：格数取单，正中一格开门；东面正中外头是地库坡道口（y 1～8），门往南挪一格；西面正中外头是城市里一栋楼的墙角（离墙 3.5 米），门往北挪一格
    bw = Ln / nb; ex = 0 if nb > 1 else off * .13   # 圆角处各段往外挪，中间补一点宽度
    for q in range(nb):
        c = (q + .5) * bw
        if fr and q in (3, 4): continue
        if q == mid: side_gate(p0, p1, c, bw); continue
        if i == 6 and q == 3: continue                      # 东面这一格是地库口（y = 6，门框和坡道在 v2/mall_park.js）：不开店
        if (q in (1, 2, 5, 6)) if fr else (i + q) % 2 == 0: bar('bl_ink', p0, p1, c - 2.36, c + 2.36, 0, .16, 7.2, 11.42); pk = _n[0] // 2 % 4 if not fr else (q + i) % 4; quad('bl_poster', p0, p1, c - 2.3, c + 2.3, 7.26, 11.36, .2, (pk / 4, 0, (pk + 1) / 4, 1))   # 楼身海报
        nm = NAMES[[0, 1, 2, 0, 0, 3, 4, 5][q]] if fr else NAMES[6 + _n[0] % 24]; _n[0] += not fr
        shop(p0, p1, c, bw - 1.1, off, nm, deep=fr, awn=(q % 2 == 0) if fr else _n[0] % 2 == 0)
    ed = ([(0, 3 * bw - .4), (5 * bw + .4, Ln)] if fr else [(-ex, Ln + ex)])
    if mid is not None: ed = [(-ex, mid * bw + .3), ((mid + 1) * bw - .3, Ln + ex)]
    for a, b in ed:                                                          # 店招带、金线、檐口、勒脚
        bar('bl_blue', p0, p1, a, b, 0, off, 4.2, 6.1); bar('bl_gold', p0, p1, a, b, 0, off + .1, 4.2, 4.32); bar('bl_cream', p0, p1, a, b, 0, off + .35, 6.1, 6.4); bar('bl_gold', p0, p1, a, b, 0, off + .22, 6.02, 6.1)
    for q in range(nb + 1):                                                  # 店与店之间的柱子
        if fr and q == 4: continue
        u = q * bw + (-.4 if fr and q == 3 else .4 if fr and q == 5 else 0) * 0; h = .55 if 0 < q < nb else .28
        bar('bl_stone', p0, p1, u - h, u + h, 0, off + .06, 0, 4.2); bar('bl_blue', p0, p1, u - h - .04, u + h + .04, 0, off + .12, 0, .6)
        if fr: bar('bl_gold', p0, p1, u - h - .03, u + h + .03, 0, off + .1, .6, .68); bar('bl_gold', p0, p1, u - h - .03, u + h + .03, 0, off + .1, 3.7, 3.78)
    n = max(1, round(Ln / 2.3))                                               # 三楼一圈长窗、海浪花带
    face('bl_glass', [(*at(p0, p1, 0, .3), 12.6), (*at(p0, p1, Ln, .3), 12.6), (*at(p0, p1, Ln, .3), 17), (*at(p0, p1, 0, .3), 17)], [(0, 0), (n, 0), (n, 1), (0, 1)])
    m0 = sum(edge(PO[j], PO[(j + 1) % len(PO)])[0] for j in range(i)) / 12.0
    face('bl_wave', [(*at(p0, p1, 0, .16), 18.5), (*at(p0, p1, Ln, .16), 18.5), (*at(p0, p1, Ln, .16), 22.5), (*at(p0, p1, 0, .16), 22.5)], [(m0, 0), (m0 + Ln / 12, 0), (m0 + Ln / 12, 1), (m0, 1)])
    bar('bl_cream', p0, p1, -.06, Ln + .06, 0, .6, 12.3, 12.6); bar('bl_cream', p0, p1, -.06, Ln + .06, 0, .6, 17, 17.3); bar('bl_gold', p0, p1, -.03, Ln + .03, 0, .5, 17.3, 17.42)
    bar('bl_gold', p0, p1, -.03, Ln + .03, 0, .35, 11.72, 11.86); bar('bl_blue', p0, p1, -.05, Ln + .05, 0, .5, 23.2, 24.6); bar('bl_gold', p0, p1, -.05, Ln + .05, 0, .6, 24.6, 24.8)
# ---- 湖蓝海浪竖板（原来的红板）、塔楼 ----
for i, x in enumerate((-26, 26)):
    qbox('bl_scale', x, -W / 2 - .3, 6.4, 6, 2.2, H - 6.4 + 3)
    for s in (-1, 1): qbox('bl_gold', x + s * 3.05, -W / 2 - 1.35, 6.4, .22, .3, H - 6.4 + 3.2)
    qbox('bl_gold', x, -W / 2 - .3, H + 3, 6.4, 2.5, .25)
for i, (x, y, h) in enumerate(((24, 12, 136), (-25, 4, 94))):
    box(f'tower{i}', 26, 26, h, x=x, y=y, z=0, side='bl_tower', top='bl_roof', bevel=0); ring_parapet(f't{i}', 26, 26, h, h=4, t=1.2, x=x, y=y, m='bl_cream')
    for sx in (-1, 1):
        for sy in (-1, 1): qbox('bl_cream', x + sx * 13, y + sy * 13, H, 1.5, 1.5, h + 4 - H)
    for z in range(H + 16, h, 20): ledges_poly('bl_cream', rect(26, 26, x, y), [z], d=.5, h=.6)
    ledges_poly('bl_gold', rect(26, 26, x, y), [h - .4], d=.7, h=.5)
sign('宝龙', (24 - 13, 12 - 13.5), (24 + 13, 12 - 13.5), 13, 128, 5, mt='bl_lit', mp='bl_deep', pad=1)
for i in range(3): dome(f'sky{i}', -35 + i * 20, -26, H, 6, 4, 1.6, 'bl_glass')
for x, y in ((-45, 25), (0, 30), (42, -12)): hvac(x, y, H, 6, 4)
# ---- 南门：两根海浪柱、门头、雨棚、六扇玻璃门 ----
F0, F1 = (-30, -W / 2), (30, -W / 2); C0 = 30; Y = -W / 2
for s in (-1, 1):
    qbox('bl_scale', s * 7.2, Y - 1.9, .7, 2, 3.8, 11.1); qbox('bl_deep', s * 7.2, Y - 1.95, 0, 2.3, 4.1, .7); qbox('bl_gold', s * 7.2, Y - 1.95, .7, 2.2, 4.0, .12); qbox('bl_gold', s * 7.2, Y - 1.9, 11.8, 2.3, 4.1, .3)
    for q in (-1, 1): qbox('bl_gold', s * 7.2 + q * 1.0, Y - 3.8, .8, .14, .16, 11)
qbox('bl_deep', 0, Y - 1.75, 7, 12.4, 3.5, 4.9); qbox('bl_gold', 0, Y - 3.5, 7.75, 11.8, .16, 3.7); qbox('bl_blue', 0, Y - 3.55, 7.92, 11.46, .18, 3.36); qbox('bl_gold', 0, Y - 1.75, 11.9, 12.6, 3.7, .2)
sign('宝龙一城', F0, F1, C0, 8.75, 2.0, mt='bl_lit', off=3.78)
qbox('bl_blue', 0, Y - 3.6, 6.5, 16.6, 3.8, .3); qbox('bl_gold', 0, Y - 3.6, 6.8, 16.8, 4.0, .08); qbox('bl_gold', 0, Y - 3.6, 6.42, 16.7, 3.9, .08); qbox('bl_cream', 0, Y - 3.6, 6.36, 15.8, 3.1, .08)   # 雨棚
for x in (-5.4, -2.7, 0, 2.7, 5.4): qcyl('bl_lit', x, Y - 4.0, 6.28, .32, .1, 10)
for k in range(6): quad('bl_door', F0, F1, C0 + (k - 3) * 2.03, C0 + (k - 2) * 2.03 - .02, .02, 4.5, 1.7)
for k in range(6): quad('bl_glass', F0, F1, C0 + (k - 3) * 2.03, C0 + (k - 2) * 2.03, 4.5, 6.5, 1.7, (0, .2, 1, 1))
bar('bl_gold', F0, F1, C0 - 6.2, C0 + 6.2, 1.5, 1.95, 4.42, 4.58)
# ---- 门前铺装（贴楼到消防车道边）：奶油砖、湖蓝压边；后沿也留一条，外框和原来一样大，摆位不变 ----
YF, YB = -49.085, 42.80   # 北面雨棚伸到 42.8；中心保持 -3.1425（和原来一样，摆位不变）
face('bl_floor', [(-42, YF, .16), (42, YF, .16), (42, Y + 2, .16), (-42, Y + 2, .16)], [(-7, 0), (7, 0), (7, (Y + 2 - YF) / 6), (-7, (Y + 2 - YF) / 6)]); qbox('bl_cream', 0, YF + .1, 0, 84, .2, .15)
qbox('bl_cream', 0, YB - .3, 0, 60, .6, .05)
flush(); eflush(); do_export('lm_powerlong.glb')
# ---- 碰撞：按楼身轮廓（原来没有，按整个外框挡，人走不到店面跟前） ----
cy = (YF + YB) / 2; R = lambda x0, x1, y0, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
COLL = [round_rect(L + 1, W + 1, 26.5, n=3), R(-30.4, 30.4, Y - 1.75, Y + 2), R(-8.35, -6.05, Y - 4, Y), R(6.05, 8.35, Y - 4, Y)] + GATES
f = ROOT + 'v2/data/tripo_landmarks.json'; s = open(f, encoding='utf-8').read(); js = json.dumps([[[round(x, 2), round(-(y - cy), 2)] for x, y in p] for p in COLL])
s0 = s; a = s.index('"powerlong"'); b = s.index('"来源"', a); seg = s[a:b]; seg = re.sub(r'"coll": \[\s*\[\s*\[.*?\]\s*\]\s*\],\s*', '', seg, flags=re.S); s = s[:a] + seg + '"coll": ' + js + ',\n   ' + s[b:]; json.loads(s)
if json.loads(s) != json.loads(s0): open(f, 'w', encoding='utf-8', newline='\n').write(s)      # 没变就不写（文件可能正被别的程序读着）

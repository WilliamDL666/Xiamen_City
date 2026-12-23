# 宝龙一城外壳（原件 raw/mall_build/b_powerlong.py，raw/ 不进 git；地编 12-23 第四轮拷到这里改、以后改这份）
# 第四轮（总策划：南门是一整块红板，没有门）：照万达西门的做法，红色门套只留两边立框和顶框，中间玻璃幕墙 + 四樘玻璃门（夜里 mall_night.js 让 glass_shop 透暖光）
# 用法：blender -b -P tools/v2/mall_powerlong_shell.py → raw/mall_build/lm_powerlong.glb，拷到 assets/tripo/ 后跑 tripo_import.py -- --only powerlong --force
exec(open('F:/ZUOPINJI/XiamenToyCity/raw/mall_build/mk.py', encoding='utf-8').read())
reset()
T_stone('stone_pl', base='#e6d2b0', joint='#ccb690', pw=2.4, ph=1.2)
T_glass('glass_pl', base='#4f6782', frame='#c4ccd5', cw=1.5, fh=4.0, spandrel=.7)
T_glass('glass_shop', base='#4a5f73', frame='#e0d1b5', cw=3, fh=5.5, spandrel=0)
T_glass('glass_light', base='#8fb3c9', frame='#eef2f5', cw=2, fh=2, spandrel=0)
T_flat('red', '#b8332b'); T_flat('roof', '#b2ada5'); T_flat('equip', '#8f8f8d'); T_flat('frame', '#d9d6d0')
L, W, H = 112, 82, 24
prism('podium', round_rect(L, W, 26), 0, H, side='stone_pl', top='roof', bevel=.5)
prism('shop', round_rect(L + .8, W + .8, 26.4), 0, 6, side='glass_shop', top='roof', bevel=0)
prism('band', round_rect(L + .6, W + .6, 26.3), 13, 17, side='glass_shop', top='roof', bevel=0)
for i, (x, y) in enumerate(((-L/2 + 14, -W/2 + 1), (L/2 - 30, -W/2 + 1), (L/2 - 1, 6))):
    box(f'red{i}', 6 if i < 2 else 2.5, 2.5 if i < 2 else 10, H + 3, x=x, y=y, z=0, side='red', top='red', bevel=.15)
for i, (x, y, h) in enumerate(((24, 12, 136), (-25, 4, 94))):
    box(f'tower{i}', 26, 26, h, x=x, y=y, z=0, side='glass_pl', top='roof', bevel=.4)
    ring_parapet(f't{i}', 26, 26, h, h=4, t=1.2, x=x, y=y, m='frame')
    for k in (-1, 1): box(f'fin{i}{k}', 1.4, 1.4, h + 4, x=x + k * 13, y=y - 13, z=0, side='frame', top='frame', bevel=0)
for i in range(3): dome(f'sky{i}', -35 + i * 20, -22, H, 6, 4, 1.6, 'glass_light')
ring_parapet('pd', L - 50, W - 10, H, m='stone_pl')
# ---- 细节（12-08 第二轮）----
exec(open(OUT + 'detail.py', encoding='utf-8').read()); kit_mats()
for i, (x, y, h) in enumerate(((24, 12, 136), (-25, 4, 94))):
    tw = rect(26, 26, x, y)
    fins_poly('metal', tw, 6, h, 1.6, .4, .2)
    for z in range(10, h, 4): ledges_poly('frame', tw, [z], d=.2, h=.15)
sign('宝龙一城', (-30, -W/2 - 2.6), (10, -W/2 - 2.6), 20, 10.8, 2.6, mt='sign_w', mp='red', pad=.6)
sign('宝龙', (24 - 13, 12 - 13.5), (24 + 13, 12 - 13.5), 13, 130, 4, mt='sign_w')
ledges_poly('stone_pl', round_rect(L + 1.2, W + 1.2, 26.6)[::1], [6.2], d=.5, h=.4)
for sd, y0 in ((1, -W/2), (-1, W/2)):
    pa, pb = ((-L/2 + 26, y0), (L/2 - 26, y0)) if sd == 1 else ((L/2 - 26, y0), (-L/2 + 26, y0))
    shop_signs(pa, pb, 6.6, SHOPC, w=6, skip=(lambda u: 5 < u < 30) if sd == 1 else None, off=.8)
shop_signs((L/2, -W/2 + 26), (L/2, W/2 - 26), 6.6, SHOPC[2:] + SHOPC[:2], w=6, off=.8)
shop_signs((-L/2, W/2 - 26), (-L/2, -W/2 + 26), 6.6, SHOPC[4:] + SHOPC[:4], w=6, off=.8)
# 第四轮（总策划：店招是空白色板）：每块灯箱写上店名（任务书 docs/任务书_1223_新增四座商场.md 宝龙一城那几家，只用中文店名、自己的字体排，不画商标）。
#   位置照 detail.py 的 shop_signs 重算一遍（那个文件几座商场共用，不动它）；浅色板配深字，深色板配白字
NAMES = ['优衣库', '周大福', '六福珠宝', '莲香楼', '七欣天', '喜茶', '瑞幸咖啡', '吃茶三千', '鲜芋仙', '遇见小面', '煲仔皇', '陶乡涮涮锅', '精品超市', '宝龙艺术中心']
_ni = [0]
def flat_text(m, s_, cx, cy, cz, hgt, rot):
    # 只有正面的平字（detail.py 的 text 是挤出的立体字，四面都有，一块店招的字就上千三角形；灯箱上的字贴着板，侧面看不见）
    ft = bpy.data.fonts.load(FONT, check_existing=True)
    cu = bpy.data.curves.new('tx', 'FONT'); cu.font = ft; cu.body = s_; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = 0; cu.resolution_u = 1; cu.fill_mode = 'FRONT'
    ob = bpy.data.objects.new('tx', cu); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); me = ev.to_mesh()
    bm = bmesh.new(); bm.from_mesh(me); vs = list(bm.verts); ev.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)
    xs = [v.co.x for v in vs]; ys = [v.co.y for v in vs]
    sc = hgt / max(.01, max(ys) - min(ys)); bmesh.ops.translate(bm, vec=(-(max(xs) + min(xs)) / 2, -(max(ys) + min(ys)) / 2, 0), verts=vs)
    bmesh.ops.scale(bm, vec=(sc, sc, 1), verts=vs)
    bmesh.ops.rotate(bm, verts=vs, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))   # 字面朝 -y（和 text 一样）
    if rot: bmesh.ops.rotate(bm, verts=vs, cent=(0, 0, 0), matrix=Matrix.Rotation(rot, 3, 'Z'))
    bmesh.ops.translate(bm, vec=(cx, cy, cz), verts=vs)
    tm = bpy.data.meshes.new('tmp'); bm.to_mesh(tm); bm.free(); _bm(m).from_mesh(tm); bpy.data.meshes.remove(tm)
def shop_names(p0, p1, z, cols, w=6, gap=1.5, hgt=1.3, skip=None, off=.8):
    L_, t, n, a = edge(p0, p1); k = int(L_ / (w + gap))
    for i in range(k):
        u = (L_ - k * (w + gap)) / 2 + gap / 2 + i * (w + gap) + w / 2
        if skip and skip(u): continue
        nm = NAMES[_ni[0] % len(NAMES)]; _ni[0] += 1; c = cols[i % len(cols)]
        th = min(.78, (w - .9) / max(1, len(nm)) * 1.05)
        d = off + .35 / 2 + .03
        flat_text('sign_dark' if c in ('sp1', 'sp4', 'sp5') else 'sign_w', nm, p0[0] + t[0] * u + n[0] * d, p0[1] + t[1] * u + n[1] * d, z + hgt / 2, th, a)
for sd, y0 in ((1, -W/2), (-1, W/2)):
    pa, pb = ((-L/2 + 26, y0), (L/2 - 26, y0)) if sd == 1 else ((L/2 - 26, y0), (-L/2 + 26, y0))
    shop_names(pa, pb, 6.6, SHOPC, skip=(lambda u: 5 < u < 30) if sd == 1 else None)
shop_names((L/2, -W/2 + 26), (L/2, W/2 - 26), 6.6, SHOPC[2:] + SHOPC[:2])
shop_names((-L/2, W/2 - 26), (-L/2, -W/2 + 26), 6.6, SHOPC[4:] + SHOPC[:4])
trees_line((-L/2 + 26, -W/2), (L/2 - 26, -W/2), 6, 8, 1.0, skip=lambda u: 5 < u < 32)
for x in (-16, -4): qcyl('metal', x, -W/2 - 4, 0, .3, 9, 10)
canopy((-L/2, -W/2), (L/2, -W/2), 92, 5.8, 14, 4, glass='glass_light')
for x, y in ((-40, 25), (0, 30), (40, -20)): hvac(x, y, H, 6, 4)
# ---- 南门（正门，-y 面，x = -10）：门套外框占原来红板的位置（宽 16、凸出 3、高 9），外框尺寸不变，导出后的外框中心不挪 ----
EX, EY = -10, -W/2 - 1                                                     # 门套中心；外皮在 y = -W/2 - 2.5
for sd in (-1, 1): qbox('red', EX + sd * 7.2, EY, 0, 1.6, 3, 9)            # 两边红色立框
qbox('red', EX, EY, 7.4, 16, 3, 1.6)                                        # 顶框（门头，上面有「宝龙一城」招牌）
qbox('frame', EX, EY - 1.3, 4.6, 12.8, .4, .3)                              # 门头横梁
qbox('glass_light', EX, EY - 1.2, 4.9, 12.8, .3, 2.5)                       # 门以上的玻璃幕墙
qbox('glass_shop', EX, EY + .2, 0, 12.8, 2.4, 9)                            # 门厅里面（透进去看见的店面玻璃，夜里亮）
for k in range(4):                                                          # 四樘玻璃门 + 门框
    x = EX + (k - 1.5) * 3.2; qbox('glass_shop', x, EY - 1.3, 0, 2.9, .2, 4.6)
    qbox('metal', x - 1.55, EY - 1.35, 0, .14, .3, 4.6)
qbox('metal', EX + 4.85, EY - 1.35, 0, .14, .3, 4.6)
qbox('dark', EX, EY - 1.5, 0, 12.8, .4, .06)                                # 门槛
flush()
do_export('lm_powerlong.glb')

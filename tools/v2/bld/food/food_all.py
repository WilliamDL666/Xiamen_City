# 厦门特色美食 26 样（生图建模 2026-12-03）：每样连容器，照实景常见装法；玩具风（圆润、哑光），颜色照真实食物
# 用法（项目根目录）：
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b -P tools/v2/bld/food/food_all.py              全部重做
#   ... -- only scm,hst        只做这几样
#   ... -- noicon              不渲染图标
#   ... -- lineup              不建模，把 assets/bld/food/*.glb 排成一排渲染全家福（docs/img/生图建模_美食_全家福_raw.png）
# 输出：assets/bld/food/<id>.glb（单位米、原点底面中心、正面 +Z）、assets/ui/food/<id>.png（256×256 透明底图标）
# 实景依据见 docs/生图建模.md「厦门美食」一节；id 和 v2/game.js 的 FOOD / GIFT / SNACK 一致
import os, sys, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import food_lib as F
from food_lib import M, lathe, torus, blob, rbox, sprinkle, bowl, plastic_bowl, plate, saucer, paper_tray, claypot, spoon, chopsticks, liquid, cyl, sph, box, bar, TAU
import lib

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []

# ---------------- 常用食材颜色（sRGB）----------------
def C():
    return dict(
        scallion=M('scallion', '#5aa844', .7), shallot=M('shallot', '#b0702e', .8), chili=M('chili_sauce', '#c8452c', .35),
        soy=M('soy', '#3a2416', .3), peanut_sauce=M('peanut_sauce', '#b07a3e', .5), wasabi=M('wasabi', '#9cbf4a', .6),
        intestine=M('intestine', '#d8a274', .55), squid=M('squid', '#f2e2d6', .45), shrimp=M('shrimp', '#ea7a4c', .5), shrimp2=M('shrimp_w', '#f6e8dc', .5),
        duckblood=M('duckblood', '#5e2622', .5), youtiao=M('youtiao', '#d7973e', .7), congee=M('congee', '#f1ead8', .4),
    )


# =========================== game.js 现有的 ===========================
def scm():   # 沙茶面：白瓷蓝边大碗，红褐色沙茶汤，黄碱面，大肠、鱿鱼、鸭血、虾，葱花；筷子搭碗边
    c = C(); z = bowl(.09, .075, .044, rim=M('blue_rim', '#3a64a8', .45))
    liquid(.083, .064, M('shacha', '#b5532a', .35))
    nd = M('noodle', '#e7c565', .55); blob(0, 0, .058, .05, nd, sz=.22, seg=12)   # 面堆
    for i, (a, r) in enumerate([(0, .03), (2.1, .035), (4.2, .028), (1.0, .045), (3.3, .05)]):
        torus(math.cos(a) * r * .6, math.sin(a) * r * .6, .064, .018 + i * .002, .004, nd, seg=10, segr=4, rz=a, tilt=.35, sz=.6)
    for a in (0.4, 1.9, 3.6): torus(math.cos(a) * .045, math.sin(a) * .045, .066, .011, .0055, c['intestine'], seg=12, segr=6, tilt=1.2, rz=a)
    for a in (1.2, 2.8, 5.0): torus(math.cos(a) * .04, math.sin(a) * .04, .066, .01, .004, c['squid'], seg=10, segr=5, arc=4.2, rz=a, tilt=1.4)
    for a in (2.4, 5.6): rbox(math.cos(a) * .05, math.sin(a) * .05, .06, .022, .016, .012, c['duckblood'], rz=a)
    torus(-.02, -.035, .066, .012, .0045, c['shrimp'], seg=10, segr=6, arc=3.6, rz=.5)
    sprinkle(16, .06, .066, c['scallion'], .005)
    chopsticks(.03, .0, .079, rz=.5)


def hst():   # 花生汤（黄则和）：小白瓷碗，奶白汤，一碗花生半粒，瓷勺
    bowl(.06, .05, .03); liquid(.056, .044, M('peanut_soup', '#efe2c4', .35))
    pn = M('peanut', '#ead2a0', .5)
    import random; r = random.Random(3)
    for k in range(22):
        a = r.random() * TAU; d = math.sqrt(r.random()) * .045
        blob(math.cos(a) * d, math.sin(a) * d, .045, .0065, pn, sx=1.2, sy=.85, sz=.55, rz=r.random() * 3, seg=8)
    spoon(-.01, -.012, .044, rz=-.6)


def tsd():   # 土笋冻：白盘上四个圆台形的冻（半透明灰白、里面看得到深色土笋），一碟甜辣酱 + 芥末
    c = C(); plate(.085)
    jel, worm = M('jelly', '#c8c3b2', .25), M('sipuncula', '#6a5a46', .5)
    for i, (x, y) in enumerate([(-.03, .02), (.025, .028), (-.02, -.03), (.03, -.022)]):
        lathe([(0, .006), (.021, .006), (.018, .028), (0, .029)], jel, 20, x, y)
        for k in range(3): torus(x + (k - 1) * .006, y, .029, .006, .0018, worm, seg=8, segr=4, arc=3, rz=k + i, tilt=1.5)
    saucer(.0, .0, c['chili'], r=.022)
    blob(.06, .05, .012, .006, c['wasabi'], sz=.6, seg=8)


def hlj():   # 海蛎煎：椭圆白盘，金黄的蛋饼（地瓜粉煎得半透明），灰白海蛎、蛋黄块、葱花，边上一摊甜辣酱
    c = C(); plate(.11, sx=1.25)
    pan = M('omelette', '#d69a46', .6)
    lathe([(0, .006), (.075, .006), (.08, .011), (.07, .017), (0, .019)], pan, 28, sx=1.2)
    egg, oy = M('egg', '#f1c84c', .5), M('oyster', '#a9a194', .45)
    import random; r = random.Random(5)
    for k in range(9):
        a = r.random() * TAU; d = math.sqrt(r.random()) * .06
        blob(math.cos(a) * d * 1.2, math.sin(a) * d, .018, .011, egg, sx=1.3, sz=.35, rz=a, seg=8)
    for k in range(11):
        a = r.random() * TAU; d = math.sqrt(r.random()) * .06
        blob(math.cos(a) * d * 1.2, math.sin(a) * d, .019, .008, oy, sx=1.5, sz=.5, rz=a, seg=8)
    sprinkle(22, .06, .019, c['scallion'], .005)
    blob(.105, -.03, .008, .016, c['chili'], sx=1.3, sz=.35, seg=12)


def ywt():   # 鱼丸汤：白瓷碗，清汤，五颗白鲨鱼丸，芹菜粒、炸葱酥
    c = C(); bowl(.07, .058, .035); liquid(.065, .05, M('clear_soup', '#e6dcc0', .2))
    fb = M('fishball', '#f6f3ea', .45)
    for a in range(5): blob(math.cos(a * 1.26) * .028, math.sin(a * 1.26) * .028, .052, .016, fb, seg=12)
    sprinkle(16, .055, .05, M('celery', '#7cbc52', .6), .005); sprinkle(10, .05, .05, c['shallot'], .004, seed=9)


def rz():    # 烧肉粽：盘上铺开的粽叶，酱色糯米粽（四角粽），棉线，一碟甜辣酱 + 花生酱
    c = C(); plate(.1)
    leaf = M('zong_leaf', '#6f8a3c', .6)
    for a in (-.5, .5, 1.6): rbox(math.cos(a) * .02, math.sin(a) * .02, .006, .16, .045, .002, leaf, rz=a)
    rice = M('zong_rice', '#8c5a32', .7)
    bm = F.bm_of(rice); import bmesh
    from mathutils import Matrix
    bmesh.ops.create_cone(bm, cap_ends=True, segments=3, radius1=.052, radius2=0, depth=.065, matrix=Matrix.Translation((0, 0, .04)) @ Matrix.Rotation(.3, 4, 'Z'))
    torus(0, 0, .022, .03, .0015, M('string', '#d9c79c', .8), seg=16, segr=4, tilt=.2)
    saucer(.07, -.05, c['chili'], r=.02); saucer(-.07, -.05, c['peanut_sauce'], r=.02)


def xb():    # 馅饼（手信）：红色纸盒打开，六个圆饼（金黄起酥面、深色焦点）
    red, gold = M('box_red', '#b8342a', .6), M('box_gold', '#e0b85a', .5)
    rbox(0, 0, 0, .2, .14, .004, red)
    for s in (-1, 1): rbox(0, s * .068, 0, .2, .004, .03, red); rbox(s * .098, 0, 0, .004, .14, .03, red)
    rbox(0, .07, .03, .2, .004, .008, gold)
    bp, top = M('pastry_side', '#c88a3e', .7), M('pastry_top', '#e8b866', .6)
    for i in range(6):
        x, y = -.064 + (i % 3) * .064, -.03 + (i // 3) * .06
        cyl(x, y, .004, .027, .012, bp, seg=20); cyl(x, y, .016, .025, .003, top, seg=20); blob(x + .006, y - .004, .019, .004, bp, sz=.3, seg=6)


def yp():    # 鱼皮花生：站立的红色包装袋 + 小碟里倒出来一堆（裹粉的花生，棕黄）
    red, yel = M('bag_red', '#c8352b', .55), M('bag_yel', '#f0c040', .55)
    rbox(-.03, 0, 0, .08, .03, .12, red); rbox(-.03, -.0155, .05, .07, .002, .03, yel)
    lathe([(0, .001), (.035, .001), (.045, .012), (.04, .012), (0, .004)], M('porcelain', '#f6f4ee', .45), 24, .05, -.02)
    pn = M('coated_peanut', '#b97b3f', .8)
    import random; r = random.Random(8)
    for k in range(16):
        a = r.random() * TAU; d = math.sqrt(r.random()) * .028
        blob(.05 + math.cos(a) * d, -.02 + math.sin(a) * d, .009 + (1 - d / .03) * .01, .007, pn, sx=1.3, sz=.8, rz=a, seg=8)


def tea():   # 铁观音：绿色茶叶罐（金盖）+ 一只小茶杯（黄绿茶汤）
    g, gold = M('tin_green', '#3f6e3a', .5), M('tin_gold', '#d8b25a', .4)
    cyl(-.025, 0, 0, .035, .1, g, seg=28); cyl(-.025, 0, .1, .036, .02, gold, seg=28); cyl(-.025, 0, .03, .0355, .025, M('tin_label', '#e9dfc4', .6), seg=28)
    lathe([(0, .001), (.016, .001), (.025, .035), (.027, .036), (.023, .036), (.014, .005), (0, .005)], M('porcelain', '#f6f4ee', .45), 24, .05, -.02)
    cyl(.05, -.02, .026, .022, .003, M('tea_liquor', '#c9b456', .2), seg=20)


def water(): # 矿泉水：塑料瓶（浅蓝白），蓝瓶盖，蓝色标签
    b = M('bottle', '#d9edf6', .2)
    lathe([(0, 0), (.028, 0), (.031, .01), (.031, .14), (.026, .17), (.013, .195), (.012, .205), (0, .205)], b, 24)
    cyl(0, 0, .2, .0135, .016, M('cap_blue', '#2f6fc0', .5), seg=18); cyl(0, 0, .06, .0315, .05, M('label_blue', '#3fa8e0', .5), seg=24)


def tea2():  # 珍珠奶茶：透明杯（奶茶色、底下一层黑珍珠），封口膜、粗吸管
    lathe([(0, 0), (.034, 0), (.034, .035), (0, .035)], M('pearl', '#2e1c14', .4), 26)
    lathe([(.0345, .035), (.042, .14), (.044, .142), (0, .142)], M('milktea', '#c9a27a', .45), 26)
    lathe([(0, 0), (.034, 0)], M('milktea', '#c9a27a', .45), 26)
    cyl(0, 0, .142, .044, .003, M('seal', '#f4efe4', .4), seg=26)
    cyl(.008, .005, .1, .006, .09, M('straw', '#e66a5a', .5), seg=10)


def ice():   # 绿豆冰棍：淡绿色冰棍躺在包装纸上，木棍
    rbox(0, 0, 0, .13, .06, .001, M('wrapper', '#f2f0e6', .5))
    rbox(.012, 0, .001, .085, .045, .017, M('mungbean_ice', '#aacf98', .55))
    for k in range(10): blob(-.02 + (k % 5) * .016, -.012 + (k // 5) * .024, .018, .003, M('mungbean', '#7a9a52', .6), sz=.5, seg=6)
    rbox(-.05, 0, .006, .05, .011, .003, M('stick', '#e2c38a', .7))


def bun():   # 包子：小竹蒸笼上两个白肉包（顶上捏褶）
    cyl(0, 0, 0, .075, .03, M('steamer', '#d6b27a', .7), seg=30); cyl(0, 0, .03, .07, .002, M('steam_paper', '#efe6d2', .7), seg=30)
    w = M('bun', '#f6f0e2', .6)
    for x in (-.033, .033):
        blob(x, 0, .052, .032, w, sz=.7, seg=16)
        for k in range(8): torus(x, 0, .07, .007, .002, w, seg=6, segr=4, arc=2.2, rz=k * .8, tilt=1.2)


# =========================== 补齐的厦门小吃 ===========================
def mxh():   # 面线糊：白瓷碗，米灰色的糊，油条段、大肠、虾仁、醋肉，葱花、炸葱酥
    c = C(); bowl(.075, .062, .036); liquid(.07, .053, M('misua_paste', '#d8c7a2', .35))
    for k, a in enumerate((0.3, 1.5, 2.7)): cyl(math.cos(a) * .03, math.sin(a) * .03, .049, .011, .012, c['youtiao'], seg=12, axis='Y', rot=a)
    torus(-.035, .01, .055, .009, .0045, c['intestine'], seg=10, segr=5, tilt=1.3)
    torus(.01, -.04, .055, .009, .004, c['shrimp'], seg=10, segr=5, arc=3.6, rz=1.0)
    for k, a in enumerate((3.6, 4.6, 5.5)): blob(math.cos(a) * .035, math.sin(a) * .035, .055, .009, M('vinegar_pork', '#a8612e', .7), sx=1.3, sz=.6, rz=a, seg=8)
    sprinkle(20, .055, .053, c['scallion'], .005); sprinkle(18, .055, .053, c['shallot'], .004, seed=4)


def jmy():   # 姜母鸭：砂锅里油亮深褐的鸭块、姜片（淡黄）、葱段
    claypot(.095, .072)
    duck, ginger = M('duck_braised', '#5a2c16', .3), M('ginger', '#e6cf8a', .6)
    import random; r = random.Random(11)
    for k in range(10):
        a = r.random() * TAU; d = math.sqrt(r.random()) * .06
        blob(math.cos(a) * d, math.sin(a) * d, .062, .017, duck, sx=1.3, sz=.7, rz=a, seg=10)
    for k in range(8):
        a = r.random() * TAU; d = math.sqrt(r.random()) * .06
        cyl(math.cos(a) * d, math.sin(a) * d, .072, .011, .003, ginger, seg=10)
    for k in range(4): bar((math.cos(k) * .04, math.sin(k) * .04, .078), (math.cos(k) * .04 + .03, math.sin(k) * .04 + .01, .079), .005, .005, M('scallion', '#5aa844', .7))


def bb():    # 厦门薄饼：盘里两卷薄饼（白面皮），一卷切开见馅（包菜、胡萝卜、豆干、虾、浒苔、花生酥）
    plate(.1, sx=1.15)
    wrap = M('popiah_skin', '#f1e6c8', .6)
    for y in (-.03, .03):
        cyl(-.05, y, .022, .022, .1, wrap, seg=18, axis='X')
    for y in (-.03, .03):   # 两卷的切口朝镜头那头（-X）露馅：包菜丝绿底，胡萝卜、豆干、虾仁、浒苔、花生酥
        cyl(-.053, y, .022, .0205, .0035, M('popiah_fill', '#9cb85a', .7), seg=18, axis='X')
        import random; r = random.Random(2 + int(y * 100))
        for k in range(9):
            a = r.random() * TAU; d = r.random() * .014
            blob(-.0535, y + math.cos(a) * d, .022 + math.sin(a) * d, .0045, M(['carrot', 'tofu_dry', 'shrimp', 'seaweed'][k % 4], ['#e8803a', '#8a5a34', '#ea7a4c', '#2f5a2a'][k % 4], .6), seg=6)
    sprinkle(14, .03, .044, M('peanut_powder', '#c9a46a', .9), .004, x=-.02, seed=5)


def jch():   # 韭菜盒：牛皮纸托上两个油炸圆饼（金黄、鼓起）
    paper_tray(.14, .09)
    fr = M('fried_gold', '#d4923c', .65)
    for x in (-.033, .033):
        lathe([(0, .003), (.036, .003), (.04, .012), (.034, .022), (0, .026)], fr, 24, x, 0)
        blob(x + .01, .008, .022, .006, M('fried_dark', '#b5702a', .7), sz=.3, seg=6)


def yb():    # 芋包：盘里三个蒸好的芋头皮包子（灰紫、半月形捏边），一碟甜辣酱
    c = C(); plate(.095)
    taro = M('taro_skin', '#a99aa6', .45)
    for k, (x, y, a) in enumerate([(-.03, .02, .3), (.032, .02, -.4), (0, -.032, 1.6)]):   # 圆鼓鼓的半月包，顶上一道捏边
        blob(x, y, .022, .03, taro, sx=1.0, sy=.7, sz=.85, rz=a, seg=14)
        torus(x, y, .03, .026, .005, taro, seg=12, segr=5, arc=3.0, rz=a, tilt=1.5, sz=.7)
        blob(x, y, .046, .004, M('taro_dot', '#7d6a80', .5), sz=.5, seg=6)
    saucer(.06, -.055, c['chili'], r=.02)


def sgt():   # 四果汤：白塑料碗，冰沙、淡琥珀糖水，石花条、红果冻丁、绿果冻、黑紫的豆和仙草、白芋圆，塑料勺
    plastic_bowl(.065, .055); liquid(.06, .046, M('syrup', '#e3cf9a', .2))
    blob(0, 0, .05, .035, M('shaved_ice', '#f3f5f7', .6), sz=.45, seg=14)
    import random; r = random.Random(4)
    cols = [('red_jelly', '#d84a4a'), ('green_jelly', '#8fc06a'), ('grass_jelly', '#3a2a30'), ('taro_ball', '#efe6d8'), ('red_bean', '#6a2a2a'), ('shihua', '#dcc68c')]
    for k in range(20):
        a = r.random() * TAU; d = .02 + r.random() * .035; n, col = cols[k % len(cols)]
        rbox(math.cos(a) * d, math.sin(a) * d, .046 + (.004 if d < .035 else 0), .01, .01, .008, M(n, col, .35), rz=a)
    lathe([(0, 0), (.012, 0), (.012, .003), (0, .003)], M('plastic_w', '#f3f1ea', .5), 12, .02, -.01, .058)
    bar((.02, -.01, .06), (.06, -.04, .075), .006, .003, M('plastic_w', '#f3f1ea', .5))


def zwx():   # 炸五香：盘里一排斜切的五香卷（外皮金棕、里面粉棕肉馅），一碟甜辣酱
    c = C(); plate(.1, sx=1.2)
    skin, meat = M('fried_roll', '#b8742e', .6), M('roll_meat', '#c99a7a', .6)
    for k in range(5):
        x = -.06 + k * .028
        cyl(x, .01, .006, .02, .018, skin, seg=16, axis='X', rot=.25)
        cyl(x + .0095, .012, .006, .0175, .002, meat, seg=16, axis='X', rot=.25)
    saucer(.06, -.055, c['chili'], r=.02)


def mc():    # 叶氏麻糍：纸托里四个糯米团，滚满黑芝麻粉（深灰）+ 一层花生粉
    paper_tray(.12, .08)
    pw = M('sesame_powder', '#55504a', .9)
    for k, (x, y) in enumerate([(-.03, -.017), (.008, -.017), (-.012, .018), (.026, .018)]): blob(x, y, .02, .019, pw, sz=.82, seg=14)
    sprinkle(30, .05, .004, M('peanut_powder', '#c9a46a', .9), .005, seed=6)


def nzt():   # 牛轧糖：小碟里四块白色牛轧糖（看得到花生），两块包着糖纸
    plate(.075)
    w, nut = M('nougat', '#f4efe4', .55), M('nut', '#c89a5a', .6)
    for k, (x, y, a) in enumerate([(-.025, .015, .2), (.02, .02, -.3), (-.015, -.025, 1.7), (.028, -.02, 1.3)]):
        if k < 2:
            rbox(x, y, .006, .042, .018, .012, w, rz=a)
            for j in range(3): blob(x + (j - 1) * .011 * math.cos(a), y + (j - 1) * .011 * math.sin(a), .018, .004, nut, sz=.6, seg=6)
        else:
            rbox(x, y, .006, .044, .02, .014, M('candy_wrap', '#efe6d4', .5), rz=a)
            for s in (-1, 1): rbox(x + s * .026 * math.cos(a), y + s * .026 * math.sin(a), .008, .012, .016, .01, M('candy_wrap', '#efe6d4', .5), rz=a)


def fls():   # 凤梨酥：盘里三块金黄方块酥，一块切开见琥珀色凤梨馅
    plate(.085)
    cr, fl = M('pineapple_cake', '#e2a54c', .65), M('pineapple_fill', '#c27a22', .4)
    rbox(-.025, .022, .006, .045, .032, .016, cr, rz=.2); rbox(.03, .02, .006, .045, .032, .016, cr, rz=-.25)
    for s in (-1, 1):
        rbox(-.008 + s * .014, -.028, .006, .02, .032, .016, cr, rz=.1)
        rbox(-.008 + s * .0035, -.028, .0085, .004, .024, .011, fl, rz=.1)


def mjg():   # 满煎糕：牛皮纸上两块扇形的厚煎饼（大圆饼对折后切成扇块）：顶面金褐、切面淡黄蜂窝、中间夹一层花生糖
    paper_tray(.15, .1)
    top, cut, pea = M('mjg_top', '#c8883a', .65), M('mjg_crumb', '#ecd8a4', .7), M('mjg_peanut', '#9a6430', .7)
    for x, a0 in ((-.035, .55), (.03, -.35)):
        R, sp = .065, .62   # 半径、扇角
        arc = [(x + math.cos(a0 + sp * (i / 8 - .5)) * R - math.cos(a0) * R * .55, math.sin(a0 + sp * (i / 8 - .5)) * R - math.sin(a0) * R * .55) for i in range(9)]
        cx, cy = x - math.cos(a0) * R * .55, -math.sin(a0) * R * .55
        lib.prism(lib.ccw([(cx, cy)] + arc), .003, .03, top)
        for z0, z1, m in ((.0032, .015, cut), (.015, .019, pea), (.019, .0298, cut)):   # 两道切面（扇形的两条直边）
            for ex, ey in (arc[0], arc[-1]):
                L = math.hypot(ex - cx, ey - cy); nx, ny = -(ey - cy) / L, (ex - cx) / L
                s_ = 1 if (ex, ey) == arc[0] else -1
                rbox((cx + ex) / 2 - nx * s_ * .0012, (cy + ey) / 2 - ny * s_ * .0012, z0, L * .96, .001, z1 - z0, m, rz=math.atan2(ey - cy, ex - cx))


def hxz():   # 海鲜粥：白瓷碗，白粥，虾（橙红）、花蛤（灰棕半壳）、芹菜葱花
    c = C(); bowl(.075, .062, .036); liquid(.07, .052, c['congee'])
    for a in (0.5, 2.6, 4.6): torus(math.cos(a) * .03, math.sin(a) * .03, .055, .012, .005, c['shrimp'], seg=10, segr=6, arc=3.8, rz=a)
    for a in (1.5, 3.6, 5.6): blob(math.cos(a) * .04, math.sin(a) * .04, .052, .012, M('clam', '#a89480', .5), sx=1.2, sz=.5, rz=a, seg=10)
    sprinkle(20, .055, .052, c['scallion'], .005); sprinkle(10, .05, .052, M('celery', '#7cbc52', .6), .005, seed=12)


def yrz():   # 鸭肉粥：白瓷碗，淡褐色的粥，鸭肉片（带皮）、炸葱酥、葱花；碗边搭两段油条
    c = C(); bowl(.075, .062, .036); liquid(.07, .052, M('duck_congee', '#e4d2ac', .4))
    for a in (0.2, 1.4, 2.6, 3.8, 5.0): rbox(math.cos(a) * .03, math.sin(a) * .03, .049, .026, .014, .006, M('duck_slice', '#8a5030', .5), rz=a + 1)
    sprinkle(22, .055, .052, c['shallot'], .004); sprinkle(18, .055, .052, c['scallion'], .005, seed=3)
    for y in (-.01, .012): cyl(.06, y, .06, .009, .07, c['youtiao'], seg=10, axis='X', rot=.1)


FOODS = [('scm', '沙茶面', scm), ('hst', '花生汤', hst), ('tsd', '土笋冻', tsd), ('hlj', '海蛎煎', hlj), ('ywt', '鱼丸汤', ywt), ('rz', '烧肉粽', rz),
         ('xb', '馅饼', xb), ('yp', '鱼皮花生', yp), ('tea', '铁观音', tea), ('water', '矿泉水', water), ('tea2', '珍珠奶茶', tea2), ('ice', '绿豆冰棍', ice), ('bun', '包子', bun),
         ('mxh', '面线糊', mxh), ('jmy', '姜母鸭', jmy), ('bb', '厦门薄饼', bb), ('jch', '韭菜盒', jch), ('yb', '芋包', yb), ('sgt', '四果汤', sgt), ('zwx', '炸五香', zwx),
         ('mc', '叶氏麻糍', mc), ('nzt', '牛轧糖', nzt), ('fls', '凤梨酥', fls), ('mjg', '满煎糕', mjg), ('hxz', '海鲜粥', hxz), ('yrz', '鸭肉粥', yrz)]


def build_all():
    only = None
    if 'only' in ARGS: only = set(ARGS[ARGS.index('only') + 1].split(','))
    stats = {}
    for key, name, fn in FOODS:
        if only and key not in only: continue
        lib.reset(); fn()
        stats[key] = F.finish(key, icon='noicon' not in ARGS)
    print('FOOD_STATS', json.dumps(stats), flush=True)


def lineup():
    """全家福：13 个一排、分两排各渲染一张（每样占固定 0.26 米宽的格子），正面 3/4 俯视；名字由外面的 PIL 写上"""
    SLOT = .26
    for row in (0, 1):
        lib.reset(); xs = []
        items = FOODS[row * 13:(row + 1) * 13]
        for i, (key, name, fn) in enumerate(items):
            fp = os.path.join(F.OUT_GLB, key + '.glb')
            if not os.path.exists(fp): continue
            before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=fp)
            cx = (i - (len(items) - 1) / 2) * SLOT
            for o in bpy.data.objects:
                if o not in before and o.parent is None: o.location.x += cx
            xs.append((key, name, cx))
        W = SLOT * len(items)
        sc = F.setup_render((3380, 420))
        cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'; cd.ortho_scale = W; cd.clip_end = 50
        cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
        e = math.radians(30); cam.location = (0, -3 * math.cos(e), 3 * math.sin(e) + .09); cam.rotation_euler = (math.pi / 2 - e, 0, 0)
        out = os.path.join(lib.ROOT, 'docs', 'img', f'生图建模_美食_全家福_raw{row}.png'); sc.render.filepath = out
        bpy.ops.render.render(write_still=True)
        json.dump({'w': W, 'items': xs}, open(out.replace('.png', '.json'), 'w', encoding='utf-8'), ensure_ascii=False)
        print('LINEUP', out, flush=True)


if 'lineup' in ARGS: lineup()
else: build_all()

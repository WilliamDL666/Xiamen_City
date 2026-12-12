# 界面插画导出（UI设计 · 2026-12-03）：把用户生成的原图压缩成游戏用的尺寸，并生成 v2/ui_art.js（游戏据此知道哪些图有了）
#
# 用法（项目根目录）：python tools/v2/ui_art_export.py
#   原图：raw/ui_1203/{food_hd,npc,spot,stamp}/（raw/ 不进 git）；以后再来图，放进同名文件夹再跑一遍就行，已经导出的会覆盖
#   输出：
#     assets/ui/food_hd/<id>.webp     美食      512×512   webp q80（原图是浅米色底，不透明）
#     assets/ui/npc/<key>.webp        发布人头像 256×256   webp q85，保留透明
#     assets/ui/spot/<缩写>.jpg        景点卡    960×540   jpg q80（原图不是 16:9 的先居中裁成 16:9）
#     assets/ui/stamp/<缩写>.png       印章      256×256   png，保留透明（量化成 64 色，体积小）
#     v2/ui_art.js                    清单：FOOD_HD、NPC_ART、SPOT_ART（景点名 → 文件）、STAMP_ART（景点名 → 文件）
# 依据：缺图清单.md、美食生图提示词.md 里的文件名对照
import os, sys, json
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'raw', 'ui_1203')
OUT = os.path.join(ROOT, 'assets', 'ui')

# 缩写 → 导览里的景点名（缺图清单.md 第 2 节的文件名对照；印章用同一套缩写，另加地铁跨海）
SPOT_NAMES = {
    'rgy': '日光岩', 'szhy': '菽庄花园', 'hyy': '皓月园 · 郑成功塑像', 'ltl': '龙头路', 'gqmt': '钢琴码头', 'bgl': '八卦楼', 'xhlbt': '协和礼拜堂',
    'htgg': '海天堂构', 'hryt': '黄荣远堂', 'tzt': '鼓浪屿天主堂', 'rblsg': '前日本领事馆',
    'zsl': '中山路步行街', 'zhc': '中华城', 'ljd': '鹭江道', 'ljbg': '鹭江宾馆', 'hgdl': '厦门海关大楼', 'ldmt': '厦门轮渡码头', 'spw': '沙坡尾', 'zsgy': '中山公园',
    'sxc': '厦门大学 · 上弦场', 'xxm': '厦门大学 · 西校门', 'srl': '嘉庚楼群 · 颂恩楼', 'frh': '芙蓉湖', 'nptsi': '南普陀寺', 'ywdq': '演武大桥', 'hqbwy': '华侨博物院',
    'smhx': '世茂海峡大厦', 'dgx': '双子塔灯光秀观景点', 'bcst': '白城沙滩', 'hlspt': '胡里山炮台', 'zzw': '珍珠湾', 'zcy': '曾厝垵', 'hzzx': '会展中心', 'hxdjy': '海峡大剧院',
    'ydh': '筼筜湖', 'blzgy': '白鹭洲公园', 'ydsy': '筼筜书院', 'xmz': '厦门站', 'kbsj': '凯宾斯基大酒店', 'bxly': '佰翔澜悦酒店', 'ylzx': '东渡邮轮中心',
    'metro_jm': '地铁跨海 · 集美学村', 'ylzwy': '园林植物园', 'blzpq': '白鹭洲音乐喷泉', 'cruise_gly':'邮轮 · 环鼓浪屿'}   # 后两个：缺图清单第 12 节补的
# 一张图给好几个景点共用：地铁 1 号线 8 个站共用 spot_metro.png（缺图清单第 12 节）
SHARED = {'metro': ['镇海路站', '中山公园站', '将军祠站', '文灶站', '湖滨东路站', '莲坂站', '莲花路口站', '吕厝站']}

def fit_square(im, size):
    w, h = im.size; s = min(w, h); im = im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))
    return im.resize((size, size), Image.LANCZOS)

def fit_16x9(im, W=960, H=540):
    w, h = im.size; r = W / H
    if w / h > r: nw = int(h * r); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else: nh = int(w / r); im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
    return im.resize((W, H), Image.LANCZOS)

def files(sub, prefix):
    d = os.path.join(SRC, sub)
    if not os.path.isdir(d): return []
    return sorted((f[len(prefix):-4], os.path.join(d, f)) for f in os.listdir(d) if f.startswith(prefix) and f.lower().endswith('.png'))

def extra_sites(spot, stamp):
    for key,name in SPOT_NAMES.items():
        if os.path.isfile(os.path.join(OUT,'spot',key+'.jpg')):
            spot[name]=key
        if os.path.isfile(os.path.join(OUT,'stamp',key+'.png')):
            stamp[name]=key

def index_sites():
    # 只导出景点映射，保留本地没有原始图稿的其他资产。
    from pathlib import Path
    module=Path(ROOT,'v2','ui_art.js')
    lines=module.read_text(encoding='utf8').splitlines(keepends=True)
    tables={}
    for i,line in enumerate(lines):
        for key in ('SPOT_ART','STAMP_ART'):
            prefix='export const '+key+' = '
            if line.startswith(prefix):
                tables[key]=(i,json.loads(line[len(prefix):].split(';',1)[0]),prefix)
    extra_sites(tables['SPOT_ART'][1],tables['STAMP_ART'][1])
    for i,table,prefix in tables.values():
        lines[i]=prefix+json.dumps(table,ensure_ascii=False)+';'+lines[i].split(';',1)[1]
    module.write_bytes(''.join(lines).encode('utf8'))

def main():
    total, rows, warn = 0, [], []
    def save(im, path, **kw):
        nonlocal total
        os.makedirs(os.path.dirname(path), exist_ok=True); im.save(path, **kw); n = os.path.getsize(path); total += n
        rows.append((os.path.relpath(path, ROOT), n))
        if n > 150 * 1024: warn.append(f'{os.path.relpath(path, ROOT)} {n // 1024}KB 超过 150KB')
    food, npc, spot, stamp = [], [], {}, {}
    for k, p in files('food_hd', 'food_'):
        im = Image.open(p).convert('RGB'); save(fit_square(im, 512), os.path.join(OUT, 'food_hd', k + '.webp'), quality=80, method=4); food.append(k)
    for k, p in files('npc', 'npc_'):
        im = Image.open(p).convert('RGBA'); save(fit_square(im, 256), os.path.join(OUT, 'npc', k + '.webp'), quality=85, method=4); npc.append(k)   # method=6 配透明会报 encoding error（libwebp 1.6），用 4
    for k, p in files('spot', 'spot_'):
        im = fit_16x9(Image.open(p).convert('RGB')); dst = os.path.join(OUT, 'spot', k + '.jpg'); os.makedirs(os.path.dirname(dst), exist_ok=True)
        for q in (80, 75, 70, 65):   # 细节多的图（树多、屋顶多）80 会超过 150KB，逐档降一点
            im.save(dst, quality=q, optimize=True, progressive=True)
            if os.path.getsize(dst) <= 150 * 1024: break
        save(im, dst, quality=q, optimize=True, progressive=True)
        if k in SPOT_NAMES: spot[SPOT_NAMES[k]] = k
        elif k in SHARED: spot.update({n: k for n in SHARED[k]})
        else: warn.append(f'景点卡 spot_{k}.png 对不上导览里的景点（缺图清单里没有这个缩写）')
    for k, p in files('stamp', 'stamp_'):
        im = fit_square(Image.open(p).convert('RGBA'), 256).quantize(64, method=Image.FASTOCTREE)
        save(im, os.path.join(OUT, 'stamp', k + '.png'), optimize=True)
        if k in SPOT_NAMES: stamp[SPOT_NAMES[k]] = k
        else: warn.append(f'印章 stamp_{k}.png 对不上导览里的景点')
    # ---- 第二批（12-03 晚）：住处效果图、邮轮海报、KTV 封面、地铁广告、手机壁纸和页头、小店横幅、加载图、夜间开始界面 ----
    # 原图在 raw/ui_1203/<类别>/，照原名导出（只换扩展名）
    def raw(sub, ext=('.png', '.jpg')):
        d = os.path.join(SRC, sub)
        return sorted((os.path.splitext(f)[0], os.path.join(d, f)) for f in os.listdir(d) if f.lower().endswith(ext) and '旧版' not in f)   # 「xx_旧版带按钮.png」这类备份不导出 if os.path.isdir(d) else []
    def has_alpha(im): return im.mode == 'RGBA' and im.getchannel('A').getextrema()[0] < 250
    def jpg(im, dst, cap=150, qs=(82, 78, 74, 70, 65)):   # 逐档降画质，压到 cap KB 以内
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        for q in qs:
            im.save(dst, quality=q, optimize=True, progressive=True)
            if os.path.getsize(dst) <= cap * 1024: break
        save(im, dst, quality=q, optimize=True, progressive=True)
    def webp(im, dst, q=80): save(im, dst, quality=q, method=4)
    def rgb_or_rgba(p):
        im = Image.open(p).convert('RGBA'); return im if has_alpha(im) else im.convert('RGB')
    extra = {'home': [], 'cruise': [], 'song': [], 'metro': [], 'phone': [], 'shop': [], 'load': [], 'title_night': False}
    for k, p in raw('home'):
        jpg(Image.open(p).convert('RGB').resize((1280, 640), Image.LANCZOS), os.path.join(OUT, 'home', k + '.jpg')); extra['home'].append(k[5:] if k.startswith('home_') else k)
    for k, p in raw('cruise'):
        jpg(Image.open(p).convert('RGB').resize((768, 1152), Image.LANCZOS), os.path.join(OUT, 'cruise', k + '.jpg')); extra['cruise'].append(k)
    for k, p in raw('media'):
        webp(fit_square(rgb_or_rgba(p), 384), os.path.join(OUT, 'media', k + '.webp')); extra['song'].append(k[5:] if k.startswith('song_') else k)
    for k, p in raw('metro'):
        jpg(Image.open(p).convert('RGB').resize((1024, 368), Image.LANCZOS), os.path.join(OUT, 'metro', k + '.jpg'), cap=120); extra['metro'].append(k)
    for k, p in raw('phone'):
        webp(rgb_or_rgba(p).resize((720, 1560) if k.startswith('wall') else (960, 360), Image.LANCZOS), os.path.join(OUT, 'phone', k + '.webp'), q=78); extra['phone'].append(k)
    # 用户给的 wall_night.png 里画进了 logo 和「开始游戏 / 继续 / 设置」按钮，当不了壁纸：先从夜间开始界面竖着裁一块（双子塔、轮渡、海）
    # 画师重出无按钮版后，把下面这个开关改成 False 就照原图导出
    WALL_NIGHT_FROM_TITLE = False   # 12-03 晚：外包任务书 17 重出了无按钮的 wall_night.png，照原图导出
    tn = os.path.join(SRC, 'img', 'bg_title_night.jpg')
    if WALL_NIGHT_FROM_TITLE and os.path.exists(tn):
        im = Image.open(tn).convert('RGB'); W0, H0 = im.size; cw = round(H0 * 720 / 1560); x0 = round(W0 * 800 / 1920)
        webp(im.crop((x0, 0, x0 + cw, H0)).resize((720, 1560), Image.LANCZOS), os.path.join(OUT, 'phone', 'wall_night.webp'), q=78)
        if 'wall_night' not in extra['phone']: extra['phone'].append('wall_night')
    # ---- 第三批（外包任务书 17）：打工岗位横幅、App 图标、明信片 ----
    extra['job'] = []
    for k, p in raw('job', ('.png',)):
        if k == 'app_job':   # 打工 App 图标 → icons/work.png（和别的 App 图标一样 128 像素 PNG）
            save(fit_square(Image.open(p).convert('RGBA'), 128), os.path.join(OUT, 'icons', 'work.png'), optimize=True); extra['job'].append(k)
        else: webp(rgb_or_rgba(p).resize((960, 360), Image.LANCZOS), os.path.join(OUT, 'job', k + '.webp')); extra['job'].append(k)
    cp = os.path.join(SRC, 'food_hd', 'card.png')   # 背包里的「明信片」（文件名没带 food_ 前缀）
    if os.path.exists(cp): save(fit_square(Image.open(cp).convert('RGB'), 512), os.path.join(OUT, 'food_hd', 'card.webp'), quality=80, method=4); food.append('card')
    # ---- 第四批（外包任务书 18）：四个小游戏的物件和台面底图 → assets/ui/minigame/<游戏>/<名>.webp ----
    # 物件：先裁掉四周的透明边（留 4 像素），长边缩到 256，保留透明；底图 bg_*：缩到 1600 宽（竖图 1600 高）
    extra['minigame'] = {}
    # 第五批（外包任务书 25、30，12-04）：customers / ui / fx / boss / deco / upgrade / home 七个新目录，四个小游戏目录也加了新图
    # 规则：头像（customers、boss）256 正方形不裁；底图（bg_*、deco_*、rush_bg、*_shop_bg、shop_star_bg）按原比例、长边超过 1600 才缩，带透明的保留透明；
    #       烤串整张 256 正方形不裁（生熟原地换图）；其余物件裁透明边、长边缩到 256（原图不到 256 的不放大）。
    #       「成组」的图（生 / 烫好 / 烫老、空碗和各种满碗、杯子、蒸汽帧……）用同一个裁剪框（全组内容范围的并集），换图时取景一致。
    import re
    def is_bg(k): return k.startswith(('bg_', 'deco_')) or k in ('rush_bg', 'upgrade_shop_bg', 'shop_star_bg')
    def group_of(g, k):
        if g == 'cook':
            if k.startswith('bowl_'): return 'bowl'
            return re.sub(r'_(ok|over)$', '', k)
        if g == 'tea':
            if k.startswith('cup_'): return 'cup'
            if k.startswith('leaves'): return 'leaves'
            if k in ('teapot', 'teapot_open'): return 'teapot'
            if re.match(r'pet_\d+$', k): return 'pet'
        if g == 'milktea' and k.startswith('done_'): return 'done'
        if g == 'fx': return re.sub(r'_\d+$', '', k)
        if g == 'ui' and k.startswith('star_'): return 'star'
        return k
    def abox(im):   # 内容范围（alpha > 8），四周留 4 像素
        bb = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox() or (0, 0) + im.size
        return (max(0, bb[0] - 4), max(0, bb[1] - 4), min(im.width, bb[2] + 4), min(im.height, bb[3] + 4))
    for g in ('milktea', 'cook', 'tea', 'shuffle', 'bbq', 'customers', 'ui', 'fx', 'boss', 'deco', 'upgrade', 'home'):
        lst = extra['minigame'][g] = []
        items = raw(os.path.join('minigame', g), ('.png',)); groups = {}
        for k, p in items:
            if not is_bg(k) and g not in ('bbq', 'customers', 'boss'):
                im = Image.open(p).convert('RGBA'); b = abox(im); gk = group_of(g, k); u = groups.get(gk)
                groups[gk] = b if not u else (min(u[0], b[0]), min(u[1], b[1]), max(u[2], b[2]), max(u[3], b[3]))
        for k, p in items:
            im = Image.open(p); dst = os.path.join(OUT, 'minigame', g, k + '.webp')
            if is_bg(k):
                im = rgb_or_rgba(p); w, h = im.size; sc = min(1, 1600 / max(w, h))
                webp(im.resize((round(w * sc), round(h * sc)), Image.LANCZOS) if sc < 1 else im, dst, q=76)
            elif g in ('bbq', 'customers', 'boss'):   # 烤串、头像：整张 256 正方形
                webp(fit_square(im.convert('RGBA'), 256), dst, q=82)
            else:
                im = im.convert('RGBA').crop(groups[group_of(g, k)]); sc = min(1, 256 / max(im.size))
                if sc < 1: im = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
                webp(im, dst, q=82)
            lst.append(k)
    for k, p in raw('shop'):
        webp(rgb_or_rgba(p).resize((1200, 200), Image.LANCZOS), os.path.join(OUT, 'shop', k + '.webp')); extra['shop'].append(k)
    for k, p in raw('img', ('.jpg', '.png')):
        im = Image.open(p).convert('RGB')
        if k.startswith('bg_load'): jpg(im.resize((1672, 610), Image.LANCZOS), os.path.join(OUT, 'img', k + '.jpg'), cap=230); extra['load'].append(k)
        elif k == 'bg_title_night': jpg(im.resize((1672, 941), Image.LANCZOS), os.path.join(OUT, 'img', k + '.jpg'), cap=260); extra['title_night'] = True
    # ---- 第六批（第三期第 2 批，12-05）：生活类 App 图标、网购商品图标、横幅、猫 → raw/ui_1203/life/<类>/ ----
    # app/app_<名>.png → icons/app_<名>.png（128 像素；原图是白底圆角方块，四角的白底抠成透明）
    # items/<商品 id>.png → life/items/<id>.webp（裁透明边、长边缩到 256）；banner/*.png → life/banner/*.webp（960×360）；cat/*.png → life/cat/*.webp（256）
    extra['life'] = {'app': [], 'items': [], 'banner': [], 'cat': []}
    from PIL import ImageDraw
    LD = os.path.join(SRC, 'life')
    def lfiles(sub):
        d = os.path.join(LD, sub)
        return sorted((f[:-4], os.path.join(d, f)) for f in os.listdir(d) if f.lower().endswith('.png')) if os.path.isdir(d) else []
    for k, p in lfiles('app'):
        im = Image.open(p).convert('RGBA')
        if im.getpixel((0, 0))[3] > 200 and min(im.getpixel((0, 0))[:3]) > 235:   # 白底：从四角灌水抠透明
            for xy in ((0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1)): ImageDraw.floodfill(im, xy, (255, 255, 255, 0), thresh=40)
        save(fit_square(im, 128), os.path.join(OUT, 'icons', k + '.png'), optimize=True); extra['life']['app'].append(k)
    for k, p in lfiles('items'):
        im = Image.open(p).convert('RGBA'); bb = im.split()[-1].getbbox()
        if bb: im = im.crop((max(0, bb[0] - 4), max(0, bb[1] - 4), min(im.width, bb[2] + 4), min(im.height, bb[3] + 4)))
        if max(im.size) > 256: im.thumbnail((256, 256), Image.LANCZOS)
        save(im, os.path.join(OUT, 'life', 'items', k + '.webp'), quality=85, method=4); extra['life']['items'].append(k)
    for k, p in lfiles('banner'):
        save(Image.open(p).convert('RGB').resize((960, 360), Image.LANCZOS), os.path.join(OUT, 'life', 'banner', k + '.webp'), quality=80, method=4); extra['life']['banner'].append(k)
    for k, p in lfiles('cat'):
        save(fit_square(Image.open(p).convert('RGBA'), 256), os.path.join(OUT, 'life', 'cat', k + '.webp'), quality=85, method=4); extra['life']['cat'].append(k)
    # 地编 12-13（总策划派活：GPT A 批图直接入库，raw 里没有原图）：assets 里已经有、但这次没从 raw 导出的头像和打工横幅也算进清单，免得重跑时丢掉
    for f in sorted(os.listdir(os.path.join(OUT, 'npc'))):
        if f.endswith('.webp') and f[:-5] not in npc: npc.append(f[:-5])
    for f in sorted(os.listdir(os.path.join(OUT, 'job'))):
        if f.endswith('.webp') and f[:-5] not in extra['job']: extra['job'].append(f[:-5])
    extra_sites(spot, stamp)
    js = ('// 自动生成，别手改：python tools/v2/ui_art_export.py（UI设计）。游戏据此知道哪些插画已经有了，没有的照旧用占位\n'
          f'export const FOOD_HD = new Set({json.dumps(food)});   // assets/ui/food_hd/<id>.webp\n'
          f'export const NPC_ART = new Set({json.dumps(npc)});   // assets/ui/npc/<key>.webp\n'
          f'export const SPOT_ART = {json.dumps(spot, ensure_ascii=False)};   // 景点名 → assets/ui/spot/<缩写>.jpg\n'
          f'export const STAMP_ART = {json.dumps(stamp, ensure_ascii=False)};   // 景点名 → assets/ui/stamp/<缩写>.png\n'
          f'export const HOME_ART = new Set({json.dumps(extra["home"])});   // 住处 id → assets/ui/home/home_<id>.jpg\n'
          f'export const CRUISE_ART = {json.dumps(extra["cruise"])};   // assets/ui/cruise/<名>.jpg 邮轮航线海报\n'
          f'export const SONG_ART = new Set({json.dumps(extra["song"])});   // 歌曲 id → assets/ui/media/song_<id>.webp\n'
          f'export const METRO_AD = {json.dumps(extra["metro"])};   // assets/ui/metro/<名>.jpg 地铁车厢广告\n'
          f'export const PHONE_ART = new Set({json.dumps(extra["phone"])});   // assets/ui/phone/<名>.webp 手机壁纸、App 页头\n'
          f'export const SHOP_ART = new Set({json.dumps(extra["shop"])});   // assets/ui/shop/<名>.webp 小店面板横幅\n'
          f'export const LOAD_BG = {json.dumps(["bg_load"] + extra["load"])};   // assets/ui/img/<名>.jpg 加载画面轮换\n'
          f'export const TITLE_NIGHT = {"true" if extra["title_night"] else "false"};   // assets/ui/img/bg_title_night.jpg\n'
          f'export const JOB_ART = new Set({json.dumps(extra["job"])});   // 打工：assets/ui/job/job_<id>.webp 岗位横幅；app_job → assets/ui/icons/work.png\n'
          f'export const MINIGAME = {json.dumps(extra["minigame"])};   // 小游戏插画：assets/ui/minigame/<游戏>/<名>.webp（外包任务书 18）\n'
          f'export const LIFE_ART = {json.dumps(extra["life"])};   // 生活类：app → assets/ui/icons/<名>.png；items → assets/ui/life/items/<商品 id>.webp；banner、cat → assets/ui/life/<类>/<名>.webp\n')
    open(os.path.join(ROOT, 'v2', 'ui_art.js'), 'w', encoding='utf-8').write(js)
    print(f'美食 {len(food)} · 头像 {len(npc)} · 景点卡 {len(spot)} · 印章 {len(stamp)} · ' + ' · '.join(f'{k} {len(v) if isinstance(v, list) else sum(map(len, v.values())) if isinstance(v, dict) else int(v)}' for k, v in extra.items()) + f' · 合计 {total / 1024 / 1024:.2f} MB')
    big = sorted(rows, key=lambda r: -r[1])[:5]; print('最大的 5 张：', ', '.join(f'{os.path.basename(p)} {n // 1024}KB' for p, n in big))
    miss = [n for k, n in SPOT_NAMES.items() if n not in spot and k != 'rgy'] + [f'{len(v)} 个地铁站（共用 spot_{k}.png）' for k, v in SHARED.items() if v[0] not in spot]
    if miss: print('还没有景点卡的：', '、'.join(miss))
    for w in warn: print('注意：', w)

if __name__ == '__main__':
    index_sites() if '--sites-only' in sys.argv else main()

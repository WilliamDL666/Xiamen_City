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
    'metro_jm': '地铁跨海 · 集美学村', 'ylzwy': '园林植物园', 'blzps': '白鹭洲音乐喷泉'}   # 后两个：缺图清单第 12 节补的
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
    js = ('// 自动生成，别手改：python tools/v2/ui_art_export.py（UI设计）。游戏据此知道哪些插画已经有了，没有的照旧用占位\n'
          f'export const FOOD_HD = new Set({json.dumps(food)});   // assets/ui/food_hd/<id>.webp\n'
          f'export const NPC_ART = new Set({json.dumps(npc)});   // assets/ui/npc/<key>.webp\n'
          f'export const SPOT_ART = {json.dumps(spot, ensure_ascii=False)};   // 景点名 → assets/ui/spot/<缩写>.jpg\n'
          f'export const STAMP_ART = {json.dumps(stamp, ensure_ascii=False)};   // 景点名 → assets/ui/stamp/<缩写>.png\n')
    open(os.path.join(ROOT, 'v2', 'ui_art.js'), 'w', encoding='utf-8').write(js)
    print(f'美食 {len(food)} · 头像 {len(npc)} · 景点卡 {len(spot)} · 印章 {len(stamp)} · 合计 {total / 1024 / 1024:.2f} MB')
    big = sorted(rows, key=lambda r: -r[1])[:5]; print('最大的 5 张：', ', '.join(f'{os.path.basename(p)} {n // 1024}KB' for p, n in big))
    miss = [n for k, n in SPOT_NAMES.items() if n not in spot and k != 'rgy'] + [f'{len(v)} 个地铁站（共用 spot_{k}.png）' for k, v in SHARED.items() if v[0] not in spot]
    if miss: print('还没有景点卡的：', '、'.join(miss))
    for w in warn: print('注意：', w)

if __name__ == '__main__':
    main()

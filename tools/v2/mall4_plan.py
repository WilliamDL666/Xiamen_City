# 新增四座商场：各层店铺平面图（生图建模 12-23）
# 用法：python tools/v2/mall4_plan.py paji   （先调 node tools/v2/mall4_plan.mjs 导出布局 JSON，再画）
# 输出：docs/img/商场/<名字>_平面图.png，五层排成一张；标店名、大店 / 能进的店 / 只做橱窗 / 业态名 用颜色分开，楼层自排的店在图下注明
import json, os, re, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
mid = sys.argv[1] if len(sys.argv) > 1 else 'paji'
tmp = os.path.join(tempfile.gettempdir(), f'mall4_{mid}.json')
subprocess.run(['node', os.path.join(ROOT, 'tools/v2/mall4_plan.mjs'), mid, tmp], check=True, cwd=ROOT)
J = json.load(open(tmp, encoding='utf8'))
FONT = 'C:/Windows/Fonts/msyh.ttc'
F = lambda s: ImageFont.truetype(FONT, s)

# 店名表里的「楼层自排」备注
names = open(os.path.join(ROOT, 'v2/mall_names.js'), encoding='utf8').read()
blk = names[names.index(f'{mid}:'):]; blk = blk[:blk.index('\n  },')]
notes = {}
for m in re.finditer(r"\n\s+(\w+):\s+\['([^']*)',\s*'[^']*',\s*'[^']*',\s*'([^']*)'\]", blk):
    notes[m.group(2)] = m.group(3)

S = 7.0                                    # 像素 / 米
xs = [p[0] for p in J['shell']] + ([p[0] for p in J['garden']['poly']] if J.get('garden') else [])
zs = [p[1] for p in J['shell']] + ([p[1] for p in J['garden']['poly']] if J.get('garden') else [])
X0, X1, Z0, Z1 = min(xs) - 4, max(xs) + 4, min(zs) - 4, max(zs) + 10
PW, PH = int((X1 - X0) * S), int((Z1 - Z0) * S) + 40
COLS = 2
n = len(J['levels'])
rows = (n + COLS - 1) // COLS
LEG = 330
W, H = PW * COLS + 40, PH * rows + 120 + LEG
img = Image.new('RGB', (W, H), '#f4f1ec'); d = ImageDraw.Draw(img)
d.text((24, 18), f"{J['name']} · 各层店铺平面（第一次交：楼层 / 中庭 / 扶梯直梯 / 铺位）", font=F(30), fill='#2a2826')
d.text((24, 60), '前弧正门朝下；比例约 1:1000（每格 10 米）；坐标是外壳本地', font=F(18), fill='#6a6560')

COL = {'big': '#d9b25f', 'enter': '#6fb7a8', 'win': '#a9c6e0', 'fill': '#e3ded6', 'svc': '#8f8a84'}
def panel(lv, ox, oy):
    P = lambda p: (ox + (p[0] - X0) * S, oy + 40 + (p[1] - Z0) * S)
    d.text((ox + 10, oy + 4), f"{lv['name']}（{lv['y']:+g} 米）", font=F(26), fill='#2a2826')
    # 10 米网格
    for gx in range(int(X0 // 10) * 10, int(X1) + 1, 10): d.line([P((gx, Z0)), P((gx, Z1))], fill='#e8e4de')
    for gz in range(int(Z0 // 10) * 10, int(Z1) + 1, 10): d.line([P((X0, gz)), P((X1, gz))], fill='#e8e4de')
    if J.get('garden') and lv['k'] == 0:
        d.polygon([P(p) for p in J['garden']['poly']], fill='#cfe0bf', outline='#6f8f55')
        for s in J['garden']['stairs']: d.polygon([P(p) for p in s], fill='#bdbab3', outline='#77736c')
        c = J['garden']['poly']; cx = sum(p[0] for p in c) / len(c); cz = sum(p[1] for p in c) / len(c)
        d.text(P((cx - 8, cz - 2)), '下沉花园', font=F(20), fill='#3d5a2a')
    d.polygon([P(p) for p in J['shell']], fill='#f9f8f6', outline='#3a3835')
    for p in lv['public']: d.polygon([P(q) for q in p], fill='#ffffff')
    for c in lv['cores']: d.polygon([P(q) for q in c], fill='#5b5853');
    if lv['cores']:
        c = lv['cores'][0]; cx = sum(p[0] for p in c) / len(c); cz = sum(p[1] for p in c) / len(c); d.text(P((cx - 10, cz - 2)), J['coreNames'][0], font=F(16), fill='#ffffff')
    for pl in lv['plots']:
        k = 'svc' if pl['svc'] else 'big' if pl['big'] else 'enter' if pl['enter'] else 'win' if pl['real'] else 'fill'
        for part in pl['parts']: d.polygon([P(q) for q in part], fill=COL[k])
        for part in pl['parts']:
            pts = [P(q) for q in part]; d.line(pts + [pts[0]], fill='#6c675f', width=1)
        for dr in pl['doors']: x, y = P((dr['x'], dr['z'])); d.ellipse([x - 3, y - 3, x + 3, y + 3], fill='#2a2826')
    for v in lv['voids']: d.polygon([P(q) for q in v], fill='#dfe9ef', outline='#5d7f92')
    if lv['voids']:
        v = lv['voids'][0]; cx = sum(p[0] for p in v) / len(v); cz = sum(p[1] for p in v) / len(v); d.text(P((cx - 5, cz - 1.5)), '中庭', font=F(18), fill='#3d5d70')
    elif lv['k'] == 0:
        d.text(P((-6, -6)), '中庭活动区', font=F(18), fill='#3d5d70')
    for e in J['esc']:
        if e['k'] == lv['k'] or e['k'] + 1 == lv['k']:
            d.polygon([P(q) for q in e['poly']], fill='#b9c1c7', outline='#4a5359')
            up = e['k'] == lv['k']; a = (e['bx'] + e['ux'] * e['len'] * .2, e['bz'] + e['uz'] * e['len'] * .2); b = (e['bx'] + e['ux'] * e['len'] * .8, e['bz'] + e['uz'] * e['len'] * .8)
            d.line([P(a), P(b)], fill='#2a2826', width=2); hx, hy = P(b); d.ellipse([hx - 3, hy - 3, hx + 3, hy + 3], fill='#2a2826')
            lab = f"扶梯 {'↑' if up else '↓'}{J['levels'][e['k'] + 1 if up else e['k']]['name']}"
            d.text(P((e['bx'] + e['ux'] * e['len'] * .5 + 2.5, e['bz'] + e['uz'] * e['len'] * .5)), lab, font=F(14), fill='#2a2826')
    for lf in J['lifts']:
        x, y = P(lf['p']); d.rectangle([x - lf['hw'] * S, y - 2.6 * S, x + lf['hw'] * S, y], fill='#4a4744'); d.text((x - 16, y - 2.2 * S), '直梯', font=F(14), fill='#ffffff')
    for dr in J['doors']:
        if dr['k'] == lv['k']: d.line([P(dr['seg'][0]), P(dr['seg'][1])], fill='#c0392b', width=5)
        if dr['k'] == lv['k'] and dr['to'] == 'hotel': d.text(P((dr['seg'][1][0] - 4, dr['seg'][1][1] + 2)), '往磐基希尔顿（南偏东约 60 米）↘', font=F(14), fill='#c0392b')
    # 店名
    for pl in lv['plots']:
        cx, cz = pl['c']
        if len(pl['parts']) > 1:
            pts = [q for part in pl['parts'] for q in part]; cx = sum(q[0] for q in pts) / len(pts); cz = sum(q[1] for q in pts) / len(pts)
        name = pl['name']; fs = 15 if pl['real'] or pl['svc'] else 12
        f = F(fs); w = d.textlength(name, font=f); x, y = P((cx, cz))
        d.text((x - w / 2, y - fs / 2 - 1), name, font=f, fill='#1f1d1b' if pl['real'] or pl['svc'] else '#77716a')

for i, lv in enumerate(J['levels']):
    panel(lv, 20 + (i % COLS) * PW, 100 + (i // COLS) * PH)
# 图例 + 楼层自排说明
ly = 100 + rows * PH + 10
x = 24
for k, lab in [('big', '大店'), ('enter', '能进的店'), ('win', '真名，先做门头橱窗'), ('fill', '业态名（编的）'), ('svc', '电梯厅 · 洗手间')]:
    d.rectangle([x, ly, x + 26, ly + 20], fill=COL[k], outline='#6c675f'); d.text((x + 34, ly - 2), lab, font=F(18), fill='#2a2826'); x += 60 + d.textlength(lab, font=F(18))
d.line([(x, ly + 10), (x + 30, ly + 10)], fill='#c0392b', width=5); d.text((x + 38, ly - 2), '出入口', font=F(18), fill='#2a2826'); x += 120
d.ellipse([x, ly + 6, x + 8, ly + 14], fill='#2a2826'); d.text((x + 16, ly - 2), '店门', font=F(18), fill='#2a2826')
ly += 40
self_ = [f'{n}：{t}' for n, t in notes.items() if '自排' in t or '已撤' in t or '改' in t]
d.text((24, ly), '楼层自排（任务书没给楼层或资料对不上，我自己排的）：', font=F(18), fill='#2a2826'); ly += 30
colw = (W - 48) // 3
for i, s in enumerate(self_):
    d.text((24 + (i % 3) * colw, ly + (i // 3) * 26), s, font=F(15), fill='#4a4642')
out = os.path.join(ROOT, 'docs/img/商场'); os.makedirs(out, exist_ok=True)
fn = os.path.join(out, f"{J['name'][:2]}_平面图.png")
img.save(fn, optimize=True)
print(fn, img.size)

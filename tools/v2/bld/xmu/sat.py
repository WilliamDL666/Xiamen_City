# 看卫星图核对位置（生图建模 12-11）：Esri 瓦片拼图 + 游戏坐标网格 + OSM 轮廓。瓦片缓存在输出图旁边的 tiles/，输出请放 scratchpad，别进仓库
# 用法: python sat.py x0 z0 x1 z1 zoom out.jpg [网格米数] [osm 轮廓 json]
# 下载 Esri 卫星瓦片（只放 scratchpad 看），拼图并叠游戏坐标网格。用法: sat.py x0 z0 x1 z1 zoom out.jpg
import sys, math, os, urllib.request, io, json
from PIL import Image, ImageDraw
LAT0, LON0 = 24.443, 118.090
KX, KY = math.cos(math.radians(LAT0)) * 111320, 110574
x0, z0, x1, z1, Z = map(float, sys.argv[1:6]); Z = int(Z); out = sys.argv[6]
cache = os.path.join(os.path.dirname(out), 'tiles'); os.makedirs(cache, exist_ok=True)
def ll(x, z): return LON0 + x / KX, LAT0 - z / KY
def tile(lon, lat):
    n = 2 ** Z; xt = (lon + 180) / 360 * n; lr = math.radians(lat)
    yt = (1 - math.log(math.tan(lr) + 1 / math.cos(lr)) / math.pi) / 2 * n; return xt, yt
lo0, la0 = ll(x0, z0); lo1, la1 = ll(x1, z1)
tx0, ty0 = tile(lo0, la0); tx1, ty1 = tile(lo1, la1)
I = Image.new('RGB', ((int(tx1) - int(tx0) + 1) * 256, (int(ty1) - int(ty0) + 1) * 256))
for tx in range(int(tx0), int(tx1) + 1):
    for ty in range(int(ty0), int(ty1) + 1):
        f = os.path.join(cache, f'{Z}_{tx}_{ty}.jpg')
        if not os.path.exists(f):
            u = f'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{Z}/{ty}/{tx}'
            r = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20).read(); open(f, 'wb').write(r)
        I.paste(Image.open(f), ((tx - int(tx0)) * 256, (ty - int(ty0)) * 256))
def px(x, z):
    lo, la = ll(x, z); a, b = tile(lo, la); return (a - int(tx0)) * 256, (b - int(ty0)) * 256
p0 = px(x0, z0); p1 = px(x1, z1)
I = I.crop((int(p0[0]), int(p0[1]), int(p1[0]), int(p1[1])))
d = ImageDraw.Draw(I); step = float(sys.argv[7]) if len(sys.argv) > 7 else 20
gx = math.ceil(x0 / step) * step
while gx < x1:
    a = px(gx, z0)[0] - p0[0]; d.line([(a, 0), (a, I.height)], fill=(255, 255, 0) if gx % (step * 5) == 0 else (255, 255, 0, 80), width=1)
    if gx % (step * 5) == 0: d.text((a + 2, 2), str(int(gx)), fill=(255, 255, 0))
    gx += step
gz = math.ceil(z0 / step) * step
while gz < z1:
    b = px(x0, gz)[1] - p0[1]; d.line([(0, b), (I.width, b)], fill=(0, 255, 255), width=1)
    if gz % (step * 5) == 0: d.text((2, b + 2), str(int(gz)), fill=(0, 255, 255))
    gz += step
if len(sys.argv) > 8:   # 叠 OSM 轮廓
    for o in json.load(open(sys.argv[8], encoding='utf-8')):
        if 'building' in o['t']:
            P = [(px(a, b)[0] - p0[0], px(a, b)[1] - p0[1]) for a, b in o['pts']]; d.line(P, fill=(255, 60, 60), width=1)
I.save(out, quality=88); print(I.size, 'm/px %.2f' % ((x1 - x0) / I.width))

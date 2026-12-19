"""建筑分类第二批 · 写字楼、商场、社区超市共用构件。

按建筑本身分三档，近景才画细分的玻璃、雨棚肋、拉手、招牌和屋顶风机。
所有玻璃均用 glass，暖灯用 lit。雨棚和外摆均留在建筑用地内，外围广场等归配套。
"""
from math import atan2, cos, hypot, pi, sin
from lib import mat, glass, box, prism, cyl, bar, chamfer_rect, rrect, ellipse


class Palette:
    def __init__(self, lod):
        self.lod = lod
        self.white = mat('porcelain', '#f5f1e7')
        self.sand = mat('limestone', '#d5c7aa')
        self.stone = mat('marble', '#eae1cf')
        self.silver = mat('aluminium', '#a6b4bb', metal=.35)
        self.bronze = mat('champaign', '#bba084', metal=.28)
        self.ink = mat('steel', '#273a48', metal=.36)
        self.black = mat('recess', '#182938')
        self.cap = mat('roof', '#9eabb1')
        self.brick = mat('terracotta', '#a34a34')
        self.copper = mat('copper', '#8b5131')
        self.lit = mat('lantern', '#ffde9c', lit=True)
        self.sign = mat('opal', '#fff9e3', lit=True)
        self.clear = glass('clear', '#69abbf')
        self.pale = glass('mist', '#91bfd0')
        self.dark = glass('twilight', '#32576f')
        self.blue = glass('marine', '#417fa2')
        self.green = glass('sea', '#58898c')


def spans(w, n):
    return ((i + .5) * w / n - w / 2 for i in range(n))


class Wall:
    """沿轮廓逆时针从 a 走到 b。u 从墙中心算，v 朝室外。"""
    def __init__(self, a, b):
        self.x, self.y = (a[0]+b[0])/2, (a[1]+b[1])/2
        dx, dy = b[0]-a[0], b[1]-a[1]
        self.w = hypot(dx, dy)
        self.a = atan2(dy, dx)
        self.c, self.s = dx/self.w, dy/self.w

    def at(self, u, v, z):
        return self.x + u*self.c + v*self.s, self.y + u*self.s - v*self.c, z

    def panel(self, u, v, z, w, d, h, m):
        box(*self.at(u,v,z), w,d,h,m,self.a)


def faces(poly):
    for a,b in zip(poly, poly[1:]+poly[:1]):
        yield Wall(a,b)


def slab(poly, a, b, m):
    prism(poly,a,b,m,cap_bot=True)


# 自绘折线字标。坐标从左下角起算，每一段用独立立体笔画。
GLYPHS = {
    'A': ('005990', '2373'),
    'E': ('99090090','0474'),
    'F': ('000999','0575'),
    'H': ('0009','9099','0595'),
    'I': ('5059',),
    'J': ('9982301002','0979'),
    'K': ('0009','0499','3490'),
    'L': ('090090',),
    'M': ('0009549990',),
    'N': ('00099099',),
    'O': ('207092977929070220',),
    'P': ('00097997967404',),
    'R': ('00097997967404','5490'),
    'S': ('992907264474927000',),
    'T': ('0999','5059'),
    'U': ('090220709299',),
    'V': ('095099',),
    'W': ('0920557099',),
    'X': ('0990','0099'),
    'Y': ('095499','5450'),
    'Z': ('09990090',),
}


def word(name,x,y,z,h,m):
    w, pitch = h*.76, h*1.07
    for k,letter in enumerate(name):
        ax = x + (k - (len(name)-1)/2)*pitch - w/2
        for stroke in GLYPHS[letter]:
            pts = [(ax+w*int(i)/9, y, z+h*int(j)/9) for i,j in zip(stroke[::2],stroke[1::2])]
            for a,b in zip(pts,pts[1:]):
                bar(a,b,h*.14,h*.135,m)


def sign(p,name,x,y,z,w,h,tone):
    box(x,y-.10,z,w,.22,h,tone)
    if p.lod == 2: return
    h1 = min(.63*h, .82*w/(1.07*len(name)))
    if p.lod == 0:
        box(x,y-.22,z+.055*h,.965*w,.055,.055*h,p.bronze)
        word(name,x,y-.23-.068*h1,z+(h-h1)*.55,h1,p.sign)
    else:
        for u in spans(w*.80, 3):
            box(x+u,y-.24,z+.27*h,w*.21,.08,.48*h,p.sign)


def doorway(p, x, y, w=4.5, h=3.1):
    # 玻璃自动门，固定侧窗与双扇滑门错层。
    box(x,y-.052,0,w,.12,h,p.ink)
    if p.lod==2: return
    for i,u in enumerate(spans(w,4)):
        moving = i in (1,2)
        v = y-(.158 if moving else .122)
        box(x+u,v,.10,w/4-.09,.054,h-.34,p.clear if moving else p.dark)
        if p.lod==0:
            box(x+u,v-.04,h*.41,w/4-.09,.036,.085,p.lit)
            box(x+u,v-.03,.07,w/4-.10,.04,.11,p.silver)
            if moving:
                box(x+u*.23,v-.078,.92,.048,.15,.73,p.bronze)
    box(x,y-.14,h-.24,w+.12,.24,.24,p.bronze)
    if not p.lod:
        box(x,y-.28,h-.21,.46,.08,.09,p.ink)
        for u in (-1,1):
            box(x+u*w*.51,y-.115,0,.14,.21,h,p.silver)
            box(x+u*w*.57,y-.17,1.19,.22,.19,.85,p.ink)
            box(x+u*w*.57,y-.277,1.27,.14,.03,.50,p.lit)


def porch(p,x,y,z,w,d,skin,posts=True):
    """雨棚后缘接墙；背面格梁、两条线灯和两侧拉索。"""
    box(x,y-d/2,z,w,d,.22,skin)
    box(x,y-d,z-.10,w+.14,.19,.40,p.bronze)
    if p.lod==2: return
    for s in (-1,1):
        a = x+s*w*.405
        if posts:
            box(a,y-d*.77,0,.24,.24,z,p.ink)
            if not p.lod:
                box(a,y-d*.77,0,.40,.40,.83,p.silver)
                box(a,y-d*.77,z-.25,.34,.55,.25,p.bronze)
        else:
            bar((a,y,z+1.4),(a,y-d*.88,z+.23),.075,.075,p.silver)
    if not p.lod:
        for u in spans(w,round(w/1.08)):
            box(x+u,y-d*.5,z-.12,.083,d,.39,p.silver)
        for f in (.20,.82):
            box(x,y-f*d,z-.19,w-.35,.13,.075,p.lit)


def machinery(p,x,y,z,units):
    """冷机与进风格栅，每组深 1.9 米、每台宽 2 米。"""
    box(x,y,z,units*2,1.90,.32,p.cap)
    if p.lod:
        box(x,y,z+.31,units*2-.24,1.65,1.06,p.white)
        return
    for u in spans(2*units,units):
        box(x+u,y,z+.32,1.81,1.64,1,p.stone)
        for j in (-1,1):
            box(x+u,y+j*.835,z+.43,1.58,.05,.72,p.ink)
            for k in range(4):
                box(x+u,y+j*.88,z+.53+k*.16,1.56,.05,.045,p.silver)
        cyl(x+u,y,z+1.30,.65,.14,p.silver,seg=12)
        cyl(x+u,y,z+1.43,.55,.02,p.ink,seg=12)
        for k in range(3):
            box(x+u,y,z+1.452,1,.12,.03,p.cap,k*pi/3)
        cyl(x+u,y,z+1.48,.17,.04,p.silver,seg=8)

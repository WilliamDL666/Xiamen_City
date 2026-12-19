"""观音山办公群的灰蓝玻璃、弧面和裙楼比例为造型参考，企业字标均为自绘虚构字标。
https://www.investxiamen.org.cn/detail/6815.html
https://www.zcool.com.cn/work/ZNDMzNDY5MzI%3D.html
"""
from math import pi, sin
from t_retail import (Palette, faces, spans, sign, porch, doorway, machinery,
                      box, bar, chamfer_rect, rrect, slab)


def skin(p, shape, z, n, step, mode):
    """由外轮廓生成水平饰带和通高竖框。高精档有分片窗、横梃和隔层开启扇。"""
    roof = z+n*step
    profile = shape(0)
    tone = (p.blue,p.green,p.dark)[mode]
    bands = (p.ink,p.white,p.silver)[mode]
    slab(profile,z,roof,tone)
    spacing = (1.34,1.63,2.56)[mode]
    for j in range(1,n+1):
        if p.lod==2 and j<n and j%(2 if mode!=2 else 4): continue
        h=z+j*step
        slab(shape(.24 if mode!=1 else .52),h-(.24 if mode==2 else .35),h,bands)
        if p.lod==0:
            slab(shape(.10),h-.88,h-.33,p.dark if mode!=2 else p.ink)
            if mode!=2:
                slab(shape(.26),h-.91,h-.82,p.silver)
    if p.lod == 2: return
    for k,f in enumerate(faces(profile)):
        cols=max(1,round(f.w/spacing))
        cw=f.w/cols
        for i,u in enumerate(spans(f.w, cols)):
            if not p.lod:
                for j in range(n):
                    m=(i*13+k*19+j*7+i*j)%21
                    g=([p.pale,p.clear,p.blue][mode] if m<3 else
                       [p.clear,p.green,p.blue][mode] if m<11 else tone)
                    f.panel(u,.033,z+j*step+.12,cw-.09,.086,step-1.01,g)
                    if mode==0 or (mode==1 and m<8):
                        f.panel(u,.087,z+j*step+.82,cw-.12,.075,.067,p.ink)
                    if mode==0 and m<4:
                        f.panel(u,.115,z+j*step+.23,cw-.17,.09,.11,p.silver)
            if (not p.lod or mode==0 or i%2==0):
                main=mode!=1 and (i%3==0)
                f.panel(u-cw/2, .20 if main else .075, z,
                        .23 if main else .093,.51 if main else .18,roof-z,
                        p.white if main else p.silver if mode==0 else p.ink)
    if not p.lod:
        for k,f in enumerate(faces(profile)):
            if f.w < 4: continue
            for u in spans(f.w,round(f.w/4)):
                f.panel(u,.33,roof-.31,.25,.27,.26,p.ink)
                f.panel(u,.36,roof-.06,.20,.20,.13,p.lit)


def plinth(p,w,d,h,index):
    # 将整个落客棚收在模型尺寸内，首层分成单独的橱窗与主入口。
    depth = [2.9,3.6,4.5][index]
    y=-d/2+depth
    def shape(r):
        a,b = w/2-.54+r,(d-depth)/2-.40+r
        if index==1:
            return rrect(0,depth/2,a,b,4+r,(4,2,1)[p.lod])
        return chamfer_rect(0,depth/2,a,b,(1.4,0,3.25)[index]+r)
    slab(shape(0),0,h,p.dark)
    slab(shape(.24),0,.29,p.ink)
    slab(shape(.34),h-.50,h,p.stone)
    slab(shape(.27),4.75,5.45,p.bronze if index==0 else p.white)
    if not p.lod:
        slab(shape(.35),5.40,5.56,p.silver)
        slab(shape(.26),4.58,4.74,p.lit)
    if p.lod<2:
        for f in faces(shape(0)):
            n=max(1,round(f.w/2.2))
            for i,u in enumerate(spans(f.w,n)):
                primary= i%3==0
                f.panel(u-f.w/(2*n),.10,0,.38 if primary else .105,
                        .44 if primary else .24,h,p.stone if primary else p.silver)
                if not p.lod:
                    frame=f.w/n-.15
                    f.panel(u,.045,.36,frame,.123,4.14,p.clear if i%4 else p.pale)
                    f.panel(u,.087,3.16,frame,.115,.12,p.bronze)
                    f.panel(u,.038,5.55,frame,.122,h-6.23,p.blue if i%3 else p.clear)
                    f.panel(u,.096,5.6,frame,.11,.14,p.ink)
                    if primary:
                        f.panel(u-f.w/(2*n),.33,.18,.21,.075,1.93,p.bronze)
    y+=.40
    box(0,y-.17,0,.44*w,.4,4.66,p.ink)
    doorway(p,0,y-.38,min(w*.39,6.6),3.48)
    porch(p,0,y-.12,3.95,w*.54,depth,p.dark if index else p.sand)
    if not p.lod:
        for s in (-1,1):
            a=w*.236*s
            box(a,y-.22,0,.53,.50,4.64,p.sand)
            box(a,y-.50,1.05,.16,.12,2.32,p.lit)
        for i in range(2):
            box(0,y-.53-i*.16,.03,w*.41+i*.30,.60,.18-.08*i,p.cap)


def office(i,lod,w,d,n,step):
    p=Palette(lod)
    base=(8.6,9.1,10.0)[i-1]
    h=base+n*step
    plinth(p,w,d,base,i-1)
    if i==1:
        # 石材竖鳍的紧凑切角塔，顶部由高低错落的双框跨过风机层。
        a,b=w*.384,d*.359
        y=1.45
        def shape(r): return chamfer_rect(0,y,a+r,b+r,1.68+r*.5)
        skin(p,shape,base,n,step,0)
        slab(shape(.14),h,h+.74,p.sand)
        for s in (-1,1):
            for t in (-1,1):
                x=s*(a-1.72)
                front=y+t*(b+.28)
                box(x,front,base,.66,.67,h-base+3.67,p.stone)
                box(s*(a+.22),y+t*(b-1.68),base,.69,.65,h-base+1.65,p.sand)
                if not lod:
                    box(x+.15*s,front+t*.36,base,.11,.09,h-base+3.62,p.bronze)
                    for j in range(n):
                        box(x,front+t*.353,base+step*(j+.13),.44,.041,.16,p.silver)
            box(s*(a-1.72),y,h+3.22,.66,2*b+.60,.51,p.stone)
        box(0,y,h+.74,w*.44,d*.28,2.10,p.cap)
        box(0,y,h+2.80,w*.47,d*.30,.24,p.white)
        sign(p,'TAVLYX',0,y-b,h+.65,1.44*a,2.66,p.ink)
        if lod<2:
            machinery(p,0,y+4.57,h+.74,3)
            for s in (-1,1):
                box(0,y+s*(b+.24),h+3.32,2*a-2.95,.49,.44,p.stone)
                # 西晒面的水平百叶沿楼层间隔分组，低模保留隔层底板。
                for j in range(n):
                    if lod and j%2: continue
                    zz=base+step*(j+.72)
                    box(s*(a+.33),y,zz,.82,1.04*b,.18,p.stone)
                    if not lod:
                        for r in (0,1):
                            box(s*(a+.58),y,zz+r*.26+.31,.34,1.04*b,.088,p.silver)
                        for t in (-1,1):
                            box(s*(a+.57),y+t*.47*b,zz,.092,.091,.64,p.bronze)
            if not lod:
                for u in spans(w*.42,11):
                    box(u,y-d*.14,h+.85,.13,.29,1.80,p.silver)
        return
    if i==2:
        # 滨海水平挑板，圆角板塔西侧以一枚偏心翼片收头。
        a,b=w*.407,d*.355
        y=1.8
        def shape(r):
            return rrect(0,y,a+r,b+r,5.18+r,(5,2,1)[lod])
        skin(p,shape,base,n,step,1)
        slab(shape(.50),h,h+.6,p.white)
        slab(shape(-1.55),h+.60,h+3.48,p.dark)
        slab(shape(-1.22),h+3.48,h+4,p.white)
        box(-a-.36,y,base,.78,4.08,h-base+4.56,p.bronze)
        box(-a-.79,y,base,.16,2.30,h-base+4.17,p.white)
        sign(p,'SEVXOR',0,y-b+1.53,h+.77,1.12*a,2.55,p.ink)
        if lod<2:
            machinery(p,0,y+1.04,h+4,4)
            if not lod:
                for f in faces(shape(-1.55)):
                    for u in spans(f.w,max(1,round(f.w/1.2))):
                        f.panel(u,.067,h+.60,.091,.18,2.9,p.silver)
        else:
            box(0,y+1.04,h+4,7.7,1.62,1.37,p.white)
        return
    # 第三款为双塔。两翼进深、楼层不同，两片玻璃连桥留空中庭。
    a,b=w*.19,d*.367
    y=2.5
    mid=w*.25
    for side in (-1,1):
        x=mid*side
        y0=y+side*1.37
        m=n if side>0 else n-5
        top=base+m*step
        def shape(r):
            return [(x-a-r,y0-b-r),(x+a+r,y0-b-r),
                    (x+a+r,y0+b+r),(x-a-r,y0+b+r)]
        skin(p,shape,base,m,step,2)
        box(x,y0,top,a*2+.42,b*2+.42,1.12,p.ink)
        box(x,y0+1,top+1.12,1.47*a,1.37*b,2.67,p.silver)
        box(x,y0+1,top+3.77,1.52*a,1.40*b,.31,p.white)
        sign(p,'NUXVEL' if side>0 else 'KVXYL',x,y0-b-.25,top+.12,1.63*a,2.82,p.ink)
        for s in (-1,1):
            box(x+s*(a-.31),y0,base,.67,b*2+1.14,m*step+3.15,p.white)
            if not lod:
                box(x+s*(a+.10),y0,base,.27,1.4,m*step+3.11,p.bronze)
                for k in range(0,m,2):
                    box(x+s*(a-.31),y0-b-.612,base+k*step+.23,.48,.09,.75,p.lit)
        if lod<2:
            machinery(p,x,y0+1,top+4.08,3)
        else:
            box(x,y0+1,top+4.08,5.8,1.57,1.37,p.white)
    for k in (3,n-8):
        z=base+k*step
        span=2*(mid-a)+.5
        box(0,y,z,span,8,1.5*step,p.clear)
        for zz in (z,z+1.5*step):
            box(0,y,zz,span,8.52,.43,p.stone)
        if not lod:
            for s in (-1,1):
                for u in spans(span,4):
                    box(u,y+s*4,z,.13,.26,1.5*step,p.ink)
                for t in (-1,1):
                    bar((t*span*.46,y+s*4.12,z+.43),(0,y+s*4.12,z+1.5*step),.20,.26,p.white)

"""五缘湾长弧观景阳台、通高玻璃。
外形依据 https://www.jzda001.com/index/index/details?id=16456&type=1
及 https://www.sohu.com/a/478150380_121137239 。以海面为前方，陆侧集中楼梯井和百叶。"""
from lib import box as B, bar, glass, mat, rrect, prism, ring, offset
from math import cos

def palette():
    global ivory,stone,wood,frame,bronze,light,rail,sea,sky,green,shade
    ivory=mat('chalk','#f8f5ec')
    stone=mat('pearl','#d4c9b9')
    wood=mat('cedar','#af764a')
    frame=mat('dark','#354755')
    bronze=mat('champagne','#b5976b')
    light=mat('light','#ffecbc',lit=True)
    rail=glass('rail','#90c7c6',.22)
    sea=glass('sea','#477790')
    sky=mat('sky','#6d9cad',glass=True,lit=True)
    green=mat('hedge','#537e62')
    shade=mat('base','#72767a')

def span(n,w):
    return [w*((i+.5)/n-.5) for i in range(n)]

def entry(w,d,l):
    B(0,0,.02,w*.81,d*.8,4.45,sea)
    B(0,0,0,w*.85,d*.83,.28,stone)
    B(0,-d*.44,3.64,9,4.15,.45,bronze)
    B(0,-d*.47,.05,8.5,d*.19,.19,stone)
    for s in (-1,1):
        B(s*3.86,-d*.47,.12,.42,1.15,3.56,stone)
        B(s*w*.38,0,.16,.75,d*.87,4.28,stone)
        B(s*w*.25,-d*.42,.1,.64,.88,4.21,ivory)
        if l==0:
            for x in span(6,8.1): B(x,-d*.44+s*.93,3.58,.086,1.8,.07,wood)
            for y in span(7,d*.73): B(s*(w*.405+.05),y,.19,.18,.12,4.21,bronze)
            B(s*1.57,-d*.41,.21,.16,.25,3.44,bronze)
            B(s*.11,-d*.41,.17,.07,.2,3.45,ivory)
            B(s*3.85,-d*.47-.585,.95,.1,.045,2.32,light)
            for x in span(10,w*.765): B(x,s*(d*.4+.04),.18,.086,.105,4.18,frame)

def garden(x,y,z,w,l):
    B(x,y,z,w,.86,.63,stone)
    B(x,y,z+.63,w-.1,.73,.48,green)
    if l==0:
        B(x,y,z+.55,w+.12,.98,.12,ivory)
        for i in span(7,w-.6):
            B(x+i,y,z+1.04,.38,.42,.23+.12*cos(i*3),green,i*.3)

def living(x,y,z,w,d,l,n,twin=False):
    B(x,y,z,w,d,3.42,sky if n%4==2 else sea)
    if l==2: return
    if l==1 and twin:
        for s in [-1,1]:
            B(x+s*w*.35,y-d/2-.04,z,.25,.2,3.35,stone)
            B(x+s*w*.14,y-d/2-.05,z,.11,.2,3.35,frame)
        return
    for s in [-1,1]:
        B(x+s*(w/2-.2),y,z,.57,d*.35,3.38,stone)
        B(x+s*w*.42,y+d*.5,z,.71,.28,3.37,ivory)
        for xx in span(4 if l else max(6,round(w/(2.25 if twin else 1.58))),w-.3):
            B(x+xx,y+s*(d/2+.04),z,.083,.19,3.35,frame)
        if l==0:
            B(x,y+s*(d/2+.07),z+2.73,w,.11,.084,bronze)
            for yy in span(4 if twin else 7,d):
                B(x+s*(w/2+.047),y+yy,z,.147,.092,3.39,frame)
            B(x+s*w*.23,y-d*.5-.08,z,.29,.26,3.39,stone)
            B(x+s*w*.36,y-d*.5-.09,z+2.97,w*.16,.13,.083,wood)
            B(x+s*w*.36,y-d*.5-.17,z+2.971,w*.1,.052,.061,light)
            for t in range(2 if twin else 4):
                B(x+s*(w/2+.104),y+(t-1.5)*.25,z,.25,.09,3.31,wood)

def seawall(x,y,z,w,d,r,l,roof=False):
    contour=rrect(x,y,w/2,d/2,r,[5,2,1][l])
    prism(contour,z-.29,z+.065,ivory,cap_bot=True)
    if l==2: return
    if roof:
        ring(offset(contour,-.18),offset(contour,-.41),z+.055,z+.56,stone)
        return
    if l==0: prism(offset(contour,-.11),z-.368,z-.285,bronze,cap_bot=True)
    # 只围观景阳台三面。栏板、下边框和扶手沿同一条弧线布置。
    arc=offset(contour,-.14)
    glassline=arc[(len(arc)//2):]
    pts=[(x-w/2+.14,y)]+glassline+[(x+w/2-.14,y)]
    for a,b in zip(pts,pts[1:]):
        bar((*a,z+.54),(*b,z+.54),.086,.96,rail)
        if not l:
            bar((*a,z+1.04),(*b,z+1.04),.118,.09,frame)
    if not l:
        for i in span(round((w-2*r)/1.5),w-2*r):
            B(x+i,y-d/2+.13,z+.055,.052,.09,.98,frame)

def pent(x,y,z,w,d,l):
    B(x,y,z,w,d,2.53,stone)
    B(x,y-d/2-.06,z+.27,w*.89,.15,1.86,sea)
    B(x,y,z+2.53,w+1.42,d+1.33,.32,ivory)
    if l==0:
        for i in span(7,w*.85): B(x+i,y-d/2-.16,z+.2,.14,.24,2.31,bronze)
        for s in [-1,1]:
            for j in range(7): B(x+s*w/2,y,z+.41+.24*j,.14,d*.83,.12,shade)
            B(x+s*w*.27,y,z+2.86,w*.32,d*.53,.18,shade)
            for i in span(6,w*.3): B(x+s*w*.27+i,y,z+3.04,.094,d*.54,.065,stone)

def sea_home(style,w,d,l):
    palette()
    entry(w,d,l)
    N=[12,14,10][style-1]
    top=4.48+N*3.4
    if style==2:
        # 风帆双翼，右侧退低两层。中间六米留作与海面垂直的公共核心。
        B(0,1.6,.17,w*.22,d*.72,top-.38,stone)
        for s in [-1,1]:
            x=s*w*.256
            y=s*1.18
            n=N if s<0 else N-2
            for j in range(n):
                z=4.48+j*3.4
                if l==2:
                    B(x,y+.55,z,w*.444,d*.65,3.4,sea)
                    B(x,y,z-.23,w*.488,d*.82,.34,ivory)
                    continue
                living(x,y+.76,z,w*.415,d*.63,l,j,True)
                B(x,y,z-.29,w*.491,d*.836,.39,ivory)
                B(x,y-d*.4,z+.1,w*.456,.1,.98,rail)
                B(x+s*w*.229,y-d*.253,z+.1,.1,d*.29,.98,rail)
                B(x+s*w*.214,y+d*.13,z,.49,d*.46,3.39,bronze)
                B(x-s*w*.229,y-d*.303,z+.1,.1,d*.19,.98,rail)
                B(x+s*w*.222,y+d*.093,z+.39,.16,d*.259,2.47,sea)
                if not l:
                    for k in span(4,d*.25):
                        B(x+s*w*.225,y+d*.093+k,z+.39,.16,.085,2.47,bronze)
                    B(x+s*w*.225,y+d*.093,z+.32,.24,d*.276,.1,ivory)
                if not l:
                    B(x,y-d*.4,z+1.07,w*.46,.14,.083,frame)
                    for t in span(6,w*.448): B(x+t,y-d*.401,z+.11,.058,.12,.96,frame)
                    if j%3==1: garden(x+s*w*.128,y-d*.33,z+.12,w*.14,l)
            B(x,y,4.48+3.4*n-.26,w*.495,d*.84,.58,ivory)
            pent(x,y+1,4.48+3.4*n+.31,w*.29,d*.42,l)
            B(x+s*w*.084,y+d*.29,0,.83,d*.24,4.48+3.4*n+.31,ivory)
        B(0,1.54-d*.36,4.1,1.02,.2,top-4.23,bronze)
        B(0,1.64+d*.36,3.86,2.1,.16,top-3.94,sea)
        if l==0:
            for t in [-1,1]: B(t*1.11,1.75+d*.36,3.86,.1,.27,top-3.9,bronze)
            for j in range(N): B(0,1.75+d*.36,4.31+3.4*j,2.25,.18,.21,ivory)
        return
    if style==1:
        # 连续圆角挑板，顶层缩回一整圈，东端阳台每三层穿插花槽。
        for j in range(N+1):
            z=4.48+j*3.4
            shrink=max(0,j-N+3)
            ww=w-1.95*shrink
            seawall(0,0,z,ww,d,3.46,l,j==N)
            if j==N: break
            living(0,.97,z,ww-4,d-4,l,j)
            if j%3==1 and l<2: garden((-1)**j*(ww/2-4.4),-d/2+1.05,z+.08,3.65,l)
        B(0,d*.416,.01,w*.3,3.07,top+.31,stone)
        B(0,d*.416+1.58,4.27,w*.22,.23,top-4.2,sea)
        if l==0:
            for i in span(7,w*.22): B(i,d*.416+1.74,4.38,.14,.33,top-4.41,bronze)
    else:
        # 逐级向后退的花园板楼，沿一侧布置完整竖向楼梯筒。
        for j in range(N+1):
            z=4.48+j*3.4
            inset=(j//2)*2.18
            a=d-inset
            x=-.41*(j//2)
            ww=w-.82*(j//2)
            B(x,inset/2,z-.3,ww,a,.44,ivory)
            if j==N: break
            living(x,inset/2+1.13,z,ww-2,a-3.3,l,j)
            front=inset-d/2
            B(x,front+.15,z+.13,ww-.72,.16,1,rail)
            if l!=2:
                for s in [-1,1]:
                    B(x+s*(ww/2-.36),front+1.98,z+.13,.13,3.81,1,rail)
                    B(x+s*(ww/2-.4),inset/2+1.83,z,.48,a-4,3.4,stone)
                    # 侧向采光窗在石材面外，左边让出楼梯井
                    for k in ([.2,.53,.83] if s>0 else [.2]):
                        yy=front+1+k*(a-3)
                        xx=x+s*(ww/2-.12)
                        sw=(a-3)*.213
                        B(xx,yy,z+.47,.15,sw,2.38,sky)
                        if not l:
                            B(xx+s*.07,yy,z+.41,.23,sw+.23,.108,ivory)
                            B(xx+s*.07,yy,z+.49,.08,.09,1.94,frame)
                            B(xx+s*.07,yy,z+2.37,.09,sw,.08,frame)
                B(x,front+.15,z+1.13,ww-.67,.15,.081,frame)
            if l==0:
                for i in span(15,ww-.68): B(x+i,front+.14,z+.13,.067,.19,.99,frame)
                for i in span(15,ww*.32): B(x+i,front+1.24,z+2.98,.111,2.46,.117,wood)
                for s in [-1,1]: garden(x+s*ww*.32,front+.99,z+.17,ww*.22,l)
        B(-w*.467,d*.288,.14,3.21,5.86,top+.61,bronze)
        B(-w*.467-1.62,d*.288,3.92,.2,3.14,top-3.32,sky)
        if not l:
            for i in span(5,3.14): B(-w*.467-1.74,d*.288+i,3.97,.26,.116,top-3.42,stone)
    pent(0,0 if style==1 else 5.21,top+.13,w*.41,d*.31,l)

"""商业综合体 · 宝龙一城可见的曲面石材、玻璃体量与暖色灯带作为比例参考。
https://jerde.com/news/8521/powerlong-xiamen-one-mall-wins-silver-for-best-commercial-architecture-at-pro-awards
三个不同的主入口中庭，均为不可进入的外观。立面海报为自绘的海面、日轮及纸帆图案。
"""
from math import ceil, pi, sin, cos
from lib import loft
from t_retail import (Palette, faces, spans, sign, porch, doorway, machinery,
                      box, bar, cyl, ellipse, chamfer_rect, rrect, slab)


def poster(p,x,y,z,w,h,style):
    # 不使用图片贴花。不同排版的几何海报组成商场屏幕。
    box(x,y,z,w,.58,h,p.black)
    box(x,y-.31,z+.14,w-.27,.10,h-.28,(p.blue,p.brick,p.green)[style])
    if p.lod==2: return
    if p.lod==1:
        box(x,y-.40,z+.14,.93*w,.10,.24*h,p.sand)
        return
    for s in (-1,1):
        box(x+s*w*.37,y+.35,z+.085*h,.24,.99,h*.83,p.ink)
        box(x,y+.45,z+h*(.5+.34*s),w*.82,.93,.22,p.ink)
    axis=(-1,1,-1)[style]
    r=min(w,h)*.18
    cyl(x+axis*.224*w,y-.35,z+.685*h,r,.10,p.lit,seg=22,axis='Y')
    for k in range(5):
        u=x+axis*w*(.086+.019*k)
        a=z+h*(.225+.081*k)
        bar((u-.165*w,y-.49,a),(u+.172*w,y-.49,a),.12,h*.024,p.white)
    if style==1:
        for k in range(4):
            xx=x+w*(-.3+.09*k)
            box(xx,y-.49,z+.19*h,w*.066,.2,h*(.53-.076*k),p.sand)
    else:
        xx=x-.158*w*axis
        bar((xx,y-.51,z+h*.185),(xx,y-.51,z+h*.787),.15,.145,p.white)
        bar((xx,y-.51,z+h*.787),(xx-w*.205*axis,y-.51,z+h*.323),.15,.19,p.white)
        bar((xx-w*.205*axis,y-.51,z+h*.323),(xx,y-.51,z+h*.323),.15,.18,p.white)
        bar((xx,y-.51,z+h*.787),(xx+w*.126*axis,y-.51,z+h*.323),.15,.19,p.lit)
    for k in range(3):
        box(x+(k-1)*w*.035,y-.53,z+.136*h,w*(.78-.08*k),.13,h*.023,p.lit if k==0 else p.pale)
    for s in (-1,1):
        box(x+s*(w/2-.06),y-.317,z,.115,.11,h,p.bronze)


def shops(p,outline,step,i):
    # 一层沿街店面，卸货门洞集中在背侧，两端转角加密竖梃。
    slab(outline,0,step,p.dark)
    if p.lod==2: return
    for j,f in enumerate(faces(outline)):
        n=max(1,round(f.w/(5.4 if i!=3 else 7.4)))
        width=f.w/n
        for k,u in enumerate(spans(f.w,n)):
            rear=f.s<.1 and f.c<-.89
            f.panel(u-width/2,.11,0,.40,.41,step,p.sand)
            if p.lod: continue
            if rear and k%4==1:
                f.panel(u,.055,.06,width-.42,.19,step-.09,p.stone)
                f.panel(u,.18,.06,width*.7,.12,3.4,p.ink)
                for t in range(9):
                    f.panel(u,.26,.30+t*.36,width*.67,.08,.22,p.silver)
                f.panel(u,.76,3.60,width*.81,1.57,.23,p.silver)
                continue
            m=(j+k)%4
            f.panel(u,.04,.20,width-.39,.125,step-1.24,(p.clear,p.dark,p.blue,p.pale)[m])
            f.panel(u,.11,.07,width-.28,.29,.20,p.ink)
            f.panel(u,.15,step-1.05,width-.36,.39,.92,(p.ink,p.copper,p.stone,p.brick)[m])
            for q in (-1,1):
                f.panel(u+q*width*.21,.144,.21,.098,.105,step-1.26,p.bronze)
            f.panel(u,.105,.05,width*.35,.18,3.14,p.dark)
            f.panel(u,.21,.07,.078,.085,3.13,p.silver)
            f.panel(u,.23,3.18,width*.43,.41,.13,p.lit)
            if width>3:
                # 店标由一横两竖的灯箱模块与小圆点式灯具组合。
                f.panel(u,.353,step-.75,1.30,.09,.23,p.lit)
                f.panel(u-.96,.35,step-.82,.30,.12,.39,p.sign)


def skylight(p,x,y,z,a,b,h):
    # 椭圆形采光天窗和放射状铝肋。
    n=(24,12,8)[p.lod]
    poly=ellipse(x,y,a,b,n)
    slab(poly,z,z+.53,p.bronze)
    steps=(4,2,1)[p.lod]
    levels=[]
    for k in range(steps+1):
        t=k/steps
        sc=1-.74*t
        levels.append((ellipse(x,y,a*sc,b*sc,n),z+.53+h*t*(2-t)))
    loft(levels,p.clear)
    if not p.lod:
        for (aa,z0),(bb,z1) in zip(levels,levels[1:]):
            for u,v in zip(aa,bb):
                bar((*u,z0+.038),(*v,z1+.038),.16,.13,p.silver)
        slab(levels[-1][0],z+.52+h,z+.66+h,p.pale)


def atrium(p,i,x,y,width,h,step):
    # 中庭前脸。金属肋框在二号入口依圆弧展开，其他两款配跨层斜撑。
    proj=width*.106 if i==2 else .45
    if i==2:
        arc=(16,8,5)[p.lod]
        curve=[(x-width*.5*cos(pi*j/arc), y-proj*sin(pi*j/arc)) for j in range(arc+1)]
    else:
        curve=[(x-.5*width,y-proj),(x+.5*width,y-proj)]
    plan=curve+[(x+.5*width,y+1.03),(x-.5*width,y+1.03)]
    slab(plan,0,h,p.blue if i==2 else p.clear)
    slab(plan,h,h+.42,p.bronze)
    if p.lod==2: return
    for f in list(faces(plan))[:len(curve)-1]:
        n=max(1,round(f.w/1.99))
        for u in spans(f.w,n):
            f.panel(u-f.w/(2*n),.067,0,.18,.295,h,p.silver)
        for j in range(1,ceil(h/step)):
            f.panel(0,.118,j*step-.43,f.w,.28,.36,p.ink)
            if not p.lod:
                f.panel(0,.27,j*step-.31,f.w,.058,.11,p.lit)
                f.panel(0,.10,j*step-1.42,f.w,.135,.083,p.silver)
    if i!=2:
        for s in (-1,1):
            box(x+s*width*.50,y-proj,0,.67,.86,h+.47,p.bronze)
            if not p.lod:
                for j in range(ceil(h/step)-1):
                    a=(j+1)*step
                    if a>=h-.35: break
                    b=min(h-.26,a+step)
                    u=x+s*width*.481
                    v=x+s*width*.268
                    bar((u,y-proj-.32,a),(v,y-proj-.32,b),.20,.21,p.white)
                    bar((v,y-proj-.32,a),(u,y-proj-.32,b),.20,.21,p.white)


def wrap(p,i,outline,z,h,step,gap):
    # 只在中庭范围以外安装上层幕板，所有朝向都按同一模数收边。
    for j,f in enumerate(faces(outline)):
        n=max(1,round(f.w/(2.14 if i!=3 else 3.50)))
        cw=f.w/n
        for k,u in enumerate(spans(f.w,n)):
            if f.c>.95 and abs(u)<gap/2: continue
            if i==2:
                t=sin(2*pi*(k+.5)/n+1.08*j)
                relief=.55+.37*t
                upper=h-(1.4+1.02*t)
                f.panel(u,.072,z+.30,cw-.065,.21,upper-z-.31,p.stone if k%4 else p.sand)
                if not p.lod:
                    f.panel(u-cw*.44,.17,z+.25,.165,relief,upper-z-.26,p.bronze)
                    f.panel(u,.15,upper-.36,cw-.05,.25,.18,p.lit)
                    f.panel(u,.095,upper,cw-.12,.274,h-upper,p.green)
            elif i==1:
                f.panel(u,.125,z+.20,cw-.09,.34,h-z-.55,p.sand if k%4 else p.stone)
                if not p.lod:
                    for r in (-1,1):
                        f.panel(u+r*cw*.207,.295,z+.26,.135,.36,h-z-.69,p.bronze)
                    f.panel(u,.317,z+.65,cw-.27,.13,.28,p.lit)
                    if j in (1,2,5,6) and k%3!=1:
                        f.panel(u,.39,z+.93,cw*.60,.28,h-z-2.2,p.blue)
            else:
                f.panel(u,.087,z+.25,cw-.17,.33,h-z-.60,p.stone if k%3 else p.sand)
                if not p.lod:
                    f.panel(u-.41*cw,.295,z+.46,.245,.37,h-z-.93,p.bronze)
                    f.panel(u,.29,z+.57,cw*.68,.13,h-z-1.30,p.dark if k%5==0 else p.sand)


def promenade(p,x,y,w,z):
    # 退台外廊 · 栏板、护栏立柱、遮阳伞状格构棚。
    box(x,y,z,w,.19,1.05,p.green)
    if p.lod: return
    box(x,y,z+1.02,w,.24,.12,p.silver)
    for u in spans(w,round(w/2.32)):
        box(x+u,y,z,.14,.28,1.03,p.ink)
    for side in (-1,1):
        a=x+side*.31*w
        for u in (-1,1):
            box(a+u*4.50,y+2,z,.25,.25,3.1,p.bronze)
        box(a,y+2,z+3.1,10.3,.32,.32,p.ink)
        for u in spans(10.1,11):
            box(a+u,y+2,z+3.37,.62,3.51,.21,p.bronze)

def mall(i,lod,w,d,n,step):
    p=Palette(lod)
    h=n*step
    setback=(5.3,8.9,7.1)[i-1]
    y=(setback-.84)/2
    b=(d-setback-.84)/2
    a=w/2-.92
    front=y-b
    gap=(.285,.335,.224)[i-1]*w
    def shape(r):
        if i==2: return rrect(0,y,a+r,b+r,9.4+r,(5,2,1)[lod])
        return chamfer_rect(0,y,a+r,b+r,(2.65 if i==1 else 8.41)+.5*r)
    shops(p,shape(0),step,i)
    top=3*step if i==3 else h
    slab(shape(.06),step,top,p.copper if i==1 else p.ink)
    slab(shape(.69),step-.42,step+.16,p.stone)
    slab(shape(.56),top-.27,top+.27,p.stone)
    if p.lod<2:
        if not lod:
            slab(shape(.62),step+.18,step+.34,p.lit)
            slab(shape(.51),top-.61,top-.32,p.bronze)
        wrap(p,i,shape(.06),step,top,step,gap)
    atrium_h=(h+1.1 if i==1 else h+1.61 if i==2 else h-2*step)
    atrium(p,i,0,front-.26,gap,atrium_h,step)
    approach=front-(gap*.106+.26 if i==2 else .71)
    box(0,approach-.13,0,gap*.75,.40,4.56,p.ink)
    for u in spans(gap*.72,3):
        doorway(p,u,approach-.33,gap*.21,3.27)
    porch(p,0,approach-.27,3.81,gap*.88,3.76,p.bronze if i==1 else p.dark)
    title_z=(h-1.82 if i!=3 else 3*step+.7)
    if i==2:
        # 招牌后部支架嵌入弧面。
        box(0,approach+.17,title_z,gap*.49,1.41,2.92,p.ink)
        sign(p,'MAVIRO',0,approach-.54,title_z,gap*.49,2.92,p.brick)
    else:
        sign(p,'ELVAYA' if i==1 else 'ORVEX',0,approach-.57,title_z,gap*.73,2.46,p.ink)
        box(0,approach-.29,title_z+.12,gap*.68,.64,2.23,p.ink)
    if i==1:
        # 两侧铜色铝格栅、折线玻璃中庭，屋顶横跨连续钢桁条。
        poster(p,-w*.302,front-.88,step+.80,w*.252,top-step-1.65,0)
        poster(p,w*.302,front-.81,step+1.32,w*.167,top-step-2.57,1)
        slab(chamfer_rect(0,y,gap*.406,b*.823,1.28),top+.27,top+1.75,p.blue)
        for s in (-1,1):
            bar((s*gap*.41,front+2,top+1.71),(s*gap*.41,y+b*.83,top+1.71),.37,.32,p.bronze)
        if not lod:
            for u in spans(b*1.62,15):
                box(0,y+u,top+1.74,gap*.81,.194,.24,p.silver)
            for xx in spans(gap*.80,7):
                box(xx,y,top+1.78,.15,b*1.64,.23,p.white)
            for s in (-1,1):
                # 两列半透遮阳格板沿开间逐步错位。
                for j,u in enumerate(spans(b*1.47,24)):
                    xx=gap*.52+.72*sin(pi*j/12)
                    box(s*xx,y+u,top+.27,.72,.36,1.21+.45*cos(j*pi/6),p.bronze)
                    if j%3==0:
                        box(s*xx,y+u,top+1.47+.45*cos(j*pi/6),.68,.33,.08,p.lit)
            for s in (-1,1):
                for f in (.28,.61):
                    box(s*gap*.37,y+f*b,top+.31,.8,.6,1.42,p.ink)
            for line in range(3):
                xx=w*.286+line*1.08
                box(xx,front-.30,h-.25,.68,.90,1.70-line*.32,p.brick)
            # 两侧转角窗，搭配二层灯带和檐下条形遮阳。
            for s in (-1,1):
                box(s*(a+.635),y,step+1.09,.26,b*1.34,1.90,p.dark)
                for u in spans(b*1.34,13):
                    box(s*(a+.76),y+u,step+1.03,.20,.12,2.02,p.silver)
                for v in (.82,3.04):
                    box(s*(a+.64),y,step+v,.48,b*1.40,.19,p.lit)
        for s in (-1,1):
            machinery(p,s*.30*w,y+1.1,top+.27,4)
    elif i==2:
        # 海浪式幕板环绕低矮圆角裙房，突出半圆门头，椭圆采光穹顶。
        poster(p,-.304*w,front-.81,step+1.64,.193*w,h-step-4.08,2)
        poster(p,.302*w,front-.81,step+1.18,.162*w,h-step-3.37,0)
        skylight(p,0,y-3,top+.27,.208*w,.305*d,3.25)
        if p.lod<2:
            for s in (-1,1):
                box(s*(a+.56),y,step+2.20,.47,b*.83,h-step-5.9,p.dark)
                if not lod:
                    for u in spans(b*.79,14):
                        box(s*(a+.82),y+u,step+2.17,.22,.12,h-step-5.8,p.silver)
                    for u in spans(b*1.26,4):
                        box(s*.345*w,y+u,top+.27,11,2.55,.50,p.cap)
                        for j in range(3):
                            box(s*.345*w,y+u-.77+j*.79,top+.78,10.92,.76,.055,p.dark)
                machinery(p,s*.256*w,y+.55*b,top+.27,4)
    else:
        # 分层退台商街，两个体量沿长边错位。前方露台及顶层花架在远景保留横梁。
        poster(p,-.29*w,front-.74,step+.88,.221*w,top-step-1.73,1)
        poster(p,.315*w,front-.74,step+.78,.136*w,top-step-1.53,2)
        for j,(cx,cy,width,dep,level) in enumerate((
                (.049*w,y+3,.819*w,.685*d,5),
                (-.078*w,y+5,.454*w,.52*d,n))):
            z0=(3 if not j else 5)*step+.27
            z1=level*step
            def block(r):
                return chamfer_rect(cx,cy,width/2+r,dep/2+r,6+r*.4)
            slab(block(0),z0,z1,p.green if j else p.blue)
            slab(block(.95),z1-.41,z1+.27,p.stone)
            if lod<2:
                if not j: slab(block(.49),z0+step-.63,z0+step,p.bronze)
                for f in faces(block(0)):
                    for u in spans(f.w,max(1,round(f.w/(3.5 if not lod else 13.2)))):
                        f.panel(u,.13,z0,.33,.49,z1-z0,p.white)
                        if not lod:
                            f.panel(u+.38,.085,z0,.104,.31,z1-z0,p.bronze)
            promenade(p,cx,cy-dep/2-4.2,width*.76,z0)
        skylight(p,-.078*w,y+5,h+.27,w*.165,.155*d,2.21)
        for s in (-1,1):
            machinery(p,w*.32,y+6*s,5*step+.27,5)

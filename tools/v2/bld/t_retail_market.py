"""社区鲜食店三种进深。参考梧村车站附近的通亮门头、厦门夏商果蔬展销。
https://blog.udn.com/visa520infinite/182157554
https://www.fjdaily.com/app/content/2025-09/29/content_3595908.html
店名、笔画与双叶果图形均重新设计，外摆范围与遮阳棚都收进建筑占地内。
"""
from math import sin, cos, pi
from lib import mat, loft
from t_retail import (Palette, faces, spans, porch, doorway, machinery, box,
                      bar, cyl, ellipse, chamfer_rect, rrect, slab)


# 10 × 10 的自绘店招笔画，左上是原点。
HAN={
    '山': ('5159','14198984'),
    '云': ('2171','0484','4418','1868','6679'),
    '川': ('111608','4148','8189'),
    '木': ('0383','5059','4308','5388'),
    '禾': ('7112','0484','4149','3408','5488'),
    '生': ('2104','2373','5059','1666','0989'),
    '鲜': ('2003','114133','1316464313','2444','2326','0848',
          '5062','8072','5292','5494','5696','7279'),
}


def market_sign(p,x,y,z,w,h,style,tone):
    # 左侧橘子商标，右侧四字发光字。低模简化为亮面灯片。
    box(x,y-.095,z,w,.24,h,tone)
    box(x,y-.113,z+h-.062,w+.17,.36,.072,p.bronze)
    r=h*.28
    cx=x-.403*w
    cyl(cx,y-.205,z+.466*h,r,.13,p.lit,seg=16 if not p.lod else 8,axis='Y')
    if p.lod:
        for u in spans(.663*w,4):
            box(x+.09*w+u,y-.234,z+.17*h,.115*w,.064,.62*h,p.sign)
        return
    for s in (-1,1):
        bar((cx,y-.31,z+.724*h),(cx+s*r*.82,y-.31,z+.835*h),.078,r*.30,p.sign)
    text=('山禾生鲜','云禾生鲜','川木生鲜')[style-1]
    sz=min(h*.67,.146*w)
    for k,c in enumerate(text):
        xx=x+w*.082+(k-1.5)*.17*w-sz*.5
        for line in HAN[c]:
            pts=[(xx+int(a)*sz/9,y-.252,z+.5*(h+sz)-int(b)*sz/9) for a,b in zip(line[::2],line[1::2])]
            for a,b in zip(pts,pts[1:]):
                bar(a,b,.096,.092*sz,p.sign)


def fruit_cart(p,x,y,offset,types):
    # 落地木架，两排实木箱、箱沿和价签，柑橘、青果、红果各一款。
    box(x,y,.48,1.89,.86,.15,p.copper)
    if p.lod:
        box(x,y,.12,1.66,.72,.56,p.bronze)
        box(x,y,.67,1.75,.75,.32,types[offset%3])
        return
    for s in (-1,1):
        for t in (-1,1):
            box(x+.815*s,y+.31*t,0,.087,.097,.56,p.copper)
        box(x,y+.334*s,.155,1.70,.079,.114,p.bronze)
    for k,u in enumerate((-.45,.45)):
        fruit=types[(offset+k)%3]
        box(x+u,y,.61,.872,.818,.12,p.sand)
        for s in (-1,1):
            box(x+u+s*.416,y,.71,.055,.805,.163,p.bronze)
            for h in (.687,.81):
                box(x+u,y+s*.382,h,.83,.04,.084,p.bronze)
        box(x+u,y-.43,.61,.315,.045,.205,p.white)
        box(x+u,y-.46,.72,.27,.02,.058,p.brick)
        for j in range(3):
            for t in range(3):
                a=x+u+(t-1)*.236+.016*sin(k+j+t)
                b=y+(j-1)*.218+.019*cos(3*j+t)
                # 顶低底宽的三圈果皮，外圈着色和果柄。
                r=.112 if (j+t)%2 else .103
                z=.711+(.016 if t==1 else .0)
                loft([(ellipse(a,b,r*sc,r*sc,6),z+hh) for sc,hh in ((.62,0),(1,.107),(.59,.19))],fruit)
                if t==1 or j==2:
                    box(a,b,z+.183,.025,.03,.054,p.copper)
                    box(a+.026,b,z+.201,.073,.04,.025,types[2],.65*j)


def awning(p,x,y,w,depth,m):
    if p.lod==2:
        box(x,y-depth/2,2.83,w,depth,.18,m)
        return
    n=max(3,round(w/(.69 if p.lod else .425)))
    if n%2==0:
        n+=1
    for j,u in enumerate(spans(w,n)):
        tone=p.white if j%2 else m
        bar((x+u,y,3.31),(x+u,y-depth,2.846),w/n-.007,.113,tone)
        box(x+u,y-depth,2.611,w/n-.009,.087,.253,tone)
    for s in (-1,1):
        xx=x+s*.46*w
        bar((xx,y,2.1),(xx,y-depth*.94,2.79),.051,.066,p.ink)
        box(xx,y-.5*depth,2.743,.068,depth,.073,p.ink)
    box(x,y-depth,2.817,w+.04,.13,.084,p.bronze)


def service(p,w,y,rear,b):
    # 临巷侧留卸货门、雨棚、配电箱、上墙管线和高侧开窗。
    for s in (-1,1):
        for u in spans(1.21*b,3):
            box(s*w,y+u,1.74,.142,.33*b,1.07,p.dark)
            if not p.lod:
                for v in (-1,1):
                    box(s*(w+.073),y+u+v*.138*b,1.75,.135,.077,1.075,p.silver)
                box(s*(w+.078),y+u,1.70,.208,.35*b,.098,p.bronze)
                box(s*(w+.127),y+u,2.77,.43,.37*b,.135,p.sand)
                for q in spans(.33*b,5):
                    box(s*(w+.107),y+u+q,1.78,.082,.054,.96,p.ink)
        box(s*w*.715,rear,.0,.115,.23,3.90,p.silver)
    box(0,rear,.02,3.24,.125,3.17,p.ink)
    box(0,rear+.33,3.19,3.68,.80,.163,p.cap)
    if not p.lod:
        for j in range(18):
            box(0,rear+.101,.13+j*.166,3.06,.14,.148,p.silver)
        box(w*.60,rear+.15,1.08,1.21,.45,1.32,p.cap)
        for s in (-1,1):
            box(.60*w+s*.292,rear+.41,1.19,.54,.072,1.12,p.white)
            box(.60*w+s*.105,rear+.46,1.55,.055,.053,.229,p.ink)
            cyl(-w*.65+s*.18,rear+.1,0,.084,3.7,p.silver,seg=8)
            for j in range(3):
                cyl(-w*.65+s*.18,rear+.1,.37+j*1.31,.114,.083,p.ink,seg=8)
        for u in spans(1.62*w,6):
            if abs(u)<1.78: continue
            box(u,rear+.11,2.94,.163*w,.15,.58,p.dark)
            for j in range(3):
                box(u,rear+.202,2.97+.17*j,.158*w,.083,.047,p.silver)


def clerestory(p,w,d,y,h):
    # 海鲜市场的双坡屋面。倾斜面沿开间真实起伏，脊瓦、桁架与山墙收边全部为几何。
    for s in (-1,1):
        cx=s*w/2
        e=w/2
        high=h+2.63
        loft([([(cx-u,y-d),(cx+u,y-d),(cx+u,y+d),(cx-u,y+d)],z)
              for u,z in ((e,h),(.079,high))],p.stone)
        for t in (-1,1):
            xe=cx+e*t
            bar((xe,y,h+.054),(cx,y,high+.054),2*d+.80,.21,p.brick)
            if p.lod==2: continue
            for v in (-1,1):
                yy=y+v*(d+.14)
                bar((xe,yy,h-.17),(cx,yy,high-.17),.24,.23,p.copper)
                if not p.lod:
                    for k in range(4):
                        u=(.09+.204*k)*e
                        hh=1.82*(1-k*.24)
                        box(cx+t*u,yy,h+.10,1.26,.11,hh,p.green)
                        box(cx+t*u,yy+v*.078,h+.10,.069,.085,hh,p.silver)
            if not p.lod:
                for u in spans(2*d+.57,24):
                    bar((xe,y+u,h+.184),(cx,y+u,high+.184),.126,.096,p.copper)
        box(cx,y,high+.086,.33,2*d+1.08,.22,p.copper)
        box(cx,y-d-.18,h-.25,2*e,.58,.27,p.bronze)
        if not p.lod:
            for t in (-1,1):
                xx=cx+t*e*.70
                cyl(xx,y-d-.126,0,.105,h,p.silver,seg=10)

def market(i,lod,w,d,n,step):
    p=Palette(lod)
    leaf=mat('market_pine','#23614d')
    berries=(mat('mandarin','#c97516'), mat('persimmon','#be4129'),
             mat('lime','#8fa94b'))
    tone=(leaf,p.brick,p.copper)[i-1]
    z=n*step
    front=-d/2+2.06
    rear=d/2-.83
    y=(front+rear)/2
    b=(rear-front)/2
    a=w/2-.55
    r=1.95 if i==2 else .34

    def shape(g):
        if i==2: return rrect(0,y,a+g,b+g,r+g,(5,2,1)[lod])
        return chamfer_rect(0,y,a+g,b+g,r+.5*g)
    slab(shape(0),0,step,p.stone if i!=2 else p.sand)
    slab(shape(.093),0,.36,p.cap)
    # 购物区一面落地玻璃。两侧为分区生鲜架，中间单独留自动门。
    width=2*(a-r-.135)
    dw=(3.72,4.25,5.09)[i-1]
    edge=front-.04
    box(0,edge,.16,width,.15,3.14,p.dark)
    if lod<2:
        service(p,a,y,rear,b)
        for s in (-1,1):
            side=(width-dw)*.50
            ctr=s*(dw+side)*.50
            nr=round(side/1.25)
            for j,u in enumerate(spans(side,nr)):
                xx=ctr+u
                box(xx,edge-.077,.36,side/nr-.055,.078,2.79,p.clear if j%3 else p.pale)
                if not lod:
                    box(xx-side/(nr*2),edge-.136,.18,.065,.107,3.15,p.ink)
                    box(xx,edge-.14,1.32,side/nr-.18,.033,.12,p.lit)
                    box(xx,edge-.141,2.21,side/nr-.04,.038,.065,p.silver)
                    box(xx,edge-.142,.34,side/nr,.064,.14,p.silver)
            if i==2:
                for j in range(5):
                    theta=.5*pi*(j+.5)/5
                    xx=s*(a-r+(r+.064)*cos(theta))
                    yy=front+r-(r+.064)*sin(theta)
                    box(xx,yy,.34,.14,.601,2.87,p.green,-theta*s)
        if lod==1:
            for s in (-1,1):
                for u in spans(1.21*b,3):
                    box(s*(a+.12),y+u,2.77,.43,.37*b,.135,p.sand)
                    box(s*(a+.08),y+u,1.70,.21,.35*b,.098,p.bronze)
                box(a*.65*s,rear+.1,2.91,a*.36,.23,.63,p.dark)
            for j in range(4):
                box(0,rear+.10,.28+j*.76,3,.14,.54,p.silver)
    else:
        box(0,rear,.02,3.24,.125,3.17,p.ink)
        for s in (-1,1):
            box(s*a,y,1.74,.142,1.18*b,1.07,p.dark)
    doorway(p,0,edge-.095,dw,2.98)
    awning(p,0,edge-.12,width,1.53,tone)
    # 中心保留通行间距。二号、三号沿侧窗增加外摆，远景合为完整色块。
    carts=(2,2,3)[i-1]
    for s in (-1,1):
        if lod==2:
            box(s*width*.322,edge-1.04,0,2.02*carts,.78,.94,p.bronze)
        else:
            for j in range(carts):
                x=s*(dw*.5+1.30+(width*.5-dw*.5-2.54)*j/(carts-1))
                fruit_cart(p,x,edge-1.03,(j+i+s)%3,berries)
    h1=1.19 if i!=3 else 1.53
    sign_w=(min(width*.77,8.37), min(width*.72,9.2), min(width*.42,11.2))[i-1]
    if i==1:
        # 一层平街铺，浅绿色通长灯槽和高位设备围挡。
        slab(shape(.191),step-.83,step+.13,leaf)
        slab(shape(.29),step+.13,step+.29,p.sand)
        box(0,y,step+.28,w*.83,b*1.44,.08,p.cap)
        if lod<2:
            for s in (-1,1):
                box(s*a,y,step+.30,.17,b*1.97,.35,p.sand)
                box(0,y+s*b,step+.30,2*a,.17,.35,p.sand)
            for j in range(2):
                box(-3.51,y-.78+j*1.48,step+.36,4.35,1.37,.16,p.dark)
                if not lod:
                    for k in spans(4.35,9):
                        box(-3.51+k,y-.78+j*1.48,step+.515,.029,1.37,.026,p.silver)
        machinery(p,2.45,y+.40,step+.36,3)
    elif i==2:
        # 二层转角超市，弧形带窗、红砖上沿和偏心楼梯间。
        slab(shape(.17),step-.91,step+.13,p.brick)
        slab(shape(.36),step+.12,step+.32,p.sand)
        slab(shape(.01),step+.32,z,p.brick)
        slab(shape(.17),step+.91,z-.87,p.blue)
        slab(shape(.30),z-.19,z+.16,p.sand)
        box(a*.39,y+.27*b,z+.16,.57*a,.62*b,1.56,p.brick)
        box(a*.39,y+.27*b,z+1.72,.61*a,.68*b,.22,p.white)
        if lod<2:
            for f in faces(shape(.17)):
                for u in spans(f.w,max(1,round(f.w/(1.62 if not lod else 2.71)))):
                    f.panel(u,.04,step+.81,.12,.24,step-1.53,p.white)
                    if not lod:
                        f.panel(u+.17,.077,step+.96,.10,.17,step-1.89,p.bronze)
            if not lod:
                for a0 in (.78,step-.97):
                    slab(shape(.265),step+a0,step+a0+.11,p.stone)
                for xx in spans(a*.55,11):
                    box(a*.39+xx,y-.05*b,z+.33,.15,.18,1.20,p.ink)
            machinery(p,-a*.45,y+.27*b,z+.16,3)
    else:
        slab(shape(.22),step-2.08,step-.97,p.copper)
        slab(shape(.29),step-.18,step,p.bronze)
        clerestory(p,a,b,y,z)
        if not lod:
            for u in spans(width,21):
                box(u,front-.11,z-1.00,width/21-.25,.25,.63,p.blue)
                box(u,front-.20,z-.51,width/21-.25,.13,.058,p.lit)
    market_sign(p,0,front-.31,3.30,sign_w,h1,i,tone)
    if not lod:
        for s in (-1,1):
            # 两侧小灯箱与悬挂式营业灯。
            xx=s*(width+sign_w)*.25
            box(xx,front-.28,3.67,(width-sign_w)*.29,.24,.19,p.lit)
            cyl(xx,front-.84,2.55,.138,.36,p.lit,seg=10,r2=.23)
            cyl(xx,front-.84,2.91,.046,.36,p.ink,seg=8)

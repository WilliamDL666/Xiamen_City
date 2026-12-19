"""湖里旧厂房钢构与浅色墙面、火炬园窗带。厂房样本按工业地块尺度重新组合。
红色门架的参考见 https://www.thepaper.cn/newsDetail_forward_15798134
装卸缓冲胶、门封和月台是建筑构件，园区货车和独立设备留给配套。"""
import math
from lib import box as B, bar, cyl, mat, glass, bevel

def palette(l):
    global wall,base,steel,blue,red,trim,glass1,glass2,sign,shade,roof,alum
    wall=bevel(mat('shell','#e5dfd1'),.052 if l==0 else 0)
    base=mat('concrete','#a6aaa6')
    steel=mat('iron','#3d4b55')
    blue=mat('portal','#326687')
    red=mat('oxide','#b6503b')
    trim=mat('trim','#f5f2e9')
    glass1=glass('day','#618ba2')
    glass2=mat('evening','#9fc6d2',glass=True,lit=True)
    sign=mat('safety','#efb743')
    shade=mat('shadow','#28343d')
    roof=mat('zinc','#748da1')
    alum=mat('alloy','#cbd2d2')

def course(N,W):
    for i in range(N):
        yield W*((i+.5)/N-.5)

def dock(x,y,z,l,w=3.6,h=4.2,d=1.6,m=None):
    m=m or blue
    B(x,y-.08,z,w+.42,.24,h+.32,shade)
    B(x,y-.23,z+.05,w,.09,h-.05,base)
    B(x,y-d/2,z+h+.3,w+.85,d,.19,m)
    if l==2: return
    B(x,y-.29,z+h*.61,w-.2,.1,.42,glass1)
    for s in [-1,1]:
        a=x+s*(w/2+.04)
        B(a,y-.26,z,.2,.38,h+.25,m)
        B(a,y-.49,z,.2,.1,1.01,sign)
        bar((a,y-.35,z+h-.48),(a,y-d+.08,z+h+.32),.09,.1,steel)
        if l==0:
            for k in range(3):
                B(a,y-.55,z+.08+.32*k,.2,.03,.13,shade)
            B(a,y-.64,z,.18,.2,.25,steel)
            cyl(a,y-.64,z+.25,.075,.65,sign,10)
            B(a,y-.34,z+h+.03,.28,.22,.18,trim)
    if l==0:
        for k in range(1,19):
            if abs(k/20-.61)>.07: B(x,y-.284,z+h*k/20,w,.04,.034,alum)
        for a in course(5,w-.18):
            B(x+a,y-.35,z+h*.61,.065,.038,.43,steel)
        for q in course(9,w+.75):
            B(x+q,y-d*.5,z+h+.49,.035,d,.025,alum)
        B(x,y-.38,z+.08,w,.12,.13,steel)
        B(x,y-.405,z+h-.26,.93,.085,.34,sign)

def ribbon(x,y,z,w,h,side,n,l,vertical=False,silver=False):
    def build(t,out,dz,a,b,c,m):
        if vertical: B(x+side*out,y+t,z+dz,b,a,c,m)
        else: B(x+t,y+side*out,z+dz,a,b,c,m)
    build(0,.045,0,w,.12,h,glass2 if silver else glass1)
    if l==2: return
    for dz in [0,h]: build(0,.14,dz,w+.14,.23,.088,trim)
    if l==1: n=max(1,n//3)
    for i in range(n+1):
        build((i/n-.5)*w,.14,0,.091,.12,h,steel if i%3==0 else alum)
    if l==0:
        build(0,.136,h*.67,w,.082,.065,alum)
        for i in range(1,n*2,2):
            t=(i/(n*2)-.5)*w
            build(t,.121,.05,.044,.064,h*.65,trim)
            if i%6==1:
                build(t,.111,h*.7,w/n-.1,.028,h*.27,glass1 if silver else glass2)

def condenser(x,y,z,l,r=1):
    B(x,y,z,2.4*r,1.6*r,1.48*r,base)
    if l==2: return
    B(x,y,z+1.4*r,2.55*r,1.75*r,.14,alum)
    cyl(x,y,z+1.54*r,.65*r,.09,steel,16 if not l else 8)
    if l==0:
        for i in range(8):
            B(x,y,z+1.54*r+.105,1.2*r,.05*r,.04,roof,i*math.pi/8)
        for i in range(6):
            B(x,y-.811*r,z+(.25+.17*i)*r,2.15*r,.047,.087*r,steel)

def shed(w,d,y,l,combo=False):
    # 连续锯齿天窗。高侧为采光带，低侧设排水檐沟。
    H=8.25 if not combo else 9.8
    N=3 if not combo else 5
    gap=w/N
    front=y-d/2
    B(0,y,0,w,d,H,wall)
    B(0,y,.03,w+.19,d+.19,1.02,base)
    for i in range(N):
        a=-w/2+gap*i
        b=a+gap
        p=H+gap*.32
        bar((a-.13,y,p+.04),(b+.08,y,H+.04),d+.66,.24,roof)
        B(a,y,H,.14,d,p-H,glass2)
        for s in [-1,1]:
            # 山墙沿坡度分片，用实体构造门式钢架。
            Y=y+s*d*.5
            count=[14,5,2][l]
            for u in range(count):
                B(a+gap*(u+.5)/count,Y,H,gap/count+.002,.15,(p-H)*(1-(u+.5)/count),alum)
            bar((a,Y+.2*s,p),(b,Y+.2*s,H),.18,.25,blue)
            B(a,Y+.18*s,.05,.26,.29,p-.01,blue)
            if l==0:
                for j in (1,2,3):
                    t=j*.18
                    B(a+gap*t,Y+.14*s,H,.101,.12,(p-H)*(1-t),trim)
        if l!=2:
            for Y in course(8 if not l else 4,d):
                B(a-.08,y+Y,H,.17,.09,p-H,trim)
            B(a,y,p-.06,.27,d+.67,.17,trim)
            B(b,y,H-.09,.31,d+.52,.18,blue)
        if l==0:
            for j in range(14):
                t=(j+.5)/14
                B(a+gap*t,y,H+(p-H)*(1-t)+.147,.041,d+.51,.042,alum)
    for s in [-1,1]:
        x=s*w/2
        ribbon(x,y,H-2.38,d-.42,1.68,s,10,l,True)
        if l!=2:
            for Y in course(5,d):
                B(x+.09*s,y+Y,.04,.18,.17,H-.06,blue)
                if not l:
                    ribbon(x,y+Y+d*.091,2,d*.15,1.4,s,3,l,True)
        if l==0:
            for Y in [-d/2+.4,d/2-.4]:
                cyl(x+.26*s,y+Y,.03,.083,H-.06,alum,8)
                for h in [1,4,7]: B(x+.18*s,y+Y,h,.38,.24,.075,steel)
    if combo:
        # 厂区后勤出口，门扇带高位视窗、导轨、消火栓箱和壁灯
        rear = y+d/2
        for i,X in enumerate(course(N,w)):
            if i in (1,3):
                B(X,rear+.09,0,4.65,.23,5.12,steel)
                B(X,rear+.21,.08,4.19,.15,4.86,base)
                B(X,rear+.79,5.13,5.37,1.76,.24,blue)
                if not l:
                    for j in range(1,23):
                        if j not in [14,15,16]: B(X,rear+.295,j*.213,4.16,.048,.039,alum)
                    B(X,rear+.307,3.04,4.05,.05,.47,glass1)
                    for u in course(5,4.04):
                        B(X+u,rear+.35,3.03,.065,.06,.52,alum)
                    for t in [-1,1]:
                        B(X+t*2.2,rear+.28,0,.26,.37,5,blue)
                        bar((X+t*2.2,rear+.31,4),(X+t*2.2,rear+1.53,5.18),.11,.11,steel)
                        B(X+t*2.65,rear+.14,3.9,.46,.34,.19,trim)
            elif l<2:
                ribbon(X,rear,2.1,gap*.73,2.18,1,5,l)
                B(X+gap*.42,rear+.11,.55,.6,.35,.86,red)
    for s in [-1,1]:
        ribbon(0,y+s*d/2,H-2.34,w-.4,1.48,s,N*4,l,silver=True)
        B(0,y+s*(d/2+.13),H-.28,w+.5,.28,.31,blue)
        if l==0:
            for j in course(N*9,w):
                B(j,y+s*(d/2+.06),H-3.37,.05,.09,.96,base)
    if not combo:
        for j in course(N,w): dock(j,front,0,l,w=gap*.61)
        if l!=2:
            for j in course(N,w): ribbon(j,y+d/2,2.5,gap*.8,1.75,1,5,l)
        B(w/2,front-.16,0,.25,.29,H,blue)

def standard(w,d,l):
    Y=-d/2
    B(0,0,0,w,d,20.5,wall)
    B(0,0,0,w+.15,d+.14,1.07,base)
    for j in range(5):
        z=j*4.1
        B(0,0,z+3.79,w+.53,d+.51,.31,alum)
        for s in [-1,1]:
            ribbon(w/2*s,0,z+1.07,d-.74,2.22,s,7,l,True)
            if j or s==1:
                ribbon(0,d/2*s,z+1.07,w-1.1,2.22,s,12,l,silver=j%3==0)
    for a in [-.34,0,.34]:
        dock(w*a,Y,0,l,w=4,h=3.22,d=2.2,m=red)
    # 后偏左的外置货梯井和前侧封闭楼梯间。
    for s,x,y in [(1,-w*.27,d/2+.9),(-1,w*.195,Y-.67)]:
        B(x,y,0,3.2,2.7,22.9,red if s>0 else base)
        B(x,y,22.85,3.65,3.14,.36,trim)
        if s==1: B(x,y+1.39,.03,2.4,.12,3.68,steel)
        for j in range(5):
            if j or s<0: ribbon(x,y+1.35*s,.48+j*4.1,1.58,3.34,s,2,l)
        for a in [-1,1]:
            B(x+1.46*a,y+1.36*s,.02,.28,.21,22.76,red)
    for s in [-1,1]:
        B(0,s*d/2,20.49,w+.17,.17,.72,trim)
        B(s*w/2,0,20.5,.17,d,.72,trim)
        if l!=2:
            for a in [-1,1]:
                cyl(s*(w/2+.12),a*(d/2-.3),.12,.084,20.92,alum,8)
                if not l:
                    for z in range(2,21,3): B(s*(w/2+.14),a*(d/2-.3),z,.34,.2,.11,blue)
            for i in range(3):
                condenser(w*.25*(i-1),s*2.2,20.5,l,.87)
    if l==0:
        for x in course(6,w):
            for j in range(4): B(x,Y-.19,4.1+j*4.1,.18,.19,3.89,trim)
        for i in [-1,1]: B(0,i*.67,20.55,w*.84,.21,.16,roof)

def depot(w,d,l):
    Y=-d/2
    B(0,0,0,w,d,9.2,wall)
    B(0,0,0,w+.24,d+.21,1.32,base)
    B(0,0,8.35,w+.18,d+.21,.65,red)
    for c in [-w*.25,w*.25]:
        for s in [-1,1]:
            bar((c,0,10.98),(c+s*(w/4+.32),0,9.2),d+.68,.24,alum)
            for side in [-1,1]:
                for j in range([12,6,3][l]):
                    B(c+s*w/4*(j+.5)/[12,6,3][l],side*d/2,9.2,w/4/[12,6,3][l],.22,1.78*(1-(j+.45)/[12,6,3][l]),base)
                bar((c,side*(d/2+.32),10.98),(c+s*(w/4+.32),side*(d/2+.32),9.2),.13,.31,red)
            if l==0:
                for t in course(18,d): bar((c,t,11.12),(c+s*w/4,t,9.37),.054,.06,roof)
            bar((c,0,11.148),(c+s*w/4,0,9.39),1.24,.06,glass2)
    B(0,Y-1.54,0,w,3.15,1.16,base)
    B(0,Y-1.54,1.16,w+.06,3.23,.16,trim)
    B(0,Y-2.2,5.85,w+.34,4.55,.31,red)
    B(0,Y-2.24,6.16,w+.17,4.35,.09,alum)
    for a in course(5,w):
        dock(a,Y,1.32,l,3.36,3.91,1.9,steel)
        B(a,Y-2.29,1.32,2.95,1.65,.044,steel)
        if l!=2:
            for s in [-1,1]:
                B(a+1.61*s,Y-3.23,.3,.26,.22,.87,shade)
                B(a+1.61*s,Y-3.36,.74,.265,.055,.25,sign)
            bar((a-2.29,Y-.18,4.03),(a-2.29,Y-4.31,5.89),.13,.15,steel)
            ribbon(a,Y,7.05,4.23,.84,-1,4,l)
            ribbon(a,-Y,6.98,4.23,.84,1,4,l)
    for s in [-1,1]:
        for t in course(6,d): B(s*(w/2+.08),t,0,.19,.23,9.25,base)
        if l==0:
            for t in course(43,d): B(s*(w/2+.03),t,1.44,.087,.067,6.91,alum)
            for t in course(5,d): ribbon(s*w/2,t,6.7,2.3,.96,s,3,l,True)
        if l!=2:
            B(s*(w/2+.07),-d*.32,.02,.15,1.25,2.55,red)
            B(s*(w/2+.36),-d*.32,2.69,.85,1.67,.16,steel)

def labs(w,d,l):
    # 前侧研发楼与后侧生产线用红色钢桁架连廊连接，连廊下让出穿行空间。
    front=-d*.5
    width=w*.88
    h=17.6
    B(0,front+5.3,0,width-1,9.5,4.4,shade)
    B(0,front+5.3,4.4,width,10.6,13.2,wall)
    for j in range(4):
        z=j*4.4
        for s in [-1,1]:
            ribbon(0,front+5.3+s*(5.3 if j else 4.75),z+.46,width-(.45 if j else 1.22),3.44,s,15,l,silver=j==2)
            ribbon((width/2-(0 if j else .5))*s,front+5.3,z+.46,9.76,3.44,s,6,l,True)
        B(0,front+5.3,z+4.12,width+.56,11.13,.37,trim)
    for x in course(9,width):
        B(x,front+.06,0,.32,.76,h+.1,red if abs(x)<width*.2 else alum)
    B(0,front+5.3,h+.1,width+.71,11.29,.51,steel)
    B(0,front+6,h+.51,width*.34,5.5,2.88,base)
    for s in [-1,1]:
        B(s*4,front-1.64,0,.29,3.9,4.5,red)
        B(s*6.1,front+12.6,4.5,4.1,5.8,3.83,glass1)
        for z in [4.35,8.22]: B(s*6.1,front+12.6,z,4.33,5.8,.22,red)
        if l!=2:
            for a in [-1,1]:
                for j in range(3):
                    x=s*6.1+a*2.1
                    y=front+10.48+j*1.47
                    bar((x,y,4.56 if j%2==0 else 8.3),(x,y+1.48,8.3 if j%2==0 else 4.56),.15,.13,red)
            for i in range(3): condenser(s*width*.34,front+2.5+i*2.86,h+.62,l)
        B(s*2.21,front+.13,0,.22,.94,3.8,trim)
    B(0,front-1.63,4.13,8.3,4.09,.52,red)
    if not l:
        for x in course(14,8): B(x,front-1.77,4.65,.045,3.68,.054,trim)
        for x in course(22,width*.34): B(x,front+3.2,h+.75,.065,.18,2.54,steel)
    shed(w,d-14.75,7.375,l,True)
    for x in course(4,w): dock(x,front+14.75,0,l,4,4,1.8)
    for x in [-w*.25,w*.25]:
        cyl(x,d*.28,10,1.05,4.2,alum,14 if not l else 8)
        cyl(x,d*.28,14.2,1.21,.3,blue,14 if not l else 8)

def plant(style,w,d,lod):
    palette(lod)
    if style==1: shed(w,d,0,lod)
    if style==2: standard(w,d,lod)
    if style==3: depot(w,d,lod)
    if style==4: labs(w,d,lod)

"""厦门住宅类型楼。正面沿 -Y，单位米。室外附属物由小区布置阶段另配。
01  五缘湾央墅和厦门法式独栋，参考浅色石材、成组窗套和山花
    https://www.kinpan.com/kinpanto/bookpics_201603310950370937500febc02fe39
    https://www.sohu.com/a/586312144_121123882
02  参考鼓浪屿番婆楼照片的拱廊、花砖、四坡屋面，缩成两层类型楼
    https://www.sohu.com/a/887040875_100199564
03  参考环岛路与曾山的海景露台，组合悬挑白色楼板、休憩家具及木格栅
    https://gs.ctrip.com/html5/you/travels/21/4044297.html
    https://hotels.ctrip.com/hotels/120783632.html
"""
from math import cos, sin, pi
from lib import box, bar, mat, glass, loft, cyl, sph, bm_of


def panel(points, m):
    bm = bm_of(m)
    bm.faces.new([bm.verts.new(p) for p in points])


def section(shape, x, y, z, dy, m):
    """沿房屋纵深挤出石山花。"""
    a = [(x+u,y,z+h) for u,h in shape]
    b = [(u,y+dy,v) for u,_,v in a]
    panel(a,m)
    panel(b[::-1],m)
    for i in range(len(a)):
        panel((a[i-1],b[i-1],b[i],a[i]),m)


def palette(lod):
    p = Villa()
    p.lod, p.full, p.mid = lod, lod == 0, lod < 2
    for name,c in dict(
            stone='#ebdbbc', ivory='#f8f3e6', cream='#decaac', sill='#c6b393',
            bronze='#433d3a', slate='#42536a', lead='#738797', oak='#925538',
            gold='#c78f44', moss='#507044', green='#769852', linen='#d8d4c5',
            terracotta='#c25a39', brick='#a14732', jade='#3a7766').items():
        setattr(p,name,mat('xm_villa_'+name,c))
    p.sky = glass('xm_villa_sky','#5786a4')
    p.shadow = glass('xm_villa_shadow','#365368')
    p.warm = mat('xm_villa_amber','#f5d1a0',lit=True)
    return p


class Villa:
    def wall(self,x,y,s=-1,side=False):
        return Wall(self,x,y,s,side)

    def hip(self,x,y,z,w,d,rise,red=False,mansard=False):
        """厦门洋楼的坡瓦屋面与法式别墅的折线屋顶。"""
        def pts(hx,hy):
            return [(x+sx*hx,y+sy*hy) for sx,sy in ((-1,-1),(1,-1),(1,1),(-1,1))]
        body,trim = (self.terracotta,self.brick) if red else (self.slate,self.lead)
        a,b=w/2,d/2
        c,e=(a*.69,b*.58) if mansard else (max(.1,a-b*.77),.105)
        rings=[(pts(a,b),z),(pts(c,e),z+rise)]
        if mansard:
            rings.append((pts(c*.77,e*.67),z+rise+.34))
        loft(rings,body)
        box(x,y,z-.13,w,d,.13,self.sill if red else trim)
        if not mansard:
            box(x,y,z+rise,c*2+.21,.246,.112,trim)
        if self.mid:
            for (u,v),(s,t) in zip(pts(a,b),pts(c,e)):
                bar((u,v,z+.029),(s,t,z+rise+.055),.143,.102,trim)
            if mansard:
                box(x,y,z+rise-.01,c*2+.14,e*2+.14,.095,trim)
        if self.full:
            # 每条瓦垄都止于脊线，避免穿过翼角。
            for sw,sd,tw,td,flag in ((a,b,c,e,False),(b,a,e,c,True)):
                count=round(sw/(.19 if red else .42))
                for i in range(1-count,count):
                    u=sw*i/count
                    frac=min(1,(sw-abs(u))/(sw-tw))
                    for sign in (-1,1):
                        v,t=sign*sd,sign*(sd+(td-sd)*frac)
                        p,q=(x+u,y+v,z),(x+u,y+t,z+rise*frac)
                        if flag:
                            p,q=(x+v,y+u,z),(x+t,y+u,z+rise*frac)
                        bar(p,q,.054,.063,trim)

    def steps(self,x,y,z,w,n):
        if self.mid:
            for i in range(n):
                box(x,y-(i+.5)*.325,0,w+i*.085,.325,z*(1-i/n),self.cream)
        else:
            box(x,y-n*.16,0,w+.12,n*.32,z*.56,self.cream)

    def planter(self,x,y,z,w):
        if not self.mid:
            return
        box(x,y,z,w,.56,.42,self.linen)
        box(x,y,z+.414,w-.06,.494,.28,self.moss)
        if self.full:
            count=max(3,round(w/.43))
            for i in range(count):
                sph(x+w*((i+.5)/count-.5),y+.078*cos(4*i),z+.67,.226,
                    self.green if i%3 else self.moss,seg=7,sz=.77+.23*sin(i*5))


class Wall:
    def __init__(self,p,x,y,s,side):
        self.p,self.x,self.y,self.s,self.side=p,x,y,s,side

    def at(self,u,v,z):
        if self.side:
            return (self.x+v*self.s,self.y+u,z)
        return (self.x+u,self.y+v*self.s,z)

    def slab(self,u,v,z,w,d,h,m):
        box(*self.at(u,v,z), w,d,h,m,pi/2 if self.side else 0)

    def pane(self,u,v,z,w,h,m):
        pts=[self.at(u+a*w/2,v,z+b*h) for a,b in ((-1,0),(1,0),(1,1),(-1,1))]
        if self.s != (1 if self.side else -1):
            pts.reverse()
        panel(pts,m)

    def arch(self,u,v,z,r,w,d,col,solid=False,trim=False):
        """实心半圆玻璃、石拱带或连续外廊的楣墙。"""
        p=self.p
        n=12 if p.full else (5 if p.mid else 4)
        arc=[(cos(i*pi/n),sin(i*pi/n)) for i in range(n+1)]
        if solid:
            verts=[self.at(u+r*x,v,z+r*y) for x,y in arc]
            if self.s != (1 if self.side else -1):
                verts.reverse()
            panel(verts,col)
            return
        if not p.mid:
            if trim:
                self.slab(u,v,z+r-.12,2*r,d,.12,col)
            return
        bm=bm_of(col)
        def outline(x,y):
            a,b=u+r*x,z+r*y
            c,e=(a,z+r+w) if trim else (u+(r+w)*x,z+(r+w)*y)
            return [bm.verts.new(pt) for pt in (self.at(a,v,b),self.at(c,v,e),
                                                 self.at(c,v-d,e),self.at(a,v-d,b))]
        prev=None
        for x,y in arc:
            row=outline(x,y)
            if prev is None:
                bm.faces.new(row[::-1])
            else:
                for k in range(4):
                    bm.faces.new([prev[k-1],row[k-1],row[k],prev[k]])
            prev=row
        bm.faces.new(prev)

    def window(self,u,z,w,h,i,kind='stone',arch=False):
        p=self.p
        modern=kind=='modern'
        r=w/2
        a=h-r if arch else h
        color=p.warm if i%7==0 else (p.sky if i%3 else p.shadow)
        self.pane(u,.035,z,w,a,color)
        if arch:
            self.arch(u,.035,z+a,r,0,0,color,solid=True)
            self.arch(u,.187,z+a,r,.136,.199,p.ivory)
        if not p.mid:
            return
        self.slab(u,.072,z-.089,w+.21,.184,.11,p.bronze if modern else p.ivory)
        if not p.full:
            if w>1.66:
                self.slab(u,.068,z,.075,.073,a,p.bronze)
            return
        frame=p.bronze if modern else p.ivory
        if not arch:
            self.slab(u,.054,z+h-.06,w+.18,.157,.109,frame)
        for sign in (-1,1):
            self.slab(u+sign*(w/2+.046),.064,z,.106,.172,a,frame)
        if p.full:
            if arch:
                for angle in (pi/4,pi/2,3*pi/4):
                    bar(self.at(u,.072,z+a), self.at(u+r*cos(angle),.072,z+a+r*sin(angle)),
                        .041,.043,p.bronze)
                self.slab(u,.161,z+h-.056,.216,.139,.233,p.cream)
            if kind=='stone':
                self.slab(u,.118,z-.18,w+.39,.247,.11,p.sill)
                if not arch:
                    self.slab(u,.108,z+h+.041,w+.35,.244,.118,p.cream)
            nos=max(2,round(w/(1.18 if modern else .63)))
            for k in range(1,nos):
                self.slab(u+w*(k/nos-.5),.068,z,.052,.093,a,p.bronze)
            for off in ((a-.046,a*.73) if arch else (a*.78,)):
                self.slab(u,.079,z+off,w,.072,.053,p.bronze)

    def garage(self,u,w,z=0):
        p=self.p
        self.slab(u,.051,z,w,.125,2.77,p.oak)
        if p.mid:
            for s in (-1,1):
                self.slab(u+s*(w/2+.11),.084,z,.213,.213,2.75,p.sill)
            self.slab(u,.118,z+2.73,w+.535,.281,.235,p.ivory)
            self.pane(u,.126,z+1.77,w-.15,.32,p.shadow)
        if p.full:
            for i in range(9):
                self.pane(u,.129,z+.076+i*.314,w,.04,p.bronze)
            for i in range(1,6):
                self.slab(u+w*(i/6-.5),.154,z+1.78,.083,.046,.31,p.oak)
            for s in (-1,1):
                self.slab(u+s*(w*.5+.113),.219,z+2.02,.118,.09,.323,p.warm)
            self.slab(u,.149,z+.481,.256,.072,.073,p.bronze)

    def baluster(self,u,v,z,w,stone=False):
        p=self.p
        rail=p.ivory if stone else p.bronze
        self.slab(u,v,z+.878,w,.139,.127,rail)
        if not p.mid:
            return
        self.slab(u,v,z+.045,w,.125,.1,rail)
        if not p.full:
            self.pane(u,v+.037,z+.11,w,.793,p.cream if stone else p.jade)
            return
        n=max(2,round(w/(.352 if stone else .28)))
        for i in range(n):
            a=u+((i+.5)/n-.5)*w
            self.slab(a,v,z+.129,.094 if stone else .052,.101,.755,rail)
            if p.full and stone:
                self.slab(a,v,z+.236,.152,.15,.294,p.cream)
                self.slab(a,v,z+.721,.147,.146,.087,p.ivory)


def limestone(p,w,d):
    """暖白双翼与两层通高门廊，主屋折线蓝灰屋顶，前后有山花和老虎窗。"""
    hy=d/2
    ht=8.24
    a=w*.353
    wing=(w-a)/2
    side=(a+wing)/2
    y=-hy+1.95
    box(0,.975,0,w,d-1.95,ht,p.stone)
    front=p.wall(0,y)
    back=p.wall(0,hy,1)
    for s in (-1,1):
        x=side*s
        box(x,-hy+.981,0,wing,1.97,ht,p.stone)
        f=p.wall(x,-hy-.004)
        f.slab(0,.032,0,wing,.087,.415,p.sill)
        if s>0:
            f.garage(0,wing-.971)
        else:
            for i in (-1,1):
                f.window(i*wing*.207,.665,1.494,2.765,4+i,arch=True)
        f.window(0,4.47,wing*.563,2.79,1+s,arch=False)
        f.slab(0,.327,4.097,wing*.738,.803,.206,p.ivory)
        f.baluster(0,.641,4.301,wing*.71,True)
        if p.mid:
            for edge in (-1,1):
                f.slab(edge*(wing/2-.24),.11,.31,.419,.315,7.382,p.ivory)
                f.slab(edge*wing*.346,.364,4.26,.171,.69,1.04,p.stone)
                if p.full:
                    for j in range(14):
                        f.slab(edge*(wing/2-.22),.155,.5+j*.501,.456,.282,.094,p.cream)
        # 门廊双柱和石鼓墩
        for off in (-.309,.309):
            xx=s*(a/2-.613)+off
            box(xx,-hy+.019,.417,.591,.59,.691,p.cream)
            cyl(xx,-hy+.019,1.101,.232,6.265,p.ivory,(12,8,5)[p.lod],r2=.201)
            if p.mid:
                for z,r in ((1.066,.291),(1.218,.262),(7.219,.285)):
                    cyl(xx,-hy+.019,z,r,.126,p.stone,11 if p.full else 6)
                box(xx,-hy+.019,7.349,.598,.595,.31,p.ivory)
        wall=p.wall(s*w/2,0,s,True)
        for j in range(2):
            for i in (-1,0,1):
                wall.window(i*d*.319,.677+4.014*j,1.59,2.624,i+j+s,arch=(i==0 and j==0))
            for k in (1,3):
                back.window(s*k*w*.105,.702+4.01*j,1.91,2.657,s+k+3*j,arch=j==0)
        if p.full:
            for k in (-1,1):
                wall.slab(k*(hy-.236),.085,.071,.483,.22,7.675,p.ivory)
            wall.slab(0,.066,.012,d,.146,.443,p.sill)
        front.window(s*1.011,4.55,1.52,2.42,4+s)
        back.window(s*w*.441,4.692,1.08,2.3,s+3)
    front.window(0,.453,2.672,3.22,0,arch=True)
    front.slab(0,.952,4.062,a,1.92,.226,p.ivory)
    front.baluster(0,1.611,4.289,a-2.11)
    box(0,-hy+.621,0,a,2.731,.438,p.ivory)
    p.steps(0,-hy-.743,.442,a-1.92,3)
    back.window(0,.476,2.51,2.89,4)
    back.window(0,4.823,3.03,2.336,7)
    if p.full:
        for i in (-1,1):
            front.slab(i*.621,.109,.447,1.195,.121,1.794,p.oak)
            front.slab(i*.621,.174,.618,.879,.102,1.312,p.bronze)
            front.slab(i*.621,.22,.689,.742,.114,1.175,p.oak)
            front.slab(i*.16,.223,1.32,.053,.091,.296,p.gold)
            front.slab(i*1.852,.255,2.351,.269,.28,.521,p.warm)
            for top in (2.29,2.85):
                front.slab(i*1.852,.255,top,.32,.31,.064,p.bronze)
    # 腰带绕过门廊凹口，屋面檐线连续。
    if p.mid:
        for z,th,out,m in ((3.957,.178,.165,p.cream),(4.137,.121,.196,p.ivory)):
            box(0,.986,z,w+out,d-1.955+out,th,m)
            for s in (-1,1):
                box(s*side,-hy+.961,z,wing+out,1.974+out,th,m)
    for z,th,out,m in ((7.648,.293,.26,p.cream),(7.947,.368,.573,p.ivory)):
        box(0,0,z,w+out,d+out,th,m)
    p.hip(0,0,8.44,w+.77,d+.79,1.992,mansard=True)
    # 主山花
    section([(-a*.566,0),(a*.566,0),(0,1.7)],0,-hy-.623,8.299,2.46,p.ivory)
    if p.mid:
        section([(-a*.413,0),(a*.413,0),(0,1.14)],0,-hy-.663,8.484,.075,p.cream)
        for s in (-1,1):
            bar((s*a*.592,-hy-.631,8.331),(0,-hy-.631,10.06),.264,.151,p.ivory)
        box(0,-hy-.323,8.216,a*1.18,.904,.192,p.ivory)
        cyl(0,-hy-.622,8.98,.383,.139,p.ivory,14,axis='Y')
        cyl(0,-hy-.72,8.98,.281,.082,p.gold,12,axis='Y')
    if p.full:
        for s in (-1,1):
            for j in range(-20,21):
                box(j*w/42,s*(hy+.143),7.841,.172,.187,.127,p.ivory)
        for j in (-1,1):
            box(j*w*.368,d*.159,9.114,.682,.796,2.26,p.stone)
            box(j*w*.368,d*.159,11.261,.91,.989,.192,p.cream)
    for s in (-1,1):
        for sign in (-1,1):
            y0=sign*(hy-.57)
            x0=s*side*.939
            box(x0,y0-sign*.512,8.464,1.739,1.137,1.205,p.stone)
            p.wall(x0,y0+sign*.0565,sign).window(0,8.611,1.225,.915,2)
            section([(-1.014,0),(1.014,0),(0,.644)],x0,
                    y0+sign*.268,9.664,-sign*1.897,p.slate)


def arcade(p,w,d):
    """闽南红砖洋楼。两面贯通外廊，侧院车库独立低檐。"""
    bay=w/5
    ht=4.041
    hy=d/2
    recess=1.84
    front=p.wall(0,-hy)
    rear=p.wall(0,hy,1)
    box(0,recess/2,0,w,d-recess,ht*2,p.brick)
    box(0,0,0,w+.19,d+.2,.426,p.sill)
    p.steps(0,-hy-.105,.431,bay*1.072,3)
    # 右侧车库与二层小露台
    gw=3.922
    gx=w/2+gw/2
    gy=d*.134
    gd=d*.645
    box(gx,gy,0,gw,gd,ht,p.terracotta)
    box(gx,gy,ht-.096,gw+.19,gd+.22,.215,p.ivory)
    p.wall(gx,gy-gd/2).garage(0,3.08)
    p.wall(gx,gy+gd/2,1).window(0,1.1,2.161,1.604,3,'wood')
    p.wall(w/2+gw,gy,1,True).window(0,1.44,2.903,1.214,1,'wood')
    for sign in (-1,1):
        p.wall(gx,gy+sign*gd/2,sign).baluster(0,0,ht+.115,gw)
    p.wall(w/2+gw,gy,1,True).baluster(0,0,ht+.115,gd)
    if p.mid:
        for x in (w/2+.137,w/2+gw-.137):
            for y in (-gd/2,gd/2):
                box(x,y+gy,ht+.108,.31,.31,1.084,p.ivory)
    for j in range(2):
        z=.43+j*ht
        box(0,0,z-.351,w+.315,d+.301,.165,p.cream)
        box(0,0,z-.186,w+.476,d+.455,.185,p.ivory)
        side=p.wall(-w/2,0,-1,True)
        far=p.wall(w/2,0,1,True)
        for i in range(3):
            u=(i-1)*(d-recess)/3+recess/2
            side.window(u,z+.481,1.681,2.394,3+j+i,'wood',True)
            if j:
                far.window(u,z+.161,1.675,2.715,j+2*i,'wood')
        for k in range(6):
            u=(k-2.5)*bay
            front.slab(u,0,z,.416,.419,ht-.1,p.terracotta)
            if p.full:
                for off,high,wide in ((0,.592,.482),(2.091,.166,.551)):
                    front.slab(u,.003,z+off,wide,wide,high,p.cream)
            if p.full:
                for i in range(5):
                    front.slab(u,.214,z+.69+i*.27,.398,.034,.043,p.stone)
        for k in range(5):
            u=(k-2)*bay
            # 拱带从矩形楣墙扣出圆券，使相邻开间相接
            radius=(bay-.416)/2
            front.arch(u,.21,z+2.196,radius,ht-2.196-radius-.357,.423,p.terracotta,trim=True)
            if p.full:
                front.arch(u,.247,z+2.196,radius,.127,.046,p.cream)
                front.slab(u,.238,z+2.118+radius,.186,.102,.187,p.ivory)
            wall=p.wall(0,-hy+recess)
            door=(k==2)
            wall.window(u,z+(.073 if door else .513),1.596,2.617 if door else 2.142,
                        j+k,'wood')
            if p.full:
                for s in (-1,1):
                    wall.slab(u+s*.949,.062,z+.544,.291,.098,2.103,p.jade)
            if j or not door:
                front.baluster(u,.022,z,bay-.4)
            rear.window(u,z+.49,1.503,2.19,k+4*j,'wood')
        # 廊道两端
        for s in (-1,1):
            end=p.wall(s*w/2,-hy+recess*.5,s,True)
            end.baluster(0,.015,z,recess)
            end.arch(0,.134,z+2.52,.849,ht-2.52-.849-.35,.283,p.terracotta,trim=True)
    p.hip(0,0,ht*2+.536,w+1.173,d+1.119,2.132,red=True)
    box(0,0,ht*2+.173,w+.618,d+.618,.237,p.ivory)
    # 压顶轮廓取闽南洋楼常见的中央起伏山墙
    crown=[(-2.281,0),(2.281,0),(2.281,.594),(1.487,.649),
           (.986,.918),(.844,1.406),(.476,1.673),(0,1.814),(-.476,1.673),
           (-.844,1.406),(-.986,.918),(-1.487,.649),(-2.281,.594)]
    z=ht*2+.388
    section(crown,0,-hy-.641,z,.436,p.cream)
    if p.mid:
        cyl(0,-hy-.614,z+1.075,.458,.154,p.ivory,14,axis='Y')
        cyl(0,-hy-.735,z+1.075,.322,.112,p.jade,12,axis='Y')
        for a,b in zip(crown[2:],crown[3:]):
            bar((a[0],-hy-.65,z+a[1]),(b[0],-hy-.65,z+b[1]),.16,.105,p.ivory)
        for s in (-1,1):
            for k in (2.134,w*.466):
                box(s*k,-hy-.414,z-.103,.293,.303,.961,p.cream)
                cyl(s*k,-hy-.414,z+.851,.174,.38,p.terracotta,6,r2=.039)
            if p.full:
                for k in range(7):
                    box(s*(1.11+.123*k),-hy-.66,z+.156,.065,.1,.336,p.jade)


def modern(p,w,d):
    """横向错动的石墙、悬挑看海露台、木格栅廊架与三层退台。"""
    def railing(x,y,z,length,s=-1,side=False):
        f=p.wall(x,y,s,side)
        f.slab(0,0,z,length,.097,.119,p.lead)
        f.slab(0,0,z+1.025,length,.066,.065,p.bronze)
        if p.mid:
            f.slab(0,0,z+.114,length,.047,.427,p.sky)
            n=round(length/1.4)
            for i in range(n+1):
                f.slab(length*(i/n-.5),0,z+.112,.05,.084,.92,p.lead)
            if p.full:
                for i in range(n):
                    for k in (.692,.854):
                        f.slab(length*((i+.5)/n-.5),0,z+k,length/n,.023,.028,p.lead)

    def screen(x,y,z,width,height,side=False):
        f=p.wall(x,y,1 if side else -1,side)
        if p.full:
            count=max(4,round(width/.177))
            for k in range(count):
                f.slab(width*((k+.5)/count-.5),.158,z,.078,.34,height,p.oak)
        else:
            f.slab(0,.109,z,width,.248,height,p.oak)
        if p.mid:
            for j in (.213,height-.211):
                f.slab(0,.046,z+j,width,.163,.092,p.bronze)

    def canopy(x,y,z,w,d):
        for sx in (-1,1):
            for sy in (-1,1):
                box(x+sx*(w/2-.13),y+sy*(d/2-.13),z,.133,.133,2.562,p.bronze)
            box(x+sx*(w/2-.13),y,z+2.46,.173,d,.18,p.bronze)
        if p.mid:
            count=round(d/(.218 if p.full else .426))
            for k in range(count):
                box(x,y+d*((k+.5)/count-.5),z+2.635,w+.39,.119,.117,p.oak)
        else:
            box(x,y,z+2.631,w+.39,d,.119,p.oak)
        if p.full:
            # 廊架下的长桌、圆凳和桌上花器
            box(x,y,z+.78,w*.57,.768,.102,p.cream)
            for sx in (-1,1):
                for sy in (-1,1):
                    box(x+sx*w*.223,y+sy*.238,z,.087,.087,.78,p.oak)
                for i in (-1,0,1):
                    tx,ty=x+i*w*.193,y+sx*.769
                    cyl(tx,ty,z,.107,.434,p.bronze,8)
                    cyl(tx,ty,z+.419,.246,.106,p.linen,10)
            cyl(x,y,z+.881,.092,.224,p.ivory,8,r2=.149)
            sph(x,y,z+1.155,.182,p.green,seg=7)

    def lounge(x,y,z):
        if not p.full:
            return
        for j in (-1,1):
            xx=x+j*.783
            box(xx,y,z,.82,1.99,.144,p.oak)
            box(xx,y-.316,z+.145,.742,1.337,.144,p.linen)
            bar((xx,y+.301,z+.194),(xx,y+.989,z+.586),.754,.118,p.linen)
            bar((xx,y+.671,z+.515),(xx,y+.878,z+.628),.519,.153,p.terracotta)
        cyl(x,y,z,.169,.384,p.ivory,8)
        cyl(x,y,z+.374,.332,.046,p.oak,12)

    hy=d/2
    hx=w/2
    h=3.671
    # 底层，车库、木入口与挑空客厅
    box(0,0,0,w,d,h,p.ivory)
    box(0,0,0,w+.21,d+.19,.18,p.sill)
    f=p.wall(0,-hy)
    f.garage(hx-2.559,4.229)
    f.window(-hx*.548,.254,w*.389,3.107,3,'modern')
    f.window(.218,.262,w*.144,3.109,7,'modern')
    screen(w*.111,-hy,0,1.029,h)
    p.steps(.187,-hy,.245,w*.17,2)
    box(.197,-hy-.423,3.139,3.974,1.089,.168,p.bronze)
    if p.mid:
        for s in (-1,1):
            box(.218+s*.083,-hy-.12,.935,.054,.079,.942,p.gold)
            box(-hx*.548+s*w*.174,-hy-.108,.183,.121,.214,3.168,p.bronze)
    p.planter(-hx*.52,-hy-.331,.005,4.291)
    # 石材烟囱块贯穿三层，第二层为横向悬臂
    box(-hx+.739,d*.222,0,1.741,2.713,h*3+.271,p.sill)
    if p.full:
        west=p.wall(-hx-.132,d*.222,-1,True)
        for i in range(1,21):
            west.pane(0,.021,.523*i,2.688,.034,p.cream)
        for i in range(13):
            box(-hx-.155,d*.222+(i%2-.5)*.869,.774*i,.05,.027,.764,p.cream)
    box(-w*.038,-.261,h-.281,w*1.108,d+1.471,.402,p.ivory)
    box(-w*.038,-.261,h-.332,w*1.097,d+1.404,.059,p.lead)
    u=-w*.131
    midw=w*.778
    box(u,.478,h,midw,d-3.212,h,p.bronze)
    fw=p.wall(u,-hy+2.084)
    fw.window(0,h+.212,midw-.426,h-.583,2,'modern')
    screen(-w*.333,-hy+2.084,h+.119,w*.138,h-.361)
    screen(w*.126,-hy+2.084,h+.119,w*.111,h-.361)
    railing(-w*.038,-hy-.84,h+.123,w*1.094)
    for sign in (-1,1):
        railing(-w*.038+sign*w*.547,-.267,h+.123,d+1.144,sign,True)
    p.planter(w*.373,-hy+.239,h+.124,3.243)
    lounge(-w*.344,-hy+.596,h+.124)
    p.wall(u+midw/2,.478,1,True).window(0,h+.242,d-4.17,h-.693,2,'modern')
    p.wall(u-midw/2,-d*.108,-1,True).window(0,h+.231,d*.348,h-.639,7,'modern')
    p.wall(-hx,-d*.184,-1,True).window(0,.273,d*.497,h-.799,1,'modern')
    p.wall(hx,0,1,True).window(0,.227,d-.936,h-.84,1,'modern')
    screen(hx,d*.251,0,d*.36,h-.339,True)
    # 后院长窗、遮阳构件，露台外圈木铺板
    for j in range(3):
        p.wall(0,hy,1).window(w*(j-1)*.307,.298,w*.289,2.975,j+1,'modern')
        p.wall(u,hy-1.128,1).window(midw*(j-1)*.317,h+.224,midw*.286,h-.635,6+j,'modern')
    if p.full:
        deck=p.wall(0,hy,1)
        for j in range(15):
            deck.slab(w*.262+.144*j,.153,.168,.076,.328,h-.521,p.oak)
        for j in range(11):
            box(-w*.038,-hy-.641+.23*j,h+.113,w*1.072,.027,.015,p.sill)
    # 紧凑顶层与对角错开的开放廊架
    ht=h*2
    box(-w*.086,0,ht-.253,w*.992,d+.396,.386,p.ivory)
    box(-w*.086,-.011,ht-.338,w*.986,d+.315,.09,p.lead)
    box(-w*.23,d*.118,ht,w*.346,d*.526,h*.857,p.linen)
    box(-w*.23,d*.118,ht+h*.856,w*.454,d*.646,.283,p.ivory)
    p.wall(-w*.23,-d*.145).window(0,ht+.25,w*.308,2.732,7,'modern')
    p.wall(-w*.23,d*.381,1).window(0,ht+.25,w*.282,2.632,2,'modern')
    p.wall(-w*.057,d*.118,1,True).window(0,ht+.25,d*.487,2.732,2,'modern')
    canopy(w*.19,-d*.169,ht+.136,w*.327,d*.372)
    railing(-w*.086,-hy+.024,ht+.139,w*.982)
    railing(w*.403,0,ht+.139,d+.093,1,True)
    railing(-w*.086,hy-.057,ht+.139,w*.982,1)
    railing(-w*.576,0,ht+.139,d+.095,-1,True)
    p.planter(-w*.344,-hy+.547,ht+.139,w*.36)
    p.planter(w*.23,d*.382,ht+.139,w*.226)
    lounge(-w*.137,-d*.314,ht+.139)


"""三档 GLB 交付核对与样册。python tools/v2/bld/t_catalog.py [A B C] [--list]"""
import json, struct, sys, subprocess, math, ast
from pathlib import Path
from PIL import Image,ImageFont,ImageDraw
from functools import lru_cache

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
MODELS=ROOT/'assets/bld'
OUT=ROOT/'docs/img/建筑分类/第二批'
TEMP=ROOT/'raw/bld1219'
GROUPS={'A':'factory village oldres','B':'res better lux seaview','C':'villa office mall market'}
LABELS={
'factory':'工业园区 锯齿采光车间 五层货梯厂房 双脊装卸仓 研发与生产线',
'village':'城中村 窄巷握手楼 外挂钢梯砖楼 转角加建楼',
'oldres':'老旧小区 双单元条形楼 折角楼 红瓦外廊楼',
'res':'普通住宅 双单元红瓦板楼 转角平台楼 双翼蓝瓦点楼',
'better':'改善住宅 宽阳台板楼 切角弧形双阳台 错层花园',
'lux':'豪华小区 石柱坡顶洋房 阶冠公寓 双环冠邸',
'seaview':'海景大平层 弧形环阳台 高低双翼 逐级观景花园',
'villa':'别墅区 石柱山花双翼宅 闽南拱廊洋楼 悬挑露台平顶宅',
'office':'写字楼 切角石框 滨海弧角 错层双塔',
'mall':'大型商场 灯笼中庭 帆贝广场 露台里坊',
'market':'社区超市 单层鲜铺 转角超市 双坡鲜市'}
LODS=('','_lo','_lo2')

def read_glb(p):
    buf=p.read_bytes()
    magic,ver,length,s,fmt=struct.unpack_from('<4sIII4s',buf)
    assert magic==b'glTF' and ver==2 and length==len(buf) and fmt==b'JSON',p
    g=json.loads(buf[20:20+s])
    assert not g.get('images') and all(not set(ob).intersection({'scale','translation','rotation','matrix'}) for ob in g['nodes']),p
    assert all(m.get('extras',{}).get('toy') for m in g['materials']),p
    faces=0
    mins=[math.inf]*3
    maxs=[-math.inf]*3
    for mesh in g['meshes']:
        for part in mesh['primitives']:
            assert part.get('mode',4)==4 and 'NORMAL' in part['attributes'],p
            pos=g['accessors'][part['attributes']['POSITION']]
            ind=g['accessors'][part['indices']]
            view=g['bufferViews'][ind['bufferView']]
            start=28+s+view.get('byteOffset',0)+ind.get('byteOffset',0)
            code={5121:'B',5123:'H',5125:'I'}[ind['componentType']]
            end=start+ind['count']*struct.calcsize(code)
            indices=memoryview(buf)[start:end].cast(code)
            assert ind['count']%3==0 and len(indices)==ind['count'] and max(indices)<pos['count'],p
            faces+=ind['count']//3
            for i in range(3):
                mins[i]=min(mins[i],pos['min'][i])
                maxs[i]=max(maxs[i],pos['max'][i])
    assert abs(mins[1])<.06 and faces>0,(p,mins)
    return faces,[round(maxs[i]-mins[i],3) for i in [0,2,1]],len(buf),[round((mins[i]+maxs[i])/2,3) for i in [0,2]]

def report(kind,i):
    key=f't_{kind}_{i:02d}'
    params={}
    for t in ast.parse((HERE/f'b_{key}.py').read_text('utf-8-sig')).body:
        if isinstance(t,ast.Assign):
            names=t.targets[0]
            if isinstance(names,ast.Tuple):params.update(zip([n.id for n in names.elts],ast.literal_eval(t.value)))
            elif names.id=='EAVE':params['EAVE']=ast.literal_eval(t.value)
    floors=params.get('FLOORS',1)
    eave=params.get('EAVE')
    if not eave:
        if kind=='villa':eave=[8.24,8.082,11.013][i-1]
        else:
            h,step={'res':(3.65,3),'better':(4.65,3.08),'lux':(6.3,3.48)}.get(kind,(3,3))
            eave=h+step*(floors-1)
    tri,dims,sizes,offsets=zip(*(read_glb(MODELS/(key+s+'.glb')) for s in LODS))
    heavy=kind in ('better','office','mall','seaview','lux') or key=='t_factory_04'
    mn,mx=(15000,28000) if heavy else (8000,18000)
    if kind=='lux' and eave<30:mn=8000
    issues=[]
    if not mn<=tri[0]<=mx:issues.append('精模预算')
    if not tri[0]>tri[1]>tri[2]:issues.append('三档次序')
    if any(abs(a/b-1)>.115 for ds in dims[1:] for a,b in zip(ds,dims[0])): issues.append('复核轮廓')
    if max(map(abs,offsets[0]))>.08:issues.append('原点')
    print(key,*tri,dims[0],*issues,flush=True)
    return dict(key=key,title=LABELS[kind].split()[i],tris=tri,eave=round(eave,3),width_depth_height=dims,bytes=sizes,centerXZ=offsets,notes=issues)

@lru_cache(None)
def font(n,bold=False):
    return ImageFont.truetype('msyhbd.ttc' if bold else 'msyh.ttc',n)
def text(dr,x,y,txt,n=25,c='#153b4c',bold=False):
    dr.text((x,y),txt,font=font(n,bold),fill=c)
def render(key,back=False):
    out=TEMP/(key+('_b' if back else '_f')+'.png')
    path=MODELS/(key+'.glb')
    r=HERE/'t_view.mjs'
    if not out.exists() or out.stat().st_mtime<max(path.stat().st_mtime,r.stat().st_mtime):
        size=(1450,1350) if not back else (980,720)
        data=subprocess.check_output(['node',str(r),str(path),*map(str,size)]+(['--back'] if back else []))
        Image.frombytes('RGB',size,data).resize((size[0]//2,size[1]//2),Image.Resampling.LANCZOS).save(out)
    return Image.open(out)
def sheet(kind,rows):
    k=list(LABELS).index(kind)+1
    w=739*len(rows)+65
    im=Image.new('RGB',(w,1295),'#ffffff')
    dr=ImageDraw.Draw(im)
    dr.rounded_rectangle((35,38,125,105),14,'#096b70')
    text(dr,54,44,f'{k:02d}',40,'white',True)
    text(dr,151,31,LABELS[kind].split()[0],48,bold=True)
    text(dr,w-460,53,'厦门  /  建筑分类     ·     第二批模型',25,'#48717c')
    for i,row in enumerate(rows):
        x=39+739*i
        im.paste(render(row['key']),(x,138))
        text(dr,x+19,152,f'{i+1:02d}',26,'#468184',True)
        dr.rectangle((x,820,x+724,1160),'#f4f6f7')
        with render(row['key'],True) as back:
            im.paste(back.resize((454,334),Image.Resampling.LANCZOS),(x+135,823))
        text(dr,x+17,837,'背面',21,'#48717c')
        text(dr,x+8,1176,row['title'],28,bold=True)
        text(dr,x+8,1226,'三角面    '+'   /   '.join(f'{v:,}' for v in row['tris'])+'     精模 · 低模 · 远景',22,'#496575')
    im.save(OUT/(kind+'.jpg'),quality=94,subsampling=0)

def overview():
    w,h=2930,5330
    im=Image.new('RGB',(w,h),'white')
    dr=ImageDraw.Draw(im)
    text(dr,66,34,'厦门建筑图鉴',64,bold=True)
    text(dr,2116,62,'11 类  /  34 款    ·    同角度日光    ·    各栋独立取景',30,'#48717c')
    for k,kind in enumerate(LABELS):
        y=157+k*467
        labels=LABELS[kind].split()
        dr.line((65,y-2,w-61,y-2),'#ccdadb',2)
        text(dr,76,y+128,f'{k+1:02d}',30,'#0f7a7a',True)
        text(dr,76,y+179,labels[0],39,bold=True)
        for i,name in enumerate(labels[1:]):
            x=410+int((i+.5)*2450/(len(labels)-1))
            p=render(f't_{kind}_{i+1:02d}')
            im.paste(p.resize((423,394),Image.Resampling.LANCZOS),(x-211,y+6))
            dr.text((x,y+424),name,font=font(28),anchor='mm',fill='#224756')
    im.save(OUT/'overview.jpg',quality=94,subsampling=0)
    im.thumbnail((1120,2160), Image.Resampling.LANCZOS)
    im.save(OUT/'small.jpg',quality=92)

if __name__=='__main__':
    todo=[k for k in sys.argv[1:] if k in GROUPS] or list(GROUPS)
    OUT.mkdir(parents=True,exist_ok=True)
    TEMP.mkdir(parents=True,exist_ok=True)
    for g in todo:
        tables={}
        for kind in GROUPS[g].split():
            rows=[report(kind,i) for i in range(1,len(LABELS[kind].split()))]
            tables[kind]=rows
            if '--list' not in sys.argv: sheet(kind,rows)
        if '--list' not in sys.argv:
            (OUT/(g+'.json')).write_text(json.dumps(tables,ensure_ascii=False,indent=2)+'\n','utf8')
    if '--list' not in sys.argv:
        (OUT/'index.html').write_bytes((HERE/'t_catalog.html').read_bytes())
        if all((OUT/(k+'.jpg')).exists() for k in LABELS):
            overview()

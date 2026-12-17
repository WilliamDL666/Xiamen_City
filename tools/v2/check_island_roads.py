"""Compare the island's OSM carriageways with game map/ground/bridge coverage.
Run from repo root with a local Geofabrik Fujian extract, e.g.
python tools/v2/check_island_roads.py raw/osm_north/fujian-latest.osm.pbf raw/roads
Requires Pillow and osmium (or a JSON cache of [wayID,tags,lonlatSequence]).
"""
import csv, json, math, re, sys
from collections import defaultdict
from pathlib import Path
from PIL import Image, ImageDraw

src, out = map(Path, sys.argv[1:3])
out.mkdir(exist_ok=True, parents=True)
base = Path("v2/data")
load = lambda p: json.loads(p.read_text(encoding="utf8"))
world = load(base/"world.json")
left, top, right, bottom = world["bounds"]
K = math.cos(math.radians(24.443))*111320
def project(lon, lat):
    return ((lon-118.09)*K, (24.443-lat)*110574)

def read():
    if src.suffix == ".json":
        yield from load(src)
        return
    import osmium
    ways = osmium.FileProcessor(str(src),osmium.osm.NODE|osmium.osm.WAY).with_locations()
    ways.with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('highway','natural'))
    for o in ways:
        if not o.nodes: continue
        p = o.nodes[0].location
        if not p.valid() or not (118 < p.lon <118.30 and 24.39<p.lat<24.64): continue
        t = dict(o.tags)
        if 'highway' in t or t.get('natural')=='coastline':
            yield o.id,t,[[n.location.lon,n.location.lat] for n in o.nodes]

data = list(read())
coasts = {tuple(p[0]):p for i,t,p in data if t.get("natural")=="coastline"}
rings = []
while coasts:
    _, line = coasts.popitem()
    line = line.copy()
    while tuple(line[-1]) in coasts:
        line.extend(coasts.pop(tuple(line[-1]))[1:])
    if line[0]==line[-1]:
        rings.append([project(*p) for p in line])
def area(ring):
    return abs(sum(a*d-b*c for (a,b),(c,d) in zip(ring,ring[1:])))/2
island = max(rings,key=area)
assert 110e6 < area(island) < 160e6, "检查海岸线封闭情况"

# 2 m 栅格。面与线分别对照，避免把小地图上画出的隧道算成通车。
W,H = 10240,9600
def pixel(x,z):
    return (round((x+5100)/2),round((z+16300)/2))
def pixels(ring):
    return [pixel(*p[:2]) for p in ring]
def layer():
    return Image.new("1",(W,H))
land, surface, center, dashed, bore, real = (layer() for _ in range(6))
ImageDraw.Draw(land).polygon(pixels(island),fill=1)
sd = ImageDraw.Draw(surface)
for file in (base/"c").glob("*.json"):
    for poly in load(file).get("car",[]):
        for j,ring in enumerate(poly):
            if len(ring)>2: sd.polygon(pixels(ring),fill=int(j==0))
for deck in world["decks"]:
    if deck["k"] in ("main","car"):
        sd.line(pixels(deck["p"]),1,width=max(2,round(deck["w"]/2)))
roads = load(base/"map.json")["roads"]
# 运行时增补。读取与城市和导航共用的实际点列。
links = Path("v2/road_links.js").read_text(encoding="utf8")
for name, level in (("houpu",3),("wutong",4)):
    pts = json.loads(re.search("const "+name+r" = (\[.*\]);",links)[1])
    roads.append([level,pts])
    if name=="houpu":
        sd.line(pixels(pts),1,width=5)
for k,line in roads:
    if k%10<6: ImageDraw.Draw(dashed if k>=10 else center).line(pixels(line),1,width=5)
js = Path("v2/zhonggu_tunnel.js").read_text(encoding="utf8")
for line in json.loads(re.search(r"const axes = (\[.*\]);",js)[1]):
    ImageDraw.Draw(bore).line(pixels(line),1,width=5)

labels = ['路面及线位吻合','钟鼓山已接通','有路面但线位待核','地面或桥面待核','其他地下路段待核','现有城区之外','游戏多出的线位待核']
sums = defaultdict(lambda:[0.0]*len(labels))
pieces = []
def samples(p):
    for (x,z),(u,v) in zip(p,p[1:]):
        length = math.hypot(x-u,z-v)
        n = max(1,math.ceil(length/5))
        for j in range(n):
            yield x+(u-x)*(j+.5)/n, z+(v-z)*(j+.5)/n, length/n

def scan(idx,name,kind,path,underground=False,reverse=False):
    prev = -1
    for x,z,L in samples(path):
        i,j = pixel(x,z)
        if not (4<=i<W-4 and 4<=j<H-4 and land.getpixel((i,j))):
            prev = -1
            continue
        if reverse:
            if real.getpixel((i,j)):
                prev = -1
                continue
            s = 6
        elif not (left<=x<=right and top<=z<=bottom): s = 5
        elif underground: s = 1 if idx in (127162368,478032891,478032890,127162355) and bore.getpixel((i,j)) else 4
        elif not any(surface.getpixel((i+a,j+b)) for a,b in ((0,0),(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(1,1),(-1,1),(1,-1))): s = 3
        elif not center.getpixel((i,j)): s = 2
        else: s = 0
        sums[name][s]+=L
        if s!=prev:
            part=[s,name,idx,kind,0,[]]
            pieces.append(part)
        part[4]+=L
        part[5].extend([round(x),round(z)])
        prev=s

highways = set('motorway trunk primary secondary tertiary residential unclassified living_street'.split())
for idx,t,p in data:
    kind = t.get("highway","")
    if kind.removesuffix("_link") not in highways or t.get("area")=="yes": continue
    if t.get("access") in ("no","private") or t.get("motor_vehicle")=="no":continue
    path = [project(*a) for a in p]
    ImageDraw.Draw(real).line(pixels(path),1,width=5)
    scan(idx,"钟鼓山隧道" if idx==478032890 else t.get("name","无名路"),kind,path,t.get("tunnel","no")!="no")
for idx,(k,p) in enumerate(roads):
    if k%10<=4: scan(idx,'小地图未匹配','游戏地图',p,reverse=True)
for part in pieces:
    part[4]=round(part[4],1)
total=[round(sum(v[k] for v in sums.values())/1000,2) for k in range(len(labels))]
print(total)
for k in (2,3,4,5):
    print(k,sorted(((round(v[k]),n) for n,v in sums.items()),reverse=True)[:11])
with open(out/"厦门岛道路分段.csv","w",encoding="utf-8-sig",newline="") as fp:
    w=csv.writer(fp)
    w.writerow(["名称","分类","来源","线编号","区段长 m","中点经度","中点纬度","结果"])
    for s,name,idx,kind,m,pts in pieces:
        j=(len(pts)//4)*2
        w.writerow([name,kind,'map.json' if s==6 else 'OSM',idx,m,round(118.09+pts[j]/K,6),round(24.443-pts[j+1]/110574,6),labels[s]])
with open(out/"按路名汇总.csv","w",encoding="utf-8-sig",newline="") as fp:
    w=csv.writer(fp)
    w.writerow(['道路（米）']+labels)
    for n,v in sorted(sums.items(),key=lambda item:-sum(item[1][2:])):
        w.writerow([n]+[round(x,1) for x in v])
html = """<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>厦门岛 · 道路核对</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#e5f1f3;font:14px/1.6 system-ui,"Microsoft YaHei",sans-serif;color:#19384a}canvas{display:block;width:100vw;height:100dvh;touch-action:none;cursor:crosshair}aside,footer,nav{background:#fffefbfa;position:fixed;box-shadow:0 8px 32px #183d5a18;border-radius:18px;padding:18px}aside{left:18px;top:18px;width:298px;max-height:90dvh;overflow:auto}b{font-size:21px}h1{font-size:20px;margin:0}small{color:#577283}p{margin:8px 0}input[type=search]{width:100%;border:1px solid #c4d1d6;padding:10px;border-radius:10px;font-size:15px;margin:10px 0}label{display:flex;align-items:center;gap:6px;padding:4px 0;cursor:pointer}i{width:12px;height:6px;border-radius:2px}strong{margin-left:auto;font-variant-numeric:tabular-nums}button{cursor:pointer;background:#e8f3f3;border:0;color:#194655;padding:7px;border-radius:8px;font-size:13px}nav{right:16px;top:16px;padding:7px}nav button{font-size:18px;min-width:38px}footer{bottom:17px;right:16px;max-width:90vw;padding:10px 16px}a{color:#16757d}summary{cursor:pointer}details{font-size:12px;color:#496278}@media(max-width:680px){aside{width:calc(100% - 100px);left:8px;top:8px;max-height:34dvh;padding:10px}nav{right:8px;top:8px;display:grid}footer{font-size:12px;right:6px;bottom:6px}h1{font-size:17px}}
</style>
<canvas></canvas><aside><h1>厦门岛 · 道路核对</h1><small>北向上　滚轮缩放 · 拖动平移 · 点选路段</small>
<input type="search" placeholder="输入路名后按回车" aria-label="搜索道路"><div id="quick"></div><p id="legend"></p>
<details open><summary>里程怎么看</summary>
按道路中心线计公里，双幅路分开累计。虚线框是当前基础城区。两米栅格、每五米内采一点，对照小地图中心线和地面、桥面覆盖。含后埔二路、梧桐路运行时补线。颜色表示候选差异，不能证明能开通、方向一致或车道数正确。步行街、专用场地和手工铺装需看实机。未计停车场通道、步道和施工道路。游戏多出线位单列，不加进底图里程。<br>
<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap 贡献者 · ODbL</a> · <a href="https://download.geofabrik.de/asia/china/fujian.html">福建数据</a></details></aside>
<nav><button onclick="zoom(1.6)">＋</button> <button onclick="zoom(.625)">−</button> <button onclick="reset()">全岛</button></nav>
<footer id="status">选择道路查看名称和坐标</footer>
<script>
const [lines,land,bounds,labels,total]=DATA;
const colors=['#90aba7','#008c61','#bc56ae','#dc5733','#cf9224','#4984b3','#653e95'];
const canvas=document.querySelector('canvas'),g=canvas.getContext('2d'),box=document.querySelector('input'),statusBox=document.querySelector('footer');
const enabled=labels.map(()=>true),by=labels.map(()=>[]);
for(const r of lines)by[r[0]].push(r);
labels.forEach((name,i)=>{const row=document.createElement('label');row.innerHTML='<input type="checkbox" checked><i style="background:'+colors[i]+'"></i>'+name+'<strong>'+total[i].toFixed(2)+'</strong>';row.firstChild.onchange=e=>{enabled[i]=e.target.checked;draw()};document.querySelector('#legend').append(row)});
for(const n of ['钟鼓山','槟榔路','后埔二路','枋钟路']){const b=document.createElement('button');b.textContent=n;b.onclick=()=>{box.value=n;search()};document.querySelector('#quick').append(b,' ')}
let w,h,k,x,y,drag,term='';
function fit(a,b,c,d){const m=w>680?320:0;k=Math.min((w-m)*.9/(c-a),h*.88/(d-b));x=(w+m)/2-(a+c)*k/2;y=h/2-(b+d)*k/2;draw()}
function reset(){term=box.value='';fit(-4200,-14700,11300,2150);statusBox.textContent='选择道路查看名称和坐标'}
function resize(){w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=w*devicePixelRatio;canvas.height=h*devicePixelRatio;reset()}
function draw(){
g.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);g.clearRect(0,0,w,h);g.translate(x,y);g.scale(k,k);
g.beginPath();for(const p of land)g.lineTo(...p);g.closePath();g.fillStyle='#fffaf1';g.fill();
g.setLineDash([6/k,5/k]);g.lineWidth=1.3/k;g.strokeStyle='#243e54';g.strokeRect(bounds[0],bounds[1],bounds[2]-bounds[0],bounds[3]-bounds[1]);g.setLineDash([]);g.lineCap='round';
for(const s of [0,5,6,4,2,3,1]){
 if(!enabled[s])continue;
 g.strokeStyle=colors[s];g.lineWidth=(s===0?1:s===1?4:2)/k;
 g.beginPath();
 for(const [,name,,,,p] of by[s]){
   if(term&&!name.includes(term))continue;
   g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
   if(p.length===2)g.lineTo(p[0]+.1,p[1]);
 }g.stroke()
}
}
function zoom(f,u=w/2,v=h/2){f=Math.max(.012,Math.min(8,k*f))/k;x=u+(x-u)*f;y=v+(y-v)*f;k*=f;draw()}
function search(){
 term=box.value.trim();if(!term)return reset();
 let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity,L=0;
 for(const [,n,,,len,p] of lines)if(n.includes(term)){L+=len;for(let i=0;i<p.length;i+=2){a=Math.min(a,p[i]);b=Math.min(b,p[i+1]);c=Math.max(c,p[i]);d=Math.max(d,p[i+1])}}
 if(!L){statusBox.textContent='没有匹配的道路';term='';return draw()}
 statusBox.textContent=term+' · '+(L/1000).toFixed(2)+' 公里';fit(a-95,b-95,c+95,d+95)
}
box.onkeydown=e=>{if(e.key==='Enter')search()};box.oninput=()=>{if(!box.value)reset()};
canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.35:1/1.35,e.clientX,e.clientY)};
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX-x,e.clientY-y,x,y]};
canvas.onpointermove=e=>{if(drag){x=e.clientX-drag[0];y=e.clientY-drag[1];draw()}};
canvas.onpointerup=e=>{
 if(!drag||Math.hypot(x-drag[2],y-drag[3])>5){drag=null;return}drag=null;
 let best=16,result='';for(const [s,n,id,,len,p] of lines){
 if(!enabled[s]||term&&!n.includes(term))continue;
 for(let i=0;i<p.length;i+=2){
 let delta=Math.hypot(x+p[i]*k-e.clientX,y+p[i+1]*k-e.clientY);
 if(delta<best){best=delta;result=n+' · '+labels[s]+' · '+(s===6?'#':'OSM ')+id+' · '+(118.09+p[i]/KX).toFixed(6)+', '+(24.443-p[i+1]/110574).toFixed(6)}
 }}if(result)statusBox.textContent=result;
};
canvas.onpointercancel=()=>drag=null;window.onresize=resize;resize();
</script></html>"""
payload = json.dumps([pieces,island,world['bounds'],labels,total],ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
(out/'厦门岛道路核对.html').write_text(html.replace("KX",str(K)).replace("DATA",payload),encoding="utf8")

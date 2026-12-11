from pathlib import Path
import subprocess,re,json
from PIL import Image
base=Path(__file__).resolve().parents[2]
def canonical(s):return re.sub(r'\?v=\d+','?v=X',s.replace('\r\n','\n'))
def section(s,a,b):return s[s.index(a):s.index(b,s.index(a))]
old=subprocess.check_output(['git','show','HEAD:v2/workshops.js'],cwd=base).decode('utf-8');new=(base/'v2/workshops.js').read_text(encoding='utf-8')
for a,b in [('// ===== 碰撞：山墙','function milktea('),('// ===== 走动：小间','function courier(')]:assert canonical(section(old,a,b))==canonical(section(new,a,b)),a
old=subprocess.check_output(['git','show','HEAD:v2/nightmarket.js'],cwd=base).decode('utf-8');new=(base/'v2/nightmarket.js').read_text(encoding='utf-8')
for marker in ['const st = pt(-1.3','counter: pt(-1.3','ctx.work.setStation(\'stall\'']:
 assert next(l.strip() for l in old.splitlines() if marker in l)==next(l.strip() for l in new.splitlines() if marker in l),marker
visual=(base/'v2/shop_details.js').read_text(encoding='utf-8')
for forbidden in ['ctx.blockers','ctx.freeZones','ctx.addColl','ctx.wallet','ctx.emit','ctx.__P','ctx.work.setStation']:assert forbidden not in visual,forbidden
files=list((base/'assets/shops').glob('*.jpg'));assert len(files)==15
rows=[]
for raw in files:
 p=base/'assets/shops'/f'{raw.stem}.jpg';im=Image.open(p);assert p.stat().st_size<500000;assert max(im.size)<=2048
 if raw.stem.startswith('menu_'):assert im.width>=1024
 assert f"'{raw.stem}'" in visual,raw.name
 rows.append({'file':p.name,'size':list(im.size),'bytes':p.stat().st_size})
print(json.dumps({'checked_images':len(rows),'largest_bytes':max(r['bytes'] for r in rows),'station_collision_sections':'原样保留','new_visual_module':'无玩法或碰撞写入'},ensure_ascii=False))

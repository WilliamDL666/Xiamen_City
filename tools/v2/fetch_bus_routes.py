"""下载已核实的OSM公交关系；只使用系统curl，无第三方依赖。
用户2026-12-12已授权本任务下载。原始数据保留raw，游戏仅提交压缩线路。
示例：python tools/v2/fetch_bus_routes.py --proxy http://127.0.0.1:7897
之后：python tools/v2/build_bus_routes.py --source raw/bus_1212/relations
"""
import argparse,subprocess,xml.etree.ElementTree as E
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
RELATIONS=['21012641','2334378','2334379','2378230','2378231','3402997','3402998','6079681','6095046','6419257','6485231','6677753','6723615','7320582','7347363']
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--proxy');ap.add_argument('--refresh',action='store_true');args=ap.parse_args();dest=ROOT/'raw/bus_1212/relations';dest.mkdir(parents=True,exist_ok=True)
 for rid in RELATIONS:
  target=dest/(rid+'.osm')
  if target.exists() and not args.refresh:
   try:
    E.parse(target);print('复用',rid);continue
   except E.ParseError:pass
  temp=dest/(rid+'.download');cmd=['curl.exe','--fail','--location','--max-time','90','--silent','--show-error']
  if args.proxy:cmd+=['--proxy',args.proxy]
  subprocess.run(cmd+['https://api.openstreetmap.org/api/0.6/relation/'+rid+'/full','--output',str(temp)],check=True)
  root=E.parse(temp).getroot()
  if root.tag!='osm' or not any(r.get('id')==rid for r in root.findall('relation')):raise ValueError('响应不是指定OSM关系：'+rid)
  temp.replace(target);print('已保存',rid,target.stat().st_size,'字节',flush=True)
if __name__=='__main__':main()

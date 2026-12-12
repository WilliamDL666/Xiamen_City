"""一号线北段。实城三站取 OSM 双向停车点，边界外使用独立站内场景，站序参照 https://amap.com/ssr/subway/xiamen-3502 。"""
from pathlib import Path
import math,json
root=Path(__file__).resolve().parents[2]
# 复用二、三号线的地图坐标转换与出入口净空检查，不执行其导出。
src=(root/'tools/v2/metro_island.py').read_text(encoding='utf-8-sig')
exec(src[:src.index('data=[]')])
stations=[]
specs=[
 ('乌石浦','Wushipu',3191,-6471),('塘边','Tangbian',2834,-7264),('火炬园','Torch Hi-tech Park',2458,-7914),
 ('殿前','Dianqian',2149,-9365),('高崎','Gaoqi',2198,-10794),
 ('集美学村','Jimei School Village',-263,-13706),('园博苑','Garden Expo Park',-2807,-14383),
 ('杏林村','Xinglin Village',-3382,-15167),('杏锦路','Xingjin Rd',-3802,-15624),('官任','Guanren',-3679,-17004),
 ('诚毅广场','Chengyi Plaza',-4139,-18120),('集美软件园','Jimei Software Park',-4760,-19187),('集美大道','Jimei Blvd',-3990,-19946),
 ('天水路','Tianshui Rd',-2910,-20583),('厦门北站','Xiamen North Railway Station',-2120,-21730),('岩内','Yannei',-2497,-22481)]
# 北岸的位置只决定隧道转角与模拟里程，不作地面导航点。
for i,(name,en,x,z) in enumerate(specs):
 a=specs[i-1][2:] if i else (3374,-5611)
 b=specs[min(i+1,len(specs)-1)][2:]
 yaw=round(math.atan2(b[0]-a[0],b[1]-a[1]),5)
 if i==0:yaw=-2.956
 ents=exits(x,z,yaw) if i<3 else []
 if i==0:ents[1].update(x=3197,z=-6580) # 避开 SM 广场栏桩
 print(name,ents,ground(x,z) if i<3 else '')
 stations.append(dict(id=f'm1_{i+9}',name=name,en=en,x=x,z=z,yaw=yaw,ents=ents,remote=i>=3))
(root/'v2/data/metro_north.json').write_bytes((json.dumps(stations,ensure_ascii=False,indent=2)+'\n').encode())

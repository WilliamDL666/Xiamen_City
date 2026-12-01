# 鹭岛出租车：紧凑型纯电三厢，上半车身（车顶、立柱、引擎盖）银白、下半翠绿；车顶空白顶灯盒；车长 4.7 米
# 参考：参考图/汽车/car_taxi_前.png、_后.png；配色按《汽车参考图清单》文字结论（厦门出租车按公司分色，这里用翠绿）
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carlib as C, s_sedan as S
sp = S.spec(dict(body='#3fae76', body2='#e4e6e8', roof='#e4e6e8', frame='#34383c', rim='#b8bec4', hub='#a9b0b6', seat='#5a5f66', seat2='#5a5f66', dash='#33363a', itrim='#6a6f76', ihead='#4f545a', headliner='#c9ccd0'), split=lambda x: .56 if x < .95 else (.74 if x > 1.7 else .56 + (x - .95) / .75 * .18),
            wheel=dict(style='multi', spokes=5, rim=.66))
sp['inner_extra'] = lambda car, M, info: S.inner_extra(car, M, info, taxi=True)
C.build_car('car_taxi', sp, lambda car, M: S.details(car, M, sign=True))

# 厦门建筑分类 · 第二批

这批只生成独立建筑资产。已验收的分类表、保护区、室内、碰撞、原有居民楼、游戏脚本和版本号都保持原样。院落配套由第四批在地块上独立排布，车库门和装卸台等与楼体相连的构件随楼交付。

## 复现

在仓库根目录用 Blender 5.3 运行。导出前关闭测试页面，默认留出至少 6 GiB 可用内存。本次经用户确认，低内存模式可用 `$env:XM_BLD_LOW_MEMORY = '1'` 显式开启，串行导出时每档开始前检查一次，低于 2 GiB 停止。只导出一个款式时可把分组名换成如 `factory_02`，也可对单个入口文件使用 `-P tools/v2/bld/b_t_factory_02.py`。入口的 WIDTH、DEPTH 等按米计。参数可调整，调整后需重核三角面数与包围盒。

```powershell
$blender = 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
& $blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/v2/bld/t_export.py -- factory village oldres
python tools/v2/bld/t_catalog.py A
& $blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/v2/bld/t_export.py -- res better lux seaview
python tools/v2/bld/t_catalog.py B
& $blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/v2/bld/t_export.py -- villa office mall market
python tools/v2/bld/t_catalog.py C
```

导出器按精模的地面中心修正三档坐标，用项目公共库生成带 toy、glass 或 lit 标记的材质。去掉小构件会改变占地边缘，低模和远景仍沿用精模原点。原始模型的正面朝 Blender 的 −Y，导出为 glTF 的 +Z。带灯材质交由游戏夜景系统处理。店招、公司标志和广告图形都是新设计。

样册工具使用本机 Node、Python 和 Pillow，采用实际 GLB 的顶点和索引，正面相机方位 32 度、仰角 21 度，背面转 180 度。图片用软件光栅化、遮蔽与同向日光生成。每栋独立缩放，大小以数据表为准。运行 `python tools/v2/bld/t_catalog.py --list` 可仅检查三档资产，不重画样册。

## 交接

- `docs/img/建筑分类/第二批/index.html` 通过本地服务器访问，A、B、C 三份 JSON 记录三档文件大小、三角面数、包围盒宽深高、中心偏移、建议匹配檐口和待复核点。
- 取地编最新 `v2/data/bld_types.json` 为准。用精模外包围盒和檐口匹配，低模继承相同的缩放和朝向。斜屋顶、挑檐、楼梯、门廊和月台需要额外净空。握手楼包含两幢和中缝。海景类阳台朝水面，研发厂房的玻璃楼朝临街方向。
- 第三批仍需按地块长宽、形状和高度筛选。保护地块不替换，超出适用范围或异形占地不强套。集中预载全部模型会增加内存，宜按视距分批加载。游戏接入后再与旧版同机位测帧时间、绘制和内存。

## 取材

本批提取厦门实景的建筑特征，结合地编给出的区间重新设计。没有将照片写入模型，也没有提取地图三维资产。

- A 组取材于[湖里工业遗存](https://www.thepaper.cn/newsDetail_forward_15798134)的浅色厂墙和红色钢构、[厦门街巷](https://www.sohu.com/a/475748411_121064782)的密集住宅、[莲岳里西区](https://www.sohu.com/a/574485265_121123882)的铁窗和空调位。厂房的工艺设备和车间组合按四个用途设计。
- B 组参考[薛岭新村](https://xm.fjsen.com/wap/2021-06/29/content_30770823_0.htm)、[五缘湾项目](https://spdf.askci.com/836897-%E8%82%A1%E8%BD%AC%E4%B9%A6.pdf#page=139)、[宸启瑞湖](https://www.jzda001.com/index/index/details?id=16456&type=1)和[恒禾七尚](https://www.sohu.com/a/478150380_121137239)，分别看住宅单元、石材基座、弧形挑板与观景阳台。
- C 组参考[五缘湾央墅](https://www.kinpan.com/kinpanto/bookpics_201603310950370937500febc02fe39)、[观音山商务区](https://www.investxiamen.org.cn/detail/6815.html)、[宝龙一城](https://jerde.com/news/8521/powerlong-xiamen-one-mall-wins-silver-for-best-commercial-architecture-at-pro-awards)和[厦门生鲜陈列](https://www.fjdaily.com/app/content/2025-09/29/content_3595908.html)，分别看拱廊、塔楼与裙楼的关系、商场入口尺度及生鲜分层摆放。

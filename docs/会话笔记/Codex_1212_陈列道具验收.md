# 陈列道具 · v799

九个 GLB 共 98 件，每件含 _lo 低模。静态顶点色模型，单位为米，原点在底面，正面朝 +Z。屏幕是发光子网格。只做商品，不改店面、店名、通道或碰撞。饰品、包装和鞋均为自制无标设计。

## 地编接入

sm_shopkit.js 的 shopFrame 首次建立陈列时初始化 ctx.props，也可直接 import makeProps 并传入 ctx。先用 ctx.props.list('sport') 列出 ID，await ctx.props.load('sport') 后用 ctx.props.get('sport','runner1',{lo:false}) 获取可直接摆放的副本，几何体和材质共享。未加载时 get 返回 null 并异步预取，不要释放共享资源。

sm_shopkit.js 的 inst 增加可选道具分类和位置参数。精细预览启用时单独拆出数码台设备，戒指换小宝石，水果加托盘，家居收银台加小绿植。已接入共用陈列的珠宝、美妆、运动、叠衣、数码、书、超市、餐桌和家居批次。按距离按需加载、实例化，远处恢复原陈列。独立店内没经过这些批次的商品没有替换，默认沿用地编原陈列。网址 ?fineprops 试玩，?oldprops 优先回旧版。是否全店推广等地编复核慢帧。

## 验收

同一台机器上打开 qa1.localhost 的独立测试页，调用游戏的 SHOPKIT 搭建九个店内场景，固定镜头、1200×750、Edge 静音，逐类验证 98 对模型、几何共享、底面对齐、近→远→近切换。数据和同机位截图在 docs/img/codex/props_*。单店测试没有加载整座城市，不能推出整城 GPU 用时。

九组改前改后各取 125 个 requestAnimationFrame 帧间隔，中位数均为 6.1 ms。精细预览最高 36 次绘制、68825 三角面。运动、时装、超市、家居的第 90 百分位帧间隔有升高，时装从 6.3 到 18.2 ms，暂不默认开启。复测用仓库根目录下的 node tools/v2/props/check.cjs，依赖和启动方式见脚本开头。生成模型可把 tools/v2/props/build.mjs 复制到 raw/qa1212/，从仓库根运行 node raw/qa1212/build.mjs。

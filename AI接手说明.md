# AI 接手说明（给接手这个项目的 AI 看）

> 2026-12-01，v=537。先读这份，再读 `会话历史记录.md` 第一节「用户定下来的规矩」。所有回复和文档都用**简体中文**。

## 1. 这是什么

「厦门 · 1:1 玩具城市」：three.js 网页 3D 游戏，按真实数据 1:1 还原厦门岛，画风是哑光玩具风（楼的颜色照现实）。玩家可以步行、开车、坐地铁和轮渡、逛商场、接单挣钱、盖章收集。

- 没有构建步骤，纯 ES module，没有 npm 依赖。three.js 从 `v2/` 里本地引入。
- 启动：在项目根目录运行 `python -m http.server 8765`，然后打开 http://localhost:8765/v2/ 。也可以双击 `启动游戏服务器.bat`。
- 不能直接双击 `index.html` 打开。

## 2. 目录

| 位置 | 内容 |
|---|---|
| `v2/` | 游戏代码。入口 `index.html` → `main.js`，其余每个 js 是一个模块 |
| `assets/` | 世界数据（`xiamen*.json`）、模型（`bld/*.glb`、`cars/`）、贴图、音乐（`media/`） |
| `v2/data/` | 地铁、地台、灯带等由脚本生成的数据 |
| `tools/v2/` | Python 生成脚本（`build_world.py`、`metro.py`、`metro_pads.py`、`night_outline.py` 等）和检查脚本（`check_*.js` / `check_*.py`） |
| `tools/v2/bld/` | Blender 建模脚本，输出 `assets/bld/*.glb` |
| `docs/` | 设计文档：`总策划.md`、`玩法设计*.md`、`生图建模.md`、`UI设计.md`、`加载提速.md`。截图在 `docs/img/` |
| `docs/使用说明/` | 给用户看的说明：怎么开游戏、玩法、地编、建模、UI、待办 |
| `docs/会话笔记/` | 之前各会话的任务书、交接说明、`版本记录.md`、`文件占用.md` |
| `raw/` | 原始下载数据，**没进 git**（太大），只在用户本机 |

各模块归哪个分工、文件对应关系，见 `docs/总策划.md` 第五节「协作规则 · 文件归属」。

## 3. 改代码的规矩

1. **版本号要一起升。** 所有 `v2/*.js` 和 `v2/index.html` 里的 `?v=NNN` 用同一个数字，改了 JS 就整体加一：
   ```
   sed -i 's/?v=537/?v=538/g' v2/*.js v2/index.html
   ```
   然后在 `docs/会话笔记/版本记录.md` 末尾追加一行：`v=538 · 谁 · 改了什么`。
2. **改动要能对比。** 大改加网址开关保留旧效果，例如 `?oldcity`、`?oldent`、`?nobloom`。
3. **守住性能预算：**
   - 室内每帧不超过 8ms；
   - 一个房间不超过 300 次绘制、40 万面；
   - 整帧不超过 1000 次绘制、350 万面；
   - 不用实时光源，贴图不超过 2048。
   - 测量：`?tagsrc` 配合 `tools/v2/check_drawcalls.js` 里的 `DC.byModule()`。
4. **照实景做。** 新建或精修建筑、店铺之前，先找实景照片或卫星图，汇报里写依据。注意坐标偏移：gditu 卫星图是 GCJ-02，百度街景是 BD-09。
5. **楼的颜色不要糖果色。** 用白、米白、浅灰、米黄瓷砖；老城用红砖、土黄；高层用蓝灰玻璃。
6. **不要擅自改玩法机制 8 条**（见历史记录），不加联机。
7. 下载新素材、装工具、花钱，都要先问用户。

## 4. 调试

- 浏览器控制台里有 `window.__v2`（定义在 `v2/main.js` 约 795 行）：
  - `step(dt, n)`：手动推进 n 帧；
  - `walk(x, z, yawDeg, pitch)`：步行瞬移到 x,z；
  - `view(x, z, dist, pitch, yaw)`：俯瞰相机；
  - `goSpot(i)`：去第 i 个导览点；
  - `setTod('day'|'dusk'|'night'|'sand')`：切昼夜或沙盘；
  - `setMode(...)`：切模式；
  - `info()`：本帧绘制次数和面数；`bench(n)`：测帧时间；
  - `P`：玩家；`ctx`：场景上下文；`game`、`garage()`、`quests()`：玩法数据。
- 网址参数：
  - `?notitle` 跳过开始界面；
  - `?stamina=normal` 关闭无限体力；
  - `?nobloom` 关闭泛光；
  - `?nofarcull`、`?oldcity`、`?oldent`、`?oldmetrolight`、`?noshore`、`?lmoutline`、`?mediatest`。
  - 完整列表见 `docs/使用说明/01_怎么开游戏.md`。
- 测试不要用用户的存档。存档在 localStorage，前缀 `xm.`，按域名分开，所以用 `http://qa1.localhost:8765/v2/` 测。
- 检查脚本：
  - `check_metro_walk.js`：地铁口能不能走通；
  - `check_blockers.py`：路上有没有挡路物；
  - `check_deck_rail.js`：高架护栏；
  - `check_waterfront.js`：水边；
  - `check_tree_deck.py`：树和桥面。
- 浏览器缓存：改完按 Ctrl+F5。版本号升了一般就不用。

## 5. Git

- 远程仓库：https://github.com/WilliamDL666/Xiamen_City ，分支 `main`。
- 每完成一件事提交一次，提交说明用中文写清楚改了什么、版本号多少。
- `raw/` 在 `.gitignore` 里，不要提交。不要提交超过 100MB 的文件。

## 6. 接下来做什么（按用户优先级）

1. ~~**高架桥修正**~~ 🔧 **v=538 / v=539 两轮修**（用户补充「所有高架都这样」，要求照实际地图和实景）：v=538 修找平与桥身穿插；v=539 查 `raw/osm3/osm.json`，演武大桥是 12 条 trunk way 串成 3 条并排的线，高度被 `build_world.py` 按 layer 硬算成 22.6 米，压到 10.5 米后相邻高差 15.8→4.5 米。`?olddeck` 看改前。**v=541**：全城高架普查 `tools/v2/check_viaducts.js`（页面里 fetch 后 eval，`await VD.run()`），landmarks.js 桥面高度按规则求解、桥面和地面马路同材质同标线；路名对照 `v2/data/deck_meta.json`（`tools/v2/deck_meta.py`）。
2. 中山路老字号美食店：`docs/会话笔记/中山路美食店铺任务.md`。
3. 厦门特色地标精修，先做鼓浪屿：`docs/会话笔记/厦门特色地标精修任务.md`。
4. 其余见 `docs/使用说明/06_待办和已知问题.md`。

做完一件，就在 `会话历史记录.md` 第二节末尾补一行，同时更新 `docs/使用说明/` 里对应的那份，然后提交并推送。

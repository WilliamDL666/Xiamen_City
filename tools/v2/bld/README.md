# 大型建筑 Blender 建模（玩具风精修）

12 栋地标楼重新在 Blender 里细致建模，导出 GLB 给游戏用。**这一步只出模型，不改游戏代码**（接进游戏要动 `v2/xmmarks.js` 等，归地编，之后单独做）。

## 文件
| 文件 | 作用 |
|---|---|
| `lib.py` | 公共库：材质（`mat` / `glass` / `bevel`）、几何（`box` `bar` `cyl` `sph` `prism` `ring` `loft` `floor_bands` `mullions` `wall_windows` `railing` `tree`）、轮廓（`rrect` `ellipse` `chamfer_rect` `offset` `resample`）、收尾 `finish(key)`（建物体 → 倒角 → 导出 → 渲染）。**不要改它**；要新工具写在自己的脚本里 |
| `fp.py` → `fp.json` | 从 `v2/data/world.json` 的 `W.lmk` 取真实占地，换到模型坐标。每栋：`c` 世界中心、`face` 朝向角、`g` 地面高、`h` 高、`poly` 局部轮廓（Blender XY）。没有 `poly` 的给 `len`/`wid` |
| `b_<key>.py` | 一栋楼一个脚本（样板：`b_fortune.py`） |
| `compare.py` | 拼对照图：上排参考图，下排渲染 → `docs/img/bld/<key>_对照.jpg` |

## 跑法
```
"C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b -P tools/v2/bld/b_<key>.py
python tools/v2/bld/compare.py <key> <参考图前缀，如 05_财富中心>
```
一栋楼导出 + 两张渲染大约 10 秒。输出：`assets/bld/<key>.glb`、`docs/img/bld/<key>_front.png` / `_back.png` / `_对照.jpg`。

## 坐标
- 单位米；原点 = 占地中心、地面；Z 朝上；**正面朝 -Y**（导出后 glTF 正面朝 +Z，和 `xmmarks.js` 里 `put()` 的约定一样）。
- 游戏里摆放：`position = c`（y 取地面），`rotation.y = face`。
- 尺寸以 `fp.json` 的真实占地和高度为准，比例别凭参考图估。参考图只看造型、比例关系和细节。

## 风格（统一玩具风精修）
- 哑光糖果色，不用任何贴图，全靠几何和纯色材质。所有材质用 `lib.mat` / `lib.glass` 建，会自动带 `toy=1`（游戏里 toyfy 不再二次处理）。
- 玻璃用 `lib.glass(name, 颜色)`：浅天蓝或灰蓝、低粗糙。深色玻璃也别用死黑，往灰蓝靠。
- 夜里要亮的室内暖光面（大堂、窗后面的暖色板）用 `mat(..., lit=True)`。
- 方块带倒角：`finish(key, bevel=…)` 是默认宽度；横带、竖框、栏杆这种数量多的细件用 `bevel(m, 0)` 关掉，不然面数翻好几倍。
- 细节靠真几何：每层横带、竖框、窗套凸出、阳台板、檐口、栏杆、柱子、屋顶机房。远看要有层次。
- **不要做任何文字和招牌**（游戏里另外贴）。不要人、车、地面。屋顶绿化可以用 `lib.tree`。

## 面数
超高层 20k–40k 三角面，其他 10k–30k（`finish` 会打印 `tris=`）。超了先关细件倒角、减圆角段数、竖框加大间距。

## 依据优先级（项目规矩：建模前对照实景照片）
1. **实景照片**：`参考图/01–17_*.jpg`（维基共享资源，清单见 `参考图清单.md`）。
2. **游戏代码注释里记下的实景特征**：`v2/xmmarks.js`、`v2/cruise.js`、`v2/landmarks.js` 里每栋楼的注释，来自百度街景、维基照片、卫星图。
3. **生成参考图**：`参考图/生成参考_24张/`（AI 图，每栋正面 + 背面 3/4）。标「概念」的五栋外观准确性有限。

1、2 和 3 冲突时听 1、2，并在脚本开头注释里写明依据。

## 交付
每栋：`b_<key>.py`、`assets/bld/<key>.glb`、对照图。最后汇报：每栋的面数，跟参考图哪里一致、哪里刻意不同（为什么），以及接入游戏时要注意的事（比如原来的室内、碰撞、夜景发光）。

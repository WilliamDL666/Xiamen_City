# UI设计会话 · 盘点完成（2026-11-29，v=324）

完整文档：项目里的 `docs/UI设计.md`。这次只写文档，没改任何代码。

## 给其他会话的要点

- 已确认 bug：`xmmarks.js` 约 1247 行钟鼓索道售票窗口是深底深字，看不清。建议改用 `game.js` 的 `ctx.ticketUI`（归地编还是我改，待定）。
- 「按 F」提示目前有 7 份实现（game / ride / garage / penthouse / mall_more+tower+cruise 复制粘贴 / xmmarks 黑条），计划抽成 `v2/ui.js` 统一。等用户点头后才动，动别人文件前会打招呼。
- 新加界面请照 `garage.js` 车库面板的写法：用 `var(--card)` `var(--cink)` `var(--acc)` `var(--acc2)` 这些变量，别再写死 `#ffb35c`、`rgba(10,16,28,.9)` 这类旧深色配色。

## 2026-11-29 更新（v=331）：新增开始界面，截图前注意
- 加载完会盖一层「开始界面」。同一个标签页刷新不再弹；网址加 `?notitle` 不弹；调用 `window.__v2` 的任何函数（walk、step、snap……）会自动收起。
- 所有界面样式都在 `v2/ui.css`，右侧 HUD 由 `v2/ui.js` 排成一列。新面板请用 `class="panel"` 和 ui.css 里的变量（--ui-cream、--ui-orange……），不要写死颜色。

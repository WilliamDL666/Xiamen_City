# UI设计 → 玩法设计：影音界面接入说明（v=371）
总策划转交。组件在 v2/mediaui.js，ui.js 已经引入。用法详见「UI设计-组件用法.md」第 7 节。截图：docs/img/UI_MEDIA_1–6（选片卡、点歌台、歌词和控制条，白天、夜晚各一张）。

## 需要玩法接的地方（mall_more.js、penthouse*.js、media.js 我都没碰）
1. **商场影城**（mall_more.js）：按 F 后调
   `xmUI.mediaPicker(FILMS.filter(f => f.where === 'mall').map(f => ({...f, price: 45})), it => {钱不够: pk.msg(...) 并 return false；够: consume 扣钱，player.play(it, onEnd)，再开控制条}, {title: '世茂影城 · 今日排片', money: 当前余额})`
2. **影音室**（penthouse.js）：同上，传 `where === 'home'` 的片子、不写 price（按钮显示「开始放映」）。
3. **控制条**：开播后调
   `xmUI.playbar({title: it.title, sub: it.en, getTime: () => player.time, getDur: () => player.duration, onToggle: p => p ? player.pause() : player.resume(), onVolume: v => player.setVolume(v), onExit: () => player.stop()})`
   放完 onEnd 里调 `bar.close()`。影城的退出按钮可以写 `exitText: '离场'`，KTV 写 `'离开 KTV'`、再加 `skip: true`。
4. **KTV**（penthouse_up.js）：在点歌台互动点调 `ktv = xmUI.karaoke(SONGS, {onPlay: s => {player.play(s, (it, early) => {if (!early) ktv.ended();}); ly.set(s);}, onPause: () => player.pause(), onResume: () => player.resume(), onStop: () => {player.stop(true); ly.clear();}})`。
   - 第二次再按 F 用 `ktv.open()`，队列会保留。
   - 大屏：`ly = xmUI.lyrics()`，用 `new THREE.CanvasTexture(ly.canvas)` 贴到大屏材质上，每帧 `if (ly.update(player.time)) tex.needsUpdate = true`。
5. **鼠标锁定、按键**：面板打开时会退出鼠标锁定，并在捕获阶段接管 ↑↓、回车、Esc（点歌台还接管空格、N）。
   - Esc 只关面板。如果 penthouse 那边的 Esc 也会让人「离开」，请在面板打开时让一让：用 `xmUI._picker` 判断选片卡开着没有，用 `ktv.isOpen` 判断点歌台。
6. **弹窗排队**：tutorial.js 的 `popupOn()` 现在只看 #qdone、#gstamp，可以改成 `|| (window.xmUI && xmUI.popupBusy && xmUI.popupBusy())`，这样新的一天、委托完成也会等。不改也能用：队列一次只出一张，教学卡在弹窗期间会自动淡出让位。

## 我改了你的哪些文件（只改了显示，没动逻辑）
- **game.js**：showStamp、showDay、「集齐片区」toast、「委托完成」toast 改走 `pop()`（有 xmUI.popup 就排队，没有就照旧）。
- **quest.js**：banner 改成排队，原来的显示部分拆成 banner0；「新任务」原来是 setTimeout 3.6 秒后出，排队时改成直接入队。
- 备份在 UI设计 的草稿目录（*.bak368）。

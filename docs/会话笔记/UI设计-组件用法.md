# UI 组件用法（v=333 起，代码在 v2/ui.js，样式在 v2/ui.css）

都挂在 `window.xmUI` 上，任何模块直接调用，不用 import。ui.js 在 main.js 之后加载，**在模块初始化时调用请等一下**：
```js
const ui = () => window.xmUI;            // 用的时候再取，别在模块顶层存
```

## 1. 教学卡 `xmUI.tutorial(steps, opts)`

```js
const tut = xmUI.tutorial([
  {title: '走两步试试', text: '按住 W A S D 在街上走，按住 Shift 跑。', keys: ['W', 'A', 'S', 'D'], need: 'all'},  // 四个键都按过才自动下一步
  {title: '和身边的东西互动', text: '看到「按 F」提示时按 F：进店、坐下、上车。', keys: ['F'], need: 'any'},      // 按一下就下一步
  {title: '去轮渡码头', text: '跟着屏幕上方的箭头走。', until: () => window.__v2.game.S.stamps['轮渡码头']},     // 条件满足自动下一步（每 0.25 秒查一次；这里的条件只是示例）
  {title: '打开手机', text: '按 Tab 打开手机，接单、看钱包、集印章都在这里。', keys: ['Tab'], btn: '开始玩吧'},     // 没有 need/until → 显示按钮
], {
  id: 'newbie',              // 填了就只播一次（记在 localStorage「xm.tut.newbie」）；不填每次都播
  skip: true,                // 右上角「跳过教学」，默认显示
  onDone() {},               // 走完最后一步
  onSkip() {},               // 点了跳过
});
tut.next(); tut.prev(); tut.go(2); tut.close(); tut.step;   // 控制器（id 已播过时返回 null）
xmUI.resetTutorial('newbie');                                // 测试用：清掉「已播过」
```
- 能高亮的键：`W A S D E F G J M C Q R T H B Tab Shift 空格 Esc 回车 ↑ ↓ ← → 1 2 3 4`。按到哪个，哪个键帽变绿、按一下有下沉动画。
- 卡片在屏幕上方正中（指路胶囊下面），一次只会有一张；再调一次会替换掉旧的。

## 2. 浮字

```js
xmUI.money(+40);   // 钱包旁边飘绿色「+¥40」；负数飘红色「−¥25」
xmUI.stamina(+35); // 体力条旁边飘「体力 +35」；负数「体力 −5」
xmUI.float('打卡成功 · 日光岩', {kind: 'info'});                 // 屏幕正中
xmUI.float('+3 分', {at: [x, y], kind: 'gain'});                  // 指定屏幕坐标
xmUI.float('很香！', {at: document.querySelector('#gshop'), kind: 'up'});   // 贴在某个元素左边
```
- kind：`gain` 绿底、`cost` 红底、`up` 浅绿、`down` 浅红、`info` 奶油色。
- **钱的浮字默认是自动的**：钱包余额一变（ride.G.money），自动飘 +¥ / −¥。所以玩法里花钱、挣钱**不用再调 `xmUI.money()`**，否则会飘两次。要自己控制就 `xmUI.autoMoney = false`。
- 体力不自动（走路时体力一直在变，会刷屏），吃东西、睡觉这类一次性加减请自己调 `xmUI.stamina(n)`。

## 3. 其他已有的
- 开始界面：加载完弹出；同一个标签页刷新不再弹；网址加 `?notitle` 不弹；调用 `window.__v2` 的任何函数会自动收起。
- 「按 F」提示：给元素 `class="panel xprompt"`，里面放 `<kbd>F</kbd><div><span>主文字</span><small>副文字</small></div>`，显示时 `style.display = 'flex'`。
- 菜单：`class="panel xmenu"`，结构见 tower.js 的 openMenu（`.mhd` 标题、`.mi[data-i]` 每一项、`.mft` 底部说明）。

## 4. 给新手教学的简化接口（v=336 起）：ctx.ui.teach / ctx.ui.tip

`ctx.ui` 就是 `window.xmUI`（ui.js 在 main.js 跑完、`window.__v2` 建好后挂上去）。**模块初始化时 ctx.ui 可能还没有**，请在用的时候再取：`const ui = ctx.ui || window.xmUI;`

```js
const t = ctx.ui.teach({step: 1, total: 3, title: '走一走', text: '按住 W A S D 走，按住 Shift 跑。', keys: ['W', 'A', 'S', 'D', 'Shift'],
                        skip: () => {/* 可选：传了就显示「跳过教学」，点了先关卡片再调它 */}});
t.done();   // 绿色打勾动画，约 0.75 秒后自动关
t.close();  // 直接关
ctx.ui.tip({title: '小提示', text: '按 M 打开大地图', keys: ['M'], ms: 5000});   // 一次性小卡：ms 后自动关（默认 5 秒），按 Esc 也关；返回 {close()}
```
- teach：按到 keys 里的键，键帽变绿；**不会自己翻页**，什么时候 done() / 下一步由你决定。再调一次 teach 会替换上一张。
- 教学卡元素 id 是 `#xmtut`（tutorial.js 占位用了 `#xtut`，两边样式会叠，我这边已经改名避开；你那边的占位样式可以删了）。
- tip 在屏幕上方正中；有教学卡时自动挪到下面（底栏上方），不会叠在一起。

## 5. 界面昼夜主题（v=358 起）
- 跟着画面时段自动换：`<html data-tod="day|dusk|night">`，由 ui.js 挂在 `ctx.onTod` 上写（沙盘算白天）。颜色 1.6 秒渐变。
- 手动：`xmUI.setTheme('night')`；天气预留：`xmUI.setWeather('rain')` 变灰、对比度低，`xmUI.setWeather('')` 恢复。
- **新界面只用 `var(--ui-*)`，不要写死颜色**，不然夜里会剩一块白的。常用变量：
  - 卡片底：`--ui-hi`（上沿高光）→ `--ui-cream` → `--ui-cream2`；描边 `--ui-rim`，厚度阴影 `--ui-rim2`
  - 字：`--ui-ink`（正文）、`--ui-text2`（说明）、`--ui-dim`（灰字）
  - 里层小底：`--ui-paper` / `--ui-paper2`、小标签 `--ui-chip`、价格胶囊 `--ui-tag`、悬停 `--ui-hover`、按钮白底 `--ui-white`
  - 强调：`--ui-orange` / `--ui-orange2` / `--ui-orange-d`（按钮阴影）、橙色字用 `--ui-orange-t`；`--ui-mint` / `--ui-mint2` / `--ui-mint-d`
  - 绿 / 红 / 蓝小标签：`--ui-gr-bg` + `--ui-gr-t`，`--ui-rd-bg` + `--ui-rd-t`，`--ui-bl-bg` + `--ui-bl-t`
  - 阴影：`color-mix(in srgb,var(--ui-shc) 18%,transparent)`
- 最省事的是直接给面板加 `class="panel"`，底色、描边、阴影、字色都会跟着变。
- 开始界面、加载画面不跟时段变。

## 6. 弹窗排队 `xmUI.popup`（v=369 起）
- 盖章、主线完成 / 支线完成 / 新任务、新的一天、委托完成、集齐片区，现在都排队一张一张出，间隔 0.45 秒，点一下就跳过。教学卡会等弹窗全部出完再出。
- 新弹窗接进来：`xmUI.popup({el, show, hide, ms, key})`
  - `el`：弹窗元素，点它跳过（可省）
  - `show()`：排到时才调用，在这里填内容并显示
  - `hide()`：停留时间到或被点掉时调用
  - `ms`：停留毫秒，默认 3000
  - `key`：同 key 的弹窗还没出时，只保留最新那张
- `xmUI.popupBusy()`：还有没有弹窗在出或在排；`xmUI.popupSkip()`：跳过当前这张。
- 有弹窗时 `<body>` 带 `.xpop`：教学卡、小提示（`#xmtut`、`#xtip`）会先淡出让位。
- 写法参考 game.js 的 `pop()`：先判断有没有 `window.xmUI.popup`，没有就照旧直接显示。
- **暂停 / 恢复（v=590 起）**：`xmUI.hold(key)` / `xmUI.release(key)` / `xmUI.held()`。打工 C 模式、功夫茶、沙狐球这类面板打开时调 hold，关掉时 release（几处同时 hold，全部 release 才恢复）。暂停时：弹窗排着不出（正在出的那张收起、放回队首），只出带 `pass: true` 的；教学卡、小提示藏起来，按键不算教学进度；body 带 `.xhold`。

## 7. 影音界面 `mediaui.js`（v=369 起，ui.js 已经引入，直接用 window.xmUI / ctx.ui）
四个组件只管界面，播放仍走 media.js 的 player。字段和 mediadata.js 的 FILMS / SONGS 一致，可以直接传。

**选片卡** `const pk = xmUI.mediaPicker(list, onPick, opts)`
- list 每项：`{id, title, en, dur 秒, sub 简介, author, cover 封面图（可省，省了用渐变占位）, price 票价（0 或不写 = 免费，按钮显示「开始放映」）, tag 小标签}`
- `onPick(item)`：点按钮、双击或按回车时调用；返回 `false` 面板不关，比如钱不够时配合 `pk.msg('钱不够，还差 ¥5')`
- opts：`{title, money 余额（右上角显示）, sel 默认选中 id, onClose}`
- 方法：`pk.close() / pk.msg(text, bad=true) / pk.select(id) / pk.update(list) / pk.setMoney(n)`
- 打开时接管 ↑↓、回车、Esc，并退出鼠标锁定

**KTV 点歌台** `const ktv = xmUI.karaoke(songs, opts)`
- songs 每项：`{id, title, orig 原曲名, author, dur, lyrics:[[秒,'一行'],…]}`
- opts：
  - `onPlay(song)`：开始唱这首，在这里调 player.play，放完调 `ktv.ended()`
  - `onPause / onResume`
  - `onStop`：队列唱完了
  - `onClose`：只是收起点歌台，歌照唱
  - `open:false`：创建时不弹出
- 方法：`add(id) / top(id) / remove(id) / next()` 切歌 `/ toggle()` 暂停继续 `/ ended() / stop() / open() / close()`；属性 `now / queue / paused / isOpen`
- 面板里：歌单可搜索；「点歌」加进队列，正在唱的那首和已点的会标出来；已点队列可以置顶、删除；有暂停 / 继续、切歌按钮；空格暂停，N 切歌，Esc 收起

**大屏歌词** `const ly = xmUI.lyrics({w:1280, h:720, dom:false})`
- `ly.canvas` 直接拿去做 `new THREE.CanvasTexture(ly.canvas)` 贴到 KTV 大屏
- 每帧调 `ly.update(player.time)`，返回 true 时再设 `texture.needsUpdate = true`（大约每秒变 4 次，不会每帧重画）
- `ly.set(song)` 换歌，`ly.clear()` 回到「点一首歌开唱吧」待机画面，`ly.remove()` 删掉
- 画面：当前行逐字变黄，下一行小一号预告；前奏、间奏显示倒计时圆点；左上角歌名和原曲署名，底部进度条
- `dom:true` 会另外放一个浮层预览，调试用

**播放控制条** `const bar = xmUI.playbar(opts)`
- opts：
  - 内容：`title, sub`
  - 进度：`getTime()` 返回 player.time，`getDur()` 返回 player.duration
  - 初始状态：`paused, volume 0–1`
  - 按钮：`skip:true` 显示「切歌」，`exitText` 退出按钮文字，默认「离场」
  - 回调：`onToggle(paused)` 调 player.pause / resume，`onVolume(v)` 调 player.setVolume，`onSkip()`，`onExit()` 调 player.stop
- 方法：`bar.update({title, sub, paused}) / bar.setPaused(b) / bar.close()`
- 每 0.25 秒自己读一次 getTime 刷新进度；条在底栏上方居中

## 8. 屏幕分区（v=443 起，规则都在 ui.css「屏幕分区」一节）
新加的浮层请照这几个区域放，同时出现时就不会互相压住：
- **顶部正中 · 通知带**，从上往下依次是：
  1. 地铁报站条 #xmann、跨海横幅 #xmsea、开车导航 #rnav、小游戏计分条 .xhud（同一时间一般只会有一个）；
  2. 任务指路胶囊 #qarrow，上面有东西时自动往下让；
  3. 大字提示 #toast；
  4. 弹窗队列（盖章 #gstamp、任务完成 #qdone、新的一天 #gday），上面有东西时也往下让。
- **左上 · 教学区**：通知带里有东西时，教学卡 #xmtut、小提示 #xtip 自动从正中挪到左上地名下面。教学卡在正中时，大字提示放到教学卡下面。
- **底部正中 · 操作带**：
  - 底栏上方是播放控制条 .xbar；
  - 「按 F」提示 .xprompt / .xhint 平时在 bottom:118px，有控制条时让到 190px；
  - 小提示在「按 F」提示的上面。
- **正中 · 面板**：菜单、选片卡、点歌台、闸机面板。面板打开时，「按 F」提示和教学卡先收起；和控制条同时开着时，面板变矮。
- **层级**：场景浮标 #xent 7 < 通知带 7–9 < 弹窗 11 < 面板 12–13 < 教学卡 14 < 全屏放映 30 < 播放控制条 31。
- 新加顶部浮层的话：给 body 加一个 class（参考 metroui.js 的 `body.xmann`），再在「屏幕分区」那一节加一行让教学卡靠左。

## 9. 打工界面 `workui.js`（UI设计 12-03，phone_ui.js 引入，挂在 window.xmUI）
数据和逻辑在玩法设计的 `ctx.work`，界面只读它：
- `ctx.work.jobs()` → `[{id, title, shop, where, hours:[开门分钟, 打烊分钟], open, pay:{base, per, unit}, lv, rank, xp, xpNext（满级 null）, st, ad, boss:{n}, at, shifts, best, locked（没开放的原因，可省）, how（玩法说明，可省）, ranks（1～5 级称号，可省）}]`
- `ctx.work.go(id)` 点「去上班」（手机界面自己收起）；`ctx.work.cur()` 正在上班的岗位 id；数据变了 `ctx.emit('work')`，开着打工页会自动重画。
- id 用 `milktea / waiter / courier / cook`。横幅图 `assets/ui/job/job_<id>.webp`，老板头像 `assets/ui/npc/job_<id>.webp`，App 图标 `assets/ui/icons/work.png`，都由 `tools/v2/ui_art_export.py` 从 `raw/ui_1203/{job,npc}/` 导出；没图时用色块和表情占位。

界面函数：
- `xmUI.workIn({job, line})`：打卡上班提示（老板头像 + 一句话），走弹窗队列，停 3.2 秒。`job` 可以是 id 或 jobs() 里的对象。
- `xmUI.workHud({job, rows:[[名, 值], …], left})` → `{set({rows, left}), close()}`：右侧 HUD 列最上面的记分牌，`left` 是剩余秒数（≤20 秒变红跳动，传 null 不显示）。开着时 body 带 `.xwork`。
- `xmUI.workResult({job, base, per:{n, amt, unit}, tips, bonus, total, stars, line, lvUp:{lv, rank}, onClose})`：下班结算（正中，背后变暗）。不会自动消失，点「好的」或按 Enter / Space / Esc 关，关的时候调 `onClose`（钱在这里加）。会顺手关掉记分牌。`total` 不传就自己加。

## 10. 运动界面 `sportsui.js`（UI设计 12-04，phone_ui.js 引入，挂在 window.xmUI）
游泳、广场舞的节奏条是外包 `v2/rhythm.js`（任务书 29），不在这里。
- `xmUI.sportMode(on)`：运动开始 true、结束 false。藏掉右侧 HUD 列、底栏、任务指路、地名、「?」、按 F 提示（body.xsport），并 `xmUI.hold('sport')` 让弹窗、教学卡先排着。
- `xmUI.countdown(n=3, onGo, goText='开跑！')`：正中大字倒数，数到 0 调 onGo。
- `xmUI.sportHud({icon, title})` → `{set(o), close()}`：顶部正中计时牌。`o` 里能给 `time`（秒，大字）、`best`、`lap / laps / lapTimes`、`stamina`（0~1，竖条，<25% 变红）、`sprint`（冲刺时体力条描橙边）、`pace: 'ahead'|'behind'`（大字变绿 / 变红）、`extra: [[名, 值]]`（投篮挑战放进球数）。
- `xmUI.dirPick({cols=3, rows=2, onPick(i)})`：点球选方向，球门格子从左上到右下编号 0~5；方向键 / WASD 移、空格或回车确认，也能鼠标点。
- `xmUI.charge({label, speed, sweet: [a, b], onRelease(v)})`：按住空格或左键蓄力，0~1 来回涨落，松开回调；进绿区时外框变绿。
- `xmUI.angle({label, min, max, sweet: [a, b], speed, onLock(deg)})`：半圆表，指针来回摆，按空格或点击锁定。投篮先 angle 再 charge。
- `xmUI.sportResult({icon, title, main, sub, rows: [[名, 值]], record, prize, line, onClose})`：成绩弹窗；record 为真时有彩纸和「新纪录」印章；点「好的」或回车 / Esc 关。
- 手机「运动」App：读 `ctx.sports.stats()` → `[{id, n, icon, place, best（文本）, times, rank, board: [{n, v, me}], tip}]`；数据变了 `ctx.emit('sports')`。
- 秒数格式化：`xmUI.fmtTime(s)` → 「1:05.3」/「42.7」。

## 11. 生活 App `lifeui.js`：网购、家居（摆放模式）、我的店（UI设计 12-05，phone_ui.js 引入）

只做界面，按钮只调回调。玩法设计提供 `ctx.life`，状态变了 `ctx.emit('life')`，开着的页面会重画。没接上时页面照样能看，按钮提示「还没接上」。

| 接口 | 说明 |
|---|---|
| `owned() → [{id, placed, home}]` | 已买的家具，`id` 对 `shop_items.json` 的 furniture |
| `onBuy(item)` → `true` / `false` / `'提示文字'` | 下单时购物车每一行调一次。`item` = 商品数据 + `{kind: 'online'/'furniture'/'cat'/'car'/'sea', qty}`。界面不扣钱 |
| `onPlace(item, spot)` | 摆放模式里左键放下时调用。`spot = {home, c, r, rot(0~3), w, d, x, y, z, yaw}`：<br>`c`、`r` 是左上角的格子；`w`、`d` 是转过之后的宽和深；`x`、`z` 是脚印中心的世界坐标；`yaw = 格子的 yaw + rot × 90°` |
| `onStow(id)` | 家居里点「收起」 |
| `biz(id) → {owned, canBuy, need, level, staff: [下标], today: {t, pct, income 今天进账, rev 营业额}, days, reviews: [{t, good}]}` | 店铺状态。`id` 是 `milktea` / `bbq` / `noodle` |
| `onBizBuy(id)`、`onBizUpgrade(id)`、`onBizHire(id, k)` | 盘店、升到下一档、雇第 `k` 种员工。返回字符串时，界面把它当失败提示显示出来 |

**摆放模式**也可以单独调用：`xmUI.placeMode({home, item: {id, n, size: [宽, 深]}, onPlace(spot), onCancel()}) → {close(), rotate(), spot()}`。
- 格子读 `ctx.homeGrid[home]`：先铺一层淡色格子，黄色是要留空的格子。
- 脚印和半透明体块跟着鼠标走，能放是绿色、放不下是红色；白色三角是家具正面朝向。
- 操作：R 旋转，左键放下，Esc 或右键取消。
- 进入时收起手机，退出鼠标锁定，弹窗先排队（`xmUI.hold('place')`）。如果鼠标锁着，就用屏幕中心瞄准。

**图片**：
- App 图标在 `assets/ui/icons/app_{shop,home,biz,cat}.png`。
- 商品图标到了以后放进 `raw/ui_1203/life/items/<商品 id>.png`，跑一遍 `python tools/v2/ui_art_export.py`，就会导出到 `assets/ui/life/items/<id>.webp`。`ui_art.js` 的 `LIFE_ART.items` 记着哪些已经有图，没有图的用色块加 emoji 占位。
- 测试页：`v2/test_lifeui.html`。它用的是假的 ctx 和一间 10×8 格的屋子。

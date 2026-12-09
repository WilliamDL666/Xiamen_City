# 每日委托完成弹窗返修（v=674，2026-12-10）

按一周任务书「〇点五」返修，不开始下一件明信片。

- 根因：daily.notify同时调用toast和quests.banner，两个完成提示重叠；ui.css又把任务卡橙色标题绝对定位到卡片外。
- daily.js：优先只显示原任务完成卡；没有卡片接口时才降级toast。单条、全部完成的金额及结算规则不改。
- ui.css：橙色标题回到卡内正常文档流，标题、委托名、奖励和说明竖向排列；限制视口宽度、允许长字换行。点一下跳过也放入卡内，避免负bottom制造滚动条。其他模块仅升缓存版本。
- 回归：原每日委托17项通过；check_daily_notice.mjs的4组检查通过，覆盖单条/全完成×卡片/回退提示，一次只发一条；daily.js语法检查通过。
- 整城实玩：QA域名的页面完整加载原index.html的main.js/ui.js和城市模块，未使用精简场景或模拟完成事件。临时操作面板只备份存档、通过game.advance寻找含小吃委托的游戏日、调用原daily.go前往目标。实际按F打开中山路小吃摊，在原商店界面分别购买鸭肉粥与姜母鸭，两条委托都由原消费事件完成。
- 最终截图为姜母鸭委托：标题「今日委托完成！」、委托名、+¥20奖励分开。DOM记录各行间距为正，scrollHeight/clientHeight及scrollWidth/clientWidth相等，没有内外滚动溢出。最终页面控制台无error。
- QA原存档启用了无限钱包，因此没有以余额差验证金额；奖励金额由规则回归及原交易/完成状态验证。日期通过正常advance选择测试，不把推进日期当成实际等待天数。
- 仅打开一个整城页面；测试前没有运行Blender。已恢复QA域名原localStorage并关闭页面，未使用localhost用户存档。临时页面在raw，不提交。

截图：`docs/img/codex/daily_complete_full.jpg`。
记录：`daily_full_before.json`、`daily_full_after.json`、`daily_full_final_state.json`、`daily_popup_layout.json`。前两份对应首次鸭肉粥；最后两份对应最终姜母鸭复测。

菜单15图已按用户新要求单独提交并推送，提交95b5460，路径raw/shop_1208；尚未贴进三家打工店，原稿和本地ZIP未重复提交。

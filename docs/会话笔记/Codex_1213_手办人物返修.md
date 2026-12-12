# 1213 第一件 · v812 · 3b26c267
- 拉长躯干四肢，按颈骨重做头身比例、鹅蛋脸、耳朵和发束，增加连指手、衣物褶皱与运动鞋。照旧档读外观。
- drive.js 只暴露换衣函数，avatar.js 在事件系统建好后同步驾驶员，修正旧档开车变橙衣。
- [男款](../img/codex/toy_boy.jpg) · [女款](../img/codex/toy_girl.jpg) · [五组脸](../img/codex/toy_faces.jpg) · [三视图](../img/codex/toy_angles.jpg) · [九种动作](../img/codex/toy_actions.jpg)
- [整城步行](../img/codex/softcity_walk.jpg) · [驾驶](../img/codex/softcity_drive.jpg) · 用 ?figure803 回看返修前。
- qa1.localhost 单页，15 骨骼、权重、九姿态、上下车旧档一致性通过。单人同机位 80 帧同步绘制，末轮中位 0.5 → 0.4 ms，P95 1.0 → 0.9 ms。前一轮中位多 0.1 ms，整城性能另测。
- 用户要求继续卡通化、细化造型。后续界面用奶油白和橙色，配柔光转台。

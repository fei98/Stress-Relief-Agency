# 解压事务所

海边小屋刚收到一箱厨具。揭开五条透明胶，顺着弧面慢慢撕下一张纸标。接下来，给外婆做一份柠檬挞，修好爸爸留下的旧掌机。

**海边的新家 · 0.2.0**　[打开独立游戏](index.html)　·　[当前主线与扩关计划](docs/workshop.md)　·　[安卓登录与存档指南](docs/android-account.md)

## 怎么玩

下载根目录的 `index.html`，用支持 WebGL 2 的 Chrome、Edge 或 Safari 打开。画面、交互和音效都在文件中，可离线游玩。安卓调试包使用同一份游戏内容。

| 委托 | 动手试试 | 还想再玩一会儿 |
| --- | --- | --- |
| 01 拆开新厨房 | 揭四条横封和中缝，斜揭钢盆圆标，转动糖浆瓶找纸标接缝 | 换种封法继续撕，试试不同的卷角与瓶身朝向 |
| 02 做一份柠檬挞 | 压破四排气泡，挤取柠檬汁，用香草与可可裱花 | 自由捏泡泡，再挤半颗柠檬。最近一次装盘的作品留在纪念册 |
| 03 尘封的童年 | 给旧掌机拆箱、清洁、拆盖、换件、组装、贴膜，开机接星 | 换件位置会变。打开电池盖找找小时候的照片 |

- 从第一关开始，普通完成就能解锁下一关。每关五项可选目标，重玩按单项累计。没有计时门槛。
- 完成剥离或挤压后，画面停在成果上。点「再撕一箱」「再捏一张」可以自由玩，随时点「继续」离开。自由玩不会改掉刚才的成绩。
- 右上角齿轮可以调整游戏音量和动态效果。关卡中点喇叭可静音。灯泡提供线索或具体做法，回转箭头重试当前步骤。
- 左上角头像打开个人中心。可以修改昵称和头像、查看统计、导出和恢复存档。浏览器按地址区分存档，换地址或换设备前请先导出。
- 安卓支持配置 TapTap 登录和官方云存档。未配置的调试版使用游客模式，正式授权和跨设备同步需要为本游戏创建应用并联调。

## 从旧版升级

旧版《纸船归航》的 30 份委托已归档。新主线沿用同设备原游客的昵称、头像与音效开关，独立记录通关、星星和作品，首次从第一关开始。在原地址或同签名应用的「存档管理」可以导出旧版备份，只能在旧版恢复。请在卸载或清除数据前备份。

[旧版 30 关规划](docs/levels-01-30.md) · [场景与材质设计稿](docs/game-design.md) · [早期逐项核对清单](docs/implementation-checklist.md)

## 本地开发

使用 Node.js 20 或更新版本，无需安装前端依赖。预览服务只监听本机 [8080 端口](http://127.0.0.1:8080/)。

```sh
node tools/build.mjs
node tools/preview.mjs
```

[关卡表](game/levels.json) 决定主题、步骤、目标、纪念物和停留按钮。[主线规则](game/campaign.js) 负责顺序解锁、分页、计分和扩关。工作台场景在 [钢盆与糖浆瓶](game/labels.js) 和 [柠檬挞](game/tart.js) 中，透明胶使用 [多条封箱控制](game/carton.js) 与原型的 WebGL 网格。打包器会读取 `demo/parcel-trio.html` 和 `demo/childhood.html`，原型可单独运行。请修改源文件后重新打包。

## 验证

```sh
node tools/build.mjs --check
node --test tests/*.test.cjs
python tests/playthrough.py --continuity
python tests/playthrough.py --point --width 1280 --height 820
python tests/audio.py
python tests/center.py
python tests/expansion.py
```

浏览器测试使用 Python 3、Playwright、Chromium、NumPy 和 OpenCV，使用独立浏览器数据。触屏回放会按顺序完成委托并检查星星、锁定入口、自由玩、刷新续玩和图案恢复。扩关测试只在内存中添加测试关，验证追加关卡与旧存档的衔接。音频检查使用离线输出，手机扬声器听感和真人的主动复玩意愿仍需实际体验。

安卓工程需要 JDK 17、Android SDK 35 和 PowerShell 7。执行 `pwsh -File android/build.ps1`，已有依赖缓存时可以附加 `-Offline`。配置变量、包名、签名和换机测试见[安卓指南](docs/android-account.md)。

# 解压事务所

一款可以用单指操作的解压解谜游戏。玩家从一间海边邮局出发，帮客人拆包、分信、接通水路、修复掌机、操纵皮影，最后把纸船送回港口。

**纸船归航 · 六章 30 关试玩版**

[打开或下载独立游戏文件](index.html)　·　[前 30 关规划](docs/levels-01-30.md)　·　[玩法设计稿](docs/game-design.md)

## 开始试玩

下载仓库根目录的 `index.html`，用支持 WebGL 2 的 Chrome、Edge 或 Safari 打开。美术、交互与委托内容均包含在单个文件中，可离线运行。GitHub 文件页展示的是源码，可用页面上的下载按钮保存 HTML。

- 选「开始委托」按推荐顺序体验，或从「全部 30 关」直接挑一关。通过普通委托即可继续，未集齐五星也能玩后面的关卡。
- 用手指或鼠标按住物件拖动。灯泡先提供线索，再按需展示分步解法。回转箭头可重置当前步骤。
- 试着把边缘露出的爪印纸签向内抽。按委托人心愿挑选回信邮戳。第 15 关沿用掌机专属成就与隐藏照片。
- 星星可以跨次累计。每次存档保存在当前浏览器，换浏览器、换访问地址或清除站点数据会影响读档。禁用存储时可在本次会话中游玩。

## 开发与验证

使用 Node.js 20 或更新版本，无需安装前端依赖。在仓库根目录运行以下命令。

```sh
node tools/build.mjs
node tools/preview.mjs
```

预览仅监听本机的 [8080 端口](http://127.0.0.1:8080/)，可以通过命令行参数改端口。按 Ctrl+C 退出预览。

`game/levels.json` 保存关卡、故事和成就，`game/` 下的脚本处理绘制、输入、关卡判定和存档。构建脚本会把 `demo/parcel-trio.html` 与 `demo/childhood.html` 嵌入主游戏。修改源码后重新构建根目录的 `index.html`。

```sh
node tools/build.mjs --check
node --test tests/catalog.test.cjs tests/machines.test.cjs tests/routes.test.cjs
```

浏览器回放另需 Python 3、Playwright、Chromium、NumPy 和 OpenCV。已安装这些依赖时运行下列命令。测试使用独立浏览器上下文，不会修改玩家的存档。

```sh
python tests/playthrough.py
python tests/playthrough.py --point --width 1280 --height 820
python tests/playthrough.py --continuity
```

## 从哪里开始读

| 想了解什么 | 入口 |
| --- | --- |
| 前 30 关的场景、解谜方法、每关目标和重玩挑战 | [前 30 关规划](docs/levels-01-30.md) |
| 玩家第一次上手做什么，熟悉操作后还有哪些新选择 | [游戏设计方案](docs/game-design.md) |
| 关掉声音如何判断剥离是否自然 | [撕胶带的逐段表现](docs/game-design.md#art-tape) |
| 怎样用一只玻璃瓶串起几章内容 | [从旧瓶子到彩玻灯](docs/game-design.md#cross-chapter-example) |
| 先验证哪些假设，怎样判断一项工作可以通过 | [逐项核对清单](docs/implementation-checklist.md) |

## 最先要回答的两个问题

**关掉声音和振动，能看出胶带粘得有多紧吗？**

玩家斜着拉起胶带，靠近手指的一侧先脱离纸箱。遇到粘得牢的一段，带身绷紧、弧度变小，随后一小段突然松开。拇指停住时，剥离也要跟着停下。

**学会撕胶带以后，下一次为什么还想玩？**

第一次揭开包装是为了看看里面装着什么。下次接到翻新委托，玩家可以保留旧标签，或揭下它做成装饰画。熟悉的动作开始影响物品的去向和店里的陈设。

## 核对重点

- 第 6 关接纳多种配平方式。第 13 关普通通关和无泄漏挑战可以采用不同的操作顺序。第 17、20 关分别体验独立关节和联动关节。
- 在第 15 关复测[胶带表现](docs/implementation-checklist.md#tech-tape)，或在第 30 关验证多步骤之间的保存与恢复。
- `--continuity` 会检查零星过关、两次成绩合并、多页面保存不同关卡、提示和重试、替代航线及恢复进度。
- 浏览器回放用于核对可达性。真机的手指遮挡、发热、触感和真实玩家的首玩用时、复玩意愿需另测。

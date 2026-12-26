# 解压事务所

一款以物品触感和玩法成长为核心的手机解压游戏。玩家在自己的小店里接下委托，拆开包装、清洗旧物、回收材料，再把它们做成能放进店里的新物件。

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
python tests/playthrough.py --levels 6,15,17,30 --point --width 1280 --height 800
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

第一轮建议先用透明胶带、湿海绵和带污渍的物件分别验证剥离、挤压和清洗。等这三种反馈在手机上经得起静音试玩，再用一小组连续委托检验玩家是否愿意主动尝试新玩法。

下一次核对可以直接从 [TAP-01 至 TAP-04](docs/implementation-checklist.md#tech-tape) 开始，在清单末尾的[记录模板](docs/implementation-checklist.md#check-evidence)中留下观察结果。

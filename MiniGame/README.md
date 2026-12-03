# 幸运盲袋 · 微信小游戏版（国区）

国区走微信小游戏（个人主体，免费 + 广告），外区走 App Store。规则和关卡与网页版共用，画面从网页版原样烘焙。

## 目录

- `game.js` / `game.json` / `project.config.json`：小游戏入口和配置（横屏）。用微信开发者工具「导入项目」选本文件夹。
- `js/core.js`、`js/levels.js`：从 `Game/` 原样复制，**不要在这里改**，改 `Game/` 后重新跑打包脚本。
- `js/layout.js`：烘焙时从网页版量出的坐标，自动生成。
- `js/scenes/`：首页、接单、柜台、回信四个画面。
- `images/`：主包图片；`items/`：货品图分包；`audio/`：音乐音效；`fonts/`：像素字体子集。

## 网页版改了画面以后

```bash
node tools/minigame/bake.cjs      # 从网页版截图、量坐标（需要 playwright）
python3 tools/minigame/pack.py    # 压缩图片、复制规则、裁字体
node tools/minigame/sounds.cjs    # 音效有改动时
```

电脑上快速看：在 `MiniGame/` 起一个静态服务，把 `tools/minigame/shim.html` 复制进去打开（只用于调试，不随包发布）。

## 现在能玩的

首页 → 接单 → 舀珠倒盘 → 点货架取货 → 封箱寄出 → 回信 → 下一单（第一章十关）。第一单有小手引导。
还没做：选关街道、店务（订单册、图鉴、陈列、设置）、赠品、第二章起的街景接单页、广告。

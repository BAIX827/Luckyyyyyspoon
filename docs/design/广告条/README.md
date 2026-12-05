# 广告条（12/03 老大定）

## 两个版本，同一份代码

| | 外区版 `LuckyBags` | 国区版 `LuckyBagsCN` |
| --- | --- | --- |
| Bundle ID | `com.luckybags.pixelshop`（原 App 记录） | `com.luckybags.pixelshop.cn`（要新建 App 记录） |
| 收费 | 免费下载，第一章免费；内购买断解锁第 2–10 章 | 付费下载，一百关全开 |
| 广告 | 顶部一条 AdMob 横幅，买了完整版就没有 | 没有，也不链接广告 SDK |
| 销售范围 | 去掉中国大陆 | 只勾中国大陆（需要版号） |

Xcode 里切 Scheme：`LuckyBags` 打外区包，`LuckyBagsCN` 打国区包。国区版靠编译条件 `PAID_EDITION` 让完整版恒为已拥有。

## 广告条

- 位置：**最上面一条**（老大选乙）。草稿图见 `docs/drafts/2026-12-03-广告条/广告条位置-甲乙.jpg`。
- 游戏画面整体下移让出横条高度，广告不盖任何按钮；横条底下一条 2pt 深色分隔线，底色和纸色一致。
- 第一次拿到广告才撑开横条，之后刷新失败留着上一条，画面不跳。
- 买完整版或恢复购买成功，横条立即收起。
- 欧盟/英国等地区先弹 Google 的同意窗（UMP），然后弹一次苹果「允许跟踪」窗（12/05 加，个性化广告收入更高）；选不允许也照常放非个性化广告。
- 只有横幅，不放插屏、开屏、激励视频。

## AdMob ID

- `iOS/LuckyBags/Info.plist` 的 `GADApplicationIdentifier`：12/05 已换成正式 App ID。
- `App.swift` 里 `TopBanner.unitID`：12/05 已换正式横幅单元；Debug 包（Xcode 直接装机）仍用 Google 测试广告，防止误点被封号。

实际截图：真机装上后补。

## 隐私选项（12/05 老大选甲）

- 设置页「怎么玩」「重看开场」下面加同款按钮「隐私选项」，点开是 Google 的同意设置窗。
- 只有需要的地区（欧盟/英国/瑞士，UMP 判定 `privacyOptionsRequirementStatus == .required`）显示；其他地区、网页版、国区买断版都不显示。
- 设计图：`docs/drafts/2026-12-03-广告条/隐私选项-甲乙.jpg`。

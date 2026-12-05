# 《幸运盲袋》项目最高优先级美术要求

**整款游戏必须统一使用像素风。更改画风必须先由用户明确提出或确认。**

首页、开场、接单、打包、结算、图鉴和弹窗都遵守这一要求。场景、人物、盲袋、货品、包装、图标及动效以仓库现有像素素材为基准。新增素材应在游戏实际显示尺寸下保持清晰的像素边缘、轮廓和明暗层次，优先复用 `Game/assets/` 中的素材。

提到《飞机大厨》《美味的披萨》等经营游戏时，只借鉴接单节奏、柜台构图、道具上的直接操作和动作反馈。此类参考不构成改画风或改游戏题材的授权。优化界面时，把必要信息放在小票、图卡和货签等对应物件上，移除重复的说明文字。

货品颜色由像素图表现，货签只写库存数量。玩家看画面就能判断的事，界面无需再用文字解释。

取货采用一整面可操作的货架。先展示全貌，玩家点某个区域后镜头推近，在原货格上点取或拖走实物。全景与近景共用同一陈列布局。

## 给 agent 的项目记忆（2026-11-29 从 Claude 记忆整理）

- **玩法方向：解压打包 ASMR。** 参考短视频平台上的「打包发货」视频，目标是解压、顺滑、整齐的打包手感。老大明确说过（2026-11-26）：**顾客不用出场，游戏不需要故事。** 借鉴经营类游戏的顾客反应、熟客剧情等建议都被否了。判断改动看：手感和流畅度（箱子整齐、声音好听、少跳转、反馈温和不惩罚）。
- **必须检查的尺寸：** 手机（包括 SE 667×375 横屏）和 iPad 横屏都要看有没有裁切、重叠。
- **浏览器预览：** python http.server 读不了 iCloud 文件夹，要复制到 iCloud 外面再起服务。
- **iOS 编译检查（2026-12-04）：** 先 `rsync -a --delete --exclude .git` 到 `~/luckybags-build` 再在 `iOS/` 里 xcodebuild（scheme `LuckyBags`、`LuckyBagsCN`，模拟器 Debug，`CODE_SIGNING_ALLOWED=NO`），改好的文件写回 iCloud。SPM 锁在 GoogleMobileAds 13.13.0 / UMP 3.1.0。GMA 13 里不带参数的 `MobileAds.shared.start()` 是 async 版本，非 async 上下文要写 `start(completionHandler: nil)`。
- **TestFlight 上传（2026-12-05）：** 外区版 LuckyBags 在 `~/luckybags-build/iOS` 里 archive（Release, generic/platform=iOS, -allowProvisioningUpdates）后 `xcodebuild -exportArchive -exportOptionsPlist TestFlightExport.plist` 直接传 App Store Connect，命令行能用。build 号由 Apple 自动 +1（12-05 传的是 1.0 (12)），本地 archive 里还是 1；实际 build 号查 `$TMPDIR/LuckyBags_*.xcdistributionlogs` 里的 `cfBundleVersion`。GoogleMobileAds/UMP 缺 dSYM 的 warning 可以忽略。

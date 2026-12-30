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

- **微信小游戏发布与广告（2026-12-05 核对）：** 国区微信工程在 `MiniGame/`，当前仓库配置为游客 AppID（`touristappid`），上传前核对开发者工具里选用的正式小游戏 AppID。微信版尚未接广告。广告位由该小游戏后台的「流量主」创建，开通资格以账号当日页面为准。流程参考[腾讯广告小游戏流量主指南](https://training.tencentads.com/uploads/202406/p3QdnttL_FhMfKa.pdf)。

- **App Store Connect 首次内购（2026-12-05）：** 《幸运盲袋》iOS 1.0 已选 build 13。Full Game（`com.luckybags.pixelshop.fullgame`）已保存「解锁完整版」审核截屏，并已加入 iOS 审核草稿。当前界面从内购详情点「添加以供审核」，再从版本页点「添加以供审核」并选择同一草稿；两项都在草稿中后才可正式提交。此次版本校验仍缺审核联系信息、版本版权、内容版权声明、主要类别、年龄分级、澳大利亚英语描述／关键词／技术支持网址，以及 13 英寸 iPad 和带灵动岛的中等显示屏 iPhone 商店截屏。iOS 1.0 尚未加入草稿。参见[Apple 首次内购流程](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase/)。

- **luckyspoon 改名和双语（2026-12-06）**：商店名、两个 iOS target 的桌面显示名及游戏首页统一为小写 luckyspoon。iOS 使用应用语言偏好，支持英语和简体中文，语言仅作用于显示文字，存档键和商品 ID 保持稳定。英文文案在 `Game/english.js`，语言选择和界面本地化在 `Game/language.js`。新图标在 `iOS/LuckyBags/Assets.xcassets/AppIcon.appiconset/AppIcon.png`。
- **商店资料（2026-12-06）**：审核联系人已填，游戏免登录，版权署名为 2026 Yaxi Bai。[技术支持](https://baricyx.github.io/mix-bureau-support/lucky-bags/)已上线；澳洲英语版本页已保存描述、关键词，已上传两张 iPhone 中等显示屏截屏与一张 iPad 13 英寸截屏。年龄问卷已按含广告的单机游戏填写，计算分级 4+。Release 构建 1.0 (14) 已上传。iPhone 18 Pro 和 iPad Pro 13 英寸均已用实际 App 验证英语首页、关卡地图与切回简体中文的首页。
- **2026-12-07 核对**：1.0 (15) 已于 12 月 6 日 00:23 上传成功，修复英文小票窄屏颜色名和 scoop 单复数。38 项测试通过，667×375 中英文接单、舀珠、倒珠已实测。商店截屏留在 docs/app-store/en-AU/。Apple 登录已过期，恢复后核对构建 15 处理状态、版本页选用的构建、内容版权及 Full Game 同一审核草稿。上次版本页显示构建 13。
- **去 AI 味定稿（2026-12-28）**：11 处界面写法见 `docs/design/去AI味/README.md`，以后改界面照着来。小游戏烘焙固定用中文（`bake.cjs` 里 locale zh-CN），`shim.html` 复制进 `MiniGame/` 后能在电脑上点完整单，点完删掉。
- **TestFlight 1.0 (16)（2026-12-29）**：对应 main d13f259（去 AI 味、复查、试用修复、回信口语化），命令行上传成功，没有提交审核，版本页选用的构建没动。这个包没上真机试玩。
- **目录（2026-12-30）**：原来根目录的「设计文档」（幸运盲袋时期的方案、概念图、试玩录屏）已并入 `docs/design/早期设计-幸运盲袋/`，README 链接已改。

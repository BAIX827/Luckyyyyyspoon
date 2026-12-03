# 幸运盲袋 · 广告条（草稿 2026-12-03）

> 定稿见 `docs/design/广告条/`：老大选了乙（顶部），外区广告版 + 国区买断版两个包。

## 方案

- 只放一条固定横幅（AdMob 自适应锚定横幅），位置见 `广告条位置-甲乙.jpg`：甲 最下面 / 乙 最上面。
- 游戏画面整体让出横幅高度（手机横屏约 50pt，iPad 约 90pt），广告不盖任何按钮。
- 买了完整版（`com.luckybags.pixelshop.fullgame`）就不再显示广告；解锁弹窗加一行「去广告」说明，不另加按钮。
- 不放插屏、开屏、激励视频。

## 老大要做的

1. **App Store Connect 建内购**：我的 App → 幸运盲袋 → 「App 内购买项目」→ 新建「非消耗型」，产品 ID 填 `com.luckybags.pixelshop.fullgame`，定价、填中英文显示名和描述、上传一张解锁弹窗截图（审核用），状态到「准备提交」。之后提交新版本时把它一起勾上。
2. **注册 AdMob**：admob.google.com 用 Google 账号登录 → 填国家/时区/币种（收款币种之后不能改）→ 「应用」→ 添加应用 → iOS，App 已上架选「是」并搜索，没上架选「否」先手动建 → 记下 **App ID**（`ca-app-pub-…~…`）。
3. **建广告单元**：在这个应用下「添加广告单元」→ 横幅 → 名字填「底部横幅」→ 记下 **广告单元 ID**（`ca-app-pub-…/…`）。把 App ID 和广告单元 ID 发我。
4. **收款**：AdMob「付款」里填收款人信息和银行账户（收入满 100 美元才打款）；税务信息里按个人填 W-8BEN。
5. **app-ads.txt**：AdMob 会给一行文字，放在 App Store 页面里「营销网址/开发者网站」那个域名根目录下（我可以放到支持页）。
6. **隐私标签**（App Store Connect → App 隐私）：加上「标识符：设备 ID」「使用数据：广告数据」「诊断」，用途勾「第三方广告」；是否「用于跟踪」看第 7 步。
7. **ATT 跟踪弹窗**：开个性化广告收入更高，但第一次打开要弹苹果的「允许跟踪」窗。不弹也能放广告（非个性化），收入低一些。

## 代码要改的（定位置后我来做）

- iOS 壳：Swift Package 加 Google Mobile Ads SDK；Info.plist 加 `GADApplicationIdentifier`、`SKAdNetworkItems`（如开 ATT 再加 `NSUserTrackingUsageDescription`）；`PrivacyInfo.xcprivacy` 更新。
- `GameController`：WKWebView 让出横幅高度，横幅放在安全区内；完整版已买或 StoreKit 通知变化时收起横幅、网页高度恢复。
- 开发期用 Google 测试广告单元，真机上不点自己的真广告（会封号）。
- 欧盟/英国用户需要 Google UMP 同意弹窗（AdMob 后台「隐私和消息」里建一个，代码调一次）。

## 注意

- 外区版提交时：App Store Connect →「价格与销售范围」取消勾选中国大陆。国区买断版用新的 App 记录（`com.luckybags.pixelshop.cn`），付费下载，要版号。

- AdMob 在中国大陆基本没有广告填充，中国区玩家看不到广告、也没收益。国内广告平台（穿山甲、优量汇等）一般要求公司主体。
- 中国区 App Store 上架游戏本身就需要版号，跟加不加广告无关。

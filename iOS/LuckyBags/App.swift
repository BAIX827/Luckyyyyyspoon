import StoreKit
import UIKit
import WebKit
#if canImport(GoogleMobileAds)
import AppTrackingTransparency
import GoogleMobileAds
import UserMessagingPlatform
#endif

/// The one-time purchase that opens chapters two to ten. Chapter one is free.
@MainActor
final class FullGameStore {
    static let productID = "com.luckybags.pixelshop.fullgame"
    var onChange: (() -> Void)?
    private var updates: Task<Void, Never>?
    private var product: Product?

    init() {
        // Purchases approved later (Ask to Buy, pending payments) and refunds arrive here.
        updates = Task { [weak self] in
            for await result in Transaction.updates {
                guard case .verified(let transaction) = result else { continue }
                await transaction.finish()
                if transaction.productID == Self.productID { self?.onChange?() }
            }
        }
    }

    deinit { updates?.cancel() }

    func owned() async -> Bool {
        #if PAID_EDITION
        // 买断版（国区）：下载即完整版，没有内购也没有广告。
        return true
        #else
        for await result in Transaction.currentEntitlements {
            if case .verified(let transaction) = result, transaction.productID == Self.productID,
               transaction.revocationDate == nil {
                return true
            }
        }
        return false
        #endif
    }

    private func loadProduct() async throws -> Product? {
        if let product { return product }
        product = try await Product.products(for: [Self.productID]).first
        return product
    }

    func price() async -> String? {
        try? await loadProduct()?.displayPrice
    }

    func purchase() async -> String {
        do {
            guard let product = try await loadProduct() else { return "unavailable" }
            switch try await product.purchase() {
            case .success(.verified(let transaction)):
                await transaction.finish()
                return "owned"
            case .success(.unverified):
                return "failed"
            case .userCancelled:
                return "cancelled"
            case .pending:
                return "pending"
            @unknown default:
                return "failed"
            }
        } catch {
            return "failed"
        }
    }

    func restore() async -> String {
        do { try await AppStore.sync() } catch { return "failed" }
        return await owned() ? "owned" : "none"
    }
}

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication,
                     configurationForConnecting session: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let configuration = UISceneConfiguration(name: "LuckyBags", sessionRole: session.role)
        configuration.delegateClass = GameScene.self
        return configuration
    }
}

final class GameScene: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession,
               options connectionOptions: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = GameController()
        self.window = window
        window.makeKeyAndVisible()
    }
}

/// Each message runs on the main actor. The revision check and atomic file
/// replacement form one transaction, including the order and its earnings.
final class StoreBridge: NSObject, WKScriptMessageHandlerWithReply {
    let fullGame = FullGameStore()
    /// Called after a purchase or restore that unlocks the full game, so the ad bar can go away.
    var onUnlocked: (() -> Void)?
    /// 欧盟等地区：设置页「隐私选项」。外区版由 GameController 接上 Google UMP；买断版恒为不需要。
    var privacyRequired: () -> Bool = { false }
    var openPrivacy: (() -> Void)?
    private func saveURL(_ slot: String = "current") throws -> URL {
        let base = try FileManager.default.url(for: .applicationSupportDirectory,
                                                in: .userDomainMask, appropriateFor: nil, create: true)
        guard ["current", "backup", "orders-a", "orders-b"].contains(slot) else {
            throw CocoaError(.fileReadInvalidFileName)
        }
        let suffix = slot == "current" ? "" : "-" + slot
        return base.appendingPathComponent("lucky-bags-v1" + suffix + ".json")
    }

    private func currentData(at url: URL) throws -> Data? {
        do {
            return try Data(contentsOf: url)
        } catch let error as NSError where error.domain == NSCocoaErrorDomain && error.code == NSFileReadNoSuchFileError {
            return nil
        }
    }

    private func revision(of data: Data) throws -> Int {
        guard let json = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let rev = json["revision"] as? Int, json["format"] as? Int == 1 else {
            throw CocoaError(.fileReadCorruptFile)
        }
        return rev
    }

    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.isFileURL == true,
              let body = message.body as? [String: Any], let operation = body["op"] as? String else {
            replyHandler(nil, "Invalid request")
            return
        }
        if operation == "privacy-status" {
            replyHandler(privacyRequired() ? "required" : "none", nil)
            return
        }
        if operation == "privacy-open" {
            openPrivacy?()
            replyHandler("ok", nil)
            return
        }
        if operation.hasPrefix("store-") || operation == "purchase" || operation == "restore" {
            Task { @MainActor in
                switch operation {
                case "store-status": replyHandler(await fullGame.owned() ? "owned" : "none", nil)
                case "store-price":
                    let price = await fullGame.price()
                    replyHandler(price.map { $0 as Any } ?? NSNull(), nil)
                case "purchase", "restore":
                    let result = operation == "purchase" ? await fullGame.purchase() : await fullGame.restore()
                    if result == "owned" { onUnlocked?() }
                    replyHandler(result, nil)
                default: replyHandler(nil, "Unknown operation")
                }
            }
            return
        }
        do {
            switch operation {
            case "read":
                let data = try currentData(at: saveURL(body["slot"] as? String ?? "current"))
                if let data { replyHandler(String(decoding: data, as: UTF8.self), nil) }
                else { replyHandler(NSNull(), nil) }
            case "restore":
                let url = try saveURL()
                let current = try currentData(at: url).map { String(decoding: $0, as: UTF8.self) }
                guard let raw = body["raw"] as? String, current == body["observed"] as? String,
                      try currentData(at: saveURL("backup")) == Data(raw.utf8) else {
                    replyHandler("conflict", nil)
                    return
                }
                try Data(raw.utf8).write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
                replyHandler("ok", nil)
            case "write":
                guard let raw = body["raw"] as? String, let expected = body["expected"] as? Int else {
                    replyHandler(nil, "Invalid save")
                    return
                }
                let url = try saveURL()
                let old = try currentData(at: url)
                let data = Data(raw.utf8)
                guard try (old.map { try revision(of: $0) } ?? 0) == expected,
                      try revision(of: data) == expected + 1 else {
                    replyHandler("conflict", nil)
                    return
                }
                let options: Data.WritingOptions = [.atomic, .completeFileProtectionUntilFirstUserAuthentication]
                if let old { try old.write(to: saveURL("backup"), options: options) }
                if let archive = body["archive"] as? String {
                    guard let slot = body["slot"] as? String, ["orders-a", "orders-b"].contains(slot) else {
                        throw CocoaError(.fileWriteInvalidFileName)
                    }
                    try Data(archive.utf8).write(to: saveURL(slot), options: options)
                }
                try data.write(to: url, options: options)
                replyHandler("ok", nil)
            case "haptic":
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
                replyHandler("ok", nil)
            default:
                replyHandler(nil, "Unknown operation")
            }
        } catch {
            replyHandler(nil, error.localizedDescription)
        }
    }
}

final class GameController: UIViewController, WKNavigationDelegate, UIScrollViewDelegate {
    private let bridge = StoreBridge()
    private var webView: WKWebView!
    private var gameRoot: URL?
    /// Strip above the game that holds the banner. Zero height until an ad arrives, and for full-game owners.
    private let adBar = UIView()
    private var adBarHeight: NSLayoutConstraint!
    #if canImport(GoogleMobileAds)
    private lazy var ads = TopBanner(host: self)
    #endif
    override var preferredStatusBarStyle: UIStatusBarStyle { .darkContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        let paper = UIColor(red: 1, green: 0.96, blue: 0.87, alpha: 1)
        view.backgroundColor = paper
        let config = WKWebViewConfiguration()
        let language = Bundle.main.preferredLocalizations.first?.hasPrefix("zh") == true ? "zh-Hans" : "en"
        config.userContentController.addUserScript(WKUserScript(
            source: "window.luckyAppLanguage = '\(language)';",
            injectionTime: .atDocumentStart, forMainFrameOnly: true))
        config.userContentController.addScriptMessageHandler(bridge, contentWorld: .page, name: "lucky")
        config.mediaTypesRequiringUserActionForPlayback = []
        adBar.backgroundColor = paper
        adBar.clipsToBounds = true
        adBar.translatesAutoresizingMaskIntoConstraints = false
        let rule = UIView()
        rule.backgroundColor = UIColor(red: 0.27, green: 0.15, blue: 0.22, alpha: 1)
        rule.translatesAutoresizingMaskIntoConstraints = false
        adBar.addSubview(rule)
        view.addSubview(adBar)
        let web = WKWebView(frame: view.bounds, configuration: config)
        webView = web
        web.translatesAutoresizingMaskIntoConstraints = false
        web.isOpaque = false
        web.backgroundColor = paper
        web.scrollView.backgroundColor = paper
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        // The counter is laid out for the whole window; a pinch must never shrink it into a corner.
        web.scrollView.minimumZoomScale = 1
        web.scrollView.maximumZoomScale = 1
        web.scrollView.bouncesZoom = false
        web.scrollView.pinchGestureRecognizer?.isEnabled = false
        web.scrollView.delegate = self
        web.navigationDelegate = self
        view.addSubview(web)
        adBarHeight = adBar.heightAnchor.constraint(equalToConstant: 0)
        NSLayoutConstraint.activate([
            adBar.topAnchor.constraint(equalTo: view.topAnchor),
            adBar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            adBar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            adBarHeight,
            rule.leadingAnchor.constraint(equalTo: adBar.leadingAnchor),
            rule.trailingAnchor.constraint(equalTo: adBar.trailingAnchor),
            rule.bottomAnchor.constraint(equalTo: adBar.bottomAnchor),
            rule.heightAnchor.constraint(equalToConstant: 2),
            web.topAnchor.constraint(equalTo: adBar.bottomAnchor),
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            web.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ])
        bridge.fullGame.onChange = { [weak self, weak web] in
            web?.evaluateJavaScript("dispatchEvent(new Event('lucky-store'))")
            self?.refreshAds()
        }
        bridge.onUnlocked = { [weak self] in self?.refreshAds() }
        #if canImport(GoogleMobileAds)
        bridge.privacyRequired = { ConsentInformation.shared.privacyOptionsRequirementStatus == .required }
        bridge.openPrivacy = { [weak self] in
            guard let self else { return }
            Task { @MainActor in try? await ConsentForm.presentPrivacyOptionsForm(from: self) }
        }
        #endif
        loadGame()
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        refreshAds()
    }

    /// Shows the banner for players who have not bought the full game; removes it for everyone else.
    private func refreshAds() {
        #if canImport(GoogleMobileAds)
        Task { @MainActor in
            if await bridge.fullGame.owned() { ads.remove() } else { ads.start() }
        }
        #endif
    }

    /// Opens or closes the strip. The page below gets the rest of the screen and re-lays itself out.
    fileprivate func setAdBar(bannerHeight: CGFloat) {
        adBarHeight.constant = bannerHeight > 0 ? view.safeAreaInsets.top + bannerHeight + 2 : 0
        view.layoutIfNeeded()
    }

    fileprivate var adBarView: UIView { adBar }

    /// 同意信息更新后让网页重新问一次要不要显示「隐私选项」。
    fileprivate func notifyPrivacyChanged() {
        webView.evaluateJavaScript("dispatchEvent(new Event('lucky-privacy'))")
    }

    private func loadGame() {
        guard let start = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Game") else {
            let label = UILabel(frame: view.bounds.insetBy(dx: 24, dy: 0))
            label.text = Bundle.main.preferredLocalizations.first?.hasPrefix("zh") == true
                ? "游戏资源未完整安装。" : "Game files are missing. Please reinstall luckyspoon."
            label.textAlignment = .center
            view.addSubview(label)
            return
        }
        let directory = start.deletingLastPathComponent()
        gameRoot = directory
        webView.loadFileURL(start, allowingReadAccessTo: directory)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url, url.isFileURL,
              let base = gameRoot?.standardizedFileURL.path,
              url.standardizedFileURL.path.hasPrefix(base + "/") else {
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { loadGame() }

    func viewForZooming(in scrollView: UIScrollView) -> UIView? { nil }
    func scrollViewDidZoom(_ scrollView: UIScrollView) {
        if scrollView.zoomScale != 1 { scrollView.setZoomScale(1, animated: false) }
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        webView.scrollView.pinchGestureRecognizer?.isEnabled = false
        webView.scrollView.setZoomScale(1, animated: false)
    }
}

#if canImport(GoogleMobileAds)
/// AdMob 顶部横幅。外区版用；买断版（PAID_EDITION）不链接 GoogleMobileAds，这段不会编译进去。
@MainActor
final class TopBanner: NSObject, BannerViewDelegate {
    /// Xcode 直接装到手机（Debug）用 Google 测试广告，避免自己点到真广告被封号；Archive 上传（Release）用正式单元。
    #if DEBUG
    static let unitID = "ca-app-pub-3940256099942544/2435281174"
    #else
    static let unitID = "ca-app-pub-4312178955758789/7512788696"
    #endif
    private weak var host: GameController?
    private var banner: BannerView?
    private var starting = false
    private var removed = false

    init(host: GameController) { self.host = host }

    func start() {
        removed = false
        guard banner == nil, !starting, let host else { return }
        starting = true
        // 欧盟/英国等地区先按 Google 要求征得同意；其他地区这一步直接通过。
        ConsentInformation.shared.requestConsentInfoUpdate(with: RequestParameters()) { [weak self] _ in
            Task { @MainActor in
                try? await ConsentForm.loadAndPresentIfRequired(from: host)
                // 苹果「允许跟踪」窗只问一次；选不允许也照样放广告（非个性化）。
                if ATTrackingManager.trackingAuthorizationStatus == .notDetermined {
                    _ = await ATTrackingManager.requestTrackingAuthorization()
                }
                host.notifyPrivacyChanged()
                guard let self else { return }
                self.starting = false
                guard ConsentInformation.shared.canRequestAds, !self.removed else { return }
                MobileAds.shared.start(completionHandler: nil)
                self.load()
            }
        }
    }

    private func load() {
        guard let host, banner == nil else { return }
        let width = host.view.bounds.inset(by: host.view.safeAreaInsets).width
        let view = BannerView(adSize: largeAnchoredAdaptiveBanner(width: width))
        view.adUnitID = Self.unitID
        view.rootViewController = host
        view.delegate = self
        view.translatesAutoresizingMaskIntoConstraints = false
        let bar = host.adBarView
        bar.addSubview(view)
        NSLayoutConstraint.activate([
            view.centerXAnchor.constraint(equalTo: bar.centerXAnchor),
            view.bottomAnchor.constraint(equalTo: bar.bottomAnchor, constant: -2),
        ])
        banner = view
        view.load(Request())
    }

    func remove() {
        removed = true
        banner?.removeFromSuperview()
        banner = nil
        host?.setAdBar(bannerHeight: 0)
    }

    // 第一次有广告才把横条撑开；之后刷新失败就留着上一条，画面不跳。
    func bannerViewDidReceiveAd(_ bannerView: BannerView) {
        guard bannerView === banner else { return }
        host?.setAdBar(bannerHeight: bannerView.adSize.size.height)
    }

    func bannerView(_ bannerView: BannerView, didFailToReceiveAdWithError error: Error) {}
}
#endif

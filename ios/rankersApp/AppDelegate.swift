import UIKit
import React
import React_RCTAppDelegate
import ReactAppDependencyProvider
import FirebaseCore
import FirebaseMessaging
import UserNotifications

@main
class AppDelegate: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate, MessagingDelegate {
  var window: UIWindow?

  var reactNativeDelegate: ReactNativeDelegate?
  var reactNativeFactory: RCTReactNativeFactory?

  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {

    FirebaseApp.configure()

    UNUserNotificationCenter.current().delegate = self
    Messaging.messaging().delegate = self
    application.registerForRemoteNotifications()

    let delegate = ReactNativeDelegate()
    let factory = RCTReactNativeFactory(delegate: delegate)
    delegate.dependencyProvider = RCTAppDependencyProvider()

    reactNativeDelegate = delegate
    reactNativeFactory = factory

    window = UIWindow(frame: UIScreen.main.bounds)

    factory.startReactNative(
      withModuleName: "rankersApp",
      in: window,
      launchOptions: launchOptions
    )

    setupSecurityProtections()

    return true
  }

  // MARK: - Screen Recording, Screenshot & Privacy Protection

  private var secureTextField: UITextField?
  private var isWindowSecured = false
  private var screenRecordingShieldView: UIView?
  private var privacyBlurView: UIVisualEffectView?

  deinit {
    NotificationCenter.default.removeObserver(self)
  }

  private func setupSecurityProtections() {
    enableSecureWindowProtection()

    NotificationCenter.default.addObserver(
      self,
      selector: #selector(screenCaptureChanged),
      name: UIScreen.capturedDidChangeNotification,
      object: nil
    )

    NotificationCenter.default.addObserver(
      self,
      selector: #selector(userDidTakeScreenshot),
      name: UIApplication.userDidTakeScreenshotNotification,
      object: nil
    )

    checkScreenCapture()
  }

  /// Embeds the app's UIWindow layer inside a secure UITextField canvas layer so that
  /// iOS screenshots, screen recordings, and AirPlay/mirroring capture only a blank screen.
  private func enableSecureWindowProtection() {
    DispatchQueue.main.async { [weak self] in
      guard let self = self,
            !self.isWindowSecured,
            let window = self.window,
            let superlayer = window.layer.superlayer else { return }

      let field = UITextField(frame: window.bounds)
      field.autoresizingMask = [.flexibleWidth, .flexibleHeight]
      field.isSecureTextEntry = true
      field.isUserInteractionEnabled = false
      field.backgroundColor = .clear
      field.layer.masksToBounds = false

      window.addSubview(field)
      field.layoutIfNeeded()

      let canvasLayer: CALayer? = field.subviews.first(where: {
        let className = String(describing: type(of: $0))
        return className.contains("CanvasView") || className.contains("TextLayoutCanvas")
      })?.layer ?? {
        if #available(iOS 17.0, *) {
          return field.layer.sublayers?.last
        } else {
          return field.layer.sublayers?.first
        }
      }()

      guard let secureContainerLayer = canvasLayer else {
        field.removeFromSuperview()
        return
      }

      secureContainerLayer.masksToBounds = false
      field.removeFromSuperview()
      superlayer.addSublayer(field.layer)
      secureContainerLayer.addSublayer(window.layer)

      self.secureTextField = field
      self.isWindowSecured = true
    }
  }

  @objc private func screenCaptureChanged() {
    checkScreenCapture()
  }

  private func checkScreenCapture() {
    DispatchQueue.main.async { [weak self] in
      guard let self = self, let window = self.window else { return }
      let isCaptured: Bool
      if let sceneScreen = window.windowScene?.screen {
        isCaptured = sceneScreen.isCaptured
      } else {
        isCaptured = UIScreen.main.isCaptured
      }

      if isCaptured {
        self.showScreenRecordingShield(on: window)
      } else {
        self.hideScreenRecordingShield()
      }
    }
  }

  private func showScreenRecordingShield(on window: UIWindow) {
    if screenRecordingShieldView != nil {
      screenRecordingShieldView?.frame = window.bounds
      window.bringSubviewToFront(screenRecordingShieldView!)
      return
    }

    let shieldView = UIView(frame: window.bounds)
    shieldView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    shieldView.backgroundColor = .black
    shieldView.tag = 9999

    let container = UIStackView()
    container.axis = .vertical
    container.alignment = .center
    container.spacing = 16
    container.translatesAutoresizingMaskIntoConstraints = false

    let iconImageView = UIImageView()
    let config = UIImage.SymbolConfiguration(pointSize: 48, weight: .bold)
    iconImageView.image = UIImage(systemName: "video.slash.fill", withConfiguration: config)
    iconImageView.tintColor = .systemRed

    let titleLabel = UILabel()
    titleLabel.text = "Screen Recording Prohibited"
    titleLabel.font = UIFont.boldSystemFont(ofSize: 20)
    titleLabel.textColor = .white
    titleLabel.textAlignment = .center

    let descLabel = UILabel()
    descLabel.text = "Screen recording is not allowed on Rankers App to protect copyright materials.\nPlease stop recording to continue."
    descLabel.font = UIFont.systemFont(ofSize: 15)
    descLabel.textColor = UIColor(white: 0.8, alpha: 1.0)
    descLabel.textAlignment = .center
    descLabel.numberOfLines = 0

    container.addArrangedSubview(iconImageView)
    container.addArrangedSubview(titleLabel)
    container.addArrangedSubview(descLabel)

    shieldView.addSubview(container)
    window.addSubview(shieldView)

    NSLayoutConstraint.activate([
      container.centerYAnchor.constraint(equalTo: shieldView.centerYAnchor),
      container.leadingAnchor.constraint(equalTo: shieldView.leadingAnchor, constant: 32),
      container.trailingAnchor.constraint(equalTo: shieldView.trailingAnchor, constant: -32)
    ])

    self.screenRecordingShieldView = shieldView
  }

  private func hideScreenRecordingShield() {
    screenRecordingShieldView?.removeFromSuperview()
    screenRecordingShieldView = nil
  }

  @objc private func userDidTakeScreenshot() {
    DispatchQueue.main.async { [weak self] in
      guard let topVC = self?.topMostViewController() else { return }
      if topVC is UIAlertController { return }
      let alert = UIAlertController(
        title: "Screenshot Restricted",
        message: "Screenshots are disabled on Rankers App to protect proprietary study materials.",
        preferredStyle: .alert
      )
      alert.addAction(UIAlertAction(title: "OK", style: .default, handler: nil))
      topVC.present(alert, animated: true, completion: nil)
    }
  }

  private func topMostViewController() -> UIViewController? {
    guard let rootVC = window?.rootViewController else { return nil }
    var topVC: UIViewController = rootVC
    while let presented = topVC.presentedViewController {
      topVC = presented
    }
    return topVC
  }

  // MARK: - App Switcher Privacy Blur

  func applicationWillResignActive(_ application: UIApplication) {
    guard let window = self.window, privacyBlurView == nil else { return }
    let blurStyle: UIBlurEffect.Style
    if #available(iOS 13.0, *) {
      blurStyle = .systemUltraThinMaterialDark
    } else {
      blurStyle = .dark
    }
    let blurEffect = UIBlurEffect(style: blurStyle)
    let blurView = UIVisualEffectView(effect: blurEffect)
    blurView.frame = window.bounds
    blurView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    window.addSubview(blurView)
    self.privacyBlurView = blurView
  }

  func applicationDidBecomeActive(_ application: UIApplication) {
    privacyBlurView?.removeFromSuperview()
    privacyBlurView = nil
    if !isWindowSecured {
      enableSecureWindowProtection()
    } else if let window = self.window {
      secureTextField?.frame = window.bounds
    }
    checkScreenCapture()
  }

  // MARK: - APNs Device Token Registration

  func application(
    _ application: UIApplication,
    didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data
  ) {
    Messaging.messaging().apnsToken = deviceToken
  }

  func application(
    _ application: UIApplication,
    didFailToRegisterForRemoteNotificationsWithError error: Error
  ) {
    print("Failed to register for remote notifications: \(error.localizedDescription)")
  }

  // MARK: - UNUserNotificationCenterDelegate

  func userNotificationCenter(
    _ center: UNUserNotificationCenter,
    willPresent notification: UNNotification,
    withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
  ) {
    if #available(iOS 14.0, *) {
      completionHandler([.banner, .list, .sound, .badge])
    } else {
      completionHandler([.alert, .sound, .badge])
    }
  }

  func userNotificationCenter(
    _ center: UNUserNotificationCenter,
    didReceive response: UNNotificationResponse,
    withCompletionHandler completionHandler: @escaping () -> Void
  ) {
    completionHandler()
  }
}

class ReactNativeDelegate: RCTDefaultReactNativeFactoryDelegate {
  override func sourceURL(for bridge: RCTBridge) -> URL? {
    self.bundleURL()
  }

  override func bundleURL() -> URL? {
#if DEBUG
    RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
#else
    Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
  }
}

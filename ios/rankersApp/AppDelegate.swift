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

  // MARK: - Screen Recording & Privacy Protection

  private var screenRecordingShieldView: UIView?
  private var privacyBlurView: UIVisualEffectView?

  private func setupSecurityProtections() {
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

  @objc private func screenCaptureChanged() {
    checkScreenCapture()
  }

  private func checkScreenCapture() {
    let isCaptured = UIScreen.main.isCaptured
    DispatchQueue.main.async { [weak self] in
      guard let self = self, let window = self.window else { return }
      if isCaptured {
        self.showScreenRecordingShield(on: window)
      } else {
        self.hideScreenRecordingShield()
      }
    }
  }

  private func showScreenRecordingShield(on window: UIWindow) {
    if screenRecordingShieldView != nil { return }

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
      let alert = UIAlertController(
        title: "Screenshot Restricted",
        message: "Screenshots are restricted on Rankers App to protect proprietary study materials.",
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
    let blurEffect = UIBlurEffect(style: .dark)
    let blurView = UIVisualEffectView(effect: blurEffect)
    blurView.frame = window.bounds
    blurView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    window.addSubview(blurView)
    self.privacyBlurView = blurView
  }

  func applicationDidBecomeActive(_ application: UIApplication) {
    privacyBlurView?.removeFromSuperview()
    privacyBlurView = nil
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

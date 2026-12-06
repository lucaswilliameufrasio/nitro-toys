import NitroUIApp
import NitroUIDev
import NitroUIRuntime
import UIKit

@main
final class AppDelegate: NitroUIAppDelegate {
  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    nitroUIRegisterAppModules()
    registerDevLoader()

    #if !DEBUG
      // Release builds load the stored OTA bundle through the same hook the
      // dev server uses. "Apply now" asks the delegate to restart the runtime,
      // which runs this loader again and picks the bundle that is on disk.
      NitroUIAppDelegate.devLoader = OtaLoader()
      NotificationCenter.default.addObserver(
        forName: Notification.Name("OtaReloadRequested"),
        object: nil,
        queue: .main
      ) { [weak self] _ in
        self?.reloadRuntime()
      }
    #endif

    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }
}

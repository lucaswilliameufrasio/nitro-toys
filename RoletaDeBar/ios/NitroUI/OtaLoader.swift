import NitroUIRenderer
import NitroUIRuntime
import UIKit

/// Loads JavaScript from the stored OTA bundle when there is one, and falls
/// back to the bundle shipped inside the app.
///
/// Registering this as the runtime's `devLoader` is the only public hook that
/// lets the app choose which file runs and still have the framework mount the
/// root on launch and on reload. In Debug builds the official dev loader takes
/// this slot, so OTA is release-only.
final class OtaLoader: DevLoader {
  private var runtime: JSRuntime?

  func showLauncher(onAppLoaded: @escaping () -> Void) {
    // A reload leaves the previous runtime's window on screen; hide it so the
    // new bundle starts on a clean surface instead of under a stale layer.
    dismissExistingWindows()

    let runtime = JSRuntime()
    self.runtime = runtime

    let stored = Self.storedBundleURL()
    if let stored, FileManager.default.fileExists(atPath: stored.path) {
      do {
        _ = try runtime.runJavaScript(fromFileURL: stored, sourceURL: stored)
        onAppLoaded()
        return
      } catch {
        // A corrupt or incompatible download must never brick the app.
        try? FileManager.default.removeItem(at: stored)
        if let versionURL = Self.versionURL() {
          try? FileManager.default.removeItem(at: versionURL)
        }
        NSLog("[Ota] stored bundle failed, falling back: \(error)")
      }
    }

    do {
      try runShipped(runtime)
    } catch {
      NSLog("[Ota] shipped bundle failed: \(error)")
    }
    onAppLoaded()
  }

  private func runShipped(_ runtime: JSRuntime) throws {
    let url = Bundle.main.bundleURL.appendingPathComponent("main.hbc")
    _ = try runtime.runJavaScript(fromFileURL: url, sourceURL: url)
  }

  private func dismissExistingWindows() {
    for scene in UIApplication.shared.connectedScenes {
      guard let windowScene = scene as? UIWindowScene else { continue }
      for window in windowScene.windows {
        window.isHidden = true
      }
    }
  }

  static func storedBundleURL() -> URL? {
    FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first?
      .appendingPathComponent("ota/main.hbc")
  }

  static func versionURL() -> URL? {
    FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first?
      .appendingPathComponent("ota/version")
  }

  func handleMemoryPressure() {
    runtime?.handleMemoryPressure()
  }

  func bind(to scene: UIWindowScene) {}

  func unbind(from scene: UIWindowScene) {}
}

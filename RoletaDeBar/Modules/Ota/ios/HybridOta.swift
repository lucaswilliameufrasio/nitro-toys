internal import NitroModules
import Foundation

/// Stores the over-the-air bundle next to the version that produced it.
///
/// Paths must match `OtaLoader` in the app target: the loader runs before
/// JavaScript exists and cannot call into this module.
final class HybridOta: HybridOtaSpec {
  private var directory: URL {
    FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
      .appendingPathComponent("ota", isDirectory: true)
  }

  private var bundleURL: URL { directory.appendingPathComponent("main.hbc") }
  private var versionURL: URL { directory.appendingPathComponent("version") }

  func bundlePath() throws -> String {
    FileManager.default.fileExists(atPath: bundleURL.path) ? bundleURL.path : ""
  }

  func store(bytes: ArrayBuffer) throws -> String {
    let data = bytes.withUnsafeBytes { Data($0) }
    guard !data.isEmpty else {
      throw NSError(domain: "Ota", code: 1, userInfo: [NSLocalizedDescriptionKey: "Empty bundle"])
    }
    try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
    // Atomic write: the file is either the previous bundle or the new one,
    // never a half-written bytecode file.
    try data.write(to: bundleURL, options: .atomic)
    return bundleURL.path
  }

  func clear() throws {
    try? FileManager.default.removeItem(at: bundleURL)
    try? FileManager.default.removeItem(at: versionURL)
  }

  func installedVersion() throws -> String {
    (try? String(contentsOf: versionURL, encoding: .utf8)) ?? ""
  }

  func setInstalledVersion(version: String) throws {
    try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
    try version.write(to: versionURL, atomically: true, encoding: .utf8)
  }

  func reload() throws {
    // The delegate owns the runtime; it listens for this and restarts it.
    NotificationCenter.default.post(name: Notification.Name("OtaReloadRequested"), object: nil)
  }
}

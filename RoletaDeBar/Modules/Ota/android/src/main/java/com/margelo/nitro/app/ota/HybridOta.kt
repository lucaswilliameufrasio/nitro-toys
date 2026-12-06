package com.margelo.nitro.app.ota

import com.margelo.nitro.core.ArrayBuffer
import java.io.File

/**
 * Stores the over-the-air bundle next to the version that produced it.
 *
 * Paths must match `MainActivity.evaluateAppBundle`: the host runs before
 * JavaScript and cannot call into this module.
 */
class HybridOta : HybridOtaSpec() {
  private val directory: File
    get() = File(OtaContext.filesDirectory(), "ota")

  private val bundleFile: File
    get() = File(directory, "main.hbc")

  private val versionFile: File
    get() = File(directory, "version")

  override fun bundlePath(): String = if (bundleFile.exists()) bundleFile.absolutePath else ""

  override fun store(bytes: ArrayBuffer): String {
    val data = bytes.toByteArray()
    require(data.isNotEmpty()) { "Empty bundle" }
    directory.mkdirs()
    // Write to a sibling and rename, so a crash mid-write never leaves a
    // half-written bytecode file in place of a working one.
    val tmp = File(directory, "main.hbc.tmp")
    tmp.writeBytes(data)
    if (!tmp.renameTo(bundleFile)) {
      bundleFile.delete()
      check(tmp.renameTo(bundleFile)) { "Could not replace the stored bundle" }
    }
    return bundleFile.absolutePath
  }

  override fun clear() {
    bundleFile.delete()
    versionFile.delete()
  }

  override fun installedVersion(): String = if (versionFile.exists()) versionFile.readText() else ""

  override fun setInstalledVersion(version: String) {
    directory.mkdirs()
    versionFile.writeText(version)
  }

  override fun reload() {
    // Android reads the bundle when the Activity starts; there is no public
    // runtime-restart hook yet, so the UI asks the user to reopen the app.
  }

  companion object : HybridOtaSpec.Companion {
    override fun constructor() = HybridOta()
  }
}

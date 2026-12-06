package com.example.roletadebar

import com.margelo.nitroui.runtime.JSRuntime
import com.margelo.nitroui.runtime.NitroActivity
import java.io.File

class MainActivity : NitroActivity() {
  /**
   * Runs the bundle stored by the OTA module when there is one, and falls back
   * to the bundle shipped in the APK. The hook comes from the local patch in
   * `patches/nitro-ui-runtime@0.4.0.patch`.
   */
  override fun evaluateAppBundle(runtime: JSRuntime) {
    val stored = File(filesDir, "ota/main.hbc")
    if (stored.exists()) {
      runtime.evaluateFile(stored.absolutePath, "ota://main.hbc")
    } else {
      super.evaluateAppBundle(runtime)
    }
  }
}

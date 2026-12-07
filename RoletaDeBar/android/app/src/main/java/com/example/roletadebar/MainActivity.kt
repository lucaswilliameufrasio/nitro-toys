package com.example.roletadebar

import android.util.Log
import com.margelo.nitroui.runtime.JSRuntime
import com.margelo.nitroui.runtime.NitroActivity
import java.io.File

class MainActivity : NitroActivity() {
  /**
   * Runs the bundle stored by the OTA module when there is one, and falls back
   * to the bundle shipped in the APK. The hook comes from the local patch in
   * `patches/nitro-ui-runtime@0.4.0.patch`.
   *
   * A stored bundle can be older than the native framework in the APK (an app
   * update ships a new framework, the bundle in `files/ota` was compiled
   * against the previous one). Loading it throws, and an uncaught throw here
   * kills the process before any UI exists: the app would never start again
   * and could not even reach the update that would fix it. Dropping the bundle
   * and continuing with the shipped one is the only safe outcome.
   */
  override fun evaluateAppBundle(runtime: JSRuntime) {
    val stored = File(filesDir, "ota/main.hbc")
    if (stored.exists()) {
      try {
        runtime.evaluateFile(stored.absolutePath, "ota://main.hbc")
        return
      } catch (error: Throwable) {
        Log.w("Ota", "stored bundle failed, falling back to the shipped one", error)
        stored.delete()
        File(filesDir, "ota/version").delete()
      }
    }
    super.evaluateAppBundle(runtime)
  }
}

package com.margelo.nitro.app.ota

import android.content.Context
import com.margelo.nitroui.runtime.NitroActivity
import com.margelo.nitroui.runtime.NitroActivityInitializer
import java.io.File

/**
 * Captures the application context before JavaScript runs, so the module can
 * resolve the same directory the host reads the bundle from.
 */
object OtaContext : NitroActivityInitializer {
  private var application: Context? = null

  override fun onCreate(activity: NitroActivity) {
    if (application == null) {
      application = activity.applicationContext
    }
  }

  fun filesDirectory(): File =
    requireNotNull(application) { "Ota was used before the Activity started" }.filesDir
}

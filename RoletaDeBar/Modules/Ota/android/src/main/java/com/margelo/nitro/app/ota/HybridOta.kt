package com.margelo.nitro.app.ota

class HybridOta : HybridOtaSpec() {
  override fun getMessage(): String = "Hello from Ota"

  companion object : HybridOtaSpec.Companion {
    override fun constructor() = HybridOta()
  }
}

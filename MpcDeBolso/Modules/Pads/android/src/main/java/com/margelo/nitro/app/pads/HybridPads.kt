package com.margelo.nitro.app.pads

class HybridPads : HybridPadsSpec() {
  override fun getMessage(): String = "Hello from Pads"

  companion object : HybridPadsSpec.Companion {
    override fun constructor() = HybridPads()
  }
}

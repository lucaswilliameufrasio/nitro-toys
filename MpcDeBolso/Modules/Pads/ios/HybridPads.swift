internal import NitroModules
import AVFoundation
import UIKit

private let sampleRate: Double = 44100

/// One synthesized drum/percussion voice, described by a handful of parameters.
private struct Voice {
  var tone: Double = 0
  var noise: Double = 0
  var decay: Double = 8
  var duration: Double = 0.3
  var freq: Double = 200
  var freqEnd: Double = 200
  var sweep: Double = 0.05
  var highpass: Double = 0
  var bursts: Int = 0
  var gain: Double = 0.9
}

private let voices: [Voice] = [
  Voice(tone: 1, decay: 7, duration: 0.45, freq: 140, freqEnd: 48, sweep: 0.06),                     // kick
  Voice(tone: 0.35, noise: 1, decay: 22, duration: 0.25, freq: 190, freqEnd: 190, highpass: 0.5),     // snare
  Voice(noise: 1, decay: 90, duration: 0.12, highpass: 0.95, gain: 0.7),                              // closed hat
  Voice(noise: 1, decay: 12, duration: 0.4, highpass: 0.95, gain: 0.6),                               // open hat
  Voice(noise: 1, decay: 10, duration: 0.3, highpass: 0.8, bursts: 4, gain: 0.8),                     // clap
  Voice(tone: 1, decay: 9, duration: 0.4, freq: 180, freqEnd: 120, sweep: 0.05, gain: 0.8),           // tom low
  Voice(tone: 1, decay: 11, duration: 0.3, freq: 320, freqEnd: 220, sweep: 0.04, gain: 0.75),         // tom high
  Voice(tone: 1, decay: 60, duration: 0.06, freq: 1700, freqEnd: 1700, gain: 0.6),                    // rim
  Voice(tone: 1, decay: 14, duration: 0.25, freq: 540, freqEnd: 800, sweep: 0.02, gain: 0.7),         // cowbell
  Voice(tone: 1, decay: 3.5, duration: 0.7, freq: 55, freqEnd: 55, gain: 0.9),                        // bass
  Voice(tone: 1, decay: 18, duration: 0.15, freq: 880, freqEnd: 1320, sweep: 0.06, gain: 0.7),        // blip
  Voice(tone: 1, decay: 12, duration: 0.25, freq: 2200, freqEnd: 180, sweep: 0.12, gain: 0.6),        // zap
  Voice(noise: 1, decay: 40, duration: 0.15, highpass: 0.9, gain: 0.6),                               // shaker
  Voice(tone: 1, decay: 13, duration: 0.25, freq: 260, freqEnd: 210, sweep: 0.03, gain: 0.8),         // conga
  Voice(noise: 1, decay: 4, duration: 1.0, highpass: 0.6, gain: 0.5),                                 // crash
  Voice(tone: 1, decay: 6, duration: 0.5, freq: 330, freqEnd: 330, gain: 0.7),                        // stab
]

final class HybridPads: HybridPadsSpec {
  private let engine = AVAudioEngine()
  private let feedback = UIImpactFeedbackGenerator(style: .rigid)
  private var players: [AVAudioPlayerNode] = []
  private var buffers: [AVAudioPCMBuffer] = []
  private var warmedUp = false

  func prepare() throws {
    guard !warmedUp else {
      return
    }
    let session = AVAudioSession.sharedInstance()
    try session.setCategory(.ambient, mode: .default, options: [.mixWithOthers])
    try session.setActive(true)
    guard let format = AVAudioFormat(standardFormatWithSampleRate: sampleRate, channels: 1) else {
      throw NSError(domain: "Pads", code: 1, userInfo: [NSLocalizedDescriptionKey: "No audio format"])
    }
    for index in 0..<voices.count {
      let player = AVAudioPlayerNode()
      engine.attach(player)
      engine.connect(player, to: engine.mainMixerNode, format: format)
      players.append(player)
      buffers.append(Self.render(index: index, format: format))
    }
    try engine.start()
    feedback.prepare()
    warmedUp = true
  }

  func play(index: Double) throws -> Double {
    if !warmedUp {
      try prepare()
    }
    let slot = Int(index)
    guard slot >= 0, slot < players.count else {
      throw NSError(domain: "Pads", code: 2, userInfo: [NSLocalizedDescriptionKey: "Unknown voice"])
    }
    let started = CFAbsoluteTimeGetCurrent()
    let player = players[slot]
    player.stop()
    player.scheduleBuffer(buffers[slot], at: nil, options: .interrupts)
    player.play()
    return (CFAbsoluteTimeGetCurrent() - started) * 1000
  }

  func status() throws -> String {
    if !warmedUp {
      return "motor parado"
    }
    let playing = players.filter { $0.isPlaying }.count
    let state = engine.isRunning ? "motor ativo" : "motor parado"
    return "\(state) · \(players.count) vozes · \(playing) tocando"
  }

  func haptic() throws {
    feedback.prepare()
    feedback.impactOccurred()
  }

  private static func render(index: Int, format: AVAudioFormat) -> AVAudioPCMBuffer {
    let voice = voices[index % voices.count]
    let frames = AVAudioFrameCount(voice.duration * sampleRate)
    guard let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: frames),
          let channel = buffer.floatChannelData?[0] else {
      return AVAudioPCMBuffer(pcmFormat: format, frameCapacity: 1)!
    }
    buffer.frameLength = frames

    var noiseState = UInt32(0x9E37_79B9) &+ UInt32(index) &* 7919
    var previous = 0.0
    var phase = 0.0

    for frame in 0..<Int(frames) {
      let time = Double(frame) / sampleRate
      noiseState = noiseState &* 1664525 &+ 1013904223
      let white = Double(noiseState) / Double(UInt32.max) * 2 - 1
      var shaped = white
      if voice.highpass > 0 {
        shaped = white - previous * voice.highpass
        previous = white
      }

      let frequency = time < voice.sweep
        ? voice.freq + (voice.freqEnd - voice.freq) * (time / voice.sweep)
        : voice.freqEnd
      phase += 2 * Double.pi * frequency / sampleRate

      var envelope = exp(-voice.decay * time)
      if voice.bursts > 0 {
        var burst = 0.0
        for burstIndex in 0..<voice.bursts {
          let local = time - Double(burstIndex) * 0.011
          if local >= 0 {
            burst = max(burst, exp(-local * 180))
          }
        }
        envelope = burst * 0.9 + exp(-time * 6) * 0.25
      }

      let value = (sin(phase) * voice.tone + shaped * voice.noise) * envelope * voice.gain
      channel[frame] = Float(max(-1, min(1, value)))
    }

    return buffer
  }
}

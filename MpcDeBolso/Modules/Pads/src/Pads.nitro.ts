import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/Pads'

@iOS({ language: 'swift', implementation: { className: 'HybridPads' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridPads' } })
export declare class Pads extends HybridObject {
  public constructor()

  /** Warms up the audio session and voices. Safe to call more than once. */
  prepare(): void

  /**
   * Plays the synthesized voice for `index`, restarting it when already ringing.
   * Returns the milliseconds this call spent scheduling on the audio engine.
   */
  play(index: number): number

  /** Fires one rigid impact. */
  haptic(): void

  /** Human readable state of the audio graph, for the app's status line. */
  status(): string
}

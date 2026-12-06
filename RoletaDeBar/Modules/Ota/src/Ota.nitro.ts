import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/Ota'

@iOS({ language: 'swift', implementation: { className: 'HybridOta' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridOta' } })
export declare class Ota extends HybridObject {
  public constructor()

  /** Absolute path of the stored bundle, or an empty string when there is none. */
  bundlePath(): string

  /** Writes the bytes atomically and returns the new path. */
  store(bytes: ArrayBuffer): string

  /** Deletes the stored bundle so the next launch uses the shipped one. */
  clear(): void

  /** Version currently installed through OTA, or an empty string. */
  installedVersion(): string

  /** Remembers the version that matches the stored bundle. */
  setInstalledVersion(version: string): void

  /** Restarts the JavaScript runtime so the stored bundle takes over now. */
  reload(): void
}

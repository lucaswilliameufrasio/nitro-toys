/**
 * Trusted keys for the OTA manifest, by key id.
 *
 * This file is the committed example. Copy it to `src/ota-keys.ts` (ignored by
 * git) and fill it with the key your server publishes:
 *
 *   curl -s http://SEU-HOST:8080/v1/signing-key | jq -r .publicKey
 *
 * An empty map means the app refuses every update: it has nothing to verify
 * the manifest against.
 */
export const TRUSTED_KEYS: Record<string, string> = {}

#!/bin/sh
# The OTA trust anchors are local configuration, not source: a clone that ships
# someone else's public key would trust a server it has never talked to.
# Copy the empty example when the local file is missing so the app still
# typechecks and builds; verification then refuses every update, which is the
# safe default.
set -eu
cd "$(dirname "$0")/.."
[ -f src/ota-keys.ts ] || cp src/ota-keys.example.ts src/ota-keys.ts

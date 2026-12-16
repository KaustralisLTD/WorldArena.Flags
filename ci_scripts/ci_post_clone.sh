#!/bin/sh
# Xcode Cloud post-clone: SPM resolves during xcodebuild; ensure Firebase plist exists.
set -euo pipefail

cd "$CI_PRIMARY_REPOSITORY_PATH"

GS_DIR="World Arena. Flags"
GS_PLIST="$GS_DIR/GoogleService-Info.plist"
if [ ! -s "$GS_PLIST" ]; then
  # Read the Xcode Cloud secret from the environment, never from a command argument.
  umask 077
  /usr/bin/python3 - "$GS_PLIST" <<'PY'
import base64, os, plistlib, sys
from pathlib import Path

try:
    data = base64.b64decode("".join(os.environ["GOOGLE_SERVICE_INFO_PLIST_BASE64"].split()), validate=True)
    config = plistlib.loads(data)
    if not all(config.get(k) for k in ("API_KEY", "GOOGLE_APP_ID", "CLIENT_ID", "REVERSED_CLIENT_ID")):
        raise ValueError()
except (KeyError, ValueError, plistlib.InvalidFileException, AttributeError):
    sys.exit("error: Configure GOOGLE_SERVICE_INFO_PLIST_BASE64 with the private Firebase plist in Xcode Cloud.")
Path(sys.argv[1]).write_bytes(data)
PY
fi

echo "✅ ci_post_clone done (SPM deps, no CocoaPods)"

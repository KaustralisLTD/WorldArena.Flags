#!/bin/sh
# Release archives must use the SDK required by App Store Connect.
set -eu
if [ "${CONFIGURATION:-}" = Release ] && [ "${PLATFORM_NAME:-}" = iphoneos ]; then
    major=${SDK_VERSION%%.*}
    case "$major" in ''|*[!0-9]*) echo "error: Cannot verify iOS SDK version"; exit 1 ;; esac
    if [ "$major" -lt 27 ]; then
        echo "error: Release requires iOS SDK 27 or later. Select Xcode 27 or later."
        exit 1
    fi
    echo "Release SDK verified: iOS ${SDK_VERSION}"
fi

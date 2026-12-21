#!/usr/bin/env bash
#
# ios/scripts/test.sh
# ===========================================================================
# Run the RIVA iOS foundation test suite from the command line.
#
# WHY THE FLAGS
# -------------
# This machine has only the Command Line Tools, not Xcode. That has two
# consequences, and both are handled here rather than worked around silently:
#
#   1. XCTest is not shipped with CLT, so the suites use swift-testing
#      (`import Testing`). swift-testing IS present, in
#      /Library/Developer/CommandLineTools/Library/Developer/Frameworks.
#   2. `import Testing` + `import Foundation` in the same file triggers the
#      swift-testing/Foundation cross-import overlay, and the CLT copy of
#      `_Testing_Foundation` has no module map. `-disable-cross-import-overlays`
#      turns that off; the tests do not depend on the overlay.
#
# With full Xcode installed, plain `swift test` works and these flags are
# harmless. The Xcode project runs the same tests through the normal XCTest
# runner.
#
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IOS_ROOT="$(cd "$HERE/.." && pwd)"
cd "$IOS_ROOT"

CLT_FRAMEWORKS="/Library/Developer/CommandLineTools/Library/Developer/Frameworks"

if [ -d "$CLT_FRAMEWORKS/Testing.framework" ]; then
  exec swift test \
    -Xswiftc -F -Xswiftc "$CLT_FRAMEWORKS" \
    -Xswiftc -Xfrontend -Xswiftc -disable-cross-import-overlays \
    -Xlinker -rpath -Xlinker "$CLT_FRAMEWORKS" \
    "$@"
else
  # Full Xcode present: swift-testing is in the default search path.
  exec swift test "$@"
fi

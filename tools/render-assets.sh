#!/usr/bin/env bash
# Build the site assets that OmLang itself draws.
# Run from the repository root:  bash tools/render-assets.sh
set -euo pipefail

cd "$(dirname "$0")/.."
mkdir -p public

PYTHONPATH=compiler python3 -m omlang render tools/omlang/simple.om -o public/omlang-simple.svg
PYTHONPATH=compiler python3 -m omlang render tools/omlang/complex.om -o public/omlang-complex.svg
echo "wrote public/omlang-simple.svg and public/omlang-complex.svg"

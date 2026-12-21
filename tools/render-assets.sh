#!/usr/bin/env bash
# Build the site assets that OmLang itself draws.
# Run from the repository root:  bash tools/render-assets.sh
set -euo pipefail

cd "$(dirname "$0")/.."
mkdir -p public

PYTHONPATH=compiler python3 -m omlang render tools/omlang/simple.om -o public/omlang-simple.svg
PYTHONPATH=compiler python3 -m omlang render tools/omlang/scene.om -o public/omlang-scene.svg
PYTHONPATH=compiler python3 -m omlang render tools/omlang/atoms.om -o public/omlang-atoms.svg
PYTHONPATH=compiler python3 -m omlang render tools/omlang/glyph.om -o public/omlang-glyph.svg
PYTHONPATH=compiler python3 -m omlang render tools/omlang/periodic.om -o public/omlang-periodic.svg
echo "wrote public/omlang-simple.svg, public/omlang-scene.svg and public/omlang-atoms.svg"

#!/usr/bin/env bash
# Build the site assets that OmLang itself draws.
# Run from the repository root:  bash tools/render-assets.sh
set -euo pipefail

cd "$(dirname "$0")/.."
mkdir -p public

PYTHONPATH=compiler python3 -m omlang render tools/omlang/glance.om -o public/omlang-glance.svg
echo "wrote public/omlang-glance.svg"

#!/usr/bin/env bash
# Turn on the repository's own git hooks. Run once per clone:
#   bash tools/install-hooks.sh
#
# After this, a commit that contains experimental work is refused before it
# exists, even when it was staged by accident.

set -euo pipefail

cd "$(dirname "$0")/.."

git config core.hooksPath .githooks

echo "Hooks installed."
echo "From now on, tools/check-no-experiments.sh runs before every commit."

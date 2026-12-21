#!/usr/bin/env bash
# Refuse to let experimental work into the repository.
#
# A drawing, a render, a scratch program, a report — anything produced by
# running the language is not part of the language. This checks every file
# git tracks and fails if one looks like an experiment.
#
# Run it by hand:      bash tools/check-no-experiments.sh
# It also runs in CI, and in the pre-commit hook.

set -uo pipefail

cd "$(dirname "$0")/.."

# Pictures that belong to the product: the logo, the favicon, the two
# drawings the site renders at build time, the screenshots in the docs.
ALLOWED_PICTURES=(
  "app/icon.svg"
  "public/og.png"
  "public/omlang-simple.svg"
  "public/omlang-scene.svg"
  "public/omlang-atoms.svg"
  "public/omlang-glyph.svg"
  "public/omlang-periodic.svg"
  "vscode/icon.png"
  "docs/images/ide.png"
  "docs/images/visual-mode.png"
)

# Words that mean "this was made while trying something out". Pictures are
# caught by the allowlist below instead, so build scripts called "render-..."
# are not mistaken for experiments.
BAD_WORDS='experiment|scratch|playground|draft|wip|sandbox|trial|prototype|sketch'

fail=0

report() {
  printf '  %s\n' "$1"
  fail=1
}

echo "Checking tracked files for experimental work..."

while IFS= read -r file; do
  # 1. a picture that is not on the allowlist
  case "$file" in
    *.svg|*.png|*.jpg|*.jpeg|*.gif|*.pdf)
      allowed=0
      for ok in "${ALLOWED_PICTURES[@]}"; do
        [ "$file" = "$ok" ] && allowed=1
      done
      if [ "$allowed" -eq 0 ]; then
        report "$file — a picture that is not one of the product's own"
      fi
      ;;
  esac

  # 2. a name that says it is an experiment
  if printf '%s' "$file" | grep -qiE "$BAD_WORDS"; then
    case "$file" in
      # these are real parts of the project, not experiments
      compiler/tests/*|lib/omlang/__tests__/*|lib/__tests__/*|conformance/*|\
      tools/check-no-experiments.sh|.github/*|docs/ROADMAP.md|README.md)
        ;;
      *)
        report "$file — the name says it is experimental"
        ;;
    esac
  fi

  # 3. a folder that should not exist in the repository at all
  case "$file" in
    experiments/*|scratch/*|render/*|tmp/*|playground/*)
      report "$file — lives in a folder that must not be in the repository"
      ;;
  esac
done < <(git ls-files)

if [ "$fail" -ne 0 ]; then
  echo
  echo "Experimental work was found. The repository holds the language, not the"
  echo "things made with it. Move these out of the repository, or add them to"
  echo ".gitignore if they are produced by running a program."
  exit 1
fi

echo "Clean: every tracked file belongs to the product."

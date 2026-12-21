#!/usr/bin/env bash
# Refuse to commit anything that looks like a credential.
#
# This exists because a real database password reached a public repository in
# this project once. It was in .env.local, it was committed, and deleting the
# file later did not remove it from the history. A guard at the commit is
# cheaper than rewriting history.
#
# Run by .githooks/pre-commit, and by CI on every push.
set -uo pipefail

found=0

# 1. A file that holds credentials must never be tracked, whatever its name.
blocked=$(git ls-files | grep -E '(^|/)\.env($|\.)|\.pem$|\.key$|(^|/)id_rsa|(^|/)id_ed25519' | grep -v '^\.env\.example$' || true)
if [ -n "$blocked" ]; then
  echo "These files must never be committed:"
  echo "$blocked" | sed 's/^/  /'
  found=1
fi

# 2. A connection string with a password in it, wherever it sits.
#    postgres://user:secret@host, mysql://, mongodb+srv://, redis://:secret@
if git diff --cached -U0 -- . ':!tools/check-no-secrets.sh' 2>/dev/null | grep -E '^\+' | grep -qE '://[^:/@ ]+:[^@/ ]{6,}@'; then
  echo "A connection string with a password is staged for commit."
  found=1
fi

# 3. The shapes an API key takes.
if git diff --cached -U0 -- . ':!tools/check-no-secrets.sh' 2>/dev/null | grep -E '^\+' | grep -qE '(sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----)'; then
  echo "Something that looks like a key or a private key is staged for commit."
  found=1
fi

if [ "$found" -ne 0 ]; then
  echo
  echo "Nothing was committed. Move the value into an environment variable,"
  echo "keep the file out of git, and rotate the credential if it was ever pushed."
  exit 1
fi

echo "No credentials found."

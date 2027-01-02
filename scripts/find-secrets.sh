#!/usr/bin/env bash
# Looks for keys and passwords in the tracked files. Prints the file and line, never the secret.
set -uo pipefail
cd "$(dirname "$0")/.."
found=0
files=$(git ls-files | grep -iE '\.(jks|keystore|p8|p12|pem|key|mobileprovision|apk|aab)$|(^|/)\.env$|^credentials/|keystore\.properties$')
[[ -z $files ]] || { echo "These files must not be in the repository:"; echo "$files"; found=1; }
lines=$(git grep -nIE -e 'AIza[0-9A-Za-z_-]{35}' -e 'AKIA[0-9A-Z]{16}' -e 'gh[pousr]_[0-9A-Za-z]{36}' -e 'github_pat_[0-9A-Za-z_]{60}' -e 'sk-[0-9A-Za-z_-]{32}' -e '-----BEGIN [A-Z ]*PRIVATE KEY' -e 'eyJhbGciOi[0-9A-Za-z_-]{20}' -e "(storePassword|keyPassword)[\"' ]*[=:][\"' ]*[0-9A-Za-z]{6}" -- . ':!scripts/find-secrets.sh' | cut -d: -f1,2)
[[ -z $lines ]] || { echo "These lines look like they hold a key:"; echo "$lines"; found=1; }
[[ $found == 0 ]] && echo "No keys or passwords found"
exit $found

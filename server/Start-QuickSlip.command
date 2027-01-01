#!/bin/bash
cd "$(dirname "$0")" || exit 1
for runtime in "$(command -v node)" "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node" /opt/homebrew/bin/node /usr/local/bin/node; do
 if [[ -x "$runtime" ]] && "$runtime" -e "require('node:sqlite')" 2>/dev/null; then
  exec "$runtime" server.js
 fi
done
echo 'Install Node.js 24 LTS from https://nodejs.org and reopen this file.'
read -p 'Press Return to exit.'

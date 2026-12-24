#!/usr/bin/env bash
# Start the site at http://localhost:4000/ (Ctrl+C stops it). Edits rebuild automatically (refresh the browser),
# except _config.yml, which needs a restart.
set -euo pipefail
T="$HOME/.local/share/al-folio-toolchain"
cd "$(dirname "$0")/.."
exec "$T/mamba-bin/bin/micromamba" run -r "$T/root" -p "$T/env" \
  bundle exec jekyll serve --host 127.0.0.1 --port "${PORT:-4000}" --destination "${XDG_CACHE_HOME:-$HOME/.cache}/al-folio-site" "$@"

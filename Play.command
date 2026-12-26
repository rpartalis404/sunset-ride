#!/bin/zsh
# Double click to play. Serves the finished game to this Mac only and opens it in Chrome.
cd "$(dirname "$0")" || exit 1
for n in "$(command -v node)" /opt/homebrew/bin/node /usr/local/bin/node "$HOME"/.nvm/versions/node/*/bin/node(N) "$HOME"/.volta/bin/node; do
  if [[ -x "$n" ]]; then exec "$n" tools/play.mjs "$@"; fi
done
echo "Node was not found, so Python serves the game instead. Close this window to stop."
(sleep 1; open -a "Google Chrome" http://127.0.0.1:4826/ || open http://127.0.0.1:4826/) &
exec python3 -m http.server 4826 --bind 127.0.0.1 --directory dist

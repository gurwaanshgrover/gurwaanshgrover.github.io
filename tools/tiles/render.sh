#!/bin/sh
# Renders the home-page tiles of the bespoke case studies with headless Chrome.
# Run from the repository root:  sh tools/tiles/render.sh
set -e
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
ROOT="$(pwd)"
OUT="$(mktemp -d)"

tile() {  # id, screen selector, glow colour, page classes, output file
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=1600,1000 --virtual-time-budget=6000 --allow-file-access-from-files \
    --screenshot="$OUT/tile.png" "file://$ROOT/tools/tiles/tile.html?id=$1&ui=$2&glow=$3&cls=$4" >/dev/null 2>&1
  sips -s format jpeg -s formatOptions 86 "$OUT/tile.png" --out "$5" >/dev/null
  echo "wrote $5"
}

tile atlas-freight-intelligence '.ax-compare__pane .ax-ui' 'rgba(255,106,26,.5)' 'ax' assets/projects/atlas-tile.jpg
[ -f js/value-case.js ] && tile value-navigator '.vn-monitor .vn-ui' 'rgba(47,91,255,.5)' 'ax vn' assets/projects/value-tile.jpg
rm -rf "$OUT"

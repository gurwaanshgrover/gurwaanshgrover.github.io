#!/bin/sh
# Renders every project's cover (home tile + first screen of the case study) with headless Chrome.
# Run from the repository root:  sh tools/covers/render.sh
set -e
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
ROOT="$(pwd)"
OUT="$(mktemp -d)"
for id in value-navigator atlas-freight-intelligence vigil-safety-portal tree-education headspace-gamification; do
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1.5 \
    --window-size=1600,1000 --virtual-time-budget=8000 --allow-file-access-from-files \
    --screenshot="$OUT/c.png" "file://$ROOT/tools/covers/cover.html?id=$id" >/dev/null 2>&1
  sips -s format jpeg -s formatOptions 84 "$OUT/c.png" --out "assets/projects/cover-$id.jpg" >/dev/null
  echo "wrote assets/projects/cover-$id.jpg"
done
rm -rf "$OUT"

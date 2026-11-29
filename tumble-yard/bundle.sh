#!/bin/sh
# Build game/game.js (single classic script) from the ES modules in game/src/.
# Modules cannot load from file:// in Chrome (CORS), so the shipped game
# runs as one classic script that works from file:// with no flags.
# Source of truth stays in game/src/*.js; re-run this after editing them.
set -e
cd "$(dirname "$0")"
OUT=game/game.js
{
  echo '// Tumble Yard — built bundle (classic script, file:// safe).'
  echo '// Built from game/src/*.js — edit the sources, then re-run bundle.sh.'
  for f in config matter-shim physics tools challenges render input audio shots main; do
    echo
    echo "// ---- src/$f.js ----"
    sed -e '/^import .* from .*;$/d' -e 's/^export function /function /' -e 's/^export const /const /' -e 's/^export class /class /' -e 's/^export let /let /' "game/src/$f.js"
  done
} > "$OUT"
echo "wrote $OUT ($(wc -c < "$OUT") bytes)"

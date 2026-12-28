#!/usr/bin/env bash
# Run after a Jekyll build, then rebuild to include new previews. Requires libwebp tools.
set -euo pipefail
tmp=$(mktemp -d)
trap 'find "$tmp" -type f -delete; rmdir "$tmp"' EXIT
# Find screenshot originals referenced in the built pages.
find _site -name '*.html' -exec sed -n '/<picture>/,/<\/picture>/p' {} + | grep '<img src=' | \
  grep -oE 'assets/img/(product/|V3-|Quote-V3)[^"]*\.webp' | sort -u > "$tmp/images"
while read -r file; do
  preview=assets/img/mobile/${file#assets/img/}
  if [[ "$preview" -nt "$file" ]]; then continue; fi
  width=$(webpinfo "$file" | awk '/Width:/{print $2;exit}')
  if (( width > 800 )); then
    dwebp -quiet "$file" -o "$tmp/original.png"
    cwebp -quiet -resize 800 0 -q 86 -sharp_yuv "$tmp/original.png" -o "$tmp/small.webp"
    if (( $(wc -c < "$tmp/small.webp") < $(wc -c < "$file") )); then
      mkdir -p "$(dirname "$preview")"
      cp "$tmp/small.webp" "$preview"
      continue
    fi
  fi
  if [[ -f "$preview" ]]; then unlink "$preview"; fi
done < "$tmp/images"

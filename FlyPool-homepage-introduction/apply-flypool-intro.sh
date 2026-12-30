#!/usr/bin/env bash
# Apply the homepage film to the existing FlyPool checkout; never commits or pushes.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="${1:-$HOME/AndroidStudioProjects/FlyPool}"
cd "$repo"
test -f web/src/main.mjs && test -f web/src/styles.css && test -f web/package.json || {
  echo "Not a FlyPool web project: $repo" >&2; exit 1;
}
patch="$here/flypool-homepage-intro.patch"
if git apply --check "$patch"; then
  patch_needed=1
elif git apply --reverse --check "$patch"; then
  patch_needed=0
  echo "Homepage changes already applied."
else
  echo "The homepage source differs from the patch base. No changes were made; review the patch before merging." >&2
  exit 1
fi
for file in flypool-intro.mp4 flypool-intro-poster.jpg flypool-intro.en.vtt; do
  src="$here/web/public/media/$file"; dest="web/public/media/$file"
  test -s "$src" || { echo "Missing source asset: $file" >&2; exit 1; }
  if [ -e "$dest" ] && ! cmp -s "$src" "$dest"; then
    echo "Existing asset differs: $dest. No changes made." >&2; exit 1
  fi
done
if [ "$patch_needed" = 1 ]; then git apply "$patch"; fi
mkdir -p web/public/media
for file in flypool-intro.mp4 flypool-intro-poster.jpg flypool-intro.en.vtt; do
  cp "$here/web/public/media/$file" "web/public/media/$file"
done
echo "FlyPool introduction installed. Run the web tests and build:"
echo "  npm --prefix web test"
echo "  npm --prefix web run build"
echo "  git status --short"

#!/bin/sh
# Prüft und baut die App und legt das Ergebnis im Zweig gh-pages ab. Von dort veröffentlicht GitHub Pages.
set -e
cd "$(dirname "$0")/.."
npm run pruefen
npm run build
touch dist/.nojekyll
index=$(mktemp -d)/index
export GIT_INDEX_FILE="$index"
git --work-tree=dist add -A -f .
tree=$(git write-tree)
unset GIT_INDEX_FILE
git fetch -q origin gh-pages 2>/dev/null || true
if parent=$(git rev-parse -q --verify refs/remotes/origin/gh-pages); then
  commit=$(git commit-tree "$tree" -p "$parent" -m "Neue Version veröffentlichen")
else
  commit=$(git commit-tree "$tree" -m "Erste Version veröffentlichen")
fi
git push origin "$commit:refs/heads/gh-pages"
echo "Fertig. In ein bis zwei Minuten ist die neue Version online."

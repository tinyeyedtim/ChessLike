#!/bin/sh
# Builds the game and puts it on https://tinyeyedtim.github.io/ChessLike/. Run from game/ in Git Bash, only when the owner asks.
set -e
npx tsc --noEmit
npx vite build > /dev/null
touch dist/.nojekyll
export GIT_INDEX_FILE="$PWD/.git/pages-index"
rm -f "$GIT_INDEX_FILE"
git --work-tree=dist add -A
tree=$(git write-tree)
rm -f "$GIT_INDEX_FILE"
git fetch -q origin
old=$(git rev-parse -q --verify refs/remotes/origin/gh-pages || true)
new=$(git commit-tree "$tree" ${old:+-p "$old"} -m "Website from $(git rev-parse --short HEAD)

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>")
GIT_TERMINAL_PROMPT=0 git push origin "$new:refs/heads/gh-pages"

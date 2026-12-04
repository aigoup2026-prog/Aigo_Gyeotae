#!/bin/sh
# node make.js 뒤 out/*.html 을 헤드리스 크롬으로 393×793 png 로 찍어요
cd "$(dirname "$0")" && node make.js >/dev/null && node make-w.js >/dev/null
CH="/c/Program Files/Google/Chrome/Application/chrome.exe"
for f in out/*.html; do k=$(basename "$f" .html)
  "$CH" --headless=new --disable-gpu --hide-scrollbars --no-first-run --allow-file-access-from-files --user-data-dir="$TEMP/af-$k" --virtual-time-budget=8000 --window-size=393,793 --screenshot="$(cygpath -w "$PWD/out/$k.png")" "file:///$(cygpath -m "$PWD/$f")" 2>/dev/null
done; ls out/*.png

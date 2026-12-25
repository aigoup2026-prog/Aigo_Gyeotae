#!/bin/sh
# 헤드리스 크롬으로 393×793 시안 5장 + 비교 그림 (창 높이는 화면보다 95px 커야 해요)
cd "$(dirname "$0")" && node make.js || exit 1
CH="/c/Program Files/Google/Chrome/Application/chrome.exe"
shot(){ "$CH" --headless=new --disable-gpu --hide-scrollbars --no-first-run --allow-file-access-from-files --user-data-dir="$TEMP/rxd-$(basename $1)" --virtual-time-budget=6000 --window-size=$2 --screenshot="$(cygpath -w "$PWD/$1.png")" "file:///$(cygpath -m "$PWD/$3")" 2>/dev/null; }
for k in now A B C after; do shot out/$k 393,793 out/$k.html & done; wait
shot compare 2200,980 compare.html

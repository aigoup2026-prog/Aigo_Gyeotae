#!/bin/sh
# node make-wrap.js 뒤 out-wrap/*.html 을 헤드리스 크롬으로 393×793 png 로
cd "$(dirname "$0")" && node make-wrap.js >/dev/null
CH="/c/Program Files/Google/Chrome/Application/chrome.exe"
for f in out-wrap/*.html; do k=$(basename "$f" .html)
  "$CH" --headless=new --disable-gpu --hide-scrollbars --no-first-run --allow-file-access-from-files --user-data-dir="$TEMP/rlw-$k" --virtual-time-budget=8000 --window-size=393,888 --screenshot="$(cygpath -w "$PWD/out-wrap/$k.png")" "file:///$(cygpath -m "$PWD/$f")" 2>/dev/null
done; ls out-wrap/*.png | wc -l
# 헤드리스는 창 높이보다 화면(viewport)이 95px 작아요 → 888 로 찍고 위 793 만 남겨요(PowerShell 로 자르기)
powershell.exe -NoProfile -Command "Add-Type -AssemblyName System.Drawing; Get-ChildItem '$(cygpath -w "$PWD/out-wrap")\*.png' | ForEach-Object { \$i=[System.Drawing.Image]::FromFile(\$_.FullName); if(\$i.Height -gt 793){ \$b=New-Object System.Drawing.Bitmap 393,793; \$g=[System.Drawing.Graphics]::FromImage(\$b); \$g.DrawImage(\$i,(New-Object System.Drawing.Rectangle 0,0,393,793),(New-Object System.Drawing.Rectangle 0,0,393,793),[System.Drawing.GraphicsUnit]::Pixel); \$i.Dispose(); \$b.Save(\$_.FullName,[System.Drawing.Imaging.ImageFormat]::Png); \$g.Dispose(); \$b.Dispose() } else { \$i.Dispose() } }"

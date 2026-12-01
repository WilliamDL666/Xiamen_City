# 用法：bash ov3.sh <输出目录> key:L key:L ...   —— 读 glb 渲染（同机位 + 前 / 后 / 侧），再叠参考图（前 3/4）
O="$1"; shift; B="C:/Program Files/Blender Foundation/Blender 5.3/blender.exe"; R="$(cd ../../../.. && pwd)"
for kl in "$@"; do k=${kl%%:*}; L=${kl##*:}
  ( "$B" -b -P r_glb.py -- $k $k "$O" $L > /dev/null 2>&1; cd "$R"; python tools/v2/bld/cars/overlay.py 参考图/汽车/${k}_前.png "$O/${k}_机位_前.png" "$O/${k}_叠图_前.jpg" $k ) &
done; wait

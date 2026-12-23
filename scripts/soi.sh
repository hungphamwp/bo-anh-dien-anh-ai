#!/usr/bin/env bash
# soi.sh <bộ>: ghép ảnh trong anh/<bộ>/ thành các bảng 2x2 ở anh/_soi/ để kiểm bằng mắt
set -euo pipefail
[ $# -eq 1 ] || { echo "Dùng: soi.sh <bộ>"; exit 1; }
shopt -s nullglob
tam=("anh/$1"/*.jpg)
[ ${#tam[@]} -gt 0 ] || { echo "Không có ảnh trong anh/$1"; exit 1; }
mkdir -p anh/_soi; rm -f "anh/_soi/$1"-*.jpg
o="scale=900:1200:force_original_aspect_ratio=decrease,pad=900:1200:(ow-iw)/2:(oh-ih)/2,setsar=1"
bang=1
for ((i = 0; i < ${#tam[@]}; i += 4)); do
  vao=(); loc=""; nhan=""; n=0
  for f in "${tam[@]:i:4}"; do vao+=(-i "$f"); loc+="[$n:v]$o[v$n];"; nhan+="[v$n]"; n=$((n + 1)); done
  ffmpeg -v error -y "${vao[@]}" -filter_complex "${loc}${nhan}concat=n=$n:v=1:a=0,tile=2x2" -frames:v 1 -q:v 3 "anh/_soi/$1-$bang.jpg"
  echo "anh/_soi/$1-$bang.jpg: $(for f in "${tam[@]:i:4}"; do basename "$f" .jpg; done | tr '\n' ' ')"
  bang=$((bang + 1))
done

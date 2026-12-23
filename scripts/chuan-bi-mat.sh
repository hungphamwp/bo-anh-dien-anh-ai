#!/usr/bin/env bash
# chuan-bi-mat.sh <ảnh> <x> <y> <rộng> <cao>
# Ra 2 ảnh mẫu nhẹ trong thư mục hiện tại: mat-chuan.jpg (toàn ảnh), mat-chuan-can.jpg (cận mặt)
set -euo pipefail
[ $# -eq 5 ] || { echo "Dùng: chuan-bi-mat.sh <ảnh> <x> <y> <rộng> <cao>"; exit 1; }
ffmpeg -v error -y -i "$1" -vf "scale='min(1000,iw)':-2" -frames:v 1 -q:v 4 mat-chuan.jpg
ffmpeg -v error -y -i "$1" -vf "crop=$4:$5:$2:$3,scale=800:-2" -frames:v 1 -q:v 4 mat-chuan-can.jpg
ls -lh mat-chuan.jpg mat-chuan-can.jpg

#!/bin/bash
# Uso: bash montar.sh A|B <pasta_quadros>   → ../reel-a-meuzapi.mp4 ou ../reel-b-gymates.mp4
# Voz: voz/<R><n>.wav nos tempos de voz/<R>-tempos.txt. Trilha: trilha.py. Mix: trilha -17 dB sob a voz, -14 LUFS.
set -e
cd "$(dirname "$0")"
R=$1; Q=$2
[ $R = A ] && { HTML=reel-a.html; OUT=../reel-a-meuzapi.mp4; CLQ="8.4,9.7,10.0,11.0,12.5,12.8,13.1,14.6,16.5,18.9,19.8,20.8,21.4,22.0,24.0"; } || { HTML=reel-b.html; OUT=../reel-b-gymates.mp4; CLQ="9.8,11.8,14.6,15.8,17.5,17.7,19.6,20.1,20.5,21.9,23.9"; }
DUR=$(grep -oP 'window.DUR = \K[0-9.]+' $HTML)
CORTES=$(grep -oP "\ba: \K[0-9.]+(?=, b:)" $HTML | paste -sd,)
python3 trilha.py ${TMPDIR:-/tmp}/trilha-$R.wav $DUR "$CORTES" "$CLQ"
ARGS=(); F=""; i=0
while read -r t d; do i=$((i+1)); ARGS+=(-i voz/$R$i.wav); ms=$(python3 -c "print(int($t*1000))"); F+="[$i:a]adelay=${ms}|${ms},aformat=channel_layouts=stereo[v$i];"; done < voz/$R-tempos.txt
MIX=$(for k in $(seq 1 $i); do printf "[v$k]"; done)
ffmpeg -nostdin -v error -y -i ${TMPDIR:-/tmp}/trilha-$R.wav "${ARGS[@]}" -filter_complex "${F}${MIX}amix=inputs=$i:normalize=0,apad[voz];[0:a]volume=-17dB[m];[voz][m]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,atrim=0:$DUR[a]" -map "[a]" -ar 48000 ${TMPDIR:-/tmp}/mix-$R.wav
ffmpeg -nostdin -v error -y -framerate 30 -i $Q/q%04d.jpg -i ${TMPDIR:-/tmp}/mix-$R.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -t $DUR -movflags +faststart $OUT
echo "$OUT $(du -h $OUT | cut -f1)"

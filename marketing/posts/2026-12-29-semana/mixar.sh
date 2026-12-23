# Uso: bash mixar.sh <entrada de vídeo...> -- voz.wav trilha.wav saida.mp4 duração   (voz na frente, trilha abaixa na fala, -14 LUFS)
v=(); while [ "$1" != "--" ]; do v+=("$1"); shift; done; shift
M='aresample=48000,aformat=channel_layouts=stereo'
ffmpeg -v error -y "${v[@]}" -i "$1" -i "$2" -filter_complex "[1:a]$M,highpass=f=80,acompressor=threshold=-20dB:ratio=3:makeup=2,loudnorm=I=-15:TP=-2,aresample=48000,asplit[v1][v2];[2:a]$M,loudnorm=I=-22:TP=-4,aresample=48000[t];[t][v2]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=260[t2];[v1][t2]amix=inputs=2:normalize=0:duration=longest,loudnorm=I=-14:TP=-1.8:LRA=9,aresample=48000[a]" -map 0:v -map "[a]" -c:v libx264 -crf 18 -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -movflags +faststart -t "$4" "$3"

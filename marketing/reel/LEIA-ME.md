# Reel da MeuZapi (30 s, 1080x1920, com trilha)

- `meuzapi-reel.mp4`: vídeo pronto para Instagram/TikTok, com trilha original (sem direitos de terceiros), em -14 LUFS.
- `reel.html`: as cenas. Cada elemento tem `--a` (quando entra) e `--b` (quando sai), em segundos.
- `trilha.py`: gera a trilha sincronizada com as cenas (`python3 trilha.py trilha.wav`).
- Logotipo novo: `simbolo.svg`, `simbolo-claro.svg`, `marca-escura.svg` (nome em branco, fundo transparente).

Para regravar depois de editar:
1. `node render.js "$(pwd)" 30 30` (gera a pasta `quadros/`)
2. `python3 trilha.py trilha.wav`
3. `ffmpeg -framerate 30 -i quadros/q%04d.jpg -i trilha.wav -filter_complex "[1:a]loudnorm=I=-14:TP=-1.5,alimiter=limit=0.84:level=false[a]" -map 0:v -map "[a]" -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart meuzapi-reel.mp4`

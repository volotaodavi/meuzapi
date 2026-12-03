# Reel da MeuZapi (30 s, 1080x1920)

- `meuzapi-reel.mp4`: vídeo pronto para Instagram/TikTok (sem música: adicione um áudio em alta no próprio app).
- `reel.html`: as cenas. Cada elemento tem `--a` (quando entra) e `--b` (quando sai), em segundos.
- Para regravar depois de editar o texto:
  1. `node render.js "$(pwd)" 30 30` (gera a pasta `quadros/`)
  2. `ffmpeg -framerate 30 -i quadros/q%04d.jpg -c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart meuzapi-reel.mp4`

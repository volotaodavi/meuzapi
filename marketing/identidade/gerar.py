"""Gera capas de Reels 1080x1920 e grade 3x3 do sistema visual @meuzapi (SISTEMA.md).
Uso: python3 gerar.py  (precisa de google-chrome e Pillow)."""
import subprocess, tempfile, pathlib
from PIL import Image

AQUI = pathlib.Path(__file__).resolve().parent
FONTE = "/home/user/animation-films/public/duelo/onest-latin.woff2"
ICONES = {  # linha, viewBox 24, stroke 2.2
    "Gestão": '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    "Gymates": '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>',
    "Recepção": '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21a2 2 0 0 0 4 0"/>',
    "Opinião": '<path d="M4 10v4h3l8 4V6L7 10zM18.5 9a4 4 0 0 1 0 6"/>',
}
VIDEO = "/home/user/meuzapi/marketing/reel/gymates-duelo.mp4"
OBJ = {"duelo": "/tmp/meuzapi-obj-duelo.png"}  # quadro 8 s do Reels do Duelo, recorte do card

def objetos():
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "8", "-i", VIDEO, "-frames:v", "1",
        "-vf", "crop=660:420:200:580", OBJ["duelo"]], check=True)

# (série, título com *palavra destacada*, linha de apoio ou "")
CAPAS = [
    ("Gestão", "Janeiro lota.|*Março*|esvazia.", "O que muda entre um mês e outro na sua academia."),
    ("Gymates", "Treinou|mais?|*Venceu*.", "", "duelo"),  # objeto: print real do /xp
    ("Recepção", "Toda|*recepção*|já ouviu|isso.", "As perguntas que voltam todo santo dia."),
    ("Opinião", "Academia|de bairro|não copia|*rede*.", ""),
    ("Gymates", "Ranking|que não|*humilha*|ninguém.", ""),
    ("Gestão", "Cobrar|sem *perder*|o aluno.", ""),
    ("Recepção", "Dono às|*6h* da|manhã.", ""),
    ("Opinião", "Aparelho|novo não|*segura*|aluno.", ""),
    ("Gestão", "Fevereiro|começa|antes do|*carnaval*.", ""),
]

def html(serie, titulo, apoio, objeto="", guias=False, verde=False):
    import re
    t = "<br>".join(re.sub(r"\*(.+?)\*", r'<em>\1</em>', l) for l in titulo.split("|"))
    guia = """<div class=g style="top:0;height:230px;left:0;right:0"></div>
<div class=g style="top:1440px;bottom:0;left:0;right:0"></div>
<div class=g style="top:230px;height:1210px;right:0;width:230px"></div>
<div class=c style="top:240px;height:1440px"></div>""" if guias else ""
    return f"""<!doctype html><meta charset=utf-8><style>
@font-face{{font-family:Onest;src:url(file://{FONTE}) format('woff2');font-weight:100 900}}
*{{margin:0;box-sizing:border-box}}
body{{width:1080px;height:1920px;background:#0B2E2A;font-family:Onest;position:relative;overflow:hidden}}
.selo{{position:absolute;left:80px;top:290px;height:76px;padding:0 32px 0 24px;border:3px solid #C6F36B;border-radius:38px;
display:flex;align-items:center;gap:14px;color:#C6F36B;font-weight:600;font-size:34px;letter-spacing:-.01em}}
.selo svg{{width:38px;height:38px;fill:none;stroke:#C6F36B;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}}
body.v{{background:#00A884}}
.bloco{{position:absolute;left:80px;width:770px;top:470px}}
h1{{font-weight:800;font-size:168px;line-height:.97;letter-spacing:-.045em;color:#F1F6EE}}
h1 em{{font-style:normal;display:inline-block;line-height:.84;padding:.03em .1em .07em;margin:0 -.1em;border-radius:.06em;background:#C6F36B;color:#0B2E2A}}
.v h1,.v p,.v .ass{{color:#0B2E2A}} .v h1 em{{background:#0B2E2A;color:#C6F36B}}
.v .selo{{border-color:#0B2E2A;color:#0B2E2A}} .v .selo svg{{stroke:#0B2E2A}}
p{{margin:64px 0 0 4px;width:680px;font-weight:500;font-size:44px;line-height:1.2;color:#A9C2BC}}
.obj{{display:block;margin-top:48px;width:480px;border-radius:28px}}
.ass{{position:absolute;left:84px;top:1368px;font-weight:600;font-size:36px;color:#A9C2BC}}
.g{{position:absolute;background:rgba(255,80,80,.28)}}.c{{position:absolute;left:0;right:0;outline:4px dashed #fff}}
</style><body class="{"v" if verde else ""}"><div class=selo><svg viewBox="0 0 24 24">{ICONES[serie]}</svg>{serie}</div>
<div class=bloco><h1>{t}</h1>{f'<p>{apoio}</p>' if apoio else ''}{f'<img class=obj src=file://{OBJ[objeto]}>' if objeto else ''}</div><div class=ass>@meuzapi</div>{guia}"""

def render(doc, saida):
    with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False) as f:
        f.write(doc)
    subprocess.run(["google-chrome", "--headless=new", "--no-sandbox", "--hide-scrollbars", "--disable-gpu",
        "--window-size=1080,1920", "--allow-file-access-from-files", f"--screenshot={saida}", f"file://{f.name}"],
        check=True, capture_output=True)
    assert Image.open(saida).size == (1080, 1920), saida

if __name__ == "__main__":
    tmp = pathlib.Path(tempfile.mkdtemp())
    tiles = []
    objetos()
    for i, (s, t, a, *o) in enumerate(CAPAS):
        out = (AQUI / f"capa-{i+1}.png") if i < 3 else tmp / f"capa-{i+1}.png"
        render(html(s, t, a, *o, verde=i % 4 == 0), str(out))  # 1 em cada 4 posts no verde
        tiles.append(Image.open(out).crop((0, 240, 1080, 1680)).resize((360, 480), Image.LANCZOS))
    render(html(*CAPAS[1], guias=True), str(AQUI / "guia-safezone.png"))
    gap = 4  # grade do perfil: recorte 3:4 central (y 240 a 1680)
    g = Image.new("RGB", (360 * 3 + gap * 2, 480 * 3 + gap * 2), "white")
    for i, im in enumerate(tiles):
        g.paste(im, ((i % 3) * (360 + gap), (i // 3) * (480 + gap)))
    g.save(AQUI / "grade-3x3.png")

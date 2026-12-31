#!/usr/bin/env python3
# Adaptado para PT-BR e R$ pela MeuZapi, original MIT de Jakeschincariol/founder-skill
# (licença em ../founder-LICENSE-MIT.txt).
"""Painel de compradores do founder-consumer. Só biblioteca padrão, sem rede.

Faz a contabilidade de um enxame de compradores simulados: distribui uma carta de
persona por comprador a partir do perfil do cliente-alvo (renda em R$, idade,
comportamento, objeção), escreve um briefing por comprador para um subagente
responder, confere as respostas e conta quem compra, quem não compra e por quê.

    python3 panel.py init --customer founder/customer.json --pitch founder/pitch.md [--n 100] [--seed 7]
    python3 panel.py prompts [--wave 10]     # um briefing por comprador pendente, em ondas
    python3 panel.py check                   # respostas faltando ou quebradas
    python3 panel.py save P003 < reply.txt   # arquiva o JSON que o próprio comprador imprimiu
    python3 panel.py tally [--out founder/panel/results.md]
    python3 panel.py status

Estado fica em founder/panel/ (--dir muda): panel.json, personas.json,
briefs/<id>.md, answers/<id>.json, results.md, results.json.

Renda: "income" de cada segmento em R$. Com "income_period": "mes" no
customer.json a renda é mensal (como o brasileiro pensa salário); sem ele, anual.

A ferramenta nunca responde por um comprador. Todo número em results.md é contado
dos arquivos de resposta que os subagentes escreveram. Comprador simulado acha
objeção e ponto fraco rápido e barato. Não é cliente: confirme o que importa com
gente de verdade (pré-venda, lista de espera, página com preço).
"""

import argparse
import json
import os
import random
import re
import sys

FIRST_NAMES = [
    "Ana", "Bruno", "Camila", "Diego", "Eduarda", "Felipe", "Gabriela", "Henrique", "Isabela", "João", "Karina",
    "Lucas", "Mariana", "Nicolas", "Olívia", "Pedro", "Quézia", "Rafael", "Sabrina", "Thiago", "Ursula", "Vinícius",
    "Wesley", "Yasmin", "Zeca", "Adriana", "Bernardo", "Cláudia", "Danilo", "Elaine", "Fábio", "Gisele", "Heitor",
    "Ingrid", "Júlio", "Kátia", "Leandro", "Mônica", "Natan", "Otávio", "Patrícia", "Renato", "Simone", "Tatiane",
    "Ubirajara", "Vanessa", "Washington", "Alessandra", "Benedito", "Cristiane", "Douglas", "Elisa", "Francisco",
    "Graziela", "Hugo", "Iara", "Jefferson", "Larissa", "Marcelo", "Nathália", "Osvaldo", "Priscila", "Rodrigo",
    "Sueli", "Tiago", "Valéria", "Wagner", "Aline", "Caio", "Débora", "Everton", "Fernanda", "Guilherme", "Helena",
    "Igor", "Juliana", "Leonardo", "Márcia", "Murilo", "Natália", "Paulo", "Raquel", "Sérgio", "Tânia", "Vitória",
    "Anderson", "Beatriz", "Carlos", "Daniela", "Emerson", "Flávia", "Gustavo", "Jéssica", "Luana", "Matheus",
    "Michele", "Rogério", "Sandra", "Roberto", "Vera", "Alexandre", "Bianca", "César", "Denise", "Edson", "Fabiana",
    "Gilberto", "Ivone", "Josué", "Letícia", "Moisés", "Neide", "Renata", "Samuel", "Talita", "Valter", "Rita",
    "Jorge", "Lúcia", "Márcio",
]
REASONS = ["preco", "habito", "necessidade", "confianca", "qualidade", "conveniencia", "momento", "valores", "outro"]
ANSWER_FIELDS = {"id", "buys", "reason_code", "reason"}
WAVE = 10


class PanelError(Exception):
    pass


# ── distribuição ─────────────────────────────────────────────────────────────────────
def _quota(items, n, key="share"):
    """Divide n entre os itens pela fatia, exato (maior resto)."""
    total = sum(float(it.get(key, 1)) for it in items) or 1.0
    raw = [n * float(it.get(key, 1)) / total for it in items]
    counts = [int(r) for r in raw]
    order = sorted(range(len(items)), key=lambda i: raw[i] - counts[i], reverse=True)
    for i in order[: n - sum(counts)]:
        counts[i] += 1
    return counts


def validate_customer(c):
    for k in ("business", "target", "segments", "behaviours", "objections"):
        if k not in c or c[k] in ("", [], None):
            raise PanelError("customer.json precisa de '%s'" % k)
    for s in c["segments"]:
        if "name" not in s or "income" not in s or len(s["income"]) != 2:
            raise PanelError("todo segmento precisa de name e income [mínimo, máximo] em R$")
    for b in c["behaviours"]:
        if "name" not in b:
            raise PanelError("todo comportamento precisa de name")


def deal(customer, n=100, seed=7):
    """Distribui n cartas. Mesmo cliente + n + seed = mesmas cartas, sempre."""
    validate_customer(customer)
    if n < 1:
        raise PanelError("--n precisa ser pelo menos 1")
    rng = random.Random(seed)
    age = customer.get("age", [25, 45])
    segs = []
    for s, k in zip(customer["segments"], _quota(customer["segments"], n)):
        segs += [s] * k
    behs = []
    for b, k in zip(customer["behaviours"], _quota(customer["behaviours"], n)):
        behs += [b] * k
    rng.shuffle(segs)
    rng.shuffle(behs)
    names = FIRST_NAMES[:]
    rng.shuffle(names)
    while len(names) < n:
        names += ["%s %d" % (x, len(names) // len(FIRST_NAMES) + 1) for x in FIRST_NAMES]
    objections = customer["objections"]
    habits = customer.get("habits") or []
    cities = customer.get("cities") or []
    step = -2 if customer.get("income_period") == "mes" else -3  # mensal: centena; anual: milhar
    cards = []
    for i in range(n):
        s, b = segs[i], behs[i]
        lo, hi = float(s["income"][0]), float(s["income"][1])
        cards.append({
            "id": "P%03d" % (i + 1),
            "name": names[i],
            "age": rng.randint(int(age[0]), int(age[1])),
            "segment": s["name"],
            "income": int(round(rng.uniform(lo, hi), step)),
            "behaviour": b["name"],
            "behaviour_how": b.get("how", ""),
            "objection": objections[rng.randrange(len(objections))],
            "habit": habits[rng.randrange(len(habits))] if habits else "",
        })
        if cities:
            cards[-1]["city"] = cities[rng.randrange(len(cities))]
    return cards


# ── estado ───────────────────────────────────────────────────────────────────────
def _path(d, *p):
    return os.path.join(d, *p)


def _read_json(path):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def _write_json(path, obj):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(obj, fh, indent=1, ensure_ascii=False)
        fh.write("\n")


def init(d, customer_path, pitch_path, n=100, seed=None):
    try:
        customer = _read_json(customer_path)
    except FileNotFoundError:
        raise PanelError("arquivo não existe: %s" % customer_path)
    try:
        with open(pitch_path, encoding="utf-8") as fh:
            pitch = re.sub(r"<!--.*?-->", "", fh.read(), flags=re.S).strip()  # nota interna não vai ao comprador
    except FileNotFoundError:
        raise PanelError("arquivo não existe: %s (escreva o pitch antes: o que vende, preço em R$, onde)" % pitch_path)
    if not pitch:
        raise PanelError("o pitch está vazio")
    if seed is None:
        seed = random.SystemRandom().randrange(1, 10 ** 6)
    cards = deal(customer, n, seed)
    _write_json(_path(d, "panel.json"), {"n": n, "seed": seed, "customer": customer, "pitch": pitch})
    _write_json(_path(d, "personas.json"), cards)
    os.makedirs(_path(d, "briefs"), exist_ok=True)
    os.makedirs(_path(d, "answers"), exist_ok=True)
    return cards


def load_state(d):
    try:
        return _read_json(_path(d, "panel.json")), _read_json(_path(d, "personas.json"))
    except FileNotFoundError:
        raise PanelError("nenhum painel em %s: rode init antes" % d)


BRIEF = """Você é um comprador simulado num painel de consumidores. Um empreendedor quer saber, antes de gastar qualquer dinheiro, se pessoas reais como você comprariam. Sua resposta só serve se for honesta: a maioria das pessoas não compra a maioria das coisas, e um sim educado é pior que um não claro.

=== QUEM VOCÊ É ===
{name}, {age} anos. {segment}. Você ganha cerca de {income_brl} {income_per}.
{city_line}Como você compra: {behaviour}. {behaviour_how}
{habit_line}A primeira coisa que vem à cabeça quando ouve uma oferta assim: "{objection}"
Você é uma destas pessoas: {target}.
=== FIM ===

=== O QUE ESTÁ SENDO OFERECIDO (você vê pela primeira vez, como quem passa na rua ou rola o feed) ===
{pitch}
=== FIM ===

Decida como {name} decidiria, com o dinheiro, os hábitos e as dúvidas de {name}, numa semana normal. Não seja agradável. Não invente fatos sobre o negócio além do que está escrito acima. Escreva os textos em português do Brasil. Preços em reais (R$), só o número, sem símbolo (ex.: 97 ou 149.90).

Crie o arquivo {out} com sua ferramenta de escrever arquivo (não só imprima a resposta) contendo APENAS este JSON, sem cerca de markdown, nada mais:
{{
  "id": "{id}",
  "buys": true ou false (true = compraria),
  "purchases_first_month": quantas vezes compraria no primeiro mês (0 se não compraria),
  "reason_code": um de {reasons},
  "reason": "por quê, em uma ou duas frases, com sua voz",
  "objection": "a dúvida que mais pesa para você, com suas palavras",
  "would_change_my_mind": "a única coisa que viraria sua resposta, ou vazio",
  "price_too_cheap": preço em R$ que pareceria barato demais para ser bom (número),
  "price_cheap": preço em R$ que pareceria uma pechincha (número),
  "price_expensive": preço em R$ que começa a parecer caro mas você ainda compraria (número),
  "price_too_expensive": preço em R$ que você não compraria de jeito nenhum (número)
}}
"""


def brl(v, casas=0):
    """R$ no formato brasileiro: 1234.5 -> 'R$ 1.234,50' (casas=2) ou 'R$ 1.235'."""
    txt = ("{:,.%df}" % casas).format(abs(v)).replace(",", "_").replace(".", ",").replace("_", ".")
    return ("-R$ " if v < 0 else "R$ ") + txt


def write_briefs(d, wave=WAVE):
    state, cards = load_state(d)
    target = state["customer"]["target"]
    todo = []
    for c in cards:
        out = _path(d, "answers", c["id"] + ".json")
        if _answer_ok(out, c["id"]) is None:
            continue
        mensal = state["customer"].get("income_period") == "mes"
        brief = BRIEF.format(pitch=state["pitch"], target=target, out=os.path.abspath(out),
                             habit_line=("Seu dia: %s.\n" % c["habit"]) if c.get("habit") else "",
                             city_line=("Mora em %s.\n" % c["city"]) if c.get("city") else "",
                             income_brl=brl(c["income"]), income_per="por mês" if mensal else "por ano",
                             reasons=" / ".join(REASONS), **c)
        bp = _path(d, "briefs", c["id"] + ".md")
        with open(bp, "w", encoding="utf-8") as fh:
            fh.write(brief)
        todo.append((c["id"], os.path.abspath(bp)))
    waves = [todo[i:i + wave] for i in range(0, len(todo), wave)]
    return waves


def _answer_ok(path, pid):
    """None se a resposta está boa; senão, o problema em poucas palavras."""
    if not os.path.exists(path):
        return "faltando"
    try:
        a = _read_json(path)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return "JSON inválido"
    missing = ANSWER_FIELDS - set(a)
    if missing:
        return "falta " + ", ".join(sorted(missing))
    if a.get("id") != pid:
        return "id é %r, esperado %s" % (a.get("id"), pid)
    if not isinstance(a.get("buys"), bool):
        return "'buys' precisa ser true ou false"
    if a.get("reason_code") not in REASONS:
        return "reason_code %r não é um de %s" % (a.get("reason_code"), ", ".join(REASONS))
    return None


def save(d, pid, text):
    """Arquiva a resposta DO PRÓPRIO comprador que ele imprimiu em vez de gravar. Nunca para responder por ele."""
    _, cards = load_state(d)
    if pid not in {c["id"] for c in cards}:
        raise PanelError("não existe comprador %s neste painel" % pid)
    start = text.find("{")
    if start < 0:
        raise PanelError("nenhum objeto JSON na resposta")
    try:
        obj, _ = json.JSONDecoder().raw_decode(text[start:])
    except json.JSONDecodeError as e:
        raise PanelError("o JSON da resposta não abre: %s" % e)
    path = _path(d, "answers", pid + ".json")
    _write_json(path, obj)
    prob = _answer_ok(path, pid)
    if prob:
        os.remove(path)
        raise PanelError("resposta de %s inválida (%s); rode o briefing de novo" % (pid, prob))
    return path


def check(d):
    _, cards = load_state(d)
    probs = []
    for c in cards:
        p = _answer_ok(_path(d, "answers", c["id"] + ".json"), c["id"])
        if p:
            probs.append((c["id"], p))
    return probs


# ── apuração ───────────────────────────────────────────────────────────────────────
def _rate(rows):
    return (sum(1 for r in rows if r["buys"]) / len(rows)) if rows else 0.0


def _num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def tally(d):
    state, cards = load_state(d)
    by_id = {c["id"]: c for c in cards}
    rows, skipped = [], []
    for c in cards:
        path = _path(d, "answers", c["id"] + ".json")
        p = _answer_ok(path, c["id"])
        if p:
            skipped.append((c["id"], p))
            continue
        a = _read_json(path)
        rows.append(dict(by_id[c["id"]], **{k: v for k, v in a.items() if k != "id"}, id=c["id"]))
    if not rows:
        raise PanelError("nenhuma resposta válida ainda: rode os briefings antes (panel.py prompts)")

    def group(key):
        out = {}
        for r in rows:
            out.setdefault(r[key], []).append(r)
        return sorted(((k, len(v), _rate(v)) for k, v in out.items()), key=lambda t: -t[2])

    # renda em terços da faixa distribuída, para a faixa significar o mesmo em toda rodada
    incomes = sorted(r["income"] for r in rows)
    cut1, cut2 = incomes[len(incomes) // 3], incomes[2 * len(incomes) // 3]
    per = "/mês" if state["customer"].get("income_period") == "mes" else "/ano"
    for r in rows:
        r["income_band"] = ("abaixo de %s%s" % (brl(cut1), per)) if r["income"] < cut1 else (
            ("%s%s ou mais" % (brl(cut2), per)) if r["income"] >= cut2 else "%s a %s%s" % (brl(cut1), brl(cut2), per))

    no = [r for r in rows if not r["buys"]]
    yes = [r for r in rows if r["buys"]]

    def reasons(rs):
        out = {}
        for r in rs:
            out.setdefault(r["reason_code"], []).append(r)
        return sorted(((k, v) for k, v in out.items()), key=lambda kv: -len(kv[1]))

    def mean(vals):
        vals = [v for v in vals if v is not None]
        return sum(vals) / len(vals) if vals else None

    res = {
        "business": state["customer"]["business"], "seed": state["seed"], "dealt": len(cards),
        "answered": len(rows), "skipped": skipped, "buys": len(yes), "passes": len(no),
        "buy_rate": len(yes) / len(rows),
        "by_segment": group("segment"), "by_behaviour": group("behaviour"), "by_income": group("income_band"),
        "why_not": [(k, len(v), [r["reason"] for r in v[:2]], [r["id"] for r in v[:2]]) for k, v in reasons(no)],
        "why_yes": [(k, len(v), [r["reason"] for r in v[:2]], [r["id"] for r in v[:2]]) for k, v in reasons(yes)],
        "flip": [r["would_change_my_mind"] for r in no if (r.get("would_change_my_mind") or "").strip()],
        "purchases_first_month_per_buyer": mean([_num(r.get("purchases_first_month")) for r in yes]),
        "price_answers": sum(1 for r in rows if all(_num(r.get(k)) is not None for k in
                                                     ("price_too_cheap", "price_cheap", "price_expensive", "price_too_expensive"))),
    }
    return res


def results_md(res):
    pct = lambda v: "%.0f%%" % (v * 100)
    L = ["# Painel de compradores: %s" % res["business"], ""]
    L.append("**%d compram · %d não compram** (%s compram) de %d compradores simulados. Seed %s: as mesmas cartas podem sair de novo."
             % (res["buys"], res["passes"], pct(res["buy_rate"]), res["answered"], res["seed"]))
    if res["skipped"]:
        L.append("")
        L.append("%d de %d compradores sem resposta válida, fora da conta: %s." % (
            len(res["skipped"]), res["dealt"], ", ".join("%s (%s)" % s for s in res["skipped"][:10])))
    L.append("")
    L.append("São compradores simulados, não clientes. Use para achar objeções e pontos fracos e confirme os"
             " grandes com gente de verdade antes de gastar.")
    for title, key in (("Por segmento", "by_segment"), ("Por comportamento de compra", "by_behaviour"), ("Por renda", "by_income")):
        L += ["", "## %s" % title, "", "| grupo | compradores | taxa de compra |", "| --- | ---: | ---: |"]
        for k, n, r in res[key]:
            L.append("| %s | %d | %s%s |" % (k, n, pct(r), "  (pouco)" if n < 8 else ""))
    L += ["", "## Por que não compram", "", "| motivo | compradores | nas palavras deles |", "| --- | ---: | --- |"]
    for k, n, quotes, ids in res["why_not"]:
        L.append("| %s | %d | %s |" % (k, n, " · ".join('"%s" (%s)' % (q.replace("|", "/"), i) for q, i in zip(quotes, ids))))
    L += ["", "## Por que compram", "", "| motivo | compradores | nas palavras deles |", "| --- | ---: | --- |"]
    for k, n, quotes, ids in res["why_yes"]:
        L.append("| %s | %d | %s |" % (k, n, " · ".join('"%s" (%s)' % (q.replace("|", "/"), i) for q, i in zip(quotes, ids))))
    if res["flip"]:
        L += ["", "## O que viraria um não", ""]
        for f in res["flip"][:12]:
            L.append("- %s" % f)
    if res["purchases_first_month_per_buyer"] is not None:
        L += ["", "Quem compra diz que compraria **%s vezes** no primeiro mês, em média." % ("%.1f" % res["purchases_first_month_per_buyer"]).replace(".", ",")]
    if res["price_answers"]:
        L += ["", "%d compradores deram as quatro respostas de preço. Rode o van_westendorp.py do founder-pricing na pasta answers." % res["price_answers"]]
    return "\n".join(L) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--dir", default=os.path.join("founder", "panel"))
    sub = ap.add_subparsers(dest="cmd", required=True)
    i = sub.add_parser("init")
    i.add_argument("--customer", required=True)
    i.add_argument("--pitch", required=True)
    i.add_argument("--n", type=int, default=100)
    i.add_argument("--seed", type=int)
    p = sub.add_parser("prompts")
    p.add_argument("--wave", type=int, default=WAVE)
    sub.add_parser("check")
    sv = sub.add_parser("save")
    sv.add_argument("id")
    t = sub.add_parser("tally")
    t.add_argument("--out")
    sub.add_parser("status")
    a = ap.parse_args(argv)
    try:
        if a.cmd == "init":
            cards = init(a.dir, a.customer, a.pitch, a.n, a.seed)
            st, _ = load_state(a.dir)
            print("%d compradores distribuídos (seed %s) em %s. Próximo: panel.py prompts" % (len(cards), st["seed"], a.dir))
        elif a.cmd == "prompts":
            waves = write_briefs(a.dir, a.wave)
            n = sum(len(w) for w in waves)
            if not n:
                print("todo comprador tem resposta válida. Próximo: panel.py tally")
            else:
                print("%d briefings em %d ondas de até %d. Lance uma onda por vez:" % (n, len(waves), a.wave))
                for k, w in enumerate(waves, 1):
                    print("onda %d: %s" % (k, " ".join("%s=%s" % job for job in w)))
        elif a.cmd == "check":
            probs = check(a.dir)
            if not probs:
                print("todas as respostas presentes e válidas")
            for pid, prob in probs:
                print("%s: %s" % (pid, prob))
            return 1 if probs else 0
        elif a.cmd == "save":
            print("salvo %s" % save(a.dir, a.id, sys.stdin.read()))
        elif a.cmd == "tally":
            res = tally(a.dir)
            text = results_md(res)
            out = a.out or _path(a.dir, "results.md")
            with open(out, "w", encoding="utf-8") as fh:
                fh.write(text)
            _write_json(_path(a.dir, "results.json"), res)
            print("%d compram · %d não compram (%.0f%%). Gravado %s" % (res["buys"], res["passes"], res["buy_rate"] * 100, out))
        elif a.cmd == "status":
            st, cards = load_state(a.dir)
            probs = check(a.dir)
            print("%d compradores (seed %s), %d responderam, faltam %d" % (len(cards), st["seed"], len(cards) - len(probs), len(probs)))
    except PanelError as e:
        print("erro: %s" % e, file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
# Adaptado para PT-BR e R$ pela MeuZapi, original MIT de Jakeschincariol/founder-skill
# (licença em ../founder-LICENSE-MIT.txt).
"""Sensibilidade a preço (Van Westendorp) do founder-pricing. Só biblioteca padrão.

Cada comprador do painel responde quatro perguntas: a que preço seria barato
demais para confiar, uma pechincha, começando a ficar caro e caro demais para
comprar. Juntas, as quatro respostas dão a faixa de preço aceitável e o preço
que deixa menos gente insatisfeita. Valores em reais (R$).

    python3 van_westendorp.py founder/panel/answers
    python3 van_westendorp.py precos.csv --out founder/pricing-curve.md
    python3 van_westendorp.py founder/panel/answers --json

Entrada é a pasta answers do painel (um JSON por comprador, escrito pelo
founder-consumer) ou um CSV com as colunas too_cheap, cheap, expensive,
too_expensive (uma linha por pessoa; colunas extras são ignoradas). Aceita
número puro (97 ou 149.90) ou texto em real ("R$ 1.234,56"). Quem não deu os
quatro números, ou deu fora de ordem (barato demais tem que ser o menor, caro
demais o maior), sai da conta e é contado.

Os quatro pontos:

    PMC  ponto de barateza marginal   abaixo dele, gente demais acha barato demais
    PME  ponto de carestia marginal   acima dele, gente demais acha caro demais
    OPP  preço ótimo                  tantos dizem "barato demais" quanto "caro demais"
    IPP  preço de indiferença         tantos dizem "pechincha" quanto "caro"

De PMC a PME é a faixa aceitável. São respostas de compradores simulados: use a
faixa para escolher o que TESTAR e teste com gente de verdade.
"""

import argparse
import csv
import glob
import json
import os
import sys

KEYS = ("too_cheap", "cheap", "expensive", "too_expensive")


class PricingError(Exception):
    pass


def _f(v):
    """Número em R$. Aceita 97, 149.9, "R$ 149,90" e "R$ 1.234,56" (vírgula = decimal)."""
    if isinstance(v, bool):
        return None
    if isinstance(v, (int, float)):
        x = float(v)
    else:
        t = str(v).replace("R$", "").replace("$", "").replace(" ", "").strip()
        if "," in t:
            t = t.replace(".", "").replace(",", ".")
        try:
            x = float(t)
        except (TypeError, ValueError):
            return None
    return x if x > 0 else None


def brl(v):
    """R$ no formato brasileiro: 1234.5 -> 'R$ 1.234,50'."""
    return "R$ " + "{:,.2f}".format(v).replace(",", "_").replace(".", ",").replace("_", ".")


def read(path):
    """Devolve (linhas, descartadas); linha = (too_cheap, cheap, expensive, too_expensive)."""
    raw = []
    if os.path.isdir(path):
        for fp in sorted(glob.glob(os.path.join(path, "*.json"))):
            try:
                with open(fp, encoding="utf-8") as fh:
                    a = json.load(fh)
            except (json.JSONDecodeError, UnicodeDecodeError):
                raw.append(None)
                continue
            raw.append(tuple(_f(a.get("price_" + k)) for k in KEYS))
    elif path.endswith(".csv"):
        with open(path, newline="", encoding="utf-8") as fh:
            for r in csv.DictReader(fh):
                raw.append(tuple(_f(r.get(k)) for k in KEYS))
    else:
        raise PricingError("passe a pasta answers do painel ou um .csv")
    rows, dropped = [], 0
    for r in raw:
        if r is None or any(v is None for v in r) or not (r[0] <= r[1] <= r[2] <= r[3]):
            dropped += 1
            continue
        rows.append(r)
    return rows, dropped


def curves(rows, grid):
    n = float(len(rows))
    tc = [sum(1 for r in rows if r[0] >= p) / n for p in grid]          # too cheap at p (falls)
    ch = [sum(1 for r in rows if r[1] >= p) / n for p in grid]          # a bargain at p (falls)
    ex = [sum(1 for r in rows if r[2] <= p) / n for p in grid]          # expensive at p (rises)
    te = [sum(1 for r in rows if r[3] <= p) / n for p in grid]          # too expensive at p (rises)
    return tc, ch, ex, te


def cross(grid, falling, rising):
    """Primeiro preço onde a curva que sobe encontra a que desce (interpolação linear)."""
    for i in range(1, len(grid)):
        d0 = rising[i - 1] - falling[i - 1]
        d1 = rising[i] - falling[i]
        if d0 <= 0 <= d1 and d1 != d0:
            t = -d0 / (d1 - d0)
            return grid[i - 1] + t * (grid[i] - grid[i - 1])
        if d0 == 0:
            return grid[i - 1]
    return None


def analyse(rows, step=None):
    if len(rows) < 5:
        raise PricingError("precisa de pelo menos 5 respostas completas (veio %d)" % len(rows))
    lo = min(r[0] for r in rows)
    hi = max(r[3] for r in rows)
    step = step or max(0.01, round((hi - lo) / 400, 2))
    grid, p = [], lo
    while p <= hi + 1e-9:
        grid.append(round(p, 4))
        p += step
    tc, ch, ex, te = curves(rows, grid)
    not_cheap = [1 - v for v in ch]
    not_exp = [1 - v for v in ex]
    pts = {
        "PMC": cross(grid, tc, not_cheap),
        "PME": cross(grid, not_exp, te),
        "OPP": cross(grid, tc, te),
        "IPP": cross(grid, ch, ex),
    }
    return {"n": len(rows), "points": pts, "range": [pts["PMC"], pts["PME"]],
            "median": {k: sorted(r[i] for r in rows)[len(rows) // 2] for i, k in enumerate(KEYS)}}


def report(res, dropped, price=None):
    m = lambda v: "n/d" if v is None else brl(v)
    p = res["points"]
    L = ["# Sensibilidade a preço", "",
         "%d respostas completas%s. Compradores simulados: use para escolher o que testar, não como palavra final." % (
             res["n"], (", %d descartadas (incompletas ou fora de ordem)" % dropped) if dropped else ""), "",
         "| ponto | preço | o que significa |", "| --- | ---: | --- |",
         "| PMC | %s | abaixo disso, gente demais acha barato demais para ser bom |" % m(p["PMC"]),
         "| OPP | %s | tantos acham barato demais quanto caro demais: menor resistência |" % m(p["OPP"]),
         "| IPP | %s | tantos acham pechincha quanto acham caro |" % m(p["IPP"]),
         "| PME | %s | acima disso, gente demais acha caro demais para comprar |" % m(p["PME"]), "",
         "**Faixa aceitável: %s a %s.**" % (m(p["PMC"]), m(p["PME"])), ""]
    md = res["median"]
    L.append("Respostas medianas: barato demais %s, pechincha %s, ficando caro %s, caro demais %s." % (
        m(md["too_cheap"]), m(md["cheap"]), m(md["expensive"]), m(md["too_expensive"])))
    if price is not None and p["PMC"] is not None and p["PME"] is not None:
        where = "dentro da" if p["PMC"] <= price <= p["PME"] else ("abaixo da" if price < p["PMC"] else "acima da")
        L += ["", "Seu preço atual, %s, está **%s** faixa aceitável." % (m(price), where)]
    return "\n".join(L) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("source", help="pasta answers do painel ou um CSV")
    ap.add_argument("--price", type=_f, help="seu preço atual em R$ (97 ou 97,00), para posicionar na faixa")
    ap.add_argument("--out", help="grava o relatório aqui (markdown)")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    try:
        rows, dropped = read(a.source)
        res = analyse(rows)
    except (PricingError, FileNotFoundError) as e:
        print("erro: %s" % e, file=sys.stderr)
        return 2
    if a.json:
        print(json.dumps(dict(res, dropped=dropped), indent=1))
        return 0
    text = report(res, dropped, a.price)
    if a.out:
        with open(a.out, "w", encoding="utf-8") as fh:
            fh.write(text)
        print("gravado %s" % a.out)
    else:
        sys.stdout.write(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())

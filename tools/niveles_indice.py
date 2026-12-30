"""Reproduce la tabla de niveles de docs/diseno/indice-riesgo-manana.md.

Los cortes salen de la lluvia pronosticada de 2000-2019 (percentiles 70 y 90), sin usar etiquetas.

    venv/Scripts/python.exe tools/niveles_indice.py
"""
from pathlib import Path

import numpy as np
import pandas as pd

RAIZ = Path(__file__).resolve().parents[1]
CLAVE = ["date", "station_name"]
NOMBRE = {"mendoza_aero": "MENDOZA AERO, AR", "san_martin": "SAN MARTIN, AR", "san_rafael": "SAN RAFAEL, AR", "malargue": "MALARGUE, AR"}


def leer(nombre):
    return pd.read_csv(RAIZ / "data" / nombre, parse_dates=[0], low_memory=False)


def percentil(x, w, q):
    o = np.argsort(x, kind="stable")
    return x[o][np.searchsorted(np.cumsum(w[o]) / w.sum(), q)]


a = leer("processed/gefs_dia_anterior.csv.gz")
a["mm"] = a["lluvia_36"] + a["lluvia_42"]
cortes = [round(percentil(a["mm"].to_numpy(), a["peso"].to_numpy(), q), 2) for q in (0.7, 0.9)]
print("Cortes (mm de 9 a 21 h):", [float(c) for c in cortes])

et = pd.read_csv(RAIZ / "data/processed/dataset_final_corregido.csv.gz", parse_dates=["date"], low_memory=False)
a = a.merge(et.loc[et["etiqueta_dudosa"] == 0, CLAVE + ["granizo"]], on=CLAVE)

b = leer("processed/gefs_operativo_2025_2026.csv.gz")
b["mm"], b["peso"] = b["lluvia_36"] + b["lluvia_42"], 1.0
ev = leer("raw/eventos_granizo_2025_2026.csv").rename(columns={"fecha": "date"})
ev["station_name"] = ev["estacion"].map(NOMBRE)
b = b[b["station_name"].isin(NOMBRE.values())].merge(ev[CLAVE + ["dudoso"]], on=CLAVE, how="left")
b = b[b["dudoso"] != 1].assign(granizo=lambda d: (d["dudoso"] == 0).astype(int))

for periodo, d in [("2000-2019", a), ("2025-2026", b)]:
    nivel = pd.Categorical.from_codes(np.digitize(d["mm"].round(2), cortes, right=True), ["bajo", "medio", "alto"])
    t = d.assign(gp=d["granizo"] * d["peso"]).groupby(nivel, observed=False).agg(peso=("peso", "sum"), granizos=("granizo", "sum"), gp=("gp", "sum"))
    print(f"\n{periodo}\n", pd.DataFrame({"% de días": 100 * t["peso"] / t["peso"].sum(), "granizos": t["granizos"], "% con granizo reportado": 100 * t["gp"] / t["peso"]}).round(1))

"""Aplica data/raw/correcciones_etiquetas.csv y genera dataset_final_corregido.csv.gz.

No modifica dataset_final_enriquecido.csv. Los casos "decidir" quedan con
etiqueta_dudosa=1: hay que excluirlos al entrenar y al evaluar.

    venv/Scripts/python.exe tools/corregir_etiquetas.py
"""
from pathlib import Path

import pandas as pd

RAIZ = Path(__file__).resolve().parents[1]
ORIGEN = RAIZ / "data/processed/dataset_final_enriquecido.csv"
CORRECCIONES = RAIZ / "data/raw/correcciones_etiquetas.csv"
SALIDA = RAIZ / "data/processed/dataset_final_corregido.csv.gz"

# Otra fecha posible de los casos sin resolver: tampoco se puede asegurar que no hubo granizo
FECHAS_ALTERNATIVAS = [("SAN RAFAEL, AR", "2007-01-26"), ("SAN RAFAEL, AR", "2017-03-27"), ("SAN RAFAEL, AR", "2019-01-02")]


def main():
    df = pd.read_csv(ORIGEN, low_memory=False)
    cor = pd.read_csv(CORRECCIONES, dtype=str, keep_default_na=False)
    fila = {k: i for i, k in enumerate(zip(df["station_name"], df["date"]))}
    original, nuevo = df["granizo"].to_numpy(), df["granizo"].to_numpy().copy()
    dudosa = pd.Series(0, index=df.index)

    firmes, decidir = cor[cor["accion"] != "decidir"], cor[cor["accion"] == "decidir"]
    # Primero se quita y después se agrega, para que el orden de la planilla no importe
    for r in firmes[firmes["fecha_cargada"] != ""].itertuples():
        i = fila[r.estacion_cargada, r.fecha_cargada]
        assert original[i] == 1, f"No estaba cargado: {r}"
        nuevo[i] = 0
    for r in firmes[firmes["fecha_corregida"] != ""].itertuples():
        i = fila[r.estacion_corregida, r.fecha_corregida]
        assert original[i] == 0, f"Ya estaba cargado: {r}"
        nuevo[i] = 1
    for r in decidir.itertuples():
        if r.estacion_cargada:
            dudosa[fila[r.estacion_cargada, r.fecha_cargada]] = 1
        else:  # evento confirmado sin estación: todas las de ese día
            dudosa[df["date"] == r.fecha_corregida] = 1
    for clave in FECHAS_ALTERNATIVAS:
        dudosa[fila[clave]] = 1

    df["granizo"] = nuevo
    df.insert(df.columns.get_loc("granizo") + 1, "etiqueta_dudosa", dudosa)
    df.to_csv(SALIDA, index=False, compression={"method": "gzip", "mtime": 0})
    firme = df[df["etiqueta_dudosa"] == 0]
    print(f"Positivos: {original.sum()} originales, {nuevo.sum()} corregidos, {firme['granizo'].sum()} sin contar dudosos")
    print(f"Fechas con granizo (sin dudosos): {firme.loc[firme['granizo'] == 1, 'date'].nunique()} | filas dudosas: {dudosa.sum()}")


if __name__ == "__main__":
    main()

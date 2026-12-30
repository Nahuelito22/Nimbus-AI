"""Genera el contorno de Mendoza y las ciudades que se dibujan sobre la imagen satelital.

Usa la misma proyección y el mismo recorte que src/services/goes_service.py: si cambia
el recorte, hay que volver a correrlo.

Salidas: frontend/src/components/dashboard/satelliteOverlay.js (web)
         src/services/contorno_mendoza.json (reporte PDF)
Uso (desde la raíz del repo): venv/Scripts/python.exe tools/build_contorno_satelite.py
"""
import json
from pathlib import Path

from pyproj import Proj
from shapely.geometry import shape
from shapely.ops import transform, unary_union

RAIZ = Path(__file__).resolve().parent.parent
GEOJSON = RAIZ / "data/raw/departamentos-mendoza.json"
SALIDA = RAIZ / "frontend/src/components/dashboard/satelliteOverlay.js"
SALIDA_PDF = RAIZ / "src/services/contorno_mendoza.json"
ANCHO = 1000
CIUDADES = {
    "Mendoza": (-32.89, -68.84),
    "San Martín": (-33.08, -68.47),
    "Tunuyán": (-33.58, -69.02),
    "San Rafael": (-34.62, -68.33),
    "General Alvear": (-34.98, -67.70),
    "Malargüe": (-35.47, -69.58),
}

geos = Proj(proj="geos", h=35786023.0, lon_0=-75.0)  # GOES-19
X1, Y1 = geos(-70.5, -37.5)
X2, Y2 = geos(-66.5, -32.0)
ESCALA = ANCHO / (X2 - X1)
ALTO = round((Y2 - Y1) * ESCALA)


def a_imagen(lon, lat, z=None):
    x, y = geos(lon, lat)
    return (x - X1) * ESCALA, (Y2 - y) * ESCALA


def main():
    departamentos = json.loads(GEOJSON.read_text(encoding="utf-8"))["features"]
    # El buffer cierra las rendijas entre departamentos vecinos
    provincia = unary_union([shape(f["geometry"]).buffer(0.003) for f in departamentos])
    if provincia.geom_type == "MultiPolygon":
        provincia = max(provincia.geoms, key=lambda g: g.area)
    borde = transform(a_imagen, provincia.exterior).simplify(1.5)
    trazo = "M" + "L".join(f"{x:.0f} {y:.0f}" for x, y in borde.coords[:-1]) + "Z"
    ciudades = [{"name": n, "x": round(a_imagen(lon, lat)[0]), "y": round(a_imagen(lon, lat)[1])}
                for n, (lat, lon) in CIUDADES.items()]
    SALIDA.write_text(
        "// Generado por tools/build_contorno_satelite.py: no editar a mano\n"
        f"export const WIDTH = {ANCHO};\nexport const HEIGHT = {ALTO};\n"
        f"export const CITIES = {json.dumps(ciudades, ensure_ascii=False)};\n"
        f"export const PROVINCE = '{trazo}';\n", encoding="utf-8")
    puntos = [[round(x), round(y)] for x, y in borde.coords[:-1]]
    SALIDA_PDF.write_text(json.dumps({"ancho": ANCHO, "alto": ALTO, "ciudades": ciudades, "provincia": puntos},
                                     ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{ANCHO}x{ALTO}, {len(borde.coords)} puntos, {SALIDA.stat().st_size / 1000:.1f} kB")


if __name__ == "__main__":
    main()

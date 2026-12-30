"""Reporte PDF de la vista de Meteorología: variables de tormenta e imagen satelital de un punto."""
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fpdf import FPDF

MENDOZA = timezone(timedelta(hours=-3))
DIAS = ("lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo")
HORAS_EN_TABLA = 24
AZUL, GRIS, FONDO, BORDE = (0, 98, 118), (75, 85, 99), (243, 244, 246), (209, 213, 219)
# Contorno de la provincia, generado por tools/build_contorno_satelite.py
CONTORNO = json.loads((Path(__file__).parent / "contorno_mendoza.json").read_text(encoding="utf-8"))

# (clave, título, unidad, decimales)
COLUMNAS = (
    ("temperatura", "Temp.", "°C", 0), ("humedad", "Humedad", "%", 0), ("viento", "Viento", "m/s", 1),
    ("lluvia", "Lluvia", "mm", 1), ("cape", "CAPE", "J/kg", 0), ("inhibicion", "CIN", "J/kg", 0),
    ("lifted_index", "Lifted I.", "K", 1), ("cortante", "Cortante", "m/s", 1), ("isoterma_0", "Isot. 0 °C", "m", 0),
)


def numero(valor, decimales=0):
    if valor is None:
        return "-"
    texto = f"{valor:,.{decimales}f}".replace(",", " ").replace(".", ",").replace(" ", ".")
    return texto[1:] if texto.startswith("-") and not texto.strip("-0,.") else texto


def nombre_del_dia(fecha):
    d = datetime.fromisoformat(fecha)
    return f"{DIAS[d.weekday()]} {d.day}/{d.month}"


def resumen_por_dia(horas):
    """Una fila por día con los extremos de las horas pronosticadas."""
    dias = {}
    for h in horas:
        dias.setdefault(h["hora"][:10], []).append(h)

    def extremo(funcion, filas, clave):
        valores = [f[clave] for f in filas if f[clave] is not None]
        return funcion(valores) if valores else None

    return [{
        "dia": nombre_del_dia(fecha),
        "desde": filas[0]["hora"][11:13], "hasta": filas[-1]["hora"][11:13],
        "minima": extremo(min, filas, "temperatura"), "maxima": extremo(max, filas, "temperatura"),
        "lluvia": extremo(sum, filas, "lluvia"), "cape": extremo(max, filas, "cape"),
        "cortante": extremo(max, filas, "cortante"), "isoterma": extremo(min, filas, "isoterma_0"),
    } for fecha, filas in dias.items()]


class Reporte(FPDF):
    def __init__(self):
        super().__init__()
        self.set_margins(15, 14, 15)
        self.set_auto_page_break(True, margin=18)
        self.set_draw_color(*BORDE)

    def footer(self):
        self.set_y(-14)
        self.set_font("Helvetica", "", 8)
        self.set_text_color(*GRIS)
        self.cell(0, 5, f"Prototipo de investigación: no es una alerta. Para alertas oficiales, Servicio Meteorológico Nacional.   Página {self.page_no()}", align="C")

    def titulo(self, texto):
        self.set_font("Helvetica", "B", 13)
        self.set_text_color(*AZUL)
        self.cell(0, 8, texto, new_x="LMARGIN", new_y="NEXT")

    def parrafo(self, texto, ancho=0):
        self.set_font("Helvetica", "", 9)
        self.set_text_color(*GRIS)
        self.multi_cell(ancho, 4.6, texto, align="L", new_x="LEFT", new_y="NEXT")

    def tabla(self, encabezados, filas, anchos, alto):
        def linea(valores, negrita, fondo):
            self.set_font("Helvetica", "B" if negrita else "", 8.5)
            self.set_text_color(17, 24, 39)
            self.set_fill_color(*FONDO)
            for i, (valor, ancho) in enumerate(zip(valores, anchos)):
                self.cell(ancho, alto, valor, align="R" if i else "L", fill=fondo)
            self.ln(alto)
        for i, encabezado in enumerate(encabezados):
            linea(encabezado, i == 0, True)
        for i, fila in enumerate(filas):
            linea(fila, False, i % 2 == 1)


def _dibujar_imagen(pdf, ruta, x, y, ancho):
    """Imagen satelital con el contorno de la provincia y las ciudades. Devuelve el alto."""
    escala = ancho / CONTORNO["ancho"]
    alto = CONTORNO["alto"] * escala
    pdf.image(str(ruta), x=x, y=y, w=ancho, h=alto)
    with pdf.rect_clip(x, y, ancho, alto):
        pdf.set_draw_color(17, 24, 39)
        pdf.set_line_width(0.3)
        pdf.polygon([(x + px * escala, y + py * escala) for px, py in CONTORNO["provincia"]], style="D")
        pdf.set_fill_color(17, 24, 39)
        pdf.set_text_color(17, 24, 39)
        pdf.set_font("Helvetica", "B", 7.5)
        for ciudad in CONTORNO["ciudades"]:
            cx, cy = x + ciudad["x"] * escala, y + ciudad["y"] * escala
            pdf.ellipse(cx - 0.7, cy - 0.7, 1.4, 1.4, style="F")
            pdf.text(cx + 1.8, cy + 1, ciudad["name"])
    pdf.set_draw_color(*BORDE)
    pdf.set_line_width(0.2)
    return alto


def generate_report_pdf(lat, lon, horas, image_path=None, image_time=None, ahora=None):
    ahora = (ahora or datetime.now(timezone.utc)).astimezone(MENDOZA)
    pdf = Reporte()
    pdf.set_title("Nimbus - Reporte meteorológico")
    pdf.add_page()

    pdf.set_font("Helvetica", "B", 19)
    pdf.set_text_color(*AZUL)
    pdf.cell(0, 9, "Nimbus - Reporte meteorológico", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "", 10.5)
    pdf.set_text_color(17, 24, 39)
    pdf.cell(0, 6, f"Punto: latitud {numero(lat, 2)}, longitud {numero(lon, 2)}", new_x="LMARGIN", new_y="NEXT")
    pdf.cell(0, 6, f"Generado el {ahora:%d/%m/%Y a las %H:%M}, hora de Mendoza", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(4)

    pdf.titulo(f"Resumen de las próximas {len(horas)} horas")
    pdf.tabla(
        [("Día", "Horas", "Mínima", "Máxima", "Lluvia", "CAPE máx.", "Cortante máx.", "Isot. 0 °C mín."),
         ("", "", "°C", "°C", "mm", "J/kg", "m/s", "m")],
        [(d["dia"], f"{d['desde']} a {d['hasta']}", numero(d["minima"]), numero(d["maxima"]), numero(d["lluvia"], 1),
          numero(d["cape"]), numero(d["cortante"], 1), numero(d["isoterma"])) for d in resumen_por_dia(horas)],
        (32, 18, 17, 17, 17, 23, 27, 29), 6)
    pdf.ln(5)

    pdf.titulo("Imagen satelital GOES-19, banda 13 infrarroja")
    if image_path:
        if image_time:
            tomada = datetime.fromisoformat(image_time.replace("Z", "+00:00")).astimezone(MENDOZA)
            pdf.parrafo(f"Tomada el {tomada:%d/%m/%Y a las %H:%M}, hora de Mendoza.")
        pdf.ln(1)
        y = pdf.get_y()
        alto = _dibujar_imagen(pdf, image_path, pdf.l_margin, y, 118)
        pdf.set_xy(pdf.l_margin + 124, y)
        pdf.parrafo("Muestra la temperatura de las nubes o, si está despejado, la del suelo.\n\n"
                    "Lo más oscuro es lo más frío: suelen ser nubes altas. La escala va de -80 °C (negro) a 40 °C (amarillo claro).\n\n"
                    "El círculo verde marca el punto del reporte, si cae dentro de la imagen.", 56)
        pdf.set_xy(pdf.l_margin, y + alto + 4)
    else:
        pdf.parrafo("La imagen no estaba disponible al generar el reporte.")

    pdf.add_page()
    en_tabla = horas[:HORAS_EN_TABLA]
    pdf.titulo(f"Pronóstico por hora, próximas {len(en_tabla)} horas")
    filas = [(f"{nombre_del_dia(h['hora'][:10]).split()[0][:3]} {h['hora'][11:13]} h",
              *(numero(h[clave], dec) for clave, _, _, dec in COLUMNAS)) for h in en_tabla]
    pdf.tabla([("Hora", *(c[1] for c in COLUMNAS)), ("", *(c[2] for c in COLUMNAS))], filas, (18, *([18] * 9)), 6.2)
    pdf.ln(5)
    pdf.titulo("Cómo leerlo")
    pdf.parrafo(
        "CAPE: energía disponible para que el aire suba.   CIN: energía que lo frena.\n"
        "Lifted Index: inestabilidad; los valores negativos indican aire inestable.\n"
        "Cortante: cambio del viento entre 10 m y 500 hPa.   Isoterma de 0 °C: altura a la que se congela el agua.\n\n"
        "Pronóstico de Open-Meteo (CC BY 4.0). Imagen: NOAA. Estas variables ayudan a entender el ambiente: en la evaluación "
        "de Nimbus no mejoraron de forma demostrable a la lluvia pronosticada para anticipar granizo.")
    return bytes(pdf.output())

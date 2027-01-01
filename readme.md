---
title: Nimbus AI - Granizo en Mendoza
emoji: ⛈️
colorFrom: indigo
colorTo: blue
sdk: docker
app_port: 7860
---
# Nimbus AI 🌩️

![Estado](https://img.shields.io/badge/estado-Prototipo%20de%20investigaci%C3%B3n-orange)
![Índice](https://img.shields.io/badge/%C3%ADndice-experimental-blue)
![Licencia](https://img.shields.io/badge/licencia-MIT-green)

**Nimbus AI** es un prototipo de investigación sobre granizo en Mendoza, Argentina. Estudia si se puede anticipar con datos abiertos y publica un **índice experimental de riesgo para el día siguiente**. No es una probabilidad ni un sistema de alerta: para eso están el Servicio Meteorológico Nacional y Defensa Civil.

---

## 📜 Tabla de Contenidos

1.  [El Problema](#-el-problema)
2.  [La Solución](#-la-solución)
3.  [Demostraciones Visuales](#-demostraciones-visuales)
4.  [Aplicación Web](#-aplicación-web)
5.  [Modelo de IA y API](#-modelo-de-ia-y-api)
6.  [Dataset](#-dataset)
7.  [Documentación Detallada](#-documentación-detallada)
8.  [Stack Tecnológico](#️-stack-tecnológico)
9.  [Guía de Inicio Rápido](#-guía-de-inicio-rápido-getting-started)
10. [Contribuciones](#-contribuciones)
11. [Agradecimientos](#-agradecimientos)
12. [Licencia](#-licencia)

---

## 🎯 El Problema

El granizo representa una amenaza significativa en regiones agrícolas como Mendoza, causando anualmente pérdidas millonarias en cultivos, así como daños a propiedades y vehículos. Los sistemas de alerta tradicionales a menudo carecen de la especificidad y anticipación necesarias para una prevención eficaz.

## ✨ La Solución

*   **Índice para mañana:** nivel bajo, medio o alto en cuatro zonas, según la lluvia que pronostica GEFS (NOAA) de 9 a 21 h. De noviembre a marzo.
*   **Registro previo:** cada índice se guarda antes de saber qué pasó, para medirlo al final de la temporada.
*   **Dataset propio:** granizo documentado por fecha y estación, 2000–2024, revisado contra las notas originales.
*   **Plataforma web:** paneles para usuario general, meteorología, Defensa Civil y ciencia de datos.

---

## 🖼️ Demostraciones Visuales

*Arquitectura del sistema.*

![Arquitectura del sistema](./imagenes_github/diagrama_estructura.png)

*Login.*

![Login Nimbus](./imagenes_github/app_funcional.png)

---

## 🔗 Aplicación Web

*   **Acceso a la plataforma:** [https://nimbusai.com.ar](https://nimbusai.com.ar)

---

## 🤖 Modelo de IA y API

### Qué tan bien funciona

ROC-AUC de noviembre a marzo (0,5 es el azar; 1, perfecto):

| Datos | Período | Granizos | Lluvia sola | Lluvia + tormenta | ¿Mejora demostrada? |
| :---- | :------ | :------: | :---------: | :---------------: | :------------------ |
| Clima del mismo día (ERA5) | 2025–2026 | 45 | 0,742 | 0,836 | Sí: +0,094 [+0,033, +0,153] |
| Pronóstico del día anterior (GEFS) | 2012–2019 | 29 | 0,825 | 0,843 | No: +0,018 [−0,022, +0,061] |
| Pronóstico del día anterior (GEFS) | 2025–2026 | 45 | 0,825 | 0,843 | No: +0,018 [−0,028, +0,064] |

Hay señal con un día de anticipación, pero las variables de tormenta no superan de forma demostrable a la lluvia pronosticada. Por eso el índice usa solo la lluvia:

| Nivel | Lluvia pronosticada | Días 2025–2026 | Granizos | Días con granizo reportado |
| :---- | :------------------ | :------------: | :------: | :------------------------: |
| Bajo | hasta 0,1 mm | 71 % | 8 de 45 | 1,2 % |
| Medio | hasta 1 mm | 16 % | 14 de 45 | 9,1 % |
| Alto | más de 1 mm | 12 % | 23 de 45 | 20,0 % |

### Limitaciones conocidas

*   **No sirve para alertar:** cuatro de cada cinco días de nivel alto no tienen granizo reportado, y hay granizo en días de nivel bajo.
*   **Etiquetas incompletas:** provienen de noticias y registros públicos. Un día sin reporte no implica un día sin granizo.
*   **Pocos casos:** en Malargüe hubo solo 4 granizos en la evaluación.
*   **Sin prueba independiente todavía:** los eventos de 2025–2026 ya se habían usado con ERA5. El registro diario, que empezó con el índice del 31/12/2026, es para eso.

Diseño y protocolos en [`docs/`](./docs); resultados completos en los notebooks 12 a 16.

### API del índice

`GET https://nahuelito22-nimbus-backend.hf.space/api/indice-riesgo` (pública). Si el servidor estaba inactivo, la primera respuesta puede tardar un par de minutos.

### El modelo anterior: V3

Red multimodal (datos de superficie e imágenes GOES). Resultados sobre su conjunto de prueba (94 filas, 10 con granizo):

| Versión | Umbral | Recall | Precisión |
| :------ | :----: | :----: | :-------: |
| V3.0 | 0,50 | 0,70 | 0,21 |
| V3.1 | 0,50 | 1,00 | 0,14 |
| V3.1 | 0,56 (desplegado) | 0,00 | — |

No son confiables: el conjunto de prueba se usó para ajustar ambos modelos y la división por filas dejó la misma fecha en entrenamiento y prueba. V3.1 ya no se muestra al público; sigue en la vista de meteorólogo como resultado experimental.

### API de V3.1 (histórica)

Sigue disponible en Hugging Face como referencia. No usar para tomar decisiones:

*   **Documentación Interactiva (Swagger):** [https://nahuelito22-nimbus-ai.hf.space/api/docs](https://nahuelito22-nimbus-ai.hf.space/api/docs)
*   **Health Check:** [https://nahuelito22-nimbus-ai.hf.space/api/health](https://nahuelito22-nimbus-ai.hf.space/api/health)

### Ejemplos de Uso

La API recibe las 21 variables diarias que usa el modelo; la imagen GOES-19 la descarga ella misma. En la plataforma, el backend arma este payload desde Open-Meteo a partir de `lat`/`lon` (`GET /api/main-prediction?lat=..&lon=..`).

```bash
curl -X POST "https://nahuelito22-nimbus-ai.hf.space/api/predict"      -H "Content-Type: application/json"      -d '{
           "PRCP": 2.1, "SNWD": 0, "TAVG": 24.5, "TMAX": 32.0, "TMIN": 17.0,
           "latitude": -32.89, "longitude": -68.84,
           "om_weather_code": 63, "om_rain_sum": 2.1, "om_snowfall_sum": 0,
           "om_precipitation_hours": 3, "om_wind_gusts_10m_max": 45.0,
           "om_wind_direction_10m_dominant": 180, "om_shortwave_radiation_sum": 22.0,
           "om_et0_fao_evapotranspiration": 5.5, "om_dew_point_2m_mean": 12.0,
           "om_relative_humidity_2m_mean": 55, "om_pressure_msl_mean": 1010.0,
           "mes": 1, "dia_del_año": 15, "rango_temp_diario": 15.0
         }'
```

### Ejemplo de Respuesta de la API

```json
{
  "probabilidad_granizo": 0.43,
  "umbral_aplicado": 0.56,
  "alerta_sugerida": "No",
  "timestamp_prediccion_utc": "2026-01-15T18:00:00+00:00",
  "fuente_imagen_utilizada": "ABI-L2-CMIPF/2026/015/17/OR_ABI-L2-CMIPF-M6C13_G19_..."
}
```

---

## 💾 Dataset

La construcción del dataset fue un proceso iterativo y de enriquecimiento progresivo:

1.  **Línea Base (NOAA):** Se partió de un dataset con registros climáticos de Mendoza desde 1970 hasta 2024, provisto por la NOAA.
2.  **Enriquecimiento de Features (Open-Meteo):** Para mejorar la granularidad, se añadieron más variables climáticas utilizando la API de Open-Meteo, acotando el período de 2000 a 2024.
3.  **Etiquetado de Eventos (Web Scraping):** El desafío principal fue obtener etiquetas precisas de eventos de granizo. Se realizó web scraping sobre el portal `TuTiempo.net` y se complementó con una exhaustiva verificación manual de noticias y registros históricos entre 2000 y 2024. El resultado fue el archivo `dataset_final_enriquecido.csv`. En diciembre de 2026 se corrigieron 21 etiquetas contra las notas originales: para modelar, usar `dataset_final_corregido.csv.gz`.
4.  **Incorporación de Imágenes Satelitales (GOES-16):** Para el modelo multimodal (v3.0), se recolectaron imágenes del satélite GOES-16 para cada fecha etiquetada como "evento" y "no evento" a partir de 2017 (año de despliegue del satélite).

Este dataset multimodal (101 fechas, 466 filas estación-día) se usó para entrenar V3.0 y V3.1 (V3.1 optimizado con Keras Tuner). Ver *Limitaciones conocidas*.

---

## 📚 Documentación Detallada

Para una exploración más profunda de la arquitectura, el análisis exploratorio de datos (EDA), el entrenamiento del modelo y las decisiones de diseño, puedes consultar la documentación completa en Deepwiki:

*   **Wiki del Proyecto:** [https://deepwiki.com/Nahuelito22/Nimbus-AI](https://deepwiki.com/Nahuelito22/Nimbus-AI)

---

## 🛠️ Stack Tecnológico

*   **Backend:** Python, Flask, SQLAlchemy, JWT (API del modelo: FastAPI)
*   **Frontend:** React.js, Vite, Tailwind CSS
*   **Data Science:** TensorFlow/Keras, Pandas, Scikit-learn, Xarray
*   **Base de Datos:** PostgreSQL
*   **Despliegue:** Vercel (Frontend), Hugging Face Spaces con Docker (Backend y API del modelo)

---

## 🏁 Guía de Inicio Rápido (Getting Started)

Sigue estos pasos para levantar el proyecto en un entorno local.

### Prerrequisitos

*   Python 3.9+ y `pip`
*   Node.js 18+ y `npm`
*   Git

### 1. Configuración del Backend

```bash
# Clona, crea entorno virtual e instala dependencias
git clone https://github.com/Nahuelito22/Nimbus-AI.git
cd Nimbus-AI
python -m venv venv
source venv/bin/activate  # En Windows: venv\\Scripts\\activate
pip install -r requirements.txt

# Configura y corre el servidor
cp .env.example .env # Ajusta tus variables en .env
python run.py
```

### 2. Configuración del Frontend

```bash
# En otra terminal, navega al frontend, instala y corre
cd frontend
npm install
npm run dev
```

---

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Si deseas mejorar el proyecto, por favor, abre un *issue* para discutir los cambios o envía un *pull request*.

---

## 🙏 Agradecimientos

*   A la **NOAA** por proveer los datos climáticos históricos.
*   A **Open-Meteo** por su increíble API de datos meteorológicos.
*   A la comunidad de código abierto por las herramientas que hicieron posible este proyecto.

---

## 📄 Licencia

Este proyecto está bajo la Licencia MIT.

---

## 👤 Autor y Contacto

*   **Nahuel Ghilardi:** Data Science, Backend & Frontend Development

Para reportar un problema o hacer una pregunta, por favor, abre un [issue en GitHub](https://github.com/Nahuelito22/Nimbus-AI/issues).

1er Commit - 2027
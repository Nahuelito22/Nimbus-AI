# Nimbus

Prototipo de investigación abierto (MIT) que estima la probabilidad de granizo en Mendoza, Argentina, cruzando datos meteorológicos de superficie con imágenes infrarrojas GOES. Autor único: Nahuel Ghilardi. Idioma del proyecto: español (código, commits, UI y docs).

## Arquitectura

| Pieza | Dónde vive | Despliegue |
| --- | --- | --- |
| Frontend (React 18, Vite, Tailwind 3, Leaflet, Recharts) | `frontend/` | Vercel (`nimbusai.com.ar`; también `nimbus-ai-mdz.vercel.app`) |
| Backend (**Flask**, JWT, SQLAlchemy, Alembic) | `src/` (`src/app.py` concentra las rutas) | Space de HF `Nahuelito22/Nimbus-Backend`, desde la rama `deploy-backend` (remote `space`) |
| API del modelo (FastAPI + Keras V3.1) | **No está en este repo**: solo en el Space `Nahuelito22/Nimbus-AI` (`src/api/main.py`) | `nahuelito22-nimbus-ai.hf.space/api/predict` |
| Investigación | `notebooks/01`–`11` (escritos para Colab, rutas de Google Drive); `12` a `16` corren local (modelo de referencia con separación temporal, variables de tormenta, prueba final 2025–2026 y pronóstico del día anterior en 2012–2019 y 2025–2026) | — |

El backend arma el payload desde Open-Meteo (`src/services/orchestration.py`) y llama a la API del modelo. Esa API descarga sola la imagen GOES-19.

## Datos

- `data/processed/dataset_final_enriquecido.csv`: 37.399 días-estación, 5 estaciones NOAA, 2000–2024; 95 filas con granizo (86 fechas). Las etiquetas salen de noticias y TuTiempo, así que un día sin reporte **no** es un día sin granizo.
- `data/processed/dataset_final_corregido.csv.gz`: **usar este para modelar**. Corrige 21 etiquetas mal cargadas del anterior (detalle y fuentes en `data/raw/correcciones_etiquetas.csv`, se genera con `tools/corregir_etiquetas.py`). Excluir siempre las filas con `etiqueta_dudosa == 1`. V3 usa las etiquetas originales; la landing, las corregidas y sin las dudosas.
- `data/processed/era5_tormenta_diario.csv.gz`: CAPE, cortante, isoterma 0 °C, etc. por día y estación, 2000–06/2026. Se genera con `tools/descargar_era5.py` (entorno aparte, `requirements-era5.txt`).
- `data/raw/eventos_granizo_2025_2026.csv`: 58 positivos con fuente, más los dudosos. Búsqueda más exhaustiva que la de 2000–2024, así que las precisiones no son comparables.
- `data/processed/gefs_dia_anterior.csv.gz`: pronósticos GEFS del día anterior para 636 fechas de noviembre a marzo, 2000–2019. Es una muestra de casos y controles: usar siempre la columna `peso`. Se genera con `tools/descargar_gefs.py`. La vara a superar es la lluvia pronosticada sola (ROC-AUC 0,825).
- `data/processed/gefs_operativo_2025_2026.csv.gz`: lo mismo con el GEFS operativo, todos los días de noviembre a marzo de 2025–2026 (`tools/descargar_gefs_operativo.py`). La lluvia pronosticada sola vuelve a dar 0,825 y las variables de tormenta no la superan de forma demostrable.
- Las pruebas 2021–2024 (notebook 12) y 2025–06/2026 (notebooks 14 y 16) ya se usaron: comparar modelos solo en la validación temporal 2012–2020.
- La lluvia de Open-Meteo cambia de fuente en 2017. Para bajar datos nuevos usar las coordenadas de `tools/descargar_lluvia_prueba.py` (Aero lleva longitud −68,70).
- `data/processed/modelo_multimodal/sets_finales/`: train/test en `.npy` y `scaler.pkl` de V3.
- `data/raw/imagenes_satelitales/` (~13 GB) está en `.gitignore`: solo existe en la máquina de Nahuel, no en sesiones en la nube. Hay dos muestras `.nc` en `data/raw/imagenes_satelitales_muestra/`.

## Estado del modelo: no exagerar nunca

V3.0: recall 0,70 y precisión 0,21 (base 10,6 %). V3.1 con el umbral desplegado (0,56): recall 0/10. El test se usó para ajustar ambos modelos, y la división aleatoria por filas mete fuga por fecha. Detalle en el README ("Limitaciones conocidas") y en la sección "Qué sabemos y qué no" de la landing. No escribir "recall 100 %" ni presentar el modelo como sistema de alerta operativo.

Diseño propuesto para reemplazar V3.1 en la web: `docs/diseno/indice-riesgo-manana.md` (índice por zona con la lluvia de GEFS). Ya existe en el backend: `src/services/indice_riesgo.py`, ruta pública `/api/indice-riesgo` y tabla `indice_riesgo` (registro diario: no editar ni completar filas a mano; si cambia la regla, cambiar `VERSION_REGLA`).

## Comandos

```bash
# Backend (venv del proyecto en ./venv)
venv/Scripts/python.exe run.py                      # Flask en :5000
venv/Scripts/python.exe -m pytest                   # tests en src/tests (SQLite en memoria; NIMBUS_TEST_RED=1 suma los que bajan de NOAA)

# Frontend
cd frontend && npm install && npm run dev           # Vite en :5173
cd frontend && npx vite build
cd frontend && npm run lint

# Assets de la landing (estadísticas, mapa, imágenes GOES) desde data/
venv/Scripts/python.exe tools/build_landing_assets.py

# Archivos de la página /datos (frontend/public/dataset) desde el dataset corregido
venv/Scripts/python.exe tools/build_datos_abiertos.py

# Contorno y ciudades sobre la imagen satelital (rehacer si cambia el recorte de goes_service.py)
venv/Scripts/python.exe tools/build_contorno_satelite.py

# Entorno NASA (Space Apps)
pip install -r requirements-hackathon.txt && python tools/check_earthdata.py
```

El workflow `pruebas.yml` corre pytest, lint y build en cada PR. El frontend no tiene tests unitarios. Vercel publica solo `main`: el plan gratis tiene un límite diario de publicaciones, y las vistas previas de cada rama lo agotaban.

## Forma de trabajo

- Rama de trabajo: `Nahuel_Develop`. Cada cambio va en una rama propia → commit → PR contra `Nahuel_Develop`. Nahuel revisa y mergea; después, un PR de `Nahuel_Develop` a `main` para publicar.
- Pedir autorización antes de commitear o abrir un PR, salvo que Nahuel la dé al empezar la sesión.
- Lo que se instale (skills, MCP, hooks) va a nivel proyecto (`.claude/`, `.mcp.json`); nunca a nivel usuario.
- Nunca commitear secretos. `.env` está ignorado; el token de HF para publicar en el remote `space` va en el administrador de credenciales de Git, nunca en la URL ni en un archivo.
- La landing (`frontend/src/components/landing/`) usa tokens propios en `.landing` (`src/index.css`). Sus datos se generan con `tools/build_landing_assets.py`: no editar `landingData.js` a mano.

## NASA Space Apps 2026 (14–15/11, Mendoza)

Contexto, preguntas y decisiones en `docs/space-apps/contexto.md`. La regla del hackathon es que la solución del desafío se construye **durante el evento**, así que antes solo se preparan herramientas y la base. Todo uso de IA se anota en `docs/space-apps/registro-uso-ia.md`, porque la entrega lo exige.

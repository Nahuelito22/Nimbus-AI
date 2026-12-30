# Protocolo: pronóstico operativo 2025–2026

Escrito el 30/12/2026, **antes** de descargar los pronósticos de este período. Los cambios se anotan al final con fecha y motivo.

## Pregunta

En 2012–2019 no se pudo demostrar que las variables de tormenta sumen sobre la lluvia pronosticada (+0,018 [−0,022, +0,061], 29 positivos). ¿Se ve una mejora en los pronósticos que NOAA emitió para 2025 y 2026, con 45 positivos?

## Qué tan limpia es esta prueba

**No del todo.** Los eventos de 2025–2026 ya se usaron en el notebook 14 con ERA5, y este análisis se decidió después de ver los notebooks 14 y 15. Ningún modelo con pronósticos vio este período y no se ajusta nada, pero el resultado vale como evidencia adicional, no como prueba independiente.

## Datos

- **Pronóstico:** GEFSv12 operativo (`noaa-gefs-pds`), miembro de control, corrida de las 00 UTC del día anterior. Mismas variables, plazos y ventana de lluvia que en el notebook 15.
- **Diferencias con el entrenamiento** (reforecast): temperatura, altura y humedad a 850 hPa y la lluvia convectiva vienen a 0,5° en lugar de 0,25°; la humedad a 2 m se calcula con punto de rocío y presión; y las condiciones iniciales son las operativas. No hay fechas en común para medir el efecto.
- **Días:** todos los de noviembre a marzo entre el 01/01/2025 y el 31/03/2026, en 4 estaciones, con `data/raw/eventos_granizo_2025_2026.csv` y sin dudosos.

## Modelos fijados

Los cuatro del notebook 15, sin cambios: principal, vara (lluvia pronosticada sola), piso (calendario y estación) y techo (ERA5 a las mismas horas). Se entrenan con toda la muestra 2000–2019 y sus pesos.

## Evaluación

- **Principal:** diferencia de ROC-AUC entre el modelo principal y la vara, con intervalo del 95 % por remuestreo de fechas (1.000).
- **Se considera confirmada** si el intervalo completo queda por encima de cero.
- Secundarias: diferencias contra el piso y el techo, AP, y alertas y precisión al detectar el 70 % de los casos.

El resultado se publica salga como salga.

## Notas posteriores

- **30/12/2026, resultado.** No confirmado: +0,018 [−0,028, +0,064] contra la lluvia pronosticada sola. Detalle y límites en `notebooks/16_pronostico_2025_2026.ipynb`.

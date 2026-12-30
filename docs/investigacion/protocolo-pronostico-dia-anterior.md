# Protocolo: pronóstico del día anterior

Escrito el 30/12/2026, **antes** de descargar los pronósticos. Los cambios se anotan al final con fecha y motivo.

## Pregunta

Las variables de tormenta separan mejor que la lluvia cuando salen de ERA5, que usa datos del mismo día (notebooks 13 y 14). ¿Siguen haciéndolo cuando salen de un **pronóstico emitido el día anterior**?

## Datos

- **Pronóstico:** reforecast de GEFSv12 (NOAA), miembro de control, corrida de las 00 UTC del día anterior (21 h de Mendoza de dos días antes). Es la misma versión de modelo que NOAA empezó a operar en 2020.
- **Horas:** 9 h (plazo 36 h) y 18 h (plazo 45 h) locales. Lluvia acumulada de 9 a 21 h.
- **Período:** noviembre a marzo de 2000 a 2019, con las 5 estaciones y las etiquetas corregidas sin dudosas.
- **Casos y controles**, porque bajar todos los días serían más de 100 GB: todas las fechas con granizo y 600 fechas al azar sin granizo (300 de 2000–2011 y 100 de cada período de validación), con semilla 42. Los controles se ponderan por la inversa de su probabilidad de selección, al entrenar y al evaluar.

## Modelos fijados

- **Principal:** Extra Trees (500 árboles, `min_samples_leaf=50`, `max_features=0.5`, semilla 42) con lluvia pronosticada + variables de tormenta pronosticadas + calendario y estación. Se entrena con pronósticos, para que entrenamiento y uso real vean lo mismo.
- **Vara:** regresión logística (C=1) con la lluvia pronosticada sola.
- **Techo:** el mismo Extra Trees con ERA5, en las mismas fechas y horas. Sirve para medir cuánto se pierde por pronosticar.
- **Piso:** el mismo Extra Trees con calendario y estación solos.

## Evaluación

- Validación temporal: ≤2011 → 2012–2014; ≤2014 → 2015–2017; ≤2017 → 2018–2019. No se usan 2021–2024 ni 2025–2026.
- **Principal:** diferencia de ROC-AUC (promedio de los tres períodos) entre el modelo principal y la vara, con intervalo del 95 % por remuestreo de fechas (1.000).
- **Se considera confirmada** si el intervalo completo queda por encima de cero.
- Secundarias: diferencias contra el piso y contra el techo.

Hay unos 30 positivos de validación: los intervalos van a ser anchos. El resultado se publica salga como salga.

## Notas posteriores

- **31/12/2026, resultado.** No confirmado: +0,018 [−0,022, +0,061] contra la lluvia pronosticada sola. Detalle y límites en `notebooks/15_pronostico_dia_anterior.ipynb`.

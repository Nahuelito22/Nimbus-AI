# Diseño: índice de riesgo de granizo para mañana

Propuesta del 30/12/2026. Implementada: sin alertas automáticas; servicio, ruta y registro; tablero; landing y README. El registro empezó con el índice del 31/12/2026.

## Por qué

La web muestra hoy la salida de V3.1, que con su umbral desplegado detectó 0 de 10 granizos en su test. Se usa en tres lugares:

| Dónde | Qué muestra |
| --- | --- |
| `/api/main-prediction` → tablero principal | Un porcentaje y "Alerta sugerida: Sí / No" |
| `/api/meteorologist/predict-with-details` | Lo mismo, con las entradas del modelo |
| `civil_defense_service.py` → panel de Defensa Civil | **"ALERTA ROJA: GRANIZO INMINENTE"** si el porcentaje llega a 85 |

El tercero es el más delicado: usa el lenguaje de una alerta oficial con un modelo que no demostró capacidad.

## Qué se propone

Un índice **bajo, medio o alto** para mañana, por zona, según la lluvia que GEFS pronostica entre las 9 y las 21 h:

| Nivel | Lluvia pronosticada | Días 2025–2026 | Granizos reportados | Días de ese nivel con granizo reportado |
| --- | --- | --- | --- | --- |
| Bajo | hasta 0,1 mm | 71 % | 8 de 45 | 1,2 % |
| Medio | más de 0,1 y hasta 1 mm | 16 % | 14 de 45 | 9,1 % |
| Alto | más de 1 mm | 12 % | 23 de 45 | 20,0 % |

"Días" son días-estación de noviembre a marzo. Se reproduce con `tools/niveles_indice.py`. Los cortes son los percentiles 70 y 90 del pronóstico de 2000–2019 y se fijaron sin mirar granizos. En 2000–2019 el orden es el mismo.

**Por qué solo lluvia y no el modelo completo.** En dos evaluaciones (notebooks 15 y 16) las variables de tormenta no la superaron de forma demostrable. La regla de lluvia se explica en una frase, no necesita un modelo cargado y es fácil de auditar.

**Qué no es:**

- No es una probabilidad. Los porcentajes de la tabla dependen de cuántos granizos llegan a las noticias.
- No es una alerta. Cuatro de cada cinco días en "alto" no tienen granizo reportado.
- "Bajo" no significa "sin riesgo": 8 de los 45 granizos cayeron en días de nivel bajo.

## Cómo se muestra

> **Mañana, zona San Rafael: riesgo ALTO para la época** · Experimental
> En la temporada evaluada, 1 de cada 5 días con este nivel tuvo granizo reportado.
> Pronóstico de NOAA de las 21 h de ayer. Para alertas oficiales, consultá al SMN y a Defensa Civil.

- **Cuatro zonas**, no un punto cualquiera del mapa: solo se evaluó en las cuatro estaciones. Son las zonas del protocolo de eventos (Gran Mendoza y Valle de Uco; Este; San Rafael y Alvear; Malargüe).
- Malargüe lleva una aclaración: tuvo solo 4 granizos en la evaluación.
- **De abril a octubre** dice "fuera de la temporada evaluada", sin nivel.
- Si falta el pronóstico, dice "sin dato". Nunca se muestra un nivel viejo como si fuera el de mañana.

## Cómo funciona

1. Un servicio nuevo, `src/services/indice_riesgo.py`, baja dos mensajes GRIB de GEFS (unos 0,5 MB), lee las cuatro estaciones y calcula el nivel. `rasterio` ya está en `requirements.txt`.
2. El pronóstico queda publicado cerca de la 1:05 h de Mendoza (visto el 29 y el 30/12/2026). El primer pedido del día lo descarga y lo guarda; el resto usa lo guardado.
3. Ruta nueva `GET /api/indice-riesgo`, con zonas, nivel, milímetros, corrida usada, fecha objetivo y versión de la regla.
4. Las lecturas se comparan en un test con valores ya guardados en `data/processed/gefs_operativo_2025_2026.csv.gz`.

## El índice de hoy

Desde el 30/12/2026 la misma ruta devuelve en `hoy` el índice que se había registrado ayer para hoy, o `null` si falta. No se recalcula ni se corrige: así el registro sigue sirviendo para la evaluación. No se publica el historial de días anteriores, porque la búsqueda de granizos se hace sin mirar el índice.

## Registro diario

Cada índice emitido se guarda con fecha y hora **antes** de saber qué pasó. Así, al final de la temporada hay una evaluación realmente independiente, que es lo que hoy falta. El disco del Space de Hugging Face puede borrarse al reiniciar, así que conviene guardarlo en la base de datos, con una tabla nueva y su migración.

Cómo quedó:

- Tabla `indice_riesgo`, una fila por día, zona y versión de la regla. Si cambian los cortes, cambia `VERSION_REGLA`: lo ya emitido no se toca.
- Una tarea del backend lo intenta cada hora, así que no depende de que alguien entre a la web. El Space se duerme a las 48 h sin visitas: `.github/workflows/registro-indice.yml` lo despierta dos veces por día y falla si el índice no quedó guardado. Un día sin registro cuenta como faltante, no como "bajo".
- Solo registra el backend publicado. Una prueba local calcula el índice, pero no lo guarda.
- Los días faltantes no se completan después: dejarían de ser índices emitidos antes.

La evaluación de la temporada está fijada en `docs/investigacion/protocolo-indice-temporada-2026-2027.md`.

## Etapas

1. **Quitar el lenguaje de alerta** del panel de Defensa Civil y del tablero, y marcar V3.1 como experimental. Es un cambio chico y se puede publicar solo.
2. Servicio, ruta, tests y registro diario.
3. Tablero con el índice en lugar del porcentaje de V3.1.
4. Landing y README con los resultados de los notebooks 12 a 16.

V3.1 queda solo en la vista de meteorólogo, con el aviso de resultado experimental.

## Para decidir

1. ¿Se quitan ya las alertas automáticas de Defensa Civil (etapa 1), sin esperar al índice? **Recomendado: sí.**
2. ¿El índice es público o requiere cuenta? **Recomendado: público**, igual que la predicción actual.
3. ¿"Riesgo para la época" se entiende, o conviene otro nombre?

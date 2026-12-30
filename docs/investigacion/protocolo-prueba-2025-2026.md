# Protocolo de la prueba final 2025–2026

Escrito el 29/12/2026, **antes** de reunir los eventos y de evaluar cualquier modelo en ese período. Si algo se cambia después, se anota al final con fecha y motivo.

## Pregunta

¿Las variables de tormenta ordenan los días de granizo mejor que la lluvia sola, en un período que ningún modelo vio?

## Modelos fijados

- **Principal:** Extra Trees (500 árboles, `min_samples_leaf=50`, `max_features=0.5`, semilla 42) con lluvia + variables de tormenta + calendario, igual que en el notebook 13. Fue el de mayor AP en la validación 2012–2020.
- **Vara:** regresión logística con la lluvia sola (C=1), igual que en el notebook 13.
- Ambos se entrenan con 2000–2024, etiquetas corregidas y sin filas dudosas. No se ajusta nada más.

## Datos de prueba

- Del 01/01/2025 al 29/06/2026, último día con ERA5 descargado.
- Cuatro estaciones: Mendoza Aero, San Martín, San Rafael y Malargüe. Se deja afuera Mendoza Observatorio porque repite los eventos de Aero.
- Todos los días del período, tengan o no fila de NOAA.

## Reglas para los eventos

1. Hace falta una nota o informe que afirme que **cayó** granizo. No cuentan pronósticos, alertas ni operativos antigranizo sin caída confirmada.
2. La fecha es la del granizo, no la de publicación. Si la nota no permite fijarla, el caso queda como dudoso.
3. Zona según departamento:
   - Mendoza Aero: Capital, Godoy Cruz, Guaymallén, Las Heras, Maipú, Luján de Cuyo, Lavalle, Tupungato, Tunuyán, San Carlos.
   - San Martín: San Martín, Junín, Rivadavia, Santa Rosa, La Paz.
   - San Rafael: San Rafael, General Alvear.
   - Malargüe: Malargüe y El Sosneado.
4. Una nota puede generar positivos en varias zonas.
5. De madrugada, cuenta el día calendario local en que cayó.
6. Los dudosos se excluyen de la evaluación.
7. **No se mira ERA5 ni Open-Meteo para aceptar, rechazar o fechar un evento.**

## Métricas

- **Principal:** diferencia de ROC-AUC entre el modelo principal y la lluvia sola, de noviembre a marzo, con intervalo del 95 % (1.000 remuestreos por fecha).
- **Se considera confirmada** si el intervalo completo queda por encima de cero.
- Secundarias: la misma diferencia en todo el año, AP, y precisión y alertas al detectar el 70 % de los casos.

El resultado se publica salga como salga.

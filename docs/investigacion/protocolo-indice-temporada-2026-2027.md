# Protocolo: evaluación del índice de riesgo, temporada 2026–2027

Escrito el 30/12/2026, **antes del primer día que se va a evaluar** (31/12/2026). Si algo cambia después, se anota al final con fecha y motivo.

## Pregunta

¿El índice publicado ordena los días de granizo en una temporada que nadie había visto cuando se fijó la regla?

A diferencia de los notebooks 14 a 16, esta es una prueba independiente: cada índice queda registrado antes del día que pronostica.

## Qué se evalúa

- Los índices de la tabla `indice_riesgo` con `version_regla = "lluvia-gefs-1"`, tal como se emitieron.
- Días del 31/12/2026 al 31/03/2027 y cuatro zonas: hasta 91 días y 364 días-zona.
- Solo cuentan los índices con `emitido_en` anterior a las 0 h (hora de Mendoza) del día pronosticado.
- **Los días sin registro se excluyen y se informa cuántos son.** No se completan después. Si falta más del 20 %, el resultado se presenta como incompleto.
- Si la regla cambia en el medio, esta evaluación usa solo la versión original.

## Eventos

- Valen las reglas de `protocolo-prueba-2025-2026.md`: caída confirmada, fecha del granizo, zona según departamento y dudosos afuera.
- Se busca con la misma intensidad en todos los días y zonas, **sin mirar el índice ni la lluvia** para decidir qué buscar, aceptar o fechar.
- Se puede buscar una vez por mes. La lista se cierra el 15/04/2027 y se commitea **antes** de consultar el registro.

## Métricas

- **Principal:** ROC-AUC de los milímetros pronosticados, con intervalo del 95 % (1.000 remuestreos por fecha). **Se considera confirmado si todo el intervalo queda por encima de 0,65.**
- Secundarias, solo descriptivas: porcentaje de días y de granizos por nivel, frecuencia de granizo reportado por nivel junto a la publicada (1,2 %, 9,1 % y 20,0 %) y resultado por zona.
- Con menos de 8 positivos no se saca una conclusión: se publica lo observado y se suma la temporada siguiente con estas mismas reglas.

El resultado se publica salga como salga, también en la landing.

## Qué se puede esperar

Se simularon temporadas de 91 días con los datos de enero a marzo de 2025 y 2026 (35 positivos):

- Habría unos 18 positivos, entre 10 y 27 en el 90 % de los casos.
- La ROC-AUC variaría entre 0,74 y 0,90 solo por azar.
- Si el índice anda igual que en esos años, el intervalo supera 0,65 en 9 de cada 10 simulaciones. Un corte de 0,70 se superaría solo en 2 de cada 3; por eso se eligió 0,65.

## Límites conocidos

- Un día sin nota no es un día sin granizo.
- No prueba que el índice sirva para alertar, ni que las variables de tormenta agreguen algo: solo mide la regla de lluvia.
- No incluye noviembre ni casi todo diciembre.
- Los días sin registro pueden no ser al azar.

## Notas posteriores

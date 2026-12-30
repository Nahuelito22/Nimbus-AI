def get_civil_defense_data():
    """
    Datos automáticos del panel de Defensa Civil: vacíos a propósito.

    Antes se generaban alertas ("ALERTA ROJA: GRANIZO INMINENTE") con la salida de V3.1, que no
    demostró capacidad de detectar granizo. Se mantiene el formato para no romper clientes viejos.
    Ver docs/diseno/indice-riesgo-manana.md.
    """
    return {"risk_zones": [], "alerts": []}

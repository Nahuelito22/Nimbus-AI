from flask import Blueprint, jsonify

from src.services.indice_riesgo import indice_para_manana

indice_riesgo_api = Blueprint('indice_riesgo_api', __name__)


@indice_riesgo_api.route('/api/indice-riesgo', methods=['GET'])
def indice_riesgo():
    """Índice de riesgo para mañana, por zona, y el que se había emitido para hoy. Público."""
    return jsonify(indice_para_manana())

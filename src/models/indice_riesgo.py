from datetime import datetime

from src.database import db


class IndiceRiesgo(db.Model):
    """Índice emitido para una zona y un día. Se guarda antes de saber qué pasó y no se modifica."""
    __tablename__ = 'indice_riesgo'
    __table_args__ = (db.UniqueConstraint('fecha_objetivo', 'zona', 'version_regla', name='uq_indice_riesgo_dia_zona_regla'),)

    id = db.Column(db.Integer, primary_key=True)
    fecha_objetivo = db.Column(db.Date, nullable=False)
    zona = db.Column(db.String(30), nullable=False)
    nivel = db.Column(db.String(10), nullable=False)
    lluvia_mm = db.Column(db.Float, nullable=False)
    corrida = db.Column(db.DateTime, nullable=False)  # UTC
    version_regla = db.Column(db.String(20), nullable=False)
    emitido_en = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)  # UTC

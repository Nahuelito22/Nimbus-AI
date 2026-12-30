import hashlib

from src.database import db
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime  # Agregar esta importación

ROLES_PROFESIONALES = ('defensa_civil', 'meteorologo', 'cientifico_datos')


class User(db.Model):
    __tablename__ = 'user'  # Forzar el nombre de la tabla
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(80), nullable=False, default='user')
    is_verified = db.Column(db.Boolean, default=False)
    is_suspended = db.Column(db.Boolean, default=False, nullable=False)
    role_status = db.Column(db.String(20), nullable=False, default='pending') # Estados: pending, approved, rejected
    verification_code = db.Column(db.String(6), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)  # Agregar esta línea
    
    # Campos para Defensa Civil
    institution = db.Column(db.String(200), nullable=True)
    employee_id = db.Column(db.String(50), nullable=True)
    institutional_email = db.Column(db.String(120), nullable=True)
    
    # Campos para Meteorólogo
    license_number = db.Column(db.String(50), nullable=True)
    workplace = db.Column(db.String(200), nullable=True)
    linkedin_profile = db.Column(db.String(255), nullable=True)
    
    # Campos para Científico de Datos
    organization = db.Column(db.String(200), nullable=True)
    github_profile = db.Column(db.String(255), nullable=True)
    interest_description = db.Column(db.Text, nullable=True)
    
    @property
    def solicitud_pendiente(self):
        return self.role in ROLES_PROFESIONALES and self.role_status != 'approved'

    @property
    def rol_efectivo(self):
        """Rol con el que opera la cuenta: un rol profesional sin aprobar funciona como 'user'."""
        return 'user' if self.solicitud_pendiente else self.role

    @property
    def huella_contrasena(self):
        """Cambia cada vez que cambia la contraseña: invalida sesiones y enlaces anteriores."""
        return hashlib.sha256(self.password_hash.encode()).hexdigest()[:16]

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
    
    def __repr__(self):
        return f'<User {self.email}>'
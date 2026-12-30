import os

# Antes de importar la app: los tests nunca usan la base de datos del .env
os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["REGISTRAR_INDICE"] = "0"

import pytest
from src.app import app as flask_app

@pytest.fixture
def app():
    flask_app.config.update({
        "TESTING": True,
    })
    yield flask_app

@pytest.fixture
def client(app):
    return app.test_client()

@pytest.fixture(autouse=True)
def sin_intentos_previos():
    from src.services.intentos import olvidar_intentos
    olvidar_intentos()

@pytest.fixture
def crear_cuenta(app):
    """Crea cuentas verificadas en la base en memoria y las borra al terminar."""
    from src.database import db
    from src.models.user import User
    creadas = []

    def crear(role, email=None, password="secreta123", role_status="approved"):
        email = email or f"{role}@example.com"
        user = User(name="Prueba", email=email, role=role, role_status=role_status, is_verified=True)
        user.set_password(password)
        db.session.add(user)
        db.session.commit()
        creadas.append(email)
        return user

    with app.app_context():
        db.create_all()
        yield crear
        User.query.filter(User.email.in_(creadas)).delete()
        db.session.commit()

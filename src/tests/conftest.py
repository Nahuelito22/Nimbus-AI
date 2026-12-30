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

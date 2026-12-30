from unittest.mock import MagicMock, patch

import pytest
import requests

from src.services import news_service


def test_busca_en_titulo_y_bajada_sin_exponer_la_clave(monkeypatch, capsys):
    monkeypatch.setattr(news_service.Config, "NEWSAPI_KEY", "clave-secreta")
    monkeypatch.setattr(news_service, "news_cache", {})
    respuesta = requests.Response()
    respuesta.status_code = 500
    respuesta.url = "https://newsapi.org/v2/everything?q=x"
    with patch("src.services.news_service.requests.get", return_value=respuesta) as get:
        assert news_service.get_news("clima", 3) == []
    params = get.call_args.kwargs["params"]
    assert params["searchIn"] == "title,description"
    assert "clave-secreta" not in str(params)
    assert get.call_args.kwargs["headers"] == {"X-Api-Key": "clave-secreta"}
    assert "clave-secreta" not in capsys.readouterr().out


def test_las_demas_categorias_siguen_buscando_en_todo_el_texto(monkeypatch):
    monkeypatch.setattr(news_service, "news_cache", {})
    ok = MagicMock(**{"json.return_value": {"articles": []}})
    with patch("src.services.news_service.requests.get", return_value=ok) as get:
        news_service.get_news("general", 3)
    assert "searchIn" not in get.call_args.kwargs["params"]


@pytest.mark.parametrize("titulo, bajada, sirve", [
    ("Fuertes tormentas y granizo en Mendoza", None, True),
    ("Alerta meteorológica", "Rige para Malargüe y San Rafael", True),
    ("Milei habló en Mendoza", "Dijo que el clima político mejora", False),
    ("Granizo en Córdoba", "Hubo daños en los techos", False),
    ("Un barco cuyo casco resistió la tormenta", "Apareció en un lago", False),
])
def test_solo_quedan_noticias_del_tiempo_en_mendoza(titulo, bajada, sirve):
    assert news_service.es_del_tiempo_en_mendoza({"title": titulo, "description": bajada}) is sirve

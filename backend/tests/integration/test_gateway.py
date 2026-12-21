import pytest
from fastapi.testclient import TestClient

from app import gateway
from app.main import app


def test_gateway(monkeypatch: pytest.MonkeyPatch) -> None:
    client = TestClient(app)
    payload = {"question": "Why?", "evidence": [{"id": "R01", "text": "Example."}]}
    assert client.post("/answer", json=payload).status_code == 401
    provider = gateway.Provider("https://example.org/chat", "demo", "fixture", "pair")
    monkeypatch.setattr(app.state, "provider", provider, raising=False)

    async def fake_send(config: gateway.Provider, query: gateway.Query) -> str:
        assert config == provider
        assert query.question == "Why?"
        return "[]"

    monkeypatch.setattr(gateway, "send", fake_send)
    assert client.post("/answer", json=payload).status_code == 401
    client.headers["Authorization"] = "Bearer pair"
    assert client.post("/answer", json={**payload, "url": "other"}).status_code == 400
    assert client.post("/answer", json=payload).json() == {"answer": "[]"}
    assert client.post("/answer", json={"question": "x" * 20000}).status_code == 413

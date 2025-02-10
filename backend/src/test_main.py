from fastapi.testclient import TestClient

from .main import app

client = TestClient(app)


def test_read_health_check():
    response = client.get("/api/health-check")
    assert response.status_code == 200

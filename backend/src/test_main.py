from fastapi.testclient import TestClient

from .main import app

client = TestClient(app)


def test_read_hello_world():
    response = client.get("/api/hello-world")
    assert response.status_code == 200
    assert response.json() == {"message": "Hello World"}


def test_redis_basics():
    value = "super secret value"

    response = client.post("/api/redis-set?input=" + value)
    assert response.status_code == 200
    assert response.json() == {"message": "Set data successfully"}

    response = client.get("/api/redis-get")
    assert response.status_code == 200
    assert response.json() == {"message": "Redis data: " + value}

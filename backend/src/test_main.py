from fastapi.testclient import TestClient

from .main import app

client = TestClient(app)


# TODO: unit test actual code
def test_example():
    assert 1 + 1 == 2

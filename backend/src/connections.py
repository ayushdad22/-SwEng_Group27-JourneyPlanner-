# Global httpx client to encourage reusing the same connection if possible
# See: https://www.python-httpx.org/async/#opening-and-closing-clients
import httpx
from redis.asyncio import Redis


httpx = httpx.AsyncClient()
redis = Redis(host="localhost", port=6379, decode_responses=True)

import httpx
from redis.asyncio import Redis

# Global httpx client to encourage reusing the same connection if possible
# See: https://www.python-httpx.org/async/#opening-and-closing-clients
httpx = httpx.AsyncClient()

# Async connection client for redis
redis = Redis(host="localhost", port=6379, decode_responses=True)

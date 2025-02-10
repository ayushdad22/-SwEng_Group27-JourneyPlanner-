import time
from typing import Callable
import httpx

TEST_URL = "http://localhost:8000"


# Time a http request function
def time_request_function(req: Callable[..., httpx.Response]) -> float:
    start = time.time()

    res = req()
    if res.status_code != 200:
        raise Exception("Timing request failed, HTTP Error: " + str(res.status_code))

    end = time.time()

    return end - start


# Verify the server can be connected to
connection_test = httpx.get(TEST_URL + "/api/health-check")

if connection_test.status_code != 200:
    raise Exception(
        "Could not connect to backend server for cache integration test. Is it running?"
    )

# Make two sequential, identical requests in order to verify the first is cached
cachable_url = TEST_URL + "/api/gtfsr"

uncached_request_time = time_request_function(lambda: httpx.get(cachable_url))

time.sleep(1)

cached_request_time = time_request_function(lambda: httpx.get(cachable_url))

# Error if the cached version is slower than the original
if uncached_request_time <= cached_request_time:
    raise Exception(
        "Uncached request was faster than the cached time, aborting. \nUncached: "
        + str(uncached_request_time)
        + "\nCached: "
        + str(cached_request_time)
    )

print(
    "Cached request was faster than the uncached request, caching successful. \nUncached: "
    + str(uncached_request_time)
    + "\nCached: "
    + str(cached_request_time)
)

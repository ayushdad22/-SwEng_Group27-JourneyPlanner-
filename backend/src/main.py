from fastapi import FastAPI, Response, status

from .redis_client import client

app = FastAPI()


# NOTE: we will keep all of our api routes in the /api namespace so that we can serve the frontend as a web app properly
@app.get("/api/hello-world")
async def hello_world():
    """
    # Hello World Endpoint

    Responds simply with "Hello World" to
    see if the server functions correctly
    """

    return {"message": "Hello World"}


@app.post("/api/redis-set")
async def redis_set(input: str, response: Response):
    """
    # Redis Set Endpoint

    Set the value of key "test" in redis to `input`
    """

    res = client.set("test", input)

    if res is False:
        response.status_code = status.HTTP_400_BAD_REQUEST
        return

    if res is None:
        response.status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
        return

    return {"message": "Set data successfully"}


@app.get("/api/redis-get")
async def redis_get(response: Response):
    """
    # Redis Get Endpoint

    Read the value of the key "test" in redis
    """

    res = client.get("test")

    if res is None:
        response.status_code = status.HTTP_404_NOT_FOUND
        return

    return {"message": "Redis data: " + res}

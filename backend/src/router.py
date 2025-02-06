from fastapi import APIRouter

# NOTE: we will keep all of our api routes in the /api namespace so that we can serve the frontend as a web app properly
api = APIRouter(
    prefix="/api",
)


@api.get("/hello-world")
async def hello_world():
    """
    # Hello World Endpoint

    Responds simply with "Hello World" to
    see if the server functions correctly
    """

    return {"message": "Hello World"}

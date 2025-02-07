from fastapi import APIRouter

# NOTE: we will keep all of our api routes in the /api namespace so that we can serve the frontend as a web app properly
api = APIRouter(
    prefix="/api",
)

from fastapi import FastAPI, status, Response, APIRouter
from fastapi.responses import JSONResponse
from redis import Redis
from networkx.readwrite import json_graph
from google.protobuf.json_format import MessageToJson
from .gtfsr_client.gtfsr_client import GTFSRClient
from .router import api
from .osm_graph_cache.osm_graph_cache import OSMGraphCache

from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=["http://localhost:8081"],
#     allow_credentials=True,
#     allow_methods=["GET", "POST"],
#     allow_headers=["Content-Type", "Authorization"],
# )

# redis_connection = Redis(host="localhost", port=6379, decode_responses=True)
# cache_manager = OSMGraphCache(redis_connection)
# cache_manager.start_refresh_thread()


# @app.get("/find_path")
# def find_path(start_lat: float, start_lon: float, goal_lat: float, goal_lon: float):
#     return cache_manager.find_path(start_lat, start_lon, goal_lat, goal_lon)


api = APIRouter()


@api.get("/health-check")
async def health_check():
    """
    Health Check Endpoint.
    Responds with HTTP 200 if the server is functioning correctly.
    """
    return status.HTTP_200_OK


@api.get("/gtfsr")
async def get_gtfsr():
    """
    General GTFSR Endpoint.
    See the GTFSR API documentation for more details.
    """
    feed = await GTFSRClient().make_gtfsr_request()
    json_feed = MessageToJson(feed)
    return Response(content=json_feed, media_type="application/json")


@api.get("/vehicles")
async def get_vehicles():
    """
    GTFSR Vehicles Endpoint.
    See the GTFSR API documentation for more details.
    """
    vehicles = await GTFSRClient().get_vehicles()
    json_vehicles = MessageToJson(vehicles)
    return Response(content=json_vehicles, media_type="application/json")


@api.get("/trips")
async def get_trips():
    """
    GTFSR Trips Endpoint.
    See the GTFSR API documentation for more details.
    """
    trips = await GTFSRClient().get_trip_updates()
    json_trips = MessageToJson(trips)
    return Response(content=json_trips, media_type="application/json")


# Include the GTFSR router.
app.include_router(api)

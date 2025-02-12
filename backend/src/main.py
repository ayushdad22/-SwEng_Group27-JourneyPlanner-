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


# Endpoint that accepts a stopID as input and returns all journeys scheduled for that stop
# TODO: Optimise it with cache instead of calling GTFSR each time
@api.get("/stops/{stop_id}")
async def get_stop(stop_id: str):
    # Fetch trip updates from GTFSRClient
    trips = await GTFSRClient().get_trip_updates()
    json_data = MessageToJson(trips)

    # Parse the JSON data
    data = json.loads(json_data)

    # Collect trip updates for the specific stop
    stop_updates = []
    for entity in data.get("entity", []):
        if "tripUpdate" in entity:
            trip_update = entity["tripUpdate"]
            stop_time_updates = trip_update.get("stopTimeUpdate", [])

            # Check if the stop_id is in this trip's stop_time_updates
            for stop_time_update in stop_time_updates:
                if stop_time_update.get("stopId") == stop_id:
                    stop_updates.append(
                        {
                            "trip_id": trip_update["trip"].get("tripId", "UNKNOWN"),
                            "route_id": trip_update["trip"].get("routeId", "UNKNOWN"),
                            "start_time": trip_update["trip"].get(
                                "startTime", "UNKNOWN"
                            ),
                            "arrival_delay": stop_time_update.get("arrival", {}).get(
                                "delay", 0
                            ),
                            "departure_delay": stop_time_update.get(
                                "departure", {}
                            ).get("delay", 0),
                            "schedule_relationship": stop_time_update.get(
                                "scheduleRelationship", "UNKNOWN"
                            ),
                        }
                    )

    if not stop_updates:
        return {
            "stop_id": stop_id,
            "updates": [],
            "message": "No updates found for this stop.",
        }

    return {"stop_id": stop_id, "updates": stop_updates}


# Include the GTFSR router.
app.include_router(api)

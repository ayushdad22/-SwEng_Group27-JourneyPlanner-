import os
import requests
import httpx
from fastapi import FastAPI, status, Response, Request, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from starlette.background import BackgroundTask
from google.protobuf.json_format import MessageToJson

from .places import (
    mkPlacesAutocompleteRequest,
    Prediction,
    mkPlacesLatLonRequest,
    Location,
)

from .spa import SPAStaticFiles
from collections import defaultdict
import logging
import time
import json
from datetime import datetime, timezone
from concurrent.futures import ThreadPoolExecutor

from .settings import Settings
from .gtfsr_client.gtfsr_client import GTFSRClient
from .data_loader import *
from .router import api
from .stop_info import StopInfo, StopUpdate
from .osm_graph.osm_graph import OSMGraph
from .osm_graph.coord import Coord
from .graphhopper.routeplanner import get_public_transport_route
from .connections import redis
from .database_query import *

app = FastAPI()
DB_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "new_transport_data.db")
_db = sqlite3.connect(DB_PATH, check_same_thread=False)
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

FAVOURITE_ROUTE_KEY = "favorite_routes"
FAVOURITE_ROUTE_SET_KEY = "favorite_routes_set"
RECENT_ROUTE_KEY = "recent_routes"
RECENT_ROUTE_SET_KEY = "recent_routes_set"

# TODO: these endpoints are temporary ones put in place to allow testing the cache
# The actual endpoints should isolate exactly what parts of the gtfsr api we plan to use and have nothing else open to querying
# Once someone is working on it you'll want to expand from here using the api exposed by `GTFSRClient`


# TODO: replace with actual endpoint
@api.get("/health-check")
async def health_check():
    """
    # Health Check Endpoint

    Responds simply with '200' to
    see if the server functions correctly
    """
    return status.HTTP_200_OK


# TODO: replace with actual endpoint
@api.get("/gtfsr")
async def get_gtfsr():
    """
    General GTFSR Endpoint.
    See the GTFSR API documentation for more details.
    """
    feed = await GTFSRClient().make_gtfsr_request()
    json_feed = MessageToJson(feed)
    return Response(content=json_feed, media_type="application/json")


# TODO: temporary endpoint
@api.get("/vehicles")
async def get_vehicles():
    """
    GTFSR Vehicles Endpoint.
    See the GTFSR API documentation for more details.
    """
    vehicles = await GTFSRClient().get_vehicles()
    json_vehicles = MessageToJson(vehicles)
    return Response(content=json_vehicles, media_type="application/json")


# TODO: temporary endpoint
@api.get("/trips")
async def get_trips():
    """
    GTFSR Trips Endpoint.
    See the GTFSR API documentation for more details.
    """
    trips = await GTFSRClient().get_trip_updates()
    json_trips = MessageToJson(trips)
    return Response(content=json_trips, media_type="application/json")


# Endpoint that gives the location of every stop (with a PlateCode) on the map.
# TODO: this can absolutely be cached !!
@api.get("/stop_locations")
async def get_stop_locations():
    return await get_all_stop_locations()


@api.get("/recent_routes")
async def get_recent_routes():
    """Fetch the last 10 recent route searches."""
    recent_routes = await redis.lrange(RECENT_ROUTE_KEY, 0, 9)  # Get all recent routes
    return [json.loads(route) for route in recent_routes]  # Return dicts


@api.get("/favourite_routes")
async def get_favourite_routes():
    """Fetch the user's favourite routes."""
    recent_routes = await redis.lrange(
        FAVOURITE_ROUTE_KEY, 0, 19
    )  # Get all favourite routes
    return [json.loads(route) for route in recent_routes]  # Return dicts


@api.post("/recent_routes")
async def add_recent_route(route: dict):
    """Add a new route to recent routes (ensure no duplicates)."""
    # Convert route to JSON string
    route_json = json.dumps(route)

    # Check if the route already exists in the set
    route_exists = await redis.sismember(RECENT_ROUTE_SET_KEY, route_json)

    if not route_exists:
        # Add the route to the set (ensures uniqueness)
        await redis.sadd(RECENT_ROUTE_SET_KEY, route_json)

        # Add the route to the front of the list (most recent)
        await redis.lpush(RECENT_ROUTE_KEY, route_json)

        # Trim the list to a maximum of 10 recent routes
        await redis.ltrim(RECENT_ROUTE_KEY, 0, 9)

    return {"message": "Route added to recent routes."}


@api.post("/favourite_routes")
async def add_favourite_route(route: dict):
    """Add a new route to recent routes (ensure no duplicates)."""
    # Convert route to JSON string
    route_json = json.dumps(route)

    # Check if the route already exists in the set
    route_exists = await redis.sismember(FAVOURITE_ROUTE_SET_KEY, route_json)

    if not route_exists:
        # Add the route to the set (ensures uniqueness)
        await redis.sadd(FAVOURITE_ROUTE_SET_KEY, route_json)

        # Add the route to the front of the list (most recent)
        await redis.lpush(FAVOURITE_ROUTE_KEY, route_json)

        # Trim the list to a maximum of 20 favourtie routes
        await redis.ltrim(FAVOURITE_ROUTE_KEY, 0, 19)

    return {"message": "Route added to favourites"}


@api.delete("/favourite_routes")
async def remove_favourite_route(route_long_name: str, direction_id: str):
    """Remove a specific route from the user's favourite routes."""
    # Fetch all favourite routes
    favourite_routes = await redis.lrange(FAVOURITE_ROUTE_KEY, 0, -1)

    # Iterate through the routes to find the one to remove
    for route_json in favourite_routes:
        route = json.loads(route_json)

        if (
            route.get("route_long_name") == route_long_name
            and route.get("direction_id") == direction_id
        ):
            # Remove the route from the list
            await redis.lrem(FAVOURITE_ROUTE_KEY, 0, route_json)

            # Remove the route from the set (ensures consistency)
            await redis.srem(FAVOURITE_ROUTE_SET_KEY, route_json)

            return {"message": "Route removed from favourites."}

    # If the route is not found
    return {"message": "Route not found in favourites."}


@api.delete("/recent_routes")
async def clear_recent_routes():
    """Clear all recent route searches from cache."""
    # Delete the list of recent routes
    await redis.delete(RECENT_ROUTE_KEY)
    # Delete the set used for checking duplicates
    await redis.delete(RECENT_ROUTE_SET_KEY)
    return {"message": "Recent routes cache cleared successfully."}


@api.get("/stops/{stop_id}")
async def get_stop(stop_code: str, current_time: str):
    """
    # Stop Data Endpoint

    Endpoint that accepts a stopID as input and returns all journeys scheduled for that stop in the form of `StopInfo`.
    """
    stime = time.time()
    # Fetch trip updates from GTFSRClient
    trips = await GTFSRClient().get_trip_updates()

    stop_id = await plate_to_atco(stop_code)

    if stop_id is None:
        return {"error": "Invalid stop ID. Please check the input."}

    # Convert inputted time from ISO 8601 to seconds
    try:
        now = datetime.fromisoformat(current_time.rstrip("Z")).replace(
            tzinfo=timezone.utc
        )
        current_seconds = now.hour * 3600 + now.minute * 60 + now.second
    except ValueError:
        return {
            "error": "Invalid time format. Use ISO 8601 format with 'Z' (ex, YYYY-MM-DDTHH:MM:SSZ)"
        }

    # Get trips passing through stop (-7200 to allow for checking late arrivals)
    results = get_next_trips_for_stop(_db, stop_id, current_seconds - 7200)

    trip_ids = [row[0] for row in results]
    if not trip_ids:
        return {"error": "No trips found for the given stop and time."}

    # Pre-process real-time updates - create a lookup dictionary for quick access
    realtime_updates = {}
    for entity in trips.entity:
        if entity.HasField("trip_update"):
            trip_id = entity.trip_update.trip.trip_id
            if trip_id in trip_ids:
                stop_updates = {}
                for stu in entity.trip_update.stop_time_update:
                    stop_updates[stu.stop_id] = {
                        "arrival_delay": (
                            stu.arrival.delay if stu.HasField("arrival") else 0
                        ),
                        "departure_delay": (
                            stu.departure.delay if stu.HasField("departure") else 0
                        ),
                        "schedule_relationship": stu.schedule_relationship,
                    }
                realtime_updates[trip_id] = {
                    "trip_update": entity.trip_update,
                    "stop_updates": stop_updates,
                }

    # Prepare stop data
    stops_data = []
    seen_times = set()
    for (
        trip_id,
        route_id,
        route_short_name,
        route_long_name,
        direction_id,
        stop_id,
        arrival_time,
    ) in results:
        # Convert HH:MM:SS to seconds
        try:
            hh, mm, ss = map(int, arrival_time.split(":"))
            arrival_seconds = hh * 3600 + mm * 60 + ss
        except ValueError:
            print(f"Invalid time format: {arrival_time}")
            continue  # Skip invalid rows

        # Check real-time updates
        delay = 0
        stop_id_str = str(stop_id)  # Ensure consistent format
        if trip_id in realtime_updates:
            stop_updates = realtime_updates[trip_id].get("stop_updates", {})
            if stop_id_str in stop_updates:
                delay = stop_updates[stop_id_str].get("arrival_delay", 0)

        # Adjust arrival time
        updated_arrival_seconds = arrival_seconds + delay

        # Skip trips if they have already arrived
        if updated_arrival_seconds <= current_seconds:
            continue

        # Skip duplicate trips
        if updated_arrival_seconds in seen_times:
            continue

        seen_times.add(updated_arrival_seconds)

        updated_arrival_time = f"{updated_arrival_seconds // 3600:02d}:{(updated_arrival_seconds % 3600) // 60:02d}:{updated_arrival_seconds % 60:02d}"

        stops_data.append(
            {
                "trip_id": trip_id,
                "route_id": route_id,
                "route_short_name": route_short_name,
                "route_long_name": route_long_name,
                "direction_id": direction_id,
                "scheduled_arrival_time": arrival_time,
                "updated_arrival_time": updated_arrival_time,
                "delay_seconds": delay,
            }
        )

    logger.info(time.time() - stime)
    return {"stop_id": stop_id, "stop_code": stop_code, "routes": stops_data}


# Endpoint that accepts route_short_name as input and returns all remaining journeys scheduled for that route
@api.get("/routes/{route_short_name}")
async def get_route_updates(
    route_short_name: str, direction_id: str, current_time: str
):
    stime = time.time()
    # Fetch trip updates from GTFSRClient
    trips = await GTFSRClient().get_trip_updates()
    logger.info(time.time() - stime)

    # Convert inputted time from ISO 8601 to seconds
    try:
        now = datetime.fromisoformat(current_time.rstrip("Z")).replace(
            tzinfo=timezone.utc
        )
        current_seconds = now.hour * 3600 + now.minute * 60 + now.second
    except ValueError:
        return {
            "error": "Invalid time format. Use ISO 8601 format with 'Z' (ex, YYYY-MM-DDTHH:MM:SSZ)"
        }

    # Get route info (route_id and route_long_name)
    route_info = await get_route_info(route_short_name, direction_id)
    route_id = route_info["route_id"]
    route_long_name = route_info["route_long_name"]
    destination = route_info["destination"]

    with ThreadPoolExecutor() as executor:
        future1 = executor.submit(
            get_previous_trip, _db, route_id, direction_id, current_seconds
        )
        future2 = executor.submit(
            get_next_trips, _db, route_id, direction_id, current_seconds
        )
        results = future1.result() + future2.result()

    # Fetch trip_ids and start_times
    trip_ids = [row[0] for row in results]
    if not trip_ids:
        return {"error": "No trips found for the given route and time."}

    stop_details, stop_times = fetch_stop_details(_db, trip_ids)

    logger.info(time.time() - stime)

    # Pre-process real-time updates - create a lookup dictionary for quick access
    realtime_updates = {}
    for entity in trips.entity:
        if entity.HasField("trip_update"):
            trip_id = entity.trip_update.trip.trip_id
            if trip_id in trip_ids:  # Only process relevant trips
                # Create a dictionary for stop updates keyed by stop_id
                stop_updates = {}
                for stu in entity.trip_update.stop_time_update:
                    stop_updates[stu.stop_id] = {
                        "arrival_delay": (
                            stu.arrival.delay if stu.HasField("arrival") else 0
                        ),
                        "departure_delay": (
                            stu.departure.delay if stu.HasField("departure") else 0
                        ),
                        "schedule_relationship": stu.schedule_relationship,
                    }
                realtime_updates[trip_id] = {
                    "trip_update": entity.trip_update,
                    "stop_updates": stop_updates,
                }

    # Prepare trip data
    trips_data = []
    for trip_id in trip_ids:
        stops = stop_times[trip_id]

        # Get real-time updates for this trip (if any)
        trip_realtime_data = realtime_updates.get(trip_id, {})
        stop_realtime_updates = trip_realtime_data.get("stop_updates", {})

        # Combine static and real-time data for the trip
        combined_stops = []
        for stop in stops:
            stop_id = stop["stop_id"]
            stop_info = stop_details.get(stop_id, {})

            # Get real-time updates for this stop (if available)
            realtime_stop_update = stop_realtime_updates.get(stop_id, {})

            # Combine static and real-time data
            stop_data = {
                "stop_id": stop_id,
                "stop_sequence": stop["stop_sequence"],
                "arrival_time": stop["arrival_time"],
                "departure_time": stop["departure_time"],
                "common_name": stop_info.get("common_name"),
                "latitude": stop_info.get("latitude"),
                "longitude": stop_info.get("longitude"),
                "arrival_delay": realtime_stop_update.get("arrival_delay", 0),
                "departure_delay": realtime_stop_update.get("departure_delay", 0),
                "schedule_relationship": realtime_stop_update.get(
                    "schedule_relationship", "SCHEDULED"
                ),
            }
            combined_stops.append(stop_data)

        # Append trip data
        trips_data.append(
            {
                "trip_id": trip_id,
                "start_time": (
                    stops[0]["departure_time"] if stops else None
                ),  # Add safety check
                "stops": combined_stops,
            }
        )

    # Wrap the stops in route details
    route_updates = {
        "route_id": route_id,
        "route_long_name": route_long_name,
        "destination": destination,
        "direction_id": direction_id,
        "trips": trips_data,
    }

    await add_recent_route(route_updates)

    logger.info(time.time() - stime)
    return route_updates


class PlaceAutocompleteRequest(BaseModel):
    input: str


class PlaceLatLonRequest(BaseModel):
    place_id: str


@api.post("/places/autocomplete")
async def autocomplete_places(req: PlaceAutocompleteRequest) -> list[Prediction]:
    """
    Get a list of google places predictions for a given string
    """
    res = await mkPlacesAutocompleteRequest(req.input)

    if res.status != "OK":
        return []

    return res.predictions


@api.post("/places/get_lat_lon")
async def get_lat_lon_places(req: PlaceLatLonRequest) -> Location:
    """
    Get the lat lon values for a given google places place_id
    """
    res = await mkPlacesLatLonRequest(req.place_id)

    if res.status != "OK":
        return Location.model_validate({"lat": 0.0, "lng": 0.0})

    return res.result.geometry.location


@api.get("/route_start_times/{route_short_name}")
async def get_route_start_times(route_short_name: str, direction_id: str):
    """
    Get all start times for a given route and direction
    """

    # Get route_id from route_short_name and direction_id
    route_info = await get_route_info(route_short_name, direction_id)
    route_id = route_info["route_id"]

    return route_start_times(_db, route_id, direction_id, route_short_name)


@api.get("/find_path")
async def find_path(
    start_lat: float, start_lon: float, goal_lat: float, goal_lon: float
) -> list[Coord]:
    """
    # Find Open Street Maps Path

    Find the shortest path between two points on an [Open Street Map](https://www.openstreetmap.org)
    """
    return await OSMGraph().find_path(
        Coord(lat=start_lat, lon=start_lon), Coord(lat=goal_lat, lon=goal_lon)
    )


@api.get("/journey_planner")
async def find_path(start_point: str, end_point: str, departure_time: str):
    """
    # Find Route for the Journey Planner via Graphhopper

    Find the optimal route between two points (walking, transfers etc) using Graphhopper
    """
    return await get_public_transport_route(start_point, end_point, departure_time, _db)


# Endpoint which reinitialises tables in database incase of updated information
@api.get("/database_setup")
async def database():
    # DEPRECATED METHOD
    #
    #
    # process_stop_times_to_db()
    # process_stops_to_db()
    # process_routes_to_db()
    # process_trips_to_db()
    # calculate_direction()
    return 0


class Bus(BaseModel):
    name: str
    lat: float
    lon: float
    timestamp: int


@app.get("/bus/search")
async def search_buses(route: str) -> list[Bus]:
    """
    # Bus Search

    Returns all realtime busses for a given `route` i.e. all instances of the `E1` currently active
    """
    data = await GTFSRClient().get_vehicles()

    route_info = await Routes().get_route_info_by_name(route)

    return [
        Bus.model_validate(
            {
                "name": route,
                "lat": entity.vehicle.position.latitude,
                "lon": entity.vehicle.position.longitude,
                "timestamp": entity.vehicle.timestamp,
            }
        )
        for entity in data.entity
        if entity.vehicle.trip.route_id == route_info.route_id
    ]


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8081", "http://localhost:8000"],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Authorization"],
)

# Include the GTFSR router.
app.include_router(api)

# Serve the frontend website build
if os.path.isdir(Settings().FRONTEND_SITE_DIR):
    app.mount(
        "/",
        SPAStaticFiles(directory=Settings().FRONTEND_SITE_DIR, html=True),
        name="site",
    )

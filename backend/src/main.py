import os
from fastapi import FastAPI, status, Response
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from google.protobuf.json_format import MessageToJson

from .spa import SPAStaticFiles
from collections import defaultdict
import logging
import time
import json
from datetime import datetime, timezone

from .settings import Settings
from .gtfsr_client.gtfsr_client import GTFSRClient
from .data_loader import *
from .router import api
from .stop_info import StopInfo, StopUpdate
from .osm_graph.osm_graph import OSMGraph
from .osm_graph.coord import Coord
from .graphhopper.routeplanner import get_public_transport_route
from .connections import redis

app = FastAPI()
DB_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "transport_data.db")
_db = sqlite3.connect(DB_PATH)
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


@api.get("/stops/{stop_id}")
async def get_stop(stop_id: str) -> StopInfo:
    """
    # Stop Data Endpoint

    Endpoint that accepts a stopID as input and returns all journeys scheduled for that stop in the form of `StopInfo`.
    """
    # Fetch trip updates from GTFSRClient
    trips = await GTFSRClient().get_trip_updates()

    # Connect to the database to fetch direction values
    db_conn = sqlite3.connect(DB_PATH)
    cursor = db_conn.cursor()

    # Fetch all trip_ids from the trip updates
    trip_ids = [
        entity.trip_update.trip.trip_id
        for entity in trips.entity
        if entity.HasField("trip_update")
    ]

    # Fetch directions for all trip_ids in a single query
    cursor.execute(
        "SELECT trip_id, direction FROM trips WHERE trip_id IN ({})".format(
            ",".join("?" * len(trip_ids))
        ),
        trip_ids,
    )
    direction_map = dict(cursor.fetchall())

    # Filter trip updates which match stop_id and bind them to our `StopUpdate` class
    stop_updates = []
    for entity in trips.entity:
        if not entity.HasField("trip_update"):
            continue

        trip_update = entity.trip_update
        trip_id = trip_update.trip.trip_id

        # Get direction from the map
        direction = direction_map.get(trip_id, "unknown")

        for stop_time_update in trip_update.stop_time_update:
            if stop_time_update.stop_id == stop_id:
                stop_updates.append(
                    StopUpdate(
                        trip_id=trip_id,
                        route_id=trip_update.trip.route_id,
                        start_time=trip_update.trip.start_time,
                        arrival_delay=stop_time_update.arrival.delay,
                        departure_delay=stop_time_update.departure.delay,
                        schedule_relationship=stop_time_update.schedule_relationship,
                        direction=direction,  # Include direction
                    )
                )

    return StopInfo(stop_id=stop_id, updates=stop_updates)

import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Endpoint that accepts route_short_name as input and returns all remaining journeys scheduled for that route
@api.get("/routes/{route_short_name}")
async def get_route_updates(
    route_short_name: str, direction_id: str, current_time: str
):
    stime = time.time()
# Endpoint that accepts route_id as input and returns all remaining journeys scheduled for that route
@api.get("/routes/{route_id}")
async def get_route_updates(route_id: str) -> list[dict[str, object]]:
    # Fetch trip updates from GTFSRClient
    trips = await GTFSRClient().get_trip_updates()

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

    # Setup database pointer
    cursor = _db.cursor()

    # Fetch 3 distinct trip_ids and their start_times for the given route and direction
    cursor.execute(
        """
        -- Get the most recent trip before current time
        SELECT trip_id, start_time FROM (
        SELECT trip_id, start_time
        FROM trips
        WHERE route_id = ? 
          AND direction_id = ?
          AND start_time < ?
        ORDER BY start_time DESC
        LIMIT 1
        )
    
        UNION
    
        -- Get the next 2 upcoming trips with distinct times
        SELECT trip_id, start_time FROM (
            SELECT trip_id, start_time
            FROM trips
            WHERE route_id = ?
              AND direction_id = ?
              AND start_time >= ?
            GROUP BY start_time  
            ORDER BY start_time
            LIMIT 2
        )
    
        ORDER BY start_time
        LIMIT 3
        """,
        (
            route_id,
            direction_id,
            current_seconds,
            route_id,
            direction_id,
            current_seconds,
        ),
    )
    # Fetch trip_ids and start_times
    trip_ids = [row[0] for row in cursor.fetchall()]

    if not trip_ids:
        return {"error": "No trips found for the given route and time."}

    # Fetch stop details for these trips
    cursor.execute(
        """
        SELECT DISTINCT sd.stop_id, sd.common_name, sd.latitude, sd.longitude,
               st.arrival_time, st.departure_time, st.stop_sequence, t.trip_id
        FROM stop_details sd
        JOIN stop_times st ON sd.stop_id = st.stop_id
        JOIN trips t ON st.trip_id = t.trip_id
        WHERE t.trip_id IN ({})
        ORDER BY t.trip_id, st.stop_sequence
        """.format(
            ",".join(["?"] * len(trip_ids))
        ),  # Using parameterized query
        trip_ids,
    )

    # Organize stop details and stop times
    stop_details = {}
    stop_times = defaultdict(list) # Todo: Replace with normal dictionary with error control
        
    for row in cursor.fetchall():
        (
            stop_id,
            common_name,
            latitude,
            longitude,
            arrival_time,
            departure_time,
            stop_sequence,
            trip_id,
        ) = row

        # Populate stop_details if not already present
        if stop_id not in stop_details:
            stop_details[stop_id] = {
                "common_name": common_name,
                "latitude": latitude,
                "longitude": longitude,
            }

        # Populate stop_times for each trip
        stop_times[trip_id].append(
            {
                "stop_id": stop_id,
                "arrival_time": arrival_time,
                "departure_time": departure_time,
                "stop_sequence": stop_sequence,
            }
        )

    # Prepare trip data
    trips_data = []
    for trip_id in trip_ids:
        stops = stop_times[trip_id]

        # Find real-time updates for the trip (if any)
        realtime_trip_updates = None
        for entity in trips.entity:
            if (
                entity.HasField("trip_update")
                and entity.trip_update.trip.trip_id == trip_id
            ):
                realtime_trip_updates = entity.trip_update
                break

        # Combine static and real-time data for the trip
        combined_stops = []
        for stop in stops:
            stop_id = stop["stop_id"]
            stop_info = stop_details.get(stop_id, {})
        seen_stops = set() # Safeguard for duplicate values
        
        for stop in static_stops:
            stop_id, arrival_time, departure_time, stop_sequence = stop
            
            # Safeguard for duplicate values
            if stop_id in seen_stops:
                continue
            seen_stops.add(stop_id)

            # Get real-time updates for this stop (if available)
            realtime_stop_updates = {}
            if realtime_trip_updates:
                for stu in realtime_trip_updates.stop_time_update:
                    if stu.stop_id == stop_id:
                        realtime_stop_updates = {
                            "arrival_delay": (
                                stu.arrival.delay if stu.HasField("arrival") else 0
                            ),
                            "departure_delay": (
                                stu.departure.delay if stu.HasField("departure") else 0
                            ),
                            "schedule_relationship": stu.schedule_relationship,
                        }
                        break

            # Combine static and real-time data
            stop_data = {
                "stop_id": stop_id,
                "stop_sequence": stop["stop_sequence"],
                "arrival_time": stop["arrival_time"],
                "departure_time": stop["departure_time"],
                "common_name": stop_info.get("common_name"),
                "latitude": stop_info.get("latitude"),
                "longitude": stop_info.get("longitude"),
                "arrival_delay": realtime_stop_updates.get("arrival_delay", 0),
                "departure_delay": realtime_stop_updates.get("departure_delay", 0),
                "schedule_relationship": realtime_stop_updates.get(
                    "schedule_relationship", "SCHEDULED"
                ),
            }
            combined_stops.append(stop_data)

        # Append trip data
        trips_data.append(
            {
                "trip_id": trip_id,
                "start_time": stops[0][
                    "departure_time"
                ],  # start_time from the first stop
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

    # Add route to recent list
    if len(trips_data) >= 2:
        middle_trip = trips_data[1]
        await add_recent_route(
            {
                "route_id": route_id,
                "route_long_name": route_long_name,
                "destination": destination,
                "direction_id": direction_id,
                "trip_id": middle_trip["trip_id"],
                "start_time": middle_trip["start_time"],
                "stops": middle_trip["stops"],
            }
        )

    # Log the results for debugging
    logger.info(time.time() - stime)
    return route_updates


@api.get("/route_start_times/{route_short_name}")
async def get_route_start_times(route_short_name: str, direction_id: str):
    """
    Get all start times for a given route and direction
    """

    # Get route_id from route_short_name and direction_id
    route_info = await get_route_info(route_short_name, direction_id)
    route_id = route_info["route_id"]

    cursor = _db.cursor()

    # Query all start times for this route and direction
    cursor.execute(
        """
        SELECT DISTINCT start_time
        FROM trips
        WHERE route_id = ? AND direction_id = ?
        ORDER BY start_time
        """,
        (route_id, direction_id),
    )

    # Convert seconds to HH:MM:SS format
    start_times = []
    for row in cursor.fetchall():
        seconds = int(row[0])
        hours = seconds // 3600
        minutes = (seconds % 3600) // 60
        seconds = seconds % 60
        start_times.append(f"{hours:02d}:{minutes:02d}:{seconds:02d}")

    return {
        "route_short_name": route_short_name,
        "direction_id": direction_id,
        "start_times": start_times,
    }
# Test endpoint. TODO: remove me
@api.get("/stop_name/{atco}")
async def get_stop(atco: str) -> str:
    await load_route_data()
    name = await plate_code_to_atco(atco)
    return name if name else "Not Found"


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
    
# Endpoint which reinitialises tables in database incase of updated information
@api.get("/database_setup")
async def database():
    process_stop_times_to_db()
    process_stops_to_db()
    process_routes_to_db()
    process_trips_to_db()


@api.get("/journey_planner")
async def find_path(start_point: str, end_point: str, departure_time: str):
    """
    # Find Route for Journey Planner via Graphhopper

    Find the optimal route between two points (walking, transfers etc) using Graphhopper

    # Example usage

    ```python
    start_point = "53.3466407, -6.292033"
    end_point = "53.34717749290408, -6.258690138244106"
    departure_time = "2025-03-17T17:12:00Z"
    route_info = get_public_transport_route(start_point, end_point, departure_time)
    print(route_info)
    ```

    """
    return await get_public_transport_route(start_point, end_point, departure_time)


# Endpoint which reinitialises tables in database incase of updated information
@api.get("/database_setup")
async def database():
    process_stop_times_to_db()
    process_stops_to_db()
    process_routes_to_db()
    process_trips_to_db()
    # calculate_direction()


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

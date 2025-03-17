import os
from fastapi import FastAPI, status, Response
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from google.protobuf.json_format import MessageToJson

from .spa import SPAStaticFiles
from collections import defaultdict
import logging
import time

from .settings import Settings
from .gtfsr_client.gtfsr_client import GTFSRClient
from .data_loader import *
from .router import api
from .stop_info import StopInfo, StopUpdate
from .osm_graph.osm_graph import OSMGraph
from .osm_graph.coord import Coord
from .graphhopper.routeplanner import get_public_transport_route

app = FastAPI()
DB_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "transport_data.db")
_db = sqlite3.connect(DB_PATH)
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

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


# Endpoint that accepts route_id as input and returns all remaining journeys scheduled for that route
@api.get("/routes/{route_id}")
async def get_route_updates(route_id: str) -> list[dict[str, object]]:
    stime = time.time()
    # Fetch trip updates from GTFSRClient
    trips = await GTFSRClient().get_trip_updates()

    # Get route info (route_id and route_long_name)
    route_info = await get_route_info(route_id)
    route_id = route_info["route_id"]
    route_long_name = route_info["route_long_name"]

    # Setup database pointer
    cursor = _db.cursor()

    # Fetch stop details and stop times for the current route
    cursor.execute(
        """
        SELECT DISTINCT sd.stop_id, sd.common_name, sd.latitude, sd.longitude,
               st.trip_id, st.arrival_time, st.departure_time, st.stop_sequence
        FROM stop_details sd
        JOIN stop_times st ON sd.stop_id = st.stop_id
        JOIN trips t ON st.trip_id = t.trip_id
        WHERE t.route_id = ?
        """,
        (route_id,),
    )

    # Organize stop details and stop times
    stop_details = {}
    stop_times = defaultdict(
        list
    )  # Todo: Replace with normal dictionary with error control

    for row in cursor.fetchall():
        (
            stop_id,
            common_name,
            latitude,
            longitude,
            trip_id,
            arrival_time,
            departure_time,
            stop_sequence,
        ) = row

        if stop_id not in stop_details:
            stop_details[stop_id] = (common_name, latitude, longitude)

        stop_times[trip_id].append(
            (stop_id, arrival_time, departure_time, stop_sequence)
        )

    # Collect trip updates for the specific route
    route_updates: list[dict[str, object]] = []

    for entity in trips.entity:
        if not entity.HasField("trip_update"):
            continue  # Skip if no trip_update

        trip_update = entity.trip_update
        if not trip_update.HasField("trip") or not trip_update.trip.trip_id:
            continue  # Skip if trip_id is missing

        if trip_update.trip.route_id != route_id:
            continue  # Skip if route_id doesn't match

        trip_id = trip_update.trip.trip_id

        # Extract real-time stop updates
        realtime_updates = {
            stu.stop_id: {
                "arrival_delay": stu.arrival.delay if stu.HasField("arrival") else 0,
                "departure_delay": (
                    stu.departure.delay if stu.HasField("departure") else 0
                ),
                "schedule_relationship": stu.schedule_relationship,
            }
            for stu in trip_update.stop_time_update
        }

        # Fetch static trip data from the stop_times database
        static_stops = stop_times.get(trip_id, [])

        # Combine static and real-time data for this trip
        combined_stops = []
        seen_stops = set()  # Safeguard for duplicate values

        for stop in static_stops:
            stop_id, arrival_time, departure_time, stop_sequence = stop

            # Safeguard for duplicate values
            if stop_id in seen_stops:
                continue
            seen_stops.add(stop_id)

            # Fetch stop details from the preloaded dictionary
            stop_info = stop_details.get(stop_id, (None, None, None))
            common_name, latitude, longitude = stop_info

            # Find matching real-time update for this stop
            realtime_update = realtime_updates.get(stop_id, {})

            # Combine static and real-time data
            stop_data = {
                "stop_id": stop_id,
                "stop_sequence": stop_sequence,
                "arrival_time": arrival_time,
                "departure_time": departure_time,
                "common_name": common_name,
                "latitude": latitude,
                "longitude": longitude,
                "arrival_delay": realtime_update.get("arrival_delay", 0),
                "departure_delay": realtime_update.get("departure_delay", 0),
            }
            combined_stops.append(stop_data)

        # Add combined trip data to route_updates
        route_updates.append(
            {
                "trip_id": trip_id,
                "route_id": route_id,
                "route_long_name": route_long_name,
                "start_time": trip_update.trip.start_time,
                "stop_time_updates": combined_stops,
            }
        )
    # Sometimes doesnt display on localhost/docs or takes a while
    # Use logger if testing large routes
    # logger.info(route_updates)
    logger.info(time.time() - stime)
    return route_updates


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
async def find_path(
    start_point: str, end_point: str, departure_time: str
):
    """
    # Find Route for Journey Planner via Graphhopper

    Find the optimal route between two points (walking, transfers etc) using Graphhopper 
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

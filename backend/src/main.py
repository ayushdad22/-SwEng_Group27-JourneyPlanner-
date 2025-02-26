import os
from fastapi import FastAPI, status, Response
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from google.protobuf.json_format import MessageToJson

from .spa import SPAStaticFiles

from .settings import Settings
from .gtfsr_client.gtfsr_client import GTFSRClient
from .data_loader import *
from .router import api
from .stop_info import StopInfo, StopUpdate
from .osm_graph.osm_graph import OSMGraph
from .osm_graph.coord import Coord

app = FastAPI()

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


@api.get("/health-check")
async def health_check():
    """
    Health Check Endpoint.
    Responds with HTTP 200 if the server is functioning correctly.
    """
    return status.HTTP_200_OK


# Endpoint that gives the location of every stop (with a PlateCode) on the map.
# TODO: this can absolutely be cached !!
@api.get("/stop_locations")
async def get_stop_locations():
    stop_info = await load_stop_data()
    mapping = {
        atco: {
            "PlateNumber": stop_info[atco]["PlateCode"],
            "Easting": stop_info[atco]["Easting"],
            "Northing": stop_info[atco]["Northing"],
            "Latitude": stop_info[atco]["Latitude"],
            "Longitude": stop_info[atco]["Longitude"],
        }
        for atco in stop_info
        if stop_info[atco]["PlateCode"] != ""
    }
    return mapping


# Endpoint that accepts a stopID as input and returns all journeys scheduled for that stop
@api.get("/stops/{stop_id}")
async def get_stop(stop_id: str) -> StopInfo:
    """
    # Stop Data Endpoint

    Endpoint that accepts a stopID as input and returns all journeys scheduled for that stop in the form of `StopInfo`
    """
    # Fetch trip updates from GTFSRClient
    trips = await GTFSRClient().get_trip_updates()

    # Filter trip updates which match stop_id and bind them to our `StopUpdate` class
    stop_updates = [
        StopUpdate(
            trip_id=trip_update.trip.trip_id,
            route_id=trip_update.trip.route_id,
            start_time=trip_update.trip.start_time,
            arrival_delay=stop_time_update.arrival.delay,
            departure_delay=stop_time_update.departure.delay,
            schedule_relationship=stop_time_update.schedule_relationship,
        )
        for entity in trips.entity
        if (trip_update := entity.trip_update)
        for stop_time_update in trip_update.stop_time_update
        if stop_time_update.stop_id == stop_id
    ]

    return StopInfo(stop_id=stop_id, updates=stop_updates)


@api.get("/routes/{route_id}")
async def get_route_updates(route_id: str) -> list[dict[str, object]]:
    # Fetch trip updates from GTFSRClient
    trips = await GTFSRClient().get_trip_updates()
    # Load static trip data
    static_trips = await load_static_trip_data()

    # Get route info (route_id and route_long_name)
    route_info = await get_route_info(route_id)
    route_id = route_info["route_id"]
    route_long_name = route_info["route_long_name"]

    # Collect trip updates for the specific route
    route_updates: list[dict[str, object]] = []

    for entity in trips.entity:
        if entity.trip_update is not None:
            trip_update = entity.trip_update

            # Ensure trip_update has a trip and trip_id
            if not hasattr(trip_update, "trip") or not hasattr(
                trip_update.trip, "trip_id"
            ):
                continue  # Skip if trip_id is missing

            trip_id = trip_update.trip.trip_id

            # Check if the route_id matches the one provided
            if trip_update.trip.route_id == route_id:
                # Extract real-time stop updates
                realtime_updates = [
                    {
                        "stop_id": stu.stop_id,
                        "arrival_delay": (
                            stu.arrival.delay if hasattr(stu, "arrival") else None
                        ),
                        "departure_delay": (
                            stu.departure.delay if hasattr(stu, "departure") else None
                        ),
                        "schedule_relationship": stu.schedule_relationship,
                    }
                    for stu in trip_update.stop_time_update
                ]

                # Combine static and real-time data for this trip
                if trip_id in static_trips:
                    static_stops = static_trips[trip_id]
                    combined_stops = []
                    for stop in static_stops:
                        # Ensure stop has a stop_id
                        if "stop_id" not in stop:
                            continue  # Skip if stop_id is missing

                        # Find matching real-time update for this stop
                        realtime_update = next(
                            (
                                update
                                for update in realtime_updates
                                if update["stop_id"] == stop["stop_id"]
                            ),
                            None,
                        )
                        if realtime_update:
                            # Add real-time delays to static data
                            stop["arrival_delay"] = realtime_update.get(
                                "arrival_delay", 0
                            )
                            stop["departure_delay"] = realtime_update.get(
                                "departure_delay", 0
                            )
                        combined_stops.append(stop)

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
                else:
                    print(f"Trip ID {trip_id} not found in static data.")

    return route_updates


            # Ensure trip_update has a trip and trip_id
            if not hasattr(trip_update, "trip") or not hasattr(trip_update.trip, "trip_id"):
                continue  # Skip if trip_id is missing

            trip_id = trip_update.trip.trip_id

            # Check if the route_id matches the one provided
            if trip_update.trip.route_id == route_id:
                # Extract real-time stop updates
                realtime_updates = [
                    {
                        "stop_id": stu.stop_id,
                        "arrival_delay": stu.arrival.delay if hasattr(stu, "arrival") else None,
                        "departure_delay": stu.departure.delay if hasattr(stu, "departure") else None,
                        "schedule_relationship": stu.schedule_relationship,
                    }
                    for stu in trip_update.stop_time_update
                ]

                # Combine static and real-time data for this trip
                if trip_id in static_trips:
                    static_stops = static_trips[trip_id]
                    combined_stops = []
                    for stop in static_stops:
                        # Ensure stop has a stop_id
                        if "stop_id" not in stop:
                            continue  # Skip if stop_id is missing

                        # Find matching real-time update for this stop
                        realtime_update = next(
                            (update for update in realtime_updates if update["stop_id"] == stop["stop_id"]),
                            None,
                        )
                        if realtime_update:
                            # Add real-time delays to static data
                            stop["arrival_delay"] = realtime_update.get("arrival_delay", 0)
                            stop["departure_delay"] = realtime_update.get("departure_delay", 0)
                        combined_stops.append(stop)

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
                else:
                    print(f"Trip ID {trip_id} not found in static data.")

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

from fastapi import FastAPI, status, Response
from fastapi.staticfiles import StaticFiles
from google.protobuf.json_format import MessageToJson

from .settings import Settings
from .gtfsr_client.gtfsr_client import GTFSRClient
from .data_loader import *
from .router import api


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
    # General GTFSR Endpoint

    See [here](https://developer.nationaltransport.ie/api-details#api=gtfsr&operation=gtfsr-v2) for more information
    """
    feed = await GTFSRClient().make_gtfsr_request()

    json = MessageToJson(feed)
    print(json)

    return Response(content=json, media_type="application/json")


# TODO: replace with actual endpoint
@api.get("/vehicles")
async def get_vehicles():
    """
    # GTFSR Vehicles Endpoint

    See [here](https://developer.nationaltransport.ie/api-details#api=gtfsr&operation=vehicles) for more information
    """
    vehicles = await GTFSRClient().get_vehicles()

    json = MessageToJson(vehicles)

    return Response(content=json, media_type="application/json")


# TODO: replace with actual endpoint
@api.get("/trips")
async def get_trips():
    """
    # GTFSR Trips Endpoint

    See [here](https://developer.nationaltransport.ie/api-details#api=gtfsr&operation=trips) for more information
    """
    trips = await GTFSRClient().get_trip_updates()

    json = MessageToJson(trips)

    return Response(content=json, media_type="application/json")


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
async def get_stop(stop_id: str) -> dict[str, object]:
    # Fetch trip updates from GTFSRClient
    trips = await GTFSRClient().get_trip_updates()

    # Translates stop_id to offical Atco code
    new_id = await get_atco_code(stop_id)
    stop_id = new_id if not new_id == "Not Found" else stop_id

    stop_info = await load_stop_data(stop_id)

    # Collect trip updates for the specific stop
    stop_updates: list[dict[str, object]] = []

    for entity in trips.entity:
        if entity.trip_update is not None:
            trip_update = entity.trip_update
            stop_time_updates = trip_update.stop_time_update

            # Check if the stop_id is in this trip's stop_time_updates
            for stop_time_update in stop_time_updates:
                if stop_time_update.stop_id == stop_id:
                    stop_updates.append(
                        {
                            "trip_id": trip_update.trip.trip_id,
                            "route_id": trip_update.trip.route_id,
                            "start_time": trip_update.trip.start_time,
                            "arrival_delay": stop_time_update.arrival.delay,
                            "departure_delay": stop_time_update.departure.delay,
                            "schedule_relationship": stop_time_update.schedule_relationship,
                        }
                    )

    if not stop_updates:
        return {
            "stop_id": stop_id,
            "updates": [],
            "message": "No updates found for this stop.",
        }

    return {
        "stop_id": stop_id,
        "PlateCode": stop_info.get("PlateCode"),
        "CommonName": stop_info.get("CommonName"),
        "updates": stop_updates,
    }
    
    
# Endpoint that accepts a stop's atco as input and returns the common name of that stop
@api.get("/stop_name/{name}")
async def get_stop(name: str) -> str:
    return await atco_to_stop_name(name)
    
    
@api.get("/routes/{route_id}")
async def get_route_updates(route_id: str) -> list[dict[str, object]]:
    # Fetch trip updates from GTFSRClient
    trips = await GTFSRClient().get_trip_updates()
    static_trips = await load_static_trip_data()  # Load static trip data
    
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
    
app.include_router(api)

app.mount(
    "/", StaticFiles(directory=Settings().FRONTEND_SITE_DIR, html=True), name="site"
)

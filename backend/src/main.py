from fastapi import FastAPI, status
from fastapi import Response
from google.protobuf.json_format import MessageToJson
from .gtfsr_client.gtfsr_client import GTFSRClient
from .router import api
import json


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


app.include_router(api)

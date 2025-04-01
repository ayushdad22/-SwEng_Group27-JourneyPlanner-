import requests
from datetime import datetime
from ..settings import Settings
from ..database_query import *


def time_to_seconds_since_midnight(time_str):
    dt = datetime.fromisoformat(time_str.replace("Z", "+00:00"))  # Ensure UTC format
    return dt.hour * 3600 + dt.minute * 60 + dt.second


async def get_public_transport_route(start_point, end_point, departure_time, _db):
    """
    Get public transport route details along with GTFS route information.
    """
    settings = Settings()
    base_url = settings.GRAPHHOPPER_URL
    key = settings.GRAPHHOPPER_KEY

    response = requests.get(
        f"{base_url}/route-pt",
        params={
            "point": [start_point, end_point],
            "pt.earliest_departure_time": departure_time,
            "profile": "pt",
            "key": key,
        },
    )

    response = response.json()
    if "paths" not in response or not response["paths"]:
        return {"error": "No route found"}

    route = response["paths"][0]
    route_data = {
        "total_distance_walked": route["distance"],
        "total_time_seconds": route["time"] / 1000,  # Convert ms to s
        "total_transfers": route.get("transfers", 0),
        "legs": [],
    }

    # Connect to the GTFS database

    for leg in route["legs"]:
        departure_time_str = leg["departure_time"]
        arrival_time_str = leg["arrival_time"]

        departure_time_dt = datetime.strptime(
            departure_time_str.split("+")[0], "%Y-%m-%dT%H:%M:%S.%f"
        )
        arrival_time_dt = datetime.strptime(
            arrival_time_str.split("+")[0], "%Y-%m-%dT%H:%M:%S.%f"
        )

        duration_seconds = (arrival_time_dt - departure_time_dt).total_seconds()
        leg_info = {
            "type": leg["type"],
            "distance_meters": leg["distance"],
            "departure_time": departure_time_str,
            "arrival_time": arrival_time_str,
            "duration_seconds": duration_seconds,
            "route": [],
            "instructions": [],
            "stops": [],
            "coordinates": [],
        }

        if "points" in leg:
            leg_info["coordinates"] = leg["points"]["coordinates"]
        elif "geometry" in leg and "coordinates" in leg["geometry"]:
            leg_info["coordinates"] = leg["geometry"]["coordinates"]

        # Extract instructions
        if "instructions" in leg:
            for instruction in leg["instructions"]:
                leg_info["instructions"].append(
                    {
                        "text": instruction["text"],
                        "street_name": instruction.get("street_name", "No street name"),
                    }
                )

        # Extract stops for public transport legs
        if leg["type"] == "pt" and leg.get("stops"):
            first_stop = leg["stops"][0]
            stop_name = first_stop.get("stop_name", "Unknown Stop")
            stop_time = first_stop.get("time")

            if stop_time is None:
                stop_time = leg.get("departure_time")
                print(stop_time)

            # Convert time to seconds since midnight
            stop_seconds = time_to_seconds_since_midnight(stop_time)

            cursor = _db.cursor()
            cursor.execute(
                "SELECT stop_id FROM stop_details WHERE common_name = ?", (stop_name,)
            )
            stop_result = cursor.fetchone()
            cursor.close()

            for stop in leg.get("stops", []):
                stop_time = stop.get(
                    "departure_time", stop.get("arrival_time", "Unknown time")
                )
                leg_info["stops"].append(
                    {"stop_name": stop["stop_name"], "time": stop_time}
                )

            if stop_result:
                stop_id = stop_result[0]

                # Find the route based on stop_id and time
                gtfs_result = get_next_trips_for_stop(_db, stop_id, stop_seconds)
                if gtfs_result:
                    (
                        trip_id,
                        route_id,
                        route_short_name,
                        route_long_name,
                        direction_id,
                        *_,
                    ) = gtfs_result[0]
                    leg_info["route"] = [
                        {
                            "route_id": route_id,
                            "route_short_name": route_short_name,
                            "route_long_name": route_long_name,
                        }
                    ]

        route_data["legs"].append(leg_info)

    return route_data

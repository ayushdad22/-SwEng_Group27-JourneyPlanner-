import httpx
from datetime import datetime

from ..settings import Settings


async def get_public_transport_route(start_point, end_point, departure_time):
    settings = Settings()

    base_url = settings.GRAPHHOPPER_URL
    key = settings.GRAPHHOPPER_KEY

    async with httpx.AsyncClient() as client:
        response = await client.get(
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
        "total_distance_walked": route["distance"],  # meters
        "total_time_seconds": route["time"] / 1000,  # Convert ms to s
        "total_transfers": route.get("transfers", 0),
        "coordinates": [],
        "legs": [],
    }

    # Extract coordinates
    if "points" in route:
        route_data["coordinates"] = route["points"]["coordinates"]
    elif "snapped_waypoints" in route:
        route_data["coordinates"] = route["snapped_waypoints"]["coordinates"]

    # Extract legs
    for leg in route["legs"]:
        departure_time_str = leg["departure_time"]
        arrival_time_str = leg["arrival_time"]

        # Convert times to datetime objects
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
            "instructions": [],
            "stops": [],
        }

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
        if leg["type"] == "pt":
            for stop in leg.get("stops", []):
                stop_time = stop.get(
                    "departure_time", stop.get("arrival_time", "Unknown time")
                )
                leg_info["stops"].append(
                    {"stop_name": stop["stop_name"], "time": stop_time}
                )

        route_data["legs"].append(leg_info)

    return route_data


# Example usage
# start_point = "53.3466407, -6.292033"
# end_point = "53.34717749290408, -6.258690138244106"
# departure_time = "2025-03-17T17:12:00Z"
# route_info = get_public_transport_route(start_point, end_point, departure_time)
# print(route_info)

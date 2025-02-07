from fastapi import FastAPI
from fastapi import Response
from google.protobuf.json_format import MessageToJson
from .gtfsr_client.gtfsr_client import GTFSRClient
from .router import api


app = FastAPI()


# TODO: these endpoints are temporary ones put in place to allow testing the cache
# The actual endpoints should isolate exactly what parts of the gtfsr api we plan to use and have nothing else open to querying
# Once someone is working on it you'll want to expand from here using the api exposed by `GTFSRClient`


# TODO: replace with actual endpoint
@api.get("/hello-world")
async def hello_world():
    """
    # Hello World Endpoint

    Responds simply with "Hello World" to
    see if the server functions correctly
    """

    return {"message": "Hello World"}


# TODO: replace with actual endpoint
@api.get("/gtfsr")
async def get_gtfsr(query: str):
    """
    # General GTFSR Endpoint

    See [here](https://developer.nationaltransport.ie/api-details#api=gtfsr&operation=gtfsr-v2) for more information
    """
    feed = await GTFSRClient().make_gtfsr_request(query)

    json = MessageToJson(feed)

    return Response(content=json, media_type="application/json")


# TODO: replace with actual endpoint
@api.get("/vehicles")
async def get_vehicles(query: str):
    """
    # GTFSR Vehicles Endpoint

    See [here](https://developer.nationaltransport.ie/api-details#api=gtfsr&operation=vehicles) for more information
    """
    vehicles = await GTFSRClient().get_vehicles(query)

    json = MessageToJson(vehicles)

    return Response(content=json, media_type="application/json")


# TODO: replace with actual endpoint
@api.get("/trips")
async def get_trips(query: str):
    """
    # GTFSR Trips Endpoint

    See [here](https://developer.nationaltransport.ie/api-details#api=gtfsr&operation=trips) for more information
    """
    trips = await GTFSRClient().get_trip_updates(query)

    json = MessageToJson(trips)

    return Response(content=json, media_type="application/json")


app.include_router(api)

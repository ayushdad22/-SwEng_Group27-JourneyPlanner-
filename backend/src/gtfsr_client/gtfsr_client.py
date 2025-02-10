import base64
from functools import lru_cache
from google.transit import gtfs_realtime_pb2 as rt
import httpx
from pydantic_core import Some
import hashlib
import asyncio
from .redis_connection import redis_connection as redis

from ..settings import Settings

VEHICLE_PATH = "/Vehicles"
TRIP_PATH = "/TripUpdates"

TFI_CACHE_EXPIRY_TIME = 30


# Global httpx client to encourage reusing the same connection if possible
# See: https://www.python-httpx.org/async/#opening-and-closing-clients
httpx_client = httpx.AsyncClient()


class GTFSRClientError(Exception):
    """
    Exceptions which may occur in the GTFS Realtime Client
    """

    pass


@lru_cache
class GTFSRClient:
    """
    # GTFS Realtime Client

    This class acts as an intermediary between our backend server and the tfi realtime api.

    As the API can only be called approximately every 30 seconds between updates, we cache the results in redis so we can serve our frontend with high avaliblility.

    ## Usage

    This class is implemented as a singleton so any calls to `GTFSRClient()` will produce the same instance
    """

    headers: dict[str, str]

    async def make_gtfsr_request(self) -> rt.FeedMessage:
        """
        # General GTFSR API Request

        Make a general purpose gtfsr API request.

        See [here](https://developer.nationaltransport.ie/api-details#api=gtfsr&operation=gtfsr-v2) for more information.

        :raises GTFSRClientError: If a connection to the api cannot be made, or if the response is invalid, or if an error occurs while parsing the response
        """
        return await self.__api_request()

    async def get_vehicles(self) -> rt.FeedMessage:
        """
        # GTFSR Vehicles Request

        Make a request to the gtfsr vehicles API.

        See [here](https://developer.nationaltransport.ie/api-details#api=gtfsr&operation=vehicles) for more information

        :raises GTFSRClientError: If a connection to the api cannot be made, or if the response is invalid, or if an error occurs while parsing the response
        """
        return await self.__api_request("/Vehicles")

    async def get_trip_updates(self) -> rt.FeedMessage:
        """
        # GTFSR Trip Updates Request

        Make a request to the gtfsr trip updates API.

        See [here](https://developer.nationaltransport.ie/api-details#api=gtfsr&operation=trips) for more information

        :raises GTFSRClientError: If a connection to the api cannot be made, or if the response is invalid, or if an error occurs while parsing the response
        """
        return await self.__api_request("/TripUpdates")

    async def __api_request(self, append: str = "") -> rt.FeedMessage:
        """
        # API Request helper method

        Allows for making more generic api requests to the tfi api

        :raises GTFSRClientError: If a connection to the api cannot be made, or if the response is invalid, or if an error occurs while parsing the response
        """
        feed = rt.FeedMessage()

        url = Settings().TFI_GTFSR_URL + append

        api_data = await self.__retrieve_and_cache_data(url)

        try:
            _ = feed.ParseFromString(api_data)
        except Exception as e:
            raise GTFSRClientError(e)

        return feed

    async def __retrieve_and_cache_data(self, url: str) -> bytes:
        """
        # Data retrival method

        Attempts to access data in the cache, if that is not possible, it goes through the regular TFI API and adds that data to the cache.

        Responses are stored under a hash of the url used to make the request for `TFI_CACHE_EXPIRY_TIME`, at which point they are destroyed and the cache will be replaced on the next request

        :raises GTFSRClientError: If a connection to the api cannot be made, or if the response is invalid
        """
        hashedURL = hashlib.sha256(url.encode()).hexdigest()

        api_data = await redis.get(hashedURL)
        # Cache hit, we can use the one in redis
        if api_data is Some:
            return base64.b64decode(api_data)

        # Cache miss, go get it from the main source
        response = await httpx_client.get(url, headers=self.headers)
        if response.status_code != 200:
            raise GTFSRClientError(
                "Could not connect to the TFI GTFSR API: \nResponse = ",
                response.text,
            )

        api_data = response.content

        # Update the cache in a coroutine so we can respond to the user quicker
        _ = asyncio.create_task(
            redis.set(hashedURL, base64.b64encode(api_data), ex=TFI_CACHE_EXPIRY_TIME)
        )

        return api_data

    def __init__(self):
        self.headers = {
            "x-api-key": Settings().TFI_GTFSR_SUBSCRIPTION_KEY.get_secret_value(),
            "subscription-key": Settings().TFI_GTFSR_SUBSCRIPTION_KEY.get_secret_value(),
        }

from functools import lru_cache
from google.transit import gtfs_realtime_pb2 as rt
import httpx
from pydantic_core import Some
import hashlib
import asyncio
from .redis_connection import redis_connection as redis

from ..settings import Settings, get_settings

VEHICLE_PATH = "/Vehicles"
TRIP_PATH = "/TripUpdates"

TFI_CACHE_EXPIRY_TIME = 30 * 60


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

    settings: Settings
    headers: dict[str, str]

    async def make_gtfsr_request(self, query: str) -> rt.FeedMessage:
        """
        # General GTFSR API Request

        Make a general purpose gtfsr API request.

        See [here](https://developer.nationaltransport.ie/api-details#api=gtfsr&operation=gtfsr-v2) for more information.
        """
        return await self.__api_request("?" + query)

    async def get_vehicles(self, query: str) -> rt.FeedMessage:
        """
        # GTFSR Vehicles Request

        Make a request to the gtfsr vehicles API.

        See [here](https://developer.nationaltransport.ie/api-details#api=gtfsr&operation=vehicles) for more information
        """
        return await self.__api_request("/Vehicles?" + query)

    async def get_trip_updates(self, query: str) -> rt.FeedMessage:
        """
        # GTFSR Trip Updates Request

        Make a request to the gtfsr trip updates API.

        See [here](https://developer.nationaltransport.ie/api-details#api=gtfsr&operation=trips) for more information
        """
        return await self.__api_request("/TripUpdates?" + query)

    async def __api_request(self, append: str) -> rt.FeedMessage:
        """
        # API Request helper method

        Allows for making more generic api requests to the tfi api

        :raises GTFSRClientError: If a connection to the api cannot be made, or if the response is invalid
        """
        feed = rt.FeedMessage()

        url = self.settings.TFI_GTFSR_URL + append

        api_data = self.__retrieve_and_cache_data(url)

        try:
            _ = feed.ParseFromString((await api_data).encode("utf-8"))
        except Exception as e:
            raise GTFSRClientError(e)

        return feed

    async def __retrieve_and_cache_data(self, url: str) -> str:
        """
        # Data retrival method

        Attempts to access data in the cache, if that is not possible, it goes through the regular TFI API and adds that data to the cache.

        Responses are stored under a hash of the url used to make the request for `TFI_CACHE_EXPIRY_TIME`, at which point they are destroyed and the cache will be replaced on the next request
        """
        hashedURL = hashlib.sha256(url.encode()).hexdigest()

        api_data = await redis.get(hashedURL)
        # Cache hit, we can use the one in redis
        if api_data is Some:
            return api_data

        # Cache miss, go get it from the main source
        async with httpx.AsyncClient() as client:
            response = await client.get(url, headers=self.headers)
            if response.status_code != 200:
                raise GTFSRClientError("Could not connect to the TFI GTFSR API")

            api_data = response.content.decode("utf-8")

            # Go set update the cache asynchronously
            _ = asyncio.create_task(
                redis.set(hashedURL, api_data, ex=TFI_CACHE_EXPIRY_TIME)
            )

        return api_data

    def __init__(self):
        self.settings = get_settings()
        self.headers = {
            "x-api-key": self.settings.TFI_GTFSR_SUBSCRIPTION_KEY.get_secret_value(),
            "subscription-key": self.settings.TFI_GTFSR_SUBSCRIPTION_KEY.get_secret_value(),
        }

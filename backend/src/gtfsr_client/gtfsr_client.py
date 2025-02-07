from functools import lru_cache
from google.transit import gtfs_realtime_pb2 as rt
import requests

from ..settings import Settings, get_settings

VEHICLE_PATH = "/Vehicles"
TRIP_PATH = "/TripUpdates"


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

    def make_gtfsr_request(self, query: str) -> rt.FeedMessage:
        """
        # General GTFSR API Request

        Make a general purpose gtfsr API request.

        See [here](https://developer.nationaltransport.ie/api-details#api=gtfsr&operation=gtfsr-v2) for more information.
        """
        return self.__api_request("?" + query)

    def get_vehicles(self, query: str) -> rt.FeedMessage:
        """
        # GTFSR Vehicles Request

        Make a request to the gtfsr vehicles API.

        See [here](https://developer.nationaltransport.ie/api-details#api=gtfsr&operation=vehicles) for more information
        """
        return self.__api_request("/Vehicles?" + query)

    def get_trip_updates(self, query: str) -> rt.FeedMessage:
        """
        # GTFSR Trip Updates Request

        Make a request to the gtfsr trip updates API.

        See [here](https://developer.nationaltransport.ie/api-details#api=gtfsr&operation=trips) for more information
        """
        return self.__api_request("/TripUpdates?" + query)

    def __api_request(self, append: str) -> rt.FeedMessage:
        """
        # API Request helper method

        Allows for making more generic api requests to the tfi api

        :raises GTFSRClientError: If a connection to the api cannot be made, or if the response is invalid
        """
        feed = rt.FeedMessage()

        url = self.settings.TFI_GTFSR_URL + append

        response = requests.get(url, headers=self.headers)
        if response.status_code != 200:
            raise GTFSRClientError("Could not connect to the TFI GTFSR API")

        try:
            _ = feed.ParseFromString(response.content)
        except Exception as e:
            raise GTFSRClientError(e)

        return feed

    def __init__(self):
        self.settings = get_settings()
        self.headers = {
            "x-api-key": self.settings.TFI_GTFSR_SUBSCRIPTION_KEY.get_secret_value(),
            "subscription-key": self.settings.TFI_GTFSR_SUBSCRIPTION_KEY.get_secret_value(),
        }

from typing import Annotated
from fastapi import Depends
from google.transit import gtfs_realtime_pb2
import requests

from ..router import api
from ..settings import Settings, get_settings


@api.get("/feed")
async def get_trip_update_feed(
    settings: Annotated[Settings, Depends(get_settings)],
):
    print("url + ", settings.TFI_GTFSR_URL)

    feed = gtfs_realtime_pb2.FeedMessage()

    url = settings.TFI_GTFSR_URL

    headers = {"Authorization": settings.TFI_GTFSR_API_KEY.get_secret_value()}

    response = requests.get(url, headers=headers)

    feed.ParseFromString(response.content)

    return {"entities": feed.entity}

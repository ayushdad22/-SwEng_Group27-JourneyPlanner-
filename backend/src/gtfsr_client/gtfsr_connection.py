from google.transit import gtfs_realtime_pb2
import requests
from backend.src.settings import get_settings


feed = gtfs_realtime_pb2.FeedMessage()
response = requests.get(get_settings())
feed.ParseFromString(response.content)
for entity in feed.entity:
    if entity.HasField("trip_update"):
        print(entity.trip_update)

from typing import Optional
from pydantic import BaseModel as PydanticBaseModel, field_validator
from google.transit.gtfs_realtime_pb2 import TripUpdate


ScheduleRelationship = TripUpdate.StopTimeUpdate.ScheduleRelationship


class BaseModel(PydanticBaseModel):
    class Config:
        arbitrary_types_allowed: bool = True


class StopUpdate(BaseModel):
    """
    Individual updates for a stop
    """

    trip_id: str = ""
    route_id: str = ""
    start_time: str = ""
    arrival_delay: int = 0
    departure_delay: int = 0
    schedule_relationship: ScheduleRelationship
    direction: Optional[str] = None

    @field_validator("schedule_relationship", mode="before")
    @classmethod
    def cast_schedule_relationship(cls, v: int):
        return v


class StopInfo(BaseModel):
    """
    The information returned by this API about a particular stop
    """

    stop_id: str = ""
    updates: list[StopUpdate] = []
    message: str = ""

import json
from pydantic import BaseModel
from .connections import httpx
from .settings import Settings

PLACES_URL = "https://maps.googleapis.com/maps/api/place"


class Prediction(BaseModel):
    description: str
    place_id: str


class AutocompleteResult(BaseModel):
    status: str
    predictions: list[Prediction]


class Location(BaseModel):
    lat: float
    lng: float


class Geometry(BaseModel):
    location: Location


class Result(BaseModel):
    geometry: Geometry


class DetailsResult(BaseModel):
    status: str
    result: Result


async def mkPlacesAutocompleteRequest(input: str) -> AutocompleteResult:
    """
    Make a request to the google places autocomplete API
    """

    res = await httpx.get(
        f"{PLACES_URL}/autocomplete/json",
        params={
            "input": input,
            "key": Settings().PLACES_KEY,
        },
    )

    return AutocompleteResult.model_validate(res.json())


async def mkPlacesLatLonRequest(place_id: str) -> DetailsResult:
    """
    Make a request to the google places lat lon finder API
    """

    res = await httpx.get(
        f"{PLACES_URL}/details/json",
        params={
            "place_id": place_id,
            "key": Settings().PLACES_KEY,
        },
    )

    return DetailsResult.model_validate(res.json())

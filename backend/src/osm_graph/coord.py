from math import sqrt, sin, cos, asin
from pydantic import BaseModel

# The diameter of the earth (in km) for latitude/longitiude distance
EARTH_RADIUS = 6371


class Coord(BaseModel):
    """
    # Coordinates

    Stores coordinates in a latitude and longitiude format and provides convenience methods for operating on them
    """

    lat: float
    lon: float

    def haversine_distance(self, other: "Coord") -> float:
        """
        # Haversine Distance

        The [Haversince Distance Formula](https://en.wikipedia.org/wiki/Haversine_formula) allows for finding the distance between two latitude and longitude points on a sphere.
        """
        dlat = other.lat - self.lat
        dlon = other.lon - self.lon

        a = sin(dlat / 2) ** 2 + cos(self.lat) * cos(other.lat) * sin(dlon / 2) ** 2
        c = 2 * asin(sqrt(a))
        r = EARTH_RADIUS

        return c * r

from math import pi, sqrt, cos, asin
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

    def node_link_json(self) -> dict[str, str]:
        return {"lat": str(self.lat), "lon": str(self.lon)}

    def haversine_distance(self, other: "Coord") -> float:
        """
        # Haversine Distance

        The [Haversince Distance Formula](https://en.wikipedia.org/wiki/Haversine_formula) allows for finding the distance between two latitude and longitude points on a sphere.

        Result is returned in kilometers.
        """
        p = pi / 180

        a = (
            0.5
            - cos((other.lat - self.lat) * p) / 2
            + cos(self.lat * p)
            * cos(other.lat * p)
            * (1 - cos((other.lon - self.lon) * p))
            / 2
        )
        return 2 * EARTH_RADIUS * asin(sqrt(a))

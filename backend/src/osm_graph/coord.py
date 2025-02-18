from math import sqrt, sin, cos, asin
import json

# The diameter of the earth (in km) for latitude/longitiude distance
EARTH_RADIUS = 6371


class Coord:
    """
    # Coordinates

    Stores coordinates in a latitude and longitiude format and provides convenience methods for operating on them
    """

    lat: float
    lon: float

    def __init__(self, lat: float, lon: float):
        self.lat = lat
        self.lon = lon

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


class CoordList:
    """
    # Coordinates List

    Provides convenience functions for working with lists of coordinates.

    Deliberately does not inherit from list so that the strategy pattern can be implemented via duck typing instead.
    """

    values: list[Coord]

    def __init__(self, values: list[Coord] | None = None):
        if values is None:
            self.values = []
        else:
            self.values = values

    def __getitem__(self, index: int) -> Coord:
        return self.values[index]

    def __setitem__(self, index: int, value: Coord):
        self[index] = value

    def closest_to(self, coord: Coord) -> Coord | None:
        """
        # Find Closest Coordinates

        Finds the nearest `Coord` distance wise that exists in the list.

        Returns `None` if the list is empty.
        """
        if not self.values:
            return None

        return min(self.values, key=lambda n: n.haversine_distance(coord))

    def serialize_into_str(self) -> str:
        """
        Serialize the coord list into a json string
        """
        return json.dumps(self.values)

    @staticmethod
    def deserialize_from_str(input: str) -> "CoordList":
        """
        Deserialize the coord list from a json string
        """
        return CoordList(json.loads(input))

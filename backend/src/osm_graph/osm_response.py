from enum import Enum
from .coord import CoordList


class OSMResponseType(Enum):
    """
    # Open Street Maps Response Type

    Enum representing the specification of an Open Street Maps response classification for a given Element
    """

    WAY = "way"
    NODE = "node"


class OSMResponseElement:
    """
    # Open Street Maps Response Element

    Class representing an element returned in an Open Street Maps response
    """

    type: OSMResponseType
    id: int
    lat: float
    lon: float

    nodes: CoordList

    def __init__(
        self,
        type: OSMResponseType,
        id: int,
        lat: float,
        lon: float,
        nodes: CoordList,
    ):
        self.type = type
        self.id = id
        self.lat = lat
        self.lon = lon
        self.nodes = nodes


class OSMResponse:
    """
    # Open Street Maps Response

    The full response data from the Open Street Maps API
    """

    elements: list[OSMResponseElement]

    def __init__(self, elements: list[OSMResponseElement]):
        self.elements = elements

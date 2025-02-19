from enum import Enum
from typing import Union
from pydantic import BaseModel
import rustworkx as rx

from .coord import Coord

# Type annotations unfortunately not supported
# This is the indended type of the graph used here
# CoordGraph: typing.TypeAlias = rx.PyDiGraph[Coord, float]


class OSMResponseType(Enum):
    """
    # Open Street Maps Response Type

    Enum representing the specification of an Open Street Maps response classification for a given Element
    """

    WAY = "way"
    NODE = "node"


class OSMWay(BaseModel):
    """
    # Open Street Maps Way

    Type representing an open street maps way, which is a list of node ids in a path
    """

    id: int
    nodes: list[int]


class OSMNode(BaseModel):
    """
    # Open Street Maps Node

    Type representing an open street maps position node
    """

    id: int
    lat: float
    lon: float


class OSMResponse(BaseModel):
    """
    # Open Street Maps Response

    The full response data from the Open Street Maps API
    """

    elements: list[OSMWay | OSMNode]

    def create_graph(self) -> rx.PyDiGraph:
        """
        # Create `rx.PyDiGraph`

        Builds a `rx.PyDiGraph` from the information in the `OSMResponse`
        """
        graph = rx.PyDiGraph()
        node_index_map: dict[int, int] = {}

        for element in self.elements:
            if isinstance(element, OSMNode):
                node_idx = graph.add_node(Coord(lat=element.lat, lon=element.lon))
                node_index_map[element.id] = node_idx

        for element in self.elements:
            if isinstance(element, OSMWay):
                node_ids = element.nodes

                for id in range(len(node_ids) - 1):
                    if (
                        node_ids[id] in node_index_map
                        and node_ids[id + 1] in node_index_map
                    ):
                        idx1 = node_index_map[node_ids[id]]
                        idx2 = node_index_map[node_ids[id + 1]]

                        coord1 = graph[idx1]
                        coord2 = graph[idx2]

                        distance = coord1.haversine_distance(coord2)
                        _ = graph.add_edge(idx1, idx2, distance)

        return graph

import asyncio
from enum import Enum
from functools import lru_cache
from networkx.readwrite import json_graph
import json
import time
import networkx as nx
from ..connections import redis, httpx
from geopy.distance import geodesic

# The url to make OSM requests to
OSM_OVERPASS_URL = "https://overpass-api.de/api/interpreter"

# OSM Query representing the viewport over the greater dublin area
DUBLIN_QUERY = """
    [out:json][timeout:25];
    (
      way["highway"](53.30,-6.40,53.40,-6.20);
    );
    out body;
    >;
    out skel qt;
"""

# The amount of time to keep the cached data in redis
CACHE_DURATION = 3600

# Keys to use for storing data in redis
GRAPH_KEY = "OSM_graph"
NODES_KEY = "OSM_nodes"
LAST_UPDATED_KEY = "OSM_last_updated"

Coord = tuple[float, float]
CoordGraph = nx.Graph


class OSMGraphException(Exception):
    """
    Exceptions which may occur in the OSMGraph
    """

    pass


class OSMResponseType(Enum):
    WAY = "way"
    NODE = "node"


class OSMResponseElement:
    type: OSMResponseType
    id: int
    lat: float
    lon: float

    nodes: list[Coord]

    def __init__(
        self,
        type: OSMResponseType,
        id: int,
        lat: float,
        lon: float,
        nodes: list[Coord],
    ):
        self.type = type
        self.id = id
        self.lat = lat
        self.lon = lon
        self.nodes = nodes


class OSMResponseData:
    elements: list[OSMResponseElement]

    def __init__(self, elements: list[OSMResponseElement]):
        self.elements = elements


@lru_cache
class OSMGraph:
    def __init__(self):
        """
        # OSM Graph Constructor

        Returns the cache singleton and starts a daemon to peridodically refresh the OSM Graph
        """
        _ = asyncio.create_task(self.__refresh_cache_daemon())

    def __serialize_graph(self, graph: CoordGraph) -> str:
        """
        Serialize the graph into a json string
        """
        data = json_graph.node_link_data(graph)
        return json.dumps(data)

    def __deserialize_graph(self, graph_str: str) -> CoordGraph:
        """
        Deserialize the graph from a json string
        """
        data = json.loads(graph_str)
        return json_graph.node_link_graph(data)

    def __serialize_nodes(self, nodes: list[Coord]) -> str:
        """
        Serialize the graph's nodes into a json string
        """
        return json.dumps(nodes)

    def __deserialize_nodes(self, nodes_str: str) -> list[Coord]:
        """
        Deserialize the graph's nodes into a json string
        """

        data: list[Coord] = json.loads(nodes_str)
        return data

    def __build_graph(
        self, osm_data: OSMResponseData
    ) -> tuple[CoordGraph, list[Coord]]:
        graph = CoordGraph()
        nodes: list[Coord] = []

        for element in osm_data.elements:
            if element.type == OSMResponseType.NODE:
                nodes[element.id] = (element.lat, element.lon)

        for element in osm_data.elements:
            if element.type == OSMResponseType.WAY:
                node_ids = element.nodes
                for i in range(len(node_ids) - 1):
                    if node_ids[i] in nodes and node_ids[i + 1] in nodes:
                        coord1 = nodes[i]
                        coord2 = nodes[i + 1]

                        distance: float = geodesic(coord1, coord2).meters

                        graph.add_edge(node_ids[i], node_ids[i + 1], weight=distance)

        return graph, nodes

    async def __fetch_osm_data(self):
        """
        Fetch open street map data from `OSM_OVERPASS_URL`
        """

        query = """
        [out:json][timeout:25];
        (
          way["highway"](53.30,-6.40,53.40,-6.20);
        );
        out body;
        >;
        out skel qt;
        """
        response = await httpx.get(OSM_OVERPASS_URL, params={"data": query})
        if response.status_code != 200:
            raise OSMGraphException(
                "Could not connect to the OSM Street Maps API: \nResponse = ",
                response.text,
            )

        return response.json()

    async def __refresh_cache_daemon(self):
        """
        # Refresh Task Daemon

        Uses the current coroutine as a daemon to periodically fetch open street maps data and place it in redis
        """
        while True:
            try:
                osm_data = await self.__fetch_osm_data()
                G, nodes = self.__build_graph(osm_data)

                # Set redis in parallel
                _ = await asyncio.gather(
                    redis.set(GRAPH_KEY, self.__serialize_graph(G)),
                    redis.set(NODES_KEY, self.__serialize_nodes(nodes)),
                    redis.set(LAST_UPDATED_KEY, json.dumps(time.time())),
                )

            except Exception as e:
                print("Failed to refresh cache:", e)

            time.sleep(CACHE_DURATION)

    async def find_path(
        self, start_lat: float, start_lon: float, goal_lat: float, goal_lon: float
    ) -> list[Coord]:
        """
        # Path Find

        Find the shortest path between two latitudes and longitudes
        """
        graph_data, nodes_data = await asyncio.gather(
            redis.get(GRAPH_KEY), redis.get(NODES_KEY)
        )

        if graph_data is None:
            raise OSMGraphException("OSM Graph Error: No OSM graph data exists")

        if nodes_data is None:
            raise OSMGraphException("OSM Graph Error: No OSM node data exists")

        graph = self.__deserialize_graph(graph_data)
        nodes = self.__deserialize_nodes(nodes_data)

        def closest_node(lat: float, lon: float):
            return min(nodes, key=lambda n: geodesic((lat, lon), nodes[n]).meters)

        start_node = closest_node(start_lat, start_lon)
        goal_node = closest_node(goal_lat, goal_lon)

        try:
            path: list[Coord] = nx.astar_path(
                graph, start_node, goal_node, weight="weight"
            )

            return path
        except Exception as e:
            raise OSMGraphException(
                "OSM Graph Error: No path could be found \nReason: ", e
            )

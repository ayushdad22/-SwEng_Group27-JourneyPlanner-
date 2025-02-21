import asyncio
from functools import lru_cache
import rustworkx as rx

from ..connections import redis, httpx

from .coord import Coord
from .exception import OSMGraphException
from .osm_response import OSMResponse

# The url to make OSM requests to
OSM_OVERPASS_URL = "https://overpass-api.de/api/interpreter"

# OSM Query representing the viewport over the greater dublin area
# Only accesses major roads because buses do not drive down others
DUBLIN_QUERY = """
[out:json][timeout:25];
(
  way["highway"~"motorway|primary|secondary"](53.1,-6.6,53.5,-6.0);
);
(._; >;);
out skel qt;
"""

# The amount of time to keep the cached data in redis
CACHE_DURATION = 36000

# Keys to use for storing data in redis
GRAPH_KEY = "OSM_graph"

# Type annotations unfortunately not supported
# This is the indended type of the graph used here
# CoordGraph: typing.TypeAlias = rx.PyDiGraph[Coord, float]


@lru_cache
class OSMGraph:
    async def __serialize_and_upload_graph(self, graph: rx.PyDiGraph):
        """
        Write the graph to a json string and upload to redis
        """
        json = rx.digraph_node_link_json(
            graph,
            node_attrs=lambda n: n.node_link_json(),
            edge_attrs=lambda e: {"weight": str(e)},
        )

        if not json:
            raise OSMGraphException(
                "OSM Graph Error: Could not serialize graph to upload to redis"
            )

        await redis.set(GRAPH_KEY, json, ex=CACHE_DURATION)

    async def __retrieve_and_cache_data(self) -> rx.PyDiGraph:
        """
        # Data retrival method

        Attempts to access data in the cache, if that is not possible, it goes through the regular OSM API and adds that data to the cache.

        The graph is then parsed from the JSON response.

        :raises OSMGraphException: If a connection to the api cannot be made, or if the response is invalid
        """
        data: str | None = await redis.get(GRAPH_KEY)

        # Cache hit, we can use the graph in redis
        if data is not None:
            return rx.parse_node_link_json(
                data,
                node_attrs=lambda n: Coord.model_validate(n),
                edge_attrs=lambda e: float(e["weight"]),
            )

        # Cache miss, go get it from the main source
        response = await httpx.get(OSM_OVERPASS_URL, params={"data": DUBLIN_QUERY})
        if response.status_code != 200:
            raise OSMGraphException(
                "OSM Graph Error: Could not connect to the OSM Street Maps API: \nResponse = ",
                response.text,
            )

        # Attempt to parse the JSON response
        data = response.json()
        if data is None:
            raise OSMGraphException(
                "OSM Graph Error: Could not parse OSM data json response",
                response.text,
            )

        # Produce a graph from the OSMResponse
        model = OSMResponse.model_validate(data)
        graph = model.create_graph()

        # Update the cache in a coroutine so we can respond to the user quicker
        _ = asyncio.create_task(self.__serialize_and_upload_graph(graph))

        return graph

    def __get_index_of_closest_node(self, graph: rx.PyDiGraph, coord: Coord) -> int:
        """
        # Closest Point Finder

        Finds the closest point on the internal graph by `Coord.haversine_distance` to the input
        """
        # Find the index of the smallest haversine distance of a node to a point
        index, _ = min(
            zip(graph.node_indexes(), graph.nodes()),
            key=lambda c: c[1].haversine_distance(coord),
        )

        return index

    async def find_path(self, start: Coord, goal: Coord) -> list[Coord]:
        """
        # Path Find

        Find the shortest path between two latitudes and longitudes
        """
        graph = await self.__retrieve_and_cache_data()

        # Find nodes that actually exists for `start` and `goal`
        start_idx = self.__get_index_of_closest_node(graph, start)
        goal_idx = self.__get_index_of_closest_node(graph, goal)

        print("start_idx: ", start_idx)
        print("goal_idx: ", goal_idx)

        try:
            # Try find the shortest path between `start` and `goal` with `Coord.haversine_distance`
            indices = rx.digraph_astar_shortest_path(
                graph,
                start_idx,
                lambda node: node == graph[goal_idx],
                lambda edge_weight: edge_weight,
                lambda coord: coord.haversine_distance(graph[goal_idx]),
            )

            for idx in indices:
                print("returning indices: ", idx)

            nodes = graph.nodes()

            return [nodes[idx] for idx in indices]

        except Exception as e:
            raise OSMGraphException(
                "OSM Graph Error: No path could be found \nReason: ", e
            )

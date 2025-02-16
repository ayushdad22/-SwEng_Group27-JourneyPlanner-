from fastapi.responses import JSONResponse
from networkx.readwrite import json_graph
import json
import threading
import time
import networkx as nx
from geopy.distance import geodesic
import httpx

OSM_OVERPASS_URL = "https://overpass-api.de/api/interpreter"
CACHE_DURATION = 3600


class OSMGraphCache:
    def __init__(
        self,
        redis_connection,
        osm_overpass_url=OSM_OVERPASS_URL,
        cache_duration=CACHE_DURATION,
    ):
        self.redis_connection = redis_connection
        self.osm_overpass_url = osm_overpass_url
        self.cache_duration = cache_duration

    def serialize_graph(self, G: nx.Graph) -> str:

        data = json_graph.node_link_data(G)
        return json.dumps(data)

    def deserialize_graph(self, graph_str: str) -> nx.Graph:

        data = json.loads(graph_str)
        return json_graph.node_link_graph(data)

    def serialize_nodes(self, nodes: dict) -> str:

        serializable_nodes = {str(k): list(v) for k, v in nodes.items()}
        return json.dumps(serializable_nodes)

    def deserialize_nodes(self, nodes_str: str) -> dict:

        data = json.loads(nodes_str)
        return {int(k): tuple(v) for k, v in data.items()}

    def fetch_osm_data(self):
        query = """
        [out:json][timeout:25];
        (
          way["highway"](53.30,-6.40,53.40,-6.20);
        );
        out body;
        >;
        out skel qt;
        """
        response = httpx.get(self.osm_overpass_url, params={"data": query})
        response.raise_for_status()
        return response.json()

    def build_graph(self, osm_data):
        G = nx.Graph()
        nodes = {}

        for element in osm_data["elements"]:
            if element["type"] == "node":
                nodes[element["id"]] = (element["lat"], element["lon"])

        for element in osm_data["elements"]:
            if element["type"] == "way":
                node_ids = element["nodes"]
                for i in range(len(node_ids) - 1):
                    if node_ids[i] in nodes and node_ids[i + 1] in nodes:
                        coord1 = nodes[node_ids[i]]
                        coord2 = nodes[node_ids[i + 1]]
                        distance = geodesic(coord1, coord2).meters
                        G.add_edge(node_ids[i], node_ids[i + 1], weight=distance)

        return G, nodes

    def refresh_cache(self):

        while True:
            try:
                osm_data = self.fetch_osm_data()
                G, nodes = self.build_graph(osm_data)

                self.redis_connection.set("graph", self.serialize_graph(G))
                self.redis_connection.set("nodes", self.serialize_nodes(nodes))
                self.redis_connection.set("last_updated", json.dumps(time.time()))

            except Exception as e:
                print("Failed to refresh cache:", e)
            time.sleep(self.cache_duration)

    def start_refresh_thread(self):

        threading.Thread(target=self.refresh_cache, daemon=True).start()

    def find_path(
        self, start_lat: float, start_lon: float, goal_lat: float, goal_lon: float
    ):

        graph_data = self.redis_connection.get("graph")
        nodes_data = self.redis_connection.get("nodes")
        if graph_data is None or nodes_data is None:
            return JSONResponse(
                status_code=503,
                content={"error": "Graph not available yet. Please try again later."},
            )

        G = self.deserialize_graph(graph_data)
        nodes = self.deserialize_nodes(nodes_data)

        def closest_node(lat, lon):

            return min(nodes, key=lambda n: geodesic((lat, lon), nodes[n]).meters)

        start_node = closest_node(start_lat, start_lon)
        goal_node = closest_node(goal_lat, goal_lon)

        try:
            path = nx.astar_path(G, start_node, goal_node, weight="weight")
            path_coords = [nodes[n] for n in path]
            return {"path": path_coords}
        except nx.NetworkXNoPath:
            print("No path found")
            return JSONResponse(status_code=404, content={"error": "No path found"})

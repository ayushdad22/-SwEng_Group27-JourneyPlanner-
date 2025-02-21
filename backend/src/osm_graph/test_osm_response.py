from .osm_response import OSMResponse
import json
import rustworkx as rx

# Mock data for tests on OSMResponse
# Purposely contains IDs which don't match anything and extra values
MOCK_OSM_JSON = """
{
  "version": 0.6,
  "generator": "Overpass API 0.7.62.5 1bd436f1",
  "osm3s": {
    "timestamp_osm_base": "2025-02-21T10:24:43Z",
    "copyright": "The data included in this document is from www.openstreetmap.org. The data is made available under ODbL."
  },
  "elements": [
    {
      "type": "node",
      "id": 12642496,
      "lat": 53.0998759,
      "lon": -6.6071999
    },
    {
      "type": "node",
      "id": 12642497,
      "lat": 53.0985295,
      "lon": -6.6073356
    },
    {
      "type": "node",
      "id": 12642498,
      "lat": 53.0970897,
      "lon": -6.6069402
    },
    {
      "type": "node",
      "id": 3285648029,
      "lat": 53.0990913,
      "lon": -6.6074207
    },
    {
      "type": "node",
      "id": 3285648033,
      "lat": 53.0973899,
      "lon": -6.6069735
    },
    {
      "type": "node",
      "id": 420231312,
      "lat": 54.0973899,
      "lon": -7.6069735
    },
    {
      "type": "way",
      "id": 4538857,
      "nodes": [
        12642496,
        12642497,
        3285648029
      ]
    },
    {
      "type": "way",
      "id": 4538857,
      "nodes": [
        3285648029,
        3285648033,
        12642497,
        7373727341
      ]
    }
  ]
}
"""


def test_matches_construct_graph_from_json():
    """
    Test that a real world `OSMResponse` is correctly deserialized into a graph
    """
    osm_json = json.loads(MOCK_OSM_JSON)
    res = OSMResponse.model_validate(osm_json)

    assert res.elements != []

    graph = res.create_graph()

    nodes = graph.nodes()
    assert nodes != []
    for node in nodes:
        assert node is not None

    edges = graph.edges()
    assert edges != []
    for edge in edges:
        assert edge is not None
